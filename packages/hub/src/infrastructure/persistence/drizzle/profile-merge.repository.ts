import { canonicalJson } from '@sistemazero/core/creations'
import {
  PROFILE_MERGE_ITEM_MAX,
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
import { ProfileMergeChangedError } from '../../../domain/profile-merge/errors'
import type { Database } from './db'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Executor = Pick<Tx, 'execute'>
type Json = Record<string, unknown>
type LedgerRow = { table: string; op: 'to_target' | 'to_source'; original: Json; after: Json }

const STATUS_LABEL: Record<string, string> = {
  esperando: 'Esperando a professora',
  aprovado: 'Aprovado no mural',
}

function rows<T>(result: unknown): T[] {
  return [...(result as Iterable<T>)]
}
function wallItemKey(institutionId: string, blockId: string) {
  return `hub:wall_post:${institutionId}.${blockId}`
}

/** As tabelas da autoria no mural comum que passam a F (o resto do perfil fica em S, contado). */
const AUTHORSHIP: readonly { table: string; where: (id: string) => SQL }[] = [
  {
    table: 'general_content_subjects',
    where: (id) => sql`s.subject_kind = 'learner_profile' and s.subject_id = ${id}::uuid`,
  },
  {
    table: 'learning_publication_subjects',
    where: (id) => sql`s.subject_kind = 'learner_profile' and s.subject_id = ${id}::uuid`,
  },
  { table: 'threads', where: (id) => sql`s.author_id = ${id}::uuid` },
  { table: 'comments', where: (id) => sql`s.author_id = ${id}::uuid` },
]
/** O que fica em S, só contado: reações, leitura, participação, moderação e denúncias. */
const KEPT: readonly { table: string; column: string }[] = [
  { table: 'reactions', column: 'user_id' },
  { table: 'read_state', column: 'user_id' },
  { table: 'mutes_bans', column: 'user_id' },
  { table: 'wall_participants', column: 'profile_id' },
  { table: 'moderation_seen', column: 'user_id' },
  { table: 'reports', column: 'reporter_id' },
]

/**
 * Lote M do Sistema Zero Escola: o par Hub da junção do perfil da escola no da família.
 * `school_wall_posts` vai de S para F com a revisão, a impressão digital, a situação e a decisão da
 * professora como estão; o jogo vivo no mesmo bloco nos dois é um item. A autoria no mural comum
 * passa para F com o sujeito de F (a conta criadora, o nascimento e o hash do sujeito).
 */
export class DrizzleProfileMergeHubRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async preview(runId: string, pair: ProfileMergePair): Promise<ProfileMergePeerPreview> {
    return this.db.transaction(
      async (tx) => {
        const inventory = await this.inventory(tx, pair)
        return {
          peer: 'hub',
          runId,
          pair,
          moves: inventory.moves,
          kept: inventory.kept,
          items: inventory.items.slice(0, PROFILE_MERGE_ITEM_MAX),
          inventoryHash: inventory.hash,
          previewedAt: this.clock().toISOString(),
        }
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }

  async apply(
    request: ProfileMergePeerApplyRequest,
    target: ProfileMergeTargetFacts,
  ): Promise<ProfileMergePeerReceipt> {
    const replay = await this.replay(request.runId, 'apply', request.consentHash)
    if (replay) return replay
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select set_config('lock_timeout', '5s', true)`)
      await this.lock(tx, request.pair)
      const inventory = await this.inventory(tx, request.pair)
      if (inventory.hash !== request.inventoryHash) throw new ProfileMergeChangedError()
      const ledger: LedgerRow[] = []
      const moved: ProfileMergeCounts = {}
      const swapped: ProfileMergeCounts = {}
      const count = (bucket: ProfileMergeCounts, table: string, n: number) => {
        if (n) bucket[table] = (bucket[table] ?? 0) + n
      }
      const { sourceProfileId: S, targetProfileId: F } = request.pair
      // As escolhas: "Escola" troca os dois jogos de dono; "Família" deixa o de S em S.
      for (const item of inventory.collisions) {
        if (request.choices[wallItemKey(item.institutionId, item.blockId)] !== 'school') continue
        const [familyPost] = rows<{ row: Json }>(
          await tx.execute(sql`update hub.school_wall_posts s set status = 'substituido'
            where s.id = ${item.familyPostId}::uuid returning to_jsonb(s) as row`),
        )
        if (!familyPost) throw new ProfileMergeChangedError()
        ledger.push(
          ...(await this.moveWall(tx, sql`s.id = ${item.schoolPostId}::uuid`, F, 'to_target')),
        )
        const [back] = rows<{ original: Json; after: Json }>(
          await tx.execute(sql`with picked as (select to_jsonb(s) as original from hub.school_wall_posts s where s.id = ${item.familyPostId}::uuid)
            update hub.school_wall_posts t set profile_id = ${S}::uuid, status = ${item.familyStatus}
            from picked where t.id = ${item.familyPostId}::uuid
            returning picked.original as original, to_jsonb(t) as after`),
        )
        if (!back) throw new ProfileMergeChangedError()
        ledger.push({
          table: 'school_wall_posts',
          op: 'to_source',
          original: { ...back.original, status: item.familyStatus },
          after: back.after,
        })
        count(moved, 'school_wall_posts', 1)
        count(swapped, 'school_wall_posts', 1)
      }
      // O resto dos jogos de S, menos os que colidem (o vivo no mesmo bloco, o mesmo pedido).
      const rest = await this.moveWall(
        tx,
        sql`s.profile_id = ${S}::uuid and not exists (select 1 from hub.school_wall_posts f
          where f.profile_id = ${F}::uuid and f.institution_id = s.institution_id and (f.request_id = s.request_id
          or (s.status in ('esperando','aprovado') and f.status in ('esperando','aprovado') and f.block_id = s.block_id)))`,
        F,
        'to_target',
      )
      ledger.push(...rest)
      count(moved, 'school_wall_posts', rest.length)
      // A autoria no mural comum, com o sujeito de F.
      const subject = {
        subjectKind: 'learner_profile',
        subjectId: F,
        creatorAccountSnapshotId: target.creatorAccountId,
        subjectCreatedAt: target.createdAt,
      }
      const subjectHash = sha256Hex(canonicalJson(subject))
      const sets: Record<string, SQL> = {
        general_content_subjects: sql`subject_id = ${F}::uuid, creator_account_snapshot_id = ${target.creatorAccountId}::uuid, subject_provenance = null, subject_created_at = ${target.createdAt}, subject_hash = ${subjectHash}`,
        learning_publication_subjects: sql`subject_id = ${F}::uuid, creator_account_snapshot_id = ${target.creatorAccountId}::uuid, subject_provenance = null, learner_profile_created_at = ${target.createdAt}`,
        threads: sql`author_id = ${F}::uuid`,
        comments: sql`author_id = ${F}::uuid`,
      }
      for (const entry of AUTHORSHIP) {
        const changed = rows<{ original: Json; after: Json }>(
          await tx.execute(sql`with picked as (select s.ctid as rid, to_jsonb(s) as original from ${sql.raw(`hub.${entry.table}`)} s where ${entry.where(S)} for update)
            update ${sql.raw(`hub.${entry.table}`)} t set ${sets[entry.table] ?? sql``}
            from picked where t.ctid = picked.rid
            returning picked.original as original, to_jsonb(t) as after`),
        )
        for (const row of changed) ledger.push({ table: entry.table, op: 'to_target', ...row })
        count(moved, entry.table, changed.length)
      }
      const now = this.clock()
      const receipt = receiptOf(request, 'apply', moved, swapped, inventory.kept, {}, now)
      await tx.execute(sql`insert into hub.profile_merge_receipts
        (run_id, source_profile_id, target_profile_id, state, consent_hash, inventory_hash, rows, apply_receipt, applied_at)
        values (${request.runId}::uuid, ${S}::uuid, ${F}::uuid, 'applied', ${request.consentHash}, ${request.inventoryHash},
          ${JSON.stringify(ledger)}::jsonb, ${JSON.stringify(receipt)}::jsonb, ${now})`)
      return receipt
    })
  }

  async revert(request: ProfileMergePeerRevertRequest): Promise<ProfileMergePeerReceipt> {
    const replay = await this.replay(request.runId, 'revert', request.consentHash)
    if (replay) return replay
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select set_config('lock_timeout', '5s', true)`)
      await this.lock(tx, request.pair)
      const now = this.clock()
      const [run] = rows<{ state: string; consent_hash: string; rows: LedgerRow[] }>(
        await tx.execute(sql`select state, consent_hash, rows from hub.profile_merge_receipts
          where run_id = ${request.runId}::uuid for update`),
      )
      if (!run) {
        const empty = receiptOf(request, 'revert', {}, {}, {}, {}, now)
        await tx.execute(sql`insert into hub.profile_merge_receipts
          (run_id, source_profile_id, target_profile_id, state, consent_hash, inventory_hash, rows, revert_receipt, reverted_at)
          values (${request.runId}::uuid, ${request.pair.sourceProfileId}::uuid, ${request.pair.targetProfileId}::uuid,
            'reverted', ${request.consentHash}, null, '[]'::jsonb, ${JSON.stringify(empty)}::jsonb, ${now})`)
        return empty
      }
      if (run.consent_hash !== request.consentHash || run.state !== 'applied')
        throw new ProfileMergeChangedError()
      const moved: ProfileMergeCounts = {}
      const preserved: ProfileMergeCounts = {}
      const bump = (bucket: ProfileMergeCounts, table: string) => {
        bucket[table] = (bucket[table] ?? 0) + 1
      }
      // Primeiro, o que segue como a junção deixou (o resto, que F mudou depois, fica em F).
      const keyOf = (entry: LedgerRow): SQL =>
        entry.table === 'general_content_subjects' ||
        entry.table === 'learning_publication_subjects'
          ? sql`t.target_kind = ${String(entry.after.target_kind)} and t.target_id = ${String(entry.after.target_id)}::uuid`
          : sql`t.id = ${String(entry.after.id)}::uuid`
      const unchanged: LedgerRow[] = []
      for (const entry of [...run.rows].reverse()) {
        const [hit] = rows<{ ok: boolean }>(
          await tx.execute(sql`select exists (select 1 from ${sql.raw(`hub.${entry.table}`)} t
            where ${keyOf(entry)} and to_jsonb(t) = ${JSON.stringify(entry.after)}::jsonb) as ok`),
        )
        if (hit?.ok) unchanged.push(entry)
        else bump(preserved, entry.table)
      }
      // Os jogos do mural saem do índice dos vivos antes de voltar (a troca nos dois sentidos).
      for (const entry of unchanged.filter((row) => row.table === 'school_wall_posts'))
        await tx.execute(sql`update hub.school_wall_posts set status = 'substituido'
          where id = ${String(entry.after.id)}::uuid`)
      for (const entry of unchanged) {
        const table = sql.raw(`hub.${entry.table}`)
        const columns = Object.keys(entry.original).filter((column) => /^[a-z_]+$/.test(column))
        const key = keyOf(entry)
        await tx.execute(
          sql`update ${table} t set ${sql.join(
            columns.map((column) => sql`${sql.raw(`"${column}"`)} = r.${sql.raw(`"${column}"`)}`),
            sql`, `,
          )} from jsonb_populate_record(null::${table}, ${JSON.stringify(entry.original)}::jsonb) r where ${key}`,
        )
        bump(moved, entry.table)
      }
      const receipt = receiptOf(request, 'revert', moved, {}, {}, preserved, now)
      await tx.execute(sql`update hub.profile_merge_receipts set state = 'reverted',
        revert_receipt = ${JSON.stringify(receipt)}::jsonb, reverted_at = ${now}
        where run_id = ${request.runId}::uuid`)
      return receipt
    })
  }

  // ── Apoio ──────────────────────────────────────────────────────────────────────────────────

  private async lock(tx: Tx, pair: ProfileMergePair) {
    for (const id of [pair.sourceProfileId, pair.targetProfileId].sort())
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`hub-learning-subject:learner_profile:${id}`}, 0))`,
      )
  }

  private async replay(runId: string, action: 'apply' | 'revert', consentHash: string) {
    const [row] = rows<{ consent_hash: string; apply_receipt: unknown; revert_receipt: unknown }>(
      await this.db.execute(sql`select consent_hash, apply_receipt, revert_receipt
        from hub.profile_merge_receipts where run_id = ${runId}::uuid`),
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

  private async moveWall(tx: Executor, where: SQL, targetId: string, op: 'to_target') {
    const changed = rows<{ original: Json; after: Json }>(
      await tx.execute(sql`with picked as (select s.id, to_jsonb(s) as original from hub.school_wall_posts s where ${where} for update)
        update hub.school_wall_posts t set profile_id = ${targetId}::uuid
        from picked where t.id = picked.id
        returning picked.original as original, to_jsonb(t) as after`),
    )
    return changed.map((row) => ({ table: 'school_wall_posts', op, ...row }) satisfies LedgerRow)
  }

  private async inventory(tx: Executor, pair: ProfileMergePair) {
    const { sourceProfileId: S, targetProfileId: F } = pair
    const collisions = rows<{
      institutionId: string
      blockId: string
      schoolPostId: string
      familyPostId: string
      familyStatus: string
      schoolStatus: string
      title: string
      schoolAt: string
      familyAt: string
    }>(
      await tx.execute(sql`select s.institution_id::text as "institutionId", s.block_id::text as "blockId",
          s.id::text as "schoolPostId", f.id::text as "familyPostId", f.status as "familyStatus", s.status as "schoolStatus",
          s.title, to_char(s.updated_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as "schoolAt",
          to_char(f.updated_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as "familyAt"
        from hub.school_wall_posts s
        join hub.school_wall_posts f on f.profile_id = ${F}::uuid and f.institution_id = s.institution_id
          and f.block_id = s.block_id and f.status in ('esperando','aprovado')
        where s.profile_id = ${S}::uuid and s.status in ('esperando','aprovado')
        order by s.institution_id, s.block_id`),
    )
    const [wall] = rows<{
      total: number
      same_request: number
      digest: string | null
      target_digest: string | null
    }>(
      await tx.execute(sql`select
        (select count(*)::int from hub.school_wall_posts s where s.profile_id = ${S}::uuid) as total,
        (select count(*)::int from hub.school_wall_posts s where s.profile_id = ${S}::uuid and exists (select 1 from hub.school_wall_posts f
          where f.profile_id = ${F}::uuid and f.institution_id = s.institution_id and f.request_id = s.request_id)) as same_request,
        (select md5(string_agg(md5(to_jsonb(s)::text), ',' order by s.id)) from hub.school_wall_posts s where s.profile_id = ${S}::uuid) as digest,
        (select md5(string_agg(md5(to_jsonb(f)::text), ',' order by f.id)) from hub.school_wall_posts f where f.profile_id = ${F}::uuid
          and f.status in ('esperando','aprovado')) as target_digest`),
    )
    const moves: ProfileMergeCounts = {}
    const kept: ProfileMergeCounts = {}
    const digests = [`wall:${wall?.digest ?? ''}:${wall?.target_digest ?? ''}`]
    const wallMoves = (wall?.total ?? 0) - (wall?.same_request ?? 0) - collisions.length
    if (wallMoves > 0) moves.school_wall_posts = wallMoves
    if (wall?.same_request) kept.school_wall_posts = wall.same_request
    for (const entry of AUTHORSHIP) {
      const [stat] = rows<{ total: number; digest: string | null }>(
        await tx.execute(sql`select count(*)::int as total, md5(string_agg(md5(to_jsonb(s)::text), ',' order by md5(to_jsonb(s)::text))) as digest
          from ${sql.raw(`hub.${entry.table}`)} s where ${entry.where(S)}`),
      )
      digests.push(`${entry.table}:${stat?.digest ?? ''}`)
      if (stat?.total) moves[entry.table] = stat.total
    }
    for (const entry of KEPT) {
      const [stat] = rows<{ total: number }>(
        await tx.execute(sql`select count(*)::int as total from ${sql.raw(`hub.${entry.table}`)} s
          where s.${sql.raw(entry.column)} = ${S}::uuid`),
      )
      if (stat?.total) kept[entry.table] = stat.total
    }
    const items: ProfileMergeItem[] = collisions.map((item) => ({
      key: wallItemKey(item.institutionId, item.blockId),
      kind: 'wall_post',
      label: (item.title || 'Jogo no mural da escola').slice(0, 160),
      school: { at: item.schoolAt, summary: STATUS_LABEL[item.schoolStatus] ?? item.schoolStatus },
      family: { at: item.familyAt, summary: STATUS_LABEL[item.familyStatus] ?? item.familyStatus },
    }))
    return {
      moves,
      kept,
      items,
      collisions,
      hash: sha256Hex(JSON.stringify({ purpose: 'hub_profile_merge_inventory_v1', pair, digests })),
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
    peer: 'hub' as const,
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
