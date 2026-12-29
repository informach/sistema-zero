import { expect, test } from 'bun:test'
import {
  canonicalParentReportCommand,
  ParentReportAcceptanceCommandSchema,
  ParentReportAcceptanceContextSchema,
  parentReportIntentKey,
  parentReportWeekBounds,
} from '../src/parent-report-delivery/acceptance'
import { parentReportAcceptanceFixture } from './fixtures/parent-report-acceptance'

test('calendário semanal é civil SP semiaberto e rejeita datas impossíveis/semana não segunda', () => {
  expect(parentReportWeekBounds('w:2026-11-30')).toEqual({
    from: '2026-11-30T03:00:00.000Z',
    to: '2026-12-07T03:00:00.000Z',
  })
  for (const key of ['w:2026-02-30', 'w:0000-01-03', 'w:2026-12-01', 'w:2026-13-01'])
    expect(() => parentReportWeekBounds(key)).toThrow()
})
test('fingerprint exclui transporte mas preserva escopo/geração; normaliza destinatário como Message', () => {
  const first = parentReportAcceptanceFixture(),
    second = parentReportAcceptanceFixture('2026-12-04T20:00:01.000Z')
  expect(parentReportIntentKey(first.command)).toBe(parentReportIntentKey(second.command))
  const normalized = ParentReportAcceptanceCommandSchema.parse({
    ...first.command,
    recipient: { name: '  B atual  ', email: ' B@EXAMPLE.TEST ' },
  })
  expect(canonicalParentReportCommand(normalized)).toBe(canonicalParentReportCommand(first.command))
  const child = first.command.children[0]
  if (!child) throw new Error('Fixture sem perfil.')
  expect(
    canonicalParentReportCommand({
      ...first.command,
      children: [{ ...child, generationCreatedAt: '2026-07-01T12:00:00.654322Z' }],
    }),
  ).not.toBe(canonicalParentReportCommand(first.command))
})
test('comando não aceita subconjunto duplicado, nomes ou datas divergentes nem prova extra', () => {
  const { command } = parentReportAcceptanceFixture()
  const invalid = [
    { ...command, children: [...command.children, ...command.children] },
    { ...command, variables: { ...command.variables, nome: 'Outra pessoa' } },
    { ...command, report: { ...command.report, from: '2026-11-30T00:00:00Z' } },
    { ...command, recipient: { ...command.recipient, accountId: command.guardian.accountId } },
  ]
  for (const value of invalid)
    expect(ParentReportAcceptanceCommandSchema.safeParse(value).success).toBe(false)
})
test('contexto exige acceptedAt dentro da janela original e fim canônico da semana', () => {
  const request = parentReportAcceptanceFixture(),
    context = {
      schemaVersion: 1,
      purpose: 'weekly_parent_report_v2',
      intent: { guardian: request.command.guardian, weekKey: request.command.weekKey },
      intentKey: parentReportIntentKey(request.command),
      fingerprint: '1'.repeat(64),
      scopeFingerprint: '2'.repeat(64),
      authorizationSnapshotHash: '3'.repeat(64),
      originalWindow: request.window,
      authorityValidUntil: request.window.validUntil,
      admissionExpiresAt: '2026-12-07T03:00:00.000Z',
      acceptedAt: request.window.checkedAt,
    }
  expect(ParentReportAcceptanceContextSchema.safeParse(context).success).toBe(true)
  expect(
    ParentReportAcceptanceContextSchema.safeParse({
      ...context,
      acceptedAt: request.window.validUntil,
    }).success,
  ).toBe(false)
  expect(
    ParentReportAcceptanceContextSchema.safeParse({
      ...context,
      admissionExpiresAt: '2026-12-08T03:00:00.000Z',
    }).success,
  ).toBe(false)
})

test('limites de fio não permitem padding de nomes/email nem precisão ISO arbitrária', () => {
  const { command } = parentReportAcceptanceFixture()
  for (const value of [
    {
      ...command,
      recipient: { ...command.recipient, name: ' '.repeat(1024) + command.recipient.name },
    },
    {
      ...command,
      recipient: { ...command.recipient, email: ' '.repeat(1024) + command.recipient.email },
    },
    {
      ...command,
      report: { ...command.report, observedAt: `2026-12-04T20:00:00.${'0'.repeat(1000)}Z` },
    },
  ])
    expect(ParentReportAcceptanceCommandSchema.safeParse(value).success).toBe(false)
})
