import { isAgeBand } from '@sistemazero/core/age-bands'
import { ActivityPlayer } from '@sistemazero/member-shell/components/activity-library/activity-player'
import { createActivityPlayerApi } from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import { Botao, PecasDoKids } from '@sistemazero/ui/kids'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import { FamiliaNaFaixa } from '../../src/components/kids/moldura/familia-na-faixa'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import { PLAYER_IDS, playerView } from './activity-player-view'
import { naTela } from './atividade-na-tela'
import { PaginaComMenu } from './pagina-com-menu'

const params = new URLSearchParams(location.search)
const faixa = params.get('faixa')
if (isAgeBand(faixa)) document.documentElement.dataset.szFaixaPlataforma = faixa
const router = {
  back() {},
  forward() {},
  refresh() {},
  push() {},
  replace() {},
  prefetch() {},
}
const PROJECT = JSON.stringify({
  blocksState: { blocks: { blocks: [{ type: 'sz_frame_start' }] } },
})

/**
 * Dublês rotulados do construir e do jogar: o Estúdio e o player isolado são os mesmos das aulas,
 * cobertos pelas provas deles. Aqui a prova é o player da atividade (etapas, estados, corpos).
 */
function FakeWorkspace({ onRevision }: { onRevision: (saved: never) => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 p-4">
      <p>Editor do Estúdio (dublê da prova)</p>
      <Botao
        papel="outro"
        onClick={() => onRevision({ revision: 1, sha256: 'x', text: PROJECT } as never)}
      >
        Salvar mudança
      </Botao>
    </div>
  )
}
function FakePlay({ title }: { title: string }) {
  return (
    <div className="grid aspect-video place-items-center rounded-2xl bg-(--sz-ground)">
      Jogo: {title}
    </div>
  )
}

function Fixture() {
  const api = useMemo(() => createActivityPlayerApi('/api/bibliotecas'), [])
  const doMapa = isAgeBand(faixa)
  const player = (
    <ActivityPlayer
      atividade={{
        ...naTela,
        ...(doMapa ? { faixa, voltar: { label: 'Voltar ao mapa' } } : {}),
        falar: { viewerId: null },
      }}
      initial={playerView()}
      api={api}
      workspace={FakeWorkspace as never}
      playStage={FakePlay}
    />
  )
  return (
    <AppRouterContext.Provider value={router as never}>
      {doMapa ? (
        <PlatformSupports band={faixa} viewerId={PLAYER_IDS.profile} readOnly>
          <PaginaComMenu
            tela="trilhas"
            caminho="/bibliotecas"
            faixa={faixa}
            viewerId={PLAYER_IDS.profile}
          >
            {player}
          </PaginaComMenu>
        </PlatformSupports>
      ) : (
        <main className="flex min-h-dvh flex-col">{player}</main>
      )}
    </AppRouterContext.Provider>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  <PecasDoKids familia={(cena) => <FamiliaNaFaixa cena={cena} />}>
    <Fixture />
  </PecasDoKids>,
)
