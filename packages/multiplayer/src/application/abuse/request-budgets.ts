/**
 * Orçamentos de pedidos por CONTA e por SALA (MP-55), por cima dos limites da borda. A borda já
 * limita cada rota por pessoa (`multiplayer-routes.ts`, no Redis, entre réplicas) e o socket por IP
 * e por pessoa. Aqui ficam os dois cortes que a borda não enxerga:
 * - a conta inteira (a família com vários perfis soma os pedidos de todos);
 * - a sala (muitas contas batendo na mesma sala: convites, pedidos de lugar, denúncias).
 * O IP do pedido HTTP chega aqui como o do BFF (o pedido passa pelo servidor do Família/Kids), então
 * cortar por IP no serviço puniria todo mundo junto: o corte por IP mora na borda.
 *
 * Balde de fichas na memória do processo: com N réplicas, o teto efetivo é até N vezes maior (é
 * defesa em profundidade, não o limite global). O mapa tem teto de chaves e esquece as mais antigas.
 */
export const REQUEST_BUDGETS = {
  /** Abrir sala: a borda já dá 10/min por perfil. */
  'room.create': { account: { max: 20, windowMs: 10 * 60_000 } },
  /** Reservar lugar e trocar pela conexão (quatro lugares, reconexões e abas). */
  'room.seat': {
    account: { max: 120, windowMs: 60_000 },
    room: { max: 240, windowMs: 60_000 },
  },
  /** Gerar convite. */
  'invitation.issue': {
    account: { max: 30, windowMs: 60 * 60_000 },
    room: { max: 20, windowMs: 60 * 60_000 },
  },
  /**
   * Consultar ou usar um código (a superfície de adivinhação). O código tem 256 bits, então isto
   * não é o que impede adivinhar: corta a varredura barulhenta e o custo no banco.
   */
  'invitation.code': { account: { max: 30, windowMs: 10 * 60_000 } },
  /** Denunciar (o limite diário do serviço continua valendo por denunciante). */
  'room.report': {
    account: { max: 10, windowMs: 60 * 60_000 },
    room: { max: 20, windowMs: 60 * 60_000 },
  },
  /** Decidir, expulsar, cancelar: ações de quem está na sala. */
  'room.moderate': {
    account: { max: 60, windowMs: 60_000 },
    room: { max: 120, windowMs: 60_000 },
  },
} as const

export type BudgetOperation = keyof typeof REQUEST_BUDGETS
const MAX_KEYS = 20_000

interface Bucket {
  tokens: number
  at: number
}

export class RequestBudgets {
  readonly #buckets = new Map<string, Bucket>()

  constructor(private readonly now: () => number = () => Date.now()) {}

  /** `true`: dentro do orçamento (e a ficha foi gasta em todos os cortes); `false`: recusar. */
  take(operation: BudgetOperation, keys: { account?: string; room?: string }): boolean {
    const rule = REQUEST_BUDGETS[operation] as {
      account?: { max: number; windowMs: number }
      room?: { max: number; windowMs: number }
    }
    const at = this.now()
    const cuts: { key: string; max: number; windowMs: number }[] = []
    if (rule.account && keys.account)
      cuts.push({ key: `${operation}|a|${keys.account.toLowerCase()}`, ...rule.account })
    if (rule.room && keys.room)
      cuts.push({ key: `${operation}|r|${keys.room.toLowerCase()}`, ...rule.room })
    // Confere todos antes de gastar: a recusa por sala não come a ficha da conta.
    const buckets = cuts.map((cut) => ({ cut, bucket: this.#refill(cut, at) }))
    if (buckets.some(({ bucket }) => bucket.tokens < 1)) return false
    for (const { cut, bucket } of buckets) {
      bucket.tokens -= 1
      this.#remember(cut.key, bucket)
    }
    return true
  }

  get size(): number {
    return this.#buckets.size
  }

  #refill(cut: { key: string; max: number; windowMs: number }, at: number): Bucket {
    const known = this.#buckets.get(cut.key)
    if (!known) return { tokens: cut.max, at }
    const rate = cut.max / cut.windowMs
    return { tokens: Math.min(cut.max, known.tokens + Math.max(0, at - known.at) * rate), at }
  }

  #remember(key: string, bucket: Bucket) {
    this.#buckets.delete(key)
    this.#buckets.set(key, bucket)
    while (this.#buckets.size > MAX_KEYS) {
      const oldest = this.#buckets.keys().next().value
      if (oldest === undefined) break
      this.#buckets.delete(oldest)
    }
  }
}
