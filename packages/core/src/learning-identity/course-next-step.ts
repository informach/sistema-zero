import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

/**
 * O próximo passo do adulto num curso (redesenho do Família pelo perfil Realizador, 12/12/2026):
 * uma frase curta que a própria pessoa anota ao parar a aula ("Parar e anotar onde parei") ou no
 * fim dela ("Leve uma ideia para casa"), para retomar depois de uma pausa. Guia de Perfis
 * Pedagógicos, Realizador: pausas, repetição e retomada, com o próximo passo registrado.
 * É privado: só a conta que escreveu lê. Uma frase por curso; anotar de novo troca a anterior.
 *
 * Mesa da família, lote 4 (16/12/2026): a anotação tem tipo. `onde_parei` ("Parar e anotar onde
 * parei") é a frase de sempre (as rotas antigas, sem `kind`, falam só dela); `ideia` ("Leve uma
 * ideia para casa") é UMA por curso, guardada à parte, e pode ser marcada como feita (`doneAt`).
 */
export const COURSE_NEXT_STEP_MAX = 280

export const COURSE_NEXT_STEP_KINDS = ['onde_parei', 'ideia'] as const
export const CourseNextStepKindSchema = z.enum(COURSE_NEXT_STEP_KINDS)
export type CourseNextStepKind = z.infer<typeof CourseNextStepKindSchema>

/** Quantas anotações de cada tipo a lista da pessoa traz (as mais recentes primeiro). */
export const COURSE_NEXT_STEPS_LIMIT = 200

/** Espaços colapsados e aparados; vazio vira `null` (apagar a frase). */
const NextStepText = z
  .string()
  .max(COURSE_NEXT_STEP_MAX * 2)
  .transform((value) => value.replace(/\s+/g, ' ').trim())
  .pipe(z.string().max(COURSE_NEXT_STEP_MAX))
  .transform((value) => value || null)

export const CourseNextStepViewSchema = z
  .strictObject({
    text: z.string().min(1).max(COURSE_NEXT_STEP_MAX),
    /** A aula em que a frase foi anotada (para voltar a ela). */
    lessonId: IdentityUuidSchema.nullable(),
    /** Veio falada (falar em vez de escrever). */
    spoken: z.boolean(),
    updatedAt: InstantSchema,
    /**
     * Lote 4, OPCIONAIS: só vêm quando o pedido falou de tipo (`PUT` com `kind`, marcar a ideia).
     * A leitura antiga do curso continua sem eles (o Família de antes é estrito).
     */
    kind: CourseNextStepKindSchema.optional(),
    /** A ideia marcada como feita; `null` = ainda por fazer. Sempre `null` no `onde_parei`. */
    doneAt: InstantSchema.nullable().optional(),
  })
  .readonly()
export type CourseNextStepView = z.infer<typeof CourseNextStepViewSchema>

export const CourseNextStepResponseSchema = z
  .strictObject({ nextStep: CourseNextStepViewSchema.nullable() })
  .readonly()
export type CourseNextStepResponse = z.infer<typeof CourseNextStepResponseSchema>

/**
 * `PUT …/next-step`: grava (ou troca) a frase do curso. `text` vazio apaga. Sem `kind` é o
 * `onde_parei` (o Família de antes); `kind: 'ideia'` grava a ideia para casa e a devolve por fazer.
 * ⚠️ O members anterior ao lote 4 recusa `kind` (corpo estrito): mande só quando for `ideia`.
 */
export const PutCourseNextStepBodySchema = z.strictObject({
  text: NextStepText,
  lessonId: IdentityUuidSchema.nullable(),
  spoken: z.boolean().default(false),
  kind: CourseNextStepKindSchema.optional(),
})
export type PutCourseNextStepBody = z.infer<typeof PutCourseNextStepBodySchema>

/** `PATCH …/next-step/idea`: marca a ideia para casa como feita (`true`) ou desfaz (`false`). */
export const MarkCourseIdeaDoneBodySchema = z.strictObject({ done: z.boolean() })
export type MarkCourseIdeaDoneBody = z.infer<typeof MarkCourseIdeaDoneBodySchema>

/**
 * Uma anotação da lista da pessoa (`GET /members/courses/next-steps`, "Onde parei" do Seu
 * percurso): o curso, a aula quando houver (número contado nas aulas publicadas, em ordem de
 * módulo e aula; `null` se a aula saiu do ar) e o texto.
 */
export const CourseNextStepEntrySchema = z
  .strictObject({
    kind: CourseNextStepKindSchema,
    courseId: IdentityUuidSchema,
    courseSlug: z.string().min(1),
    courseTitle: z.string(),
    lessonId: IdentityUuidSchema.nullable(),
    lessonNumber: z.number().int().min(1).nullable(),
    lessonTitle: z.string().nullable(),
    text: z.string().min(1).max(COURSE_NEXT_STEP_MAX),
    spoken: z.boolean(),
    updatedAt: InstantSchema,
    doneAt: InstantSchema.nullable(),
  })
  .refine((entry) => entry.kind === 'ideia' || entry.doneAt === null, {
    message: 'Só a ideia para casa é marcada como feita.',
  })
  .readonly()
export type CourseNextStepEntry = z.infer<typeof CourseNextStepEntrySchema>

/** A lista inteira da pessoa: as mais recentes primeiro, até o limite de cada tipo. */
export const CourseNextStepsResponseSchema = z
  .strictObject({
    nextSteps: z.array(CourseNextStepEntrySchema).max(COURSE_NEXT_STEPS_LIMIT * 2),
  })
  .readonly()
export type CourseNextStepsResponse = z.infer<typeof CourseNextStepsResponseSchema>
