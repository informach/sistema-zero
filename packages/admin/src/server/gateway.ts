import 'server-only'
import { awaitWithSignal } from '@sistemazero/core/http'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { decodeJwt } from 'jose'
import { headers } from 'next/headers'
import { getEnv } from '@/lib/env'
import {
  type AuthTokens,
  clearSessionCookies,
  getAccessToken,
  getRefreshToken,
  setSessionCookies,
} from './session'

// Tetos das chamadas de saída (upstream pendurado NÃO pode pendurar o handler):
// dados via gateway cobrem a rota mais lenta (refund/criação Efí fria ~35s) com
// folga; auth (login/refresh/logout) é rápido por contrato.
const GATEWAY_TIMEOUT_MS = 60_000
const AUTH_TIMEOUT_MS = 15_000

export interface GatewayResponse<T = unknown> {
  status: number
  body: T
}

export interface CallOpts {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  body?: unknown
  query?: Record<string, string | number | undefined | null>
  /** Prazo próprio (padrão 60 s): o "Testar agora" espera o jogo rodar no executor. */
  timeoutMs?: number
  signal?: AbortSignal
  /** Prova adicional do BFF; nunca substitui o JWT humano na borda. */
  signAsAdminBff?: boolean
  /** A chamada sensível deve sair com a mesma família regular que apresentou o documento. */
  documentSessionId?: string
}

/**
 * Prova de origem do cliente repassada ao gateway: sem o `x-forwarded-for`, o
 * rate limit por IP do gateway e o log de login falho do auth veriam SÓ o IP do
 * host do admin (um balde único p/ todos os operadores). O `x-request-id` amarra
 * o rastreio ponta-a-ponta (o gateway valida o formato).
 */
async function clientForwardHeaders(): Promise<Record<string, string>> {
  try {
    const h = await headers()
    const out: Record<string, string> = {}
    const xff = h.get('x-forwarded-for')
    if (xff) out['x-forwarded-for'] = xff
    const rid = h.get('x-request-id')
    if (rid) out['x-request-id'] = rid
    return out
  } catch {
    // Fora de request scope (defensivo) — segue sem os headers.
    return {}
  }
}

async function rawFetch(path: string, opts: CallOpts, access: string | null): Promise<Response> {
  opts.signal?.throwIfAborted()
  if (opts.documentSessionId) {
    let sid: unknown
    try {
      sid = access ? decodeJwt(access).sid : null
    } catch {
      sid = null
    }
    // Só compara a origem: o Gateway verifica a assinatura e o Auth relê a sessão própria.
    if (sid !== opts.documentSessionId)
      return Response.json(
        { error: { code: 'SESSION_CHANGED', message: 'A sessão mudou. Reabra esta página.' } },
        { status: 409, headers: { 'cache-control': 'private, no-store' } },
      )
  }
  const env = getEnv()
  const url = new URL(path, env.GATEWAY_URL)
  if (opts.query) {
    for (const [k, v] of Object.entries(opts.query)) {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v))
    }
  }
  const reqHeaders: Record<string, string> = {
    'content-type': 'application/json',
    ...(await clientForwardHeaders()),
  }
  if (access) reqHeaders.authorization = `Bearer ${access}`
  const method = opts.method ?? 'GET'
  const body = opts.body !== undefined ? JSON.stringify(opts.body) : undefined
  if (opts.signAsAdminBff) {
    if (!env.ADMIN_HMAC_SECRET)
      return Response.json(
        { error: { code: 'ADMIN_HMAC_NOT_CONFIGURED', message: 'Fonte dos sinais indisponível.' } },
        { status: 503 },
      )
    const timestamp = Math.floor(Date.now() / 1000)
    reqHeaders['x-consumer-id'] = 'admin-bff'
    reqHeaders['x-signature'] = `t=${timestamp},v1=${signHmac(
      env.ADMIN_HMAC_SECRET,
      canonicalHmacMessage({ method, path: url.pathname, body: body ?? '' }),
      timestamp,
    )}`
  }
  opts.signal?.throwIfAborted()
  return fetch(url, {
    method,
    headers: reqHeaders,
    body,
    ...(opts.signAsAdminBff ? { redirect: 'error' as const } : {}),
    cache: 'no-store',
    signal: opts.signal
      ? AbortSignal.any([opts.signal, AbortSignal.timeout(opts.timeoutMs ?? GATEWAY_TIMEOUT_MS)])
      : AbortSignal.timeout(opts.timeoutMs ?? GATEWAY_TIMEOUT_MS),
  })
}

async function readJson<T>(res: Response): Promise<T> {
  try {
    return (await res.json()) as T
  } catch {
    return null as T
  }
}

// Requisições que saíram do navegador com o mesmo cookie podem chegar ao refresh
// depois de a primeira rotação terminar. O resultado precisa sobreviver por um
// curto intervalo; guardar só a Promise pendente reapresenta o token consumido ao
// auth, que revoga a família inteira por detecção de reuso.
//
// ⚠️ O estado vive em **`globalThis`**, NÃO em escopo de módulo: o Turbopack
// separa route handlers (e, se um dia o proxy/RSC rotacionar, esses também) em
// BUNDLES distintos com cópias próprias do módulo — um Map de módulo daria uma
// rotação concorrente POR bundle, mesmo num único processo, reabrindo o logout
// aleatório (lição verificada no community). Os bundles dividem o processo, então
// o `globalThis` é o ponto de encontro.
//
// ⚠️ Mesmo assim o single-flight é POR PROCESSO → cobre só UMA réplica. O painel
// roda em **réplica única** (default do Railway; 2-3 operadores não exigem escala
// horizontal) — NÃO escale sem antes mover isto p/ um store compartilhado ou dar
// ao auth uma janela de reuso do refresh. (Ver CLAUDE.md §Deploy.)
const refreshGlobal = globalThis as typeof globalThis & {
  __szAdminRefreshResults?: Map<string, { at: number; promise: Promise<RefreshResult> }>
}
refreshGlobal.__szAdminRefreshResults ??= new Map()
const refreshResults = refreshGlobal.__szAdminRefreshResults
const REFRESH_RESULT_TTL_MS = 60_000
type RefreshResult = AuthTokens | 'invalid' | 'unavailable'

/**
 * Rotação de tokens (gateway → auth /refresh), com resultado compartilhado por
 * refresh token. Cada request grava os cookies na PRÓPRIA resposta, inclusive
 * quando recebeu um resultado já concluído. Falha transitória não limpa cookies.
 */
export async function tryRefresh(signal?: AbortSignal): Promise<string | null> {
  signal?.throwIfAborted()
  const refreshToken = signal
    ? await awaitWithSignal(getRefreshToken, signal)
    : await getRefreshToken()
  signal?.throwIfAborted()
  if (!refreshToken) return null
  const now = Date.now()
  for (const [token, entry] of refreshResults) {
    if (now - entry.at >= REFRESH_RESULT_TTL_MS) refreshResults.delete(token)
  }
  let entry = refreshResults.get(refreshToken)
  if (!entry) {
    entry = { at: now, promise: rotateTokens(refreshToken) }
    refreshResults.set(refreshToken, entry)
  }
  // The rotation belongs to all requests with this token. Abort only this waiter.
  const rotation = entry.promise
  const result = signal ? await awaitWithSignal(() => rotation, signal) : await rotation
  signal?.throwIfAborted()
  if (result === 'unavailable') {
    if (refreshResults.get(refreshToken) === entry) refreshResults.delete(refreshToken)
    return null
  }
  if (result === 'invalid') {
    await clearSessionCookies(signal)
    signal?.throwIfAborted()
    return null
  }
  await setSessionCookies(result, signal)
  signal?.throwIfAborted()
  return result.accessToken
}

async function rotateTokens(refreshToken: string): Promise<RefreshResult> {
  const env = getEnv()
  let res: Response
  try {
    res = await fetch(new URL('/auth/refresh', env.GATEWAY_URL), {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(await clientForwardHeaders()) },
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
      signal: AbortSignal.timeout(AUTH_TIMEOUT_MS),
    })
  } catch {
    return 'unavailable' // rede/timeout: não derruba a sessão por falha transitória
  }
  if (!res.ok) return res.status >= 500 ? 'unavailable' : 'invalid'
  const data = await readJson<{ tokens?: AuthTokens }>(res)
  return data?.tokens?.accessToken && data.tokens.refreshToken ? data.tokens : 'invalid'
}

/**
 * Chamada autenticada ao gateway com o Bearer do cookie. Em 401, tenta UMA rotação
 * de token e re-tenta. SÓ pode ser usada em Route Handlers/Server Actions (escreve
 * cookies na rotação). Retorna `{status, body}` cru.
 */
export async function gatewayFetch<T = unknown>(
  path: string,
  opts: CallOpts = {},
): Promise<GatewayResponse<T>> {
  opts.signal?.throwIfAborted()
  const access = await getAccessToken()
  let res = await rawFetch(path, opts, access)
  opts.signal?.throwIfAborted()
  if (res.status === 401) {
    const renewed = await tryRefresh(opts.signal)
    opts.signal?.throwIfAborted()
    if (renewed) res = await rawFetch(path, opts, renewed)
  }
  const body = await readJson<T>(res)
  opts.signal?.throwIfAborted()
  return { status: res.status, body }
}

/** Folga para o access não vencer no caminho até o gateway. */
const ACCESS_EXPIRY_MARGIN_MS = 30_000

/** O access do cookie ainda vale com folga (só para decidir renovar antes; o gateway confere). */
function accessIsFresh(access: string | null): boolean {
  if (!access) return false
  try {
    const { exp } = decodeJwt(access)
    return typeof exp === 'number' && exp * 1000 - Date.now() > ACCESS_EXPIRY_MARGIN_MS
  } catch {
    return false
  }
}

/**
 * Uma chamada só, SEM o refresh-on-401 do `gatewayFetch` e sem repetir: para o corpo que é uma
 * prova contada pelo Auth (a senha ou o código de "Confirme a sua identidade"). O 401 dali é a
 * prova errada (ou a sessão que caiu); repetir rotacionava o refresh e mandava a MESMA prova de
 * novo, contando o erro duas vezes. O access vencido (ou perto de vencer) é renovado ANTES, sem a
 * prova; a prova vai uma vez só. Mesmas restrições de uso do `gatewayFetch` (a renovação escreve
 * cookies).
 */
export async function gatewayFetchWithoutRetry<T = unknown>(
  path: string,
  opts: CallOpts = {},
): Promise<GatewayResponse<T>> {
  opts.signal?.throwIfAborted()
  let access = await getAccessToken()
  if (!accessIsFresh(access)) access = (await tryRefresh(opts.signal)) ?? access
  opts.signal?.throwIfAborted()
  const res = await rawFetch(path, opts, access)
  const body = await readJson<T>(res)
  opts.signal?.throwIfAborted()
  return { status: res.status, body }
}

/**
 * Variante BINÁRIA do `gatewayFetch`: mesmo Bearer/refresh-on-401/timeout, mas
 * devolve a `Response` CRUA — o corpo NÃO é materializado aqui, permitindo
 * streaming pass-through (ex.: PDF da NFS-e). Mesmas restrições de uso (Route
 * Handlers/Server Actions — a rotação escreve cookies).
 */
export async function gatewayFetchRaw(path: string, opts: CallOpts = {}): Promise<Response> {
  opts.signal?.throwIfAborted()
  const access = await getAccessToken()
  let res = await rawFetch(path, opts, access)
  opts.signal?.throwIfAborted()
  if (res.status === 401) {
    const renewed = await tryRefresh(opts.signal)
    opts.signal?.throwIfAborted()
    if (renewed) res = await rawFetch(path, opts, renewed)
  }
  opts.signal?.throwIfAborted()
  return res
}

/** Login (rota pública do gateway → auth). NÃO leva Bearer. */
export async function loginRequest(
  email: string,
  password: string,
): Promise<GatewayResponse<{ user?: { role: string }; tokens?: AuthTokens; error?: unknown }>> {
  const env = getEnv()
  const res = await fetch(new URL('/auth/login', env.GATEWAY_URL), {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(await clientForwardHeaders()) },
    body: JSON.stringify({ email, password }),
    cache: 'no-store',
    signal: AbortSignal.timeout(AUTH_TIMEOUT_MS),
  })
  return { status: res.status, body: await readJson(res) }
}

/** Logout (revoga o refresh no auth). Best-effort. */
export async function logoutRequest(refreshToken: string): Promise<void> {
  const env = getEnv()
  try {
    await fetch(new URL('/auth/logout', env.GATEWAY_URL), {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(await clientForwardHeaders()) },
      body: JSON.stringify({ refreshToken, allSessions: false }),
      cache: 'no-store',
      signal: AbortSignal.timeout(AUTH_TIMEOUT_MS),
    })
  } catch {
    // best-effort; os cookies são limpos de qualquer forma
  }
}
