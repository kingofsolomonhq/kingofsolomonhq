/**
 * SOLOMANCER — Mesin Orchestrator
 *
 * Alur satu misi:
 *   1. Kumpulkan bukti on-chain (tanpa LLM — data mentah)
 *   2. Panggil 4 agent PARALEL, masing-masing menilai secara independen
 *   3. SOLOMON (judge) membaca semua putusan dan memutuskan
 *   4. Hasilnya masuk ke baki persetujuan — pengguna yang menandatangani
 *
 * Semuanya berbasis event supaya UI bisa menampilkan agent bekerja
 * secara langsung, bukan cuma spinner lalu hasil.
 */

import { AGENTS, JUDGE_SCHEMA, JUDGE_SYSTEM, VERDICT_SCHEMA } from './agents'
import type { AgentId, JudgeRuling, Verdict } from './agents'
import { callLLMJson, LLMError, MODELS } from './llm'
import type { LLMConfig } from './llm'
import { fetchTokenEvidence } from './solana'
import type { TokenEvidence } from './solana'

export type MissionEvent =
  | { type: 'evidence:start' }
  | { type: 'evidence:done'; evidence: TokenEvidence }
  | { type: 'agent:start'; agent: AgentId }
  | { type: 'agent:done'; agent: AgentId; verdict: Verdict }
  | { type: 'agent:error'; agent: AgentId; message: string }
  | { type: 'judge:start' }
  | { type: 'judge:done'; ruling: JudgeRuling }
  | { type: 'error'; message: string }

export type MissionResult = {
  evidence: TokenEvidence
  verdicts: Partial<Record<AgentId, Verdict>>
  failures: Partial<Record<AgentId, string>>
  ruling: JudgeRuling
}

const friendly = (e: unknown): string => {
  if (e instanceof LLMError) {
    switch (e.kind) {
      case 'no-key':
        return 'API key belum diisi. Buka Pengaturan dan masukkan key kamu.'
      case 'auth':
        return 'API key ditolak provider. Periksa lagi key-nya.'
      case 'rate-limit':
        return 'Kena rate limit provider. Tunggu sebentar lalu ulangi.'
      case 'refusal':
        return e.message
      default:
        return e.message
    }
  }
  return e instanceof Error ? e.message : 'Terjadi kesalahan tak terduga.'
}

export async function runMission(
  cfg: LLMConfig,
  tokenAddress: string,
  emit: (e: MissionEvent) => void,
  signal?: AbortSignal,
): Promise<MissionResult | null> {
  // ── 1. Bukti ────────────────────────────────────────────────────────
  emit({ type: 'evidence:start' })
  let evidence: TokenEvidence
  try {
    evidence = await fetchTokenEvidence(tokenAddress)
  } catch (e) {
    emit({ type: 'error', message: friendly(e) })
    return null
  }
  emit({ type: 'evidence:done', evidence })

  // ── 2. Empat agent, paralel dan saling buta ────────────────────────
  const verdicts: Partial<Record<AgentId, Verdict>> = {}
  const failures: Partial<Record<AgentId, string>> = {}

  await Promise.all(
    AGENTS.map(async (agent) => {
      emit({ type: 'agent:start', agent: agent.id })
      try {
        const v = await callLLMJson<Verdict>(cfg, {
          model: MODELS.worker,
          system: agent.system,
          messages: [{ role: 'user', content: `BUKTI:\n\n${evidence.brief}` }],
          schema: VERDICT_SCHEMA as unknown as Record<string, unknown>,
          effort: 'medium',
          maxTokens: 2000,
          signal,
        })
        verdicts[agent.id] = v
        emit({ type: 'agent:done', agent: agent.id, verdict: v })
      } catch (e) {
        const msg = friendly(e)
        failures[agent.id] = msg
        emit({ type: 'agent:error', agent: agent.id, message: msg })
      }
    }),
  )

  // Kalau semua agent gagal, tidak ada yang bisa dihakimi.
  if (Object.keys(verdicts).length === 0) {
    emit({ type: 'error', message: 'Semua agent gagal. Periksa API key dan koneksi.' })
    return null
  }

  // ── 3. Putusan akhir ───────────────────────────────────────────────
  emit({ type: 'judge:start' })

  const panel = AGENTS.map((a) => {
    const v = verdicts[a.id]
    if (!v) return `${a.name} (${a.title}): TIDAK MEMBERI PUTUSAN — ${failures[a.id]}`
    return [
      `${a.name} (${a.title})`,
      `  sikap: ${v.stance} | keyakinan: ${v.confidence}`,
      `  ${v.headline}`,
      `  ${v.reasoning}`,
      v.flags.length ? `  peringatan: ${v.flags.join('; ')}` : '  peringatan: tidak ada',
    ].join('\n')
  }).join('\n\n')

  try {
    const ruling = await callLLMJson<JudgeRuling>(cfg, {
      model: MODELS.judge,
      system: JUDGE_SYSTEM,
      messages: [
        {
          role: 'user',
          content: `BUKTI:\n\n${evidence.brief}\n\n─────────\n\nPUTUSAN PARA AGENT:\n\n${panel}`,
        },
      ],
      schema: JUDGE_SCHEMA as unknown as Record<string, unknown>,
      effort: 'high',
      maxTokens: 4000,
      signal,
    })

    // Pagar keamanan yang TIDAK boleh bergantung pada kepatuhan model:
    // kalau ORACLE menolak dengan yakin, "buy" diturunkan jadi "watch".
    const oracle = verdicts.risk
    const guarded =
      ruling.verdict === 'buy' && oracle?.stance === 'fail' && oracle.confidence > 0.6
        ? { ...ruling, verdict: 'watch' as const, suggestedSol: 0 }
        : ruling

    emit({ type: 'judge:done', ruling: guarded })
    return { evidence, verdicts, failures, ruling: guarded }
  } catch (e) {
    emit({ type: 'error', message: friendly(e) })
    return null
  }
}
