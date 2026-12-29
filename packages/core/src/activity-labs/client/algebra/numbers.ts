// Superfície pública extraída do motor e26917c: geometria, controles e leitura de estado; sem avaliação.
// Adaptado de informach/informach-apps, Missão Saber, e26917c48774e10cd3587b060056de831790f597.
import { z } from 'zod'
import type { ToolLaunch, ToolModule } from '../types'
import { divisors, modulo, primeFactors } from './math'
import { assertMode } from './shared'
export const numberModes = [
  'classes-de-resto',
  'pares-e-restos',
  'invariante',
  'paridade',
  'classes-e-multiplos',
  'ciclos-e-algarismos',
  'quociente-e-resto',
  'divisibilidade',
  'aritmetica-modular',
  'multiplas-condicoes',
  'restos',
  'processos-invariantes',
  'primos-divisores',
  'mdc-mmc',
  'modulo-potencias',
  'digitos-bases',
  'inteiros',
  'invariantes',
]
export const numberStateSchema = z
  .object({
    n: z.number().int().min(0).max(240),
    divisor: z.number().int().min(2).max(16),
    modulus: z.number().int().min(2).max(12),
    exponent: z.number().int().min(0).max(16),
    other: z.number().int().min(1).max(120),
    base: z.number().int().min(2).max(16),
    step: z.number().int().min(1).max(12),
    count: z.number().int().min(0).max(24),
    findLcm: z.boolean(),
    remainderA: z.number().int().min(0).max(15),
    remainderB: z.number().int().min(0).max(11),
  })
  .strict()
export type NumberState = z.infer<typeof numberStateSchema>
export function factorTreeSteps(n: number) {
  const primes = primeFactors(n)
  let remaining = n
  return primes.slice(0, -1).map((factor) => {
    const value = remaining
    remaining /= factor
    return { value, factor, remaining }
  })
}
export const invariantModes = ['invariante', 'processos-invariantes', 'invariantes', 'inteiros']
export function parseNumber(launch: ToolLaunch, raw: unknown): NumberState {
  assertMode(launch, 'L10', numberModes)
  const state = numberStateSchema.parse(raw)
  if (state.remainderA >= state.divisor || state.remainderB >= state.modulus)
    throw new Error('O resto deve ser menor que o divisor e não negativo.')
  if (['primos-divisores', 'mdc-mmc'].includes(launch.mode) && state.n < 1)
    throw new Error('Fatoração e lista de divisores usam inteiros positivos neste modo.')
  if (['ciclos-e-algarismos', 'modulo-potencias'].includes(launch.mode) && state.n === 0)
    throw new Error(
      'Neste modo de ciclos de potências, use uma base positiva para comparar também o expoente zero.',
    )
  return state
}
export function modularOrbit(s: NumberState) {
  const values: number[] = []
  let value = modulo(s.n, s.modulus)
  do {
    values.push(value)
    value = modulo(value + s.step, s.modulus)
  } while (value !== values[0])
  return values
}
export function numberSummary(launch: ToolLaunch, s: NumberState) {
  if (['paridade', 'pares-e-restos'].includes(launch.mode))
    return `${s.n} objetos: ${Math.floor(s.n / 2)} pares completos e ${s.n % 2} objeto sem par. A pergunta investiga ${s.n}, que é ${s.n % 2 ? 'ímpar' : 'par'}.`
  if (launch.mode === 'digitos-bases')
    return `Número decimal ${s.n}; base ${s.base}; algarismos A até F representam 10 até 15 quando necessários.`
  if (launch.mode === 'primos-divisores')
    return `${s.n}: fatores primos ${s.n === 1 ? 'nenhum (1 não é primo)' : primeFactors(s.n).join(' × ')}; divisores positivos ${divisors(s.n).join(', ')}.`
  if (launch.mode === 'mdc-mmc')
    return `Números ${s.n} e ${s.other}; investigar ${s.findLcm ? 'mínimo múltiplo comum' : 'máximo divisor comum'}.`
  if (launch.mode === 'multiplas-condicoes')
    return `Restos exigidos: ${s.remainderA} por ${s.divisor} e ${s.remainderB} por ${s.modulus}. Número de teste ${s.n}: restos ${s.n % s.divisor} e ${s.n % s.modulus}, respectivamente.`
  if (['ciclos-e-algarismos', 'modulo-potencias'].includes(launch.mode))
    return `Potência ${s.n}^${s.exponent}; divisor ${s.modulus}. O relógio representa o resto da potência, não o resto da base nem uma soma de passos.`
  if (invariantModes.includes(launch.mode))
    return `Partida ${s.n}; alvo ${s.other}; operações permitidas: somar ou subtrair ${s.step}. Restos pela quantidade preservada ${s.step}: partida ${s.n % s.step}, alvo ${s.other % s.step}.`
  if (['classes-e-multiplos', 'aritmetica-modular'].includes(launch.mode))
    return `Começo ${s.n}; relógio com ${s.modulus} posições; ${s.count} passos de ${s.step}. Valor após os passos ${s.n + s.count * s.step}, posição no relógio ${modulo(s.n + s.count * s.step, s.modulus)}.`
  return `${s.n} = ${s.divisor} × ${Math.floor(s.n / s.divisor)} + ${s.n % s.divisor}. Há ${Math.floor(s.n / s.divisor)} grupos completos de ${s.divisor} e resto ${s.n % s.divisor}, menor que o divisor.`
}
export const numbersTool: ToolModule = {
  family: 'L10',
  modes: numberModes,
  parse: parseNumber,
}
