import { describe, expect, test } from 'bun:test'
import type { ProfileClassBandsResponse } from '@sistemazero/core/institutions'
import { LearnerBandService } from '../../src/application/learner-band/learner-band.service'
import {
  type LearnerBandSnapshot,
  learnerBandView,
  nextLearnerBandSnapshot,
} from '../../src/domain/learner-band/learner-band-snapshot'
import type { LearnerBandSnapshotRepository } from '../../src/domain/ports/learner-band-snapshot-repository.port'
import { createNoSchoolClassBandSource } from '../../src/infrastructure/gateways/no-school-class-band-source'

const ANA = '00000000-0000-4000-8000-000000000001'
const BIA = '00000000-0000-4000-8000-000000000002'
const ESCOLA = '00000000-0000-4000-8000-0000000000aa'
const TURMA = '00000000-0000-4000-8000-0000000000bb'
const OUTRA = '00000000-0000-4000-8000-0000000000cc'
const TODAY = '2026-06-10'
const turma = (ageBand: 'faisca' | 'construtor', classId = TURMA) => ({
  institutionId: ESCOLA,
  classId,
  ageBand,
  endsOn: '2026-12-15',
})
const nada = { ageBand: null, activeClass: null, lastEndedClassBand: null }

describe('o retrato da faixa (regra pura)', () => {
  test('primeiro retrato: a faixa pela idade, celebrada desde já', () => {
    expect(nextLearnerBandSnapshot(ANA, null, { ...nada, ageBand: 'explorador' }, TODAY)).toEqual({
      profileId: ANA,
      band: 'explorador',
      source: 'age',
      classFloorBand: null,
      activeClass: null,
      celebratedBand: 'explorador',
      computedOn: TODAY,
    })
  })

  test('a turma vigente vale mesmo abaixo da idade; quando termina, vira piso', () => {
    const naTurma = nextLearnerBandSnapshot(
      ANA,
      null,
      { ageBand: 'explorador', activeClass: turma('faisca'), lastEndedClassBand: null },
      TODAY,
    )
    expect([naTurma.band, naTurma.source]).toEqual(['faisca', 'class'])
    expect(learnerBandView(naTurma, false)).toEqual({
      band: 'faisca',
      source: 'class',
      classEndsOn: '2026-12-15',
      stale: false,
    })
    // A turma de construtor terminou e a escola já esqueceu a matrícula: o piso guardado vale.
    const construtor = nextLearnerBandSnapshot(
      ANA,
      null,
      { ageBand: 'explorador', activeClass: turma('construtor'), lastEndedClassBand: null },
      TODAY,
    )
    const depois = nextLearnerBandSnapshot(
      ANA,
      construtor,
      { ...nada, ageBand: 'explorador' },
      '2027-01-05',
    )
    expect(depois).toMatchObject({
      band: 'construtor',
      source: 'class-floor',
      classFloorBand: 'construtor',
      activeClass: null,
    })
    expect(learnerBandView(depois, false).classEndsOn).toBeNull()
    const muitoDepois = nextLearnerBandSnapshot(
      ANA,
      depois,
      { ...nada, ageBand: 'explorador' },
      '2027-06-01',
    )
    expect([muitoDepois.band, muitoDepois.classFloorBand]).toEqual(['construtor', 'construtor'])
  })

  test('a escola informa uma turma terminada mais nova: o piso troca; a idade maior vence o piso', () => {
    const anterior = nextLearnerBandSnapshot(
      ANA,
      null,
      { ageBand: 'explorador', activeClass: null, lastEndedClassBand: 'construtor' },
      TODAY,
    )
    const trocou = nextLearnerBandSnapshot(
      ANA,
      anterior,
      { ageBand: 'explorador', activeClass: null, lastEndedClassBand: 'faisca' },
      TODAY,
    )
    expect([trocou.classFloorBand, trocou.band, trocou.source]).toEqual([
      'faisca',
      'explorador',
      'age',
    ])
    // Mudou de turma no meio do ano: a nova vale; a antiga fica como piso.
    const mudou = nextLearnerBandSnapshot(
      ANA,
      nextLearnerBandSnapshot(ANA, null, { ...nada, activeClass: turma('construtor') }, TODAY),
      { ...nada, activeClass: turma('faisca', OUTRA) },
      TODAY,
    )
    expect([mudou.band, mudou.classFloorBand]).toEqual(['faisca', 'construtor'])
  })

  test('sem data e sem turma: nenhuma faixa; a faixa nova não apaga a celebrada', () => {
    const semFaixa = nextLearnerBandSnapshot(ANA, null, nada, TODAY)
    expect([semFaixa.band, semFaixa.source, semFaixa.celebratedBand]).toEqual([null, 'none', null])
    const comData = nextLearnerBandSnapshot(ANA, semFaixa, { ...nada, ageBand: 'inventor' }, TODAY)
    expect(comData.celebratedBand).toBe('inventor')
    const cresceu = nextLearnerBandSnapshot(ANA, comData, { ...nada, ageBand: 'arquiteto' }, TODAY)
    expect([cresceu.band, cresceu.celebratedBand]).toEqual(['arquiteto', 'inventor'])
  })
})

class MemorySnapshots implements LearnerBandSnapshotRepository {
  rows = new Map<string, LearnerBandSnapshot>()
  saves = 0
  async find(ids: readonly string[]) {
    return ids.flatMap((id) => {
      const row = this.rows.get(id)
      return row ? [row] : []
    })
  }
  async save(snapshots: readonly LearnerBandSnapshot[]) {
    this.saves++
    for (const snapshot of snapshots) {
      const celebrated =
        this.rows.get(snapshot.profileId)?.celebratedBand ?? snapshot.celebratedBand
      this.rows.set(snapshot.profileId, { ...snapshot, celebratedBand: celebrated })
    }
  }
  async staleProfileIds(today: string, limit: number) {
    return [...this.rows.values()]
      .filter((row) => row.computedOn < today)
      .slice(0, limit)
      .map((row) => row.profileId)
  }
}

describe('o serviço da faixa', () => {
  function montar(fontes: { idade?: boolean; escola?: ProfileClassBandsResponse | null } = {}) {
    const snapshots = new MemorySnapshots()
    const avisos: unknown[] = []
    const lidos: string[][] = []
    const service = new LearnerBandService({
      snapshots,
      ages: {
        async read(ids) {
          lidos.push([...ids])
          if (fontes.idade === false) return null
          return {
            today: TODAY,
            bands: ids.map((profileId) => ({
              profileId,
              band: profileId === ANA ? ('explorador' as const) : null,
            })),
          }
        },
      },
      classes:
        fontes.escola === undefined
          ? createNoSchoolClassBandSource()
          : { read: async () => fontes.escola ?? null },
      logger: { warn: (...args: unknown[]) => void avisos.push(args) },
      clock: () => new Date(`${TODAY}T15:00:00Z`),
    })
    return { service, snapshots, avisos, lidos }
  }

  test('o adulto é Realizador sem consultar nada', async () => {
    const { service, lidos } = montar()
    expect(await service.ofLearner({ kind: 'adult_account', accountId: ANA })).toEqual({
      band: 'realizador',
      source: 'adult',
      classEndsOn: null,
      stale: false,
    })
    expect(lidos).toEqual([])
  })

  test('a criança: as duas fontes, o retrato gravado e sem repetir', async () => {
    const { service, snapshots } = montar()
    const views = await service.ofProfiles([ANA, BIA, ANA.toUpperCase()])
    expect(views.get(ANA)).toEqual({
      band: 'explorador',
      source: 'age',
      classEndsOn: null,
      stale: false,
    })
    expect(views.get(BIA)).toEqual({ band: null, source: 'none', classEndsOn: null, stale: false })
    expect([...snapshots.rows.keys()]).toEqual([ANA, BIA])
  })

  test('uma fonte fora: vale o retrato guardado (stale) e nada é gravado', async () => {
    const { service, snapshots, avisos } = montar({ escola: null })
    expect((await service.ofProfiles([ANA])).get(ANA)).toEqual({
      band: null,
      source: 'none',
      classEndsOn: null,
      stale: true,
    })
    expect(snapshots.saves).toBe(0)
    expect(avisos).toHaveLength(1)
    snapshots.rows.set(ANA, {
      profileId: ANA,
      band: 'faisca',
      source: 'class',
      classFloorBand: null,
      activeClass: turma('faisca'),
      celebratedBand: 'faisca',
      computedOn: '2026-06-01',
    })
    expect((await service.ofProfiles([ANA])).get(ANA)).toEqual({
      band: 'faisca',
      source: 'class',
      classEndsOn: '2026-12-15',
      stale: true,
    })
    expect(snapshots.saves).toBe(0)
  })

  test('a varredura relê só os retratos de antes de hoje', async () => {
    const { service, snapshots, lidos } = montar()
    await service.ofProfiles([ANA])
    expect(await service.refreshStale(10)).toBe(0)
    snapshots.rows.set(BIA, {
      ...(snapshots.rows.get(ANA) as LearnerBandSnapshot),
      profileId: BIA,
      computedOn: '2026-06-09',
    })
    expect(await service.refreshStale(10)).toBe(1)
    expect(lidos.at(-1)).toEqual([BIA])
    expect(snapshots.rows.get(BIA)?.computedOn).toBe(TODAY)
  })
})
