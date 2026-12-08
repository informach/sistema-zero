import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { ActivityPlayer } from '@sistemazero/member-shell/components/activity-library/activity-player'
import { createActivityPlayerApi } from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'

const api = createActivityPlayerApi('/__preview')
const unused = () => null

/** Ensaio local: usa o player e o CSS reais. Nenhuma chamada ao ambiente publicado. */
function Preview() {
  const [initial, setInitial] = useState<ActivityPlayerView | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    fetch(`/__preview/initial${location.search}`)
      .then(async (response) => {
        if (!response.ok) throw new Error('Não deu para abrir o modelo.')
        return response.json()
      })
      .then(setInitial)
      .catch((failure) => setError(String(failure)))
  }, [])
  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-6 p-4 sm:p-8">
      <header className="flex items-center justify-between gap-4 border-b border-border pb-4">
        <img
          src="/marca/sistema-zero-kids-horizontal-fundo-claro.svg"
          alt="Sistema Zero Kids"
          width={156}
          height={50}
        />
        <span className="text-sm font-semibold text-muted-foreground">Atividades</span>
      </header>
      {error ? (
        <p role="alert">{error}</p>
      ) : initial ? (
        <ActivityPlayer
          key={initial.attempt.id}
          initial={initial}
          api={api}
          workspace={unused}
          playStage={unused}
          onRestarted={() => location.reload()}
        />
      ) : (
        <p>Preparando a atividade…</p>
      )}
    </main>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('A raiz da prévia não foi encontrada.')
createRoot(root).render(<Preview />)
