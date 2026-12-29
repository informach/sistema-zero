import { describe, expect, test } from 'bun:test'
import {
  INSTITUTION_INVITATION_TTL_DAYS,
  INSTITUTION_PERSON_STATUS_LABELS,
  INSTITUTION_PERSON_STATUSES,
  INVITATION_PUBLIC_STATES,
  institutionReceivesPeople,
  maskInvitationEmail,
  normalizeInvitationEmail,
} from '../src/institutions'

// Convites e pessoas da instituição (Famílias e Escolas, lote 11): o vocabulário do contrato
// `docs/familias-e-escolas/contratos/lote-11-api.md`.
describe('convites da instituição', () => {
  test('as situações e os estados são os do contrato', () => {
    expect([...INSTITUTION_PERSON_STATUSES]).toEqual([
      'pending',
      'expired',
      'active',
      'ended',
      'revoked',
    ])
    expect(Object.keys(INSTITUTION_PERSON_STATUS_LABELS).sort()).toEqual(
      [...INSTITUTION_PERSON_STATUSES].sort(),
    )
    expect([...INVITATION_PUBLIC_STATES]).toEqual([
      'valid',
      'expired',
      'used',
      'revoked',
      'ended',
      'unavailable',
    ])
    expect(INSTITUTION_INVITATION_TTL_DAYS).toBe(14)
  })

  test('só a instituição preparando ou em uso recebe pessoas', () => {
    expect(institutionReceivesPeople('preparando')).toBe(true)
    expect(institutionReceivesPeople('em_uso')).toBe(true)
    expect(institutionReceivesPeople('pausada')).toBe(false)
    expect(institutionReceivesPeople('encerrada')).toBe(false)
  })

  test('o e-mail do convite é guardado aparado e minúsculo', () => {
    expect(normalizeInvitationEmail('  Paula.Souza@Exemplo.com.BR ')).toBe(
      'paula.souza@exemplo.com.br',
    )
    for (const invalido of ['', 'paula', '@exemplo.com', 'paula@exemplo', 'pa ula@x.com']) {
      expect(normalizeInvitationEmail(invalido)).toBeNull()
    }
    expect(normalizeInvitationEmail(`${'a'.repeat(250)}@x.com`)).toBeNull()
    // Acento composto (NFD) e pronto (NFC) dão o mesmo e-mail.
    expect(normalizeInvitationEmail('JOÃO@Escola.com.br')).toBe('joão@escola.com.br')
  })

  test('a dica mostra o começo do nome e o domínio inteiro', () => {
    expect(maskInvitationEmail('paula@exemplo.com.br')).toBe('pa***@exemplo.com.br')
    expect(maskInvitationEmail('ab@x.com')).toBe('a***@x.com')
    expect(maskInvitationEmail('a@x.com')).toBe('a***@x.com')
    expect(maskInvitationEmail('sem-arroba')).toBe('***')
  })
})
