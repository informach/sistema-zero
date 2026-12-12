import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { CurrentActivityGuardian } from '../../src/domain/activity-attempts/activity-guardian-context'

function fixture() {
  let at = Date.parse('2026-12-04T12:00:00.000Z')
  const actor = { userId: randomUUID(), sessionId: randomUUID() }
  const child = randomUUID()
  const current = new CurrentActivityGuardian(
    actor,
    new Date(at + 1500).toISOString(),
    () => new Date(at),
  )
  const proof = () => ({
    actor,
    profileId: child,
    permission: 'organize_activities' as const,
    authorizationVersion: 3,
    validUntil: new Date(at + 1000).toISOString(),
  })
  return {
    current,
    actor,
    child,
    proof,
    advance: (ms: number) => {
      at += ms
    },
    now: () => at,
  }
}

describe('guardian activity purpose', () => {
  test('a frozen civil clock cannot extend the original physical session budget', async () => {
    const at = Date.parse('2026-12-04T12:00:00Z')
    const current = new CurrentActivityGuardian(
      { userId: randomUUID(), sessionId: randomUUID() },
      new Date(at + 60).toISOString(),
      () => new Date(at),
    )
    await Bun.sleep(80)
    expect(() => current.assertCurrent()).toThrow()
  })

  test('later child proof never renews the first original authorization window', () => {
    const f = fixture()
    f.current.admit(f.proof())
    const deadline = f.current.validUntil
    f.advance(200)
    f.current.admit({ ...f.proof(), profileId: randomUUID() })
    expect(f.current.validUntil).toBe(deadline)
    f.advance(800)
    expect(() => f.current.assertProfiles([f.child])).toThrow()
  })

  test('same account with another SID cannot contribute an authorization', () => {
    const f = fixture()
    expect(() =>
      f.current.admit({ ...f.proof(), actor: { ...f.actor, sessionId: randomUUID() } }),
    ).toThrow()
    expect(() => f.current.assertCurrent()).toThrow()
  })

  test('read_progress cannot be used to organize a pair', () => {
    const f = fixture()
    expect(() => f.current.admit({ ...f.proof(), permission: 'read_progress' })).toThrow()
  })

  test('explicit progress purpose admits only that purpose and preserves the original JWT', () => {
    const f = fixture()
    const current = new CurrentActivityGuardian(
      f.actor,
      new Date(f.now() + 700).toISOString(),
      () => new Date(f.now()),
      'read_progress',
    )
    current.admit({ ...f.proof(), permission: 'read_progress' })
    current.assertProfiles([f.child])
    f.advance(700)
    expect(() => current.assertCurrent()).toThrow()
    const other = fixture()
    const read = new CurrentActivityGuardian(
      other.actor,
      new Date(other.now() + 1500).toISOString(),
      () => new Date(other.now()),
      'read_progress',
    )
    expect(() => read.admit(other.proof())).toThrow()
  })

  test('proof for one child never authorizes a second UUID', () => {
    const f = fixture()
    f.current.admit(f.proof())
    expect(() => f.current.assertProfiles([f.child, randomUUID()])).toThrow()
  })

  test('clock rollback is sticky and cannot recover after the time moves forward', () => {
    const f = fixture()
    f.current.admit(f.proof())
    f.advance(20)
    f.current.assertCurrent()
    f.advance(-10)
    expect(() => f.current.assertCurrent()).toThrow()
    f.advance(100)
    expect(() => f.current.assertCurrent()).toThrow()
  })
})
