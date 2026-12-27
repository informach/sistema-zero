/** SQL real, frames Auth sintéticos identificados. Não afirma integração HTTP dos escritores. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { eq, sql } from 'drizzle-orm'
import { AccessCheckService } from '../../src/application/access-check/access-check.service'
import { ProfileScopedAccessService } from '../../src/application/access-check/profile-scoped-access.service'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { DrizzleAccessRightsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import { DrizzleFamilyProfileAllocationsRepository } from '../../src/infrastructure/persistence/drizzle/family-profile-allocations.repository'
import { DrizzleFreeToolAccessReader } from '../../src/infrastructure/persistence/drizzle/free-tool-access.reader'
import { assertFreeToolReservationOn } from '../../src/infrastructure/persistence/drizzle/free-tool-reservation-policy'
import { withLearningStorageWrite } from '../../src/infrastructure/persistence/drizzle/learning-storage-context'
import { assertNativeRecordedCourseRewardOn } from '../../src/infrastructure/persistence/drizzle/native-own-course-reward-license'
import {
  accessRightsOperations,
  canonicalLearnerProfiles,
  entitlements,
  profileAllocations,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const base = Date.parse('2027-04-02T12:00:00.000Z'),
  clock = () => new Date(base),
  selection = {
    resource: { kind: 'free_tool' as const, tool: 'pinta' as const },
    operation: 'reserve' as const,
    catalogAudience: 'kids' as const,
  }
const failure = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error: unknown) => error,
  )
function barrier() {
  let open = () => {}
  const wait = new Promise<void>((resolve) => {
    open = resolve
  })
  return { wait, open }
}

describe.skipIf(!accessRightsDatabaseUrl)('licença V1 no aceite transacional da reserva', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const db = () => database.connection.db
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
  }, 60000)
  afterAll(async () => {
    await database?.close()
  })
  async function grant(payer: string) {
    const id = randomUUID(),
      productId = randomUUID()
    await db()
      .insert(entitlements)
      .values({
        id,
        userId: payer,
        productId,
        productKind: 'content',
        accessType: 'community',
        courseRef: 'pinta',
        sourceKind: 'manual',
        sourceId: `fixture:${id}`,
        idempotencyKey: id,
        snapshot: {
          offerId: id,
          offerSlug: 'fixture-reserva',
          productId,
          sku: 'pinta',
          name: 'Produto QA',
          kind: 'content',
          accessType: 'community',
          courseRef: 'pinta',
          fulfillment: null,
          resolvedAt: clock().toISOString(),
        },
        grantedAt: clock(),
        expiresAt: null,
        createdAt: clock(),
        updatedAt: clock(),
      })
    return id
  }
  function subject(allocationRequired = false) {
    const payer = randomUUID()
    const source = freeToolActorFixture({ clock, payer, allocationRequired })
    if (source.kind !== 'learner_profile') throw new Error('Perfil/C obrigatório.')
    return {
      source,
      context: LearningCreationContext.capture(source, clock),
      payer,
      id: source.identity.profileId,
    }
  }
  const reserve = (f: ReturnType<typeof subject>, after?: () => Promise<void>) =>
    withLearningStorageWrite(db(), f.context.storage, clock, async (tx, _identity, _at, budget) => {
      await assertFreeToolReservationOn(tx, f.context, selection, budget)
      await after?.()
    })
  async function absent(id: string) {
    return (
      (
        await db()
          .select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, id))
      ).length === 0
    )
  }
  test('Molda de uma oferta antiga sem item próprio abre e salva até a revogação, sem substituir alocação', async () => {
    const molda = { ...selection, resource: { ...selection.resource, tool: 'molda' as const } }
    const reader = new DrizzleFreeToolAccessReader(db(), clock)
    for (const allocated of [false, true]) {
      const a = subject(allocated)
      const preview = () =>
        reader.read(a.source, molda, {
          validUntil: a.context.validUntil,
          assertCurrent: () => a.context.assertCurrent(),
        })
      const save = () =>
        withLearningStorageWrite(db(), a.context.storage, clock, (tx, _identity, _at, budget) =>
          assertFreeToolReservationOn(tx, a.context, molda, budget),
        )
      const id = randomUUID(),
        productId = randomUUID()
      await db()
        .insert(entitlements)
        .values({
          id,
          userId: a.payer,
          productId,
          productKind: 'course',
          accessType: 'all_kids_courses',
          offerId: id,
          courseRef: null,
          sourceKind: 'manual',
          sourceId: `fixture:${id}`,
          idempotencyKey: id,
          snapshot: {
            offerId: id,
            offerSlug: 'comunidade-dos-criadores-mensal',
            productId,
            sku: 'comunidade-dos-criadores',
            name: 'Plano de teste',
            kind: 'course',
            accessType: 'all_kids_courses',
            courseRef: null,
            fulfillment: { accessType: 'all_kids_courses' },
            resolvedAt: clock().toISOString(),
          },
          grantedAt: clock(),
          expiresAt: new Date(base + 60000),
          createdAt: clock(),
          updatedAt: clock(),
        })
      expect((await preview()).licenseOwned).toBe(!allocated)
      if (allocated) expect(await failure(save())).toBeInstanceOf(AccessDeniedError)
      else await save()
      await db()
        .update(entitlements)
        .set({ status: 'revoked', revokedAt: clock() })
        .where(eq(entitlements.id, id))
      expect((await preview()).licenseOwned).toBe(false)
      expect(await failure(save())).toBeInstanceOf(AccessDeniedError)
    }
  })
  test('compra familiar cobre a ferramenta do perfil admitido com conta criadora, inclusive na reserva', async () => {
    const a = subject(),
      b = subject()
    const familyId = a.context.financialOrigin.familyId
    if (!familyId) throw new Error('Família obrigatória')
    const rights = new DrizzleAccessRightsRepository(db())
    const source = { kind: 'purchase' as const, id: randomUUID(), version: 1 }
    const allocationId = randomUUID()
    await rights.applySource(
      {
        operationId: randomUUID(),
        expectedVersion: 0,
        source,
        state: 'confirmed',
        beneficiary: { kind: 'family', familyId },
        profileCapacity: 1,
        grants: [
          {
            id: randomUUID(),
            source,
            beneficiary: { kind: 'family', familyId },
            resource: selection.resource,
            actions: ['start'],
            startsAt: clock().toISOString(),
            endsAt: new Date(base + 60000).toISOString(),
            policyVersion: 'family-v1',
            status: 'active',
          },
        ],
      },
      clock(),
    )
    const checks = new AccessCheckService(
      { listActiveByUser: async () => [] },
      clock,
      undefined,
      new ProfileScopedAccessService({
        clock,
        origin: {
          read: async (profileId) => ({
            profileId,
            model: 'legacy_account',
            checkedAt: clock().toISOString(),
            validUntil: new Date(base + 2000).toISOString(),
          }),
        },
        inventory: rights,
        courses: { findCourseBySlug: async () => null },
      }),
    )
    const read = (id: string) =>
      checks.executeQualified(a.payer, ['pinta', 'pensa', 'adult-pinta'], id)
    expect((await read(a.id)).access.communities).toEqual([])
    await rights.allocate(
      { operationId: randomUUID(), allocationId, source, profileId: a.id },
      clock(),
    )
    const reader = new DrizzleFreeToolAccessReader(db(), clock)
    const preview = () =>
      reader.read(a.source, selection, {
        validUntil: a.context.validUntil,
        assertCurrent: () => a.context.assertCurrent(),
      })
    expect((await preview()).licenseOwned).toBe(true)
    const owned = await read(a.id)
    expect(owned.access.communities).toEqual(['pinta'])
    expect(owned.coverage.pinta).toEqual(new Date(base + 60000))
    expect(owned.nextChangeAt).toEqual(new Date(base + 2000))
    expect((await read(b.id)).access.communities).toEqual([])
    expect(await failure(reserve(a))).toBeNull()
    expect(await failure(reserve(b))).toBeInstanceOf(AccessDeniedError)
    await rights.release({ operationId: randomUUID(), allocationId, expectedVersion: 1 }, clock())
    expect((await read(a.id)).access.communities).toEqual([])
    expect((await preview()).licenseOwned).toBe(false)
    expect(await failure(reserve(a))).toBeInstanceOf(AccessDeniedError)
  })
  test('uma vaga familiar não vaza para o perfil assumido e só muda por alocação explícita', async () => {
    const a = subject(true),
      b = subject(true),
      rights = new DrizzleAccessRightsRepository(db())
    const sourceId = randomUUID(),
      familyId = randomUUID(),
      grantId = randomUUID()
    const course = {
      id: randomUUID(),
      slug: 'desafio-primeiro-jogo',
      origin: 'shared_journey' as const,
    }
    const rewardLicense = (f: ReturnType<typeof subject>) =>
      withLearningStorageWrite(db(), f.context.storage, clock, (tx, _identity, _at, budget) =>
        assertNativeRecordedCourseRewardOn(tx, f.context, course, budget),
      )
    const source = { kind: 'purchase' as const, id: sourceId, version: 1 }
    await grant(b.payer)
    await rights.applySource(
      {
        operationId: randomUUID(),
        expectedVersion: 0,
        source,
        state: 'confirmed',
        beneficiary: { kind: 'family', familyId },
        profileCapacity: 1,
        grants: [
          {
            id: grantId,
            source,
            beneficiary: { kind: 'family', familyId },
            resource: selection.resource,
            actions: ['start'],
            startsAt: clock().toISOString(),
            endsAt: null,
            policyVersion: 'family-v1',
            status: 'active',
          },
          {
            id: randomUUID(),
            source,
            beneficiary: { kind: 'family', familyId },
            resource: { kind: 'course', courseId: course.id },
            actions: ['read'],
            startsAt: clock().toISOString(),
            endsAt: null,
            policyVersion: 'family-v1',
            status: 'active',
          },
        ],
      },
      clock(),
    )
    const allocationId = randomUUID()
    await rights.allocate(
      { operationId: randomUUID(), allocationId, source, profileId: a.id },
      clock(),
    )
    expect(await failure(reserve(a))).toBeNull()
    expect(await failure(reserve(b))).toBeInstanceOf(AccessDeniedError)
    expect((await rewardLicense(a)).independent).toBe(true)
    expect(await failure(rewardLicense(b))).toBeInstanceOf(AccessDeniedError)
    const denied = await failure(
      rights.allocate(
        { operationId: randomUUID(), allocationId: randomUUID(), source, profileId: b.id },
        clock(),
      ),
    )
    expect(denied === null).toBe(false)
    await rights.release({ operationId: randomUUID(), allocationId, expectedVersion: 1 }, clock())
    await rights.allocate(
      { operationId: randomUUID(), allocationId: randomUUID(), source, profileId: b.id },
      clock(),
    )
    expect(await failure(reserve(b))).toBeNull()
    expect(await failure(reserve(a))).toBeInstanceOf(AccessDeniedError)
    expect((await rewardLicense(b)).independent).toBe(true)
    expect(await failure(rewardLicense(a))).toBeInstanceOf(AccessDeniedError)
  })
  test('escolha parental serializa a última vaga, repete o recibo e registra autoria atomicamente', async () => {
    const rights = new DrizzleAccessRightsRepository(db()),
      repository = new DrizzleFamilyProfileAllocationsRepository(db())
    const familyId = randomUUID(),
      actorId = randomUUID(),
      source = { kind: 'manual' as const, id: randomUUID(), version: 1 }
    await rights.applySource(
      {
        operationId: randomUUID(),
        expectedVersion: 0,
        source,
        state: 'confirmed',
        beneficiary: { kind: 'family', familyId },
        profileCapacity: 1,
        grants: [
          {
            id: randomUUID(),
            source,
            beneficiary: { kind: 'family', familyId },
            resource: selection.resource,
            actions: ['start'],
            startsAt: clock().toISOString(),
            endsAt: null,
            policyVersion: 'family-v1',
            status: 'active',
          },
        ],
      },
      clock(),
    )
    const window = {
      actorId,
      familyId,
      validUntil: new Date(base + 2000).toISOString(),
      assertCurrent: clock,
    }
    const choices = [0, 1].map(() => ({
      operationId: randomUUID(),
      profileId: randomUUID(),
      source,
    }))
    const results = await Promise.allSettled(
      choices.map((choice) => repository.allocate(choice, window)),
    )
    expect(results.filter((item) => item.status === 'fulfilled')).toHaveLength(1)
    const winner = choices[results.findIndex((item) => item.status === 'fulfilled')]
    if (!winner) throw new Error('A última vaga não teve vencedor.')
    const receipt = await repository.allocate(winner, window)
    expect(receipt).toEqual({
      operationId: winner.operationId,
      allocationId: winner.operationId,
      version: 1,
      state: 'active',
    })
    const [record] = await db()
      .select()
      .from(accessRightsOperations)
      .where(eq(accessRightsOperations.id, winner.operationId))
    expect(record?.result).toMatchObject({
      kind: 'family_profile_allocation',
      actorId,
      familyId,
      command: winner,
      receipt,
    })
    const page = await repository.list(
      { profileId: winner.profileId, cursor: null, limit: 20 },
      window,
    )
    expect(page.allocations.map((row) => row.id)).toEqual([winner.operationId])
    // Mesa da família, lote 6: "Desde" = o começo gravado da vaga.
    const [stored] = await db()
      .select({ startsAt: profileAllocations.startsAt })
      .from(profileAllocations)
      .where(eq(profileAllocations.id, winner.operationId))
    expect(page.allocations[0]?.startsAt).toBe(stored?.startsAt.toISOString())
    expect(
      await failure(repository.allocate({ ...winner, profileId: randomUUID() }, window)),
    ).not.toBeNull()
    const release = {
      operationId: randomUUID(),
      allocationId: receipt.allocationId,
      expectedVersion: 1,
    }
    expect(
      await failure(repository.release(release, { ...window, familyId: randomUUID() })),
    ).not.toBeNull()
    const ended = await repository.release(release, window)
    expect(ended.state).toBe('ended')
    expect(await repository.release(release, window)).toEqual(ended)
    const [retained] = await db()
      .select()
      .from(profileAllocations)
      .where(eq(profileAllocations.id, receipt.allocationId))
    expect(retained?.state).toBe('ended')
    expect(retained?.profileId).toBe(winner.profileId)
  })
  async function waitBlocked(pid: number) {
    const end = Date.now() + 1000
    do {
      const [state] = await db().execute<{ waiting: boolean }>(
        sql`select exists(select 1 from pg_stat_activity a where ${pid}=any(pg_blocking_pids(a.pid))) as waiting`,
      )
      if (state?.waiting) return
      await new Promise((resolve) => setTimeout(resolve, 5))
    } while (Date.now() < end)
    throw new Error('A disputa SQL não atingiu a barreira esperada.')
  }
  test('revogação antes do aceite é relida; outra fonte independente conserva o acesso', async () => {
    const f = subject(),
      first = await grant(f.payer)
    await db()
      .update(entitlements)
      .set({ status: 'revoked', revokedAt: clock() })
      .where(eq(entitlements.id, first))
    expect(await failure(reserve(f))).toBeInstanceOf(AccessDeniedError)
    expect(await absent(f.id)).toBe(true)
    await grant(f.payer)
    expect(await failure(reserve(f))).toBeNull()
    expect(await absent(f.id)).toBe(false)
  })
  test('revogação já em curso vence a releitura depois da espera e reverte materialização', async () => {
    const f = subject(),
      id = await grant(f.payer),
      arrived = barrier(),
      release = barrier()
    let holderPid = 0
    const holder = db().transaction(async (tx) => {
      const [row] = await tx.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`)
      holderPid = row?.pid ?? 0
      await tx
        .update(entitlements)
        .set({ status: 'revoked', revokedAt: clock() })
        .where(eq(entitlements.id, id))
      arrived.open()
      await release.wait
    })
    let pending: Promise<unknown> | undefined
    try {
      await Promise.race([
        arrived.wait,
        holder.then(() => {
          throw new Error('Barreira não alcançada.')
        }),
      ])
      pending = failure(reserve(f))
      await waitBlocked(holderPid)
      release.open()
      await holder
      expect(await pending).toBeInstanceOf(AccessDeniedError)
      expect(await absent(f.id)).toBe(true)
    } finally {
      release.open()
      await holder
      await pending
    }
  })
  test('licença inserida durante a disputa só pode liberar reserva se ela própria ficar travada', async () => {
    const f = subject(),
      first = await grant(f.payer),
      held = barrier(),
      releaseFirst = barrier(),
      accepted = barrier(),
      releaseReservation = barrier()
    let firstPid = 0,
      reservationPid = 0,
      pending: Promise<unknown> | undefined,
      revocation: Promise<unknown> | undefined
    const holder = db().transaction(async (tx) => {
      const [row] = await tx.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`)
      firstPid = row?.pid ?? 0
      await tx
        .update(entitlements)
        .set({ status: 'revoked', revokedAt: clock() })
        .where(eq(entitlements.id, first))
      held.open()
      await releaseFirst.wait
    })
    try {
      await Promise.race([
        held.wait,
        holder.then(() => {
          throw new Error('Revogação não atingiu a barreira.')
        }),
      ])
      pending = failure(
        withLearningStorageWrite(
          db(),
          f.context.storage,
          clock,
          async (tx, _identity, _at, budget) => {
            const [row] = await tx.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`)
            reservationPid = row?.pid ?? 0
            await assertFreeToolReservationOn(tx, f.context, selection, budget)
            accepted.open()
            await releaseReservation.wait
          },
        ),
      )
      await waitBlocked(firstPid)
      // G2 não fazia parte do snapshot que encontrou/travou G1.
      const second = await grant(f.payer)
      releaseFirst.open()
      await holder
      const state = await Promise.race([
        accepted.wait.then(() => 'accepted'),
        pending.then(() => 'ended'),
      ])
      if (state === 'ended') {
        expect(await pending).toBeInstanceOf(AccessDeniedError)
        expect(await absent(f.id)).toBe(true)
      } else {
        revocation = db()
          .update(entitlements)
          .set({ status: 'revoked', revokedAt: clock() })
          .where(eq(entitlements.id, second))
          .then(() => null)
        expect(
          await Promise.race([
            waitBlocked(reservationPid).then(() => 'blocked'),
            revocation.then(() => 'revoked'),
          ]),
        ).toBe('blocked')
        releaseReservation.open()
        expect(await pending).toBeNull()
        await revocation
      }
    } finally {
      releaseFirst.open()
      releaseReservation.open()
      await holder
      await pending
      await revocation
    }
  })
  test('licença permanece sob SHARE até COMMIT e a revogação seguinte impede nova reserva', async () => {
    const f = subject(),
      id = await grant(f.payer),
      arrived = barrier(),
      release = barrier()
    let ownerPid = 0,
      pending: Promise<unknown> | undefined
    const accepted = withLearningStorageWrite(
      db(),
      f.context.storage,
      clock,
      async (tx, _identity, _at, budget) => {
        const [row] = await tx.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`)
        ownerPid = row?.pid ?? 0
        await assertFreeToolReservationOn(tx, f.context, selection, budget)
        arrived.open()
        await release.wait
      },
    )
    try {
      await Promise.race([
        arrived.wait,
        accepted.then(() => {
          throw new Error('Reserva não atingiu a barreira.')
        }),
      ])
      pending = db()
        .update(entitlements)
        .set({ status: 'revoked', revokedAt: clock() })
        .where(eq(entitlements.id, id))
        .then(() => null)
      await waitBlocked(ownerPid)
      release.open()
      await accepted
      await pending
      expect(await absent(f.id)).toBe(false)
      expect(await failure(reserve(f))).toBeInstanceOf(AccessDeniedError)
    } finally {
      release.open()
      await accepted
      await pending
    }
  })
})
