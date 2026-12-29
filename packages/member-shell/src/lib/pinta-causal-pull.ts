import {
  PINTA_MAX_READ_FORMAT_VERSION,
  pintaCanWriteNativeSchema,
} from '@sistemazero/core/creations'
import { awaitWithSignal } from '@sistemazero/core/http'
import type { PintaCausalLocalPort as NativeCausalPort } from '@sistemazero/pinta'
import {
  assetFromJson,
  isLegacyWorkshopAsset,
  MAX_BACKUP_FILE_BYTES,
  type PintaWorkshopAsset,
  pintaAssetSchema,
} from '@sistemazero/pinta/assets'
import {
  type PintaCausalCloud,
  PintaCausalRequestError,
  type PintaCloudSnapshot,
  pintaCausalGzipHash,
} from './pinta-causal-cloud'
import { pintaCausalRetryDelay } from './pinta-causal-retry'

/** A 404 is a compatibility signal only before the account has used the new protocol. */
type PintaCausalLocalPort = NativeCausalPort<PintaWorkshopAsset>

export async function discoverPintaCausalSnapshot(options: {
  local: Pick<PintaCausalLocalPort, 'inspect' | 'rememberProtocol'>
  cloud: Pick<PintaCausalCloud, 'snapshot'>
  signal: AbortSignal
}): Promise<PintaCloudSnapshot | null> {
  const { local, cloud, signal } = options
  const snapshot = await cloud.snapshot(signal)
  signal.throwIfAborted()
  if (snapshot === null) {
    const state = await local.inspect()
    signal.throwIfAborted()
    if (state.protocolKnown || state.unbased || state.sealed || state.pending.length > 0)
      throw new PintaCausalRequestError(409, 'protocol-required')
    return null
  }
  await local.rememberProtocol()
  return snapshot
}

export class PintaCausalRecoveryNeedsFilesError extends Error {}

export async function readPintaCausalJson(
  bytes: Uint8Array<ArrayBuffer>,
  signal: AbortSignal,
  budget = { remaining: MAX_BACKUP_FILE_BYTES },
): Promise<string> {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const reader = stream.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  const parts: string[] = []
  try {
    while (true) {
      const chunk = await awaitWithSignal(() => reader.read(), signal)
      if (chunk.done) break
      budget.remaining -= chunk.value.byteLength
      if (budget.remaining < 0) throw new Error('A galeria inteira não cabe neste aparelho.')
      parts.push(decoder.decode(chunk.value, { stream: true }))
    }
    parts.push(decoder.decode())
    return parts.join('')
  } finally {
    void reader.cancel().catch(() => {})
  }
}

type LocalPull = Parameters<PintaCausalLocalPort['applyPull']>[0]
type QueueState = Awaited<ReturnType<PintaCausalLocalPort['inspect']>>
type RetainedPort = Partial<
  Pick<PintaCausalLocalPort, 'retained' | 'inFlight' | 'pinned' | 'decodeCandidate'>
>

async function readRetainedCandidates(
  local: RetainedPort,
  state: QueueState,
  recovery: LocalPull['recoverUnit'],
  budget: { remaining: number },
  signal: AbortSignal,
): Promise<Pick<LocalPull, 'archived' | 'archivedPins'>> {
  const sealed = recovery ? state.sealed : null
  const groups = [
    ...(sealed
      ? [sealed.local, ...state.pending].map(({ opId, members }) => ({
          opId,
          members: members.map(({ itemId, localRevision, action }) => ({
            itemId,
            localRevision,
            deleted: action === 'delete',
          })),
        }))
      : []),
    ...(!recovery && state.unbased ? [state.unbased] : []),
  ]
  const archived: NonNullable<LocalPull['archived']>[number][] = []
  const archivedPins: NonNullable<LocalPull['archivedPins']>[number][] = []
  const decoded = new Map<string, PintaWorkshopAsset>()
  async function decode(
    put: NonNullable<Awaited<ReturnType<PintaCausalLocalPort['retained']>>>['puts'][number],
    blob: Blob | undefined,
  ): Promise<PintaWorkshopAsset> {
    if (!blob || blob.size !== put.bytes)
      throw Error('Não consegui conferir os arquivos guardados neste aparelho.')
    signal.throwIfAborted()
    const data = new Uint8Array(await blob.arrayBuffer())
    if ((await pintaCausalGzipHash(data.buffer)) !== put.sha256)
      throw Error('Não consegui conferir os arquivos guardados neste aparelho.')
    const asset =
      decoded.get(put.sha256) ??
      local.decodeCandidate?.(await readPintaCausalJson(data, signal, budget))
    if (
      !asset ||
      asset.id !== put.itemId ||
      asset.kind !== put.kind ||
      asset.name !== put.name ||
      new Date(asset.updatedAt).toISOString() !== put.itemUpdatedAt
    )
      throw Error('Não consegui abrir os arquivos guardados neste aparelho.')
    decoded.set(put.sha256, asset)
    return asset
  }
  for (const group of groups) {
    const isSeal = group.opId === sealed?.intent.opId
    const sent = isSeal ? await local.inFlight?.() : null
    const retained = isSeal ? null : await local.retained?.(group.opId)
    const puts =
      sent && sent.sealed.intentHash === recovery?.intentHash
        ? sent.sealed.intent.members.filter((member) => member.action === 'put')
        : retained?.puts
    const members = new Map(group.members.map((member) => [member.itemId, member]))
    for (const put of puts ?? []) {
      const member = members.get(put.itemId)
      const blob = (sent?.blobs ?? retained?.blobs)?.get(put.itemId)
      if (!member || member.deleted)
        throw Error('Não consegui conferir os arquivos guardados neste aparelho.')
      const asset = await decode(put, blob)
      archived.push({
        opId: group.opId,
        localRevision: member.localRevision,
        sha256: put.sha256,
        asset,
      })
    }
    const resources = await local.pinned?.(group.opId)
    for (const put of resources?.puts ?? []) {
      const asset = await decode(put, resources?.blobs.get(put.itemId))
      archivedPins.push({ opId: group.opId, sha256: put.sha256, asset })
    }
  }
  return { archived, archivedPins }
}

/** A newer reader still checks the native floor claimed by the verified catalog row. */
export function decodeCausalEntry(
  json: string,
  entry: PintaCloudSnapshot['entries'][number],
  decode?: NativeCausalPort<PintaWorkshopAsset>['decodeCandidate'],
) {
  const legacy = decode ? null : assetFromJson(json)
  const asset = decode ? decode(json) : legacy?.warnings.length ? null : legacy?.asset
  if (!asset || asset.id !== entry.itemId || asset.kind !== entry.kind || asset.name !== entry.name)
    return null
  const native = isLegacyWorkshopAsset(asset) ? pintaAssetSchema(asset) : asset.schema
  if (native === undefined || !pintaCanWriteNativeSchema(native, entry.formatVersion)) return null
  if (native >= 8 && new Date(asset.updatedAt).toISOString() !== entry.itemUpdatedAt) return null
  return asset
}

// Sobreponha só a rede. O arquivo grande viaja sozinho e a descompressão continua
// em ordem, sob o mesmo limite total da galeria, inclusive na recuperação de edições.
const MAX_BATCH_BYTES = 4 * 1024 * 1024
const MAX_BATCH_ITEMS = 3
type RemoteEntry = PintaCloudSnapshot['entries'][number]

async function* downloadedEntries(
  entries: RemoteEntry[],
  cloud: Pick<PintaCausalCloud, 'download'>,
  epoch: string,
  owner: AbortSignal,
) {
  const stop = new AbortController()
  const signal = AbortSignal.any([owner, stop.signal])
  let retried = false
  async function download(entry: RemoteEntry) {
    try {
      return await cloud.download(entry, epoch, signal)
    } catch (error) {
      // Uma única nova leitura por captura. Uma pausa explícita, mudança de versão,
      // revogação ou falha persistente continua a cargo da fila.
      if (
        retried ||
        !(error instanceof PintaCausalRequestError) ||
        error.status !== 503 ||
        error.reason !== 'unavailable' ||
        error.retryAfterMs !== undefined
      )
        throw error
      const delay = pintaCausalRetryDelay(error, 1)
      if (delay === null) throw error
      retried = true
      await awaitWithSignal(
        () => new Promise<void>((resolve) => setTimeout(resolve, delay)),
        signal,
      )
      signal.throwIfAborted()
      return cloud.download(entry, epoch, signal)
    }
  }
  try {
    for (let start = 0; start < entries.length; ) {
      signal.throwIfAborted()
      const batch: RemoteEntry[] = []
      let total = 0
      while (start < entries.length && batch.length < MAX_BATCH_ITEMS) {
        const entry = entries[start]!
        if (batch.length && total + entry.bytes > MAX_BATCH_BYTES) break
        total += entry.bytes
        batch.push(entry)
        start++
      }
      const data = await Promise.all(batch.map(download))
      for (const [i, entry] of batch.entries()) {
        signal.throwIfAborted()
        yield { entry, bytes: data[i]! }
      }
    }
  } finally {
    stop.abort()
  }
}

/** The input represents every visible ID at the same server epoch. */
export async function pullPintaCausalSnapshot(options: {
  reader?: number
  snapshot: PintaCloudSnapshot
  local: Pick<PintaCausalLocalPort, 'inspect' | 'capture' | 'pullImpact' | 'applyPull'> &
    RetainedPort
  cloud: Pick<PintaCausalCloud, 'download' | 'verifyEpoch'>
  signal: AbortSignal
  isOpen(id: string): boolean
  withClosed(ids: readonly string[], apply: () => Promise<boolean>): Promise<boolean>
  recoverUnit?: Parameters<PintaCausalLocalPort['applyPull']>[0]['recoverUnit']
}): Promise<boolean> {
  const { snapshot, local, cloud, signal } = options
  const state = await local.inspect()
  const visible = new Map(snapshot.entries.map((entry) => [entry.itemId, entry]))
  const recovery = options.recoverUnit
  if (recovery && state.sealed?.intent.opId !== recovery.opId) return false
  const recoverDiverged =
    !!recovery || (state.epoch !== null && !state.sealed && !state.pending.length && !state.unbased)
  const owned = new Set(
    recovery && state.sealed
      ? [state.sealed.local, ...state.pending].flatMap((unit) =>
          unit.members.map(({ itemId }) => itemId),
        )
      : [],
  )
  function differentRemote(item: PintaCloudSnapshot['entries'][number]): boolean {
    if (owned.has(item.itemId)) return true
    const previous = state.confirmed.get(item.itemId)
    return (
      !previous ||
      previous.deleted ||
      previous.revision !== item.revision ||
      previous.sha256 !== item.sha256 ||
      previous.layoutRevision !== item.layoutRevision
    )
  }
  const removed = [...state.confirmed]
    .filter(([id, mark]) => !mark.deleted && !visible.has(id))
    .map(([id]) => id)
  const captureIds = [
    ...snapshot.entries
      .filter((entry) => recoverDiverged || differentRemote(entry))
      .map(({ itemId }) => itemId),
    ...removed,
    ...owned,
    ...(state.unbased?.members.map(({ itemId }) => itemId) ?? []),
  ]
  const bases = new Map((await local.capture(captureIds)).map((base) => [base.id, base]))
  const changed = snapshot.entries.filter(
    (entry) =>
      differentRemote(entry) ||
      (recoverDiverged &&
        state.confirmed.get(entry.itemId)?.localRevision !==
          bases.get(entry.itemId)?.beforeRevision),
  )
  const ids = [...changed.map(({ itemId }) => itemId), ...removed]
  if (ids.some(options.isOpen)) return false
  if (
    changed.some((entry) => entry.formatVersion > (options.reader ?? PINTA_MAX_READ_FORMAT_VERSION))
  )
    return false
  const staged = new Map<string, PintaWorkshopAsset>()
  const budget = { remaining: MAX_BACKUP_FILE_BYTES }
  for await (const { entry, bytes } of downloadedEntries(changed, cloud, snapshot.epoch, signal)) {
    const json = await readPintaCausalJson(bytes, signal, budget)
    const asset = decodeCausalEntry(json, entry, local.decodeCandidate)
    if (!asset) return false
    staged.set(entry.itemId, asset)
  }
  const transitions = ids.map((id) => {
    const previous = bases.get(id)
    if (!previous) throw new Error('Não encontrei o desenho guardado para conferir.')
    return {
      ...previous,
      after: staged.get(id) ?? null,
      remote: visible.get(id) ?? null,
    }
  })
  const pull: LocalPull = {
    fromEpoch: state.epoch,
    epoch: snapshot.epoch,
    transitions,
    recoverInitial: true as const,
    ...(recoverDiverged ? { recoverDiverged: true as const } : {}),
    ...(recovery ? { recoverUnit: recovery } : {}),
  }
  let impact = await local.pullImpact(pull)
  if (impact.needsArchive && !impact.ids.some(options.isOpen)) {
    Object.assign(pull, await readRetainedCandidates(local, state, recovery, budget, signal))
    impact = await local.pullImpact(pull)
  }
  if (impact.ids.some(options.isOpen) || (impact.blocked && !impact.needsArchive)) return false
  await cloud.verifyEpoch(snapshot.epoch, signal)
  if (impact.needsArchive) throw new PintaCausalRecoveryNeedsFilesError()
  return options.withClosed(impact.ids, () =>
    local.applyPull(
      { ...pull, coveredIds: impact.ids },
      () => !signal.aborted && !impact.ids.some(options.isOpen),
    ),
  )
}
