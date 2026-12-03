import { OwnRegularSessionScopeSchema } from '@sistemazero/core/account-session'
import { ForbiddenError } from '@sistemazero/core/http'
import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import {
  type AdminLearningInspectionRequest,
  AdminLearningInspectionRequestSchema,
  captureAdminLearningInspection,
  captureTeamToolUsageInspection,
} from '../../domain/learning/admin-learning-inspection'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { LearningEventDeliveryLifecycleSource } from '../../domain/ports/learning-event-delivery-lifecycle.port'
import type { OwnRegularSessionAuthority } from '../../domain/ports/own-regular-session-authority.port'
import { canonicalJson } from '../../domain/shared/stable-json'
export type AdminLearningInspectionDependencies = {
  regular: OwnRegularSessionAuthority
  lifecycle: LearningEventDeliveryLifecycleSource
  clock: () => Date
}
export function resolveAdminLearningInspection(
  deps: AdminLearningInspectionDependencies,
  input: AdminLearningInspectionRequest,
): Promise<ReturnType<typeof captureAdminLearningInspection>> {
  return resolveInspection(deps, input, 'admin_history')
}
export function resolveTeamToolUsageInspection(
  deps: AdminLearningInspectionDependencies,
  input: AdminLearningInspectionRequest,
): Promise<ReturnType<typeof captureTeamToolUsageInspection>> {
  return resolveInspection(deps, input, 'team_tool_usage')
}
/** Literal extraction of the current administrative purpose; no new authority or renewed window. */
async function resolveInspection(
  deps: AdminLearningInspectionDependencies,
  input: AdminLearningInspectionRequest,
  purpose: 'admin_history' | 'team_tool_usage',
): Promise<ReturnType<typeof captureAdminLearningInspection>> {
  const request = AdminLearningInspectionRequestSchema.parse(input),
    started = deps.clock().getTime()
  let deadline = Math.min(started + 2000, Date.parse(request.actor.jwtExpiresAt)),
    last = started
  const assertInitial = () => {
    const at = deps.clock().getTime()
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
    raw = await deps.regular.read(expected)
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
  if (
    !(purpose === 'admin_history' ? TEAM_ADMIN_ROLES : TEAM_ROLES).some(
      (role) => role === operator.role,
    )
  )
    throw new ForbiddenError('Esta consulta exige uma sessão própria da administração.')
  if (
    Date.parse(operator.checkedAt) > assertInitial() ||
    assertInitial() >= Date.parse(operator.validUntil)
  )
    throw new LearningIdentityUnavailableError()
  deadline = Math.min(deadline, Date.parse(operator.validUntil))
  const lifecycle = await deps.lifecycle.read({
    purpose: 'learning_event_delivery_lifecycle',
    operationId: request.operationId,
    subjects: [request.subject],
  })
  const received = assertInitial()
  const capture =
    purpose === 'admin_history' ? captureAdminLearningInspection : captureTeamToolUsageInspection
  return capture(
    {
      request,
      operator,
      lifecycle,
      startedAt: new Date(started).toISOString(),
      receivedAt: new Date(received).toISOString(),
      observedAt: new Date(received).toISOString(),
      closed: false,
    },
    deps.clock,
  )
}
