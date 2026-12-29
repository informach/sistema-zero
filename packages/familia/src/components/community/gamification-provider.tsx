'use client'

import { apiGet } from '@sistemazero/member-shell/lib/api'
import { applyGamificationDelta } from '@sistemazero/member-shell/lib/gamification-delta'
import type { GamificationDelta, GamificationMeView } from '@sistemazero/member-shell/lib/types'
import { usePathname } from 'next/navigation'
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

const Context = createContext<{
  progress: GamificationMeView | null
  unavailable: boolean
  reward: (delta: GamificationDelta | null | undefined) => void
  refresh: () => void
} | null>(null)

export function AdultGamificationProvider({
  initial,
  children,
}: {
  initial: GamificationMeView | null
  children: ReactNode
}) {
  const pathname = usePathname()
  const [progress, setProgress] = useState(initial)
  const [unavailable, setUnavailable] = useState(initial === null)
  const pending = useRef<AbortController | null>(null)
  const refresh = useCallback(() => {
    pending.current?.abort()
    const controller = new AbortController()
    pending.current = controller
    apiGet<GamificationMeView>('/api/members/gamification/me', undefined, {
      signal: controller.signal,
    })
      .then((result) => {
        if (controller.signal.aborted) return
        setProgress(result)
        setUnavailable(false)
      })
      .catch(() => {
        if (!controller.signal.aborted) setUnavailable(true)
      })
  }, [])
  const reward = useCallback(
    (delta: GamificationDelta | null | undefined) => {
      pending.current?.abort()
      if (delta) setProgress((current) => applyGamificationDelta(current, delta))
      refresh()
    },
    [refresh],
  )
  useEffect(() => () => pending.current?.abort(), [])
  // O layout já trouxe o progresso na abertura. Na navegação ele pode continuar
  // montado, então atualizamos a leitura mesmo sem um novo retrato do servidor.
  const previous = useRef({ pathname, initial })
  useEffect(() => {
    const changed = previous.current.pathname !== pathname || previous.current.initial !== initial
    previous.current = { pathname, initial }
    if (changed || !initial) refresh()
  }, [pathname, initial, refresh])
  const value = useMemo(
    () => ({ progress, unavailable, reward, refresh }),
    [progress, unavailable, reward, refresh],
  )
  return <Context.Provider value={value}>{children}</Context.Provider>
}

export function useAdultGamification() {
  return useContext(Context)
}
