import { randomUUID } from 'node:crypto'
import { InstantSchema } from '@sistemazero/core/contracts'
import { canonicalJson } from '@sistemazero/core/creations'
import { DomainError } from '@sistemazero/core/errors'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import {
  IdentityUuidSchema,
  isTeachingRole,
  isTeamRole,
  TEAM_ADMIN_ROLES,
} from '@sistemazero/core/identity'
import { sha256Hex } from '@sistemazero/core/security'
import {
  canonicalTeamOperationAuthority,
  TEAM_OPERATION_AUTHORITY_MAX,
  type TeamOperationAuthority,
  TeamOperationAuthorityRequestSchema,
  TeamOperationAuthoritySchema,
} from '@sistemazero/core/team-operations/authority'
import type { Actor } from '../../application/actor'
import type { TeamAuthorityPort } from '../ports/team-authority.port'

export class TeamAuthorityUnavailableError extends DomainError {
  readonly code = 'TEAM_AUTHORITY_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir quem pode cuidar dos itens. Tente novamente.')
  }
}
/** Autoridade privada atual da operação. Não persiste papel/SID e não confere ACL de um caso. */
export class TeamOperationContext {
  #actor: Actor
  #candidates = new Map<string, TeamOperationAuthority['candidates'][number]>()
  #current: () => number
  #until: () => number
  private constructor(
    actor: Actor,
    candidates: TeamOperationAuthority['candidates'],
    current: () => number,
    until: () => number,
  ) {
    this.#actor = actor
    for (const candidate of candidates) this.#candidates.set(candidate.userId, candidate)
    this.#current = current
    this.#until = until
    this.assertCurrent()
  }
  static async resolve(
    actor: Actor,
    ids: readonly string[],
    port: TeamAuthorityPort | undefined,
    clock: () => Date,
  ) {
    const sid = IdentityUuidSchema.safeParse(actor.regularSessionId),
      jwtEnd = InstantSchema.safeParse(actor.sessionExpiresAt)
    if (!sid.success || !jwtEnd.success)
      throw new UnauthorizedError('Renove sua sessão própria da equipe.')
    if (!port) throw new TeamAuthorityUnavailableError()
    const started = clock().getTime(),
      userId = IdentityUuidSchema.parse(actor.userId),
      targets = [...new Set(ids.map((id) => IdentityUuidSchema.parse(id)))].sort()
    let deadline = Math.min(started + 2000, Date.parse(jwtEnd.data)),
      last = started,
      closed = false
    const current = () => {
        const at = clock().getTime()
        if (
          closed ||
          ![started, at, deadline].every(Number.isFinite) ||
          at < last ||
          at >= deadline
        ) {
          closed = true
          throw new TeamAuthorityUnavailableError()
        }
        last = at
        return at
      },
      observer = () => new Date(current()),
      candidates: TeamOperationAuthority['candidates'] = []
    let operator: Extract<TeamOperationAuthority['operator'], { state: 'resolved' }> | null = null
    try {
      current()
      for (
        let offset = 0;
        offset < Math.max(1, targets.length);
        offset += TEAM_OPERATION_AUTHORITY_MAX
      ) {
        const request = TeamOperationAuthorityRequestSchema.parse({
            purpose: 'team_operation_authority_v1',
            operationId: randomUUID(),
            actor: { userId, sessionId: sid.data },
            candidateIds: targets.slice(offset, offset + TEAM_OPERATION_AUTHORITY_MAX),
            window: {
              checkedAt: new Date(started).toISOString(),
              validUntil: new Date(deadline).toISOString(),
              sessionExpiresAt: jwtEnd.data,
            },
          }),
          frame = TeamOperationAuthoritySchema.parse(
            await port.read(request, { deadline, clock: observer }),
          )
        current()
        const { snapshotHash, ...payload } = frame
        if (
          canonicalJson(frame.request) !== canonicalJson(request) ||
          snapshotHash !== sha256Hex(canonicalTeamOperationAuthority(payload)) ||
          Date.parse(frame.checkedAt) > current()
        )
          throw new TeamAuthorityUnavailableError()
        deadline = Math.min(deadline, Date.parse(frame.validUntil))
        current()
        if (frame.operator.state === 'denied')
          throw new ForbiddenError('Sua sessão atual não pode operar as filas da equipe.')
        if (
          operator &&
          (operator.role !== frame.operator.role ||
            operator.userVersion !== frame.operator.userVersion)
        )
          throw new TeamAuthorityUnavailableError()
        operator = frame.operator
        candidates.push(...frame.candidates)
      }
      if (!operator) throw new TeamAuthorityUnavailableError()
      return new TeamOperationContext(
        { ...actor, userId, role: operator.role, status: 'active' },
        candidates,
        current,
        () => deadline,
      )
    } catch (error) {
      closed = true
      if (error instanceof ForbiddenError) throw error
      throw new TeamAuthorityUnavailableError()
    }
  }
  assertCurrent() {
    return this.#current()
  }
  get validUntil() {
    this.assertCurrent()
    return this.#until()
  }
  get actor() {
    this.assertCurrent()
    return { ...this.#actor }
  }
  eligibleMember(userId: string) {
    this.assertCurrent()
    const fact = this.#candidates.get(userId)
    return fact?.state === 'observed' && fact.active && isTeachingRole(fact.role)
  }
  eligible(userId: string, protectedCase: boolean) {
    this.assertCurrent()
    const fact = this.#candidates.get(userId)
    return (
      fact?.state === 'observed' &&
      fact.active &&
      (protectedCase ? TEAM_ADMIN_ROLES.some((role) => role === fact.role) : isTeamRole(fact.role))
    )
  }
}
