import {
  defaultTitle,
  dizerTool,
  games,
  gameTool,
  releaseView,
  type Tool,
  tools,
  topicIds,
} from '@sistemazero/core/course-tools'
import { LessonCelebration } from '@sistemazero/member-shell/components/lesson-ui/celebration'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { CommunityFrame } from '../../src/components/community/community-frame'
import { PageBody } from '../../src/components/community/page'
import { CursoView } from '../../src/components/familia/aprender/cursos/curso-view'
import { CreateGame } from '../../src/components/familia/course-tools/create-game'
import { definition } from '../../src/components/familia/course-tools/definition'
import { TrainingFrame } from '../../src/components/familia/course-tools/frame'
import { LockedGame } from '../../src/components/familia/course-tools/locked-game'
import { cursoDataDeExemplo } from './aprender-cursos-exemplo'

const MARIANA = '66666666-aaaa-4666-8666-666666666666'
const THEO = '44444444-aaaa-4444-8444-444444444444'
const SOFIA = '55555555-aaaa-4555-8555-555555555555'
const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} }
const pathname = window.location.pathname
const user = {
  id: MARIANA,
  email: 'mariana@exemplo.com',
  firstName: 'Mariana',
  lastName: 'Lima',
  role: 'customer',
  status: 'active',
  avatarUrl: null,
} as never

const count = Number(new URLSearchParams(location.search).get('cards') ?? -1)
const data = cursoDataDeExemplo()
const params = new URLSearchParams(location.search)
const mode = params.get('bonus')
const names = [
  'A tela é mesmo a vilã?',
  'O que meu filho precisa desenvolver?',
  'Como ajudar meu filho a desenvolver essas habilidades?',
  'Quando ele diz “vem ver esse vídeo”',
  'Quando ele quer jogar',
  'Quando a conversa acontece pela tela',
  'Como descobrir se a resposta faz sentido?',
  'Uma ideia que é dele',
  'O que a criança descobre quando alguém joga?',
  'E na minha casa, por onde eu começo?',
]
const done =
  mode === 'new'
    ? 0
    : mode === 'closed' || mode === 'direct'
      ? 3
      : mode === 'last'
        ? 10
        : mode === 'mixed' || !mode
          ? 6
          : 5
const lessons = names.map((title, i) => ({
  title,
  id: String.fromCharCode(97 + i),
  slug: 'aula-' + (i + 1),
  sortOrder: i,
  completed: i < done,
  locked: i > done,
  estimatedMinutes: null,
}))
const finished = new Set(lessons.slice(0, done).map((l) => l.id))
const progress = (n: number) => ({
  completedLessons: n,
  totalLessons: 10,
  percent: n * 10,
  lastCompletedAt: null,
})
const last = mode === 'last'
const plan = tools.find((t) => t.id === 'plano') ?? {
  ...gameTool,
  id: 'plano',
  slug: 'plano-telas-aliadas',
  title: 'Plano Telas Aliadas',
  description: 'A semana pronta, com a frase de cada dia e os cinco usos da tela.',
  art: 'plano',
  duration: '3 minutos',
}
const catalog = [dizerTool, gameTool, plan]
if (count >= 0) {
  const list = count === 1 ? [gameTool] : catalog.slice(0, count)
  if (count === 3 && !tools.includes(plan)) (tools as Tool[]).push(plan)
  const release = Object.fromEntries(
    list.map((t) => [
      t.id,
      ({ dizer: 'c', jogo: 'e', plano: 'j' } as Record<string, string>)[t.id] ?? null,
    ]),
  )
  data.course.modules[0]!.lessons = lessons
  data.course.progress = progress(done)
  data.course.continueLessonId = done ? (lessons[done]?.id ?? null) : null
  data.course.presenterPhotoUrl = '/ilustra/helena-flat-rosto.webp'
  data.course.materialLessonIds = []
  data.course.hasCertificate = false
  data.nota = { state: 'ok', value: null }
  data.saved = null
  if (count)
    data.course.courseTools = releaseView(
      { title: defaultTitle, enabled: list.map((t) => t.id), release },
      lessons,
      finished,
      mode ? [] : list.map((t) => t.id),
      true,
      data.course.continueLessonId,
    )
  data.course.subtitle = null
}
function Fixture() {
  const id = games.find((id) => id === new URLSearchParams(location.search).get('board'))
  if (id) {
    const params = new URLSearchParams(location.search)
    const topic = topicIds.findIndex((x) => x === params.get('topic'))
    if (topic < 0) throw Error('Assunto ausente')
    const preview = definition(
      {
        game: id,
        age: Number(params.get('age')),
        answer: params.has('hard') ? 2 : 1,
        version: 1,
        seed: Number(params.get('seed') ?? 15),
        topic,
      },
      'Mariana',
      'Theo',
      params.has('play') ? 'play' : 'preview',
    )
    return (
      <div style={{ width: '100vw', height: '100dvh' }}>
        <TrainingFrame definition={preview} />
      </div>
    )
  }
  return (
    <AppRouterContext.Provider value={router as never}>
      <PathnameContext.Provider value={pathname}>
        <SearchParamsContext.Provider value={new URLSearchParams() as never}>
          <CommunityFrame
            user={user}
            banner={null}
            temCrianca
            criancas={[
              { id: THEO, name: 'Theo', band: 'explorador' },
              { id: SOFIA, name: 'Sofia', band: 'construtor' },
            ]}
            nickname="Lua Criadora"
          >
            <PageBody>
              {mode === 'direct' ? (
                <LockedGame
                  gate={data.course.courseTools!.gates.jogo!}
                  slug="curso-teste"
                  title={data.course.title}
                />
              ) : count >= 0 ? (
                <CursoView data={data} />
              ) : (
                <CreateGame
                  slug="curso-teste"
                  title="Transformando o vilão em aliado"
                  outline={['a', 'b', 'c']}
                  adult="Mariana"
                  suggestions={[]}
                />
              )}
              {mode && ['one', 'two', 'three', 'last', 'none'].includes(mode) && (
                <LessonCelebration
                  gifts={
                    mode === 'none'
                      ? undefined
                      : catalog.slice(0, mode === 'three' ? 3 : mode === 'two' ? 2 : 1)
                  }
                  progressBefore={progress(last ? 9 : 4)}
                  progressAfter={progress(last ? 10 : 5)}
                  publicationPending={false}
                  gamification={null}
                  nextHref={last ? null : '/cursos/curso-teste/aulas/f'}
                  courseHref="/cursos/curso-teste"
                  onClose={() => {}}
                />
              )}
            </PageBody>
          </CommunityFrame>
        </SearchParamsContext.Provider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  )
}

const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)
