// Superfície pública extraída do motor e26917c: geometria, controles e leitura de estado; sem avaliação.
// Adaptado de informach/informach-apps, Missão Saber, e26917c48774e10cd3587b060056de831790f597.
import { z } from 'zod'
import type { ToolLaunch, ToolModule } from '../types'
import { assertMode } from './shared'
export const planeModes = ['circulos-medidas-e-angulos', 'poligonos-angulos']
export const circleMetricSchema = z.enum(['circumference', 'area', 'arc', 'sector', 'inscribed'])
export const polygonMetricSchema = z.enum(['sum', 'regular', 'exterior', 'missing'])
export const planeSchema = z
  .object({
    radius: z.number().int().min(1).max(10),
    angle: z.number().int().min(10).max(350),
    circleMetric: circleMetricSchema,
    sides: z.number().int().min(3).max(12),
    polygonMetric: polygonMetricSchema,
    firstAngle: z.number().int().min(10).max(150),
    secondAngle: z.number().int().min(10).max(150),
  })
  .strict()
  .refine(
    (value) => value.firstAngle + value.secondAngle < 180,
    'Os dois ângulos do triângulo precisam somar menos de 180°.',
  )
export type PlaneState = z.infer<typeof planeSchema>
export const circleMetrics = {
  circumference: 'Comprimento da circunferência (cm)',
  area: 'Área do círculo (cm²)',
  arc: 'Comprimento do arco (cm)',
  sector: 'Área do setor (cm²)',
  inscribed: 'Ângulo inscrito (graus)',
}
export const polygonMetrics = {
  sum: 'Soma dos ângulos internos (graus)',
  regular: 'Um ângulo interno do polígono regular (graus)',
  exterior: 'Um ângulo externo do polígono regular (graus)',
  missing: 'Terceiro ângulo do triângulo (graus)',
}
export function parsePlane(launch: ToolLaunch, raw: unknown) {
  assertMode(launch, 'L18', planeModes)
  return planeSchema.parse(raw)
}
export function planeSummary(launch: ToolLaunch, state: PlaneState) {
  if (launch.mode === 'poligonos-angulos')
    return state.polygonMetric === 'missing'
      ? `Triângulo com ângulos ${state.firstAngle}° e ${state.secondAngle}°. Investigar o terceiro ângulo.`
      : `Polígono convexo regular de ${state.sides} lados, dividido a partir de um vértice em ${state.sides - 2} triângulos. Investigar: ${polygonMetrics[state.polygonMetric]}.`
  return `Círculo de raio ${state.radius} cm; arco destacado com ângulo central ${state.angle}°. Investigar: ${circleMetrics[state.circleMetric]}.`
}
export const planeTool: ToolModule = {
  family: 'L18',
  modes: planeModes,
  parse: parsePlane,
}
