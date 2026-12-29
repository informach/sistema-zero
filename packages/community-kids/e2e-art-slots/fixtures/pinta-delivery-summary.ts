import type { PintaWorkshopAsset } from '@sistemazero/pinta/assets'

/** Summarize the delivered native sprite, never a thumbnail or the current draft. */
export function resumoDoDesenho(asset: PintaWorkshopAsset) {
  if (asset.kind !== 'pixel-sprite')
    throw new Error('A entrega desta prova precisa ser uma animação de pixels.')
  return {
    name: asset.name,
    kind: asset.kind,
    frameWidth: asset.frameWidth,
    frameHeight: asset.frameHeight,
    animations: asset.animations.map((animation) => ({
      name: animation.name,
      frames: animation.frames.map((layers) => layers.map((cel) => cel.data.join(',')).join('|')),
    })),
  }
}
