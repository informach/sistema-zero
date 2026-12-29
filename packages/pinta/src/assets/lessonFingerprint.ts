/** Content identity for an already admitted complete lesson drawing. */
import { canonicalJson, pintaContentFingerprint, sha256Hex } from '@sistemazero/core/creations'
import type { PintaWorkshopAsset } from '../core/assetMemory'
import { isLegacyWorkshopAsset, pintaWorkshopBackup } from '../export/workshopDocument'
import { pintaAssetToWire } from './wire'

const record = (raw: unknown): raw is Record<string, unknown> =>
  raw !== null && typeof raw === 'object' && !Array.isArray(raw)
const metadata = new Set(['name', 'title', 'createdAt', 'updatedAt'])

/** Only known asset boundaries lose metadata. Object/layer/rule names remain authored data. */
function content(item: Record<string, unknown>): Record<string, unknown> {
  const result = Object.fromEntries(Object.entries(item).filter(([key]) => !metadata.has(key)))
  if ((item.schema === 9 || item.kind === 'map-set') && record(item.map))
    result.map = content(item.map)
  if (Array.isArray(item.resources))
    result.resources = item.resources.map((resource) =>
      record(resource) && record(resource.asset)
        ? { ...resource, asset: content(resource.asset) }
        : resource,
    )
  return result
}

export async function pintaLessonDocumentFingerprint(document: {
  root: PintaWorkshopAsset
  assets: readonly PintaWorkshopAsset[]
}): Promise<string | null> {
  if (document.assets.length === 1 && isLegacyWorkshopAsset(document.root))
    return pintaContentFingerprint(pintaAssetToWire(document.root))
  if (typeof crypto === 'undefined' || typeof crypto.subtle?.digest !== 'function') return null
  const encoded = await pintaWorkshopBackup(document.assets)
  if (!encoded) return null
  const envelope: unknown = JSON.parse(encoded)
  if (!record(envelope) || !Array.isArray(envelope.assets) || !envelope.assets.every(record))
    return null
  const assets = envelope.assets
    .map(content)
    .sort((a, b) => (String(a.id) < String(b.id) ? -1 : String(a.id) > String(b.id) ? 1 : 0))
  return (
    'v2:' +
    (await sha256Hex(canonicalJson({ v: 2, pintaLesson: { rootId: document.root.id, assets } })))
  )
}
