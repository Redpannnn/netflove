/* ============================================================
   UNDANGAN PERNIKAHAN — NETFLIX THEME
   Static site, siap deploy ke Cloudflare Pages (tanpa build).
   ============================================================ */

/* ============ KONFIGURASI — GANTI DI SINI ============ */
const CONFIG = {
  // Email tujuan RSVP (FormSubmit). WAJIB diganti dengan email lo.
  // Catatan: pengiriman PERTAMA akan memicu email aktivasi dari FormSubmit.
  rsvpEmail: 'your-email@gmail.com',

  // Tanggal & jam akad (WITA = UTC+8) — dipakai untuk countdown & kalender
  akadStartUTC: '20301214T000000Z', // 08.00 WITA
  akadEndUTC:   '20301214T020000Z', // 10.00 WITA
  resepsiStartUTC: '20301214T040000Z', // 12.00 WITA
  resepsiEndUTC:   '20301214T080000Z', // 16.00 WITA

  venue: 'Kediaman Mempelai Wanita, Jl. Sultan Adam Komplek Family Permai, Kota Banjarmasin, Kalimantan Selatan',
};
/* ====================================================== */

const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/* ------------------------------------------------------------
   1. NAMA TAMU DARI URL  (?to=Nama Tamu)
------------------------------------------------------------ */
(function guestName() {
  const el = $('#guestName');
  const to = new URLSearchParams(location.search).get('to');
  if (to && to.trim()) {
    // pakai textContent biar aman dari XSS
    el.textContent = to.trim();
    const namaField = $('#nama');
    if (namaField && !namaField.value) namaField.value = to.trim();
  }
})();

/* ------------------------------------------------------------
   2. SUARA "TA-DUM" — disintesis via Web Audio (tanpa file,
      jadi bebas masalah copyright & offline-friendly)
------------------------------------------------------------ */
function playTaDum() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  const ctx = new AC();

  function hit(t0, fStart, fEnd, dur, vol) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(fStart, t0);
    osc.frequency.exponentialRampToValueAtTime(fEnd, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  function thud(t0, dur, vol) {
    // noise burst pendek biar "punch"-nya kerasa
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-9 * (i / len));
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'lowpass'; bp.frequency.value = 900;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(bp).connect(g).connect(ctx.destination);
    src.start(t0);
  }

  const t = ctx.currentTime + 0.02;
  hit(t, 130, 55, 0.24, 0.5);            // "TA"
  thud(t, 0.10, 0.25);
  hit(t + 0.34, 115, 46, 1.1, 0.6);      // "DUM"
  thud(t + 0.34, 0.16, 0.3);
}

/* ------------------------------------------------------------
   3. MUSIK LATAR
------------------------------------------------------------ */
const bgm = $('#bgm');
bgm.volume = 0;
const musicBtn = $('#musicToggle');
let musicWanted = false;

function fadeTo(target, ms = 1200) {
  const start = bgm.volume, t0 = performance.now();
  (function step(now) {
    const p = Math.min(1, (now - t0) / ms);
    bgm.volume = start + (target - start) * p;
    if (p < 1) requestAnimationFrame(step);
  })(t0);
}

function startMusic() {
  musicWanted = true;
  bgm.play().then(() => {
    fadeTo(0.55, 1600);
    musicBtn.classList.add('playing');
  }).catch(() => setMusicUI(false));
}

function setMusicUI(playing) { musicBtn.classList.toggle('playing', playing); }

musicBtn.addEventListener('click', () => {
  if (bgm.paused) {
    musicWanted = true;
    bgm.play().then(() => { fadeTo(0.55); setMusicUI(true); }).catch(() => {});
  } else {
    musicWanted = false;
    bgm.pause();
    setMusicUI(false);
  }
});
bgm.addEventListener('pause', () => { if (!musicWanted) setMusicUI(false); });
bgm.addEventListener('play', () => setMusicUI(true));

/* ------------------------------------------------------------
   4. INTRO SEQUENCE
------------------------------------------------------------ */
const cover = $('#cover');
const intro = $('#intro');
const site = $('#site');
let introTimers = [];
let opened = false;

function finishIntro() {
  introTimers.forEach(clearTimeout);
  introTimers = [];
  intro.classList.add('end');
  setTimeout(() => {
    intro.hidden = true;
    site.hidden = false;
    document.body.classList.remove('locked');
    startMusic();
    window.scrollTo(0, 0);
    requestAnimationFrame(() => observeReveals());
  }, 480);
}

function scheduleIntro() {
  // urutan timing pas dengan animasi CSS
  introTimers.push(setTimeout(() => {
    intro.classList.add('nfade');       // logo N memudar
    intro.classList.add('show-title');  // title card masuk
  }, 2700));
  introTimers.push(setTimeout(finishIntro, 5600));
}

$('#openBtn').addEventListener('click', () => {
  if (opened) return;
  opened = true;
  cover.classList.add('hide');
  // mulaiin musik langsung dalam gesture klik (volume 0 dulu, di-fade kemudian)
  bgm.play().catch(() => {});
  setTimeout(() => {
    cover.hidden = true;
    intro.hidden = false;
    playTaDum();
    scheduleIntro();
  }, 700);
});

$('#skipIntro').addEventListener('click', finishIntro);

/* ------------------------------------------------------------
   5. COUNTDOWN
------------------------------------------------------------ */
(function countdown() {
  const target = new Date('2030-12-14T08:00:00+08:00').getTime();
  const D = $('#cdD'), H = $('#cdH'), M = $('#cdM'), S = $('#cdS');
  const label = $('.countdown__label');
  const pad = n => String(n).padStart(2, '0');

  function tick() {
    const diff = target - Date.now();
    if (diff <= 0) {
      label.textContent = 'SEKARANG SEDANG TAYANG — HAPPY WEDDING DAY!';
      D.textContent = H.textContent = M.textContent = S.textContent = '00';
      clearInterval(timer);
      return;
    }
    const s = Math.floor(diff / 1000);
    D.textContent = pad(Math.floor(s / 86400));
    H.textContent = pad(Math.floor(s / 3600) % 24);
    M.textContent = pad(Math.floor(s / 60) % 60);
    S.textContent = pad(s % 60);
  }
  const timer = setInterval(tick, 1000);
  tick();
})();

/* ------------------------------------------------------------
   6. SCROLL REVEAL + NAV
------------------------------------------------------------ */
let revealObserver = null;
function observeReveals() {
  revealObserver = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        revealObserver.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });
  $$('.reveal').forEach(el => revealObserver.observe(el));
}

window.addEventListener('scroll', () => {
  $('#topnav').classList.toggle('scrolled', window.scrollY > 40);
}, { passive: true });

$$('[data-scroll]').forEach(a => {
  a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const el = id && $(id);
    if (el) { e.preventDefault(); el.scrollIntoView({ behavior: 'smooth' }); }
  });
});

/* ------------------------------------------------------------
   7. KALENDER (.ics) — simpan tanggal
------------------------------------------------------------ */
function downloadICS({ title, desc, startUTC, endUTC, filename }) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Undangan//ID',
    'BEGIN:VEVENT',
    'UID:' + Math.random().toString(36).slice(2) + '@undangan',
    'DTSTAMP:' + stamp,
    'DTSTART:' + startUTC,
    'DTEND:' + endUTC,
    'SUMMARY:' + title,
    'DESCRIPTION:' + desc.replace(/\n/g, '\\n'),
    'LOCATION:' + CONFIG.venue,
    'BEGIN:VALARM', 'TRIGGER:-PT30M', 'ACTION:DISPLAY', 'DESCRIPTION:Pengingat acara', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ];
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  showToast('Kalender terunduh! Jangan lupa datang ya.', 'ok');
}

const ICS_BASE = { title: 'Pernikahan Pratama & Betty', desc: 'Acara pernikahan Pratama & Betty.\nVenue: ' + CONFIG.venue };
$$('[data-ics]').forEach(btn => {
  btn.addEventListener('click', () => {
    const which = btn.dataset.ics;
    if (which === 'akad') {
      downloadICS({ ...ICS_BASE, title: 'Akad Nikah — Pratama & Betty', startUTC: CONFIG.akadStartUTC, endUTC: CONFIG.akadEndUTC, filename: 'akad-nikah-pratama-betty.ics' });
    } else {
      downloadICS({ ...ICS_BASE, title: 'Resepsi — Pratama & Betty', startUTC: CONFIG.resepsiStartUTC, endUTC: CONFIG.resepsiEndUTC, filename: 'resepsi-pratama-betty.ics' });
    }
  });
});

$('#saveDateBtn').addEventListener('click', () => {
  downloadICS({ ...ICS_BASE, title: 'Save The Date — Pernikahan Pratama & Betty', startUTC: CONFIG.akadStartUTC, endUTC: CONFIG.resepsiEndUTC, filename: 'save-the-date-pratama-betty.ics' });
});

/* ------------------------------------------------------------
   8. RSVP FORM → FORMSUBMIT (tanpa backend)
------------------------------------------------------------ */
const form = $('#rsvpForm');
const submitBtn = $('#rsvpSubmit');

function showToast(msg, type = '') {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'toast show ' + type;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { t.className = 'toast'; }, 4200);
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  const nama = $('#nama').value.trim();
  if (!nama) { showToast('Isi dulu nama lo ya.', ''); $('#nama').focus(); return; }

  const kehadiran = form.querySelector('input[name="kehadiran"]:checked').value;
  const jumlah = $('#jumlah').value;
  const pesan = $('#pesan').value.trim();

  if (CONFIG.rsvpEmail.includes('your-email')) {
    showToast('Konfigurasi: ganti CONFIG.rsvpEmail di js/main.js dengan email lo dulu.', '');
    return;
  }

  submitBtn.disabled = true;
  const oldText = submitBtn.textContent;
  submitBtn.textContent = 'MENGIRIM...';

  try {
    const res = await fetch(`https://formsubmit.co/ajax/${CONFIG.rsvpEmail}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        _subject: `RSVP Baru — ${nama} (${kehadiran})`,
        _template: 'table',
        _captcha: 'false',
        'Nama': nama,
        'Kehadiran': kehadiran,
        'Jumlah Tamu': jumlah,
        'Ucapan & Doa': pesan || '(tanpa pesan)',
      }),
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json().catch(() => ({}));
    if (data && String(data.success).toLowerCase() === 'true') {
      showToast('Terima kasih! Konfirmasi & ucapan lo udah terkirim.', 'ok');
      form.reset();
      if (window.guestNameValue) $('#nama').value = window.guestNameValue;
    } else {
      throw new Error(data && data.message ? data.message : 'unknown');
    }
  } catch (err) {
    showToast('Gagal mengirim. Cek koneksi atau pastikan email RSVP udah diaktivasi (lihat README).', '');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = oldText;
  }
});

/* ------------------------------------------------------------
   9. LIGHTBOX GALERI
------------------------------------------------------------ */
const lightbox = $('#lightbox');
$('#galleryRow').addEventListener('click', e => {
  const card = e.target.closest('.gcard');
  if (!card) return;
  const img = card.querySelector('img');
  $('#lightboxImg').src = img.src;
  $('#lightboxImg').alt = img.alt;
  $('#lightboxCap').textContent = card.querySelector('figcaption').textContent;
  lightbox.hidden = false;
  document.body.classList.add('locked');
});
lightbox.addEventListener('click', () => {
  lightbox.hidden = true;
  document.body.classList.remove('locked');
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !lightbox.hidden) {
    lightbox.hidden = true;
    document.body.classList.remove('locked');
  }
});
