import { LessonPlayerProvider } from '@sistemazero/member-shell/components/lesson-player-context'
import { LessonSections } from '@sistemazero/member-shell/components/lesson-sections'
import type { LessonDetailView } from '@sistemazero/member-shell/lib/types'
import { useState } from 'react'
import { ArquitetoAulaConcluida } from '../../src/components/kids/arquiteto/arquiteto-aula'
import { ConstrutorRespostaFaixa } from '../../src/components/kids/construtor/construtor-aula'
import {
  FaiscaAulaConcluida,
  FaiscaRespostaFaixa,
} from '../../src/components/kids/faisca/faisca-aula'
import { KidsLessonCopy } from '../../src/components/kids/kids-lesson-copy'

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
export function LessonNavigationFixture({
  viewerId,
  feedbackVariant,
}: {
  viewerId: string
  feedbackVariant: 'faisca' | 'construtor'
}) {
  const Feedback = feedbackVariant === 'construtor' ? ConstrutorRespostaFaixa : FaiscaRespostaFaixa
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
                <Feedback
                  resposta={{ passed: true, objectives: [] }}
                  onFechar={() => setFeedback(false)}
                  continuationAction={forwardAction}
                />
              </div>
            ) : null
          }
        />
      </KidsLessonCopy>
    </LessonPlayerProvider>
  )
}

export function FaiscaCompletionFixture() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Comemorar conclusão
      </button>
      {open ? (
        <FaiscaAulaConcluida
          feitos={[
            'O gato chegou até a estrela',
            'Usou os blocos para pular e voltar',
            'Conferiu o resultado do projeto com calma',
          ]}
          proximaHref="/curso"
          cursoHref="/curso"
          onFechar={() => setOpen(false)}
        />
      ) : null}
    </>
  )
}

export function ArquitetoCompletionFixture() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Comemorar conclusão Arquiteto
      </button>
      {open ? (
        <ArquitetoAulaConcluida
          aula="Duas soluções"
          curso="Meu jogo"
          ganhos={null}
          mostrarDias={false}
          mostrarLiga
          feitos={[]}
          publicacaoPendente={false}
          proximaHref={null}
          cursoHref="/curso"
          onFechar={() => setOpen(false)}
        />
      ) : null}
    </>
  )
}
