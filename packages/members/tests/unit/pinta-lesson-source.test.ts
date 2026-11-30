import { expect, test } from 'bun:test'
import { gzipSync } from 'node:zlib'
import { pintaLessonDeliveryKey } from '@sistemazero/core/learning'
import {
  MAX_PINTA_LESSON_DOCUMENT_BYTES,
  writePintaLessonDocument,
} from '@sistemazero/pinta/assets/lesson'
import { automapFixture } from '../../../pinta/src/testing/automapFixture'
import { prepareMapRegions } from '../../../pinta/src/tiles/regionMap'
import { PintaLessonSourceService } from '../../src/application/learning/pinta-lesson-source.service'

const userId = '11111111-1111-4111-8111-111111111111'
const blockId = '22222222-2222-4222-8222-222222222222'
const requestId = '33333333-3333-4333-8333-333333333333'
const generation = '44444444-4444-4444-8444-444444444444'

async function fixture() {
  const { map, sheet, book } = await automapFixture()
  const prepared = prepareMapRegions(map)
  if (!prepared.ok) throw Error(prepared.reason)
  const root = { ...prepared.map, schema: 9 as const, automapping: book }
  const encoded = await writePintaLessonDocument(root, [sheet])
  if (!encoded.ok) throw Error(encoded.reason)
  const requests: string[] = []
  let handler = async () => new Response(gzipSync(encoded.json))
  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch(request) {
      requests.push(new URL(request.url).pathname)
      return handler()
    },
  })
  const storageKey = pintaLessonDeliveryKey(userId, blockId, requestId, generation)
  const snapshot = {
    kind: 'pinta-lesson-delivery',
    version: 1,
    requestId,
    copyGeneration: generation,
    blockRevision: 'r1',
    source: { itemId: blockId, revision: 1, formatVersion: 8, storageKey },
  }
  const base = new URL('bucket/', server.url).href
  const location = { storageKey, url: new URL(storageKey, base).href + '?signature=private-test' }
  const options = { storageBaseURL: base, allowLoopbackHttp: true }
  return {
    root,
    sheet,
    snapshot,
    location,
    options,
    requests,
    json: encoded.json,
    service: new PintaLessonSourceService(options),
    setHandler(next: typeof handler) {
      handler = next
    },
    close() {
      server.stop(true)
    },
  }
}

test('abre a cópia gzip real inteira com raiz, regras, peças e impressão de conteúdo', async () => {
  const f = await fixture()
  try {
    const loaded = await f.service.load(
      f.location,
      f.snapshot,
      { userId, blockId },
      AbortSignal.timeout(2000),
    )
    expect(loaded.document.root).toEqual(f.root)
    expect(loaded.document.root.id).not.toBe(blockId)
    expect(loaded.document.assets.find((asset) => asset.id === f.sheet.id)).toEqual(f.sheet)
    expect(loaded.fingerprint).toMatch(/^v2:[a-f0-9]{64}$/)
    expect(loaded.sha256).toMatch(/^[a-f0-9]{64}$/)
    expect(loaded.bytes).toBe(new TextEncoder().encode(f.json).byteLength)
    expect(f.requests).toHaveLength(1)
  } finally {
    f.close()
  }
})

test('dono, bloco, chave, origem e caminho exatos são conferidos antes de qualquer HTTP', async () => {
  const f = await fixture()
  try {
    for (const url of [
      'http://169.254.169.254/metadata',
      'https://other.test/file.gz',
      f.location.url.replace('/bucket/', '/other/'),
      f.location.url + '#fragment',
    ])
      await expect(
        f.service.load(
          { ...f.location, url },
          f.snapshot,
          { userId, blockId },
          AbortSignal.timeout(1000),
        ),
      ).rejects.toThrow()
    await expect(
      f.service.load(
        f.location,
        f.snapshot,
        { userId: requestId, blockId },
        AbortSignal.timeout(1000),
      ),
    ).rejects.toThrow()
    await expect(
      f.service.load(
        f.location,
        f.snapshot,
        { userId, blockId: requestId },
        AbortSignal.timeout(1000),
      ),
    ).rejects.toThrow()
    await expect(
      f.service.load(
        { ...f.location, storageKey: 'other' },
        f.snapshot,
        { userId, blockId },
        AbortSignal.timeout(1000),
      ),
    ).rejects.toThrow()
    await expect(
      new PintaLessonSourceService().load(
        f.location,
        f.snapshot,
        { userId, blockId },
        AbortSignal.timeout(1000),
      ),
    ).rejects.toThrow()
    expect(f.requests).toHaveLength(0)
  } finally {
    f.close()
  }
})

test('arquivo cortado, peça ausente, UTF-8 inválido e gzip acima do teto são recusados inteiros', async () => {
  const f = await fixture()
  try {
    const missing = JSON.parse(f.json)
    missing.gallery.assets = missing.gallery.assets.filter(
      (item: { id: string }) => item.id !== f.sheet.id,
    )
    for (const compressed of [
      gzipSync(f.json.slice(0, -1)),
      gzipSync(JSON.stringify(missing)),
      gzipSync(Buffer.from([255])),
      gzipSync(' '.repeat(MAX_PINTA_LESSON_DOCUMENT_BYTES + 1)),
    ]) {
      f.setHandler(async () => new Response(compressed))
      await expect(
        f.service.load(f.location, f.snapshot, { userId, blockId }, AbortSignal.timeout(3000)),
      ).rejects.toThrow()
    }
  } finally {
    f.close()
  }
}, 10_000)

test('redirecionamento não é seguido e erro de fetch não revela a URL privada', async () => {
  const f = await fixture()
  try {
    f.setHandler(
      async () =>
        new Response(null, {
          status: 302,
          headers: { location: 'http://169.254.169.254/metadata' },
        }),
    )
    await expect(
      f.service.load(f.location, f.snapshot, { userId, blockId }, AbortSignal.timeout(1000)),
    ).rejects.toThrow('preservado')
    expect(f.requests).toHaveLength(1)
    const request = new Proxy(fetch, {
      apply: () => Promise.reject(Error('private-test-signature-in-native-error')),
    })
    const service = new PintaLessonSourceService({ ...f.options, request })
    const error = await service
      .load(f.location, f.snapshot, { userId, blockId }, AbortSignal.timeout(1000))
      .catch((error: unknown) => error)
    expect(error).toBeInstanceOf(Error)
    if (!(error instanceof Error)) throw Error('Erro esperado')
    expect(error.message).not.toContain('private-test-signature-in-native-error')
    expect(error.message).toContain('preservado')
  } finally {
    f.close()
  }
})

test('cancelar durante HTTP recusa a confirmação sem esperar a resposta atrasada', async () => {
  const f = await fixture()
  const entered = Promise.withResolvers<void>(),
    release = Promise.withResolvers<void>()
  const controller = new AbortController()
  try {
    f.setHandler(async () => {
      entered.resolve()
      await release.promise
      return new Response(gzipSync(f.json))
    })
    const pending = f.service.load(f.location, f.snapshot, { userId, blockId }, controller.signal)
    await entered.promise
    controller.abort(new DOMException('Withdrawn', 'AbortError'))
    await expect(pending).rejects.toThrow('Withdrawn')
    expect(f.requests).toHaveLength(1)
  } finally {
    release.resolve()
    f.close()
  }
})
