import { expect, test } from 'bun:test'
import { MyClassService } from '../../src/application/live/my-class.service'
import type { AuthGateway } from '../../src/domain/ports/auth-gateway.port'

test('Nossa turma: a turma ao vivo com os colegas e o nome; sem turma, só a faixa', async () => {
  const service = new MyClassService({
    reader: {
      classroomsOf: async (id) =>
        id === 'bia'
          ? [{ cohortId: 'c1', title: 'Oficina de sábado', classmateIds: ['caio', 'luna'] }]
          : [],
    },
    auth: {
      getProfileIdentities: async (ids: string[]) =>
        new Map(
          ids.filter((id) => id === 'caio').map((id) => [id, { firstName: 'Caio', public: false }]),
        ),
    } as unknown as AuthGateway,
  })
  expect(await service.read('bia')).toEqual({
    classroom: {
      cohortId: 'c1',
      title: 'Oficina de sábado',
      classmates: [
        { profileId: 'caio', firstName: 'Caio' },
        { profileId: 'luna', firstName: null },
      ],
    },
  })
  expect(await service.memberIds('bia')).toEqual(['bia', 'caio', 'luna'])
  expect(await service.read('theo')).toEqual({ classroom: null })
  expect(await service.memberIds('theo')).toEqual([])
})
