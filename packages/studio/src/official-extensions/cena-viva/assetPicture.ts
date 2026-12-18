import { characterPlacement } from '@sistemazero/core/cena-art'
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
function singlePose(body: string, pose: 1 | 2, card = false) {
  const turn = pose === 2 ? `rotate(${CENA_POSE_TILT} 24 24) ` : ''
  const transform = card ? 'translate(6 6) scale(.9)' : 'translate(4 4)'
  const back = card ? '<rect width="40" height="40" rx="5" fill="#dae8fd"/>' : ''
  return poseSvg(`<g transform="${turn}${transform}">${back}${body}</g>`)
}

function poseFrame({ width, height, sprite }: ProjectAsset, pose: 1 | 2) {
  if (!width || !height || !sprite?.frameW || !sprite.frameH) return
  const { frameW: w, frameH: h } = sprite
  const cols = Math.floor(width / w)
  if (cols * Math.floor(height / h) < 2) return
  const index = pose - 1
  return { x: (index % cols) * w, y: Math.floor(index / cols) * h, w, h, width, height }
}

/** Uma leitura por imagem. Uma folha com mais poses preserva a posição
 * relativa dos quadros. O desenho do projeto e o palco ficam intactos. */
type PosePair = readonly [string, string]
const previews = new WeakMap<ProjectAsset, Promise<PosePair | undefined>>()

export function posePreviews(asset: ProjectAsset) {
  if (
    asset.kind !== 'image' ||
    poseFrame(asset, 2) ||
    !asset.dataUrl.startsWith('data:image/') ||
    typeof Image === 'undefined'
  )
    return
  let result = previews.get(asset)
  if (!result) {
    result = fitPoses(asset.dataUrl)
    previews.set(asset, result)
  }
  return result
}

async function fitPoses(dataUrl: string): Promise<PosePair | undefined> {
  try {
    const source = new Image()
    source.src = dataUrl
    await source.decode()
    const canvas = document.createElement('canvas')
    const side = 144
    canvas.width = canvas.height = side
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const scale = side / Math.max(source.naturalWidth, source.naturalHeight)
    const w = source.naturalWidth * scale
    const h = source.naturalHeight * scale
    ctx.drawImage(source, (side - w) / 2, (side - h) / 2, w, h)
    const fit = characterPlacement(ctx.getImageData(0, 0, side, side))
    if (!fit) return
    ctx.clearRect(0, 0, side, side)
    const zoom = fit.width / side
    ctx.drawImage(
      source,
      fit.x + ((side - w) * zoom) / 2,
      fit.y + ((side - h) * zoom) / 2,
      w * zoom,
      h * zoom,
    )
    const body = actorPicture(canvas.toDataURL())
    return [singlePose(body, 1, true), singlePose(body, 2, true)]
  } catch {
    // Sem leitura de pixels, o bloco e o menu mantêm as figuras originais.
    return undefined
  }
}

/**
 * A figura do personagem numa pose (1 ou 2), do tamanho da pílula. Arte pronta: o desenho da pose
 * (`svg2` na pose 2). Desenho do projeto com quadros (`sprite.frameW`/`frameH`): o 1º ou o 2º quadro, a
 * mesma conta do palco (`frameRect` de `runtimeStage.ts`). Sem segunda pose, a figura inclinada.
 * Peça do Molda: o ícone da peça. Sem personagem: `null` (fica a figura de antes).
 */
export function cenaActorPoseArt(
  who: string | null,
  pose: 1 | 2,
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
  return singlePose(actorPicture(asset.dataUrl, frame), frame ? 1 : pose, !frame)
}
