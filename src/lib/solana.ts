/**
 * SOLOMANCER — Sumber Data Solana
 *
 * Semua sumber di sini gratis, tanpa API key, dan mengizinkan CORS —
 * syarat mutlak karena seluruh aplikasi jalan di browser tanpa server.
 * Kalau nanti butuh sumber yang memblokir CORS, itu satu-satunya alasan
 * sah untuk menambah VPS proxy.
 */

const DEXSCREENER = 'https://api.dexscreener.com/latest/dex'

export type TokenEvidence = {
  address: string
  name: string
  symbol: string
  priceUsd: number | null
  priceChange: { m5: number | null; h1: number | null; h24: number | null }
  liquidityUsd: number | null
  volume24hUsd: number | null
  fdvUsd: number | null
  marketCapUsd: number | null
  pairCreatedAt: number | null
  ageHours: number | null
  dexId: string | null
  pairUrl: string | null
  socials: string[]
  websites: string[]
  buys24h: number | null
  sells24h: number | null
  /** Ringkasan teks yang dikirim ke agent sebagai bukti. */
  brief: string
}

export class DataError extends Error {}

/** Ambil bukti token dari DexScreener. Memilih pair dengan likuiditas terbesar. */
export async function fetchTokenEvidence(address: string): Promise<TokenEvidence> {
  const clean = address.trim()
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(clean)) {
    throw new DataError('Alamat token tidak terlihat seperti alamat Solana yang valid.')
  }

  let res: Response
  try {
    res = await fetch(`${DEXSCREENER}/tokens/${clean}`)
  } catch {
    throw new DataError('Gagal menghubungi DexScreener. Cek koneksi.')
  }
  if (!res.ok) throw new DataError(`DexScreener error ${res.status}.`)

  const data = await res.json()
  const pairs: any[] = (data?.pairs ?? []).filter((p: any) => p?.chainId === 'solana')
  if (!pairs.length) {
    throw new DataError('Token tidak ditemukan di DexScreener, atau belum punya pool likuiditas.')
  }

  // Pair paling likuid = harga paling representatif.
  pairs.sort((a, b) => (b?.liquidity?.usd ?? 0) - (a?.liquidity?.usd ?? 0))
  const p = pairs[0]

  const created = p.pairCreatedAt ?? null
  const ageHours = created ? (Date.now() - created) / 36e5 : null
  const num = (v: unknown): number | null => {
    const n = typeof v === 'string' ? parseFloat(v) : (v as number)
    return Number.isFinite(n) ? n : null
  }

  const ev: TokenEvidence = {
    address: clean,
    name: p.baseToken?.name ?? 'Tidak diketahui',
    symbol: p.baseToken?.symbol ?? '???',
    priceUsd: num(p.priceUsd),
    priceChange: {
      m5: num(p.priceChange?.m5),
      h1: num(p.priceChange?.h1),
      h24: num(p.priceChange?.h24),
    },
    liquidityUsd: num(p.liquidity?.usd),
    volume24hUsd: num(p.volume?.h24),
    fdvUsd: num(p.fdv),
    marketCapUsd: num(p.marketCap),
    pairCreatedAt: created,
    ageHours,
    dexId: p.dexId ?? null,
    pairUrl: p.url ?? null,
    socials: (p.info?.socials ?? []).map((s: any) => `${s.type}: ${s.url}`),
    websites: (p.info?.websites ?? []).map((w: any) => w.url),
    buys24h: num(p.txns?.h24?.buys),
    sells24h: num(p.txns?.h24?.sells),
    brief: '',
  }

  ev.brief = buildBrief(ev, pairs.length)
  return ev
}

const money = (n: number | null) =>
  n == null ? 'tidak diketahui' : `$${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
const pct = (n: number | null) => (n == null ? 'tidak diketahui' : `${n > 0 ? '+' : ''}${n}%`)

/**
 * Susun bukti jadi teks yang dibaca agent.
 *
 * Sengaja apa adanya: sebutkan yang TIDAK diketahui secara eksplisit,
 * supaya agent tidak diam-diam menganggap data hilang itu aman.
 */
function buildBrief(e: TokenEvidence, pairCount: number): string {
  const ratio =
    e.volume24hUsd != null && e.liquidityUsd ? e.volume24hUsd / e.liquidityUsd : null
  const buySell =
    e.buys24h != null && e.sells24h ? (e.buys24h / Math.max(e.sells24h, 1)).toFixed(2) : 'tidak diketahui'

  return [
    `TOKEN: ${e.name} (${e.symbol})`,
    `Alamat: ${e.address}`,
    `Umur pool: ${e.ageHours == null ? 'tidak diketahui' : `${e.ageHours.toFixed(1)} jam`}`,
    `DEX: ${e.dexId ?? 'tidak diketahui'} — ${pairCount} pool terdeteksi`,
    ``,
    `Harga: ${e.priceUsd == null ? 'tidak diketahui' : `$${e.priceUsd}`}`,
    `Perubahan 5m/1j/24j: ${pct(e.priceChange.m5)} / ${pct(e.priceChange.h1)} / ${pct(e.priceChange.h24)}`,
    ``,
    `Likuiditas: ${money(e.liquidityUsd)}`,
    `Volume 24j: ${money(e.volume24hUsd)}`,
    `Rasio volume/likuiditas: ${ratio == null ? 'tidak diketahui' : ratio.toFixed(2)}`,
    `Market cap: ${money(e.marketCapUsd)}`,
    `FDV: ${money(e.fdvUsd)}`,
    ``,
    `Transaksi 24j: ${e.buys24h ?? '?'} beli / ${e.sells24h ?? '?'} jual (rasio ${buySell})`,
    ``,
    `Situs: ${e.websites.length ? e.websites.join(', ') : 'TIDAK ADA'}`,
    `Sosial: ${e.socials.length ? e.socials.join(', ') : 'TIDAK ADA'}`,
    ``,
    `CATATAN: data ini dari DexScreener saja. Status otoritas mint/freeze`,
    `dan penguncian likuiditas TIDAK tersedia di sini — perlakukan sebagai`,
    `tidak diketahui, jangan diasumsikan aman.`,
  ].join('\n')
}
