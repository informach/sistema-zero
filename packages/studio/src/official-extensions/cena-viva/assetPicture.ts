import type { ProjectAsset } from '../../core/projectAssets'
import { miniaturasDosModelos } from '../../three/modelThumbnails'
import { CENA_ZAPPY_POSES, cenaReadyArt, isCenaZappyModel, svgDataUrl } from './art'
import { MOLDA_PIECE_ICON } from './icons'
import { CENA_PENSA_DRAWINGS, CENA_STARTER_ACTOR } from './stageGrid'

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
