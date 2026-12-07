import { describe, expect, test } from 'bun:test'
import {
  isSchoolProfileNotInClass,
  parseSchoolClassSessionStatus,
  parseSchoolContractLicenseCommand,
  parseSchoolSeatsCommand,
  parseSchoolStaffLicenseCommand,
  SCHOOL_AI_CHAT_REASON_LABELS,
  SCHOOL_AI_CHAT_REASONS,
  SCHOOL_PROFILE_NOT_IN_CLASS,
  SCHOOL_SEATS_SYNC_MAX,
  schoolAiChatControl,
  schoolAllowsAiChat,
} from '../src/institutions'
import { parseLessonEvidenceRequest } from '../src/lesson-sets'

// Sistema Zero Escola, lote E6: o fio das vagas e das licenças (serviço das escolas → Members) e a
// regra do Zappy da escola junto das chaves dos pais.

const ESCOLA = 'AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA'
const CONTRATO = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const P1 = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
const P2 = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'

describe('o contrato e as vagas no Members', () => {
  const contract = {
    institutionId: ESCOLA,
    contractId: CONTRATO,
    state: 'in_force' as const,
    seats: 40,
    startsOn: '2027-02-01',
    endsOn: null,
    library: true,
  }

  test('o contrato: ids em minúsculas, dias de verdade, vagas no teto', () => {
    expect(parseSchoolContractLicenseCommand(contract)).toEqual({
      ...contract,
      institutionId: ESCOLA.toLowerCase(),
    })
    for (const bad of [
      { ...contract, state: 'rascunho' },
      { ...contract, seats: 0 },
      { ...contract, seats: 5_001 },
      { ...contract, startsOn: '2027-02-30' },
      { ...contract, endsOn: '2027-01-01' },
      { ...contract, library: 'sim' },
      { ...contract, contractId: 'x' },
    ])
      expect(parseSchoolContractLicenseCommand(bad)).toBeNull()
  })

  test('as vagas: sem repetir perfil entre as listas, até 200 de cada, nunca vazio', () => {
    const seats = {
      institutionId: ESCOLA,
      contractId: CONTRATO,
      seats: [{ profileId: P1.toUpperCase(), library: true }],
      releases: [P2],
    }
    expect(parseSchoolSeatsCommand(seats)).toEqual({
      institutionId: ESCOLA.toLowerCase(),
      contractId: CONTRATO,
      seats: [{ profileId: P1, library: true }],
      releases: [P2],
    })
    expect(parseSchoolSeatsCommand({ ...seats, releases: [P1] })).toBeNull()
    expect(parseSchoolSeatsCommand({ ...seats, seats: [], releases: [] })).toBeNull()
    expect(
      parseSchoolSeatsCommand({
        ...seats,
        releases: Array.from(
          { length: SCHOOL_SEATS_SYNC_MAX + 1 },
          (_, i) => `${String(i).padStart(8, '0')}-0000-4000-8000-000000000000`,
        ),
      }),
    ).toBeNull()
    expect(parseSchoolSeatsCommand({ ...seats, seats: [{ profileId: P1 }] })).toBeNull()
  })

  test('a Jornada do professor: escola, pessoa e se está na equipe', () => {
    expect(
      parseSchoolStaffLicenseCommand({ institutionId: ESCOLA, userId: P1, active: true }),
    ).toEqual({ institutionId: ESCOLA.toLowerCase(), userId: P1, active: true })
    expect(parseSchoolStaffLicenseCommand({ institutionId: ESCOLA, userId: P1 })).toBeNull()
  })
})

describe('a regra do Zappy da escola', () => {
  const BAND: Record<string, string> = {
    ef3: 'explorador',
    ef5: 'construtor',
    ef6: 'inventor',
    ef8: 'arquiteto',
    ef10: 'arquiteto',
    em1: 'visionario',
  }
  const status = (grade: string, zappy: string, zappyOn: boolean, ageBand = BAND[grade]) => ({
    institutionId: ESCOLA.toLowerCase(),
    classId: CONTRATO,
    grade,
    ageBand,
    zappy,
    open: zappyOn,
    sessionId: null,
    closesAt: null,
    zappyWindow: zappyOn,
    zappyOn,
  })

  test('a resposta da escola é lida com a régua (torta = indisponível)', () => {
    expect(
      parseSchoolClassSessionStatus({ status: status('ef6', 'em_aula', false) }),
    ).toMatchObject({
      grade: 'ef6',
      ageBand: 'inventor',
      zappyOn: false,
    })
    // A Realizador não é faixa de turma: a resposta é torta.
    expect(
      parseSchoolClassSessionStatus({ status: status('ef6', 'em_aula', false, 'realizador') }),
    ).toBeNull()
    // Na janela da publicação, o serviço das escolas anterior não manda a faixa: vale a sugerida.
    expect(
      parseSchoolClassSessionStatus({
        status: { ...status('ef6', 'em_aula', false), ageBand: undefined },
      })?.ageBand,
    ).toBe('inventor')
    expect(parseSchoolClassSessionStatus({ status: status('ef10', 'em_aula', false) })).toBeNull()
    expect(parseSchoolClassSessionStatus({ status: status('ef6', 'sempre', false) })).toBeNull()
    expect(parseSchoolClassSessionStatus(null)).toBeNull()
  })

  test('a mais restrita vale, e a frase diz por quê', () => {
    expect(schoolAiChatControl([])).toEqual({ aiChat: true, rule: null, reason: null })
    expect(schoolAiChatControl([status('ef3', 'desligado', false) as never]).reason).toBe('faixa')
    // O 5º ano (Construtor) com a aula fechada: desligado pela aula, não pela faixa.
    expect(schoolAiChatControl([status('ef5', 'em_aula', false) as never]).reason).toBe('aula')
    expect(schoolAiChatControl([status('ef8', 'em_aula', false) as never]).reason).toBe('aula')
    expect(schoolAiChatControl([status('em1', 'desligado', false) as never]).reason).toBe('turma')
    expect(schoolAiChatControl([status('em1', 'livre', true) as never]).aiChat).toBe(true)
    expect(schoolAiChatControl([status('em1', 'livre', true) as never, null]).reason).toBe(
      'indisponivel',
    )
    for (const reason of SCHOOL_AI_CHAT_REASONS)
      expect(SCHOOL_AI_CHAT_REASON_LABELS[reason]).not.toContain('—')
  })

  test('sem o campo, a escola deixa; só `false` desliga', () => {
    expect(schoolAllowsAiChat(null)).toBe(true)
    expect(schoolAllowsAiChat({ schoolControls: null })).toBe(true)
    expect(schoolAllowsAiChat({ schoolControls: { aiChat: true } })).toBe(true)
    expect(schoolAllowsAiChat({ schoolControls: { aiChat: false } })).toBe(false)
  })
})

describe('"Feita antes" no pedido das evidências', () => {
  const now = new Date('2027-03-10T12:00:00.000Z')
  const body = {
    institutionId: ESCOLA,
    lessonIds: [CONTRATO],
    profileIds: [P1, P2],
  }

  test('o instante de cada aluno, só dos perfis pedidos e nunca depois do corte', () => {
    expect(
      parseLessonEvidenceRequest(
        { ...body, assignedSince: { [P1.toUpperCase()]: '2027-03-09T12:00:00-03:00' } },
        now,
      )?.assignedSince,
    ).toEqual({ [P1]: '2027-03-09T15:00:00.000Z' })
    expect(parseLessonEvidenceRequest(body, now)?.assignedSince).toBeUndefined()
    for (const assignedSince of [
      { [ESCOLA]: '2027-03-09T12:00:00Z' },
      { [P1]: '2027-03-11T12:00:00Z' },
      { [P1]: 'ontem' },
      [P1],
    ])
      expect(parseLessonEvidenceRequest({ ...body, assignedSince }, now)).toBeNull()
  })
})

describe('o 404 de "fora da turma" (revisão da E6)', () => {
  test('só o código próprio do serviço das escolas; qualquer outro corpo não é', () => {
    expect(
      isSchoolProfileNotInClass({ error: { code: SCHOOL_PROFILE_NOT_IN_CLASS, message: 'x' } }),
    ).toBe(true)
    for (const body of [
      { error: { code: 'NOT_FOUND' } },
      { error: 'SCHOOL_PROFILE_NOT_IN_CLASS' },
      null,
      'Not Found',
      {},
    ])
      expect(isSchoolProfileNotInClass(body)).toBe(false)
  })
})
