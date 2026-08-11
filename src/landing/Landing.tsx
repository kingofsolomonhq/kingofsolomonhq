import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import {
  ArrowRight, KeyRound, ShieldCheck, ServerOff, Gavel, Search, Users, Wallet,
  Droplets, Stamp, Bot, Megaphone, Waves, LineChart, Sparkles, ChevronDown, Copy, Check,
  Activity,
} from 'lucide-react'
import { GithubIcon } from '../components/Social'
import { Sigil } from '../components/Sigil'
import { Atmosphere, Bauble } from '../components/Atmosphere'
import { SiteNav } from '../components/SiteNav'
import { SocialRow } from '../components/Social'
import { EASE_RITUAL } from '../lib/motion'
import { AGENTS } from '../lib/agents'
import { CA, LAUNCH_UTC, SOCIAL, TICKER } from '../lib/config'

const AGENT_ART: Record<string, string> = {
  SCOUT: './art/scout.png', ORACLE: './art/oracle.png',
  LEDGER: './art/ledger.png', HERALD: './art/herald.png',
}

function useCountdown() {
  const [left, setLeft] = useState(() => LAUNCH_UTC - Date.now())
  useEffect(() => {
    const id = setInterval(() => setLeft(LAUNCH_UTC - Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  const s = Math.max(0, Math.floor(left / 1000))
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60, done: left <= 0 }
}

export function Landing() {
  return (
    <main className="relative min-h-screen overflow-x-clip text-parchment">
      <Atmosphere />
      <div className="relative z-10">
        <SiteNav active="home" />
        <Hero />
        <TrustStrip />
        <CouncilBar />
        <CouncilCards />
        <HowItWorks />
        <Signals />
        <Custody />
        <Verify />
        <Faq />
        <LaunchPanel />
        <Foot />
      </div>
    </main>
  )
}

/* ── HERO — split: teks kiri, kartu raja kanan ───────────────────── */
function Hero() {
  const t = useCountdown()
  const reduce = useReducedMotion()
  return (
    <section className="relative mx-auto grid max-w-6xl items-start gap-12 px-5 pb-14 pt-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8">
      <Bauble className="left-[46%] top-8 hidden lg:block" size={11} />
      <Bauble className="left-[52%] top-[60%] hidden lg:block" size={8} d={2} />

      <div className="pt-4">
        <Fade>
          <span className="text-[11px] tracking-[0.4em] text-iris-bright" style={{ fontFamily: 'var(--font-mono)' }}>
            {TICKER} · SOLANA
          </span>
        </Fade>
        <Fade delay={0.06}>
          <h1 className="mt-4 max-w-md text-4xl font-bold leading-[1.12] tracking-[-0.02em] md:text-[2.9rem]">
            Summon the council.
            <br />
            You strike <span className="text-gradient">the gavel.</span>
          </h1>
        </Fade>
        <Fade delay={0.12}>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-muted">
            Four AI agents judge any Solana token blind to each other, a king weighs the
            disagreement, and nothing moves until you sign it in your own wallet.
          </p>
        </Fade>
        <Fade delay={0.18}>
          <div className="mt-7 flex items-center gap-3">
            <a href="./app.html" className="flex items-center gap-1.5 rounded-full bg-iris px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-iris-bright">
              Explore <ArrowRight size={14} />
            </a>
            <a href="#the-council" className="flex items-center gap-2 px-2 text-sm font-medium text-parchment underline-offset-4 hover:underline">
              <Users size={15} className="text-iris-bright" /> Meet the agents
            </a>
          </div>
        </Fade>
        <Fade delay={0.24}><CAChip /></Fade>
        <Fade delay={0.3}>
          <div className="mt-9 flex gap-3.5">
            {['./art/scout.png', './art/oracle.png', './art/herald.png'].map((src, i) => (
              <motion.div
                key={src}
                animate={reduce ? {} : { y: [0, -6, 0] }}
                transition={{ duration: 4.5, delay: i * 0.9, repeat: Infinity, ease: 'easeInOut' }}
                className="h-[74px] w-[74px] overflow-hidden rounded-2xl border border-white/20"
              >
                <img src={src} alt="" className="h-full w-full object-cover" />
              </motion.div>
            ))}
          </div>
        </Fade>
      </div>

      {/* kartu raja + countdown */}
      <Fade delay={0.15}>
        <div className="relative mx-auto w-full max-w-sm">
          <div className="card overflow-hidden p-3.5" style={{ borderRadius: 24 }}>
            <div className="relative overflow-hidden rounded-2xl">
              <img src="./art/solomon.png" alt="" className="aspect-square w-full object-cover" />
              <div className="absolute inset-x-3 bottom-3 flex items-center justify-center gap-1.5 rounded-xl bg-[#12102b]/85 px-3 py-2.5 backdrop-blur-md">
                {([[t.d, 'd'], [t.h, 'h'], [t.m, 'm'], [t.s, 's']] as const).map(([v, u]) => (
                  <span key={u} className="flex items-baseline gap-0.5 rounded-lg bg-iris/25 px-2.5 py-1">
                    <span className="text-sm font-bold tabular-nums text-iris-glow">{String(v).padStart(2, '0')}</span>
                    <span className="text-[10px] text-iris-bright">{u}</span>
                  </span>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between px-2.5 pb-1.5 pt-4">
              <div>
                <p className="text-sm font-semibold">{TICKER} · Solana</p>
                <p className="mt-0.5 text-xs text-faint">The circle opens 12 Aug, 16:00 UTC</p>
              </div>
              <a href="./app.html" className="flex items-center gap-1 rounded-lg bg-iris px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-iris-bright">
                Enter <ArrowRight size={12} />
              </a>
            </div>
          </div>
          <div aria-hidden className="absolute -right-3 top-6 -z-10 h-[70%] w-full rounded-3xl border border-white/10 bg-white/[0.04]" />
          <div aria-hidden className="absolute -right-6 top-12 -z-20 h-[55%] w-full rounded-3xl border border-white/[0.07] bg-white/[0.02]" />
        </div>
      </Fade>
    </section>
  )
}

function CAChip() {
  const [copied, setCopied] = useState(false)
  return (
    <button
      onClick={async () => { if (CA) { try { await navigator.clipboard.writeText(CA); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { /* */ } } }}
      disabled={!CA}
      className="mt-5 flex max-w-full items-center gap-2.5 rounded-full border border-iris/40 bg-iris/10 py-2 pl-4 pr-3.5 text-xs backdrop-blur-md transition-colors enabled:hover:bg-iris/20 disabled:cursor-default"
    >
      <span className="font-bold text-iris-bright">CA</span>
      <span className="truncate font-medium text-parchment" style={{ maxWidth: '17rem' }}>
        {CA ?? 'TBA — revealed at launch. Anything earlier is fake.'}
      </span>
      {CA && (copied ? <Check size={13} className="shrink-0 text-verdict-pass" /> : <Copy size={13} className="shrink-0 text-iris-bright" />)}
    </button>
  )
}

/* ── STRIP TRUST ──────────────────────────────────────────────────── */
const TRUST_BADGES = [
  { icon: ShieldCheck, t: 'Non-custodial' },
  { icon: KeyRound, t: 'Bring your own key' },
  { icon: ServerOff, t: 'No server, no database' },
  { icon: Users, t: 'No accounts' },
  { icon: Search, t: 'Evidence shown raw' },
]
function TrustStrip() {
  return (
    <section className="mx-auto max-w-6xl px-5 pb-4">
      <Fade>
        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 rounded-2xl border border-white/[0.08] bg-white/[0.04] px-6 py-4 backdrop-blur-md">
          {TRUST_BADGES.map((b) => (
            <span key={b.t} className="flex items-center gap-2 text-[13px] font-medium text-muted">
              <b.icon size={15} className="text-iris-bright" strokeWidth={1.8} /> {b.t}
            </span>
          ))}
        </div>
      </Fade>
    </section>
  )
}

/* ── BAR DEWAN (6 tile) ───────────────────────────────────────────── */
function CouncilBar() {
  const tiles = [...AGENTS.map((a) => ({ label: a.name, sigil: a.name })), { label: 'SOLOMON', sigil: 'SOLOMON' }, { label: 'You', sigil: '' }]
  return (
    <section className="mx-auto max-w-6xl px-5">
      <Fade>
        <div className="panel grid grid-cols-3 gap-2.5 p-4 sm:grid-cols-6 md:p-5">
          {tiles.map((tl) => (
            <a key={tl.label} href={tl.label === 'You' ? './app.html' : '#the-council'}
              className="group flex flex-col items-center gap-2.5 rounded-2xl bg-white/[0.05] px-3 py-5 transition-colors hover:bg-iris/20">
              {tl.sigil ? <Sigil seed={tl.sigil} size={30} state="summoned" /> : <Gavel size={26} className="text-iris-bright" strokeWidth={1.6} />}
              <span className="text-xs font-medium text-muted group-hover:text-parchment">{tl.label}</span>
            </a>
          ))}
        </div>
      </Fade>
    </section>
  )
}

/* ── KARTU DEWAN (grid produk) ────────────────────────────────────── */
const AGENT_TINTS = [['#8b5cf6', '#e879f9'], ['#fb7185', '#e879f9'], ['#6366f1', '#8b5cf6'], ['#22d3ee', '#6366f1']]
function CouncilCards() {
  return (
    <section id="the-council" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-14">
      <Fade>
        <div className="flex items-end justify-between">
          <h2 className="text-lg font-bold tracking-[0.08em]">THE COUNCIL</h2>
          <span className="text-xs text-faint">4 agents · blind to each other</span>
        </div>
      </Fade>
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {AGENTS.map((a, i) => (
          <Fade key={a.id} delay={i * 0.07}>
            <div className="card overflow-hidden p-3" style={{ borderRadius: 24 }}>
              <div className="relative overflow-hidden rounded-xl">
                <img src={AGENT_ART[a.name]} alt="" loading="lazy" className="aspect-square w-full object-cover" />
                <span className="absolute left-2 top-2 flex h-8 w-8 items-center justify-center rounded-lg bg-[#12102b]/80 backdrop-blur-md">
                  <Sigil seed={a.name} size={20} state="working" delay={i * 0.12} />
                </span>
              </div>
              <div className="px-1.5 pb-1 pt-3.5">
                <p className="text-sm font-semibold">{a.name}</p>
                <p className="mt-0.5 text-[11px] text-faint">{a.title}</p>
                <p className="mt-2 hidden text-xs leading-relaxed text-muted sm:block">{a.blurb}</p>
                <a href="./app.html" className="mt-3.5 flex w-full items-center justify-center gap-1 rounded-lg bg-iris px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-iris-bright">
                  Summon <ArrowRight size={12} />
                </a>
              </div>
            </div>
          </Fade>
        ))}
      </div>
    </section>
  )
}

/* ── HOW IT WORKS — gambar kiri + 3 langkah ──────────────────────── */
const STEPS = [
  { icon: KeyRound, t: 'Bring your own key', d: 'Your model API key lives in this browser only and travels nowhere except your model provider. No account, no subscription.' },
  { icon: Search, t: 'Name the token', d: 'Paste any Solana mint. Liquidity, pool age, volume and holders are pulled raw, before a single agent speaks.' },
  { icon: ShieldCheck, t: 'You strike the gavel', d: 'Four verdicts, one weighing, zero custody. Nothing touches the chain until you sign it in your own wallet.' },
]
function HowItWorks() {
  return (
    <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-10">
      <div className="grid items-center gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
        <Fade>
          <div className="card overflow-hidden p-3" style={{ borderRadius: 24 }}>
            <div className="relative overflow-hidden rounded-2xl">
              <img src="./art/throne.png" alt="" className="aspect-[3/4] w-full object-cover" />
              <div className="absolute bottom-3 left-3 rounded-xl bg-[#12102b]/85 px-3.5 py-2.5 backdrop-blur-md">
                <p className="text-xs font-medium text-parchment">Welcome to the council</p>
                <p className="mt-0.5 text-[10px] text-faint">Four minds, one gavel — yours</p>
              </div>
            </div>
          </div>
        </Fade>
        <div>
          <Fade><h2 className="text-lg font-bold tracking-[0.08em]">HOW IT WORKS</h2></Fade>
          <div className="mt-6 space-y-4">
            {STEPS.map((s, i) => (
              <Fade key={s.t} delay={i * 0.08}>
                <div className="card flex gap-4 p-5">
                  <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${i === 0 ? 'bg-iris text-white' : 'bg-iris/15 text-iris-bright'}`}>
                    <s.icon size={20} strokeWidth={1.7} />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold">{s.t}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted">{s.d}</p>
                  </div>
                </div>
              </Fade>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/* ── SINYAL (baris 2 kolom) ───────────────────────────────────────── */
const SIGNALS = [
  { icon: Droplets, t: 'Unlocked liquidity', by: 'ORACLE', sev: 'Critical', tone: 'text-verdict-fail' },
  { icon: Stamp, t: 'Mint authority still live', by: 'ORACLE', sev: 'Critical', tone: 'text-verdict-fail' },
  { icon: Bot, t: 'Botted holder growth', by: 'LEDGER', sev: 'High', tone: 'text-fuchsia-bright' },
  { icon: Megaphone, t: 'A crowd that looks purchased', by: 'HERALD', sev: 'High', tone: 'text-fuchsia-bright' },
  { icon: Waves, t: 'Thin pool, heavy volume', by: 'SCOUT', sev: 'Medium', tone: 'text-iris-bright' },
  { icon: LineChart, t: 'Too-smooth price action', by: 'SCOUT', sev: 'Medium', tone: 'text-iris-bright' },
]
function Signals() {
  return (
    <section id="signals" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-14">
      <Fade><h2 className="text-lg font-bold tracking-[0.08em]">WHAT THE COUNCIL CATCHES</h2></Fade>
      <div className="mt-6 grid gap-3.5 md:grid-cols-2">
        {SIGNALS.map((s, i) => (
          <Fade key={s.t} delay={i * 0.05}>
            <div className="card flex items-center gap-4 p-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-iris/40 to-fuchsia-mid/30 text-iris-glow">
                <s.icon size={18} strokeWidth={1.7} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{s.t}</p>
                <p className="mt-0.5 text-[11px] text-faint">caught by {s.by}</p>
              </div>
              <span className={`text-xs font-semibold ${s.tone}`}>{s.sev}</span>
              <a href="./app.html" className="hidden rounded-lg bg-iris px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-iris-bright sm:block">Scan</a>
            </div>
          </Fade>
        ))}
      </div>
    </section>
  )
}

/* ── CUSTODY ──────────────────────────────────────────────────────── */
const PROMISES = [
  { icon: KeyRound, t: 'Your key, your machine', d: 'Your model API key lives in this browser and travels only to your model provider. We do not store it — we have nowhere to store it.' },
  { icon: ShieldCheck, t: 'We never touch your wallet key', d: 'Agents compose the transaction; you sign it in your own wallet. We never ask for a seed phrase — any site that does is not us.' },
  { icon: ServerOff, t: 'No server to breach', d: 'The whole product is static files running in your browser. No user database, no accounts, nothing on our side that can leak.' },
  { icon: Gavel, t: 'Not financial advice', d: 'Agents can be wrong, sometimes convincingly. We show the reasoning behind every call so you can overrule it with open eyes.' },
]
function Custody() {
  return (
    <section id="custody" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-14">
      <Fade><h2 className="text-lg font-bold tracking-[0.08em]">WHAT WE NEVER HOLD</h2></Fade>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {PROMISES.map((pr, i) => (
          <Fade key={pr.t} delay={i * 0.06}>
            <div className="card flex h-full gap-4 p-6">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-iris/15 text-iris-bright">
                <pr.icon size={20} strokeWidth={1.7} />
              </span>
              <div>
                <h3 className="text-sm font-semibold">{pr.t}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">{pr.d}</p>
              </div>
            </div>
          </Fade>
        ))}
      </div>
    </section>
  )
}

/* ── VERIFY — untuk yang skeptis (dan memang seharusnya skeptis) ──── */
const AUDITS = [
  {
    icon: GithubIcon,
    t: 'Read the source',
    d: 'The full client is open source — the BYOK adapter, all four agent prompts, the judge, the wallet code. Every fetch in the codebase is three lines of grep away.',
  },
  {
    icon: Activity,
    t: 'Watch the wire',
    d: 'Open DevTools → Network and run a mission. The only outbound requests are your own API key going to your model provider, plus DexScreener public data. That is the entire box.',
  },
  {
    icon: Gavel,
    t: 'Hold the gavel',
    d: 'Solomon only drafts rulings. Nothing moves without a signature from your wallet — there is no server-side executor, no bot with custody, no admin override.',
  },
]
function Verify() {
  return (
    <section id="verify" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-14">
      <Fade>
        <h2 className="text-lg font-bold tracking-[0.08em]">DON&rsquo;T TRUST US. VERIFY.</h2>
        <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-muted">
          &ldquo;Who controls the four agents plus Solomon?&rdquo; — <span className="text-parchment">you do.</span> A
          council you can&rsquo;t inspect is just a black box with better lighting, so we removed the box: no backend,
          no custody, and a codebase anyone can audit before the launch, not after.
        </p>
      </Fade>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {AUDITS.map((a, i) => (
          <Fade key={a.t} delay={i * 0.06}>
            <div className="card flex h-full flex-col gap-3.5 p-6">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-iris/15 text-iris-bright">
                <a.icon size={20} strokeWidth={1.7} />
              </span>
              <h3 className="text-sm font-semibold">{a.t}</h3>
              <p className="text-xs leading-relaxed text-muted">{a.d}</p>
            </div>
          </Fade>
        ))}
      </div>
      {SOCIAL.github && (
        <Fade delay={0.2}>
          <a
            href={SOCIAL.github}
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-flex items-center gap-2.5 rounded-xl bg-iris/15 px-5 py-3 text-sm font-semibold text-iris-bright transition hover:bg-iris/25"
          >
            <GithubIcon size={17} />
            Audit the code on GitHub
            <ArrowRight size={15} strokeWidth={2} />
          </a>
        </Fade>
      )}
    </section>
  )
}

/* ── FAQ ──────────────────────────────────────────────────────────── */
const FAQS = [
  { q: 'Who controls the four agents plus Solomon?', a: 'You do. The agents run in your own browser on your own API key, judge independently, and Solomon only composes a ruling — nothing executes until you sign it with your own wallet. The full source is public, so you can verify this instead of trusting it.' },
  { q: 'Do you ever hold my wallet or my keys?', a: 'No. Transactions are composed by the agents but signed inside your own wallet, and your model API key never leaves this browser. There is no server on our side that could hold either.' },
  { q: 'Is there a free way to run it?', a: 'Yes — use the OpenAI-compatible option with OpenRouter and pick a ":free" community model. Zero cost, lower quality. Otherwise a full council run on a paid model is a few cents, billed by your provider.' },
  { q: 'How is $KINGS earned before launch?', a: 'Complete Court Bounties using the app and claim rewards to your wallet-linked profile. Pre-launch these are in-app points; at launch they become your $KINGS allocation, settled by a verified snapshot.' },
  { q: 'Can the agents be wrong?', a: 'Yes — and sometimes convincingly. That is exactly why we show four independent verdicts and where they disagree, instead of one confident answer. This is research, not financial advice.' },
  { q: 'Where will the contract address appear?', a: 'In the hero of this page and the Docs, the moment it goes live on 12 August at 16:00 UTC. Any address circulating before that is fake.' },
]
function Faq() {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <section id="faq" className="mx-auto max-w-4xl scroll-mt-20 px-5 py-14">
      <Fade><h2 className="text-center text-lg font-bold tracking-[0.08em]">FREQUENTLY ASKED</h2></Fade>
      <div className="mt-7 space-y-3">
        {FAQS.map((f, i) => {
          const isOpen = open === i
          return (
            <Fade key={f.q} delay={i * 0.04}>
              <div className="card overflow-hidden">
                <button onClick={() => setOpen(isOpen ? null : i)} className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left">
                  <span className="text-sm font-semibold">{f.q}</span>
                  <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.3 }}>
                    <ChevronDown size={17} className={isOpen ? 'text-iris-bright' : 'text-faint'} />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: EASE_RITUAL }}>
                      <p className="px-6 pb-5 text-sm leading-relaxed text-muted">{f.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </Fade>
          )
        })}
      </div>
    </section>
  )
}

/* ── PANEL LAUNCH ─────────────────────────────────────────────────── */
function LaunchPanel() {
  const t = useCountdown()
  return (
    <section className="mx-auto max-w-6xl px-5 pb-16 pt-4">
      <Fade>
        <div className="panel px-7 py-10 md:px-12">
          <div className="grid items-center gap-8 lg:grid-cols-[1fr_auto]">
            <div>
              <h2 className="text-xl font-bold tracking-[0.06em] md:text-2xl">
                {t.done ? 'THE CIRCLE IS OPEN' : 'THE CIRCLE OPENS WEDNESDAY'}
              </h2>
              <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-muted">
                {TICKER} launches 12 August 2026 at 16:00 UTC on Solana. Contract address is
                revealed at launch — anything earlier is fake.
              </p>
              <div className="mt-5 flex items-center gap-2.5">
                {([[t.d, 'days'], [t.h, 'hrs'], [t.m, 'min'], [t.s, 'sec']] as const).map(([v, u]) => (
                  <span key={u} className="rounded-xl bg-[#12102b]/80 px-4 py-2.5 text-center backdrop-blur-md">
                    <span className="block text-xl font-bold tabular-nums text-iris-glow">{String(v).padStart(2, '0')}</span>
                    <span className="text-[10px] text-faint">{u}</span>
                  </span>
                ))}
              </div>
            </div>
            <a href="./app.html" className="flex items-center justify-center gap-2 rounded-full bg-iris px-8 py-3.5 text-sm font-medium text-white transition-colors hover:bg-iris-bright">
              <Sparkles size={15} /> Launch App
            </a>
          </div>
        </div>
      </Fade>
    </section>
  )
}

function Foot() {
  const cols = [
    { h: 'Product', items: [['Launch App', './app.html'], ['Court Bounties', './tasks.html'], ['Docs / Whitepaper', './docs.html']] },
    { h: 'Trust', items: [['What we never hold', '#custody'], ['What the council catches', '#signals'], ['FAQ', '#faq']] },
    { h: 'Token', items: [[`${TICKER} on Solana`, '#'], ['Launch: 12 Aug · 16:00 UTC', '#'], [CA ? 'Contract' : 'Contract: TBA', CA ? './docs.html#contract' : '#']] },
  ]
  return (
    <footer className="border-t border-white/10 bg-[#0d0c24]/85 backdrop-blur-xl">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <div className="flex items-center gap-2.5">
            <img src="./logo.png" alt="" className="h-8 w-8 rounded-lg object-cover" />
            <span className="text-sm font-semibold tracking-tight">KINGOFSOLOMON</span>
          </div>
          <p className="mt-4 max-w-xs text-xs leading-relaxed text-faint">
            A research instrument, not a financial advisor. Agent output can be wrong — verify
            everything yourself before signing anything.
          </p>
          <div className="mt-5"><SocialRow variant="footer" /></div>
        </div>
        {cols.map((c) => (
          <div key={c.h}>
            <h4 className="text-sm font-semibold">{c.h}</h4>
            <ul className="mt-4 space-y-2.5">
              {c.items.map(([t, href]) => (
                <li key={t}><a href={href} className="text-[13px] text-faint transition-colors hover:text-iris-bright">{t}</a></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/[0.07] px-5 py-5 text-center text-xs text-faint">© 2026 KINGOFSOLOMON · {TICKER} on Solana</div>
    </footer>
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
