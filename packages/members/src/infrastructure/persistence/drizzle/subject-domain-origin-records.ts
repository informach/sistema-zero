import { canonicalJson } from '@sistemazero/core/creations'
import { canonicalLearningEventDeliveryLifecycle } from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import {
  canonicalSubjectDomainOrigin,
  canonicalSubjectDomainReviewReceipt,
  canonicalSubjectDomainReviewRecord,
  SubjectDomainOriginSchema,
  SubjectDomainReviewReceiptSchema,
} from '@sistemazero/core/subject-domain-origin'

/** Erro neutro: nunca publica JSON privado, SQL ou causa do driver. */
export class SubjectDomainOriginIntegrityError extends Error {
  constructor() {
    super('Registro de origem do domínio indisponível.')
  }
}
/**
 * Virada, lote V3: o inventário de uma fonte passou de 10 mil linhas (não é corrupção). Subclasse,
 * para todo leitor de antes seguir igual; só a ancoragem distingue os dois casos.
 */
export class SubjectDomainInventoryLimitError extends SubjectDomainOriginIntegrityError {}

/** Apenas integridade, não autoridade. O leitor SQL precisa buscar o recibo/âncora reais no mesmo snapshot. */
export function parseSubjectDomainOriginRecord(raw: unknown) {
  try {
    const record = SubjectDomainOriginSchema.parse(raw)
    if (
      canonicalJson(raw) !== canonicalJson(record) ||
      record.originHash !== sha256Hex(canonicalSubjectDomainOrigin(record))
    )
      throw new SubjectDomainOriginIntegrityError()
    return record
  } catch {
    throw new SubjectDomainOriginIntegrityError()
  }
}

/** Confere o JSON original inteiro ANTES de usar projeções ou referências do recibo. */
export function parseSubjectDomainReviewRecord(raw: unknown) {
  try {
    const receipt = SubjectDomainReviewReceiptSchema.parse(raw),
      record = receipt.record
    if (
      canonicalJson(raw) !== canonicalJson(receipt) ||
      receipt.recordHash !== sha256Hex(canonicalSubjectDomainReviewRecord(record)) ||
      record.targetAuth.snapshotHash !==
        sha256Hex(canonicalLearningEventDeliveryLifecycle(record.targetAuth)) ||
      receipt.requestHash !== sha256Hex(canonicalJson(record.command)) ||
      receipt.beforeSnapshotHash !== sha256Hex(canonicalJson(record.before)) ||
      receipt.afterSnapshotHash !== sha256Hex(canonicalJson(record.after)) ||
      receipt.dispositionHash !== sha256Hex(canonicalJson(record.command.disposition)) ||
      receipt.reviewScopeHash !==
        sha256Hex(
          canonicalJson({
            key: record.command.key,
            inventoryVersion: record.before.inventoryVersion,
            tables: record.before.tables.map((table) => table.table),
          }),
        ) ||
      receipt.receiptHash !== sha256Hex(canonicalSubjectDomainReviewReceipt(receipt))
    )
      throw new SubjectDomainOriginIntegrityError()
    for (const evidence of record.evidence) {
      if (
        evidence.kind === 'auth_target_facts' &&
        evidence.original.snapshotHash !==
          sha256Hex(canonicalLearningEventDeliveryLifecycle(evidence.original))
      )
        throw new SubjectDomainOriginIntegrityError()
      if (evidence.kind === 'recorded_generation_binding')
        parseSubjectDomainOriginRecord(evidence.original)
    }
    return receipt
  } catch {
    throw new SubjectDomainOriginIntegrityError()
  }
}
