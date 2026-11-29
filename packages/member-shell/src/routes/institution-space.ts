import {
  AREA_TEXTS,
  parseAssignProfessionalInput,
  parseSpaceInviteInput,
  planWeekSummaryFilename,
  planWeekSummaryText,
} from '@sistemazero/core/institutions'
import { SKILL_IDS } from '@sistemazero/core/skills'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { CREATOR_POST_LABELS } from '../lib/creator-journey-presentation'
import { isSameOriginRequest } from '../lib/csrf'
import {
  areaUpstreamError,
  isAssignmentView,
  isInstitutionChildFileView,
  isInstitutionChildRowView,
  isInstitutionCourtesyItemView,
  isInstitutionMuralView,
  isInstitutionPersonView,
  isUuid,
} from '../lib/institution-space'
import type { MembersAudience } from '../server/clients'
import type { GatewayModule, GatewayResponse } from '../server/gateway'
import type { SessionModule } from '../server/session'

/**
 * O BFF da área das instituições na comunidade adulta (29/11/2026, Famílias e Escolas, lote 19;
 * contrato em `docs/familias-e-escolas/contratos/lote-19-area.md`, seção 3.6). As escritas das
 * páginas de `/instituicao/<id>` e a exportação do resumo da semana, cada uma repassada ao serviço
 * `institutions` pelo gateway com o JWT de quem está na tela (quem autoriza é o serviço, pelo
 * vínculo e pelo convite aceito no banco). Só o app adulto: no Kids tudo responde 404.
 *
 * A régua de todas (o molde do `family()` da inscrição, para o adulto):
 * - sessão da conta adulta, sem perfil e sem Kids (403 `OWN_ACCOUNT_REQUIRED`);
 * - a sessão de suporte, em qualquer modo, recebe 403 `IMPERSONATION_FORBIDDEN` (o "entrar como"
 *   não tem vínculos; a equipe olha pela visita, com a própria conta);
 * - mesma origem (403 `FORBIDDEN`); na exportação, que é um GET de download, o pedido sem site
 *   iniciador (`sec-fetch-site: none`, o endereço aberto direto) também passa;
 * - id que não é uuid recebe 404 sem ir à borda;
 * - o corpo é remontado só com os campos do contrato;
 * - os erros conhecidos passam com o código e a frase do serviço; o resto vira
 *   `SERVICE_UNAVAILABLE` com "Não foi possível concluir agora. Tente de novo em instantes.".
 */
export interface InstitutionSpaceRouteDeps {
  session: Pick<SessionModule, 'getSession'>
  gateway: Pick<GatewayModule, 'gatewayFetch'>
  audience: MembersAudience
}

type Params = Record<string, string>
type Ctx = { params: Promise<Params> }
type Handler = (req: Request, ctx: Ctx) => Promise<Response>

const NO_STORE = { 'cache-control': 'private, no-store' }
const TRY_AGAIN = AREA_TEXTS.actionFailed
const TOO_MANY = 'Muitas tentativas. Aguarde um minuto e tente de novo.'

function fail(status: number, code: string, message?: string) {
  return NextResponse.json(
    { error: message ? { code, message } : { code } },
    { status, headers: NO_STORE },
  )
}

/** Os erros que as telas sabem explicar: passam com o código e a frase do serviço. */
const KNOWN_ERRORS = new Set([
  'FORBIDDEN',
  'VALIDATION_ERROR',
  // A área (lote 19, seção 5.6).
  'CHILD_NOT_FOUND',
  'PROFESSIONAL_INVALID',
  'ENROLLMENT_NOT_FOUND',
  'ENROLLMENT_UNAVAILABLE',
  // Os convites (lote 11).
  'INVITATION_NOT_FOUND',
  'INVITATION_EXISTS',
  'PERSON_ALREADY_ACTIVE',
  'INVITATION_UNAVAILABLE',
  'INSTITUTION_UNAVAILABLE',
  'INSTITUTION_INVALID',
  'INSTITUTION_NOT_FOUND',
  // O plano (lote 18).
  'ASSIGNMENT_INVALID',
  'ASSIGNMENT_NOT_FOUND',
  'ASSIGNMENT_STATE',
  'PLAN_ALREADY_OPEN',
  'LESSON_SET_UNAVAILABLE',
  // A cortesia (lote 16).
  'COURTESY_INVALID',
  'COURTESY_NO_SLOT',
  'COURTESY_EXISTS',
  'COURTESY_UNAVAILABLE',
  'COURTESY_NOT_FOUND',
  'COURTESY_STATE',
  'COURTESY_COUNT_BUSY',
  // O mural (lote 17).
  'MURAL_NOT_CLINIC',
])

function relayError(response: GatewayResponse<unknown>): NextResponse {
  if (response.status === 401) return fail(401, 'UNAUTHENTICATED')
  if (response.status === 429) return fail(429, 'TOO_MANY_ATTEMPTS', TOO_MANY)
  const { code, message } = areaUpstreamError(response.body)
  if (code && KNOWN_ERRORS.has(code) && response.status >= 400 && response.status < 500)
    return fail(response.status, code, message)
  // 502 do auth (`UPSTREAM_ERROR`), rede, rota ausente neste ambiente: tentar de novo.
  return fail(response.status === 502 ? 502 : 503, 'SERVICE_UNAVAILABLE', TRY_AGAIN)
}

/** O corpo JSON até `maxBytes` (vazio = `{}`); grande demais ou quebrado = `undefined`. */
async function readBody(req: Request, maxBytes: number): Promise<unknown> {
  if (Number(req.headers.get('content-length') || 0) > maxBytes) return undefined
  const raw = await req.text().catch(() => '')
  if (raw.length > maxBytes) return undefined
  if (raw.trim() === '') return {}
  try {
    return JSON.parse(raw) as unknown
  } catch {
    return undefined
  }
}

function signals(req: Request) {
  return {
    secFetchSite: req.headers.get('sec-fetch-site'),
    origin: req.headers.get('origin'),
    host: req.headers.get('x-forwarded-host') ?? req.headers.get('host'),
  }
}

const SKILLS = z.enum(SKILL_IDS)
const DAY = z.string().max(40).nullable()
// As réguas de cada campo são do core, no serviço (a frase volta no 400 `ASSIGNMENT_INVALID`):
// aqui só a forma do plano e um teto contra corpo enorme. Nada de tarefa (datas, atraso, nota).
const PlanCreateBody = z.object({
  requestId: z.string().min(1).max(64).nullable().optional(),
  pass: z.boolean(),
  lessonSetId: z.uuid(),
  profileIds: z.array(z.uuid()).length(1),
  objective: z.string().max(1000).nullable().optional(),
  weeklyLessons: z.number().int().min(0).max(99).nullable().optional(),
  reviewOn: DAY.optional(),
  focusSkills: z.array(SKILLS).max(6).optional(),
})
const PlanPatchBody = z.object({
  lessonSetId: z.uuid().optional(),
  objective: z.string().max(1000).nullable().optional(),
  weeklyLessons: z.number().int().min(0).max(99).nullable().optional(),
  reviewOn: DAY.optional(),
  focusSkills: z.array(SKILLS).max(6).optional(),
})
const CourtesyBody = z.object({
  email: z.string().trim().min(1).max(320),
  childName: z.string().max(200),
})
const MuralBody = z.object({ on: z.boolean() })

/** Remonta só os campos presentes (o `undefined` não vai ao serviço). */
function defined<T extends Record<string, unknown>>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as Partial<T>
}

type Remount = (body: unknown) => unknown | null

const record = (value: unknown): Record<string, unknown> | null =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null

/** `{person, emailSent}` do convite pelo espaço (lote 11). */
const personWithEmail: Remount = (body) => {
  const b = record(body)
  return b && isInstitutionPersonView(b.person) && typeof b.emailSent === 'boolean'
    ? { person: b.person, emailSent: b.emailSent }
    : null
}
const personOnly: Remount = (body) => {
  const b = record(body)
  return b && isInstitutionPersonView(b.person) ? { person: b.person } : null
}
const childRow: Remount = (body) => {
  const b = record(body)
  return b && isInstitutionChildRowView(b.child) ? { child: b.child } : null
}
const enrollmentEnded: Remount = (body) => {
  const b = record(body)
  return b && isUuid(b.enrollmentId) && typeof b.endedAt === 'string'
    ? { enrollmentId: b.enrollmentId, endedAt: b.endedAt }
    : null
}
const assignment: Remount = (body) => {
  const b = record(body)
  return b && isAssignmentView(b.assignment) ? { assignment: b.assignment } : null
}
const courtesyIndicated: Remount = (body) => {
  const b = record(body)
  return b && isInstitutionCourtesyItemView(b.courtesy) && typeof b.emailSent === 'boolean'
    ? { courtesy: b.courtesy, emailSent: b.emailSent }
    : null
}
/** Cancelar e parar a cortesia: `{courtesy}` (o serviço do lote 16). */
const courtesyItem: Remount = (body) => {
  const b = record(body)
  return b && isInstitutionCourtesyItemView(b.courtesy) ? { courtesy: b.courtesy } : null
}
const mural: Remount = (body) => (isInstitutionMuralView(body) ? body : null)

export function createInstitutionSpaceRoutes(deps: InstitutionSpaceRouteDeps) {
  /** A régua da sessão (seção 3.6); `null` = pode seguir. */
  async function guard(req: Request, opts: { download?: boolean } = {}): Promise<Response | null> {
    if (deps.audience !== 'adult') return fail(404, 'NOT_FOUND')
    const user = await deps.session.getSession()
    if (!user) return fail(401, 'UNAUTHENTICATED')
    if (user.kids || user.activeProfile) return fail(403, 'OWN_ACCOUNT_REQUIRED')
    if (user.act) return fail(403, 'IMPERSONATION_FORBIDDEN', AREA_TEXTS.impersonationForbidden)
    const origin = signals(req)
    const same = isSameOriginRequest(origin)
    if (!same && !(opts.download && origin.secFetchSite === 'none'))
      return fail(403, 'FORBIDDEN', 'Origem não permitida.')
    return null
  }

  /** Os ids do caminho, todos uuid (minúsculos); `null` = 404 sem ir à borda. */
  async function ids(ctx: Ctx, names: readonly string[]): Promise<string[] | null> {
    const params = await ctx.params
    const out: string[] = []
    for (const name of names) {
      const value = params[name]
      if (!isUuid(value)) return null
      out.push(value.toLowerCase())
    }
    return out
  }

  const space = (institutionId: string) =>
    `/institutions/space/${encodeURIComponent(institutionId)}`

  /**
   * Uma escrita: a régua, os ids, o corpo remontado (`build` devolve `undefined` = 400) e o repasse.
   * A resposta do serviço passa pela guarda `remount` (fora da forma = 502 "tente de novo").
   */
  function write(opts: {
    params: readonly string[]
    notFound: string
    path: (ids: string[]) => string
    method?: 'POST' | 'PATCH'
    maxBytes?: number
    build?: (body: unknown) => Record<string, unknown> | NextResponse | undefined
    remount: Remount
  }): Handler {
    return async (req, ctx) => {
      const denied = await guard(req)
      if (denied) return denied
      const found = await ids(ctx, opts.params)
      if (!found) return fail(404, opts.notFound)
      let body: Record<string, unknown> = {}
      if (opts.build) {
        const raw = await readBody(req, opts.maxBytes ?? 4096)
        const built = raw === undefined ? undefined : opts.build(raw)
        if (built instanceof NextResponse) return built
        if (built === undefined) return fail(400, 'INVALID_INPUT')
        body = built
      }
      const response = await deps.gateway.gatewayFetch<unknown>(opts.path(found), {
        method: opts.method ?? 'POST',
        body,
      })
      if (response.status !== 200 && response.status !== 201) return relayError(response)
      const value = opts.remount(response.body)
      if (value === null) return fail(502, 'SERVICE_UNAVAILABLE', TRY_AGAIN)
      return NextResponse.json(value, { status: response.status, headers: NO_STORE })
    }
  }

  const institutionSpaceInvite = {
    POST: write({
      params: ['institutionId'],
      notFound: 'NOT_FOUND',
      path: ([id]) => `${space(id as string)}/invitations`,
      build: (raw) => {
        const parsed = parseSpaceInviteInput(raw)
        // O papel é FIXO no serviço (`profissional`): o corpo leva só o e-mail.
        return parsed
          ? { email: parsed.email }
          : fail(400, 'VALIDATION_ERROR', 'Confira o e-mail do profissional.')
      },
      remount: personWithEmail,
    }),
  }

  const institutionSpaceInviteResend = {
    POST: write({
      params: ['institutionId', 'invitationId'],
      notFound: 'INVITATION_NOT_FOUND',
      path: ([id, invitationId]) =>
        `${space(id as string)}/invitations/${encodeURIComponent(invitationId as string)}/resend`,
      remount: personWithEmail,
    }),
  }

  /** Cancela o convite pendente ou vencido e, no aceito, tira a pessoa da equipe (o mesmo `revoke`). */
  const institutionSpaceInviteRevoke = {
    POST: write({
      params: ['institutionId', 'invitationId'],
      notFound: 'INVITATION_NOT_FOUND',
      path: ([id, invitationId]) =>
        `${space(id as string)}/invitations/${encodeURIComponent(invitationId as string)}/revoke`,
      remount: personOnly,
    }),
  }

  const institutionSpaceEnrollmentProfessional = {
    POST: write({
      params: ['institutionId', 'enrollmentId'],
      notFound: 'ENROLLMENT_NOT_FOUND',
      path: ([id, enrollmentId]) =>
        `${space(id as string)}/enrollments/${encodeURIComponent(enrollmentId as string)}/professional`,
      build: (raw) => {
        const parsed = parseAssignProfessionalInput(raw)
        return parsed ? { professionalRef: parsed.professionalRef } : undefined
      },
      remount: childRow,
    }),
  }

  const institutionSpaceEnrollmentEnd = {
    POST: write({
      params: ['institutionId', 'enrollmentId'],
      notFound: 'ENROLLMENT_NOT_FOUND',
      path: ([id, enrollmentId]) =>
        `${space(id as string)}/enrollments/${encodeURIComponent(enrollmentId as string)}/end`,
      remount: enrollmentEnded,
    }),
  }

  const institutionSpacePlans = {
    POST: write({
      params: ['institutionId'],
      notFound: 'NOT_FOUND',
      path: ([id]) => `${space(id as string)}/assignments`,
      maxBytes: 8192,
      build: (raw) => {
        const parsed = PlanCreateBody.safeParse(raw)
        if (!parsed.success) return undefined
        const p = parsed.data
        return defined({
          requestId: p.requestId,
          pass: p.pass,
          lessonSetId: p.lessonSetId.toLowerCase(),
          profileIds: p.profileIds.map((profileId) => profileId.toLowerCase()),
          objective: p.objective,
          weeklyLessons: p.weeklyLessons,
          reviewOn: p.reviewOn,
          focusSkills: p.focusSkills,
        })
      },
      remount: assignment,
    }),
  }

  const institutionSpacePlan = {
    PATCH: write({
      params: ['institutionId', 'assignmentId'],
      notFound: 'ASSIGNMENT_NOT_FOUND',
      method: 'PATCH',
      path: ([id, assignmentId]) =>
        `${space(id as string)}/assignments/${encodeURIComponent(assignmentId as string)}`,
      maxBytes: 8192,
      build: (raw) => {
        const parsed = PlanPatchBody.safeParse(raw)
        if (!parsed.success) return undefined
        const p = parsed.data
        return defined({
          lessonSetId: p.lessonSetId?.toLowerCase(),
          objective: p.objective,
          weeklyLessons: p.weeklyLessons,
          reviewOn: p.reviewOn,
          focusSkills: p.focusSkills,
        })
      },
      remount: assignment,
    }),
  }

  const institutionSpacePlanPass = {
    POST: write({
      params: ['institutionId', 'assignmentId'],
      notFound: 'ASSIGNMENT_NOT_FOUND',
      path: ([id, assignmentId]) =>
        `${space(id as string)}/assignments/${encodeURIComponent(assignmentId as string)}/pass`,
      remount: assignment,
    }),
  }

  const institutionSpacePlanEnd = {
    POST: write({
      params: ['institutionId', 'assignmentId'],
      notFound: 'ASSIGNMENT_NOT_FOUND',
      path: ([id, assignmentId]) =>
        `${space(id as string)}/assignments/${encodeURIComponent(assignmentId as string)}/end`,
      remount: assignment,
    }),
  }

  const institutionSpaceCourtesies = {
    POST: write({
      params: ['institutionId'],
      notFound: 'NOT_FOUND',
      path: ([id]) => `${space(id as string)}/courtesies`,
      build: (raw) => {
        const parsed = CourtesyBody.safeParse(raw)
        return parsed.success
          ? { email: parsed.data.email, childName: parsed.data.childName }
          : undefined
      },
      remount: courtesyIndicated,
    }),
  }

  const institutionSpaceCourtesyCancel = {
    POST: write({
      params: ['institutionId', 'courtesyId'],
      notFound: 'COURTESY_NOT_FOUND',
      path: ([id, courtesyId]) =>
        `${space(id as string)}/courtesies/${encodeURIComponent(courtesyId as string)}/cancel`,
      remount: courtesyItem,
    }),
  }

  const institutionSpaceCourtesyStop = {
    POST: write({
      params: ['institutionId', 'courtesyId'],
      notFound: 'COURTESY_NOT_FOUND',
      path: ([id, courtesyId]) =>
        `${space(id as string)}/courtesies/${encodeURIComponent(courtesyId as string)}/stop`,
      remount: courtesyItem,
    }),
  }

  const institutionSpaceMural = {
    POST: write({
      params: ['institutionId'],
      notFound: 'NOT_FOUND',
      path: ([id]) => `${space(id as string)}/mural`,
      build: (raw) => {
        const parsed = MuralBody.safeParse(raw)
        return parsed.success ? { on: parsed.data.on } : undefined
      },
      remount: mural,
    }),
  }

  /**
   * "Exportar o resumo da semana" (regra adotada 102): lê a ficha com o token de quem pediu (a
   * mesma autorização da tela), monta o texto com `planWeekSummaryText` do core e devolve o
   * arquivo. Nada é gravado. Sem plano em andamento, 409.
   */
  const institutionSpaceChildSummary = {
    GET: async (req: Request, ctx: Ctx) => {
      const denied = await guard(req, { download: true })
      if (denied) return denied
      const found = await ids(ctx, ['institutionId', 'profileId'])
      if (!found) return fail(404, 'CHILD_NOT_FOUND')
      const [id, profileId] = found as [string, string]
      const response = await deps.gateway.gatewayFetch<unknown>(
        `${space(id)}/children/${encodeURIComponent(profileId)}`,
      )
      if (response.status !== 200) return relayError(response)
      const view = response.body
      if (!isInstitutionChildFileView(view)) return fail(502, 'SERVICE_UNAVAILABLE', TRY_AGAIN)
      if (view.plan === null || view.plan.assignment.status !== 'ativa')
        return fail(409, 'NO_ACTIVE_PLAN', AREA_TEXTS.exportWithoutPlan)
      const now = new Date()
      const level = view.child.level
      const text = planWeekSummaryText({
        view,
        levelLabel: level === null ? null : (CREATOR_POST_LABELS[level] ?? null),
        now,
      })
      return new Response(text, {
        status: 200,
        headers: {
          ...NO_STORE,
          'content-type': 'text/plain; charset=utf-8',
          'content-disposition': `attachment; filename="${planWeekSummaryFilename(view.child.name, now)}"`,
        },
      })
    },
  }

  return {
    institutionSpaceInvite,
    institutionSpaceInviteResend,
    institutionSpaceInviteRevoke,
    institutionSpaceEnrollmentProfessional,
    institutionSpaceEnrollmentEnd,
    institutionSpacePlans,
    institutionSpacePlan,
    institutionSpacePlanPass,
    institutionSpacePlanEnd,
    institutionSpaceCourtesies,
    institutionSpaceCourtesyCancel,
    institutionSpaceCourtesyStop,
    institutionSpaceMural,
    institutionSpaceChildSummary,
  }
}
