import 'server-only'
import { IdentityUuidSchema, TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import { z } from 'zod'
import { isStepUpProofRefusal, STEP_UP_PROOF_REFUSAL_MESSAGES } from '@/lib/session-step-up'
import { type GatewayResponse, gatewayFetch, gatewayFetchWithoutRetry } from './gateway'
import { type AuthSessionAccessToken, getSession, setAccessCookie } from './session'

/** Exatamente uma prova: a senha da conta ou o código que o Auth mandou ao e-mail da conta. */
const StepUpBody = z.union([
  z.strictObject({ password: z.string().min(1).max(200) }),
  z.strictObject({
    code: z
      .string()
      .trim()
      .regex(/^[0-9A-Za-z]{4,12}$/),
  }),
])

/**
 * O Auth devolve só o access novo da MESMA sessão (`AuthSessionAccessToken`, sem `refreshToken`):
 * exigir o refresh aqui fazia toda confirmação certa virar 503 (08/12/2026, o mesmo do Família).
 */
function isAccessToken(value: unknown): value is AuthSessionAccessToken {
  if (!value || typeof value !== 'object') return false
  const { accessToken, tokenType, expiresIn, refreshExpiresIn } = value as Record<string, unknown>
  return (
    typeof accessToken === 'string' &&
    accessToken.length > 0 &&
    tokenType === 'Bearer' &&
    typeof expiresIn === 'number' &&
    typeof refreshExpiresIn === 'number' &&
    refreshExpiresIn > 0
  )
}

const failure = (status: number, body: unknown): GatewayResponse<unknown> =>
  [400, 401, 403, 422, 429].includes(status)
    ? { status, body: body ?? { error: { code: 'STEP_UP_FAILED' } } }
    : { status: 503, body: { error: { code: 'SERVICE_UNAVAILABLE' } } }

/**
 * O 401 da confirmação, explícito para o cliente distinguir: a prova recusada (a senha ou o código
 * errado, `INVALID_CREDENTIALS`/`INVALID_OTP`, a sessão segue viva e o painel mostra o recado) ou a
 * sessão que caiu (`UNAUTHENTICATED`, o cliente vai ao login).
 */
function unauthorizedStepUp(body: unknown): GatewayResponse<unknown> {
  const code = (body as { error?: { code?: unknown } } | null)?.error?.code
  if (isStepUpProofRefusal(code))
    return { status: 401, body: { error: { code, message: STEP_UP_PROOF_REFUSAL_MESSAGES[code] } } }
  return {
    status: 401,
    body: { error: { code: 'UNAUTHENTICATED', message: 'Entre de novo para continuar.' } },
  }
}

/**
 * Lote V7b-admin: confirmar a identidade na sessão da administração antes dos passos da virada que
 * mudam a fonte viva (o mesmo \`POST /auth/session/step-up\` do Família). O Auth renova o
 * \`auth_time\` da MESMA sessão e devolve só o access novo: ele regrava o cookie do access, e o do
 * refresh fica. A prova vai uma vez só (\`gatewayFetchWithoutRetry\`): o refresh-on-401 mandaria a
 * mesma senha ou o mesmo código de novo e contaria o erro duas vezes.
 */
export async function confirmAdminStepUp(
  body: unknown,
  documentSessionId?: string | null,
): Promise<GatewayResponse<unknown>> {
  const refused = await checkDocumentSession(documentSessionId)
  if (refused) return refused
  const parsed = StepUpBody.safeParse(body)
  if (!parsed.success)
    return {
      status: 400,
      body: {
        error: { code: 'VALIDATION_ERROR', message: 'Informe a senha ou o código, nunca os dois.' },
      },
    }
  let res: GatewayResponse<unknown>
  try {
    res = await gatewayFetchWithoutRetry('/auth/session/step-up', {
      method: 'POST',
      body: parsed.data,
    })
  } catch {
    return { status: 503, body: { error: { code: 'SERVICE_UNAVAILABLE' } } }
  }
  if (res.status === 401) return unauthorizedStepUp(res.body)
  if (res.status !== 200 && res.status !== 201) return failure(res.status, res.body)
  const tokens = (res.body as { tokens?: unknown } | null)?.tokens
  if (!isAccessToken(tokens))
    return { status: 503, body: { error: { code: 'SERVICE_UNAVAILABLE' } } }
  // Regrava só o access: o refresh vigente continua sendo a credencial da sessão.
  await setAccessCookie(tokens)
  return { status: 200, body: { ok: true } }
}

/** O código de confirmação vai só para o e-mail da própria conta. */
export async function requestAdminStepUpCode(
  documentSessionId?: string | null,
): Promise<GatewayResponse<unknown>> {
  const refused = await checkDocumentSession(documentSessionId)
  if (refused) return refused
  let res: GatewayResponse<unknown>
  try {
    res = await gatewayFetch('/auth/session/step-up/request', { method: 'POST' })
  } catch {
    return { status: 503, body: { error: { code: 'SERVICE_UNAVAILABLE' } } }
  }
  if (res.status !== 200 && res.status !== 201) return failure(res.status, res.body)
  return { status: 200, body: { ok: true, sent: (res.body as { sent?: unknown })?.sent === true } }
}

/** A página da revisão mantém seu SID original mesmo se outra aba trocar os cookies. */
async function checkDocumentSession(documentSessionId?: string | null) {
  const current = await getSession()
  if (!current) return { status: 401, body: { error: { code: 'UNAUTHENTICATED' } } }
  if (documentSessionId === undefined || documentSessionId === null) return null
  if (
    current.status !== 'active' ||
    !TEAM_ADMIN_ROLES.some((role) => role === current.role) ||
    !IdentityUuidSchema.safeParse(current.regularSessionId).success
  )
    return {
      status: 403,
      body: {
        error: { code: 'REGULAR_SESSION_REQUIRED', message: 'Use sua própria conta da equipe.' },
      },
    }
  if (documentSessionId !== current.regularSessionId)
    return {
      status: 409,
      body: {
        error: {
          code: 'SESSION_CHANGED',
          message: 'A sessão mudou. Reabra esta página antes de continuar.',
        },
      },
    }
  return null
}
