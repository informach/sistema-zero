import { describe, expect, test } from 'bun:test'
import { ProfileAgeBandsResponseSchema } from '@sistemazero/core/age-bands'
import { ReadProfileAgeBandsService } from '../../src/application/internal/read-profile-age-bands.service'
import type { ProfileAggregate } from '../../src/domain/profile/profile.aggregate'

const THEO = '11111111-1111-4111-8111-111111111111'
const SOFIA = '22222222-2222-4222-8222-222222222222'
const SEM_DATA = '33333333-3333-4333-8333-333333333333'
const ARQUIVADO = '44444444-4444-4444-8444-444444444444'

function service() {
  const profiles = [
    { id: THEO, birthDate: '2018-05-14' },
    { id: SOFIA, birthDate: '2017-09-12' },
    { id: SEM_DATA, birthDate: null },
  ] as unknown as ProfileAggregate[]
  return new ReadProfileAgeBandsService(
    { listActiveByIds: async (ids) => profiles.filter((profile) => ids.includes(profile.id)) },
    () => new Date('2026-12-07T15:00:00Z'),
  )
}

describe('faixa etária pela data de nascimento (S2S)', () => {
  test('devolve só a faixa, nunca a data nem o dia da mudança', async () => {
    const result = await service().execute({ profileIds: [THEO, SOFIA, SEM_DATA, ARQUIVADO, THEO] })
    expect(ProfileAgeBandsResponseSchema.parse(result)).toEqual(result)
    expect(result).toEqual({
      today: '2026-12-07',
      bands: [
        { profileId: THEO, band: 'explorador' },
        { profileId: SOFIA, band: 'construtor' },
        { profileId: SEM_DATA, band: null },
        { profileId: ARQUIVADO, band: null },
      ],
    })
    expect(JSON.stringify(result)).not.toContain('05-14')
    expect(JSON.stringify(result)).not.toContain('09-12')
  })

  test('recusa consulta vazia ou fora do formato', async () => {
    await expect(service().execute({ profileIds: [] })).rejects.toThrow()
    await expect(service().execute({ profileIds: ['nao-e-uuid'] })).rejects.toThrow()
  })
})
