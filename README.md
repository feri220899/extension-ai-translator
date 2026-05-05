# 🌐 AI Translator — Chrome Extension

Terjemahkan halaman website ke **Bahasa Indonesia** secara otomatis menggunakan AI.
Mendukung **Claude**, **OpenAI**, **Gemini**, dan **Groq** (gratis).

---

## Fitur

- Terjemahan natural menggunakan AI (bukan Google Translate)
- Pilihan 4 provider AI
- Teks diganti langsung di halaman tanpa reload
- API key tersimpan aman di browser (tidak dikirim ke server manapun)
- Progress indicator saat proses translate

---

## Cara Install

### Langkah 1 — Download

- **Opsi A:** Clone repository ini
  ```
  git clone https://github.com/username/ai-translator.git
  ```
- **Opsi B:** Download ZIP → klik tombol **Code → Download ZIP** → extract

### Langkah 2 — Load di Chrome

1. Buka Chrome, ketik di address bar:
   ```
   chrome://extensions/
   ```
2. Aktifkan **Developer mode** (toggle di pojok kanan atas)
3. Klik tombol **"Load unpacked"**
4. Pilih folder `ai-translator` hasil download tadi
5. Extension akan muncul di toolbar Chrome

---

## Cara Pakai

### Langkah 1 — Atur API Key

1. Klik icon 🌐 di toolbar Chrome
2. Klik **⚙ Settings**
3. Pilih provider AI yang ingin digunakan
4. Masukkan API key (lihat panduan per provider di bawah)
5. Klik **Test Koneksi** untuk memastikan key valid
6. Klik **Simpan**

### Langkah 2 — Translate Halaman

1. Buka website berbahasa Inggris yang ingin diterjemahkan
2. Klik icon 🌐 di toolbar Chrome
3. Klik **▶ Translate Halaman Ini**
4. Tunggu — indikator progress muncul di pojok kanan atas halaman
5. Teks di halaman akan terganti otomatis ke Bahasa Indonesia

---

## Panduan API Key per Provider

### ⚡ Groq — GRATIS, Direkomendasikan

Groq menyediakan free tier tanpa kartu kredit.

1. Buka [console.groq.com](https://console.groq.com)
2. Daftar / login
3. Masuk ke menu **API Keys**
4. Klik **Create API Key**
5. Copy key (format: `gsk_...`)
6. Paste di Settings extension → pilih **Groq**

Model yang digunakan: `llama-3.3-70b-versatile`
Limit gratis: 14.400 request/hari

---

### 🤖 Claude (Anthropic)

1. Buka [console.anthropic.com](https://console.anthropic.com)
2. Daftar / login
3. Masuk ke menu **API Keys**
4. Klik **Create Key**
5. Copy key (format: `sk-ant-...`)
6. Top-up minimal $5 di menu Billing
7. Paste di Settings extension → pilih **Claude**

Model yang digunakan: `claude-haiku-4-5` (cepat & murah)

---

### 🟢 OpenAI

1. Buka [platform.openai.com](https://platform.openai.com)
2. Daftar / login
3. Masuk ke menu **API Keys**
4. Klik **Create new secret key**
5. Copy key (format: `sk-...`) — **hanya muncul sekali**
6. Top-up minimal $5 di menu Billing
7. Paste di Settings extension → pilih **OpenAI**

Model yang digunakan: `gpt-4o-mini`

---

### 💎 Gemini (Google)

1. Buka [aistudio.google.com](https://aistudio.google.com)
2. Login dengan akun Google
3. Klik **Get API Key**
4. Copy key (format: `AIza...`)
5. Paste di Settings extension → pilih **Gemini**

Model yang digunakan: `gemini-2.0-flash`

> **Catatan:** Free tier Gemini tidak tersedia di semua negara. Jika muncul error quota, aktifkan billing di Google Cloud atau gunakan Groq.

---

## Perbandingan Provider

| Provider | Harga | Kualitas | Kecepatan |
|----------|-------|----------|-----------|
| ⚡ Groq | Gratis | ★★★★☆ | Sangat cepat |
| 🤖 Claude | Berbayar | ★★★★★ | Cepat |
| 🟢 OpenAI | Berbayar | ★★★★★ | Cepat |
| 💎 Gemini | Gratis* | ★★★★☆ | Cepat |

---

## FAQ

**Q: Apakah data saya aman?**
A: API key tersimpan di browser lokal Anda (`chrome.storage.local`), tidak pernah dikirim ke server selain API provider yang dipilih. Teks halaman dikirim ke API provider untuk diterjemahkan.

**Q: Kenapa ada teks yang tidak terterjemahkan?**
A: Extension hanya menerjemahkan teks yang mengandung huruf latin. Teks di dalam gambar, video, atau elemen Canvas tidak bisa diterjemahkan.

**Q: Bisa translate ke bahasa selain Indonesia?**
A: Belum didukung di versi ini.

**Q: Apakah bisa dipakai di Firefox?**
A: Belum. Extension ini dibuat khusus untuk Chrome (Manifest V3).

---

## Struktur File

```
ai-translator/
├── manifest.json     # Konfigurasi extension
├── background.js     # Service worker, panggil API AI
├── content.js        # Inject ke halaman, ganti teks di DOM
├── popup.html        # UI tombol translate
├── popup.js          # Logic popup
├── settings.html     # Halaman pengaturan API key
└── settings.js       # Logic settings
```

---

## Lisensi

MIT License — bebas digunakan dan dimodifikasi.
