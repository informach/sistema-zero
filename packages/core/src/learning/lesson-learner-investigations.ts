import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

/**
 * O diário de testes do Inventor na conta (proposta visual de 11/12/2026, pranchas P5 a P7 e P13):
 * cada teste da investigação da aula (o caso que falha, o que esperava, a hipótese com Sei, Suponho
 * ou Vou verificar, a mudança e o resultado da verificação). Um registro por teste, várias por
 * parte; o id vem da tela (gravar de novo o mesmo id troca o registro).
 */
export const LESSON_INVESTIGATION_LABELS = ['sei', 'suponho', 'vou-verificar'] as const
export const LessonInvestigationLabelSchema = z.enum(LESSON_INVESTIGATION_LABELS)
export type LessonInvestigationLabel = z.infer<typeof LessonInvestigationLabelSchema>

export const LESSON_INVESTIGATION_STATES = ['aberta', 'confirmada', 'ainda-nao'] as const
export const LessonInvestigationStateSchema = z.enum(LESSON_INVESTIGATION_STATES)
export type LessonInvestigationState = z.infer<typeof LessonInvestigationStateSchema>

/** O limite de cada campo (o mesmo da tela). */
export const LESSON_INVESTIGATION_TEXT_MAX = 280
/** Quantos testes um perfil guarda: passou disso, os mais antigos saem. */
export const LESSON_INVESTIGATIONS_PER_PROFILE_MAX = 500
/** Quantos testes a leitura do perfil todo (Início e Meu espaço) traz. */
export const LESSON_INVESTIGATIONS_RECENT_LIMIT = 60
/** Quantos testes o acompanhamento do responsável mostra. */
export const PARENT_LESSON_INVESTIGATIONS_LIMIT = 12

const campo = z.string().trim().max(LESSON_INVESTIGATION_TEXT_MAX)
const hipotese = z.string().trim().min(1).max(LESSON_INVESTIGATION_TEXT_MAX)

/** O que a tela manda para gravar um teste (o id vai no caminho). */
export const LessonInvestigationInputSchema = z.strictObject({
  sectionId: IdentityUuidSchema.nullable().default(null),
  caso: campo,
  esperava: campo,
  hipotese,
  rotulo: LessonInvestigationLabelSchema,
  mudanca: campo,
  resultado: campo,
  estado: LessonInvestigationStateSchema,
  /** A hipótese veio da fala transcrita. */
  spoken: z.boolean().default(false),
  /** Quando o teste começou (o do aparelho, na subida); ausente = agora. */
  createdAt: InstantSchema.optional(),
})
export type LessonInvestigationInput = z.infer<typeof LessonInvestigationInputSchema>

/** Um teste como a criança lê. */
export const LessonInvestigationSchema = z.strictObject({
  id: IdentityUuidSchema,
  lessonId: IdentityUuidSchema,
  sectionId: IdentityUuidSchema.nullable(),
  caso: campo,
  esperava: campo,
  hipotese,
  rotulo: LessonInvestigationLabelSchema,
  mudanca: campo,
  resultado: campo,
  estado: LessonInvestigationStateSchema,
  spoken: z.boolean(),
  createdAt: InstantSchema,
  updatedAt: InstantSchema,
})
export type LessonInvestigation = z.infer<typeof LessonInvestigationSchema>

/** Os testes da criança numa aula. */
export const LessonInvestigationsSchema = z.strictObject({
  lessonId: IdentityUuidSchema,
  investigations: z
    .array(LessonInvestigationSchema)
    .max(LESSON_INVESTIGATIONS_PER_PROFILE_MAX)
    .readonly(),
})
export type LessonInvestigations = z.infer<typeof LessonInvestigationsSchema>

/** A resposta da gravação: o teste como ficou na conta. */
export const LessonInvestigationSavedSchema = z.strictObject({
  investigation: LessonInvestigationSchema,
})

/** Os testes recentes do perfil todo, com a aula (Início e Meu espaço) e os números do diário. */
export const RecentLessonInvestigationsSchema = z.strictObject({
  investigations: z
    .array(
      LessonInvestigationSchema.extend({
        lessonTitle: z.string().min(1).max(300),
        courseSlug: z.string().min(1).max(200).nullable(),
      }),
    )
    .max(LESSON_INVESTIGATIONS_RECENT_LIMIT)
    .readonly(),
  /** Todos os testes guardados e quantos confirmaram a hipótese. */
  totals: z.strictObject({
    testes: z.number().int().nonnegative(),
    confirmadas: z.number().int().nonnegative(),
  }),
})
export type RecentLessonInvestigations = z.infer<typeof RecentLessonInvestigationsSchema>

/** O que o responsável vê no acompanhamento: os testes recentes, com a aula e a parte. */
export const ParentLessonInvestigationsSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  investigations: z
    .array(
      z.strictObject({
        lessonId: IdentityUuidSchema,
        lessonTitle: z.string().min(1).max(300),
        courseTitle: z.string().min(1).max(300),
        sectionTitle: z.string().min(1).max(300).nullable(),
        caso: campo,
        hipotese,
        rotulo: LessonInvestigationLabelSchema,
        resultado: campo,
        estado: LessonInvestigationStateSchema,
        updatedAt: InstantSchema,
      }),
    )
    .max(PARENT_LESSON_INVESTIGATIONS_LIMIT)
    .readonly(),
})
export type ParentLessonInvestigations = z.infer<typeof ParentLessonInvestigationsSchema>
