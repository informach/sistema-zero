import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { Logger } from '@sistemazero/core/logging'
import { ProfileAdmissionWorker } from '../../src/application/maintenance/profile-admission-worker'
import { ProfileAdmissionService } from '../../src/application/profiles/profile-admission.service'
import type {
  ProfileAdmissionFailure,
  ProfileAdmissionJob,
  ProfileAdmissionRepository,
} from '../../src/domain/ports/profile-admission-repository.port'

const logger: Logger = { debug() {}, info() {}, warn() {}, error() {} }
const now = new Date('2026-10-18T12:00:00Z')
const job: ProfileAdmissionJob = {
  profileId: randomUUID(),
  accountUserId: randomUUID(),
  leaseId: randomUUID(),
  attempts: 1,
}

function repository() {
  const retries: { job: ProfileAdmissionJob; at: Date; failure: ProfileAdmissionFailure }[] = []
  const completed: ProfileAdmissionJob[] = []
  const port: ProfileAdmissionRepository = {
    async claimPending() {
      return []
    },
    async claimProfile() {
      return { ...job }
    },
    async complete(claim) {
      completed.push({ ...claim })
      return 'ready'
    },
    async retry(claim, _, at, failure) {
      retries.push({ job: { ...claim }, at, failure })
      return true
    },
  }
  return { port, retries, completed }
}

test('Members failure retains the same leased profile and schedules durable retry', async () => {
  const { port, retries, completed } = repository()
  const admission = new ProfileAdmissionService(
    port,
    {
      async initialize() {
        throw new Error('unavailable')
      },
    },
    () => now,
    logger,
  )
  await admission.tryProfile(job.profileId, job.accountUserId)
  expect(completed).toEqual([])
  expect(retries).toEqual([
    { job, at: new Date(now.getTime() + 1_000), failure: 'MEMBERS_UNAVAILABLE' },
  ])
})

test('initializing seed cannot ACK a profile into ready', async () => {
  const { port, retries, completed } = repository()
  const admission = new ProfileAdmissionService(
    port,
    {
      async initialize() {
        return 'not_ready'
      },
    },
    () => now,
    logger,
  )
  await admission.tryProfile(job.profileId, job.accountUserId)
  expect(completed).toEqual([])
  expect(retries[0]?.failure).toBe('JOURNEY_NOT_READY')
})

test('admission captures the lease before the remote wait and accepts cancellation after purge', async () => {
  const { port, retries, completed } = repository()
  const mutable = { ...job }
  port.claimProfile = async () => mutable
  port.complete = async (claim) => {
    completed.push({ ...claim })
    return 'cancelled'
  }
  const admission = new ProfileAdmissionService(
    port,
    {
      async initialize(owner) {
        expect(owner).toEqual({ profileId: job.profileId, accountUserId: job.accountUserId })
        mutable.profileId = randomUUID()
        mutable.accountUserId = randomUUID()
        mutable.leaseId = randomUUID()
        return 'admitted'
      },
    },
    () => now,
    logger,
  )
  await admission.tryProfile(job.profileId, job.accountUserId)
  expect(completed).toEqual([job])
  expect(retries).toEqual([])
})

test('one cycle has a bounded count and never preclaims leases behind a slow remote call', async () => {
  const { port } = repository()
  const limits: number[] = []
  let admitted = 0
  port.claimPending = async (_, __, limit) => {
    limits.push(limit)
    return [{ ...job }]
  }
  const admission = new ProfileAdmissionService(
    port,
    {
      async initialize() {
        admitted++
        return 'admitted'
      },
    },
    () => now,
    logger,
  )
  expect(await admission.runCycle()).toBe(20)
  expect(admitted).toBe(20)
  expect(limits).toEqual(Array(20).fill(1))
})

test('one existing worker alternates canonical and legacy work within its bounded cycle', async () => {
  const { port } = repository(),
    order: string[] = []
  port.claimPending = async () => {
    order.push('legacy')
    return [{ ...job }]
  }
  const admission = new ProfileAdmissionService(
    port,
    {
      async initialize() {
        return 'admitted'
      },
    },
    () => now,
    logger,
    {
      async processNext() {
        order.push('family')
        return true
      },
    },
  )
  expect(await admission.runCycle()).toBe(20)
  expect(order).toEqual(Array.from({ length: 20 }, (_, i) => (i % 2 === 0 ? 'family' : 'legacy')))
})

test('worker starts at boot, schedules another cycle and drains its active cycle at stop', async () => {
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  let started!: () => void
  const secondStarted = new Promise<void>((resolve) => {
    started = resolve
  })
  let cycles = 0
  let continueCycle: (() => boolean) | undefined
  const worker = new ProfileAdmissionWorker(
    {
      async runCycle(shouldContinue) {
        cycles++
        continueCycle = shouldContinue
        if (cycles === 2) {
          started()
          await gate
        }
        return 0
      },
    },
    logger,
    5,
  )
  worker.start()
  try {
    await secondStarted
    expect(cycles).toBe(2)
    expect(continueCycle?.()).toBe(true)
    let stopped = false
    const stop = worker.stop().then(() => {
      stopped = true
    })
    await Promise.resolve()
    expect(stopped).toBe(false)
    expect(continueCycle?.()).toBe(false)
    release()
    await stop
    expect(stopped).toBe(true)
  } finally {
    release()
    await worker.stop()
  }
})

test('C3: o perfil assumido da escola leva a origem da matrícula ao Members, nunca só a conta', async () => {
  const { port, completed } = repository()
  const institution = {
    institutionId: randomUUID(),
    registrationId: randomUUID(),
    authCreatedAtUTC6: '2026-11-02T10:00:00.123456Z',
  }
  port.claimProfile = async () => ({ ...job, institution })
  const seen: unknown[] = []
  const admission = new ProfileAdmissionService(
    port,
    {
      async initialize(owner) {
        seen.push(owner)
        return 'admitted'
      },
    },
    () => now,
    logger,
  )
  await admission.tryProfile(job.profileId, job.accountUserId)
  expect(seen).toEqual([
    { profileId: job.profileId, accountUserId: job.accountUserId, institution },
  ])
  expect(completed).toEqual([{ ...job, institution }])
})

test('C3: o perfil da conta continua sem origem da escola no pedido', async () => {
  const { port } = repository()
  const seen: unknown[] = []
  const admission = new ProfileAdmissionService(
    port,
    {
      async initialize(owner) {
        seen.push(owner)
        return 'admitted'
      },
    },
    () => now,
    logger,
  )
  await admission.tryProfile(job.profileId, job.accountUserId)
  expect(seen).toEqual([{ profileId: job.profileId, accountUserId: job.accountUserId }])
})

test('revisão do C3: o job sem origem lida espera sozinho; o Members nem é chamado', async () => {
  const { port, retries, completed } = repository()
  port.claimProfile = async () => ({ ...job, originUnavailable: true })
  let called = false
  const admission = new ProfileAdmissionService(
    port,
    {
      async initialize() {
        called = true
        return 'admitted'
      },
    },
    () => now,
    logger,
  )
  await admission.tryProfile(job.profileId, job.accountUserId)
  expect(called).toBe(false)
  expect(completed).toEqual([])
  expect(retries).toEqual([
    {
      job: { ...job, originUnavailable: true },
      at: new Date(now.getTime() + 1_000),
      failure: 'ORIGIN_UNAVAILABLE',
    },
  ])
})

test('revisão do C3: um job sem origem não para o ciclo; o próximo é admitido', async () => {
  const { port, retries, completed } = repository()
  const next = { ...job, profileId: randomUUID(), leaseId: randomUUID() }
  const claims = [{ ...job, originUnavailable: true as const }, next]
  port.claimPending = async () => {
    const claimed = claims.shift()
    return claimed ? [claimed] : []
  }
  const admitted: string[] = []
  const admission = new ProfileAdmissionService(
    port,
    {
      async initialize(owner) {
        admitted.push(owner.profileId)
        return 'admitted'
      },
    },
    () => now,
    logger,
  )
  expect(await admission.runCycle()).toBe(2)
  expect(admitted).toEqual([next.profileId])
  expect(completed).toEqual([next])
  expect(retries.map((retry) => [retry.job.profileId, retry.failure])).toEqual([
    [job.profileId, 'ORIGIN_UNAVAILABLE'],
  ])
})

test('revisão do C3: a recusa institucional do Members na rota da conta nunca marca pronto', async () => {
  const { port, retries, completed } = repository()
  const admission = new ProfileAdmissionService(
    port,
    {
      async initialize() {
        return 'institutional_origin'
      },
    },
    () => now,
    logger,
  )
  await admission.tryProfile(job.profileId, job.accountUserId)
  expect(completed).toEqual([])
  expect(retries).toEqual([
    { job, at: new Date(now.getTime() + 1_000), failure: 'INSTITUTIONAL_ROUTE_REQUIRED' },
  ])
})
