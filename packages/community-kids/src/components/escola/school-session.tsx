'use client'

import { createContext, type ReactNode, useCallback, useContext, useMemo, useRef } from 'react'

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

/**
 * Revisão do lote K: o sinal "a criança está aqui" que a tela não vê. O relógio do tablet conta o
 * toque, a tecla e a rolagem na janela, mas o player do YouTube e do Vimeo é um iframe: quem assiste
 * a um vídeo não toca na página. A tela que sabe da atividade dentro do iframe (a aula, pelo
 * andamento do vídeo) chama `markActivity`, e o relógio (`onActivity`) conta como um toque.
 */
export interface SchoolActivitySignal {
  markActivity: () => void
  onActivity: (listener: () => void) => () => void
}

const SchoolSessionContext = createContext<SchoolSessionInfo | null>(null)
const NO_SIGNAL: SchoolActivitySignal = { markActivity: () => {}, onActivity: () => () => {} }
const SchoolActivityContext = createContext<SchoolActivitySignal>(NO_SIGNAL)

export function SchoolSessionProvider({
  session,
  children,
}: {
  session: SchoolSessionInfo
  children: ReactNode
}) {
  const listeners = useRef(new Set<() => void>())
  const signal = useMemo<SchoolActivitySignal>(
    () => ({
      markActivity: () => {
        for (const listener of listeners.current) listener()
      },
      onActivity: (listener) => {
        listeners.current.add(listener)
        return () => {
          listeners.current.delete(listener)
        }
      },
    }),
    [],
  )
  return (
    <SchoolSessionContext.Provider value={session}>
      <SchoolActivityContext.Provider value={signal}>{children}</SchoolActivityContext.Provider>
    </SchoolSessionContext.Provider>
  )
}

export function useSchoolSession(): SchoolSessionInfo | null {
  return useContext(SchoolSessionContext)
}

/** O sinal de atividade da sessão do crachá (fora do tablet, não faz nada). */
export function useSchoolActivity(): SchoolActivitySignal {
  return useContext(SchoolActivityContext)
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
      init: { method?: 'GET' | 'POST' | 'PUT'; body?: unknown; signal?: AbortSignal } = {},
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
          // D2: o player do mural cancela o pedido do ambiente e do Pro quando o jogo fecha.
          ...(init.signal ? { signal: init.signal } : {}),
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
