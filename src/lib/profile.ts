/**
 * KINGOFSOLOMON — Profil pengguna & saldo $KINGS (pra-launch)
 *
 * MODEL EKONOMI (pra-launch):
 *   1. User connect wallet Solana.
 *   2. User buat profil (terikat ke alamat wallet-nya).
 *   3. User memakai AI agent untuk menyelesaikan Court Bounties.
 *   4. Task selesai → klaim reward → saldo $KINGS di profil bertambah.
 *   5. $KINGS pra-launch BELUM bisa diperjualbelikan — ini poin dalam-app
 *      untuk bertransaksi & membuka fitur di sini.
 *   6. Saat token launch, saldo ini menjadi dasar alokasi $KINGS on-chain;
 *      setelahnya hanya holder $KINGS yang bisa memakai / memperdagangkan.
 *
 * KEJUJURAN ARSITEKTUR:
 *   Situs ini tanpa server, jadi saldo disimpan di localStorage browser,
 *   per alamat wallet. Ini catatan PROVISIONAL yang difinalisasi lewat
 *   snapshot terverifikasi saat launch — bukan saldo on-chain. Itu
 *   dinyatakan terang-terangan di UI & Docs; kita tidak berpura-pura.
 */

export type Profile = {
  address: string
  handle: string
  /** Seed untuk sigil avatar (boleh = address). */
  avatarSeed: string
  joinedAt: number
  /** Saldo poin $KINGS pra-launch. */
  kings: number
  /** Task id yang rewardnya sudah diklaim (biar tak dobel). */
  claimed: string[]
}

const key = (addr: string) => `kingofsolomon.profile.${addr}`

export function loadProfile(addr: string | null): Profile | null {
  if (!addr) return null
  try {
    const raw = localStorage.getItem(key(addr))
    return raw ? (JSON.parse(raw) as Profile) : null
  } catch {
    return null
  }
}

function save(p: Profile): Profile {
  localStorage.setItem(key(p.address), JSON.stringify(p))
  return p
}

export function createProfile(addr: string, handle: string): Profile {
  return save({
    address: addr,
    handle: handle.trim() || `king_${addr.slice(0, 4)}`,
    avatarSeed: addr,
    joinedAt: Date.now(),
    kings: 0,
    claimed: [],
  })
}

/** Klaim reward sebuah task ke profil. Idempoten — hanya sekali per task. */
export function claimReward(addr: string, taskId: string, reward: number): Profile | null {
  const p = loadProfile(addr)
  if (!p) return null
  if (p.claimed.includes(taskId)) return p
  return save({ ...p, kings: p.kings + reward, claimed: [...p.claimed, taskId] })
}

export function hasClaimed(addr: string | null, taskId: string): boolean {
  const p = loadProfile(addr)
  return Boolean(p?.claimed.includes(taskId))
}

export const shortAddr = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`
