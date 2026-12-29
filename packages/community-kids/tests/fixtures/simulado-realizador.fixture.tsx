import { afterEach, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { forwardRef, type ReactNode } from 'react'
import {
  simuladoDoRealizadorDeTeste,
  tentativaDoSimulado,
} from '../../../member-shell/tests/support/simulado-falso'
import realizador from '../../src/components/kids/construtor/matematica/realizador-basico.json'
import { PLAYER_IDS } from './activity-player-view'

// O Simulado do Realizador no Kids: a tentativa abre na casca do Visionário um degrau acima (o
// plano pela rota do BFF, com a meta opcional), o resultado gera o link do resumo pela rota da
// pessoa, a ficha leva à sondagem, e a sondagem grava e leva à prova escolhida.
const pushes: string[] = []
mock.module('next/navigation', () => ({
  usePathname: () => '/bibliotecas',
  useRouter: () => ({
    push: (url: string) => pushes.push(url),
    back: () => pushes.push('voltou'),
    refresh() {},
  }),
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
const render = renderNaFaixa('realizador')
const { AttemptPlayer } = await import(
  '../../src/app/(app)/bibliotecas/tentativa/[attemptId]/attempt-player'
)
const { ActivitySheet } = await import(
  '../../src/app/(app)/bibliotecas/atividade/[activityId]/activity-sheet'
)
const { SondagemCliente } = await import(
  '../../src/app/(app)/simulados/realizador/sondagem-cliente'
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
const esperar = async (pronto: () => boolean, vezes = 60) => {
  for (let i = 0; i < vezes && !pronto(); i++) await new Promise((ok) => setTimeout(ok, 10))
}

const publicacao = simuladoDoRealizadorDeTeste()
const attemptUrl = `/api/bibliotecas/tentativas/${PLAYER_IDS.attempt}`
const TOKEN = 'Z'.repeat(43)

// As bibliotecas que a pessoa alcança: o Básico do Realizador (200 atividades) e as das provas
// (uma atividade cada, com o título da biblioteca que o gerador escreve).
const BASICO = '7d000000-0000-4000-8000-000000000009'
const acervo = [...new Map(realizador.map((c) => [c.id, c.atividade])).entries()]
const provas = [
  ['Avaliação reservada · Prova de base · Realizador', 'Simulado · Prova de base'],
  ['Avaliação reservada · Prova intermediária · Realizador', 'Simulado · Prova intermediária'],
  [
    'Avaliação reservada · Prova intermediária · questão aberta · Realizador',
    'Simulado · Prova intermediária · questão aberta',
  ],
  ['Avaliação reservada · OBMEP 3 · 1ª fase', 'Simulado · OBMEP 3 · 1ª fase'],
].map(([biblioteca, atividade], k) => ({
  libraryId: `7d000000-0000-4000-8000-0000000001${k}0`,
  biblioteca: biblioteca as string,
  activityId: `7a000000-0000-4000-8000-00000000000${k + 1}`,
  atividade: atividade as string,
}))
/** A ficha da prova k (a biblioteca dela e a atividade única). */
const fichaDa = (k: number) =>
  `/bibliotecas/atividade/${provas[k]?.activityId}?revisao=${REVISAO_DA_PROVA}&biblioteca=${provas[k]?.libraryId}`
const REVISAO_DA_PROVA = '7e000000-0000-4000-8000-000000000002'
const REVISAO = '7e000000-0000-4000-8000-000000000001'
const pagina = <T,>(items: T[]) => ({ items, nextCursor: null, hasMore: false })

let planoGuardado: Record<string, unknown> = {}
afterEach(() => {
  planoGuardado = {
    attemptId: PLAYER_IDS.attempt,
    strategy: 'two_passes',
    goalMinutes: 38,
    shareProcess: false,
    shareLevel: null,
    todaySections: null,
    calculator: null,
    updatedAt: '2027-02-01T13:00:00.000Z',
  }
})
planoGuardado = {
  attemptId: PLAYER_IDS.attempt,
  strategy: 'two_passes',
  goalMinutes: 38,
  shareProcess: false,
  shareLevel: null,
  todaySections: null,
  calculator: null,
  updatedAt: '2027-02-01T13:00:00.000Z',
}

/** As bibliotecas e os acervos no BFF de mentira (do tamanho pedido em `limit`, como o de verdade). */
function bibliotecas(url: string): Response | null {
  if (url.startsWith('/api/bibliotecas?'))
    return Response.json({
      libraries: pagina([
        {
          libraryId: BASICO,
          title: 'Matemática · Realizador · Básico',
          description: '',
          libraryLicenseId: '7f000000-0000-4000-8000-000000000009',
        },
        // A olímpica do Visionário (o mesmo título sem "· Realizador") não conta.
        ...provas.map((p, k) => ({
          libraryId: p.libraryId,
          title: p.biblioteca,
          description: '',
          libraryLicenseId: `7f000000-0000-4000-8000-0000000002${k}0`,
        })),
      ]),
      attempts: [],
    })
  const prova = provas.find((p) => url.startsWith(`/api/bibliotecas/acervo/${p.libraryId}`))
  if (prova)
    return Response.json({
      items: [
        {
          activityId: prova.activityId,
          revisionId: REVISAO_DA_PROVA,
          number: 1,
          title: prova.atividade,
          publishedAt: '2026-12-15T00:00:00.000Z',
          variants: [],
          levels: null,
          ageBand: 'realizador',
        },
      ],
      nextCursor: null,
      hasMore: false,
    })
  const lista = url.startsWith(`/api/bibliotecas/acervo/${BASICO}`) ? acervo : null
  if (!lista) return null
  const pedido = new URL(url, 'http://kids').searchParams
  const depois = pedido.get('after')
  const limite = Number(pedido.get('limit') ?? 20)
  const inicio = depois
    ? lista.findIndex(([id]) => id === (JSON.parse(depois) as { id: string }).id) + 1
    : 0
  const fim = inicio + limite >= lista.length
  return Response.json({
    items: lista.slice(inicio, inicio + limite).map(([activityId, title], k) => ({
      activityId,
      revisionId: REVISAO,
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
          id: lista[inicio + limite - 1]?.[0],
        },
    hasMore: !fim,
  })
}

/** O BFF de mentira sobre a tentativa em memória (as regras da prova do Members). */
function bffDa(tentativa: ReturnType<typeof tentativaDoSimulado>) {
  return network(async ({ url, method, body }) => {
    if (url === `${attemptUrl}/plano`) {
      if (method === 'PUT') planoGuardado = { ...planoGuardado, ...(body as object) }
      return Response.json(planoGuardado)
    }
    if (url === `${attemptUrl}/links`)
      return method === 'POST'
        ? Response.json(
            {
              id: '7c000000-0000-4000-8000-000000000001',
              level: (body as { level: string }).level,
              createdAt: '2027-02-01T13:00:00.000Z',
              expiresAt: '2027-03-03T13:00:00.000Z',
              token: TOKEN,
            },
            { status: 201 },
          )
        : Response.json({ links: [] })
    const lida = bibliotecas(url)
    if (lida) return lida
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

test('a tentativa abre no plano do Realizador: sem meta, a meta vai ao BFF, a calculadora entra no apoio; Sair volta', async () => {
  const tentativa = tentativaDoSimulado(publicacao, { attemptId: PLAYER_IDS.attempt })
  const calls = bffDa(tentativa)
  render(
    <AttemptPlayer
      attemptId={PLAYER_IDS.attempt}
      viewerId={PLAYER_IDS.profile}
      gravarFala
      level={0}
    />,
  )
  expect(
    await screen.findByText(/^Prova intermediária: antes de começar, o seu plano/),
  ).toBeTruthy()
  expect(screen.getByText('Prova intermediária')).toBeTruthy()
  expect(screen.queryByText('Simulado do Visionário')).toBeNull()
  await esperar(() => calls.some((c) => c.url === `${attemptUrl}/plano`))
  expect(screen.getByRole('button', { name: 'Sem meta' }).getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(screen.getByRole('button', { name: '45 min' }))
  await esperar(() => calls.some((c) => c.method === 'PUT'))
  expect(calls.find((c) => c.method === 'PUT')).toMatchObject({
    url: `${attemptUrl}/plano`,
    body: { goalMinutes: 45 },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Começar o simulado' }))
  expect((await screen.findAllByText('Questão 1 de 3')).length).toBeGreaterThan(0)
  fireEvent.click(screen.getByRole('button', { name: 'Calculadora e consulta' }))
  expect(await screen.findByRole('dialog', { name: 'Calculadora e consulta' })).toBeTruthy()
  for (const tecla of ['2', '9', 'dividir', '5', 'igual'])
    fireEvent.click(screen.getByRole('button', { name: tecla }))
  expect(screen.getByText('5,8')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Voltar à questão' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ler em partes' }))
  expect(screen.getByText('O que eu sei')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: /^C: / }))
  await esperar(() => tentativa.apoios()[0]?.calculator === true)
  expect(tentativa.apoios()[0]).toMatchObject({ consulted: true, calculator: true })
  fireEvent.click(screen.getByRole('button', { name: 'Sair e continuar depois' }))
  await esperar(() => pushes.length > 0)
  expect(pushes).toEqual([`/bibliotecas/${PLAYER_IDS.library}`])
})

test('entregue: o link do resumo pela rota da pessoa, "Depois:" leva à questão aberta e ao resumo, e o Treinar ao mapa do Básico do Realizador', async () => {
  const entregue = tentativaDoSimulado(publicacao, {
    attemptId: PLAYER_IDS.attempt,
    respostas: ['c', 'a', null],
  })
  const calls = bffDa(entregue)
  render(<AttemptPlayer attemptId={PLAYER_IDS.attempt} />)
  expect(await screen.findByText('Você entregou o simulado')).toBeTruthy()
  expect(screen.getByText('Acertou 1 de 3')).toBeTruthy()
  expect(screen.queryByText('O que o adulto vê')).toBeNull()
  fireEvent.click(await screen.findByRole('button', { name: 'Quem vê o seu resumo' }))
  const so = await screen.findByRole('button', { name: /^Só você/ })
  expect(so.getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(screen.getByRole('button', { name: /^O resumo com o processo/ }))
  await esperar(() => calls.some((c) => c.method === 'POST' && c.url.endsWith('/links')))
  expect(calls.find((c) => c.method === 'POST' && c.url.endsWith('/links'))?.body).toEqual({
    level: 'process',
  })
  const link = (await screen.findByRole('textbox', {
    name: 'O link do resumo',
  })) as HTMLInputElement
  expect(link.value).toBe(`${location.origin}/resumo/${TOKEN}`)
  expect(screen.getByText('vale até 03/03/2027')).toBeTruthy()
  // "Depois:": a questão aberta (achada no acervo das provas) e o resumo.
  const aberta = await screen.findByRole('link', { name: 'A questão aberta' })
  fireEvent.click(aberta)
  fireEvent.click(screen.getByRole('link', { name: 'Ver o seu resumo' }))
  expect(pushes).toEqual([fichaDa(2), `/bibliotecas/tentativa/${PLAYER_IDS.attempt}/resumo`])
  pushes.length = 0
  fireEvent.click(screen.getByRole('button', { name: 'Ver a correção' }))
  expect(await screen.findByText('Correção · Questão 2 de 3')).toBeTruthy()
  expect(screen.getByText('Onde isso aparece:')).toBeTruthy()
  await esperar(() => calls.filter((c) => c.url.includes(`/acervo/${BASICO}`)).length >= 10, 150)
  fireEvent.click(
    await screen.findByRole('button', { name: 'Treinar: jogo 18 · Potências e raízes' }),
  )
  expect(pushes).toEqual([`/bibliotecas/${BASICO}?jogo=18`])
})

function ficha() {
  const variante = publicacao.variants[0]
  const view = tentativaDoSimulado(publicacao).view()
  return network(({ url, method }) => {
    if (url.startsWith('/api/bibliotecas/fichas/'))
      return Response.json({
        activityId: PLAYER_IDS.activity,
        libraryId: PLAYER_IDS.library,
        libraryAccess: {
          libraryId: PLAYER_IDS.library,
          title: 'Avaliação reservada · Prova intermediária',
          description: '',
          libraryLicenseId: PLAYER_IDS.license,
        },
        revisionId: PLAYER_IDS.revision,
        withdrawn: false,
        variants: [{ id: variante?.id, title: variante?.title }],
        content: view.content,
      })
    if (url.startsWith('/api/bibliotecas/tentativas?')) return Response.json([])
    if (url === '/api/bibliotecas/tentativas' && method === 'POST')
      return Response.json({ attempt: { id: PLAYER_IDS.attempt } })
    return Response.json({}, { status: 404 })
  })
}

test('a ficha mostra os cartões do Realizador e o caminho para a sondagem; Começar abre a tentativa', async () => {
  const calls = ficha()
  render(
    <ActivitySheet
      subjectKey="pessoa"
      activityId={PLAYER_IDS.activity}
      revisionId={PLAYER_IDS.revision}
      libraryId={PLAYER_IDS.library}
    />,
  )
  expect(
    await screen.findByText(/^Prova intermediária: antes de começar, o seu plano/),
  ).toBeTruthy()
  expect(screen.getByText('Calculadora e consulta')).toBeTruthy()
  expect(screen.getByText('Ler em partes')).toBeTruthy()
  expect(
    screen
      .getByRole('link', { name: 'Não sabe por onde começar? Faça a sondagem' })
      .getAttribute('href'),
  ).toBe('/simulados/realizador')
  fireEvent.click(screen.getByRole('button', { name: 'Começar' }))
  await esperar(() => pushes.length > 0)
  expect(calls.some((c) => c.method === 'POST' && c.url === '/api/bibliotecas/tentativas')).toBe(
    true,
  )
  expect(pushes).toEqual([`/bibliotecas/tentativa/${PLAYER_IDS.attempt}?rodada=1`])
})

test('a sondagem: o objetivo, as seis perguntas, a sugestão marcada e a escolha gravada levam à prova', async () => {
  const calls = network(({ url, method, body }) => {
    if (url === '/api/bibliotecas/realizador/sondagem')
      return method === 'PUT'
        ? Response.json({ ...(body as object), updatedAt: '2027-02-01T13:00:00.000Z' })
        : Response.json({ error: { code: 'NOT_FOUND', message: 'x' } }, { status: 404 })
    return bibliotecas(url) ?? Response.json({}, { status: 404 })
  })
  render(<SondagemCliente />)
  expect(await screen.findByText('O que você quer com a Matemática agora?')).toBeTruthy()
  expect(screen.getByText('Não é nota e não vai para ninguém')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Por interesse, para ir longe' }))
  fireEvent.click(screen.getByRole('button', { name: 'Começar as perguntas' }))
  const calculadora = screen.getByRole('group', { name: 'Calculadora' })
  for (const name of ['1', '2', 'dividir', '3', 'igual']) {
    fireEvent.click(within(calculadora).getByRole('button', { name }))
  }
  expect(within(calculadora).getByText('12 ÷ 3 = 4')).toBeTruthy()
  fireEvent.click(within(calculadora).getByRole('button', { name: '5' }))
  expect(calculadora.querySelector('[data-visor-da-calculadora]')?.textContent).toBe('5')
  fireEvent.click(within(calculadora).getByRole('button', { name: 'Apagar o último dígito' }))
  expect(calculadora.querySelector('[data-visor-da-calculadora]')?.textContent).toBe('0')
  // As seis certas (a sexta é a do objetivo: o padrão).
  for (const certa of ['R$ 20,00', '45 minutos', 'R$ 20', 'R$ 70', 'R$ 29', '31']) {
    fireEvent.click(await screen.findByRole('button', { name: certa }))
    fireEvent.click(screen.getByRole('button', { name: 'Próxima' }))
  }
  expect(await screen.findByText('Uma sugestão para começar')).toBeTruthy()
  const olimpica = screen.getByRole('region', { name: 'Prova olímpica' })
  expect(olimpica.hasAttribute('data-sugerida')).toBe(true)
  expect(screen.getByText('Um padrão')).toBeTruthy()
  expect(screen.getAllByText('acertou esta')).toHaveLength(6)
  // A pessoa escolhe outra: grava a sugestão e a escolha, nunca as respostas.
  fireEvent.click(screen.getByRole('button', { name: 'Escolher esta: Prova intermediária' }))
  await esperar(() => pushes.length > 0)
  expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({
    objective: 'interesse',
    suggested: 'olimpica',
    chosen: 'intermediaria',
  })
  expect(pushes).toEqual([fichaDa(1)])
})
