import { z } from 'zod'
import { InstantSchema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import {
  ADULT_NICKNAME_ISSUES,
  adultNicknameIssue,
  FAMILY_WELCOME_AUDIENCES,
  FAMILY_WELCOME_PURPOSES,
  normalizeAdultNickname,
  welcomeAudienceForPurposes,
} from './nickname'

export * from './family-showcase'
export * from './family-showcase-roster-v2'
export * from './nickname'

/**
 * Pertença ADULTA à família (proposta Família, 03/12/2026). É administrativa: entrar na família
 * não cria guarda de nenhuma criança. A guarda é confirmada por criança, depois, pelos convites
 * de responsável já existentes (`/family-identity/guardian-management`). Antes disso, o adulto
 * convidado não vê dado infantil nenhum.
 */
export const FAMILY_ADULT_CAPACITY = 2
export const FAMILY_ADULT_INVITATION_TTL_DAYS = 7
/** Convite comum de substituição espera 30 dias desde a última saída comum. */
export const FAMILY_REPLACEMENT_COOLDOWN_DAYS = 30
/** Versão dos Termos que quem aceita o convite confirma (gravada no aceite). */
export const FAMILY_PARTICIPATION_TERMS_VERSION = 'familia-responsaveis-2026-12-v1'

/** Casos que a equipe analisa sem a espera de 30 dias. */
export const FAMILY_EXIT_REVIEW_REASONS = ['death', 'security', 'responsibility_change'] as const
export type FamilyExitReviewReason = (typeof FAMILY_EXIT_REVIEW_REASONS)[number]
export const FAMILY_EXIT_KINDS = ['left', 'removed'] as const
export type FamilyExitKind = (typeof FAMILY_EXIT_KINDS)[number]

const RequestIdSchema = IdentityUuidSchema
/** Versão que o cliente viu; `0` = ainda não existe registro (o primeiro apelido). */
const ExpectedVersionSchema = z.number().int().min(0).max(2_147_483_647)

export const AdultNicknameSchema = z
  .string()
  .transform(normalizeAdultNickname)
  .superRefine((value, ctx) => {
    const issue = adultNicknameIssue(value)
    if (issue) ctx.addIssue({ code: 'custom', message: ADULT_NICKNAME_ISSUES[issue] })
  })

export const FamilyWelcomeAudienceSchema = z.enum(FAMILY_WELCOME_AUDIENCES)

/**
 * As marcações do "O que você quer fazer por aqui?" na ordem em que a pessoa marcou (Mesa da
 * família, lote 6, 16/12/2026): de 1 a 3, sem repetir. O `welcomeAudience` é derivado delas
 * (`welcomeAudienceForPurposes`).
 */
export const FamilyWelcomePurposesSchema = z
  .array(z.enum(FAMILY_WELCOME_PURPOSES))
  .min(1)
  .max(FAMILY_WELCOME_PURPOSES.length)
  .refine((value) => new Set(value).size === value.length, {
    message: 'Cada resposta das boas-vindas só pode aparecer uma vez.',
  })
  .readonly()

export const AdultPublicIdentityViewSchema = z
  .strictObject({
    nickname: z.string().min(1).max(64).nullable(),
    welcomeAudience: FamilyWelcomeAudienceSchema.nullable(),
    /**
     * As marcações na ordem gravada (lote 6). Opcional: o Auth só manda quando há marcações
     * gravadas, então o Família de antes (que confere estrito) segue lendo quem nunca as mandou.
     */
    welcomePurposes: FamilyWelcomePurposesSchema.optional(),
    /** A equipe tirou o apelido anterior: pedir outro antes de participar publicamente. */
    nicknameModerated: z.boolean(),
    version: ExpectedVersionSchema,
  })
  .readonly()
export type AdultPublicIdentityView = z.infer<typeof AdultPublicIdentityViewSchema>

export const UpdateAdultPublicIdentitySchema = z
  .strictObject({
    nickname: AdultNicknameSchema.optional(),
    welcomeAudience: FamilyWelcomeAudienceSchema.optional(),
    /** Lote 6: com as marcações, o Auth grava a lista e deriva o `welcomeAudience` dela. */
    welcomePurposes: FamilyWelcomePurposesSchema.optional(),
    expectedVersion: ExpectedVersionSchema,
    requestId: RequestIdSchema,
  })
  .refine(
    (value) =>
      value.nickname !== undefined ||
      value.welcomeAudience !== undefined ||
      value.welcomePurposes !== undefined,
    { message: 'Informe o apelido ou a resposta das boas-vindas.' },
  )
  .refine(
    (value) =>
      value.welcomePurposes === undefined ||
      value.welcomeAudience === undefined ||
      value.welcomeAudience ===
        welcomeAudienceForPurposes(new Set(value.welcomePurposes), value.welcomeAudience),
    {
      message: 'A resposta das boas-vindas não combina com as marcações.',
      path: ['welcomeAudience'],
    },
  )
export type UpdateAdultPublicIdentity = z.output<typeof UpdateAdultPublicIdentitySchema>

/** Segredo do convite: 32 bytes em base64url. Só o hash fica no banco. */
export const FamilyAdultInvitationTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/)

export const IssueFamilyAdultInvitationSchema = z.strictObject({
  recipientEmail: z.string().trim().toLowerCase().pipe(z.email().min(3).max(254)),
  requestId: RequestIdSchema,
})
export type IssueFamilyAdultInvitation = z.output<typeof IssueFamilyAdultInvitationSchema>

export const WithdrawFamilyAdultInvitationSchema = z.strictObject({
  expectedVersion: VersionSchema,
  requestId: RequestIdSchema,
})

export const PreviewFamilyAdultInvitationSchema = z.strictObject({
  token: FamilyAdultInvitationTokenSchema,
})

export const AcceptFamilyAdultInvitationSchema = z.strictObject({
  token: FamilyAdultInvitationTokenSchema,
  requestId: RequestIdSchema,
  termsVersion: z.literal(FAMILY_PARTICIPATION_TERMS_VERSION),
  acceptTerms: z.literal(true),
})
export type AcceptFamilyAdultInvitation = z.output<typeof AcceptFamilyAdultInvitationSchema>

/** O que o convidado (e só ele, na conta do e-mail convidado) vê antes de aceitar. */
export const FamilyAdultInvitationPreviewSchema = z
  .strictObject({
    invitationId: IdentityUuidSchema,
    familyId: IdentityUuidSchema,
    /** Apelido de quem convidou; `null` quando ainda não escolheu (a tela diz "o responsável"). */
    inviterNickname: z.string().min(1).max(64).nullable(),
    expiresAt: InstantSchema,
    termsVersion: z.literal(FAMILY_PARTICIPATION_TERMS_VERSION),
    /** Quem aceita ainda não tem apelido: a tela pede antes da participação pública. */
    needsNickname: z.boolean(),
  })
  .readonly()
export type FamilyAdultInvitationPreview = z.infer<typeof FamilyAdultInvitationPreviewSchema>

export const FamilyAdultInvitationAcceptedSchema = z
  .strictObject({
    familyId: IdentityUuidSchema,
    /** Aceitar não dá guarda: a confirmação por criança vem depois. */
    guardianshipPending: z.literal(true),
    needsNickname: z.boolean(),
  })
  .readonly()

export const FamilyAdultMemberViewSchema = z
  .strictObject({
    userId: IdentityUuidSchema,
    nickname: z.string().min(1).max(64).nullable(),
    role: z.enum(['principal', 'adult']),
    since: InstantSchema,
    isViewer: z.boolean(),
  })
  .readonly()

export const FamilyMembershipViewSchema = z
  .strictObject({
    familyId: IdentityUuidSchema,
    viewerRole: z.enum(['principal', 'adult']),
    adults: z.array(FamilyAdultMemberViewSchema).max(FAMILY_ADULT_CAPACITY).readonly(),
    /** Só o responsável principal vê o convite pendente (e só a dica do e-mail). */
    invitation: z
      .strictObject({
        id: IdentityUuidSchema,
        recipientEmailHint: z.string().min(3).max(260),
        expiresAt: InstantSchema,
        version: VersionSchema,
      })
      .readonly()
      .nullable(),
    capacity: z.literal(FAMILY_ADULT_CAPACITY),
    /** Fim da espera da substituição comum; `null` = sem espera. */
    nextInvitationFrom: InstantSchema.nullable(),
    canInvite: z.boolean(),
  })
  .readonly()
export type FamilyMembershipView = z.infer<typeof FamilyMembershipViewSchema>

export const FamilyExitCommandSchema = z.strictObject({ requestId: RequestIdSchema })

export const FamilyExitResultSchema = z
  .strictObject({
    exitId: IdentityUuidSchema,
    /** Crianças cuja guarda de acompanhante terminou junto com a saída. */
    endedGuardianships: z.array(IdentityUuidSchema).max(100).readonly(),
  })
  .readonly()
export type FamilyExitResult = z.infer<typeof FamilyExitResultSchema>

/** Equipe: caso analisado (falecimento, segurança, mudança real de responsabilidade). */
export const ReviewFamilyExitSchema = z.strictObject({
  reason: z.enum(FAMILY_EXIT_REVIEW_REASONS),
  note: z.string().trim().min(10).max(1000),
  requestId: RequestIdSchema,
})
export type ReviewFamilyExit = z.output<typeof ReviewFamilyExitSchema>

/** Equipe: moderação do apelido (o adulto escolhe outro antes de voltar a publicar). */
export const ModerateAdultNicknameSchema = z.strictObject({
  note: z.string().trim().min(10).max(1000),
  requestId: RequestIdSchema,
})

/** Serviços internos (Hub): apelidos atuais por conta, no máximo 200 por vez. */
export const ADULT_PUBLIC_IDENTITIES_MAX = 200
export const AdultPublicIdentitiesRequestSchema = z.strictObject({
  userIds: z
    .array(IdentityUuidSchema)
    .min(1)
    .max(ADULT_PUBLIC_IDENTITIES_MAX)
    .refine((ids) => new Set(ids).size === ids.length, 'Ids repetidos.'),
})
export const AdultPublicIdentitiesResponseSchema = z.strictObject({
  /**
   * Uma entrada por conta ativa pedida. `nickname = null` = sem apelido público: com
   * `moderated` o apelido anterior foi tirado pela equipe e nada antigo pode aparecer.
   */
  identities: z
    .array(
      z.strictObject({
        userId: IdentityUuidSchema,
        nickname: z.string().min(1).max(64).nullable(),
        moderated: z.boolean(),
      }),
    )
    .max(ADULT_PUBLIC_IDENTITIES_MAX),
})
export type AdultPublicIdentitiesResponse = z.infer<typeof AdultPublicIdentitiesResponseSchema>

/** Quando termina a espera da substituição comum, a partir da última saída comum. */
export function familyReplacementAvailableAt(lastOrdinaryExitAt: Date | null): Date | null {
  if (!lastOrdinaryExitAt) return null
  return new Date(lastOrdinaryExitAt.getTime() + FAMILY_REPLACEMENT_COOLDOWN_DAYS * 86_400_000)
}
