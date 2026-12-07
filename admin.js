// Life Player · panel administrateur et revendeurs.
// Base Supabase : lecture directe des tables (protégées par RLS) et actions par fonctions (rpc).
"use strict";

const $ = (id) => document.getElementById(id);
const { t } = I18N;
const cfg = window.LIFE_CONFIG || {};
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const DAY = 86400000;
const fmtDate = (d) => d ? new Date(d).toLocaleDateString(I18N.locale(), { day: "numeric", month: "short", year: "numeric" }) : "—";
const fmtDateTime = (d) => d ? new Date(d).toLocaleString(I18N.locale(), { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";
const fmtAgo = (d) => I18N.ago(d ? new Date(d).getTime() : 0);
function fmtIn(ms) {                 // « dans 27 j », « dans 3 mois », « il y a 2 j »
  const days = Math.round((ms - Date.now()) / DAY);
  if (days < 0) return t("ago_d", { n: -days });
  if (days === 0) return t("in_today");
  if (days < 60) return t("in_days", { n: days });
  if (days < 730) return t("in_months", { n: Math.round(days / 30.4) });
  return t("in_years", { n: Math.round(days / 365) });
}
function msg(id, text, ok) { const m = $(id); m.textContent = text; m.className = "msg show " + (ok ? "ok" : "err"); }
function clearMsg(id) { $(id).className = "msg"; }
function macInput(el) {
  el.addEventListener("input", () => {
    const hex = el.value.toUpperCase().replace(/[^0-9A-F]/g, "").slice(0, 12);
    el.value = hex.match(/.{1,2}/g)?.join(":") ?? "";
  });
}
const validMac = (m) => /^[0-9A-F]{2}(:[0-9A-F]{2}){5}$/.test(m);
function toast(text) {
  const el = document.createElement("div");
  el.className = "toast"; el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.classList.add("out"), 2600);
  setTimeout(() => el.remove(), 3200);
}

if (!cfg.url || !cfg.anonKey) {
  document.body.innerHTML = `<div class="wrap narrow"><div class="card" style="margin-top:40px"><p class="help">${t("not_configured")}</p></div></div>`;
  throw new Error("config manquante");
}
const sb = supabase.createClient(cfg.url, cfg.anonKey);

let me = null, settings = null, devices = [], profiles = {}, signup = false;
let page = "dashboard", pill = "all", view = localStorage.getItem("lp_view") || "list";

async function rpc(name, args) {
  const { data, error } = await sb.rpc(name, args);
  if (error) throw new Error(I18N.isServerMessage(error.message) ? I18N.serverError(error.message) : t("c_err_server"));
  return data;
}
const isAdmin = () => me && me.role === "admin";

// ================================================================ Appareils : état, système, playlists
function deviceStatus(d) {
  const now = Date.now();
  if (d.blocked) return "blocked";
  if (d.lifetime) return "active";
  if (d.expires_at && new Date(d.expires_at) > now) return "active";
  if (new Date(d.trial_ends) > now) return "trial";
  return "expired";
}
function expiryMs(d) {
  if (d.lifetime) return null;
  const a = d.expires_at ? new Date(d.expires_at).getTime() : 0, b = new Date(d.trial_ends).getTime();
  return Math.max(a, b);
}
function expiringSoon(d) {
  const st = deviceStatus(d), e = expiryMs(d);
  return (st === "active" || st === "trial") && e != null && e - Date.now() <= 7 * DAY;
}
function platform(d) {
  const v = d.app_version || "";
  if (!v) return { key: "unknown", label: t("pf_never"), version: "" };
  const version = (v.match(/(\d+(\.\d+)+)\s*$/) || [])[1] || "";
  if (/samsung|tizen/i.test(v)) return { key: "samsung", label: "Samsung", version };
  return { key: "android", label: "Android", version };
}
function hostOf(raw) {
  try { return new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : "http://" + raw).host.toLowerCase(); } catch { return ""; }
}
function playlistLabel(p) {
  if (!p) return "—";
  const host = hostOf(p.type === "xtream" ? p.server : p.url) || (p.type === "xtream" ? "Xtream" : "M3U");
  return p.name ? `${p.name} · ${host}` : (p.type === "xtream" ? "Xtream · " : "M3U · ") + host;
}
function plKey(p) {
  if (!p) return "";
  return p.type === "xtream" ? ["x", p.server, p.user, p.pass].join("|") : ["m", p.url].join("|");
}
function tvPlaylists(d) {
  const cur = d.tv_playlist;
  if (!cur || !cur.type) return [];
  return Array.isArray(cur.list) && cur.list.length ? cur.list : [cur];
}
function isWaiting(d) {
  if (!d.playlist) return false;
  const sentAt = d.playlist_at ? new Date(d.playlist_at) : null;
  const tvAt = d.tv_playlist_at ? new Date(d.tv_playlist_at) : null;
  const known = tvPlaylists(d).some((p) => plKey(p) === plKey(d.playlist));
  return !known && (!tvAt || sentAt > tvAt);
}
/** Ordres (modifier / supprimer) que la télé n'a pas encore appliqués */
function pendingCmds(d) {
  const tvAt = d.tv_playlist_at ? new Date(d.tv_playlist_at).getTime() : 0;
  return (d.pl_cmds || []).filter((c) => c.id > tvAt);
}

// ================================================================ Connexion
function renderLoginTexts() {
  $("loginTitle").textContent = t(signup ? "l_signup_title" : "l_title");
  $("loginBtn").textContent = t(signup ? "l_signup" : "l_login");
  $("toggleSignup").textContent = t(signup ? "l_to_login" : "l_to_signup");
  $("loginHelp").textContent = t(signup ? "l_signup_help" : "l_help");
}
$("toggleSignup").addEventListener("click", (e) => {
  e.preventDefault();
  signup = !signup;
  renderLoginTexts();
  $("password").autocomplete = signup ? "new-password" : "current-password";
});
$("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = $("email").value.trim(), password = $("password").value;
  $("loginBtn").disabled = true;
  try {
    if (signup) {
      const { data, error } = await sb.auth.signUp({ email, password });
      if (error) throw error;
      if (!data.session) return msg("loginMsg", t("l_created"), true);
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
    }
    await start();
  } catch (err) {
    const m = err.message || "";
    msg("loginMsg", /Invalid login/i.test(m) ? t("l_bad") : /not confirmed/i.test(m) ? t("l_unconfirmed")
      : err instanceof TypeError ? t("net_error") : t("l_error"), false);
  } finally {
    $("loginBtn").disabled = false;
  }
});
document.querySelectorAll("[data-logout]").forEach((b) => b.addEventListener("click", async () => { await sb.auth.signOut(); location.reload(); }));

async function start() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { if (location.hash === "#signup") signup = true; $("loginView").classList.remove("hidden"); renderLoginTexts(); return; }
  $("loginView").classList.add("hidden");
  const { data: prof, error } = await sb.from("profiles").select("*").eq("id", session.user.id).single();
  if (error || !prof) { $("loginView").classList.remove("hidden"); msg("loginMsg", t("l_no_profile"), false); return; }
  me = prof;
  if (me.role === "pending" || me.role === "disabled") {
    $("waitingText").textContent = t(me.role === "pending" ? "w_pending" : "w_disabled");
    $("waitingView").classList.remove("hidden");
    return;
  }
  document.querySelectorAll(".admin-only").forEach((el) => el.classList.toggle("hidden", !isAdmin()));
  $("appView").classList.remove("hidden");
  renderMe();
  const { data: s } = await sb.from("settings").select("*").single();
  settings = s;
  await loadDevices();
  const fromHash = location.hash.slice(1);
  go(document.querySelector(`#nav a[data-page="${fromHash}"]`) && !document.querySelector(`#nav a[data-page="${fromHash}"]`).classList.contains("hidden") ? fromHash : "dashboard");
  loadReportBadge();
}

function renderMe() {
  $("who").innerHTML = `<b>${esc(me.email)}</b><br><span class="badge b-${me.role}">${esc(t("r_" + me.role))}</span>`;
  $("creditValue").textContent = isAdmin() ? "∞" : me.credits;
  $("creditCard").title = isAdmin() ? t("credits_admin") : "";
}
async function refreshMe() {
  const { data } = await sb.from("profiles").select("*").eq("id", me.id).single();
  if (data) { me = data; renderMe(); }
}

// ================================================================ Navigation
const PAGES = ["dashboard", "customers", "check", "activity", "hosts", "reports", "balance", "transfer", "resellers", "settings"];
function go(p) {
  if (!PAGES.includes(p)) p = "dashboard";
  page = p;
  if (location.hash.slice(1) !== p) history.replaceState(null, "", "#" + p);
  document.querySelectorAll("#nav a").forEach((a) => a.classList.toggle("on", a.dataset.page === p));
  document.querySelectorAll(".page").forEach((s) => s.classList.toggle("hidden", s.id !== "page-" + p));
  $("pageTitle").textContent = t("p_" + p);
  document.body.classList.remove("side-open");
  renderPage();
}
function renderPage() {
  switch (page) {
    case "dashboard": return renderDashboard();
    case "customers": return renderCustomers();
    case "check": return;
    case "activity": return loadActivity();
    case "hosts": return renderHosts();
    case "reports": return loadReports();
    case "balance": return loadBalance();
    case "transfer": return renderTransfer();
    case "resellers": return loadResellers();
    case "settings": return fillSettings();
  }
}
document.querySelectorAll("#nav a").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); go(a.dataset.page); }));
document.addEventListener("click", (e) => {
  const g = e.target.closest("[data-goto]");
  if (!g) return;
  e.preventDefault();
  if (g.dataset.filter) pill = g.dataset.filter;
  go(g.dataset.goto);
});
$("burger").addEventListener("click", () => document.body.classList.add("side-open"));
$("sideClose").addEventListener("click", () => document.body.classList.remove("side-open"));
$("sideShade").addEventListener("click", () => document.body.classList.remove("side-open"));
document.querySelectorAll("dialog [data-close]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));

document.addEventListener("langchange", () => {
  renderLoginTexts();
  if (!me) return;
  if (me.role === "pending" || me.role === "disabled") { $("waitingText").textContent = t(me.role === "pending" ? "w_pending" : "w_disabled"); return; }
  renderMe();
  $("pageTitle").textContent = t("p_" + page);
  renderPage();
});

// ================================================================ Données
async function loadProfiles() {
  if (!isAdmin()) return;
  const { data } = await sb.from("profiles").select("*").order("created_at");
  profiles = Object.fromEntries((data || []).map((p) => [p.id, p]));
}
async function loadDevices() {
  await loadProfiles();
  const { data, error } = await sb.from("devices").select("*").order("last_seen", { ascending: false, nullsFirst: false });
  if (error) { toast(t("c_err_server")); return; }
  devices = data || [];
}
async function reloadAll() { await Promise.all([loadDevices(), refreshMe()]); renderPage(); }

// ================================================================ Tableau de bord
function stat(n, label, cls, go_, filter) {
  const attrs = go_ ? ` data-goto="${go_}"${filter ? ` data-filter="${filter}"` : ""} role="button" tabindex="0"` : "";
  return `<div class="stat ${cls || ""}"${attrs}><div class="n">${n}</div><div class="l">${esc(label)}</div></div>`;
}
async function renderDashboard() {
  const by = (s) => devices.filter((d) => deviceStatus(d) === s).length;
  const soon = devices.filter(expiringSoon);
  $("dashStats").innerHTML = [
    stat(devices.length, t("s_tvs"), "", "customers", "every"),
    stat(by("active"), t("s_active"), "ok", "customers", "active"),
    stat(by("trial"), t("s_trial"), "", "customers", "trial"),
    stat(soon.length, t("s_soon"), "warn", "customers", "soon"),
    stat(by("expired") + by("blocked"), t("s_expired"), "bad", "customers", "expired"),
    stat(isAdmin() ? "∞" : me.credits, t("s_credits"), "gold", "balance"),
  ].join("");

  // Systèmes
  const pf = {};
  devices.forEach((d) => { const k = platform(d).key; pf[k] = (pf[k] || 0) + 1; });
  const total = devices.length || 1;
  $("dashPlatforms").innerHTML = devices.length ? [["android", "Android"], ["samsung", "Samsung"], ["unknown", t("pf_never")]]
    .filter(([k]) => pf[k]).map(([k, l]) => `<div class="meter"><div class="meter-l"><span>${esc(l)}</span><b>${pf[k]}</b></div>
      <div class="meter-bar"><i class="pf-${k}" style="width:${Math.round(pf[k] * 100 / total)}%"></i></div></div>`).join("")
    : `<div class="empty small">${esc(t("devices_empty"))}</div>`;

  // Listes courtes
  const line = (d, right) => `<div class="mini" data-open="${esc(d.mac)}"><span class="mono">${esc(d.mac)}</span>
    <span class="muted ellipsis">${esc(d.note || "")}</span><span class="right">${right}</span></div>`;
  $("dashSoon").innerHTML = soon.length
    ? soon.sort((a, b) => expiryMs(a) - expiryMs(b)).slice(0, 6).map((d) => line(d, `<span class="badge b-trial">${esc(fmtIn(expiryMs(d)))}</span>`)).join("")
    : `<div class="empty small">${esc(t("d_none_soon"))}</div>`;
  const recent = devices.filter((d) => d.last_seen).slice(0, 6);
  $("dashRecent").innerHTML = recent.length
    ? recent.map((d) => line(d, `<span class="muted">${esc(fmtAgo(d.last_seen))}</span>`)).join("")
    : `<div class="empty small">${esc(t("devices_empty"))}</div>`;

  // Activations sur 30 jours
  const since = new Date(Date.now() - 29 * DAY); since.setHours(0, 0, 0, 0);
  const { data } = await sb.from("activations").select("at, plan").gte("at", since.toISOString()).limit(5000);
  const days = Array.from({ length: 30 }, (_, i) => ({ d: new Date(since.getTime() + i * DAY), n: 0 }));
  (data || []).forEach((a) => {
    const i = Math.floor((new Date(a.at) - since) / DAY);
    if (i >= 0 && i < 30) days[i].n++;
  });
  const max = Math.max(1, ...days.map((x) => x.n));
  $("dashBars").innerHTML = days.map((x) => `<div class="bar" title="${esc(x.d.toLocaleDateString(I18N.locale()))} : ${x.n}"><i style="height:${Math.round(x.n * 100 / max)}%"></i></div>`).join("");
  const sum = days.reduce((s, x) => s + x.n, 0);
  $("dashBarsNote").textContent = t("d_act_total", { n: sum });
}
$("dashSoon").addEventListener("click", openFromMini);
$("dashRecent").addEventListener("click", openFromMini);
function openFromMini(e) {
  const m = e.target.closest("[data-open]");
  if (!m) return;
  $("search").value = m.dataset.open;
  pill = "every";
  go("customers");
}

// ================================================================ Clients
const PILLS = [
  ["all", "pl_active_all", (d) => ["active", "trial"].includes(deviceStatus(d))],
  ["soon", "pl_soon", expiringSoon],
  ["expired", "pl_expired", (d) => deviceStatus(d) === "expired"],
  ["blocked", "pl_blocked", (d) => deviceStatus(d) === "blocked"],
  ["trial", "pl_trial", (d) => deviceStatus(d) === "trial"],
  ["active", "pl_paid", (d) => deviceStatus(d) === "active"],
  ["every", "pl_every", () => true],
];
function filteredDevices() {
  const q = $("search").value.trim().toLowerCase().replace(/[-\s]/g, ":");
  const pf = $("platform").value;
  const test = (PILLS.find((p) => p[0] === pill) || PILLS[0])[2];
  return devices.filter((d) => test(d) && (!pf || platform(d).key === pf) &&
    (!q || d.mac.toLowerCase().includes(q) || (d.note || "").toLowerCase().includes(q) ||
      tvPlaylists(d).some((p) => (p.name || "").toLowerCase().includes(q) || hostOf(p.server || p.url || "").includes(q)) ||
      (isAdmin() && (profiles[d.owner]?.email || "").toLowerCase().includes(q))));
}
function renderPills() {
  $("pills").innerHTML = PILLS.map(([k, label, test]) => {
    const n = devices.filter(test).length;
    if (!n && k !== pill && !["all", "every"].includes(k)) return "";
    return `<button type="button" data-pill="${k}" class="${k === pill ? "on" : ""}"><i class="dot dot-${k}"></i>${esc(t(label))} <b>${n}</b></button>`;
  }).join("");
}
$("pills").addEventListener("click", (e) => {
  const b = e.target.closest("[data-pill]");
  if (!b) return;
  pill = b.dataset.pill;
  renderCustomers();
});
$("search").addEventListener("input", () => renderCustomers());
$("platform").addEventListener("change", () => renderCustomers());
document.querySelectorAll("#viewSeg button").forEach((b) => b.addEventListener("click", () => {
  view = b.dataset.view;
  localStorage.setItem("lp_view", view);
  renderCustomers();
}));

function subscriptionHtml(d) {
  const st = deviceStatus(d), e = expiryMs(d);
  const when = d.lifetime ? `<b>${esc(t("lifetime"))}</b>` : `<b>${esc(fmtDate(e))}</b> <span class="muted">· ${esc(fmtIn(e))}</span>`;
  return `<span class="badge b-${st}">${esc(t("st_" + st))}</span><div class="sub">${when}</div>`;
}
function deviceHtml(d) {
  const p = platform(d);
  const owner = isAdmin() && d.owner ? `<div class="muted small ellipsis" title="${esc(t("h_reseller"))}">♟ ${esc(profiles[d.owner]?.email || "?")}</div>` : "";
  return `<div class="dev"><span class="mono mac-big">${esc(d.mac)}</span><button class="icon-btn" data-copy="${esc(d.mac)}" title="${esc(t("copy"))}">⧉</button></div>
    <div class="chips"><span class="chip pf-${p.key}">${p.key === "samsung" ? "▭" : p.key === "android" ? "▣" : "○"} ${esc(p.label)}</span>${p.version ? `<span class="muted small">v${esc(p.version)}</span>` : ""}</div>${owner}`;
}
function noteHtml(d) {
  return d.note
    ? `<button class="note" data-note title="${esc(t("note_edit"))}">${esc(d.note)} <span class="pen">✎</span></button>`
    : `<button class="note empty-note" data-note>${esc(t("note_add"))} <span class="pen">✎</span></button>`;
}
function playlistCell(d) {
  const all = tvPlaylists(d);
  let html = d.tv_playlist && d.tv_playlist.type ? `<span class="ellipsis pl-name">${esc(playlistLabel(d.tv_playlist))}</span>` : `<span class="muted">${esc(t("none_on_tv"))}</span>`;
  if (all.length > 1) html += ` <span class="badge b-count" title="${esc(all.map(playlistLabel).join("\n"))}">+${all.length - 1}</span>`;
  if (isWaiting(d) || pendingCmds(d).length) html += `<div class="pending small">⏳ ${esc(t("pl_pending_short"))}</div>`;
  return html;
}
function seenHtml(d) {
  return d.last_seen ? `<b>${esc(fmtAgo(d.last_seen))}</b><div class="muted small">${esc(fmtDateTime(d.last_seen))}</div>` : `<span class="muted">${esc(t("never"))}</span>`;
}
function renderCustomers() {
  renderPills();
  document.querySelectorAll("#viewSeg button").forEach((x) => x.classList.toggle("on", x.dataset.view === view));
  const list = filteredDevices();
  const empty = !list.length;
  $("clientsEmpty").textContent = devices.length ? t("clients_none_match") : t("devices_empty");
  $("clientsEmpty").classList.toggle("hidden", !empty);
  $("listWrap").classList.toggle("hidden", view !== "list" || empty);
  $("clientCards").classList.toggle("hidden", view !== "cards" || empty);
  if (view === "list") {
    $("clientRows").innerHTML = list.map((d) => `<tr data-mac="${esc(d.mac)}">
      <td>${deviceHtml(d)}</td><td class="note-cell">${noteHtml(d)}</td><td>${subscriptionHtml(d)}</td>
      <td>${seenHtml(d)}</td><td class="pl-cell">${playlistCell(d)}</td>
      <td class="row-actions"><button class="primary small" data-act="playlist">☰ ${esc(t("a_playlist"))}</button><button class="icon-btn more" data-act="menu" title="${esc(t("more"))}">⋯</button></td></tr>`).join("");
  } else {
    $("clientCards").innerHTML = list.map((d) => `<div class="card ccard" data-mac="${esc(d.mac)}">
      <div class="ccard-head"><div>${deviceHtml(d)}</div><button class="icon-btn more" data-act="menu" title="${esc(t("more"))}">⋯</button></div>
      <div class="note-cell">${noteHtml(d)}</div>
      <div class="ccard-grid"><div><div class="k">${esc(t("h_subscription"))}</div>${subscriptionHtml(d)}</div>
        <div><div class="k">${esc(t("h_last_seen"))}</div>${seenHtml(d)}</div></div>
      <div class="k">${esc(t("h_playlist"))}</div><div class="pl-cell">${playlistCell(d)}</div>
      <button class="primary small" style="width:100%;margin-top:12px" data-act="playlist">☰ ${esc(t("a_playlist"))}</button></div>`).join("");
  }
}

// Clic dans la liste / les cartes
async function onClientClick(e) {
  const holder = e.target.closest("[data-mac]");
  if (!holder) return;
  const d = devices.find((x) => x.mac === holder.dataset.mac);
  if (!d) return;
  const copy = e.target.closest("[data-copy]");
  if (copy) { navigator.clipboard?.writeText(copy.dataset.copy); toast(t("copied")); return; }
  if (e.target.closest("[data-note]")) return editNote(d, e.target.closest(".note-cell"));
  const act = e.target.closest("[data-act]");
  if (!act) return;
  if (act.dataset.act === "playlist") return openPlaylists(d);
  if (act.dataset.act === "menu") return openMenu(d, act);
}
$("clientRows").addEventListener("click", onClientClick);
$("clientCards").addEventListener("click", onClientClick);

function editNote(d, cell) {
  if (cell.querySelector("input")) return;
  cell.innerHTML = `<input class="note-input" maxlength="200" value="${esc(d.note || "")}" placeholder="${esc(t("note_ph"))}">`;
  const input = cell.querySelector("input");
  input.focus(); input.select();
  let done = false;
  const finish = async (save) => {
    if (done) return; done = true;
    const v = input.value.trim();
    if (save && v !== (d.note || "")) {
      try { await rpc("panel_set_note", { p_mac: d.mac, p_note: v }); d.note = v || null; toast(t("saved")); }
      catch (err) { toast(err.message); }
    }
    cell.innerHTML = noteHtml(d);
  };
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") finish(true); if (e.key === "Escape") finish(false); });
  input.addEventListener("blur", () => finish(true));
}

// Menu « ⋯ »
let menuDevice = null;
function openMenu(d, anchor) {
  menuDevice = d;
  const m = $("rowMenu");
  const st = deviceStatus(d);
  const cost = (plan) => isAdmin() ? "" : ` <span class="muted">· ${esc(I18N.credits(plan === "year" ? settings.credits_year : settings.credits_lifetime))}</span>`;
  m.innerHTML = `
    <button data-m="year">＋ ${esc(t("m_year"))}${cost("year")}</button>
    ${d.lifetime ? "" : `<button data-m="lifetime">∞ ${esc(t("m_lifetime"))}${cost("lifetime")}</button>`}
    <button data-m="playlist">☰ ${esc(t("a_playlist"))}</button>
    <button data-m="note">✎ ${esc(t("note_edit"))}</button>
    <button data-m="history">↻ ${esc(t("m_history"))}</button>
    <hr>
    <button data-m="code" title="${esc(t("a_code_tip"))}">⟲ ${esc(t("m_code"))}</button>
    <button data-m="block" class="${st === "blocked" ? "" : "danger"}">${st === "blocked" ? "✓ " + esc(t("a_unblock")) : "⛔ " + esc(t("a_block"))}</button>
    ${isAdmin() ? `<button data-m="delete" class="danger">🗑 ${esc(t("m_delete"))}</button>` : ""}`;
  m.classList.remove("hidden");
  const r = anchor.getBoundingClientRect();
  const w = m.offsetWidth, h = m.offsetHeight;
  let left = Math.min(window.innerWidth - w - 8, r.right - w), top = r.bottom + 6;
  if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 6);
  m.style.left = Math.max(8, left) + "px"; m.style.top = top + "px";
}
function closeMenu() { $("rowMenu").classList.add("hidden"); }
document.addEventListener("click", (e) => { if (!e.target.closest("#rowMenu") && !e.target.closest("[data-act=menu]")) closeMenu(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });
window.addEventListener("scroll", closeMenu, true);
$("rowMenu").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-m]");
  if (!b) return;
  const d = menuDevice;
  closeMenu();
  const mac = d.mac;
  try {
    switch (b.dataset.m) {
      case "year":
      case "lifetime": {
        const plan = b.dataset.m;
        const planText = t(plan === "year" ? "plan_year" : "plan_lifetime");
        const cost = isAdmin() ? 0 : (plan === "year" ? settings.credits_year : settings.credits_lifetime);
        if (!confirm(cost ? t("q_activate_cost", { mac, plan: planText, cost: I18N.credits(cost) }) : t("q_activate", { mac, plan: planText }))) return;
        await rpc("panel_activate", { p_mac: mac, p_plan: plan });
        toast(t("done_activated"));
        break;
      }
      case "playlist": return openPlaylists(d);
      case "note": {
        const cell = document.querySelector(`[data-mac="${mac}"] .note-cell`);
        return cell ? editNote(d, cell) : null;
      }
      case "history": $("actSearch").value = mac; return go("activity");
      case "code":
        if (!confirm(t("q_code", { mac }))) return;
        await rpc("panel_reset_code", { p_mac: mac });
        toast(t("done_code"));
        break;
      case "block":
        if (!confirm(t(d.blocked ? "q_unblock" : "q_block", { mac }))) return;
        await rpc("panel_set_blocked", { p_mac: mac, p_blocked: !d.blocked });
        break;
      case "delete":
        if (!confirm(t("q_delete", { mac }))) return;
        await rpc("panel_delete_device", { p_mac: mac });
        break;
    }
    await reloadAll();
  } catch (err) { alert(err.message); }
});

// Export (sans identifiants ni mots de passe)
$("btnExport").addEventListener("click", () => {
  const rows = filteredDevices();
  const head = ["MAC", t("h_status"), t("h_expires"), t("h_last_seen"), t("h_system"), t("h_version"), t("h_note"), t("h_playlist")];
  if (isAdmin()) head.push(t("h_reseller"));
  const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [head.map(cell).join(";")].concat(rows.map((d) => {
    const p = platform(d);
    const r = [d.mac, t("st_" + deviceStatus(d)), d.lifetime ? t("lifetime") : new Date(expiryMs(d)).toISOString().slice(0, 10),
      d.last_seen ? new Date(d.last_seen).toISOString().slice(0, 16).replace("T", " ") : "", p.label, p.version, d.note || "",
      tvPlaylists(d).map((x) => x.name || hostOf(x.server || x.url || "")).join(" | ")];
    if (isAdmin()) r.push(profiles[d.owner]?.email || "");
    return r.map(cell).join(";");
  }));
  const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `life-player-clients-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

// ================================================================ Formulaire de playlist (réutilisé)
function plForm(container) {
  container.innerHTML = "";
  container.appendChild($("plTpl").content.cloneNode(true));
  I18N.apply(container);
  const f = (k) => container.querySelector(`[data-f="${k}"]`);
  let type = "m3u";
  const setType = (tp) => {
    type = tp;
    f("seg").querySelectorAll("button").forEach((x) => x.classList.toggle("on", x.dataset.type === tp));
    f("m3u").classList.toggle("hidden", tp !== "m3u");
    f("xtream").classList.toggle("hidden", tp !== "xtream");
  };
  f("seg").addEventListener("click", (e) => { const b = e.target.closest("[data-type]"); if (b) setType(b.dataset.type); });
  return {
    fill(p) {
      ["name", "url", "epg", "server", "user", "pass"].forEach((k) => { f(k).value = ""; });
      if (!p) return setType("m3u");
      setType(p.type);
      f("name").value = p.name || "";
      if (p.type === "m3u") { f("url").value = p.url || ""; f("epg").value = p.epg || ""; }
      else { f("server").value = p.server || ""; f("user").value = p.user || ""; f("pass").value = p.pass || ""; }
    },
    read() {
      let p;
      if (type === "m3u") {
        const url = f("url").value.trim();
        if (!/^https?:\/\//i.test(url)) throw new Error(t("c_err_url"));
        p = { type: "m3u", url, epg: f("epg").value.trim() || null };
      } else {
        let server = f("server").value.trim();
        if (server && !/^https?:\/\//i.test(server)) server = "http://" + server;
        p = { type: "xtream", server, user: f("user").value.trim(), pass: f("pass").value.trim() };
        if (!p.server || !p.user || !p.pass) throw new Error(t("c_err_xtream"));
      }
      const name = f("name").value.trim().slice(0, 40);
      if (name) p.name = name;
      return p;
    },
  };
}

// ================================================================ Fenêtre playlists d'une télé
let plDevice = null, plEditing = null;
const plMain = plForm($("plForm"));
function openPlaylists(d) {
  plDevice = d;
  plEditing = null;
  $("plMac").textContent = d.mac;
  $("plSeen").textContent = d.last_seen ? t("pl_seen", { ago: fmtAgo(d.last_seen) }) : t("pl_never_seen");
  renderPlList();
  setPlMode(null);
  clearMsg("plMsg");
  if (!$("plDialog").open) $("plDialog").showModal();
}
function renderPlList() {
  const d = plDevice;
  const all = tvPlaylists(d), curKey = plKey(d.tv_playlist), pend = pendingCmds(d);
  const pendFor = (p) => pend.filter((c) => plKey(c.match) === plKey(p));
  let html = all.length ? all.map((p, i) => {
    const pc = pendFor(p);
    const st = pc.length ? `<div class="pending small">⏳ ${esc(t(pc[pc.length - 1].op === "delete" ? "pl_pending_delete" : "pl_pending_edit"))}</div>` : "";
    return `<div class="pl-item" data-i="${i}">
      <div class="pl-main"><b>${esc(p.name || hostOf(p.server || p.url || ""))}</b>
        ${plKey(p) === curKey ? `<span class="badge b-active">${esc(t("c_current"))}</span>` : ""}
        <div class="muted small ellipsis">${esc(p.type === "xtream" ? "Xtream · " + (p.server || "") + " · " + (p.user || "") : "M3U · " + hostOf(p.url || ""))}</div>${st}</div>
      <div class="pl-btns"><button class="small" data-pl="edit">✎ ${esc(t("pl_edit"))}</button><button class="small danger" data-pl="delete">🗑</button></div></div>`;
  }).join("") : `<div class="muted" style="padding:8px 0">${esc(t("none_on_tv"))}</div>`;
  if (isWaiting(d)) html += `<div class="pending small" style="margin-top:8px">⏳ ${esc(t("sent_waiting_plain", { p: playlistLabel(d.playlist) }))}</div>`;
  $("plList").innerHTML = html;
  $("plClear").classList.toggle("hidden", !isWaiting(d) || !!plEditing);
}
function setPlMode(p) {
  plEditing = p;
  $("plFormTitle").textContent = t(p ? "pl_edit_title" : "pl_add_title");
  $("plFormHelp").textContent = t(p ? "pl_edit_help" : "pl_add_help");
  $("plSave").textContent = t(p ? "pl_save_edit" : "pl_send");
  $("plCancelEdit").classList.toggle("hidden", !p);
  $("plClear").classList.toggle("hidden", !!p || !isWaiting(plDevice));
  plMain.fill(p);
}
$("plList").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-pl]");
  if (!b) return;
  const p = tvPlaylists(plDevice)[+b.closest(".pl-item").dataset.i];
  if (b.dataset.pl === "edit") { setPlMode(p); $("plForm").querySelector("input").focus(); return; }
  if (!confirm(t("pl_q_delete", { p: playlistLabel(p) }))) return;
  try {
    await rpc("panel_playlist_cmd", { p_mac: plDevice.mac, p_op: "delete", p_match: p, p_new: null });
    msg("plMsg", t("pl_deleted"), true);
    await refreshPlDevice();
  } catch (err) { msg("plMsg", err.message, false); }
});
$("plCancelEdit").addEventListener("click", () => { setPlMode(null); clearMsg("plMsg"); });
$("plSave").addEventListener("click", async () => {
  try {
    const p = plMain.read();
    if (plEditing) {
      await rpc("panel_playlist_cmd", { p_mac: plDevice.mac, p_op: "replace", p_match: plEditing, p_new: p });
      msg("plMsg", t("pl_edited"), true);
    } else {
      await rpc("panel_set_playlist", { p_mac: plDevice.mac, p_playlist: p });
      msg("plMsg", t("pl_sent"), true);
    }
    await refreshPlDevice();
    setPlMode(null);
  } catch (err) { msg("plMsg", err.message, false); }
});
$("plClear").addEventListener("click", async () => {
  if (!confirm(t("pl_q_remove"))) return;
  try { await rpc("panel_set_playlist", { p_mac: plDevice.mac, p_playlist: null }); await refreshPlDevice(); clearMsg("plMsg"); }
  catch (err) { msg("plMsg", err.message, false); }
});
async function refreshPlDevice() {
  await loadDevices();
  plDevice = devices.find((x) => x.mac === plDevice.mac) || plDevice;
  renderPlList();
  if (page === "customers") renderCustomers();
}

// ================================================================ Fenêtre activer / nouveau client
let actPlan = "year", actIsNew = false;
const newPlForm = plForm($("newPl"));
macInput($("actMac"));
macInput($("chkMac"));
function openActivate(isNew, mac) {
  actIsNew = isNew;
  $("actTitle").textContent = t(isNew ? "b_new_client" : "b_activate");
  $("actSubmit").textContent = t(isNew ? "new_btn" : "act_btn");
  $("newExtra").classList.toggle("hidden", !isNew);
  $("actMac").value = mac || "";
  $("newNote").value = "";
  $("newWithPl").checked = false;
  $("newPl").classList.add("hidden");
  newPlForm.fill(null);
  setPlan("year");
  updateMacInfo();
  clearMsg("actMsg");
  $("actDialog").showModal();
  $("actMac").focus();
}
function setPlan(p) {
  actPlan = p;
  document.querySelectorAll("#planSeg button").forEach((x) => x.classList.toggle("on", x.dataset.plan === p));
  const cost = p === "year" ? settings.credits_year : settings.credits_lifetime;
  $("costHelp").textContent = isAdmin() ? t("act_free") : t("act_cost", { cost: I18N.credits(cost), left: me.credits });
}
function updateMacInfo() {
  const mac = $("actMac").value;
  const d = validMac(mac) && devices.find((x) => x.mac === mac);
  $("actMacInfo").innerHTML = d ? `${esc(t("mac_known"))} <span class="badge b-${deviceStatus(d)}">${esc(t("st_" + deviceStatus(d)))}</span> ${d.lifetime ? "" : esc(fmtDate(expiryMs(d)))}` : "";
}
$("actMac").addEventListener("input", updateMacInfo);
document.querySelectorAll("#planSeg button").forEach((b) => b.addEventListener("click", () => setPlan(b.dataset.plan)));
$("newWithPl").addEventListener("change", () => $("newPl").classList.toggle("hidden", !$("newWithPl").checked));
$("btnActivate").addEventListener("click", () => openActivate(false));
$("btnNew").addEventListener("click", () => openActivate(true));
$("actForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const mac = $("actMac").value.trim();
  if (!validMac(mac)) return msg("actMsg", t("act_bad_mac"), false);
  let pl = null;
  try { if (actIsNew && $("newWithPl").checked) pl = newPlForm.read(); } catch (err) { return msg("actMsg", err.message, false); }
  $("actSubmit").disabled = true;
  try {
    const st = await rpc("panel_activate", { p_mac: mac, p_plan: actPlan });
    if (actIsNew && $("newNote").value.trim()) await rpc("panel_set_note", { p_mac: mac, p_note: $("newNote").value.trim() });
    if (pl) await rpc("panel_set_playlist", { p_mac: mac, p_playlist: pl });
    msg("actMsg", st.lifetime ? t("act_done_life", { mac }) : t("act_done_until", { mac, date: new Date(st.expires * 1000).toLocaleDateString(I18N.locale()) }), true);
    await reloadAll();
    setPlan(actPlan);
  } catch (err) { msg("actMsg", err.message, false); }
  finally { $("actSubmit").disabled = false; }
});

// ================================================================ Vérifier une MAC
$("checkForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const mac = $("chkMac").value.trim();
  const box = $("chkResult");
  if (!validMac(mac)) { box.innerHTML = `<div class="msg show err">${esc(t("act_bad_mac"))}</div>`; return; }
  try {
    const r = await rpc("panel_check_mac", { p_mac: mac });
    if (!r.exists) {
      box.innerHTML = `<div class="check-card"><div class="check-big">○ ${esc(t("chk_unknown"))}</div>
        <p class="help">${esc(t("chk_unknown_help"))}</p><button class="primary" data-chk="activate">✓ ${esc(t("b_activate"))}</button></div>`;
      return;
    }
    const st = r.status;
    const exp = r.lifetime ? t("lifetime") : r.expires ? `${fmtDate(r.expires * 1000)} · ${fmtIn(r.expires * 1000)}` : "—";
    const p = r.app_version ? platform({ app_version: r.app_version }) : null;
    box.innerHTML = `<div class="check-card">
      <div class="check-big"><span class="badge b-${st}">${esc(t("st_" + st))}</span> <span class="mono">${esc(r.mac)}</span></div>
      <div class="kv"><span>${esc(t("h_subscription"))}</span><b>${esc(exp)}</b></div>
      <div class="kv"><span>${esc(t("chk_owner"))}</span><b>${esc(r.mine ? t("chk_mine") : r.owned ? t("chk_other") : t("chk_free"))}</b></div>
      ${r.mine ? `<div class="kv"><span>${esc(t("h_last_seen"))}</span><b>${esc(r.last_seen ? fmtAgo(r.last_seen * 1000) : t("never"))}</b></div>` : ""}
      ${p ? `<div class="kv"><span>${esc(t("h_system"))}</span><b>${esc(p.label)} ${esc(p.version ? "v" + p.version : "")}</b></div>` : ""}
      <div class="row" style="margin-top:14px;gap:8px">
        <button class="primary" data-chk="activate" style="flex:0 0 auto">✓ ${esc(t(st === "active" ? "chk_extend" : "b_activate"))}</button>
        ${r.mine ? `<button data-chk="open" style="flex:0 0 auto">☰ ${esc(t("chk_open"))}</button>` : ""}
      </div></div>`;
  } catch (err) { box.innerHTML = `<div class="msg show err">${esc(err.message)}</div>`; }
});
$("chkResult").addEventListener("click", (e) => {
  const b = e.target.closest("[data-chk]");
  if (!b) return;
  const mac = $("chkMac").value.trim();
  if (b.dataset.chk === "activate") openActivate(false, mac);
  if (b.dataset.chk === "open") { $("search").value = mac; pill = "every"; go("customers"); }
});

// ================================================================ Activité
const EV_GROUP = { activate: "activate", playlist_send: "playlist", playlist_clear: "playlist", playlist_edit: "playlist", playlist_delete: "playlist",
  host_change: "playlist", block: "block", unblock: "block", transfer: "credits", credits_add: "credits", credits_remove: "credits" };
let activity = [];
async function loadActivity() {
  await loadProfiles();
  const [ev, act] = await Promise.all([
    sb.from("events").select("*").order("at", { ascending: false }).limit(500),
    sb.from("activations").select("*").order("at", { ascending: false }).limit(500),
  ]);
  const events = ev.data || [];
  // Activations d'avant le journal (mise à jour 6) : reprises de l'ancien historique
  const older = (act.data || [])
    .filter((a) => !events.some((x) => x.action === "activate" && x.mac === a.mac && Math.abs(new Date(x.at) - new Date(a.at)) < 5000))
    .map((a) => ({ at: a.at, by_user: a.by_user, mac: a.mac, action: "activate", detail: { plan: a.plan, credits: a.credits } }));
  activity = events.concat(older).sort((a, b) => new Date(b.at) - new Date(a.at));
  renderActivity();
}
function evText(e) {
  const d = e.detail || {};
  switch (e.action) {
    case "activate": return t(d.plan === "lifetime" ? "ev_d_life" : "ev_d_year") + (d.credits ? ` · −${I18N.credits(d.credits)}` : "");
    case "playlist_send": case "playlist_edit": case "playlist_delete": return [d.name, d.host].filter(Boolean).join(" · ");
    case "host_change": return t("ev_d_host", { old: d.old, new: d.new, n: d.playlists ?? 0, tvs: d.tvs ?? 0 });
    case "transfer": return t("ev_d_transfer", { n: I18N.credits(d.amount), email: d.email });
    case "credits_add": return `+${I18N.credits(d.amount)} → ${d.email}`;
    case "credits_remove": return `−${I18N.credits(d.amount)} → ${d.email}`;
    case "role": return `${d.email} → ${t("r_" + d.role)}`;
    default: return "";
  }
}
function renderActivity() {
  const q = $("actSearch").value.trim().toLowerCase();
  const ty = $("actType").value;
  const list = activity.filter((e) => (!ty || EV_GROUP[e.action] === ty) &&
    (!q || (e.mac || "").toLowerCase().includes(q) || evText(e).toLowerCase().includes(q) || (profiles[e.by_user]?.email || "").toLowerCase().includes(q)));
  $("actEmpty").classList.toggle("hidden", list.length > 0);
  $("actRows").innerHTML = list.slice(0, 400).map((e) => `<tr>
    <td class="nowrap">${esc(fmtDateTime(e.at))}</td>
    <td><span class="ev ev-${EV_GROUP[e.action] || "other"}">${esc(t("ev_" + e.action))}</span></td>
    <td class="mono">${esc(e.mac || "")}</td>
    <td class="muted">${esc(evText(e))}</td>
    <td class="admin-only ${isAdmin() ? "" : "hidden"}">${esc(profiles[e.by_user]?.email || (e.by_user === me.id ? me.email : "—"))}</td></tr>`).join("");
}
$("actSearch").addEventListener("input", renderActivity);
$("actType").addEventListener("change", renderActivity);
$("actReload").addEventListener("click", loadActivity);

// ================================================================ Changement d'hôte
function hostStats() {
  const map = {};
  devices.forEach((d) => tvPlaylists(d).forEach((p) => {
    const h = hostOf(p.type === "xtream" ? p.server : p.url);
    if (!h) return;
    map[h] = map[h] || { tvs: new Set(), n: 0 };
    map[h].tvs.add(d.mac); map[h].n++;
  }));
  return Object.entries(map).map(([h, v]) => ({ host: h, tvs: v.tvs.size, n: v.n })).sort((a, b) => b.tvs - a.tvs);
}
function renderHosts() {
  const hs = hostStats();
  $("hostList").innerHTML = hs.map((h) => `<option value="${esc(h.host)}">`).join("");
  $("hostTable").innerHTML = hs.length ? `<table><thead><tr><th>${esc(t("server"))}</th><th class="num">${esc(t("s_tvs"))}</th><th class="num">${esc(t("h_playlists"))}</th><th></th></tr></thead><tbody>` +
    hs.map((h) => `<tr><td class="mono">${esc(h.host)}</td><td class="num">${h.tvs}</td><td class="num">${h.n}</td>
      <td><button class="small ghost" data-host="${esc(h.host)}">${esc(t("host_use"))}</button></td></tr>`).join("") + "</tbody></table>"
    : `<div class="empty small">${esc(t("host_none"))}</div>`;
  updateHostPreview();
}
function updateHostPreview() {
  const old = hostOf($("hostOld").value.trim());
  const h = hostStats().find((x) => x.host === old);
  $("hostPreview").textContent = !old ? "" : h ? t("host_preview", { n: h.n, tvs: h.tvs }) : t("host_preview_none");
}
$("hostOld").addEventListener("input", updateHostPreview);
$("hostTable").addEventListener("click", (e) => {
  const b = e.target.closest("[data-host]");
  if (b) { $("hostOld").value = b.dataset.host; updateHostPreview(); $("hostNew").focus(); }
});
$("hostForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const oldH = hostOf($("hostOld").value.trim()), newRaw = $("hostNew").value.trim(), newH = hostOf(newRaw);
  if (!oldH || !newH) return msg("hostMsg", t("host_bad"), false);
  if (oldH === newH) return msg("hostMsg", t("host_same"), false);
  if (!confirm(t("host_q", { old: oldH, new: newRaw }))) return;
  try {
    const r = await rpc("panel_mass_host_change", { p_old: oldH, p_new: newRaw });
    msg("hostMsg", r.playlists || r.tvs ? t("host_done", { n: r.playlists, tvs: r.tvs }) : t("host_preview_none"), !!(r.playlists || r.tvs));
    await loadDevices();
    renderHosts();
  } catch (err) { msg("hostMsg", err.message, false); }
});

// ================================================================ Pannes signalées
async function loadReports() {
  let q = sb.from("reports").select("*").order("created_at", { ascending: false }).limit(300);
  if (!$("repShowDone").checked) q = q.eq("done", false);
  const { data, error } = await q;
  const list = error ? [] : data || [];
  $("repEmpty").classList.toggle("hidden", list.length > 0);
  $("repRows").innerHTML = list.map((r) => `<tr data-id="${r.id}" style="${r.done ? "opacity:.55" : ""}">
    <td class="nowrap">${esc(fmtDateTime(r.created_at))}</td>
    <td><b>${esc(r.title)}</b><div class="muted small">${esc(t(r.kind === "live" ? "rep_k_live" : r.kind === "episode" ? "rep_k_episode" : "rep_k_movie"))}</div></td>
    <td>${esc(r.category || "—")}</td><td>${esc(r.playlist || "—")}</td><td class="mono">${esc(r.mac)}</td>
    <td class="muted" style="max-width:320px">${esc(r.reason || "")}</td>
    <td><button class="small ghost" data-done="${r.done ? "0" : "1"}">${esc(t(r.done ? "rep_reopen" : "rep_mark_done"))}</button></td></tr>`).join("");
  if (!$("repShowDone").checked) setRepBadge(list.length);
}
async function loadReportBadge() {
  const { count } = await sb.from("reports").select("id", { count: "exact", head: true }).eq("done", false);
  setRepBadge(count || 0);
}
function setRepBadge(n) { $("repBadge").textContent = n; $("repBadge").classList.toggle("hidden", !n); }
$("repShowDone").addEventListener("change", loadReports);
$("repRows").addEventListener("click", async (e) => {
  const b = e.target.closest("button[data-done]");
  if (!b) return;
  try { await rpc("panel_report_done", { p_id: +b.closest("tr").dataset.id, p_done: b.dataset.done === "1" }); loadReports(); }
  catch (err) { alert(err.message); }
});

// ================================================================ Crédits
const OPS = { add: "op_add", remove: "op_remove", transfer_in: "op_in", transfer_out: "op_out", activation: "op_activation" };
async function loadBalance() {
  await Promise.all([loadProfiles(), refreshMe()]);
  const { data } = await sb.from("credit_log").select("*").order("at", { ascending: false }).limit(500);
  const list = data || [];
  const mine = list.filter((x) => x.user_id === me.id);
  const since = Date.now() - 30 * DAY;
  const spent = mine.filter((x) => x.kind === "activation" && new Date(x.at) > since).reduce((s, x) => s - x.delta, 0);
  const received = mine.filter((x) => x.delta > 0 && new Date(x.at) > since).reduce((s, x) => s + x.delta, 0);
  $("balStats").innerHTML = isAdmin()
    ? stat("∞", t("credits_admin"), "gold") + stat(Object.values(profiles).filter((p) => p.role === "reseller").reduce((s, p) => s + p.credits, 0), t("bal_resellers_total"))
      + stat(list.filter((x) => x.kind === "activation" && new Date(x.at) > since).reduce((s, x) => s - x.delta, 0), t("bal_spent_all_30"))
    : stat(me.credits, t("s_credits"), "gold") + stat(spent, t("bal_spent_30")) + stat(received, t("bal_received_30"));
  $("balEmpty").classList.toggle("hidden", list.length > 0);
  $("balRows").innerHTML = list.map((x) => {
    const detail = x.kind === "activation" ? `<span class="mono">${esc(x.mac || "")}</span> · ${esc(t(x.plan === "lifetime" ? "lifetime" : "one_year"))}`
      : x.other_email ? esc((x.kind === "transfer_out" ? "→ " : "← ") + x.other_email) : "";
    return `<tr><td class="nowrap">${esc(fmtDateTime(x.at))}</td>
      <td class="admin-only ${isAdmin() ? "" : "hidden"}">${esc(profiles[x.user_id]?.email || "")}</td>
      <td>${esc(t(OPS[x.kind] || x.kind))}</td><td class="muted">${detail}</td>
      <td class="num ${x.delta > 0 ? "plus" : "minus"}">${x.delta > 0 ? "+" : ""}${x.delta}</td><td class="num">${x.balance}</td></tr>`;
  }).join("");
}
async function renderTransfer() {
  await Promise.all([loadProfiles(), refreshMe()]);
  $("trHelp").textContent = isAdmin() ? t("tr_help_admin") : t("tr_help", { n: I18N.credits(me.credits) });
  $("trList").innerHTML = Object.values(profiles).filter((p) => p.role === "reseller" && p.id !== me.id).map((p) => `<option value="${esc(p.email)}">`).join("");
  $("trAmount").max = isAdmin() ? 100000 : Math.max(1, me.credits);
}
$("trForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = $("trEmail").value.trim(), n = parseInt($("trAmount").value, 10);
  if (!n || n < 1) return msg("trMsg", t("tr_bad_amount"), false);
  if (!isAdmin() && n > me.credits) return msg("trMsg", I18N.serverError("Crédits insuffisants"), false);
  if (!confirm(t("tr_q", { n: I18N.credits(n), email }))) return;
  try {
    await rpc("panel_transfer_credits", { p_email: email, p_amount: n });
    msg("trMsg", t("tr_done", { n: I18N.credits(n), email }), true);
    $("trEmail").value = ""; $("trAmount").value = 1;
    await renderTransfer();
  } catch (err) { msg("trMsg", err.message, false); }
});

// ================================================================ Revendeurs (admin)
async function loadResellers() {
  await loadProfiles();
  const owned = {};
  devices.forEach((d) => { if (d.owner) owned[d.owner] = (owned[d.owner] || 0) + 1; });
  $("resRows").innerHTML = Object.values(profiles).map((p) => `<tr data-id="${p.id}">
    <td>${esc(p.email)}</td>
    <td><span class="badge b-${p.role}">${esc(t("r_" + p.role))}</span></td>
    <td class="num"><b>${p.role === "admin" ? "∞" : p.credits}</b></td>
    <td class="num">${owned[p.id] || 0}</td>
    <td>${esc(fmtDate(p.created_at))}</td>
    <td>${p.id === me.id ? `<span class="muted">${esc(t("res_you"))}</span>` : `<div class="actions">
      ${p.role !== "reseller" ? `<button class="small primary" data-act="approve">${esc(t("res_approve"))}</button>` : ""}
      <button class="small" data-act="credits">${esc(t("res_add"))}</button>
      <button class="small" data-act="remove">${esc(t("res_remove"))}</button>
      ${p.role !== "disabled" ? `<button class="small danger" data-act="disable">${esc(t("res_disable"))}</button>` : ""}
    </div>`}</td></tr>`).join("");
}
$("resRows").addEventListener("click", async (e) => {
  const b = e.target.closest("button[data-act]");
  if (!b) return;
  const p = profiles[b.closest("tr").dataset.id];
  try {
    if (b.dataset.act === "approve") await rpc("panel_update_reseller", { p_id: p.id, p_role: "reseller", p_add_credits: 0 });
    if (b.dataset.act === "disable") {
      if (!confirm(t("res_q_disable", { email: p.email }))) return;
      await rpc("panel_update_reseller", { p_id: p.id, p_role: "disabled", p_add_credits: 0 });
    }
    if (b.dataset.act === "credits" || b.dataset.act === "remove") {
      const n = parseInt(prompt(t(b.dataset.act === "credits" ? "res_q_add" : "res_q_remove"), "10"), 10);
      if (!n || n < 0) return;
      await rpc("panel_update_reseller", { p_id: p.id, p_role: p.role === "admin" ? "reseller" : p.role, p_add_credits: b.dataset.act === "credits" ? n : -n });
    }
    loadResellers();
  } catch (err) { alert(err.message); }
});

// ================================================================ Réglages (admin)
function fillSettings() {
  $("trialDays").value = settings.trial_days;
  $("cYear").value = settings.credits_year;
  $("cLife").value = settings.credits_lifetime;
}
$("settingsForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    await rpc("panel_update_settings", { p_trial_days: +$("trialDays").value, p_credits_year: +$("cYear").value, p_credits_lifetime: +$("cLife").value });
    const { data } = await sb.from("settings").select("*").single();
    settings = data;
    msg("setMsg", t("set_saved"), true);
  } catch (err) { msg("setMsg", err.message, false); }
});

// Actualisation discrète toutes les 60 s (dernière connexion, playlists appliquées par les télés)
setInterval(async () => {
  if (!me || document.hidden || document.querySelector("dialog[open]") || document.querySelector(".note-input")) return;
  if (!["dashboard", "customers", "hosts"].includes(page)) return;
  await loadDevices();
  renderPage();
}, 60000);

start();
