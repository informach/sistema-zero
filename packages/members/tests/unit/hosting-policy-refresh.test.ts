import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type ExecutionDecision,
  HOSTING_POLICY_VERSION,
  type PublicationBinding,
} from '@sistemazero/core/multiplayer'
import { HostingPolicyService } from '../../src/application/studio/hosting-policy.service'
import { PublicationOwnershipUnresolvedError } from '../../src/domain/studio/publication-binding.errors'

// Controlled ports verify sequencing only. SQL, Auth and payment authority have separate integration tests.
const binding: PublicationBinding = {
  publicationId: randomUUID(),
  revision: 'a'.repeat(64),
  accountId: randomUUID(),
  profileId: randomUUID(),
  audience: 'kids',
  ownershipVersion: 1,
  space: { kind: 'public', id: null },
}
const now = new Date('2026-11-30T20:00:00.000Z')
function decision(mode: 'individual' | 'multiplayer', allowed = false): ExecutionDecision {
  return {
    allowed,
    mode,
    reason: allowed ? null : 'HOSTING_UNAVAILABLE',
    effectiveEnd: null,
    singlePlayerEnd: null,
    policyVersion: HOSTING_POLICY_VERSION,
    rightsEpoch: 1,
    recheckAt: new Date(now.getTime() + 15000).toISOString(),
    binding,
  }
}
function fixture(
  options: {
    failRefresh?: boolean
    independent?: boolean
    missingOwnership?: boolean
    cancelRefresh?: AbortController
  } = {},
) {
  const order: string[] = []
  const service = new HostingPolicyService({
    bindings: {
      async resolvePublicationBinding() {
        order.push('ownership')
        if (options.missingOwnership)
          throw new PublicationOwnershipUnresolvedError('revision-unverified')
        return binding
      },
    },
    revisions: {
      async readExecution() {
        order.push('revision')
        return { version: 1, mode: 'individual', manifest: null }
      },
    },
    financialRefresh: {
      async execute(actual) {
        expect(actual).toEqual(binding)
        order.push('refresh')
        options.cancelRefresh?.abort()
        if (options.failRefresh) throw new Error('Controlled unavailable source')
      },
    },
    policies: {
      async resolve() {
        order.push('policy')
        return {
          individual: decision('individual', options.independent),
          multiplayer: decision('multiplayer'),
        }
      },
    },
    clock: () => now,
  })
  return { service, order }
}

test('execution checks ownership and revision before refreshing and resolves policy afterward', async () => {
  const f = fixture()
  expect((await f.service.authorizeExecution({ ...binding, mode: 'individual' })).allowed).toBe(
    false,
  )
  expect(f.order).toEqual(['ownership', 'revision', 'refresh', 'policy'])
})

test('a failed refresh leaves the actual policy authority to decide an independent source', async () => {
  const f = fixture({ failRefresh: true, independent: true })
  expect((await f.service.authorizeExecution({ ...binding, mode: 'individual' })).allowed).toBe(
    true,
  )
  expect(f.order).toEqual(['ownership', 'revision', 'refresh', 'policy'])
})

test('a mode mismatch starts no financial refresh', async () => {
  const f = fixture()
  expect((await f.service.authorizeExecution({ ...binding, mode: 'multiplayer' })).reason).toBe(
    'PROTOCOL_MISMATCH',
  )
  expect(f.order).toEqual(['ownership', 'revision', 'policy'])
})

test('unresolved ownership starts no financial work or policy projection', async () => {
  const f = fixture({ missingOwnership: true })
  let failure: unknown
  try {
    await f.service.authorizeExecution({ ...binding, mode: 'individual' })
  } catch (error) {
    failure = error
  }
  expect(failure).toBeInstanceOf(PublicationOwnershipUnresolvedError)
  expect(f.order).toEqual(['ownership'])
})

test('a canceled authorization cannot project policy after a late refresh', async () => {
  const controller = new AbortController()
  const f = fixture({ cancelRefresh: controller, independent: true })
  let failure: unknown
  try {
    await f.service.authorizeExecution(
      { ...binding, mode: 'individual' },
      { signal: controller.signal },
    )
  } catch (error) {
    failure = error
  }
  expect(failure).toBeInstanceOf(DOMException)
  expect(f.order).toEqual(['ownership', 'revision', 'refresh'])
})
