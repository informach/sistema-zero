import type { AgeBand } from '@sistemazero/core/age-bands'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { LibraryActivities } from '../../src/app/(app)/bibliotecas/[libraryId]/library-activities'
import { ActivitySheet } from '../../src/app/(app)/bibliotecas/atividade/[activityId]/activity-sheet'
import { AttemptPlayer } from '../../src/app/(app)/bibliotecas/tentativa/[attemptId]/attempt-player'
import { PlatformSupports } from '../../src/components/kids/platform-supports'

/** As telas reais do Kids pelo endereço de sempre; a faixa vem em `?faixa=` e fica na aba. */
const params = new URLSearchParams(location.search)
const faixa = (params.get('faixa') ?? sessionStorage.getItem('sz-qa-faixa') ?? 'faisca') as AgeBand
sessionStorage.setItem('sz-qa-faixa', faixa)
const ir = (href: string) => location.assign(href)
const router = {
  bfcacheId: 'bancada',
  back: () => history.back(),
  forward: () => history.forward(),
  refresh() {},
  hmrRefresh() {},
  push: ir,
  replace: ir,
  prefetch() {},
}
// O Link do Next precisa do roteador do app: aqui, todo endereço interno abre a página de novo.
addEventListener(
  'click',
  (evento) => {
    const link = (evento.target as Element | null)?.closest?.('a[href^="/"]')
    if (!link || evento.defaultPrevented) return
    evento.preventDefault()
    evento.stopPropagation()
    ir(link.getAttribute('href') ?? '/')
  },
  true,
)

const VIEWER = '11111111-1111-4111-8111-111111111111'
const [, area, segundo, terceiro] = location.pathname.split('/')
const rodada = params.get('rodada')
const de = params.get('de') ?? undefined
const tela =
  area !== 'bibliotecas' ? (
    <p>Fora da bancada: {location.pathname}</p>
  ) : segundo === 'tentativa' ? (
    <AttemptPlayer
      attemptId={terceiro ?? ''}
      level={rodada && /^[123]$/.test(rodada) ? Number(rodada) - 1 : undefined}
      from={de}
      viewerId={VIEWER}
      gravarFala={false}
    />
  ) : segundo === 'atividade' ? (
    <ActivitySheet
      subjectKey={VIEWER}
      activityId={terceiro ?? ''}
      revisionId={params.get('revisao') ?? ''}
      libraryId={params.get('biblioteca') ?? ''}
      from={de}
    />
  ) : (
    <LibraryActivities
      subjectKey={VIEWER}
      libraryId={segundo ?? ''}
      jogo={params.get('jogo') ? Number(params.get('jogo')) : null}
      trilhaId={params.get('trilha') ?? undefined}
    />
  )
const root = document.getElementById('root')
if (!root) throw Error('Sem raiz.')
document.documentElement.dataset.szFaixaPlataforma = faixa
createRoot(root).render(
  <AppRouterContext.Provider value={router as never}>
    <PathnameContext.Provider value={location.pathname}>
      <PlatformSupports band={faixa} viewerId={VIEWER} readOnly>
        <main id="main-content" data-sz-pagina className="flex min-h-dvh flex-col bg-background">
          {tela}
        </main>
      </PlatformSupports>
    </PathnameContext.Provider>
  </AppRouterContext.Provider>,
)
