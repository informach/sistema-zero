import { z } from 'zod'
import { ContentRefSchema, Sha256Schema } from '../contracts'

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
export const ActivityFormatSchema = z.enum(['build', 'complete', 'adapt'])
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
