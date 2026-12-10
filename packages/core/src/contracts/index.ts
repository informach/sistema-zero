import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'

/** Valores compartilhados na borda; dinheiro não aceita coerção nem fração de centavo. */
export const InstantSchema = z.iso.datetime()
/** Referências editoriais existentes incluem chaves textuais, não apenas UUIDs. */
export const ContentRefSchema = z.string().min(1).max(200).regex(/^\S+$/u)
export const VersionSchema = z.number().int().min(1).max(2_147_483_647)
/** Prazo original de um fato/autorização interna; transporte e SQL não renovam estes2s. */
export const AuthorityWindowSchema = z
  .strictObject({ checkedAt: InstantSchema, validUntil: InstantSchema })
  .superRefine((window, ctx) => {
    const start = Date.parse(window.checkedAt),
      end = Date.parse(window.validUntil)
    if (end <= start || end > start + 2000)
      ctx.addIssue({ code: 'custom', message: 'Janela de execução inconsistente.' })
  })
  .readonly()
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
