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

export interface PensaPintaDrawingsDeps {
  /** Lê a galeria do perfil; padrão: o subpath `studio-library` do Pinta. */
  listGallery?: (namespace: string, signal: AbortSignal) => Promise<readonly GallerySummary[]>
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

/** A tela do Pinta pode ter muita margem vazia. Centraliza a figura inteira
 * no cartão e reserva 5% de cada lado. Não reduz uma figura que já preenche a tela. */
export function characterPlacement({
  width,
  height,
  data,
}: Pick<ImageData, 'width' | 'height' | 'data'>) {
  let left = width
  let top = height
  let right = -1
  let bottom = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!data[(y * width + x) * 4 + 3]) continue
      left = Math.min(left, x)
      top = Math.min(top, y)
      right = Math.max(right, x)
      bottom = Math.max(bottom, y)
    }
  }
  if (right < 0) return null
  const scale = 0.9 * Math.min(width / (right - left + 1), height / (bottom - top + 1))
  if (scale <= 1) return null
  return {
    x: (width - (left + right + 1) * scale) / 2,
    y: (height - (top + bottom + 1) * scale) / 2,
    width: width * scale,
    height: height * scale,
  }
}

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
    const gallery = await listGallery(namespace, signal)
    signal.throwIfAborted()
    // Uma atualização também pode retirar desenhos ou miniaturas da galeria.
    thumbs.clear()
    const drawings: PensaPintaDrawing[] = []
    for (const item of gallery) {
      if (!item.thumbDataUrl) continue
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
