import { afterEach, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { forwardRef, type ReactNode } from 'react'
import {
  simuladoDoConstrutorDeTeste,
  tentativaDoSimulado,
} from '../../../member-shell/tests/support/simulado-falso'
import casos from '../../src/components/kids/construtor/matematica/casos.json'
import { PLAYER_IDS } from './activity-player-view'

// O Simulado do Construtor no Kids: a tentativa abre na casca do Construtor e a ficha é a abertura.
const pushes: string[] = []
mock.module('next/navigation', () => ({
  usePathname: () => '/bibliotecas',
  useRouter: () => ({ push: (url: string) => pushes.push(url), refresh() {} }),
}))
mock.module('next/link', () => ({
  default: ({
    href,
    children,
    prefetch: _prefetch,
    ...rest
  }: {
    href: string
    children: ReactNode
    prefetch?: boolean
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))
mock.module('@/components/kids/mascot', () => ({ KidsMascot: () => null }))
mock.module('server-only', () => ({}))
mock.module('@sistemazero/studio/player', () => ({
  StudioProjectPlayer: forwardRef<HTMLIFrameElement, { title: string }>(function Fake(props, ref) {
    return <iframe ref={ref} title={props.title} />
  }),
}))
mock.module('@sistemazero/studio/project-validation', () => ({
  sanitizeProjectForHost: (project: unknown) => project,
}))
const { renderNaFaixa } = await import('../support/plataforma')
const render = renderNaFaixa('construtor')
const { AttemptPlayer } = await import(
  '../../src/app/(app)/bibliotecas/tentativa/[attemptId]/attempt-player'
)
const { ActivitySheet } = await import(
  '../../src/app/(app)/bibliotecas/atividade/[activityId]/activity-sheet'
)

const originalFetch = globalThis.fetch
type Call = { url: string; method: string; body: unknown }
function network(read: (call: Call) => Response | Promise<Response>) {
  const calls: Call[] = []
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const call = {
        url: String(input),
        method: init?.method ?? 'GET',
        body: init?.body ? JSON.parse(String(init.body)) : null,
      }
      calls.push(call)
      return read(call)
    },
    { preconnect: originalFetch.preconnect },
  )
  return calls
}
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
  pushes.length = 0
  localStorage.clear()
})

const publicacao = simuladoDoConstrutorDeTeste()
const attemptUrl = `/api/bibliotecas/tentativas/${PLAYER_IDS.attempt}`
const passos = publicacao.variants[0]?.steps ?? []
const certa = (i: number) => {
  const step = passos[i]
  return step?.workspace.kind === 'interactive' && step.workspace.interaction.kind === 'choice'
    ? step.workspace.interaction.solution.answerId
    : ''
}
const errada = (i: number) => ['a', 'b', 'c', 'd', 'e'].find((id) => id !== certa(i)) as string

// A biblioteca do Básico do Construtor que a criança alcança (os 120 títulos do mapa).
const BASICO = '7d000000-0000-4000-8000-000000000001'
const titulos = [...new Set(casos.map((c) => c.atividade))]
const pagina = <T,>(items: T[]) => ({ items, nextCursor: null, hasMore: false })
const atividade = (n: number) => `7b000000-0000-4000-8000-${String(n).padStart(12, '0')}`

/** O BFF de mentira sobre a tentativa em memória (as regras da prova do Members). */
function bffDa(tentativa: ReturnType<typeof tentativaDoSimulado>) {
  return network(async ({ url, method, body }) => {
    if (url.startsWith('/api/bibliotecas?'))
      return Response.json({
        libraries: pagina([
          {
            libraryId: BASICO,
            title: 'Matemática · Construtor · Básico',
            description: '',
            libraryLicenseId: '7f000000-0000-4000-8000-000000000001',
          },
        ]),
        attempts: [],
      })
    if (url.startsWith(`/api/bibliotecas/acervo/${BASICO}`)) {
      // De 20 em 20, como o BFF; o cursor aponta a última atividade da página.
      const depois = new URL(url, 'http://kids').searchParams.get('after')
      const inicio = depois ? Number((JSON.parse(depois) as { id: string }).id.slice(-12)) : 0
      const fim = inicio + 20 >= titulos.length
      return Response.json({
        items: titulos.slice(inicio, inicio + 20).map((title, k) => ({
          activityId: atividade(inicio + k + 1),
          revisionId: '7e000000-0000-4000-8000-000000000001',
          number: inicio + k + 1,
          title,
          publishedAt: '2026-12-15T00:00:00.000Z',
          variants: [],
          levels: null,
        })),
        nextCursor: fim
          ? null
          : {
              kind: 'activities',
              libraryId: BASICO,
              createdAt: '2026-12-15T00:00:00.000000Z',
              id: atividade(inicio + 20),
            },
        hasMore: !fim,
      })
    }
    if (!url.startsWith(attemptUrl)) return Response.json({}, { status: 404 })
    const resto = url.slice(attemptUrl.length)
    const comando = body as { expectedVersion: number }
    const view =
      method === 'GET'
        ? await tentativa.api.get(PLAYER_IDS.attempt)
        : resto === '/pause'
          ? await tentativa.api.pause(PLAYER_IDS.attempt, comando.expectedVersion)
          : resto === '/resume'
            ? await tentativa.api.resume(PLAYER_IDS.attempt, comando.expectedVersion)
            : resto === '/complete'
              ? await tentativa.api.complete(PLAYER_IDS.attempt, comando.expectedVersion)
              : await tentativa.api.interact(PLAYER_IDS.attempt, body as never)
    return Response.json(view)
  })
}

test('a tentativa abre na casca do Construtor; Começar vai à questão 1, a bandeirinha guarda e Sair volta', async () => {
  const tentativa = tentativaDoSimulado(publicacao, { attemptId: PLAYER_IDS.attempt })
  bffDa(tentativa)
  render(<AttemptPlayer attemptId={PLAYER_IDS.attempt} />)
  expect(await screen.findByText('Hoje é dia de simulado')).toBeTruthy()
  expect(screen.getByText('Simulado do Construtor')).toBeTruthy()
  expect(screen.getByRole('complementary', { name: 'Plano da prova' })).toBeTruthy()
  // Nada do player comum (etapas, Pausar, Concluir) nem a casca do Explorador.
  expect(screen.queryByRole('button', { name: 'Pausar' })).toBeNull()
  expect(screen.queryByText('Hoje é dia de simulado!')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Começar o simulado' }))
  expect(await screen.findByText('Trecho 1 de 3 · Questão 1 de 6')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Revisar depois' }))
  fireEvent.click(screen.getByRole('button', { name: 'Sair e continuar depois' }))
  for (let i = 0; i < 20 && !pushes.length; i++) await new Promise((ok) => setTimeout(ok, 5))
  expect(pushes).toEqual([`/bibliotecas/${PLAYER_IDS.library}`])
  expect(tentativa.chamadas.map((c) => c.action ?? c.metodo)).toEqual(['get', 'save', 'pause'])
  expect(tentativa.apoios()[0]?.flagged).toBe(true)
})

test('entregue abre no resultado; a correção leva ao mapa do Básico do Construtor no jogo da aula', async () => {
  const entregue = tentativaDoSimulado(publicacao, {
    attemptId: PLAYER_IDS.attempt,
    respostas: [certa(0), '89', null, errada(3), null, certa(5)],
  })
  const calls = bffDa(entregue)
  render(<AttemptPlayer attemptId={PLAYER_IDS.attempt} />)
  expect(await screen.findByText('Você entregou o simulado')).toBeTruthy()
  expect(screen.getByText('Acertou 2 de 6')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Ver a correção' }))
  expect(await screen.findByText('Correção · Questão 2 de 6')).toBeTruthy()
  // A busca da biblioteca do Básico carrega o reconhecimento do mapa sob demanda.
  for (let i = 0; i < 100 && calls.filter((c) => c.url.includes('/acervo/')).length < 6; i++)
    await new Promise((ok) => setTimeout(ok, 10))
  fireEvent.click(
    await screen.findByRole('button', { name: 'Treinar: jogo 18 · A encomenda das caixas' }),
  )
  expect(pushes).toEqual([`/bibliotecas/${BASICO}?jogo=18`])
})

function ficha(attempts: { attemptId: string; state: string }[]) {
  const variante = publicacao.variants[0]
  const view = tentativaDoSimulado(publicacao).view()
  return network(({ url, method }) => {
    if (url.startsWith('/api/bibliotecas/fichas/'))
      return Response.json({
        activityId: PLAYER_IDS.activity,
        libraryId: PLAYER_IDS.library,
        libraryAccess: {
          libraryId: PLAYER_IDS.library,
          title: 'Avaliação reservada · Mirim 2 · 1ª fase',
          description: '',
          libraryLicenseId: PLAYER_IDS.license,
        },
        revisionId: PLAYER_IDS.revision,
        withdrawn: false,
        variants: [{ id: variante?.id, title: variante?.title }],
        content: view.content,
      })
    if (url.startsWith('/api/bibliotecas/tentativas?'))
      return Response.json(
        attempts.map((a) => ({
          ...a,
          activityId: PLAYER_IDS.activity,
          libraryId: PLAYER_IDS.library,
          activityTitle: publicacao.title,
          sharedSessionId: null,
          updatedAt: '2027-02-01T13:00:00.000Z',
        })),
      )
    if (url === '/api/bibliotecas/tentativas' && method === 'POST')
      return Response.json({ attempt: { id: PLAYER_IDS.attempt } })
    return Response.json({}, { status: 404 })
  })
}
const props = {
  subjectKey: 'child',
  activityId: PLAYER_IDS.activity,
  revisionId: PLAYER_IDS.revision,
  libraryId: PLAYER_IDS.library,
}

test('a ficha é a abertura do Construtor: Começar cria a tentativa e abre já na questão', async () => {
  const calls = ficha([])
  render(<ActivitySheet {...props} />)
  expect(await screen.findByText('Hoje é dia de simulado')).toBeTruthy()
  expect(screen.getByText('Simulado do Construtor')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Começar' }))
  for (let i = 0; i < 20 && !pushes.length; i++) await new Promise((ok) => setTimeout(ok, 5))
  expect(calls.some((c) => c.method === 'POST' && c.url === '/api/bibliotecas/tentativas')).toBe(
    true,
  )
  expect(pushes).toEqual([`/bibliotecas/tentativa/${PLAYER_IDS.attempt}?rodada=1`])
})

test('a ficha da prova entregue leva ao resultado', async () => {
  ficha([{ attemptId: PLAYER_IDS.attempt, state: 'completed' }])
  render(<ActivitySheet {...props} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Ver o resultado' }))
  expect(pushes).toEqual([`/bibliotecas/tentativa/${PLAYER_IDS.attempt}`])
})
