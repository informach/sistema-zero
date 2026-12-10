import { expect, test } from 'bun:test'
import { familyContinuityMilestones, familyDependentStage } from './policy'

test('autonomia aos 18 é independente da permanência no pacote até o aniversário de 25', () => {
  expect(familyDependentStage('2008-12-10', '2026-12-09')).toBe('minor')
  expect(familyDependentStage('2008-12-10', '2026-12-10')).toBe('adult_dependent')
  expect(familyDependentStage('2008-12-10', '2033-12-09')).toBe('adult_dependent')
  expect(familyDependentStage('2008-12-10', '2033-12-10')).toBe('independent')
})

test('os marcos usam o dia civil de São Paulo e normalizam aniversário bissexto em 01/03', () => {
  expect(familyContinuityMilestones('2008-02-29')).toEqual({
    autonomyAt: '2026-03-01T03:00:00.000Z',
    dependentUntil: '2033-03-01T03:00:00.000Z',
  })
  expect(familyDependentStage('2008-02-29', '2026-02-28')).toBe('minor')
  expect(familyDependentStage('2008-02-29', '2026-03-01')).toBe('adult_dependent')
  expect(familyContinuityMilestones('1989-12-10')?.dependentUntil).toBe('2014-12-10T02:00:00.000Z')
})

test('dados ausentes, datas inexistentes ou futuras não inventam idade nem autonomia', () => {
  for (const birthDate of [null, '', '2008-02-31', '2027-01-01'])
    expect(familyDependentStage(birthDate, '2026-12-10')).toBe('unknown')
  expect(familyContinuityMilestones(null)).toBeNull()
  expect(familyContinuityMilestones('2008-02-31')).toBeNull()
})

test('o limite usa o primeiro instante do dia quando o horário de verão suprimiu a meia-noite', () => {
  expect(familyContinuityMilestones('2000-11-04')?.autonomyAt).toBe('2018-11-04T03:00:00.000Z')
})
