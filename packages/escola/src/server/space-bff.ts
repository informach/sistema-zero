import 'server-only'
import {
  InvalidJsonBodyError,
  RequestBodyTooLargeError,
  readJsonBodyWithLimit,
} from '@sistemazero/core/http'
import type { SchoolStaffRole } from '@sistemazero/core/institutions'
import type { CallOpts, GatewayResponse } from '@sistemazero/member-shell/server/gateway'
import { type EscolaAccess, readEscolaAccessFrom } from '@/lib/escola-session'
import { shell } from './shell-context'

/**
 * O BFF das telas do Escola (A2). Toda rota de `/api/escola/*` passa por aqui:
 *
 * - quem pede vem da sessão do Escola lida pela verificação ESTRITA (`readEscolaAccessFrom`); o
 *   access vencido é renovado uma vez antes de decidir (o proxy só renova as páginas);
 * - a escola é a do vínculo da sessão, nunca a do navegador: o caminho do serviço é montado aqui;
 * - a função confere só o que a TELA mostra; quem autoriza de verdade é o serviço das escolas, pelo
 *   vínculo que a borda injeta (`x-auth-institutions`);
 * - a resposta do serviço volta como veio (status e corpo), sempre `private, no-store`.
 */

export const NO_STORE = { 'cache-control': 'private, no-store' } as const

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value)
}

export function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: NO_STORE })
}

export function errorResponse(code: string, message: string, status: number): Response {
  return jsonResponse({ error: { code, message } }, status)
}

const ROLE_REFUSAL: Record<string, string> = {
  gestao: 'Esta parte é da gestão da escola.',
  organizar: 'Esta parte é da gestão e da coordenação da escola.',
  equipe: 'Esta parte é da equipe da escola.',
}

function roleRefusal(roles: readonly SchoolStaffRole[]): string {
  if (roles.length === 1 && roles[0] === 'gestao') return ROLE_REFUSAL.gestao as string
  if (!roles.includes('professor')) return ROLE_REFUSAL.organizar as string
  return ROLE_REFUSAL.equipe as string
}

export interface EscolaCaller {
  institutionId: string
  role: SchoolStaffRole
  userId: string
}

/** A régua pura de quem pode chamar a rota (o teste exercita sem Next). */
export function callerFrom(
  access: EscolaAccess,
  roles: readonly SchoolStaffRole[],
): EscolaCaller | Response {
  if (access.state === 'anonymous')
    return errorResponse('UNAUTHORIZED', 'A sua sessão terminou. Entre de novo no Escola.', 401)
  if (access.state === 'unavailable')
    return errorResponse(
      'AUTH_UNAVAILABLE',
      'Não foi possível confirmar o seu acesso agora. Tente de novo em alguns instantes.',
      503,
    )
  if (access.state === 'denied')
    return errorResponse('FORBIDDEN', 'Esta sessão não é da equipe de uma escola.', 403)
  if (!roles.includes(access.link.role)) return errorResponse('FORBIDDEN', roleRefusal(roles), 403)
  return {
    institutionId: access.link.institutionId.toLowerCase(),
    role: access.link.role,
    userId: access.user.id,
  }
}

/** Quem chama, com uma renovação do access vencido antes de recusar. */
export async function escolaCaller(
  roles: readonly SchoolStaffRole[],
): Promise<EscolaCaller | Response> {
  let access = await readEscolaAccessFrom(shell.session)
  if (access.state === 'unavailable') {
    const renewed = await shell.gateway.refreshSession()
    if (renewed.state === 'renewed') access = await readEscolaAccessFrom(shell.session)
  }
  return callerFrom(access, roles)
}

/** O caminho do espaço da escola no serviço das escolas (`/institutions/space/:id/school…`). */
export function schoolPath(caller: Pick<EscolaCaller, 'institutionId'>, rest = ''): string {
  return `/institutions/space/${encodeURIComponent(caller.institutionId)}/school${rest}`
}

/** O corpo JSON do pedido, com teto. `null` quando não é JSON ou passa do teto. */
export async function readBody(
  request: Request,
  maxBytes = 16 * 1024,
): Promise<{ ok: true; body: unknown } | { ok: false; response: Response }> {
  try {
    const raw = await readJsonBodyWithLimit(request, maxBytes, request.signal)
    return { ok: true, body: raw }
  } catch (error) {
    if (error instanceof RequestBodyTooLargeError)
      return {
        ok: false,
        response: errorResponse('PAYLOAD_TOO_LARGE', 'O arquivo é grande demais.', 413),
      }
    if (error instanceof InvalidJsonBodyError)
      return { ok: false, response: errorResponse('INVALID_INPUT', 'Pedido inválido.', 400) }
    throw error
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** A resposta do serviço como veio, com `no-store`. */
export function relay(result: GatewayResponse<unknown>): Response {
  const headers: Record<string, string> = { ...NO_STORE }
  if (result.retryAfter) headers['retry-after'] = result.retryAfter
  if (result.body === null || result.body === undefined)
    return new Response(null, { status: result.status, headers })
  return Response.json(result.body, { status: result.status, headers })
}

/** Uma chamada ao serviço com o Bearer da sessão (renova no 401). */
export function gatewayCall<T = unknown>(
  path: string,
  opts: CallOpts = {},
): Promise<GatewayResponse<T>> {
  return shell.gateway.gatewayFetch<T>(path, opts)
}
