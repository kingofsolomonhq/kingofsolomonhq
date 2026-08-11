/* ═══════════════════════════════════════════════════════════════════
   KINGOFSOLOMON — KONFIGURASI RUNTIME

   ⭐ EDIT FILE INI LANGSUNG DI HOSTINGER — TANPA BUILD ULANG.
      Setelah menyimpan, refresh halaman (Ctrl/Cmd+Shift+R) dan
      perubahan langsung tampil.

   Cara isi:
     - CA        : tempel alamat kontrak $KINGS saat launch (dalam kutip).
                   Biarkan null sebelum launch → situs menampilkan "TBA".
     - SOCIAL    : URL lengkap tiap akun. Biarkan null → ikon disembunyikan.
     - AGENT_X   : akun X khusus untuk "KingOfSolomon agent" (terpisah).

   JANGAN hapus tanda kutip pada URL, dan JANGAN hapus baris ini.
   ═══════════════════════════════════════════════════════════════════ */
window.KOS_CONFIG = {
  // Contoh saat launch:  CA: "3xKq...pump",
  CA: null,

  SOCIAL: {
    x:        "https://x.com/kingofsolomonhq",
    telegram: "https://t.me/kingofsolomonhq",
    github:   "https://github.com/kingofsolomonhq",
    discord:  null,   // "https://discord.gg/xxxxxx"
  },

  AGENT_X: null,      // "https://x.com/kingofsolomon_agent"
};
