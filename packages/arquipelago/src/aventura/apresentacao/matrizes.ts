import type { InstancedMesh, Matrix4 } from 'three'

// O buffer do Three já guarda a última pose como Float32. Uma comparação
// em dupla precisão marcaria a mesma rotação como alterada a cada quadro.
export function atualizarMatriz(lote: InstancedMesh, indice: number, pose: Matrix4) {
  const dados = lote.instanceMatrix.array
  for (let j = 0; j < 16; j++) {
    if (dados[indice * 16 + j] === Math.fround(pose.elements[j]!)) continue
    lote.setMatrixAt(indice, pose)
    return true
  }
  return false
}

// Uma faixa por lote. Um segundo recálculo antes do desenho deve incluir
// o intervalo pendente, inclusive se a câmera ocultou o lote nesse meio tempo.
export function enviarFaixa(lote: InstancedMesh, inicio: number, fim: number) {
  if (fim <= inicio) return 0
  const atributo = lote.instanceMatrix
  const anterior = atributo.updateRanges[0]
  if (anterior) {
    inicio = Math.min(inicio, anterior.start / 16)
    fim = Math.max(fim, (anterior.start + anterior.count) / 16)
    atributo.clearUpdateRanges()
  }
  atributo.addUpdateRange(inicio * 16, (fim - inicio) * 16)
  atributo.needsUpdate = true
  return fim - inicio
}
