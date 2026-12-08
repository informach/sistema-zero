// Superfície pública extraída do motor e26917c: geometria, controles e leitura de estado; sem avaliação.
// Adaptado de informach/informach-apps, Missão Saber, e26917c48774e10cd3587b060056de831790f597.
import type { ToolLaunch } from '../types'
export type Rational = {
  numerator: bigint
  denominator: bigint
}
function gcd(a: bigint, b: bigint): bigint {
  return b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b)
}
export function rational(numerator: bigint, denominator = 1n): Rational {
  if (denominator === 0n) throw new Error('O denominador não pode ser zero.')
  const sign = denominator < 0n ? -1n : 1n
  const divisor = gcd(numerator, denominator)
  return { numerator: (sign * numerator) / divisor, denominator: (sign * denominator) / divisor }
}
export function fractionText(value: Rational): string {
  return value.denominator === 1n ? `${value.numerator}` : `${value.numerator}/${value.denominator}`
}
export function format(value: number): string {
  return value.toLocaleString('pt-BR', { maximumFractionDigits: 4, useGrouping: false })
}
export function requireMode<T>(
  launch: ToolLaunch,
  family: ToolLaunch['family'],
  cases: Record<string, T>,
): T {
  const definition = cases[launch.mode]
  if (launch.family !== family || !definition)
    throw new Error('Este modo não pertence à ferramenta.')
  return definition
}
