/**
 * KINGOFSOLOMON — Court Bounties (sumber tunggal)
 *
 * Dipakai bareng oleh halaman Tasks (landing) dan dashboard (pemilih
 * quest). Satu daftar, tidak ada duplikasi.
 */

import type { LucideIcon } from 'lucide-react'
import { Crown, Megaphone, Bug, Palette, Languages, Flame, Search } from 'lucide-react'

export type TaskTag = 'Starter' | 'Hunter' | 'Creator' | 'Builder'

export type Task = {
  id: string
  icon: LucideIcon
  t: string
  d: string
  reward: number
  tag: TaskTag
  /** Berapa summon yang dibutuhkan untuk memenuhi syarat task ini. */
  needSummons: number
}

export const TASKS: Task[] = [
  { id: 'first-summon', icon: Crown, t: 'First summon', d: 'Run your first council summon on any Solana token and post a screenshot of the ruling.', reward: 50, tag: 'Starter', needSummons: 1 },
  { id: 'judge-five', icon: Search, t: 'Judge five tokens', d: 'Summon the council on 5 different tokens in one day. Post all five rulings in one thread.', reward: 150, tag: 'Starter', needSummons: 5 },
  { id: 'free-route', icon: Crown, t: 'Free-route summon', d: 'Complete a summon using the free OpenRouter route and post the ruling — proof the zero-cost path works.', reward: 75, tag: 'Starter', needSummons: 1 },
  { id: 'full-split', icon: Search, t: 'Full disagreement', d: 'Find a token where the four agents split across pass / reject / unsure. Screenshot the council panel.', reward: 300, tag: 'Starter', needSummons: 1 },

  { id: 'catch-rug', icon: Flame, t: 'Catch a rug', d: 'Post a ruling where ORACLE rejected a token — and it dumped or rugged within 72 hours. Timestamped proof.', reward: 500, tag: 'Hunter', needSummons: 1 },
  { id: 'call-runner', icon: Flame, t: 'Call a runner', d: 'Post a BUY ruling on a token that then did 2x+ within a week. Ruling screenshot + chart proof.', reward: 500, tag: 'Hunter', needSummons: 1 },
  { id: 'trending', icon: Search, t: 'Trending-token verdict', d: 'Summon the council on the day’s trending Solana token and post the ruling while it still trends.', reward: 100, tag: 'Hunter', needSummons: 1 },
  { id: 'digest', icon: Flame, t: 'Disagreement digest', d: 'Weekly thread: 3 tokens where the agents disagreed hardest, and what the king concluded.', reward: 400, tag: 'Hunter', needSummons: 3 },

  { id: 'thread', icon: Megaphone, t: 'Explainer thread', d: 'Write an X thread explaining how the council works. Must include real app screenshots.', reward: 400, tag: 'Creator', needSummons: 1 },
  { id: 'meme', icon: Palette, t: 'Meme the king', d: 'Make an original meme using the king. Top memes get paid; post with the ticker.', reward: 100, tag: 'Creator', needSummons: 0 },
  { id: 'video', icon: Megaphone, t: 'Short-form video', d: 'TikTok / Reel / Short showing a full summon from paste to ruling. 30s+, real app footage.', reward: 600, tag: 'Creator', needSummons: 1 },
  { id: 'translate', icon: Languages, t: 'Translate the docs', d: 'Translate the Docs page to your language and post it as a thread. One reward per language.', reward: 250, tag: 'Creator', needSummons: 0 },

  { id: 'bug', icon: Bug, t: 'Report a real bug', d: 'Find and report a reproducible bug in the app with steps. Confirmed bugs only.', reward: 350, tag: 'Builder', needSummons: 0 },
  { id: 'fifth-agent', icon: Crown, t: 'Design a fifth agent', d: 'Propose a new agent persona: name, mandate, and what evidence it reads. If adopted, you’re paid.', reward: 500, tag: 'Builder', needSummons: 0 },
  { id: 'sec-review', icon: Bug, t: 'Security review', d: 'Serious writeup on the BYOK / non-custodial architecture — holes, hardening, praise where due.', reward: 750, tag: 'Builder', needSummons: 0 },
]

export const TASK_TAGS: TaskTag[] = ['Starter', 'Hunter', 'Creator', 'Builder']

export const TAG_TINT: Record<TaskTag, string> = {
  Starter: 'text-verdict-pass border-verdict-pass/40 bg-verdict-pass/10',
  Hunter: 'text-fuchsia-bright border-fuchsia-mid/40 bg-fuchsia-mid/10',
  Creator: 'text-iris-bright border-iris/40 bg-iris/10',
  Builder: 'text-[#22d3ee] border-[#22d3ee]/40 bg-[#22d3ee]/10',
}

export const getTask = (id: string | null): Task | undefined =>
  id ? TASKS.find((t) => t.id === id) : undefined

// ── Quest aktif + progres (localStorage) ──────────────────────────────
const ACTIVE_KEY = 'kingofsolomon.activeQuest'
const PROGRESS_KEY = 'kingofsolomon.questProgress'

export function loadActiveQuest(): string | null {
  try { return localStorage.getItem(ACTIVE_KEY) } catch { return null }
}
export function saveActiveQuest(id: string | null): void {
  if (id) localStorage.setItem(ACTIVE_KEY, id)
  else localStorage.removeItem(ACTIVE_KEY)
}

/** progres = jumlah summon yang tercatat per task id. */
export function loadProgress(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? '{}') } catch { return {} }
}
export function bumpProgress(id: string): Record<string, number> {
  const p = loadProgress()
  p[id] = (p[id] ?? 0) + 1
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(p))
  return p
}
