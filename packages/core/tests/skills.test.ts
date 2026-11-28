import { describe, expect, test } from 'bun:test'
import { isSkillId, isSkillList, SKILL_IDS, SKILLS } from '../src/skills'

// Famílias e Escolas, lote 5: a lista única das seis habilidades e a régua da marcação.

describe('habilidades', () => {
  test('são seis, cada uma com nome, as três faces e os códigos da BNCC', () => {
    expect(SKILL_IDS).toHaveLength(6)
    for (const id of SKILL_IDS) {
      const skill = SKILLS[id]
      expect(skill.id).toBe(id)
      expect(skill.title.length).toBeGreaterThan(3)
      for (const face of [skill.inGame, skill.inLife, skill.records])
        expect(face.endsWith('.')).toBe(true)
      for (const code of skill.bncc) expect(code).toMatch(/^EF\d{2}CO\d{2}$/)
    }
    // Planejar e Persistir são competências gerais, sem código de Computação.
    expect(SKILLS.planejar.bncc).toEqual([])
    expect(SKILLS.persistir.bncc).toEqual([])
    expect(SKILLS.testar.bncc).toContain('EF07CO02')
  })

  test('a marcação aceita de 1 a 6 ids conhecidos, sem repetir', () => {
    expect(isSkillId('testar')).toBe(true)
    expect(isSkillId('Testar')).toBe(false)
    expect(isSkillList(['passos'])).toBe(true)
    expect(isSkillList([...SKILL_IDS])).toBe(true)
    for (const ruim of [[], ['passos', 'passos'], ['voar'], 'passos', null, [1]])
      expect(isSkillList(ruim)).toBe(false)
  })
})
