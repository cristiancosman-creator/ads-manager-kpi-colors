// Service worker: trage config-ul din GitHub (nu e blocat de CSP-ul paginii Ads Manager).
const CONFIG_URL = "https://raw.githubusercontent.com/cristiancosman-creator/ads-manager-kpi-colors/main/rules.json";
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === "fetchConfig") {
    fetch(CONFIG_URL + "?t=" + Date.now(), {cache: "no-store"})
      .then(r => r.json())
      .then(cfg => sendResponse({ok: true, cfg}))
      .catch(e => sendResponse({ok: false, error: String(e)}));
    return true;
  }
});
