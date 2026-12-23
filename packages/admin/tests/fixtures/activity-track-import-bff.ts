import { beforeEach, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ACTIVITY_TRACK_IMPORT_MAX_BYTES,
  ActivityTrackImportIndexSchema,
} from '@sistemazero/core/activity-manifests'

mock.module('server-only', () => ({}))
const gateway = { ...(await import('../../src/server/gateway')) }
let result: { status: number; body: unknown } = { status: 200, body: null }
const calls: { path: string; body: unknown }[] = []
mock.module('../../src/server/gateway', () => ({
  ...gateway,
  gatewayFetch: async (path: string, options: { body: unknown }) => {
    calls.push({ path, body: options.body })
    return result
  },
}))
const { activityTrackImport } = await import('../../src/server/activity-track-import')
const full = ActivityTrackImportIndexSchema.parse(
  await Bun.file(
    new URL(
      '../../../../docs/aulas-interativas-tecnico/manifestos-bibliotecas/expansao-missao-saber/acervo/trilhas.json',
      import.meta.url,
    ),
  ).json(),
)
const index = { ...full, tracks: full.tracks.slice(0, 1) }
const operationId = randomUUID(),
  trackId = randomUUID()
const input = { index, libraryIds: null }
const command = { ...input, operationId, expectedFingerprint: 'a'.repeat(64) }
const preview = {
  fingerprint: 'a'.repeat(64),
  sourceNamespace: index.sourceNamespace,
  canApply: true,
  libraries: [],
  tracks: [
    {
      key: index.tracks[0]!.id,
      trackId,
      title: index.tracks[0]!.title,
      suggestedBand: 'inventor',
      ageBand: 'inventor',
      status: 'create',
      itemCount: 26,
      existingTitle: null,
      existingStatus: null,
      missingKeys: [],
      ambiguousKeys: [],
      reservedKeys: [],
      differentBandKeys: [],
    },
  ],
}
const receipt = {
  operationId,
  tracks: [{ key: index.tracks[0]!.id, trackId, status: 'created', itemCount: 26 }],
}
const request = (body: unknown) =>
  new Request('http://admin.test/api/activity-library/tracks/preview', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
beforeEach(() => {
  calls.length = 0
  result = { status: 200, body: preview }
})

test('prévia e aplicação conservam comando, fonte, recibo e no-store', async () => {
  const first = await activityTrackImport(request(input), 'preview')
  expect(first.status).toBe(200)
  expect(first.headers.get('cache-control')).toBe('private, no-store')
  expect(await first.json()).toEqual(preview)
  result = { status: 200, body: receipt }
  expect((await activityTrackImport(request(command), 'apply')).status).toBe(200)
  expect(calls).toEqual([
    { path: '/members/admin/activity-track-import/preview', body: input },
    { path: '/members/admin/activity-track-import/apply', body: command },
  ])
})
test('recibo de outro pedido e fonte ou trilha trocada não são confirmados', async () => {
  for (const body of [
    { ...receipt, operationId: randomUUID() },
    { ...receipt, tracks: [{ ...receipt.tracks[0], key: 'outra-trilha' }] },
  ]) {
    result = { status: 200, body }
    expect((await activityTrackImport(request(command), 'apply')).status).toBe(502)
  }
  result = { status: 200, body: { ...preview, sourceNamespace: 'outra.origem' } }
  expect((await activityTrackImport(request(input), 'preview')).status).toBe(502)
})
test('comando estrito e teto do índice recusam antes de encaminhar', async () => {
  expect(
    (await activityTrackImport(request({ ...input, actorId: randomUUID() }), 'preview')).status,
  ).toBe(400)
  expect(
    (
      await activityTrackImport(
        request({ padding: 'x'.repeat(ACTIVITY_TRACK_IMPORT_MAX_BYTES + 65_536) }),
        'preview',
      )
    ).status,
  ).toBe(413)
  expect(calls).toEqual([])
})
