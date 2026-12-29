import { miniaturasDosModelos } from '../../three/modelThumbnails'

const drawingListeners = new Set<() => void>()

/** O Blockly e a bandeja mostram o mesmo personagem quando a miniatura fica pronta. */
export function onActorPictureReady(refresh: () => void) {
  const stop = miniaturasDosModelos.aoFicarPronta(refresh)
  drawingListeners.add(refresh)
  return () => {
    drawingListeners.delete(refresh)
    stop()
  }
}

export function drawingPictureReady() {
  for (const refresh of [...drawingListeners]) refresh()
}
