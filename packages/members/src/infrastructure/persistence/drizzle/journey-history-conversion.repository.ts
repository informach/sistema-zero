import { randomUUID } from 'node:crypto'
import { AdultJourneyPolicySchema, type CreatorJourneyCurriculum } from '@sistemazero/core/journey'
import { and, asc, desc, eq, gt, gte, inArray, type SQL, sql } from 'drizzle-orm'
import type { CourseEquivalenceProof } from '../../../domain/journey-unification/course-equivalence'
import {
  HISTORY_CONVERSION_TABLES,
  type HistoryConversionCourse,
  type HistoryConversionTable,
  ownerColumn,
  ownerValue,
  planHistoryRow,
} from '../../../domain/journey-unification/history-conversion'
import { type AdultCurriculumSync, syncAdultJourneyCurriculum } from './adult-journey.repository'
import {
  adultJourneyIsCanonical,
  latestCreatorJourneyCurriculum,
  lockCreatorJourneyCurriculum,
  translateForAdultCopies,
} from './creator-journey-curriculum-store'
import type { Database } from './db'
import {
  adultJourneyPolicy,
  courseEquivalences,
  journeyHistoryConversionRows,
  journeyHistoryConversionRuns,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type Executor = Pick<Database, 'execute'>

export type HistoryConversionCounts = Record<string, Record<string, number>>
export interface HistoryConversionPending {
  table: string
  subjectId: string
  key: Record<string, string>
  reason: string
  column: string
}
/**
 * O que acontece com o currículo da Jornada adulta: passa a citar os cursos canônicos
 * (`switched`), já citava (`unchanged`), não há revisão na fonte única ou política adulta para
 * trocar (a publicação seguinte leva o canônico), ou (na prévia) seria trocado.
 */
export type HistoryConversionCurriculum =
  | 'switched'
  | 'unchanged'
  | 'no_revision'
  | 'no_adult_policy'
  | 'would_switch'
export interface HistoryConversionSummary {
  runId: string | null
  equivalences: { legacyCourseId: string; canonicalCourseId: string; proofHash: string }[]
  counts: HistoryConversionCounts
  pending: HistoryConversionPending[]
  /** Fatos sem mapa ou ambíguos: a conversão só roda com eles quando a operação aceita. */
  blockingPending: number
  curriculum: HistoryConversionCurriculum
}
/**
 * Na reversão, o currículo adulto: fica canônico enquanto houver outra conversão aplicada; senão
 * volta à tradução da última revisão pelas cópias ou, sem tradução possível, ao de antes.
 */
export type HistoryRevertCurriculum =
  | 'kept_canonical'
  | 'translated'
  | 'restored_before'
  | 'unchanged'
  | 'no_adult_policy'
  | 'pending_equivalence'
export interface HistoryRevertSummary {
  counts: HistoryConversionCounts
  curriculum: HistoryRevertCurriculum
}

/** Pendências que fazem o adulto perder o fato na Jornada canônica: sem mapa ou ambíguo. */
const BLOCKING_PENDING = new Set(['unmapped', 'ambiguous'])

/** O conflito da reversão ou da conversão que mudou desde a prévia. → 409 */
export class HistoryConversionConflictError extends Error {
  readonly code = 'HISTORY_CONVERSION_CONFLICT'
}

const table = (spec: HistoryConversionTable) => sql.raw(`members.${spec.table}`)
const column = (name: string) => sql.raw(name)

/** A identidade da linha: o id (tabela sem chave natural) ou o sujeito, o tipo e a chave. */
function identity(spec: HistoryConversionTable, row: Readonly<Record<string, unknown>>) {
  const names = spec.key.length
    ? [spec.subject, ownerColumn(spec), ...(spec.keyStable ?? []), ...spec.key]
    : ['id']
  return Object.fromEntries(names.map((name) => [name, String(row[name])]))
}
/** A chave da colisão: a identidade, sem o tipo quando a chave única da tabela não o tem. */
function collisionKey(spec: HistoryConversionTable, key: Readonly<Record<string, string>>) {
  if (!spec.keyWithoutKind) return key
  const { [ownerColumn(spec)]: _owner, ...rest } = key
  return rest
}
function whereIdentity(key: Readonly<Record<string, string>>): SQL {
  return sql.join(
    Object.entries(key).map(([name, value]) => sql`${column(name)} = ${value}`),
    sql` and `,
  )
}

/**
 * Jornada única (J5): a conversão do histórico dos adultos das cópias `-adulto` para os cursos
 * canônicos, pela prova de equivalência (J1).
 * - `preview` só lê e diz o que mudaria e o que ficaria pendente (pode olhar só alguns cursos).
 * - `apply` converte TODAS as equivalências numa transação só, com as tabelas de fatos travadas
 *   para escrita (os gravadores esperam até o commit, sem perder um salvamento nem gravar fato
 *   depois da conferência), e troca o currículo da Jornada adulta para os ids canônicos na mesma
 *   transação (J5c): converter só parte deixaria a Jornada adulta citando cópias cujos fatos já
 *   foram para o canônico. Fato sem mapa ou ambíguo bloqueia, salvo quando a operação aceita (ele
 *   fica na cópia e deixa de contar na Jornada). Cada fato convertido entra no registro da
 *   execução com a linha original. Repetir não duplica: o fato já convertido é "sem mudança".
 * - `revert` desfaz uma execução pelo registro, da mais recente para a mais antiga. O fato novo,
 *   gravado depois no canônico, fica; o fato antigo que colidiria com ele fica no canônico e entra
 *   nas pendências da reversão. Sem outra conversão aplicada, a Jornada adulta volta às cópias.
 * Datas, autoria e ids das linhas não mudam; nada é emitido de novo.
 */
export class DrizzleJourneyHistoryConversionRepository {
  constructor(private readonly db: Database) {}

  async preview(canonicalCourseIds?: readonly string[]): Promise<HistoryConversionSummary> {
    return this.db.transaction(
      async (tx) =>
        this.run(tx, canonicalCourseIds, {
          write: false,
          actor: '',
          at: new Date(),
          allowPending: true,
        }),
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }

  async apply(input: {
    actor: string
    at: Date
    /** Converte mesmo com fatos sem mapa ou ambíguos (eles ficam na cópia). */
    allowPending?: boolean
  }): Promise<HistoryConversionSummary> {
    return this.db.transaction(async (tx) => {
      // A mesma ordem da publicação da Jornada: a fonte curricular antes dos fatos.
      await this.lockForConversion(tx)
      const [newer] = await tx
        .select({ id: journeyHistoryConversionRuns.id })
        .from(journeyHistoryConversionRuns)
        .where(
          and(
            eq(journeyHistoryConversionRuns.state, 'applied'),
            gte(journeyHistoryConversionRuns.appliedAt, input.at),
          ),
        )
        .limit(1)
      if (newer)
        throw new HistoryConversionConflictError(
          `Já há uma conversão aplicada neste instante ou depois (${newer.id}).`,
        )
      return this.run(tx, undefined, {
        write: true,
        actor: input.actor,
        at: input.at,
        allowPending: input.allowPending ?? false,
      })
    })
  }

  async revert(input: { runId: string; at: Date }): Promise<HistoryRevertSummary> {
    return this.db.transaction(async (tx) => {
      await this.lockForConversion(tx)
      const [run] = await tx
        .select()
        .from(journeyHistoryConversionRuns)
        .where(eq(journeyHistoryConversionRuns.id, input.runId))
        .for('update')
      if (!run) throw new HistoryConversionConflictError('Conversão não encontrada.')
      if (run.state !== 'applied')
        throw new HistoryConversionConflictError('Esta conversão já foi desfeita.')
      const [later] = await tx
        .select({ id: journeyHistoryConversionRuns.id })
        .from(journeyHistoryConversionRuns)
        .where(
          and(
            eq(journeyHistoryConversionRuns.state, 'applied'),
            gt(journeyHistoryConversionRuns.appliedAt, run.appliedAt),
          ),
        )
        .limit(1)
      if (later)
        throw new HistoryConversionConflictError(
          `Desfaça antes a conversão mais recente (${later.id}).`,
        )
      const rows = await tx
        .select()
        .from(journeyHistoryConversionRows)
        .where(eq(journeyHistoryConversionRows.runId, input.runId))
        .orderBy(desc(journeyHistoryConversionRows.seq))
      const counts: HistoryConversionCounts = {}
      const bump = (name: string, field: string) => {
        counts[name] ??= {}
        counts[name][field] = (counts[name][field] ?? 0) + 1
      }
      for (const row of rows) {
        const spec = HISTORY_CONVERSION_TABLES.find((entry) => entry.table === row.tableName)
        if (!spec) throw new HistoryConversionConflictError(`Tabela desconhecida: ${row.tableName}`)
        if (spec.key.length && (await this.exists(tx, spec, collisionKey(spec, row.keyBefore)))) {
          bump(spec.table, 'kept_canonical')
          continue
        }
        // As colunas convertidas: as fixas e a que segue o tipo da linha (a origem do XP).
        const convertedColumns = [
          ...Object.keys(spec.columns),
          ...(spec.byType ? [spec.byType.column] : []),
        ]
        const restore = Object.fromEntries(
          convertedColumns.map((name) => [name, row.original[name] ?? null]),
        )
        const changed = await tx.execute<{ one: number }>(sql`
          update ${table(spec)} set ${sql.join(
            Object.entries(restore).map(([name, value]) => sql`${column(name)} = ${value}`),
            sql`, `,
          )} where ${whereIdentity(row.keyAfter)} returning 1 as one`)
        bump(spec.table, Array.from(changed).length ? 'reverted' : 'missing')
      }
      await tx
        .update(journeyHistoryConversionRuns)
        .set({ state: 'reverted', revertedAt: input.at, revertCounts: counts })
        .where(eq(journeyHistoryConversionRuns.id, input.runId))
      const curriculum = await this.restoreAdultCurriculum(tx, run.adultCurriculumBefore, input.at)
      return { counts, curriculum }
    })
  }

  /**
   * Trava da fonte curricular (a publicação da Jornada espera) e de escrita nas tabelas
   * convertidas (os gravadores esperam o commit), 5 s de espera.
   */
  private async lockForConversion(tx: Transaction) {
    await tx.execute(sql`select set_config('lock_timeout', '5s', true)`)
    await lockCreatorJourneyCurriculum(tx)
    await tx.execute(
      sql`lock table ${sql.join(
        HISTORY_CONVERSION_TABLES.map((spec) => table(spec)),
        sql`, `,
      )} in share row exclusive mode`,
    )
  }

  private async exists(
    tx: Executor,
    spec: HistoryConversionTable,
    key: Readonly<Record<string, string>>,
  ): Promise<boolean> {
    const [row] = await tx.execute<{ one: number }>(
      sql`select 1 as one from ${table(spec)} where ${whereIdentity(key)} limit 1`,
    )
    return row !== undefined
  }

  private async courses(
    tx: Transaction,
    canonicalCourseIds?: readonly string[],
  ): Promise<(HistoryConversionCourse & { proofHash: string })[]> {
    const rows = await tx
      .select({
        legacyCourseId: courseEquivalences.legacyCourseId,
        canonicalCourseId: courseEquivalences.canonicalCourseId,
        proof: courseEquivalences.proof,
        proofHash: courseEquivalences.proofHash,
      })
      .from(courseEquivalences)
      .where(
        canonicalCourseIds?.length
          ? inArray(courseEquivalences.canonicalCourseId, [...canonicalCourseIds])
          : undefined,
      )
      .orderBy(asc(courseEquivalences.legacyCourseId))
    return rows.map((row) => {
      const proof = row.proof as unknown as CourseEquivalenceProof
      return {
        legacyCourseId: row.legacyCourseId,
        canonicalCourseId: row.canonicalCourseId,
        maps: proof.maps,
        ambiguousLegacyIds: proof.ambiguousLegacyIds,
        proofHash: row.proofHash,
      }
    })
  }

  /** O currículo da política adulta agora (ou nada, sem política). */
  private async adultCurriculum(tx: Transaction): Promise<CreatorJourneyCurriculum | null> {
    const [row] = await tx
      .select({ policy: adultJourneyPolicy.policy })
      .from(adultJourneyPolicy)
      .where(eq(adultJourneyPolicy.id, 'adult'))
    return row ? (AdultJourneyPolicySchema.parse(row.policy).curriculum ?? null) : null
  }

  /** J5c: a Jornada adulta passa a citar a última revisão da fonte única como está. */
  private async switchAdultCurriculum(
    tx: Transaction,
    at: Date,
  ): Promise<{ curriculum: HistoryConversionCurriculum; before: CreatorJourneyCurriculum | null }> {
    const latest = await latestCreatorJourneyCurriculum(tx)
    if (!latest) return { curriculum: 'no_revision', before: null }
    const before = await this.adultCurriculum(tx)
    const synced = await syncAdultJourneyCurriculum(tx, latest.curriculum, at)
    if (synced.state === 'no_policy') return { curriculum: 'no_adult_policy', before: null }
    return { curriculum: synced.state === 'changed' ? 'switched' : 'unchanged', before }
  }

  /** Na reversão da última conversão aplicada, a Jornada adulta volta às cópias. */
  private async restoreAdultCurriculum(
    tx: Transaction,
    before: CreatorJourneyCurriculum | null,
    at: Date,
  ): Promise<HistoryRevertCurriculum> {
    if (await adultJourneyIsCanonical(tx)) return 'kept_canonical'
    const latest = await latestCreatorJourneyCurriculum(tx)
    const translated = latest ? await translateForAdultCopies(tx, latest.curriculum) : undefined
    const target = translated?.ok ? translated.curriculum : before
    if (!target) return 'pending_equivalence'
    const synced: AdultCurriculumSync = await syncAdultJourneyCurriculum(tx, target, at)
    if (synced.state === 'no_policy') return 'no_adult_policy'
    if (synced.state === 'unchanged') return 'unchanged'
    return translated?.ok ? 'translated' : 'restored_before'
  }

  private async run(
    tx: Transaction,
    canonicalCourseIds: readonly string[] | undefined,
    mode: { write: boolean; actor: string; at: Date; allowPending: boolean },
  ): Promise<HistoryConversionSummary> {
    const courses = await this.courses(tx, canonicalCourseIds)
    const counts: HistoryConversionCounts = {}
    const pending: HistoryConversionPending[] = []
    const bump = (name: string, field: string) => {
      counts[name] ??= {}
      counts[name][field] = (counts[name][field] ?? 0) + 1
    }
    const runId = mode.write ? randomUUID() : null
    let seq = 0
    const logged: (typeof journeyHistoryConversionRows.$inferInsert)[] = []
    for (const course of courses) {
      const lessons = (
        await tx.execute<{ id: string }>(
          sql`select id from members.lessons where course_id = ${course.legacyCourseId}`,
        )
      ).map((row) => row.id)
      const moduleIds = (
        await tx.execute<{ id: string }>(
          sql`select id from members.modules where course_id = ${course.legacyCourseId}`,
        )
      ).map((row) => row.id)
      const blocks = (
        await tx.execute<{ id: string }>(
          sql`select b.id from members.lesson_blocks b join members.lessons l on l.id = b.lesson_id
            where l.course_id = ${course.legacyCourseId}`,
        )
      ).map((row) => row.id)
      for (const spec of HISTORY_CONVERSION_TABLES) {
        if (spec.companionOnly) continue
        const reach: SQL[] = []
        const targets = Object.entries(spec.columns)
        if (targets.some(([, target]) => target === 'course'))
          reach.push(
            sql`${column(targets.find(([, t]) => t === 'course')![0])} = ${course.legacyCourseId}`,
          )
        const lessonColumn = targets.find(([, target]) => target === 'lessons')?.[0]
        if (lessonColumn && lessons.length)
          reach.push(
            sql`${column(lessonColumn)} in (${sql.join(
              lessons.map((id) => sql`${id}`),
              sql`, `,
            )})`,
          )
        const blockColumn = targets.find(([, target]) => target === 'blocks')?.[0]
        if (blockColumn && blocks.length)
          reach.push(
            sql`${column(blockColumn)} in (${sql.join(
              blocks.map((id) => sql`${id}`),
              sql`, `,
            )})`,
          )
        if (spec.byType) {
          const ids = [course.legacyCourseId, ...lessons, ...blocks, ...moduleIds]
          reach.push(
            sql`${column(spec.byType.column)} in (${sql.join(
              ids.map((id) => sql`${id}`),
              sql`, `,
            )})`,
          )
        }
        if (!reach.length) continue
        const rows = await tx.execute<{ row: Record<string, unknown> }>(sql`
          select to_jsonb(t) as row from ${table(spec)} t
          where t.${column(ownerColumn(spec))} = ${ownerValue(spec)} and (${sql.join(reach, sql` or `)})`)
        for (const { row } of rows) {
          const plan = planHistoryRow(row, spec, course)
          const subjectId = String(row[spec.subject])
          if (plan.kind === 'unchanged') {
            bump(spec.table, 'unchanged')
            continue
          }
          const before = identity(spec, row)
          if (plan.kind === 'pending') {
            bump(spec.table, `pending_${plan.reason}`)
            pending.push({
              table: spec.table,
              subjectId,
              key: before,
              reason: plan.reason,
              column: plan.column,
            })
            continue
          }
          const after = identity(spec, { ...row, ...plan.changes })
          if (spec.key.length && (await this.exists(tx, spec, collisionKey(spec, after)))) {
            bump(spec.table, 'pending_target_exists')
            pending.push({
              table: spec.table,
              subjectId,
              key: before,
              reason: 'target_exists',
              column: spec.key[0]!,
            })
            continue
          }
          bump(spec.table, 'converted')
          if (!mode.write) continue
          const changed = await tx.execute<{ one: number }>(sql`
            update ${table(spec)} set ${sql.join(
              Object.entries(plan.changes).map(([name, value]) => sql`${column(name)} = ${value}`),
              sql`, `,
            )} where ${whereIdentity(before)} returning 1 as one`)
          if (!Array.from(changed).length)
            throw new HistoryConversionConflictError('Um fato mudou durante a conversão.')
          logged.push({
            runId: runId!,
            seq: seq++,
            tableName: spec.table,
            subjectId,
            keyBefore: before,
            keyAfter: after,
            original: row,
          })
          // A linha que acompanha (a base da aula do Estúdio): vai junto, uma vez só, e entra no
          // registro com o mesmo sujeito. Já canônica (outro adulto a levou antes) fica.
          const companion = spec.companion
            ? HISTORY_CONVERSION_TABLES.find((entry) => entry.table === spec.companion?.table)
            : undefined
          const companionId = spec.companion ? row[spec.companion.via] : undefined
          if (companion && companionId) {
            const [linked] = await tx.execute<{ row: Record<string, unknown> }>(
              sql`select to_jsonb(t) as row from ${table(companion)} t where t.id = ${String(companionId)}`,
            )
            const linkedPlan = linked ? planHistoryRow(linked.row, companion, course) : undefined
            if (linked && linkedPlan?.kind === 'convert') {
              await tx.execute(sql`
                update ${table(companion)} set ${sql.join(
                  Object.entries(linkedPlan.changes).map(
                    ([name, value]) => sql`${column(name)} = ${value}`,
                  ),
                  sql`, `,
                )} where id = ${String(companionId)}`)
              bump(companion.table, 'converted')
              logged.push({
                runId: runId!,
                seq: seq++,
                tableName: companion.table,
                subjectId,
                keyBefore: { id: String(companionId) },
                keyAfter: { id: String(companionId) },
                original: linked.row,
              })
            }
          }
        }
      }
    }
    const equivalences = courses.map((course) => ({
      legacyCourseId: course.legacyCourseId,
      canonicalCourseId: course.canonicalCourseId,
      proofHash: course.proofHash,
    }))
    const blockingPending = pending.filter((row) => BLOCKING_PENDING.has(row.reason)).length
    if (!mode.write || !runId) {
      const latest = await latestCreatorJourneyCurriculum(tx)
      return {
        runId,
        equivalences,
        counts,
        pending,
        blockingPending,
        curriculum: (await adultJourneyIsCanonical(tx))
          ? 'unchanged'
          : latest
            ? 'would_switch'
            : 'no_revision',
      }
    }
    if (blockingPending && !mode.allowPending)
      throw new HistoryConversionConflictError(
        `${blockingPending} fato(s) sem mapa ou ambíguos ficariam na cópia; confira a prévia e aceite as pendências para converter.`,
      )
    const switched = await this.switchAdultCurriculum(tx, mode.at)
    await tx.insert(journeyHistoryConversionRuns).values({
      id: runId,
      state: 'applied',
      equivalences,
      counts,
      pending,
      actor: mode.actor,
      curriculumSwitched: switched.curriculum === 'switched',
      adultCurriculumBefore: switched.curriculum === 'switched' ? switched.before : null,
      appliedAt: mode.at,
    })
    for (let start = 0; start < logged.length; start += 500)
      await tx.insert(journeyHistoryConversionRows).values(logged.slice(start, start + 500))
    return {
      runId,
      equivalences,
      counts,
      pending,
      blockingPending,
      curriculum: switched.curriculum,
    }
  }
}
