/**
 * Virada, lote V6, no PostgreSQL real (as migrations reais, banco descartável): a fonte que o
 * servidor diz aos clientes, lida da linha de controle de verdade.
 *
 * - `lessonDraftSource`: nada em `legacy`; `canonical_subject` para a família e o adulto com a fonte
 *   em `canonical` (a ativação de verdade deste banco, ida e volta); o perfil da escola segue o C3b.
 * - A lista V1 e a leitura de acesso das ferramentas: `creationSource` só fora do `legacy`.
 * - O "envio em dia" do perfil da escola lê o canônico em qualquer modo (a decisão do lote V6).
 * - Galeria da aula em casa (09/12/2026): `creationSource: 'canonical_subject'` na leitura da aula
 *   só do perfil da escola e só em `canonical` (o leitor com o registro da ativação de verdade).
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { LearningExecutionService } from '../../src/application/learning/learning-execution.service'
import type { Course, LessonWithContent } from '../../src/domain/course/course'
import { DrizzleCreationSourceModeReader } from '../../src/infrastructure/persistence/drizzle/creation-source-control'
import {
  DrizzleCreationSourceGateReader,
  subjectCreationReadSelection,
} from '../../src/infrastructure/persistence/drizzle/creation-source-gate'
import { buildApp, grantCommunity } from '../helpers'
import { withCreationSourceMode } from '../support/creation-source-mode-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const USER = '11111111-1111-1111-1111-111111111111'
const ACCOUNT = '33333333-3333-3333-3333-333333333333'

describe.skipIf(!accessRightsDatabaseUrl)(
  'virada, lote V6: a fonte do sujeito para os clientes (PostgreSQL real)',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
    }, 60000)
    afterAll(async () => {
      await database?.close()
    }, 30000)

    /** A leitura da aula com a porta da fonte de verdade (o resto do serviço em dublê). */
    function open(subject: { creator: string | null; kind?: 'learner_profile' | 'adult_account' }) {
      const course = { id: randomUUID(), slug: 'jornada', audience: 'kids' } as Course
      const profileId = randomUUID(),
        accountId = randomUUID()
      const service = new LearningExecutionService({
        schoolOriginAdmission: { admitted: async () => true },
        creationSourceGate: new DrizzleCreationSourceGateReader(database.connection.db),
        // Galeria da aula em casa: o leitor da composição (o mesmo da galeria de sempre, V8).
        creationSource: new DrizzleCreationSourceModeReader(database.connection.db),
        authorization: {
          lesson: async (_actor: unknown, _storage: unknown, id: string) => ({
            context:
              subject.kind === 'adult_account'
                ? { kind: 'adult_account', accountId }
                : {
                    kind: 'learner_profile',
                    scope: {
                      identity: { profileId, creatorAccountSnapshotId: subject.creator },
                    },
                  },
            course,
            lesson: {
              id,
              courseId: course.id,
              isPublished: true,
              blocks: [],
            } as unknown as LessonWithContent,
            commerceAccessSource: null,
            privileged: false,
            assertCurrent: () => Date.now(),
          }),
        },
        progress: { read: async () => ({ completedLessonIds: [], modules: [] }) },
        view: { read: async (_context: unknown, item: LessonWithContent) => ({ id: item.id }) },
        content: { getStructure: async () => null },
        clock: () => new Date(),
      } as unknown as ConstructorParameters<typeof LearningExecutionService>[0])
      const home = {
        actor: { userId: profileId, accountId, privileged: false },
        storage: { resolve: async () => ({}) as never },
      }
      return service.open(home as never, course.slug, randomUUID()) as Promise<{
        lessonDraftSource?: string
        creationSource?: string
      }>
    }

    test('lessonDraftSource: nada em legacy; canonical_subject em canonical; a escola segue o C3b', async () => {
      const connection = database.connection
      await withCreationSourceMode(connection, 'legacy', async () => {
        expect('lessonDraftSource' in (await open({ creator: randomUUID() }))).toBe(false)
        expect('lessonDraftSource' in (await open({ creator: null, kind: 'adult_account' }))).toBe(
          false,
        )
        expect((await open({ creator: null })).lessonDraftSource).toBe('canonical')
      })
      await withCreationSourceMode(connection, 'canonical', async () => {
        expect((await open({ creator: randomUUID() })).lessonDraftSource).toBe('canonical_subject')
        expect((await open({ creator: null, kind: 'adult_account' })).lessonDraftSource).toBe(
          'canonical_subject',
        )
        // O perfil da escola nunca recebe o valor de todo sujeito.
        expect((await open({ creator: null })).lessonDraftSource).toBe('canonical')
      })
    }, 60000)

    test('galeria da aula em casa: creationSource só ao perfil da escola e só em canonical', async () => {
      const connection = database.connection
      await withCreationSourceMode(connection, 'legacy', async () => {
        const school = await open({ creator: null })
        expect(school.lessonDraftSource).toBe('canonical')
        // A produção em `legacy`: a resposta de antes (a galeria da aula do D3).
        expect('creationSource' in school).toBe(false)
      })
      await withCreationSourceMode(connection, 'canonical', async () => {
        const school = await open({ creator: null })
        expect(school.lessonDraftSource).toBe('canonical')
        expect(school.creationSource).toBe('canonical_subject')
        // A família e o adulto seguem só com o `lessonDraftSource`.
        expect('creationSource' in (await open({ creator: randomUUID() }))).toBe(false)
        expect('creationSource' in (await open({ creator: null, kind: 'adult_account' }))).toBe(
          false,
        )
      })
    }, 60000)

    test('a lista V1 e a leitura de acesso dizem a fonte só fora do legacy', async () => {
      const connection = database.connection
      const headers = { 'x-auth-user-id': USER, 'x-auth-account-id': ACCOUNT }
      const read = async () => {
        const ctx = buildApp({ creationSource: new DrizzleCreationSourceGateReader(connection.db) })
        grantCommunity(ctx.entitlements, { userId: ACCOUNT, communityKey: 'estudio-completo' })
        const list = await ctx.app.handle(
          new Request('http://localhost/members/creations/studio', { headers }),
        )
        const access = await ctx.app.handle(
          new Request('http://localhost/members/access?refs=estudio-completo', { headers }),
        )
        return {
          list: ((await list.json()) as { creationSource?: string }).creationSource,
          access: ((await access.json()) as { creationSource?: string }).creationSource,
        }
      }
      await withCreationSourceMode(connection, 'legacy', async () => {
        expect(await read()).toEqual({ list: undefined, access: undefined })
      })
      await withCreationSourceMode(connection, 'canonical', async () => {
        expect(await read()).toEqual({ list: 'canonical_subject', access: 'canonical_subject' })
      })
    }, 60000)

    test('o envio em dia do perfil da escola lê o canônico em qualquer modo; o resto segue a fonte (V8)', async () => {
      const connection = database.connection
      const school = {
          kind: 'learner_profile' as const,
          profileId: randomUUID(),
          creatorAccountSnapshotId: null,
          provenance: {
            kind: 'institution' as const,
            institutionId: randomUUID(),
            registrationId: randomUUID(),
          },
        },
        family = {
          kind: 'learner_profile' as const,
          profileId: randomUUID(),
          creatorAccountSnapshotId: randomUUID(),
        }
      const envioEmDia = { schoolProfile: 'canonical' as const }
      await withCreationSourceMode(connection, 'legacy', async () => {
        expect(
          (await subjectCreationReadSelection(connection.db, school, undefined, envioEmDia)).kind,
        ).toBe('canonical')
        // A régua antiga para o resto (a galeria e a entrega pela rota de sempre, a guarda antiga).
        expect((await subjectCreationReadSelection(connection.db, school)).kind).toBe('legacy')
        expect((await subjectCreationReadSelection(connection.db, family)).kind).toBe('legacy')
      })
      await withCreationSourceMode(connection, 'canonical', async () => {
        expect(
          (await subjectCreationReadSelection(connection.db, school, undefined, envioEmDia)).kind,
        ).toBe('canonical')
        // Lote V8: em `canonical` o perfil da escola segue a régua de todo perfil (a galeria e a
        // entrega em casa abrem pelo canônico); em `legacy`, acima, a régua antiga continua.
        expect((await subjectCreationReadSelection(connection.db, school)).kind).toBe('canonical')
        expect((await subjectCreationReadSelection(connection.db, family)).kind).toBe('canonical')
      })
    }, 60000)
  },
)
