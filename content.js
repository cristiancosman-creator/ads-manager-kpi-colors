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
    rules = r.rules; theme = r.theme; window.__themeCss = (cfg.accounts && cfg.accounts[accountId()] && cfg.accounts[accountId()].themeCss) || null;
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
  el.textContent = window.__themeCss || "";
}
function applyKpis(force) {
  if (!rules.length) return;
  const headers = [...document.querySelectorAll('[role="columnheader"], th')];
  for (const h of headers) {
    const t = norm(h.innerText);
    const rule = rules.find(r => (r.column || []).some(c => t.includes(norm(c))));
    if (!rule) continue;
    const hr = h.getBoundingClientRect();
    if (hr.width < 10) continue;
    const cells = document.querySelectorAll('[role="gridcell"], td');
    for (const cell of cells) {
      const r = cell.getBoundingClientRect();
      if (r.width < 10 || r.height < 5) continue;
      const cx = r.left + r.width / 2;
      if (cx < hr.left - 4 || cx > hr.right + 4) continue;
      const v = parseNum(cell.innerText);
      if (v === null) continue;
      const st = styleFor(rule, v);
      if (!st) continue;
      cell.dataset.kpiColor = st.color || "";
      cell.style.setProperty("background-color", st.background || "transparent", "important");
      cell.style.setProperty("border-radius", "8px", "important");
      cell.querySelectorAll("*").forEach(el => {
        if (st.color) el.style.setProperty("color", st.color, "important");
        if (st.fontWeight) el.style.setProperty("font-weight", st.fontWeight, "important");
        if (st.fontSize) el.style.setProperty("font-size", st.fontSize, "important");
      });
      if (st.color) cell.style.setProperty("color", st.color, "important");
    }
  }
}
let timer = null;
const schedule = () => { clearTimeout(timer); timer = setTimeout(() => applyKpis(false), 200); };
chrome.storage.local.get({cachedConfig: null}, d => {
  if (d.cachedConfig) { const r = resolveConfig(d.cachedConfig); rules = r.rules; theme = r.theme; window.__themeCss = (d.cachedConfig.accounts && d.cachedConfig.accounts[accountId()] && d.cachedConfig.accounts[accountId()].themeCss) || null; applyTheme(); schedule(); }
  fetchConfig();
});
setInterval(fetchConfig, 5 * 60 * 1000);
let lastAcct = accountId();
setInterval(() => { const a = accountId(); if (a !== lastAcct) { lastAcct = a; fetchConfig(); } }, 1500);
new MutationObserver(schedule).observe(document.documentElement, {childList: true, subtree: true});
window.addEventListener("scroll", schedule, true);

// Reguli CSS dedicate KPI: bat tema prin specificitate.
(function(){ const st=document.createElement("style"); st.id="kpi-colors";
st.textContent = `
[data-kpi-color="#2ee66b"],[data-kpi-color="#2ee66b"] *{color:#2ee66b!important;font-weight:900!important}
[data-kpi-color="#ff4d4d"],[data-kpi-color="#ff4d4d"] *{color:#ff4d4d!important;font-weight:900!important}
[data-kpi-color="#ffffff"],[data-kpi-color="#ffffff"] *{color:#ffffff!important;font-weight:900!important}
`;
document.documentElement.appendChild(st); })();

// Bara de totaluri ("Results from N campaigns") primeste clasa proprie, delimitata vizual.
function markFooter(){ document.querySelectorAll("div").forEach(el=>{ if(el.children.length<8 && /^Results from \d+ campaigns/.test(el.innerText||"")){ let p=el; for(let i=0;i<4 && p.parentElement;i++) p=p.parentElement; p.classList.add("kpi-footer"); } }); }
setInterval(markFooter, 2000); markFooter();

setInterval(()=>applyKpis(true), 1000);
