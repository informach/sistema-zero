import 'server-only'
import { createMuralPedidosRoutes } from '@sistemazero/member-shell/routes/mural-pedidos'
import { type CriacaoParaMostrar, criacoesDoIndice } from '@/lib/mural-criacoes'
import { listOwnCreationIndex } from './own-creation-index'
import { shell } from './shell-context'

/** Quantos jogos do Estúdio o "Mostrar uma criação" lista (os mais recentes). */
const LISTA = 60
/** Até onde o BFF procura o jogo do pedido na conta da criança. */
const PROCURA = 200

/** Os jogos do Estúdio da criança da sessão, do índice das criações guardadas na conta. */
export async function criacoesParaMostrar(): Promise<CriacaoParaMostrar[]> {
  try {
    return criacoesDoIndice(await listOwnCreationIndex('studio', LISTA))
  } catch {
    return []
  }
}

/**
 * Os pedidos do Mural do Explorador (11/12/2026): o BFF lê o nome e a miniatura do jogo na conta da
 * criança (`listOwnCreationIndex`), nunca no que a tela mandou.
 */
export const muralPedidos = createMuralPedidosRoutes({
  session: shell.session,
  gateway: shell.gateway,
  criacaoDoEstudio: async (projetoId) => {
    const criacao = criacoesDoIndice(await listOwnCreationIndex('studio', PROCURA)).find(
      (item) => item.projetoId === projetoId,
    )
    return criacao ? { titulo: criacao.titulo, capa: criacao.capa } : null
  },
})
