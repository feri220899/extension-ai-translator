document.addEventListener('DOMContentLoaded', async () => {
  const stored = await chrome.storage.local.get(['provider', 'claudeKey', 'openaiKey', 'geminiKey', 'groqKey']);
  const provider = stored.provider || 'claude';

  function selectProvider(val) {
    document.querySelectorAll('.provider-card').forEach(c => c.classList.remove('selected'));
    document.querySelectorAll('.key-group').forEach(g => g.classList.remove('active'));
    const card = document.getElementById(`card-${val}`);
    const keyGroup = document.getElementById(`key-${val}`);
    if (card) card.classList.add('selected');
    if (keyGroup) keyGroup.classList.add('active');
    const radio = document.querySelector(`input[value="${val}"]`);
    if (radio) radio.checked = true;
  }

  selectProvider(provider);

  if (stored.claudeKey) document.getElementById('claudeKey').value = stored.claudeKey;
  if (stored.openaiKey) document.getElementById('openaiKey').value = stored.openaiKey;
  if (stored.geminiKey) document.getElementById('geminiKey').value = stored.geminiKey;
  if (stored.groqKey) document.getElementById('groqKey').value = stored.groqKey;

  document.querySelectorAll('input[name="provider"]').forEach(radio => {
    radio.addEventListener('change', () => selectProvider(radio.value));
  });

  document.querySelectorAll('.provider-card').forEach(card => {
    card.addEventListener('click', () => {
      const val = card.querySelector('input').value;
      selectProvider(val);
    });
  });

  document.querySelectorAll('.toggle-eye').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.target);
      input.type = input.type === 'password' ? 'text' : 'password';
    });
  });

  document.getElementById('btnSave').addEventListener('click', async () => {
    const val = {
      provider: document.querySelector('input[name="provider"]:checked').value,
      claudeKey: document.getElementById('claudeKey').value.trim(),
      openaiKey: document.getElementById('openaiKey').value.trim(),
      geminiKey: document.getElementById('geminiKey').value.trim(),
      groqKey: document.getElementById('groqKey').value.trim()
    };
    await chrome.storage.local.set(val);
    showAlert('ok', '✓ Settings berhasil disimpan!');
  });

  document.getElementById('btnTest').addEventListener('click', async () => {
    const provider = document.querySelector('input[name="provider"]:checked').value;
    const settingsOverride = {
      provider,
      claudeKey: document.getElementById('claudeKey').value.trim(),
      openaiKey: document.getElementById('openaiKey').value.trim(),
      geminiKey: document.getElementById('geminiKey').value.trim(),
      groqKey: document.getElementById('groqKey').value.trim()
    };
    const keyMap = { claude: settingsOverride.claudeKey, openai: settingsOverride.openaiKey, gemini: settingsOverride.geminiKey, groq: settingsOverride.groqKey };

    if (!keyMap[provider]) {
      showAlert('err', 'Masukkan API key terlebih dahulu!');
      return;
    }

    const btn = document.getElementById('btnTest');
    btn.disabled = true;
    btn.textContent = 'Testing...';
    showAlert('ok', 'Menghubungi API...');

    const resp = await chrome.runtime.sendMessage({
      type: 'translate',
      texts: ['Hello, how are you?'],
      settingsOverride
    });

    btn.disabled = false;
    btn.textContent = 'Test Koneksi';

    if (resp.success) {
      showAlert('ok', `✓ Berhasil! "Hello, how are you?" → "${resp.translations[0]}"`);
    } else {
      showAlert('err', `✗ ${resp.error}`);
    }
  });

  function showAlert(type, msg) {
    const ok = document.getElementById('alertOk');
    const err = document.getElementById('alertErr');
    ok.style.display = 'none';
    err.style.display = 'none';
    if (type === 'ok') { ok.textContent = msg; ok.style.display = 'block'; }
    else { err.textContent = msg; err.style.display = 'block'; }
    setTimeout(() => { ok.style.display = 'none'; err.style.display = 'none'; }, 6000);
  }
});
