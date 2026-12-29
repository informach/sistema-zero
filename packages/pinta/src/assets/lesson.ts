/** Data-only lesson envelope. Native workshop codecs own every drawing and dependency. */
import type { PintaWorkshopAsset } from '../core/assetMemory'
import { utf8ByteLength } from '../core/jsonBytes'
import { collectAssetBundle } from '../export/assetJson'
import { MAX_BACKUP_FILE_BYTES, MAX_PINTA_BACKUP_ENVELOPE_VERSION } from '../export/projectJson'
import { readPintaWorkshopBackup, workshopAssetBundleToJson } from '../export/workshopDocument'

export type { PintaWorkshopAsset } from '../core/assetMemory'

export type LessonDocumentIssue = 'invalid' | 'unsupported' | 'too-large' | 'missing-dependency'
type Refused = { ok: false; reason: LessonDocumentIssue }
export type PintaLessonDocumentRead =
  | Refused
  | {
      ok: true
      root: PintaWorkshopAsset
      assets: PintaWorkshopAsset[]
      nativeVersion: number
    }

/** The native payload keeps its existing ceiling; only the bounded root header is additional. */
export const MAX_PINTA_LESSON_DOCUMENT_BYTES = MAX_BACKUP_FILE_BYTES + 1024
/**
 * O maior envelope `.pinta.json` que a aula lê: o MESMO teto do backup
 * (`MAX_PINTA_BACKUP_ENVELOPE_VERSION`, `export/projectJson.ts`). 10 = camadas com nome e versões
 * (Construtor), 11 = Inventor, 12 = Arquiteto e as telas de faixa no pixel (17/12/2026), 13 =
 * Visionário (18/12/2026). Acima dele
 * o bloco de aula recusa o desenho inteiro com o recado de versão.
 */
export const MAX_LESSON_GALLERY_VERSION = MAX_PINTA_BACKUP_ENVELOPE_VERSION

const record = (raw: unknown): raw is Record<string, unknown> =>
  raw !== null && typeof raw === 'object' && !Array.isArray(raw)
const validRootId = (raw: unknown): raw is string =>
  typeof raw === 'string' && raw.length > 0 && raw.length <= 100
const refuse = (reason: LessonDocumentIssue): Refused => ({ ok: false, reason })

export async function readPintaLessonDocument(json: string): Promise<PintaLessonDocumentRead> {
  if (
    json.length > MAX_PINTA_LESSON_DOCUMENT_BYTES ||
    utf8ByteLength(json) > MAX_PINTA_LESSON_DOCUMENT_BYTES
  )
    return refuse('too-large')
  try {
    const envelope: unknown = JSON.parse(json)
    if (!record(envelope) || envelope.format !== 'pinta-lesson') return refuse('invalid')
    if (envelope.version !== 1)
      return refuse(
        typeof envelope.version === 'number' && envelope.version > 1 ? 'unsupported' : 'invalid',
      )
    if (
      Object.keys(envelope).length !== 4 ||
      !validRootId(envelope.rootId) ||
      !record(envelope.gallery)
    )
      return refuse('invalid')
    const gallery = envelope.gallery
    if (gallery.format !== 'pinta-gallery' || !Array.isArray(gallery.assets))
      return refuse('invalid')
    if (
      typeof gallery.version !== 'number' ||
      !Number.isInteger(gallery.version) ||
      gallery.version < 1
    )
      return refuse('invalid')
    if (gallery.version > MAX_LESSON_GALLERY_VERSION) return refuse('unsupported')
    // Reject duplicate IDs before a compatible importer can rename or coalesce them.
    const ids = new Set<string>()
    for (const item of gallery.assets) {
      if (!record(item) || typeof item.id !== 'string' || ids.has(item.id)) return refuse('invalid')
      ids.add(item.id)
    }
    const native = JSON.stringify(gallery)
    if (native.length > MAX_BACKUP_FILE_BYTES || utf8ByteLength(native) > MAX_BACKUP_FILE_BYTES)
      return refuse('too-large')
    const { assets, warnings } = await readPintaWorkshopBackup(native)
    if (warnings.length || !assets.length || assets.length !== gallery.assets.length)
      return refuse('invalid')
    const byId = new Map(assets.map((asset) => [asset.id, asset]))
    if (byId.size !== assets.length) return refuse('invalid')
    const root = byId.get(envelope.rootId)
    if (!root) return refuse('invalid')
    const closure = collectAssetBundle(root, byId, new Map())
    if (!closure) return refuse('missing-dependency')
    if (closure.length !== assets.length) return refuse('invalid')
    return { ok: true, root, assets, nativeVersion: gallery.version }
  } catch {
    return refuse('invalid')
  }
}

export async function writePintaLessonDocument(
  root: PintaWorkshopAsset,
  catalog: readonly PintaWorkshopAsset[],
): Promise<
  { ok: true; json: string; document: Extract<PintaLessonDocumentRead, { ok: true }> } | Refused
> {
  if (!validRootId(root.id) || new Set(catalog.map((asset) => asset.id)).size !== catalog.length)
    return refuse('invalid')
  const bundle = await workshopAssetBundleToJson(root, catalog)
  if (!bundle.ok)
    return refuse(bundle.reason === 'missing-dependency' ? 'missing-dependency' : 'invalid')
  const json = JSON.stringify({
    format: 'pinta-lesson',
    version: 1,
    rootId: root.id,
    gallery: JSON.parse(bundle.json),
  })
  const admitted = await readPintaLessonDocument(json)
  return admitted.ok ? { ok: true, json, document: admitted } : admitted
}

/** The same portable gallery file that the free workshop already imports. */
export { workshopAssetBundleToJson } from '../export/workshopDocument'
export { pintaLessonDocumentFingerprint } from './lessonFingerprint'
