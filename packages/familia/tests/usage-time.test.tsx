import { afterEach, describe, expect, mock, test } from 'bun:test'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ChildLimits } from '../src/app/(app)/minha-familia/_components/child-limits'

// Tempo de uso (Famílias e Escolas, lote 4; tela B12): os pais veem a semana e põem o limite. O
// relógio da área da criança continua no Kids (`packages/community-kids/tests/usage-time.test.tsx`).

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
