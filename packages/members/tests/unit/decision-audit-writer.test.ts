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
    await Promise.all(Array.from({ length: 87 }, () => writer.append(row())))
    expect(lengths).toEqual([48, 39])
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

const mapRead = (actor = actorUserId, profile = profileId) => ({
  ...row(actor, profile),
  resource: {
    kind: 'activity_library',
    libraryId: randomUUID(),
    catalogAudience: 'family',
  } as const,
})

test('rajada de mapas mantém todas as decisões, perfis e confirmações independentes', async () => {
  const first = Promise.withResolvers<void>()
  const second = Promise.withResolvers<void>()
  const writes: string[][] = []
  const writer = new DecisionAuditWriter(async (rows) => {
    writes.push(rows.map((r) => r.id))
    if (writes.length === 1) await first.promise
    if (writes.length === 2) await second.promise
  })
  const maps = Array.from({ length: 5 }, () => mapRead())
  let count = 0
  const pending = maps.map((m) => writer.append(m, 'map_read').then(() => count++))
  await Promise.resolve()
  const other = mapRead(randomUUID()),
    child = mapRead(actorUserId, randomUUID())
  await Promise.all([other, child].map((m) => writer.append(m, 'map_read')))
  expect(writes).toEqual([[maps[0]!.id], maps.slice(1).map((m) => m.id), [other.id], [child.id]])
  expect(count).toBe(0)
  second.resolve()
  await Promise.all(pending.slice(1))
  expect(count).toBe(4)
  first.resolve()
  await pending[0]
  expect(count).toBe(5)
})

test('um mapa isolado não fica atrás de um INSERT travado e a falha não repete nem prende o próximo', async () => {
  const slow = Promise.withResolvers<void>()
  const writes: string[][] = []
  const writer = new DecisionAuditWriter(async (rows) => {
    writes.push(rows.map((r) => r.id))
    if (writes.length === 1) await slow.promise
  })
  const [first, next, after] = [mapRead(), mapRead(), mapRead()] as const
  const old = writer.append(first, 'map_read')
  await writer.append(next, 'map_read')
  expect(writes).toEqual([[first.id], [next.id]])
  slow.reject(new Error('indeterminado'))
  await expect(old).rejects.toThrow('indeterminado')
  const last = writer.append(after, 'map_read')
  expect(writes.at(-1)).toEqual([after.id])
  await last
  expect(writes).toHaveLength(3)
})

test('erro do lote de mapas não desfaz o primeiro nem confirma uma parte do lote', async () => {
  const commit = Promise.withResolvers<void>()
  const writes: string[][] = []
  const writer = new DecisionAuditWriter(async (rows) => {
    writes.push(rows.map((r) => r.id))
    if (writes.length === 1) await commit.promise
    else throw new Error('falha')
  })
  const pending = Promise.allSettled(
    [mapRead(), mapRead(), mapRead()].map((m) => writer.append(m, 'map_read')),
  )
  commit.resolve()
  expect((await pending).map((r) => r.status)).toEqual(['fulfilled', 'rejected', 'rejected'])
  expect(writes.map((r) => r.length)).toEqual([1, 2])
})

test('banco ocupado limita os commits sem segurar a rajada até o fim da primeira gravação', async () => {
  const hold = Promise.withResolvers<void>()
  const batches: string[][] = []
  const writer = new DecisionAuditWriter(async (rows) => {
    batches.push(rows.map((r) => r.id))
    if (batches.length === 1) await hold.promise
  })
  const first = writer.append(mapRead(), 'map_read')
  await Bun.sleep(35)
  const rows = Array.from({ length: 23 }, () => mapRead())
  const sibling = mapRead(actorUserId, randomUUID())
  await Promise.all([...rows, sibling].map((r) => writer.append(r, 'map_read')))
  expect(
    batches
      .slice(1)
      .map((b) => b.length)
      .sort((a, b) => a - b),
  ).toEqual([1, 23])
  expect(batches).toContainEqual([sibling.id])
  expect(batches.slice(1).flat().sort()).toEqual([...rows, sibling].map((r) => r.id).sort())
  hold.resolve()
  await first
  const normal = Array.from({ length: 5 }, () => mapRead())
  await Promise.all(normal.map((r) => writer.append(r, 'map_read')))
  expect(batches.slice(-2).map((b) => b.length)).toEqual([1, 4])
})

test('falha da rajada após um único INSERT lento rejeita todas as decisões do lote', async () => {
  const hold = Promise.withResolvers<void>()
  const writes: number[] = []
  const writer = new DecisionAuditWriter(async (rows) => {
    writes.push(rows.length)
    if (writes.length === 1) await hold.promise
    else throw new Error('falha')
  })
  const first = writer.append(mapRead(), 'map_read')
  try {
    await Bun.sleep(35)
    const pending = Array.from({ length: 23 }, () => writer.append(mapRead(), 'map_read'))
    const results = await Promise.allSettled(pending)
    expect(results.every((r) => r.status === 'rejected')).toBe(true)
    expect(writes).toEqual([1, 23])
  } finally {
    hold.resolve()
    await first
  }
})

for (const map of [true, false]) {
  test(`rajada imediata de ${map ? 'mapas' : 'páginas'} reduz commits antes do limite de tempo`, async () => {
    const wait = Promise.withResolvers<void>()
    const writes: string[][] = []
    const writer = new DecisionAuditWriter(async (rows) => {
      writes.push(rows.map((r) => r.id))
      if (writes.length === 1) await wait.promise
    })
    const rows = Array.from({ length: 24 }, () => (map ? mapRead() : row()))
    const append = (r: (typeof rows)[number]) => writer.append(r, map ? 'map_read' : undefined)
    const firstTwo = map ? 5 : 8
    const pending = rows.slice(0, map ? 1 : 4).map(append)
    await Promise.resolve()
    pending.push(...rows.slice(map ? 1 : 4).map(append))
    // O restante não aguarda o primeiro commit.
    await Promise.all(pending.slice(map ? 1 : 4))
    expect(writes.map((r) => r.length)).toEqual(map ? [1, 23] : [4, 20])
    expect(writes.flat()).toEqual(rows.map((r) => r.id))
    wait.resolve()
    await Promise.all(pending)
    await Promise.all(rows.slice(0, firstTwo).map(append))
    expect(writes.slice(2).map((r) => r.length)).toEqual(map ? [1, 4] : [8])
  })
}

for (const map of [true, false]) {
  test(`decisões espaçadas de ${map ? 'mapas' : 'páginas'} compartilham a janela só sob pressão`, async () => {
    const wait = Promise.withResolvers<void>()
    const writes: string[][] = []
    const writer = new DecisionAuditWriter(async (rows) => {
      writes.push(rows.map((r) => r.id))
      if (writes.length <= 2) await wait.promise
    })
    const append = () => writer.append(map ? mapRead() : row(), map ? 'map_read' : undefined)
    const pending = Array.from({ length: map ? 1 : 4 }, append)
    await Promise.resolve()
    pending.push(...Array.from({ length: 4 }, append))
    await Promise.resolve()
    expect(writes).toHaveLength(2)
    const a = append()
    await Bun.sleep(5)
    const b = append()
    // Um commit libera o lote, sem esperar o temporizador vencer.
    wait.resolve()
    await Promise.all(pending)
    expect(writes[2]).toHaveLength(2)
    await Promise.all([a, b])
    expect(writes).toHaveLength(3)
  })
}

test('três gravações lentas concentram a fila do perfil, sem bloquear outra criança', async () => {
  const wait = Promise.withResolvers<void>()
  const batches: string[][] = []
  const writer = new DecisionAuditWriter(async (rows) => {
    batches.push(rows.map((r) => r.id))
    if (batches.length <= 3) await wait.promise
  })
  // Primeiro mapa isolado, lote normal de quatro e lote de dezesseis sob pressão.
  const append = () => writer.append(mapRead(), 'map_read')
  const pending = Array.from({ length: 5 }, append)
  await Promise.resolve()
  pending.push(...Array.from({ length: 16 }, append))
  await Promise.resolve()
  expect(batches.map((b) => b.length)).toEqual([1, 4, 16])
  await Bun.sleep(65)
  const a = mapRead(),
    b = mapRead(),
    other = mapRead(actorUserId, randomUUID())
  const one = writer.append(a, 'map_read')
  await writer.append(other, 'map_read')
  await Bun.sleep(28)
  const two = writer.append(b, 'map_read')
  expect(batches.slice(3)).toEqual([[other.id]])
  wait.resolve()
  await Promise.all([...pending, one, two])
  expect(batches.slice(4)).toEqual([[a.id, b.id]])
})

test('curso e aula compartilham a gravação e aguardam a confirmação das duas decisões', async () => {
  for (const resource of [
    { kind: 'course', courseId: randomUUID() },
    { kind: 'journey', audience: 'kids' },
  ] as const) {
    const writes: string[][] = []
    const committed = Promise.withResolvers<void>()
    const writer = new DecisionAuditWriter(async (rows) => {
      writes.push(rows.map((r) => r.id))
      await committed.promise
    })
    const first = { ...row(), resource },
      next = { ...row(), resource }
    let returned = 0
    const a = writer.append(first).then(() => returned++)
    await Bun.sleep(4)
    const b = writer.append(next).then(() => returned++)
    expect(writes).toEqual([[first.id, next.id]])
    expect(returned).toBe(0)
    committed.resolve()
    await Promise.all([a, b])
    expect(returned).toBe(2)
  }
})

test('uma falha ao gravar o par não libera a aula nem afeta outro perfil', async () => {
  const resource = { kind: 'course' as const, courseId: randomUUID() }
  const writes: number[] = []
  const writer = new DecisionAuditWriter(async (rows) => {
    writes.push(rows.length)
    if (rows[0]?.profileId === profileId) throw new Error('SQL')
  })
  const results = await Promise.allSettled(
    [row(), row(actorUserId, randomUUID()), row()].map((item) =>
      writer.append({ ...item, resource }),
    ),
  )
  expect(results.map((r) => r.status)).toEqual(['rejected', 'fulfilled', 'rejected'])
  expect(writes).toEqual([2, 1])
})

test('sob pressão, os pares de biblioteca não abrem um commit por atividade', async () => {
  const wait = Promise.withResolvers<void>()
  const writes: string[][] = []
  const writer = new DecisionAuditWriter(async (rows) => {
    writes.push(rows.map((r) => r.id))
    await wait.promise
  })
  const records = Array.from({ length: 10 }, () => {
    const read = mapRead()
    return [read, { ...read, id: randomUUID(), action: 'start' as const }]
  }).flat()
  let confirmed = 0
  const pending = records.map((r) => writer.append(r).then(() => confirmed++))
  try {
    await Promise.resolve()
    expect(writes.map((w) => w.length)).toEqual([2, 18])
    expect(writes.flat()).toEqual(records.map((r) => r.id))
    expect(confirmed).toBe(0)
  } finally {
    wait.resolve()
    await Promise.all(pending)
  }
  expect(confirmed).toBe(records.length)
})

test('rajada com uma escrita em curso aproveita o mesmo turno sem antecipar a confirmação', async () => {
  const wait = Promise.withResolvers<void>()
  const writes: string[][] = []
  const writer = new DecisionAuditWriter(async (rows) => {
    writes.push(rows.map((r) => r.id))
    await wait.promise
  })
  const records = Array.from({ length: 5 + 48 + 40 }, () => mapRead())
  let confirmed = 0
  const pending = records.map((r) => writer.append(r, 'map_read').then(() => confirmed++))
  try {
    expect(writes.map((w) => w.length)).toEqual([1, 48])
    await Promise.resolve()
    expect(writes.map((w) => w.length)).toEqual([1, 48, 44])
    expect(writes.flat()).toEqual(records.map((r) => r.id))
    expect(confirmed).toBe(0)
  } finally {
    wait.resolve()
    await Promise.all(pending)
  }
  expect(confirmed).toBe(records.length)
})

test('uma falha na segunda gravação rejeita a rajada sem repetir o primeiro mapa', async () => {
  const hold = Promise.withResolvers<void>()
  const writes: string[][] = []
  const writer = new DecisionAuditWriter(async (rows) => {
    writes.push(rows.map((r) => r.id))
    if (writes.length === 1) await hold.promise
    else throw new Error('falha de gravação')
  })
  const first = mapRead()
  const pending = writer.append(first, 'map_read')
  try {
    const rows = Array.from({ length: 7 }, () => mapRead())
    const results = await Promise.allSettled(rows.map((r) => writer.append(r, 'map_read')))
    expect(results.every((r) => r.status === 'rejected')).toBe(true)
    expect(writes).toEqual([[first.id], rows.map((r) => r.id)])
  } finally {
    hold.resolve()
    await pending
  }
})

test('a última rajada publica um resumo agregado mesmo sem nova decisão', async () => {
  const reports: unknown[] = []
  const logger = {
    info: (message: string, fields?: Record<string, unknown>) => reports.push([message, fields]),
    debug() {},
    warn() {},
    error() {},
  }
  const writer = new DecisionAuditWriter(async () => {}, logger, 15)
  await Promise.all(Array.from({ length: 8 }, () => writer.append(row())))
  expect(reports).toHaveLength(0)
  await Bun.sleep(45)
  expect(reports).toEqual([
    ['access.audit.writes', expect.objectContaining({ decisions: 8, inserts: 1 })],
  ])
  expect(JSON.stringify(reports)).not.toContain(actorUserId)
  expect(JSON.stringify(reports)).not.toContain(profileId)
  await writer.append(mapRead(), 'map_read')
  await Bun.sleep(40)
  expect(reports).toHaveLength(2)
  expect(reports[1]).toEqual([
    'access.audit.writes',
    expect.objectContaining({ decisions: 1, inserts: 1, mapReads: 1 }),
  ])
})

test('a confirmação da página cheia libera a última biblioteca sem aguardar a janela', async () => {
  const hold = Promise.withResolvers<void>()
  const lengths: number[] = []
  const writer = new DecisionAuditWriter(async (rows) => {
    lengths.push(rows.length)
    if (lengths.length === 1) await hold.promise
  })
  const pending = Array.from({ length: 49 }, () => writer.append(mapRead()))
  expect(lengths).toEqual([48])
  hold.resolve()
  await pending[0]
  expect(lengths).toEqual([48, 1])
  await Promise.all(pending)
})

test('pares de aula em rajada falham juntos sem repetir nem bloquear o primeiro curso', async () => {
  const hold = Promise.withResolvers<void>()
  const writes: string[][] = []
  const writer = new DecisionAuditWriter(async (rows) => {
    writes.push(rows.map((item) => item.id))
    if (writes.length === 1) await hold.promise
    else throw new Error('falha no segundo lote')
  })
  const pair = () => {
    const resource = { kind: 'course', courseId: randomUUID() } as const
    return [
      { ...row(), resource },
      { ...row(), resource },
    ]
  }
  const first = pair()
  const pending = first.map((item) => writer.append(item))
  try {
    expect(writes).toEqual([first.map((item) => item.id)])
    const next = [...pair(), ...pair()]
    const results = await Promise.allSettled(next.map((item) => writer.append(item)))
    expect(results.every((result) => result.status === 'rejected')).toBe(true)
    expect(writes).toEqual([first, next].map((group) => group.map((item) => item.id)))
  } finally {
    hold.resolve()
    await Promise.all(pending)
  }
})

test('fila persistente reúne três ondas de dezesseis sem confirmar antes da gravação', async () => {
  const first = Promise.withResolvers<void>()
  const last = Promise.withResolvers<void>()
  const batches: string[][] = []
  const writer = new DecisionAuditWriter(async (rows) => {
    batches.push(rows.map((r) => r.id))
    await (batches.length <= 3 ? first : last).promise
  })
  const rows = Array.from({ length: 69 }, () => mapRead())
  const append = (start: number, end: number) =>
    rows.slice(start, end).map((r) => writer.append(r, 'map_read'))
  const pending = append(0, 5)
  await Promise.resolve()
  pending.push(...append(5, 21))
  await Bun.sleep(65)
  for (const start of [21, 37, 53]) {
    pending.push(...append(start, start + 16))
    await Promise.resolve()
  }
  let confirmed = false
  const done = Promise.all(pending).then(() => {
    confirmed = true
  })
  first.resolve()
  await Bun.sleep(1)
  expect(confirmed).toBe(false)
  last.resolve()
  await done
  expect(batches.flat()).toEqual(rows.map((r) => r.id))
  expect(batches.map((b) => b.length)).toEqual([1, 4, 16, 48])
})
