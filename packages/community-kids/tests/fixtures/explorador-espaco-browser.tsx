import { AVATAR_CATALOG, drawAvatar } from '@sistemazero/core/avatar'
import type { HelpCollectionView, HelpTutorialEntry } from '@sistemazero/core/help'
import { createMoradaHouse, MORADA_CATALOG, moradaPrice } from '@sistemazero/core/morada'
import type { LearnerCatalogView } from '@sistemazero/member-shell/components/live/live-catalog'
import {
  FimDaOficina,
  PrepararOficina,
} from '@sistemazero/member-shell/components/live/live-explorador'
import type { LeagueMeView, RankingLeaderboardView } from '@sistemazero/member-shell/lib/types'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { AvatarConfiguratorClient } from '../../src/components/kids/avatar3d/configurator-client'
import { Acervo } from '../../src/components/kids/explorador/espaco/acervo'
import {
  Ajuda,
  AssuntoDaAjuda,
  PassosDaAjuda,
} from '../../src/components/kids/explorador/espaco/ajuda'
import { Certificados } from '../../src/components/kids/explorador/espaco/certificados'
import { Conquistas } from '../../src/components/kids/explorador/espaco/conquistas'
import { DiasSeguidos } from '../../src/components/kids/explorador/espaco/dias-seguidos'
import { DoMeuJeito } from '../../src/components/kids/explorador/espaco/do-meu-jeito'
import { LigaDoExplorador } from '../../src/components/kids/explorador/espaco/liga'
import { MeuEspaco } from '../../src/components/kids/explorador/espaco/meu-espaco'
import { Agenda } from '../../src/components/kids/explorador/espaco/oficinas'
import { PerfilPublico } from '../../src/components/kids/explorador/espaco/perfil-publico'
import { KidsBand } from '../../src/components/kids/kids-band'
import { AltoDaPagina } from '../../src/components/kids/moldura/alto-da-pagina'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import { RoomBuilder } from '../../src/components/kids/room/room-builder'
import type { CriacaoDoAcervo } from '../../src/lib/acervo-explorador'
import { CONQUISTA_EXPLORADOR, conquistasDoExplorador } from '../../src/lib/conquistas-explorador'

/** As telas do Meu espaço, da liga, da ajuda e das oficinas do Explorador: `?tela=<nome>`. */
const tela = new URLSearchParams(location.search).get('tela') ?? 'espaco'
const EU = '33333333-3333-4333-8333-333333333333'
const nada = () => {}

/** O BFF falso da página: a casa, o personagem e os certificados, só na memória. */
const cenario = new URLSearchParams(location.search).get('cenario')
const casa = {
  house: createMoradaHouse(),
  revision: 0,
  owned: Object.keys(MORADA_CATALOG.pieces).filter((id) => id.startsWith('trophy/')),
}
let moedas = cenario === 'sem-moedas' ? 5 : 250
const certificado = (i: number, courseTitle: string) => ({
  id: `55555555-5555-4555-8555-55555555555${i}`,
  serial: `SZ-${i}`,
  studentName: 'Lia Souza',
  courseTitle,
  courseRef: `curso-${i}`,
  completedAt: '2026-12-10T12:00:00.000Z',
  issuedAt: '2026-12-10T12:00:00.000Z',
  revokedAt: null,
})
const fetchDaPagina = window.fetch.bind(window)
window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = new URL(input instanceof Request ? input.url : String(input), location.href)
  const metodo = init?.method ?? 'GET'
  const corpo = typeof init?.body === 'string' ? JSON.parse(init.body) : null
  if (url.pathname === '/api/members/room')
    return Response.json({ balance: moedas, balanceUnlimited: false })
  if (url.pathname === '/api/members/house' && metodo === 'GET') return Response.json(casa)
  if (url.pathname === '/api/members/house') {
    if (cenario === 'nao-guardou') return Response.json({}, { status: 503 })
    if (cenario === 'duas-versoes' && casa.revision === 0) {
      casa.revision = 7
      return Response.json({ current: casa }, { status: 409 })
    }
    casa.house = corpo.house
    casa.revision += 1
    return Response.json(casa)
  }
  if (url.pathname === '/api/members/house/buy') {
    const preco = moradaPrice(corpo.pieceId)
    moedas -= preco.price
    casa.owned.push(corpo.pieceId)
    return Response.json({ alreadyOwned: false, balance: moedas })
  }
  if (url.pathname === '/api/members/avatar' && metodo === 'GET')
    return Response.json({
      style: 'cute-v1',
      equipped: drawAvatar(AVATAR_CATALOG, 'lia', { filter: 'girl' }),
      filter: cenario === 'primeira-vez' ? null : 'girl',
      customized: cenario !== 'primeira-vez',
      owned: [],
      photoUrl: '/ilustra/debinha-flat-rosto.webp',
      balance: moedas,
    })
  if (url.pathname === '/api/members/avatar')
    return cenario === 'nao-guardou'
      ? Response.json({}, { status: 503 })
      : Response.json({ ok: true })
  if (url.pathname.startsWith('/api/members/avatar/parts/')) {
    moedas -= 30
    return Response.json({ alreadyOwned: false, balance: moedas, granted: [] })
  }
  if (url.pathname === '/api/study/profile')
    return metodo === 'GET'
      ? Response.json({
          profileId: EU,
          detailsVersion: 1,
          authorizationVersion: 1,
          label: 'Lia',
          publicNickname: 'Lia',
          whatsapp: null,
          identityConfirmed: true,
        })
      : Response.json({}, { status: 503 })
  if (url.pathname.includes('certificates'))
    return Response.json({
      certificates:
        tela === 'certificados'
          ? [certificado(1, 'Cadê, Chave?'), certificado(2, 'O robô explorador')]
          : [],
      nextCursor: null,
      legacyState: 'known',
    })
  return fetchDaPagina(input, init)
}) as typeof window.fetch

const router = {
  bfcacheId: 'espaco-qa',
  back: nada,
  forward: nada,
  refresh: nada,
  hmrRefresh: nada,
  push(href: string) {
    document.documentElement.dataset.foiPara = href
  },
  replace: nada,
  prefetch: nada,
}

const medalhas = (ganhas: number) =>
  conquistasDoExplorador(
    Object.keys(CONQUISTA_EXPLORADOR).map((slug, i) => ({
      slug,
      unlockedAt: i < ganhas ? `2026-12-${String(20 - i).padStart(2, '0')}T12:00:00.000Z` : null,
    })) as Parameters<typeof conquistasDoExplorador>[0],
    { comDias: true },
  )

const criacao = (
  i: number,
  ferramenta: CriacaoDoAcervo['ferramenta'],
  titulo: string,
  capa: string | null,
): CriacaoDoAcervo => ({
  chave: `${ferramenta}-${i}`,
  ferramenta,
  titulo,
  capa,
  href: '/criar',
  quando: `2026-12-${String(24 - i).padStart(2, '0')}T12:00:00.000Z`,
})
const CRIACOES = [
  criacao(0, 'estudio-completo', 'Gato na praia', '/ilustra/explorador/c-gatopraia.svg'),
  criacao(1, 'pinta', 'Meu dragão', '/ilustra/explorador/d-dragao.svg'),
  criacao(2, 'molda', 'Castelo alto', '/ilustra/explorador/m-castelo.svg'),
  criacao(
    3,
    'estudio-completo',
    'O sapo que pula de pedra em pedra',
    '/ilustra/explorador/c-sapo.svg',
  ),
  criacao(4, 'pinta', 'Nave', '/ilustra/explorador/d-nave.svg'),
  criacao(5, 'pensa', 'O jogo do foguete', null),
]

const pessoa = (position: number, xp: number, firstName: string | null, isMe = false) => ({
  position,
  xp,
  weeklyXp: xp,
  isMe,
  firstName,
  photoUrl: position % 2 ? '/ilustra/debinha-flat-rosto.webp' : '/ilustra/dede-flat-rosto.webp',
})
const LIGA: LeagueMeView = {
  band: 'explorador',
  tier: 'bronze',
  weekKey: 'w:2026-12-21',
  promotionCount: 5,
  relegationCount: 0,
  myPosition: 7,
  entries: [
    pessoa(1, 320, 'Bia'),
    pessoa(2, 290, 'Theo'),
    pessoa(3, 260, 'Nina'),
    pessoa(4, 240, 'Caio'),
    pessoa(5, 210, 'Lara'),
    pessoa(6, 180, 'Davi'),
    pessoa(7, 160, 'Lia', true),
    pessoa(8, 120, 'Rafa'),
    pessoa(9, 90, null),
    pessoa(10, 60, 'Gael'),
    pessoa(11, 20, 'Malu'),
  ],
}
const RANKING: RankingLeaderboardView = {
  band: 'explorador',
  monthKey: 'm:2026-12',
  items: LIGA.entries
    .slice(0, 5)
    .map((e) => ({ ...pessoa(e.position, e.weeklyXp * 4, e.firstName ?? null) })),
  total: 42,
  limit: 20,
  nextCursor: null,
  me: pessoa(12, 640, 'Lia', true),
}

const colecao = (
  slug: string,
  title: string,
  icon: HelpCollectionView['icon'],
  publishedCount: number,
): HelpCollectionView => ({
  id: slug,
  slug,
  title,
  description: '',
  icon,
  tone: 'estudio',
  position: 0,
  status: 'active',
  publishedCount,
})
const COLECOES = [
  colecao('estudio', 'Estúdio', 'blocks', 4),
  colecao('pinta', 'Pinta', 'palette', 3),
  colecao('mural', 'Mural', 'gamepad', 2),
]
const tutorial = (
  i: number,
  title: string,
  collectionSlug: string,
  toolRef: HelpTutorialEntry['toolRef'],
): HelpTutorialEntry => ({
  id: `t${i}`,
  slug: `tutorial-${i}`,
  collectionId: collectionSlug,
  collectionSlug,
  title,
  summary: 'Em poucos passos, com figura.',
  keywords: [],
  toolRef,
  searchText: title.toLocaleLowerCase('pt-BR'),
  position: i,
  updatedAt: '2026-12-20T12:00:00.000Z',
})
const TUTORIAIS = [
  tutorial(1, 'Fazer o gato pular', 'estudio', 'estudio-completo'),
  tutorial(2, 'Colocar um som', 'estudio', 'estudio-completo'),
  tutorial(3, 'Pintar com o balde', 'pinta', 'pinta'),
  tutorial(4, 'Mostrar um jogo no Mural', 'mural', null),
]

const encontro = (id: string, title: string, when: string, day: string, extra = {}) => ({
  id,
  title,
  when,
  day,
  teacher: 'Helena',
  state: 'upcoming' as const,
  recordingPublished: false,
  href: `/oficinas/aulas/${id}`,
  ...extra,
})
const agenda = (meetings: unknown[] | null, error: string | null = null) =>
  ({
    meetings,
    error,
    hasMore: false,
    loadingMore: false,
    reload: nada,
    loadMore: nada,
  }) as LearnerCatalogView
const ENCONTROS = [
  encontro('o1', 'Um jogo de pular em uma hora', 'Hoje, às 16h', 'Hoje', { state: 'live' }),
  encontro('o2', 'Desenhe o seu herói', '30 de dezembro, às 10h', '30 de dezembro'),
  encontro('o3', 'O labirinto do robô', '13 de dezembro, às 16h', '13 de dezembro', {
    state: 'ended',
    recordingPublished: true,
  }),
]

const Pagina = ({ children }: { children: ReactNode }) => (
  <KidsBand tone="creme" innerClassName="flex flex-col gap-7">
    {children}
  </KidsBand>
)
const volta = { href: '/perfil', label: 'Voltar para Meu espaço' }

const dias = (deFerias: boolean) => (
  <Pagina>
    <AltoDaPagina titulo="Dias seguidos" fala={['Dias seguidos']} voltar={volta} />
    <DiasSeguidos
      atual={5}
      recorde={9}
      semana={[true, true, true, false, false, false, false]}
      protetores={1}
      deFerias={deFerias}
      feriasAte={deFerias ? '2027-01-10' : null}
      somenteLeitura={false}
    />
  </Pagina>
)
const conquistas = (ganhas: number) => {
  const lista = medalhas(ganhas)
  return (
    <Pagina>
      <Conquistas
        ganhas={lista.ganhas}
        faltam={lista.faltam}
        total={lista.total}
        faltaPouco={ganhas ? 'Falta pouco para a próxima: mais 2 dias seguidos!' : null}
        faixas={[
          { band: 'faisca', nome: 'Faísca', estado: 'past' },
          { band: 'explorador', nome: 'Explorador', estado: 'current' },
          { band: 'construtor', nome: 'Construtor', estado: 'next' },
        ]}
      />
    </Pagina>
  )
}
const certificados = (
  <Pagina>
    <AltoDaPagina titulo="Meus certificados" fala={['Meus certificados']} voltar={volta} />
    <Certificados
      capas={{ 'Cadê, Chave?': '/ilustra/explorador/c-estrelas.svg' }}
      proximo={{ titulo: 'O sapo na lagoa', faltam: 2, href: '/cursos/sapo' }}
    />
  </Pagina>
)

const TELAS: Record<string, () => ReactNode> = {
  espaco: () => (
    <Pagina>
      <MeuEspaco
        profileId={EU}
        nome="Lia"
        fotoDoAvatar="/ilustra/debinha-flat-rosto.webp"
        faixa="Explorador"
        liga="Liga Bronze"
        numeros={{ dias: 5, moedas: '120', xp: 640 }}
        recorde={9}
        criacoes="24 criações"
        certificados="2 cursos"
        conquistas={{ ganhas: 6, total: 37 }}
        posicaoNaLiga="7º lugar"
        recentes={medalhas(3).ganhas}
        voz={false}
      />
    </Pagina>
  ),
  conquistas: () => conquistas(6),
  'conquistas-vazio': () => conquistas(0),
  jeito: () => (
    <Pagina>
      <AltoDaPagina titulo="Do meu jeito" fala={['Do meu jeito']} voltar={volta} semApoios />
      <DoMeuJeito viewerId={EU} paleta={null} />
    </Pagina>
  ),
  dias: () => dias(false),
  ferias: () => dias(true),
  certificados: () => certificados,
  'certificados-vazio': () => certificados,
  acervo: () => (
    <Pagina>
      <AltoDaPagina titulo="Minhas criações" fala={['Minhas criações']} voltar={volta} />
      <Acervo
        viewerId={EU}
        criar="/criar"
        inicial={{ itens: CRIACOES, cursores: {}, falhou: false }}
      />
    </Pagina>
  ),
  'acervo-vazio': () => (
    <Pagina>
      <AltoDaPagina titulo="Minhas criações" fala={['Minhas criações']} voltar={volta} />
      <Acervo viewerId={EU} criar="/criar" inicial={{ itens: [], cursores: {}, falhou: false }} />
    </Pagina>
  ),
  liga: () => <LigaDoExplorador estado="ok" ranking={RANKING} liga={LIGA} podePublicar />,
  'liga-desligada': () => (
    <LigaDoExplorador estado="desligada" ranking={null} liga={null} podePublicar={false} />
  ),
  perfil: () => (
    <PerfilPublico
      viewerId={EU}
      profile={
        {
          profileId: '44444444-4444-4444-8444-444444444444',
          name: 'Theo',
          avatar: { style: 'pack', slots: {} },
          avatarPhotoUrl: '/ilustra/dede-flat-rosto.webp',
          room: null,
        } as never
      }
      portfolio={
        {
          profileId: '44444444-4444-4444-8444-444444444444',
          nextCursor: null,
          items: ['Robô da lua', 'Peixe veloz', 'Meu primeiro jogo'].map((title, i) => ({
            publicationKey: String(i).repeat(64),
            title,
            playId: `jogo-${i}`,
            coverUrl: `${location.origin}/ilustra/explorador/${['c-robo', 'c-peixe', 'c-meujogo'][i]}.svg`,
            publishedAt: '2026-12-20T12:00:00.000Z',
            ageBand: 'explorador',
          })),
        } as never
      }
    />
  ),
  ajuda: () => (
    <Pagina>
      <Ajuda titulo="Me ajuda" collections={COLECOES} tutorials={TUTORIAIS} />
    </Pagina>
  ),
  'ajuda-assunto': () => (
    <Pagina>
      <AssuntoDaAjuda titulo="Estúdio" tutorials={TUTORIAIS.slice(0, 2)} />
    </Pagina>
  ),
  'ajuda-passos': () => (
    <Pagina>
      <PassosDaAjuda
        titulo="Fazer o gato pular"
        resumo="Com três blocos ele sai do chão."
        voltar={{ href: '/como-fazer', label: 'Voltar para Me ajuda' }}
        tool={'estudio-completo'}
        passos={['Pegue o bloco do espaço', 'Encaixe o pulo embaixo', 'Aperte Jogar'].map(
          (titulo, i) => ({
            id: `p${i}`,
            titulo,
            corpo: <p className="m-0">Ele está na gaveta de cima.</p>,
            fala: 'Ele está na gaveta de cima.',
            figura: i === 0 ? { src: '/ilustra/explorador/c-gatopraia.svg', alt: 'O bloco' } : null,
          }),
        )}
        vejaTambem={[
          { slug: 'tutorial-2', label: 'Colocar um som', href: '/como-fazer/tutorial-2' },
        ]}
      />
    </Pagina>
  ),
  oficinas: () => (
    <Pagina>
      <AltoDaPagina titulo="Oficinas ao vivo" fala={['Oficinas ao vivo']} voltar={volta} />
      <Agenda agenda={agenda(ENCONTROS)} />
    </Pagina>
  ),
  'oficinas-vazio': () => (
    <Pagina>
      <AltoDaPagina titulo="Oficinas ao vivo" fala={['Oficinas ao vivo']} voltar={volta} />
      <Agenda agenda={agenda([])} />
    </Pagina>
  ),
  'oficina-preparar': () => (
    <Pagina>
      <PrepararOficina
        avatarPhotoUrl="/ilustra/debinha-flat-rosto.webp"
        encontro="Um jogo de pular em uma hora"
        aviso={null}
        erro={null}
        ocupado={false}
        rotulo="Entrar na oficina"
        onEntrar={nada}
      />
    </Pagina>
  ),
  'oficina-fim': () => (
    <Pagina>
      <FimDaOficina
        teacherName="Helena"
        quando="13 de dezembro"
        ate="13 de janeiro"
        gravacao="pronta"
      />
    </Pagina>
  ),
  quarto: () => (
    <KidsBand tone="branco" innerClassName="max-w-none p-0 md:p-0 lg:p-0">
      <RoomBuilder />
    </KidsBand>
  ),
  personagem: () => (
    <div className="h-dvh">
      <AvatarConfiguratorClient returnTo="/perfil" />
    </div>
  ),
}

const raiz = document.getElementById('root')
if (!raiz) throw new Error('Falta a raiz da prova do Meu espaço.')
// A faixa na raiz, como o menu faz no app: o CSS comum das faixas depende dela.
document.documentElement.dataset.szFaixaPlataforma = 'explorador'

createRoot(raiz).render(
  <PecasDoKids>
    <AppRouterContext.Provider value={router as never}>
      <PlatformSupports band="explorador" viewerId={EU} readOnly={false}>
        <main data-tela={tela} className="flex min-h-dvh flex-col">
          {TELAS[tela]?.()}
        </main>
      </PlatformSupports>
    </AppRouterContext.Provider>
  </PecasDoKids>,
)
