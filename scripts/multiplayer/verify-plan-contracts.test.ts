import { expect, test } from 'bun:test'
import { verifyPlanContracts } from './verify-plan-contracts'

test('as 64 tarefas continuam únicas, ligadas e sem dependência circular', async () => {
  const result = await verifyPlanContracts()
  expect(result.tasks).toBe(64)
  expect(result.documents).toBe(11)
  expect(result.localLinks).toBeGreaterThan(40)
  expect(result.failures).toEqual([])
})
