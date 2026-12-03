import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ActivityLibraryCommercialAnswerSchema,
  ActivityLibraryCommercialSearchPageSchema,
  activityLibraryCommercialIdentityText,
} from '@sistemazero/core/activity-library'
import { createLogger } from '@sistemazero/core/logging'
import { sha256Hex } from '@sistemazero/core/security'
import { sql } from 'drizzle-orm'
import { Elysia } from 'elysia'
import { createActivityLibrary } from '../../src/activity-library.composition'
import { DrizzleActivityLibraryRepository } from '../../src/infrastructure/persistence/drizzle/activity-library.repository'
import { activityLibraries } from '../../src/infrastructure/persistence/drizzle/schema'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { activityLibraryInternalRoutes } from '../../src/interfaces/http/routes/activity-library.routes'
import { activityLibraryFixture } from '../support/activity-library-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)(
  'catálogo aberto: fonte comercial selecionada da autoria real',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const base = Date.parse('2027-01-10T15:00:00Z'),
      token = 'fixture-members-commercial-token'
    let now = base
    const clock = () => new Date(now),
      logger = createLogger({ level: 'error' })
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
    }, 60_000)
    afterAll(async () => {
      await database?.close()
    })
    async function fixture() {
      now = base
      const repo = new DrizzleActivityLibraryRepository(database.connection.db, clock),
        author = randomUUID(),
        reviewer = randomUUID(),
        authoring = activityLibraryFixture(repo, { author, reviewer }),
        published = await authoring.publishedLibrary(),
        library = await repo.updateLibrary(author, {
          requestId: randomUUID(),
          libraryId: published.library.id,
          expectedVersion: published.library.version,
          title: 'Matemática — números em movimento',
          description: 'Acervo sintético para provar seleção livre.',
          curriculumFramework: 'BNCC',
        }),
        deps = createActivityLibrary({
          db: database.connection.db,
          clock,
          env: { INTERNAL_API_TOKEN: token },
          access: {
            decide: async () => {
              throw new Error('O diretório não decide acesso de alunos.')
            },
          },
        }),
        app = new Elysia()
          .onError(({ code, error, set }) => {
            const response = buildErrorResponse({ code, error, logger })
            set.status = response.status
            return response.body
          })
          .use(activityLibraryInternalRoutes(deps.httpDeps.activityLibraryInternal))
      const read = (body: unknown, headers: Record<string, string> = {}) =>
        app.handle(
          new Request('http://localhost/members/internal/activity-libraries/commercial-directory', {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              'x-internal-token': token,
              'x-consumer-id': 'catalog',
              ...headers,
            },
            body: JSON.stringify(body),
          }),
        )
      const answer = async (body: unknown) => {
        const response = await read(body)
        expect(response.status).toBe(200)
        return ActivityLibraryCommercialAnswerSchema.parse(await response.json())
      }
      const search = (body: unknown) =>
        app.handle(
          new Request('http://localhost/members/internal/activity-libraries/commercial-search', {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              'x-internal-token': token,
              'x-consumer-id': 'catalog',
            },
            body: JSON.stringify(body),
          }),
        )
      return { repo, author, authoring, library, published, read, answer, search }
    }
    test('busca comercial percorre nomes publicados sem depender dos primeiros200 da autoria', async () => {
      const f = await fixture(),
        g = await fixture(),
        query = `Coleção ${randomUUID()}`
      const left = await f.repo.updateLibrary(f.author, {
        requestId: randomUUID(),
        libraryId: f.library.id,
        expectedVersion: f.library.version,
        title: query,
        description: f.library.description,
        curriculumFramework: f.library.curriculumFramework,
      })
      await g.repo.updateLibrary(g.author, {
        requestId: randomUUID(),
        libraryId: g.library.id,
        expectedVersion: g.library.version,
        title: query,
        description: g.library.description,
        curriculumFramework: g.library.curriculumFramework,
      })
      // Inventário sintético de rascunhos só prova ausência de truncamento; os dois resultados são publicações editoriais reais.
      await database.connection.db.insert(activityLibraries).values(
        Array.from({ length: 210 }, (_, index) => ({
          id: randomUUID(),
          slug: `draft-${randomUUID()}`,
          title: `000 rascunho ${index}`,
          description: 'Inventário sintético.',
          state: 'draft',
          version: 1,
          createdBy: f.author,
          updatedBy: f.author,
          createdAt: clock(),
          updatedAt: clock(),
        })),
      )
      expect((await f.repo.listLibraries()).some((row) => row.id === left.id)).toBe(false)
      const deps = createActivityLibrary({
        db: database.connection.db,
        clock,
        env: { INTERNAL_API_TOKEN: token },
        access: {
          decide: async () => {
            throw new Error('Busca não decide direito.')
          },
        },
      })
      const app = new Elysia()
        .onError(({ code, error, set }) => {
          const response = buildErrorResponse({ code, error, logger })
          set.status = response.status
          return response.body
        })
        .use(activityLibraryInternalRoutes(deps.httpDeps.activityLibraryInternal))
      const search = (body: unknown, headers: Record<string, string> = {}) =>
        app.handle(
          new Request('http://localhost/members/internal/activity-libraries/commercial-search', {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              'x-internal-token': token,
              'x-consumer-id': 'catalog',
              ...headers,
            },
            body: JSON.stringify(body),
          }),
        )
      const response = await search({ query, limit: 1 })
      expect(response.status).toBe(200)
      expect(response.headers.get('cache-control')).toBe('private, no-store')
      const first = ActivityLibraryCommercialSearchPageSchema.parse(await response.json())
      expect(first.libraries).toHaveLength(1)
      if (!first.nextLibraryId) throw new Error('Continuação ausente.')
      const second = ActivityLibraryCommercialSearchPageSchema.parse(
        await (await search({ query, limit: 1, afterLibraryId: first.nextLibraryId })).json(),
      )
      expect(
        new Set([...first.libraries, ...second.libraries].map((row) => row.libraryId)),
      ).toEqual(new Set([f.library.id, g.library.id]))
      expect(second.nextLibraryId).toBeNull()
      expect(first.libraries[0]?.title).toBe(query)
      await f.repo.changeLibraryState(f.author, {
        requestId: randomUUID(),
        libraryId: left.id,
        expectedVersion: left.version,
        action: 'archive',
      })
      const remaining = ActivityLibraryCommercialSearchPageSchema.parse(
        await (await search({ query, limit: 100 })).json(),
      )
      expect(remaining.libraries.map((row) => row.libraryId)).toEqual([g.library.id])
      expect((await search({ query }, { 'x-consumer-id': 'funnel' })).status).toBe(401)
      expect((await search({ query }, { 'x-auth-user-id': f.author })).status).toBe(401)
      expect((await search({ query, limit: 101 })).status).toBe(400)
    })
    test('seleciona qualquer biblioteca publicada pelo UUID factual, sem enum de assunto', async () => {
      const f = await fixture(),
        response = await f.read({ by: 'id', values: [f.library.id] })
      expect(response.status).toBe(200)
      expect(await response.json()).toMatchObject({
        request: { by: 'id', values: [f.library.id] },
        entries: [
          {
            lookupKey: f.library.id,
            sellable: true,
            library: {
              libraryId: f.library.id,
              slug: f.library.slug,
              title: f.library.title,
              metadataVersion: f.library.version,
            },
          },
        ],
      })
    })
    test('seleção explícita além das 200 primeiras preserva ausências e vendabilidade próprias', async () => {
      const f = await fixture(),
        db = database.connection.db,
        absent = randomUUID(),
        drafts = Array.from({ length: 201 }, (_, index) => ({
          id: randomUUID(),
          slug: `selected-${randomUUID()}`,
          title: `AAA ${index.toString().padStart(3, '0')}`,
          description: '',
          state: 'draft',
          version: 1,
          createdBy: f.author,
          updatedBy: f.author,
          createdAt: clock(),
          updatedAt: clock(),
        }))
      await db.insert(activityLibraries).values(drafts)
      expect((await f.repo.listLibraries()).some((row) => row.id === f.library.id)).toBe(false)
      const draft = drafts[200]
      if (!draft) throw new Error('Fixture incompleta.')
      const answer = await f.answer({ by: 'id', values: [absent, f.library.id, draft.id] })
      expect(answer.entries.find((entry) => entry.lookupKey === f.library.id)?.sellable).toBe(true)
      expect(answer.entries.find((entry) => entry.lookupKey === absent)).toEqual({
        lookupKey: absent,
        library: null,
        sellable: false,
      })
      expect(answer.entries.find((entry) => entry.lookupKey === draft.id)).toMatchObject({
        sellable: false,
        library: { libraryId: draft.id },
      })
      const slugAnswer = await f.answer({ by: 'slug', values: [f.library.slug] })
      expect(slugAnswer.entries[0]?.library?.libraryId).toBe(f.library.id)
    })
    test('atividade nova não invalida metadados; edição e arquivamento mudam fatos sem preço inventado', async () => {
      const f = await fixture(),
        query = { by: 'id' as const, values: [f.library.id] },
        before = await f.answer(query)
      const identity = before.entries[0]?.library
      if (!identity) throw new Error('Identidade publicada ausente.')
      expect(identity.fingerprint).toBe(sha256Hex(activityLibraryCommercialIdentityText(identity)))
      await f.authoring.publishApproved(f.library)
      expect((await f.answer(query)).entries[0]?.library).toEqual(identity)
      const edited = await f.repo.updateLibrary(f.author, {
        requestId: randomUUID(),
        libraryId: f.library.id,
        expectedVersion: f.library.version,
        title: 'Bíblia e suas histórias',
        description: f.library.description,
        curriculumFramework: f.library.curriculumFramework,
      })
      const changed = await f.answer(query)
      expect(changed.entries[0]?.library?.metadataVersion).toBe(edited.version)
      expect(changed.entries[0]?.library?.fingerprint).not.toBe(identity.fingerprint)
      const archived = await f.repo.changeLibraryState(f.author, {
        requestId: randomUUID(),
        libraryId: f.library.id,
        expectedVersion: edited.version,
        action: 'archive',
      })
      expect((await f.answer(query)).entries[0]).toMatchObject({
        sellable: false,
        library: { metadataVersion: archived.version },
      })
    })
    test('token, consumidor, ator humano e seleção incompleta não viram fonte positiva', async () => {
      const f = await fixture(),
        query = { by: 'id', values: [f.library.id] }
      expect((await f.read(query, { 'x-internal-token': 'wrong-token' })).status).toBe(401)
      expect((await f.read(query, { 'x-consumer-id': 'funnel' })).status).toBe(401)
      expect((await f.read(query, { 'x-auth-user-id': randomUUID() })).status).toBe(401)
      expect((await f.read({ by: 'id', values: [f.library.id, f.library.id] })).status).toBe(400)
    })
    test('retirar a última atividade suspende venda sem invalidar a identidade do acervo', async () => {
      const f = await fixture(),
        query = { by: 'id' as const, values: [f.library.id] },
        before = await f.answer(query)
      await f.repo.withdraw(f.author, {
        requestId: randomUUID(),
        revisionId: f.published.activity.revision.id,
        expectedCurrentRevisionId: f.published.activity.revision.id,
        reason: 'safety',
        impact: 'Retirada sintética de segurança para a prova do diretório.',
        replacementRevisionId: null,
      })
      const after = await f.answer(query)
      expect(after.entries[0]?.sellable).toBe(false)
      expect(after.entries[0]?.library).toEqual(before.entries[0]?.library)
    })
    test('lock SQL é interrompido pelo orçamento original e não expõe a consulta no erro', async () => {
      const f = await fixture(),
        db = database.connection.db,
        entered = Promise.withResolvers<void>(),
        gate = Promise.withResolvers<void>()
      const blocker = db.transaction(async (tx) => {
        await tx.execute(sql`lock table members.activity_libraries in access exclusive mode`)
        entered.resolve()
        await gate.promise
      })
      await entered.promise
      const pending = f.read({ by: 'id', values: [f.library.id] })
      const limit = AbortSignal.timeout(4_000)
      try {
        const response = await Promise.race([
          pending,
          new Promise<never>((_resolve, reject) =>
            limit.addEventListener(
              'abort',
              () => reject(new Error('A consulta não interrompeu a espera SQL.')),
              { once: true },
            ),
          ),
        ])
        expect(response.status).toBe(503)
        const body = await response.text()
        expect(body).toContain('ACTIVITY_LIBRARY_COMMERCIAL_UNAVAILABLE')
        expect(body).not.toContain(f.library.id)
        expect(body).not.toContain('select')
      } finally {
        gate.resolve()
        await blocker
        await pending
      }
    }, 6_000)
    test('busca comercial interrompe lock real no prazo e não revela query ou parâmetros', async () => {
      const f = await fixture(),
        db = database.connection.db,
        gate = Promise.withResolvers<void>(),
        entered = Promise.withResolvers<void>()
      const blocker = db.transaction(async (tx) => {
        await tx.execute(sql`lock table members.activity_libraries in access exclusive mode`)
        entered.resolve()
        await gate.promise
      })
      await entered.promise
      const pending = f.search({ query: f.library.title, limit: 20 })
      try {
        const limit = AbortSignal.timeout(4000)
        const response = await Promise.race([
          pending,
          new Promise<never>((_resolve, reject) =>
            limit.addEventListener(
              'abort',
              () => reject(new Error('A busca não interrompeu espera SQL.')),
              { once: true },
            ),
          ),
        ])
        expect(response.status).toBe(503)
        const body = await response.text()
        expect(body).toContain('ACTIVITY_LIBRARY_COMMERCIAL_UNAVAILABLE')
        expect(body).not.toContain(f.library.title)
        expect(body).not.toContain('select')
      } finally {
        gate.resolve()
        await blocker
        await pending
      }
    })
    test('espera SQL não renova os 2s da fonte nem devolve inexistência', async () => {
      const f = await fixture(),
        db = database.connection.db
      let release = () => {},
        locked = () => {}
      const held = new Promise<void>((resolve) => {
          release = resolve
        }),
        acquired = new Promise<void>((resolve) => {
          locked = resolve
        }),
        blocker = db.transaction(async (tx) => {
          await tx.execute(sql`lock table members.activity_libraries in access exclusive mode`)
          locked()
          await held
        })
      await acquired
      const pending = f.read({ by: 'id', values: [f.library.id] })
      try {
        let waiting = false
        for (let i = 0; i < 200; i++) {
          const rows = await db.execute(
            sql`select 1 from pg_stat_activity where datname=current_database() and wait_event='relation'`,
          )
          if (rows.length) {
            waiting = true
            break
          }
          await new Promise((resolve) => setTimeout(resolve, 5))
        }
        expect(waiting).toBe(true)
        now = base + 2000
      } finally {
        release()
        await blocker
      }
      const response = await pending
      expect(response.status).toBe(503)
      expect(await response.json()).toMatchObject({
        error: { code: 'ACTIVITY_LIBRARY_COMMERCIAL_UNAVAILABLE' },
      })
    })
  },
)
