import { type AgeBand, AgeBandSchema } from '@sistemazero/core/age-bands'
import { emptyPensaBoard } from '@sistemazero/core/pensa'
import { LessonPlayerProvider } from '@sistemazero/member-shell/components/lesson-player-context'
import { CreatorLessonBlocks } from '@sistemazero/member-shell/components/lesson-ui/blocks'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'

const query = new URLSearchParams(location.search)
const firstBand = AgeBandSchema.parse(query.get('band'))
const preview = query.get('preview') === '1'
const viewers = [
  '11111111-1111-4111-8111-111111111111',
  '22222222-2222-4222-8222-222222222222',
] as const
const blocks = [
  '33333333-3333-4333-8333-333333333333',
  '44444444-4444-4444-8444-444444444444',
] as const
function Fixture() {
  const [band, setBand] = useState<AgeBand>(firstBand)
  const [viewer, setViewer] = useState<0 | 1>(0)
  const [block, setBlock] = useState<0 | 1>(0)
  document.documentElement.dataset.band = band
  return (
    <main className="mx-auto max-w-6xl space-y-4 p-3">
      <h1 className="sz-display text-2xl">Quadro de ideias na aula</h1>
      <nav className="flex flex-wrap gap-3" aria-label="Controles da prova isolada">
        <button onClick={() => setBand(band === 'construtor' ? 'inventor' : 'construtor')}>
          Trocar faixa
        </button>
        <button onClick={() => setViewer(viewer === 0 ? 1 : 0)}>Trocar aluno</button>
        <button onClick={() => setBlock(block === 0 ? 1 : 0)}>Trocar bloco</button>
      </nav>
      <LessonPlayerProvider
        value={{
          lessonId: '55555555-5555-4555-8555-555555555555',
          courseSlug: 'prova-isolada',
          viewerId: preview ? null : viewers[viewer],
          creatorBand: band,
          creatorPreferencesReadOnly: preview,
          viewerWatermark: null,
          initialPositionSeconds: null,
        }}
      >
        <CreatorLessonBlocks
          blocks={[
            {
              id: blocks[block]!,
              kind: 'pensa',
              sortOrder: 0,
              blockRevision: 'a'.repeat(32),
              content: {
                kind: 'pensa',
                initialBoard: { ...emptyPensaBoard(), title: 'Modelo da aula' },
              },
            },
          ]}
        />
      </LessonPlayerProvider>
    </main>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz ausente')
createRoot(root).render(
  <PecasDoKids>
    <Fixture />
  </PecasDoKids>,
)
