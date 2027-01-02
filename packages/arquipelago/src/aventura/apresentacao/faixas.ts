import { Box3, Frustum, Matrix4, type Mesh, Vector3 } from 'three'

// Malhas estáticas indexadas, exclusivas de um setor e sem passe de sombra.
// Os índices já estão em ordem de varredura. Remover apenas as extremidades
// preserva a ordem de transparência, os UVs e a diagonal de todas as células.
export function limitarFaixas(mesh: Mesh, onda = 0) {
  const g = mesh.geometry
  const indice = g.index
  if (!indice || mesh.castShadow || g.groups.length) return
  const inicio = g.drawRange.start
  const quantidade = g.drawRange.count
  const fim = Math.min(indice.count, inicio + quantidade)
  const passo = 3 * 128
  const pontos = g.getAttribute('position')
  const blocos: Box3[] = []
  const p = new Vector3()
  for (let i = inicio; i < fim; i += passo) {
    const caixa = new Box3()
    const ate = Math.min(i + passo, fim)
    for (let j = i; j < ate; j++) caixa.expandByPoint(p.fromBufferAttribute(pontos, indice.getX(j)))
    caixa.expandByScalar(0.002)
    caixa.min.y -= onda
    caixa.max.y += onda
    blocos.push(caixa)
  }
  const volume = new Frustum()
  const projecao = new Matrix4()
  mesh.onBeforeRender = (_r, _c, cam) => {
    volume.setFromProjectionMatrix(
      projecao
        .multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
        .multiply(mesh.matrixWorld),
      cam.coordinateSystem,
      cam.reversedDepth,
    )
    let i = 0,
      j = blocos.length
    while (i < j && !volume.intersectsBox(blocos[i]!)) i++
    while (j > i && !volume.intersectsBox(blocos[j - 1]!)) j--
    const de = Math.min(fim, inicio + i * passo)
    g.setDrawRange(de, Math.min(fim, inicio + j * passo) - de)
  }
  mesh.onAfterRender = () => g.setDrawRange(inicio, quantidade)
}
