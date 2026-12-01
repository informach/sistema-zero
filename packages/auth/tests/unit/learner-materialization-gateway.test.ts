import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type {
  FamilyLearnerMaterializationCommand,
  FamilyLearnerMaterializationReceipt,
} from '@sistemazero/core/profile-admission'
import { createMembersLearnerMaterializationGateway } from '../../src/infrastructure/gateways/members-learner-materialization.gateway'

const command: FamilyLearnerMaterializationCommand = {
  operationId: randomUUID(),
  creatorAccountSnapshotId: randomUUID(),
  learner: {
    profileId: randomUUID(),
    admission: 'pending',
    custody: { kind: 'family_account', familyId: randomUUID() },
  },
}
const receipt: FamilyLearnerMaterializationReceipt = {
  operationId: command.operationId,
  creatorAccountSnapshotId: command.creatorAccountSnapshotId,
  profileId: command.learner.profileId,
  familyId:
    command.learner.custody.kind === 'family_account' ? command.learner.custody.familyId : '',
  policyVersion: 3,
  status: 'materialized',
}
function gateway(body: unknown = receipt, status = 200, token: string | undefined = 'dedicated') {
  const requests: { url: string; body: unknown; headers: Headers }[] = []
  const fetchImpl = Object.assign(
    async (input: string | URL | Request, init?: RequestInit) => {
      requests.push({
        url: String(input),
        body: JSON.parse(String(init?.body)),
        headers: new Headers(init?.headers),
      })
      return Response.json(body, { status })
    },
    { preconnect() {} },
  )
  return {
    requests,
    port: createMembersLearnerMaterializationGateway({
      baseUrl: 'http://members.test/ignored',
      admissionToken: token,
      fetchImpl,
    }),
  }
}
test('canonical materialization uses only its private credential and stable complete command', async () => {
  const h = gateway()
  expect(await h.port.materialize(command)).toEqual({ state: 'materialized', receipt })
  expect(await h.port.materialize(command)).toEqual({ state: 'materialized', receipt })
  expect(h.requests).toHaveLength(2)
  expect(h.requests[0]?.body).toEqual(command)
  expect(h.requests[0]?.url).toBe(
    'http://members.test/members/internal/kids-journey/materializations',
  )
  expect(Array.from(h.requests[0]?.headers.keys() ?? []).sort()).toEqual([
    'content-type',
    'x-internal-token',
  ])
  expect(h.requests[0]?.headers.get('x-internal-token')).toBe('dedicated')
})
test('missing materialization credential performs no request', async () => {
  const h = gateway(receipt, 200, '')
  expect(await h.port.materialize(command)).toEqual({ state: 'unavailable' })
  expect(h.requests).toHaveLength(0)
})
test.each([
  'operationId',
  'creatorAccountSnapshotId',
  'profileId',
  'familyId',
] as const)('materialization rejects receipt for another %s', async (field) => {
  expect(await gateway({ ...receipt, [field]: randomUUID() }).port.materialize(command)).toEqual({
    state: 'unavailable',
  })
})
test.each([
  [202, { status: 'not_ready' }, 'not_ready'],
  [202, { status: 'other' }, 'unavailable'],
  [409, { error: { code: 'LEARNER_PROFILE_CONFLICT' } }, 'conflict'],
  [409, { error: { code: 'PROFILE_CAPACITY_FULL' } }, 'unavailable'],
  [201, receipt, 'unavailable'],
  [403, receipt, 'unavailable'],
  [200, { ...receipt, unexpected: true }, 'unavailable'],
] as const)('materialization interprets %s only through its exact contract', async (status, body, state) => {
  expect(await gateway(body, status).port.materialize(command)).toEqual({ state })
})
test('lost materialization response remains retryable without losing the command', async () => {
  let calls = 0
  const fetchImpl = Object.assign(
    async () => {
      calls++
      if (calls === 1) throw new Error('lost response')
      return Response.json(receipt)
    },
    { preconnect() {} },
  )
  const port = createMembersLearnerMaterializationGateway({
    baseUrl: 'http://members.test',
    admissionToken: 'dedicated',
    fetchImpl,
  })
  expect(await port.materialize(command)).toEqual({ state: 'unavailable' })
  expect(await port.materialize(command)).toEqual({ state: 'materialized', receipt })
})
