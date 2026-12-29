import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type {
  SchoolWallHubCount,
  SchoolWallHubCounts,
  SchoolWallHubDecide,
  SchoolWallHubPage,
  SchoolWallHubPost,
  SchoolWallHubQuery,
  SchoolWallHubSubmit,
  SchoolWallHubWithdraw,
} from '@sistemazero/core/institutions'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { SchoolWallService } from '../../src/application/institution-walls/school-wall.service'
import {
  SchoolWallAlreadyDecidedError,
  SchoolWallPostNotFoundError,
  type SchoolWallRepository,
  SchoolWallSourceChangedError,
} from '../../src/domain/space/school-wall'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { schoolWallRoutes } from '../../src/interfaces/http/routes/school-wall.routes'

const TOKEN = 'token-interno-de-teste-1234'
const FP = `v2:${'a'.repeat(64)}`
const OTHER_FP = `v2:${'b'.repeat(64)}`
const SCHOOL = randomUUID()
const OTHER_SCHOOL = randomUUID()
const ANA = randomUUID()
const BRUNO = randomUUID()
const CLASS = randomUUID()
const LESSON = randomUUID()
const BLOCK = randomUUID()
const TEACHER = randomUUID()

/** O repositório em memória com as mesmas regras do SQL (a prova do SQL é a de banco). */
class MemoryWalls implements SchoolWallRepository {
  posts: SchoolWallHubPost[] = []
  queries: SchoolWallHubQuery[] = []
  async submit(input: SchoolWallHubSubmit & { id: string; now: Date }) {
    const live = this.posts.find(
      (p) =>
        p.institutionId === input.institutionId &&
        p.profileId === input.profileId &&
        p.blockId === input.blockId &&
        (p.status === 'esperando' || p.status === 'aprovado'),
    )
    if (
      live &&
      live.revision === input.revision &&
      live.contentFingerprint === input.contentFingerprint
    )
      return { post: live, created: false }
    if (live) live.status = 'substituido'
    const at = input.now.toISOString()
    const post: SchoolWallHubPost = {
      id: input.id,
      institutionId: input.institutionId,
      profileId: input.profileId,
      classId: input.classId,
      lessonId: input.lessonId,
      blockId: input.blockId,
      revision: input.revision,
      contentFingerprint: input.contentFingerprint,
      title: input.title,
      status: 'esperando',
      reason: null,
      decidedByAccountId: null,
      decidedRole: null,
      decidedAt: null,
      createdAt: at,
      updatedAt: at,
    }
    this.posts.push(post)
    return { post, created: true }
  }
  async query(input: SchoolWallHubQuery): Promise<SchoolWallHubPage> {
    this.queries.push(structuredClone(input))
    return {
      items: this.posts.filter(
        (p) =>
          p.institutionId === input.institutionId &&
          input.authors.includes(p.profileId) &&
          input.statuses.includes(p.status) &&
          (!input.postId || p.id === input.postId),
      ),
      nextCursor: null,
    }
  }
  async count(input: SchoolWallHubCount): Promise<SchoolWallHubCounts> {
    const counts = new Map<string, number>()
    for (const p of this.posts)
      if (
        p.institutionId === input.institutionId &&
        input.authors.includes(p.profileId) &&
        input.statuses.includes(p.status)
      )
        counts.set(p.profileId, (counts.get(p.profileId) ?? 0) + 1)
    return { counts: [...counts].map(([profileId, count]) => ({ profileId, count })) }
  }
  async decide(input: SchoolWallHubDecide & { now: Date }) {
    const post = this.posts.find(
      (p) => p.id === input.postId && p.institutionId === input.institutionId,
    )
    if (!post || !input.authors.includes(post.profileId)) throw new SchoolWallPostNotFoundError()
    if (post.status !== 'esperando') throw new SchoolWallAlreadyDecidedError()
    if (post.revision !== input.revision || post.contentFingerprint !== input.contentFingerprint)
      throw new SchoolWallSourceChangedError()
    post.status = input.decision === 'aprovar' ? 'aprovado' : 'recusado'
    post.reason = input.reason
    post.decidedByAccountId = input.actor.accountId
    post.decidedRole = input.actor.role
    post.decidedAt = input.now.toISOString()
    return post
  }
  async withdraw(input: SchoolWallHubWithdraw & { now: Date }) {
    const post = this.posts.find((p) => p.id === input.postId && p.profileId === input.profileId)
    if (!post) throw new SchoolWallPostNotFoundError()
    post.status = 'cancelado'
    return post
  }
}

function app(repo = new MemoryWalls()) {
  const logger = createLogger({ level: 'error', pretty: false })
  const server = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const { status, body } = buildErrorResponse({ code, error, logger })
      set.status = status
      return body
    })
    .use(
      schoolWallRoutes({
        walls: new SchoolWallService(repo, () => new Date('2026-12-06T12:00:00Z'), randomUUID),
        internalToken: TOKEN,
      }),
    )
  return { server, repo }
}

function call(
  server: ReturnType<typeof app>['server'],
  path: string,
  body: unknown,
  headers: Record<string, string> = {},
) {
  return server.handle(
    new Request(`http://localhost/hub/internal/school-wall/${path}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-internal-token': TOKEN,
        'x-consumer-id': 'institutions',
        ...headers,
      },
      body: JSON.stringify(body),
    }),
  )
}

const submit = {
  institutionId: SCHOOL,
  profileId: ANA,
  classId: CLASS,
  lessonId: LESSON,
  blockId: BLOCK,
  revision: 3,
  contentFingerprint: FP,
  title: '  O farol   que pisca ',
  requestId: randomUUID(),
}

describe('C4: as rotas internas do mural da escola no hub', () => {
  test('só o serviço das escolas chega, sem nenhuma identidade de pessoa', async () => {
    const { server } = app()
    expect((await call(server, 'submit', submit, { 'x-internal-token': 'outro' })).status).toBe(401)
    expect((await call(server, 'submit', submit, { 'x-consumer-id': 'members' })).status).toBe(403)
    expect((await call(server, 'submit', submit, { 'x-auth-user-id': ANA })).status).toBe(403)
    expect((await call(server, 'submit', submit, { authorization: 'Bearer x' })).status).toBe(403)
  })

  test('o envio, a repetição e a versão nova que substitui', async () => {
    const { server, repo } = app()
    const first = await call(server, 'submit', submit)
    expect(first.status).toBe(201)
    const body = (await first.json()) as { post: SchoolWallHubPost; created: boolean }
    expect(body.post.title).toBe('O farol que pisca')
    expect(body.post.status).toBe('esperando')
    // A mesma versão ainda viva: o mesmo envio.
    expect((await call(server, 'submit', { ...submit, requestId: randomUUID() })).status).toBe(200)
    // Outra versão: o envio anterior vira substituído.
    const next = await call(server, 'submit', {
      ...submit,
      requestId: randomUUID(),
      revision: 4,
      contentFingerprint: OTHER_FP,
    })
    expect(next.status).toBe(201)
    expect(repo.posts.map((p) => p.status)).toEqual(['substituido', 'esperando'])
    // Corpo torto: 400 (a criança não escreve o título, mas ele precisa existir).
    expect((await call(server, 'submit', { ...submit, title: '   ' })).status).toBe(400)
    expect((await call(server, 'submit', { ...submit, contentFingerprint: 'v2:x' })).status).toBe(
      400,
    )
    expect((await call(server, 'submit', { ...submit, extra: true })).status).toBe(400)
  })

  test('a consulta só devolve os autores que a autoridade mandou', async () => {
    const { server } = app()
    await call(server, 'submit', submit)
    await call(server, 'submit', { ...submit, profileId: BRUNO, requestId: randomUUID() })
    const page = (await (
      await call(server, 'query', {
        institutionId: SCHOOL,
        authors: [BRUNO],
        statuses: ['esperando'],
        limit: 10,
      })
    ).json()) as { items: SchoolWallHubPost[] }
    expect(page.items.map((p) => p.profileId)).toEqual([BRUNO])
    const other = (await (
      await call(server, 'query', {
        institutionId: OTHER_SCHOOL,
        authors: [ANA, BRUNO],
        statuses: ['esperando'],
        limit: 10,
      })
    ).json()) as { items: SchoolWallHubPost[] }
    expect(other.items.length).toBe(0)
    expect(
      (await call(server, 'query', { institutionId: SCHOOL, authors: [], statuses: [], limit: 1 }))
        .status,
    ).toBe(400)
  })

  test('revisão do C4: o cursor torto é 400, nunca "sem cursor"; o bom e o "só o mais novo" passam', async () => {
    const { server, repo } = app()
    const base = { institutionId: SCHOOL, authors: [ANA], statuses: ['recusado'], limit: 10 }
    for (const cursor of [
      'torto',
      `2026-12-06T12:00:00Z|${randomUUID()}`,
      '2026-12-06T12:00:00.123456Z|nao-e-uuid',
      `2026-12-06T12:00:00.123456Z|${randomUUID().toUpperCase()}`,
    ]) {
      const refused = await call(server, 'query', { ...base, cursor })
      expect(refused.status).toBe(400)
      expect(((await refused.json()) as { error: { code: string } }).error.code).toBe(
        'VALIDATION_ERROR',
      )
    }
    expect(repo.queries.length).toBe(0)
    const cursor = `2026-12-06T12:00:00.123456Z|${randomUUID()}`
    expect((await call(server, 'query', { ...base, cursor, latestPerGame: true })).status).toBe(200)
    expect(repo.queries.at(-1)).toMatchObject({ cursor, latestPerGame: true })
    expect((await call(server, 'query', { ...base, latestPerGame: 'sim' })).status).toBe(400)
  })

  test('revisão do C4: a conta exata por autor, com o mesmo filtro da consulta', async () => {
    const { server } = app()
    await call(server, 'submit', submit)
    await call(server, 'submit', { ...submit, blockId: randomUUID(), requestId: randomUUID() })
    await call(server, 'submit', { ...submit, profileId: BRUNO, requestId: randomUUID() })
    const count = async (body: unknown) => {
      const response = await call(server, 'count', body)
      return {
        status: response.status,
        counts:
          response.status === 200 ? ((await response.json()) as SchoolWallHubCounts).counts : [],
      }
    }
    const both = await count({
      institutionId: SCHOOL,
      authors: [ANA, BRUNO],
      statuses: ['esperando'],
    })
    expect(both.status).toBe(200)
    expect([...both.counts].sort((a, b) => a.profileId.localeCompare(b.profileId))).toEqual(
      [
        { profileId: ANA, count: 2 },
        { profileId: BRUNO, count: 1 },
      ].sort((a, b) => a.profileId.localeCompare(b.profileId)),
    )
    // Só os autores que a autoridade mandou, só a escola pedida, só as situações pedidas.
    expect(
      (await count({ institutionId: SCHOOL, authors: [BRUNO], statuses: ['esperando'] })).counts,
    ).toEqual([{ profileId: BRUNO, count: 1 }])
    expect(
      (await count({ institutionId: OTHER_SCHOOL, authors: [ANA], statuses: ['esperando'] }))
        .counts,
    ).toEqual([])
    expect(
      (await count({ institutionId: SCHOOL, authors: [ANA], statuses: ['aprovado'] })).counts,
    ).toEqual([])
    // Corpo torto: 400.
    expect((await count({ institutionId: SCHOOL, authors: [ANA], statuses: [] })).status).toBe(400)
    expect(
      (
        await count({
          institutionId: SCHOOL,
          authors: [ANA],
          statuses: ['esperando'],
          limit: 10,
        })
      ).status,
    ).toBe(400)
  })

  test('a decisão presa à revisão: outra versão é 409, fora do alcance é 404', async () => {
    const { server } = app()
    const { post } = (await (await call(server, 'submit', submit)).json()) as {
      post: SchoolWallHubPost
    }
    const decide = {
      institutionId: SCHOOL,
      postId: post.id,
      authors: [ANA],
      decision: 'aprovar',
      revision: 3,
      contentFingerprint: FP,
      reason: 'não fica',
      actor: { accountId: TEACHER, role: 'professor' },
    }
    const changed = await call(server, 'decide', { ...decide, revision: 4 })
    expect(changed.status).toBe(409)
    expect(((await changed.json()) as { error: { code: string } }).error.code).toBe(
      'SCHOOL_WALL_SOURCE_CHANGED',
    )
    expect((await call(server, 'decide', { ...decide, authors: [BRUNO] })).status).toBe(404)
    const ok = await call(server, 'decide', decide)
    expect(ok.status).toBe(200)
    const approved = ((await ok.json()) as { post: SchoolWallHubPost }).post
    expect(approved.status).toBe('aprovado')
    // Aprovar não guarda motivo.
    expect(approved.reason).toBeNull()
    expect(
      (await call(server, 'decide', { ...decide, actor: { accountId: TEACHER, role: 'aluno' } }))
        .status,
    ).toBe(400)
  })
})
