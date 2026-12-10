import { z } from 'zod'
import { InstantSchema, Sha256Schema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { sha256Hex } from '../security'

/**
 * Exclusão definitiva do perfil da criança (proposta Família, decisão de 06/12/2026; plano em
 * `docs/propostas/sistema-zero-familia-2026-12-03/exclusao-da-crianca-plano.md`).
 *
 * - Só o responsável PRINCIPAL pede, com login recente, no Família.
 * - O perfil é bloqueado na confirmação; os dados só são apagados depois de 7 dias, e até lá a
 *   família cancela.
 * - Some tudo da criança (progresso, criações, publicações, Arquipélago, relatos). Fica só o
 *   registro mínimo da exclusão: ids, datas e recibos dos serviços, sem conteúdo.
 *
 * Mesmo molde da remoção do adulto V2: o Auth guarda a operação e o propósito; o trabalhador do Auth
 * chama os serviços pares depois do prazo; cada par relê o propósito no Auth (janela de 2 s) antes
 * de apagar e devolve um recibo com hash; o Auth finaliza com os recibos de todos os pares ligados.
 */

export const LEARNER_REMOVAL_GRACE_DAYS = 7
export const LEARNER_REMOVAL_GRACE_MS = LEARNER_REMOVAL_GRACE_DAYS * 86_400_000

export const LearnerRemovalTargetSchema = z
  .strictObject({ kind: z.literal('learner_profile'), profileId: IdentityUuidSchema })
  .readonly()
export type LearnerRemovalTarget = z.infer<typeof LearnerRemovalTargetSchema>

/** O pedido da família (corpo do BFF). O servidor confere quem pede, a guarda e o login recente. */
export const RequestLearnerRemovalSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  /** A pessoa marcou que entendeu: some tudo da criança, sem volta depois do prazo. */
  acknowledged: z.literal(true),
})
export type RequestLearnerRemoval = z.infer<typeof RequestLearnerRemovalSchema>

export const LEARNER_REMOVAL_STATES = [
  /** Pedida: o perfil está bloqueado e os dados esperam o prazo (a família ainda pode cancelar). */
  'scheduled',
  /** A família desistiu dentro do prazo: o perfil volta a funcionar. */
  'cancelled',
  /** O prazo passou: os serviços estão apagando. */
  'erasing',
  /** Algum serviço precisa de conferência da equipe antes de terminar. */
  'review',
  /** Tudo apagado; fica só o registro mínimo. */
  'finalized',
] as const
export type LearnerRemovalState = (typeof LEARNER_REMOVAL_STATES)[number]

/** O que o Família mostra. Sem dados da criança além do id. */
export const LearnerRemovalViewSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  target: LearnerRemovalTargetSchema,
  state: z.enum(LEARNER_REMOVAL_STATES),
  requestedAt: InstantSchema,
  /** A partir de quando os dados são apagados (pedido + 7 dias). */
  eraseAfter: InstantSchema,
  cancelledAt: InstantSchema.nullable(),
  finalizedAt: InstantSchema.nullable(),
})
export type LearnerRemovalView = z.infer<typeof LearnerRemovalViewSchema>

export const LearnerRemovalReplySchema = z.strictObject({
  removal: LearnerRemovalViewSchema.nullable(),
})
export const LearnerRemovalListSchema = z
  .strictObject({
    removals: z
      .array(z.strictObject({ removal: LearnerRemovalViewSchema, name: z.string().max(200) }))
      .max(20),
  })
  .superRefine((page, ctx) => {
    if (
      new Set(page.removals.map((row) => row.removal.operationId)).size !== page.removals.length ||
      new Set(page.removals.map((row) => row.removal.target.profileId)).size !==
        page.removals.length ||
      page.removals.some((row) => !['scheduled', 'erasing', 'review'].includes(row.removal.state))
    )
      ctx.addIssue({ code: 'custom', message: 'Lista de exclusões em andamento inconsistente.' })
  })
export type LearnerRemovalList = z.infer<typeof LearnerRemovalListSchema>

/** Cancelar só dentro do prazo e só no estado agendado. */
export function learnerRemovalCancelable(view: LearnerRemovalView, now: Date): boolean {
  return view.state === 'scheduled' && now.getTime() < Date.parse(view.eraseAfter)
}

/** O registro que o Auth grava na confirmação (nunca aceito do navegador). */
export const LearnerRemovalConfirmationRecordSchema = z
  .strictObject({
    operationId: IdentityUuidSchema,
    target: LearnerRemovalTargetSchema,
    /** Quem confirmou: responsável principal ou o próprio titular adulto. */
    requestedBy: IdentityUuidSchema,
    requestedAt: InstantSchema,
    eraseAfter: InstantSchema,
    /** Ausente no formato parental original; nunca inferir titularidade a partir do criador. */
    author: z
      .strictObject({ kind: z.literal('adult_learner'), ownershipVersion: VersionSchema })
      .optional(),
  })
  .superRefine((record, ctx) => {
    if (Date.parse(record.eraseAfter) !== Date.parse(record.requestedAt) + LEARNER_REMOVAL_GRACE_MS)
      ctx.addIssue({ code: 'custom', message: 'O prazo para desistir é de 7 dias.' })
  })
  .readonly()
export type LearnerRemovalConfirmationRecord = z.infer<
  typeof LearnerRemovalConfirmationRecordSchema
>
export function canonicalLearnerRemovalConfirmation(input: unknown) {
  return JSON.stringify({
    purpose: 'learner_removal_confirmation_v1',
    record: LearnerRemovalConfirmationRecordSchema.parse(input),
  })
}
/** O hash do propósito: o que os pares conferem antes de apagar. */
export function learnerRemovalPurposeHash(input: unknown) {
  return sha256Hex(canonicalLearnerRemovalConfirmation(input))
}

// ── O propósito relido pelos pares ───────────────────────────────────────────────────────────

export const LearnerRemovalPurposeRequestSchema = z
  .strictObject({
    purpose: z.literal('learner_removal_purpose_v1'),
    operationId: IdentityUuidSchema,
    target: LearnerRemovalTargetSchema,
  })
  .readonly()
export type LearnerRemovalPurposeRequest = z.infer<typeof LearnerRemovalPurposeRequestSchema>

/**
 * O propósito confirmado e ainda valendo: a operação existe, não foi cancelada e o prazo passou.
 * `confirmation: null` = não há o que apagar (operação inexistente, cancelada ou ainda no prazo).
 */
export const LearnerRemovalPurposeSchema = z
  .strictObject({
    source: z.literal('auth-learner-removal-purpose-v1'),
    request: LearnerRemovalPurposeRequestSchema,
    confirmation: z
      .strictObject({
        record: LearnerRemovalConfirmationRecordSchema,
        purposeHash: Sha256Schema,
      })
      .nullable(),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((frame, ctx) => {
    const checked = Date.parse(frame.checkedAt),
      until = Date.parse(frame.validUntil),
      confirmation = frame.confirmation
    if (
      until <= checked ||
      until > checked + 2000 ||
      (confirmation &&
        (confirmation.record.operationId !== frame.request.operationId ||
          confirmation.record.target.profileId !== frame.request.target.profileId ||
          Date.parse(confirmation.record.eraseAfter) > checked ||
          learnerRemovalPurposeHash(confirmation.record) !== confirmation.purposeHash))
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Propósito, alvo, prazo ou janela incompatíveis com o pedido.',
      })
  })
  .readonly()
export type LearnerRemovalPurpose = z.infer<typeof LearnerRemovalPurposeSchema>

// ── Os pares ─────────────────────────────────────────────────────────────────────────────────

/** Os serviços que guardam dados da criança. Cada um entra quando o par dele existir. */
export const LEARNER_REMOVAL_NAMESPACES = [
  'members',
  'hub',
  'arquipelago',
  'institutions',
  'helpdesk',
] as const
/**
 * Os pares que TODA exclusão exige, na ordem em que o Auth os chama (decisões de 06/12/2026). As
 * escolas não têm par: o Auth manda à revisão quem tem histórico escolar. Não é configurável: um
 * par esquecido deixaria dados da criança para trás depois da finalização, sem volta.
 */
export const LEARNER_REMOVAL_REQUIRED_PEERS = ['members', 'hub', 'helpdesk', 'arquipelago'] as const
export const LearnerRemovalNamespaceSchema = z.enum(LEARNER_REMOVAL_NAMESPACES)
export type LearnerRemovalNamespace = z.infer<typeof LearnerRemovalNamespaceSchema>

export const LearnerRemovalPeerRequestSchema = z
  .strictObject({
    purpose: z.literal('learner_removal_peer_v1'),
    namespace: LearnerRemovalNamespaceSchema,
    operationId: IdentityUuidSchema,
    target: LearnerRemovalTargetSchema,
    expectedPurposeHash: Sha256Schema,
  })
  .readonly()
export type LearnerRemovalPeerRequest = z.infer<typeof LearnerRemovalPeerRequestSchema>

const CountsSchema = z
  .record(z.string().regex(/^[a-z][a-z0-9_]{0,62}$/), z.number().int().nonnegative())
  .refine((value) => Object.keys(value).length <= 100, 'Contagens demais.')

/**
 * O recibo de um par. `deleted`: linhas apagadas por tabela. `queued`: arquivos postos nas filas de
 * retirada do R2 (a lápide chega pelo cron). `retained`: o que sobrou do alvo e por quê (vazio é o
 * esperado; não vazio leva a operação à revisão da equipe).
 */
export const LearnerRemovalPeerReceiptSchema = z.strictObject({
  namespace: LearnerRemovalNamespaceSchema,
  operationId: IdentityUuidSchema,
  target: LearnerRemovalTargetSchema,
  state: z.literal('peer_purged'),
  purposeHash: Sha256Schema,
  policy: z.string().regex(/^[a-z][a-z0-9-]{2,63}$/),
  completedAt: InstantSchema,
  deleted: CountsSchema,
  queued: CountsSchema,
  retained: CountsSchema,
  /**
   * Guardado por obrigação, sem o conteúdo da criança (decisão de 06/12/2026): denúncias e
   * decisões de moderação do hub ficam como evidência (P1-14). Não seguram a exclusão.
   */
  held: CountsSchema.optional(),
  receiptHash: Sha256Schema,
})
export type LearnerRemovalPeerReceipt = z.infer<typeof LearnerRemovalPeerReceiptSchema>

function sorted(counts: Record<string, number>) {
  return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => (a < b ? -1 : 1)))
}
/** O hash do recibo, recalculável a partir dele mesmo. */
export function learnerRemovalPeerReceiptHash(
  input: Omit<LearnerRemovalPeerReceipt, 'receiptHash'> & { receiptHash?: string },
) {
  const { receiptHash: _hash, ...rest } = input
  const receipt = LearnerRemovalPeerReceiptSchema.omit({ receiptHash: true }).parse(rest)
  return sha256Hex(
    JSON.stringify({
      purpose: 'learner_removal_peer_receipt_v1',
      receipt: {
        ...receipt,
        deleted: sorted(receipt.deleted),
        queued: sorted(receipt.queued),
        retained: sorted(receipt.retained),
        held: sorted(receipt.held ?? {}),
      },
    }),
  )
}

/** O recibo confere com o pedido e com o próprio hash. */
export function learnerRemovalPeerReceiptMatches(
  receipt: LearnerRemovalPeerReceipt,
  request: LearnerRemovalPeerRequest,
): boolean {
  return (
    receipt.namespace === request.namespace &&
    receipt.operationId === request.operationId &&
    receipt.target.profileId === request.target.profileId &&
    receipt.purposeHash === request.expectedPurposeHash &&
    learnerRemovalPeerReceiptHash(receipt) === receipt.receiptHash
  )
}

/**
 * A finalização: um recibo por par LIGADO (a lista vem da configuração do Auth). Recibo com
 * `retained` não vazio não finaliza: a operação vai para revisão.
 */
export function learnerRemovalFinalizable(
  receipts: readonly LearnerRemovalPeerReceipt[],
  enabled: readonly LearnerRemovalNamespace[],
): 'finalize' | 'review' | 'incomplete' {
  const byNamespace = new Map(receipts.map((receipt) => [receipt.namespace, receipt]))
  if (enabled.length === 0 || enabled.some((namespace) => !byNamespace.has(namespace)))
    return 'incomplete'
  return enabled.some((namespace) =>
    Object.values(byNamespace.get(namespace)?.retained ?? {}).some((count) => count > 0),
  )
    ? 'review'
    : 'finalize'
}

/**
 * Os anexos da criança excluída no R2 UGC: o hub só guarda metadados e põe o prefixo dela
 * (`hub/<perfil>/`) numa fila; o trabalhador do member-shell apaga e confirma. `attempts` é o
 * arrendamento: a confirmação ou a falha de uma tentativa velha não vale.
 */
export const LearnerAttachmentCleanupJobSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    prefix: z.string().max(64),
    attempts: z.number().int().min(1).max(10_000),
  })
  .refine((job) => job.prefix === `hub/${job.profileId}/`, { message: 'Prefixo de outro perfil.' })
export type LearnerAttachmentCleanupJob = z.infer<typeof LearnerAttachmentCleanupJobSchema>

/**
 * A chave exata de um anexo de OUTRA pessoa no jogo ou comentário da criança excluída
 * (`hub/<dono>/<uuid>.<ext>`): o hub enfileira, o trabalhador do member-shell apaga no R2 UGC.
 */
export const AttachmentObjectCleanupJobSchema = z.strictObject({
  storageKey: z.string().regex(/^hub\/[0-9a-f-]{36}\/[0-9a-f-]{36}[.][a-z0-9]{1,8}$/),
  attempts: z.number().int().min(1).max(10_000),
})
export type AttachmentObjectCleanupJob = z.infer<typeof AttachmentObjectCleanupJobSchema>
