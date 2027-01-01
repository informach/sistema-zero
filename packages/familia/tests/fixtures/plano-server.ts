// O processo Node do navegador usa o mesmo gerador de dias do Members, com dados fictícios.

import type { Child } from '@sistemazero/core/course-tools'
import { type Kind, kinds, uses } from '@sistemazero/core/course-tools/plan'
import { planCommandSchema } from '@sistemazero/core/course-tools/plan-commands'
import {
  initialPlan,
  plusDays,
  runPlan,
  weekday,
} from '../../../members/src/application/learning/plan'
import { reminderText } from '../../../members/src/application/learning/plan-reminder'

const child: Child = {
  id: '44444444-aaaa-4444-8444-444444444444',
  answers: {
    nome: { first: 'Theo', pronoun: 'ele' },
    idade: 8,
    assunto: [6, 0, 51],
    exercitar: ['explicar', 'planejar'],
  },
  source: {},
  games: ['lista', 'caminho'].map((game, i) => ({
    id: i ? '22222222-bbbb-4222-8222-222222222222' : '11111111-aaaa-4111-8111-111111111111',
    at: '2026-12-01T09:00:00.000Z',
    game: {
      version: 1,
      game: game as 'lista' | 'caminho',
      topic: i ? 6 : 0,
      age: 8,
      answer: 0,
      seed: i + 1,
    },
  })),
}
const today = '2027-01-05'
const base = { action: 'plan' as const, child: child.id, revision: null }
const fixtures: Record<string, unknown> = {}
function snapshot(name: string, kind: Kind, weekday: number, preview = false) {
  const mask = kind === 'parar' || preview ? 1 : 2
  const days = [
    { weekday: 1, kind: 'corrido' },
    { weekday, kind },
    { weekday: 4, kind: 'parar' },
    { weekday: 6, kind: 'tempo' },
  ]
  const cmd = planCommandSchema.parse({
    ...base,
    operation: 'preview',
    topics: child.answers.assunto,
    skills: child.answers.exercitar,
    days,
  })
  const week = runPlan(initialPlan(child), cmd, child, today, mask)
  const saved = preview
    ? week
    : runPlan(week, { ...base, operation: 'saveWeek' }, child, today, mask)
  const response = { ...saved, revision: crypto.randomUUID() }
  fixtures[name] = response
  if (name === 'parar') {
    fixtures.parar = runPlan(
      response,
      {
        ...base,
        revision: response.revision,
        operation: 'change',
        date: today,
        change: { use: 'Comunicar' },
      },
      child,
      today,
      mask,
    )
    fixtures.jogos = runPlan(
      response,
      { ...base, revision: response.revision, operation: 'alone', date: today, can: true },
      child,
      today,
      mask,
    )
  }
}
const initial = runPlan(
  initialPlan(child),
  { action: 'plan', operation: 'read', child: child.id },
  child,
  today,
  0,
)
fixtures.dias = {
  ...initial,
  settings: {
    ...initial.settings,
    days: [
      { weekday: 1, kind: 'corrido' },
      { weekday: 2, kind: 'corrido' },
      { weekday: 4, kind: 'parar' },
      { weekday: 6, kind: 'tempo' },
    ],
  },
}
snapshot('semana', 'corrido', 2, true)
snapshot('livre', 'corrido', 3)
for (const k of kinds) snapshot(k, k, 2)
const girls: Record<string, Child> = {}
for (const age of [5, 13]) {
  const label = 'menina' + age
  const daughter: Child = {
    ...child,
    answers: {
      ...child.answers,
      nome: { first: age === 5 ? 'Bia' : 'Sofia', pronoun: 'ela' },
      idade: age,
      exercitar: [age === 5 ? 'atencao' : 'pensar'],
    },
  }
  girls[label] = daughter
  const preview = runPlan(
    initialPlan(daughter),
    {
      ...base,
      operation: 'preview',
      days: [{ weekday: 2, kind: 'corrido' }],
      topics: [6],
      skills: daughter.answers.exercitar ?? [],
    },
    daughter,
    today,
    0,
  )
  fixtures[label] = runPlan(preview, { ...base, operation: 'saveWeek' }, daughter, today, 0)
}

// A prova envia comandos reais. Cada retorno congelado simula só o recorte que o banco entregaria.
const current = runPlan(
  initialPlan(child),
  planCommandSchema.parse({
    ...base,
    operation: 'preview',
    days: [1, 2, 4, 6].map((weekday) => ({ weekday, kind: 'corrido' })),
    topics: [6, 0, 51],
    skills: child.answers.exercitar,
  }),
  child,
  today,
  0,
)
let past = runPlan(current, { ...base, operation: 'saveWeek' }, child, today, 0)
const oldDate = today.slice(0, 8) + '04'
for (const day of past.days.filter((d) => d.date <= today)) {
  past = runPlan(
    past,
    {
      ...base,
      operation: 'result',
      date: day.date,
      result: {
        answer: 'yes',
        observed: [0, 1],
        note:
          day.date === oldDate
            ? 'Achou o detalhe e me explicou como viu.'
            : 'Me chamou pra ver como ficou.',
        next: 0,
      },
    },
    child,
    today,
    0,
  )
}
let previous = runPlan(current, { ...base, operation: 'saveWeek' }, child, today, 0)
for (const day of previous.days.filter((d) => d.date <= '2027-01-07')) {
  const result =
    day.date === oldDate
      ? { answer: 'yes' as const, observed: [0], next: 0 }
      : day.date === today
        ? {
            answer: 'no' as const,
            change: 'uso' as const,
            use: day.use === 'Jogar' ? ('Assistir' as const) : ('Jogar' as const),
          }
        : { answer: 'later' as const, target: plusDays(day.date, 7) }
  previous = runPlan(
    previous,
    { ...base, operation: 'result', date: day.date, result },
    child,
    day.date,
    0,
  )
}
const next = runPlan(
  previous,
  { action: 'plan', operation: 'read', child: child.id },
  child,
  '2027-01-11',
  0,
)
const archive = Array.from({ length: 8 }, (_, index) => {
  const use = uses[index % uses.length] ?? uses[0]
  const date = plusDays(today, -(index + 3))
  const preview = runPlan(
    initialPlan(child),
    planCommandSchema.parse({
      ...base,
      operation: 'preview',
      days: [{ weekday: weekday(date), kind: 'corrido' }],
      topics: [6, 0, 51],
      skills: child.answers.exercitar,
    }),
    child,
    date,
    0,
  )
  const saved = runPlan(preview, { ...base, operation: 'saveWeek' }, child, date, 0)
  const changed = runPlan(
    saved,
    { ...base, operation: 'change', date, change: { use } },
    child,
    date,
    0,
  )
  const day = changed.days.find((d) => d.date === date)
  if (!day) throw new Error('Uso ausente')
  return {
    ...day,
    result: {
      answer: 'yes' as const,
      observed: [0, 1],
      note: [
        'Reconheceu a asa e me mostrou o detalhe.',
        'Pensou antes de fazer a jogada.',
        'Mandou um áudio contando como foi.',
        'Mostrou a foto que ajudou na busca.',
        'Desenhou um avião com duas hélices.',
      ][index],
    },
  }
})
fixtures.historico = { ...past, archive, revision: crypto.randomUUID() }
fixtures.resumo = {
  ...next,

  revision: crypto.randomUUID(),
}
if (process.argv.includes('--operation')) {
  const { cmd, view } = JSON.parse(await Bun.stdin.text())
  const command = planCommandSchema.parse(cmd)
  const response = runPlan(view, command, child, view.today, 2)
  // A consulta separa as datas da semana passada do que vai para os cartões.
  if (view.today === '2027-01-11') response.days = response.days.filter((d) => d.date >= view.today)
  console.log(
    JSON.stringify({
      ...response,
      revision: command.operation === 'read' ? view.revision : crypto.randomUUID(),
    }),
  )
} else {
  const emails = Object.fromEntries(
    ['tempo', 'menina13', 'parar'].map((key) => {
      const view = fixtures[key] as ReturnType<typeof runPlan>
      const day = view.days.find((d) => d.date === today)
      if (!day) throw new Error('Falta dia no lembrete')
      return [day.kind, reminderText(day, (girls[key] ?? child).answers, 'Mariana')]
    }),
  )
  console.log(
    JSON.stringify({ girls, state: { active: child.id, children: [child] }, fixtures, emails }),
  )
}
