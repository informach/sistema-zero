import type { FamilyShowcaseItem } from '@sistemazero/core/family-membership'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { CommunityFrame } from '../../src/components/community/community-frame'
import { ConversaView } from '../../src/components/familia/community/conversa'
import { ComunidadeConversas } from '../../src/components/familia/community/conversas'
import {
  CabecalhoDoMural,
  MuralDaCasa,
  MuralDosAdultos,
} from '../../src/components/familia/community/mural-telas'
import { AvisoDoMural, FamilyShowcase } from '../../src/components/familia/criar/family-showcase'
import { type ConversaLeitura, type ConversasLeitura, canalInicial } from '../../src/lib/comunidade'
import { FALHOU } from '../../src/lib/home-data'
import type { HubChannelView, HubCommentView, HubThreadView } from '../../src/lib/types'

/**
 * A Comunidade da Mesa da família (lote 5) com os componentes reais e a moldura: Conversas
 * (`/comunidade`, com `?variacao=vazio|falha|falha-lista|fechado|visitante` e `?nova=1`), a
 * Conversa (`/comunidade/conversas/t1`, com `?variacao=falha`) e o Mural (`/comunidade/mural`, a
 * aba dos adultos lida pelo transporte da prova, e `?aba=familia`, com `?variacao=falha`). As
 * telas chegam como o `server/comunidade.ts` entrega (já lidas). Os nomes e números são só
 * exemplo, os mesmos das pranchas.
 */
const MARIANA = '66666666-aaaa-4666-8666-666666666666'
const RAFAEL = '77777777-aaaa-4777-8777-777777777777'
const THEO = '44444444-aaaa-4444-8444-444444444444'
const SOFIA = '55555555-aaaa-4555-8555-555555555555'
const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} }
const pathname = window.location.pathname
const params = new URLSearchParams(window.location.search)
const variacao = params.get('variacao')
const user = {
  id: MARIANA,
  email: 'mariana@exemplo.com',
  firstName: 'Mariana',
  lastName: 'Lima',
  role: 'customer',
  status: 'active',
  avatarUrl: null,
} as never

const MIN = 60_000
const atras = (ms: number) => new Date(Date.now() - ms).toISOString()

const canal = (
  id: string,
  slug: string,
  name: string,
  postingPolicy: 'members' | 'staff_only',
  topic: string | null,
  unreadCount: number,
): HubChannelView => ({
  id,
  spaceId: 's1',
  slug,
  name,
  topic,
  postingPolicy,
  requiresApproval: false,
  hasUnread: unreadCount > 0,
  unreadCount,
})
const CANAIS = [
  canal('c1', 'recados-da-equipe', 'Recados da equipe', 'staff_only', null, 1),
  canal('c2', 'dia-a-dia-em-casa', 'Dia a dia em casa', 'members', 'Rotina e combinados.', 6),
  canal(
    'c3',
    'telas-e-aparelhos',
    'Telas e aparelhos',
    'members',
    'Combinados de tela, tablet compartilhado, rotina com jogos.',
    4,
  ),
  canal('c4', 'criando-jogos', 'Criando jogos', 'members', 'Ideias e projetos.', 0),
]

const topico = (
  id: string,
  title: string,
  autor: string,
  commentCount: number,
  ultima: number,
  criada: number,
  mine = false,
): HubThreadView => ({
  id,
  version: 1,
  channelId: 'c3',
  authorId: mine ? MARIANA : null,
  title,
  slug: id,
  body: 'Aqui em casa o aviso aparece, mas o final ainda vira negociação. Quem tem um jeito que funcionou? Pode ser algo pequeno, como um ritual depois de desligar.',
  isPinned: false,
  isLocked: false,
  status: 'visible',
  pending: false,
  commentCount,
  isShowcase: false,
  authorDisplayName: autor,
  coverImageUrl: null,
  playId: null,
  reactions: [
    { emoji: 'tambem-passo', count: 9, reactedByMe: true },
    { emoji: 'ajudou', count: 4, reactedByMe: false },
    { emoji: 'obrigado', count: 2, reactedByMe: false },
  ],
  attachments: [],
  lastActivityAt: atras(ultima),
  createdAt: atras(criada),
  editedAt: null,
})
const T1 = topico(
  't1',
  'Como vocês combinam o fim do tempo de tela sem briga?',
  'Rafa Inventa',
  12,
  20 * MIN,
  3 * 60 * MIN,
)
const TOPICOS = [
  T1,
  topico(
    't2',
    'Um tablet para dois irmãos: como organizaram?',
    'Céu de Abril',
    8,
    3 * 60 * MIN,
    4 * 24 * 60 * MIN,
  ),
  topico(
    't3',
    'O aviso de 5 minutos antes ajudou aqui em casa',
    'Lua Criadora',
    5,
    26 * 60 * MIN,
    3 * 24 * 60 * MIN,
    true,
  ),
  topico(
    't4',
    'Jogo no fim de semana: liberam mais tempo?',
    'Bem-te-vi',
    21,
    4 * 24 * 60 * MIN,
    6 * 24 * 60 * MIN,
  ),
  topico('t5', 'Celular na mesa do jantar', 'Mar Calmo', 3, 5 * 24 * 60 * MIN, 9 * 24 * 60 * MIN),
]

const resposta = (
  id: string,
  autor: string,
  body: string,
  ajudou: number,
  minutos: number,
  mine = false,
): HubCommentView => ({
  id,
  version: 1,
  threadId: 't1',
  authorId: mine ? MARIANA : null,
  authorDisplayName: autor,
  body,
  status: 'visible',
  pending: false,
  reactions: [{ emoji: 'ajudou', count: ajudou, reactedByMe: false }],
  attachments: [],
  replyToId: null,
  createdAt: atras(minutos * MIN),
  editedAt: null,
})
const RESPOSTAS = [
  resposta(
    'r1',
    'Céu de Abril',
    'A gente combina antes de começar: “quando o aviso aparecer, você termina a fase e salva”. Desde que virou combinado, e não ordem na hora, a briga diminuiu.',
    6,
    60,
  ),
  resposta(
    'r2',
    'Lua Criadora',
    'Ligar o “avisar 5 minutos antes” mudou muito por aqui. Ele já sabe que o tempo vai acabar e não leva susto.',
    3,
    40,
    true,
  ),
  resposta(
    'r3',
    'Bem-te-vi',
    'Depois de desligar, a gente conta um para o outro o que fez no jogo. Vira conversa, e não castigo.',
    1,
    20,
  ),
]

const GERAL = canal('c3', 'geral', 'Geral', 'members', 'Conversa livre.', 0)

function conversas(): ConversasLeitura {
  if (variacao === 'fechado') return { estado: 'fechado' }
  if (variacao === 'falha') return { estado: 'falhou' }
  const vazio = variacao === 'vazio'
  const canais =
    variacao === 'sem-canal-do-convite'
      ? [GERAL, ...CANAIS.filter((c) => c.postingPolicy === 'staff_only')]
      : CANAIS
  const canal = canalInicial(canais, params.get('canal') ?? 'telas-e-aparelhos')
  const titulos =
    canal?.id === 'c2'
      ? [
          'Como vocês preparam a saída de casa sem tanta pressa?',
          'Um desenho para cada passo da manhã',
          'E quando os planos mudam de última hora?',
        ]
      : canal?.id === 'c4'
        ? [
            'Testei a porta com duas chaves. Como dar uma pista?',
            'Meu primeiro jogo de mistério',
            'Como escolher a dificuldade da primeira fase?',
          ]
        : null
  const items = titulos
    ? titulos.map((t, i) => ({
        ...topico(
          `exemplo-${i}`,
          t,
          ['Mar Calmo', 'Bem-te-vi', 'Lua Criadora'][i]!,
          i * 2,
          (i + 1) * 180 * MIN,
          (i + 2) * 4000 * MIN,
          i === 2,
        ),
        channelId: canal!.id,
      }))
    : TOPICOS
  return {
    estado: 'ok',
    podeInteragir: variacao !== 'visitante',
    canais,
    canal,
    filtro: vazio ? 'sem-resposta' : 'recentes',
    conversas:
      variacao === 'falha-lista'
        ? FALHOU
        : {
            state: 'ok',
            value: vazio
              ? { items: [], nextCursor: null, hasMore: false }
              : { items, nextCursor: titulos ? null : 'p2', hasMore: !titulos },
          },
  }
}

function conversa(): Extract<ConversaLeitura, { estado: 'ok' }> {
  return {
    estado: 'ok',
    conversa: T1,
    canal: { slug: 'telas-e-aparelhos', name: 'Telas e aparelhos' },
    respostas:
      variacao === 'falha'
        ? FALHOU
        : { state: 'ok', value: { items: RESPOSTAS, nextCursor: 'r-p2', hasMore: true } },
    podeInteragir: true,
  }
}

const jogo = (
  n: number,
  title: string,
  authorKind: 'adult' | 'child',
  authorId: string,
  displayName: string,
  dias: number,
  extra: Partial<FamilyShowcaseItem> = {},
): FamilyShowcaseItem => ({
  threadId: `11111111-aaaa-4111-8111-${String(n).padStart(12, '0')}`,
  playId: `21111111-aaaa-4111-8111-${String(n).padStart(12, '0')}`,
  title,
  coverImageUrl: null,
  // Zero dias representa hoje, inclusive nos primeiros 30 minutos do dia em Brasília.
  createdAt: atras(dias * 24 * 60 * MIN),
  authorKind,
  authorId,
  displayName,
  isViewer: false,
  ...extra,
})
const JOGOS_DA_FAMILIA = [
  jogo(1, 'Noite no farol', 'child', SOFIA, 'Sofia', 0),
  jogo(2, 'A chave colorida', 'child', THEO, 'Theo', 7),
  jogo(3, 'Noite de estrelas', 'adult', MARIANA, 'Mariana', 0, { isViewer: true, playsCount: 14 }),
  jogo(4, 'Labirinto do quintal', 'adult', RAFAEL, 'Rafael', 14, { playsCount: 31 }),
]
const adulto = (id: string, title: string, autor: string, plays: number, tema = false) =>
  ({
    ...topico(id, title, autor, 0, MIN, MIN),
    channelId: 'parede',
    isShowcase: true,
    playId: `31111111-aaaa-4111-8111-${id.padStart(12, '0')}`,
    playsCount: plays,
    challengeKey: tema ? 'm:2026-12' : null,
  }) as HubThreadView
const JOGOS_DOS_ADULTOS = [
  adulto('1', 'Ponte de palavras', 'Céu de Abril', 58),
  adulto('2', 'Feira das frutas', 'Mar Calmo', 40),
  adulto('3', 'Corrida das tartarugas', 'Bem-te-vi', 33),
  adulto('4', 'Luz no escuro', 'Rafa Inventa', 12, true),
]
const CRIANCAS = [
  { id: THEO, name: 'Theo', band: 'explorador' as const },
  { id: SOFIA, name: 'Sofia', band: 'inventor' as const },
]
const CAPACIDADE = { pro: false, javascript: false, allowedExtensions: [] }

function Tela() {
  if (pathname === '/comunidade')
    return (
      <ComunidadeConversas
        dados={conversas()}
        origem={params.get('de')}
        viewerId={MARIANA}
        nova={params.get('nova') === '1'}
      />
    )
  if (pathname.startsWith('/comunidade/conversas/'))
    return <ConversaView dados={conversa()} viewerId={MARIANA} />
  const fechado = variacao === 'fechado'
  const cabecalho = <CabecalhoDoMural locked={fechado} visitor={false} studioReady />
  if (params.get('aba') === 'familia') {
    const falha = variacao === 'falha'
    return (
      <>
        {cabecalho}
        <MuralDaCasa adultos={falha ? FALHOU : { state: 'ok', value: JOGOS_DOS_ADULTOS }}>
          <FamilyShowcase
            state={
              falha
                ? { kind: 'unavailable' }
                : {
                    kind: 'ready',
                    view: { items: JOGOS_DA_FAMILIA, hasMore: false, nextCursor: null },
                  }
            }
            kidsBase="https://kids.exemplo.com/"
            criancas={CRIANCAS}
            pessoa={params.get('pessoa')}
            remix={{ viewerId: MARIANA, capability: CAPACIDADE }}
            rodape={
              <AvisoDoMural
                pedidos={
                  falha
                    ? FALHOU
                    : {
                        state: 'ok',
                        value: [
                          {
                            profileId: THEO,
                            name: 'Theo',
                            pedidoId: '88888888-aaaa-4888-8888-888888888888',
                            titulo: 'Fuga da lava',
                          },
                        ],
                      }
                }
              />
            }
          />
        </MuralDaCasa>
      </>
    )
  }
  return (
    <>
      {cabecalho}
      <MuralDosAdultos
        viewerId={MARIANA}
        sort="recent"
        challenge={{ key: 'm:2026-12', title: 'Luz no escuro' }}
        challengeKey={null}
        capability={CAPACIDADE}
      />
    </>
  )
}

function Fixture() {
  return (
    <AppRouterContext.Provider value={router as never}>
      <PathnameContext.Provider value={pathname}>
        <SearchParamsContext.Provider value={params as never}>
          <CommunityFrame
            user={user}
            banner={null}
            temCrianca={!params.has('solo')}
            criancas={params.has('solo') ? [] : CRIANCAS}
            nickname="Lua Criadora"
          >
            <Tela />
          </CommunityFrame>
        </SearchParamsContext.Provider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  )
}

const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)
