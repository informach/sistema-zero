import { expect, test } from 'bun:test'
import { buildParentReportCommand } from '../../src/application/parent-report/parent-report-command'
import {
  REPORT_AT,
  REPORT_WEEK,
  reportChild,
  reportFacts,
  reportRecipient,
} from '../support/parent-report-current-fixture'
import { requiredFixtureItem } from '../support/required-fixture-item'

function fixture() {
  const recipient = reportRecipient(),
    child = reportChild(recipient.accountId),
    facts = reportFacts(child.identity.profileId)
  return {
    recipient,
    children: [child],
    facts: [facts],
    weekKey: REPORT_WEEK,
    observedAt: new Date(REPORT_AT).toISOString(),
    kidsUrl: 'https://kids.example.invalid/base',
  }
}
test('projetor preserva sujeito infantil de UUID igual ao adulto, geração/versões e período único', () => {
  const input = fixture()
  requiredFixtureItem(input.facts, 0).week.lessonsCompleted = 1
  requiredFixtureItem(input.facts, 0).skills.week = [{ skill: 'testar', count: 3 }]
  requiredFixtureItem(input.facts, 0).skills.highlight = {
    skill: 'testar',
    kind: 'objective',
    label: 'Faça a nave atirar',
    attempts: 3,
    lessonTitle: 'Nave',
  }
  const command = buildParentReportCommand(input)
  expect(command.children).toEqual(input.children)
  expect(command.guardian.generationCreatedAt).toBe(input.recipient.generationCreatedAt)
  expect(command.report).toEqual({ from: '2026-11-30T03:00:00.000Z', observedAt: input.observedAt })
  expect(command.variables.resumo).toContain('1 aula concluída')
  expect(command.variables.resumo).toContain('praticou testar e corrigir')
  expect(command.variables.resumo).toContain('Lia verificou o projeto 3 vezes')
  expect(command.variables.resumo).not.toContain('adquiriu')
  expect(command.variables.link).toBe('https://kids.example.invalid/pais/familia')
})
test('agregado ausente e recortes são explícitos, nunca falso zero ou semana tranquila', () => {
  const input = fixture()
  requiredFixtureItem(input.facts, 0).limits.skills = true
  const summary = buildParentReportCommand(input).variables.resumo
  expect(summary).toContain('XP ainda não disponível')
  expect(summary).toContain('recorte de registros')
  expect(summary).toContain('jogos desta semana não estão disponíveis')
  expect(summary).not.toContain('0 XP')
  expect(summary).not.toContain('sem atividade')
})
test('conjunto faltante/duplicado/excedente, semana divergente e URL ausente recusam', () => {
  const input = fixture()
  expect(() => buildParentReportCommand({ ...input, facts: [] })).toThrow()
  expect(() =>
    buildParentReportCommand({
      ...input,
      facts: [...input.facts, requiredFixtureItem(input.facts, 0)],
    }),
  ).toThrow()
  expect(() => buildParentReportCommand({ ...input, children: [] })).toThrow()
  expect(() =>
    buildParentReportCommand({ ...input, observedAt: '2026-12-07T03:00:00.000Z' }),
  ).toThrow()
  expect(() => buildParentReportCommand({ ...input, kidsUrl: '' })).toThrow()
})
test('corte determinístico de detalhes mantém100 crianças e marcador+link dentro de40000', () => {
  const input = fixture(),
    children = Array.from({ length: 100 }, (_, index) => ({
      ...reportChild(),
      name: `${index}-`.padEnd(200, 'x'),
    })),
    facts = children.map((child) => {
      const row = reportFacts(child.identity.profileId)
      row.learningTopics = [
        {
          lessonId: child.identity.profileId,
          lessonTitle: 'Título'.repeat(2000),
          topics: ['Explorou o modelo'],
        },
      ]
      return row
    }),
    command = buildParentReportCommand({ ...input, children, facts }),
    reordered = buildParentReportCommand({
      ...input,
      children: [...children].reverse(),
      facts: [...facts].reverse(),
    })
  expect(command).toEqual(reordered)
  expect(command.variables.resumo.length).toBeLessThanOrEqual(40000)
  expect(command.variables.resumo).toContain('Resumo parcial')
  expect(command.variables.resumo).toContain(command.variables.link)
  expect(command.children).toHaveLength(100)
  for (const child of children) expect(command.variables.resumo).toContain(`⭐ ${child.name}`)
})
