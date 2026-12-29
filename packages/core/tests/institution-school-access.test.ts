import { describe, expect, test } from 'bun:test'
import {
  formatSchoolBadgeCode,
  formatSchoolBadgeQr,
  formatSchoolDeviceCode,
  formatSchoolTicketCode,
  isSchoolBirthDate,
  normalizeSchoolBadgeCode,
  normalizeSchoolDeviceCode,
  normalizeSchoolTicketCode,
  parseSchoolBadgeQr,
  SCHOOL_BADGE_QR_TOKEN_LENGTH,
  SCHOOL_CODE_ALPHABET,
  SCHOOL_DEVICE_STATUS_LABELS,
  SCHOOL_DEVICE_STATUSES,
  schoolBadgeNickname,
  schoolDeviceStatus,
} from '../src/institutions'

describe('códigos da escola (E5)', () => {
  test('o alfabeto não tem letras e números que se confundem', () => {
    for (const ch of ['0', 'O', '1', 'I']) expect(SCHOOL_CODE_ALPHABET.includes(ch)).toBe(false)
    expect(new Set(SCHOOL_CODE_ALPHABET).size).toBe(SCHOOL_CODE_ALPHABET.length)
  })

  test('o bilhete aceita traço, espaço e minúsculas, e recusa o resto', () => {
    expect(normalizeSchoolTicketCode('k7qm-4p2x')).toBe('K7QM4P2X')
    expect(normalizeSchoolTicketCode(' K7QM 4P2X ')).toBe('K7QM4P2X')
    expect(formatSchoolTicketCode('K7QM4P2X')).toBe('K7QM-4P2X')
    for (const value of ['K7QM4P2', 'K7QM4P2XY', 'K7QM4P2O', 'K7QM4P21', '', null, 12345678])
      expect(normalizeSchoolTicketCode(value)).toBeNull()
  })

  test('o crachá e o tablet têm o tamanho de cada um', () => {
    expect(normalizeSchoolBadgeCode('qm7 4p2')).toBe('QM74P2')
    expect(formatSchoolBadgeCode('QM74P2')).toBe('QM7 4P2')
    expect(normalizeSchoolBadgeCode('QM74P2X')).toBeNull()
    expect(normalizeSchoolDeviceCode('es4-8273')).toBe('ES48273')
    expect(formatSchoolDeviceCode('ES48273')).toBe('ES4-8273')
    expect(normalizeSchoolDeviceCode('ES4827')).toBeNull()
    expect(normalizeSchoolDeviceCode('K7QM4P2X')).toBeNull()
  })

  test('o QR do crachá leva o prefixo e um segredo longo', () => {
    const token = 'A'.repeat(SCHOOL_BADGE_QR_TOKEN_LENGTH)
    expect(parseSchoolBadgeQr(formatSchoolBadgeQr(token))).toBe(token)
    expect(parseSchoolBadgeQr(` sze1-${token.toLowerCase()} `)).toBe(token)
    for (const value of [token, `SZE1-${token}0`, `SZE2-${token}`, 'SZE1-QM74P2', null])
      expect(parseSchoolBadgeQr(value)).toBeNull()
  })

  test('o apelido do crachá é o primeiro nome e a inicial do último, nunca o nome completo', () => {
    expect(schoolBadgeNickname('Bruno Tavares')).toBe('Bruno T.')
    expect(schoolBadgeNickname('  Theo   Almeida  costa ')).toBe('Theo C.')
    expect(schoolBadgeNickname('Ísis')).toBe('Ísis')
    expect(schoolBadgeNickname('Ana Ölund')).toBe('Ana Ö.')
    expect(schoolBadgeNickname('Maximilianoooooooooooooooooooo Souza').length).toBeLessThanOrEqual(
      24,
    )
  })

  test('o nascimento precisa ser um dia do calendário', () => {
    expect(isSchoolBirthDate('2016-02-29')).toBe(true)
    for (const value of ['2017-02-29', '2016-13-01', '16-02-2016', '', null])
      expect(isSchoolBirthDate(value)).toBe(false)
  })

  test('o tablet aparece desligado, vencido, sem uso ou pronto, sempre com texto', () => {
    const now = new Date('2026-12-04T12:00:00Z')
    const createdAt = '2026-11-01T12:00:00Z'
    const expiresAt = '2027-11-01T12:00:00Z'
    expect(
      schoolDeviceStatus(
        { revokedAt: '2026-12-01T10:00:00Z', lastEntryAt: null, createdAt, expiresAt },
        now,
      ),
    ).toBe('desligado')
    expect(
      schoolDeviceStatus(
        { revokedAt: null, lastEntryAt: '2026-11-20T10:00:00Z', createdAt, expiresAt },
        now,
      ),
    ).toBe('sem_uso')
    expect(
      schoolDeviceStatus(
        { revokedAt: null, lastEntryAt: '2026-12-04T10:00:00Z', createdAt, expiresAt },
        now,
      ),
    ).toBe('pronto')
    // O prazo do aparelho acabou (o tablet não entra mais): nem pronto, nem só "sem uso".
    for (const lastEntryAt of ['2026-12-04T10:00:00Z', null])
      expect(
        schoolDeviceStatus(
          { revokedAt: null, lastEntryAt, createdAt, expiresAt: '2026-12-04T12:00:00Z' },
          now,
        ),
      ).toBe('vencido')
    expect(SCHOOL_DEVICE_STATUS_LABELS.vencido).toBe('Precisa preparar de novo')
    for (const status of SCHOOL_DEVICE_STATUSES)
      expect(SCHOOL_DEVICE_STATUS_LABELS[status].length).toBeGreaterThan(0)
  })
})
