import { z } from 'zod'
import { InstantSchema, Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

/**
 * Objetos privados das tentativas da criança (P1-11, F2). O projeto salvo numa tentativa é gravado
 * pelo BFF no bucket privado ANTES de o Members confirmar a revisão. Desde a F2:
 *
 * - o pedido da chave REGISTRA a intenção: uma licença por arquivo, ligada ao dono (tentativa ou
 *   sessão da dupla), a quem escreve, à etapa e ao conteúdo, com um id novo DENTRO da chave (um
 *   endereço retirado nunca volta a ser usado);
 * - o commit só aceita um arquivo com licença emitida e ainda não retirada;
 * - a licença que não virou revisão no prazo vai para a fila de retirada; o trabalhador do cron
 *   sobrescreve o endereço com a lápide (nunca apaga: um PUT atrasado perde para o `If-None-Match`)
 *   e confirma.
 */
export const ATTEMPT_OBJECT_PURPOSE = 'activity_attempt_object_retirement_v1'
/** A licença que não virou revisão neste prazo é retirada (o salvamento leva segundos). */
export const ATTEMPT_OBJECT_ABANDON_MS = 60 * 60 * 1000
const uuid = IdentityUuidSchema

export const AttemptObjectPermitSchema = z
  .strictObject({
    permitId: uuid,
    ownerKind: z.enum(['attempt', 'shared']),
    ownerId: uuid,
    writerProfileId: uuid,
    stepId: uuid,
    sha256: Sha256Schema,
    storageKey: z.string().max(300),
  })
  .superRefine((value, ctx) => {
    if (value.storageKey !== attemptObjectKey(value))
      ctx.addIssue({ code: 'custom', message: 'Chave fora da licença.' })
  })
export type AttemptObjectPermit = z.infer<typeof AttemptObjectPermitSchema>

/** O endereço v2: o dono, a licença, a etapa e o conteúdo. */
export function attemptObjectKey(value: {
  ownerId: string
  permitId: string
  stepId: string
  sha256: string
}) {
  for (const id of [value.ownerId, value.permitId, value.stepId]) uuid.parse(id)
  Sha256Schema.parse(value.sha256)
  return `activity-attempts/v2/${value.ownerId}/${value.permitId}/${value.stepId}/${value.sha256}.json`
}

export const AttemptObjectJobSchema = z
  .strictObject({
    purpose: z.literal(ATTEMPT_OBJECT_PURPOSE),
    reason: z.enum(['abandoned', 'removal']),
    intentHash: Sha256Schema,
    permit: AttemptObjectPermitSchema,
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
export type AttemptObjectJob = z.infer<typeof AttemptObjectJobSchema>

/** O corpo exato que ocupa para sempre o endereço retirado. */
export function attemptObjectTombstone(job: AttemptObjectJob): string {
  return JSON.stringify({
    purpose: ATTEMPT_OBJECT_PURPOSE,
    state: 'retired',
    reason: job.reason,
    intentHash: job.intentHash,
    permitId: job.permit.permitId,
    storageKey: job.permit.storageKey,
  })
}

export const AttemptObjectClaimSchema = z.strictObject({
  purpose: z.literal(ATTEMPT_OBJECT_PURPOSE),
})
export const AttemptObjectConfirmSchema = z.strictObject({
  job: AttemptObjectJobSchema,
  tombstoneSha256: Sha256Schema,
  etag: z
    .string()
    .min(1)
    .max(256)
    .regex(/^[^"\r\n]+$/),
})
export const AttemptObjectFailureSchema = z.strictObject({ job: AttemptObjectJobSchema })
export const AttemptObjectReceiptSchema = z.strictObject({
  purpose: z.literal(ATTEMPT_OBJECT_PURPOSE),
  state: z.literal('confirmed'),
  permitId: uuid,
  intentHash: Sha256Schema,
  tombstoneSha256: Sha256Schema,
  completedAt: InstantSchema,
})
export type AttemptObjectReceipt = z.infer<typeof AttemptObjectReceiptSchema>
