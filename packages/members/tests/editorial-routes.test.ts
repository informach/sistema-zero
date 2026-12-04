import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { EditorialService } from '../src/application/editorial/editorial.service'
import { EditorialTrackService } from '../src/application/editorial/editorial-track.service'
import { TeachingScope } from '../src/application/editorial/teaching-scope'
import { buildErrorResponse } from '../src/interfaces/http/error-handler'
import { editorialRoutes } from '../src/interfaces/http/routes/editorial.routes'
import { InMemoryEditorialRepository } from './fakes/editorial-in-memory'
import { InMemoryEditorialTrackRepository } from './fakes/editorial-track-in-memory'

/** Rotas da Publicação (melhoria do admin, Lote 8): sessão própria da equipe e nome de quem age. */
const token = 'publicacao-token-interno'
const userId = randomUUID()
const team = (role: string, extra: Record<string, string> = {}): Record<string, string> => ({
  'x-internal-token': token,
  'x-auth-user-id': userId,
  'x-auth-user-role': role,
  'x-auth-user-status': 'active',
  'x-auth-user-name': encodeURIComponent('Júlio Prado'),
  'content-type': 'application/json',
  ...extra,
})

/** Os cursos do professor de teste (o primeiro é dele, o segundo não). */
const MY_COURSE = randomUUID()
const OTHER_COURSE = randomUUID()
const teaching = new TeachingScope({
  coursesOf: async (id) =>
    id === userId
      ? [
          {
            courseId: MY_COURSE,
            title: 'Vilão',
            audience: 'adult',
            status: 'published',
            roles: ['autor'],
          },
        ]
      : [],
})

function app() {
  const repository = new InMemoryEditorialRepository()
  const trackRepository = new InMemoryEditorialTrackRepository()
  const server = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
      set.status = result.status
      return result.body
    })
    .use(
      editorialRoutes({
        editorial: new EditorialService(repository),
        tracks: new EditorialTrackService(trackRepository),
        scope: teaching,
        internalToken: token,
        requireAdminEnabled: true,
      }),
    )
  const call = (method: string, path: string, headers: Record<string, string>, body?: unknown) =>
    server.handle(
      new Request(`http://members.test${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
    )
  return { call, repository, trackRepository }
}

describe('rotas da Publicação', () => {
  test('cria com o nome de quem está na sessão e lista o quadro', async () => {
    const { call } = app()
    const created = await call('POST', '/members/admin/editorial/items', team('staff'), {
      kind: 'atividade',
      title: 'Corrida de regras',
    })
    expect(created.status).toBe(201)
    const item = (await created.json()) as { id: string; createdBy: { name: string } }
    expect(item.createdBy.name).toBe('Júlio Prado')
    const list = await call('GET', '/members/admin/editorial/items', team('staff'))
    expect(((await list.json()) as { items: unknown[] }).items).toHaveLength(1)
    const check = await call(
      'PUT',
      `/members/admin/editorial/items/${item.id}/checks/acessibilidade`,
      team('staff'),
      { done: true, note: null },
    )
    expect(check.status).toBe(200)
  })

  test('sem token interno, em nome de outra pessoa ou sem nome não entra', async () => {
    const { call } = app()
    const { 'x-internal-token': _token, ...semToken } = team('staff')
    expect((await call('GET', '/members/admin/editorial/items', semToken)).status).toBe(401)
    expect(
      (
        await call(
          'GET',
          '/members/admin/editorial/items',
          team('staff', { 'x-auth-impersonator-id': randomUUID() }),
        )
      ).status,
    ).toBe(403)
    const { 'x-auth-user-name': _name, ...semNome } = team('staff')
    expect((await call('GET', '/members/admin/editorial/items', semNome)).status).toBe(401)
    expect((await call('GET', '/members/admin/editorial/items', team('user'))).status).toBe(403)
  })

  test('campo estranho é 400 e item que não existe é 404', async () => {
    const { call } = app()
    const extra = await call('POST', '/members/admin/editorial/items', team('staff'), {
      kind: 'curso',
      title: 'Curso',
      stage: 'publicado',
    })
    expect(extra.status).toBe(400)
    const missing = await call(
      'GET',
      `/members/admin/editorial/items/${randomUUID()}`,
      team('staff'),
    )
    expect(missing.status).toBe(404)
  })

  test('quem faz e quem revisa: a equipe lê, só a administração muda', async () => {
    const { call } = app()
    const targetId = randomUUID()
    const body = {
      targetKind: 'course',
      targetId,
      roles: [{ person: { userId, name: 'Júlio Prado' }, role: 'revisor' }],
    }
    expect((await call('PUT', '/members/admin/content-roles', team('staff'), body)).status).toBe(
      403,
    )
    expect((await call('PUT', '/members/admin/content-roles', team('admin'), body)).status).toBe(
      200,
    )
    const read = await call(
      'GET',
      `/members/admin/content-roles?targetKind=course&targetId=${targetId}`,
      team('staff'),
    )
    expect(((await read.json()) as { roles: unknown[] }).roles).toHaveLength(1)
  })

  test('trilhas: a equipe lê, a administração cria, e a vitrine pede uma conta', async () => {
    const { call, trackRepository } = app()
    const courseId = randomUUID()
    trackRepository.courseList.push({
      id: courseId,
      title: 'Vilão em aliado',
      slug: 'vilao',
      audience: 'adult',
      status: 'published',
    })
    const body = {
      name: 'Primeiros passos',
      objective: 'Ajudar a família a começar com calma.',
      audience: 'adult',
      courseIds: [courseId],
    }
    expect(
      (await call('POST', '/members/admin/editorial/tracks', team('staff'), body)).status,
    ).toBe(403)
    const created = await call('POST', '/members/admin/editorial/tracks', team('admin'), body)
    expect(created.status).toBe(201)
    const track = (await created.json()) as { id: string }
    const stats = await call(
      'GET',
      `/members/admin/editorial/tracks/${track.id}/stats`,
      team('staff'),
    )
    expect(((await stats.json()) as { started: number | null }).started).toBeNull()
    const { 'x-auth-user-id': _id, ...anonymous } = team('user')
    expect((await call('GET', '/members/tracks?audience=adult', anonymous)).status).toBe(401)
    const vitrine = await call('GET', '/members/tracks?audience=adult', team('user'))
    expect(((await vitrine.json()) as { tracks: unknown[] }).tracks).toHaveLength(1)
    expect((await call('GET', '/members/tracks?audience=todos', team('user'))).status).toBe(400)
    // A sessão da criança lê só as trilhas do Kids.
    const crianca = team('user', { 'x-auth-kids-context': 'student' })
    expect((await call('GET', '/members/tracks?audience=adult', crianca)).status).toBe(403)
    expect((await call('GET', '/members/tracks?audience=kids', crianca)).status).toBe(200)
  })

  test('o professor lê e trabalha só os itens dos cursos dele; criar e as trilhas são da equipe', async () => {
    const { call } = app()
    const create = (target: unknown, title: string) =>
      call('POST', '/members/admin/editorial/items', team('admin'), {
        kind: 'curso',
        title,
        target,
      })
    const mine = (await (
      await create({ kind: 'course', id: MY_COURSE, parentId: null }, 'Meu curso')
    ).json()) as { id: string }
    const other = (await (
      await create({ kind: 'course', id: OTHER_COURSE, parentId: null }, 'Outro curso')
    ).json()) as { id: string }
    const list = await call('GET', '/members/admin/editorial/items', team('professor'))
    expect(list.status).toBe(200)
    expect(
      ((await list.json()) as { items: { id: string }[] }).items.map((item) => item.id),
    ).toEqual([mine.id])
    expect(
      (await call('GET', `/members/admin/editorial/items/${mine.id}`, team('professor'))).status,
    ).toBe(200)
    // O item de outro curso nem aparece: 404, como se não existisse.
    expect(
      (await call('GET', `/members/admin/editorial/items/${other.id}`, team('professor'))).status,
    ).toBe(404)
    expect(
      (
        await call(
          'PUT',
          `/members/admin/editorial/items/${other.id}/checks/acessibilidade`,
          team('professor'),
          {
            done: true,
            note: null,
          },
        )
      ).status,
    ).toBe(404)
    expect(
      (
        await call('POST', '/members/admin/editorial/items', team('professor'), {
          kind: 'curso',
          title: 'Novo',
        })
      ).status,
    ).toBe(403)
    expect((await call('GET', '/members/admin/editorial/tracks', team('professor'))).status).toBe(
      403,
    )
    expect(
      (
        await call(
          'GET',
          `/members/admin/content-roles?targetKind=course&targetId=${OTHER_COURSE}`,
          team('professor'),
        )
      ).status,
    ).toBe(403)
    expect(
      (
        await call(
          'GET',
          `/members/admin/content-roles?targetKind=course&targetId=${MY_COURSE}`,
          team('professor'),
        )
      ).status,
    ).toBe(200)
    // A conta de cliente continua de fora.
    expect((await call('GET', '/members/admin/editorial/items', team('customer'))).status).toBe(403)
  })

  test('o professor muda etapa, prazo e nota; quem faz, quem revisa, o conteúdo e publicar são da equipe', async () => {
    const { call } = app()
    const created = (await (
      await call('POST', '/members/admin/editorial/items', team('admin'), {
        kind: 'curso',
        title: 'Meu curso',
        target: { kind: 'course', id: MY_COURSE, parentId: null },
      })
    ).json()) as { id: string; version: number }
    const patch = (body: Record<string, unknown>) =>
      call('PATCH', `/members/admin/editorial/items/${created.id}`, team('professor'), {
        version: created.version,
        ...body,
      })
    expect((await patch({ author: { userId: randomUUID(), name: 'Outro' } })).status).toBe(403)
    expect((await patch({ reviewer: null })).status).toBe(403)
    expect((await patch({ target: null })).status).toBe(403)
    expect((await patch({ title: 'Outro título' })).status).toBe(403)
    expect((await patch({ stage: 'publicado' })).status).toBe(403)
    const ok = await patch({ stage: 'producao', notes: 'Gravando o vídeo' })
    expect(ok.status).toBe(200)
    expect(((await ok.json()) as { stage: string }).stage).toBe('producao')
  })
})
