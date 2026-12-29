import assert from 'node:assert/strict'
import { test } from 'node:test'
import { classifyOperationalFailure } from './operational-failure.mjs'

test('distinguishes provider access, missing objects and timeout without exposing bodies', () => {
  const secret = 'Bearer synthetic-private-token user@private.test [code: 123456]'
  for (const [stderr, expected] of [
    ['Authentication error [code: 10000]', 'authentication'],
    ['Request returned 403', 'permission'],
    ['The specified key does not exist', 'not_found'],
    ['NoSuchKey', 'not_found'],
    ['[hosted-stage:invalid-project]', 'hosted-invalid-project'],
    ['[hosted-stage:private-value]', 'unclassified'],
    ['Unrecognized provider response', 'unclassified'],
  ]) {
    const result = classifyOperationalFailure('', `${stderr} ${secret}`)
    assert.equal(result, expected)
    assert(!result.includes(secret) && !result.includes('private') && !result.includes('123456'))
  }
  assert.equal(classifyOperationalFailure('', secret, true), 'timeout')
  assert.equal(classifyOperationalFailure('', Object.create(null)), 'unclassified')
})
