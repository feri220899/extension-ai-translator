document.addEventListener('DOMContentLoaded', async () => {
  const settings = await chrome.storage.local.get(['provider', 'claudeKey', 'openaiKey', 'geminiKey', 'groqKey']);
  const provider = settings.provider || 'claude';
  const labels = { claude: 'Claude', openai: 'OpenAI', gemini: 'Gemini', groq: 'Groq ⚡' };

  document.getElementById('providerBadge').textContent = labels[provider] || provider;

  const keyMap = { claude: settings.claudeKey, openai: settings.openaiKey, gemini: settings.geminiKey, groq: settings.groqKey };
  const hasKey = !!keyMap[provider];

  if (!hasKey) {
    document.getElementById('warnNoKey').style.display = 'block';
    document.getElementById('btnTranslate').disabled = true;
  }

  document.getElementById('btnTranslate').addEventListener('click', async () => {
    const btn = document.getElementById('btnTranslate');
    const status = document.getElementById('status');

    btn.disabled = true;
    btn.textContent = '⏳  Memulai...';
    status.style.display = 'block';
    status.textContent = 'Menyuntikkan script ke halaman...';

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      if (!tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
        throw new Error('Tidak bisa dijalankan di halaman ini');
      }

      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content.js']
      });

      status.textContent = '✓ Berjalan. Lihat indikator di halaman.';
      setTimeout(() => window.close(), 1200);
    } catch (err) {
      status.textContent = '✗ ' + err.message;
      btn.disabled = false;
      btn.textContent = '▶  Translate Halaman Ini';
    }
  });

  document.getElementById('btnSettings').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });
});
