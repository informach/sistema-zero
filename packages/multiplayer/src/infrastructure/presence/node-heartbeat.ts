import {
  NODE_HEARTBEAT_MS,
  type NodeAnnouncement,
  type NodeRegistry,
  type NodeState,
} from './node-registry'

/**
 * O anúncio periódico deste nó (6.6, MP-24). Cada batida relê o estado verdadeiro (salas abertas
 * no Colyseus deste processo, capacidade do pool): depois de o Redis voltar ou de o nó reiniciar,
 * a capacidade livre se reconstrói do que existe, nunca de um contador guardado. Sem anúncio
 * válido no prazo, o nó não está pronto: não abre sala nem recebe admissão nova (o contrato:
 * "admite novas salas só depois de estabilizar o registro"); as salas já abertas seguem.
 */
export class NodeHeartbeat {
  #timer: ReturnType<typeof setInterval> | undefined
  #lastOk = Number.NEGATIVE_INFINITY
  #state: NodeState = 'ready'
  #beating: Promise<boolean> | undefined

  constructor(
    private readonly deps: {
      registry: NodeRegistry
      describe(state: NodeState): Promise<NodeAnnouncement>
      now?: () => number
      intervalMs?: number
      log?: (event: string, details?: Record<string, unknown>) => void
    },
  ) {}

  get state(): NodeState {
    return this.#state
  }

  /** O último anúncio aceito ainda vale (o prazo do registro não passou). */
  get fresh(): boolean {
    const now = (this.deps.now ?? (() => Date.now()))()
    return now - this.#lastOk < this.deps.registry.ttlMs
  }

  /** Uma batida por vez; `true` quando o registro aceitou. */
  beat(): Promise<boolean> {
    this.#beating ??= (async () => {
      const now = this.deps.now ?? (() => Date.now())
      const startedAt = now()
      try {
        await this.deps.registry.announce(await this.deps.describe(this.#state))
        this.#lastOk = startedAt
        return true
      } catch (error) {
        this.deps.log?.('node.announce_failed', {
          name: error instanceof Error ? error.name : 'unknown',
        })
        return false
      }
    })().finally(() => {
      this.#beating = undefined
    })
    return this.#beating
  }

  async start(): Promise<void> {
    await this.beat()
    this.#timer = setInterval(() => void this.beat(), this.deps.intervalMs ?? NODE_HEARTBEAT_MS)
  }

  /** Drenagem: o anúncio passa a `draining` (nenhum nó escolhe este para receber sala). */
  async drain(): Promise<void> {
    this.#state = 'draining'
    await this.#beating
    await this.beat()
  }

  /** Desligamento: sai do registro na hora; nenhuma rota nova chega a este nó. */
  async stop(identity: { node: string; binding: string }): Promise<void> {
    if (this.#timer) clearInterval(this.#timer)
    this.#timer = undefined
    await this.#beating
    await this.deps.registry.withdraw(identity).catch((error: unknown) =>
      this.deps.log?.('node.withdraw_failed', {
        name: error instanceof Error ? error.name : 'unknown',
      }),
    )
  }
}
