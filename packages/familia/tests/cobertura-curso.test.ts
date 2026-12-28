import { expect, test } from 'bun:test'
import { coberturaCurso } from '../src/lib/cobertura-curso'

const accessPeriod = { startsAt: '2026-12-28T18:29:27Z', endsAt: '2027-06-28T18:29:27Z' }
const familyCatalogEndsAt = '2027-12-28T18:46:36Z'
test('apresenta a cobertura mais longa primeiro, sem alterar o fim do avulso', () => {
  const text = coberturaCurso({
    accessPeriod,
    familyCatalogEndsAt,
    accessReason: 'direct-purchase',
  })
  expect(text).toMatch(/assinatura da família até 28\/12\/2027.*compra avulsa.*28\/06\/2027/)
  expect(coberturaCurso({ accessPeriod: null, familyCatalogEndsAt })).toContain('28/12/2027')
  expect(coberturaCurso({ accessPeriod, familyCatalogEndsAt: '2027-01-01T12:00:00Z' })).toContain(
    '28/06/2027',
  )
  expect(
    coberturaCurso({ accessPeriod: { ...accessPeriod, endsAt: null }, familyCatalogEndsAt }),
  ).toContain('sem data')
  expect(coberturaCurso({ accessPeriod, familyCatalogEndsAt: 'inválido' })).toBe(
    coberturaCurso({ accessPeriod }),
  )
})
