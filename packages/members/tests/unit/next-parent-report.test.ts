import { expect, test } from 'bun:test'
import { ParentReportPrefsService } from '../../src/application/parent-report/report-prefs.service'
import { nextParentReportAt } from '../../src/domain/parent-report/next-report'

const friday17 = { dow: 5, hour: 17 }

test('antes do gatilho da semana, é o desta semana (sexta 17h de São Paulo = 20h UTC)', () => {
  // Terça, 15/12/2026, 10h em São Paulo.
  expect(nextParentReportAt(new Date('2026-12-15T13:00:00Z'), friday17).toISOString()).toBe(
    '2026-12-18T20:00:00.000Z',
  )
  // Sexta, 16h59 em São Paulo: ainda é hoje.
  expect(nextParentReportAt(new Date('2026-12-18T19:59:00Z'), friday17).toISOString()).toBe(
    '2026-12-18T20:00:00.000Z',
  )
})

test('depois do gatilho (e no fim de semana), é o da semana seguinte', () => {
  expect(nextParentReportAt(new Date('2026-12-18T20:00:00Z'), friday17).toISOString()).toBe(
    '2026-12-25T20:00:00.000Z',
  )
  // Domingo 23h em São Paulo (segunda 02h UTC): o domingo ainda é desta semana.
  expect(nextParentReportAt(new Date('2026-12-21T02:00:00Z'), friday17).toISOString()).toBe(
    '2026-12-25T20:00:00.000Z',
  )
})

test('o envio no domingo vira o último dia da semana; segunda de manhã também funciona', () => {
  expect(
    nextParentReportAt(new Date('2026-12-15T13:00:00Z'), { dow: 0, hour: 9 }).toISOString(),
  ).toBe('2026-12-20T12:00:00.000Z')
  expect(
    nextParentReportAt(new Date('2026-12-15T13:00:00Z'), { dow: 1, hour: 8 }).toISOString(),
  ).toBe('2026-12-21T11:00:00.000Z')
  // Hora 22 em São Paulo passa da meia-noite UTC.
  expect(
    nextParentReportAt(new Date('2026-12-15T13:00:00Z'), { dow: 5, hour: 22 }).toISOString(),
  ).toBe('2026-12-19T01:00:00.000Z')
})

function prefs(schedule?: { dow: number; hour: number; clock: () => Date }) {
  let stored = false
  return new ParentReportPrefsService({
    identity: {
      resolve: async () =>
        ({
          sessionKind: 'regular',
          context: { kind: 'adult_account' },
          assertCurrent: () => {},
        }) as never,
    },
    preferences: {
      readOwn: async () => stored,
      writeOwn: async (_identity, disabled) => {
        stored = disabled
      },
    },
    ...(schedule ? { schedule } : {}),
  })
}

test('a preferência diz quando sai o próximo resumo, e nada com o resumo desligado', async () => {
  const clock = () => new Date('2026-12-15T13:00:00Z')
  const service = prefs({ ...friday17, clock })
  expect(await service.getForCurrentParent({} as never)).toEqual({
    disabled: false,
    nextSendAt: '2026-12-18T20:00:00.000Z',
  })
  expect(await service.setForCurrentParent({} as never, true)).toEqual({
    disabled: true,
    nextSendAt: null,
  })
  // Sem o envio configurado no ambiente, a tela não promete um dia.
  expect(await prefs().getForCurrentParent({} as never)).toEqual({
    disabled: false,
    nextSendAt: null,
  })
})
