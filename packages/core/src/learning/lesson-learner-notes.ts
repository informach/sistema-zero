import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

/**
 * O que a criança escreve ou fala na aula e fica guardado na conta (11/12/2026):
 * - `reflexao`: o "Conte o que você mudou" do fim da aula do Explorador (a aula toda);
 * - `previsao`: o "Antes de rodar" de cada parte do Construtor (uma por parte);
 * - `aprendi`: o "O que você aprendeu a fazer?" do fim da aula do Construtor (a aula toda).
 * - `aprendi_sei`, `aprendi_suponho` e `aprendi_verificar`: o "Conte o que você aprendeu" do fim da
 *   aula do Inventor, em três partes (a aula toda).
 * Um registro por perfil, aula, parte e tipo: gravar de novo troca o texto.
 */
export const LESSON_LEARNER_NOTE_KINDS = [
  'reflexao',
  'previsao',
  'aprendi',
  // O "Conte o que você aprendeu" do Inventor, em três partes (a aula toda; prancha P7).
  'aprendi_sei',
  'aprendi_suponho',
  'aprendi_verificar',
] as const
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

/**
 * O DESENHO como resposta (11/12/2026, Explorador, prancha P7 "Conte o que você mudou": gravar a
 * voz, desenhar ou escolher uma frase). Fica na conta da criança, fora do texto: uma imagem PNG
 * pequena no bucket privado das criações, na pasta do perfil (`creations/<perfil>/`, a mesma que a
 * exclusão do perfil e a purga da conta varrem), e uma linha por perfil, aula e tipo em
 * `members.lesson_learner_drawings`. O navegador nunca vê a chave: o BFF troca por um link curto.
 */
export const LESSON_LEARNER_DRAWING_KINDS = ['reflexao'] as const
export const LessonLearnerDrawingKindSchema = z.enum(LESSON_LEARNER_DRAWING_KINDS)
export type LessonLearnerDrawingKind = z.infer<typeof LessonLearnerDrawingKindSchema>

/** O tamanho do quadro (e o teto do que o servidor guarda, depois de refazer a imagem). */
export const LESSON_LEARNER_DRAWING_WIDTH = 640
export const LESSON_LEARNER_DRAWING_HEIGHT = 400
/** O teto do arquivo que o navegador manda (PNG do quadro). */
export const LESSON_LEARNER_DRAWING_MAX_INPUT_BYTES = 512 * 1024
/** O teto do arquivo guardado (o PNG refeito pelo servidor). */
export const LESSON_LEARNER_DRAWING_MAX_BYTES = 256 * 1024

const DRAWING_FOLDER = 'aula-desenhos'
const drawingKeyPattern =
  /^creations\/([0-9a-f-]{36})\/aula-desenhos\/([0-9a-f-]{36})\/([0-9a-f-]{36})\.png$/

/** A chave do desenho: na pasta do perfil, por aula, com um id novo a cada envio. */
export function lessonLearnerDrawingKey(profileId: string, lessonId: string, objectId: string) {
  return `creations/${profileId.toLowerCase()}/${DRAWING_FOLDER}/${lessonId.toLowerCase()}/${objectId.toLowerCase()}.png`
}

/** A chave é de um desenho deste perfil nesta aula (o Members só aceita a dele). */
export function isLessonLearnerDrawingKey(key: string, profileId: string, lessonId: string) {
  const match = drawingKeyPattern.exec(key)
  return (
    match !== null &&
    match[1] === profileId.toLowerCase() &&
    match[2] === lessonId.toLowerCase() &&
    IdentityUuidSchema.safeParse(match[3]).success
  )
}

const drawingKey = z.string().max(300).regex(drawingKeyPattern)
const drawingWidth = z.number().int().min(1).max(LESSON_LEARNER_DRAWING_WIDTH)
const drawingHeight = z.number().int().min(1).max(LESSON_LEARNER_DRAWING_HEIGHT)
const drawingBytes = z.number().int().min(1).max(LESSON_LEARNER_DRAWING_MAX_BYTES)

/** O que o BFF manda ao Members depois de guardar o arquivo: a chave e as medidas. */
export const LessonLearnerDrawingCommitSchema = z.strictObject({
  kind: LessonLearnerDrawingKindSchema,
  key: drawingKey,
  width: drawingWidth,
  height: drawingHeight,
  bytes: drawingBytes,
})
export type LessonLearnerDrawingCommit = z.infer<typeof LessonLearnerDrawingCommitSchema>

/** O desenho como o Members guarda (só entre o Members e o BFF: leva a chave). */
export const LessonLearnerDrawingStoredSchema = z.strictObject({
  kind: LessonLearnerDrawingKindSchema,
  key: drawingKey,
  width: drawingWidth,
  height: drawingHeight,
  bytes: drawingBytes,
  updatedAt: InstantSchema,
})
export type LessonLearnerDrawingStored = z.infer<typeof LessonLearnerDrawingStoredSchema>

/** A leitura do desenho da aula (Members → BFF). */
export const LessonLearnerDrawingReadSchema = z.strictObject({
  lessonId: IdentityUuidSchema,
  drawing: LessonLearnerDrawingStoredSchema.nullable(),
})
/** A gravação (Members → BFF): o desenho como ficou e a chave do anterior, para o BFF apagar. */
export const LessonLearnerDrawingSavedSchema = z.strictObject({
  drawing: LessonLearnerDrawingStoredSchema,
  replacedKey: drawingKey.nullable(),
})

/** O desenho como a tela vê: um link curto no lugar da chave. */
export const LessonLearnerDrawingViewSchema = z.strictObject({
  kind: LessonLearnerDrawingKindSchema,
  url: z.url({ protocol: /^https?$/ }).max(4096),
  width: drawingWidth,
  height: drawingHeight,
  updatedAt: InstantSchema,
})
export type LessonLearnerDrawingView = z.infer<typeof LessonLearnerDrawingViewSchema>
/** A resposta do BFF da aula (ler e gravar). */
export const LessonLearnerDrawingResponseSchema = z.strictObject({
  lessonId: IdentityUuidSchema,
  drawing: LessonLearnerDrawingViewSchema.nullable(),
})
export type LessonLearnerDrawingResponse = z.infer<typeof LessonLearnerDrawingResponseSchema>

const parentDrawingFields = {
  lessonId: IdentityUuidSchema,
  lessonTitle: z.string().min(1).max(300),
  courseTitle: z.string().min(1).max(300),
  kind: LessonLearnerDrawingKindSchema,
  width: drawingWidth,
  height: drawingHeight,
  updatedAt: InstantSchema,
}
/** Os desenhos recentes no acompanhamento do responsável (Members → BFF, com a chave). */
export const ParentLessonDrawingsStoredSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  drawings: z
    .array(z.strictObject({ ...parentDrawingFields, key: drawingKey }))
    .max(PARENT_LESSON_NOTES_LIMIT)
    .readonly(),
})
/** Os desenhos recentes como o cartão do Família vê (com o link curto). */
export const ParentLessonDrawingsSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  drawings: z
    .array(
      z.strictObject({ ...parentDrawingFields, url: z.url({ protocol: /^https?$/ }).max(4096) }),
    )
    .max(PARENT_LESSON_NOTES_LIMIT)
    .readonly(),
})
export type ParentLessonDrawings = z.infer<typeof ParentLessonDrawingsSchema>
