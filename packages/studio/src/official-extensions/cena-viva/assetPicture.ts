import { characterPlacement } from '@sistemazero/core/cena-art'
import { expressions } from '@sistemazero/core/character-face'
import { drawingPictureReady } from '../../blockly/fields/actorPictures'
import type { ProjectAsset } from '../../core/projectAssets'
import { miniaturasDosModelos } from '../../three/modelThumbnails'
import { CENA_ZAPPY_POSES, cenaReadyArt, isCenaZappyModel, svgDataUrl } from './art'
import { MOLDA_PIECE_ICON } from './icons'
import { CENA_PENSA_DRAWINGS, CENA_STARTER_ACTOR } from './stageGrid'
import { CENA_POSE_TILT } from './stateVocabulary'

/**
 * O nome é da PLATAFORMA (uma arte pronta, o Zappy do começo), não um nome que a criança
 * escreveu. Só fala com nomes assim vai à voz do Zappy (ElevenLabs): o texto sai do aparelho e
 * vira um MP3 público (proteção do menor, `core/deviceSpeech.ts`).
 */
export function isCenaPlatformName(value: string): boolean {
  return Boolean(cenaReadyArt(value)) || value === CENA_STARTER_ACTOR
}

/**
 * Um desenho do projeto que é CENÁRIO, não personagem: o do Pinta Cenários (`scene`) ou um fundo
 * (`background`: o desenho com o papel fundo no Pinta, ou o que veio pelo + dos Cenários).
 */
export function isCenaSceneAsset(asset: ProjectAsset): boolean {
  if (asset.kind !== 'image') return false
  if (asset.scene || asset.background) return true
  // O Onde? dos primeiros projetos da ponte ficou sem background. Só o nome não basta:
  // um personagem importado pode ter o mesmo nome, mas recebe outro id.
  return (
    asset.source === 'upload' && asset.id === CENA_PENSA_DRAWINGS.onde && asset.name === asset.id
  )
}

/**
 * A peça do Molda pela miniatura de verdade (`three/modelThumbnails.ts`, desenhada uma vez e
 * guardada na memória da página): enquanto desenha, ou sem WebGL, o ícone da peça. Pedir aqui já
 * começa o desenho; quem mostra a figura escuta `miniaturasDosModelos.aoFicarPronta` para trocar.
 */
export function cenaModelPicture(asset: ProjectAsset): string {
  const pronta = miniaturasDosModelos.pronta(asset)
  if (pronta) return pronta
  if (pronta === undefined) void miniaturasDosModelos.pedir(asset)
  return MOLDA_PIECE_ICON
}

/**
 * A figura de um material do projeto nas miniaturas e nos menus de quem faz: o Zappy da mesa pelo
 * desenho dele, outra peça do Molda pelo ícone da peça e um desenho com folha de quadros (o Zappy
 * do palco, um sprite do Pinta) pelo 1º quadro, não pela folha inteira.
 */
export function cenaAssetPicture(asset: ProjectAsset): string {
  if (isCenaZappyModel(asset)) return svgDataUrl(CENA_ZAPPY_POSES[0])
  if (asset.kind === 'model3d') return cenaModelPicture(asset)
  if (asset.kind === 'image' && !isCenaSceneAsset(asset)) {
    const picture = pictures.get(asset)
    if (picture) return picture
    void posePreviews(asset)
  }
  const { width, height } = asset
  const frameW = asset.sprite?.frameW
  const frameH = asset.sprite?.frameH
  if (!width || !height || !frameW || !frameH || (frameW >= width && frameH >= height))
    return asset.dataUrl
  return svgDataUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${frameW}" height="${frameH}" viewBox="0 0 ${frameW} ${frameH}"><image href="${asset.dataUrl}" width="${width}" height="${height}"/></svg>`,
  )
}

function poseSvg(body: string): string {
  return svgDataUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">${body}</svg>`,
  )
}

/** A figura de um personagem dentro de um quadrado 40 × 40 (a imagem inteira ou um quadro dela). */
function actorPicture(
  href: string,
  frame?: { x: number; y: number; w: number; h: number; width: number; height: number },
): string {
  const image = frame
    ? `<svg x="0" y="0" width="40" height="40" viewBox="${frame.x} ${frame.y} ${frame.w} ${frame.h}"><image href="${href}" width="${frame.width}" height="${frame.height}"/></svg>`
    : `<image href="${href}" width="40" height="40"/>`
  return image
}

/** A moldura atrás da tinta revela o giro até numa bola ou num desenho branco.
 * O quadrado de 36 px cabe inteiro ao girar 24 graus em 48 px. */
function singlePose(body: string, pose: number, card = false) {
  const turn = pose === 2 ? `rotate(${CENA_POSE_TILT} 24 24) ` : ''
  const transform = card ? 'translate(6 6) scale(.9)' : 'translate(4 4)'
  const back = card ? '<rect width="40" height="40" rx="5" fill="#dae8fd"/>' : ''
  return poseSvg(`<g transform="${turn}${transform}">${back}${body}</g>`)
}

/** Só o primeiro grupo de quadros contém poses. Os outros repetem as poses com outro rosto. */
function poseLayout({ width, height, sprite }: Drawing) {
  if (!width || !height || !sprite?.frameW || !sprite.frameH) return
  const { frameW: w, frameH: h, faceRows } = sprite
  const cols = Math.floor(width / w)
  const rows = Math.floor(height / h)
  const faces = faceRows && faceRows * expressions.length === rows ? faceRows : null
  return { width, height, w, h, cols, cells: cols * (faces ?? rows), faces }
}

export function drawingPoseCount(asset: Drawing) {
  const layout = poseLayout(asset)
  if (!layout || !asset.sprite) return 1
  const used = asset.sprite.animations.reduce(
    (end, animation) => Math.max(end, animation.to + 1),
    0,
  )
  return Math.max(1, Math.min(4, layout.cells, used || layout.cells))
}

function poseFrame(asset: Drawing, pose: number) {
  const layout = poseLayout(asset)
  if (!layout) return
  const { width, height, w, h, cols, cells, faces } = layout
  // Mesmo uma pose única precisa de recorte para não exibir as cinco expressões empilhadas.
  if (cells < Math.max(2, pose) && !(faces && cells === 1)) return
  const index = cells === 1 ? 0 : pose - 1
  return {
    x: (index % cols) * w,
    y: Math.floor(index / cols) * h,
    w,
    h,
    width,
    height,
    single: cells === 1,
  }
}

/** Uma leitura por imagem. Uma folha com mais poses preserva a posição
 * relativa dos quadros. O desenho do projeto e o palco ficam intactos. */
type PoseImages = readonly string[]
const pictures = new WeakMap<ProjectAsset, string>()
const previews = new WeakMap<ProjectAsset, Promise<PoseImages | undefined>>()

export function posePreviews(asset: ProjectAsset) {
  if (
    asset.kind !== 'image' ||
    !asset.dataUrl.startsWith('data:image/') ||
    typeof Image === 'undefined'
  )
    return
  let result = previews.get(asset)
  if (!result) {
    result = fitDrawing(asset).then((frames) => {
      if (!frames?.[0]) return
      pictures.set(asset, frames[0])
      drawingPictureReady()
      const images = frames.map((src) => actorPicture(src))
      if (images.length === 1)
        return [singlePose(images[0]!, 1, true), singlePose(images[0]!, 2, true)]
      return images.map((body) => singlePose(body, 1, true))
    })
    previews.set(asset, result)
  }
  return result
}

type Drawing = Pick<ProjectAsset, 'dataUrl' | 'width' | 'height' | 'sprite'>

export async function fitDrawing(asset: Drawing): Promise<readonly string[] | undefined> {
  try {
    const source = new Image()
    source.src = asset.dataUrl
    await source.decode()
    const canvas = document.createElement('canvas')
    const side = 144
    canvas.width = canvas.height = side
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const total = drawingPoseCount(asset)
    const positions = Array.from(
      { length: total },
      (_, i) =>
        poseFrame(asset, i + 1) ?? { x: 0, y: 0, w: source.naturalWidth, h: source.naturalHeight },
    )
    const { w: width, h: height } = positions[0]!
    const scale = side / Math.max(width, height)
    const w = width * scale
    const h = height * scale
    function draw(context: CanvasRenderingContext2D, i: number, zoom = 1, x = 0, y = 0) {
      const rect = positions[i]!
      context.drawImage(
        source,
        rect.x,
        rect.y,
        width,
        height,
        x + ((side - w) * zoom) / 2,
        y + ((side - h) * zoom) / 2,
        w * zoom,
        h * zoom,
      )
    }
    // A mesma janela em todas as poses preserva o movimento e amplia desenhos pequenos.
    for (let i = 0; i < positions.length; i++) draw(ctx, i)
    const fit = characterPlacement(ctx.getImageData(0, 0, side, side))
    if (!fit) return
    return positions.map((_, i) => {
      ctx.clearRect(0, 0, side, side)
      draw(ctx, i, fit.width / side, fit.x, fit.y)
      return canvas.toDataURL()
    })
  } catch {
    // Sem leitura de pixels, o bloco e o menu mantêm as figuras originais.
    return undefined
  }
}

/**
 * A figura do personagem numa pose, do tamanho da pílula. Arte pronta: o desenho da pose
 * (`svg2` na pose 2). Desenho do projeto com quadros (`sprite.frameW`/`frameH`): até quatro quadros, a
 * mesma conta do palco (`frameRect` de `runtimeStage.ts`). Sem segunda pose, a figura inclinada.
 * Peça do Molda: o ícone da peça. Sem personagem: `null` (fica a figura de antes).
 */
export function cenaActorPoseArt(
  who: string | null,
  pose: number,
  assets: readonly ProjectAsset[],
): string | null {
  if (!who) return null
  const ready = cenaReadyArt(who)
  if (ready) {
    if (ready.kind !== 'character') return null
    const second = pose === 2 ? ready.svg2 : undefined
    const body = actorPicture(svgDataUrl(pose === 2 ? (second ?? ready.svg) : ready.svg))
    return singlePose(body, second ? 1 : pose, !ready.svg2)
  }
  const asset = assets.find((item) => item.name === who)
  if (!asset) return null
  // O Zappy da mesa 3D: as duas poses do desenho dele, como uma arte pronta.
  if (isCenaZappyModel(asset))
    return poseSvg(
      `<g transform="translate(4 4)">${actorPicture(svgDataUrl(CENA_ZAPPY_POSES[pose === 2 ? 1 : 0]))}</g>`,
    )
  if (asset.kind === 'model3d') {
    const picture = cenaModelPicture(asset)
    if (picture === MOLDA_PIECE_ICON && pose === 1) return picture
    return singlePose(actorPicture(picture), pose, true)
  }
  if (asset.kind !== 'image' || !asset.dataUrl) return null
  const frame = poseFrame(asset, pose)
  const single = !frame || frame.single
  return singlePose(actorPicture(asset.dataUrl, frame), single ? pose : 1, single)
}
