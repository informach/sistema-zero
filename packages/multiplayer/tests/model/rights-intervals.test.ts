/**
 * MP-56: prova de propriedade dos intervalos de direito (sem banco, sem rede).
 *
 * As fontes nascem de histórias de vida reais (assinatura mensal com renovações, renovação parada,
 * renovação depois de um buraco, compra avulsa de 12 meses empilhada que começa no futuro,
 * licenças simultâneas, revogação imediata e restauração sem prazo adicional), em datas difíceis
 * do calendário (fim de mês, 29/02, virada de ano, último milissegundo). A implementação do Core
 * (`resolveTemporalHostingRights` e `resolveHostedPlayRule`) é comparada ao oráculo puro
 * (`rights-oracle.ts`), e as propriedades de ordem e repetição são conferidas em cada caso.
 */
import { describe, expect, test } from 'bun:test'
import {
  addCalendarMonths,
  HOSTING_POLICY_VERSION,
  type RightsInterval,
  resolveHostingRights,
} from '@sistemazero/core/multiplayer'
import { resolveHostedPlayRule } from '@sistemazero/core/multiplayer/hosted-play'
import {
  type OracleHostedState,
  type OracleInterval,
  oracleAddMonths,
  oracleHostedPlay,
  oracleRights,
} from './rights-oracle'
import { forEachSeededCase, MP56_BASE_SEED, type Rng } from './seeded'

const DAY = 86_400_000
const ms = (iso: string) => Date.parse(iso)
const iso = (value: number | null) => (value === null ? null : new Date(value).toISOString())

/** Datas em que o calendário costuma errar. */
const TRICKY = [
  '2027-01-31T12:00:00.000Z',
  '2027-01-31T23:59:59.999Z',
  '2028-02-29T10:30:00.000Z',
  '2028-01-29T00:00:00.000Z',
  '2026-12-31T23:59:59.999Z',
  '2027-03-31T08:00:00.000Z',
  '2027-08-31T00:00:00.000Z',
  '2027-05-15T12:00:00.000Z',
  '2100-02-28T12:00:00.000Z',
  '2000-02-29T12:00:00.000Z',
].map(ms)

interface Source {
  id: string
  kind: 'subscription' | 'purchase' | 'license' | 'manual'
  periods: { start: number; end: number | null }[]
  single: boolean
  multi: boolean
}

/** Uma história de assinatura: ciclos mensais; renovação parada; às vezes volta depois de um buraco. */
function subscription(rng: Rng, id: string): Source {
  const start = rng.pick(TRICKY) + rng.int(-40, 40) * DAY
  const periods: Source['periods'] = []
  let cursor = start
  let anchor = start
  let cycle = 0
  const cycles = rng.int(1, 14)
  for (let n = 0; n < cycles; n++) {
    const end = oracleAddMonths(anchor, cycle + 1)
    periods.push({ start: cursor, end })
    cursor = end
    cycle++
    // Renovação depois de um buraco (recuperou a cobrança mais tarde): novo ciclo, nova âncora.
    if (rng.chance(0.12)) {
      cursor = end + rng.int(1, 60) * DAY + rng.int(0, DAY - 1)
      anchor = cursor
      cycle = 0
    }
  }
  return { id, kind: 'subscription', periods, single: true, multi: rng.chance(0.85) }
}

/** Compra avulsa de 12 meses; a segunda, empilhada, começa no fim da primeira (no futuro). */
function stackedPurchases(rng: Rng, id: string): Source[] {
  const first = rng.pick(TRICKY) + rng.int(-200, 200) * DAY
  const firstEnd = oracleAddMonths(first, 12)
  const sources: Source[] = [
    { id, kind: 'purchase', periods: [{ start: first, end: firstEnd }], single: true, multi: true },
  ]
  if (rng.chance(0.6))
    sources.push({
      id: `${id}-empilhada`,
      kind: 'purchase',
      periods: [{ start: firstEnd, end: oracleAddMonths(firstEnd, 12) }],
      single: true,
      multi: true,
    })
  return sources
}

/** Licença (família ou institucional) simultânea; às vezes sem fim. */
function license(rng: Rng, id: string): Source {
  const start = rng.pick(TRICKY) + rng.int(-300, 300) * DAY
  return {
    id,
    kind: rng.chance(0.5) ? 'license' : 'manual',
    periods: [{ start, end: rng.chance(0.08) ? null : start + rng.int(1, 400) * DAY }],
    single: rng.chance(0.9),
    multi: rng.chance(0.7),
  }
}

/** Revogação imediata em R: nada da fonte vale de R em diante. */
function revoke(source: Source, at: number): Source {
  return {
    ...source,
    periods: source.periods
      .filter((period) => period.start < at)
      .map((period) => ({
        start: period.start,
        end: period.end === null || period.end > at ? at : period.end,
      })),
  }
}

/**
 * Restauração SEM prazo adicional: de `at` até o fim que a fonte já tinha (o período cortado pela
 * revogação volta, nunca se estende).
 */
function restore(original: Source, revoked: Source, at: number): Source {
  const back = original.periods
    .filter((period) => period.end === null || period.end > at)
    .map((period) => ({ start: Math.max(period.start, at), end: period.end }))
  return { ...revoked, periods: [...revoked.periods, ...back] }
}

function toIntervals(sources: readonly Source[], version = 1): RightsInterval[] {
  return sources.flatMap((source) =>
    source.periods
      .filter((period) => period.end === null || period.end > period.start)
      .map((period) => ({
        startsAt: new Date(period.start).toISOString(),
        endsAt: iso(period.end),
        sourceId: `${source.kind}:${source.id}`,
        sourceVersion: version,
        benefits: { singlePlayer: source.single, multiplayer: source.multi },
      })),
  )
}
function toOracle(intervals: readonly RightsInterval[]): OracleInterval[] {
  return intervals.map((interval) => ({
    start: ms(interval.startsAt),
    end: interval.endsAt === null ? null : ms(interval.endsAt),
    single: interval.benefits.singlePlayer,
    multi: interval.benefits.multiplayer,
  }))
}

/** Instantes nas bordas: cada fim e começo, ±1 ms, e cada T + 12 meses, ±1 ms. */
function interestingNow(rng: Rng, intervals: readonly RightsInterval[]): number {
  const points = intervals.flatMap((interval) => {
    const out = [ms(interval.startsAt)]
    if (interval.endsAt) out.push(ms(interval.endsAt), oracleAddMonths(ms(interval.endsAt), 12))
    return out
  })
  if (points.length === 0 || rng.chance(0.2)) return rng.pick(TRICKY) + rng.int(-500, 900) * DAY
  return rng.pick(points) + rng.pick([-1, 0, 1, rng.int(-3 * DAY, 3 * DAY)])
}

/** Um vínculo de publicação qualquer: a conta do tempo não depende dele. */
const BINDING = {
  publicationId: '5a5a5a5a-5a5a-4a5a-8a5a-5a5a5a5a5a5a',
  revision: 'e'.repeat(64),
  accountId: '6b6b6b6b-6b6b-4b6b-8b6b-6b6b6b6b6b6b',
  profileId: '7c7c7c7c-7c7c-4c7c-8c7c-7c7c7c7c7c7c',
  audience: 'kids',
  ownershipVersion: 1,
  space: { kind: 'public', id: null },
} as const

function core(intervals: readonly RightsInterval[], now: number) {
  return resolveHostingRights({
    now: new Date(now).toISOString(),
    binding: BINDING,
    intervals,
    policyVersion: HOSTING_POLICY_VERSION,
    rightsEpoch: 0,
    legacyGraceEnd: null,
  })
}

function expectMatchesOracle(intervals: readonly RightsInterval[], now: number) {
  const actual = core(intervals, now)
  const expected = oracleRights(toOracle(intervals), now)
  for (const mode of ['individual', 'multiplayer'] as const) {
    expect({ mode, allowed: actual[mode].allowed }).toEqual({
      mode,
      allowed: expected[mode].allowed,
    })
    expect({ mode, reason: actual[mode].reason }).toEqual({ mode, reason: expected[mode].reason })
    expect({ mode, end: actual[mode].effectiveEnd }).toEqual({
      mode,
      end: iso(expected[mode].effectiveEnd),
    })
    expect({ mode, single: actual[mode].singlePlayerEnd }).toEqual({
      mode,
      single: iso(expected[mode].singlePlayerEnd),
    })
  }
  expect(actual.individual.recheckAt).toBe(new Date(expected.recheckAt).toISOString())
  expect(actual.multiplayer.recheckAt).toBe(new Date(expected.recheckAt).toISOString())

  const hosted = resolveHostedPlayRule({ now: new Date(now).toISOString(), intervals })
  const oracle = oracleHostedPlay(toOracle(intervals), now)
  expect(hosted).toEqual({
    state: oracle.state,
    rightsEnd: iso(oracle.rightsEnd),
    singlePlayerEnd: iso(oracle.singlePlayerEnd),
    recheckAt: new Date(oracle.recheckAt).toISOString(),
  })
  return hosted
}

const RANK: Record<OracleHostedState, number> = { ambiguous: -1, dormant: 0, tail: 1, covered: 2 }

/** O número de casos sorteados por execução. Cada caso confere oráculo e as quatro propriedades. */
const RANDOM_CASES = 4_000

describe('MP-56: intervalos de direito contra o oráculo puro', () => {
  test('calendário: fim de mês, 29/02 e virada de ano, contra o oráculo e o Core', () => {
    const cases: [string, number, string][] = [
      ['2027-01-31T12:00:00.000Z', 1, '2027-02-28T12:00:00.000Z'],
      ['2028-01-31T12:00:00.000Z', 1, '2028-02-29T12:00:00.000Z'],
      ['2028-02-29T10:30:00.000Z', 12, '2029-02-28T10:30:00.000Z'],
      ['2028-02-29T10:30:00.000Z', 48, '2032-02-29T10:30:00.000Z'],
      ['2026-12-31T23:59:59.999Z', 2, '2027-02-28T23:59:59.999Z'],
      ['2099-02-28T00:00:00.000Z', 12, '2100-02-28T00:00:00.000Z'],
      ['2027-08-31T00:00:00.000Z', 1, '2027-09-30T00:00:00.000Z'],
    ]
    for (const [from, months, to] of cases) {
      expect(new Date(oracleAddMonths(ms(from), months)).toISOString()).toBe(to)
      expect(addCalendarMonths(from, months)).toBe(to)
    }
  })

  test('casos nomeados: buraco, compra futura, revogação imediata e restauração sem prazo', () => {
    const sub: Source = {
      id: 'mensal',
      kind: 'subscription',
      periods: [
        { start: ms('2027-01-31T12:00:00.000Z'), end: ms('2027-02-28T12:00:00.000Z') },
        // Buraco de 10 dias: a renovação veio depois (nova âncora).
        { start: ms('2027-03-10T12:00:00.000Z'), end: ms('2027-04-10T12:00:00.000Z') },
      ],
      single: true,
      multi: true,
    }
    const intervals = toIntervals([sub])
    // No buraco: multiplayer encerrado, individual na cauda até T + 12 meses.
    const gap = core(intervals, ms('2027-03-01T00:00:00.000Z'))
    expect(gap.multiplayer.allowed).toBe(false)
    expect(gap.multiplayer.reason).toBe('ACCESS_ENDED')
    expect(gap.multiplayer.effectiveEnd).toBe('2027-02-28T12:00:00.000Z')
    expect(gap.individual.allowed).toBe(true)
    // A renovação depois do buraco é a próxima borda: a resposta não passa dela.
    expect(Date.parse(gap.multiplayer.recheckAt)).toBeLessThanOrEqual(
      ms('2027-03-01T00:00:00.000Z') + 15_000,
    )
    expectMatchesOracle(intervals, ms('2027-03-01T00:00:00.000Z'))

    // Compra futura não cobre agora.
    const future = toIntervals([
      {
        id: 'futura',
        kind: 'purchase',
        periods: [{ start: ms('2027-06-01T00:00:00.000Z'), end: ms('2028-06-01T00:00:00.000Z') }],
        single: true,
        multi: true,
      },
    ])
    expect(
      resolveHostedPlayRule({ now: '2027-05-31T23:59:59.999Z', intervals: future }).state,
    ).toBe('ambiguous')
    expect(core(future, ms('2027-05-31T23:59:59.999Z')).multiplayer.allowed).toBe(false)

    // Revogação imediata e restauração sem prazo adicional.
    const year: Source = {
      id: 'anual',
      kind: 'purchase',
      periods: [{ start: ms('2027-01-01T00:00:00.000Z'), end: ms('2028-01-01T00:00:00.000Z') }],
      single: true,
      multi: true,
    }
    const revokedAt = ms('2027-05-05T05:05:05.005Z')
    const revoked = revoke(year, revokedAt)
    const atRevocation = resolveHostedPlayRule({
      now: new Date(revokedAt).toISOString(),
      intervals: toIntervals([revoked]),
    })
    expect(atRevocation.state).toBe('tail')
    expect(atRevocation.rightsEnd).toBe(new Date(revokedAt).toISOString())
    const restored = restore(year, revoked, ms('2027-06-01T00:00:00.000Z'))
    const afterRestore = resolveHostedPlayRule({
      now: '2027-06-02T00:00:00.000Z',
      intervals: toIntervals([restored]),
    })
    expect(afterRestore.state).toBe('covered')
    expect(afterRestore.rightsEnd).toBe('2028-01-01T00:00:00.000Z')
    expect(afterRestore.singlePlayerEnd).toBe('2029-01-01T00:00:00.000Z')
  })

  test(`${RANDOM_CASES} histórias sorteadas: oráculo, ordem, repetição, revogação e restauração`, () => {
    const ran = forEachSeededCase('rights-intervals', RANDOM_CASES, (rng, index) => {
      const sources: Source[] = []
      const count = rng.int(0, 4)
      for (let n = 0; n < count; n++) {
        const id = `f${index}-${n}`
        const kind = rng.int(0, 2)
        if (kind === 0) sources.push(subscription(rng, id))
        else if (kind === 1) sources.push(...stackedPurchases(rng, id))
        else sources.push(license(rng, id))
      }
      const intervals = toIntervals(sources)
      const now = interestingNow(rng, intervals)
      const base = expectMatchesOracle(intervals, now)

      // Qualquer ordem de entrega e qualquer repetição (replay) dão a mesma decisão.
      const shuffled = rng.shuffle([...intervals, ...intervals.filter(() => rng.chance(0.3))])
      expect(
        resolveHostedPlayRule({ now: new Date(now).toISOString(), intervals: shuffled }),
      ).toEqual(base)
      expect(core(shuffled, now)).toEqual(core(intervals, now))

      if (sources.length === 0) return
      // Revogação imediata de uma fonte: nunca melhora o estado nem estende o T.
      const target = rng.int(0, sources.length - 1)
      const original = sources[target]!
      const firstStart = Math.min(...original.periods.map((period) => period.start))
      const revokedAt = firstStart + rng.int(0, 500) * DAY + rng.int(0, DAY - 1)
      const revokedSource = revoke(original, revokedAt)
      const afterRevoke = sources.map((source, i) => (i === target ? revokedSource : source))
      const revokedIntervals = toIntervals(afterRevoke)
      const revokedNow = Math.max(now, revokedAt)
      const before = resolveHostedPlayRule({
        now: new Date(revokedNow).toISOString(),
        intervals,
      })
      const after = expectMatchesOracle(revokedIntervals, revokedNow)
      expect(RANK[after.state] <= RANK[before.state] || before.state === 'ambiguous').toBe(true)
      if (after.rightsEnd && before.rightsEnd && before.state !== 'ambiguous')
        expect(ms(after.rightsEnd) <= ms(before.rightsEnd) || before.rightsEnd === null).toBe(true)
      // A fonte revogada não cobre o instante da revogação em diante.
      const onlyRevoked = toIntervals([revokedSource])
      if (onlyRevoked.length) expect(core(onlyRevoked, revokedAt).multiplayer.allowed).toBe(false)

      // Restauração sem prazo adicional: o T da fonte restaurada nunca passa do original.
      const restoreAt = revokedAt + rng.int(0, 90) * DAY
      const restoredSource = restore(original, revokedSource, restoreAt)
      const restoredIntervals = toIntervals([restoredSource])
      const originalEnd = original.periods.some((period) => period.end === null)
        ? null
        : Math.max(...original.periods.map((period) => period.end!))
      const restoredEnd = restoredSource.periods.some((period) => period.end === null)
        ? null
        : Math.max(...restoredSource.periods.map((period) => period.end!))
      if (originalEnd !== null)
        expect(restoredEnd !== null && restoredEnd <= originalEnd).toBe(true)
      expectMatchesOracle(restoredIntervals, restoreAt + rng.int(0, 400) * DAY)
    })
    expect(ran).toBeGreaterThan(0)
    console.info(`[MP-56 rights-intervals] ${ran} casos, semente base ${MP56_BASE_SEED}`)
  }, 120_000)
})
