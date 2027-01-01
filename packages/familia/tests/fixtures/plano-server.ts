// O processo Node do navegador usa o mesmo gerador de dias do Members, com dados fictícios.
import type { Child } from '@sistemazero/core/course-tools'
import { type Kind, kinds } from '@sistemazero/core/course-tools/plan'
import { planCommandSchema } from '@sistemazero/core/course-tools/plan-commands'
import { initialPlan, runPlan } from '../../../members/src/application/learning/plan'

const child: Child = {
  id: '44444444-aaaa-4444-8444-444444444444',
  answers: {
    nome: { first: 'Theo', pronoun: 'ele' },
    idade: 8,
    assunto: [6, 0, 51],
    exercitar: ['explicar', 'planejar'],
  },
  source: {},
  games: [],
}
const today = '2027-01-05'
const base = { action: 'plan' as const, child: child.id, revision: null }
const fixtures: Record<string, unknown> = {}
function snapshot(name: string, kind: Kind, weekday: number, preview = false) {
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
  const week = runPlan(initialPlan(child), cmd, child, today, 2)
  const saved = preview ? week : runPlan(week, { ...base, operation: 'saveWeek' }, child, today, 2)
  const response = { ...saved, revision: crypto.randomUUID() }
  fixtures[name] = response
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
console.log(JSON.stringify({ state: { active: child.id, children: [child] }, fixtures }))
