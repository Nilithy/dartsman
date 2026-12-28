-- ===== Dartsman Pro: Google Play (gehört zur Edge Function "dartsman-google") =====
-- In Supabase: SQL Editor -> New query -> alles einfügen -> Run
-- Kann mehrmals ausgeführt werden, löscht keine Accounts und keinen Fortschritt.
-- Braucht vorher dartsman-pro.sql, stripe-bezahlung.sql und admin-pro.sql.
--
-- sub     = Kaufnummer von Google (purchaseToken). Ein neues Abo oder ein Wechsel Monat/Jahr bekommt eine neue Nummer.
-- checked = wann bei Google nachgefragt wurde. Kommen zwei Antworten durcheinander, zählt die neuere.
create table if not exists public.dm_pro_google (
  sub      text primary key,
  uid      uuid references public.dm_users(id) on delete set null,
  plan     text not null check (plan in ('month', 'year')),
  until    timestamptz not null,
  canceled boolean not null default false,
  checked  timestamptz not null,
  test     boolean not null default false
);
create index if not exists dm_pro_google_uid on public.dm_pro_google (uid);
alter table public.dm_pro_google enable row level security;
revoke all on public.dm_pro_google from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then execute 'revoke all on public.dm_pro_google from anon, authenticated'; end if;
end $$;

-- Pro eines Accounts nach seinem am längsten laufenden Google-Abo richten
create or replace function public.dm_pro_google_put(p_uid uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare g public.dm_pro_google;
begin
  select * into g from dm_pro_google where uid = p_uid order by until desc, checked desc limit 1;
  if g.until > now() then
    -- ein anderes Pro, das länger läuft (Geschenk, Stripe, Apple), bleibt stehen
    insert into dm_pro as d (uid, plan, src, until, canceled, sub) values (p_uid, g.plan, 'google', g.until, g.canceled, g.sub)
      on conflict (uid) do update set plan = excluded.plan, src = 'google', until = excluded.until, canceled = excluded.canceled, sub = excluded.sub,
        started = case when d.src = 'google' and d.until > now() then d.started else now() end
      where d.src = 'google' or d.until <= excluded.until;
  else
    update dm_pro set until = least(until, coalesce(g.until, now())), canceled = true where uid = p_uid and src = 'google';
  end if;
end $$;
revoke all on function public.dm_pro_google_put(uuid) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then execute 'revoke all on function public.dm_pro_google_put(uuid) from anon, authenticated'; end if;
end $$;

-- Nur die Edge Function (service_role) darf das aufrufen, die App selbst nicht.
--  me:  wer gehört zu diesem Token, und welche Käufe sind für ihn gespeichert?
--  set: bei Google geprüften Kauf eintragen. token = aus der App, ohne token = Meldung direkt von Google.
create or replace function public.dm_pro_google(p_act text, p jsonb) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare u public.dm_users; a public.dm_pro_google; own uuid; s text := p ->> 'sub'; o text := p ->> 'old';
  ck timestamptz := (p ->> 'checked')::timestamptz; t timestamptz := (p ->> 'until')::timestamptz;
begin
  if p ->> 'token' is not null then u := dm_me((p ->> 'token')::uuid); end if;
  if p_act = 'me' then
    if u.id is null then raise exception 'Bitte neu anmelden'; end if;
    return json_build_object('uid', u.id, 'on', dm_pro_on(u.id), 'subs', (select coalesce(json_agg(x.sub), '[]'::json)
      from (select sub from dm_pro_google where uid = u.id and until > now() - interval '60 days' order by until desc limit 3) x));
  end if;
  if p_act <> 'set' or s is null or ck is null or t is null then raise exception 'Ungültige Daten'; end if;
  perform pg_advisory_xact_lock(hashtext('dm_pro_google'));
  select * into a from dm_pro_google where sub = s;

  -- Das Abo gehört dem Account, mit dem gekauft wurde. Gibt es den nicht mehr, darf es ein anderer Account übernehmen.
  select id into own from dm_users where id = (p ->> 'uid')::uuid;
  own := coalesce(own, a.uid, u.id);
  if u.id is not null and own <> u.id then raise exception 'Dieses Abo gehört zu einem anderen Dartsman-Account'; end if;
  if a.sub is null or a.checked <= ck then
    insert into dm_pro_google (sub, uid, plan, until, canceled, checked, test)
      values (s, own, p ->> 'plan', t, coalesce((p ->> 'canceled')::boolean, false), ck, coalesce((p ->> 'test')::boolean, false))
      on conflict (sub) do update set uid = excluded.uid, plan = excluded.plan, until = excluded.until, canceled = excluded.canceled,
        checked = excluded.checked, test = excluded.test;
  elsif a.uid is null then
    update dm_pro_google set uid = own where sub = s;
  end if;
  -- abgelöstes Abo (Wechsel oder neu abgeschlossen) zählt nicht mehr
  if o is not null and o <> s then update dm_pro_google set until = least(until, now()), canceled = true where sub = o; end if;
  if own is null then return json_build_object('ok', true, 'gone', true); end if;
  perform dm_pro_google_put(own);
  return json_build_object('ok', true, 'on', dm_pro_on(own));
end $$;
revoke all on function public.dm_pro_google(text, jsonb) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on function public.dm_pro_google(text, jsonb) from anon, authenticated';
    execute 'grant execute on function public.dm_pro_google(text, jsonb) to service_role';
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
