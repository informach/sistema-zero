import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import {
  canonicalLearnerRemovalConfirmation,
  LearnerRemovalReplySchema,
  learnerRemovalPurposeHash,
} from '../src/account-removal/learner'
import { LearnerRemovalReplySchema as portable } from '../src/account-removal/learner-view'

test('o contrato de interface é o mesmo do servidor e compila sem criptografia Node', async () => {
  expect(portable).toBe(LearnerRemovalReplySchema)
  const build = await Bun.build({
    entrypoints: [resolve(import.meta.dir, '../src/account-removal/learner-view.ts')],
    target: 'browser',
    write: false,
  })
  expect(build.success).toBe(true)
  expect(build.logs).toEqual([])
  expect(build.outputs).toHaveLength(1)
  const output = await build.outputs[0]?.text()
  expect(output).toBeString()
  expect(output).not.toContain('node:crypto')
  expect(output).not.toContain('timingSafeEqual')
})

test('o propósito conserva os bytes e o hash SHA256 nativo após separar a interface', () => {
  const record = {
    operationId: '11111111-1111-4111-8111-111111111111',
    target: { kind: 'learner_profile', profileId: '22222222-2222-4222-8222-222222222222' },
    requestedBy: '33333333-3333-4333-8333-333333333333',
    requestedAt: '2026-12-10T12:00:00.000Z',
    eraseAfter: '2026-12-17T12:00:00.000Z',
  }
  const bytes = JSON.stringify({ purpose: 'learner_removal_confirmation_v1', record })
  expect(canonicalLearnerRemovalConfirmation(record)).toBe(bytes)
  expect(learnerRemovalPurposeHash(record)).toBe(createHash('sha256').update(bytes).digest('hex'))
})
