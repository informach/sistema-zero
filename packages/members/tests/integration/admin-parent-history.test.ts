import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ConversationPageSchema,
  ConversationReceiptSchema,
  ConversationViewSchema,
} from '@sistemazero/core/conversations'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { defaultLessonSection } from '@sistemazero/core/learning'
import { REGULAR_SESSION_HEADER } from '@sistemazero/core/security'
import { z } from 'zod'
import { ListMemberCertificatesService } from '../../src/application/list-member-certificates/list-member-certificates.service'
import { ListMemberRatingsService } from '../../src/application/list-member-ratings/list-member-ratings.service'
import { buildApp, grantLifetime, seedSampleCourse } from '../helpers'

const ACCOUNT = 'a0000000-0000-4000-8000-000000000001'
const CHILD = 'b0000000-0000-4000-8000-000000000002'

describe('históricos do responsável no Time', () => {
  test('o histórico completo conserva certificados de cursos removidos sem atribuir um público inventado', async () => {
    const env = buildApp()
    const id = randomUUID()
    env.certificates.rows.push({
      id,
      userId: ACCOUNT,
      accountId: ACCOUNT,
      courseId: randomUUID(),
      courseRef: 'curso-removido',
      serial: randomUUID(),
      studentName: 'Responsável',
      courseTitle: 'Curso que saiu do catálogo',
      completedAt: new Date(),
      issuedAt: new Date(),
      revokedAt: null,
      workloadHours: null,
    })
    const legacy = new ListMemberCertificatesService(env.certificates, env.courses)
    expect(
      (await legacy.execute(ACCOUNT, { audience: 'kids', learner: 'parents' })).certificates,
    ).toEqual([])
    expect((await legacy.execute(ACCOUNT)).certificates).toEqual([
      expect.objectContaining({ id, courseRef: 'curso-removido' }),
    ])
    expect((await legacy.execute(CHILD)).certificates).toEqual([])
    // A rota sem namespace foi retirada; as projeções acima são somente regressão histórica.
    const old = await env.app.handle(
      new Request(`http://localhost/members/admin/members/${ACCOUNT}/certificates`),
    )
    expect(old.status).toBe(404)
  })
  test('certificados e avaliações separam cursos para pais e cursos adultos na mesma conta', async () => {
    const env = buildApp()
    const parent = seedSampleCourse(env.courses, 'pais-historico', 'published', 'kids')
    const parentCourse = env.courses.courses.find((c) => c.id === parent.courseId)
    if (!parentCourse) throw new Error('Curso para pais ausente')
    parentCourse.learner = 'parents'
    const adult = seedSampleCourse(env.courses, 'adulto-historico', 'published', 'adult')
    const child = seedSampleCourse(env.courses, 'crianca-historico', 'published', 'kids')
    for (const [course, userId] of [
      [parent, ACCOUNT],
      [adult, ACCOUNT],
      [child, CHILD],
    ] as const) {
      env.certificates.rows.push({
        id: randomUUID(),
        userId,
        accountId: ACCOUNT,
        courseId: course.courseId,
        courseRef: course.slug,
        serial: randomUUID(),
        studentName: userId,
        courseTitle: course.slug,
        completedAt: new Date(),
        issuedAt: new Date(),
        revokedAt: null,
        workloadHours: null,
      })
      await env.ratings.upsert(
        userId,
        course.courseId,
        { ratingHalf: 8, comment: null, feedbackAnswers: null },
        new Date(),
      )
    }
    const read = async (userId: string, kind: string, scope: string) => {
      const query = new URLSearchParams(scope)
      const filter = {
        ...(query.get('audience') ? { audience: query.get('audience') as 'kids' | 'adult' } : {}),
        ...(query.get('learner') ? { learner: query.get('learner') as 'child' | 'parents' } : {}),
      }
      const body: Record<string, { courseRef: string | null; courseId?: string }[]> =
        kind === 'ratings'
          ? await new ListMemberRatingsService(env.ratings, env.courses).execute(userId, filter)
          : await new ListMemberCertificatesService(env.certificates, env.courses).execute(
              userId,
              filter,
            )
      const rows = body[kind]
      if (!rows) throw new Error('Resposta sem histórico')
      return rows.map((row) => (kind === 'ratings' ? row.courseId : row.courseRef))
    }
    for (const kind of ['certificates', 'ratings']) {
      const key = (course: typeof parent) => (kind === 'ratings' ? course.courseId : course.slug)
      expect(await read(ACCOUNT, kind, '?audience=kids&learner=parents')).toEqual([key(parent)])
      expect(await read(ACCOUNT, kind, '?audience=adult&learner=child')).toEqual([key(adult)])
      expect(await read(CHILD, kind, '?audience=kids&learner=child')).toEqual([key(child)])
      expect(await read(CHILD, kind, '?audience=kids&learner=parents')).toEqual([])
      expect((await read(ACCOUNT, kind, '')).sort()).toEqual([key(adult), key(parent)].sort())
    }
  })

  test('a conversa do responsável no Kids pertence ao adulto e não admite o acesso financeiro do filho', async () => {
    const token = 'parent-history-native',
      env = buildApp({ internalToken: token }),
      parentHeaders = {
        'content-type': 'application/json',
        'x-internal-token': token,
        'x-auth-user-id': ACCOUNT,
        'x-auth-user-status': 'active',
        'x-auth-kids-context': 'parent',
        'x-auth-kids-session-id': randomUUID(),
      },
      staffHeaders = {
        'content-type': 'application/json',
        'x-internal-token': token,
        'x-auth-user-id': '99999999-9999-4999-8999-999999999999',
        'x-auth-user-role': 'staff',
        'x-auth-user-status': 'active',
        [REGULAR_SESSION_HEADER]: randomUUID(),
      },
      list = () =>
        env.app.handle(
          new Request('http://localhost/members/teacher-threads?audience=kids', {
            headers: parentHeaders,
          }),
        )
    // A equipe não cria um destinatário adulto a partir do antigo par userId/accountId.
    const old = await env.app.handle(
      new Request('http://localhost/members/admin/teacher-threads', {
        method: 'POST',
        headers: staffHeaders,
        body: JSON.stringify({
          userId: ACCOUNT,
          accountId: ACCOUNT,
          audience: 'kids',
          contextType: 'general',
          title: 'Seu curso para pais',
          body: 'Pode continuar de onde parou.',
        }),
      }),
    )
    expect(old.status).toBe(400)
    const arbitraryAdult = await env.app.handle(
      new Request('http://localhost/members/admin/teacher-threads', {
        method: 'POST',
        headers: staffHeaders,
        body: JSON.stringify({
          id: randomUUID(),
          subject: { kind: 'adult_account', accountId: ACCOUNT },
          contextType: 'general',
          contextRef: null,
          courseId: null,
          lessonId: null,
          title: 'Seu curso para pais',
          body: 'Pode continuar de onde parou.',
        }),
      }),
    )
    expect(arbitraryAdult.status).toBe(404)
    const empty = await list()
    expect(empty.status).toBe(200)
    expect(ConversationPageSchema.parse(await empty.json()).threads).toEqual([])

    const seeded = seedSampleCourse(env.courses, 'pais-recados', 'published', 'kids'),
      course = env.courses.courses.find((item) => item.id === seeded.courseId)
    if (!course) throw new Error('Curso para pais ausente')
    course.learner = 'parents'
    grantLifetime(env.entitlements, { userId: ACCOUNT, courseRef: seeded.slug })
    const lessonId = seeded.lessonIds[0],
      section = defaultLessonSection(
        randomUUID(),
        'Minha dúvida',
        env.courses.blocks.filter((block) => block.lessonId === lessonId).map((block) => block.id),
      )
    env.learningRepository.structures.set(lessonId, { revision: randomUUID(), sections: [section] })
    // Sessão parental própria; nenhuma sessão Study ou identidade infantil é fabricada.
    const opened = await env.app.handle(
      new Request(`http://localhost/members/lessons/${lessonId}/section-help`, {
        method: 'POST',
        headers: parentHeaders,
        body: JSON.stringify({
          requestId: randomUUID(),
          sectionId: section.id,
          body: 'Como continuo?',
        }),
      }),
    )
    expect(opened.status).toBe(200)
    const { threadId } = z
        .strictObject({ threadId: IdentityUuidSchema })
        .parse(await opened.json()),
      replied = await env.app.handle(
        new Request(`http://localhost/members/admin/teacher-threads/${threadId}/messages`, {
          method: 'POST',
          headers: staffHeaders,
          body: JSON.stringify({ id: randomUUID(), body: 'Pode continuar de onde parou.' }),
        }),
      )
    expect(replied.status).toBe(200)
    expect(ConversationReceiptSchema.parse(await replied.json()).conversationId).toBe(threadId)
    const listed = await list()
    expect(listed.status).toBe(200)
    const page = ConversationPageSchema.parse(await listed.json())
    expect(page.threads.map((thread) => thread.id)).toEqual([threadId])
    expect(page.threads[0]?.subject).toEqual({ kind: 'adult_account', accountId: ACCOUNT })
    const read = await env.app.handle(
      new Request(`http://localhost/members/teacher-threads/${threadId}?audience=kids`, {
        headers: parentHeaders,
      }),
    )
    expect(read.status).toBe(200)
    const conversation = ConversationViewSchema.parse(await read.json())
    expect(conversation.subject).toEqual({ kind: 'adult_account', accountId: ACCOUNT })
    expect(conversation.audience).toBe('kids')
    expect(conversation.messages.map((message) => [message.authorRole, message.body])).toEqual([
      ['student', 'Como continuo?'],
      ['teacher', 'Pode continuar de onde parou.'],
    ])
    // O antigo vínculo financeiro não autoriza a criança nem adota a conversa do adulto.
    const childHeaders = {
      'x-internal-token': token,
      'x-auth-user-id': CHILD,
      'x-auth-user-status': 'active',
      'x-auth-kids-context': 'student',
      'x-auth-account-id': ACCOUNT,
      'x-auth-kids-session-id': '',
    }
    for (const path of ['teacher-threads', `teacher-threads/${threadId}`]) {
      const denied = await env.app.handle(
        new Request(`http://localhost/members/${path}?audience=kids`, {
          headers: childHeaders,
        }),
      )
      expect(denied.status).toBe(401)
      expect(await denied.text()).not.toContain('Pode continuar de onde parou.')
    }
    expect(env.teacherThreadsRepo.messages).toHaveLength(0)
  })
})
