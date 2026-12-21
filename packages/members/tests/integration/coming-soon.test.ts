import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createBlankProjectSnapshot } from '@sistemazero/studio/blank-project'
import {
  buildApp,
  grantLifetime,
  lessonBlockRevisionForTest,
  quizRevisionForTest,
  seedSampleCourse,
} from '../helpers'

/**
 * Bloco "em breve" (aula EM PRODUÇÃO): enquanto ele existe, a aula devolve SÓ o
 * recado — os demais blocos e os anexos não saem do servidor — e a conclusão é
 * barrada. É portão de SERVIDOR de propósito: esconder na UI deixaria o conteúdo
 * inacabado no payload, e o POST /complete seguiria alcançável direto.
 */

const USER = '55555555-5555-5555-5555-555555555555'
const authHeaders = {
  'x-auth-user-id': USER,
  'x-auth-user-name': 'Maria Aluna',
  'content-type': 'application/json',
}
// Prévia editorial no Admin: vê a aula inteira pelo consumidor privado.
const staffHeaders = {
  ...authHeaders,
  'x-auth-user-role': 'staff',
  'x-auth-user-status': 'active',
  'x-consumer-id': 'admin-bff',
}

type App = ReturnType<typeof buildApp>['app']
const readJson = (res: Response): Promise<any> => res.json()

const getLesson = (app: App, slug: string, lessonId: string, headers = authHeaders) =>
  app.handle(
    new Request(`http://localhost/members/courses/${slug}/lessons/${lessonId}`, { headers }),
  )

const complete = (app: App, lessonId: string, headers = authHeaders) =>
  app.handle(
    new Request(`http://localhost/members/lessons/${lessonId}/complete`, {
      method: 'POST',
      headers,
    }),
  )

/** Curso semeado + bloco "em breve" na 1ª aula (que já tem 4 blocos e 1 anexo). */
function seedComingSoon(message?: string) {
  const built = buildApp()
  const seeded = seedSampleCourse(built.courses, 'curso-em-producao')
  grantLifetime(built.entitlements, { userId: USER, courseRef: seeded.slug })
  const [lessonId] = seeded.lessonIds
  built.courses.blocks.push({
    id: randomUUID(),
    lessonId,
    kind: 'coming_soon',
    sortOrder: 9,
    content: { kind: 'coming_soon', ...(message ? { message } : {}) },
  })
  return { ...built, ...seeded, lessonId }
}

describe('Bloco "em breve" (aula em produção)', () => {
  test('aluno recebe SÓ o recado — nenhum outro bloco e nenhum anexo', async () => {
    const { app, slug, lessonId } = seedComingSoon('Chega semana que vem!')

    const res = await getLesson(app, slug, lessonId)
    expect(res.status).toBe(200)
    const lesson = await readJson(res)

    expect(lesson.blocks).toHaveLength(1)
    expect(lesson.blocks[0].kind).toBe('coming_soon')
    expect(lesson.blocks[0].content).toEqual({
      kind: 'coming_soon',
      message: 'Chega semana que vem!',
    })
    expect(lesson.attachments).toEqual([])
    // O conteúdo inacabado não pode viajar no payload. Asserimos o que SÓ este
    // filtro esconde (o markdown, o src do vídeo e o html do embed semeados pelo
    // `seedSampleCourse`) — o `url` do ebook já é removido incondicionalmente pela
    // projeção, então testá-lo passaria com ou sem o filtro.
    const payload = JSON.stringify(lesson)
    expect(payload).not.toContain('# Olá')
    expect(payload).not.toContain('https://y/1')
    expect(payload).not.toContain('<canvas>')
  })

  test('vídeos em preparação compartilham o aviso sem esconder recados distintos nem mudar a prévia', async () => {
    const { app, courses, slug, lessonId } = seedComingSoon('Aula em gravação.')
    for (const [index, message] of [' Aula em gravação. ', 'Pratique na trilha.'].entries()) {
      courses.blocks.push({
        id: randomUUID(),
        lessonId,
        kind: 'coming_soon',
        sortOrder: 10 + index,
        content: { kind: 'coming_soon', message },
      })
    }
    const lesson = await getLesson(app, slug, lessonId).then(readJson)
    expect(lesson.blocks.map((b: { content: { message: string } }) => b.content.message)).toEqual([
      'Aula em gravação.',
      'Pratique na trilha.',
    ])
    expect(lesson.attachments).toEqual([])
    const preview = await getLesson(app, slug, lessonId, staffHeaders).then(readJson)
    expect(preview.blocks.filter((b: { kind: string }) => b.kind === 'coming_soon')).toHaveLength(3)
    expect(preview.attachments).toHaveLength(1)
  })

  test('prévia editorial do Admin vê a aula inteira (blocos + anexos)', async () => {
    const { app, slug, lessonId } = seedComingSoon()

    const lesson = await getLesson(app, slug, lessonId, staffHeaders).then(readJson)
    expect(lesson.blocks.length).toBeGreaterThan(1)
    expect(lesson.blocks.some((b: any) => b.kind === 'coming_soon')).toBe(true)
    expect(lesson.blocks.some((b: any) => b.kind === 'video')).toBe(true)
    expect(lesson.attachments).toHaveLength(1)
  })

  test('aula SEM o bloco segue normal (blocos e anexos intactos)', async () => {
    const { app, courses, entitlements } = buildApp()
    const { slug, lessonIds } = seedSampleCourse(courses, 'curso-normal')
    grantLifetime(entitlements, { userId: USER, courseRef: slug })

    const lesson = await getLesson(app, slug, lessonIds[0]).then(readJson)
    expect(lesson.blocks.length).toBeGreaterThan(1)
    expect(lesson.attachments).toHaveLength(1)
  })

  test('POST /complete → 409 LESSON_COMING_SOON e a aula NÃO fica concluída', async () => {
    const { app, slug, lessonId } = seedComingSoon()

    const res = await complete(app, lessonId)
    expect(res.status).toBe(409)
    expect((await readJson(res)).error.code).toBe('LESSON_COMING_SOON')

    const lesson = await getLesson(app, slug, lessonId).then(readJson)
    expect(lesson.completed).toBe(false)
  })

  test('a equipe também não conclui (o conteúdo ainda não foi visto por ninguém)', async () => {
    const { app, slug, lessonId } = seedComingSoon()

    // A equipe abre a aula em PRÉVIA: lê tudo e não registra conclusão em aula nenhuma (403),
    // antes mesmo de o portão do "em breve" (409 do aluno) ser consultado.
    const res = await complete(app, lessonId, staffHeaders)
    expect(res.status).toBe(403)
    expect((await readJson(res)).error).toEqual({
      code: 'FORBIDDEN',
      message: 'A prévia da equipe não registra conclusão do aluno.',
    })
    expect((await getLesson(app, slug, lessonId, staffHeaders).then(readJson)).completed).toBe(
      false,
    )
    expect((await getLesson(app, slug, lessonId).then(readJson)).completed).toBe(false)
  })

  test('aula JÁ concluída antes do bloco entrar não regride', async () => {
    const { app, courses, entitlements } = buildApp()
    const { slug, lessonIds } = seedSampleCourse(courses, 'curso-ja-feito')
    grantLifetime(entitlements, { userId: USER, courseRef: slug })
    const lessonId = lessonIds[0]

    expect((await complete(app, lessonId)).status).toBe(200)

    // A autora volta a mexer na aula DEPOIS de a criança concluir.
    courses.blocks.push({
      id: randomUUID(),
      lessonId,
      kind: 'coming_soon',
      sortOrder: 9,
      content: { kind: 'coming_soon' },
    })

    // Re-concluir é idempotente (não passa pelos gates) e o estado segue concluído.
    expect((await complete(app, lessonId)).status).toBe(200)
    const lesson = await getLesson(app, slug, lessonId).then(readJson)
    expect(lesson.completed).toBe(true)
  })

  // O portão não pode viver SÓ na projeção da aula: um id de anexo/bloco visto
  // ANTES de o bloco entrar sobrevive na aba aberta, no histórico e num HAR — e
  // essas rotas resolvem o conteúdo direto de `lesson.blocks`/`lesson.attachments`.
  test('resolve do ANEXO de uma aula em breve → 404 (e a equipe ainda resolve)', async () => {
    const { app, courses, slug, lessonId } = seedComingSoon()
    const anexo = courses.attachments.find((a: any) => a.lessonId === lessonId)
    if (!anexo) throw new Error('o curso de exemplo deveria ter um anexo')
    const path = `http://localhost/members/courses/${slug}/lessons/${lessonId}/attachments/${anexo.id}/resolve`

    const res = await app.handle(new Request(path, { headers: authHeaders }))
    expect(res.status).toBe(404)

    // Prévia da equipe: LER o material segue permitido (é como a autora confere a aula).
    const staff = await app.handle(new Request(path, { headers: staffHeaders }))
    expect(staff.status).toBe(200)
    expect((await readJson(staff)).storageRef).toBe(anexo.url)
  })

  test('resolve do E-BOOK de uma aula em breve → 404 (o PDF privado não sai)', async () => {
    const { app, slug, lessonId, ebookBlockId } = seedComingSoon()
    const path = `http://localhost/members/courses/${slug}/lessons/${lessonId}/blocks/${ebookBlockId}/ebook/resolve`

    const res = await app.handle(new Request(path, { headers: authHeaders }))
    expect(res.status).toBe(404)

    // Prévia da equipe: LER o PDF segue permitido (é como a autora confere a aula).
    const staff = await app.handle(new Request(path, { headers: staffHeaders }))
    expect(staff.status).toBe(200)
    expect((await readJson(staff)).storageRef).toContain('r2priv:')
  })

  test('tentativa de QUIZ de uma aula em breve → 404 (o gabarito não vaza nem rende XP)', async () => {
    const { app, courses, lessonId } = seedComingSoon()
    const quizId = randomUUID()
    courses.blocks.push({
      id: quizId,
      lessonId,
      kind: 'quiz',
      sortOrder: 5,
      content: {
        kind: 'quiz',
        questions: [
          {
            id: 'q1',
            prompt: 'Quanto é 1+1?',
            choices: [
              { id: 'a', label: '2' },
              { id: 'b', label: '3' },
            ],
            correctChoiceIds: ['a'],
            explanation: 'GABARITO SECRETO',
          },
        ],
      },
    })

    const res = await app.handle(
      new Request(`http://localhost/members/lessons/${lessonId}/blocks/${quizId}/quiz-attempts`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          operationId: randomUUID(),
          revision: await quizRevisionForTest(app, quizId),
          answers: { q1: ['a'] },
        }),
      }),
    )
    expect(res.status).toBe(404)
    expect(JSON.stringify(await readJson(res))).not.toContain('GABARITO SECRETO')

    // A prévia da equipe não registra tentativas nem aprovação do aluno.
    const staff = await app.handle(
      new Request(`http://localhost/members/lessons/${lessonId}/blocks/${quizId}/quiz-attempts`, {
        method: 'POST',
        headers: staffHeaders,
        body: JSON.stringify({
          operationId: randomUUID(),
          revision: await quizRevisionForTest(app, quizId),
          answers: { q1: ['a'] },
        }),
      }),
    )
    expect(staff.status).toBe(403)
  })

  test('ENTREGA do Estúdio numa aula em breve → 404 (não sobrescreve a entrega boa)', async () => {
    const { app, courses, studioSubmissions, lessonId } = seedComingSoon()
    const studioId = randomUUID()
    const project = (name: string, script: string) => ({
      ...createBlankProjectSnapshot(randomUUID(), 'Projeto da fixture'),
      formatVersion: 2,
      mode: 'blocks',
      name,
      files: { 'index.html': '', 'style.css': '', 'script.js': script },
    })
    courses.blocks.push({
      id: studioId,
      lessonId,
      kind: 'studio',
      sortOrder: 6,
      content: { kind: 'studio', initialProject: project('Jogo', '// ...') as never },
    })
    const submit = (headers: Record<string, string>, body: Record<string, unknown>) =>
      app.handle(
        new Request(
          `http://localhost/members/lessons/${lessonId}/blocks/${studioId}/studio-submission`,
          { method: 'POST', headers, body: JSON.stringify(body) },
        ),
      )
    const command = async (name: string, script: string) => ({
      operationId: randomUUID(),
      revision: await lessonBlockRevisionForTest(app, studioId),
      project: project(name, script),
    })

    const res = await submit(authHeaders, await command('Versão pior', '// regressão'))
    expect(res.status).toBe(404)
    expect((await readJson(res)).error.code).toBe('STUDIO_BLOCK_NOT_FOUND')

    // O corpo antigo (sem o nonce da operação e a revisão do bloco) nem chega ao portão: 400.
    const antigo = await submit(authHeaders, { project: project('Versão pior', '// regressão') })
    expect(antigo.status).toBe(400)

    // Lado da equipe: a prévia não registra entrega (nem numa aula em breve, nem fora dela).
    const staff = await submit(staffHeaders, await command('Conferindo', '// ok'))
    expect(staff.status).toBe(403)
    expect(studioSubmissions.submissions).toEqual([])
  })

  test('payload da VITRINE de uma aula em breve → não elegível (não publica no Mural)', async () => {
    const { app, courses, studioSubmissions, courseId, lessonId } = seedComingSoon()
    const studioId = randomUUID()
    courses.blocks.push({
      id: studioId,
      lessonId,
      kind: 'studio',
      sortOrder: 7,
      content: {
        kind: 'studio',
        initialProject: { formatVersion: 2, name: 'Jogo', files: { 'script.js': '// ...' } },
        showcase: { enabled: true, title: 'TÍTULO AUTORAL', summary: 'RESUMO AUTORAL' },
      },
    })
    // A criança já tinha entregado ANTES de a autora pôr o bloco "em breve" — é o que
    // deixa o payload elegível no caminho normal, e o que torna o vazamento alcançável.
    studioSubmissions.submissions.push({
      id: randomUUID(),
      userId: USER,
      subjectKind: 'learner_profile' as const,
      blockId: studioId,
      lessonId,
      courseId,
      project: { name: 'Jogo', files: { 'script.js': '// ...' } },
      submittedAt: new Date('2026-06-02T00:00:00.000Z'),
    })

    const res = await app.handle(
      new Request(
        `http://localhost/members/lessons/${lessonId}/blocks/${studioId}/showcase-payload`,
        { headers: authHeaders },
      ),
    )
    expect(res.status).toBe(200)
    const payload = await readJson(res)
    expect(payload.eligible).toBe(false)
    // O texto autoral da vitrine não pode sair — é o mesmo service que o HUB
    // revalida no publish, então vazar aqui vira post público no Mural.
    expect(JSON.stringify(payload)).not.toContain('TÍTULO AUTORAL')
    expect(JSON.stringify(payload)).not.toContain('RESUMO AUTORAL')
  })

  test('tirar o bloco devolve a aula ao normal', async () => {
    const { app, courses, slug, lessonId } = seedComingSoon()

    expect((await getLesson(app, slug, lessonId).then(readJson)).blocks).toHaveLength(1)

    courses.blocks = courses.blocks.filter((b: any) => b.kind !== 'coming_soon')

    const lesson = await getLesson(app, slug, lessonId).then(readJson)
    expect(lesson.blocks.length).toBeGreaterThan(1)
    expect(lesson.attachments).toHaveLength(1)
    expect((await complete(app, lessonId)).status).toBe(200)
  })
})
