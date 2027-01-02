import { z } from 'zod'
import { marked } from './diary'
import {
  ABRACO,
  AJUDOU,
  ANTES,
  CERTO,
  CORPO,
  DEPOIS,
  FEZ,
  FIGURAS,
  MOTIVOS,
  PEDIDO,
  TAMANHOS,
  TEMPO,
} from './texts'

const keys = <T extends object>(v: T) => z.enum(Object.keys(v) as (keyof T & string)[])
const picks = <T extends object>(v: T, alone?: string) =>
  z
    .array(keys(v))
    .max(Object.keys(v).length)
    .refine(
      (xs) =>
        new Set(xs).size === xs.length &&
        (!alone || xs.length <= 1 || !xs.some((x) => x === alone)),
    )
const text = z.string().trim().max(120)
const list = z.array(text.min(1)).max(10)
const size = z.int().refine((n) => TAMANHOS.includes(n))
const figure = z.union([z.uuid(), keys(FIGURAS)])
const assembly = z.discriminatedUnion('mode', [
  z.strictObject({
    mode: z.literal('stop'),
    now: figure,
    next: figure,
    minutes: z.int().min(1).max(60),
    stop: z.int().min(0).max(15),
    benefit: z.int().min(0).max(15).optional(),
  }),
  z.strictObject({ mode: z.literal('day'), figures: z.array(figure).min(2).max(3) }),
  z.strictObject({ mode: z.literal('wait'), figure, seconds: size }),
])
const entry = z
  .strictObject({
    id: z.uuid(),
    date: z.iso.date(),
    time: z.iso.time({ precision: -1 }),
    place: text,
    body: picks(CORPO, 'bem'),
    before: picks(ANTES),
    action: picks(FEZ),
    after: picks(DEPOIS, 'nada'),
    help: picks(AJUDOU),
    duration: z.enum(['', ...TEMPO]),
    note: z.string().trim().max(500),
    success: keys(CERTO).optional(),
  })
  .refine(marked)
const contact = z.strictObject({
  name: text.min(1),
  phone: z
    .string()
    .regex(/^[+0-9() .-]{3,30}$/)
    .refine((v) => v.replace(/\D/g, '').length >= 3),
  primary: z.boolean(),
})
const agreement = z.strictObject({
  signs: list,
  help: list,
  hug: keys(ABRACO).optional(),
  method: keys(PEDIDO).optional(),
  request: text.optional(),
  detail: text.optional(),
  phrase: text.optional(),
  avoid: text.optional(),
  contacts: z
    .array(contact)
    .max(4)
    .refine((xs) => !xs.length || xs.filter((x) => x.primary).length === 1),
})
const common = { action: z.literal('crisis'), child: z.uuid(), revision: z.uuid().nullable() }
const basic = [
  z.strictObject({ op: z.literal('read') }),
  z.strictObject({ op: z.literal('person'), person: z.string().regex(/^[mftu][123]$/) }),
  z.strictObject({ op: z.literal('erase') }),
] as const
const diary = z.discriminatedUnion('op', [
  ...basic,
  z.strictObject({ op: z.literal('save'), entry }),
  z.strictObject({ op: z.literal('delete'), id: z.uuid() }),
  z.strictObject({
    op: z.literal('trial'),
    clue: z.union([keys(CORPO).exclude(['bem', 'dor']), keys(ANTES)]),
    text: z.string().trim().min(1).max(500),
    remind: z.boolean(),
  }),
  z.strictObject({ op: z.literal('answer'), answer: z.enum(['yes', 'no', 'skip']) }),
  z.strictObject({ op: z.literal('stopTrial') }),
  z.strictObject({ op: z.literal('appointment') }),
])
const routine = z.discriminatedUnion('op', [
  ...basic,
  z.strictObject({ op: z.literal('start'), assembly }),
  z.strictObject({ op: z.literal('next') }),
  z.strictObject({
    op: z.literal('switch'),
    index: z.int().min(0).max(2),
    to: figure,
    reason: keys(MOTIVOS),
  }),
  z.strictObject({ op: z.literal('feedback'), feedback: z.enum(['hard', 'same', 'easy']) }),
  z.strictObject({ op: z.literal('finish') }),
  z.strictObject({ op: z.literal('close') }),
])
const care = z.discriminatedUnion('op', [
  ...basic,
  z.strictObject({ op: z.literal('agreement'), agreement }),
  z.strictObject({ op: z.literal('evening') }),
  z.strictObject({ op: z.literal('share') }),
  z.strictObject({ op: z.literal('revoke') }),
])
export const crisisCommand = z.discriminatedUnion('tool', [
  z.strictObject({ ...common, tool: z.literal('diario'), edit: diary }),
  z.strictObject({ ...common, tool: z.literal('agora'), edit: routine }),
  z.strictObject({ ...common, tool: z.literal('hora'), edit: care }),
])
export type CrisisCommand = z.infer<typeof crisisCommand>
export type CrisisEdit = CrisisCommand['edit']
export type ToolKey = CrisisCommand['tool']
export type Setup = z.infer<typeof assembly>
export interface Routine {
  recent: Setup[]
  waits: Setup[]
  current?: Setup
  deadline?: number
  day?: string
  index?: number
  change?: { from: string; reason: keyof typeof MOTIVOS; index: number }
}
