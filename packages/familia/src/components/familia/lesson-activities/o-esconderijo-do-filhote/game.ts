import type { LearningAnswers } from '@sistemazero/core/learning'
export const places = [
  ['Caverna', 'dentro da caverna', 'pra caverna', 'pela caverna', 'da caverna', 'na caverna'],
  ['Ponte', 'do outro lado da ponte', 'pra ponte', 'pela ponte', 'da ponte', 'na ponte'],
  [
    'Árvore oca',
    'dentro da árvore oca',
    'pra árvore oca',
    'pela árvore oca',
    'da árvore oca',
    'na árvore oca',
  ],
  [
    'Cachoeira',
    'atrás da cachoeira',
    'pra cachoeira',
    'pela cachoeira',
    'da cachoeira',
    'na cachoeira',
  ],
] as const
export const endings = [
  ['Uma festa', 'O filhote faz festa.', 'festa'],
  ['Corre pra dar um abraço', 'O filhote corre pra abraçar.', 'abraco'],
  ['Dá um susto e cai na risada', 'O filhote dá um susto e ri.', 'susto'],
] as const
export const obstacles = [
  ['Um urso dormindo', 'o urso', 'urso'],
  ['Um montão de morcegos', 'os morcegos', 'morcegos'],
  ['Uma poça de lama', 'a lama', 'lama'],
] as const
export function game(a: LearningAnswers) {
  const paths = Array.isArray(a.paths)
    ? [...new Set(a.paths)].filter((x) => /^[0-3]$/.test(x)).slice(0, 2)
    : []
  const good = paths.find((p) => p === a.good)
  const bad = good ? paths.find((p) => p !== good) : undefined
  return {
    paths,
    fixed: a.fix === 1,
    good,
    bad,
    home: places[Number(good)] ?? places[0],
    away: places[Number(bad)] ?? places[1],
    prize: endings[Number(a.ending)],
    other: obstacles[Number(a.other)],
  }
}
export type Game = ReturnType<typeof game>
export function togglePath(paths: string[], id: string) {
  return paths.includes(id) ? paths.filter((p) => p !== id) : [...paths.slice(-1), id]
}
