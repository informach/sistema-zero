import { expect, test } from 'bun:test'
import {
  type PublicOwnCertificateList,
  PublicOwnCertificateListSchema,
} from '../src/lib/certificate-state'

/**
 * A lista de certificados do adulto (Mesa da família, lote 4): quem apresenta o curso e as aulas no
 * ar chegam opcionais; a lista de antes (sem os campos) continua valendo.
 */
const certificate = {
  id: '11111111-1111-4111-8111-111111111111',
  serial: 'SERIAL',
  studentName: 'Ana',
  courseTitle: 'Curso',
  courseRef: 'curso',
  completedAt: '2026-12-02T12:00:00.000Z',
  issuedAt: '2026-12-02T12:00:00.000Z',
  revokedAt: null,
  workloadHours: 4,
}
const page = (extra: Record<string, unknown>): PublicOwnCertificateList =>
  ({
    certificates: [{ ...certificate, ...extra }],
    legacyState: 'known',
    nextCursor: null,
  }) as PublicOwnCertificateList

test('aceita quem apresenta e as aulas no ar, e a lista sem os dois campos', () => {
  const full = page({ presenterName: 'Helena', lessonCount: 12 })
  expect(PublicOwnCertificateListSchema.parse(full)).toEqual(full)
  const none = page({ presenterName: null, lessonCount: null })
  expect(PublicOwnCertificateListSchema.parse(none)).toEqual(none)
  const old = page({})
  expect(PublicOwnCertificateListSchema.parse(old)).toEqual(old)
})

test('recusa nome acima de 80 e contagem que não é inteiro sem sinal', () => {
  expect(
    PublicOwnCertificateListSchema.safeParse(page({ presenterName: 'a'.repeat(81) })).success,
  ).toBe(false)
  expect(PublicOwnCertificateListSchema.safeParse(page({ lessonCount: -1 })).success).toBe(false)
  expect(PublicOwnCertificateListSchema.safeParse(page({ lessonCount: 1.5 })).success).toBe(false)
})
