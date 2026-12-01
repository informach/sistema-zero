/**
 * O PLANO de uma importação de desenhos (puro): nomes únicos contra a galeria, ids novos e
 * mapas religados às peças que vieram junto. Compartilhado pela galeria (`importAssets`, o
 * restauro de backup e o pacote) e pela biblioteca do Estúdio (`importDrawingsForStudio`, os
 * desenhos de um jogo de exemplo), que precisa saber QUAL id novo cada desenho ganhou.
 */

import type { PintaWorkshopAsset } from '../core/assetMemory'
import { COPY } from '../core/copy'
import { newId } from '../core/id'
import { cloneMapIds, mapPropertyRefs, remapMapAssets } from '../core/mapClone'
import { isObjectLayer, isTilesetKind, PINTA_LIMITS, type PintaAsset } from '../core/project'
import { pintaDoorBinding } from '../core/sceneMapClosure'

/** Nome único por sufixo numérico (`heroi` → `heroi-2`), respeitando o teto. */
export function uniqueName(base: string, taken: Set<string>): string | null {
  if (!taken.has(base)) return base
  // Sem teto de desenhos na galeria, o sufixo vai até 999 antes de desistir.
  for (let n = 2; n <= 999; n += 1) {
    const suffix = `-${n}`
    const prefix = base.slice(0, PINTA_LIMITS.maxNameChars - suffix.length).replace(/-+$/, '')
    const candidate = `${prefix}${suffix}`
    if (!taken.has(candidate)) return candidate
  }
  return null
}

export interface ImportCopyIdentity {
  assetId: string
  objectIds?: ReadonlyMap<string, string>
}

/** Clona um asset com ids NOVOS (asset + animações + camadas) p/ o Duplicar e a importação. */
export function cloneWithNewIds<Asset extends PintaWorkshopAsset>(
  asset: Asset,
  name: string,
  identity?: ImportCopyIdentity,
): Asset {
  const now = Date.now()
  const copy = structuredClone(asset)
  copy.id = identity?.assetId ?? newId()
  copy.name = name
  copy.createdAt = now
  copy.updatedAt = now
  // A cópia é um desenho NOVO: a marca "sou a cópia daquele documento" fica com o original.
  delete copy.sourceRef
  if (copy.kind === 'pixel-sprite') {
    copy.animations = copy.animations.map((a) => ({ ...a, id: newId() }))
  } else if (copy.kind === 'vector-sprite') {
    copy.animations = copy.animations.map((a) => ({ ...a, id: newId() }))
  } else if (copy.kind === 'tilemap') {
    return cloneMapIds(copy, copy.id, undefined, identity?.objectIds) as Asset
  } else if (copy.kind === 'map-set') {
    copy.map = cloneMapIds(copy.map, undefined, undefined, identity?.objectIds)
  }
  return copy
}

export interface ImportPlan<Asset extends PintaWorkshopAsset = PintaAsset> {
  /** O desenho como veio e o que vai ao disco (id novo, nome único, peças religadas). */
  pairs: Array<{ source: Asset; restored: Asset }>
  /** id de origem → id novo. */
  idMap: Map<string, string>
  skipped: number
  error: string | null
}

/**
 * Planeja `eligible` (tilesets PRIMEIRO, já filtrado de mapas sem peças) contra os nomes
 * `taken`. Um mapa cujas peças vieram junto mas não entraram no plano é pulado (ficaria órfão).
 * A peça de camada que não veio segue apontando para o id de antes.
 */
export function planImport<Asset extends PintaWorkshopAsset>(
  eligible: readonly Asset[],
  incomingTilesetIds: ReadonlySet<string>,
  taken: Set<string>,
  nameForCopy: (asset: Asset) => string = (asset) => asset.name,
  identities: ReadonlyMap<string, ImportCopyIdentity> = new Map(),
): ImportPlan<Asset> {
  const idMap = new Map<string, string>()
  const names = new Map<string, string>()
  const animations = new Map<string, ReadonlyMap<string, string>>()
  const prepared: Asset[] = []
  const preparedTilesetIds = new Set<string>()
  let skipped = 0
  let error: string | null = null
  for (const asset of eligible) {
    if (
      asset.kind === 'tilemap' &&
      incomingTilesetIds.has(asset.tilesetId) &&
      !preparedTilesetIds.has(asset.tilesetId)
    ) {
      skipped += 1
      error ??= COPY.gallery.restoreMissingTileset
      continue
    }
    const name = uniqueName(nameForCopy(asset), taken)
    if (!name) {
      skipped += 1
      error ??= COPY.newAsset.nameTaken
      continue
    }
    const clone = cloneWithNewIds(asset, name, identities.get(asset.id))
    if (
      (asset.kind === 'pixel-sprite' || asset.kind === 'vector-sprite') &&
      (clone.kind === 'pixel-sprite' || clone.kind === 'vector-sprite')
    )
      animations.set(
        asset.id,
        new Map(
          asset.animations.flatMap((animation, index) => {
            const next = clone.animations[index]
            return next ? [[animation.id, next.id] as const] : []
          }),
        ),
      )
    idMap.set(asset.id, clone.id)
    if (asset.kind === 'tilemap' || asset.kind === 'map-set') names.set(asset.name, clone.name)
    if (isTilesetKind(asset)) preparedTilesetIds.add(asset.id)
    prepared.push(clone)
    taken.add(name)
  }
  const pairs = prepared.map((source) => ({
    source,
    restored:
      source.kind === 'tilemap'
        ? remapMapAssets(source, idMap, names, animations)
        : source.kind === 'map-set'
          ? { ...source, map: remapMapAssets(source.map, idMap, names, animations) }
          : isTilesetKind(source) && source.tileProperties
            ? {
                ...source,
                tileProperties: Object.fromEntries(
                  Object.entries(source.tileProperties).map(([tile, properties]) => [
                    tile,
                    mapPropertyRefs(properties, idMap, 'asset'),
                  ]),
                ),
              }
            : source,
  }))
  // The shared cloner changes references and IDs, never the asset kind or cell representation.
  return { pairs: pairs as ImportPlan<Asset>['pairs'], idMap, skipped, error }
}

/** The same rulebook binding for gallery restoration and copies requested by Studio.
 * Reused sheets keep their original pin: a child's repaint stays visibly out of date. */
export async function rebindImportedWorkshopBooks(
  incoming: readonly PintaWorkshopAsset[],
  restored: readonly PintaWorkshopAsset[],
  idMap: ReadonlyMap<string, string>,
  current: readonly PintaWorkshopAsset[],
  options: {
    reusedSheets?: ReadonlySet<string>
    sourceAssets?: readonly PintaWorkshopAsset[]
  } = {},
): Promise<PintaWorkshopAsset[] | null> {
  const next = [...restored]
  if (!incoming.some((asset) => asset.kind === 'tilemap' && 'automapping' in asset)) return next
  const [
    { isWorkshopNativeMap, isWorkshopProjectedMap, pintaWorkshopBody, attachWorkshopBook },
    { isPintaMemoryAsset },
    { rebindCopiedAutomapBook },
  ] = await Promise.all([
    import('../export/workshopDocument'),
    import('../core/assetMemory'),
    import('../tiles/automapping/native'),
  ])
  const positions = new Map(next.map((asset, index) => [asset.id, index]))
  for (const asset of incoming) {
    if (!isWorkshopNativeMap(asset) || !asset.automapping) continue
    const id = idMap.get(asset.id),
      index = id === undefined ? undefined : positions.get(id)
    const copy = index === undefined ? undefined : next[index]
    const original = isPintaMemoryAsset(asset) ? pintaWorkshopBody(asset) : asset
    if (index === undefined || copy?.kind !== 'tilemap' || original.kind !== 'tilemap') return null
    const book = await rebindCopiedAutomapBook(
      original,
      copy,
      asset.automapping,
      [...current, ...(options.sourceAssets ?? incoming)],
      [...current, ...next],
      options,
    )
    if (!book) return null
    if (isWorkshopProjectedMap(copy)) next[index] = { ...copy, automapping: book }
    else {
      const bound = attachWorkshopBook(copy, book)
      if (!bound) return null
      next[index] = bound
    }
  }
  return next
}

/** An imported object has a stable, copy-specific identity. No sidecar/schema field and
 * no positional matching of edited copies: the exact ID must still exist at reuse. */
export async function importedMapObjectIds(
  source: PintaWorkshopAsset,
  copyId: string,
  signal?: AbortSignal,
): Promise<Map<string, string>> {
  const map = source.kind === 'tilemap' ? source : source.kind === 'map-set' ? source.map : null
  const originalIds =
    map?.layers.flatMap((layer) =>
      isObjectLayer(layer) ? layer.objects.map((object) => object.id) : [],
    ) ?? []
  const ids = new Map<string, string>(),
    encoder = new TextEncoder()
  for (const id of originalIds) {
    signal?.throwIfAborted()
    const digest = new Uint8Array(
      await crypto.subtle.digest(
        'SHA-256',
        encoder.encode(JSON.stringify(['pinta-studio-object-v1', copyId, id])),
      ),
    )
    ids.set(id, Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join(''))
  }
  signal?.throwIfAborted()
  return ids
}

/** Rebind cross-map doors while the new clone still has the original graph order.
 * Existing edited targets are never paired by position: only an exact surviving object ID
 * or copy-derived surviving ID proves an arrival. Failure preserves the gallery instead of writing a broken world. */
export function rebindImportedWorldDoors(
  incoming: readonly PintaWorkshopAsset[],
  restored: readonly PintaWorkshopAsset[],
  idMap: ReadonlyMap<string, string>,
  current: readonly PintaWorkshopAsset[],
  reusedObjectIds: ReadonlyMap<string, ReadonlyMap<string, string>> = new Map(),
): PintaWorkshopAsset[] | null {
  const body = (asset: PintaWorkshopAsset) =>
    asset.kind === 'tilemap' ? asset : asset.kind === 'map-set' ? asset.map : null
  const catalog = new Map([...current, ...incoming].map((asset) => [asset.id, asset]))
  const copies = new Map([...current, ...restored].map((asset) => [asset.id, asset]))
  const fresh = new Set(restored.map((asset) => asset.id))
  const objects = (asset: PintaWorkshopAsset) =>
    body(asset)?.layers.flatMap((layer) => (isObjectLayer(layer) ? layer.objects : [])) ?? []
  const ids = new Map<string, ReadonlyMap<string, string>>(reusedObjectIds)
  for (const source of incoming) {
    const copy = copies.get(idMap.get(source.id) ?? source.id)
    if (!copy || !fresh.has(copy.id)) continue
    const before = objects(source),
      after = objects(copy)
    if (before.length !== after.length) return null
    ids.set(source.id, new Map(before.map((object, index) => [object.id, after[index]!.id])))
  }
  const unwrap = (value: unknown): unknown =>
    value && typeof value === 'object' && 'value' in value ? value.value : value
  const next = [...restored]
  for (const source of incoming) {
    const copyId = idMap.get(source.id),
      index = next.findIndex((asset) => asset.id === copyId)
    if (index < 0) continue
    const copy = next[index]!,
      original = body(source),
      cloned = body(copy)
    if (!original || !cloned) continue
    let invalid = false
    const layers = cloned.layers.map((layer, layerIndex) => {
      const before = original.layers[layerIndex]
      if (!isObjectLayer(layer) || !before || !isObjectLayer(before)) return layer
      return {
        ...layer,
        objects: layer.objects.map((object, objectIndex) => {
          const authored = before.objects[objectIndex]
          if (!authored || authored.role !== 'door') return object
          const selector =
            unwrap(authored.properties.destino) || unwrap(authored.properties.destination)
          if (!selector) return object
          if (typeof selector !== 'string') {
            invalid = true
            return object
          }
          const binding = pintaDoorBinding(selector, catalog)
          if (binding.type !== 'target') {
            invalid = true
            return object
          }
          const target = catalog.get(binding.id)!,
            destination = copies.get(idMap.get(binding.id) ?? binding.id)
          if (!destination) {
            invalid = true
            return object
          }
          const properties = { ...object.properties }
          for (const key of ['destino', 'destination'] as const) {
            const value = authored.properties[key]
            if (!value) continue
            properties[key] =
              typeof value === 'object'
                ? { ...value, value: destination.id }
                : catalog.has(selector)
                  ? destination.id
                  : destination.name
          }
          for (const key of ['chegada', 'arrival'] as const) {
            const value = authored.properties[key],
              arrival = unwrap(value)
            if (!arrival) continue
            if (
              typeof arrival !== 'string' ||
              !objects(target).some((item) => item.id === arrival)
            ) {
              invalid = true
              continue
            }
            const nextId =
              ids.get(binding.id)?.get(arrival) ??
              (objects(destination).some((item) => item.id === arrival) ? arrival : undefined)
            if (!nextId || !objects(destination).some((item) => item.id === nextId)) {
              invalid = true
              continue
            }
            properties[key] = typeof value === 'object' ? { ...value, value: nextId } : nextId
          }
          return { ...object, properties }
        }),
      }
    }) as typeof cloned.layers
    if (invalid) return null
    next[index] = (
      copy.kind === 'map-set' ? { ...copy, map: { ...cloned, layers } } : { ...copy, layers }
    ) as PintaWorkshopAsset
  }
  return next
}
