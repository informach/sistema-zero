import { describe, expect, test } from 'bun:test'
import {
  BNCC_SKILLS,
  bnccComponentLabel,
  bnccSkillsForBand,
  bnccYears,
  findBnccSkill,
  isBnccCode,
} from './index'

describe('catálogo da BNCC', () => {
  test('todo código do catálogo segue o padrão e não repete', () => {
    const codes = BNCC_SKILLS.map((skill) => skill.code)
    expect(codes.length).toBeGreaterThan(1500)
    expect(new Set(codes).size).toBe(codes.length)
    for (const code of codes) expect(isBnccCode(code)).toBe(true)
  })

  test('os anos de referência saem do código', () => {
    expect(bnccYears('EF03CO02')).toEqual([3])
    expect(bnccYears('EF15LP01')).toEqual([1, 2, 3, 4, 5])
    expect(bnccYears('EF69LP01')).toEqual([6, 7, 8, 9])
    expect(bnccYears('EI03CO01')).toEqual(['ei'])
    expect(bnccYears('EM13MAT301')).toEqual(['em'])
    expect(bnccYears('XX')).toEqual([])
  })

  test('habilidades conhecidas do guia estão no catálogo', () => {
    expect(findBnccSkill('EF03CO02')?.text).toContain('algoritmos')
    expect(findBnccSkill('EI03CO04')?.document).toBe('computacao')
    expect(bnccComponentLabel('EF03MA01')).toBe('Matemática')
    expect(bnccComponentLabel('EI03EF01')).toBe('Escuta, fala, pensamento e imaginação')
  })

  test('cada faixa pega os anos de referência do guia', () => {
    const explorador = bnccSkillsForBand('explorador').map((skill) => skill.code)
    expect(explorador).toContain('EF03CO02')
    expect(explorador).toContain('EF02CO02')
    expect(explorador).toContain('EF15LP01')
    expect(explorador).not.toContain('EF04CO01')
    expect(bnccSkillsForBand('faisca').map((skill) => skill.code)).toContain('EI03CO04')
    expect(bnccSkillsForBand('realizador')).toEqual([])
  })
})
