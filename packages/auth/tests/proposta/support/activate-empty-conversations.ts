import { expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { REGULAR_SESSION_HEADER, SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { z } from 'zod'
import type { P102Stack } from './p102-stack'

/** Real administrative HTTP workflow, exclusively for a verified empty disposable cohort. */
export async function activateEmptyConversations(
  stack: P102Stack,
  operator: Awaited<ReturnType<P102Stack['superadmin']>>,
) {
  const headers = {
    'x-auth-user-id': operator.userId,
    'x-auth-user-role': 'superadmin',
    'x-auth-user-status': 'active',
    [REGULAR_SESSION_HEADER]: operator.sessionId,
    [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 3_600_000).toISOString(),
  }
  const captured = await stack.membersRequest('/members/admin/conversation-history/plans', {
    method: 'POST',
    headers,
    body: {
      id: randomUUID(),
      after: null,
      limit: 1,
      reason: 'QA: capturar a coorte vazia do banco descartável antes da remoção real.',
    },
  })
  const capturedBody: unknown = await captured.json()
  expect({ status: captured.status, body: capturedBody }).toMatchObject({ status: 200 })
  const { plan } = z
    .object({
      plan: z.object({
        id: z.uuid(),
        sourceHash: z.string().regex(/^[a-f0-9]{64}$/),
        upperBound: z.uuid().nullable(),
        candidates: z.array(z.unknown()),
      }),
    })
    .parse(capturedBody)
  expect(plan.candidates).toHaveLength(0)
  expect(plan.upperBound).toBeNull()
  const frozen = await stack.membersRequest('/members/admin/conversation-history/source/freeze', {
    method: 'POST',
    headers,
    body: {
      id: randomUUID(),
      action: 'freeze',
      expectedVersion: 0,
      reason: 'QA: pausar a fonte vazia conferida antes da ativação canônica.',
    },
  })
  expect({ status: frozen.status, body: await frozen.json() }).toMatchObject({
    status: 200,
    body: { source: { mode: 'frozen', version: 1 } },
  })
  const activated = await stack.membersRequest(
    '/members/admin/conversation-history/source/activate',
    {
      method: 'POST',
      headers,
      body: {
        id: randomUUID(),
        action: 'activate',
        expectedVersion: 1,
        plans: [{ planId: plan.id, expectedPlanHash: plan.sourceHash }],
        reason: 'QA: ativar a fonte vazia capturada pelo fluxo administrativo real.',
      },
    },
  )
  expect({ status: activated.status, body: await activated.json() }).toMatchObject({
    status: 200,
    body: { source: { mode: 'canonical', version: 2 } },
  })
}
