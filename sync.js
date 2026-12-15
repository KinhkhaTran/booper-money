"use strict";
/* Booper Money — optional Supabase sync (offline-first).
 *
 * The app works fully without this file configured: localStorage stays the
 * source of truth on-device, and sync is a rendezvous copy in Supabase
 * (one jsonb row per user, see supabase/schema.sql).
 *
 * TO ENABLE: create a Supabase project, run supabase/schema.sql, then paste
 * the project URL + anon (public) key below and redeploy. The anon key is
 * safe to ship — Row Level Security is what protects the data. NEVER put
 * the service_role key here; it belongs only in the server-side morning job.
 * Full walkthrough: docs/supabase-sync.md
 *
 * No SDK/CDN: plain fetch against GoTrue (/auth/v1) + PostgREST (/rest/v1).
 * Auth: email+password inside the app (primary — no Safari detour), Supabase
 * passkeys when the project has them enabled (Authentication -> Passkeys,
 * beta), a local Face ID/WebAuthn unlock gate for the installed PWA, and the
 * email magic link kept as fallback.
 * Conflict rule: union merge (txns/accounts merged by identity, user
 * fields by meta.lastEditAt = user edits only; the morning job stamps
 * meta.serverDataAt). See "Sync core" below. Pre-merge local state is
 * kept in localStorage "booperMoneyBackup".
 */
const SUPABASE_URL = "https://vfdatcuzqijyxuzfnwou.supabase.co"; // <-- paste project URL
const SUPABASE_ANON_KEY = "sb_publishable_e3i8rcwBFE2Nwrx7FGAfOw_5Uy9-Zgq";            // <-- paste anon public key

window.BooperSync = (() => {
  /* Config override (localStorage "booperSyncConfig" {url, anon}) exists so
     tests can point at a mock server; normal use is the constants above. */
  let cfg = { url: SUPABASE_URL, anon: SUPABASE_ANON_KEY };
  try {
    const o = JSON.parse(localStorage.getItem("booperSyncConfig"));
    if (o && o.url && o.anon) cfg = o;
  } catch (e) { /* ignore */ }
  const enabled = !/YOUR-/.test(cfg.url) && !/YOUR-/.test(cfg.anon);
  const SESSION_KEY = "booperSyncSession";
  const META_KEY = "booperSyncMeta";
  const BACKUP_KEY = "booperMoneyBackup";
  const FACE_KEY = "booperFaceId"; // {credentialId,email,mode:"supabase"|"local",enabled}

  let session = null;
  try { session = JSON.parse(localStorage.getItem(SESSION_KEY)); } catch (e) { session = null; }
  let status = !enabled ? "disabled" : !session ? "signed-out" : navigator.onLine ? "synced" : "offline";
  let pushTimer = null, pushing = false, pushQueued = false;

  const meta = () => { try { return JSON.parse(localStorage.getItem(META_KEY)) || {}; } catch (e) { return {}; } };
  const setMeta = m => { try { localStorage.setItem(META_KEY, JSON.stringify({ ...meta(), ...m })); } catch (e) {} };
  const saveSession = s => {
    session = s;
    try {
      if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
      else localStorage.removeItem(SESSION_KEY);
    } catch (e) {}
  };

  /* ---------- Status dot + settings line ---------- */
  function setStatus(s) {
    status = s;
    const dot = document.getElementById("syncDot");
    if (dot) {
      dot.hidden = !enabled || !session;
      dot.className = "sync-dot is-" + s;
      dot.title = "Sync: " + s;
      dot.setAttribute("aria-label", "Sync status: " + s + ". Open settings.");
    }
    const line = document.getElementById("syncStatusLine");
    if (line) line.textContent = statusText();
  }
  function statusText() {
    if (!enabled) return "Not configured yet.";
    if (!session) return "Signed out — data stays on this device.";
    const last = meta().lastSyncedAt;
    const when = last ? " · last synced " + new Date(last).toLocaleString("en-US",
      { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "";
    return { synced: "Synced", syncing: "Syncing…", offline: "Offline — will sync when back",
      error: "Sync hit a snag — will retry" }[status] + when;
  }

  /* ---------- HTTP ---------- */
  async function api(path, opts = {}, retry = true) {
    const headers = {
      apikey: cfg.anon,
      ...(session?.access_token ? { Authorization: "Bearer " + session.access_token } : {}),
      "Content-Type": "application/json",
      ...(opts.headers || {}),
    };
    let res;
    try {
      res = await fetch(cfg.url + path, { ...opts, headers });
    } catch (e) {
      setStatus(navigator.onLine ? "error" : "offline");
      throw e;
    }
    if (res.status === 401 && retry && session?.refresh_token) {
      if (await refreshSession()) return api(path, opts, false);
    }
    return res;
  }
  async function refreshSession() {
    try {
      const res = await fetch(cfg.url + "/auth/v1/token?grant_type=refresh_token", {
        method: "POST",
        headers: { apikey: cfg.anon, "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: session.refresh_token }),
      });
      if (!res.ok) throw new Error("refresh failed");
      const t = await res.json();
      saveSession({ ...session, access_token: t.access_token, refresh_token: t.refresh_token,
        expires_at: Math.floor(Date.now() / 1000) + (t.expires_in || 3600) });
      return true;
    } catch (e) {
      saveSession(null);
      setStatus("signed-out");
      toast("Sync session expired — sign in again.");
      showSignIn();
      return false;
    }
  }
  const sessionFresh = async () => {
    if (!session) return false;
    if (session.expires_at && session.expires_at * 1000 < Date.now() + 60e3)
      return refreshSession();
    return true;
  };

  /* ---------- Auth: email magic link ---------- */
  async function sendMagicLink(email) {
    const redirect = location.origin + location.pathname;
    const res = await fetch(cfg.url + "/auth/v1/otp?redirect_to=" + encodeURIComponent(redirect), {
      method: "POST",
      headers: { apikey: cfg.anon, "Content-Type": "application/json" },
      body: JSON.stringify({ email, create_user: true }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.msg || body.message || "Couldn't send the link (" + res.status + ")");
    }
  }
  function parseHash(hash) {
    const p = new URLSearchParams(String(hash || "").replace(/^#/, ""));
    if (p.get("error_description") || p.get("error"))
      return { error: p.get("error_description") || p.get("error") };
    if (!p.get("access_token")) return null;
    return {
      access_token: p.get("access_token"),
      refresh_token: p.get("refresh_token"),
      expires_at: Math.floor(Date.now() / 1000) + (+p.get("expires_in") || 3600),
    };
  }
  async function handleAuthReturn() {
    const parsed = parseHash(location.hash);
    if (!parsed) return false;
    history.replaceState(null, "", location.pathname + location.search);
    if (parsed.error) { showSignIn({ error: "That sign-in link didn't work — " + parsed.error }); return true; }
    saveSession({ ...parsed, user: null });
    try {
      const res = await api("/auth/v1/user");
      if (!res.ok) throw new Error("user fetch failed");
      const user = await res.json();
      saveSession({ ...parsed, user: { id: user.id, email: user.email } });
      setMeta({ lastEmail: user.email });
      hideSignIn(); unlock();
      toast("Signed in — syncing your data");
      await syncNow();
      if (typeof view !== "undefined" && view === "settings") renderSettings();
    } catch (e) {
      saveSession(null);
      setStatus("signed-out");
      showSignIn({ error: "Sign-in didn't finish — try again below." });
    }
    return true;
  }
  async function signOut() {
    try { await api("/auth/v1/logout", { method: "POST" }, false); } catch (e) {}
    saveSession(null);
    unlock();
    setStatus("signed-out");
    toast("Signed out — see you soon.");
    showSignIn();
  }


  /* ---------- Auth: password + passkey/Face ID ---------- */
  const faceCfg = () => { try { return JSON.parse(localStorage.getItem(FACE_KEY)); } catch (e) { return null; } };
  const saveFaceCfg = c => { try {
    if (c) localStorage.setItem(FACE_KEY, JSON.stringify(c));
    else localStorage.removeItem(FACE_KEY);
  } catch (e) {} };
  const webauthnOK = () => !!(window.PublicKeyCredential && navigator.credentials);
  async function platformAuthOK() {
    try { return webauthnOK() &&
      await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); }
    catch (e) { return false; }
  }
  const b64uToBuf = str => {
    const b = atob(String(str).replace(/-/g, "+").replace(/_/g, "/")
      .padEnd(Math.ceil(String(str).length / 4) * 4, "="));
    return Uint8Array.from(b, c => c.charCodeAt(0)).buffer;
  };
  const bufToB64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  function credToJSON(cred) {
    if (cred.toJSON) { try { return cred.toJSON(); } catch (e) {} }
    const r = cred.response, out = { id: cred.id, rawId: bufToB64u(cred.rawId),
      type: cred.type, response: { clientDataJSON: bufToB64u(r.clientDataJSON) },
      clientExtensionResults: cred.getClientExtensionResults ? cred.getClientExtensionResults() : {} };
    if (r.attestationObject) out.response.attestationObject = bufToB64u(r.attestationObject);
    if (r.authenticatorData) out.response.authenticatorData = bufToB64u(r.authenticatorData);
    if (r.signature) out.response.signature = bufToB64u(r.signature);
    if (r.userHandle) out.response.userHandle = bufToB64u(r.userHandle);
    if (r.getTransports) out.response.transports = r.getTransports();
    return out;
  }
  /* Server options use base64url strings; the browser API wants buffers. */
  function decodeOptions(o) {
    const out = { ...o, challenge: b64uToBuf(o.challenge) };
    if (o.user) out.user = { ...o.user, id: b64uToBuf(o.user.id) };
    for (const k of ["excludeCredentials", "allowCredentials"])
      if (o[k]) out[k] = o[k].map(c => ({ ...c, id: b64uToBuf(c.id) }));
    return out;
  }
  async function authErr(res, fallback) {
    const body = await res.json().catch(() => ({}));
    const e = new Error(body.msg || body.message || body.error_description || fallback);
    e.code = body.error_code || body.code || "";
    return e;
  }
  async function adoptTokenResponse(t) {
    saveSession({ access_token: t.access_token, refresh_token: t.refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + (t.expires_in || 3600),
      user: t.user ? { id: t.user.id, email: t.user.email } : null });
    if (!session.user) {
      const res = await api("/auth/v1/user");
      if (!res.ok) throw new Error("user fetch failed");
      const u = await res.json();
      saveSession({ ...session, user: { id: u.id, email: u.email } });
    }
    if (session.user?.email) setMeta({ lastEmail: session.user.email });
    hideSignIn(); unlock();
    setStatus(navigator.onLine ? "synced" : "offline");
    await syncNow();
    if (typeof view !== "undefined" && view === "settings") renderSettings();
  }
  /* Password sign-in happens entirely inside the app — the installed PWA
     never has to hand off to Safari/mail the way a magic link does. */
  async function signInPassword(email, password) {
    const res = await fetch(cfg.url + "/auth/v1/token?grant_type=password", {
      method: "POST",
      headers: { apikey: cfg.anon, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) throw await authErr(res, "Sign-in failed (" + res.status + ")");
    await adoptTokenResponse(await res.json());
  }
  /* Set/change password from the current session (magic-link session counts),
     so no email round-trip is needed to bootstrap password login. */
  async function setPassword(password) {
    if (!(await sessionFresh())) throw new Error("Session expired — sign in again first.");
    const res = await api("/auth/v1/user", { method: "PUT",
      body: JSON.stringify({ password }) });
    if (!res.ok) throw await authErr(res, "Couldn't set password (" + res.status + ")");
  }
  /* Supabase passkeys (beta): real server-verified WebAuthn, but only when
     enabled per-project in Authentication -> Passkeys with RP id =
     kinhkhatran.github.io. Returns "disabled" when the project has it off. */
  async function registerSupabasePasskey() {
    const res = await api("/auth/v1/passkeys/registration/options", { method: "POST", body: "{}" });
    if (!res.ok) {
      const e = await authErr(res, "Passkey registration unavailable");
      if (e.code === "passkey_disabled" || res.status === 404) return "disabled";
      throw e;
    }
    const data = await res.json();
    const cred = await navigator.credentials.create({ publicKey: decodeOptions(data.options) });
    const v = await api("/auth/v1/passkeys/registration/verify", { method: "POST",
      body: JSON.stringify({ challenge_id: data.challenge_id, credential: credToJSON(cred) }) });
    if (!v.ok) throw await authErr(v, "Passkey verify failed");
    return cred.id;
  }
  async function signInSupabasePasskey() {
    const res = await fetch(cfg.url + "/auth/v1/passkeys/authentication/options", {
      method: "POST",
      headers: { apikey: cfg.anon, "Content-Type": "application/json" }, body: "{}" });
    if (!res.ok) {
      const e = await authErr(res, "Passkey sign-in unavailable");
      if (e.code === "passkey_disabled" || res.status === 404) return "disabled";
      throw e;
    }
    const data = await res.json();
    const cred = await navigator.credentials.get({ publicKey: decodeOptions(data.options) });
    const v = await fetch(cfg.url + "/auth/v1/passkeys/authentication/verify", {
      method: "POST",
      headers: { apikey: cfg.anon, "Content-Type": "application/json" },
      body: JSON.stringify({ challenge_id: data.challenge_id, credential: credToJSON(cred) }) });
    if (!v.ok) throw await authErr(v, "Passkey sign-in failed");
    await adoptTokenResponse(await v.json());
    return "ok";
  }
  /* Local Face ID gate: a platform credential created on this device. It
     unlocks the app UI (session + data already on-device); it is NOT a
     server sign-in and cannot mint a session — password/magic-link do that.
     That distinction is stated in the Settings copy. */
  async function registerLocalFaceId() {
    const email = session?.user?.email || "";
    const cred = await navigator.credentials.create({ publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: "Booper Money", id: location.hostname },
      user: { id: new TextEncoder().encode(session.user.id), name: email, displayName: email },
      pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: "platform",
        residentKey: "preferred", userVerification: "required" },
      timeout: 60000, attestation: "none",
    }});
    return cred.id;
  }
  async function enableFaceId() {
    if (!session) throw new Error("Sign in first, then enable Face ID.");
    if (!(await platformAuthOK()))
      throw new Error("Face ID / biometrics aren't available in this browser.");
    let mode = "local", credentialId = null;
    try {
      const r = await registerSupabasePasskey();
      if (r !== "disabled") { mode = "supabase"; credentialId = r; }
    } catch (e) {
      if (e.name === "NotAllowedError") throw new Error("Face ID setup was cancelled.");
      /* fall through to the local gate */
    }
    if (mode === "local") {
      try { credentialId = await registerLocalFaceId(); }
      catch (e) { throw new Error(e.name === "NotAllowedError"
        ? "Face ID setup was cancelled." : "Couldn't set up Face ID on this device."); }
    }
    saveFaceCfg({ credentialId, email: session.user.email, mode, enabled: true });
    return mode;
  }
  function disableFaceId() { saveFaceCfg(null); unlock(); }
  async function faceIdAssertion() {
    const c = faceCfg();
    if (!c?.credentialId) throw new Error("Face ID isn't set up on this device.");
    await navigator.credentials.get({ publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rpId: location.hostname,
      allowCredentials: [{ type: "public-key", id: b64uToBuf(c.credentialId) }],
      userVerification: "required", timeout: 60000,
    }});
  }


  /* ---------- Dedicated sign-in page ----------
     Shown on fresh start with no session and after sign-out (the early
     inline script in index.html adds .booper-signed-out pre-paint, so no
     data ever flashes). Settings keeps set-password / Face ID / sign-out. */
  function hideSignIn() {
    document.documentElement.classList.remove("booper-signed-out");
    document.getElementById("signInScreen")?.remove();
  }
  function showSignIn(opts = {}) {
    if (!enabled || session) { hideSignIn(); return; }
    document.documentElement.classList.add("booper-signed-out");
    if (document.getElementById("signInScreen")) {
      if (opts.error) { const e = document.getElementById("siErr"); if (e) e.textContent = opts.error; }
      return;
    }
    const face = faceCfg();
    const email = meta().lastEmail || face?.email || "";
    const el = document.createElement("div");
    el.id = "signInScreen"; el.className = "signin-screen";
    el.setAttribute("role", "main"); el.setAttribute("aria-label", "Sign in to Booper Money");
    el.innerHTML = `
      <div class="signin-blob" aria-hidden="true"></div>
      <div class="signin-card">
        <div class="signin-sticker" aria-hidden="true">YOUR MONEY, HANDLED</div>
        <div class="lock-mark signin-mark" aria-hidden="true">b</div>
        <h1>booper<i>.</i>money</h1>
        <p class="signin-welcome">Welcome back</p>
        <p class="sub signin-sub">Sign in to see your balances, bills and budget — synced from the cloud.</p>
        ${opts.loading ? `<p class="signin-loading" id="siLoading"><span class="signin-spin" aria-hidden="true"></span>${esc(opts.loading)}</p>` : ""}
        <form id="siForm" class="signin-form" novalidate>
          <label class="signin-label" for="siEmail">Email</label>
          <input class="input" id="siEmail" type="email" required autocomplete="username"
            inputmode="email" placeholder="you@example.com" value="${esc(email)}">
          <label class="signin-label" for="siPassword">Password</label>
          <input class="input" id="siPassword" type="password" required
            autocomplete="current-password" placeholder="Your password">
          <p class="sub lock-err signin-err" id="siErr" role="alert">${esc(opts.error || "")}</p>
          <button class="btn primary signin-btn" type="submit" id="siBtn">Sign in</button>
        </form>
        ${face?.enabled ? `<button class="btn signin-face" id="siFaceBtn" type="button">${icon("lock")}Sign in with Face ID</button>` : ""}
        <details class="sync-alt signin-alt"><summary>No password yet? Email me a sign-in link</summary>
          <form class="sync-form" id="siMagicForm">
            <input class="input" id="siMagicEmail" type="email" required autocomplete="email"
              placeholder="you@example.com" aria-label="Email for sign-in link" value="${esc(email)}">
            <button class="btn" type="submit" id="siMagicBtn">Email me a link</button>
          </form>
          <p class="sub">Heads up: the link opens in your browser, not this installed app.
          Once you're in, set a password in Settings so you never need it again.</p>
        </details>
        <p class="signin-foot">Private by design — your data syncs to your own cloud account.</p>
      </div>`;
    document.body.appendChild(el);
    const errEl = document.getElementById("siErr");
    const err = m => { errEl.textContent = m; };
    const friendly = e => /invalid login credentials/i.test(e.message || "")
      ? "That email and password don't match — check them and try again."
      : (e.message || "Sign-in failed — try again.");
    const busy = (on, label) => {
      for (const id of ["siBtn", "siFaceBtn", "siMagicBtn"]) {
        const b = document.getElementById(id); if (b) b.disabled = on;
      }
      const btn = document.getElementById("siBtn");
      btn.innerHTML = on ? `<span class="signin-spin" aria-hidden="true"></span>${label}` : "Sign in";
    };
    document.getElementById("siForm").onsubmit = async e => {
      e.preventDefault(); err("");
      const em = document.getElementById("siEmail").value.trim();
      const pw = document.getElementById("siPassword").value;
      if (!em || !pw) { err("Enter your email and password."); return; }
      busy(true, "Signing in…");
      try {
        await signInPassword(em, pw);
        toast("Signed in — syncing your data");
      } catch (e2) { err(friendly(e2)); busy(false); }
    };
    const faceBtn = document.getElementById("siFaceBtn");
    if (faceBtn) faceBtn.onclick = async () => {
      err(""); busy(true, "Checking Face ID…");
      try {
        if (face.mode !== "supabase") {
          await faceIdAssertion();
          err("Face ID unlocks the app once you're signed in — enter your password this time.");
          busy(false); return;
        }
        const r = await signInSupabasePasskey();
        if (r === "disabled") { err("Passkey sign-in isn't available — use your password."); busy(false); }
        else toast("Signed in with Face ID");
      } catch (e2) {
        err(e2.name === "NotAllowedError" ? "Face ID was cancelled — try again or use your password."
          : friendly(e2));
        busy(false);
      }
    };
    document.getElementById("siMagicForm").onsubmit = async e => {
      e.preventDefault(); err("");
      const em = document.getElementById("siMagicEmail").value.trim();
      if (!em) { err("Enter your email for the sign-in link."); return; }
      const btn = document.getElementById("siMagicBtn");
      btn.disabled = true; btn.textContent = "Sending…";
      try {
        await sendMagicLink(em);
        setMeta({ lastEmail: em });
        btn.textContent = "Link sent ✓ check your email";
      } catch (e2) {
        err(e2.message || "Couldn't send the link — try again.");
        btn.disabled = false; btn.textContent = "Email me a link";
      }
    };
    if (!opts.loading && !email) document.getElementById("siEmail").focus({ preventScroll: true });
    else if (!opts.loading) document.getElementById("siPassword").focus({ preventScroll: true });
  }

  /* ---------- Lock screen (Face ID gate) ---------- */
  let locked = false, hiddenAt = 0;
  function lockNeeded() { const c = faceCfg(); return !!(c?.enabled && session); }
  function unlock() {
    locked = false;
    document.documentElement.classList.remove("booper-locked");
    document.getElementById("lockScreen")?.remove();
  }
  function showLock() {
    if (locked || !lockNeeded()) return;
    locked = true;
    document.documentElement.classList.add("booper-locked");
    const el = document.createElement("div");
    el.id = "lockScreen"; el.className = "lock-screen";
    el.innerHTML = `
      <div class="lock-card">
        <div class="lock-mark" aria-hidden="true">b</div>
        <h2>booper<i>.</i>money</h2>
        <p class="sub">Locked. Unlock with Face ID, or use your password.</p>
        <button class="btn primary lock-btn" id="lockFaceBtn">Unlock with Face ID</button>
        <form id="lockPwForm" class="lock-form" hidden>
          <input class="input" id="lockPw" type="password" required
            autocomplete="current-password" placeholder="Password" aria-label="Password">
          <button class="btn primary" type="submit">Unlock</button>
        </form>
        <button class="btn ghost" id="lockPwToggle" type="button">Use password instead</button>
        <p class="sub lock-err" id="lockErr" role="alert"></p>
      </div>`;
    document.body.appendChild(el);
    const err = m => { document.getElementById("lockErr").textContent = m; };
    document.getElementById("lockFaceBtn").onclick = async () => {
      try { await faceIdAssertion(); unlock(); toast("Unlocked"); }
      catch (e) { err("Face ID didn't go through — try again or use your password."); }
    };
    document.getElementById("lockPwToggle").onclick = () => {
      document.getElementById("lockPwForm").hidden = false;
      document.getElementById("lockPw").focus();
    };
    document.getElementById("lockPwForm").onsubmit = async e => {
      e.preventDefault();
      const email = session?.user?.email || faceCfg()?.email || "";
      try {
        await signInPassword(email, document.getElementById("lockPw").value);
        unlock(); toast("Unlocked");
      } catch (err2) { err(err2.message || "Wrong password."); }
    };
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > 5 * 60e3) showLock(); // re-lock after 5 min away
  });

  /* ---------- Sync core ----------
     Union merge, NOT whole-state last-write-wins (that clobbered the
     Dec 15 morning merge: the server helper wrote meta.lastEditAt as
     epoch-ms integer, Date.parse(int) is NaN, so the phone always
     thought local was newer and pushed its stale state wholesale).
     Rules:
     - txns: union (multiset by date+name+amount, id-aware so edits and
       deletions via meta.deletedTxns tombstones stick; legit same-day
       repeats survive).
     - accounts: union by institution+last4+type, newer updatedAt wins
       (morning Plaid balances beat stale phone snapshot; manual
       accounts the server doesn't know are kept).
     - user-owned fields (subs/bills/goals/rules/budget/...): side with
       newer meta.lastEditAt wins. That timestamp is USER edits only;
       the morning job stamps meta.serverDataAt instead, so a server
       data merge can never outrank an unsynced phone edit.
     - dismissed/snapshots: union.
     Every push pulls and merges first, so a debounced save-push can
     never overwrite a server merge that landed in between. */
  function tsOf(v) {
    if (v == null) return 0;
    if (typeof v === "number") return v < 1e12 ? v * 1000 : v; // sec or ms
    const n = Number(v);
    if (Number.isFinite(n) && /^\d+$/.test(String(v).trim()))
      return n < 1e12 ? n * 1000 : n;
    return Date.parse(v) || 0;
  }
  const txnKey = t => [String(t.date || "").slice(0, 10),
    String(t.name || "").trim().toLowerCase().replace(/\s+/g, " "),
    Math.round((+t.amount || 0) * 100)].join("|");
  const acctKey = a => [String(a.institution || "").trim().toLowerCase(),
    a.last4 || String(a.name || "").trim().toLowerCase(), a.type || ""].join("|");
  const isAggregate = t => Math.abs((+t.amount || 0) - 1364.54) < 0.005 &&
    /food & drink \(dec 1/i.test(t.name || "");
  function mergeTxns(localTxns, remoteTxns, localNewer, tombstones) {
    const dead = new Set((tombstones || []).map(d => d && d.id).filter(Boolean));
    const pref = (localNewer ? localTxns : remoteTxns) || [];
    const other = (localNewer ? remoteTxns : localTxns) || [];
    const out = [], seenIds = new Set(), counts = {};
    const take = t => {
      if (!t || dead.has(t.id)) return;
      out.push(t);
      if (t.id) seenIds.add(t.id);
      counts[txnKey(t)] = (counts[txnKey(t)] || 0) + 1;
    };
    pref.forEach(take);
    // Add from the other side only copies beyond the preferred side's
    // multiset count for that key (and never a second copy of an id).
    const otherCounts = {};
    for (const t of other) {
      if (!t || dead.has(t.id) || (t.id && seenIds.has(t.id))) continue;
      const k = txnKey(t);
      otherCounts[k] = (otherCounts[k] || 0) + 1;
      if (otherCounts[k] > (counts[k] || 0)) take(t);
    }
    // Seeded Dec food aggregate must not resurrect once real rows exist.
    const cleaned = out.length > 10 ? out.filter(t => !isAggregate(t)) : out;
    return cleaned.sort((a, b) =>
      String(a.date).localeCompare(String(b.date)) ||
      txnKey(a).localeCompare(txnKey(b)) ||
      String(a.id || "").localeCompare(String(b.id || "")));
  }
  function mergeAccounts(localAccts, remoteAccts, localNewer) {
    const byKey = new Map();
    const put = (a, isLocal) => {
      if (!a) return;
      const k = acctKey(a), cur = byKey.get(k);
      if (!cur) { byKey.set(k, a); return; }
      const ta = tsOf(a.updatedAt), tc = tsOf(cur.updatedAt);
      if (ta > tc || (ta === tc && isLocal === localNewer)) byKey.set(k, a);
    };
    (remoteAccts || []).forEach(a => put(a, false));
    (localAccts || []).forEach(a => put(a, true));
    return [...byKey.values()].sort((a, b) => acctKey(a).localeCompare(acctKey(b)));
  }
  const unionJSON = (a, b) => {
    const seen = new Set(), out = [];
    for (const x of [...(a || []), ...(b || [])]) {
      const k = JSON.stringify(x);
      if (!seen.has(k)) { seen.add(k); out.push(x); }
    }
    return out;
  };
  function mergeStates(localState, remoteState) {
    if (!remoteState) return localState;
    if (!localState) return remoteState;
    const lt = tsOf(localState.meta?.lastEditAt);
    const rt = tsOf(remoteState.meta?.lastEditAt);
    // Fresh/seed local (never edited) must not outrank real cloud data.
    const localNewer = lt > 0 && lt >= rt;
    const base = localNewer ? localState : remoteState;
    const tombstones = unionJSON(localState.meta?.deletedTxns,
      remoteState.meta?.deletedTxns);
    const merged = {
      ...remoteState, ...localState, ...base,
      txns: mergeTxns(localState.txns, remoteState.txns, localNewer, tombstones),
      accounts: mergeAccounts(localState.accounts, remoteState.accounts, localNewer),
      dismissed: unionJSON(localState.dismissed, remoteState.dismissed),
      snapshots: unionJSON(localState.snapshots, remoteState.snapshots),
      meta: {
        ...(remoteState.meta || {}), ...(localState.meta || {}), ...(base.meta || {}),
        deletedTxns: tombstones,
        lastEditAt: lt || rt ? new Date(Math.max(lt, rt)).toISOString() : null,
        serverDataAt: [localState.meta?.serverDataAt, remoteState.meta?.serverDataAt]
          .sort((x, y) => tsOf(y) - tsOf(x))[0] || null,
      },
    };
    return merged;
  }
  const sameState = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  /* Pure decision, unit-testable (kept for compatibility). */
  function decide(remoteState, localState) {
    if (!remoteState) return "push";
    const r = tsOf(remoteState.meta?.lastEditAt);
    const l = tsOf(localState.meta?.lastEditAt);
    if (r > l) return "adopt";
    if (l > r) return "push";
    return "none";
  }
  async function pull() {
    const res = await api("/rest/v1/booper_state?user_id=eq." + session.user.id + "&select=state,updated_at");
    if (!res.ok) throw new Error("pull " + res.status);
    const rows = await res.json();
    return rows && rows[0] ? rows[0] : null;
  }
  async function pushState(s) {
    const res = await api("/rest/v1/booper_state?on_conflict=user_id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({ user_id: session.user.id, state: s }),
    });
    if (!res.ok) throw new Error("push " + res.status);
  }
  function adoptMerged(merged) {
    try {
      localStorage.setItem(BACKUP_KEY, JSON.stringify({ savedAt: new Date().toISOString(), state }));
    } catch (e) {}
    state = migrate(merged);
    try { localStorage.setItem("booperMoneyV1", JSON.stringify(state)); } catch (e) {}
    applyTheme();
    render();
  }
  /* Pull, union-merge, adopt locally if changed, push if cloud changed.
     Returns "adopt"|"push"|"merge"|"none"|"signed-out"|"offline"|"error"
     so pull-to-refresh can message accurately. */
  async function syncNow() {
    if (!enabled || !session) return "signed-out";
    if (!navigator.onLine) { setStatus("offline"); return "offline"; }
    if (!(await sessionFresh())) return "signed-out";
    setStatus("syncing");
    let action = "none";
    try {
      const row = await pull();
      const remote = row?.state || null;
      const merged = migrate(mergeStates(state, remote));
      const localChanged = !sameState(merged, migrate(state));
      const remoteChanged = !remote || !sameState(merged, migrate(remote));
      if (localChanged) adoptMerged(merged);
      if (remoteChanged) await pushState(merged);
      action = localChanged && remoteChanged ? "merge"
        : localChanged ? "adopt" : remoteChanged ? "push" : "none";
      setMeta({ lastSyncedAt: new Date().toISOString() });
      setStatus(navigator.onLine ? "synced" : "offline");
      if (action === "adopt" || action === "merge")
        toast("Synced — merged newer data from the cloud");
    } catch (e) {
      if (status !== "offline") setStatus("error");
      action = navigator.onLine ? "error" : "offline";
    }
    if (typeof view !== "undefined" && view === "settings") {
      const line = document.getElementById("syncStatusLine");
      if (line) line.textContent = statusText();
    }
    return action;
  }
  /* A save-push is just a sync: pull-merge first, never blind-overwrite. */
  async function push() {
    if (!enabled || !session) return;
    if (pushing) { pushQueued = true; return; }
    pushing = true;
    try { await syncNow(); }
    finally {
      pushing = false;
      if (pushQueued) { pushQueued = false; schedulePush(300); }
    }
  }
  function schedulePush(delay = 2000) {
    if (!enabled || !session) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(push, delay);
  }
  /* Called from app.js save() after every successful local write. */
  function onSave() { schedulePush(2000); }

  /* ---------- Settings card (F2) ---------- */
  function cardHTML() {
    if (!enabled) return `
    <div class="card mt"><h2>Sync</h2>
      <p class="sub">Cross-device sync via Supabase is built in but not switched on yet —
      it turns on once the project keys are added. Until then everything stays on this device,
      and Export/Import backup above moves your data by hand.</p>
    </div>`;
    const face = faceCfg();
    if (!session) return `
    <div class="card mt"><h2>Sync</h2>
      <p class="sub">You're signed out. Sign in on the welcome screen — password or
      Face ID, right inside the app, no email-link detour to Safari.</p>
      <div class="flex" style="margin-top:14px">
        <button class="btn primary" id="goSignInBtn" type="button">Go to sign-in</button>
      </div>
      <p class="sub" id="syncStatusLine">${esc(statusText())}</p>
    </div>`;
    return `
    <div class="card mt"><h2>Sync</h2>
      <p class="sub">Signed in as <b>${esc(session.user?.email || "")}</b>. Edits sync automatically
      a couple of seconds after you make them.</p>
      <p class="sub" id="syncStatusLine">${esc(statusText())}</p>
      <div class="flex" style="margin-top:14px">
        <button class="btn primary" id="syncNowBtn">${icon("refresh")}Sync now</button>
        <button class="btn" id="syncOutBtn">Sign out</button>
      </div>
      <div class="sync-sub">
        <h3>Password sign-in</h3>
        <p class="sub">Set a password so you can sign in inside the app — no more
        email links opening Safari while the home-screen app stays stale.</p>
        <form class="sync-form sync-stack" id="setPwForm">
          <input class="input" id="newPw" type="password" required minlength="8"
            autocomplete="new-password" placeholder="New password (8+ characters)" aria-label="New password">
          <input class="input" id="newPw2" type="password" required minlength="8"
            autocomplete="new-password" placeholder="Confirm password" aria-label="Confirm password">
          <button class="btn primary" type="submit" id="setPwBtn">Set password</button>
        </form>
      </div>
      <div class="sync-sub">
        <h3>Face ID unlock</h3>
        <p class="sub">${face?.enabled
          ? `On for this device${face.mode === "supabase" ? " (Supabase passkey)" : ""}. The app locks on open and after 5 minutes away; your password always works as fallback.`
          : `Lock the app behind Face ID on this device. Honest fine print: this guards the app on this phone — your session and data already live here — while your password is what signs you in to the cloud.`}</p>
        <div class="flex" style="margin-top:10px">
          ${face?.enabled
            ? `<button class="btn" id="faceOffBtn" type="button">Turn off Face ID</button>`
            : `<button class="btn primary" id="faceOnBtn" type="button">${icon("lock")}Enable Face ID</button>`}
        </div>
      </div>
    </div>`;
  }
  function bindCard() {
    const goSi = document.getElementById("goSignInBtn");
    if (goSi) goSi.onclick = () => showSignIn();
    const form = document.getElementById("syncForm");
    if (form) form.onsubmit = async e => {
      e.preventDefault();
      const email = document.getElementById("syncEmail").value.trim();
      const btn = document.getElementById("syncSend");
      btn.disabled = true; btn.textContent = "Sending…";
      try {
        await sendMagicLink(email);
        toast("Check your email — tap the sign-in link on this device");
        btn.textContent = "Link sent ✓";
      } catch (err) {
        toast(err.message || "Couldn't send the link — try again.");
        btn.disabled = false; btn.textContent = "Email me a link";
      }
    };
    const pwForm = document.getElementById("pwForm");
    if (pwForm) pwForm.onsubmit = async e => {
      e.preventDefault();
      const btn = document.getElementById("pwSend");
      btn.disabled = true; btn.textContent = "Signing in…";
      try {
        await signInPassword(document.getElementById("pwEmail").value.trim(),
          document.getElementById("pwPassword").value);
        toast("Signed in — syncing your data");
      } catch (err) {
        toast(err.message || "Sign-in failed — check email and password.");
        btn.disabled = false; btn.textContent = "Sign in";
      }
    };
    const pk = document.getElementById("passkeyBtn");
    if (pk) pk.onclick = async () => {
      pk.disabled = true;
      try {
        const r = await signInSupabasePasskey();
        if (r === "disabled")
          toast(faceCfg()?.enabled
            ? "Face ID here unlocks the app once signed in — use your password this time."
            : "Passkey sign-in isn't enabled yet — use your password.");
        else toast("Signed in with Face ID");
      } catch (err) {
        toast(err.name === "NotAllowedError" ? "Face ID was cancelled."
          : (err.message || "Face ID sign-in failed — use your password."));
      } finally { pk.disabled = false; }
    };
    const setPw = document.getElementById("setPwForm");
    if (setPw) setPw.onsubmit = async e => {
      e.preventDefault();
      const a = document.getElementById("newPw").value;
      const b = document.getElementById("newPw2").value;
      if (a !== b) { toast("Passwords don't match."); return; }
      const btn = document.getElementById("setPwBtn");
      btn.disabled = true; btn.textContent = "Saving…";
      try {
        await setPassword(a);
        setPw.reset();
        toast("Password set — you can sign in inside the app now");
        btn.textContent = "Password set ✓";
      } catch (err) {
        toast(err.message || "Couldn't set password — try again.");
        btn.disabled = false; btn.textContent = "Set password";
      }
    };
    const faceOn = document.getElementById("faceOnBtn");
    if (faceOn) faceOn.onclick = async () => {
      faceOn.disabled = true; faceOn.textContent = "Setting up Face ID…";
      try {
        const mode = await enableFaceId();
        toast(mode === "supabase" ? "Face ID passkey registered"
          : "Face ID unlock is on for this device");
        renderSettings();
      } catch (err) {
        toast(err.message || "Couldn't enable Face ID.");
        faceOn.disabled = false; faceOn.textContent = "Enable Face ID";
      }
    };
    const faceOff = document.getElementById("faceOffBtn");
    if (faceOff) faceOff.onclick = () => { disableFaceId(); toast("Face ID unlock off"); renderSettings(); };
    const now = document.getElementById("syncNowBtn");
    if (now) now.onclick = async () => { now.disabled = true; await syncNow(); now.disabled = false; };
    const out = document.getElementById("syncOutBtn");
    if (out) out.onclick = signOut;
  }

  /* ---------- Boot ---------- */
  const dot = document.getElementById("syncDot");
  if (dot) dot.onclick = () => go("settings");
  setStatus(status);
  if (enabled && !session)
    showSignIn(location.hash.includes("access_token") ? { loading: "Finishing sign-in…" } : {});
  else showLock();
  window.addEventListener("online", () => { if (session) syncNow(); });
  window.addEventListener("offline", () => { if (session) setStatus("offline"); });
  if (enabled) {
    handleAuthReturn().then(returned => {
      if (!returned && session) syncNow();
      else if (!session && !document.getElementById("signInScreen")) showSignIn();
    });
  }

  return { enabled, onSave, cardHTML, bindCard, syncNow, signInPassword, setPassword, enableFaceId, disableFaceId, showLock, showSignIn,
    get status() { return status; },
    get signedIn() { return !!session; },
    _test: { decide, mergeStates, mergeTxns, mergeAccounts, tsOf, parseHash, b64uToBuf, bufToB64u, decodeOptions, credToJSON, faceCfg, get status() { return status; } } };
})();
