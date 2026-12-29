import 'server-only'
import { setTimeout as delay } from 'node:timers/promises'
import type { ActivityGateway } from './activity-player'

// Só as leituras do mapa. Se o Members não conseguiu confirmar uma decisão a
// tempo, repetir do zero dentro dos mesmos 8 s. Não repetir recusas nem gravações.
export const MAP_READ_MS = 5500
export async function readMap(
  gateway: ActivityGateway,
  signal: AbortSignal,
  path: string,
  query?: Record<string, string>,
) {
  const deadline = performance.now() + 8000
  const read = (timeoutMs: number) =>
    gateway(path, { method: 'GET', signal, timeoutMs, ...(query ? { query } : {}) })
  signal.throwIfAborted()
  const result = await read(MAP_READ_MS)
  if (result.status !== 503 || result.retryAfter || deadline - performance.now() < 1200)
    return result
  await delay(150, undefined, { signal })
  signal.throwIfAborted()
  const remaining = Math.floor(deadline - performance.now())
  return remaining >= 1000 ? read(Math.min(MAP_READ_MS, remaining)) : result
}
