export type BreakerState = 'closed' | 'open' | 'half-open'

/** Operational observation only; never acquires a trial or exposes its ownership token. */
export interface CircuitInspection {
  readonly serviceId: string
  readonly upstreamId: string
  readonly enabled: boolean
  readonly state: BreakerState | 'invalid' | 'unavailable'
  readonly localState: BreakerState | 'invalid' | null
  readonly observedAtUnixMs: number | null
  readonly openedAtUnixMs: number | null
  readonly localCacheAgeMs: number | null
  readonly cooldownMs: number | null
  readonly cooldownRemainingMs: number | null
  readonly trialPending: boolean
}

export interface BreakerDecision {
  readonly allow: boolean
  readonly state: BreakerState
  /** Token opaco devolvido em `onResult` para correlacionar a tentativa (ex.: half-open). */
  readonly token?: string
}

/**
 * Circuit breaker por (serviço, upstream). Estado compartilhado no GatewayStore
 * (TTL) para coordenar réplicas sem líder. closed → open (falhas) → half-open
 * (trial após cooldown) → closed/open.
 */
export interface CircuitBreaker {
  beforeCall(serviceId: string, upstreamId: string): Promise<BreakerDecision>
  onResult(serviceId: string, upstreamId: string, ok: boolean, token?: string): Promise<void>
  /** Withdraws a trial without claiming either upstream success or failure. */
  onCancelled(serviceId: string, upstreamId: string, token?: string): Promise<void>
}
