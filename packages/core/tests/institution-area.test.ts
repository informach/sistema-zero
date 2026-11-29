import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  AREA_ATTENTION_KINDS,
  AREA_CHILDREN_MAX,
  AREA_JOURNEY_LEVELS,
  AREA_MENU,
  AREA_PREVIEW_ROWS,
  AREA_PROGRESS_MAX_GROUPS,
  AREA_STOP_GAP_MINUTES,
  AREA_TEXTS,
  type AssignmentLessonRef,
  type AssignmentView,
  ageOnDay,
  areaClockText,
  areaGreeting,
  areaKindNoun,
  areaMenuFor,
  areaSinceText,
  areaVisitText,
  assignmentRecipientFacts,
  attendedPlanLine,
  attentionText,
  CHILD_PLAN_CACHE_MS,
  CHILD_PLAN_LESSON_STATES,
  CHILD_PLAN_TEXTS,
  type ChildPlanCardView,
  childAgeText,
  childFirstName,
  childPlanCardTexts,
  childPlanLessonStates,
  childRowLabel,
  childSituationText,
  type EnrollmentFollowUpView,
  enrollmentEndedByInstitutionText,
  FOLLOW_UP_TEXTS,
  familyPlanTexts,
  followUpCardTexts,
  followUpTexts,
  INSTITUTION_AREA_KINDS,
  INSTITUTION_AREA_ROLES,
  type InstitutionAttendedChildView,
  type InstitutionChildFileView,
  type InstitutionLinkClaim,
  type InstitutionProfessionalRowView,
  institutionAreaLinks,
  institutionPhraseLower,
  isInstitutionAreaKind,
  isInstitutionAreaRole,
  JOURNEY_LEVELS_MAX,
  PROFILE_AGES_MAX,
  parseAssignProfessionalInput,
  parseJourneyLevelsRequest,
  parseJourneyLevelsResponse,
  parseProfileAgesRequest,
  parseProfileAgesResponse,
  parseSpaceInviteInput,
  planFocusSkills,
  planWeekFacts,
  planWeekSummaryFilename,
  planWeekSummaryText,
  professionalRowStatusText,
  relativeDayText,
  STAFF_VISIT_WINDOW_MINUTES,
} from '../src/institutions'
import { JOURNEY_LEVEL_SLUGS } from '../src/journey'
import type { LessonEvidenceResponse, LessonEvidenceTimelineEvent } from '../src/lesson-sets'

const uuid = (n: number) => `00000000-0000-4000-8000-${n.toString(16).padStart(12, '0')}`
const INST_A = uuid(900)
const INST_B = uuid(901)
const INST_C = uuid(902)
const L1 = uuid(1)
const L2 = uuid(2)
const L3 = uuid(3)
const L4 = uuid(4)
const L5 = uuid(5)
const P1 = uuid(101)
const P2 = uuid(102)
const P3 = uuid(103)

/** Quarta-feira, 25 de novembro de 2026, 14:05 em São Paulo (UTC-3). A semana começou em 23/11. */
const NOW = new Date('2026-11-25T17:05:00.000Z')
/** Um instante de São Paulo ("2026-11-23 10:00") em ISO. */
const sp = (dayTime: string) => new Date(`${dayTime.replace(' ', 'T')}:00.000-03:00`).toISOString()

const LESSONS: AssignmentLessonRef[] = [
  { id: L1, number: 1, title: 'A nave se move' },
  { id: L2, number: 2, title: 'A nave atira' },
  { id: L3, number: 3, title: 'Os asteroides' },
]

const ev = (
  lessonId: string,
  kind: LessonEvidenceTimelineEvent['kind'],
  at: string,
  passed = kind === 'concluiu',
): LessonEvidenceTimelineEvent => ({ at: sp(at), lessonId, kind, passed })

const facts = (events: LessonEvidenceTimelineEvent[], completedBefore: string[] = []) =>
  planWeekFacts({ events, lessons: LESSONS, completedBefore: new Set(completedBefore), now: NOW })

describe('vocabulário, tetos e o módulo', () => {
  test('as listas e os tetos', () => {
    expect([...INSTITUTION_AREA_KINDS]).toEqual(['clinica', 'parceira'])
    expect([...INSTITUTION_AREA_ROLES]).toEqual(['coordenacao', 'profissional'])
    expect(isInstitutionAreaKind('clinica')).toBe(true)
    expect(isInstitutionAreaKind('escola')).toBe(false)
    expect(isInstitutionAreaRole('profissional')).toBe(true)
    expect(isInstitutionAreaRole('professor')).toBe(false)
    expect([...AREA_ATTENTION_KINDS]).toEqual([
      'mural-desligado',
      'sem-profissional',
      'profissional-saiu',
      'convite-vencido',
      'cortesia-livre',
    ])
    expect([...CHILD_PLAN_LESSON_STATES]).toEqual([
      'feita_na_semana',
      'feita',
      'sua_vez',
      'depois',
      'fora_do_ar',
    ])
    expect(STAFF_VISIT_WINDOW_MINUTES).toBe(120)
    expect(AREA_CHILDREN_MAX).toBe(200)
    expect(AREA_PREVIEW_ROWS).toBe(3)
    expect(AREA_PROGRESS_MAX_GROUPS).toBe(10)
    expect(AREA_STOP_GAP_MINUTES).toBe(30)
    expect(CHILD_PLAN_CACHE_MS).toBe(60_000)
    expect(PROFILE_AGES_MAX).toBe(60)
    expect(JOURNEY_LEVELS_MAX).toBe(60)
  })

  test('AREA_JOURNEY_LEVELS é a lista da Jornada, na mesma ordem', () => {
    expect([...AREA_JOURNEY_LEVELS]).toEqual([...JOURNEY_LEVEL_SLUGS])
  })

  test('roda no navegador: só tipos da Jornada, dos conjuntos e do motor; sem zod', () => {
    const source = readFileSync(join(import.meta.dir, '../src/institutions/area.ts'), 'utf8')
    const imports = [...source.matchAll(/^import (type )?\{[^}]*\} from '([^']+)'/gm)].map(
      (m) => `${m[1] ?? ''}${m[2]}`,
    )
    expect(imports.sort()).toEqual([
      '../skills',
      '../time',
      './index',
      'type ../journey',
      'type ../lesson-sets',
      'type ./assignments',
    ])
    expect(/from ['"]zod['"]|require\(/.test(source)).toBe(false)
  })
})

describe('institutionAreaLinks (regras adotadas 90 a 93)', () => {
  const claim = (i: string, k: InstitutionLinkClaim['k'], r: InstitutionLinkClaim['r']) => ({
    i,
    k,
    r,
  })

  test('escola e aluno ficam de fora; um por instituição, na ordem; a coordenação vence', () => {
    const links = institutionAreaLinks([
      claim(INST_C, 'escola', 'coordenacao'),
      claim(INST_A, 'clinica', 'profissional'),
      claim(INST_B, 'parceira', 'aluno'),
      claim(INST_B.toUpperCase(), 'parceira', 'profissional'),
      claim(INST_A, 'clinica', 'coordenacao'),
    ])
    expect(links).toEqual([
      { institutionId: INST_A, kind: 'clinica', role: 'coordenacao' },
      { institutionId: INST_B, kind: 'parceira', role: 'profissional' },
    ])
  })

  test('sem claim, ou só escola e aluno, a lista é vazia', () => {
    expect(institutionAreaLinks(undefined)).toEqual([])
    expect(institutionAreaLinks([])).toEqual([])
    expect(
      institutionAreaLinks([
        claim(INST_C, 'escola', 'professor'),
        claim(INST_C, 'escola', 'gestao'),
        claim(INST_A, 'clinica', 'aluno'),
      ]),
    ).toEqual([])
  })
})

describe('areaMenuFor (tabela 1.1)', () => {
  test('coordenação, profissional e a visita da equipe', () => {
    const view = (role: 'coordenacao' | 'profissional' | null) =>
      areaMenuFor(role).map((item) => [item.id, item.label, item.path])
    expect(view('coordenacao')).toEqual([
      ['inicio', 'Início', ''],
      ['criancas', 'Crianças', '/criancas'],
      ['profissionais', 'Profissionais', '/profissionais'],
      ['vagas', 'Vagas', '/vagas'],
    ])
    expect(view('profissional')).toEqual([
      ['inicio', 'Início', ''],
      ['criancas', 'Crianças', '/criancas'],
      ['planos', 'Planos combinados', '/planos'],
    ])
    expect(areaMenuFor(null)).toBe(AREA_MENU.coordenacao)
  })
})

describe('idades e postos (seções 6.1 e 7)', () => {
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

  test('os pedidos: 1 a 60 uuids sem repetir, minúsculos', () => {
    expect(parseProfileAgesRequest({ profileIds: [P1.toUpperCase(), P2], extra: 1 })).toEqual({
      profileIds: [P1, P2],
    })
    expect(parseJourneyLevelsRequest({ profileIds: [P1] })).toEqual({ profileIds: [P1] })
    const sixtyOne = Array.from({ length: 61 }, (_, i) => uuid(i + 200))
    for (const parse of [parseProfileAgesRequest, parseJourneyLevelsRequest]) {
      expect(parse({ profileIds: sixtyOne.slice(0, 60) })).not.toBeNull()
      for (const bad of [
        { profileIds: sixtyOne },
        { profileIds: [] },
        { profileIds: [P1, P1.toUpperCase()] },
        { profileIds: ['perfil'] },
        { profileIds: P1 },
        null,
        [P1],
      ])
        expect(parse(bad)).toBeNull()
    }
  })

  test('a resposta das idades: ordem pedida; repetido, faltando, a mais ou idade torta recusam', () => {
    const ids = [P1, P2]
    expect(
      parseProfileAgesResponse(
        {
          ages: [
            { profileId: P2.toUpperCase(), age: null, birthDate: '2015-01-01' },
            { profileId: P1, age: 11, name: 'Theo' },
          ],
        },
        ids,
      ),
    ).toEqual({
      ages: [
        { profileId: P1, age: 11 },
        { profileId: P2, age: null },
      ],
    })
    const bad: unknown[] = [
      { ages: [{ profileId: P1, age: 11 }] },
      {
        ages: [
          { profileId: P1, age: 11 },
          { profileId: P1, age: 11 },
        ],
      },
      {
        ages: [
          { profileId: P1, age: 11 },
          { profileId: P3, age: 9 },
        ],
      },
      {
        ages: [
          { profileId: P1, age: 11.5 },
          { profileId: P2, age: 9 },
        ],
      },
      {
        ages: [
          { profileId: P1, age: -1 },
          { profileId: P2, age: 9 },
        ],
      },
      {
        ages: [
          { profileId: P1, age: '11' },
          { profileId: P2, age: 9 },
        ],
      },
      { ages: 'nada' },
      null,
    ]
    for (const input of bad) expect(parseProfileAgesResponse(input, ids)).toBeNull()
  })

  test('a resposta dos postos: posto fora da lista recusa; sem linha, null', () => {
    const ids = [P1, P2]
    expect(
      parseJourneyLevelsResponse(
        {
          levels: [
            { profileId: P2, level: null },
            { profileId: P1, level: 'coder' },
          ],
        },
        ids,
      ),
    ).toEqual({
      levels: [
        { profileId: P1, level: 'coder' },
        { profileId: P2, level: null },
      ],
    })
    expect(
      parseJourneyLevelsResponse(
        {
          levels: [
            { profileId: P1, level: 'mestre' },
            { profileId: P2, level: null },
          ],
        },
        ids,
      ),
    ).toBeNull()
    expect(
      parseJourneyLevelsResponse({ levels: [{ profileId: P1, level: 'coder' }] }, ids),
    ).toBeNull()
  })
})

describe('os corpos do espaço', () => {
  test('o convite: só o e-mail, normalizado', () => {
    expect(
      parseSpaceInviteInput({ email: '  Camila@Exemplo.com.br ', role: 'coordenacao' }),
    ).toEqual({ email: 'camila@exemplo.com.br' })
    for (const bad of [{ email: 'camila' }, { email: 1 }, {}, null])
      expect(parseSpaceInviteInput(bad)).toBeNull()
  })

  test('quem atende: o uuid do convite aceito ou null; ausente recusa', () => {
    expect(parseAssignProfessionalInput({ professionalRef: P1.toUpperCase() })).toEqual({
      professionalRef: P1,
    })
    expect(parseAssignProfessionalInput({ professionalRef: null })).toEqual({
      professionalRef: null,
    })
    for (const bad of [{}, { professionalRef: 'camila' }, { professionalRef: 1 }, null])
      expect(parseAssignProfessionalInput(bad)).toBeNull()
  })
})

describe('frases de base (12.2)', () => {
  test('areaGreeting nas três faixas, pela hora de São Paulo', () => {
    // 07:00 em UTC são 04:00 em São Paulo: ainda é noite lá.
    expect(areaGreeting('Sílvia Ramos', new Date('2026-11-25T07:00:00.000Z'))).toBe(
      'Boa noite, Sílvia',
    )
    expect(areaGreeting('Sílvia', new Date('2026-11-25T08:00:00.000-03:00'))).toBe(
      'Bom dia, Sílvia',
    )
    expect(areaGreeting('Sílvia', new Date('2026-11-25T05:00:00.000-03:00'))).toBe(
      'Bom dia, Sílvia',
    )
    expect(areaGreeting('Sílvia', new Date('2026-11-25T11:59:00.000-03:00'))).toBe(
      'Bom dia, Sílvia',
    )
    expect(areaGreeting('Sílvia', new Date('2026-11-25T12:00:00.000-03:00'))).toBe(
      'Boa tarde, Sílvia',
    )
    expect(areaGreeting('Sílvia', new Date('2026-11-25T17:59:00.000-03:00'))).toBe(
      'Boa tarde, Sílvia',
    )
    expect(areaGreeting(null, new Date('2026-11-25T18:00:00.000-03:00'))).toBe('Boa noite')
    expect(areaGreeting('  ', new Date('2026-11-25T04:59:00.000-03:00'))).toBe('Boa noite')
  })

  test('a instituição no meio da frase e o tipo', () => {
    expect(institutionPhraseLower('Clínica  Girassol')).toBe('a Clínica Girassol')
    expect(institutionPhraseLower('Projeto Sol')).toBe('o Projeto Sol')
    expect(institutionPhraseLower('Laopa')).toBe('Laopa')
    expect(institutionPhraseLower('Arte Viva')).toBe('Arte Viva')
    expect(areaKindNoun('clinica', 'A')).toBe('A clínica')
    expect(areaKindNoun('clinica', 'pela')).toBe('pela clínica')
    expect(areaKindNoun('parceira', 'da')).toBe('do projeto')
    expect(areaKindNoun('parceira', 'pela')).toBe('pelo projeto')
    expect(areaSinceText('2029-03')).toBe('instituição parceira desde março de 2029')
    expect(areaSinceText('março')).toBe('instituição parceira')
  })

  test('a criança na linha: nome curto, idade e primeiro nome', () => {
    expect(childAgeText(13)).toBe('13 anos')
    expect(childAgeText(1)).toBe('1 ano')
    expect(childAgeText(null)).toBeNull()
    expect(childRowLabel({ name: 'Davi Pereira', age: 13 })).toBe('Davi P., 13 anos')
    expect(childRowLabel({ name: 'Davi P.', age: null })).toBe('Davi P.')
    expect(childFirstName('  Theo   Martins ')).toBe('Theo')
  })

  test('relativeDayText e childSituationText: hoje, ontem, dia da semana e data', () => {
    expect(relativeDayText(sp('2026-11-25 00:10'), NOW)).toBe('hoje')
    expect(relativeDayText(sp('2026-11-24 23:59'), NOW)).toBe('ontem')
    expect(relativeDayText(sp('2026-11-23 09:00'), NOW)).toBe('na segunda')
    expect(relativeDayText(sp('2026-11-21 09:00'), NOW)).toBe('no sábado')
    expect(relativeDayText(sp('2026-11-19 09:00'), NOW)).toBe('na quinta')
    expect(relativeDayText(sp('2026-11-18 09:00'), NOW)).toBe('em 18 de novembro')
    expect(relativeDayText(sp('2025-10-03 09:00'), NOW)).toBe('em 3 de outubro de 2025')
    // 02:00 UTC de 25/11 são 23:00 de 24/11 em São Paulo: o dia é o de lá.
    expect(relativeDayText('2026-11-25T02:00:00.000Z', NOW)).toBe('ontem')
    expect(childSituationText(sp('2026-11-25 08:00'), NOW)).toBe('Ativa, entrou hoje')
    expect(childSituationText(sp('2026-11-24 08:00'), NOW)).toBe('Ativa, entrou ontem')
    expect(childSituationText(sp('2026-11-23 08:00'), NOW)).toBe('Ativa, entrou na segunda')
    expect(childSituationText(sp('2026-11-18 08:00'), NOW)).toBe('Ativa')
    expect(childSituationText('torta', NOW)).toBe('Ativa')
  })

  test('a situação de cada profissional', () => {
    const row = (
      over: Partial<InstitutionProfessionalRowView>,
    ): InstitutionProfessionalRowView => ({
      invitationId: uuid(70),
      status: 'pending',
      name: null,
      email: 'camila@exemplo.com.br',
      invitedAt: sp('2026-10-03 10:00'),
      expiresAt: sp('2026-12-17 10:00'),
      acceptedAt: null,
      children: 0,
      plansActive: 0,
      ...over,
    })
    expect(professionalRowStatusText(row({}), NOW)).toBe(
      'Convite enviado em 3 de outubro, vale até 17 de dezembro',
    )
    expect(professionalRowStatusText(row({ expiresAt: sp('2026-10-17 10:00') }), NOW)).toBe(
      'Convite vencido em 17 de outubro',
    )
    expect(
      professionalRowStatusText(row({ status: 'expired', expiresAt: sp('2026-10-17 10:00') }), NOW),
    ).toBe('Convite vencido em 17 de outubro')
    expect(
      professionalRowStatusText(
        row({ status: 'active', name: 'Camila L.', acceptedAt: sp('2026-10-03 11:00') }),
        NOW,
      ),
    ).toBe('Na equipe desde 3 de outubro')
  })

  test('os avisos de "Precisa de você"', () => {
    const ctx = { institutionName: 'Clínica Girassol', kind: 'clinica' as const }
    expect(attentionText({ kind: 'mural-desligado', count: 1 }, ctx)).toEqual({
      text: 'O mural da Clínica Girassol está desligado. Se você ligar, cada família decide se a criança participa.',
      action: 'Ver como funciona',
      path: '/vagas#mural',
    })
    expect(attentionText({ kind: 'sem-profissional', count: 1 }, ctx).text).toBe(
      '1 criança ainda não tem quem atenda.',
    )
    expect(attentionText({ kind: 'sem-profissional', count: 3 }, ctx)).toEqual({
      text: '3 crianças ainda não têm quem atenda.',
      action: 'Escolher quem atende',
      path: '/criancas',
    })
    expect(attentionText({ kind: 'profissional-saiu', count: 2 }, ctx).text).toBe(
      '2 crianças eram atendidas por alguém que saiu da equipe.',
    )
    expect(attentionText({ kind: 'convite-vencido', count: 1 }, ctx)).toEqual({
      text: '1 convite de profissional venceu sem resposta.',
      action: 'Reenviar o convite',
      path: '/profissionais',
    })
    expect(attentionText({ kind: 'cortesia-livre', count: 1 }, ctx)).toEqual({
      text: 'A Clínica Girassol tem um plano de cortesia para indicar.',
      action: 'Indicar o bolsista',
      path: '/vagas#cortesia',
    })
  })

  test('a faixa da visita, a hora e a inscrição encerrada pela instituição', () => {
    expect(areaClockText(sp('2026-11-25 14:05'))).toBe('14h05')
    expect(areaClockText(new Date(sp('2026-11-25 09:00')))).toBe('9h00')
    expect(areaClockText('agora')).toBeNull()
    expect(
      areaVisitText('Clínica Girassol', {
        at: sp('2026-11-25 14:05'),
        until: sp('2026-11-25 16:05'),
      }),
    ).toBe(
      'Você está vendo o espaço da Clínica Girassol como equipe do Sistema Zero, só para olhar. A entrada foi registrada às 14h05 e vale até 16h05.',
    )
    expect(enrollmentEndedByInstitutionText('Clínica Girassol', sp('2026-10-03 10:00'))).toBe(
      'A Clínica Girassol encerrou o acompanhamento em 3 de outubro.',
    )
  })
})

describe('attendedPlanLine (o cartão da E4)', () => {
  const child = (plan: InstitutionAttendedChildView['plan']): InstitutionAttendedChildView => ({
    profileId: P1,
    name: 'Theo M.',
    age: 11,
    confirmedAt: sp('2026-08-20 10:00'),
    plan,
  })
  const active = {
    id: uuid(60),
    status: 'ativa' as const,
    objective: 'Terminar o que começa',
    weeklyLessons: 2,
    createdAt: sp('2026-10-03 10:00'),
    passedAt: sp('2026-10-03 10:00'),
    reviewOn: null,
    reviewDue: false,
    lessonsTotal: 6,
    lessonsDone: 2,
    lessonsThisWeek: 2,
  }

  test('com ritmo, sem ritmo, combinado hoje, rascunho, sem plano e sem andamento', () => {
    expect(attendedPlanLine(child(active), NOW)).toEqual({
      title: 'Plano: Terminar o que começa',
      detail: '2 de 2 aulas nesta semana',
    })
    expect(attendedPlanLine(child({ ...active, weeklyLessons: null }), NOW).detail).toBe(
      '2 de 6 aulas feitas',
    )
    expect(
      attendedPlanLine(
        child({ ...active, passedAt: sp('2026-11-25 09:00'), lessonsThisWeek: 0 }),
        NOW,
      ).detail,
    ).toBe('Combinado hoje')
    expect(attendedPlanLine(child({ ...active, status: 'rascunho', passedAt: null }), NOW)).toEqual(
      { title: 'Plano: Terminar o que começa', detail: 'Plano em rascunho' },
    )
    expect(attendedPlanLine(child(null), NOW)).toEqual({
      title: 'Ainda sem plano combinado',
      detail: '',
    })
    expect(attendedPlanLine(child({ ...active, lessonsThisWeek: null }), NOW).detail).toBe(
      'Não foi possível ler o andamento agora.',
    )
  })
})

describe('planWeekFacts (regra adotada 100)', () => {
  test('concluiu na primeira verificação', () => {
    expect(
      facts([
        ev(L1, 'verificou', '2026-11-23 10:00', true),
        ev(L1, 'concluiu', '2026-11-23 10:01'),
      ]),
    ).toEqual([
      { dayLabel: 'Segunda', text: 'Concluiu a aula 1, A nave se move, na primeira verificação.' },
    ])
  })

  test('parou e voltou no mesmo dia; o segundo fato do dia é "mais tarde"', () => {
    expect(
      facts([
        ev(L1, 'verificou', '2026-11-23 10:00', true),
        ev(L1, 'concluiu', '2026-11-23 10:01'),
        ev(L2, 'verificou', '2026-11-23 11:00'),
        ev(L2, 'verificou', '2026-11-23 11:05'),
        ev(L2, 'verificou', '2026-11-23 15:00'),
        ev(L2, 'verificou', '2026-11-23 15:10', true),
        ev(L2, 'concluiu', '2026-11-23 15:11'),
      ]),
    ).toEqual([
      { dayLabel: 'Segunda', text: 'Concluiu a aula 1, A nave se move, na primeira verificação.' },
      {
        dayLabel: 'Segunda, mais tarde',
        text: 'Começou a aula 2, A nave atira, e parou depois de 2 tentativas. Voltou no mesmo dia e concluiu na quarta tentativa.',
      },
    ])
  })

  test('voltou em outro dia e parou de novo; voltou e ainda está verificando', () => {
    expect(
      facts([
        ev(L3, 'verificou', '2026-11-23 16:00'),
        ev(L3, 'verificou', '2026-11-25 09:00'),
        ev(L3, 'verificou', '2026-11-25 09:10'),
      ]),
    ).toEqual([
      {
        dayLabel: 'Segunda',
        text: 'Começou a aula 3, Os asteroides, e parou depois de 1 tentativa. Voltou na quarta e parou depois de mais 2 tentativas.',
      },
    ])
    expect(
      facts([
        ev(L2, 'verificou', '2026-11-24 10:00'),
        ev(L2, 'verificou', '2026-11-25 13:50'),
        ev(L2, 'verificou', '2026-11-25 13:55'),
        ev(L2, 'verificou', '2026-11-25 14:00'),
      ]),
    ).toEqual([
      {
        dayLabel: 'Terça',
        text: 'Começou a aula 2, A nave atira, e parou depois de 1 tentativa. Voltou na quarta e verificou mais 3 vezes.',
      },
    ])
    expect(
      facts([
        ev(L2, 'verificou', '2026-11-24 10:00'),
        ev(L2, 'verificou', '2026-11-24 11:00', true),
        ev(L2, 'concluiu', '2026-11-24 11:01'),
      ])[0]?.text,
    ).toBe(
      'Começou a aula 2, A nave atira, e parou depois de 1 tentativa. Voltou no mesmo dia e concluiu na segunda tentativa.',
    )
  })

  test('só verificou (ainda sem parar), sem verificação e acima da décima', () => {
    expect(
      facts([ev(L3, 'verificou', '2026-11-25 13:50'), ev(L3, 'verificou', '2026-11-25 14:00')]),
    ).toEqual([
      {
        dayLabel: 'Quarta',
        text: 'Começou a aula 3, Os asteroides, e verificou o projeto 2 vezes.',
      },
    ])
    expect(facts([ev(L3, 'concluiu', '2026-11-24 18:00')])).toEqual([
      { dayLabel: 'Terça', text: 'Concluiu a aula 3, Os asteroides.' },
    ])
    const twelve = Array.from({ length: 12 }, (_, i) =>
      ev(L1, 'verificou', `2026-11-23 10:${String(i).padStart(2, '0')}`, i === 11),
    )
    expect(facts([...twelve, ev(L1, 'concluiu', '2026-11-23 10:12')])[0]?.text).toBe(
      'Concluiu a aula 1, A nave se move, depois de 12 verificações.',
    )
  })

  test('aula já concluída antes da semana e o quiz', () => {
    expect(
      facts(
        [ev(L1, 'verificou', '2026-11-24 10:00'), ev(L1, 'verificou', '2026-11-24 10:05', true)],
        [L1.toUpperCase()],
      ),
    ).toEqual([
      {
        dayLabel: 'Terça',
        text: 'Voltou à aula 1, A nave se move, e verificou o projeto 2 vezes.',
      },
    ])
    expect(
      facts([ev(L3, 'quiz', '2026-11-24 10:00', false), ev(L3, 'quiz', '2026-11-24 10:03', true)]),
    ).toEqual([{ dayLabel: 'Terça', text: 'Passou no quiz da aula 3 na segunda tentativa.' }])
    expect(
      facts([ev(L3, 'quiz', '2026-11-24 10:00', false), ev(L3, 'quiz', '2026-11-25 10:00', false)]),
    ).toEqual([{ dayLabel: 'Terça', text: 'Tentou o quiz da aula 3 2 vezes.' }])
  })

  test('aula fora do retrato, antes da semana e depois de agora são ignoradas', () => {
    expect(
      facts([
        ev(L4, 'verificou', '2026-11-24 10:00', true),
        ev(L4, 'concluiu', '2026-11-24 10:01'),
        ev(L1, 'verificou', '2026-11-22 23:59', true),
        ev(L2, 'verificou', '2026-11-25 15:00', true),
      ]),
    ).toEqual([])
  })
})

describe('planFocusSkills (regra adotada 101)', () => {
  test('com foco: só elas, na ordem escolhida, mesmo com zero', () => {
    expect(
      planFocusSkills(
        ['testar', 'passos'],
        [
          { skill: 'passos', times: 6 },
          { skill: 'criar', times: 2 },
        ],
      ),
    ).toEqual([
      {
        skill: 'testar',
        label: 'Testar e corrigir',
        times: 0,
        text: 'Ainda nenhuma vez neste mês.',
      },
      { skill: 'passos', label: 'Pensar em passos', times: 6, text: '6 vezes' },
    ])
  })

  test('sem foco: as três maiores, empate pela ordem do Mapa, só as que apareceram', () => {
    expect(
      planFocusSkills(
        [],
        [
          { skill: 'criar', times: 2 },
          { skill: 'passos', times: 6 },
          { skill: 'dividir', times: 2 },
          { skill: 'testar', times: 1 },
        ],
      ).map((s) => [s.skill, s.text]),
    ).toEqual([
      ['passos', '6 vezes'],
      ['dividir', '2 vezes'],
      ['criar', '2 vezes'],
    ])
    expect(planFocusSkills([], [{ skill: 'persistir', times: 1 }])[0]?.text).toBe('1 vez')
    expect(planFocusSkills([], [])).toEqual([])
  })
})

describe('o resumo da semana (regra adotada 102)', () => {
  /** Domingo, 29 de novembro de 2026, 14:05 em São Paulo. */
  const SUNDAY = new Date('2026-11-29T17:05:00.000Z')
  const assignment: AssignmentView = {
    id: uuid(60),
    kind: 'plano',
    status: 'ativa',
    phase: 'em_andamento',
    lessonSet: { id: uuid(50), title: 'Nave Contra Asteroides, aulas 1 a 6' },
    course: { id: uuid(40), title: 'Nave Contra Asteroides' },
    lessons: LESSONS,
    startsAt: sp('2026-10-03 10:00'),
    dueAt: null,
    acceptLate: false,
    grading: false,
    objective: 'Terminar o que começa',
    weeklyLessons: 2,
    reviewOn: null,
    reviewDue: false,
    focusSkills: ['passos'],
    createdBy: { name: 'Camila L.', role: 'profissional' },
    createdAt: sp('2026-10-03 10:00'),
    passedAt: sp('2026-10-03 10:00'),
    endedAt: null,
    resultsRecordedAt: null,
    closedAt: null,
    recipientsCount: 1,
  }
  const evidence: LessonEvidenceResponse = {
    until: SUNDAY.toISOString(),
    lessons: LESSONS.map((l) => ({
      lessonId: l.id,
      title: l.title,
      available: true,
      objectives: [],
      quizzes: 0,
    })),
    profiles: [
      {
        profileId: P1,
        lessons: LESSONS.map((l, i) => ({
          lessonId: l.id,
          opened: i < 2,
          completedAt: i === 0 ? sp('2026-11-23 10:01') : i === 1 ? sp('2026-11-24 10:00') : null,
          verifications: 1,
          lastVerificationAt: null,
          objectives: [],
          quiz: { passed: 0, scoreSum: 0, attempts: 0, passedAt: null },
        })),
      },
    ],
  }
  const view = (over: Partial<InstitutionChildFileView> = {}): InstitutionChildFileView => ({
    institution: { id: INST_A, name: 'Clínica Girassol', kind: 'clinica' },
    child: {
      profileId: P1,
      enrollmentId: uuid(80),
      name: 'Theo Martins',
      age: 11,
      level: 'coder',
      authorizedAt: sp('2026-08-20 10:00'),
      confirmedAt: sp('2026-08-20 10:00'),
    },
    plan: {
      assignment,
      facts: assignmentRecipientFacts({
        lessons: LESSONS,
        evidence,
        profileId: P1,
        startsAt: new Date(sp('2026-10-03 10:00')),
        dueAt: null,
        until: SUNDAY,
        weekStart: new Date(sp('2026-11-23 00:00')),
      }),
      lessons: [],
    },
    week: {
      since: sp('2026-11-23 00:00'),
      events: [
        ev(L1, 'verificou', '2026-11-23 10:00', true),
        ev(L1, 'concluiu', '2026-11-23 10:01'),
      ],
      truncated: false,
    },
    skills: { month: '2026-11', counts: [{ skill: 'passos', times: 6 }] },
    progressUnavailable: false,
    ...over,
  })

  test('o arquivo inteiro, como o modelo da 12.2', () => {
    expect(planWeekSummaryText({ view: view(), levelLabel: 'Construtor(a)', now: SUNDAY })).toBe(
      [
        'Resumo da semana · Theo M.',
        'Clínica Girassol · semana de 23 a 29 de novembro de 2026',
        'Posto na Jornada do Criador: Construtor(a)',
        '',
        'Plano combinado',
        'Objetivo, nas palavras da família: Terminar o que começa',
        'Aulas: Nave Contra Asteroides, aulas 1 a 6',
        'Ritmo: 2 aulas por semana',
        'Nesta semana: 2 de 2 aulas feitas nesta semana.',
        '',
        'Fatos desta semana',
        'Segunda: Concluiu a aula 1, A nave se move, na primeira verificação.',
        '',
        'Habilidades em foco neste mês',
        'Pensar em passos: 6 vezes',
        '',
        'São registros do que Theo fez na plataforma. A plataforma não guarda anotação clínica.',
        'Gerado em 29 de novembro de 2026, às 14h05, pelo Sistema Zero.',
        '',
      ].join('\n'),
    )
  })

  test('sem posto, sem as evidências e as semanas que cruzam o mês e o ano', () => {
    const text = planWeekSummaryText({
      view: view({ week: null, skills: null, progressUnavailable: true }),
      levelLabel: null,
      now: SUNDAY,
    })
    expect(text.includes('Posto na Jornada')).toBe(false)
    expect(text.includes('Não foi possível ler os fatos da semana agora.')).toBe(true)
    expect(text.includes('Habilidades em foco')).toBe(false)
    expect(
      planWeekSummaryText({
        view: view(),
        levelLabel: null,
        now: new Date('2026-12-02T15:00:00.000Z'),
      }).split('\n')[1],
    ).toBe('Clínica Girassol · semana de 30 de novembro a 6 de dezembro de 2026')
    expect(
      planWeekSummaryText({
        view: view(),
        levelLabel: null,
        now: new Date('2026-12-30T15:00:00.000Z'),
      }).split('\n')[1],
    ).toBe('Clínica Girassol · semana de 28 de dezembro de 2026 a 3 de janeiro de 2027')
  })

  test('o nome do arquivo: o primeiro nome sem acento, minúsculo, e o dia de São Paulo', () => {
    expect(planWeekSummaryFilename('Théo Martins', SUNDAY)).toBe(
      'resumo-da-semana-theo-2026-11-29.txt',
    )
    expect(planWeekSummaryFilename("D'Ávila", new Date('2026-11-30T02:00:00.000Z'))).toBe(
      'resumo-da-semana-davila-2026-11-29.txt',
    )
    expect(planWeekSummaryFilename('  ', SUNDAY)).toBe('resumo-da-semana-crianca-2026-11-29.txt')
  })
})

describe('childPlanLessonStates (o cartão da criança, regra adotada 106)', () => {
  const lessons: AssignmentLessonRef[] = [
    { id: L1, number: 1, title: 'Um' },
    { id: L2, number: 2, title: 'Dois' },
    { id: L3, number: 3, title: 'Três' },
    { id: L4, number: 4, title: 'Quatro' },
    { id: L5, number: 5, title: 'Cinco' },
  ]
  const completed: Record<string, string | null> = {
    [L1]: sp('2026-11-20 10:00'),
    [L2]: sp('2026-11-24 10:00'),
    [L3]: null,
    [L4]: sp('2026-11-26 10:00'),
    [L5]: null,
  }
  const evidence: LessonEvidenceResponse = {
    until: NOW.toISOString(),
    lessons: lessons.map((l) => ({
      lessonId: l.id,
      title: l.title,
      available: l.id !== L5,
      objectives: [],
      quizzes: 0,
    })),
    profiles: [
      {
        profileId: P1,
        lessons: lessons.map((l) => ({
          lessonId: l.id,
          opened: true,
          completedAt: completed[l.id] ?? null,
          verifications: 0,
          lastVerificationAt: null,
          objectives: [],
          quiz: { passed: 0, scoreSum: 0, attempts: 0, passedAt: null },
        })),
      },
    ],
  }
  const weekStart = new Date(sp('2026-11-23 00:00'))
  const factsOf = assignmentRecipientFacts({
    lessons,
    evidence,
    profileId: P1,
    startsAt: weekStart,
    dueAt: null,
    until: NOW,
    weekStart,
  })

  test('feita na semana, feita antes, a da vez, depois e fora do ar', () => {
    const states = childPlanLessonStates({
      lessons: [...lessons, { ...lessons[0]! }],
      facts: factsOf,
      evidence,
      profileId: P1.toUpperCase(),
      weekStart,
    })
    // L4 tem conclusão depois do corte: ainda não conta.
    expect(states.map((l) => [l.number, l.state])).toEqual([
      [1, 'feita'],
      [2, 'feita_na_semana'],
      [3, 'sua_vez'],
      [4, 'depois'],
      [5, 'fora_do_ar'],
    ])
  })

  test('sem evidência, as aulas sem estado', () => {
    for (const input of [
      { facts: factsOf, evidence: null },
      { facts: null, evidence },
    ])
      expect(
        childPlanLessonStates({ lessons, profileId: P1, weekStart, ...input }).map((l) => l.state),
      ).toEqual([null, null, null, null, null])
  })
})

describe('as frases da criança e da família (12.3)', () => {
  const card = (over: Partial<ChildPlanCardView> = {}): ChildPlanCardView => ({
    planId: uuid(60),
    institution: { name: 'Clínica Girassol', kind: 'clinica' },
    professionalShortName: 'Camila L.',
    objective: 'Terminar o que começa',
    lessonSetTitle: 'A Chave do Farol, aulas 4 a 6',
    course: { id: uuid(40), title: 'A Chave do Farol' },
    weeklyLessons: 2,
    lessons: [
      { id: L4, number: 4, title: 'Quatro', state: 'feita_na_semana' },
      { id: L5, number: 5, title: 'Cinco', state: 'sua_vez' },
      { id: L3, number: 6, title: 'Seis', state: 'depois' },
      { id: L2, number: 2, title: 'Dois', state: 'fora_do_ar' },
    ],
    nextLessonId: L5,
    lessonsThisWeek: 1,
    progressUnavailable: false,
    ...over,
  })

  test('childPlanCardTexts com profissional, na clínica', () => {
    expect(childPlanCardTexts(card())).toEqual({
      greeting: 'Você tem um plano combinado com Camila L.',
      origin: 'Clínica Girassol · plano combinado com Camila L.',
      rhythm:
        'A Chave do Farol, aulas 4 a 6. O combinado são 2 aulas por semana. Você fez 1 das 2 desta semana.',
      lessons: [
        { id: L4, label: 'Aula 4 · Feita nesta semana!' },
        { id: L5, label: 'Aula 5 · É a sua vez.' },
        { id: L3, label: 'Aula 6 · Vem depois.' },
        { id: L2, label: 'Aula 2 · Saiu do ar' },
      ],
      action: { lessonId: L5, label: 'Continuar a aula 5' },
      done: null,
    })
  })

  test('tudo feito, e o projeto sem profissional e sem andamento', () => {
    const done = childPlanCardTexts(
      card({
        lessonsThisWeek: 2,
        nextLessonId: null,
        lessons: [
          { id: L4, number: 4, title: 'Quatro', state: 'feita' },
          { id: L5, number: 5, title: 'Cinco', state: 'feita_na_semana' },
        ],
      }),
    )
    expect(done.rhythm.endsWith('Você já fez as 2 desta semana!')).toBe(true)
    expect(done.done).toBe('Você fez todas as aulas do plano!')
    expect(done.action).toBeNull()

    const project = childPlanCardTexts(
      card({
        institution: { name: 'Projeto Sol', kind: 'parceira' },
        professionalShortName: null,
        weeklyLessons: null,
        lessonsThisWeek: null,
        nextLessonId: null,
        progressUnavailable: true,
        lessons: [
          { id: L4, number: 4, title: 'Quatro', state: null },
          { id: L5, number: 5, title: 'Cinco', state: null },
        ],
      }),
    )
    expect(project).toEqual({
      greeting: 'Você tem um plano combinado.',
      origin: 'Projeto Sol · plano combinado',
      rhythm: 'A Chave do Farol, aulas 4 a 6.',
      lessons: [
        { id: L4, label: 'Aula 4' },
        { id: L5, label: 'Aula 5' },
      ],
      action: null,
      done: null,
    })
    expect(
      childPlanCardTexts(card({ weeklyLessons: 1, lessonsThisWeek: 1 })).rhythm.endsWith(
        'O combinado é 1 aula por semana. Você já fez a aula desta semana!',
      ),
    ).toBe(true)
  })

  const followUp = (over: Partial<EnrollmentFollowUpView> = {}): EnrollmentFollowUpView => ({
    enrollmentId: uuid(80),
    institution: { name: 'Clínica Girassol', kind: 'clinica' },
    child: { profileId: P1, name: 'Theo Martins' },
    professional: { shortName: 'Camila L.' },
    coordination: [{ shortName: 'Sílvia Ramos' }],
    authorizedAt: sp('2026-08-20 10:00'),
    plan: {
      id: uuid(60),
      objective: 'Terminar o que começa',
      lessonSetTitle: 'A Chave do Farol, aulas 1 a 3',
      weeklyLessons: 2,
      passedAt: sp('2026-10-03 10:00'),
      reviewOn: null,
      lessonsTotal: 3,
      lessonsDone: 2,
      lessonsThisWeek: 2,
      progressUnavailable: false,
    },
    ...over,
  })

  test('followUpTexts com profissional, na clínica', () => {
    expect(followUpTexts(followUp())).toEqual({
      title: 'O que a Clínica Girassol vê',
      subtitle: 'Theo, com Camila L. Você autorizou em 20 de agosto.',
      sees: [
        'O posto de Theo na Jornada do Criador.',
        'O plano que vocês combinaram.',
        'As aulas desse plano e o que Theo fez nelas.',
        'As habilidades praticadas nessas aulas.',
      ],
      doesNotSee: [
        'O que Theo faz fora do plano.',
        'A escola de Theo e as tarefas da escola.',
        'O tempo de uso e os aparelhos de casa.',
        'Os seus pagamentos.',
        'Nenhuma conversa com Theo. Quem atende não troca mensagens com a criança.',
      ],
      people: [
        {
          name: 'Camila L.',
          role: 'Profissional',
          text: 'Vê o plano combinado e os fatos da semana de Theo.',
        },
        {
          name: 'Sílvia R.',
          role: 'Coordenação',
          text: 'Vê só que Theo tem acompanhamento ali e com quem.',
        },
      ],
      endText: 'Camila L. deixa de ver Theo em até 15 minutos. O plano da família não muda.',
      seesTitle: 'A clínica vê',
      doesNotSeeTitle: 'A clínica não vê',
    })
  })

  test('followUpTexts no projeto, sem profissional', () => {
    const texts = followUpTexts(
      followUp({ institution: { name: 'Projeto Sol', kind: 'parceira' }, professional: null }),
    )
    expect(texts.title).toBe('O que o Projeto Sol vê')
    expect(texts.subtitle).toBe(
      'Theo, com a equipe do Projeto Sol. Você autorizou em 20 de agosto.',
    )
    expect(texts.people.map((p) => p.role)).toEqual(['Coordenação'])
    expect(texts.endText).toBe(
      'A equipe do Projeto Sol deixa de ver Theo em até 15 minutos. O plano da família não muda.',
    )
    expect(texts.seesTitle).toBe('O projeto vê')
  })

  test('o cartão "Quem acompanha" e o bloco do plano (acréscimos)', () => {
    expect(
      followUpCardTexts({
        institutionName: 'Clínica Girassol',
        institutionKind: 'clinica',
        childName: 'Theo Martins',
        professionalName: 'Camila Lima',
        authorizedAt: sp('2026-08-20 10:00'),
      }),
    ).toEqual({
      title: 'Clínica Girassol',
      subtitle: 'Theo, com Camila L.',
      text: 'Você autorizou em agosto, pelo código da Clínica Girassol. Camila L. vê o posto de Theo, o plano que vocês combinaram e as aulas desse plano.',
      seeLink: 'O que Camila L. vê',
    })
    expect(
      followUpCardTexts({
        institutionName: 'Projeto Sol',
        institutionKind: 'parceira',
        childName: 'Theo',
        professionalName: null,
        authorizedAt: sp('2026-08-20 10:00'),
      }),
    ).toEqual({
      title: 'Projeto Sol',
      subtitle: 'Theo, com a equipe do projeto',
      text: 'Você autorizou em agosto, pelo código do Projeto Sol. A equipe vê o posto de Theo, o plano que vocês combinaram e as aulas desse plano.',
      seeLink: 'O que o projeto vê',
    })
    expect(familyPlanTexts(followUp())).toEqual({
      institution: 'Clínica Girassol',
      heading: 'Plano combinado com Camila L.',
      objective: 'Terminar o que começa',
      progress: '2 de 2 aulas feitas nesta semana.',
      lessons: 'Aulas: A Chave do Farol, aulas 1 a 3.',
      seeLink: 'O que a clínica vê',
      empty: null,
    })
    const noPlan = familyPlanTexts(followUp({ plan: null, professional: null }))
    expect(noPlan.heading).toBe('Plano combinado')
    expect(noPlan.empty).toBe(
      'Ainda sem plano combinado. Quando o plano for combinado com a família, ele aparece aqui.',
    )
    expect(familyPlanTexts(followUp({ plan: null })).empty).toBe(
      'Ainda sem plano combinado. Quando Camila L. combinar o plano com a família, ele aparece aqui.',
    )
    const plan = followUp().plan!
    expect(
      familyPlanTexts(followUp({ plan: { ...plan, progressUnavailable: true } })).progress,
    ).toBe('Não foi possível ler o andamento agora.')
  })
})

describe('cópia (seção 12)', () => {
  test('nenhuma frase com travessão, IA, "em breve", pronome ou artigo antes de um nome', () => {
    const dynamic: string[] = []
    const ctxs = [
      { institutionName: 'Clínica Girassol', kind: 'clinica' as const },
      { institutionName: 'Projeto Sol', kind: 'parceira' as const },
    ]
    for (const ctx of ctxs)
      for (const kind of AREA_ATTENTION_KINDS)
        for (const count of [1, 3]) {
          const item = attentionText({ kind, count }, ctx)
          dynamic.push(item.text, item.action)
        }
    dynamic.push(
      ...facts([
        ev(L1, 'verificou', '2026-11-23 10:00', true),
        ev(L1, 'concluiu', '2026-11-23 10:01'),
        ev(L2, 'verificou', '2026-11-23 11:00'),
        ev(L2, 'verificou', '2026-11-23 15:00'),
        ev(L3, 'verificou', '2026-11-24 10:00'),
        ev(L3, 'quiz', '2026-11-24 10:30', false),
      ]).map((f) => f.text),
      areaGreeting('Sílvia', NOW),
      childRowLabel({ name: 'Davi Pereira', age: 13 }),
      childSituationText(sp('2026-11-23 08:00'), NOW),
      areaVisitText('Clínica Girassol', { at: NOW.toISOString(), until: NOW.toISOString() }),
      enrollmentEndedByInstitutionText('Projeto Sol', NOW.toISOString()),
    )
    const people = [{ shortName: 'Camila L.' }, null]
    for (const kind of ['clinica', 'parceira'] as const)
      for (const professional of people) {
        const view: EnrollmentFollowUpView = {
          enrollmentId: uuid(80),
          institution: { name: kind === 'clinica' ? 'Clínica Girassol' : 'Projeto Sol', kind },
          child: { profileId: P1, name: 'Theo Martins' },
          professional,
          coordination: [{ shortName: 'Sílvia R.' }],
          authorizedAt: sp('2026-08-20 10:00'),
          plan: null,
        }
        const t = followUpTexts(view)
        dynamic.push(
          t.title,
          t.subtitle,
          t.endText,
          t.seesTitle,
          t.doesNotSeeTitle,
          ...t.sees,
          ...t.doesNotSee,
          ...t.people.map((p) => p.text),
        )
        const c = followUpCardTexts({
          institutionName: view.institution.name,
          institutionKind: kind,
          childName: 'Theo',
          professionalName: professional?.shortName ?? null,
          authorizedAt: view.authorizedAt,
        })
        dynamic.push(c.subtitle, c.text, c.seeLink)
        const card = childPlanCardTexts({
          planId: uuid(60),
          institution: view.institution,
          professionalShortName: professional?.shortName ?? null,
          objective: 'Terminar o que começa',
          lessonSetTitle: 'A Chave do Farol, aulas 4 a 6',
          course: { id: uuid(40), title: 'A Chave do Farol' },
          weeklyLessons: 2,
          lessons: [{ id: L4, number: 4, title: 'Quatro', state: 'sua_vez' }],
          nextLessonId: L4,
          lessonsThisWeek: 0,
          progressUnavailable: false,
        })
        dynamic.push(card.greeting, card.origin, card.rhythm, ...card.lessons.map((l) => l.label))
      }

    // As únicas frases com "ele" ou "ela": o plano, e a família (nunca a criança ou o profissional).
    const allowedPronoun = new Set<string>([
      AREA_TEXTS.overviewFootnote,
      AREA_TEXTS.childrenFootnote,
      AREA_TEXTS.planNote,
    ])
    const familyPlanEmpty = [
      familyPlanTexts({
        enrollmentId: uuid(80),
        institution: { name: 'Clínica Girassol', kind: 'clinica' },
        child: { profileId: P1, name: 'Theo' },
        professional: null,
        coordination: [],
        authorizedAt: NOW.toISOString(),
        plan: null,
      }).empty ?? '',
    ]
    for (const text of familyPlanEmpty) allowedPronoun.add(text)

    const texts = [
      ...Object.values(AREA_TEXTS),
      ...Object.values(FOLLOW_UP_TEXTS),
      ...Object.values(CHILD_PLAN_TEXTS),
      ...dynamic,
      ...familyPlanEmpty,
    ]
    const names = ['theo', 'camila', 'davi', 'sílvia']
    for (const text of texts) {
      expect(/[—–]/.test(text)).toBe(false)
      expect(/\bIA\b/.test(text)).toBe(false)
      expect(/em breve|em preparação/i.test(text)).toBe(false)
      const padded = ` ${text.toLowerCase().replace(/[.,:;!?]/g, ' ')} `
      if (!allowedPronoun.has(text))
        for (const pronoun of [' ele ', ' ela ', ' dele ', ' dela '])
          expect(`${pronoun}: ${padded.includes(pronoun)}`).toBe(`${pronoun}: false`)
      for (const name of names)
        for (const article of [' o ', ' a ', ' do ', ' da ', ' pelo ', ' pela '])
          expect(padded.includes(`${article}${name}`)).toBe(false)
    }
  })
})
