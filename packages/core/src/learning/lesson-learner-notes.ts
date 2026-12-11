import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

/**
 * O que a criança escreve ou fala na aula e fica guardado na conta (11/12/2026):
 * - `reflexao`: o "Conte o que você mudou" do fim da aula do Explorador (a aula toda);
 * - `previsao`: o "Antes de rodar" de cada parte do Construtor (uma por parte);
 * - `aprendi`: o "O que você aprendeu a fazer?" do fim da aula do Construtor (a aula toda).
 * Um registro por perfil, aula, parte e tipo: gravar de novo troca o texto.
 */
export const LESSON_LEARNER_NOTE_KINDS = ['reflexao', 'previsao', 'aprendi'] as const
export const LessonLearnerNoteKindSchema = z.enum(LESSON_LEARNER_NOTE_KINDS)
export type LessonLearnerNoteKind = z.infer<typeof LessonLearnerNoteKindSchema>

/** O limite do texto da criança (o mesmo do campo na tela). */
export const LESSON_LEARNER_NOTE_MAX = 280

/** Só a previsão é de uma parte; a reflexão e o "aprendi" são da aula toda. */
export function lessonLearnerNoteNeedsSection(kind: LessonLearnerNoteKind) {
  return kind === 'previsao'
}

const noteText = z.string().trim().min(1).max(LESSON_LEARNER_NOTE_MAX)

/** O que a tela manda para gravar um registro. */
export const LessonLearnerNoteInputSchema = z
  .strictObject({
    kind: LessonLearnerNoteKindSchema,
    sectionId: IdentityUuidSchema.nullable().default(null),
    text: noteText,
    /** O texto veio da fala transcrita (o botão "Falar"). */
    spoken: z.boolean().default(false),
  })
  .superRefine((input, ctx) => {
    if (lessonLearnerNoteNeedsSection(input.kind) !== (input.sectionId !== null))
      ctx.addIssue({
        code: 'custom',
        path: ['sectionId'],
        message: 'A previsão é de uma parte; a reflexão e o "aprendi" são da aula toda.',
      })
  })
export type LessonLearnerNoteInput = z.infer<typeof LessonLearnerNoteInputSchema>

/** Um registro como a aula da criança lê. */
export const LessonLearnerNoteSchema = z.strictObject({
  kind: LessonLearnerNoteKindSchema,
  sectionId: IdentityUuidSchema.nullable(),
  text: noteText,
  spoken: z.boolean(),
  updatedAt: InstantSchema,
})
export type LessonLearnerNote = z.infer<typeof LessonLearnerNoteSchema>

/** Os registros da criança numa aula (no máximo um por parte e tipo). */
export const LessonLearnerNotesSchema = z.strictObject({
  lessonId: IdentityUuidSchema,
  notes: z.array(LessonLearnerNoteSchema).max(200).readonly(),
})
export type LessonLearnerNotes = z.infer<typeof LessonLearnerNotesSchema>

/** A resposta da gravação: o registro como ficou na conta. */
export const LessonLearnerNoteSavedSchema = z.strictObject({ note: LessonLearnerNoteSchema })

/** Quantos registros recentes o acompanhamento do responsável mostra. */
export const PARENT_LESSON_NOTES_LIMIT = 12

/** O que o responsável vê no acompanhamento: os registros recentes, com a aula e a parte. */
export const ParentLessonNotesSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  notes: z
    .array(
      z.strictObject({
        lessonId: IdentityUuidSchema,
        lessonTitle: z.string().min(1).max(300),
        courseTitle: z.string().min(1).max(300),
        sectionTitle: z.string().min(1).max(300).nullable(),
        kind: LessonLearnerNoteKindSchema,
        text: noteText,
        spoken: z.boolean(),
        updatedAt: InstantSchema,
      }),
    )
    .max(PARENT_LESSON_NOTES_LIMIT)
    .readonly(),
})
export type ParentLessonNotes = z.infer<typeof ParentLessonNotesSchema>
