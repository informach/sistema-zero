import { afterEach, describe, expect, mock, test } from 'bun:test'
import type { UsageStatus } from '@sistemazero/core/usage-time'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { UsageGuard } from '../src/components/kids/usage-guard'
import { endStudyDocument } from '../src/lib/study-document'

// Tempo de uso (Famílias e Escolas, lote 4; tela B12): a área da criança bate o relógio e fecha
// quando o tempo acaba. A semana e o limite que os pais põem moram no Família desde 12/2026
// (`packages/familia/tests/usage-time.test.tsx`).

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

const STATUS: UsageStatus = {
  todaySeconds: 600,
  limitMinutes: 60,
  remainingSeconds: 3000,
  warn: false,
  blocked: false,
  counted: true,
}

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

  test.each([
    true,
    false,
  ])('pausa só uma vez ao sair e retoma ao voltar (pagehide primeiro=%s)', async (first) => {
    const calls = serve(() => Response.json(STATUS))
    render(<UsageGuard initial={STATUS} profileId={PERFIL} />)
    const hide = () => window.dispatchEvent(new Event('pagehide'))
    const visible = (value: string) =>
      Object.defineProperty(document, 'visibilityState', { configurable: true, value })
    try {
      await act(async () => {
        if (first) hide()
        visible('hidden')
        document.dispatchEvent(new Event('visibilitychange'))
        if (!first) hide()
        visible('visible')
        if (!first) document.dispatchEvent(new Event('visibilitychange'))
        window.dispatchEvent(new Event('pageshow'))
        if (first) document.dispatchEvent(new Event('visibilitychange'))
      })
      expect(calls.map((c) => JSON.parse(String(c.init?.body)).action)).toEqual([
        'beat',
        'pause',
        'beat',
      ])
    } finally {
      visible('visible')
    }
  })

  test('abre já fechada quando o limite do dia chegou', () => {
    serve(() => Response.json({ ...STATUS, remainingSeconds: 0, blocked: true }))
    render(
      <UsageGuard initial={{ ...STATUS, remainingSeconds: 0, blocked: true }} profileId={PERFIL} />,
    )
    expect(screen.getByRole('alertdialog', { name: 'O tempo de hoje acabou' })).toBeTruthy()
    expect(document.body.textContent).toContain('Seu trabalho está guardado')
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

test('resposta antiga não reabre a área depois da confirmação do limite', async () => {
  const first = Promise.withResolvers<Response>()
  let calls = 0
  serve(() =>
    ++calls === 1
      ? first.promise
      : Response.json({ ...STATUS, remainingSeconds: 0, blocked: true }),
  )
  render(<UsageGuard initial={STATUS} profileId={PERFIL} />)
  await act(async () => {
    window.dispatchEvent(new Event('pagehide'))
    window.dispatchEvent(new Event('pageshow'))
  })
  await screen.findByRole('alertdialog')
  await act(async () => first.resolve(Response.json(STATUS)))
  expect(screen.queryByRole('alertdialog') !== null).toBe(true)
  expect(calls).toBe(4)
})

test('troca rápida de página preserva a entrada e a pausa sem repetir o envio', async () => {
  const first = Promise.withResolvers<Response>()
  const calls = serve((_url, init) =>
    JSON.parse(String(init?.body)).action === 'beat' ? first.promise : Response.json(STATUS),
  )
  render(<UsageGuard initial={STATUS} profileId={PERFIL} />)
  await act(async () => {
    window.dispatchEvent(new Event('pagehide'))
  })
  await act(async () => first.resolve(Response.json({ ...STATUS, blocked: true })))
  expect(calls.map((c) => JSON.parse(String(c.init?.body)).action)).toEqual(['beat', 'pause'])
  expect(calls.every((c) => c.init?.keepalive === true)).toBe(true)
  expect(screen.queryByRole('alertdialog')).toBeNull()
})

test.each([
  'local',
  'outra aba',
])('o relógio invalida a página após a troca de sessão (%s)', async (origem) => {
  const pending = Promise.withResolvers<Response>()
  const calls = serve(() => pending.promise)
  render(<UsageGuard initial={STATUS} profileId={PERFIL} />)
  await act(async () => {
    window.dispatchEvent(
      origem === 'local'
        ? new Event('sz:session-changed')
        : new StorageEvent('storage', { key: 'sz:kids:session-change' }),
    )
    window.dispatchEvent(new Event('pagehide'))
    window.dispatchEvent(new Event('pageshow'))
    pending.resolve(Response.json({ ...STATUS, blocked: true }))
  })
  expect(calls).toHaveLength(1)
  expect(screen.queryByRole('alertdialog')).toBeNull()
})

test.each([
  401, 503,
])('a página para com 401 e se recupera de indisponibilidade (%i)', async (status) => {
  const calls = serve(() => Response.json({}, { status }))
  await act(async () => {
    render(<UsageGuard initial={STATUS} profileId={PERFIL} />)
  })
  await act(async () => {
    window.dispatchEvent(new Event('pagehide'))
    window.dispatchEvent(new Event('pageshow'))
  })
  expect(calls).toHaveLength(status === 401 ? 1 : 3)
})

test('o relógio que monta após o encerramento não envia pedidos nem contamina a página seguinte', async () => {
  const calls = serve(() => Response.json(STATUS))
  const proof = document.createElement('meta')
  proof.name = 'sz-session'
  document.head.append(proof)
  try {
    endStudyDocument()
    const old = render(<UsageGuard initial={STATUS} profileId={PERFIL} />)
    expect(calls).toHaveLength(0)
    old.unmount()
  } finally {
    proof.remove()
  }
  await act(async () => {
    render(<UsageGuard initial={STATUS} profileId={PERFIL} />)
  })
  expect(calls).toHaveLength(1)
})
