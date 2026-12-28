import type { ActivityCatalogueCursor } from '@sistemazero/core/activity-attempts/catalogue-page'
import { libraryItemsPageQuery } from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'

export function lerAcervo(
  libraryId: string,
  cursor: ActivityCatalogueCursor | null,
  signal: AbortSignal,
) {
  return sessionFetch(`/api/bibliotecas/acervo/${libraryId}?${libraryItemsPageQuery(cursor)}`, {
    cache: 'no-store',
    signal,
  })
}

const acesso = (libraryId: string) => `/api/bibliotecas/acesso/${libraryId}`
/** As tentativas desta biblioteca: a conclusão continua contando depois do "Recomeçar". */
const tentativas = (libraryId: string) =>
  `/api/bibliotecas/tentativas?${new URLSearchParams({ libraryId })}`

/** Os dois endereços do que a criança já fez numa biblioteca. */
export const oQueJaFez = { acesso, tentativas }

/** A confirmação do mapa dispara as duas leituras independentes da biblioteca escolhida. */
export function lerMapa(libraryId: string, signal: AbortSignal) {
  return {
    data: lerAcervo(libraryId, null, signal),
    history: sessionFetch(tentativas(libraryId), { cache: 'no-store', signal }),
  }
}

const pedidos = new Map<string, Promise<Response>>()

/**
 * O que a criança já fez sai junto com o acervo, e não depois dele: o mapa precisa dos dois. Quem
 * chama desfaz ao sair da página, para uma volta nunca ler o que foi pedido antes.
 */
export function adiantar(
  libraryId: string,
  historico?: Promise<Response>,
  adiantarAcesso = true,
): () => void {
  const saida = new AbortController()
  const anteriores = tentativas(libraryId)
  // Só Computação e Matemática do Construtor em diante consomem a chave no mapa.
  // Se o acervo mudou desde a trilha, pedir() ainda faz a leitura sob demanda.
  const enderecos = adiantarAcesso ? [acesso(libraryId), anteriores] : [anteriores]
  const meus = enderecos.map((endereco) => {
    const pedido =
      endereco === anteriores && historico
        ? historico
        : sessionFetch(endereco, { cache: 'no-store', signal: saida.signal })
    // Quem lê trata a falha; se ninguém ler, ela não vira erro solto na página.
    pedido.catch(() => undefined)
    pedidos.set(endereco, pedido)
    return { endereco, pedido }
  })
  return () => {
    for (const { endereco, pedido } of meus)
      if (pedidos.get(endereco) === pedido) pedidos.delete(endereco)
    saida.abort()
  }
}

/** O `sessionFetch` que usa o que foi adiantado. Vale uma vez: a leitura seguinte pede de novo. */
export function pedir(
  endereco: string,
  init?: Parameters<typeof sessionFetch>[1],
): Promise<Response> {
  const adiantado = pedidos.get(endereco)
  pedidos.delete(endereco)
  return adiantado ?? sessionFetch(endereco, init)
}
