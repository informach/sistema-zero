import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import type { PensaBoardCursor } from '@sistemazero/core/pensa'
import { emptyPensaBoard, pensaBoardNode } from '@sistemazero/core/pensa'
import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import { backfillPensaPedagogicalEvents } from '../../src/infrastructure/persistence/drizzle/backfill-pedagogical-events'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzlePensaBoardRepository } from '../../src/infrastructure/persistence/drizzle/pensa-board.repository'
import {
  canonicalLearnerProfiles,
  learnerBandSnapshots,
  pedagogicalCreationEvents,
  pensaBoards,
  pensaBoardVersions,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'
import { learningCreationContextFixture } from '../support/learning-creation-context-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

async function refusal(work: () => Promise<unknown>, message?: string) {
  let caught: unknown
  try {
    await work()
  } catch (error) {
    caught = error
  }
  expect(caught instanceof Error).toBe(true)
  if (message) expect((caught as Error).message).toContain(message)
}

const url = accessRightsDatabaseUrl
describe.skipIf(!url)('Pensa livre: SQL privado, revisões e concorrência', () => {
  let connection: DbConnection,
    repo: DrizzlePensaBoardRepository,
    database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const accountId = crypto.randomUUID(),
    otherId = crypto.randomUUID(),
    now = new Date('2026-12-10T15:00:00Z'),
    clock = () => now
  const context = (id = accountId, generation = '2026-01-01T00:00:00.000000Z') =>
    learningCreationContextFixture({
      kind: 'adult_account',
      accountId: id,
      role: 'customer',
      authCreatedAtUTC6: generation,
      clock,
    })
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    connection = database.connection
    repo = new DrizzlePensaBoardRepository(connection.db, clock)
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  }, 15_000)
  test('a sessão própria lê o mesmo quadro e versões de P sem copiar nem abrir o namespace D de mesmo UUID', async () => {
    // Auth receipts are synthetic; the repository, migrations and persisted revisions are real.
    const profileId = crypto.randomUUID(),
      creator = crypto.randomUUID(),
      id = crypto.randomUUID(),
      adultId = crypto.randomUUID()
    const child = () =>
      LearningCreationContext.capture(
        freeToolActorFixture({ clock, subjectId: profileId, creator, authorizer: creator }),
        clock,
      )
    const own = () =>
      LearningCreationContext.capture(
        freeToolActorFixture({
          clock,
          kind: 'owned_learner_profile',
          adultSelf: true,
          subjectId: profileId,
          creator,
          authorizer: profileId,
        }),
        clock,
      )
    const original = { ...emptyPensaBoard(), title: 'Ideia de P' }
    await repo.save(child(), id, {
      requestId: crypto.randomUUID(),
      baseRevision: 0,
      document: original,
    })
    await repo.save(child(), id, {
      requestId: crypto.randomUUID(),
      baseRevision: 1,
      document: { ...original, title: 'Ideia de P retomada' },
    })
    const adult = () => context(profileId, '2020-01-01T00:00:00.123456Z')
    await repo.save(adult(), adultId, {
      requestId: crypto.randomUUID(),
      baseRevision: 0,
      document: { ...original, title: 'Outro namespace' },
    })
    const before = await connection.db
      .select()
      .from(pensaBoards)
      .where(eq(pensaBoards.subjectId, profileId))
      .orderBy(asc(pensaBoards.id))
    const versionsBefore = await connection.db
      .select()
      .from(pensaBoardVersions)
      .where(eq(pensaBoardVersions.boardId, id))
      .orderBy(asc(pensaBoardVersions.revision))
    expect((await repo.list(own())).map((board) => board.id)).toEqual([id])
    expect((await repo.get(own(), id)).document.title).toBe('Ideia de P retomada')
    expect((await repo.history(own(), id)).map((version) => version.revision)).toEqual([2, 1])
    expect((await repo.version(own(), id, 1)).document).toEqual(original)
    await refusal(() => repo.get(own(), adultId))
    await refusal(() => repo.get(adult(), id))
    expect(
      await connection.db
        .select()
        .from(pensaBoards)
        .where(eq(pensaBoards.subjectId, profileId))
        .orderBy(asc(pensaBoards.id)),
    ).toEqual(before)
    expect(
      await connection.db
        .select()
        .from(pensaBoardVersions)
        .where(eq(pensaBoardVersions.boardId, id))
        .orderBy(asc(pensaBoardVersions.revision)),
    ).toEqual(versionsBefore)
  })
  test('o acervo percorre 101 quadros com empate e microssegundos sem misturar geração, namespace ou apagados', async () => {
    const profileId = crypto.randomUUID(),
      creator = crypto.randomUUID()
    const own = () =>
      LearningCreationContext.capture(
        freeToolActorFixture({
          clock,
          kind: 'owned_learner_profile',
          adultSelf: true,
          subjectId: profileId,
          creator,
          authorizer: profileId,
        }),
        clock,
      )
    const ids = Array.from({ length: 101 }, () => crypto.randomUUID())
    const row = (id: string): typeof pensaBoards.$inferInsert => ({
      id,
      subjectKind: 'learner_profile',
      subjectId: profileId,
      subjectGeneration: '2020-01-01T00:00:00.123456Z',
      title: id,
      revision: 1,
      requestId: crypto.randomUUID(),
      document: emptyPensaBoard(),
      updatedAt: now,
    })
    const rows: (typeof pensaBoards.$inferInsert)[] = [
      ...ids.map(row),
      { ...row(crypto.randomUUID()), subjectGeneration: '2021-01-01T00:00:00.123456Z' },
      { ...row(crypto.randomUUID()), subjectKind: 'adult_account' },
      { ...row(crypto.randomUUID()), deletedAt: now },
    ]
    await connection.db.insert(pensaBoards).values(rows)
    await connection.db
      .update(pensaBoards)
      .set({ updatedAt: sql`${pensaBoards.updatedAt}+interval '123456 microseconds'` })
      .where(inArray(pensaBoards.id, ids))
    const found: string[] = []
    let after: PensaBoardCursor | undefined,
      requests = 0
    do {
      const page = await repo.page(own(), { limit: 24, after })
      expect(page.items.length).toBeLessThanOrEqual(24)
      expect(page.items.every((item) => !('document' in item))).toBe(true)
      found.push(...page.items.map((item) => item.id))
      if (page.nextCursor) expect(page.nextCursor.updatedAt).toEndWith('.123456Z')
      after = page.nextCursor ?? undefined
      requests++
      if (requests > 5) throw Error('O cursor não encerrou o acervo do ensaio.')
    } while (after)
    expect(requests).toBe(5)
    expect(found).toEqual(ids.toSorted().reverse())
    expect(new Set(found).size).toBe(101)
  })
  test('migração real: grava, repete intenção e rejeita alteração do mesmo pedido', async () => {
    const id = crypto.randomUUID(),
      input = { requestId: crypto.randomUUID(), baseRevision: 0, document: emptyPensaBoard() }
    const saved = await repo.save(context(), id, input)
    expect(saved.board.revision).toBe(1)
    expect(await repo.save(context(), id, input)).toEqual(saved)
    let refusal: unknown
    try {
      await repo.save(context(), id, { ...input, document: { ...input.document, title: 'Mudou' } })
    } catch (error) {
      refusal = error
    }
    expect(refusal instanceof Error ? refusal.message : '').toContain('outra alteração')
    expect(await repo.history(context(), id)).toHaveLength(1)
  })
  test('Marco C (C3b): salvar guarda a miniatura desenhada e a lista a devolve', async () => {
    const id = crypto.randomUUID()
    await repo.save(context(), id, {
      requestId: crypto.randomUUID(),
      baseRevision: 0,
      document: { ...emptyPensaBoard(), nodes: [pensaBoardNode('text')] },
    })
    const item = (await repo.list(context())).find((board) => board.id === id)
    expect(item?.thumb?.startsWith('data:image/svg+xml,')).toBe(true)
    await repo.delete(context(), id)
    const vazio = crypto.randomUUID()
    await repo.save(context(), vazio, {
      requestId: crypto.randomUUID(),
      baseRevision: 0,
      document: emptyPensaBoard(),
    })
    expect((await repo.list(context())).find((board) => board.id === vazio)?.thumb).toBeNull()
  })
  test('dúvidas em aberto: o jsonpath traz só as Dúvidas do dono, sem as resolvidas', async () => {
    const id = crypto.randomUUID(),
      outro = crypto.randomUUID()
    const doc = {
      ...emptyPensaBoard(),
      title: 'Mapa do jogo',
      nodes: [
        { ...pensaBoardNode('text'), role: 'question' as const, text: 'Sobe em parede?' },
        { ...pensaBoardNode('text'), role: 'question' as const, text: 'Feita', resolved: true },
        { ...pensaBoardNode('text'), role: 'idea' as const, text: 'Ideia' },
      ],
    }
    await repo.save(context(), id, {
      requestId: crypto.randomUUID(),
      baseRevision: 0,
      document: doc,
    })
    await repo.save(context(otherId), outro, {
      requestId: crypto.randomUUID(),
      baseRevision: 0,
      document: doc,
    })
    const abertas = await repo.openQuestions(context())
    expect(abertas.filter((item) => item.boardId === id).map((item) => item.text)).toEqual([
      'Sobe em parede?',
    ])
    expect(abertas.some((item) => item.boardId === outro)).toBe(false)
  })
  test('duas janelas: só uma escrita vence, a outra recebe o documento atual sem perder a edição local', async () => {
    const id = crypto.randomUUID()
    await repo.save(context(), id, {
      requestId: crypto.randomUUID(),
      baseRevision: 0,
      document: emptyPensaBoard(),
    })
    const command = (title: string) => ({
      requestId: crypto.randomUUID(),
      baseRevision: 1,
      document: { ...emptyPensaBoard(), title, nodes: [pensaBoardNode('text')] },
    })
    const results = await Promise.all([
      repo.save(context(), id, command('A')),
      repo.save(context(), id, command('B')),
    ])
    expect(results.filter((r) => r.conflict)).toHaveLength(1)
    expect((await repo.get(context(), id)).revision).toBe(2)
    expect(await repo.history(context(), id)).toHaveLength(2)
  })
  test('eventos são idempotentes e preservam as faixas do salvamento', async () => {
    const profileId = crypto.randomUUID(),
      creator = crypto.randomUUID(),
      payer = crypto.randomUUID(),
      authorizer = crypto.randomUUID(),
      id = crypto.randomUUID(),
      generation = '2026-01-01T00:00:00.000000Z'
    let at = new Date('2026-12-10T15:00:00Z')
    const eventClock = () => at,
      reader = new DrizzlePensaBoardRepository(connection.db, eventClock)
    const child = () =>
      learningCreationContextFixture({
        kind: 'learner_profile',
        profileId,
        creatorAccountSnapshotId: creator,
        financialOriginAccountId: payer,
        authorizerAccountId: authorizer,
        familyId: crypto.randomUUID(),
        authCreatedAtUTC6: generation,
        clock: eventClock,
      })
    const klass = crypto.randomUUID(),
      institution = crypto.randomUUID()
    await connection.db.insert(learnerBandSnapshots).values({
      profileId,
      band: 'explorador',
      ageBand: 'faisca',
      source: 'class',
      activeClassBand: 'explorador',
      activeClassId: klass,
      activeInstitutionId: institution,
      activeClassEndsOn: '2027-12-31',
      computedOn: '2026-12-10',
      updatedAt: at,
    })
    const first = { requestId: crypto.randomUUID(), baseRevision: 0, document: emptyPensaBoard() }
    await reader.save(child(), id, first)
    await reader.save(child(), id, first)
    at = new Date('2026-12-10T15:10:00Z')
    await connection.db
      .update(learnerBandSnapshots)
      .set({ band: 'construtor', activeClassBand: 'construtor', updatedAt: at })
      .where(eq(learnerBandSnapshots.profileId, profileId))
    const document = {
      ...emptyPensaBoard(),
      nodes: [{ ...pensaBoardNode('text'), text: 'Minha ideia para o caminho.' }],
    }
    await reader.save(child(), id, { requestId: crypto.randomUUID(), baseRevision: 1, document })
    at = new Date('2026-12-11T15:00:00Z')
    await reader.save(child(), id, {
      requestId: crypto.randomUUID(),
      baseRevision: 2,
      document: { ...document, title: 'Ideia retomada' },
    })
    const rows = await connection.db
      .select()
      .from(pedagogicalCreationEvents)
      .where(
        and(
          eq(pedagogicalCreationEvents.subjectKind, 'learner_profile'),
          eq(pedagogicalCreationEvents.subjectId, profileId),
        ),
      )
      .orderBy(asc(pedagogicalCreationEvents.revision))
    expect(rows).toHaveLength(3)
    expect(rows.map((row) => row.effectiveBand)).toEqual(['explorador', 'construtor', null])
    expect(rows.map((row) => row.chronologicalBand)).toEqual(['faisca', 'faisca', null])
    expect(rows.map((row) => row.hasContent)).toEqual([false, true, true])
    expect(rows[0]?.creatorAccountSnapshotId).toBe(creator)
    expect(rows[0]?.creatorAccountSnapshotId).not.toBe(payer)
    expect(rows[0]?.presentationVersion).toBe(1)
    expect(rows[0]?.guideEdition).toBe('2026-12-06')
    expect(rows[0]?.sessionKey).toHaveLength(64)
    expect(rows[2]?.bandSnapshotAt).toBeNull()
  })
  test('faixa calculada um microssegundo depois do evento não é atribuída ao passado', async () => {
    const profileId = crypto.randomUUID(),
      creator = crypto.randomUUID(),
      at = new Date('2026-12-10T15:00:00Z')
    const child = learningCreationContextFixture({
      kind: 'learner_profile',
      profileId,
      creatorAccountSnapshotId: creator,
      financialOriginAccountId: creator,
      authorizerAccountId: creator,
      familyId: crypto.randomUUID(),
      authCreatedAtUTC6: '2026-01-01T00:00:00.000000Z',
      clock: () => at,
    })
    await connection.db.insert(learnerBandSnapshots).values({
      profileId,
      band: 'explorador',
      ageBand: 'explorador',
      source: 'age',
      computedOn: '2026-12-10',
      updatedAt: sql`'2026-12-10T15:00:00.000001Z'::timestamptz`,
    })
    await new DrizzlePensaBoardRepository(connection.db, () => at).save(
      child,
      crypto.randomUUID(),
      {
        requestId: crypto.randomUUID(),
        baseRevision: 0,
        document: emptyPensaBoard(),
      },
    )
    const [event] = await connection.db
      .select()
      .from(pedagogicalCreationEvents)
      .where(eq(pedagogicalCreationEvents.subjectId, profileId))
    expect(event?.effectiveBand).toBeNull()
    expect(event?.chronologicalBand).toBeNull()
    expect(event?.bandSnapshotAt).toBeNull()
  })
  test('backfill usa versões factuais retidas e não inventa faixa, edição ou sessão', async () => {
    const id = crypto.randomUUID(),
      document = {
        ...emptyPensaBoard(),
        nodes: [{ ...pensaBoardNode('text'), text: 'Registro anterior da minha ideia.' }],
      }
    await repo.save(context(), id, { requestId: crypto.randomUUID(), baseRevision: 0, document })
    await connection.db
      .delete(pedagogicalCreationEvents)
      .where(eq(pedagogicalCreationEvents.itemId, id))
    const result = await backfillPensaPedagogicalEvents(connection.db, 100)
    expect(result.written).toBe(1)
    const [row] = await connection.db
      .select()
      .from(pedagogicalCreationEvents)
      .where(eq(pedagogicalCreationEvents.itemId, id))
    expect(row).toMatchObject({
      source: 'pensa_backfill',
      hasContent: true,
      documentVersion: 1,
      firstProjectSave: true,
      effectiveBand: null,
      chronologicalBand: null,
      guideEdition: null,
      presentationVersion: null,
      sessionKey: null,
    })
    expect(row?.occurredAt.toISOString()).toBe(now.toISOString())
    expect((await backfillPensaPedagogicalEvents(connection.db, 100)).written).toBe(0)
  })
  test('backfill não recria fatos de perfil encerrado', async () => {
    const profileId = crypto.randomUUID(),
      creator = crypto.randomUUID(),
      id = crypto.randomUUID()
    const child = learningCreationContextFixture({
      kind: 'learner_profile',
      profileId,
      creatorAccountSnapshotId: creator,
      financialOriginAccountId: creator,
      authorizerAccountId: creator,
      familyId: crypto.randomUUID(),
      authCreatedAtUTC6: '2026-01-01T00:00:00.000000Z',
      clock,
    })
    await repo.save(child, id, {
      requestId: crypto.randomUUID(),
      baseRevision: 0,
      document: emptyPensaBoard(),
    })
    await connection.db
      .delete(pedagogicalCreationEvents)
      .where(eq(pedagogicalCreationEvents.itemId, id))
    await connection.db
      .update(canonicalLearnerProfiles)
      .set({ deletedAt: now })
      .where(eq(canonicalLearnerProfiles.profileId, profileId))
    const result = await backfillPensaPedagogicalEvents(connection.db, 100)
    expect(result.written).toBe(0)
    expect(result.unavailable).toBe(1)
    expect(
      await connection.db
        .select()
        .from(pedagogicalCreationEvents)
        .where(eq(pedagogicalCreationEvents.itemId, id)),
    ).toHaveLength(0)
  })
  test('dono e geração fazem parte da leitura; ID conhecido não revela conteúdo', async () => {
    const id = crypto.randomUUID()
    await repo.save(context(), id, {
      requestId: crypto.randomUUID(),
      baseRevision: 0,
      document: emptyPensaBoard(),
    })
    await refusal(() => repo.get(context(otherId), id), 'não está disponível')
    await refusal(
      () => repo.get(context(accountId, '2026-02-01T00:00:00.000000Z'), id),
      'não está disponível',
    )
  })
  test('restauração é uma nova revisão, preserva histórico e mantém apenas 20 versões', async () => {
    const id = crypto.randomUUID()
    let revision = 0
    for (let i = 0; i < 22; i++) {
      const result = await repo.save(context(), id, {
        requestId: crypto.randomUUID(),
        baseRevision: revision,
        document: { ...emptyPensaBoard(), title: `Ideia ${i}` },
      })
      revision = result.board.revision
    }
    const versions = await repo.history(context(), id)
    expect(versions).toHaveLength(20)
    const old = versions.at(-1)!
    const restored = await repo.save(context(), id, {
      requestId: crypto.randomUUID(),
      baseRevision: revision,
      document: (await repo.version(context(), id, old.revision)).document,
    })
    expect(restored.board.revision).toBe(23)
    expect(restored.board.document.title).toBe(old.title)
  })
  test('apagar limpa imagens e versões; pedido atrasado não ressuscita o quadro', async () => {
    const id = crypto.randomUUID()
    await repo.save(context(), id, {
      requestId: crypto.randomUUID(),
      baseRevision: 0,
      document: emptyPensaBoard(),
    })
    await repo.delete(context(), id)
    await refusal(
      () =>
        repo.save(context(), id, {
          requestId: crypto.randomUUID(),
          baseRevision: 0,
          document: emptyPensaBoard(),
        }),
      'não está disponível',
    )
    const [row] =
      await connection.sql`select count(*)::int as count from members.pensa_board_versions where board_id=${id}::uuid`
    expect(row?.count).toBe(0)
  })
  test('a cerca de exclusão da conta recusa escrita atrasada', async () => {
    await connection.sql`insert into members.account_deletion_fences(account_id,created_at)values(${otherId}::uuid,now())`
    await refusal(() =>
      repo.save(context(otherId), crypto.randomUUID(), {
        requestId: crypto.randomUUID(),
        baseRevision: 0,
        document: emptyPensaBoard(),
      }),
    )
  })
})
