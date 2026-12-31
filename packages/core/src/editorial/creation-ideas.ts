import { z } from 'zod'

export const ideaGroups = {
  pessoal: 'Para mim',
  rotina: 'Para a rotina',
  juntos: 'Para fazer juntos',
} as const
export const ideaTools = {
  pensa: 'Pensa',
  pinta: 'Pinta',
  molda: 'Molda',
  estudio: 'Estúdio',
  sonora: 'Sonora',
} as const
export const ideaArt = {
  mapa: '/entrada/71001c507c76fc2c.svg',
  chave: '/entrada/40a17f65ba556395.svg',
  rotina: '/entrada/2afe5a1e78386536.svg',
} as const
export const originalIdeaIds = [
  'projeto',
  'rotina',
  'vivi',
  'helena',
  'juntos',
  'casa',
  'musica',
] as const
const line = (size: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(size)
    .regex(/^[^\r\n\u2014]+$/)
const steps = z.array(line(300)).length(3)
export const creationIdeaSchema = z.strictObject({
  grupo: z.enum(['pessoal', 'rotina', 'juntos']),
  ferramenta: z.enum(['pensa', 'pinta', 'molda', 'estudio', 'sonora']),
  titulo: line(90),
  texto: line(350),
  passos: steps,
  convite: line(220),
  material: line(60),
  papel: steps.nullable(),
  imagem: z.enum(['mapa', 'chave', 'rotina']).nullable(),
  curso: z.enum(['vivi', 'helena']).nullable(),
})
const publication = z
  .strictObject({
    ideia: creationIdeaSchema,
    estado: z.enum(['rascunho', 'publicada', 'arquivada']),
    inicio: z.iso.datetime(),
    fim: z.iso.datetime().nullable(),
  })
  .refine((x) => !x.fim || Date.parse(x.fim) > Date.parse(x.inicio), {
    message: 'O fim precisa ser depois do início.',
  })
const id = z.union([z.enum(originalIdeaIds), z.uuid()])
export const saveCreationIdeaSchema = publication
  .safeExtend({
    id: id.nullable(),
    versao: z.number().int().nonnegative(),
  })
  .refine((x) => (x.id === null ? x.versao === 0 : x.versao > 0))
export const adminIdeaSchema = publication.safeExtend({
  id,
  versao: z.number().int().positive(),
  atualizada: z.iso.datetime(),
})
export const activeIdeaSchema = creationIdeaSchema.extend({ id })
export type AdminIdea = z.infer<typeof adminIdeaSchema>
export type ActiveIdea = z.infer<typeof activeIdeaSchema>
export type IdeaWrite = z.infer<typeof saveCreationIdeaSchema>
export function ideaStatus(i: Pick<AdminIdea, 'inicio' | 'fim' | 'estado'>, now: number) {
  if (i.estado !== 'publicada') return i.estado
  if (Date.parse(i.inicio) > now) return 'agendada'
  if (i.fim && Date.parse(i.fim) <= now) return 'encerrada'
  return 'publicada'
}
// A segunda-feira começa às 03:00 UTC em Brasília. A ordem fica estável durante a semana.
// Uma publicação nova ganha a primeira posição da categoria até a próxima segunda.
export function activeIdeas(items: AdminIdea[], now: number): ActiveIdea[] {
  const week = 7 * 86400000
  const epoch = Date.UTC(1970, 0, 5, 3)
  const index = Math.floor((now - epoch) / week)
  const active = items
    .filter((i) => ideaStatus(i, now) === 'publicada')
    .sort((a, b) => Date.parse(b.inicio) - Date.parse(a.inicio) || a.id.localeCompare(b.id))
  return Object.keys(ideaGroups).flatMap((group) => {
    const list = active.filter((i) => i.ideia.grupo === group)
    if (!list.length) return []
    const start = Math.floor((Date.parse(list[0]!.inicio) - epoch) / week)
    const pos = (index - start) % list.length
    return [...list.slice(pos), ...list.slice(0, pos)].map(({ id, ideia }) => ({ id, ...ideia }))
  })
}
