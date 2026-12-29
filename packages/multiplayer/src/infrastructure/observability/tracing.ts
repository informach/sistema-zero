import { createHmac, randomBytes, randomUUID } from 'node:crypto'

/**
 * Rastros do serviço de salas (MP-54): só uma amostra dos pedidos vira rastro, e o rastro nunca
 * carrega um id de verdade nem um segredo.
 *
 * - **Amostrados:** 5% por padrão; o resto não custa nada além de um sorteio.
 * - **Ids pseudônimos:** sala, perfil e conta saem como `p_` + HMAC com uma chave que nasce com o
 *   processo e nunca sai dele. O mesmo id dá o mesmo pseudônimo dentro do processo (dá para seguir
 *   uma sala num rastro), mas não volta ao id nem casa com outro processo.
 * - **Sem token, consulta nem dado pessoal:** chaves com cara de segredo ou de identidade saem como
 *   `[redacted]`; endereço perde a consulta (`?…`); e-mail no meio do texto também sai.
 */
export const TRACE_SAMPLE_RATE = 0.05

const SENSITIVE_KEY =
  /token|secret|segredo|authori[sz]ation|cookie|password|senha|ticket|bilhete|signature|assinatura|sig$|key|chave|email|e-mail|phone|telefone|name|nome|label|apelido|query|address|endereco|ip$/i
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/g
const URL_QUERY = /(https?:\/\/[^\s?#]+)[?#][^\s]*/gi
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi
const REDACTED = '[redacted]'

/** Os campos do rastro, sem segredo, consulta ou identidade. Ids soltos no texto viram `[id]`. */
export function redact(details: Record<string, unknown>, depth = 0): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(details)) {
    if (SENSITIVE_KEY.test(key)) {
      out[key] = REDACTED
      continue
    }
    if (typeof value === 'string')
      out[key] = value.replace(URL_QUERY, '$1').replace(EMAIL, REDACTED).replace(UUID, '[id]')
    else if (typeof value === 'number' || typeof value === 'boolean' || value === null)
      out[key] = value
    else if (value && typeof value === 'object' && !Array.isArray(value) && depth < 2)
      out[key] = redact(value as Record<string, unknown>, depth + 1)
    else if (value !== undefined) out[key] = REDACTED
  }
  return out
}

export interface TraceSpan {
  /** Termina o trecho com o desfecho e campos (que passam pela redação). */
  end(outcome: string, attributes?: Record<string, unknown>): void
}

export class Tracer {
  readonly #key: Buffer
  readonly #sampleRate: number
  readonly #random: () => number
  readonly #now: () => number
  readonly #emit: (event: string, details: Record<string, unknown>) => void

  constructor(options: {
    emit: (event: string, details: Record<string, unknown>) => void
    sampleRate?: number
    random?: () => number
    now?: () => number
    key?: Buffer
  }) {
    this.#emit = options.emit
    this.#sampleRate = Math.min(1, Math.max(0, options.sampleRate ?? TRACE_SAMPLE_RATE))
    this.#random = options.random ?? Math.random
    this.#now = options.now ?? (() => performance.now())
    this.#key = options.key ?? randomBytes(32)
  }

  /** O pseudônimo estável (neste processo) de um id. */
  pseudonym(id: string): string {
    return `p_${createHmac('sha256', this.#key).update(id.trim().toLowerCase()).digest('base64url').slice(0, 16)}`
  }

  /**
   * Um trecho já medido (a duração veio de quem mediu), se cair na amostra. Mesmas regras: ids só
   * pseudônimos e campos redigidos.
   */
  record(
    name: string,
    input: {
      ids?: Record<string, string | undefined>
      durationMs: number
      outcome: string
      attributes?: Record<string, unknown>
    },
  ): boolean {
    if (!(this.#random() < this.#sampleRate)) return false
    const pseudonyms: Record<string, string> = {}
    for (const [key, value] of Object.entries(input.ids ?? {}))
      if (value) pseudonyms[key] = this.pseudonym(value)
    this.#emit('trace.span', {
      ...redact(input.attributes ?? {}),
      trace: randomUUID().replaceAll('-', '').slice(0, 16),
      span: name,
      outcome: input.outcome,
      durationMs: Math.round(input.durationMs * 100) / 100,
      ids: pseudonyms,
    })
    return true
  }

  /** Começa um trecho, ou `null` quando o pedido não caiu na amostra. */
  start(name: string, ids: Record<string, string | undefined> = {}): TraceSpan | null {
    if (!(this.#random() < this.#sampleRate)) return null
    const trace = randomUUID().replaceAll('-', '').slice(0, 16)
    const startedAt = this.#now()
    const pseudonyms: Record<string, string> = {}
    for (const [key, value] of Object.entries(ids))
      if (value) pseudonyms[key] = this.pseudonym(value)
    let ended = false
    return {
      end: (outcome, attributes = {}) => {
        if (ended) return
        ended = true
        this.#emit('trace.span', {
          ...redact(attributes),
          trace,
          span: name,
          outcome,
          durationMs: Math.round((this.#now() - startedAt) * 100) / 100,
          ids: pseudonyms,
        })
      },
    }
  }
}
