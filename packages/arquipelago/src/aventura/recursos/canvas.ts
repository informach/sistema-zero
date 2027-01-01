import { CanvasTexture, SRGBColorSpace } from 'three'

// Canvas 2D pode ser recusado pelo navegador mesmo em uma sessão com WebGL.
export function pincel2D(tela: HTMLCanvasElement) {
  const pincel = tela.getContext('2d')
  if (!pincel) throw new Error('Este navegador não disponibilizou o desenho em 2D.')
  return pincel
}

// O pincel usa cores CSS em sRGB. Mapas de dados não passam por esta função.
export function texturaDeCor(tela: HTMLCanvasElement) {
  const textura = new CanvasTexture(tela)
  textura.colorSpace = SRGBColorSpace
  return textura
}
