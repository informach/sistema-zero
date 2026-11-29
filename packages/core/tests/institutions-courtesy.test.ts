import { describe, expect, test } from 'bun:test'
import {
  attributeCodePlanPayers,
  COURTESY_COUNT_FOOTNOTE,
  COURTESY_END_REASONS,
  COURTESY_GRACE_DAYS,
  COURTESY_GRANT_STATUSES,
  COURTESY_INDICATED_VIA,
  COURTESY_INVITE_TTL_DAYS,
  COURTESY_MAX_SLOTS,
  COURTESY_OPEN_STATUSES,
  COURTESY_PAYERS_PER_SLOT,
  COURTESY_RENEWAL_WINDOW_DAYS,
  COURTESY_STAFF_ROLES,
  COURTESY_STATUSES,
  type CodePlanPayerCandidate,
  type CourtesyRenewalDecision,
  courtesyAccessUntil,
  courtesyCountSentence,
  courtesyDayLabel,
  courtesyItemSentence,
  courtesyLastDay,
  courtesyMissingForNext,
  courtesyMonthOf,
  courtesyNoRenewalReason,
  courtesyRenewalDecision,
  courtesyRenewalWindowOpen,
  courtesySlots,
  ENROLLMENT_PLAN_SOURCES,
  FUNNEL_ENROLLMENT_PLAN_SOURCES,
  INSTITUTION_STAFF_ROLES,
  type InstitutionContractMode,
  type InstitutionCourtesyItemView,
  type InstitutionCourtesyView,
  type InstitutionEnrollmentOptionsView,
  type InstitutionEnrollmentStatus,
  type InstitutionStatus,
  isCourtesyStaffRole,
  isEnrollmentPlanSource,
  isFunnelEnrollmentPlanSource,
  nextCourtesyMonth,
} from '../src/institutions'
import { saoPauloDayKey } from '../src/time'

// O plano de cortesia e a contagem das famílias pagantes (Famílias e Escolas, lote 16): as réguas
// do contrato `docs/familias-e-escolas/contratos/lote-16-cortesia.md` (seções 2, 3, 10 e 12.3).

/** Um horário de um dia civil de São Paulo (UTC−3, sem horário de verão). */
function at(day: string, time = '12:00'): Date {
  return new Date(`${day}T${time}:00-03:00`)
}

describe('constantes e listas da cortesia', () => {
  test('os números do contrato', () => {
    expect(COURTESY_PAYERS_PER_SLOT).toBe(20)
    expect(COURTESY_MAX_SLOTS).toBe(50)
    expect(COURTESY_RENEWAL_WINDOW_DAYS).toBe(5)
    expect(COURTESY_GRACE_DAYS).toBe(2)
    expect(COURTESY_INVITE_TTL_DAYS).toBe(30)
  })

  test('as listas que viram CHECK no banco do serviço', () => {
    expect([...COURTESY_STATUSES]).toEqual(['indicada', 'ativa', 'encerrada', 'cancelada'])
    expect([...COURTESY_OPEN_STATUSES]).toEqual(['indicada', 'ativa'])
    expect([...COURTESY_END_REASONS]).toEqual([
      'contagem',
      'parada',
      'inscricao',
      'instituicao',
      'prazo',
      'cancelada',
    ])
    expect([...COURTESY_INDICATED_VIA]).toEqual(['instituicao', 'equipe'])
    expect([...COURTESY_GRANT_STATUSES]).toEqual(['pendente', 'liberada', 'recusada'])
    for (const list of [
      COURTESY_STATUSES,
      COURTESY_END_REASONS,
      COURTESY_INDICATED_VIA,
      COURTESY_GRANT_STATUSES,
      ENROLLMENT_PLAN_SOURCES,
    ]) {
      expect(new Set(list).size).toBe(list.length)
      // Sem curinga de LIKE nem aspas: vão para o `sqlList` do CHECK.
      for (const value of list) expect(/^[a-z][a-z_-]*$/.test(value)).toBe(true)
    }
    for (const status of COURTESY_OPEN_STATUSES)
      expect((COURTESY_STATUSES as readonly string[]).includes(status)).toBe(true)
  })

  test('quem indica: gestão e coordenação, papéis da equipe da instituição', () => {
    expect([...COURTESY_STAFF_ROLES]).toEqual(['gestao', 'coordenacao'])
    for (const role of COURTESY_STAFF_ROLES)
      expect((INSTITUTION_STAFF_ROLES as readonly string[]).includes(role)).toBe(true)
    expect(isCourtesyStaffRole('gestao')).toBe(true)
    expect(isCourtesyStaffRole('coordenacao')).toBe(true)
    for (const role of ['professor', 'profissional', 'aluno', '', null])
      expect(isCourtesyStaffRole(role)).toBe(false)
  })

  test('a origem do plano: a cortesia entra na lista do banco e nunca vem do funil', () => {
    expect([...ENROLLMENT_PLAN_SOURCES]).toEqual(['pagamento', 'plano-existente', 'cortesia'])
    expect([...FUNNEL_ENROLLMENT_PLAN_SOURCES]).toEqual(['pagamento', 'plano-existente'])
    expect(isEnrollmentPlanSource('cortesia')).toBe(true)
    expect(isFunnelEnrollmentPlanSource('cortesia')).toBe(false)
    expect(isFunnelEnrollmentPlanSource('pagamento')).toBe(true)
    expect(isFunnelEnrollmentPlanSource('plano-existente')).toBe(true)
    expect(isFunnelEnrollmentPlanSource(undefined)).toBe(false)
  })

  test('as opções da inscrição aceitam a cortesia ausente, nula ou com a indicação', () => {
    const options: Pick<InstitutionEnrollmentOptionsView, 'courtesy'>[] = [
      {},
      { courtesy: null },
      { courtesy: { id: '00000000-0000-4000-8000-0000000000c1', childName: 'Ariel' } },
    ]
    expect(options.length).toBe(3)
  })
})

describe('as vagas: uma a cada 20 pagantes, até 50', () => {
  const rows: [number, number, number | null][] = [
    [0, 0, 20],
    [1, 0, 19],
    [19, 0, 1],
    [20, 1, 20],
    [21, 1, 19],
    [39, 1, 1],
    [40, 2, 20],
    [999, 49, 1],
    [1000, 50, null],
    [5000, 50, null],
  ]
  for (const [payers, slots, missing] of rows)
    test(`${payers} pagantes: ${slots} vagas, faltam ${missing}`, () => {
      expect(courtesySlots(payers)).toBe(slots)
      expect(courtesyMissingForNext(payers)).toBe(missing)
    })

  test('o que não é contagem vira zero; fração arredonda para baixo', () => {
    for (const value of [-3, Number.NaN, Number.NEGATIVE_INFINITY]) {
      expect(courtesySlots(value)).toBe(0)
      expect(courtesyMissingForNext(value)).toBe(20)
    }
    expect(courtesySlots(Number.POSITIVE_INFINITY)).toBe(0)
    expect(courtesySlots(20.7)).toBe(1)
    expect(courtesyMissingForNext(20.7)).toBe(20)
  })
})

describe('o mês de São Paulo e a validade', () => {
  test('23h30 do último dia ainda é o mês velho; 00h05 do dia 1º é o novo; dezembro vira janeiro', () => {
    expect(courtesyMonthOf(at('2026-11-30', '23:30'))).toBe('2026-11')
    expect(courtesyMonthOf(at('2026-12-01', '00:05'))).toBe('2026-12')
    expect(courtesyMonthOf(at('2026-12-31', '23:59'))).toBe('2026-12')
    expect(courtesyMonthOf(at('2027-01-01', '00:05'))).toBe('2027-01')
    // A meia-noite UTC ainda é a véspera em São Paulo.
    expect(courtesyMonthOf(new Date('2026-12-01T01:00:00.000Z'))).toBe('2026-11')
    expect(nextCourtesyMonth('2026-11')).toBe('2026-12')
    expect(nextCourtesyMonth('2026-12')).toBe('2027-01')
  })

  test('o último dia do mês liberado', () => {
    expect(courtesyLastDay('2026-11')).toBe('2026-11-30')
    expect(courtesyLastDay('2026-12')).toBe('2026-12-31')
    expect(courtesyLastDay('2027-02')).toBe('2027-02-28')
    expect(courtesyLastDay('2028-02')).toBe('2028-02-29')
  })

  test('a validade: 00:00 de São Paulo do dia 1º seguinte, mais os 2 dias de folga', () => {
    expect(courtesyAccessUntil('2026-11').toISOString()).toBe('2026-12-03T03:00:00.000Z')
    expect(courtesyAccessUntil('2026-12').toISOString()).toBe('2027-01-03T03:00:00.000Z')
    expect(courtesyAccessUntil('2027-02').toISOString()).toBe('2027-03-03T03:00:00.000Z')
    const until = courtesyAccessUntil('2026-11')
    expect(until.getTime()).toBe(at('2026-12-03', '00:00').getTime())
    expect(until.getTime() > at('2026-12-02', '23:59').getTime()).toBe(true)
    expect(saoPauloDayKey(until)).toBe('2026-12-03')
    // Cabe no `expiresAt` do `grant-manual`: sempre depois do último dia do mês.
    expect(saoPauloDayKey(new Date(until.getTime() - 1)) > courtesyLastDay('2026-11')).toBe(true)
  })

  test('a janela da renovação: os últimos 5 dias do mês liberado, ou depois', () => {
    expect(courtesyRenewalWindowOpen('2026-11', at('2026-11-01'))).toBe(false)
    expect(courtesyRenewalWindowOpen('2026-11', at('2026-11-25', '23:59'))).toBe(false)
    expect(courtesyRenewalWindowOpen('2026-11', at('2026-11-26', '00:05'))).toBe(true)
    expect(courtesyRenewalWindowOpen('2026-11', at('2026-11-30', '23:59'))).toBe(true)
    expect(courtesyRenewalWindowOpen('2026-11', at('2026-12-02'))).toBe(true)
    expect(courtesyRenewalWindowOpen('2026-11', at('2027-02-10'))).toBe(true)
    // Dezembro tem 31 dias; fevereiro de 2027, 28.
    expect(courtesyRenewalWindowOpen('2026-12', at('2026-12-26', '23:59'))).toBe(false)
    expect(courtesyRenewalWindowOpen('2026-12', at('2026-12-27', '00:00'))).toBe(true)
    expect(courtesyRenewalWindowOpen('2027-02', at('2027-02-23', '23:59'))).toBe(false)
    expect(courtesyRenewalWindowOpen('2027-02', at('2027-02-24', '00:00'))).toBe(true)
  })

  test('mês fora de AAAA-MM lança', () => {
    for (const month of ['2026-13', '2026-00', '2026-1', '26-01', '', '2026-11-01']) {
      expect(() => nextCourtesyMonth(month)).toThrow(RangeError)
      expect(() => courtesyLastDay(month)).toThrow(RangeError)
      expect(() => courtesyAccessUntil(month)).toThrow(RangeError)
      expect(() => courtesyRenewalWindowOpen(month, at('2026-11-10'))).toThrow(RangeError)
    }
  })
})

describe('attributeCodePlanPayers: cada família conta para uma instituição só', () => {
  const X = 'inst-x'
  const Y = 'inst-y'
  const Z = 'inst-z'
  const candidate = (
    accountId: string,
    institutionId: string,
    enrollmentId: string,
    confirmedAt: string,
    paidHere = false,
  ): CodePlanPayerCandidate => ({ accountId, institutionId, enrollmentId, confirmedAt, paidHere })
  const counts = (candidates: CodePlanPayerCandidate[], payers: string[]) =>
    Object.fromEntries(attributeCodePlanPayers(candidates, new Set(payers)))

  test('pagou em X e tem inscrição mais antiga em Y: conta só em X', () => {
    expect(
      counts(
        [
          candidate('a1', Y, 'e1', '2026-09-01T12:00:00.000Z'),
          candidate('a1', X, 'e2', '2026-10-01T12:00:00.000Z', true),
        ],
        ['a1'],
      ),
    ).toEqual({ [X]: 1 })
  })

  test('sem inscrição onde pagou: a inscrição elegível mais antiga', () => {
    expect(
      counts(
        [
          candidate('a1', X, 'e2', '2026-10-01T12:00:00.000Z'),
          candidate('a1', Y, 'e1', '2026-09-01T12:00:00.000Z'),
        ],
        ['a1'],
      ),
    ).toEqual({ [Y]: 1 })
  })

  test('pagou em duas: a mais antiga das que pagou; empate na data: o menor id', () => {
    expect(
      counts(
        [
          candidate('a1', Z, 'e0', '2026-08-01T12:00:00.000Z'),
          candidate('a1', X, 'e2', '2026-10-01T12:00:00.000Z', true),
          candidate('a1', Y, 'e1', '2026-09-01T12:00:00.000Z', true),
        ],
        ['a1'],
      ),
    ).toEqual({ [Y]: 1 })
    expect(
      counts(
        [
          candidate('a1', X, 'e-b', '2026-10-01T12:00:00.000Z'),
          candidate('a1', Y, 'e-a', '2026-10-01T12:00:00.000Z'),
        ],
        ['a1'],
      ),
    ).toEqual({ [Y]: 1 })
  })

  test('a inscrição encerrada sai da lista: a família vai para a outra, ou para lugar nenhum', () => {
    // A inscrição em X (onde pagou) foi encerrada: só a de Y continua elegível.
    expect(counts([candidate('a1', Y, 'e1', '2026-09-01T12:00:00.000Z')], ['a1'])).toEqual({
      [Y]: 1,
    })
    expect(counts([], ['a1'])).toEqual({})
  })

  test('dois filhos da mesma conta contam uma vez', () => {
    expect(
      counts(
        [
          candidate('a1', X, 'e1', '2026-09-01T12:00:00.000Z', true),
          candidate('a1', X, 'e2', '2026-09-02T12:00:00.000Z', true),
          candidate('a2', X, 'e3', '2026-09-03T12:00:00.000Z'),
        ],
        ['a1', 'a2'],
      ),
    ).toEqual({ [X]: 2 })
  })

  test('quem não paga fica fora; quem paga sem inscrição elegível não conta em lugar nenhum', () => {
    expect(
      counts(
        [
          candidate('a1', X, 'e1', '2026-09-01T12:00:00.000Z', true),
          candidate('nao-paga', X, 'e2', '2026-09-01T12:00:00.000Z', true),
        ],
        ['a1', 'paga-sem-inscricao'],
      ),
    ).toEqual({ [X]: 1 })
  })

  test('data ilegível vai para o fim da fila', () => {
    expect(
      counts(
        [candidate('a1', X, 'e1', 'quando?'), candidate('a1', Y, 'e2', '2026-12-01T12:00:00.000Z')],
        ['a1'],
      ),
    ).toEqual({ [Y]: 1 })
  })

  test('propriedade: nenhuma conta aparece em duas instituições, e cada uma segue a régua', () => {
    // Gerador determinístico (LCG): o teste é o mesmo em toda rodada.
    let seed = 20261129
    const random = (n: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648
      return seed % n
    }
    for (let round = 0; round < 200; round++) {
      const candidates: CodePlanPayerCandidate[] = []
      const accounts = Array.from({ length: 1 + random(12) }, (_, i) => `a${i}`)
      for (const account of accounts)
        for (let k = random(4); k > 0; k--)
          candidates.push(
            candidate(
              account,
              `inst-${random(5)}`,
              `e${candidates.length}`,
              `2026-${String(1 + random(12)).padStart(2, '0')}-${String(1 + random(28)).padStart(2, '0')}T12:00:00.000Z`,
              random(3) === 0,
            ),
          )
      const payers = new Set(accounts.filter(() => random(4) !== 0))
      const result = attributeCodePlanPayers(candidates, payers)
      const withCandidate = new Set(
        candidates.filter((c) => payers.has(c.accountId)).map((c) => c.accountId),
      )
      // Cada conta pagante com inscrição elegível conta exatamente uma vez.
      const total = [...result.values()].reduce((sum, n) => sum + n, 0)
      expect(total).toBe(withCandidate.size)
      // A instituição de cada conta, por uma conta feita à mão: onde pagou, depois a mais antiga.
      const expected = new Map<string, number>()
      for (const account of withCandidate) {
        const own = candidates.filter((c) => c.accountId === account)
        const pool = own.some((c) => c.paidHere) ? own.filter((c) => c.paidHere) : own
        const first = [...pool].sort(
          (a, b) =>
            Date.parse(a.confirmedAt) - Date.parse(b.confirmedAt) ||
            (a.enrollmentId < b.enrollmentId ? -1 : 1),
        )[0]
        if (first) expected.set(first.institutionId, (expected.get(first.institutionId) ?? 0) + 1)
      }
      expect(Object.fromEntries(result)).toEqual(Object.fromEntries(expected))
    }
  })
})

describe('courtesyRenewalDecision: renovar, manter, avisar e encerrar', () => {
  type Input = Parameters<typeof courtesyRenewalDecision>[0]
  const base: Input = {
    now: at('2026-11-10'),
    grantedMonth: '2026-11',
    accessUntil: courtesyAccessUntil('2026-11').toISOString(),
    renewalStopped: false,
    rank: 1,
    payingFamilies: 20,
    institution: { status: 'em_uso', contractModes: ['codigo'] },
    enrollmentStatus: 'confirmada',
  }
  const closed: { status: InstitutionStatus; contractModes: InstitutionContractMode[] } = {
    status: 'encerrada',
    contractModes: ['codigo'],
  }
  const rows: [string, Partial<Input>, CourtesyRenewalDecision][] = [
    ['janela fechada no meio do mês: mantém', {}, { action: 'manter' }],
    [
      'véspera da janela (25/11 23h59): mantém',
      { now: at('2026-11-25', '23:59') },
      { action: 'manter' },
    ],
    [
      'janela aberta (26/11 00h05): renova o mês seguinte',
      { now: at('2026-11-26', '00:05') },
      { action: 'renovar', month: '2026-12' },
    ],
    [
      'último dia, tudo certo: renova',
      { now: at('2026-11-30', '23:59') },
      { action: 'renovar', month: '2026-12' },
    ],
    [
      'dias de folga (2/12), tudo certo: renova o mês corrente',
      { now: at('2026-12-02') },
      { action: 'renovar', month: '2026-12' },
    ],
    [
      'dezembro renova janeiro',
      {
        now: at('2026-12-28'),
        grantedMonth: '2026-12',
        accessUntil: courtesyAccessUntil('2026-12').toISOString(),
      },
      { action: 'renovar', month: '2027-01' },
    ],
    [
      'depois de renovar, a mesma volta mantém (uma concessão só)',
      {
        now: at('2026-11-27'),
        grantedMonth: '2026-12',
        accessUntil: courtesyAccessUntil('2026-12').toISOString(),
      },
      { action: 'manter' },
    ],
    [
      'pausada continua renovando',
      { now: at('2026-11-27'), institution: { status: 'pausada', contractModes: ['codigo'] } },
      { action: 'renovar', month: '2026-12' },
    ],
    [
      'inscrição esperando a criança renova',
      { now: at('2026-11-27'), enrollmentStatus: 'aguardando_crianca' },
      { action: 'renovar', month: '2026-12' },
    ],
    [
      'a 2ª ativa renova com 40 pagantes',
      { now: at('2026-11-27'), rank: 2, payingFamilies: 40 },
      { action: 'renovar', month: '2026-12' },
    ],
    [
      'a 2ª ativa com 39 pagantes, antes do último dia: mantém (a contagem pode voltar)',
      { now: at('2026-11-27'), rank: 2, payingFamilies: 39 },
      { action: 'manter' },
    ],
    [
      'a posição acima das vagas no último dia: avisa o fim',
      { now: at('2026-11-30'), rank: 2, payingFamilies: 39 },
      { action: 'avisar-fim', reason: 'contagem' },
    ],
    [
      'nos dias de folga, sem renovar: continua avisando (quem chama manda uma vez)',
      { now: at('2026-12-02', '23:59'), payingFamilies: 19 },
      { action: 'avisar-fim', reason: 'contagem' },
    ],
    [
      'depois da validade, abaixo das vagas: encerra pela contagem',
      { now: at('2026-12-03', '00:00'), payingFamilies: 19 },
      { action: 'encerrar', reason: 'contagem' },
    ],
    [
      'renovação parada no meio do mês: mantém (vale até o fim do mês)',
      { renewalStopped: true },
      { action: 'manter' },
    ],
    [
      'renovação parada, na janela antes do último dia: mantém',
      { now: at('2026-11-28'), renewalStopped: true },
      { action: 'manter' },
    ],
    [
      'renovação parada, no último dia: avisa o fim',
      { now: at('2026-11-30', '00:00'), renewalStopped: true },
      { action: 'avisar-fim', reason: 'parada' },
    ],
    [
      'renovação parada, depois da validade: encerra',
      { now: at('2026-12-04'), renewalStopped: true },
      { action: 'encerrar', reason: 'parada' },
    ],
    [
      'instituição encerrada não renova',
      { now: at('2026-11-30'), institution: closed },
      { action: 'avisar-fim', reason: 'instituicao' },
    ],
    [
      'instituição sem o modo código não renova',
      {
        now: at('2026-12-05'),
        institution: { status: 'em_uso', contractModes: ['grade', 'vagas'] },
      },
      { action: 'encerrar', reason: 'instituicao' },
    ],
    [
      'instituição preparando não renova',
      { now: at('2026-12-05'), institution: { status: 'preparando', contractModes: ['codigo'] } },
      { action: 'encerrar', reason: 'instituicao' },
    ],
    [
      'inscrição encerrada não renova',
      { now: at('2026-12-05'), enrollmentStatus: 'encerrada' },
      { action: 'encerrar', reason: 'inscricao' },
    ],
    [
      'o ciclo parado por semanas: libera o mês corrente e pula os perdidos',
      { now: at('2027-01-15') },
      { action: 'renovar', month: '2027-01' },
    ],
    [
      'o ciclo parado por semanas, com motivo: encerra',
      { now: at('2027-01-15'), payingFamilies: 0 },
      { action: 'encerrar', reason: 'contagem' },
    ],
  ]
  for (const [name, over, expected] of rows)
    test(name, () => {
      expect(courtesyRenewalDecision({ ...base, ...over })).toEqual(expected)
    })

  test('a ordem dos motivos: parada, instituicao, inscricao, contagem', () => {
    const allWrong: Partial<Input> = {
      now: at('2026-12-10'),
      renewalStopped: true,
      institution: closed,
      enrollmentStatus: 'encerrada',
      payingFamilies: 0,
    }
    const reasonOf = (over: Partial<Input>) => {
      const decision = courtesyRenewalDecision({ ...base, ...allWrong, ...over })
      return decision.action === 'encerrar' ? decision.reason : decision.action
    }
    expect(reasonOf({})).toBe('parada')
    expect(reasonOf({ renewalStopped: false })).toBe('instituicao')
    expect(reasonOf({ renewalStopped: false, institution: base.institution })).toBe('inscricao')
    expect(
      reasonOf({
        renewalStopped: false,
        institution: base.institution,
        enrollmentStatus: 'confirmada',
      }),
    ).toBe('contagem')
  })

  test('toda inscrição fora de confirmada e aguardando_crianca é motivo de fim', () => {
    const statuses: InstitutionEnrollmentStatus[] = [
      'aguardando_pagamento',
      'aguardando_crianca',
      'confirmada',
      'cancelada',
      'encerrada',
    ]
    for (const enrollmentStatus of statuses)
      expect(courtesyNoRenewalReason({ ...base, enrollmentStatus })).toBe(
        enrollmentStatus === 'confirmada' || enrollmentStatus === 'aguardando_crianca'
          ? null
          : 'inscricao',
      )
  })

  test('mês, validade ou posição inválidos lançam', () => {
    expect(() => courtesyRenewalDecision({ ...base, grantedMonth: '2026-13' })).toThrow(RangeError)
    expect(() => courtesyRenewalDecision({ ...base, accessUntil: 'amanhã' })).toThrow(RangeError)
    expect(() => courtesyRenewalDecision({ ...base, rank: 0 })).toThrow(RangeError)
    expect(() => courtesyRenewalDecision({ ...base, rank: 1.5 })).toThrow(RangeError)
    expect(() => courtesyRenewalDecision({ ...base, now: new Date(Number.NaN) })).toThrow(
      RangeError,
    )
  })
})

describe('as frases da cortesia', () => {
  test('o dia por extenso: dia civil ou instante lido em São Paulo', () => {
    expect(courtesyDayLabel('2026-12-03')).toBe('3 de dezembro')
    expect(courtesyDayLabel('2026-12-01')).toBe('1º de dezembro')
    expect(courtesyDayLabel('2026-03-31')).toBe('31 de março')
    // 02:00 UTC de 1º/12 ainda é 30/11 em São Paulo.
    expect(courtesyDayLabel('2026-12-01T02:00:00.000Z')).toBe('30 de novembro')
    for (const value of [null, '', 'ontem', '2026-02-31', '2026-13-01'])
      expect(courtesyDayLabel(value)).toBe(null)
  })

  test('a contagem abaixo de 20, com singular e plural', () => {
    const sentence = (payingFamilies: number) =>
      courtesyCountSentence({
        payingFamilies,
        countedOn: '2026-12-03',
        institutionName: 'Clínica Girassol',
      })
    expect(sentence(7)).toBe(
      '7 famílias pagantes. Faltam 13 para o primeiro plano de cortesia. Contagem de 3 de dezembro.',
    )
    expect(sentence(1)).toBe(
      '1 família pagante. Faltam 19 para o primeiro plano de cortesia. Contagem de 3 de dezembro.',
    )
    expect(sentence(19)).toBe(
      '19 famílias pagantes. Falta 1 para o primeiro plano de cortesia. Contagem de 3 de dezembro.',
    )
    expect(sentence(0)).toBe(
      '0 famílias pagantes. Faltam 20 para o primeiro plano de cortesia. Contagem de 3 de dezembro.',
    )
  })

  test('com vagas: o artigo da instituição, o plural dos planos e o que falta para o próximo', () => {
    const sentence = (payingFamilies: number, institutionName = 'Clínica Girassol') =>
      courtesyCountSentence({ payingFamilies, countedOn: '2026-12-01', institutionName })
    expect(sentence(20)).toBe(
      '20 famílias pagantes pelo código. A Clínica Girassol tem 1 plano de cortesia. Faltam 20 para o próximo. Contagem de 1º de dezembro.',
    )
    expect(sentence(59, 'Projeto Semear')).toBe(
      '59 famílias pagantes pelo código. O Projeto Semear tem 2 planos de cortesia. Falta 1 para o próximo. Contagem de 1º de dezembro.',
    )
    // No teto de 50, sem o "Faltam".
    expect(sentence(1234, 'Girassol')).toBe(
      '1234 famílias pagantes pelo código. Girassol tem 50 planos de cortesia. Contagem de 1º de dezembro.',
    )
  })

  test('sem contagem ainda; e o rodapé', () => {
    expect(
      courtesyCountSentence({ payingFamilies: 0, countedOn: null, institutionName: 'Girassol' }),
    ).toBe('A primeira contagem sai amanhã de manhã.')
    expect(COURTESY_COUNT_FOOTNOTE).toBe(
      'A instituição vê só quantas famílias pagam pelo código, nunca quem paga.',
    )
  })

  const item = (over: Partial<InstitutionCourtesyItemView> = {}): InstitutionCourtesyItemView => ({
    id: '00000000-0000-4000-8000-0000000000c1',
    status: 'indicada',
    childName: 'Ariel',
    email: 'familia@exemplo.com.br',
    indicatedVia: 'instituicao',
    indicatedAt: '2026-12-03T15:00:00.000Z',
    acceptedAt: null,
    lastDay: null,
    renews: false,
    renewalStopped: false,
    endedAt: null,
    endedReason: null,
    rank: null,
    ...over,
  })
  const active = item({
    status: 'ativa',
    childName: 'Ariel S.',
    acceptedAt: '2026-12-04T15:00:00.000Z',
    lastDay: '2026-12-31',
    renews: true,
    rank: 2,
  })

  test('cada situação da cortesia', () => {
    expect(courtesyItemSentence(item(), COURTESY_PAYERS_PER_SLOT)).toBe(
      'Ariel · esperando a família (familia@exemplo.com.br), indicada em 3 de dezembro.',
    )
    expect(courtesyItemSentence(active, COURTESY_PAYERS_PER_SLOT)).toBe(
      'Ariel S. · em uso desde 4 de dezembro, vale até 31 de dezembro. Renova no fim do mês enquanto houver 40 famílias pagantes.',
    )
    expect(
      courtesyItemSentence(
        { ...active, renews: false, renewalStopped: true },
        COURTESY_PAYERS_PER_SLOT,
      ),
    ).toBe(
      'Ariel S. · em uso desde 4 de dezembro, vale até 31 de dezembro. Não será renovado: termina em 31 de dezembro.',
    )
    // Com o número reduzido num teste local, o singular.
    expect(courtesyItemSentence({ ...active, rank: 1 }, 1)).toBe(
      'Ariel S. · em uso desde 4 de dezembro, vale até 31 de dezembro. Renova no fim do mês enquanto houver 1 família pagante.',
    )
  })

  test('encerrada, com cada motivo; cancelada, com o prazo', () => {
    const ended = (
      endedReason: InstitutionCourtesyItemView['endedReason'],
      rank: number | null = null,
    ) =>
      courtesyItemSentence(
        item({ status: 'encerrada', endedAt: '2027-01-03T10:00:00.000Z', endedReason, rank }),
        COURTESY_PAYERS_PER_SLOT,
      )
    expect(ended('contagem', 3)).toBe(
      'Ariel · encerrado em 3 de janeiro: a contagem ficou abaixo de 60.',
    )
    expect(ended('contagem')).toBe(
      'Ariel · encerrado em 3 de janeiro: a contagem ficou abaixo do necessário para renovar.',
    )
    expect(ended('parada')).toBe('Ariel · encerrado em 3 de janeiro: a renovação foi parada.')
    expect(ended('inscricao')).toBe('Ariel · encerrado em 3 de janeiro: a inscrição foi encerrada.')
    expect(ended('instituicao')).toBe(
      'Ariel · encerrado em 3 de janeiro: a instituição deixou de oferecer o plano pelo código.',
    )
    const canceled = (endedReason: InstitutionCourtesyItemView['endedReason']) =>
      courtesyItemSentence(
        item({ status: 'cancelada', endedAt: '2027-01-02T10:00:00.000Z', endedReason }),
        COURTESY_PAYERS_PER_SLOT,
      )
    expect(canceled('prazo')).toBe(
      'Ariel · indicação cancelada em 2 de janeiro: a família não aceitou em 30 dias.',
    )
    expect(canceled('cancelada')).toBe('Ariel · indicação cancelada em 2 de janeiro.')
    expect(canceled('inscricao')).toBe(
      'Ariel · indicação cancelada em 2 de janeiro: a inscrição foi cancelada.',
    )
  })

  test('nenhuma frase usa artigo ou pronome para a criança, nem travessão', () => {
    const child = 'Ariel'
    const texts: string[] = []
    for (const payingFamilies of [0, 1, 19, 20, 21, 39, 40, 999, 1000])
      for (const institutionName of ['Clínica Girassol', 'Colégio Aurora', 'Girassol'])
        for (const countedOn of ['2026-12-03', null])
          texts.push(courtesyCountSentence({ payingFamilies, countedOn, institutionName }))
    for (const status of COURTESY_STATUSES)
      for (const endedReason of [null, ...COURTESY_END_REASONS])
        for (const renews of [true, false])
          for (const rank of [null, 1, 2])
            texts.push(
              courtesyItemSentence(
                item({
                  status,
                  childName: child,
                  acceptedAt: '2026-12-04T15:00:00.000Z',
                  lastDay: '2026-12-31',
                  endedAt: '2027-01-03T10:00:00.000Z',
                  endedReason,
                  renews,
                  rank,
                }),
                COURTESY_PAYERS_PER_SLOT,
              ),
            )
    texts.push(COURTESY_COUNT_FOOTNOTE)
    for (const text of texts) {
      const padded = ` ${text.toLowerCase()} `
      for (const pronoun of [' ele ', ' ela ', ' dele ', ' dela ', ' nele ', ' nela ', ' lhe '])
        expect(padded.includes(pronoun)).toBe(false)
      for (const article of [' o ', ' a ', ' do ', ' da ', ' no ', ' na ', ' pelo ', ' pela '])
        expect(padded.includes(`${article}${child.toLowerCase()}`)).toBe(false)
      expect(/[—–]/.test(text)).toBe(false)
    }
  })

  test('a vista do espaço tem as chaves do contrato (nada de quem paga)', () => {
    const view: InstitutionCourtesyView = {
      institution: {
        id: '00000000-0000-4000-8000-0000000000a1',
        name: 'Girassol',
        kind: 'clinica',
      },
      payingFamilies: 20,
      countedOn: '2026-12-03',
      slots: 1,
      open: 1,
      canIndicate: false,
      indicateBlocked: 'sem-vaga',
      courtesies: [active],
    }
    expect(Object.keys(view).sort()).toEqual([
      'canIndicate',
      'countedOn',
      'courtesies',
      'indicateBlocked',
      'institution',
      'open',
      'payingFamilies',
      'slots',
    ])
  })
})
