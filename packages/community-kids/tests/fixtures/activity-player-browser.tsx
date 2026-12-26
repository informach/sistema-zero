import { ActivityPlayer } from '@sistemazero/member-shell/components/activity-library/activity-player'
import { createActivityPlayerApi } from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import { playerView } from './activity-player-view'
import { naTela } from './atividade-na-tela'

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
      <button
        type="button"
        className="underline"
        onClick={() => onRevision({ revision: 1, sha256: 'x', text: PROJECT } as never)}
      >
        Salvar mudança
      </button>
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
  return (
    <AppRouterContext.Provider value={router as never}>
      <main className="flex min-h-dvh flex-col">
        <ActivityPlayer
          atividade={{ ...naTela, falar: { viewerId: null } }}
          initial={playerView()}
          api={api}
          workspace={FakeWorkspace as never}
          playStage={FakePlay}
        />
      </main>
    </AppRouterContext.Provider>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  <PecasDoKids>
    <Fixture />
  </PecasDoKids>,
)
