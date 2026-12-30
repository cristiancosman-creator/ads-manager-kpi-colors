// Ads Manager KPI Colors v2 — tema dark per cont + conditional formatting KPI.
// Config: rules.json gazduit pe GitHub, editat de Atlas zilnic. Structura:
// {default:[reguli], accounts:{ad_account_id:{theme:{...},rules:[...]}}}
const CONFIG_URL = "https://raw.githubusercontent.com/cristiancosman-creator/ads-manager-kpi-colors/main/rules.json";
let rules = [], theme = null, lastSig = "";

const norm = s => (s || "").toLowerCase().replace(/\s+/g, " ").trim();
const accountId = () => (location.href.match(/[?&]act=(\d+)/) || [])[1] || null;
function parseNum(text) {
  const first = (text || "").split("\n")[0].replace(/[$€,]/g, "");
  const m = first.match(/-?\d+(\.\d+)?/);
  return m ? parseFloat(m[0]) : null;
}
function styleFor(rule, v) {
  for (const r of rule.ranges || []) {
    if (r.min !== undefined && v < r.min) continue;
    if (r.max !== undefined && v > r.max) continue;
    return r;
  }
  return null;
}
function resolveConfig(cfg) {
  const acct = accountId();
  const entry = cfg && cfg.accounts && acct ? cfg.accounts[acct] : null;
  if (entry && entry.rules) return {rules: entry.rules, theme: entry.theme || null};
  if (Array.isArray(entry)) return {rules: entry, theme: null};
  return {rules: (cfg && cfg.default) || [], theme: null};
}
async function fetchConfig() {
  try {
    const res = await fetch(CONFIG_URL + "?t=" + Date.now(), {cache: "no-store"});
    if (!res.ok) return;
    const cfg = await res.json();
    const r = resolveConfig(cfg);
    rules = r.rules; theme = r.theme;
    chrome.storage.local.set({cachedConfig: cfg});
    applyTheme(); applyKpis(true);
  } catch (e) {}
}
function applyTheme() {
  let el = document.getElementById("kpi-theme");
  if (!theme) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement("style"); el.id = "kpi-theme"; document.documentElement.appendChild(el); }
  const bg = theme.background || "#050505", panel = theme.panel || "#0d0d0f",
        text = theme.text || "#f5f5f7", muted = theme.muted || "#a7a7ad", border = theme.border || "#232328";
  el.textContent = `
  :root{
    --primary-text:${text}!important;--secondary-text:${muted}!important;--placeholder-text:${muted}!important;
    --card-background:${panel}!important;--surface-background:${bg}!important;--wash:${panel}!important;
    --divider:${border}!important;--media-inner-border:${border}!important;--shadow-1:transparent!important;--shadow-2:transparent!important;
    --hover-overlay:rgba(255,255,255,.06)!important;--pressed-overlay:rgba(255,255,255,.1)!important;
    --secondary-button-background:#1a1a1e!important;--secondary-button-background-hover:#232329!important;
    --disabled-button-background:#1a1a1e!important;--disabled-text:#5c5c63!important;
    --primary-icon:${text}!important;--secondary-icon:${muted}!important;--disabled-icon:#5c5c63!important;
    --comment-background:${panel}!important;--popover-background:${panel}!important;--modal-background:${panel}!important;
    --overlay-alpha-80:rgba(0,0,0,.8)!important;
  }
  html,body{background:${bg}!important;color:${text}!important}
  body div,body section,body header,body nav,body aside,body main,body ul,body li,body table,body thead,body tbody,body tr{background-color:transparent!important}
  body,body div,body span,body p,body td,body th,body li,body label,body h1,body h2,body h3{color:${text}}
  [role="grid"],[role="table"]{background:${panel}!important}
  [role="columnheader"],th{color:${muted}!important;background:${bg}!important;font-weight:800!important;letter-spacing:.05em!important;text-transform:uppercase!important;font-size:11px!important}
  [role="gridcell"],td{font-weight:600!important;font-variant-numeric:tabular-nums!important;border-color:${border}!important}
  [role="row"]:hover,tr:hover td{background:rgba(255,255,255,.035)!important}
  a{color:#6cb8ff!important;font-weight:700!important}
  input,select,textarea{background:#141418!important;color:${text}!important;border:1px solid ${border}!important;border-radius:10px!important}
  button{border-radius:10px!important;font-weight:700!important}
  [role="dialog"],[role="menu"],[role="listbox"]{background:${panel}!important;color:${text}!important;border:1px solid ${border}!important;border-radius:14px!important}
  ::-webkit-scrollbar{width:10px;height:10px}::-webkit-scrollbar-thumb{background:#2c2c33;border-radius:8px}::-webkit-scrollbar-track{background:${bg}}
  `;
}
function applyKpis(force) {
  if (!rules.length) return;
  const headers = [...document.querySelectorAll('[role="columnheader"], th')];
  if (!headers.length) return;
  const colRules = headers.map(h => {
    const t = norm(h.innerText);
    return rules.find(r => (r.column || []).some(c => t.includes(norm(c)))) || null;
  });
  if (!colRules.some(Boolean)) return;
  const rows = document.querySelectorAll('[role="row"], tr');
  for (const row of rows) {
    const cells = row.querySelectorAll(':scope > [role="gridcell"], :scope > [role="cell"], :scope > td');
    cells.forEach((cell, i) => {
      const rule = colRules[i];
      if (!rule) return;
      const v = parseNum(cell.innerText);
      if (v === null) return;
      const st = styleFor(rule, v);
      const key = (st ? JSON.stringify(st) : "") + "|" + v;
      if (!force && cell.dataset.kpi === key) return;
      cell.dataset.kpi = key;
      if (st) {
        cell.style.setProperty("background-color", st.background || "transparent", "important");
        cell.style.setProperty("border-radius", "8px", "important");
        cell.querySelectorAll("*").forEach(el => {
          if (st.color) el.style.setProperty("color", st.color, "important");
          if (st.fontWeight) el.style.setProperty("font-weight", st.fontWeight, "important");
          if (st.fontSize) el.style.setProperty("font-size", st.fontSize, "important");
        });
        if (st.color) cell.style.setProperty("color", st.color, "important");
        if (st.fontWeight) cell.style.setProperty("font-weight", st.fontWeight, "important");
      }
    });
  }
}
let timer = null;
const schedule = () => { clearTimeout(timer); timer = setTimeout(() => applyKpis(false), 200); };
chrome.storage.local.get({cachedConfig: null}, d => {
  if (d.cachedConfig) { const r = resolveConfig(d.cachedConfig); rules = r.rules; theme = r.theme; applyTheme(); schedule(); }
  fetchConfig();
});
setInterval(fetchConfig, 5 * 60 * 1000);
let lastAcct = accountId();
setInterval(() => { const a = accountId(); if (a !== lastAcct) { lastAcct = a; fetchConfig(); } }, 1500);
new MutationObserver(schedule).observe(document.documentElement, {childList: true, subtree: true});
window.addEventListener("scroll", schedule, true);
