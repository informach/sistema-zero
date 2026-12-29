import { afterEach, expect, mock, test } from 'bun:test'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { type ExoticComponent, Fragment, type ReactNode, StrictMode, useContext } from 'react'
import type { CourseDetailView, LessonDetailView } from '../src/lib/types'
import { fingirNavegacao } from './support/rota'

// O roteador desta fixture lê seus contextos: assim o teste troca só a página e preserva o layout.
await fingirNavegacao({
  usePathname: () => useContext(PathnameContext),
  useRouter: () => {
    const router = useContext(AppRouterContext)
    if (!router) throw new Error('Missing test router')
    return router
  },
})
const { LessonPlayer } = await import(
  '../src/app/(app)/cursos/[slug]/aulas/[lessonId]/lesson-player-client'
)
const { LessonCompletionRefreshProvider } = await import(
  '../src/components/kids/lesson-completion-refresh'
)

const lessonPath = '/cursos/jogo/aulas/primeira'
const course: CourseDetailView = {
  slug: 'jogo',
  title: 'Meu jogo',
  subtitle: null,
  description: null,
  coverImageUrl: null,
  access: { accessType: 'enrollment', expiresAt: null },
  progress: { completedLessons: 0, totalLessons: 2, percent: 0, lastCompletedAt: null },
  continueLessonId: 'primeira',
  myRating: null,
  salesPageUrl: null,
  modules: [],
}
const lesson: LessonDetailView = {
  id: 'primeira',
  slug: 'primeira',
  title: 'Primeira fase',
  courseSlug: course.slug,
  moduleId: 'mundo',
  estimatedMinutes: null,
  completed: false,
  positionSeconds: null,
  blocks: [],
  attachments: [],
}
const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
})

function mountLesson({
  faixa = 'construtor' as AgeBand,
  last = false,
  publication = false,
  failed = false,
  /** O `close` do <dialog> é síncrono no happy-dom: montar duas vezes fecharia a festa do curso. */
  Modo = StrictMode as ExoticComponent<{ children?: ReactNode }>,
} = {}) {
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL) => {
      if (String(input) === `/api/members/courses/${course.slug}/lessons/${lesson.id}`)
        return Response.json(lesson)
      if (String(input).endsWith('/complete'))
        return failed
          ? Response.json({ error: { message: 'Não foi possível concluir.' } }, { status: 503 })
          : Response.json({
              ...course.progress,
              completedLessons: last ? 2 : 1,
              percent: last ? 100 : 50,
            })
      return Response.json({})
    }),
    { preconnect: originalFetch.preconnect },
  )
  const refresh = mock(() => {})
  const router = {
    back() {},
    forward() {},
    push() {},
    replace() {},
    prefetch() {},
    refresh,
    bfcacheId: 'test',
  }
  const tree = (pathname: string, viewerId = 'aluno') => (
    <Modo>
      <AppRouterContext.Provider value={router}>
        <PathnameContext.Provider value={pathname}>
          <LessonCompletionRefreshProvider key={viewerId}>
            {pathname === lessonPath ? (
              <LessonPlayer
                course={
                  publication
                    ? {
                        ...course,
                        showcaseLessonId: 'primeira',
                        milestones: { completed: false, showcased: false },
                      }
                    : course
                }
                lesson={lesson}
                nextLessonHref={last ? null : '/cursos/jogo/aulas/segunda'}
                creatorBand={faixa}
                viewerId={viewerId}
                viewerWatermark={null}
                ratingViewer={{ name: 'Ana', age: 10, avatarUrl: null }}
                shareUrl={null}
              />
            ) : (
              <p>Destino da navegação</p>
            )}
          </LessonCompletionRefreshProvider>
        </PathnameContext.Provider>
      </AppRouterContext.Provider>
    </Modo>
  )
  const view = render(tree(lessonPath))
  return {
    refresh,
    navigate: (pathname: string, viewerId = 'aluno') => view.rerender(tree(pathname, viewerId)),
  }
}

const NOME_DO_FIM = /^(Aula concluída|Você conseguiu)!$/
const fim = () => screen.getByRole('dialog', { name: NOME_DO_FIM })
const semFim = () => screen.queryByRole('dialog', { name: NOME_DO_FIM }) === null
/** A atualização é adiada uma volta (`useLessonRefresh`). */
const umaVolta = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 5)))

async function complete() {
  await screen.findByRole('button', { name: 'Concluir aula' })
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Concluir aula' }))
  })
}

/** Toca no link sem deixar o Next navegar: quem troca a página é o teste. */
function tocar(link: HTMLElement) {
  const segurar = (evento: Event) => evento.preventDefault()
  window.addEventListener('click', segurar, { capture: true, once: true })
  fireEvent.click(link)
}

const CURSO = '/cursos/jogo'
const SEGUNDA = `${CURSO}/aulas/segunda`
test.each<{ faixa: AgeBand; nome: string; href: string; last?: boolean; publication?: boolean }>([
  { faixa: 'faisca', nome: 'Continuar', href: SEGUNDA },
  { faixa: 'explorador', nome: 'Continuar', href: SEGUNDA },
  { faixa: 'construtor', nome: 'Continuar', href: SEGUNDA },
  { faixa: 'arquiteto', nome: 'Próxima aula', href: SEGUNDA },
  { faixa: 'arquiteto', nome: 'Voltar ao curso', href: CURSO },
  { faixa: 'realizador', nome: 'Próxima aula', href: SEGUNDA },
  {
    faixa: 'construtor',
    nome: 'Mostrar no Mural',
    href: `${CURSO}#publicar`,
    last: true,
    publication: true,
  },
  {
    faixa: 'realizador',
    nome: 'Conferir publicação do projeto',
    href: `${CURSO}#publicar`,
    last: true,
    publication: true,
  },
])('$faixa: concluir e sair por "$nome" atualiza o layout uma vez: $href', async ({
  nome,
  href,
  ...cena
}) => {
  const { refresh, navigate } = mountLesson(cena)
  await complete()
  const link = within(fim()).getByRole('link', { name: nome })
  expect(link.getAttribute('href')).toBe(href)
  // O App Router substitui a página e preserva o layout. Até lá o fim continua na tela, e nada é
  // atualizado: a página que vai desmontar não disputa com a navegação.
  tocar(link)
  await umaVolta()
  expect(fim()).toBeTruthy()
  expect(refresh).not.toHaveBeenCalled()
  navigate(href.split('#')[0] ?? '')
  await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
  navigate('/outra-pagina')
  await umaVolta()
  expect(refresh).toHaveBeenCalledTimes(1)
})

test('na última aula a festa do curso entra antes, e a saída também atualiza uma vez', async () => {
  const { refresh, navigate } = mountLesson({ last: true, Modo: Fragment })
  await complete()
  const link = within(fim()).getByRole('link', { name: 'Continuar' })
  expect(link.getAttribute('href')).toBe(CURSO)
  tocar(link)
  tocar(await screen.findByRole('link', { name: 'Próximo curso' }))
  navigate('/trilhas')
  await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
  await umaVolta()
  expect(refresh).toHaveBeenCalledTimes(1)
})

test('ficar na aula fecha o fim e atualiza uma vez, sem nova atualização ao sair depois', async () => {
  const { refresh, navigate } = mountLesson({ faixa: 'visionario' })
  await complete()
  fireEvent.click(screen.getByRole('button', { name: 'Ficar nesta aula' }))
  expect(semFim()).toBe(true)
  await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
  navigate(CURSO)
  await umaVolta()
  expect(refresh).toHaveBeenCalledTimes(1)
})

test('fechar e navegar imediatamente não cancela a atualização ao desmontar a aula', async () => {
  const { refresh, navigate } = mountLesson()
  await complete()
  act(() => {
    fireEvent.keyDown(fim(), { key: 'Escape' })
    navigate('/cursos/jogo')
  })
  await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
})

test('o fim aberto não dispara atualização nem quando a mesma rota renderiza novamente', async () => {
  const { refresh, navigate } = mountLesson()
  await complete()
  navigate(lessonPath)
  await umaVolta()
  expect(fim()).toBeTruthy()
  expect(refresh).not.toHaveBeenCalled()
})

test('sair sem concluir não atualiza o layout', async () => {
  const { refresh, navigate } = mountLesson()
  navigate('/cursos/jogo')
  await umaVolta()
  expect(refresh).not.toHaveBeenCalled()
})

test('conclusão recusada não deixa atualização pendente', async () => {
  const { refresh, navigate } = mountLesson({ failed: true })
  await complete()
  expect(semFim()).toBe(true)
  navigate('/cursos/jogo')
  await umaVolta()
  expect(refresh).not.toHaveBeenCalled()
})

test('sair pela navegação do navegador também atualiza, e a pendência não passa para outro perfil', async () => {
  const { refresh, navigate } = mountLesson()
  await complete()
  navigate('/quarto')
  await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
  navigate(lessonPath)
  await complete()
  navigate('/cursos/jogo', 'outro-aluno')
  await umaVolta()
  expect(refresh).toHaveBeenCalledTimes(1)
})
