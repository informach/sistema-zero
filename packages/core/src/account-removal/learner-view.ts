import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

/** Contrato portátil da interface; propósito e criptografia ficam no módulo servidor. */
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
  /** Aguarda os afetados; estudo e histórico continuam disponíveis. */
  'awaiting_consents',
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
const removalViewFields = {
  operationId: IdentityUuidSchema,
  target: LearnerRemovalTargetSchema,
  requestedAt: InstantSchema,
  cancelledAt: InstantSchema.nullable(),
  finalizedAt: InstantSchema.nullable(),
}
export const LearnerRemovalViewSchema = z
  .discriminatedUnion('state', [
    z.strictObject({
      ...removalViewFields,
      state: z.literal('awaiting_consents'),
      eraseAfter: z.null(),
      consent: z.strictObject({
        required: z.number().int().min(1).max(100),
        confirmed: z.number().int().nonnegative().max(100),
        canConfirm: z.boolean(),
      }),
    }),
    z.strictObject({
      ...removalViewFields,
      state: z.enum(['scheduled', 'cancelled', 'erasing', 'review', 'finalized']),
      /** Prazo real: sete dias depois do último aceite, ou da confirmação própria. */
      eraseAfter: InstantSchema,
    }),
  ])
  .superRefine((view, ctx) => {
    if (view.state === 'awaiting_consents' && view.consent.confirmed >= view.consent.required)
      ctx.addIssue({
        code: 'custom',
        message: 'Uma concordância pendente ainda precisa de confirmação.',
      })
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
      page.removals.some(
        (row) =>
          !['awaiting_consents', 'scheduled', 'erasing', 'review'].includes(row.removal.state),
      )
    )
      ctx.addIssue({ code: 'custom', message: 'Lista de exclusões em andamento inconsistente.' })
  })
export type LearnerRemovalList = z.infer<typeof LearnerRemovalListSchema>

/** Desistir enquanto coleta aceites ou dentro dos sete dias após a confirmação final. */
export function learnerRemovalCancelable(view: LearnerRemovalView, now: Date): boolean {
  return (
    view.state === 'awaiting_consents' ||
    (view.state === 'scheduled' && now.getTime() < Date.parse(view.eraseAfter))
  )
}
