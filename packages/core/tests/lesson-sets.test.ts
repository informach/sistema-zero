import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { LessonSection } from '../src/learning'
import {
  isLessonSetStatus,
  LESSON_EVIDENCE_MAX_LESSONS,
  LESSON_EVIDENCE_MAX_PROFILES,
  LESSON_SET_ADMIN_TEXTS,
  LESSON_SET_EDIT_NOTE,
  LESSON_SET_INPUT_ISSUES,
  LESSON_SET_ISSUES,
  LESSON_SET_MAX_LESSONS,
  LESSON_SET_STATE_ISSUES,
  LESSON_SET_STATUS_LABELS,
  LESSON_SET_STATUSES,
  type LessonEvidenceResponse,
  type LessonSetStatus,
  lessonSetIssuesFor,
  lessonSetIssueText,
  lessonSetLessonLabel,
  lessonSetSkills,
  lessonSetStatusTransitionIssue,
  lessonSetSuggestedTitle,
  lessonSetSummary,
  lessonSetUsable,
  parseLessonEvidenceRequest,
  parseLessonEvidenceResponse,
  parseLessonSetInput,
} from '../src/lesson-sets'
import { SKILL_IDS, type SkillId } from '../src/skills'

const COURSE = '0e1f2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b'
const uuid = (n: number) => `00000000-0000-4000-8000-${n.toString(16).padStart(12, '0')}`
const L1 = uuid(1)
const L2 = uuid(2)
const L3 = uuid(3)
const P1 = uuid(101)
const P2 = uuid(102)
const INST = uuid(900)

describe('vocabulário dos conjuntos', () => {
  test('estados, rótulos e tetos', () => {
    expect(LESSON_SET_STATUSES).toEqual(['rascunho', 'publicado', 'arquivado'])
    expect(LESSON_SET_STATUS_LABELS).toEqual({
      rascunho: 'Rascunho',
      publicado: 'Em uso',
      arquivado: 'Arquivado',
    })
    expect(isLessonSetStatus('publicado')).toBe(true)
    expect(isLessonSetStatus('em_uso')).toBe(false)
    expect(LESSON_SET_ISSUES).toEqual(['sem-aulas', 'aula-fora-do-ar', 'curso-fora-do-ar'])
    expect(LESSON_SET_MAX_LESSONS).toBe(12)
    expect(LESSON_EVIDENCE_MAX_LESSONS).toBe(LESSON_SET_MAX_LESSONS)
    expect(LESSON_EVIDENCE_MAX_PROFILES).toBe(60)
    expect(LESSON_SET_EDIT_NOTE).toBe(
      'Mudar o conjunto não muda as tarefas e os planos que já existem.',
    )
  })

  test('roda no navegador: só importa as habilidades e, como tipo, a aula (sem zod)', () => {
    const source = readFileSync(join(import.meta.dir, '../src/lesson-sets/index.ts'), 'utf8')
    const imports = [...source.matchAll(/^import (type )?\{[^}]*\} from '([^']+)'/gm)].map(
      (m) => `${m[1] ?? ''}${m[2]}`,
    )
    expect(imports.sort()).toEqual(['../skills', 'type ../learning'])
    expect(/from ['"]zod['"]|require\(/.test(source)).toBe(false)
  })
})

describe('parseLessonSetInput (a régua do conjunto)', () => {
  const base = {
    courseId: COURSE.toUpperCase(),
    title: '  Nave   Contra Asteroides, aulas 1 a 3 ',
    lessonIds: [L1, L2.toUpperCase(), L3],
  }

  test('criar: normaliza o nome, os uuids e os opcionais ausentes', () => {
    const result = parseLessonSetInput({ ...base, status: 'publicado', extra: 1 }, 'create')
    expect(result).toEqual({
      ok: true,
      value: {
        courseId: COURSE,
        title: 'Nave Contra Asteroides, aulas 1 a 3',
        description: null,
        meetings: null,
        lessonIds: [L1, L2, L3],
      },
    })
  })

  test('o nome: de 3 a 120 caracteres, contados como o Postgres conta', () => {
    const issue = { ok: false, issue: LESSON_SET_INPUT_ISSUES.title } as const
    expect(parseLessonSetInput({ ...base, title: 'ab' }, 'create')).toEqual(issue)
    expect(parseLessonSetInput({ ...base, title: '   ' }, 'create')).toEqual(issue)
    expect(parseLessonSetInput({ ...base, title: 'a'.repeat(121) }, 'create')).toEqual(issue)
    expect(parseLessonSetInput({ ...base, title: 'Nave\u0007' }, 'create')).toEqual(issue)
    expect(parseLessonSetInput({ ...base, title: 12 }, 'create')).toEqual(issue)
    expect(parseLessonSetInput({ ...base, title: 'a'.repeat(120) }, 'create').ok).toBe(true)
    // 120 emojis são 240 unidades UTF-16 e 120 caracteres.
    expect(parseLessonSetInput({ ...base, title: '🚀'.repeat(120) }, 'create').ok).toBe(true)
    expect(parseLessonSetInput({ ...base, title: '🚀'.repeat(121) }, 'create')).toEqual(issue)
    expect(LESSON_SET_INPUT_ISSUES.title).toBe(
      'Escreva o nome do conjunto, com 3 a 120 caracteres.',
    )
  })

  test('as aulas: de 1 a 12, sem repetir (também em maiúsculas), uuids', () => {
    const many = Array.from({ length: 13 }, (_, i) => uuid(i + 1))
    expect(parseLessonSetInput({ ...base, lessonIds: [] }, 'create')).toEqual({
      ok: false,
      issue: 'Um conjunto tem de 1 a 12 aulas.',
    })
    expect(parseLessonSetInput({ ...base, lessonIds: many }, 'create')).toEqual({
      ok: false,
      issue: 'Um conjunto tem de 1 a 12 aulas.',
    })
    expect(parseLessonSetInput({ ...base, lessonIds: many.slice(0, 12) }, 'create').ok).toBe(true)
    expect(parseLessonSetInput({ ...base, lessonIds: [L1, L1.toUpperCase()] }, 'create')).toEqual({
      ok: false,
      issue: LESSON_SET_INPUT_ISSUES.repeatedLessons,
    })
    expect(parseLessonSetInput({ ...base, lessonIds: [L1, 'aula-2'] }, 'create')).toEqual({
      ok: false,
      issue: 'As aulas precisam ser do curso escolhido.',
    })
    expect(parseLessonSetInput({ ...base, lessonIds: undefined }, 'create')).toEqual({
      ok: false,
      issue: 'Um conjunto tem de 1 a 12 aulas.',
    })
  })

  test('o curso, os encontros e a descrição', () => {
    expect(parseLessonSetInput({ ...base, courseId: 'curso' }, 'create')).toEqual({
      ok: false,
      issue: 'Escolha um curso gravado para crianças.',
    })
    for (const meetings of [0, 21, 1.5, '2', -1])
      expect(parseLessonSetInput({ ...base, meetings }, 'create')).toEqual({
        ok: false,
        issue: 'Os encontros vão de 1 a 20.',
      })
    for (const meetings of [1, 20]) {
      const result = parseLessonSetInput({ ...base, meetings }, 'create')
      expect(result.ok && result.value.meetings).toBe(meetings)
    }
    const empty = parseLessonSetInput({ ...base, description: '   ' }, 'create')
    expect(empty.ok && empty.value.description).toBeNull()
    const text = parseLessonSetInput(
      { ...base, description: ' Três  aulas\npara começar ' },
      'create',
    )
    expect(text.ok && text.value.description).toBe('Três aulas para começar')
    expect(parseLessonSetInput({ ...base, description: 'a'.repeat(301) }, 'create')).toEqual({
      ok: false,
      issue: LESSON_SET_INPUT_ISSUES.description,
    })
    expect(parseLessonSetInput(null, 'create')).toEqual({
      ok: false,
      issue: LESSON_SET_INPUT_ISSUES.invalid,
    })
    expect(parseLessonSetInput([base], 'create').ok).toBe(false)
  })

  test('mudar: só os campos presentes, com o mesmo crivo; o curso não muda por aqui', () => {
    expect(parseLessonSetInput({}, 'update')).toEqual({ ok: true, value: {} })
    expect(
      parseLessonSetInput({ title: ' Novo  nome ', courseId: COURSE, other: true }, 'update'),
    ).toEqual({ ok: true, value: { title: 'Novo nome' } })
    expect(
      parseLessonSetInput(
        { description: null, meetings: null, lessonIds: [L2], status: 'arquivado' },
        'update',
      ),
    ).toEqual({
      ok: true,
      value: { description: null, meetings: null, lessonIds: [L2], status: 'arquivado' },
    })
    expect(parseLessonSetInput({ status: 'em_uso' }, 'update')).toEqual({
      ok: false,
      issue: LESSON_SET_INPUT_ISSUES.invalid,
    })
    expect(parseLessonSetInput({ title: 'x' }, 'update').ok).toBe(false)
    expect(parseLessonSetInput({ lessonIds: [] }, 'update').ok).toBe(false)
  })
})

describe('lessonSetStatusTransitionIssue (regra adotada 74)', () => {
  test('a tabela inteira', () => {
    const table: [LessonSetStatus, LessonSetStatus, string | null][] = [
      ['rascunho', 'publicado', null],
      ['publicado', 'arquivado', null],
      ['arquivado', 'publicado', null],
      ['rascunho', 'arquivado', LESSON_SET_STATE_ISSUES.archiveOnlyInUse],
      ['publicado', 'rascunho', LESSON_SET_STATE_ISSUES.noBackToDraft],
      ['arquivado', 'rascunho', LESSON_SET_STATE_ISSUES.noBackToDraft],
      // O mesmo estado não muda nada: repetir o clique não é erro.
      ['rascunho', 'rascunho', null],
      ['publicado', 'publicado', null],
      ['arquivado', 'arquivado', null],
    ]
    for (const [from, to, issue] of table)
      expect(lessonSetStatusTransitionIssue(from, to)).toBe(issue)
    expect(LESSON_SET_STATE_ISSUES.deleteOnlyDraft).toBe('Só o rascunho pode ser apagado.')
    expect(LESSON_SET_STATE_ISSUES.publishNeedsLessons).toBe(
      'Para publicar, todas as aulas precisam estar no ar e o curso, publicado.',
    )
  })
})

describe('lessonSetSuggestedTitle', () => {
  const course = 'Nave Contra Asteroides'

  test('seguidas, uma só e salteadas', () => {
    expect(lessonSetSuggestedTitle(course, [1, 2, 3])).toBe('Nave Contra Asteroides, aulas 1 a 3')
    expect(lessonSetSuggestedTitle(course, [3, 1, 2])).toBe('Nave Contra Asteroides, aulas 1 a 3')
    expect(lessonSetSuggestedTitle(course, [2])).toBe('Nave Contra Asteroides, aula 2')
    expect(lessonSetSuggestedTitle(course, [2, 2])).toBe('Nave Contra Asteroides, aula 2')
    expect(lessonSetSuggestedTitle(course, [5, 1, 3])).toBe(
      'Nave Contra Asteroides, aulas 1, 3 e 5',
    )
    expect(lessonSetSuggestedTitle(course, [4, 5])).toBe('Nave Contra Asteroides, aulas 4 e 5')
    expect(lessonSetSuggestedTitle(course, [1, 2, 3, 5])).toBe(
      'Nave Contra Asteroides, aulas 1, 2, 3 e 5',
    )
    expect(lessonSetSuggestedTitle(` ${course} `, [])).toBe(course)
  })

  test('o nome sugerido sempre passa na régua', () => {
    const title = lessonSetSuggestedTitle('Curso '.repeat(30), [1, 2, 3])
    expect([...title].length <= 120).toBe(true)
    expect(parseLessonSetInput({ courseId: COURSE, title, lessonIds: [L1] }, 'create').ok).toBe(
      true,
    )
  })
})

describe('lessonSetSkills (as habilidades saem da marcação)', () => {
  const section = (
    skills: SkillId[] | undefined,
    checks: (SkillId[] | undefined)[] = [],
  ): LessonSection => ({
    id: 'parte',
    title: 'Parte',
    objective: '',
    intent: 'application',
    blockIds: [],
    workspaceBlockId: null,
    externalTool: 'estudio',
    pendingMedia: [],
    ...(skills ? { skills } : {}),
    completion: {
      version: 1,
      blockIds: [],
      projectChecks: checks.map((s, i) => ({
        id: `c${i}`,
        label: 'Objetivo',
        rule: { type: 'usesLoop' as const },
        ...(s ? { skills: s } : {}),
      })),
    },
  })

  test('conta partes e objetivos; as três mais marcadas', () => {
    const lessons = [
      { sections: [section(['passos'], [['passos', 'testar'], ['testar']])] },
      { sections: [section(['persistir'], [['testar']]), section(['passos'])] },
      { sections: null },
    ]
    // passos 3, testar 3, persistir 1.
    expect(lessonSetSkills(lessons)).toEqual(['passos', 'testar', 'persistir'])
    expect(lessonSetSkills(lessons, 2)).toEqual(['passos', 'testar'])
  })

  test('empate segue a ordem de SKILL_IDS; sem marcação, nada', () => {
    const tie = [{ sections: [section(['criar', 'planejar', 'dividir'])] }]
    expect(lessonSetSkills(tie)).toEqual(['planejar', 'dividir', 'criar'])
    expect(SKILL_IDS.indexOf('planejar') < SKILL_IDS.indexOf('criar')).toBe(true)
    expect(lessonSetSkills([{ sections: [section(undefined, [undefined])] }])).toEqual([])
    expect(lessonSetSkills([])).toEqual([])
  })

  test('id desconhecido é ignorado e a repetida na mesma marcação conta uma vez', () => {
    const odd = [
      {
        sections: [
          section(['testar', 'testar', 'voar'] as unknown as SkillId[]),
          section(['passos'], [['passos']]),
        ],
      },
    ]
    expect(lessonSetSkills(odd)).toEqual(['passos', 'testar'])
  })
})

describe('lessonSetSummary e os avisos (12.1)', () => {
  test('turma e família', () => {
    const set = { lessons: 3, meetings: 2, skills: ['passos', 'testar'] as SkillId[] }
    expect(lessonSetSummary(set, 'turma')).toBe(
      '3 aulas gravadas, para cerca de 2 encontros com a turma. Pratica pensar em passos e testar e corrigir.',
    )
    expect(
      lessonSetSummary({ lessons: 3, meetings: 2, skills: ['passos', 'persistir'] }, 'familia'),
    ).toBe('3 aulas gravadas. Pratica pensar em passos e persistir.')
    expect(lessonSetSummary({ lessons: 1, meetings: 1, skills: ['criar'] }, 'turma')).toBe(
      '1 aula gravada, para cerca de 1 encontro com a turma. Pratica criar e mostrar.',
    )
    expect(lessonSetSummary({ lessons: 3, meetings: null, skills: [] }, 'turma')).toBe(
      '3 aulas gravadas. As aulas ainda não têm habilidades marcadas.',
    )
    expect(
      lessonSetSummary(
        { lessons: 4, meetings: null, skills: ['planejar', 'passos', 'testar'] },
        'familia',
      ),
    ).toBe('4 aulas gravadas. Pratica planejar, pensar em passos e testar e corrigir.')
  })

  test('os avisos, o usável e a caixa de cada aula', () => {
    expect(LESSON_SET_ISSUES.map(lessonSetIssueText)).toEqual([
      'Escolha pelo menos uma aula.',
      'Uma aula deste conjunto saiu do ar. Ele não aparece para novas tarefas até a aula voltar ou sair do conjunto.',
      'O curso deste conjunto não está publicado.',
    ])
    expect(lessonSetIssuesFor({ course: { status: 'published' }, lessons: [] })).toEqual([
      'sem-aulas',
    ])
    expect(
      lessonSetIssuesFor({
        course: { status: 'archived' },
        lessons: [{ available: true }, { available: false }],
      }),
    ).toEqual(['aula-fora-do-ar', 'curso-fora-do-ar'])
    expect(lessonSetUsable({ status: 'publicado', issues: [] })).toBe(true)
    expect(lessonSetUsable({ status: 'publicado', issues: ['aula-fora-do-ar'] })).toBe(false)
    expect(lessonSetUsable({ status: 'rascunho', issues: [] })).toBe(false)
    expect(lessonSetLessonLabel({ number: 1, title: 'A nave se move', available: true })).toBe(
      'Aula 1 · A nave se move',
    )
    expect(lessonSetLessonLabel({ number: 2, title: 'A nave atira', available: false })).toBe(
      'Aula 2 · A nave atira · fora do ar',
    )
    expect(lessonSetLessonLabel({ number: null, title: 'Sem número' })).toBe('Sem número')
  })

  test('nenhum texto tem travessão nem a palavra Kids', () => {
    const texts: string[] = [
      LESSON_SET_EDIT_NOTE,
      ...Object.values(LESSON_SET_STATUS_LABELS),
      ...Object.values(LESSON_SET_INPUT_ISSUES),
      ...Object.values(LESSON_SET_STATE_ISSUES),
      ...LESSON_SET_ISSUES.map(lessonSetIssueText),
      LESSON_SET_ADMIN_TEXTS.title,
      LESSON_SET_ADMIN_TEXTS.subtitle,
      LESSON_SET_ADMIN_TEXTS.newSet,
      LESSON_SET_ADMIN_TEXTS.offline,
      ...Object.values(LESSON_SET_ADMIN_TEXTS.fields),
      ...Object.values(LESSON_SET_ADMIN_TEXTS.actions),
    ]
    for (const audience of ['turma', 'familia'] as const)
      for (const skills of [[], ['passos'], ['planejar', 'dividir', 'criar']] as SkillId[][])
        texts.push(lessonSetSummary({ lessons: 3, meetings: 2, skills }, audience))
    for (const text of texts) {
      expect(/[—–]/.test(text)).toBe(false)
      expect(/kids/i.test(text)).toBe(false)
      expect(/etapa/i.test(text)).toBe(false)
    }
  })
})

describe('parseLessonEvidenceRequest', () => {
  const now = new Date('2026-12-10T15:00:00.000Z')
  const body = { institutionId: INST, lessonIds: [L1, L2], profileIds: [P1, P2] }

  test('o pedido certo, com o until ausente = agora', () => {
    // Lote 19: sem os campos novos, eles saem `null` (o retorno passou a ser o pedido conferido).
    expect(
      parseLessonEvidenceRequest(
        { ...body, institutionId: INST.toUpperCase(), lessonIds: [L1.toUpperCase(), L2], extra: 1 },
        now,
      ),
    ).toEqual({ ...body, until: now.toISOString(), timelineSince: null, skillsSince: null })
  })

  test('o until: no futuro vira agora; no passado fica, normalizado; torto recusa', () => {
    expect(parseLessonEvidenceRequest({ ...body, until: '2027-01-01T00:00:00Z' }, now)?.until).toBe(
      now.toISOString(),
    )
    expect(
      parseLessonEvidenceRequest({ ...body, until: '2026-12-05T00:00:00-03:00' }, now)?.until,
    ).toBe('2026-12-05T03:00:00.000Z')
    expect(parseLessonEvidenceRequest({ ...body, until: null }, now)?.until).toBe(now.toISOString())
    for (const until of ['ontem', '2026-12-05', 1765000000000, '2026-12-05T00:00:00'])
      expect(parseLessonEvidenceRequest({ ...body, until }, now)).toBeNull()
  })

  test('repetido, fora do teto e uuid torto recusam', () => {
    const lessons = Array.from({ length: 13 }, (_, i) => uuid(i + 1))
    const profiles = Array.from({ length: 61 }, (_, i) => uuid(i + 200))
    const bad: unknown[] = [
      { ...body, lessonIds: [L1, L1.toUpperCase()] },
      { ...body, profileIds: [P1, P1] },
      { ...body, lessonIds: lessons },
      { ...body, profileIds: profiles },
      { ...body, lessonIds: [] },
      { ...body, profileIds: [] },
      { ...body, lessonIds: [L1, 'aula'] },
      { ...body, profileIds: ['perfil'] },
      { ...body, institutionId: 'escola' },
      { ...body, lessonIds: L1 },
      null,
      'pedido',
    ]
    for (const input of bad) expect(parseLessonEvidenceRequest(input, now)).toBeNull()
    expect(
      parseLessonEvidenceRequest({ ...body, lessonIds: lessons.slice(0, 12) }, now),
    ).not.toBeNull()
    expect(
      parseLessonEvidenceRequest({ ...body, profileIds: profiles.slice(0, 60) }, now),
    ).not.toBeNull()
  })

  describe('lote 19: timelineSince e skillsSince', () => {
    const one = { ...body, profileIds: [P1] }

    test('um perfil passa; os dois são independentes e saem normalizados', () => {
      expect(
        parseLessonEvidenceRequest(
          {
            ...one,
            timelineSince: '2026-12-07T00:00:00-03:00',
            skillsSince: '2026-12-01T03:00:00Z',
          },
          now,
        ),
      ).toEqual({
        ...one,
        until: now.toISOString(),
        timelineSince: '2026-12-07T03:00:00.000Z',
        skillsSince: '2026-12-01T03:00:00.000Z',
      })
      const onlySkills = parseLessonEvidenceRequest(
        { ...one, skillsSince: '2026-12-01T03:00:00Z', timelineSince: null },
        now,
      )
      expect([onlySkills?.timelineSince, onlySkills?.skillsSince]).toEqual([
        null,
        '2026-12-01T03:00:00.000Z',
      ])
      // Exatamente 40 dias antes do corte ainda vale; o corte mesmo também.
      const until = '2026-12-05T00:00:00.000Z'
      expect(
        parseLessonEvidenceRequest(
          { ...one, until, timelineSince: '2026-10-26T00:00:00.000Z', skillsSince: until },
          now,
        ),
      ).not.toBeNull()
    })

    test('dois perfis, depois do until, mais de 40 dias e instante sem fuso recusam', () => {
      const bad: unknown[] = [
        { ...body, timelineSince: '2026-12-07T03:00:00Z' },
        { ...body, skillsSince: '2026-12-01T03:00:00Z' },
        { ...one, until: '2026-12-05T00:00:00Z', timelineSince: '2026-12-05T00:00:01Z' },
        { ...one, timelineSince: '2026-12-10T15:00:01Z' },
        { ...one, skillsSince: '2026-10-31T14:59:59Z' },
        { ...one, until: '2026-12-05T00:00:00Z', skillsSince: '2026-10-25T23:59:59Z' },
        { ...one, timelineSince: '2026-12-07T00:00:00' },
        { ...one, skillsSince: '2026-12-01' },
        { ...one, timelineSince: 1765000000000 },
      ]
      for (const input of bad) expect(parseLessonEvidenceRequest(input, now)).toBeNull()
    })
  })
})

describe('parseLessonEvidenceResponse (a guarda do fio)', () => {
  const request = { lessonIds: [L1, L2], profileIds: [P1, P2] }
  const lesson = (id: string, extra: Record<string, unknown> = {}) => ({
    lessonId: id,
    title: `Aula ${id.slice(-1)}`,
    available: true,
    objectives: [
      { sectionId: 's1', checkId: 'c1', label: 'A nave anda', optional: false, rule: { x: 1 } },
    ],
    quizzes: 1,
    ...extra,
  })
  const progress = (id: string) => ({
    lessonId: id,
    opened: true,
    completedAt: '2026-12-01T12:00:00.000Z',
    verifications: 3,
    lastVerificationAt: '2026-12-01T11:00:00.000Z',
    objectives: [
      { sectionId: 's1', checkId: 'c1', passedAt: '2026-12-01T11:00:00.000Z', tries: 3, hint: 'x' },
    ],
    quiz: {
      passed: 1,
      scoreSum: 80,
      attempts: 2,
      passedAt: '2026-12-01T12:30:00.000Z',
      answers: {},
    },
    project: { files: [] },
  })
  const response = (): Record<string, unknown> => ({
    until: '2026-12-10T15:00:00.000Z',
    lessons: [lesson(L1), lesson(L2)],
    profiles: [
      { profileId: P1, lessons: [progress(L1), progress(L2)] },
      { profileId: P2, lessons: [progress(L1), progress(L2)] },
    ],
    secret: true,
  })

  test('aceita IDs imutáveis sem alterar o pedido nem depender de arrays mutáveis', () => {
    const immutableRequest = Object.freeze({
      lessonIds: Object.freeze([L1, L2]),
      profileIds: Object.freeze([P1, P2]),
    })
    const parsed = parseLessonEvidenceResponse(response(), immutableRequest)
    expect(parsed?.lessons.map((lesson) => lesson.lessonId)).toEqual([L1, L2])
    expect(parsed?.profiles.map((profile) => profile.profileId)).toEqual([P1, P2])
    expect(immutableRequest.lessonIds).toEqual([L1, L2])
    expect(immutableRequest.profileIds).toEqual([P1, P2])
  })

  test('remonta campo a campo: campo a mais é ignorado', () => {
    const parsed = parseLessonEvidenceResponse(response(), request)
    expect(parsed).not.toBeNull()
    const json = JSON.stringify(parsed)
    for (const key of ['secret', 'rule', 'hint', 'answers', 'project'])
      expect(json.includes(`"${key}"`)).toBe(false)
    expect(Object.keys(parsed ?? {}).sort()).toEqual(['lessons', 'profiles', 'until'])
    expect(Object.keys(parsed?.lessons[0] ?? {}).sort()).toEqual([
      'available',
      'lessonId',
      'objectives',
      'quizzes',
      'title',
    ])
    expect(Object.keys(parsed?.profiles[0]?.lessons[0] ?? {}).sort()).toEqual([
      'completedAt',
      'lastVerificationAt',
      'lessonId',
      'objectives',
      'opened',
      'quiz',
      'verifications',
    ])
    expect(parsed?.profiles[0]?.lessons[0]?.quiz).toEqual({
      passed: 1,
      scoreSum: 80,
      attempts: 2,
      passedAt: '2026-12-01T12:30:00.000Z',
    })
  })

  test('perfil não pedido, repetido ou faltando derruba a resposta', () => {
    const intruder = response()
    ;(intruder.profiles as unknown[]).push({ profileId: uuid(999), lessons: [] })
    expect(parseLessonEvidenceResponse(intruder, request)).toBeNull()
    const swapped = response()
    ;(swapped.profiles as { profileId: string }[])[1]!.profileId = uuid(999)
    expect(parseLessonEvidenceResponse(swapped, request)).toBeNull()
    const missing = response()
    ;(missing.profiles as unknown[]).pop()
    expect(parseLessonEvidenceResponse(missing, request)).toBeNull()
    const twice = response()
    ;(twice.profiles as { profileId: string }[])[1]!.profileId = P1
    expect(parseLessonEvidenceResponse(twice, request)).toBeNull()
  })

  test('aula fora de ordem volta na ordem pedida; aula não pedida derruba', () => {
    const shuffled = response()
    shuffled.lessons = [lesson(L2.toUpperCase()), lesson(L1)]
    shuffled.profiles = [
      { profileId: P2, lessons: [progress(L2), progress(L1)] },
      { profileId: P1.toUpperCase(), lessons: [progress(L1), progress(L2)] },
    ]
    const parsed = parseLessonEvidenceResponse(shuffled, request)
    expect(parsed?.lessons.map((l) => l.lessonId)).toEqual([L1, L2])
    expect(parsed?.profiles.map((p) => p.profileId)).toEqual([P1, P2])
    expect(parsed?.profiles[1]?.lessons.map((l) => l.lessonId)).toEqual([L1, L2])
    const extra = response()
    extra.lessons = [lesson(L1), lesson(L3)]
    expect(parseLessonEvidenceResponse(extra, request)).toBeNull()
  })

  test('tipo torto derruba', () => {
    const cases: ((r: Record<string, unknown>) => void)[] = [
      (r) => {
        r.until = 'agora'
      },
      (r) => {
        r.lessons = [lesson(L1, { quizzes: -1 }), lesson(L2)]
      },
      (r) => {
        r.lessons = [lesson(L1, { available: 'sim' }), lesson(L2)]
      },
      (r) => {
        r.lessons = [lesson(L1, { objectives: [{ sectionId: 's1' }] }), lesson(L2)]
      },
      (r) => {
        const p = progress(L1) as Record<string, unknown>
        p.completedAt = 'ontem'
        r.profiles = [
          { profileId: P1, lessons: [p, progress(L2)] },
          { profileId: P2, lessons: [progress(L1), progress(L2)] },
        ]
      },
      (r) => {
        const p = progress(L1) as Record<string, unknown>
        p.verifications = 1.5
        r.profiles = [
          { profileId: P1, lessons: [p, progress(L2)] },
          { profileId: P2, lessons: [progress(L1), progress(L2)] },
        ]
      },
      (r) => {
        r.profiles = [
          { profileId: P1, lessons: [progress(L1)] },
          { profileId: P2, lessons: [progress(L1), progress(L2)] },
        ]
      },
    ]
    for (const mutate of cases) {
      const r = response()
      mutate(r)
      expect(parseLessonEvidenceResponse(r, request)).toBeNull()
    }
    expect(parseLessonEvidenceResponse(null, request)).toBeNull()
    expect(parseLessonEvidenceResponse([], request)).toBeNull()
  })

  test('a aula indisponível volta zerada e continua na forma', () => {
    const r = response()
    r.lessons = [
      lesson(L1, { available: false, title: null, objectives: [], quizzes: 0 }),
      lesson(L2),
    ]
    const parsed: LessonEvidenceResponse | null = parseLessonEvidenceResponse(r, request)
    expect(parsed?.lessons[0]).toEqual({
      lessonId: L1,
      title: null,
      available: false,
      objectives: [],
      quizzes: 0,
    })
  })

  describe('lote 19: a linha do tempo e as habilidades', () => {
    const single = { lessonIds: [L1, L2], profileIds: [P1] }
    const event = (at: string, lessonId: string, kind: string, passed: unknown = true) => ({
      at,
      lessonId,
      kind,
      passed,
    })
    const withNew = (extra: Record<string, unknown>): Record<string, unknown> => ({
      until: '2026-12-10T15:00:00.000Z',
      lessons: [lesson(L1), lesson(L2)],
      profiles: [{ profileId: P1, lessons: [progress(L1), progress(L2)], ...extra }],
    })

    test('em ordem de tempo, campo a mais apagado, ids minúsculos', () => {
      const parsed = parseLessonEvidenceResponse(
        withNew({
          timeline: [
            { ...event('2026-12-08T13:05:00.000Z', L2.toUpperCase(), 'quiz', false), score: 30 },
            { ...event('2026-12-07T13:00:00.000Z', L1, 'verificou', false), results: [1] },
            event('2026-12-07T13:01:00.000Z', L1, 'concluiu'),
          ],
          timelineTruncated: false,
          skills: [
            { skill: 'testar', times: 2 },
            { skill: 'passos', times: 6, lessons: [L1] },
            { skill: 'voar', times: 9 },
            { skill: 'criar', times: 0 },
          ],
        }),
        single,
        { timeline: true, skills: true },
      )
      const profile = parsed?.profiles[0]
      expect(Object.keys(profile ?? {}).sort()).toEqual([
        'lessons',
        'profileId',
        'skills',
        'timeline',
        'timelineTruncated',
      ])
      expect(profile?.timeline).toEqual([
        { at: '2026-12-07T13:00:00.000Z', lessonId: L1, kind: 'verificou', passed: false },
        { at: '2026-12-07T13:01:00.000Z', lessonId: L1, kind: 'concluiu', passed: true },
        { at: '2026-12-08T13:05:00.000Z', lessonId: L2, kind: 'quiz', passed: false },
      ])
      expect(profile?.timelineTruncated).toBe(false)
      expect(profile?.skills).toEqual([
        { skill: 'passos', times: 6 },
        { skill: 'testar', times: 2 },
      ])
    })

    test('o teto: acima de 200, os 200 mais novos e truncated', () => {
      const many = Array.from({ length: 205 }, (_, i) =>
        event(new Date(Date.UTC(2026, 11, 7, 12, i)).toISOString(), L1, 'verificou', i % 2 === 0),
      )
      const parsed = parseLessonEvidenceResponse(
        withNew({ timeline: [...many].reverse() }),
        single,
        { timeline: true },
      )
      const timeline = parsed?.profiles[0]?.timeline ?? []
      expect(timeline.length).toBe(200)
      expect(timeline[0]?.at).toBe(many[5]?.at)
      expect(timeline.at(-1)?.at).toBe(many[204]?.at)
      expect(parsed?.profiles[0]?.timelineTruncated).toBe(true)
    })

    test('sem pedir, os campos novos nunca passam; pedidos e ausentes, o perfil sai sem eles', () => {
      const full = withNew({
        timeline: [event('2026-12-07T13:00:00.000Z', L1, 'verificou')],
        timelineTruncated: false,
        skills: [{ skill: 'passos', times: 1 }],
      })
      const old = parseLessonEvidenceResponse(full, single)
      expect(Object.keys(old?.profiles[0] ?? {}).sort()).toEqual(['lessons', 'profileId'])
      expect(JSON.stringify(old)).toBe(
        JSON.stringify(parseLessonEvidenceResponse(withNew({}), single)),
      )
      const missing = parseLessonEvidenceResponse(withNew({}), single, {
        timeline: true,
        skills: true,
      })
      expect(Object.keys(missing?.profiles[0] ?? {}).sort()).toEqual(['lessons', 'profileId'])
      const onlySkills = parseLessonEvidenceResponse(full, single, { skills: true })
      expect(Object.keys(onlySkills?.profiles[0] ?? {}).sort()).toEqual([
        'lessons',
        'profileId',
        'skills',
      ])
    })

    test('linha do tempo ou habilidades tortas derrubam a resposta', () => {
      const bad: Record<string, unknown>[] = [
        { timeline: 'nada' },
        { timeline: [event('ontem', L1, 'verificou')] },
        { timeline: [event('2026-12-07T13:00:00.000Z', L3, 'verificou')] },
        { timeline: [event('2026-12-07T13:00:00.000Z', L1, 'abriu')] },
        { timeline: [event('2026-12-07T13:00:00.000Z', L1, 'quiz', 'sim')] },
        { timeline: [], timelineTruncated: 'não' },
        { skills: [{ skill: 'passos', times: 1.5 }] },
        {
          skills: [
            { skill: 'passos', times: 1 },
            { skill: 'passos', times: 2 },
          ],
        },
        { skills: 'passos' },
      ]
      for (const extra of bad)
        expect(
          parseLessonEvidenceResponse(withNew(extra), single, { timeline: true, skills: true }),
        ).toBeNull()
    })
  })
})
