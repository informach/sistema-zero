import { sessionFetch as fetch, pageSessionId } from './session-fetch'
/**
 * Cliente fetch para os Route Handlers do BFF (mesma origem). Em 401 (sessão
 * expirada e refresh falhou) redireciona para o login. Erros do gateway/catálogo
 * chegam no envelope `{ error: { code, message } }`.
 */
/**
 * O `code` e a frase que o CLIENTE inventa quando a resposta de erro não traz o envelope (o
 * gateway caiu, 502/504, ou a rota devolveu `{ ok: false }`). Não são do servidor: o
 * `erroDoServidor` do `LessonCopy` os trata como ausência de código, e a tela mostra a frase
 * padrão do componente em vez de "Algo deu errado.".
 */
export const CODIGO_SEM_ENVELOPE = 'ERROR'
export const FRASE_SEM_ENVELOPE = 'Algo deu errado.'

export interface ApiError {
  status: number
  code: string
  message: string
  /** Só em `QUIZ_COOLDOWN` (429): ISO de quando o aluno pode refazer o quiz. */
  retryAfterMs?: number
  retryAvailableAt?: string
  /**
   * Os detalhes do envelope, quando o servidor manda um objeto (lote 15: `nextSlot` do
   * `EXTRA_PROFILE_SLOT_TAKEN`, `changeId` do `PLAN_CHANGE_OPEN`, `reason` do
   * `PLAN_CHANGE_NOT_ALLOWED`). Ausente nas outras respostas.
   */
  details?: Record<string, unknown>
}

function extractError(status: number, body: unknown): ApiError {
  const envelope = body as {
    error?: { code?: string; message?: string; details?: unknown }
    retryAvailableAt?: string
  } | null
  const details = envelope?.error?.details
  return {
    status,
    code: envelope?.error?.code ?? CODIGO_SEM_ENVELOPE,
    message: envelope?.error?.message ?? FRASE_SEM_ENVELOPE,
    ...(typeof envelope?.retryAvailableAt === 'string'
      ? { retryAvailableAt: envelope.retryAvailableAt }
      : {}),
    ...(typeof details === 'object' && details !== null && !Array.isArray(details)
      ? { details: details as Record<string, unknown> }
      : {}),
  }
}

async function handle<T>(res: Response): Promise<T> {
  if (res.status === 401 && typeof window !== 'undefined') {
    if (!pageSessionId()) window.location.href = '/login'
    throw { status: 401, code: 'UNAUTHORIZED', message: 'Sessão expirada.' } satisfies ApiError
  }
  const body = await res.json().catch((error: unknown) => {
    // A lost response body is still a transport failure. Preserve it so callers can
    // recover offline; malformed JSON remains an invalid payload, never an outage.
    // A received denial (403, etc.) keeps its status even if its body is unavailable.
    if (res.ok && !(error instanceof SyntaxError)) throw error
    return null
  })
  if (!res.ok) {
    const error = extractError(res.status, body)
    const retry = res.headers.get('retry-after')
    if (retry) {
      const seconds = Number(retry)
      error.retryAfterMs = Number.isFinite(seconds)
        ? Math.max(0, seconds * 1000)
        : Math.max(0, (Date.parse(retry) || Date.now()) - Date.now())
    }
    throw error
  }
  return body as T
}

export async function apiGet<T>(
  path: string,
  headers?: Record<string, string>,
  /**
   * `signal` para DESISTIR de uma leitura que ficou obsoleta.
   *
   * ⚠️ Não é só economia de rede: uma rota do BFF pode gravar cookie na resposta (a cor do
   * perfil grava), e uma resposta que chega DEPOIS de uma escrita mais nova carimbaria o valor
   * velho. Abortada, a resposta não é recebida e o `Set-Cookie` dela não vale.
   */
  options?: { signal?: AbortSignal },
): Promise<T> {
  // Os GETs do BFF são dados autenticados e mutáveis (entregas, progresso,
  // conversas). Nunca reutilize uma resposta HTTP anterior: depois de um
  // reenvio, por exemplo, a sincronização precisa trazer o snapshot novo.
  return handle<T>(
    await fetch(path, {
      cache: 'no-store',
      headers: { accept: 'application/json', ...headers },
      ...(options?.signal ? { signal: options.signal } : {}),
    }),
  )
}

export async function apiSend<T>(
  path: string,
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  body?: unknown,
  headers?: Record<string, string>,
  /**
   * Sobrevive ao fechamento da aba (`keepalive` do fetch). Use em escrita que o
   * aluno dispara e some logo em seguida, como trocar de seção e fechar a aula:
   * sem isso o navegador CANCELA o pedido no unload e o lugar se perde.
   */
  options?: { keepalive?: boolean; signal?: AbortSignal },
): Promise<T> {
  return handle<T>(
    await fetch(path, {
      method,
      headers: { 'content-type': 'application/json', ...headers },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      ...(options?.keepalive ? { keepalive: true } : {}),
      ...(options?.signal ? { signal: options.signal } : {}),
    }),
  )
}
