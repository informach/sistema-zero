import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { LIVE_HOME_COPY_TERMS_VERSION } from '@sistemazero/core/live'
import { studioProjectContinuityReference } from '@sistemazero/core/studio/project-continuity'
import { eq } from 'drizzle-orm'
import { LiveService } from '../../src/application/live/live.service'
import { LiveWorkspaceService } from '../../src/application/live/live-workspace.service'
import type { LiveActor } from '../../src/domain/ports/live-repository.port'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleLiveRepository } from '../../src/infrastructure/persistence/drizzle/live.repository'
import { purgeLiveLearner } from '../../src/infrastructure/persistence/drizzle/live-purge'
import { DrizzleLiveWorkspaceRepository } from '../../src/infrastructure/persistence/drizzle/live-workspace.repository'
import {
  accountDeletionFences,
  liveEnrollments,
  liveHomeCopyRetirements,
  liveWorkspaces,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { InMemoryLiveCourses } from '../fakes/live-in-memory'
import { persistLiveCourse } from './live-course-rows'
import { prepareTestDatabase } from './test-database'

const databaseUrl = await prepareTestDatabase('sistemazero_live_workspace_test')
if (!databaseUrl)
  console.warn('[tests/db] Postgres indisponível: autoria ao vivo não verificada em banco real.')

describe.skipIf(!databaseUrl)('Autoria da oficina no PostgreSQL real', () => {
  let connection: DbConnection
  /** The live course is read through the port; its SQL adapter has its own test. */
  const liveCourses = new InMemoryLiveCourses((course, blocks) =>
    persistLiveCourse(connection, course, blocks),
  )
  beforeAll(() => {
    connection = createDbConnection(databaseUrl as string)
  })
  afterAll(async () => {
    await connection?.close()
  })

  async function setup() {
    const clock = () => new Date('2026-11-07T17:00:00Z')
    const live = new LiveService(
      new DrizzleLiveRepository(connection.db),
      clock,
      { assertOwnership: async () => ({ name: 'Criador' }) },
      { mediaReady: true, courses: liveCourses },
    )
    const teacher: LiveActor = {
      id: randomUUID(),
      accountId: randomUUID(),
      name: 'Professora',
      staff: true,
    }
    const child: LiveActor = {
      id: randomUUID(),
      accountId: randomUUID(),
      name: 'Alice',
      staff: false,
    }
    const { course, lessons } = liveCourses.add({ lessons: 1 })
    const block = liveCourses.addStudioBlock(course.id, lessons[0]!.id)
    const { cohort, sessions } = await live.createCohort(teacher, course.id, {
      title: 'Turma SQL',
      capacity: 2,
      accessDays: 30,
      timeZone: 'America/Sao_Paulo',
      teacherIds: [teacher.id],
      schedule: [{ startsAt: clock().toISOString(), endsAt: '2026-11-07T18:00:00Z' }],
    })
    await live.updateCohort({ ...teacher, admin: true }, cohort.id, { status: 'open' })
    await live.enroll(teacher, cohort.id, {
      accountId: child.accountId,
      learnerId: child.id,
      learnerName: child.name,
    })
    const session = sessions[0]!
    const repository = new DrizzleLiveWorkspaceRepository(connection.db)
    const service = new LiveWorkspaceService(repository, live, clock)
    return {
      live,
      service,
      repository,
      teacher,
      child,
      cohortId: cohort.id,
      session,
      blockId: block.blockId,
      deviceId: randomUUID(),
    }
  }

  test('exclusão de uma criança: some a vaga e o projeto dela; o irmão da mesma conta fica', async () => {
    const f = await setup()
    const sibling: LiveActor = { ...f.child, id: randomUUID(), name: 'Bia' }
    await f.live.enroll(f.teacher, f.cohortId, {
      accountId: sibling.accountId,
      learnerId: sibling.id,
      learnerName: sibling.name,
    })
    const mine = await f.service.openForBlock(f.child, f.session.id, f.blockId)
    const theirs = await f.service.openForBlock(sibling, f.session.id, f.blockId)
    const counts = await connection.db.transaction((tx) => purgeLiveLearner(tx, f.child.id))
    expect(counts.live_workspaces).toBe(1)
    expect(counts.live_enrollments).toBe(1)
    const left = await connection.db
      .select({ id: liveWorkspaces.id })
      .from(liveWorkspaces)
      .where(eq(liveWorkspaces.accountId, f.child.accountId))
    expect(left.map((row) => row.id)).toEqual([theirs.id])
    expect(left.some((row) => row.id === mine.id)).toBe(false)
    const enrolled = await connection.db
      .select({ learnerId: liveEnrollments.learnerId })
      .from(liveEnrollments)
      .where(eq(liveEnrollments.accountId, f.child.accountId))
    expect(enrolled.map((row) => row.learnerId)).toEqual([sibling.id])
  })

  async function withHomeCopy(learnerId: string) {
    const [row] = await connection.db
      .select()
      .from(liveEnrollments)
      .where(eq(liveEnrollments.learnerId, learnerId))
    if (!row) throw new Error('Sem vaga.')
    const homeCopies = [
      {
        blockId: randomUUID(),
        projectKey: 'projeto',
        source: { tool: 'studio' as const, itemId: 'meu-jogo', revision: 1, name: 'Meu jogo' },
        objectKey: `live-home-copies/v1/${row.id}/x/${'a'.repeat(64)}.json`,
        sha256: 'a'.repeat(64),
        bytes: 10,
        acceptedBy: randomUUID(),
        acceptedAt: '2026-11-07T16:00:00.000Z',
        termsVersion: LIVE_HOME_COPY_TERMS_VERSION as typeof LIVE_HOME_COPY_TERMS_VERSION,
      },
    ]
    await connection.db
      .update(liveEnrollments)
      .set({ document: { ...row.document, homeCopies } })
      .where(eq(liveEnrollments.id, row.id))
    return row.id
  }
  const queuedFor = async (enrollmentId: string) =>
    connection.db
      .select({ reason: liveHomeCopyRetirements.reason, prefix: liveHomeCopyRetirements.prefix })
      .from(liveHomeCopyRetirements)
      .where(eq(liveHomeCopyRetirements.enrollmentId, enrollmentId))

  test('item 10: a vaga apagada ou tirada leva as cópias do projeto de casa para a fila de retirada', async () => {
    const erased = await setup()
    const erasedId = await withHomeCopy(erased.child.id)
    const counts = await connection.db.transaction((tx) => purgeLiveLearner(tx, erased.child.id))
    expect(counts.live_home_copies_queued).toBe(1)
    expect(await queuedFor(erasedId)).toEqual([
      { reason: 'erased', prefix: `live-home-copies/v1/${erasedId}/` },
    ])
    const revoked = await setup()
    const revokedId = await withHomeCopy(revoked.child.id)
    await revoked.live.revoke({ ...revoked.teacher, admin: true }, revokedId)
    expect(await queuedFor(revokedId)).toEqual([
      { reason: 'revoked', prefix: `live-home-copies/v1/${revokedId}/` },
    ])
  })

  test('runtime metadata reads the original binding without source, media or writes, even during a save lock', async () => {
    const f = await setup()
    const lessonId = f.session.lessonId
    if (!lessonId) throw new Error('The live fixture must have a published lesson')
    const opened = await f.service.openForBlock(f.child, f.session.id, f.blockId)
    const claimed = await f.service.claim(f.child, opened.id, f.deviceId, false)
    const project = { ...claimed.project, privateSource: 'must-stay-in-database'.repeat(50_000) }
    await connection.db
      .update(liveWorkspaces)
      .set({ project })
      .where(eq(liveWorkspaces.id, opened.id))
    const original = await f.repository.find(opened.id)
    await connection.db.transaction(async (tx) => {
      await tx
        .select({ id: liveWorkspaces.id })
        .from(liveWorkspaces)
        .where(eq(liveWorkspaces.id, opened.id))
        .for('update')
      const snapshot = await f.repository.readRuntimeContext(opened.id, f.session.id, f.blockId)
      expect(snapshot).not.toBeNull()
      expect(studioProjectContinuityReference(snapshot?.environment)).toEqual(
        studioProjectContinuityReference(project),
      )
      expect(snapshot?.binding?.lessonId).toBe(lessonId)
      expect(snapshot?.binding?.baselineId).toHaveLength(64)
      expect(snapshot?.workspace).not.toHaveProperty('project')
      expect(JSON.stringify(snapshot)).not.toContain('must-stay-in-database')
      expect(snapshot?.workspace.revision).toBe(claimed.revision)
      expect(snapshot?.workspace.leaseExpiresAt).toBe(claimed.leaseExpiresAt)
      expect(snapshot?.cohort?.sessions.map((item) => item.id)).toEqual([f.session.id])
    })
    expect(await f.repository.find(opened.id)).toEqual(original)
    expect(
      (await f.repository.readRuntimeContext(opened.id, f.session.id, randomUUID()))?.binding,
    ).toBeNull()
    await connection.db
      .insert(accountDeletionFences)
      .values({ accountId: f.child.accountId, createdAt: new Date() })
    await expect(
      f.repository.readRuntimeContext(opened.id, f.session.id, f.blockId),
    ).rejects.toThrow('exclusão')
  })

  test('criação concorrente mantém um projeto e dois autores não gravam a mesma revisão', async () => {
    const { service, repository, child, session, blockId } = await setup()
    // Concurrent opens of the same block keep ONE project (the per-block key is unique).
    const opened = await Promise.all([
      service.openForBlock(child, session.id, blockId),
      service.openForBlock(child, session.id, blockId),
    ])
    expect(opened[0]!.id).toBe(opened[1]!.id)
    const id = opened[0]!.id
    const devices = [randomUUID(), randomUUID()]
    const claims = await Promise.allSettled(
      devices.map((device) => service.claim(child, id, device, false)),
    )
    expect(claims.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    const workspace = (await repository.find(id))!
    const commands = ['Primeira edição', 'Edição concorrente'].map((name) => ({
      deviceId: workspace.writerDeviceId!,
      writerEpoch: workspace.writerEpoch,
      expectedRevision: 0,
      mutationId: randomUUID(),
      project: { ...workspace.project, name },
    }))
    const commits = await Promise.allSettled(
      commands.map((command) => service.commit(child, id, command)),
    )
    expect(commits.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    const saved = (await repository.find(id))!
    expect(saved.revision).toBe(1)
    const retry = commands.find((command) => command.project.name === saved.project.name)!
    expect((await service.commit(child, id, retry)).revision).toBe(1)
    const taken = await service.claim(child, id, randomUUID(), true)
    expect(taken.writerEpoch).toBeGreaterThan(saved.writerEpoch)
    const staleError = await service.commit(child, id, retry).then(
      () => null,
      (error) => error,
    )
    expect(staleError).toBeInstanceOf(Error)
    expect(staleError.message).toContain('autoria mudou')
    expect(await repository.listOwned(child.accountId, child.id)).toHaveLength(1)
    expect(await repository.listOwned(randomUUID(), child.id)).toEqual([])
  })

  test('o histórico das ajudas é gravado e relido (0262), sem regravar o projeto', async () => {
    const f = await setup()
    const opened = await f.service.openForBlock(f.child, f.session.id, f.blockId)
    const record = {
      id: randomUUID(),
      teacherId: f.teacher.id,
      teacherName: 'Professora',
      sessionId: f.session.id,
      requestedAt: '2026-11-07T17:01:00.000Z',
      acceptedAt: '2026-11-07T17:02:00.000Z',
      fromRevision: 1,
      toRevision: 3,
      endedAt: '2026-11-07T17:10:00.000Z',
      outcome: 'returned' as const,
    }
    await f.repository.transaction(opened.id, async ({ workspace }) => {
      expect(workspace.assistanceLog).toEqual([])
      workspace.assistanceLog = [record]
    })
    expect((await f.repository.find(opened.id))?.assistanceLog).toEqual([record])
  })

  test('an unrelated cohort can save while another workspace transaction is open', async () => {
    const a = await setup(),
      b = await setup()
    const first = await a.service.openForBlock(a.child, a.session.id, a.blockId)
    const second = await b.service.openForBlock(b.child, b.session.id, b.blockId)
    let release = () => {},
      entered = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    const locked = new Promise<void>((resolve) => {
      entered = resolve
    })
    const held = a.repository.transaction(first.id, async () => {
      entered()
      await gate
    })
    await locked
    const independent = b.repository.transaction(second.id, async () => true)
    try {
      expect(await Promise.race([independent, Bun.sleep(750).then(() => false)])).toBe(true)
    } finally {
      release()
      await Promise.all([held, independent])
    }
  })

  test('teacher lock prevents simultaneous assistance across independent cohorts', async () => {
    const a = await setup(),
      b = await setup()
    const first = await a.service.openForBlock(a.child, a.session.id, a.blockId)
    const second = await b.service.openForBlock(b.child, b.session.id, b.blockId)
    const teacherId = randomUUID()
    const now = new Date('2026-11-07T17:00:00Z')
    const results = await Promise.all(
      [first, second].map((item) =>
        a.repository.transaction(item.id, async (tx) => {
          if (await tx.teacherHasActiveWorkspace(teacherId, now)) return false
          await Bun.sleep(40)
          tx.workspace.writerId = teacherId
          tx.workspace.leaseExpiresAt = new Date(now.getTime() + 30_000).toISOString()
          tx.workspace.assistance = {
            id: randomUUID(),
            teacherId,
            teacherName: 'Ana',
            status: 'active',
            checkpointRevision: 0,
            requestedAt: now.toISOString(),
          }
          return true
        }),
      ),
    )
    expect(results.filter(Boolean)).toHaveLength(1)
  })

  test('a later lesson reuses the expired project and binds assistance to the current recording', async () => {
    const repository = new DrizzleLiveRepository(connection.db)
    let now = new Date('2026-11-07T17:00:00Z')
    const live = new LiveService(
      repository,
      () => now,
      { assertOwnership: async () => ({ name: 'Alice' }) },
      { mediaReady: true, courses: liveCourses },
    )
    const teacher: LiveActor = {
      id: randomUUID(),
      accountId: randomUUID(),
      name: 'Ana',
      staff: true,
    }
    const child: LiveActor = {
      id: randomUUID(),
      accountId: randomUUID(),
      name: 'Alice',
      staff: false,
    }
    const deviceId = randomUUID()
    const { course, lessons } = liveCourses.add({ lessons: 2 })
    // The same `chain` in both lessons: one project across the two encounters.
    const blocks = lessons.map((lesson) =>
      liveCourses.addStudioBlock(course.id, lesson.id, { chain: 'meu-jogo' }),
    )
    const { cohort, sessions } = await live.createCohort(teacher, course.id, {
      title: 'Turma',
      capacity: 2,
      accessDays: 1,
      teacherIds: [teacher.id],
      timeZone: 'America/Sao_Paulo',
      schedule: [
        { startsAt: now.toISOString(), endsAt: '2026-11-07T18:00:00Z' },
        { startsAt: '2026-11-14T17:00:00Z', endsAt: '2026-11-14T18:00:00Z' },
      ],
    })
    await live.updateCohort({ ...teacher, admin: true }, cohort.id, { status: 'open' })
    await live.enroll(teacher, cohort.id, {
      accountId: child.accountId,
      learnerId: child.id,
      learnerName: child.name,
    })
    const paused: string[] = []
    const service = new LiveWorkspaceService(
      new DrizzleLiveWorkspaceRepository(connection.db),
      live,
      () => now,
      {
        confirmPaused: async (id) => {
          paused.push(id)
        },
      },
    )
    const first = await service.openForBlock(child, sessions[0]!.id, blocks[0]!.blockId)
    let work = await service.claim(child, first.id, deviceId, false)
    work = await service.commit(child, work.id, {
      deviceId,
      writerEpoch: work.writerEpoch,
      expectedRevision: work.revision,
      mutationId: randomUUID(),
      project: { ...work.project, name: 'Cenário pronto' },
    })
    now = new Date('2026-11-14T17:00:00Z')
    const second = sessions[1]!
    let room = await live.control(teacher, second.id, 1, { kind: 'start' })
    room = await live.join(child, second.id, { deviceId, takeover: false })
    await live.control(teacher, second.id, room.occurrence!.version, {
      kind: 'admit',
      learnerId: child.id,
    })
    const current = service.forSession(second.id)
    const opened = await current.openForBlock(child, second.id, blocks[1]!.blockId)
    expect(opened.id).toBe(first.id)
    expect(opened.project.name).toBe('Cenário pronto')
    work = await current.claim(child, opened.id, deviceId, false)
    work = await current.requestAssistance(teacher, work.id)
    expect(work.assistance!.sessionId).toBe(second.id)
    await current.acceptAssistance(child, work.id, work.assistance!.id, {
      deviceId,
      writerEpoch: work.writerEpoch,
      expectedRevision: work.revision,
      mutationId: randomUUID(),
      project: work.project,
    })
    expect(paused).toEqual([second.occurrenceId])
    expect((await live.room(child, sessions[0]!.id)).access.canOpen).toBe(false)
    expect((await service.listOwned(child)).workspaces).toHaveLength(1)
  })

  test('checkpoint anterior à ajuda sobrevive à retenção e exclusão bloqueia novos commits', async () => {
    const { live, service, repository, teacher, child, session, deviceId, blockId } = await setup()
    let room = await live.control(teacher, session.id, 1, { kind: 'start' })
    await live.join(teacher, session.id, { deviceId: randomUUID(), takeover: false })
    room = await live.join(child, session.id, { deviceId, takeover: false })
    await live.control(teacher, session.id, room.occurrence!.version, {
      kind: 'admit',
      learnerId: child.id,
    })
    let workspace = await service.openForBlock(child, session.id, blockId)
    workspace = await service.claim(child, workspace.id, deviceId, false)
    workspace = await service.requestAssistance(teacher, workspace.id)
    workspace = await service.acceptAssistance(child, workspace.id, workspace.assistance!.id, {
      deviceId,
      writerEpoch: workspace.writerEpoch,
      expectedRevision: workspace.revision,
      mutationId: randomUUID(),
      project: workspace.project,
    })
    const checkpoint = workspace.revision
    const teacherDevice = randomUUID()
    workspace = await service.attachTeacher(teacher, workspace.id, teacherDevice)
    for (let index = 0; index < 23; index++)
      workspace = await service.commit(teacher, workspace.id, {
        deviceId: teacherDevice,
        writerEpoch: workspace.writerEpoch,
        expectedRevision: workspace.revision,
        mutationId: randomUUID(),
        project: { ...workspace.project, name: `Ajuda ${index}` },
      })
    const rows =
      await connection.sql`select revision from members.live_workspace_revisions where workspace_id = ${workspace.id}`
    expect(rows.some((row) => row.revision === checkpoint)).toBe(true)
    expect(rows.length).toBe(21)
    await connection.db
      .insert(accountDeletionFences)
      .values({ accountId: child.accountId, createdAt: new Date() })
    const deletionError = await service
      .commit(teacher, workspace.id, {
        deviceId: teacherDevice,
        writerEpoch: workspace.writerEpoch,
        expectedRevision: workspace.revision,
        mutationId: randomUUID(),
        project: workspace.project,
      })
      .then(
        () => null,
        (error) => error,
      )
    expect(deletionError).toBeInstanceOf(Error)
    expect(deletionError.message).toContain('exclusão')
    expect((await repository.find(workspace.id))?.revision).toBe(workspace.revision)
  }, 15_000)
})
