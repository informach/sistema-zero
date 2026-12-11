import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { sessionUserFromClaims } from '../src/lib/session-claims'

test('projeção Admin preserva o SID regular, sem derivar autoridade do marcador', () => {
  const sub = randomUUID(),
    sid = randomUUID()
  expect(
    sessionUserFromClaims({
      typ: 'access',
      sub,
      sid,
      role: 'admin',
      status: 'active',
      firstName: 'Equipe',
    }),
  ).toMatchObject({
    id: sub,
    regularSessionId: sid,
    role: 'admin',
    status: 'active',
    firstName: 'Equipe',
  })
  expect(
    sessionUserFromClaims({ typ: 'refresh', sub, sid, role: 'admin', status: 'active' }),
  ).toBeNull()
})

test('suporte, perfil, Kids, desktop e SID ilegível não portam decisões sensíveis do Admin', () => {
  const base = {
    typ: 'access',
    sub: randomUUID(),
    sid: randomUUID(),
    role: 'admin',
    status: 'active',
  }
  for (const extra of [
    { sid: undefined },
    { sid: 'ilegivel' },
    { act: null },
    { pfl: null },
    { kids: null },
    { desktop: null },
  ])
    expect(sessionUserFromClaims({ ...base, ...extra })?.regularSessionId).toBeUndefined()
})
