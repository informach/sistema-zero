import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { AccountSessionLearningStorageContextSchema } from '@sistemazero/core/learning-identity'
import { CurrentActivityLearner } from '../../src/domain/activity-attempts/activity-operation-context'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'

/** Synthetic Auth frames, exercising the real capture and monotonic/session guards. */
function fixture() {
  let at = Date.parse('2026-12-04T12:00:00.000Z'),
    reads = 0
  const profileId = randomUUID(),
    creator = randomUUID(),
    authorizer = randomUUID(),
    sid = randomUUID()
  const family = randomUUID()
  const scope = () =>
    AccountSessionLearningStorageContextSchema.parse({
      kind: 'learner_profile',
      scope: {
        state: 'resolved',
        actor: { userId: authorizer, profileId, sessionId: sid },
        verifiedActor: {
          kind: 'learner',
          actorId: authorizer,
          sessionId: sid,
          familyId: family,
          effectiveProfileId: profileId,
          supportCaseId: null,
          authorizationVersion: 7,
        },
        identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: creator },
        authorizationVersion: 7,
        checkedAt: new Date(at).toISOString(),
        validUntil: new Date(at + 2000).toISOString(),
      },
    })
  const provider = {
    resolve: async () => {
      reads++
      return scope()
    },
  }
  return {
    provider,
    profileId,
    creator,
    authorizer,
    sid,
    family,
    scope,
    clock: () => new Date(at),
    advance: (ms: number) => {
      at += ms
    },
    reads: () => reads,
    capture: (expires = at + 60_000) =>
      CurrentActivityLearner.capture(
        provider,
        profileId,
        new Date(expires).toISOString(),
        () => new Date(at),
      ),
  }
}

describe('current activity operation authority', () => {
  test('lease factual curta não cresce com a diferença entre relógios durante o RPC', async () => {
    const f = fixture(),
      resolve = f.provider.resolve.bind(f.provider)
    f.provider.resolve = async () => {
      await new Promise((done) => setTimeout(done, 150))
      f.advance(1050)
      const context = await resolve()
      if (context.kind !== 'learner_profile') throw new Error('Expected learner fixture')
      return AccountSessionLearningStorageContextSchema.parse({
        ...context,
        scope: {
          ...context.scope,
          validUntil: new Date(f.clock().getTime() + 100).toISOString(),
        },
      })
    }
    await expect(f.capture()).rejects.toThrow(LearningIdentityUnavailableError)
  })
  test('a identidade observada durante a consulta preserva o início físico anterior ao RPC', async () => {
    const f = fixture(),
      started = f.clock().toISOString(),
      resolve = f.provider.resolve.bind(f.provider)
    f.provider.resolve = async () => {
      f.advance(10)
      return resolve()
    }
    const current = await f.capture()
    expect(current.authorityWindow.openedAt).toBe(started)
    expect(current.storage.scope.checkedAt).toBe(f.clock().toISOString())
    expect(current.storage.executionWindow?.checkedAt).toBe(started)
  })
  test('janela física inclui a espera original pela identidade mesmo com relógio civil parado', async () => {
    const f = fixture(),
      resolve = f.provider.resolve.bind(f.provider)
    f.provider.resolve = async () => {
      await new Promise((done) => setTimeout(done, 2100))
      return resolve()
    }
    await expect(f.capture()).rejects.toThrow(LearningIdentityUnavailableError)
  })
  test('keeps creator A and Study authorizer B distinct and captures resolver before await', async () => {
    const f = fixture(),
      current = await f.capture()
    f.provider.resolve = async () => {
      throw new Error('replacement callback must not run')
    }
    f.advance(2100)
    const next = await current.requalifyAfterEvaluation()
    expect(next.accountId).toBe(f.creator)
    expect(next.actor.userId).toBe(f.authorizer)
    expect(f.reads()).toBe(2)
  })

  test('read projections cannot mutate captured identity or phase window', async () => {
    const f = fixture(),
      current = await f.capture()
    const projected = current.storage
    Reflect.set(projected.scope.identity, 'profileId', randomUUID())
    Reflect.set(projected.scope.actor, 'userId', randomUUID())
    expect(current.profileId).toBe(f.profileId)
    expect(current.actor.userId).toBe(f.authorizer)
  })

  test('SQL deadline is clipped by original JWT even when Auth has two seconds left', async () => {
    const f = fixture(),
      current = await f.capture(f.clock().getTime() + 250)
    expect(Date.parse(current.validUntil)).toBe(f.clock().getTime() + 250)
    f.advance(250)
    expect(() => current.assertCurrent()).toThrow()
    await expect(current.requalifyAfterEvaluation()).rejects.toThrow()
  })

  test('clock rollback closes all future explicit phases', async () => {
    const f = fixture(),
      current = await f.capture()
    f.advance(20)
    current.assertCurrent()
    f.advance(-10)
    expect(() => current.assertCurrent()).toThrow()
    f.advance(100)
    await expect(current.requalifyAfterEvaluation()).rejects.toThrow()
  })

  test('allowed decision with another authorization version cannot enter the SQL phase', async () => {
    const f = fixture(),
      current = await f.capture()
    expect(() =>
      current.admit({
        status: 'allowed',
        authority: 'license',
        sourceGrantIds: [randomUUID()],
        actions: ['execute'],
        authorizationVersion: 8,
        validUntil: new Date(f.clock().getTime() + 2000).toISOString(),
      }),
    ).toThrow()
  })
})
