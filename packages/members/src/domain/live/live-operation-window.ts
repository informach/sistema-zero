import { LiveUnavailableError } from './live.errors'

/** One original operation window; source observations only narrow it. */
export class LiveOperationWindow {
  private readonly started: number
  private readonly monotonic: number
  private lastMonotonic: number
  private monotonicBudget = 2000
  private sourceCheckedAt: string | null = null
  private last: number
  private deadline: number
  private readonly jwtExpiresAt: number
  private closed = false
  constructor(
    private readonly clock: () => Date,
    jwtExpiresAt: string,
    private readonly monotonicClock: () => number = () => performance.now(),
  ) {
    this.monotonic = this.monotonicClock()
    this.lastMonotonic = this.monotonic
    this.started = this.last = clock().getTime()
    this.jwtExpiresAt = Date.parse(jwtExpiresAt)
    this.deadline = Math.min(this.started + 2000, this.jwtExpiresAt)
    this.monotonicBudget = this.deadline - this.started
    this.assertCurrent()
  }
  get checkedAt() {
    if (!this.sourceCheckedAt) throw new LiveUnavailableError()
    return this.sourceCheckedAt
  }
  get validUntil() {
    return new Date(this.deadline).toISOString()
  }
  get remainingMs() {
    this.assertCurrent()
    return Math.max(
      1,
      Math.ceil(
        Math.min(
          this.deadline - this.last,
          this.monotonicBudget - (this.lastMonotonic - this.monotonic),
        ),
      ),
    )
  }
  assertCurrent(databaseAt?: number) {
    const now = this.clock().getTime(),
      mono = this.monotonicClock()
    if (
      this.closed ||
      ![now, mono, this.monotonic, this.started, this.deadline].every(Number.isFinite) ||
      mono < this.lastMonotonic ||
      now < this.last ||
      now >= this.deadline ||
      mono - this.monotonic >= Math.min(this.monotonicBudget, this.deadline - this.started) ||
      (databaseAt !== undefined && (!Number.isFinite(databaseAt) || databaseAt >= this.deadline))
    ) {
      this.closed = true
      throw new LiveUnavailableError('Não foi possível conferir a autorização atual do encontro.')
    }
    this.last = now
    this.lastMonotonic = mono
    return now
  }
  narrow(proof: { checkedAt?: string; validUntil: string }) {
    const at = this.assertCurrent(),
      until = Date.parse(proof.validUntil)
    if (
      !Number.isFinite(until) ||
      until <= at ||
      until > at + 2000 ||
      (proof.checkedAt !== undefined &&
        (!Number.isFinite(Date.parse(proof.checkedAt)) ||
          Date.parse(proof.checkedAt) > at ||
          until > Date.parse(proof.checkedAt) + 2000))
    ) {
      this.closed = true
      throw new LiveUnavailableError()
    }
    const checked = proof.checkedAt ?? this.sourceCheckedAt
    if (!checked) {
      this.closed = true
      throw new LiveUnavailableError()
    }
    const duration = until - Date.parse(checked)
    if (!Number.isFinite(duration) || duration <= 0) {
      this.closed = true
      throw new LiveUnavailableError()
    }
    this.sourceCheckedAt ??= checked
    // Remote wall clocks may differ. Charge the factual source duration against the
    // ORIGINAL pre-RPC monotonic start; observing a late response never creates a new lease.
    this.monotonicBudget = Math.min(
      this.monotonicBudget,
      duration,
      this.jwtExpiresAt - Date.parse(checked),
    )
    this.deadline = Math.min(
      this.deadline,
      until,
      this.started + this.monotonicBudget,
      Date.parse(this.sourceCheckedAt) + this.monotonicBudget,
    )
    this.assertCurrent()
  }
}
