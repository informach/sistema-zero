'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { apiGet } from '@/lib/api'

/**
 * O número do item Multiplayer no menu (MP-48, prancha Admin-Salas): as denúncias de jogo abertas.
 * Store de módulo com TTL e uma leitura por vez, como o da Caixa. Sem o Multiplayer no ambiente
 * (a borda responde 404) ou sem resposta, não há chip.
 */
const TTL_MS = 60_000
let openCount: number | null = null
let fetchedAt = 0
let inflight: Promise<void> | null = null
const listeners = new Set<() => void>()

function publish(next: number | null) {
  openCount = next
  for (const listener of listeners) listener()
}

export function ensureMultiplayerReports(force = false): Promise<void> {
  if (inflight && force) return inflight.then(() => ensureMultiplayerReports(true))
  if (inflight) return inflight
  if (!force && Date.now() - fetchedAt < TTL_MS) return Promise.resolve()
  inflight = apiGet<{ openCount?: unknown }>('/api/admin/multiplayer/reports?status=open&limit=1')
    .then((page) => publish(typeof page.openCount === 'number' ? page.openCount : null))
    .catch(() => {
      // Mantém o número anterior.
    })
    .finally(() => {
      fetchedAt = Date.now()
      inflight = null
    })
  return inflight
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Depois de decidir uma denúncia: o número novo já, sem esperar o TTL. */
export function refreshMultiplayerReports(): void {
  void ensureMultiplayerReports(true)
}

/** As denúncias abertas, ou `null` (sem chip). Só a equipe lê. */
export function useMultiplayerOpenReports(enabled: boolean): number | null {
  const current = useSyncExternalStore(
    subscribe,
    () => openCount,
    () => null,
  )
  useEffect(() => {
    if (!enabled) return
    void ensureMultiplayerReports()
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') void ensureMultiplayerReports()
    }, TTL_MS)
    return () => clearInterval(timer)
  }, [enabled])
  return enabled ? current : null
}
