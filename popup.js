document.addEventListener('DOMContentLoaded', async () => {
  const settings = await chrome.storage.local.get(['provider', 'claudeKey', 'openaiKey', 'geminiKey', 'groqKey']);
  const provider = settings.provider || 'claude';
  const labels = { claude: 'Claude', openai: 'OpenAI', gemini: 'Gemini', groq: '⚡ Groq' };
  const keyMap = { claude: settings.claudeKey, openai: settings.openaiKey, gemini: settings.geminiKey, groq: settings.groqKey };
  const hasKey = !!keyMap[provider];

  const pill       = document.getElementById('providerPill');
  const dot        = document.getElementById('statusDot');
  const title      = document.getElementById('statusTitle');
  const sub        = document.getElementById('statusSub');
  const btnTr      = document.getElementById('btnTranslate');
  const btnRev     = document.getElementById('btnRevert');
  const btnSet     = document.getElementById('btnSettings');
  const warn       = document.getElementById('warnNoKey');
  const linkSet    = document.getElementById('linkSettings');

  pill.textContent = labels[provider] || provider;

  if (!hasKey) {
    warn.style.display = 'block';
    btnTr.disabled = true;
    setStatus('idle', 'Belum siap', 'API key belum dikonfigurasi');
  } else {
    setStatus('ready', 'Siap', 'Klik translate untuk mulai');
  }

  // Cek apakah halaman sudah ditranslate
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab.url && !tab.url.startsWith('chrome://')) {
      const resp = await chrome.tabs.sendMessage(tab.id, { type: 'get_status' }).catch(() => null);
      if (resp?.translated) {
        btnRev.style.display = 'flex';
        setStatus('done', 'Sudah diterjemahkan', `${resp.count || ''} teks diganti`);
      }
    }
  } catch {}

  btnTr.addEventListener('click', async () => {
    btnTr.disabled = true;
    btnRev.style.display = 'none';
    setStatus('loading', 'Memulai...', 'Menyiapkan halaman');

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      if (!tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
        throw new Error('Halaman ini tidak bisa diterjemahkan');
      }

      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });

      // Listen progress dari content script
      chrome.runtime.onMessage.addListener(function listener(msg) {
        if (msg.type === 'translate_progress') {
          setStatus('loading', msg.title, msg.sub);
        } else if (msg.type === 'translate_done') {
          chrome.runtime.onMessage.removeListener(listener);
          setStatus('done', 'Selesai!', `${msg.count} teks diterjemahkan`);
          btnRev.style.display = 'flex';
          btnTr.disabled = false;
          btnTr.innerHTML = '<span>↺</span> Translate Ulang';
        } else if (msg.type === 'translate_error') {
          chrome.runtime.onMessage.removeListener(listener);
          setStatus('error', 'Gagal', msg.error);
          btnTr.disabled = false;
          btnTr.innerHTML = '<span>▶</span> Coba Lagi';
        }
      });

    } catch (err) {
      setStatus('error', 'Error', err.message);
      btnTr.disabled = false;
    }
  });

  btnRev.addEventListener('click', async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await chrome.tabs.sendMessage(tab.id, { type: 'revert' });
      btnRev.style.display = 'none';
      btnTr.innerHTML = '<span>▶</span> Translate Halaman Ini';
      setStatus('ready', 'Siap', 'Teks asli dipulihkan');
    } catch {
      setStatus('error', 'Error', 'Gagal memulihkan teks');
    }
  });

  btnSet.addEventListener('click', () => chrome.runtime.openOptionsPage());
  linkSet.addEventListener('click', () => chrome.runtime.openOptionsPage());

  function setStatus(type, t, s) {
    dot.className = 'status-dot ' + (type === 'ready' ? 'ready' : type === 'loading' ? 'loading' : type === 'done' ? 'done' : type === 'error' ? 'error' : '');
    title.textContent = t;
    sub.textContent = s;
  }
});
