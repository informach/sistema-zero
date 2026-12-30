import { AttachedBindMode, type SkinnedMesh, Vector3 } from 'three'

// Para uma malha ligada ao esqueleto, a transformação da malha cancela
// bindMatrixInverse no cálculo da coordenada mundial. Guardamos a posição
// de repouso relativa a cada osso, ponderada pela sua influência. Em cada
// passo resta obter somente a coordenada Y no mundo, sem aproximar a sola.
export function medirSola(malha: SkinnedMesh, indices: readonly number[]) {
  const amostra = new Vector3()
  const tradicional = () => {
    let y = Infinity
    for (const i of indices)
      y = Math.min(y, malha.getVertexPosition(i, amostra).applyMatrix4(malha.matrixWorld).y)
    return y
  }
  const { position, skinIndex, skinWeight } = malha.geometry.attributes
  if (
    !position ||
    !skinIndex ||
    !skinWeight ||
    malha.bindMode !== AttachedBindMode ||
    malha.geometry.morphAttributes.position?.length
  )
    return tradicional
  const fim = new Uint32Array(indices.length)
  const vinculos: number[] = []
  const ossos = malha.skeleton.bones.map((osso) => osso.matrixWorld.elements)
  const local = new Vector3()
  for (const [p, i] of indices.entries()) {
    amostra.fromBufferAttribute(position, i).applyMatrix4(malha.bindMatrix)
    for (let k = 0; k < 4; k++) {
      const peso = skinWeight.getComponent(i, k)
      if (!peso) continue
      const j = skinIndex.getComponent(i, k)
      local.copy(amostra).applyMatrix4(malha.skeleton.boneInverses[j]!)
      vinculos.push(j, local.x * peso, local.y * peso, local.z * peso, peso)
    }
    fim[p] = vinculos.length
  }
  const dados = Float64Array.from(vinculos)
  return () => {
    let minimo = Infinity,
      i = 0
    for (let p = 0; p < fim.length; p++) {
      let y = 0
      for (; i < fim[p]!; i += 5) {
        const m = ossos[dados[i]!]!
        y +=
          m[1] * dados[i + 1]! + m[5] * dados[i + 2]! + m[9] * dados[i + 3]! + m[13] * dados[i + 4]!
      }
      minimo = Math.min(minimo, y)
    }
    return minimo
  }
}
