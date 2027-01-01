import * as T from 'three'

/** Troca só a instância em primeiro plano. O lote e os colisores continuam intactos. */
export function visibilidade(cena: T.Object3D) {
  const v = new T.Vector3(),
    raio = new T.Ray(),
    oculto = new T.Matrix4().makeScale(0, 0, 0)
  let alcance = 0
  const hit = new T.Vector3()
  const segmentos: Array<(dt: number) => void> = []
  function registrar(lote: T.InstancedMesh, matriz: T.Matrix4, i: number, limite: T.Box3) {
    const materiais = (Array.isArray(lote.material) ? lote.material : [lote.material]).map((m) => {
      const copia = m.clone()
      copia.transparent = true
      copia.depthWrite = false
      return copia
    })
    const trecho = new T.Mesh(
      lote.geometry,
      Array.isArray(lote.material) ? materiais : materiais[0]!,
    )
    trecho.matrixAutoUpdate = false
    trecho.matrix.copy(matriz)
    trecho.visible = false
    cena.add(trecho)
    const expandido = limite.clone().expandByScalar(0.12)
    let alfa = 1
    segmentos.push((dt) => {
      if (!trecho.visible && (!lote.visible || limite.distanceToPoint(raio.origin) > alcance))
        return
      const obstrui =
        lote.visible &&
        raio.intersectBox(trecho.visible ? expandido : limite, hit) !== null &&
        hit.distanceTo(raio.origin) < alcance
      if (!obstrui && !trecho.visible) return
      const alvo = obstrui ? 0.28 : 1
      alfa = T.MathUtils.damp(alfa, alvo, 22, dt)
      for (const mat of materiais) mat.opacity = alfa
      const visivel = obstrui || alfa < 0.99
      if (trecho.visible !== visivel) {
        trecho.visible = visivel
        lote.setMatrixAt(i, visivel ? oculto : matriz)
        lote.instanceMatrix.needsUpdate = true
      }
    })
  }
  return {
    registrar,
    ajustar(cam: T.Camera, alvo: T.Vector3, dt: number) {
      alcance = cam.position.distanceTo(alvo)
      raio.set(alvo, v.subVectors(cam.position, alvo).normalize())
      for (const trecho of segmentos) trecho(dt)
    },
  }
}
