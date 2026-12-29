/**
 * As peças do ensaio do Multiplayer na escola (`online-stack.ts` com `MP_ONLINE_STACK_SCHOOL=1`):
 *
 * - O aluno do crachá de verdade: o Auth real cria o perfil da escola, o crachá, o tablet e a sessão
 *   do crachá (as rotas internas do serviço das escolas e as do tablet), e a borda confere a sessão
 *   no Auth a cada pedido.
 * - O serviço das escolas fica de mentira só no que é dele: a turma de agora de cada aluno (a rota
 *   `SCHOOL_ROOM_STANDING_PATH` que o serviço de salas pergunta) e as ações da equipe, que vão ao
 *   serviço de salas pelo cliente REAL do serviço das escolas (`MultiplayerSchoolClient`), com o
 *   token do par, como o professor da turma e a coordenação no app Escola.
 * - Na aula do tablet (`lesson`), também o que a professora mandou: a atividade da aula da Jornada
 *   que o tablet lista (`/institutions/school-student/activities`, pela borda com a sessão do
 *   crachá) e a resposta ao Members de que o aluno recebeu esta aula (a liberação da trava de
 *   sequência, `/institutions/internal/school-student/lesson-assignment`, pela borda com o HMAC
 *   `members`). As duas conferem o token interno que a borda injeta.
 */

import { randomUUID } from 'node:crypto'
import type { SchoolStudentActivityView } from '@sistemazero/core/institutions'
import {
  SCHOOL_ROOM_STANDING_PATH,
  SCHOOL_ROOMS_TOKEN_HEADER,
  type SchoolRoomStanding,
  SchoolRoomStandingRequestSchema,
} from '@sistemazero/core/multiplayer/school-rooms'
import { MultiplayerSchoolClient } from '../../../institutions/src/infrastructure/gateways/multiplayer-school.client'
import type { AuthService } from './kids-family'

export interface SchoolPupil {
  readonly profileId: string
  readonly nickname: string
  readonly institutionId: string
  readonly classId: string
  readonly className: string
  readonly deviceToken: string
  readonly accessToken: string
  readonly sessionId: string
  readonly deviceId: string
  readonly badgeId: string
  /** O código do crachá do ano letivo (o aluno o digita na entrada do tablet). */
  readonly badgeCode: string
  /** O nome da escola (o mesmo do crachá e do tablet). */
  readonly institutionName: string
  /** O fim do token da sessão do crachá (ISO). */
  readonly expiresAt: string
}

/** A atividade da aula da Jornada que a professora mandou para uma turma (a aula do tablet). */
export interface SchoolLessonActivity {
  readonly activityId: string
  readonly classId: string
  readonly className: string
  readonly courseId: string
  readonly courseTitle: string
  readonly lessonId: string
  readonly lessonTitle: string
}

export interface SchoolInstitutions {
  readonly url: string
  readonly token: string
  /** O token interno que a borda injeta nas rotas `/institutions/*`. */
  readonly internalToken: string
  enroll(pupil: SchoolPupil): void
  /** A aula que a professora mandou para a turma (a lista do tablet e a liberação da trava). */
  assign(activity: SchoolLessonActivity): void
  /** As perguntas do Members sobre a liberação da aula (perfil e resposta). */
  readonly assignmentQuestions: readonly { profileId: string; assigned: boolean }[]
  /** O cliente do serviço das escolas para o serviço de salas (depois que ele subir). */
  connect(roomsEndpoint: string): void
  rooms(): MultiplayerSchoolClient
  stop(): Promise<void>
}

/** O serviço das escolas de mentira: a turma de agora de cada aluno e as ações da equipe. */
export function startSchoolInstitutions(): SchoolInstitutions {
  const token = `token-da-escola-do-ensaio-${randomUUID()}`
  const internalToken = `token-interno-da-escola-do-ensaio-${randomUUID()}`
  const standings = new Map<string, SchoolRoomStanding>()
  const activities: SchoolLessonActivity[] = []
  const assignmentQuestions: { profileId: string; assigned: boolean }[] = []
  /** A turma de agora do perfil (a mesma resposta que o serviço de salas recebe). */
  const classOf = (profileId: string) => {
    const standing = standings.get(profileId.toLowerCase())
    return standing?.allowed ? standing.classId : null
  }
  /** As rotas da aula do tablet: só pela borda, com o token interno que ela injeta. */
  async function lessonRoute(request: Request, url: URL): Promise<Response | null> {
    if (request.headers.get('x-internal-token') !== internalToken) return null
    if (url.pathname === '/institutions/school-student/activities' && request.method === 'GET') {
      // A sessão do crachá que a borda conferiu: o perfil é o `x-auth-user-id`.
      const classId = classOf(request.headers.get('x-auth-user-id') ?? '')
      const listed: SchoolStudentActivityView[] = activities
        .filter((activity) => activity.classId === classId)
        .map(
          (activity): SchoolStudentActivityView => ({
            id: activity.activityId,
            className: activity.className,
            content: {
              kind: 'jornada_aula',
              id: activity.lessonId,
              revisionId: activity.activityId,
              title: activity.lessonTitle,
              parentId: activity.courseId,
              parentTitle: activity.courseTitle,
              number: 2,
            },
            instruction: null,
            dueAt: null,
            dueOn: null,
            mayContinueAtHome: false,
            teacherName: 'Carla',
            unreadMessages: 0,
          }),
        )
      return Response.json({ activities: listed })
    }
    if (url.pathname === '/institutions/school-student/class-ranking' && request.method === 'GET')
      return Response.json({ enabled: false })
    if (
      url.pathname === '/institutions/internal/school-student/lesson-assignment' &&
      request.method === 'POST'
    ) {
      const body = (await request.json().catch(() => null)) as {
        institutionId?: string
        profileId?: string
        lessonId?: string
      } | null
      const profileId = body?.profileId ?? ''
      const classId = classOf(profileId)
      const sent = activities.find(
        (activity) => activity.classId === classId && activity.lessonId === body?.lessonId,
      )
      assignmentQuestions.push({ profileId, assigned: Boolean(sent) })
      return Response.json(
        sent
          ? { assigned: true, assignmentId: sent.activityId }
          : { assigned: false, assignmentId: null },
      )
    }
    return null
  }
  const server = Bun.serve({
    port: 0,
    hostname: '127.0.0.1',
    async fetch(request) {
      const url = new URL(request.url)
      const lesson = await lessonRoute(request, url)
      if (lesson) return lesson
      if (url.pathname !== SCHOOL_ROOM_STANDING_PATH || request.method !== 'POST')
        return new Response('rota', { status: 404 })
      if (request.headers.get(SCHOOL_ROOMS_TOKEN_HEADER) !== token)
        return new Response('token', { status: 401 })
      const parsed = SchoolRoomStandingRequestSchema.safeParse(
        await request.json().catch(() => null),
      )
      if (!parsed.success) return new Response('corpo', { status: 400 })
      return Response.json(
        standings.get(parsed.data.profileId.toLowerCase()) ?? {
          allowed: false,
          reason: 'not_enrolled',
        },
      )
    },
  })
  let client: MultiplayerSchoolClient | null = null
  return {
    url: `http://127.0.0.1:${server.port}`,
    token,
    internalToken,
    assignmentQuestions,
    assign(activity) {
      activities.push(activity)
    },
    enroll(pupil) {
      standings.set(pupil.profileId, {
        allowed: true,
        classId: pupil.classId,
        className: pupil.className,
        label: pupil.nickname,
        sessionEndsAt: new Date(Date.now() + 3 * 3_600_000).toISOString(),
      })
    },
    connect(roomsEndpoint) {
      client = new MultiplayerSchoolClient({ url: new URL(roomsEndpoint), token })
    },
    rooms() {
      if (!client) throw new Error('O serviço de salas ainda não subiu.')
      return client
    },
    async stop() {
      await server.stop(true)
    },
  }
}

async function authPost<T>(
  auth: AuthService,
  path: string,
  body: unknown,
  internal: boolean,
): Promise<T> {
  const response = await fetch(`${auth.url}${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(internal
        ? { 'x-internal-token': auth.internalToken, 'x-consumer-id': 'institutions' }
        : {}),
    },
    body: JSON.stringify(body),
  })
  const text = await response.text()
  if (!response.ok) throw new Error(`${path}: ${response.status} ${text}`)
  return JSON.parse(text) as T
}

/**
 * O código de preparar um tablet da escola (o que o adulto gera no app Escola, em Tablets da escola,
 * e vale 10 minutos), pelo Auth de verdade. Cada tablet novo do ensaio pede o seu.
 */
export async function schoolDeviceCode(
  auth: AuthService,
  input: { institutionId: string; institutionName: string },
): Promise<string> {
  const device = await authPost<{ code: string }>(
    auth,
    '/auth/internal/school/device-codes',
    {
      institutionId: input.institutionId,
      institutionName: input.institutionName,
      createdBy: randomUUID(),
      label: 'Tablet do ensaio',
      location: null,
    },
    true,
  )
  return device.code
}

/**
 * Um aluno da escola com a sessão do crachá aberta num tablet próprio, pelo Auth de verdade: o
 * perfil da escola, o crachá do ano letivo, o tablet preparado e a entrada pelo código do crachá.
 * O código do crachá volta junto: no navegador, o aluno entra por outro tablet, pela página real.
 */
export async function schoolPupil(
  auth: AuthService,
  input: {
    institutionId: string
    institutionName: string
    classId: string
    className: string
    fullName: string
  },
): Promise<SchoolPupil> {
  const registrationId = randomUUID()
  const staff = randomUUID()
  const profile = await authPost<{ profileId: string }>(
    auth,
    '/auth/internal/school/profiles',
    {
      requestId: registrationId,
      institutionId: input.institutionId,
      registrationId,
      fullName: input.fullName,
      birthDate: '2015-04-10',
    },
    true,
  )
  const issued = await authPost<{
    badges: { outcome: string; code?: string; nickname?: string; badgeId?: string }[]
  }>(
    auth,
    '/auth/internal/school/badges',
    {
      institutionId: input.institutionId,
      institutionName: input.institutionName,
      issuedBy: staff,
      validThrough: `${new Date().getUTCFullYear() + 1}-01-31`,
      items: [{ registrationId, className: input.className, fullName: input.fullName }],
    },
    true,
  )
  const badge = issued.badges[0]
  if (badge?.outcome !== 'issued' || !badge.code)
    throw new Error(`crachá não emitido: ${JSON.stringify(issued)}`)
  const registered = await authPost<{ deviceToken: string }>(
    auth,
    '/auth/school/device/register',
    { code: await schoolDeviceCode(auth, input) },
    false,
  )
  const entered = await authPost<{
    tokens: { accessToken: string }
    profile: { id: string; nickname: string }
  }>(auth, '/auth/school/enter', { deviceToken: registered.deviceToken, code: badge.code }, false)
  const claims = JSON.parse(
    Buffer.from(entered.tokens.accessToken.split('.')[1] ?? '', 'base64url').toString('utf8'),
  ) as {
    sub: string
    exp: number
    kids?: { kind?: string; sessionId?: string; deviceId?: string; badgeId?: string }
  }
  if (
    claims.sub !== profile.profileId ||
    claims.kids?.kind !== 'school' ||
    !claims.kids.sessionId ||
    !claims.kids.deviceId ||
    !claims.kids.badgeId
  )
    throw new Error('A sessão do crachá veio sem o perfil ou a sessão.')
  return {
    profileId: profile.profileId.toLowerCase(),
    nickname: entered.profile.nickname,
    institutionId: input.institutionId,
    classId: input.classId,
    className: input.className,
    deviceToken: registered.deviceToken,
    accessToken: entered.tokens.accessToken,
    sessionId: claims.kids.sessionId,
    deviceId: claims.kids.deviceId,
    badgeId: claims.kids.badgeId,
    badgeCode: badge.code,
    institutionName: input.institutionName,
    expiresAt: new Date(claims.exp * 1000).toISOString(),
  }
}
