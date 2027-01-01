import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { decodificar } from './malha-compacta'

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
export async function montarVista(canvas: HTMLCanvasElement, v: Vista, sinal: AbortSignal) {
  const { centro, pecas, arte, alturas } = v
  const modelos = await Promise.all(
    [...new Set([...pecas.map((p) => p.modelo), ...(v.teste ? [v.teste.modelo] : [])])].map((id) =>
      decodificar(id, arte[id]!),
    ),
  )
  sinal.throwIfAborted()
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  const cena = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.1, 180)
  const controles = new OrbitControls(camera, canvas)
  const geos = new Map<string, T.BufferGeometry>()
  let textura: T.CanvasTexture | undefined
  let limpo = false
  const limpar = () => {
    if (limpo) return
    limpo = true
    textura?.dispose()
    observer.disconnect()
    controles.dispose()
    cena.traverse((m) => {
      if (m instanceof T.Mesh || m instanceof T.LineSegments) {
        m.geometry.dispose()
        m.material.dispose()
      }
    })
    renderer.dispose()
  }
  const desenhar = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h || sinal.aborted) return
    if (canvas.width !== w || canvas.height !== h) {
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    renderer.render(cena, camera)
  }
  const observer = new ResizeObserver(desenhar)
  sinal.addEventListener('abort', limpar, { once: true })
  try {
    cena.background = new T.Color(0xbfe8ff)
    const sol = new T.DirectionalLight(0xfff4dc, 2)
    sol.position.set(12, 24, 10)
    cena.add(sol, new T.HemisphereLight(0xffffff, 0xe1f5ff, 1.85))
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
    textura = new T.CanvasTexture(mapa)
    textura.colorSpace = T.SRGBColorSpace
    const terra = new T.Mesh(piso, new T.MeshLambertMaterial({ map: textura }))
    terra.position.set(centro.x, 0, centro.z)
    cena.add(terra)
    for (const { id, indices, rgb, quadros } of modelos) {
      const g = new T.BufferGeometry().setIndex(new T.BufferAttribute(indices, 1))
      g.setAttribute('position', new T.BufferAttribute(quadros[0]!.pos, 3))
      g.setAttribute('normal', new T.BufferAttribute(quadros[0]!.normal, 3))
      g.setAttribute('color', new T.BufferAttribute(rgb, 3))
      geos.set(id, g)
    }
    const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
    const objetos = new Map<string, T.Mesh>()
    for (const p of pecas) {
      const mesh = new T.Mesh(geos.get(p.modelo)!, material)
      mesh.matrixAutoUpdate = false
      mesh.matrix.fromArray(p.matriz)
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
        const pin =
          pinos[i] ??
          new T.Mesh(
            new T.ConeGeometry(0.48, 1.25, 12),
            new T.MeshBasicMaterial({ color: 0xffbd24, depthTest: false }),
          )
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
    controles.addEventListener('change', desenhar)
    observer.observe(canvas)
    if (v.teste) {
      const { percurso } = await import('./percurso')
      const passo = await percurso(centro, alturas[1300]!, v.teste.volumes, sinal)
      const ator = new T.Mesh(geos.get(v.teste.modelo)!, material)
      const altura = modelos.find((m) => m.id === v.teste!.modelo)!.d[1]!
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
        controles.update()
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
    }
    let destaque: T.BoxHelper | undefined
    return (
      movimentos: Record<string, { x: number; z: number }>,
      id?: string,
      pontos = v.pontos,
    ) => {
      marcar(pontos)
      for (const p of pecas) {
        const m = objetos.get(p.id)!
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
      }
      cena.updateMatrixWorld(true)
      if (destaque) {
        cena.remove(destaque)
        destaque.geometry.dispose()
        destaque.material.dispose()
        destaque = undefined
      }
      if (id && objetos.has(id)) {
        destaque = new T.BoxHelper(objetos.get(id)!, 0xff8b00)
        cena.add(destaque)
      }
      desenhar()
    }
  } catch (e) {
    limpar()
    throw e
  }
}
