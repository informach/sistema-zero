import { expect, test } from 'bun:test'
import { PendingLearningOperation } from '../src/lib/pending-learning-operation'

test('repetição conserva comando e nonce; a próxima tentativa confirmada recebe outro ID', () => {
  let sequence = 0
  const pending = new PendingLearningOperation(() => String(++sequence)),
    body = { answers: { q1: ['a'] } },
    first = pending.capture('learner:lesson:block', body)
  body.answers.q1 = ['b']
  expect(first.answers.q1).toEqual(['a'])
  expect(pending.capture('learner:lesson:block', { answers: { q1: ['a'] } }).operationId).toBe(
    first.operationId,
  )
  pending.confirmed(first.operationId)
  expect(pending.capture('learner:lesson:block', { answers: { q1: ['a'] } }).operationId).not.toBe(
    first.operationId,
  )
})

test('escopo e corpo distinguem intenções e um aceite tardio não limpa a intenção seguinte', () => {
  let sequence = 0
  const pending = new PendingLearningOperation(() => String(++sequence)),
    first = pending.capture('learner-A:lesson:block', { answers: { q1: ['a'] } }),
    changed = pending.capture('learner-A:lesson:block', { answers: { q1: ['b'] } })
  expect(changed.operationId).not.toBe(first.operationId)
  pending.confirmed(first.operationId)
  expect(pending.capture('learner-A:lesson:block', { answers: { q1: ['b'] } }).operationId).toBe(
    changed.operationId,
  )
  expect(
    pending.capture('learner-B:lesson:block', { answers: { q1: ['b'] } }).operationId,
  ).not.toBe(changed.operationId)
})
