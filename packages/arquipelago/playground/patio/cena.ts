import R from '@dimforge/rapier3d-compat'
import type { Peca } from '@sistemazero/arquipelago-contracts/patio/planta'
import { ativa, eixos, type Sentido } from '@sistemazero/arquipelago-contracts/patio/regras'
import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { vestirAvatar, vestirReserva } from '../../src/aventura/avatar'
import { bracoCamera } from '../../src/aventura/fisica/camera'
import type { Pose } from '../../src/aventura/simulacao'
import type { Controlador } from './controlador'
import { alto, centro, fundo, largura, piso, unidade } from './recinto'
import { visibilidade } from './visibilidade'

async function personagem(signal: AbortSignal) {
  if (document.body.dataset.pack === 'true')
    return vestirAvatar(
      {
        slots: {
          cabelo: 'cabelo_cacheado_curto_pacote',
          calca: 'calca_azul_clara_pacote',
          calcado: 'calcado_tenis_vermelho_pacote',
          costas: 'costas_mochila_bolso',
          roupa_cima: 'roupa_cima_camiseta_amarela_gola_v_pacote',
        },
      },
      signal,
    )
  return vestirReserva(await (await fetch('/patio-do-sol/reserva', { signal })).text(), signal)
}
const nomes = [
  'plataforma_friso_7x7',
  'muro_friso_7m',
  'bloco_01_pacote',
  'placa_pressao',
  'cerca_bambu_3_5m',
] as const
async function biblioteca() {
  const lib = new Map<string, T.Group>()
  if (document.body.dataset.arte === 'true') {
    const loader = new GLTFLoader()
    await Promise.all(
      nomes.map(async (id) => {
        const { scene } = await loader.loadAsync(`/patio-do-sol/${id}.glb`)
        const limites = new T.Box3().setFromObject(scene)
        const tamanho = limites.getSize(new T.Vector3())
        scene.position.sub(limites.getCenter(new T.Vector3()))
        const g = new T.Group()
        g.add(scene)
        g.scale.set(1 / tamanho.x, 1 / tamanho.y, 1 / tamanho.z)
        lib.set(id, g)
      }),
    )
  }
  return lib
}
export async function montar(
  c: Controlador,
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  noite: boolean,
) {
  const { r, sala } = c
  const lib = await biblioteca()
  const avatar = await personagem(signal)
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const cena = new T.Scene(),
    cam = new T.PerspectiveCamera(43, 1, 0.05, 120)
  const braco = bracoCamera(R, sala.mundo, sala.avatar.body)
  const luz = new T.DirectionalLight(noite ? 0xa6cbff : 0xffefd3, noite ? 1.2 : 2)
  luz.position.set(-6, 30, 9)
  luz.castShadow = true
  Object.assign(luz.shadow.camera, {
    left: -20,
    right: 20,
    top: 20,
    bottom: -20,
    near: 0.1,
    far: 60,
  })
  luz.shadow.mapSize.set(1024, 1024)
  luz.shadow.normalBias = 0.025
  cena.add(luz, new T.HemisphereLight(noite ? 0x9dbbff : 0xe1faff, 0xffe5bf, noite ? 1 : 1.7))
  const css = getComputedStyle(document.body)
  const cor = (s: string) => css.getPropertyValue(`--kz-${s}`).trim()
  const tinta = (s: string) => new T.MeshStandardMaterial({ color: s, roughness: 0.83 })
  const cores = { s: tinta(cor('amarelo')), a: tinta(cor('azul')), b: tinta(cor('roxo')) }
  const escuro = tinta(cor('noite')),
    branco = tinta('#ffffff'),
    pedra = tinta('#afbfc1'),
    areia = tinta('#ebd6af')
  const cubo = new T.BoxGeometry()
  function malha(geo: T.BufferGeometry, mat: T.Material, x: number, y: number, z: number) {
    const m = new T.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.castShadow = m.receiveShadow = true
    return m
  }
  function modelo(
    id: (typeof nomes)[number],
    w: number,
    h: number,
    d: number,
    mat: T.Material,
    pintar = false,
  ) {
    const g = new T.Group()
    const m = lib.get(id)?.clone() ?? malha(new T.BoxGeometry(), mat, 0, 0, 0)
    m.scale.multiply(new T.Vector3(w, h, d))
    m.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.receiveShadow = o.castShadow = true
        if (pintar) o.material = mat
      }
    })
    g.add(m)
    return g
  }
  // Repetições imóveis compartilham geometria, material e uma chamada por lote.
  const mostrar = visibilidade(cena),
    limites = new Map<T.Matrix4, T.Box3>()
  const lotes = new Map<T.BufferGeometry, { m: T.Mesh; matrizes: T.Matrix4[] }>()
  function fixar(o: T.Object3D, x: number, y: number, z: number, limite?: T.Box3) {
    o.position.set(x, y, z)
    o.updateMatrixWorld()
    o.traverse((m) => {
      if (!(m instanceof T.Mesh)) return
      const lote = lotes.get(m.geometry) ?? { m, matrizes: [] as T.Matrix4[] }
      const matriz = m.matrixWorld.clone()
      if (limite) limites.set(matriz, limite)
      lote.matrizes.push(matriz)
      lotes.set(m.geometry, lote)
    })
  }
  const solo = malha(cubo, tinta('#80ae72'), 0, piso - 0.8, 0)
  solo.scale.set(150, 0.6, 150)
  cena.add(solo)
  const arvore = new T.IcosahedronGeometry(1, 0),
    folhas = tinta('#498e63')
  for (let i = 0; i < 95; i++) {
    const x = ((i * 19) % 43) - 14,
      z = ((i * 13) % 37) - 13
    if (x > -5 && x < r.w * unidade + 4 && z > -5 && z < r.h * unidade + 4) continue
    const m = malha(arvore, folhas, 0, 0, 0)
    m.scale.setScalar(0.55 + (i % 7) * 0.19)
    fixar(m, x, piso - 0.5, z)
  }
  const piso3d = modelo(nomes[0], 2.085, 0.5, 2.085, areia)
  for (const { x, z } of sala.chao) fixar(piso3d, x, piso - 0.25, z)
  for (const { x, z, w, d, h } of sala.muros) {
    const muro = modelo(nomes[1], Math.max(w, d), h, Math.min(w, d), pedra)
    if (w < d) muro.rotation.y = Math.PI / 2
    fixar(
      muro,
      x,
      piso + h / 2,
      z,
      new T.Box3(
        new T.Vector3(x - w / 2, piso, z - d / 2),
        new T.Vector3(x + w / 2, piso + h, z + d / 2),
      ),
    )
  }
  for (const { m, matrizes } of lotes.values()) {
    const lote = new T.InstancedMesh(m.geometry, m.material, matrizes.length)
    matrizes.forEach((mx, i) => {
      lote.setMatrixAt(i, mx)
      const limite = limites.get(mx)
      if (limite) mostrar.registrar(lote, mx, i, limite)
    })
    lote.computeBoundingSphere()
    lote.castShadow = lote.receiveShadow = true
    cena.add(lote)
  }
  function simbolo(k: Peca, inverter = false) {
    const base = cores[k],
      contraste = k === 's' ? escuro : branco
    const g = new T.Group()
    const m = inverter ? base : contraste
    g.add(malha(new T.CylinderGeometry(0.53, 0.53, 0.04, 36), inverter ? contraste : base, 0, 0, 0))
    if (k === 's') {
      g.add(malha(new T.CylinderGeometry(0.21, 0.21, 0.04, 24), m, 0, 0.035, 0))
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4
        const raio = malha(cubo, m, Math.sin(a) * 0.36, 0.04, Math.cos(a) * 0.36)
        raio.scale.set(0.065, 0.04, 0.16)
        raio.rotation.y = a
        g.add(raio)
      }
    } else g.add(malha(new T.CylinderGeometry(0.42, 0.42, 0.04, k === 'a' ? 4 : 3), m, 0, 0.035, 0))
    return g
  }
  const alvo = centro(r, r.alvo),
    sol = simbolo('s', true)
  sol.scale.setScalar(1.6)
  sol.position.set(alvo.x, piso + 0.04, alvo.z)
  cena.add(sol)
  const caixas = Array.from(sala.blocos, ([k, col]) => {
    const caixa = modelo(nomes[2], largura, alto, fundo, cores[k], true)
    const marca = simbolo(k)
    marca.position.y = alto / 2 + 0.02
    caixa.add(marca)
    cena.add(caixa)
    return { col, caixa }
  })
  const placas = r.travas.map((t) => {
    const { x, z } = centro(r, t.placa)
    const placa = modelo(nomes[3], 1.7, 0.105, 1.7, escuro, true)
    const marca = simbolo(t.peca)
    marca.scale.setScalar(1.26)
    marca.position.y = 0.08
    placa.add(marca)
    placa.position.set(x, piso, z)
    cena.add(placa)
    return placa
  })
  const grades = [...sala.grades, sala.saida].map(({ x, z, w, d, h, col }, i) => {
    const grade = new T.Group()
    for (const lado of [-1, 1]) {
      const faixa = modelo(nomes[4], unidade, h / 2, 0.32, pedra)
      faixa.position.y = (lado * h) / 4
      grade.add(faixa)
    }
    const t = r.travas[i]
    const marca = simbolo(t?.peca ?? 's', !t)
    marca.position.y = h / 2 + 0.04
    marca.scale.setScalar(0.85)
    if (r.nivel === 4 && t) marca.position.z = 0.35
    if (t) {
      if (w < d) marca.rotation.y = -Math.PI / 2
      grade.add(marca)
    } else {
      const seta = new T.Group()
      const ponta = malha(new T.CylinderGeometry(0.46, 0.46, 0.05, 3), branco, 0, 0.04, 0)
      seta.add(
        malha(new T.CylinderGeometry(0.54, 0.54, 0.04, 28), tinta(cor('verde')), 0, 0, 0),
        ponta,
      )
      seta.position.y = h / 2 + 0.035
      seta.rotation.y = (w < d ? x : z) < 0 ? Math.PI : 0
      grade.add(seta)
    }
    if (w < d) grade.rotation.y = Math.PI / 2
    grade.position.set(x, piso + h / 2, z)
    cena.add(grade)
    return { grade, col }
  })
  const pista = new T.Group()
  for (let i = 0; i < 12; i++) {
    const arco = malha(
      new T.RingGeometry(0.55, 0.7, 8, 1, (i * Math.PI) / 6, 0.33),
      cores.a,
      0,
      0,
      0,
    )
    arco.rotation.x = -Math.PI / 2
    pista.add(arco)
  }
  pista.visible = false
  cena.add(pista, avatar.grupo)
  const seta = new T.ArrowHelper(
    new T.Vector3(0, 0, 1),
    new T.Vector3(),
    1.1,
    cores.a.color,
    0.47,
    0.48,
  )
  seta.visible = false
  const pontos = Array.from({ length: r.w * r.h }, () => {
    const m = malha(new T.CylinderGeometry(0.14, 0.14, 0.05, 12), cores.a, 0, 0, 0)
    m.visible = false
    cena.add(m)
    return m
  })
  cena.add(seta)
  const esquerda = new T.Vector3(),
    direita = new T.Vector3()
  const meioX = ((r.w - 1) * unidade) / 2,
    meioZ = ((r.h - 1) * unidade) / 2
  const orientacao = new T.Quaternion()
  const alvoCam = new T.Vector3(),
    raio = new T.Raycaster(),
    chao = new T.Plane(new T.Vector3(0, 1, 0), -piso)
  let zoom = 1,
    inclinacao = r.nivel === 4 ? 0.22 : 0.36
  function tamanho() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    cam.aspect = w / h
    cam.updateProjectionMatrix()
  }
  const observar = new ResizeObserver(tamanho)
  observar.observe(canvas)
  tamanho()
  function desenhar(u: Pose, dt: number) {
    for (const { col, caixa } of caixas) caixa.position.copy(col.translation())
    for (const { col, grade } of grades) grade.visible = col.isEnabled()
    placas.forEach((m, i) => {
      m.position.y = piso + (ativa(r.travas[i]!, c.estado) ? -0.105 : 0)
    })
    avatar.grupo.position.set(u.x, u.y, u.z)
    avatar.grupo.rotation.y = u.angle
    avatar.animar(
      Math.hypot(c.mov.velocity.x, c.mov.velocity.z) > 0.1,
      c.ambiente.correr(),
      !c.mov.onGround,
      dt,
    )
    const empurrado = c.movendo?.translation()
    if (empurrado && c.mov.onGround) {
      const dx = empurrado.x - u.x,
        dz = empurrado.z - u.z
      const dist = Math.hypot(dx, dz)
      if (dist < 1.5 && Math.sin(u.angle) * dx + Math.cos(u.angle) * dz > 0.76 * dist) {
        const nx = Math.sign(dx) * Math.max(0, Math.abs(dx) - largura / 2),
          nz = Math.sign(dz) * Math.max(0, Math.abs(dz) - fundo / 2)
        const contato = (v: T.Vector3, lado: number) =>
          v.set(u.x + nx + (lado * dz) / dist, piso + alto - 0.04, u.z + nz - (lado * dx) / dist)
        avatar.maos.segurar(contato(esquerda, 0.16), contato(direita, -0.16))
      }
    }
    const a = c.mov.yaw
    const h = Math.max(r.h * 3.6, (r.w * 3.5) / cam.aspect) * zoom
    alvoCam.set(meioX * 0.72 + u.x * 0.28, piso + 0.65, meioZ * 0.72 + u.z * 0.28)
    cam.position.set(
      alvoCam.x + Math.sin(a) * h * inclinacao,
      piso + h,
      alvoCam.z + Math.cos(a) * h * inclinacao,
    )
    cam.lookAt(alvoCam)
    // Na ilha o braço olha para a cápsula ao encurtar. Aqui o alvo inclui o
    // recinto. Preservar a direção escolhida mesmo durante o retorno do braço.
    orientacao.copy(cam.quaternion)
    braco.ajustar(cam, u, 2.7, dt)
    cam.quaternion.copy(orientacao)
    mostrar.ajustar(cam, alvoCam.set(u.x, u.y + 0.55, u.z), dt)
    renderer.render(cena, cam)
  }
  return {
    desenhar,
    renderer,
    cam,
    girar(x: number, y: number) {
      c.mov.yaw -= x * 0.006
      inclinacao = T.MathUtils.clamp(inclinacao + y * 0.004, 0.08, 0.85)
    },
    aproximar(delta: number) {
      zoom = T.MathUtils.clamp(zoom + delta, 0.45, 1.35)
    },
    indicar(casa?: number, d?: Sentido, caminho: number[] = []) {
      pontos.forEach((m, i) => {
        const c = caminho[i]
        m.visible = c !== undefined && c !== casa
        if (c !== undefined) {
          const p = centro(r, c)
          m.position.set(p.x, piso + 0.16, p.z)
        }
      })
      seta.visible = !!d
      if (d && casa !== undefined) {
        const [x, z] = eixos[d],
          p = centro(r, casa)
        seta.position.set(p.x, piso + 0.24, p.z)
        seta.setDirection(new T.Vector3(x, 0, z))
      }
      pista.visible = casa !== undefined
      if (casa !== undefined) {
        const p = centro(r, casa)
        pista.position.set(p.x, piso + 0.16, p.z)
      }
    },
    caminhar(x: number, y: number) {
      const box = canvas.getBoundingClientRect()
      raio.setFromCamera(
        new T.Vector2(((x - box.left) / box.width) * 2 - 1, 1 - ((y - box.top) / box.height) * 2),
        cam,
      )
      const ponto = raio.ray.intersectPlane(chao, new T.Vector3())
      if (ponto) c.mov.goal = { path: [ponto], best: Infinity, stall: 0 }
    },
    soltar() {
      observar.disconnect()
      cena.remove(avatar.grupo)
      avatar.soltar()
      const recursos = new Set<{ dispose(): void }>()
      function incluir(o: T.Object3D) {
        if (o instanceof T.InstancedMesh) recursos.add(o)
        if (o instanceof T.Mesh) {
          recursos.add(o.geometry)
          for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
            recursos.add(mat)
            for (const t of Object.values(mat)) if (t instanceof T.Texture) recursos.add(t)
          }
        }
      }
      cena.traverse(incluir)
      for (const m of lib.values()) m.traverse(incluir)
      for (const recurso of recursos) recurso.dispose()
      luz.dispose()
      renderer.dispose()
    },
  }
}
