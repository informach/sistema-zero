import { describe, expect, test } from 'bun:test'
import {
  isSkillId,
  isSkillList,
  PARENT_ENTRY_COURSE,
  SKILL_IDS,
  SKILLS,
  skillHighlightSentence,
  skillPracticeText,
  skillTimesLabel,
  sortSkillCounts,
} from '../src/skills'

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

describe('a soma para a família (lote 6)', () => {
  test('ordena da mais praticada para a menos, só as que apareceram, e escreve no meio da frase', () => {
    const counts = sortSkillCounts({ testar: 7, passos: 9, criar: 0, dividir: 7 })
    expect(counts).toEqual([
      { skill: 'passos', count: 9 },
      { skill: 'dividir', count: 7 },
      { skill: 'testar', count: 7 },
    ])
    expect(skillPracticeText(counts)).toBe('pensar em passos e dividir o problema')
    expect(skillPracticeText(counts, 3)).toBe(
      'pensar em passos, dividir o problema e testar e corrigir',
    )
    expect(skillPracticeText([])).toBeNull()
    expect(skillTimesLabel(1)).toBe('1 vez')
    expect(skillTimesLabel(9)).toBe('9 vezes')
  })

  test('o fato da semana usa o nome da criança, nunca pronome', () => {
    const objetivo = skillHighlightSentence('Theo', {
      skill: 'testar',
      kind: 'objective',
      label: 'Faça a nave atirar',
      attempts: 4,
      lessonTitle: 'Aula 5',
    })
    expect(objetivo).toBe(
      'Theo verificou o projeto 4 vezes até cumprir “Faça a nave atirar”, e conseguiu.',
    )
    expect(
      skillHighlightSentence('Lia', {
        skill: 'passos',
        kind: 'objective',
        label: 'Use um laço',
        attempts: 1,
        lessonTitle: 'A',
      }),
    ).toBe('Lia cumpriu “Use um laço” na primeira verificação do projeto.')
    expect(
      skillHighlightSentence('Lia', {
        skill: 'planejar',
        kind: 'sections',
        count: 3,
        lessonTitle: 'Aula 4',
      }),
    ).toBe('Lia concluiu 3 partes de aula que praticam esta habilidade, a última em “Aula 4”.')
    for (const id of SKILL_IDS) {
      expect(SKILLS[id].support).not.toMatch(/\b(ele|ela|dele|dela)\b/i)
      expect(SKILLS[id].parentLesson.courseSlug).toBe('transformando-o-vilao-em-aliado')
    }
  })

  test('lote 14: o curso para pais de entrada é o das dicas do Mapa', () => {
    expect(PARENT_ENTRY_COURSE).toEqual({
      courseSlug: 'transformando-o-vilao-em-aliado',
      courseTitle: 'Transformando o vilão em aliado',
    })
    for (const id of SKILL_IDS) expect(SKILLS[id].parentLesson).toMatchObject(PARENT_ENTRY_COURSE)
    expect(Object.isFrozen(PARENT_ENTRY_COURSE)).toBe(true)
  })
})
