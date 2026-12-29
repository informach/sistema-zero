import { z } from 'zod'
import { ContentRefSchema, InstantSchema, Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

/**
 * Identificador estável de uma biblioteca criada pela autoria (Escolar, Matemática, Bíblia...).
 * Não existe lista fixa de tipos: a biblioteca é um registro do Members, e o slug só a nomeia.
 */
export const ACTIVITY_LIBRARY_SLUG_PATTERN = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/
export const ActivityLibrarySlugSchema = z
  .string()
  .min(2)
  .max(60)
  .regex(ACTIVITY_LIBRARY_SLUG_PATTERN)
export const ActivityToolSchema = z.enum(['studio', 'pinta', 'molda', 'pensa'])
export const ActivityDeviceSchema = z.enum(['desktop', 'tablet', 'phone'])
export const ActivityFormatSchema = z.enum(['build', 'complete', 'adapt', 'solve'])
/** Os nomes que as telas mostram (Admin e Família): uma régua só. */
export const ACTIVITY_TOOL_LABELS = {
  studio: 'Estúdio',
  pinta: 'Pinta',
  molda: 'Molda',
  pensa: 'Pensa',
} as const satisfies Record<z.infer<typeof ActivityToolSchema>, string>
export const ACTIVITY_DEVICE_LABELS = {
  desktop: 'Computador',
  tablet: 'Tablet',
  phone: 'Celular',
} as const satisfies Record<z.infer<typeof ActivityDeviceSchema>, string>
export const ACTIVITY_FORMAT_LABELS = {
  build: 'Construir do zero',
  complete: 'Completar',
  adapt: 'Adaptar',
  solve: 'Resolver um desafio',
} as const satisfies Record<z.infer<typeof ActivityFormatSchema>, string>
const referenceFields = { materialId: ContentRefSchema, sha256: Sha256Schema }
export const LearnerDocumentRefSchema = z
  .strictObject({ ...referenceFields, kind: z.literal('learner_document') })
  .readonly()
export const ActivityProjectRefSchema = z
  .strictObject({
    ...referenceFields,
    kind: z.literal('project'),
    tool: ActivityToolSchema,
    formatVersion: z.string().trim().min(1).max(100),
  })
  .readonly()
export const ActivityAssetRefSchema = z
  .strictObject({ ...referenceFields, kind: z.literal('asset') })
  .readonly()
export const HomeActivityGuideRefSchema = z
  .strictObject({ ...referenceFields, kind: z.literal('home_guide') })
  .readonly()
export const ProfessionalActivityGuideRefSchema = z
  .strictObject({ ...referenceFields, kind: z.literal('professional_guide') })
  .readonly()
export const ActivityGuideRefSchema = z.union([
  HomeActivityGuideRefSchema,
  ProfessionalActivityGuideRefSchema,
])
export const PublicationFichaRefSchema = z
  .strictObject({ ...referenceFields, kind: z.literal('publication_ficha') })
  .readonly()
export type ActivityProjectRef = z.infer<typeof ActivityProjectRefSchema>
export type ActivityLibrarySlug = z.infer<typeof ActivityLibrarySlugSchema>

/** Reference binding only. The owning material store must verify the native document and its hash. */
export const MaterialRefSchema = z.union([
  LearnerDocumentRefSchema,
  ActivityProjectRefSchema,
  ActivityAssetRefSchema,
  ActivityGuideRefSchema,
  PublicationFichaRefSchema,
])
export type MaterialRef = z.infer<typeof MaterialRefSchema>

/**
 * Para quem o arquivo é. A referência no conteúdo exige a audiência certa: material da criança
 * (`learner`), guia da família (`guardian`), guia profissional (`professional`) e solução
 * privada da revisão (`reviewer`), que nunca sai para a criança.
 */
export const ActivityMaterialAudienceSchema = z.enum([
  'learner',
  'guardian',
  'professional',
  'reviewer',
])
export const ACTIVITY_MATERIAL_MAX_BYTES = 50 * 1024 * 1024
const mime = z
  .string()
  .max(100)
  .regex(/^[a-z]+\/[a-z0-9][a-z0-9.+-]*$/)
/** A licença mora no registro do material, conferido pelo hash; a referência não a declara. */
const licenseFields = {
  licenseRef: ContentRefSchema,
  licenseNote: z.string().trim().min(1).max(2_000),
}
/**
 * A licença pode chegar vazia do formulário só para o servidor recusar com o motivo próprio
 * (`ASSET_LICENSE_REQUIRED`): nenhum material é guardado sem licença.
 */
export const ReserveActivityMaterialCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    sha256: Sha256Schema,
    mime,
    bytes: z.number().int().min(1).max(ACTIVITY_MATERIAL_MAX_BYTES),
    audience: ActivityMaterialAudienceSchema,
    title: z.string().trim().min(1).max(160),
    licenseRef: licenseFields.licenseRef.nullable(),
    licenseNote: licenseFields.licenseNote.nullable(),
  })
  .readonly()
export const ActivityMaterialRecordSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    sha256: Sha256Schema,
    mime,
    bytes: z.number().int().min(1).max(ACTIVITY_MATERIAL_MAX_BYTES),
    audience: ActivityMaterialAudienceSchema,
    title: z.string().trim().min(1).max(160),
    ...licenseFields,
    state: z.enum(['reserved', 'confirmed']),
    createdAt: InstantSchema,
    confirmedAt: InstantSchema.nullable(),
  })
  .readonly()
export type ActivityMaterialAudience = z.infer<typeof ActivityMaterialAudienceSchema>
export type ReserveActivityMaterialCommand = z.infer<typeof ReserveActivityMaterialCommandSchema>
export type ActivityMaterialRecord = z.infer<typeof ActivityMaterialRecordSchema>

/**
 * Consumidor HMAC do BFF do Admin na borda. Só alcança a confirmação de material (a borda limita
 * por `allowedRouteIds`); o Members confere o mesmo id. Não é papel de usuário.
 */
export const ACTIVITY_MATERIAL_CONFIRM_CONSUMER = 'admin-bff'
