import { AGE_BAND_DEFINITIONS, AgeBandSchema } from '@sistemazero/core/age-bands'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { Aprender } from '../../src/components/kids/aprender/tela'
import { DoMeuJeito, DoMeuJeitoNaFaisca } from '../../src/components/kids/espaco/do-meu-jeito'
import { FocusModeProvider } from '../../src/components/kids/focus-mode'
import { Inicio } from '../../src/components/kids/inicio/tela'
import type { ContaDoMenu } from '../../src/components/kids/moldura/menu-da-conta'
import { BarraDoCelular, TopoDoCelular } from '../../src/components/kids/moldura/menu-do-celular'
import { MenuLateral } from '../../src/components/kids/moldura/menu-lateral'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import { KidsTeacherUnreadProvider } from '../../src/components/kids/teacher-unread-provider'
import { Trilha } from '../../src/components/kids/trilha/tela'
import { bandName, nomeCurtoDaTrilha } from '../../src/lib/band-tracks'
import { rotuloDaTrilha } from '../../src/lib/trilha'
import type { GamificationMeView, SessionUserWithAvatar } from '../../src/lib/types'
import { CompletionFixture, FEITOS, LessonNavigationFixture } from './faisca-lesson-navigation'
import { dadosDoAprender, dadosDoInicio, EU, trilhaDe } from './jornada-dados'

// Real UI and presentation models; controlled transport/Next navigation are visual boundaries only.
// This fixture does not prove Auth, BFF, database authorization or deployed application readiness.
// Native anchor navigation retains the fixture persona, which production resolves from its session.
const params = new URLSearchParams(location.search)
const band = AgeBandSchema.parse(params.get('band') ?? sessionStorage.getItem('visual-band'))
sessionStorage.setItem('visual-band', band)
const user: SessionUserWithAvatar = {
  id: EU,
  email: '',
  firstName: 'Lia',
  lastName: '',
  role: 'customer',
  status: 'active',
  activeProfile: { accountId: '22222222-2222-4222-8222-222222222222', name: 'Lia' },
  avatarUrl: null,
}
const conta: ContaDoMenu = {
  user,
  gamification: {
    xp: 640,
    streak: { current: 5, best: 9, activeToday: true },
    badges: [],
    level: null,
    coins: { balance: 120, unlimited: false },
  } as unknown as GamificationMeView,
  familiaHref: 'https://familia.example/minha-familia',
  faixaNome: AGE_BAND_DEFINITIONS[band].defaultName,
  faixa: band,
}
function navigate(href: string) {
  const next = new URL(href, location.origin)
  next.searchParams.set('band', band)
  location.assign(next)
}
const router = {
  bfcacheId: 'kids-platform-qa',
  back: () => history.back(),
  forward: () => history.forward(),
  refresh: () => location.reload(),
  hmrRefresh() {},
  push: navigate,
  replace: navigate,
  prefetch() {},
}

const trilha = trilhaDe(band, 'cheia')
const JeitoDaFaixa = band === 'faisca' ? DoMeuJeitoNaFaisca : DoMeuJeito
const LUGARES: Record<string, () => ReactNode> = {
  '/': () => (
    <Inicio {...dadosDoInicio(band, 'cheia')} numeros={null} avatar={null} temaDoMes={null} />
  ),
  '/trilhas': () => <Aprender {...dadosDoAprender(band, 'cheia')} numeros={null} />,
  '/trilha': () => (
    <Trilha
      track={trilha}
      nome={nomeCurtoDaTrilha(trilha.name)}
      rotulo={rotuloDaTrilha(band, bandName(band, null))}
      faixa={band}
      nivelPara={band}
      viewerId={EU}
      vista="path"
      readOnly={false}
      desafio={null}
      xpDaTrilha={100}
    />
  ),
  '/perfil': () => <JeitoDaFaixa viewerId={EU} paleta={null} />,
  '/aula-player': () => <LessonNavigationFixture viewerId={EU} band={band} />,
  '/aula-fim': () => <CompletionFixture band={band} feitos={FEITOS} />,
}
const lugar = LUGARES[location.pathname]
if (!lugar) throw Error(`Lugar desconhecido: ${location.pathname}`)

const root = document.getElementById('root')
if (!root) throw Error('Missing visual qualification root')
createRoot(root).render(
  <PecasDoKids>
    <AppRouterContext.Provider value={router}>
      <PathnameContext.Provider value={location.pathname}>
        <PlatformSupports viewerId={EU} band={band} readOnly={false}>
          <KidsTeacherUnreadProvider viewerId={EU}>
            <FocusModeProvider viewerId={EU}>
              <div className="kids-shell-row flex min-h-screen">
                <MenuLateral conta={conta} arquipelagoLiberado={params.has('game')} />
                <div className="min-w-0 flex-1">
                  <TopoDoCelular conta={conta} />
                  <main
                    data-sz-pagina
                    data-ready="true"
                    className="mx-auto flex max-w-(--kids-content-width) flex-col gap-(--fx-vao) px-(--fx-margem) pt-6 pb-28"
                  >
                    {lugar()}
                  </main>
                  <BarraDoCelular faixa={band} arquipelagoLiberado={params.has('game')} />
                </div>
              </div>
            </FocusModeProvider>
          </KidsTeacherUnreadProvider>
        </PlatformSupports>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  </PecasDoKids>,
)
