import { beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { defaultLessonSection, type LessonSection } from '@sistemazero/core/learning'
import {
  type LessonEvidenceResponse,
  parseLessonEvidenceResponse,
} from '@sistemazero/core/lesson-sets'
import type { Logger } from '@sistemazero/core/logging'
import {
  InMemoryLessonEvidenceReader,
  LessonSetsContent,
  lessonSetsServices,
} from '../fakes/lesson-sets-in-memory'
import { buildApp } from '../helpers'

// Famílias e Escolas, lote 18 (contrato `docs/familias-e-escolas/contratos/lote-18-tarefas.md`,
// seções 3 e 15.2): `POST /members/internal/lesson-evidence`, só leitura, só o `institutions`.

const TOKEN = 'internal-token-18-chars!!'
const PATH = '/members/internal/lesson-evidence'
const NOW = new Date('2026-09-10T12:00:00.000Z')
const INSTITUTIONS = {
  'content-type': 'application/json',
  'x-internal-token': TOKEN,
  'x-consumer-id': 'institutions',
}
const PROJECT_MARKER = 'PROJETO-SECRETO-DA-CRIANCA'
const ANSWER_MARKER = 'RESPOSTA-SECRETA-DO-QUIZ'
const RULE_MARKER = 'regraSecretaDoObjetivo'

const day = (n: number, hour = 10) =>
  new Date(`2026-09-${String(n).padStart(2, '0')}T${String(hour).padStart(2, '0')}:00:00.000Z`)

function setup() {
  const content = new LessonSetsContent()
  const nave = content.addCourse({ title: 'Nave Contra Asteroides' })
  const m1 = content.addModule(nave.id, 0)
  const [s1, s2] = [randomUUID(), randomUUID()]
  const section = (
    id: string,
    checks: NonNullable<LessonSection['completion']>['projectChecks'],
  ) => ({
    ...defaultLessonSection(id, 'Parte', []),
    completion: { version: 1 as const, blockIds: [], projectChecks: checks },
  })
  const l1 = content.addLesson({
    courseId: nave.id,
    moduleId: m1,
    title: 'A nave se move',
    sortOrder: 0,
  })
  const l2 = content.addLesson({
    courseId: nave.id,
    moduleId: m1,
    title: 'A nave atira',
    sortOrder: 1,
    sections: [
      section(s1, [
        {
          id: 'atira',
          label: 'A nave atira com o espaço',
          rule: { type: 'declaresVariable', name: RULE_MARKER },
          hint: 'Dica que nunca sai',
        },
        { id: 'pontos', label: 'Conta os pontos', rule: { type: 'usesLoop' } },
      ]),
      section(s2, [
        { id: 'extra', label: 'Tiro duplo', rule: { type: 'usesLoop' }, optional: true },
      ]),
    ],
  })
  const quizA = content.addQuizBlock(l2)
  const quizB = content.addQuizBlock(l2)
  content.addQuizBlock(l2, true) // arquivado: não conta
  const offline = content.addLesson({
    courseId: nave.id,
    moduleId: m1,
    title: 'Em produção',
    sortOrder: 2,
    isPublished: false,
  })
  const chave = content.addCourse({ title: 'A Chave do Farol' })
  const cm = content.addModule(chave.id, 0)
  const chaveLesson = content.addLesson({
    courseId: chave.id,
    moduleId: cm,
    title: 'A chave',
    sortOrder: 0,
  })
  const adult = content.addCourse({ title: 'Adulto', audience: 'adult' })
  const am = content.addModule(adult.id, 0)
  const adultLesson = content.addLesson({
    courseId: adult.id,
    moduleId: am,
    title: 'Adulto',
    sortOrder: 0,
  })
  const parents = content.addCourse({ title: 'Para pais', learner: 'parents' })
  const pm = content.addModule(parents.id, 0)
  const parentsLesson = content.addLesson({
    courseId: parents.id,
    moduleId: pm,
    title: 'Pais',
    sortOrder: 0,
  })
  const live = content.addCourse({ title: 'Ao vivo', modality: 'live' })
  const lm = content.addModule(live.id, 0)
  const liveLesson = content.addLesson({
    courseId: live.id,
    moduleId: lm,
    title: 'Ao vivo',
    sortOrder: 0,
  })

  const reader = new InMemoryLessonEvidenceReader(content)
  const logs: { message: string; context?: Record<string, unknown> }[] = []
  const logger: Logger = {
    debug: () => {},
    info: (message, context) => logs.push({ message, context }),
    warn: () => {},
    error: () => {},
  }
  const built = buildApp({
    internalToken: TOKEN,
    now: NOW,
    lessonSets: lessonSetsServices(content, reader, { clock: () => NOW, logger }),
  })
  return {
    app: built.app,
    content,
    reader,
    logs,
    s1,
    s2,
    quizA,
    quizB,
    lessons: { l1, l2, offline, chaveLesson, adultLesson, parentsLesson, liveLesson },
  }
}

type Ctx = ReturnType<typeof setup>

async function post(ctx: Ctx, body: unknown, headers: Record<string, string> = INSTITUTIONS) {
  const res = await ctx.app.handle(
    new Request(`http://local${PATH}`, { method: 'POST', headers, body: JSON.stringify(body) }),
  )
  const text = await res.text()
  return { status: res.status, headers: res.headers, text, json: text ? JSON.parse(text) : null }
}

describe('POST /members/internal/lesson-evidence', () => {
  let ctx: Ctx
  const institutionId = randomUUID()
  const [ana, bia, caio, stranger] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()]
  beforeEach(() => {
    ctx = setup()
  })

  /** Ana: aula 1 concluída, verificações da aula 2 e o quiz; antes e depois do corte. */
  function seedAna() {
    const { reader, lessons, s1, s2, quizA, quizB } = ctx
    reader.completions.push({ userId: ana, lessonId: lessons.l1, completedAt: day(3) })
    reader.navigation.push({ userId: ana, lessonId: lessons.l2 })
    const verification = (createdAt: Date, sectionId: string, results: unknown) =>
      reader.evidence.push({
        userId: ana,
        lessonId: lessons.l2,
        sectionId,
        kind: 'section_project',
        createdAt,
        payload: {
          project: { code: PROJECT_MARKER },
          checks: [{ id: 'atira', rule: { type: 'declaresVariable', name: RULE_MARKER } }],
          results,
        },
      })
    verification(day(4, 9), s1, [
      { checkId: 'atira', passed: false },
      { checkId: 'pontos', passed: false },
    ])
    verification(day(4, 10), s1, 'resultado torto') // `results` que não é lista: vale vazio
    verification(day(5), s1, [
      { checkId: 'atira', passed: true },
      { checkId: 'pontos', passed: false },
      7,
    ])
    verification(day(6), s1, [
      { checkId: 'atira', passed: true },
      { checkId: 'pontos', passed: false },
    ])
    verification(day(4), s2, [{ checkId: 'extra', passed: false }])
    // Depois do corte do teste do prazo (dia 8): fica de fora quando `until` é o dia 7.
    verification(day(8), s1, [{ checkId: 'pontos', passed: true }])
    reader.evidence.push({
      userId: ana,
      lessonId: lessons.l2,
      sectionId: null,
      kind: 'studio',
      createdAt: day(5),
      payload: { project: { code: PROJECT_MARKER } },
    })
    const attempt = (blockId: string, score: number, passed: boolean, createdAt: Date) =>
      reader.quizAttempts.push({
        userId: ana,
        blockId,
        score,
        passed,
        answers: { q1: [ANSWER_MARKER] },
        createdAt,
      })
    attempt(quizA, 40, false, day(2))
    attempt(quizA, 90, true, day(3))
    attempt(quizB, 60, true, day(6))
    attempt(quizB, 100, true, day(9))
  }

  test('consumidor diferente de institutions: 403; sem o token interno: 401', async () => {
    const body = { institutionId, lessonIds: [ctx.lessons.l1], profileIds: [ana] }
    expect((await post(ctx, body, { ...INSTITUTIONS, 'x-consumer-id': 'funnel' })).status).toBe(403)
    const noConsumer = { ...INSTITUTIONS } as Record<string, string>
    delete noConsumer['x-consumer-id']
    expect((await post(ctx, body, noConsumer)).status).toBe(403)
    const noToken = { ...INSTITUTIONS } as Record<string, string>
    delete noToken['x-internal-token']
    expect((await post(ctx, body, noToken)).status).toBe(401)
    expect(ctx.reader.calls.lessons).toBe(0)
  })

  test('acima de 60 perfis ou de 12 aulas, repetidos ou uuid torto: 400', async () => {
    const tooManyProfiles = await post(ctx, {
      institutionId,
      lessonIds: [ctx.lessons.l1],
      profileIds: Array.from({ length: 61 }, () => randomUUID()),
    })
    expect(tooManyProfiles.status).toBe(400)
    expect(tooManyProfiles.json.error.code).toBe('LESSON_EVIDENCE_INVALID')
    const tooManyLessons = await post(ctx, {
      institutionId,
      lessonIds: Array.from({ length: 13 }, () => randomUUID()),
      profileIds: [ana],
    })
    expect(tooManyLessons.json.error.code).toBe('LESSON_EVIDENCE_INVALID')
    const repeated = await post(ctx, {
      institutionId,
      lessonIds: [ctx.lessons.l1],
      profileIds: [ana, ana.toUpperCase()],
    })
    expect(repeated.status).toBe(400)
    const badInstitution = await post(ctx, {
      institutionId: 'escola',
      lessonIds: [ctx.lessons.l1],
      profileIds: [ana],
    })
    expect(badInstitution.status).toBe(400)
    // 60 perfis e 12 aulas passam (as que não existem voltam fora do ar).
    const atLimit = await post(ctx, {
      institutionId,
      lessonIds: [ctx.lessons.l1, ...Array.from({ length: 11 }, () => randomUUID())],
      profileIds: Array.from({ length: 60 }, () => randomUUID()),
    })
    expect(atLimit.status).toBe(200)
  })

  test('aulas de dois cursos, ou de curso adulto, para pais ou ao vivo: 400', async () => {
    for (const lessonIds of [
      [ctx.lessons.l1, ctx.lessons.chaveLesson],
      [ctx.lessons.adultLesson],
      [ctx.lessons.parentsLesson],
      [ctx.lessons.liveLesson],
    ]) {
      const res = await post(ctx, { institutionId, lessonIds, profileIds: [ana] })
      expect(res.status).toBe(400)
      expect(res.json.error.code).toBe('LESSON_EVIDENCE_INVALID')
    }
    expect(ctx.reader.calls.facts).toBe(0)
  })

  test('os fatos por perfil e aula, na ordem pedida, e o perfil sem nada zerado', async () => {
    seedAna()
    const res = await post(ctx, {
      institutionId,
      lessonIds: [ctx.lessons.l2, ctx.lessons.l1],
      profileIds: [bia, ana],
    })
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    const body = res.json as LessonEvidenceResponse
    expect(body.until).toBe(NOW.toISOString())
    expect(body.lessons).toEqual([
      {
        lessonId: ctx.lessons.l2,
        title: 'A nave atira',
        available: true,
        objectives: [
          {
            sectionId: ctx.s1,
            checkId: 'atira',
            label: 'A nave atira com o espaço',
            optional: false,
          },
          { sectionId: ctx.s1, checkId: 'pontos', label: 'Conta os pontos', optional: false },
          { sectionId: ctx.s2, checkId: 'extra', label: 'Tiro duplo', optional: true },
        ],
        quizzes: 2,
      },
      {
        lessonId: ctx.lessons.l1,
        title: 'A nave se move',
        available: true,
        objectives: [],
        quizzes: 0,
      },
    ])
    expect(body.profiles.map((p) => p.profileId)).toEqual([bia, ana])
    const [biaFacts, anaFacts] = body.profiles
    expect(biaFacts?.lessons[0]).toEqual({
      lessonId: ctx.lessons.l2,
      opened: false,
      completedAt: null,
      verifications: 0,
      lastVerificationAt: null,
      objectives: [
        { sectionId: ctx.s1, checkId: 'atira', passedAt: null, tries: 0 },
        { sectionId: ctx.s1, checkId: 'pontos', passedAt: null, tries: 0 },
        { sectionId: ctx.s2, checkId: 'extra', passedAt: null, tries: 0 },
      ],
      quiz: { passed: 0, scoreSum: 0, attempts: 0, passedAt: null },
    })
    expect(anaFacts?.lessons[0]).toEqual({
      lessonId: ctx.lessons.l2,
      opened: true,
      completedAt: null,
      // Só as verificações do projeto (`section_project`), das duas partes.
      verifications: 6,
      lastVerificationAt: day(8).toISOString(),
      objectives: [
        // Três verificações da parte até a primeira aprovação, inclusive (a torta conta).
        { sectionId: ctx.s1, checkId: 'atira', passedAt: day(5).toISOString(), tries: 3 },
        { sectionId: ctx.s1, checkId: 'pontos', passedAt: day(8).toISOString(), tries: 5 },
        // Sem cumprir: todas as verificações da parte.
        { sectionId: ctx.s2, checkId: 'extra', passedAt: null, tries: 1 },
      ],
      // A melhor de cada bloco (90 + 100); o último bloco aprovado foi o B, no dia 6.
      quiz: { passed: 2, scoreSum: 190, attempts: 4, passedAt: day(6).toISOString() },
    })
    expect(anaFacts?.lessons[1]).toEqual({
      lessonId: ctx.lessons.l1,
      // "Abriu" é a linha em `lesson_navigation` (a aula 1 não tem): estado, não fato.
      opened: false,
      completedAt: day(3).toISOString(),
      verifications: 0,
      lastVerificationAt: null,
      objectives: [],
      quiz: { passed: 0, scoreSum: 0, attempts: 0, passedAt: null },
    })
    // O fio do `institutions` aceita a resposta inteira.
    expect(
      parseLessonEvidenceResponse(body, {
        lessonIds: [ctx.lessons.l2, ctx.lessons.l1],
        profileIds: [bia, ana],
      }),
    ).toEqual(body)
  })

  test('o corte: nada depois de `until` entra; `until` no futuro vale agora', async () => {
    seedAna()
    const cut = await post(ctx, {
      institutionId,
      lessonIds: [ctx.lessons.l2],
      profileIds: [ana],
      until: day(7).toISOString(),
    })
    const anaFacts = (cut.json as LessonEvidenceResponse).profiles[0]?.lessons[0]
    expect(cut.json.until).toBe(day(7).toISOString())
    expect(anaFacts?.verifications).toBe(5)
    expect(anaFacts?.lastVerificationAt).toBe(day(6).toISOString())
    expect(anaFacts?.objectives[1]).toEqual({
      sectionId: ctx.s1,
      checkId: 'pontos',
      passedAt: null,
      tries: 4,
    })
    // A tentativa de 100 do dia 9 fica de fora: a melhor do bloco B era 60.
    expect(anaFacts?.quiz).toEqual({
      passed: 2,
      scoreSum: 150,
      attempts: 3,
      passedAt: day(6).toISOString(),
    })
    const future = await post(ctx, {
      institutionId,
      lessonIds: [ctx.lessons.l2],
      profileIds: [ana],
      until: '2027-01-01T00:00:00.000Z',
    })
    expect(future.json.until).toBe(NOW.toISOString())
  })

  test('perfil não pedido nunca aparece; aula apagada e aula fora do ar voltam sem fatos', async () => {
    seedAna()
    ctx.reader.completions.push({ userId: stranger, lessonId: ctx.lessons.l1, completedAt: day(2) })
    ctx.reader.completions.push({
      userId: caio,
      lessonId: ctx.lessons.offline,
      completedAt: day(2),
    })
    const deleted = randomUUID()
    const res = await post(ctx, {
      institutionId,
      lessonIds: [ctx.lessons.l1, deleted, ctx.lessons.offline],
      profileIds: [caio],
    })
    expect(res.status).toBe(200)
    expect(res.text.includes(stranger)).toBe(false)
    expect(res.text.includes(ana)).toBe(false)
    const body = res.json as LessonEvidenceResponse
    expect(body.lessons[1]).toEqual({
      lessonId: deleted,
      title: null,
      available: false,
      objectives: [],
      quizzes: 0,
    })
    expect(body.lessons[2]).toMatchObject({ title: 'Em produção', available: false })
    expect(body.profiles[0]?.lessons[2]?.completedAt).toBeNull()

    // A aula que some depois de passar a tarefa (`deleteLesson`) volta `available: false`.
    ctx.content.deleteLesson(ctx.lessons.l1)
    const after = await post(ctx, {
      institutionId,
      lessonIds: [ctx.lessons.l1],
      profileIds: [ana],
    })
    expect(after.status).toBe(200)
    expect(after.json.lessons[0]).toEqual({
      lessonId: ctx.lessons.l1,
      title: null,
      available: false,
      objectives: [],
      quizzes: 0,
    })
    expect(after.json.profiles[0].lessons[0].completedAt).toBeNull()
  })

  test('as chaves da resposta, uma a uma; nunca o projeto, as regras, as dicas nem as respostas', async () => {
    seedAna()
    const res = await post(ctx, {
      institutionId,
      lessonIds: [ctx.lessons.l2, ctx.lessons.l1],
      profileIds: [ana],
    })
    const body = res.json as Record<string, unknown>
    expect(Object.keys(body).sort()).toEqual(['lessons', 'profiles', 'until'])
    for (const lesson of res.json.lessons as Record<string, unknown>[]) {
      expect(Object.keys(lesson).sort()).toEqual(
        ['available', 'lessonId', 'objectives', 'quizzes', 'title'].sort(),
      )
      for (const objective of lesson.objectives as Record<string, unknown>[])
        expect(Object.keys(objective).sort()).toEqual(['checkId', 'label', 'optional', 'sectionId'])
    }
    for (const profile of res.json.profiles as Record<string, unknown>[]) {
      expect(Object.keys(profile).sort()).toEqual(['lessons', 'profileId'])
      for (const lesson of profile.lessons as Record<string, unknown>[]) {
        expect(Object.keys(lesson).sort()).toEqual(
          [
            'completedAt',
            'lastVerificationAt',
            'lessonId',
            'objectives',
            'opened',
            'quiz',
            'verifications',
          ].sort(),
        )
        expect(Object.keys(lesson.quiz as object).sort()).toEqual([
          'attempts',
          'passed',
          'passedAt',
          'scoreSum',
        ])
        for (const objective of lesson.objectives as Record<string, unknown>[])
          expect(Object.keys(objective).sort()).toEqual([
            'checkId',
            'passedAt',
            'sectionId',
            'tries',
          ])
      }
    }
    for (const forbidden of [
      PROJECT_MARKER,
      ANSWER_MARKER,
      RULE_MARKER,
      'Dica que nunca sai',
      '"rule"',
      '"hint"',
      '"checks"',
      '"answers"',
      '"project"',
      '"payload"',
      '"results"',
      '"accountId"',
      '"email"',
      '"name"',
    ])
      expect(res.text.includes(forbidden)).toBe(false)
  })

  test('o log leva só a instituição e as contagens, nunca os ids dos perfis', async () => {
    await post(ctx, {
      institutionId,
      lessonIds: [ctx.lessons.l2, ctx.lessons.l1],
      profileIds: [ana, bia],
    })
    const read = ctx.logs.filter((log) => log.message === 'members.lesson_evidence.read')
    expect(read).toEqual([
      {
        message: 'members.lesson_evidence.read',
        // Lote 19: o log diz se a linha do tempo e as habilidades foram pedidas (nunca ids).
        context: { institutionId, profiles: 2, lessons: 2, timeline: false, skills: false },
      },
    ])
    expect(JSON.stringify(ctx.logs).includes(ana)).toBe(false)
  })

  test('sem nenhuma aula no ar, os fatos nem são lidos', async () => {
    const res = await post(ctx, {
      institutionId,
      lessonIds: [ctx.lessons.offline],
      profileIds: [ana],
    })
    expect(res.status).toBe(200)
    expect(ctx.reader.calls.facts).toBe(0)
  })

  // ── Lote 19 (contrato `docs/familias-e-escolas/contratos/lote-19-area.md`, 6.2 e 15.2) ──────

  const WEEK = day(7, 3).toISOString()
  const MONTH = day(1, 3).toISOString()

  /** As partes concluídas de Ana (o Mapa de habilidades conta parte e objetivo). */
  function seedSkills() {
    const { reader, lessons, s1, content } = ctx
    const sections = content.sections.get(lessons.l2) ?? []
    content.sections.set(
      lessons.l2,
      sections.map((section) =>
        section.id === s1
          ? {
              ...section,
              skills: ['passos'],
              completion: section.completion
                ? {
                    ...section.completion,
                    projectChecks: (section.completion.projectChecks ?? []).map((check) =>
                      check.id === 'atira' ? { ...check, skills: ['testar' as const] } : check,
                    ),
                  }
                : section.completion,
            }
          : section,
      ),
    )
    reader.sectionCompletions.push({
      userId: ana,
      accountId: randomUUID(),
      lessonId: lessons.l2,
      sectionId: s1,
      completedAt: day(6),
    })
  }

  test('lote 19: a linha do tempo e as habilidades com um perfil, só nas aulas do pedido', async () => {
    seedAna()
    seedSkills()
    const res = await post(ctx, {
      institutionId,
      lessonIds: [ctx.lessons.l2, ctx.lessons.l1],
      profileIds: [ana],
      timelineSince: WEEK,
      skillsSince: MONTH,
    })
    expect(res.status).toBe(200)
    const profile = (res.json as LessonEvidenceResponse).profiles[0]
    // A semana desde o dia 7: a verificação do dia 8 (cumpriu tudo) e o quiz do dia 9.
    expect(profile?.timeline).toEqual([
      { at: day(8).toISOString(), lessonId: ctx.lessons.l2, kind: 'verificou', passed: true },
      { at: day(9).toISOString(), lessonId: ctx.lessons.l2, kind: 'quiz', passed: true },
    ])
    expect(profile?.timelineTruncated).toBe(false)
    // A parte concluída no dia 6 (passos) e o objetivo cumprido pela primeira vez no dia 5
    // (testar), os dois no mês.
    expect(profile?.skills).toEqual([
      { skill: 'passos', times: 1 },
      { skill: 'testar', times: 1 },
    ])
    // O fio do `institutions` aceita os campos novos quando pede.
    expect(
      parseLessonEvidenceResponse(
        res.json,
        { lessonIds: [ctx.lessons.l2, ctx.lessons.l1], profileIds: [ana] },
        { timeline: true, skills: true },
      ),
    ).toEqual(res.json)
    const log = ctx.logs.find((line) => line.message === 'members.lesson_evidence.read')
    expect(log?.context).toEqual({
      institutionId,
      profiles: 1,
      lessons: 2,
      timeline: true,
      skills: true,
    })
    expect(JSON.stringify(ctx.logs).includes(ana)).toBe(false)
  })

  test('lote 19: a verificação com resultado torto ou sem resultado não passa na linha do tempo', async () => {
    seedAna()
    const res = await post(ctx, {
      institutionId,
      lessonIds: [ctx.lessons.l2],
      profileIds: [ana],
      timelineSince: day(4, 0).toISOString(),
      until: day(5, 23).toISOString(),
    })
    const timeline = (res.json as LessonEvidenceResponse).profiles[0]?.timeline ?? []
    expect(timeline.filter((event) => event.kind === 'verificou')).toEqual([
      { at: day(4, 9).toISOString(), lessonId: ctx.lessons.l2, kind: 'verificou', passed: false },
      { at: day(4).toISOString(), lessonId: ctx.lessons.l2, kind: 'verificou', passed: false },
      // `results` que não é lista vale vazio: `false`.
      { at: day(4, 10).toISOString(), lessonId: ctx.lessons.l2, kind: 'verificou', passed: false },
      // Um item que não é objeto (o 7) derruba o `bool_and`.
      { at: day(5).toISOString(), lessonId: ctx.lessons.l2, kind: 'verificou', passed: false },
    ])
  })

  test('lote 19: dois perfis, instante sem fuso, depois do corte ou mais de 40 dias antes: 400', async () => {
    const base = { institutionId, lessonIds: [ctx.lessons.l2] }
    for (const body of [
      { ...base, profileIds: [ana, bia], timelineSince: WEEK },
      { ...base, profileIds: [ana, bia], skillsSince: MONTH },
      { ...base, profileIds: [ana], timelineSince: '2026-09-07T03:00:00' },
      { ...base, profileIds: [ana], timelineSince: '2026-09-11T00:00:00.000Z' },
      { ...base, profileIds: [ana], skillsSince: '2026-07-01T00:00:00.000Z' },
      { ...base, profileIds: [ana], skillsSince: 'ontem' },
    ]) {
      const res = await post(ctx, body)
      expect({ body, status: res.status, code: res.json?.error?.code }).toEqual({
        body,
        status: 400,
        code: 'LESSON_EVIDENCE_INVALID',
      })
    }
    expect(ctx.reader.calls.timeline).toBe(0)
    expect(ctx.reader.calls.skillFacts).toBe(0)
  })

  test('lote 19: as chaves da resposta com os campos novos, uma a uma, nunca o conteúdo', async () => {
    seedAna()
    seedSkills()
    const res = await post(ctx, {
      institutionId,
      lessonIds: [ctx.lessons.l2],
      profileIds: [ana],
      timelineSince: WEEK,
      skillsSince: MONTH,
    })
    const profile = res.json.profiles[0] as Record<string, unknown>
    expect(Object.keys(profile).sort()).toEqual([
      'lessons',
      'profileId',
      'skills',
      'timeline',
      'timelineTruncated',
    ])
    for (const event of profile.timeline as Record<string, unknown>[])
      expect(Object.keys(event).sort()).toEqual(['at', 'kind', 'lessonId', 'passed'])
    for (const item of profile.skills as Record<string, unknown>[])
      expect(Object.keys(item).sort()).toEqual(['skill', 'times'])
    for (const forbidden of [
      PROJECT_MARKER,
      ANSWER_MARKER,
      RULE_MARKER,
      '"project"',
      '"answers"',
      '"checks"',
      '"rule"',
      '"hint"',
      '"results"',
      '"payload"',
    ])
      expect(res.text.includes(forbidden)).toBe(false)
  })

  test('lote 19: sem os campos novos, a resposta é a de antes, byte a byte', async () => {
    seedAna()
    const body = { institutionId, lessonIds: [ctx.lessons.l2, ctx.lessons.l1], profileIds: [ana] }
    const before = await post(ctx, body)
    // `null` vale como ausente (a régua do core): a mesma resposta.
    const withNulls = await post(ctx, { ...body, timelineSince: null, skillsSince: null })
    expect(withNulls.text).toBe(before.text)
    expect(Object.keys(before.json.profiles[0]).sort()).toEqual(['lessons', 'profileId'])
    expect(ctx.reader.calls.timeline).toBe(0)
    expect(ctx.reader.calls.skillFacts).toBe(0)
  })

  test('lote 19: acima de 200 registros, os 200 mais novos e `timelineTruncated`', async () => {
    const { reader, lessons, s1 } = ctx
    for (let i = 0; i < 205; i++)
      reader.evidence.push({
        userId: ana,
        lessonId: lessons.l2,
        sectionId: s1,
        kind: 'section_project',
        createdAt: new Date(day(8, 0).getTime() + i * 60_000),
        payload: { results: [{ checkId: 'atira', passed: false }] },
      })
    const res = await post(ctx, {
      institutionId,
      lessonIds: [lessons.l2],
      profileIds: [ana],
      timelineSince: WEEK,
    })
    const profile = (res.json as LessonEvidenceResponse).profiles[0]
    expect(profile?.timeline).toHaveLength(200)
    expect(profile?.timelineTruncated).toBe(true)
    expect(profile?.timeline?.at(-1)?.at).toBe(
      new Date(day(8, 0).getTime() + 204 * 60_000).toISOString(),
    )
  })

  test('E6 "Feita antes": a conclusão de antes de receber só chega quando a família deixa', async () => {
    const { reader, lessons } = ctx
    reader.completions.push({ userId: ana, lessonId: lessons.l1, completedAt: day(3) })
    reader.completions.push({ userId: bia, lessonId: lessons.l1, completedAt: day(3) })
    reader.navigation.push({ userId: ana, lessonId: lessons.l1 })
    reader.navigation.push({ userId: bia, lessonId: lessons.l1 })
    // A família da Bia deixou compartilhar; a da Ana não.
    reader.sharing.add(bia)
    const received = day(5).toISOString()
    const res = await post(ctx, {
      institutionId,
      lessonIds: [lessons.l1],
      profileIds: [ana, bia],
      assignedSince: { [ana]: received, [bia]: received },
    })
    expect(res.status).toBe(200)
    const body = res.json as LessonEvidenceResponse
    const lesson = (profileId: string) =>
      body.profiles.find((p) => p.profileId === profileId)?.lessons[0]
    expect(lesson(ana)).toMatchObject({ completedAt: null, opened: false })
    expect(lesson(bia)).toMatchObject({ completedAt: day(3).toISOString(), opened: true })
    // Sem o campo (a tarefa antiga do lote 18), nada muda.
    const old = await post(ctx, { institutionId, lessonIds: [lessons.l1], profileIds: [ana] })
    expect((old.json as LessonEvidenceResponse).profiles[0]?.lessons[0]?.completedAt).toBe(
      day(3).toISOString(),
    )
    // Revisão da E6: a Ana refez a aula depois de receber (a conclusão é única; a passada nova fica
    // em `last_completed_at`): a escola vê a conclusão com a data de depois, nunca a de antes.
    const refeita = reader.completions.find((row) => row.userId === ana)
    if (!refeita) throw new Error('semente')
    refeita.lastCompletedAt = day(6)
    const redo = await post(ctx, {
      institutionId,
      lessonIds: [lessons.l1],
      profileIds: [ana, bia],
      assignedSince: { [ana]: received, [bia]: received },
    })
    const redoBody = redo.json as LessonEvidenceResponse
    expect(redoBody.profiles.find((p) => p.profileId === ana)?.lessons[0]).toMatchObject({
      completedAt: day(6).toISOString(),
      opened: true,
    })
    // O perfil que não foi pedido ou o instante depois do corte recusam o pedido.
    for (const assignedSince of [{ [caio]: received }, { [ana]: '2099-01-01T00:00:00.000Z' }])
      expect(
        (
          await post(ctx, {
            institutionId,
            lessonIds: [lessons.l1],
            profileIds: [ana],
            assignedSince,
          })
        ).status,
      ).toBe(400)
  })
})
