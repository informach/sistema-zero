// Superfície pública extraída do motor e26917c: geometria, controles e leitura de estado; sem avaliação.
// Adaptado de informach/informach-apps, Missão Saber, e26917c48774e10cd3587b060056de831790f597.
import type { ToolLaunch } from '../types'
export function assertMode(launch: ToolLaunch, family: string, modes: readonly string[]) {
  if (launch.family !== family || !modes.includes(launch.mode))
    throw new Error('Modo de laboratório inválido.')
  if (
    !Number.isInteger(launch.grade) ||
    launch.grade < 2 ||
    launch.grade > 12 ||
    ![0, 1].includes(launch.variant)
  )
    throw new Error('Faixa ou variante inválida.')
}
