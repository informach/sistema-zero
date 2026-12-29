import type { ActivityCatalogueCursor } from '@sistemazero/core/activity-attempts/catalogue-page'
import { libraryItemsPageQuery } from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import type { MapaInicial } from './documento-inicial'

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

/** As tentativas desta biblioteca: a conclusão continua contando depois do "Recomeçar". */
const tentativas = (libraryId: string) =>
  `/api/bibliotecas/tentativas?${new URLSearchParams({ libraryId })}`

/** A mesma leitura para a ilha do computador. O `#` não vai ao servidor: só separa quem já leu. */
const daIlha = (libraryId: string) => `${tentativas(libraryId)}#ilha`

export const oQueJaFez = { tentativas, daIlha }

/** O início só será autorizado e auditado quando a criança pedir uma partida. */
export function lerMapa(libraryId: string, signal: AbortSignal, documento?: MapaInicial['dados']) {
  if (!documento) return buscarMapa(libraryId, signal)
  // O then do React Flight não encadeia. A promessa nativa compartilha uma
  // eventual recuperação entre o mapa e o progresso, mesmo se ambos montarem juntos.
  const indisponivel = () => new Response(null, { status: 503 })
  const leitura = Promise.resolve(documento).then((r) => {
    signal.throwIfAborted()
    if (r && 'retryCatalog' in r) return buscarMapa(libraryId, signal)
    return {
      data: r ? Response.json(r.page) : indisponivel(),
      history: r ? Response.json(r.progress) : indisponivel(),
    }
  })
  return {
    data: leitura.then((r) => r.data),
    history: leitura.then((r) => r.history),
  }
}

function buscarMapa(libraryId: string, signal: AbortSignal) {
  const query = libraryItemsPageQuery(null)
  const combinado = sessionFetch(
    `/api/bibliotecas/acervo/${libraryId}?${query}&withProgress=true`,
    {
      cache: 'no-store',
      signal,
    },
  ).then(async (resposta) => {
    if (!resposta.ok) return { data: resposta, history: resposta.clone() }
    // Os dois consumidores ainda validam seus próprios esquemas. Não guardar entre navegações.
    const { page, progress } = await resposta.json()
    if (!page || !Array.isArray(progress)) throw new Error('Mapa incompleto.')
    return { data: Response.json(page), history: Response.json(progress) }
  })
  return {
    data: combinado.then((r) => r.data),
    history: combinado.then((r) => r.history),
  }
}

const pedidos = new Map<string, Promise<Response>>()

/**
 * O que a criança já fez sai junto com o acervo, e não depois dele: o mapa precisa dos dois. Quem
 * chama desfaz ao sair da página, para uma volta nunca ler o que foi pedido antes.
 */
export function adiantar(libraryId: string, historico?: Promise<Response>): () => void {
  const saida = new AbortController()
  const endereco = tentativas(libraryId)
  const pedido = historico ?? sessionFetch(endereco, { cache: 'no-store', signal: saida.signal })
  // O mapa lê a resposta, e a ilha do computador lê a cópia dela.
  const leituras = [
    [endereco, pedido],
    [daIlha(libraryId), pedido.then((resposta) => resposta.clone())],
  ] as const
  for (const [chave, leitura] of leituras) {
    void leitura.catch(() => undefined)
    pedidos.set(chave, leitura)
  }
  return () => {
    for (const [chave, leitura] of leituras)
      if (pedidos.get(chave) === leitura) pedidos.delete(chave)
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
