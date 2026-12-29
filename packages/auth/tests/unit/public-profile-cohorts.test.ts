import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { GetPublicProfileService } from '../../src/application/profiles/get-public-profile.service'
import { ProfileAggregate } from '../../src/domain/profile/profile.aggregate'
import { InMemoryProfileRepository } from '../fakes/in-memory'

test('identidade pública exige visitante compatível, opt-in e faixa pessoal atual no aniversário', async () => {
  let at = new Date('2026-12-09T12:00:00Z')
  const repo = new InMemoryProfileRepository(),
    service = new GetPublicProfileService(repo, () => at)
  const make = async (birthDate: string | null) => {
    const id = randomUUID(),
      account = randomUUID()
    repo.seed(
      ProfileAggregate.restore({
        id,
        accountUserId: account,
        name: 'Nome privado',
        publicNickname: 'Apelido',
        identityConfirmedAt: at,
        birthDate,
        publicProfileEnabled: true,
        avatarUrl: null,
        whatsapp: null,
        voiceInputEnabled: false,
        voiceInputEnabledAt: null,
        status: 'active',
        admissionState: 'ready',
        sortOrder: 0,
        createdAt: at,
        updatedAt: at,
      }),
    )
    return { id, account }
  }
  const child = await make('2016-01-01'),
    birthday = await make('2008-12-10'),
    adult = await make('2006-01-01')
  expect((await service.execute(birthday.id, { profileId: child.id })).name).toBe('Apelido')
  at = new Date('2026-12-10T12:00:00Z')
  await expect(service.execute(birthday.id, { profileId: child.id })).rejects.toThrow()
  expect((await service.execute(birthday.id, { profileId: adult.id })).name).toBe('Apelido')
  expect((await service.execute(child.id, { accountId: child.account })).name).toBe('Apelido')
  await expect(service.execute(child.id, { accountId: randomUUID() })).rejects.toThrow()
  await expect(service.execute(child.id)).rejects.toThrow()
  for (const birth of ['2020-01-01', '2018-01-01', null]) {
    const young = await make(birth)
    await expect(service.execute(child.id, { profileId: young.id })).rejects.toThrow()
  }
})
