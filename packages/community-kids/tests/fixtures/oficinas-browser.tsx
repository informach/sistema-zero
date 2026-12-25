import { isAgeBand } from '@sistemazero/core/age-bands'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { KidsBand } from '../../src/components/kids/kids-band'
import { EstadosDaFaixaKids } from '../../src/components/kids/moldura/estados-da-faixa-kids'
import { Oficinas } from '../../src/components/kids/oficinas/oficinas'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import { agenda, DIA, encontro } from './oficinas-de-mentira'

/**
 * As oficinas nas sete faixas, sozinhas: `?faixa=<faixa>&tela=<agenda>&cena=<cheia|…>`. As telas são
 * as do app; os encontros e o BFF são de mentira.
 */
const params = new URLSearchParams(location.search)
const tela = params.get('tela') ?? 'agenda'
const cena = params.get('cena') ?? 'cheia'
const pedida = params.get('faixa')
const faixa = isAgeBand(pedida) ? pedida : 'explorador'
const EU = '33333333-3333-4333-8333-333333333333'

const AGENDA = [
  encontro('aberto', -5 * 60_000, { title: 'Vamos fazer um robô', occurrenceState: 'live' }),
  encontro('missao', 3 * DIA, { title: 'O robô ganha uma missão' }),
  encontro('som', 5 * DIA, { title: 'Som e luz no jogo', occurrenceState: 'cancelled' }),
  encontro('camadas', -7 * DIA, {
    title: 'Um cenário em camadas',
    occurrenceState: 'ended',
    recordingPublished: true,
  }),
  encontro('regra', -DIA, { title: 'Primeira regra do jogo', occurrenceState: 'ended' }),
]

const fetchDaPagina = window.fetch.bind(window)
window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = new URL(input instanceof Request ? input.url : String(input), location.href)
  if (url.pathname === '/api/live/catalog')
    return cena === 'falha'
      ? Response.json({}, { status: 503 })
      : Response.json(
          agenda(...(cena === 'vazia' ? [] : cena === 'marcada' ? AGENDA.slice(1) : AGENDA)),
        )
  if (url.pathname.startsWith('/api/')) return Response.json({ ok: true })
  return fetchDaPagina(input, init)
}) as typeof window.fetch

const TELAS: Record<string, () => ReactNode> = {
  agenda: () => (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <Oficinas viewerId={EU} />
    </KidsBand>
  ),
}
const montar = TELAS[tela]
if (!montar) throw Error(`Tela desconhecida: ${tela}`)

const router = {
  bfcacheId: 'oficinas-qa',
  back() {},
  forward() {},
  refresh() {},
  hmrRefresh() {},
  push() {},
  replace() {},
  prefetch() {},
}
const raiz = document.getElementById('root')
if (!raiz) throw Error('Falta a raiz da prova das Oficinas.')
// A faixa na raiz, como o menu faz no app: o CSS comum das faixas depende dela.
document.documentElement.dataset.szFaixaPlataforma = faixa

createRoot(raiz).render(
  <PecasDoKids>
    <AppRouterContext.Provider value={router}>
      <PlatformSupports band={faixa} viewerId={EU} readOnly={false}>
        {/* Na agenda, o lugar do menu lateral no computador; a sala é uma tela sem menu. */}
        <main
          data-sz-pagina
          data-tela={tela}
          className={`min-h-dvh bg-background ${tela === 'agenda' ? 'lg:pl-[17.5rem]' : ''}`}
        >
          <EstadosDaFaixaKids>{montar()}</EstadosDaFaixaKids>
        </main>
      </PlatformSupports>
    </AppRouterContext.Provider>
  </PecasDoKids>,
)
