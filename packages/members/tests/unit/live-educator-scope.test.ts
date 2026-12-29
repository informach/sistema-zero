import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ValidationError } from '@sistemazero/core/errors'
import { LiveService } from '../../src/application/live/live.service'
import { LiveAccessError, LiveNotFoundError } from '../../src/domain/live/live.errors'
import type { LiveActor } from '../../src/domain/ports/live-repository.port'
import { InMemoryLiveCourses, InMemoryLiveRepository } from '../fakes/live-in-memory'

const admin: LiveActor = {
  id: randomUUID(),
  accountId: randomUUID(),
  name: 'Clara',
  staff: true,
  admin: true,
}
/** Professora sem papel de equipe interna (papel `professor`). */
const lia: LiveActor = {
  id: randomUUID(),
  accountId: randomUUID(),
  name: 'Lia',
  staff: false,
  educator: true,
}
/** Monitora, também fora da equipe interna. */
const mel: LiveActor = { ...lia, id: randomUUID(), accountId: randomUUID(), name: 'Mel' }
/** Educadora de outra turma. */
const eva: LiveActor = { ...lia, id: randomUUID(), accountId: randomUUID(), name: 'Eva' }
const startsAt = '2026-11-07T17:00:00.000Z'
const rejection = (operation: Promise<unknown>) =>
  operation.then(
    () => null,
    (error) => error,
  )

async function setup() {
  let now = new Date(startsAt)
  const changed: string[] = []
  const repository = new InMemoryLiveRepository()
  const courses = new InMemoryLiveCourses()
  const { course } = courses.add({ lessons: 1, sections: 2 })
  const live = new LiveService(
    repository,
    () => now,
    { assertOwnership: async () => ({ name: 'Bia' }) },
    {
      mediaReady: true,
      courses,
      onPermissionsChanged: async (id) => {
        changed.push(id)
      },
    },
  )
  const { cohort, sessions } = await live.createCohort(admin, course.id, {
    title: 'Turma de sábado',
    timeZone: 'America/Sao_Paulo',
    capacity: 8,
    accessDays: 30,
    teacherIds: [lia.id, mel.id],
    schedule: [{ startsAt, endsAt: '2026-11-07T18:00:00.000Z' }],
  })
  return {
    live,
    repository,
    cohort,
    session: sessions[0]!,
    changed,
    setTime: (value: string) => {
      now = new Date(value)
    },
  }
}

describe('educadora com escopo por oficina (Etapa 4, decisão 11)', () => {
  test('a professora sem papel de equipe conduz só a turma em que está', async () => {
    const f = await setup()
    await f.live.updateCohort(admin, f.cohort.id, { status: 'open' })
    const room = await f.live.room(lia, f.session.id)
    expect(room.role).toBe('teacher')
    const started = await f.live.control(lia, f.session.id, undefined, { kind: 'start' })
    expect(started.occurrence?.state).toBe('live')
    const occurrenceId = started.occurrence!.id
    expect((await f.live.authorizeMedia(lia, occurrenceId, randomUUID())).role).toBe('teacher')
    expect(await rejection(f.live.authorizeMedia(eva, occurrenceId, randomUUID()))).toBeInstanceOf(
      LiveNotFoundError,
    )
    expect((await f.live.enrollments(lia, f.cohort.id)).enrollments).toEqual([])
    // Outra educadora não vê nem conduz esta turma.
    expect(await rejection(f.live.enrollments(eva, f.cohort.id))).toBeInstanceOf(LiveNotFoundError)
    expect((await f.live.room(eva, f.session.id).catch((error) => error)).role).not.toBe('teacher')
  })

  test('o escopo decide a ação: a monitora ajuda, não conduz; vencido, sai da sala', async () => {
    const f = await setup()
    await f.live.updateCohort(admin, f.cohort.id, {
      status: 'open',
      educatorScopes: {
        [mel.id]: { role: 'monitor', actions: ['assist'], validUntil: '2026-11-07T17:30:00.000Z' },
      },
    })
    expect((await f.live.room(mel, f.session.id)).role).toBe('teacher')
    expect(
      await rejection(f.live.control(mel, f.session.id, undefined, { kind: 'start' })),
    ).toBeInstanceOf(LiveAccessError)
    // A gravação é ação própria: a monitora sem `review_recording` não a gerencia.
    expect(await rejection(f.live.recordingVimeo(mel, f.session.occurrenceId))).toBeInstanceOf(
      LiveNotFoundError,
    )
    f.setTime('2026-11-07T17:31:00.000Z')
    expect((await f.live.room(mel, f.session.id).catch((error) => error)).role).not.toBe('teacher')
  })

  test('mudar o escopo é da administração, validado, auditado e corta as permissões da sala', async () => {
    const f = await setup()
    expect(
      await rejection(
        f.live.updateCohort(admin, f.cohort.id, {
          educatorScopes: {
            [lia.id]: { role: 'professor', actions: ['assist'], validUntil: null },
            [mel.id]: { role: 'monitor', actions: ['assist'], validUntil: null },
          },
        }),
      ),
    ).toBeInstanceOf(ValidationError)
    expect(
      await rejection(
        f.live.updateCohort(lia, f.cohort.id, {
          educatorScopes: { [mel.id]: { role: 'monitor', actions: ['assist'], validUntil: null } },
        }),
      ),
    ).toBeInstanceOf(LiveAccessError)
    f.changed.length = 0
    const updated = await f.live.updateCohort(admin, f.cohort.id, {
      educatorScopes: {
        [mel.id]: { role: 'tutor', actions: ['assist', 'review_recording'], validUntil: null },
      },
    })
    expect(updated.educatorScopes?.[mel.id]?.role).toBe('tutor')
    expect(f.changed).toEqual([f.session.occurrenceId])
    expect(f.repository.auditLog.map((item) => item.action)).toContain(
      'cohort.educator-scopes-changed',
    )
    // `null` volta ao padrão: todas as ações para quem está na turma.
    const reset = await f.live.updateCohort(admin, f.cohort.id, { educatorScopes: null })
    expect(reset.educatorScopes).toBeUndefined()
  })
})
