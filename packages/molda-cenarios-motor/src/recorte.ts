import {
  type Box3,
  Frustum,
  Matrix4,
  type Mesh,
  type PerspectiveCamera,
  type Scene,
  type WebGLRenderer,
} from 'three'

// Redesenha a união da posição anterior e da nova, incluindo o contorno.
// A projeção de desenho é mantida. O frustum menor só elimina envios à GPU.
export function recortar(
  renderer: WebGLRenderer,
  cena: Scene,
  camera: PerspectiveCamera,
  caixa: Box3,
  objetos: Iterable<Mesh>,
) {
  const { width: w, height: h } = renderer.domElement
  const ndc = caixa.applyMatrix4(camera.matrixWorldInverse)
  if (ndc.max.z >= -camera.near) return false
  ndc.applyMatrix4(camera.projectionMatrix)
  const x = Math.max(0, Math.floor(((ndc.min.x + 1) * w) / 2) - 3)
  const y = Math.max(0, Math.floor(((ndc.min.y + 1) * h) / 2) - 3)
  const largura = Math.min(w, Math.ceil(((ndc.max.x + 1) * w) / 2) + 3) - x
  const altura = Math.min(h, Math.ceil(((ndc.max.y + 1) * h) / 2) + 3) - y
  if (largura <= 0 || altura <= 0) return true
  if (largura * altura > (w * h) / 2) return false
  const recorte = new Matrix4().makeScale(w / largura, h / altura, 1)
  recorte.setPosition((w - 2 * x - largura) / largura, (h - 2 * y - altura) / altura, 0)
  const volume = new Frustum().setFromProjectionMatrix(
    recorte.multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse),
  )
  const ocultos: Mesh[] = []
  try {
    for (const objeto of objetos) {
      if (objeto.visible && !volume.intersectsObject(objeto)) {
        objeto.visible = false
        ocultos.push(objeto)
      }
    }
    renderer.setScissor(x, y, largura, altura)
    renderer.setScissorTest(true)
    renderer.render(cena, camera)
  } finally {
    renderer.setScissorTest(false)
    for (const objeto of ocultos) objeto.visible = true
  }
  return true
}
