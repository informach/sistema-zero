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
import {
  ProfileMergeChangedError,
  ProfileMergeTooManyItemsError,
} from '../../../domain/profile-merge/errors'
import type { Database } from './db'
import { isUniqueViolation } from './pg-errors'
import {
  authorshipEntry,
  countRows,
  ledgerEntities,
  ownershipUnchanged,
  PROFILE_MERGE_OWNERSHIP,
  type ProfileMergeHubLedgerRow,
  type ProfileMergeHubTable,
} from './profile-merge-ledger'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Executor = Pick<Tx, 'execute'>
type Json = Record<string, unknown>
type LedgerRow = ProfileMergeHubLedgerRow
type AuthorshipTable = Exclude<ProfileMergeHubTable, 'school_wall_posts'>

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

/**
 * As tabelas da autoria no mural comum que passam a F. H8 da revisão: dos vínculos de sujeito, só os
 * do tópico e do comentário (o dono deles anda junto: `threads.author_id`, `comments.author_id`). Os
 * vínculos de anexo, denúncia e recurso ficam em S com o dono deles (`attachments.owner_id`,
 * `reports.reporter_id`, `appeals.author_id`); a reserva de publicação também
 * (`studio_publication_reservations.author_id`).
 */
const AUTHORSHIP: readonly { table: AuthorshipTable; where: (id: string) => SQL }[] = [
  {
    table: 'general_content_subjects',
    where: (id) =>
      sql`s.subject_kind = 'learner_profile' and s.subject_id = ${id}::uuid and s.target_kind in ('thread','comment')`,
  },
  {
    table: 'learning_publication_subjects',
    where: (id) =>
      sql`s.subject_kind = 'learner_profile' and s.subject_id = ${id}::uuid and s.target_kind = 'thread'`,
  },
  { table: 'threads', where: (id) => sql`s.author_id = ${id}::uuid` },
  { table: 'comments', where: (id) => sql`s.author_id = ${id}::uuid` },
]
/**
 * O que fica em S, só contado: reações, leitura, silenciamentos, participação, moderação vista,
 * denúncias, recursos, anexos e reservas de publicação (com os vínculos de sujeito deles).
 */
const KEPT: readonly { table: string; column: string }[] = [
  { table: 'reactions', column: 'user_id' },
  { table: 'read_state', column: 'user_id' },
  { table: 'mutes_bans', column: 'user_id' },
  { table: 'wall_participants', column: 'profile_id' },
  { table: 'moderation_seen', column: 'user_id' },
  { table: 'reports', column: 'reporter_id' },
  { table: 'appeals', column: 'author_id' },
  { table: 'attachments', column: 'owner_id' },
  { table: 'studio_publication_reservations', column: 'author_id' },
]

/** A chave de uma linha do livro na tabela dela (alias `t`). */
function keyWhere(entry: Pick<LedgerRow, 'table' | 'key'>): SQL {
  return entry.table === 'general_content_subjects' ||
    entry.table === 'learning_publication_subjects'
    ? sql`t.target_kind = ${String(entry.key.target_kind)} and t.target_id = ${String(entry.key.target_id)}::uuid`
    : sql`t.id = ${String(entry.key.id)}::uuid`
}

/** O recibo guardado desta junção (com a trava da linha), lido dentro da transação. */
type StoredRun = {
  state: 'applied' | 'reverted'
  consent_hash: string
  rows: LedgerRow[]
  apply_receipt: ProfileMergePeerReceipt | null
  revert_receipt: ProfileMergePeerReceipt | null
}

/**
 * Lote M do Sistema Zero Escola: o par Hub da junção do perfil da escola no da família.
 * `school_wall_posts` vai de S para F com a revisão, a impressão digital, a situação e a decisão da
 * professora como estão; o jogo vivo no mesmo bloco nos dois é um item. A autoria no mural comum
 * (tópicos e comentários, com os vínculos de sujeito deles) passa para F com o sujeito de F (a conta
 * criadora, o nascimento e o hash do sujeito).
 *
 * A aplicação e a volta pegam primeiro a trava da junção (`hub-profile-merge-run:<runId>`) e depois
 * as do sujeito; com elas, releem o recibo: o mesmo pedido repetido (inclusive em paralelo) devolve
 * o recibo gravado, nunca "mudou".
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
          items: inventory.items,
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
    const fast = await this.replay(request.runId, 'apply', request.consentHash)
    if (fast) return fast
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select set_config('lock_timeout', '5s', true)`)
      await this.lock(tx, request.runId, request.pair)
      // H5: outro pedido igual pode ter aplicado enquanto este esperava as travas.
      const stored = await this.stored(tx, request.runId)
      if (stored) return this.replayOf(stored, 'apply', request.consentHash)
      const inventory = await this.inventory(tx, request.pair)
      if (inventory.hash !== request.inventoryHash) throw new ProfileMergeChangedError()
      const ledger: LedgerRow[] = []
      const moved: ProfileMergeCounts = {}
      const swapped: ProfileMergeCounts = {}
      const count = (bucket: ProfileMergeCounts, table: string, n: number) => {
        if (n) bucket[table] = (bucket[table] ?? 0) + n
      }
      const { sourceProfileId: S, targetProfileId: F } = request.pair
      // As escolhas: "Escola" troca os dois jogos de dono; "Família" deixa o de S em S. O de F sai
      // do índice dos vivos (`substituido`) enquanto o de S chega, e volta com a situação dele.
      for (const item of inventory.collisions) {
        if (request.choices[wallItemKey(item.institutionId, item.blockId)] !== 'school') continue
        const entity = `wall_swap:${item.institutionId}.${item.blockId}`
        const [familyOriginal] = rows<{ row: Json }>(
          await tx.execute(sql`select to_jsonb(s) as row from hub.school_wall_posts s
            where s.id = ${item.familyPostId}::uuid and s.profile_id = ${F}::uuid for update`),
        )
        if (!familyOriginal) throw new ProfileMergeChangedError()
        await tx.execute(sql`update hub.school_wall_posts set status = 'substituido'
          where id = ${item.familyPostId}::uuid`)
        const schoolMoved = await this.moveWall(tx, sql`s.id = ${item.schoolPostId}::uuid`, F)
        if (schoolMoved.length !== 1) throw new ProfileMergeChangedError()
        const [back] = rows<{ after: Json }>(
          await tx.execute(sql`update hub.school_wall_posts t set profile_id = ${S}::uuid, status = ${item.familyStatus}
            where t.id = ${item.familyPostId}::uuid returning to_jsonb(t) as after`),
        )
        if (!back) throw new ProfileMergeChangedError()
        for (const row of schoolMoved)
          ledger.push({ entity, table: 'school_wall_posts', key: { id: row.after.id }, ...row })
        ledger.push({
          entity,
          table: 'school_wall_posts',
          key: { id: item.familyPostId },
          original: familyOriginal.row,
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
      )
      for (const row of rest)
        ledger.push({
          entity: `wall:${String(row.after.id)}`,
          table: 'school_wall_posts',
          key: { id: row.after.id },
          ...row,
        })
      count(moved, 'school_wall_posts', rest.length)
      // A autoria no mural comum, com o sujeito de F.
      const subject = {
        subjectKind: 'learner_profile',
        subjectId: F,
        creatorAccountSnapshotId: target.creatorAccountId,
        subjectCreatedAt: target.createdAt,
      }
      const subjectHash = sha256Hex(canonicalJson(subject))
      const sets: Record<AuthorshipTable, SQL> = {
        general_content_subjects: sql`subject_id = ${F}::uuid, creator_account_snapshot_id = ${target.creatorAccountId}::uuid, subject_provenance = null, subject_created_at = ${target.createdAt}, subject_hash = ${subjectHash}`,
        learning_publication_subjects: sql`subject_id = ${F}::uuid, creator_account_snapshot_id = ${target.creatorAccountId}::uuid, subject_provenance = null, learner_profile_created_at = ${target.createdAt}`,
        threads: sql`author_id = ${F}::uuid`,
        comments: sql`author_id = ${F}::uuid`,
      }
      for (const entry of AUTHORSHIP) {
        const changed = rows<{ original: Json; after: Json }>(
          await tx.execute(sql`with picked as (select s.ctid as rid, to_jsonb(s) as original from ${sql.raw(`hub.${entry.table}`)} s where ${entry.where(S)} for update)
            update ${sql.raw(`hub.${entry.table}`)} t set ${sets[entry.table]}
            from picked where t.ctid = picked.rid
            returning picked.original as original, to_jsonb(t) as after`),
        )
        for (const row of changed)
          ledger.push({ ...authorshipEntry(entry.table, row.after), table: entry.table, ...row })
        count(moved, entry.table, changed.length)
      }
      const now = this.clock()
      const receipt = receiptOf(request, 'apply', moved, swapped, inventory.kept, {}, now)
      await tx.execute(sql`insert into hub.profile_merge_receipts
        (run_id, source_profile_id, target_profile_id, state, consent_hash, inventory_hash, rows, apply_receipt, applied_at)
        values (${request.runId}::uuid, ${S}::uuid, ${F}::uuid, 'applied', ${request.consentHash}, ${request.inventoryHash},
          ${JSON.stringify(ledger)}::jsonb, ${JSON.stringify(receipt)}::jsonb, ${now.toISOString()}::timestamptz)`)
      return receipt
    })
  }

  async revert(request: ProfileMergePeerRevertRequest): Promise<ProfileMergePeerReceipt> {
    const fast = await this.replay(request.runId, 'revert', request.consentHash)
    if (fast) return fast
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select set_config('lock_timeout', '5s', true)`)
      await this.lock(tx, request.runId, request.pair)
      const now = this.clock()
      const run = await this.stored(tx, request.runId)
      if (!run) {
        // Nada aplicado (o passo incerto que entrou na volta): o recibo vazio fica gravado.
        const empty = receiptOf(request, 'revert', {}, {}, {}, {}, now)
        await tx.execute(sql`insert into hub.profile_merge_receipts
          (run_id, source_profile_id, target_profile_id, state, consent_hash, inventory_hash, rows, revert_receipt, reverted_at)
          values (${request.runId}::uuid, ${request.pair.sourceProfileId}::uuid, ${request.pair.targetProfileId}::uuid,
            'reverted', ${request.consentHash}, null, '[]'::jsonb, ${JSON.stringify(empty)}::jsonb, ${now.toISOString()}::timestamptz)`)
        return empty
      }
      if (run.consent_hash !== request.consentHash) throw new ProfileMergeChangedError()
      // H5: a volta já feita (por outro pedido igual) devolve o recibo dela.
      if (run.state === 'reverted') return this.replayOf(run, 'revert', request.consentHash)
      const moved: ProfileMergeCounts = {}
      const preserved: ProfileMergeCounts = {}
      for (const { rows: entity } of ledgerEntities(run.rows)) {
        const restored = await this.restoreEntity(tx, entity)
        countRows(restored ? moved : preserved, entity)
      }
      const receipt = receiptOf(request, 'revert', moved, {}, {}, preserved, now)
      await tx.execute(sql`update hub.profile_merge_receipts set state = 'reverted',
        revert_receipt = ${JSON.stringify(receipt)}::jsonb, reverted_at = ${now.toISOString()}::timestamptz
        where run_id = ${request.runId}::uuid`)
      return receipt
    })
  }

  // ── Apoio ──────────────────────────────────────────────────────────────────────────────────

  /**
   * Uma entidade volta inteira ou fica inteira em F. Cada linha precisa ter ainda o dono que a junção
   * deixou (só as colunas de dono; uma edição depois, como o título, a decisão da professora ou o
   * contador de comentários, não conta). A volta devolve só as colunas de dono, num ponto de
   * salvamento: um conflito de unicidade (outro jogo vivo de F no mesmo bloco, por exemplo) desfaz só
   * esta entidade e ela fica em F.
   */
  private async restoreEntity(tx: Tx, entity: readonly LedgerRow[]): Promise<boolean> {
    const current = new Map<LedgerRow, Json | undefined>()
    for (const entry of entity) {
      const [row] = rows<{ row: Json }>(
        await tx.execute(sql`select to_jsonb(t) as row from ${sql.raw(`hub.${entry.table}`)} t
          where ${keyWhere(entry)} for update`),
      )
      current.set(entry, row?.row)
    }
    if (!entity.every((entry) => ownershipUnchanged(entry.table, current.get(entry), entry.after)))
      return false
    try {
      await tx.transaction(async (savepoint) => {
        const walls = entity.filter((entry) => entry.table === 'school_wall_posts')
        // Os jogos saem do índice dos vivos enquanto trocam de dono e voltam com a situação de agora
        // (a decisão da professora depois da junção fica).
        for (const entry of walls)
          await savepoint.execute(sql`update hub.school_wall_posts t set status = 'substituido'
            where ${keyWhere(entry)}`)
        for (const entry of entity) {
          const table = sql.raw(`hub.${entry.table}`)
          await savepoint.execute(
            sql`update ${table} t set ${sql.join(
              PROFILE_MERGE_OWNERSHIP[entry.table].map(
                (column) => sql`${sql.raw(`"${column}"`)} = r.${sql.raw(`"${column}"`)}`,
              ),
              sql`, `,
            )} from jsonb_populate_record(null::${table}, ${JSON.stringify(entry.original)}::jsonb) r
            where ${keyWhere(entry)}`,
          )
        }
        for (const entry of walls)
          await savepoint.execute(sql`update hub.school_wall_posts t
            set status = ${String(current.get(entry)?.status)} where ${keyWhere(entry)}`)
      })
      return true
    } catch (error) {
      if (isUniqueViolation(error)) return false
      throw error
    }
  }

  /** A trava da junção primeiro (serializa a aplicação e a volta da mesma junção), depois as do sujeito. */
  private async lock(tx: Tx, runId: string, pair: ProfileMergePair) {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`hub-profile-merge-run:${runId}`}, 0))`,
    )
    for (const id of [pair.sourceProfileId, pair.targetProfileId].sort())
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`hub-learning-subject:learner_profile:${id}`}, 0))`,
      )
  }

  private async stored(tx: Tx, runId: string): Promise<StoredRun | null> {
    const [row] = rows<StoredRun>(
      await tx.execute(sql`select state, consent_hash, rows, apply_receipt, revert_receipt
        from hub.profile_merge_receipts where run_id = ${runId}::uuid for update`),
    )
    return row ?? null
  }

  /** O recibo guardado como repetição; sem ele para esta ação, a junção mudou. */
  private replayOf(
    run: Pick<StoredRun, 'consent_hash' | 'apply_receipt' | 'revert_receipt'>,
    action: 'apply' | 'revert',
    consentHash: string,
  ): ProfileMergePeerReceipt {
    if (run.consent_hash !== consentHash) throw new ProfileMergeChangedError()
    const stored = action === 'apply' ? run.apply_receipt : run.revert_receipt
    if (!stored) throw new ProfileMergeChangedError()
    return { ...stored, replay: true }
  }

  /** O atalho de fora da transação: o recibo já gravado desta ação. */
  private async replay(runId: string, action: 'apply' | 'revert', consentHash: string) {
    const [row] = rows<Pick<StoredRun, 'consent_hash' | 'apply_receipt' | 'revert_receipt'>>(
      await this.db.execute(sql`select consent_hash, apply_receipt, revert_receipt
        from hub.profile_merge_receipts where run_id = ${runId}::uuid`),
    )
    if (!row) return null
    if (row.consent_hash !== consentHash) throw new ProfileMergeChangedError()
    const stored = action === 'apply' ? row.apply_receipt : row.revert_receipt
    if (stored) return { ...stored, replay: true }
    // Uma volta sem nada aplicado já gravou a linha: aplicar depois dela é outra junção.
    if (action === 'apply') throw new ProfileMergeChangedError()
    return null
  }

  private async moveWall(tx: Executor, where: SQL, targetId: string) {
    return rows<{ original: Json; after: Json }>(
      await tx.execute(sql`with picked as (select s.id, to_jsonb(s) as original from hub.school_wall_posts s where ${where} for update)
        update hub.school_wall_posts t set profile_id = ${targetId}::uuid
        from picked where t.id = picked.id
        returning picked.original as original, to_jsonb(t) as after`),
    )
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
    // Itens demais: recusa (o Auth fecha a prévia com `too_many_items`), nunca um corte calado.
    if (collisions.length > PROFILE_MERGE_ITEM_MAX) throw new ProfileMergeTooManyItemsError()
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
      hash: sha256Hex(JSON.stringify({ purpose: 'hub_profile_merge_inventory_v2', pair, digests })),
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
