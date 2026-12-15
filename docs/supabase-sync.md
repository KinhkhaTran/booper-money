# Booper Money — Supabase sync

Status: **built, config-ready, not yet switched on.** The app runs exactly as
before until the two constants at the top of `sync.js` are filled in.

## Architecture

- **Offline-first.** localStorage (`booperMoneyV1`) stays the on-device source
  of truth. Supabase holds one rendezvous copy per user:
  `booper_state(user_id, state jsonb, updated_at)` (`supabase/schema.sql`).
- **Auth:** email magic link via GoTrue REST (`POST /auth/v1/otp`), session
  returned in the URL hash, stored under `booperSyncSession`, refreshed with
  the refresh token when near expiry. No SDK/CDN — plain `fetch`.
- **Sync (union merge, since Dec 15 2026):** on load and after every
  `save()` (debounced 2s) the app pulls the row and **merges**, never
  blind-overwrites: txns union (multiset by date+name+amount, id-aware,
  `meta.deletedTxns` tombstones stick), accounts union by
  institution+last4+type with newer `updatedAt` winning, user-owned
  fields (subs/bills/goals/rules/budget) from the side with newer
  `meta.lastEditAt`, dismissed/snapshots union. Merged state is adopted
  locally and/or pushed back only where it differs; pre-merge local is
  kept in `booperMoneyBackup`. Header dot shows sync status.
  `meta.lastEditAt` is **user edits only** (ISO string, set by `save()`);
  the morning job stamps `meta.serverDataAt` and must never write
  `lastEditAt` — writing it as epoch-ms int caused the Dec 15 clobber
  (`Date.parse(int)` is NaN, phone thought local was newer and pushed
  its stale state over the morning merge).
- **Security:** the anon key shipped in `sync.js` is public by design.
  Row Level Security policies (`auth.uid() = user_id` for select/insert/update,
  no delete policy) are the actual lock. The `service_role` key bypasses RLS
  and must **never** appear in the app, the repo, or GitHub Pages — server-side
  only (morning job environment).

## Switch-on checklist (once the project exists)

1. Supabase dashboard → SQL Editor → run `supabase/schema.sql`.
2. Authentication → URL Configuration:
   - Site URL: `https://kinhkhatran.github.io/booper-money/`
   - Redirect URLs: add the same URL (plus `http://localhost:*` if testing locally).
3. Project Settings → API: copy **Project URL** and **anon public** key into
   the two constants at the top of `sync.js` (replace the `YOUR-…` placeholders).
4. Commit + push (GitHub Pages redeploys; service worker cache is already bumped).
5. On the phone: hard-refresh, Settings → Sync → email → tap the magic link
   **on the same device/browser** (the session lands in that browser's storage;
   for the installed PWA, open the link so it opens the PWA, or sign in again
   inside the PWA). First sync pushes the phone's current state up.
6. Sign in on a second device — it pulls the cloud copy down.

Free-tier note: projects pause after ~1 week of inactivity. The daily morning
job touching the database (below) keeps it awake; normal app use does too.

## Morning-refresh job (server-side writer)

The daily job currently produces an import CSV. Once sync is on, it should
instead merge new transactions directly into the cloud state so the app
updates itself — no CSV tap:

1. Keep the **service_role key** in the job's environment only (never in the
   repo or app). It bypasses RLS, so treat it like a bank password.
2. `GET {SUPABASE_URL}/rest/v1/booper_state?user_id=eq.{USER_ID}&select=state`
   with headers `apikey: {service_role}` and `Authorization: Bearer {service_role}`.
   (Find USER_ID in Authentication → Users after first sign-in.)
3. Merge: append new transactions to `state.txns`, deduping the same way the
   CSV importer does (date + amount + normalized name), respecting the
   existing exclusions (rent, loan/card payments, transfers, income).
   **Stamp `state.meta.serverDataAt` (ISO) — never `lastEditAt`** (user
   edits only; see Sync above). Devices union-merge on next load, so the
   new txns/accounts land without clobbering phone edits.
4. Upsert back:
   `POST {SUPABASE_URL}/rest/v1/booper_state?on_conflict=user_id` with
   `Prefer: resolution=merge-duplicates,return=minimal` and body
   `{ "user_id": USER_ID, "state": { …merged state… } }`.
   The `updated_at` trigger stamps the row automatically.
5. Race safety: the helper verifies by re-GET and re-merges once if a
   device push landed between its GET and POST; the app likewise
   pull-merges before every push. Union merge makes both directions safe.

Until the job is rewired, the CSV flow keeps working unchanged — importing a
CSV on the phone just becomes a normal edit that syncs up.

## Account balances snapshot (Dec 14, 2026)

`state.accounts` holds synced balances:
`{institution, name, type (checking|savings|credit|loan), last4, balance,
available, limit, updatedAt}` — last4 only, never full account numbers.
The dashboard "Accounts" card groups them Cash / Savings / Cards / Loans with
proportional bars (cards with a limit show utilization), plus cash & savings,
card debt, and net cash totals; the same accounts feed Net worth in Insights.

The morning refresh job should also refresh balances: pull Plaid `accounts`
for Chase / Capital One / Marcus, rebuild the list in the shape above, then
`python3 ~/workspace/custom-connectors/custom.supabase-booper-money/bin/booper_state.py set-accounts <accounts.json>`
(GET-merge-upsert, stamps `meta.serverDataAt`, verifies by re-GET). Run it in the
same job as the transaction merge so devices adopt both at once.

## Auth upgrade: password + Face ID (Dec 14, 2026)

Magic links open in Safari, leaving the installed PWA signed out/stale, so
sign-in moved inside the app:

- **Dedicated sign-in page:** fresh start with no session (and after
  sign-out / session expiry) shows a full-screen branded sign-in page —
  email+password, Face ID button when registered, magic link collapsed as
  fallback. The inline pre-paint script hides the app when signed out, so
  no data flashes. With a session, Face ID lock screen as before (or
  straight in if Face ID is off). Settings keeps set-password, Face ID
  enable/disable, sync-now and sign-out.
- **Password (primary):** Settings → Sync → set password while signed in
  (`PUT /auth/v1/user`, works from a magic-link session — no email needed),
  then email+password sign-in on the sign-in page
  (`POST /auth/v1/token?grant_type=password`). Password is never stored/logged.
  Last-used email is remembered (`booperSyncMeta.lastEmail`) and prefilled.
- **Face ID unlock (local gate):** Settings → Enable Face ID creates a
  platform WebAuthn credential on the device (`booperFaceId` in localStorage:
  credential id + email only). App shows a lock screen on open and after
  5 min in background; password is the fallback. Honest scope: it guards the
  app/session/data already on that phone; it cannot mint a cloud session.
- **Supabase passkeys (beta, server-verified):** implemented against
  `POST /auth/v1/passkeys/{registration,authentication}/{options,verify}`.
  Currently **disabled on this project** (verified Dec 14, 2026:
  `404 passkey_disabled`), so Enable Face ID falls back to the local gate and
  passkey sign-in explains itself. To turn on real passkeys: dashboard →
  Authentication → Passkeys → enable, RP display name "Booper Money",
  RP ID `kinhkhatran.github.io`, origin `https://kinhkhatran.github.io`.
  Then re-tap Enable Face ID (registers server passkey; mode stored as
  "supabase") and "Sign in with Face ID" works signed-out too. Note: changing
  RP ID later invalidates registered passkeys; API is experimental.
- Magic link remains as a collapsed fallback in Settings.
