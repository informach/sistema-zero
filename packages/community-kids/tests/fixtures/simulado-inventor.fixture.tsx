import { afterEach, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { forwardRef, type ReactNode } from 'react'
import {
  simuladoDoInventorDeTeste,
  tentativaDoSimulado,
} from '../../../member-shell/tests/support/simulado-falso'
import inventor from '../../src/components/kids/construtor/matematica/inventor.json'
import { PLAYER_IDS } from './activity-player-view'

// O Simulado do Inventor no Kids: a tentativa abre na casca do Inventor e a ficha é a abertura.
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
const render = renderNaFaixa('inventor')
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
        body: typeof init?.body === 'string' ? JSON.parse(init.body) : (init?.body ?? null),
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

const publicacao = simuladoDoInventorDeTeste()
const attemptUrl = `/api/bibliotecas/tentativas/${PLAYER_IDS.attempt}`
const passos = publicacao.variants[0]?.steps ?? []
const certa = (i: number) => {
  const step = passos[i]
  return step?.workspace.kind === 'interactive' && step.workspace.interaction.kind === 'choice'
    ? step.workspace.interaction.solution.answerId
    : ''
}
const errada = (i: number) => ['a', 'b', 'c', 'd', 'e'].find((id) => id !== certa(i)) as string

// A biblioteca do Básico do Inventor que a criança alcança (as 163 atividades do mapa).
const BASICO = '7d000000-0000-4000-8000-000000000009'
const acervo = [...new Map(inventor.map((c) => [c.id, c.atividade])).entries()]
const pagina = <T,>(items: T[]) => ({ items, nextCursor: null, hasMore: false })

/** O BFF de mentira sobre a tentativa em memória (as regras da prova do Members). */
function bffDa(tentativa: ReturnType<typeof tentativaDoSimulado>) {
  return network(async ({ url, method, body }) => {
    if (url.startsWith('/api/bibliotecas?'))
      return Response.json({
        libraries: pagina([
          {
            libraryId: BASICO,
            title: 'Matemática · Inventor · Básico',
            description: '',
            libraryLicenseId: '7f000000-0000-4000-8000-000000000009',
          },
        ]),
        attempts: [],
      })
    if (url.startsWith(`/api/bibliotecas/acervo/${BASICO}`)) {
      const pedido = new URL(url, 'http://kids').searchParams
      const depois = pedido.get('after')
      const limite = Number(pedido.get('limit') ?? 20)
      const inicio = depois
        ? acervo.findIndex(([id]) => id === (JSON.parse(depois) as { id: string }).id) + 1
        : 0
      const fim = inicio + limite >= acervo.length
      return Response.json({
        items: acervo.slice(inicio, inicio + limite).map(([activityId, title], k) => ({
          activityId,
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
              id: acervo[inicio + limite - 1]?.[0],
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

test('a tentativa abre na casca do Inventor; conferi guarda, o item c tem o Falar com a permissão e Sair volta', async () => {
  const tentativa = tentativaDoSimulado(publicacao, { attemptId: PLAYER_IDS.attempt })
  bffDa(tentativa)
  render(<AttemptPlayer attemptId={PLAYER_IDS.attempt} viewerId={PLAYER_IDS.profile} gravarFala />)
  expect(await screen.findByText('Simulado da OBMEP, nível 1')).toBeTruthy()
  expect(screen.getByText('Simulado do Inventor')).toBeTruthy()
  expect(screen.getByRole('complementary', { name: 'Plano da prova' })).toBeTruthy()
  // Nada do player comum nem das cascas do Explorador e do Construtor.
  expect(screen.queryByRole('button', { name: 'Pausar' })).toBeNull()
  expect(screen.queryByText('Simulado do Construtor')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Começar o simulado' }))
  expect(await screen.findByText('Trecho 1 de 3 · Questão 1 de 7')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${certa(0).toUpperCase()}: `) }))
  fireEvent.click(screen.getByRole('button', { name: 'Conferi esta resposta' }))
  fireEvent.click(screen.getByRole('button', { name: 'Questão 4, itens a, b e c, sem resposta' }))
  fireEvent.click(await screen.findByRole('tab', { name: 'Item c: falta' }))
  expect(screen.getByRole('button', { name: 'Falar' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Desenhar' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Sair e continuar depois' }))
  for (let i = 0; i < 40 && !pushes.length; i++) await new Promise((ok) => setTimeout(ok, 5))
  expect(pushes).toEqual([`/bibliotecas/${PLAYER_IDS.library}`])
  expect(tentativa.chamadas.at(-1)?.metodo).toBe('pause')
  expect(tentativa.apoios()[0]).toMatchObject({ checked: true, flagged: false })
})

test('sem a permissão dos pais, o item c fica com Escrever e Desenhar', async () => {
  const tentativa = tentativaDoSimulado(publicacao, { attemptId: PLAYER_IDS.attempt })
  bffDa(tentativa)
  render(<AttemptPlayer attemptId={PLAYER_IDS.attempt} viewerId={PLAYER_IDS.profile} level={0} />)
  fireEvent.click(
    await screen.findByRole('button', { name: 'Questão 4, itens a, b e c, sem resposta' }),
  )
  fireEvent.click(await screen.findByRole('tab', { name: 'Item c: falta' }))
  expect(screen.getByRole('button', { name: 'Desenhar' })).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Falar' })).toBeNull()
})

test('entregue abre no resultado; a correção leva ao mapa do Básico do Inventor no jogo da aula', async () => {
  const entregue = tentativaDoSimulado(publicacao, {
    attemptId: PLAYER_IDS.attempt,
    respostas: [errada(0), '70', certa(2), '10', '19', 'Par.', null, null, null],
  })
  const calls = bffDa(entregue)
  render(<AttemptPlayer attemptId={PLAYER_IDS.attempt} />)
  expect(await screen.findByText('Você entregou o simulado')).toBeTruthy()
  expect(screen.getByText('Acertou 3 de 8')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Ver a correção' }))
  expect(await screen.findByText('Correção · Questão 1 de 7')).toBeTruthy()
  for (let i = 0; i < 100 && calls.filter((c) => c.url.includes('/acervo/')).length < 9; i++)
    await new Promise((ok) => setTimeout(ok, 10))
  fireEvent.click(await screen.findByRole('button', { name: 'Treinar: jogo 01 · Fitas e frações' }))
  expect(pushes).toEqual([`/bibliotecas/${BASICO}?jogo=1`])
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
          title: 'Avaliação reservada · OBMEP 1 · 1ª fase',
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

test('a ficha é a abertura do Inventor: Começar cria a tentativa e abre já na questão', async () => {
  const calls = ficha([])
  render(<ActivitySheet {...props} />)
  expect(await screen.findByText('Simulado da OBMEP, nível 1')).toBeTruthy()
  expect(screen.getByText('Simulado do Inventor')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Mostrar o tempo' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Começar' }))
  for (let i = 0; i < 20 && !pushes.length; i++) await new Promise((ok) => setTimeout(ok, 5))
  expect(calls.some((c) => c.method === 'POST' && c.url === '/api/bibliotecas/tentativas')).toBe(
    true,
  )
  expect(pushes).toEqual([`/bibliotecas/tentativa/${PLAYER_IDS.attempt}?rodada=1`])
})
