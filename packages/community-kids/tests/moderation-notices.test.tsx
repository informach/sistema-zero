import { afterEach, describe, expect, mock, test } from 'bun:test'
import { ModerationNotices } from '@sistemazero/member-shell/components/hub/moderation-notices'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

// Famílias e Escolas, lote 7 (ECA Digital): "Avisos da equipe" no Clube e no Mural. Quem denunciou
// vê o desfecho; quem teve a publicação tirada do ar vê o motivo e pede revisão.

const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
  cleanup()
})

const THREAD = '9b2f1d1e-7a55-4c2e-9d0a-1f2e3d4c5b6a'

function serve(view: unknown, appealStatus = 200) {
  const calls: { url: string; init?: RequestInit }[] = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      calls.push({ url, init })
      if (url.endsWith('/api/hub/my-moderation')) return Response.json(view)
      if (url.endsWith('/appeal'))
        return appealStatus === 200
          ? Response.json({ ok: true })
          : Response.json({ error: { code: 'APPEAL_EXISTS' } }, { status: appealStatus })
      return Response.json({ ok: true })
    }),
    { preconnect: originalFetch.preconnect },
  )
  return calls
}

const VIEW = {
  unseen: 2,
  reports: [
    {
      id: 'r1',
      targetType: 'thread',
      reason: 'palavrão no título',
      createdAt: '2026-11-20T12:00:00.000Z',
      resolvedAt: '2026-11-21T12:00:00.000Z',
      outcome: 'removed',
    },
  ],
  removed: [
    {
      targetType: 'thread',
      targetId: THREAD,
      status: 'hidden',
      excerpt: 'Meu jogo de nave',
      reason: 'O título tem uma palavra que não usamos aqui.',
      moderatedAt: '2026-11-21T12:00:00.000Z',
      canAppeal: true,
      appeal: null,
    },
  ],
}

describe('Avisos da equipe', () => {
  test('sem nada a mostrar, o botão não aparece', async () => {
    serve({ unseen: 0, reports: [], removed: [] })
    const { container } = render(<ModerationNotices />)
    await act(async () => new Promise((resolve) => setTimeout(resolve, 20)))
    expect(container.innerHTML).toBe('')
  })

  test('mostra a bolinha, abre com o desfecho e o motivo e marca como visto', async () => {
    const calls = serve(VIEW)
    render(<ModerationNotices />)
    const button = await screen.findByRole('button', { name: /Avisos da equipe/ })
    expect(button.textContent).toContain('2 avisos novos')
    fireEvent.click(button)
    expect(screen.getByText('A equipe tirou do ar. Obrigado por avisar.')).toBeTruthy()
    expect(screen.getByText('O título tem uma palavra que não usamos aqui.')).toBeTruthy()
    await waitFor(() =>
      expect(calls.some((call) => call.url.endsWith('/api/hub/my-moderation/seen'))).toBe(true),
    )
  })

  test('pede revisão com o texto da criança e recarrega os avisos', async () => {
    const calls = serve(VIEW)
    render(<ModerationNotices />)
    fireEvent.click(await screen.findByRole('button', { name: /Avisos da equipe/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Pedir revisão' }))
    fireEvent.change(screen.getByLabelText(/por que a publicação deveria voltar/), {
      target: { value: 'Era sem querer.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Enviar pedido' }))
    await waitFor(() => {
      const appeal = calls.find((call) => call.url.endsWith(`/api/hub/threads/${THREAD}/appeal`))
      expect(appeal?.init?.body).toBe(JSON.stringify({ message: 'Era sem querer.' }))
    })
    await waitFor(() =>
      expect(calls.filter((call) => call.url.endsWith('/api/hub/my-moderation')).length).toBe(2),
    )
  })

  test('pedido repetido mostra o recado certo', async () => {
    serve(VIEW, 409)
    render(<ModerationNotices />)
    fireEvent.click(await screen.findByRole('button', { name: /Avisos da equipe/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Pedir revisão' }))
    fireEvent.change(screen.getByLabelText(/por que a publicação deveria voltar/), {
      target: { value: 'de novo' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Enviar pedido' }))
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Você já pediu a revisão desta publicação.',
    )
  })
})

describe('Avisos da equipe: quem tirou do ar (lote 17)', () => {
  test('a instituição tirou do ar: a frase dela, e sem o recado da equipe sem motivo', async () => {
    serve({
      unseen: 1,
      reports: [],
      removed: [
        { ...VIEW.removed[0], reason: null, removedBy: 'escola' },
        { ...VIEW.removed[0], targetId: 'outro', excerpt: 'Jogo da clínica', removedBy: 'clinica' },
      ],
    })
    render(<ModerationNotices />)
    fireEvent.click(await screen.findByRole('button', { name: /Avisos da equipe/ }))
    expect(screen.getByText('A escola tirou do ar.')).toBeTruthy()
    expect(screen.getByText('A clínica tirou do ar.')).toBeTruthy()
    expect(screen.queryByText('A equipe não escreveu um motivo.')).toBeNull()
  })

  test('a equipe (ou o hub de antes) mantém o texto de hoje', async () => {
    serve({
      unseen: 1,
      reports: [],
      removed: [{ ...VIEW.removed[0], reason: null, removedBy: 'equipe' }],
    })
    render(<ModerationNotices />)
    fireEvent.click(await screen.findByRole('button', { name: /Avisos da equipe/ }))
    expect(screen.getByText('A equipe não escreveu um motivo.')).toBeTruthy()
    expect(screen.queryByText(/^(A escola|A clínica|O projeto) tirou do ar\.$/)).toBeNull()
  })
})
