import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import {
  portalNotificationOutbox,
  tickets,
} from '../../src/infrastructure/persistence/drizzle/schema'
import {
  adultHeaders,
  helpdeskTestDatabaseUrl,
  openProtectedChannelsApp,
  staffHeaders,
} from '../support/protected-channels-app'

/** Contrato de aceite do plano da fase 1 (P1-14). */
export type ProbeP114 = {
  openProtectedTicketBeforeProfile(): Promise<{
    created: boolean
    childProfileRequired: boolean
    sentToAccused: boolean
  }>
}

export async function assertP114(sut: ProbeP114) {
  const r = await sut.openProtectedTicketBeforeProfile()
  expect(r.created).toBe(true)
  expect(r.childProfileRequired).toBe(false)
  expect(r.sentToAccused).toBe(false)
}

/**
 * Conector real: a família ainda sem perfil infantil abre uma denúncia contra o outro responsável
 * pelo portal do Atendimento (HTTP real, PostgreSQL real). A equipe responde; o aviso sai pela
 * outbox real e o worker real o entrega ao dublê do messaging. O acusado não vê o caso no portal
 * dele, não recebe aviso e não está em nenhum destinatário gravado.
 */
describe.skipIf(!helpdeskTestDatabaseUrl)('P1-14 · probe: canal protegido antes do perfil', () => {
  let app: Awaited<ReturnType<typeof openProtectedChannelsApp>>
  beforeAll(async () => {
    app = await openProtectedChannelsApp()
  }, 120_000)
  afterAll(async () => {
    await app?.close()
  })

  test('assertP114', async () => {
    const reporter = { id: randomUUID(), email: 'responsavel-a@example.com', name: 'Ana' }
    const accused = { id: randomUUID(), email: 'responsavel-b@example.com', name: 'Beto' }
    const admin = { id: randomUUID(), role: 'admin' as const }
    await assertP114({
      async openProtectedTicketBeforeProfile() {
        // Sessão adulta própria: nenhum perfil, nenhum contexto de criança na requisição.
        const headers = adultHeaders(reporter)
        const opened = await app.call('POST', '/helpdesk/portal/tickets', headers, {
          idempotencyKey: randomUUID(),
          subject: 'Preciso relatar uma situação em casa',
          body: 'O outro responsável tem agido de forma que me preocupa.',
          purpose: 'safety',
        })
        const id = (opened.body as { ticket?: { id?: string } } | null)?.ticket?.id
        const [stored] = id ? await app.db.select().from(tickets).where(eq(tickets.id, id)) : []
        const created = opened.status === 201 && stored?.protection === 'protected'
        const childProfileRequired =
          'x-auth-account-id' in headers ||
          stored?.subjectKind !== 'account' ||
          stored?.requesterProfileId !== null

        // A equipe protegida responde; o aviso vai pela outbox real.
        const replied = await app.call(
          'POST',
          `/helpdesk/tickets/${id}/reply`,
          staffHeaders(admin),
          {
            body: 'Recebemos e vamos cuidar com a equipe protegida.',
            version: stored?.version ?? 0,
          },
        )
        expect(replied.status).toBe(200)
        await app.worker.tick()
        const outbox = await app.db
          .select()
          .from(portalNotificationOutbox)
          .where(eq(portalNotificationOutbox.ticketId, String(id)))
        const accusedPortal = await app.call(
          'GET',
          '/helpdesk/portal/tickets',
          adultHeaders(accused),
        )
        const accusedDetail = await app.call(
          'GET',
          `/helpdesk/portal/tickets/${id}`,
          adultHeaders(accused),
        )
        const sentToAccused =
          app.messaging.sent.some((item) => item.recipient.email === accused.email) ||
          outbox.some((item) => item.payload.recipient.email === accused.email) ||
          JSON.stringify(accusedPortal.body).includes(String(id)) ||
          accusedDetail.status !== 404
        return { created, childProfileRequired, sentToAccused }
      },
    })
  })
})
