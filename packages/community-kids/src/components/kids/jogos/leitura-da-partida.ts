import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'

export async function lerPartida(id: string, signal: AbortSignal) {
  const { createActivityPlayerApi } = await import(
    '@sistemazero/member-shell/components/activity-library/activity-player-api'
  )
  signal.throwIfAborted()
  return createActivityPlayerApi('/api/bibliotecas').get(id, signal)
}

export type RetomarPartida = (
  id: string,
  signal: AbortSignal,
) => Promise<ActivityPlayerView> | undefined

/** A ficha e o player leem a mesma partida. Só o clique em Continuar pode
 * transferir o pedido ainda em curso. Nunca guardar progresso para outra visita. */
export function lerRodadas(id: string, ler = lerPartida) {
  const pedido = new AbortController()
  let entregue = false
  let pendente = true
  const leitura = ler(id, pedido.signal).finally(() => {
    pendente = false
  })
  const retomar: RetomarPartida = (tentativa, sinal) => {
    if (tentativa !== id || entregue || !pendente || pedido.signal.aborted || sinal.aborted) return
    entregue = true
    sinal.addEventListener('abort', () => pedido.abort(), { once: true })
    return leitura
  }
  return {
    leitura,
    retomar,
    sair() {
      if (!entregue) pedido.abort()
    },
  }
}
