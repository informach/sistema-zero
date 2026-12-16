import { afterEach, describe, expect, mock, test } from 'bun:test'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ChildLimits } from '../src/app/(app)/minha-familia/_components/child-limits'

// Famílias e Escolas, lote 3: a chave dos pais que esconde a sequência de dias. A tela da criança
// (o fogo escondido, a comemoração e o aviso de que os responsáveis acompanham) continua no Kids
// (`packages/community-kids/tests/parent-streak.test.tsx`).

const originalFetch = globalThis.fetch
const PERFIL = '11111111-1111-4111-8111-111111111111'

afterEach(() => {
  globalThis.fetch = originalFetch
  cleanup()
})

describe('aba Limites: dias seguidos', () => {
  test('a chave da sequência grava { streak: false } e a página diz que a criança sabe', async () => {
    const calls: { url: string; init?: RequestInit }[] = []
    globalThis.fetch = Object.assign(
      mock(async (input: RequestInfo | URL, init?: RequestInit) => {
        calls.push({ url: String(input), init })
        return init?.method === 'PUT'
          ? Response.json({ controls: { ...DEFAULT_PARENT_CONTROLS, streak: false } })
          : Response.json({ controls: DEFAULT_PARENT_CONTROLS })
      }),
      { preconnect: originalFetch.preconnect },
    )
    render(<ChildLimits profileId={PERFIL} name="Gabriel" />)
    const chave = await screen.findByRole('switch', {
      name: /Deixar Gabriel ver a sequência de dias/,
    })
    expect(chave.getAttribute('aria-checked') === 'true').toBe(true)
    expect(document.body.textContent).toContain('Falhar um dia não tira nada')
    expect(document.body.textContent).toContain('Gabriel sabe que você acompanha')
    fireEvent.click(chave)
    await waitFor(() => expect(calls.some((call) => call.init?.method === 'PUT')).toBe(true))
    const put = calls.find((call) => call.init?.method === 'PUT')
    expect(JSON.parse(String(put?.init?.body))).toEqual({ streak: false })
    await waitFor(() => expect(chave.getAttribute('aria-checked') === 'false').toBe(true))
  })

  test('enquanto uma chave grava, a outra espera (a tela nunca mostra o que não foi salvo)', async () => {
    let soltar: (() => void) | undefined
    globalThis.fetch = Object.assign(
      mock(async (_input: RequestInfo | URL, init?: RequestInit) => {
        if (init?.method !== 'PUT') return Response.json({ controls: DEFAULT_PARENT_CONTROLS })
        await new Promise<void>((resolve) => {
          soltar = resolve
        })
        return Response.json({ controls: { ...DEFAULT_PARENT_CONTROLS, aiChat: false } })
      }),
      { preconnect: originalFetch.preconnect },
    )
    render(<ChildLimits profileId={PERFIL} name="Gabriel" />)
    const zappy = await screen.findByRole('switch', { name: /conversar com o Zappy/ })
    const sequencia = screen.getByRole('switch', { name: /sequência de dias/ })
    fireEvent.click(zappy)
    await waitFor(() => expect((sequencia as HTMLButtonElement).disabled).toBe(true))
    soltar?.()
    await waitFor(() => expect((sequencia as HTMLButtonElement).disabled).toBe(false))
    expect(sequencia.getAttribute('aria-checked') === 'true').toBe(true)
  })
})
