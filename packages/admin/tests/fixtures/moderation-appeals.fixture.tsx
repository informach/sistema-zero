import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

if (typeof document === 'undefined') GlobalRegistrator.register()
if (window.location.href === 'about:blank') {
  ;(window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(
    'http://localhost/',
  )
}
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

// Processo isolado (ver `moderation-appeals.test.ts`): trocar `next/navigation` aqui não vaza.
let search = new URLSearchParams('aba=recursos')
const navigation = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...navigation,
  useRouter: () => ({
    back: () => {},
    forward: () => {},
    prefetch: () => {},
    push: () => {},
    refresh: () => {},
    replace: () => {},
  }),
  useSearchParams: () => search,
  usePathname: () => '/admin/comunidade/moderacao',
}))

const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { PlatformProvider } = await import('../../src/components/admin/platform-provider')
const { setPlatform } = await import('../../src/components/admin/platform-store')
const { ModerationClient } = await import(
  '../../src/app/admin/comunidade/moderacao/moderation-client'
)

// Famílias e Escolas, lote 7: a fila de pedidos de revisão e a decisão com recado.

const APPEAL_ID = '66666666-6666-4666-8666-666666666666'
const originalFetch = globalThis.fetch
const sent: Array<{ path: string; body: unknown }> = []
const close: Array<() => Promise<void>> = []
// Lote 17: campos a mais no pedido (o `removedBy`); vazio = o hub antigo, sem o campo.
let appealExtra: Record<string, unknown> = {}
let reportsHeld = false

beforeEach(() => {
  setPlatform('kids')
  search = new URLSearchParams('aba=recursos')
  sent.length = 0
  appealExtra = {}
  reportsHeld = false
  globalThis.fetch = Object.assign(
    (async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      const url = new URL(String(input), 'http://localhost')
      if (init?.method === 'POST') {
        sent.push({ path: url.pathname, body: init.body ? JSON.parse(String(init.body)) : null })
        return Response.json({ ok: true })
      }
      if (url.pathname === '/api/hub/admin/reports' && reportsHeld)
        return Response.json(
          { error: { code: 'HUB_LEGACY_REPORT_HISTORY_HELD', message: 'Canal protegido' } },
          { status: 503 },
        )
      if (url.pathname === '/api/hub/admin/spaces') return Response.json({ items: [], total: 0 })
      if (url.pathname === '/api/hub/admin/appeals')
        return Response.json({
          items: [
            {
              id: APPEAL_ID,
              targetType: 'thread',
              targetId: '77777777-7777-4777-8777-777777777777',
              spaceId: '88888888-8888-4888-8888-888888888888',
              audience: 'kids',
              authorId: '99999999-9999-4999-8999-999999999999',
              authorAccountId: null,
              authorDisplayName: 'Lia',
              message: 'Era só uma dúvida sobre o laço.',
              status: 'open',
              resolvedAt: null,
              resolutionNote: null,
              createdAt: '2026-11-28T12:00:00.000Z',
              moderationReason: 'Parecia propaganda.',
              moderatedAt: '2026-11-27T12:00:00.000Z',
              content: {
                status: 'hidden',
                title: 'Dúvida do laço',
                body: 'Como repete?',
                spaceName: 'Clube dos Criadores',
                channelName: 'Geral',
              },
              ...appealExtra,
            },
          ],
          total: 1,
          limit: 20,
          offset: 0,
        })
      return Response.json({ items: [], total: 0, limit: 20, offset: 0 })
    }) as typeof fetch,
    { preconnect: originalFetch.preconnect },
  )
})

afterEach(async () => {
  for (const cleanup of close.splice(0)) await cleanup()
  globalThis.fetch = originalFetch
})

async function settle() {
  for (let i = 0; i < 5; i += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
  }
}

async function mount(node: React.ReactNode) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () =>
    root.render(<PlatformProvider initialPlatform="kids">{node}</PlatformProvider>),
  )
  await settle()
  close.push(async () => {
    await act(async () => root.unmount())
    container.remove()
  })
  return container
}

const buttonsNamed = (root: ParentNode, label: string) =>
  [...root.querySelectorAll('button')].filter((button) => button.textContent?.trim() === label)

test('a fila mostra o pedido com o motivo da remoção; voltar ao ar manda a decisão e o recado', async () => {
  const container = await mount(<ModerationClient currentRole="admin" />)
  const text = container.textContent ?? ''
  expect(text).toContain('Pedidos de revisão (1)')
  expect(text).toContain('Era só uma dúvida sobre o laço.')
  expect(text).toContain('Parecia propaganda.')
  expect(text).toContain('Dúvida do laço')

  const [acceptButton] = buttonsNamed(container, 'Voltar ao ar')
  await act(async () => acceptButton?.click())
  const dialog = document.querySelector('[role="dialog"]') as HTMLElement
  expect(dialog.textContent).toContain('Recado para quem pediu (opcional)')
  const note = dialog.querySelector('textarea') as HTMLTextAreaElement
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(
      note,
      'Pode voltar, obrigado por explicar.',
    )
    note.dispatchEvent(new Event('input', { bubbles: true }))
  })
  const [confirmButton] = buttonsNamed(dialog, 'Voltar ao ar')
  await act(async () => confirmButton?.click())
  await settle()
  expect(sent).toEqual([
    {
      path: `/api/hub/admin/appeals/${APPEAL_ID}/resolve`,
      body: {
        action: 'accept',
        note: 'Pode voltar, obrigado por explicar.',
        operationId: expect.stringMatching(
          /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
        ),
      },
    },
  ])
})

test('lote 17: o pedido diz quem tirou do ar; sem o campo (hub antigo), a linha não aparece', async () => {
  let container = await mount(<ModerationClient currentRole="admin" />)
  expect(container.querySelector('[data-testid="recurso-quem-tirou"]') === null).toBe(true)
  expect((container.textContent ?? '').includes('Quem tirou do ar')).toBe(false)
  for (const cleanup of close.splice(0)) await cleanup()

  for (const [removedBy, label] of [
    ['equipe', 'a equipe'],
    ['escola', 'a escola'],
    ['clinica', 'a clínica'],
    ['parceira', 'o projeto'],
  ] as const) {
    appealExtra = { removedBy }
    container = await mount(<ModerationClient currentRole="admin" />)
    expect(container.querySelector('[data-testid="recurso-quem-tirou"]')?.textContent).toBe(
      `Quem tirou do ar: ${label}`,
    )
    for (const cleanup of close.splice(0)) await cleanup()
  }

  // Valor fora do vocabulário: melhor não dizer do que dizer errado.
  appealExtra = { removedBy: 'diretoria' }
  container = await mount(<ModerationClient currentRole="admin" />)
  expect(container.querySelector('[data-testid="recurso-quem-tirou"]') === null).toBe(true)
})

test('hold protegido não vira ausência nem derruba aprovação e recursos', async () => {
  reportsHeld = true
  search = new URLSearchParams('aba=denuncias')
  const held = await mount(<ModerationClient currentRole="admin" />)
  expect(held.textContent).toContain('Histórico reservado ao canal protegido de segurança')
  expect(held.textContent).toContain('Para aprovar (0)')
  expect(held.textContent).toContain('Pedidos de revisão (1)')
  expect(held.textContent).not.toContain('Nenhuma denúncia aberta.')
  expect(held.textContent).not.toContain('Denúncias (0)')
  expect(buttonsNamed(held, 'Resolver sem esconder')).toHaveLength(0)
  for (const cleanup of close.splice(0)) await cleanup()
  search = new URLSearchParams('aba=recursos')
  const appeals = await mount(<ModerationClient currentRole="admin" />)
  expect(appeals.textContent).toContain('Era só uma dúvida sobre o laço.')
  expect(buttonsNamed(appeals, 'Voltar ao ar')).toHaveLength(1)
})
