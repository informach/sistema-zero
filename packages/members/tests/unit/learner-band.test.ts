import { describe, expect, test } from 'bun:test'
import type { ProfileClassBandsResponse } from '@sistemazero/core/institutions'
import { LearnerBandService } from '../../src/application/learner-band/learner-band.service'
import {
  type LearnerBandSnapshot,
  learnerBandView,
  nextLearnerBandSnapshot,
} from '../../src/domain/learner-band/learner-band-snapshot'
import type { LearnerBandSnapshotRepository } from '../../src/domain/ports/learner-band-snapshot-repository.port'

const ANA = '00000000-0000-4000-8000-000000000001'
const BIA = '00000000-0000-4000-8000-000000000002'
const ESCOLA = '00000000-0000-4000-8000-0000000000aa'
const TURMA = '00000000-0000-4000-8000-0000000000bb'
const OUTRA = '00000000-0000-4000-8000-0000000000cc'
const TODAY = '2026-06-10'
const AT = new Date(`${TODAY}T15:00:00Z`)
const turma = (ageBand: 'faisca' | 'construtor', classId = TURMA) => ({
  institutionId: ESCOLA,
  classId,
  ageBand,
  endsOn: '2026-12-15',
})
const nada = { ageBand: null, activeClass: null, lastEndedClassBand: null }

describe('o retrato da faixa (regra pura)', () => {
  test('primeiro retrato: a faixa pela idade, celebrada desde já', () => {
    expect(
      nextLearnerBandSnapshot(ANA, null, { ...nada, ageBand: 'explorador' }, AT, TODAY),
    ).toEqual({
      profileId: ANA,
      band: 'explorador',
      source: 'age',
      ageBand: 'explorador',
      classFloorBand: null,
      activeClass: null,
      celebratedBand: 'explorador',
      computedOn: TODAY,
      computedAt: AT.toISOString(),
    })
  })

  test('a turma vigente vale mesmo abaixo da idade; quando termina, vira piso', () => {
    const naTurma = nextLearnerBandSnapshot(
      ANA,
      null,
      { ageBand: 'explorador', activeClass: turma('faisca'), lastEndedClassBand: null },
      AT,
      TODAY,
    )
    // A faixa da idade fica no retrato (decide, em casa, o Zappy e o padrão do ranking).
    expect([naTurma.band, naTurma.source, naTurma.ageBand]).toEqual([
      'faisca',
      'class',
      'explorador',
    ])
    expect(learnerBandView(naTurma, false)).toEqual({
      band: 'faisca',
      source: 'class',
      classEndsOn: '2026-12-15',
      stale: false,
    })
    // A turma de construtor terminou (a escola informa); depois a escola esquece: o piso fica.
    const construtor = nextLearnerBandSnapshot(
      ANA,
      null,
      { ageBand: 'explorador', activeClass: turma('construtor'), lastEndedClassBand: null },
      AT,
      TODAY,
    )
    const depois = nextLearnerBandSnapshot(
      ANA,
      construtor,
      { ...nada, ageBand: 'explorador', lastEndedClassBand: 'construtor' },
      AT,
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
      AT,
      '2027-06-01',
    )
    expect([muitoDepois.band, muitoDepois.classFloorBand]).toEqual(['construtor', 'construtor'])
  })

  test('a escola informa uma turma terminada mais nova: o piso troca; a idade maior vence o piso', () => {
    const anterior = nextLearnerBandSnapshot(
      ANA,
      null,
      { ageBand: 'explorador', activeClass: null, lastEndedClassBand: 'construtor' },
      AT,
      TODAY,
    )
    const trocou = nextLearnerBandSnapshot(
      ANA,
      anterior,
      { ageBand: 'explorador', activeClass: null, lastEndedClassBand: 'faisca' },
      AT,
      TODAY,
    )
    expect([trocou.classFloorBand, trocou.band, trocou.source]).toEqual([
      'faisca',
      'explorador',
      'age',
    ])
    // Mudou de turma no meio do ano: a nova vale; a antiga (que a escola diz que terminou) é o piso.
    const antes = nextLearnerBandSnapshot(
      ANA,
      null,
      { ...nada, activeClass: turma('construtor') },
      AT,
      TODAY,
    )
    const mudou = nextLearnerBandSnapshot(
      ANA,
      antes,
      { ...nada, activeClass: turma('faisca', OUTRA), lastEndedClassBand: 'construtor' },
      AT,
      TODAY,
    )
    expect([mudou.band, mudou.classFloorBand]).toEqual(['faisca', 'construtor'])
    // A turma desfeita sem ter terminado (antes das aulas) some sem deixar piso.
    const desfeita = nextLearnerBandSnapshot(
      ANA,
      antes,
      { ...nada, ageBand: 'explorador' },
      AT,
      TODAY,
    )
    expect([desfeita.band, desfeita.classFloorBand]).toEqual(['explorador', null])
  })

  test('sem data e sem turma: nenhuma faixa; a faixa nova não apaga a celebrada', () => {
    const semFaixa = nextLearnerBandSnapshot(ANA, null, nada, AT, TODAY)
    expect([semFaixa.band, semFaixa.source, semFaixa.celebratedBand]).toEqual([null, 'none', null])
    const comData = nextLearnerBandSnapshot(
      ANA,
      semFaixa,
      { ...nada, ageBand: 'inventor' },
      AT,
      TODAY,
    )
    expect(comData.celebratedBand).toBe('inventor')
    const cresceu = nextLearnerBandSnapshot(
      ANA,
      comData,
      { ...nada, ageBand: 'arquiteto' },
      AT,
      TODAY,
    )
    expect([cresceu.band, cresceu.celebratedBand]).toEqual(['arquiteto', 'inventor'])
  })
})

class MemorySnapshots implements LearnerBandSnapshotRepository {
  rows = new Map<string, LearnerBandSnapshot>()
  canonical: string[] = []
  saves: { insert: boolean; ids: string[] }[] = []
  failSave = false
  async find(ids: readonly string[]) {
    return ids.flatMap((id) => {
      const row = this.rows.get(id)
      return row ? [row] : []
    })
  }
  async save(snapshots: readonly LearnerBandSnapshot[], options: { insert: boolean }) {
    this.saves.push({ insert: options.insert, ids: snapshots.map((s) => s.profileId) })
    if (this.failSave) throw new Error('banco fora')
    for (const snapshot of snapshots) {
      const current = this.rows.get(snapshot.profileId)
      if (!current && !options.insert) continue
      this.rows.set(snapshot.profileId, {
        ...snapshot,
        celebratedBand: current?.celebratedBand ?? snapshot.celebratedBand,
      })
    }
  }
  async staleProfileIds(today: string, limit: number) {
    return [...this.rows.values()]
      .filter((row) => row.computedOn < today)
      .slice(0, limit)
      .map((row) => row.profileId)
  }
  async missingProfileIds(limit: number) {
    return this.canonical.filter((id) => !this.rows.has(id)).slice(0, limit)
  }
}

const SEM_ESCOLA = (ids: readonly string[]): ProfileClassBandsResponse => ({
  bands: ids.map((profileId) => ({ profileId, activeClass: null, lastEndedClassBand: null })),
})

describe('o serviço da faixa', () => {
  function montar(
    fontes: { idade?: boolean; escola?: false; lenta?: boolean; diaIdade?: string } = {},
  ) {
    const snapshots = new MemorySnapshots()
    const avisos: unknown[] = []
    const lidos: string[][] = []
    const relogio = { agora: new Date(`${TODAY}T15:00:00Z`) }
    const service = new LearnerBandService({
      snapshots,
      ages: {
        async read(ids, signal) {
          lidos.push([...ids])
          if (fontes.lenta)
            await new Promise((resolve) => signal?.addEventListener('abort', resolve))
          if (fontes.idade === false || signal?.aborted) return null
          return {
            today: fontes.diaIdade ?? TODAY,
            bands: ids.map((profileId) => ({
              profileId,
              band: profileId === ANA ? ('explorador' as const) : null,
            })),
          }
        },
      },
      classes: { read: async (ids) => (fontes.escola === false ? null : SEM_ESCOLA(ids)) },
      logger: { warn: (...args: unknown[]) => void avisos.push(args) },
      clock: () => relogio.agora,
    })
    return { service, snapshots, avisos, lidos, relogio }
  }

  test('o adulto é Realizador sem consultar nada', async () => {
    const { service, lidos } = montar()
    expect(await service.readingOf({ kind: 'adult_account', accountId: ANA })).toEqual({
      view: { band: 'realizador', source: 'adult', classEndsOn: null, stale: false },
      ageBand: 'realizador',
    })
    expect(lidos).toEqual([])
  })

  test('a apresentação da aula lê o retrato sem consultar fontes ou gravar', async () => {
    const { service, snapshots, lidos } = montar()
    snapshots.rows.set(
      ANA,
      nextLearnerBandSnapshot(ANA, null, { ...nada, ageBand: 'faisca' }, AT, TODAY),
    )
    expect(
      (
        await service.presentationOf({
          kind: 'learner_profile',
          profileId: ANA,
          creatorAccountSnapshotId: BIA,
        })
      ).band,
    ).toBe('faisca')
    expect((await service.presentationOf({ kind: 'adult_account', accountId: BIA })).band).toBe(
      'realizador',
    )
    expect(
      (
        await service.presentationOf({
          kind: 'learner_profile',
          profileId: BIA,
          creatorAccountSnapshotId: ANA,
        })
      ).band,
    ).toBeNull()
    expect(lidos).toEqual([])
    expect(snapshots.saves).toEqual([])
  })

  test('a criança: as duas fontes, o retrato gravado e sem repetir; fresco, não pergunta de novo', async () => {
    const { service, snapshots, lidos, relogio } = montar()
    const views = await service.ofProfiles([ANA, BIA, ANA.toUpperCase()])
    expect(views.get(ANA)).toEqual({
      band: 'explorador',
      source: 'age',
      classEndsOn: null,
      stale: false,
    })
    expect(views.get(BIA)).toEqual({ band: null, source: 'none', classEndsOn: null, stale: false })
    expect([...snapshots.rows.keys()]).toEqual([ANA, BIA])
    expect(snapshots.saves).toEqual([{ insert: true, ids: [ANA, BIA] }])
    await service.ofProfiles([ANA])
    expect(lidos).toHaveLength(1)
    relogio.agora = new Date(relogio.agora.getTime() + 16 * 60_000)
    await service.ofProfiles([ANA])
    expect(lidos).toHaveLength(2)
  })

  test.each([
    'trilhas',
    'contexto',
  ])('a sessão reconsulta uma faixa ausente após a admissão em %s', async (primeira) => {
    const snapshots = new MemorySnapshots()
    let admitted = false
    let now = AT
    let calls = 0
    const service = new LearnerBandService({
      snapshots,
      ages: {
        async read(ids) {
          calls++
          return {
            today: TODAY,
            bands: ids.map((profileId) => ({
              profileId,
              band: admitted ? ('realizador' as const) : null,
            })),
          }
        },
      },
      classes: { read: async (ids) => SEM_ESCOLA(ids) },
      logger: { warn: () => {} },
      clock: () => now,
    })
    const identity = {
      kind: 'learner_profile' as const,
      profileId: ANA,
      creatorAccountSnapshotId: BIA,
    }
    expect((await service.ofProfiles([ANA])).get(ANA)?.band).toBeNull()
    admitted = true
    now = new Date(AT.getTime() + 1000)
    expect((await service.readingOf(identity)).ageBand).toBeNull()
    expect(calls).toBe(1)
    now = new Date(AT.getTime() + 5000)
    // Nem a leitura em lote nem a apresentação atualizam o retrato. A trilha pode abrir primeiro.
    expect((await service.ofProfiles([ANA])).get(ANA)?.band).toBeNull()
    expect((await service.presentationOf(identity)).band).toBeNull()
    expect(calls).toBe(1)
    if (primeira === 'trilhas') expect((await service.profileView(ANA)).band).toBe('realizador')
    else expect((await service.readingOf(identity)).ageBand).toBe('realizador')
    expect((await service.profileView(ANA)).band).toBe('realizador')
    expect((await service.readingOf(identity)).ageBand).toBe('realizador')
    expect((await service.readings([ANA])).get(ANA)?.view.source).toBe('age')
    now = new Date(AT.getTime() + 60000)
    expect((await service.readingOf(identity)).ageBand).toBe('realizador')
    expect(calls).toBe(2)
  })

  test('uma fonte fora: vale o retrato guardado (stale) e nada é gravado', async () => {
    const { service, snapshots, avisos } = montar({ escola: false })
    expect((await service.ofProfiles([ANA])).get(ANA)).toEqual({
      band: null,
      source: 'none',
      classEndsOn: null,
      stale: true,
    })
    expect(snapshots.saves).toEqual([])
    expect(avisos).toHaveLength(1)
    snapshots.rows.set(ANA, {
      profileId: ANA,
      band: 'faisca',
      source: 'class',
      ageBand: 'explorador',
      classFloorBand: null,
      activeClass: turma('faisca'),
      celebratedBand: 'faisca',
      computedOn: '2026-06-01',
      computedAt: '2026-06-01T15:00:00.000Z',
    })
    expect((await service.ofProfiles([ANA])).get(ANA)).toEqual({
      band: 'faisca',
      source: 'class',
      classEndsOn: '2026-12-15',
      stale: true,
    })
    // A leitura para as regras do servidor traz também a faixa da idade guardada no retrato.
    expect((await service.readings([ANA])).get(ANA)?.ageBand).toBe('explorador')
    expect(snapshots.saves).toEqual([])
  })

  test.each([
    '2026-06-09',
    '2026-06-11',
  ])('a idade calculada em outro dia (%s) não vira um retrato fresco de hoje', async (diaIdade) => {
    const { service, snapshots } = montar({ diaIdade })
    const previous = nextLearnerBandSnapshot(
      ANA,
      null,
      { ...nada, ageBand: 'faisca' },
      new Date('2026-06-09T15:00:00Z'),
      '2026-06-09',
    )
    snapshots.rows.set(ANA, previous)

    const readings = await service.readings([ANA, BIA])

    expect(readings.get(ANA)).toEqual({
      view: { band: 'faisca', source: 'age', classEndsOn: null, stale: true },
      ageBand: 'faisca',
    })
    expect(readings.get(BIA)).toEqual({
      view: { band: null, source: 'none', classEndsOn: null, stale: true },
      ageBand: null,
    })
    expect(snapshots.rows.get(ANA)).toEqual(previous)
    expect(snapshots.saves).toEqual([])
  })

  test('uma leitura que atravessa a meia-noite de São Paulo não carimba a idade de ontem como hoje', async () => {
    const snapshots = new MemorySnapshots()
    let clockReads = 0
    const service = new LearnerBandService({
      snapshots,
      ages: {
        read: async () => ({ today: TODAY, bands: [{ profileId: ANA, band: 'construtor' }] }),
      },
      classes: { read: async (ids) => SEM_ESCOLA(ids) },
      logger: { warn: () => {} },
      clock: () =>
        new Date(clockReads++ === 0 ? '2026-06-11T02:59:59.999Z' : '2026-06-11T03:00:00Z'),
    })
    const readings = await service.readings([ANA])

    expect(readings.get(ANA)?.view.stale).toBe(true)
    expect(snapshots.saves).toEqual([])
  })

  test('um retrato com instante futuro é relido, em vez de ficar fresco até o relógio alcançá-lo', async () => {
    const { service, snapshots, lidos } = montar()
    snapshots.rows.set(
      ANA,
      nextLearnerBandSnapshot(
        ANA,
        null,
        { ...nada, ageBand: 'faisca' },
        new Date(`${TODAY}T20:00:00Z`),
        TODAY,
      ),
    )

    expect((await service.readings([ANA])).get(ANA)?.ageBand).toBe('explorador')
    expect(lidos).toEqual([[ANA]])
  })

  test('o prazo de quem chama acaba: o retrato guardado, sem lançar', async () => {
    const { service, snapshots } = montar({ lenta: true })
    // AbortController + clearTimeout (o `AbortSignal.timeout` de fábrica pendura o `bun test`).
    const prazo = new AbortController()
    const timer = setTimeout(() => prazo.abort(), 20)
    const reading = await service.readingOf(
      {
        kind: 'learner_profile',
        profileId: ANA,
        creatorAccountSnapshotId: BIA,
      },
      prazo.signal,
    )
    clearTimeout(timer)
    expect(reading).toEqual({
      view: { band: null, source: 'none', classEndsOn: null, stale: true },
      ageBand: null,
    })
    expect(snapshots.saves).toEqual([])
  })

  test('o banco falha ao gravar: a faixa lida agora vale mesmo assim', async () => {
    const { service, snapshots, avisos } = montar()
    snapshots.failSave = true
    expect((await service.ofProfiles([ANA])).get(ANA)?.band).toBe('explorador')
    expect(avisos).toHaveLength(1)
  })

  test('a varredura relê os de antes de hoje só por atualização e cria os que faltam', async () => {
    const { service, snapshots, lidos } = montar()
    snapshots.rows.set(BIA, {
      profileId: BIA,
      band: null,
      source: 'none',
      ageBand: null,
      classFloorBand: null,
      activeClass: null,
      celebratedBand: null,
      computedOn: '2026-06-09',
      computedAt: '2026-06-09T15:00:00.000Z',
    })
    snapshots.canonical = [ANA, BIA]
    expect(await service.sweep(10)).toBe(2)
    expect(lidos).toEqual([[BIA], [ANA]])
    expect(snapshots.saves).toEqual([
      { insert: false, ids: [BIA] },
      { insert: true, ids: [ANA] },
    ])
    expect(snapshots.rows.get(BIA)?.computedOn).toBe(TODAY)
    expect(await service.sweep(10)).toBe(0)
  })
})
