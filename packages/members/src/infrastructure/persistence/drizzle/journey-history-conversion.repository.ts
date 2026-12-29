import { randomUUID } from 'node:crypto'
import {
  type AdultJourneyPolicy,
  AdultJourneyPolicySchema,
  type CreatorJourneyCurriculum,
} from '@sistemazero/core/journey'
import { and, asc, desc, eq, gt, gte, inArray, ne, type SQL, sql } from 'drizzle-orm'
import type { CourseEquivalenceProof } from '../../../domain/journey-unification/course-equivalence'
import { curriculumCourseIds } from '../../../domain/journey-unification/curriculum-translation'
import {
  HISTORY_CONVERSION_TABLES,
  type HistoryConversionCourse,
  type HistoryConversionTable,
  ownerColumn,
  ownerValue,
  planHistoryRow,
} from '../../../domain/journey-unification/history-conversion'
import {
  rebaseStudioLessonBaseline,
  type StudioLessonBaseline,
} from '../../../domain/studio/lesson-baseline'
import { syncAdultJourneyCurriculum } from './adult-journey.repository'
import {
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
/** A identidade de um fato: valor nulo só no tipo do sujeito de linha antiga (certificado). */
export type HistoryFactKey = Record<string, string | null>
export interface HistoryConversionPending {
  table: string
  subjectId: string
  key: HistoryFactKey
  reason: string
  column: string
}
/**
 * O que acontece com o currículo da Jornada adulta: passa a citar os cursos canônicos
 * (`switched`), já citava (`unchanged`) ou (na prévia) seria trocado, ou a conversão não pode
 * rodar porque falta a revisão da fonte única ou a política adulta.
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
  /** Fatos sem mapa, ambíguos ou em cópia sem prova: a conversão só roda com eles aceitos. */
  blockingPending: number
  curriculum: HistoryConversionCurriculum
}
/**
 * Na reversão, o currículo adulto: fica canônico enquanto houver outra conversão aplicada (ou se
 * esta não o trocou); senão volta à tradução da última revisão pelas cópias ou ao de antes.
 */
export type HistoryRevertCurriculum =
  | 'kept_canonical'
  | 'translated'
  | 'restored_before'
  | 'unchanged'
  | 'no_adult_policy'
export interface HistoryRevertSummary {
  counts: HistoryConversionCounts
  curriculum: HistoryRevertCurriculum
}

/** Pendências que fazem o adulto perder o fato na Jornada canônica. */
const BLOCKING_PENDING = new Set(['unmapped', 'ambiguous', 'no_equivalence'])

/** O conflito da reversão ou da conversão que mudou desde a prévia. → 409 */
export class HistoryConversionConflictError extends Error {
  readonly code = 'HISTORY_CONVERSION_CONFLICT'
}

const table = (spec: HistoryConversionTable) => sql.raw(`members.${spec.table}`)
const column = (name: string) => sql.raw(name)
const specOf = (name: string) => HISTORY_CONVERSION_TABLES.find((entry) => entry.table === name)

/** A identidade da linha: o id (tabela sem chave natural) ou o sujeito, o tipo e a chave. */
function identity(spec: HistoryConversionTable, row: Readonly<Record<string, unknown>>) {
  const names = spec.key.length
    ? [spec.subject, ownerColumn(spec), ...(spec.keyStable ?? []), ...spec.key]
    : ['id']
  return Object.fromEntries(
    names.map((name) => [
      name,
      row[name] === null || row[name] === undefined ? null : String(row[name]),
    ]),
  ) as HistoryFactKey
}
/** A chave da colisão: a identidade, sem o tipo quando a chave única da tabela não o tem. */
function collisionKey(spec: HistoryConversionTable, key: Readonly<HistoryFactKey>) {
  if (!spec.keyWithoutKind) return key
  const { [ownerColumn(spec)]: _owner, ...rest } = key
  return rest
}
function whereIdentity(key: Readonly<HistoryFactKey>): SQL {
  return sql.join(
    Object.entries(key).map(([name, value]) =>
      value === null ? sql`${column(name)} is null` : sql`${column(name)} = ${value}`,
    ),
    sql` and `,
  )
}
/** As colunas que a conversão muda e a reversão devolve. */
function convertedColumns(spec: HistoryConversionTable): string[] {
  return [
    ...Object.keys(spec.columns),
    ...(spec.byType ? [spec.byType.column] : []),
    ...(spec.companion ? [spec.companion.via] : []),
    ...(spec.nullOwnerIsAdult ? [ownerColumn(spec)] : []),
  ]
}
const inList = (ids: readonly string[]) =>
  sql.join(
    ids.map((id) => sql`${id}`),
    sql`, `,
  )

/**
 * Jornada única (J5): a conversão do histórico dos adultos das cópias `-adulto` para os cursos
 * canônicos, pela prova de equivalência (J1).
 * - `preview` só lê e diz o que mudaria e o que ficaria pendente (pode olhar só alguns cursos).
 * - `apply` converte TODAS as equivalências numa transação só, com a fonte curricular e as
 *   tabelas de fatos travadas (a publicação da Jornada e os gravadores esperam o commit, sem
 *   perder um salvamento nem gravar fato depois da conferência). Converter só parte deixaria a
 *   Jornada adulta citando cópias cujos fatos já foram para o canônico.
 *   1. A Jornada adulta passa a citar a última revisão da fonte única (J5c), com a captura do que
 *      os adultos já conquistaram feita ANTES de mover os fatos (a política velha ainda os vê).
 *   2. Os fatos vão para os ids canônicos. Cada um entra no registro com a linha original.
 *   Fato sem mapa, ambíguo ou em cópia sem prova (citada pela Jornada adulta) recusa tudo, salvo
 *   quando a operação aceita: ele fica na cópia e deixa de contar na Jornada. Sem revisão na
 *   fonte única ou sem política adulta, recusa. Repetir não duplica: o fato já convertido é "sem
 *   mudança".
 * - `revert` desfaz uma execução pelo registro, da mais recente para a mais antiga. Se ela trocou
 *   o currículo e não há outra aplicada, a Jornada adulta volta às cópias primeiro (a captura vê
 *   os fatos ainda canônicos). O fato novo, gravado depois no canônico, fica; o fato antigo que
 *   colidiria com ele fica no canônico e entra nas contagens da reversão.
 * Datas, autoria e ids das linhas não mudam; nada é emitido de novo. A base da aula do Estúdio
 * não muda (é compartilhada): o vínculo do adulto passa a apontar para a base canônica.
 */
export class DrizzleJourneyHistoryConversionRepository {
  constructor(private readonly db: Database) {}

  async preview(canonicalCourseIds?: readonly string[]): Promise<HistoryConversionSummary> {
    return this.db.transaction(
      async (tx) => {
        const policy = await this.adultPolicy(tx)
        const latest = await latestCreatorJourneyCurriculum(tx)
        const canonical = await this.anyApplied(tx)
        return this.run(tx, canonicalCourseIds, {
          write: false,
          actor: '',
          at: new Date(),
          adultPolicy: policy,
          curriculum: canonical
            ? 'unchanged'
            : !latest
              ? 'no_revision'
              : !policy
                ? 'no_adult_policy'
                : 'would_switch',
          adultCurriculumBefore: null,
        })
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }

  async apply(input: {
    actor: string
    at: Date
    /** Converte mesmo com fatos sem mapa, ambíguos ou em cópia sem prova (eles ficam na cópia). */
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
      // A política de antes da troca diz quais cópias a Jornada adulta cita.
      const policy = await this.adultPolicy(tx)
      const latest = await latestCreatorJourneyCurriculum(tx)
      if (!latest)
        throw new HistoryConversionConflictError(
          'A fonte única ainda não tem revisão do currículo: publique a Jornada antes de converter o histórico.',
        )
      if (!policy)
        throw new HistoryConversionConflictError(
          'Este ambiente ainda não tem a política da Jornada adulta: configure-a antes de converter o histórico.',
        )
      // Captura e troca antes de mover os fatos: a política velha ainda enxerga os fatos nas cópias.
      const synced = await syncAdultJourneyCurriculum(tx, latest.curriculum, input.at)
      if (synced.state === 'no_policy')
        throw new HistoryConversionConflictError(
          'A política da Jornada adulta sumiu durante a conversão.',
        )
      return this.run(tx, undefined, {
        write: true,
        actor: input.actor,
        at: input.at,
        allowPending: input.allowPending ?? false,
        adultPolicy: policy,
        curriculum: synced.state === 'changed' ? 'switched' : 'unchanged',
        adultCurriculumBefore: synced.state === 'changed' ? (policy.curriculum ?? null) : null,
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
      // A Jornada adulta volta antes dos fatos (a captura vê os fatos ainda canônicos).
      const curriculum = await this.restoreAdultCurriculum(tx, run, input.at)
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
        const spec = specOf(row.tableName)
        if (!spec) throw new HistoryConversionConflictError(`Tabela desconhecida: ${row.tableName}`)
        if (spec.key.length && (await this.exists(tx, spec, collisionKey(spec, row.keyBefore)))) {
          bump(spec.table, 'kept_canonical')
          continue
        }
        const restore = Object.fromEntries(
          convertedColumns(spec).map((name) => [name, row.original[name] ?? null]),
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
    key: Readonly<HistoryFactKey>,
  ): Promise<boolean> {
    const [row] = await tx.execute<{ one: number }>(
      sql`select 1 as one from ${table(spec)} where ${whereIdentity(key)} limit 1`,
    )
    return row !== undefined
  }

  private async anyApplied(tx: Transaction, except?: string): Promise<boolean> {
    const [row] = await tx
      .select({ id: journeyHistoryConversionRuns.id })
      .from(journeyHistoryConversionRuns)
      .where(
        and(
          eq(journeyHistoryConversionRuns.state, 'applied'),
          except ? ne(journeyHistoryConversionRuns.id, except) : undefined,
        ),
      )
      .limit(1)
    return row !== undefined
  }

  private async courses(
    tx: Transaction,
    canonicalCourseIds?: readonly string[],
  ): Promise<(HistoryConversionCourse & { proofHash: string; unmappedLessonIds: string[] })[]> {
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
        unmappedLessonIds: proof.unmappedLegacyLessonIds ?? [],
      }
    })
  }

  /** A política adulta agora (ou nada, sem política). */
  private async adultPolicy(tx: Transaction): Promise<AdultJourneyPolicy | null> {
    const [row] = await tx
      .select({ policy: adultJourneyPolicy.policy })
      .from(adultJourneyPolicy)
      .where(eq(adultJourneyPolicy.id, 'adult'))
    return row ? AdultJourneyPolicySchema.parse(row.policy) : null
  }

  /**
   * Na reversão: só a execução que trocou o currículo o devolve, e só sem outra conversão
   * aplicada. Volta à tradução da última revisão pelas cópias; sem tradução possível, ao currículo
   * de antes (guardado na execução; nulo tira o currículo da política só com etapas).
   */
  private async restoreAdultCurriculum(
    tx: Transaction,
    run: {
      id: string
      curriculumSwitched: boolean
      adultCurriculumBefore: CreatorJourneyCurriculum | null
    },
    at: Date,
  ): Promise<HistoryRevertCurriculum> {
    if (!run.curriculumSwitched) return 'unchanged'
    if (await this.anyApplied(tx, run.id)) return 'kept_canonical'
    const latest = await latestCreatorJourneyCurriculum(tx)
    const translated = latest ? await translateForAdultCopies(tx, latest.curriculum) : undefined
    const target = translated?.ok ? translated.curriculum : run.adultCurriculumBefore
    const synced = await syncAdultJourneyCurriculum(tx, target, at)
    if (synced.state === 'no_policy') return 'no_adult_policy'
    if (synced.state === 'unchanged') return 'unchanged'
    return translated?.ok ? 'translated' : 'restored_before'
  }

  /**
   * Cópias adultas que a Jornada adulta cita (currículo ou etapas antigas) sem prova de
   * equivalência: depois da troca, o progresso nelas deixa de contar.
   */
  private async copiesWithoutProof(
    tx: Transaction,
    policy: AdultJourneyPolicy | null,
  ): Promise<string[]> {
    if (!policy) return []
    const cited = [
      ...new Set([
        ...(policy.curriculum ? curriculumCourseIds(policy.curriculum) : []),
        ...policy.stages.flatMap((stage) =>
          stage.requirements.map((requirement) => requirement.courseId.toLowerCase()),
        ),
      ]),
    ]
    if (!cited.length) return []
    const rows = await tx.execute<{ id: string }>(sql`
      select c.id from members.courses c
      where c.id::text in (${inList(cited)}) and c.audience = 'adult'
        and not exists (select 1 from members.course_equivalences e where e.legacy_course_id = c.id)
      order by c.id`)
    return rows.map((row) => row.id)
  }

  /**
   * O vínculo do projeto do Estúdio aponta para a base canônica da aula: a base original fica
   * (outros alunos podem usá-la) e a canônica nasce pelo mesmo hash, se ainda não existir.
   */
  private async rebasedBaseline(
    tx: Transaction,
    spec: HistoryConversionTable,
    row: Readonly<Record<string, unknown>>,
    course: HistoryConversionCourse,
  ): Promise<
    | { kind: 'convert'; baseline: StudioLessonBaseline; createdAt: string }
    | { kind: 'unchanged' }
    | { kind: 'pending'; reason: 'unmapped' | 'ambiguous'; column: string }
  > {
    const companion = spec.companion ? specOf(spec.companion.table) : undefined
    const linkedId = spec.companion ? row[spec.companion.via] : undefined
    if (!companion || !spec.companion || !linkedId) return { kind: 'unchanged' }
    const [linked] = await tx.execute<{ row: Record<string, unknown> }>(
      sql`select to_jsonb(t) as row from ${table(companion)} t where t.id = ${String(linkedId)}`,
    )
    if (!linked) return { kind: 'pending', reason: 'unmapped', column: spec.companion.via }
    const plan = planHistoryRow(linked.row, companion, course)
    if (plan.kind === 'unchanged') return { kind: 'unchanged' }
    if (plan.kind === 'pending')
      return {
        kind: 'pending',
        reason: plan.reason === 'ambiguous' ? 'ambiguous' : 'unmapped',
        column: spec.companion.via,
      }
    const current = {
      blockId: String(linked.row.block_id),
      lessonId: String(linked.row.lesson_id),
      courseId: String(linked.row.course_id),
      configuration: linked.row.configuration as StudioLessonBaseline['configuration'],
    }
    return {
      kind: 'convert',
      baseline: rebaseStudioLessonBaseline(current, {
        blockId: plan.changes.block_id ?? current.blockId,
        lessonId: plan.changes.lesson_id ?? current.lessonId,
        courseId: plan.changes.course_id ?? current.courseId,
      }),
      createdAt: String(linked.row.created_at),
    }
  }

  private async run(
    tx: Transaction,
    canonicalCourseIds: readonly string[] | undefined,
    mode: {
      write: boolean
      actor: string
      at: Date
      allowPending?: boolean
      adultPolicy: AdultJourneyPolicy | null
      curriculum: HistoryConversionCurriculum
      adultCurriculumBefore: CreatorJourneyCurriculum | null
    },
  ): Promise<HistoryConversionSummary> {
    const courses = await this.courses(tx, canonicalCourseIds)
    const counts: HistoryConversionCounts = {}
    const pending: HistoryConversionPending[] = []
    const bump = (name: string, field: string) => {
      counts[name] ??= {}
      counts[name][field] = (counts[name][field] ?? 0) + 1
    }
    // Na conversão completa, a cópia citada pela Jornada adulta sem prova fica pendente.
    if (!canonicalCourseIds?.length)
      for (const courseId of await this.copiesWithoutProof(tx, mode.adultPolicy)) {
        bump('adult_journey_policy', 'pending_no_equivalence')
        pending.push({
          table: 'adult_journey_policy',
          subjectId: '',
          key: { course_id: courseId },
          reason: 'no_equivalence',
          column: 'curriculum',
        })
      }
    const runId = mode.write ? randomUUID() : null
    let seq = 0
    const logged: (typeof journeyHistoryConversionRows.$inferInsert)[] = []
    const live = async (query: SQL) =>
      (await tx.execute<{ id: string }>(query)).map((row) => row.id.toLowerCase())
    const unique = (ids: readonly string[]) => [...new Set(ids.map((id) => id.toLowerCase()))]
    for (const course of courses) {
      // O alcance vem do catálogo E da prova: um fato antigo pode citar aula ou bloco da cópia já
      // apagado (as tabelas sem chave estrangeira guardam o id).
      const lessons = unique([
        ...(await live(
          sql`select id from members.lessons where course_id = ${course.legacyCourseId}`,
        )),
        ...Object.keys(course.maps.lessons),
        ...course.ambiguousLegacyIds.lessons,
        ...course.unmappedLessonIds,
      ])
      const moduleIds = unique([
        ...(await live(
          sql`select id from members.modules where course_id = ${course.legacyCourseId}`,
        )),
        ...Object.keys(course.maps.modules),
        ...course.ambiguousLegacyIds.modules,
      ])
      const blocks = unique([
        ...(await live(
          sql`select b.id from members.lesson_blocks b join members.lessons l on l.id = b.lesson_id
            where l.course_id = ${course.legacyCourseId}`,
        )),
        ...Object.keys(course.maps.blocks),
        ...course.ambiguousLegacyIds.blocks,
      ])
      for (const spec of HISTORY_CONVERSION_TABLES) {
        if (spec.companionOnly) continue
        const reach: SQL[] = []
        const targets = Object.entries(spec.columns)
        const courseColumn = targets.find(([, target]) => target === 'course')?.[0]
        if (courseColumn) reach.push(sql`${column(courseColumn)} = ${course.legacyCourseId}`)
        const lessonColumn = targets.find(([, target]) => target === 'lessons')?.[0]
        if (lessonColumn && lessons.length)
          reach.push(sql`${column(lessonColumn)}::text in (${inList(lessons)})`)
        const blockColumn = targets.find(([, target]) => target === 'blocks')?.[0]
        if (blockColumn && blocks.length)
          reach.push(sql`${column(blockColumn)}::text in (${inList(blocks)})`)
        if (spec.byType) {
          const ids = [course.legacyCourseId.toLowerCase(), ...lessons, ...blocks, ...moduleIds]
          reach.push(sql`lower(${column(spec.byType.column)}::text) in (${inList(ids)})`)
        }
        if (!reach.length) continue
        const owner = ownerColumn(spec)
        const ownedByAdult = spec.nullOwnerIsAdult
          ? sql`(t.${column(owner)} = ${ownerValue(spec)} or t.${column(owner)} is null)`
          : sql`t.${column(owner)} = ${ownerValue(spec)}`
        const rows = await tx.execute<{ row: Record<string, unknown> }>(sql`
          select to_jsonb(t) as row from ${table(spec)} t
          where ${ownedByAdult} and (${sql.join(reach, sql` or `)})`)
        for (const { row } of rows) {
          // A conversa com a equipe conserva o contexto: só contada.
          if (spec.reportOnly) {
            bump(spec.table, 'kept_context')
            continue
          }
          let plan = planHistoryRow(row, spec, course)
          const subjectId = String(row[spec.subject])
          const before = identity(spec, row)
          // O vínculo do Estúdio leva a base canônica (planejada a partir da base atual).
          let rebased: { baseline: StudioLessonBaseline; createdAt: string } | undefined
          if (plan.kind === 'convert' && spec.companion) {
            const baseline = await this.rebasedBaseline(tx, spec, row, course)
            if (baseline.kind === 'pending')
              plan = { kind: 'pending', reason: baseline.reason, column: baseline.column }
            else if (baseline.kind === 'convert') {
              rebased = baseline
              plan = {
                kind: 'convert',
                changes: { ...plan.changes, [spec.companion.via]: baseline.baseline.id },
              }
            }
          }
          if (plan.kind === 'unchanged') {
            bump(spec.table, 'unchanged')
            continue
          }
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
          if (rebased)
            await tx.execute(sql`
              insert into members.studio_lesson_baselines
                (id, block_id, lesson_id, course_id, configuration, created_at)
              values (${rebased.baseline.id}, ${rebased.baseline.blockId},
                ${rebased.baseline.lessonId}, ${rebased.baseline.courseId},
                ${JSON.stringify(rebased.baseline.configuration)}::jsonb,
                ${rebased.createdAt}::timestamptz)
              on conflict (id) do nothing`)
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
        }
      }
    }
    const equivalences = courses.map((course) => ({
      legacyCourseId: course.legacyCourseId,
      canonicalCourseId: course.canonicalCourseId,
      proofHash: course.proofHash,
    }))
    const blockingPending = pending.filter((row) => BLOCKING_PENDING.has(row.reason)).length
    const summary = {
      runId,
      equivalences,
      counts,
      pending,
      blockingPending,
      curriculum: mode.curriculum,
    }
    if (!mode.write || !runId) return summary
    if (blockingPending && !mode.allowPending)
      throw new HistoryConversionConflictError(
        `${blockingPending} fato(s) sem mapa, ambíguos ou em cópia sem prova ficariam na cópia; confira a prévia e aceite as pendências para converter.`,
      )
    await tx.insert(journeyHistoryConversionRuns).values({
      id: runId,
      state: 'applied',
      equivalences,
      counts,
      pending,
      actor: mode.actor,
      curriculumSwitched: mode.curriculum === 'switched',
      adultCurriculumBefore: mode.adultCurriculumBefore,
      appliedAt: mode.at,
    })
    for (let start = 0; start < logged.length; start += 500)
      await tx.insert(journeyHistoryConversionRows).values(logged.slice(start, start + 500))
    return summary
  }
}
