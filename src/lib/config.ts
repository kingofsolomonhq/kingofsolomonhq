/**
 * KINGOFSOLOMON — KONFIGURASI
 *
 * ⭐ Nilai yang sering diganti (CA, social) TIDAK di sini lagi — mereka
 *    dibaca saat runtime dari `public/kos-config.js`, supaya kamu bisa
 *    mengeditnya LANGSUNG di Hostinger tanpa build ulang.
 *
 *    Yang di file ini (TICKER, tanggal launch, model gratis) jarang
 *    berubah dan boleh tetap di-bundle.
 */

// ── Bacaan runtime dari public/kos-config.js ──────────────────────────
type RuntimeConfig = {
  CA?: string | null
  SOCIAL?: { x?: string | null; telegram?: string | null; github?: string | null; discord?: string | null }
  AGENT_X?: string | null
}
const RT: RuntimeConfig =
  (typeof window !== 'undefined' && (window as unknown as { KOS_CONFIG?: RuntimeConfig }).KOS_CONFIG) || {}

// ── Tetap (jarang berubah) ────────────────────────────────────────────
export const TICKER = '$KINGS'

/** Rabu 12 Agustus 2026, 16:00 UTC */
export const LAUNCH_UTC = Date.UTC(2026, 7, 12, 16, 0, 0)

// ── Runtime-editable (dari kos-config.js) ─────────────────────────────
/** Alamat kontrak. null = belum launch → tampil "TBA". */
export const CA: string | null = RT.CA ?? null

/** Social resmi proyek. null = tombol disembunyikan (tak ada link mati). */
export const SOCIAL = {
  x: RT.SOCIAL?.x ?? null,
  telegram: RT.SOCIAL?.telegram ?? null,
  github: RT.SOCIAL?.github ?? null,
  discord: RT.SOCIAL?.discord ?? null,
}

/** Akun sosial khusus agent (mis. @kingofsolomon_agent), terpisah. */
export const AGENT_X: string | null = RT.AGENT_X ?? null

// Alias lama supaya komponen lama tetap jalan.
export const X_URL = SOCIAL.x
export const TG_URL = SOCIAL.telegram
