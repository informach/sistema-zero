import { z } from 'zod'

const point = z.strictObject({
  x: z.number().finite().min(0).max(4000),
  y: z.number().finite().min(0).max(4000),
})
const image = z
  .string()
  .max(350_000)
  .regex(
    /^data:image\/(?:png;base64,iVBORw0KGgo|jpeg;base64,\/9j\/|webp;base64,UklGR)[A-Za-z0-9+/=]+$/,
  )
export const PensaBoardNodeSchema = z
  .strictObject({
    id: z.uuid(),
    kind: z.enum(['text', 'drawing', 'image', 'group']),
    x: z.number().finite().min(0).max(4000),
    y: z.number().finite().min(0).max(4000),
    text: z.string().max(4000),
    strokes: z.array(z.array(point).min(1).max(2000)).max(50),
    image: image.nullable(),
    groupId: z.uuid().nullable(),
    labels: z.array(z.string().trim().min(1).max(60)).max(8),
    reference: z
      .url({ protocol: /^https$/ })
      .max(2000)
      .nullable(),
    role: z.enum(['idea', 'question', 'decision', 'alternative']),
    /**
     * A dúvida já respondida (proposta visual do Arquiteto, 11/12/2026). Opcional: ausente = em
     * aberto. Só faz sentido no registro do tipo Dúvida (`question`).
     */
    resolved: z.boolean().optional(),
  })
  .superRefine((node, ctx) => {
    if ((node.kind === 'image') !== (node.image !== null))
      ctx.addIssue({ code: 'custom', message: 'Imagem inválida.' })
    if (node.kind === 'drawing' && !node.strokes.length)
      ctx.addIssue({ code: 'custom', message: 'Desenho sem traços.' })
    if (node.kind !== 'drawing' && node.strokes.length)
      ctx.addIssue({ code: 'custom', message: 'Traços fora do desenho.' })
    if (node.kind === 'group' && node.groupId)
      ctx.addIssue({ code: 'custom', message: 'Um grupo não fica dentro de outro.' })
  })
export const PensaBoardDocumentSchema = z
  .strictObject({
    version: z.literal(1),
    title: z.string().trim().min(1).max(120),
    nodes: z.array(PensaBoardNodeSchema).max(100),
    links: z
      .array(
        z.strictObject({ id: z.uuid(), from: z.uuid(), to: z.uuid(), label: z.string().max(120) }),
      )
      .max(200),
  })
  .superRefine((doc, ctx) => {
    const ids = new Set(doc.nodes.map((node) => node.id))
    const groups = new Set(doc.nodes.filter((node) => node.kind === 'group').map((node) => node.id))
    if (
      ids.size !== doc.nodes.length ||
      new Set(doc.links.map((link) => link.id)).size !== doc.links.length ||
      doc.nodes.some((node) => node.groupId && !groups.has(node.groupId)) ||
      doc.links.some((link) => !ids.has(link.from) || !ids.has(link.to) || link.from === link.to)
    )
      ctx.addIssue({ code: 'custom', message: 'Confira os grupos e as ligações.' })
    if (new TextEncoder().encode(JSON.stringify(doc)).byteLength > 2_000_000)
      ctx.addIssue({ code: 'custom', message: 'Este quadro ficou grande. Use imagens menores.' })
  })
export type PensaBoardDocument = z.infer<typeof PensaBoardDocumentSchema>
export type PensaBoardNode = z.infer<typeof PensaBoardNodeSchema>
export const PensaBoardSaveSchema = z.strictObject({
  requestId: z.uuid(),
  baseRevision: z.number().int().nonnegative(),
  document: PensaBoardDocumentSchema,
})
export type PensaBoardSave = z.infer<typeof PensaBoardSaveSchema>
export const PensaBoardViewSchema = z.strictObject({
  id: z.uuid(),
  revision: z.number().int().positive(),
  updatedAt: z.iso.datetime(),
  document: PensaBoardDocumentSchema,
})
export type PensaBoardView = z.infer<typeof PensaBoardViewSchema>
export const PensaBoardSaveResultSchema = z.strictObject({
  board: PensaBoardViewSchema,
  conflict: z.boolean(),
})
export type PensaBoardSaveResult = z.infer<typeof PensaBoardSaveResultSchema>
export const PensaBoardListSchema = z
  .array(
    z.strictObject({
      id: z.uuid(),
      title: z.string(),
      revision: z.number().int().positive(),
      updatedAt: z.iso.datetime(),
      /**
       * Marco C (C3b): a miniatura desenhada do quadro (`pensaBoardThumb`, gerada e guardada pelo
       * Members ao salvar). Opcional: o quadro salvo antes dela (e o Members de antes) não tem.
       */
      thumb: z.string().max(20_000).nullable().optional(),
    }),
  )
  .max(100)
/** Cursor is only a position; every page still proves the current subject and generation. */
export const PensaBoardCursorSchema = z.strictObject({
  updatedAt: z.iso.datetime({ precision: 6 }),
  id: z.uuid(),
})
export type PensaBoardCursor = z.infer<typeof PensaBoardCursorSchema>
export const PensaBoardPageRequestSchema = z.strictObject({
  after: PensaBoardCursorSchema.optional(),
  limit: z.number().int().min(1).max(100).default(24),
})
export type PensaBoardPageRequest = z.infer<typeof PensaBoardPageRequestSchema>
export const PensaBoardPageSchema = z.strictObject({
  items: PensaBoardListSchema.max(100),
  nextCursor: PensaBoardCursorSchema.nullable(),
})
export type PensaBoardPage = z.infer<typeof PensaBoardPageSchema>
/** Existing callers without page=1 retain the array response. */
export const PensaBoardListQuerySchema = z
  .strictObject({
    page: z.literal('1').optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    // URLSearchParams supplies text; Elysia may already decode JSON query values.
    // Both paths converge on the same strict cursor, without accepting arbitrary objects.
    after: z
      .union([
        PensaBoardCursorSchema,
        z
          .string()
          .max(512)
          .transform((raw, ctx) => {
            try {
              return JSON.parse(raw) as unknown
            } catch {
              ctx.addIssue({ code: 'custom', message: 'Cursor do quadro inválido.' })
              return z.NEVER
            }
          })
          .pipe(PensaBoardCursorSchema),
      ])
      .optional(),
  })
  .superRefine((value, ctx) => {
    if (!value.page && (value.limit !== undefined || value.after !== undefined))
      ctx.addIssue({ code: 'custom', message: 'A posição exige uma consulta paginada.' })
  })

export const PensaBoardHistorySchema = z
  .array(
    z.strictObject({
      id: z.uuid(),
      revision: z.number().int().positive(),
      updatedAt: z.iso.datetime(),
      title: z.string(),
      nodeCount: z.number().int().nonnegative(),
      linkCount: z.number().int().nonnegative(),
    }),
  )
  .max(20)
export type PensaBoardHistory = z.infer<typeof PensaBoardHistorySchema>
export const PensaBoardHelpRequestSchema = z.strictObject({
  requestId: z.uuid(),
  nodeId: z.uuid(),
  revision: z.number().int().positive(),
  question: z.string().trim().min(1).max(1000),
})
export const PensaBoardHelpSchema = z.strictObject({
  suggestion: z.string().trim().min(1).max(2000),
})
export function emptyPensaBoard(): PensaBoardDocument {
  return { version: 1, title: 'Minha ideia', nodes: [], links: [] }
}
export function pensaBoardNode(kind: PensaBoardNode['kind'], x = 60, y = 60): PensaBoardNode {
  return {
    id: crypto.randomUUID(),
    kind,
    x,
    y,
    text: '',
    strokes: [],
    image: null,
    groupId: null,
    labels: [],
    reference: null,
    role: 'idea',
  }
}

/** Uma dúvida em aberto num quadro do Pensa (o "Para retomar" e o "Dúvidas em aberto"). */
export const PensaOpenQuestionSchema = z.strictObject({
  boardId: z.uuid(),
  boardTitle: z.string().max(120),
  nodeId: z.uuid(),
  text: z.string().max(4000),
  updatedAt: z.iso.datetime(),
})
export type PensaOpenQuestion = z.infer<typeof PensaOpenQuestionSchema>
export const PENSA_OPEN_QUESTIONS_MAX = 20

/**
 * As dúvidas em aberto dos quadros: os registros do tipo Dúvida com texto e sem `resolved`, dos
 * quadros mais recentes para os mais antigos, no máximo 20.
 */
export function pensaOpenQuestions(
  boards: ReadonlyArray<{
    id: string
    title: string
    updatedAt: string
    nodes: ReadonlyArray<{ id?: unknown; role?: unknown; text?: unknown; resolved?: unknown }>
  }>,
): PensaOpenQuestion[] {
  return [...boards]
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .flatMap((board) =>
      board.nodes.flatMap((node) =>
        node.role === 'question' &&
        node.resolved !== true &&
        typeof node.id === 'string' &&
        typeof node.text === 'string' &&
        node.text.trim()
          ? [
              {
                boardId: board.id,
                boardTitle: board.title,
                nodeId: node.id,
                text: node.text.trim().slice(0, 4000),
                updatedAt: board.updatedAt,
              },
            ]
          : [],
      ),
    )
    .slice(0, PENSA_OPEN_QUESTIONS_MAX)
}
