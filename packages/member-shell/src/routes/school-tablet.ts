import 'server-only'
import {
  SCHOOL_HELP_CALL_PART_MAX,
  SCHOOL_MESSAGE_MAX,
  type SchoolStudentActivityView,
} from '@sistemazero/core/institutions'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import type { SchoolBadgePreviewView, SchoolTabletDeviceView } from '../lib/school-tablet'
import { bearerGatewayFetch, type GatewayResponse, publicAuthPost } from '../server/gateway'
import type { SchoolTabletModule } from '../server/school-tablet'
import { verifySchoolAccessToken } from '../server/session'

const NO_STORE = { 'cache-control': 'no-store' }
const id = z.string().uuid()
const registerInput = z.strictObject({ code: z.string().trim().min(1).max(20) })
// O crachá pelo código digitado ou pelo QR da câmera, nunca os dois.
const badgeInput = z.union([
  z.strictObject({ code: z.string().trim().min(1).max(20) }),
  z.strictObject({ qr: z.string().trim().min(1).max(80) }),
])
const messageInput = z.strictObject({
  body: z
    .string()
    .min(1)
    .max(SCHOOL_MESSAGE_MAX * 3),
})
const helpInput = z.strictObject({
  part: z
    .string()
    .max(SCHOOL_HELP_CALL_PART_MAX * 2)
    .optional(),
})
const positionInput = z.strictObject({ seconds: z.number().int().min(0).max(86_400) })

type Params = { params: Promise<{ id: string }> }
type LessonParams = { params: Promise<{ lessonId: string }> }

function error(code: string, status: number) {
  return NextResponse.json({ error: { code } }, { status, headers: NO_STORE })
}
function result(response: GatewayResponse<unknown>) {
  return NextResponse.json(response.body, {
    status: response.status,
    headers: {
      ...NO_STORE,
      ...(response.retryAfter ? { 'retry-after': response.retryAfter } : {}),
    },
  })
}
async function bodyOf(req: Request): Promise<unknown> {
  return req.json().catch(() => null)
}

/**
 * Lote K (Sistema Zero Escola): o BFF do tablet da escola no Kids (`/api/escola/*`). As rotas do
 * Auth do tablet (preparar, o "É você?", entrar, renovar e sair) e as rotas do aluno que a borda
 * abre para a sessão do crachá (as quatro do serviço das escolas, as três da aula da Jornada e a
 * tentativa da biblioteca). Nada mais: a sessão do crachá não chega a nenhuma outra rota do app (o
 * `claimsToUser` a recusa) e a borda a prende a estas.
 *
 * - O token do aparelho nunca sai do servidor (só o cookie HttpOnly).
 * - As mutações exigem a prova da página (`x-sz-session` = a sessão do crachá de agora): a página
 *   do colega anterior, esquecida aberta, não fala em nome de quem entrou depois.
 */
export function createSchoolTabletRoutes({ tablet }: { tablet: SchoolTabletModule }) {
  /** A sessão do crachá de agora e a prova da página (mutação: obrigatória e igual). */
  async function guard(req: Request, write: boolean) {
    const session = await tablet.readSession()
    if (!session) return { denied: error('SCHOOL_SESSION_REQUIRED', 401) } as const
    const expected = req.headers.get('x-sz-session')
    if ((expected && expected !== session.sessionId) || (write && expected !== session.sessionId))
      return { denied: error('SESSION_CHANGED', 409) } as const
    return { session } as const
  }
  async function deviceOr409() {
    const deviceToken = await tablet.getDeviceToken()
    return deviceToken ? { deviceToken } : { denied: error('SCHOOL_DEVICE_REQUIRED', 409) }
  }
  async function activityId(ctx: Params) {
    const parsed = id.safeParse((await ctx.params).id)
    return parsed.success ? parsed.data.toLowerCase() : null
  }
  async function lessonId(ctx: LessonParams) {
    const parsed = id.safeParse((await ctx.params).lessonId)
    return parsed.success ? parsed.data.toLowerCase() : null
  }

  return {
    /** O tablet deste navegador (GET) e preparar com o código de 10 minutos do app Escola (POST). */
    schoolTabletDevice: {
      GET: async () => {
        const device = await tablet.recognize()
        if (device === 'unavailable') return error('SERVICE_UNAVAILABLE', 503)
        if (device === null && (await tablet.getDeviceToken())) await tablet.clearDevice()
        return NextResponse.json({ device }, { headers: NO_STORE })
      },
      POST: async (req: Request) => {
        const parsed = registerInput.safeParse(await bodyOf(req))
        if (!parsed.success) return error('INVALID_INPUT', 400)
        const response = await publicAuthPost<{
          deviceToken?: string
          device?: SchoolTabletDeviceView
        }>('/auth/school/device/register', { code: parsed.data.code })
        if (response.status !== 201 || !response.body?.deviceToken || !response.body.device)
          return result(response)
        // Preparar de novo troca o aparelho: a sessão do crachá de antes não vale mais aqui.
        await tablet.setDeviceToken(response.body.deviceToken)
        await tablet.clearAccess()
        return NextResponse.json(
          { device: response.body.device },
          { status: 201, headers: NO_STORE },
        )
      },
    },
    /** O "É você?": o apelido, a turma e a escola do crachá, sem abrir a sessão. */
    schoolTabletBadge: {
      POST: async (req: Request) => {
        const parsed = badgeInput.safeParse(await bodyOf(req))
        if (!parsed.success) return error('INVALID_INPUT', 400)
        const device = await deviceOr409()
        if ('denied' in device) return device.denied
        const response = await publicAuthPost<{ badge?: SchoolBadgePreviewView }>(
          '/auth/school/badge',
          { deviceToken: device.deviceToken, ...parsed.data },
        )
        if (response.status === 401) await tablet.clearDevice()
        return result(response)
      },
    },
    /** "Sou eu, entrar": abre a sessão do crachá neste tablet (a anterior do tablet acaba). */
    schoolTabletEnter: {
      POST: async (req: Request) => {
        const parsed = badgeInput.safeParse(await bodyOf(req))
        if (!parsed.success) return error('INVALID_INPUT', 400)
        const device = await deviceOr409()
        if ('denied' in device) return device.denied
        const response = await publicAuthPost<{
          tokens?: { accessToken?: string }
          profile?: { nickname?: string }
          session?: { idleExpiresAt?: string; expiresAt?: string }
        }>('/auth/school/enter', { deviceToken: device.deviceToken, ...parsed.data })
        if (response.status === 401) await tablet.clearDevice()
        const token = response.body?.tokens?.accessToken
        if (response.status !== 200 || !token) return result(response)
        const verdict = await verifySchoolAccessToken(token)
        if (!verdict.ok) return error('SERVICE_UNAVAILABLE', 502)
        await tablet.setAccess(token)
        const nickname = response.body?.profile?.nickname ?? ''
        if (nickname) await tablet.setNickname(verdict.claims.sessionId, nickname)
        return NextResponse.json(
          {
            profile: { nickname },
            session: {
              sessionId: verdict.claims.sessionId,
              idleExpiresAt: verdict.claims.expiresAt,
            },
          },
          { headers: NO_STORE },
        )
      },
    },
    /** Atividade no tablet: mais 10 minutos parada (até as 4 horas). Encerrada: 401 e o cookie sai. */
    schoolTabletRenew: {
      POST: async (req: Request) => {
        const checked = await guard(req, true)
        if ('denied' in checked) return checked.denied
        const device = await deviceOr409()
        if ('denied' in device) return device.denied
        const access = await tablet.getAccessToken()
        if (!access) return error('SCHOOL_SESSION_REQUIRED', 401)
        const response = await bearerGatewayFetch<{ tokens?: { accessToken?: string } }>(
          '/auth/school/session/renew',
          { method: 'POST', body: { deviceToken: device.deviceToken } },
          access,
        )
        if (response.status === 401) {
          await tablet.clearAccess()
          return error('SCHOOL_SESSION_ENDED', 401)
        }
        const token = response.body?.tokens?.accessToken
        if (response.status !== 200 || !token) return result(response)
        const verdict = await verifySchoolAccessToken(token)
        if (!verdict.ok || verdict.claims.sessionId !== checked.session.sessionId)
          return error('SERVICE_UNAVAILABLE', 502)
        await tablet.setAccess(token)
        return NextResponse.json(
          {
            session: {
              sessionId: verdict.claims.sessionId,
              idleExpiresAt: verdict.claims.expiresAt,
            },
          },
          { headers: NO_STORE },
        )
      },
    },
    /**
     * Sair (K6): encerra a sessão aberta neste tablet no Auth e apaga o cookie (sempre, também com o
     * Auth fora: ninguém mais usa a sessão neste tablet, e ela vence sozinha com 10 minutos parada).
     * Com a sessão viva, só a página dela sai (a prova `x-sz-session`).
     */
    schoolTabletExit: {
      POST: async (req: Request) => {
        const session = await tablet.readSession()
        if (session && req.headers.get('x-sz-session') !== session.sessionId)
          return error('SESSION_CHANGED', 409)
        const deviceToken = await tablet.getDeviceToken()
        const response = deviceToken
          ? await publicAuthPost('/auth/school/session/exit', { deviceToken })
          : null
        await tablet.clearAccess()
        return NextResponse.json(
          { ok: true, revoked: response?.status === 200 },
          { headers: NO_STORE },
        )
      },
    },
    /** As atividades abertas que o aluno recebeu ("Da escola", K2, K4 e K7). */
    schoolActivities: {
      GET: async (req: Request) => {
        const checked = await guard(req, false)
        if ('denied' in checked) return checked.denied
        return result(
          await tablet.gatewayFetch<{ activities?: SchoolStudentActivityView[] }>(
            '/institutions/school-student/activities',
          ),
        )
      },
    },
    /** Abrir a atividade (K3): a instrução de agora; a versão vista fica guardada. */
    schoolActivityOpen: {
      POST: async (req: Request, ctx: Params) => {
        const checked = await guard(req, true)
        if ('denied' in checked) return checked.denied
        const activity = await activityId(ctx)
        if (!activity) return error('INVALID_INPUT', 400)
        return result(
          await tablet.gatewayFetch(`/institutions/school-student/activities/${activity}/open`, {
            method: 'POST',
            body: {},
          }),
        )
      },
    },
    /** Os recados da atividade (K4, GET; abrir marca os da professora) e o recado do aluno (POST). */
    schoolActivityMessages: {
      GET: async (req: Request, ctx: Params) => {
        const checked = await guard(req, false)
        if ('denied' in checked) return checked.denied
        const activity = await activityId(ctx)
        if (!activity) return error('INVALID_INPUT', 400)
        const cursor = new URL(req.url).searchParams.get('cursor')
        return result(
          await tablet.gatewayFetch(`/institutions/school-student/activities/${activity}/thread`, {
            query: { cursor: cursor && cursor.length <= 200 ? cursor : undefined },
          }),
        )
      },
      POST: async (req: Request, ctx: Params) => {
        const checked = await guard(req, true)
        if ('denied' in checked) return checked.denied
        const activity = await activityId(ctx)
        const parsed = messageInput.safeParse(await bodyOf(req))
        if (!activity || !parsed.success) return error('INVALID_INPUT', 400)
        return result(
          await tablet.gatewayFetch(
            `/institutions/school-student/activities/${activity}/messages`,
            { method: 'POST', body: { body: parsed.data.body } },
          ),
        )
      },
    },
    /**
     * "Chamar a professora" (K3): o recado marcado (`kind: 'ajuda'`) na conversa da própria
     * atividade. A escola e o perfil vêm da sessão do crachá na borda, nunca do navegador.
     */
    schoolActivityHelp: {
      POST: async (req: Request, ctx: Params) => {
        const checked = await guard(req, true)
        if ('denied' in checked) return checked.denied
        const activity = await activityId(ctx)
        const parsed = helpInput.safeParse((await bodyOf(req)) ?? {})
        if (!activity || !parsed.success) return error('INVALID_INPUT', 400)
        return result(
          await tablet.gatewayFetch(
            `/institutions/school-student/activities/${activity}/messages`,
            {
              method: 'POST',
              body: { kind: 'ajuda', ...(parsed.data.part ? { part: parsed.data.part } : {}) },
            },
          ),
        )
      },
    },
    /** A tentativa da escola na atividade da biblioteca (sem conta nem família). */
    schoolActivityAttempt: {
      POST: async (req: Request, ctx: Params) => {
        const checked = await guard(req, true)
        if ('denied' in checked) return checked.denied
        const activity = await activityId(ctx)
        if (!activity) return error('INVALID_INPUT', 400)
        return result(
          await tablet.gatewayFetch(`/members/school-student/activities/${activity}/attempt`, {
            method: 'POST',
            timeoutMs: 20_000,
          }),
        )
      },
    },
    /** A aula da Jornada pela vaga da escola (ler). */
    schoolLesson: {
      GET: async (req: Request, ctx: LessonParams) => {
        const checked = await guard(req, false)
        if ('denied' in checked) return checked.denied
        const lesson = await lessonId(ctx)
        if (!lesson) return error('INVALID_INPUT', 400)
        return result(await tablet.gatewayFetch(`/members/school-student/lessons/${lesson}`))
      },
    },
    /** A posição do vídeo da aula. */
    schoolLessonPosition: {
      PUT: async (req: Request, ctx: LessonParams) => {
        const checked = await guard(req, true)
        if ('denied' in checked) return checked.denied
        const lesson = await lessonId(ctx)
        const parsed = positionInput.safeParse(await bodyOf(req))
        if (!lesson || !parsed.success) return error('INVALID_INPUT', 400)
        return result(
          await tablet.gatewayFetch(`/members/school-student/lessons/${lesson}/position`, {
            method: 'PUT',
            body: parsed.data,
          }),
        )
      },
    },
    /** Concluir a aula (409 `SCHOOL_LESSON_GATED` quando a aula pede o que só a conta guarda). */
    schoolLessonComplete: {
      POST: async (req: Request, ctx: LessonParams) => {
        const checked = await guard(req, true)
        if ('denied' in checked) return checked.denied
        const lesson = await lessonId(ctx)
        if (!lesson) return error('INVALID_INPUT', 400)
        return result(
          await tablet.gatewayFetch(`/members/school-student/lessons/${lesson}/complete`, {
            method: 'POST',
          }),
        )
      },
    },
  }
}
