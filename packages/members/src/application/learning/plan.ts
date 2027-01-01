import type { Child } from '@sistemazero/core/course-tools'
import {
  type Day,
  fill,
  freeDates,
  makeWeek,
  type Preferences,
  suggest,
  type Use,
  useLabels,
  uses,
} from '@sistemazero/core/course-tools/plan'
import type {
  PlanCommand,
  PlanDay,
  PlanSettings,
  PlanView,
} from '@sistemazero/core/course-tools/plan-commands'
import { ValidationError } from '@sistemazero/core/errors'
import { planCatalog } from '../../domain/learning/plan-catalog'

const weekNames = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'] as const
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
  if (cmd.operation === 'preview' || cmd.operation === 'settings') {
    if (
      cmd.operation === 'settings' &&
      (!settings.saved || settings.topics.some((t) => !cmd.topics.includes(t)))
    )
      invalid()
    settings.topics = cmd.topics
    settings.skills = cmd.skills
  }
  if (cmd.operation === 'preview') {
    settings.days = cmd.days.map((d) => ({ weekday: d.weekday, kind: d.kind ?? participar }))
    for (const date of days.keys())
      if (!settings.saved || (date >= today && date < plusDays(first, 7))) days.delete(date)
  }
  if (cmd.operation === 'reminder' || (cmd.operation === 'saveWeek' && cmd.minute !== undefined)) {
    if (!settings.saved && cmd.operation !== 'saveWeek') invalid()
    settings.reminder = cmd.minute ?? undefined
    settings.consent = cmd.minute == null ? undefined : crypto.randomUUID()
  }
  if (cmd.operation === 'closeReview') settings.reviewed = first
  if (cmd.operation === 'saveWeek') {
    if (!settings.days.length) invalid()
    settings.saved = true
  }
  const scopedTopics = [...settings.topics]
  const query = cmd.operation === 'read' ? cmd.ideas : undefined
  const askedDay = query && days.get(query.date)
  if (askedDay && !scopedTopics.includes(askedDay.topic)) scopedTopics.push(askedDay.topic)
  if (
    'date' in cmd &&
    (cmd.operation === 'result' || cmd.operation === 'change' || cmd.operation === 'phrase')
  ) {
    const source = days.get(cmd.date)
    if (source && !scopedTopics.includes(source.topic)) scopedTopics.push(source.topic)
  }
  const catalog = planCatalog(scopedTopics, idade, nome.pronoun)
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
    usos: child.usos,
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
    const variants = item.kind === 'parar' ? [] : catalog.alternatives[item.use][item.kind]
    const presets = variants.map((v) =>
      fill(v.frase, catalog.topics[item.topic]?.name ?? '', item.when),
    )
    if (item.kind === 'tempo' && presets.length === 1)
      presets.push(
        fill(
          catalog.topics[item.topic]?.ideas[item.use].tempo.frase ?? item.frase,
          catalog.topics[item.topic]?.name ?? '',
          item.when,
        ),
      )
    const practice = item.skill ? catalog.practice[item.skill] : undefined
    const trained =
      item.gameId && item.skill
        ? Object.keys(catalog.trains).find((ability) => catalog.trains[ability]?.[0] === item.skill)
        : undefined
    return {
      ...item,
      presets,
      date,
      guide,
      tip: catalog.tips[item.kind],
      daily: trained
        ? catalog.help[trained]
        : item.habilidade
          ? catalog.help[item.habilidade]
          : undefined,
      exercise: item.kind === 'tempo' ? practice?.tempo : practice?.depois,
    }
  }
  // A escolha da tela é apenas o índice. Refaça a mesma sequência na confirmação.
  const candidates = (base: PlanDay, topic: number, use: Use) => {
    if (!settings.topics.includes(topic) && base.topic !== topic) invalid()
    let history = topic === base.topic ? [...(prefs.used ?? [])] : []
    const options: Day[] = []
    const seen = new Set<string>()
    const limit = base.kind === 'parar' ? 3 : 1 + catalog.alternatives[use][base.kind].length
    for (let attempt = 0; attempt < limit && options.length < 3; attempt++) {
      const choice = { topic, use, kind: base.kind, when: base.when }
      let item = suggest(catalog, prefs, choice, history)
      if (history.includes(item.key)) {
        history = options.map((o) => o.key)
        item = suggest(catalog, prefs, choice, history)
      }
      if (history.includes(item.key)) break
      history.push(item.key)
      const phrase = item.pergunta ?? item.frase
      if (seen.has(phrase)) continue
      seen.add(phrase)
      options.push(item)
    }
    return options
  }
  let ideas: PlanView['ideas']
  if (query) {
    if (!askedDay || query.date > today || !settings.saved) invalid()
    const { same } = freeDates(today, [...days.keys()], settings.days, query.date)
    const prior = days.get(same)
    const locked = !!(
      prior?.custom ||
      prior?.result ||
      (prior?.sourceDate && prior.sourceDate !== query.date)
    )
    const items = locked && prior ? [prior] : candidates(askedDay, query.topic, query.use)
    ideas = { date: same, locked, phrases: items.map((d) => d.pergunta ?? d.frase) }
  }
  // Congele o que foi combinado. Uma leitura só cria datas da semana que ainda não começou no banco.
  if (cmd.operation === 'preview' || (settings.saved && settings.made !== first)) {
    settings.made = first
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
    const linked = [...days.values()].filter(
      (d) => d.sourceDate === old.date && !d.result && !d.custom && d.date > today,
    )
    if (cmd.operation === 'deleteDay' || cmd.operation === 'result') {
      for (const link of linked) days.delete(link.date)
    }
    if (cmd.operation === 'deleteDay') {
      if (cmd.date > today) invalid()
      for (const d of days.values())
        if (d.planned === cmd.date)
          days.set(d.date, { ...d, planned: undefined, changeText: undefined })
      days.delete(cmd.date)
    } else if (cmd.operation === 'result') {
      if (cmd.date > today || !settings.saved) invalid()
      const result = cmd.result
      const { free, same, tomorrow } = freeDates(today, [...days.keys()], settings.days, cmd.date)
      const changed: PlanDay = { ...old, result, planned: undefined, changeText: undefined }
      const copy = { ...old, result: undefined }
      const carry = {
        ...copy,
        sourceDate: undefined,
        extra: undefined,
        planned: undefined,
        changeText: undefined,
      }
      if (result.answer === 'later') {
        if (result.target !== same && result.target !== free) invalid()
        const target = days.get(result.target)
        if (
          target?.custom ||
          target?.result ||
          (target?.sourceDate && target.sourceDate !== cmd.date)
        )
          invalid()

        days.set(result.target, {
          ...carry,
          date: result.target,
          extra: !settings.days.some((d) => d.weekday === weekday(result.target)),
          sourceDate: old.date,
          planned: undefined,
          changeText: undefined,
        })
        days.set(cmd.date, {
          ...changed,
          planned: result.target,
          changeText:
            result.target === same
              ? 'Entra no lugar da frase ' +
                ([0, 6].includes(weekday(same)) ? 'do próximo ' : 'da próxima ') +
                weekNames[weekday(same)] +
                '.'
              : 'A frase vai pra ' +
                (result.target === tomorrow ? 'amanhã' : weekNames[weekday(result.target)]) +
                '.',
        })
      } else {
        const { topic, use, when, kind } = old
        const options = settings.topics
        const nextTopic = options.find((t) => t !== topic) ?? topic
        const newTopic =
          result.answer === 'yes'
            ? (result.next ?? nextTopic)
            : result.change === 'assunto'
              ? (result.topic ?? nextTopic)
              : topic
        if (!options.includes(newTopic) && newTopic !== topic) invalid()
        const newUse =
          result.answer === 'yes'
            ? (result.use ?? use)
            : result.answer === 'no' && result.change === 'uso'
              ? (result.use ?? uses[(uses.indexOf(use) + 1) % uses.length] ?? use)
              : use
        const newTime =
          result.answer === 'no' && result.change === 'hora'
            ? (result.when ?? (when === 'no jantar' ? 'antes de dormir' : 'no jantar'))
            : when
        const target = days.get(same)
        if (
          target?.custom ||
          target?.result ||
          (target?.sourceDate && target.sourceDate !== cmd.date)
        ) {
          days.set(cmd.date, { ...changed, changeText: 'A próxima já tinha uma frase guardada.' })
        } else {
          const repeat =
            result.answer === 'no' && (result.change === 'nada' || result.change === 'hora')

          const chosen =
            result.answer === 'yes'
              ? candidates(old, newTopic, newUse)[result.option ?? 0]
              : undefined
          if (result.answer === 'yes' && !chosen) invalid()
          const follow = repeat
            ? {
                ...carry,
                date: same,
                when: newTime,
                frase: newTime && when ? old.frase.replace(when, newTime) : old.frase,
              }
            : freeze(
                same,
                chosen ??
                  suggest(
                    catalog,
                    prefs,
                    { topic: newTopic, use: newUse, kind, when: newTime },
                    prefs.used,
                  ),
              )
          days.set(same, {
            ...follow,
            sourceDate: cmd.date,
            extra: !settings.days.some((d) => d.weekday === weekday(same)),
            planned: undefined,
            changeText: undefined,
          })
          const name = catalog.topics[newTopic]?.name.toLocaleLowerCase('pt-BR') ?? 'esse interesse'
          const label = useLabels[newUse].toLowerCase()
          const pronoun = nome.pronoun
          const article = weekday(same) === 0 || weekday(same) === 6 ? 'o' : 'a'
          const message =
            result.answer === 'yes'
              ? (use === newUse ? 'Continua em ' : 'Muda pra ') +
                label +
                (newTopic === topic ? ', de novo com ' : ', agora com ') +
                name +
                '.'
              : {
                  hora: 'A frase volta ' + (newTime ?? 'em outro horário') + '.',
                  uso:
                    'N' +
                    article +
                    ' ' +
                    weekNames[weekday(same)] +
                    ' ' +
                    pronoun +
                    ' prefere ' +
                    label +
                    '. O interesse continua ' +
                    name +
                    '.',
                  assunto: 'Continua em ' + label + ', agora com ' + name + '.',
                  nada:
                    'A mesma frase volta n' +
                    article +
                    ' próxim' +
                    article +
                    ' ' +
                    weekNames[weekday(same)] +
                    '.',
                }[result.change]
          days.set(cmd.date, { ...changed, planned: same, changeText: message })
        }
      }
    } else {
      if (cmd.date < today && settings.saved) invalid()
      if (cmd.operation === 'change' && old.custom && 'another' in cmd.change) invalid()
      if (cmd.operation === 'phrase') {
        const when = cmd.when ?? old.when
        const original =
          old.original ?? (old.kind === 'parar' ? old.pergunta : old.frase) ?? old.frase
        const baseTime = old.baseTime ?? old.when
        const text = cmd.phrase ?? (baseTime && when ? original.replace(baseTime, when) : original)
        days.set(cmd.date, {
          ...old,
          original,
          baseTime,
          custom: cmd.phrase,
          when,
          ...(old.kind === 'parar' ? { pergunta: text } : { frase: text }),
        })
      } else {
        const { topic, use, kind, when } = old
        const change = cmd.operation === 'change' ? cmd.change : {}
        const choice = {
          topic,
          use,
          kind,
          when,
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

        const gameId =
          cmd.operation === 'change' && 'gameId' in cmd.change ? cmd.change.gameId : undefined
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
          original: old.custom ? (item.pergunta ?? item.frase) : undefined,
          baseTime: item.when,
          extra: old.extra,
          result: old.result,
          ...(old.custom
            ? {
                custom: old.custom,
                ...(item.kind === 'parar' ? { pergunta: old.custom } : { frase: old.custom }),
              }
            : {}),
        })
      }
    }
  }
  const lastWeek = plusDays(first, -7)
  const review =
    settings.saved && settings.reviewed !== first
      ? [...days.values()].filter((d) => d.date >= lastWeek && d.date < first)
      : []
  const topic = settings.topics[0]
  return {
    ideas,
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
    scheduled: [...days.keys()].filter((d) => d > today),
    review,
    revision: current.revision,
    activities: [...(prefs.games ?? [])],
    defaultKind: participar,
    today,
    settings,
    days: [...days.values()].sort((a, b) => a.date.localeCompare(b.date)),
    names: Object.fromEntries(settings.topics.map((n) => [n, catalog.topics[n]?.name ?? ''])),
    choices: Object.fromEntries(Object.entries(catalog.practice).map(([id, p]) => [id, p.name])),
  }
}
