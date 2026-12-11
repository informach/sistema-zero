import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { emptyPensaBoard } from '@sistemazero/core/pensa'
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

    type Pair = { sourceProfileId: string; targetProfileId: string }
    const consentHash = 'c'.repeat(64)
    const applyRequest = (
      runId: string,
      pair: Pair,
      inventoryHash: string,
      choices: Record<string, 'school' | 'family'> = {},
    ) => ({
      purpose: 'profile_merge_peer_v1' as const,
      action: 'apply' as const,
      peer: 'members' as const,
      runId,
      pair,
      consentHash,
      inventoryHash,
      choices,
    })
    const revertRequest = (runId: string, pair: Pair) => ({
      purpose: 'profile_merge_peer_v1' as const,
      action: 'revert' as const,
      peer: 'members' as const,
      runId,
      pair,
      consentHash,
    })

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

    test('quadros manuais Pensa são contados como retidos e conservam geração e versões na junção e volta', async () => {
      await enterCanonicalCreationSource(database.connection)
      const school = await schoolProfile()
      const family = await familyProfile()
      const pair = { sourceProfileId: school.profileId, targetProfileId: family.profileId }
      const boardId = randomUUID(),
        requestId = randomUUID(),
        runId = randomUUID()
      const generation = '2026-11-01T10:00:00.123456Z'
      const document = { ...emptyPensaBoard(), title: 'Ideias de jogo' }
      await sql()`insert into members.pensa_boards
        (id, subject_kind, subject_id, subject_generation, title, revision, request_id, document, updated_at)
        values (${boardId}, 'learner_profile', ${school.profileId}, ${generation}, 'Ideias de jogo', 2,
          ${requestId}, ${JSON.stringify(document)}::jsonb, now())`
      for (const revision of [1, 2])
        await sql()`insert into members.pensa_board_versions
        (board_id, revision, base_revision, request_id, document, created_at)
        values (${boardId}, ${revision}, ${revision - 1}, ${randomUUID()}, ${JSON.stringify({ ...document, title: `Ideias ${revision}` })}::jsonb, now())`
      const snapshot = async () => ({
        board: await sql()`select * from members.pensa_boards where id = ${boardId}`,
        versions:
          await sql()`select * from members.pensa_board_versions where board_id = ${boardId} order by revision`,
      })
      const before = await snapshot()
      const preview = await repository().preview(runId, pair, family.target)
      expect(preview.kept.pensa).toBe(1)
      const receipt = await repository().apply(
        applyRequest(runId, pair, preview.inventoryHash),
        family.target,
        new Set(),
        () => {},
      )
      expect(receipt.kept.pensa).toBe(1)
      expect(await snapshot()).toEqual(before)
      const back = await repository().revert(revertRequest(runId, pair), family.target, () => {})
      expect(back.moved.pensa_boards).toBeUndefined()
      expect(await snapshot()).toEqual(before)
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

    test('a aula com a escolha "Escola" troca sem quicar, e a volta desfaz a troca inteira', async () => {
      await enterCanonicalCreationSource(database.connection)
      const school = await schoolProfile()
      const family = await familyProfile()
      const S = school.profileId
      const F = family.profileId
      const creator = family.target.creatorAccountId
      const pair = { sourceProfileId: S, targetProfileId: F }
      const lesson = randomUUID(),
        course = randomUUID(),
        block = randomUUID()
      const ids = {
        schoolDone: randomUUID(),
        familyDone: randomUUID(),
        schoolTry: randomUUID(),
        familyTry: randomUUID(),
      }
      await sql()`insert into members.lesson_completions (id, user_id, subject_kind, lesson_id, course_id, completed_at)
        values (${ids.schoolDone}, ${S}, 'learner_profile', ${lesson}, ${course}, ${'2026-11-20T10:00:00.000Z'}::timestamptz),
          (${ids.familyDone}, ${F}, 'learner_profile', ${lesson}, ${course}, ${'2025-06-01T10:00:00.000Z'}::timestamptz)`
      await sql()`insert into members.learning_attempts (id, user_id, subject_kind, account_id, lesson_id, block_id, revision, answers, hints_used, result, created_at)
        values (${ids.schoolTry}, ${S}, 'learner_profile', null, ${lesson}, ${block}, 'r1', '{}'::jsonb, 0, '{}'::jsonb, now()),
          (${ids.familyTry}, ${F}, 'learner_profile', ${creator}, ${lesson}, ${block}, 'r1', '{}'::jsonb, 0, '{}'::jsonb, now())`
      const owners = async () => {
        const found = await sql()<{ id: string; owner: string; account: string | null }[]>`
          select id::text as id, user_id::text as owner, null::text as account from members.lesson_completions where id in (${ids.schoolDone}, ${ids.familyDone})
          union all
          select id::text, user_id::text, account_id::text from members.learning_attempts where id in (${ids.schoolTry}, ${ids.familyTry})`
        return Object.fromEntries(found.map((row) => [row.id, [row.owner, row.account]]))
      }

      const runId = randomUUID()
      const preview = await repository().preview(runId, pair, family.target)
      const item = `members:lesson:${lesson}`
      expect(preview.items.map((entry) => entry.key)).toEqual([item])
      const receipt = await repository().apply(
        applyRequest(runId, pair, preview.inventoryHash, { [item]: 'school' }),
        family.target,
        new Set(),
        () => {},
      )
      // O de S foi para F e o de F para S; a tentativa sem chave não voltou para S (o quique).
      expect(await owners()).toEqual({
        [ids.schoolDone]: [F, null],
        [ids.familyDone]: [S, null],
        [ids.schoolTry]: [F, creator],
        [ids.familyTry]: [S, null],
      })
      expect([receipt.moved.lesson_completions, receipt.swapped.lesson_completions]).toEqual([1, 1])
      expect([receipt.moved.learning_attempts, receipt.swapped.learning_attempts]).toEqual([1, 1])

      // A volta desfaz a troca toda, sem colidir e sem preservar nada (ninguém mexeu depois).
      const back = await repository().revert(revertRequest(runId, pair), family.target, () => {})
      expect(await owners()).toEqual({
        [ids.schoolDone]: [S, null],
        [ids.familyDone]: [F, null],
        [ids.schoolTry]: [S, null],
        [ids.familyTry]: [F, creator],
      })
      expect(Object.keys(back.preserved)).toEqual([])
      expect(back.moved.lesson_completions).toBe(3)
    }, 120_000)

    test('o rascunho "Escola" vira revisão nova em F; a volta restaura sem rebobinar a reserva; a cópia vira lápide', async () => {
      await enterCanonicalCreationSource(database.connection)
      const school = await schoolProfile()
      const family = await familyProfile()
      const S = school.profileId
      const F = family.profileId
      const creator = family.target.creatorAccountId
      const pair = { sourceProfileId: S, targetProfileId: F }
      const [generation] = await sql()<
        { at: string }[]
      >`select to_char(auth_created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as at
        from members.creation_subject_generations where subject_kind = 'learner_profile' and subject_id = ${S}`
      if (!generation) throw new Error('O perfil da escola não tem a âncora das criações.')
      const lessonKey = (gen: string, profile: string, tool: string, block: string, rev: number) =>
        `subject-lesson-creations/v1/learner_profile/${gen}/creations/${profile}/${tool}/${block}/${rev}.json.gz`
      const familyGeneration = '2025-02-03T04:05:06.123456Z'
      const drawing = randomUUID(),
        model = randomUUID(),
        familyRow = randomUUID()
      const row = (
        id: string,
        subject: string,
        owner: string | null,
        tool: string,
        item: string,
        revision: number,
        reserved: number,
        ref: string,
      ) => sql()`insert into members.learning_creations
          (id, subject_kind, subject_id, creator_account_snapshot_id, audience, tool, item_id, name, kind, item_updated_at,
           revision, last_reserved_revision, bytes, storage_ref, created_at, synced_at)
          values (${id}, 'learner_profile', ${subject}, ${owner}, 'kids', ${tool}, ${item}, 'Rascunho', 'lesson', now(),
           ${revision}, ${reserved}, 40, ${ref}, now(), now())`
      await row(
        randomUUID(),
        S,
        null,
        'lesson-pinta',
        drawing,
        2,
        2,
        lessonKey(generation.at, S, 'lesson-pinta', drawing, 2),
      )
      await row(
        randomUUID(),
        S,
        null,
        'lesson-molda',
        model,
        1,
        1,
        lessonKey(generation.at, S, 'lesson-molda', model, 1),
      )
      const familyRef = lessonKey(familyGeneration, F, 'lesson-pinta', drawing, 3)
      await row(familyRow, F, creator, 'lesson-pinta', drawing, 3, 4, familyRef)

      const runId = randomUUID()
      const preview = await repository().preview(runId, pair, family.target)
      const item = `members:creation:lesson-pinta.${drawing}`
      expect(preview.items.map((entry) => entry.key)).toEqual([item])
      expect(preview.moves.learning_creations).toBe(1)
      const choices = { [item]: 'school' as const }
      const plan = await repository().objectPlan(pair, family.target, choices)
      // A revisão nova de F passa da reserva dele (4): 5.
      expect(plan.map((object) => object.targetKey).sort()).toEqual(
        [
          lessonKey(familyGeneration, F, 'lesson-molda', model, 1),
          lessonKey(familyGeneration, F, 'lesson-pinta', drawing, 5),
        ].sort(),
      )
      const receipt = await repository().apply(
        applyRequest(runId, pair, preview.inventoryHash, choices),
        family.target,
        new Set(plan.map((object) => object.targetKey)),
        () => {},
      )
      expect(receipt.moved.learning_creations).toBe(1)
      expect(receipt.swapped.learning_creations).toBe(1)
      const read = async () => {
        const found = await sql()<
          {
            tool: string
            revision: number
            reserved: number
            ref: string
            provenance: string
            deleted: boolean
          }[]
        >`select tool::text as tool, revision, last_reserved_revision as reserved, storage_ref as ref, provenance,
            deleted_at is not null as deleted
          from members.learning_creations where subject_id = ${F} order by tool`
        return found.map((entry) => ({ ...entry }))
      }
      expect(await read()).toEqual([
        {
          tool: 'lesson-molda',
          revision: 1,
          reserved: 1,
          ref: lessonKey(familyGeneration, F, 'lesson-molda', model, 1),
          provenance: 'profile_merge',
          deleted: false,
        },
        {
          tool: 'lesson-pinta',
          revision: 5,
          reserved: 5,
          ref: lessonKey(familyGeneration, F, 'lesson-pinta', drawing, 5),
          provenance: 'native_intent',
          deleted: false,
        },
      ])

      await repository().revert(revertRequest(runId, pair), family.target, () => {})
      // O rascunho de F volta à revisão 3, mas a reserva fica em 5: a próxima gravação é a 6.
      expect(await read()).toEqual([
        {
          tool: 'lesson-molda',
          revision: 1,
          reserved: 1,
          ref: lessonKey(familyGeneration, F, 'lesson-molda', model, 1),
          provenance: 'profile_merge',
          deleted: true,
        },
        {
          tool: 'lesson-pinta',
          revision: 3,
          reserved: 5,
          ref: familyRef,
          provenance: 'native_intent',
          deleted: false,
        },
      ])
    }, 120_000)

    test('moedas: o gasto da peça que F já tem fica em S; o saldo passa sem cunhar; F sem gamificação ganha um perfil novo', async () => {
      await enterCanonicalCreationSource(database.connection)
      const school = await schoolProfile()
      const family = await familyProfile()
      const S = school.profileId
      const F = family.profileId
      const pair = { sourceProfileId: S, targetProfileId: F }
      const coin = (source: string, id: string, amount: number, after: number) =>
        sql()`insert into members.coin_events (id, user_id, audience, source_type, source_id, amount, balance_after, created_at)
          values (${randomUUID()}, ${S}, 'kids', ${source}, ${id}, ${amount}, ${after}, now())`
      await coin('lesson_complete', randomUUID(), 50, 50)
      await coin('spend_cosmetic', `avatar-buy-v3:${S}:chapeu`, -20, 30)
      await coin('spend_cosmetic', `avatar-buy-v3:${S}:capa`, -10, 20)
      const part = (owner: string, partId: string) =>
        sql()`insert into members.avatar_inventory (id, user_id, audience, part_id, acquired_at)
          values (${randomUUID()}, ${owner}, 'kids', ${partId}, now())`
      await part(S, 'chapeu')
      await part(S, 'capa')
      await part(F, 'chapeu')
      await sql()`insert into members.gamification_profiles
        (id, user_id, audience, account_id, institution_origin_sha256, xp, coin_balance, lifetime_coins_earned, streak_current, created_at, updated_at)
        values (${randomUUID()}, ${S}, 'kids', null, ${school.hash}, 0, 20, 50, 3, now(), now())`
      const totals = async () => {
        const found = await sql()<
          { owner: string; coins: number; lifetime: number; streak: number }[]
        >`
          select user_id::text as owner, coin_balance as coins, lifetime_coins_earned as lifetime, streak_current as streak
          from members.gamification_profiles where user_id in (${S}, ${F}) and audience = 'kids' order by user_id = ${S}`
        return found.map((row) => ({ ...row }))
      }

      const runId = randomUUID()
      const preview = await repository().preview(runId, pair, family.target)
      // O ganho e o gasto da capa vão (a capa vai); o gasto do chapéu fica com o chapéu em S.
      expect(preview.moves.coin_events).toBe(2)
      expect(preview.kept.coin_events).toBe(1)
      expect(preview.kept.avatar_inventory).toBe(1)
      await repository().apply(
        applyRequest(runId, pair, preview.inventoryHash),
        family.target,
        new Set(),
        () => {},
      )
      // Os eventos somam 40 em F, mas S só tinha 20 (gastou 20 no chapéu repetido): passam 20.
      // F ganhou um perfil novo, com a sequência de S e os totais pela soma.
      expect(await totals()).toEqual([
        { owner: F, coins: 20, lifetime: 50, streak: 3 },
        { owner: S, coins: 0, lifetime: 0, streak: 3 },
      ])
      const [spent] = await sql()<
        { owner: string }[]
      >`select user_id::text as owner from members.coin_events
        where source_id = ${`avatar-buy-v3:${S}:chapeu`}`
      expect(spent?.owner).toBe(S)
      expect(await repository().isMergedAway(S)).toBe(true)
      expect(await repository().isMergedAway(F)).toBe(false)

      await repository().revert(revertRequest(runId, pair), family.target, () => {})
      // Os totais voltam pelo livro; o perfil novo de F fica (vazio), o de S volta ao de antes.
      expect(await totals()).toEqual([
        { owner: F, coins: 0, lifetime: 0, streak: 3 },
        { owner: S, coins: 20, lifetime: 50, streak: 3 },
      ])
      const [events] = await sql()<
        { n: number }[]
      >`select count(*)::int as n from members.coin_events where user_id = ${S}`
      expect(events?.n).toBe(3)
      expect(await repository().isMergedAway(S)).toBe(false)
    }, 120_000)

    test('duas aplicações da mesma junção ao mesmo tempo: uma aplica, a outra devolve o recibo dela', async () => {
      await enterCanonicalCreationSource(database.connection)
      const school = await schoolProfile()
      const family = await familyProfile()
      const pair = { sourceProfileId: school.profileId, targetProfileId: family.profileId }
      await xp(school.profileId, randomUUID(), 15)
      const runId = randomUUID()
      const preview = await repository().preview(runId, pair, family.target)
      const request = applyRequest(runId, pair, preview.inventoryHash)
      const both = await Promise.all([
        repository().apply(request, family.target, new Set(), () => {}),
        repository().apply(request, family.target, new Set(), () => {}),
      ])
      expect(both.map((receipt) => receipt.replay).sort()).toEqual([false, true])
      expect(both[0]?.receiptHash).toBe(both[1]?.receiptHash)
      const [moved] = await sql()<
        { n: number }[]
      >`select count(*)::int as n from members.xp_events where user_id = ${family.profileId}`
      expect(moved?.n).toBe(1)

      // A volta repetida também devolve o recibo gravado.
      const first = await repository().revert(revertRequest(runId, pair), family.target, () => {})
      const again = await repository().revert(revertRequest(runId, pair), family.target, () => {})
      expect([first.replay, again.replay]).toEqual([false, true])
      expect(again.receiptHash).toBe(first.receiptHash)
      // Aplicar o que já voltou é mudança, nunca a repetição da aplicação.
      expect(
        await repository()
          .apply(request, family.target, new Set(), () => {})
          .catch((caught: unknown) => caught),
      ).toBeInstanceOf(ProfileMergeChangedError)
    }, 120_000)
  },
)
