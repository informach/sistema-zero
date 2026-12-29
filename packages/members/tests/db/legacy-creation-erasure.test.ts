/**
 * Virada, lote V2, no PostgreSQL real (todas as migrations, a gerada `legacy_creation_erasure_intents`
 * e a custom `legacy_creation_erasure_guard` incluídas): apagar nos dois armazenamentos, em qualquer
 * modo da fonte.
 * - `legacy`: nada muda (o apagamento de um sujeito apaga como antes; a retirada do Pinta arrenda).
 * - `frozen` (simulado no banco descartável, como na bateria do lote V1) e `canonical` (a ativação de verdade): o
 *   apagamento de um sujeito e a purga da conta (inclusive o perfil que o Auth não listou) apagam as
 *   linhas V1 e as canônicas deles e agendam os prefixos com o recibo; o irmão, o adulto e a outra
 *   família ficam; a remoção adulta (política v6, 07/12/2026) apaga as criações do adulto nos dois armazenamentos; as cercas da 0290 (Estúdio selado, paleta e grafo do Pinta) e a da 0291 (perfil removido)
 *   deixam passar; DELETE sem intenção, DELETE de outro dono sob a intenção, INSERT, UPDATE e
 *   TRUNCATE seguem recusados com PZ003; os crons de retirada param quietos.
 * Cada caso abre o próprio banco descartável (o modo global muda só nele).
 */
import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { qualifyAdultRemovalPeerDestination } from '@sistemazero/core/account-removal/peer'
import { sql as drizzleSql } from 'drizzle-orm'
import { PurgeUserDataService } from '../../src/application/admin/purge-user-data/purge-user-data.service'
import { CREATION_SUBJECT_ERASURE_POLICY } from '../../src/domain/creations/creation-subject-erasure'
import { DrizzleAdultRemovalPeerRepository } from '../../src/infrastructure/persistence/drizzle/adult-removal-peer.repository'
import { DrizzleCreationCleanupRepository } from '../../src/infrastructure/persistence/drizzle/creation-cleanup.repository'
import { eraseCanonicalSubjectCreationsOn } from '../../src/infrastructure/persistence/drizzle/creation-subject-erasure'
import { DrizzlePintaRetirementRepository } from '../../src/infrastructure/persistence/drizzle/pinta-causal-retirement'
import { DrizzleStudioSealedRetirementRepository } from '../../src/infrastructure/persistence/drizzle/studio-sealed-retirement'
import { DrizzleUserDataPurgeRepository } from '../../src/infrastructure/persistence/drizzle/user-data-purge.repository'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'
import {
  enterCanonicalCreationSource,
  leaveCanonicalCreationSource,
} from '../support/creation-source-mode-fixture'
import { insertCreationSubjectGenerationFixture } from '../support/creation-subject-generation-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const at = new Date('2026-12-07T12:00:00.000Z')
const iso = at.toISOString()
const BIRTH = '2026-11-01T12:00:00.123456Z'
const MODES = ['frozen', 'canonical'] as const

type Database = Awaited<ReturnType<typeof openAccessRightsDatabase>>
type Kind = 'learner_profile' | 'adult_account'

const CANONICAL = [
  'learning_lesson_creation_objects',
  'lesson_creation_intents',
  'numbered_creation_intents',
  'learning_molda_objects',
  'learning_sonora_objects',
  'learning_pinta_causal_objects',
  'learning_pinta_causal_units',
  'learning_studio_sealed_objects',
  'learning_creations',
  'learning_studio_sealed_heads',
  'learning_creation_inventory_floors',
] as const
const V1 = [
  'pinta_causal_objects',
  'pinta_causal_units',
  'studio_sealed_objects',
  'creations',
  'studio_sealed_heads',
  'creation_inventory_floors',
] as const

async function failure(work: () => Promise<unknown>) {
  try {
    await work()
    return null
  } catch (error) {
    return error
  }
}
/** O SQLSTATE do erro ou de uma das causas (o Drizzle embrulha o erro do driver). */
function sqlState(error: unknown): string | null {
  let current: unknown = error
  for (let depth = 0; current && depth < 6; depth += 1) {
    if (typeof current !== 'object') return null
    if ('code' in current && typeof current.code === 'string' && /^[0-9A-Z]{5}$/.test(current.code))
      return current.code
    current = 'cause' in current ? current.cause : null
  }
  return null
}

/**
 * O modo global só neste banco descartável. `frozen/1` passa na CHECK de hoje; `canonical` a tira,
 * como a bateria do lote V1 (a ampliação da CHECK é da V7).
 */
async function setSourceMode(database: Database, mode: (typeof MODES)[number]) {
  // Lote V7a: `canonical` pela ativação de verdade deste banco (o leitor V2 e a guarda da 0308
  // recusam uma operação simulada); os sujeitos semeados ficam no livro do selo, como pulados.
  if (mode === 'canonical') {
    await enterCanonicalCreationSource(database.connection)
    return
  }
  const q = database.connection.sql,
    operation = randomUUID()
  await q`insert into members.creation_source_operations (id,actor_id,actor_session_id,request_hash,mode,version,record,record_hash,created_at)
    values (${operation},${randomUUID()},${randomUUID()},${'a'.repeat(64)},${mode},1,'{}'::jsonb,${'b'.repeat(64)},${iso})`
  await q`update members.creation_source_controls set mode=${mode},version=1,operation_id=${operation} where id='creations'`
}

/**
 * As criações das ferramentas nos dois armazenamentos (o canônico só com âncora), com as linhas que
 * as cercas da 0290 protegem: a cabeça selada do Estúdio e a criação dela, a geração da paleta e o
 * grafo causal do Pinta (`requires_causal_read`).
 */
async function seed(
  database: Database,
  kind: Kind,
  id: string,
  creator: string,
  canonical: boolean,
) {
  const q = database.connection.sql,
    db = database.connection.db
  const audience = kind === 'adult_account' ? 'adult' : 'kids'
  const owner = kind === 'adult_account' ? `adult/${id}` : id
  if (canonical) {
    await insertCreationSubjectGenerationFixture(db, {
      identity:
        kind === 'adult_account'
          ? { kind, accountId: id }
          : { kind, profileId: id, creatorAccountSnapshotId: creator },
      authCreatedAtUTC6: BIRTH,
      acceptedAt: at,
    })
    const row = (tool: string, item: string, name: string, itemKind: string) =>
      q`insert into members.learning_creations (id,subject_kind,subject_id,creator_account_snapshot_id,audience,tool,item_id,name,kind,item_updated_at,created_at,synced_at,revision,storage_ref,format_version)
      values (${randomUUID()},${kind},${id},${creator},${audience},${tool},${item},${name},${itemKind},${iso},${iso},${iso},1,'r',7)`
    await row('studio', 'obra-estudio', 'Estúdio', 'pro')
    await q.begin(async (tx) => {
      await tx`select set_config('members.studio_sealed_writer','studio-sealed-v1',true)`
      await tx`insert into members.learning_studio_sealed_heads (subject_kind,subject_id,creator_account_snapshot_id,audience,item_id,generation)
      values (${kind},${id},${creator},${audience},'obra-estudio',${randomUUID()})`
    })
    await row('pinta', 'obra-pinta', 'Pinta', 'tilemap')
    await q`update members.learning_creation_inventory_floors set requires_causal_read=true where subject_kind=${kind} and subject_id=${id} and tool='pinta'`
    await row('pinta', 'sz-pinta-palettes', 'Paletas', 'palette-library')
    await q.begin(async (tx) => {
      await tx`select set_config('members.pinta_palette_writer','palette-cas-v1',true)`
      await tx`update members.learning_creation_inventory_floors set palette_generation=${randomUUID()} where subject_kind=${kind} and subject_id=${id} and tool='pinta'`
    })
    await q`insert into members.learning_studio_sealed_objects (id,subject_kind,subject_id,creator_account_snapshot_id,audience,item_id,object_key,not_before)
    values (${randomUUID()},${kind},${id},${creator},${audience},'obra-estudio',${`subject-creations/v1/${kind}/creations/${owner}/studio/obra-estudio/seals/${randomUUID()}/upload/project.gz`},${iso})`
    await q`insert into members.learning_pinta_causal_units (subject_kind,subject_id,creator_account_snapshot_id,audience,op_id,intent_hash,state,expires_at)
    values (${kind},${id},${creator},${audience},${randomUUID()},${'c'.repeat(64)},'committed',${iso})`
    await q`insert into members.learning_pinta_causal_objects (id,subject_kind,subject_id,creator_account_snapshot_id,audience,item_id,object_key,requires_fence,not_before)
    values (${randomUUID()},${kind},${id},${creator},${audience},'obra-pinta',${`subject-creations/v1/${kind}/creations/${owner}/pinta/obra-pinta/units/${randomUUID()}/1.sealed.gz`},false,${iso})`
    await q`insert into members.learning_molda_objects (id,subject_kind,subject_id,creator_account_snapshot_id,audience,item_id,object_key,not_before)
    values (${randomUUID()},${kind},${id},${creator},${audience},'obra-molda',${`subject-creations/v1/${kind}/creations/${owner}/molda/obra-molda/1.json.gz`},${iso})`
    await q`insert into members.learning_sonora_objects (id,subject_kind,subject_id,creator_account_snapshot_id,audience,item_id,object_key,not_before)
    values (${randomUUID()},${kind},${id},${creator},${audience},'obra-sonora',${`subject-creations/v1/${kind}/creations/${owner}/sonora/obra-sonora/1.json.gz`},${iso})`
    const expires = new Date(at.getTime() + 600_000).toISOString()
    await q`insert into members.numbered_creation_intents (subject_kind,subject_id,creator_account_snapshot_id,auth_created_at,operation_id,tool,item_id,revision,request,request_hash,ticket,ticket_hash,accepted_at,expires_at)
    values (${kind},${id},${creator},${BIRTH},${randomUUID()},'molda','obra-molda',1,'{}'::jsonb,${'a'.repeat(64)},'{}'::jsonb,${'b'.repeat(64)},${iso},${expires})`
    const operation = randomUUID(),
      block = randomUUID(),
      identity =
        kind === 'adult_account'
          ? { kind, accountId: id }
          : { kind, profileId: id, creatorAccountSnapshotId: creator }
    const ticket = {
      protocol: 'lesson-creation-intent-v1',
      operationId: operation,
      tool: 'lesson-pinta',
      blockId: block,
      revision: '1',
      requestHash: 'd'.repeat(64),
      curriculum: { blockId: block },
      generationCreatedAt: BIRTH,
      identity,
    }
    const request = { operationId: operation, tool: 'lesson-pinta', blockId: block }
    await q`insert into members.lesson_creation_intents (subject_kind,subject_id,creator_account_snapshot_id,auth_created_at,operation_id,tool,block_id,revision,request,request_hash,ticket,ticket_hash,accepted_at,expires_at)
    values (${kind},${id},${creator},${BIRTH},${operation},'lesson-pinta',${block},1,${JSON.stringify(request)}::jsonb,${'d'.repeat(64)},${JSON.stringify(ticket)}::jsonb,${'e'.repeat(64)},${iso},${expires})`
    await q`insert into members.learning_lesson_creation_objects (id,subject_kind,subject_id,creator_account_snapshot_id,auth_created_at,operation_id,tool,block_id,revision,ticket_hash,object_key,role,gzip_sha256,bytes,not_before)
    values (${randomUUID()},${kind},${id},${creator},${BIRTH},${operation},'lesson-pinta',${block},1,${'e'.repeat(64)},${`subject-lesson-creations/v1/${kind}/${BIRTH}/creations/${owner}/lesson-pinta/${block}/1.json.gz`},'main',${'f'.repeat(64)},10,${iso})`
  }
  const v1 = (tool: string, item: string, name: string, itemKind: string) =>
    q`insert into members.creations (id,audience,user_id,account_id,tool,item_id,name,kind,item_updated_at,created_at,synced_at,revision,storage_ref,format_version)
    values (${randomUUID()},${audience},${id},${creator},${tool},${item},${name},${itemKind},${iso},${iso},${iso},1,'r',7)`
  await v1('studio', 'v1-estudio', 'Estúdio', 'pro')
  await q.begin(async (tx) => {
    await tx`select set_config('members.studio_sealed_writer','studio-sealed-v1',true)`
    await tx`insert into members.studio_sealed_heads (user_id,account_id,audience,item_id,generation)
    values (${id},${creator},${audience},'v1-estudio',${randomUUID()})`
  })
  await v1('pinta', 'v1-pinta', 'Pinta', 'tilemap')
  await q`update members.creation_inventory_floors set requires_causal_read=true where user_id=${id} and audience=${audience} and tool='pinta'`
  await v1('pinta', 'sz-pinta-palettes', 'Paletas', 'palette-library')
  await q.begin(async (tx) => {
    await tx`select set_config('members.pinta_palette_writer','palette-cas-v1',true)`
    await tx`update members.creation_inventory_floors set palette_generation=${randomUUID()} where user_id=${id} and audience=${audience} and tool='pinta'`
  })
  await q`insert into members.studio_sealed_objects (id,user_id,account_id,audience,item_id,object_key,not_before)
  values (${randomUUID()},${id},${creator},${audience},'v1-estudio',${`creations/${owner}/studio/v1-estudio/seals/${randomUUID()}/upload/project.gz`},${iso})`
  await q`insert into members.pinta_causal_units (user_id,account_id,audience,op_id,intent_hash,state,expires_at)
  values (${id},${creator},${audience},${randomUUID()},${'c'.repeat(64)},'committed',${iso})`
  await q`insert into members.pinta_causal_objects (id,user_id,account_id,audience,item_id,object_key,requires_fence,not_before)
  values (${randomUUID()},${id},${creator},${audience},'v1-pinta',${`creations/${owner}/pinta/v1-pinta/units/${randomUUID()}/1.sealed.gz`},false,${iso})`
  await q`insert into members.creation_subject_bindings (user_id,physical_audience,scope,tool,scope_ref,subject_kind,creator_account_snapshot_id,source,bound_at,binding_hash)
  values (${id},${audience},'item','studio','v1-estudio',${kind},${kind === 'adult_account' ? id : creator},'native_reservation',${iso},${'a'.repeat(64)})`
  const generation = randomUUID(),
    block = randomUUID(),
    requestId = randomUUID()
  await q`insert into members.gallery_copy_attempts (generation,account_id,user_id,subject_kind,block_id,snapshot,created_at,expires_at,not_before)
  values (${generation},${creator},${id},${kind},${block},${JSON.stringify({ kind: 'gallery-delivery', version: 1, requestId, tool: 'studio', items: [] })}::jsonb,${iso},${iso},${iso})`
  return { copy: `creations/${id}/lesson-submissions/${block}/${requestId}/${generation}/` }
}

/** As linhas V1 de um dono num público (as seis tabelas do gatilho 0219). */
async function v1Counts(database: Database, userId: string, audience: 'kids' | 'adult') {
  const result: Record<string, number> = {}
  for (const table of V1) {
    const [row] = await database.connection.sql.unsafe(
      `select count(*)::int as n from members.${table} where user_id=$1 and audience=$2`,
      [userId, audience],
    )
    result[table] = Number(row?.n ?? 0)
  }
  return result
}
async function canonicalCounts(database: Database, kind: Kind, id: string) {
  const result: Record<string, number> = {}
  for (const table of CANONICAL) {
    const [row] = await database.connection.sql.unsafe(
      `select count(*)::int as n from members.${table} where subject_kind=$1 and subject_id=$2`,
      [kind, id],
    )
    result[table] = Number(row?.n ?? 0)
  }
  return result
}
/** Nada apagado: cada tabela ainda tem as linhas do sujeito (a semente põe 3 criações). */
const untouched = (counts: Record<string, number>) =>
  Object.values(counts).every((count) => count > 0)
const none = (counts: Record<string, number>) => Object.values(counts).every((count) => count === 0)
/** A remoção adulta com a fixture de propósito da bateria do inventário (janela de 2 s). */
function removeAdult(database: Database, account: string, operationId: string, moment: number) {
  return new DrizzleAdultRemovalPeerRepository(
    database.connection.db,
    () => new Date(moment + 10),
  ).purge(
    {
      purpose: 'adult_removal_peer_v2',
      namespace: 'members',
      operationId,
      target: { kind: 'adult_account', accountId: account },
      expectedPurposeHash: 'a'.repeat(64),
    },
    {
      request: {
        purpose: 'adult_removal_purpose_v2',
        operationId,
        target: { kind: 'adult_account', accountId: account },
      },
      purposeHash: 'a'.repeat(64),
      checkedAt: new Date(moment).toISOString(),
      validUntil: new Date(moment + 2000).toISOString(),
      assertCurrent: () => moment + 10,
    },
  )
}

async function erasureRow(database: Database, kind: Kind, id: string) {
  const [row] = await database.connection.sql<
    { prefixes: string[]; receipt: { policy?: string; pending?: unknown[]; sourceMode?: string } }[]
  >`select prefixes, receipt from members.creation_subject_erasures where subject_kind=${kind} and subject_id=${id}`
  return row
}

describe.skipIf(!accessRightsDatabaseUrl)(
  'apagar no V1 em qualquer modo da fonte (lote V2)',
  () => {
    test('legacy: o apagamento de um sujeito apaga como antes, sem intenção da purga', async () => {
      const database = await openAccessRightsDatabase()
      try {
        const account = randomUUID(),
          profile = randomUUID(),
          sibling = randomUUID()
        await seed(database, 'learner_profile', profile, account, true)
        await seed(database, 'learner_profile', sibling, account, false)
        await database.connection
          .sql`insert into members.learner_profile_erasure_fences(profile_id,operation_id,fenced_at) values(${profile},${randomUUID()},${iso})`
        const receipt = await database.connection.db.transaction((tx) =>
          eraseCanonicalSubjectCreationsOn(
            tx,
            { kind: 'learner_profile', profileId: profile, creatorAccountSnapshotId: null },
            async () => {},
            { now: at },
          ),
        )
        expect(receipt).toMatchObject({
          policy: CREATION_SUBJECT_ERASURE_POLICY,
          sourceMode: 'legacy',
          pending: [],
        })
        expect(none(await v1Counts(database, profile, 'kids'))).toBe(true)
        expect(none(await canonicalCounts(database, 'learner_profile', profile))).toBe(true)
        expect(untouched(await v1Counts(database, sibling, 'kids'))).toBe(true)
        const [intents] = await database.connection
          .sql`select count(*)::int as n from members.legacy_creation_erasure_intents`
        expect(intents?.n).toBe(0)
      } finally {
        await database.close()
      }
    }, 120_000)

    for (const mode of MODES)
      test(`${mode}: o apagamento de um sujeito apaga o V1 e o canônico dele; outro dono, sem intenção, INSERT, UPDATE e TRUNCATE seguem recusados`, async () => {
        const database = await openAccessRightsDatabase()
        try {
          const q = database.connection.sql,
            db = database.connection.db,
            account = randomUUID(),
            profile = randomUUID(),
            sibling = randomUUID()
          await seed(database, 'learner_profile', profile, account, true)
          await seed(database, 'learner_profile', sibling, account, false)
          await seed(database, 'adult_account', account, account, false)
          // A cerca do perfil (0291) antes do apagamento, como a Família faz.
          await q`insert into members.learner_profile_erasure_fences(profile_id,operation_id,fenced_at) values(${profile},${randomUUID()},${iso})`
          await setSourceMode(database, mode)
          const subject = {
            kind: 'learner_profile' as const,
            profileId: profile,
            creatorAccountSnapshotId: null,
          }
          // Sem intenção: o DELETE V1 continua recusado pelo gatilho por comando.
          expect(
            sqlState(
              await failure(() => q`delete from members.creations where user_id=${sibling}`),
            ),
          ).toBe('PZ003')
          // Sob a intenção do perfil: a linha do irmão (e a cabeça selada dele, que a cerca da 0290
          // também guarda) recusa com PZ003, antes de qualquer cerca; INSERT e UPDATE também.
          for (const refused of [
            (tx: Parameters<Parameters<typeof db.transaction>[0]>[0]) =>
              tx.execute(drizzleSql`delete from members.creations where user_id=${sibling}::uuid`),
            (tx: Parameters<Parameters<typeof db.transaction>[0]>[0]) =>
              tx.execute(
                drizzleSql`delete from members.studio_sealed_heads where user_id=${sibling}::uuid`,
              ),
            (tx: Parameters<Parameters<typeof db.transaction>[0]>[0]) =>
              tx.execute(
                drizzleSql`update members.creations set name='Outro' where user_id=${account}::uuid and audience='adult'`,
              ),
            (tx: Parameters<Parameters<typeof db.transaction>[0]>[0]) =>
              tx.execute(
                drizzleSql`insert into members.creation_inventory_floors(user_id,account_id,audience,tool,required_version) values(${account}::uuid,${account}::uuid,'adult','molda',1)`,
              ),
          ] as const)
            expect(
              sqlState(
                await failure(() =>
                  db.transaction(async (tx) => {
                    await eraseCanonicalSubjectCreationsOn(tx, subject, async () => {}, { now: at })
                    await refused(tx)
                  }),
                ),
              ),
            ).toBe('PZ003')
          expect(sqlState(await failure(() => q`truncate members.pinta_causal_objects`))).toBe(
            'PZ003',
          )
          // Nada daquelas tentativas ficou: o perfil ainda tem tudo.
          expect(untouched(await v1Counts(database, profile, 'kids'))).toBe(true)

          const receipt = await db.transaction((tx) =>
            eraseCanonicalSubjectCreationsOn(tx, subject, async () => {}, { now: at }),
          )
          expect(receipt).toMatchObject({
            policy: 'members-creation-subject-erasure-v2',
            sourceMode: mode,
            pending: [],
            deleted: {
              creations: 3,
              creation_inventory_floors: 1,
              studio_sealed_heads: 1,
              studio_sealed_objects: 1,
              pinta_causal_units: 1,
              pinta_causal_objects: 1,
              creation_subject_bindings: 1,
              learning_creations: 3,
            },
          })
          // As cercas da 0290 (cabeça selada, criação selada, paleta, grafo causal) e a da 0291
          // deixaram passar: tudo do perfil saiu, nos dois armazenamentos.
          expect(none(await v1Counts(database, profile, 'kids'))).toBe(true)
          expect(none(await canonicalCounts(database, 'learner_profile', profile))).toBe(true)
          expect(untouched(await v1Counts(database, sibling, 'kids'))).toBe(true)
          expect(untouched(await v1Counts(database, account, 'adult'))).toBe(true)
          const stored = await erasureRow(database, 'learner_profile', profile)
          expect(stored?.prefixes).toEqual([
            `creations/${profile}/`,
            `subject-creations/v1/learner_profile/creations/${profile}/`,
            `subject-lesson-creations/v1/learner_profile/${BIRTH}/creations/${profile}/`,
          ])
          expect(stored?.receipt).toMatchObject({ sourceMode: mode, pending: [] })
        } finally {
          await database.close()
        }
      }, 120_000)

    for (const mode of MODES)
      test(`${mode}: a purga da conta apaga o V1 da conta e o canônico de cada sujeito e agenda os prefixos`, async () => {
        const database = await openAccessRightsDatabase()
        try {
          const q = database.connection.sql,
            account = randomUUID(),
            profile = randomUUID(),
            omitted = randomUUID(),
            otherAccount = randomUUID(),
            otherProfile = randomUUID()
          await seed(database, 'adult_account', account, account, true)
          await seed(database, 'learner_profile', profile, account, true)
          // Um perfil da conta que o Auth não listou: as linhas V1 dele saem pela conta, e ele ganha
          // o apagamento do sujeito e a retirada das pastas V1 e canônicas.
          await seed(database, 'learner_profile', omitted, account, true)
          await seed(database, 'adult_account', otherAccount, otherAccount, true)
          await seed(database, 'learner_profile', otherProfile, otherAccount, true)
          await setSourceMode(database, mode)
          const cleanupId = randomUUID()
          await new PurgeUserDataService(
            new DrizzleUserDataPurgeRepository(database.connection.db),
            () => at,
            () => cleanupId,
          ).execute({ userId: account, profileIds: [profile] })

          for (const [owner, audience] of [
            [account, 'adult'],
            [profile, 'kids'],
            [omitted, 'kids'],
          ] as const)
            expect({ owner, rows: none(await v1Counts(database, owner, audience)) }).toEqual({
              owner,
              rows: true,
            })
          expect(none(await canonicalCounts(database, 'adult_account', account))).toBe(true)
          expect(none(await canonicalCounts(database, 'learner_profile', profile))).toBe(true)
          expect(none(await canonicalCounts(database, 'learner_profile', omitted))).toBe(true)
          // A outra família fica inteira.
          expect(untouched(await v1Counts(database, otherAccount, 'adult'))).toBe(true)
          expect(untouched(await v1Counts(database, otherProfile, 'kids'))).toBe(true)
          expect(untouched(await canonicalCounts(database, 'learner_profile', otherProfile))).toBe(
            true,
          )

          // A intenção da purga (esta conta, a lista e os donos V1 da conta) e as cercas dos perfis.
          const owners = [account, omitted, profile].sort()
          const intents = await q<{ scope: string; account_id: string; user_ids: string[] }[]>`
          select scope, account_id, user_ids from members.legacy_creation_erasure_intents`
          expect([...intents]).toEqual([
            { scope: 'account_purge', account_id: account, user_ids: owners },
          ])
          const fences = await q<{ profile_id: string }[]>`
          select profile_id from members.learner_profile_erasure_fences order by profile_id`
          expect(fences.map((row) => row.profile_id)).toEqual(owners)
          // Um recibo por sujeito, com os prefixos V1 e canônicos (o da aula com a âncora).
          const adult = await erasureRow(database, 'adult_account', account)
          expect(adult?.receipt).toMatchObject({ sourceMode: mode, pending: [] })
          expect(adult?.prefixes).toEqual(
            expect.arrayContaining([
              `creations/adult/${account}/`,
              `subject-creations/v1/adult_account/creations/adult/${account}/`,
              `subject-lesson-creations/v1/adult_account/${BIRTH}/creations/adult/${account}/`,
            ]),
          )
          const child = await erasureRow(database, 'learner_profile', profile)
          expect(child?.prefixes).toEqual([
            `creations/${profile}/`,
            `subject-creations/v1/learner_profile/creations/${profile}/`,
            `subject-lesson-creations/v1/learner_profile/${BIRTH}/creations/${profile}/`,
          ])
          // O perfil que o Auth não listou: o mesmo recibo e as mesmas pastas de um perfil listado.
          const unlisted = await erasureRow(database, 'learner_profile', omitted)
          expect(unlisted?.receipt).toMatchObject({
            sourceMode: mode,
            pending: [],
            deleted: { creations: 3, learning_creations: 3, creation_subject_bindings: 1 },
          })
          expect(unlisted?.prefixes).toEqual([
            `creations/${omitted}/`,
            `subject-creations/v1/learner_profile/creations/${omitted}/`,
            `subject-lesson-creations/v1/learner_profile/${BIRTH}/creations/${omitted}/`,
          ])
          // O perfil-padrão com o UUID da conta: só as pastas das ferramentas Kids.
          const shared = await erasureRow(database, 'learner_profile', account)
          expect(shared?.prefixes).not.toContain(`creations/${account}/`)
          expect(shared?.prefixes).toContain(`creations/${account}/studio/`)
          // O job da conta leva também as pastas canônicas.
          const [job] = await q<{ prefixes: string[] }[]>`
          select prefixes from members.creation_cleanup_jobs where id=${cleanupId}`
          expect(job?.prefixes).toEqual(
            expect.arrayContaining([
              `creations/${account}/`,
              `creations/${profile}/`,
              `subject-creations/v1/learner_profile/creations/${profile}/`,
              `subject-creations/v1/learner_profile/creations/${account}/`,
              `subject-creations/v1/adult_account/creations/adult/${account}/`,
            ]),
          )
          // A segunda purga (a finalização) repete sem erro e sem linha nova.
          await new PurgeUserDataService(
            new DrizzleUserDataPurgeRepository(database.connection.db),
            () => new Date(at.getTime() + 25 * 60_000),
          ).finalize({ userId: account, profileIds: [profile] })
          const [after] = await q`select count(*)::int as n from members.creation_subject_erasures`
          expect(after?.n).toBe(4)
        } finally {
          await database.close()
        }
      }, 120_000)

    for (const mode of ['legacy', ...MODES] as const)
      test(`${mode}: a remoção adulta (política v6) apaga as criações do adulto nos dois armazenamentos; a criança fica`, async () => {
        const database = await openAccessRightsDatabase()
        try {
          const db = database.connection.db,
            account = randomUUID(),
            child = randomUUID(),
            moment = at.getTime()
          await activateEmptyConversationSourceFixture(db, () => new Date(moment + 10))
          await seed(database, 'adult_account', account, account, true)
          await seed(database, 'learner_profile', child, account, false)
          if (mode !== 'legacy') await setSourceMode(database, mode)
          const receipt = await removeAdult(database, account, randomUUID(), moment)
          expect(receipt.policy).toBe('members-adult-namespace-v10')
          // Desde a política v6 (07/12/2026), as criações do adulto saem pelo apagamento de um
          // sujeito, em qualquer modo da fonte, e as contagens retidas delas ficam em zero.
          expect(receipt.deleted.creations).toBe(3)
          expect(receipt.deleted.learning_creations).toBe(3)
          expect(receipt.retained).toMatchObject({
            creations: 0,
            creation_inventory_floors: 0,
            studio_sealed_heads: 0,
            studio_sealed_objects: 0,
            pinta_causal_units: 0,
            pinta_causal_objects: 0,
            learning_creations: 0,
          })
          expect(qualifyAdultRemovalPeerDestination(receipt)).toEqual({ state: 'qualified' })
          expect(none(await v1Counts(database, account, 'adult'))).toBe(true)
          expect(none(await canonicalCounts(database, 'adult_account', account))).toBe(true)
          // A criança criada pelo adulto é outro sujeito e fica inteira.
          expect(untouched(await v1Counts(database, child, 'kids'))).toBe(true)
          const [erasures] = await database.connection
            .sql`select count(*)::int as n from members.creation_subject_erasures`
          expect(erasures?.n).toBe(1)
        } finally {
          await database.close()
        }
      }, 120_000)

    test('os crons de retirada arrendam no legacy e param quietos fora dele, com um aviso por passada', async () => {
      const database = await openAccessRightsDatabase()
      try {
        const q = database.connection.sql,
          db = database.connection.db,
          profile = randomUUID(),
          account = randomUUID(),
          pinta = randomUUID(),
          studio = randomUUID(),
          past = new Date(at.getTime() - 3600_000)
        await q`insert into members.pinta_causal_objects (id,user_id,account_id,audience,item_id,object_key,requires_fence,not_before)
        values (${pinta},${profile},${account},'kids','obra',${`creations/${profile}/pinta/obra/units/${randomUUID()}/1.sealed.gz`},false,${past.toISOString()})`
        await q`insert into members.studio_sealed_objects (id,user_id,account_id,audience,item_id,object_key,not_before)
        values (${studio},${profile},${account},'kids','obra',${`creations/${profile}/studio/obra/seals/${randomUUID()}/upload/project.gz`},${past.toISOString()})`
        const warnings: { message: string; context?: Record<string, unknown> }[] = []
        const queue = new DrizzleCreationCleanupRepository(db, {
          warn: (message, context) => {
            warnings.push({ message, context })
          },
        })
        const lease = new Date(at.getTime() - 600_000)
        // legacy: a retirada do Pinta arrenda e solta como antes.
        const job = await queue.claimDue(at, lease, ['pinta', 'studio-seal'])
        expect(job).toMatchObject({ id: pinta, scope: 'pinta' })
        expect(await queue.fail(pinta, 'teste', at, past)).toBe(true)
        expect(warnings).toEqual([])

        const row = async (table: 'pinta_causal_objects' | 'studio_sealed_objects', id: string) => {
          const [found] = await q.unsafe(
            `select attempts, locked_at from members.${table} where id=$1`,
            [id],
          )
          return found
        }
        for (const mode of MODES) {
          await setSourceMode(database, mode)
          expect(await queue.claimDue(at, lease, ['pinta', 'studio-seal', 'subject-erasure'])).toBe(
            null,
          )
          expect(warnings.at(-1)).toEqual({
            message: 'creation_retirement.paused',
            context: { mode, scopes: ['pinta', 'studio-seal'] },
          })
          // Quem chama direto também para quieto, sem arrendar nem apagar.
          expect(await new DrizzlePintaRetirementRepository(db).claim(at, lease)).toBeNull()
          expect(await new DrizzleStudioSealedRetirementRepository(db).claim(at, lease)).toBeNull()
          expect(await new DrizzlePintaRetirementRepository(db).complete(pinta)).toBe(false)
          expect(await new DrizzleStudioSealedRetirementRepository(db).fail(studio, at)).toBe(false)
          expect(await queue.complete(studio, at)).toBe(false)
          expect(await queue.fail(pinta, 'teste', at, past)).toBe(false)
          expect(await row('pinta_causal_objects', pinta)).toMatchObject({
            attempts: 1,
            locked_at: null,
          })
          expect(await row('studio_sealed_objects', studio)).toMatchObject({
            attempts: 0,
            locked_at: null,
          })
          // De volta ao legado: de canonical, pela desativação, o abort e a volta (a 0308 recusa sair
          // de canonical sem a desativação); da pausa simulada, como antes.
          if (mode === 'canonical')
            expect(await leaveCanonicalCreationSource(database.connection)).toBe('left')
          else
            await q`update members.creation_source_controls set mode='legacy',version=0,operation_id=null where id='creations'`
        }
        expect(warnings).toHaveLength(2)
      } finally {
        await database.close()
      }
    }, 120_000)

    test('o gatilho por linha nas seis tabelas, antes das cercas; a 0219 com o bloco novo', async () => {
      const database = await openAccessRightsDatabase()
      try {
        // BEFORE (2) + ROW (1) + DELETE (8): a ordem dos gatilhos do mesmo tipo é a do nome.
        const rows = await database.connection.sql<{ table: string; name: string; fn: string }[]>`
        select c.relname as table, t.tgname as name, p.proname as fn from pg_trigger t
        join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace
        join pg_proc p on p.oid=t.tgfoid
        where n.nspname='members' and not t.tgisinternal and (t.tgtype & 11) = 11
          and c.relname in ('creations','creation_inventory_floors','studio_sealed_heads','studio_sealed_objects','pinta_causal_units','pinta_causal_objects')
        order by c.relname, t.tgname`
        const tables = [...V1].sort()
        expect([...new Set(rows.map((row) => row.table))].sort()).toEqual(tables)
        for (const table of tables) {
          const first = rows.find((row) => row.table === table)
          expect({ table, first: first?.name, fn: first?.fn }).toEqual({
            table,
            first: 'legacy_creation_erasure_guard',
            fn: 'legacy_creation_erasure_row_guard',
          })
        }
        const [guard] = await database.connection.sql<{ source: string }[]>`
        select prosrc as source from pg_proc where proname='guard_legacy_creation_source'`
        expect(guard?.source).toContain('members.legacy_creation_erasure_open()')
        expect(guard?.source).toContain(
          "pg_advisory_xact_lock_shared(hashtextextended('creation-source:creations', 0))",
        )
      } finally {
        await database.close()
      }
    }, 120_000)
  },
)
