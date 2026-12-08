/** Aplicação/SQL reais; os frames Auth sintéticos são declarados. O probe HTTP Auth é separado. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations'
import { eq } from 'drizzle-orm'
import { FreeToolAccessService } from '../../src/application/creations/free-tool-access.service'
import { NativeFreeCreationsService } from '../../src/application/creations/native-free-creations.service'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { DrizzleFreeToolAccessReader } from '../../src/infrastructure/persistence/drizzle/free-tool-access.reader'
import { DrizzleCanonicalLearningCreationsRepository } from '../../src/infrastructure/persistence/drizzle/learning-creations.repository'
import {
  entitlements,
  learningCreations,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'
import { simulateCanonicalCreationSource } from '../support/creation-source-mode-fixture'
import {
  numberedAcceptanceFixture,
  numberedProofFixture,
} from '../support/numbered-creation-intent-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const base = Date.parse('2027-04-01T12:00:00.000Z')
describe.skipIf(!accessRightsDatabaseUrl)('aplicação nativa de criações livres', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const db = () => database.connection.db
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    // Virada, lote V5: o gravador canônico da família e do adulto só grava com a fonte virada.
    await simulateCanonicalCreationSource(database.connection)
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  })
  async function grant(owner: string, expiresAt: Date | null = null) {
    const id = randomUUID(),
      productId = randomUUID(),
      at = new Date(base)
    await db()
      .insert(entitlements)
      .values({
        id,
        userId: owner,
        productId,
        productKind: 'content',
        accessType: 'community',
        courseRef: 'molda',
        sourceKind: 'manual',
        sourceId: id,
        idempotencyKey: id,
        snapshot: {
          offerId: id,
          offerSlug: 'fixture',
          productId,
          sku: 'molda',
          name: 'Ferramenta QA',
          kind: 'content',
          accessType: 'community',
          courseRef: 'molda',
          fulfillment: null,
          resolvedAt: at.toISOString(),
        },
        grantedAt: at,
        expiresAt,
        createdAt: at,
        updatedAt: at,
      })
  }
  function create(
    source: ReturnType<typeof freeToolActorFixture>,
    clock: () => Date,
    wait?: () => Promise<void>,
  ) {
    let revoked = false
    const reader = new DrizzleFreeToolAccessReader(db(), clock),
      access = new FreeToolAccessService({
        actors: {
          resolve: async (actor) => {
            await wait?.()
            if (revoked || canonicalJson(actor) !== canonicalJson(source.actor))
              throw new AccessDeniedError('Sessão recusada pela fixture de protocolo.')
            return source
          },
        },
        reader,
        subjects: reader,
        shadow: { observeTools: () => {} },
        clock,
      }),
      app = new NativeFreeCreationsService({
        access,
        creations: new DrizzleCanonicalLearningCreationsRepository(db(), clock),
      })
    return {
      app,
      revoke: () => {
        revoked = true
      },
    }
  }
  const failure = (work: Promise<unknown>) =>
    work.then(
      () => null,
      (error: unknown) => error,
    )
  function input() {
    return {
      tool: 'molda' as const,
      catalogAudience: 'kids' as const,
      itemId: randomUUID(),
      name: '  Obra 🧩  ',
      kind: ' model ',
      itemUpdatedAt: new Date(base),
      bytes: 20,
      thumb: 'descartar',
      formatVersion: 1,
      baseRevision: 0,
      parts: [{ hash: 'a'.repeat(64), bytes: 5 }],
      numberedIntent: numberedAcceptanceFixture([{ hash: 'a'.repeat(64) }]),
    }
  }
  test('reserva normaliza, confirmação aceita não pede compra nova; download/lápide e sessão continuam próprios', async () => {
    let time = base
    const clock = () => new Date(time),
      source = freeToolActorFixture({ clock }),
      payer = source.financialOrigin.accountId
    if (!payer || source.kind !== 'learner_profile') throw new Error('Perfil/C necessários.')
    await grant(payer, new Date(base + 1000))
    const f = create(source, clock),
      command = input(),
      reserved = await f.app.reserve(source.actor, command)
    expect(reserved.result.storageKey).toContain('subject-creations/v1/learner_profile/')
    expect(reserved.result.parts[0]?.storageKey).toContain('subject-creations/v1/learner_profile/')
    expect((await f.app.list(source.actor, command)).result.items).toHaveLength(0)
    time = base + 1001
    expect(
      await failure(f.app.reserve(source.actor, { ...command, itemId: randomUUID() })),
    ).toBeInstanceOf(AccessDeniedError)
    const confirmed = await f.app.confirm(source.actor, {
      ...command,
      revision: reserved.result.revision,
      numberedProof: numberedProofFixture(reserved.result),
      uploadedParts: ['a'.repeat(64)],
    })
    expect(confirmed.result.item).toMatchObject({
      name: 'Obra 🧩',
      kind: 'model',
      revision: 1,
      thumb: null,
    })
    expect(confirmed.readReceipt.request.selection.operation).toBe('confirm_accepted')
    const replay = await f.app.confirm(source.actor, {
      ...command,
      revision: 1,
      numberedProof: numberedProofFixture(reserved.result),
      uploadedParts: ['a'.repeat(64)],
    })
    expect(replay.result.item.revision).toBe(1)
    const downloaded = await f.app.download(source.actor, command)
    expect(downloaded.result.storageKey).toBe(reserved.result.storageKey)
    expect(downloaded.result.parts[0]?.storageKey).toBe(reserved.result.parts[0]?.storageKey)
    const page = await f.app.list(source.actor, { ...command, limit: 1 })
    expect(page.result.items).toHaveLength(1)
    expect((await f.app.remove(source.actor, { ...command, baseRevision: 1 })).result.deleted).toBe(
      true,
    )
    expect((await f.app.list(source.actor, command)).result.items[0]).toMatchObject({
      itemId: command.itemId,
      revision: 1,
      deletedAt: clock(),
    })
    // ACK histórico não recria o item removido nem autoriza arquivo novo.
    expect(
      (
        await f.app.confirm(source.actor, {
          ...command,
          revision: 1,
          numberedProof: numberedProofFixture(reserved.result),
        })
      ).result.item.revision,
    ).toBe(1)
    expect((await f.app.list(source.actor, command)).result.items[0]?.deletedAt).toEqual(clock())
    f.revoke()
    expect(await failure(f.app.download(source.actor, command))).toBeInstanceOf(AccessDeniedError)
  })
  test('mesmo UUID adulto/equipe Kids e perfil guardado tem endereços/dados separados', async () => {
    const clock = () => new Date(base),
      id = randomUUID(),
      child = freeToolActorFixture({ clock, subjectId: id }),
      adult = freeToolActorFixture({ clock, subjectId: id, kind: 'adult_account', role: 'admin' })
    const payer = child.financialOrigin.accountId
    if (!payer) throw new Error('C necessário.')
    await grant(payer)
    const a = create(child, clock).app,
      b = create(adult, clock).app,
      command = { ...input(), parts: [], numberedIntent: numberedAcceptanceFixture() }
    const ca = await a.reserve(child.actor, { ...command, name: 'Perfil' }),
      cb = await b.reserve(adult.actor, { ...command, name: 'Adulto' })
    await a.confirm(child.actor, {
      ...command,
      revision: ca.result.revision,
      numberedProof: numberedProofFixture(ca.result),
    })
    await b.confirm(adult.actor, {
      ...command,
      revision: cb.result.revision,
      numberedProof: numberedProofFixture(cb.result),
    })
    expect(ca.result.storageKey).not.toBe(cb.result.storageKey)
    expect(cb.result.storageKey).toContain('subject-creations/v1/adult_account/')
    expect((await a.list(child.actor, command)).result.items[0]).toMatchObject({ name: 'Perfil' })
    expect((await b.list(adult.actor, command)).result.items[0]).toMatchObject({ name: 'Adulto' })
    expect(
      (await db().select().from(learningCreations).where(eq(learningCreations.userId, id)))
        .map((row) => row.subjectKind)
        .sort(),
    ).toEqual(['adult_account', 'learner_profile'])
  })
  test('mutação durante a fonte não troca item, metadados ou partes do comando', async () => {
    const clock = () => new Date(base),
      source = freeToolActorFixture({ clock }),
      payer = source.financialOrigin.accountId
    if (!payer) throw new Error('C necessário.')
    await grant(payer)
    const barrier = Promise.withResolvers<void>(),
      arrived = Promise.withResolvers<void>(),
      f = create(source, clock, async () => {
        arrived.resolve()
        await barrier.promise
      }),
      command = input(),
      original = command.itemId,
      pending = f.app.reserve(source.actor, command)
    await arrived.promise
    command.itemId = randomUUID()
    command.name = 'Adulterado'
    const part = command.parts[0]
    if (!part) throw new Error('Parte da fixture ausente.')
    part.hash = 'b'.repeat(64)
    barrier.resolve()
    const result = await pending
    expect(result.result.storageKey).toContain(original)
    expect(result.result.parts[0]?.hash).toBe('a'.repeat(64))
  })
})
