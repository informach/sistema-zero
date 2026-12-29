import type { z } from 'zod'
import type { FaiscaGameMomento, InteractiveBlock } from '../learning'
import type { sonoraConfig } from './sonora'

/** Conteúdo para o autor de uma rodada. A solução vai somente ao servidor. */
export type PedidoSonora = Omit<z.infer<typeof sonoraConfig>, 'mechanic' | 'card'> & {
  titulo: string
  pedido: string
  dica: string
  retorno: string
}

export function atividadeSonora(p: PedidoSonora): FaiscaGameMomento['interaction'] {
  return {
    version: 1,
    kind: 'faisca_game',
    prompt: p.pedido,
    hints: [p.dica],
    config: { mechanic: 'sonora', id: p.id, band: p.band, objetivo: p.objetivo, minimo: p.minimo },
    solution: { mechanic: 'sonora', explanation: p.retorno },
  }
}

/** Bloco Faça você. Para a biblioteca, use atividadeSonora no campo workspace.interaction. */
export function blocoSonora(primeiro: PedidoSonora, ...outros: PedidoSonora[]): InteractiveBlock {
  const pedidos = [primeiro, ...outros]
  if (pedidos.length > 4 || pedidos.some((p) => p.band !== primeiro.band))
    throw new Error('Use até quatro momentos da mesma faixa.')
  return {
    kind: 'interactive',
    title: 'Sonora',
    instructions: primeiro.pedido,
    hints: [],
    required: true,
    activity: {
      type: 'faisca-game',
      momentos: pedidos.map((p, i) => ({
        key: `som-${i + 1}`,
        title: p.titulo,
        rever: p.dica,
        interaction: atividadeSonora(p),
      })),
    },
  }
}
