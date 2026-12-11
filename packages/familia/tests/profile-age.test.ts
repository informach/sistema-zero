import { describe, expect, test } from 'bun:test'
import { isProfileAgeRestricted, profileAgeOn } from '../src/lib/profile-age'

describe('idade de apresentação do Família', () => {
  test.each([
    '2020-02-30',
    '2019-02-29',
    '2020-13-01',
    '2020-01-00',
    'invalida',
  ])('não apresenta idade para a data inexistente %s', (birthDate) =>
    expect(profileAgeOn(birthDate, '2026-12-10')).toBeNull())

  test('sem nascimento, no futuro ou acima do limite de apresentação, não inventa idade', () => {
    for (const birthDate of [null, undefined, '', '2027-01-01', '1800-01-01'])
      expect(profileAgeOn(birthDate, '2026-12-10')).toBeNull()
    expect(profileAgeOn(' 2020-12-11 ', '2026-12-10')).toBe(5)
  })

  test('o aniversário de 29/02 segue o calendário canônico também em ano comum', () => {
    expect(profileAgeOn('2008-02-29', '2026-02-28')).toBe(17)
    expect(profileAgeOn('2008-02-29', '2026-03-01')).toBe(18)
    expect(isProfileAgeRestricted('2008-02-29', '2026-02-28')).toBe(false)
    expect(isProfileAgeRestricted('2008-02-29', '2026-03-01')).toBe(false)
    expect(profileAgeOn('2000-02-29', '2025-02-28')).toBe(24)
    expect(profileAgeOn('2000-02-29', '2025-03-01')).toBe(25)
    expect(isProfileAgeRestricted('2000-02-29', '2025-02-28')).toBe(false)
    expect(isProfileAgeRestricted('2000-02-29', '2025-03-01')).toBe(true)
  })
})
