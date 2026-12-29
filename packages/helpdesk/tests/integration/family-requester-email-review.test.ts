import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { makeTicket } from '../helpers'
import {
  helpdeskTestDatabaseUrl,
  openProtectedChannelsApp,
  staffHeaders,
} from '../support/protected-channels-app'

describe.skipIf(!helpdeskTestDatabaseUrl)(
  'ficha da família: solicitante exato antes da página',
  () => {
    let app: Awaited<ReturnType<typeof openProtectedChannelsApp>>
    const now = new Date('2027-03-01T12:00:00.000Z')
    const email = `ana-${randomUUID()}@example.test`
    const ownId = randomUUID()
    const viewer = staffHeaders({ id: randomUUID(), role: 'staff' })

    beforeAll(async () => {
      app = await openProtectedChannelsApp({ clock: () => now })
      await app.tickets.create(makeTicket({ id: ownId, requesterEmail: email.toUpperCase() }))
      for (let i = 0; i < 55; i += 1)
        await app.tickets.create(makeTicket({ requesterEmail: `prefixo${i}-${email}` }))
      for (let i = 0; i < 15; i += 1)
        await app.tickets.create(
          makeTicket({
            purpose: 'privacy',
            protection: 'protected',
            priority: 'alta',
            requesterEmail: email,
            aiStatus: 'skipped',
          }),
        )
    }, 120_000)

    afterAll(async () => {
      await app?.close()
    })

    test('a rota real aplica igualdade ao total e à página, preservando a ACL', async () => {
      const result = await app.call(
        'GET',
        `/helpdesk/tickets?requesterEmail=${encodeURIComponent(email)}&limit=10`,
        viewer,
      )
      expect(result.status).toBe(200)
      expect(result.body).toMatchObject({ total: 1, hasMore: false, nextCursor: null })
      expect((result.body as { items: { id: string }[] }).items.map((item) => item.id)).toEqual([
        ownId,
      ])
    })

    test('a ficha do admin pede somente chamados comuns antes de paginar', async () => {
      const headers = staffHeaders({ id: randomUUID(), role: 'admin' })
      const broad = await app.call(
        'GET',
        `/helpdesk/tickets?requesterEmail=${encodeURIComponent(email)}&limit=10`,
        headers,
      )
      expect(broad.status).toBe(200)
      expect(
        (broad.body as { items: { protection: string }[] }).items.filter(
          (item) => item.protection === 'standard',
        ),
      ).toHaveLength(0)
      const result = await app.call(
        'GET',
        `/helpdesk/tickets?requesterEmail=${encodeURIComponent(email)}&protection=standard&limit=10`,
        headers,
      )
      expect(result.status).toBe(200)
      expect(result.body).toMatchObject({ total: 1, hasMore: false })
      expect((result.body as { items: { id: string }[] }).items.map((item) => item.id)).toEqual([
        ownId,
      ])
    })
  },
)
