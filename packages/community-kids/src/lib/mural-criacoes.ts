import { capaDoPedido } from '@sistemazero/core/mural/pedidos'
import { isStudioProjectId } from '@sistemazero/core/studio/project-format'
import { z } from 'zod'

/** Um jogo do Estúdio guardado na conta, como o "Mostrar uma criação" do Mural mostra. */
export interface CriacaoParaMostrar {
  projetoId: string
  titulo: string
  capa: string | null
  atualizadoEm: string
}

const pagina = z.object({
  items: z.array(
    z.union([
      z.object({
        itemId: z.string().min(1),
        name: z.string(),
        itemUpdatedAt: z.string(),
        deletedAt: z.string().nullable().optional(),
        thumb: z.string().nullable().optional(),
      }),
      z.object({ itemId: z.string(), deletedAt: z.string() }),
    ]),
  ),
})

/**
 * Os jogos do Estúdio da criança a partir do índice das criações guardadas na conta (o mesmo do
 * Início e do Criar): só os vivos, com o nome e a miniatura pequena. Resposta fora do contrato =
 * lista vazia (a tela diz que não achou jogos), nunca um jogo inventado.
 */
export function criacoesDoIndice(
  reply: { status: number; body: unknown } | null,
): CriacaoParaMostrar[] {
  const parsed = pagina.safeParse(reply?.status === 200 ? reply.body : null)
  if (!parsed.success) return []
  return parsed.data.items.flatMap((item) =>
    'name' in item && !item.deletedAt && isStudioProjectId(item.itemId)
      ? [
          {
            projetoId: item.itemId,
            titulo: item.name.trim() || 'Meu jogo',
            capa: capaDoPedido(item.thumb),
            atualizadoEm: item.itemUpdatedAt,
          },
        ]
      : [],
  )
}
