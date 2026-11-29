import { envelope, ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import type { Logger } from '@sistemazero/core/logging'
import { serializeError } from '@sistemazero/core/logging'
import { safeEqual } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import type { InstitutionAdminService } from '../../application/institution-admin.service'
import type { InstitutionAreaService } from '../../application/institution-area.service'
import type { InstitutionAssignmentService } from '../../application/institution-assignment.service'
import type { InstitutionCourtesyService } from '../../application/institution-courtesy.service'
import type { InstitutionEnrollmentService } from '../../application/institution-enrollment.service'
import type { InstitutionMuralService } from '../../application/institution-mural.service'
import type { InstitutionPeopleService } from '../../application/institution-people.service'
import { ChildNotFoundError, ProfessionalInvalidError } from '../../domain/area'
import {
  AssignmentGradingNotAllowedError,
  AssignmentInstitutionUnavailableError,
  AssignmentInvalidError,
  AssignmentNotFoundError,
  AssignmentStateError,
  LessonSetUnavailableError,
  PlanAlreadyOpenError,
} from '../../domain/assignment'
import {
  CourtesyCountBusyError,
  CourtesyExistsError,
  CourtesyInvalidError,
  CourtesyNoSlotError,
  CourtesyNotFoundError,
  CourtesyStateError,
  CourtesyTakenError,
  CourtesyUnavailableError,
} from '../../domain/courtesy'
import {
  AuthorizationChangedError,
  ChildAlreadyEnrolledError,
  EnrollmentInvalidError,
  EnrollmentNotFoundError,
  EnrollmentRequestError,
  EnrollmentUnavailableError,
  InstitutionCodeNotFoundError,
  InstitutionCodeUnavailableError,
} from '../../domain/enrollment'
import {
  InstitutionCodeTakenError,
  InstitutionNotFoundError,
  InstitutionValidationError,
} from '../../domain/institution'
import {
  InstitutionUnavailableError,
  InvitationEmailMismatchError,
  InvitationExistsError,
  InvitationExpiredError,
  InvitationNotFoundError,
  InvitationUnavailableError,
  PersonAlreadyActiveError,
  UpstreamUnavailableError,
} from '../../domain/invitation'
import { MuralConsentNotAllowedError, MuralNotClinicError } from '../../domain/mural'
import { InvalidInstitutionIdError } from '../../infrastructure/persistence/drizzle/tenant'
import { adminAssignmentRoutes, adminRoutes } from './admin.routes'
import { areaRoutes } from './area.routes'
import { assignmentRoutes } from './assignment.routes'
import { courtesyRoutes } from './courtesy.routes'
import { enrollmentRoutes } from './enrollment.routes'
import { invitationRoutes } from './invitation.routes'
import { muralRoutes } from './mural.routes'

export interface HttpDeps {
  logger: Logger
  service: InstitutionAdminService
  /** Pessoas, convites e aceite (lote 11). */
  people: InstitutionPeopleService
  /** A inscrição da família pelo código (lote 14). */
  enrollments: InstitutionEnrollmentService
  /**
   * O plano de cortesia (lote 16): as rotas da equipe, do espaço da instituição e o aceite da
   * família. Sem ele (testes de antes), essas rotas não existem.
   */
  courtesies?: InstitutionCourtesyService
  /**
   * O mural de cada instituição (lote 17): o interruptor (equipe e espaço) e a autorização da
   * família. Sem ele (testes de antes), essas rotas não existem.
   */
  murals?: InstitutionMuralService
  /**
   * A tarefa e o plano combinado (lote 18): as rotas do espaço e o bloco do Admin. Sem ele (testes
   * de antes), essas rotas não existem.
   */
  assignments?: InstitutionAssignmentService
  /**
   * A área das instituições (lote 19): as leituras e escritas do espaço, o cartão do plano da
   * criança e o acompanhamento da família. Sem ele (testes de antes), essas rotas não existem.
   */
  area?: InstitutionAreaService
  requireAdminEnabled?: boolean
  internalToken?: string
  /** Token do `/metrics`. Sem ele, a rota não existe (nunca aberta). */
  metricsToken?: string
  /** Contagem para o `/metrics`. */
  countByStatus?: () => Promise<Record<string, number>>
  /** Teto de corpo no nível do Bun.serve (413 automático). */
  maxRequestBodyBytes?: number
  /** Probe de readiness (select 1). */
  readiness: () => Promise<void>
}

/** O status e o código de cada erro dos convites (lote 11), ou `null`. */
function invitationEnvelope(error: unknown): { status: number; code: string } | null {
  if (error instanceof InvitationNotFoundError) return { status: 404, code: 'INVITATION_NOT_FOUND' }
  if (error instanceof InvitationExistsError) return { status: 409, code: 'INVITATION_EXISTS' }
  if (error instanceof PersonAlreadyActiveError)
    return { status: 409, code: 'PERSON_ALREADY_ACTIVE' }
  if (error instanceof InvitationUnavailableError)
    return { status: 409, code: 'INVITATION_UNAVAILABLE' }
  if (error instanceof InvitationEmailMismatchError)
    return { status: 409, code: 'INVITATION_EMAIL_MISMATCH' }
  if (error instanceof InvitationExpiredError) return { status: 410, code: 'INVITATION_EXPIRED' }
  if (error instanceof InstitutionUnavailableError)
    return { status: 409, code: 'INSTITUTION_UNAVAILABLE' }
  if (error instanceof UpstreamUnavailableError) return { status: 502, code: 'UPSTREAM_ERROR' }
  return null
}

/** O status e o código de cada erro da inscrição pelo código (lote 14), ou `null`. */
function enrollmentEnvelope(error: unknown): { status: number; code: string } | null {
  if (error instanceof InstitutionCodeNotFoundError)
    return { status: 404, code: 'INSTITUTION_CODE_NOT_FOUND' }
  if (error instanceof InstitutionCodeUnavailableError)
    return { status: 409, code: 'INSTITUTION_CODE_UNAVAILABLE' }
  if (error instanceof EnrollmentInvalidError) return { status: 400, code: 'ENROLLMENT_INVALID' }
  if (error instanceof AuthorizationChangedError)
    return { status: 409, code: 'AUTHORIZATION_CHANGED' }
  if (error instanceof EnrollmentNotFoundError) return { status: 404, code: 'ENROLLMENT_NOT_FOUND' }
  if (error instanceof ChildAlreadyEnrolledError)
    return { status: 409, code: 'CHILD_ALREADY_ENROLLED' }
  if (error instanceof EnrollmentUnavailableError)
    return { status: 409, code: 'ENROLLMENT_UNAVAILABLE' }
  return null
}

/** O status e o código de cada erro do plano de cortesia (lote 16), ou `null`. */
function courtesyEnvelope(error: unknown): { status: number; code: string } | null {
  if (error instanceof CourtesyInvalidError) return { status: 400, code: 'COURTESY_INVALID' }
  if (error instanceof CourtesyNoSlotError) return { status: 409, code: 'COURTESY_NO_SLOT' }
  if (error instanceof CourtesyExistsError) return { status: 409, code: 'COURTESY_EXISTS' }
  if (error instanceof CourtesyUnavailableError)
    return { status: 409, code: 'COURTESY_UNAVAILABLE' }
  if (error instanceof CourtesyNotFoundError) return { status: 404, code: 'COURTESY_NOT_FOUND' }
  if (error instanceof CourtesyTakenError) return { status: 409, code: 'COURTESY_TAKEN' }
  if (error instanceof CourtesyStateError) return { status: 409, code: 'COURTESY_STATE' }
  if (error instanceof CourtesyCountBusyError) return { status: 409, code: 'COURTESY_COUNT_BUSY' }
  return null
}

/** O status e o código de cada erro da tarefa e do plano (lote 18), ou `null`. */
function assignmentEnvelope(error: unknown): { status: number; code: string } | null {
  if (error instanceof AssignmentInvalidError) return { status: 400, code: 'ASSIGNMENT_INVALID' }
  if (error instanceof AssignmentNotFoundError) return { status: 404, code: 'ASSIGNMENT_NOT_FOUND' }
  if (error instanceof AssignmentStateError) return { status: 409, code: 'ASSIGNMENT_STATE' }
  if (error instanceof PlanAlreadyOpenError) return { status: 409, code: 'PLAN_ALREADY_OPEN' }
  if (error instanceof AssignmentGradingNotAllowedError)
    return { status: 409, code: 'ASSIGNMENT_GRADING_NOT_ALLOWED' }
  if (error instanceof LessonSetUnavailableError)
    return { status: 409, code: 'LESSON_SET_UNAVAILABLE' }
  if (error instanceof AssignmentInstitutionUnavailableError)
    return { status: 409, code: 'INSTITUTION_UNAVAILABLE' }
  return null
}

/** O status e o código de cada erro da área (lote 19), ou `null`. */
function areaEnvelope(error: unknown): { status: number; code: string } | null {
  if (error instanceof ChildNotFoundError) return { status: 404, code: 'CHILD_NOT_FOUND' }
  if (error instanceof ProfessionalInvalidError)
    return { status: 400, code: 'PROFESSIONAL_INVALID' }
  return null
}

/** Borda HTTP do institutions: tudo chega pelo gateway (JWT e papéis lá; o token interno aqui). */
export function createServer(deps: HttpDeps) {
  const app = new Elysia({
    serve: { maxRequestBodySize: deps.maxRequestBodyBytes ?? 16 * 1024 },
  })
    .onError(({ error, set, code }) => {
      if (code === 'NOT_FOUND') {
        set.status = 404
        return envelope('NOT_FOUND', 'Página não encontrada')
      }
      if (error instanceof InstitutionNotFoundError) {
        set.status = 404
        return envelope('INSTITUTION_NOT_FOUND', error.message)
      }
      if (error instanceof InstitutionCodeTakenError) {
        set.status = 409
        return envelope('INSTITUTION_CODE_TAKEN', error.message)
      }
      if (error instanceof InstitutionValidationError) {
        set.status = 400
        return envelope('INSTITUTION_INVALID', error.message)
      }
      // Convites e pessoas (lote 11): códigos do contrato lote-11-api.md.
      const invitationError = invitationEnvelope(error)
      if (invitationError) {
        set.status = invitationError.status
        return envelope(invitationError.code, (error as Error).message)
      }
      // Inscrição pelo código (lote 14): códigos do contrato lote-14-codigo.md.
      const enrollmentError = enrollmentEnvelope(error)
      if (enrollmentError) {
        set.status = enrollmentError.status
        return envelope(enrollmentError.code, (error as Error).message)
      }
      // Mural (lote 17): códigos do contrato lote-17-mural.md.
      if (error instanceof MuralNotClinicError) {
        set.status = 409
        return envelope('MURAL_NOT_CLINIC', error.message)
      }
      if (error instanceof MuralConsentNotAllowedError) {
        set.status = 409
        return envelope('MURAL_CONSENT_NOT_ALLOWED', error.message)
      }
      // A área (lote 19): códigos do contrato lote-19-area.md (seção 5.6).
      const areaError = areaEnvelope(error)
      if (areaError) {
        set.status = areaError.status
        return envelope(areaError.code, (error as Error).message)
      }
      // Tarefa e plano (lote 18): códigos do contrato lote-18-tarefas.md.
      const assignmentError = assignmentEnvelope(error)
      if (assignmentError) {
        set.status = assignmentError.status
        return envelope(assignmentError.code, (error as Error).message)
      }
      // Plano de cortesia (lote 16): códigos do contrato lote-16-cortesia.md.
      const courtesyError = courtesyEnvelope(error)
      if (courtesyError) {
        set.status = courtesyError.status
        return envelope(courtesyError.code, (error as Error).message)
      }
      if (error instanceof InvalidInstitutionIdError || error instanceof EnrollmentRequestError) {
        set.status = 400
        return envelope('VALIDATION_ERROR', 'Requisição inválida')
      }
      if (error instanceof UnauthorizedError) {
        set.status = 401
        return envelope('UNAUTHORIZED', error.message)
      }
      if (error instanceof ForbiddenError) {
        set.status = 403
        return envelope('FORBIDDEN', error.message)
      }
      if (code === 'VALIDATION' || code === 'PARSE') {
        // Envelope FIXO: nunca ecoar o input recebido nem vazar a forma do schema.
        set.status = 400
        return envelope('VALIDATION_ERROR', 'Requisição inválida')
      }
      if (set.status === 200 || set.status === undefined) set.status = 500
      if (set.status === 500) {
        deps.logger.error('unhandled.error', { error: serializeError(error) })
        return envelope('INTERNAL_ERROR', 'Erro interno')
      }
      return undefined
    })
    .use(
      adminRoutes({
        service: deps.service,
        people: deps.people,
        requireAdminEnabled: deps.requireAdminEnabled ?? true,
        internalToken: deps.internalToken,
      }),
    )
    .use(invitationRoutes({ people: deps.people, internalToken: deps.internalToken }))
    .use(
      enrollmentRoutes({
        enrollments: deps.enrollments,
        courtesies: deps.courtesies,
        murals: deps.murals,
        area: deps.area,
        internalToken: deps.internalToken,
      }),
    )
    .get('/healthz', () => ({ status: 'ok' }))
    .get('/readyz', async ({ set }) => {
      try {
        await deps.readiness()
        return { status: 'ready' }
      } catch {
        set.status = 503
        return { status: 'unavailable' }
      }
    })

  // O Elysia registra as rotas na própria instância (sem trocar o tipo da cadeia acima).
  if (deps.courtesies) {
    app.use(
      courtesyRoutes({
        courtesies: deps.courtesies,
        requireAdminEnabled: deps.requireAdminEnabled ?? true,
        internalToken: deps.internalToken,
      }),
    )
  }

  if (deps.murals) {
    app.use(
      muralRoutes({
        murals: deps.murals,
        requireAdminEnabled: deps.requireAdminEnabled ?? true,
        internalToken: deps.internalToken,
      }),
    )
  }

  if (deps.assignments) {
    app.use(assignmentRoutes({ assignments: deps.assignments, internalToken: deps.internalToken }))
    app.use(
      adminAssignmentRoutes({
        assignments: deps.assignments,
        requireAdminEnabled: deps.requireAdminEnabled ?? true,
        internalToken: deps.internalToken,
      }),
    )
  }

  if (deps.area) {
    app.use(areaRoutes({ area: deps.area, internalToken: deps.internalToken }))
  }

  const { metricsToken, countByStatus } = deps
  if (!metricsToken || !countByStatus) return app
  return app.get('/metrics', async ({ headers, set }) => {
    const auth = headers.authorization
    const bearer = auth?.startsWith('Bearer ') ? auth.slice('Bearer '.length) : undefined
    const provided = headers['x-metrics-token'] ?? bearer
    if (!provided || !safeEqual(provided, metricsToken)) {
      set.status = 401
      return envelope('UNAUTHORIZED', 'Token de métricas inválido')
    }
    return { institutionsByStatus: await countByStatus() }
  })
}
