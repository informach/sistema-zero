import { faiscaPintaSketchId, isFaiscaPintaSketchId } from '@sistemazero/core/pensa/faisca'
import type { PensaPintaSketchOrigin } from '@sistemazero/pensa'
import type { PintaWorkshopAsset } from '@sistemazero/pinta/assets'
import { z } from 'zod'
import { uniqueCreationName } from './creation-names'
import { loadPensaIdeaStory, pensaIdeaBoardPath } from './pensa-idea'
import { createPensaPintaDrawings, PENSA_BOARD_IMAGE_MAX_CHARS } from './pensa-pinta-drawings'
import type { PintaPersistenceLike } from './pinta-cloud-persistence'

/** Só o identificador do quadro viaja no endereço. O Pinta lê o quadro da sessão atual. */
export function pensaPolishPath(boardId: string): string {
  return `/pinta?caprichar=${encodeURIComponent(boardId)}`
}

export function readPensaPolishBoardId(value: string | null): string | null {
  const result = z.uuid().safeParse(value)
  return result.success ? result.data.toLowerCase() : null
}

const returnKey = 'sz:pensa:pinta-polish'
const journeySchema = z.object({
  token: z.uuid(),
  viewerId: z.string(),
  boardId: z.uuid(),
  nodeId: z.uuid(),
  art: z.string(),
  returned: z
    .object({ image: z.string().max(PENSA_BOARD_IMAGE_MAX_CHARS), source: z.string() })
    .optional(),
})

function readJourney(viewerId: string, boardId: string) {
  try {
    const parsed = journeySchema.safeParse(JSON.parse(sessionStorage.getItem(returnKey) ?? 'null'))
    return parsed.success && parsed.data.viewerId === viewerId && parsed.data.boardId === boardId
      ? parsed.data
      : null
  } catch {
    return null
  }
}

export function rememberPensaSketchOrigin(
  viewerId: string,
  boardId: string,
  original: PensaPintaSketchOrigin,
) {
  sessionStorage.setItem(
    returnKey,
    JSON.stringify({ token: crypto.randomUUID(), viewerId, boardId, ...original }),
  )
}

export function takePensaSketchReturn(viewerId: string, boardId: string) {
  const journey = readJourney(viewerId, boardId)
  if (!journey?.returned || !isFaiscaPintaSketchId(boardId, journey.returned.source)) return null
  sessionStorage.removeItem(returnKey)
  return {
    nodeId: journey.nodeId,
    art: journey.art,
    ...journey.returned,
  }
}

export function pintaReturnToPensaPlan(
  viewerId: string,
  boardId: string,
  namespace: string,
  assetId: string,
) {
  const original = readJourney(viewerId, boardId)
  if (!original || original.returned || !isFaiscaPintaSketchId(boardId, assetId)) return undefined
  return {
    assetId,
    async apply(signal: AbortSignal) {
      const image = await createPensaPintaDrawings(namespace).image(assetId, signal, 'character')
      signal.throwIfAborted()
      const current = readJourney(viewerId, boardId)
      if (current?.token !== original.token) throw new Error('A ida do Pensa mudou.')
      sessionStorage.setItem(
        returnKey,
        JSON.stringify({ ...original, returned: { image, source: assetId } }),
      )
      window.location.replace(pensaIdeaBoardPath(boardId))
    },
  }
}

export async function openPensaSketchInPinta(input: {
  boardId: string
  viewerId: string
  persistence: PintaPersistenceLike<PintaWorkshopAsset>
  existsInAccount?: (id: string) => Promise<boolean>
  signal: AbortSignal
}): Promise<string> {
  const { viewerId, boardId, signal } = input
  if (typeof navigator !== 'undefined' && navigator.locks) {
    return navigator.locks.request(`pinta:pensa:${viewerId}:${boardId}`, { signal }, () =>
      loadOrCreatePensaSketch(input),
    )
  }
  return loadOrCreatePensaSketch(input)
}

async function loadOrCreatePensaSketch(input: Parameters<typeof openPensaSketchInPinta>[0]) {
  const { boardId, viewerId, persistence, existsInAccount, signal } = input
  signal.throwIfAborted()
  const story = await loadPensaIdeaStory(boardId, viewerId, signal)
  const strokes = story?.tracosQuem
  const art = strokes?.length ? JSON.stringify(strokes) : story?.imagens?.quem
  const journey = readJourney(viewerId, boardId)
  if (journey && art !== journey.art) throw new Error('Quem? mudou antes de abrir o desenho.')
  let id = story?.personagemPintaId
  if (!id || !isFaiscaPintaSketchId(boardId, id)) {
    if (!strokes?.length) throw new Error('O desenho do Pensa não veio.')
    // Um novo rascunho recebe a sua própria cópia. O mesmo rascunho conserva as edições no Pinta.
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(art))
    const version = Array.from(new Uint8Array(hash, 0, 5), (byte) =>
      byte.toString(16).padStart(2, '0'),
    ).join('')
    id = faiscaPintaSketchId(boardId, version)
  }
  signal.throwIfAborted()
  const local = await persistence.loadAssetById(id)
  signal.throwIfAborted()
  if (local) return id

  // A cópia do Pinta é independente. Reabrir em outro aparelho usa a cópia da conta.
  if (await existsInAccount?.(id)) {
    signal.throwIfAborted()
    return id
  }

  if (!strokes?.length) throw new Error('O desenho do Pensa não está no Pinta.')
  const { createPintaPensaSketch, PINTA_LIMITS } = await import('@sistemazero/pinta/assets')
  const indexed = await persistence.listGalleryIndex?.()
  const assets = indexed ? [...indexed.assets, ...indexed.cards] : await persistence.listAllAssets()
  signal.throwIfAborted()
  if (assets.some((asset) => asset.id === id)) return id

  const taken = new Set(assets.map((asset) => asset.name))
  const name = uniqueCreationName('meu-personagem', taken, PINTA_LIMITS.maxNameChars)
  const drawing = createPintaPensaSketch(id, name, strokes)
  await persistence.persistAsset(drawing)
  return id
}
