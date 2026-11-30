import { pintaValuesEqual } from '../core/assetEquality'
import type { PintaWorkshopAsset } from '../core/assetMemory'
import { PintaLocalStorageError } from '../core/localStorageErrors'
import { collectAssetBundle } from '../export/assetJson'
import type { LocalAssetTransition, LocalSnapshot } from './localAssetAuthority'

export const PINTA_LESSON_ROOT_KEY = 'pinta:local:lesson-root'
interface RootMark {
  version: 1
  rootId: string
  revision: string
}
export interface PintaLessonLocalBasis {
  readonly token: string
}
export interface PintaLessonLocalDocument<Asset extends PintaWorkshopAsset> {
  rootId: string
  assets: readonly Asset[]
}
export interface PintaLessonLocalSnapshot<Asset extends PintaWorkshopAsset>
  extends PintaLessonLocalDocument<Asset> {
  root: Asset
  basis: PintaLessonLocalBasis
}
export interface PintaLessonLocalPort<Asset extends PintaWorkshopAsset> {
  capture(): Promise<PintaLessonLocalSnapshot<Asset> | null>
  seed(document: PintaLessonLocalDocument<Asset>): Promise<PintaLessonLocalSnapshot<Asset>>
  adopt(rootId: string): Promise<PintaLessonLocalSnapshot<Asset>>
  replace(
    document: PintaLessonLocalDocument<Asset>,
    basis: PintaLessonLocalBasis,
  ): Promise<PintaLessonLocalSnapshot<Asset>>
}
interface Commit<Asset extends PintaWorkshopAsset, Value> {
  value: Value
  snapshot: LocalSnapshot<Asset>
  changedIds: readonly string[]
}
export interface PintaLessonLocalIO<Asset extends PintaWorkshopAsset> {
  transact<Value>(
    plan: (records: Map<string, unknown>, snapshot: LocalSnapshot<Asset>) => Commit<Asset, Value>,
  ): Promise<Value>
  apply(
    records: Map<string, unknown>,
    transitions: readonly LocalAssetTransition<Asset>[],
  ): LocalSnapshot<Asset>
}

const validId = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= 100
function mark(records: ReadonlyMap<string, unknown>): RootMark | null {
  const raw = records.get(PINTA_LESSON_ROOT_KEY)
  if (raw === undefined) return null
  if (
    !raw ||
    typeof raw !== 'object' ||
    Array.isArray(raw) ||
    Object.keys(raw).length !== 3 ||
    !('version' in raw) ||
    raw.version !== 1 ||
    !('rootId' in raw) ||
    !validId(raw.rootId) ||
    !('revision' in raw) ||
    typeof raw.revision !== 'string' ||
    !raw.revision
  )
    throw new PintaLocalStorageError('Atualize a página para abrir o desenho guardado nesta aula.')
  return { version: 1, rootId: raw.rootId, revision: raw.revision }
}
function closure<Asset extends PintaWorkshopAsset>(
  rootId: string,
  assets: ReadonlyMap<string, Asset>,
) {
  const root = assets.get(rootId)
  const members = root && collectAssetBundle(root, assets, new Map())
  if (!root || !members)
    throw new PintaLocalStorageError(
      'Não consegui conferir o desenho e todas as suas peças. Seus dados foram mantidos.',
    )
  return { root, assets: members }
}
function detach<Asset extends PintaWorkshopAsset>(document: PintaLessonLocalDocument<Asset>) {
  const assets = structuredClone(document.assets)
  const byId = new Map(assets.map((asset) => [asset.id, asset]))
  if (!validId(document.rootId) || byId.size !== assets.length)
    throw new PintaLocalStorageError('O documento da aula é inválido. Seus dados foram mantidos.')
  const complete = closure(document.rootId, byId)
  if (complete.assets.length !== assets.length)
    throw new PintaLocalStorageError('O documento inclui desenhos fora desta atividade.')
  return { rootId: document.rootId, assets }
}
export class PintaLessonDocumentConflictError extends PintaLocalStorageError {
  constructor() {
    super('O desenho desta aula mudou em outra janela. Abra de novo antes de substituir.')
    this.name = 'PintaLessonDocumentConflictError'
  }
}

/** Plans against the existing decoded authority; the caller owns its one storage transaction. */
export function createPintaLessonLocalPort<Asset extends PintaWorkshopAsset>(
  io: PintaLessonLocalIO<Asset>,
): PintaLessonLocalPort<Asset> {
  interface Observation {
    root: RootMark
    members: { id: string; revision: string | null; legacy?: Asset }[]
  }
  const observed = new WeakMap<PintaLessonLocalBasis, Observation>()
  const capture = (records: ReadonlyMap<string, unknown>, snapshot: LocalSnapshot<Asset>) => {
    const root = mark(records)
    if (!root) return null
    if (snapshot.issues.length)
      throw new PintaLocalStorageError(
        'Atualize a página antes de guardar o desenho completo desta aula.',
      )
    const document = closure(root.rootId, snapshot.assets)
    const basis: PintaLessonLocalBasis = { token: crypto.randomUUID() }
    observed.set(basis, {
      root,
      members: document.assets.map((asset) => {
        const revision = snapshot.documents.get(asset.id)?.revision ?? null
        return {
          id: asset.id,
          revision,
          ...(revision === null ? { legacy: structuredClone(asset) } : {}),
        }
      }),
    })
    return { rootId: root.rootId, ...document, basis }
  }
  const write = (
    records: Map<string, unknown>,
    snapshot: LocalSnapshot<Asset>,
    document: PintaLessonLocalDocument<Asset>,
  ) => {
    if (snapshot.issues.length)
      throw new PintaLocalStorageError(
        'Atualize a página antes de substituir o desenho completo desta aula.',
      )
    const targets = new Set(document.assets.map((asset) => asset.id))
    const previous = mark(records)
    const owned = new Set(
      previous ? closure(previous.rootId, snapshot.assets).assets.map((asset) => asset.id) : [],
    )
    const removed = [...owned].filter((id) => !targets.has(id))
    // Recovery copies outside this document retain their references. Refuse a destructive swap
    // if their complete closure cannot be proven or still consumes a departing member.
    if (removed.length)
      for (const asset of snapshot.assets.values()) {
        if (owned.has(asset.id) || targets.has(asset.id)) continue
        const retained = collectAssetBundle(asset, snapshot.assets, new Map())
        if (!retained || retained.some((member) => removed.includes(member.id)))
          throw new PintaLocalStorageError(
            'Uma cópia guardada ainda usa peças deste desenho. Confira a recuperação antes de substituir.',
          )
      }
    const writes: LocalAssetTransition<Asset>[] = document.assets
      .filter(
        (asset) =>
          !snapshot.documents.has(asset.id) ||
          !pintaValuesEqual(snapshot.assets.get(asset.id), asset),
      )
      .map((asset) => ({
        id: asset.id,
        before: snapshot.assets.get(asset.id) ?? null,
        beforeRevision: snapshot.documents.get(asset.id)?.revision ?? null,
        after: asset,
      }))
    writes.push(
      ...removed.map((id) => ({
        id,
        before: snapshot.assets.get(id) ?? null,
        beforeRevision: snapshot.documents.get(id)?.revision ?? null,
        after: null,
      })),
    )
    const next = io.apply(records, writes)
    records.set(PINTA_LESSON_ROOT_KEY, {
      version: 1,
      rootId: document.rootId,
      revision: crypto.randomUUID(),
    })
    const value = capture(records, next)
    if (!value) throw new PintaLocalStorageError('Não consegui confirmar o desenho desta aula.')
    if (
      value.assets.length !== targets.size ||
      value.assets.some((asset) => !targets.has(asset.id))
    )
      throw new PintaLocalStorageError('Não consegui isolar todas as peças desta atividade.')
    return {
      value,
      snapshot: next,
      changedIds: [...new Set([document.rootId, ...writes.map((change) => change.id)])],
    }
  }
  return {
    capture: () =>
      io.transact((records, snapshot) => ({
        value: capture(records, snapshot),
        snapshot,
        changedIds: [],
      })),
    async seed(input) {
      const document = detach(input)
      return io.transact((records, snapshot) => {
        const current = capture(records, snapshot)
        if (current) return { value: current, snapshot, changedIds: [] }
        if (snapshot.assets.size)
          throw new PintaLocalStorageError(
            'Escolha o desenho já guardado nesta aula antes de abrir outro modelo.',
          )
        return write(records, snapshot, document)
      })
    },
    adopt(rootId) {
      return io.transact((records, snapshot) => {
        const current = capture(records, snapshot)
        if (current) return { value: current, snapshot, changedIds: [] }
        const document = closure(rootId, snapshot.assets)
        return write(records, snapshot, { rootId, assets: document.assets })
      })
    },
    async replace(input, basis) {
      const document = detach(input)
      const base = observed.get(basis)
      if (!base) throw new PintaLessonDocumentConflictError()
      return io.transact((records, snapshot) => {
        const current = mark(records)
        if (
          !current ||
          current.revision !== base.root.revision ||
          current.rootId !== base.root.rootId
        )
          throw new PintaLessonDocumentConflictError()
        const members = closure(current.rootId, snapshot.assets).assets
        const memberIds = new Set(members.map((asset) => asset.id))
        if (
          members.length !== base.members.length ||
          base.members.some(
            ({ id, revision, legacy }) =>
              !memberIds.has(id) ||
              (snapshot.documents.get(id)?.revision ?? null) !== revision ||
              (legacy !== undefined && !pintaValuesEqual(snapshot.assets.get(id), legacy)),
          )
        )
          throw new PintaLessonDocumentConflictError()
        return write(records, snapshot, document)
      })
    },
  }
}
