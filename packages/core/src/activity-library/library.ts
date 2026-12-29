import { z } from 'zod'
import { ContentRefSchema, InstantSchema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { TrailBadgeSchema } from '../trail-badge'
import { ActivityLibrarySlugSchema } from './materials'

export const ACTIVITY_LIBRARY_STATES = ['draft', 'published', 'archived'] as const
export const ActivityLibraryStateSchema = z.enum(ACTIVITY_LIBRARY_STATES)
const libraryTitle = z.string().trim().min(3).max(120)
const libraryDescription = z.string().trim().max(2_000)
/**
 * O que a criança lê no lugar do nome interno: o nome, o convite e a etiqueta pequena (a matéria e a
 * ordem, como "Matemática · 1 de 3"). `title` e `description` continuam sendo da equipe. Sem
 * apresentação, a tela da criança cai no nome interno.
 */
export const LibraryLearnerPresentationSchema = z
  .strictObject({
    title: z.string().trim().min(3).max(60),
    invitation: z.string().trim().min(3).max(160),
    label: z.string().trim().min(3).max(60),
  })
  .readonly()
/**
 * Política editorial da biblioteca. `curriculumFramework` (ex.: `BNCC`) exige, na publicação de
 * cada atividade, ao menos uma referência curricular daquele marco; `null` não exige nenhuma.
 */
const libraryFields = {
  title: libraryTitle,
  description: libraryDescription,
  learner: LibraryLearnerPresentationSchema.nullable().optional(),
  trailBadge: TrailBadgeSchema,
  curriculumFramework: ContentRefSchema.nullable(),
}
export const ActivityLibraryViewSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    slug: ActivityLibrarySlugSchema,
    ...libraryFields,
    state: ActivityLibraryStateSchema,
    version: VersionSchema,
    publishedAt: InstantSchema.nullable(),
    /** Atividades com revisão vigente e não retirada: é o que a venda entrega hoje. */
    publishedActivityCount: z.number().int().min(0),
    activityCount: z.number().int().min(0),
    updatedAt: InstantSchema,
  })
  .readonly()
/** O slug é imutável: ofertas e compras congelam o slug, e trocar quebraria o que foi vendido. */
export const CreateActivityLibraryCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    slug: ActivityLibrarySlugSchema,
    ...libraryFields,
  })
  .readonly()
export const UpdateActivityLibraryCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    libraryId: IdentityUuidSchema,
    expectedVersion: VersionSchema,
    ...libraryFields,
  })
  .readonly()
/**
 * Publicar exige ao menos uma atividade com revisão vigente e não retirada (conferido no
 * servidor, `LIBRARY_NOT_PUBLISHABLE`). Arquivar tira a biblioteca da venda nova; quem já tem
 * acesso continua lendo as revisões fixadas.
 */
export const ChangeActivityLibraryStateCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    libraryId: IdentityUuidSchema,
    expectedVersion: VersionSchema,
    action: z.enum(['publish', 'archive']),
  })
  .readonly()
/** Consulta S2S da venda: só biblioteca publicada devolve id. */
export const PublishedActivityLibraryQuerySchema = z
  .strictObject({ slug: ActivityLibrarySlugSchema })
  .readonly()
export const PublishedActivityLibraryAnswerSchema = z
  .strictObject({ slug: ActivityLibrarySlugSchema, libraryId: IdentityUuidSchema.nullable() })
  .readonly()
export type LibraryLearnerPresentation = z.infer<typeof LibraryLearnerPresentationSchema>
export type ActivityLibraryState = z.infer<typeof ActivityLibraryStateSchema>
export type ActivityLibraryView = z.infer<typeof ActivityLibraryViewSchema>
export type ActivityLibraryPolicy = Pick<ActivityLibraryView, 'curriculumFramework'>
export type CreateActivityLibraryCommand = z.infer<typeof CreateActivityLibraryCommandSchema>
export type UpdateActivityLibraryCommand = z.infer<typeof UpdateActivityLibraryCommandSchema>
export type ChangeActivityLibraryStateCommand = z.infer<
  typeof ChangeActivityLibraryStateCommandSchema
>
export type PublishedActivityLibraryAnswer = z.infer<typeof PublishedActivityLibraryAnswerSchema>
