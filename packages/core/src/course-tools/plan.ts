// A ordem da tela é também o desempate do mapa e das sugestões da semana.
export const uses = ['Assistir', 'Jogar', 'Comunicar', 'Pesquisar', 'Criar'] as const
export type Use = (typeof uses)[number]
export const useLabels = {
  Assistir: 'Assistir',
  Jogar: 'Jogar',
  Comunicar: 'Conversar',
  Pesquisar: 'Pesquisar',
  Criar: 'Criar',
}
export const kinds = ['tempo', 'corrido', 'parar'] as const
export type Kind = (typeof kinds)[number]

export function planHint({ kind, sinal }: { kind: Kind; sinal: string }) {
  if (kind === 'parar') return { rotulo: '', sinal }
  return { rotulo: 'Repare se', sinal: sinal.charAt(0).toLocaleLowerCase('pt-BR') + sinal.slice(1) }
}

export function weeklyHint(day: { kind: Kind; sinal: string }) {
  const { rotulo, sinal } = planHint(day)
  return rotulo ? rotulo + ' ' + sinal : undefined
}

export type Band = '7' | '8' | '12'
export const bandOf = (age: number): Band => (age <= 7 ? '7' : age <= 11 ? '8' : '12')

export const mapBits = {
  Assistir: 1 | (1 << 5),
  Jogar: 1 << 1,
  Comunicar: 1 << 3,
  Pesquisar: 1 << 4,
  Criar: 1 << 2,
}
export function firstUse(mask = 0): Use {
  return uses.find((use) => mask & mapBits[use]) ?? 'Assistir'
}

export interface Suggestion {
  frase: string
  sinal: string
  fazer?: string
  permite?: string
  habilidade?: string
  pergunta?: string
}
export type Topic = { name: string; ideas: Record<Use, Record<'tempo' | 'corrido', Suggestion>> }
export interface Guide {
  aula: number
  video: number
  nome: string
  sua: string
  child: string
  sinal: string
}
export interface Catalog {
  topics: Record<number, Topic>
  alternatives: Record<Use, Record<'tempo' | 'corrido', Suggestion[]>>
  ready: Record<Use, Suggestion>
  savedGames: Record<string, { skill: string; title: string }>
  trains: Record<string, string[]>
  help: Record<string, string>
  tips: Record<Kind, string>
  practice: Record<string, { name: string; tempo: string; depois: string }>
  guides: Record<Use, Record<Kind, Guide>>
}
export interface Selection {
  kind: Kind
  topic: number
  use: Use
  when?: string
}
export interface Day extends Selection, Suggestion {
  key: string
  gameId?: string
  skill?: string
  exhausted?: boolean
}
export interface Preferences {
  topics: number[]
  skills: string[]
  games?: readonly { id: string; topic: number; title: string; skill?: string }[]
  used?: readonly string[]
  usos?: Record<number, number>
  uses?: number
  usual?: Kind
}

export function planSkills(...values: (string | undefined)[]) {
  const names = [
    ...new Set(
      values
        .map((s) => s?.trim().replace(/\.$/, '').toLocaleLowerCase('pt-BR'))
        .filter((s): s is string => !!s),
    ),
  ]
  return names.filter(
    (name) =>
      !names.some((other) => other !== name && (' ' + other + ' ').includes(' ' + name + ' ')),
  )
}

export function fill(text: string, topic: string, when = '') {
  return text
    .replaceAll('{quando}', when)
    .replaceAll('{assunto}', topic.toLocaleLowerCase('pt-BR'))
    .replace(/\s+([.,!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

export function suggest(
  catalog: Catalog,
  prefs: Preferences,
  choice: Selection,
  history: readonly string[] = [],
  gameId?: string | null,
): Day {
  const { kind, use, topic, when = kind === 'corrido' ? 'no jantar' : '' } = choice
  const subject = catalog.topics[topic]
  if (!subject) throw new Error('Escolha um interesse.')
  const used = new Set(history)
  if (kind === 'parar') {
    const games = use === 'Jogar' ? (prefs.games?.slice(0, 2) ?? []) : []
    const game =
      gameId === undefined
        ? games.find((g) => !used.has('game:' + g.id))
        : games.find((g) => g.id === gameId)
    const ready = catalog.ready[use]
    const skill =
      game?.skill ??
      prefs.skills.find((s) => catalog.practice[s]) ??
      catalog.trains[ready.habilidade ?? '']?.[0]
    const item = game ? { ...ready, frase: game.title, gameId: game.id } : ready
    return {
      ...choice,
      ...item,
      skill,
      pergunta: fill(item.pergunta ?? '', subject.name),
      key: game ? 'game:' + game.id : 'ready:' + use + ':' + topic,
      frase: fill(item.frase, subject.name),
      sinal: fill(item.sinal, subject.name),
    }
  }
  const idea = subject.ideas[use][kind]
  const key = [topic, use, kind].join(':')
  const skill = prefs.skills.find((id) => catalog.trains[idea.habilidade ?? '']?.includes(id))
  const other = catalog.alternatives[use][kind]
  const index = other.findIndex((_, i) => !used.has('other:' + key + ':' + i))
  const exhausted = uses.every((u) =>
    ['tempo', 'corrido'].every((k) => used.has([topic, u, k].join(':'))),
  )
  const alternative = used.has(key) ? other[index < 0 ? 0 : index] : undefined
  const selected = alternative ?? idea
  return {
    ...choice,
    ...selected,
    when: when || undefined,
    habilidade: idea.habilidade,
    permite: idea.permite,
    skill,
    key: alternative ? 'other:' + key + ':' + Math.max(index, 0) : key,
    exhausted,
    frase: fill(selected.frase, subject.name, when),
    sinal: fill(selected.sinal, subject.name, when),
  }
}

// A data vem da aplicação. A função não consulta relógio, armazenamento ou sorteio.
export function makeWeek(
  catalog: Catalog,
  prefs: Preferences,
  days: readonly { date: string; kind?: Kind; when?: string }[],
) {
  if (
    days.length < 1 ||
    days.length > 7 ||
    new Set(days.map((d) => d.date)).size !== days.length ||
    !prefs.topics.length
  )
    throw new RangeError('Escolha os dias e os interesses.')
  const history = [...(prefs.used ?? [])]
  const start = uses.indexOf(firstUse(prefs.uses))
  let remaining: Use[] = []
  let topics: number[] = []
  let previous: number | undefined
  return [...days]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(({ date, kind = prefs.usual ?? 'corrido', when }, i) => {
      if (!remaining.length) remaining = [...uses.slice(start), ...uses.slice(0, start)]
      if (!topics.length) topics = [...prefs.topics]
      const candidates = remaining.flatMap((use) =>
        topics.map((topic) => suggest(catalog, prefs, { kind, use, topic, when }, history)),
      )
      const score = (day: Day) => {
        const mask = prefs.usos?.[day.topic]
        if (!i && !mask && day.use !== firstUse(prefs.uses)) return -100
        return (
          (day.topic === previous && prefs.topics.length > 1 ? -32 : 0) +
          (mask && mask & mapBits[day.use] ? 32 : 0) +
          (day.gameId ? 16 : 0) +
          (history.includes(day.key) ? 0 : 8) +
          (day.key.startsWith('other:') ? 0 : 4) +
          (day.skill ? 2 : 0)
        )
      }
      const best = candidates.reduce((a, b) => (score(b) > score(a) ? b : a))
      remaining = remaining.filter((u) => u !== best.use)
      topics = topics.filter((t) => t !== best.topic)
      previous = best.topic
      history.push(best.key)
      return { date, ...best }
    })
}
export function freeDates(
  today: string,
  dates: readonly string[],
  schedule: readonly { weekday: number }[],
  source: string,
) {
  const day = (date: string) => new Date(date + 'T12:00:00Z').getUTCDay()
  const planned = new Set(schedule.map((d) => d.weekday))
  const blocked = new Set(dates)
  const next = (offset: number) =>
    new Date(Date.parse(today + 'T12:00:00Z') + 86400000 * offset).toISOString().slice(0, 10)
  const same = next((day(source) - day(today) + 7) % 7 || 7)
  const tomorrow = next(1)
  const available = Array.from({ length: 7 }, (_, i) => next(i + 1)).find(
    (d) => !blocked.has(d) && !planned.has(day(d)),
  )
  return { same, free: available ?? same, tomorrow }
}
