// Superfície pública extraída do motor e26917c: geometria, controles e leitura de estado; sem avaliação.
// Adaptado de informach/informach-apps, Missão Saber, e26917c48774e10cd3587b060056de831790f597.
import { z } from 'zod'
import type { ToolLaunch, ToolModule } from '../types'
import { ensureMode } from './common'
export const matchingSchema = z
  .object({
    pets: z.array(z.enum(['gato', 'cão', 'peixe'])).length(3),
    eliminated: z.array(z.number().int().min(0).max(8)).max(9),
  })
  .strict()
export type MatchingState = z.infer<typeof matchingSchema>
export const matchingAnimals: MatchingState['pets'] = ['gato', 'cão', 'peixe']
export function matchingPeople(launch: ToolLaunch) {
  return launch.variant === 0 ? ['Helena', 'Júlio', 'Dedé'] : ['Debinha', 'Helena', 'Júlio']
}
export function matchingClues(launch: ToolLaunch) {
  const names = matchingPeople(launch)
  return launch.variant === 0
    ? [`${names[0]} não tem o gato.`, `${names[1]} tem o peixe.`]
    : [`${names[2]} não tem o cão.`, `${names[0]} tem o peixe.`]
}
export function parseMatching(launch: ToolLaunch, raw: unknown) {
  ensureMode(launch, 'L15', ['associacoes-por-pistas'])
  const state = matchingSchema.parse(raw)
  if (new Set(state.pets).size !== 3 || new Set(state.eliminated).size !== state.eliminated.length)
    throw new Error('Cada pessoa tem um animal diferente, sem marca repetida.')
  return state
}
export function validMatching(launch: ToolLaunch, state: MatchingState) {
  return launch.variant === 0
    ? state.pets[0] !== 'gato' && state.pets[1] === 'peixe'
    : state.pets[2] !== 'cão' && state.pets[0] === 'peixe'
}
export function validEliminations(launch: ToolLaunch, state: MatchingState) {
  // A mark excludes an association, not just the currently displayed permutation.
  const solutions = matchingAnimals
    .flatMap((first) =>
      matchingAnimals.flatMap((second) =>
        matchingAnimals.map((third) => ({ pets: [first, second, third], eliminated: [] })),
      ),
    )
    .filter((candidate) => new Set(candidate.pets).size === 3 && validMatching(launch, candidate))
  return state.eliminated.every((cell) =>
    solutions.every(
      (solution) => solution.pets[Math.floor(cell / 3)] !== matchingAnimals[cell % 3],
    ),
  )
}
export const matchingTool: ToolModule = {
  family: 'L15',
  modes: ['associacoes-por-pistas'],
  parse: parseMatching,
}
