import { expect, test } from 'bun:test'
import {
  guardianParentalAgeDeadline,
  guardianParentalPermissions,
} from '../../src/infrastructure/persistence/drizzle/guardian-age-state'

test('a leitura que começa antes dos 18 termina no primeiro instante do aniversário em São Paulo', () => {
  expect(
    guardianParentalAgeDeadline(
      '2008-12-10',
      new Date('2026-12-10T02:59:59.500Z'),
      null,
    )?.toISOString(),
  ).toBe('2026-12-10T03:00:00.000Z')
  expect(
    guardianParentalAgeDeadline(
      '2008-02-29',
      new Date('2026-03-01T02:59:59.500Z'),
      null,
    )?.toISOString(),
  ).toBe('2026-03-01T03:00:00.000Z')
})

test('a delegação termina no menor prazo, sem atravessar os 25 nem fixar UTC-3 histórico', () => {
  const now = new Date('2033-12-10T02:59:59.500Z')
  expect(
    guardianParentalAgeDeadline('2008-12-10', now, new Date('2034-01-01T00:00:00Z'))?.toISOString(),
  ).toBe('2033-12-10T03:00:00.000Z')
  expect(
    guardianParentalAgeDeadline(
      '2008-12-10',
      now,
      new Date('2033-12-10T02:59:59.750Z'),
    )?.toISOString(),
  ).toBe('2033-12-10T02:59:59.750Z')
  expect(
    guardianParentalAgeDeadline(
      '2000-11-04',
      new Date('2018-11-04T02:59:59Z'),
      null,
    )?.toISOString(),
  ).toBe('2018-11-04T03:00:00.000Z')
})

test('o resumo adulto só mostra permissões delegadas; consentimentos permanecem com o titular', () => {
  const permissions = [
    'read_progress',
    'communicate',
    'organize_activities',
    'manage_consents',
  ] as const
  expect(
    guardianParentalPermissions(permissions, '2006-01-01', new Date('2026-12-10T12:00:00Z'), [
      'read_progress',
      'manage_consents',
    ]),
  ).toEqual(['read_progress'])
  expect(
    guardianParentalPermissions(permissions, '2006-01-01', new Date('2026-12-10T12:00:00Z'), null),
  ).toEqual([])
  expect(
    guardianParentalPermissions(
      permissions,
      '2000-01-01',
      new Date('2026-12-10T12:00:00Z'),
      permissions,
    ),
  ).toEqual([])
})
