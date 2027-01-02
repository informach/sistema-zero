import { z } from 'zod'
import { type Answer, activityAnswer, methods, requests } from './activities'
import type { Entry } from './diary'
import type { AJUDA } from './texts'

// The course proposal uses different identifiers for four of the diary choices.
const before: Record<string, Entry['before'][number]> = { naopode: 'nao' }
const action: Record<string, Entry['action'][number]> = { fugiu: 'correu' }
const after: Record<string, Entry['after'][number]> = { sair: 'saiu', igual: 'nada' }
const help: Record<string, keyof typeof AJUDA> = {
  'Ir pro quarto': 'quarto',
  Fone: 'fone',
  'Ficar perto': 'perto',
  'Apertar a almofada': 'apertar',
  Água: 'agua',
}
const label = z.string().max(80)
const choices = z.array(label).max(20)
const payload = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('firstEntry'),
    date: label,
    time: label,
    before: choices,
    action: choices,
    after: choices,
  }),
  z.strictObject({ kind: z.literal('request'), request: label, method: label }),
  z.strictObject({ kind: z.literal('firstWait'), size: label }),
  z.strictObject({ kind: z.literal('signals'), signs: choices, help: choices }),
])
function optionalList(items: string[]) {
  return items.length === 1 && items[0] === 'Não sei ainda' ? 'Não sei ainda' : items
}
export function readActivity(input: unknown): Answer {
  const value = payload.parse(input)
  switch (value.kind) {
    case 'firstEntry':
      return activityAnswer.parse({
        ...value,
        before: value.before.map((k) => before[k] ?? k),
        action: value.action.map((k) => action[k] ?? k),
        after: value.after.map((k) => after[k] ?? k),
      })
    case 'request':
      return activityAnswer.parse({
        ...value,
        request: requests.find((r) => r === value.request.toLowerCase()),
        method: Object.entries(methods).find(
          ([, name]) => name === value.method.toLowerCase(),
        )?.[0],
      })
    case 'signals':
      return activityAnswer.parse({
        ...value,
        signs: optionalList(value.signs),
        help: optionalList(value.help.map((k) => help[k] ?? k)),
      })
    case 'firstWait':
      return activityAnswer.parse(value)
  }
}
