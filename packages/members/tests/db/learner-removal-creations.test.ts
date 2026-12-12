import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createAuthorityWindow } from '@sistemazero/core/contracts'
import {
  type LearningStorageContext,
  ResolvedLearnerStorageScopeSchema,
} from '@sistemazero/core/learning-identity'
import { LearnerProfileConflictError } from '../../src/domain/learning/learner-profile.errors'
import { DrizzleCreationExportRepository } from '../../src/infrastructure/persistence/drizzle/creation-export.repository'
import { DrizzleFamilyDependencyChangesInbox } from '../../src/infrastructure/persistence/drizzle/family-dependency-changes.inbox'
import { DrizzleLearnerRemovalPeerRepository } from '../../src/infrastructure/persistence/drizzle/learner-removal-peer.repository'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Exclusão definitiva do perfil da criança, no Postgres real com as migrations do Members: o par
 * apaga as criações pela função da virada (0289/0290). O perfil sem linha canônica fica cercado
 * por `learner_profile_erasure_fences`. Desde o lote V2 da virada, a fonte das criações pausada não
 * impede mais: o apagamento do sujeito apaga o V1 sob a intenção da transação, e o par termina.
 */
const at = new Date('2026-12-06T12:00:00.000Z')
const iso = at.toISOString()

describe.skipIf(!accessRightsDatabaseUrl)('exclusão da criança: as criações (Postgres)', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const sql = () => database.connection.sql
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
  }, 120_000)
  afterAll(async () => {
    await database?.close()
  })

  /** Um perfil antigo, sem linha canônica, com duas criações V1 e uma narração do Zappy. */
  async function seed() {
    const account = randomUUID(),
      profile = randomUUID()
    const q = sql()
    for (const [tool, item] of [
      ['studio', 'obra-estudio'],
      ['molda', 'obra-molda'],
    ] as const)
      await q`insert into members.creations (id,audience,user_id,account_id,tool,item_id,name,kind,item_updated_at,created_at,synced_at,revision,storage_ref,format_version)
      values (${randomUUID()},'kids',${profile},${account},${tool},${item},'Obra','pro',${iso},${iso},${iso},1,'r',7)`
    await q`insert into members.private_narrations (id,profile_id,account_id,chars,attempts,status,lease_id,lease_until,created_at)
    values (${randomUUID().replaceAll('-', '')},${profile},${account},10,1,'ready',${randomUUID()},${iso},${iso})`
    for (const [subject, key] of [
      ['learner_profile', 'a'],
      ['adult_account', 'b'],
    ] as const)
      await q`insert into members.pedagogical_creation_events(event_key,subject_kind,subject_id,subject_generation,tool,item_id,revision,occurred_at,source,document_version,criteria_version)
      values (${key.repeat(32) + profile.replaceAll('-', '')},${subject},${profile},${iso},'pensa','quadro',1,${iso},'pensa_board',1,1)`
    return { account, profile }
  }
  const purge = (account: string, profile: string, operationId: string = randomUUID()) =>
    new DrizzleLearnerRemovalPeerRepository(database.connection.db, () => at).purge(
      {
        purpose: 'learner_removal_peer_v1',
        namespace: 'members',
        operationId,
        target: { kind: 'learner_profile', profileId: profile },
        expectedPurposeHash: 'a'.repeat(64),
      },
      { validUntil: Date.now() + 60_000, assertCurrent: () => Date.now(), requestedBy: account },
    )
  const rows = async (table: string, column: string, id: string) => {
    const [row] = await sql().unsafe(
      `select count(*)::int as n from members.${table} where ${column}=$1`,
      [id],
    )
    return Number(row?.n ?? 0)
  }

  test('perfil sem linha canônica: cercado, as criações saem e a retirada fica agendada', async () => {
    const { account, profile } = await seed()
    const operationId = randomUUID()
    const receipt = await purge(account, profile, operationId)

    expect(receipt.deleted.pedagogical_creation_events).toBe(1)
    const [event] =
      await sql()`select subject_kind from members.pedagogical_creation_events where subject_id=${profile}`
    expect(event?.subject_kind).toBe('adult_account')
    expect(receipt.deleted.creations).toBe(2)
    expect(receipt.deleted.private_narrations).toBe(1)
    expect(receipt.queued.creation_prefixes).toBeGreaterThan(0)
    expect(receipt.retained).toEqual({})
    expect(await rows('creations', 'user_id', profile)).toBe(0)
    expect(await rows('private_narrations', 'profile_id', profile)).toBe(0)
    expect(await rows('learner_profile_erasure_fences', 'profile_id', profile)).toBe(1)
    const [erasure] =
      await sql()`select prefixes from members.creation_subject_erasures where subject_kind='learner_profile' and subject_id=${profile}`
    expect(erasure?.prefixes).toContain(`creations/${profile}/`)

    // Repetir a mesma operação devolve o mesmo recibo.
    expect(await purge(account, profile, operationId)).toEqual(receipt)
  }, 120_000)

  test('exclusão retira dicas de idade e um consumidor atrasado não recria a fila do perfil', async () => {
    const { account, profile } = await seed()
    const other = randomUUID()
    const inbox = new DrizzleFamilyDependencyChangesInbox(database.connection.db)
    const record = (profileId: string, version: number) =>
      inbox.record(
        [
          {
            profileId,
            profileAgeVersion: version,
            claimId: randomUUID(),
            leaseUntil: new Date(at.getTime() + 60_000).toISOString(),
          },
        ],
        createAuthorityWindow({ clock: () => at, unavailable: () => new Error('EXPIRED') }),
      )
    try {
      await record(profile, 7)
      await record(other, 7)
      const receipt = await purge(account, profile)
      expect(receipt.deleted.family_dependency_dirty_profiles).toBe(1)
      expect(await rows('family_dependency_dirty_profiles', 'profile_id', profile)).toBe(0)
      expect(await rows('family_dependency_dirty_profiles', 'profile_id', other)).toBe(1)
      await record(profile, 8)
      expect(await rows('family_dependency_dirty_profiles', 'profile_id', profile)).toBe(0)
    } finally {
      await sql()`delete from members.family_dependency_dirty_profiles where profile_id=${other}`
    }
  }, 120_000)

  test('recibo da exclusão apaga os marcadores de exportação e bloqueia uma gravação atrasada', async () => {
    for (const hadExport of [true, false]) {
      const account = randomUUID(),
        profile = randomUUID(),
        actor = { userId: account, profileId: profile, sessionId: randomUUID() },
        context: LearningStorageContext = {
          kind: 'learner_profile',
          scope: ResolvedLearnerStorageScopeSchema.parse({
            state: 'resolved',
            actor,
            identity: {
              kind: 'learner_profile',
              profileId: profile,
              creatorAccountSnapshotId: account,
            },
            verifiedActor: {
              kind: 'learner',
              actorId: account,
              sessionId: actor.sessionId,
              effectiveProfileId: profile,
              familyId: null,
              supportCaseId: null,
              authorizationVersion: 1,
            },
            authorizationVersion: 1,
            checkedAt: iso,
            validUntil: new Date(at.getTime() + 2000).toISOString(),
          }),
        },
        exports = new DrizzleCreationExportRepository(database.connection.db, () => at),
        input = {
          context,
          ferramenta: 'pinta' as const,
          itemId: 'desenho-exportado',
          formato: 'png' as const,
        }
      if (hadExport) await exports.registrar(input)
      const receipt = await purge(account, profile)
      // O recibo esparso omite tabelas sem linhas; uma exportação anterior exige a contagem real.
      expect(receipt.deleted.creation_exports).toBe(hadExport ? 1 : undefined)
      expect(await rows('creation_exports', 'profile_id', profile)).toBe(0)
      // Aguarda o efeito SQL antes de inspecionar a rejeição; exige a recusa de ciclo de vida.
      for (const work of [
        () => exports.registrar(input),
        () => exports.recentes(context, 'pinta', 100),
      ]) {
        let failure: unknown
        try {
          await work()
        } catch (error) {
          failure = error
        }
        expect(failure instanceof LearnerProfileConflictError).toBe(true)
      }
      expect(await rows('creation_exports', 'profile_id', profile)).toBe(0)
      if (!hadExport)
        expect(await rows('canonical_learner_profiles', 'profile_id', profile)).toBe(0)
    }
  }, 120_000)

  test('fonte das criações pausada (lote V2): o par termina e apaga o V1 também', async () => {
    const { account, profile } = await seed()
    const operation = randomUUID()
    await sql()`insert into members.creation_source_operations (id,actor_id,actor_session_id,request_hash,mode,version,record,record_hash,created_at)
    values (${operation},${randomUUID()},${randomUUID()},${'a'.repeat(64)},'frozen',1,'{}'::jsonb,${'b'.repeat(64)},${iso})`
    await sql()`update members.creation_source_controls set mode='frozen',version=1,operation_id=${operation} where id='creations'`
    const operationId = randomUUID()
    let receipt: Awaited<ReturnType<typeof purge>>
    try {
      receipt = await purge(account, profile, operationId)
    } finally {
      await sql()`update members.creation_source_controls set mode='legacy',version=0,operation_id=null where id='creations'`
    }
    expect(receipt.deleted.creations).toBe(2)
    expect(receipt.deleted.private_narrations).toBe(1)
    expect(await rows('creations', 'user_id', profile)).toBe(0)
    expect(await rows('private_narrations', 'profile_id', profile)).toBe(0)
    expect(await rows('learner_profile_erasure_fences', 'profile_id', profile)).toBe(1)
    expect(await rows('learner_removal_peer_receipts', 'operation_id', operationId)).toBe(1)

    // De volta ao legado, a mesma operação devolve o mesmo recibo.
    expect(await purge(account, profile, operationId)).toEqual(receipt)
  }, 120_000)
})
