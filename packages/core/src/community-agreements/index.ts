import { z } from 'zod'

/** Proposta Família, PDF p.40. Documento versionado próprio do fórum adulto, não Termos ou licença. */
export const COMMUNITY_AGREEMENT = Object.freeze({
  version: 'familia-community-2026-12-04-v1',
  documentHash: '4a5559468583c3f567ff36af8edef44a281c07f2aee6a0d74965b63a5bd08b82',
  text: 'Só adultos identificados internamente e apresentados por apelido, em texto e links internos, sem mensagens privadas nem anexos livres na abertura.\nSem venda, promessa de cura, fotos de crianças ou dados de terceiros.\nTroca de experiência não vira prescrição profissional.\nNinguém precisa declarar diagnóstico para participar.\nDenúncia em todo post pelo canal protegido de segurança.',
})
export const CommunityAgreementCommandSchema = z.strictObject({
  operationId: z.uuid(),
  version: z.string().min(1).max(120),
  documentHash: z.string().regex(/^[0-9a-f]{64}$/),
})
export type CommunityAgreementCommand = z.infer<typeof CommunityAgreementCommandSchema>
export const CommunityAgreementReceiptSchema = CommunityAgreementCommandSchema.extend({
  acceptedAt: z.iso.datetime(),
})
export type CommunityAgreementReceipt = z.infer<typeof CommunityAgreementReceiptSchema>
export const CommunityAgreementStateSchema = z
  .strictObject({
    document: z.strictObject({
      version: z.literal(COMMUNITY_AGREEMENT.version),
      documentHash: z.literal(COMMUNITY_AGREEMENT.documentHash),
      text: z.literal(COMMUNITY_AGREEMENT.text),
    }),
    receipt: CommunityAgreementReceiptSchema.nullable(),
  })
  .superRefine((state, ctx) => {
    if (
      state.receipt &&
      (state.receipt.version !== state.document.version ||
        state.receipt.documentHash !== state.document.documentHash)
    )
      ctx.addIssue({ code: 'custom', message: 'Recibo de outra versão das regras.' })
  })
export type CommunityAgreementState = z.infer<typeof CommunityAgreementStateSchema>
