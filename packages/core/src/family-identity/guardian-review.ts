import { z } from 'zod'
import { InstantSchema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { PROFILE_GUARDIAN_PERMISSIONS, ProfileGuardianPermissionSchema } from './index'

/** Política das novas provas; uma fila vencida não extingue uma revisão já concluída. */
export const GUARDIAN_REVIEW_POLICY = 'guardian-review-v1'
export const GUARDIAN_REVIEW_TTL_MS = 7 * 86_400_000
const HashSchema = z.string().regex(/^[a-f0-9]{64}$/)
export const GuardianReviewProfileLabelSchema = z.string().trim().min(1).max(240)
const PermissionsSchema = z
  .array(ProfileGuardianPermissionSchema)
  .max(PROFILE_GUARDIAN_PERMISSIONS.length)
  .refine((permissions) => new Set(permissions).size === permissions.length)
export const GuardianReviewOperationSchema = z.enum([
  'end_guardianship',
  'invalidate_authority',
  'recognize_guardianship',
])
export type GuardianReviewOperation = z.infer<typeof GuardianReviewOperationSchema>

/** Busca privada e limitada para selecionar pessoas e perfis por nome, sem IDs digitados. */
export const GuardianReviewLookupQuerySchema = z.strictObject({
  kind: z.enum(['profile', 'person']),
  q: z.string().trim().min(1).max(120),
  after: IdentityUuidSchema.nullable().default(null),
  limit: z.number().int().min(1).max(25).default(25),
})
export const GuardianReviewLookupPageSchema = z
  .strictObject({
    kind: GuardianReviewLookupQuerySchema.shape.kind,
    q: GuardianReviewLookupQuerySchema.shape.q,
    items: z
      .array(
        z.strictObject({
          id: IdentityUuidSchema,
          label: GuardianReviewProfileLabelSchema,
          hint: z.string().max(254),
        }),
      )
      .max(25),
    nextCursor: IdentityUuidSchema.nullable(),
  })
  .refine((page) => new Set(page.items.map((item) => item.id)).size === page.items.length)
export const GuardianReviewPreviewQuerySchema = z.strictObject({
  profileId: IdentityUuidSchema,
  targetUserId: IdentityUuidSchema,
})
export const GuardianReviewPreviewSchema = GuardianReviewPreviewQuerySchema.extend({
  profileLabel: GuardianReviewProfileLabelSchema,
  targetLabel: GuardianReviewProfileLabelSchema,
  birthDate: z.iso.date().nullable(),
  parentalStage: z.enum(['minor', 'unknown', 'adult']),
  expectedGuardianVersion: VersionSchema.nullable(),
  targetActive: z.boolean(),
  currentGuardian: z.boolean(),
  hasConfirmedAuthority: z.boolean(),
  permissions: PermissionsSchema,
})
export type GuardianReviewLookupQuery = z.infer<typeof GuardianReviewLookupQuerySchema>
export type GuardianReviewLookupPage = z.infer<typeof GuardianReviewLookupPageSchema>
export type GuardianReviewPreviewQuery = z.infer<typeof GuardianReviewPreviewQuerySchema>
export type GuardianReviewPreview = z.infer<typeof GuardianReviewPreviewSchema>

/** Disputa parental pede análise; não concede ao solicitante uma decisão da equipe. */
export const OpenGuardianDisputeSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  targetUserId: IdentityUuidSchema,
  operation: z.enum(['end_guardianship', 'invalidate_authority']),
  expectedGuardianVersion: VersionSchema,
  requestId: IdentityUuidSchema,
})
/** O destinatário da recuperação é sempre quem age na sessão própria. */
export const OpenGuardianRecoverySchema = z.strictObject({
  profileId: IdentityUuidSchema,
  expectedGuardianVersion: VersionSchema,
  requestId: IdentityUuidSchema,
})
export const PrepareGuardianReviewSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    targetUserId: IdentityUuidSchema,
    reason: z.enum(['dispute', 'recovery']),
    operation: GuardianReviewOperationSchema,
    expectedGuardianVersion: VersionSchema.nullable(),
    permissions: PermissionsSchema,
    requestId: IdentityUuidSchema,
  })
  .refine(
    (command) =>
      command.operation === 'recognize_guardianship'
        ? command.permissions.length > 0
        : command.permissions.length === 0 && command.expectedGuardianVersion !== null,
    'A operação precisa selecionar o vínculo e as permissões correspondentes.',
  )

export const GuardianReviewReferenceSchema = z.strictObject({ caseId: IdentityUuidSchema })
export const DecideGuardianReviewSchema = z.strictObject({
  caseId: IdentityUuidSchema,
  expectedVersion: VersionSchema,
  inspectionHash: HashSchema,
  decision: z.enum(['approve', 'decline']),
  reviewConfirmed: z.literal(true),
  requestId: IdentityUuidSchema,
})
export const AcceptGuardianReviewSchema = z.strictObject({
  caseId: IdentityUuidSchema,
  expectedVersion: VersionSchema,
  requestId: IdentityUuidSchema,
})
export const GuardianReviewPageQuerySchema = z.strictObject({
  after: IdentityUuidSchema.nullable().default(null),
  limit: z.number().int().min(1).max(25).default(25),
})
export const OwnGuardianReviewQuerySchema = z.strictObject({
  profileId: IdentityUuidSchema.optional(),
  ...GuardianReviewPageQuerySchema.shape,
})

/** Estado necessário ao participante. Não expõe prova, sessão ou identidade do operador. */
export const GuardianReviewReceiptSchema = z
  .strictObject({
    caseId: IdentityUuidSchema,
    profileId: IdentityUuidSchema,
    profileLabel: GuardianReviewProfileLabelSchema,
    targetUserId: IdentityUuidSchema,
    reason: z.enum(['dispute', 'recovery']),
    operation: GuardianReviewOperationSchema,
    state: z.enum(['pending_review', 'awaiting_acceptance', 'approved', 'declined', 'expired']),
    permissions: PermissionsSchema,
    version: VersionSchema,
    createdAt: InstantSchema,
    expiresAt: InstantSchema,
    reviewedAt: InstantSchema.nullable(),
    completedAt: InstantSchema.nullable(),
    resultGuardianVersion: VersionSchema.nullable(),
  })
  .refine((receipt) => {
    const created = Date.parse(receipt.createdAt)
    if (Date.parse(receipt.expiresAt) <= created) return false
    if (receipt.reviewedAt !== null && Date.parse(receipt.reviewedAt) < created) return false
    if (
      receipt.operation === 'recognize_guardianship'
        ? receipt.permissions.length === 0
        : receipt.permissions.length !== 0
    )
      return false
    if (receipt.state === 'pending_review')
      return (
        receipt.reviewedAt === null &&
        receipt.completedAt === null &&
        receipt.resultGuardianVersion === null
      )
    if (receipt.state === 'expired')
      return receipt.completedAt === null && receipt.resultGuardianVersion === null
    if (
      receipt.reviewedAt === null ||
      Date.parse(receipt.reviewedAt) >= Date.parse(receipt.expiresAt)
    )
      return false
    if (receipt.state === 'awaiting_acceptance')
      return (
        receipt.operation === 'recognize_guardianship' &&
        receipt.completedAt === null &&
        receipt.resultGuardianVersion === null
      )
    if (
      receipt.completedAt === null ||
      Date.parse(receipt.completedAt) < Date.parse(receipt.reviewedAt) ||
      Date.parse(receipt.completedAt) >= Date.parse(receipt.expiresAt)
    )
      return false
    return receipt.state === 'approved'
      ? receipt.resultGuardianVersion !== null
      : receipt.resultGuardianVersion === null
  }, 'Recibo da revisão de responsabilidade inválido.')
  .readonly()
export type GuardianReviewReceipt = z.infer<typeof GuardianReviewReceiptSchema>

export const OwnGuardianReviewViewSchema = z
  .strictObject({
    receipt: GuardianReviewReceiptSchema,
    canAccept: z.boolean(),
  })
  .refine(
    (view) =>
      !view.canAccept ||
      (view.receipt.state === 'awaiting_acceptance' &&
        view.receipt.operation === 'recognize_guardianship'),
  )
export const GuardianReviewPageSchema = z.strictObject({
  cases: z.array(OwnGuardianReviewViewSchema).max(25),
  nextCursor: IdentityUuidSchema.nullable(),
})

/** Inspeção privada para a equipe: as identidades civis só aparecem na finalidade de revisão. */
export const GuardianReviewInspectionSchema = z.strictObject({
  receipt: GuardianReviewReceiptSchema,
  inspectionHash: HashSchema,
  profile: z.strictObject({
    name: z.string().min(1).max(240),
    birthDate: z.iso.date().nullable(),
    ageVersion: VersionSchema,
    custodyKind: z.enum(['family_account', 'recovery_pending']),
  }),
  target: z.strictObject({
    name: z.string().min(1).max(240),
    active: z.boolean(),
    guardianVersion: VersionSchema.nullable(),
    authorityRef: IdentityUuidSchema.nullable(),
    permissions: PermissionsSchema,
  }),
  currentGuardians: z
    .array(
      z.strictObject({
        userId: IdentityUuidSchema,
        guardianVersion: VersionSchema,
        authorityRef: IdentityUuidSchema,
        permissions: PermissionsSchema.min(1),
      }),
    )
    .max(100),
  canDecide: z.boolean(),
})
export type GuardianReviewInspection = z.infer<typeof GuardianReviewInspectionSchema>
export type GuardianReviewPage = z.infer<typeof GuardianReviewPageSchema>
export type OwnGuardianReviewView = z.infer<typeof OwnGuardianReviewViewSchema>
export type OpenGuardianDispute = z.infer<typeof OpenGuardianDisputeSchema>
export type OpenGuardianRecovery = z.infer<typeof OpenGuardianRecoverySchema>
export type PrepareGuardianReview = z.infer<typeof PrepareGuardianReviewSchema>
export type DecideGuardianReview = z.infer<typeof DecideGuardianReviewSchema>
export type AcceptGuardianReview = z.infer<typeof AcceptGuardianReviewSchema>
export type GuardianReviewPageQuery = z.infer<typeof GuardianReviewPageQuerySchema>
export type OwnGuardianReviewQuery = z.infer<typeof OwnGuardianReviewQuerySchema>

/** Recibo interno de efeitos; replay não aplica uma decisão antiga a um vínculo reativado. */
export type GuardianReviewEffect = Readonly<{
  userId: string
  authorityRef: string
  guardianVersion: number
  endedAt: string
}>
