import { describe, expect, test } from 'bun:test'
import {
  type CreatorToolName,
  MOLDA_TOOL_NAMES,
  PINTA_PIXEL_TOOL_NAMES,
  PINTA_VECTOR_TOOL_NAMES,
} from './tool-names'

const TABELAS: Record<string, Record<string, CreatorToolName>> = {
  'pinta vetor': PINTA_VECTOR_TOOL_NAMES,
  'pinta pixel': PINTA_PIXEL_TOOL_NAMES,
  molda: MOLDA_TOOL_NAMES,
}

describe('nomes e letras das ferramentas', () => {
  for (const [editor, tabela] of Object.entries(TABELAS)) {
    test(`${editor}: nome curto e letra única por editor`, () => {
      const letras = new Set<string>()
      for (const [id, ferramenta] of Object.entries(tabela)) {
        expect(ferramenta.nome.trim().length > 0).toBe(true)
        expect(ferramenta.nome.includes('—')).toBe(false)
        const letra = ferramenta.tecla
        expect(/^[A-Z]$/.test(letra)).toBe(true)
        expect(letras.has(letra)).toBe(false)
        letras.add(letra)
        expect(id.length > 0).toBe(true)
      }
    })
  }

  test('as letras do vetor são as do editor comum (catálogo do Pinta)', () => {
    expect(PINTA_VECTOR_TOOL_NAMES.select.tecla).toBe('V')
    expect(PINTA_VECTOR_TOOL_NAMES.brush.tecla).toBe('B')
    expect(PINTA_VECTOR_TOOL_NAMES.pen.tecla).toBe('P')
    expect(PINTA_PIXEL_TOOL_NAMES.pencil.tecla).toBe('P')
    expect(MOLDA_TOOL_NAMES.move.tecla).toBe('G')
    // As do Visionário: as Cotas no K e o Corte no C (livre no Molda; Ctrl+C segue copiar).
    expect(MOLDA_TOOL_NAMES.dimensions).toEqual({ nome: 'Cotas', tecla: 'K' })
    expect(MOLDA_TOOL_NAMES.section).toEqual({ nome: 'Corte', tecla: 'C' })
  })
})
