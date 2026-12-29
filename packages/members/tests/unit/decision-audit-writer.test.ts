import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { DecisionAuditWriter } from '../../src/infrastructure/persistence/drizzle/decision-audit-writer'

const actorUserId = randomUUID(),
  profileId = randomUUID()
const row = (actor = actorUserId, profile = profileId) => ({
  id: randomUUID(),
  actorUserId: actor,
  profileId: profile,
  resource: { kind: 'arquipelago', worldRef: 'vagalume' } as const,
  action: 'read' as const,
  decision: { status: 'denied', reason: 'not_covered' } as const,
  decidedAt: new Date(),
})

describe('gravação das decisões', () => {
  test('só confirma depois do INSERT e destaca o lote antes de aguardar o banco', async () => {
    const start = Promise.withResolvers<void>(),
      committed = Promise.withResolvers<void>()
    const writes: string[][] = []
    const writer = new DecisionAuditWriter(async (rows) => {
      writes.push(rows.map((r) => r.id))
      if (writes.length === 1) {
        start.resolve()
        await committed.promise
      }
    })
    const records = Array.from({ length: 4 }, () => row())
    let returned = 0
    const waiting = Promise.all(records.map((r) => writer.append(r).then(() => returned++)))
    await start.promise
    const independent = row()
    await writer.append(independent)
    expect(returned).toBe(0)
    expect(writes).toEqual([records.map((r) => r.id), [independent.id]])
    committed.resolve()
    await waiting
    expect(returned).toBe(4)
  })
  test('o erro alcança todo o lote, sem repetir a gravação nem contaminar outro perfil ou ator', async () => {
    let calls = 0
    const writer = new DecisionAuditWriter(async (rows) => {
      calls++
      if (rows.some((r) => r.profileId === profileId && r.actorUserId === actorUserId))
        throw new Error('SQL')
    })
    const status = await Promise.allSettled(
      [row(), row(), row(randomUUID()), row(actorUserId, randomUUID())].map((r) =>
        writer.append(r),
      ),
    )
    expect(status.map((r) => r.status)).toEqual(['rejected', 'rejected', 'fulfilled', 'fulfilled'])
    expect(calls).toBe(3)
  })
  test('limita a rajada sem descartar linhas', async () => {
    const lengths: number[] = []
    const writer = new DecisionAuditWriter(async (rows) => {
      lengths.push(rows.length)
    })
    await Promise.all(Array.from({ length: 19 }, () => writer.append(row())))
    expect(lengths).toEqual([4, 4, 4, 4, 3])
  })
})

test('a leitura e o início da biblioteca com verificações defasadas usam um commit com duas decisões', async () => {
  const writes: string[][] = []
  const writer = new DecisionAuditWriter(async (rows) => {
    writes.push(rows.map((r) => r.id))
  })
  const resource = {
    kind: 'activity_library' as const,
    libraryId: randomUUID(),
    catalogAudience: 'family' as const,
  }
  const first = { ...row(), resource }
  const next = { ...row(), resource, action: 'start' as const }
  const a = writer.append(first)
  await Bun.sleep(4)
  const b = writer.append(next)
  await Promise.all([a, b])
  expect(writes).toEqual([[first.id, next.id]])
})

test('o par do mapa vai direto ao banco nos dois sentidos e os dois aguardam o commit', async () => {
  for (const actions of [
    ['start', 'read'],
    ['read', 'start'],
  ] as const) {
    const writes: string[][] = []
    const commit = Promise.withResolvers<void>()
    const writer = new DecisionAuditWriter(async (rows) => {
      writes.push(rows.map((r) => r.id))
      await commit.promise
    })
    const resource = {
      kind: 'activity_library',
      libraryId: randomUUID(),
      catalogAudience: 'family',
    } as const
    const records = actions.map((action) => ({ ...row(), resource, action }))
    let done = 0
    const waiting = Promise.all(records.map((r) => writer.append(r).then(() => done++)))
    expect(writes).toEqual([records.map((r) => r.id)])
    await Promise.resolve()
    expect(done).toBe(0)
    commit.resolve()
    await waiting
    expect(done).toBe(2)
  }
})

test('a conferência de outra biblioteca não fecha o par e não perde uma linha da listagem', async () => {
  const writes: string[][] = []
  const writer = new DecisionAuditWriter(async (rows) => {
    writes.push(rows.map((r) => r.id))
  })
  const records = Array.from({ length: 4 }, (_, i) => ({
    ...row(),
    resource: {
      kind: 'activity_library' as const,
      libraryId: randomUUID(),
      catalogAudience: 'family' as const,
    },
    action: i === 1 ? ('start' as const) : ('read' as const),
  }))
  await Promise.all(records.map((r) => writer.append(r)))
  expect(writes).toEqual([records.map((r) => r.id)])
})

test('o mapa não espera o temporizador, não fragmenta a listagem e aguarda a própria confirmação', async () => {
  const writes: string[][] = []
  const commit = Promise.withResolvers<void>()
  const writer = new DecisionAuditWriter(async (rows) => {
    writes.push(rows.map((r) => r.id))
    if (rows.length === 1) await commit.promise
  })
  const library = () => ({
    ...row(),
    resource: {
      kind: 'activity_library',
      libraryId: randomUUID(),
      catalogAudience: 'family',
    } as const,
  })
  const cards = Array.from({ length: 4 }, library)
  const list = cards.slice(0, 2).map((card) => writer.append(card))
  const map = library()
  let delivered = false
  const waiting = writer.append(map, 'map_read').then(() => {
    delivered = true
  })
  expect(writes).toEqual([[map.id]])
  await Promise.all([...list, ...cards.slice(2).map((card) => writer.append(card))])
  expect(writes).toEqual([[map.id], cards.map((card) => card.id)])
  expect(delivered).toBeFalse()
  commit.resolve()
  await waiting
  expect(delivered).toBeTrue()
})

test('a leitura imediata propaga erro de gravação sem repetir', async () => {
  let count = 0
  const writer = new DecisionAuditWriter(async () => {
    count++
    throw new Error('SQL')
  })
  const resource = {
    kind: 'activity_library',
    libraryId: randomUUID(),
    catalogAudience: 'family',
  } as const
  await expect(writer.append({ ...row(), resource }, 'map_read')).rejects.toThrow('SQL')
  expect(count).toBe(1)
})
