import {
  type OwnRegularSessionRequest,
  OwnRegularSessionRequestSchema,
  OwnRegularSessionScopeSchema,
} from '@sistemazero/core/account-session'
import { InstantSchema } from '@sistemazero/core/contracts'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema, TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import { BonusUnavailableError, bonusHash } from './bonus-reconciliation'
import type { BonusFinancialEvidence } from './ports/bonus-reconciliation.port'

export type BonusHumanActor = { userId: string; sessionId: string; sessionExpiresAt: string }
export type BonusAdminOperation = 'read' | 'refresh' | 'payment' | 'settlement' | 'legacy_review'
export interface BonusAdminAuthoritySource {
  capture(
    actor: BonusHumanActor,
    id: string,
    kind: BonusAdminOperation,
    body: unknown,
  ): Promise<CurrentBonusAdminAuthority>
}
/** Local nominal capability. The current Auth role is checked independently from the JWT role. */
export class CurrentBonusAdminAuthority {
  private closed = false
  private last: number
  private lastMonotonic: number
  private constructor(
    readonly actorId: string,
    private readonly binding: string,
    readonly checkedAt: string,
    readonly validUntil: string,
    private readonly start: number,
    private readonly monotonic: number,
    private readonly clock: () => number,
  ) {
    this.last = start
    this.lastMonotonic = monotonic
  }
  static async capture(input: {
    actor: BonusHumanActor
    id: string
    kind: BonusAdminOperation
    body: unknown
    read(request: OwnRegularSessionRequest, remainingMs: number): Promise<unknown>
    clock?: () => number
  }) {
    const clock = input.clock ?? Date.now
    const start = clock()
    const monotonic = performance.now()
    const request = OwnRegularSessionRequestSchema.parse({
      purpose: 'own_regular_session',
      actor: { userId: input.actor.userId, sessionId: input.actor.sessionId },
    })
    IdentityUuidSchema.parse(input.id)
    const expiration = Date.parse(InstantSchema.parse(input.actor.sessionExpiresAt))
    const deadline = Math.min(start + 2000, expiration)
    const binding = bonusHash([input.id, input.kind, input.body])
    if (!Number.isFinite(start) || deadline <= start)
      throw new ForbiddenError('Sessão regular expirada')
    const provisional = new CurrentBonusAdminAuthority(
      request.actor.userId,
      binding,
      new Date(start).toISOString(),
      new Date(deadline).toISOString(),
      start,
      monotonic,
      clock,
    )
    provisional.assertCurrent()
    let raw: unknown
    try {
      raw = await input.read(request, Math.max(1, deadline - provisional.assertCurrent()))
    } catch {
      throw new BonusUnavailableError()
    }
    const observed = provisional.assertCurrent()
    const answer = OwnRegularSessionScopeSchema.safeParse(raw)
    if (!answer.success || JSON.stringify(answer.data.request) !== JSON.stringify(request))
      throw new BonusUnavailableError()
    if (answer.data.state !== 'resolved')
      throw new ForbiddenError('Permissão atual de administrador necessária')
    const frame = answer.data
    if (!TEAM_ADMIN_ROLES.some((role) => role === frame.role))
      throw new ForbiddenError('Permissão atual de administrador necessária')
    if (Date.parse(answer.data.checkedAt) > observed) throw new BonusUnavailableError()
    const authority = new CurrentBonusAdminAuthority(
      request.actor.userId,
      binding,
      new Date(start).toISOString(),
      new Date(Math.min(deadline, Date.parse(answer.data.validUntil))).toISOString(),
      start,
      monotonic,
      clock,
    )
    authority.last = observed
    authority.lastMonotonic = performance.now()
    authority.assertCurrent()
    return authority
  }
  assertCurrent() {
    const now = this.clock()
    const mono = performance.now()
    if (
      this.closed ||
      !Number.isFinite(now) ||
      now < this.last ||
      now >= Date.parse(this.validUntil) ||
      mono < this.lastMonotonic ||
      mono - this.monotonic >= Date.parse(this.validUntil) - this.start
    ) {
      this.closed = true
      throw new BonusUnavailableError()
    }
    this.last = now
    this.lastMonotonic = mono
    return now
  }
  assertFor(actorId: string, id: string, kind: BonusAdminOperation, body: unknown) {
    this.assertCurrent()
    if (actorId !== this.actorId || this.binding !== bonusHash([id, kind, body]))
      throw new ForbiddenError('A autorização pertence a outro ato')
  }
  clip(evidence: BonusFinancialEvidence): BonusFinancialEvidence {
    const current = this
    const until = new Date(
      Math.min(Date.parse(this.validUntil), Date.parse(evidence.validUntil)),
    ).toISOString()
    const checkedAt = new Date(
      Math.min(Date.parse(this.checkedAt), Date.parse(evidence.checkedAt)),
    ).toISOString()
    return {
      facts: evidence.facts,
      checkedAt,
      validUntil: until,
      assertCurrent() {
        const now = current.assertCurrent()
        evidence.assertCurrent()
        if (now >= Date.parse(until)) throw new BonusUnavailableError()
        return now
      },
    }
  }
}
