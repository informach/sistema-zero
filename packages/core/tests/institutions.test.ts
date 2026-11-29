import { describe, expect, test } from 'bun:test'
import {
  contractModesFor,
  INSTITUTION_CODE_PATTERN,
  INSTITUTION_CONTRACT_MODES,
  INSTITUTION_KINDS,
  INSTITUTION_STAFF_ROLES,
  isInstitutionContractMode,
  isInstitutionKind,
  isInstitutionStaffRole,
  isInstitutionStatus,
  normalizeCnpj,
  normalizeInstitutionCode,
  normalizeInstitutionName,
  normalizeStaffEntryReason,
  staffRolesFor,
} from '../src/institutions'

describe('vocabulário das instituições', () => {
  test('a grade só existe na escola', () => {
    expect(contractModesFor('escola')).toEqual(INSTITUTION_CONTRACT_MODES)
    expect(contractModesFor('clinica')).not.toContain('grade')
    expect(contractModesFor('parceira')).not.toContain('grade')
  })

  test('papéis por tipo', () => {
    expect(staffRolesFor('escola')).toEqual(['gestao', 'coordenacao', 'professor'])
    expect(staffRolesFor('clinica')).toEqual(['coordenacao', 'profissional'])
    for (const kind of INSTITUTION_KINDS) {
      for (const role of staffRolesFor(kind)) expect(INSTITUTION_STAFF_ROLES).toContain(role)
    }
  })

  test('guardas recusam o que não é da lista', () => {
    expect(isInstitutionKind('escola')).toBe(true)
    expect(isInstitutionKind('Escola')).toBe(false)
    expect(isInstitutionStatus('em_uso')).toBe(true)
    expect(isInstitutionStatus('ativa')).toBe(false)
    expect(isInstitutionContractMode('vagas')).toBe(true)
    expect(isInstitutionContractMode(1)).toBe(false)
    expect(isInstitutionStaffRole('aluno')).toBe(false)
  })
})

describe('código da instituição', () => {
  test('normaliza o que a pessoa digitou', () => {
    expect(normalizeInstitutionCode('  girassol criar ')).toBe('GIRASSOL-CRIAR')
    expect(normalizeInstitutionCode('Ipê_2027')).toBe('IPE-2027')
    expect(normalizeInstitutionCode('a--b--c')).toBe('A-B-C')
    expect(normalizeInstitutionCode('_girassol_criar_')).toBe('GIRASSOL-CRIAR')
    expect(normalizeInstitutionCode(' -ABCD- ')).toBe('ABCD')
  })

  test('recusa código curto, longo ou com hífen nas pontas', () => {
    expect(normalizeInstitutionCode('abc')).toBeNull()
    expect(normalizeInstitutionCode('-AB-')).toBeNull()
    expect(INSTITUTION_CODE_PATTERN.test('-ABCD')).toBe(false)
    expect(normalizeInstitutionCode('A'.repeat(33))).toBeNull()
    expect(normalizeInstitutionCode('ÁRVORE!')).toBeNull()
    expect(INSTITUTION_CODE_PATTERN.test('A'.repeat(32))).toBe(true)
  })
})

describe('nome, CNPJ e motivo', () => {
  test('nome aparado de 2 a 160', () => {
    expect(normalizeInstitutionName('  Clínica   Girassol ')).toBe('Clínica Girassol')
    expect(normalizeInstitutionName('A')).toBeNull()
    expect(normalizeInstitutionName('a'.repeat(161))).toBeNull()
  })

  test('CNPJ confere os dígitos verificadores', () => {
    expect(normalizeCnpj('11.222.333/0001-81')).toBe('11222333000181')
    expect(normalizeCnpj('11.222.333/0001-80')).toBeNull()
    expect(normalizeCnpj('00.000.000/0000-00')).toBeNull()
    expect(normalizeCnpj('123')).toBeNull()
    // CNPJ alfanumérico (Receita Federal, desde julho de 2026): o exemplo da própria Receita.
    expect(normalizeCnpj('12.abc.345/01de-35')).toBe('12ABC34501DE35')
    expect(normalizeCnpj('12.ABC.345/01DE-36')).toBeNull()
    expect(normalizeCnpj('12.ABC.345/01DE-3A')).toBeNull()
    expect(normalizeCnpj('12.ABC.345/01DÉ-35')).toBeNull()
  })

  test('motivo da entrada da equipe de 10 a 500', () => {
    expect(normalizeStaffEntryReason('  Ajudar a gestão  com as turmas ')).toBe(
      'Ajudar a gestão com as turmas',
    )
    expect(normalizeStaffEntryReason('curto')).toBeNull()
    expect(normalizeStaffEntryReason('x'.repeat(501))).toBeNull()
  })
})
