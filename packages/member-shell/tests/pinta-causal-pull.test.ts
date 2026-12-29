import { expect, it } from 'bun:test'
import type { PintaCausalEntry } from '@sistemazero/core/creations/pinta-causal'
import { assetToJson } from '@sistemazero/pinta/assets'
import { createPixelSpriteAsset } from '../../pinta/src/core/project'
import { PintaCausalRequestError } from '../src/lib/pinta-causal-cloud'
import { discoverPintaCausalSnapshot, pullPintaCausalSnapshot } from '../src/lib/pinta-causal-pull'

it('only an account that has never seen the protocol can fall back after 404', async () => {
  const signal = new AbortController().signal
  let protocolKnown = false
  let available = false
  const probe = () =>
    discoverPintaCausalSnapshot({
      signal,
      local: {
        inspect: async () => ({
          version: 1,
          protocolKnown,
          epoch: null,
          pending: [],
          sealed: null,
          confirmed: new Map(),
        }),
        rememberProtocol: async () => {
          protocolKnown = true
        },
      },
      cloud: {
        snapshot: async () => (available ? { epoch: '1', requiredFormat: 6, entries: [] } : null),
      },
    })
  await expect(probe()).resolves.toBeNull()
  available = true
  await expect(probe()).resolves.toMatchObject({ epoch: '1' })
  available = false
  await expect(probe()).rejects.toMatchObject({ reason: 'protocol-required' })
})

async function gallery(count = 2) {
  const assets = Array.from({ length: count }, (_, i) =>
    createPixelSpriteAsset({ name: `casa${i}`, frameSize: 8 }),
  )
  const files = new Map<string, Uint8Array<ArrayBuffer>>()
  const entries: PintaCausalEntry[] = []
  for (const asset of assets) {
    const gzip = new Uint8Array(
      await new Response(
        new Blob([assetToJson(asset)]).stream().pipeThrough(new CompressionStream('gzip')),
      ).arrayBuffer(),
    )
    files.set(asset.id, gzip)
    entries.push({
      itemId: asset.id,
      kind: asset.kind,
      name: asset.name,
      itemUpdatedAt: new Date(asset.updatedAt).toISOString(),
      formatVersion: 1,
      revision: 1,
      sha256: 'a'.repeat(64),
      layoutRevision: null,
      bytes: gzip.byteLength,
      coverage: 'certified',
    })
  }
  const controller = new AbortController()
  const applied: string[][] = []
  const verified: string[] = []
  const downloaded: string[] = []
  type PullOptions = Parameters<typeof pullPintaCausalSnapshot>[0]
  const pull = (download: PullOptions['cloud']['download']) =>
    pullPintaCausalSnapshot({
      snapshot: { epoch: '2', requiredFormat: 6, entries },
      signal: controller.signal,
      local: {
        inspect: async () => ({
          version: 1,
          protocolKnown: true,
          epoch: '1',
          pending: [],
          sealed: null,
          confirmed: new Map(),
        }),
        capture: async (ids) => ids.map((id) => ({ id, before: null, beforeRevision: null })),
        pullImpact: async () => ({ ids: [...files.keys()], blocked: false }),
        applyPull: async (change) => {
          applied.push(change.transitions.map((item) => item.id))
          return true
        },
      },
      cloud: {
        download: async (entry, epoch, signal) => {
          downloaded.push(entry.itemId)
          expect(epoch).toBe('2')
          return download(entry, epoch, signal)
        },
        verifyEpoch: async (epoch) => {
          verified.push(epoch)
        },
      },
      isOpen: () => false,
      withClosed: (_, apply) => apply(),
    })
  return { controller, applied, downloaded, entries, files, pull, verified }
}

it('a corrupt second member cannot apply or confirm any page of the pull', async () => {
  const g = await gallery()
  const first = g.files.get(g.entries[0]!.itemId)!
  expect(await g.pull(async () => first)).toBe(false)
  expect(g.downloaded).toEqual([...g.files.keys()])
  expect(g.applied).toEqual([])
  expect(g.verified).toEqual([])
})

it('sobrepõe três leituras pequenas, isola arquivos grandes e aplica uma vez na ordem da captura', async () => {
  const g = await gallery(6)
  g.entries[3]!.bytes = 5 * 1024 * 1024
  const concurrent: number[] = []
  let active = 0
  const done = await g.pull(async (entry) => {
    concurrent.push(++active)
    await Bun.sleep(entry === g.entries[0] ? 10 : 1)
    active--
    return g.files.get(entry.itemId)!
  })
  expect(done).toBe(true)
  expect(concurrent).toEqual([1, 2, 3, 1, 1, 2])
  expect(g.verified).toEqual(['2'])
  expect(g.applied).toEqual([[...g.files.keys()]])
})

it('um 503 transitório repete só o desenho que faltou, uma vez na mesma captura', async () => {
  const g = await gallery(4)
  const last = g.entries.at(-1)!.itemId
  let failed = false
  expect(
    await g.pull(async (entry) => {
      if (entry.itemId === last && !failed) {
        failed = true
        throw new PintaCausalRequestError(503, 'unavailable')
      }
      return g.files.get(entry.itemId)!
    }),
  ).toBe(true)
  expect(g.downloaded).toEqual([...g.files.keys(), last])
  expect(g.verified).toEqual(['2'])
  expect(g.applied).toHaveLength(1)
})

it('não repete permissão negada, pausa explícita, mudança de versão ou leitura cancelada', async () => {
  for (const error of [
    new PintaCausalRequestError(403, 'forbidden'),
    new PintaCausalRequestError(409, 'epoch-changed'),
    new PintaCausalRequestError(503, 'source-migrating'),
    new PintaCausalRequestError(503, 'unavailable', undefined, 5000),
  ]) {
    const g = await gallery(1)
    await expect(
      g.pull(async () => {
        throw error
      }),
    ).rejects.toBe(error)
    expect(g.downloaded).toHaveLength(1)
    expect(g.verified).toEqual([])
    expect(g.applied).toEqual([])
  }
  const g = await gallery(1)
  const abort = new Error('saiu do perfil')
  await expect(
    g.pull(async () => {
      g.controller.abort(abort)
      throw new PintaCausalRequestError(503, 'unavailable')
    }),
  ).rejects.toBe(abort)
  expect(g.downloaded).toHaveLength(1)
  expect(g.applied).toEqual([])
})
