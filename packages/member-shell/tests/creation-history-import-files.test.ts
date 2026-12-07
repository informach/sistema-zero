import { expect, mock, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'

/** Transporte e armazenamento simulados explicitamente (Map em memória); não é aceite do R2. */
mock.module('server-only', () => ({}))
const { copyCreationHistoryImportObjects } = await import(
  '../src/server/creation-history-import-files'
)

const sha = (value: string | Uint8Array) => createHash('sha256').update(value).digest('hex')
const gz = (value: unknown) => new Uint8Array(gzipSync(Buffer.from(JSON.stringify(value))))
const entry = (source: string) => {
  const target = `subject-creations/v1/learner_profile/${source}`
  return {
    sourceKeyHash: sha(source),
    targetKeyHash: sha(target),
    planHash: sha(`plano:${source}`),
    sourceKey: source,
    targetKey: target,
    tool: 'molda',
    role: 'main' as const,
    codec: 'molda',
  }
}

function harness(entries: ReturnType<typeof entry>[], storage: Map<string, Uint8Array>) {
  const measures: unknown[] = []
  let claimed = false
  return {
    measures,
    transport: {
      async post(path: string, body: unknown) {
        if (path.endsWith('/claim')) {
          if (claimed) return { status: 204, body: null }
          claimed = true
          return { status: 200, body: { entries } }
        }
        measures.push(body)
        return { status: 200, body: { state: 'measured' } }
      },
    },
    // Como o `If-None-Match: *` do R2: grava só se a chave não existe.
    createObject: async (key: string, bytes: Uint8Array) => {
      if (storage.has(key)) return false
      storage.set(key, new Uint8Array(bytes))
      return true
    },
    readObject: async (key: string) => storage.get(key) ?? null,
  }
}

test('grava só a chave nova, lê os dois lados e mede bytes idênticos; nunca apaga o V1', async () => {
  const storage = new Map<string, Uint8Array>()
  const sources = ['creations/k/molda/a/1.json.gz', 'creations/k/molda/b/2.json.gz']
  for (const source of sources) storage.set(source, gz({ source }))
  const h = harness(sources.map(entry), storage)
  const result = await copyCreationHistoryImportObjects(h)
  expect(result).toEqual({
    measured: 2,
    replayed: 0,
    missing: 0,
    conflicts: 0,
    failed: 0,
    unavailable: false,
  })
  for (const source of sources) {
    const target = `subject-creations/v1/learner_profile/${source}`
    expect(sha(storage.get(target) ?? new Uint8Array())).toBe(
      sha(storage.get(source) ?? new Uint8Array(1)),
    )
  }
  expect(storage.size).toBe(4)
  const first = h.measures[0] as {
    measurement: Record<string, string | number>
    sourceKeyHash: string
  }
  expect(first.sourceKeyHash).toBe(sha(sources[0] ?? ''))
  expect((h.measures[0] as { planHash: string }).planHash).toBe(sha(`plano:${sources[0]}`))
  expect(first.measurement.sourceGzipSha256).toBe(first.measurement.targetGzipSha256)
  expect(first.measurement.sourceJsonSha256).toBe(
    sha(Buffer.from(JSON.stringify({ source: sources[0] }))),
  )
  expect(first.measurement.sourceBytes).toBe(first.measurement.targetBytes)
})

test('origem ausente, gzip sem JSON e chave divergente ficam sem recibo', async () => {
  const storage = new Map<string, Uint8Array>()
  storage.set('creations/k/molda/quebrado/1.json.gz', new Uint8Array(gzipSync(Buffer.from('{nao'))))
  const forged = { ...entry('creations/k/molda/x/1.json.gz'), targetKeyHash: sha('outra') }
  storage.set('creations/k/molda/x/1.json.gz', gz({}))
  const h = harness(
    [
      entry('creations/k/molda/sumiu/1.json.gz'),
      entry('creations/k/molda/quebrado/1.json.gz'),
      forged,
    ],
    storage,
  )
  const result = await copyCreationHistoryImportObjects(h)
  expect(result).toEqual({
    measured: 0,
    replayed: 0,
    missing: 1,
    conflicts: 0,
    failed: 2,
    unavailable: false,
  })
  expect(h.measures).toEqual([])
})

test('a fila indisponível para a passada sem medir nada', async () => {
  const result = await copyCreationHistoryImportObjects({
    transport: { post: async () => ({ status: 503, body: null }) },
    createObject: async () => {
      throw new Error('não devia gravar')
    },
    readObject: async () => null,
  })
  expect(result).toMatchObject({ measured: 0, unavailable: true })
})

test('destino que já existe: a gravação condicional não sobrescreve; iguais medem, diferentes ficam sem recibo', async () => {
  const storage = new Map<string, Uint8Array>()
  const same = 'creations/k/molda/igual/1.json.gz',
    other = 'creations/k/molda/outro/1.json.gz'
  storage.set(same, gz({ same: true }))
  storage.set(`subject-creations/v1/learner_profile/${same}`, gz({ same: true }))
  storage.set(other, gz({ v: 2 }))
  storage.set(`subject-creations/v1/learner_profile/${other}`, gz({ v: 1 }))
  const created: boolean[] = []
  const h = harness([entry(same), entry(other)], storage)
  const result = await copyCreationHistoryImportObjects({
    ...h,
    createObject: async (key: string, bytes: Uint8Array) => {
      const wrote = await h.createObject(key, bytes)
      created.push(wrote)
      return wrote
    },
  })
  expect(result).toMatchObject({ measured: 1, conflicts: 1, failed: 0 })
  expect(created).toEqual([false, false])
  expect(storage.get(`subject-creations/v1/learner_profile/${other}`)).toEqual(gz({ v: 1 }))
  expect(h.measures).toHaveLength(1)
})
