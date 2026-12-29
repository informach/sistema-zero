'use client'

import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { useEffect, useRef, useState } from 'react'
import { PendingDecisionsSchema } from '@/lib/pending-decisions'

/** A leitura repete no máximo uma vez por minuto (navegação e volta à aba). */
const INTERVALO = 60_000

/**
 * O número de decisões que esperam pela pessoa (Mesa da família, 15/12/2026), para o selo amarelo
 * de Minha família no menu. UMA leitura de `/api/familia/pendencias` ao montar a moldura e, depois,
 * ao trocar de página ou voltar à aba, no máximo uma vez por minuto. Falha mantém o último número
 * (nunca mostra "zero" por não ter conseguido ler).
 */
export function usePendingDecisions(pathname: string, enabled: boolean): number {
  const [count, setCount] = useState(0)
  const lastRead = useRef(0)

  // biome-ignore lint/correctness/useExhaustiveDependencies: a troca de página pede uma nova leitura.
  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    let pending = false
    const read = () => {
      if (pending || Date.now() - lastRead.current < INTERVALO) return
      lastRead.current = Date.now()
      pending = true
      sessionFetch('/api/familia/pendencias', { cache: 'no-store', signal: controller.signal })
        .then(async (response) => {
          if (!response.ok) return
          const parsed = PendingDecisionsSchema.safeParse(await response.json().catch(() => null))
          if (parsed.success && !controller.signal.aborted) setCount(parsed.data.count)
        })
        .catch(() => {})
        .finally(() => {
          pending = false
        })
    }
    read()
    const onVisible = () => {
      if (document.visibilityState === 'visible') read()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      // A leitura cortada no meio não conta: a próxima página lê de novo.
      if (pending) lastRead.current = 0
      controller.abort()
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [enabled, pathname])

  return enabled ? count : 0
}
