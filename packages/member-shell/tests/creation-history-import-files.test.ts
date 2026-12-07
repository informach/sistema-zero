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
    copyObject: async (source: string, target: string) => {
      const bytes = storage.get(source)
      if (bytes) storage.set(target, new Uint8Array(bytes))
    },
    readObject: async (key: string) => storage.get(key) ?? null,
  }
}

test('copia, lê os dois lados e mede bytes idênticos; nunca apaga o V1', async () => {
  const storage = new Map<string, Uint8Array>()
  const sources = ['creations/k/molda/a/1.json.gz', 'creations/k/molda/b/2.json.gz']
  for (const source of sources) storage.set(source, gz({ source }))
  const h = harness(sources.map(entry), storage)
  const result = await copyCreationHistoryImportObjects(h)
  expect(result).toEqual({ measured: 2, replayed: 0, missing: 0, failed: 0, unavailable: false })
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
  expect(result).toEqual({ measured: 0, replayed: 0, missing: 1, failed: 2, unavailable: false })
  expect(h.measures).toEqual([])
})

test('a fila indisponível para a passada sem medir nada', async () => {
  const result = await copyCreationHistoryImportObjects({
    transport: { post: async () => ({ status: 503, body: null }) },
    copyObject: async () => {
      throw new Error('não devia copiar')
    },
    readObject: async () => null,
  })
  expect(result).toMatchObject({ measured: 0, unavailable: true })
})
