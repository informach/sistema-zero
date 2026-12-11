import { describe, expect, test } from 'bun:test'
import { AGE_BANDS } from '../age-bands'
import { pedagogicalGuideForBand, pedagogicalGuideObservation, searchPedagogicalGuide } from '.'
import official from './official.json'

describe('referencial oficial', () => {
  test('preserva sete faixas completas e a proveniência de cada parágrafo', () => {
    expect(Object.keys(official.bands)).toEqual([...AGE_BANDS])
    expect(official.sourceSha256).toMatch(/^[a-f0-9]{64}$/)
    for (const band of AGE_BANDS) {
      const sections = pedagogicalGuideForBand(band)
      expect(sections.some((s) => s.title === 'O que observar na chegada')).toBe(true)
      expect(
        sections.some((s) => s.title === 'Habilidades relacionadas às ferramentas de criação'),
      ).toBe(true)
      const rows = sections.flatMap((s) => s.paragraphs)
      expect(rows.length).toBeGreaterThan(500)
      for (const row of rows) expect(row.id).toBe(`2026-12-06:p${row.paragraph}`)
    }
  })
  test('busca sem acentos preserva todo o contexto da seção', () => {
    const sections = pedagogicalGuideForBand('faisca')
    const found = searchPedagogicalGuide(sections, 'computacao')
    expect(found.length).toBeGreaterThan(0)
    expect(found.every((s) => sections.includes(s))).toBe(true)
    expect(searchPedagogicalGuide(sections, 'zzzinexistente')).toHaveLength(0)
    expect(searchPedagogicalGuide(sections, '')).toHaveLength(sections.length)
  })
  test('mantém os quatro registros contextuais e não altera a fonte', () => {
    const text = pedagogicalGuideObservation()
      .flatMap((s) => [s.title, ...s.paragraphs.map((r) => r.text)])
      .join(' ')
    for (const state of [
      'Ainda não observado',
      'Com modelo ou colaboração',
      'Com pista durante a tarefa',
      'Com autonomia nesta situação',
    ])
      expect(text).toContain(state)
    const sections = pedagogicalGuideForBand('faisca')
    ;(sections[0] as { title: string }).title = 'alterado'
    expect(pedagogicalGuideForBand('faisca')[0]?.title).not.toBe('alterado')
  })
})
