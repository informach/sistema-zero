import type { ApiError } from './api'

/**
 * Revisão do C2b: o BFF do tablet enviou o confirmar da entrega do desenho e a resposta não veio
 * (prazo, borda que desistiu ou Members indisponível). O recibo pode existir.
 */
export const PINTA_DELIVERY_UNCERTAIN = 'PINTA_DELIVERY_UNCERTAIN'
const MAX_ATTEMPTS = 3

function isUncertain(error: unknown): error is ApiError {
  return (
    Boolean(error) &&
    typeof error === 'object' &&
    (error as Partial<ApiError>).code === PINTA_DELIVERY_UNCERTAIN
  )
}

/**
 * Envia a entrega do desenho da aula. Quando o servidor diz que o resultado ficou incerto, repete
 * o MESMO pedido (o chamador manda o mesmo `requestId`): o Members devolve o recibo guardado, sem
 * outra entrega, ou faz a entrega que não chegou a acontecer. Qualquer outra resposta segue como
 * veio (o envio da família nunca recebe esse código).
 */
export async function sendPintaDelivery<T>(
  send: () => Promise<T>,
  options: { attempts?: number; wait?: (ms: number) => Promise<void> } = {},
): Promise<T> {
  const attempts = options.attempts ?? MAX_ATTEMPTS
  const wait =
    options.wait ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)))
  for (let attempt = 1; ; attempt++) {
    try {
      return await send()
    } catch (error) {
      if (attempt >= attempts || !isUncertain(error)) throw error
      await wait(Math.min(5000, Math.max(500, error.retryAfterMs ?? 1000)))
    }
  }
}
