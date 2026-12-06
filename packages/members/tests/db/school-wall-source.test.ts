/**
 * C4 (Sistema Zero Escola, S03): a fonte do jogo do mural da escola no PostgreSQL real. O jogo é o
 * objeto canônico confirmado do rascunho da aula, gravado aqui pela composição real do tablet (C1);
 * Auth e a vaga são os fixtures declarados do C1. A leitura do mural não passa pela sessão: o
 * serviço das escolas já decidiu quem vê, e o Members só atesta a revisão e a impressão de agora.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { CREATION_LIMITS } from '@sistemazero/core/creations'
import {
  STUDIO_PROJECT_FORMAT_VERSION,
  STUDIO_PROJECT_SUPPORTED_FORMAT_VERSION,
} from '@sistemazero/core/studio/project-format'
import { studioRuntimeSubject } from '@sistemazero/core/studio/runtime-subject'
import { createBlankProjectSnapshot } from '@sistemazero/studio/blank-project'
import { LearnerSectionProgressionService } from '../../src/application/learning/learner-section-progression.service'
import type { SchoolLearningExecutionRequest } from '../../src/application/learning/learning-execution-request'
import { SchoolLessonAuthorization } from '../../src/application/school-access/school-lesson-authorization'
import { SchoolWallRuntimeService } from '../../src/application/school-access/school-wall-runtime.service'
import {
  SchoolWallSourceChangedError,
  SchoolWallSourceService,
} from '../../src/application/school-access/school-wall-source.service'
import { isSchoolWallSourceRecord } from '../../src/domain/ports/school-wall-source.port'
import { createStudioRuntimeHosts } from '../../src/domain/studio/runtime-hosts'
import { createStudioRuntimePolicy } from '../../src/domain/studio/runtime-policy'
import { DrizzleCourseRepository } from '../../src/infrastructure/persistence/drizzle/course.repository'
import { DrizzleLearningAppearanceReader } from '../../src/infrastructure/persistence/drizzle/learning-appearance.reader'
import { DrizzleLearningPlatformActionRepository } from '../../src/infrastructure/persistence/drizzle/learning-platform-action.repository'
import { DrizzleLearningPreferencesRepository } from '../../src/infrastructure/persistence/drizzle/learning-preferences.repository'
import { DrizzleLearningSectionFactsReader } from '../../src/infrastructure/persistence/drizzle/learning-section-facts.reader'
import { DrizzleLearningSectionProgressRepository } from '../../src/infrastructure/persistence/drizzle/learning-section-progress.repository'
import {
  courses,
  lessonBlocks,
  lessons,
  modules,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSchoolWallSourceReader } from '../../src/infrastructure/persistence/drizzle/school-wall-source.reader'
import { createSchoolLessonCreations } from '../../src/school-lesson-creations.composition'
import { authoringFixture } from '../fakes/studio-authoring-policy'
import { schoolExecutionRequestFixture } from '../support/school-execution-request-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'
import { publishKidsSeedForTest } from './kids-journey-seed-fixture'

type Badge = ReturnType<typeof schoolExecutionRequestFixture>
const FP1 = `v2:${'1'.repeat(64)}`
const FP2 = `v2:${'2'.repeat(64)}`

async function failure(work: PromiseLike<unknown>) {
  try {
    await work
    return null
  } catch (error) {
    return error
  }
}

describe.skipIf(!accessRightsDatabaseUrl)(
  'C4: a fonte do jogo do mural da escola no PostgreSQL real',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const courseId = randomUUID(),
      moduleId = randomUUID(),
      lessonId = randomUUID(),
      draftLessonId = randomUUID(),
      showcaseBlock = randomUUID(),
      plainBlock = randomUUID(),
      draftBlock = randomUUID(),
      // D2: um bloco de Python (o Clássico) e um do Pro (JavaScript), os dois com a vitrine.
      pythonBlock = randomUUID(),
      proBlock = randomUUID(),
      // D2: o bloco cujo projeto inicial usa a extensão escondida (o Multiplayer).
      multiplayerBlock = randomUUID()
    let python: Awaited<ReturnType<typeof authoringFixture>>
    beforeAll(async () => {
      database = await openAccessRightsDatabase(accessRightsDatabaseUrl)
      const db = database.connection.db,
        at = new Date('2026-12-05T10:00:00Z')
      await publishKidsSeedForTest(db)
      await db.insert(courses).values({
        id: courseId,
        slug: courseId,
        title: 'Jornada C4',
        audience: 'kids',
        origin: 'shared_journey',
        learner: 'child',
        modality: 'recorded',
        status: 'published',
        version: 1,
        createdAt: at,
        updatedAt: at,
      })
      await db
        .insert(modules)
        .values({ id: moduleId, courseId, title: 'Unidade C4', createdAt: at, updatedAt: at })
      await db.insert(lessons).values([
        {
          id: lessonId,
          moduleId,
          courseId,
          slug: lessonId,
          title: 'A luz do farol',
          isPublished: true,
          createdAt: at,
          updatedAt: at,
        },
        {
          id: draftLessonId,
          moduleId,
          courseId,
          slug: draftLessonId,
          title: 'Rascunho',
          sortOrder: 1,
          isPublished: false,
          createdAt: at,
          updatedAt: at,
        },
      ])
      const project = createBlankProjectSnapshot(showcaseBlock, 'Projeto da escola')
      python = await authoringFixture('python', 'classic')
      const pro = await authoringFixture('javascript', 'pro')
      await db.insert(lessonBlocks).values([
        {
          id: showcaseBlock,
          lessonId,
          kind: 'studio',
          sortOrder: 0,
          contentRevision: 'a'.repeat(32),
          content: {
            kind: 'studio',
            initialProject: project,
            showcase: { enabled: true, title: '  O farol   que pisca ' },
          },
        },
        {
          id: plainBlock,
          lessonId,
          kind: 'studio',
          sortOrder: 1,
          contentRevision: 'b'.repeat(32),
          content: { kind: 'studio', initialProject: { ...project, id: plainBlock } },
        },
        {
          id: draftBlock,
          lessonId: draftLessonId,
          kind: 'studio',
          sortOrder: 0,
          contentRevision: 'c'.repeat(32),
          content: {
            kind: 'studio',
            initialProject: { ...project, id: draftBlock },
            showcase: { enabled: true },
          },
        },
        {
          id: pythonBlock,
          lessonId,
          kind: 'studio',
          sortOrder: 2,
          contentRevision: 'd'.repeat(32),
          content: {
            kind: 'studio',
            initialProject: { ...python.project, id: pythonBlock },
            showcase: { enabled: true, title: 'A tartaruga que desenha' },
          },
        },
        {
          id: proBlock,
          lessonId,
          kind: 'studio',
          sortOrder: 3,
          contentRevision: 'e'.repeat(32),
          content: {
            kind: 'studio',
            initialProject: { ...pro.project, id: proBlock },
            showcase: { enabled: true, title: 'O jogo do Pro' },
          },
        },
        {
          id: multiplayerBlock,
          lessonId,
          kind: 'studio',
          sortOrder: 4,
          contentRevision: 'f'.repeat(32),
          content: {
            kind: 'studio',
            initialProject: {
              ...project,
              id: multiplayerBlock,
              installedExtensions: [{ id: 'multiplayer', version: '0.1.0', installedAt: 1 }],
            },
            showcase: { enabled: true, title: 'Corrida em dupla' },
          },
        },
      ])
    }, 60000)
    afterAll(async () => {
      await database?.close()
    })

    function sections(clock: () => Date) {
      const db = database.connection.db
      return new LearnerSectionProgressionService({
        facts: new DrizzleLearningSectionFactsReader(db, clock),
        sections: new DrizzleLearningSectionProgressRepository(db, clock),
        actions: new DrizzleLearningPlatformActionRepository(db, clock),
        appearance: new DrizzleLearningAppearanceReader(db, clock),
        preferences: new DrizzleLearningPreferencesRepository(db, clock),
        clock,
      })
    }

    /** O tablet (C1): a sessão do crachá grava o rascunho da aula pelo escritor canônico. */
    function tablet(f: Badge, blockId: string) {
      const db = database.connection.db,
        clock = f.options.clock,
        catalogue = new DrizzleCourseRepository(db),
        seats = { covers: async () => ({ grantIds: [randomUUID()], validUntil: null }) },
        school = new SchoolLessonAuthorization({ seats, courses: catalogue, clock })
      const service = createSchoolLessonCreations({
        db,
        clock,
        school: f.options.authority,
        seats,
        courses: catalogue,
        lessons: {
          authorizeLesson: (input, id, action) =>
            school.lesson(input as SchoolLearningExecutionRequest, id, action),
        },
        sections: sections(clock),
      })
      const actor = {
        kind: 'school_student' as const,
        school: {
          purpose: 'school_learning_scope_v1' as const,
          profileId: f.profileId,
          sessionId: f.options.headers['x-auth-kids-session-id'],
          institutionId: f.options.headers['x-auth-kids-institution-id'],
        },
        sessionExpiresAt: new Date(f.base + 10 * 60_000).toISOString(),
      }
      return { service, target: { actor, tool: 'lesson-studio' as const, blockId, lessonId } }
    }

    type Shape = { language: 'javascript' | 'python'; kind: 'classic' | 'pro' }
    function studioRequest(
      blockId: string,
      baseRevision: number,
      contentFingerprint: string,
      shape: Shape = { language: 'javascript', kind: 'classic' },
    ) {
      const format =
        shape.language === 'python'
          ? STUDIO_PROJECT_SUPPORTED_FORMAT_VERSION
          : STUDIO_PROJECT_FORMAT_VERSION
      return {
        operationId: randomUUID(),
        tool: 'lesson-studio',
        blockId,
        baseRevision,
        name: 'Meu jogo',
        kind: shape.kind,
        itemUpdatedAt: '2026-12-05T12:30:00.000Z',
        bytes: 256,
        formatVersion: format,
        maxReadFormatVersion: null,
        thumb: null,
        contentFingerprint,
        gzipSha256: 'c'.repeat(64),
        encoding: {
          kind: 'studio_parts',
          requirements: {
            envelopeVersion: 2,
            projectFormat: format,
            materials: 'legacy',
            ...(shape.language === 'python' ? { programmingLanguage: 'python' } : {}),
          },
        },
        parts: [],
        limits: {
          maxItemBytes: CREATION_LIMITS.maxItemBytes,
          maxTotalBytes: CREATION_LIMITS.maxTotalBytes,
          maxItemsPerTool: CREATION_LIMITS.maxItemsPerTool,
        },
      }
    }

    type Pending = {
      state: 'pending'
      ticket: {
        operationId: string
        gzipSha256: string
        manifestBytes: number
        revision: number
        storageKey: string
      }
      ticketHash: string
    }

    /** Reserva e confirma uma revisão (a prova que o BFF montaria depois de ler os bytes). */
    async function save(
      school: ReturnType<typeof tablet>,
      baseRevision: number,
      contentFingerprint: string,
      shape?: Shape,
    ) {
      const reserved = await school.service.reserve(
        school.target,
        studioRequest(school.target.blockId, baseRevision, contentFingerprint, shape),
      )
      const view = reserved.intent as Pending | null
      if (view?.state !== 'pending') throw new Error('Intenção pendente esperada.')
      const confirmed = await school.service.confirm(school.target, {
        operationId: view.ticket.operationId,
        ticketHash: view.ticketHash,
        gzipSha256: view.ticket.gzipSha256,
        jsonSha256: 'd'.repeat(64),
        manifestBytes: view.ticket.manifestBytes,
        verifiedFormatVersion:
          shape?.language === 'python'
            ? STUDIO_PROJECT_SUPPORTED_FORMAT_VERSION
            : STUDIO_PROJECT_FORMAT_VERSION,
        parts: [],
      })
      expect(confirmed.result.ok).toBe(true)
      return view.ticket
    }

    test('o jogo confirmado na aula publicada com vitrine: a revisão, a impressão e o título do admin', async () => {
      const a = schoolExecutionRequestFixture(),
        reader = new DrizzleSchoolWallSourceReader(database.connection.db),
        service = new SchoolWallSourceService(reader)
      const first = await save(tablet(a, showcaseBlock), 0, FP1)
      const key = { profileId: a.profileId, lessonId, blockId: showcaseBlock }
      const [record] = await reader.read([key])
      expect(record).toMatchObject({
        revision: first.revision,
        contentFingerprint: FP1,
        title: 'O farol que pisca',
        storageRef: first.storageKey,
        generationCreatedAt: a.generationCreatedAt,
        parts: [],
      })
      // A versão pedida devolve o que o BFF precisa para derivar o endereço.
      const download = await service.download({
        ...key,
        revision: first.revision,
        contentFingerprint: FP1,
      })
      expect(download.storageRef).toBe(first.storageKey)
      expect(download.generationCreatedAt).toBe(a.generationCreatedAt)

      // Editar (outra revisão confirmada) muda a fonte: a versão antiga não abre mais.
      const second = await save(tablet(a, showcaseBlock), first.revision, FP2)
      const view = await service.sources({ items: [key] })
      expect(view.items[0]?.source).toEqual({
        revision: second.revision,
        contentFingerprint: FP2,
        title: 'O farol que pisca',
      })
      expect(
        await failure(
          service.download({ ...key, revision: first.revision, contentFingerprint: FP1 }),
        ),
      ).toBeInstanceOf(SchoolWallSourceChangedError)
      expect(
        await failure(
          service.download({ ...key, revision: second.revision, contentFingerprint: FP1 }),
        ),
      ).toBeInstanceOf(SchoolWallSourceChangedError)
    })

    test('sem vitrine, outra aula, aula em rascunho, outro perfil ou apagado: nada', async () => {
      const a = schoolExecutionRequestFixture(),
        b = schoolExecutionRequestFixture(),
        reader = new DrizzleSchoolWallSourceReader(database.connection.db)
      const plain = tablet(a, plainBlock)
      await save(plain, 0, FP1)
      const shown = tablet(a, showcaseBlock)
      const saved = await save(shown, 0, FP1)
      const records = await reader.read([
        // O bloco sem vitrine não vai ao mural, mesmo com o rascunho guardado.
        { profileId: a.profileId, lessonId, blockId: plainBlock },
        // O bloco de outra aula (o par aula e bloco precisa casar).
        { profileId: a.profileId, lessonId: draftLessonId, blockId: showcaseBlock },
        // A aula em rascunho.
        { profileId: a.profileId, lessonId: draftLessonId, blockId: draftBlock },
        // Outro perfil, no mesmo bloco: nunca o jogo do colega.
        { profileId: b.profileId, lessonId, blockId: showcaseBlock },
        // O jogo de verdade, para conferir a ordem.
        { profileId: a.profileId, lessonId, blockId: showcaseBlock },
      ])
      expect(records.slice(0, 4)).toEqual([null, null, null, null])
      const real = records[4]
      expect(isSchoolWallSourceRecord(real)).toBe(true)
      expect(isSchoolWallSourceRecord(real) ? real.revision : null).toBe(saved.revision)
      // Apagar o rascunho tira o jogo da fonte.
      await shown.service.remove(shown.target, {
        baseRevision: saved.revision,
        maxFormatVersion: STUDIO_PROJECT_FORMAT_VERSION,
      })
      expect(
        await reader.read([{ profileId: a.profileId, lessonId, blockId: showcaseBlock }]),
      ).toEqual([null])
    })

    test('o pedido torto é recusado antes de qualquer leitura', async () => {
      const service = new SchoolWallSourceService(
        new DrizzleSchoolWallSourceReader(database.connection.db),
      )
      expect(await failure(service.sources({ items: [] }))).not.toBeNull()
      expect(
        await failure(
          service.sources({
            items: [{ profileId: 'x', lessonId, blockId: showcaseBlock }],
          }),
        ),
      ).not.toBeNull()
    })

    test('D2: o Python e o Pro do rascunho da aula vão ao mural com a mesma régua; o ambiente fica preso à versão', async () => {
      const a = schoolExecutionRequestFixture(),
        reader = new DrizzleSchoolWallSourceReader(database.connection.db),
        service = new SchoolWallSourceService(reader)
      const firstPython = await save(tablet(a, pythonBlock), 0, FP1, {
        language: 'python',
        kind: 'classic',
      })
      const firstPro = await save(tablet(a, proBlock), 0, FP1, {
        language: 'javascript',
        kind: 'pro',
      })
      const pythonKey = { profileId: a.profileId, lessonId, blockId: pythonBlock }
      const proKey = { profileId: a.profileId, lessonId, blockId: proBlock }
      const view = await service.sources({ items: [pythonKey, proKey] })
      expect(view.items.map((item) => item.source)).toEqual([
        {
          revision: firstPython.revision,
          contentFingerprint: FP1,
          title: 'A tartaruga que desenha',
        },
        { revision: firstPro.revision, contentFingerprint: FP1, title: 'O jogo do Pro' },
      ])
      const downloaded = await service.download({
        ...pythonKey,
        revision: firstPython.revision,
        contentFingerprint: FP1,
      })
      expect(downloaded.item).toMatchObject({
        formatVersion: STUDIO_PROJECT_SUPPORTED_FORMAT_VERSION,
        kind: 'classic',
      })
      expect(downloaded.storageRef).toBe(firstPython.storageKey)
      const pro = await service.download({
        ...proKey,
        revision: firstPro.revision,
        contentFingerprint: FP1,
      })
      expect(pro.item.kind).toBe('pro')

      // O ambiente Python pela fonte real: a versão do envio abre, só para executar.
      const policy = await createStudioRuntimePolicy(
        python.configuration,
        createStudioRuntimeHosts(python.configuration.catalog, [
          { runtime: python.project.runtime, origin: 'https://runtime.example.test' },
        ]),
      )
      const runtime = new SchoolWallRuntimeService(reader, policy)
      const postId = randomUUID()
      const ask = (revision: number, contentFingerprint: string) => ({
        viewer: { kind: 'school_staff', userId: randomUUID() },
        source: pythonKey,
        request: {
          operation: 'execute',
          subject: studioRuntimeSubject({ ...python.project, id: pythonBlock }),
          revision: 'e'.repeat(64),
          context: { kind: 'school-wall', postId, revision, contentFingerprint },
        },
      })
      const decision = await runtime.execute(ask(firstPython.revision, FP1), 'school_staff')
      expect(decision.context).toMatchObject({ postId, revision: firstPython.revision })
      expect(decision.capabilities.includes('execute')).toBe(true)
      expect(decision.blockIds).toEqual([])

      // Editar na aula (outra revisão confirmada) tira a versão antiga: nem o ambiente abre.
      const second = await save(tablet(a, pythonBlock), firstPython.revision, FP2, {
        language: 'python',
        kind: 'classic',
      })
      expect(
        await failure(runtime.execute(ask(firstPython.revision, FP1), 'school_staff')),
      ).toBeInstanceOf(SchoolWallSourceChangedError)
      expect(
        await failure(runtime.execute(ask(second.revision, FP1), 'school_staff')),
      ).toBeInstanceOf(SchoolWallSourceChangedError)
      expect(
        (await runtime.execute(ask(second.revision, FP2), 'school_staff')).context.revision,
      ).toBe(second.revision)
      // O Pro (JavaScript) nunca pede ambiente Python: ele vai ao compilador do Pro no BFF.
      const proAsk = ask(firstPro.revision, FP1)
      const js = await authoringFixture('javascript', 'pro')
      expect(
        await failure(
          runtime.execute(
            {
              ...proAsk,
              source: proKey,
              request: {
                ...proAsk.request,
                subject: studioRuntimeSubject({ ...js.project, id: proBlock }),
              },
            },
            'school_staff',
          ),
        ),
      ).not.toBeNull()
    })

    test('D2: o bloco com a extensão em construção (o Multiplayer escondido) não vai ao mural', async () => {
      const a = schoolExecutionRequestFixture(),
        reader = new DrizzleSchoolWallSourceReader(database.connection.db),
        service = new SchoolWallSourceService(reader)
      const saved = await save(tablet(a, multiplayerBlock), 0, FP1)
      const key = { profileId: a.profileId, lessonId, blockId: multiplayerBlock }
      // O rascunho está guardado, mas a fonte do mural não atesta: mandar, aprovar e jogar recusam.
      // Revisão do D2: a leitura diz o motivo (a extensão em construção); as fontes e o download
      // seguem como antes para o serviço das escolas (nada e "mudou").
      expect(await reader.read([key])).toEqual([{ refused: 'unreleased_extension' }])
      expect((await service.sources({ items: [key] })).items[0]?.source).toBeNull()
      expect(
        await failure(
          service.download({ ...key, revision: saved.revision, contentFingerprint: FP1 }),
        ),
      ).toBeInstanceOf(SchoolWallSourceChangedError)
      // O ambiente recusa com o código da extensão, mesmo com o jogo da criança sem ela.
      const policy = await createStudioRuntimePolicy(
        python.configuration,
        createStudioRuntimeHosts(python.configuration.catalog, [
          { runtime: python.project.runtime, origin: 'https://runtime.example.test' },
        ]),
      )
      const refused = (await failure(
        new SchoolWallRuntimeService(reader, policy).execute(
          {
            viewer: { kind: 'school_staff', userId: randomUUID() },
            source: key,
            request: {
              operation: 'execute',
              subject: studioRuntimeSubject({ ...python.project, id: multiplayerBlock }),
              revision: 'e'.repeat(64),
              context: {
                kind: 'school-wall',
                postId: randomUUID(),
                revision: saved.revision,
                contentFingerprint: FP1,
              },
            },
          },
          'school_staff',
        ),
      )) as { code?: string } | null
      expect(refused?.code).toBe('SCHOOL_WALL_UNRELEASED_EXTENSION')
    })
  },
)
