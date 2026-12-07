import { MULTIPLAYER_LIMITS_V1 as limits } from '@sistemazero/core/multiplayer'

/** Balde de fichas: `rate` por segundo, até `burst` guardadas. Relógio injetado (ms). */
export class TokenBucket {
  #tokens: number
  #at: number
  constructor(
    private readonly rate: number,
    private readonly burst: number,
    now: number,
  ) {
    this.#tokens = burst
    this.#at = now
  }
  take(now: number, amount = 1): boolean {
    this.#tokens = Math.min(this.burst, this.#tokens + ((now - this.#at) * this.rate) / 1000)
    this.#at = now
    if (this.#tokens < amount) return false
    this.#tokens -= amount
    return true
  }
}

/**
 * Orçamentos de UMA conexão (MP-18): 30 controles por segundo (rajada de 10), 5 ações ou
 * comandos de sala por segundo (rajada de 5) e mensagens fora do protocolo contadas. O excesso é
 * descartado e contado; só o abuso continuado derruba a conexão.
 */
export class ConnectionBudget {
  readonly #inputs: TokenBucket
  readonly #actions: TokenBucket
  #violations = 0
  #slowSince: number | null = null
  dropped = 0

  constructor(now: number) {
    this.#inputs = new TokenBucket(limits.inputsPerPlayerPerSecond, limits.inputBurst, now)
    this.#actions = new TokenBucket(limits.controlActionsPerSecond, limits.controlActionBurst, now)
  }

  input(now: number): boolean {
    const ok = this.#inputs.take(now)
    if (!ok) this.dropped++
    return ok
  }
  action(now: number): boolean {
    const ok = this.#actions.take(now)
    if (!ok) this.dropped++
    return ok
  }
  /** `true` quando a conexão passou do limite de mensagens fora do protocolo. */
  violation(): boolean {
    this.#violations++
    return this.#violations > MAX_PROTOCOL_VIOLATIONS
  }
  /**
   * A fila de envio da conexão. Acima do teto, a conexão não recebe estado novo (pega o próximo
   * quando esvaziar); lenta por mais de `SLOW_CONNECTION_MS`, sai da sala.
   */
  sendQueue(bufferedBytes: number, now: number): 'ok' | 'skip' | 'drop' {
    if (bufferedBytes <= limits.maxConnectionSendQueueBytes) {
      this.#slowSince = null
      return 'ok'
    }
    this.#slowSince ??= now
    return now - this.#slowSince > SLOW_CONNECTION_MS ? 'drop' : 'skip'
  }
}

export const MAX_PROTOCOL_VIOLATIONS = 20
export const SLOW_CONNECTION_MS = 5_000

/** Saída da sala inteira: 256 KiB/s com rajada de 512 KiB. O que não cabe espera o próximo. */
export class RoomOutputBudget {
  readonly #bucket: TokenBucket
  constructor(now: number) {
    this.#bucket = new TokenBucket(
      limits.roomOutputBytesPerSecond,
      limits.roomOutputBurstBytes,
      now,
    )
  }
  spend(bytes: number, now: number): boolean {
    return this.#bucket.take(now, bytes)
  }
}
