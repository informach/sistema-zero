import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { ConversationBroadcastDetail } from '@sistemazero/core/conversations'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { BroadcastPanel } = await import('../src/app/admin/professor/recados/broadcast-panel')

for (const complete of [true, false])
  test(
    complete
      ? 'professor revisa um aviso coletivo e confirma o público antes de acompanhar o envio'
      : 'prévia parcial não libera a confirmação nem envia um subconjunto',
    async () => {
      const container = document.createElement('div')
      document.body.append(container)
      const root = createRoot(container)
      const originalFetch = globalThis.fetch
      const calls: { path: string; method: string; body: Record<string, unknown> | null }[] = []
      const broadcast: ConversationBroadcastDetail = {
        id: '11111111-1111-4111-8111-111111111111',
        authorId: '99999999-9999-4999-8999-999999999999',
        authorName: 'Equipe',
        audience: { kind: 'kids' },
        state: 'draft',
        createdAt: '2026-12-02T12:00:00.000000Z',
        confirmedAt: null,
        cancelledAt: null,
        isAuthor: true,
        title: 'Oficina amanhã',
        body: '**Prepare seu jogo!**',
        recipients: 2,
        pending: 2,
        delivered: 0,
        cancelled: 0,
        read: 0,
        manifestHash: 'a'.repeat(64),
        matchingRecipients: 2,
        nextCursor: null,
        preparation: { expectedRecipients: complete ? 2 : 3, complete },
        items: [
          {
            subject: { kind: 'learner_profile', profileId: '22222222-2222-4222-8222-222222222222' },
            displayName: 'Alice',
            conversationId: '44444444-4444-4444-8444-444444444444',
            status: 'pending',
            cancellationReason: null,
            read: false,
          },
          {
            subject: { kind: 'learner_profile', profileId: '33333333-3333-4333-8333-333333333333' },
            displayName: 'Bruno',
            conversationId: '55555555-5555-4555-8555-555555555555',
            status: 'pending',
            cancellationReason: null,
            read: false,
          },
        ],
      }
      globalThis.fetch = (async (input, init) => {
        const path = String(input)
        calls.push({
          path,
          method: init?.method ?? 'GET',
          body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
        })
        if (path.includes('/recipients?')) return Response.json({ items: [] })
        if (path.endsWith('/confirm'))
          return Response.json({
            ...broadcast,
            state: 'confirmed',
            confirmedAt: new Date().toISOString(),
          })
        if (init?.method === 'POST' || path.endsWith(broadcast.id)) return Response.json(broadcast)
        return Response.json({
          items: [{ ...broadcast, state: 'confirmed', confirmedAt: new Date().toISOString() }],
          nextCursor: null,
        })
      }) as typeof fetch
      localStorage.setItem(
        'sz:admin:reply-templates',
        JSON.stringify([{ id: 'template', title: 'Aviso de oficina', body: broadcast.body }]),
      )
      const button = (label: string) => {
        const found = [...container.querySelectorAll('button')].find(
          (node) => node.textContent?.trim() === label,
        )
        if (!found) throw new Error(`Botão ausente: ${label}`)
        return found
      }
      try {
        await act(async () => root.render(<BroadcastPanel courses={[]} />))
        await act(async () => button('Novo recado').click())
        const audience = container.querySelector('select')!
        expect([...audience.options].map((option) => option.text)).toEqual([
          'Uma criança',
          'Crianças de um curso',
          'Toda a Comunidade dos Criadores',
        ])
        await act(async () => {
          audience.value = 'kids'
          audience.dispatchEvent(new Event('change', { bubbles: true }))
        })
        await act(async () => {
          const title = container.querySelector<HTMLInputElement>('input[maxlength="160"]')!
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(
            title,
            broadcast.title,
          )
          title.dispatchEvent(new Event('input', { bubbles: true }))
        })
        await act(async () => button('Modelos').click())
        await act(async () => button('Aviso de oficina').click())
        expect(button('Conferir antes de enviar').disabled).toBe(false)
        await act(async () => button('Conferir antes de enviar').click())
        expect(container.textContent).toContain('Alice')
        expect(container.textContent).toContain('Bruno')
        expect(container.textContent).toContain('Prepare seu jogo!')
        const prepared = calls.find((call) => call.method === 'POST')!
        expect(prepared.body).toMatchObject({
          audience: { kind: 'kids' },
          title: broadcast.title,
          body: broadcast.body,
        })
        expect(calls.some((call) => call.path.endsWith('/confirm'))).toBe(false)
        if (!complete) {
          expect(button('Enviar para 2').disabled).toBe(true)
          await act(async () => button('Enviar para 2').click())
          expect(calls.filter((call) => call.path.endsWith('/confirm'))).toHaveLength(0)
          return
        }
        await act(async () => button('Enviar para 2').click())
        expect(calls.filter((call) => call.path.endsWith('/confirm'))).toHaveLength(1)
        expect(calls.find((call) => call.path.endsWith('/confirm'))?.body).toEqual({
          expectedManifestHash: broadcast.manifestHash,
          expectedRecipients: 2,
        })
        expect(container.querySelector('[aria-label="Recados enviados"]')).not.toBeNull()
        expect(container.textContent).toContain('0 de 2 receberam')
      } finally {
        await act(async () => root.unmount())
        globalThis.fetch = originalFetch
        localStorage.removeItem('sz:admin:reply-templates')
        container.remove()
      }
    },
  )
