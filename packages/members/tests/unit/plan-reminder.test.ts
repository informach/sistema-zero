import { expect, test } from 'bun:test'
import type { PlanDay, PlanSettings } from '@sistemazero/core/course-tools/plan-commands'
import {
  checkStop,
  dedupe,
  nextReminder,
  shouldSend,
  signStop,
} from '../../src/application/learning/plan-reminder'

const grant = {
  accountId: crypto.randomUUID(),
  childId: crypto.randomUUID(),
  courseId: crypto.randomUUID(),
  consent: crypto.randomUUID(),
}
const now = new Date('2027-01-01T20:00:00Z')
const date = '2027-01-01'
const settings: PlanSettings = {
  topics: [0],
  skills: [],
  days: [{ weekday: 5, kind: 'tempo' }],
  saved: true,
  reminder: 17 * 60,
  consent: grant.consent,
}
test('o link válido guarda o consentimento e recusa troca de assinatura, segredo ou validade', () => {
  const key = 'segredo-somente-deste-teste'
  const token = signStop(grant, key, now)
  expect(checkStop(token, key, now)).toEqual(grant)
  expect(checkStop(token + 'x', key, now)).toBeNull()
  expect(checkStop(token.replace(/^./, token[0] === 'b' ? 'c' : 'b'), key, now)).toBeNull()
  expect(checkStop(token, 'segredo-errado', now)).toBeNull()
  expect(checkStop(token, key, new Date(now.getTime() + 90 * 86400000))).toBeNull()
  expect(checkStop('', key, now)).toBeNull()
})
test('data e hora local, qualquer minuto, sexta seguinte e virada do ano', () => {
  expect(nextReminder({ ...settings, reminder: undefined }, now, null)).toBeNull()
  expect(nextReminder({ ...settings, saved: false }, now, null)).toBeNull()
  expect(nextReminder(settings, new Date('2026-12-31T18:00:00Z'), null)).toEqual(now)
  expect(nextReminder(settings, now, null)).toEqual(now)
  expect(nextReminder({ ...settings, reminder: 17 * 60 + 13 }, now, null)?.toISOString()).toBe(
    '2027-01-01T20:13:00.000Z',
  )
  expect(nextReminder(settings, now, now)?.toISOString()).toBe('2027-01-08T20:00:00.000Z')
  expect(
    nextReminder(
      { ...settings, days: [{ weekday: 5, kind: 'parar' }], reminder: 23 * 60 + 59 },
      now,
      null,
    )?.toISOString(),
  ).toBe('2027-01-02T02:59:00.000Z')
})
test('uma vez por filho, só no dia certo, sem resposta e com atraso de até duas horas', () => {
  const day = { date } as PlanDay
  expect(shouldSend(now, null, settings, day, now)).toBe(true)
  expect(shouldSend(now, null, settings, day, new Date(+now + 7200000))).toBe(true)
  expect(shouldSend(now, null, settings, day, new Date(+now + 7200001))).toBe(false)
  expect(shouldSend(now, null, settings, day, new Date(+now - 1))).toBe(false)
  expect(shouldSend(now, now, settings, day, now)).toBe(false)
  expect(shouldSend(now, null, settings, undefined, now)).toBe(false)
  expect(shouldSend(now, null, { ...settings, days: [] }, day, now)).toBe(false)
  expect(shouldSend(now, null, { ...settings, reminder: undefined }, day, now)).toBe(false)
  expect(shouldSend(now, null, { ...settings, consent: undefined }, day, now)).toBe(false)
  expect(
    shouldSend(now, null, settings, { ...day, result: { answer: 'yes', observed: [] } }, now),
  ).toBe(false)
  expect(dedupe(grant, date)).toBe(dedupe({ ...grant }, date))
  expect(dedupe(grant, date)).not.toBe(dedupe({ ...grant, childId: crypto.randomUUID() }, date))
})
