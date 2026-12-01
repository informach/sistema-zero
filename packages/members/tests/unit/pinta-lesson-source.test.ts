import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { pintaLessonDeliveryKey } from '@sistemazero/core/learning'
import {
  type PintaLessonModel,
  pintaLessonModelKey,
} from '@sistemazero/core/learning/pinta-lesson-model'
import {
  MAX_PINTA_LESSON_DOCUMENT_BYTES,
  pintaLessonDocumentFingerprint,
  readPintaLessonDocument,
  writePintaLessonDocument,
} from '@sistemazero/pinta/assets/lesson'
import { automapFixture } from '../../../pinta/src/testing/automapFixture'
import { prepareMapRegions } from '../../../pinta/src/tiles/regionMap'
import { PintaLessonModelSourceService } from '../../src/application/learning/pinta-lesson-model-source.service'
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

async function modelFixture() {
  const f = await fixture(),
    gzip = gzipSync(f.json)
  const document = await readPintaLessonDocument(f.json)
  if (!document.ok) throw Error('Invalid model fixture')
  const contentFingerprint = await pintaLessonDocumentFingerprint(document)
  if (!contentFingerprint) throw Error('Missing model fingerprint')
  const sha256 = createHash('sha256').update(gzip).digest('hex')
  const model: PintaLessonModel = {
    kind: 'pinta-lesson-model',
    version: 1,
    formatVersion: 8,
    sha256,
    bytes: gzip.length,
    contentFingerprint,
    root: { id: f.root.id, name: f.root.name, kind: f.root.kind },
    storageRef: 'r2priv:' + pintaLessonModelKey(sha256),
  }
  const url =
    new URL(pintaLessonModelKey(sha256), f.options.storageBaseURL).href + '?signature=private-model'
  const respond = (bytes: Uint8Array) =>
    new Response(Uint8Array.from(bytes), {
      headers: { 'content-type': 'application/gzip', 'content-length': String(bytes.byteLength) },
    })
  f.setHandler(async () => respond(gzip))
  const service = new PintaLessonModelSourceService(f.options)
  return { ...f, gzip, model, url, respond, service }
}

test('modelo didático é conferido por HTTP real e devolve somente referência pequena', async () => {
  const f = await modelFixture()
  try {
    const result = await f.service.load(f.model, f.url, AbortSignal.timeout(2000))
    expect(result).toEqual(f.model)
    expect(JSON.stringify(result)).not.toContain('gallery')
    expect(JSON.stringify(result)).not.toContain('signature')
    expect(f.requests).toEqual([new URL(f.url).pathname])
  } finally {
    f.close()
  }
})

test('modelo pessoal, outro bucket/origem, caminho trocado e formato futuro são recusados antes de HTTP', async () => {
  const f = await modelFixture()
  try {
    for (const [model, url] of [
      [{ ...f.model, storageRef: 'r2priv:creations/student/private.gz' }, f.url],
      [{ ...f.model, version: 2 }, f.url],
      [f.model, 'http://169.254.169.254/metadata'],
      [f.model, f.url.replace('/bucket/', '/different/')],
      [f.model, f.url.replace(f.model.sha256, 'e'.repeat(64))],
      [f.model, f.url + '#fragment'],
    ] as const)
      await expect(f.service.load(model, url, AbortSignal.timeout(1000))).rejects.toThrow()
    await expect(
      new PintaLessonModelSourceService().load(f.model, f.url, AbortSignal.timeout(1000)),
    ).rejects.toThrow()
    expect(f.requests).toEqual([])
  } finally {
    f.close()
  }
})

test('hash, raiz, impressão, tamanho e gzip concatenado do modelo nunca viram vínculo aceito', async () => {
  const f = await modelFixture()
  try {
    for (const change of [
      { root: { ...f.model.root, id: 'wrong-root' } },
      { contentFingerprint: 'v2:' + 'd'.repeat(64) },
      { bytes: f.model.bytes + 1 },
    ])
      await expect(
        f.service.load({ ...f.model, ...change }, f.url, AbortSignal.timeout(2000)),
      ).rejects.toThrow()
    const joined = Buffer.concat([f.gzip, gzipSync('')])
    f.setHandler(async () => f.respond(joined))
    const sha256 = createHash('sha256').update(joined).digest('hex')
    const changed = {
      ...f.model,
      bytes: joined.length,
      sha256,
      storageRef: 'r2priv:' + pintaLessonModelKey(sha256),
    }
    const url = f.url.replace(f.model.sha256, sha256)
    await expect(f.service.load(changed, url, AbortSignal.timeout(2000))).rejects.toThrow()
    // Same byte count and a valid gzip still cannot claim another immutable file's digest.
    f.setHandler(async () => f.respond(f.gzip))
    const otherHash = 'a'.repeat(64)
    await expect(
      f.service.load(
        { ...f.model, sha256: otherHash, storageRef: 'r2priv:' + pintaLessonModelKey(otherHash) },
        f.url.replace(f.model.sha256, otherHash),
        AbortSignal.timeout(2000),
      ),
    ).rejects.toThrow()
  } finally {
    f.close()
  }
})

test('modelo não segue redirecionamento nem confirma uma resposta após cancelamento', async () => {
  const f = await modelFixture(),
    controller = new AbortController()
  const entered = Promise.withResolvers<void>(),
    release = Promise.withResolvers<void>()
  try {
    f.setHandler(
      async () =>
        new Response(null, {
          status: 302,
          headers: { location: 'http://169.254.169.254/metadata' },
        }),
    )
    await expect(f.service.load(f.model, f.url, AbortSignal.timeout(1000))).rejects.toThrow()
    expect(f.requests).toHaveLength(1)
    f.setHandler(async () => {
      entered.resolve()
      await release.promise
      return f.respond(f.gzip)
    })
    const pending = f.service.load(f.model, f.url, controller.signal)
    await entered.promise
    controller.abort(new Error('model-aborted'))
    await expect(pending).rejects.toThrow('model-aborted')
  } finally {
    release.resolve()
    f.close()
  }
})
