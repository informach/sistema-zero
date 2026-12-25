import { AVATAR_CATALOG, drawAvatar } from '@sistemazero/core/avatar'
import { createMoradaHouse, MORADA_CATALOG, moradaPrice } from '@sistemazero/core/morada'
import type { LearnerCatalogView } from '@sistemazero/member-shell/components/live/live-catalog'
import {
  FimDaOficina,
  PrepararOficina,
} from '@sistemazero/member-shell/components/live/live-explorador'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { AvatarConfiguratorClient } from '../../src/components/kids/avatar3d/configurator-client'
import { Agenda } from '../../src/components/kids/explorador/espaco/oficinas'
import { KidsBand } from '../../src/components/kids/kids-band'
import { AltoDaPagina } from '../../src/components/kids/moldura/alto-da-pagina'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import { RoomBuilder } from '../../src/components/kids/room/room-builder'

/** As oficinas, o quarto e o personagem do Explorador: `?tela=<nome>`. */
const tela = new URLSearchParams(location.search).get('tela') ?? 'oficinas'
const EU = '33333333-3333-4333-8333-333333333333'
const nada = () => {}

/** O BFF falso da página: a casa e o personagem, só na memória. */
const cenario = new URLSearchParams(location.search).get('cenario')
const casa = {
  house: createMoradaHouse(),
  revision: 0,
  owned: Object.keys(MORADA_CATALOG.pieces).filter((id) => id.startsWith('trophy/')),
}
let moedas = cenario === 'sem-moedas' ? 5 : 250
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

const TELAS: Record<string, () => ReactNode> = {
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
