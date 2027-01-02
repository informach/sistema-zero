import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { LeitorDaPrancha } from './leitor-prancha'
import { QuadrosIniciais } from './quadros-iniciais'
import { recortar } from './recorte'

type Ponto = { x: number; z: number }
export type Caminho = { ilha: number; pontos: number[][]; largura: number; cor: string }
export type Item = {
  fase?: string
  id: string
  modelo: string
  matriz: number[]
  volume: boolean
  area: string
}
export type Vista = {
  centro: Ponto
  caminhos: Caminho[]
  alturas: number[]
  pecas: Item[]
  arte: Record<string, string>
  volumes: number[][]
  pontos: Ponto[]
  teste?: { modelo: string; volumes: number[][] }
  realce?: string
}
type Modelo = { geo: T.BufferGeometry; altura: number; bytes: number }
type Piso = T.Mesh<T.PlaneGeometry, T.MeshLambertMaterial>

function liberarPiso(piso: Piso) {
  piso.material.map?.dispose()
  piso.material.dispose()
  piso.geometry.dispose()
}

// A vida útil é a de uma abertura do editor, com uma única base de arte.
export class RecursosDaPrancha {
  renderer?: T.WebGLRenderer
  quadros = new QuadrosIniciais()
  // Mesma cena, nova composição. Só conservamos malhas sem estado de interação.
  cena = new T.Scene()
  readonly cone = new T.ConeGeometry(0.48, 1.25, 12)
  readonly amarelo = new T.MeshBasicMaterial({ color: 0xffbd24, depthTest: false })
  destaque?: T.BoxHelper
  private reserva: T.Mesh[] = []
  instancia(i: number, geo: T.BufferGeometry, matriz: number[]) {
    const mesh = this.reserva[i] ?? new T.Mesh(geo, this.material)
    if (i < 512) this.reserva[i] = mesh
    mesh.geometry = geo
    mesh.matrixAutoUpdate = false
    mesh.matrix.fromArray(matriz)
    mesh.matrixWorldNeedsUpdate = true
    return mesh
  }
  material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  pisos = new Map<string, Piso>()
  modelos = new Map<string, Modelo>()
  private leitor = new LeitorDaPrancha()
  carregar(ids: Set<string>, arte: Record<string, string>, sinal: AbortSignal) {
    const faltantes: [string, string][] = []
    for (const id of ids) {
      const m = this.modelos.get(id)
      if (!m) faltantes.push([id, arte[id]!])
      else {
        this.modelos.delete(id)
        this.modelos.set(id, m)
      }
    }
    if (!faltantes.length) return
    return this.leitor.ler(faltantes, sinal).then((lote) => {
      sinal.throwIfAborted()
      for (const { id, indices, rgb, altura, pos, normal } of lote) {
        const geo = new T.BufferGeometry().setIndex(new T.BufferAttribute(indices, 1))
        geo.setAttribute('position', new T.BufferAttribute(pos, 3))
        geo.setAttribute('normal', new T.BufferAttribute(normal, 3))
        geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
        this.modelos.set(id, {
          geo,
          altura,
          bytes: indices.byteLength + rgb.byteLength + pos.byteLength + normal.byteLength,
        })
      }
    })
  }
  limitar() {
    let bytes = 0
    for (const m of this.modelos.values()) bytes += m.bytes
    for (const [id, m] of this.modelos) {
      if (bytes <= 32 * 1024 * 1024) break
      this.soltarDestaque()
      this.reserva.length = 0
      bytes -= m.bytes
      m.geo.dispose()
      this.modelos.delete(id)
    }
  }
  private soltarDestaque() {
    this.destaque?.dispose()
    this.destaque = undefined
  }
  liberar() {
    this.leitor.liberar()
    this.soltarDestaque()
    this.amarelo.dispose()
    this.cone.dispose()
    this.reserva.length = 0
    for (const m of this.modelos.values()) m.geo.dispose()
    this.modelos.clear()
    for (const piso of this.pisos.values()) liberarPiso(piso)
    this.pisos.clear()
    this.material.dispose()
    this.renderer?.domElement.removeEventListener('webglcontextlost', this.quadros.limpar)
    this.quadros.liberar()
    this.renderer?.dispose()
    this.renderer = undefined
  }
}

export async function montarVista(
  canvas: HTMLCanvasElement,
  v: Vista,
  sinal: AbortSignal,
  recursos: RecursosDaPrancha,
  chavePiso: string,
  aoAguardar?: () => void,
) {
  const { centro, pecas, arte, alturas } = v
  const ids = new Set(pecas.map((p) => p.modelo))
  if (v.teste) ids.add(v.teste.modelo)
  const carga = recursos.carregar(ids, arte, sinal)
  if (carga || v.teste) aoAguardar?.()
  if (carga) await carga
  sinal.throwIfAborted()
  recursos.renderer ??= new T.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
  })
  const renderer = recursos.renderer
  canvas.addEventListener('webglcontextlost', recursos.quadros.limpar)
  const { modelos, material, pisos } = recursos
  const cena = recursos.cena,
    camera = new T.PerspectiveCamera(42, 1, 0.1, 180)
  const controles = new OrbitControls(camera, canvas)
  let terra: Piso | undefined
  let limpo = false
  const limpar = () => {
    if (limpo) return
    limpo = true
    if (terra) cena.remove(terra)
    observer.disconnect()
    controles.dispose()
    cena.traverse((m) => {
      if (m instanceof T.Mesh || m instanceof T.LineSegments) {
        if (m.material === material || m.material === recursos.amarelo || m === recursos.destaque)
          return
        m.geometry.dispose()
        m.material.dispose()
      }
    })
    cena.clear()
    recursos.limitar()
  }
  const desenhar = (chave?: string) => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h || sinal.aborted) return
    if (canvas.width !== w || canvas.height !== h) {
      renderer.setSize(w, h, false)
    }
    if (camera.aspect !== w / h) {
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    if (chave) {
      camera.updateMatrixWorld()
      cena.updateMatrixWorld()
      recursos.quadros.desenhar(renderer, chave, () => renderer.render(cena, camera))
    } else renderer.render(cena, camera)
  }
  const observer = new ResizeObserver(() => {
    if (canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) desenhar()
  })
  sinal.addEventListener('abort', limpar, { once: true })
  try {
    cena.background = new T.Color(0xbfe8ff)
    const sol = new T.DirectionalLight(0xfff4dc, 2)
    sol.position.set(12, 24, 10)
    cena.add(sol, new T.HemisphereLight(0xffffff, 0xe1f5ff, 1.85))
    terra = pisos.get(chavePiso)
    pisos.delete(chavePiso)
    if (!terra) {
      const piso = new T.PlaneGeometry(50, 50, 50, 50).rotateX(-Math.PI / 2)
      const pos = piso.getAttribute('position')
      alturas.forEach((y, j) => {
        pos.setY(j, y)
      })
      piso.computeVertexNormals()
      const mapa = document.createElement('canvas')
      mapa.width = mapa.height = 1024
      const ctx = mapa.getContext('2d')!
      ctx.scale(1024 / 50, 1024 / 50)
      ctx.fillStyle = '#9edb58'
      ctx.fillRect(0, 0, 50, 50)
      ctx.translate(25 - centro.x, 25 - centro.z)
      ctx.lineJoin = ctx.lineCap = 'round'
      for (const via of v.caminhos) {
        ctx.beginPath()
        for (const p of via.pontos) ctx.lineTo(p[0]!, p[1]!)
        ctx.strokeStyle = via.cor
        ctx.lineWidth = via.largura
        ctx.stroke()
      }
      for (const p of pecas) {
        const x = p.matriz[12]!,
          z = p.matriz[14]!
        const r = Math.max(0.32, Math.min(3, Math.hypot(p.matriz[0]!, p.matriz[1]!, p.matriz[2]!)))
        const g = ctx.createRadialGradient(x, z, 0, x, z, r)
        g.addColorStop(0, '#21331565')
        g.addColorStop(1, '#21331500')
        ctx.fillStyle = g
        ctx.fillRect(x - r, z - r, r * 2, r * 2)
      }
      const textura = new T.CanvasTexture(mapa)
      textura.colorSpace = T.SRGBColorSpace
      terra = new T.Mesh(piso, new T.MeshLambertMaterial({ map: textura }))
      terra.position.set(centro.x, 0, centro.z)
    }
    pisos.set(chavePiso, terra)
    if (pisos.size > 4) {
      const [k, p] = pisos.entries().next().value!
      liberarPiso(p)
      pisos.delete(k)
    }
    cena.add(terra)
    const objetos = new Map<string, T.Mesh>()
    let indice = 0
    for (const p of pecas) {
      const mesh = recursos.instancia(indice++, modelos.get(p.modelo)!.geo, p.matriz)
      objetos.set(p.id, mesh)
      cena.add(mesh)
    }
    for (const a of v.volumes) {
      const caixa = new T.BoxGeometry(a[2], a[7], a[3])
      const linha = new T.LineSegments(
        new T.EdgesGeometry(caixa),
        new T.LineBasicMaterial({ color: 0x174ab3 }),
      )
      caixa.dispose()
      linha.position.set(a[0]!, a[6]! + a[7]! / 2, a[1]!)
      linha.rotation.y = a[4]!
      cena.add(linha)
    }
    const pinos: T.Mesh<T.ConeGeometry, T.MeshBasicMaterial>[] = []
    let exibidos: Ponto[] | undefined
    function marcar(pontos: Ponto[]) {
      if (exibidos === pontos) return
      exibidos = pontos
      let i = 0
      for (const { x, z } of pontos) {
        const h = alturas[(Math.round(z - centro.z) + 25) * 51 + Math.round(x - centro.x) + 25]
        if (h == null || Math.max(Math.abs(z - centro.z), Math.abs(x - centro.x)) > 25) continue
        const pin = pinos[i] ?? new T.Mesh(recursos.cone, recursos.amarelo)
        pin.rotation.x = Math.PI
        pin.position.set(x, h + 3.1, z)
        pin.renderOrder = 5
        if (!pinos[i]) {
          cena.add(pin)
          pinos.push(pin)
        }
        pin.visible = true
        i++
      }
      for (; i < pinos.length; i++) pinos[i]!.visible = false
    }
    marcar(v.pontos)
    const y = alturas[1300]!
    camera.position.set(centro.x + 16, y + 27, centro.z + 29)
    controles.target.set(centro.x, y, centro.z)
    controles.maxPolarAngle = Math.PI * 0.485
    controles.minDistance = 3
    controles.maxDistance = 76
    controles.update()
    let seguindo = false
    const aoGirar = () => {
      if (!seguindo) desenhar()
    }
    observer.observe(canvas)
    if (v.teste) {
      const { percurso } = await import('./percurso')
      const passo = await percurso(centro, alturas[1300]!, v.teste.volumes, sinal)
      const ator = new T.Mesh(modelos.get(v.teste.modelo)!.geo, material)
      const altura = modelos.get(v.teste.modelo)!.altura
      ator.scale.setScalar(1.75 / altura)
      cena.add(ator)
      const teclas = new Set<string>()
      const eixos: Record<string, [number, number]> = {
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
        ArrowRight: [1, 0],
        ArrowLeft: [-1, 0],
        w: [0, -1],
        s: [0, 1],
        a: [-1, 0],
        d: [1, 0],
      }
      let quadro = 0,
        anterior = 0,
        resto = 0
      const mover = (x: number, z: number) => {
        const p = passo(x, z)
        ator.position.set(p.x, p.y - 0.9, p.z)
        if (x || z) ator.rotation.y = Math.atan2(x, z)
        const dx = p.x - controles.target.x,
          dz = p.z - controles.target.z
        controles.target.x = p.x
        controles.target.z = p.z
        camera.position.x += dx
        camera.position.z += dz
      }
      const animar = (t: number) => {
        quadro = 0
        if (!teclas.size || sinal.aborted) return
        resto += Math.min(0.1, (t - anterior) / 1000)
        anterior = t
        let x = 0,
          z = 0
        for (const k of teclas) {
          x += eixos[k]![0]
          z += eixos[k]![1]
        }
        while (resto >= 1 / 60) {
          mover(x, z)
          resto -= 1 / 60
        }
        seguindo = true
        controles.update()
        seguindo = false
        desenhar()
        quadro = requestAnimationFrame(animar)
      }
      const parar = () => {
        teclas.clear()
        cancelAnimationFrame(quadro)
        quadro = 0
      }
      sinal.addEventListener('abort', parar, { once: true })
      canvas.addEventListener('blur', parar, { signal: sinal })
      window.addEventListener('blur', parar, { signal: sinal })
      canvas.addEventListener(
        'keydown',
        (e) => {
          if (!Object.hasOwn(eixos, e.key)) return
          e.preventDefault()
          teclas.add(e.key)
          if (!quadro) {
            anterior = performance.now()
            quadro = requestAnimationFrame(animar)
          }
        },
        { signal: sinal },
      )
      canvas.addEventListener('keyup', (e) => teclas.delete(e.key), { signal: sinal })
      camera.position.set(centro.x, alturas[1300]! + 7, centro.z + 13)
      mover(0, 0)
      controles.update()
    }
    controles.addEventListener('change', aoGirar)
    const caixaAlterada = new T.Box3()
    let destaque: T.BoxHelper | undefined
    let anteriores: Record<string, { x: number; z: number }> = {}
    let anterior: string | undefined
    let inicial = true
    return (
      movimentos: Record<string, { x: number; z: number }>,
      id?: string,
      pontos = v.pontos,
    ) => {
      if (
        !inicial &&
        anteriores === movimentos &&
        anterior === id &&
        exibidos?.length === pontos.length &&
        pontos.every((p, i) => p.x === exibidos![i]!.x && p.z === exibidos![i]!.z)
      ) {
        exibidos = pontos
        return
      }
      const parcial =
        !inicial &&
        anterior === id &&
        exibidos === pontos &&
        canvas.width === canvas.clientWidth &&
        canvas.height === canvas.clientHeight
      const caixa = caixaAlterada.makeEmpty()
      const guardar = inicial && !v.teste && !v.volumes.length
      inicial = false
      marcar(pontos)
      for (const p of pecas) {
        if (anteriores[p.id] === movimentos[p.id]) continue
        const m = objetos.get(p.id)!
        if (parcial) caixa.expandByObject(m)
        m.matrix.fromArray(p.matriz)
        m.matrix.elements[12] += movimentos[p.id]?.x ?? 0
        m.matrix.elements[14] += movimentos[p.id]?.z ?? 0
        const ix = Math.round(m.matrix.elements[12] - centro.x) + 25,
          iz = Math.round(m.matrix.elements[14] - centro.z) + 25
        if (movimentos[p.id])
          m.matrix.elements[13] +=
            (alturas[iz * 51 + ix] ?? 0) -
            (alturas[
              (Math.round(p.matriz[14]! - centro.z) + 25) * 51 +
                Math.round(p.matriz[12]! - centro.x) +
                25
            ] ?? 0)
        m.matrixWorldNeedsUpdate = true
        if (parcial) caixa.expandByObject(m)
      }
      anteriores = movimentos
      if (destaque && anterior === id) {
        destaque.update()
      } else {
        if (destaque) {
          cena.remove(destaque)
          destaque = undefined
        }
        if (id && objetos.has(id)) {
          const objeto = objetos.get(id)!
          if (recursos.destaque) recursos.destaque.setFromObject(objeto)
          else recursos.destaque = new T.BoxHelper(objeto, 0xff8b00)
          destaque = recursos.destaque
          cena.add(destaque)
        }
      }
      anterior = id
      if (!parcial || caixa.isEmpty() || !recortar(renderer, cena, camera, caixa, objetos.values()))
        desenhar(
          guardar
            ? JSON.stringify([
                chavePiso,
                id,
                movimentos,
                pontos.map((p) => [p.x, p.z]),
                camera.position.toArray(),
                camera.quaternion.toArray(),
                camera.zoom,
              ])
            : undefined,
        )
    }
  } catch (e) {
    limpar()
    throw e
  }
}
