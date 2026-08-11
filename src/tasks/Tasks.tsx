import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import { Atmosphere } from '../components/Atmosphere'
import { SiteNav, SiteFootMini } from '../components/SiteNav'
import { EASE_RITUAL } from '../lib/motion'
import { TICKER, X_URL } from '../lib/config'
import { TASKS, TASK_TAGS, TAG_TINT } from '../lib/tasks'

/**
 * COURT BOUNTIES — daftar tugas yang diselesaikan MEMAKAI aplikasi
 * KINGOFSOLOMON, dihargai dengan $KINGS.
 *
 * Aturan kejujuran: hadiah dibayar dari alokasi komunitas SETELAH token
 * launch, dan diverifikasi manual lewat X. Tidak ada klaim otomatis —
 * situs ini tidak punya server. Itu ditulis terang-terangan di halaman.
 */

export function Tasks() {
  return (
    <main className="relative min-h-screen overflow-x-clip text-parchment">
      <Atmosphere />
      <div className="relative z-10">
        <SiteNav active="tasks" />

        {/* Kepala halaman */}
        <section className="mx-auto max-w-6xl px-5 pb-6 pt-12">
          <Fade>
            <div className="flex flex-wrap items-center gap-6">
              <img src="./logo.png" alt="" className="h-20 w-20 rounded-2xl border border-white/15 object-cover" />
              <div>
                <h1 className="text-3xl font-bold tracking-[-0.02em] md:text-4xl">Court Bounties</h1>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
                  The king pays {TICKER} for work done with his council. Every task below must be
                  completed <span className="font-semibold text-parchment">using the KINGOFSOLOMON app</span> —
                  your rulings are your proof.
                </p>
              </div>
            </div>
          </Fade>

          {/* Aturan main — jujur soal kapan & bagaimana dibayar */}
          <Fade delay={0.08}>
            <div className="panel mt-8 grid gap-5 p-6 md:grid-cols-3 md:p-7">
              {[
                ['01 — Do it in the app', 'Complete the task inside the app. Screenshots of the council and its ruling are your receipt.'],
                ['02 — Post the proof', `Post it on X with the ticker ${TICKER}${X_URL ? '' : ' (official account announced at launch)'} so the court can find it.`],
                ['03 — Earn $KINGS to your profile', 'Meet a bounty’s criteria in the app, then claim its reward to your wallet-linked profile. Pre-launch these are in-app points; at launch they become your $KINGS allocation.'],
              ].map(([t, d]) => (
                <div key={t}>
                  <p className="text-sm font-semibold text-iris-bright">{t}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted">{d}</p>
                </div>
              ))}
            </div>
          </Fade>
        </section>

        {/* Daftar tugas per kategori */}
        {TASK_TAGS.map((tag) => (
          <section key={tag} className="mx-auto max-w-6xl px-5 py-8">
            <Fade>
              <h2 className="text-lg font-bold tracking-[0.08em]">{tag.toUpperCase()}</h2>
            </Fade>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {TASKS.filter((t) => t.tag === tag).map((task, i) => (
                <Fade key={task.t} delay={i * 0.05}>
                  <div className="card flex h-full flex-col p-5">
                    <div className="flex items-start justify-between gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-iris/15 text-iris-bright">
                        <task.icon size={17} strokeWidth={1.7} />
                      </span>
                      <span className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold ${TAG_TINT[task.tag]}`}>
                        {task.tag}
                      </span>
                    </div>
                    <h3 className="mt-4 text-sm font-semibold">{task.t}</h3>
                    <p className="mt-1.5 flex-1 text-xs leading-relaxed text-muted">{task.d}</p>
                    <div className="mt-4 flex items-center justify-between border-t border-white/[0.08] pt-3.5">
                      <span className="text-sm font-bold text-gradient">{task.reward} {TICKER.replace('$', '$')}</span>
                      <a
                        href={`./app.html#quest=${task.id}`}
                        className="flex items-center gap-1 rounded-lg bg-iris px-3 py-1.5 text-[11px] font-medium text-white transition-colors hover:bg-iris-bright"
                      >
                        Start <ArrowRight size={11} />
                      </a>
                    </div>
                  </div>
                </Fade>
              ))}
            </div>
          </section>
        ))}

        {/* Disclaimer jujur */}
        <section className="mx-auto max-w-6xl px-5 py-10">
          <Fade>
            <div className="card p-6">
              <p className="text-xs leading-relaxed text-faint">
                Bounty rewards come from the {TICKER} community allocation and are paid after the
                token launches on 12 August 2026. Amounts may be adjusted before launch; abusive or
                botted submissions are ignored. This program rewards using and improving the
                product — it is not an investment scheme, and rulings produced along the way are
                research, not financial advice.
              </p>
            </div>
          </Fade>
        </section>

        <SiteFootMini />
      </div>
    </main>
  )
}

function Fade({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay, ease: EASE_RITUAL }}
    >
      {children}
    </motion.div>
  )
}
