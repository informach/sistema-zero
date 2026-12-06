import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  COMMUNITY_AGREEMENT,
  CommunityAgreementCommandSchema,
} from '@sistemazero/core/community-agreements'
import { NextResponse } from 'next/server'
import { createCommunityAgreementsRoutes } from '../src/routes/community-agreements'

test('BFF exige comando fechado e modo de escrita; devolve estado privado validado', async () => {
  const calls: unknown[] = [],
    state = { document: COMMUNITY_AGREEMENT, receipt: null },
    hub = {
      communityAgreementState: async () => ({ status: 200, body: state }),
      acceptCommunityAgreement: async (command: unknown) => {
        calls.push(command)
        return {
          status: 200,
          body: {
            ...state,
            receipt: {
              ...CommunityAgreementCommandSchema.parse(command),
              acceptedAt: new Date().toISOString(),
            },
          },
        }
      },
    }
  const routes = createCommunityAgreementsRoutes({ hub, requireWritableSession: async () => null })
  const get = await routes.GET()
  expect(get.headers.get('cache-control')).toBe('private, no-store')
  expect(await get.json()).toEqual(state)
  const command = {
      operationId: randomUUID(),
      version: COMMUNITY_AGREEMENT.version,
      documentHash: COMMUNITY_AGREEMENT.documentHash,
    },
    req = (body: unknown) =>
      new Request('http://local', { method: 'POST', body: JSON.stringify(body) })
  expect(
    (await routes.POST(req({ ...command, subject: { accountId: randomUUID() } }))).status,
  ).toBe(400)
  expect(calls).toHaveLength(0)
  expect((await routes.POST(req(command))).status).toBe(200)
  expect(calls).toEqual([command])
  const readonly = createCommunityAgreementsRoutes({
    hub,
    requireWritableSession: async () =>
      NextResponse.json({ error: { code: 'IMPERSONATION_READONLY' } }, { status: 403 }),
  })
  expect((await readonly.POST(req(command))).status).toBe(403)
  expect(calls).toHaveLength(1)
})
test('contrato antigo/inválido/fonte indisponível não é convertido em aceite', async () => {
  const make = (status: number, body: unknown) =>
    createCommunityAgreementsRoutes({
      hub: {
        communityAgreementState: async () => ({ status, body }),
        acceptCommunityAgreement: async () => ({ status, body }),
      },
      requireWritableSession: async () => null,
    })
  expect((await make(200, { accepted: true }).GET()).status).toBe(502)
  expect((await make(503, { error: { code: 'UNAVAILABLE' } }).GET()).status).toBe(503)
  const command = {
    operationId: randomUUID(),
    version: COMMUNITY_AGREEMENT.version,
    documentHash: COMMUNITY_AGREEMENT.documentHash,
  }
  const mismatch = make(200, {
    document: COMMUNITY_AGREEMENT,
    receipt: { ...command, operationId: randomUUID(), acceptedAt: new Date().toISOString() },
  })
  expect(
    (
      await mismatch.POST(
        new Request('http://local', { method: 'POST', body: JSON.stringify(command) }),
      )
    ).status,
  ).toBe(502)
})
