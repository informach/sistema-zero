import { afterEach, describe, expect, mock, test } from 'bun:test'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ChildLimits } from '../src/app/(app)/minha-familia/_components/child-limits'

/**
 * A chave dos pais do Clube (Famílias e Escolas, lote 17, regra adotada 71; seções 7 e 13.6 do
 * contrato `docs/familias-e-escolas/contratos/lote-17-mural.md`): a chave na aba Limites (no molde
 * do `child-limits.test.tsx`). A tela neutra da criança continua no Kids
 * (`packages/community-kids/tests/clube-parent-off.test.tsx`).
 */

const originalFetch = globalThis.fetch
const PERFIL = '11111111-1111-4111-8111-111111111111'

afterEach(() => {
  cleanup()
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

describe('aba Limites: a chave do Clube dos Criadores', () => {
  test('ligada por padrão, com o nome e sem pronome, e desliga ao tocar', async () => {
    const calls = serve((_url, init) =>
      init?.method === 'PUT'
        ? Response.json({ controls: { ...DEFAULT_PARENT_CONTROLS, clube: false } })
        : Response.json({ controls: DEFAULT_PARENT_CONTROLS }),
    )
    render(<ChildLimits profileId={PERFIL} name="Gabriel" />)
    const chave = await screen.findByRole('switch', {
      name: /Deixar Gabriel participar do Clube dos Criadores/,
    })
    expect(chave.getAttribute('aria-checked') === 'true').toBe(true)
    expect(document.body.textContent).toContain(
      'Ligado: Gabriel lê e reage às criações de outras crianças.',
    )
    fireEvent.click(chave)
    await waitFor(() => expect(calls.some((call) => call.init?.method === 'PUT')).toBe(true))
    const put = calls.find((call) => call.init?.method === 'PUT')
    expect(put?.url).toBe(`/api/familia/children/${PERFIL}/controls`)
    expect(JSON.parse(String(put?.init?.body))).toEqual({ clube: false })
    await waitFor(() => expect(chave.getAttribute('aria-checked') === 'false').toBe(true))
    expect(document.body.textContent).toContain(
      'Desligado: Gabriel não vê o Clube nem escreve nele. O que já escreveu continua lá.',
    )
  })

  test('desligada na leitura aparece desligada; se não gravar, volta ao que era', async () => {
    serve((_url, init) =>
      init?.method === 'PUT'
        ? Response.json({ error: { code: 'X' } }, { status: 503 })
        : Response.json({ controls: { ...DEFAULT_PARENT_CONTROLS, clube: false } }),
    )
    render(<ChildLimits profileId={PERFIL} name="Gabriel" />)
    const chave = await screen.findByRole('switch', { name: /participar do Clube dos Criadores/ })
    expect(chave.getAttribute('aria-checked') === 'true').toBe(false)
    fireEvent.click(chave)
    await waitFor(() => expect((chave as HTMLButtonElement).disabled === false).toBe(true))
    expect(chave.getAttribute('aria-checked') === 'true').toBe(false)
  })
})
