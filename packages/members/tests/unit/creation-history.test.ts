import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ClassifyCreationHistorySchema,
  CreationHistoryKeySchema,
  CreationHistoryPlanSchema,
  CreationHistorySummarySchema,
  compareCreationHistoryKeys,
} from '../../src/domain/creations/creation-history'

const key = (scopeRef = 'Projeto-A') => ({
  userId: randomUUID(),
  physicalAudience: 'kids' as const,
  scope: 'item' as const,
  tool: 'molda' as const,
  scopeRef,
})
test('histórico normaliza UUID factual sem alterar itemId opaco ou omitir lesson-*', () => {
  const item = key('ABCD-Projeto'),
    parsed = CreationHistoryKeySchema.parse({
      ...item,
      userId: item.userId.toUpperCase(),
      tool: 'lesson-molda',
    })
  expect(parsed.userId).toBe(item.userId)
  expect(parsed.scopeRef).toBe('ABCD-Projeto')
  const op = randomUUID()
  expect(
    CreationHistoryKeySchema.parse({
      ...item,
      scope: 'causal_unit',
      tool: 'pinta',
      scopeRef: op.toUpperCase(),
    }).scopeRef,
  ).toBe(op)
})
test('referências físicas históricas seguem Unicode/Postgres e a ordem UTF8/C', () => {
  const item = key('😀'.repeat(64))
  expect(CreationHistoryKeySchema.safeParse(item).success).toBe(true)
  expect(CreationHistoryKeySchema.safeParse({ ...item, scopeRef: '😀'.repeat(65) }).success).toBe(
    false,
  )
  expect(CreationHistoryKeySchema.safeParse({ ...item, scopeRef: '\ud800' }).success).toBe(false)
  expect(
    compareCreationHistoryKeys({ ...item, scopeRef: '\ue000' }, { ...item, scopeRef: '😀' }),
  ).toBeLessThan(0)
})
test('captura permite coorte vazia mas recusa cursor fictício e chave sem fatos', () => {
  const id = randomUUID(),
    base = {
      id,
      capturedBy: randomUUID(),
      createdAt: '2026-12-03T00:00:00.000001Z',
      command: { id, after: null, limit: 1 },
      requestHash: 'a'.repeat(64),
      sourceHash: 'b'.repeat(64),
      source: { mode: 'legacy', version: 0, operationId: null },
      items: [],
      nextCursor: null,
    }
  expect(CreationHistoryPlanSchema.safeParse(base).success).toBe(true)
  expect(CreationHistoryPlanSchema.safeParse({ ...base, nextCursor: key() }).success).toBe(false)
  expect(
    CreationHistorySummarySchema.safeParse({
      key: key(),
      counts: {
        creations: 0,
        inventoryFloors: 0,
        studioHeads: 0,
        studioObjects: 0,
        pintaUnits: 0,
        pintaObjects: 0,
      },
      origins: [],
      originCount: 0,
      sourceHash: 'c'.repeat(64),
    }).success,
  ).toBe(false)
})
test('decisão não troca o UUID físico por outra conta e requer revisão explícita', () => {
  const item = key(),
    command = {
      id: randomUUID(),
      planId: randomUUID(),
      key: item,
      expectedSourceHash: 'a'.repeat(64),
      expectedIdentityHash: 'b'.repeat(64),
      expectedHeadId: null,
      decision: {
        kind: 'assign',
        subject: { kind: 'adult_account', accountId: item.userId },
        review: { kind: 'operator_attestation', reference: 'caso/123', sha256: 'c'.repeat(64) },
      },
    }
  expect(ClassifyCreationHistorySchema.safeParse(command).success).toBe(true)
  expect(
    ClassifyCreationHistorySchema.safeParse({
      ...command,
      decision: {
        ...command.decision,
        subject: { kind: 'adult_account', accountId: randomUUID() },
      },
    }).success,
  ).toBe(false)
  expect(
    ClassifyCreationHistorySchema.safeParse({
      ...command,
      decision: { kind: 'assign', subject: command.decision.subject },
    }).success,
  ).toBe(false)
})
