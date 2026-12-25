import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import { Botao } from '@sistemazero/member-shell/components/kids'
import type { LessonGame } from '@sistemazero/member-shell/components/lesson-player-context'
import { LessonPlayerProvider } from '@sistemazero/member-shell/components/lesson-player-context'
import { LessonSections } from '@sistemazero/member-shell/components/lesson-sections'
import type { ReactNode } from 'react'
import { AltoDaAula } from '../../src/components/kids/aula/alto'
import { Conte } from '../../src/components/kids/aula/conte'
import { FimDaAula } from '../../src/components/kids/aula/fim'
import { RespostaDoProjeto } from '../../src/components/kids/aula/resposta'
import { KidsLessonBlocks } from '../../src/components/kids/kids-lesson-blocks'
import { KidsLessonCopy } from '../../src/components/kids/kids-lesson-copy'
import { FaixaDaAula } from '../../src/components/kids/moldura/faixa'
import { estadosDasPartes, partesFeitas } from '../../src/lib/andamento-da-aula'
import type { LessonDetailView } from '../../src/lib/types'
import { EU } from './jornada-dados'

/** O alto, o pé, a resposta e o fim da aula, com os blocos de verdade e as leituras de mentira. */

const curso = { href: '/cursos/guarda-estrelas', titulo: 'Guarda-estrelas' }
const NOME = 'A festa das três estrelas'
const partes = ['Assista', 'Faça você', 'Crie'].map((title, i) => ({
  id: `parte-${i + 1}`,
  title,
  externalTool: null,
  blockIds: [`fala-${i + 1}`, `quiz-${i + 1}`],
  workspaceBlockId: null,
}))
const sectionProgress = {
  revision: 'r',
  completed: 1,
  total: 3,
  percent: 33,
  sections: partes.map(({ id, title }, i) => ({
    id,
    title,
    status: i === 0 ? ('completed' as const) : ('available' as const),
    pending: [],
    pendingItems:
      i === 1 ? [{ kind: 'QUIZ_GATE_NOT_PASSED' as const, text: 'Acerte a pergunta.' }] : [],
  })),
}
const lesson = {
  id: '33333333-3333-4333-8333-333333333333',
  slug: 'a-festa',
  courseSlug: 'guarda-estrelas',
  moduleId: 'm',
  title: NOME,
  completed: false,
  positionSeconds: null,
  estimatedMinutes: null,
  attachments: [],
  initialSectionId: 'parte-2',
  blocks: partes.flatMap((parte, i) => [
    {
      id: `fala-${i + 1}`,
      kind: 'dialogue',
      sortOrder: i * 2,
      content: {
        kind: 'dialogue',
        text: 'Leve o robô até as três estrelas. Depois conte quantas ele pegou.',
        pose: 'speaking',
      },
    },
    {
      id: `quiz-${i + 1}`,
      kind: 'quiz',
      sortOrder: i * 2 + 1,
      content: {
        kind: 'quiz',
        passingScore: 1,
        questions: [
          {
            id: 'q1',
            prompt: 'O que acontece quando o robô encosta na estrela?',
            options: [
              { id: 'a', text: 'A estrela some e o placar sobe' },
              { id: 'b', text: 'O robô volta para o começo' },
            ],
          },
        ],
      },
    },
  ]),
  sections: partes,
  sectionProgress,
} as unknown as LessonDetailView

const objetivo = (label: string, passed: boolean, hint: string | null = null) => ({
  label,
  hint,
  optional: false,
  passed,
})
const verificacao = (certa: boolean) => ({
  passed: certa,
  objectives: [
    objetivo('O robô pega as três estrelas', true),
    objetivo('O placar mostra 3', certa, 'Olhe o bloco que soma no placar.'),
  ],
})
const jogo = {
  project: { id: 'p', name: 'Guarda-estrelas', kind: 'classic', installedExtensions: [], ir: null },
} as unknown as LessonGame

function Fim({ cena }: { cena: string }) {
  const mural = cena === 'mural'
  return (
    <FimDaAula
      aula={NOME}
      curso={curso}
      ganhos={{
        xpAwarded: 10,
        totalXp: 650,
        streak: { current: 6, best: 9, extended: true },
        badgesUnlocked: [],
        unitCompleted: false,
        coinsAwarded: 20,
      }}
      mostrarDias
      mostrarLiga
      previsoes={{ certos: 1, total: 1 }}
      casos={{ certos: 3, total: 3 }}
      investigacao={{ certos: 1, total: 2 }}
      feitos={['O robô pega as três estrelas', 'O placar mostra 3']}
      conte={
        <Conte
          lessonId={lesson.id}
          viewerId={EU}
          contexto={NOME}
          voz
          textoDe={() => ''}
          aoGuardar={() => {}}
        />
      }
      jogo={jogo}
      faltaPublicar={mural}
      progresso={mural ? 100 : 40}
      proximaHref={mural ? null : `${curso.href}/aulas/3`}
      depois={null}
      onFechar={() => {}}
    />
  )
}

export function Aula({ faixa, cena }: { faixa: AgeBand; cena: string }): ReactNode {
  const posicao = { index: 1, total: 3 }
  const cumpriu = cena === 'certa' ? true : cena === 'falta' ? false : null
  const pequena = AGE_BANDS.indexOf(faixa) < 4
  return (
    <FaixaDaAula band={faixa}>
      <KidsLessonCopy>
        <LessonPlayerProvider
          value={{
            lessonId: lesson.id,
            courseSlug: lesson.courseSlug,
            viewerId: EU,
            viewerWatermark: null,
            initialPositionSeconds: null,
            creatorBand: faixa,
            creatorZappyVoice: true,
            helpRequests: pequena,
          }}
        >
          <div className="flex min-w-0 flex-col gap-6" data-band={faixa}>
            <AltoDaAula
              curso={curso}
              aula={NOME}
              partes={estadosDasPartes(lesson.sections, lesson.sectionProgress, posicao)}
              percentual={partesFeitas(lesson.sectionProgress, posicao)}
              estrelas={1}
              moedas={120}
              aoPedirAjuda={() => true}
            />
            <LessonSections
              lesson={lesson}
              kids
              lessonTitle={lesson.title}
              immersive
              completionAction={<Botao papel="terminar">Concluir aula</Botao>}
              renderFeedback={(seguir) =>
                cumpriu === null ? null : (
                  <RespostaDoProjeto
                    resposta={verificacao(cumpriu)}
                    onFechar={() => {}}
                    seguir={seguir}
                  />
                )
              }
              renderBlocks={(blocks) => <KidsLessonBlocks blocks={blocks} />}
            />
          </div>
          {cena === 'fim' || cena === 'mural' ? <Fim cena={cena} /> : null}
        </LessonPlayerProvider>
      </KidsLessonCopy>
    </FaixaDaAula>
  )
}
