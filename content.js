// Ads Manager KPI Colors — conditional formatting by column header + value.
// Rules live in chrome.storage.sync ("rules"), edited from the options page.
const DEFAULT_RULES = [
  {"column": ["cost per result", "cpa", "cost per purchase"], "ranges": [
    {"max": 32, "color": "#0a7d2c", "background": "rgba(10,125,44,.14)", "fontWeight": "800"},
    {"min": 32, "max": 45, "color": "#9a6a00", "background": "rgba(255,193,7,.18)", "fontWeight": "700"},
    {"min": 45, "color": "#c62828", "background": "rgba(198,40,40,.14)", "fontWeight": "800"}]},
  {"column": ["results", "purchases", "purchase"], "ranges": [
    {"min": 1, "color": "#0a7d2c", "fontWeight": "800"}]},
  {"column": ["ctr"], "ranges": [
    {"min": 2, "color": "#0a7d2c", "background": "rgba(10,125,44,.14)", "fontWeight": "800"},
    {"max": 0.8, "color": "#c62828", "fontWeight": "700"}]},
  {"column": ["roas", "purchase roas"], "ranges": [
    {"min": 2, "color": "#0a7d2c", "background": "rgba(10,125,44,.14)", "fontWeight": "800"},
    {"max": 1, "color": "#c62828", "background": "rgba(198,40,40,.14)", "fontWeight": "800"}]}
];
let rules = DEFAULT_RULES;
const norm = s => (s || "").toLowerCase().replace(/\s+/g, " ").trim();
function parseNum(text) {
  if (!text) return null;
  const m = text.replace(/,/g, "").match(/-?\d+(\.\d+)?/);
  return m ? parseFloat(m[0]) : null;
}
function styleFor(rule, value) {
  for (const r of rule.ranges || []) {
    if (r.min !== undefined && value < r.min) continue;
    if (r.max !== undefined && value > r.max) continue;
    return r;
  }
  return null;
}
function apply() {
  const headers = [...document.querySelectorAll('[role="columnheader"], th')];
  if (!headers.length) return;
  const cols = [];
  for (const h of headers) {
    const text = norm(h.innerText);
    const rule = rules.find(r => (r.column || []).some(c => text.includes(norm(c))));
    if (!rule) continue;
    const rect = h.getBoundingClientRect();
    if (rect.width === 0) continue;
    cols.push({rule, left: rect.left - 4, right: rect.right + 4});
  }
  if (!cols.length) return;
  const cells = document.querySelectorAll('[role="gridcell"], [role="cell"], td');
  for (const cell of cells) {
    const rect = cell.getBoundingClientRect();
    if (rect.width === 0) continue;
    const cx = rect.left + rect.width / 2;
    const col = cols.find(c => cx >= c.left && cx <= c.right);
    if (!col) continue;
    const value = parseNum(cell.innerText);
    if (value === null) continue;
    const st = styleFor(col.rule, value);
    const key = st ? JSON.stringify(st) + value : "";
    if (cell.dataset.kpiStyled === key) continue;
    cell.dataset.kpiStyled = key;
    cell.style.color = st?.color || "";
    cell.style.backgroundColor = st?.background || "";
    cell.style.fontWeight = st?.fontWeight || "";
    cell.style.fontSize = st?.fontSize || "";
    cell.querySelectorAll("*").forEach(el => {
      if (st?.color) el.style.setProperty("color", st.color, "important");
      if (st?.fontWeight) el.style.setProperty("font-weight", st.fontWeight, "important");
      if (st?.fontSize) el.style.setProperty("font-size", st.fontSize, "important");
    });
  }
}
let timer = null;
const schedule = () => { clearTimeout(timer); timer = setTimeout(apply, 250); };
chrome.storage.sync.get({rules: DEFAULT_RULES}, d => { rules = d.rules; schedule(); });
chrome.storage.onChanged.addListener(ch => {
  if (ch.rules) { rules = ch.rules.newValue; document.querySelectorAll("[data-kpi-styled]").forEach(e => delete e.dataset.kpiStyled); schedule(); }
});
new MutationObserver(schedule).observe(document.documentElement, {childList: true, subtree: true});
window.addEventListener("scroll", schedule, true);
setInterval(schedule, 3000);

// --- Remote config: extensia trage regulile dintr-un JSON gazduit (GitHub raw / server propriu),
// le cache-uieste local si le reimprospateaza la 5 minute. Daca fetch-ul pica, raman ultimele reguli bune.
async function fetchRemoteRules() {
  const {configUrl, githubToken} = await chrome.storage.local.get({configUrl: "", githubToken: ""});
  if (!configUrl) return;
  try {
    const headers = githubToken ? {"Authorization": "Bearer " + githubToken, "Accept": "application/vnd.github.raw+json"} : {};
    const res = await fetch(configUrl + (configUrl.includes("?") ? "&" : "?") + "t=" + Date.now(), {cache: "no-store", headers});
    if (!res.ok) return;
    const data = await res.json();
    const remote = resolveRules(data);
    if (Array.isArray(remote) && remote.length) {
      rules = remote;
      await chrome.storage.local.set({cachedRules: remote, cachedAt: Date.now()});
      document.querySelectorAll("[data-kpi-styled]").forEach(e => delete e.dataset.kpiStyled);
      schedule();
    }
  } catch (e) { /* offline / gazduire picata: raman regulile cache-uite */ }
}
chrome.storage.local.get({cachedRules: null}, d => { if (d.cachedRules) { rules = d.cachedRules; schedule(); } fetchRemoteRules(); });
setInterval(fetchRemoteRules, 5 * 60 * 1000);

// --- Reguli per ad account: config-ul poate fi {default: [...], accounts: {"1195330039672857": [...]}}.
// Contul curent se citeste din URL (act=...). Daca exista reguli pentru contul curent, ele bat default-ul.
function currentAccountId() {
  const m = location.search.match(/[?&]act=(\d+)/) || location.href.match(/act=(\d+)/);
  return m ? m[1] : null;
}
function resolveRules(config) {
  if (Array.isArray(config)) return config;
  const acct = currentAccountId();
  if (config && config.accounts && acct && config.accounts[acct]) return config.accounts[acct];
  if (config && config.default) return config.default;
  if (config && config.rules) return config.rules;
  return DEFAULT_RULES;
}

let lastAcct = currentAccountId();
setInterval(() => { const a = currentAccountId(); if (a !== lastAcct) { lastAcct = a; fetchRemoteRules(); } }, 2000);
