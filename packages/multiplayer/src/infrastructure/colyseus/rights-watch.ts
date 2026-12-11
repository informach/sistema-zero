/** Quanto antes do prazo a sala começa a reconferir (renovação feita a tempo não derruba ninguém). */
export const RIGHTS_RECHECK_LEAD_MS = 60_000
/** Intervalo entre reconferências sem resposta nova, dentro da janela antes do prazo. */
export const RIGHTS_RECHECK_RETRY_MS = 15_000

export type RightsVerdict = 'idle' | 'recheck' | 'expired'

/**
 * O prazo dos direitos de uma sala aberta (Etapa 5.1), no relógio de parede. Começa a reconferir
 * um minuto antes do prazo, de 15 em 15 segundos; no prazo, sem renovação confirmada, a sala acaba.
 * Uma pergunta em andamento no prazo não adia o fim: sem prova, o direito não continua.
 */
export class RightsWatch {
  #end: number | null
  #lastAttempt: number | null = null
  #inFlight = false

  constructor(
    accessEnd: Date | null,
    private readonly options: { leadMs: number; retryMs: number } = {
      leadMs: RIGHTS_RECHECK_LEAD_MS,
      retryMs: RIGHTS_RECHECK_RETRY_MS,
    },
  ) {
    this.#end = accessEnd === null ? null : accessEnd.getTime()
  }

  get accessEnd(): Date | null {
    return this.#end === null ? null : new Date(this.#end)
  }

  next(wall: number): RightsVerdict {
    if (this.#end === null) return 'idle'
    if (!Number.isFinite(wall) || wall >= this.#end) return 'expired'
    if (this.#inFlight || wall < this.#end - this.options.leadMs) return 'idle'
    if (this.#lastAttempt !== null && wall - this.#lastAttempt < this.options.retryMs) return 'idle'
    return 'recheck'
  }

  begin(wall: number): void {
    this.#inFlight = true
    this.#lastAttempt = wall
  }

  /** Resultado da reconferência: prazo novo, ou `null` (indisponível) para tentar de novo depois. */
  settle(result: { accessEnd: Date | null } | null): void {
    this.#inFlight = false
    if (!result) return
    const end = result.accessEnd === null ? null : result.accessEnd.getTime()
    // Prazo que andou: a janela de reconferência recomeça. O mesmo prazo espera o intervalo.
    if (end !== this.#end) this.#lastAttempt = null
    this.#end = end
  }
}
