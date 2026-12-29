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
  ProfileMergePreviewTimeoutError,
  ProfileMergeQuotaExceededError,
  ProfileMergeTargetNotReadyError,
  ProfileMergeTooManyItemsError,
} from '../../../domain/profile-merge/errors'
import {
  creationItemKey,
  isMergePaletteRow,
  lessonItemKey,
  MEMBERS_MERGE_ACTIVITY_ATTEMPTS,
  MEMBERS_MERGE_ATTEMPT_DEPENDENTS,
  MEMBERS_MERGE_FACT_TABLES,
  MEMBERS_MERGE_ITEM_DEBITS,
  MEMBERS_MERGE_KEPT_TABLES,
  MEMBERS_MERGE_REWARD_TOTALS_TABLE,
  MERGE_COPIED_TOOLS,
  MERGE_CREATION_COMPANIONS,
  MERGE_LESSON_TOOLS,
  type MergeAttemptDependent,
  type MergeFactTable,
  type MergeOwnerShape,
  type MergeRewardApplied,
  type MergeRewardTotals,
  type MergeSubjectAddress,
  mergeCopiedRowId,
  mergeCreationIdentity,
  mergeCreationObjectKeys,
  mergeNaturalKey,
  mergePintaUnitCopy,
  mergeRewardApply,
  mergeRewardFromRecord,
  mergeRewardIsZero,
  mergeRewardRecord,
  mergeRewardRevert,
  mergeTargetObjectKey,
  mergeTargetObjectKeyAtRevision,
  mergeWriterMarkers,
  ownerColumns,
} from '../../../domain/profile-merge/members-merge-plan'
import { readCreationSourceState } from './creation-source-control'
import { assertCanonicalCreationSource } from './creation-source-gate'
import type { Database } from './db'
import { sqlFailureMatches } from './transient-sql-failure'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Executor = Pick<Tx, 'execute'>
type Json = Record<string, unknown>

const ACCOUNT_COLUMNS = ['account_id', 'creator_account_snapshot_id', 'creator_account_id'] as const
const CREATION_COMPANIONS = MERGE_CREATION_COMPANIONS
const INST_COLUMN = 'institution_origin_sha256'
const ACTIVITY_ATTEMPTS = MEMBERS_MERGE_ACTIVITY_ATTEMPTS

/** A data de agora como parâmetro: o postgres.js do Drizzle recusa um `Date` cru no SQL. */
const at = (date: Date) => sql`${date.toISOString()}::timestamptz`

interface StoredRun {
  state: string
  consent_hash: string
  apply_receipt: unknown
  revert_receipt: unknown
}

/**
 * O que fazer com a junção que já tem linha no Members: a repetição devolve o recibo gravado (o
 * mesmo consentimento); outro consentimento, ou aplicar o que já voltou, é mudança.
 */
function storedDecision(
  row: StoredRun | undefined,
  action: 'apply' | 'revert',
  consentHash: string,
): ProfileMergePeerReceipt | 'proceed' {
  if (!row) return 'proceed'
  if (row.consent_hash !== consentHash) throw new ProfileMergeChangedError()
  if (action === 'apply') {
    if (row.state === 'applied' && row.apply_receipt)
      return { ...(row.apply_receipt as ProfileMergePeerReceipt), replay: true }
    throw new ProfileMergeChangedError()
  }
  if (row.state === 'reverted' && row.revert_receipt)
    return { ...(row.revert_receipt as ProfileMergePeerReceipt), replay: true }
  if (row.state === 'applied') return 'proceed'
  throw new ProfileMergeChangedError()
}
/** O teto da transação do par (o pré-deploy e os gravadores esperam menos que isso). */
const LOCK_TIMEOUT = '5s'
/** A prévia inteira (o Auth espera 20 s pelos pares) e cada comando dela. */
const PREVIEW_BUDGET_MS = 12_000
const PREVIEW_STATEMENT_TIMEOUT = '4s'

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

/**
 * A colisão de cada linha de S com F: a chave natural, ou a tentativa aberta na mesma atividade.
 * Nas moedas, também o gasto preso a um item que F já tem: o item fica em S, e o gasto com ele.
 */
function collision(spec: MergeFactTable, targetId: string): SQL {
  if (spec.table === ACTIVITY_ATTEMPTS.table)
    return sql`exists (select 1 from ${table(spec.table)} f where f.profile_id = ${targetId}::uuid and ((s.shared_session_id is null and f.shared_session_id is null and f.activity_id = s.activity_id and s.state in ('created','in_progress','paused','ready_for_review') and f.state in ('created','in_progress','paused','ready_for_review')) or (s.shared_session_id is not null and f.shared_session_id = s.shared_session_id)))`
  if (!spec.key.length) return sql`false`
  const natural = sql`exists (select 1 from ${table(spec.table)} f where ${ownerWhere(spec.owner, 'f', targetId)} and ${sameKey(spec, 'f', 's')})`
  if (spec.table !== 'coin_events') return natural
  const items = MEMBERS_MERGE_ITEM_DEBITS.map(
    (debit) =>
      sql`(s.source_type = ${debit.sourceType} and exists (select 1 from ${table(debit.inventory)} f where ${ownerWhere('user_audience', 'f', targetId)}
        and right(s.source_id, length(s.user_id::text) + 1 + length(f.${ident(debit.item)})) = s.user_id::text || ':' || f.${ident(debit.item)}))`,
  )
  return sql`(${natural} or ${sql.join(items, sql` or `)})`
}

/**
 * A linha do alias tem, nas colunas dadas, os valores da linha guardada no livro. Cada valor sai de
 * uma subconsulta sem correlação (calculada uma vez), então a primeira coluna (o id ou o dono, nunca
 * nula) usa o índice; as outras aceitam o nulo.
 */
function matchesRow(alias: string, name: string, columns: readonly string[], row: Json): SQL {
  const json = JSON.stringify(row)
  return sql.join(
    columns.map((column, index) => {
      const value = sql`(select r.${ident(column)} from jsonb_populate_record(null::${table(name)}, ${json}::jsonb) r)`
      return index === 0
        ? sql`${sql.raw(alias)}.${ident(column)} = ${value}`
        : sql`${sql.raw(alias)}.${ident(column)} is not distinct from ${value}`
    }),
    sql` and `,
  )
}

/** O dono de destino ainda livre para a chave natural da linha (a volta nunca colide). */
function destinationFree(name: string, row: Json): SQL {
  const key = mergeNaturalKey(name)
  if (!key) return sql`true`
  return sql`not exists (select 1 from ${table(name)} x where x.ctid <> t.ctid and ${matchesRow('x', name, key, row)})`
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

  /**
   * Só lê (nenhum byte é copiado aqui) e cabe no prazo do Auth para a prévia dos pares (20 s): cada
   * comando tem um teto curto e a prévia inteira um orçamento menor que o prazo; passou, recusa com
   * `ProfileMergePreviewTimeoutError` (a junção fica indisponível, sem nada gravado).
   */
  async preview(runId: string, pair: ProfileMergePair, target: ProfileMergeTargetFacts) {
    const deadline = this.clock().getTime() + PREVIEW_BUDGET_MS
    const budget = () => {
      if (this.clock().getTime() > deadline) throw new ProfileMergePreviewTimeoutError()
    }
    try {
      return await this.db.transaction(
        async (tx) => {
          await tx.execute(
            sql`select set_config('statement_timeout', ${PREVIEW_STATEMENT_TIMEOUT}, true)`,
          )
          await this.assertSourceCanonical(tx, 'snapshot')
          const addresses = await this.addresses(tx, pair, target)
          const inventory = await this.inventory(tx, pair, addresses, budget)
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
    } catch (cause) {
      // O teto do comando (57014) é o mesmo prazo, visto pelo Postgres.
      if (sqlFailureMatches(cause, ['57014'])) throw new ProfileMergePreviewTimeoutError()
      throw cause
    }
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
    const replay = await this.storedReceipt(request.runId, 'apply', request.consentHash)
    if (replay) return replay
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select set_config('lock_timeout', ${LOCK_TIMEOUT}, true)`)
      await this.lockRun(tx, request.runId)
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
      // Sob as travas: a outra chamada da mesma junção que aplicou enquanto esta esperava devolve o
      // recibo dela (a repetição), nunca "mudou".
      const stored = storedDecision(
        await this.readRun(tx, request.runId),
        'apply',
        request.consentHash,
      )
      if (stored !== 'proceed') return stored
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
          ACTIVITY_ATTEMPTS.table,
          MEMBERS_MERGE_ATTEMPT_DEPENDENTS.map((dependent) => dependent.table),
          MEMBERS_MERGE_REWARD_TOTALS_TABLE,
        ),
      )
      const chosen = (key: string) => request.choices[key]
      const schoolLessons = inventory.lessons.filter((id) => chosen(lessonItemKey(id)) === 'school')
      const familyLessons = inventory.lessons.filter((id) => chosen(lessonItemKey(id)) === 'family')
      const count = (bucket: ProfileMergeCounts, name: string, n: number) => {
        if (n) bucket[name] = (bucket[name] ?? 0) + n
      }

      let movedAttempts: Json[] = []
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
        count(counts.moved, spec.table, moved.length)
        if (spec === ACTIVITY_ATTEMPTS) movedAttempts = moved
      }

      // O que anda com as tentativas que foram: a vaga de S na dupla, a evidência e a autoria das
      // revisões do projeto (as da dupla dessas tentativas também).
      const attemptIds = movedAttempts.map((row) => String(row.id))
      const sessionIds = movedAttempts.flatMap((row) =>
        typeof row.shared_session_id === 'string' ? [row.shared_session_id] : [],
      )
      if (attemptIds.length)
        for (const dependent of MEMBERS_MERGE_ATTEMPT_DEPENDENTS) {
          const meta = columns.get(dependent.table)
          if (!meta) throw new ProfileMergeChangedError()
          const moved = await this.move(
            tx,
            dependent,
            meta,
            sql`${ownerWhere(dependent.owner, 's', request.pair.sourceProfileId)} and ${dependentFollows(
              dependent,
              { attempts: uuidArray(attemptIds), sessions: uuidArray(sessionIds) },
            )}`,
            'source_to_target',
            addresses,
            ledger,
          )
          count(counts.moved, dependent.table, moved.length)
        }

      const rewards = ledger.rewards()
      if (rewards.xp || rewards.coins || rewards.lifetime)
        await this.adjustRewards(
          tx,
          request.runId,
          request.pair,
          rewards,
          columns,
          addresses,
          ledger,
        )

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
      // O que mudou de fato nos totais (depois dos limites), não a soma dos eventos.
      const deltas = ledger.applied ? mergeRewardRecord(ledger.applied) : {}
      await tx.execute(sql`insert into members.profile_merge_runs
        (run_id, source_profile_id, target_profile_id, state, consent_hash, inventory_hash, reward_deltas, apply_receipt, applied_at)
        values (${request.runId}::uuid, ${request.pair.sourceProfileId}::uuid, ${request.pair.targetProfileId}::uuid,
          'applied', ${request.consentHash}, ${request.inventoryHash}, ${JSON.stringify(deltas)}::jsonb,
          ${JSON.stringify(receipt)}::jsonb, ${at(now)})`)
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
    const replay = await this.storedReceipt(request.runId, 'revert', request.consentHash)
    if (replay) return replay
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select set_config('lock_timeout', ${LOCK_TIMEOUT}, true)`)
      await this.lockRun(tx, request.runId)
      await this.lockPair(tx, request.pair, target.creatorAccountId)
      for (const id of [request.pair.sourceProfileId, request.pair.targetProfileId].sort())
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`gamification:${id}`}, 0))`,
        )
      const run = await this.readRun(tx, request.runId)
      // Sob as travas: a outra chamada que já voltou enquanto esta esperava devolve o recibo dela.
      const stored = storedDecision(run, 'revert', request.consentHash)
      if (stored !== 'proceed') return stored
      const now = this.clock()
      const moved: ProfileMergeCounts = {}
      const preserved: ProfileMergeCounts = {}
      // Sem a aplicação (a resposta do par se perdeu antes de ela acontecer), nada a desfazer.
      if (!run) {
        const empty = receiptOf(request, 'revert', {}, {}, {}, {}, now)
        await tx.execute(sql`insert into members.profile_merge_runs
          (run_id, source_profile_id, target_profile_id, state, consent_hash, inventory_hash, reward_deltas, revert_receipt, applied_at, reverted_at)
          values (${request.runId}::uuid, ${request.pair.sourceProfileId}::uuid, ${request.pair.targetProfileId}::uuid,
            'reverted', ${request.consentHash}, null, '{}'::jsonb, ${JSON.stringify(empty)}::jsonb, null, ${at(now)})`)
        return empty
      }
      const addresses = await this.addresses(tx, request.pair, target)
      const ledgerRows = rows<{
        seq: number
        table_name: string
        op: string
        original: Json | null
        after: Json | null
      }>(
        await tx.execute(
          sql`select seq, table_name, op, original, after from members.profile_merge_rows where run_id = ${request.runId}::uuid order by seq desc`,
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
        set state = 'reverted', revert_receipt = ${JSON.stringify(receipt)}::jsonb, reverted_at = ${at(now)}
        where run_id = ${request.runId}::uuid`)
      return receipt
    })
  }

  // ── A cerca do perfil que foi juntado ──────────────────────────────────────────────────────

  /**
   * O perfil da escola que o Members já juntou em outro (a junção aplicada e não desfeita): a borda
   * recusa as gravações dele, mesmo com o token de acesso ainda válido (a cerca do Auth arquiva S,
   * mas o token dura até 15 minutos). Uma leitura pelo índice da origem.
   */
  async isMergedAway(profileId: string): Promise<boolean> {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(profileId))
      return false
    const [row] = rows<{ merged: boolean }>(
      await this.db.execute(
        sql`select exists (select 1 from members.profile_merge_runs where source_profile_id = ${profileId}::uuid and state = 'applied') as merged`,
      ),
    )
    return row?.merged === true
  }

  // ── Apoio ──────────────────────────────────────────────────────────────────────────────────

  /**
   * O recibo gravado de uma junção que já tem linha (a repetição, com o mesmo consentimento), ou
   * `null` para seguir. O par confere antes de copiar os bytes, e a transação confere de novo sob
   * as travas.
   */
  async storedReceipt(
    runId: string,
    action: 'apply' | 'revert',
    consentHash: string,
  ): Promise<ProfileMergePeerReceipt | null> {
    const decision = storedDecision(await this.readRun(this.db, runId), action, consentHash)
    return decision === 'proceed' ? null : decision
  }

  private async readRun(tx: Executor, runId: string): Promise<StoredRun | undefined> {
    const [row] = rows<StoredRun>(
      await tx.execute(
        sql`select state, consent_hash, apply_receipt, revert_receipt from members.profile_merge_runs where run_id = ${runId}::uuid`,
      ),
    )
    return row
  }

  /** A fonte das criações precisa estar em `canonical` (a recusa tipada). */
  private async assertSourceCanonical(tx: Tx, access: 'snapshot') {
    const state = await readCreationSourceState(tx, { beforeSql: async () => {} }, access).catch(
      () => null,
    )
    if (state?.mode !== 'canonical')
      throw new ProfileMergeCreationSourceRequiredError(state?.mode ?? 'unknown')
  }

  /**
   * A trava da junção (a primeira de todas, como no Hub e no serviço das escolas): duas chamadas da
   * mesma junção nunca andam juntas, e a segunda encontra a linha que a primeira gravou (a repetição).
   * Nenhum outro gravador do Members toma esta trava, então ela não inverte a ordem de ninguém.
   */
  private async lockRun(tx: Tx, runId: string) {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`profile-merge-run:${runId}`}, 0))`,
    )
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
  private async inventory(
    tx: Executor,
    pair: ProfileMergePair,
    addresses: Addresses,
    /** O orçamento da prévia, conferido antes de cada comando (a aplicação não tem). */
    budget: () => void = () => {},
  ) {
    const moves: ProfileMergeCounts = {}
    const kept: ProfileMergeCounts = {}
    const digests: string[] = []
    const lessonSet = new Set<string>()
    for (const spec of [...MEMBERS_MERGE_FACT_TABLES, ACTIVITY_ATTEMPTS]) {
      budget()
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
        budget()
        for (const row of rows<{ lesson_id: string }>(
          await tx.execute(sql`select distinct s.lesson_id::text as lesson_id from ${table(spec.table)} s
            where ${ownerWhere(spec.owner, 's', pair.sourceProfileId)} and ${collision(spec, pair.targetProfileId)}`),
        ))
          lessonSet.add(row.lesson_id)
      } else if (colliding) kept[spec.table] = colliding
      if (total - (spec.lesson ? 0 : colliding) > 0)
        moves[spec.table] = total - (spec.lesson ? 0 : colliding)
    }
    // O que anda com as tentativas da Biblioteca que vão (a dupla, a evidência e a autoria).
    for (const dependent of MEMBERS_MERGE_ATTEMPT_DEPENDENTS) {
      const movable = sql`exists (select 1 from ${table(ACTIVITY_ATTEMPTS.table)} s
        where ${ownerWhere(ACTIVITY_ATTEMPTS.owner, 's', pair.sourceProfileId)} and not ${collision(ACTIVITY_ATTEMPTS, pair.targetProfileId)}
          and (d.attempt_id = s.id${
            dependent.follows === 'attempt_or_session'
              ? sql` or (d.shared_session_id is not null and d.shared_session_id = s.shared_session_id)`
              : sql``
          }))`
      budget()
      const [stat] = rows<{ total: number; movable: number; digest: string | null }>(
        await tx.execute(sql`select count(*)::int as total, (count(*) filter (where ${movable}))::int as movable,
          md5(string_agg(md5(to_jsonb(d)::text), ',' order by md5(to_jsonb(d)::text))) as digest
          from ${table(dependent.table)} d where ${ownerWhere(dependent.owner, 'd', pair.sourceProfileId)}`),
      )
      digests.push(`${dependent.table}:${stat?.digest ?? ''}`)
      if (stat?.movable) moves[dependent.table] = stat.movable
      if (stat && stat.total > stat.movable) kept[dependent.table] = stat.total - stat.movable
    }
    // O que fica em S, só contado: um comando só para todas as tabelas (a prévia tem prazo).
    budget()
    const [counted] = rows<Record<string, number | string | null>>(
      await tx.execute(
        sql`select ${sql.join(
          MEMBERS_MERGE_KEPT_TABLES.map(
            (entry, index) =>
              sql`(select count(*)::int from ${table(entry.table)} s where ${ownerWhere(entry.owner, 's', pair.sourceProfileId)}) as ${ident(`k${index}`)}`,
          ),
          sql`, `,
        )}`,
      ),
    )
    MEMBERS_MERGE_KEPT_TABLES.forEach((entry, index) => {
      const total = Number(counted?.[`k${index}`] ?? 0)
      const label = entry.count ?? entry.table
      if (total) kept[label] = (kept[label] ?? 0) + total
    })
    const lessons = [...lessonSet].sort()
    const items: ProfileMergeItem[] = []
    if (lessons.length) {
      budget()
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
    budget()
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
      budget()
      const [stat] = rows<{ digest: string | null }>(
        await tx.execute(sql`select md5(string_agg(md5(to_jsonb(s)::text), ',' order by md5(to_jsonb(s)::text))) as digest
          from ${table(companion)} s where s.subject_kind = 'learner_profile'
          and s.subject_id = ${pair.sourceProfileId}::uuid`),
      )
      digests.push(`${companion}:${stat?.digest ?? ''}`)
    }
    budget()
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
      if (
        isMergePaletteRow(mergeCreationIdentity(row)) &&
        (row.target_digest || targetFloors.has('pinta'))
      ) {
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
      budget()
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
  ): Promise<Json[]> {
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
    return result.map((row) => row.after)
  }

  /**
   * A aula escolhida "Escola": o que F tinha nela vai para S e o que S tinha vai para F. Tabelas de
   * chave natural: guardar a linha de F, apagar, mover a de S e devolver a de F com o dono S (na
   * mesma transação). Tabelas de id: só o dono muda, e a de S vai primeiro; a volta das de F deixa
   * de fora as que acabaram de chegar (senão a linha de S iria e voltaria).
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
      if (!meta.all.has('id')) throw new Error(`A tabela ${spec.table} precisa de id para a troca.`)
      const forth = await this.move(
        tx,
        spec,
        meta,
        sql`${ownerWhere(spec.owner, 's', pair.sourceProfileId)}${inLessons}`,
        'source_to_target',
        addresses,
        ledger,
      )
      const arrived = forth.map((row) => String(row.id))
      const back = await this.move(
        tx,
        spec,
        meta,
        sql`${ownerWhere(spec.owner, 's', pair.targetProfileId)}${inLessons}${
          arrived.length ? sql` and not (s.id = any(${uuidArray(arrived)}))` : sql``
        }`,
        'target_to_source',
        addresses,
        ledger,
      )
      if (back.length) counts.swapped[spec.table] = (counts.swapped[spec.table] ?? 0) + back.length
      if (forth.length) counts.moved[spec.table] = (counts.moved[spec.table] ?? 0) + forth.length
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
    if (forth.length) counts.moved[spec.table] = (counts.moved[spec.table] ?? 0) + forth.length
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
    const inserted = await this.insertJsonIfFree(tx, name, meta, row, false)
    if (!inserted) throw new ProfileMergeChangedError()
    return inserted
  }

  /** Grava a linha guardada; com `skipTaken`, o lugar já ocupado não grava (devolve `null`). */
  private async insertJsonIfFree(
    tx: Executor,
    name: string,
    meta: TableColumns,
    row: Json,
    skipTaken = true,
  ): Promise<Json | null> {
    const cols = sql.join(
      meta.insertable.map((column) => ident(column)),
      sql`, `,
    )
    const [inserted] = rows<{ after: Json }>(
      await tx.execute(sql`insert into ${table(name)} as ins (${cols})
        select ${cols} from jsonb_populate_record(null::${table(name)}, ${JSON.stringify(row)}::jsonb)
        ${skipTaken ? sql`on conflict do nothing` : sql``}
        returning to_jsonb(ins.*) as after`),
    )
    return inserted?.after ?? null
  }

  /** Os totais de XP e moedas dos dois perfis, travados (a linha inteira, para a cópia). */
  private async rewardTotals(tx: Executor, pair: ProfileMergePair) {
    const found = rows<{
      user_id: string
      xp: number | string
      coin_balance: number | string
      lifetime_coins_earned: number | string
      row: Json
    }>(
      await tx.execute(sql`select g.user_id::text as user_id, g.xp, g.coin_balance, g.lifetime_coins_earned, to_jsonb(g) as row
        from members.gamification_profiles g
        where g.user_id = any(${uuidArray([pair.sourceProfileId, pair.targetProfileId])}) and g.audience = 'kids'
        order by g.id for update`),
    )
    const side = (id: string) => {
      const row = found.find((candidate) => candidate.user_id === id)
      return row
        ? {
            row: row.row,
            totals: {
              xp: Number(row.xp),
              coins: Number(row.coin_balance),
              lifetime: Number(row.lifetime_coins_earned),
            } satisfies MergeRewardTotals,
          }
        : null
    }
    return { target: side(pair.targetProfileId), source: side(pair.sourceProfileId) }
  }

  /** Soma os deltas dados aos totais de um perfil. */
  private async addTotals(tx: Executor, profileId: string, delta: MergeRewardTotals) {
    await tx.execute(sql`update members.gamification_profiles
      set xp = xp + ${delta.xp}, coin_balance = coin_balance + ${delta.coins},
        lifetime_coins_earned = lifetime_coins_earned + ${delta.lifetime}, updated_at = now()
      where user_id = ${profileId}::uuid and audience = 'kids'`)
  }

  /**
   * O total de XP de F soma o que foi e o de S diminui igual; as moedas passam de um lado para o
   * outro sem criar nem destruir (`mergeRewardApply`). O livro guarda o que mudou DE FATO em cada
   * lado, e a volta desfaz por ele. F ainda sem perfil de gamificação ganha um novo, com a sequência
   * e o resto do de S e os totais zerados (os totais vêm pela soma, como no outro caso): o de S fica
   * em S, e a volta devolve os totais por `reward_adjust`, nunca pelo perfil inteiro.
   */
  private async adjustRewards(
    tx: Tx,
    runId: string,
    pair: ProfileMergePair,
    moved: MergeRewardTotals,
    columns: Map<string, TableColumns>,
    addresses: Addresses,
    ledger: Ledger,
  ) {
    const meta = columns.get(MEMBERS_MERGE_REWARD_TOTALS_TABLE)
    if (!meta) throw new ProfileMergeChangedError()
    const totals = await this.rewardTotals(tx, pair)
    const zero: MergeRewardTotals = { xp: 0, coins: 0, lifetime: 0 }
    let target = totals.target?.totals ?? null
    if (!target) {
      // Nenhum dos dois tem totais: os eventos foram, não há saldo para somar.
      if (!totals.source) return
      const copy: Json = {
        ...totals.source.row,
        id: mergeCopiedRowId(runId, String(totals.source.row.id)),
        user_id: addresses.target.profileId,
        xp: 0,
        coin_balance: 0,
        lifetime_coins_earned: 0,
        coins_earned_today: 0,
        created_at: this.clock().toISOString(),
        updated_at: this.clock().toISOString(),
      }
      if (meta.account) copy[meta.account] = addresses.target.creatorAccountId
      if (meta.inst) copy[INST_COLUMN] = null
      const after = await this.insertJson(tx, MEMBERS_MERGE_REWARD_TOTALS_TABLE, meta, copy)
      ledger.push({
        table: MEMBERS_MERGE_REWARD_TOTALS_TABLE,
        op: 'object_copy',
        original: totals.source.row,
        after,
      })
      target = zero
    }
    // Sem a linha de S não há saldo de onde as moedas saiam: só o XP e o total ganho somam em F.
    const applied = totals.source
      ? mergeRewardApply(moved, target, totals.source.totals)
      : { target: mergeRewardApply({ ...moved, coins: 0 }, target, zero).target, source: zero }
    await this.addTotals(tx, pair.targetProfileId, applied.target)
    if (totals.source) await this.addTotals(tx, pair.sourceProfileId, applied.source)
    ledger.applied = applied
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
      if (isMergePaletteRow(mergeCreationIdentity(row)) && (target || targetFloors.has('pinta')))
        continue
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
      'learning_sonora_objects',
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
      (entry) => entry.row.tool === 'pinta' && !isMergePaletteRow(mergeCreationIdentity(entry.row)),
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
        : tool === 'sonora'
          ? 'learning_sonora_objects'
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
        if (queue !== 'learning_molda_objects' && queue !== 'learning_sonora_objects') {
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

  /**
   * Desfaz uma linha do livro; o que F mudou depois da junção fica onde está. A troca da aula
   * ("Escola") volta na ordem inversa da aplicação (`swap_out`, `to_target`, `swap_in`): a cópia
   * da linha de F que foi para S sai (`swap_in`), a linha de S volta para S (`to_target`, com o lugar
   * dela livre) e a linha de F volta para F (`swap_out`, só com o lugar livre). Nenhum passo colide:
   * o lugar ocupado preserva, nunca derruba a transação.
   */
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
    const keyColumns = meta.all.has('id')
      ? ['id']
      : (mergeNaturalKey(name) ?? ['subject_kind', 'subject_id', 'tool'])
    const locate = (row: Json): SQL => matchesRow('t', name, keyColumns, row)
    const unchanged = async () => {
      if (!entry.after) return false
      const [hit] = rows<{ ok: boolean }>(
        await tx.execute(sql`select exists (select 1 from ${table(name)} t where ${locate(entry.after)}
          and to_jsonb(t) = ${JSON.stringify(entry.after)}::jsonb) as ok`),
      )
      return hit?.ok === true
    }
    // Devolve a linha ao estado guardado, só se o lugar de destino da chave natural está livre.
    const restore = async (row: Json, keepCounter = false) => {
      const cols = meta.insertable.filter((column) => column in row)
      const updated = rows<{ ok: number }>(
        await tx.execute(sql`update ${table(name)} t set ${sql.join(
          cols.map((column) =>
            keepCounter && column === 'last_reserved_revision'
              ? sql`${ident(column)} = greatest(t.${ident(column)}, r.${ident(column)})`
              : sql`${ident(column)} = r.${ident(column)}`,
          ),
          sql`, `,
        )} from jsonb_populate_record(null::${table(name)}, ${JSON.stringify(row)}::jsonb) r
          where ${locate(entry.after as Json)} and ${destinationFree(name, row)}
          returning 1 as ok`),
      )
      return updated.length > 0
    }
    switch (entry.op) {
      case 'to_target':
      case 'to_source':
        if (!entry.original || !(await unchanged())) return 'preserved'
        return (await restore(entry.original)) ? 'undone' : 'preserved'
      case 'swap_in': {
        // A cópia da linha de F que a troca deixou em S sai; a linha de F volta no `swap_out`.
        if (!entry.after || !(await unchanged())) return 'preserved'
        await tx.execute(sql`delete from ${table(name)} t where ${locate(entry.after)}`)
        return 'undone'
      }
      case 'swap_out': {
        // A linha de F volta a F quando o lugar dela está livre (a de S já voltou para S).
        if (!entry.original) return 'preserved'
        const back = await this.insertJsonIfFree(tx, name, meta, entry.original)
        return back ? 'undone' : 'preserved'
      }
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
        await tx.execute(sql`update members.learning_creations set deleted_at = ${at(now)}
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
        // O rascunho de F volta à revisão de antes, mas a reserva das revisões só anda para a
        // frente: a próxima gravação de F nunca reusa o número (nem a chave no R2) da junção.
        return (await restore(entry.original, true)) ? 'undone' : 'preserved'
      case 'reward_adjust': {
        // Cada lado desfaz o que mudou nele; as moedas voltam só até o que F ainda tem.
        const totals = await this.rewardTotals(tx, {
          sourceProfileId: addresses.source.profileId,
          targetProfileId: addresses.target.profileId,
        })
        const zero: MergeRewardTotals = { xp: 0, coins: 0, lifetime: 0 }
        const back: MergeRewardApplied = mergeRewardRevert(
          mergeRewardFromRecord(entry.after),
          totals.target?.totals ?? zero,
          totals.source?.totals ?? zero,
        )
        if (!totals.target || !totals.source) {
          // Um lado sem a linha: as moedas não têm de onde sair nem para onde ir.
          back.target.coins = 0
          back.source.coins = 0
        }
        if (totals.target) await this.addTotals(tx, addresses.target.profileId, back.target)
        if (totals.source) await this.addTotals(tx, addresses.source.profileId, back.source)
        return 'undone'
      }
      default:
        // As filas dos objetos e o piso copiados ficam: a retirada canônica cuida deles com a lápide.
        return 'preserved'
    }
  }
}

/** As linhas do dependente da tentativa que seguem as tentativas (e as duplas) que foram para F. */
function dependentFollows(
  dependent: MergeAttemptDependent,
  ids: { attempts: SQL; sessions: SQL },
): SQL {
  return dependent.follows === 'attempt'
    ? sql`s.attempt_id = any(${ids.attempts})`
    : sql`(s.attempt_id = any(${ids.attempts}) or s.shared_session_id = any(${ids.sessions}))`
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
  /** O que mudou de fato nos totais de cada lado (`adjustRewards`). */
  applied: MergeRewardApplied | null = null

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
    if (this.applied && !mergeRewardIsZero(this.applied))
      all.push({
        table: MEMBERS_MERGE_REWARD_TOTALS_TABLE,
        op: 'reward_adjust',
        original: null,
        after: mergeRewardRecord(this.applied),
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
