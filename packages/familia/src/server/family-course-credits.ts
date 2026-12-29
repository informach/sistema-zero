import {
  FamilyAccountCourseCreditRequestSchema,
  FamilyAccountCourseCreditsViewSchema,
} from '@sistemazero/core/commerce/family-order'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { NextResponse } from 'next/server'

/**
 * Crédito do curso avulso para o outro adulto (proposta Família, passo 7: "Se quem contrata for o
 * outro adulto, o titular autoriza o uso do benefício"). Lista, autoriza e deixa de autorizar na
 * Conta › Compras, pela porta da conta do funil (`/funnel/internal/family-account/*`): a família e
 * o outro adulto saem do Auth pela conta da sessão; o navegador só diz qual curso. Só a conta
 * adulta própria com a sessão regular do Família: suporte, perfil e sessão do Kids, nunca.
 *
 * Sem `'server-only'` de propósito: a fábrica é testada com dependências falsas; quem compõe com o
 * shell é a rota (`app/api/familia/conta/creditos-de-curso/**`).
 */
type Upstream = { status: number; body: unknown }
type CourseRef = { sourcePaymentId: string }

export type FamilyCourseCreditsDeps = {
  getSession: () => Promise<SessionUser | null>
  list: () => Promise<Upstream>
  authorize: (ref: CourseRef) => Promise<Upstream>
  revoke: (ref: CourseRef) => Promise<Upstream>
}

const PRIVATE = { 'cache-control': 'private, no-store' }

function refuse(code: string, status: number, message?: string) {
  return NextResponse.json(
    { error: message ? { code, message } : { code } },
    { status, headers: PRIVATE },
  )
}

const UNAVAILABLE =
  'Não conseguimos conferir os seus cursos agora. Tente de novo em alguns minutos.'

function upstreamError(result: Upstream): { code: string | null; message: string | null } {
  const error = (result.body as { error?: { code?: unknown; message?: unknown } } | null)?.error
  const message = typeof error?.message === 'string' ? error.message.trim() : ''
  return {
    code: typeof error?.code === 'string' ? error.code : null,
    // As recusas da regra do crédito já são frases para a família (`COURSE_CREDIT_REFUSALS` do
    // funil); texto vazio, longo demais ou com cara de erro técnico fica de fora.
    message: message && message.length <= 200 && !/[{}<>]/.test(message) ? message : null,
  }
}

/** A recusa do funil dita à família. */
function changeError(result: Upstream) {
  const upstream = upstreamError(result)
  if (result.status === 401) return refuse('UNAUTHENTICATED', 401)
  if (result.status === 403 && upstream.code === 'PARENT_REAUTH_REQUIRED')
    return refuse(
      'PARENT_REAUTH_REQUIRED',
      403,
      'Por segurança, confirme que é você para mudar a autorização do crédito.',
    )
  if (result.status === 409)
    return refuse(
      'FAMILY_ORDER_CONFLICT',
      409,
      upstream.message ?? 'Não foi possível mudar a autorização deste curso agora.',
    )
  if (result.status === 422 && upstream.code === 'FAMILY_ORDER_INVALID')
    return refuse(
      'NOT_ALLOWED',
      422,
      upstream.message ?? 'Este curso não pode ter o crédito autorizado agora.',
    )
  if (result.status === 404)
    return refuse('COURSE_NOT_FOUND', 404, 'Este curso não está mais entre os seus cursos avulsos.')
  if (result.status === 400 || result.status === 422) return refuse('INVALID_INPUT', 400)
  return refuse('SERVICE_UNAVAILABLE', 503, UNAVAILABLE)
}

async function ownRegularSession(deps: FamilyCourseCreditsDeps) {
  const session = await deps.getSession()
  if (!session) return refuse('UNAUTHENTICATED', 401)
  if (session.act) return refuse('IMPERSONATION_FORBIDDEN', 403)
  if (session.kids || session.activeProfile || !session.regularSessionId)
    return refuse('OWN_ACCOUNT_REQUIRED', 403)
  return session
}

function viewResponse(result: Upstream) {
  const view =
    result.status === 200 ? FamilyAccountCourseCreditsViewSchema.safeParse(result.body) : null
  if (!view?.success) return refuse('SERVICE_UNAVAILABLE', 503, UNAVAILABLE)
  return NextResponse.json(view.data, { headers: PRIVATE })
}

function change(deps: FamilyCourseCreditsDeps, run: (ref: CourseRef) => Promise<Upstream>) {
  return async (req: Request) => {
    const session = await ownRegularSession(deps)
    if (session instanceof Response) return session
    // O cookie pode ter mudado em outra aba; o botão pertence à conta que abriu a página.
    if (req.headers.get('x-sz-viewer') !== session.id) return refuse('SESSION_CHANGED', 409)
    const body = FamilyAccountCourseCreditRequestSchema.safeParse(
      await req.json().catch(() => null),
    )
    if (!body.success) return refuse('INVALID_INPUT', 400)
    const result = await run(body.data)
    if (result.status !== 200) return changeError(result)
    return viewResponse(result)
  }
}

export function createFamilyCourseCreditsRoutes(deps: FamilyCourseCreditsDeps) {
  return {
    list: {
      GET: async () => {
        const session = await ownRegularSession(deps)
        if (session instanceof Response) return session
        const result = await deps.list()
        if (result.status === 401) return refuse('UNAUTHENTICATED', 401)
        return viewResponse(result)
      },
    },
    authorize: { POST: change(deps, deps.authorize) },
    revoke: { POST: change(deps, deps.revoke) },
  }
}
