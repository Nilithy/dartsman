/* Dartsman Online-Speicher für Accounts und Rangliste (Supabase).
   Trag hier die "Project URL" und den "anon"/"publishable" Key aus Supabase ein:
   Supabase -> Project Settings -> API (bzw. "Data API" und "API Keys").          */
window.DARTSMAN_CLOUD = {
  url: "https://nusxenxrwybvmprtuuba.supabase.co",
  key: "sb_publishable_d_tJZzapAjGb4tDtyYkXHw_QG03H7dR",
  vapid: "BL44WDqlJkDKwRglyQe9Kw-kLxHjXwYx3BEwcsFcukGrpLBEP-rbBYXAMZrDucFBvh-ZzpmHgbW8UFYpcs6QJcI"   /* öffentlicher Schlüssel für Push-Benachrichtigungen */
};

/* Dartsman Pro: Preise in Euro (month = pro Monat, year = pro Jahr).
   open: false = nur der Account Nilithy sieht Pro, true = alle sehen es.
   ios: true = in der iPhone-App sehen es alle. Dort gelten die Preise aus App Store Connect.
   android: true = in der Android-App sehen es alle. Dort gelten die Preise aus der Play Console.
   stripe: veröffentlichbarer Schlüssel von Stripe (pk_…), damit Apple Pay und Google Pay direkt in der App gehen. */
window.DARTSMAN_PRO = { month: 5, year: 19.99, open: false, ios: true, android: true, stripe: "pk_test_51Uq7ftRs0XOo9Z0iyLopCseAjn3zN7w4aBHsE46wVjX0M03ftrvlGe1Q4ErnvuAVNy8qIJFVdHtnDPEk9oh8gdV40070TLnczc" };
