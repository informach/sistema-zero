import type { AgeBand } from '@sistemazero/core/age-bands'
import { chaveDeVoz, roteiroDoZappy } from '@sistemazero/core/learning/scene'
import { CertificateBlockView } from '@sistemazero/member-shell/components/certificate-block'
import { Botao } from '@sistemazero/member-shell/components/kids'
import type { LessonGame } from '@sistemazero/member-shell/components/lesson-player-context'
import { LessonPlayerProvider } from '@sistemazero/member-shell/components/lesson-player-context'
import { LessonSections } from '@sistemazero/member-shell/components/lesson-sections'
import { LessonQuiz } from '@sistemazero/member-shell/components/lesson-ui/quiz'
import { type ReactNode, useRef } from 'react'
import { AltoDaAula } from '../../src/components/kids/aula/alto'
import { Conte } from '../../src/components/kids/aula/conte'
import { FimDaAula } from '../../src/components/kids/aula/fim'
import { ListaDeAulas } from '../../src/components/kids/aula/lista'
import { RespostaDoProjeto } from '../../src/components/kids/aula/resposta'
import { KidsLessonBlocks } from '../../src/components/kids/kids-lesson-blocks'
import { KidsLessonCopy } from '../../src/components/kids/kids-lesson-copy'
import { AjudaDaAula } from '../../src/components/kids/moldura/ajuda-da-aula'
import { RetomarKids } from '../../src/components/kids/moldura/esperas'
import { FaixaDaAula } from '../../src/components/kids/moldura/faixa'
import { estadosDasPartes, partesFeitas } from '../../src/lib/andamento-da-aula'
import type { CourseDetailView, LessonDetailView, QuizBlock } from '../../src/lib/types'
import { arte, EU } from './jornada-dados'

/** O alto, o pé, a resposta e o fim da aula, com os blocos de verdade e as leituras de mentira. */

const curso = { href: '/cursos/guarda-estrelas', titulo: 'Guarda-estrelas' }
const NOME = 'A festa das três estrelas'
const FALA = 'Leve o robô até as três estrelas. Depois conte quantas ele pegou.'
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
        text: FALA,
        pose: 'speaking',
        vozes: { [chaveDeVoz(roteiroDoZappy(FALA))]: 'https://exemplo.test/fala.mp3' },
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
            choices: [
              { id: 'a', label: 'A estrela some e o placar sobe' },
              { id: 'b', label: 'O robô volta para o começo' },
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

const pergunta = (id: string, prompt: string, certa: string, outra: string, terceira: string) => ({
  id,
  prompt,
  choices: [certa, outra, terceira].map((label, i) => ({ id: `${id}${i}`, label })),
})
const quiz = {
  kind: 'quiz',
  passingScore: 60,
  questions: [
    pergunta(
      'a',
      'O que acontece quando o robô encosta na estrela?',
      'A estrela some e o placar sobe',
      'O robô volta para o começo',
      'Nada acontece',
    ),
    pergunta('b', 'Que bloco faz o robô andar?', 'O bloco Andar', 'O bloco Som', 'O bloco Placar'),
    pergunta('c', 'Quando o jogo termina?', 'Com 3 estrelas', 'Com 1 estrela', 'Nunca'),
  ],
} as unknown as QuizBlock

/** Só o que a prova precisa: a correção do quiz, o certificado e a nota do curso. */
export function servidorDaAula(cena: string): void {
  globalThis.fetch = Object.assign(
    async (alvo: RequestInfo | URL) => {
      const rota = String(alvo)
      if (rota.includes('quiz'))
        return Response.json({
          score: cena === 'passou' ? 67 : 33,
          passed: cena === 'passou',
          passingScore: 60,
          retryAvailableAt: null,
          attemptsCount: 1,
          gamification: {
            xpAwarded: 10,
            totalXp: 650,
            streak: { current: 6, best: 9, extended: true },
            badgesUnlocked: [{ slug: 'first-quiz' }],
          },
          questions: ['a', 'b', 'c'].map((questionId, i) => ({
            questionId,
            correct: i < (cena === 'passou' ? 2 : 1),
            correctChoiceIds: [`${questionId}0`],
            explanation:
              'A estrela **some** quando o robô encosta nela, e o placar ganha um ponto.',
          })),
        })
      if (rota.includes('certificate'))
        return Response.json({
          viewMode: 'study',
          certificateId: cena === 'pronto' ? '11111111-1111-4111-8111-111111111111' : null,
          eligible: cena === 'pronto',
          issued: cena === 'pronto',
          revoked: false,
          serial: cena === 'pronto' ? 'SZ-2026-0042' : null,
          issuedAt: cena === 'pronto' ? '2026-12-02T12:00:00.123Z' : null,
          revokedAt: null,
        })
      return Response.json({ ok: true })
    },
    { preconnect() {} },
  )
}

const aulasDoCurso = [
  ['O robô anda', { completed: true, locked: false }],
  [NOME, { completed: false, locked: false }],
  ['Encostou, ganhou', { completed: false, locked: true }],
  ['O placar que sobe e desce de verdade', { completed: false, locked: true }],
] as const

/** Um pedaço da aula: `quiz`, `certificado`, `lista` (com o "Avalie este curso") ou `retomada`. */
export function PedacoDaAula({
  faixa,
  tela,
  cena,
}: {
  faixa: AgeBand
  tela: string
  cena: string
}): ReactNode {
  const pausa = cena === 'pausa'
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
            doCurso: { titulo: curso.titulo, capa: arte('c-estrelas'), aluno: 'Debinha' },
          }}
        >
          {tela === 'quiz' ? (
            <LessonQuiz
              blockId="quiz"
              content={quiz}
              quizState={
                pausa
                  ? {
                      passed: false,
                      lastScore: 33,
                      attemptsCount: 2,
                      retryAvailableAt: new Date(Date.now() + 72_000).toISOString(),
                    }
                  : null
              }
            />
          ) : tela === 'retomada' ? (
            <RetomarKids
              estado={cena === 'falhou' ? 'falhou' : 'lendo'}
              aula={NOME}
              conteudos={['video', 'studio', 'quiz']}
              voltar={curso.href}
              tentarDeNovo={() => {}}
            />
          ) : tela === 'certificado' ? (
            <CertificateBlockView blockId="fim" content={{ kind: 'certificate' }} />
          ) : (
            <div className="h-[calc(100dvh-8rem)] w-[min(26rem,100%)] overflow-y-auto">
              <ListaDeAulas
                curso={
                  {
                    title: curso.titulo,
                    slug: 'guarda-estrelas',
                    coverImageUrl: arte('c-estrelas'),
                    progress: { percent: 25 },
                    myRating: null,
                    ratingState: 'known',
                    modules: [
                      {
                        id: 'm1',
                        title: 'O robô e as estrelas',
                        lessons: aulasDoCurso.map(([title, estado], i) => ({
                          id: `aula-${i + 1}`,
                          title,
                          ...estado,
                        })),
                      },
                    ],
                  } as unknown as CourseDetailView
                }
                cursoHref={curso.href}
                aulaId="aula-2"
                link="https://exemplo.test/guarda-estrelas"
                quem={{ name: 'Debinha', age: 8, avatarUrl: null }}
                onFechar={() => {}}
              />
            </div>
          )}
        </LessonPlayerProvider>
      </KidsLessonCopy>
    </FaixaDaAula>
  )
}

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
  // Como no app: do Explorador ao Inventor a ajuda abre pelo alto; nas outras, pelo pé.
  const helpOpener = useRef<(() => void) | null>(null)
  const ajudaNoAlto = ['explorador', 'construtor', 'inventor'].includes(faixa)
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
            renderHelpForm: (form) => <AjudaDaAula form={form} />,
            ...(ajudaNoAlto ? { helpOpener } : {}),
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
              aoPedirAjuda={() => {
                helpOpener.current?.()
                return true
              }}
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
