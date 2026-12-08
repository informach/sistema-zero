import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { SchoolLearningAdmissionService } from '../../src/application/school-access/school-learning-admission.service'
import {
  ProfileMergeChangedError,
  ProfileMergeCreationSourceRequiredError,
  ProfileMergeTargetNotReadyError,
} from '../../src/domain/profile-merge/errors'
import { DrizzleProfileMergeRepository } from '../../src/infrastructure/persistence/drizzle/profile-merge.repository'
import { DrizzleSchoolLearningAdmissionRepository } from '../../src/infrastructure/persistence/drizzle/school-learning-admission.repository'
import { createSchoolLearningExecutionRequest } from '../../src/interfaces/http/school-learning-execution-request'
import { enterCanonicalCreationSource } from '../support/creation-source-mode-fixture'
import { insertCreationSubjectGenerationFixture } from '../support/creation-subject-generation-fixture'
import { schoolExecutionRequestFixture } from '../support/school-execution-request-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Lote M do Sistema Zero Escola no PostgreSQL real: o motor da junção no Members. A fonte fora de
 * `canonical` recusa com o erro tipado; F sem a âncora recusa; em `canonical`, os eventos de XP de
 * S que F não tem vão para F e o total de F soma exatamente o que foi; o que F já ganhou fica em
 * S; a tentativa da Biblioteca Escolar vai para F com a origem da escola; o inventário que mudou
 * recusa; repetir devolve o recibo; a volta desfaz pelo livro e preserva o que F mudou depois.
 *
 * Rodar: `ACCESS_RIGHTS_TEST_DATABASE_URL=postgres://postgres:postgres@127.0.0.1:15491/sistemazero
 * bun test ./tests/db/profile-merge.test.ts` (cria e apaga um banco novo).
 */
describe.skipIf(!accessRightsDatabaseUrl)(
  'a junção do perfil da escola no Members (PostgreSQL)',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const sql = () => database.connection.sql
    beforeAll(async () => {
      database = await openAccessRightsDatabase(accessRightsDatabaseUrl)
    }, 120_000)
    afterAll(async () => {
      await database?.close()
    }, 30_000)

    async function schoolProfile() {
      const f = schoolExecutionRequestFixture()
      await new SchoolLearningAdmissionService({
        seats: { covers: async () => ({ grantIds: [randomUUID()], validUntil: null }) },
        store: new DrizzleSchoolLearningAdmissionRepository(
          database.connection.db,
          f.options.clock,
        ),
      }).prepare(createSchoolLearningExecutionRequest(f.options))
      const [row] = await sql()<{ hash: string }[]>`select institution_origin_sha256 as hash
      from members.canonical_learner_profiles where profile_id = ${f.profileId}`
      if (!row?.hash) throw new Error('O perfil da escola não foi admitido.')
      return { profileId: f.profileId, hash: row.hash }
    }

    async function familyProfile(ready = true) {
      const profileId = randomUUID(),
        creator = randomUUID(),
        at = new Date('2025-02-03T04:05:06.123Z')
      await sql()`insert into members.canonical_learner_profiles (profile_id, creator_account_snapshot_id, created_at)
      values (${profileId}, ${creator}, ${at.toISOString()})`
      if (ready)
        await insertCreationSubjectGenerationFixture(database.connection.db, {
          identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: creator },
          authCreatedAtUTC6: '2025-02-03T04:05:06.123456Z',
          acceptedAt: at,
        })
      return {
        profileId,
        target: { creatorAccountId: creator, familyId: null, createdAt: at.toISOString() },
      }
    }

    async function xp(userId: string, sourceId: string, amount: number) {
      await sql()`insert into members.xp_events (id, user_id, audience, source_type, source_id, amount, created_at)
      values (${randomUUID()}, ${userId}, 'kids', 'lesson_complete', ${sourceId}, ${amount}, now())`
    }

    async function gamification(
      userId: string,
      xpTotal: number,
      school: { hash: string } | null,
      creator: string | null,
    ) {
      await sql()`insert into members.gamification_profiles (id, user_id, audience, account_id, institution_origin_sha256, xp, created_at, updated_at)
      values (${randomUUID()}, ${userId}, 'kids', ${creator}, ${school?.hash ?? null}, ${xpTotal}, now(), now())`
    }

    const repository = () => new DrizzleProfileMergeRepository(database.connection.db)

    test('com a fonte fora de canonical, a prévia recusa com o erro tipado', async () => {
      const school = await schoolProfile()
      const family = await familyProfile()
      const error = await repository()
        .preview(
          randomUUID(),
          { sourceProfileId: school.profileId, targetProfileId: family.profileId },
          family.target,
        )
        .catch((caught) => caught)
      expect(error).toBeInstanceOf(ProfileMergeCreationSourceRequiredError)
    }, 60_000)

    test('em canonical: move sem recompensa dupla, repete, recusa o que mudou e volta', async () => {
      await enterCanonicalCreationSource(database.connection)
      const school = await schoolProfile()
      const family = await familyProfile()
      const pair = { sourceProfileId: school.profileId, targetProfileId: family.profileId }
      const shared = randomUUID(),
        only = randomUUID()
      await xp(school.profileId, only, 30)
      await xp(school.profileId, shared, 20)
      await xp(family.profileId, shared, 20)
      await gamification(school.profileId, 50, school, null)
      await gamification(family.profileId, 20, null, family.target.creatorAccountId)

      // F sem a âncora: não está pronto.
      const notReady = await familyProfile(false)
      expect(
        await repository()
          .preview(
            randomUUID(),
            { sourceProfileId: school.profileId, targetProfileId: notReady.profileId },
            notReady.target,
          )
          .catch((caught) => caught),
      ).toBeInstanceOf(ProfileMergeTargetNotReadyError)

      const runId = randomUUID()
      const preview = await repository().preview(runId, pair, family.target)
      expect(preview.moves.xp_events).toBe(1)
      expect(preview.kept.xp_events).toBe(1)

      const request = {
        purpose: 'profile_merge_peer_v1' as const,
        action: 'apply' as const,
        peer: 'members' as const,
        runId,
        pair,
        consentHash: 'c'.repeat(64),
        inventoryHash: preview.inventoryHash,
        choices: {},
      }
      // O inventário de outra prévia recusa sem mudar nada.
      expect(
        await repository()
          .apply({ ...request, inventoryHash: 'f'.repeat(64) }, family.target, new Set(), () => {})
          .catch((caught) => caught),
      ).toBeInstanceOf(ProfileMergeChangedError)

      const receipt = await repository().apply(request, family.target, new Set(), () => {})
      expect(receipt.moved.xp_events).toBe(1)
      expect(receipt.kept.xp_events).toBe(1)
      const [totals] = await sql()<{ family: number; school: number }[]>`select
      (select xp from members.gamification_profiles where user_id = ${family.profileId} and audience = 'kids') as family,
      (select xp from members.gamification_profiles where user_id = ${school.profileId} and audience = 'kids') as school`
      expect(totals).toEqual({ family: 50, school: 20 })
      const [moved] = await sql()<{ n: number }[]>`select count(*)::int as n from members.xp_events
      where user_id = ${family.profileId} and source_id = ${only}`
      expect(moved?.n).toBe(1)

      // Repetir devolve o recibo gravado.
      const replay = await repository().apply(request, family.target, new Set(), () => {})
      expect(replay.replay).toBe(true)
      expect(replay.receiptHash).toBe(receipt.receiptHash)

      // A volta: o evento movido volta a S e os totais voltam.
      const back = await repository().revert(
        {
          purpose: 'profile_merge_peer_v1',
          action: 'revert',
          peer: 'members',
          runId,
          pair,
          consentHash: 'c'.repeat(64),
        },
        family.target,
        () => {},
      )
      expect(back.moved.xp_events).toBe(1)
      const [after] = await sql()<{ family: number; school: number; events: number }[]>`select
      (select xp from members.gamification_profiles where user_id = ${family.profileId} and audience = 'kids') as family,
      (select xp from members.gamification_profiles where user_id = ${school.profileId} and audience = 'kids') as school,
      (select count(*)::int from members.xp_events where user_id = ${school.profileId}) as events`
      expect(after).toEqual({ family: 20, school: 50, events: 2 })
    }, 120_000)

    test('a volta sem aplicação (a resposta perdida antes de aplicar) não muda nada', async () => {
      await enterCanonicalCreationSource(database.connection)
      const school = await schoolProfile()
      const family = await familyProfile()
      const receipt = await repository().revert(
        {
          purpose: 'profile_merge_peer_v1',
          action: 'revert',
          peer: 'members',
          runId: randomUUID(),
          pair: { sourceProfileId: school.profileId, targetProfileId: family.profileId },
          consentHash: 'd'.repeat(64),
        },
        family.target,
        () => {},
      )
      expect(receipt.moved).toEqual({})
    }, 60_000)

    test('o Pinta livre e o Estúdio selado de S vão para F com as chaves de F; a volta põe lápide', async () => {
      await enterCanonicalCreationSource(database.connection)
      const school = await schoolProfile()
      const family = await familyProfile()
      const pair = { sourceProfileId: school.profileId, targetProfileId: family.profileId }
      const S = school.profileId
      const F = family.profileId
      const drawing = randomUUID(),
        game = randomUUID(),
        op = randomUUID(),
        nonce = randomUUID(),
        generation = randomUUID()
      const unitKey = `subject-creations/v1/learner_profile/creations/${S}/pinta/${drawing}/units/${op}/1.sealed.gz`
      const sealKey = `subject-creations/v1/learner_profile/creations/${S}/studio/${game}/seals/${nonce}/sealed/project.gz`
      // O grafo do Pinta e o Estúdio selado de S, gravados com os marcadores do gravador verificado.
      await sql().begin(async (tx) => {
        await tx`select set_config('members.pinta_graph_writer','unit-v1',true),
          set_config('members.studio_sealed_writer','studio-sealed-v1',true)`
        await tx`insert into members.learning_creation_inventory_floors
          (subject_kind, subject_id, creator_account_snapshot_id, audience, tool, required_version, graph_epoch, requires_causal_read)
          values ('learner_profile', ${S}, null, 'kids', 'pinta', 1, 4, true)`
        await tx`insert into members.learning_creations
          (id, subject_kind, subject_id, creator_account_snapshot_id, audience, tool, item_id, name, kind, item_updated_at,
           revision, last_reserved_revision, bytes, storage_ref, created_at, synced_at)
          values (${randomUUID()}, 'learner_profile', ${S}, null, 'kids', 'pinta', ${drawing}, 'O farol', 'drawing', now(),
           1, 1, 120, ${unitKey}, now(), now())`
        await tx`insert into members.learning_pinta_causal_units
          (subject_kind, subject_id, creator_account_snapshot_id, audience, op_id, intent_hash, state, expires_at)
          values ('learner_profile', ${S}, null, 'kids', ${op}, ${'d'.repeat(64)}, 'reserved', now() + interval '1 hour')`
        await tx`insert into members.learning_pinta_causal_objects
          (id, subject_kind, subject_id, creator_account_snapshot_id, audience, item_id, object_key, requires_fence, not_before)
          values (${randomUUID()}, 'learner_profile', ${S}, null, 'kids', ${drawing}, ${unitKey}, false, now())`
        await tx`insert into members.learning_studio_sealed_heads
          (subject_kind, subject_id, creator_account_snapshot_id, audience, item_id, generation)
          values ('learner_profile', ${S}, null, 'kids', ${game}, ${generation})`
        await tx`insert into members.learning_creations
          (id, subject_kind, subject_id, creator_account_snapshot_id, audience, tool, item_id, name, kind, item_updated_at,
           revision, last_reserved_revision, bytes, storage_ref, created_at, synced_at)
          values (${randomUUID()}, 'learner_profile', ${S}, null, 'kids', 'studio', ${game}, 'A corrida', 'game', now(),
           1, 1, 200, ${sealKey}, now(), now())`
        await tx`insert into members.learning_studio_sealed_objects
          (id, subject_kind, subject_id, creator_account_snapshot_id, audience, item_id, object_key, part_nonce, not_before)
          values (${randomUUID()}, 'learner_profile', ${S}, null, 'kids', ${game}, ${sealKey}, ${nonce}, now())`
      })
      const runId = randomUUID()
      const preview = await repository().preview(runId, pair, family.target)
      // Nada disso fica mais "guardado no perfil da escola".
      expect(preview.moves.learning_creations).toBe(2)
      expect(preview.kept.learning_creations_pinta === undefined).toBe(true)
      const plan = await repository().objectPlan(pair, family.target, {})
      const toF = (key: string) => key.replace(`/creations/${S}/`, `/creations/${F}/`)
      expect(plan.map((object) => object.targetKey).sort()).toEqual(
        [toF(unitKey), toF(sealKey)].sort(),
      )
      const receipt = await repository().apply(
        {
          purpose: 'profile_merge_peer_v1',
          action: 'apply',
          peer: 'members',
          runId,
          pair,
          consentHash: 'c'.repeat(64),
          inventoryHash: preview.inventoryHash,
          choices: {},
        },
        family.target,
        new Set(plan.map((object) => object.targetKey)),
        () => {},
      )
      expect(receipt.moved.learning_creations).toBe(2)
      const copied = await sql()<
        { tool: string; storage_ref: string; provenance: string; run: string }[]
      >`select tool::text as tool, storage_ref, provenance, profile_merge_run_id::text as run
        from members.learning_creations where subject_id = ${F} order by tool`
      expect(copied.map((row) => [row.tool, row.provenance, row.run])).toEqual([
        ['pinta', 'profile_merge', runId],
        ['studio', 'profile_merge', runId],
      ])
      expect(copied.every((row) => row.storage_ref.includes(`/creations/${F}/`))).toBe(true)
      const [head] = await sql()<{ generation: string }[]>`select generation::text as generation
        from members.learning_studio_sealed_heads where subject_id = ${F} and item_id = ${game}`
      expect(head?.generation).toBe(generation)
      const [unit] = await sql()<
        { state: string }[]
      >`select state from members.learning_pinta_causal_units
        where subject_id = ${F} and op_id = ${op}`
      expect(unit?.state).toBe('expired')
      // F não tinha o Pinta: o piso de S vai inteiro (a época e a leitura causal).
      const [floor] = await sql()<
        { epoch: string; causal: boolean }[]
      >`select graph_epoch::text as epoch,
        requires_causal_read as causal from members.learning_creation_inventory_floors where subject_id = ${F} and tool = 'pinta'`
      expect(floor?.epoch).toBe('4')
      expect(floor?.causal).toBe(true)
      const queued = await sql()<
        { object_key: string }[]
      >`select object_key from members.learning_pinta_causal_objects
        where subject_id = ${F} union all select object_key from members.learning_studio_sealed_objects where subject_id = ${F}`
      expect(queued.length).toBe(2)
      expect(queued.every((row) => row.object_key.includes(`/creations/${F}/`))).toBe(true)

      await repository().revert(
        {
          purpose: 'profile_merge_peer_v1',
          action: 'revert',
          peer: 'members',
          runId,
          pair,
          consentHash: 'c'.repeat(64),
        },
        family.target,
        () => {},
      )
      const [tombs] = await sql()<
        { n: number }[]
      >`select count(*)::int as n from members.learning_creations
        where subject_id = ${F} and deleted_at is not null`
      expect(tombs?.n).toBe(2)
      // A volta muda o grafo de F de novo: uma época nova.
      const [after] = await sql()<{ epoch: string }[]>`select graph_epoch::text as epoch
        from members.learning_creation_inventory_floors where subject_id = ${F} and tool = 'pinta'`
      expect(after?.epoch).toBe('5')
    }, 120_000)
  },
)
