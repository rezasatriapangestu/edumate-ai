# Panduan Penggunaan EduMate AI

## Daftar Isi
1. [Persyaratan Sistem](#persyaratan-sistem)
2. [Instalasi](#instalasi)
3. [Konfigurasi](#konfigurasi)
4. [Menjalankan Aplikasi](#menjalankan-aplikasi)
5. [Panduan Penggunaan Fitur](#panduan-penggunaan-fitur)
6. [Troubleshooting](#troubleshooting)

---

## Persyaratan Sistem

### Minimum Requirements
- **OS**: Windows 10/11, macOS 10.15+, atau Linux (Ubuntu 20.04+)
- **RAM**: 8 GB (16 GB direkomendasikan untuk Ollama)
- **Storage**: 10 GB ruang kosong
- **Processor**: Intel Core i5 atau setara
- **Internet**: Koneksi stabil untuk AI cloud (Gemini/Groq)

### Software Requirements
- **Python**: 3.9 atau lebih baru
- **Node.js**: 18.x atau lebih baru
- **npm**: 9.x atau lebih baru
- **Ollama** (opsional): Untuk AI lokal

---

## Instalasi

### 1. Clone Repository
```bash
git clone https://github.com/rezasatriapangestu/edumate-ai.git
cd edumate-ai
```

### 2. Instalasi Backend

#### Windows
```bash
cd backend
pip install -r requirements.txt
python setup.bat
```

#### macOS/Linux
```bash
cd backend
pip install -r requirements.txt
python setup.py
```

**Penjelasan:**
- `pip install -r requirements.txt` - Menginstal semua dependencies Python
- `setup.bat/setup.py` - Membuat database SQLite dan folder yang diperlukan

### 3. Instalasi Frontend
```bash
cd frontend
npm install
```

**Penjelasan:**
- Menginstal semua dependencies Node.js untuk Next.js

### 4. Instalasi Ollama (Opsional - untuk AI Lokal)

#### Windows
1. Download Ollama dari https://ollama.ai/download
2. Install dan jalankan Ollama
3. Pull model yang diinginkan:
```bash
ollama pull llama2
# atau
ollama pull mistral
```

#### macOS/Linux
```bash
curl -fsSL https://ollama.ai/install.sh | sh
ollama pull llama2
```

---

## Konfigurasi

### 1. Konfigurasi Backend

Buat file `.env` di folder `backend/`:

```env
# Database
DATABASE_URL=sqlite:///./edumate.db

# Ollama Configuration
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama2

# Google Gemini (Opsional)
GEMINI_API_KEY=your_gemini_api_key_here

# Groq (Opsional)
GROQ_API_KEY=your_groq_api_key_here

# Server Configuration
HOST=0.0.0.0
PORT=8000
```

**Cara mendapatkan API Keys:**

**Google Gemini:**
1. Kunjungi https://makersuite.google.com/app/apikey
2. Login dengan akun Google
3. Klik "Create API Key"
4. Copy API key ke file `.env`

**Groq:**
1. Kunjungi https://console.groq.com/
2. Sign up/Login
3. Buka "API Keys" di menu
4. Klik "Create API Key"
5. Copy API key ke file `.env`

### 2. Konfigurasi Frontend

Buat file `.env.local` di folder `frontend/`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

---

## Menjalankan Aplikasi

### 1. Jalankan Backend

#### Windows
```bash
cd backend
python main.py
```

#### macOS/Linux
```bash
cd backend
python3 main.py
```

**Output yang diharapkan:**
```
INFO:     Started server process
INFO:     Waiting for application startup.
Starting EduMate AI Backend...
Database initialized successfully!
INFO:     Application startup complete.
INFO:     Uvicorn running on http://0.0.0.0:8000
```

### 2. Jalankan Frontend (Terminal Baru)

```bash
cd frontend
npm run dev
```

**Output yang diharapkan:**
```
> edumate-ai@1.0.0 dev
> next dev

- ready started server on 0.0.0.0:3000, url: http://localhost:3000
- event compiled client and server successfully
```

### 3. Akses Aplikasi

Buka browser dan akses:
```
http://localhost:3000
```

---

## Panduan Penggunaan Fitur

### 1. Konfigurasi Awal

#### Mengatur AI Provider

1. Klik ikon **Settings** (⚙️) di sidebar kiri
2. Pilih **Primary AI Provider**:
   - **Ollama**: Untuk AI lokal (gratis, privasi tinggi)
   - **Gemini**: Untuk AI cloud Google (akurat, multimodal)
   - **Groq**: Untuk AI cloud Groq (cepat)

3. **Enable Auto-Switch**: Aktifkan untuk fallback otomatis jika provider utama gagal

4. **Konfigurasi Ollama** (jika menggunakan):
   - Ollama URL: `http://localhost:11434`
   - Model: Pilih model yang sudah di-pull (llama2, mistral, dll)

5. **Konfigurasi API Keys** (jika menggunakan cloud):
   - Masukkan Gemini API Key
   - Masukkan Groq API Key

6. Klik **Save Settings**

### 2. Memulai Chat Baru

1. Klik tombol **+ New Chat** di sidebar
2. Pilih mode AI yang diinginkan:
   - **General Chat** - Percakapan umum
   - **Quiz Generator** - Membuat kuis
   - **Paraphraser** - Parafrase teks
   - **Summarizer** - Ringkasan teks
   - **Explainer** - Penjelasan konsep

### 3. Mode: General Chat

**Fungsi:** Asisten percakapan umum untuk menjawab pertanyaan pendidikan

**Cara Menggunakan:**
1. Pilih mode **General Chat**
2. Ketik pertanyaan di input box
3. Tekan Enter atau klik tombol Send (➤)
4. AI akan merespons secara streaming real-time

**Contoh Penggunaan:**
```
User: Jelaskan konsep fotosintesis
AI: Fotosintesis adalah proses yang dilakukan tumbuhan untuk mengubah 
     energi cahaya matahari menjadi energi kimia dalam bentuk glukosa...
```

**Tips:**
- Gunakan bahasa Indonesia atau Inggris (AI akan otomatis menyesuaikan)
- Ajukan pertanyaan spesifik untuk jawaban lebih detail
- Gunakan follow-up questions untuk pendalaman materi

### 4. Mode: Quiz Generator

**Fungsi:** Membuat kuis pilihan ganda dari teks/materi yang diberikan

**Cara Menggunakan:**
1. Pilih mode **Quiz Generator**
2. Paste atau ketik materi pembelajaran
3. Klik **Generate Quiz**
4. Tunggu AI membuat 5-10 pertanyaan pilihan ganda
5. Kuis akan ditampilkan dalam format interaktif

**Contoh Input:**
```
Fotosintesis adalah proses biokimia yang dilakukan tumbuhan hijau 
untuk menghasilkan makanan. Proses ini memerlukan cahaya matahari, 
air, dan karbon dioksida. Hasil fotosintesis adalah glukosa dan oksigen.
```

**Output:**
- Kuis dengan 5-10 pertanyaan
- 4 pilihan jawaban (A, B, C, D)
- Jawaban benar ditandai
- Penjelasan untuk setiap jawaban

**Fitur Interaktif:**
- Klik jawaban untuk memilih
- Lihat skor langsung
- Tombol **Try Again** untuk reset
- Tombol **New Quiz** untuk generate kuis baru dari materi yang sama

### 5. Mode: Paraphraser

**Fungsi:** Menulis ulang teks dengan gaya akademik sambil mempertahankan makna

**Cara Menggunakan:**
1. Pilih mode **Paraphraser**
2. Pilih **Tone** (Academic/Casual/Formal)
3. Paste teks yang ingin diparafrase
4. Klik **Paraphrase**
5. Hasil parafrase akan muncul

**Contoh:**

**Input:**
```
AI itu keren banget karena bisa bantu kita belajar lebih cepat dan efisien.
```

**Output (Academic Tone):**
```
Kecerdasan buatan menunjukkan potensi signifikan dalam meningkatkan 
efektivitas dan efisiensi proses pembelajaran.
```

**Tips:**
- Gunakan untuk meningkatkan kualitas tulisan akademik
- Cocok untuk essay, paper, atau laporan
- Terminologi teknis akan dipertahankan

### 6. Mode: Summarizer

**Fungsi:** Meringkas teks panjang menjadi poin-poin penting

**Cara Menggunakan:**
1. Pilih mode **Summarizer**
2. Pilih **Length** (Short/Medium/Long)
3. Paste artikel/teks panjang
4. Klik **Summarize**
5. Ringkasan terstruktur akan muncul

**Format Output:**
```
## Topik Utama
[Topik utama dari teks]

## Tujuan
[Tujuan atau maksud teks]

## Metodologi
[Cara/metode yang dibahas]

## Temuan Kunci
- Poin penting 1
- Poin penting 2
- Poin penting 3

## Kesimpulan
[Kesimpulan ringkas]
```

**Tips:**
- Ideal untuk artikel panjang, paper, atau buku
- Pilih "Short" untuk ringkasan cepat
- Pilih "Long" untuk ringkasan detail

### 7. Mode: Explainer

**Fungsi:** Menjelaskan konsep kompleks dengan bahasa sederhana

**Cara Menggunakan:**
1. Pilih mode **Explainer**
2. Pilih **Level** (Beginner/Intermediate/Advanced)
3. Ketik konsep yang ingin dijelaskan
4. Klik **Explain**
5. Penjelasan dengan analogi akan muncul

**Contoh:**

**Input:**
```
Jelaskan blockchain
```

**Output (Beginner Level):**
```
Blockchain itu seperti buku catatan digital yang tidak bisa diubah. 
Bayangkan kamu punya buku catatan yang setiap halamannya terhubung 
dengan halaman sebelumnya menggunakan lem super kuat. Jika seseorang 
mencoba mengubah satu halaman, semua halaman setelahnya akan rusak...
```

**Tips:**
- Gunakan level Beginner untuk penjelasan dasar
- Level Advanced untuk detail teknis
- Cocok untuk memahami konsep baru

### 8. Chat dengan File (Multimodal)

**Fungsi:** Upload file (gambar/dokumen) untuk dianalisis AI

**Cara Menggunakan:**
1. Pilih mode yang diinginkan
2. Klik ikon **📎 Attach File**
3. Pilih file:
   - **Gambar** (.jpg, .jpeg, .png) - Vision AI
   - **Dokumen** (.pdf, .txt, .docx) - OCR extraction
4. Ketik pertanyaan tentang file
5. Klik Send

**Contoh Penggunaan:**

**Upload Gambar Diagram:**
```
User: [Upload diagram fotosintesis]
      Jelaskan proses yang ditunjukkan dalam gambar ini

AI: Diagram menunjukkan proses fotosintesis dengan tahapan:
    1. Penyerapan cahaya oleh klorofil...
    2. Reaksi terang di tilakoid...
```

**Upload PDF:**
```
User: [Upload PDF artikel]
      Buatkan ringkasan dari dokumen ini

AI: [Ringkasan terstruktur dari isi PDF]
```

**Format File yang Didukung:**
- **Gambar**: JPG, JPEG, PNG
- **Dokumen**: PDF, TXT, DOCX
- **Ukuran Maksimal**: 10 MB

### 9. Riwayat Chat

**Melihat Chat Sebelumnya:**
1. Lihat sidebar kiri
2. Semua sesi chat ditampilkan dengan:
   - Judul otomatis dari percakapan
   - Mode yang digunakan
   - Waktu terakhir update
3. Klik sesi untuk membuka kembali

**Menghapus Chat:**
1. Hover pada sesi chat
2. Klik ikon **🗑️ Delete**
3. Konfirmasi penghapusan

**Rename Chat:**
1. Klik pada judul chat
2. Edit nama
3. Tekan Enter untuk save

### 10. Streaming Real-time

**Fitur:**
- Respons AI muncul secara bertahap (streaming)
- Tidak perlu menunggu respons lengkap
- Dapat membaca sambil AI masih mengetik

**Indikator:**
- **Typing indicator** (●●●) saat AI sedang berpikir
- **Streaming text** muncul kata per kata
- **Done** saat respons selesai

---

## Tips Penggunaan Optimal

### 1. Memilih Provider yang Tepat

**Gunakan Ollama (Lokal) untuk:**
- ✅ Pertanyaan sederhana dan umum
- ✅ Data sensitif (privasi tinggi)
- ✅ Penggunaan offline
- ✅ Menghemat biaya API

**Gunakan Gemini (Cloud) untuk:**
- ✅ Pertanyaan kompleks
- ✅ Analisis gambar (Vision AI)
- ✅ Akurasi tinggi diperlukan
- ✅ Multimodal (teks + gambar)

**Gunakan Groq (Cloud) untuk:**
- ✅ Respons sangat cepat
- ✅ Inferensi real-time
- ✅ Pertanyaan sederhana-medium

### 2. Menulis Prompt yang Efektif

**Good Prompts:**
```
✅ "Jelaskan konsep integral dalam kalkulus dengan contoh konkret"
✅ "Buatkan kuis 10 soal tentang Perang Dunia II tingkat SMA"
✅ "Parafrase paragraf ini dengan tone akademik untuk jurnal ilmiah"
```

**Bad Prompts:**
```
❌ "Integral itu apa?"
❌ "Buatin kuis"
❌ "Parafrase ini"
```

**Tips:**
- Spesifik dan jelas
- Berikan konteks
- Tentukan format output yang diinginkan
- Sebutkan level/tingkat kesulitan

### 3. Menggunakan Auto-Switch

**Cara Kerja:**
1. Sistem mencoba provider utama (misal: Ollama)
2. Jika gagal, otomatis switch ke provider cadangan (misal: Gemini)
3. Notifikasi muncul saat terjadi switch

**Keuntungan:**
- Ketersediaan 99%+
- Tidak perlu manual switch
- Seamless experience

---

## Troubleshooting

### 1. Backend Tidak Bisa Jalan

**Error:** `ModuleNotFoundError: No module named 'fastapi'`

**Solusi:**
```bash
cd backend
pip install -r requirements.txt
```

**Error:** `Address already in use: 8000`

**Solusi:**
```bash
# Windows
netstat -ano | findstr :8000
taskkill /PID <PID> /F

# macOS/Linux
lsof -ti:8000 | xargs kill -9
```

### 2. Frontend Tidak Bisa Jalan

**Error:** `Error: Cannot find module 'next'`

**Solusi:**
```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
```

**Error:** `Port 3000 already in use`

**Solusi:**
```bash
# Jalankan di port lain
npm run dev -- -p 3001
```

### 3. Ollama Tidak Terdeteksi

**Error:** `Failed to connect to Ollama`

**Solusi:**
1. Pastikan Ollama running:
```bash
ollama serve
```

2. Cek URL di Settings:
   - Seharusnya: `http://localhost:11434`

3. Test koneksi:
```bash
curl http://localhost:11434/api/tags
```

### 4. API Key Tidak Valid

**Error:** `Invalid API key for Gemini/Groq`

**Solusi:**
1. Cek API key di file `.env`
2. Pastikan tidak ada spasi atau karakter aneh
3. Generate API key baru jika perlu
4. Restart backend setelah update `.env`

### 5. File Upload Gagal

**Error:** `File too large` atau `Unsupported file type`

**Solusi:**
1. Cek ukuran file (max 10 MB)
2. Cek format file:
   - Gambar: .jpg, .jpeg, .png
   - Dokumen: .pdf, .txt, .docx
3. Compress file jika terlalu besar

### 6. Streaming Tidak Berfungsi

**Gejala:** Respons muncul sekaligus, bukan streaming

**Solusi:**
1. Gunakan endpoint `/chat/stream` bukan `/chat`
2. Cek browser support untuk Server-Sent Events
3. Clear browser cache
4. Coba browser lain (Chrome/Firefox recommended)

### 7. Database Error

**Error:** `database is locked`

**Solusi:**
```bash
cd backend
rm edumate.db
python setup.bat  # Windows
python setup.py   # macOS/Linux
```

### 8. CORS Error di Browser

**Error:** `Access to fetch blocked by CORS policy`

**Solusi:**
1. Pastikan backend running di `http://localhost:8000`
2. Pastikan frontend running di `http://localhost:3000`
3. Cek CORS configuration di `backend/main.py`:
```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

---

## FAQ (Frequently Asked Questions)

### Q: Apakah harus install Ollama?
**A:** Tidak wajib. Anda bisa menggunakan Gemini atau Groq saja dengan API key. Ollama hanya diperlukan jika ingin AI lokal.

### Q: Berapa biaya menggunakan Gemini/Groq?
**A:** 
- **Gemini**: Free tier tersedia (60 requests/minute)
- **Groq**: Free tier tersedia dengan limit tertentu
- Cek pricing di website masing-masing untuk detail

### Q: Apakah data saya aman?
**A:** 
- **Ollama (lokal)**: 100% aman, data tidak keluar dari komputer Anda
- **Gemini/Groq (cloud)**: Data dikirim ke server mereka, ikuti privacy policy masing-masing

### Q: Bisa digunakan offline?
**A:** Ya, jika menggunakan Ollama sebagai provider utama dan disable auto-switch ke cloud.

### Q: Bahasa apa saja yang didukung?
**A:** Sistem mendukung language mirroring - AI akan merespons dalam bahasa yang sama dengan input Anda (Indonesia, Inggris, dll).

### Q: Bagaimana cara update aplikasi?
**A:**
```bash
git pull origin main
cd backend && pip install -r requirements.txt
cd frontend && npm install
```

### Q: Bisa digunakan untuk production?
**A:** Aplikasi ini masih dalam tahap development. Untuk production, perlu:
- Setup database production (PostgreSQL/MySQL)
- Configure proper security
- Setup reverse proxy (Nginx)
- Enable HTTPS
- Implement rate limiting

---

## Kontak & Support

Jika mengalami masalah yang tidak tercantum di dokumentasi:

1. **GitHub Issues**: [Link to repository issues]
2. **Email**: reza.pangestu.fict@krw.horizon.ac.id
3. **Documentation**: Baca README.md di repository

---

## Changelog

### Version 1.0.0 (Current)
- ✅ Hybrid AI architecture (Ollama + Gemini + Groq)
- ✅ 5 AI modes (Chat, Quiz, Paraphrase, Summarize, Explain)
- ✅ Real-time streaming
- ✅ Auto-fallback mechanism
- ✅ Multimodal input (text + images + documents)
- ✅ Session management
- ✅ Language mirroring

---

**Selamat menggunakan EduMate AI! 🎓✨**
