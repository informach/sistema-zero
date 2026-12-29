import type { AgeBand } from '@sistemazero/core/age-bands'
import type { PedidoMural } from '@sistemazero/core/mural/pedidos'
import type { ConvivioDoMural } from '../../src/components/kids/convivio/tipos'
import type { HubChannelView, HubCommentView, HubThreadView } from '../../src/lib/types'

/** O hub de mentira do Mural e do Clube, para os testes e a prova no navegador. */

export const EU = '00000000-0000-4000-8000-0000000000aa'
export const CAPA = 'data:image/png;base64,iVBORw0KGgo='

export const publicacao = (id: string, extra: Partial<HubThreadView> = {}): HubThreadView =>
  ({
    id,
    version: 1,
    channelId: 'parede',
    authorId: 'outra',
    authorDisplayName: 'Bia',
    authorAvatarUrl: null,
    authorPublic: false,
    title: 'O peixe que pula',
    slug: id,
    body: 'Um jogo para você jogar.',
    isPinned: false,
    isLocked: false,
    status: 'visible',
    pending: false,
    commentCount: 0,
    isShowcase: true,
    coverImageUrl: null,
    playId: '10000000-0000-4000-8000-000000000001',
    playsCount: 3,
    challengeKey: null,
    reactions: [{ emoji: '❤️', count: 9, reactedByMe: false }],
    attachments: [],
    lastActivityAt: '2026-12-24T12:00:00Z',
    createdAt: '2026-12-24T12:00:00Z',
    editedAt: null,
    ...extra,
  }) as HubThreadView

export const resposta = (id: string, extra: Partial<HubCommentView> = {}): HubCommentView =>
  ({
    id,
    threadId: 'conversa',
    authorId: 'outra',
    authorDisplayName: 'Bia',
    authorAvatarUrl: null,
    body: 'Que legal!',
    pending: false,
    isOwn: false,
    status: 'visible',
    reactions: [],
    attachments: [],
    createdAt: '2026-12-24T12:00:00Z',
    editedAt: null,
    ...extra,
  }) as HubCommentView

export const canal = (id: string, extra: Partial<HubChannelView> = {}): HubChannelView =>
  ({
    id,
    spaceId: 'espaco',
    slug: id,
    name: id,
    topic: null,
    postingPolicy: 'members',
    requiresApproval: true,
    hasUnread: false,
    ...extra,
  }) as HubChannelView

export const pedido = (
  estado: PedidoMural['estado'],
  extra: Partial<PedidoMural> = {},
): PedidoMural => ({
  id: `00000000-0000-4000-8000-00000000000${['pendente', 'aprovado', 'recusado', 'publicado'].indexOf(estado)}`,
  projetoId: `jogo-${estado}`,
  titulo: `Jogo ${estado}`,
  capa: null,
  estado,
  recado: null,
  criadoEm: '2026-12-11T15:00:00.000Z',
  decididoEm: estado === 'pendente' ? null : '2026-12-11T16:00:00.000Z',
  ...extra,
})

export const convivio = (extra: Partial<ConvivioDoMural> = {}): ConvivioDoMural => ({
  criacoes: [
    { projetoId: 'gato-na-praia', titulo: 'Gato na praia', capa: CAPA, atualizadoEm: '2026-12-11' },
  ],
  pedidos: [],
  comAEquipe: [],
  fonte: 'legacy' as ConvivioDoMural['fonte'],
  voz: false,
  autor: 'Lia',
  clube: true,
  abrir: {},
  ...extra,
})

export interface Chamada {
  metodo: string
  caminho: string
  corpo: unknown
}

export interface HubDeMentira {
  canais: HubChannelView[]
  publicacoes: HubThreadView[]
  respostas?: HubCommentView[]
  meus?: unknown[]
  avisos?: unknown
  /** A faixa de quem lê. Sem ela, Explorador. */
  faixa?: AgeBand
  /** A primeira resposta que servir vence o hub de mentira. */
  antes?: (chamada: Chamada) => Response | null
}

/** Um `fetch` que responde como o hub e guarda cada escrita. */
export function hubDeMentira(hub: HubDeMentira) {
  const chamadas: Chamada[] = []
  const { faixa = 'explorador' } = hub
  const responder = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(String(input instanceof Request ? input.url : input), 'http://localhost')
    const chamada: Chamada = {
      metodo: init?.method ?? 'GET',
      caminho: `${url.pathname}${url.search}`,
      corpo: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
    }
    chamadas.push(chamada)
    const pronta = hub.antes?.(chamada)
    if (pronta) return pronta
    const pagina = (items: unknown[]) =>
      Response.json({ items, audienceBand: faixa, nextCursor: null, hasMore: false })
    const { pathname } = url
    if (chamada.metodo !== 'GET') return Response.json({ ok: true, pending: true })
    if (/^\/api\/hub\/spaces\/[^/]+$/.test(pathname))
      return Response.json({
        id: 'espaco',
        slug: pathname.split('/').pop(),
        name: 'Espaço',
        description: null,
        iconUrl: null,
        audience: 'kids',
        audienceBand: faixa,
        locked: false,
        canInteract: true,
      })
    if (pathname.endsWith('/channels')) return Response.json({ items: hub.canais })
    const doCanal = /^\/api\/hub\/channels\/([^/]+)\/threads$/.exec(pathname)?.[1]
    if (doCanal) {
      const tema = url.searchParams.get('challenge')
      return pagina(
        hub.publicacoes.filter(
          (item) => item.channelId === doCanal && (!tema || item.challengeKey === tema),
        ),
      )
    }
    if (pathname.endsWith('/comments')) return pagina(hub.respostas ?? [])
    const uma = /^\/api\/hub\/threads\/([^/]+)$/.exec(pathname)?.[1]
    if (uma) return Response.json(hub.publicacoes.find((item) => item.id === uma))
    if (pathname === '/api/hub/my-threads') return Response.json({ items: hub.meus ?? [] })
    if (pathname === '/api/hub/my-moderation')
      return Response.json(
        hub.avisos ?? { unseen: 0, reportsState: 'protected_hold', reports: [], removed: [] },
      )
    return Response.json({})
  }
  return { chamadas, responder }
}
