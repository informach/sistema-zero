import type * as T from 'three'
import type { cameraDoLote } from '../cameraDoLote'
import type { Consulta } from '../contratos'

const { sin, cos } = Math
export function enquadrarLote(
  editCam: T.OrthographicCamera,
  vista: ReturnType<typeof cameraDoLote>,
  tela: HTMLElement,
  $: Consulta,
  lotX: number,
  centroZ: number,
  altura: number,
) {
  const w = tela.clientWidth,
    h = tela.clientHeight,
    origem = tela.getBoundingClientRect().top,
    top = $('#edit .row').getBoundingClientRect().bottom - origem + 8,
    bot = $('.tools').getBoundingClientRect().top - origem - 8
  const { x, z, dx, dy, dz, escala: scale, giro } = vista.ajustar(w, bot - top)
  const mid = (top + bot) / 2
  Object.assign(editCam, {
    left: -w / 2 / scale,
    right: w / 2 / scale,
    top: mid / scale,
    bottom: (mid - h) / scale,
  })
  const cx = lotX + x,
    cz = centroZ - 2 + z,
    cy = altura + 2
  editCam.position.set(cx + dx, cy + dy, cz + dz)
  editCam.up.set(-sin(giro), 0, -cos(giro))
  editCam.lookAt(cx, cy, cz)
  editCam.updateProjectionMatrix()
  editCam.updateMatrixWorld()
  return editCam
}
