-- ===== Dartsman Pro: Apples In-App-Kauf (gehört zur Edge Function "dartsman-apple") =====
-- In Supabase: SQL Editor -> New query -> alles einfügen -> Run
-- Kann mehrmals ausgeführt werden, löscht keine Accounts und keinen Fortschritt.
-- Braucht vorher dartsman-pro.sql, stripe-bezahlung.sql und admin-pro.sql.
--
-- sub    = Abo-Nummer bei Apple (originalTransactionId), bleibt bei jeder Verlängerung gleich
-- signed = wann Apple die letzte übernommene Meldung unterschrieben hat. Ältere Meldungen zählen nicht mehr,
--          damit z. B. ein erstatteter Kauf nicht mit einer alten Quittung zurückkommt.
create table if not exists public.dm_pro_apple (
  sub      text primary key,
  uid      uuid references public.dm_users(id) on delete set null,
  plan     text not null check (plan in ('month', 'year')),
  until    timestamptz not null,
  canceled boolean not null default false,
  signed   timestamptz not null,
  test     boolean not null default false
);
create index if not exists dm_pro_apple_uid on public.dm_pro_apple (uid);
alter table public.dm_pro_apple enable row level security;
revoke all on public.dm_pro_apple from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then execute 'revoke all on public.dm_pro_apple from anon, authenticated'; end if;
end $$;

-- Nur die Edge Function (service_role) darf das aufrufen, die App selbst nicht.
--  me:  wer gehört zu diesem Token?
--  set: geprüften Kauf eintragen. token = aus der App, ohne token = Meldung direkt von Apple.
create or replace function public.dm_pro_apple(p_act text, p jsonb) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare u public.dm_users; a public.dm_pro_apple; own uuid; s text := p ->> 'sub'; sg timestamptz := (p ->> 'signed')::timestamptz; t timestamptz := (p ->> 'until')::timestamptz; c boolean;
begin
  if p ->> 'token' is not null then u := dm_me((p ->> 'token')::uuid); end if;
  if p_act = 'me' then
    if u.id is null then raise exception 'Bitte neu anmelden'; end if;
    return json_build_object('uid', u.id, 'on', dm_pro_on(u.id));
  end if;
  if p_act <> 'set' or s is null or sg is null or t is null then raise exception 'Ungültige Daten'; end if;
  perform pg_advisory_xact_lock(hashtext('dm_pro_apple' || s));
  select * into a from dm_pro_apple where sub = s;

  -- Das Abo gehört dem Account, mit dem gekauft wurde. Gibt es den nicht mehr, darf es ein anderer Account übernehmen.
  select id into own from dm_users where id = (p ->> 'uid')::uuid;
  own := coalesce(own, a.uid, u.id);
  if u.id is not null and own <> u.id then raise exception 'Dieses Abo gehört zu einem anderen Dartsman-Account'; end if;
  if a.signed > sg then
    -- ältere Quittung: nur wem das Abo gehört (oder wer es übernehmen darf), bekommt den gespeicherten neueren Stand
    if a.uid <> own then return json_build_object('ok', true, 'old', true); end if;
    p := p || jsonb_build_object('plan', a.plan, 'canceled', a.canceled, 'test', a.test); t := a.until; sg := a.signed;
  end if;
  -- ohne Angabe bleibt die Kündigung stehen, solange sich die Laufzeit nicht geändert hat
  c := coalesce((p ->> 'canceled')::boolean, a.canceled and a.until = t, false);
  insert into dm_pro_apple (sub, uid, plan, until, canceled, signed, test)
    values (s, own, p ->> 'plan', t, c, sg, coalesce((p ->> 'test')::boolean, false))
    on conflict (sub) do update set uid = excluded.uid, plan = excluded.plan, until = excluded.until, canceled = excluded.canceled,
      signed = excluded.signed, test = excluded.test;
  -- vorher bei einem anderen Account eingetragen: dort beenden
  update dm_pro set until = least(until, now()), canceled = true where src = 'apple' and sub = s and uid is distinct from own;
  if own is null then return json_build_object('ok', true, 'gone', true); end if;
  if t > now() then
    -- ein anderes Pro, das länger läuft (Geschenk, Stripe), bleibt stehen
    insert into dm_pro as d (uid, plan, src, until, canceled, sub) values (own, p ->> 'plan', 'apple', t, c, s)
      on conflict (uid) do update set plan = excluded.plan, src = 'apple', until = excluded.until, canceled = excluded.canceled, sub = excluded.sub,
        started = case when d.src = 'apple' and d.sub = excluded.sub then d.started else now() end
      where d.src = 'apple' or d.until <= excluded.until;
  else
    update dm_pro set until = least(until, t), canceled = true where uid = own and src = 'apple' and sub = s;
  end if;
  return json_build_object('ok', true);
end $$;
revoke all on function public.dm_pro_apple(text, jsonb) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on function public.dm_pro_apple(text, jsonb) from anon, authenticated';
    execute 'grant execute on function public.dm_pro_apple(text, jsonb) to service_role';
  end if;
end $$;

-- Admin-Panel: bezahlte Abos (Stripe, Apple und Google) lassen sich nicht verschenken oder wegnehmen
create or replace function public.dm_admin_pro(p_token uuid, p_name text, p_act text default 'get') returns json
language plpgsql security definer set search_path = public, extensions as $$
declare u public.dm_users := dm_me(p_token); v uuid; r public.dm_pro;
begin
  if u.name_key <> 'nilithy' then raise exception 'Kein Zugriff'; end if;
  if p_act is null or p_act not in ('get', 'give', 'take') then raise exception 'Ungültige Daten'; end if;
  select id into v from dm_users where name_key = lower(btrim(p_name));
  if not found then raise exception 'Account nicht gefunden'; end if;
  select * into r from dm_pro where uid = v for update;
  if p_act <> 'get' and r.src in ('stripe', 'apple', 'google') and r.until > now() then
    raise exception 'Dieser Account hat ein bezahltes Abo. Das läuft über %.', case r.src when 'apple' then 'Apple' when 'google' then 'Google Play' else 'Stripe' end;
  end if;
  if p_act = 'give' then
    insert into dm_pro as p (uid, plan, src, until) values (v, 'month', 'gift', now() + interval '1 month')
      on conflict (uid) do update set plan = 'month', src = 'gift', canceled = false,
        started = case when p.until > now() then p.started else now() end,
        until = greatest(p.until, now()) + interval '1 month'
      where p.src not in ('stripe', 'apple', 'google') or p.until <= now();
  elsif p_act = 'take' then
    update dm_pro set until = now(), canceled = true where uid = v and src not in ('stripe', 'apple', 'google') and until > now();
  end if;
  select * into r from dm_pro where uid = v;
  return json_build_object('on', dm_pro_on(v), 'src', r.src, 'until', r.until);
end $$;

notify pgrst, 'reload schema';
