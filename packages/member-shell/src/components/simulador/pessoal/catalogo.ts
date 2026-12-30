import type { AgeBand } from '@sistemazero/core/age-bands'

export type Editor = 'Texto' | 'Desenho' | 'Slides' | 'Planilha' | 'Geometria' | 'Fluxograma'
export type App = Editor | 'Calculadora' | 'Arquivos' | 'Digitação' | 'Oficina de Ideias'
export const nivel: Record<AgeBand, number> = {
  faisca: 0,
  explorador: 1,
  construtor: 2,
  inventor: 3,
  arquiteto: 4,
  visionario: 5,
  realizador: 6,
}
const praticas: App[] = ['Digitação', 'Oficina de Ideias']
const base: App[] = ['Desenho', 'Arquivos', ...praticas]
export function catalogo(faixa: AgeBand): App[] {
  const n = nivel[faixa]
  return [
    ...base,
    ...(n >= 1 ? ['Texto' as const] : []),
    ...(n >= 2 ? (['Slides', 'Calculadora'] as const) : []),
    ...(n >= 3 ? (['Planilha', 'Geometria', 'Fluxograma'] as const) : []),
  ]
}
export const atalhos: Record<AgeBand, App[]> = {
  faisca: base,
  explorador: ['Texto', ...base],
  construtor: ['Texto', 'Desenho', 'Slides', 'Arquivos', 'Digitação'],
  inventor: ['Desenho', 'Planilha', 'Fluxograma', 'Geometria', 'Arquivos'],
  arquiteto: ['Planilha', 'Geometria', 'Fluxograma', 'Texto', 'Arquivos'],
  visionario: ['Planilha', 'Slides', 'Texto', 'Fluxograma', 'Arquivos'],
  realizador: ['Texto', 'Planilha', 'Slides', 'Arquivos', 'Calculadora'],
}
export function nome(faixa: AgeBand, a: App) {
  if (faixa === 'faisca' && a === 'Arquivos') return 'Meus desenhos'
  if (faixa === 'faisca' && a === 'Desenho') return 'Pintar'
  return a
}
