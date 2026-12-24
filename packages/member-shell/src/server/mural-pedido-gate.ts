import { ageInFullYears } from '@sistemazero/core/age-bands'
import type { RevisaoMural } from '@sistemazero/core/mural/pedidos'
import {
  LiberacaoDoMuralSchema,
  muralExigePedido,
  PEDIDO_MURAL_TITULO_MAX,
  PedidoMuralCriadoSchema,
} from '@sistemazero/core/mural/pedidos'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { z } from 'zod'
import type { CallOpts, GatewayResponse } from './gateway'

const perfilDaSessao = z.object({
  profile: z.object({ id: z.string().uuid(), birthDate: z.string().nullable() }),
})

export interface MuralPedidoGate {
  idade?(profileId: string, signal: AbortSignal): Promise<number | null>
  exigePedido(profileId: string, signal?: AbortSignal): Promise<boolean>
  /** O pedido aprovado (ainda sem publicar) do projeto; `null` quando não há. Falha = lança. */
  pedir(
    projetoId: string,
    titulo: string,
    signal: AbortSignal,
    revisao?: RevisaoMural,
    aviso?: string,
    capa?: string | null,
  ): Promise<void> | Promise<import('@sistemazero/core/mural/pedidos').PedidoMural>
  pedidoAprovado(projetoId: string, signal?: AbortSignal, versao?: string): Promise<string | null>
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
  async function nascimento(profileId: string, signal?: AbortSignal) {
    // A mesma sessão que vai publicar. Nunca use a faixa visual ou a data do formulário.
    const result = await gatewayFetch('/auth/me', { method: 'GET', signal, timeoutMs: 3000 })
    const parsed = perfilDaSessao.safeParse(result.status === 200 ? result.body : null)
    if (!parsed.success || parsed.data.profile.id !== profileId)
      throw new MuralPedidoIndisponivelError()
    return parsed.data.profile.birthDate
  }
  return {
    async idade(profileId, signal) {
      return ageInFullYears((await nascimento(profileId, signal)) ?? '', saoPauloDayKey())
    },
    async exigePedido(profileId, signal) {
      return muralExigePedido(await nascimento(profileId, signal), saoPauloDayKey())
    },
    async pedir(projetoId, titulo, signal, revisao, aviso, capa) {
      const result = await gatewayFetch('/members/mural/pedidos', {
        method: 'POST',
        body: {
          projetoId,
          titulo: titulo.trim().slice(0, PEDIDO_MURAL_TITULO_MAX),
          combinados: true,
          descricao: null,
          capa: capa ?? null,
          ...(revisao ? { revisao, aviso } : {}),
        },
        signal,
      })
      const parsed = PedidoMuralCriadoSchema.safeParse(result.status === 200 ? result.body : null)
      if (
        !parsed.success ||
        parsed.data.pedido.projetoId !== projetoId ||
        (aviso && parsed.data.pedido.playId !== aviso)
      )
        throw new MuralPedidoIndisponivelError()
      return parsed.data.pedido
    },
    async pedidoAprovado(projetoId, signal, versao) {
      const result = await gatewayFetch('/members/mural/pedidos/liberacao', {
        method: 'GET',
        query: { projetoId },
        signal,
      })
      const parsed = LiberacaoDoMuralSchema.safeParse(result.status === 200 ? result.body : null)
      if (!parsed.success) throw new MuralPedidoIndisponivelError()
      return parsed.data.liberado && parsed.data.versao === versao ? parsed.data.pedidoId : null
    },
    async publicado(pedidoId, playId) {
      await gatewayFetch(`/members/mural/pedidos/${encodeURIComponent(pedidoId)}/publicado`, {
        method: 'POST',
        body: { playId },
      }).catch(() => undefined)
    },
  }
}
