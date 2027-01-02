import { expect, test } from 'bun:test'
import { weeklyHint } from '@sistemazero/core/course-tools/plan'
import type { PlanDay, PlanSettings } from '@sistemazero/core/course-tools/plan-commands'
import {
  checkStop,
  dedupe,
  nextReminder,
  planReminders,
  type ReminderQueue,
  reminderText,
  SkipReminder,
  shouldSend,
  signStop,
} from '../../src/application/learning/plan-reminder'
import { CourseNotFoundError } from '../../src/domain/course/course.errors'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'

test('o lembrete acompanha o uso e a idade da ficha', () => {
  const day = { kind: 'corrido', use: 'Assistir', frase: 'Frase', sinal: 'Pista' } as PlanDay
  expect(
    reminderText(day, { nome: { first: 'Theo', pronoun: 'ele' }, idade: 8 }, 'Mariana Silva'),
  ).toMatchObject({
    saudacao: 'Oi, Mariana!',
    convite: 'Quando o Theo for ver um vídeo, fala assim:',
  })
  expect(
    reminderText({ ...day, use: 'Criar' }, { nome: { first: 'Sofia', pronoun: 'ela' }, idade: 13 }),
  ).toMatchObject({ saudacao: 'Oi!', convite: 'Quando a Sofia for criar, manda assim:' })
  expect(
    reminderText(
      { ...day, kind: 'parar', pergunta: 'Gostou?' },
      { nome: { first: 'Theo', pronoun: 'ele' } },
    ),
  ).toMatchObject({
    convite: 'Hoje, deixe isto pronto pro Theo:',
    frase: 'Frase',
    noite: 'No fim do dia, pergunte: “Gostou?”',
  })
})
for (const kind of ['tempo', 'corrido', 'parar'] as const) {
  test('O sinal do lembrete e do PDF respeita o dia ' + kind, () => {
    const sinal = kind === 'parar' ? 'Deixe o jogo pronto.' : 'Ele lembra do vídeo.'
    const day = { kind, use: 'Assistir', frase: 'Frase', sinal } as PlanDay
    const email = reminderText(day, {})
    if (kind === 'parar') {
      expect(email.rotulo).toBe('')
      expect(email.sinal).toBe('Deixe o jogo pronto.')
      expect(weeklyHint(day)).toBeUndefined()
    } else {
      expect(email.rotulo).toBe('Repare se')
      expect(email.sinal).toBe('ele lembra do vídeo.')
      expect(weeklyHint(day)).toBe('Repare se ele lembra do vídeo.')
    }
  })
}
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
test('a fila confere conta de teste, acesso e ferramenta antes de enviar, e repete só após indisponibilidade', async () => {
  const due = { ...grant, due: now }
  const queue: ReminderQueue = {
    due: async () => [due],
    attempt: async (_candidate, _clock, submit) => {
      try {
        await submit(
          { date, use: 'Assistir', kind: 'tempo', frase: 'Teste', sinal: 'Uma pista' } as PlanDay,
          grant.consent,
          { nome: { first: 'Theo', pronoun: 'ele' }, idade: 8 },
        )
      } catch (e) {
        if (!(e instanceof SkipReminder)) throw e
      }
    },
    unsubscribe: async () => {},
  }
  const identity = {
    id: grant.accountId,
    email: 'plano@teste.invalid',
    firstName: 'Teste',
    activated: true,
  }
  const auth = { getAccountIdentities: async () => [identity] }
  const access = {
    requireById: async () => ({
      course: {
        slug: 'qa-plano',
        audience: 'kids',
        learner: 'parents',
        courseTools: { enabled: ['plano'] },
      },
    }),
  } as unknown as Parameters<typeof planReminders>[3]
  const options = {
    root: 'https://example.invalid',
    secret: crypto.randomUUID(),
    production: false,
  }
  const sent: Parameters<Parameters<typeof planReminders>[2]['sendEmail']>[0][] = []
  const mail = {
    sendEmail: async (message: (typeof sent)[number]) => {
      sent.push(message)
    },
  }
  const run = (allowed = access, test: string | undefined = identity.email) =>
    planReminders(queue, auth, mail, allowed, () => now, { ...options, test })()
  expect(await run(access, 'outra@teste.invalid')).toBe(0)
  expect(
    await run({
      requireById: async () => {
        throw new CourseNotFoundError()
      },
    }),
  ).toBe(0)
  expect(
    await run({
      requireById: async () => {
        throw new AccessDeniedError()
      },
    }),
  ).toBe(0)
  expect(
    await run({
      requireById: async () => {
        throw new Error('Indisponível')
      },
    }),
  ).toBe(1)
  expect(sent).toHaveLength(0)
  expect(await run()).toBe(0)
  expect(sent).toHaveLength(1)
  queue.due = async () => [{ ...due, weekly: true }]
  queue.attemptWeek = async (_row, _clock, deliver) =>
    deliver(grant.consent, { nome: { first: 'Theo', pronoun: 'ele' } })
  expect(await run()).toBe(0)
  expect(sent[1]?.templateKey).toBe('plano-pergunta-semana')
  expect(sent[1]?.variables.link).toContain('#semana')
  expect(sent[0]?.recipient.email).toBe(identity.email)
  expect(sent[0]?.idempotencyKey).toBe(dedupe(grant, date))
  expect(
    checkStop(new URL(sent[0]?.variables.parar ?? '').hash.slice(1), options.secret, now),
  ).toEqual(grant)
})
