import { CREATION_LIMITS } from '@sistemazero/core/creations'
import {
  PROFILE_MERGE_ITEM_MAX,
  type ProfileMergeChoices,
  type ProfileMergeCounts,
  type ProfileMergeItem,
  type ProfileMergePair,
  type ProfileMergePeerApplyRequest,
  type ProfileMergePeerPreview,
  type ProfileMergePeerReceipt,
  type ProfileMergePeerRevertRequest,
  type ProfileMergeTargetFacts,
  profileMergePeerReceiptHash,
} from '@sistemazero/core/profile-merge'
import { sha256Hex } from '@sistemazero/core/security'
import { type SQL, sql } from 'drizzle-orm'
import {
  ProfileMergeChangedError,
  ProfileMergeCreationSourceRequiredError,
  ProfileMergeQuotaExceededError,
  ProfileMergeTargetNotReadyError,
  ProfileMergeTooManyItemsError,
} from '../../../domain/profile-merge/errors'
import {
  creationItemKey,
  isMergePaletteRow,
  lessonItemKey,
  MEMBERS_MERGE_FACT_TABLES,
  MEMBERS_MERGE_KEPT_TABLES,
  MERGE_COPIED_TOOLS,
  MERGE_LESSON_TOOLS,
  type MergeFactTable,
  type MergeOwnerShape,
  type MergeSubjectAddress,
  mergeCopiedRowId,
  mergeCreationObjectKeys,
  mergePintaUnitCopy,
  mergeTargetObjectKey,
  mergeTargetObjectKeyAtRevision,
  mergeWriterMarkers,
  ownerColumns,
} from '../../../domain/profile-merge/members-merge-plan'
import { readCreationSourceState } from './creation-source-control'
import { assertCanonicalCreationSource } from './creation-source-gate'
import type { Database } from './db'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Executor = Pick<Tx, 'execute'>
type Json = Record<string, unknown>

const ACCOUNT_COLUMNS = ['account_id', 'creator_account_snapshot_id', 'creator_account_id'] as const
/** As tabelas que andam com as criações canônicas (a régua da importação da V4). */
const CREATION_COMPANIONS = [
  'learning_creation_inventory_floors',
  'learning_studio_sealed_heads',
  'learning_studio_sealed_objects',
  'learning_pinta_causal_units',
  'learning_pinta_causal_objects',
] as const
const INST_COLUMN = 'institution_origin_sha256'
/** O teto da transação do par (o pré-deploy e os gravadores esperam menos que isso). */
const LOCK_TIMEOUT = '5s'

interface TableColumns {
  all: Set<string>
  insertable: string[]
  account: string | null
  inst: boolean
}

/** Um objeto de criação a copiar de S para F (a cópia dos bytes vem antes da transação). */
export interface ProfileMergeObjectPlan {
  sourceKey: string
  targetKey: string
}

interface CreationPlanRow {
  row: Json
  /** `copy`: linha nova em F; `replace`: o rascunho de F recebe o conteúdo de S numa revisão nova. */
  mode: 'copy' | 'replace'
  targetRow: Json | null
  revision: number
  objects: ProfileMergeObjectPlan[]
}

interface Addresses {
  source: MergeSubjectAddress & { institutionHash: string | null }
  target: MergeSubjectAddress & { creatorAccountId: string }
}

const ident = (name: string) => sql.raw(`"${name.replace(/"/g, '')}"`)
const table = (name: string) => sql.raw(`"members"."${name.replace(/"/g, '')}"`)

function ownerWhere(shape: MergeOwnerShape, alias: string, id: string): SQL {
  const owner = ownerColumns(shape)
  const fixed = Object.entries(owner.fixed).map(
    ([column, value]) => sql` and ${sql.raw(alias)}.${ident(column)} = ${value}`,
  )
  return sql`${sql.raw(alias)}.${ident(owner.id)} = ${id}::uuid${sql.join(fixed, sql``)}`
}

function sameKey(spec: MergeFactTable, left: string, right: string): SQL {
  return sql.join(
    spec.key.map(
      (column) =>
        sql`${sql.raw(left)}.${ident(column)} is not distinct from ${sql.raw(right)}.${ident(column)}`,
    ),
    sql` and `,
  )
}

/** A colisão de cada linha de S com F: a chave natural, ou a tentativa aberta na mesma atividade. */
function collision(spec: MergeFactTable, targetId: string): SQL {
  if (spec.table === 'activity_attempts')
    return sql`exists (select 1 from ${table(spec.table)} f where f.profile_id = ${targetId}::uuid and ((s.shared_session_id is null and f.shared_session_id is null and f.activity_id = s.activity_id and s.state in ('created','in_progress','paused','ready_for_review') and f.state in ('created','in_progress','paused','ready_for_review')) or (s.shared_session_id is not null and f.shared_session_id = s.shared_session_id)))`
  if (!spec.key.length) return sql`false`
  return sql`exists (select 1 from ${table(spec.table)} f where ${ownerWhere(spec.owner, 'f', targetId)} and ${sameKey(spec, 'f', 's')})`
}

function rows<T>(result: unknown): T[] {
  return [...(result as Iterable<T>)]
}

/** Uma lista como um parâmetro de array do Postgres (o `sql` do Drizzle expande arrays em listas). */
function uuidArray(ids: Iterable<string>): SQL {
  const list = [...ids]
  return list.length
    ? sql`array[${sql.join(
        list.map((id) => sql`${id}::uuid`),
        sql`, `,
      )}]::uuid[]`
    : sql`'{}'::uuid[]`
}
function textArray(values: Iterable<string>): SQL {
  const list = [...values]
  return list.length
    ? sql`array[${sql.join(
        list.map((value) => sql`${value}::text`),
        sql`, `,
      )}]::text[]`
    : sql`'{}'::text[]`
}

/**
 * Lote M do Sistema Zero Escola: o motor da junção no Members (o molde da J5). A prévia só lê; a
 * aplicação move os fatos de S para F numa transação por par, copia as criações (os bytes já
 * copiados antes), guarda cada linha no livro (`profile_merge_rows`) e o recibo; a volta desfaz pelo
 * livro, preservando o que F mudou depois.
 */
export class DrizzleProfileMergeRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  // ── A prévia ───────────────────────────────────────────────────────────────────────────────

  async preview(runId: string, pair: ProfileMergePair, target: ProfileMergeTargetFacts) {
    return this.db.transaction(
      async (tx) => {
        await this.assertSourceCanonical(tx, 'snapshot')
        const addresses = await this.addresses(tx, pair, target)
        const inventory = await this.inventory(tx, pair, addresses)
        if (inventory.items.length > PROFILE_MERGE_ITEM_MAX)
          throw new ProfileMergeTooManyItemsError()
        return {
          peer: 'members',
          runId,
          pair,
          moves: inventory.moves,
          kept: inventory.kept,
          items: inventory.items,
          inventoryHash: inventory.hash,
          previewedAt: this.clock().toISOString(),
        } satisfies ProfileMergePeerPreview
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }

  /** Os objetos que a aplicação vai pedir (lidos fora da transação, para a cópia dos bytes). */
  async objectPlan(
    pair: ProfileMergePair,
    target: ProfileMergeTargetFacts,
    choices: ProfileMergeChoices,
  ): Promise<ProfileMergeObjectPlan[]> {
    return this.db.transaction(
      async (tx) => {
        await this.assertSourceCanonical(tx, 'snapshot')
        const addresses = await this.addresses(tx, pair, target)
        const plan = await this.creationPlan(tx, pair, addresses, choices)
        return plan.flatMap((entry) => entry.objects)
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }

  // ── A aplicação ────────────────────────────────────────────────────────────────────────────

  async apply(
    request: ProfileMergePeerApplyRequest,
    target: ProfileMergeTargetFacts,
    copied: ReadonlySet<string>,
    assertCurrent: () => void,
  ): Promise<ProfileMergePeerReceipt> {
    const replay = await this.replay(request.runId, 'apply', request.consentHash)
    if (replay) return replay
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select set_config('lock_timeout', ${LOCK_TIMEOUT}, true)`)
      await this.lockPair(tx, request.pair, target.creatorAccountId)
      try {
        await assertCanonicalCreationSource(tx, async () => assertCurrent(), 'share')
      } catch {
        throw new ProfileMergeCreationSourceRequiredError('unknown')
      }
      for (const id of [request.pair.sourceProfileId, request.pair.targetProfileId].sort())
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`gamification:${id}`}, 0))`,
        )
      const [again] = rows<{ state: string }>(
        await tx.execute(
          sql`select state from members.profile_merge_runs where run_id = ${request.runId}::uuid for update`,
        ),
      )
      if (again) throw new ProfileMergeChangedError()
      const addresses = await this.addresses(tx, request.pair, target)
      const inventory = await this.inventory(tx, request.pair, addresses)
      if (inventory.hash !== request.inventoryHash) throw new ProfileMergeChangedError()
      assertCurrent()

      const ledger = new Ledger(request.runId)
      const counts = {
        moved: {} as ProfileMergeCounts,
        swapped: {} as ProfileMergeCounts,
        kept: { ...inventory.kept },
      }
      const columns = await this.columns(
        tx,
        MEMBERS_MERGE_FACT_TABLES.map((spec) => spec.table).concat(
          'activity_attempts',
          'gamification_profiles',
        ),
      )
      const chosen = (key: string) => request.choices[key]
      const schoolLessons = inventory.lessons.filter((id) => chosen(lessonItemKey(id)) === 'school')
      const familyLessons = inventory.lessons.filter((id) => chosen(lessonItemKey(id)) === 'family')

      for (const spec of [...MEMBERS_MERGE_FACT_TABLES, ACTIVITY_ATTEMPTS]) {
        const meta = columns.get(spec.table)
        if (!meta) throw new ProfileMergeChangedError()
        if (spec.lesson && schoolLessons.length)
          await this.swapLessons(
            tx,
            spec,
            meta,
            request.pair,
            addresses,
            schoolLessons,
            ledger,
            counts,
          )
        const excluded = spec.lesson ? [...schoolLessons, ...familyLessons] : []
        const where = sql`${ownerWhere(spec.owner, 's', request.pair.sourceProfileId)}${
          excluded.length ? sql` and not (s.lesson_id = any(${uuidArray(excluded)}))` : sql``
        } and not ${
          spec.policy === 'singleton'
            ? sql`exists (select 1 from ${table(spec.table)} f where ${ownerWhere(spec.owner, 'f', request.pair.targetProfileId)})`
            : collision(spec, request.pair.targetProfileId)
        }`
        const moved = await this.move(tx, spec, meta, where, 'source_to_target', addresses, ledger)
        if (moved) counts.moved[spec.table] = (counts.moved[spec.table] ?? 0) + moved
      }

      const rewards = ledger.rewards()
      if (rewards.xp || rewards.coins)
        await this.adjustRewards(tx, request.pair, rewards, columns, addresses, ledger)

      const creations = await this.creationPlan(tx, request.pair, addresses, request.choices)
      const wanted = creations.flatMap((entry) => entry.objects.map((object) => object.targetKey))
      if (wanted.some((key) => !copied.has(key))) throw new ProfileMergeChangedError()
      if (creations.length)
        await this.copyCreations(tx, request, addresses, creations, ledger, counts)
      assertCurrent()

      const now = this.clock()
      const receipt = receiptOf(
        request,
        'apply',
        counts.moved,
        counts.swapped,
        counts.kept,
        {},
        now,
      )
      await tx.execute(sql`insert into members.profile_merge_runs
        (run_id, source_profile_id, target_profile_id, state, consent_hash, inventory_hash, reward_deltas, apply_receipt, applied_at)
        values (${request.runId}::uuid, ${request.pair.sourceProfileId}::uuid, ${request.pair.targetProfileId}::uuid,
          'applied', ${request.consentHash}, ${request.inventoryHash}, ${JSON.stringify(rewards)}::jsonb,
          ${JSON.stringify(receipt)}::jsonb, ${now})`)
      await ledger.flush(tx)
      return receipt
    })
  }

  // ── A volta ────────────────────────────────────────────────────────────────────────────────

  async revert(
    request: ProfileMergePeerRevertRequest,
    target: ProfileMergeTargetFacts,
    assertCurrent: () => void,
  ): Promise<ProfileMergePeerReceipt> {
    const replay = await this.replay(request.runId, 'revert', request.consentHash)
    if (replay) return replay
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select set_config('lock_timeout', ${LOCK_TIMEOUT}, true)`)
      await this.lockPair(tx, request.pair, target.creatorAccountId)
      for (const id of [request.pair.sourceProfileId, request.pair.targetProfileId].sort())
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`gamification:${id}`}, 0))`,
        )
      const [run] = rows<{
        state: string
        consent_hash: string
        reward_deltas: { xp: number; coins: number; lifetime: number }
      }>(
        await tx.execute(
          sql`select state, consent_hash, reward_deltas from members.profile_merge_runs where run_id = ${request.runId}::uuid for update`,
        ),
      )
      const now = this.clock()
      const moved: ProfileMergeCounts = {}
      const preserved: ProfileMergeCounts = {}
      // Sem a aplicação (a resposta do par se perdeu antes de ela acontecer), nada a desfazer.
      if (!run) {
        const empty = receiptOf(request, 'revert', {}, {}, {}, {}, now)
        await tx.execute(sql`insert into members.profile_merge_runs
          (run_id, source_profile_id, target_profile_id, state, consent_hash, inventory_hash, reward_deltas, revert_receipt, applied_at, reverted_at)
          values (${request.runId}::uuid, ${request.pair.sourceProfileId}::uuid, ${request.pair.targetProfileId}::uuid,
            'reverted', ${request.consentHash}, null, '{}'::jsonb, ${JSON.stringify(empty)}::jsonb, null, ${now})`)
        return empty
      }
      if (run.consent_hash !== request.consentHash || run.state !== 'applied')
        throw new ProfileMergeChangedError()
      const addresses = await this.addresses(tx, request.pair, target)
      const ledgerRows = rows<{
        seq: number
        table_name: string
        op: string
        key_after: Json | null
        original: Json | null
        after: Json | null
      }>(
        await tx.execute(
          sql`select seq, table_name, op, key_after, original, after from members.profile_merge_rows where run_id = ${request.runId}::uuid order by seq desc`,
        ),
      )
      const tables = [...new Set(ledgerRows.map((row) => row.table_name))]
      const columns = await this.columns(tx, tables)
      const effects = { graphChanged: false }
      for (const entry of ledgerRows) {
        assertCurrent()
        const meta = columns.get(entry.table_name)
        if (!meta) throw new ProfileMergeChangedError()
        const outcome = await this.undo(tx, entry, meta, addresses, now, effects)
        const bucket = outcome === 'undone' ? moved : preserved
        bucket[entry.table_name] = (bucket[entry.table_name] ?? 0) + 1
      }
      // O grafo do Pinta de F mudou (as cópias viraram lápide): uma época nova, como o gravador.
      if (effects.graphChanged)
        await tx.execute(sql`update members.learning_creation_inventory_floors
          set graph_epoch = graph_epoch + 1
          where subject_kind = 'learner_profile' and subject_id = ${addresses.target.profileId}::uuid and tool = 'pinta'`)
      const receipt = receiptOf(request, 'revert', moved, {}, {}, preserved, now)
      await tx.execute(sql`update members.profile_merge_runs
        set state = 'reverted', revert_receipt = ${JSON.stringify(receipt)}::jsonb, reverted_at = ${now}
        where run_id = ${request.runId}::uuid`)
      return receipt
    })
  }

  // ── Apoio ──────────────────────────────────────────────────────────────────────────────────

  private async replay(runId: string, action: 'apply' | 'revert', consentHash: string) {
    const [row] = rows<{
      state: string
      consent_hash: string
      apply_receipt: unknown
      revert_receipt: unknown
    }>(
      await this.db.execute(
        sql`select state, consent_hash, apply_receipt, revert_receipt from members.profile_merge_runs where run_id = ${runId}::uuid`,
      ),
    )
    if (!row) return null
    if (row.consent_hash !== consentHash) throw new ProfileMergeChangedError()
    const stored = (
      action === 'apply' ? row.apply_receipt : row.revert_receipt
    ) as ProfileMergePeerReceipt | null
    if (stored) return { ...stored, replay: true }
    if (action === 'apply') throw new ProfileMergeChangedError()
    return null
  }

  /** A fonte das criações precisa estar em `canonical` (a recusa tipada). */
  private async assertSourceCanonical(tx: Tx, access: 'snapshot') {
    const state = await readCreationSourceState(tx, { beforeSql: async () => {} }, access).catch(
      () => null,
    )
    if (state?.mode !== 'canonical')
      throw new ProfileMergeCreationSourceRequiredError(state?.mode ?? 'unknown')
  }

  /** A ordem de travas do Members: a conta criadora de F, os dois perfis e as duas cotas, em ordem. */
  private async lockPair(tx: Tx, pair: ProfileMergePair, targetCreator: string) {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${targetCreator}`},0))`,
    )
    const ids = [pair.sourceProfileId, pair.targetProfileId].sort()
    for (const id of ids)
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`learner-profile:${id}`},0))`,
      )
    for (const id of ids)
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${id}`},0))`,
      )
  }

  /** As âncoras dos dois: F pronto no canônico (a âncora e a linha com a conta criadora do Auth). */
  private async addresses(
    tx: Executor,
    pair: ProfileMergePair,
    target: ProfileMergeTargetFacts,
  ): Promise<Addresses> {
    const generations = rows<{
      subject_id: string
      auth_created_at: string
      creator_account_snapshot_id: string | null
    }>(
      await tx.execute(sql`select subject_id::text, to_char(auth_created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as auth_created_at, creator_account_snapshot_id::text
        from members.creation_subject_generations
        where subject_kind = 'learner_profile' and subject_id = any(${uuidArray([pair.sourceProfileId, pair.targetProfileId])})`),
    )
    const profiles = rows<{
      profile_id: string
      creator_account_snapshot_id: string | null
      institution_origin_sha256: string | null
    }>(
      await tx.execute(sql`select profile_id::text, creator_account_snapshot_id::text, institution_origin_sha256
        from members.canonical_learner_profiles where profile_id = any(${uuidArray([pair.sourceProfileId, pair.targetProfileId])})`),
    )
    const gen = (id: string) => generations.find((row) => row.subject_id === id)
    const prof = (id: string) => profiles.find((row) => row.profile_id === id)
    const targetGeneration = gen(pair.targetProfileId)
    const targetProfile = prof(pair.targetProfileId)
    if (
      !targetGeneration ||
      targetGeneration.creator_account_snapshot_id !== target.creatorAccountId ||
      !targetProfile ||
      targetProfile.creator_account_snapshot_id !== target.creatorAccountId
    )
      throw new ProfileMergeTargetNotReadyError()
    return {
      source: {
        profileId: pair.sourceProfileId,
        generation: gen(pair.sourceProfileId)?.auth_created_at ?? '',
        institutionHash: prof(pair.sourceProfileId)?.institution_origin_sha256 ?? null,
      },
      target: {
        profileId: pair.targetProfileId,
        generation: targetGeneration.auth_created_at,
        creatorAccountId: target.creatorAccountId,
      },
    }
  }

  private async columns(
    tx: Executor,
    tables: readonly string[],
  ): Promise<Map<string, TableColumns>> {
    const found = rows<{ table_name: string; column_name: string; is_generated: string }>(
      await tx.execute(sql`select table_name, column_name, is_generated from information_schema.columns
        where table_schema = 'members' and table_name = any(${textArray([...new Set(tables)])})
        order by table_name, ordinal_position`),
    )
    const out = new Map<string, TableColumns>()
    for (const row of found) {
      const entry = out.get(row.table_name) ?? {
        all: new Set<string>(),
        insertable: [],
        account: null,
        inst: false,
      }
      entry.all.add(row.column_name)
      if (row.is_generated === 'NEVER') entry.insertable.push(row.column_name)
      out.set(row.table_name, entry)
    }
    for (const entry of out.values()) {
      entry.account = ACCOUNT_COLUMNS.find((column) => entry.all.has(column)) ?? null
      entry.inst = entry.all.has(INST_COLUMN)
    }
    return out
  }

  /**
   * O inventário do par: o que vai, o que fica, os itens que colidem e o hash (as linhas de S e as
   * de F nas chaves que colidem, pelo conteúdo).
   */
  private async inventory(tx: Executor, pair: ProfileMergePair, addresses: Addresses) {
    const moves: ProfileMergeCounts = {}
    const kept: ProfileMergeCounts = {}
    const digests: string[] = []
    const lessonSet = new Set<string>()
    for (const spec of [...MEMBERS_MERGE_FACT_TABLES, ACTIVITY_ATTEMPTS]) {
      const [stat] = rows<{
        total: number
        colliding: number
        digest: string | null
        target_digest: string | null
      }>(
        await tx.execute(sql`select
          (select count(*)::int from ${table(spec.table)} s where ${ownerWhere(spec.owner, 's', pair.sourceProfileId)}) as total,
          (select count(*)::int from ${table(spec.table)} s where ${ownerWhere(spec.owner, 's', pair.sourceProfileId)} and ${
            spec.policy === 'singleton'
              ? sql`exists (select 1 from ${table(spec.table)} f where ${ownerWhere(spec.owner, 'f', pair.targetProfileId)})`
              : collision(spec, pair.targetProfileId)
          }) as colliding,
          (select md5(string_agg(md5(to_jsonb(s)::text), ',' order by md5(to_jsonb(s)::text))) from ${table(spec.table)} s where ${ownerWhere(spec.owner, 's', pair.sourceProfileId)}) as digest,
          (select md5(string_agg(md5(to_jsonb(f)::text), ',' order by md5(to_jsonb(f)::text))) from ${table(spec.table)} f where ${ownerWhere(spec.owner, 'f', pair.targetProfileId)} and ${
            spec.key.length
              ? sql`exists (select 1 from ${table(spec.table)} s where ${ownerWhere(spec.owner, 's', pair.sourceProfileId)} and ${sameKey(spec, 'f', 's')})`
              : sql`false`
          }) as target_digest`),
      )
      digests.push(`${spec.table}:${stat?.digest ?? ''}:${stat?.target_digest ?? ''}`)
      const total = stat?.total ?? 0
      const colliding = stat?.colliding ?? 0
      if (spec.lesson && colliding) {
        for (const row of rows<{ lesson_id: string }>(
          await tx.execute(sql`select distinct s.lesson_id::text as lesson_id from ${table(spec.table)} s
            where ${ownerWhere(spec.owner, 's', pair.sourceProfileId)} and ${collision(spec, pair.targetProfileId)}`),
        ))
          lessonSet.add(row.lesson_id)
      } else if (colliding) kept[spec.table] = colliding
      if (total - (spec.lesson ? 0 : colliding) > 0)
        moves[spec.table] = total - (spec.lesson ? 0 : colliding)
    }
    for (const entry of MEMBERS_MERGE_KEPT_TABLES) {
      const [stat] = rows<{ total: number }>(
        await tx.execute(
          sql`select count(*)::int as total from ${table(entry.table)} s where ${ownerWhere(entry.owner, 's', pair.sourceProfileId)}`,
        ),
      )
      if (stat?.total) kept[entry.table] = stat.total
    }
    const lessons = [...lessonSet].sort()
    const items: ProfileMergeItem[] = []
    if (lessons.length) {
      const info = rows<{
        id: string
        title: string
        school_at: string | null
        family_at: string | null
      }>(
        await tx.execute(sql`select l.id::text, l.title,
          (select to_char(c.completed_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') from members.lesson_completions c where c.user_id = ${pair.sourceProfileId}::uuid and c.subject_kind = 'learner_profile' and c.lesson_id = l.id) as school_at,
          (select to_char(c.completed_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') from members.lesson_completions c where c.user_id = ${pair.targetProfileId}::uuid and c.subject_kind = 'learner_profile' and c.lesson_id = l.id) as family_at
          from members.lessons l where l.id = any(${uuidArray(lessons)})`),
      )
      for (const id of lessons) {
        const lesson = info.find((row) => row.id === id)
        items.push({
          key: lessonItemKey(id),
          kind: 'lesson',
          label: (lesson?.title ?? 'Aula').slice(0, 160),
          school: {
            at: lesson?.school_at ?? null,
            summary: lesson?.school_at ? 'Concluída' : 'Começada',
          },
          family: {
            at: lesson?.family_at ?? null,
            summary: lesson?.family_at ? 'Concluída' : 'Começada',
          },
        })
      }
    }
    // As criações canônicas de S: o que é copiado, o que fica e os rascunhos da aula nos dois.
    const creations = rows<Json>(
      await tx.execute(sql`select s.id::text, s.tool::text as tool, s.item_id, s.kind, s.name, s.revision, s.storage_ref, s.bytes,
          to_char(s.item_updated_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as updated_at,
          md5(to_jsonb(s)::text) as digest,
          (select md5(to_jsonb(f)::text) from members.learning_creations f where f.subject_kind = 'learner_profile' and f.subject_id = ${pair.targetProfileId}::uuid and f.tool = s.tool and f.item_id = s.item_id) as target_digest,
          (select to_char(f.item_updated_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') from members.learning_creations f where f.subject_kind = 'learner_profile' and f.subject_id = ${pair.targetProfileId}::uuid and f.tool = s.tool and f.item_id = s.item_id) as target_updated_at
        from members.learning_creations s
        where s.subject_kind = 'learner_profile' and s.subject_id = ${pair.sourceProfileId}::uuid and s.deleted_at is null and s.storage_ref is not null
        order by s.id`),
    )
    // As linhas de S que andam com as criações (a cabeça e os objetos selados do Estúdio, as
    // unidades e os objetos do Pinta e os pisos): o inventário muda se qualquer uma mudar. As de F
    // não entram (F segue em uso em casa; o piso de F é somado na hora, sob as travas).
    for (const companion of CREATION_COMPANIONS) {
      const [stat] = rows<{ digest: string | null }>(
        await tx.execute(sql`select md5(string_agg(md5(to_jsonb(s)::text), ',' order by md5(to_jsonb(s)::text))) as digest
          from ${table(companion)} s where s.subject_kind = 'learner_profile'
          and s.subject_id = ${pair.sourceProfileId}::uuid`),
      )
      digests.push(`${companion}:${stat?.digest ?? ''}`)
    }
    const targetFloors = await this.floorsOf(tx, pair.targetProfileId)
    let bytes = 0
    const perTool = new Map<string, number>()
    for (const row of creations) {
      digests.push(`creation:${row.digest}:${row.target_digest ?? ''}`)
      const tool = String(row.tool)
      if (!MERGE_COPIED_TOOLS.has(tool)) {
        kept.learning_creations_other = (kept.learning_creations_other ?? 0) + 1
        continue
      }
      // A paleta do Pinta é uma por perfil, presa à geração do piso: vai só quando F ainda não tem
      // o Pinta (nem a paleta nem o piso); senão a de F fica e a de S fica guardada em S.
      if (isMergePaletteRow(row) && (row.target_digest || targetFloors.has('pinta'))) {
        kept.learning_creations_palette = (kept.learning_creations_palette ?? 0) + 1
        continue
      }
      if (row.target_digest) {
        if (MERGE_LESSON_TOOLS.has(tool))
          items.push({
            key: creationItemKey(tool, String(row.item_id)),
            kind: 'creation',
            label: String(row.name || 'Rascunho da aula').slice(0, 160),
            school: {
              at: (row.updated_at as string | null) ?? null,
              summary: `Revisão ${row.revision}`,
            },
            family: {
              at: (row.target_updated_at as string | null) ?? null,
              summary: 'Rascunho de casa',
            },
          })
        else kept.learning_creations_collision = (kept.learning_creations_collision ?? 0) + 1
        continue
      }
      moves.learning_creations = (moves.learning_creations ?? 0) + 1
      bytes += Number(row.bytes ?? 0)
      perTool.set(tool, (perTool.get(tool) ?? 0) + 1)
    }
    if (bytes || perTool.size) {
      const usage = rows<{ tool: string; items: number; bytes: number }>(
        await tx.execute(sql`select tool::text as tool, count(*)::int as items, coalesce(sum(bytes),0)::bigint as bytes
          from members.learning_creations where subject_kind = 'learner_profile' and subject_id = ${pair.targetProfileId}::uuid
          and deleted_at is null and storage_ref is not null group by tool`),
      )
      const total = usage.reduce((sum, row) => sum + Number(row.bytes), 0) + bytes
      if (
        total > CREATION_LIMITS.maxTotalBytes ||
        [...perTool].some(
          ([tool, count]) =>
            count + (usage.find((row) => row.tool === tool)?.items ?? 0) >
            CREATION_LIMITS.maxItemsPerTool,
        )
      )
        throw new ProfileMergeQuotaExceededError()
    }
    void addresses
    return {
      moves,
      kept,
      items: items.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)),
      lessons,
      hash: sha256Hex(
        JSON.stringify({ purpose: 'members_profile_merge_inventory_v1', pair, digests }),
      ),
    }
  }

  /** Move as linhas do `where` (alias `s`) de um dono para o outro, guardando cada uma no livro. */
  private async move(
    tx: Tx,
    spec: Pick<MergeFactTable, 'table' | 'owner' | 'reward'>,
    meta: TableColumns,
    where: SQL,
    direction: 'source_to_target' | 'target_to_source',
    addresses: Addresses,
    ledger: Ledger,
  ): Promise<number> {
    const owner = ownerColumns(spec.owner)
    const toTarget = direction === 'source_to_target'
    const sets: SQL[] = [
      sql`${ident(owner.id)} = ${toTarget ? addresses.target.profileId : addresses.source.profileId}::uuid`,
    ]
    if (meta.account)
      sets.push(
        sql`${ident(meta.account)} = ${toTarget ? addresses.target.creatorAccountId : null}::uuid`,
      )
    if (meta.inst)
      sets.push(sql`${ident(INST_COLUMN)} = ${toTarget ? null : addresses.source.institutionHash}`)
    const result = rows<{ original: Json; after: Json }>(
      await tx.execute(sql`with picked as (
          select s.ctid as rid, to_jsonb(s) as original from ${table(spec.table)} s where ${where} for update
        )
        update ${table(spec.table)} t set ${sql.join(sets, sql`, `)}
        from picked where t.ctid = picked.rid
        returning picked.original as original, to_jsonb(t) as after`),
    )
    for (const row of result)
      ledger.push({
        table: spec.table,
        op: toTarget ? 'to_target' : 'to_source',
        original: row.original,
        after: row.after,
        reward: toTarget ? spec.reward : undefined,
      })
    return result.length
  }

  /**
   * A aula escolhida "Escola": o que F tinha nela vai para S e o que S tinha vai para F. Tabelas de
   * chave natural: guardar a linha de F, apagar, mover a de S e devolver a de F com o dono S (na
   * mesma transação). Tabelas de id: só o dono muda.
   */
  private async swapLessons(
    tx: Tx,
    spec: MergeFactTable,
    meta: TableColumns,
    pair: ProfileMergePair,
    addresses: Addresses,
    lessons: readonly string[],
    ledger: Ledger,
    counts: { moved: ProfileMergeCounts; swapped: ProfileMergeCounts },
  ) {
    const inLessons = sql` and s.lesson_id = any(${uuidArray(lessons)})`
    if (!spec.key.length) {
      const back = await this.move(
        tx,
        spec,
        meta,
        sql`${ownerWhere(spec.owner, 's', pair.targetProfileId)}${inLessons}`,
        'target_to_source',
        addresses,
        ledger,
      )
      const forth = await this.move(
        tx,
        spec,
        meta,
        sql`${ownerWhere(spec.owner, 's', pair.sourceProfileId)}${inLessons}`,
        'source_to_target',
        addresses,
        ledger,
      )
      if (back) counts.swapped[spec.table] = (counts.swapped[spec.table] ?? 0) + back
      if (forth) counts.moved[spec.table] = (counts.moved[spec.table] ?? 0) + forth
      return
    }
    const gone = rows<{ original: Json }>(
      await tx.execute(sql`delete from ${table(spec.table)} s where ${ownerWhere(spec.owner, 's', pair.targetProfileId)}${inLessons}
        returning to_jsonb(s) as original`),
    )
    for (const row of gone)
      ledger.push({ table: spec.table, op: 'swap_out', original: row.original, after: null })
    const forth = await this.move(
      tx,
      spec,
      meta,
      sql`${ownerWhere(spec.owner, 's', pair.sourceProfileId)}${inLessons}`,
      'source_to_target',
      addresses,
      ledger,
    )
    if (forth) counts.moved[spec.table] = (counts.moved[spec.table] ?? 0) + forth
    const owner = ownerColumns(spec.owner)
    for (const row of gone) {
      const moved: Json = { ...row.original, [owner.id]: addresses.source.profileId }
      if (meta.account) moved[meta.account] = null
      if (meta.inst) moved[INST_COLUMN] = addresses.source.institutionHash
      const after = await this.insertJson(tx, spec.table, meta, moved)
      ledger.push({ table: spec.table, op: 'swap_in', original: row.original, after })
    }
    if (gone.length) counts.swapped[spec.table] = (counts.swapped[spec.table] ?? 0) + gone.length
  }

  private async insertJson(
    tx: Executor,
    name: string,
    meta: TableColumns,
    row: Json,
  ): Promise<Json> {
    const cols = sql.join(
      meta.insertable.map((column) => ident(column)),
      sql`, `,
    )
    const [inserted] = rows<{ after: Json }>(
      await tx.execute(sql`insert into ${table(name)} as ins (${cols})
        select ${cols} from jsonb_populate_record(null::${table(name)}, ${JSON.stringify(row)}::jsonb)
        returning to_jsonb(ins.*) as after`),
    )
    if (!inserted) throw new ProfileMergeChangedError()
    return inserted.after
  }

  /** O total de XP e o saldo de moedas de F somam o que foi; o de S diminui igual. */
  private async adjustRewards(
    tx: Tx,
    pair: ProfileMergePair,
    rewards: { xp: number; coins: number; lifetime: number },
    columns: Map<string, TableColumns>,
    addresses: Addresses,
    ledger: Ledger,
  ) {
    const meta = columns.get('gamification_profiles')
    if (!meta) throw new ProfileMergeChangedError()
    const [target] = rows<{ id: string }>(
      await tx.execute(
        sql`select id::text from members.gamification_profiles where user_id = ${pair.targetProfileId}::uuid and audience = 'kids' for update`,
      ),
    )
    if (!target) {
      // F ainda sem perfil de gamificação: o de S vai inteiro (os eventos de S já foram).
      await this.move(
        tx,
        { table: 'gamification_profiles', owner: 'user_audience' },
        meta,
        ownerWhere('user_audience', 's', pair.sourceProfileId),
        'source_to_target',
        addresses,
        ledger,
      )
      ledger.applied = { xp: 0, coins: 0, lifetime: 0 }
      return
    }
    await tx.execute(sql`update members.gamification_profiles
      set xp = xp + ${rewards.xp}, coin_balance = greatest(0, coin_balance + ${rewards.coins}),
        lifetime_coins_earned = lifetime_coins_earned + ${rewards.lifetime}, updated_at = now()
      where id = ${target.id}::uuid`)
    await tx.execute(sql`update members.gamification_profiles
      set xp = greatest(0, xp - ${rewards.xp}), coin_balance = greatest(0, coin_balance - ${rewards.coins}),
        lifetime_coins_earned = greatest(0, lifetime_coins_earned - ${rewards.lifetime}), updated_at = now()
      where user_id = ${pair.sourceProfileId}::uuid and audience = 'kids'`)
    ledger.applied = { xp: rewards.xp, coins: rewards.coins, lifetime: rewards.lifetime }
  }

  /** Os pisos de um sujeito, por ferramenta (a linha inteira). */
  private async floorsOf(tx: Executor, profileId: string): Promise<Map<string, Json>> {
    const found = rows<{ tool: string; row: Json }>(
      await tx.execute(sql`select s.tool::text as tool, to_jsonb(s) as row from members.learning_creation_inventory_floors s
        where s.subject_kind = 'learner_profile' and s.subject_id = ${profileId}::uuid`),
    )
    return new Map(found.map((entry) => [entry.tool, entry.row]))
  }

  /**
   * As criações que a aplicação copia: as vivas de S que F não tem (todas as ferramentas, a paleta
   * do Pinta só quando F ainda não tem o Pinta) e os rascunhos da aula que existem nos dois com a
   * escolha "Escola" (uma revisão nova em F).
   */
  private async creationPlan(
    tx: Executor,
    pair: ProfileMergePair,
    addresses: Addresses,
    choices: ProfileMergeChoices,
  ): Promise<CreationPlanRow[]> {
    const found = rows<{ row: Json; target: Json | null }>(
      await tx.execute(sql`select to_jsonb(s) as row,
          (select to_jsonb(f) from members.learning_creations f where f.subject_kind = 'learner_profile' and f.subject_id = ${pair.targetProfileId}::uuid and f.tool = s.tool and f.item_id = s.item_id) as target
        from members.learning_creations s
        where s.subject_kind = 'learner_profile' and s.subject_id = ${pair.sourceProfileId}::uuid and s.deleted_at is null
          and s.storage_ref is not null and s.tool::text = any(${textArray([...MERGE_COPIED_TOOLS])})
        order by s.id`),
    )
    const targetFloors = await this.floorsOf(tx, pair.targetProfileId)
    const plan: CreationPlanRow[] = []
    for (const { row, target } of found) {
      const tool = String(row.tool)
      if (isMergePaletteRow(row) && (target || targetFloors.has('pinta'))) continue
      if (
        target &&
        !(
          MERGE_LESSON_TOOLS.has(tool) &&
          choices[creationItemKey(tool, String(row.item_id))] === 'school'
        )
      )
        continue
      const keys = mergeCreationObjectKeys(
        {
          tool,
          item_id: String(row.item_id),
          storage_ref: row.storage_ref as string,
          parts: row.parts,
        },
        pair.sourceProfileId,
      )
      const revision = target
        ? Math.max(Number(target.revision ?? 0), Number(target.last_reserved_revision ?? 0)) + 1
        : Number(row.revision)
      const objects = keys.map((sourceKey, index) => {
        const mapped = mergeTargetObjectKey(sourceKey, addresses.source, addresses.target)
        return {
          sourceKey,
          targetKey:
            index === 0 && target ? mergeTargetObjectKeyAtRevision(mapped, revision) : mapped,
        }
      })
      plan.push({ row, mode: target ? 'replace' : 'copy', targetRow: target, revision, objects })
    }
    return plan
  }

  /** Os marcadores do gravador verificado só para o comando seguinte (a régua da V4). */
  private async markers(
    tx: Executor,
    marks: { studio: boolean; palette: boolean; graph: boolean },
  ) {
    await tx.execute(sql`select set_config('members.studio_sealed_writer',${marks.studio ? 'studio-sealed-v1' : ''},true),
      set_config('members.pinta_palette_writer',${marks.palette ? 'palette-cas-v1' : ''},true),
      set_config('members.pinta_graph_writer',${marks.graph ? 'unit-v1' : ''},true)`)
  }

  /**
   * Grava as criações copiadas como a importação da V4 grava as do histórico, na mesma ordem (os
   * pisos, as cabeças seladas, as linhas, os objetos, as unidades): a linha inteira de S, com o dono
   * F, as chaves de F, a proveniência da junção e um id derivado. O piso que F já tem recebe o de S
   * (a versão exigida e a leitura causal), e o do Pinta ganha uma época nova do grafo.
   */
  private async copyCreations(
    tx: Tx,
    request: ProfileMergePeerApplyRequest,
    addresses: Addresses,
    plan: readonly CreationPlanRow[],
    ledger: Ledger,
    counts: { moved: ProfileMergeCounts; swapped: ProfileMergeCounts },
  ) {
    const columns = await this.columns(tx, [
      'learning_creations',
      'learning_lesson_creation_objects',
      'learning_molda_objects',
      ...CREATION_COMPANIONS,
    ])
    const meta = (name: string) => {
      const found = columns.get(name)
      if (!found) throw new ProfileMergeChangedError()
      return found
    }
    const creations = meta('learning_creations')
    const ownedByF = {
      subject_id: addresses.target.profileId,
      creator_account_snapshot_id: addresses.target.creatorAccountId,
      provenance: 'profile_merge',
      import_admission_id: null,
      profile_merge_run_id: request.runId,
    }
    const pending = Object.fromEntries(
      [...creations.all]
        .filter((column) => column.startsWith('pending_') || column === 'backfill_ticket')
        .map((column) => [column, null]),
    )
    // 1. Os pisos das ferramentas que recebem criações.
    const sourceFloors = await this.floorsOf(tx, addresses.source.profileId)
    const targetFloors = await this.floorsOf(tx, addresses.target.profileId)
    const tools = new Set(plan.map((entry) => String(entry.row.tool)))
    const graphChanged = plan.some(
      (entry) => entry.row.tool === 'pinta' && !isMergePaletteRow(entry.row),
    )
    for (const tool of tools) {
      const source = sourceFloors.get(tool)
      const target = targetFloors.get(tool)
      if (!target) {
        if (!source) continue
        await this.markers(
          tx,
          mergeWriterMarkers({
            table: 'learning_creation_inventory_floors',
            paletteGeneration: source.palette_generation,
          }),
        )
        const after = await this.insertJson(
          tx,
          'learning_creation_inventory_floors',
          meta('learning_creation_inventory_floors'),
          {
            ...source,
            ...ownedByF,
          },
        )
        ledger.push({
          table: 'learning_creation_inventory_floors',
          op: 'object_copy',
          original: source,
          after,
        })
        continue
      }
      const bump = tool === 'pinta' && graphChanged ? 1 : 0
      const [after] = rows<{ after: Json }>(
        await tx.execute(sql`update members.learning_creation_inventory_floors f
          set required_version = greatest(f.required_version, ${Number(source?.required_version ?? 1)}),
            requires_causal_read = f.requires_causal_read or ${source?.requires_causal_read === true},
            graph_epoch = f.graph_epoch + ${bump}
          where f.subject_kind = 'learner_profile' and f.subject_id = ${addresses.target.profileId}::uuid and f.tool::text = ${tool}
          returning to_jsonb(f) as after`),
      )
      if (!after) throw new ProfileMergeChangedError()
      ledger.push({
        table: 'learning_creation_inventory_floors',
        op: 'creation_replace',
        original: target,
        after: after.after,
      })
    }
    for (const entry of plan) {
      const tool = String(entry.row.tool)
      const itemId = String(entry.row.item_id)
      const main = entry.objects[0]?.targetKey ?? null
      const sourceKeys = entry.objects.map((object) => object.sourceKey)
      const targetOf = new Map(entry.objects.map((object) => [object.sourceKey, object.targetKey]))
      // 2. A cabeça do Estúdio selado (a geração que o gravador confere), antes da linha.
      if (tool === 'studio' && entry.mode === 'copy') {
        const heads = rows<{ row: Json; taken: boolean }>(
          await tx.execute(sql`select to_jsonb(s) as row, exists (select 1 from members.learning_studio_sealed_heads f
              where f.subject_kind = 'learner_profile' and f.subject_id = ${addresses.target.profileId}::uuid and f.item_id = s.item_id) as taken
            from members.learning_studio_sealed_heads s
            where s.subject_kind = 'learner_profile' and s.subject_id = ${addresses.source.profileId}::uuid and s.item_id = ${itemId}`),
        )
        for (const head of heads) {
          if (head.taken) throw new ProfileMergeChangedError()
          await this.markers(tx, mergeWriterMarkers({ table: 'learning_studio_sealed_heads' }))
          const after = await this.insertJson(
            tx,
            'learning_studio_sealed_heads',
            meta('learning_studio_sealed_heads'),
            {
              ...head.row,
              ...ownedByF,
            },
          )
          ledger.push({
            table: 'learning_studio_sealed_heads',
            op: 'object_copy',
            original: head.row,
            after,
          })
        }
      }
      // 3. A linha da criação.
      await this.markers(
        tx,
        mergeWriterMarkers({ table: 'learning_creations', tool, itemId, kind: entry.row.kind }),
      )
      if (entry.mode === 'copy') {
        const copy: Json = {
          ...entry.row,
          ...pending,
          ...ownedByF,
          id: mergeCopiedRowId(request.runId, String(entry.row.id)),
          storage_ref: main,
        }
        const after = await this.insertJson(tx, 'learning_creations', creations, copy)
        ledger.push({
          table: 'learning_creations',
          op: 'creation_copy',
          original: entry.row,
          after,
        })
        counts.moved.learning_creations = (counts.moved.learning_creations ?? 0) + 1
      } else if (entry.targetRow) {
        const keep = new Set([
          'id',
          'subject_kind',
          'subject_id',
          'creator_account_snapshot_id',
          'audience',
          'tool',
          'item_id',
          'created_at',
          'deleted_at',
          'provenance',
          'import_admission_id',
          'profile_merge_run_id',
        ])
        const content = Object.fromEntries(
          Object.entries(entry.row).filter(([column]) => !keep.has(column)),
        )
        const replaced: Json = {
          ...entry.targetRow,
          ...content,
          ...pending,
          revision: entry.revision,
          last_reserved_revision: entry.revision,
          storage_ref: main,
        }
        const sets = creations.insertable
          .filter((column) => !keep.has(column) && column in replaced)
          .map((column) => sql`${ident(column)} = r.${ident(column)}`)
        const [after] = rows<{ after: Json }>(
          await tx.execute(sql`update members.learning_creations t set ${sql.join(sets, sql`, `)}
            from jsonb_populate_record(null::members.learning_creations, ${JSON.stringify(replaced)}::jsonb) r
            where t.id = ${String(entry.targetRow.id)}::uuid and t.revision = ${Number(entry.targetRow.revision)}
              and t.last_reserved_revision = ${Number(entry.targetRow.last_reserved_revision)}
            returning to_jsonb(t) as after`),
        )
        if (!after) throw new ProfileMergeChangedError()
        ledger.push({
          table: 'learning_creations',
          op: 'creation_replace',
          original: entry.targetRow,
          after: after.after,
        })
        counts.swapped.learning_creations = (counts.swapped.learning_creations ?? 0) + 1
      }
      await this.markers(tx, { studio: false, palette: false, graph: false })
      // 4. As filas dos objetos pelas chaves vivas de S: a da aula, a do Molda, a do Estúdio selado e
      // a do Pinta causal (cada linha com a chave de F).
      const queue = MERGE_LESSON_TOOLS.has(tool)
        ? 'learning_lesson_creation_objects'
        : tool === 'molda'
          ? 'learning_molda_objects'
          : tool === 'studio'
            ? 'learning_studio_sealed_objects'
            : tool === 'pinta'
              ? 'learning_pinta_causal_objects'
              : null
      if (!queue) continue
      const queued = rows<{ row: Json }>(
        await tx.execute(sql`select to_jsonb(q) as row from ${table(queue)} q
          where q.subject_kind = 'learner_profile' and q.subject_id = ${addresses.source.profileId}::uuid and q.object_key = any(${textArray(sourceKeys)})
          order by q.object_key`),
      )
      for (const { row } of queued) {
        const targetKey = targetOf.get(String(row.object_key))
        if (!targetKey) continue
        const copy: Json = {
          ...row,
          id: mergeCopiedRowId(request.runId, String(row.id)),
          subject_id: addresses.target.profileId,
          creator_account_snapshot_id: addresses.target.creatorAccountId,
          object_key: targetKey,
          locked_at: null,
          attempts: 0,
        }
        if (queue !== 'learning_molda_objects') {
          copy.provenance = 'profile_merge'
          copy.import_admission_id = null
          copy.profile_merge_run_id = request.runId
        }
        if (queue === 'learning_lesson_creation_objects') {
          copy.auth_created_at = addresses.target.generation
          copy.ticket_hash = null
          if (row.role === 'main') copy.revision = entry.revision
        }
        const after = await this.insertJson(tx, queue, meta(queue), copy)
        ledger.push({ table: queue, op: 'object_copy', original: row, after })
      }
    }
    // 5. As unidades do grafo do Pinta (a idempotência das operações): a em voo entra vencida.
    if (graphChanged) {
      const units = rows<{ row: Json }>(
        await tx.execute(sql`select to_jsonb(s) as row from members.learning_pinta_causal_units s
          where s.subject_kind = 'learner_profile' and s.subject_id = ${addresses.source.profileId}::uuid
            and not exists (select 1 from members.learning_pinta_causal_units f
              where f.subject_kind = 'learner_profile' and f.subject_id = ${addresses.target.profileId}::uuid and f.op_id = s.op_id)
          order by s.op_id`),
      )
      for (const { row } of units) {
        const after = await this.insertJson(
          tx,
          'learning_pinta_causal_units',
          meta('learning_pinta_causal_units'),
          {
            ...mergePintaUnitCopy(row),
            ...ownedByF,
          },
        )
        ledger.push({
          table: 'learning_pinta_causal_units',
          op: 'object_copy',
          original: row,
          after,
        })
      }
    }
  }

  /** Desfaz uma linha do livro; o que F mudou depois da junção fica onde está. */
  private async undo(
    tx: Tx,
    entry: { table_name: string; op: string; original: Json | null; after: Json | null },
    meta: TableColumns,
    addresses: Addresses,
    now: Date,
    effects: { graphChanged: boolean },
  ): Promise<'undone' | 'preserved'> {
    const name = entry.table_name
    // A linha pela chave (o id, ou o dono e a chave natural), nunca por varredura do conteúdo.
    const locate = (row: Json): SQL => {
      const spec = MEMBERS_MERGE_FACT_TABLES.find((candidate) => candidate.table === name)
      const keyColumns = meta.all.has('id')
        ? ['id']
        : spec
          ? [
              ownerColumns(spec.owner).id,
              ...Object.keys(ownerColumns(spec.owner).fixed),
              ...spec.key,
            ]
          : ['subject_kind', 'subject_id', 'tool']
      return sql`(${sql.join(
        keyColumns.map((column) => sql`t.${ident(column)}`),
        sql`, `,
      )}) is not distinct from (select ${sql.join(
        keyColumns.map((column) => sql`r.${ident(column)}`),
        sql`, `,
      )} from jsonb_populate_record(null::${table(name)}, ${JSON.stringify(row)}::jsonb) r)`
    }
    const unchanged = async () => {
      if (!entry.after) return false
      const [hit] = rows<{ ok: boolean }>(
        await tx.execute(sql`select exists (select 1 from ${table(name)} t where ${locate(entry.after)}
          and to_jsonb(t) = ${JSON.stringify(entry.after)}::jsonb) as ok`),
      )
      return hit?.ok === true
    }
    const restore = async (row: Json) => {
      const cols = meta.insertable.filter((column) => column in row)
      await tx.execute(sql`update ${table(name)} t set ${sql.join(
        cols.map((column) => sql`${ident(column)} = r.${ident(column)}`),
        sql`, `,
      )} from jsonb_populate_record(null::${table(name)}, ${JSON.stringify(row)}::jsonb) r
        where ${locate(entry.after as Json)}`)
    }
    switch (entry.op) {
      case 'to_target':
      case 'to_source':
        if (!entry.original || !(await unchanged())) return 'preserved'
        await restore(entry.original)
        return 'undone'
      case 'swap_in': {
        // A linha de F que foi para S volta a F quando o lugar dela em F está livre.
        if (!entry.original || !(await unchanged())) return 'preserved'
        await tx.execute(sql`delete from ${table(name)} t where ${locate(entry.after as Json)}`)
        try {
          await tx.execute(sql`savepoint profile_merge_swap`)
          await this.insertJson(tx, name, meta, entry.original)
          await tx.execute(sql`release savepoint profile_merge_swap`)
          return 'undone'
        } catch {
          await tx.execute(sql`rollback to savepoint profile_merge_swap`)
          await this.insertJson(tx, name, meta, entry.after as Json)
          return 'preserved'
        }
      }
      case 'swap_out':
        return 'undone'
      case 'creation_copy': {
        if (!entry.after || !(await unchanged())) return 'preserved'
        // A cópia vira lápide pelo gravador verificado da ferramenta dela (a régua da V4).
        const marks = mergeWriterMarkers({
          table: 'learning_creations',
          tool: entry.after.tool,
          itemId: entry.after.item_id,
          kind: entry.after.kind,
        })
        await this.markers(tx, marks)
        await tx.execute(sql`update members.learning_creations set deleted_at = ${now}
          where id = ${String(entry.after.id)}::uuid and deleted_at is null`)
        await this.markers(tx, { studio: false, palette: false, graph: false })
        if (marks.graph) effects.graphChanged = true
        return 'undone'
      }
      case 'creation_replace':
        if (!entry.original || !(await unchanged())) return 'preserved'
        if (name === 'learning_creation_inventory_floors') {
          // O piso de F volta à versão exigida e à leitura causal de antes; a época do grafo do
          // Pinta só anda para a frente (a volta muda o grafo de novo).
          await tx.execute(sql`update members.learning_creation_inventory_floors f
            set required_version = ${Number(entry.original.required_version ?? 1)},
              requires_causal_read = ${entry.original.requires_causal_read === true}
            where f.subject_kind = 'learner_profile' and f.subject_id = ${addresses.target.profileId}::uuid
              and f.tool::text = ${String(entry.original.tool)}`)
          if (entry.original.tool === 'pinta') effects.graphChanged = true
          return 'undone'
        }
        await restore(entry.original)
        return 'undone'
      case 'reward_adjust': {
        const applied = (entry.after ?? {}) as { xp?: number; coins?: number; lifetime?: number }
        await tx.execute(sql`update members.gamification_profiles
          set xp = greatest(0, xp - ${applied.xp ?? 0}), coin_balance = greatest(0, coin_balance - ${applied.coins ?? 0}),
            lifetime_coins_earned = greatest(0, lifetime_coins_earned - ${applied.lifetime ?? 0}), updated_at = now()
          where user_id = ${addresses.target.profileId}::uuid and audience = 'kids'`)
        await tx.execute(sql`update members.gamification_profiles
          set xp = xp + ${applied.xp ?? 0}, coin_balance = coin_balance + ${applied.coins ?? 0},
            lifetime_coins_earned = lifetime_coins_earned + ${applied.lifetime ?? 0}, updated_at = now()
          where user_id = ${addresses.source.profileId}::uuid and audience = 'kids'`)
        return 'undone'
      }
      default:
        // As filas dos objetos e o piso copiados ficam: a retirada canônica cuida deles com a lápide.
        return 'preserved'
    }
  }
}

/** As tentativas da Biblioteca (a da escola e as de casa): sem chave natural, com a colisão própria. */
const ACTIVITY_ATTEMPTS: MergeFactTable = {
  table: 'activity_attempts',
  owner: 'profile',
  key: [],
  policy: 'move',
}

/** O livro da aplicação, gravado no fim da transação, em ordem. */
class Ledger {
  private readonly entries: {
    table: string
    op: string
    original: Json | null
    after: Json | null
    reward?: 'xp' | 'coins'
  }[] = []
  applied: { xp: number; coins: number; lifetime: number } | null = null

  constructor(private readonly runId: string) {}

  push(entry: (typeof this.entries)[number]) {
    this.entries.push(entry)
  }

  /** O XP e as moedas que foram para F (os eventos movidos de S). */
  rewards() {
    let xp = 0,
      coins = 0,
      lifetime = 0
    for (const entry of this.entries) {
      const amount = Number((entry.after as { amount?: unknown } | null)?.amount ?? 0)
      if (entry.reward === 'xp') xp += amount
      if (entry.reward === 'coins') {
        coins += amount
        if (amount > 0) lifetime += amount
      }
    }
    return { xp, coins, lifetime }
  }

  async flush(tx: Executor) {
    const all = [...this.entries]
    if (this.applied && (this.applied.xp || this.applied.coins || this.applied.lifetime))
      all.push({
        table: 'gamification_profiles',
        op: 'reward_adjust',
        original: null,
        after: this.applied,
      })
    for (let start = 0; start < all.length; start += 200) {
      const chunk = all.slice(start, start + 200)
      await tx.execute(sql`insert into members.profile_merge_rows (run_id, seq, table_name, op, original, after)
        values ${sql.join(
          chunk.map(
            (entry, index) =>
              sql`(${this.runId}::uuid, ${start + index + 1}, ${entry.table}, ${entry.op}, ${entry.original ? JSON.stringify(entry.original) : null}::jsonb, ${entry.after ? JSON.stringify(entry.after) : null}::jsonb)`,
          ),
          sql`, `,
        )}`)
    }
  }
}

function receiptOf(
  request: ProfileMergePeerApplyRequest | ProfileMergePeerRevertRequest,
  action: 'apply' | 'revert',
  moved: ProfileMergeCounts,
  swapped: ProfileMergeCounts,
  kept: ProfileMergeCounts,
  preserved: ProfileMergeCounts,
  now: Date,
): ProfileMergePeerReceipt {
  const base = {
    peer: 'members' as const,
    runId: request.runId,
    pair: request.pair,
    action,
    state: action === 'apply' ? ('applied' as const) : ('reverted' as const),
    consentHash: request.consentHash,
    moved,
    swapped,
    kept,
    preserved,
    completedAt: now.toISOString(),
  }
  return { ...base, replay: false, receiptHash: profileMergePeerReceiptHash(base) }
}
