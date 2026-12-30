import * as T from 'three'
import { agrupar } from './setores'

const { sin, cos, PI, hypot, max, min, abs, atan2 } = Math
const TAU = PI * 2
export function instancias({ batch, files, common, scene, lotX, lotZ, island, mix, perfis }) {
  const grupos = []
  let observado
  const anterior = new T.Matrix4()
  const ultimaProjecao = new T.Matrix4()
  const deslocamento = 0.28
  const limiteAngular = 0.002 // 2 - 2 cos(ângulo), cerca de 2,56 graus
  function mudouRotacao(m) {
    // Traço da rotação relativa. Inclui a rotação em torno do eixo de visão.
    const a = anterior.elements
    let traco = 0
    for (let i = 0; i < 12; i += 4) traco += a[i] * m[i] + a[i + 1] * m[i + 1] + a[i + 2] * m[i + 2]
    return traco < 3 - limiteAngular
  }
  const maior = Math.max(...perfis.map((p) => p.detalhe))
  function makeBatches() {
    for (const [id, b] of Object.entries(batch)) {
      const m = new T.InstancedMesh(files[id].frames[0], common, b.items.length)
      b.mesh = m
      grupos.push(b)
      b.setores = agrupar(b.items, maior)
      m.frustumCulled = false
      m.castShadow = m.receiveShadow = true
      m.instanceMatrix.setUsage(T.DynamicDrawUsage)
      scene.add(m)
      // Apenas a copa cede à câmera. Reutiliza os vértices originais do tronco.
      if (b.items.some((a) => a.copa && a.collider)) {
        const g = m.geometry,
          idx = g.index.array,
          baixo = []
        for (let j = 0; j < idx.length; j += 3) {
          if (
            Math.min(
              g.attributes.position.getY(idx[j]),
              g.attributes.position.getY(idx[j + 1]),
              g.attributes.position.getY(idx[j + 2]),
            ) <
            files[id].d[1] * 0.24
          )
            baixo.push(idx[j], idx[j + 1], idx[j + 2])
        }
        const tronco = new T.BufferGeometry()
        for (const [chave, valor] of Object.entries(g.attributes)) tronco.setAttribute(chave, valor)
        tronco.setIndex(baixo)
        b.troncos = new T.InstancedMesh(tronco, common, b.items.length)
        b.troncos.frustumCulled = false
        b.troncos.count = 0
        scene.add(b.troncos)
      }
    }
  }
  let lastX = 9e5,
    lastZ = 9e5,
    lastAngle = 0
  const view = new T.Frustum(),
    projecao = new T.Matrix4(),
    sphere = new T.Sphere()
  let ultimaCamera
  function atualizar(cam, { user, yaw, editing, editI, mission, projetos, qualidade, camDirty }) {
    cam.updateMatrixWorld()
    const mudou =
      ultimaCamera !== cam ||
      !ultimaProjecao.equals(cam.projectionMatrix) ||
      Math.abs(anterior.elements[12] - cam.matrixWorld.elements[12]) +
        Math.abs(anterior.elements[13] - cam.matrixWorld.elements[13]) +
        Math.abs(anterior.elements[14] - cam.matrixWorld.elements[14]) >
        deslocamento ||
      mudouRotacao(cam.matrixWorld.elements)
    if (
      !camDirty &&
      !mudou &&
      abs(user.x - lastX) + abs(user.z - lastZ) < 0.65 &&
      abs(yaw - lastAngle) < 0.11
    )
      return
    lastX = user.x
    lastZ = user.z
    lastAngle = yaw
    anterior.copy(cam.matrixWorld)
    ultimaProjecao.copy(cam.projectionMatrix)
    ultimaCamera = cam
    view.setFromProjectionMatrix(
      projecao.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    )
    observado?.limpar()
    for (const b of grupos) {
      if (b.troncos) b.troncos.count = 0
      let m = b.mesh,
        n = 0,
        nearest = 99999
      for (const setor of b.setores) {
        if (
          !(projetos?.aerea >= 0) &&
          (abs(setor.x - user.x) > setor.margem || abs(setor.z - user.z) > setor.margem)
        )
          continue
        for (const a of setor.itens) {
          if (
            !a.visible ||
            (editing && a.h > 2 && abs(a.x - lotX) < 21 && abs(a.z - lotZ(editI)) < 21)
          )
            continue
          const d = (a.x - user.x) ** 2 + (a.z - user.z) ** 2
          const alcance = a.dist * (a.collider || a.h > 1.6 ? 1 : perfis[qualidade].detalhe)
          a.distante = d > (alcance + (a.distante ? 0 : 2)) ** 2
          if (projetos?.aerea >= 0) {
            if (island(a.z) !== projetos.aerea || a.h < 1.05) continue
          } else if ((!mission && a.distante) || (editing && d > 2300) || (mission && d > 3900))
            continue
          sphere.center.set(a.x, a.y + a.h * 0.5, a.z)
          if (d > 380) {
            // A margem cobre o deslocamento da imagem até a próxima atualização.
            // Uma margem fixa perde objetos distantes durante pequenos giros.
            const distancia2 = sphere.center.distanceToSquared(cam.position)
            sphere.radius =
              max(a.w, a.h, a.d) * 0.8 +
              max(1.9, deslocamento + Math.sqrt(limiteAngular * distancia2))
            if (!view.intersectsSphere(sphere)) continue
          }
          if (projetos?.atual >= 12 && projetos.atual <= 17 && a.h > 2.5) {
            // O visor pode ficar atrás de uma copa. Não altere a colisão no passeio a pé.
            const p = sphere.center.applyMatrix4(cam.matrixWorldInverse)
            if (
              p.z < Math.max(a.w, a.d) &&
              p.z > -6.5 &&
              Math.abs(p.x) < Math.max(a.w, a.d) * 0.62 + 3.2 &&
              Math.abs(p.y) < a.h * 0.8 + 1.55
            )
              continue
          }
          if (projetos?.aerea < 0 && !editing && !mission && d < 1300) {
            const dx = cam.position.x - user.x,
              dz = cam.position.z - user.z,
              t = ((a.x - user.x) * dx + (a.z - user.z) * dz) / (dx * dx + dz * dz)
            if (
              !a.collider &&
              hypot(cam.position.x - a.x, cam.position.z - a.z) < max(a.w, a.d) * 0.58 + 0.3 &&
              cam.position.y < a.y + a.h + 0.3
            )
              continue
            a.oculta =
              a.copa &&
              t > 0.02 &&
              t < 1.32 &&
              hypot(a.x - user.x - dx * t, a.z - user.z - dz * t) <
                max(0.85, min(a.w, a.d) * 0.51) + (a.oculta ? 0.38 : 0) &&
              a.y + a.h > mix(user.y + 0.85, cam.position.y, t) - (a.oculta ? 0.43 : 0.15)
            if (a.oculta) {
              if (a.collider && b.troncos) {
                b.troncos.setMatrixAt(b.troncos.count++, a.m)
                if (observado?.item === a) observado.mostrar(true)
              }
              continue
            }
          }
          nearest = min(nearest, d)
          m.setMatrixAt(n++, a.m)
          if (observado?.item === a) observado.mostrar(false)
        }
      }
      if (b.troncos) {
        b.troncos.visible = b.troncos.count > 0
        if (b.troncos.visible) b.troncos.instanceMatrix.needsUpdate = true
      }
      m.castShadow = nearest < (m.castShadow ? 1000 : 940)
      m.count = n
      m.visible = !!n
      if (n) {
        m.instanceMatrix.clearUpdateRanges()
        m.instanceMatrix.addUpdateRange(0, n * 16)
        m.instanceMatrix.needsUpdate = true
      }
    }
  }

  return {
    observar: (alvo) => {
      observado = alvo
    },
    montar: makeBatches,
    atualizar,
    distancia: (u) => abs(u.x - lastX) + abs(u.z - lastZ),
  }
}
