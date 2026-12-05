import { describe, expect, test } from 'bun:test'
import {
  ageOnDay,
  contractModesFor,
  formatInstitutionLinksHeader,
  INSTITUTION_CONTRACT_MODES,
  INSTITUTION_CREATABLE_CONTRACT_MODES,
  INSTITUTION_CREATABLE_KINDS,
  INSTITUTION_GRADE_LABELS,
  INSTITUTION_GRADES,
  INSTITUTION_KINDS,
  INSTITUTION_LINK_ROLE_LABELS,
  INSTITUTION_LINK_ROLES,
  INSTITUTION_LINK_STATUSES,
  INSTITUTION_LINKS_HEADER,
  INSTITUTION_STAFF_ROLES,
  type InstitutionLinkClaim,
  isCreatableInstitutionContractMode,
  isCreatableInstitutionKind,
  isInstitutionContractMode,
  isInstitutionGrade,
  isInstitutionKind,
  isInstitutionLinkRole,
  isInstitutionLinkStatus,
  isInstitutionStaffRole,
  isInstitutionStatus,
  isSchoolStaffRole,
  linkRolesFor,
  MAX_INSTITUTION_LINK_CLAIMS,
  normalizeCnpj,
  normalizeInstitutionName,
  normalizeStaffEntryReason,
  parseInstitutionLinkClaims,
  parseInstitutionLinksHeader,
  SCHOOL_STAFF_ROLES,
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

  test('E1: só a escola com a grade é criada; os papéis da escola sem o profissional', () => {
    expect(INSTITUTION_CREATABLE_KINDS).toEqual(['escola'])
    expect(INSTITUTION_CREATABLE_CONTRACT_MODES).toEqual(['grade'])
    expect(isCreatableInstitutionKind('escola')).toBe(true)
    for (const kind of ['clinica', 'parceira', 'Escola', 1])
      expect(isCreatableInstitutionKind(kind)).toBe(false)
    expect(isCreatableInstitutionContractMode('grade')).toBe(true)
    for (const mode of ['codigo', 'vagas', 'programa', null])
      expect(isCreatableInstitutionContractMode(mode)).toBe(false)
    expect(SCHOOL_STAFF_ROLES).toEqual(['gestao', 'coordenacao', 'professor'])
    expect(staffRolesFor('escola')).toEqual(SCHOOL_STAFF_ROLES)
    expect(isSchoolStaffRole('professor')).toBe(true)
    expect(isSchoolStaffRole('profissional')).toBe(false)
    expect(isSchoolStaffRole('aluno')).toBe(false)
    // As listas inteiras seguem como histórico (os CHECKs do Auth e do Hub leem delas).
    expect(INSTITUTION_KINDS).toEqual(['escola', 'clinica', 'parceira'])
    expect(INSTITUTION_STAFF_ROLES).toContain('profissional')
  })

  test('ageOnDay: aniversário hoje, ontem, amanhã, 29 de fevereiro, data futura e torta', () => {
    expect(ageOnDay('2015-11-25', '2026-11-25')).toBe(11)
    expect(ageOnDay('2015-11-24', '2026-11-25')).toBe(11)
    expect(ageOnDay('2015-11-26', '2026-11-25')).toBe(10)
    expect(ageOnDay('2016-02-29', '2027-02-28')).toBe(10)
    expect(ageOnDay('2016-02-29', '2027-03-01')).toBe(11)
    expect(ageOnDay('2016-02-29', '2028-02-29')).toBe(12)
    expect(ageOnDay('2026-11-25', '2026-11-25')).toBe(0)
    expect(ageOnDay('2026-11-26', '2026-11-25')).toBeNull()
    for (const bad of ['2015-02-31', '25/11/2015', '', '2015-11-25T00:00:00Z'])
      expect(ageOnDay(bad, '2026-11-25')).toBeNull()
    expect(ageOnDay('2015-11-25', 'hoje')).toBeNull()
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

describe('vínculos com a instituição', () => {
  const ESCOLA = '11111111-1111-4111-8111-111111111111'
  const CLINICA = '22222222-2222-4222-8222-222222222222'

  test('papéis do vínculo: a equipe e o aluno', () => {
    expect(INSTITUTION_LINK_ROLES).toEqual([...INSTITUTION_STAFF_ROLES, 'aluno'])
    expect(Object.keys(INSTITUTION_LINK_ROLE_LABELS).sort()).toEqual(
      [...INSTITUTION_LINK_ROLES].sort(),
    )
    expect(isInstitutionLinkRole('aluno')).toBe(true)
    expect(isInstitutionLinkRole('professor')).toBe(true)
    expect(isInstitutionLinkRole('Aluno')).toBe(false)
    expect(linkRolesFor('escola')).toEqual(['gestao', 'coordenacao', 'professor', 'aluno'])
    expect(linkRolesFor('clinica')).toEqual(['coordenacao', 'profissional', 'aluno'])
  })

  test('anos escolares e estados', () => {
    expect(INSTITUTION_GRADES).toHaveLength(12)
    expect(INSTITUTION_GRADES[0]).toBe('ef1')
    expect(INSTITUTION_GRADES.at(-1)).toBe('em3')
    expect(Object.keys(INSTITUTION_GRADE_LABELS)).toEqual([...INSTITUTION_GRADES])
    expect(isInstitutionGrade('ef9')).toBe(true)
    expect(isInstitutionGrade('ef10')).toBe(false)
    expect(isInstitutionGrade('em4')).toBe(false)
    expect(INSTITUTION_LINK_STATUSES).toEqual(['pending', 'active', 'ended'])
    expect(isInstitutionLinkStatus('ended')).toBe(true)
    expect(isInstitutionLinkStatus('revoked')).toBe(false)
    expect(INSTITUTION_LINKS_HEADER).toBe('x-auth-institutions')
  })

  test('a claim do token: aceita o formato e normaliza o id', () => {
    expect(
      parseInstitutionLinkClaims([
        { i: ESCOLA.toUpperCase(), k: 'escola', r: 'aluno', g: 'ef6' },
        { i: CLINICA, k: 'clinica', r: 'profissional' },
      ]),
    ).toEqual([
      { i: ESCOLA, k: 'escola', r: 'aluno', g: 'ef6' },
      { i: CLINICA, k: 'clinica', r: 'profissional' },
    ])
  })

  test('a claim do token recusa o que não é o formato', () => {
    expect(parseInstitutionLinkClaims(undefined)).toEqual([])
    expect(parseInstitutionLinkClaims('x')).toEqual([])
    expect(parseInstitutionLinkClaims({ i: ESCOLA, k: 'escola', r: 'aluno' })).toEqual([])
    expect(
      parseInstitutionLinkClaims([
        null,
        'texto',
        [ESCOLA, 'escola', 'aluno'],
        { i: 'nao-e-uuid', k: 'escola', r: 'aluno' },
        { i: ESCOLA, k: 'faculdade', r: 'aluno' },
        { i: ESCOLA, k: 'escola', r: 'diretor' },
        // Ano escolar só no aluno, e só do vocabulário.
        { i: ESCOLA, k: 'escola', r: 'professor', g: 'ef6' },
        { i: ESCOLA, k: 'escola', r: 'aluno', g: 'ef10' },
        { i: CLINICA, k: 'clinica', r: 'coordenacao' },
      ]),
    ).toEqual([{ i: CLINICA, k: 'clinica', r: 'coordenacao' }])
  })

  test('a claim junta a repetida (mesma instituição e papel) e corta em 10', () => {
    expect(
      parseInstitutionLinkClaims([
        { i: ESCOLA, k: 'escola', r: 'professor' },
        { i: ESCOLA, k: 'escola', r: 'professor' },
        { i: ESCOLA, k: 'escola', r: 'coordenacao' },
      ]),
    ).toEqual([
      { i: ESCOLA, k: 'escola', r: 'professor' },
      { i: ESCOLA, k: 'escola', r: 'coordenacao' },
    ])
    const many = Array.from({ length: 15 }, (_, n) => ({
      i: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
      k: 'parceira',
      r: 'profissional',
    }))
    const parsed = parseInstitutionLinkClaims(many)
    expect(parsed).toHaveLength(MAX_INSTITUTION_LINK_CLAIMS)
    expect(parsed[9]?.i).toBe('00000000-0000-4000-8000-000000000009')
  })

  test('cabeçalho: id:tipo:papel[:ano], separados por vírgula, ida e volta', () => {
    const claims: InstitutionLinkClaim[] = [
      { i: ESCOLA, k: 'escola', r: 'aluno', g: 'em1' },
      { i: CLINICA, k: 'clinica', r: 'profissional' },
    ]
    const header = formatInstitutionLinksHeader(claims)
    expect(header).toBe(`${ESCOLA}:escola:aluno:em1,${CLINICA}:clinica:profissional`)
    expect(parseInstitutionLinksHeader(header)).toEqual(claims)
    expect(formatInstitutionLinksHeader([])).toBe('')
  })

  test('o cabeçalho não leva entrada fora do vocabulário', () => {
    const forjado = [
      { i: ESCOLA, k: 'escola', r: 'diretor' },
      { i: CLINICA, k: 'clinica', r: 'coordenacao' },
    ] as unknown as InstitutionLinkClaim[]
    expect(formatInstitutionLinksHeader(forjado)).toBe(`${CLINICA}:clinica:coordenacao`)
  })

  test('leitura do cabeçalho é tolerante: ignora a entrada inválida', () => {
    expect(parseInstitutionLinksHeader(undefined)).toEqual([])
    expect(parseInstitutionLinksHeader('')).toEqual([])
    expect(
      parseInstitutionLinksHeader(
        [
          'lixo',
          `${ESCOLA}:escola`,
          `${ESCOLA}:escola:aluno:ef1:extra`,
          `${ESCOLA}:escola:professor:ef1`,
          'nao-uuid:escola:aluno',
          ` ${CLINICA}:clinica:coordenacao `,
          `${ESCOLA}:escola:aluno:ef3`,
        ].join(','),
      ),
    ).toEqual([
      { i: CLINICA, k: 'clinica', r: 'coordenacao' },
      { i: ESCOLA, k: 'escola', r: 'aluno', g: 'ef3' },
    ])
    const long = Array.from(
      { length: 12 },
      (_, n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}:escola:professor`,
    ).join(',')
    expect(parseInstitutionLinksHeader(long)).toHaveLength(MAX_INSTITUTION_LINK_CLAIMS)
  })
})
