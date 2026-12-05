'use client'

import { createContext, type ReactNode, useCallback, useContext, useMemo } from 'react'

/**
 * Lote K: a sessão do crachá como a página do tablet conhece (o id da sessão, para a prova
 * `x-sz-session`, e o apelido). O perfil e os ids da escola nunca chegam ao navegador.
 */
export interface SchoolSessionInfo {
  sessionId: string
  nickname: string
  /** O fim do token de agora (10 minutos parado), em ISO. */
  idleExpiresAt: string
}

const SchoolSessionContext = createContext<SchoolSessionInfo | null>(null)

export function SchoolSessionProvider({
  session,
  children,
}: {
  session: SchoolSessionInfo
  children: ReactNode
}) {
  return <SchoolSessionContext.Provider value={session}>{children}</SchoolSessionContext.Provider>
}

export function useSchoolSession(): SchoolSessionInfo | null {
  return useContext(SchoolSessionContext)
}

export interface SchoolApiResult<T = Record<string, unknown>> {
  status: number
  body: T | null
  /** O código do erro da borda ou do Auth (`error.code`), quando veio. */
  code: string | null
}

/**
 * As chamadas da página do tablet ao BFF (`/api/escola/*`), sempre com a prova da sessão do crachá.
 * A rede fora vira o status 0, nunca uma exceção na cara da criança.
 */
export function useSchoolApi() {
  const session = useSchoolSession()
  const sessionId = session?.sessionId ?? null
  const call = useCallback(
    async <T = Record<string, unknown>>(
      path: string,
      init: { method?: 'GET' | 'POST' | 'PUT'; body?: unknown } = {},
    ): Promise<SchoolApiResult<T>> => {
      try {
        const response = await fetch(path, {
          method: init.method ?? 'GET',
          cache: 'no-store',
          headers: {
            ...(init.body === undefined ? {} : { 'content-type': 'application/json' }),
            ...(sessionId ? { 'x-sz-session': sessionId } : {}),
          },
          ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
        })
        const body = (await response.json().catch(() => null)) as T | null
        const code = (body as { error?: { code?: unknown } } | null)?.error?.code ?? null
        return { status: response.status, body, code: typeof code === 'string' ? code : null }
      } catch {
        return { status: 0, body: null, code: null }
      }
    },
    [sessionId],
  )
  return useMemo(() => ({ call, sessionId }), [call, sessionId])
}
