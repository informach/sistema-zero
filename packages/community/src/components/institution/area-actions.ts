import { AREA_TEXTS } from '@sistemazero/core/institutions'
import { type ApiError, apiSend, CODIGO_SEM_ENVELOPE } from '@/lib/api'

/**
 * As escritas das páginas da área das instituições (lote 19, seção 3.6), pelo BFF de mesma origem
 * (`/api/instituicao/<id>/…`). A frase do serviço vai à tela; sem ela (rede, gateway fora), a
 * frase do app. A sessão de suporte recebe a frase própria.
 */
export type AreaActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: string; message: string }

/** `/api/instituicao/<id>/<partes…>`. */
export function areaApi(institutionId: string, ...parts: string[]): string {
  return `/api/instituicao/${[institutionId, ...parts].map(encodeURIComponent).join('/')}`
}

export async function areaAction<T = unknown>(
  path: string,
  method: 'POST' | 'PATCH',
  body: unknown = {},
): Promise<AreaActionResult<T>> {
  try {
    return { ok: true, data: await apiSend<T>(path, method, body) }
  } catch (error) {
    const err = (error ?? {}) as Partial<ApiError>
    const code = typeof err.code === 'string' ? err.code : CODIGO_SEM_ENVELOPE
    if (code === 'IMPERSONATION_FORBIDDEN')
      return { ok: false, code, message: AREA_TEXTS.impersonationForbidden }
    const known = code !== CODIGO_SEM_ENVELOPE && code !== 'SERVICE_UNAVAILABLE'
    const message =
      known && typeof err.message === 'string' && err.message.trim() !== ''
        ? err.message
        : AREA_TEXTS.actionFailed
    return { ok: false, code, message }
  }
}
