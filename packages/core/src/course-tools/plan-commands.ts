import { z } from 'zod'
import { skills, topicSchema, unique } from './index'
import { type Day, kinds, uses } from './plan'

const day = z.strictObject({ weekday: z.int().min(0).max(6), kind: z.enum(kinds).optional() })
const settings = {
  topics: z.array(topicSchema).min(1).max(85).refine(unique),
  skills: z.array(z.enum(skills)).max(9).refine(unique),
}
const schedule = z
  .array(day)
  .min(1)
  .max(7)
  .refine((days) => unique(days.map((d) => d.weekday)))
const date = z.iso.date()
export const hours = ['no jantar', 'no carro', 'antes de dormir', 'quando eu acabar'] as const
const hour = z.enum(hours)
const result = z.discriminatedUnion('answer', [
  z.strictObject({
    answer: z.literal('yes'),
    observed: z.array(z.int().min(0).max(3)).max(4).refine(unique),
    note: z.string().trim().max(300).optional(),
    next: topicSchema.optional(),
    use: z.enum(uses).optional(),
    option: z.int().min(0).max(2).optional(),
  }),
  z.strictObject({
    answer: z.literal('no'),
    change: z.enum(['hora', 'uso', 'assunto', 'nada']),
    when: hour.optional(),
    use: z.enum(uses).optional(),
    topic: topicSchema.optional(),
  }),
  z.strictObject({ answer: z.literal('later'), target: date }),
])

// A versão vem da leitura anterior. Uma aba desatualizada não grava por cima de outra.
const base = { action: z.literal('plan'), child: z.uuid() }
const edit = { ...base, revision: z.uuid().nullable() }
export const planCommandSchema = z.discriminatedUnion('operation', [
  z.strictObject({
    ...base,
    operation: z.literal('read'),
    archive: z.boolean().optional(),
    before: date.optional(),
    ideas: z.strictObject({ date, topic: topicSchema, use: z.enum(uses) }).optional(),
  }),
  z.strictObject({ ...edit, operation: z.literal('preview'), ...settings, days: schedule }),
  z.strictObject({
    ...edit,
    operation: z.literal('reminder'),
    minute: z.int().min(0).max(1439).nullable(),
  }),
  z.strictObject({
    ...edit,
    operation: z.literal('saveWeek'),
    minute: z.int().min(0).max(1439).nullable().optional(),
  }),
  z.strictObject({ ...edit, operation: z.literal('settings'), ...settings }),
  z.strictObject({ ...edit, operation: z.literal('today'), kind: z.enum(kinds) }),
  z.strictObject({ ...edit, operation: z.literal('alone'), date, can: z.boolean() }),
  z.strictObject({
    ...edit,
    operation: z.literal('change'),
    date,
    change: z.union([
      z.strictObject({ kind: z.enum(kinds) }),
      z.strictObject({ use: z.enum(uses) }),
      z.strictObject({ topic: topicSchema }),
      z.strictObject({ another: z.literal(true) }),
      z.strictObject({ gameId: z.uuid().nullable() }),
    ]),
  }),
  z.strictObject({
    ...edit,
    operation: z.literal('phrase'),
    date,
    phrase: z.string().trim().min(1).max(240).optional(),
    when: hour.optional(),
  }),
  z.strictObject({ ...edit, operation: z.literal('result'), date, result }),
  z.strictObject({ ...edit, operation: z.literal('closeReview') }),
  z.strictObject({ ...edit, operation: z.literal('deleteDay'), date }),
  z.strictObject({ ...edit, operation: z.literal('deletePlan') }),
])
export type PlanCommand = z.infer<typeof planCommandSchema>
export type PlanEdit =
  Exclude<PlanCommand, { operation: 'read' }> extends infer C
    ? C extends object
      ? Omit<C, 'action' | 'child' | 'revision'>
      : never
    : never
export type PlanResult = z.infer<typeof result>
export type PlanSettings = {
  topics: number[]
  skills: (typeof skills)[number][]
  days: { weekday: number; kind: (typeof kinds)[number] }[]
  saved: boolean
  reminder?: number
  consent?: string
  made?: string
  reviewed?: string
}
export interface PlanDay extends Day {
  guide: import('./plan').Guide
  tip: string
  daily?: string
  exercise?: string
  date: string
  presets?: string[]
  custom?: string
  original?: string
  baseTime?: string
  alternative?: number
  sourceDate?: string
  planned?: string
  changeText?: string
  result?: PlanResult
  extra?: boolean
  independent?: boolean
  together?: string
}
export interface PlanView {
  ideas?: { date: string; locked: boolean; phrases: string[] }
  revision: string | null
  settings: PlanSettings
  names: Record<number, string>
  defaultKind: (typeof kinds)[number]
  choices: Record<string, string>
  suggestion: string
  activities: { id: string | null; title: string; skill?: string; topic: number }[]
  archive?: PlanDay[]
  more?: boolean
  review?: PlanDay[]
  scheduled?: string[]
  today: string
  days: PlanDay[]
}
