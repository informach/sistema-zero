import { expect, test } from 'bun:test'
import { AdultRemovalAdminRecoverySchema } from '@sistemazero/core/account-removal/admin'
import { collectAdultRemovalRecovery } from '../src/app/admin/usuarios/adult-removal-recovery'

const targetId = '11111111-1111-4111-8111-111111111111'
const operatorId = '22222222-2222-4222-8222-222222222222'
const firstId = '30000000-0000-4000-8000-000000000001'
const secondId = '30000000-0000-4000-8000-000000000002'
const target = { kind: 'adult_account', accountId: targetId }
const counts = {
  profiles: 1,
  guardianships: 1,
  financialFamilies: 1,
  memberships: 1,
  adultInstitutionLinks: 0,
}
const item = (id: string) => ({
  receipt: {
    id,
    target,
    state: 'draft',
    captureHash: 'a'.repeat(64),
    scopeHash: 'b'.repeat(64),
    capturedAt: '2026-12-01T12:00:00.000Z',
    expiresAt: '2026-12-31T12:00:00.000Z',
    snapshotState: 'retained',
    cancelledAt: null,
    counts,
  },
  reason: 'Análise administrativa solicitada pela família.',
  canConfirm: true,
})
const page = (ids: string[], nextCursor: string | null) =>
  AdultRemovalAdminRecoverySchema.parse({
    target,
    operatorId,
    executionState: 'paused',
    result: { state: 'cases', cases: ids.map(item), page: { limit: 20, nextCursor } },
  })
const operation = AdultRemovalAdminRecoverySchema.parse({
  target,
  operatorId,
  executionState: 'paused',
  result: {
    state: 'operation',
    operation: {
      operationId: secondId,
      caseId: firstId,
      target,
      state: 'confirmed',
      purposeHash: 'a'.repeat(64),
      confirmedAt: '2026-12-01T12:00:00.000Z',
      counts,
    },
  },
})
const collect = (
  read: (cursor: string | null) => Promise<unknown>,
  signal = new AbortController().signal,
) => collectAdultRemovalRecovery({ targetId, operatorId, read, signal })

test('recuperação reúne todas as páginas antes de publicar a seleção de casos', async () => {
  const cursors: (string | null)[] = []
  const result = await collect(async (cursor) => {
    cursors.push(cursor)
    return cursor === null ? page([firstId], firstId) : page([secondId], null)
  })
  expect(cursors).toEqual([null, firstId])
  expect(result.state).toBe('cases')
  if (result.state !== 'cases') throw new Error('Casos esperados.')
  expect(result.cases.map((entry) => entry.receipt.id)).toEqual([firstId, secondId])
})

test('operação confirmada durante a paginação tem precedência sobre os drafts', async () => {
  const result = await collect(async (cursor) =>
    cursor === null ? page([firstId], firstId) : operation,
  )
  expect(result).toMatchObject({ state: 'operation', operation: { operationId: secondId } })
})

test('mudança de alvo, operador, estado, página ou cursor nunca publica inventário parcial', async () => {
  for (const bad of [
    { ...page([], null), operatorId: firstId },
    { ...page([], null), target: { ...target, accountId: firstId } },
    { ...page([], null), executionState: 'enabled' },
    page([firstId], firstId),
    {
      ...page([], null),
      result: { state: 'cases', cases: [], page: { limit: 1, nextCursor: null } },
    },
  ]) {
    await expect(
      collect(async (cursor) => (cursor === null ? page([firstId], firstId) : bad)),
    ).rejects.toThrow()
  }
})

test('falha intermediária e resposta tardia após abort não abrem análise nova', async () => {
  await expect(
    collect(async (cursor) => {
      if (cursor) throw new Error('Fonte indisponível')
      return page([firstId], firstId)
    }),
  ).rejects.toThrow('Fonte indisponível')
  const controller = new AbortController()
  await expect(
    collect(async () => {
      controller.abort(new Error('Alvo mudou'))
      return page([], null)
    }, controller.signal),
  ).rejects.toThrow('Alvo mudou')
})

test('motivo expirado ou purgado é recusado pelo contrato, mesmo sem possibilidade de confirmar', async () => {
  for (const snapshotState of ['expired', 'purged']) {
    const entry = item(firstId)
    const result = {
      state: 'cases',
      cases: [{ ...entry, receipt: { ...entry.receipt, snapshotState }, canConfirm: false }],
      page: { limit: 20, nextCursor: null },
    }
    await expect(
      collect(async () => ({ target, operatorId, executionState: 'paused', result })),
    ).rejects.toThrow()
    expect(
      AdultRemovalAdminRecoverySchema.safeParse({
        target,
        operatorId,
        executionState: 'paused',
        result: { ...result, cases: result.cases.map((row) => ({ ...row, reason: null })) },
      }).success,
    ).toBe(true)
  }
})
