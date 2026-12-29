import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ValidationError } from '@sistemazero/core/errors'
import { LIVE_RECORDING_TERMS_VERSION, type LiveCreateCohort } from '@sistemazero/core/live'
import { LiveService } from '../../src/application/live/live.service'
import {
  LiveAccessError,
  LiveConflictError,
  LiveNotFoundError,
} from '../../src/domain/live/live.errors'
import { admitLiveRecording } from '../../src/domain/live/recording-admission'
import type { LiveActor } from '../../src/domain/ports/live-repository.port'
import { liveCurrentActorsFixture, liveReplayActor } from '../fakes/live-current-actors'
import { InMemoryLiveCourses, InMemoryLiveRepository } from '../fakes/live-in-memory'
import { liveParentAuthorityFixture } from '../fakes/live-parent-authority'

const admin: LiveActor = {
  id: randomUUID(),
  accountId: randomUUID(),
  name: 'Clara',
  staff: true,
  admin: true,
}
const ana: LiveActor = { id: randomUUID(), accountId: randomUUID(), name: 'Ana', staff: true }
const familyAccount = randomUUID()
/** The child's profile session: never decides for the family. */
const bia: LiveActor = { id: randomUUID(), accountId: familyAccount, name: 'Bia', staff: false }
/** The account holding the seat: the one that decides. */
const family: LiveActor = {
  id: familyAccount,
  accountId: familyAccount,
  name: 'Responsável',
  staff: false,
  subjectKind: 'adult_account',
  sessionKind: 'regular',
  sessionId: randomUUID(),
  sessionExpiresAt: '2030-01-01T00:00:00.000Z',
}
const policy = { purpose: 'cohort_replay', retentionDays: 30 } as const
const startsAt = '2026-12-10T14:00:00.000Z'
const endsAt = '2026-12-10T15:00:00.000Z'
const base: LiveCreateCohort = {
  title: 'Turma de quinta',
  timeZone: 'America/Sao_Paulo',
  capacity: 8,
  accessDays: 60,
  teacherIds: [ana.id],
  schedule: [{ startsAt, endsAt }],
}
const rejection = (operation: Promise<unknown>) =>
  operation.then(
    () => null,
    (error) => error,
  )

async function setup(input: Partial<LiveCreateCohort> = {}) {
  let now = new Date(startsAt)
  const repository = new InMemoryLiveRepository()
  const courses = new InMemoryLiveCourses()
  const { course } = courses.add({ lessons: 1, sections: 2, audience: 'kids' })
  const live = new LiveService(
    repository,
    () => now,
    { assertOwnership: async () => ({ name: 'Bia' }) },
    {
      mediaReady: true,
      courses,
      parentAuthority: liveParentAuthorityFixture(
        () => now,
        new Map([[family.id, family.sessionId!]]),
        new Map([[family.id, new Set([bia.id])]]),
      ),
      currentActors: liveCurrentActorsFixture(() => now, new Map([[ana.id, 'professor']])),
    },
  )
  const { cohort, sessions } = await live.createCohort(admin, course.id, { ...base, ...input })
  await live.updateCohort(admin, cohort.id, { status: 'open' })
  const enrollment = await live.enroll(admin, cohort.id, {
    accountId: familyAccount,
    learnerId: bia.id,
    learnerName: bia.name,
  })
  const session = sessions[0]!
  return {
    live,
    repository,
    course,
    cohort,
    session,
    enrollment,
    gate: async () => (await live.room(ana, session.id)).recordingGate,
    setTime: (date: string) => {
      now = new Date(date)
    },
  }
}

describe('gravação do encontro online: política e autorização (proposta Família, Etapa 4)', () => {
  test('sem política a gravação fica desligada; só a professora vê o motivo', async () => {
    const f = await setup()
    expect(f.cohort.recordingPolicy).toBeUndefined()
    expect(await f.gate()).toEqual({ status: 'off' })
    const learnerRoom = await f.live.room(bia, f.session.id)
    expect('recordingGate' in learnerRoom).toBe(false)
  })

  test('presencial não aceita política e o prazo tem de 1 a 90 dias', async () => {
    const f = await setup()
    const create = (input: Partial<LiveCreateCohort>) =>
      rejection(f.live.createCohort(admin, f.course.id, { ...base, ...input }))
    const onsite = await create({ deliveryMode: 'onsite', recordingPolicy: policy })
    expect(onsite).toBeInstanceOf(ValidationError)
    expect(onsite.message).toBe('Encontro presencial não tem gravação.')
    const tooLong = await create({ recordingPolicy: { ...policy, retentionDays: 91 } })
    expect(tooLong).toBeInstanceOf(ValidationError)
    expect(tooLong.message).toBe('A gravação fica guardada de 1 a 90 dias.')
    const onsiteRoom = await setup({ deliveryMode: 'onsite' })
    expect(await onsiteRoom.gate()).toEqual({ status: 'onsite' })
  })

  test('a família autoriza o assento; equipe, perfil da criança e texto antigo não decidem', async () => {
    const f = await setup({ recordingPolicy: policy })
    expect(f.cohort.recordingPolicy).toEqual(policy)
    expect(await f.gate()).toEqual({ status: 'missing-consent', missing: 1 })

    const decide = (actor: LiveActor, termsVersion = LIVE_RECORDING_TERMS_VERSION) =>
      rejection(
        f.live.decideRecordingConsent(actor, f.enrollment.id, {
          granted: true,
          termsVersion,
          policy,
        }),
      )
    expect(await decide(admin)).toBeInstanceOf(LiveAccessError)
    expect(await decide(bia)).toBeInstanceOf(LiveAccessError)
    expect(await decide({ ...family, id: randomUUID(), accountId: randomUUID() })).toBeInstanceOf(
      LiveAccessError,
    )
    const outdated = await decide(family, 'gravacao-encontro-antiga')
    expect(outdated).toBeInstanceOf(LiveConflictError)
    expect(await f.gate()).toEqual({ status: 'missing-consent', missing: 1 })

    const granted = await f.live.decideRecordingConsent(family, f.enrollment.id, {
      granted: true,
      termsVersion: LIVE_RECORDING_TERMS_VERSION,
      policy,
    })
    expect(granted.recordingConsent).toMatchObject({
      granted: true,
      termsVersion: LIVE_RECORDING_TERMS_VERSION,
      policy,
      decidedBy: family.id,
    })
    expect(await f.gate()).toEqual({ status: 'allowed' })

    await f.live.decideRecordingConsent(family, f.enrollment.id, {
      granted: false,
      termsVersion: LIVE_RECORDING_TERMS_VERSION,
      policy,
    })
    expect(await f.gate()).toEqual({ status: 'missing-consent', missing: 1 })
  })

  test('mudar o prazo invalida a autorização dada para o prazo antigo', async () => {
    const f = await setup({ recordingPolicy: policy })
    await f.live.decideRecordingConsent(family, f.enrollment.id, {
      granted: true,
      termsVersion: LIVE_RECORDING_TERMS_VERSION,
      policy,
    })
    expect(await f.gate()).toEqual({ status: 'allowed' })
    await f.live.updateCohort(admin, f.cohort.id, {
      recordingPolicy: { ...policy, retentionDays: 60 },
    })
    expect(await f.gate()).toEqual({ status: 'missing-consent', missing: 1 })
    await f.live.updateCohort(admin, f.cohort.id, { recordingPolicy: null })
    expect(await f.gate()).toEqual({ status: 'off' })
  })

  test('turma sem política recusa a decisão', async () => {
    const f = await setup()
    const refused = await rejection(
      f.live.decideRecordingConsent(family, f.enrollment.id, {
        granted: true,
        termsVersion: LIVE_RECORDING_TERMS_VERSION,
        policy,
      }),
    )
    expect(refused).toBeInstanceOf(LiveConflictError)
    expect(refused.message).toBe('Esta turma não grava os encontros.')
  })

  test('a gravação guarda o prazo e some para todos depois dele', async () => {
    const f = await setup({ recordingPolicy: policy })
    const occurrenceId = f.session.occurrenceId
    const storageKey = `live/recordings/${occurrenceId}/parte-1.webm`
    await f.live.decideRecordingConsent(family, f.enrollment.id, {
      granted: true,
      termsVersion: LIVE_RECORDING_TERMS_VERSION,
      policy,
    })
    await f.repository.roomTransaction({ occurrenceId }, (aggregate) =>
      admitLiveRecording(aggregate, occurrenceId, new Date(startsAt)),
    )
    await f.live.setRecordingState(occurrenceId, { state: 'recording', storageKey })
    const review = await f.live.setRecordingState(occurrenceId, { state: 'review' })
    expect(review.retainUntil).toBe('2027-01-09T15:00:00.000Z')
    expect(
      (await f.live.recording(liveReplayActor(ana, 'adult_account'), f.session.id)).storageKey,
    ).toBe(storageKey)
    expect((await f.live.room(ana, f.session.id)).recordings).toHaveLength(1)

    f.setTime('2027-01-09T15:00:00.000Z')
    expect(
      await rejection(f.live.recording(liveReplayActor(ana, 'adult_account'), f.session.id)),
    ).toBeInstanceOf(LiveNotFoundError)
    expect((await f.live.room(ana, f.session.id)).recordings).toHaveLength(0)
  })
})
