// Superfície pública extraída do motor e26917c: geometria, controles e leitura de estado; sem avaliação.
// Adaptado de informach/informach-apps, Missão Saber, e26917c48774e10cd3587b060056de831790f597.
import type { ToolLaunch } from '../types'
export function ensureMode(launch: ToolLaunch, family: string, modes: readonly string[]) {
  if (
    launch.family !== family ||
    !modes.includes(launch.mode) ||
    !Number.isInteger(launch.grade) ||
    launch.grade < 2 ||
    launch.grade > 12 ||
    (launch.variant !== 0 && launch.variant !== 1)
  ) {
    throw new Error('Experiência ou faixa escolar inválida.')
  }
}
export function decimal(value: number, places = 2) {
  return value.toLocaleString('pt-BR', { maximumFractionDigits: places })
}
export function money(cents: number) {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}
export function fraction(numerator: number, denominator: number) {
  if (denominator === 0) return 'não definida'
  let a = Math.abs(numerator)
  let b = Math.abs(denominator)
  while (b !== 0) {
    const next = a % b
    a = b
    b = next
  }
  return `${numerator / (a || 1)}/${denominator / (a || 1)}`
}
