'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { apiGet } from '@/lib/api'

/**
 * O número da Caixa no menu: o total das filas nas duas comunidades (como a Caixa abre). Store
 * de módulo com TTL e uma leitura por vez, como o `professor-counts-store`: a coluna e a
 * gaveta do celular mostram o mesmo número sem buscar duas vezes. Cada busca no BFF revalida
 * as fontes e o alcance atual da sessão.
 */
interface CaixaSummary {
  total: number
  totalPartial: boolean
  queues: { key: string; label: string; count: number; partial: boolean }[]
}

const TTL_MS = 60_000
let summary: CaixaSummary | null = null
let fetchedAt = 0
let inflight: Promise<void> | null = null
const listeners = new Set<() => void>()

function publish(next: CaixaSummary | null) {
  summary = next
  for (const listener of listeners) listener()
}

export function ensureCaixaCount(force = false): Promise<void> {
  // Depois de uma ação, a contagem nova não pode ser engolida pela busca que já estava no ar.
  if (inflight && force) return inflight.then(() => ensureCaixaCount(true))
  if (inflight) return inflight
  if (!force && Date.now() - fetchedAt < TTL_MS) return Promise.resolve()
  inflight = apiGet<CaixaSummary>(`/api/admin/caixa?resumo=1${force ? '&fresco=1' : ''}`)
    .then((next) => publish(next))
    .catch(() => {
      // Mantém o número anterior (número velho é melhor que chip sumindo).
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

/** Depois de responder, aprovar ou passar um item: a contagem nova já, sem esperar o TTL. */
export function refreshCaixaCount(): void {
  void ensureCaixaCount(true)
}

/** O total da Caixa, ou `null` enquanto não carregou (sem chip). */
export function useCaixaCount(): number | null {
  const current = useSyncExternalStore(
    subscribe,
    () => summary,
    () => null,
  )
  useEffect(() => {
    void ensureCaixaCount()
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') void ensureCaixaCount()
    }, TTL_MS)
    return () => clearInterval(timer)
  }, [])
  return current?.total ?? null
}
