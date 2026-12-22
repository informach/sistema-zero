import { expect, test } from 'bun:test'
import { GuardianService } from '../../src/application/guardians/guardian.service'
import { ArchiveProfileService } from '../../src/application/profiles/archive-profile.service'

const ACCOUNT = '22222222-2222-4222-8222-222222222222'
const PROFILE = '33333333-3333-4333-8333-333333333333'
const GUARDIAN = '44444444-4444-4444-8444-444444444444'
const NOW = new Date('2027-01-10T00:00:00.000Z')

function archiving(archived: boolean) {
  const notices: string[] = []
  const profiles = {
    async findById() {
      return { belongsTo: (id: string) => id === ACCOUNT, isArchived: false }
    },
    async archiveOwned() {
      return archived
    },
  }
  const service = new ArchiveProfileService(
    profiles as never,
    () => NOW,
    (id) => notices.push(id),
  )
  return { service, notices }
}

test('Multiplayer 5.5c: arquivar o perfil avisa as salas na hora, só se arquivou', async () => {
  const done = archiving(true)
  await done.service.execute({ profileId: PROFILE, accountUserId: ACCOUNT } as never)
  expect(done.notices).toEqual([PROFILE])
  const failed = archiving(false)
  await expect(
    failed.service.execute({ profileId: PROFILE, accountUserId: ACCOUNT } as never),
  ).rejects.toThrow()
  expect(failed.notices).toEqual([])
})

test('Multiplayer 5.5c: retirar a guarda avisa pela criança e pela conta de quem a perdeu', async () => {
  const notices: unknown[] = []
  const outcomes = ['revoked', 'version_conflict'] as const
  for (const outcome of outcomes) {
    const families = {
      async revokeCompanion() {
        return outcome === 'revoked'
          ? { outcome, authorizationVersion: 2 }
          : { outcome: 'version_conflict' }
      },
    }
    const service = new GuardianService(
      families as never,
      () => NOW,
      (input) => notices.push(input),
    )
    const run = service.revokeCompanion(
      {
        kind: 'adult',
        actorId: ACCOUNT,
        sessionId: ACCOUNT,
        effectiveProfileId: null,
        supportCaseId: null,
      } as never,
      {
        profileId: PROFILE,
        guardianUserId: GUARDIAN,
        expectedVersion: 1,
        requestId: '55555555-5555-4555-8555-555555555555',
      },
      true,
    )
    if (outcome === 'revoked') await run
    else await expect(run).rejects.toThrow()
  }
  // Só a retirada que aconteceu avisa.
  expect(notices).toEqual([{ guardianUserId: GUARDIAN, profileId: PROFILE }])
})

test('Multiplayer 5.5d: sair da conta avisa pela conta; o suporte e o token desconhecido não', async () => {
  const { LogoutService } = await import('../../src/application/logout/logout.service')
  const notices: string[] = []
  const records = new Map<string, Record<string, unknown>>()
  const refreshTokens = {
    async findByHash(hash: string) {
      return records.get(hash) ?? null
    },
    async revokeFamily() {},
    async revokeAllForUser() {},
  }
  const { sha256Hex } = await import('@sistemazero/core/security')
  records.set(sha256Hex('proprio'), { userId: ACCOUNT, familyId: PROFILE, kidsContext: null })
  records.set(sha256Hex('suporte'), {
    userId: ACCOUNT,
    familyId: PROFILE,
    kidsContext: null,
    impersonatorUserId: GUARDIAN,
  })
  const service = new LogoutService(refreshTokens as never, (id) => notices.push(id))
  await service.execute({ refreshToken: 'desconhecido' })
  await service.execute({ refreshToken: 'suporte' })
  expect(notices).toEqual([])
  await service.execute({ refreshToken: 'proprio' })
  expect(notices).toEqual([ACCOUNT])
})

test('Multiplayer 5.5e: trocar a senha derruba as sessões e avisa pela conta; senha errada não', async () => {
  const { ChangeMyPasswordService } = await import(
    '../../src/application/me/change-password.service'
  )
  const notices: string[] = []
  const revoked: string[] = []
  const user = {
    id: ACCOUNT,
    version: 1,
    passwordHash: 'h',
    changePassword(hash: string) {
      this.passwordHash = hash
    },
  }
  const service = new ChangeMyPasswordService(
    {
      async findById() {
        return user
      },
      async update() {
        return true
      },
    } as never,
    {
      async revokeAllForUser(id: string) {
        revoked.push(id)
      },
    } as never,
    {
      async verify(password: string) {
        return password === 'certa'
      },
      async hash() {
        return 'nova'
      },
    } as never,
    { passwordMinLength: 8 },
    (id) => notices.push(id),
  )
  await expect(
    service.execute({ userId: ACCOUNT, currentPassword: 'errada', newPassword: 'senha-nova-1' }),
  ).rejects.toThrow()
  expect(notices).toEqual([])
  await service.execute({ userId: ACCOUNT, currentPassword: 'certa', newPassword: 'senha-nova-1' })
  expect(revoked).toEqual([ACCOUNT])
  expect(notices).toEqual([ACCOUNT])
})
