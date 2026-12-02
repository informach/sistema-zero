import 'server-only'
import { ACTIVITY_MATERIAL_CONFIRM_CONSUMER } from '@sistemazero/core/activity-library'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { getEnv } from '@/lib/env'
import type { GatewayResponse } from './gateway'

const TIMEOUT_MS = 15_000

/**
 * Chamada S2S assinada pelo próprio BFF, sem o JWT de quem está na tela: só para rotas que a
 * borda libera ao consumidor `admin-bff`. Sem `ADMIN_HMAC_SECRET`, responde indisponível e não
 * tenta. Falha de rede vira 503, nunca sucesso.
 */
export async function adminSignedFetch<T = unknown>(
  path: string,
  opts: { method?: 'POST'; body: unknown; signal?: AbortSignal },
): Promise<GatewayResponse<T>> {
  const env = getEnv()
  const secret = env.ADMIN_HMAC_SECRET
  if (!secret)
    return {
      status: 503,
      body: {
        error: {
          code: 'ADMIN_HMAC_NOT_CONFIGURED',
          message: 'A confirmação de arquivos ainda não está ligada neste ambiente.',
        },
      } as T,
    }
  const method = opts.method ?? 'POST'
  const url = new URL(path, env.GATEWAY_URL)
  const rawBody = JSON.stringify(opts.body)
  const timestamp = Math.floor(Date.now() / 1000)
  const signature = signHmac(
    secret,
    canonicalHmacMessage({ method, path: url.pathname, body: rawBody }),
    timestamp,
  )
  try {
    const response = await fetch(url, {
      method,
      headers: {
        'content-type': 'application/json',
        'x-consumer-id': ACTIVITY_MATERIAL_CONFIRM_CONSUMER,
        'x-signature': `t=${timestamp},v1=${signature}`,
      },
      body: rawBody,
      cache: 'no-store',
      signal: opts.signal
        ? AbortSignal.any([opts.signal, AbortSignal.timeout(TIMEOUT_MS)])
        : AbortSignal.timeout(TIMEOUT_MS),
    })
    const text = await response.text()
    let body: unknown = null
    try {
      body = text ? JSON.parse(text) : null
    } catch {
      body = null
    }
    return { status: response.status, body: body as T }
  } catch {
    return {
      status: 503,
      body: { error: { code: 'SERVICE_UNAVAILABLE', message: 'Serviço indisponível.' } } as T,
    }
  }
}
