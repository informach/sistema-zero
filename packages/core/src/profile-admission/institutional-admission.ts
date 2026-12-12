import { z } from 'zod'
import { canonicalJson } from '../creations/content-fingerprint'
import { IdentityUuidSchema } from '../identity'
import { sha256Hex } from '../security/hash'

/**
 * Admissão Kids do perfil que a família assumiu da escola (resgate `take_provisional`, C3). Só o
 * worker de admissão do Auth manda, pela credencial dedicada. A origem é a da matrícula original
 * (escola, cadastro e nascimento do perfil): ela nunca vira conta criadora. `accountUserId` é a dona
 * de agora, só para correlacionar o recibo com o pedido do Auth.
 */
export const InstitutionalProfileAdmissionCommandSchema = z
  .strictObject({
    purpose: z.literal('institutional_profile_admission_v1'),
    profileId: IdentityUuidSchema,
    accountUserId: IdentityUuidSchema,
    institutionId: IdentityUuidSchema,
    registrationId: IdentityUuidSchema,
    authProfileCreatedAtUTC6: z.iso.datetime({ precision: 6 }),
  })
  .superRefine((command, ctx) => {
    if (command.accountUserId === command.profileId)
      ctx.addIssue({ code: 'custom', message: 'A dona do perfil não é o próprio perfil.' })
  })
  .readonly()
export type InstitutionalProfileAdmissionCommand = z.infer<
  typeof InstitutionalProfileAdmissionCommandSchema
>

/** O recibo repete o pedido inteiro: o Auth só marca pronto com a materialização daquele perfil. */
export const InstitutionalProfileAdmissionReceiptSchema = z
  .strictObject({
    purpose: z.literal('institutional_profile_admission_v1'),
    profileId: IdentityUuidSchema,
    accountUserId: IdentityUuidSchema,
    institutionId: IdentityUuidSchema,
    registrationId: IdentityUuidSchema,
    authProfileCreatedAtUTC6: z.iso.datetime({ precision: 6 }),
    requestHash: z.string().regex(/^[a-f0-9]{64}$/),
    policyVersion: z.number().int().positive(),
    status: z.literal('materialized'),
  })
  .readonly()
export type InstitutionalProfileAdmissionReceipt = z.infer<
  typeof InstitutionalProfileAdmissionReceiptSchema
>

/** Hash de correlação. O transporte autenticado é quem atesta o produtor Auth. */
export function institutionalProfileAdmissionRequestHash(
  input: InstitutionalProfileAdmissionCommand,
) {
  const command = InstitutionalProfileAdmissionCommandSchema.parse(input)
  return sha256Hex(
    canonicalJson({
      purpose: command.purpose,
      profileId: command.profileId,
      accountUserId: command.accountUserId,
      institutionId: command.institutionId,
      registrationId: command.registrationId,
      authProfileCreatedAtUTC6: command.authProfileCreatedAtUTC6,
    }),
  )
}

/** O recibo vale só para o mesmo pedido: perfil, dona, origem, nascimento e hash. */
export function institutionalProfileAdmissionReceiptMatches(
  command: InstitutionalProfileAdmissionCommand,
  receipt: InstitutionalProfileAdmissionReceipt,
) {
  return (
    receipt.profileId === command.profileId &&
    receipt.accountUserId === command.accountUserId &&
    receipt.institutionId === command.institutionId &&
    receipt.registrationId === command.registrationId &&
    receipt.authProfileCreatedAtUTC6 === command.authProfileCreatedAtUTC6 &&
    receipt.requestHash === institutionalProfileAdmissionRequestHash(command)
  )
}

/**
 * Revisão final da Escola: antes de ligar o perfil da família (`link_existing`), o Auth pergunta ao
 * Members se o perfil provisório da escola já tem trabalho da escola. A fonte é o Members: ele
 * admite o perfil do crachá logo antes da primeira escrita canônica (rascunho da aula, progresso,
 * quiz, conclusão, entrega), nunca numa leitura, e o envio ao mural da escola exige o objeto
 * canônico da aula. Com a tentativa da Biblioteca Escolar (origem `institution_assignment`), isso
 * cobre todo o trabalho que ficaria preso ao provisório. Só a credencial da admissão do Auth pede.
 */
export const SchoolProvisionalWorkRequestSchema = z
  .strictObject({
    purpose: z.literal('school_provisional_work_v1'),
    profileId: IdentityUuidSchema,
  })
  .readonly()
export type SchoolProvisionalWorkRequest = z.infer<typeof SchoolProvisionalWorkRequestSchema>

/** A resposta repete o perfil perguntado: o Auth só aceita a do mesmo perfil. */
export const SchoolProvisionalWorkReceiptSchema = z
  .strictObject({
    purpose: z.literal('school_provisional_work_v1'),
    profileId: IdentityUuidSchema,
    hasWork: z.boolean(),
  })
  .readonly()
export type SchoolProvisionalWorkReceipt = z.infer<typeof SchoolProvisionalWorkReceiptSchema>

export const SCHOOL_PROVISIONAL_WORK_BATCH_MAX = 50
const distinctProfiles = (ids: readonly string[]) =>
  new Set(ids.map((id) => id.toLowerCase())).size === ids.length
export const SchoolProvisionalWorkBatchRequestSchema = z
  .strictObject({
    purpose: z.literal('school_provisional_work_batch_v1'),
    profileIds: z
      .array(IdentityUuidSchema)
      .min(1)
      .max(SCHOOL_PROVISIONAL_WORK_BATCH_MAX)
      .refine(distinctProfiles, 'Perfis repetidos.')
      .readonly(),
  })
  .readonly()
export const SchoolProvisionalWorkBatchReceiptSchema = z
  .strictObject({
    purpose: z.literal('school_provisional_work_batch_v1'),
    items: z
      .array(z.strictObject({ profileId: IdentityUuidSchema, hasWork: z.boolean() }).readonly())
      .min(1)
      .max(SCHOOL_PROVISIONAL_WORK_BATCH_MAX)
      .refine((items) => distinctProfiles(items.map((item) => item.profileId)), 'Perfis repetidos.')
      .readonly(),
  })
  .readonly()
