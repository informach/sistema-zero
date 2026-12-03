import { ActivityPlayer } from '@sistemazero/member-shell/components/activity-library/activity-player'
import { createActivityPlayerApi } from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { PairsClient } from '../../src/app/pais/duplas/pairs-client'
import { playerView } from './activity-player-view'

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
    <div className="flex flex-col gap-2 rounded-2xl border border-border p-4">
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
  return <p className="rounded-2xl border border-border p-4">Jogo: {title}</p>
}

function Fixture() {
  const [area, setArea] = useState<'crianca' | 'pais'>('crianca')
  const api = useMemo(() => createActivityPlayerApi('/api/bibliotecas'), [])
  return (
    <AppRouterContext.Provider value={router as never}>
      <main className="mx-auto max-w-5xl space-y-6 p-4 sm:p-8">
        <div className="flex flex-wrap gap-3">
          <button type="button" className="underline" onClick={() => setArea('crianca')}>
            Área da criança
          </button>
          <button type="button" className="underline" onClick={() => setArea('pais')}>
            Área dos pais
          </button>
        </div>
        {area === 'crianca' ? (
          <ActivityPlayer
            initial={playerView()}
            api={api}
            workspace={FakeWorkspace as never}
            playStage={FakePlay}
          />
        ) : (
          <PairsClient
            kids={[
              { id: '11111111-1111-4111-8111-111111111111', name: 'Lua' },
              { id: '22222222-2222-4222-8222-222222222222', name: 'Teo' },
            ]}
          />
        )}
      </main>
    </AppRouterContext.Provider>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)
