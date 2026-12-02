import { ParentProfileActorSchema } from '@sistemazero/core/family-identity'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { IdentityUuidSchema, TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import {
  AddScholarshipBudgetCommandSchema,
  AdjustScholarshipBudgetCommandSchema,
  ApproveScholarshipCommandSchema,
  CreateScholarshipProgramCommandSchema,
  DecideScholarshipCommandSchema,
  NominateScholarshipCommandSchema,
  ScholarshipAwardListQuerySchema,
  ScholarshipLibraryQuerySchema,
  TransitionScholarshipProgramCommandSchema,
  UpdateScholarshipProgramCommandSchema,
} from '@sistemazero/core/scholarships'
import { KIDS_IDENTITY_HEADERS, REGULAR_SESSION_HEADER } from '@sistemazero/core/security'
import { Elysia, t } from 'elysia'
import type { ScholarshipService } from '../../../application/scholarships/scholarship.service'
import { StaffAccessRightsUnavailableError } from '../../../domain/access-rights/admin-authorization'
import { AccessDeniedError } from '../../../domain/entitlement/entitlement.errors'
import { assertInternalCaller, requireAdmin, resolveUserId } from '../auth'

type Headers = Record<string, string | undefined>
const uuid = t.String({ format: 'uuid' })

/** Sessão própria e regular da equipe: suporte, Kids, aparelho e conta delegada não operam bolsas. */
function staffActor(headers: Headers) {
  if (
    [
      'x-auth-impersonator-id',
      'x-auth-kids-context',
      'x-auth-kids-session-id',
      'x-auth-desktop-device-id',
      'x-auth-account-id',
    ].some((key) => headers[key] !== undefined)
  )
    throw new ForbiddenError('Use uma sessão própria regular da equipe.')
  const user = IdentityUuidSchema.safeParse(headers['x-auth-user-id']),
    sid = IdentityUuidSchema.safeParse(headers[REGULAR_SESSION_HEADER])
  if (!user.success || !sid.success)
    throw new UnauthorizedError('Entre novamente com a sua conta da equipe.')
  return { userId: user.data, sessionId: sid.data }
}

/** Programa, orçamento, aprovação, recusa, revogação, renovação e justificativa: administração. */
function adminOnly(headers: Headers) {
  const role = headers['x-auth-user-role']
  if (!role || !(TEAM_ADMIN_ROLES as readonly string[]).includes(role))
    throw new ForbiddenError('Só a administração decide bolsas e orçamentos.')
}

/**
 * Bolsas próprias (P1-09): operação da equipe (`/members/admin/scholarship-*`) e leitura da
 * família na área dos responsáveis. O papel é conferido aqui e de novo no Auth pelo serviço.
 */
export function scholarshipRoutes(deps: {
  service: Pick<ScholarshipService, keyof ScholarshipService>
  internalToken: string | undefined
  requireAdminEnabled: boolean
}) {
  const admin = new Elysia({ prefix: '/members/admin' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .onBeforeHandle(({ headers }) => {
      if (!deps.internalToken?.trim()) throw new StaffAccessRightsUnavailableError()
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      requireAdmin(headers, deps.requireAdminEnabled)
    })
    .get('/scholarship-programs', ({ headers }) => deps.service.programs(staffActor(headers)))
    .get(
      '/scholarship-libraries',
      ({ headers, query }) => {
        adminOnly(headers)
        return deps.service.libraries(staffActor(headers), query)
      },
      { query: ScholarshipLibraryQuerySchema },
    )
    .post(
      '/scholarship-programs',
      ({ headers, body }) => {
        adminOnly(headers)
        return deps.service.createProgram(staffActor(headers), body)
      },
      { body: CreateScholarshipProgramCommandSchema },
    )
    .patch(
      '/scholarship-programs/:programId',
      ({ headers, body, params }) => {
        adminOnly(headers)
        return deps.service.updateProgram(staffActor(headers), params.programId, body)
      },
      { params: t.Object({ programId: uuid }), body: UpdateScholarshipProgramCommandSchema },
    )
    .post(
      '/scholarship-programs/:programId/state',
      ({ headers, body, params }) => {
        adminOnly(headers)
        return deps.service.transitionProgram(staffActor(headers), params.programId, body)
      },
      { params: t.Object({ programId: uuid }), body: TransitionScholarshipProgramCommandSchema },
    )
    .post(
      '/scholarship-programs/:programId/budgets',
      ({ headers, body, params }) => {
        adminOnly(headers)
        return deps.service.addBudget(staffActor(headers), params.programId, body)
      },
      { params: t.Object({ programId: uuid }), body: AddScholarshipBudgetCommandSchema },
    )
    .patch(
      '/scholarship-budgets/:budgetId',
      ({ headers, body, params }) => {
        adminOnly(headers)
        return deps.service.adjustBudget(staffActor(headers), params.budgetId, body)
      },
      { params: t.Object({ budgetId: uuid }), body: AdjustScholarshipBudgetCommandSchema },
    )
    .get(
      '/scholarship-awards',
      ({ headers, query }) => deps.service.awards(staffActor(headers), query),
      { query: ScholarshipAwardListQuerySchema },
    )
    .post(
      '/scholarship-awards',
      ({ headers, body }) => deps.service.nominate(staffActor(headers), body),
      { body: NominateScholarshipCommandSchema },
    )
    .post(
      '/scholarship-awards/:awardId/approve',
      ({ headers, body, params }) => {
        adminOnly(headers)
        return deps.service.approve(staffActor(headers), params.awardId, body)
      },
      { params: t.Object({ awardId: uuid }), body: ApproveScholarshipCommandSchema },
    )
    .post(
      '/scholarship-awards/:awardId/reject',
      ({ headers, body, params }) => {
        adminOnly(headers)
        return deps.service.reject(staffActor(headers), params.awardId, body)
      },
      { params: t.Object({ awardId: uuid }), body: DecideScholarshipCommandSchema },
    )
    .post(
      '/scholarship-awards/:awardId/cancel',
      ({ headers, body, params }) => deps.service.cancel(staffActor(headers), params.awardId, body),
      { params: t.Object({ awardId: uuid }), body: DecideScholarshipCommandSchema },
    )
    .post(
      '/scholarship-awards/:awardId/revoke',
      ({ headers, body, params }) => {
        adminOnly(headers)
        return deps.service.revoke(staffActor(headers), params.awardId, body)
      },
      { params: t.Object({ awardId: uuid }), body: DecideScholarshipCommandSchema },
    )
    .post(
      '/scholarship-awards/:awardId/renew',
      ({ headers, body, params }) => {
        adminOnly(headers)
        return deps.service.renew(staffActor(headers), params.awardId, body)
      },
      { params: t.Object({ awardId: uuid }), body: DecideScholarshipCommandSchema },
    )
    .get(
      '/scholarship-awards/:awardId/restricted',
      ({ headers, params }) => {
        adminOnly(headers)
        return deps.service.restricted(staffActor(headers), params.awardId)
      },
      { params: t.Object({ awardId: uuid }) },
    )
    .get(
      '/scholarship-awards/:awardId/history',
      ({ headers, params }) => deps.service.history(staffActor(headers), params.awardId),
      { params: t.Object({ awardId: uuid }) },
    )
    .get('/scholarship-finance', ({ headers }) => deps.service.financeSummary(staffActor(headers)))

  const family = new Elysia()
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(
      '/members/parents/families/:familyId/scholarships',
      ({ headers, params }) => {
        if (!deps.internalToken?.trim())
          throw new UnauthorizedError('Origem interna não configurada.')
        assertInternalCaller(headers['x-internal-token'], deps.internalToken)
        if (
          headers['x-auth-account-id'] ||
          headers['x-auth-kids-context'] !== 'parent' ||
          headers['x-auth-impersonator-id']
        )
          throw new AccessDeniedError('Use a sessão do responsável na área dos pais.')
        const actor = ParentProfileActorSchema.safeParse({
          userId: resolveUserId(headers),
          sessionId: headers[KIDS_IDENTITY_HEADERS.sessionId],
        })
        if (!actor.success) throw new AccessDeniedError('Entre novamente na área dos responsáveis.')
        return deps.service.familyScholarships(actor.data, params.familyId)
      },
      { params: t.Object({ familyId: uuid }) },
    )

  return new Elysia().use(admin).use(family)
}
