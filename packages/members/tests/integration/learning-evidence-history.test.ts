import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { buildApp, seedSampleCourse } from '../helpers'

// O histórico completo agora pertence à conversa factual, testada no armazenamento nativo.
// A sessão global da equipe não reabilita a consulta antiga por UUID sem namespace.
test('rotas antigas por userId/accountId não expõem evidências mesmo para admin', async () => {
  const env = buildApp(),
    course = seedSampleCourse(env.courses),
    lessonId = course.lessonIds[0]
  if (!lessonId) throw new Error('Missing fixture lesson')
  const query = new URLSearchParams({ userId: randomUUID(), accountId: randomUUID() })
  const headers = {
    'x-auth-user-id': randomUUID(),
    'x-auth-user-role': 'admin',
    'x-auth-user-status': 'active',
  }
  for (const path of [
    'learning-report',
    'learning-evidence',
    `learning-evidence/${randomUUID()}`,
  ]) {
    const response = await env.app.handle(
      new Request(`http://localhost/members/admin/lessons/${lessonId}/${path}?${query}`, {
        headers,
      }),
    )
    expect(response.status).toBe(404)
  }
})
