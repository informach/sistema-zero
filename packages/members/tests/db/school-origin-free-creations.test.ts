/**
 * Revisão do C3, no PostgreSQL real: o perfil que a família assumiu da escola (origem institucional)
 * não tem gravador canônico das ferramentas livres montado. Os gravadores V1 (Estúdio, Pinta e Molda
 * pelo índice das criações, e o grafo causal do Pinta) recusam com o código tipado antes de gravar,
 * em vez de cair na cerca da 0285 (500). O perfil da família e o namespace adulto seguem como antes.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { InstitutionalLearnerStorageIdentitySchema } from '@sistemazero/core/learning-identity'
import { SchoolOriginCreationsClosedError } from '../../src/domain/creations/creation.errors'
import { DrizzleCreationSourceModeReader } from '../../src/infrastructure/persistence/drizzle/creation-source-control'
import { DrizzleCreationsRepository } from '../../src/infrastructure/persistence/drizzle/creations.repository'
import { institutionalProfileProvenance } from '../../src/infrastructure/persistence/drizzle/institutional-profile-provenance'
import { lockLegacyPinta } from '../../src/infrastructure/persistence/drizzle/pinta-causal-sql-runtime'
import { canonicalLearnerProfiles } from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const birth = '2026-12-05T12:00:00.123456Z'
const LIMITS = { maxItemBytes: 40 * 1024 * 1024, maxTotalBytes: 100_000, maxItemsPerTool: 3 }

/** O erro de uma promessa, ou `null` (nunca `expect(promise).rejects` com o postgres.js). */
async function rejection(work: PromiseLike<unknown>) {
  try {
    await work
    return null
  } catch (error) {
    return error
  }
}

describe.skipIf(!accessRightsDatabaseUrl)(
  'revisão do C3: ferramentas livres do perfil assumido da escola',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
    }, 60000)
    afterAll(async () => {
      await database?.close()
    })
    /** O registro canônico de origem institucional; o gatilho da 0285 grava o marcador. */
    async function institutional() {
      const profileId = randomUUID()
      const identity = InstitutionalLearnerStorageIdentitySchema.parse({
        kind: 'learner_profile',
        profileId,
        creatorAccountSnapshotId: null,
        provenance: {
          kind: 'institution',
          institutionId: randomUUID(),
          registrationId: randomUUID(),
        },
      })
      await database.connection.db.insert(canonicalLearnerProfiles).values({
        profileId,
        creatorAccountSnapshotId: null,
        ...institutionalProfileProvenance(identity, birth),
        createdAt: new Date(),
      })
      return profileId
    }
    const upload = (userId: string, accountId: string) => ({
      userId,
      accountId,
      tool: 'studio' as const,
      formatVersion: 2,
      itemId: 'jogo-de-casa',
      name: 'Nave',
      kind: 'classic',
      itemUpdatedAt: new Date('2026-12-05T12:00:00.000Z'),
      bytes: 100,
      thumb: null,
      now: new Date('2026-12-05T12:00:00.000Z'),
      limits: LIMITS,
    })
    async function rows(userId: string) {
      const sql = database.connection.sql
      const [counted] = await sql`select
        (select count(*) from members.creations where user_id=${userId} and audience='kids')::int as creations,
        (select count(*) from members.creation_inventory_floors where user_id=${userId} and audience='kids')::int as floors,
        (select count(*) from members.pinta_causal_units where user_id=${userId} and audience='kids')::int as units,
        (select origin from members.creation_profile_origins where profile_id=${userId}) as origin`
      return counted
    }

    test('o índice das criações recusa o perfil de origem da escola com o código, sem gravar nada', async () => {
      const profileId = await institutional(),
        family = randomUUID()
      const kids = new DrizzleCreationsRepository(database.connection.db)
      expect(await rejection(kids.reserveUpload(upload(profileId, family)))).toBeInstanceOf(
        SchoolOriginCreationsClosedError,
      )
      expect(
        await rejection(
          kids.commit({ ...upload(profileId, family), revision: 1, storageRef: 'r2' }),
        ),
      ).toBeInstanceOf(SchoolOriginCreationsClosedError)
      expect(await rows(profileId)).toEqual({
        creations: 0,
        floors: 0,
        units: 0,
        origin: 'institutional',
      })
      // O namespace adulto com o mesmo UUID continua separado e grava.
      const adult = new DrizzleCreationsRepository(database.connection.db, 'adult')
      expect(await adult.reserveUpload(upload(profileId, profileId))).toMatchObject({ ok: true })
    })

    test('o grafo causal do Pinta recusa antes de gravar; a cerca do banco nunca chega a disparar', async () => {
      const profileId = await institutional()
      const error = await rejection(
        database.connection.db.transaction((tx) =>
          lockLegacyPinta(tx, { userId: profileId, accountId: randomUUID(), audience: 'kids' }),
        ),
      )
      expect(error).toBeInstanceOf(SchoolOriginCreationsClosedError)
      expect(await rows(profileId)).toMatchObject({ units: 0, origin: 'institutional' })
    })

    test('o perfil criado pela família segue gravando pelo V1, como antes', async () => {
      const profileId = randomUUID(),
        family = randomUUID()
      const kids = new DrizzleCreationsRepository(database.connection.db)
      expect(await kids.reserveUpload(upload(profileId, family))).toMatchObject({
        ok: true,
        revision: 1,
      })
      expect(await rows(profileId)).toMatchObject({ creations: 1, origin: 'legacy_file_write' })
      await database.connection.db.transaction((tx) =>
        lockLegacyPinta(tx, { userId: profileId, accountId: family, audience: 'kids' }),
      )
    })

    test('a fonte global das criações num banco novo é a antiga (o tablet do perfil da família fecha)', async () => {
      expect(await new DrizzleCreationSourceModeReader(database.connection.db).mode()).toBe(
        'legacy',
      )
    })
  },
)
