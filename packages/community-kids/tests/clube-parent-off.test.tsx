import { afterEach, describe, expect, mock, test } from 'bun:test'
import {
  CLUBE_OFF_BY_PARENT_MESSAGE,
  DEFAULT_PARENT_CONTROLS,
} from '@sistemazero/core/parent-controls'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ChildLimits } from '../src/app/pais/_components/child-limits'
import { KidsClubeOffByParent } from '../src/components/kids/kids-clube-off'

/**
 * A chave dos pais do Clube (Famílias e Escolas, lote 17, regra adotada 71; seções 7 e 13.6 do
 * contrato `docs/familias-e-escolas/contratos/lote-17-mural.md`): a tela neutra da criança e a
 * chave na aba Limites (no molde do `child-limits.test.tsx`).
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

describe('o Clube desligado pelos pais: a tela da criança', () => {
  test('a frase do core, o motivo da família e nenhuma compra', () => {
    render(<KidsClubeOffByParent />)
    const text = document.body.textContent ?? ''
    expect(text).toContain(CLUBE_OFF_BY_PARENT_MESSAGE)
    expect(text).toContain('Combinado da família')
    expect(text).toContain('Essa é uma escolha da sua família.')
    expect(screen.getByRole('heading', { name: 'Clube dos Criadores' })).toBeTruthy()
    // Nada de plano, preço, compra ou convite a liberar (regra adotada 71: a tela é neutra).
    for (const proibido of [
      'R$',
      'Assinar',
      'assinatura',
      'plano',
      'Comunidade',
      'Liberar',
      'comprar',
    ])
      expect(text.includes(proibido)).toBe(false)
    const link = screen.getByRole('link', { name: /Ver os meus cursos/ }) as HTMLAnchorElement
    expect(link.getAttribute('href')).toBe('/cursos')
  })
})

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
    expect((chave as HTMLInputElement).checked).toBe(true)
    expect(document.body.textContent).toContain(
      'Desligada, Gabriel não vê o Clube nem escreve nele. O que Gabriel já escreveu continua lá.',
    )
    fireEvent.click(chave)
    await waitFor(() => expect(calls.some((call) => call.init?.method === 'PUT')).toBe(true))
    const put = calls.find((call) => call.init?.method === 'PUT')
    expect(put?.url).toBe(`/api/parents/children/${PERFIL}/controls`)
    expect(JSON.parse(String(put?.init?.body))).toEqual({ clube: false })
    await waitFor(() => expect((chave as HTMLInputElement).checked === false).toBe(true))
  })

  test('desligada na leitura aparece desligada; se não gravar, volta ao que era', async () => {
    serve((_url, init) =>
      init?.method === 'PUT'
        ? Response.json({ error: { code: 'X' } }, { status: 503 })
        : Response.json({ controls: { ...DEFAULT_PARENT_CONTROLS, clube: false } }),
    )
    render(<ChildLimits profileId={PERFIL} name="Gabriel" />)
    const chave = await screen.findByRole('switch', { name: /participar do Clube dos Criadores/ })
    expect((chave as HTMLInputElement).checked).toBe(false)
    fireEvent.click(chave)
    await waitFor(() => expect((chave as HTMLInputElement).disabled === false).toBe(true))
    expect((chave as HTMLInputElement).checked).toBe(false)
  })
})
