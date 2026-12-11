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
    }),
  )
  .max(100)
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
