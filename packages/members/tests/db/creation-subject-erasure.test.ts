import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import {
  type CreationErasureSubject,
  CreationSubjectErasureConflictError,
} from '../../src/domain/creations/creation-subject-erasure'
import {
  DrizzleCreationSubjectErasureQueue,
  eraseCanonicalSubjectCreationsOn,
} from '../../src/infrastructure/persistence/drizzle/creation-subject-erasure'
import { assertCreationSubjectOpen } from '../../src/infrastructure/persistence/drizzle/creation-subject-fence'
import { insertCreationSubjectGenerationFixture } from '../support/creation-subject-generation-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Virada, peça 1, no Postgres real com as migrations do Members (0289 e 0290 incluídas): o apagamento
 * das criações de um sujeito apaga só as linhas dele nos dois armazenamentos, com as cercas de
 * permanência abertas apenas pela linha de apagamento da mesma transação.
 */
const at = new Date('2026-12-06T12:00:00.000Z')
const iso = at.toISOString()
const BIRTH = '2026-11-01T12:00:00.123456Z'
const minutes = (n: number) => new Date(at.getTime() + n * 60_000)

type Kind = 'learner_profile' | 'adult_account'
type Seeded = { kind: Kind; id: string; creator: string; copy: string }

const CANONICAL = [
  'learning_lesson_creation_objects',
  'lesson_creation_intents',
  'numbered_creation_intents',
  'learning_molda_objects',
  'learning_pinta_causal_objects',
  'learning_pinta_causal_units',
  'learning_studio_sealed_objects',
  'learning_creations',
  'learning_studio_sealed_heads',
  'learning_creation_inventory_floors',
] as const
const LEGACY = [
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
function causes(error: unknown): string {
  if (!(error instanceof Error)) return String(error)
  return `${error.message} ${'cause' in error ? causes(error.cause) : ''}`
}

describe.skipIf(!accessRightsDatabaseUrl)(
  'apagamento das criações de um sujeito (Postgres)',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const sql = () => database.connection.sql
    const db = () => database.connection.db
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
    }, 120_000)
    afterAll(async () => {
      await database?.close()
    })

    async function canonicalProfile(profileId: string, creator: string, fenced: boolean) {
      await sql()`insert into members.canonical_learner_profiles (profile_id,creator_account_snapshot_id,created_at,deleted_at)
      values (${profileId},${creator},${iso},${fenced ? iso : null})`
    }
    /**
     * Virada, lote V1 (0291): o perfil cercado não ganha mais linhas V1, então as criações entram
     * antes da cerca, como na vida real (a exclusão chega depois do trabalho).
     */
    async function fenceProfile(profileId: string) {
      await sql()`update members.canonical_learner_profiles set deleted_at=${iso} where profile_id=${profileId}`
    }

    /** Criações das ferramentas nos dois armazenamentos (canônico só com âncora). */
    async function seed(kind: Kind, id: string, creator: string, canonical: boolean) {
      const audience = kind === 'adult_account' ? 'adult' : 'kids'
      const owner = kind === 'adult_account' ? `adult/${id}` : id
      const q = sql()
      if (canonical) {
        await insertCreationSubjectGenerationFixture(db(), {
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
      // V1: as mesmas ferramentas, no público da linha.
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
      await q`insert into members.studio_builder_jobs (id,audience,account_id,user_id,project_id,execution,objective,model,binaries,base,phase,created_at,deadline_at,expires_at)
      values (${randomUUID()},${audience},${creator},${id},'projeto','{"parentOrigin":"https://teste","privileged":false}'::jsonb,'Fazer um jogo','modelo','{}'::jsonb,'{}'::jsonb,'review',${iso},${iso},${iso})`
      if (kind === 'adult_account')
        await q`insert into members.adult_studio_builder_project_deletions (account_id,user_id,project_id,expires_at) values (${creator},${id},'projeto',${iso})`
      else
        await q`insert into members.studio_builder_project_deletions (account_id,user_id,project_id,expires_at) values (${creator},${id},'projeto',${iso})`
      return {
        kind,
        id,
        creator,
        copy: `creations/${id}/lesson-submissions/${block}/${requestId}/${generation}/`,
      } satisfies Seeded
    }

    /** As linhas do sujeito em cada tabela da peça 1 (mais as que ficam). */
    async function counts(subject: Pick<Seeded, 'kind' | 'id'>) {
      const audience = subject.kind === 'adult_account' ? 'adult' : 'kids'
      const result: Record<string, number> = {}
      for (const table of CANONICAL) {
        const [row] = await sql().unsafe(
          `select count(*)::int as n from members.${table} where subject_kind=$1 and subject_id=$2`,
          [subject.kind, subject.id],
        )
        result[table] = Number(row?.n ?? 0)
      }
      for (const table of [...LEGACY, 'studio_builder_jobs']) {
        const [row] = await sql().unsafe(
          `select count(*)::int as n from members.${table} where user_id=$1 and audience=$2`,
          [subject.id, audience],
        )
        result[table] = Number(row?.n ?? 0)
      }
      for (const table of ['creation_subject_bindings', 'gallery_copy_attempts']) {
        const [row] = await sql().unsafe(
          `select count(*)::int as n from members.${table} where user_id=$1 and subject_kind=$2`,
          [subject.id, subject.kind],
        )
        result[table] = Number(row?.n ?? 0)
      }
      const fences =
        subject.kind === 'adult_account'
          ? 'adult_studio_builder_project_deletions'
          : 'studio_builder_project_deletions'
      const [fence] = await sql().unsafe(
        `select count(*)::int as n from members.${fences} where user_id=$1`,
        [subject.id],
      )
      result[fences] = Number(fence?.n ?? 0)
      return result
    }
    const erase = (subject: CreationErasureSubject, now = at, accountIds?: string[]) =>
      db().transaction((tx) =>
        eraseCanonicalSubjectCreationsOn(tx, subject, async () => {}, { now, accountIds }),
      )
    const record = async (kind: Kind, id: string) => {
      const [row] =
        await sql()`select * from members.creation_subject_erasures where subject_kind=${kind} and subject_id=${id}`
      return row
    }

    test('perfil com o UUID da conta: só as linhas dele saem; adulto, irmão e âncoras ficam', async () => {
      const account = randomUUID(),
        sibling = randomUUID()
      // O perfil-padrão legado com o id da conta, o adulto dessa conta e um irmão.
      await canonicalProfile(account, account, false)
      await canonicalProfile(sibling, account, false)
      const child = await seed('learner_profile', account, account, true)
      await fenceProfile(account)
      const adultSeed = await seed('adult_account', account, account, true)
      const siblingSeed = await seed('learner_profile', sibling, account, true)
      const beforeAdult = await counts(adultSeed),
        beforeSibling = await counts(siblingSeed),
        beforeChild = await counts(child)
      for (const [table, n] of Object.entries(beforeChild))
        expect({ table, seeded: n > 0 }).toEqual({ table, seeded: true })

      const receipt = await erase({
        kind: 'learner_profile',
        profileId: account,
        creatorAccountSnapshotId: account,
      })
      const after = await counts(child)
      for (const [table, n] of Object.entries(after))
        expect({ table, n }).toEqual({
          table,
          n: table === 'studio_builder_project_deletions' ? 1 : 0,
        })
      expect(await counts(adultSeed)).toEqual(beforeAdult)
      expect(await counts(siblingSeed)).toEqual(beforeSibling)
      // Âncoras e marcadores ficam.
      const [anchors] =
        await sql()`select count(*)::int as n from members.creation_subject_generations where subject_id in (${account},${sibling})`
      expect(anchors?.n).toBe(3)
      const [marker] =
        await sql()`select origin from members.creation_profile_origins where profile_id=${account}`
      expect(marker?.origin).toBe('legacy_file_write')
      // Varredura estreita: nunca `creations/<conta>/` inteira.
      expect(receipt.scheduled.legacySweep).toBe('kids_tools_only')
      expect(receipt.scheduled.prefixes).not.toContain(`creations/${account}/`)
      expect(receipt.scheduled.prefixes).toContain(`creations/${account}/studio/`)
      expect(receipt.scheduled.prefixes).toContain(child.copy)
      expect(receipt.scheduled.prefixes).not.toContain(adultSeed.copy)
      expect(receipt.scheduled.prefixes).toContain(
        `subject-lesson-creations/v1/learner_profile/${BIRTH}/creations/${account}/`,
      )
      expect(receipt.kept).toEqual({ studio_builder_project_deletions: 1 })
      expect(receipt.pending).toEqual([])
      const stored = await record('learner_profile', account)
      expect(stored?.prefixes).toEqual(receipt.scheduled.prefixes)
      expect(stored?.revision).toBe(1)
      expect(stored?.receipt).toEqual(JSON.parse(JSON.stringify(receipt)))

      // Repetir: a mesma linha, nada apagado, a mesma versão.
      const again = await erase({
        kind: 'learner_profile',
        profileId: account,
        creatorAccountSnapshotId: account,
      })
      expect(Object.values(again.deleted).every((n) => n === 0)).toBe(true)
      expect(again.scheduled).toEqual(receipt.scheduled)
      expect(again.erasureId).toBe(receipt.erasureId)

      // Sem a linha de apagamento na transação, as cercas seguem recusando o irmão.
      for (const statement of [
        `delete from members.learning_studio_sealed_heads where subject_kind='learner_profile' and subject_id='${sibling}'`,
        `delete from members.creation_inventory_floors where user_id='${sibling}' and audience='kids'`,
        `delete from members.learning_creations where subject_kind='learner_profile' and subject_id='${sibling}' and item_id='obra-pinta'`,
        `delete from members.studio_sealed_heads where user_id='${sibling}' and audience='kids'`,
      ]) {
        const refused = await failure(() =>
          sql().begin(async (tx) => {
            await tx.unsafe(statement)
          }),
        )
        expect({
          statement,
          refused: /permanent|requires causal protocol/.test(causes(refused)),
        }).toEqual({
          statement,
          refused: true,
        })
      }
      expect(await counts(siblingSeed)).toEqual(beforeSibling)
    }, 120_000)

    test('sem cerca nada sai: perfil sem deleted_at, perfil só legado sem a cerca, adulto aberto', async () => {
      const account = randomUUID(),
        open = randomUUID(),
        legacy = randomUUID(),
        adultId = randomUUID()
      await canonicalProfile(open, account, false)
      const openSeed = await seed('learner_profile', open, account, true)
      const legacySeed = await seed('learner_profile', legacy, account, false)
      const adultSeed = await seed('adult_account', adultId, adultId, true)
      for (const [subject, seeded] of [
        [{ kind: 'learner_profile', profileId: open, creatorAccountSnapshotId: account }, openSeed],
        [
          { kind: 'learner_profile', profileId: legacy, creatorAccountSnapshotId: null },
          legacySeed,
        ],
        [{ kind: 'adult_account', accountId: adultId }, adultSeed],
      ] as const) {
        const before = await counts(seeded)
        const refused = await failure(() => erase(subject))
        expect(refused instanceof CreationSubjectErasureConflictError).toBe(true)
        expect(await counts(seeded)).toEqual(before)
        expect(await record(seeded.kind, seeded.id)).toBeUndefined()
      }
      // O adulto com a cerca da conta sai; a cerca curta do construtor fica.
      await sql()`insert into members.account_deletion_fences (account_id,created_at) values (${adultId},${iso})`
      const receipt = await erase({ kind: 'adult_account', accountId: adultId })
      const after = await counts(adultSeed)
      for (const [table, n] of Object.entries(after))
        expect({ table, n }).toEqual({
          table,
          n: table === 'adult_studio_builder_project_deletions' ? 1 : 0,
        })
      expect(receipt.scheduled.prefixes).toEqual(
        [
          adultSeed.copy,
          `creations/adult/${adultId}/`,
          `subject-creations/v1/adult_account/creations/adult/${adultId}/`,
          `subject-lesson-creations/v1/adult_account/${BIRTH}/creations/adult/${adultId}/`,
        ].sort(),
      )
    }, 120_000)

    test('lote V7a2: o jogo do Pensa do adulto fora do lugar entra na limpeza do Pensa; o bem guardado e o do UUID com linha Kids, não', async () => {
      const adultId = randomUUID()
      const pensa = () => `pensa-${randomUUID().replaceAll('-', '')}`
      const misplaced = pensa(),
        placed = pensa(),
        shared = pensa()
      const v1 = (audience: 'adult' | 'kids', item: string, ref: string) =>
        sql()`insert into members.creations (id,audience,user_id,account_id,tool,item_id,name,kind,item_updated_at,created_at,synced_at,revision,storage_ref,format_version)
        values (${randomUUID()},${audience},${adultId},${adultId},'studio',${item},'Jogo','game',${iso},${iso},${iso},2,${ref},7)`
      // A restauração antiga do Pensa do adulto: fora do lugar, sem o adult/.
      await v1('adult', misplaced, `creations/${adultId}/studio/${misplaced}/2.json.gz`)
      await v1('adult', placed, `creations/adult/${adultId}/studio/${placed}/2.json.gz`)
      // O perfil-padrão legado com o UUID da conta tem o mesmo item: a pasta é dele também.
      await v1('adult', shared, `creations/${adultId}/studio/${shared}/2.json.gz`)
      await v1('kids', shared, `creations/${adultId}/studio/${shared}/1.json.gz`)
      await sql()`insert into members.account_deletion_fences (account_id,created_at) values (${adultId},${iso})`
      const receipt = await erase({ kind: 'adult_account', accountId: adultId })
      expect(receipt.scheduled.prefixes).toContain(`creations/adult/${adultId}/`)
      const jobs = await sql()<{ prefixes: string[]; account: string; profile: string }[]>`
        select prefixes, account_id::text as account, profile_id::text as profile
        from members.pensa_deletion_jobs where account_id=${adultId}`
      expect([...jobs]).toEqual([
        {
          prefixes: [`creations/${adultId}/studio/${misplaced}/`],
          account: adultId,
          profile: adultId,
        },
      ])
      // As linhas V1 do adulto saíram; a do perfil com o mesmo UUID fica. Repetir não agenda de novo.
      const [left] = await sql()<{ adult: number; kids: number }[]>`
        select count(*) filter (where audience='adult')::int as adult,
          count(*) filter (where audience='kids')::int as kids
        from members.creations where user_id=${adultId}`
      expect(left).toEqual({ adult: 0, kids: 1 })
      await erase({ kind: 'adult_account', accountId: adultId })
      const [again] = await sql()<{ n: number }[]>`
        select count(*)::int as n from members.pensa_deletion_jobs where account_id=${adultId}`
      expect(again?.n).toBe(1)
    }, 120_000)

    test('perfil só legado com a cerca da exclusão: apaga o V1 sem conta criadora; construtor recusa', async () => {
      const account = randomUUID(),
        legacy = randomUUID()
      const legacySeed = await seed('learner_profile', legacy, account, false)
      await sql()`insert into members.learner_profile_erasure_fences (profile_id,operation_id,fenced_at) values (${legacy},${randomUUID()},${iso})`
      const receipt = await erase({
        kind: 'learner_profile',
        profileId: legacy,
        creatorAccountSnapshotId: null,
      })
      const after = await counts(legacySeed)
      for (const [table, n] of Object.entries(after))
        expect({ table, n }).toEqual({
          table,
          n: table === 'studio_builder_project_deletions' ? 1 : 0,
        })
      expect(receipt.scheduled).toMatchObject({
        prefixes: [
          `creations/${legacy}/`,
          `subject-creations/v1/learner_profile/creations/${legacy}/`,
        ],
        legacySweep: 'whole_prefix',
      })
      expect((await record('learner_profile', legacy))?.creator_account_snapshot_id).toBeNull()
      // O construtor do Estúdio recusa o perfil com a cerca (e o perfil canônico cercado).
      const fencedCanonical = randomUUID()
      await canonicalProfile(fencedCanonical, account, true)
      for (const userId of [legacy, fencedCanonical]) {
        const refused = await failure(() =>
          db().transaction((tx) => assertCreationSubjectOpen(tx, { accountId: account, userId })),
        )
        expect(refused instanceof ForbiddenError).toBe(true)
      }
      const openProfile = randomUUID()
      await canonicalProfile(openProfile, account, false)
      expect(
        await failure(() =>
          db().transaction((tx) =>
            assertCreationSubjectOpen(tx, { accountId: account, userId: openProfile }),
          ),
        ),
      ).toBeNull()
    }, 120_000)

    test('fonte pausada (lote V2): o canônico e o V1 saem sob a intenção; de volta ao legado, repetir não muda nada', async () => {
      const account = randomUUID(),
        profile = randomUUID()
      await canonicalProfile(profile, account, false)
      const seeded = await seed('learner_profile', profile, account, true)
      await fenceProfile(profile)
      const operation = randomUUID()
      // Fixture de banco descartável: só o modo importa para o apagamento e para o gatilho 0219.
      await sql()`insert into members.creation_source_operations (id,actor_id,actor_session_id,request_hash,mode,version,record,record_hash,created_at)
      values (${operation},${randomUUID()},${randomUUID()},${'a'.repeat(64)},'frozen',1,'{}'::jsonb,${'b'.repeat(64)},${iso})`
      await sql()`update members.creation_source_controls set mode='frozen',version=1,operation_id=${operation} where id='creations'`
      let first: Awaited<ReturnType<typeof erase>>
      try {
        first = await erase({
          kind: 'learner_profile',
          profileId: profile,
          creatorAccountSnapshotId: account,
        })
      } finally {
        await sql()`update members.creation_source_controls set mode='legacy',version=0,operation_id=null where id='creations'`
      }
      expect(first.sourceMode).toBe('frozen')
      expect(first.pending).toEqual([])
      expect(first.deleted).toMatchObject({
        pinta_causal_objects: 1,
        pinta_causal_units: 1,
        studio_sealed_objects: 1,
        creations: 3,
        studio_sealed_heads: 1,
        creation_inventory_floors: 1,
        creation_subject_bindings: 1,
      })
      const middle = await counts(seeded)
      for (const table of [...CANONICAL, ...LEGACY])
        expect({ table, n: middle[table] }).toEqual({ table, n: 0 })
      const retry = await erase(
        { kind: 'learner_profile', profileId: profile, creatorAccountSnapshotId: account },
        minutes(1),
      )
      expect(retry.pending).toEqual([])
      expect(retry.deleted.creations).toBe(0)
      expect(retry.scheduled).toEqual(first.scheduled)
    }, 120_000)

    test('fila: novo claim depois do prazo fecha com a mesma versão; lista nova sobe a versão', async () => {
      const account = randomUUID()
      await canonicalProfile(account, account, false)
      const child = await seed('learner_profile', account, account, true)
      await fenceProfile(account)
      const subject = {
        kind: 'learner_profile' as const,
        profileId: account,
        creatorAccountSnapshotId: account,
      }
      await erase(subject)
      const queue = new DrizzleCreationSubjectErasureQueue(db())
      const lease = (now: Date) => new Date(now.getTime() - 10 * 60_000)
      // Só a linha deste teste interessa: as outras do banco têm prazo de antes e saem primeiro.
      const claimOwn = async (now: Date) => {
        for (let i = 0; i < 20; i += 1) {
          const job = await queue.claim(now, lease(now))
          if (!job) return null
          if (job.prefixes.includes(child.copy)) return job as typeof job & { revision: number }
          if (job.scope === 'subject-erasure')
            await queue.complete(job.id, now, (job as { revision: number }).revision)
        }
        return null
      }
      const first = await claimOwn(minutes(21))
      expect(first).toMatchObject({ scope: 'subject-erasure', accountId: null, revision: 1 })
      const second = await claimOwn(minutes(32))
      expect(second).toMatchObject({ id: first?.id, revision: 1 })
      expect(await queue.complete(first?.id as string, minutes(33), 1)).toBe(true)
      expect(await queue.complete(second?.id as string, minutes(34), 1)).toBe(false)
      // Uma tentativa de galeria nova: a repetição (estreita) acrescenta a cópia e sobe a versão.
      const generation = randomUUID(),
        block = randomUUID(),
        requestId = randomUUID()
      await sql()`insert into members.gallery_copy_attempts (generation,account_id,user_id,subject_kind,block_id,snapshot,created_at,expires_at,not_before)
      values (${generation},${account},${account},'learner_profile',${block},${JSON.stringify({ kind: 'gallery-delivery', version: 1, requestId, tool: 'studio', items: [] })}::jsonb,${iso},${iso},${iso})`
      const repeated = await erase(subject, minutes(40))
      expect(repeated.scheduled.revision).toBe(2)
      expect(repeated.scheduled.prefixes).toContain(
        `creations/${account}/lesson-submissions/${block}/${requestId}/${generation}/`,
      )
      expect(await queue.complete(first?.id as string, minutes(41), 1)).toBe(false)
      const stored = await record('learner_profile', account)
      expect(stored?.completed_at).toBeNull()
      const current = await claimOwn(minutes(61))
      expect(current?.revision).toBe(2)
      expect(await queue.complete(current?.id as string, minutes(62), 2)).toBe(true)
    }, 120_000)
  },
)
