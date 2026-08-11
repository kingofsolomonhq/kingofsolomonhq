import { useMemo } from 'react'
import { motion } from 'motion/react'
import type { Variants } from 'motion/react'
import { generateSigil } from '../lib/sigil'
import { EASE_RITUAL } from '../lib/motion'

export type SigilState = 'dormant' | 'summoned' | 'working' | 'settled' | 'rejected'

const STATE_COLOR: Record<SigilState, string> = {
  dormant: 'var(--color-faint)',
  summoned: 'var(--color-iris)',
  working: 'var(--color-iris-bright)',
  settled: 'var(--color-verdict-pass)',
  rejected: 'var(--color-verdict-fail)',
}

type Props = {
  seed: string
  size?: number
  state?: SigilState
  /** Detik penundaan sebelum sigil mulai menggambar dirinya. */
  delay?: number
  className?: string
}

/**
 * Sigil beranimasi. Menggambar dirinya sendiri saat muncul (cincin dulu,
 * lalu garis tanda-tangan, lalu glif terminal), dan berdenyut pelan
 * selama agent-nya bekerja.
 *
 * Semua bentuk memakai pathLength={1} sehingga strokeDashoffset bisa
 * dianimasikan 1 -> 0 tanpa perlu mengukur panjang path sungguhan.
 */
export function Sigil({ seed, size = 100, state = 'summoned', delay = 0, className }: Props) {
  const s = useMemo(() => generateSigil(seed, 100), [seed])
  const color = STATE_COLOR[state]
  const active = state === 'working'

  const draw: Variants = {
    hidden: { pathLength: 0, opacity: 0 },
    show: (i: number) => ({
      pathLength: 1,
      opacity: 1,
      transition: {
        pathLength: { duration: 1.1, delay: delay + i * 0.12, ease: EASE_RITUAL },
        opacity: { duration: 0.3, delay: delay + i * 0.12 },
      },
    }),
  }

  return (
    // Wrapper luar HANYA mengurus rotasi. Dipisah dari SVG supaya prop
    // `animate` varian di dalam tidak tertimpa (kalau digabung, sigil
    // tidak pernah menggambar dirinya saat state = working).
    <motion.div
      className={className}
      style={{ width: size, height: size, lineHeight: 0 }}
      animate={active ? { rotate: 360 } : { rotate: 0 }}
      transition={
        active
          ? { rotate: { duration: 48, repeat: Infinity, ease: 'linear' } }
          : { duration: 0.6 }
      }
    >
    <motion.svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      initial="hidden"
      animate="show"
      style={{ overflow: 'visible' }}
    >
      <g
        fill="none"
        stroke={color}
        strokeWidth={1.1}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        style={{
          transition: 'stroke var(--dur-base) var(--ease-ritual)',
          filter: active ? 'drop-shadow(0 0 6px var(--color-iris-glow))' : 'none',
        }}
      >
        {/* Cincin pembatas */}
        {s.rings.map((r, i) => (
          <motion.circle
            key={`r${i}`}
            cx={50}
            cy={50}
            r={r.r}
            pathLength={1}
            strokeDasharray={r.dash}
            opacity={r.opacity}
            variants={draw}
            custom={i}
          />
        ))}

        {/* Garis tanda-tangan utama */}
        <motion.path d={s.path} pathLength={1} variants={draw} custom={s.rings.length} />

        {/* Busur sekunder */}
        {s.arcs.map((d, i) => (
          <motion.path
            key={`a${i}`}
            d={d}
            pathLength={1}
            opacity={0.4}
            variants={draw}
            custom={s.rings.length + 1 + i}
          />
        ))}

        {/* Glif terminal */}
        {s.terminals.map((t, i) => {
          const c = s.rings.length + 1 + s.arcs.length + i
          if (t.kind === 'circle')
            return (
              <motion.circle
                key={`t${i}`}
                cx={t.x}
                cy={t.y}
                r={t.r}
                pathLength={1}
                variants={draw}
                custom={c}
              />
            )
          if (t.kind === 'bar')
            return (
              <motion.line
                key={`t${i}`}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                pathLength={1}
                variants={draw}
                custom={c}
              />
            )
          return <motion.path key={`t${i}`} d={t.d} pathLength={1} variants={draw} custom={c} />
        })}

        {/* Titik simpul yang tidak dilalui — detail halus */}
        {s.nodes
          .filter((n) => !n.used)
          .map((n, i) => (
            <motion.circle
              key={`n${i}`}
              cx={n.x}
              cy={n.y}
              r={0.9}
              fill={color}
              stroke="none"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.45 }}
              transition={{ delay: delay + 1.4 + i * 0.05, duration: 0.4 }}
            />
          ))}
      </g>
    </motion.svg>
    </motion.div>
  )
}
