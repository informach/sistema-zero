import { z } from 'zod'
import { InstantSchema, Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

export const DEMO_PRIVATE_PURPOSE = 'activity_demo_private_retirement_v1'
const uuid = IdentityUuidSchema
export const DemoPrivatePermitSchema = z
  .strictObject({
    permitId: uuid,
    accountId: uuid,
    demoId: uuid,
    stepId: uuid,
    sha256: Sha256Schema,
    storageKey: z.string().max(300),
  })
  .superRefine((value, ctx) => {
    if (value.storageKey !== demoPrivateObjectKey(value))
      ctx.addIssue({ code: 'custom', message: 'Chave fora da permissão.' })
  })
export type DemoPrivatePermit = z.infer<typeof DemoPrivatePermitSchema>

/** A permit is a fresh server-generated incarnation. Retired addresses are never reused. */
export function demoPrivateObjectKey(value: {
  accountId: string
  demoId: string
  stepId: string
  permitId: string
  sha256: string
}) {
  for (const id of [value.accountId, value.demoId, value.stepId, value.permitId]) uuid.parse(id)
  Sha256Schema.parse(value.sha256)
  return `activity-demos/v2/${value.accountId}/${value.demoId}/${value.permitId}/${value.stepId}/${value.sha256}.json`
}

export const DemoPrivateJobSchema = z
  .strictObject({
    purpose: z.literal(DEMO_PRIVATE_PURPOSE),
    operationId: uuid,
    intentHash: Sha256Schema,
    manifestHash: Sha256Schema,
    permit: DemoPrivatePermitSchema,
    lease: z.strictObject({
      attempt: z.number().int().min(1),
      token: uuid,
      claimedAt: InstantSchema,
      expiresAt: InstantSchema,
    }),
  })
  .superRefine((value, ctx) => {
    const start = Date.parse(value.lease.claimedAt),
      end = Date.parse(value.lease.expiresAt)
    if (end <= start || end > start + 600_000)
      ctx.addIssue({ code: 'custom', message: 'Lease inválido.' })
  })
export type DemoPrivateJob = z.infer<typeof DemoPrivateJobSchema>

/** This exact non-project body permanently occupies the original conditional PUT address. */
export function demoPrivateTombstone(job: DemoPrivateJob): string {
  return JSON.stringify({
    purpose: DEMO_PRIVATE_PURPOSE,
    state: 'retired',
    operationId: job.operationId,
    intentHash: job.intentHash,
    manifestHash: job.manifestHash,
    permitId: job.permit.permitId,
    storageKey: job.permit.storageKey,
  })
}
export const DemoPrivateConfirmSchema = z.strictObject({
  job: DemoPrivateJobSchema,
  tombstoneSha256: Sha256Schema,
  etag: z
    .string()
    .min(1)
    .max(256)
    .regex(/^[^"\r\n]+$/),
})
export const DemoPrivateFailureSchema = z.strictObject({ job: DemoPrivateJobSchema })
export const DemoPrivateReceiptSchema = z.strictObject({
  purpose: z.literal(DEMO_PRIVATE_PURPOSE),
  state: z.literal('confirmed'),
  operationId: uuid,
  permitId: uuid,
  intentHash: Sha256Schema,
  manifestHash: Sha256Schema,
  tombstoneSha256: Sha256Schema,
  completedAt: InstantSchema,
})
export const DemoPrivateClaimSchema = z.strictObject({ purpose: z.literal(DEMO_PRIVATE_PURPOSE) })

export const DemoPrivateCleanupReceiptSchema = z.strictObject({
  purpose: z.literal(DEMO_PRIVATE_PURPOSE),
  state: z.literal('confirmed'),
  operationId: uuid,
  accountId: uuid,
  manifestHash: Sha256Schema,
  objectCount: z.number().int().nonnegative(),
  proofHash: Sha256Schema,
  completedAt: InstantSchema,
  receiptHash: Sha256Schema,
})
export type DemoPrivateCleanupReceipt = z.infer<typeof DemoPrivateCleanupReceiptSchema>
export function canonicalDemoPrivateCleanup(input: DemoPrivateCleanupReceipt) {
  const { receiptHash: _hash, ...record } = DemoPrivateCleanupReceiptSchema.parse(input)
  return JSON.stringify(record)
}
