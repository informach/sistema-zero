import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import type { SchoolStudentActivityView } from '@sistemazero/core/institutions'
import { studioPythonRuntimeRoute } from '@sistemazero/core/studio/python-runtime-distribution'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { pythonEnvironmentFixture } from '../../../studio/src/state/fixtures/pythonEnvironment'
import { ActivitiesView } from '../../src/components/escola/activities-view'
import { SchoolActivityView } from '../../src/components/escola/school-activity-view'
import { SchoolEntry } from '../../src/components/escola/school-entry'
import { SchoolExit } from '../../src/components/escola/school-exit'
import { SchoolHome } from '../../src/components/escola/school-home'
import { SchoolLessonPlayer } from '../../src/components/escola/school-lesson-player'
import { SchoolMessagesView } from '../../src/components/escola/school-messages-view'
import { SchoolMuralView } from '../../src/components/escola/school-mural-view'
import { SchoolSessionProvider } from '../../src/components/escola/school-session'
import { SchoolTabletFrame } from '../../src/components/escola/school-tablet-frame'
import { SchoolTabletWatch } from '../../src/components/escola/school-tablet-watch'
import { trackSchoolWork, writeSchoolDraft } from '../../src/lib/school-tablet-work'
import type { CourseDetailView, LessonDetailView } from '../../src/lib/types'

/**
 * Lote K: as telas reais do tablet da escola (K1 a K7), com o CSS e as fontes do Kids e o BFF
 * falso de cada prova (`tests/escola-*-browser.mjs`). A tela sai do endereço. Transporte
 * controlado: NÃO é aceite do Auth, da borda nem do SQL (provas próprias).
 */
const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} }

export const SESSAO = '33333333-aaaa-4333-8333-333333333333'
export const ESCOLA = 'Escola Ipê Amarelo'
const device = { label: 'Tablet 07', location: 'Sala de informática', institutionName: ESCOLA }

export const farol: SchoolStudentActivityView = {
  id: 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1',
  className: '5º ano B',
  content: {
    kind: 'jornada_aula',
    id: 'b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1',
    revisionId: 'c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1',
    title: 'A luz do farol',
    parentId: 'd1d1d1d1-d1d1-4d1d-8d1d-d1d1d1d1d1d1',
    parentTitle: 'A Chave do Farol',
    number: 3,
  },
  instruction: {
    version: 2,
    text: 'Teste o farol com e sem a chave antes de me mandar. Capricha na cor da luz!',
    createdAt: '2027-03-09T12:00:00.000Z',
  },
  dueAt: '2027-03-17T03:00:00.000Z',
  dueOn: '2027-03-16',
  mayContinueAtHome: true,
  teacherName: 'Paula',
  unreadMessages: 1,
}
export const pizzaria: SchoolStudentActivityView = {
  ...farol,
  id: 'a2a2a2a2-a2a2-4a2a-8a2a-a2a2a2a2a2a2',
  content: {
    kind: 'biblioteca_atividade',
    id: 'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1',
    revisionId: 'e2e2e2e2-e2e2-4e2e-8e2e-e2e2e2e2e2e2',
    title: 'Pizzaria das frações',
    parentId: 'e3e3e3e3-e3e3-4e3e-8e3e-e3e3e3e3e3e3',
    parentTitle: 'Biblioteca Escolar',
    number: null,
  },
  instruction: null,
  dueAt: null,
  dueOn: null,
  mayContinueAtHome: false,
  unreadMessages: 0,
}
const activities = [farol, pizzaria]

/**
 * C2: a aula do tablet no player comum. O documento declara o BFF do crachá, como o layout do
 * tablet; o player fala com `/api/escola/membros/*` (o BFF falso de cada prova).
 */
const lessonApi = document.createElement('meta')
lessonApi.name = 'sz-lesson-api'
lessonApi.content = '/api/escola/membros'
document.head.append(lessonApi)
export const schoolCourse = {
  slug: 'a-chave-do-farol',
  title: 'A Chave do Farol',
  subtitle: null,
  description: null,
  coverImageUrl: null,
  access: { accessType: 'institution_contract', expiresAt: null },
  progress: { completedLessons: 2, totalLessons: 5, percent: 40, lastCompletedAt: null },
  continueLessonId: farol.content.id,
  myRating: null,
  salesPageUrl: null,
  modules: [],
} as unknown as CourseDetailView
export const schoolLesson: LessonDetailView = {
  id: farol.content.id,
  slug: farol.content.id,
  title: 'A luz do farol',
  courseSlug: 'a-chave-do-farol',
  moduleId: 'unidade',
  estimatedMinutes: 40,
  completed: false,
  positionSeconds: null,
  attachments: [],
  blocks: [
    {
      id: 'b1',
      kind: 'rich_text',
      sortOrder: 1,
      content: { kind: 'rich_text', markdown: 'O farol acende quando a chave está com você.' },
    },
    {
      id: 'q1',
      kind: 'quiz',
      sortOrder: 2,
      blockRevision: 'a'.repeat(32),
      content: {
        kind: 'quiz',
        passingScore: 100,
        questions: [
          {
            id: 'p1',
            prompt: 'Quando o farol acende?',
            choices: [
              { id: 'com', label: 'Com a chave' },
              { id: 'sem', label: 'Sem a chave' },
            ],
          },
        ],
      },
    },
  ],
} as unknown as LessonDetailView

/**
 * C2b: a aula com o projeto Python do Estúdio no tablet. O servidor da prova grava cada chamada (com
 * a prova da sessão); o que depende de bytes do catálogo do ambiente (a aula, o vínculo do projeto e
 * a decisão do ambiente) é respondido aqui na página, com as funções do core, na forma que o BFF do
 * crachá entrega (`school_tablet_session_v1`, só a sessão, nunca o perfil). Transporte controlado:
 * NÃO é aceite do Members nem do BFF (provas próprias).
 */
export const AULA_PYTHON = 'd2d2d2d2-d2d2-4d2d-8d2d-d2d2d2d2d2d2'
export const BLOCO_PYTHON = 'e2e2e2e2-e2e2-4e2e-8e2e-e2e2e2e2e2e2'
export const BLOCO_GALERIA = 'f2f2f2f2-f2f2-4f2f-8f2f-f2f2f2f2f2f2'
async function pythonLesson(): Promise<LessonDetailView> {
  const { project, environment } = await pythonEnvironmentFixture('classic')
  const initialProject = { ...project, id: BLOCO_PYTHON }
  const baselineId = 'b'.repeat(64)
  const lesson = {
    ...schoolLesson,
    id: AULA_PYTHON,
    slug: AULA_PYTHON,
    title: 'O farol em Python',
    blocks: [
      {
        id: BLOCO_PYTHON,
        kind: 'studio',
        sortOrder: 1,
        blockRevision: 'p'.repeat(32),
        content: {
          kind: 'studio',
          initialProject,
          pythonLevel: 2,
          showcase: { enabled: true, title: 'Meu farol' },
        },
      },
      {
        id: BLOCO_GALERIA,
        kind: 'pinta',
        sortOrder: 2,
        blockRevision: 'g'.repeat(32),
        content: { kind: 'pinta', gallery: { minItems: 1, maxItems: 2 } },
      },
    ],
  } as unknown as LessonDetailView
  const context = {
    id: baselineId,
    blockId: BLOCO_PYTHON,
    lessonId: AULA_PYTHON,
    bound: true,
    readOnly: false,
    configuration: { initialProject, pythonLevel: 2 },
  }
  const pageFetch = window.fetch
  const recordOnServer = pageFetch.bind(window)
  const answerOnPage = async (input: RequestInfo | URL, init?: RequestInit) => {
    const recorded = await recordOnServer(input, init)
    const url = new URL(input instanceof Request ? input.url : String(input), location.href)
    const path = url.pathname
    if (path === `/api/escola/membros/courses/a-chave-do-farol/lessons/${AULA_PYTHON}`)
      return Response.json(lesson)
    if (path.startsWith(`/api/escola/aulas/${AULA_PYTHON}/rascunhos/`))
      return Response.json({ item: null })
    if (path === `/api/escola/membros/lessons/${AULA_PYTHON}/blocks/${BLOCO_PYTHON}/studio-context`)
      return Response.json(context)
    if (
      path === `/api/escola/membros/lessons/${AULA_PYTHON}/blocks/${BLOCO_PYTHON}/studio-runtime`
    ) {
      const body = JSON.parse(String(init?.body)) as {
        operation: 'analyze' | 'execute' | 'python-repl'
        revision: string
        subject: { id: string; runtime: { manifestSha256: string } }
      }
      const issuedAt = Date.now()
      return Response.json({
        version: 1,
        actor: {
          userId: SESSAO,
          accountId: null,
          school: { purpose: 'school_tablet_session_v1', sessionId: SESSAO },
        },
        context: { kind: 'lesson', lessonId: AULA_PYTHON, blockId: BLOCO_PYTHON, baselineId },
        projectId: body.subject.id,
        revision: body.revision,
        subjectSha256: await sha256Hex(canonicalJson(body.subject)),
        runtime: body.subject.runtime,
        releaseStatus: 'active',
        operation: body.operation,
        capabilities:
          body.operation === 'analyze' ? ['edit', 'export-source'] : ['edit', 'execute'],
        grantedExtensionIds: [],
        catalog: environment.catalog,
        blockIds: ['py_print'],
        curation: { pythonLevel: 2 },
        frame: {
          url: `${location.origin}${studioPythonRuntimeRoute(body.subject.runtime.manifestSha256)}frame.html`,
          allowedOrigins: [location.origin],
        },
        issuedAt,
        expiresAt: issuedAt + 30_000,
      })
    }
    // A análise da linguagem sem o serviço configurado, como o BFF responde (o editor segue).
    if (path.startsWith('/api/escola/python-language'))
      return Response.json({ error: { code: 'PYTHON_ANALYSIS_UNAVAILABLE' } }, { status: 503 })
    return recorded
  }
  window.fetch = Object.assign(answerOnPage, { preconnect: pageFetch.preconnect })
  return lesson
}

function Tablet({ children }: { children: React.ReactNode }) {
  return (
    <SchoolSessionProvider
      session={{ sessionId: SESSAO, nickname: 'Raio Azul', idleExpiresAt: '2027-03-09T15:10:00Z' }}
    >
      <SchoolTabletFrame
        nickname="Raio Azul"
        className="5º ano B"
        institutionName={ESCOLA}
        counts={{ activities: 2, unread: 1 }}
      >
        {children}
      </SchoolTabletFrame>
    </SchoolSessionProvider>
  )
}

function Screen({ path }: { path: string }) {
  const params = new URLSearchParams(window.location.search)
  if (path === '/escola/entrar')
    return (
      <SchoolEntry
        device={params.get('tablet') === 'novo' ? null : device}
        left={params.get('saiu') === 'parado' ? 'parado' : null}
      />
    )
  if (path === '/escola/sair') {
    if (params.get('falta') === 'recado')
      writeSchoolDraft(
        `recado:${farol.id}`,
        `Recado sobre ${farol.content.title}`,
        'Professora, testei sem a chave.',
      )
    trackSchoolWork(`aula:${farol.content.id}`, 'A luz do farol', 'saved')
    // Como a página `/escola/sair`: o relógio só de saída (revisão do K).
    return (
      <SchoolSessionProvider
        session={{ sessionId: SESSAO, nickname: 'Raio Azul', idleExpiresAt: 'x' }}
      >
        <SchoolExit nickname="Raio Azul" institutionName={ESCOLA} deviceLabel="Tablet 07" />
        <SchoolTabletWatch renew={false} />
      </SchoolSessionProvider>
    )
  }
  if (path === '/atividades')
    return (
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-8 sm:py-10">
        <ActivitiesView
          sections={{
            school: null,
            home: null,
            libraries: [
              {
                libraryId: 'f1f1f1f1-f1f1-4f1f-8f1f-f1f1f1f1f1f1',
                title: 'Mercadinho',
                description: 'Monte o caixa da loja e descubra o troco certo.',
                libraryLicenseId: 'f2f2f2f2-f2f2-4f2f-8f2f-f2f2f2f2f2f2',
              },
            ],
            continuing: [
              {
                attemptId: 'f3f3f3f3-f3f3-4f3f-8f3f-f3f3f3f3f3f3',
                activityId: 'f4f4f4f4-f4f4-4f4f-8f4f-f4f4f4f4f4f4',
                libraryId: 'f1f1f1f1-f1f1-4f1f-8f1f-f1f1f1f1f1f1',
                activityTitle: 'Mercadinho do troco',
                state: 'paused',
                sharedSessionId: null,
                updatedAt: '2027-03-09T12:00:00.000Z',
              },
            ],
          }}
          tab={
            params.get('parte') === 'bibliotecas'
              ? 'bibliotecas'
              : params.get('parte') === 'continuar'
                ? 'continuar'
                : 'para-fazer'
          }
          basePath="/atividades"
          schoolHref={(id) => `/escola/atividades/${id}`}
          atHome
        />
      </main>
    )
  if (path === '/escola/atividades')
    return (
      <Tablet>
        <ActivitiesView
          sections={{ school: activities, home: null, libraries: null, continuing: null }}
          tab="para-fazer"
          basePath="/escola/atividades"
          schoolHref={(id) => `/escola/atividades/${id}`}
          institutionName={ESCOLA}
          atHome={false}
        />
      </Tablet>
    )
  if (path === `/escola/atividades/${farol.id}`)
    return (
      <Tablet>
        <SchoolActivityView
          activity={farol}
          lesson={
            params.get('trava') === 'sequencia'
              ? null
              : {
                  parts: [
                    { id: 's1', title: 'Assistir: o farol que decide' },
                    { id: 's2', title: 'Montar o Se e o senão' },
                    { id: 's3', title: 'Testar com e sem a chave' },
                    { id: 's4', title: 'Deixar o farol do seu jeito' },
                    { id: 's5', title: 'Mandar para a professora' },
                  ],
                  completed: false,
                  completionAvailable: params.get('trava') !== 'sim',
                }
          }
          // Revisão do C2: a aula trancada pela sequência (a professora não mandou esta aula).
          lessonLocked={params.get('trava') === 'sequencia'}
        />
      </Tablet>
    )
  if (path === `/escola/atividades/${pizzaria.id}`)
    return (
      <Tablet>
        <SchoolActivityView activity={pizzaria} lesson={null} />
      </Tablet>
    )
  if (path === `/escola/aula/${AULA_PYTHON}` && aulaPython)
    return (
      <Tablet>
        <SchoolLessonPlayer
          course={schoolCourse}
          lesson={aulaPython}
          activityId={farol.id}
          sessionId={SESSAO}
        />
      </Tablet>
    )
  if (path === `/escola/aula/${farol.content.id}`)
    return (
      <Tablet>
        <SchoolLessonPlayer
          course={schoolCourse}
          lesson={schoolLesson}
          activityId={farol.id}
          sessionId={SESSAO}
        />
      </Tablet>
    )
  if (path === '/escola/recados')
    return (
      <Tablet>
        <SchoolMessagesView
          activities={activities}
          selectedId={farol.id}
          now={new Date('2027-03-09T15:00:00.000Z')}
        />
      </Tablet>
    )
  if (path === '/escola/mural')
    return (
      <Tablet>
        <SchoolMuralView institutionName={ESCOLA} />
      </Tablet>
    )
  return (
    <Tablet>
      <SchoolHome nickname="Raio Azul" activities={params.get('vazio') ? [] : activities} />
    </Tablet>
  )
}

const path = window.location.pathname
// C2b: a aula com Python monta a parte da prova que responde na página antes de desenhar.
const aulaPython = path === `/escola/aula/${AULA_PYTHON}` ? await pythonLesson() : null
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  <AppRouterContext.Provider value={router as never}>
    <PathnameContext.Provider value={path}>
      <Screen path={path} />
    </PathnameContext.Provider>
  </AppRouterContext.Provider>,
)
