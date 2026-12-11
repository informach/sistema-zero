import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'

/** Valores compartilhados na borda; dinheiro não aceita coerção nem fração de centavo. */
export const InstantSchema = z.iso.datetime()
/** Referências editoriais existentes incluem chaves textuais, não apenas UUIDs. */
export const ContentRefSchema = z.string().min(1).max(200).regex(/^\S+$/u)
export const VersionSchema = z.number().int().min(1).max(2_147_483_647)
const AUTHORITY_WINDOW_MS = 2000
/** Prazo original de um fato/autorização interna; transporte e SQL não renovam estes2s. */
export const AuthorityWindowSchema = z
  .strictObject({ checkedAt: InstantSchema, validUntil: InstantSchema })
  .superRefine((window, ctx) => {
    const start = Date.parse(window.checkedAt),
      end = Date.parse(window.validUntil)
    if (end <= start || end > start + AUTHORITY_WINDOW_MS)
      ctx.addIssue({ code: 'custom', message: 'Janela de execução inconsistente.' })
  })
  .readonly()
export type AuthorityWindow = z.infer<typeof AuthorityWindowSchema>

/** Relógio de uma operação, sem renovar o prazo entre transporte, SQL e commit. */
export function createAuthorityWindow(options: {
  clock: () => Date
  unavailable: () => Error
  parent?: AuthorityWindow
  monotonic?: () => number
}) {
  const monotonic = options.monotonic ?? (() => performance.now())
  const opened = options.clock().getTime(),
    openedMonotonic = monotonic()
  let closed = false,
    last = opened,
    lastMonotonic = openedMonotonic,
    deadline = opened + AUTHORITY_WINDOW_MS
  const fail = (): never => {
    closed = true
    throw options.unavailable()
  }
  if (![opened, openedMonotonic].every(Number.isFinite)) fail()
  const parent = options.parent ? AuthorityWindowSchema.safeParse(options.parent) : null
  if (parent && (!parent.success || Date.parse(parent.data.checkedAt) > opened)) fail()
  const original = parent?.success ? parent.data : null
  if (original) deadline = Math.min(deadline, Date.parse(original.validUntil))
  const checkedAt = original?.checkedAt ?? new Date(opened).toISOString()
  const end = new Date(deadline)
  if (
    deadline <= opened ||
    !Number.isFinite(end.getTime()) ||
    !AuthorityWindowSchema.safeParse({ checkedAt, validUntil: end.toISOString() }).success
  )
    fail()
  const current = () => {
    if (closed) return fail()
    const at = options.clock().getTime(),
      elapsed = monotonic()
    if (
      ![at, elapsed].every(Number.isFinite) ||
      at < last ||
      at < opened ||
      at >= deadline ||
      elapsed < lastMonotonic ||
      elapsed - openedMonotonic >= deadline - opened
    )
      return fail()
    last = at
    lastMonotonic = elapsed
    return new Date(at)
  }
  return Object.freeze({
    openedAt: new Date(opened).toISOString(),
    checkedAt,
    get validUntil() {
      return new Date(deadline).toISOString()
    },
    current,
    remainingMs() {
      current()
      return Math.max(
        1,
        Math.floor(
          Math.min(deadline - last, deadline - opened - (lastMonotonic - openedMonotonic)),
        ),
      )
    },
    narrow(until: Date | string | null) {
      if (closed) fail()
      if (until !== null) {
        const at = typeof until === 'string' ? Date.parse(until) : until.getTime()
        if (!Number.isFinite(at) || at <= Date.parse(checkedAt)) fail()
        deadline = Math.min(deadline, at)
      }
      current()
    },
    /** A factual lease also caps elapsed time from before the RPC, even with host clock skew. */
    narrowFrame(frame: AuthorityWindow) {
      const at = current().getTime()
      const parsed = AuthorityWindowSchema.safeParse(frame)
      if (!parsed.success || Date.parse(parsed.data.checkedAt) > at) return fail()
      const start = Date.parse(parsed.data.checkedAt),
        end = Date.parse(parsed.data.validUntil)
      deadline = Math.min(deadline, end, opened + (end - start))
      current()
    },
    /** Metadados não são prova de vigência: o consumidor deve chamar current/remainingMs. */
    snapshot(): AuthorityWindow {
      return Object.freeze({ checkedAt, validUntil: new Date(deadline).toISOString() })
    },
  })
}
export type AuthorityWindowClock = ReturnType<typeof createAuthorityWindow>
export const CentsSchema = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER)
export const Sha256Schema = z.string().regex(/^[0-9a-f]{64}$/)
export const PolicyVersionSchema = z.string().trim().min(1).max(100)

export const OperationViewSchema = z.strictObject({
  id: IdentityUuidSchema,
  state: z.enum(['pending', 'running', 'succeeded', 'failed', 'needs_review']),
  resultRef: IdentityUuidSchema.nullable(),
  retryable: z.boolean(),
  requestId: IdentityUuidSchema,
})
export type OperationView = Readonly<z.infer<typeof OperationViewSchema>>

export const ApiErrorSchema = z.strictObject({
  code: z.string().min(1).max(100),
  message: z.string().min(1).max(600),
  requestId: IdentityUuidSchema,
  retryable: z.boolean(),
  details: z
    .strictObject({
      field: z.string().min(1).max(200).optional(),
      currentVersion: VersionSchema.optional(),
      operationId: IdentityUuidSchema.optional(),
    })
    .optional(),
})
export type ApiError = Readonly<z.infer<typeof ApiErrorSchema>>
