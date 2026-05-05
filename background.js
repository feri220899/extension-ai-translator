// Setup context menu saat extension pertama dipasang
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'translate-selection',
    title: 'Terjemahkan: "%s"',
    contexts: ['selection']
  });
});

// Handle klik kanan → terjemahkan seleksi
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== 'translate-selection' || !info.selectionText) return;
  const text = info.selectionText.trim();
  if (!text) return;

  try {
    const settings = await chrome.storage.local.get(['provider', 'claudeKey', 'openaiKey', 'geminiKey', 'groqKey']);
    const translations = await handleTranslation([text], settings);
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
    await chrome.tabs.sendMessage(tab.id, {
      type: 'replace_selection',
      original: text,
      translated: translations[0] || text
    });
  } catch (err) {
    console.error('Translate selection error:', err.message);
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'translate') {
    (async () => {
      try {
        const settings = message.settingsOverride
          ? message.settingsOverride
          : await chrome.storage.local.get(['provider', 'claudeKey', 'openaiKey', 'geminiKey', 'groqKey']);

        const translations = await handleTranslation(message.texts, settings);
        sendResponse({ success: true, translations });
      } catch (err) {
        sendResponse({ success: false, error: err.message });
      }
    })();
    return true;
  }
});

async function handleTranslation(texts, settings) {
  const { provider, claudeKey, openaiKey, geminiKey, groqKey } = settings;

  const systemPrompt = `You are a professional Indonesian translator specializing in natural, fluent web content translation. Your translations must:
- Sound like they were originally written in Indonesian, not translated
- Use natural everyday Indonesian (not overly formal or stiff)
- Preserve the original tone (casual stays casual, professional stays professional)
- Keep proper nouns, brand names, and technical terms in their original form
- Adapt idioms and expressions to their Indonesian equivalent in meaning, not word-for-word
- Return ONLY a valid JSON array of translated strings, same order as input, no explanation, no markdown`;

  const userPrompt = `Translate these web page texts to Indonesian:\n${JSON.stringify(texts)}`;

  if (provider === 'claude') {
    if (!claudeKey) throw new Error('Claude API key belum diset');
    return await translateWithClaude(systemPrompt, userPrompt, claudeKey);
  } else if (provider === 'openai') {
    if (!openaiKey) throw new Error('OpenAI API key belum diset');
    return await translateWithOpenAI(systemPrompt, userPrompt, openaiKey);
  } else if (provider === 'gemini') {
    if (!geminiKey) throw new Error('Gemini API key belum diset');
    return await translateWithGemini(systemPrompt, userPrompt, geminiKey);
  } else if (provider === 'groq') {
    if (!groqKey) throw new Error('Groq API key belum diset');
    return await translateWithGroq(systemPrompt, userPrompt, groqKey);
  }

  throw new Error('Provider tidak valid');
}

async function translateWithClaude(systemPrompt, userPrompt, apiKey) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json'
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 4096,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }]
    })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || `Claude error: ${response.status}`);
  }

  const data = await response.json();
  return parseJsonResponse(data.content[0].text);
}

async function translateWithOpenAI(systemPrompt, userPrompt, apiKey) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.3
    })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || `OpenAI error: ${response.status}`);
  }

  const data = await response.json();
  return parseJsonResponse(data.choices[0].message.content);
}

async function translateWithGemini(systemPrompt, userPrompt, apiKey) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.3 }
      })
    }
  );

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || `Gemini error: ${response.status}`);
  }

  const data = await response.json();
  const text = data.candidates[0].content.parts[0].text;
  return parseJsonResponse(text);
}

async function translateWithGroq(systemPrompt, userPrompt, apiKey) {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.3
    })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || `Groq error: ${response.status}`);
  }

  const data = await response.json();
  return parseJsonResponse(data.choices[0].message.content);
}

function parseJsonResponse(text) {
  const cleaned = text.replace(/```json\n?|\n?```/g, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const match = cleaned.match(/\[[\s\S]*\]/);
    if (match) return JSON.parse(match[0]);
    throw new Error('Gagal parse respons AI sebagai JSON');
  }
}
