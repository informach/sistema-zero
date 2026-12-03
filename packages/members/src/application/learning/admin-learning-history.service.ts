import { OwnRegularSessionScopeSchema } from '@sistemazero/core/account-session'
import { ForbiddenError } from '@sistemazero/core/http'
import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import {
  type AdminLearningInspectionRequest,
  AdminLearningInspectionRequestSchema,
  captureAdminLearningInspection,
} from '../../domain/learning/admin-learning-inspection'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import {
  AdminLearningHistoryFilterSchema,
  type AdminLearningHistoryReader,
} from '../../domain/ports/admin-learning-history-reader.port'
import type { LearningEventDeliveryLifecycleSource } from '../../domain/ports/learning-event-delivery-lifecycle.port'
import type { OwnRegularSessionAuthority } from '../../domain/ports/own-regular-session-authority.port'
import { canonicalJson } from '../../domain/shared/stable-json'
import { toMemberCertificateView, toMemberRatingView } from '../mappers/admin-views'

/** Inspeção administrativa explícita; a identidade do operador nunca vira identidade do aluno. */
export class AdminLearningHistoryService {
  constructor(
    private readonly deps: {
      regular: OwnRegularSessionAuthority
      lifecycle: LearningEventDeliveryLifecycleSource
      reader: AdminLearningHistoryReader
      clock: () => Date
    },
  ) {}
  private async inspect(input: AdminLearningInspectionRequest) {
    const request = AdminLearningInspectionRequestSchema.parse(input),
      started = this.deps.clock().getTime()
    let deadline = Math.min(started + 2000, Date.parse(request.actor.jwtExpiresAt)),
      last = started
    const assertInitial = () => {
      const at = this.deps.clock().getTime()
      if (![at, started, deadline].every(Number.isFinite) || at < last || at >= deadline)
        throw new LearningIdentityUnavailableError()
      last = at
      return at
    }
    assertInitial()
    const expected = {
      purpose: 'own_regular_session' as const,
      actor: { userId: request.actor.userId, sessionId: request.actor.sessionId },
    }
    let raw: unknown
    try {
      raw = await this.deps.regular.read(expected)
    } catch {
      throw new LearningIdentityUnavailableError()
    }
    assertInitial()
    const parsed = OwnRegularSessionScopeSchema.safeParse(raw)
    if (!parsed.success || canonicalJson(parsed.data.request) !== canonicalJson(expected))
      throw new LearningIdentityUnavailableError()
    const operator = parsed.data
    if (operator.state !== 'resolved')
      throw new ForbiddenError('Esta consulta exige uma sessão própria da administração.')
    if (!TEAM_ADMIN_ROLES.some((role) => role === operator.role))
      throw new ForbiddenError('Esta consulta exige uma sessão própria da administração.')
    if (
      Date.parse(operator.checkedAt) > assertInitial() ||
      assertInitial() >= Date.parse(operator.validUntil)
    )
      throw new LearningIdentityUnavailableError()
    deadline = Math.min(deadline, Date.parse(operator.validUntil))
    const lifecycle = await this.deps.lifecycle.read({
      purpose: 'learning_event_delivery_lifecycle',
      operationId: request.operationId,
      subjects: [request.subject],
    })
    const received = assertInitial()
    return captureAdminLearningInspection(
      {
        request,
        operator,
        lifecycle,
        startedAt: new Date(started).toISOString(),
        receivedAt: new Date(received).toISOString(),
        observedAt: new Date(received).toISOString(),
        closed: false,
      },
      this.deps.clock,
    )
  }
  async ratings(request: AdminLearningInspectionRequest, input: unknown) {
    const filter = AdminLearningHistoryFilterSchema.parse(input),
      scope = await this.inspect(request),
      result = await this.deps.reader.ratings(scope.frame, filter)
    scope.assertCurrent()
    return {
      subject: scope.frame.request.subject,
      ratings: result.items.map(toMemberRatingView),
      nextCursor: result.nextCursor,
      legacyState: result.legacyState,
    }
  }
  async certificates(request: AdminLearningInspectionRequest, input: unknown) {
    const filter = AdminLearningHistoryFilterSchema.parse(input),
      scope = await this.inspect(request),
      result = await this.deps.reader.certificates(scope.frame, filter)
    scope.assertCurrent()
    return {
      subject: scope.frame.request.subject,
      certificates: result.items.map(toMemberCertificateView),
      nextCursor: result.nextCursor,
      legacyState: result.legacyState,
    }
  }
}
