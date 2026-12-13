import { expect, test } from 'bun:test'
import { pythonCheckOwnerSha256 } from '../../src/domain/studio/python-check-owner'

test('owner correlation preserves the existing public family and school digests', () => {
  // Fixed public-grader protocol vectors, independently calculated over UTF-8 JSON.
  expect(pythonCheckOwnerSha256({ userId: 'child', accountId: 'account' })).toBe(
    '09cffbe7ab87ecbfbf0df0cce737faf3e3104334dee7cc1d78b73bf64e93d175',
  )
  expect(pythonCheckOwnerSha256({ userId: 'school-child', accountId: null })).toBe(
    '9a1a29ff7c421221c840ac25148ef0e4514bc38ecd52ec607375572852b02266',
  )
})

test('an explicit school profile cannot reuse another profile or its family correlation', () => {
  const owners = [
    { userId: 'child', accountId: null },
    { userId: 'other-child', accountId: null },
    { userId: 'child', accountId: 'family' },
    { userId: 'child', accountId: 'other-family' },
    { userId: 'child', accountId: 'null' },
  ]
  expect(new Set(owners.map(pythonCheckOwnerSha256)).size).toBe(owners.length)
})

test('missing or malformed host identities are not converted to a school context', () => {
  for (const owner of [
    null,
    {},
    { userId: 'child' },
    { userId: 'child', accountId: undefined },
    { userId: 'child', accountId: '' },
    { userId: 'child', accountId: ' ' },
    { userId: '', accountId: null },
    { userId: ' ', accountId: null },
    { userId: 'x'.repeat(513), accountId: null },
    { userId: 'child', accountId: 'family', sessionId: 'not-a-profile' },
  ])
    expect(() => Reflect.apply(pythonCheckOwnerSha256, undefined, [owner])).toThrow(
      'verificação Python está indisponível',
    )
})
