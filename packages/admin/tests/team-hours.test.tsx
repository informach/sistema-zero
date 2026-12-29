import { afterEach, describe, expect, setSystemTime, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

if (typeof document === 'undefined') GlobalRegistrator.register()
if (window.location.href === 'about:blank') {
  ;(window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(
    'http://localhost/admin/hoje',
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
const { WeekHours, OwnWeekHours } = await import('../src/components/admin/week-hours')
const { hoursLabel, parseHours } = await import('../src/lib/team-hours')

/** Semana em horas e "Minhas horas" (melhoria do admin, Lote 15). */
const originalFetch = globalThis.fetch
const view = {
  weekStart: '2026-11-30',
  weeks: [
    { weekStart: '2026-11-23', hours: 46, recorded: true, planned: 56 },
    { weekStart: '2026-11-30', hours: 18.5, recorded: true, planned: 56 },
  ],
  entries: [],
  mine: [{ front: 'caixa', hours: 10.5 }],
  canLog: true,
  reinforcement: 'atencao',
}

afterEach(() => {
  setSystemTime()
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

async function settle() {
  for (let i = 0; i < 4; i += 1)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
}

describe('horas da equipe', () => {
  test('a autoria lê somente a projeção pessoal e não recebe a carga dos colegas', async () => {
    const requested: string[] = []
    globalThis.fetch = Object.assign(
      async (input: Parameters<typeof fetch>[0]) => {
        requested.push(String(input instanceof Request ? input.url : input))
        return Response.json({
          weekStart: '2026-11-30',
          mine: [{ front: 'conteudo', hours: 10 }],
          canLog: true,
          submitted: true,
          plannedHours: 8,
          reserveHours: 2,
        })
      },
      { preconnect: originalFetch.preconnect },
    )
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    await act(async () => root.render(<OwnWeekHours />))
    await settle()
    expect(requested).toEqual(['/api/team/hours/mine'])
    expect(container.textContent).toContain('8 h planejadas e 2 h de reserva')
    expect(container.textContent).not.toContain('Duas semanas')
    expect((container.querySelector('#horas-conteudo') as HTMLInputElement).value).toBe('10')
    await act(async () => root.unmount())
  })

  test('o que a pessoa digita vira horas com uma casa decimal', () => {
    expect(parseHours('2,5')).toBe(2.5)
    expect(parseHours('12')).toBe(12)
    expect(parseHours('2,25')).toBeNull()
    expect(parseHours('61')).toBeNull()
    expect(parseHours('abc')).toBeNull()
    expect(hoursLabel(44.8)).toBe('44,8 h')
  })

  test('mostra o total contra o limite e salva as horas da pessoa por frente', async () => {
    // O salvar confere se a semana da tela ainda é a semana de hoje (a virada de domingo
    // recarrega). Sem relógio fixo, o caso parou de salvar quando a semana de 30/11 passou.
    setSystemTime(new Date('2026-12-02T15:00:00.000Z'))
    const sent: { url: string; body: unknown }[] = []
    globalThis.fetch = ((input: string | URL | Request, init?: RequestInit) => {
      const url = String(input instanceof Request ? input.url : input)
      if (init?.method === 'PUT') sent.push({ url, body: JSON.parse(String(init.body)) })
      return Promise.resolve(
        new Response(JSON.stringify(view), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      )
    }) as typeof fetch
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    await act(async () => root.render(<WeekHours />))
    await settle()
    const text = (container.textContent ?? '').replace(/\s/g, ' ')
    expect(text).toContain('18,5 h')
    expect(text).toContain('Limite de 44,8 h (80% de 56 h planejadas).')
    expect(text).toContain('Uma semana acima de 80%')
    const gestao = container.querySelector('#horas-gestao') as HTMLInputElement
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
      setter?.call(gestao, '3')
      gestao.dispatchEvent(new Event('input', { bubbles: true }))
    })
    const save = [...container.querySelectorAll('button')].find(
      (button) => button.textContent?.trim() === 'Salvar minhas horas',
    )
    await act(async () => save?.click())
    await settle()
    expect(sent).toEqual([
      {
        url: '/api/team/hours/2026-11-30',
        body: {
          entries: [
            { front: 'caixa', hours: 10.5 },
            { front: 'gestao', hours: 3 },
          ],
        },
      },
    ])
    await act(async () => root.unmount())
  })

  test('quem não está no cadastro vê o aviso e o formulário apagado', async () => {
    globalThis.fetch = ((_input: string | URL | Request) =>
      Promise.resolve(
        new Response(JSON.stringify({ ...view, canLog: false }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      )) as typeof fetch
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    await act(async () => root.render(<WeekHours />))
    await settle()
    expect(container.textContent).toContain('precisa colocar você no cadastro da equipe')
    expect((container.querySelector('#horas-caixa') as HTMLInputElement).disabled).toBe(true)
    await act(async () => root.unmount())
  })
})
