'use client'
import { useEffect, useState } from 'react'
import { apiGet } from './api'

export function refreshTeacherUnread() {
  window.dispatchEvent(new Event('sz:teacher-unread'))
}

/** `enabled` falso não busca nada (telas sem o selo, como a aula em tela inteira). */
export function useTeacherUnread(scope: string, enabled = true) {
  const [count, setCount] = useState(0)
  // biome-ignore lint/correctness/useExhaustiveDependencies: navegar entre recados deve atualizar a leitura imediatamente.
  useEffect(() => {
    if (!enabled) return
    let pending: AbortController | undefined
    const refresh = async (event?: Event) => {
      if (document.hidden) {
        pending?.abort()
        pending = undefined
        return
      }
      // Foco e visibilidade costumam chegar juntos. Uma mudança de leitura
      // ou o próximo ciclo (se a rede travar) substitui a consulta anterior.
      if (pending && event && event.type !== 'sz:teacher-unread') return
      pending?.abort()
      const controller = new AbortController()
      pending = controller
      try {
        const result = await apiGet<{ count: number }>(
          '/api/members/teacher-threads/unread-count',
          undefined,
          { signal: controller.signal },
        )
        if (!controller.signal.aborted) setCount(result.count)
      } catch {
        // O próximo foco ou ciclo tenta novamente.
      } finally {
        if (pending === controller) pending = undefined
      }
    }
    void refresh()
    const timer = setInterval(() => void refresh(), 30_000)
    window.addEventListener('focus', refresh)
    window.addEventListener('sz:teacher-unread', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      pending?.abort()
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
      window.removeEventListener('sz:teacher-unread', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [scope, enabled])
  return count
}
