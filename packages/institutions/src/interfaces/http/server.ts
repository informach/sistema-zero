import {
  envelope,
  ForbiddenError,
  PayloadTooLargeError,
  RequestBodyTooLargeError,
  readTextBodyWithLimit,
  UnauthorizedError,
} from '@sistemazero/core/http'
import {
  SCHOOL_CLASS_AGE_BAND_TOO_HIGH,
  SCHOOL_PROFILE_NOT_IN_CLASS,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import { serializeError } from '@sistemazero/core/logging'
import { safeEqual } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import type { InstitutionAdminService } from '../../application/institution-admin.service'
import type { InstitutionAssignmentService } from '../../application/institution-assignment.service'
import type { InstitutionEnrollmentService } from '../../application/institution-enrollment.service'
import type { InstitutionMuralService } from '../../application/institution-mural.service'
import type { InstitutionPeopleService } from '../../application/institution-people.service'
import type { InstitutionSchoolService } from '../../application/institution-school.service'
import type { InstitutionSchoolAccessService } from '../../application/institution-school-access.service'
import type { InstitutionSchoolActivitiesService } from '../../application/institution-school-activities.service'
import type { InstitutionSchoolAdminService } from '../../application/institution-school-admin.service'
import type { InstitutionSchoolClassRankingService } from '../../application/institution-school-class-ranking.service'
import type { InstitutionSchoolGameRoomsService } from '../../application/institution-school-game-rooms.service'
import type { InstitutionSchoolPeopleService } from '../../application/institution-school-people.service'
import type { InstitutionSchoolStudentsService } from '../../application/institution-school-students.service'
import type { InstitutionSchoolWallService } from '../../application/institution-school-wall.service'
import type { InstitutionSchoolWorkshopsService } from '../../application/institution-school-workshops.service'
import type { ProfileClassBandsService } from '../../application/profile-class-bands.service'
import type { ProfileMergeInstitutionsPeerService } from '../../application/profile-merge/profile-merge-peer.service'
import {
  AssignmentGradingNotAllowedError,
  AssignmentInstitutionUnavailableError,
  AssignmentInvalidError,
  AssignmentNotFoundError,
  AssignmentStateError,
  LessonSetUnavailableError,
} from '../../domain/assignment'
import {
  AuthorizationChangedError,
  ChildAlreadyEnrolledError,
  EnrollmentInvalidError,
  EnrollmentNotFoundError,
  EnrollmentUnavailableError,
} from '../../domain/enrollment'
import {
  InstitutionNotFoundError,
  InstitutionValidationError,
  StaffActorLeftError,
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
import { ProfileMergeError } from '../../domain/profile-merge'
import {
  SchoolClassAgeBandTooHighError,
  SchoolConflictError,
  SchoolInvalidError,
  SchoolNotFoundError,
  SchoolUnavailableError,
  TeacherLimitError,
} from '../../domain/school'
import {
  SchoolContentUnavailableError,
  SchoolProfileNotInClassError,
} from '../../domain/school-activities'
import { SchoolClassRankingUnavailableError } from '../../domain/school-class-ranking'
import {
  SchoolGameRoomGoneError,
  SchoolGameRoomsUnavailableError,
} from '../../domain/school-game-rooms'
import { SchoolCapacityError } from '../../domain/school-students'
import { SchoolWallError } from '../../domain/school-wall'
import { InvalidInstitutionIdError } from '../../infrastructure/persistence/drizzle/tenant'
import { activityRoutes } from './activities.routes'
import { adminAssignmentRoutes, adminRoutes } from './admin.routes'
import { assignmentRoutes } from './assignment.routes'
import { classRankingSpaceRoutes, classRankingStudentRoutes } from './class-ranking.routes'
import { enrollmentRoutes } from './enrollment.routes'
import { invitationRoutes } from './invitation.routes'
import { muralRoutes } from './mural.routes'
import { profileClassBandsRoutes } from './profile-class-bands.routes'
import { profileMergeRoutes } from './profile-merge.routes'
import { schoolRoutes } from './school.routes'
import {
  schoolAccessRoutes,
  schoolStudentInternalRoutes,
  schoolStudentRoutes,
} from './school-access.routes'
import { schoolAdminRoutes } from './school-admin.routes'
import {
  schoolGameRoomsInternalRoutes,
  schoolGameRoomsSpaceRoutes,
} from './school-game-rooms.routes'
import { schoolPeopleRoutes } from './school-people.routes'
import { schoolWallSpaceRoutes, schoolWallStudentRoutes } from './school-wall.routes'
import { schoolWorkshopsRoutes } from './school-workshops.routes'
import { requestBodyLimit, SCHOOL_IMPORT_MAX_BODY_BYTES, studentRoutes } from './students.routes'

/** O teto do corpo do serviço quando o env não diz (as rotas pequenas; a planilha tem o dela). */
export const DEFAULT_MAX_REQUEST_BODY_BYTES = 16 * 1024

/**
 * Os pedidos cujo corpo passou do teto da rota, marcados no `onParse` (que vira 400 `PARSE` quando
 * lança) e recusados com 413 no `onTransform`.
 */
const oversizeBodies = new WeakSet<Request>()

export interface HttpDeps {
  logger: Logger
  service: InstitutionAdminService
  /** Pessoas, convites e aceite (lote 11). */
  people: InstitutionPeopleService
  /** As inscrições que existem: a família lê, escolhe a criança e encerra (E1: sem o código). */
  enrollments: InstitutionEnrollmentService
  /**
   * O mural de cada instituição (lote 17): o interruptor (equipe e espaço) e a autorização da
   * família. Sem ele (testes de antes), essas rotas não existem.
   */
  murals?: InstitutionMuralService
  /**
   * A tarefa da escola (lote 18): as rotas do espaço e o bloco do Admin. Sem ele (testes de antes),
   * essas rotas não existem.
   */
  assignments?: InstitutionAssignmentService
  /**
   * E2 (Sistema Zero Escola): o espaço da escola (a unidade, o contrato, as cobranças, a
   * implantação, o ano letivo, as turmas e quem dá aula) e o que a equipe faz pelo Admin. Sem eles
   * (testes de antes), essas rotas não existem.
   */
  schools?: InstitutionSchoolService
  schoolAdmin?: InstitutionSchoolAdminService
  /**
   * E3 (Sistema Zero Escola): os alunos, a planilha e a matrícula na turma. Sem ele (testes de
   * antes), essas rotas não existem.
   */
  students?: InstitutionSchoolStudentsService
  /**
   * E4 (Sistema Zero Escola): a atividade da escola, o resultado, os recados, a aula em sala, a rota
   * interna do Members (a regra do Zappy) e a leitura da família. Sem ele (testes de antes), essas
   * rotas não existem.
   */
  activities?: InstitutionSchoolActivitiesService
  /** E5: bilhetes, crachás e tablets da escola e as rotas do aluno no tablet (com `activities`). */
  schoolAccess?: InstitutionSchoolAccessService
  /** A2: a equipe da escola pelo app Escola (G6). Sem ele (testes de antes), essas rotas não existem. */
  schoolPeople?: InstitutionSchoolPeopleService
  /** Oficinas da escola E-2: a delegação de educador e a autoridade para o Members. */
  schoolWorkshops?: InstitutionSchoolWorkshopsService
  /** C4: o mural da escola (o aluno no tablet e a equipe no app Escola, com `schoolAccess`). */
  schoolWall?: InstitutionSchoolWallService
  /** Trilhas por faixa (T3): a turma vigente e o piso de cada perfil, para o members. */
  profileClassBands?: ProfileClassBandsService
  /** Lote M do Sistema Zero Escola: o par da junção do perfil da escola no da família. */
  profileMergePeer?: ProfileMergeInstitutionsPeerService
  /**
   * Trilhas por faixa (G1b): o ranking da turma no app Escola e no tablet (este, com
   * `schoolAccess`). Sem ele (testes de antes), essas rotas não existem.
   */
  classRanking?: InstitutionSchoolClassRankingService
  /**
   * Multiplayer na escola: as salas de jogo da turma no app Escola e a pergunta do serviço de
   * salas (`gameRoomsToken`, o token do par). Sem ele, essas rotas não existem.
   */
  gameRooms?: InstitutionSchoolGameRoomsService
  gameRoomsToken?: string
  requireAdminEnabled?: boolean
  internalToken?: string
  /** Token do `/metrics`. Sem ele, a rota não existe (nunca aberta). */
  metricsToken?: string
  /** Contagem para o `/metrics`. */
  countByStatus?: () => Promise<Record<string, number>>
  /**
   * O teto do corpo das rotas do serviço (16 KB sem dizer). Revisão da E3: só a prévia da planilha
   * passa dele (`SCHOOL_IMPORT_MAX_BODY_BYTES`); o Bun.serve aceita até o maior dos dois e o
   * `onParse` confere o teto de cada rota, também sem `content-length`.
   */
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
  // Revisão da A2: quem agia pela gestão saiu no meio do pedido (o convite aceito, na transação).
  if (error instanceof StaffActorLeftError) return { status: 403, code: 'FORBIDDEN' }
  return null
}

/** O status e o código de cada erro da inscrição (lote 14), ou `null`. */
function enrollmentEnvelope(error: unknown): { status: number; code: string } | null {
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

/** O status e o código de cada erro da tarefa (lote 18), ou `null`. */
function assignmentEnvelope(error: unknown): { status: number; code: string } | null {
  if (error instanceof AssignmentInvalidError) return { status: 400, code: 'ASSIGNMENT_INVALID' }
  if (error instanceof AssignmentNotFoundError) return { status: 404, code: 'ASSIGNMENT_NOT_FOUND' }
  if (error instanceof AssignmentStateError) return { status: 409, code: 'ASSIGNMENT_STATE' }
  if (error instanceof AssignmentGradingNotAllowedError)
    return { status: 409, code: 'ASSIGNMENT_GRADING_NOT_ALLOWED' }
  if (error instanceof LessonSetUnavailableError)
    return { status: 409, code: 'LESSON_SET_UNAVAILABLE' }
  if (error instanceof AssignmentInstitutionUnavailableError)
    return { status: 409, code: 'INSTITUTION_UNAVAILABLE' }
  return null
}

/**
 * O status e o código de cada erro da escola (E2), ou `null`. O limite de professores vale também
 * no convite da equipe (`POST …/invitations`).
 */
function schoolEnvelope(error: unknown): { status: number; code: string } | null {
  if (error instanceof SchoolInvalidError) return { status: 400, code: 'SCHOOL_INVALID' }
  // Proteção do menor (07/12/2026): a faixa da turma passa de uma acima da sugerida pelo ano.
  if (error instanceof SchoolClassAgeBandTooHighError)
    return { status: 400, code: SCHOOL_CLASS_AGE_BAND_TOO_HIGH }
  if (error instanceof SchoolNotFoundError) return { status: 404, code: 'SCHOOL_NOT_FOUND' }
  if (error instanceof SchoolConflictError) return { status: 409, code: 'SCHOOL_CONFLICT' }
  if (error instanceof TeacherLimitError) return { status: 409, code: 'TEACHER_LIMIT' }
  if (error instanceof SchoolUnavailableError)
    return { status: 409, code: 'INSTITUTION_UNAVAILABLE' }
  // E3: as vagas do contrato ou os lugares da turma acabaram.
  if (error instanceof SchoolCapacityError)
    return { status: 409, code: error.kind === 'seats' ? 'SEATS_FULL' : 'CLASS_FULL' }
  // E4: a aula ou a atividade fora do ar, de fora da Jornada, ou a biblioteca que a turma não tem.
  if (error instanceof SchoolContentUnavailableError)
    return { status: 409, code: 'SCHOOL_CONTENT_UNAVAILABLE' }
  // Revisão da E6: o perfil fora de uma turma (a regra do Zappy); o código mora no Core.
  if (error instanceof SchoolProfileNotInClassError)
    return { status: 404, code: SCHOOL_PROFILE_NOT_IN_CLASS }
  return null
}

/** Borda HTTP do institutions: tudo chega pelo gateway (JWT e papéis lá; o token interno aqui). */
export function createServer(deps: HttpDeps) {
  const bodyLimit = deps.maxRequestBodyBytes ?? DEFAULT_MAX_REQUEST_BODY_BYTES
  const app = new Elysia({
    // O Bun.serve recusa sozinho (413) o que passa do maior teto: o da planilha da secretaria.
    serve: { maxRequestBodySize: Math.max(bodyLimit, SCHOOL_IMPORT_MAX_BODY_BYTES) },
  })
    // Revisão da E3: cada rota com o seu teto (16 KB; a prévia da planilha, 512 KB), contado no
    // stream: o `content-length` ausente ou mentiroso não escapa.
    .onParse({ as: 'global' }, async ({ request, contentType }) => {
      if (!request.body) return undefined
      let text: string
      try {
        text = await readTextBodyWithLimit(request, requestBodyLimit(request, bodyLimit))
      } catch (error) {
        if (!(error instanceof RequestBodyTooLargeError)) throw error
        oversizeBodies.add(request)
        return {}
      }
      if (contentType === 'application/json') return text ? JSON.parse(text) : {}
      return text
    })
    .onTransform({ as: 'global' }, ({ request }) => {
      if (oversizeBodies.has(request)) throw new PayloadTooLargeError('Requisição grande demais')
    })
    .onError(({ error, set, code }) => {
      if (code === 'NOT_FOUND') {
        set.status = 404
        return envelope('NOT_FOUND', 'Página não encontrada')
      }
      if (error instanceof PayloadTooLargeError) {
        set.status = 413
        return envelope('PAYLOAD_TOO_LARGE', error.message)
      }
      if (error instanceof InstitutionNotFoundError) {
        set.status = 404
        return envelope('INSTITUTION_NOT_FOUND', error.message)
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
      // Inscrição (lote 14): códigos do contrato lote-14-codigo.md (os do código saíram no E1).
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
      // Tarefa (lote 18): códigos do contrato lote-18-tarefas.md.
      const assignmentError = assignmentEnvelope(error)
      if (assignmentError) {
        set.status = assignmentError.status
        return envelope(assignmentError.code, (error as Error).message)
      }
      // A escola (E2): unidade, ano letivo, turmas, contrato, cobranças e implantação.
      const schoolError = schoolEnvelope(error)
      if (schoolError) {
        set.status = schoolError.status
        return envelope(schoolError.code, (error as Error).message)
      }
      // Multiplayer na escola: o serviço de salas fora (503) ou a sala que já fechou (404).
      if (error instanceof SchoolGameRoomsUnavailableError) {
        set.status = 503
        return envelope('SCHOOL_GAME_ROOMS_UNAVAILABLE', error.message)
      }
      if (error instanceof SchoolGameRoomGoneError) {
        set.status = 404
        return envelope('SCHOOL_GAME_ROOM_GONE', error.message)
      }
      // G1b: o Members não deu o ranking da turma (fora, lento ou torto): indisponível.
      if (error instanceof SchoolClassRankingUnavailableError) {
        set.status = 503
        return envelope('CLASS_RANKING_UNAVAILABLE', error.message)
      }
      // C4: o mural da escola (o código e o status vêm do próprio erro).
      // Lote M: a junção do perfil da escola (o código e o status vêm do próprio erro).
      if (error instanceof ProfileMergeError) {
        set.status = error.status
        return envelope(error.code, error.message)
      }
      if (error instanceof SchoolWallError) {
        set.status = error.status
        return envelope(error.code, error.message)
      }
      if (error instanceof InvalidInstitutionIdError) {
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
        schoolAdmin: deps.schoolAdmin,
        requireAdminEnabled: deps.requireAdminEnabled ?? true,
        internalToken: deps.internalToken,
      }),
    )
    .use(invitationRoutes({ people: deps.people, internalToken: deps.internalToken }))
    .use(
      enrollmentRoutes({
        enrollments: deps.enrollments,
        murals: deps.murals,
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

  if (deps.schools) {
    app.use(schoolRoutes({ schools: deps.schools, internalToken: deps.internalToken }))
  }
  if (deps.students) {
    app.use(studentRoutes({ students: deps.students, internalToken: deps.internalToken }))
  }
  if (deps.activities) {
    app.use(
      activityRoutes({
        activities: deps.activities,
        internalToken: deps.internalToken,
        ...(deps.schoolAccess ? { access: deps.schoolAccess } : {}),
      }),
    )
  }
  if (deps.schoolAccess) {
    app.use(schoolAccessRoutes({ access: deps.schoolAccess, internalToken: deps.internalToken }))
    if (deps.activities)
      app
        .use(
          schoolStudentRoutes({
            access: deps.schoolAccess,
            activities: deps.activities,
            internalToken: deps.internalToken,
          }),
        )
        .use(
          schoolStudentInternalRoutes({
            access: deps.schoolAccess,
            activities: deps.activities,
            internalToken: deps.internalToken,
          }),
        )
  }
  if (deps.schoolPeople) {
    app.use(schoolPeopleRoutes({ people: deps.schoolPeople, internalToken: deps.internalToken }))
  }
  if (deps.profileMergePeer) {
    app.use(
      profileMergeRoutes({ service: deps.profileMergePeer, internalToken: deps.internalToken }),
    )
  }
  if (deps.profileClassBands) {
    app.use(
      profileClassBandsRoutes({ bands: deps.profileClassBands, internalToken: deps.internalToken }),
    )
  }
  if (deps.schoolWorkshops) {
    app.use(
      schoolWorkshopsRoutes({ workshops: deps.schoolWorkshops, internalToken: deps.internalToken }),
    )
  }
  if (deps.schoolWall) {
    app.use(schoolWallSpaceRoutes({ wall: deps.schoolWall, internalToken: deps.internalToken }))
    if (deps.schoolAccess)
      app.use(
        schoolWallStudentRoutes({
          wall: deps.schoolWall,
          access: deps.schoolAccess,
          internalToken: deps.internalToken,
        }),
      )
  }
  if (deps.classRanking) {
    app.use(
      classRankingSpaceRoutes({ ranking: deps.classRanking, internalToken: deps.internalToken }),
    )
    if (deps.schoolAccess)
      app.use(
        classRankingStudentRoutes({
          ranking: deps.classRanking,
          access: deps.schoolAccess,
          internalToken: deps.internalToken,
        }),
      )
  }
  if (deps.gameRooms) {
    app.use(
      schoolGameRoomsSpaceRoutes({ rooms: deps.gameRooms, internalToken: deps.internalToken }),
    )
    app.use(schoolGameRoomsInternalRoutes({ rooms: deps.gameRooms, token: deps.gameRoomsToken }))
  }
  if (deps.schoolAdmin) {
    app.use(
      schoolAdminRoutes({
        schoolAdmin: deps.schoolAdmin,
        requireAdminEnabled: deps.requireAdminEnabled ?? true,
        internalToken: deps.internalToken,
      }),
    )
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
