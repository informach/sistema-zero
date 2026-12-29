import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  PedagogicalIndicatorFiltersSchema,
  type PedagogicalIndicators,
  PedagogicalIndicatorsSchema,
} from '@sistemazero/core/pedagogical-indicators'
import { emptyPensaBoard, pensaBoardNode } from '@sistemazero/core/pensa'
import { eq } from 'drizzle-orm'
import { observationFixture } from '../../../core/tests/fixtures/pedagogical-observation'
import { qualifyCreationSubjectGeneration } from '../../src/infrastructure/persistence/drizzle/creation-subject-generation'
import { withLearningStorageWrite } from '../../src/infrastructure/persistence/drizzle/learning-storage-context'
import { recordPedagogicalCreationEvents } from '../../src/infrastructure/persistence/drizzle/pedagogical-creation-events'
import { DrizzlePedagogicalIndicatorsRepository } from '../../src/infrastructure/persistence/drizzle/pedagogical-indicators.repository'
import { DrizzlePensaBoardRepository } from '../../src/infrastructure/persistence/drizzle/pensa-board.repository'
import {
  courses,
  learnerBandSnapshots,
  learningConversations,
  learningLessonSubjects,
  lessons,
  modules,
  pedagogicalObservations,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'
import { learningCreationContextFixture } from '../support/learning-creation-context-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const metric = (r: PedagogicalIndicators, id: string) =>
  [...r.groups.flatMap((g) => g.measures), ...(r.stock?.measures ?? [])].find((m) => m.id === id)
describe.skipIf(!accessRightsDatabaseUrl)(
  'Indicadores pedagógicos: fontes e supressão em Postgres real',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>,
      repo: DrizzlePedagogicalIndicatorsRepository
    let now = new Date('2026-12-10T15:00:00Z')
    const clock = () => now,
      courseId = randomUUID(),
      lessonId = randomUUID(),
      payer = randomUUID(),
      observer = randomUUID()
    const people = Array.from({ length: 30 }, () => ({
      profileId: randomUUID(),
      creator: randomUUID(),
      family: randomUUID(),
      board: randomUUID(),
      observation: randomUUID(),
      conversation: randomUUID(),
    }))
    const doc = (text: string) => ({
      ...emptyPensaBoard(),
      nodes: [{ ...pensaBoardNode('text'), text }],
    })
    const read = (
      filters: Record<string, string> = {},
      courseIds: readonly string[] | null = null,
      excludeAccountIds: readonly string[] = [],
    ) =>
      repo.read({
        filters: PedagogicalIndicatorFiltersSchema.parse({
          from: '2026-12-10',
          to: '2026-12-11',
          ...filters,
        }),
        courseIds,
        excludeAccountIds,
        now: new Date('2026-12-15T15:00:00Z'),
      })
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
      const db = database.connection.db
      repo = new DrizzlePedagogicalIndicatorsRepository(db)
      const boards = new DrizzlePensaBoardRepository(db, clock)
      for (const p of people) {
        const context = () =>
          learningCreationContextFixture({
            kind: 'learner_profile',
            profileId: p.profileId,
            creatorAccountSnapshotId: p.creator,
            authorizerAccountId: p.creator,
            financialOriginAccountId: payer,
            familyId: p.family,
            authCreatedAtUTC6: '2026-01-01T00:00:00.000001Z',
            clock,
          })
        now = new Date('2026-12-10T15:00:00Z')
        await boards.save(context(), p.board, {
          requestId: randomUUID(),
          baseRevision: 0,
          document: doc('Minha primeira ideia'),
        })
        now = new Date('2026-12-11T15:00:00Z')
        await db.insert(learnerBandSnapshots).values({
          profileId: p.profileId,
          band: 'explorador',
          ageBand: 'faisca',
          source: 'class',
          activeClassBand: 'explorador',
          activeClassId: randomUUID(),
          activeInstitutionId: randomUUID(),
          activeClassEndsOn: '2027-12-31',
          computedOn: '2026-12-11',
          updatedAt: now,
        })
        await boards.save(context(), p.board, {
          requestId: randomUUID(),
          baseRevision: 1,
          document: doc('Retomei e alterei minha ideia'),
        })
      }
      now = new Date('2026-12-15T15:00:00Z')
      await db.update(learnerBandSnapshots).set({
        band: 'construtor',
        activeClassBand: 'construtor',
        computedOn: '2026-12-15',
        updatedAt: now,
      })
      await activateEmptyConversationSourceFixture(db, clock)
      const moduleId = randomUUID()
      await db.insert(courses).values({
        id: courseId,
        slug: courseId,
        title: 'Curso autorizado',
        audience: 'kids',
        status: 'published',
        createdAt: now,
        updatedAt: now,
      })
      await db
        .insert(modules)
        .values({ id: moduleId, courseId, title: 'Unidade', createdAt: now, updatedAt: now })
      await db.insert(lessons).values({
        id: lessonId,
        moduleId,
        courseId,
        slug: 'conteudo',
        title: 'Conteúdo autorizado',
        createdAt: now,
        updatedAt: now,
      })
      for (const [i, p] of people.entries()) {
        await db.insert(learningLessonSubjects).values({
          subjectKind: 'learner_profile',
          subjectId: p.profileId,
          creatorAccountSnapshotId: p.creator,
          lessonId,
          createdAt: now,
        })
        await db.insert(learningConversations).values({
          id: p.conversation,
          subjectKind: 'learner_profile',
          subjectId: p.profileId,
          creatorAccountSnapshotId: p.creator,
          audience: 'kids',
          scopeKey: 'profile',
          contextType: 'lesson_section',
          contextRef: randomUUID(),
          courseId,
          lessonId,
          workflowStatus: 'waiting_teacher',
          lastMessageSequence: 0,
          studentReadSequence: 0,
          lastMessageAt: now,
          createdAt: now,
        })
        const state = (
          [
            'Com modelo ou colaboração',
            'Com pista durante a tarefa',
            'Com autonomia nesta situação',
          ] as const
        )[i % 3]!
        await db.insert(pedagogicalObservations).values({
          id: p.observation,
          revision: 1,
          conversationId: p.conversation,
          record: {
            id: p.observation,
            revision: 1,
            observation: {
              ...observationFixture(),
              state,
              taskDifficulty: 'basic',
              tool: 'pinta',
              supportKinds: ['accessibility'],
              action: 'SEGREDO_DO_REGISTRO_INDIVIDUAL que não deve sair em agregados.',
            },
            correctionReason: '',
            createdBy: observer,
            createdByName: 'AUTOR_INDIVIDUAL_PRIVADO',
            createdAt: now.toISOString(),
            contentRevision: 'versao-conteudo-1',
            planningRevision: 0,
          },
        })
      }
    }, 120000)
    afterAll(async () => database?.close())
    test('salvamentos e retomadas usam fatos; retrato atual não reclassifica o passado', async () => {
      const report = PedagogicalIndicatorsSchema.parse(await read())
      if (process.env.PEDAGOGICAL_QA_REPORT_OUTPUT)
        await Bun.write(process.env.PEDAGOGICAL_QA_REPORT_OUTPUT, JSON.stringify(report))
      expect(metric(report, 'saves')?.value).toBe(60)
      expect(metric(report, 'creators')?.value).toBe(30)
      expect(metric(report, 'first_content')?.value).toBe(30)
      expect(metric(report, 'resumed')?.value).toBe(30)
      expect(metric(report, 'returned')?.value).toBe(30)
      expect(metric(report, 'band_known')).toMatchObject({ value: 30, denominator: 60 })
      expect(metric(report, 'stock_construtor')?.value).toBe(30)
      expect(metric(await read({ band: 'explorador' }), 'saves')?.value).toBe(30)
      expect(
        metric(await read({ band: 'faisca', bandBasis: 'chronological' }), 'saves')?.value,
      ).toBe(30)
      expect(metric(await read({ band: 'construtor' }), 'saves')?.value).toBe(0)
    })
    test('exclusão segue o criador canônico, sem usar conta pagadora como dono', async () => {
      expect(metric(await read({}, null, [payer]), 'saves')?.value).toBe(60)
      expect(metric(await read({}, null, [people[0]!.creator]), 'saves')?.value).toBe(58)
    })
    test('escopo de cursos não concede criação livre ou cadastro geral; texto privado não sai', async () => {
      const report = await read({}, [courseId])
      expect(report.scope).toBe('courses')
      expect(report.stock).toBeNull()
      expect(metric(report, 'saves')).toBeUndefined()
      expect(metric(report, 'observations')?.value).toBe(30)
      expect(metric(report, 'state_1')?.value).toBe(10)
      expect(metric(report, 'state_2')?.value).toBe(10)
      expect(metric(report, 'state_3')?.value).toBe(10)
      expect(JSON.stringify(report)).not.toContain('SEGREDO_DO_REGISTRO_INDIVIDUAL')
      expect(JSON.stringify(report)).not.toContain('AUTOR_INDIVIDUAL_PRIVADO')
      expect(JSON.stringify(report)).not.toContain(observer)
      expect(metric(await read({}, [randomUUID()]), 'observations')?.status).toBe('no_data')
    })
    test('filtros humanos respeitam ferramenta, conteúdo, tarefa e referência, sem deduzir uso livre', async () => {
      const report = await read({
        band: 'construtor',
        tool: 'pinta',
        difficulty: 'basic',
        contentId: lessonId,
        objectiveRef: observationFixture().objectiveRef,
      })
      expect(metric(report, 'observations')?.value).toBe(30)
      expect(metric(report, 'saves')).toBeUndefined()
      expect(metric(report, 'support_accessibility')?.value).toBe(30)
      expect(metric(report, 'operation_other')?.value).toBe(30)
      expect(metric(report, 'decision_learner')?.value).toBe(30)
    })
    test('catálogo é editorial autorizado, independente de haver observação', async () => {
      expect(
        (await repo.contents({ q: 'autorizado' }, [courseId])).items.some((i) => i.id === lessonId),
      ).toBe(true)
      expect((await repo.contents({ selected: lessonId }, [])).items).toEqual([])
    })
    test('última correção é escolhida antes do período; partição pequena não revela estado por subtração', async () => {
      const p = people[0]!,
        db = database.connection.db,
        [old] = await db
          .select()
          .from(pedagogicalObservations)
          .where(eq(pedagogicalObservations.id, p.observation))
      await db.insert(pedagogicalObservations).values({
        id: p.observation,
        revision: 2,
        conversationId: p.conversation,
        record: {
          ...old!.record,
          revision: 2,
          correctionReason: 'Corrigi o dia observado.',
          observation: { ...old!.record.observation, observedOn: '2026-12-12' },
        },
      })
      const report = await read({}, [courseId])
      expect(metric(report, 'observations')?.value).toBe(29)
      expect([1, 2, 3].every((i) => metric(report, `state_${i}`)?.value === null)).toBe(true)
    })
    test('muitas versões de uma só pessoa continuam protegidas', async () => {
      now = new Date('2026-12-13T15:00:00Z')
      const accountId = randomUUID(),
        id = randomUUID(),
        boards = new DrizzlePensaBoardRepository(database.connection.db, clock)
      for (let revision = 0; revision < 25; revision++)
        await boards.save(
          learningCreationContextFixture({
            kind: 'adult_account',
            accountId,
            role: 'admin',
            authCreatedAtUTC6: '2026-01-01T00:00:00.000001Z',
            clock,
          }),
          id,
          { requestId: randomUUID(), baseRevision: revision, document: doc(`Ideia ${revision}`) },
        )
      const report = await read({ from: '2026-12-13', to: '2026-12-13' })
      expect(metric(report, 'saves')).toMatchObject({
        value: null,
        denominator: null,
        participants: null,
        status: 'small_group',
      })
    })
  },
)

describe.skipIf(!accessRightsDatabaseUrl)(
  'Instrumentação canônica das ferramentas nativas no leitor',
  () => {
    test('Molda, Estúdio e Pinta são lidos pelo vínculo UTC6 da criação, além do Pensa', async () => {
      const database = await openAccessRightsDatabase(),
        at = new Date('2026-12-14T15:00:00Z'),
        clock = () => at
      try {
        for (let i = 0; i < 10; i++) {
          const context = learningCreationContextFixture({
            kind: 'adult_account',
            accountId: randomUUID(),
            role: 'customer',
            authCreatedAtUTC6: '2026-01-01T00:00:00.000001Z',
            clock,
          })
          // Protocol fixture for accepted native commits. Byte verification/publication are proved in the storage suites.
          await withLearningStorageWrite(
            database.connection.db,
            context.storage,
            clock,
            async (tx, _identity, _at, budget) => {
              await qualifyCreationSubjectGeneration(tx, context, true, budget)
              await recordPedagogicalCreationEvents(
                tx,
                context,
                (['molda', 'studio', 'pinta'] as const).map((tool) => ({
                  tool,
                  itemId: randomUUID(),
                  revision: 1,
                  at,
                  documentVersion: 7,
                  source: 'native_commit' as const,
                  firstProjectSave: true,
                  content: {
                    version: 1 as const,
                    jsonSha256: 'a'.repeat(64),
                    semanticSha256: 'b'.repeat(64),
                    hasContent: true,
                  },
                })),
                budget,
              )
            },
          )
        }
        const repo = new DrizzlePedagogicalIndicatorsRepository(database.connection.db)
        for (const tool of ['molda', 'studio', 'pinta'] as const) {
          const report = await repo.read({
            filters: PedagogicalIndicatorFiltersSchema.parse({
              from: '2026-12-14',
              to: '2026-12-14',
              tool,
            }),
            now: at,
            courseIds: null,
            excludeAccountIds: [],
          })
          expect(metric(report, 'saves')?.value).toBe(10)
          expect(metric(report, 'creators')?.value).toBe(10)
          expect(metric(report, 'first_content')?.value).toBe(10)
        }
      } finally {
        await database.close()
      }
    }, 60000)
  },
)
