import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { and, eq, sql } from 'drizzle-orm'
import {
  accountDeletionFences,
  creationInventoryFloors,
  creations,
  learningCreationInventoryFloors,
  learningCreations,
  learningStudioSealedHeads,
  studioSealedHeads,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { insertCreationSubjectGenerationFixture } from '../support/creation-subject-generation-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const at = new Date('2027-03-13T12:00:00.000Z')
async function failure(work: () => Promise<unknown>) {
  try {
    await work()
    return null
  } catch (error) {
    return error
  }
}
function causes(error: unknown): string {
  if (!(error instanceof Error)) return ''
  return error.message + ('cause' in error ? ` ${causes(error.cause)}` : '')
}
describe.skipIf(!accessRightsDatabaseUrl)(
  'protocolos de criação: namespace SQL compartilhado',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const db = () => database.connection.db
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
      // Controle RED identificado: simula exatamente a ausência dos triggers canônicos217.
      // O banco é próprio; arquivos de migration publicados nunca são reescritos.
      if (process.env.CREATION_PROTOCOL_BASELINE === 'without-native-triggers')
        for (const table of [
          'learning_creations',
          'learning_creation_inventory_floors',
          'learning_studio_sealed_heads',
        ])
          await database.connection.sql.unsafe(`alter table members.${table} disable trigger user`)
    }, 60000)
    afterAll(async () => {
      await database?.close()
    })
    const row = (
      subjectId: string,
      creatorId: string,
      subjectKind: 'learner_profile' | 'adult_account',
      tool: 'pinta' | 'studio',
      itemId: string,
    ) => ({
      id: randomUUID(),
      userId: subjectId,
      accountId: creatorId,
      subjectKind,
      audience: subjectKind === 'learner_profile' ? ('kids' as const) : ('adult' as const),
      tool,
      itemId,
      name: 'Obra de prova SQL',
      kind: tool === 'pinta' ? 'tilemap' : 'project',
      itemUpdatedAt: at,
      createdAt: at,
      syncedAt: at,
      revision: 1,
      storageRef: `teste/${subjectKind}/${itemId}`,
      formatVersion: 7,
    })

    test('Pinta individual incrementa epoch/piso e invalida certificado só do sujeito exato', async () => {
      const shared = randomUUID(),
        item = randomUUID()
      await insertCreationSubjectGenerationFixture(db(), {
        identity: { kind: 'adult_account', accountId: shared },
        authCreatedAtUTC6: '2020-01-01T00:00:00.000001Z',
        acceptedAt: at,
      })
      await insertCreationSubjectGenerationFixture(db(), {
        identity: { kind: 'learner_profile', profileId: shared, creatorAccountSnapshotId: shared },
        authCreatedAtUTC6: '2020-01-01T00:00:00.000002Z',
        acceptedAt: at,
      })
      await db()
        .insert(learningCreations)
        .values(row(shared, shared, 'adult_account', 'pinta', item))
      await db()
        .insert(learningCreations)
        .values({
          ...row(shared, shared, 'learner_profile', 'pinta', item),
          causalSha256: 'a'.repeat(64),
          layoutRevision: 8n,
        })
      const floors = await db()
        .select()
        .from(learningCreationInventoryFloors)
        .where(eq(learningCreationInventoryFloors.userId, shared))
      expect(
        floors.map((entry) => [entry.subjectKind, entry.graphEpoch, entry.requiredVersion]).sort(),
      ).toEqual([
        ['adult_account', 1n, 7],
        ['learner_profile', 1n, 7],
      ])
      const [child] = await db()
        .select()
        .from(learningCreations)
        .where(
          and(
            eq(learningCreations.userId, shared),
            eq(learningCreations.subjectKind, 'learner_profile'),
          ),
        )
      expect(child).toMatchObject({
        causalManifest: null,
        causalSha256: null,
        layoutRevision: null,
      })
      await db()
        .update(learningCreations)
        .set({ name: 'Edição infantil' })
        .where(
          and(
            eq(learningCreations.userId, shared),
            eq(learningCreations.subjectKind, 'learner_profile'),
          ),
        )
      const changed = await db()
        .select()
        .from(learningCreationInventoryFloors)
        .where(eq(learningCreationInventoryFloors.userId, shared))
      expect(changed.find((entry) => entry.subjectKind === 'learner_profile')?.graphEpoch).toBe(2n)
      expect(changed.find((entry) => entry.subjectKind === 'adult_account')?.graphEpoch).toBe(1n)
    })

    test('paleta e cabeça sealed exigem protocolo e criador cercado não autoriza apagar criança igual', async () => {
      const shared = randomUUID(),
        studioItem = randomUUID(),
        generation = randomUUID()
      await insertCreationSubjectGenerationFixture(db(), {
        identity: { kind: 'adult_account', accountId: shared },
        authCreatedAtUTC6: '2020-01-01T00:00:00.000001Z',
        acceptedAt: at,
      })
      await insertCreationSubjectGenerationFixture(db(), {
        identity: { kind: 'learner_profile', profileId: shared, creatorAccountSnapshotId: shared },
        authCreatedAtUTC6: '2020-01-01T00:00:00.000002Z',
        acceptedAt: at,
      })
      await db().transaction(async (tx) => {
        await tx.execute(
          sql`select set_config('members.pinta_palette_writer','palette-cas-v1',true)`,
        )
        await tx.execute(
          sql`select set_config('members.studio_sealed_writer','studio-sealed-v1',true)`,
        )
        for (const subjectKind of ['adult_account', 'learner_profile'] as const) {
          await tx.insert(learningCreationInventoryFloors).values({
            subjectKind,
            userId: shared,
            accountId: shared,
            audience: subjectKind === 'learner_profile' ? ('kids' as const) : ('adult' as const),
            tool: 'pinta',
            requiredVersion: 1,
            paletteGeneration: generation,
          })
          await tx.insert(learningCreations).values({
            ...row(shared, shared, subjectKind, 'pinta', 'sz-pinta-palettes'),
            kind: 'palette-library',
          })
          await tx.insert(learningStudioSealedHeads).values({
            subjectKind,
            userId: shared,
            accountId: shared,
            audience: subjectKind === 'learner_profile' ? ('kids' as const) : ('adult' as const),
            itemId: studioItem,
            generation,
          })
        }
      })
      const palette = await failure(() =>
        db()
          .update(learningCreations)
          .set({ name: 'Writer antigo' })
          .where(
            and(
              eq(learningCreations.userId, shared),
              eq(learningCreations.subjectKind, 'learner_profile'),
            ),
          ),
      )
      expect(causes(palette)).toContain('Pinta palette requires a verified writer')
      const sealed = await failure(() =>
        db()
          .insert(learningCreations)
          .values(row(shared, shared, 'learner_profile', 'studio', studioItem)),
      )
      expect(causes(sealed)).toContain('Studio write requires a verified writer')
      const floorDelete = await failure(() =>
        db()
          .delete(learningCreationInventoryFloors)
          .where(
            and(
              eq(learningCreationInventoryFloors.userId, shared),
              eq(learningCreationInventoryFloors.subjectKind, 'learner_profile'),
            ),
          ),
      )
      expect(causes(floorDelete)).toContain('Pinta palette generation is permanent')
      await db().insert(accountDeletionFences).values({ accountId: shared, createdAt: at })
      const childDelete = await failure(() =>
        db()
          .delete(learningStudioSealedHeads)
          .where(
            and(
              eq(learningStudioSealedHeads.userId, shared),
              eq(learningStudioSealedHeads.subjectKind, 'learner_profile'),
            ),
          ),
      )
      expect(causes(childDelete)).toContain('Sealed Studio authority is permanent')
      await db()
        .delete(learningStudioSealedHeads)
        .where(
          and(
            eq(learningStudioSealedHeads.userId, shared),
            eq(learningStudioSealedHeads.subjectKind, 'adult_account'),
          ),
        )
      expect(
        await db()
          .select()
          .from(learningStudioSealedHeads)
          .where(eq(learningStudioSealedHeads.userId, shared)),
      ).toMatchObject([{ subjectKind: 'learner_profile' }])
    })

    test('função rejeita relação não registrada e mudança de namespace mesmo com protocolo SQL', async () => {
      const shared = randomUUID(),
        item = randomUUID()
      await insertCreationSubjectGenerationFixture(db(), {
        identity: { kind: 'learner_profile', profileId: shared, creatorAccountSnapshotId: shared },
        authCreatedAtUTC6: '2020-01-01T00:00:00.000002Z',
        acceptedAt: at,
      })
      await db().transaction(async (tx) => {
        await tx.execute(
          sql`select set_config('members.studio_sealed_writer','studio-sealed-v1',true)`,
        )
        await tx.insert(learningStudioSealedHeads).values({
          subjectKind: 'learner_profile',
          userId: shared,
          accountId: shared,
          audience: 'kids',
          itemId: item,
          generation: randomUUID(),
        })
      })
      const move = await failure(() =>
        db().transaction(async (tx) => {
          await tx.execute(
            sql`select set_config('members.studio_sealed_writer','studio-sealed-v1',true)`,
          )
          await tx
            .update(learningStudioSealedHeads)
            .set({ subjectKind: 'adult_account', audience: 'adult' })
            .where(eq(learningStudioSealedHeads.userId, shared))
        }),
      )
      expect(causes(move)).toContain('Sealed Studio owner is immutable')
      const unexpected = await failure(() =>
        db().transaction(async (tx) => {
          await tx.execute(
            sql`create temporary table unrelated_creation_protocol (like members.learning_studio_sealed_heads including defaults)`,
          )
          await tx.execute(
            sql`create trigger unrelated before insert on unrelated_creation_protocol for each row execute function members.studio_sealed_head_fence()`,
          )
          await tx.execute(
            sql`insert into unrelated_creation_protocol select * from members.learning_studio_sealed_heads where subject_id=${shared}::uuid`,
          )
        }),
      )
      expect(causes(unexpected)).toContain('Creation protocol relation is not registered')
    })

    test('ramo legado das cinco funções220 preserva piso, paleta, head e exceção antiga de remoção', async () => {
      const owner = randomUUID(),
        item = randomUUID(),
        paletteOwner = randomUUID(),
        studioItem = randomUUID()
      const { subjectKind: _kind, ...legacy } = row(owner, owner, 'adult_account', 'pinta', item)
      await db()
        .insert(creations)
        .values({ ...legacy, causalSha256: 'c'.repeat(64), layoutRevision: 7n })
      expect(
        await db()
          .select()
          .from(creationInventoryFloors)
          .where(eq(creationInventoryFloors.userId, owner)),
      ).toMatchObject([{ graphEpoch: 1n, requiredVersion: 7 }])
      expect(await db().select().from(creations).where(eq(creations.userId, owner))).toMatchObject([
        { causalSha256: null, layoutRevision: null },
      ])
      await db().transaction(async (tx) => {
        await tx.execute(
          sql`select set_config('members.pinta_palette_writer','palette-cas-v1',true)`,
        )
        await tx.execute(
          sql`select set_config('members.studio_sealed_writer','studio-sealed-v1',true)`,
        )
        await tx.insert(creationInventoryFloors).values({
          userId: paletteOwner,
          accountId: paletteOwner,
          audience: 'kids',
          tool: 'pinta',
          requiredVersion: 1,
          paletteGeneration: randomUUID(),
        })
        await tx.insert(creations).values({
          ...legacy,
          id: randomUUID(),
          userId: paletteOwner,
          accountId: paletteOwner,
          audience: 'kids',
          itemId: 'sz-pinta-palettes',
          kind: 'palette-library',
        })
        await tx.insert(studioSealedHeads).values({
          userId: paletteOwner,
          accountId: paletteOwner,
          audience: 'kids',
          itemId: studioItem,
          generation: randomUUID(),
        })
      })
      const paletteWrite = await failure(() =>
        db()
          .update(creations)
          .set({ name: 'Writer semprotocolo' })
          .where(eq(creations.userId, paletteOwner)),
      )
      expect(causes(paletteWrite)).toContain('Pinta palette requires a verified writer')
      const generationWrite = await failure(() =>
        db()
          .update(creationInventoryFloors)
          .set({ paletteGeneration: null })
          .where(eq(creationInventoryFloors.userId, paletteOwner)),
      )
      expect(causes(generationWrite)).toContain('Pinta palette generation is permanent')
      const studioWrite = await failure(() =>
        db()
          .insert(creations)
          .values({
            ...legacy,
            id: randomUUID(),
            userId: paletteOwner,
            accountId: paletteOwner,
            audience: 'kids',
            tool: 'studio',
            itemId: studioItem,
          }),
      )
      expect(causes(studioWrite)).toContain('Studio write requires a verified writer')
      const headDelete = await failure(() =>
        db().delete(studioSealedHeads).where(eq(studioSealedHeads.userId, paletteOwner)),
      )
      expect(causes(headDelete)).toContain('Sealed Studio authority is permanent')
      await db().insert(accountDeletionFences).values({ accountId: paletteOwner, createdAt: at })
      await db().delete(studioSealedHeads).where(eq(studioSealedHeads.userId, paletteOwner))
      expect(
        await db()
          .select()
          .from(studioSealedHeads)
          .where(eq(studioSealedHeads.userId, paletteOwner)),
      ).toEqual([])
    })
  },
)
