import { AnimatePresence, motion } from 'motion/react'
import { X, Download, Check } from 'lucide-react'
import { EASE_RITUAL } from '../lib/motion'
import { WALLETS, connectTo, isInstalled } from '../lib/wallet'
import type { WalletId } from '../lib/wallet'
import { useState } from 'react'

/**
 * Modal pilih wallet Solana. Menampilkan Phantom / Solflare / Backpack /
 * Glow — yang terpasang bisa langsung connect, yang belum diarahkan ke
 * halaman install. Non-custodial: kita hanya minta publicKey.
 */
export function WalletModal({
  open, onClose, onConnected,
}: {
  open: boolean
  onClose: () => void
  onConnected: (address: string) => void
}) {
  const [busy, setBusy] = useState<WalletId | null>(null)
  const [err, setErr] = useState<string | null>(null)

  const pick = async (id: WalletId) => {
    setErr(null)
    if (!isInstalled(id)) {
      window.open(WALLETS.find((x) => x.id === id)!.install, '_blank', 'noreferrer')
      return
    }
    setBusy(id)
    try {
      onConnected(await connectTo(id))
      onClose()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not connect.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-6 backdrop-blur-md"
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
              <div>
                <h2 className="text-xl font-semibold tracking-tight">Connect a Solana wallet</h2>
                <p className="mt-1.5 text-sm text-muted">
                  Non-custodial — we only read your address. You sign everything yourself.
                </p>
              </div>
              <button onClick={onClose} className="text-faint transition-colors hover:text-parchment">
                <X size={19} />
              </button>
            </div>

            <div className="mt-6 space-y-2.5">
              {WALLETS.map((wm) => {
                const has = isInstalled(wm.id)
                const loading = busy === wm.id
                return (
                  <button
                    key={wm.id}
                    onClick={() => pick(wm.id)}
                    disabled={Boolean(busy)}
                    className="flex w-full items-center gap-4 rounded-2xl border border-white/10 bg-black/25 px-4 py-3.5 text-left transition-colors hover:border-iris/50 disabled:opacity-60"
                  >
                    <span
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold text-black"
                      style={{ background: wm.color }}
                    >
                      {wm.name[0]}
                    </span>
                    <span className="flex-1">
                      <span className="block text-sm font-semibold">{wm.name}</span>
                      <span className="block text-[11px] text-faint">
                        {has ? 'Detected' : 'Not installed'}
                      </span>
                    </span>
                    {loading ? (
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-iris/30 border-t-iris-bright" />
                    ) : has ? (
                      <Check size={16} className="text-verdict-pass" />
                    ) : (
                      <Download size={15} className="text-faint" />
                    )}
                  </button>
                )
              })}
            </div>

            {err && <p className="mt-4 text-sm text-verdict-fail">{err}</p>}

            <p className="mt-5 text-[11px] leading-relaxed text-faint">
              New to Solana? Phantom is the easiest place to start. We never see your seed
              phrase — anything that asks for it is not us.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
