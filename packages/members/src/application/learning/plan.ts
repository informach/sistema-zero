import type { Child } from '@sistemazero/core/course-tools'
import { type Day, makeWeek, type Preferences, suggest } from '@sistemazero/core/course-tools/plan'
import type {
  PlanCommand,
  PlanDay,
  PlanSettings,
  PlanView,
} from '@sistemazero/core/course-tools/plan-commands'
import { ValidationError } from '@sistemazero/core/errors'
import { planCatalog } from '../../domain/learning/plan-catalog'

const calendar = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
export const localDay = (at: Date) => calendar.format(at)
// Só a entrada do relógio usa o fuso. Os cálculos seguintes são de datas, sem hora.
export function plusDays(date: string, offset: number) {
  const value = new Date(`${date}T12:00:00Z`)
  value.setUTCDate(value.getUTCDate() + offset)
  return value.toISOString().slice(0, 10)
}
export const weekday = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay()
export const monday = (date: string) => plusDays(date, -((weekday(date) + 6) % 7))
function invalid(): never {
  throw new ValidationError('Abra o plano de novo pra ver a última mudança.')
}

export interface Snapshot {
  used?: readonly string[]
  revision: string | null
  settings: PlanSettings
  days: PlanDay[]
}

export function initialPlan(child: Child): Snapshot {
  return {
    revision: null,
    days: [],
    settings: {
      topics: child.answers.assunto ?? [],
      skills: child.answers.exercitar ?? [],
      days: [],
      saved: false,
    },
  }
}

export function runPlan(
  current: Snapshot,
  cmd: PlanCommand,
  child: Child,
  today: string,
  mask: number,
): PlanView {
  if (child.id !== cmd.child) invalid()
  if (cmd.operation !== 'read' && cmd.revision !== current.revision) invalid()
  const { nome, idade, participar = 'corrido' } = child.answers
  if (!nome || idade === undefined) invalid()
  const settings = { ...current.settings }
  const days = new Map(current.days.map((d) => [d.date, d]))
  const first = monday(today)
  const next = plusDays(first, 7)
  if (cmd.operation === 'preview' || cmd.operation === 'settings') {
    settings.topics = cmd.topics
    settings.skills = cmd.skills
  }
  if (cmd.operation === 'preview') {
    settings.days = cmd.days.map((d) => ({ weekday: d.weekday, kind: d.kind ?? participar }))
    for (const date of days.keys()) if (!settings.saved || date >= today) days.delete(date)
  }
  if (cmd.operation === 'saveWeek') {
    if (!settings.days.length) invalid()
    settings.saved = true
  }
  const catalog = planCatalog(settings.topics, idade, nome.pronoun)
  if (cmd.operation === 'preview') {
    if (current.settings.saved) {
      for (const prior of current.days) {
        const requested = settings.days.find((d) => d.weekday === weekday(prior.date))
        if (
          prior.date >= today &&
          requested?.kind === prior.kind &&
          settings.topics.includes(prior.topic) &&
          !prior.extra
        )
          days.set(prior.date, prior)
      }
    }
  }
  const prefs: Preferences = {
    topics: settings.topics,
    skills: settings.skills,
    uses: mask,
    usual: participar,
    games: child.games.slice(0, 2).map(({ id, game }) => {
      const definition = catalog.savedGames[game.game]
      if (!definition) invalid()
      return {
        id,
        topic: game.topic,
        title: definition.title,
        skill: definition.skill,
      }
    }),
    used: [...(current.used ?? []), ...[...days.values()].map((day) => day.key)],
  }
  const freeze = (date: string, item: Day): PlanDay => {
    const guide = catalog.guides[item.use][item.kind]
    const practice = item.skill ? catalog.practice[item.skill] : undefined
    return {
      ...item,
      date,
      guide,
      tip: catalog.tips[item.kind],
      daily: item.habilidade ? catalog.help[item.habilidade] : undefined,
      exercise: item.kind === 'tempo' ? practice?.tempo : practice?.depois,
    }
  }
  // Congele o que foi combinado. Uma leitura só cria datas da semana que ainda não começou no banco.
  if (
    cmd.operation === 'preview' ||
    (settings.saved && !current.days.some((d) => d.date >= first && d.date < next))
  ) {
    const schedule = settings.days.map((d) => ({
      date: plusDays(first, (d.weekday + 6) % 7),
      kind: d.kind,
    }))
    if (schedule.length) {
      for (const item of makeWeek(catalog, prefs, schedule)) {
        if (days.has(item.date) || (settings.saved && item.date < today)) continue
        days.set(item.date, freeze(item.date, item))
      }
    }
  }
  if (cmd.operation === 'today') {
    if (!settings.topics.length || !settings.saved || days.has(today)) invalid()
    const [item] = makeWeek(catalog, prefs, [{ date: today, kind: cmd.kind }])
    if (!item) invalid()
    days.set(today, { ...freeze(today, item), extra: true })
  }
  if (cmd.operation === 'alone') {
    const item = days.get(cmd.date)
    if (!item || item.kind !== 'parar' || cmd.date !== today) invalid()
    if (cmd.can) days.set(today, { ...item, independent: true })
    else {
      const together = [...days.values()]
        .filter((d) => d.date > today && d.kind === 'tempo' && !d.custom && !d.result)
        .sort((a, b) => a.date.localeCompare(b.date))[0]
      if (together) {
        const replacement = suggest(
          catalog,
          prefs,
          { topic: item.topic, use: item.use, kind: 'tempo' },
          prefs.used,
        )
        days.set(together.date, freeze(together.date, replacement))
      }
      const other = Object.keys(catalog.ready) as (keyof typeof catalog.ready)[]
      const use =
        other.find(
          (u) => u !== item.use && !prefs.used?.includes(['ready', u, item.topic].join(':')),
        ) ?? other.find((u) => u !== item.use)
      if (!use) invalid()
      const alternative = suggest(
        catalog,
        prefs,
        { kind: 'parar', topic: item.topic, use },
        prefs.used,
      )
      days.set(today, {
        ...freeze(today, alternative),
        extra: item.extra,
        independent: false,
        together: together?.date,
      })
    }
  } else if ('date' in cmd) {
    const old = days.get(cmd.date)
    if (!old) invalid()
    if (cmd.operation === 'deleteDay') days.delete(cmd.date)
    else if (cmd.operation === 'result') {
      if (cmd.date > today) invalid()
      days.set(cmd.date, { ...old, result: cmd.result })
    } else {
      if (cmd.date < today && settings.saved) invalid()
      if (cmd.operation === 'phrase' && cmd.phrase !== undefined) {
        days.set(cmd.date, {
          ...old,
          custom: cmd.phrase,
          frase: cmd.phrase,
          when: cmd.when ?? old.when,
        })
      } else {
        const { topic, use, kind, when } = old
        const change = cmd.operation === 'change' ? cmd.change : {}
        const choice = {
          topic,
          use,
          kind,
          when: cmd.operation === 'phrase' ? cmd.when : when,
          ...('gameId' in change ? {} : change),
        }
        if (!settings.topics.includes(choice.topic)) invalid()
        const history = [...(prefs.used ?? [])]
        if (kind === 'parar' && cmd.operation === 'change' && 'another' in change) {
          const available = Object.keys(catalog.ready) as (keyof typeof catalog.ready)[]
          const alt = available.find(
            (u) => u !== use && !history.includes(['ready', u, topic].join(':')),
          )
          if (!old.gameId || !prefs.games?.some((g) => !history.includes('game:' + g.id)))
            choice.use = alt ?? available[(available.indexOf(use) + 1) % available.length] ?? use
        }
        if (cmd.operation === 'phrase') {
          const i = history.lastIndexOf(old.key)
          if (i >= 0) history.splice(i, 1)
        }
        const gameId = 'gameId' in change ? change.gameId : undefined
        if (
          gameId !== undefined &&
          (kind !== 'parar' ||
            use !== 'Jogar' ||
            (gameId !== null && !prefs.games?.some((g) => g.id === gameId)))
        )
          invalid()
        const item = suggest(catalog, prefs, choice, history, gameId)
        const updated = freeze(cmd.date, item)
        days.set(cmd.date, {
          ...updated,
          extra: old.extra,
          result: old.result,
          ...(old.custom && cmd.operation !== 'phrase'
            ? { custom: old.custom, frase: old.custom }
            : {}),
        })
      }
    }
  }
  const topic = settings.topics[0]
  return {
    suggestion:
      topic === undefined
        ? ''
        : suggest(
            catalog,
            prefs,
            { topic: days.get(today)?.topic ?? topic, use: 'Jogar', kind: 'parar' },
            [],
            null,
          ).frase,
    revision: current.revision,
    activities: prefs.games ?? [],
    defaultKind: participar,
    today,
    settings,
    days: [...days.values()].sort((a, b) => a.date.localeCompare(b.date)),
    names: Object.fromEntries(Object.entries(catalog.topics).map(([n, t]) => [n, t.name])),
    choices: Object.fromEntries(Object.entries(catalog.practice).map(([id, p]) => [id, p.name])),
  }
}
