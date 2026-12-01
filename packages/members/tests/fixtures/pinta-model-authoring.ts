import { createHash, randomUUID } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import {
  type PintaLessonModel,
  PintaLessonModelSchema,
  pintaLessonModelKey,
} from '@sistemazero/core/learning/pinta-lesson-model'
import { type PintaWorkshopAsset, pintaAssetFromWire } from '@sistemazero/pinta/assets'
import {
  pintaLessonDocumentFingerprint,
  writePintaLessonDocument,
} from '@sistemazero/pinta/assets/lesson'
import { PintaLessonModelSourceService } from '../../src/application/learning/pinta-lesson-model-source.service'
import {
  changeDraft,
  draftRequest,
  publishBlock,
  publishDraft,
  readDraft,
} from '../draft-authoring-helpers'
import type { buildApp } from '../helpers'

type App = ReturnType<typeof buildApp>['app']
/** Real immutable file/HTTP model admission for authoring regression tests. */
export function createPintaModelAuthoringFixture() {
  const files = new Map<string, Uint8Array>()
  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch(request) {
      const bytes = files.get(new URL(request.url).pathname)
      return bytes
        ? new Response(Uint8Array.from(bytes), {
            headers: { 'content-type': 'application/gzip', 'content-length': String(bytes.length) },
          })
        : new Response('', { status: 404 })
    },
  })
  const base = new URL('private/', server.url).href
  const source = new PintaLessonModelSourceService({
    storageBaseURL: base,
    allowLoopbackHttp: true,
  })
  const url = (model: PintaLessonModel) => new URL(pintaLessonModelKey(model.sha256), base).href
  async function prepare(
    asset: PintaWorkshopAsset,
    nativeAssets: readonly PintaWorkshopAsset[] = [asset],
  ) {
    const written = await writePintaLessonDocument(asset, nativeAssets)
    if (!written.ok) throw Error('Incomplete authoring fixture: ' + written.reason)
    const fingerprint = await pintaLessonDocumentFingerprint(written.document)
    if (!fingerprint) throw Error('Missing fingerprint')
    const bytes = gzipSync(written.json),
      sha256 = createHash('sha256').update(bytes).digest('hex')
    const model: PintaLessonModel = {
      kind: 'pinta-lesson-model',
      version: 1,
      formatVersion: 8,
      bytes: bytes.length,
      sha256,
      contentFingerprint: fingerprint,
      root: {
        id: written.document.root.id,
        name: written.document.root.name,
        kind: written.document.root.kind,
      },
      storageRef: 'r2priv:' + pintaLessonModelKey(sha256),
    }
    files.set(new URL(url(model)).pathname, bytes)
    return { model, sourceURL: url(model) }
  }
  async function attach(app: App, lessonId: string, blockId: string, model: PintaLessonModel) {
    const draft = await readDraft(app, lessonId)
    return draftRequest(app, lessonId, '', 'PATCH', {
      expectedRevision: draft.revision,
      operationId: randomUUID(),
      change: { type: 'pinta-model', blockId, model },
      modelSourceURL: url(model),
    })
  }
  return {
    source,
    prepare,
    bytes: (key: string) => files.get(new URL(key, base).pathname),
    close: () => server.stop(true),
    async publish(
      app: App,
      lessonId: string,
      body: {
        content: { kind: string; [key: string]: unknown }
        nativeAssets?: readonly PintaWorkshopAsset[]
        draftOnly?: true
      },
      headers: Record<string, string> = {},
      blockId: string = randomUUID(),
    ) {
      const asset = pintaAssetFromWire(body.content.initialAsset)
      if (!asset) return publishBlock(app, lessonId, body, headers, blockId)
      const { model } = await prepare(asset, body.nativeAssets ?? [asset])
      const before = await readDraft(app, lessonId)
      const previous = before.document.blocks.find((block) => block.id === blockId)
      const saved = await changeDraft(
        app,
        lessonId,
        {
          type: 'block',
          block: {
            id: blockId,
            content: { ...body.content, initialAsset: previous?.content.initialAsset ?? null },
          },
          sectionId: before.document.sections[0]?.id,
        },
        headers,
      )
      if (saved.status !== 200) return saved
      const admitted = await attach(app, lessonId, blockId, model)
      if (admitted.status !== 200) return admitted
      if (body.draftOnly) return admitted
      const published = await publishDraft(app, lessonId)
      if (published.status !== 200) {
        if (previous) {
          const controls = await changeDraft(
            app,
            lessonId,
            {
              type: 'block',
              block: { ...previous, content: { ...previous.content, initialAsset: model } },
            },
            headers,
          )
          if (controls.status !== 200) throw Error(await controls.text())
        }
        const cleanup = previous
          ? await attach(
              app,
              lessonId,
              blockId,
              PintaLessonModelSchema.parse(previous.content.initialAsset),
            )
          : await changeDraft(app, lessonId, { type: 'remove-block', blockId })
        if (cleanup.status !== 200) throw Error(await cleanup.text())
      }
      return published
    },
  }
}
