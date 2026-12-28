/**
 * As aulas que usam o computador, com a página de aula do Kids e o avaliador do servidor:
 * `?aula=computacao/aula-8&parte=3`, na página solta. `&feitos=2` abre com as duas primeiras
 * missões já resolvidas pelo exemplo da solução; com `&aberta=1`, falta só tocar em Conferir.
 */
import { createFaiscaGameState, type FaiscaGameConfig } from '@sistemazero/core/activity-games'
import {
  FAISCA_GAME_ANSWER_MOMENTO,
  faiscaGameAnswerKey,
  publicInteractiveBlock,
} from '@sistemazero/core/learning'
import { evaluateLearningNoServidor } from '@sistemazero/core/learning/servidor'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { useState } from 'react'
import { AltoDaAula } from '../../community-kids/src/components/kids/aula/alto'
import { KidsLessonCopy } from '../../community-kids/src/components/kids/kids-lesson-copy'
import { MainContainer } from '../../community-kids/src/components/kids/main-container'
import { FaixaDaAula } from '../../community-kids/src/components/kids/moldura/faixa'
import {
  type LearningExecutionAdapter,
  LearningExecutionProvider,
} from '../src/components/learning-execution-context'
import { LessonPlayerProvider } from '../src/components/lesson-player-context'
import { LessonSections } from '../src/components/lesson-sections'
import type { LessonDetailView } from '../src/lib/types'

export interface AulaDaAmostra {
  aula: string
  faixa: string
  /** A parte em que a atividade mora. Sem ela, a última. */
  parte?: number
  title: string
  blocks: {
    key: string
    content?: {
      kind: string
      activity?: {
        momentos: {
          interaction: { config: FaiscaGameConfig; solution: { example: [string, string][] } }
        }[]
      }
    }
  }[]
  sections: { key: string; title: string; blockKeys: string[] }[]
}
const VISUAL: Record<string, string> = {
  faisca: 'faisca',
  explorador: 'explorador',
  construtor: 'construtor',
}

export function PaginaDaAula({
  amostra,
  parte,
  feitos,
  aberta,
}: {
  amostra: AulaDaAmostra
  parte: number
  feitos: number
  aberta: boolean
}) {
  const { faixa } = amostra
  const interativos = amostra.blocks.filter((b) => b.content?.kind === 'interactive')
  const aula = {
    id: amostra.aula,
    slug: 'aula',
    courseSlug: 'curso',
    moduleId: 'unidade',
    title: amostra.title,
    completed: false,
    positionSeconds: null,
    estimatedMinutes: null,
    attachments: [],
    blocks: interativos.map((b, i) => ({
      id: b.key,
      blockRevision: 'r1',
      kind: 'interactive',
      sortOrder: i,
      content: publicInteractiveBlock(b.content as never),
    })),
    sections: amostra.sections.slice(parte - 1).map((s) => ({
      id: s.key,
      title: s.title,
      externalTool: null,
      blockIds: s.blockKeys.filter((k) => interativos.some((b) => b.key === k)),
      workspaceBlockId: null,
    })),
  } as unknown as LessonDetailView
  const [execucao] = useState<LearningExecutionAdapter>(() => {
    const progresso = (blockId: string, input: object, result: unknown = null) =>
      ({
        blockId,
        attemptsCount: result ? 1 : 0,
        updatedAt: new Date().toISOString(),
        ...input,
        result,
      }) as never
    const resolvido = (blockId: string) => {
      const content = interativos.find((b) => b.key === blockId)?.content
      const momentos = content?.activity?.momentos.slice(0, feitos) ?? []
      const answers = Object.fromEntries([
        [FAISCA_GAME_ANSWER_MOMENTO, momentos.length - 1],
        ...momentos.map(({ interaction: { config, solution } }, i) => {
          const vazio = createFaiscaGameState(config)
          const play = { ...vazio.play, steps: solution.example }
          return [faiscaGameAnswerKey(i), JSON.stringify({ ...vazio, play })]
        }),
      ])
      return progresso(
        blockId,
        { revision: 'r1', answers, hintsUsed: 0, positionSeconds: null },
        aberta ? null : evaluateLearningNoServidor(content as never, answers),
      )
    }
    return {
      context: 'recorded',
      viewerId: null,
      scopeId: aula.id,
      progress: feitos ? interativos.map((b) => resolvido(b.key)) : [],
      saveProgress: async (blockId, input) => progresso(blockId, input),
      attempt: async (blockId, input) => {
        const bloco = interativos.find((b) => b.key === blockId)
        const result = evaluateLearningNoServidor(bloco?.content as never, input.answers)
        Object.assign(window, { RESULTADO: result })
        return { attempt: { result }, progress: progresso(blockId, input, result) } as never
      },
    }
  })
  return (
    <PecasDoKids>
      <LessonPlayerProvider
        value={
          {
            lessonId: aula.id,
            courseSlug: aula.courseSlug,
            viewerId: 'amostra',
            viewerWatermark: null,
            initialPositionSeconds: null,
            creatorBand: faixa,
          } as never
        }
      >
        <LearningExecutionProvider value={execucao}>
          <PathnameContext.Provider value="/cursos/curso/aulas/aula">
            <FaixaDaAula band={faixa as never}>
              <MainContainer>
                <KidsLessonCopy>
                  <div
                    className="flex min-w-0 flex-1 flex-col gap-(--fx-vao)"
                    data-band={faixa}
                    data-sz-faixa={VISUAL[faixa]}
                  >
                    <AltoDaAula
                      curso={{ href: '#curso', titulo: 'O curso' }}
                      aula={aula.title}
                      partes={amostra.sections.map((_, i) =>
                        i < parte - 1 ? 'feito' : i === parte - 1 ? 'agora' : 'depois',
                      )}
                      percentual={60}
                      estrelas={1}
                      moedas={120}
                      aulas={{ aberta: false, onAbrir: () => {} }}
                    />
                    <LessonSections
                      lesson={aula}
                      kids
                      immersive
                      renderBlocks={() => null}
                      completionAction={
                        <button type="button" className="kz-botao kz-botao--terminar" disabled>
                          Concluir aula
                        </button>
                      }
                    />
                  </div>
                </KidsLessonCopy>
              </MainContainer>
            </FaixaDaAula>
          </PathnameContext.Provider>
        </LearningExecutionProvider>
      </LessonPlayerProvider>
    </PecasDoKids>
  )
}
