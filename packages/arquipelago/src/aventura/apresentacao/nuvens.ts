import { type Camera, DynamicDrawUsage, Frustum, type InstancedMesh, Matrix4, Sphere } from 'three'
import { atualizarMatriz, enviarFaixa } from './matrizes'

// O céu acompanha a câmera. Cada nuvem conserva sua pose local, inclusive
// quando está atrás do jogador e não ocupa um índice no lote desenhado.
export function prepararNuvens(lote: InstancedMesh) {
  const { geometry } = lote
  if (!geometry.boundingSphere) geometry.computeBoundingSphere()
  const originais = Array.from({ length: lote.count }, (_, i) => {
    const pose = new Matrix4()
    lote.getMatrixAt(i, pose)
    const limite = new Sphere().copy(geometry.boundingSphere!).applyMatrix4(pose)
    limite.radius += 0.01
    return { pose, limite }
  })
  const volume = new Frustum(),
    projecao = new Matrix4(),
    anterior = new Matrix4()
  let inicial = true
  lote.instanceMatrix.setUsage(DynamicDrawUsage)
  // A esfera agregada continuaria descrevendo a primeira seleção.
  lote.frustumCulled = false
  return (cam: Camera) => {
    projecao
      .multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
      .multiply(lote.matrixWorld)
    if (!inicial && anterior.equals(projecao)) return
    inicial = false
    anterior.copy(projecao)
    volume.setFromProjectionMatrix(projecao, cam.coordinateSystem, cam.reversedDepth)
    let n = 0,
      inicio = Infinity,
      fim = 0
    for (const { limite, pose } of originais) {
      if (!volume.intersectsSphere(limite)) continue
      if (atualizarMatriz(lote, n, pose)) {
        inicio = Math.min(inicio, n)
        fim = n + 1
      }
      n++
    }
    lote.count = n
    enviarFaixa(lote, inicio, fim)
  }
}
