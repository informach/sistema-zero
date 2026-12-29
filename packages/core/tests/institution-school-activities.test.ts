import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  isSchoolMessageKind,
  normalizeSchoolText,
  parseSchoolAttemptsRequest,
  parseSchoolAttemptsResponse,
  parseSchoolContentRef,
  parseSchoolContentResolution,
  parseSchoolStudentLessonAssignment,
  parseSchoolStudentRecipient,
  SCHOOL_ACTIVITY_PROGRESS,
  SCHOOL_ACTIVITY_PROGRESS_LABELS,
  SCHOOL_ACTIVITY_PROGRESS_UNKNOWN,
  SCHOOL_HELP_CALL_PART_MAX,
  SCHOOL_HELP_CALL_TEXT,
  SCHOOL_MESSAGE_KINDS,
  SCHOOL_MODULE_LIBRARY_SLUGS,
  schoolActivityProgressLabel,
  schoolAttemptProgress,
  schoolClassZappyRule,
  schoolHelpCallText,
  schoolLessonProgress,
  schoolModuleForLibrary,
  schoolSessionOpen,
  schoolZappyOn,
  schoolZappyWindowAllowed,
} from '../src/institutions'

const id = (n: number) =>
  `${String(n).padStart(8, '0')}-0000-4000-8000-${String(n).padStart(12, '0')}`

/** Sistema Zero Escola, lote E4 (04/12/2026): a atividade da escola, os recados e a aula em sala. */
describe('a atividade da escola no core (E4)', () => {
  test('o texto da instrução e do recado: NFC, quebras de linha, sem controle, até o teto', () => {
    expect(normalizeSchoolText('  Oi\r\nprofessora\u0007!\t\n\n\n\nTchau  ', 50)).toBe(
      'Oi\nprofessora!\n\nTchau',
    )
    expect(normalizeSchoolText('Cafe\u0301', 10)).toBe('Café')
    expect(normalizeSchoolText('   \n  ', 10)).toBeNull()
    expect(normalizeSchoolText(42, 10)).toBeNull()
    // Conta caracteres como o `char_length` do banco (o emoji é um só).
    expect(normalizeSchoolText('🚀'.repeat(10), 10)).toBe('🚀'.repeat(10))
    expect(normalizeSchoolText('🚀'.repeat(11), 10)).toBeNull()
  })

  test('a janela do Zappy só onde a regra é "quando o professor liga"; desliga no fim da aula', () => {
    const now = new Date('2027-03-09T15:00:00.000Z')
    const aberta = { closesAt: '2027-03-09T15:50:00.000Z', closedAt: null, zappyWindow: true }
    expect(schoolZappyWindowAllowed(schoolClassZappyRule('explorador', null))).toBe(false)
    expect(schoolZappyWindowAllowed(schoolClassZappyRule('construtor', null))).toBe(true)
    expect(schoolZappyWindowAllowed(schoolClassZappyRule('visionario', 'livre'))).toBe(false)
    expect(schoolSessionOpen(aberta, now)).toBe(true)
    expect(schoolSessionOpen(aberta, new Date('2027-03-09T15:50:00.000Z'))).toBe(false)
    expect(schoolSessionOpen({ ...aberta, closedAt: '2027-03-09T15:10:00.000Z' }, now)).toBe(false)
    expect(schoolSessionOpen(null, now)).toBe(false)
    expect(schoolZappyOn('em_aula', aberta, now)).toBe(true)
    expect(schoolZappyOn('em_aula', { ...aberta, zappyWindow: false }, now)).toBe(false)
    expect(schoolZappyOn('em_aula', aberta, new Date('2027-03-09T16:00:00.000Z'))).toBe(false)
    expect(schoolZappyOn('em_aula', null, now)).toBe(false)
    expect(schoolZappyOn('desligado', aberta, now)).toBe(false)
    expect(schoolZappyOn('livre', null, now)).toBe(true)
  })

  test('a situação de cada aluno: a aula pelas evidências; a biblioteca pela tentativa', () => {
    const base = {
      available: true,
      opened: false,
      completedAt: null,
      objectivesTotal: 2,
      objectivesPassed: 0,
      verifications: 0,
    }
    expect(schoolLessonProgress(base)).toBe('nao_comecou')
    expect(schoolLessonProgress({ ...base, opened: true })).toBe('em_andamento')
    expect(schoolLessonProgress({ ...base, completedAt: '2027-03-09T15:00:00.000Z' })).toBe(
      'em_andamento',
    )
    expect(
      schoolLessonProgress({
        ...base,
        completedAt: '2027-03-09T15:00:00.000Z',
        objectivesPassed: 2,
      }),
    ).toBe('concluiu')
    expect(schoolLessonProgress({ ...base, available: false, opened: true })).toBe('fora_do_ar')
    // E6 ("Feita antes"): a conclusão de antes de receber (só chega quando a família deixa).
    expect(
      schoolLessonProgress({
        ...base,
        completedAt: '2027-03-01T15:00:00.000Z',
        assignedAt: '2027-03-09T12:00:00.000Z',
      }),
    ).toBe('feita_antes')
    expect(
      schoolLessonProgress({
        ...base,
        completedAt: '2027-03-09T15:00:00.000Z',
        objectivesPassed: 2,
        assignedAt: '2027-03-09T12:00:00.000Z',
      }),
    ).toBe('concluiu')
    expect(SCHOOL_ACTIVITY_PROGRESS_LABELS.feita_antes).toBe('Feita antes')
    expect(schoolAttemptProgress(null)).toBe('nao_comecou')
    expect(schoolAttemptProgress({ state: 'in_progress', completionMode: null })).toBe(
      'em_andamento',
    )
    expect(schoolAttemptProgress({ state: 'ready_for_review', completionMode: null })).toBe(
      'para_olhar',
    )
    expect(schoolAttemptProgress({ state: 'completed', completionMode: 'independent' })).toBe(
      'concluiu_sem_apoio',
    )
    expect(schoolAttemptProgress({ state: 'completed', completionMode: 'with_support' })).toBe(
      'concluiu_com_apoio',
    )
    expect(schoolAttemptProgress({ state: 'abandoned', completionMode: null })).toBe('parou')
    // Toda situação tem a frase (o estado sempre com texto, não só cor).
    for (const progress of SCHOOL_ACTIVITY_PROGRESS)
      expect(SCHOOL_ACTIVITY_PROGRESS_LABELS[progress].length).toBeGreaterThan(3)
    // Revisão: a linha sem a leitura do Members tem a frase dela e não é uma situação das
    // contagens (nunca "Não começou").
    expect(schoolActivityProgressLabel(SCHOOL_ACTIVITY_PROGRESS_UNKNOWN)).toBe(
      'Sem informação agora',
    )
    expect(schoolActivityProgressLabel('nao_comecou')).toBe('Não começou')
    expect((SCHOOL_ACTIVITY_PROGRESS as readonly string[]).includes('sem_leitura')).toBe(false)
  })

  test('a biblioteca do contrato pelo slug do Members', () => {
    expect(SCHOOL_MODULE_LIBRARY_SLUGS.biblioteca_escolar).toBe('biblioteca-escolar')
    expect(schoolModuleForLibrary('biblioteca-escolar')).toBe('biblioteca_escolar')
    expect(schoolModuleForLibrary('outra')).toBeNull()
    expect(schoolModuleForLibrary(null)).toBeNull()
  })

  test('o fio com o Members: o pedido e a resposta do conteúdo e das tentativas', () => {
    expect(parseSchoolContentRef({ kind: 'jornada_aula', lessonId: id(1).toUpperCase() })).toEqual({
      kind: 'jornada_aula' as const,
      lessonId: id(1),
    })
    expect(parseSchoolContentRef({ kind: 'biblioteca_atividade', activityId: id(2) })).toEqual({
      kind: 'biblioteca_atividade',
      activityId: id(2),
    })
    expect(parseSchoolContentRef({ kind: 'jornada_aula', activityId: id(2) })).toBeNull()
    expect(parseSchoolContentRef({ kind: 'curso', lessonId: id(1) })).toBeNull()
    const content = {
      kind: 'jornada_aula' as const,
      id: id(1),
      revisionId: id(3),
      title: '  A luz   do farol ',
      parentId: id(4),
      parentTitle: 'A Chave do Farol',
      number: 3,
      librarySlug: 'ignorado',
      available: true,
    }
    expect(parseSchoolContentResolution({ content })).toEqual({
      ...content,
      title: 'A luz do farol',
      librarySlug: null,
    })
    expect(parseSchoolContentResolution({ content: { ...content, revisionId: 'x' } })).toBeNull()
    expect(parseSchoolContentResolution({ content: { ...content, number: 0 } })).toBeNull()
    expect(parseSchoolContentResolution(content)).toBeNull()
    expect(
      parseSchoolAttemptsRequest({
        institutionId: id(5),
        assignmentId: id(6),
        profileIds: [id(7)],
      }),
    ).toEqual({ institutionId: id(5), assignmentId: id(6), profileIds: [id(7)] })
    expect(
      parseSchoolAttemptsRequest({ institutionId: id(5), assignmentId: id(6), profileIds: [] }),
    ).toBeNull()
    expect(
      parseSchoolAttemptsRequest({
        institutionId: id(5),
        assignmentId: id(6),
        profileIds: [id(7), id(7).toUpperCase()],
      }),
    ).toBeNull()
    const attempt = {
      profileId: id(7),
      attemptId: id(8),
      revisionId: id(9),
      state: 'completed' as const,
      completionMode: 'with_support' as const,
      startedAt: '2027-03-09T13:00:00.000Z',
      updatedAt: '2027-03-09T14:00:00-03:00',
      completedAt: '2027-03-09T14:00:00.000Z',
    }
    expect(parseSchoolAttemptsResponse({ attempts: [attempt] })).toEqual([attempt])
    expect(parseSchoolAttemptsResponse({ attempts: [{ ...attempt, state: 'outro' }] })).toBeNull()
    expect(
      parseSchoolAttemptsResponse({ attempts: [{ ...attempt, startedAt: '09/03/2027' }] }),
    ).toBeNull()
    expect(parseSchoolAttemptsResponse({})).toBeNull()
  })

  test('roda no navegador: só tipos do index e da tarefa, e valores da escola', () => {
    const source = readFileSync(
      join(import.meta.dir, '../src/institutions/school-activities.ts'),
      'utf8',
    )
    // A importação pode quebrar em várias linhas (`import {\n  a,\n  b,\n} from './x'`).
    const imports = [...source.matchAll(/^import [^;]*? from '([^']+)'/gm)].map((m) => m[1])
    expect(imports).toEqual(['./assignments', './index', './school', './school-students'])
  })
})

/** Lote K (05/12/2026): o "Chamar a professora" e a tentativa da biblioteca no tablet. */
describe('o tablet da escola no core (K)', () => {
  test('o chamado é um recado marcado; o texto leva a parte em que o aluno está', () => {
    expect(SCHOOL_MESSAGE_KINDS).toEqual(['recado', 'ajuda'])
    expect(isSchoolMessageKind('ajuda')).toBe(true)
    expect(isSchoolMessageKind('aviso')).toBe(false)
    expect(schoolHelpCallText()).toBe(SCHOOL_HELP_CALL_TEXT)
    expect(schoolHelpCallText('   ')).toBe(SCHOOL_HELP_CALL_TEXT)
    expect(schoolHelpCallText('  Testar   com e sem a chave ')).toBe(
      `${SCHOOL_HELP_CALL_TEXT} Estou na parte: Testar com e sem a chave`,
    )
    const longa = schoolHelpCallText('a'.repeat(SCHOOL_HELP_CALL_PART_MAX + 40))
    expect(longa.endsWith('a'.repeat(SCHOOL_HELP_CALL_PART_MAX))).toBe(true)
    expect(longa.length).toBe(
      `${SCHOOL_HELP_CALL_TEXT} Estou na parte: `.length + SCHOOL_HELP_CALL_PART_MAX,
    )
  })

  test('o fio de quem recebeu a atividade da biblioteca: só uuids, em minúsculas', () => {
    const ok = {
      institutionId: id(1).toUpperCase(),
      activityId: id(2),
      enrollmentId: id(3),
      recipientId: id(4),
      libraryActivityId: id(5),
      revisionId: id(6),
    }
    expect(parseSchoolStudentRecipient(ok)).toEqual({ ...ok, institutionId: id(1) })
    expect(parseSchoolStudentRecipient({ ...ok, revisionId: 'r1' })).toBeNull()
    expect(parseSchoolStudentRecipient({ ...ok, recipientId: undefined })).toBeNull()
    expect(parseSchoolStudentRecipient(null)).toBeNull()
  })

  test('revisão do C2: a atividade da aula no tablet só vale na forma exata (o resto nunca libera)', () => {
    const upper = id(7).toUpperCase()
    expect(parseSchoolStudentLessonAssignment({ assigned: true, assignmentId: upper })).toEqual({
      assigned: true,
      assignmentId: id(7),
    })
    expect(parseSchoolStudentLessonAssignment({ assigned: false, assignmentId: null })).toEqual({
      assigned: false,
      assignmentId: null,
    })
    for (const raw of [
      { assigned: true, assignmentId: null },
      { assigned: true, assignmentId: 'x' },
      { assigned: 'true', assignmentId: id(7) },
      { assigned: false, assignmentId: id(7) },
      { assigned: true, assignmentId: id(7), className: '5º ano' },
      { assigned: true },
      [true, id(7)],
      null,
    ])
      expect(parseSchoolStudentLessonAssignment(raw)).toBeNull()
  })
})
