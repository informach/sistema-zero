// Canvas 2D pode ser recusado pelo navegador mesmo em uma sessão com WebGL.
export function pincel2D(tela: HTMLCanvasElement) {
  const pincel = tela.getContext('2d')
  if (!pincel) throw new Error('Este navegador não disponibilizou o desenho em 2D.')
  return pincel
}
