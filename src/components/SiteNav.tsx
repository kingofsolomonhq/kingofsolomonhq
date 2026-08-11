import { useState } from 'react'
import { motion } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import { CA } from '../lib/config'
import { SocialRow } from './Social'
import { WalletModal } from './WalletModal'
import { EASE_RITUAL } from '../lib/motion'

/**
 * Navbar bersama untuk semua halaman publik (landing / tasks / docs).
 * Semua link adalah HALAMAN — bukan anchor pajangan.
 * "Contract" menunjuk Solscan begitu CA diisi di config; sebelum itu
 * menunjuk penjelasan TBA di Docs (tetap berguna, tidak mati).
 */
export function SiteNav({ active }: { active?: 'home' | 'tasks' | 'docs' }) {
  const links = [
    { label: 'Home', href: './index.html', key: 'home' },
    { label: 'Tasks', href: './tasks.html', key: 'tasks' },
    { label: 'Docs', href: './docs.html', key: 'docs' },
    {
      label: 'Contract',
      href: CA ? `https://solscan.io/token/${CA}` : './docs.html#contract',
      key: 'contract',
      ext: Boolean(CA),
    },
  ]
  return (
    <motion.nav
      initial={{ y: -18, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: EASE_RITUAL }}
      className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#0a0a1c]/55 backdrop-blur-xl"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
        <a href="./index.html" className="flex items-center gap-2.5">
          <img src="./logo.png" alt="" className="h-8 w-8 rounded-lg object-cover" />
          <span className="text-sm font-semibold tracking-tight">KINGOFSOLOMON</span>
        </a>

        <div className="hidden items-center gap-7 md:flex">
          {links.map((l) => (
            <a
              key={l.key}
              href={l.href}
              {...(l.ext ? { target: '_blank', rel: 'noreferrer' } : {})}
              className={`text-[13px] transition-colors ${
                active === l.key
                  ? 'font-semibold text-iris-bright'
                  : 'text-muted hover:text-parchment'
              }`}
            >
              {l.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <SocialRow variant="nav" />
          <LaunchButton />
        </div>
      </div>
    </motion.nav>
  )
}

/** Launch App → pilih wallet Solana dulu, lalu masuk ke app. */
function LaunchButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 rounded-lg bg-iris px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-iris-bright"
      >
        Launch App
        <ArrowRight size={13} />
      </button>
      <WalletModal
        open={open}
        onClose={() => setOpen(false)}
        onConnected={() => { window.location.href = './app.html' }}
      />
    </>
  )
}

/** Footer mini bersama untuk halaman sekunder. */
export function SiteFootMini() {
  return (
    <footer className="border-t border-white/[0.07] bg-[#0d0c24]/85 px-5 py-8 text-center backdrop-blur-xl">
      <p className="text-xs text-faint">
        © 2026 KINGOFSOLOMON · $KINGS on Solana · a research instrument, not financial advice
      </p>
    </footer>
  )
}
