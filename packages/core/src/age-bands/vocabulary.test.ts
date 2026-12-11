import { expect, test } from 'bun:test'
import { AgeBandSchema, AGE_BANDS as published } from './index'
import { AGE_BANDS, isAgeBand } from './vocabulary'

test('vocabulário leve e contrato público reconhecem exatamente as mesmas faixas', () => {
  expect(AGE_BANDS).toBe(published)
  for (const value of [...AGE_BANDS, '', 'Faisca', 'unknown', null, undefined, 0, false, []])
    expect(isAgeBand(value)).toBe(AgeBandSchema.safeParse(value).success)
})
