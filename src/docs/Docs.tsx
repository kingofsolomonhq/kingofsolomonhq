import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Copy, Check, ExternalLink } from 'lucide-react'
import { Atmosphere } from '../components/Atmosphere'
import { SiteNav, SiteFootMini } from '../components/SiteNav'
import { EASE_RITUAL } from '../lib/motion'
import { CA, TICKER } from '../lib/config'

/**
 * DOCS / WHITEPAPER — satu halaman, jujur, tanpa angka karangan.
 * Bagian #contract menampilkan CA dari config (atau status TBA).
 */

const TOC = [
  ['overview', 'Overview'],
  ['council', 'How the council works'],
  ['custody', 'Custody & architecture'],
  ['economy', 'Profile & the points economy'],
  ['token', `The ${TICKER} token`],
  ['contract', 'Smart contract'],
  ['bounties', 'Bounty program'],
  ['roadmap', 'Roadmap'],
  ['disclaimer', 'Disclaimer'],
] as const

export function Docs() {
  return (
    <main className="relative min-h-screen overflow-x-clip text-parchment">
      <Atmosphere />
      <div className="relative z-10">
        <SiteNav active="docs" />

        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 lg:grid-cols-[13rem_1fr]">
          {/* TOC kiri — link hidup ke tiap bagian */}
          <aside className="sticky top-20 hidden h-fit lg:block">
            <p className="text-[10px] font-semibold tracking-[0.2em] text-faint">WHITEPAPER v1</p>
            <nav className="mt-4 space-y-2">
              {TOC.map(([id, label]) => (
                <a key={id} href={`#${id}`}
                  className="block text-[13px] text-muted transition-colors hover:text-iris-bright">
                  {label}
                </a>
              ))}
            </nav>
          </aside>

          <div className="min-w-0 space-y-14">
            <Fade>
              <div className="flex items-center gap-5">
                <img src="./logo.png" alt="" className="h-16 w-16 rounded-2xl border border-white/15 object-cover" />
                <div>
                  <h1 className="text-3xl font-bold tracking-[-0.02em]">KINGOFSOLOMON Docs</h1>
                  <p className="mt-1 text-sm text-muted">The whitepaper, kept short enough to actually read.</p>
                </div>
              </div>
            </Fade>

            <Doc id="overview" title="Overview">
              <p>
                KINGOFSOLOMON is an AI agent orchestrator for Solana. Four specialised agents judge
                any token independently — blind to each other — and a fifth, the king, weighs their
                verdicts into one conclusion. The human stays the final judge: nothing touches the
                chain until you sign it in your own Phantom.
              </p>
              <p>
                The product ships as pure static files. There is no backend, no database, and no
                account system — by design, not by shortcut.
              </p>
            </Doc>

            <Doc id="council" title="How the council works">
              <ol className="list-decimal space-y-2.5 pl-5">
                <li><b>Evidence first.</b> Liquidity, pool age, volume, transactions and social links are pulled raw from public Solana data before any model runs.</li>
                <li><b>Four blind agents.</b> SCOUT (momentum), ORACLE (rug risk — biased to reject), LEDGER (wallet behaviour) and HERALD (social signal) each judge the same evidence in parallel. They never see each other's answers; blindness is what preserves genuine disagreement.</li>
                <li><b>The king weighs.</b> SOLOMON reads all four verdicts, resolves the conflict, and returns one conclusion: buy, watch, or avoid — plus exactly where the agents disagreed. A hard-coded guard means a confident ORACLE rejection can never produce a buy.</li>
                <li><b>You strike the gavel.</b> The conclusion lands in a tray. Signing happens in your wallet, or not at all.</li>
              </ol>
            </Doc>

            <Doc id="custody" title="Custody & architecture">
              <ul className="list-disc space-y-2.5 pl-5">
                <li><b>Bring your own key.</b> Your model API key lives in your browser's localStorage and travels only to your model provider. A free route exists via OpenRouter's <code className="rounded bg-black/40 px-1.5 py-0.5 text-xs">:free</code> community models.</li>
                <li><b>Non-custodial.</b> We never see a seed phrase or private key. Agents compose; Phantom signs; you approve.</li>
                <li><b>No server to breach.</b> Static files only. Ruling history stays in your browser. We collect no analytics and run no tracking.</li>
                <li><b>Honest failure modes.</b> Agents can be wrong, and occasionally confidently wrong. The product's answer is disagreement made visible — not manufactured certainty.</li>
              </ul>
            </Doc>

            <Doc id="economy" title="Profile & the points economy">
              <p>The court runs on a simple loop, and it is the same one whether you are here to research or to earn:</p>
              <ol className="list-decimal space-y-2.5 pl-5">
                <li><b>Connect a Solana wallet.</b> Phantom, Solflare, Backpack or Glow — non-custodial, we only read your address.</li>
                <li><b>Create a profile.</b> It is tied to your wallet and holds the {TICKER} you earn.</li>
                <li><b>Use the agent to complete bounties.</b> Every Court Bounty is done inside the app; your rulings are the proof.</li>
                <li><b>Earn {TICKER}.</b> When a bounty’s criteria are met, you claim its reward to your profile balance.</li>
              </ol>
              <p className="mt-3">
                <b>Before launch, {TICKER} is an in-app points balance</b> — earned by working with the council, used to
                transact and unlock features here, and <b>not yet tradable</b>. It represents your standing in the court,
                not a market asset.
              </p>
              <p>
                <b>At launch, those points become your {TICKER} allocation on Solana.</b> From that moment {TICKER} is a real
                token: only holders can use it and trade it, and it settles on-chain like any other Solana asset.
              </p>
              <div className="mt-3 rounded-xl border border-white/10 bg-black/25 p-4 text-xs leading-relaxed text-faint">
                <b className="text-muted">Honest note.</b> This site has no server, so pre-launch balances are recorded
                per wallet in your browser and are <b>provisional</b>. Final {TICKER} allocation is fixed by a verified
                snapshot at launch — abusive or botted balances are excluded. Points are a reward for using and improving
                the product; they are not an investment and confer no rights until the token exists.
              </div>
            </Doc>

            <Doc id="token" title={`The ${TICKER} token`}>
              <ul className="list-disc space-y-2.5 pl-5">
                <li><b>Ticker:</b> {TICKER} on Solana.</li>
                <li><b>Launch:</b> Wednesday, 12 August 2026, 16:00 UTC.</li>
                <li><b>Utility:</b> pre-launch, an in-app points balance earned from bounties and used to transact here; post-launch, a tradable Solana token only holders can use, plus community governance of the council.</li>
                <li><b>Final tokenomics</b> (supply, allocations, pool) are published at launch alongside the contract address. Anything circulating before that moment is not from us.</li>
              </ul>
            </Doc>

            <Doc id="contract" title="Smart contract">
              <ContractBox />
            </Doc>

            <Doc id="bounties" title="Bounty program">
              <p>
                The <a href="./tasks.html" className="text-iris-bright underline underline-offset-4 hover:text-iris-glow">Court Bounties</a> page
                lists tasks paid in {TICKER} — from first summons to rug-catches to security review.
                Two rules hold everywhere: the work must be done <b>using the app</b> (rulings are
                the receipt), and rewards are paid from the community allocation <b>after launch</b>,
                verified manually. No automatic claims exist, because no server exists.
              </p>
            </Doc>

            <Doc id="roadmap" title="Roadmap">
              <ul className="list-disc space-y-2.5 pl-5">
                <li><b>Now — v1:</b> the council, BYOK, free route, ruling history, this site.</li>
                <li><b>v1.1:</b> transaction building — the Approve button wires a real swap into Phantom.</li>
                <li><b>v1.2:</b> more evidence sources (holder distribution, authority checks) feeding ORACLE and LEDGER.</li>
                <li><b>v2:</b> community-designed agents joining the council via {TICKER} votes.</li>
              </ul>
              <p className="mt-3 text-xs text-faint">Order may shift; scope is honest rather than padded.</p>
            </Doc>

            <Doc id="disclaimer" title="Disclaimer">
              <p className="text-sm leading-relaxed text-muted">
                KINGOFSOLOMON is a research instrument. Its output can be wrong. Nothing on this
                site or in the app is financial advice, and {TICKER} is a utility and community
                token, not an investment product. Verify everything yourself before signing
                anything — that is the entire point of the product.
              </p>
            </Doc>
          </div>
        </div>

        <SiteFootMini />
      </div>
    </main>
  )
}

/** Kotak CA: tampil + copy + link Solscan saat sudah diisi; TBA sebelum itu. */
function ContractBox() {
  const [copied, setCopied] = useState(false)
  if (!CA) {
    return (
      <div className="rounded-2xl border border-fuchsia-mid/40 bg-fuchsia-mid/[0.08] p-5">
        <p className="text-sm font-semibold text-fuchsia-bright">Not deployed yet — TBA</p>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          The contract address is revealed here and in the landing-page hero at launch,
          12 August 2026, 16:00 UTC. <b>Any address circulating before then is fake.</b>
        </p>
      </div>
    )
  }
  const addr: string = CA
  return (
    <div className="rounded-2xl border border-iris/40 bg-iris/[0.08] p-5">
      <p className="text-xs text-faint">Token contract ({TICKER})</p>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <code className="break-all rounded-lg bg-black/40 px-3 py-2 text-xs">{addr}</code>
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(addr)
              setCopied(true)
              setTimeout(() => setCopied(false), 1500)
            } catch { /* abaikan */ }
          }}
          className="flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs transition-colors hover:border-iris/50"
        >
          {copied ? <Check size={13} className="text-verdict-pass" /> : <Copy size={13} />}
          Copy
        </button>
        <a
          href={`https://solscan.io/token/${addr}`}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1.5 rounded-lg bg-iris px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-iris-bright"
        >
          <ExternalLink size={13} />
          View on Solscan
        </a>
      </div>
    </div>
  )
}

function Doc({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <Fade>
      <section id={id} className="scroll-mt-24">
        <h2 className="text-xl font-bold tracking-tight">{title}</h2>
        <div className="mt-4 space-y-3 text-sm leading-relaxed text-muted">{children}</div>
      </section>
    </Fade>
  )
}

function Fade({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay, ease: EASE_RITUAL }}
    >
      {children}
    </motion.div>
  )
}
