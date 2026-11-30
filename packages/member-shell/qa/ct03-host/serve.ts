import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import tailwind from '@tailwindcss/postcss'
import { pintaLessonDeliveryKey } from '../../../core/src/learning'
import { studioLessonBaseline } from '../../../members/src/domain/studio/lesson-baseline'
import { writePintaLessonDocument } from '../../../pinta/src/assets/lesson'
import { createTilemapAsset, createTilesetAsset } from '../../../pinta/src/core/project'
import { prepareMapRegions } from '../../../pinta/src/tiles/regionMap'
import { createEmptyProject } from '../../../studio/src/core/project'
import { gameTwoDManifest } from '../../../studio/src/official-extensions/game-2d/manifest'

if (process.env.GITHUB_ACTIONS !== 'true')
  throw Error('Execute this browser qualification on GitHub Actions.')
const blockId = '33333333-3333-4333-8333-333333333333'
const lessonId = '22222222-2222-4222-8222-222222222222'
const owners = ['11111111-1111-4111-8111-111111111111', '44444444-4444-4444-8444-444444444444']
const pintaBlockId = '55555555-5555-4555-8555-555555555555'
const requestId = '66666666-6666-4666-8666-666666666666'
const copyGeneration = '77777777-7777-4777-8777-777777777777'
const initial = {
  ...createEmptyProject(blockId, 'Projeto da aula'),
  installedExtensions: [
    { id: gameTwoDManifest.id, version: gameTwoDManifest.version, installedAt: 1 },
  ],
}
const content = {
  kind: 'studio' as const,
  purpose: 'experiment' as const,
  initialProject: initial,
  level: 'intermediario' as const,
  artSlots: [{ name: 'meu-cenario', sourceBlockId: pintaBlockId, mode: 'add' as const }],
}
const baseline = studioLessonBaseline({
  blockId,
  lessonId,
  courseId: '88888888-8888-4888-8888-888888888888',
  configuration: content,
})
const sheet = createTilesetAsset({ name: 'pecas-da-aula', tileSize: 16 })
const prepared = prepareMapRegions(
  createTilemapAsset({ name: 'cenario-da-aula', tilesetId: sheet.id, cols: 3, rows: 2 }),
)
if (!prepared.ok) throw Error(prepared.reason)
const file = await writePintaLessonDocument(prepared.map, [sheet])
if (!file.ok) throw Error(file.reason)
const gzip = Uint8Array.from(gzipSync(file.json))
const app = resolve(import.meta.dir, '../../../community-kids')
const postcss = createRequire(Bun.resolveSync('@tailwindcss/postcss', app))('postcss')
const cssPath = resolve(app, 'src/app/globals.css')
const styles = await postcss([tailwind()]).process(await Bun.file(cssPath).text(), {
  from: cssPath,
})
const build = await Bun.build({
  entrypoints: [resolve(import.meta.dir, 'client.tsx')],
  target: 'browser',
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
})
if (!build.success) throw new AggregateError(build.logs, 'CT03 host build failed')
const js = build.outputs.find((output) => output.path.endsWith('.js'))
const css = build.outputs.find((output) => output.path.endsWith('.css'))
if (!js) throw Error('Missing host bundle')
const calls: { path: string; owner: string }[] = []
Bun.serve({
  hostname: '127.0.0.1',
  port: Number(process.env.CT03_HOST_PORT ?? 5213),
  async fetch(request) {
    const url = new URL(request.url),
      path = url.pathname
    if (path === '/client.js') return new Response(js)
    if (path === '/app.css')
      return new Response(styles.css, { headers: { 'Content-Type': 'text/css' } })
    if (path === '/studio.css')
      return new Response(css ?? '', { headers: { 'Content-Type': 'text/css' } })
    const owner = owners[url.searchParams.get('owner') === 'b' ? 1 : 0]!
    if (path === '/setup')
      return Response.json({ owner, blockId, lessonId, content, sourceId: prepared.map.id })
    if (path === '/calls') return Response.json(calls)
    if (path.startsWith('/api/')) {
      const viewer = request.headers.get('x-ct03-owner')
      if (!viewer || !owners.includes(viewer))
        return Response.json(
          { error: { message: 'Unknown controlled fixture owner' } },
          { status: 403 },
        )
      calls.push({ path, owner: viewer })
      // Controlled enrollment/baseline boundary; actual host/storage/codec/export run in Chromium.
      // Authentication and production access are qualified separately, never inferred here.
      if (path.endsWith('/studio-context'))
        return Response.json({ ...baseline, bound: true, readOnly: false })
      if (path.endsWith('/art-slots')) {
        const storageKey = pintaLessonDeliveryKey(viewer, pintaBlockId, requestId, copyGeneration)
        const snapshot = {
          kind: 'pinta-lesson-delivery',
          version: 1,
          requestId,
          copyGeneration,
          blockRevision: 'r1',
          source: { itemId: pintaBlockId, revision: 1, formatVersion: 8, storageKey },
        }
        return Response.json({
          slots: [
            {
              name: 'meu-cenario',
              mode: 'add',
              replaces: null,
              asset: snapshot,
              document: {
                snapshot,
                downloadUrl: 'https://ct03-storage.test/objects/' + storageKey,
              },
            },
          ],
        })
      }
      return Response.json(
        { error: { message: 'Unsupported fixture route: ' + path } },
        { status: 404 },
      )
    }
    if (path.startsWith('/objects/'))
      return new Response(gzip, { headers: { 'Content-Type': 'application/gzip' } })
    if (path.startsWith('/studio-sounds/'))
      return new Response(Bun.file(resolve(app, 'public', path.slice(1))))
    if (path === '/favicon.ico') return new Response(null, { status: 204 })
    if (path !== '/') return new Response('Not found', { status: 404 })
    return new Response(
      '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/app.css"><link rel="stylesheet" href="/studio.css"></head><body><div id="root"></div><script type="module" src="/client.js"></script></body></html>',
      { headers: { 'Content-Type': 'text/html' } },
    )
  },
})
console.log('CT03 real lesson host ready')
