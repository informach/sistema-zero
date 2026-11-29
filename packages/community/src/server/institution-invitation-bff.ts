import 'server-only'
import { type InvitationAcceptedView, isInstitutionKind } from '@sistemazero/core/institutions'
import type { GatewayResponse } from '@sistemazero/member-shell/server/gateway'
import type { AuthTokens } from '@sistemazero/member-shell/server/session'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import {
  emailMatchesHint,
  type InvitationRead,
  isInvitationPublicView,
  isInvitationToken,
} from '@/lib/institution-invitation'

/**
 * O BFF da página de aceite do convite para trabalhar numa instituição (Famílias e Escolas,
 * lote 11). É só deste app (a comunidade adulta é onde a equipe da instituição entra), por isso
 * mora aqui e não no member-shell. Tudo passa pelo gateway: a leitura pública do convite, o aceite
 * (JWT da conta) e o cadastro (`/auth/register`, público) de quem ainda não tem conta.
 *
 * As dependências chegam de fora (`institution-invitation.ts` liga as do app): o teste passa as
 * falsas sem trocar módulos do member-shell.
 */

type Handler = (req: Request, ctx: unknown) => Promise<Response> | Response
type Fetcher = <T = unknown>(
  path: string,
  opts?: { method?: 'GET' | 'POST'; body?: unknown },
) => Promise<GatewayResponse<T>>

export interface InvitationBffDeps {
  getSession: () => Promise<unknown | null>
  setSessionCookies: (tokens: AuthTokens) => Promise<void>
  /** Com o Bearer e a renovação (Route Handler): o aceite. */
  gatewayFetch: Fetcher
  /**
   * POST público ao gateway, sem Bearer e sem tocar cookies: a consulta do convite (também no
   * Server Component, para quem não entrou) e o cadastro. ⚠️ Não use o `gatewayFetchReadonly`
   * para a consulta: na comunidade adulta ele responde 401 sem ir ao gateway quando não há
   * sessão (ou ela venceu), e o visitante nunca veria o convite.
   */
  publicAuthPost: <T>(path: string, body: unknown) => Promise<GatewayResponse<T>>
  /** A régua da conta adulta própria (`server/own-account.ts`). */
  requireOwnAdultAccount: (handler: Handler) => Handler
  /**
   * Renova a sessão AGORA, com o refresh do cookie, e grava os cookies novos (o `tryRefresh` do
   * gateway; lote 19, regra adotada 111): a claim `inst` volta com o vínculo recém-aceito e a
   * área aparece sem esperar os 15 minutos do token. Falha não desfaz o aceite.
   */
  refreshSession: () => Promise<unknown>
}

type Envelope = { error: { code: string; message?: string } }

function fail(status: number, code: string, message?: string) {
  return NextResponse.json<Envelope>({ error: message ? { code, message } : { code } }, { status })
}

function upstreamError(body: unknown): { code?: string; message?: string } {
  const error = (body as { error?: { code?: unknown; message?: unknown } } | null)?.error
  return {
    code: typeof error?.code === 'string' ? error.code : undefined,
    message: typeof error?.message === 'string' ? error.message : undefined,
  }
}

const TokenBody = z.object({ token: z.string() })

/** Os erros do serviço que a página sabe explicar; o resto vira "indisponível". */
const KNOWN_ACCEPT_ERRORS = new Set([
  'INVITATION_NOT_FOUND',
  'INVITATION_EMAIL_MISMATCH',
  'INVITATION_EXPIRED',
  'INVITATION_UNAVAILABLE',
  'INSTITUTION_UNAVAILABLE',
  'FORBIDDEN',
  'UNAUTHENTICATED',
])

/** A frase do serviço para a instituição pausada ou encerrada (contrato, "Acertos da revisão"). */
const INSTITUTION_UNAVAILABLE_PHRASE = 'Esta instituição não está recebendo pessoas agora.'

const SignupBody = z.object({
  token: z.string(),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(10).max(200),
})

export function createInvitationBff(deps: InvitationBffDeps) {
  /**
   * Lê o convite pela rota pública (`POST /institutions/invitations/lookup` `{token}`: o token vai
   * no corpo, nunca no caminho, que o log de acesso da borda grava). Token fora do formato nem vai
   * ao gateway. Um 404 que não é `INVITATION_NOT_FOUND` (a rota desligada neste ambiente) vira "não
   * deu para abrir", não "convite inexistente".
   */
  async function readInvitation(token: string): Promise<InvitationRead> {
    if (!isInvitationToken(token)) return { kind: 'not-found' }
    const { status, body } = await deps.publicAuthPost<{ invitation?: unknown }>(
      '/institutions/invitations/lookup',
      { token },
    )
    if (status === 200 && isInvitationPublicView(body?.invitation)) {
      return { kind: 'ok', invitation: body.invitation }
    }
    if (status === 404 && upstreamError(body).code === 'INVITATION_NOT_FOUND') {
      return { kind: 'not-found' }
    }
    if (status === 429) return { kind: 'rate-limited' }
    return { kind: 'unavailable' }
  }

  /**
   * `POST /api/convite/instituicao/aceitar` `{token}` → `POST /institutions/invitations/accept`.
   * Só a conta adulta própria (sem suporte, sem perfil, sem Kids): a mesma régua do serviço, aqui
   * antes do gateway. Os erros do contrato passam com o código e a frase do servidor. Depois do
   * aceite, a sessão é renovada na hora e a resposta leva também o `institutionId` (o botão "Abrir
   * a área da instituição" da tela; lote 19, seção 3.7).
   */
  const acceptInvitation = deps.requireOwnAdultAccount(async (req: Request) => {
    const parsed = TokenBody.safeParse(await req.json().catch(() => null))
    if (!parsed.success || !isInvitationToken(parsed.data.token)) {
      return fail(404, 'INVITATION_NOT_FOUND')
    }
    const { status, body } = await deps.gatewayFetch<InvitationAcceptedView | Envelope>(
      '/institutions/invitations/accept',
      { method: 'POST', body: { token: parsed.data.token } },
    )
    if (status === 200 || status === 201) {
      const accepted = body as InvitationAcceptedView
      // A renovação na hora (lote 19): o aceite já valeu; sem ela, a área aparece na seguinte.
      await deps.refreshSession().catch(() => null)
      return NextResponse.json({
        ...(typeof accepted.institutionId === 'string'
          ? { institutionId: accepted.institutionId }
          : {}),
        // O tipo decide o botão da área na tela (revisão do lote 19); o serviço de antes não manda.
        ...(isInstitutionKind(accepted.institutionKind)
          ? { institutionKind: accepted.institutionKind }
          : {}),
        institutionName: accepted.institutionName,
        role: accepted.role,
      })
    }
    if (status === 401) return fail(401, 'UNAUTHENTICATED')
    if (status === 429) return fail(429, 'TOO_MANY_ATTEMPTS')
    const { code, message } = upstreamError(body)
    if (code && KNOWN_ACCEPT_ERRORS.has(code)) return fail(status, code, message)
    // 502 do auth (o convite continua pendente) e qualquer outra falha: tentar de novo.
    return fail(status >= 500 ? status : 503, 'SERVICE_UNAVAILABLE')
  })

  /**
   * `POST /api/convite/instituicao/conta`: cria a conta de quem foi convidado e ainda não tem uma
   * (`POST /auth/register`, que já devolve a sessão) e grava os cookies. Só com um convite válido
   * e com o e-mail que bate com a dica dele: a conta nasce com o e-mail certo para o aceite, que
   * vem logo depois, em outra chamada. Com alguém já logado neste navegador, recusa (a tela
   * oferece "Aceitar" ou "Sair" nesse caso).
   */
  async function createInvitedAccount(req: Request): Promise<Response> {
    const parsed = SignupBody.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return fail(400, 'INVALID_INPUT')
    const { token, firstName, lastName, email, password } = parsed.data
    if (await deps.getSession()) return fail(409, 'ALREADY_SIGNED_IN')

    const read = await readInvitation(token)
    if (read.kind === 'not-found') return fail(404, 'INVITATION_NOT_FOUND')
    if (read.kind === 'rate-limited') return fail(429, 'TOO_MANY_ATTEMPTS')
    if (read.kind === 'unavailable') return fail(503, 'SERVICE_UNAVAILABLE')
    const { invitation } = read
    if (invitation.state === 'expired') return fail(410, 'INVITATION_EXPIRED')
    if (invitation.state === 'unavailable') {
      return fail(409, 'INSTITUTION_UNAVAILABLE', INSTITUTION_UNAVAILABLE_PHRASE)
    }
    // Usado, cancelado ou de alguém retirado da instituição: não cria conta por ele.
    if (invitation.state !== 'valid') return fail(409, 'INVITATION_UNAVAILABLE')
    if (!emailMatchesHint(email, invitation.emailHint)) {
      return fail(
        409,
        'INVITATION_EMAIL_MISMATCH',
        `Este convite foi enviado para ${invitation.emailHint}. Use esse e-mail.`,
      )
    }

    const { status, body } = await deps.publicAuthPost<{ tokens?: AuthTokens; error?: unknown }>(
      '/auth/register',
      {
        email: email.toLowerCase(),
        password,
        firstName,
        lastName,
        source: 'convite-instituicao',
      },
    )
    if ((status === 200 || status === 201) && body?.tokens) {
      await deps.setSessionCookies(body.tokens)
      return NextResponse.json({ ok: true }, { status: 201 })
    }
    if (status === 409) return fail(409, 'EMAIL_ALREADY_IN_USE')
    if (status === 429) return fail(429, 'TOO_MANY_ATTEMPTS')
    if (status === 400) {
      // A política de senha (e o resto da validação) é do auth: a frase dele vai à tela.
      const { message } = upstreamError(body)
      return fail(400, 'VALIDATION_ERROR', message)
    }
    return fail(503, 'SERVICE_UNAVAILABLE')
  }

  return { readInvitation, acceptInvitation, createInvitedAccount }
}
