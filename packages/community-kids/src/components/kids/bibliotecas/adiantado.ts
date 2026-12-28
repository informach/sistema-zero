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

const acesso = (libraryId: string) => `/api/bibliotecas/acesso/${libraryId}`
/** As tentativas desta biblioteca: a conclusão continua contando depois do "Recomeçar". */
const tentativas = (libraryId: string) =>
  `/api/bibliotecas/tentativas?${new URLSearchParams({ libraryId })}`

/** Os dois endereços do que a criança já fez numa biblioteca. */
export const oQueJaFez = { acesso, tentativas }

/** Só os mapas que usam a chave de início pedem o acesso junto com as demais leituras. */
export function lerMapa(
  libraryId: string,
  signal: AbortSignal,
  comAcesso = false,
  documento?: MapaInicial['dados'],
) {
  if (!documento) return buscarMapa(libraryId, signal, comAcesso)
  // O then do React Flight não encadeia. A promessa nativa compartilha uma
  // eventual recuperação entre o mapa e o progresso, mesmo se ambos montarem juntos.
  const indisponivel = () => new Response(null, { status: 503 })
  const leitura = Promise.resolve(documento).then((r) => {
    signal.throwIfAborted()
    if (r?.retryCatalog) return buscarMapa(libraryId, signal, comAcesso && r.retryAccess)
    return {
      data: r ? Response.json(r.page) : indisponivel(),
      history: r ? Response.json(r.progress) : indisponivel(),
      access: comAcesso && r?.access ? Response.json(r.access) : undefined,
    }
  })
  return {
    data: leitura.then((r) => r.data),
    history: leitura.then((r) => r.history),
    access: comAcesso ? leitura.then((r) => r.access ?? indisponivel()) : undefined,
  }
}

function buscarMapa(libraryId: string, signal: AbortSignal, comAcesso: boolean) {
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
    access: comAcesso ? sessionFetch(acesso(libraryId), { cache: 'no-store', signal }) : undefined,
    history: combinado.then((r) => r.history),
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
  acessoInicial?: Promise<Response>,
): () => void {
  const saida = new AbortController()
  const anteriores = tentativas(libraryId)
  // Só Computação e Matemática do Construtor em diante consomem a chave no mapa.
  // Se o acervo mudou desde a trilha, pedir() ainda faz a leitura sob demanda.
  const enderecos = adiantarAcesso ? [acesso(libraryId), anteriores] : [anteriores]
  const meus = enderecos.map((endereco) => {
    const inicial = endereco === anteriores ? historico : acessoInicial
    const pedido = inicial ?? sessionFetch(endereco, { cache: 'no-store', signal: saida.signal })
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
