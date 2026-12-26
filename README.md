# Undangan Pernikahan — Tema Netflix

Undangan pernikahan statis bergaya Netflix: cover undangan, intro ala "N" dengan suara *ta-dum* (disintesis sendiri, bukan file resmi Netflix), countdown "Segera Tayang", cerita love story dalam format docuseries/episode, galeri, RSVP + ucapan, dan musik latar.

**100% statis — tanpa build step, tanpa Worker.** Semuanya HTML + CSS + JS murni, jadi bisa langsung di-deploy ke **Cloudflare Pages**.

---

## 1. Deploy ke Cloudflare Pages

### Cara A — Direct Upload (paling gampang, tanpa terminal)

1. Buka [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → tab **Pages** → **Upload assets**.
2. Isi nama proyek, misal `pratama-betty-undangan`.
3. Drag & drop **folder ini** (atau file `netflix-invitation.zip` hasil kompresi folder ini) ke kolom upload.
4. Klik **Deploy site**. Beberapa detik kemudian situs live di `https://<nama-proyek>.pages.dev`.

> Penting: upload **isi folder ini**, bukan folder induknya. File `index.html` harus berada di root proyek.

### Cara B — Wrangler CLI

```bash
npm install -g wrangler
wrangler login
wrangler pages deploy . --project-name=pratama-betty-undangan
```

### Cara C — Git Integration (auto-deploy tiap push)

1. Push folder ini ke repo GitHub.
2. Di Cloudflare Dashboard: **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Pilih repo, biarkan **Build command** kosong dan **Build output directory** = `/` (atau kosongkan juga).
4. Save & Deploy.

### Custom domain

Setelah deploy: proyek Pages → tab **Custom domains** → **Set up a domain**, ikuti petunjuknya (kalau domain-nya juga di Cloudflare, DNS-nya diatur otomatis).

---

## 2. Ganti Data Undangan

| Apa | Di mana |
| --- | --- |
| Nama, tanggal, jam, venue, cerita, ucapan | `index.html` (semua teks ada di situ, cari kata mempelai) |
| **Email tujuan RSVP** | `js/main.js` → bagian atas, `CONFIG.rsvpEmail` |
| Tanggal countdown & kalender | `js/main.js` → `CONFIG` (format UTC, sudah ada komentar jam WITA) |
| Foto & poster | `assets/img/` — timpa dengan nama file yang sama |
| Musik latar | `assets/audio/music.mp3` (ganti dengan lagu instrumental bebas royalti kalau mau) |
| Warna & font | `css/style.css` (variabel di `:root`) |

### Link buat sebar ke tamu

Tulis link dengan parameter `?to=` supaya nama tamu muncul otomatis di cover:

```
https://<domain-lo>/?to=Bapak%20Ahmad%20Sekeluarga
```

Tamu lain? Tinggal ganti nilai `to`-nya. Kalau tanpa parameter, tampil "Tamu Undangan".

---

## 3. RSVP via FormSubmit (tanpa backend)

Form RSVP & ucapan dikirim lewat [FormSubmit](https://formsubmit.co) — gratis dan cocok buat situs statis:

1. Ganti `CONFIG.rsvpEmail` di `js/main.js` dengan email lo.
2. Deploy dulu, lalu **isi dan kirim form satu kali** sebagai test.
3. FormSubmit akan mengirim **email aktivasi** ke email lo — klik link di dalamnya.
4. Selesai. Semua RSVP & ucapan berikutnya otomatis masuk inbox email lo (rapiin pakai label/filter Gmail biar gampang).

Mau ganti ke WhatsApp atau Google Form? Bagian form di `index.html` + handler di `js/main.js` (section 8) tinggal disesuaikan.

---

## 4. Struktur File

```
netflix-invitation/
├── index.html          # semua konten & section
├── css/style.css       # tema Netflix (#141414 + #E50914)
├── js/main.js          # intro, countdown, RSVP, musik, galeri
├── assets/img/         # foto & poster (AI placeholder, tinggal diganti)
├── assets/audio/       # musik latar (instrumental sintesis)
├── favicon.svg         # ikon N
├── _headers            # cache & security headers khusus Cloudflare Pages
└── README.md
```

## 5. Catatan

- Intro & suara memakai **Web Audio API** (suara drum dua pukul yang disintesis langsung di browser) — bukan aset resmi Netflix, jadi aman dipakai secara pribadi.
- Foto di galeri/poster adalah **placeholder AI**. Timpa file di `assets/img/` dengan foto asli (nama file sama = langsung jalan).
- Musik latar adalah instrumental yang disintesis dengan Python — bisa diganti kapan saja.
- Countdown memakai zona **WITA (UTC+8)** sesuai jadwal acara di Banjarmasin.
