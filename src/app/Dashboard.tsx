import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  KeyRound, Wallet, X, AlertTriangle, Check, Loader2,
  LayoutDashboard, Users, FileSearch, History, Settings as SettingsIcon,
  Sparkles, ArrowRight, ExternalLink, Trophy, Target,
} from 'lucide-react'
import { Sigil } from '../components/Sigil'
import type { SigilState } from '../components/Sigil'
import { Atmosphere } from '../components/Atmosphere'
import { WalletModal } from '../components/WalletModal'
import { EASE_RITUAL } from '../lib/motion'
import { AGENTS } from '../lib/agents'
import type { AgentId, JudgeRuling, Verdict } from '../lib/agents'
import { loadConfig, saveConfig, FREE_MODELS, OPENROUTER_BASE } from '../lib/llm'
import type { LLMConfig } from '../lib/llm'
import { runMission } from '../lib/orchestrator'
import type { MissionEvent } from '../lib/orchestrator'
import type { TokenEvidence } from '../lib/solana'
import { appendHistory, computeStats, loadHistory } from '../lib/history'
import type { HistoryEntry } from '../lib/history'
import {
  TASKS, TASK_TAGS, TAG_TINT, getTask,
  loadActiveQuest, saveActiveQuest, loadProgress, bumpProgress,
} from '../lib/tasks'
import type { Task } from '../lib/tasks'
import { TICKER } from '../lib/config'
import { loadProfile, createProfile, claimReward, hasClaimed, shortAddr } from '../lib/profile'
import type { Profile } from '../lib/profile'
import * as wallet from '../lib/wallet'

type Phase = 'idle' | 'evidence' | 'council' | 'judging' | 'done'

const PHASE_TEXT: Record<Phase, string> = {
  idle: '',
  evidence: 'Gathering on-chain evidence…',
  council: 'The council is deliberating…',
  judging: 'SOLOMON is weighing the verdicts…',
  done: 'Ruling delivered.',
}

const AGENT_ART: Record<string, string> = {
  SCOUT: './art/scout.png',
  ORACLE: './art/oracle.png',
  LEDGER: './art/ledger.png',
  HERALD: './art/herald.png',
}

const greeting = () => {
  const h = new Date().getHours()
  if (h < 5) return 'Working late'
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

export function Dashboard() {
  const [cfg, setCfg] = useState<LLMConfig | null>(() => loadConfig())
  const [showSettings, setShowSettings] = useState(false)
  const [address, setAddress] = useState('')
  const [walletAddr, setWalletAddr] = useState<string | null>(null)

  const [phase, setPhase] = useState<Phase>('idle')
  const [evidence, setEvidence] = useState<TokenEvidence | null>(null)
  const [states, setStates] = useState<Record<AgentId, SigilState>>({
    scout: 'dormant', risk: 'dormant', onchain: 'dormant', social: 'dormant',
  })
  const [verdicts, setVerdicts] = useState<Partial<Record<AgentId, Verdict>>>({})
  const [errors, setErrors] = useState<Partial<Record<AgentId, string>>>({})
  const [ruling, setRuling] = useState<JudgeRuling | null>(null)
  const [fatal, setFatal] = useState<string | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory())
  const [activeNav, setActiveNav] = useState('Overview')
  const [questId, setQuestId] = useState<string | null>(() => loadActiveQuest())
  const [progress, setProgress] = useState<Record<string, number>>(() => loadProgress())
  const [showQuests, setShowQuests] = useState(false)
  const [showWallet, setShowWallet] = useState(false)
  const [profile, setProfile] = useState<Profile | null>(() => loadProfile(loadActiveQuest() ? null : null))
  const [showProfile, setShowProfile] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const startedAt = useRef(0)
  const evidenceRef = useRef<TokenEvidence | null>(null)

  useEffect(() => {
    wallet.reconnectSilently().then((a) => {
      if (a) { setWalletAddr(a); setProfile(loadProfile(a)) }
    })
    wallet.onAccountChange((a) => {
      setWalletAddr(a)
      setProfile(loadProfile(a))
    })
  }, [])

  // Setelah connect: kalau alamat ini belum punya profil → minta buat.
  const onWalletConnected = (addr: string) => {
    setWalletAddr(addr)
    const existing = loadProfile(addr)
    setProfile(existing)
    if (!existing) setShowProfile(true)
  }

  // Klaim reward quest aktif ke profil (sekali per task).
  const claimQuest = (taskId: string, reward: number) => {
    if (!walletAddr) { setShowWallet(true); return }
    if (!loadProfile(walletAddr)) { setShowProfile(true); return }
    setProfile(claimReward(walletAddr, taskId, reward))
  }

  // Deeplink dari halaman Tasks: ./app.html#quest=<id> → set quest aktif.
  useEffect(() => {
    const m = window.location.hash.match(/quest=([\w-]+)/)
    if (m && getTask(m[1])) {
      setQuestId(m[1])
      saveActiveQuest(m[1])
      history.length // no-op, keep lint calm
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const pickQuest = (id: string | null) => {
    setQuestId(id)
    saveActiveQuest(id)
    setShowQuests(false)
  }

  const onEvent = useCallback((e: MissionEvent) => {
    switch (e.type) {
      case 'evidence:start': setPhase('evidence'); break
      case 'evidence:done':
        evidenceRef.current = e.evidence
        setEvidence(e.evidence); setPhase('council'); break
      case 'agent:start': setStates((s) => ({ ...s, [e.agent]: 'working' })); break
      case 'agent:done':
        setVerdicts((v) => ({ ...v, [e.agent]: e.verdict }))
        setStates((s) => ({ ...s, [e.agent]: e.verdict.stance === 'fail' ? 'rejected' : 'settled' }))
        break
      case 'agent:error':
        setErrors((x) => ({ ...x, [e.agent]: e.message }))
        setStates((s) => ({ ...s, [e.agent]: 'dormant' }))
        break
      case 'judge:start': setPhase('judging'); break
      case 'judge:done': {
        setRuling(e.ruling); setPhase('done')
        const ev = evidenceRef.current
        if (ev) {
          setHistory(appendHistory({
            ts: Date.now(),
            symbol: ev.symbol,
            address: ev.address,
            verdict: e.ruling.verdict,
            confidence: e.ruling.confidence,
            seconds: Math.round((Date.now() - startedAt.current) / 1000),
          }))
          // Setiap summon yang menghasilkan ruling menambah progres quest aktif.
          const active = loadActiveQuest()
          if (active) setProgress(bumpProgress(active))
        }
        break
      }
      case 'error': setFatal(e.message); setPhase('idle'); break
    }
  }, [])

  const summon = async () => {
    if (!cfg) return setShowSettings(true)
    setFatal(null); setVerdicts({}); setErrors({}); setRuling(null); setEvidence(null)
    setStates({ scout: 'summoned', risk: 'summoned', onchain: 'summoned', social: 'summoned' })
    startedAt.current = Date.now()
    abortRef.current?.abort()
    const ctrl = new AbortController()
    abortRef.current = ctrl
    await runMission(cfg, address, onEvent, ctrl.signal)
  }

  const busy = phase === 'evidence' || phase === 'council' || phase === 'judging'
  const stats = computeStats(history)

  /* Navigasi sidebar: scroll halus ke panel targetnya — bukan pajangan. */
  const goTo = (label: string, target: string) => {
    setActiveNav(label)
    document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="relative min-h-screen text-parchment">
      <Atmosphere />

      <div className="relative z-10 mx-auto flex max-w-[90rem]">
        <Sidebar
          hasKey={Boolean(cfg)}
          active={activeNav}
          onNav={goTo}
          onSettings={() => setShowSettings(true)}
          onQuests={() => setShowQuests(true)}
        />

        <div className="min-h-screen flex-1 border-l border-white/[0.07]">
          <Topbar
            walletAddr={walletAddr}
            profile={profile}
            hasKey={Boolean(cfg)}
            onSettings={() => setShowSettings(true)}
            onProfile={() => setShowProfile(true)}
            onWallet={async () => {
              if (walletAddr) { await wallet.disconnect(); setWalletAddr(null); setProfile(null) }
              else setShowWallet(true)
            }}
          />

          <main className="px-5 pb-16 pt-6 md:px-8">
            {/* Banner sapaan — gambar throne di kanan biar panelnya hidup */}
            <div id="top" className="panel relative scroll-mt-20 overflow-hidden">
              <img
                src="./art/throne.png"
                alt=""
                className="pointer-events-none absolute inset-y-0 right-0 hidden w-72 object-cover md:block"
                style={{
                  objectPosition: '50% 22%',
                  maskImage: 'linear-gradient(to left, #000 35%, transparent 100%)',
                }}
              />
              <div className="relative flex flex-wrap items-end justify-between gap-3 p-6 md:p-7 md:pr-80">
                <div>
                  <h1 className="text-xl font-semibold tracking-tight">
                    {greeting()}, summoner <span aria-hidden>☿</span>
                  </h1>
                  <p className="mt-1 text-sm text-muted">
                    Here is what the council has been up to.
                  </p>
                </div>
                <span className="rounded-full border border-white/10 bg-black/30 px-4 py-1.5 text-xs text-muted backdrop-blur-md">
                  {new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' })}
                </span>
              </div>
            </div>

            {/* Banner quest aktif — pilih task dari Court Bounties */}
            <QuestBanner
              quest={getTask(questId)}
              done={questId ? progress[questId] ?? 0 : 0}
              claimed={questId ? hasClaimed(walletAddr, questId) : false}
              hasWallet={Boolean(walletAddr)}
              hasProfile={Boolean(profile)}
              onPick={() => setShowQuests(true)}
              onClear={() => pickQuest(null)}
              onClaim={(id, reward) => claimQuest(id, reward)}
            />

            {/* Baris statistik — dihitung dari riwayat nyata */}
            <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard label="Tokens judged" value={String(stats.judged)}
                note={stats.judged ? 'across this browser' : 'run your first summon'} />
              <StatCard label="Non-buy rate" value={stats.avoidRate == null ? '—' : `${stats.avoidRate}%`}
                note="ORACLE keeps you honest" />
              <StatCard label="Avg. time to ruling" value={stats.avgSeconds == null ? '—' : `${stats.avgSeconds}s`}
                note="4 agents in parallel" />
              <StatCard label="Keys we store" value="0" note="by design" accent />
            </div>

            {/* Command bar */}
            <div id="evidence-strip" className="card mt-6 scroll-mt-20 p-5 md:p-6">
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !busy && address.trim() && summon()}
                  placeholder="Paste a Solana token mint address…"
                  spellCheck={false}
                  className="flex-1 rounded-xl border border-white/10 bg-black/30 px-4 py-3.5 text-sm outline-none transition-colors placeholder:text-faint focus:border-iris"
                />
                <button
                  onClick={summon}
                  disabled={busy || !address.trim()}
                  className="btn-primary flex items-center justify-center gap-2 px-8 py-3.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {busy ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
                  {busy ? 'Working…' : 'Summon council'}
                </button>
              </div>

              {!cfg && (
                <p className="mt-3.5 text-sm text-fuchsia-bright">
                  Add a model API key first —{' '}
                  <button onClick={() => setShowSettings(true)} className="underline hover:text-iris-bright">
                    set it up
                  </button>
                  . It never leaves this browser.
                </p>
              )}
              {busy && (
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="mt-3.5 flex items-center gap-2 text-sm text-iris-bright">
                  <Loader2 size={13} className="animate-spin" />
                  {PHASE_TEXT[phase]}
                </motion.p>
              )}
            </div>

            {fatal && (
              <div className="mt-4 flex items-start gap-3 rounded-2xl border border-verdict-fail/40 bg-verdict-fail/10 px-5 py-4 text-sm backdrop-blur-md">
                <AlertTriangle size={17} className="mt-0.5 shrink-0 text-verdict-fail" />
                <span>{fatal}</span>
              </div>
            )}

            {evidence && <EvidenceStrip e={evidence} />}

            <FlowBeam active={busy} />

            {/* Panel utama: dewan (lebar) + recent rulings (sempit) */}
            <div className="mt-6 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
              <div id="council-panel" className="card scroll-mt-20 p-5 md:p-6">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-sm font-semibold tracking-tight">Orchestrator — the council</h2>
                    <p className="mt-0.5 text-xs text-faint">the king dispatches 4 agents · blind to each other</p>
                  </div>
                  <ConsensusGauge verdicts={verdicts} />
                </div>
                {/* Topologi bintang: hub raja di tengah, garis ke 4 agent.
                    Garis lewat DI BELAKANG kartu — kelihatan di sela-selanya. */}
                <div className="relative mt-4">
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                  >
                    {[[26, 26], [74, 26], [26, 76], [74, 76]].map(([x, y], i) => (
                      <motion.line
                        key={i}
                        x1={50} y1={50} x2={x} y2={y}
                        stroke="var(--color-iris)"
                        strokeWidth={1.5}
                        strokeDasharray="4 4"
                        vectorEffect="non-scaling-stroke"
                        opacity={busy ? 0.8 : 0.3}
                        animate={busy ? { strokeDashoffset: [0, -16] } : {}}
                        transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
                      />
                    ))}
                  </svg>

                  <div className="relative grid gap-3 sm:grid-cols-2">
                    {AGENTS.map((a) => (
                      <AgentCard key={a.id} name={a.name} title={a.title} art={AGENT_ART[a.name]}
                        state={states[a.id]} verdict={verdicts[a.id]} error={errors[a.id]} />
                    ))}
                  </div>

                  {/* Hub: sang raja */}
                  <div className="pointer-events-none absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 sm:block">
                    {busy && (
                      <motion.span
                        className="absolute inset-0 rounded-full border-2 border-iris"
                        animate={{ scale: [1, 1.7], opacity: [0.7, 0] }}
                        transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
                      />
                    )}
                    <img
                      src="./logo.png"
                      alt=""
                      className="h-14 w-14 rounded-full border-2 border-iris/60 object-cover shadow-[0_0_24px_rgba(139,92,246,0.55)]"
                    />
                  </div>
                </div>
              </div>

              <RecentRulings history={history} />
            </div>

            {(phase === 'judging' || ruling) && <FlowBeam active={phase === 'judging'} />}

            <AnimatePresence>
              {ruling && <Ruling key="r" r={ruling} walletAddr={walletAddr} />}
            </AnimatePresence>
          </main>
        </div>
      </div>

      <AnimatePresence>
        {showSettings && (
          <SettingsModal
            initial={cfg}
            onClose={() => setShowSettings(false)}
            onSave={(c) => { saveConfig(c); setCfg(c); setShowSettings(false) }}
          />
        )}
      </AnimatePresence>

      <WalletModal
        open={showWallet}
        onClose={() => setShowWallet(false)}
        onConnected={onWalletConnected}
      />

      <AnimatePresence>
        {showProfile && walletAddr && (
          <ProfileModal
            address={walletAddr}
            onClose={() => setShowProfile(false)}
            onCreated={(pr) => { setProfile(pr); setShowProfile(false) }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showQuests && (
          <QuestPicker
            activeId={questId}
            progress={progress}
            onPick={pickQuest}
            onClose={() => setShowQuests(false)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

/* ── QUEST: banner aktif + modal pemilih ──────────────────────────── */

function QuestBanner({ quest, done, claimed, hasWallet, hasProfile, onPick, onClear, onClaim }: {
  quest: Task | undefined; done: number; claimed: boolean
  hasWallet: boolean; hasProfile: boolean
  onPick: () => void; onClear: () => void; onClaim: (id: string, reward: number) => void
}) {
  if (!quest) {
    return (
      <button
        onClick={onPick}
        className="mt-6 flex w-full items-center gap-4 rounded-2xl border border-dashed border-iris/40 bg-iris/[0.05] px-5 py-4 text-left transition-colors hover:bg-iris/10"
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-iris/15 text-iris-bright">
          <Target size={18} />
        </span>
        <div className="flex-1">
          <p className="text-sm font-semibold">Pick a Court Bounty to work on</p>
          <p className="text-xs text-muted">
            Choose a task and every summon counts toward it. Rewards paid in {TICKER}.
          </p>
        </div>
        <span className="rounded-full bg-iris px-4 py-2 text-xs font-medium text-white">Choose task</span>
      </button>
    )
  }
  const need = quest.needSummons
  const pct = need > 0 ? Math.min(100, (done / need) * 100) : 100
  const met = need === 0 || done >= need
  return (
    <div className="panel mt-6 flex flex-wrap items-center gap-5 p-5">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-iris/20 text-iris-bright">
        <quest.icon size={20} strokeWidth={1.7} />
      </span>
      <div className="min-w-[14rem] flex-1">
        <div className="flex items-center gap-2.5">
          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${TAG_TINT[quest.tag]}`}>
            {quest.tag}
          </span>
          <p className="text-sm font-semibold">Active bounty · {quest.t}</p>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-muted">{quest.d}</p>
        {need > 0 && (
          <div className="mt-2.5 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
              <motion.div
                className={`h-full rounded-full ${met ? 'bg-verdict-pass' : 'bg-iris'}`}
                initial={{ width: 0 }} animate={{ width: `${pct}%` }}
                transition={{ duration: 0.6, ease: EASE_RITUAL }}
              />
            </div>
            <span className="text-[11px] font-medium tabular-nums text-muted">
              {Math.min(done, need)}/{need} summons
            </span>
          </div>
        )}
      </div>
      <div className="flex flex-col items-end gap-2">
        <span className="flex items-center gap-1.5 text-sm font-bold text-gradient">
          <Trophy size={14} className="text-iris-bright" />
          {quest.reward} {TICKER}
        </span>
        {claimed ? (
          <span className="flex items-center gap-1.5 rounded-full bg-verdict-pass/15 px-3 py-1.5 text-[11px] font-semibold text-verdict-pass">
            <Check size={12} /> {quest.reward} {TICKER} claimed
          </span>
        ) : met ? (
          <button
            onClick={() => onClaim(quest.id, quest.reward)}
            className="btn-primary flex items-center gap-1.5 px-4 py-1.5 text-[11px] font-semibold"
          >
            <Trophy size={12} />
            {!hasWallet ? 'Connect to claim' : !hasProfile ? 'Create profile to claim' : `Claim ${quest.reward} ${TICKER}`}
          </button>
        ) : (
          <span className="text-[11px] text-faint">Keep summoning</span>
        )}
        <div className="flex gap-2 text-[11px]">
          <button onClick={onPick} className="text-iris-bright hover:underline">Change</button>
          <span className="text-faint">·</span>
          <button onClick={onClear} className="text-faint hover:text-muted">Clear</button>
        </div>
      </div>
    </div>
  )
}

function QuestPicker({ activeId, progress, onPick, onClose }: {
  activeId: string | null
  progress: Record<string, number>
  onPick: (id: string | null) => void
  onClose: () => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6 backdrop-blur-md"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 18, opacity: 0, scale: 0.98 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 12, opacity: 0 }}
        transition={{ duration: 0.4, ease: EASE_RITUAL }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-3xl border border-white/12 bg-[#12102b]/95 backdrop-blur-2xl"
      >
        <div className="flex items-start justify-between gap-6 border-b border-white/10 p-6">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Choose a Court Bounty</h2>
            <p className="mt-1.5 text-sm text-muted">
              Every summon you run counts toward the active bounty. Paid in {TICKER} after launch.
            </p>
          </div>
          <button onClick={onClose} className="text-faint transition-colors hover:text-parchment">
            <X size={19} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          {TASK_TAGS.map((tag) => (
            <div key={tag} className="mb-6 last:mb-0">
              <p className="text-[11px] font-semibold tracking-[0.14em] text-faint">{tag.toUpperCase()}</p>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {TASKS.filter((t) => t.tag === tag).map((t) => {
                  const active = t.id === activeId
                  const done = progress[t.id] ?? 0
                  return (
                    <button
                      key={t.id}
                      onClick={() => onPick(t.id)}
                      className={`flex gap-3 rounded-xl border p-4 text-left transition-colors ${
                        active
                          ? 'border-iris/60 bg-iris/12'
                          : 'border-white/10 bg-black/25 hover:border-iris/40'
                      }`}
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-iris/15 text-iris-bright">
                        <t.icon size={16} strokeWidth={1.7} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-semibold">{t.t}</span>
                          <span className="shrink-0 text-xs font-bold text-gradient">{t.reward}</span>
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-snug text-muted line-clamp-2">{t.d}</span>
                        {t.needSummons > 0 && done > 0 && (
                          <span className="mt-1 block text-[10px] text-iris-bright">
                            {Math.min(done, t.needSummons)}/{t.needSummons} summons done
                          </span>
                        )}
                      </span>
                      {active && <Check size={16} className="shrink-0 text-iris-bright" />}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-white/10 p-5">
          <a href="./tasks.html" className="text-sm text-muted transition-colors hover:text-iris-bright">
            See full bounty board →
          </a>
          {activeId && (
            <button
              onClick={() => onPick(null)}
              className="rounded-full border border-white/15 px-4 py-2 text-xs text-faint transition-colors hover:text-muted"
            >
              Clear active bounty
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}

/** Garis alur vertikal antar panel — titik cahaya mengalir saat sibuk. */
function FlowBeam({ active }: { active?: boolean }) {
  return (
    <div className="mx-auto flex h-9 justify-center">
      <div className="relative w-px bg-white/12">
        {active && (
          <motion.span
            className="absolute left-1/2 top-0 h-3 w-[3px] -translate-x-1/2 rounded-full bg-iris-bright"
            style={{ boxShadow: '0 0 10px var(--color-iris)' }}
            animate={{ y: [0, 26], opacity: [0, 1, 0] }}
            transition={{ duration: 0.9, repeat: Infinity, ease: 'easeIn' }}
          />
        )}
      </div>
    </div>
  )
}

/* ── SIDEBAR ──────────────────────────────────────────────────────── */
function Sidebar({ hasKey, active, onNav, onSettings, onQuests }: {
  hasKey: boolean
  active: string
  onNav: (label: string, target: string) => void
  onSettings: () => void
  onQuests: () => void
}) {
  const items = [
    { icon: LayoutDashboard, label: 'Overview', target: 'top' },
    { icon: Users, label: 'Council', target: 'council-panel' },
    { icon: FileSearch, label: 'Evidence', target: 'evidence-strip' },
    { icon: History, label: 'History', target: 'history-panel' },
  ]
  void onQuests
  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col p-5 lg:flex">
      <a href="./index.html" className="flex items-center gap-2.5 px-2 py-1.5">
        <img src="./logo.png" alt="" className="h-8 w-8 rounded-lg object-cover" />
        <span className="text-sm font-semibold tracking-tight">KINGOFSOLOMON</span>
      </a>

      <nav className="mt-8 space-y-1">
        {items.map((it) => (
          <button
            key={it.label}
            onClick={() => onNav(it.label, it.target)}
            className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors ${
              active === it.label
                ? 'bg-iris/20 font-medium text-iris-bright'
                : 'text-muted hover:bg-white/[0.05] hover:text-parchment'
            }`}
          >
            <it.icon size={16} />
            {it.label}
          </button>
        ))}
        <button
          onClick={onQuests}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-muted transition-colors hover:bg-white/[0.05] hover:text-parchment"
        >
          <Trophy size={16} />
          Bounties
        </button>
        <button
          onClick={onSettings}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-muted transition-colors hover:bg-white/[0.05] hover:text-parchment"
        >
          <SettingsIcon size={16} />
          Settings
        </button>
      </nav>

      <div className="mt-auto space-y-3">
        <div className="panel p-4">
          <p className="flex items-center gap-2 text-xs font-semibold text-iris-bright">
            <KeyRound size={13} />
            {hasKey ? 'Key active' : 'Bring your own key'}
          </p>
          <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
            {hasKey
              ? 'Stored in this browser only. Swap it any time.'
              : 'No subscription. Your key stays in this browser.'}
          </p>
          <button
            onClick={onSettings}
            className="btn-primary mt-3 flex w-full items-center justify-center gap-1.5 py-2 text-xs font-medium"
          >
            {hasKey ? 'Manage key' : 'Add key'}
            <ArrowRight size={12} />
          </button>
        </div>
        <a
          href="./index.html"
          className="flex items-center gap-2 px-3 text-xs text-faint transition-colors hover:text-muted"
        >
          <ExternalLink size={12} />
          Back to site
        </a>
      </div>
    </aside>
  )
}

function Topbar({ walletAddr, profile, hasKey, onWallet, onSettings, onProfile }: {
  walletAddr: string | null; profile: Profile | null; hasKey: boolean
  onWallet: () => void; onSettings: () => void; onProfile: () => void
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#0a0a1c]/55 backdrop-blur-xl">
      <div className="flex items-center justify-between px-5 py-3.5 md:px-8">
        <a href="./index.html" className="flex items-center gap-2.5 lg:hidden">
          <img src="./logo.png" alt="" className="h-6 w-6 rounded-lg object-cover" />
          <span className="text-sm font-semibold">KINGOFSOLOMON</span>
        </a>
        <span className="hidden text-sm text-faint lg:block">Overview</span>
        <div className="flex items-center gap-2.5">
          {/* Saldo $KINGS — hanya muncul kalau sudah punya profil */}
          {profile && (
            <button
              onClick={onProfile}
              className="flex items-center gap-2 rounded-full border border-iris/40 bg-iris/10 px-4 py-2 text-xs font-medium text-iris-bright transition-colors hover:bg-iris/20"
            >
              <Trophy size={13} />
              <span className="tabular-nums">{profile.kings.toLocaleString('en-US')}</span>
              {TICKER}
            </button>
          )}
          <Pill onClick={onSettings} active={hasKey}>
            <KeyRound size={13} />
            {hasKey ? 'Key set' : 'Add API key'}
          </Pill>
          <Pill onClick={onWallet} active={Boolean(walletAddr)}>
            <Wallet size={13} />
            {walletAddr ? shortAddr(walletAddr) : 'Connect wallet'}
          </Pill>
        </div>
      </div>
    </header>
  )
}

function Pill({ children, onClick, active }: {
  children: React.ReactNode; onClick: () => void; active?: boolean
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium backdrop-blur-md transition-colors ${
        active
          ? 'border-iris/50 bg-iris/15 text-iris-bright'
          : 'border-fuchsia-mid/50 bg-fuchsia-mid/10 text-fuchsia-bright hover:border-iris/50 hover:text-iris-bright'
      }`}
    >
      {children}
    </button>
  )
}

function StatCard({ label, value, note, accent }: {
  label: string; value: string; note: string; accent?: boolean
}) {
  return (
    <div className="card p-5">
      <p className="text-xs text-faint">{label}</p>
      <p className={`mt-1.5 text-2xl font-semibold tracking-tight md:text-3xl ${accent ? 'text-gradient' : ''}`}>
        {value}
      </p>
      <p className="mt-1 text-[11px] text-iris-bright">{note}</p>
    </div>
  )
}

function EvidenceStrip({ e }: { e: TokenEvidence }) {
  const m = (n: number | null) =>
    n == null ? '—' : `$${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
  const cells: [string, string][] = [
    ['Token', `${e.name} (${e.symbol})`],
    ['Pool age', e.ageHours == null ? '—' : `${e.ageHours.toFixed(1)} h`],
    ['Liquidity', m(e.liquidityUsd)],
    ['24h volume', m(e.volume24hUsd)],
    ['Market cap', m(e.marketCapUsd)],
  ]
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-5"
    >
      {cells.map(([l, v]) => (
        <div key={l} className="card px-4 py-3.5">
          <p className="text-[10px] text-faint">{l}</p>
          <p className="mt-1 truncate text-sm font-medium">{v}</p>
        </div>
      ))}
    </motion.div>
  )
}

/* ── Recent rulings — panel "Top Models" ala NEXORA ───────────────── */
const VERDICT_META: Record<HistoryEntry['verdict'], { tone: string; bar: string }> = {
  buy: { tone: 'text-verdict-pass', bar: 'bg-verdict-pass' },
  watch: { tone: 'text-iris-bright', bar: 'bg-iris' },
  avoid: { tone: 'text-verdict-fail', bar: 'bg-verdict-fail' },
}

function RecentRulings({ history }: { history: HistoryEntry[] }) {
  const items = history.slice(0, 6)
  return (
    <div id="history-panel" className="card scroll-mt-20 p-5 md:p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-tight">Recent rulings</h2>
        <span className="text-xs text-faint">this browser</span>
      </div>

      {/* Indikator: batang confidence tiap misi, urut waktu */}
      {history.length > 1 && (
        <div className="mt-4 flex h-12 items-end gap-1">
          {history.slice(0, 16).slice().reverse().map((h, i) => (
            <div
              key={`${h.ts}-${i}`}
              title={`${h.symbol} · ${h.verdict} · ${Math.round(h.confidence * 100)}%`}
              className={`flex-1 rounded-t ${VERDICT_META[h.verdict].bar}`}
              style={{ height: `${18 + h.confidence * 82}%`, opacity: 0.85 }}
            />
          ))}
        </div>
      )}

      {items.length === 0 ? (
        <div className="mt-6 space-y-3">
          <p className="text-sm text-muted">
            Nothing judged yet. Paste a token address above and summon the council —
            your rulings will stack up here.
          </p>
          <div className="space-y-2.5 opacity-30" aria-hidden>
            {[72, 55, 38].map((w, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="h-7 w-7 rounded-full bg-white/10" />
                <span className="h-2.5 w-14 rounded bg-white/10" />
                <div className="h-1.5 flex-1 rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-white/25" style={{ width: `${w}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {items.map((h, i) => {
            const meta = VERDICT_META[h.verdict]
            return (
              <div key={`${h.ts}-${i}`} className="flex items-center gap-3">
                <Sigil seed={h.symbol} size={26} state="settled" />
                <span className="w-16 truncate text-xs font-medium">{h.symbol}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    className={`h-full rounded-full ${meta.bar}`}
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.round(h.confidence * 100)}%` }}
                    transition={{ duration: 0.8, delay: i * 0.06, ease: EASE_RITUAL }}
                  />
                </div>
                <span className={`w-14 text-right text-[11px] font-medium capitalize ${meta.tone}`}>
                  {h.verdict}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

/**
 * Indikator donat: komposisi sikap dewan saat ini.
 * Hijau = pass, merah = reject, abu = unsure, sisa cincin = belum masuk.
 */
function ConsensusGauge({ verdicts }: { verdicts: Partial<Record<AgentId, Verdict>> }) {
  const vs = Object.values(verdicts) as Verdict[]
  const total = AGENTS.length
  const counts = { pass: 0, fail: 0, unsure: 0 }
  for (const v of vs) counts[v.stance]++
  const C = 2 * Math.PI * 24
  const seg = (n: number) => (n / total) * C
  const parts: [string, number][] = [
    ['var(--color-verdict-pass)', counts.pass],
    ['var(--color-verdict-fail)', counts.fail],
    ['var(--color-verdict-wait)', counts.unsure],
  ]
  let acc = 0
  const arcs = parts
    .filter(([, n]) => n > 0)
    .map(([color, n]) => {
      const a = { color, len: seg(n), off: acc }
      acc += seg(n)
      return a
    })
  return (
    <div
      className="flex items-center gap-3"
      title={`${counts.pass} pass · ${counts.fail} reject · ${counts.unsure} unsure`}
    >
      <svg width={52} height={52} viewBox="0 0 56 56" className="-rotate-90">
        <circle cx={28} cy={28} r={24} fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth={6} />
        {arcs.map((a, i) => (
          <circle
            key={i}
            cx={28} cy={28} r={24} fill="none"
            stroke={a.color} strokeWidth={6}
            strokeDasharray={`${a.len} ${C - a.len}`}
            strokeDashoffset={-a.off}
          />
        ))}
      </svg>
      <div>
        <p className="text-lg font-semibold leading-none tabular-nums">
          {vs.length}<span className="text-xs text-faint">/{total}</span>
        </p>
        <p className="mt-1 text-[10px] text-faint">verdicts in</p>
      </div>
    </div>
  )
}

const STANCE: Record<Verdict['stance'], { label: string; tone: string; bar: string }> = {
  pass: { label: 'Pass', tone: 'text-verdict-pass', bar: 'bg-verdict-pass' },
  fail: { label: 'Reject', tone: 'text-verdict-fail', bar: 'bg-verdict-fail' },
  unsure: { label: 'Unsure', tone: 'text-verdict-wait', bar: 'bg-verdict-wait' },
}

function AgentCard({ name, title, art, state, verdict, error }: {
  name: string; title: string; art: string; state: SigilState; verdict?: Verdict; error?: string
}) {
  const st = verdict ? STANCE[verdict.stance] : null
  return (
    <div className="rounded-2xl border border-white/10 bg-black/25 p-5 backdrop-blur-md transition-colors hover:border-iris/40">
      <div className="flex items-center gap-3">
        <img src={art} alt="" className="h-11 w-11 shrink-0 rounded-xl border border-white/10 object-cover" />
        <div className="min-w-0">
          <h3 className="text-sm font-semibold tracking-tight text-iris-bright">{name}</h3>
          <p className="truncate text-[11px] text-faint">{title}</p>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {st && <span className={`text-[11px] font-semibold ${st.tone}`}>{st.label}</span>}
          <Sigil seed={name} size={24} state={state} />
        </div>
      </div>

      <AnimatePresence mode="wait">
        {error ? (
          <motion.p key="e" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="mt-4 text-xs leading-relaxed text-verdict-fail">{error}</motion.p>
        ) : verdict && st ? (
          <motion.div key="v" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-4">
            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
              <motion.div
                className={`h-full rounded-full ${st.bar}`}
                initial={{ width: 0 }}
                animate={{ width: `${verdict.confidence * 100}%` }}
                transition={{ duration: 0.9, ease: EASE_RITUAL }}
              />
            </div>
            <p className="mt-3 text-sm font-medium leading-snug">{verdict.headline}</p>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">{verdict.reasoning}</p>
            {verdict.flags.length > 0 && (
              <ul className="mt-2.5 space-y-1">
                {verdict.flags.map((f, i) => (
                  <li key={i} className="flex gap-2 text-[11px] leading-snug text-fuchsia-bright">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-fuchsia-bright" />
                    {f}
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        ) : (
          <motion.div key="w" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="mt-4 flex items-center gap-2 text-xs text-faint">
            {state === 'working' && <Loader2 size={12} className="animate-spin text-iris-bright" />}
            {state === 'working' ? 'Deliberating…' : 'Waiting to be summoned'}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

const VERDICT_TONE: Record<JudgeRuling['verdict'], string> = {
  buy: 'text-verdict-pass', watch: 'text-iris-bright', avoid: 'text-verdict-fail',
}

function Ruling({ r, walletAddr }: { r: JudgeRuling; walletAddr: string | null }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.7, ease: EASE_RITUAL }}
      className="panel mt-6 p-6 md:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <img src="./art/solomon.png" alt="" className="h-12 w-12 rounded-xl border border-white/15 object-cover" />
          <div>
            <p className="text-xs text-faint">Council conclusion — weighed by the king</p>
            <p className={`text-lg font-semibold tracking-tight ${VERDICT_TONE[r.verdict]}`}>
              {r.verdict.charAt(0).toUpperCase() + r.verdict.slice(1)} · {Math.round(r.confidence * 100)}%
            </p>
          </div>
        </div>
        {r.suggestedSol > 0 && (
          <span className="rounded-full border border-white/12 bg-black/30 px-4 py-2 text-sm backdrop-blur-md">
            Suggested size <span className="font-medium">{r.suggestedSol} SOL</span>
          </span>
        )}
      </div>

      <h2 className="mt-6 text-2xl font-semibold leading-snug tracking-tight md:text-3xl">
        {r.headline}
      </h2>
      <p className="mt-3.5 max-w-3xl text-sm leading-relaxed text-muted">{r.rationale}</p>

      <div className="mt-6 rounded-2xl border border-iris/30 bg-black/25 p-5 backdrop-blur-md">
        <p className="text-xs font-medium text-iris-bright">Where they disagreed</p>
        <p className="mt-2 text-sm leading-relaxed text-muted">{r.disagreement}</p>
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-5 border-t border-white/10 pt-6">
        <button
          disabled
          title="Transaction building is not enabled in this build."
          className="flex items-center gap-2 rounded-full border border-white/12 px-7 py-3.5 text-sm font-medium text-faint"
        >
          <Check size={15} />
          Approve {r.suggestedSol > 0 ? `${r.suggestedSol} SOL` : ''}
        </button>
        <p className="text-sm text-faint">
          {walletAddr
            ? 'Signed in your own Phantom. We never hold your key.'
            : 'Connect a wallet to sign. We never hold your key.'}
        </p>
      </div>
    </motion.section>
  )
}

function ProfileModal({ address, onClose, onCreated }: {
  address: string; onClose: () => void; onCreated: (p: Profile) => void
}) {
  const [handle, setHandle] = useState('')
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[55] flex items-center justify-center bg-black/80 p-6 backdrop-blur-md"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 18, opacity: 0, scale: 0.98 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 12, opacity: 0 }}
        transition={{ duration: 0.4, ease: EASE_RITUAL }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl border border-white/12 bg-[#12102b]/95 p-7 backdrop-blur-2xl"
      >
        <div className="flex items-start justify-between gap-6">
          <div className="flex items-center gap-4">
            <Sigil seed={address} size={48} state="working" />
            <div>
              <h2 className="text-xl font-semibold tracking-tight">Create your profile</h2>
              <p className="mt-1 text-xs text-muted">{shortAddr(address)}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-faint transition-colors hover:text-parchment">
            <X size={19} />
          </button>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-muted">
          Your profile tracks the {TICKER} you earn from Court Bounties. Pre-launch these are
          in-app points, tied to this wallet — <span className="text-parchment">not yet tradable</span>.
          At launch they become your {TICKER} allocation.
        </p>

        <div className="mt-6">
          <label className="text-sm font-medium">Handle</label>
          <input
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onCreated(createProfile(address, handle))}
            placeholder={`king_${address.slice(0, 4)}`}
            maxLength={24}
            spellCheck={false}
            className="mt-2.5 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3.5 text-sm outline-none transition-colors placeholder:text-faint focus:border-iris"
          />
        </div>

        <button
          onClick={() => onCreated(createProfile(address, handle))}
          className="btn-primary mt-7 w-full py-3.5 text-sm font-medium"
        >
          Enter the court
        </button>
        <p className="mt-3 text-[11px] leading-relaxed text-faint">
          Points are provisional and settled by a verified snapshot at launch. Stored in this
          browser; connect the same wallet elsewhere to rebuild it.
        </p>
      </motion.div>
    </motion.div>
  )
}

function SettingsModal({ initial, onClose, onSave }: {
  initial: LLMConfig | null; onClose: () => void; onSave: (c: LLMConfig) => void
}) {
  const [provider, setProvider] = useState<LLMConfig['provider']>(initial?.provider ?? 'anthropic')
  const [apiKey, setApiKey] = useState(initial?.apiKey ?? '')
  const [baseUrl, setBaseUrl] = useState(initial?.baseUrl ?? '')
  const [model, setModel] = useState(initial?.model ?? '')
  const canSave = apiKey.trim() && (provider === 'anthropic' || model.trim())

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6 backdrop-blur-md"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 18, opacity: 0, scale: 0.98 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 12, opacity: 0 }}
        transition={{ duration: 0.45, ease: EASE_RITUAL }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-3xl border border-white/12 bg-[#12102b]/90 p-8 backdrop-blur-2xl"
      >
        <div className="flex items-start justify-between gap-6">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Your model key</h2>
            <p className="mt-2.5 text-sm leading-relaxed text-muted">
              Stored in this browser only, sent nowhere except your model provider.
              We have no server to store it on.
            </p>
          </div>
          <button onClick={onClose} className="text-faint transition-colors hover:text-parchment">
            <X size={19} />
          </button>
        </div>

        <div className="mt-8 space-y-5">
          <div>
            <label className="text-sm font-medium">Provider</label>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
              {(['anthropic', 'openai-compatible'] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setProvider(p)}
                  className={`rounded-xl border px-4 py-3 text-sm font-medium transition-colors ${
                    provider === p
                      ? 'border-iris/50 bg-iris/15 text-iris-bright'
                      : 'border-white/10 bg-black/25 text-muted hover:text-parchment'
                  }`}
                >
                  {p === 'anthropic' ? 'Claude' : 'OpenAI-compatible'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium">API key</label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={provider === 'anthropic' ? 'sk-ant-…' : 'sk-…'}
              spellCheck={false}
              autoComplete="off"
              className="mt-2.5 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3.5 text-sm outline-none transition-colors placeholder:text-faint focus:border-iris"
            />
          </div>

          {provider === 'openai-compatible' && (
            <>
              <div className="rounded-xl border border-verdict-pass/30 bg-verdict-pass/[0.07] p-4">
                <p className="text-xs font-semibold text-verdict-pass">Free models — one click</p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted">
                  Get a free key at{' '}
                  <a href="https://openrouter.ai/keys" target="_blank" rel="noreferrer"
                    className="text-iris-bright underline underline-offset-2">openrouter.ai/keys</a>,
                  pick a model below, then paste your key. Zero cost.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {FREE_MODELS.map((fm) => {
                    const on = model === fm.id
                    return (
                      <button
                        key={fm.id}
                        onClick={() => { setBaseUrl(OPENROUTER_BASE); setModel(fm.id) }}
                        title={fm.note}
                        className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                          on
                            ? 'border-iris/60 bg-iris/20 text-iris-bright'
                            : 'border-white/12 bg-black/25 text-muted hover:border-iris/40 hover:text-parchment'
                        }`}
                      >
                        {fm.best && <Sparkles size={11} className="text-verdict-pass" />}
                        {fm.name}
                        {on && <Check size={12} className="text-iris-bright" />}
                      </button>
                    )
                  })}
                </div>
                {model && (
                  <p className="mt-2.5 text-[11px] text-faint">
                    Selected: <span className="font-mono text-muted">{model}</span>
                  </p>
                )}
              </div>

              <details className="text-xs text-faint">
                <summary className="cursor-pointer select-none hover:text-muted">
                  Advanced — custom provider / model
                </summary>
                <div className="mt-3 space-y-4">
                  <div>
                    <label className="text-sm font-medium text-parchment">Base URL</label>
                    <input
                      value={baseUrl}
                      onChange={(e) => setBaseUrl(e.target.value)}
                      placeholder="https://openrouter.ai/api/v1"
                      spellCheck={false}
                      className="mt-2.5 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3.5 text-sm text-parchment outline-none focus:border-iris"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-parchment">Model ID</label>
                    <input
                      value={model}
                      onChange={(e) => setModel(e.target.value)}
                      placeholder="exact model ID from your provider"
                      spellCheck={false}
                      className="mt-2.5 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3.5 text-sm text-parchment outline-none focus:border-iris"
                    />
                  </div>
                </div>
              </details>
            </>
          )}
        </div>

        <button
          onClick={() =>
            canSave &&
            onSave({
              provider,
              apiKey: apiKey.trim(),
              baseUrl: baseUrl.trim() || undefined,
              model: model.trim() || undefined,
            })
          }
          disabled={!canSave}
          className="btn-primary mt-8 w-full py-3.5 text-sm font-medium disabled:opacity-40"
        >
          Save key
        </button>
      </motion.div>
    </motion.div>
  )
}
