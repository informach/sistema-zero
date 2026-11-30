/** The lesson's complete document, using its existing root/CAS/recovery authority. */
import { pintaCanReadFormatVersion } from '@sistemazero/core/creations'
import { PINTA_LESSON_STORAGE_PROTOCOL } from '@sistemazero/core/creations/pinta-lesson-storage'
import {
  type PintaWorkshopAsset,
  pintaLessonDocumentFingerprint,
  writePintaLessonDocument,
} from '@sistemazero/pinta/assets/lesson'
import type { PintaPersistence } from '@sistemazero/pinta/lesson'
import {
  type LessonDraftChannel,
  LessonDraftOutdatedError,
  type LessonDraftRemote,
} from '../../lib/lesson-draft-cloud'
import { decideLessonDraftSeed } from '../../lib/lesson-draft-seed'
import { decodePintaLessonSeed } from '../../lib/pinta-lesson-document'

export interface PintaDocumentDraftDeps {
  channel?: LessonDraftChannel
  blockId: string
  store: PintaPersistence<PintaWorkshopAsset>
  /** Identifies an old single-drawing database; never a timestamp-based choice. */
  historicalRootId?: string
}
function authority(store: PintaDocumentDraftDeps['store']) {
  if (!store.lessonDocument) throw Error('O armazenamento da aula precisa ser atualizado.')
  return store.lessonDocument
}
async function encoded(root: PintaWorkshopAsset, assets: readonly PintaWorkshopAsset[]) {
  const file = await writePintaLessonDocument(root, assets)
  if (!file.ok) throw Error('Não consegui conferir o desenho e todas as suas peças.')
  const fingerprint = await pintaLessonDocumentFingerprint(file.document)
  if (!fingerprint) throw Error('Não consegui confirmar o conteúdo do desenho.')
  return {
    ...file,
    fingerprint,
    updatedAt: Math.max(...assets.map((asset) => asset.updatedAt)),
  }
}
function canReadRemote(remote: LessonDraftRemote) {
  if (
    remote.pintaLessonStorage !== undefined &&
    remote.pintaLessonStorage !== PINTA_LESSON_STORAGE_PROTOCOL
  )
    return false
  return remote.formatVersion === 8 || pintaCanReadFormatVersion(remote.formatVersion)
}
async function download(remote: LessonDraftRemote) {
  if (!canReadRemote(remote)) throw new LessonDraftOutdatedError()
  return decodePintaLessonSeed(await remote.load())
}
async function localDocument(deps: Pick<PintaDocumentDraftDeps, 'store' | 'historicalRootId'>) {
  const port = authority(deps.store)
  const current = await port.capture()
  if (current) return current
  const assets = await deps.store.listAllAssets()
  if (!assets.length) return null
  const root = deps.historicalRootId
    ? assets.find((asset) => asset.id === deps.historicalRootId)
    : null
  const only = assets.length === 1 ? assets[0] : null
  const id = root?.id ?? only?.id
  if (!id) throw Error('Há mais de um desenho guardado nesta aula. Seus dados foram mantidos.')
  return port.adopt(id)
}
/** No local copy is replaced until its observed full document can be preserved atomically. */
export async function preparePintaDocumentDraft(
  deps: PintaDocumentDraftDeps & {
    submission: { at: number; fingerprint: string | null } | null
    readSubmission(): Promise<unknown | null>
    signal?: AbortSignal
  },
) {
  const port = authority(deps.store)
  deps.signal?.throwIfAborted()
  const local = await localDocument(deps)
  const recovery = await port.captureRecovery()
  const localFile = local ? await encoded(local.root, local.assets) : null
  let remote: LessonDraftRemote | null = null
  let reachable = !!deps.channel
  try {
    remote = deps.channel ? await deps.channel.peek(deps.blockId, { signal: deps.signal }) : null
  } catch (error) {
    deps.signal?.throwIfAborted()
    if (error instanceof LessonDraftOutdatedError) throw error
    reachable = false
  }
  deps.signal?.throwIfAborted()
  if (!reachable && localFile)
    return { document: localFile.json, rootId: local?.rootId, upload: false, other: !!recovery }
  if (remote && !canReadRemote(remote))
    return {
      document: localFile?.json ?? null,
      rootId: local?.rootId,
      upload: false,
      other: !!(await port.captureRecovery()),
      outdated: true,
    }
  const decision = decideLessonDraftSeed({
    local: localFile ? { at: localFile.updatedAt, fingerprint: localFile.fingerprint } : null,
    mark: deps.channel?.mark(deps.blockId) ?? null,
    cloud: remote
      ? {
          at: remote.syncedAt,
          fingerprint: remote.fingerprint,
          revision: remote.revision,
        }
      : null,
    submission: deps.submission,
    skewMs: remote ? remote.serverNow - Date.now() : 0,
  })
  let opened = local
  let document = localFile?.json ?? null
  let upload = false
  let fromCloud = false
  if (decision.open === 'local') {
    if (local && remote && decision.backupCloud) {
      const incoming = await download(remote)
      deps.signal?.throwIfAborted()
      const file = await encoded(incoming.root, incoming.assets)
      deps.signal?.throwIfAborted()
      await port.rememberRecovery(
        file.json,
        local.basis,
        recovery?.basis ?? null,
      )
    }
    if (remote && decision.adoptRevision !== null && localFile && deps.channel)
      deps.channel.setMark(deps.blockId, {
        revision: decision.adoptRevision,
        updatedAt: decision.upload
          ? (deps.channel.mark(deps.blockId)?.updatedAt ?? 0)
          : localFile.updatedAt,
      })
    upload = decision.upload && reachable
  } else if (decision.open === 'cloud' || decision.open === 'submission') {
    const incoming =
      decision.open === 'cloud' && remote
        ? await download(remote)
        : await deps
            .readSubmission()
            .then((raw) => (raw === null ? null : decodePintaLessonSeed(raw)))
    if (incoming) {
      const file = await encoded(incoming.root, incoming.assets)
      deps.signal?.throwIfAborted()
      opened = local
        ? await port.replaceRemembering(file.json, local.basis, recovery?.basis ?? null)
        : await port.seed({ rootId: incoming.root.id, assets: incoming.assets })
      const accepted = await encoded(opened.root, opened.assets)
      // seed can discover a root installed by another tab while the remote read was in flight.
      if (accepted.fingerprint !== file.fingerprint || opened.rootId !== incoming.root.id)
        throw Error('O desenho mudou em outra janela. Abra a aula de novo.')
      document = accepted.json
      fromCloud = decision.open === 'cloud'
      if (fromCloud && remote && deps.channel)
        deps.channel.setMark(deps.blockId, {
          revision: remote.revision,
          updatedAt: accepted.updatedAt,
        })
      upload = !fromCloud && reachable
    }
  }
  return {
    document,
    rootId: opened?.rootId,
    upload,
    other: !!(await port.captureRecovery()),
    fromCloud,
  }
}
/** The mounted editor must confirm first; false never allows a remount or cloud adoption. */
export async function resolvePintaDocumentConflict(
  deps: PintaDocumentDraftDeps & { rootId: string; save(): Promise<boolean> },
  remote: LessonDraftRemote,
  firstContact: boolean,
) {
  if (!(await deps.save()))
    throw Error('Não consegui guardar a edição aberta. Ela continua na tela.')
  const port = authority(deps.store)
  const current = await port.capture()
  if (!current || current.rootId !== deps.rootId)
    throw Error('O desenho mudou em outra janela. A edição aberta foi mantida.')
  const file = await encoded(current.root, current.assets)
  const recovery = await port.captureRecovery()
  if (!canReadRemote(remote)) throw new LessonDraftOutdatedError()
  if (remote.fingerprint && remote.fingerprint === file.fingerprint)
    return { kept: false, document: null, rootId: current.rootId, adoptedAt: file.updatedAt }
  const incoming = await download(remote)
  const incomingFile = await encoded(incoming.root, incoming.assets)
  if (!firstContact) {
    await port.rememberRecovery(incomingFile.json, current.basis, recovery?.basis ?? null)
    return { kept: true, document: null, rootId: current.rootId, adoptedAt: null }
  }
  const opened = await port.replaceRemembering(
    incomingFile.json,
    current.basis,
    recovery?.basis ?? null,
  )
  const accepted = await encoded(opened.root, opened.assets)
  return {
    kept: true,
    document: accepted.json,
    rootId: opened.rootId,
    adoptedAt: accepted.updatedAt,
  }
}
export async function swapPintaDocumentRecovery(
  deps: Pick<PintaDocumentDraftDeps, 'store'> & { rootId: string; save(): Promise<boolean> },
) {
  if (!(await deps.save()))
    throw Error('Não consegui guardar a edição aberta. Ela continua na tela.')
  const port = authority(deps.store)
  const current = await port.capture()
  if (!current || current.rootId !== deps.rootId) throw Error('O desenho mudou em outra janela.')
  const other = await port.captureRecovery()
  if (!other) return null
  const opened = await port.swapRecovery(current.basis, other.basis)
  return { ...(await encoded(opened.root, opened.assets)), rootId: opened.rootId }
}

/** A historical backup is read once; all subsequent writes use the atomic recovery position. */
export async function migrateHistoricalPintaRecovery(
  deps: Pick<PintaDocumentDraftDeps, 'store' | 'historicalRootId'>,
  source: Pick<PintaPersistence<PintaWorkshopAsset>, 'listAllAssets' | 'getReadIssues'>,
) {
  const port = authority(deps.store)
  if (await port.captureRecovery()) return false
  const current = await port.capture()
  if (!current) throw Error('Abra o desenho desta aula antes de recuperar a outra versão.')
  const assets = await source.listAllAssets()
  if (source.getReadIssues?.().length) throw new LessonDraftOutdatedError()
  if (!assets.length) return false
  const known = deps.historicalRootId
    ? assets.find((asset) => asset.id === deps.historicalRootId)
    : null
  const root = known ?? (assets.length === 1 ? assets[0] : null)
  if (!root) throw Error('Há mais de um desenho na recuperação antiga. Seus dados foram mantidos.')
  const file = await encoded(root, assets)
  await port.rememberRecovery(file.json, current.basis, null)
  return true
}

/** A concurrent seed is reopened as the actual stored root, rather than replaced by the model. */
export async function seedPintaLessonDocument(store: PintaDocumentDraftDeps['store'], raw: unknown) {
  const document = await decodePintaLessonSeed(raw)
  const snapshot = await authority(store).seed({ rootId: document.root.id, assets: document.assets })
  return { ...(await encoded(snapshot.root, snapshot.assets)), rootId: snapshot.rootId }
}
