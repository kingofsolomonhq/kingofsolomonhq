/**
 * SOLOMANCER — Generator Sigil Prosedural
 *
 * Tiap agent punya sigil unik yang dihitung dari namanya (deterministik:
 * nama sama -> sigil sama, selamanya). Bentuknya mengikuti struktur sigil
 * goetik klasik: lingkaran pembatas, garis tanda-tangan bersudut yang
 * menghubungkan titik-titik, lalu glif terminal di kedua ujungnya.
 *
 * Ini menggantikan kebutuhan bikin ikon manual — 20 agent = 20 sigil,
 * nol file gambar, dan tiap sigil bisa dianimasikan menggambar dirinya
 * sendiri (semua bentuk pakai pathLength=1, jadi strokeDashoffset 1 -> 0).
 */

// ── PRNG deterministik (xmur3 seed + mulberry32) ──────────────────────
function xmur3(str: string): () => number {
  let h = 1779033703 ^ str.length
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return h >>> 0
  }
}

function mulberry32(a: number): () => number {
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ── Tipe ──────────────────────────────────────────────────────────────
export type SigilRing = { r: number; dash?: string; opacity: number }
export type SigilNode = { x: number; y: number; used: boolean }
export type SigilTerminal =
  | { kind: 'circle'; x: number; y: number; r: number }
  | { kind: 'bar'; x1: number; y1: number; x2: number; y2: number }
  | { kind: 'trident'; d: string }

export type Sigil = {
  seed: string
  size: number
  rings: SigilRing[]
  nodes: SigilNode[]
  /** Garis tanda-tangan utama — bagian yang dianimasikan paling lama. */
  path: string
  /** Busur sekunder, digambar setelah garis utama. */
  arcs: string[]
  terminals: SigilTerminal[]
}

const TAU = Math.PI * 2

/**
 * Bangun sigil dari sebuah seed (biasanya nama agent, mis. "SCOUT").
 * @param seed  string apa pun — nama agent, alamat wallet, ticker
 * @param size  ukuran viewBox persegi (default 100)
 */
export function generateSigil(seed: string, size = 100): Sigil {
  const rand = mulberry32(xmur3(seed)())
  const c = size / 2
  const R = size * 0.36 // radius lingkar titik

  // ── Cincin pembatas ────────────────────────────────────────────────
  const rings: SigilRing[] = [{ r: size * 0.46, opacity: 0.55 }]
  if (rand() > 0.45) rings.push({ r: size * 0.43, opacity: 0.3 })
  if (rand() > 0.6) {
    rings.push({ r: size * 0.5, dash: '1 3', opacity: 0.45 })
  }

  // ── Titik simpul di lingkaran ─────────────────────────────────────
  const nodeCount = 7 + Math.floor(rand() * 6) // 7..12
  const rot = rand() * TAU
  const pts = Array.from({ length: nodeCount }, (_, i) => {
    const a = rot + (i / nodeCount) * TAU
    return { x: c + Math.cos(a) * R, y: c + Math.sin(a) * R }
  })

  // ── Garis tanda-tangan: kunjungi sebagian titik, tanpa mengulang ──
  const visitCount = Math.min(nodeCount, 5 + Math.floor(rand() * 5)) // 5..9
  const order: number[] = []
  const pool = pts.map((_, i) => i)
  // Fisher-Yates pakai PRNG kita sendiri supaya tetap deterministik
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  for (let i = 0; i < visitCount; i++) order.push(pool[i])

  let d = `M ${pts[order[0]].x.toFixed(2)} ${pts[order[0]].y.toFixed(2)}`
  for (let i = 1; i < order.length; i++) {
    const p = pts[order[i]]
    // Sesekali lengkungkan ruas lewat pusat, biar tidak kaku semua
    if (rand() > 0.72) {
      const prev = pts[order[i - 1]]
      const mx = (prev.x + p.x) / 2 + (c - (prev.x + p.x) / 2) * 0.55
      const my = (prev.y + p.y) / 2 + (c - (prev.y + p.y) / 2) * 0.55
      d += ` Q ${mx.toFixed(2)} ${my.toFixed(2)} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`
    } else {
      d += ` L ${p.x.toFixed(2)} ${p.y.toFixed(2)}`
    }
  }

  // ── Busur sekunder antar titik yang tidak dilalui ─────────────────
  const arcs: string[] = []
  const arcCount = Math.floor(rand() * 3) // 0..2
  for (let i = 0; i < arcCount; i++) {
    const a = pts[Math.floor(rand() * pts.length)]
    const b = pts[Math.floor(rand() * pts.length)]
    if (a === b) continue
    const sweep = rand() > 0.5 ? 1 : 0
    arcs.push(
      `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${(R * 0.9).toFixed(2)} ${(R * 0.9).toFixed(2)} 0 0 ${sweep} ${b.x.toFixed(2)} ${b.y.toFixed(2)}`,
    )
  }

  // ── Glif terminal di kedua ujung garis tanda-tangan ───────────────
  const head = pts[order[0]]
  const tail = pts[order[order.length - 1]]
  const terminals: SigilTerminal[] = []

  // Pangkal: lingkaran kecil (penanda "mulai" pada sigil tradisional)
  terminals.push({ kind: 'circle', x: head.x, y: head.y, r: size * 0.035 })

  // Ujung: palang tegak lurus, atau trisula
  const ang = Math.atan2(tail.y - c, tail.x - c)
  const barLen = size * 0.06
  if (rand() > 0.4) {
    terminals.push({
      kind: 'bar',
      x1: tail.x - Math.sin(ang) * barLen,
      y1: tail.y + Math.cos(ang) * barLen,
      x2: tail.x + Math.sin(ang) * barLen,
      y2: tail.y - Math.cos(ang) * barLen,
    })
  } else {
    const tipX = tail.x + Math.cos(ang) * barLen
    const tipY = tail.y + Math.sin(ang) * barLen
    terminals.push({
      kind: 'trident',
      d:
        `M ${tail.x.toFixed(2)} ${tail.y.toFixed(2)} L ${tipX.toFixed(2)} ${tipY.toFixed(2)} ` +
        `M ${(tail.x - Math.sin(ang) * barLen).toFixed(2)} ${(tail.y + Math.cos(ang) * barLen).toFixed(2)} ` +
        `L ${(tipX - Math.sin(ang) * barLen).toFixed(2)} ${(tipY + Math.cos(ang) * barLen).toFixed(2)} ` +
        `M ${(tail.x + Math.sin(ang) * barLen).toFixed(2)} ${(tail.y - Math.cos(ang) * barLen).toFixed(2)} ` +
        `L ${(tipX + Math.sin(ang) * barLen).toFixed(2)} ${(tipY - Math.cos(ang) * barLen).toFixed(2)}`,
    })
  }

  const usedSet = new Set(order)
  return {
    seed,
    size,
    rings,
    nodes: pts.map((p, i) => ({ ...p, used: usedSet.has(i) })),
    path: d,
    arcs,
    terminals,
  }
}
