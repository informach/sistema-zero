import type { Instancia, Ponto, Posicao } from '../contratos'
import type { CustosDaCena } from '../diagnostico/custos'

type Item = Instancia & { oculta?: boolean; distante?: boolean; foraDoSol?: boolean }
interface Grupo {
  naCamera: number
  mesh: T.InstancedMesh
  troncos?: T.InstancedMesh
  setores: ReturnType<typeof agrupar<Item>>
}
interface Observacao {
  item: Pick<Item, 'id' | 'm' | 'x' | 'y' | 'z'>
  mostrar(tronco: boolean): void
  limpar(): void
}
interface Cena {
  batch: Record<string, { items: Item[] }>
  files: Record<string, { frames: T.BufferGeometry[]; d: number[] }>
  common: T.Material
  scene: T.Scene
  lotX: number
  lotZ: (i: number) => number
  island: (z: number) => number
  mix: (a: number, b: number, t: number) => number
  perfis: readonly { detalhe: number }[]
}
interface Vista {
  user: Posicao
  yaw: number
  editing: boolean
  editI: number
  mission: boolean
  projetos: { aerea: number; atual: number | undefined }
  qualidade: number
  camDirty: boolean
  recortarSol?: boolean
  mirante?: boolean
}

import * as T from 'three'
import { alcanceNoCampo } from './alcance-solar'
import { atualizarMatriz, enviarFaixa } from './matrizes'
import { agrupar } from './setores'

const { hypot, max, min, abs } = Math

export function instancias({ batch, files, common, scene, lotX, lotZ, island, mix, perfis }: Cena) {
  const grupos: Grupo[] = []
  let observado: Observacao | undefined | null
  const anterior = new T.Matrix4()
  const ultimaProjecao = new T.Matrix4()
  const deslocamento = 0.28
  const limiteAngular = 0.002 // 2 - 2 cos(ângulo), cerca de 2,56 graus
  function mudouRotacao(m: T.Matrix4Tuple) {
    // Traço da rotação relativa. Inclui a rotação em torno do eixo de visão.
    const a = anterior.elements
    let traco = 0
    for (let i = 0; i < 12; i += 4)
      traco += a[i]! * m[i]! + a[i + 1]! * m[i + 1]! + a[i + 2]! * m[i + 2]!
    return traco < 3 - limiteAngular
  }
  const maior = Math.max(...perfis.map((p) => p.detalhe))
  function* lotes() {
    for (const [id, b] of Object.entries(batch)) {
      const modelo = files[id]
      const geometria = modelo?.frames[0]
      if (!geometria) throw Error('Modelo sem geometria: ' + id)
      const m = new T.InstancedMesh(geometria, common, b.items.length)
      const grupo: Grupo = Object.assign(b, {
        mesh: m,
        naCamera: 0,
        setores: agrupar(b.items, maior),
      })
      grupos.push(grupo)
      // O passe de sombra usa o lote completo. Na imagem, pule a cauda
      // de objetos próximos que só podem projetar sombra fora da câmera.
      let total = 0
      m.onBeforeRender = (_renderer, _scene, camera) => {
        total = m.count
        if (camera === ultimaCamera) m.count = grupo.naCamera
      }
      m.onAfterRender = () => {
        m.count = total
      }
      m.castShadow = m.receiveShadow = true
      m.instanceMatrix.setUsage(T.DynamicDrawUsage)
      scene.add(m)
      // Apenas a copa cede à câmera. Reutiliza os vértices originais do tronco.
      if (b.items.some((a) => a.copa && a.collider)) {
        const g = m.geometry,
          idx = g.index!.array,
          posicao = g.getAttribute('position'),
          baixo = []
        for (let j = 0; j < idx.length; j += 3) {
          if (
            Math.min(posicao.getY(idx[j]!), posicao.getY(idx[j + 1]!), posicao.getY(idx[j + 2]!)) <
            modelo.d[1]! * 0.24
          )
            baixo.push(idx[j]!, idx[j + 1]!, idx[j + 2]!)
        }
        const tronco = new T.BufferGeometry()
        for (const [chave, valor] of Object.entries(g.attributes)) tronco.setAttribute(chave, valor)
        tronco.setIndex(baixo)
        grupo.troncos = new T.InstancedMesh(tronco, common, b.items.length)
        grupo.troncos.frustumCulled = false
        grupo.troncos.count = 0
        scene.add(grupo.troncos)
      }
      yield 'lotes'
    }
  }
  let lastX = 9e5,
    lastZ = 9e5,
    lastAngle = 0
  const view = new T.Frustum(),
    projecao = new T.Matrix4(),
    sphere = new T.Sphere()
  const soSombra: Item[] = []
  let ultimaCamera: T.Camera | undefined
  function atualizar(
    cam: T.Camera,
    {
      user,
      yaw,
      editing,
      editI,
      mission,
      projetos,
      qualidade,
      camDirty,
      mirante,
      recortarSol,
    }: Vista,
    custos?: CustosDaCena,
  ) {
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
    let renovarSombra = false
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
      const m = b.mesh
      soSombra.length = 0
      let inicio = Infinity,
        fim = 0,
        inicioTronco = Infinity,
        fimTronco = 0,
        n = 0,
        nearest = 99999
      for (const setor of b.setores) {
        if (
          !mirante &&
          !(projetos?.aerea >= 0) &&
          (abs(setor.x - user.x) > setor.margem || abs(setor.z - user.z) > setor.margem)
        )
          continue
        const antes = n + soSombra.length + (b.troncos?.count ?? 0)
        for (const a of setor.itens) {
          if (
            !a.visible ||
            (editing && a.h > 2 && abs(a.x - lotX) < 21 && abs(a.z - lotZ(editI)) < 21)
          )
            continue
          const d = (a.x - user.x) ** 2 + (a.z - user.z) ** 2
          const alcance = a.dist * (a.collider || a.h > 1.6 ? 1 : perfis[qualidade]!.detalhe)
          a.distante = d > (alcance + (a.distante ? 0 : 2)) ** 2
          if (mirante) {
            // A luneta alcança o parque e o entorno mesmo fora do raio de caminhada.
            if (d > 250 ** 2 || (a.h < 0.55 && d > 60 ** 2)) continue
          } else if (projetos?.aerea >= 0) {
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
          if (
            projetos?.atual !== undefined &&
            projetos.atual >= 12 &&
            projetos.atual <= 17 &&
            a.h > 2.5
          ) {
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
                const k = b.troncos.count++
                if (atualizarMatriz(b.troncos, k, a.m)) {
                  inicioTronco = min(inicioTronco, k)
                  fimTronco = k + 1
                }
                if (observado?.item === a) observado.mostrar(true)
              }
              continue
            }
          }
          nearest = min(nearest, d)
          if (observado?.item === a) observado.mostrar(false)
          if (d <= 380 || recortarSol) {
            // Use os limites reais do modelo, inclusive pivôs deslocados.
            if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere()
            sphere.copy(m.geometry.boundingSphere!).applyMatrix4(a.m)
            const distancia = sphere.center.distanceTo(cam.position)
            const giro = Math.sqrt(limiteAngular)
            let fora: boolean
            if (recortarSol) {
              if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
              const campo = alcanceNoCampo(
                view,
                sphere,
                distancia,
                deslocamento,
                giro,
                m.geometry.boundingBox!,
                a.m,
              )
              if (campo === 'fora') {
                a.foraDoSol = true
                continue
              }
              fora = campo === 'sombra'
            } else {
              sphere.radius += max(1.9, deslocamento + giro * distancia)
              fora = !view.intersectsSphere(sphere)
            }
            if (a.foraDoSol) {
              renovarSombra = true
              a.foraDoSol = false
            }
            if (fora) {
              soSombra.push(a)
              continue
            }
          }
          if (atualizarMatriz(m, n, a.m)) {
            inicio = min(inicio, n)
            fim = n + 1
          }
          n++
        }
        custos?.setor(
          setor.x,
          setor.z,
          setor.itens.length,
          n + soSombra.length + (b.troncos?.count ?? 0) - antes,
        )
      }
      if (b.troncos) {
        b.troncos.visible = b.troncos.count > 0
        const enviadas = enviarFaixa(b.troncos, inicioTronco, fimTronco)
        if (custos) custos.quadro.matrizes += enviadas
      }
      m.castShadow = nearest < (m.castShadow ? 1000 : 940)
      b.naCamera = n
      for (const a of soSombra) {
        if (atualizarMatriz(m, n, a.m)) {
          inicio = min(inicio, n)
          fim = n + 1
        }
        n++
      }
      const mudouLimite = m.count !== n || fim > 0 || !m.boundingSphere
      m.count = n
      if (n && mudouLimite) m.computeBoundingSphere()
      m.visible = !!n
      const enviadas = enviarFaixa(m, inicio, fim)
      if (custos) custos.quadro.matrizes += enviadas
    }
    return renovarSombra
  }

  return {
    observar: (alvo: Observacao | null | undefined) => {
      observado = alvo
    },
    lotes,
    montar() {
      for (const _ of lotes()) {
        /* Uso síncrono no laboratório. */
      }
    },
    atualizar,
    distancia: (u: Ponto) => abs(u.x - lastX) + abs(u.z - lastZ),
  }
}
export function lotesDeInstancias(): Cena['batch'] {
  return {}
}
