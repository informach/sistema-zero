import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { z } from 'zod'
import { EntitlementAccessUnavailableError } from '../../../domain/entitlement/entitlement-access-definition'
import { EntitlementReadModel } from '../../../domain/entitlement/entitlement-read-model'
import type {
  CourseEntitlementReadDecision,
  EntitlementAccessReadPort,
} from '../../../domain/ports/entitlement-access-read.port'
import type { MembersDatabaseExecutor } from './db'
import { entitlements } from './schema'

export const ENTITLEMENT_ACCESS_READ_LIMIT = 4096
const METADATA_BYTES = 4 * 1024 * 1024,
  READ_MODEL_BYTES = 16 * 1024 * 1024,
  hash = z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .nullable(),
  status = z.enum(['none', 'resolved', 'review'])

const rowSchema = z
  .strictObject({
    entitlement_id: IdentityUuidSchema,
    classification: z.enum([
      'missing',
      'invalid',
      'terminal',
      'unregistered',
      'financial',
      'independent',
    ]),
    licensed_hash: hash,
    licensed_status: status,
    licensed_current: z.boolean(),
    manual_hash: hash,
    manual_status: status,
    manual_current: z.boolean(),
    reason: z
      .string()
      .regex(/^[a-z][a-z0-9-]{0,199}$/)
      .nullable(),
  })
  .superRefine((row, ctx) => {
    const financial = row.classification === 'financial',
      invalid = financial
        ? row.licensed_status === 'none' ||
          (row.licensed_current && row.licensed_hash === null) ||
          (row.licensed_status === 'resolved' && row.licensed_hash === null) ||
          (row.manual_status === 'resolved' && row.manual_hash === null) ||
          (row.manual_status === 'none' && row.manual_hash !== null) ||
          (row.manual_current && row.manual_status !== 'none' && row.manual_hash === null)
        : row.classification === 'independent'
          ? row.licensed_status !== 'none' ||
            row.licensed_hash !== null ||
            !row.licensed_current ||
            row.manual_status === 'none' ||
            (row.manual_current && row.manual_hash === null) ||
            (!row.manual_current && row.manual_hash !== null) ||
            (row.manual_status === 'resolved' &&
              (!row.manual_current || row.manual_hash === null)) ||
            (row.manual_status === 'review' && row.reason === null)
          : row.licensed_current ||
            row.manual_current ||
            row.licensed_hash !== null ||
            row.manual_hash !== null ||
            row.licensed_status !== 'none' ||
            row.manual_status !== 'none' ||
            row.reason === null
    if (invalid) ctx.addIssue({ code: 'custom', message: 'Prova de acesso inconsistente.' })
  })

export type StoredEntitlementAccessProof = Readonly<z.infer<typeof rowSchema>>

const windowSchema = z
  .strictObject({
    classification: z.enum([
      'missing',
      'invalid',
      'terminal',
      'unregistered',
      'financial',
      'independent',
    ]),
    status: z.enum(['active', 'inactive', 'review']),
    authority: z.enum(['licensed', 'manual', 'licensed-and-manual', 'independent']).nullable(),
    starts_at: z.iso.datetime({ offset: true }).max(40).nullable(),
    ends_at: z.iso.datetime({ offset: true }).max(40).nullable(),
    reason: z
      .string()
      .regex(/^[a-z][a-z0-9-]{0,199}$/)
      .nullable(),
  })
  .superRefine((value, ctx) => {
    const active = value.status === 'active'
    if (
      active
        ? !['financial', 'independent'].includes(value.classification) ||
          (value.classification === 'independent') !== (value.authority === 'independent') ||
          value.authority === null ||
          value.starts_at === null ||
          value.reason !== null
        : value.authority !== null ||
          value.starts_at !== null ||
          value.ends_at !== null ||
          value.reason === null ||
          (['missing', 'terminal'].includes(value.classification)
            ? value.status !== 'inactive'
            : !['financial', 'independent'].includes(value.classification) &&
              value.status !== 'review')
    )
      ctx.addIssue({ code: 'custom', message: 'Janela de acesso inconsistente.' })
  })

const courseWindowSchema = z
  .strictObject({
    status: z.enum(['active', 'inactive', 'review']),
    primary_entitlement_id: IdentityUuidSchema.nullable(),
    starts_at: z.iso.datetime({ offset: true }).max(40).nullable(),
    ends_at: z.iso.datetime({ offset: true }).max(40).nullable(),
    reason: z
      .string()
      .regex(/^[a-z][a-z0-9-]{0,199}$/)
      .nullable(),
  })
  .superRefine((value, ctx) => {
    if (
      value.status === 'active'
        ? value.primary_entitlement_id === null || value.starts_at === null || value.reason !== null
        : value.primary_entitlement_id !== null ||
          value.starts_at !== null ||
          value.ends_at !== null ||
          value.reason === null
    )
      ctx.addIssue({ code: 'custom', message: 'Decisão do curso inconsistente.' })
  })

function captureModel(original: typeof entitlements.$inferSelect, rawDecision: unknown, at: Date) {
  const decision = windowSchema.safeParse(rawDecision)
  if (!decision.success || decision.data.classification === 'missing')
    throw new EntitlementAccessUnavailableError()
  const value = decision.data,
    resolution =
      value.status === 'active'
        ? {
            status: value.status,
            evaluatedAt: at.toISOString(),
            authority: value.authority,
            window: { startsAt: value.starts_at, endsAt: value.ends_at },
          }
        : { status: value.status, evaluatedAt: at.toISOString(), reason: value.reason }
  return EntitlementReadModel.capture(original, resolution)
}

function captureRequest(rawIds: readonly string[], now: Date) {
  if (rawIds.length > ENTITLEMENT_ACCESS_READ_LIMIT) throw new EntitlementAccessUnavailableError()
  const ids = rawIds
      .map((value) => {
        const id = IdentityUuidSchema.safeParse(value)
        if (!id.success) throw new EntitlementAccessUnavailableError()
        return id.data.toLowerCase()
      })
      .sort(),
    requested = new Set(ids),
    at = new Date(now.getTime())
  if (
    requested.size !== ids.length ||
    !Number.isFinite(at.getTime()) ||
    at.getUTCFullYear() < 100 ||
    at.getUTCFullYear() > 9999
  )
    throw new EntitlementAccessUnavailableError()
  return { ids, requested, at }
}

/** Current proofs and immutable read models. Unregistered never means authorized legacy. */
export class DrizzleEntitlementAccessReader implements EntitlementAccessReadPort {
  private readonly accountId: string
  constructor(
    private readonly db: MembersDatabaseExecutor,
    accountId: string,
  ) {
    const account = IdentityUuidSchema.safeParse(accountId)
    if (!account.success) throw new EntitlementAccessUnavailableError()
    this.accountId = account.data.toLowerCase()
  }

  /** One MVCC statement, no RPC, row mutation or financial lease renewal. Do not cache as authority. */
  async readMetadata(
    rawIds: readonly string[],
    now: Date,
  ): Promise<ReadonlyMap<string, StoredEntitlementAccessProof>> {
    const { ids, requested, at } = captureRequest(rawIds, now)
    if (!ids.length) return new Map()
    const values = ids.map((id) => sql`(${id}::uuid)`),
      rows = await this.db.execute(sql`with requested(id) as (values ${sql.join(values, sql`,`)})
        select requested.id::text as entitlement_id, p.* from requested
        cross join lateral members.inspect_entitlement_access_authority(${this.accountId}::uuid,requested.id,${at.toISOString()}::timestamptz) p`),
      result = new Map<string, StoredEntitlementAccessProof>()
    let bytes = 0
    if (rows.length !== ids.length) throw new EntitlementAccessUnavailableError()
    for (const row of rows) {
      const parsed = rowSchema.safeParse(row)
      if (
        !parsed.success ||
        !requested.has(parsed.data.entitlement_id) ||
        result.has(parsed.data.entitlement_id)
      )
        throw new EntitlementAccessUnavailableError()
      bytes += new TextEncoder().encode(canonicalJson(parsed.data)).byteLength
      if (bytes > METADATA_BYTES) throw new EntitlementAccessUnavailableError()
      result.set(parsed.data.entitlement_id, Object.freeze(parsed.data))
    }
    return result
  }

  /** Original receipt and current decision share one MVCC statement. A missing/foreign id is null;
   * an owned receipt with unavailable proof remains an explicit review model, never absence.
   * This projected path intentionally does not qualify unregistered historical authority. */
  async readMany(
    rawIds: readonly string[],
    now: Date,
  ): Promise<ReadonlyMap<string, EntitlementReadModel | null>> {
    const { ids, requested, at } = captureRequest(rawIds, now),
      result = new Map<string, EntitlementReadModel | null>(ids.map((id) => [id, null]))
    if (!ids.length) return result
    // Bound original receipts on the server before transferring JSON bodies. This subquery and
    // the outer decisions use the same statement snapshot; a separate preflight could race a writer.
    const receipt = alias(entitlements, 'access_receipt'),
      budget = this.db
        .select({
          totalBytes: sql<number>`coalesce(sum(octet_length(to_jsonb(${receipt})::text)),0)`
            .mapWith(Number)
            .as('total_bytes'),
          maxRowBytes: sql<number>`coalesce(max(octet_length(to_jsonb(${receipt})::text)),0)`
            .mapWith(Number)
            .as('max_row_bytes'),
          count: sql<number>`count(*)`.mapWith(Number).as('receipt_count'),
        })
        .from(receipt)
        .where(and(eq(receipt.userId, this.accountId), inArray(receipt.id, ids)))
        .as('receipt_budget')
    const rows = await this.db
      .select({
        original: entitlements,
        decision: sql<unknown>`to_jsonb(decision)`,
        totalBytes: budget.totalBytes,
        maxRowBytes: budget.maxRowBytes,
        count: budget.count,
      })
      .from(budget)
      .leftJoin(
        entitlements,
        and(
          eq(entitlements.userId, this.accountId),
          inArray(entitlements.id, ids),
          sql`${budget.totalBytes}<=${READ_MODEL_BYTES} and ${budget.maxRowBytes}<=${256 * 1024}`,
        ),
      )
      .leftJoin(
        sql`lateral members.projected_entitlement_access_window(${this.accountId}::uuid,${entitlements.id},${at.toISOString()}::timestamptz) decision`,
        sql`true`,
      )
    const bounds = rows[0]
    if (
      !bounds ||
      !Number.isSafeInteger(bounds.totalBytes) ||
      bounds.totalBytes < 0 ||
      bounds.totalBytes > READ_MODEL_BYTES ||
      !Number.isSafeInteger(bounds.maxRowBytes) ||
      bounds.maxRowBytes < 0 ||
      bounds.maxRowBytes > 256 * 1024 ||
      !Number.isSafeInteger(bounds.count) ||
      bounds.count < 0 ||
      bounds.count > ids.length ||
      rows.length !== Math.max(1, bounds.count)
    )
      throw new EntitlementAccessUnavailableError()
    let bytes = 0
    for (const row of rows) {
      if (row.original === null) {
        if (bounds.count !== 0) throw new EntitlementAccessUnavailableError()
        continue
      }
      const id = row.original.id
      if (!requested.has(id) || result.get(id) !== null || row.original.userId !== this.accountId)
        throw new EntitlementAccessUnavailableError()
      bytes += new TextEncoder().encode(JSON.stringify(row)).byteLength
      if (bytes > READ_MODEL_BYTES) throw new EntitlementAccessUnavailableError()
      result.set(id, captureModel(row.original, row.decision, at))
    }
    return result
  }

  /** Single and batch decisions use the same proof capture and SQL boundary. */
  async resolveCourse(
    courseRef: string,
    now: Date,
    options?: { masterType?: 'all_courses' | 'all_kids_courses' | null },
  ): Promise<CourseEntitlementReadDecision> {
    const decision = (await this.resolveCourses([courseRef], now, options)).get(courseRef)
    if (!decision) throw new EntitlementAccessUnavailableError()
    return decision
  }

  async resolveCourses(
    courseRefs: readonly string[],
    now: Date,
    options?: { masterType?: 'all_courses' | 'all_kids_courses' | null },
  ): Promise<ReadonlyMap<string, CourseEntitlementReadDecision>> {
    const { at } = captureRequest([], now)
    const parsed = z
      .strictObject({
        courseRefs: z
          .array(
            z
              .string()
              .min(1)
              .max(4096)
              .refine((value) => !value.includes('\0')),
          )
          .max(ENTITLEMENT_ACCESS_READ_LIMIT),
        masterType: z.enum(['all_courses', 'all_kids_courses']).nullable(),
      })
      .safeParse({ courseRefs, masterType: options?.masterType ?? null })
    if (!parsed.success) throw new EntitlementAccessUnavailableError()
    const refs = [...new Set(parsed.data.courseRefs)]
    const result = new Map<string, CourseEntitlementReadDecision>()
    if (!refs.length) return result
    const payload = JSON.stringify(refs),
      requested = new Set(refs),
      masterType = parsed.data.masterType
    if (new TextEncoder().encode(payload).byteLength > METADATA_BYTES)
      throw new EntitlementAccessUnavailableError()

    const decisions = this.db.$with('course_access_decisions').as(
      this.db
        .select({
          courseRef: sql<string>`requested.course_ref`.as('course_ref'),
          primaryId: sql<string | null>`course_decision.primary_entitlement_id`.as('primary_id'),
          decision: sql<unknown>`to_jsonb(course_decision)`.as('decision'),
        })
        .from(sql`jsonb_array_elements_text(${payload}::jsonb) requested(course_ref)`)
        .leftJoin(
          sql`lateral members.resolve_projected_course_access(${this.accountId}::uuid,requested.course_ref,${masterType}::text,${at.toISOString()}::timestamptz) course_decision`,
          sql`true`,
        ),
    )
    const receipt = alias(entitlements, 'course_receipt')
    // Bound receipt bytes before joining full originals into the response. Multiple cards may
    // use the same master receipt; that repeated transport is included in the budget.
    const budget = this.db.$with('course_access_budget').as(
      this.db
        .select({
          totalBytes:
            sql<number>`coalesce(sum(case when ${receipt.id} is null then 0 else octet_length(to_jsonb(${receipt})::text) end),0)`
              .mapWith(Number)
              .as('total_bytes'),
          maxRowBytes:
            sql<number>`coalesce(max(case when ${receipt.id} is null then 0 else octet_length(to_jsonb(${receipt})::text) end),0)`
              .mapWith(Number)
              .as('max_row_bytes'),
        })
        .from(decisions)
        .leftJoin(
          receipt,
          and(eq(receipt.id, decisions.primaryId), eq(receipt.userId, this.accountId)),
        ),
    )
    const rows = await this.db
      .with(decisions, budget)
      .select({
        courseRef: sql<string>`course_access_decisions.course_ref`,
        original: entitlements,
        decision: decisions.decision,
        ownDecision: sql<unknown>`to_jsonb(own_decision)`,
        totalBytes: budget.totalBytes,
        maxRowBytes: budget.maxRowBytes,
      })
      .from(decisions)
      .innerJoin(budget, sql`true`)
      .leftJoin(
        entitlements,
        and(
          eq(entitlements.id, decisions.primaryId),
          eq(entitlements.userId, this.accountId),
          sql`${budget.totalBytes}<=${READ_MODEL_BYTES} and ${budget.maxRowBytes}<=${256 * 1024}`,
        ),
      )
      .leftJoin(
        sql`lateral members.projected_entitlement_access_window(${this.accountId}::uuid,${entitlements.id},${at.toISOString()}::timestamptz) own_decision`,
        sql`true`,
      )
    if (rows.length !== refs.length) throw new EntitlementAccessUnavailableError()
    let bytes = 0
    for (const row of rows) {
      if (
        !requested.has(row.courseRef) ||
        result.has(row.courseRef) ||
        !Number.isSafeInteger(row.totalBytes) ||
        row.totalBytes < 0 ||
        row.totalBytes > READ_MODEL_BYTES ||
        !Number.isSafeInteger(row.maxRowBytes) ||
        row.maxRowBytes < 0 ||
        row.maxRowBytes > 256 * 1024
      )
        throw new EntitlementAccessUnavailableError()
      bytes += new TextEncoder().encode(JSON.stringify(row)).byteLength
      if (bytes > READ_MODEL_BYTES) throw new EntitlementAccessUnavailableError()
      result.set(row.courseRef, this.captureCourse(row, row.courseRef, masterType, at))
    }
    return result
  }

  private captureCourse(
    row: {
      original: typeof entitlements.$inferSelect | null
      decision: unknown
      ownDecision: unknown
    },
    courseRef: string,
    masterType: 'all_courses' | 'all_kids_courses' | null,
    at: Date,
  ): CourseEntitlementReadDecision {
    const decision = courseWindowSchema.safeParse(row.decision)
    if (!decision.success) throw new EntitlementAccessUnavailableError()
    const value = decision.data
    if (value.status !== 'active') {
      if (row.original !== null || value.reason === null)
        throw new EntitlementAccessUnavailableError()
      return Object.freeze({ status: value.status, reason: value.reason })
    }
    if (
      value.starts_at === null ||
      !row.original ||
      row.original.id !== value.primary_entitlement_id ||
      row.original.userId !== this.accountId ||
      !(
        (row.original.accessType === 'course' && row.original.courseRef === courseRef) ||
        (masterType !== null && row.original.accessType === masterType)
      )
    )
      throw new EntitlementAccessUnavailableError()
    const entitlement = captureModel(row.original, row.ownDecision, at),
      own = entitlement.resolution,
      start = new Date(value.starts_at).getTime(),
      end = value.ends_at === null ? null : new Date(value.ends_at).getTime()
    if (
      own.status !== 'active' ||
      !Number.isFinite(start) ||
      new Date(start).getUTCFullYear() < 100 ||
      start > Date.parse(own.window.startsAt) ||
      (end !== null &&
        (!Number.isFinite(end) ||
          new Date(end).getUTCFullYear() > 9999 ||
          end <= at.getTime() ||
          own.window.endsAt === null ||
          end < Date.parse(own.window.endsAt)))
    )
      throw new EntitlementAccessUnavailableError()
    return Object.freeze({
      status: 'active',
      entitlement,
      window: Object.freeze({
        startsAt: new Date(start).toISOString(),
        endsAt: end === null ? null : new Date(end).toISOString(),
      }),
    })
  }
}
