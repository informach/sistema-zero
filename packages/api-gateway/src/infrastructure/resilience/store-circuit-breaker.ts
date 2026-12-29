import { randomUUID } from 'node:crypto'
import type { GatewayStore } from '../../domain/ports/gateway-store.port'
import type {
  BreakerDecision,
  BreakerState,
  CircuitBreaker,
  CircuitInspection,
} from '../../domain/resilience/circuit-breaker.port'
import type { CircuitBreakerConfig } from '../config/gateway-config.schema'

interface StoredState {
  state: BreakerState
  openedAt: number
  /** Token único da tentativa de half-open em curso (correlaciona o `onResult`). */
  trialToken?: string
}

function describeState(raw: unknown): {
  state: Exclude<CircuitInspection['localState'], null>
  openedAtUnixMs: number | null
  trialPending: boolean
} {
  if (raw === null) return { state: 'closed', openedAtUnixMs: null, trialPending: false }
  if (
    raw &&
    typeof raw === 'object' &&
    'state' in raw &&
    'openedAt' in raw &&
    (raw.state === 'closed' || raw.state === 'open' || raw.state === 'half-open') &&
    typeof raw.openedAt === 'number' &&
    Number.isFinite(raw.openedAt)
  )
    return {
      state: raw.state,
      openedAtUnixMs: raw.openedAt,
      trialPending: 'trialToken' in raw && typeof raw.trialToken === 'string',
    }
  return { state: 'invalid', openedAtUnixMs: null, trialPending: false }
}

/**
 * Circuit breaker com estado no `GatewayStore` (compartilhado entre réplicas,
 * com TTL) + cache local curto (~250ms) para tirar o store do hot path. Abre por
 * taxa de falha numa janela; após o cooldown, UMA tentativa de half-open é liberada
 * (gate atômico via `increment` — o chamador cujo `count===1` vence, mesmo entre
 * réplicas); sucesso fecha, falha reabre. Eventualmente consistente entre réplicas.
 *
 * Resiliência: qualquer erro do store é tratado como FAIL-OPEN (permite a chamada)
 * — uma indisponibilidade do backend de estado não pode bloquear todo o tráfego.
 */
export class StoreCircuitBreaker implements CircuitBreaker {
  private readonly cache = new Map<string, { st: StoredState | null; at: number }>()

  constructor(
    private readonly store: GatewayStore,
    private readonly getConfig: (serviceId: string) => CircuitBreakerConfig | undefined,
    private readonly localCacheMs = 250,
    /**
     * Relógio injetável (default `Date.now`). Todas as leituras de tempo do breaker
     * passam por aqui — incluindo o `now` propagado ao store (`increment`/`recordOutcome`) —
     * para que os testes dirijam as transições (cooldown, janela de contagem) por um
     * relógio controlado, sem depender do tempo real (flake sob carga do CI). Em produção
     * é `Date.now`, idêntico ao comportamento anterior.
     */
    private readonly now: () => number = Date.now,
  ) {}

  async inspect(serviceId: string, upstreamId: string): Promise<CircuitInspection> {
    const key = this.stateKey(serviceId, upstreamId),
      cfg = this.getConfig(serviceId)
    const cached = this.cache.get(key)
    let raw: unknown
    let unavailable = false
    try {
      raw = await this.store.get<unknown>(key)
    } catch {
      unavailable = true
    }
    const now = this.now(),
      stored = describeState(raw),
      local = cached ? describeState(cached.st) : null,
      openedAt = stored.openedAtUnixMs,
      cooldown = cfg?.enabled ? cfg.cooldownMs : null
    return {
      serviceId,
      upstreamId,
      enabled: cfg?.enabled === true,
      state: unavailable || !Number.isFinite(now) ? 'unavailable' : stored.state,
      localState: local?.state ?? null,
      observedAtUnixMs: Number.isFinite(now) ? now : null,
      openedAtUnixMs: openedAt,
      localCacheAgeMs: cached && Number.isFinite(now - cached.at) ? now - cached.at : null,
      cooldownMs: cooldown,
      cooldownRemainingMs:
        Number.isFinite(now) && stored.state === 'open' && openedAt !== null && cooldown !== null
          ? Math.max(0, openedAt + cooldown - now)
          : null,
      trialPending: !unavailable && stored.trialPending,
    }
  }

  async beforeCall(serviceId: string, upstreamId: string): Promise<BreakerDecision> {
    const cfg = this.getConfig(serviceId)
    if (!cfg?.enabled) return { allow: true, state: 'closed' }

    const key = this.stateKey(serviceId, upstreamId)
    let st: StoredState | null
    try {
      st = await this.readState(key)
    } catch {
      return { allow: true, state: 'closed' } // fail-open
    }
    const now = this.now()

    if (!st || st.state === 'closed') return { allow: true, state: 'closed' }

    if (st.state === 'open') {
      if (now - st.openedAt < cfg.cooldownMs) return { allow: false, state: 'open' }

      // Cooldown vencido: disputa o ÚNICO slot de tentativa (atômico no store).
      // Só quem incrementar o gate para 1 roda o teste; os demais seguem barrados.
      let won: boolean
      try {
        const hit = await this.store.increment(
          this.trialKey(serviceId, upstreamId),
          cfg.cooldownMs,
          now,
        )
        won = hit.count === 1
      } catch {
        return { allow: true, state: 'closed' } // fail-open
      }
      if (!won) return { allow: false, state: 'open' }

      const token = randomUUID()
      const half: StoredState = { state: 'half-open', openedAt: st.openedAt, trialToken: token }
      try {
        await this.writeState(key, half, cfg.cooldownMs * 2)
      } catch {
        // best-effort: o gate já garante exclusividade; segue com a tentativa.
      }
      return { allow: true, state: 'half-open', token }
    }

    // half-open: a tentativa pertence a quem venceu o gate → barra os demais.
    return { allow: false, state: 'half-open' }
  }

  async onResult(
    serviceId: string,
    upstreamId: string,
    ok: boolean,
    token?: string,
  ): Promise<void> {
    const cfg = this.getConfig(serviceId)
    if (!cfg?.enabled) return
    const key = this.stateKey(serviceId, upstreamId)

    try {
      if (token) {
        await this.settleTrial(serviceId, upstreamId, token, ok ? 'success' : 'failure', cfg)
        return
      }

      // Caminho fechado: contabiliza total/fail ATOMICAMENTE e avalia a taxa.
      const { total, fail } = await this.store.recordOutcome(
        this.countsKey(serviceId, upstreamId),
        ok,
        cfg.cooldownMs,
        this.now(),
      )
      if (total >= cfg.minThroughput && fail / total >= cfg.failureRate) {
        await this.open(key, cfg)
      }
    } catch {
      // best-effort: um soluço do store não pode quebrar o caminho da requisição.
    }
  }

  async onCancelled(serviceId: string, upstreamId: string, token?: string): Promise<void> {
    const cfg = this.getConfig(serviceId)
    if (!cfg?.enabled || !token) return
    try {
      // Keep the original elapsed cooldown: the next request may retry the
      // trial. A disconnected client is not evidence that the service failed.
      await this.settleTrial(serviceId, upstreamId, token, 'cancel', cfg)
    } catch {
      // Best effort like onResult. Store TTL still bounds an abandoned trial.
    }
  }

  private async settleTrial(
    serviceId: string,
    upstreamId: string,
    token: string,
    outcome: 'success' | 'failure' | 'cancel',
    cfg: CircuitBreakerConfig,
  ): Promise<void> {
    const state = this.stateKey(serviceId, upstreamId)
    try {
      await this.store.settleCircuitTrial(
        {
          state,
          gate: this.trialKey(serviceId, upstreamId),
          counts: this.countsKey(serviceId, upstreamId),
        },
        token,
        outcome,
        this.now(),
        cfg.cooldownMs * 2,
      )
    } finally {
      this.cache.delete(state)
    }
  }

  private async open(key: string, cfg: CircuitBreakerConfig): Promise<void> {
    const v: StoredState = { state: 'open', openedAt: this.now() }
    await this.writeState(key, v, cfg.cooldownMs * 2)
  }

  private async readState(key: string): Promise<StoredState | null> {
    const cached = this.cache.get(key)
    const now = this.now()
    if (cached && now - cached.at < this.localCacheMs) return cached.st
    const st = await this.store.get<StoredState>(key)
    this.cache.set(key, { st, at: now })
    return st
  }

  private async writeState(key: string, st: StoredState, ttlMs: number): Promise<void> {
    await this.store.set(key, st, ttlMs)
    this.cache.set(key, { st, at: this.now() })
  }

  private stateKey(s: string, u: string): string {
    return `cb:state:${s}:${u}`
  }
  private countsKey(s: string, u: string): string {
    return `cb:counts:${s}:${u}`
  }
  private trialKey(s: string, u: string): string {
    return `cb:trial:${s}:${u}`
  }
}
