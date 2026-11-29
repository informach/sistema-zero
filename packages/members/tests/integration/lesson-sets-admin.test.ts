import { beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { defaultLessonSection, type LessonSection } from '@sistemazero/core/learning'
import {
  LESSON_SET_INPUT_ISSUES,
  LESSON_SET_STATE_ISSUES,
  type LessonSetCourseOption,
  type LessonSetOption,
  type LessonSetView,
} from '@sistemazero/core/lesson-sets'
import {
  InMemoryLessonEvidenceReader,
  LessonSetsContent,
  lessonSetsServices,
} from '../fakes/lesson-sets-in-memory'
import { buildApp } from '../helpers'

// Famílias e Escolas, lote 18 (contrato `docs/familias-e-escolas/contratos/lote-18-tarefas.md`,
// seções 2 e 15.2): a autoria dos conjuntos de aulas pela equipe e as leituras do `institutions`.

const TOKEN = 'internal-token-18-chars!!'
const ADMIN_ID = randomUUID()
const ADMIN = {
  'x-internal-token': TOKEN,
  'x-auth-user-id': ADMIN_ID,
  'x-auth-user-role': 'admin',
  'x-auth-user-status': 'active',
}
const INSTITUTIONS = { 'x-internal-token': TOKEN, 'x-consumer-id': 'institutions' }

function skillsSection(skills: LessonSection['skills']): LessonSection {
  return { ...defaultLessonSection(randomUUID(), 'Parte', []), skills }
}

function setup() {
  const content = new LessonSetsContent()
  const nave = content.addCourse({ title: 'Nave Contra Asteroides' })
  const m1 = content.addModule(nave.id, 0)
  const m2 = content.addModule(nave.id, 1)
  // A ordem de criação NÃO é a do curso: o número sai dos módulos e das aulas em ordem.
  const l3 = content.addLesson({
    courseId: nave.id,
    moduleId: m2,
    title: 'A nave atira',
    sortOrder: 0,
  })
  const l1 = content.addLesson({
    courseId: nave.id,
    moduleId: m1,
    title: 'A nave se move',
    sortOrder: 0,
    sections: [skillsSection(['passos', 'testar'])],
  })
  const archived = content.addLesson({
    courseId: nave.id,
    moduleId: m1,
    title: 'Aula antiga',
    sortOrder: 2,
    archived: true,
    isPublished: false,
  })
  const l2 = content.addLesson({
    courseId: nave.id,
    moduleId: m1,
    title: 'A nave acelera',
    sortOrder: 1,
    sections: [skillsSection(['passos'])],
  })
  const l4 = content.addLesson({
    courseId: nave.id,
    moduleId: m2,
    title: 'Em produção',
    sortOrder: 1,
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
  const adult = content.addCourse({ title: 'Curso adulto', audience: 'adult' })
  const parents = content.addCourse({ title: 'Curso para pais', learner: 'parents' })
  const live = content.addCourse({ title: 'Oficina ao vivo', modality: 'live' })
  const old = content.addCourse({ title: 'Curso arquivado', status: 'archived' })
  const reader = new InMemoryLessonEvidenceReader(content)
  const built = buildApp({
    internalToken: TOKEN,
    requireAdmin: true,
    lessonSets: lessonSetsServices(content, reader),
  })
  return {
    app: built.app,
    content,
    nave,
    chave,
    adult,
    parents,
    live,
    old,
    lessons: { l1, l2, l3, l4, archived, chaveLesson },
  }
}

type Ctx = ReturnType<typeof setup>

async function call(
  ctx: Ctx,
  method: string,
  path: string,
  body?: unknown,
  headers: Record<string, string> = ADMIN,
) {
  const res = await ctx.app.handle(
    new Request(`http://local${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  )
  const text = await res.text()
  return { status: res.status, headers: res.headers, json: text ? JSON.parse(text) : null }
}

async function createSet(ctx: Ctx, lessonIds: string[], extra: Record<string, unknown> = {}) {
  const res = await call(ctx, 'POST', '/members/admin/lesson-sets', {
    courseId: ctx.nave.id,
    title: 'Nave Contra Asteroides, aulas 1 a 2',
    lessonIds,
    ...extra,
  })
  expect(res.status).toBe(201)
  return res.json.set as LessonSetView
}

describe('conjuntos de aulas: autoria da equipe', () => {
  let ctx: Ctx
  beforeEach(() => {
    ctx = setup()
  })

  test('criar, editar, publicar, arquivar, voltar e apagar o rascunho', async () => {
    const { l1, l2, l3 } = ctx.lessons
    const created = await createSet(ctx, [l2, l1], { meetings: 2, description: '  Duas aulas  ' })
    expect(created.status).toBe('rascunho')
    expect(created.course).toEqual({
      id: ctx.nave.id,
      title: 'Nave Contra Asteroides',
      slug: ctx.nave.slug,
      status: 'published',
    })
    // Na ordem da equipe, cada uma com o número dela no curso.
    expect(created.lessons).toEqual([
      { id: l2, number: 2, title: 'A nave acelera', available: true },
      { id: l1, number: 1, title: 'A nave se move', available: true },
    ])
    expect(created.description).toBe('Duas aulas')
    expect(created.meetings).toBe(2)
    // As habilidades saem da marcação das partes (a mais marcada primeiro).
    expect(created.skills).toEqual(['passos', 'testar'])
    expect(created.issues).toEqual([])
    expect(created.usable).toBe(false)

    const edited = await call(ctx, 'PATCH', `/members/admin/lesson-sets/${created.id}`, {
      title: 'Nave, aulas 1 a 3',
      lessonIds: [l1, l2, l3],
      meetings: null,
    })
    expect(edited.status).toBe(200)
    expect(edited.json.set.title).toBe('Nave, aulas 1 a 3')
    expect(edited.json.set.meetings).toBeNull()
    expect(edited.json.set.lessons.map((l: { number: number }) => l.number)).toEqual([1, 2, 3])

    const published = await call(ctx, 'PATCH', `/members/admin/lesson-sets/${created.id}`, {
      status: 'publicado',
    })
    expect(published.status).toBe(200)
    expect(published.json.set.status).toBe('publicado')
    expect(published.json.set.usable).toBe(true)

    const deleteInUse = await call(ctx, 'DELETE', `/members/admin/lesson-sets/${created.id}`)
    expect(deleteInUse.status).toBe(409)
    expect(deleteInUse.json.error).toEqual({
      code: 'LESSON_SET_STATE',
      message: LESSON_SET_STATE_ISSUES.deleteOnlyDraft,
    })

    const archived = await call(ctx, 'PATCH', `/members/admin/lesson-sets/${created.id}`, {
      status: 'arquivado',
    })
    expect(archived.json.set.status).toBe('arquivado')
    expect(archived.json.set.usable).toBe(false)

    const back = await call(ctx, 'PATCH', `/members/admin/lesson-sets/${created.id}`, {
      status: 'publicado',
    })
    expect(back.json.set.status).toBe('publicado')

    const draft = await createSet(ctx, [l1])
    const removed = await call(ctx, 'DELETE', `/members/admin/lesson-sets/${draft.id}`)
    expect(removed.status).toBe(204)
    expect((await call(ctx, 'GET', `/members/admin/lesson-sets/${draft.id}`)).status).toBe(404)
    const missing = await call(ctx, 'DELETE', `/members/admin/lesson-sets/${draft.id}`)
    expect(missing.json.error).toEqual({
      code: 'LESSON_SET_NOT_FOUND',
      message: 'Não encontramos este conjunto.',
    })
  })

  test('transições recusadas: o publicado não volta a rascunho, o rascunho não se arquiva', async () => {
    const set = await createSet(ctx, [ctx.lessons.l1])
    const archive = await call(ctx, 'PATCH', `/members/admin/lesson-sets/${set.id}`, {
      status: 'arquivado',
    })
    expect(archive.status).toBe(409)
    expect(archive.json.error.message).toBe(LESSON_SET_STATE_ISSUES.archiveOnlyInUse)
    await call(ctx, 'PATCH', `/members/admin/lesson-sets/${set.id}`, { status: 'publicado' })
    const draft = await call(ctx, 'PATCH', `/members/admin/lesson-sets/${set.id}`, {
      status: 'rascunho',
    })
    expect(draft.status).toBe(409)
    expect(draft.json.error.message).toBe(LESSON_SET_STATE_ISSUES.noBackToDraft)
  })

  test('aula de outro curso e curso adulto, para pais, ao vivo ou arquivado são recusados', async () => {
    const otherCourse = await call(ctx, 'POST', '/members/admin/lesson-sets', {
      courseId: ctx.nave.id,
      title: 'Misturado',
      lessonIds: [ctx.lessons.l1, ctx.lessons.chaveLesson],
    })
    expect(otherCourse.status).toBe(400)
    expect(otherCourse.json.error).toEqual({
      code: 'LESSON_SET_INVALID',
      message: LESSON_SET_INPUT_ISSUES.lessonsOfCourse,
    })
    const archivedLesson = await call(ctx, 'POST', '/members/admin/lesson-sets', {
      courseId: ctx.nave.id,
      title: 'Com a antiga',
      lessonIds: [ctx.lessons.archived],
    })
    expect(archivedLesson.json.error.message).toBe(LESSON_SET_INPUT_ISSUES.lessonsOfCourse)
    for (const course of [ctx.adult, ctx.parents, ctx.live, ctx.old]) {
      const res = await call(ctx, 'POST', '/members/admin/lesson-sets', {
        courseId: course.id,
        title: 'Conjunto',
        lessonIds: [ctx.lessons.l1],
      })
      expect(res.status).toBe(400)
      expect(res.json.error).toEqual({
        code: 'LESSON_SET_INVALID',
        message: LESSON_SET_INPUT_ISSUES.course,
      })
    }
    const unknownCourse = await call(ctx, 'POST', '/members/admin/lesson-sets', {
      courseId: randomUUID(),
      title: 'Conjunto',
      lessonIds: [ctx.lessons.l1],
    })
    expect(unknownCourse.json.error.message).toBe(LESSON_SET_INPUT_ISSUES.course)
    const shortTitle = await call(ctx, 'POST', '/members/admin/lesson-sets', {
      courseId: ctx.nave.id,
      title: 'ab',
      lessonIds: [ctx.lessons.l1],
    })
    expect(shortTitle.json.error).toEqual({
      code: 'LESSON_SET_INVALID',
      message: LESSON_SET_INPUT_ISSUES.title,
    })
    const tooMany = await call(ctx, 'POST', '/members/admin/lesson-sets', {
      courseId: ctx.nave.id,
      title: 'Demais',
      lessonIds: Array.from({ length: 13 }, () => randomUUID()),
    })
    expect(tooMany.json.error.message).toBe(LESSON_SET_INPUT_ISSUES.lessons)
    const typo = await call(ctx, 'POST', '/members/admin/lesson-sets', {
      courseId: ctx.nave.id,
      title: 'Conjunto',
      lessonIds: [ctx.lessons.l1],
      meetings: 'dois',
    })
    expect(typo.json.error).toEqual({
      code: 'LESSON_SET_INVALID',
      message: LESSON_SET_INPUT_ISSUES.meetings,
    })
    // Nada foi gravado.
    expect(ctx.content.sets.size).toBe(0)
  })

  test('publicar com aula fora do ar ou com o curso despublicado é recusado', async () => {
    const set = await createSet(ctx, [ctx.lessons.l1, ctx.lessons.l4])
    expect(set.lessons[1]).toEqual({
      id: ctx.lessons.l4,
      number: 4,
      title: 'Em produção',
      available: false,
    })
    expect(set.issues).toEqual(['aula-fora-do-ar'])
    const refused = await call(ctx, 'PATCH', `/members/admin/lesson-sets/${set.id}`, {
      status: 'publicado',
    })
    expect(refused.status).toBe(409)
    expect(refused.json.error).toEqual({
      code: 'LESSON_SET_STATE',
      message: LESSON_SET_STATE_ISSUES.publishNeedsLessons,
    })
    // Tirar a aula fora do ar no mesmo pedido deixa publicar.
    const ok = await call(ctx, 'PATCH', `/members/admin/lesson-sets/${set.id}`, {
      status: 'publicado',
      lessonIds: [ctx.lessons.l1],
    })
    expect(ok.status).toBe(200)
    expect(ok.json.set.usable).toBe(true)

    const other = await createSet(ctx, [ctx.lessons.l2])
    ctx.content.updateCourse(ctx.nave.id, { status: 'draft' })
    const courseOff = await call(ctx, 'PATCH', `/members/admin/lesson-sets/${other.id}`, {
      status: 'publicado',
    })
    expect(courseOff.status).toBe(409)
    expect(courseOff.json.error.message).toBe(LESSON_SET_STATE_ISSUES.publishNeedsLessons)
  })

  test('revisão: a aula de um módulo arquivado conta como fora do ar (aviso e publicar recusado)', async () => {
    const set = await createSet(ctx, [ctx.lessons.l2])
    const lesson = ctx.content.lessons.get(ctx.lessons.l2)
    const module = lesson ? ctx.content.modules.get(lesson.moduleId) : undefined
    if (!module) throw new Error('módulo')
    module.archived = true
    const read = await call(ctx, 'GET', `/members/admin/lesson-sets/${set.id}`)
    expect(read.json.set.issues).toContain('aula-fora-do-ar')
    expect(read.json.set.lessons[0].available).toBe(false)
    expect(read.json.set.usable).toBe(false)
    const refused = await call(ctx, 'PATCH', `/members/admin/lesson-sets/${set.id}`, {
      status: 'publicado',
    })
    expect([refused.status, refused.json.error.code]).toEqual([409, 'LESSON_SET_STATE'])
  })

  test('os avisos e o usável seguem o que acontece com as aulas depois', async () => {
    const set = await createSet(ctx, [ctx.lessons.l1, ctx.lessons.l2])
    await call(ctx, 'PATCH', `/members/admin/lesson-sets/${set.id}`, { status: 'publicado' })
    const read = async () =>
      (await call(ctx, 'GET', `/members/admin/lesson-sets/${set.id}`)).json.set as LessonSetView

    ctx.content.updateLesson(ctx.lessons.l2, { isPublished: false })
    expect((await read()).issues).toEqual(['aula-fora-do-ar'])
    expect((await read()).usable).toBe(false)

    ctx.content.updateLesson(ctx.lessons.l2, { isPublished: true })
    ctx.content.updateCourse(ctx.nave.id, { status: 'archived' })
    expect((await read()).issues).toEqual(['curso-fora-do-ar'])
    ctx.content.updateCourse(ctx.nave.id, { status: 'published' })

    // A aula apagada sai do conjunto (a FK em cascata); sem nenhuma, o aviso é "sem aulas".
    ctx.content.deleteLesson(ctx.lessons.l2)
    expect((await read()).lessons.map((l) => l.id)).toEqual([ctx.lessons.l1])
    expect((await read()).usable).toBe(true)
    ctx.content.deleteLesson(ctx.lessons.l1)
    expect((await read()).issues).toEqual(['sem-aulas'])
    expect((await read()).usable).toBe(false)
  })

  test('os cursos do formulário: Kids, gravados, para crianças, com as aulas na ordem do curso', async () => {
    const res = await call(ctx, 'GET', '/members/admin/lesson-sets/courses')
    expect(res.status).toBe(200)
    const courses = res.json.courses as LessonSetCourseOption[]
    expect(courses.map((c) => c.title)).toEqual(['A Chave do Farol', 'Nave Contra Asteroides'])
    const nave = courses.find((c) => c.id === ctx.nave.id)
    expect(nave?.lessons).toEqual([
      { id: ctx.lessons.l1, number: 1, title: 'A nave se move', available: true },
      { id: ctx.lessons.l2, number: 2, title: 'A nave acelera', available: true },
      { id: ctx.lessons.l3, number: 3, title: 'A nave atira', available: true },
      { id: ctx.lessons.l4, number: 4, title: 'Em produção', available: false },
    ])
  })

  test('a lista filtra por curso e estado; sem o estado, vêm todos', async () => {
    const draft = await createSet(ctx, [ctx.lessons.l1])
    const inUse = await createSet(ctx, [ctx.lessons.l2], { title: 'Outro conjunto' })
    await call(ctx, 'PATCH', `/members/admin/lesson-sets/${inUse.id}`, { status: 'publicado' })
    const all = await call(ctx, 'GET', '/members/admin/lesson-sets')
    expect(all.json.sets.map((s: LessonSetView) => s.id).sort()).toEqual(
      [draft.id, inUse.id].sort(),
    )
    const published = await call(ctx, 'GET', '/members/admin/lesson-sets?status=publicado')
    expect(published.json.sets.map((s: LessonSetView) => s.id)).toEqual([inUse.id])
    const drafts = await call(
      ctx,
      'GET',
      `/members/admin/lesson-sets?courseId=${ctx.nave.id}&status=rascunho`,
    )
    expect(drafts.json.sets.map((s: LessonSetView) => s.id)).toEqual([draft.id])
    const otherCourse = await call(
      ctx,
      'GET',
      `/members/admin/lesson-sets?courseId=${ctx.chave.id}`,
    )
    expect(otherCourse.json.sets).toEqual([])
    const bad = await call(ctx, 'GET', '/members/admin/lesson-sets?status=apagado')
    expect(bad.status).toBe(400)
  })

  test('só a equipe: sem papel 401, papel de aluno 403; sem o token interno 401', async () => {
    const noRole = await call(ctx, 'GET', '/members/admin/lesson-sets', undefined, {
      'x-internal-token': TOKEN,
    })
    expect(noRole.status).toBe(401)
    const member = await call(ctx, 'GET', '/members/admin/lesson-sets', undefined, {
      ...ADMIN,
      'x-auth-user-role': 'member',
    })
    expect(member.status).toBe(403)
    const noToken = await call(ctx, 'GET', '/members/admin/lesson-sets', undefined, {
      ...ADMIN,
      'x-internal-token': 'outro-token-qualquer-x',
    })
    expect(noToken.status).toBe(401)
    const badId = await call(ctx, 'GET', '/members/admin/lesson-sets/nao-e-uuid')
    expect(badId.status).toBe(400)
  })

  test('sem os serviços montados, 424', async () => {
    const { app } = buildApp({ internalToken: TOKEN })
    const res = await app.handle(
      new Request('http://local/members/admin/lesson-sets', { headers: ADMIN }),
    )
    expect(res.status).toBe(424)
    const internal = await app.handle(
      new Request('http://local/members/internal/lesson-sets', { headers: INSTITUTIONS }),
    )
    expect(internal.status).toBe(424)
  })
})

describe('conjuntos de aulas: leituras do institutions', () => {
  let ctx: Ctx
  beforeEach(() => {
    ctx = setup()
  })

  test('a lista interna traz só os usáveis, por curso e nome, sem estado nem avisos', async () => {
    const offline = await createSet(ctx, [ctx.lessons.l1, ctx.lessons.l2], { title: 'Zebra' })
    const usable = await createSet(ctx, [ctx.lessons.l2, ctx.lessons.l1], { title: 'Abelha' })
    await createSet(ctx, [ctx.lessons.l3], { title: 'Só rascunho' })
    const chave = await call(ctx, 'POST', '/members/admin/lesson-sets', {
      courseId: ctx.chave.id,
      title: 'Chave, aula 1',
      lessonIds: [ctx.lessons.chaveLesson],
    })
    for (const id of [offline.id, usable.id, chave.json.set.id])
      await call(ctx, 'PATCH', `/members/admin/lesson-sets/${id}`, { status: 'publicado' })
    ctx.content.updateLesson(ctx.lessons.l1, { archived: true })
    await call(ctx, 'PATCH', `/members/admin/lesson-sets/${usable.id}`, {
      lessonIds: [ctx.lessons.l2],
    })

    const res = await call(ctx, 'GET', '/members/internal/lesson-sets', undefined, INSTITUTIONS)
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    const sets = res.json.sets as LessonSetOption[]
    expect(sets.map((s) => s.title)).toEqual(['Chave, aula 1', 'Abelha'])
    expect(sets[1]).toEqual({
      id: usable.id,
      title: 'Abelha',
      description: null,
      meetings: null,
      course: { id: ctx.nave.id, title: 'Nave Contra Asteroides', slug: ctx.nave.slug },
      lessons: [{ id: ctx.lessons.l2, number: 1, title: 'A nave acelera' }],
      skills: ['passos'],
    })
  })

  test('o GET interno do rascunho e do inexistente dá 404; o arquivado vem sem usar', async () => {
    const draft = await createSet(ctx, [ctx.lessons.l1])
    const draftRes = await call(
      ctx,
      'GET',
      `/members/internal/lesson-sets/${draft.id}`,
      undefined,
      INSTITUTIONS,
    )
    expect(draftRes.status).toBe(404)
    expect(draftRes.json.error.code).toBe('LESSON_SET_NOT_FOUND')
    const missing = await call(
      ctx,
      'GET',
      `/members/internal/lesson-sets/${randomUUID()}`,
      undefined,
      INSTITUTIONS,
    )
    expect(missing.status).toBe(404)

    await call(ctx, 'PATCH', `/members/admin/lesson-sets/${draft.id}`, { status: 'publicado' })
    const published = await call(
      ctx,
      'GET',
      `/members/internal/lesson-sets/${draft.id}`,
      undefined,
      INSTITUTIONS,
    )
    expect(published.status).toBe(200)
    expect(published.headers.get('cache-control')).toBe('private, no-store')
    expect(published.json.usable).toBe(true)
    expect(published.json.set.lessons).toEqual([
      { id: ctx.lessons.l1, number: 1, title: 'A nave se move' },
    ])
    expect(Object.keys(published.json.set).sort()).toEqual(
      ['course', 'description', 'id', 'lessons', 'meetings', 'skills', 'title'].sort(),
    )
    await call(ctx, 'PATCH', `/members/admin/lesson-sets/${draft.id}`, { status: 'arquivado' })
    const archived = await call(
      ctx,
      'GET',
      `/members/internal/lesson-sets/${draft.id}`,
      undefined,
      INSTITUTIONS,
    )
    expect(archived.json.usable).toBe(false)
  })

  test('só o consumidor institutions, com o token interno configurado', async () => {
    const funnel = await call(ctx, 'GET', '/members/internal/lesson-sets', undefined, {
      'x-internal-token': TOKEN,
      'x-consumer-id': 'funnel',
    })
    expect(funnel.status).toBe(403)
    const noToken = await call(ctx, 'GET', '/members/internal/lesson-sets', undefined, {
      'x-consumer-id': 'institutions',
    })
    expect(noToken.status).toBe(401)
    // Sem o token configurado no serviço, ninguém passa (nem em dev).
    const reader = new InMemoryLessonEvidenceReader(ctx.content)
    const { app } = buildApp({ lessonSets: lessonSetsServices(ctx.content, reader) })
    const open = await app.handle(
      new Request('http://local/members/internal/lesson-sets', {
        headers: { 'x-consumer-id': 'institutions' },
      }),
    )
    expect(open.status).toBe(403)
  })
})
