import { Send, MessageCircle, Bot } from 'lucide-react'
import { AGENT_X, SOCIAL } from '../lib/config'

/**
 * Deretan ikon sosial. Hanya menampilkan yang URL-nya sudah diisi di
 * config — tidak ada tombol mati. Ikon X dibuat manual (SVG) karena
 * lucide tidak punya glyph X/Twitter yang pas.
 */

function XIcon({ size = 15 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24h-6.656l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}

export function GithubIcon({ size = 15 }: { size?: number; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden>
      <path d="M12 .5C5.37.5 0 5.87 0 12.5c0 5.3 3.44 9.8 8.21 11.39.6.11.82-.26.82-.58v-2.02c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.5.99.11-.78.42-1.3.76-1.6-2.67-.3-5.47-1.34-5.47-5.95 0-1.31.47-2.39 1.24-3.23-.13-.3-.54-1.52.11-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6.01 0c2.29-1.55 3.3-1.23 3.3-1.23.65 1.66.24 2.88.12 3.18.77.84 1.23 1.92 1.23 3.23 0 4.62-2.81 5.64-5.49 5.94.43.37.82 1.1.82 2.22v3.29c0 .32.21.7.82.58A12.01 12.01 0 0 0 24 12.5C24 5.87 18.63.5 12 .5z" />
    </svg>
  )
}

type Item = { key: string; href: string | null; label: string; node: React.ReactNode }

/** Variasi tampilan: `nav` (ikon kecil di bar) atau `footer` (kartu). */
export function SocialRow({ variant = 'nav' }: { variant?: 'nav' | 'footer' }) {
  const items: Item[] = [
    { key: 'x', href: SOCIAL.x, label: 'X', node: <XIcon /> },
    { key: 'tg', href: SOCIAL.telegram, label: 'Telegram', node: <Send size={15} /> },
    { key: 'gh', href: SOCIAL.github, label: 'GitHub', node: <GithubIcon /> },
    { key: 'dc', href: SOCIAL.discord, label: 'Discord', node: <MessageCircle size={15} /> },
    { key: 'agent', href: AGENT_X, label: 'Agent', node: <Bot size={15} /> },
  ]
  const live = items.filter((i) => i.href)
  if (!live.length) return null

  if (variant === 'footer') {
    return (
      <div className="flex flex-wrap gap-2.5">
        {live.map((i) => (
          <a
            key={i.key}
            href={i.href!}
            target="_blank"
            rel="noreferrer"
            title={i.label === 'Agent' ? 'KingOfSolomon agent' : i.label}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-muted transition-colors hover:border-iris/50 hover:text-iris-bright"
          >
            {i.node}
          </a>
        ))}
      </div>
    )
  }

  return (
    <div className="hidden items-center gap-1.5 sm:flex">
      {live.map((i) => (
        <a
          key={i.key}
          href={i.href!}
          target="_blank"
          rel="noreferrer"
          title={i.label === 'Agent' ? 'KingOfSolomon agent' : i.label}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-white/[0.06] hover:text-iris-bright"
        >
          {i.node}
        </a>
      ))}
    </div>
  )
}
