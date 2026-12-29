import { afterEach, expect, mock, test } from 'bun:test'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { forwardRef, type ReactNode } from 'react'
import {
  simuladoPublicado,
  tentativaDoSimulado,
} from '../../../member-shell/tests/support/simulado-falso'
import { PLAYER_IDS } from './activity-player-view'

// O Simulado do Explorador no Kids: a tentativa abre nas telas próprias e a ficha é a abertura.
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
const render = renderNaFaixa('explorador')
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

const publicacao = simuladoPublicado('mirim-1-fase-1')
const attemptUrl = `/api/bibliotecas/tentativas/${PLAYER_IDS.attempt}`

/** O BFF de mentira sobre a tentativa em memória (as regras da prova do Members). */
function bffDa(tentativa: ReturnType<typeof tentativaDoSimulado>) {
  return network(async ({ url, method, body }) => {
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
              : await tentativa.interactions(PLAYER_IDS.attempt, body)
    return Response.json(view)
  })
}

test('a tentativa abre na abertura do simulado; Começar vai à questão 1 e Sair guarda e volta', async () => {
  const tentativa = tentativaDoSimulado(publicacao, { attemptId: PLAYER_IDS.attempt })
  bffDa(tentativa)
  render(<AttemptPlayer attemptId={PLAYER_IDS.attempt} />)
  expect(await screen.findByText(/^Hoje é dia de simulado!/)).toBeTruthy()
  expect(screen.getByText('15 questões, em 3 trechos de 5')).toBeTruthy()
  // Nada do player comum (etapas, Pausar, Concluir).
  expect(screen.queryByRole('button', { name: 'Pausar' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Começar' }))
  expect(await screen.findByText('Trecho 1 de 3 · Questão 1 de 15')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'C: 4' }))
  fireEvent.click(screen.getByRole('button', { name: 'Sair e continuar depois' }))
  await screen.findByText('Trecho 1 de 3 · Questão 1 de 15')
  for (let i = 0; i < 20 && !pushes.length; i++) await new Promise((ok) => setTimeout(ok, 5))
  expect(pushes).toEqual([`/bibliotecas/${PLAYER_IDS.library}`])
  expect(tentativa.chamadas.map((c) => c.action ?? c.metodo)).toEqual(['get', 'save', 'pause'])
})

test('com ?rodada=1 (vinda da ficha) abre direto na questão; entregue abre no resultado', async () => {
  const aberta = tentativaDoSimulado(publicacao, { attemptId: PLAYER_IDS.attempt })
  bffDa(aberta)
  const { unmount } = render(<AttemptPlayer attemptId={PLAYER_IDS.attempt} level={0} />)
  expect(await screen.findByText('Trecho 1 de 3 · Questão 1 de 15')).toBeTruthy()
  unmount()
  const entregue = tentativaDoSimulado(publicacao, {
    attemptId: PLAYER_IDS.attempt,
    respostas: Array.from({ length: 15 }, () => 'a'),
  })
  bffDa(entregue)
  render(<AttemptPlayer attemptId={PLAYER_IDS.attempt} />)
  expect(await screen.findByText('Você entregou o simulado!')).toBeTruthy()
  expect(screen.getByText('Vale treinar')).toBeTruthy()
})

function ficha(attempts: { attemptId: string; state: string }[], inicio?: Promise<Response>) {
  const variante = publicacao.variants[0]
  const view = tentativaDoSimulado(publicacao).view()
  return network(({ url, method }) => {
    if (url.startsWith('/api/bibliotecas/fichas/'))
      return Response.json({
        activityId: PLAYER_IDS.activity,
        libraryId: PLAYER_IDS.library,
        libraryAccess: {
          libraryId: PLAYER_IDS.library,
          title: 'Avaliação reservada · Mirim 1 · 1ª fase',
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
      return inicio ?? Response.json({ attempt: { id: PLAYER_IDS.attempt } })
    return Response.json({}, { status: 404 })
  })
}
const props = {
  subjectKey: 'child',
  activityId: PLAYER_IDS.activity,
  revisionId: PLAYER_IDS.revision,
  libraryId: PLAYER_IDS.library,
}

test('a ficha é a abertura: Começar cria a tentativa e abre já na questão', async () => {
  const calls = ficha([])
  render(<ActivitySheet {...props} />)
  expect(await screen.findByText(/^Hoje é dia de simulado!/)).toBeTruthy()
  expect(screen.queryByText('O que você vai fazer')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Começar' }))
  for (let i = 0; i < 20 && !pushes.length; i++) await new Promise((ok) => setTimeout(ok, 5))
  expect(calls.some((c) => c.method === 'POST' && c.url === '/api/bibliotecas/tentativas')).toBe(
    true,
  )
  expect(pushes).toEqual([`/bibliotecas/tentativa/${PLAYER_IDS.attempt}?rodada=1`])
})

test('a ficha da prova entregue leva ao resultado; a aberta continua na questão', async () => {
  ficha([{ attemptId: PLAYER_IDS.attempt, state: 'completed' }])
  const { unmount } = render(<ActivitySheet {...props} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Ver o resultado' }))
  expect(pushes).toEqual([`/bibliotecas/tentativa/${PLAYER_IDS.attempt}`])
  unmount()
  pushes.length = 0
  ficha([{ attemptId: PLAYER_IDS.attempt, state: 'paused' }])
  render(<ActivitySheet {...props} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Continuar' }))
  expect(pushes).toEqual([`/bibliotecas/tentativa/${PLAYER_IDS.attempt}?rodada=1`])
})

test('Voltar enquanto abre o simulado ignora a resposta tardia da tentativa', async () => {
  const inicio = Promise.withResolvers<Response>()
  ficha([], inicio.promise)
  render(<ActivitySheet {...props} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Começar' }))
  expect(screen.getByText('Abrindo o simulado')).toBeTruthy()
  expect(screen.getByText('O Voltar já funciona.')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Começar' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Voltar' }))
  await act(async () => {
    inicio.resolve(Response.json({ attempt: { id: PLAYER_IDS.attempt } }))
    await inicio.promise
  })
  expect(pushes).toEqual([`/bibliotecas/${PLAYER_IDS.library}`])
})

test('a falha ao abrir devolve Começar com o recado da prova', async () => {
  ficha(
    [],
    Promise.resolve(Response.json({ error: { message: 'Tente outra vez.' } }, { status: 503 })),
  )
  render(<ActivitySheet {...props} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Começar' }))
  expect(await screen.findByText('Tente outra vez.')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Começar' })).toBeTruthy()
  expect(screen.queryByText('Abrindo o simulado')).toBeNull()
  expect(pushes).toEqual([])
})
