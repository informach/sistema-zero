import { z } from 'zod'
import type { Entry } from './diary'
import { AJUDA, ANTES, COMECO, CORPO, DEPOIS, FEZ } from './texts'

export const requests = ['ajuda', 'pausa', 'tô nervoso', 'posso esperar'] as const
export const methods = {
  palavra: 'falar uma palavra',
  figura: 'entregar uma figura',
  gesto: 'fazer um gesto',
  aparelho: 'usar o aparelho',
} as const
export const signs = [
  'Anda de um lado pro outro',
  'Repete a pergunta',
  'Tapa os ouvidos',
  'Balança o corpo',
  'Fica parado demais',
] as const
const keys = <T extends object>(options: T) => z.enum(Object.keys(options) as (keyof T & string)[])
const unique = <T extends z.ZodType>(item: T) =>
  z
    .array(item)
    .min(1)
    .max(20)
    .refine((xs) => new Set(xs).size === xs.length)
const unknownSignals = z.literal('Não sei ainda')
export const activityAnswer = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('firstEntry'),
    date: z.iso.date(),
    time: z.iso.time({ precision: -1 }),
    before: unique(z.union([keys(ANTES), keys(CORPO).exclude(['bem']), z.literal('Parecia dor')])),
    action: unique(keys(FEZ)),
    after: unique(keys(DEPOIS)).refine((xs) => xs.length === 1 || !xs.includes('nada')),
  }),
  z.strictObject({
    kind: z.literal('firstWait'),
    size: z.union([keys(COMECO), z.literal('Não sei')]),
  }),
  z.strictObject({ kind: z.literal('request'), request: z.enum(requests), method: keys(methods) }),
  z.strictObject({
    kind: z.literal('signals'),
    signs: z.union([unique(z.enum(signs)), unknownSignals]),
    help: z.union([unique(keys(AJUDA)), unknownSignals]),
  }),
])
export type Answer = z.infer<typeof activityAnswer>
export interface Inputs {
  entries: Entry[]
  // Keep the marker even when the family deletes the row.
  firstEntry?: { id: string; protected: boolean }
  wait?: { seconds: number; source?: { lessonId: string; size: keyof typeof COMECO } }
  method?: keyof typeof methods | 'nao'
  request?: string
  signs?: string[]
  help?: string[]
}
export function changeEntry<T extends Inputs>(state: T, id: string, replacement: Entry | null): T {
  if (!state.entries.some((e) => e.id === id)) return state
  if (replacement && replacement.id !== id) throw new Error('Registro inválido.')
  const entries = state.entries.flatMap((e) =>
    e.id !== id ? [e] : replacement ? [replacement] : [],
  )
  const firstEntry = state.firstEntry?.id === id ? { id, protected: true } : state.firstEntry
  return { ...state, entries, firstEntry }
}
// Called inside the child's revision-checked transaction. Lesson order is not an identifier.
export function applyActivity<T extends Inputs>(
  state: T,
  lessonId: string,
  input: Answer,
  newId: () => string = () => crypto.randomUUID(),
): T {
  const a = activityAnswer.parse(input)
  switch (a.kind) {
    case 'firstEntry': {
      if (state.firstEntry?.protected) return state
      const id = state.firstEntry?.id ?? newId()
      const body = new Set<Entry['body'][number]>()
      const before: Entry['before'] = []
      for (const k of a.before) {
        if (k === 'Parecia dor') body.add('dor')
        else if (Object.hasOwn(CORPO, k)) body.add(k as keyof typeof CORPO)
        else before.push(k as keyof typeof ANTES)
      }
      const entry: Entry = {
        id,
        date: a.date,
        time: a.time,
        place: '',
        body: [...body],
        before,
        action: a.action,
        after: a.after,
        help: [],
        duration: '',
        note: '',
      }
      if (state.firstEntry && !state.entries.some((e) => e.id === id)) return state
      const entries = state.firstEntry
        ? state.entries.map((e) => (e.id === id ? entry : e))
        : [...state.entries, entry]
      return { ...state, entries, firstEntry: { id, protected: false } }
    }
    case 'firstWait':
      if (state.wait && !state.wait.source) return state
      if (a.size === 'Não sei') {
        if (!state.wait?.source) return state
        const next = { ...state }
        delete next.wait
        return next
      }
      return { ...state, wait: { seconds: COMECO[a.size], source: { lessonId, size: a.size } } }
    case 'request':
      if (state.method || state.request?.trim()) return state
      return { ...state, method: a.method, request: a.request }
    case 'signals': {
      const next = { ...state }
      if (!state.signs?.length && a.signs !== 'Não sei ainda') next.signs = a.signs
      if (!state.help?.length && a.help !== 'Não sei ainda') next.help = a.help
      return next
    }
  }
}
export const initialSeconds = (state: Inputs) => state.wait?.seconds ?? 3
