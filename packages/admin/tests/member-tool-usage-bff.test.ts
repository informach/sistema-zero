import { expect, test } from 'bun:test'
import { composeMemberToolUsage } from '../src/lib/member-tool-usage-bff'

const id = '10000000-0000-4000-8000-000000000001'
const child = { kind: 'learner_profile' as const, profileId: id }
const body = {
  subject: child,
  pensa: null,
  pinta: null,
  estudio: null,
  molda: null,
  clube: null,
  mural: null,
  states: {
    pensa: 'classification_pending',
    pinta: 'classification_pending',
    estudio: 'classification_pending',
    molda: 'classification_pending',
    clube: 'unavailable',
    mural: 'unavailable',
  },
}
test('BFF envia um sujeito explícito e preserva pendência sem consulta financeira de família', async () => {
  const calls: unknown[] = []
  const result = await composeMemberToolUsage(child, async (subject) => {
    calls.push(subject)
    return { status: 200, body }
  })
  expect(calls).toEqual([child])
  expect(result).toEqual({ status: 200, body })
})
test('resposta de adulto com UUID igual é recusada, assim como campos privados', async () => {
  for (const invalid of [
    { ...body, subject: { kind: 'adult_account', accountId: id } },
    { ...body, creatorAccountSnapshotId: id },
  ])
    expect(
      (await composeMemberToolUsage(child, async () => ({ status: 200, body: invalid }))).status,
    ).toBe(502)
})
test('fonte indisponível ou negada é propagada, nunca substituída por contadores zero', async () => {
  for (const status of [403, 503]) {
    const result = { status, body: { error: { code: 'UNAVAILABLE' } } }
    expect(await composeMemberToolUsage(child, async () => result)).toEqual(result)
  }
})
