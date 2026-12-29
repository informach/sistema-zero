import 'server-only'
import { getEnv } from '@sistemazero/member-shell/lib/env'
import { clientForwardHeaders } from '@sistemazero/member-shell/server/gateway'
import { shell } from './shell-context'

/**
 * Chamadas à borda que o módulo do member-shell não cobre: com um Bearer escolhido aqui (o aceite
 * do convite usa o token de uma sessão de passagem) e com a resposta crua (a planilha CSV das
 * turmas). Nunca lança: rede caída ou tempo esgotado viram um 503 sintético, como no member-shell.
 */

export interface RawCall {
  method?: 'GET' | 'POST'
  body?: unknown
  bearer?: string | null
  timeoutMs?: number
}

function unavailable(): Response {
  return Response.json(
    { error: { code: 'SERVICE_UNAVAILABLE', message: 'Serviço indisponível.' } },
    { status: 503 },
  )
}

export async function gatewayRaw(path: string, call: RawCall = {}): Promise<Response> {
  try {
    const headers: Record<string, string> = {
      'content-type': 'application/json',
      ...(await clientForwardHeaders()),
    }
    if (call.bearer) headers.authorization = `Bearer ${call.bearer}`
    return await fetch(new URL(path, getEnv().GATEWAY_URL), {
      method: call.method ?? 'GET',
      headers,
      body: call.body === undefined ? undefined : JSON.stringify(call.body),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(call.timeoutMs ?? 30_000),
    })
  } catch {
    return unavailable()
  }
}

/** Com o Bearer da sessão do Escola; no 401, uma renovação e outra tentativa. */
export async function sessionRaw(path: string, call: Omit<RawCall, 'bearer'> = {}) {
  let res = await gatewayRaw(path, { ...call, bearer: await shell.session.getAccessToken() })
  if (res.status === 401) {
    const renewed = await shell.gateway.tryRefresh()
    if (renewed) res = await gatewayRaw(path, { ...call, bearer: renewed })
  }
  return res
}

export async function readJsonOf<T>(res: Response): Promise<T | null> {
  try {
    return (await res.json()) as T
  } catch {
    return null
  }
}
