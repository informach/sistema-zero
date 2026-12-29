import { createHash } from 'node:crypto'
import {
  type OwnRegularSessionRequest,
  OwnRegularSessionRequestSchema,
  OwnRegularSessionScopeSchema,
} from '@sistemazero/core/account-session'
import { InstantSchema } from '@sistemazero/core/contracts'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema, TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import { DomainError } from '../shared/errors'

export type RecurringReviewKind = 'list' | 'detail' | 'resolve'
export type RecurringReviewActor = { userId: string; sessionId: string; sessionExpiresAt: string }
export class RecurringReviewAuthorityUnavailableError extends DomainError {
  readonly code = 'RECURRING_REVIEW_AUTHORITY_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir a autoridade atual desta revisão.')
  }
}
export interface RecurringReviewAuthoritySource {
  capture(
    actor: RecurringReviewActor,
    subscriptionId: string | null,
    kind: RecurringReviewKind,
    body: unknown,
  ): Promise<CurrentRecurringReviewAuthority>
}
const binding = (id: string | null, kind: RecurringReviewKind, body: unknown) =>
  createHash('sha256')
    .update(JSON.stringify([id, kind, body]))
    .digest('hex')
/** Local capability, never serialized. Role/SID come from Auth, not JWT role claims. */
export class CurrentRecurringReviewAuthority {
  private closed = false
  private last: number
  private lastMono: number
  private constructor(
    readonly actorId: string,
    private hash: string,
    private target: string | null,
    private kind: RecurringReviewKind,
    readonly validUntil: string,
    private started: number,
    private mono: number,
    private clock: () => number,
  ) {
    this.last = started
    this.lastMono = mono
  }
  static async capture(input: {
    actor: RecurringReviewActor
    subscriptionId: string | null
    kind: RecurringReviewKind
    body: unknown
    clock?: () => number
    read(
      request: OwnRegularSessionRequest,
      remainingMs: number,
      observe: () => number,
    ): Promise<unknown>
  }) {
    const clock = input.clock ?? Date.now,
      start = clock(),
      mono = performance.now()
    if (!Number.isFinite(start)) throw new RecurringReviewAuthorityUnavailableError()
    if (input.subscriptionId !== null) IdentityUuidSchema.parse(input.subscriptionId)
    if ((input.kind === 'list') !== (input.subscriptionId === null))
      throw new ForbiddenError('Alvo de revisão inválido.')
    const request = OwnRegularSessionRequestSchema.parse({
      purpose: 'own_regular_session',
      actor: { userId: input.actor.userId, sessionId: input.actor.sessionId },
    })
    const deadline = Math.min(
      start + 2000,
      Date.parse(InstantSchema.parse(input.actor.sessionExpiresAt)),
    )
    const current = new CurrentRecurringReviewAuthority(
      request.actor.userId,
      binding(input.subscriptionId, input.kind, input.body),
      input.subscriptionId,
      input.kind,
      new Date(deadline).toISOString(),
      start,
      mono,
      clock,
    )
    current.assertCurrent()
    let raw: unknown
    try {
      raw = await input.read(request, current.remainingMs(), () => current.assertCurrent())
    } catch (error) {
      if (error instanceof ForbiddenError) throw error
      throw new RecurringReviewAuthorityUnavailableError()
    }
    const now = current.assertCurrent(),
      parsed = OwnRegularSessionScopeSchema.safeParse(raw)
    if (!parsed.success || JSON.stringify(parsed.data.request) !== JSON.stringify(request))
      throw new RecurringReviewAuthorityUnavailableError()
    if (parsed.data.state !== 'resolved')
      throw new ForbiddenError('Sessão regular atual necessária.')
    const roles = input.kind === 'resolve' ? TEAM_ADMIN_ROLES : TEAM_ROLES
    const currentRole = parsed.data.role
    if (!roles.some((role) => role === currentRole))
      throw new ForbiddenError('Papel atual insuficiente para esta revisão.')
    if (Date.parse(parsed.data.checkedAt) > now)
      throw new RecurringReviewAuthorityUnavailableError()
    const result = new CurrentRecurringReviewAuthority(
      request.actor.userId,
      current.hash,
      input.subscriptionId,
      input.kind,
      new Date(Math.min(deadline, Date.parse(parsed.data.validUntil))).toISOString(),
      start,
      mono,
      clock,
    )
    result.last = now
    result.lastMono = performance.now()
    result.assertCurrent()
    return result
  }
  assertCurrent() {
    const now = this.clock(),
      mono = performance.now()
    if (
      this.closed ||
      !Number.isFinite(now) ||
      now < this.last ||
      mono < this.lastMono ||
      now >= Date.parse(this.validUntil) ||
      mono - this.mono >= Date.parse(this.validUntil) - this.started
    ) {
      this.closed = true
      throw new RecurringReviewAuthorityUnavailableError()
    }
    this.last = now
    this.lastMono = mono
    return now
  }
  remainingMs() {
    const now = this.assertCurrent()
    return Math.max(
      1,
      Math.floor(
        Math.min(
          Date.parse(this.validUntil) - now,
          Date.parse(this.validUntil) - this.started - (this.lastMono - this.mono),
        ),
      ),
    )
  }
  assertTarget(id: string, write = false) {
    this.assertCurrent()
    if (
      (this.kind !== 'list' && this.target !== id) ||
      (write && (this.kind !== 'resolve' || this.target !== id))
    )
      throw new ForbiddenError('A autorização não cobre este efeito.')
  }
  assertFor(id: string | null, kind: RecurringReviewKind, body: unknown) {
    this.assertCurrent()
    if (this.hash !== binding(id, kind, body))
      throw new ForbiddenError('Autorização de outra revisão.')
  }
}
