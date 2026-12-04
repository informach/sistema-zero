/** SQL real, frames Auth sintéticos identificados. Não afirma integração HTTP dos escritores. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { eq, sql } from 'drizzle-orm'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { assertFreeToolReservationOn } from '../../src/infrastructure/persistence/drizzle/free-tool-reservation-policy'
import { withLearningStorageWrite } from '../../src/infrastructure/persistence/drizzle/learning-storage-context'
import { canonicalLearnerProfiles } from '../../src/infrastructure/persistence/drizzle/schema'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'
import {
  grantProvedIndependentEntitlement,
  revokeProvedIndependentEntitlement,
} from '../fixtures/proved-independent-course'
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
    await grantProvedIndependentEntitlement(db(), {
      id,
      userId: payer,
      productId,
      productKind: 'content',
      accessType: 'community',
      courseRef: 'pinta',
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
    })
    return id
  }
  function subject() {
    const source = freeToolActorFixture({ clock })
    if (source.kind !== 'learner_profile' || !source.financialOrigin.accountId)
      throw new Error('Perfil/C obrigatório.')
    return {
      source,
      context: LearningCreationContext.capture(source, clock),
      payer: source.financialOrigin.accountId,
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
  async function waitBlocked(pid: number, minimum = 1) {
    const end = Date.now() + 1000
    do {
      const [state] = await db().execute<{ waiting: boolean }>(
        sql`select count(*) >= ${minimum} as waiting from pg_stat_activity a where ${pid}=any(pg_blocking_pids(a.pid))`,
      )
      if (state?.waiting) return
      await new Promise((resolve) => setTimeout(resolve, 5))
    } while (Date.now() < end)
    throw new Error('A disputa SQL não atingiu a barreira esperada.')
  }
  test('revogação antes do aceite é relida; outra fonte independente conserva o acesso', async () => {
    const f = subject(),
      first = await grant(f.payer)
    await revokeProvedIndependentEntitlement(db(), first, clock())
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
      await revokeProvedIndependentEntitlement(tx, id, clock())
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
  test('nova concessão espera a revogação; reserva só aceita uma licença que mantém travada', async () => {
    const f = subject(),
      first = await grant(f.payer),
      held = barrier(),
      releaseFirst = barrier(),
      accepted = barrier(),
      releaseReservation = barrier()
    let firstPid = 0,
      reservationPid = 0,
      pending: Promise<unknown> | undefined,
      revocation: Promise<unknown> | undefined,
      nextGrant: Promise<string> | undefined
    const holder = db().transaction(async (tx) => {
      const [row] = await tx.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`)
      firstPid = row?.pid ?? 0
      await revokeProvedIndependentEntitlement(tx, first, clock())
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
      // The real writer serializes grants with the pending Admin mutation on the owner.
      // Both the reservation and the next grant must wait for that transaction.
      nextGrant = grant(f.payer)
      await waitBlocked(firstPid, 2)
      releaseFirst.open()
      await holder
      const second = await nextGrant
      const state = await Promise.race([
        accepted.wait.then(() => 'accepted'),
        pending.then(() => 'ended'),
      ])
      if (state === 'ended') {
        expect(await pending).toBeInstanceOf(AccessDeniedError)
        expect(await absent(f.id)).toBe(true)
      } else {
        revocation = revokeProvedIndependentEntitlement(db(), second, clock()).then(() => null)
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
      await nextGrant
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
      pending = revokeProvedIndependentEntitlement(db(), id, clock()).then(() => null)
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
