const ta = document.getElementById('rules');
const urlInput = document.getElementById('configUrl');
chrome.storage.sync.get({rules: []}, d => { ta.value = JSON.stringify(d.rules, null, 2); });
chrome.storage.local.get({configUrl: '', githubToken: ''}, d => { urlInput.value = d.configUrl; document.getElementById('githubToken').value = d.githubToken; });
document.getElementById('save').onclick = () => {
  try {
    const rules = JSON.parse(ta.value);
    chrome.storage.sync.set({rules}); chrome.storage.local.set({configUrl: urlInput.value.trim(), githubToken: document.getElementById('githubToken').value.trim()}, () => { document.getElementById('msg').textContent = 'Salvat ✓'; });
  } catch (e) { document.getElementById('msg').textContent = 'JSON invalid: ' + e.message; }
};
