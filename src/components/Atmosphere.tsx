import { useEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'motion/react'

/**
 * SOLOMANCER — Atmosphere
 *
 * Latar "hidup" yang dipakai landing + dashboard sekaligus:
 *   1. Starfield canvas — ratusan bintang kelap-kelip pelan
 *   2. Orb gradasi besar yang hanyut perlahan (violet / magenta / biru)
 *   3. Streak aurora diagonal yang bernafas
 *
 * Semuanya fixed di belakang konten; halaman di atasnya memakai latar
 * transparan + gradasi vertikal panjang (diset di tokens.css) sehingga
 * warna terasa berubah sepanjang scroll seperti referensi.
 */
export function Atmosphere() {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let w = 0, h = 0, raf = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    type Star = { x: number; y: number; r: number; ph: number; sp: number; hue: number }
    let stars: Star[] = []

    const seed = () => {
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.min(220, Math.floor((w * h) / 9000))
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.4 + Math.random() * 1.3,
        ph: Math.random() * Math.PI * 2,
        sp: 0.3 + Math.random() * 1.1,
        // sebagian kecil bintang berwarna violet/biru, sisanya putih
        hue: Math.random() < 0.25 ? 250 + Math.random() * 40 : 0,
      }))
    }
    seed()
    window.addEventListener('resize', seed)

    let t = 0
    const draw = () => {
      t += 0.016
      ctx.clearRect(0, 0, w, h)
      for (const s of stars) {
        const tw = reduce ? 0.7 : 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph))
        ctx.globalAlpha = tw * 0.9
        ctx.fillStyle = s.hue ? `hsl(${s.hue} 90% 78%)` : '#fff'
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      if (!reduce) raf = requestAnimationFrame(draw)
    }
    draw()

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', seed)
    }
  }, [reduce])

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Bintang */}
      <canvas ref={ref} className="absolute inset-0 opacity-70" />

      {/* Orb gradasi yang hanyut */}
      <Orb
        className="left-[-15%] top-[-18%] h-[65vh] w-[65vh]"
        from="var(--color-iris)" pct={34}
        drift={{ x: [0, 60, 0], y: [0, 40, 0] }} dur={26}
      />
      <Orb
        className="right-[-12%] top-[22%] h-[55vh] w-[55vh]"
        from="var(--color-fuchsia-mid)" pct={26}
        drift={{ x: [0, -50, 0], y: [0, 60, 0] }} dur={32}
      />
      <Orb
        className="bottom-[-20%] left-[18%] h-[70vh] w-[70vh]"
        from="#2563eb" pct={22}
        drift={{ x: [0, 70, 0], y: [0, -45, 0] }} dur={38}
      />

      {/* Streak aurora diagonal yang bernafas */}
      <motion.div
        className="absolute left-[-30%] top-[6%] h-[30rem] w-[160%] rotate-[-14deg]"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, color-mix(in oklab, var(--color-iris) 16%, transparent) 28%, color-mix(in oklab, var(--color-fuchsia-bright) 13%, transparent) 52%, color-mix(in oklab, #3b82f6 12%, transparent) 74%, transparent 100%)',
          filter: 'blur(70px)',
        }}
        animate={{ opacity: [0.5, 0.95, 0.5], x: [0, 60, 0] }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
      />
    </div>
  )
}

function Orb({ className, from, pct, drift, dur }: {
  className: string
  from: string
  pct: number
  drift: { x: number[]; y: number[] }
  dur: number
}) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={`absolute rounded-full ${className}`}
      style={{
        background: `radial-gradient(circle, color-mix(in oklab, ${from} ${pct}%, transparent) 0%, transparent 68%)`,
        filter: 'blur(60px)',
      }}
      animate={reduce ? {} : { x: drift.x, y: drift.y, scale: [1, 1.12, 1] }}
      transition={{ duration: dur, repeat: Infinity, ease: 'easeInOut' }}
    />
  )
}

/**
 * Orb dekoratif kecil yang melayang di dalam section — detail "hidup"
 * seperti bola-bola kecil di referensi UINFT.
 */
export function Bauble({ className = '', size = 14, d = 0 }: {
  className?: string; size?: number; d?: number
}) {
  const reduce = useReducedMotion()
  return (
    <motion.span
      aria-hidden
      className={`pointer-events-none absolute rounded-full ${className}`}
      style={{
        width: size,
        height: size,
        background:
          'linear-gradient(135deg, var(--color-iris-bright) 0%, var(--color-fuchsia-mid) 100%)',
        boxShadow: '0 0 18px color-mix(in oklab, var(--color-iris) 60%, transparent)',
      }}
      animate={reduce ? {} : { y: [0, -14, 0], opacity: [0.55, 1, 0.55] }}
      transition={{ duration: 6.5, delay: d, repeat: Infinity, ease: 'easeInOut' }}
    />
  )
}
