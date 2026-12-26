import { isAgeBand } from '@sistemazero/core/age-bands'
import { kidsPageCopy, kidsPlatformPresentation } from '@sistemazero/core/kids-platform'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { Ajuda } from '../../src/components/kids/ajuda/ajuda'
import { Explicacao } from '../../src/components/kids/ajuda/explicacao'
import { ExplicacoesDoAssunto } from '../../src/components/kids/ajuda/explicacoes'
import { sobreAFerramenta } from '../../src/components/kids/ajuda/ferramenta'
import { Comunidade } from '../../src/components/kids/comunidade/comunidade'
import { NossaTurma } from '../../src/components/kids/comunidade/turma'
import {
  ClubeDesligado,
  ClubeFechado,
  MuralFechado,
} from '../../src/components/kids/convivio/fechado'
import { KidsBand } from '../../src/components/kids/kids-band'
import { KidsSpaceViewClient } from '../../src/components/kids/kids-space-view-client'
import { AltoDaPagina } from '../../src/components/kids/moldura/alto-da-pagina'
import { PaginaDosAvisos } from '../../src/components/kids/mural/avisos'
import { PedidosDoMural } from '../../src/components/kids/mural/pedidos'
import { EspacoFechado, PerfilPublico } from '../../src/components/kids/mural/perfil-publico'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import { RecadoAberto } from '../../src/components/kids/recados/conversa'
import { Recados } from '../../src/components/kids/recados/recados'
import type { HubThreadView } from '../../src/lib/types'
import { COLECOES, EXPLICACOES } from '../support/ajuda'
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
import { conversa, mensagem, PARTE_DA_AULA, pedidoGuardado, recado } from '../support/recados'
import { PaginaComMenu } from './pagina-com-menu'

/**
 * O Mural, os Recados e a ajuda nas sete faixas, o Clube do Explorador em diante e a Comunidade do Construtor
 * em diante, sozinhos: `?faixa=<faixa>&tela=<mural|clube|…>&cena=<cheia|vazia|falha>`.
 * O orquestrador e as telas são os do app; o hub, o members e as pessoas são de mentira.
 */
const params = new URLSearchParams(location.search)
const tela = params.get('tela') ?? 'mural'
const cena = params.get('cena') ?? 'cheia'
const pedida = params.get('faixa')
const faixa = isAgeBand(pedida) ? pedida : 'explorador'
/** A Faísca e o Explorador só reagem com frases prontas; as outras faixas escrevem. */
const pequena = faixa === 'faisca' || faixa === 'explorador'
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
    ...(pequena
      ? {}
      : {
          body: 'Minha escolha: o sapo só pula quando a folha está perto. Assim dá tempo de pensar.',
          commentCount: 2 + n,
          playsCount: 12 * n,
          gameUpdatedAt: n === 3 ? '2026-12-20T12:00:00Z' : null,
          origem: [
            { tipo: 'pinta', quantidade: 2 },
            { tipo: 'recorded', quantidade: 1 },
          ],
          authorship: {
            decision: 'A folha avisa antes de sumir, porque sem o aviso ninguém passava.',
            nextTest: 'Uma fase com duas folhas ao mesmo tempo.',
            credits: 'O som do pulo eu gravei em casa.',
            zappy: 'ideias',
          },
          primeiroComentario:
            n === 1
              ? {
                  id: 'c1',
                  authorId: null,
                  authorKind: 'learner_profile',
                  authorDisplayName: 'Téo',
                  authorPublic: false,
                  isOwn: false,
                  texto: 'Gostei do som quando o sapo cai na água.',
                }
              : null,
        }),
    ...extra,
  } as Partial<HubThreadView>)

const jogos = [
  jogo(1, 'O sapo feliz', 'c-sapo2'),
  jogo(2, 'Decola, foguete!', 'c-decola', { authorDisplayName: 'Téo', challengeKey: '2026-12' }),
  jogo(3, 'A festa dos sinos', 'c-sinos', { authorDisplayName: 'Nina', challengeKey: '2026-12' }),
  jogo(4, 'Gato na praia', 'c-gatopraia', { authorId: EU, authorDisplayName: 'Lia' }),
  jogo(5, 'O robô que anda até o foguete sem cair', 'c-robo', { isTeamGame: true }),
]
const conversas = [
  publicacao('conversa', {
    isLocked: cena === 'terminou',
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
  if (cena === 'relato-falha' && metodo === 'POST') return new Response('{}', { status: 503 })
  if (cena === 'falha' && /\/threads(\?|$)/.test(caminho) && metodo === 'GET')
    return new Response('{}', { status: 503 })
  if (caminho === '/api/mural/pedidos')
    return Response.json({
      pedido: pedido('pendente', { titulo: 'Gato na praia', capa: arte('c-gatopraia') }),
    })
  if (caminho === '/api/members/help-requests' && metodo === 'POST')
    return cena === 'falha'
      ? new Response('{}', { status: 503 })
      : Response.json(
          cena === 'guardado'
            ? { state: 'route_pending', requestId: 'p1', version: 1 }
            : { state: 'delivered', requestId: 'p1', conversationId: 'c1' },
        )
  if (caminho === '/api/members/help-requests')
    return Response.json({ requests: cena === 'guardado' ? [pedidoGuardado()] : [] })
  if (caminho === '/api/ajuda/relato')
    return cena === 'falha'
      ? new Response('{}', { status: 503 })
      : Response.json({ received: true }, { status: 201 })
  if (caminho === '/api/members/teacher-threads/t1/messages')
    return new Response('{}', { status: 503 })
  if (caminho === '/api/members/teacher-threads/t1')
    return cena === 'falha'
      ? new Response('{}', { status: 503 })
      : cena === 'sumiu'
        ? new Response('{}', { status: 404 })
        : Response.json(cena === 'aula' ? daAula : doJogo)
  return null
}

const recados = [
  recado('t1', {
    title: 'A estrela brilhante',
    contextType: 'mural_publication',
    unread: true,
    lastMessagePreview: 'Adorei a estrela brilhando! Que tal pôr um som?',
  }),
  recado('t2', {
    title: 'Como o gato anda sozinho?',
    contextType: 'lesson_section',
    lastMessagePreview: 'Consegui!',
    lastMessageRole: 'student',
  }),
  recado('t3', {
    title: 'Meu dragão',
    contextType: 'pinta_recovery',
    lastMessagePreview: 'Seu dragão ficou demais!',
  }),
]
const ontem = new Date(Date.now() - 86_400_000).toISOString()
const hoje = new Date().toISOString()
const doJogo = conversa(
  [
    mensagem('m1', 'teacher', 'Oi! Joguei o seu jogo. Adorei a **estrela brilhando**!', {
      createdAt: ontem,
    }),
    mensagem('m2', 'teacher', 'Que tal pôr um som quando o gato chega nela?', { createdAt: ontem }),
    mensagem('m3', 'student', 'Eu quero! Que som eu ponho?', { createdAt: ontem }),
    mensagem('m4', 'teacher', 'Um som curto. Tem vários no bloco "tocar som".', {
      createdAt: hoje,
    }),
  ],
  { title: 'A estrela brilhante', contextType: 'mural_publication', nextCursor: 'antes' },
)
const daAula = conversa(
  [
    mensagem('m1', 'student', 'O gato pula duas vezes quando eu aperto a seta.', {
      createdAt: ontem,
      helpContext: PARTE_DA_AULA,
    }),
    mensagem('m2', 'teacher', 'Tem dois blocos de pular na mesma tecla. Tire um e teste de novo.', {
      createdAt: hoje,
      authorName: 'Júlio',
    }),
  ],
  { title: 'O gato pula duas vezes', contextType: 'lesson_section' },
)

const hub = hubDeMentira({
  faixa,
  canais:
    tela === 'clube'
      ? [
          canal('geral', { name: 'Papo geral', hasUnread: true, unreadCount: 3 }),
          canal('ideias', { name: 'Ideias de jogo', topic: 'Conte uma ideia e peça opinião.' }),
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
      : pequena
        ? []
        : [
            resposta('r1', {
              authorDisplayName: 'Téo',
              body: 'O aviso da folha ficou ótimo. Que tal um som também?',
              reactions: [{ emoji: '👏', count: 2, reactedByMe: true }],
            }),
            resposta('r2', {
              authorId: EU,
              authorDisplayName: 'Lia',
              isOwn: true,
              body: 'Boa! Vou testar.',
            }),
          ],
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
const responder = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = new URL(input instanceof Request ? input.url : String(input), location.href)
  if (
    (cena === 'abrindo' && url.pathname.endsWith('/teacher-threads/t1')) ||
    (cena === 'enviando' && url.pathname.endsWith('/teacher-threads/t1/messages'))
  ) {
    return new Promise<Response>((_, rejeitar) => {
      init?.signal?.addEventListener('abort', () => rejeitar(init.signal?.reason), { once: true })
    })
  }
  return hub.responder(input, init)
}
window.fetch = Object.assign(responder, { preconnect() {} }) as typeof fetch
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

const dados = convivio({ criacoes, pedidos, voz: pequena })
const comoOMural = (extra: Partial<ReturnType<typeof convivio>> = {}, equipe = false) => (
  <KidsSpaceViewClient
    slug="mural-dos-criadores"
    viewerId={EU}
    mode="wall"
    isStaff={equipe}
    lockedView={null}
    challenge={{ key: '2026-12', title: 'noite' }}
    remixTier={{ pro: false, allowedExtensions: [] } as never}
    convivio={{ ...(cena === 'falha' ? { ...dados, pedidos: [] } : dados), ...extra }}
  />
)
const pagina = (conteudo: ReactNode) => (
  <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
    {conteudo}
  </KidsBand>
)
const TELAS: Record<string, () => ReactNode> = {
  mural: () => comoOMural(),
  // Quem não precisa de pedido põe o jogo direto do Estúdio.
  'mural-direto': () => comoOMural({ criacoes: null, pedidos: [] }),
  'mural-equipe': () => comoOMural({ criacoes: null, pedidos: [] }, true),
  clube: () => (
    <KidsSpaceViewClient
      slug="clube-dos-criadores"
      viewerId={EU}
      lockedView={null}
      convivio={{ voz: pequena, abrir: {} }}
    />
  ),
  comunidade: () =>
    pagina(<Comunidade faixa={faixa} naoLidos={cena === 'cheia' ? 2 : 0} comMural />),
  turma: () =>
    pagina(
      <NossaTurma
        turma={
          cena === 'vazia'
            ? null
            : {
                nome: 'Turma do robô',
                colegas: ['Bia', 'Téo', 'Nina', 'Rafa', 'Ícaro', 'Lia'].map((firstName) => ({
                  profileId: firstName,
                  firstName,
                })),
                proximo: {
                  quando: 'sábado, 27 de dezembro, às 15:00',
                  titulo: 'O robô e o foguete',
                },
              }
        }
      />,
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
  avisos: () =>
    pagina(<PaginaDosAvisos viewerId={EU} voz={pequena} projetos={{ [JOGO]: 'gato' }} />),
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
            xp: 1240,
            ranking: { position: 4 },
            badges:
              cena === 'vazia'
                ? []
                : ['first-showcase', 'first-lesson', 'streak-7', 'course-complete'].map((slug) => ({
                    slug,
                  })),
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
              publishedAt: '2026-12-20T12:00:00Z',
            })),
          } as never
        }
      />,
    ),
  'perfil-fechado': () => pagina(<EspacoFechado />),
  'clube-fechado': () => <ClubeFechado />,
  'clube-desligado': () => <ClubeDesligado />,
  ajuda: () =>
    pagina(
      <Ajuda
        titulo={kidsPlatformPresentation(faixa).helpLabel}
        frase={kidsPageCopy(faixa).help}
        collections={cena === 'vazia' ? [] : COLECOES}
        tutorials={cena === 'vazia' ? [] : EXPLICACOES}
      />,
    ),
  'ajuda-assunto': () =>
    pagina(
      <>
        <AltoDaPagina
          titulo="Desenhar"
          frase="Escolha o que você quer fazer."
          fala={['Desenhar', 'Escolha o que você quer fazer.']}
          voltar={{ href: '/como-fazer', label: 'Voltar para Como fazer' }}
        />
        <ExplicacoesDoAssunto
          itens={
            cena === 'vazia'
              ? []
              : EXPLICACOES.filter(({ collectionId }) => collectionId === 'desenhar')
          }
        />
      </>,
    ),
  explicacao: () =>
    pagina(
      <Explicacao
        titulo="Pintar com o balde"
        resumo="Três passos, no Pinta."
        voltar={{ href: '/como-fazer/colecao/desenhar', label: 'Voltar para Desenhar' }}
        ferramenta={sobreAFerramenta('pinta', {
          state: cena === 'fechada' ? 'not-included' : 'available',
        })}
        video={
          cena === 'figuras' ? null : (
            <img
              src={arte('c-gatopraia')}
              alt="O vídeo da explicação"
              className="aspect-video w-full rounded-2xl object-cover"
            />
          )
        }
        passos={[
          'Escolha o balde na barra da esquerda.',
          'Escolha a cor na paleta.',
          'Toque na parte que você quer pintar. Se a cor vazar, feche a linha do desenho.',
        ].map((titulo) => ({
          id: titulo,
          titulo,
          fala: '',
          figura: cena === 'figuras' ? { src: arte('c-gatopraia'), alt: 'A tela do Pinta' } : null,
        }))}
        vejaTambem={EXPLICACOES.slice(2, 5)}
      />,
    ),
  recados: () =>
    pagina(
      <Recados
        recados={
          cena === 'vazia' || cena === 'falha' ? [] : cena === 'sem-lista' ? null : [...recados]
        }
        proxima={cena === 'cheia' ? 'mais' : null}
        viewerId={EU}
        voz
      />,
    ),
  recado: () =>
    pagina(
      <RecadoAberto
        threadId="t1"
        viewerId={EU}
        voz
        figura={cena === 'aula' ? null : { capa: arte('c-gatopraia'), jogar: `/jogar/${JOGO}` }}
      />,
    ),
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

function caminhoDaPagina(tela: string) {
  if (tela.startsWith('clube')) return '/clube-dos-criadores'
  if (tela === 'comunidade' || tela === 'turma') return '/comunidade'
  if (tela.startsWith('recado')) return '/recados'
  if (tela.startsWith('ajuda') || tela.startsWith('explicacao')) return '/como-fazer'
  return '/mural-dos-criadores'
}

createRoot(root).render(
  <PecasDoKids>
    <AppRouterContext.Provider value={router}>
      <PlatformSupports band={faixa} viewerId={EU} readOnly={false}>
        <PaginaComMenu tela={tela} faixa={faixa} viewerId={EU} caminho={caminhoDaPagina(tela)}>
          {montar()}
        </PaginaComMenu>
      </PlatformSupports>
    </AppRouterContext.Provider>
  </PecasDoKids>,
)
