import '../e2e/fixtures/edisvg-process.js'
import { isAgeBand } from '@sistemazero/core/age-bands'
import { ProjetoDoKids } from '@sistemazero/member-shell/components/live/kids/projeto'
import { LiveContinuedCreation } from '@sistemazero/member-shell/components/live/live-continued-creation'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { LiveRoomClient } from '../../src/app/(app)/oficinas/aulas/[id]/live-room-client'
import { FocusModeProvider } from '../../src/components/kids/focus-mode'
import { KidsBand } from '../../src/components/kids/kids-band'
import { AltoDaPagina } from '../../src/components/kids/moldura/alto-da-pagina'
import { EstadosDaFaixaKids } from '../../src/components/kids/moldura/estados-da-faixa-kids'
import { Numeros } from '../../src/components/kids/moldura/numeros'
import { voltarPara } from '../../src/components/kids/nav'
import { Oficinas } from '../../src/components/kids/oficinas/oficinas'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import { contaDe } from './conta-do-menu'
import { agenda, DIA, encontro } from './oficinas-de-mentira'
import { PaginaComMenu } from './pagina-com-menu'
import { type CenaDoProjeto, PROJETO } from './projeto-de-mentira'
import { AULA, type CenaDaSala, CRIANCA, sala } from './sala-de-mentira'
import { transmitirNaProva } from './video-da-oficina'

/**
 * As oficinas nas sete faixas, sozinhas: `?faixa=<faixa>&tela=<agenda|sala|projeto>&cena=<cheia|…>`. As telas
 * são as do app; os encontros, a sala e o BFF são de mentira. Na sala, a cena `caiu` abre a chamada e
 * depois deixa de responder.
 */
const params = new URLSearchParams(location.search)
const tela = params.get('tela') ?? 'agenda'
const cena = params.get('cena') ?? 'cheia'
const pedida = params.get('faixa')
const faixa = isAgeBand(pedida) ? pedida : 'explorador'

const AGENDA = [
  encontro('aberto', -5 * 60_000, { title: 'Vamos fazer um robô', occurrenceState: 'live' }),
  encontro('missao-2', 3 * DIA, { title: 'O robô ganha uma missão' }),
  encontro('som', 5 * DIA, { title: 'Som e luz no jogo', occurrenceState: 'cancelled' }),
  encontro('camadas', -7 * DIA, {
    title: 'Um cenário em camadas',
    occurrenceState: 'ended',
    recordingPublished: true,
  }),
  encontro('regra', -DIA, { title: 'Primeira regra do jogo', occurrenceState: 'ended' }),
]

// Nas pranchas a Faísca vê o encontro de amanhã. As outras faixas veem a sala abrindo.
const proposta = [
  faixa === 'faisca'
    ? encontro('amanha', DIA, { title: 'Vamos fazer um robô!' })
    : encontro('abrindo', 5 * 60_000, { title: 'Vamos fazer um robô', occurrenceState: 'lobby' }),
  ...AGENDA.slice(1),
]

if (cena === 'video') transmitirNaProva()
const cenaDaSala = (
  cena === 'caiu' || cena === 'video' || cena === 'encerrou-na-chamada' ? 'aberta' : cena
) as CenaDaSala
let aparelho: string | undefined
let entrouEm = 0
let encerrou = false

const fetchDaPagina = window.fetch.bind(window)
window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = new URL(input instanceof Request ? input.url : String(input), location.href)
  if (url.pathname === '/api/live/catalog')
    return cena === 'falha'
      ? Response.json({}, { status: 503 })
      : Response.json(
          agenda(
            ...(cena === 'vazia'
              ? []
              : cena === 'marcada'
                ? AGENDA.slice(1)
                : cena === 'proposta'
                  ? proposta
                  : AGENDA),
          ),
        )
  if (url.pathname.startsWith('/api/live/courses/')) return Response.json(AULA)
  // A professora encerra entre a entrada e o primeiro sinal de presença.
  if (cena === 'encerrou-na-chamada' && url.pathname.endsWith('/heartbeat')) {
    encerrou = true
    return Response.json(
      { error: { code: 'LIVE_CONFLICT', message: 'Este encontro já terminou.' } },
      { status: 409 },
    )
  }
  if (/^\/api\/live\/sessions\/[^/]+$/.test(url.pathname)) {
    if (cena === 'caiu' && entrouEm && Date.now() - entrouEm > 1500)
      return Response.json({ error: { message: 'A conexão caiu.' } }, { status: 503 })
    const room = sala(encerrou ? 'terminou' : cenaDaSala, aparelho)
    // A professora avança uma parte com a turma já na sala.
    if (cena === 'aberta' && location.hash === '#placar' && room.occurrence)
      return Response.json({
        ...room,
        occurrence: {
          ...room.occurrence,
          sections: { openedIds: ['partida', 'chave', 'placar'], currentId: 'placar' },
        },
      })
    return Response.json(room)
  }
  if (url.pathname.endsWith('/join')) {
    aparelho = JSON.parse(String(init?.body)).deviceId
    entrouEm = Date.now()
  }
  if (url.pathname.endsWith('/recording'))
    return Response.json({
      url: '/gravacao.mp4',
      version: 1,
      expiresAt: new Date(Date.now() + DIA),
    })
  if (url.pathname.startsWith('/api/live/workspaces/'))
    return Response.json({ error: { message: 'Confira a internet.' } }, { status: 503 })
  if (url.pathname.startsWith('/api/')) return Response.json({ ok: true })
  return fetchDaPagina(input, init)
}) as typeof window.fetch

const TELAS: Record<string, () => ReactNode> = {
  agenda: () => (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <Oficinas
        viewerId={CRIANCA}
        numeros={<Numeros dados={contaDe(faixa).gamification} no="pagina" />}
      />
    </KidsBand>
  ),
  // O projeto depois do encontro; `nao` é o projeto que não veio.
  projeto: () => (
    <KidsBand tone="creme" larga innerClassName="flex flex-col gap-(--fx-vao)">
      <AltoDaPagina
        titulo="Meu projeto da oficina"
        frase="Continue criando no mesmo projeto que você começou com a turma."
        fala={['Meu projeto da oficina']}
        voltar={voltarPara('/criar')}
      />
      {cena === 'nao' ? (
        <LiveContinuedCreation workspaceId="missao" />
      ) : (
        <ProjetoDoKids {...PROJETO[cena as CenaDoProjeto]} />
      )}
    </KidsBand>
  ),
  sala: () => (
    <LiveRoomClient
      sessionId="missao"
      initialRoom={sala(cenaDaSala)}
      initialLesson={AULA}
      viewerId={CRIANCA}
      viewerWatermark={null}
      lessonDraftsEnabled={false}
      helpRequests
      voiceInput={false}
      faixa={faixa}
    />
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
      <PathnameContext.Provider value={tela === 'sala' ? '/oficinas/aulas/missao' : '/oficinas'}>
        <PlatformSupports band={faixa} viewerId={CRIANCA} readOnly={false}>
          {tela === 'agenda' || tela === 'sala' ? (
            <SearchParamsContext.Provider value={params}>
              <PaginaComMenu
                tela={tela}
                faixa={faixa}
                viewerId={CRIANCA}
                caminho={tela === 'sala' ? '/oficinas/aulas/missao' : '/oficinas'}
              >
                <EstadosDaFaixaKids>{montar()}</EstadosDaFaixaKids>
              </PaginaComMenu>
            </SearchParamsContext.Provider>
          ) : (
            <FocusModeProvider viewerId={CRIANCA}>
              <main data-sz-pagina data-tela={tela} className="min-h-dvh bg-background">
                <EstadosDaFaixaKids>{montar()}</EstadosDaFaixaKids>
              </main>
            </FocusModeProvider>
          )}
        </PlatformSupports>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  </PecasDoKids>,
)
