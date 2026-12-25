import { PecasDoKids } from '@sistemazero/ui/kids'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ClubeDesligado,
  ClubeFechado,
  MuralFechado,
} from '../../src/components/kids/convivio/fechado'
import {
  ExploradorMeIncomodou,
  ExploradorPedirAjuda,
  ExploradorRecadoAberto,
  ExploradorRecados,
} from '../../src/components/kids/explorador/convivio-recados'
import { KidsBand } from '../../src/components/kids/kids-band'
import { KidsSpaceViewClient } from '../../src/components/kids/kids-space-view-client'
import { PaginaDosAvisos } from '../../src/components/kids/mural/avisos'
import { PedidosDoMural } from '../../src/components/kids/mural/pedidos'
import { EspacoFechado, PerfilPublico } from '../../src/components/kids/mural/perfil-publico'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import type { HubThreadView, TeacherThreadSummaryView } from '../../src/lib/types'
import {
  type Chamada,
  canal,
  convivio,
  EU,
  hubDeMentira,
  pedido,
  publicacao,
  resposta,
} from '../support/convivio'

/**
 * O Mural da Faísca e do Explorador, e o Clube e os Recados do Explorador, sozinhos:
 * `?faixa=<faisca|explorador>&tela=<mural|clube|…>&cena=<cheia|vazia|falha>`.
 * O orquestrador e as telas são os do app; o hub, o members e as pessoas são de mentira.
 */
const params = new URLSearchParams(location.search)
const tela = params.get('tela') ?? 'mural'
const cena = params.get('cena') ?? 'cheia'
const faixa = params.get('faixa') === 'faisca' ? 'faisca' : 'explorador'
const arte = (nome: string) => `/ilustra/explorador/${nome}.svg`
const JOGO = '10000000-0000-4000-8000-000000000001'
const jogo = (n: number, title: string, capa: string, extra: Partial<HubThreadView> = {}) =>
  publicacao(`j${n}`, {
    title,
    coverImageUrl: arte(capa),
    playId: `10000000-0000-4000-8000-00000000000${n}`,
    reactions: [
      { emoji: '❤️', count: 3 + n, reactedByMe: n === 2 },
      { emoji: '😂', count: 2, reactedByMe: false },
    ],
    ...extra,
  })

const jogos = [
  jogo(1, 'O sapo feliz', 'c-sapo2'),
  jogo(2, 'Decola, foguete!', 'c-decola', { authorDisplayName: 'Téo', challengeKey: '2026-12' }),
  jogo(3, 'A festa dos sinos', 'c-sinos', { authorDisplayName: 'Nina', challengeKey: '2026-12' }),
  jogo(4, 'Gato na praia', 'c-gatopraia', { authorId: EU, authorDisplayName: 'Lia' }),
  jogo(5, 'O robô que anda até o foguete sem cair', 'c-robo', { isTeamGame: true }),
]
const conversas = [
  publicacao('conversa', {
    channelId: 'geral',
    isShowcase: false,
    title: 'Meu peixe não para de pular!',
    body: 'Meu peixe não para de pular!',
    playId: null,
    commentCount: 3,
    reactions: [],
    jogo: { playId: JOGO, titulo: 'O sapo feliz', capa: arte('c-peixe') },
  }),
  publicacao('favorito', {
    channelId: 'geral',
    isShowcase: false,
    title: 'Qual é o seu jogo favorito?',
    playId: null,
    authorDisplayName: 'Téo',
    reactions: [{ emoji: '❤️', count: 2, reactedByMe: true }],
  }),
]
const aviso = {
  targetType: 'thread',
  targetId: 'j4',
  status: 'hidden',
  excerpt: 'Gato na praia',
  jogo: { playId: JOGO, capa: arte('c-gatopraia') },
  reason: 'O título tinha o seu nome completo. Troque e mostre de novo!',
  moderatedAt: '2026-12-24T12:00:00Z',
  removedBy: 'equipe',
  canAppeal: true,
  appeal: null,
}

function antes({ caminho, metodo }: Chamada): Response | null {
  if (cena === 'falha' && /\/threads(\?|$)/.test(caminho) && metodo === 'GET')
    return new Response('{}', { status: 503 })
  if (caminho === '/api/mural/pedidos')
    return Response.json({
      pedido: pedido('pendente', { titulo: 'Gato na praia', capa: arte('c-gatopraia') }),
    })
  if (caminho === '/api/members/help-requests' && metodo === 'POST')
    return Response.json({ state: 'delivered', requestId: 'p1', conversationId: 'c1' })
  if (caminho === '/api/members/help-requests')
    return Response.json({
      requests:
        cena === 'guardado'
          ? [
              {
                id: 'p1',
                title: 'x',
                state: 'route_pending',
                body: 'Meu robô não anda',
                version: 1,
              },
            ]
          : [],
    })
  if (caminho === '/api/members/teacher-threads/t1')
    return Response.json({
      ...recados[0],
      nextCursor: null,
      messages: [
        {
          id: 'm1',
          authorRole: 'teacher',
          authorName: 'Helena',
          body: 'Adorei o caminho! Testou com **4 passos**?',
        },
        {
          id: 'm2',
          authorRole: 'student',
          authorName: null,
          body: 'Testei! Ele passou do foguete.',
        },
      ],
    })
  return null
}

const recado = (id: string, extra: Record<string, unknown>) =>
  ({
    id,
    contextRef: null,
    courseId: null,
    lessonId: null,
    unread: false,
    lastMessageRole: 'teacher',
    ...extra,
  }) as unknown as TeacherThreadSummaryView
const recados = [
  recado('t1', {
    title: 'O robô e o foguete',
    contextType: 'mural_publication',
    unread: true,
    lastMessagePreview: 'Adorei o caminho! Testou com 4 passos?',
  }),
  recado('t2', {
    title: 'Guarda-estrelas',
    contextType: 'lesson_section',
    lastMessagePreview: 'O Ao tocar fica na gaveta amarela.',
  }),
  recado('t3', {
    title: 'Tem oficina no sábado!',
    contextType: 'general',
    lastMessagePreview: 'Às 10 horas, com a professora Helena.',
  }),
]

const hub = hubDeMentira({
  faixa,
  canais:
    tela === 'clube'
      ? [
          canal('geral', { name: 'Papo geral', hasUnread: true, unreadCount: 3 }),
          canal('ideias', { name: 'Ideias de jogo' }),
          canal('recados-da-equipe', { name: 'Recados da equipe', postingPolicy: 'staff_only' }),
        ]
      : [canal('parede', { postingPolicy: 'staff_only' })],
  publicacoes: cena === 'vazia' ? [] : tela === 'clube' ? conversas : jogos,
  respostas:
    tela === 'clube'
      ? [
          resposta('r1', { authorDisplayName: 'Téo', body: 'Eu também! Coloquei 4 passos.' }),
          resposta('r2', {
            authorId: EU,
            authorDisplayName: 'Lia',
            isOwn: true,
            body: 'Que legal! Vou testar.',
            jogo: { playId: JOGO, titulo: 'Gato na praia', capa: arte('c-gatopraia') },
          }),
        ]
      : [],
  meus: [{ id: 'j4', title: 'Gato na praia', playId: JOGO, coverImageUrl: arte('c-gatopraia') }],
  avisos: {
    unseen: 1,
    reportsState: 'protected_hold',
    reports: [],
    removed:
      cena === 'vazia'
        ? []
        : [
            aviso,
            {
              ...aviso,
              targetId: 'j1',
              excerpt: 'O sapo feliz',
              status: 'visible',
              jogo: { playId: JOGO, capa: arte('c-sapo2') },
              canAppeal: false,
              appeal: {
                status: 'accepted',
                createdAt: '2026-12-24',
                resolvedAt: '2026-12-24',
                note: null,
              },
            },
            {
              ...aviso,
              targetType: 'comment',
              targetId: 'c9',
              excerpt: 'Me liga depois da aula',
              jogo: undefined,
              reason: null,
              canAppeal: false,
              appeal: { status: 'open', createdAt: '2026-12-24', resolvedAt: null, note: null },
            },
          ],
  },
  antes,
})
window.fetch = Object.assign(hub.responder, { preconnect() {} }) as typeof fetch
if (params.get('combinados') !== '1') localStorage.setItem(`sz:kids:clube:onboarded:${EU}`, '1')
else localStorage.removeItem(`sz:kids:clube:onboarded:${EU}`)

const criacoes = [
  ['gato', 'Gato na praia', 'c-gatopraia'],
  ['robo', 'O robô e o foguete', 'c-robo'],
  ['estrelas', 'Guarda-estrelas', 'c-estrelas'],
].map(([projetoId, titulo, capa]) => ({
  projetoId: projetoId as string,
  titulo: titulo as string,
  capa: arte(capa as string),
  atualizadoEm: '2026-12-24',
}))
const pedidos =
  cena === 'vazia'
    ? []
    : cena === 'falha'
      ? null
      : [
          pedido('aprovado', { titulo: 'Guarda-estrelas', capa: arte('c-estrelas') }),
          pedido('pendente', { titulo: 'O robô e o foguete', capa: arte('c-robo') }),
          pedido('publicado', { titulo: 'Gato na praia', capa: arte('c-gatopraia'), playId: JOGO }),
          pedido('recusado', {
            titulo: 'O sapo feliz',
            capa: arte('c-sapo2'),
            recado: 'Tire o seu nome do título.',
          }),
        ]

const dados = convivio({ criacoes, pedidos, voz: true })
const pagina = (conteudo: ReactNode) => (
  <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
    {conteudo}
  </KidsBand>
)
const TELAS: Record<string, () => ReactNode> = {
  mural: () => (
    <KidsSpaceViewClient
      slug="mural-dos-criadores"
      viewerId={EU}
      mode="wall"
      faixa={faixa}
      challenge={{ key: '2026-12', title: 'noite', emoji: '' }}
      remixTier={{ pro: false, allowedExtensions: [] } as never}
      convivio={cena === 'falha' ? { ...dados, pedidos: [] } : dados}
    />
  ),
  clube: () => (
    <KidsSpaceViewClient
      slug="clube-dos-criadores"
      viewerId={EU}
      faixa="explorador"
      convivio={{ voz: true, abrir: {} }}
    />
  ),
  pedidos: () =>
    pagina(
      <PedidosDoMural
        viewerId={EU}
        fonte={dados.fonte}
        autor="Lia"
        pedidosIniciais={pedidos}
        comAEquipe={[]}
      />,
    ),
  avisos: () => pagina(<PaginaDosAvisos viewerId={EU} voz projetos={{ [JOGO]: 'gato' }} />),
  'mural-fechado': () => <MuralFechado />,
  perfil: () =>
    pagina(
      <PerfilPublico
        viewerId={EU}
        profile={
          {
            profileId: '44444444-4444-4444-8444-444444444444',
            name: 'Beto',
            avatarPhotoUrl: '/ilustra/dede-flat-rosto.webp',
            room: null,
          } as never
        }
        portfolio={
          {
            profileId: '44444444-4444-4444-8444-444444444444',
            nextCursor: null,
            items: (cena === 'vazia' ? [] : jogos.slice(0, 3)).map((item) => ({
              publicationKey: item.id,
              title: item.title,
              playId: item.playId,
              coverUrl: item.coverImageUrl,
              ageBand: faixa,
            })),
          } as never
        }
      />,
    ),
  'perfil-fechado': () => pagina(<EspacoFechado />),
  'clube-fechado': () => <ClubeFechado />,
  'clube-desligado': () => <ClubeDesligado />,
  recados: () => (
    <ExploradorRecados
      recados={cena === 'vazia' ? [] : cena === 'falha' ? null : recados}
      proxima={null}
      figuras={{
        t1: { capa: arte('c-robo'), jogar: `/jogar/${JOGO}` },
        t2: { capa: arte('c-estrelas'), jogar: null },
      }}
    />
  ),
  recado: () => (
    <ExploradorRecadoAberto
      threadId="t1"
      viewerId={EU}
      voz
      figura={{ capa: arte('c-robo'), jogar: `/jogar/${JOGO}` }}
      foto={null}
    />
  ),
  ajuda: () => <ExploradorPedirAjuda viewerId={EU} voz />,
  incomodo: () => <ExploradorMeIncomodou viewerId={EU} />,
}
const montar = TELAS[tela]
if (!montar) throw Error(`Tela desconhecida: ${tela}`)

const router = {
  bfcacheId: 'convivio-qa',
  back() {},
  forward() {},
  refresh() {},
  hmrRefresh() {},
  push() {},
  replace() {},
  prefetch() {},
}
const root = document.getElementById('root')
if (!root) throw Error('Missing visual qualification root')
// A faixa na raiz, como o menu faz no app: o CSS comum das faixas depende dela.
document.documentElement.dataset.szFaixaPlataforma = faixa

createRoot(root).render(
  <PecasDoKids>
    <AppRouterContext.Provider value={router}>
      <PlatformSupports band={faixa} viewerId={EU} readOnly={false}>
        {/* O lugar do menu lateral no computador, para a página ter a largura do app. */}
        <main data-sz-pagina data-tela={tela} className="min-h-dvh bg-background lg:pl-[17.5rem]">
          {montar()}
        </main>
      </PlatformSupports>
    </AppRouterContext.Provider>
  </PecasDoKids>,
)
