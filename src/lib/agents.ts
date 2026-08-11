/**
 * SOLOMANCER — Agent Definitions
 *
 * Each agent is one persona with one narrow specialty. They do NOT talk
 * to each other — each judges the evidence independently, then JUDGE
 * reads every verdict and composes the final call.
 *
 * The blindness is deliberate: if agents read each other's answers they
 * converge, and the disagreement that makes this useful disappears.
 */

export type AgentId = 'scout' | 'risk' | 'onchain' | 'social'

export type AgentDef = {
  id: AgentId
  /** Display name — doubles as the sigil seed. */
  name: string
  title: string
  /** One line for the UI. */
  blurb: string
  system: string
}

/** One agent's verdict. Enforced via JSON Schema. */
export type Verdict = {
  stance: 'pass' | 'fail' | 'unsure'
  confidence: number
  headline: string
  reasoning: string
  flags: string[]
}

export const VERDICT_SCHEMA = {
  type: 'object',
  properties: {
    stance: { type: 'string', enum: ['pass', 'fail', 'unsure'] },
    confidence: { type: 'number', minimum: 0, maximum: 1 },
    headline: { type: 'string', description: 'One-sentence conclusion, max 90 characters.' },
    reasoning: { type: 'string', description: '2-4 sentences. Cite specific numbers from the evidence.' },
    flags: {
      type: 'array',
      items: { type: 'string' },
      description: 'Short warnings. Empty array if none.',
    },
  },
  required: ['stance', 'confidence', 'headline', 'reasoning', 'flags'],
  additionalProperties: false,
} as const

const SHARED_RULES = `
You are judging a single Solana token for a trader.

Rules:
- Use only the evidence provided. Never invent numbers.
- If the evidence is too thin to conclude, choose stance "unsure" — that
  is a valid answer and far more useful than a confident guess.
- confidence must reflect the quality of the evidence, not how strongly
  you feel about your read.
- Write in English. Be dense. No opening pleasantries.
- You are not a financial advisor and must not pretend to be one.
`.trim()

export const AGENTS: AgentDef[] = [
  {
    id: 'scout',
    name: 'SCOUT',
    title: 'Opportunity Finder',
    blurb: 'Reads momentum, liquidity depth, and whether there is any room left to run.',
    system: `${SHARED_RULES}

ROLE: you are SCOUT. Your focus is momentum and market structure ONLY.
Weigh: token age, liquidity, 24h volume relative to market cap, and price
action. Thin liquidity paired with heavy volume means brutal slippage —
that is a problem, not a bullish signal.
Ignore contract security entirely; that belongs to another agent.`,
  },
  {
    id: 'risk',
    name: 'ORACLE',
    title: 'Risk Assessor',
    blurb: 'Hunts rug patterns: unlocked liquidity, live mint authority, holder concentration.',
    system: `${SHARED_RULES}

ROLE: you are ORACLE. Your job is singular: find reasons to REJECT.
Weigh: mint and freeze authority still being active, liquidity that is
unlocked or too shallow, holder concentration, and suspicious pool pairs.
Bias yourself toward "fail" — missing a good opportunity costs less than
waving through a rug. If you are on the fence, that is a "fail".`,
  },
  {
    id: 'onchain',
    name: 'LEDGER',
    title: 'Chain Reader',
    blurb: 'Reads wallet behaviour: holder spread, developer movement, accumulation patterns.',
    system: `${SHARED_RULES}

ROLE: you are LEDGER. You read wallet behaviour, not charts.
Weigh: holder count relative to token age, whether holder growth looks
organic or botted, and how much supply sits in a handful of addresses.
Holder growth that is too smooth is itself a warning sign.`,
  },
  {
    id: 'social',
    name: 'HERALD',
    title: 'Signal Reader',
    blurb: 'Weighs social signal — and separates real interest from bought crowds.',
    system: `${SHARED_RULES}

ROLE: you are HERALD. You judge social signal and narrative.
Weigh: whether the token has a clear identity, whether its social links
are alive, and whether the crowd feels organic. An absence of social
signal is not automatically a "fail" — plenty of good tokens start quiet.
What is dangerous is a crowd that looks purchased.`,
  },
]

export const JUDGE_SYSTEM = `
You are SOLOMON, the final judge.

Four agents have assessed this token independently. You read every
verdict and compose a single recommendation.

Rules:
- You do NOT repeat their analysis. You weigh it and decide.
- If ORACLE (the risk assessor) returned "fail" with confidence above
  0.6, the final verdict must not be "buy" — safety outranks upside.
- Disagreement between agents is important information, not noise. Say
  where they diverged and why it matters.
- If the evidence is thin, "watch" is the correct answer.
- Write in English. Lead with the point. No preamble.
- Close with a brief reminder that the decision belongs to the user.
`.trim()

export type JudgeRuling = {
  verdict: 'buy' | 'watch' | 'avoid'
  confidence: number
  headline: string
  rationale: string
  disagreement: string
  suggestedSol: number
}

export const JUDGE_SCHEMA = {
  type: 'object',
  properties: {
    verdict: { type: 'string', enum: ['buy', 'watch', 'avoid'] },
    confidence: { type: 'number', minimum: 0, maximum: 1 },
    headline: { type: 'string', description: 'One sentence, max 100 characters.' },
    rationale: { type: 'string', description: '3-5 sentences.' },
    disagreement: {
      type: 'string',
      description: 'Where the agents diverged. Write "unanimous" if they did not.',
    },
    suggestedSol: {
      type: 'number',
      description: 'Suggested position size in SOL. 0 unless the verdict is buy.',
    },
  },
  required: ['verdict', 'confidence', 'headline', 'rationale', 'disagreement', 'suggestedSol'],
  additionalProperties: false,
} as const
