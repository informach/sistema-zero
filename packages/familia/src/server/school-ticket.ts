import {
  isSchoolBirthDate,
  normalizeSchoolTicketCode,
  SCHOOL_TICKET_REDEMPTION_MODES,
} from '@sistemazero/core/institutions'
import {
  documentMatchesParentSession,
  parentSessionOf,
} from '@sistemazero/member-shell/lib/parent-session'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import type { CallOpts, GatewayResponse } from '@sistemazero/member-shell/server/gateway'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { readProfileMerge } from './profile-merge'

/**
 * O bilhete da escola no Família (lote F, telas F1 a F3 do canvas). O responsável confere o código e
 * o nascimento (`POST /auth/school/tickets/check`) e faz o primeiro acesso
 * (`POST /auth/school/tickets/redeem`): liga um perfil que a família já tem ou assume o perfil que a
 * escola criou. Quem confere tudo é o Auth (a sessão regular própria do Família, o login de até 15
 * minutos no resgate, as tentativas por conta, a guarda do perfil escolhido); aqui o BFF só deixa
 * passar a própria conta do responsável, com o documento da mesma sessão, e o corpo na régua.
 *
 * Depois de ligar o perfil que já tinha, o BFF pede ao serviço das escolas a correção das
 * matrículas (`POST /institutions/family/children/:id/school-sync`): a matrícula passa a apontar o
 * perfil da família e a vaga acompanha. Se a correção falha, o resgate continua valendo
 * (`schoolSynced: false`): a escola atualiza quando a matrícula for corrigida de outro jeito. O mesmo
 * adulto que abre de novo um bilhete que já ligou um perfil (a conferência devolve `redeemed`) refaz
 * a correção (repetir não muda nada no serviço das escolas) e vê o resultado de verdade.
 *
 * O código do bilhete nunca volta do servidor, nunca vai para o log e nunca fica na URL (o QR do
 * papel leva o código depois de `#`, que o navegador não manda). Da resposta do Auth só passam o
 * status, o código do erro, a frase e o `retry-after`.
 *
 * Sem `'server-only'` de propósito: a fábrica é testada com dependências falsas; as rotas
 * (`app/api/familia/bilhete/*`) compõem com o shell.
 */
export type SchoolTicketDeps = {
  getSession: () => Promise<SessionUser | null>
  gatewayFetch: <T = unknown>(
    path: string,
    opts?: Pick<CallOpts, 'method' | 'body'>,
  ) => Promise<GatewayResponse<T>>
}

const NO_STORE = { 'cache-control': 'private, no-store' }

const CheckSchema = z.strictObject({
  code: z.string().min(1).max(20),
  birthDate: z.string().min(1).max(20),
})

const RedeemSchema = CheckSchema.extend({
  mode: z.enum(SCHOOL_TICKET_REDEMPTION_MODES),
  profileId: z.string().uuid().optional(),
})

/**
 * As recusas do Auth que a tela sabe explicar (o resto vira "não deu agora"). Os códigos da sessão
 * (`UNAUTHORIZED`, `UNAUTHENTICATED`, o token vencido) não estão aqui: viram sempre o
 * `UNAUTHENTICATED` do "entre de novo" (`upstreamRefusal`).
 */
const PASSING_CODES = new Set([
  'SCHOOL_TICKET_INVALID',
  'SCHOOL_TICKET_LOCKED',
  'SCHOOL_TICKET_USED',
  'SCHOOL_LINK_CONFLICT',
  'SCHOOL_LINK_PROFILE_UNAVAILABLE',
  'SCHOOL_PROVISIONAL_HAS_WORK',
  'PROFILE_MERGE_NOT_ALLOWED',
  'PROFILE_MERGE_CONFLICT',
  'SCHOOL_ACCESS_UNAVAILABLE',
  'PARENT_REAUTH_REQUIRED',
  'FORBIDDEN',
  'RATE_LIMITED',
  'TOO_MANY_REQUESTS',
])

function refuse(code: string, status: number, message?: string, retryAfter?: string) {
  return NextResponse.json(
    { error: message ? { code, message } : { code } },
    {
      status,
      headers: retryAfter ? { ...NO_STORE, 'retry-after': retryAfter } : NO_STORE,
    },
  )
}

/**
 * O erro do Auth, só com o que a tela precisa (nunca o corpo cru). O código vem antes do status: um
 * 401 com um código que a tela conhece passa com ele; um 401 sem código conhecido (a sessão que
 * acabou) é o `UNAUTHENTICATED` do "entre de novo".
 */
function upstreamRefusal(result: GatewayResponse<unknown>) {
  const error = (result.body as { error?: { code?: unknown; message?: unknown } } | null)?.error
  const code = typeof error?.code === 'string' && PASSING_CODES.has(error.code) ? error.code : null
  const message = code && typeof error?.message === 'string' ? error.message.slice(0, 300) : null
  if (result.status === 429)
    return refuse('TOO_MANY_REQUESTS', 429, undefined, result.retryAfter ?? undefined)
  if (result.status === 401)
    return code ? refuse(code, 401, message ?? undefined) : refuse('UNAUTHENTICATED', 401)
  if (code && result.status >= 400 && result.status < 500)
    return refuse(code, result.status, message ?? undefined)
  if (code === 'SCHOOL_ACCESS_UNAVAILABLE') return refuse(code, 503, message ?? undefined)
  return refuse('SERVICE_UNAVAILABLE', 503)
}

function text(value: unknown, max = 200): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= max
}

/** A resposta da conferência, só com o que a tela mostra. Fora da forma, `null`. */
export function readTicketCheck(body: unknown) {
  if (typeof body !== 'object' || body === null) return null
  const { status, student, expiresAt, mode, profileId, profileMergeAvailable } = body as Record<
    string,
    unknown
  >
  if (typeof student !== 'object' || student === null) return null
  const { name, className, institutionName } = student as Record<string, unknown>
  if (!text(className, 80) || !text(institutionName)) return null
  if (status === 'ok' && text(name) && typeof expiresAt === 'string')
    return {
      status: 'ok' as const,
      student: { name, className, institutionName },
      expiresAt,
      // Lote M: só com a junção ligada no Auth. Desligada, a resposta fica igual à de antes.
      ...(profileMergeAvailable === true ? { profileMergeAvailable: true as const } : {}),
    }
  if (
    status === 'redeemed' &&
    typeof mode === 'string' &&
    (SCHOOL_TICKET_REDEMPTION_MODES as readonly string[]).includes(mode) &&
    typeof profileId === 'string' &&
    z.string().uuid().safeParse(profileId).success
  )
    return {
      status: 'redeemed' as const,
      mode: mode as (typeof SCHOOL_TICKET_REDEMPTION_MODES)[number],
      profileId,
      student: { className, institutionName },
    }
  return null
}

export function createSchoolTicketRoutes(deps: SchoolTicketDeps) {
  /**
   * A correção das matrículas no serviço das escolas (repetir não muda nada). Falhar aqui nunca
   * desfaz o resgate: a tela diz que a escola ainda vai atualizar.
   */
  async function syncSchool(profileId: string): Promise<boolean> {
    const sync = await deps
      .gatewayFetch(`/institutions/family/children/${encodeURIComponent(profileId)}/school-sync`, {
        method: 'POST',
        body: {},
      })
      .catch(() => null)
    return sync?.status === 200
  }

  /** A própria conta do responsável, com o documento da mesma sessão (escrita e leitura). */
  async function gate(req: Request) {
    const session = await deps.getSession()
    if (!session) return refuse('UNAUTHENTICATED', 401)
    if (session.act)
      return refuse(
        'IMPERSONATION_FORBIDDEN',
        403,
        'O bilhete é usado na própria conta do responsável, sem sessão de suporte.',
      )
    const parent = parentSessionOf(session)
    if (!parent) return refuse('PARENT_SESSION_REQUIRED', 403)
    if (!documentMatchesParentSession(req, parent)) return refuse('SESSION_CHANGED', 409)
    return null
  }

  /** O corpo na régua: o código como o papel (com ou sem traço) e o nascimento `AAAA-MM-DD`. */
  async function readBody<T extends z.ZodTypeAny>(req: Request, schema: T) {
    const parsed = schema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return null
    const value = parsed.data as z.infer<T> & { code: string; birthDate: string }
    const code = normalizeSchoolTicketCode(value.code)
    if (!code || !isSchoolBirthDate(value.birthDate)) return 'invalid' as const
    return { ...value, code }
  }

  return {
    check: {
      POST: async (req: Request) => {
        const refused = await gate(req)
        if (refused) return refused
        const body = await readBody(req, CheckSchema)
        if (body === null) return refuse('INVALID_INPUT', 400)
        if (body === 'invalid')
          return refuse(
            'SCHOOL_TICKET_INVALID',
            400,
            'Confira o código (oito letras e números) e a data de nascimento.',
          )
        const result = await deps.gatewayFetch('/auth/school/tickets/check', {
          method: 'POST',
          body: { code: body.code, birthDate: body.birthDate },
        })
        if (result.status !== 200) return upstreamRefusal(result)
        const view = readTicketCheck(result.body)
        if (!view) return refuse('SERVICE_UNAVAILABLE', 502)
        if (view.status === 'ok') return NextResponse.json(view, { headers: NO_STORE })
        // O mesmo adulto já tinha feito este primeiro acesso. Ligando o perfil da família, a correção
        // é feita de novo, e a tela diz o resultado dela (nunca "atualizado" sem ter conferido).
        const schoolSynced =
          view.mode === 'link_existing' ? await syncSchool(view.profileId.toLowerCase()) : true
        return NextResponse.json({ ...view, schoolSynced }, { headers: NO_STORE })
      },
    },
    redeem: {
      POST: async (req: Request) => {
        const refused = await gate(req)
        if (refused) return refused
        const body = await readBody(req, RedeemSchema)
        if (body === null) return refuse('INVALID_INPUT', 400)
        if (body === 'invalid')
          return refuse(
            'SCHOOL_TICKET_INVALID',
            400,
            'Confira o código (oito letras e números) e a data de nascimento.',
          )
        if (body.mode === 'link_existing' && !body.profileId)
          return refuse('INVALID_INPUT', 400, 'Escolha o perfil que a escola deve usar.')
        if (body.mode === 'take_provisional' && body.profileId) return refuse('INVALID_INPUT', 400)
        const result = await deps.gatewayFetch<{
          mode?: unknown
          profileId?: unknown
          replay?: unknown
          merge?: unknown
        }>('/auth/school/tickets/redeem', {
          method: 'POST',
          body: {
            code: body.code,
            birthDate: body.birthDate,
            mode: body.mode,
            ...(body.profileId ? { profileId: body.profileId.toLowerCase() } : {}),
          },
        })
        if (result.status !== 200) return upstreamRefusal(result)
        // Lote M: o perfil da escola já tinha trabalho e a junção começou com a prévia. O bilhete
        // ainda não foi resgatado (isso fica para o passo do vínculo): nada de correção agora.
        if (result.body && 'merge' in result.body) {
          const merge = readProfileMerge(result.body)
          if (!merge) return refuse('SERVICE_UNAVAILABLE', 502)
          return NextResponse.json({ mode: 'link_existing', merge }, { headers: NO_STORE })
        }
        const mode = result.body?.mode
        const profileId = result.body?.profileId
        if (
          typeof mode !== 'string' ||
          !(SCHOOL_TICKET_REDEMPTION_MODES as readonly string[]).includes(mode) ||
          typeof profileId !== 'string' ||
          !z.string().uuid().safeParse(profileId).success
        )
          return refuse('SERVICE_UNAVAILABLE', 502)
        // A correção das matrículas só faz sentido quando a família ligou o perfil que já tinha (o
        // provisório assumido já é o perfil da matrícula). Falhar aqui não desfaz o resgate.
        const schoolSynced = mode === 'link_existing' ? await syncSchool(profileId) : true
        return NextResponse.json(
          { mode, profileId: profileId.toLowerCase(), schoolSynced },
          { headers: NO_STORE },
        )
      },
    },
  }
}
