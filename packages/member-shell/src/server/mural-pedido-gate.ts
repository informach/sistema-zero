import { KidsPlatformContextSchema } from '@sistemazero/core/kids-platform'
import { LiberacaoDoMuralSchema } from '@sistemazero/core/mural/pedidos'
import type { CallOpts, GatewayResponse } from './gateway'

/**
 * A publicação no Mural dos Criadores pelo pedido ao adulto (Mural do Explorador, proposta visual de
 * 11/12/2026). Só a faixa Explorador (7 e 8 anos) passa pelo pedido; as outras faixas publicam como
 * sempre. A faixa é a mesma que a plataforma usa para desenhar as telas (`/members/kids/platform-
 * context`, que o Members resolve pela identidade da sessão, nunca pelo navegador).
 */
export interface MuralPedidoGate {
  /** A criança da sessão é do Explorador? Faixa desconhecida (sem idade ou leitura falhou) = não. */
  exigePedido(signal?: AbortSignal): Promise<boolean>
  /** O pedido aprovado (ainda sem publicar) do projeto; `null` quando não há. Falha = lança. */
  pedidoAprovado(projetoId: string, signal?: AbortSignal): Promise<string | null>
  /** A publicação entrou no Mural: o pedido vira publicado (melhor esforço). */
  publicado(pedidoId: string, playId: string): Promise<void>
}

export class MuralPedidoIndisponivelError extends Error {
  constructor() {
    super('Não foi possível conferir o pedido do Mural.')
  }
}

export function createMuralPedidoGate(
  gatewayFetch: (path: string, opts: CallOpts) => Promise<GatewayResponse>,
): MuralPedidoGate {
  return {
    async exigePedido(signal) {
      try {
        const result = await gatewayFetch('/members/kids/platform-context', {
          method: 'GET',
          signal,
          timeoutMs: 3_000,
        })
        const parsed = KidsPlatformContextSchema.safeParse(
          result.status === 200 ? result.body : null,
        )
        return parsed.success && parsed.data.presentationBand === 'explorador'
      } catch {
        // A faixa que não se lê é desconhecida, como na plataforma: a publicação segue como sempre.
        return false
      }
    },
    async pedidoAprovado(projetoId, signal) {
      const result = await gatewayFetch('/members/mural/pedidos/liberacao', {
        method: 'GET',
        query: { projetoId },
        signal,
      })
      const parsed = LiberacaoDoMuralSchema.safeParse(result.status === 200 ? result.body : null)
      if (!parsed.success) throw new MuralPedidoIndisponivelError()
      return parsed.data.liberado ? parsed.data.pedidoId : null
    },
    async publicado(pedidoId, playId) {
      await gatewayFetch(`/members/mural/pedidos/${encodeURIComponent(pedidoId)}/publicado`, {
        method: 'POST',
        body: { playId },
      }).catch(() => undefined)
    },
  }
}
