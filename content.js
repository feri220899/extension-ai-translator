(function () {
  if (window.__aiTranslatorRunning) return;
  window.__aiTranslatorRunning = true;

  const SKIP_TAGS = new Set([
    'SCRIPT', 'STYLE', 'NOSCRIPT', 'IFRAME',
    'TEXTAREA', 'INPUT', 'SELECT', 'CODE', 'PRE'
  ]);
  const BATCH_SIZE = 25;

  function collectTextNodes(root) {
    const nodes = [];

    function walk(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent.trim();
        if (text.length >= 3 && /[a-zA-Z]/.test(text)) {
          nodes.push(node);
        }
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        if (!SKIP_TAGS.has(node.tagName) && !node.dataset.aiTranslated) {
          for (const child of node.childNodes) walk(child);
        }
      }
    }

    walk(root);
    return nodes;
  }

  function createOverlay() {
    const existing = document.getElementById('ai-translator-overlay');
    if (existing) existing.remove();

    const el = document.createElement('div');
    el.id = 'ai-translator-overlay';
    el.style.cssText = [
      'position:fixed', 'top:20px', 'right:20px',
      'background:#1a1a2e', 'color:white', 'padding:16px 20px',
      'border-radius:12px', 'box-shadow:0 4px 24px rgba(0,0,0,0.4)',
      'z-index:2147483647', 'font-family:-apple-system,sans-serif',
      'font-size:14px', 'min-width:240px', 'line-height:1.5'
    ].join(';');
    el.innerHTML = `
      <div style="font-weight:700;margin-bottom:8px;display:flex;align-items:center;gap:6px;">
        <span>🌐</span><span>AI Translator</span>
      </div>
      <div id="ai-tr-status" style="color:#aaa;font-size:13px;">Memulai...</div>
      <div style="margin-top:10px;background:#2a2a4e;border-radius:4px;height:5px;">
        <div id="ai-tr-bar" style="background:#6c63ff;height:5px;border-radius:4px;width:0%;transition:width 0.4s;"></div>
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
      const nodes = collectTextNodes(document.body);

      if (nodes.length === 0) {
        setProgress('Tidak ada teks bahasa Inggris ditemukan', 100);
        setTimeout(() => { overlay.remove(); window.__aiTranslatorRunning = false; }, 3000);
        return;
      }

      const texts = nodes.map(n => n.textContent.trim());
      const batches = [];
      for (let i = 0; i < texts.length; i += BATCH_SIZE) {
        batches.push({ start: i, items: texts.slice(i, i + BATCH_SIZE) });
      }

      let done = 0;

      for (let b = 0; b < batches.length; b++) {
        const { start, items } = batches[b];
        const pct = 10 + Math.round((b / batches.length) * 85);
        setProgress(`Menerjemahkan batch ${b + 1}/${batches.length}...`, pct);

        const resp = await chrome.runtime.sendMessage({ type: 'translate', texts: items });

        if (!resp.success) throw new Error(resp.error);

        const translations = resp.translations;
        for (let i = 0; i < items.length; i++) {
          const node = nodes[start + i];
          if (node && translations[i] && translations[i] !== items[i]) {
            node._originalText = node.textContent;
            node.textContent = node.textContent.replace(node.textContent.trim(), translations[i]);
          }
          done++;
        }
      }

      setProgress(`Selesai! ${done} teks diterjemahkan`, 100);
      overlay.style.background = '#1a3a2e';
      setTimeout(() => { overlay.remove(); window.__aiTranslatorRunning = false; }, 3000);

    } catch (err) {
      overlay.style.background = '#3a1a1e';
      setProgress(`Error: ${err.message}`, 100);
      setTimeout(() => { overlay.remove(); window.__aiTranslatorRunning = false; }, 6000);
    }
  }

  run();
})();
