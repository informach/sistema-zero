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
 */

import { randomUUID } from 'node:crypto'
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
  /** O fim do token da sessão do crachá (ISO). */
  readonly expiresAt: string
}

export interface SchoolInstitutions {
  readonly url: string
  readonly token: string
  enroll(pupil: SchoolPupil): void
  /** O cliente do serviço das escolas para o serviço de salas (depois que ele subir). */
  connect(roomsEndpoint: string): void
  rooms(): MultiplayerSchoolClient
  stop(): Promise<void>
}

/** O serviço das escolas de mentira: a turma de agora de cada aluno e as ações da equipe. */
export function startSchoolInstitutions(): SchoolInstitutions {
  const token = `token-da-escola-do-ensaio-${randomUUID()}`
  const standings = new Map<string, SchoolRoomStanding>()
  const server = Bun.serve({
    port: 0,
    hostname: '127.0.0.1',
    async fetch(request) {
      const url = new URL(request.url)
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
 * Um aluno da escola com a sessão do crachá aberta num tablet próprio, pelo Auth de verdade: o
 * perfil da escola, o crachá do ano letivo, o tablet preparado e a entrada pelo código do crachá.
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
  const device = await authPost<{ code: string }>(
    auth,
    '/auth/internal/school/device-codes',
    {
      institutionId: input.institutionId,
      institutionName: input.institutionName,
      createdBy: staff,
      label: 'Tablet do ensaio',
      location: null,
    },
    true,
  )
  const registered = await authPost<{ deviceToken: string }>(
    auth,
    '/auth/school/device/register',
    { code: device.code },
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
    expiresAt: new Date(claims.exp * 1000).toISOString(),
  }
}
