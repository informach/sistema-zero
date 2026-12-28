import { describe, expect, test } from 'bun:test'
import { liveUpstreamPath } from '../src/lib/live-route-policy'

const id = 'da43dd41-73c1-4aeb-9a0c-557b11213687'
describe('live BFF allowlist', () => {
  test('só a sala docente lê a aula publicada do próprio encontro', () => {
    const path = ['sessions', id, 'published-lesson']
    expect(liveUpstreamPath('teacher', 'GET', path)).toBe(
      `/members/live/sessions/${id}/published-lesson`,
    )
    for (const scope of ['learner', 'parent', 'school', 'admin'] as const)
      expect(liveUpstreamPath(scope, 'GET', path)).toBeNull()
    expect(liveUpstreamPath('teacher', 'POST', path)).toBeNull()
    expect(liveUpstreamPath('teacher', 'GET', [...path, id])).toBeNull()
  })
  test('runtime is a workspace operation for learners and teachers, never parents or configuration', () => {
    for (const scope of ['learner', 'teacher'] as const)
      expect(liveUpstreamPath(scope, 'POST', ['workspaces', id, 'runtime'])).toBe(
        `/members/live/workspaces/${id}/runtime`,
      )
    for (const scope of ['parent', 'admin'] as const)
      expect(liveUpstreamPath(scope, 'POST', ['workspaces', id, 'runtime'])).toBeNull()
    expect(liveUpstreamPath('learner', 'GET', ['workspaces', id, 'runtime'])).toBeNull()
  })
  test('separates learner, teacher, parent and configuration', () => {
    expect(liveUpstreamPath('learner', 'POST', ['sessions', id, 'control'])).toBeNull()
    expect(liveUpstreamPath('teacher', 'POST', ['sessions', id, 'control'])).toBe(
      `/members/live/sessions/${id}/control`,
    )
    expect(liveUpstreamPath('parent', 'GET', ['enrollments'])).toBe(
      '/members/parents/live/enrollments',
    )
    expect(liveUpstreamPath('parent', 'POST', ['enrollments', id, 'recording-consent'])).toBe(
      `/members/parents/live/enrollments/${id}/recording-consent`,
    )
    expect(liveUpstreamPath('parent', 'GET', ['enrollments', id, 'recording-consent'])).toBeNull()
    // Item 10: o projeto de casa, só pelo responsável (lista e aceite).
    for (const method of ['GET', 'POST'] as const)
      expect(liveUpstreamPath('parent', method, ['enrollments', id, 'home-copy'])).toBe(
        `/members/parents/live/enrollments/${id}/home-copy`,
      )
    expect(liveUpstreamPath('learner', 'GET', ['enrollments', id, 'home-copy'])).toBeNull()
    expect(liveUpstreamPath('teacher', 'GET', ['enrollments', id, 'home-copy'])).toBeNull()
    expect(liveUpstreamPath('learner', 'POST', ['enrollments', id, 'recording-consent'])).toBeNull()
    expect(liveUpstreamPath('parent', 'POST', ['sessions', id, 'join'])).toBeNull()
    // Turma exclusiva: os lugares do comprador e o convite da família, só pelo responsável.
    expect(liveUpstreamPath('parent', 'GET', ['groups'])).toBe('/members/parents/live/groups')
    expect(liveUpstreamPath('parent', 'POST', ['groups', id, 'slots', id, 'invite'])).toBe(
      `/members/parents/live/groups/${id}/slots/${id}/invite`,
    )
    expect(liveUpstreamPath('parent', 'POST', ['groups', id, 'slots', id, 'delete'])).toBeNull()
    expect(liveUpstreamPath('parent', 'POST', ['invitations', 'accept'])).toBe(
      '/members/parents/live/invitations/accept',
    )
    expect(liveUpstreamPath('parent', 'GET', ['invitations', 'accept'])).toBeNull()
    expect(liveUpstreamPath('learner', 'POST', ['invitations', 'accept'])).toBeNull()
    expect(liveUpstreamPath('admin', 'POST', ['programs'])).toBe('/members/admin/live/programs')
    expect(liveUpstreamPath('learner', 'POST', ['programs'])).toBeNull()
    expect(liveUpstreamPath('learner', 'GET', ['sessions', id, 'demonstration'])).toBeNull()
    expect(liveUpstreamPath('teacher', 'GET', ['sessions', id, 'demonstration'])).toBe(
      `/members/live/sessions/${id}/demonstration`,
    )
    // As atividades das etapas do roteiro antigo saíram da sala (14/10/2026): as partes da aula
    // passam pelas rotas de aula de sempre.
    expect(liveUpstreamPath('teacher', 'GET', ['sessions', id, 'learning-preview'])).toBeNull()
    expect(
      liveUpstreamPath('learner', 'POST', ['sessions', id, 'blocks', id, 'learning-attempts']),
    ).toBeNull()
  })
  test('cursos ao vivo: a aula pela rota de sempre, o projeto do bloco e as anotações', () => {
    // A sala da criança lê a aula do encontro pela rota de aula de sempre (só leitura).
    expect(
      liveUpstreamPath('learner', 'GET', ['courses', 'corre-dino-ao-vivo', 'lessons', id]),
    ).toBe(`/members/courses/corre-dino-ao-vivo/lessons/${id}`)
    expect(
      liveUpstreamPath('learner', 'POST', ['courses', 'corre-dino-ao-vivo', 'lessons', id]),
    ).toBeNull()
    expect(liveUpstreamPath('learner', 'GET', ['courses', 'Slug', 'lessons', id])).toBeNull()
    expect(liveUpstreamPath('learner', 'GET', ['courses', 'slug', 'lessons', 'x'])).toBeNull()
    expect(liveUpstreamPath('teacher', 'GET', ['courses', 'slug', 'lessons', id])).toBeNull()
    expect(liveUpstreamPath('parent', 'GET', ['courses', 'slug', 'lessons', id])).toBeNull()
    // O projeto ao vivo do bloco (a consulta leva `sessionId` e `blockId`).
    expect(liveUpstreamPath('learner', 'GET', ['workspaces'])).toBe('/members/live/workspaces')
    expect(liveUpstreamPath('teacher', 'GET', ['workspaces'])).toBe('/members/live/workspaces')
    // As anotações da professora: só pelo BFF do Admin.
    expect(liveUpstreamPath('admin', 'GET', ['lessons', id, 'teacher-notes'])).toBe(
      `/members/admin/live/lessons/${id}/teacher-notes`,
    )
    expect(liveUpstreamPath('learner', 'GET', ['lessons', id, 'teacher-notes'])).toBeNull()
    expect(liveUpstreamPath('teacher', 'GET', ['lessons', id, 'teacher-notes'])).toBeNull()
  })
  test('rejects path traversal, unknown endpoints and generic SFU operations', () => {
    for (const path of [
      ['..', 'admin'],
      ['sessions', `${id}?role=admin`],
      ['sessions', '%2e%2e', 'join'],
      ['occurrences', id, 'media', 'sessions'],
      ['sessions', 'wrong', 'join'],
    ])
      expect(liveUpstreamPath('teacher', 'POST', path)).toBeNull()
    expect(liveUpstreamPath('learner', 'DELETE', ['sessions', id])).toBeNull()
  })
  test('allows only explicit workspace writes and signed asset resolutions', () => {
    expect(liveUpstreamPath('learner', 'POST', ['workspaces', id, 'commits'])).toBe(
      `/members/live/workspaces/${id}/commits`,
    )
    expect(liveUpstreamPath('learner', 'POST', ['workspaces', id, 'assistance'])).toBeNull()
    expect(liveUpstreamPath('learner', 'GET', ['sessions', id, 'materials', id, 'download'])).toBe(
      `/members/live/sessions/${id}/materials/${id}/download`,
    )
  })
  test('E-9: a educadora do app Escola conduz e ajuda pelas rotas da escola, e só por elas', () => {
    expect(liveUpstreamPath('school', 'POST', ['sessions', id, 'control'])).toBe(
      `/members/live/sessions/${id}/control`,
    )
    expect(liveUpstreamPath('school', 'POST', ['school', 'workspaces', id, 'assistance'])).toBe(
      `/members/live/school/workspaces/${id}/assistance`,
    )
    // A ajuda da equipe interna (Admin) não passa por aqui; a criança não conduz nem ajuda.
    expect(liveUpstreamPath('school', 'POST', ['workspaces', id, 'assistance'])).toBeNull()
    expect(
      liveUpstreamPath('learner', 'POST', ['school', 'workspaces', id, 'assistance']),
    ).toBeNull()
    expect(liveUpstreamPath('learner', 'POST', ['sessions', id, 'control'])).toBeNull()
  })
})
