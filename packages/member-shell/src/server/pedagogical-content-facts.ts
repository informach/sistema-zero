import 'server-only'
import { createHash } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations'
import {
  type PedagogicalVerifiedContent,
  PedagogicalVerifiedContentSchema,
} from '@sistemazero/core/pedagogical-events'
import { createBlankProjectSnapshot } from '@sistemazero/studio/blank-project'

const record = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])
const hash = (text: string) => createHash('sha256').update(text).digest('hex')
/** Native admission runs first. These criteria describe content, never educational quality. */
function raster(value: unknown): boolean {
  if (value instanceof Uint8Array) return value.some((pixel) => pixel !== 0)
  if (Array.isArray(value)) return value.some(raster)
  const row = record(value)
  return row
    ? Object.entries(row).some(([key, value]) =>
        key === 'data'
          ? value instanceof Uint8Array
            ? value.some((pixel) => pixel !== 0)
            : Array.isArray(value) &&
              value.some((pixel) => typeof pixel === 'number' && pixel !== 0)
          : typeof value === 'object' && raster(value),
      )
    : false
}
function vectors(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(vectors)
  const row = record(value)
  if (!row) return false
  if (typeof row.type === 'string' && row.type !== 'group')
    return row.type === 'text' ? typeof row.text === 'string' && row.text.trim().length > 0 : true
  return Object.values(row).some((value) => typeof value === 'object' && vectors(value))
}
function cells(value: unknown): boolean | null {
  if (value instanceof Int16Array) return value.some((tile) => tile >= 0)
  const row = record(value)
  if (row?.kind === 'regions' && Array.isArray(row.chunks))
    return row.chunks.length === 0 ? false : null
  return null
}
function pintaContent(row: Record<string, unknown>): boolean | null {
  switch (row.kind) {
    case 'pixel-sprite':
      return raster(row.animations)
    case 'pixel-background':
      return raster(row.cels)
    case 'tileset':
      return raster(row.tiles)
    case 'vector-sprite':
      return vectors(row.animations)
    case 'vector-background':
      return vectors(row.shapes)
    case 'vector-tileset':
      return vectors(row.tiles)
    case 'map-set':
    case 'workshop-map':
      return record(row.map) ? pintaContent(record(row.map)!) : null
    case 'tilemap': {
      const states = list(row.layers).map((layer) => {
        const l = record(layer)
        return l?.kind === 'objects'
          ? list(l.objects).length > 0
          : l?.kind === 'group'
            ? false
            : cells(l?.cells)
      })
      return states.some((value) => value === true)
        ? true
        : states.some((value) => value === null)
          ? null
          : false
    }
    default:
      return null
  }
}
export function verifiedPedagogicalContent(
  tool: 'pinta' | 'molda' | 'studio',
  document: unknown,
  jsonText: string,
  authorial?: unknown,
): PedagogicalVerifiedContent {
  const row = record(document)
  let hasContent: boolean | null = null,
    semantic = authorial ?? document
  if (row) {
    const {
      id: _id,
      name: _name,
      createdAt: _createdAt,
      updatedAt: _updatedAt,
      ...content
    } = record(semantic) ?? {}
    semantic = content
    if (tool === 'pinta') hasContent = pintaContent(row)
    else if (tool === 'molda')
      hasContent = Array.isArray(row.nodes)
        ? row.nodes.some((node) => record(node)?.kind === 'mesh')
        : row.kind === 'model'
          ? list(row.parts).length > 0
          : row.kind === 'texture'
            ? raster(row.bitmap)
            : null
    else {
      const blocks = record(record(row.blocksState)?.blocks)?.blocks
      const hasBlocks = Array.isArray(blocks) && blocks.length > 0
      if (hasBlocks) hasContent = true
      else if (
        row.kind !== 'pro' &&
        row.programmingLanguage !== 'python' &&
        record(row.files) &&
        typeof row.id === 'string' &&
        typeof row.name === 'string'
      )
        hasContent =
          canonicalJson(row.files) !==
            canonicalJson(createBlankProjectSnapshot(row.id, row.name).files) ||
          list(row.extraFiles).some((file) => Boolean(record(file)?.content))
      // Professional/Python documents without a block signal remain unknown; no guessed empty score.
    }
  }
  return PedagogicalVerifiedContentSchema.parse({
    version: 1,
    jsonSha256: hash(jsonText),
    semanticSha256: hash(canonicalJson(semantic)),
    hasContent,
    ...(tool === 'studio' && Array.isArray(row?.installedExtensions)
      ? {
          extensionVersions: row.installedExtensions.map((value) => {
            const item = record(value)
            return { id: item?.id, version: item?.version }
          }),
        }
      : {}),
  })
}
