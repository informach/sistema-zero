import type { AgeBand } from '@sistemazero/core/age-bands'
import { LessonPlayerProvider } from '@sistemazero/member-shell/components/lesson-player-context'
import { LessonSections } from '@sistemazero/member-shell/components/lesson-sections'
import type { LessonDetailView } from '@sistemazero/member-shell/lib/types'
import { useState } from 'react'
import { FimDaAula } from '../../src/components/kids/aula/fim'
import { RespostaDoProjeto } from '../../src/components/kids/aula/resposta'
import { KidsLessonCopy } from '../../src/components/kids/kids-lesson-copy'
import { FaixaDaAula } from '../../src/components/kids/moldura/faixa'

const lesson: LessonDetailView = {
  id: 'faisca-navigation',
  slug: 'aula',
  courseSlug: 'curso',
  moduleId: 'unit',
  title: 'Aula da navegação',
  completed: false,
  positionSeconds: null,
  estimatedMinutes: null,
  attachments: [],
  blocks: [],
  sections: [
    { id: 'first', title: 'Preparar', externalTool: null, blockIds: [], workspaceBlockId: null },
    { id: 'second', title: 'Melhorar', externalTool: null, blockIds: [], workspaceBlockId: null },
  ],
}

/** Player real com resultado/transportes controlados; não qualifica avaliação nem autorização. */
export function LessonNavigationFixture({ viewerId, band }: { viewerId: string; band: AgeBand }) {
  const [feedback, setFeedback] = useState(false)
  const [ready, setReady] = useState(false)
  const [completed, setCompleted] = useState(false)
  return (
    <LessonPlayerProvider
      value={{
        lessonId: lesson.id,
        courseSlug: lesson.courseSlug,
        viewerId,
        viewerWatermark: null,
        initialPositionSeconds: null,
        creatorBand: band,
      }}
    >
      <KidsLessonCopy>
        <button type="button" onClick={() => setFeedback(true)}>
          Mostrar resultado
        </button>
        <label>
          <input
            type="checkbox"
            checked={ready}
            onChange={(event) => setReady(event.target.checked)}
          />
          Permitir concluir na prova
        </label>
        {completed ? <p role="status">Aula concluída pela ação real</p> : null}
        <LessonSections
          lesson={lesson}
          immersive
          kids
          renderBlocks={() => null}
          onSectionChange={() => setFeedback(false)}
          completionAction={
            <button
              type="button"
              disabled={!ready || completed}
              onClick={() => {
                setCompleted(true)
                setFeedback(false)
              }}
            >
              Concluir aula
            </button>
          }
          renderFeedback={(forwardAction) =>
            feedback ? (
              <div data-testid="resposta-faixa">
                <FaixaDaAula band={band}>
                  <RespostaDoProjeto
                    resposta={{ passed: true, objectives: [] }}
                    onFechar={() => setFeedback(false)}
                    seguir={forwardAction}
                  />
                </FaixaDaAula>
              </div>
            ) : null
          }
        />
      </KidsLessonCopy>
    </LessonPlayerProvider>
  )
}

/** O fim da aula aberto por um botão, para a prova medir foco, camada e tamanho. */
export function CompletionFixture({ band, feitos }: { band: AgeBand; feitos: string[] }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Comemorar conclusão
      </button>
      {open ? (
        <FaixaDaAula band={band}>
          <FimDaAula
            aula="Duas soluções"
            curso={{ href: '/curso', titulo: 'Meu jogo' }}
            ganhos={null}
            mostrarDias={false}
            mostrarLiga
            previsoes={null}
            casos={null}
            investigacao={null}
            feitos={feitos}
            conte={null}
            jogo={null}
            faltaPublicar={false}
            progresso={50}
            proximaHref={band === 'arquiteto' ? null : '/curso'}
            depois={null}
            onFechar={() => setOpen(false)}
          />
        </FaixaDaAula>
      ) : null}
    </>
  )
}

/** O tanto de texto que "O que você fez" costuma ter. */
export const FEITOS = [
  'O gato chegou até a estrela',
  'Usou os blocos para pular e voltar',
  'Conferiu o resultado do projeto com calma',
]
