import {
  defaultTitle,
  games,
  gameTool,
  type Tool,
  tools,
  topicIds,
} from '@sistemazero/core/course-tools'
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
if (count >= 0) {
  const extra = (id: string, title: string, description: string, duration: string) => ({
    ...gameTool,
    id,
    slug: id,
    art: id,
    title,
    description,
    duration,
  })
  const list =
    count === 4
      ? [
          extra(
            'ideia',
            'Ideia pra agora',
            'Um jeito de aproveitar o que ele tá vendo, jogando ou criando.',
            '1 minuto',
          ),
          extra(
            'lupa',
            'O que isso exercita?',
            'Olhe um jogo, vídeo ou aplicativo e descubra o que ele desenvolve.',
            '3 minutos',
          ),
          gameTool,
          extra(
            'plano',
            'Plano Telas Aliadas',
            'O seu jeito de usar a tela nesta semana, e como foi.',
            '5 minutos',
          ),
        ]
      : count === 1
        ? [gameTool]
        : []
  if (count === 4) (tools as Tool[]).push(...list.filter((x) => x.id !== 'jogo'))
  if (count) data.course.courseTools = { title: defaultTitle, enabled: list.map((t) => t.id) }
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
        seed: 15,
        topic,
      },
      'Mariana',
      'Theo',
      'preview',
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
              {count >= 0 ? (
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
