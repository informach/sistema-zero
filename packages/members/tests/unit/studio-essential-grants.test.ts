import { expect, test } from 'bun:test'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import { studioEssentialPackage } from '@sistemazero/studio/essential-packages'
import { GetStudioUnlocksService } from '../../src/application/studio-unlocks/get-studio-unlocks.service'
import type { LearnerBandReading } from '../../src/domain/learner-band/learner-band-snapshot'
import { UNKNOWN_LEARNER_BAND_READING } from '../../src/domain/learner-band/learner-band-snapshot'
import type { StudioBandGrant } from '../../src/domain/ports/studio-unlock-repository.port'
import { silentLogger } from '../fakes/in-memory'

function fixture(initial: AgeBand | null, checkAdult = false) {
  let band = initial
  const frozen: StudioBandGrant[] = []
  const course = [{ courseId: 'course', blocks: ['sz_g2d_create_ship', 'sz_g2d_create_sprite'] }]
  let writes = 0
  let fail = false
  const service = new GetStudioUnlocksService(
    { listStudioUnlocksByCourse: async () => course } as never,
    { listGrants: async () => [], freezeGrants: async () => {} } as never,
    silentLogger,
    {
      adult: checkAdult
        ? {
            actors: {
              resolve: async () => {
                throw new Error('Não há SID na reserva selada')
              },
            },
            clock: () => new Date(),
          }
        : undefined,
      bands: {
        readings: async (ids) =>
          new Map(
            ids.map((id) => [
              id,
              {
                ...UNKNOWN_LEARNER_BAND_READING,
                ageBand: band,
                view: { ...UNKNOWN_LEARNER_BAND_READING.view, band: 'visionario' },
              } as LearnerBandReading,
            ]),
          ),
      },
      grants: {
        listBandGrants: async () => structuredClone(frozen),
        freezeBandGrants: async (_owner, _audience, grants) => {
          if (fail) throw Error('storage unavailable')
          writes++
          for (const grant of grants) {
            const previous = frozen.find(
              (item) => item.band === grant.band && item.version === grant.version,
            )
            if (previous) previous.blocks = [...new Set([...previous.blocks, ...grant.blocks])]
            else frozen.push(structuredClone(grant))
          }
        },
      },
    },
  )
  return {
    service,
    frozen,
    course,
    writes: () => writes,
    setBand: (next: AgeBand | null) => {
      band = next
    },
    fail: () => {
      fail = true
    },
  }
}

for (const band of AGE_BANDS)
  test(`${band}: recebe essenciais uma vez sem passagem fictícia por outras faixas`, async () => {
    const f = fixture(band)
    const first = await f.service.execute('child', 'kids', 'account')
    for (const id of studioEssentialPackage(band)!.blocks) expect(first.blocks).toContain(id)
    expect(new Set(first.blocks).size).toBe(first.blocks.length)
    expect(f.frozen.map((grant) => grant.band)).toEqual([band])
    await f.service.execute('child', 'kids', 'account')
    expect(f.writes()).toBe(1)
  })
test('retém faixa anterior, curso e as duas origens de um mesmo bloco', async () => {
  const f = fixture('faisca')
  const first = await f.service.execute('child', 'kids', 'account')
  f.setBand('construtor')
  const next = await f.service.execute('child', 'kids', 'account')
  for (const id of first.blocks) expect(next.blocks).toContain(id)
  expect(next.blocks.filter((id) => id === 'sz_g2d_create_sprite')).toHaveLength(1)
  expect(f.frozen.map((grant) => grant.band)).toEqual(['faisca', 'construtor'])
  f.setBand(null)
  f.course.length = 0
  const unknown = await f.service.execute('child', 'kids', 'account')
  for (const id of studioEssentialPackage('faisca')!.blocks) expect(unknown.blocks).toContain(id)
  expect(f.writes()).toBe(2)
})
test('faixa visual da turma não vira concessão pessoal; sem idade não concede', async () => {
  const f = fixture(null)
  await f.service.execute('child', 'kids', 'account')
  expect(f.frozen).toEqual([])
  expect(f.writes()).toBe(0)
})
test('leitura pura serve apenas essenciais confirmados, sem gravar', async () => {
  const f = fixture('construtor')
  await f.service.read('child', 'kids')
  expect(f.writes()).toBe(0)
  expect(f.frozen).toEqual([])
  await f.service.execute('child', 'kids', 'account')
  f.setBand(null)
  expect((await f.service.read('child', 'kids')).blocks).toContain('sz_g2d_setup_stage')
  expect(f.writes()).toBe(1)
})
test('falha de confirmação não apresenta concessão como salva', async () => {
  const f = fixture('faisca')
  f.fail()
  await expect(f.service.execute('child', 'kids', 'account')).rejects.toThrow('storage unavailable')
  expect(f.frozen).toEqual([])
})
test('conta adulta recebe Realizador sem histórico infantil', async () => {
  const f = fixture(null)
  await f.service.execute('adult', 'adult', 'adult')
  expect(f.frozen.map((grant) => grant.band)).toEqual(['realizador'])
})

test('celebração de curso não inclui essenciais, mesmo depois de confirmados no acervo', async () => {
  const f = fixture('construtor')
  await f.service.execute('child', 'kids', 'account')
  const celebration = await f.service.read('child', 'kids', { source: 'course' })
  expect(celebration.blocks).toEqual(f.course[0]!.blocks)
  expect(celebration.blocks).not.toContain('sz_g2d_setup_stage')
  expect((await f.service.read('child', 'kids')).blocks).toContain('sz_g2d_setup_stage')
  expect(f.writes()).toBe(1)
})

test('reserva interna do adulto conserva os blocos atuais sem criar concessão permanente', async () => {
  const f = fixture(null, true)
  f.course.length = 0
  const access = await f.service.execute('adult', 'adult', 'adult')
  expect(access.blocks).toEqual([...new Set(studioEssentialPackage('realizador')!.blocks)])
  expect((await f.service.read('adult', 'adult')).blocks).toEqual([])
  expect((await f.service.execute('adult', 'adult', 'other')).blocks).toEqual([])
  expect(f.writes()).toBe(0)
})
