import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { defaultLessonSection, type LessonSection } from '@sistemazero/core/learning'
import {
  LESSON_EVIDENCE_TIMELINE_MAX,
  type ParsedLessonEvidenceRequest,
  parseLessonEvidenceResponse,
} from '@sistemazero/core/lesson-sets'
import {
  buildLessonEvidence,
  type LessonEvidenceFacts,
  type LessonEvidenceLessonRow,
  type LessonEvidenceTimelineRow,
  lessonEvidenceCourseAllowed,
  lessonEvidenceObjectives,
  lessonEvidenceTimeline,
} from '../../src/domain/lesson-sets/lesson-evidence'

// Famílias e Escolas, lote 18 (contrato `docs/familias-e-escolas/contratos/lote-18-tarefas.md`,
// seções 3.3 a 3.5 e 15.2): a montagem PURA da resposta das evidências de vários perfis.

const UNTIL = '2026-09-10T12:00:00.000Z'
const at = (iso: string) => new Date(iso)
const course = {
  id: randomUUID(),
  status: 'published' as const,
  audience: 'kids' as const,
  learner: 'child' as const,
  modality: 'recorded' as const,
}

function section(id: string, checks: LessonSection['completion']): LessonSection {
  return { ...defaultLessonSection(id, 'Parte', []), skills: ['passos'], completion: checks }
}

function lessonRow(
  fields: Partial<LessonEvidenceLessonRow> & { id: string },
): LessonEvidenceLessonRow {
  return {
    title: 'Aula',
    course,
    isPublished: true,
    archived: false,
    moduleArchived: false,
    sections: null,
    quizBlockIds: [],
    ...fields,
  }
}

const NO_FACTS: LessonEvidenceFacts = {
  completions: [],
  verifications: [],
  passes: [],
  quizzes: [],
  opened: [],
}

describe('buildLessonEvidence', () => {
  const [lessonA, lessonB, deleted] = [randomUUID(), randomUUID(), randomUUID()]
  const [ana, bia] = [randomUUID(), randomUUID()]
  const sectionA = randomUUID()
  const sectionB = randomUUID()
  const [quiz1, quiz2] = [randomUUID(), randomUUID()]
  const request: ParsedLessonEvidenceRequest = {
    institutionId: randomUUID(),
    lessonIds: [lessonB, deleted, lessonA],
    profileIds: [bia, ana],
    until: UNTIL,
    timelineSince: null,
    skillsSince: null,
  }
  const lessons: LessonEvidenceLessonRow[] = [
    lessonRow({
      id: lessonA,
      title: 'A nave se move',
      sections: [
        section(sectionA, {
          version: 1,
          blockIds: [],
          projectChecks: [
            {
              id: 'mover',
              label: 'A nave anda com as setas',
              rule: { type: 'usesLoop' },
              hint: 'segredo da dica',
              skills: ['passos'],
            },
            {
              id: 'extra',
              label: 'A nave gira',
              rule: { type: 'declaresVariable', name: 'giro' },
              optional: true,
            },
          ],
        }),
        section(sectionB, {
          version: 1,
          blockIds: [],
          projectChecks: [
            {
              id: 'pontos',
              label: 'Conta os pontos',
              rule: { type: 'declaresVariable', name: 'p' },
            },
          ],
        }),
      ],
      quizBlockIds: [quiz1, quiz2],
    }),
    lessonRow({ id: lessonB, title: 'A nave atira', isPublished: false }),
  ]

  test('uma aula por aula pedida e um perfil por perfil pedido, na ordem pedida', () => {
    const response = buildLessonEvidence({ lessons, facts: NO_FACTS }, request)
    expect(response.until).toBe(UNTIL)
    expect(response.lessons.map((l) => l.lessonId)).toEqual([lessonB, deleted, lessonA])
    expect(response.profiles.map((p) => p.profileId)).toEqual([bia, ana])
    for (const profile of response.profiles)
      expect(profile.lessons.map((l) => l.lessonId)).toEqual([lessonB, deleted, lessonA])
    // O fio do `institutions` aceita a resposta como está.
    expect(parseLessonEvidenceResponse(response, request)).toEqual(response)
  })

  test('revisão: a aula de um módulo arquivado volta fora do ar e zerada (a mesma régua)', () => {
    const response = buildLessonEvidence(
      {
        lessons: [lessonRow({ id: lessonA, title: 'A nave se move', moduleArchived: true })],
        facts: {
          ...NO_FACTS,
          completions: [
            { profileId: ana, lessonId: lessonA, completedAt: at('2026-09-01T10:00:00Z') },
          ],
        },
      },
      { ...request, lessonIds: [lessonA], profileIds: [ana] },
    )
    expect(response.lessons[0]?.available).toBe(false)
    expect(response.profiles[0]?.lessons[0]?.completedAt).toBeNull()
  })

  test('a aula apagada volta sem título; a despublicada, zerada e com as listas vazias', () => {
    const response = buildLessonEvidence(
      {
        lessons,
        facts: {
          ...NO_FACTS,
          completions: [
            { profileId: ana, lessonId: lessonB, completedAt: at('2026-09-01T10:00:00Z') },
          ],
          opened: [{ profileId: ana, lessonId: lessonB }],
        },
      },
      request,
    )
    const [b, gone] = response.lessons
    expect(gone).toEqual({
      lessonId: deleted,
      title: null,
      available: false,
      objectives: [],
      quizzes: 0,
    })
    expect(b).toEqual({
      lessonId: lessonB,
      title: 'A nave atira',
      available: false,
      objectives: [],
      quizzes: 0,
    })
    const anaB = response.profiles[1]?.lessons[0]
    expect(anaB).toEqual({
      lessonId: lessonB,
      opened: false,
      completedAt: null,
      verifications: 0,
      lastVerificationAt: null,
      objectives: [],
      quiz: { passed: 0, scoreSum: 0, attempts: 0, passedAt: null },
    })
  })

  test('os objetivos saem só com a frase da criança, nunca a regra, a dica ou as habilidades', () => {
    const response = buildLessonEvidence({ lessons, facts: NO_FACTS }, request)
    const a = response.lessons[2]
    expect(a?.objectives).toEqual([
      { sectionId: sectionA, checkId: 'mover', label: 'A nave anda com as setas', optional: false },
      { sectionId: sectionA, checkId: 'extra', label: 'A nave gira', optional: true },
      { sectionId: sectionB, checkId: 'pontos', label: 'Conta os pontos', optional: false },
    ])
    expect(a?.quizzes).toBe(2)
    const json = JSON.stringify(response)
    for (const word of ['segredo da dica', '"rule"', '"hint"', '"skills"', 'usesLoop'])
      expect(json.includes(word)).toBe(false)
  })

  test('os fatos de cada perfil: conclusão, verificações, objetivos e quiz', () => {
    const response = buildLessonEvidence(
      {
        lessons,
        facts: {
          completions: [
            { profileId: ana, lessonId: lessonA, completedAt: at('2026-09-05T10:00:00Z') },
          ],
          verifications: [
            {
              profileId: ana,
              lessonId: lessonA,
              sectionId: sectionA,
              count: 4,
              lastAt: at('2026-09-05T09:00:00Z'),
            },
            {
              profileId: ana,
              lessonId: lessonA,
              sectionId: sectionB,
              count: 2,
              lastAt: at('2026-09-04T09:00:00Z'),
            },
          ],
          passes: [
            {
              profileId: ana,
              lessonId: lessonA,
              sectionId: sectionA,
              checkId: 'mover',
              passedAt: at('2026-09-03T09:00:00Z'),
              tries: 3,
            },
          ],
          quizzes: [
            {
              profileId: ana,
              blockId: quiz1,
              best: 80,
              passed: true,
              firstPassedAt: at('2026-09-02T09:00:00Z'),
              attempts: 2,
            },
          ],
          opened: [{ profileId: ana, lessonId: lessonA }],
        },
      },
      request,
    )
    const anaA = response.profiles[1]?.lessons[2]
    expect(anaA).toEqual({
      lessonId: lessonA,
      opened: true,
      completedAt: '2026-09-05T10:00:00.000Z',
      verifications: 6,
      lastVerificationAt: '2026-09-05T09:00:00.000Z',
      objectives: [
        { sectionId: sectionA, checkId: 'mover', passedAt: '2026-09-03T09:00:00.000Z', tries: 3 },
        // Sem cumprir: todas as verificações daquela parte.
        { sectionId: sectionA, checkId: 'extra', passedAt: null, tries: 4 },
        { sectionId: sectionB, checkId: 'pontos', passedAt: null, tries: 2 },
      ],
      // O quiz 2 sem tentativa vale 0 na soma, e falta um bloco: sem `passedAt`.
      quiz: { passed: 1, scoreSum: 80, attempts: 2, passedAt: null },
    })
    // Bia não fez nada: volta zerada, com os objetivos da aula.
    const biaA = response.profiles[0]?.lessons[2]
    expect(biaA?.completedAt).toBeNull()
    expect(biaA?.verifications).toBe(0)
    expect(biaA?.objectives.map((o) => o.tries)).toEqual([0, 0, 0])
    expect(biaA?.quiz).toEqual({ passed: 0, scoreSum: 0, attempts: 0, passedAt: null })
  })

  test('o quiz aprovado em todos os blocos dá a data do último; a data depois do corte some', () => {
    const response = buildLessonEvidence(
      {
        lessons,
        facts: {
          ...NO_FACTS,
          completions: [
            { profileId: ana, lessonId: lessonA, completedAt: at('2026-09-11T10:00:00Z') },
          ],
          quizzes: [
            {
              profileId: ana,
              blockId: quiz1,
              best: 100,
              passed: true,
              firstPassedAt: at('2026-09-02T09:00:00Z'),
              attempts: 1,
            },
            {
              profileId: ana,
              blockId: quiz2,
              best: 70,
              passed: true,
              firstPassedAt: at('2026-09-06T09:00:00Z'),
              attempts: 3,
            },
          ],
        },
      },
      request,
    )
    const anaA = response.profiles[1]?.lessons[2]
    expect(anaA?.completedAt).toBeNull()
    expect(anaA?.quiz).toEqual({
      passed: 2,
      scoreSum: 170,
      attempts: 4,
      passedAt: '2026-09-06T09:00:00.000Z',
    })
  })
})

describe('lessonEvidenceObjectives e o curso das aulas', () => {
  test('estrutura torta não quebra a leitura', () => {
    expect(lessonEvidenceObjectives(null)).toEqual([])
    expect(lessonEvidenceObjectives({})).toEqual([])
    expect(
      lessonEvidenceObjectives([
        {
          id: 's',
          completion: { projectChecks: [{ id: 1, label: 'x' }, 'lixo', { id: 'ok', label: 'Ok' }] },
        },
        { completion: { projectChecks: [{ id: 'sem-parte', label: 'x' }] } },
      ]),
    ).toEqual([{ sectionId: 's', checkId: 'ok', label: 'Ok', optional: false }])
  })

  test('um curso Kids de crianças, gravado; nenhuma aula existente passa', () => {
    const row = (fields: Partial<LessonEvidenceLessonRow['course']>) =>
      lessonRow({ id: randomUUID(), course: { ...course, ...fields } })
    expect(lessonEvidenceCourseAllowed([])).toBe(true)
    expect(lessonEvidenceCourseAllowed([row({}), row({})])).toBe(true)
    expect(lessonEvidenceCourseAllowed([row({}), row({ id: randomUUID() })])).toBe(false)
    expect(lessonEvidenceCourseAllowed([row({ audience: 'adult' })])).toBe(false)
    expect(lessonEvidenceCourseAllowed([row({ learner: 'parents' })])).toBe(false)
    expect(lessonEvidenceCourseAllowed([row({ modality: 'live' })])).toBe(false)
  })
})

// Famílias e Escolas, lote 19 (contrato `docs/familias-e-escolas/contratos/lote-19-area.md`, 6.2 e
// 15.2): a linha do tempo e as habilidades, só quando pedidas, montadas PURAS.
describe('lote 19: a linha do tempo e as habilidades na montagem', () => {
  const [onAir, offline] = [randomUUID(), randomUUID()]
  const ana = randomUUID()
  const lessons = [lessonRow({ id: onAir }), lessonRow({ id: offline, isPublished: false })]
  const base: ParsedLessonEvidenceRequest = {
    institutionId: randomUUID(),
    lessonIds: [onAir, offline],
    profileIds: [ana],
    until: UNTIL,
    timelineSince: null,
    skillsSince: null,
  }
  const row = (
    iso: string,
    kind: LessonEvidenceTimelineRow['kind'],
    passed: boolean,
    lessonId = onAir,
  ): LessonEvidenceTimelineRow => ({ at: at(iso), lessonId, kind, passed })

  test('sem os campos novos, o perfil sai com as mesmas chaves do lote 18', () => {
    const response = buildLessonEvidence(
      {
        lessons,
        facts: NO_FACTS,
        extras: { timeline: { rows: [row(UNTIL, 'concluiu', true)], cut: false }, skills: [] },
      },
      base,
    )
    expect(Object.keys(response.profiles[0] ?? {}).sort()).toEqual(['lessons', 'profileId'])
  })

  test('a linha do tempo: em ordem, só a janela e as aulas no ar; a conclusão sempre passa', () => {
    const response = buildLessonEvidence(
      {
        lessons,
        facts: NO_FACTS,
        extras: {
          timeline: {
            rows: [
              row('2026-09-09T10:00:00.000Z', 'concluiu', false),
              row('2026-09-09T10:00:00.000Z', 'verificou', true),
              row('2026-09-08T09:00:00.000Z', 'verificou', false),
              row('2026-09-09T11:00:00.000Z', 'quiz', true),
              // Antes da janela, depois do corte e da aula fora do ar: ficam de fora.
              row('2026-09-01T09:00:00.000Z', 'verificou', true),
              row('2026-09-11T09:00:00.000Z', 'verificou', true),
              row('2026-09-09T09:00:00.000Z', 'verificou', true, offline),
            ],
            cut: false,
          },
        },
      },
      { ...base, timelineSince: '2026-09-07T03:00:00.000Z' },
    )
    const profile = response.profiles[0]
    expect(profile?.timeline).toEqual([
      { at: '2026-09-08T09:00:00.000Z', lessonId: onAir, kind: 'verificou', passed: false },
      // O mesmo instante: a verificação antes da conclusão que ela causou.
      { at: '2026-09-09T10:00:00.000Z', lessonId: onAir, kind: 'verificou', passed: true },
      { at: '2026-09-09T10:00:00.000Z', lessonId: onAir, kind: 'concluiu', passed: true },
      { at: '2026-09-09T11:00:00.000Z', lessonId: onAir, kind: 'quiz', passed: true },
    ])
    expect(profile?.timelineTruncated).toBe(false)
    expect(profile?.skills).toBeUndefined()
    // Só as quatro chaves de cada registro (nunca o projeto nem as respostas).
    for (const event of profile?.timeline ?? [])
      expect(Object.keys(event).sort()).toEqual(['at', 'kind', 'lessonId', 'passed'])
    // O fio do `institutions` aceita a resposta com a linha do tempo.
    expect(parseLessonEvidenceResponse(response, base, { timeline: true })).toEqual(response)
  })

  test('o teto: os 200 mais novos e `timelineTruncated`; o corte do leitor também marca', () => {
    const start = Date.parse('2026-09-08T00:00:00.000Z')
    const rows = Array.from({ length: LESSON_EVIDENCE_TIMELINE_MAX + 5 }, (_, i) =>
      row(new Date(start + i * 60_000).toISOString(), 'verificou', false),
    )
    const window = { since: '2026-09-07T03:00:00.000Z', until: UNTIL, lessonIds: [onAir] }
    const cut = lessonEvidenceTimeline(rows, { ...window, cut: false })
    expect(cut.timeline).toHaveLength(LESSON_EVIDENCE_TIMELINE_MAX)
    expect(cut.timelineTruncated).toBe(true)
    // Os mais novos ficam: o primeiro guardado é o sexto da lista.
    expect(cut.timeline[0]?.at).toBe(rows[5]?.at.toISOString())
    const fromReader = lessonEvidenceTimeline(rows.slice(0, 3), { ...window, cut: true })
    expect(fromReader.timeline).toHaveLength(3)
    expect(fromReader.timelineTruncated).toBe(true)
    // Pedida e sem nenhuma aula no ar: lista vazia, não ausente.
    const empty = buildLessonEvidence(
      { lessons: [lessonRow({ id: offline, isPublished: false })], facts: NO_FACTS },
      { ...base, lessonIds: [offline], timelineSince: '2026-09-07T03:00:00.000Z' },
    )
    expect(empty.profiles[0]?.timeline).toEqual([])
    expect(empty.profiles[0]?.timelineTruncated).toBe(false)
  })

  test('as habilidades: só as com pelo menos uma vez, da mais praticada', () => {
    const response = buildLessonEvidence(
      {
        lessons,
        facts: NO_FACTS,
        extras: {
          skills: [
            { skill: 'testar', times: 2 },
            { skill: 'passos', times: 6 },
            { skill: 'criar', times: 0 },
            { skill: 'dividir', times: 2 },
          ],
        },
      },
      { ...base, skillsSince: '2026-09-01T03:00:00.000Z' },
    )
    expect(response.profiles[0]?.skills).toEqual([
      { skill: 'passos', times: 6 },
      { skill: 'dividir', times: 2 },
      { skill: 'testar', times: 2 },
    ])
    expect(response.profiles[0]?.timeline).toBeUndefined()
    expect(parseLessonEvidenceResponse(response, base, { skills: true })).toEqual(response)
  })
})
