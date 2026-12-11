import { GUARDIAN_REVIEW_DOCUMENT_HEADER } from './guardian-review-document'

/**
 * Cliente fetch para os Route Handlers do BFF (mesma origem). Em 401 (sessão
 * expirada e refresh falhou) redireciona para o login, salvo os códigos de recusa
 * que a chamada declara (`refusalCodesOn401`). Erros do gateway/catálogo
 * chegam no envelope `{ error: { code, message } }`.
 */
export interface ApiError {
  status: number
  code: string
  message: string
}

function extractError(status: number, body: unknown): ApiError {
  const envelope = body as { error?: { code?: string; message?: string } } | null
  return {
    status,
    code: envelope?.error?.code ?? 'ERROR',
    message: envelope?.error?.message ?? 'Algo deu errado.',
  }
}

async function handle<T>(
  res: Response,
  signal?: AbortSignal,
  refusalCodesOn401?: readonly string[],
): Promise<T> {
  signal?.throwIfAborted()
  if (res.status === 401 && typeof window !== 'undefined') {
    // Só quem pede: um 401 com um destes códigos é uma recusa a mostrar (a senha ou o código
    // errado da confirmação de identidade), não a sessão expirada. Qualquer outro 401 vai ao login.
    if (refusalCodesOn401?.length) {
      const body = await res.json().catch(() => null)
      signal?.throwIfAborted()
      const refused = extractError(401, body)
      if (refusalCodesOn401.includes(refused.code)) throw refused
    }
    window.location.href = '/login'
    throw { status: 401, code: 'UNAUTHORIZED', message: 'Sessão expirada.' } satisfies ApiError
  }
  const body = await res.json().catch(() => null)
  signal?.throwIfAborted()
  if (!res.ok) throw extractError(res.status, body)
  return body as T
}

export async function apiGet<T>(
  path: string,
  options?: { signal?: AbortSignal; documentSessionId?: string },
): Promise<T> {
  // O admin lê filas e contadores que mudam por ações de outros usuários.
  // Evita que o cache HTTP esconda uma entrega recém-enviada/reenviada.
  options?.signal?.throwIfAborted()
  return handle<T>(
    await fetch(path, {
      cache: 'no-store',
      headers: {
        accept: 'application/json',
        ...(options?.documentSessionId
          ? { [GUARDIAN_REVIEW_DOCUMENT_HEADER]: options.documentSessionId }
          : {}),
      },
      ...(options?.signal ? { signal: options.signal } : {}),
    }),
    options?.signal,
  )
}

export async function apiSend<T>(
  path: string,
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  body?: unknown,
  options?: {
    signal?: AbortSignal
    /**
     * Códigos de um 401 que são uma recusa a mostrar na tela, não a sessão expirada (hoje só a
     * confirmação de identidade: `STEP_UP_PROOF_REFUSAL_CODES`). Sem a lista, todo 401 vai ao login.
     */
    refusalCodesOn401?: readonly string[]
    documentSessionId?: string
  },
): Promise<T> {
  options?.signal?.throwIfAborted()
  return handle<T>(
    await fetch(path, {
      method,
      headers: {
        'content-type': 'application/json',
        ...(options?.documentSessionId
          ? { [GUARDIAN_REVIEW_DOCUMENT_HEADER]: options.documentSessionId }
          : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      ...(options?.signal ? { signal: options.signal } : {}),
    }),
    options?.signal,
    options?.refusalCodesOn401,
  )
}

/** Upload multipart (FormData) — o browser define o boundary do content-type. */
export async function apiUpload<T>(
  path: string,
  form: FormData,
  options?: { signal?: AbortSignal },
): Promise<T> {
  return handle<T>(
    await fetch(path, { method: 'POST', body: form, signal: options?.signal }),
    options?.signal,
  )
}
