import { afterAll, afterEach, describe, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

// ⚠️ A suíte do member-shell roda num processo só: quem liga o happy-dom, desliga no fim
// (ver `prediction-quiz-explorador.test.tsx`).
const ligouOHappyDom = typeof document === 'undefined'
if (ligouOHappyDom) GlobalRegistrator.register()
afterAll(async () => {
  if (ligouOHappyDom) await GlobalRegistrator.unregister()
})
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { CustomerHelpdeskPortal } = await import('../src/components/customer-helpdesk-portal')

type PortalProps = Parameters<typeof CustomerHelpdeskPortal>[0]
const TICKET = '70000000-0000-4000-8000-000000000001'
const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
})

const ticket = {
  handlingMode: 'human',
  assistantState: 'human',
  handoffMessage: null,
  id: TICKET,
  version: 1,
  source: 'portal',
  subject: 'Não consigo autorizar o tablet',
  status: 'waiting',
  category: null,
  purpose: 'support',
  queue: null,
  lastMessageAt: '2026-12-15T13:00:00.000Z',
  messageCount: 1,
  createdAt: '2026-12-15T13:00:00.000Z',
}

async function mount(props: PortalProps) {
  const urls: string[] = []
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    urls.push(String(input))
    return Response.json({
      ticket,
      messages: [
        {
          authorKind: 'team',
          citations: [],
          id: '71000000-0000-4000-8000-000000000001',
          ticketId: TICKET,
          kind: 'portal',
          visibility: 'customer',
          direction: 'outbound',
          fromName: 'Equipe',
          bodyText: 'Confira o código do aparelho.',
          createdAt: '2026-12-15T14:00:00.000Z',
        },
      ],
      hasOlder: false,
      olderCursor: null,
      latestCursor: null,
      hasMore: false,
    })
  }) as unknown as typeof fetch
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => {
    root.render(<CustomerHelpdeskPortal {...props} />)
  })
  await act(async () => {})
  return {
    container,
    urls,
    voltar: () => container.querySelector('[aria-label="Voltar aos chamados"]') as HTMLElement,
    close: async () => {
      await act(async () => root.unmount())
      container.remove()
    },
  }
}

/**
 * Lote 6 (Família, 16/12/2026): a Ajuda tem a própria tabela "Seus chamados". O chamado clicado
 * nela abre a conversa no portal (`initialTicketId`) e "Voltar aos chamados" devolve à Ajuda
 * (`onClose`). Sem as duas props (o Kids), o portal abre e volta para a própria lista.
 */
describe('CustomerHelpdeskPortal com initialTicketId e onClose', () => {
  test('o chamado escolhido fora do portal abre a conversa dele', async () => {
    const f = await mount({ headingLevel: 'h2', initialTicketId: TICKET })
    expect(f.urls).toEqual([`/api/helpdesk/portal/tickets/${TICKET}`])
    expect(f.container.textContent?.includes('Confira o código do aparelho.')).toBe(true)
    await f.close()
  })

  test('voltar chama onClose em vez de abrir a lista do portal', async () => {
    let fechou = 0
    const f = await mount({
      initialQueue: 'incidente_tecnico',
      onClose: () => {
        fechou += 1
      },
    })
    await act(async () => f.voltar().click())
    expect(fechou).toBe(1)
    // A lista do portal não apareceu: o formulário continua até quem chamou trocar a tela.
    expect(f.container.querySelector('#support-purpose') === null).toBe(false)
    await f.close()
  })

  test('sem onClose, voltar abre a lista do portal, como antes', async () => {
    const f = await mount({ initialQueue: 'incidente_tecnico' })
    await act(async () => f.voltar().click())
    expect(f.container.querySelector('#support-purpose') === null).toBe(true)
    expect(f.urls).toEqual([])
    await f.close()
  })
})
