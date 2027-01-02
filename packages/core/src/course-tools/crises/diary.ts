import type { AJUDOU, ANTES, CERTO, CORPO, DEPOIS, FEZ } from './texts'
export interface Entry {
  id: string
  date: string
  time: string
  place: string
  body: (keyof typeof CORPO)[]
  before: (keyof typeof ANTES)[]
  action: (keyof typeof FEZ)[]
  after: (keyof typeof DEPOIS)[]
  help: (keyof typeof AJUDOU)[]
  duration: string
  note: string
  success?: keyof typeof CERTO
}
export type Clue = Entry['body'][number] | Entry['before'][number]
export interface Trial {
  start: string
  clue: Clue
  text: string
  days: Record<string, 'yes' | 'no' | 'skip'>
}
const clock = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
export function brasilia(now: number) {
  const stamp = clock.format(now)
  return { date: stamp.slice(0, 10), time: stamp.slice(-5) }
}
export const addDays = (day: string, n: number) =>
  new Date(Date.parse(day) + 86400000 * n).toISOString().slice(0, 10)
export function toggle<T extends string>(list: T[], key: T, alone?: T): T[] {
  if (list.includes(key)) return list.filter((k) => k !== key)
  return key === alone ? [key] : [...list.filter((k) => k !== alone), key]
}
export function marked(e: Entry) {
  return Boolean(
    e.success ||
      e.duration ||
      e.body.length ||
      e.before.length ||
      e.action.length ||
      e.after.length ||
      e.help.length,
  )
}
function crises(entries: Entry[], start: string, end: string) {
  return entries.filter((e) => !e.success && e.date >= start && e.date <= end && marked(e))
}
function rank<K extends string>(items: Entry[], pick: (e: Entry) => K[]) {
  const counts = new Map<K, { key: K; count: number; last: string }>()
  for (const e of items)
    for (const key of new Set(pick(e))) {
      const at = `${e.date}T${e.time}`,
        previous = counts.get(key)
      counts.set(key, {
        key,
        count: (previous?.count ?? 0) + 1,
        last: previous && previous.last > at ? previous.last : at,
      })
    }
  return [...counts.values()]
    .filter((x) => x.count >= 2)
    .sort((a, b) => b.count - a.count || b.last.localeCompare(a.last))
    .slice(0, 3)
}
function clues(e: Entry): Clue[] {
  return [...e.body, ...e.before].filter((k) => k !== 'bem')
}
export function patterns(entries: Entry[], today: string, active = false) {
  const short = crises(entries, addDays(today, -13), today)
  const days = short.length >= 4 ? 14 : 28
  const items = days === 14 ? short : crises(entries, addDays(today, -27), today)
  if (items.length < 4) return null
  const before = rank(items, clues)
  return {
    days,
    total: items.length,
    before,
    after: rank(items, (e) => e.after),
    help: rank(items, (e) => e.help),
    canStart: !active && (before[0]?.count ?? 0) >= 3,
  }
}
export function outcome(entries: Entry[], trial: Trial, today: string) {
  const end = addDays(trial.start, 13)
  if (today <= end) return null
  const score = (start: string) => {
    const items = crises(entries, start, addDays(start, 13))
    return { total: items.length, hits: items.filter((e) => clues(e).includes(trial.clue)).length }
  }
  const before = score(addDays(trial.start, -14)),
    during = score(trial.start)
  const days = Object.entries(trial.days).filter(([day]) => day >= trial.start && day <= end)
  const done = days.filter(([, v]) => v === 'yes').length
  const skipped = days.filter(([, v]) => v === 'skip').length
  const result =
    done < 5 && skipped < 5
      ? 'poucos'
      : during.hits < before.hits
        ? 'menos'
        : during.hits > before.hits
          ? 'mais'
          : 'igual'
  return { before, during, done, skipped, result } as const
}
export function health(entries: Entry[], saved: Entry, today: string) {
  const recent = crises(entries, addDays(today, -27), today)
  const injury = saved.action.includes('machucou')
  return {
    injury,
    consult:
      (injury && recent.filter((e) => e.action.includes('machucou')).length >= 2) ||
      (saved.body.includes('dor') && recent.filter((e) => e.body.includes('dor')).length >= 2),
  }
}
