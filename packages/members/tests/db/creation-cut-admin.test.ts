/**
 * Virada das criações, lote V7b-admin, no PostgreSQL real (as migrations reais, banco
 * descartável): as rotas da página "Virada das criações" conduzem a sequência inteira, com prévia
 * e aplicação em cada passo, do legado até a fonte virada. O Auth é o sintético das outras provas
 * da virada; o R2 é o armazenamento falso (o trabalhador dos bytes roda pelo fixture).
 */
import { afterAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { CreationCutAdminService } from '../../src/application/creations/creation-cut-admin.service'
import { CreationSourceCutService } from '../../src/application/creations/creation-source-cut.service'
import { CreationSubjectAnchoringService } from '../../src/application/creations/creation-subject-anchoring.service'
import {
  readCreationCutInventory,
  readCreationPrecopyCounts,
} from '../../src/infrastructure/persistence/drizzle/creation-cut-inventory'
import { DrizzleCreationHistoryClassificationRepository } from '../../src/infrastructure/persistence/drizzle/creation-history-classification.repository'
import { DrizzleCreationHistoryImportRepository } from '../../src/infrastructure/persistence/drizzle/creation-history-import.repository'
import { DrizzleCreationSourceRepository } from '../../src/infrastructure/persistence/drizzle/creation-source.repository'
import { DrizzleCreationSourceActivationRepository } from '../../src/infrastructure/persistence/drizzle/creation-source-activation.repository'
import { DrizzleCreationSourceCutRepository } from '../../src/infrastructure/persistence/drizzle/creation-source-cut.repository'
import { DrizzleCreationSubjectAnchoringStore } from '../../src/infrastructure/persistence/drizzle/creation-subject-anchoring'
import { DrizzleJourneyHistoryReviewRepository } from '../../src/infrastructure/persistence/drizzle/journey-history-review.repository'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { creationSourceCutAdminRoutes } from '../../src/interfaces/http/routes/creation-source-cut-admin.routes'
import { creationAnchoringAuthFake } from '../support/creation-anchoring-auth-fake'
import {
  drainCreationPrecopies,
  type FakeUgcStorage,
  fakeUgcStorage,
  seedV1Creation,
} from '../support/creation-history-import-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const birth = '2026-11-01T12:00:00.123456Z'
const adultBirth = '2025-02-01T10:00:00.654321Z'
const AFTER_DRAIN_MS = 21 * 60_000
const TOKEN = 'token-interno-da-prova'

describe.skipIf(!accessRightsDatabaseUrl)(
  'virada das criações, lote V7b-admin: as rotas da página (PostgreSQL real)',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const opened: Awaited<ReturnType<typeof openAccessRightsDatabase>>[] = []
    let shift = 0
    const clock = () => new Date(Date.now() + shift)
    beforeEach(async () => {
      shift = 0
      database = await openAccessRightsDatabase()
      opened.push(database)
    }, 60000)
    afterAll(async () => {
      for (const entry of opened) await entry.close()
    }, 30000)
    const db = () => database.connection.db
    const actor = { userId: randomUUID(), sessionId: randomUUID() }

    /** Uma família (a criança K com um Molda), um adulto A e um perfil sem âncora L. */
    async function seed(storage: FakeUgcStorage) {
      const connection = database.connection
      const ids = {
        adult: randomUUID(),
        parent: randomUUID(),
        kid: randomUUID(),
        loose: randomUUID(),
      }
      for (const [audience, user, account, ref] of [
        ['kids', ids.kid, ids.parent, `creations/${ids.kid}/molda/k-molda/1.json.gz`],
        ['adult', ids.adult, ids.adult, `creations/adult/${ids.adult}/molda/a-molda/1.json.gz`],
        ['kids', ids.loose, ids.parent, `creations/${ids.loose}/molda/m/1.json.gz`],
      ] as const) {
        const file = storage.put(ref, { molda: user })
        await seedV1Creation(connection, {
          audience,
          user,
          account,
          tool: 'molda',
          item: ref.split('/').at(-2) ?? 'item',
          kind: 'model',
          storageRef: ref,
          bytes: file.bytes,
        })
      }
      const auth = creationAnchoringAuthFake({ clock })
      auth.add(
        { kind: 'adult', id: actor.userId, createdAt: adultBirth },
        { kind: 'adult', id: ids.adult, createdAt: adultBirth },
        { kind: 'profile', id: ids.kid, creator: ids.parent, createdAt: birth },
      )
      return { ids, auth }
    }

    function routes(auth: ReturnType<typeof creationAnchoringAuthFake>) {
      const imports = new DrizzleCreationHistoryImportRepository(db(), clock)
      const service = new CreationCutAdminService({
        environment: 'local',
        secret: TOKEN,
        cut: new CreationSourceCutService({
          source: auth.identities,
          controls: new DrizzleCreationSourceRepository(db(), clock),
          cuts: new DrizzleCreationSourceCutRepository(db(), clock),
          classifier: new DrizzleCreationHistoryClassificationRepository(db(), clock),
          imports,
          activation: new DrizzleCreationSourceActivationRepository(db(), clock),
          clock,
        }),
        imports,
        anchoring: new CreationSubjectAnchoringService({
          identities: auth.identities,
          lifecycle: auth.lifecycle,
          reviews: new DrizzleJourneyHistoryReviewRepository(db(), clock),
          store: new DrizzleCreationSubjectAnchoringStore(db()),
          clock,
        }),
        inventory: async () => (await readCreationCutInventory(db())).inventory,
        precopies: () => readCreationPrecopyCounts(db()),
        clock,
      })
      const app = new Elysia()
        .onError({ as: 'global' }, ({ code, error, set }) => {
          const mapped = buildErrorResponse({
            code,
            error,
            logger: createLogger({ level: 'error' }),
          })
          set.status = mapped.status
          return mapped.body
        })
        .use(
          creationSourceCutAdminRoutes({
            service,
            internalToken: TOKEN,
            requireAdminEnabled: true,
          }),
        )
      const headers = (who = actor) => ({
        'content-type': 'application/json',
        'x-internal-token': TOKEN,
        'x-auth-user-id': who.userId,
        'x-auth-user-role': 'admin',
        'x-auth-user-status': 'active',
        'x-auth-regular-session-id': who.sessionId,
        // A hora do login de verdade: agora, no relógio da prova.
        'x-auth-session-auth-time': String(Math.floor(clock().getTime() / 1000)),
      })
      const call = async (path: string, body?: unknown, who = actor) => {
        const response = await app.handle(
          new Request(`http://members/members/admin/creation-source-cut${path}`, {
            method: body === undefined ? 'GET' : 'POST',
            headers: headers(who),
            ...(body === undefined ? {} : { body: JSON.stringify(body) }),
          }),
        )
        return { status: response.status, body: (await response.json()) as Record<string, unknown> }
      }
      return { call, imports }
    }

    test('a sequência inteira pela página: prévia, palavra e aplicação em cada passo, até a fonte virada', async () => {
      const storage = fakeUgcStorage()
      const seeded = await seed(storage)
      const page = routes(seeded.auth)
      const operation = randomUUID()
      const word: Record<string, string> = {
        qualify: 'ANCORAR',
        precopy: 'PRECOPIAR',
        freeze: 'CONGELAR',
        capture: 'CAPTURAR',
        classify: 'CLASSIFICAR',
        import: 'IMPORTAR',
        seal: 'SELAR',
        activate: 'ATIVAR',
      }
      /** A prévia e a aplicação, repetida enquanto o passo longo não termina. */
      const run = async (step: string) => {
        const preview = await page.call(`/steps/${step}/preview`, { operation })
        expect({ step, status: preview.status }).toEqual({ step, status: 200 })
        const requires = preview.body.requires as { acceptSkips: string | null }
        let token = String(preview.body.token)
        for (let round = 0; round < 20; round++) {
          const applied = await page.call(`/steps/${step}/apply`, {
            token,
            confirmation: word[step],
            ...(requires.acceptSkips ? { acceptSkipsConfirmation: requires.acceptSkips } : {}),
          })
          expect({ step, status: applied.status }).toEqual({ step, status: 200 })
          if (!applied.body.partial) return { preview, applied }
          if (typeof applied.body.token === 'string') token = applied.body.token
        }
        throw new Error(`O passo ${step} não terminou em 20 chamadas.`)
      }

      const inventory = await page.call('/inventory')
      expect(inventory.status).toBe(200)
      expect((await page.call('/status')).body).toMatchObject({ sourceMode: 'legacy', cut: null })

      const qualified = await run('qualify')
      expect(qualified.applied.body.summary).toMatchObject({ outcomes: { applied: 2 } })
      await run('precopy')
      // O trabalhador dos bytes (na staging, pelo community-kids).
      expect((await drainCreationPrecopies(page.imports, storage)).measured).toBeGreaterThan(0)
      expect(((await page.call('/status')).body.precopies as { planned: number }).planned).toBe(0)

      // Sem a palavra certa, nada muda.
      const freezePreview = await page.call('/steps/freeze/preview', { operation })
      const wrong = await page.call('/steps/freeze/apply', {
        token: freezePreview.body.token,
        confirmation: 'PAUSAR',
      })
      expect(wrong.status).toBe(409)
      expect((await page.call('/status')).body).toMatchObject({ sourceMode: 'legacy' })

      await run('freeze')
      await run('capture')
      await run('classify')
      const imported = await run('import')
      expect(imported.applied.body.summary).toMatchObject({ failed: {}, blocked: {} })
      await run('seal')

      // A folga da pausa: antes dela, a ativação recusa; o relógio inteiro anda, nunca a régua.
      const early = await page.call('/steps/activate/preview', { operation })
      expect(early.body.summary).toMatchObject({ drainPending: 1 })
      expect(typeof early.body.drainReadyAt).toBe('string')
      shift = AFTER_DRAIN_MS
      // Outra administradora não aplica a prévia desta.
      const other = { userId: randomUUID(), sessionId: randomUUID() }
      const ready = await page.call('/steps/activate/preview', { operation })
      const stranger = await page.call(
        '/steps/activate/apply',
        { token: ready.body.token, confirmation: 'ATIVAR' },
        other,
      )
      expect([403, 409]).toContain(stranger.status)
      await run('activate')
      expect((await page.call('/status')).body).toMatchObject({ sourceMode: 'canonical' })

      // Depois da virada (09/12/2026): a criança só com a Jornada Kids (sem V1, sem âncora) ancora
      // pelo mesmo cartão, com a prévia e a palavra ANCORAR; os donos V1 já ancorados não voltam.
      const historyKid = randomUUID(),
        historyParent = randomUUID()
      await database.connection
        .sql`insert into members.kids_journey_earned (user_id,account_id,level,capabilities,policy_version,updated_at)
        values (${historyKid},${historyParent},'coder','[]'::jsonb,1,now())`
      seeded.auth.add({ kind: 'profile', id: historyKid, creator: historyParent, createdAt: birth })
      const afterVirada = await run('qualify')
      expect(afterVirada.preview.body).toMatchObject({
        sourceMode: 'canonical',
        requires: { confirmation: 'ANCORAR', recentLogin: false },
        summary: { historyOnly: { learnerProfile: 1, adultAccount: 0 }, planned: 1 },
      })
      expect(afterVirada.applied.body.summary).toMatchObject({ outcomes: { applied: 1 } })
      const [anchor] = await database.connection.sql<{ n: number }[]>`
        select count(*)::int as n from members.creation_subject_generations
        where subject_kind='learner_profile' and subject_id=${historyKid}`
      expect(anchor?.n).toBe(1)
    }, 240000)
  },
)
