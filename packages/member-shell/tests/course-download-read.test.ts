import { expect, mock, test } from 'bun:test'

mock.module('server-only', () => ({}))
const { captureCourseDownloadRead } = await import('../src/server/course-download-read')

import type { SessionUser } from '../src/lib/types'

const base = Date.parse('2026-12-02T12:00:00Z'),
  id = '11111111-1111-4111-8111-111111111111',
  sid = '22222222-2222-4222-8222-222222222222'
const user: SessionUser = {
  id,
  email: 'prova@example.test',
  firstName: 'Pessoa',
  lastName: 'Prova',
  role: 'customer',
  status: 'active',
  regularSessionId: sid,
  sessionExpiresAt: new Date(base + 3600000).toISOString(),
}
function receipt() {
  return {
    authority: {
      actor: { userId: id, sessionId: sid },
      subject: { kind: 'adult_account', accountId: id },
      sessionKind: 'regular',
      jwtExpiresAt: user.sessionExpiresAt,
    },
    checkedAt: new Date(base).toISOString(),
    validUntil: new Date(base + 1500).toISOString(),
  }
}
test('download não renova a janela original no transporte ou no cache e respeita o JWT', () => {
  let now = base + 1200
  const proof = captureCourseDownloadRead(receipt(), user, base + 1000, () => now)
  proof.assertCurrent()
  now = base + 1500
  expect(() => proof.assertCurrent()).toThrow()
  expect(() => captureCourseDownloadRead(receipt(), user, base + 1600, () => base + 1600)).toThrow()
  expect(() =>
    captureCourseDownloadRead(
      {
        ...receipt(),
        validUntil: new Date(base + 2000).toISOString(),
        authority: { ...receipt().authority, jwtExpiresAt: new Date(base + 1000).toISOString() },
      },
      user,
      base,
      () => base,
    ),
  ).toThrow()
})
test('mesmo UUID sem namespace ou SID original não transfere leitura entre aluno e adulto', () => {
  const input = receipt()
  expect(() =>
    captureCourseDownloadRead(
      {
        ...input,
        authority: {
          ...input.authority,
          actor: { userId: id, sessionId: '33333333-3333-4333-8333-333333333333' },
        },
      },
      user,
      base,
      () => base,
    ),
  ).toThrow()
  expect(() =>
    captureCourseDownloadRead(
      {
        ...input,
        authority: {
          ...input.authority,
          subject: { kind: 'learner_profile', profileId: id },
          sessionKind: 'study',
        },
      },
      user,
      base,
      () => base,
    ),
  ).toThrow()
  const parent: SessionUser = {
    ...user,
    regularSessionId: undefined,
    kids: { kind: 'parent', sessionId: sid, authenticatedAt: 1 },
  }
  expect(() => captureCourseDownloadRead(input, parent, base, () => base)).toThrow()
  captureCourseDownloadRead(
    { ...input, authority: { ...input.authority, sessionKind: 'parent' } },
    parent,
    base,
    () => base,
  ).assertCurrent()
})
