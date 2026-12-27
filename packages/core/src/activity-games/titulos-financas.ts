import type { ArquitetoConfig } from './arquiteto-regras'
import type { FinanceTier } from './construtor-financas'
export const constructorTitle = (title: string, tier: FinanceTier = 'basico') =>
  title +
  ' · Finanças do Construtor' +
  (tier === 'avancado' ? ' · Avançado' : tier === 'intermediario' ? ' · Intermediário' : '')
export const inventorTitle = (title: string, tier?: 'intermediario' | 'avancado') =>
  title +
  ' · Finanças do Inventor · ' +
  (tier === 'avancado' ? 'Avançado' : tier ? 'Intermediário' : 'Básico')
export const realizadorTitle = (title: string, tier?: 'intermediario' | 'avancado') =>
  title +
  ' · Finanças do Realizador · ' +
  (tier === 'avancado' ? 'Avançado' : tier ? 'Intermediário' : 'Básico')
export const visionarioTitle = (title: string, tier?: ArquitetoConfig['tier']) =>
  title +
  ' · Finanças do Visionário · ' +
  (tier === 'avancado' ? 'Avançado' : tier ? 'Intermediário' : 'Básico')
export const arquitetoTitle = (title: string, tier?: ArquitetoConfig['tier']) =>
  title +
  ' · Finanças do Arquiteto · ' +
  (tier === 'avancado' ? 'Avançado' : tier ? 'Intermediário' : 'Básico')
