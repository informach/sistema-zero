import 'server-only'
import type {
  InstitutionPersonView,
  SchoolActivitiesPageView,
  SchoolActivityDetailView,
  SchoolActivityResultsView,
  SchoolChargeSpaceView,
  SchoolClassRankingStaffView,
  SchoolClassSessionView,
  SchoolClassStudentView,
  SchoolClassView,
  SchoolContractSummaryView,
  SchoolDeviceView,
  SchoolEducatorDelegationView,
  SchoolImplantationView,
  SchoolImportBatchView,
  SchoolStudentsView,
  SchoolTeacherAttentionView,
  SchoolTeacherClassView,
  SchoolThreadView,
  SchoolUnitView,
  SchoolWallAttentionView,
  SchoolWallReviewView,
  SchoolWorkshopCourseView,
  SchoolWorkshopLimits,
  SchoolWorkshopOfferingView,
  SchoolWorkshopScheduleView,
  SchoolYearView,
} from '@sistemazero/core/institutions'
import {
  parseSchoolWallAttention,
  parseSchoolWallReviewView,
  SchoolClassRankingStaffViewSchema,
} from '@sistemazero/core/institutions'
import {
  type SchoolClassGameRooms,
  type SchoolClassGameRoomsLog,
  SchoolClassGameRoomsLogSchema,
  SchoolClassGameRoomsSchema,
  type SchoolUnitGameRooms,
  SchoolUnitGameRoomsSchema,
} from '@sistemazero/core/multiplayer/school-rooms'
import { cache } from 'react'
import { shell } from './shell-context'
import { schoolPath } from './space-bff'

/**
 * As leituras das páginas do Escola (A2), pelo espaço da escola no serviço das escolas, de Server
 * Component: `gatewayFetchReadonly` (não renova token; o proxy já renovou). Cada leitura diz se deu
 * certo e, se não, o status: a página mostra o estado de erro daquela parte, nunca um número
 * inventado. Deduplicadas pelo React no mesmo pedido.
 */

export type SchoolRead<T> = { ok: true; data: T } | { ok: false; status: number }

type Query = Record<string, string | number | undefined | null>

/**
 * Revisão da A2: o corpo do 200 precisa ter a parte que a tela usa (a régua de cada leitura).
 * Sem ela, a leitura falha com 502 (resposta que não é a do contrato) e a página mostra o cartão de
 * erro daquela parte, em vez de ler `undefined` e quebrar.
 */
type Shape = (body: Record<string, unknown>) => boolean

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const listOf =
  (key: string): Shape =>
  (body) =>
    Array.isArray(body[key])

async function readSpace<T>(
  institutionId: string,
  rest: string,
  shape: Shape,
  query?: Query,
): Promise<SchoolRead<T>> {
  try {
    const res = await shell.gateway.gatewayFetchReadonly<T>(schoolPath({ institutionId }, rest), {
      ...(query ? { query } : {}),
    })
    if (res.status !== 200) return { ok: false, status: res.status }
    return isObject(res.body) && shape(res.body)
      ? { ok: true, data: res.body as T }
      : { ok: false, status: 502 }
  } catch {
    return { ok: false, status: 503 }
  }
}

export const readUnit = cache((institutionId: string) =>
  readSpace<{ school: SchoolUnitView }>(
    institutionId,
    '',
    (body) =>
      isObject(body.school) &&
      isObject(body.school.institution) &&
      typeof body.school.institution.name === 'string',
  ),
)

export const readImplantation = cache((institutionId: string) =>
  readSpace<SchoolImplantationView>(institutionId, '/implantation', listOf('steps')),
)

/** O contrato em vigor (só a gestão; `contract: null` sem contrato em vigor). */
export const readContract = cache((institutionId: string) =>
  readSpace<{ contract: SchoolContractSummaryView | null }>(
    institutionId,
    '/contract',
    (body) => body.contract === null || isObject(body.contract),
  ),
)

/** As cobranças (só a gestão). */
export const readCharges = cache((institutionId: string) =>
  readSpace<{ charges: SchoolChargeSpaceView[] }>(institutionId, '/charges', listOf('charges')),
)

export const readYears = cache((institutionId: string) =>
  readSpace<{ years: SchoolYearView[] }>(institutionId, '/years', listOf('years')),
)

/** As turmas (de um ano letivo, ou de todos). */
export const readClasses = cache((institutionId: string, yearId?: string) =>
  readSpace<{ classes: SchoolClassView[] }>(
    institutionId,
    '/classes',
    listOf('classes'),
    yearId ? { yearId } : undefined,
  ),
)

/** As pessoas da escola (gestão e coordenação). */
// ── Oficinas da escola (E-9) ──────────────────────────────────────────────────────────────

/** As delegações e os limites das Oficinas (gestão e coordenação; o professor recebe 403). */
export const readDelegations = cache((institutionId: string) =>
  readSpace<{
    delegations: SchoolEducatorDelegationView[]
    limits: SchoolWorkshopLimits | null
    educatorsInUse: number
  }>(institutionId, '/educator-delegations', listOf('delegations')),
)

/** As ofertas (quem escolhe o conteúdo). */
export const readWorkshopOfferings = cache((institutionId: string) =>
  readSpace<{ offerings: SchoolWorkshopOfferingView[] }>(
    institutionId,
    '/workshop-offerings',
    listOf('offerings'),
  ),
)

/** Os cursos ao vivo que a escola pode escolher, nos formatos do contrato. */
export const readWorkshopCourses = cache((institutionId: string) =>
  readSpace<{ courses: SchoolWorkshopCourseView[] }>(
    institutionId,
    '/workshop-courses',
    listOf('courses'),
  ),
)

/** As agendas (quem conduz vê as dele). */
export const readWorkshopSchedules = cache((institutionId: string) =>
  readSpace<{ schedules: SchoolWorkshopScheduleView[] }>(
    institutionId,
    '/workshop-schedules',
    listOf('schedules'),
  ),
)

export const readPeople = cache((institutionId: string) =>
  readSpace<{ people: InstitutionPersonView[] }>(institutionId, '/people', listOf('people')),
)

export const readStudents = cache(
  (institutionId: string, classId?: string, status?: string, cursor?: string, limit?: number) =>
    readSpace<SchoolStudentsView>(
      institutionId,
      '/students',
      (body) => Array.isArray(body.students) && isObject(body.counts),
      { classId, status, cursor, limit },
    ),
)

export const readDevices = cache((institutionId: string) =>
  readSpace<{ devices: SchoolDeviceView[] }>(institutionId, '/devices', listOf('devices')),
)

/** As atividades (abertas sem dizer), as mais novas primeiro. */
export const readActivities = cache(
  (institutionId: string, state = 'abertas', classId?: string, limit = 100) =>
    readSpace<SchoolActivitiesPageView>(institutionId, '/activities', listOf('items'), {
      state,
      classId,
      limit,
    }),
)

export const readImport = cache((institutionId: string, batchId: string) =>
  readSpace<{ batch: SchoolImportBatchView }>(
    institutionId,
    `/imports/${encodeURIComponent(batchId)}`,
    (body) => isObject(body.batch),
  ),
)

// ── As telas do professor (A3) ──────────────────────────────────────────────────────────────

const seg = (id: string) => encodeURIComponent(id)

/** As turmas em que a pessoa dá aula (P1), com a vista inteira de cada uma. */
export const readMyClasses = cache((institutionId: string) =>
  readSpace<{ classes: SchoolTeacherClassView[] }>(institutionId, '/my-classes', listOf('classes')),
)

/** Os alunos da turma com a matrícula aberta (P2 e P5). */
export const readClassStudents = cache((institutionId: string, classId: string) =>
  readSpace<{ students: SchoolClassStudentView[] }>(
    institutionId,
    `/classes/${seg(classId)}/students`,
    listOf('students'),
  ),
)

/**
 * Trilhas por faixa (U3, aba Combinados): o ranking do mês da turma (`{enabled: false}` desligado).
 * A resposta é conferida pelo contrato do core; torta, a leitura falha (502).
 */
export const readClassRanking = cache((institutionId: string, classId: string) =>
  readSpace<SchoolClassRankingStaffView>(
    institutionId,
    `/classes/${seg(classId)}/ranking`,
    (body) => SchoolClassRankingStaffViewSchema.safeParse(body).success,
  ),
)

/**
 * Multiplayer na escola (23/12/2026): a aba "Salas de jogo" da turma (o combinado, as salas abertas
 * e o registro de hoje). O professor só nas turmas dele, a coordenação em todas; a gestão recebe
 * 403 (ela vê só a Visão da unidade). Conferida pelo contrato do Core; torta, 502.
 */
export const readClassGameRooms = cache((institutionId: string, classId: string) =>
  readSpace<SchoolClassGameRooms>(
    institutionId,
    `/classes/${seg(classId)}/game-rooms`,
    (body) => SchoolClassGameRoomsSchema.safeParse(body).success,
  ),
)

/**
 * Multiplayer na escola: o registro completo das salas de jogo da turma no período (Relatórios,
 * gestão e coordenação; só leitura).
 */
export const readClassGameRoomsLog = cache(
  (institutionId: string, classId: string, from: string, to: string) =>
    readSpace<SchoolClassGameRoomsLog>(
      institutionId,
      `/classes/${seg(classId)}/game-rooms/log`,
      (body) => SchoolClassGameRoomsLogSchema.safeParse(body).success,
      { de: from, ate: to },
    ),
)

/** O cartão "Salas de jogo agora" da Visão da unidade (gestão e coordenação). */
export const readUnitGameRooms = cache((institutionId: string) =>
  readSpace<SchoolUnitGameRooms>(
    institutionId,
    '/game-rooms',
    (body) => SchoolUnitGameRoomsSchema.safeParse(body).success,
  ),
)

/** A atividade com quem recebeu, as versões da instrução e quem entrou depois (P7). */
export const readActivity = cache((institutionId: string, activityId: string) =>
  readSpace<{ activity: SchoolActivityDetailView }>(
    institutionId,
    `/activities/${seg(activityId)}`,
    (body) =>
      isObject(body.activity) &&
      isObject(body.activity.content) &&
      Array.isArray(body.activity.recipients),
  ),
)

/**
 * O que cada aluno fez (P1, P2, P6, P7 e P8). Uma turma tem até 40 alunos: a página de 60 traz a
 * turma inteira de uma vez.
 */
export const readResults = cache((institutionId: string, activityId: string) =>
  readSpace<SchoolActivityResultsView>(
    institutionId,
    `/activities/${seg(activityId)}/results`,
    (body) => Array.isArray(body.rows) && isObject(body.counts) && isObject(body.content),
    { limit: 60 },
  ),
)

/** A conversa da atividade com um aluno, os recados mais novos primeiro (P8). */
export const readThread = cache((institutionId: string, activityId: string, enrollmentId: string) =>
  readSpace<SchoolThreadView>(
    institutionId,
    `/activities/${seg(activityId)}/threads/${seg(enrollmentId)}`,
    listOf('messages'),
    { limit: 100 },
  ),
)

/**
 * Revisão da A3: o que pede a atenção de quem dá aula (P1), contado no serviço das escolas nas turmas
 * da pessoa: os recados de alunos sem ler e os trabalhos para olhar, por atividade (as abertas e as
 * encerradas com recado sem ler).
 */
export const readTeacherAttention = cache((institutionId: string) =>
  readSpace<SchoolTeacherAttentionView>(
    institutionId,
    '/attention',
    (body) => Array.isArray(body.items) && typeof body.progressUnavailable === 'boolean',
  ),
)

/**
 * C4: o mural da turma (P2, aba "Mural da turma"): os jogos esperando a equipe e os que estão no
 * mural, só da turma, conferidos pela régua do core. O serviço confere de novo quem alcança a turma.
 */
export const readWallReview = cache((institutionId: string, classId: string) =>
  readSpace<SchoolWallReviewView>(
    institutionId,
    '/wall',
    (body) => parseSchoolWallReviewView(body) !== null,
    { classId },
  ),
)

/** C4: quantos jogos esperam a pessoa (P1, "Pede sua atenção"), no total e por turma. */
export const readWallAttention = cache((institutionId: string) =>
  readSpace<SchoolWallAttentionView>(
    institutionId,
    '/wall/attention',
    (body) => parseSchoolWallAttention(body) !== null,
  ),
)

/** A aula em sala aberta agora na turma (`session: null` sem aula). */
export const readClassSession = cache((institutionId: string, classId: string) =>
  readSpace<{ session: SchoolClassSessionView | null }>(
    institutionId,
    `/classes/${seg(classId)}/session`,
    (body) => body.session === null || isObject(body.session),
  ),
)

/** O ano letivo em andamento; sem ele, o planejado mais novo. */
export function currentYear(years: readonly SchoolYearView[]): SchoolYearView | null {
  return (
    years.find((year) => year.status === 'ativo') ??
    [...years]
      .filter((year) => year.status === 'planejado')
      .sort((a, b) => b.startsOn.localeCompare(a.startsOn))[0] ??
    null
  )
}
