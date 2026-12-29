import { characterPlacement } from '@sistemazero/core/cena-art'
import type { PensaPintaDrawing, PensaPintaDrawings } from '@sistemazero/pensa'

/**
 * "Meus desenhos" do quadro da Faísca (15/12/2026): a criança põe um desenho do Pinta num lugar
 * do quadro. A lista vem da mesma face de dados que o "Trazer do Pinta" do Estúdio usa
 * (`@sistemazero/pinta/studio-library`, por import dinâmico: o app do Pinta nunca vem junto) e só
 * entram os desenhos com miniatura. A imagem que vai ao quadro é a miniatura (PNG ou SVG de
 * 128 px) redesenhada num canvas de até 256 px, em WebP (PNG onde o navegador não faz WebP),
 * dentro do teto do nó `image` do quadro.
 */

/** O teto do nó `image` do quadro (`core/src/pensa/board.ts`). */
export const PENSA_BOARD_IMAGE_MAX_CHARS = 350_000
/** O lado maior da imagem que vai ao quadro. */
export const PENSA_PINTA_IMAGE_MAX_SIDE = 256

const BOARD_IMAGE =
  /^data:image\/(?:png;base64,iVBORw0KGgo|jpeg;base64,\/9j\/|webp;base64,UklGR)[A-Za-z0-9+/=]+$/

interface GallerySummary {
  id: string
  name: string
  thumbDataUrl: string | null
}

type DrawingUse = Parameters<PensaPintaDrawings['image']>[2]

type PintaLibrary = import('@sistemazero/studio').StudioPintaLibraryAdapter

/** Uma etiqueta do quadro não basta para vincular a arte de um perfil. Conferir
 * o personagem na galeria atual, com o mesmo recorte que a criança escolheu. */
export async function importPensaActor(
  library: Pick<PintaLibrary, 'list' | 'import'>,
  id: string,
  snapshot: string,
  rasterize: NonNullable<PensaPintaDrawingsDeps['rasterize']> = rasterizeInCanvas,
) {
  const signal = AbortSignal.timeout(10000)
  const drawing = (await library.list({ signal })).find((d) => d.id === id)
  if (drawing?.role !== 'sprite' || !drawing.thumbDataUrl || drawing.regionalWorld) return null
  const current = await rasterize(
    drawing.thumbDataUrl,
    PENSA_PINTA_IMAGE_MAX_SIDE,
    signal,
    'character',
  )
  if (current !== snapshot) return null
  const result = await library.import(id, { signal })
  return result.ok && result.asset.id === id ? result.asset : null
}

export interface PensaPintaDrawingsDeps {
  /** Lê a galeria do perfil; padrão: o subpath `studio-library` do Pinta. */
  listGallery?: (namespace: string, signal: AbortSignal) => Promise<readonly GallerySummary[]>
  /** Os desenhos que a criança tirou da galeria do Pinta (19/12/2026): o quadro não os mostra. */
  hidden?: () => Promise<ReadonlySet<string>>
  /** Redesenha a miniatura num canvas; padrão: o canvas do navegador. */
  rasterize?: (
    thumb: string,
    maxSide: number,
    signal: AbortSignal,
    use?: DrawingUse,
  ) => Promise<string>
}

async function listFromPinta(namespace: string, signal: AbortSignal) {
  const lib = await import('@sistemazero/pinta/studio-library')
  signal.throwIfAborted()
  return lib.listGalleryForStudio({ namespace, signal })
}

function loadImage(src: string, signal: AbortSignal): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const abort = () => reject(signal.reason)
    signal.addEventListener('abort', abort, { once: true })
    img.onload = () => {
      signal.removeEventListener('abort', abort)
      resolve(img)
    }
    img.onerror = () => {
      signal.removeEventListener('abort', abort)
      reject(new Error('A miniatura do desenho não abriu.'))
    }
    img.src = src
  })
}

/** O lado de destino: o maior lado vai a `maxSide`, sem perder a proporção. */
export function pensaPintaImageSize(width: number, height: number, maxSide: number) {
  const w = Math.max(1, width || maxSide)
  const h = Math.max(1, height || maxSide)
  const scale = maxSide / Math.max(w, h)
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) }
}

export { characterPlacement }

async function rasterizeInCanvas(
  thumb: string,
  maxSide: number,
  signal: AbortSignal,
  use?: DrawingUse,
) {
  const img = await loadImage(thumb, signal)
  signal.throwIfAborted()
  const { width, height } = pensaPintaImageSize(img.naturalWidth, img.naturalHeight, maxSide)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Sem canvas para o desenho.')
  // Pixel art fica nítida ampliada; o SVG já vem redesenhado no tamanho novo.
  ctx.imageSmoothingEnabled = !thumb.startsWith('data:image/png')
  ctx.drawImage(img, 0, 0, width, height)
  if (use === 'character') {
    const fit = characterPlacement(ctx.getImageData(0, 0, width, height))
    if (fit) {
      ctx.clearRect(0, 0, width, height)
      ctx.drawImage(img, fit.x, fit.y, fit.width, fit.height)
    }
  }
  const webp = canvas.toDataURL('image/webp', 0.8)
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/png')
}

export function createPensaPintaDrawings(
  namespace: string,
  deps: PensaPintaDrawingsDeps = {},
): PensaPintaDrawings {
  const listGallery = deps.listGallery ?? listFromPinta
  const rasterize = deps.rasterize ?? rasterizeInCanvas
  const thumbs = new Map<string, string>()

  async function list(signal: AbortSignal): Promise<readonly PensaPintaDrawing[]> {
    const [gallery, hidden] = await Promise.all([
      listGallery(namespace, signal),
      deps.hidden ? deps.hidden() : null,
    ])
    signal.throwIfAborted()
    // Uma atualização também pode retirar desenhos ou miniaturas da galeria.
    thumbs.clear()
    const drawings: PensaPintaDrawing[] = []
    for (const item of gallery) {
      if (!item.thumbDataUrl || hidden?.has(item.id)) continue
      thumbs.set(item.id, item.thumbDataUrl)
      drawings.push({ id: item.id, name: item.name, thumb: item.thumbDataUrl })
    }
    return drawings
  }

  async function image(id: string, signal: AbortSignal, use?: DrawingUse): Promise<string> {
    signal.throwIfAborted()
    if (!thumbs.has(id)) await list(signal)
    const thumb = thumbs.get(id)
    if (!thumb) throw new Error('Este desenho não está mais na galeria.')
    const result = await rasterize(thumb, PENSA_PINTA_IMAGE_MAX_SIDE, signal, use)
    signal.throwIfAborted()
    if (result.length > PENSA_BOARD_IMAGE_MAX_CHARS || !BOARD_IMAGE.test(result)) {
      throw new Error('O desenho não coube no quadro.')
    }
    return result
  }

  return { list, image }
}
