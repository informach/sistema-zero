import { AsyncLocalStorage } from 'node:async_hooks'
import { randomUUID } from 'node:crypto'

/**
 * MP-63: o `x-request-id` da borda dentro do serviço. A borda põe em todo pedido o mesmo id que
 * devolve no `X-Request-Id` e grava no registro dela (`requestId`); aqui ele acompanha o pedido
 * inteiro (inclusive o repasse ao nó dono e os avisos entre os nós) e entra:
 * - em todo registro do serviço feito durante o pedido, no campo `requestId`;
 * - no `correlation_id` dos eventos que o pedido grava (`room_events`, decisões da equipe,
 *   denúncias), quando o id tem a forma de UUID (a coluna é `uuid`).
 *
 * O valor vem de fora (a borda aceita o id do cliente quando ele tem a forma abaixo), então só a
 * forma é aceita: a mesma régua da borda (1 a 128 caracteres, só letras, números, `_`, `.` e `-`).
 * Fora dela, o pedido segue sem id (e o evento ganha um `correlation_id` novo, como antes).
 */
export const REQUEST_ID_HEADER = 'x-request-id'
const REQUEST_ID = /^[A-Za-z0-9_.-]{1,128}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

interface RequestContext {
  readonly requestId: string
  /**
   * `false` depois que o pedido respondeu. O que o pedido deixou rodando (o relógio de uma sala
   * aberta por ele, um aviso que segue sozinho) herda o contexto, mas não fala mais em nome dele.
   */
  open: boolean
}

const storage = new AsyncLocalStorage<RequestContext>()

/** O id aceito, ou `null` quando ausente ou fora da forma (nunca o valor cru de fora). */
export function acceptRequestId(raw: string | null | undefined): string | null {
  const value = raw?.trim() ?? ''
  return REQUEST_ID.test(value) ? value : null
}

/** Roda o pedido com o id dele (ou sem nenhum, se `null`); o id vale até o pedido responder. */
export async function withRequestId<T>(
  requestId: string | null,
  work: () => Promise<T>,
): Promise<T> {
  if (requestId === null) return work()
  const context: RequestContext = { requestId, open: true }
  try {
    return await storage.run(context, work)
  } finally {
    context.open = false
  }
}

/** O id do pedido em andamento, se houver. */
export function currentRequestId(): string | null {
  const context = storage.getStore()
  return context?.open ? context.requestId : null
}

/**
 * O `correlation_id` de um evento gravado agora: o id da borda quando ele é um UUID (o que a
 * borda gera; minúsculo, como os ids do banco), senão um novo.
 */
export function correlationId(): string {
  const requestId = currentRequestId()
  return requestId && UUID.test(requestId) ? requestId.toLowerCase() : randomUUID()
}

/** Os cabeçalhos para repassar o id do pedido a outro nó do serviço. */
export function requestIdHeaders(): Record<string, string> {
  const requestId = currentRequestId()
  return requestId ? { [REQUEST_ID_HEADER]: requestId } : {}
}

/**
 * Envolve o `log` do serviço: o registro feito durante um pedido leva o id dele no campo
 * `requestId` (o mesmo do registro da borda e do `X-Request-Id` da resposta). Fica por baixo da
 * redação (`redactingLog`), como os outros campos.
 */
export function withRequestIdField(
  log: (event: string, details?: Record<string, unknown>) => void,
): (event: string, details?: Record<string, unknown>) => void {
  return (event, details) => {
    const requestId = currentRequestId()
    log(
      event,
      requestId && !(details && 'requestId' in details) ? { ...details, requestId } : details,
    )
  }
}
