/**
 * ============================================================
 * MIDNIGHT CAPSULE — FILE KONFIGURASI UTAMA
 * ============================================================
 * Edit file ini untuk menyesuaikan teks, foto, musik, dan
 * detail undangan / ucapan sesuai acara kamu!
 * (Tidak perlu ubah file JS lain.)
 */
window.MidnightConfig = {
  // Teks kecil di atas judul utama pada layar pembuka
  eyebrow: "FOR ABIGAIL",

  // Judul utama di layar pembuka (di desktop 1 baris, di HP otomatis wrap)
  heroTitle: "HAPPY NEW YEAR",

  // Teks neon emas di atas gedung paling kanan (maks ~4 karakter agar rapi)
  rooftopNeonText: "N·Y",

  // Waktu awal pada menara jam (sebelum countdown menuju 12:00)
  startTime: { hour: 11, minute: 55 },

  // Durasi hitung mundur dramatis sebelum tengah malam (10..1 -> 12:00)
  countdownSeconds: 10,

  // Teks besar yang meledak jadi kembang api di langit saat 12:00
  finaleTitle: "HAPPY NEW YEAR",

  // Angka tahun / sub-teks kembang api berkilau di bawah finaleTitle
  finaleYear: "2027",

  // PRIORITAS 1: Soundtrack resmi via YouTube IFrame Player API (bisa isi ID 11 karakter atau full URL YouTube).
  // Default: "Iris - Goo Goo Dolls | Clyde Pianist (Senti Piano Cover)" (t8RuSs57tko).
  // Kosongkan ("") jika ingin langsung pakai file MP3 lokal (musicUrl).
  youtubeMusicId: "t8RuSs57tko",

  // PRIORITAS 2 (fallback otomatis jika offline / YouTube diblokir):
  // Soundtrack piano klasik Public Domain (Erik Satie - Gymnopédie No. 1) yang sudah di-master hangat.
  // Ganti dengan path MP3 lain milikmu, atau kosongkan ("") untuk pakai musik sintetis bawaan.
  musicUrl: "assets/audio/midnight-theme.mp3",

  // 3 Kenangan / foto yang muncul dari 3 roket di pagar atap.
  // Kamu bebas ganti foto di folder assets/photos/ (.jpg/.png/.svg) dan edit caption.
  memories: [
    {
      id: 1,
      rocketColor: "pink",
      photo: "assets/photos/photo-1.webp",
      caption: "Remember this? The first time we met — and somehow, the first time I fell for you.",
      ariaLabel: "Launch photo 1 of 3"
    },
    {
      id: 2,
      rocketColor: "cyan",
      photo: "assets/photos/photo-2.webp",
      caption: "Right after Christmas service. A simple dinner together, yet somehow the warmest part of the night.",
      ariaLabel: "Launch photo 2 of 3"
    },
    {
      id: 3,
      rocketColor: "gold",
      photo: "assets/photos/photo-3.webp",
      caption: "That night at the cafe — the prettiest version of you I'd ever seen. Even after the little crash chasing you down, still worth every second.",
      ariaLabel: "Launch photo 3 of 3"
    }
  ],

  // Isi surat / kartu undangan terakhir yang terbuka dari tombol "READ YOUR LETTER"
  letter: {
    heading: "HAPPY NEW YEAR",
    paragraphs: [
      "Another year, and somehow you are still the best part of every single one.",
      "I do not have resolutions. I have one plan, and it is more of this: the ordinary days, the long way home, you.",
      "Stay up with me. It is nearly midnight."
    ],
    signature: "Always, me"
  },

  // Label tombol & petunjuk UI
  ui: {
    pageTitle: "Midnight — For Abigail",
    recommended: "RECOMMENDED",
    fullscreenHeading: "OPEN IT FULL SCREEN",
    fullscreenBody:
      "This one is meant to fill the screen. You can leave full screen at any time.",
    fullscreenBtn: "FULL SCREEN",
    notNow: "Not now",
    tapToStart: "TAP TO START",
    tapTheSky: "TAP THE SKY",
    tapGlowingRocket: "TAP A GLOWING ROCKET",
    rocketsLeftPlural: "{n} ROCKETS LEFT",
    rocketsLeftSingular: "1 ROCKET LEFT",
    startCountdown: "START COUNTDOWN",
    readYourLetter: "READ YOUR LETTER",
    continueBtn: "CONTINUE",
    backToSky: "BACK TO THE SKY"
  }
};
