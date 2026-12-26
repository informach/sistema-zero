/** Transforma uma foto num desenho de quadradinhos. Sem React: quem mostra é `trazer-uma-foto.tsx`. */
import { newInventorId } from '@sistemazero/core/creations/inventor-work'
import { COPY } from '../../core/copy'
import {
  createPixelBackgroundAsset,
  createPixelSpriteAsset,
  createTilesetAsset,
  type PintaAsset,
  type PintaBitmap,
} from '../../core/project'
import { quantizeToPhotoPalette } from '../../import/paletteFromImage'
import {
  type RGBAImage,
  resizeContain,
  resizeCover,
  sliceIndexedTiles,
} from '../../import/quantize'
import type { Medida, Papel } from './o-que-desenhar'

export type AlvoDaFoto = Exclude<Papel, 'fase'>

export interface FotoConvertida {
  alvo: AlvoDaFoto
  medida: Medida
  /** O personagem e o cenário são um quadro só; as peças, um por peça diferente. */
  quadros: readonly PintaBitmap[]
  cores: string[]
  /** Quantas cores a foto virou; zero é uma imagem toda transparente. */
  pintadas: number
  /** Peças demais para um conjunto só. */
  demais: boolean
}

export function converterFoto(foto: RGBAImage, alvo: AlvoDaFoto, medida: Medida): FotoConvertida {
  const { largura, altura } = medida
  // O personagem entra inteiro (cortar tiraria um braço); o cenário enche a folha.
  const imagem =
    alvo === 'personagem'
      ? resizeContain(foto, largura, altura)
      : alvo === 'lugar'
        ? resizeCover(foto, largura, altura)
        : foto
  const { bitmap, colors } = quantizeToPhotoPalette(imagem)
  const comum = { alvo, medida, cores: colors, pintadas: colors.filter(Boolean).length }
  if (alvo !== 'pecas') return { ...comum, quadros: [bitmap], demais: false }
  const { tiles, tooMany } = sliceIndexedTiles(bitmap, largura)
  return { ...comum, quadros: tiles, demais: tooMany }
}

export const fotoServe = ({ quadros, demais }: FotoConvertida): boolean =>
  !demais && quadros.length > 0

/** O desenho pronto para a galeria. Só o personagem e o cenário têm onde guardar o crédito. */
export function desenhoDaFoto(
  { alvo, medida, quadros, cores, pintadas }: FotoConvertida,
  name: string,
  credito: string | null,
): PintaAsset {
  // Sem nenhuma cor que se veja, a paleta própria seria recusada: fica a de sempre.
  const paleta = pintadas
    ? {
        paletteId: 'custom' as const,
        customPalette: { name: COPY.importImage.photoPaletteName, colors: cores },
      }
    : {}
  const creditos = credito
    ? { credits: [{ id: newInventorId('c'), kind: 'reuso' as const, text: credito }] }
    : {}
  const { largura, altura } = medida
  if (alvo === 'pecas')
    return {
      ...createTilesetAsset({ name, tileSize: largura }),
      tiles: [...quadros],
      solid: quadros.map(() => false),
      platform: quadros.map(() => false),
      ...paleta,
    }
  if (alvo === 'lugar')
    return {
      ...createPixelBackgroundAsset({ name, width: largura, height: altura }),
      cels: [...quadros],
      ...paleta,
      ...creditos,
    }
  const base = createPixelSpriteAsset({
    name,
    frameSize: largura,
    frameWidth: largura,
    frameHeight: altura,
  })
  return {
    ...base,
    animations: base.animations.map((animacao, i) =>
      i ? animacao : { ...animacao, frames: [[...quadros]] },
    ),
    ...paleta,
    ...creditos,
  }
}
