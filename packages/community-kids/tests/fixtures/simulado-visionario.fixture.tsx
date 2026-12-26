import { afterEach, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { forwardRef, type ReactNode } from 'react'
import {
  simuladoDoVisionarioDeTeste,
  tentativaDoSimulado,
} from '../../../member-shell/tests/support/simulado-falso'
import visionario from '../../src/components/kids/construtor/matematica/visionario-basico.json'
import { PLAYER_IDS } from './activity-player-view'

// O Simulado do Visionário no Kids: a tentativa abre na casca do Arquiteto no modo Visionário (com o
// plano pela rota do BFF: o plano do dia e o que o adulto vê) e a ficha mostra os cartões.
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
const render = renderNaFaixa('visionario')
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

const publicacao = simuladoDoVisionarioDeTeste()
const objetiva = simuladoDoVisionarioDeTeste({ objetiva: true })
const attemptUrl = `/api/bibliotecas/tentativas/${PLAYER_IDS.attempt}`
const passos = publicacao.variants[0]?.steps ?? []
const certa = (i: number) => {
  const step = passos[i]
  return step?.workspace.kind === 'interactive' && step.workspace.interaction.kind === 'choice'
    ? step.workspace.interaction.solution.answerId
    : ''
}
const errada = (i: number) => ['a', 'b', 'c', 'd', 'e'].find((id) => id !== certa(i)) as string

// A biblioteca do Básico do Visionário que a pessoa alcança (as 244 atividades do mapa).
const BASICO = '7d000000-0000-4000-8000-000000000009'
const acervo = [...new Map(visionario.map((c) => [c.id, c.atividade])).entries()]
const pagina = <T,>(items: T[]) => ({ items, nextCursor: null, hasMore: false })

/** O plano no BFF de mentira: `GET|PUT /api/bibliotecas/tentativas/<id>/plano`. */
let planoGuardado: Record<string, unknown> = {
  attemptId: PLAYER_IDS.attempt,
  strategy: 'two_passes',
  goalMinutes: 38,
  shareProcess: false,
  shareLevel: null,
  todaySections: null,
  calculator: null,
  updatedAt: '2027-02-01T13:00:00.000Z',
}
afterEach(() => {
  planoGuardado = {
    ...planoGuardado,
    strategy: 'two_passes',
    goalMinutes: 38,
    shareProcess: false,
    shareLevel: null,
    todaySections: null,
  }
})

/** O BFF de mentira sobre a tentativa em memória (as regras da prova do Members). */
function bffDa(tentativa: ReturnType<typeof tentativaDoSimulado>) {
  return network(async ({ url, method, body }) => {
    if (url === `${attemptUrl}/plano`) {
      if (method === 'PUT') planoGuardado = { ...planoGuardado, ...(body as object) }
      return Response.json(planoGuardado)
    }
    if (url.startsWith('/api/bibliotecas?'))
      return Response.json({
        libraries: pagina([
          {
            libraryId: BASICO,
            title: 'Matemática · Visionário · Básico',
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
              : await tentativa.interactions(PLAYER_IDS.attempt, body)
    return Response.json(view)
  })
}

test('a tentativa abre no plano do Visionário: hoje eu faço, a consulta, a estimativa e pular com motivo vão ao BFF; Sair volta', async () => {
  const tentativa = tentativaDoSimulado(objetiva, { attemptId: PLAYER_IDS.attempt })
  const calls = bffDa(tentativa)
  render(
    <AttemptPlayer
      attemptId={PLAYER_IDS.attempt}
      viewerId={PLAYER_IDS.profile}
      gravarFala
      level={0}
    />,
  )
  expect(await screen.findByText(/^OBMEP, nível 3: antes de começar, o seu plano/)).toBeTruthy()
  expect(screen.getByText('OBMEP 3 · teste')).toBeTruthy()
  expect(screen.queryByText('Simulado do Arquiteto')).toBeNull()
  expect(screen.getByText('Hoje eu faço')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: '1 trecho hoje' }))
  for (let i = 0; i < 40 && !calls.some((c) => c.method === 'PUT'); i++)
    await new Promise((ok) => setTimeout(ok, 5))
  expect(calls.find((c) => c.method === 'PUT')).toMatchObject({
    url: `${attemptUrl}/plano`,
    body: { todaySections: 1 },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Começar o simulado' }))
  expect(await screen.findByText('Trecho 1 de 3 · Questão 1 de 9')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Folha de consulta' }))
  expect(await screen.findByRole('dialog', { name: 'Folha de consulta' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Voltar à questão' }))
  fireEvent.click(screen.getByRole('button', { name: 'muito' }))
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${certa(0).toUpperCase()}: `) }))
  fireEvent.click(screen.getByRole('button', { name: 'Próxima' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Pular por agora' }))
  fireEvent.click(await screen.findByRole('button', { name: 'A conta é longa' }))
  expect(await screen.findByText('Trecho 1 de 3 · Questão 3 de 9')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Sair e continuar depois' }))
  for (let i = 0; i < 40 && !pushes.length; i++) await new Promise((ok) => setTimeout(ok, 5))
  expect(pushes).toEqual([`/bibliotecas/${PLAYER_IDS.library}`])
  expect(tentativa.chamadas.at(-1)?.metodo).toBe('pause')
  expect(tentativa.apoios()[0]).toMatchObject({ estimate: 2, consulted: true })
  expect(tentativa.apoios()[1]).toMatchObject({ skipReason: 'long' })
})

test('a 2ª fase: o item c com os rótulos da questão e o Falar com a permissão dos pais', async () => {
  const tentativa = tentativaDoSimulado(publicacao, { attemptId: PLAYER_IDS.attempt })
  bffDa(tentativa)
  render(
    <AttemptPlayer
      attemptId={PLAYER_IDS.attempt}
      viewerId={PLAYER_IDS.profile}
      gravarFala
      level={0}
    />,
  )
  expect(await screen.findByText(/^OBMEP, nível 3: antes de começar, o seu plano/)).toBeTruthy()
  expect(screen.queryByText('Hoje eu faço')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Começar o simulado' }))
  fireEvent.click(
    await screen.findByRole('button', { name: 'Questão 4, itens a, b e c, sem resposta' }),
  )
  fireEvent.click(await screen.findByRole('tab', { name: 'Item c: falta' }))
  expect(screen.getByText('O que o modelo prevê')).toBeTruthy()
  expect(screen.getByText('O que eu mudaria')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Falar' })).toBeTruthy()
})

test('entregue abre no resultado com "O que o adulto vê"; a correção tem o Investigue e leva ao mapa do Básico do Visionário no jogo', async () => {
  const entregue = tentativaDoSimulado(publicacao, {
    attemptId: PLAYER_IDS.attempt,
    respostas: [errada(0), '70', certa(2), '10', '19', 'Dia 21.', null, null, null],
  })
  const calls = bffDa(entregue)
  render(<AttemptPlayer attemptId={PLAYER_IDS.attempt} />)
  expect(await screen.findByText('Você entregou o simulado')).toBeTruthy()
  expect(screen.getByText('Acertou 3 de 8')).toBeTruthy()
  expect(screen.queryByRole('switch', { name: 'Mostrar o processo ao adulto' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'O que o adulto vê' }))
  const acertos = await screen.findByRole('button', { name: /^Acertos e tempo/ })
  expect(acertos.getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(screen.getByRole('button', { name: /^Também o processo/ }))
  for (let i = 0; i < 40 && !calls.some((c) => c.method === 'PUT'); i++)
    await new Promise((ok) => setTimeout(ok, 5))
  expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({ shareLevel: 'process' })
  fireEvent.click(screen.getByRole('button', { name: 'Ver a correção' }))
  expect(await screen.findByText('Correção · Questão 1 de 7')).toBeTruthy()
  expect(screen.getByRole('region', { name: 'Investigue' })).toBeTruthy()
  for (let i = 0; i < 150 && calls.filter((c) => c.url.includes('/acervo/')).length < 13; i++)
    await new Promise((ok) => setTimeout(ok, 10))
  fireEvent.click(await screen.findByRole('button', { name: 'Treinar: jogo 05 · Medidas e lotes' }))
  expect(pushes).toEqual([`/bibliotecas/${BASICO}?jogo=5`])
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
          title: 'Avaliação reservada · OBMEP 3 · 2ª fase',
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

test('a ficha mostra os cartões do Visionário: Começar cria a tentativa e abre já na tentativa', async () => {
  const calls = ficha([])
  render(<ActivitySheet {...props} />)
  expect(await screen.findByText(/^OBMEP, nível 3: antes de começar, o seu plano/)).toBeTruthy()
  expect(screen.getByText('OBMEP 3 · teste')).toBeTruthy()
  expect(screen.getByText('Folha de consulta')).toBeTruthy()
  expect(screen.getByText('Correção com Investigue')).toBeTruthy()
  expect(screen.queryByRole('button', { name: '38 min' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Começar' }))
  for (let i = 0; i < 20 && !pushes.length; i++) await new Promise((ok) => setTimeout(ok, 5))
  expect(calls.some((c) => c.method === 'POST' && c.url === '/api/bibliotecas/tentativas')).toBe(
    true,
  )
  expect(pushes).toEqual([`/bibliotecas/tentativa/${PLAYER_IDS.attempt}?rodada=1`])
})
