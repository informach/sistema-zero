import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { authorizeGuardianAction } from '../../src/application/guardians/authorize-guardian-action'
import { captureGuardianActionWindow } from '../../src/domain/guardians/guardian-action-authorization'
import { ParentAuthorityUnavailableError } from '../../src/domain/parent-controls/errors'

function fixture(wait = 0) {
  const at = Date.parse('2026-12-04T12:00:00Z')
  const clock = () => new Date(at)
  const request = {
    actor: { userId: randomUUID(), sessionId: randomUUID() },
    profileId: randomUUID(),
    permission: 'read_progress' as const,
  }
  const authorize = () =>
    authorizeGuardianAction(
      {
        async authorize(input) {
          if (wait) await Bun.sleep(wait)
          return {
            ...input,
            allowed: true,
            authorizationVersion: 3,
            validUntil: new Date(at + 60).toISOString(),
          }
        },
      },
      clock,
      request,
    )
  return { authorize, clock }
}

test('Auth RPC time consumes the original guardian action lease with a frozen civil clock', async () => {
  const f = fixture(80)
  await expect(f.authorize()).rejects.toBeInstanceOf(ParentAuthorityUnavailableError)
})

test('capturing a read after authorization does not restart the original physical lease', async () => {
  const f = fixture()
  const proof = await f.authorize()
  await Bun.sleep(80)
  expect(() => captureGuardianActionWindow(proof, 'read_progress')).toThrow(
    ParentAuthorityUnavailableError,
  )
})

test('JSON metadata cannot recreate the physical guardian purpose', async () => {
  const proof = await fixture().authorize()
  const copied: unknown = JSON.parse(JSON.stringify(proof))
  expect(() => captureGuardianActionWindow(copied, 'read_progress')).toThrow(
    ParentAuthorityUnavailableError,
  )
})
