/**
 * SOLOMANCER — Adapter LLM (BYOK / Bring Your Own Key)
 *
 * ATURAN KERAS:
 *   API key milik user. Disimpan di localStorage browser dia sendiri.
 *   Key TIDAK PERNAH dikirim ke server kita — kita memang tidak punya
 *   server. Satu-satunya tujuan key adalah endpoint provider-nya sendiri.
 *   Jangan pernah menambah fetch ke domain kita yang membawa key ini.
 *
 * Panggilan ke Claude dilakukan langsung dari browser, karena itu perlu
 * header `anthropic-dangerous-direct-browser-access`. Namanya menakutkan
 * karena ditujukan untuk mencegah developer membocorkan key MILIKNYA
 * SENDIRI ke publik. Di sini konteksnya terbalik: ini key user, di mesin
 * user. Justru inilah yang membuat arsitektur ini tanpa-server.
 */

export type Provider = 'anthropic' | 'openai-compatible'

export type LLMConfig = {
  provider: Provider
  apiKey: string
  /** Hanya untuk 'openai-compatible' (OpenRouter, Ollama, dsb). */
  baseUrl?: string
  /**
   * Hanya untuk 'openai-compatible': ID model di provider tsb.
   * Wajib diisi — ID model Claude internal kita tidak dikenal di sana.
   * Contoh gratis di OpenRouter: model dengan akhiran ":free".
   */
  model?: string
}

export type LLMRequest = {
  model: string
  system?: string
  messages: { role: 'user' | 'assistant'; content: string }[]
  /** Kalau diisi, jawaban dipaksa cocok dengan JSON Schema ini. */
  schema?: Record<string, unknown>
  effort?: 'low' | 'medium' | 'high' | 'xhigh' | 'max'
  maxTokens?: number
  signal?: AbortSignal
  /** Dipanggil tiap potongan teks masuk — dipakai UI untuk efek mengetik. */
  onDelta?: (chunk: string) => void
}

export class LLMError extends Error {
  constructor(
    message: string,
    readonly kind:
      | 'no-key'
      | 'auth'
      | 'rate-limit'
      | 'refusal'
      | 'network'
      | 'bad-response'
      | 'aborted',
  ) {
    super(message)
    this.name = 'LLMError'
  }
}

// Model bawaan. Orchestrator & judge butuh penalaran terdalam; worker
// tidak — memakai Opus untuk semuanya cuma membakar kredit user.
export const MODELS = {
  orchestrator: 'claude-opus-5',
  judge: 'claude-opus-5',
  worker: 'claude-sonnet-5',
} as const

/**
 * Model GRATIS rekomendasi (OpenRouter, tag ":free").
 * User tinggal klik salah satu di Settings — provider, base URL, dan
 * model ID terisi otomatis, tinggal tempel key OpenRouter.
 *
 * ⚠️ ID model :free di OpenRouter bisa berganti sewaktu-waktu. Kalau
 * satu berhenti bekerja, cek daftar terbaru di
 * openrouter.ai/models?max_price=0 dan perbarui di sini.
 */
export const OPENROUTER_BASE = 'https://openrouter.ai/api/v1'

export type FreeModel = { id: string; name: string; note: string; best?: boolean }

export const FREE_MODELS: FreeModel[] = [
  { id: 'deepseek/deepseek-r1:free', name: 'DeepSeek R1', note: 'Best reasoning — recommended for the judge', best: true },
  { id: 'deepseek/deepseek-chat:free', name: 'DeepSeek V3', note: 'Fast, solid all-rounder' },
  { id: 'meta-llama/llama-3.3-70b-instruct:free', name: 'Llama 3.3 70B', note: 'Reliable, well-tested' },
  { id: 'google/gemini-2.0-flash-exp:free', name: 'Gemini 2.0 Flash', note: 'Very fast, generous limits' },
  { id: 'qwen/qwen-2.5-72b-instruct:free', name: 'Qwen 2.5 72B', note: 'Strong at structured output' },
]

const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages'
const ANTHROPIC_VERSION = '2023-06-01'

// ── Penyimpanan key (khusus browser user) ─────────────────────────────
const KEY_STORAGE = 'solomancer.llm.config'

export function loadConfig(): LLMConfig | null {
  try {
    const raw = localStorage.getItem(KEY_STORAGE)
    if (!raw) return null
    const c = JSON.parse(raw) as LLMConfig
    return c.apiKey ? c : null
  } catch {
    return null
  }
}

export function saveConfig(c: LLMConfig): void {
  localStorage.setItem(KEY_STORAGE, JSON.stringify(c))
}

export function clearConfig(): void {
  localStorage.removeItem(KEY_STORAGE)
}

// ── Panggilan utama ───────────────────────────────────────────────────
export async function callLLM(cfg: LLMConfig, req: LLMRequest): Promise<string> {
  if (!cfg?.apiKey) throw new LLMError('API key belum diisi.', 'no-key')
  return cfg.provider === 'anthropic'
    ? callAnthropic(cfg, req)
    : callOpenAICompatible(cfg, req)
}

async function callAnthropic(cfg: LLMConfig, req: LLMRequest): Promise<string> {
  const body: Record<string, unknown> = {
    model: req.model,
    max_tokens: req.maxTokens ?? 8000,
    messages: req.messages,
    stream: Boolean(req.onDelta),
  }
  if (req.system) body.system = req.system

  const outputConfig: Record<string, unknown> = {}
  if (req.effort) outputConfig.effort = req.effort
  if (req.schema) outputConfig.format = { type: 'json_schema', schema: req.schema }
  if (Object.keys(outputConfig).length) body.output_config = outputConfig

  let res: Response
  try {
    res = await fetch(ANTHROPIC_URL, {
      method: 'POST',
      signal: req.signal,
      headers: {
        'content-type': 'application/json',
        'x-api-key': cfg.apiKey,
        'anthropic-version': ANTHROPIC_VERSION,
        // Wajib untuk panggilan langsung dari browser.
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify(body),
    })
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw new LLMError('Dibatalkan.', 'aborted')
    throw new LLMError('Gagal menghubungi API. Cek koneksi.', 'network')
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    if (res.status === 401) throw new LLMError('API key ditolak.', 'auth')
    if (res.status === 429) throw new LLMError('Kena rate limit provider.', 'rate-limit')
    throw new LLMError(`API error ${res.status}: ${detail.slice(0, 300)}`, 'bad-response')
  }

  return body.stream
    ? readAnthropicStream(res, req.onDelta!)
    : readAnthropicJson(res)
}

async function readAnthropicJson(res: Response): Promise<string> {
  const data = await res.json()
  // Claude Opus 5 punya classifier keamanan: permintaan bisa DITOLAK dengan
  // HTTP 200 dan content kosong. Harus dicek SEBELUM membaca content[0].
  if (data.stop_reason === 'refusal') {
    throw new LLMError(
      `Permintaan ditolak oleh classifier model (${data.stop_details?.category ?? 'tanpa kategori'}).`,
      'refusal',
    )
  }
  const text = (data.content ?? [])
    .filter((b: { type: string }) => b.type === 'text')
    .map((b: { text: string }) => b.text)
    .join('')
  if (!text) throw new LLMError('Model mengembalikan jawaban kosong.', 'bad-response')
  return text
}

async function readAnthropicStream(
  res: Response,
  onDelta: (chunk: string) => void,
): Promise<string> {
  const reader = res.body?.getReader()
  if (!reader) throw new LLMError('Stream tidak tersedia.', 'bad-response')

  const decoder = new TextDecoder()
  let buffer = ''
  let full = ''
  let refused: string | null = null

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })

    // SSE dipisah baris kosong ganda; sisa potongan tetap di buffer.
    const frames = buffer.split('\n\n')
    buffer = frames.pop() ?? ''

    for (const frame of frames) {
      const line = frame.split('\n').find((l) => l.startsWith('data:'))
      if (!line) continue
      const payload = line.slice(5).trim()
      if (!payload || payload === '[DONE]') continue

      let evt: any
      try {
        evt = JSON.parse(payload)
      } catch {
        continue
      }

      if (evt.type === 'content_block_delta' && evt.delta?.type === 'text_delta') {
        full += evt.delta.text
        onDelta(evt.delta.text)
      } else if (evt.type === 'message_delta' && evt.delta?.stop_reason === 'refusal') {
        refused = evt.delta?.stop_details?.category ?? 'tanpa kategori'
      }
    }
  }

  if (refused) throw new LLMError(`Permintaan ditolak oleh classifier model (${refused}).`, 'refusal')
  if (!full) throw new LLMError('Model mengembalikan jawaban kosong.', 'bad-response')
  return full
}

// ── Jalur OpenAI-compatible (OpenRouter / Ollama / lain-lain) ─────────
async function callOpenAICompatible(cfg: LLMConfig, req: LLMRequest): Promise<string> {
  if (!cfg.model?.trim()) {
    throw new LLMError(
      'Set a model ID in Settings for OpenAI-compatible providers (e.g. a ":free" model on OpenRouter).',
      'no-key',
    )
  }
  const url = `${(cfg.baseUrl ?? 'https://openrouter.ai/api/v1').replace(/\/$/, '')}/chat/completions`
  const messages = req.system
    ? [{ role: 'system', content: req.system }, ...req.messages]
    : req.messages

  const res = await fetch(url, {
    method: 'POST',
    signal: req.signal,
    headers: { 'content-type': 'application/json', authorization: `Bearer ${cfg.apiKey}` },
    body: JSON.stringify({
      model: cfg.model,
      messages,
      max_tokens: req.maxTokens ?? 8000,
      ...(req.schema
        ? { response_format: { type: 'json_schema', json_schema: { name: 'out', schema: req.schema } } }
        : {}),
    }),
  })

  if (!res.ok) {
    if (res.status === 401) throw new LLMError('API key ditolak.', 'auth')
    if (res.status === 429) throw new LLMError('Kena rate limit provider.', 'rate-limit')
    throw new LLMError(`API error ${res.status}`, 'bad-response')
  }
  const data = await res.json()
  const text = data.choices?.[0]?.message?.content
  if (!text) throw new LLMError('Model mengembalikan jawaban kosong.', 'bad-response')
  return text
}

/** Panggil LLM dan parse hasilnya sebagai JSON sesuai schema. */
export async function callLLMJson<T>(cfg: LLMConfig, req: LLMRequest): Promise<T> {
  const raw = await callLLM(cfg, req)
  try {
    return JSON.parse(raw) as T
  } catch {
    // Jaring pengaman: sebagian provider membungkus JSON dalam blok kode.
    const m = raw.match(/\{[\s\S]*\}/)
    if (m) return JSON.parse(m[0]) as T
    throw new LLMError('Jawaban model bukan JSON yang valid.', 'bad-response')
  }
}
