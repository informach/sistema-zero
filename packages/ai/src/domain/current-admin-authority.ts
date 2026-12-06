import { createHash } from 'node:crypto'
import {
  type OwnRegularSessionRequest,
  OwnRegularSessionRequestSchema,
  OwnRegularSessionScopeSchema,
} from '@sistemazero/core/account-session'
import { InstantSchema } from '@sistemazero/core/contracts'
import { DomainError } from '@sistemazero/core/errors'
import { ForbiddenError } from '@sistemazero/core/http'
import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'

export type AiAdminOperation = 'settings_read' | 'spend_read' | 'settings_write'
export type AiAdminActor = { userId: string; sessionId: string; sessionExpiresAt: string }
export class AiAdminAuthorityUnavailableError extends DomainError {
  readonly code = 'AI_ADMIN_AUTHORITY_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir a sessão atual da equipe. Tente novamente.')
  }
}
export interface AiAdminAuthoritySource {
  capture(
    actor: AiAdminActor,
    operation: AiAdminOperation,
    command: unknown,
  ): Promise<CurrentAiAdminAuthority>
}
const binding = (operation: AiAdminOperation, command: unknown) =>
  createHash('sha256')
    .update(JSON.stringify([operation, command]))
    .digest('hex')

/** Local nominal evidence of the existing Auth identity. It grants only this AI operation. */
export class CurrentAiAdminAuthority {
  private closed = false
  private last: number
  private lastMono: number
  private constructor(
    readonly actorId: string,
    private hash: string,
    readonly validUntil: string,
    private start: number,
    private mono: number,
    private clock: () => number,
  ) {
    this.last = start
    this.lastMono = mono
  }
  static async capture(input: {
    actor: AiAdminActor
    operation: AiAdminOperation
    command: unknown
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
    const request = OwnRegularSessionRequestSchema.safeParse({
      purpose: 'own_regular_session',
      actor: { userId: input.actor.userId, sessionId: input.actor.sessionId },
    })
    const expiry = InstantSchema.safeParse(input.actor.sessionExpiresAt)
    if (!request.success || !expiry.success)
      throw new ForbiddenError('Use a própria sessão regular da equipe.')
    const deadline = Math.min(start + 2000, Date.parse(expiry.data))
    if (!Number.isFinite(start) || deadline <= start) throw new AiAdminAuthorityUnavailableError()
    const original = new CurrentAiAdminAuthority(
      request.data.actor.userId,
      binding(input.operation, input.command),
      new Date(deadline).toISOString(),
      start,
      mono,
      clock,
    )
    let raw: unknown
    try {
      raw = await input.read(request.data, original.remainingMs(), () => original.assertCurrent())
    } catch {
      throw new AiAdminAuthorityUnavailableError()
    }
    const observed = original.assertCurrent(),
      answer = OwnRegularSessionScopeSchema.safeParse(raw)
    if (!answer.success || JSON.stringify(answer.data.request) !== JSON.stringify(request.data))
      throw new AiAdminAuthorityUnavailableError()
    if (answer.data.state === 'denied') throw new ForbiddenError('Sessão regular atual necessária.')
    const frame = answer.data
    const roles = input.operation === 'settings_write' ? TEAM_ADMIN_ROLES : TEAM_ROLES
    if (!roles.some((role) => role === frame.role))
      throw new ForbiddenError('Papel atual insuficiente para esta operação de IA.')
    if (Date.parse(frame.checkedAt) > observed) throw new AiAdminAuthorityUnavailableError()
    const authority = new CurrentAiAdminAuthority(
      request.data.actor.userId,
      original.hash,
      new Date(Math.min(deadline, Date.parse(frame.validUntil))).toISOString(),
      start,
      mono,
      clock,
    )
    authority.last = observed
    authority.lastMono = performance.now()
    authority.assertCurrent()
    return authority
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
      mono - this.mono >= Date.parse(this.validUntil) - this.start
    ) {
      this.closed = true
      throw new AiAdminAuthorityUnavailableError()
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
          Date.parse(this.validUntil) - this.start - (this.lastMono - this.mono),
        ),
      ),
    )
  }
  assertFor(operation: AiAdminOperation, command: unknown, actorId = this.actorId) {
    this.assertCurrent()
    if (actorId !== this.actorId || this.hash !== binding(operation, command))
      throw new ForbiddenError('A sessão conferida pertence a outra operação.')
  }
}
