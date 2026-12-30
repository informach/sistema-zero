import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import type { ActivityPlayerApi } from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { LibraryActivities } from '../../src/app/(app)/bibliotecas/[libraryId]/library-activities'
import { vila } from '../../src/components/kids/computacao/catalogo'
import { ehSimuladoDoExplorador } from '../../src/components/kids/explorador/simulado'
import { EstadosDaFaixaKids } from '../../src/components/kids/moldura/estados-da-faixa-kids'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import { SimuladoNaFicha, SimuladoNaTentativa } from '../../src/components/kids/simulado/tela'

/**
 * As bibliotecas do Explorador, sozinhas: `?tela=mapa&biblioteca=<uuid>[&trilha=<uuid>]` (os
 * mapas) e `?tela=ficha|tentativa|entregue` (o simulado de Computação). O menu, o alto e a barra
 * de baixo são só caixas do tamanho certo.
 */
const params = new URLSearchParams(location.search)
const tela = params.get('tela') ?? 'mapa'
const router = {
  bfcacheId: 'bibliotecas-qa',
  back() {},
  forward() {},
  refresh() {},
  hmrRefresh() {},
  push(_destino: string) {},
  replace() {},
  prefetch() {},
}

function apiDaProva(inicial: ActivityPlayerView): ActivityPlayerApi {
  let version = inicial.attempt.version
  const responder = async () => {
    version += 1
    return { ...inicial, attempt: { ...inicial.attempt, state: 'in_progress', version } }
  }
  return new Proxy({}, { get: () => responder }) as ActivityPlayerApi
}

async function telaDoSimulado() {
  const views = (await (await fetch('/api/prova/simulado')).json()) as {
    aberta: ActivityPlayerView
    entregue: ActivityPlayerView
  }
  if (!ehSimuladoDoExplorador(views.aberta.content))
    throw Error('O simulado de Computação não foi reconhecido.')
  if (tela === 'ficha')
    return (
      <SimuladoNaFicha
        faixa="explorador"
        content={views.aberta.content}
        acao={{ rotulo: 'Começar', onClick: () => router.push('comecar') }}
        mensagem={null}
        back="/trilhas"
      />
    )
  const initial = tela === 'entregue' ? views.entregue : views.aberta
  return (
    <SimuladoNaTentativa
      faixa="explorador"
      initial={initial}
      api={apiDaProva(initial)}
      back="/"
      pularAbertura
    />
  )
}

const conteudo =
  tela === 'mapa' ? (
    <LibraryActivities
      roteiro={
        params.has('antecipar')
          ? { nivel: 'explorador-basico', paradas: vila.map((nome) => ({ nome })) }
          : undefined
      }
      subjectKey="11111111-1111-4111-8111-111111111111"
      libraryId={params.get('biblioteca') ?? ''}
      trilhaId={params.get('trilha') ?? undefined}
    />
  ) : (
    await telaDoSimulado()
  )

const root = document.getElementById('root')
if (!root) throw Error('Missing visual qualification root')
// A faixa na raiz, como o menu faz no app: o CSS comum das faixas depende dela.
document.documentElement.dataset.szFaixaPlataforma = 'explorador'

createRoot(root).render(
  <PecasDoKids>
    <AppRouterContext.Provider value={router}>
      <PlatformSupports band="explorador" viewerId="11111111-1111-4111-8111-111111111111" readOnly>
        <div className="kids-shell-row flex min-h-dvh">
          <nav aria-label="Menu" className="w-(--fx-menu) shrink-0 bg-[#0f1a33] max-lg:hidden" />
          <div className="flex min-w-0 flex-1 flex-col">
            <div data-topo className="h-(--kids-topo) shrink-0 bg-[#0f1a33] lg:hidden" />
            <main
              id="main-content"
              data-sz-pagina=""
              className="flex w-full flex-1 flex-col pb-(--kids-barra)"
            >
              <EstadosDaFaixaKids>{conteudo}</EstadosDaFaixaKids>
            </main>
            <div
              data-barra
              className="fixed inset-x-0 bottom-0 h-(--kids-barra) bg-[#0f1a33] lg:hidden"
            />
          </div>
        </div>
      </PlatformSupports>
    </AppRouterContext.Provider>
  </PecasDoKids>,
)
