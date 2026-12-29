import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ADULT_REMOVAL_RETENTION_POLICIES,
  AdultRemovalPeerRecordSchema,
  canonicalAdultRemovalPeerRecord,
  canonicalAdultRemovalPeerRequest,
  qualifyAdultRemovalPeerDestination,
} from '@sistemazero/core/account-removal/peer'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import { ForbiddenError } from '@sistemazero/core/http'
import { HubModerationDeliveryReceiptSchema } from '@sistemazero/core/hub-moderation-delivery'
import { sha256Hex } from '@sistemazero/core/security'
import { sql } from 'drizzle-orm'
import { DrizzleAdultRemovalPeerRepository } from '../../src/infrastructure/persistence/drizzle/adult-removal-peer.repository'
import { DrizzleCourseRatingRepository } from '../../src/infrastructure/persistence/drizzle/course-rating.repository'
import { hubModerationDeliveryReceipts } from '../../src/infrastructure/persistence/drizzle/hub-moderation-delivery.schema'
import { lockLearningOwner } from '../../src/infrastructure/persistence/drizzle/learning-owner-lock'
import {
  adultRemovalPeerReceipts,
  learningMoldaObjects,
  learningSonoraObjects,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { authorizeStudioTransaction } from '../../src/infrastructure/persistence/drizzle/studio-sealed-write-state'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'
import { insertCreationSubjectGenerationFixture } from '../support/creation-subject-generation-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

// Prova de inventário SQL; o propósito é uma fixture interna, não o aceite Auth real.
const at = Date.parse('2026-12-03T12:00:00.000Z')
describe.skipIf(!accessRightsDatabaseUrl)('inventário adulto das criações por namespace', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    await activateEmptyConversationSourceFixture(database.connection.db, () => new Date(at + 10))
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  })
  async function generation(id: string, kind: 'adult_account' | 'learner_profile') {
    await insertCreationSubjectGenerationFixture(database.connection.db, {
      identity:
        kind === 'adult_account'
          ? { kind, accountId: id }
          : { kind, profileId: id, creatorAccountSnapshotId: id },
      authCreatedAtUTC6: '2026-11-01T12:00:00.123456Z',
      acceptedAt: new Date(at),
    })
  }

  async function purge(accountId: string, operationId: string = randomUUID()) {
    return new DrizzleAdultRemovalPeerRepository(
      database.connection.db,
      () => new Date(at + 10),
    ).purge(
      {
        purpose: 'adult_removal_peer_v2',
        namespace: 'members',
        operationId,
        target: { kind: 'adult_account', accountId },
        expectedPurposeHash: 'a'.repeat(64),
      },
      {
        request: {
          purpose: 'adult_removal_purpose_v2',
          operationId,
          target: { kind: 'adult_account', accountId },
        },
        purposeHash: 'a'.repeat(64),
        checkedAt: new Date(at).toISOString(),
        validUntil: new Date(at + 2000).toISOString(),
        assertCurrent: () => at + 10,
      },
    )
  }

  test('política v6: a criação nova do adulto sai e a destinação fica qualificada; criança de UUID igual permanece', async () => {
    const accountId = randomUUID(),
      db = database.connection.db
    for (const kind of ['adult_account', 'learner_profile'] as const) {
      await generation(accountId, kind)
      const audience = kind === 'adult_account' ? 'adult' : 'kids'
      await db.execute(sql`insert into members.learning_creations
        (id,subject_kind,subject_id,creator_account_snapshot_id,audience,tool,item_id,name,kind,item_updated_at,created_at,synced_at)
        values (${randomUUID()}::uuid,${kind},${accountId}::uuid,${accountId}::uuid,${audience},'pinta','obra','Privado','art',${new Date(at).toISOString()}::timestamptz,${new Date(at).toISOString()}::timestamptz,${new Date(at).toISOString()}::timestamptz)`)
    }
    const receipt = await purge(accountId)
    expect(qualifyAdultRemovalPeerDestination(receipt)).toEqual({ state: 'qualified' })
    expect(receipt.policy).toBe('members-adult-namespace-v10')
    expect(receipt.privateCleanup).toMatchObject({
      state: 'confirmed',
      operationId: receipt.operationId,
      accountId: receipt.target.accountId,
      objectCount: 0,
    })
    expect(receipt.retained.learning_creations).toBe(0)
    expect(receipt.deleted.learning_creations).toBe(1)
    expect(receipt.retained.creation_subject_generations).toBe(1)
    expect(receipt.retained.creation_child_operational_records).toBe(2)
    const rows = await db.execute(
      sql`select subject_kind from members.learning_creations where subject_id=${accountId}::uuid`,
    )
    expect(rows.map((row) => row.subject_kind)).toEqual(['learner_profile'])
    expect(await purge(accountId, receipt.operationId)).toEqual(receipt)
  })

  test('política v6: o Pensa do adulto sai com a retirada agendada; o uso da IA dele sai, o da criança fica', async () => {
    const accountId = randomUUID(),
      child = randomUUID(),
      project = randomUUID(),
      db = database.connection.db,
      now = new Date(at).toISOString()
    await db.execute(
      sql`insert into members.pensa_projects (id,user_id,account_id,audience,kind,name,status,created_at,updated_at) values (${project}::uuid,${accountId}::uuid,${accountId}::uuid,'adult','game','Projeto do adulto','active',${now}::timestamptz,${now}::timestamptz)`,
    )
    await db.execute(
      sql`insert into members.studio_ai_accounts (account_id,updated_at) values (${accountId}::uuid,${now}::timestamptz)`,
    )
    for (const [user, audience] of [
      [accountId, 'adult'],
      [child, 'kids'],
    ] as const)
      await db.execute(
        sql`insert into members.studio_ai_runs (id,audience,account_id,user_id,project_id,purpose,model,source,day,input_bytes,max_output_tokens,max_attempts,estimate_micro_usd,price_caps,privileged,expires_at,created_at) values (${randomUUID()}::uuid,${audience},${accountId}::uuid,${user}::uuid,'projeto','tutor','modelo','platform','2026-12-07',10,100,1,1,'{"prompt":1,"completion":1,"request":0}'::jsonb,false,${now}::timestamptz,${now}::timestamptz)`,
      )
    const receipt = await purge(accountId)
    expect(receipt.deleted.pensa_projects).toBe(1)
    expect(receipt.retained.pensa_projects).toBe(0)
    expect(receipt.deleted.studio_ai_runs).toBe(1)
    expect(receipt.retained.studio_ai_runs).toBe(0)
    expect(
      await db.execute(sql`select id from members.pensa_projects where id=${project}::uuid`),
    ).toHaveLength(0)
    const jobs = await db.execute<{ prefixes: string[] }>(
      sql`select prefixes from members.pensa_deletion_jobs where id=${project}::uuid`,
    )
    expect(jobs[0]?.prefixes.length).toBeGreaterThan(0)
    const runs = await db.execute<{ user_id: string }>(
      sql`select user_id from members.studio_ai_runs where account_id=${accountId}::uuid`,
    )
    expect(runs.map((row) => row.user_id)).toEqual([child])
  }, 30_000)

  test('cerca (002): depois do recibo, a trava do dono e a avaliação recusam o adulto; a criança de UUID igual grava', async () => {
    const accountId = randomUUID(),
      db = database.connection.db
    await purge(accountId)
    const lock = (subjectKind: 'adult_account' | 'learner_profile') =>
      db.transaction((tx) => lockLearningOwner(tx, { userId: accountId, accountId, subjectKind }))
    expect(await lock('adult_account').catch((error: unknown) => error)).toBeInstanceOf(
      ForbiddenError,
    )
    await lock('learner_profile')
    const ratings = new DrizzleCourseRatingRepository(db)
    expect(
      await ratings
        .upsert(accountId, randomUUID(), { ratingHalf: 10 } as never, new Date(at), 'adult_account')
        .catch((error: unknown) => error),
    ).toBeInstanceOf(ForbiddenError)
  }, 30_000)

  test('criação apenas infantil de UUID igual não vira resíduo adulto por creatorA', async () => {
    const accountId = randomUUID(),
      db = database.connection.db
    await generation(accountId, 'learner_profile')
    await db.execute(sql`insert into members.learning_creations
      (id,subject_kind,subject_id,creator_account_snapshot_id,audience,tool,item_id,name,kind,item_updated_at,created_at,synced_at)
      values (${randomUUID()}::uuid,'learner_profile',${accountId}::uuid,${accountId}::uuid,'kids','pinta','obra','Criança','art',${new Date(at).toISOString()}::timestamptz,${new Date(at).toISOString()}::timestamptz,${new Date(at).toISOString()}::timestamptz)`)
    const receipt = await purge(accountId)
    expect(receipt.retained.creation_subject_generations).toBe(0)
    expect(receipt.retained.creation_child_operational_records).toBe(2)
    expect(receipt.retained.learning_creations).toBe(0)
    expect(qualifyAdultRemovalPeerDestination(receipt)).toEqual({ state: 'qualified' })
  })

  test('política v6: pisos, cabeças, unidades e filas do adulto saem com o apagamento; os recibos canônicos ficam', async () => {
    const a = randomUUID(),
      db = database.connection.db,
      now = new Date(at).toISOString()
    await generation(a, 'adult_account')
    await db.execute(
      sql`insert into members.learning_creation_inventory_floors (subject_kind,subject_id,creator_account_snapshot_id,audience,tool,required_version) values ('adult_account',${a}::uuid,${a}::uuid,'adult','pinta',1)`,
    )
    await db.transaction(async (tx) => {
      await authorizeStudioTransaction(tx)
      await tx.execute(
        sql`insert into members.learning_studio_sealed_heads (subject_kind,subject_id,creator_account_snapshot_id,audience,item_id,generation) values ('adult_account',${a}::uuid,${a}::uuid,'adult','obra',${randomUUID()}::uuid)`,
      )
    })
    await db.execute(
      sql`insert into members.learning_studio_sealed_objects (id,subject_kind,subject_id,creator_account_snapshot_id,audience,item_id,object_key,not_before) values (${randomUUID()}::uuid,'adult_account',${a}::uuid,${a}::uuid,'adult','obra',${`qa/${a}/studio`},${now}::timestamptz)`,
    )
    await db.execute(
      sql`insert into members.learning_pinta_causal_objects (id,subject_kind,subject_id,creator_account_snapshot_id,audience,item_id,object_key,requires_fence,not_before) values (${randomUUID()}::uuid,'adult_account',${a}::uuid,${a}::uuid,'adult','obra',${`qa/${a}/pinta`},true,${now}::timestamptz)`,
    )
    await db.execute(
      sql`insert into members.learning_pinta_causal_units (subject_kind,subject_id,creator_account_snapshot_id,audience,op_id,intent_hash,state,pages,expires_at) values ('adult_account',${a}::uuid,${a}::uuid,'adult',${randomUUID()}::uuid,${'a'.repeat(64)},'reserved','["privado"]'::jsonb,${now}::timestamptz)`,
    )
    for (const kind of ['adult_account', 'learner_profile'] as const) {
      await db.execute(sql`insert into members.canonical_creation_retirement_receipts
        (tool,job_id,subject_kind,subject_id,creator_account_snapshot_id,object_key_sha256,intent_sha256,receipt_sha256,completed_at)
        values ('pinta',${randomUUID()}::uuid,${kind},${a}::uuid,${a}::uuid,${'a'.repeat(64)},${'b'.repeat(64)},${'c'.repeat(64)},${now}::timestamptz)`)
    }
    const receipt = await purge(a)
    for (const key of [
      'learning_creation_inventory_floors',
      'learning_studio_sealed_heads',
      'learning_studio_sealed_objects',
      'learning_pinta_causal_objects',
      'learning_pinta_causal_units',
    ])
      expect(receipt.retained[key]).toBe(0)
    expect(receipt.retained.canonical_creation_retirement_receipts).toBe(1)
    expect(receipt.retained.creation_child_operational_records).toBe(1)
    expect(qualifyAdultRemovalPeerDestination(receipt)).toEqual({ state: 'qualified' })
    const units = await db.execute(
      sql`select pages from members.learning_pinta_causal_units where subject_kind='adult_account' and subject_id=${a}::uuid`,
    )
    // A unidade do adulto saiu com o apagamento.
    expect(units).toHaveLength(0)
  })

  test('fila Molda distingue conta adulta, perfil de UUID igual e outra criança criada por A', async () => {
    const accountId = randomUUID(),
      otherCreator = randomUUID(),
      otherProfile = randomUUID(),
      db = database.connection.db,
      identities = [
        { kind: 'adult_account' as const, accountId },
        {
          kind: 'learner_profile' as const,
          profileId: accountId,
          creatorAccountSnapshotId: otherCreator,
        },
        {
          kind: 'learner_profile' as const,
          profileId: otherProfile,
          creatorAccountSnapshotId: accountId,
        },
      ]
    for (const identity of identities) {
      await insertCreationSubjectGenerationFixture(db, {
        identity,
        authCreatedAtUTC6: '2026-11-01T12:00:00.123456Z',
        acceptedAt: new Date(at),
      })
      const id = identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
        origin =
          identity.kind === 'adult_account' ? identity.accountId : identity.creatorAccountSnapshotId
      await db.insert(learningMoldaObjects).values({
        id: randomUUID(),
        subjectKind: identity.kind,
        userId: id,
        accountId: origin,
        audience: identity.kind === 'adult_account' ? 'adult' : 'kids',
        itemId: 'modelo',
        objectKey: canonicalCreationObjectKey(
          identity,
          `creations/${identity.kind === 'adult_account' ? 'adult/' : ''}${id}/molda/modelo/1.json.gz`,
        ),
        notBefore: new Date(at),
      })
    }
    const receipt = await purge(accountId)
    // Política v6: só a fila do adulto sai; o perfil de UUID igual e a criança criada por A ficam.
    expect(receipt.retained.learning_molda_objects).toBe(0)
    // Só o perfil de UUID igual entra na contagem infantil; ser criado por A não é propriedade adulta.
    expect(receipt.retained.creation_child_operational_records).toBe(2)
    expect(qualifyAdultRemovalPeerDestination(receipt)).toEqual({ state: 'qualified' })
    expect(
      (await db.select().from(learningMoldaObjects)).map((row) => row.subjectKind).sort(),
    ).toEqual(['learner_profile', 'learner_profile'])
  })

  test('fila Sonora distingue conta adulta, perfil de UUID igual e outra criança criada por A', async () => {
    const accountId = randomUUID(),
      otherCreator = randomUUID(),
      otherProfile = randomUUID(),
      db = database.connection.db,
      identities = [
        { kind: 'adult_account' as const, accountId },
        {
          kind: 'learner_profile' as const,
          profileId: accountId,
          creatorAccountSnapshotId: otherCreator,
        },
        {
          kind: 'learner_profile' as const,
          profileId: otherProfile,
          creatorAccountSnapshotId: accountId,
        },
      ]
    for (const identity of identities) {
      await insertCreationSubjectGenerationFixture(db, {
        identity,
        authCreatedAtUTC6: '2026-11-01T12:00:00.123456Z',
        acceptedAt: new Date(at),
      })
      const id = identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
        origin =
          identity.kind === 'adult_account' ? identity.accountId : identity.creatorAccountSnapshotId
      await db.insert(learningSonoraObjects).values({
        id: randomUUID(),
        subjectKind: identity.kind,
        userId: id,
        accountId: origin,
        audience: identity.kind === 'adult_account' ? 'adult' : 'kids',
        itemId: 'musica',
        objectKey: canonicalCreationObjectKey(
          identity,
          `creations/${identity.kind === 'adult_account' ? 'adult/' : ''}${id}/sonora/musica/1.json.gz`,
        ),
        notBefore: new Date(at),
      })
    }
    const receipt = await purge(accountId)
    // Política v10: só a fila do adulto sai; o perfil de UUID igual e a criança criada por A ficam.
    expect(receipt.retained.learning_sonora_objects).toBe(0)
    const anterior = { ...receipt.retained }
    delete anterior.learning_sonora_objects
    const v9 = { ...receipt, policy: 'members-adult-namespace-v9' }
    expect(qualifyAdultRemovalPeerDestination({ ...v9, retained: anterior })).toEqual({
      state: 'qualified',
    })
    expect(qualifyAdultRemovalPeerDestination(v9)).toEqual({ state: 'qualified' })
    expect(qualifyAdultRemovalPeerDestination({ ...receipt, retained: anterior })).toEqual({
      state: 'review_required',
      reason: 'incomplete_inventory',
    })
    for (const r of [v9, receipt]) {
      expect(
        qualifyAdultRemovalPeerDestination({
          ...r,
          retained: { ...r.retained, learning_sonora_objects: 1 },
        }),
      ).toEqual({ state: 'review_required', reason: 'unresolved_data' })
    }
    // Só o perfil de UUID igual entra na contagem infantil; ser criado por A não é propriedade adulta.
    expect(receipt.retained.creation_child_operational_records).toBe(2)
    expect(qualifyAdultRemovalPeerDestination(receipt)).toEqual({ state: 'qualified' })
    expect(
      (await db.select().from(learningSonoraObjects)).map((row) => row.subjectKind).sort(),
    ).toEqual(['learner_profile', 'learner_profile'])
  })

  test('histórico multimembro não pertence ao operador; decisão privada e binding têm destinos diferentes', async () => {
    const a = randomUUID(),
      operator = randomUUID(),
      planId = randomUUID(),
      db = database.connection.db,
      now = new Date(at).toISOString(),
      hash = 'a'.repeat(64)
    await db.execute(
      sql`insert into members.creation_history_plans (id,actor_id,actor_session_id,request_hash,record,record_hash,created_at) values (${planId}::uuid,${operator}::uuid,${randomUUID()}::uuid,${hash},'{}'::jsonb,${hash},${now}::timestamptz)`,
    )
    for (const kind of ['adult_account', 'learner_profile'] as const) {
      const decision = randomUUID(),
        ref = kind
      await db.execute(
        sql`insert into members.creation_history_items (plan_id,user_id,physical_audience,scope,tool,scope_ref,key_hash,source_hash,summary,summary_hash) values (${planId}::uuid,${a}::uuid,'kids','item','pinta',${ref},${kind === 'adult_account' ? 'b'.repeat(64) : 'c'.repeat(64)},${hash},'{}'::jsonb,${hash})`,
      )
      await db.execute(
        sql`insert into members.creation_history_decisions (id,plan_id,user_id,physical_audience,scope,tool,scope_ref,source_hash,identity_hash,actor_id,actor_session_id,state,target_kind,target_creator_account_snapshot_id,request_hash,record,record_hash,created_at) values (${decision}::uuid,${planId}::uuid,${a}::uuid,'kids','item','pinta',${ref},${hash},${hash},${operator}::uuid,${randomUUID()}::uuid,'assigned',${kind},${a}::uuid,${hash},'{"reviewReference":"Referência privada"}'::jsonb,${hash},${now}::timestamptz)`,
      )
      await db.execute(
        sql`insert into members.creation_history_heads (user_id,physical_audience,scope,tool,scope_ref,decision_id,updated_at) values (${a}::uuid,'kids','item','pinta',${ref},${decision}::uuid,${now}::timestamptz)`,
      )
      await db.execute(
        sql`insert into members.creation_subject_bindings (user_id,physical_audience,scope,tool,scope_ref,subject_kind,creator_account_snapshot_id,source,decision_id,source_hash,bound_at,binding_hash) values (${a}::uuid,'kids','item','pinta',${ref},${kind},${a}::uuid,'reviewed_history',${decision}::uuid,${hash},${now}::timestamptz,${hash})`,
      )
    }
    const operatorReceipt = await purge(operator)
    expect(operatorReceipt.retained.creation_history_plans).toBe(0)
    const receipt = await purge(a)
    expect(receipt.retained.creation_history_plans).toBe(1)
    expect(receipt.retained.creation_history_items).toBe(2)
    expect(receipt.retained.creation_history_heads).toBe(2)
    // Política v6: o vínculo adulto sai com as criações; a decisão da equipe segue para revisão.
    expect(receipt.retained.creation_subject_bindings).toBe(0)
    expect(receipt.retained.creation_history_adult_decisions).toBe(1)
    expect(receipt.retained.creation_child_operational_records).toBe(2)
    // v6: a decisão da equipe fica como registro da equipe e não trava a remoção.
    expect(qualifyAdultRemovalPeerDestination(receipt)).toEqual({ state: 'qualified' })
    const plans = await db.execute(
      sql`select id from members.creation_history_plans where id=${planId}::uuid`,
    )
    expect(plans.length).toBe(1)
  })

  test('recibos infantis de entrega não pertencem à conta adulta ou ao criador que foi removido', async () => {
    const a = randomUUID(),
      db = database.connection.db
    for (const subject of [
      {
        subjectKind: 'learner_profile' as const,
        subjectId: a,
        creatorAccountSnapshotId: randomUUID(),
        subjectCreatedAt: '2020-01-01T00:00:00.123456Z',
      },
      {
        subjectKind: 'learner_profile' as const,
        subjectId: randomUUID(),
        creatorAccountSnapshotId: a,
        subjectCreatedAt: '2020-01-01T00:00:00.123456Z',
      },
    ]) {
      const receipt = HubModerationDeliveryReceiptSchema.parse({
        purpose: 'hub_moderation_delivery_receipt_v1',
        request: {
          purpose: 'hub_moderation_delivery_v1',
          deliveryId: randomUUID(),
          payloadHash: 'a'.repeat(64),
        },
        sourceHash: 'b'.repeat(64),
        decisionId: randomUUID(),
        subject,
        state: 'applied',
        completedAt: new Date(at).toISOString(),
      })
      await db.insert(hubModerationDeliveryReceipts).values({
        deliveryId: receipt.request.deliveryId,
        payloadHash: receipt.request.payloadHash,
        sourceHash: receipt.sourceHash,
        ...subject,
        receipt,
        receiptHash: sha256Hex(JSON.stringify(receipt)),
        completedAt: new Date(at),
      })
    }
    const result = await purge(a)
    expect(result.retained.hub_moderation_delivery_receipts).toBe(1)
    expect(qualifyAdultRemovalPeerDestination(result)).toEqual({ state: 'qualified' })
    expect(await db.select().from(hubModerationDeliveryReceipts)).toHaveLength(2)
  })

  test('replay V3 preserva inventário e hash históricos sem acrescentar categorias V4', async () => {
    // O recibo antigo conserva as categorias que existiam na versão3.
    const accountId = randomUUID(),
      operationId = randomUUID(),
      command = {
        purpose: 'adult_removal_peer_v2' as const,
        namespace: 'members' as const,
        operationId,
        target: { kind: 'adult_account' as const, accountId },
        expectedPurposeHash: 'a'.repeat(64),
      },
      v4 = new Set([
        'learning_creations',
        'learning_creation_inventory_floors',
        'learning_studio_sealed_heads',
        'learning_studio_sealed_objects',
        'learning_pinta_causal_units',
        'learning_pinta_causal_objects',
        'learning_molda_objects',
        'numbered_creation_intents',
        'creation_subject_bindings',
        'creation_subject_generations',
        'canonical_creation_retirement_receipts',
        'creation_history_plans',
        'creation_history_items',
        'creation_history_heads',
        'creation_history_adult_decisions',
        'creation_history_unclassified_decisions',
        'creation_child_operational_records',
        'hub_moderation_delivery_receipts',
      ]),
      retained = Object.fromEntries(
        Object.keys(ADULT_REMOVAL_RETENTION_POLICIES.members.dispositions)
          .filter((key) => !v4.has(key))
          .map((key) => [key, 0]),
      ),
      requestHash = sha256Hex(canonicalAdultRemovalPeerRequest(command))
    const record = AdultRemovalPeerRecordSchema.parse({
        command,
        requestHash,
        policy: 'members-adult-namespace-v3',
        completedAt: new Date(at).toISOString(),
        deleted: {},
        retained,
      }),
      receiptHash = sha256Hex(canonicalAdultRemovalPeerRecord(record))
    await database.connection.db.insert(adultRemovalPeerReceipts).values({
      operationId,
      targetAccountId: accountId,
      purposeHash: command.expectedPurposeHash,
      requestHash,
      record,
      receiptHash,
      completedAt: new Date(at),
    })
    const receipt = await purge(accountId, operationId)
    expect(receipt.policy).toBe('members-adult-namespace-v3')
    expect(receipt.retained).toEqual(retained)
    expect(receipt.receiptHash).toBe(receiptHash)
    expect(Object.hasOwn(receipt.retained, 'learning_creations')).toBe(false)
    expect(qualifyAdultRemovalPeerDestination(receipt)).toEqual({ state: 'qualified' })
  })
})
