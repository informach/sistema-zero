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
export function lerMapa(
  libraryId: string,
  signal: AbortSignal,
  documento?: MapaInicial['dados'],
  comAvaliacoes = false,
) {
  const buscar = () => buscarMapa(libraryId, signal, comAvaliacoes)
  // Uma só promessa nativa também quando o React Flight entregou uma leitura
  // transitória. Consultar o indicador não deve disparar uma segunda recuperação.
  const leitura = documento
    ? Promise.resolve(documento).then((r) => {
        signal.throwIfAborted()
        if (r && 'retryCatalog' in r) return buscar()
        if (r && 'status' in r) return falhaDoMapa(new Response(null, { status: r.status }))
        if (!r) return falhaDoMapa(new Response(null, { status: 503 }))
        return {
          data: Response.json(r.page),
          history: Response.json(r.progress),
          hasAssessments: r.hasAssessments,
        }
      })
    : buscar()
  return {
    data: leitura.then((r) => r.data),
    history: leitura.then((r) => r.history),
    simulados: () => leitura.then((r) => r.hasAssessments),
  }
}

function falhaDoMapa(resposta: Response) {
  return { data: resposta, history: resposta.clone(), hasAssessments: false }
}

async function buscarMapa(libraryId: string, signal: AbortSignal, comAvaliacoes: boolean) {
  const query = libraryItemsPageQuery(null)
  const url = `/api/bibliotecas/acervo/${libraryId}?${query}&withProgress=true`
  const opcoes = { cache: 'no-store', signal } as const
  let resposta = await sessionFetch(comAvaliacoes ? `${url}&withAssessmentHint=true` : url, opcoes)
  // Uma aba nova pode encontrar o BFF anterior durante a troca do deploy.
  if (comAvaliacoes && resposta.status === 400 && !resposta.headers.has('retry-after')) {
    signal.throwIfAborted()
    resposta = await sessionFetch(url, opcoes)
  }
  if (!resposta.ok) return falhaDoMapa(resposta)
  const { page, progress, hasAssessments } = await resposta.json()
  if (!page || !Array.isArray(progress)) throw new Error('Mapa incompleto.')
  return {
    data: Response.json(page),
    history: Response.json(progress),
    hasAssessments: typeof hasAssessments === 'boolean' ? hasAssessments : undefined,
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
