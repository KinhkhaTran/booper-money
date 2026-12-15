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
 * Auth is an email magic link; the session returns in the URL hash.
 * Conflict rule: last-write-wins by state.meta.lastEditAt; the overwritten
 * local state is kept in localStorage "booperMoneyBackup" before adopting.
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
      toast("Sync session expired — sign in again in Settings.");
      if (typeof view !== "undefined" && view === "settings") renderSettings();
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
    if (parsed.error) { toast("Sign-in link problem: " + parsed.error); return true; }
    saveSession({ ...parsed, user: null });
    try {
      const res = await api("/auth/v1/user");
      if (!res.ok) throw new Error("user fetch failed");
      const user = await res.json();
      saveSession({ ...parsed, user: { id: user.id, email: user.email } });
      toast("Signed in — syncing your data");
      await syncNow();
      if (typeof view !== "undefined" && view === "settings") renderSettings();
    } catch (e) {
      saveSession(null);
      setStatus("signed-out");
      toast("Sign-in didn't finish — try the link again.");
    }
    return true;
  }
  async function signOut() {
    try { await api("/auth/v1/logout", { method: "POST" }, false); } catch (e) {}
    saveSession(null);
    setStatus("signed-out");
    toast("Signed out of sync — data stays on this device.");
    if (typeof view !== "undefined" && view === "settings") renderSettings();
  }

  /* ---------- Sync core ---------- */
  /* Pure decision, unit-testable: which side wins? */
  function decide(remoteState, localState) {
    if (!remoteState) return "push";
    const r = Date.parse(remoteState.meta?.lastEditAt || 0) || 0;
    const l = Date.parse(localState.meta?.lastEditAt || 0) || 0;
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
  async function push() {
    if (!enabled || !session) return;
    if (pushing) { pushQueued = true; return; }
    if (!(await sessionFresh())) return;
    pushing = true;
    setStatus("syncing");
    try {
      const res = await api("/rest/v1/booper_state?on_conflict=user_id", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ user_id: session.user.id, state }),
      });
      if (!res.ok) throw new Error("push " + res.status);
      setMeta({ lastSyncedAt: new Date().toISOString() });
      setStatus(navigator.onLine ? "synced" : "offline");
    } catch (e) {
      if (status !== "offline") setStatus("error");
    } finally {
      pushing = false;
      if (pushQueued) { pushQueued = false; schedulePush(300); }
    }
  }
  function adopt(remoteState) {
    try {
      localStorage.setItem(BACKUP_KEY, JSON.stringify({ savedAt: new Date().toISOString(), state }));
    } catch (e) {}
    state = migrate(remoteState);
    try { localStorage.setItem("booperMoneyV1", JSON.stringify(state)); } catch (e) {}
    applyTheme();
    render();
  }
  /* Returns the outcome ("adopt"|"push"|"none"|"signed-out"|"offline"|"error")
     so callers like pull-to-refresh can message accurately. */
  async function syncNow() {
    if (!enabled || !session) return "signed-out";
    if (!navigator.onLine) { setStatus("offline"); return "offline"; }
    if (!(await sessionFresh())) return "signed-out";
    setStatus("syncing");
    let action;
    try {
      const row = await pull();
      action = decide(row?.state, state);
      if (action === "adopt") {
        adopt(row.state);
        setMeta({ lastSyncedAt: new Date().toISOString() });
        setStatus("synced");
        toast("Synced — loaded newer data from the cloud");
      } else if (action === "push") {
        await push();
      } else {
        setMeta({ lastSyncedAt: new Date().toISOString() });
        setStatus("synced");
      }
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
    if (!session) return `
    <div class="card mt"><h2>Sync</h2>
      <p class="sub">Sign in to sync this device with the cloud copy — same data on phone and
      computer, and the morning bank refresh lands automatically. No password: we email you a link.</p>
      <form class="sync-form" id="syncForm">
        <input class="input" id="syncEmail" type="email" required autocomplete="email"
          placeholder="you@example.com" aria-label="Email for sign-in link">
        <button class="btn primary" type="submit" id="syncSend">Email me a sign-in link</button>
      </form>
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
    </div>`;
  }
  function bindCard() {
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
        btn.disabled = false; btn.textContent = "Email me a sign-in link";
      }
    };
    const now = document.getElementById("syncNowBtn");
    if (now) now.onclick = async () => { now.disabled = true; await syncNow(); now.disabled = false; };
    const out = document.getElementById("syncOutBtn");
    if (out) out.onclick = signOut;
  }

  /* ---------- Boot ---------- */
  const dot = document.getElementById("syncDot");
  if (dot) dot.onclick = () => go("settings");
  setStatus(status);
  window.addEventListener("online", () => { if (session) syncNow(); });
  window.addEventListener("offline", () => { if (session) setStatus("offline"); });
  if (enabled) {
    handleAuthReturn().then(returned => {
      if (!returned && session) syncNow();
    });
  }

  return { enabled, onSave, cardHTML, bindCard, syncNow,
    get status() { return status; },
    get signedIn() { return !!session; },
    _test: { decide, parseHash, get status() { return status; } } };
})();
