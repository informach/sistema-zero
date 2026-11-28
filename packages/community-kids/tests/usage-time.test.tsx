import { afterEach, describe, expect, mock, test } from 'bun:test'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import type { UsageStatus } from '@sistemazero/core/usage-time'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ChildLimits } from '../src/app/pais/_components/child-limits'
import { UsageGuard } from '../src/components/kids/usage-guard'

// Tempo de uso (Famílias e Escolas, lote 4; tela B12): os pais veem a semana e põem o limite; a
// área da criança bate o relógio e fecha quando o tempo acaba.

const originalFetch = globalThis.fetch
const PERFIL = '11111111-1111-4111-8111-111111111111'

afterEach(() => {
  globalThis.fetch = originalFetch
  cleanup()
})

function serve(handler: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  const calls: { url: string; init?: RequestInit }[] = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      calls.push({ url, init })
      return handler(url, init)
    }),
    { preconnect: originalFetch.preconnect },
  )
  return calls
}

const WEEK = {
  todaySeconds: 25 * 60,
  weekSeconds: 4 * 3600 + 10 * 60,
  activeDays: 5,
  days: [],
}

const STATUS: UsageStatus = {
  todaySeconds: 600,
  limitMinutes: 60,
  remainingSeconds: 3000,
  warn: false,
  blocked: false,
  counted: true,
}

describe('aba Limites: tempo de uso', () => {
  test('mostra a semana e grava o limite por dia e o aviso', async () => {
    const calls = serve((url, init) => {
      if (url.endsWith('/usage')) return Response.json({ usage: WEEK })
      if (init?.method === 'PUT')
        return Response.json({
          controls: { ...DEFAULT_PARENT_CONTROLS, ...JSON.parse(String(init.body)) },
        })
      return Response.json({ controls: DEFAULT_PARENT_CONTROLS })
    })
    render(<ChildLimits profileId={PERFIL} name="Gabriel" />)
    await screen.findByText('4 h 10 min')
    expect(document.body.textContent).toContain(
      'Nos últimos 7 dias, Gabriel usou 4 h 10 min, em 5 dias',
    )
    expect(document.body.textContent).toContain('Hoje: 25 min')
    expect(document.body.textContent).toContain('quanto tempo usa')

    const select = screen.getByRole('combobox') as HTMLSelectElement
    expect(select.value).toBe('')
    fireEvent.change(select, { target: { value: '60' } })
    await waitFor(() => expect(calls.some((call) => call.init?.method === 'PUT')).toBe(true))
    expect(JSON.parse(String(calls.find((c) => c.init?.method === 'PUT')?.init?.body))).toEqual({
      dailyLimitMinutes: 60,
    })
    await waitFor(() => expect(select.value).toBe('60'))

    const aviso = screen.getByRole('switch', { name: /Avisar Gabriel 5 minutos antes/ })
    await waitFor(() => expect((aviso as HTMLInputElement).disabled).toBe(false))
    fireEvent.click(aviso)
    await waitFor(() =>
      expect(
        calls.filter((c) => c.init?.method === 'PUT').map((c) => JSON.parse(String(c.init?.body))),
      ).toContainEqual({ limitWarning: false }),
    )
  })

  test('voltar a "Sem limite" grava null', async () => {
    const calls = serve((url, init) => {
      if (url.endsWith('/usage')) return Response.json({ usage: WEEK })
      if (init?.method === 'PUT')
        return Response.json({ controls: { ...DEFAULT_PARENT_CONTROLS, dailyLimitMinutes: null } })
      return Response.json({ controls: { ...DEFAULT_PARENT_CONTROLS, dailyLimitMinutes: 75 } })
    })
    render(<ChildLimits profileId={PERFIL} name="Gabriel" />)
    const select = (await screen.findByRole('combobox')) as HTMLSelectElement
    // 75 min não está na lista curta, mas aparece porque é o que está gravado.
    expect(select.value).toBe('75')
    fireEvent.change(select, { target: { value: '' } })
    await waitFor(() => expect(calls.some((call) => call.init?.method === 'PUT')).toBe(true))
    expect(JSON.parse(String(calls.find((c) => c.init?.method === 'PUT')?.init?.body))).toEqual({
      dailyLimitMinutes: null,
    })
  })

  test('sem conseguir ler o tempo, as chaves continuam', async () => {
    serve((url) =>
      url.endsWith('/usage')
        ? Response.json({ error: { code: 'X' } }, { status: 503 })
        : Response.json({ controls: DEFAULT_PARENT_CONTROLS }),
    )
    render(<ChildLimits profileId={PERFIL} name="Gabriel" />)
    await screen.findByText(/Não foi possível ler o tempo de uso agora/)
    expect(screen.getByRole('switch', { name: /conversar com o Zappy/ })).toBeTruthy()
  })
})

describe('área da criança: o relógio e o limite', () => {
  test('bate ao abrir e manda pausa quando a área some', async () => {
    const calls = serve(() => Response.json(STATUS))
    render(<UsageGuard initial={STATUS} profileId={PERFIL} />)
    await waitFor(() => expect(calls.length).toBeGreaterThan(0))
    expect(calls[0]?.url).toBe('/api/usage/heartbeat')
    const first = JSON.parse(String(calls[0]?.init?.body))
    expect(first.action).toBe('beat')
    expect(first.tabId).toMatch(/^[A-Za-z0-9-]{1,64}$/)

    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' })
    try {
      act(() => {
        document.dispatchEvent(new Event('visibilitychange'))
      })
      await waitFor(() =>
        expect(calls.map((c) => JSON.parse(String(c.init?.body)).action)).toContain('pause'),
      )
      expect(calls.at(-1)?.init?.keepalive).toBe(true)
    } finally {
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' })
    }
  })

  test('abre já fechada quando o limite do dia chegou', () => {
    serve(() => Response.json({ ...STATUS, remainingSeconds: 0, blocked: true }))
    render(
      <UsageGuard initial={{ ...STATUS, remainingSeconds: 0, blocked: true }} profileId={PERFIL} />,
    )
    expect(screen.getByRole('alertdialog', { name: 'O tempo de hoje acabou' })).toBeTruthy()
    expect(document.body.textContent).toContain('Seu trabalho ficou guardado')
  })

  test('o batimento que diz que acabou fecha a área, e o dia seguinte abre de novo', async () => {
    let blocked = true
    const calls = serve(() =>
      Response.json(
        blocked
          ? { ...STATUS, remainingSeconds: 0, blocked: true }
          : { ...STATUS, todaySeconds: 0, remainingSeconds: 3600, blocked: false },
      ),
    )
    const shell = document.createElement('div')
    shell.className = 'kids-shell-row'
    document.body.append(shell)
    try {
      render(<UsageGuard initial={STATUS} profileId={PERFIL} />)
      await screen.findByRole('alertdialog')
      expect(shell.hasAttribute('inert')).toBe(true)
      // Fechou pelo batimento: a pausa sai na hora (o relógio do servidor não passa do limite).
      await waitFor(() =>
        expect(calls.map((c) => JSON.parse(String(c.init?.body)).action)).toContain('pause'),
      )
      blocked = false
      // A conferência da tela fechada é a cada minuto; a volta da aba faz a mesma pergunta na hora.
      act(() => {
        document.dispatchEvent(new Event('visibilitychange'))
      })
      await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
      expect(shell.hasAttribute('inert')).toBe(false)
    } finally {
      shell.remove()
    }
  })

  test('com a aba escondida, o prazo local não fecha a tela (o servidor não conta esse tempo)', async () => {
    serve(() => Response.json(STATUS))
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' })
    try {
      render(<UsageGuard initial={{ ...STATUS, remainingSeconds: 0.5 }} profileId={PERFIL} />)
      await act(async () => {
        await Bun.sleep(1_500)
      })
      expect(screen.queryByRole('alertdialog') === null).toBe(true)
    } finally {
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' })
    }
  })

  test('quem não conta (equipe, suporte) nunca vê a tela fechada', async () => {
    const calls = serve(() =>
      Response.json({ ...STATUS, limitMinutes: null, remainingSeconds: null, counted: false }),
    )
    render(
      <UsageGuard
        initial={{ ...STATUS, limitMinutes: null, remainingSeconds: null, counted: false }}
        profileId={PERFIL}
      />,
    )
    await waitFor(() => expect(calls.length).toBeGreaterThan(0))
    expect(screen.queryByRole('alertdialog') === null).toBe(true)
  })
})
