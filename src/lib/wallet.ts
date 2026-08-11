/**
 * SOLOMANCER — Phantom Wallet (non-custodial)
 *
 * ATURAN KERAS:
 *   Kita TIDAK PERNAH menyentuh private key. Kita menyusun transaksi,
 *   Phantom yang menandatangani, pengguna yang menyetujui. Tidak ada
 *   keypair yang dibuat, disimpan, atau dikirim ke mana pun.
 *   Kalau suatu saat ada kode di repo ini yang meminta seed phrase atau
 *   private key, itu bug keamanan — bukan fitur.
 */

export type WalletState = {
  connected: boolean
  address: string | null
}

type PhantomProvider = {
  isPhantom?: boolean
  publicKey: { toString(): string } | null
  connect(opts?: { onlyIfTrusted?: boolean }): Promise<{ publicKey: { toString(): string } }>
  disconnect(): Promise<void>
  signTransaction(tx: unknown): Promise<unknown>
  on(event: string, handler: (...args: any[]) => void): void
}

export function getPhantom(): PhantomProvider | null {
  const w = window as unknown as { phantom?: { solana?: PhantomProvider }; solana?: PhantomProvider }
  const p = w.phantom?.solana ?? w.solana
  return p?.isPhantom ? p : null
}

export const PHANTOM_INSTALL_URL = 'https://phantom.app/download'

/**
 * Dukungan multi-wallet Solana. Semua wallet Solana mengekspos antarmuka
 * yang sama (connect/disconnect/signTransaction), hanya beda lokasi objek
 * di window. Kita deteksi mana yang terpasang lalu connect ke situ.
 */
export type WalletId = 'phantom' | 'solflare' | 'backpack' | 'glow'

export type WalletMeta = {
  id: WalletId
  name: string
  /** Warna aksen untuk ikon di modal. */
  color: string
  install: string
  detect: () => PhantomProvider | null
}

const w = () => window as unknown as Record<string, any>

export const WALLETS: WalletMeta[] = [
  {
    id: 'phantom', name: 'Phantom', color: '#ab9ff2',
    install: 'https://phantom.app/download',
    detect: () => (w().phantom?.solana?.isPhantom ? w().phantom.solana : null),
  },
  {
    id: 'solflare', name: 'Solflare', color: '#fc9738',
    install: 'https://solflare.com/download',
    detect: () => (w().solflare?.isSolflare ? w().solflare : null),
  },
  {
    id: 'backpack', name: 'Backpack', color: '#e33e3f',
    install: 'https://backpack.app/download',
    detect: () => (w().backpack?.isBackpack ? w().backpack : w().xnft?.solana ?? null),
  },
  {
    id: 'glow', name: 'Glow', color: '#9945ff',
    install: 'https://glow.app/download',
    detect: () => (w().glow ?? w().glowSolana ?? null),
  },
]

export function isInstalled(id: WalletId): boolean {
  return Boolean(WALLETS.find((x) => x.id === id)?.detect())
}

/** Connect ke wallet tertentu. Kembalikan alamat publik. */
export async function connectTo(id: WalletId): Promise<string> {
  const meta = WALLETS.find((x) => x.id === id)
  const provider = meta?.detect()
  if (!provider) {
    throw new WalletError(
      `${meta?.name ?? 'Wallet'} is not installed. Install it, then reload the page.`,
      'not-installed',
    )
  }
  try {
    const { publicKey } = await provider.connect()
    return publicKey.toString()
  } catch (e) {
    if ((e as { code?: number })?.code === 4001) {
      throw new WalletError('Connection cancelled.', 'rejected')
    }
    throw new WalletError(`Could not connect to ${meta?.name}.`, 'failed')
  }
}

export class WalletError extends Error {
  constructor(message: string, readonly kind: 'not-installed' | 'rejected' | 'failed') {
    super(message)
    this.name = 'WalletError'
  }
}

export async function connect(): Promise<string> {
  const p = getPhantom()
  if (!p) {
    throw new WalletError(
      'Phantom tidak terdeteksi. Pasang ekstensinya dulu, lalu muat ulang halaman.',
      'not-installed',
    )
  }
  try {
    const { publicKey } = await p.connect()
    return publicKey.toString()
  } catch (e) {
    // Phantom mengembalikan kode 4001 kalau pengguna menolak di popup.
    if ((e as { code?: number })?.code === 4001) {
      throw new WalletError('Koneksi dibatalkan.', 'rejected')
    }
    throw new WalletError('Gagal menyambung ke Phantom.', 'failed')
  }
}

/** Sambung ulang diam-diam kalau situs ini sudah pernah disetujui. */
export async function reconnectSilently(): Promise<string | null> {
  const p = getPhantom()
  if (!p) return null
  try {
    const { publicKey } = await p.connect({ onlyIfTrusted: true })
    return publicKey.toString()
  } catch {
    return null
  }
}

export async function disconnect(): Promise<void> {
  await getPhantom()?.disconnect()
}

export function onAccountChange(cb: (address: string | null) => void): void {
  getPhantom()?.on('accountChanged', (pk: { toString(): string } | null) => {
    cb(pk ? pk.toString() : null)
  })
}

export const shortAddress = (a: string): string => `${a.slice(0, 4)}…${a.slice(-4)}`
