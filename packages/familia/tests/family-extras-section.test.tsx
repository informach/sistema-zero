import { afterEach, describe, expect, mock, test } from 'bun:test'
import type { FamilyRecurringRiderView } from '@sistemazero/core/commerce/family-order'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { FamilyExtrasSection } from '../src/components/familia/account/family-extras-section'

/**
 * "Crianças extras na mensalidade" na Conta › Compras: a lista vem do BFF, retirar pede
 * confirmação e manda a conta da página (`x-sz-viewer`) com só a extra escolhida.
 */
const originalFetch = globalThis.fetch
const viewer = '33333333-aaaa-4333-8333-333333333333'
const rider: FamilyRecurringRiderView = {
  orderId: '55555555-aaaa-4555-8555-555555555555',
  componentId: '66666666-aaaa-4666-8666-666666666666',
  state: 'active',
  monthlyCents: 4990,
  coveredUntil: '2099-12-31T15:00:00.000Z',
  joinedAt: '2026-12-02T10:00:00.000Z',
  leftAt: null,
  leaveRequestedAt: null,
}
type Call = { path: string; method: string; viewer: string | null; body: unknown }
let calls: Call[] = []

function install(listBody: unknown, leaveResponse?: () => Response) {
  calls = []
  let left = false
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers)
      calls.push({
        path: String(input),
        method: init?.method ?? 'GET',
        viewer: headers.get('x-sz-viewer'),
        body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
      })
      if (String(input).endsWith('/retirar')) {
        left = true
        return leaveResponse?.() ?? Response.json({ ...rider, state: 'leaving' })
      }
      return Response.json(
        left && !leaveResponse
          ? { managesBilling: true, riders: [{ ...rider, state: 'leaving' }] }
          : listBody,
      )
    }),
    { preconnect: originalFetch.preconnect },
  )
}

afterEach(() => {
  globalThis.fetch = originalFetch
})

describe('extras na mensalidade na Conta', () => {
  test('lista a extra e retira depois de confirmar, só com a extra pedida', async () => {
    install({ managesBilling: true, riders: [rider] })
    render(<FamilyExtrasSection viewerId={viewer} />)
    expect(await screen.findByText('Crianças extras')).toBeTruthy()
    expect(screen.getByText('Na mensalidade')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Retirar da mensalidade' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(/fim do período já pago/)).toBeTruthy()
    expect(calls.filter((call) => call.method === 'POST')).toHaveLength(0)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Retirar' }))
    await waitFor(() => expect(screen.queryByText('Saindo da mensalidade') !== null).toBe(true))
    expect(calls.find((call) => call.method === 'POST')).toEqual({
      path: '/api/familia/conta/extras/retirar',
      method: 'POST',
      viewer,
      body: { orderId: rider.orderId, componentId: rider.componentId },
    })
    expect(screen.queryByRole('button', { name: 'Retirar da mensalidade' }) === null).toBe(true)
  })

  test('quem não cuida da cobrança, ou sem extras, não vê a seção', async () => {
    install({ managesBilling: false, riders: [] })
    const { container } = render(<FamilyExtrasSection viewerId={viewer} />)
    await waitFor(() => expect(calls).toHaveLength(1))
    expect(container.textContent).toBe('')
  })

  test('Mesa da família, lote 6: sem extra, quem paga a assinatura vigente vê "Incluir"', async () => {
    install({ managesBilling: true, riders: [] })
    render(<FamilyExtrasSection viewerId={viewer} podeIncluir />)
    expect(await screen.findByText('Nenhuma criança extra agora.')).toBeTruthy()
    expect(screen.getByText(/R\$\s49,90 por mês ou R\$\s539 por 12 meses/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Incluir uma criança extra' })).toBeTruthy()
  })

  test('o segundo adulto (sem a cobrança) não vê a inclusão', async () => {
    install({ managesBilling: false, riders: [] })
    const { container } = render(<FamilyExtrasSection viewerId={viewer} podeIncluir />)
    await waitFor(() => expect(calls).toHaveLength(1))
    expect(container.textContent).toBe('')
  })

  test('leitura que falha mostra o aviso com "Tentar de novo"', async () => {
    calls = []
    globalThis.fetch = Object.assign(
      mock(async () => Response.json({ error: { code: 'SERVICE_UNAVAILABLE' } }, { status: 503 })),
      { preconnect: originalFetch.preconnect },
    )
    render(<FamilyExtrasSection viewerId={viewer} />)
    expect(await screen.findByText('Não deu para ler agora')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy()
  })
})
