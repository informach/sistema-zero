import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  LEARNER_REMOVAL_GRACE_MS,
  type LearnerRemovalPurpose,
  learnerRemovalPeerReceiptHash,
  learnerRemovalPurposeHash,
} from '@sistemazero/core/account-removal/learner'
import { eq } from 'drizzle-orm'
import { LearnerRemovalPeerService } from '../../src/application/account-removal/learner-removal-peer.service'
import { LearnerRemovalNotConfirmedError } from '../../src/domain/learner-removal-errors'
import { createLearnerRemovalPurposeHttpGateway } from '../../src/infrastructure/gateways/learner-removal-purpose-http.gateway'
import { DrizzleLearnerRemovalPeerRepository } from '../../src/infrastructure/persistence/drizzle/learner-removal-peer.repository'
import { ticketMessages, tickets } from '../../src/infrastructure/persistence/drizzle/schema'
import {
  helpdeskTestDatabaseUrl,
  learnerHeaders,
  openProtectedChannelsApp,
} from '../support/protected-channels-app'

type App = Awaited<ReturnType<typeof openProtectedChannelsApp>>
const requestedAt = Date.parse('2026-12-01T12:00:00.000Z')
const at = requestedAt + LEARNER_REMOVAL_GRACE_MS + 60_000

/**
 * Exclusão definitiva do perfil da criança, par helpdesk (lote 7), no PostgreSQL real. O relato
 * de segurança fica guardado (denúncia, P1-14); outro chamado da criança some com as mensagens.
 */
describe.skipIf(!helpdeskTestDatabaseUrl)('par helpdesk da exclusão da criança', () => {
  let app: App
  beforeAll(async () => {
    app = await openProtectedChannelsApp()
  }, 120_000)
  afterAll(async () => {
    await app?.close()
  })

  const requestedBy = randomUUID()
  function record(operationId: string, profileId: string) {
    return {
      operationId,
      target: { kind: 'learner_profile' as const, profileId },
      requestedBy,
      requestedAt: new Date(requestedAt).toISOString(),
      eraseAfter: new Date(requestedAt + LEARNER_REMOVAL_GRACE_MS).toISOString(),
    }
  }
  function peer(confirmed = true) {
    const clock = () => new Date(at + 10)
    return new LearnerRemovalPeerService(
      createLearnerRemovalPurposeHttpGateway({
        baseUrl: 'http://auth.test',
        internalToken: 'token-de-teste-interno',
        fetchImpl: async (_url, init) => {
          const body = JSON.parse(String(init?.body)) as {
            operationId: string
            target: { kind: 'learner_profile'; profileId: string }
          }
          const value = record(body.operationId, body.target.profileId)
          const purpose: LearnerRemovalPurpose = {
            source: 'auth-learner-removal-purpose-v1',
            request: {
              purpose: 'learner_removal_purpose_v1',
              operationId: body.operationId,
              target: body.target,
            },
            confirmation: confirmed
              ? { record: value, purposeHash: learnerRemovalPurposeHash(value) }
              : null,
            checkedAt: new Date(at).toISOString(),
            validUntil: new Date(at + 2000).toISOString(),
          }
          return Response.json(purpose)
        },
      }),
      new DrizzleLearnerRemovalPeerRepository(app.db, clock),
      clock,
    )
  }
  function command(profileId: string) {
    const operationId = randomUUID()
    return {
      purpose: 'learner_removal_peer_v1' as const,
      namespace: 'helpdesk' as const,
      operationId,
      target: { kind: 'learner_profile' as const, profileId },
      expectedPurposeHash: learnerRemovalPurposeHash(record(operationId, profileId)),
    }
  }

  async function report(child: { profileId: string; accountId: string }, text: string) {
    const response = await app.call(
      'POST',
      '/helpdesk/learner/protected-reports',
      learnerHeaders(child),
      { idempotencyKey: randomUUID(), body: text, about: 'other' },
    )
    expect(response.status).toBe(201)
  }

  test('o relato de segurança fica; outro chamado da criança some com as mensagens; repetir devolve o mesmo recibo', async () => {
    const child = { profileId: randomUUID(), accountId: randomUUID() }
    const sibling = { profileId: randomUUID(), accountId: child.accountId }
    await report(child, 'Alguém me incomodou')
    await report(child, 'Quero apagar meus dados')
    await report(sibling, 'Relato do irmão')
    const mine = await app.db
      .select({ id: tickets.id })
      .from(tickets)
      .where(eq(tickets.requesterProfileId, child.profileId))
    expect(mine).toHaveLength(2)
    // Um chamado da criança que não é denúncia (privacidade): o caminho do que some.
    const privacy = mine[1]?.id as string
    await app.db.update(tickets).set({ purpose: 'privacy' }).where(eq(tickets.id, privacy))

    const request = command(child.profileId)
    const receipt = await peer().purge(request)
    expect(receipt).toMatchObject({
      namespace: 'helpdesk',
      policy: 'helpdesk-learner-v1',
      deleted: { tickets: 1 },
      held: { safety_reports: 1 },
      retained: {},
    })
    expect(receipt.receiptHash).toBe(learnerRemovalPeerReceiptHash(receipt))
    const left = await app.db
      .select({ id: tickets.id, purpose: tickets.purpose })
      .from(tickets)
      .where(eq(tickets.requesterProfileId, child.profileId))
    expect(left).toEqual([{ id: mine[0]?.id as string, purpose: 'safety' }])
    expect(
      (await app.db.select().from(ticketMessages).where(eq(ticketMessages.ticketId, privacy)))
        .length,
    ).toBe(0)
    expect(
      (await app.db.select().from(tickets).where(eq(tickets.requesterProfileId, sibling.profileId)))
        .length,
    ).toBe(1)
    expect(await peer().purge(request)).toEqual(receipt)
  })

  test('sem confirmação no Auth nada é apagado', async () => {
    const child = { profileId: randomUUID(), accountId: randomUUID() }
    await report(child, 'Outro relato')
    const error = await peer(false)
      .purge(command(child.profileId))
      .catch((cause: unknown) => cause)
    expect(error instanceof LearnerRemovalNotConfirmedError).toBe(true)
  })
})
