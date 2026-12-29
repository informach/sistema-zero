import 'server-only'
import type { AiClient } from '@sistemazero/ai-contracts/client'
import { getEnv } from '../lib/env'
import {
  isHallucinatedTranscript,
  SPOKEN_TEXT_MAX_CHARS,
  type SpokenAudioFormat,
  TRANSCRIBE_KEYWORDS,
  tidyTranscript,
  transcribePrompt,
} from '../lib/voice/transcription'
import { aiClient } from './ai'

/**
 * Transcrição da fala da criança pelo serviço de IA (voz → texto para a equipe, 14/10/2026; desde
 * 05/12/2026 pelo @sistemazero/ai, uso `voice`). A fila padrão é a de antes: `gpt-transcribe` e a
 * reserva `gpt-4o-mini-transcribe`, primeiro direto na OpenAI e depois pelo OpenRouter (com
 * `data_collection: 'deny'`). O 1º modelo recebe o vocabulário em `keywords`; as reservas, no
 * texto do prompt.
 *
 * ⚠️ A voz NUNCA é guardada: os bytes vivem só na memória deste pedido e vão ao serviço num JSON
 * (base64). Nenhum log, erro ou contexto do Sentry leva o áudio, o texto transcrito ou o corpo da
 * resposta: as falhas viram um `reason` fixo.
 */

/** Prazo do pedido inteiro (a fila do serviço cabe dentro dele). */
const DEADLINE_MS = 30_000

export type TranscribeFailure = 'empty' | 'unavailable' | 'timeout' | 'aborted'

/** Falha da transcrição. A mensagem é fixa de propósito: nada do provedor nem da fala. */
export class TranscribeError extends Error {
  constructor(readonly reason: TranscribeFailure) {
    super(`Transcrição falhou: ${reason}`)
    this.name = 'TranscribeError'
  }
}

/** A fala da criança está ligada neste servidor (interruptor + serviço de IA alcançável). */
export function isVoiceInputConfigured(): boolean {
  return getEnv().VOICE_INPUT_ENABLED && aiClient() !== null
}

export interface TranscribeInput {
  audio: Uint8Array
  format: SpokenAudioFormat
  /** Onde a criança está (título da aula e da parte), já limpo. */
  context?: string
  /** O teto do texto (`spokenTextMaxChars`); sem ele, os 1000 de sempre. */
  maxChars?: number
  /** O pedido do navegador: se ele vai embora, a chamada ao serviço para junto. */
  signal?: AbortSignal
}

export interface TranscribeDeps {
  /** Sem ele, o cliente do serviço de IA da env. Os testes passam um falso. */
  client?: AiClient | null
}

/** Transcreve a fala pelo serviço de IA, dentro de um prazo único. */
export async function transcribeSpeech(
  input: TranscribeInput,
  deps: TranscribeDeps = {},
): Promise<{ text: string; model: string }> {
  const client = deps.client === undefined ? aiClient() : deps.client
  if (!client) throw new TranscribeError('unavailable')
  if (input.signal?.aborted) throw new TranscribeError('aborted')
  // Sem copiar os bytes de novo (o áudio já vive em duas cópias neste pedido).
  const audioBase64 = Buffer.from(
    input.audio.buffer,
    input.audio.byteOffset,
    input.audio.byteLength,
  ).toString('base64')
  let result: Awaited<ReturnType<AiClient['transcribe']>>
  try {
    result = await client.transcribe(
      {
        audioBase64,
        format: input.format,
        language: 'pt',
        prompt: transcribePrompt(input.context),
        fallbackPrompt: transcribePrompt(input.context, true),
        keywords: [...TRANSCRIBE_KEYWORDS],
        timeoutMs: DEADLINE_MS,
      },
      input.signal,
    )
  } catch {
    if (input.signal?.aborted) throw new TranscribeError('aborted')
    console.warn('[voz] transcrição falhou', { kind: 'service' })
    throw new TranscribeError('unavailable')
  }
  if (!result.ok) {
    const timedOut = result.attempts.some((a) => a.reason === 'timeout')
    console.warn('[voz] transcrição falhou', {
      kind: result.kind,
      attempts: result.attempts.map((a) => `${a.provider}:${a.model}:${a.reason ?? a.outcome}`),
    })
    throw new TranscribeError(timedOut ? 'timeout' : 'unavailable')
  }
  // Teto POR PADRÃO (1000); só o formulário que pediu o do Pensa recebe mais.
  const text = tidyTranscript(result.text, input.maxChars ?? SPOKEN_TEXT_MAX_CHARS)
  if (!text || isHallucinatedTranscript(text)) throw new TranscribeError('empty')
  return { text, model: `${result.provider}:${result.model}` }
}
