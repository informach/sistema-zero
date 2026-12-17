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
  test('mostra o tempo de hoje e a média, e grava o limite por dia e o aviso', async () => {
    const calls = serve((url, init) => {
      if (url.endsWith('/usage')) return Response.json({ usage: WEEK })
      if (init?.method === 'PUT')
        return Response.json({
          controls: { ...DEFAULT_PARENT_CONTROLS, ...JSON.parse(String(init.body)) },
        })
      return Response.json({ controls: DEFAULT_PARENT_CONTROLS })
    })
    render(<ChildLimits profileId={PERFIL} name="Gabriel" />)
    await screen.findByText('Hoje 25 min · média de 50 min nos dias de uso')
    expect(document.body.textContent).toContain('quanto tempo usa')

    const semLimite = screen.getByRole('button', { name: 'Sem limite' })
    expect(semLimite.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: '1 h' }))
    await waitFor(() => expect(calls.some((call) => call.init?.method === 'PUT')).toBe(true))
    expect(JSON.parse(String(calls.find((c) => c.init?.method === 'PUT')?.init?.body))).toEqual({
      dailyLimitMinutes: 60,
    })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: '1 h' }).getAttribute('aria-pressed')).toBe('true'),
    )

    const aviso = screen.getByRole('switch', { name: /Avisar Gabriel 5 minutos antes/ })
    await waitFor(() => expect((aviso as HTMLButtonElement).disabled).toBe(false))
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
    // 75 min não está nos botões: o "Outro" aparece marcado com o que está gravado.
    const select = (await screen.findByLabelText('Outro limite por dia')) as HTMLSelectElement
    expect(select.value).toBe('75')
    fireEvent.click(screen.getByRole('button', { name: 'Sem limite' }))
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
    await screen.findByText('Não deu para ler o tempo de hoje agora.')
    expect(screen.getByText('O limite continua valendo.')).toBeTruthy()
    expect(screen.getByRole('switch', { name: /conversar com o Zappy/ })).toBeTruthy()
  })
})
