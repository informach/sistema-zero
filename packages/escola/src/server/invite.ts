import 'server-only'
import {
  type InvitationPublicView,
  maskInvitationEmail,
  normalizeInvitationEmail,
} from '@sistemazero/core/institutions'
import { publicAuthPost } from '@sistemazero/member-shell/server/gateway'
import type { AuthTokens } from '@sistemazero/member-shell/server/session'
import { gatewayRaw, readJsonOf } from './raw-gateway'
import { shell } from './shell-context'

/**
 * G1 Aceitar o convite (A2). O link do e-mail do convite da equipe de uma escola chega aqui
 * (`ESCOLA_URL/convite/instituicao?token=`, no serviço das escolas). Quem ainda não aceitou não tem
 * vínculo de equipe, e o Auth só abre a sessão do Escola com vínculo. Por isso o aceite acontece com
 * uma sessão de passagem (sem app, a do Família, que nunca vira cookie), e só depois a sessão do
 * Escola nasce, com a mesma senha, já com o vínculo:
 *
 * 0. para criar a conta, conferir antes que o convite vale e que o e-mail é o dele (revisão);
 * 1. entrar com a senha (ou criar a conta com este e-mail) sem app;
 * 2. aceitar o convite com o Bearer dessa sessão (o serviço confere o e-mail do convite);
 * 3. encerrar a sessão de passagem no Auth;
 * 4. entrar no Escola (`app: 'escola'`) e gravar os cookies `sz_escola_*`.
 *
 * O token do convite vai sempre no corpo (o log de acesso da borda grava o caminho).
 */

/** O token do e-mail: 32 bytes em base64url (43 caracteres), como o serviço gera. */
const TOKEN = /^[A-Za-z0-9_-]{43}$/

export function isInvitationToken(value: unknown): value is string {
  return typeof value === 'string' && TOKEN.test(value)
}

export type InvitationLookup =
  | { kind: 'ok'; invitation: InvitationPublicView }
  | { kind: 'not_found' }
  | { kind: 'unavailable' }

export async function lookupInvitation(token: string): Promise<InvitationLookup> {
  if (!isInvitationToken(token)) return { kind: 'not_found' }
  const res = await publicAuthPost<{ invitation?: InvitationPublicView }>(
    '/institutions/invitations/lookup',
    { token },
  )
  if (res.status === 200 && res.body?.invitation)
    return { kind: 'ok', invitation: res.body.invitation }
  if (res.status === 404) return { kind: 'not_found' }
  return { kind: 'unavailable' }
}

export interface AcceptInput {
  token: string
  mode: 'entrar' | 'criar'
  email: string
  password: string
  firstName?: string
  lastName?: string
}

export type AcceptOutcome =
  | { kind: 'accepted'; session: boolean }
  | { kind: 'refused'; status: number; code: string; message: string }

interface AuthBody {
  tokens?: AuthTokens
  error?: { code?: unknown; message?: unknown }
}

function codeOf(body: { error?: { code?: unknown } } | null | undefined): string {
  return typeof body?.error?.code === 'string' ? body.error.code : ''
}

function messageOf(body: { error?: { message?: unknown } } | null | undefined): string {
  const message = body?.error?.message
  return typeof message === 'string' && message.length <= 300 ? message : ''
}

const UNAVAILABLE = 'O Escola está fora do ar agora. Tente de novo em alguns instantes.'

function refused(status: number, code: string, message: string): AcceptOutcome {
  return { kind: 'refused', status, code, message }
}

/** A recusa do Auth ao entrar ou criar a conta, em português. */
function authRefusal(
  mode: AcceptInput['mode'],
  status: number,
  body: AuthBody | null,
): AcceptOutcome {
  const code = codeOf(body)
  if (status === 429)
    return refused(
      429,
      'TOO_MANY_ATTEMPTS',
      'Muitas tentativas seguidas. Espere um minuto e tente de novo.',
    )
  if (mode === 'criar') {
    if (status === 409)
      return refused(
        409,
        'EMAIL_ALREADY_IN_USE',
        'Já existe uma conta com este e-mail. Entre com ela para aceitar o convite.',
      )
    if (status === 400) {
      const min = /^A senha deve ter ao menos ([1-9][0-9]{0,2}) caracteres$/.exec(messageOf(body))
      return refused(
        400,
        'VALIDATION_ERROR',
        min
          ? `A senha precisa ter pelo menos ${min[1]} caracteres.`
          : 'Confira o nome, o sobrenome, o e-mail e a senha.',
      )
    }
    return refused(503, 'SERVICE_UNAVAILABLE', UNAVAILABLE)
  }
  if (status === 401)
    return refused(
      401,
      'INVALID_CREDENTIALS',
      'E-mail ou senha incorretos. Confira e tente de novo.',
    )
  if (code === 'PASSWORD_NOT_SET')
    return refused(
      403,
      'PASSWORD_NOT_SET',
      'Esta conta ainda não tem senha. Crie a senha em "Esqueci a senha" e volte a este convite.',
    )
  if (status === 403)
    return refused(403, 'INACTIVE', 'Esta conta está inativa. Fale com a equipe do Sistema Zero.')
  if (status === 400) return refused(400, 'INVALID_INPUT', 'Confira o e-mail e a senha.')
  return refused(503, 'SERVICE_UNAVAILABLE', UNAVAILABLE)
}

/** A recusa do serviço das escolas no aceite (as frases dele já são para a pessoa). */
function acceptRefusal(status: number, body: AuthBody | null): AcceptOutcome {
  const code = codeOf(body) || 'INVITATION_UNAVAILABLE'
  const fixed: Record<string, string> = {
    INVITATION_NOT_FOUND: 'Este convite não existe mais. Peça um convite novo à gestão da escola.',
    INVITATION_EXPIRED: 'Este convite venceu. Peça um convite novo à gestão da escola.',
    INVITATION_EMAIL_MISMATCH: messageOf(body) || 'Entre com o mesmo e-mail que recebeu o convite.',
    INVITATION_UNAVAILABLE:
      messageOf(body) || 'Este convite não vale mais. Peça um convite novo à gestão da escola.',
  }
  if (status >= 500 || status === 0) return refused(503, 'SERVICE_UNAVAILABLE', UNAVAILABLE)
  if (status === 429)
    return refused(
      429,
      'TOO_MANY_ATTEMPTS',
      'Muitas tentativas seguidas. Espere um minuto e tente de novo.',
    )
  return refused(status, code, fixed[code] ?? fixed.INVITATION_UNAVAILABLE ?? UNAVAILABLE)
}

/** O convite que não vale mais, com a frase da tela do convite para cada situação. */
const STATE_REFUSALS: Record<
  Exclude<InvitationPublicView['state'], 'valid'>,
  { status: number; code: string; message: string }
> = {
  expired: {
    status: 410,
    code: 'INVITATION_EXPIRED',
    message: 'Este convite venceu. Peça um convite novo à gestão da escola.',
  },
  used: {
    status: 409,
    code: 'INVITATION_UNAVAILABLE',
    message: 'Este convite já foi aceito. Entre no Escola com o e-mail que recebeu o convite.',
  },
  revoked: {
    status: 409,
    code: 'INVITATION_UNAVAILABLE',
    message:
      'Este convite foi cancelado. Se você ainda faz parte da equipe, peça um convite novo à gestão da escola.',
  },
  ended: {
    status: 409,
    code: 'INVITATION_UNAVAILABLE',
    message: 'Este convite não vale mais. Peça um convite novo à gestão da escola.',
  },
  unavailable: {
    status: 409,
    code: 'INVITATION_UNAVAILABLE',
    message:
      'A escola está pausada agora. O convite volta a valer quando a escola voltar a usar o Sistema Zero.',
  },
}

/**
 * Revisão da A2: antes de CRIAR a conta, o convite precisa valer e o e-mail digitado precisa ser o
 * do convite. A consulta pública só dá a dica mascarada (`pa***@exemplo.com.br`), então a conferência
 * mascara o e-mail digitado pela mesma régua do core e compara as duas dicas (sem caixa nem espaço).
 * Sem isso, a conta nascia antes de o aceite recusar o convite vencido ou de outro e-mail.
 */
async function checkBeforeRegister(token: string, typed: string): Promise<AcceptOutcome | null> {
  const found = await lookupInvitation(token)
  if (found.kind === 'not_found')
    return refused(
      404,
      'INVITATION_NOT_FOUND',
      'Este convite não existe mais. Peça um convite novo à gestão da escola.',
    )
  if (found.kind === 'unavailable') return refused(503, 'SERVICE_UNAVAILABLE', UNAVAILABLE)
  const { state, emailHint } = found.invitation
  if (state !== 'valid') {
    const refusal = STATE_REFUSALS[state] ?? STATE_REFUSALS.ended
    return refused(refusal.status, refusal.code, refusal.message)
  }
  const normalized = normalizeInvitationEmail(typed)
  const hint = emailHint.trim().toLowerCase()
  if (!normalized || maskInvitationEmail(normalized) !== hint)
    return refused(
      409,
      'INVITATION_EMAIL_MISMATCH',
      `Este convite foi enviado para ${emailHint.trim()}. Crie a conta com esse e-mail.`,
    )
  return null
}

export async function acceptInvitation(input: AcceptInput): Promise<AcceptOutcome> {
  const email = input.email.trim().toLowerCase()
  // 0. Criar a conta só para um convite que vale, com o e-mail dele.
  if (input.mode === 'criar') {
    const refusal = await checkBeforeRegister(input.token, input.email)
    if (refusal) return refusal
  }
  // 1. A sessão de passagem (sem app): a conta que vai aceitar.
  const first =
    input.mode === 'criar'
      ? await publicAuthPost<AuthBody>('/auth/register', {
          email,
          password: input.password,
          firstName: input.firstName?.trim(),
          lastName: input.lastName?.trim(),
          source: 'escola-convite',
        })
      : await publicAuthPost<AuthBody>('/auth/login', { email, password: input.password })
  const okStatus = input.mode === 'criar' ? 201 : 200
  const passage = first.status === okStatus ? first.body?.tokens : undefined
  if (!passage?.accessToken || !passage.refreshToken)
    return authRefusal(input.mode, first.status, first.body)

  // 2. O aceite, com o Bearer da sessão de passagem.
  const accepted = await gatewayRaw('/institutions/invitations/accept', {
    method: 'POST',
    body: { token: input.token },
    bearer: passage.accessToken,
    timeoutMs: 20_000,
  })
  const acceptBody = await readJsonOf<AuthBody>(accepted)

  // 3. A sessão de passagem acaba aqui, aceitando ou não (nunca vira cookie).
  await publicAuthPost('/auth/logout', { refreshToken: passage.refreshToken, allSessions: false })
  if (accepted.status !== 200) return acceptRefusal(accepted.status, acceptBody)

  // 4. A sessão do Escola, já com o vínculo de equipe.
  const escola = await publicAuthPost<AuthBody>('/auth/login', {
    email,
    password: input.password,
    app: 'escola',
  })
  const tokens = escola.status === 200 ? escola.body?.tokens : undefined
  if (!tokens?.accessToken || !tokens.refreshToken) return { kind: 'accepted', session: false }
  await shell.session.setSessionCookies(tokens)
  return { kind: 'accepted', session: true }
}
