'use client'

import type {
  GuardianConversationSummary,
  HelpRequestView,
} from '@sistemazero/core/support-routing'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import { codificarPedido, type PedidoDeRecados, type RespostaDosRecados } from '@/lib/recados'

/**
 * O que os Recados escrevem e releem no navegador (Mesa da família, lote 6). Cancelar usa as
 * rotas de sempre: o pedido guardado pela versão (`expectedVersion`), o já entregue pelo estado
 * que o responsável viu (`expected`). Mudou desde a leitura: 409, e a tela relê aquela criança.
 */
export type ResultadoDoCancelamento<T> =
  | { state: 'ok'; value: T }
  | { state: 'mudou' }
  | { state: 'falhou' }

const status = (error: unknown) => (error as Partial<ApiError> | null)?.status

export async function cancelarGuardado(
  childId: string,
  pedido: Pick<HelpRequestView, 'id' | 'version'>,
): Promise<ResultadoDoCancelamento<HelpRequestView>> {
  try {
    const value = await apiSend<HelpRequestView>(
      `/api/familia/children/${encodeURIComponent(childId)}/pedidos-de-ajuda/${encodeURIComponent(pedido.id)}/cancelar`,
      'POST',
      { expectedVersion: pedido.version },
    )
    return { state: 'ok', value }
  } catch (error) {
    return status(error) === 409 ? { state: 'mudou' } : { state: 'falhou' }
  }
}

export async function cancelarEntregue(
  childId: string,
  conversa: Pick<GuardianConversationSummary, 'id' | 'workflowStatus' | 'lastMessageSequence'>,
): Promise<ResultadoDoCancelamento<GuardianConversationSummary>> {
  if (typeof conversa.lastMessageSequence !== 'number') return { state: 'falhou' }
  try {
    const value = await apiSend<GuardianConversationSummary>(
      `/api/familia/children/${encodeURIComponent(childId)}/recados/${encodeURIComponent(conversa.id)}/cancelar`,
      'POST',
      {
        expected: {
          lastMessageSequence: conversa.lastMessageSequence,
          workflowStatus: conversa.workflowStatus,
        },
      },
    )
    return { state: 'ok', value }
  } catch (error) {
    return status(error) === 409 ? { state: 'mudou' } : { state: 'falhou' }
  }
}

/** Lê as fontes do pedido pela rota de "Carregar mais"; `null` quando a rota não respondeu. */
export async function lerMaisRecados(pedido: PedidoDeRecados): Promise<RespostaDosRecados | null> {
  try {
    return await apiGet<RespostaDosRecados>(
      `/api/familia/recados?cursor=${encodeURIComponent(codificarPedido(pedido))}`,
    )
  } catch {
    return null
  }
}

export const AVISO_DO_CANCELAMENTO = {
  ok: 'Pedido cancelado.',
  mudou: 'O pedido mudou enquanto você olhava. Atualizamos a lista.',
  falhou: 'Não deu para cancelar agora. Tente de novo.',
} as const
