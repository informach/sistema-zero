import { afterEach, describe, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

if (typeof document === 'undefined') GlobalRegistrator.register()
if (window.location.href === 'about:blank') {
  ;(window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(
    'http://localhost/admin/revisao',
  )
}
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', {
  value: true,
  writable: true,
  configurable: true,
})
const React = await import('react')
const { act } = React
const { createRoot } = await import('react-dom/client')
const { RevisaoClient } = await import('../src/app/admin/revisao/revisao-client')
const { weekStartOf, shiftWeek } = await import('@sistemazero/core/team-operations')

/** Revisão da semana (melhoria do admin, Lote 14): tela com BFF falso. */
const originalFetch = globalThis.fetch
const WEEK = weekStartOf(new Date())
const LAST = shiftWeek(WEEK, -1)
const JULIO = { userId: '22222222-2222-4222-8222-222222222222', name: 'Júlio' }
const HELENA = { userId: '11111111-1111-4111-8111-111111111111', name: 'Helena' }
const AT = '2026-12-01T12:00:00.000Z'

const signals = (activeFamilies: number, overdueItems: number) => ({
  activeFamilies,
  monthlyRevenueCents: 594_000,
  exits: 1,
  openRecoveryCases: 0,
  parentActivationRate: 0.6,
  childMinutes: 340,
  questions: 4,
  waitingItems: 3,
  overdueItems,
  familyCostCents: null,
  teamHours: null,
  topics: [
    {
      groupId: '66666666-6666-4666-8666-666666666666',
      subject: 'Por que repete',
      lessonTitle: 'O laço',
      questions: 4,
    },
  ],
  missing: ['custo'],
})

const carried = {
  id: '33333333-3333-4333-8333-333333333333',
  weekStart: shiftWeek(WEEK, -2),
  text: 'Gravar a explicação do laço',
  owner: JULIO,
  dueOn: null,
  state: 'aberto',
  createdBy: HELENA,
  createdAt: AT,
  updatedBy: HELENA,
  updatedAt: AT,
}

function review(weekStart: string, state: 'aberta' | 'fechada') {
  return {
    weekStart,
    state,
    signals: state === 'fechada' ? signals(22, 0) : null,
    closedBy: state === 'fechada' ? HELENA : null,
    closedAt: state === 'fechada' ? AT : null,
    agreements: [],
    carried: [carried],
    carriedTruncated: false,
    learnings: [
      {
        id: '44444444-4444-4444-8444-444444444444',
        weekStart,
        text: 'O vídeo novo reduziu as dúvidas',
        createdBy: HELENA,
        createdAt: AT,
      },
    ],
  }
}

/** `closed`: as semanas já fechadas. */
function stubFetch(closed: string[] = []) {
  const sent: { url: string; method: string; body: unknown }[] = []
  globalThis.fetch = ((input: string | URL | Request, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input)
    const method = init?.method ?? 'GET'
    if (method !== 'GET') {
      sent.push({ url, method, body: init?.body ? JSON.parse(String(init.body)) : null })
      return Promise.resolve(new Response(JSON.stringify({}), { status: 200 }))
    }
    const match = /^\/api\/admin\/weekly-review\/(\d{4}-\d{2}-\d{2})(\/signals)?$/.exec(url)
    const week = match?.[1] ?? ''
    const isClosed = closed.includes(week)
    const body =
      url === '/api/team/members'
        ? {
            members: [
              {
                ...JULIO,
                active: true,
                plannedHours: 24,
                reserveHours: 6,
                updatedBy: HELENA,
                updatedAt: AT,
              },
            ],
          }
        : match?.[2]
          ? {
              live: isClosed ? null : signals(22, 2),
              previous: closed.includes(shiftWeek(week, -1)) ? signals(20, 0) : null,
              previousClosed: closed.includes(shiftWeek(week, -1)),
            }
          : match
            ? review(week, isClosed ? 'fechada' : 'aberta')
            : null
    if (!body) return Promise.reject(new Error(`rota inesperada: ${url}`))
    return Promise.resolve(
      new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    )
  }) as typeof fetch
  return sent
}

async function settle() {
  for (let i = 0; i < 4; i += 1)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
}

async function montar() {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => root.render(<RevisaoClient currentWeek={WEEK} />))
  await settle()
  return { container, root }
}

const text = (container: HTMLElement) => (container.textContent ?? '').replace(/\s/g, ' ')
const button = (label: string) =>
  [...document.querySelectorAll('button')].find((item) => item.textContent?.trim() === label)

afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

describe('Revisão da semana', () => {
  test('semana em curso: sinais lidos agora, o que soma ainda sem comparação, sem botão de fechar', async () => {
    stubFetch([shiftWeek(WEEK, -1)])
    const { container, root } = await montar()
    const content = text(container)
    expect(content).toContain('Aberta')
    expect(content).toContain('Esta semana fecha a partir de segunda-feira.')
    expect(button('Fechar a semana') === undefined).toBe(true)
    expect(content).toContain('Lidos agora.')
    expect(content).toContain('Subiu 2, melhor')
    // Vencidos subindo é pior, e diz isso por escrito.
    expect(content).toContain('Subiu 2, pior')
    expect(content).toContain('Semana em andamento')
    expect(content).toContain('Não deu para ler: custo.')
    expect(content).toContain('Por que repete')
    expect(content).toContain('Gravar a explicação do laço')
    expect(content).toContain('O vídeo novo reduziu as dúvidas')
    expect(content).not.toContain('ainda não foi fechada')
    expect(container.querySelector('#combinado-texto') !== null).toBe(true)
    expect(container.querySelector('#aprendizado-texto') !== null).toBe(true)
    await act(async () => root.unmount())
  })

  test('semana passada aberta: o aviso leva até ela, e lá dá para marcar combinado e fechar', async () => {
    const sent = stubFetch()
    const { container, root } = await montar()
    expect(text(container)).toContain('ainda não foi fechada')
    await act(async () => button('Abrir a semana passada')?.click())
    await settle()
    await act(async () => button('Feito')?.click())
    await settle()
    expect(sent[0]).toEqual({
      url: `/api/admin/weekly-agreements/${carried.id}`,
      method: 'PATCH',
      body: { state: 'feito' },
    })
    await act(async () => button('Fechar a semana')?.click())
    await settle()
    const dialogButtons = [...document.querySelectorAll('button')].filter(
      (item) => item.textContent?.trim() === 'Fechar a semana',
    )
    await act(async () => dialogButtons.at(-1)?.click())
    await settle()
    expect(sent.at(-1)).toMatchObject({
      url: `/api/admin/weekly-review/${LAST}/close`,
      method: 'POST',
    })
    await act(async () => root.unmount())
  })

  test('semana fechada: sinais guardados, sem formulários e sem "Fechar a semana"', async () => {
    stubFetch([LAST, shiftWeek(WEEK, -2)])
    const { container, root } = await montar()
    const select = container.querySelector('select') as HTMLSelectElement
    await act(async () => {
      select.value = LAST
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await settle()
    const content = text(container)
    expect(content).toContain('Fechada por Helena')
    expect(content).toContain('Guardados quando a semana foi fechada.')
    expect(container.querySelector('#combinado-texto') === null).toBe(true)
    expect(container.querySelector('#aprendizado-texto') === null).toBe(true)
    expect(button('Fechar a semana') === undefined).toBe(true)
    await act(async () => root.unmount())
  })
})
