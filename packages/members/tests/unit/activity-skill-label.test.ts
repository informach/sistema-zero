import { expect, test } from 'bun:test'
import { activitySkillLabel } from '../../src/application/activity-attempts/activity-skill-label'

const math = 'sistemazero.matematica.olimpica'
test('a família lê a habilidade em vez de uma chave técnica', () => {
  expect(activitySkillLabel(math, 'f-operar')).toBe('Calcular e comparar quantidades')
  expect(activitySkillLabel(math, 'equacoes-em')).toBe('Equações e inequações')
  expect(activitySkillLabel(math, 'analitica3d')).toBe('Geometria analítica no espaço')
  expect(activitySkillLabel(`${math}.avaliacoes`, 'explorador-aula-03')).toBe('Matemática · Aula 3')
  expect(activitySkillLabel('informach.educacao-financeira', 'ef-guardar')).toBe(
    'Guardar para uma meta',
  )
})
test('mantém legendas livres, chaves desconhecidas e o vocabulário de outras fontes', () => {
  expect(activitySkillLabel('informach.missao-saber.acervo', 'precos')).toBe('Comparação de preços')
  expect(activitySkillLabel('informach.educacao-financeira', 'Comparar parcelas')).toBe(
    'Comparar parcelas',
  )
  expect(activitySkillLabel('outra', 'f-operar')).toBe('f-operar')
  expect(activitySkillLabel(math, 'constructor')).toBe('constructor')
})
