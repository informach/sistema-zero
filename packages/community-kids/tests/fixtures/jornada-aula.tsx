import type { AgeBand } from '@sistemazero/core/age-bands'
import { videoCoverageAnswers } from '@sistemazero/core/learning'
import { chaveDeVoz, roteiroDoZappy } from '@sistemazero/core/learning/scene'
import { CertificateBlockView } from '@sistemazero/member-shell/components/certificate-block'
import { Botao } from '@sistemazero/member-shell/components/kids'
import type { LessonGame } from '@sistemazero/member-shell/components/lesson-player-context'
import { LessonPlayerProvider } from '@sistemazero/member-shell/components/lesson-player-context'
import { LessonSections } from '@sistemazero/member-shell/components/lesson-sections'
import { LessonQuiz } from '@sistemazero/member-shell/components/lesson-ui/quiz'
import videoGateVoice from '@sistemazero/member-shell/lib/zappy-video-gate-voice.json'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import type { ReactNode } from 'react'
import { AltoDaAula } from '../../src/components/kids/aula/alto'
import { Conte } from '../../src/components/kids/aula/conte'
import { FimDaAula } from '../../src/components/kids/aula/fim'
import { AulasAoLado, ListaDeAulas } from '../../src/components/kids/aula/lista'
import { RespostaDoProjeto } from '../../src/components/kids/aula/resposta'
import { FocusModeProvider, useFocusMode } from '../../src/components/kids/focus-mode'
import { FocusModeToggle } from '../../src/components/kids/focus-mode-toggle'
import { KidsLessonBlocks } from '../../src/components/kids/kids-lesson-blocks'
import { KidsLessonCopy } from '../../src/components/kids/kids-lesson-copy'
import { MainContainer } from '../../src/components/kids/main-container'
import { KidsMascotAnimated } from '../../src/components/kids/mascot-animated'
import { AjudaDaAula } from '../../src/components/kids/moldura/ajuda-da-aula'
import { RetomarKids } from '../../src/components/kids/moldura/esperas'
import { FaixaDaAula } from '../../src/components/kids/moldura/faixa'
import type { ContaDoMenu } from '../../src/components/kids/moldura/menu-da-conta'
import { BarraDoCelular, TopoDoCelular } from '../../src/components/kids/moldura/menu-do-celular'
import { KidsTeacherUnreadProvider } from '../../src/components/kids/teacher-unread-provider'
import { estadosDasPartes, partesFeitas } from '../../src/lib/andamento-da-aula'
import type { CourseDetailView, LessonDetailView, QuizBlock } from '../../src/lib/types'
import { arte, EU } from './jornada-dados'

/** O alto, o pé, a resposta, a lista e o fim da aula, com os blocos de verdade e as leituras de mentira. */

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
  learningProgress: { sectionId: 'parte-2' },
  blocks: partes.flatMap((_, i) => [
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

const idadeDaFaixa = {
  faisca: 6,
  explorador: 8,
  construtor: 10,
  inventor: 12,
  arquiteto: 14,
  visionario: 16,
  realizador: 19,
}
const lista = {
  curso: {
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
  } as unknown as CourseDetailView,
  cursoHref: curso.href,
  aulaId: 'aula-2',
  estrelasDaAtual: 1,
  link: 'https://exemplo.test/guarda-estrelas',
  quem: { name: 'Debinha', age: 8, avatarUrl: null },
}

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
                {...lista}
                quem={{
                  name: faixa === 'realizador' ? 'Débora' : 'Debinha',
                  age: idadeDaFaixa[faixa],
                  avatarUrl: null,
                }}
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

const naParte = (sectionId: string) => ({ sectionId }) as LessonDetailView['learningProgress']

/** `video`: a primeira parte, com um vídeo; `ultima`: a que termina a aula. */
function aulaDa(cena: string): LessonDetailView {
  if (cena === 'ultima') return { ...lesson, learningProgress: naParte('parte-3') }
  if (cena === 'breve' || cena === 'material') {
    const breve = cena === 'breve'
    const content = breve
      ? { kind: 'coming_soon' }
      : {
          kind: 'materials',
          items: [
            {
              id: 'passos',
              kind: 'file',
              attachmentId: 'guia',
              label: 'Consultar a apostila ilustrada',
              fileType: 'application/pdf',
              sizeBytes: 5138022,
            },
            {
              id: 'livro',
              kind: 'link',
              url: 'https://exemplo.test/livro',
              label: 'Material do curso',
            },
          ],
        }
    const bloco = { id: cena, kind: content.kind, sortOrder: 0, content }
    const pendencia = breve ? 'Espere a aula ficar pronta.' : 'Abra o livro.'
    return {
      ...lesson,
      blocks: breve ? [bloco] : [...lesson.blocks, bloco],
      sections: partes.map((parte, i) =>
        i === 1 ? { ...parte, blockIds: breve ? [cena] : ['fala-2', cena] } : parte,
      ),
      sectionProgress: {
        ...sectionProgress,
        sections: sectionProgress.sections.map((parte, i) =>
          i === 1
            ? {
                ...parte,
                pendingItems: [
                  {
                    kind: breve ? 'LESSON_COMING_SOON' : 'MATERIAL_GATE_NOT_ACCESSED',
                    text: pendencia,
                  },
                ],
              }
            : i === 2
              ? { ...parte, status: 'locked' }
              : parte,
        ),
      },
    } as unknown as LessonDetailView
  }
  if (!['video', 'antes', 'faca'].includes(cena)) return lesson
  const video = {
    id: 'video-1',
    kind: 'video',
    sortOrder: -1,
    content: {
      kind: 'video',
      provider: 'file',
      src: '/ilustra/sem-video.mp4',
      posterUrl: arte('c-estrelas'),
      durationSeconds: 90,
    },
  }
  if (cena === 'antes' || cena === 'faca') {
    const antes = cena === 'antes'
    const experimento = {
      id: 'salto',
      kind: 'interactive',
      sortOrder: 1,
      content: {
        kind: 'interactive',
        title: 'O salto',
        instructions: 'Mexa no impulso.',
        hints: [],
        required: true,
        activity: { type: 'experimentation', scene: 'impulse' },
      },
    }
    const pendingItems = antes
      ? [{ kind: 'VIDEO_GATE_NOT_WATCHED', text: 'Veja o vídeo até o fim (você já viu 40%)' }]
      : [{ kind: 'LEARNING_GATE_INCOMPLETE', text: 'Termine o experimento.' }]
    return {
      ...lesson,
      videoBeforeActivity: true,
      blocks: [{ ...video, blockRevision: 'r1' }, experimento],
      learningProgress: {
        sectionId: 'parte-2',
        blocks: [
          {
            blockId: video.id,
            revision: 'r1',
            hintsUsed: 0,
            attemptsCount: 0,
            result: null,
            answers: videoCoverageAnswers({ duration: 90, ranges: [[0, antes ? 36 : 90]] }),
            positionSeconds: null,
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
        ],
      },
      sections: partes.map((parte, i) => ({
        ...parte,
        blockIds: i === 1 ? [video.id, experimento.id] : [],
      })),
      sectionProgress: {
        ...sectionProgress,
        sections: sectionProgress.sections.map((parte, i) =>
          i === 1
            ? {
                ...parte,
                pendingItems,
                steps: [
                  {
                    kind: 'VIDEO_GATE_NOT_WATCHED',
                    text: 'Veja o vídeo até o fim.',
                    blockId: video.id,
                    done: !antes,
                  },
                  {
                    kind: 'LEARNING_GATE_INCOMPLETE',
                    text: 'Termine o experimento.',
                    blockId: experimento.id,
                    done: false,
                  },
                ],
              }
            : i === 2
              ? { ...parte, status: 'locked' }
              : parte,
        ),
      },
    } as unknown as LessonDetailView
  }
  return {
    ...lesson,
    learningProgress: naParte('parte-1'),
    blocks: [video, ...lesson.blocks],
    sections: partes.map((parte, i) =>
      i === 0 ? { ...parte, blockIds: ['video-1', 'fala-1'] } : parte,
    ),
  } as unknown as LessonDetailView
}

function DentroDaAula({ faixa, cena }: { faixa: AgeBand; cena: string }): ReactNode {
  const aula = aulaDa(cena)
  const posicao = { index: { video: 0, ultima: 2 }[cena] ?? 1, total: 3 }
  const { outlineCollapsed, toggleOutline } = useFocusMode()
  const cumpriu = cena === 'certa' ? true : cena === 'falta' ? false : null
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
            voiceInput: cena === 'ajuda',
            videoGateMascot: (
              <KidsMascotAnimated expression="happy" className="size-20 sm:size-24" />
            ),
            videoGateAudioUrl: videoGateVoice.url,
            renderHelpForm: (form) => <AjudaDaAula form={form} temBlocos={cena === 'ajuda'} />,
          }}
        >
          <div className="flex min-w-0 flex-col gap-6" data-band={faixa}>
            <AltoDaAula
              curso={curso}
              aula={NOME}
              partes={estadosDasPartes(aula.sections, aula.sectionProgress, posicao)}
              percentual={partesFeitas(aula.sectionProgress, posicao)}
              estrelas={1}
              moedas={120}
              aulas={{ aberta: !outlineCollapsed, onAbrir: toggleOutline }}
            />
            <LessonSections
              lesson={aula}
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
          <AulasAoLado {...lista} aberta={!outlineCollapsed} onFechar={toggleOutline} />
          {cena === 'fim' || cena === 'mural' ? <Fim cena={cena} /> : null}
        </LessonPlayerProvider>
      </KidsLessonCopy>
    </FaixaDaAula>
  )
}

const conta = {
  user: {
    id: EU,
    email: '',
    firstName: 'Debinha',
    lastName: '',
    role: 'customer',
    status: 'active',
    avatarUrl: null,
    activeProfile: { accountId: '22222222-2222-4222-8222-222222222222', name: 'Debinha' },
  },
  gamification: {
    xp: 640,
    streak: { current: 5, best: 9, activeToday: true },
    badges: [],
    level: null,
    coins: { balance: 120 },
    ranking: { position: 4, total: 80 },
  },
  familiaHref: 'https://familia.example/minha-familia',
  faixaNome: '',
} as unknown as ContaDoMenu

/** A aula com o alto e a barra do celular em volta, e a alça ou o "Aulas" que abrem a lista. */
export function Aula({ faixa, cena }: { faixa: AgeBand; cena: string }): ReactNode {
  return (
    <PathnameContext.Provider value={`${curso.href}/aulas/aula-2`}>
      <KidsTeacherUnreadProvider viewerId={EU}>
        <FocusModeProvider viewerId={EU}>
          <div className="kids-shell-row flex flex-col">
            <TopoDoCelular conta={{ ...conta, faixa }} />
            <FocusModeToggle target="nav" />
            <FocusModeToggle target="outline" />
            <div data-tela="aula" className="flex min-h-dvh flex-col">
              <MainContainer>
                <DentroDaAula faixa={faixa} cena={cena} />
              </MainContainer>
            </div>
            <BarraDoCelular faixa={faixa} />
          </div>
        </FocusModeProvider>
      </KidsTeacherUnreadProvider>
    </PathnameContext.Provider>
  )
}
