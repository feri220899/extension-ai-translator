(function () {
  // Tambah message listener untuk popup (revert, status)
  if (!window.__aiTranslatorListening) {
    window.__aiTranslatorListening = true;
    chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
      if (msg.type === 'get_status') {
        sendResponse({ translated: !!window.__aiTranslatorDone, count: window.__aiTranslatorCount || 0 });
      } else if (msg.type === 'revert') {
        revertTranslation();
        sendResponse({ success: true });
      } else if (msg.type === 'replace_selection') {
        showSelectionCard(msg.original, msg.translated);
        sendResponse({ success: true });
      }
      return true;
    });
  }

  if (window.__aiTranslatorRunning) return;
  window.__aiTranslatorRunning = true;

  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'IFRAME', 'TEXTAREA', 'INPUT', 'SELECT', 'CODE', 'PRE', 'SVG']);
  const BATCH_SIZE = 25;

  // Kata umum Indonesia untuk deteksi bahasa
  const ID_WORDS = new Set(['dan', 'atau', 'yang', 'dengan', 'untuk', 'tidak', 'ini', 'itu', 'dari', 'ke', 'di', 'ada', 'pada', 'adalah', 'akan', 'sudah', 'juga', 'bisa', 'saya', 'kami', 'kita', 'mereka', 'anda', 'telah', 'seperti', 'lebih', 'saat', 'setelah', 'sebelum', 'karena', 'sehingga', 'namun', 'tetapi', 'jika', 'maka', 'oleh', 'antara', 'dalam', 'sebuah']);

  function isLikelyIndonesian(text) {
    const words = text.toLowerCase().split(/\s+/);
    const idCount = words.filter(w => ID_WORDS.has(w)).length;
    return words.length > 0 && (idCount / words.length) > 0.15;
  }

  function collectTextNodes(root) {
    const nodes = [];
    function walk(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent.trim();
        if (text.length >= 4 && /[a-zA-Z]/.test(text) && !isLikelyIndonesian(text)) {
          nodes.push(node);
        }
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        if (!SKIP_TAGS.has(node.tagName)) {
          for (const child of node.childNodes) walk(child);
        }
      }
    }
    walk(root);
    return nodes;
  }

  function revertTranslation() {
    if (!window.__aiTranslatorNodes) return;
    for (const { node, original } of window.__aiTranslatorNodes) {
      if (node && original !== undefined) node.textContent = original;
    }
    window.__aiTranslatorDone = false;
    window.__aiTranslatorRunning = false;
    window.__aiTranslatorNodes = [];
  }

  function showSelectionCard(original, translated) {
    const existing = document.getElementById('ai-tr-selection-card');
    if (existing) existing.remove();

    const card = document.createElement('div');
    card.id = 'ai-tr-selection-card';
    card.style.cssText = [
      'position:fixed', 'bottom:24px', 'right:24px', 'z-index:2147483647',
      'background:#1a1a2e', 'border:1px solid rgba(108,99,255,0.3)',
      'border-radius:14px', 'padding:16px 18px', 'max-width:320px',
      'box-shadow:0 8px 32px rgba(0,0,0,0.5)',
      'font-family:-apple-system,sans-serif', 'animation:slideUp 0.2s ease'
    ].join(';');

    card.innerHTML = `
      <style>@keyframes slideUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}</style>
      <div style="font-size:11px;color:#6c63ff;font-weight:700;margin-bottom:8px;text-transform:uppercase;letter-spacing:.05em">Hasil Terjemahan</div>
      <div style="font-size:13px;color:#94a3b8;margin-bottom:6px;font-style:italic">"${original}"</div>
      <div style="font-size:14px;color:#e2e8f0;font-weight:500;margin-bottom:12px">"${translated}"</div>
      <div style="display:flex;gap:8px">
        <button id="ai-tr-copy" style="flex:1;padding:7px;background:rgba(108,99,255,0.15);border:1px solid rgba(108,99,255,0.3);border-radius:8px;color:#a78bfa;font-size:12px;font-weight:600;cursor:pointer">Salin</button>
        <button id="ai-tr-close" style="padding:7px 12px;background:#0f0f1a;border:1px solid #2d2d4e;border-radius:8px;color:#64748b;font-size:12px;cursor:pointer">✕</button>
      </div>
    `;

    document.body.appendChild(card);
    document.getElementById('ai-tr-copy').onclick = () => { navigator.clipboard.writeText(translated); document.getElementById('ai-tr-copy').textContent = 'Tersalin!'; };
    document.getElementById('ai-tr-close').onclick = () => card.remove();
    setTimeout(() => card.remove(), 12000);
  }

  function createOverlay() {
    const el = document.createElement('div');
    el.id = 'ai-translator-overlay';
    el.style.cssText = [
      'position:fixed', 'top:20px', 'right:20px',
      'background:#1a1a2e', 'border:1px solid rgba(108,99,255,0.25)',
      'color:#e2e8f0', 'padding:14px 18px',
      'border-radius:14px', 'box-shadow:0 8px 32px rgba(0,0,0,0.5)',
      'z-index:2147483647', 'font-family:-apple-system,sans-serif',
      'font-size:13px', 'min-width:250px',
      'animation:aiTrIn 0.25s ease'
    ].join(';');
    el.innerHTML = `
      <style>@keyframes aiTrIn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:translateY(0)}}</style>
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
        <div style="width:28px;height:28px;background:linear-gradient(135deg,#6c63ff,#a78bfa);border-radius:7px;display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0">🌐</div>
        <div>
          <div style="font-weight:700;font-size:13px;color:#f1f5f9">AI Translator</div>
          <div id="ai-tr-status" style="font-size:11px;color:#64748b;margin-top:1px">Memulai...</div>
        </div>
      </div>
      <div style="background:#0f0f1a;border-radius:6px;height:4px;overflow:hidden">
        <div id="ai-tr-bar" style="background:linear-gradient(90deg,#6c63ff,#a78bfa);height:4px;width:0%;transition:width 0.4s ease;border-radius:6px"></div>
      </div>
    `;
    document.body.appendChild(el);
    return el;
  }

  function setProgress(msg, pct) {
    const s = document.getElementById('ai-tr-status');
    const b = document.getElementById('ai-tr-bar');
    if (s) s.textContent = msg;
    if (b) b.style.width = pct + '%';
  }

  async function run() {
    const overlay = createOverlay();

    try {
      setProgress('Mengumpulkan teks...', 5);
      chrome.runtime.sendMessage({ type: 'translate_progress', title: 'Berjalan', sub: 'Mengumpulkan teks...' });

      const nodes = collectTextNodes(document.body);

      if (nodes.length === 0) {
        setProgress('Tidak ada teks asing ditemukan', 100);
        overlay.style.borderColor = 'rgba(16,185,129,0.3)';
        chrome.runtime.sendMessage({ type: 'translate_done', count: 0 });
        setTimeout(() => { overlay.remove(); window.__aiTranslatorRunning = false; }, 3000);
        return;
      }

      const batches = [];
      for (let i = 0; i < nodes.length; i += BATCH_SIZE) {
        batches.push({ start: i, items: nodes.slice(i, i + BATCH_SIZE) });
      }

      window.__aiTranslatorNodes = [];
      let done = 0;

      for (let b = 0; b < batches.length; b++) {
        const { start, items } = batches[b];
        const texts = items.map(n => n.textContent.trim());
        const pct = 10 + Math.round((b / batches.length) * 85);

        setProgress(`Batch ${b + 1}/${batches.length} — ${done}/${nodes.length} teks`, pct);
        chrome.runtime.sendMessage({ type: 'translate_progress', title: 'Menerjemahkan...', sub: `Batch ${b + 1} dari ${batches.length}` });

        const resp = await chrome.runtime.sendMessage({ type: 'translate', texts });
        if (!resp.success) throw new Error(resp.error);

        for (let i = 0; i < texts.length; i++) {
          const node = items[i];
          if (node && resp.translations[i]) {
            const original = node.textContent;
            node.textContent = node.textContent.replace(node.textContent.trim(), resp.translations[i]);
            window.__aiTranslatorNodes.push({ node, original });
          }
          done++;
        }
      }

      window.__aiTranslatorDone = true;
      window.__aiTranslatorCount = done;

      setProgress(`Selesai — ${done} teks diterjemahkan`, 100);
      overlay.style.borderColor = 'rgba(108,99,255,0.5)';
      chrome.runtime.sendMessage({ type: 'translate_done', count: done });
      setTimeout(() => overlay.remove(), 3500);

    } catch (err) {
      overlay.style.background = '#1a0f0f';
      overlay.style.borderColor = 'rgba(239,68,68,0.4)';
      setProgress(`Error: ${err.message}`, 100);
      chrome.runtime.sendMessage({ type: 'translate_error', error: err.message });
      setTimeout(() => { overlay.remove(); window.__aiTranslatorRunning = false; }, 6000);
    }
  }

  run();
})();
