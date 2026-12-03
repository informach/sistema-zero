import { expect, test } from 'bun:test'

import { randomUUID } from 'node:crypto'

import {
  LearnerMaterializationV2CommandSchema,
  type LearnerMaterializationV2Receipt,
  type LearnerMaterializationV2Source,
  learnerMaterializationV2RequestHash,
  learnerMaterializationV2SourceHash,
} from '@sistemazero/core/profile-admission/materialization-v2'

import { createMembersLearnerMaterializationGateway } from '../../src/infrastructure/gateways/members-learner-materialization.gateway'

// Fonte aceita sintética de protocolo; a prova SQL usa o produtor Auth real.

const source: LearnerMaterializationV2Source = {
  purpose: 'family_learner_materialization_v2',
  operationId: randomUUID(),

  admissionAttemptId: randomUUID(),
  creatorAccountSnapshotId: randomUUID(),

  authProfileCreatedAtUTC6: '2026-12-03T11:00:00.123456Z',

  creation: {
    requestId: randomUUID(),
    requestHash: 'a'.repeat(64),
    authorityRef: randomUUID(),

    createdAtUTC6: '2026-12-03T11:00:00.123456Z',
  },

  learner: {
    profileId: randomUUID(),
    admission: 'pending',

    custody: { kind: 'family_account', familyId: randomUUID() },
  },
}

const command = LearnerMaterializationV2CommandSchema.parse({
  ...source,
  sourceHash: learnerMaterializationV2SourceHash(source),
})

const receipt: LearnerMaterializationV2Receipt = {
  purpose: command.purpose,
  operationId: command.operationId,

  admissionAttemptId: command.admissionAttemptId,
  creatorAccountSnapshotId: command.creatorAccountSnapshotId,

  authProfileCreatedAtUTC6: command.authProfileCreatedAtUTC6,
  sourceHash: command.sourceHash,

  requestHash: learnerMaterializationV2RequestHash(command),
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
    'http://members.test/members/internal/kids-journey/materializations/v2',
  )

  expect(Array.from(h.requests[0]?.headers.keys() ?? []).sort()).toEqual([
    'content-type',

    'x-consumer-id',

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

  'admissionAttemptId',
] as const)('materialization rejects receipt for another %s', async (field) => {
  expect(await gateway({ ...receipt, [field]: randomUUID() }).port.materialize(command)).toEqual({
    state: 'unavailable',
  })
})

test('redirecionamento TCP não recebe token dedicado nem comando durável', async () => {
  let forwarded = 0,
    credentialForwarded = false
  const token = 'only-test-materialization-token',
    destination = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      fetch(request) {
        forwarded++
        credentialForwarded = request.headers.get('x-internal-token') === token
        return Response.json(receipt)
      },
    }),
    origin = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      fetch() {
        return new Response(null, { status: 307, headers: { location: destination.url.href } })
      },
    })
  try {
    const port = createMembersLearnerMaterializationGateway({
        baseUrl: origin.url.href,
        admissionToken: token,
      }),
      result = await port.materialize(command)
    expect({ state: result.state, forwarded, credentialForwarded }).toEqual({
      state: 'unavailable',
      forwarded: 0,
      credentialForwarded: false,
    })
  } finally {
    await origin.stop(true)
    await destination.stop(true)
  }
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

test.each([
  'sourceHash',
  'requestHash',
  'authProfileCreatedAtUTC6',
] as const)('recibo V2 não pode trocar %s', async (field) => {
  const changed =
    field === 'authProfileCreatedAtUTC6' ? '2026-12-03T11:00:00.123457Z' : 'b'.repeat(64)

  expect(await gateway({ ...receipt, [field]: changed }).port.materialize(command)).toEqual({
    state: 'unavailable',
  })
})
