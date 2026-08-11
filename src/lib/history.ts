/**
 * SOLOMANCER — Riwayat misi (localStorage)
 *
 * Sumber data untuk baris statistik dan "Recent rulings" di dashboard.
 * Semua angka di UI dihitung dari sini — tidak ada statistik palsu.
 */

export type HistoryEntry = {
  ts: number
  symbol: string
  address: string
  verdict: 'buy' | 'watch' | 'avoid'
  confidence: number
  /** Detik dari tombol Summon sampai putusan keluar. */
  seconds: number
}

const KEY = 'solomancer.history'
const MAX = 60

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as HistoryEntry[]) : []
  } catch {
    return []
  }
}

export function appendHistory(e: HistoryEntry): HistoryEntry[] {
  const all = [e, ...loadHistory()].slice(0, MAX)
  localStorage.setItem(KEY, JSON.stringify(all))
  return all
}

export type HistoryStats = {
  judged: number
  avoidRate: number | null
  avgSeconds: number | null
}

export function computeStats(h: HistoryEntry[]): HistoryStats {
  if (!h.length) return { judged: 0, avoidRate: null, avgSeconds: null }
  const avoid = h.filter((e) => e.verdict !== 'buy').length
  return {
    judged: h.length,
    avoidRate: Math.round((avoid / h.length) * 100),
    avgSeconds: Math.round(h.reduce((a, e) => a + e.seconds, 0) / h.length),
  }
}
