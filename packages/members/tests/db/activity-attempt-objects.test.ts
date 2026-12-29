import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ATTEMPT_OBJECT_ABANDON_MS,
  ATTEMPT_OBJECT_PURPOSE,
  attemptObjectLegacyKey,
  attemptObjectTombstone,
} from '@sistemazero/core/activity-attempts'
import { sha256Hex } from '@sistemazero/core/security'
import { eq } from 'drizzle-orm'
import { AttemptObjectConflictError } from '../../src/domain/activity-attempts/object-errors'
import { DrizzleActivityAttemptObjectsRepository } from '../../src/infrastructure/persistence/drizzle/activity-attempt-objects.repository'
import { activityAttemptObjects } from '../../src/infrastructure/persistence/drizzle/activity-attempt-objects.schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * P1-11 F2 no PostgreSQL real: a licença nasce no pedido da chave, o commit só aceita a emitida,
 * a abandonada entra na fila, e a fila (claim/confirm/fail) segue o lease e a lápide.
 */
describe.skipIf(!accessRightsDatabaseUrl)('licenças dos arquivos das tentativas', () => {
  let harness: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  let repo: DrizzleActivityAttemptObjectsRepository
  let now = new Date('2026-12-06T12:00:00.000Z')
  const clock = () => now
  const budget = async () => {}
  beforeAll(async () => {
    harness = await openAccessRightsDatabase()
    repo = new DrizzleActivityAttemptObjectsRepository(harness.connection.db, clock)
  }, 120_000)
  afterAll(async () => {
    await harness?.close()
  }, 30_000)
  const db = () => harness.connection.db
  const input = () => ({
    owner: { kind: 'attempt' as const, id: randomUUID() },
    writerProfileId: randomUUID(),
    stepId: randomUUID(),
    sha256: 'a'.repeat(64),
  })

  test('emite uma vez por conteúdo, o commit confirma e uma licença alterada é recusada', async () => {
    const value = input()
    const permit = await db().transaction((tx) => repo.issue(tx, value, budget))
    const again = await db().transaction((tx) => repo.issue(tx, value, budget))
    expect(again).toEqual(permit)
    expect(permit.storageKey).toStartWith(`activity-attempts/v2/${value.owner.id}/`)
    // A licença de outra pessoa (mesmo endereço) não confirma o arquivo.
    const foreign = await db()
      .transaction((tx) =>
        repo.requireIssued(tx, { ...permit, writerProfileId: randomUUID() }, budget),
      )
      .catch((error: unknown) => error)
    expect(foreign instanceof AttemptObjectConflictError).toBe(true)
    const key = await db().transaction((tx) => repo.requireIssued(tx, permit, budget))
    expect(key).toBe(permit.storageKey)
    const [row] = await db()
      .select()
      .from(activityAttemptObjects)
      .where(eq(activityAttemptObjects.id, permit.permitId))
    expect(row?.committedAt?.toISOString()).toBe(now.toISOString())
  }, 30_000)

  test('a licença que não virou revisão vai para a fila, vira lápide e não volta a valer', async () => {
    const committed = await db().transaction((tx) => repo.issue(tx, input(), budget))
    await db().transaction((tx) => repo.requireIssued(tx, committed, budget))
    const abandoned = await db().transaction((tx) => repo.issue(tx, input(), budget))
    now = new Date(now.getTime() + ATTEMPT_OBJECT_ABANDON_MS + 1000)
    expect(await repo.sweepAbandoned()).toBeGreaterThanOrEqual(1)
    // A fila é compartilhada pelos casos: os de outros donos são confirmados no caminho.
    let job = await repo.claim()
    while (job && job.permit.permitId !== abandoned.permitId) {
      await repo.confirm({
        job,
        tombstoneSha256: sha256Hex(attemptObjectTombstone(job)),
        etag: 'outro',
      })
      job = await repo.claim()
    }
    expect(job?.permit.permitId).toBe(abandoned.permitId)
    expect(job?.reason).toBe('abandoned')
    // Commit atrasado de licença na fila: recusado.
    const late = await db()
      .transaction((tx) => repo.requireIssued(tx, abandoned, budget))
      .catch((error: unknown) => error)
    expect(late instanceof AttemptObjectConflictError).toBe(true)
    const tombstone = attemptObjectTombstone(job!)
    await expect(
      repo.confirm({ job, tombstoneSha256: 'f'.repeat(64), etag: 'e1' }),
    ).rejects.toBeInstanceOf(AttemptObjectConflictError)
    const receipt = await repo.confirm({ job, tombstoneSha256: sha256Hex(tombstone), etag: 'e1' })
    expect(receipt).toMatchObject({ state: 'confirmed', permitId: abandoned.permitId })
    // Replay igual é idempotente; o confirmado nunca volta à fila.
    expect(await repo.confirm({ job, tombstoneSha256: sha256Hex(tombstone), etag: 'e1' })).toEqual(
      receipt,
    )
    const next = await repo.claim()
    expect(next?.permit.permitId).not.toBe(committed.permitId)
  }, 30_000)

  test('F2c: o endereço v1 na fila sai num trabalho que o cron entende e confirma', async () => {
    const value = input()
    const id = randomUUID()
    const storageKey = attemptObjectLegacyKey({ ownerId: value.owner.id, ...value })
    await db()
      .insert(activityAttemptObjects)
      .values({
        id,
        ownerKind: 'attempt',
        ownerId: value.owner.id,
        writerProfileId: value.writerProfileId,
        stepId: value.stepId,
        sha256: value.sha256,
        storageKey,
        issuedAt: now,
        committedAt: now,
        retireReason: 'removal',
        intentHash: sha256Hex([ATTEMPT_OBJECT_PURPOSE, 'removal', id, storageKey].join('\n')),
        notBefore: now,
      })
    let job = await repo.claim()
    while (job && job.permit.permitId !== id) {
      await repo.confirm({
        job,
        tombstoneSha256: sha256Hex(attemptObjectTombstone(job)),
        etag: 'outro',
      })
      job = await repo.claim()
    }
    expect(job?.permit.storageKey).toBe(storageKey)
    const receipt = await repo.confirm({
      job: job!,
      tombstoneSha256: sha256Hex(attemptObjectTombstone(job!)),
      etag: 'v1',
    })
    expect(receipt).toMatchObject({ state: 'confirmed', permitId: id })
  }, 30_000)

  test('falha devolve com espera; remoção põe todos os endereços do dono na fila', async () => {
    const value = input()
    const first = await db().transaction((tx) => repo.issue(tx, value, budget))
    await db().transaction((tx) => repo.requireIssued(tx, first, budget))
    const second = await db().transaction((tx) =>
      repo.issue(tx, { ...value, sha256: 'b'.repeat(64) }, budget),
    )
    expect(await db().transaction((tx) => repo.retireOwner(tx, value.owner, budget))).toBe(2)
    const claimed = new Set<string>()
    for (let index = 0; index < 50; index++) {
      const job = await repo.claim()
      if (!job) break
      if (job.permit.ownerId === value.owner.id) {
        expect(job.reason).toBe('removal')
        claimed.add(job.permit.permitId)
        if (job.permit.permitId === second.permitId) expect(await repo.fail({ job })).toBe(true)
        else
          await repo.confirm({
            job,
            tombstoneSha256: sha256Hex(attemptObjectTombstone(job)),
            etag: 'e2',
          })
      } else
        await repo.confirm({
          job,
          tombstoneSha256: sha256Hex(attemptObjectTombstone(job)),
          etag: 'x',
        })
    }
    expect(claimed).toEqual(new Set([first.permitId, second.permitId]))
    // O que falhou volta só depois da espera.
    expect((await repo.claim())?.permit.permitId).not.toBe(second.permitId)
    now = new Date(now.getTime() + 61_000)
    let back = false
    for (let index = 0; index < 10; index++) {
      const job = await repo.claim()
      if (!job) break
      if (job.permit.permitId === second.permitId) back = true
      await repo.confirm({
        job,
        tombstoneSha256: sha256Hex(attemptObjectTombstone(job)),
        etag: 'e3',
      })
    }
    expect(back).toBe(true)
  }, 30_000)
})
