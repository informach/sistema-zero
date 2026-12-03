/** Fontes sintéticas de protocolo; validação/hash/latch nominais reais. */
import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalLearningEventDeliveryLifecycle,
  LearningEventDeliveryLifecycleSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import { OwnParentLessonCreationOrigin } from '../../src/domain/creations/own-parent-lesson-creation-origin'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import type { LearningEventDeliveryLifecycleSource } from '../../src/domain/ports/learning-event-delivery-lifecycle.port'
import type { OwnParentSessionAuthority } from '../../src/domain/ports/own-parent-session-authority.port'

const base = Date.parse('2027-04-01T12:00:00.000Z'),
  generation = '2020-01-01T00:00:00.123456Z'
const failure = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )
function fixture() {
  let now = base
  const clock = () => new Date(now),
    actor = {
      kind: 'own_parent' as const,
      accountId: randomUUID(),
      sessionId: randomUUID(),
      sessionExpiresAt: new Date(base + 60000).toISOString(),
    }
  const parent: OwnParentSessionAuthority = {
    read: async (request) => ({
      state: 'resolved',
      request,
      accountId: request.actor.userId,
      authorizationVersion: 7,
      checkedAt: clock().toISOString(),
      validUntil: new Date(now + 1000).toISOString(),
    }),
  }
  const lifecycle: LearningEventDeliveryLifecycleSource = {
    read: async (request) => {
      const records = [
        {
          kind: 'adult_account' as const,
          accountId: actor.accountId,
          account: { active: true, createdAt: generation },
        },
      ]
      return LearningEventDeliveryLifecycleSchema.parse({
        source: 'auth-learning-event-delivery-lifecycle-v1',
        request,
        records,
        checkedAt: clock().toISOString(),
        validUntil: new Date(now + 2000).toISOString(),
        snapshotHash: sha256Hex(canonicalLearningEventDeliveryLifecycle({ request, records })),
      })
    },
  }
  const deps = { parent, lifecycle, clock, operationId: randomUUID() }
  return {
    actor,
    deps,
    time: (at: number) => {
      now = at
    },
  }
}

test('Parent nominal conserva geração/hash e fonte própria; role=null sem inventar Regular/Study', async () => {
  const f = fixture(),
    origin = await OwnParentLessonCreationOrigin.resolve(f.actor, f.deps),
    context = LearningCreationContext.captureOwnParent(origin, f.deps.clock)
  expect(context.identity).toEqual({ kind: 'adult_account', accountId: f.actor.accountId })
  expect(context.authCreatedAtUTC6).toBe(generation)
  expect(context.sourceFrameSha256).toBe(origin.frameHash)
  expect(context.financialOrigin).toEqual({
    state: 'known',
    accountId: f.actor.accountId,
    familyId: null,
  })
  expect(context.currentRole).toBeNull()
  expect(origin.authorizationVersion).toBe(7)
  expect(context.storage.kind).toBe('adult_account')
  expect(JSON.stringify(origin)).toBe('{}')
  f.time(base + 1000)
  expect(() => context.assertCurrent()).toThrow(LearningIdentityUnavailableError)
  f.time(base)
  expect(() => context.assertCurrent()).toThrow(LearningIdentityUnavailableError)
})

test('negação própria é 403, fonte corrupta/down é indisponível e nunca role fictício', async () => {
  const denied = fixture()
  denied.deps.parent.read = async (request) => ({ state: 'denied', request })
  expect(
    await failure(OwnParentLessonCreationOrigin.resolve(denied.actor, denied.deps)),
  ).toBeInstanceOf(AccessDeniedError)
  const down = fixture()
  down.deps.lifecycle.read = async () => {
    throw new Error('SQL/body protegido')
  }
  const error = await failure(OwnParentLessonCreationOrigin.resolve(down.actor, down.deps))
  expect(error).toBeInstanceOf(LearningIdentityUnavailableError)
  expect(JSON.stringify(error)).not.toContain('SQL/body')
  const crossed = fixture()
  crossed.deps.parent.read = async (request) => ({
    state: 'resolved',
    request: { ...request, actor: { ...request.actor, sessionId: randomUUID() } },
    accountId: request.actor.userId,
    authorizationVersion: 7,
    checkedAt: crossed.deps.clock().toISOString(),
    validUntil: new Date(base + 1000).toISOString(),
  })
  expect(
    await failure(OwnParentLessonCreationOrigin.resolve(crossed.actor, crossed.deps)),
  ).toBeInstanceOf(LearningIdentityUnavailableError)
})

test('JWT e espera da fonte não iniciam outra janela; edição do caller não muda origem capturada', async () => {
  const f = fixture(),
    original = f.actor.accountId,
    work = OwnParentLessonCreationOrigin.resolve(f.actor, f.deps)
  f.actor.accountId = randomUUID()
  expect((await work).identity.accountId).toBe(original)
  const slow = fixture(),
    read = slow.deps.lifecycle.read
  slow.deps.lifecycle.read = async (request) => {
    const result = await read(request)
    slow.time(base + 2000)
    return result
  }
  expect(
    await failure(OwnParentLessonCreationOrigin.resolve(slow.actor, slow.deps)),
  ).toBeInstanceOf(LearningIdentityUnavailableError)
  const expired = fixture()
  expired.actor.sessionExpiresAt = new Date(base).toISOString()
  expect(
    await failure(OwnParentLessonCreationOrigin.resolve(expired.actor, expired.deps)),
  ).toBeInstanceOf(LearningIdentityUnavailableError)
})
