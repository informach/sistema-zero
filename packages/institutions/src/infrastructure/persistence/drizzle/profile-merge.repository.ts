import { SCHOOL_ENROLLMENT_OPEN_STATUSES } from '@sistemazero/core/institutions'
import {
  PROFILE_MERGE_ITEM_MAX,
  type ProfileMergeCounts,
  type ProfileMergeItem,
  type ProfileMergePair,
  type ProfileMergePeerApplyRequest,
  type ProfileMergePeerPreview,
  type ProfileMergePeerReceipt,
  type ProfileMergePeerRevertRequest,
  profileMergePeerReceiptHash,
} from '@sistemazero/core/profile-merge'
import { sha256Hex } from '@sistemazero/core/security'
import { type SQL, sql } from 'drizzle-orm'
import { profileMergeChanged, profileMergeTooManyItems } from '../../../domain/profile-merge'
import type { Database } from './db'
import { type Transaction, withStaff } from './tenant'

type Json = Record<string, unknown>
type LedgerRow = {
  table: string
  op: 'update' | 'recipient_move' | 'result_swap'
  key: Json
  original: Json
  after: Json
}

/** As vagas do E6 acompanham as matrículas abertas que mudam de perfil (antes e depois). */
export interface ProfileMergeSeats {
  registrationsChanging<T>(
    institutionId: string,
    registrationIds: readonly string[],
    work: () => Promise<T>,
  ): Promise<T>
  /**
   * As vagas de agora destes cadastros, e os perfis que podem ter perdido a vaga (repetir não muda
   * nada no Members; nunca lança). A repetição da aplicação ou da volta acerta por aqui.
   */
  seatRegistrations(
    institutionId: string,
    registrationIds: readonly string[],
    releases?: readonly string[],
  ): Promise<void>
}

/** O recibo guardado da junção (a linha do livro). */
type StoredRun = {
  state: 'applied' | 'reverted'
  consent_hash: string
  rows: LedgerRow[]
  apply_receipt: ProfileMergePeerReceipt | null
  revert_receipt: ProfileMergePeerReceipt | null
}
type Outcome = { receipt: ProfileMergePeerReceipt; rows: readonly LedgerRow[]; replay: boolean }

const OPEN_ENROLLMENT: readonly string[] = SCHOOL_ENROLLMENT_OPEN_STATUSES

function rows<T>(result: unknown): T[] {
  return [...(result as Iterable<T>)]
}
function activityItemKey(assignmentId: string) {
  return `institutions:activity:${assignmentId}`
}
/** Um id estável para a troca dos resultados (o lugar de passagem da mesma atividade). */
function parkingId(runId: string, assignmentId: string) {
  const hex = sha256Hex(`profile-merge-parking:${runId}:${assignmentId}`)
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}

/**
 * As matrículas abertas do livro, por escola: os cadastros cujas vagas do E6 mudam com a junção (na
 * aplicação e na volta). Lê só `original.institution_id`, `original.registration_id` e
 * `original.status`, que ficam também no livro enxuto depois da volta.
 */
export function profileMergeOpenRegistrations(
  rows: readonly Pick<LedgerRow, 'table' | 'original'>[],
): { institutionId: string; registrationIds: string[] }[] {
  const schools = new Map<string, Set<string>>()
  for (const entry of rows)
    if (
      entry.table === 'class_enrollments' &&
      OPEN_ENROLLMENT.includes(String(entry.original.status))
    ) {
      const institutionId = String(entry.original.institution_id)
      schools.set(
        institutionId,
        (schools.get(institutionId) ?? new Set()).add(String(entry.original.registration_id)),
      )
    }
  return [...schools].map(([institutionId, ids]) => ({ institutionId, registrationIds: [...ids] }))
}

/**
 * O livro enxuto que fica depois da volta: as cópias das linhas saem (o serviço das escolas não tem
 * par da exclusão da criança: com histórico escolar, o Auth manda à revisão da equipe), e só fica o
 * que a repetição da volta precisa para acertar as vagas (a escola, o cadastro e a situação das
 * matrículas abertas).
 */
export function profileMergeSlimLedger(rows: readonly LedgerRow[]): LedgerRow[] {
  return rows
    .filter(
      (entry) =>
        entry.table === 'class_enrollments' &&
        OPEN_ENROLLMENT.includes(String(entry.original.status)),
    )
    .map((entry) => ({
      table: entry.table,
      op: entry.op,
      key: { id: entry.key.id },
      original: {
        institution_id: entry.original.institution_id,
        registration_id: entry.original.registration_id,
        status: entry.original.status,
      },
      after: {},
    }))
}

/** As atualizações simples de dono (tabela, coluna e o filtro do perfil de S). */
const SIMPLE: readonly {
  table: string
  set: (target: string, source: string) => SQL
  where: (source: string) => SQL
}[] = [
  {
    table: 'assignment_messages',
    set: (target) => sql`author_user_id = ${target}::uuid`,
    where: (source) => sql`s.author_kind = 'aluno' and s.author_user_id = ${source}::uuid`,
  },
]

/**
 * O que fica em S, só contado na prévia (`kept`). As decisões de autorização da família são
 * append-only e nominais (a 0013 tira UPDATE e DELETE da equipe): a decisão fica com o perfil que a
 * família escolheu quando assinou, presa à inscrição dela, nunca reatribuída.
 */
const KEPT: readonly { table: string; where: (source: string) => SQL }[] = [
  {
    table: 'enrollment_authorization_decisions',
    where: (source) => sql`s.profile_id = ${source}::uuid`,
  },
]

/**
 * Lote M do Sistema Zero Escola: o par do serviço das escolas na junção do perfil da escola no da
 * família. Sempre pela porta da equipe (`withStaff`): a junção atravessa escolas. As matrículas
 * abertas mudam de perfil pela régua das vagas do E6 (`registrationsChanging`, fora da transação).
 */
export class DrizzleProfileMergeInstitutionsRepository {
  constructor(
    private readonly db: Database,
    private readonly seats: ProfileMergeSeats | null,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async preview(runId: string, pair: ProfileMergePair): Promise<ProfileMergePeerPreview> {
    const inventory = await withStaff(this.db, (tx) => this.inventory(tx, pair))
    return {
      peer: 'institutions',
      runId,
      pair,
      moves: inventory.moves,
      kept: inventory.kept,
      items: inventory.items,
      inventoryHash: inventory.hash,
      previewedAt: this.clock().toISOString(),
    }
  }

  async apply(request: ProfileMergePeerApplyRequest): Promise<ProfileMergePeerReceipt> {
    const { sourceProfileId: S, targetProfileId: F } = request.pair
    // A repetição (o recibo já gravado) acerta as vagas de novo: a aplicação pode ter gravado e caído
    // antes do acerto do E6.
    const fast = await this.replayOutside(request.runId, 'apply', request.consentHash)
    if (fast) return this.settled(fast, [S])
    const inventory = await withStaff(this.db, (tx) => this.inventory(tx, request.pair))
    if (inventory.hash !== request.inventoryHash) {
      // H5: outro pedido igual pode ter aplicado entre a leitura do recibo e a do inventário.
      const late = await this.replayOutside(request.runId, 'apply', request.consentHash)
      if (late) return this.settled(late, [S])
      throw profileMergeChanged()
    }
    const ledger: LedgerRow[] = []
    const moved: ProfileMergeCounts = {}
    const swapped: ProfileMergeCounts = {}
    const count = (bucket: ProfileMergeCounts, table: string, n: number) => {
      if (n) bucket[table] = (bucket[table] ?? 0) + n
    }
    const now = this.clock()
    // Tudo numa transação só; as escolas com matrícula aberta embrulham a transação na régua das
    // vagas do E6 (a leitura de antes, a mudança e o acerto depois). Se a transação falha, nada mudou.
    const work = () =>
      withStaff(this.db, async (tx): Promise<Outcome> => {
        await tx.execute(sql`select set_config('lock_timeout', '5s', true)`)
        await this.lockRun(tx, request.runId)
        // H5: com a trava da junção, o recibo gravado por outro pedido igual volta como repetição.
        const stored = await this.storedLocked(tx, request.runId)
        if (stored) {
          const replay = replayOf(stored, 'apply', request.consentHash)
          if (!replay) throw profileMergeChanged()
          return replay
        }
        const again = await this.inventory(tx, request.pair)
        if (again.hash !== request.inventoryHash) throw profileMergeChanged()
        const enrollments = await this.update(
          tx,
          'class_enrollments',
          sql`profile_id = ${F}::uuid, updated_at = now()`,
          sql`s.profile_id = ${S}::uuid`,
        )
        ledger.push(...enrollments)
        count(moved, 'class_enrollments', enrollments.length)
        for (const entry of SIMPLE) {
          const changed = await this.update(tx, entry.table, entry.set(F, S), entry.where(S))
          ledger.push(...changed)
          count(moved, entry.table, changed.length)
        }
        // A atividade recebida (o modelo das famílias): a que F não tem vai; a dos dois segue a escolha.
        for (const recipient of again.recipients) {
          if (recipient.collides) {
            if (request.choices[activityItemKey(recipient.assignmentId)] !== 'school') continue
            ledger.push(await this.swapResults(tx, request.runId, recipient.assignmentId, S, F))
            count(swapped, 'assignment_results', 1)
            continue
          }
          ledger.push(await this.moveRecipient(tx, recipient.assignmentId, S, F))
          count(moved, 'assignment_recipients', 1)
        }
        // A inscrição antiga das famílias, quando F não tem outra aberta na mesma conta.
        const legacy = await this.update(
          tx,
          'enrollments',
          sql`profile_id = ${F}::uuid, child_ref = ${`profile:${F}`}, updated_at = now()`,
          sql`s.profile_id = ${S}::uuid and not exists (select 1 from institutions.enrollments f
          where f.institution_id = s.institution_id and f.account_id = s.account_id and f.child_ref = ${`profile:${F}`})`,
        )
        ledger.push(...legacy)
        count(moved, 'enrollments', legacy.length)
        // Os rascunhos e o plano das atividades.
        const drafts = await this.update(
          tx,
          'assignments',
          sql`draft_profile_ids = array_replace(draft_profile_ids, ${S}::uuid, ${F}::uuid), updated_at = now()`,
          sql`${S}::uuid = any(s.draft_profile_ids) and not (${F}::uuid = any(s.draft_profile_ids))`,
        )
        const plans = await this.update(
          tx,
          'assignments',
          sql`plan_profile_id = ${F}::uuid, updated_at = now()`,
          sql`s.plan_profile_id = ${S}::uuid and not exists (select 1 from institutions.assignments f
          where f.institution_id = s.institution_id and f.plan_profile_id = ${F}::uuid)`,
        )
        ledger.push(...drafts, ...plans)
        count(moved, 'assignments', drafts.length + plans.length)
        // A agenda das oficinas que tirava S de um encontro passa a tirar F.
        const schedules = await this.update(
          tx,
          'workshop_schedules',
          sql`materialization = jsonb_set(materialization, '{excludedProfileIds}',
          (select coalesce(jsonb_agg(case when value = to_jsonb(${S}::text) then to_jsonb(${F}::text) else value end), '[]'::jsonb)
           from jsonb_array_elements(materialization->'excludedProfileIds')))`,
          sql`s.materialization ? 'excludedProfileIds' and s.materialization->'excludedProfileIds' ? ${S}`,
        )
        ledger.push(...schedules)
        count(moved, 'workshop_schedules', schedules.length)
        const receipt = receiptOf(request, 'apply', moved, swapped, again.kept, {}, now)
        await tx.execute(sql`insert into institutions.profile_merge_receipts
        (run_id, institution_id, source_profile_id, target_profile_id, state, consent_hash, inventory_hash, rows, apply_receipt, applied_at)
        values (${request.runId}::uuid, ${again.institutionId}::uuid, ${S}::uuid, ${F}::uuid, 'applied',
          ${request.consentHash}, ${request.inventoryHash}, ${JSON.stringify(ledger)}::jsonb,
          ${JSON.stringify(receipt)}::jsonb, ${now.toISOString()}::timestamptz)`)
        return { receipt, rows: ledger, replay: false }
      })
    const schools = [...inventory.enrollments].map(([institutionId, list]) => ({
      institutionId,
      registrationIds: [
        ...new Set(
          list
            .filter((row) => OPEN_ENROLLMENT.includes(row.status))
            .map((row) => row.registrationId),
        ),
      ],
    }))
    const outcome = await this.withSeats(schools, work)
    return outcome.replay ? this.settled(outcome, [S]) : outcome.receipt
  }

  /** Embrulha `work` na régua das vagas de cada escola com matrícula aberta que muda (aninhadas). */
  private withSeats<T>(
    schools: readonly { institutionId: string; registrationIds: readonly string[] }[],
    work: () => Promise<T>,
  ): Promise<T> {
    const seats = this.seats
    if (!seats) return work()
    return schools
      .filter((school) => school.registrationIds.length > 0)
      .reduce<() => Promise<T>>(
        (inner, school) => () =>
          seats.registrationsChanging(school.institutionId, school.registrationIds, inner),
        work,
      )()
  }

  /**
   * A repetição: as vagas dos cadastros do livro de novo (o estado desejado; repetir não muda nada),
   * com `releases` (S na aplicação, F na volta) podendo perder a vaga. Devolve o recibo gravado.
   */
  private async settled(outcome: Outcome, releases: readonly string[]) {
    const seats = this.seats
    if (seats)
      for (const school of profileMergeOpenRegistrations(outcome.rows))
        await seats.seatRegistrations(school.institutionId, school.registrationIds, releases)
    return outcome.receipt
  }

  async revert(request: ProfileMergePeerRevertRequest): Promise<ProfileMergePeerReceipt> {
    const { sourceProfileId: S, targetProfileId: F } = request.pair
    const fast = await this.replayOutside(request.runId, 'revert', request.consentHash)
    if (fast) return this.settled(fast, [F])
    const now = this.clock()
    // A leitura de fora só escolhe as escolas da régua das vagas; o livro vale o que a transação
    // relê com a trava (H5 e a volta da troca: uma volta só, nunca duas).
    const outside = await this.storedOutside(request.runId)
    const schools = profileMergeOpenRegistrations(outside?.rows ?? [])
    const work = () =>
      withStaff(this.db, async (tx): Promise<Outcome> => {
        await tx.execute(sql`select set_config('lock_timeout', '5s', true)`)
        await this.lockRun(tx, request.runId)
        const run = await this.storedLocked(tx, request.runId)
        if (!run) {
          // Nada aplicado (o passo incerto que entrou na volta): o recibo vazio fica gravado.
          const empty = receiptOf(request, 'revert', {}, {}, {}, {}, now)
          await tx.execute(sql`insert into institutions.profile_merge_receipts
            (run_id, institution_id, source_profile_id, target_profile_id, state, consent_hash, inventory_hash, rows, revert_receipt, reverted_at)
            values (${request.runId}::uuid, null, ${S}::uuid, ${F}::uuid,
              'reverted', ${request.consentHash}, null, '[]'::jsonb, ${JSON.stringify(empty)}::jsonb, ${now.toISOString()}::timestamptz)`)
          return { receipt: empty, rows: [], replay: false }
        }
        if (run.consent_hash !== request.consentHash) throw profileMergeChanged()
        if (run.state === 'reverted') {
          const replay = replayOf(run, 'revert', request.consentHash)
          if (!replay) throw profileMergeChanged()
          return replay
        }
        const moved: ProfileMergeCounts = {}
        const preserved: ProfileMergeCounts = {}
        const bump = (bucket: ProfileMergeCounts, table: string) => {
          bucket[table] = (bucket[table] ?? 0) + 1
        }
        for (const entry of [...run.rows].reverse()) {
          const done =
            entry.op === 'recipient_move'
              ? await this.undoRecipient(tx, entry)
              : entry.op === 'result_swap'
                ? await this.undoSwap(tx, request.runId, entry)
                : await this.restore(tx, entry)
          bump(done ? moved : preserved, entry.table)
        }
        const receipt = receiptOf(request, 'revert', moved, {}, {}, preserved, now)
        await tx.execute(sql`update institutions.profile_merge_receipts set state = 'reverted',
          rows = ${JSON.stringify(profileMergeSlimLedger(run.rows))}::jsonb,
          revert_receipt = ${JSON.stringify(receipt)}::jsonb, reverted_at = ${now.toISOString()}::timestamptz
          where run_id = ${request.runId}::uuid and state = 'applied'`)
        return { receipt, rows: run.rows, replay: false }
      })
    const outcome = await this.withSeats(schools, work)
    // A repetição, ou o livro que a leitura de fora não viu, acerta as vagas pelo livro relido.
    if (outcome.replay || (!schools.length && outcome.rows.length))
      return this.settled(outcome, [F])
    return outcome.receipt
  }

  // ── Apoio ──────────────────────────────────────────────────────────────────────────────────

  /** A trava da junção: a aplicação e a volta da mesma junção nunca andam juntas. */
  private async lockRun(tx: Transaction, runId: string) {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`institutions-profile-merge-run:${runId}`}, 0))`,
    )
  }

  private async storedOutside(runId: string): Promise<StoredRun | null> {
    const [row] = await withStaff(this.db, async (tx) =>
      rows<StoredRun>(
        await tx.execute(sql`select state, consent_hash, rows, apply_receipt, revert_receipt
          from institutions.profile_merge_receipts where run_id = ${runId}::uuid`),
      ),
    )
    return row ?? null
  }

  private async storedLocked(tx: Transaction, runId: string): Promise<StoredRun | null> {
    const [row] = rows<StoredRun>(
      await tx.execute(sql`select state, consent_hash, rows, apply_receipt, revert_receipt
        from institutions.profile_merge_receipts where run_id = ${runId}::uuid for update`),
    )
    return row ?? null
  }

  /** O atalho de fora da transação: o recibo já gravado desta ação, como repetição. */
  private async replayOutside(
    runId: string,
    action: 'apply' | 'revert',
    consentHash: string,
  ): Promise<Outcome | null> {
    const row = await this.storedOutside(runId)
    if (!row) return null
    const replay = replayOf(row, action, consentHash)
    // Uma volta sem nada aplicado já gravou a linha: aplicar depois dela é outra junção.
    if (!replay && action === 'apply') throw profileMergeChanged()
    return replay
  }

  /** Atualiza as linhas do `where` (alias `s`, com `id`), guardando a de antes e a de depois. */
  private async update(tx: Transaction, table: string, set: SQL, where: SQL): Promise<LedgerRow[]> {
    const changed = rows<{ original: Json; after: Json }>(
      await tx.execute(sql`with picked as (select s.id, to_jsonb(s) as original from ${sql.raw(`institutions.${table}`)} s where ${where} for update)
        update ${sql.raw(`institutions.${table}`)} t set ${set}
        from picked where t.id = picked.id
        returning picked.original as original, to_jsonb(t) as after`),
    )
    return changed.map((row) => ({ table, op: 'update', key: { id: row.after.id }, ...row }))
  }

  /** Volta uma linha ao que era, se ela segue como a junção deixou. */
  private async restore(tx: Transaction, entry: LedgerRow): Promise<boolean> {
    const table = sql.raw(`institutions.${entry.table}`)
    const columns = Object.keys(entry.original).filter((column) => /^[a-z_]+$/.test(column))
    const done = rows<{ id: string }>(
      await tx.execute(sql`update ${table} t set ${sql.join(
        columns.map((column) => sql`${sql.raw(`"${column}"`)} = r.${sql.raw(`"${column}"`)}`),
        sql`, `,
      )} from jsonb_populate_record(null::${table}, ${JSON.stringify(entry.original)}::jsonb) r
        where t.id = ${String(entry.key.id)}::uuid and to_jsonb(t) = ${JSON.stringify(entry.after)}::jsonb
        returning t.id`),
    )
    return done.length > 0
  }

  /** A atividade que só S recebeu vai para F: o destinatário novo, o resultado e o de S sai. */
  private async moveRecipient(
    tx: Transaction,
    assignmentId: string,
    S: string,
    F: string,
  ): Promise<LedgerRow> {
    const [original] = rows<{ row: Json }>(
      await tx.execute(sql`select to_jsonb(r) as row from institutions.assignment_recipients r
        where r.assignment_id = ${assignmentId}::uuid and r.profile_id = ${S}::uuid for update`),
    )
    if (!original) throw profileMergeChanged()
    await tx.execute(sql`insert into institutions.assignment_recipients (assignment_id, institution_id, profile_id, enrollment_id, created_at)
      select assignment_id, institution_id, ${F}::uuid, enrollment_id, created_at from institutions.assignment_recipients
      where assignment_id = ${assignmentId}::uuid and profile_id = ${S}::uuid`)
    await tx.execute(sql`update institutions.assignment_results set profile_id = ${F}::uuid
      where assignment_id = ${assignmentId}::uuid and profile_id = ${S}::uuid`)
    await tx.execute(sql`delete from institutions.assignment_recipients
      where assignment_id = ${assignmentId}::uuid and profile_id = ${S}::uuid`)
    return {
      table: 'assignment_recipients',
      op: 'recipient_move',
      key: { assignment_id: assignmentId },
      original: original.row,
      after: { ...original.row, profile_id: F },
    }
  }

  private async undoRecipient(tx: Transaction, entry: LedgerRow): Promise<boolean> {
    const assignmentId = String(entry.key.assignment_id)
    const S = String(entry.original.profile_id),
      F = String(entry.after.profile_id)
    const [present] = rows<{ ok: boolean }>(
      await tx.execute(sql`select exists (select 1 from institutions.assignment_recipients
        where assignment_id = ${assignmentId}::uuid and profile_id = ${F}::uuid)
        and not exists (select 1 from institutions.assignment_recipients
        where assignment_id = ${assignmentId}::uuid and profile_id = ${S}::uuid) as ok`),
    )
    if (!present?.ok) return false
    await tx.execute(sql`insert into institutions.assignment_recipients (assignment_id, institution_id, profile_id, enrollment_id, created_at)
      select assignment_id, institution_id, ${S}::uuid, enrollment_id, created_at from institutions.assignment_recipients
      where assignment_id = ${assignmentId}::uuid and profile_id = ${F}::uuid`)
    await tx.execute(sql`update institutions.assignment_results set profile_id = ${S}::uuid
      where assignment_id = ${assignmentId}::uuid and profile_id = ${F}::uuid`)
    await tx.execute(sql`delete from institutions.assignment_recipients
      where assignment_id = ${assignmentId}::uuid and profile_id = ${F}::uuid`)
    return true
  }

  /** A escolha "Escola" na atividade dos dois: os resultados trocam de dono, por um lugar de passagem. */
  private async swapResults(
    tx: Transaction,
    runId: string,
    assignmentId: string,
    S: string,
    F: string,
  ): Promise<LedgerRow> {
    const parking = parkingId(runId, assignmentId)
    await this.exchange(tx, assignmentId, S, F, parking)
    return {
      table: 'assignment_results',
      op: 'result_swap',
      key: { assignment_id: assignmentId },
      original: { S, F },
      after: { S, F },
    }
  }

  /**
   * A volta da troca dos resultados. Só roda dentro da volta, com a trava da junção e a linha do
   * livro travada em `applied` (uma volta só: a segunda é repetição).
   */
  private async undoSwap(tx: Transaction, runId: string, entry: LedgerRow): Promise<boolean> {
    const assignmentId = String(entry.key.assignment_id)
    await this.exchange(
      tx,
      assignmentId,
      String(entry.original.F),
      String(entry.original.S),
      parkingId(runId, assignmentId),
    )
    return true
  }

  private async exchange(
    tx: Transaction,
    assignmentId: string,
    from: string,
    to: string,
    parking: string,
  ) {
    await tx.execute(sql`insert into institutions.assignment_recipients (assignment_id, institution_id, profile_id, enrollment_id, created_at)
      select assignment_id, institution_id, ${parking}::uuid, enrollment_id, created_at from institutions.assignment_recipients
      where assignment_id = ${assignmentId}::uuid and profile_id = ${from}::uuid`)
    await tx.execute(sql`update institutions.assignment_results set profile_id = ${parking}::uuid
      where assignment_id = ${assignmentId}::uuid and profile_id = ${from}::uuid`)
    await tx.execute(sql`update institutions.assignment_results set profile_id = ${from}::uuid
      where assignment_id = ${assignmentId}::uuid and profile_id = ${to}::uuid`)
    await tx.execute(sql`update institutions.assignment_results set profile_id = ${to}::uuid
      where assignment_id = ${assignmentId}::uuid and profile_id = ${parking}::uuid`)
    await tx.execute(sql`delete from institutions.assignment_recipients
      where assignment_id = ${assignmentId}::uuid and profile_id = ${parking}::uuid`)
  }

  private async inventory(tx: Transaction, pair: ProfileMergePair) {
    const { sourceProfileId: S, targetProfileId: F } = pair
    const enrollmentRows = rows<{
      id: string
      institutionId: string
      registrationId: string
      status: string
      digest: string
    }>(
      await tx.execute(sql`select id::text, institution_id::text as "institutionId", registration_id::text as "registrationId",
          status, md5(to_jsonb(s)::text) as digest
        from institutions.class_enrollments s where s.profile_id = ${S}::uuid order by id`),
    )
    const enrollments = new Map<string, typeof enrollmentRows>()
    for (const row of enrollmentRows)
      enrollments.set(row.institutionId, [...(enrollments.get(row.institutionId) ?? []), row])
    const recipients = rows<{
      assignmentId: string
      collides: boolean
      label: string | null
      schoolDone: boolean | null
      familyDone: boolean | null
      digest: string
    }>(
      await tx.execute(sql`select r.assignment_id::text as "assignmentId",
          exists (select 1 from institutions.assignment_recipients f where f.assignment_id = r.assignment_id and f.profile_id = ${F}::uuid) as collides,
          (select a.lessons->0->>'title' from institutions.assignments a where a.id = r.assignment_id) as label,
          (select x.did_lessons from institutions.assignment_results x where x.assignment_id = r.assignment_id and x.profile_id = ${S}::uuid) as "schoolDone",
          (select x.did_lessons from institutions.assignment_results x where x.assignment_id = r.assignment_id and x.profile_id = ${F}::uuid) as "familyDone",
          md5(to_jsonb(r)::text || coalesce((select to_jsonb(x)::text from institutions.assignment_results x where x.assignment_id = r.assignment_id and x.profile_id = ${S}::uuid), '')) as digest
        from institutions.assignment_recipients r where r.profile_id = ${S}::uuid order by r.assignment_id`),
    )
    const moves: ProfileMergeCounts = {}
    const kept: ProfileMergeCounts = {}
    const digests = [
      `class_enrollments:${enrollmentRows.map((row) => row.digest).join(',')}`,
      `assignment_recipients:${recipients.map((row) => `${row.digest}:${row.collides}`).join(',')}`,
    ]
    if (enrollmentRows.length) moves.class_enrollments = enrollmentRows.length
    const free = recipients.filter((row) => !row.collides).length
    if (free) moves.assignment_recipients = free
    const counted: readonly { name: string; sql: SQL; bucket: ProfileMergeCounts }[] = [
      ...SIMPLE.map((entry) => ({
        name: entry.table,
        sql: sql`select count(*)::int as n, md5(string_agg(md5(to_jsonb(s)::text), ',' order by s.id)) as digest
          from ${sql.raw(`institutions.${entry.table}`)} s where ${entry.where(S)}`,
        bucket: moves,
      })),
      {
        name: 'enrollments',
        sql: sql`select count(*)::int as n, md5(string_agg(md5(to_jsonb(s)::text), ',' order by s.id)) as digest
          from institutions.enrollments s where s.profile_id = ${S}::uuid`,
        bucket: moves,
      },
      {
        name: 'assignments',
        sql: sql`select count(*)::int as n, md5(string_agg(md5(to_jsonb(s)::text), ',' order by s.id)) as digest
          from institutions.assignments s where s.plan_profile_id = ${S}::uuid or ${S}::uuid = any(s.draft_profile_ids)`,
        bucket: moves,
      },
      {
        name: 'workshop_schedules',
        sql: sql`select count(*)::int as n, md5(string_agg(md5(to_jsonb(s)::text), ',' order by s.id)) as digest
          from institutions.workshop_schedules s where s.materialization->'excludedProfileIds' ? ${S}`,
        bucket: moves,
      },
      ...KEPT.map((entry) => ({
        name: entry.table,
        sql: sql`select count(*)::int as n, md5(string_agg(md5(to_jsonb(s)::text), ',' order by s.id)) as digest
          from ${sql.raw(`institutions.${entry.table}`)} s where ${entry.where(S)}`,
        bucket: kept,
      })),
    ]
    for (const entry of counted) {
      const [stat] = rows<{ n: number; digest: string | null }>(await tx.execute(entry.sql))
      digests.push(`${entry.name}:${stat?.digest ?? ''}`)
      if (stat?.n) entry.bucket[entry.name] = stat.n
    }
    // Itens demais: recusa (o Auth fecha a prévia com `too_many_items`), nunca um corte calado.
    if (recipients.filter((row) => row.collides).length > PROFILE_MERGE_ITEM_MAX)
      throw profileMergeTooManyItems()
    const items: ProfileMergeItem[] = recipients
      .filter((row) => row.collides)
      .map((row) => ({
        key: activityItemKey(row.assignmentId),
        kind: 'activity',
        label: (row.label || 'Atividade da escola').slice(0, 160),
        school: { at: null, summary: row.schoolDone ? 'Aulas feitas' : 'Em andamento' },
        family: { at: null, summary: row.familyDone ? 'Aulas feitas' : 'Em andamento' },
      }))
    return {
      moves,
      kept,
      items,
      enrollments,
      recipients,
      institutionId: enrollmentRows[0]?.institutionId ?? null,
      hash: sha256Hex(
        JSON.stringify({ purpose: 'institutions_profile_merge_inventory_v1', pair, digests }),
      ),
    }
  }
}

/** O recibo gravado desta ação como repetição; outro consentimento é "mudou". */
function replayOf(run: StoredRun, action: 'apply' | 'revert', consentHash: string): Outcome | null {
  if (run.consent_hash !== consentHash) throw profileMergeChanged()
  const stored = action === 'apply' ? run.apply_receipt : run.revert_receipt
  return stored ? { receipt: { ...stored, replay: true }, rows: run.rows, replay: true } : null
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
    peer: 'institutions' as const,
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
