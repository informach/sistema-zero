import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { z } from 'zod'
import { EntitlementAggregate, type EntitlementState } from './entitlement.aggregate'
import { ENTITLEMENT_SOURCE_KINDS, ENTITLEMENT_STATUSES } from './entitlement.status'
import { EntitlementAccessUnavailableError } from './entitlement-access-definition'
import type { EntitlementSnapshot } from './entitlement-snapshot'
import { ACCESS_TYPES } from './fulfillment'

const date = z
    .date()
    .refine((value) => value.getUTCFullYear() >= 100 && value.getUTCFullYear() <= 9999),
  instant = z.iso
    .datetime({ offset: true })
    .max(40)
    .refine((value) => date.safeParse(new Date(value)).success)
    .transform((value) => new Date(value).toISOString()),
  reason = z.string().regex(/^[a-z][a-z0-9-]{0,199}$/)

const resolutionSchema = z.discriminatedUnion('status', [
  z
    .strictObject({
      status: z.literal('active'),
      evaluatedAt: instant,
      authority: z.enum([
        'licensed',
        'manual',
        'licensed-and-manual',
        'independent',
        'staff',
        'school-staff',
        'live',
      ]),
      window: z.strictObject({ startsAt: instant, endsAt: instant.nullable() }),
    })
    .refine(
      (value) =>
        Date.parse(value.window.startsAt) <= Date.parse(value.evaluatedAt) &&
        (value.window.endsAt === null ||
          Date.parse(value.evaluatedAt) < Date.parse(value.window.endsAt)),
    ),
  z.strictObject({ status: z.literal('inactive'), evaluatedAt: instant, reason }),
  z.strictObject({ status: z.literal('review'), evaluatedAt: instant, reason }),
])

const metadataSchema = z.object({
  id: z.string().min(1).max(200),
  version: z.number().int().min(0).max(2147483647),
  userId: z.string().min(1).max(200),
  productId: z.string().min(1).max(200),
  productKind: z.string().min(1).max(200),
  accessType: z.enum(ACCESS_TYPES),
  courseRef: z.string().min(1).max(4096).nullable(),
  offerId: z.string().min(1).max(200).nullable(),
  sourceKind: z.enum(ENTITLEMENT_SOURCE_KINDS),
  sourceId: z.string().min(1).max(4096),
  subscriptionId: z.string().min(1).max(4096).nullable(),
  status: z.enum(ENTITLEMENT_STATUSES),
  grantedAt: date,
  expiresAt: date.nullable(),
  revokedAt: date.nullable(),
  idempotencyKey: z.string().min(1).max(4096),
  createdAt: date,
  updatedAt: date,
})

function freezeResolution(value: z.infer<typeof resolutionSchema>) {
  return value.status === 'active'
    ? Object.freeze({ ...value, window: Object.freeze({ ...value.window }) })
    : Object.freeze({ ...value })
}
export type EntitlementAccessResolution = ReturnType<typeof freezeResolution>

/** Request-scoped data only. The repository must verify authority before supplying a resolution. */
export class EntitlementReadModel {
  readonly #original: EntitlementState
  readonly resolution: EntitlementAccessResolution
  private constructor(original: EntitlementState, resolution: EntitlementAccessResolution) {
    this.#original = structuredClone(original)
    this.resolution = resolution
    Object.freeze(this)
  }

  /** Call only after the existing application has proved staff role or an actual live seat.
   * These factories do not authenticate a role, ownership or enrollment. */
  static staff(userId: string, now: Date) {
    const original = EntitlementAggregate.virtualAllCourses(
      userId,
      new Date(now.getTime()),
    ).toSnapshot()
    return EntitlementReadModel.capture(original, {
      status: 'active',
      authority: 'staff',
      evaluatedAt: now.toISOString(),
      window: { startsAt: original.grantedAt.toISOString(), endsAt: null },
    })
  }

  /** Call only after the application proved the current school staff license (Escola app,
   * adult subject, attested staff link and an `institution_link` source in force). */
  static schoolStaff(userId: string, now: Date) {
    const original = EntitlementAggregate.virtualSchoolStaff(
      userId,
      new Date(now.getTime()),
    ).toSnapshot()
    return EntitlementReadModel.capture(original, {
      status: 'active',
      authority: 'school-staff',
      evaluatedAt: now.toISOString(),
      window: { startsAt: original.grantedAt.toISOString(), endsAt: null },
    })
  }

  static liveSeat(userId: string, courseRef: string, now: Date, endsAt: Date) {
    const original = EntitlementAggregate.virtualLiveSeat(
      userId,
      courseRef,
      new Date(now.getTime()),
      new Date(endsAt.getTime()),
    ).toSnapshot()
    return EntitlementReadModel.capture(original, {
      status: 'active',
      authority: 'live',
      evaluatedAt: now.toISOString(),
      window: { startsAt: original.grantedAt.toISOString(), endsAt: endsAt.toISOString() },
    })
  }

  /** Parsing this DTO never authenticates a request, payment, manual grant, staff role or live seat. */
  static capture(original: EntitlementState, rawResolution: unknown): EntitlementReadModel {
    const metadata = metadataSchema.safeParse(original),
      resolution = resolutionSchema.safeParse(rawResolution)
    if (!metadata.success || !resolution.success) throw new EntitlementAccessUnavailableError()
    const snapshot = original.snapshot
    if (
      !snapshot ||
      snapshot.productId !== metadata.data.productId ||
      new TextEncoder().encode(canonicalJson(snapshot)).byteLength > 128 * 1024 ||
      !z.record(z.string(), z.json()).safeParse(snapshot).success
    )
      throw new EntitlementAccessUnavailableError()
    const state = metadata.data,
      access = resolution.data
    if (access.status === 'active') {
      const virtual =
        state.productId === 'virtual' ||
        state.id === 'virtual-all-courses' ||
        state.id === 'virtual-school-staff' ||
        state.id === 'virtual-live-seat'
      if (
        access.authority === 'staff' ||
        access.authority === 'school-staff' ||
        access.authority === 'live'
      ) {
        const staff = access.authority !== 'live',
          school = access.authority === 'school-staff',
          expectedEnd = state.expiresAt?.toISOString() ?? null
        if (
          !virtual ||
          state.id !==
            (school
              ? 'virtual-school-staff'
              : staff
                ? 'virtual-all-courses'
                : 'virtual-live-seat') ||
          state.productId !== 'virtual' ||
          state.productKind !== 'internal' ||
          state.sourceKind !== 'manual' ||
          state.sourceId !== (school ? 'school-staff' : staff ? 'internal-staff' : 'live-seat') ||
          state.status !== 'active' ||
          state.offerId !== null ||
          state.subscriptionId !== null ||
          state.revokedAt !== null ||
          state.accessType !== (staff ? 'all_courses' : 'course') ||
          (staff
            ? state.courseRef !== null || expectedEnd !== null
            : state.courseRef === null || expectedEnd === null) ||
          snapshot.offerId !== 'virtual' ||
          snapshot.offerSlug !== 'virtual' ||
          snapshot.kind !== 'internal' ||
          snapshot.fulfillment !== null ||
          snapshot.accessType !== state.accessType ||
          snapshot.courseRef !== state.courseRef ||
          access.window.startsAt !== state.grantedAt.toISOString() ||
          access.window.endsAt !== expectedEnd
        )
          throw new EntitlementAccessUnavailableError()
      } else if (virtual) throw new EntitlementAccessUnavailableError()
    }
    return new EntitlementReadModel(
      { ...metadata.data, snapshot },
      freezeResolution(resolution.data),
    )
  }

  get id() {
    return this.#original.id
  }
  get version() {
    return this.#original.version
  }
  get userId() {
    return this.#original.userId
  }
  get accessType() {
    return this.#original.accessType
  }
  get courseRef() {
    return this.#original.courseRef
  }
  /** Persisted writer status, deliberately distinct from resolution.status. */
  get status() {
    return this.#original.status
  }
  get subscriptionId() {
    return this.#original.subscriptionId
  }
  /** Original physical deadline. Access mappers must use resolution.window explicitly. */
  get expiresAt(): Date | null {
    return this.#original.expiresAt === null ? null : new Date(this.#original.expiresAt.getTime())
  }
  get snapshot(): EntitlementSnapshot {
    return structuredClone(this.#original.snapshot)
  }

  isActiveAt(at: Date) {
    if (this.resolution.status !== 'active') return false
    const time = at.getTime(),
      year = at.getUTCFullYear(),
      window = this.resolution.window
    return (
      Number.isFinite(time) &&
      year >= 100 &&
      year <= 9999 &&
      time >= Date.parse(window.startsAt) &&
      (window.endsAt === null || time < Date.parse(window.endsAt))
    )
  }

  /** Original receipt only; no effective date or status is substituted into purchase history. */
  toSnapshot(): EntitlementState {
    return structuredClone(this.#original)
  }
}
