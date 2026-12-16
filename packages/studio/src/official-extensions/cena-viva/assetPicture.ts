import type { ProjectAsset } from '../../core/projectAssets'
import { CENA_ZAPPY_POSES, isCenaZappyModel, svgDataUrl } from './art'
import { MOLDA_PIECE_ICON } from './icons'

/**
 * Um desenho do projeto que é CENÁRIO, não personagem: o do Pinta Cenários (`scene`) ou um fundo
 * (`background`: o desenho com o papel fundo no Pinta, ou o que veio pelo + dos Cenários).
 */
export function isCenaSceneAsset(asset: ProjectAsset): boolean {
  return asset.kind === 'image' && (!!asset.scene || asset.background === true)
}

/**
 * A figura de um material do projeto nas miniaturas e nos menus de quem faz: o Zappy da mesa pelo
 * desenho dele, outra peça do Molda pelo ícone da peça e um desenho com folha de quadros (o Zappy
 * do palco, um sprite do Pinta) pelo 1º quadro, não pela folha inteira.
 */
export function cenaAssetPicture(asset: ProjectAsset): string {
  if (isCenaZappyModel(asset)) return svgDataUrl(CENA_ZAPPY_POSES[0])
  if (asset.kind === 'model3d') return MOLDA_PIECE_ICON
  const { width, height } = asset
  const frameW = asset.sprite?.frameW
  const frameH = asset.sprite?.frameH
  if (!width || !height || !frameW || !frameH || (frameW >= width && frameH >= height))
    return asset.dataUrl
  return svgDataUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${frameW}" height="${frameH}" viewBox="0 0 ${frameW} ${frameH}"><image href="${asset.dataUrl}" width="${width}" height="${height}"/></svg>`,
  )
}
