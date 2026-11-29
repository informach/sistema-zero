import { envelope, ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import type { Logger } from '@sistemazero/core/logging'
import { serializeError } from '@sistemazero/core/logging'
import { safeEqual } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import type { InstitutionAdminService } from '../../application/institution-admin.service'
import type { InstitutionEnrollmentService } from '../../application/institution-enrollment.service'
import type { InstitutionPeopleService } from '../../application/institution-people.service'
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
import { InvalidInstitutionIdError } from '../../infrastructure/persistence/drizzle/tenant'
import { adminRoutes } from './admin.routes'
import { enrollmentRoutes } from './enrollment.routes'
import { invitationRoutes } from './invitation.routes'

export interface HttpDeps {
  logger: Logger
  service: InstitutionAdminService
  /** Pessoas, convites e aceite (lote 11). */
  people: InstitutionPeopleService
  /** A inscrição da família pelo código (lote 14). */
  enrollments: InstitutionEnrollmentService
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
    .use(enrollmentRoutes({ enrollments: deps.enrollments, internalToken: deps.internalToken }))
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
