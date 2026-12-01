import { z } from 'zod'
import { InstantSchema, Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { sha256Hex } from '../security'
import { AdultRemovalPurposeRequestSchema } from './purpose'

/** Serviço que guarda dados próprios do adulto e devolve um recibo por namespace. */
export const AdultRemovalPeerNamespaceSchema = z.enum(['members', 'hub'])
export type AdultRemovalPeerNamespace = z.infer<typeof AdultRemovalPeerNamespaceSchema>

/**
 * Pedido do worker do Auth a um serviço par. Não carrega ator, SID nem aprovação: o par relê o
 * propósito confirmado no Auth e só então apaga o namespace adulto do alvo.
 */
export const AdultRemovalPeerRequestSchema = z
  .strictObject({
    purpose: z.literal('adult_removal_peer_v2'),
    namespace: AdultRemovalPeerNamespaceSchema,
    operationId: IdentityUuidSchema,
    target: AdultRemovalPurposeRequestSchema.unwrap().shape.target,
    expectedPurposeHash: Sha256Schema,
  })
  .readonly()
export type AdultRemovalPeerRequest = z.infer<typeof AdultRemovalPeerRequestSchema>

const CountsSchema = z
  .record(z.string().regex(/^[a-z][a-z0-9_]{0,62}$/), z.number().int().nonnegative())
  .refine((value) => Object.keys(value).length <= 100, 'Contagens demais.')

export const AdultRemovalPeerRecordSchema = z.strictObject({
  command: AdultRemovalPeerRequestSchema,
  requestHash: Sha256Schema,
  /** Versão da regra do namespace adulto aplicada pelo par. */
  policy: z.string().regex(/^[a-z][a-z0-9-]{2,63}$/),
  completedAt: InstantSchema,
  /** Linhas apagadas por tabela, só do namespace adulto. */
  deleted: CountsSchema,
  /** Linhas ainda do alvo que a regra não apaga sozinha (arquivos, histórico controlado). */
  retained: CountsSchema,
})
export type AdultRemovalPeerRecord = z.infer<typeof AdultRemovalPeerRecordSchema>

export const AdultRemovalPeerReceiptSchema = z.strictObject({
  namespace: AdultRemovalPeerNamespaceSchema,
  operationId: IdentityUuidSchema,
  target: AdultRemovalPurposeRequestSchema.unwrap().shape.target,
  state: z.literal('peer_purged'),
  purposeHash: Sha256Schema,
  policy: z.string(),
  receiptHash: Sha256Schema,
  completedAt: InstantSchema,
  deleted: CountsSchema,
  retained: CountsSchema,
})
export type AdultRemovalPeerReceipt = z.infer<typeof AdultRemovalPeerReceiptSchema>

export function canonicalAdultRemovalPeerRequest(input: unknown) {
  return JSON.stringify({
    purpose: 'adult_removal_peer_request_v2',
    command: AdultRemovalPeerRequestSchema.parse(input),
  })
}
function sorted(counts: Record<string, number>) {
  return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => (a < b ? -1 : 1)))
}
export function canonicalAdultRemovalPeerRecord(input: unknown) {
  const record = AdultRemovalPeerRecordSchema.parse(input)
  return JSON.stringify({
    purpose: 'adult_removal_peer_receipt_v2',
    record: { ...record, deleted: sorted(record.deleted), retained: sorted(record.retained) },
  })
}

/** Pedido do worker do Auth para finalizar a remoção com os recibos dos pares em mãos. */
export const FinalizeAdultRemovalRequestSchema = z
  .strictObject({
    purpose: z.literal('adult_removal_finalize_v2'),
    operationId: IdentityUuidSchema,
    target: AdultRemovalPurposeRequestSchema.unwrap().shape.target,
    expectedPurposeHash: Sha256Schema,
    peers: z.array(AdultRemovalPeerReceiptSchema).length(2),
  })
  .readonly()
export type FinalizeAdultRemovalRequest = z.infer<typeof FinalizeAdultRemovalRequestSchema>

export const AdultRemovalFinalizationRecordSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  target: AdultRemovalPurposeRequestSchema.unwrap().shape.target,
  purposeHash: Sha256Schema,
  detachmentReceiptHash: Sha256Schema,
  peers: z.array(
    z.strictObject({
      namespace: AdultRemovalPeerNamespaceSchema,
      policy: z.string(),
      receiptHash: Sha256Schema,
    }),
  ),
  deleted: CountsSchema,
  finalizedAt: InstantSchema,
})
export type AdultRemovalFinalizationRecord = z.infer<typeof AdultRemovalFinalizationRecordSchema>

export const AdultRemovalFinalizationReceiptSchema = AdultRemovalFinalizationRecordSchema.extend({
  state: z.literal('finalized'),
  recordHash: Sha256Schema,
})
export type AdultRemovalFinalizationReceipt = z.infer<typeof AdultRemovalFinalizationReceiptSchema>

/** Recalcula o hash de um recibo de par a partir dele mesmo (o pedido é reconstruível). */
export function adultRemovalPeerReceiptHash(input: AdultRemovalPeerReceipt) {
  const receipt = AdultRemovalPeerReceiptSchema.parse(input),
    command = AdultRemovalPeerRequestSchema.parse({
      purpose: 'adult_removal_peer_v2',
      namespace: receipt.namespace,
      operationId: receipt.operationId,
      target: receipt.target,
      expectedPurposeHash: receipt.purposeHash,
    })
  return sha256Hex(
    canonicalAdultRemovalPeerRecord({
      command,
      requestHash: sha256Hex(canonicalAdultRemovalPeerRequest(command)),
      policy: receipt.policy,
      completedAt: receipt.completedAt,
      deleted: receipt.deleted,
      retained: receipt.retained,
    }),
  )
}
export function canonicalAdultRemovalFinalization(input: unknown) {
  const record = AdultRemovalFinalizationRecordSchema.parse(input)
  return JSON.stringify({
    purpose: 'adult_removal_finalization_v2',
    record: { ...record, deleted: sorted(record.deleted) },
  })
}
