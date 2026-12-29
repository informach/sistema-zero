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
