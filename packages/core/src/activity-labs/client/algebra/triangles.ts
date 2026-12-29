// Superfície pública extraída do motor e26917c: geometria, controles e leitura de estado; sem avaliação.
// Adaptado de informach/informach-apps, Missão Saber, e26917c48774e10cd3587b060056de831790f597.
import { z } from 'zod'
import type { ToolLaunch, ToolModule } from '../types'
import { formatNumber, triangleFromSides } from './math'
import { assertMode } from './shared'
export const triangleModes = [
  'catetos-hipotenusa-e-quadrados',
  'cateto-desconhecido',
  'alturas-diagonais',
  'altura-para-area',
  'classificar-distancias',
  'angulos-e-paralelas',
  'circulos-e-tangentes',
  'construcoes',
  'razoes-triangulo',
  'angulos-notaveis',
  'lei-senos-cossenos',
  'area-seno',
  'alturas-distancias-navegacao',
]
export const triangleStateSchema = z
  .object({
    a: z.number().int().min(1).max(20),
    b: z.number().int().min(1).max(20),
    c: z.number().int().min(1).max(30),
    angle: z.number().int().min(15).max(150),
    secondAngle: z.number().int().min(15).max(150),
    radius: z.number().int().min(1).max(10),
    distance: z.number().int().min(2).max(25),
    ratio: z.enum(['seno', 'cosseno', 'tangente']),
    law: z.enum(['cossenos', 'senos']),
  })
  .strict()
export type TriangleState = z.infer<typeof triangleStateSchema>
export const radians = (degrees: number) => (degrees * Math.PI) / 180
export function parseTriangle(launch: ToolLaunch, raw: unknown) {
  assertMode(launch, 'L18', triangleModes)
  const state = triangleStateSchema.parse(raw)
  if (['cateto-desconhecido', 'altura-para-area'].includes(launch.mode) && state.c <= state.a)
    throw new Error('A hipotenusa deve ser maior que o cateto conhecido.')
  if (['classificar-distancias', 'construcoes'].includes(launch.mode))
    triangleFromSides(state.a, state.b, state.c)
  if (launch.mode === 'circulos-e-tangentes' && state.distance <= state.radius)
    throw new Error('O ponto externo deve estar além do raio da circunferência.')
  if (launch.mode === 'angulos-notaveis' && ![30, 45, 60].includes(state.angle))
    throw new Error('Escolha 30°, 45° ou 60° nesta experiência.')
  if (
    launch.mode === 'lei-senos-cossenos' &&
    state.law === 'senos' &&
    state.angle + state.secondAngle >= 180
  )
    throw new Error('A soma dos dois ângulos deve ser menor que 180°.')
  if (launch.mode === 'alturas-distancias-navegacao' && state.angle >= 90)
    throw new Error('O ângulo de elevação deve ser menor que 90°.')
  return state
}
export function triangleMeasures(launch: ToolLaunch, s: TriangleState) {
  const m = launch.mode
  if (m === 'cateto-desconhecido' || m === 'altura-para-area') {
    const height = Math.sqrt(s.c ** 2 - s.a ** 2)
    return {
      base: m === 'altura-para-area' ? 2 * s.a : s.a,
      x: m === 'altura-para-area' ? s.a : 0,
      height,
      third: s.c,
      area: (m === 'altura-para-area' ? s.a : s.a / 2) * height,
    }
  }
  if (['classificar-distancias', 'construcoes'].includes(m)) {
    const result = triangleFromSides(s.a, s.b, s.c)
    return { base: s.c, x: result.x, height: result.height, third: s.a, area: result.area }
  }
  if (['area-seno', 'lei-senos-cossenos'].includes(m)) {
    if (m === 'lei-senos-cossenos' && s.law === 'senos') {
      const sideB = (s.a * Math.sin(radians(s.secondAngle))) / Math.sin(radians(s.angle))
      const sideC =
        (s.a * Math.sin(radians(180 - s.angle - s.secondAngle))) / Math.sin(radians(s.angle))
      const result = triangleFromSides(s.a, sideB, sideC)
      return { base: sideC, x: result.x, height: result.height, third: sideB, area: result.area }
    }
    const x = s.b * Math.cos(radians(s.angle)),
      height = s.b * Math.sin(radians(s.angle))
    return {
      base: s.a,
      x,
      height,
      third: Math.sqrt(s.a ** 2 + s.b ** 2 - 2 * s.a * s.b * Math.cos(radians(s.angle))),
      area: (s.a * height) / 2,
    }
  }
  if (m === 'alturas-distancias-navegacao') {
    const height = s.distance * Math.tan(radians(s.angle))
    return {
      base: s.distance,
      x: 0,
      height,
      third: Math.hypot(s.distance, height),
      area: (s.distance * height) / 2,
    }
  }
  if (m === 'angulos-notaveis') {
    const height = s.b * Math.sin(radians(s.angle)),
      base = s.b * Math.cos(radians(s.angle))
    return { base, x: 0, height, third: s.b, area: (base * height) / 2 }
  }
  return { base: s.b, x: 0, height: s.a, third: Math.hypot(s.a, s.b), area: (s.a * s.b) / 2 }
}
export function triangleSummary(launch: ToolLaunch, s: TriangleState) {
  const m = launch.mode
  if (m === 'angulos-e-paralelas')
    return `Duas retas paralelas cortadas por uma transversal; ângulo marcado ${s.angle}°. Ângulos adjacentes na mesma reta somam 180°.`
  if (m === 'circulos-e-tangentes')
    return `Circunferência de raio ${s.radius}; distância do ponto externo ao centro ${s.distance}. O raio até o ponto de tangência é perpendicular à tangente.`
  const shape = triangleMeasures(launch, s)
  return `Base ${formatNumber(shape.base)}, altura perpendicular ${formatNumber(shape.height)}, área ${formatNumber(shape.area)}. ${m === 'lei-senos-cossenos' ? (s.law === 'senos' ? `Lei dos senos; ângulos A=${s.angle}° e B=${s.secondAngle}°; lado a=${s.a} oposto a A.` : `Lei dos cossenos; lados ${s.a} e ${s.b}; ângulo incluído ${s.angle}°.`) : `Parâmetros a=${s.a}, b=${s.b}, c=${s.c}, ângulo ${s.angle}°.`} Medidas em unidades de comprimento; área em unidades quadradas.`
}
export const trianglesTool: ToolModule = {
  family: 'L18',
  modes: triangleModes,
  parse: parseTriangle,
}
