/**
 * Posse da sala vista pelo processo dono. A posse no banco vale `leaseMs` a partir do momento em
 * que a renovação foi gravada, que é DEPOIS do início do pedido; por isso a sala conta do instante
 * de ANTES do pedido que deu certo, nunca da resposta. Uma renovação em voo por vez: banco
 * pendurado não empilha pedidos, e a sala para de confirmar quando a conta vence.
 */
export class LeaseGuard {
  #renewedAt: number
  #inFlight = false

  constructor(
    private readonly leaseMs: number,
    openedAt: number,
  ) {
    this.#renewedAt = openedAt
  }

  /** Começa uma renovação e devolve o instante do pedido; `null` se já há uma em voo. */
  begin(now: number): number | null {
    if (this.#inFlight) return null
    this.#inFlight = true
    return now
  }

  succeeded(startedAt: number): void {
    this.#inFlight = false
    this.#renewedAt = Math.max(this.#renewedAt, startedAt)
  }

  failed(): void {
    this.#inFlight = false
  }

  /** A posse ainda vale neste instante. */
  fresh(now: number): boolean {
    return now - this.#renewedAt < this.leaseMs
  }
}
