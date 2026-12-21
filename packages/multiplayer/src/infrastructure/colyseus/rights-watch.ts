/** Quanto antes do fim do direito a sala começa a reconferir (renovação a tempo não derruba ninguém). */
export const RIGHTS_RECHECK_LEAD_MS = 60_000
/** Intervalo mínimo entre duas reconferências, sempre: prazo curto nunca vira pergunta por segundo. */
export const RIGHTS_RECHECK_RETRY_MS = 15_000

export type RightsVerdict = 'idle' | 'recheck' | 'expired'

/**
 * Os direitos de uma sala aberta (Etapa 5.1), no relógio de parede. Dois instantes distintos:
 * - `accessEnd`, o FIM do direito: nele, sem renovação confirmada, a sala acaba (uma pergunta em
 *   andamento não adia o fim: sem prova, o direito não continua);
 * - `recheckAt`, a próxima reconferência (revogação, reembolso): sem resposta, tenta de novo e a
 *   sala segue até o fim; a negação quem trata é a sala.
 * A janela antes do fim também reconfere, para a renovação chegar a tempo.
 */
export class RightsWatch {
  #end: number | null
  #recheck: number | null
  #lastAttempt: number | null = null
  #inFlight = false
  /** Um aviso pediu reconferência enquanto outra estava em andamento: repete logo depois dela. */
  #demanded = false

  constructor(
    accessEnd: Date | null,
    recheckAt: Date | null,
    private readonly options: { leadMs: number; retryMs: number } = {
      leadMs: RIGHTS_RECHECK_LEAD_MS,
      retryMs: RIGHTS_RECHECK_RETRY_MS,
    },
  ) {
    this.#end = accessEnd === null ? null : accessEnd.getTime()
    this.#recheck = recheckAt === null ? null : recheckAt.getTime()
  }

  get accessEnd(): Date | null {
    return this.#end === null ? null : new Date(this.#end)
  }

  next(wall: number): RightsVerdict {
    if (this.#end !== null && (!Number.isFinite(wall) || wall >= this.#end)) return 'expired'
    if (this.#inFlight || !Number.isFinite(wall)) return 'idle'
    const due = Math.min(
      this.#recheck ?? Number.POSITIVE_INFINITY,
      this.#end === null ? Number.POSITIVE_INFINITY : this.#end - this.options.leadMs,
    )
    if (wall < due) return 'idle'
    if (this.#lastAttempt !== null && wall - this.#lastAttempt < this.options.retryMs) return 'idle'
    return 'recheck'
  }

  begin(wall: number): void {
    this.#inFlight = true
    this.#lastAttempt = wall
  }

  /**
   * Aviso imediato (5.5c): algo pode ter tirado o direito agora. A próxima volta da limpeza
   * reconfere, sem esperar o prazo nem o intervalo mínimo; com uma pergunta em andamento, repete
   * logo depois dela (a resposta em voo pode ser de antes da mudança).
   */
  demand(): void {
    // Sem prazo nem reconferência (prévia da equipe): nada a reconferir, nem com aviso.
    if (this.#end === null && this.#recheck === null && !this.#inFlight) return
    if (this.#inFlight) {
      this.#demanded = true
      return
    }
    this.#recheck = Number.NEGATIVE_INFINITY
    this.#lastAttempt = null
  }

  /** Resposta confirmada (fim e reconferência novos), ou `null` (indisponível: tenta de novo). */
  settle(result: { accessEnd: Date | null; recheckAt: Date | null } | null): void {
    this.#inFlight = false
    if (result) {
      this.#end = result.accessEnd === null ? null : result.accessEnd.getTime()
      this.#recheck = result.recheckAt === null ? null : result.recheckAt.getTime()
    }
    if (this.#demanded) {
      this.#demanded = false
      this.demand()
    }
  }
}
