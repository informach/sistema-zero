import { acceptInvitation, isInvitationToken } from '@/server/invite'
import { errorResponse, isRecord, jsonResponse, readBody } from '@/server/space-bff'

export const dynamic = 'force-dynamic'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function shortText(value: unknown, max: number): string | null {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max ? value : null
}

/**
 * G1: entrar (ou criar a conta) e aceitar o convite numa ida só (`server/invite.ts`). Corpo
 * `{token, mode: 'entrar'|'criar', email, password, firstName?, lastName?}`; o token vem do link do
 * e-mail e vai só no corpo. Responde `{accepted: true, session}`: `session` diz se a sessão do
 * Escola já foi aberta (senão a pessoa entra pelo login).
 */
export async function POST(request: Request) {
  const read = await readBody(request, 8 * 1024)
  if (!read.ok) return read.response
  const raw = read.body
  if (!isRecord(raw) || !isInvitationToken(raw.token))
    return errorResponse('INVITATION_NOT_FOUND', 'Confira o link do convite no seu e-mail.', 404)
  const mode = raw.mode === 'criar' ? 'criar' : raw.mode === 'entrar' ? 'entrar' : null
  const email = shortText(raw.email, 320)
  const password =
    typeof raw.password === 'string' && raw.password.length <= 200 ? raw.password : ''
  if (!mode || !email || !EMAIL.test(email.trim()) || !password)
    return errorResponse('INVALID_INPUT', 'Confira o e-mail e a senha.', 400)
  const firstName = shortText(raw.firstName, 100)
  const lastName = shortText(raw.lastName, 100)
  if (mode === 'criar' && (!firstName || !lastName))
    return errorResponse('INVALID_INPUT', 'Digite o seu nome e o sobrenome.', 400)
  const outcome = await acceptInvitation({
    token: raw.token,
    mode,
    email,
    password,
    ...(mode === 'criar' ? { firstName: firstName ?? '', lastName: lastName ?? '' } : {}),
  })
  if (outcome.kind === 'accepted') return jsonResponse({ accepted: true, session: outcome.session })
  return errorResponse(outcome.code, outcome.message, outcome.status)
}
