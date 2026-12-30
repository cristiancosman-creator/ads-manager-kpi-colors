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
  html,body{background:${bg}!important;background-image:none!important;color:${text}!important;color-scheme:dark!important}
  body *:not(button):not(input):not(select):not(textarea):not(img):not(svg):not(path){background-color:transparent!important;background-image:none!important}
  html,body{background:${bg}!important}
  body *:not(a){color:${text}!important}
  [role="grid"],[role="table"]{background:#0a0a0c!important}
  [role="row"]:nth-child(even),tr:nth-child(even) td{background:rgba(255,255,255,.018)!important}
  [role="gridcell"]>div>div:last-child,[role="gridcell"] span:last-child{opacity:.55}
  button,[role="button"]{background:#15151a!important;color:${text}!important;border:1px solid #26262d!important}
  button:hover,[role="button"]:hover{background:#1d1d24!important}
  .kpi-footer{background:#17171d!important;border-top:2px solid #33333d!important;box-shadow:0 -12px 32px rgba(0,0,0,.65)!important;position:sticky!important;bottom:0!important;z-index:50!important}
  .kpi-footer *{font-weight:800!important}
  nav,aside,[role="navigation"],[role="dialog"],[role="menu"],[role="listbox"],[role="tooltip"]{background:#121218!important;border:1px solid #2a2a33!important;box-shadow:0 18px 48px rgba(0,0,0,.7)!important}
  nav a,aside a,[role="menuitem"],[role="option"]{border-radius:10px!important;padding:6px 10px!important}
  nav a:hover,aside a:hover,[role="menuitem"]:hover,[role="option"]:hover{background:#1e1e27!important}
  svg{color:${text}!important;fill:currentColor!important}
  svg path,svg circle,svg rect{fill:currentColor!important}
  [role="switch"]{background:#14532d!important;border:1px solid #22c55e!important;border-radius:999px!important}
  [role="switch"][aria-checked="false"]{background:#26262d!important;border-color:#3a3a44!important}
  [role="switch"] *{background:#ffffff!important;border-radius:999px!important}
  [role="columnheader"],th{color:#c9c9d1!important;background:#101014!important;border-bottom:1px solid #2c2c35!important}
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
  if (d.cachedConfig) { const r = resolveConfig(d.cachedConfig); rules = r.rules; theme = r.theme; applyTheme(); schedule(); }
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
