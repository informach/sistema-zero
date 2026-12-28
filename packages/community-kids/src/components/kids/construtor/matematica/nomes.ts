import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import type { NivelDoMapa } from '../../bibliotecas/mapas'

const semAcento = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export const levelNames = {
  basico: 'Básico',
  intermediario: 'Intermediário',
  inventor: 'Básico',
  'realizador-basico': 'Básico',
  'realizador-intermediario': 'Intermediário',
  'realizador-avancado': 'Avançado',
  'visionario-basico': 'Básico',
  'visionario-intermediario': 'Intermediário',
  'visionario-avancado': 'Avançado',
  'arquiteto-basico': 'Básico',
  'arquiteto-intermediario': 'Intermediário',
  'arquiteto-avancado': 'Avançado',
  'inventor-intermediario': 'Intermediário',
  'inventor-avancado': 'Avançado',
  avancado: 'Avançado',
} as const
export function mathBand(level: keyof typeof levelNames) {
  if (level.startsWith('realizador-')) return 'Realizador'
  if (level.startsWith('visionario-')) return 'Visionário'
  if (level.startsWith('arquiteto-')) return 'Arquiteto'
  return level.startsWith('inventor') ? 'Inventor' : 'Construtor'
}
/** A faixa e o nível deste mapa, com os nomes do design system. */
export const faixaDaMatematica = (level: keyof typeof levelNames) =>
  semAcento(mathBand(level)) as AgeBand
export const nivelDaMatematica = (level: keyof typeof levelNames) =>
  semAcento(levelNames[level]) as NivelDoMapa
