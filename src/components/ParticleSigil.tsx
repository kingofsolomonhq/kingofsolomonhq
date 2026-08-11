import { useEffect, useRef } from 'react'
import { generateSigil } from '../lib/sigil'

/**
 * SOLOMANCER — Sigil Partikel
 *
 * Hero utama. Sigil tidak digambar sebagai garis tipis, tapi tersusun dari
 * ribuan titik cahaya yang melayang pelan — mengikuti bahasa visual
 * referensi (objek bercahaya berbasis partikel di atas hitam pekat),
 * tapi bentuknya tetap sigil kita sendiri.
 *
 * Canvas 2D, tanpa dependensi 3D. Partikel digambar dari satu sprite
 * gradien yang dirender sekali di awal — jauh lebih murah daripada
 * shadowBlur per partikel, sanggup ribuan titik di 60fps.
 */

type Props = {
  seed: string
  /** Sisi kanvas dalam piksel CSS. */
  size?: number
  /** Jumlah partikel. Turunkan kalau target perangkatnya lemah. */
  count?: number
  className?: string
}

export function ParticleSigil({ seed, size = 520, count = 4200, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0 })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = size * dpr
    canvas.height = size * dpr
    ctx.scale(dpr, dpr)

    // ── Ambil titik-titik dari geometri sigil ────────────────────────
    // Path disampel lewat elemen SVG tersembunyi supaya kurva Q dan
    // busur A ikut terhitung dengan benar, bukan cuma garis lurus.
    const sig = generateSigil(seed, 100)
    const svgNS = 'http://www.w3.org/2000/svg'
    const svg = document.createElementNS(svgNS, 'svg')
    svg.setAttribute('width', '0')
    svg.setAttribute('height', '0')
    svg.style.position = 'absolute'
    svg.style.opacity = '0'
    document.body.appendChild(svg)

    const samplePath = (d: string, n: number): { x: number; y: number }[] => {
      const el = document.createElementNS(svgNS, 'path')
      el.setAttribute('d', d)
      svg.appendChild(el)
      const len = el.getTotalLength()
      const out: { x: number; y: number }[] = []
      for (let i = 0; i < n; i++) {
        const p = el.getPointAtLength((i / n) * len)
        out.push({ x: p.x, y: p.y })
      }
      svg.removeChild(el)
      return out
    }

    const seeds: { x: number; y: number; w: number }[] = []

    // Garis tanda-tangan: paling terang, dapat porsi partikel terbesar.
    for (const p of samplePath(sig.path, Math.floor(count * 0.46))) seeds.push({ ...p, w: 1 })

    // Cincin pembatas.
    const ringShare = Math.floor(count * 0.34 / Math.max(sig.rings.length, 1))
    for (const r of sig.rings) {
      const d = `M ${50 - r.r} 50 A ${r.r} ${r.r} 0 1 1 ${50 + r.r} 50 A ${r.r} ${r.r} 0 1 1 ${50 - r.r} 50`
      for (const p of samplePath(d, ringShare)) seeds.push({ ...p, w: 0.55 })
    }

    // Busur sekunder.
    for (const arc of sig.arcs) {
      for (const p of samplePath(arc, Math.floor(count * 0.06))) seeds.push({ ...p, w: 0.45 })
    }

    // Simpul: gumpalan padat kecil di tiap titik.
    for (const n of sig.nodes) {
      const dense = n.used ? 34 : 12
      for (let i = 0; i < dense; i++) seeds.push({ x: n.x, y: n.y, w: n.used ? 1.15 : 0.5 })
    }

    document.body.removeChild(svg)

    // ── Bangun partikel ──────────────────────────────────────────────
    const scale = size / 100
    const particles = seeds.map((s) => {
      const spread = (Math.random() - 0.5) * (2.2 + Math.random() * 3.6)
      const ang = Math.random() * Math.PI * 2
      return {
        hx: s.x * scale + Math.cos(ang) * spread, // rumah (posisi diam)
        hy: s.y * scale + Math.sin(ang) * spread,
        x: 0,
        y: 0,
        r: (0.35 + Math.random() * 1.05) * (s.w > 1 ? 1.35 : 1),
        a: (0.2 + Math.random() * 0.8) * s.w,
        // Fase & laju sendiri-sendiri supaya tidak berdenyut serempak.
        ph: Math.random() * Math.PI * 2,
        sp: 0.16 + Math.random() * 0.5,
        amp: 0.7 + Math.random() * 2.4,
        depth: 0.35 + Math.random() * 0.65, // untuk parallax kursor
      }
    })
    // Sebar posisi awal di luar layar supaya ada animasi "berkumpul".
    for (const p of particles) {
      const a = Math.random() * Math.PI * 2
      const d = size * (0.55 + Math.random() * 0.7)
      p.x = size / 2 + Math.cos(a) * d
      p.y = size / 2 + Math.sin(a) * d
    }

    // ── Sprite partikel (dirender sekali) ────────────────────────────
    const SPR = 16
    const sprite = document.createElement('canvas')
    sprite.width = sprite.height = SPR
    const sctx = sprite.getContext('2d')!
    const grad = sctx.createRadialGradient(SPR / 2, SPR / 2, 0, SPR / 2, SPR / 2, SPR / 2)
    grad.addColorStop(0, 'rgba(255,233,163,1)')
    grad.addColorStop(0.35, 'rgba(232,206,110,0.75)')
    grad.addColorStop(1, 'rgba(201,162,39,0)')
    sctx.fillStyle = grad
    sctx.fillRect(0, 0, SPR, SPR)

    // ── Loop animasi ─────────────────────────────────────────────────
    let raf = 0
    let t = 0
    let assemble = 0 // 0 -> 1, progres berkumpul

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointer.current.tx = ((e.clientX - rect.left) / rect.width - 0.5) * 2
      pointer.current.ty = ((e.clientY - rect.top) / rect.height - 0.5) * 2
    }
    window.addEventListener('pointermove', onMove, { passive: true })

    const draw = () => {
      t += 0.016
      assemble = Math.min(1, assemble + 0.012)
      // easeOutExpo — cepat di awal, mendarat halus
      const e = assemble >= 1 ? 1 : 1 - Math.pow(2, -9 * assemble)

      const pt = pointer.current
      pt.x += (pt.tx - pt.x) * 0.045
      pt.y += (pt.ty - pt.y) * 0.045

      ctx.clearRect(0, 0, size, size)
      ctx.globalCompositeOperation = 'lighter'

      for (const p of particles) {
        const wob = reduce ? 0 : Math.sin(t * p.sp + p.ph) * p.amp
        const tx = p.hx + wob + pt.x * 13 * p.depth
        const ty = p.hy + wob * 0.7 + pt.y * 13 * p.depth

        p.x += (tx - p.x) * (0.02 + 0.10 * e)
        p.y += (ty - p.y) * (0.02 + 0.10 * e)

        const twinkle = reduce ? 1 : 0.72 + 0.28 * Math.sin(t * 1.7 + p.ph * 2.3)
        const rr = p.r * (2.6 + twinkle)
        ctx.globalAlpha = Math.min(1, p.a * e * twinkle)
        ctx.drawImage(sprite, p.x - rr, p.y - rr, rr * 2, rr * 2)
      }

      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
    }
  }, [seed, size, count])

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ width: size, height: size, display: 'block' }}
      aria-hidden
    />
  )
}
