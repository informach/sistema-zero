import { AULAS_ARQUITETO } from '@sistemazero/core/activity-games/aulas-arquiteto'
import { AULAS_CONSTRUTOR } from '@sistemazero/core/activity-games/aulas-construtor'
import { AULAS_EXPLORADOR } from '@sistemazero/core/activity-games/aulas-explorador'
import { AULAS_FAISCA, MOMENTOS_FAISCA } from '@sistemazero/core/activity-games/aulas-faisca'
import { AULAS_INVENTOR } from '@sistemazero/core/activity-games/aulas-inventor'
import { AULAS_REALIZADOR } from '@sistemazero/core/activity-games/aulas-realizador'
import { AULAS_VISIONARIO } from '@sistemazero/core/activity-games/aulas-visionario'
import {
  type FaiscaGameActivity,
  type InteractiveBlock,
  type LearningAnswers,
  type LearningResult,
  publicInteractiveBlock,
} from '@sistemazero/core/learning'
// Fixture de teste: a conferência real (a do servidor) roda aqui no lugar da API.
import { evaluateLearningNoServidor } from '@sistemazero/core/learning/servidor'
import { InteractiveLessonBlock } from '@sistemazero/member-shell/components/learning-activity'
import { LessonCopyProvider } from '@sistemazero/member-shell/components/lesson-copy-context'
import { LessonPreviewProvider } from '@sistemazero/member-shell/components/lesson-preview-context'
import { KIDS_LESSON_COPY } from '@sistemazero/member-shell/lib/lesson-copy-kids'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'

/**
 * O "Faça você" de uma aula do curso de matemática, com o player e o CSS reais do Kids e a
 * conferência do core no lugar do servidor. Sem login, backend nem dados de alunos. Faísca:
 * `?aula=1…12`; Explorador: `?curso=explorador&aula=1…18`; Construtor: `?curso=construtor&aula=1…25`;
 * Inventor: `?curso=inventor&aula=1…32`; Arquiteto: `?curso=arquiteto&aula=1…38`;
 * Visionário: `?curso=visionario&aula=1…42`; Realizador: `?curso=realizador&aula=1…68`.
 * Computação e Educação financeira da Faísca vêm do manifesto da aula:
 * `?manifesto=computacao/1` (1…9) e `?manifesto=educacao-financeira/1` (1…6).
 * `&momento=2` abre a aula pelo segundo momento, para conferir a tela dele.
 */
const params = new URLSearchParams(location.search)
const aula = Number(params.get('aula') ?? '1')
const CURSOS = {
  faisca: AULAS_FAISCA,
  explorador: AULAS_EXPLORADOR,
  construtor: AULAS_CONSTRUTOR,
  inventor: AULAS_INVENTOR,
  arquiteto: AULAS_ARQUITETO,
  visionario: AULAS_VISIONARIO,
  realizador: AULAS_REALIZADOR,
} as const
const curso = params.get('curso')
const faixa: keyof typeof CURSOS =
  curso === 'explorador' ||
  curso === 'construtor' ||
  curso === 'inventor' ||
  curso === 'arquiteto' ||
  curso === 'visionario' ||
  curso === 'realizador'
    ? curso
    : 'faisca'
const manifesto = params.get('manifesto')
type MomentoDaAula = FaiscaGameActivity['momentos'][number]
type Momento = Pick<MomentoDaAula, 'rever'> &
  Pick<MomentoDaAula['interaction'], 'prompt' | 'config' | 'solution'> & {
    hints: readonly string[]
  }
async function doManifesto(caminho: string): Promise<readonly Momento[]> {
  const lido = (await (await fetch(`/manifesto/${caminho}`)).json()) as {
    blocks: { content?: { activity?: FaiscaGameActivity } }[]
  }
  const atividade = lido.blocks
    .map((b) => b.content?.activity)
    .find((a) => a?.type === 'faisca-game')
  if (!atividade) throw new Error(`Manifesto ${caminho} sem "Faça você"`)
  return atividade.momentos.map((m) => ({ ...m.interaction, rever: m.rever }))
}
const todos: readonly Momento[] | undefined = manifesto
  ? await doManifesto(manifesto)
  : CURSOS[faixa][aula]
if (!todos) throw new Error(`Aula ${aula} sem "Faça você"`)
const momentos = params.get('momento') === '2' ? [...todos].reverse() : todos
const content: InteractiveBlock = {
  kind: 'interactive',
  title: 'Faça você',
  instructions: 'Agora é a sua vez: faça como no vídeo e depois um caso novo.',
  hints: [],
  required: true,
  activity: {
    type: 'faisca-game',
    momentos: momentos.map((momento, i) => ({
      key: MOMENTOS_FAISCA[i]?.key ?? `m${i}`,
      title: MOMENTOS_FAISCA[i]?.title ?? `Momento ${i + 1}`,
      rever: momento.rever,
      interaction: {
        version: 1,
        kind: 'faisca_game',
        prompt: momento.prompt,
        hints: [...momento.hints],
        config: momento.config,
        solution: momento.solution,
      },
    })),
  },
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz ausente')

function FacaVoceFixture() {
  const [answers, setAnswers] = useState<Record<string, LearningAnswers>>({})
  const [results, setResults] = useState<Record<string, LearningResult>>({})
  const [outcome, setOutcome] = useState('Aguardando')
  return (
    <main data-sz-faixa={faixa} className="sz-lesson-sections mx-auto max-w-5xl p-4">
      <LessonPreviewProvider
        value={{
          answers,
          hintsUsed: {},
          results,
          workspaces: {},
          onWorkspaceChange: () => {},
          onProjectCheck: async () => '',
          onChange: (id, next) => setAnswers((current) => ({ ...current, [id]: next })),
          onQuiz: async () => {},
          onAttempt: async (id, block, submitted) => {
            const result = evaluateLearningNoServidor(block, submitted)
            setResults((current) => ({ ...current, [id]: result }))
            setOutcome(result.passed ? 'Aula concluída' : `Momento ${result.momento?.result}`)
            return result
          },
        }}
      >
        <div className="sz-lesson-block">
          <InteractiveLessonBlock
            block={{
              id: 'faca-voce',
              kind: 'interactive',
              sortOrder: 0,
              content: publicInteractiveBlock(content),
            }}
            previewContent={content}
          />
        </div>
      </LessonPreviewProvider>
      <output aria-label="Resultado da aula">{outcome}</output>
    </main>
  )
}

createRoot(root).render(
  <LessonCopyProvider value={KIDS_LESSON_COPY}>
    <FacaVoceFixture />
  </LessonCopyProvider>,
)
