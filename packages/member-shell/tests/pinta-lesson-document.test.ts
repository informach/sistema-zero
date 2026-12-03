import { expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { creationStorageKey } from '@sistemazero/core/creations'
import {
  PINTA_LESSON_STORAGE_PROTOCOL,
  pintaLessonDraftSealedKey,
} from '@sistemazero/core/creations/pinta-lesson-storage'
import { pintaLessonDeliveryKey } from '@sistemazero/core/learning'
import {
  type PintaLessonModel,
  pintaLessonModelKey,
} from '@sistemazero/core/learning/pinta-lesson-model'
import { createLessonAsset, pintaAssetToWire } from '@sistemazero/pinta/assets'
import {
  MAX_PINTA_LESSON_DOCUMENT_BYTES,
  pintaLessonDocumentFingerprint,
  readPintaLessonDocument,
  writePintaLessonDocument,
} from '@sistemazero/pinta/assets/lesson'
import { automapFixture } from '../../pinta/src/testing/automapFixture'
import { prepareMapRegions } from '../../pinta/src/tiles/regionMap'
import { LessonDraftOutdatedError } from '../src/lib/lesson-draft-cloud'
import {
  decodePintaLessonSeed,
  loadPintaLessonDelivery,
  loadPintaLessonDraft,
  loadPintaLessonModel,
} from '../src/lib/pinta-lesson-document'

async function fixture() {
  const { map, sheet, book } = await automapFixture(),
    prepared = prepareMapRegions(map)
  if (!prepared.ok) throw Error(prepared.reason)
  const root = { ...prepared.map, schema: 9 as const, automapping: book }
  const encoded = await writePintaLessonDocument(root, [sheet])
  if (!encoded.ok) throw Error(encoded.reason)
  const userId = randomUUID(),
    blockId = randomUUID(),
    requestId = randomUUID(),
    copyGeneration = randomUUID()
  const storageKey = pintaLessonDeliveryKey(userId, blockId, requestId, copyGeneration)
  const snapshot = {
    kind: 'pinta-lesson-delivery' as const,
    version: 1 as const,
    requestId,
    copyGeneration,
    blockRevision: 'r1',
    source: { itemId: blockId, revision: 3, formatVersion: 8 as const, storageKey },
  }
  const requests: string[] = []
  let handler: () => Response = () => new Response(gzipSync(encoded.json))
  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch(request) {
      requests.push(new URL(request.url).pathname)
      return handler()
    },
  })
  const view = {
    asset: snapshot,
    document: {
      snapshot,
      downloadUrl: new URL(storageKey, server.url).href + '?signature=private',
    },
  }
  return {
    view,
    owner: { userId, blockId },
    root,
    sheet,
    json: encoded.json,
    requests,
    options: { allowLoopbackHttp: true },
    setHandler(next: typeof handler) {
      handler = next
    },
    close() {
      server.stop(true)
    },
  }
}

test('leitor do cliente baixa a cópia gzip inteira e preserva raiz, regras e dependência', async () => {
  const f = await fixture()
  try {
    const read = await loadPintaLessonDelivery(f.view, f.owner, f.options)
    expect(read.json).toBe(f.json)
    expect(read.root).toEqual(f.root)
    expect(read.root.id).not.toBe(f.owner.blockId)
    expect(read.assets.find((asset) => asset.id === f.sheet.id)).toEqual(f.sheet)
    expect(f.requests).toHaveLength(1)
  } finally {
    f.close()
  }
})

test('dono, bloco, revisão entre referências e URL trocada são recusados antes do HTTP', async () => {
  const f = await fixture()
  try {
    await expect(
      loadPintaLessonDelivery(f.view, { ...f.owner, userId: randomUUID() }, f.options),
    ).rejects.toThrow()
    await expect(
      loadPintaLessonDelivery(f.view, { ...f.owner, blockId: randomUUID() }, f.options),
    ).rejects.toThrow()
    const mismatch = structuredClone(f.view)
    mismatch.document.snapshot = {
      ...mismatch.document.snapshot,
      source: { ...mismatch.document.snapshot.source, revision: 4 },
    }
    await expect(loadPintaLessonDelivery(mismatch, f.owner, f.options)).rejects.toThrow()
    for (const downloadUrl of [
      'https://storage.test/wrong.gz?signature=private',
      'http://169.254.169.254/metadata',
    ])
      await expect(
        loadPintaLessonDelivery(
          { ...f.view, document: { ...f.view.document, downloadUrl } },
          f.owner,
          f.options,
        ),
      ).rejects.toThrow()
    expect(f.requests).toEqual([])
  } finally {
    f.close()
  }
})

test('corte e peça ausente recusam o documento inteiro', async () => {
  const f = await fixture()
  try {
    const missing = JSON.parse(f.json)
    missing.gallery.assets = missing.gallery.assets.filter(
      (asset: { id: string }) => asset.id === f.root.id,
    )
    for (const body of [f.json.slice(0, -20), JSON.stringify(missing)]) {
      f.setHandler(() => new Response(gzipSync(body)))
      await expect(loadPintaLessonDelivery(f.view, f.owner, f.options)).rejects.toThrow(
        'cópia completa',
      )
    }
  } finally {
    f.close()
  }
})

test('UTF8 inválido dentro de nome e gzip descomprimido excessivo são recusados', async () => {
  const f = await fixture()
  try {
    const invalid = Buffer.from(f.json),
      offset = invalid.indexOf('mapa')
    if (offset < 0) throw Error('Missing name')
    invalid[offset] = 0xff
    f.setHandler(() => new Response(gzipSync(invalid)))
    await expect(loadPintaLessonDelivery(f.view, f.owner, f.options)).rejects.toThrow(
      'cópia completa',
    )
    // Constructed only by this GitHub test, never downloaded to the local workstation.
    const bomb = gzipSync(' '.repeat(MAX_PINTA_LESSON_DOCUMENT_BYTES + 1))
    f.setHandler(() => new Response(bomb))
    await expect(loadPintaLessonDelivery(f.view, f.owner, f.options)).rejects.toThrow(
      'cópia completa',
    )
  } finally {
    f.close()
  }
})

test('redirecionamento e falha de rede não revelam URL nem assinatura privada', async () => {
  const f = await fixture()
  try {
    f.setHandler(
      () =>
        new Response(null, {
          status: 302,
          headers: { location: 'https://outside.test/?signature=secret' },
        }),
    )
    const error = await loadPintaLessonDelivery(f.view, f.owner, f.options).catch(
      (error: unknown) => error,
    )
    expect(String(error)).not.toContain('signature')
    expect(String(error)).not.toContain('outside.test')
    expect(error).toBeInstanceOf(Error)
  } finally {
    f.close()
  }
})

test('cancelamento encerra uma resposta incompleta sem entregar um documento', async () => {
  const f = await fixture(),
    controller = new AbortController()
  let entered!: () => void
  const reading = new Promise<void>((resolve) => {
    entered = resolve
  })
  f.setHandler(
    () =>
      new Response(
        new ReadableStream<Uint8Array>({
          start(stream) {
            stream.enqueue(Uint8Array.from(gzipSync(f.json).subarray(0, 10)))
            entered()
          },
        }),
      ),
  )
  const pending = loadPintaLessonDelivery(f.view, f.owner, {
    ...f.options,
    signal: controller.signal,
  })
  try {
    await reading
    controller.abort(new Error('withdrawn'))
    await expect(pending).rejects.toThrow('withdrawn')
  } finally {
    controller.abort()
    f.close()
    await pending.catch(() => {})
  }
})

test('semente histórica continua legível e versão futura exige atualização sem truncar', async () => {
  const legacy = createLessonAsset('pixel-sprite', 16)
  if (!legacy) throw Error('Missing legacy seed')
  const read = await decodePintaLessonSeed(pintaAssetToWire(legacy))
  expect(read.root).toEqual(legacy)
  expect(read.assets).toHaveLength(1)
  const future = JSON.parse(read.json)
  future.version = 2
  await expect(decodePintaLessonSeed(future)).rejects.toBeInstanceOf(LessonDraftOutdatedError)
})

function draftTicket(
  f: Awaited<ReturnType<typeof fixture>>,
  audience: 'kids' | 'adult',
  sealed = true,
) {
  const key = sealed
    ? pintaLessonDraftSealedKey(f.owner.userId, f.owner.blockId, 3, audience)
    : creationStorageKey(f.owner.userId, 'lesson-pinta', f.owner.blockId, 3, audience)
  return {
    downloadUrl: new URL('/' + key, f.view.document.downloadUrl).href,
    revision: 3,
    bytes: gzipSync(f.json).length,
    parts: [],
    item: { tool: 'lesson-pinta', itemId: f.owner.blockId, revision: 3, formatVersion: 8 },
    ...(sealed ? { pintaLessonStorage: PINTA_LESSON_STORAGE_PROTOCOL } : {}),
  }
}

test('rascunho próprio usa o mesmo leitor integral, com namespace adulto/kids e arquivo histórico ou selado', async () => {
  const f = await fixture()
  try {
    for (const audience of ['kids', 'adult'] as const)
      for (const sealed of [true, false]) {
        const view = draftTicket(f, audience, sealed)
        const result = await loadPintaLessonDraft(view, { ...f.owner, audience }, f.options)
        expect(result.json).toBe(f.json)
        expect(result.root).toEqual(f.root)
        expect(result.assets.find((asset) => asset.id === f.sheet.id)).toEqual(f.sheet)
      }
    expect(f.requests).toHaveLength(4)
  } finally {
    f.close()
  }
})

test('rascunho troca de dono/bloco/revisão/peças não faz HTTP para outro arquivo', async () => {
  const f = await fixture(),
    owner = { ...f.owner, audience: 'kids' as const },
    view = draftTicket(f, 'kids')
  try {
    for (const changes of [
      { userId: randomUUID() },
      { blockId: randomUUID() },
      { audience: 'adult' as const },
    ])
      await expect(
        loadPintaLessonDraft(view, { ...owner, ...changes }, f.options),
      ).rejects.toThrow()
    for (const changes of [
      { revision: 4 },
      { item: { ...view.item, itemId: randomUUID() } },
      { item: { ...view.item, tool: 'pinta' } },
      { parts: [{ hash: 'a'.repeat(64) }] },
      { downloadUrl: 'https://storage.test/other?signature=secret' },
    ])
      await expect(
        loadPintaLessonDraft({ ...view, ...changes }, owner, f.options),
      ).rejects.toThrow()
    expect(f.requests).toEqual([])
  } finally {
    f.close()
  }
})

test('protocolo futuro e cancelamento preservam o rascunho sem baixar arquivo', async () => {
  const f = await fixture(),
    owner = { ...f.owner, audience: 'kids' as const },
    view = draftTicket(f, 'kids')
  try {
    for (const changes of [
      { pintaLessonStorage: 'pinta-lesson-sealed-v2' },
      { item: { ...view.item, formatVersion: 9 } },
    ])
      await expect(
        loadPintaLessonDraft({ ...view, ...changes }, owner, f.options),
      ).rejects.toBeInstanceOf(LessonDraftOutdatedError)
    const controller = new AbortController(),
      reason = new Error('owner ended')
    controller.abort(reason)
    await expect(
      loadPintaLessonDraft(view, owner, { ...f.options, signal: controller.signal }),
    ).rejects.toBe(reason)
    expect(f.requests).toEqual([])
  } finally {
    f.close()
  }
})

async function modelFixture() {
  const f = await fixture(),
    document = await readPintaLessonDocument(f.json)
  if (!document.ok) throw Error(document.reason)
  const fingerprint = await pintaLessonDocumentFingerprint(document)
  if (!fingerprint) throw Error('Missing fingerprint')
  const gzip = gzipSync(f.json),
    sha256 = createHash('sha256').update(gzip).digest('hex')
  const model: PintaLessonModel = {
    kind: 'pinta-lesson-model',
    version: 1,
    formatVersion: 8,
    sha256,
    bytes: gzip.length,
    contentFingerprint: fingerprint,
    root: { id: document.root.id, kind: document.root.kind, name: document.root.name },
    storageRef: 'r2priv:' + pintaLessonModelKey(sha256),
  }
  const downloadUrl = f.view.document.downloadUrl.replace(
    f.view.asset.source.storageKey,
    pintaLessonModelKey(sha256),
  )
  return { ...f, model, modelView: { model, downloadUrl } }
}

test('modelo didático usa o mesmo leitor integral e confere hash comprimido, raiz, regras e peças', async () => {
  const f = await modelFixture()
  try {
    const result = await loadPintaLessonModel(f.modelView, f.model, f.options)
    expect(result.json).toBe(f.json)
    expect(result.root).toEqual(f.root)
    expect(result.assets.find((asset) => asset.id === f.sheet.id)).toEqual(f.sheet)
    expect(f.requests).toHaveLength(1)
  } finally {
    f.close()
  }
})

test('modelo futuro, referência pessoal, view trocada e URL sem a chave canônica não fazem HTTP', async () => {
  const f = await modelFixture()
  try {
    for (const model of [
      { ...f.model, version: 2 },
      { ...f.model, storageRef: 'r2priv:creations/private.gz' },
    ])
      await expect(
        loadPintaLessonModel({ ...f.modelView, model }, model, f.options),
      ).rejects.toThrow()
    await expect(
      loadPintaLessonModel(
        { ...f.modelView, model: { ...f.model, root: { ...f.model.root, id: 'outro' } } },
        f.model,
        f.options,
      ),
    ).rejects.toThrow()
    await expect(
      loadPintaLessonModel(
        { ...f.modelView, downloadUrl: 'https://private.test/wrong.gz' },
        f.model,
        f.options,
      ),
    ).rejects.toThrow()
    expect(f.requests).toEqual([])
  } finally {
    f.close()
  }
})

test('metadados e impressão incorretos ou gzip diferente com o mesmo JSON não entregam modelo', async () => {
  const f = await modelFixture()
  try {
    for (const model of [
      { ...f.model, bytes: f.model.bytes + 1 },
      { ...f.model, root: { ...f.model.root, id: 'outro' } },
      { ...f.model, contentFingerprint: 'v2:' + 'a'.repeat(64) },
    ])
      await expect(
        loadPintaLessonModel({ ...f.modelView, model }, model, f.options),
      ).rejects.toThrow('modelo completo')
    const changedHeader = gzipSync(f.json)
    changedHeader[4] = 1 // Same length and decompressed JSON; only the immutable compressed digest differs.
    f.setHandler(() => new Response(changedHeader))
    await expect(loadPintaLessonModel(f.modelView, f.model, f.options)).rejects.toThrow(
      'modelo completo',
    )
  } finally {
    f.close()
  }
})
