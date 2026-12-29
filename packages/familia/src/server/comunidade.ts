import 'server-only'
import { CREATOR_CLUB_SLUGS } from '@sistemazero/core/creations'
import {
  type ConversaFiltro,
  type ConversaLeitura,
  type ConversasLeitura,
  canalInicial,
  consultaDoFiltro,
} from '@/lib/comunidade'
import { MURAL_ADULTOS_NA_FAMILIA, type MuralPedido } from '@/lib/family-showcase'
import type { FrameChild } from '@/lib/frame-child'
import { FALHOU, type HubRead, lido, type Read } from '@/lib/home-data'
import type {
  HubChannelView,
  HubCommentView,
  HubPage,
  HubSpaceView,
  HubThreadPage,
  HubThreadView,
} from '@/lib/types'
import { readFrameChildren } from '@/server/family-children'
import { homeRequest } from '@/server/home'
import { readPendingDecisions } from '@/server/pending-decisions'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell'
import { readShowcasePage } from '@/server/showcase'

/**
 * A Comunidade lida no servidor (Mesa da família, lote 5, 16/12/2026): o primeiro quadro chega
 * pronto, sem "Lendo…". Cada leitura chama a rota BFF de sempre AQUI MESMO (os handlers do
 * member-shell, com os cabeçalhos do documento, como o `lerRota` das decisões): a redação dos
 * autores, o apelido público e o vínculo da sessão são os mesmos do navegador. O que escreve
 * (publicar, responder, reagir, apagar) e o "Carregar mais" continuam no navegador.
 */

type Rota<P> = (request: Request, ctx: { params: Promise<P> }) => Promise<Response> | Response

type Resposta<T> = { status: number; body: T | null } | null

async function chamar<P, T>(
  base: Request,
  handler: Rota<P>,
  caminho: string,
  params: P,
): Promise<Resposta<T>> {
  try {
    const response = await handler(
      new Request(new URL(caminho, base.url), { headers: base.headers }),
      { params: Promise.resolve(params) },
    )
    const body = (await response.json().catch(() => null)) as T | null
    return { status: response.status, body }
  } catch {
    return null
  }
}

const negado = (r: Resposta<unknown>) => {
  if (r?.status !== 403) return false
  const body = r.body as { error?: { code?: unknown } } | null
  return body?.error?.code === 'ACCESS_DENIED'
}

const pagina = <T>(r: Resposta<HubPage<T>>): Read<HubPage<T>> =>
  r?.status === 200 && r.body && Array.isArray(r.body.items) ? lido(r.body) : FALHOU

async function lerEspaco(base: Request) {
  const slug = CREATOR_CLUB_SLUGS.adult
  return chamar<{ slug: string }, HubSpaceView>(
    base,
    shell.routes.hubSpace.GET,
    `/api/hub/spaces/${slug}`,
    { slug },
  )
}

async function lerCanais(base: Request) {
  const slug = CREATOR_CLUB_SLUGS.adult
  return chamar<{ slug: string }, { items: HubChannelView[] }>(
    base,
    shell.routes.hubChannels.GET,
    `/api/hub/spaces/${slug}/channels`,
    { slug },
  )
}

/** A lista de conversas: o espaço e os canais em paralelo, depois a primeira página do canal. */
export async function readConversas({
  canal,
  filtro,
}: {
  canal: string | null
  filtro: ConversaFiltro
}): Promise<ConversasLeitura> {
  const base = await homeRequest(await getSession())
  const [espaco, canais] = await Promise.all([lerEspaco(base), lerCanais(base)])
  if (espaco?.status === 200 && espaco.body?.locked) return { estado: 'fechado' }
  if (negado(espaco) || negado(canais)) return { estado: 'fechado' }
  if (espaco?.status !== 200 || typeof espaco.body?.canInteract !== 'boolean')
    return { estado: 'falhou' }
  if (canais?.status !== 200 || !Array.isArray(canais.body?.items)) return { estado: 'falhou' }
  const lista = canais.body.items
  const aberto = canalInicial(lista, canal)
  const conversas = aberto
    ? pagina(
        await chamar<{ id: string }, HubThreadPage>(
          base,
          shell.routes.hubChannelThreads.GET,
          `/api/hub/channels/${encodeURIComponent(aberto.id)}/threads?${new URLSearchParams(consultaDoFiltro(filtro))}`,
          { id: aberto.id },
        ),
      )
    : null
  return {
    estado: 'ok',
    podeInteragir: espaco.body.canInteract,
    canais: lista,
    canal: aberto,
    filtro,
    conversas: conversas as Read<HubThreadPage> | null,
  }
}

/**
 * Uma conversa: o tópico, a primeira página das respostas (com as apagadas que ainda têm resposta),
 * o espaço e os canais, tudo em paralelo. O tópico que não existe (ou de fora da Comunidade) é o
 * 404 da casa; o espaço fechado é a tela de fechado.
 */
export async function readConversa(id: string): Promise<ConversaLeitura> {
  const base = await homeRequest(await getSession())
  const [topico, respostas, espaco, canais] = await Promise.all([
    chamar<{ id: string }, HubThreadView>(
      base,
      shell.routes.hubThread.GET,
      `/api/hub/threads/${encodeURIComponent(id)}`,
      { id },
    ),
    chamar<{ id: string }, HubPage<HubCommentView>>(
      base,
      shell.routes.hubThreadComments.GET,
      `/api/hub/threads/${encodeURIComponent(id)}/comments?apagadas=1`,
      { id },
    ),
    lerEspaco(base),
    lerCanais(base),
  ])
  if (espaco?.status === 200 && espaco.body?.locked) return { estado: 'fechado' }
  if (topico?.status === 404 || topico?.status === 400) return { estado: 'nao-existe' }
  if (negado(espaco) || negado(topico) || negado(canais)) return { estado: 'fechado' }
  if (espaco?.status !== 200 || typeof espaco.body?.canInteract !== 'boolean')
    return { estado: 'falhou' }
  if (topico?.status !== 200 || !topico.body?.id) return { estado: 'falhou' }
  const conversa = topico.body
  const lista =
    canais?.status === 200 && Array.isArray(canais.body?.items) ? canais.body.items : null
  const canal = lista?.find((item) => item.id === conversa.channelId) ?? null
  // Só as conversas do fórum dos adultos moram aqui: as do Mural e de outros espaços, não.
  if (lista && !canal) return { estado: 'nao-existe' }
  if (conversa.isShowcase) return { estado: 'nao-existe' }
  return {
    estado: 'ok',
    conversa,
    canal: canal ? { slug: canal.slug, name: canal.name } : null,
    respostas: pagina(respostas),
    podeInteragir: espaco.body.canInteract,
  }
}

/**
 * O que a aba "Da minha família" do Mural lê além dos jogos (Mesa da família, lote 5): as crianças
 * da moldura (a cor da faixa nos chips e nos selos), os pedidos do Mural esperando a decisão do
 * responsável e os quatro jogos mais novos dos adultos da comunidade. Tudo em paralelo; cada parte
 * falha sozinha.
 */
export async function readMuralDaFamilia(viewerId: string | null): Promise<{
  criancas: FrameChild[]
  pedidos: Read<MuralPedido[]>
  adultos: HubRead<HubThreadView[]>
}> {
  const session = await getSession()
  const [frame, pendentes, adultos] = await Promise.all([
    readFrameChildren(session).catch(() => null),
    homeRequest(session)
      .then((request) => readPendingDecisions(request))
      .catch(() => null),
    readShowcasePage(viewerId),
  ])
  return {
    criancas: frame?.criancas ?? [],
    pedidos: pendentes
      ? lido(
          pendentes.items.flatMap((item) =>
            item.kind === 'mural'
              ? [
                  {
                    profileId: item.profileId,
                    name: item.name,
                    pedidoId: item.pedidoId,
                    titulo: item.titulo,
                  },
                ]
              : [],
          ),
        )
      : FALHOU,
    adultos:
      adultos === 'fechado'
        ? { state: 'fechado' }
        : adultos
          ? lido(adultos.items.slice(0, MURAL_ADULTOS_NA_FAMILIA))
          : FALHOU,
  }
}
