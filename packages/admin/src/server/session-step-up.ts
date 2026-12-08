import 'server-only'
import { z } from 'zod'
import { type GatewayResponse, gatewayFetch } from './gateway'
import { type AuthTokens, getSession, setSessionCookies } from './session'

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

function isTokens(value: unknown): value is AuthTokens {
  if (!value || typeof value !== 'object') return false
  const tokens = value as Record<string, unknown>
  return (
    typeof tokens.accessToken === 'string' &&
    typeof tokens.refreshToken === 'string' &&
    typeof tokens.refreshExpiresIn === 'number'
  )
}

const failure = (status: number, body: unknown): GatewayResponse<unknown> =>
  [400, 401, 403, 422, 429].includes(status)
    ? { status, body: body ?? { error: { code: 'STEP_UP_FAILED' } } }
    : { status: 503, body: { error: { code: 'SERVICE_UNAVAILABLE' } } }

/**
 * Lote V7b-admin: confirmar a identidade na sessão da administração antes dos passos da virada que
 * mudam a fonte viva (o mesmo \`POST /auth/session/step-up\` do Família). O Auth renova o
 * \`auth_time\` da MESMA sessão e devolve os tokens novos, que viram os cookies do painel.
 */
export async function confirmAdminStepUp(body: unknown): Promise<GatewayResponse<unknown>> {
  if (!(await getSession())) return { status: 401, body: { error: { code: 'UNAUTHENTICATED' } } }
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
    res = await gatewayFetch('/auth/session/step-up', { method: 'POST', body: parsed.data })
  } catch {
    return { status: 503, body: { error: { code: 'SERVICE_UNAVAILABLE' } } }
  }
  if (res.status !== 200 && res.status !== 201) return failure(res.status, res.body)
  const tokens = (res.body as { tokens?: unknown } | null)?.tokens
  if (!isTokens(tokens)) return { status: 503, body: { error: { code: 'SERVICE_UNAVAILABLE' } } }
  await setSessionCookies(tokens)
  return { status: 200, body: { ok: true } }
}

/** O código de confirmação vai só para o e-mail da própria conta. */
export async function requestAdminStepUpCode(): Promise<GatewayResponse<unknown>> {
  if (!(await getSession())) return { status: 401, body: { error: { code: 'UNAUTHENTICATED' } } }
  let res: GatewayResponse<unknown>
  try {
    res = await gatewayFetch('/auth/session/step-up/request', { method: 'POST' })
  } catch {
    return { status: 503, body: { error: { code: 'SERVICE_UNAVAILABLE' } } }
  }
  if (res.status !== 200 && res.status !== 201) return failure(res.status, res.body)
  return { status: 200, body: { ok: true, sent: (res.body as { sent?: unknown })?.sent === true } }
}
