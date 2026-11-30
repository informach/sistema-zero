import { describe, expect, test } from 'bun:test'
import {
  CERTIFICATE_ISSUER,
  certificateSignatureCaption,
  formatWorkloadHours,
  isWorkloadHours,
  signatureCredentialLines,
  signatureCredentialsIssue,
} from '../src/course/certificate'

describe('carga horária do certificado', () => {
  test('horas inteiras de 1 a 200', () => {
    expect([1, 2, 200].every(isWorkloadHours)).toBe(true)
    expect([0, 201, 1.5, -1, Number.NaN, '2', null].some(isWorkloadHours)).toBe(false)
  })

  test('"1 hora" no singular, "N horas" no plural e nada fora da faixa', () => {
    expect(formatWorkloadHours(1)).toBe('1 hora')
    expect(formatWorkloadHours(12)).toBe('12 horas')
    expect(formatWorkloadHours(null)).toBe('')
    expect(formatWorkloadHours(0)).toBe('')
  })
})

describe('assinaturas do certificado', () => {
  test('a empresa leva a razão social e o CNPJ; o ministrante, a formação', () => {
    expect(certificateSignatureCaption({ role: 'company' })).toEqual([
      `Pela ${CERTIFICATE_ISSUER.legalName}`,
      `CNPJ ${CERTIFICATE_ISSUER.cnpj}`,
    ])
    expect(
      certificateSignatureCaption({
        role: 'instructor',
        credentials: 'Psicóloga Infantil / Neuropsicóloga\nCRP-04/19096',
      }),
    ).toEqual(['Ministrante · Psicóloga Infantil / Neuropsicóloga', 'CRP-04/19096'])
    expect(certificateSignatureCaption({ role: 'instructor' })).toEqual(['Ministrante'])
    expect(certificateSignatureCaption({})).toEqual([])
  })

  test('a formação cabe em 2 linhas e 200 caracteres; linhas vazias não contam', () => {
    expect(signatureCredentialLines(' A \n\n B ')).toEqual(['A', 'B'])
    expect(signatureCredentialsIssue('A\n\nB')).toBeNull()
    expect(signatureCredentialsIssue('A\nB\nC')).toContain('2 linhas')
    expect(signatureCredentialsIssue('x'.repeat(201))).toContain('200 caracteres')
    expect(signatureCredentialsIssue('x'.repeat(61))).toContain('60 caracteres')
    expect(signatureCredentialsIssue(`${'x'.repeat(60)}\n${'y'.repeat(60)}`)).toBeNull()
  })
})
