import { afterEach, describe, expect, mock, test } from 'bun:test'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ChildLimits } from '../src/app/pais/_components/child-limits'

// A aba Limites da página do filho (Famílias e Escolas, lote 2): a chave da conversa com o Zappy.

const originalFetch = globalThis.fetch
const PERFIL = '11111111-1111-4111-8111-111111111111'

afterEach(() => {
  globalThis.fetch = originalFetch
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

describe('aba Limites', () => {
  test('mostra a chave ligada e desliga ao tocar', async () => {
    const calls = serve((_url, init) =>
      init?.method === 'PUT'
        ? Response.json({ controls: { ...DEFAULT_PARENT_CONTROLS, aiChat: false } })
        : Response.json({ controls: DEFAULT_PARENT_CONTROLS }),
    )
    render(<ChildLimits profileId={PERFIL} name="Gabriel" />)
    const chave = await screen.findByRole('switch', {
      name: /Deixar Gabriel conversar com o Zappy/,
    })
    expect((chave as HTMLInputElement).checked).toBe(true)
    expect(document.body.textContent).toContain('As falas do Zappy dentro das aulas não dependem')
    fireEvent.click(chave)
    await waitFor(() => expect(calls.some((call) => call.init?.method === 'PUT')).toBe(true))
    const put = calls.find((call) => call.init?.method === 'PUT')
    expect(put?.url).toBe(`/api/parents/children/${PERFIL}/controls`)
    expect(JSON.parse(String(put?.init?.body))).toEqual({ aiChat: false })
    await waitFor(() => expect((chave as HTMLInputElement).checked === false).toBe(true))
  })

  test('se não gravar, a chave volta ao que era', async () => {
    serve((_url, init) =>
      init?.method === 'PUT'
        ? Response.json({ error: { code: 'X' } }, { status: 503 })
        : Response.json({ controls: DEFAULT_PARENT_CONTROLS }),
    )
    render(<ChildLimits profileId={PERFIL} name="Gabriel" />)
    const chave = await screen.findByRole('switch', { name: /conversar com o Zappy/ })
    fireEvent.click(chave)
    await waitFor(() => expect((chave as HTMLInputElement).disabled === false).toBe(true))
    expect((chave as HTMLInputElement).checked).toBe(true)
  })

  test('sem conseguir ler, diz que não abriu (não finge uma chave)', async () => {
    serve(() => Response.json({ error: { code: 'X' } }, { status: 503 }))
    render(<ChildLimits profileId={PERFIL} name="Gabriel" />)
    await screen.findByText(/Não foi possível abrir os limites agora/)
    expect(screen.queryByRole('switch') === null).toBe(true)
  })
})

describe('aba Limites: perfil não encontrado', () => {
  test('404 não manda tentar de novo', async () => {
    serve(() => Response.json({ error: { code: 'CONTENT_NOT_FOUND' } }, { status: 404 }))
    render(<ChildLimits profileId={PERFIL} name="Gabriel" />)
    await screen.findByText(/ainda não estão disponíveis/)
    expect(document.body.textContent?.includes('Tente de novo')).toBe(false)
  })
})
