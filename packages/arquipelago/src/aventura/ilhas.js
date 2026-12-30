import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {
  centroDoRio,
  dentroDaBoia,
  LAGO,
  leito,
  MAR,
  margemDoLago,
  nivel,
  nomes,
  onda,
  passeio,
  praia,
  rio,
  sobrePassarela,
  trecho,
} from './aguas'
import { projetarAnexo } from './anexos'
import { vestirAvatar } from './avatar'
import { construirParque } from './brinquedos'
import { cameraDoLote, invadeLote, planta } from './cameraDoLote'
import { criarCanoa } from './canoa'
import celebrando from './celebrating.webp'
import { decorarPracas, matizesDaIlha, prepararPracas } from './cenariosMapa'
import { jardins, montarSinais } from './cenariosSinais'
import {
  acessoMovel,
  apoioMovel,
  bracoCamera,
  camada,
  grupo as grupos,
  moverCapsula,
  noChao,
} from './contato'
import { cuidar, folego, lanche, menuCuidados, motivos, moveis } from './cuidados'
import { poseEscorregador } from './escorregador'
import css from './estilos.css' with { type: 'text' }
import { distribuir, montarVasos, painelEstufa, reordenar } from './estufaCasa'
import { avaliarRota, propostas } from './faixas'
import feliz from './happy.webp'
import { historia } from './historia'
import glyphs from './icones.json'
import { inspecao } from './inspecao'
import {
  abrirLivro,
  animais as animal,
  convidar,
  convites,
  cultivar,
  esconderijos,
  filaDeConvidados,
  locaisDosBichos,
  paginas,
  percursos,
  plantas,
  ponteAberta,
  tarefa,
} from './jornada'
import { menuDoLivro } from './livro'
import { carregarLumis } from './lumisDaPraca'
import pacote from './modelos.json' with { type: 'file' }
import * as A from './motor'
import {
  atracoes,
  pontoDeVisita,
  retomarEnigma,
  simbolos,
  testarSequencia,
  visitas,
} from './passeios'
import { saltoNaLona } from './pulaPula'
import { montarRecantos, prepararRecantos } from './recantos'
import { efeitosLocais, liberarCena } from './recursosDaCena'
import { abrirSegundoMapa } from './segundoMapa'
import { controleAnalogico, poseVisual, relogio } from './simulacao'
import { abrirSinais, lugares } from './sinais'
import { montarAgua } from './superficie'
import tela from './tela.html' with { type: 'text' }

const url = (path) => new URL(path, import.meta.url).href
const raw = { happy: url(feliz), celebrating: url(celebrando) }
let rapier
export async function montarIlhas(el, perfil) {
  const { signal, faixa } = perfil
  const proposta = propostas[faixa],
    band = proposta.tamanho
  const raiz = el.shadowRoot ?? el.attachShadow({ mode: 'open' })
  const estilo = document.createElement('style')
  estilo.textContent = css
  const template = document.createElement('template')
  template.innerHTML = tela
  raiz.append(estilo, template.content)
  const container = raiz.querySelector('.mundo')
  const ouvir = (alvo, nome, acao) => alvo.addEventListener(nome, acao, { signal })
  const $ = (s) => raiz.querySelector(s),
    V = T.Vector3,
    { sin, cos, PI, hypot, max, min, abs, atan2 } = Math,
    TAU = PI * 2,
    clamp = (v, l, h) => max(l, min(h, v)),
    mix = (a, b, t) => a + (b - a) * t,
    smooth = (t) => {
      const n = clamp(t, 0, 1)
      return n * n * (3 - 2 * n)
    }
  const flats = []
  let seed = 724298
  function rnd() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const pick = (a) => a[Math.floor(rnd() * a.length)],
    between = (a, b) => mix(a, b, rnd())
  const files = {},
    mapImages = [],
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(47, 1, 0.09, 480),
    caster = new T.Raycaster()
  let questCam = new T.OrthographicCamera(-30, 30, 30, -30, 0.1, 160),
    renderer,
    world,
    body,
    controller,
    sun,
    aguas,
    sky,
    hero,
    capi,
    pup,
    shadow,
    ground = [],
    statics = [],
    solids = [],
    homeSolids = [],
    worldItems = [],
    pals = [],
    batch = {},
    near = [],
    time = 0,
    loaded = false,
    camDirty = true
  const bridge = A.conexaoDaIlha('bosque'),
    bz = bridge.origem.z,
    ez = bridge.destino.z,
    geo = A.ARQUIPELAGO.slice(0, 2)
  const apoio = apoioMovel(),
    efeitos = efeitosLocais(signal)
  const sim = relogio(),
    pose = poseVisual(),
    controle = controleAnalogico()
  let braco,
    deslocando = false
  function sincronizar() {
    sim.pausar()
    pose.reset()
    braco?.reset()
    apoio.reset()
    deslocando = false
  }
  function integrar(dt) {
    pose.antes(user)
    const x = user.x,
      z = user.z
    const inicio = painel ? performance.now() : 0,
      pulo = tapJump
    const antes = molhado
    physics(dt)
    efeitos.tocar(hypot(user.x - x, user.z - z), onGround, molhado, antes !== molhado)
    painel?.passo(
      inicio,
      user,
      velocity,
      io,
      [joy[0] + controle.x, joy[1] + controle.z],
      pulo,
      yaw,
      onGround,
    )
    pose.depois(user)
    deslocando = hypot(user.x - x, user.z - z) / dt > (deslocando ? 0.055 : 0.14)
  }
  let user = { x: -5.65, y: 0, z: 47, angle: 0.27, vy: 0 },
    yaw = -0.22,
    pitch = 0.39,
    zoom = 9,
    lookDir = new V(),
    io = {},
    goal = null,
    tapJump = false,
    velocity = { x: 0, z: 0 },
    jump = A.criarPulo(),
    onGround = true,
    alpha = 0
  const island = (z = user.z) => (z < -323 ? 1 : 0),
    offset = (i) => (i ? -700 : 0),
    lotX = -11,
    lotZ = (i) => (i ? -650 : 40)
  function terrain(x, z) {
    if (z < bz && z > ez && abs(x) < 2.61 && ponteAberta(g))
      return mix(bridge.origem.y, bridge.destino.y, (bz - z) / bridge.comprimento) + 0.09
    return land(x, z)
  }
  function land(x, z) {
    let i = island(z),
      v = z - offset(i),
      h = A.alturaDoTerritorio(geo[i], x, v)
    if (abs(x) < 56 && abs(v - 36) < 70)
      h = mix(i ? 19 : 6.2, h, smooth(max((abs(x) - 33) / 22, (abs(v - 36) - 40) / 28)))
    if (i && abs(x - 10) < 36 && abs(v + 10) < 38)
      h = mix(19, h, smooth(max((abs(x - 10) - 20) / 16, (abs(v + 10) - 21) / 17)))
    for (const f of flats) {
      if (f.i !== i || abs(x - f.x) > f.r + 8 || abs(v - f.z) > f.r + 8) continue
      const d = hypot(x - f.x, v - f.z)
      h = mix(f.h, h, smooth((d - f.r) / 8))
    }
    if (!i) {
      const borda = max(abs(x - 72) - 38, abs(z - 19) - 39)
      if (borda < 6) h = mix(6.2, h, smooth(borda / 6))
    }
    if (i) {
      const r = hypot((x + 92) * 0.78, v + 62)
      h = mix(14, h, smooth((r - 25) / 15))
    }
    return leito(x, z, h)
  }
  function bytes(s) {
    const b = atob(s),
      a = new Uint8Array(b.length)
    for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i)
    return a
  }
  async function unpack() {
    const resposta = await fetch(url(pacote), { signal })
    if (!resposta.ok) throw Error('Modelos indisponíveis')
    const model = await resposta.json()
    await Promise.all(
      Object.entries(model).map(async ([id, s]) => {
        const buf = await new Response(
          new Blob([bytes(s)]).stream().pipeThrough(new DecompressionStream('gzip')),
        ).json()
        const d = buf.d,
          n = max(...d),
          rgb = Float32Array.from(bytes(buf.c), (c) => (c / 255) ** 2.2),
          index =
            rgb.length > 196605
              ? new Uint32Array(bytes(buf.i).buffer)
              : new Uint16Array(bytes(buf.i).buffer)
        if (signal.aborted) return
        if (
          d.length !== 3 ||
          d.some((v) => !Number.isFinite(v) || v < 0) ||
          !(d[1] > 0) ||
          !buf.v.length ||
          index.length % 3 ||
          index.some((i) => i >= rgb.length / 3)
        )
          throw Error('Modelo 3D inválido • ' + id)
        const frames = buf.v.map((v, j) => {
          const a = Float32Array.from(
              new Int16Array(bytes(v).buffer),
              (q, k) => (q * n) / 39000 + (k % 3 === 1 ? d[1] / 2 : 0),
            ),
            b = Float32Array.from(new Int8Array(bytes(buf.n[j]).buffer), (q) => q / 127),
            geom = new T.BufferGeometry()
          if (a.length !== rgb.length || a.length !== b.length || a.length % 3)
            throw Error('Geometria incompatível • ' + id)
          geom.setAttribute('position', new T.BufferAttribute(a, 3))
          geom.setAttribute('color', new T.BufferAttribute(rgb, 3))
          geom.setAttribute('normal', new T.BufferAttribute(b, 3))
          geom.setIndex(new T.BufferAttribute(index, 1))
          return geom
        })
        files[id] = { d, frames }
      }),
    )
  }
  const common = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    boxGeo = new T.BoxGeometry(),
    paints = {}
  function paint(c) {
    paints[c] ??= new T.MeshLambertMaterial({ color: c })
    return paints[c]
  }
  function mesh(geo, mat, x, y, z, parent = scene) {
    const o = new T.Mesh(geo, mat)
    o.position.set(x, y, z)
    o.castShadow = o.receiveShadow = true
    parent.add(o)
    return o
  }
  function cube(parent, x, y, z, w, h, d, col, angle = 0) {
    const o = mesh(boxGeo, paint(col), x, y, z, parent)
    o.scale.set(w, h, d)
    o.rotation.y = angle
    return o
  }
  function shape(id, x, y, z, h, dir = 0, parent = scene) {
    const f = files[id],
      o = mesh(f.frames[0], common, x, y, z, parent)
    o.scale.setScalar(h / f.d[1])
    o.rotation.y = dir
    o.name = id
    return o
  }
  function actor(id, h) {
    const o = shape(id, 0, 0, 0, h)
    o.frustumCulled = false
    return o
  }
  let personalizado = null,
    ultimoQuadro = 0
  function stepAnim(o, moving) {
    if (personalizado && o === hero) {
      personalizado.animar(
        moving,
        correr(),
        !onGround && !ride,
        min(0.1, time - ultimoQuadro),
        poseDoPasseio(),
      )
      ultimoQuadro = time
      return
    }
    o.geometry = files[o.name].frames[moving ? (Math.floor(time * 11) % 8) + 1 : 0]
  }
  function solid(
    x,
    z,
    w,
    d,
    ang = 0,
    home = false,
    base = land(x, z),
    height = 6,
    circular = false,
  ) {
    const c = (
      circular
        ? R.ColliderDesc.cylinder(height / 2, w / 2)
        : R.ColliderDesc.cuboid(w / 2, height / 2, d / 2)
    )
      .setTranslation(x, base + height / 2 - 0.08, z)
      .setRotation({ x: 0, y: sin(ang / 2), z: 0, w: cos(ang / 2) })
    c.setCollisionGroups(grupos(home ? camada.casa : camada.mundo))
    const hit = world.createCollider(c)
    const dados = { x, z, w, d, ang, hit, base, height, circular }
    hit.funcao = home ? 'morada' : 'sólido'
    hit.moverPara = (pos) => {
      dados.x = pos.x
      dados.z = pos.z
      dados.base = pos.y - height / 2 + 0.08
      hit.funcao = 'apoio'
      hit.setTranslation(pos)
      hit.setCollisionGroups(grupos(camada.apoio))
    }
    ;(home ? homeSolids : solids).push(dados)
    return hit
  }
  const mtx = new T.Object3D()
  function put(id, x, z, h, a = 0, block = 0, off = 0, idist = 0) {
    const f = files[id],
      k = h / f.d[1],
      y = land(x, z) + off,
      w = f.d[0] * k,
      d = f.d[2] * k
    mtx.position.set(x, y, z)
    mtx.scale.setScalar(k)
    mtx.rotation.set(0, a, 0)
    mtx.updateMatrix()
    const item = {
      id,
      x,
      y,
      z,
      h,
      w,
      d,
      copa: ['tree', 'oak', 'pine', 'pine2', 'palm', 'sakura', 'orchard', 'bush'].includes(id),
      m: mtx.matrix.clone(),
      dist: idist || clamp(max(h, w) * 8, 12, 136),
      visible: true,
    }
    const lz = z - lotZ(island(z))
    if (abs(x - lotX) < 16 && lz > -16 && lz < 12) return item
    if (
      [
        'tree',
        'oak',
        'orchard',
        'sakura',
        'pine',
        'pine2',
        'palm',
        'bush',
        'rock',
        'pink',
        'red',
        'flowers',
        'post',
        'fence',
        'stone',
      ].includes(id) &&
      invadeLote(x - lotX, lz, w, d, a, 0.16)
    )
      return item
    if (!block && h > 0.45) {
      block =
        {
          tree: 0.14,
          oak: 0.14,
          pine: 0.17,
          pine2: 0.17,
          palm: 0.12,
          sakura: 0.13,
          orchard: 0.14,
          bench: 0.72,
          lamp: 0.13,
          rock: 0.52,
          fence: 0.82,
        }[id] ?? 0
    }
    if (!block && h > 0.24 && ['post', 'seat', 'stone', 'flag2', 'umb', 'parasol'].includes(id))
      block = id === 'seat' ? 0.76 : id === 'stone' ? 0.53 : 0.16
    if (id === 'arch') {
      // Intervalos medidos na malha do arco, preservando o vão central.
      for (const lado of [-1, 1]) {
        item.collider = solid(
          x + lado * w * 0.375 * cos(a),
          z - lado * w * 0.375 * sin(a),
          0.22 * w,
          0.82 * d,
          a,
          false,
          y,
          0.74 * h,
        )
      }
      solid(x, z, 0.84 * w, 0.72 * d, a, false, y + 0.71 * h, h * 0.29)
    } else if (block)
      item.collider = solid(
        x,
        z,
        max(0.23, block * w),
        max(0.23, block * d),
        a,
        false,
        y,
        max(0.42, h),
      )
    item.funcao = item.collider ? 'sólido' : 'decoração'
    batch[id] ??= { items: [] }
    batch[id].items.push(item)
    if (h > 1.6 && y > 0) shadows.push([x, z, min(w, d) * 0.56])
    return item
  }
  const shadows = []
  function makeBatches() {
    for (const [id, b] of Object.entries(batch)) {
      const m = new T.InstancedMesh(files[id].frames[0], common, b.items.length)
      b.mesh = m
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
  let ultimoEnquadramento = ''
  function updateBatches(cam) {
    const enquadramento =
      projetos?.ocupado && !projetos?.correndo
        ? [projetos.atual, cam.position.x, cam.position.y, cam.position.z].join('/')
        : ''
    if (ultimoEnquadramento !== enquadramento) {
      camDirty = true
      ultimoEnquadramento = enquadramento
    }
    if (
      !camDirty &&
      abs(user.x - lastX) + abs(user.z - lastZ) < 0.65 &&
      abs(yaw - lastAngle) < 0.11
    )
      return
    lastX = user.x
    lastZ = user.z
    lastAngle = yaw
    camDirty = false
    cam.updateMatrixWorld()
    view.setFromProjectionMatrix(
      projecao.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    )
    for (const [id, b] of Object.entries(batch)) {
      if (b.troncos) b.troncos.count = 0
      let m = b.mesh,
        n = 0,
        nearest = 99999
      for (const a of b.items) {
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
        sphere.radius = max(a.w, a.h, a.d) * 0.8 + 1.9
        if (d > 380 && !view.intersectsSphere(sphere)) continue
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
            if (a.collider && b.troncos) b.troncos.setMatrixAt(b.troncos.count++, a.m)
            continue
          }
        }
        nearest = min(nearest, d)
        m.setMatrixAt(n++, a.m)
      }
      if (b.troncos) {
        b.troncos.visible = b.troncos.count > 0
        if (b.troncos.visible) b.troncos.instanceMatrix.needsUpdate = true
      }
      m.castShadow = nearest < 940
      m.count = n
      m.visible = !!n
      m.instanceMatrix.needsUpdate = true
    }
  }
  let painel,
    perdido = false,
    qualidade = 1
  const perfis = [
    { nome: 'Econômico', dpr: 1, movel: 0.95, sombra: 500, detalhe: 0.81, gotas: 12 },
    { nome: 'Equilibrado', dpr: 1.6, movel: 1.25, sombra: 180, detalhe: 1, gotas: 22 },
    { nome: 'Alto', dpr: 2, movel: 1.6, sombra: 85, detalhe: 1.22, gotas: 28 },
  ]
  const limite = () =>
    min(
      matchMedia('(pointer: coarse)').matches ? perfis[qualidade].movel : perfis[qualidade].dpr,
      devicePixelRatio,
    )
  const ambiente = new T.HemisphereLight(0xfffbf9, 0xffe7de, 1.54)
  function setup() {
    renderer = new T.WebGLRenderer({
      antialias: true,
      canvas: $('#view'),
      powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(limite())
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.shadowMap.autoUpdate = false
    scene.background = new T.Color(0x91deff)
    scene.fog = new T.FogExp2(0xbeeafa, 0.0103)
    scene.add(ambiente)
    sun = new T.DirectionalLight(0xfff4d5, 2.28)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    Object.assign(sun.shadow.camera, {
      left: -26,
      right: 26,
      top: 26,
      bottom: -26,
      near: 0.5,
      far: 122,
    })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.normalBias = 0.034
    sun.shadow.bias = -0.00026
    sun.shadow.radius = 2
    scene.add(sun, sun.target)
    sky = mesh(
      new T.SphereGeometry(362, 36, 24),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        vertexShader:
          'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec3 w;void main(){float h=normalize(w).y;gl_FragColor=vec4(mix(vec3(.83,.958,1.),vec3(.19,.704,.994),smoothstep(-.08,.42,h)),1.);}',
      }),
      0,
      0,
      0,
    )
    sky.castShadow = false
    const clouds = new T.InstancedMesh(
      new T.SphereGeometry(1, 9, 7),
      new T.MeshBasicMaterial({ color: 0xfffcf4, fog: false }),
      120,
    )
    sky.add(clouds)
    for (let k = 0; k < 24; k++) {
      const a = (k * TAU) / 24,
        y = between(24, 84)
      for (let j = 0; j < 5; j++) {
        const s = between(5, 12)
        mtx.position.set(
          cos(a) * 235 + between(-16, 16),
          y + s * 0.34,
          sin(a) * 235 + between(-13, 13),
        )
        mtx.rotation.set(0, 0, 0)
        mtx.scale.set(s * 1.8, s * 0.85, s * 1.5)
        mtx.updateMatrix()
        clouds.setMatrixAt(k * 5 + j, mtx.matrix)
      }
    }
    // Preserva a sequência de decoração das ilhas após trocar a textura procedural do mar.
    for (let k = 0; k < 1250; k++) rnd()
    world = new R.World({ x: 0, y: -A.MUNDO.gravidade, z: 0 })
    controller = world.createCharacterController(A.CORPO.folga)
    controller.setMaxSlopeClimbAngle((A.MUNDO.sobeAte * PI) / 180)
    controller.enableAutostep(A.MUNDO.degrau, 0.16, false)
    controller.enableSnapToGround(0.26)
    body = world.createCollider(
      R.ColliderDesc.capsule(A.CORPO.meiaAltura, A.CORPO.raio).setCollisionGroups(
        grupos(camada.corpo),
      ),
    )
    braco = bracoCamera(R, world, body)
    const texture = document.createElement('canvas')
    texture.width = texture.height = 128
    const pen = texture.getContext('2d'),
      gradient = pen.createRadialGradient(64, 64, 0, 64, 64, 64)
    gradient.addColorStop(0, '#562d12a6')
    gradient.addColorStop(0.54, '#47281866')
    gradient.addColorStop(1, '#48200200')
    pen.fillStyle = gradient
    pen.fillRect(0, 0, 128, 128)
    shadow = mesh(
      new T.PlaneGeometry(1.58, 1.18),
      new T.MeshBasicMaterial({
        map: new T.CanvasTexture(texture),
        transparent: true,
        depthWrite: false,
      }),
      0,
      0,
      0,
    )
    shadow.castShadow = false
    shadow.rotation.x = -PI / 2
    hero = actor('hero', 1.62)
    vestirAvatar(perfil.avatar, signal)
      .then((avatar) => {
        if (signal.aborted) return
        personalizado = avatar
        hero.removeFromParent()
        hero = avatar.grupo
        hero.visible = !editing
        scene.add(hero)
        camDirty = true
      })
      .catch((e) => {
        if (!signal.aborted) perfil.falhaAvatar(e)
      })
    capi = actor('capi', 1.67)
    pup = actor('dog', 0.8)
  }

  function onDeck(x, z) {
    return ponteAberta(g) && z < bz && z > ez && abs(x) <= 2.17
  }
  function dry(x, z) {
    if (z < bz && z > ez && abs(x) < 2.61 && ponteAberta(g)) return onDeck(x, z)
    return land(x, z) > nivel(x, z) + 0.16
  }
  function permitido(x, z) {
    if (z < bz && z > ez && abs(x) < 2.61) return onDeck(x, z) && user.y > 1
    return dentroDaBoia(x, z, island()) || onDeck(x, z)
  }
  function irNaAgua(x, z) {
    goal = { path: [{ x, z }], best: Infinity, stall: 0 }
    marcarDestino(x, z)
    camDirty = true
  }
  function obstacles(x, z, r, caminhada = false) {
    return [...solids, ...buildings.flatMap((h) => h.colliders)]
      .filter(
        (a) =>
          (!caminhada || a.hit !== aguas.piso) &&
          abs(x - a.x) < r + a.w + a.d &&
          abs(z - a.z) < r + a.d + a.w &&
          a.hit.isEnabled() &&
          (!caminhada ||
            (a.base < land(a.x, a.z) + 1.64 && a.base + a.height > land(a.x, a.z) + 0.22)),
      )
      .map((a) => ({ ...a, s: sin(a.ang), c: cos(a.ang) }))
  }
  function openAt(x, z, list, pad = A.CORPO.raio + 0.1) {
    return (
      (dry(x, z) || sobrePassarela(x, z, -pad)) &&
      !list.some((b) => {
        const dx = x - b.x,
          dz = z - b.z
        if (b.circular) return dx * dx + dz * dz < (b.w * 0.5 + pad) ** 2
        return (
          abs(dx * b.c - dz * b.s) < b.w * 0.5 + pad && abs(dx * b.s + dz * b.c) < b.d * 0.5 + pad
        )
      })
    )
  }
  function nearestDry(x, z, list, r = 7) {
    if (openAt(x, z, list)) return { x, z }
    for (let j = 0.4; j <= r; j += 0.4)
      for (let k = 0; k < TAU; k += 0.32 / j) {
        const a = x + j * sin(k),
          b = z + j * cos(k)
        if (openAt(a, b, list)) return { x: a, z: b }
      }
  }
  function safeLanding() {
    if (!ponteAberta(g) && island()) {
      place(11, 30, 0.18)
      return
    }
    const p = nearestDry(user.x, user.z, obstacles(user.x, user.z, 22), 20)
    if (!p) place(11, 30, 0.18)
    else if (p.x !== user.x || p.z !== user.z) place(p.x, p.z, yaw)
  }
  let beacon
  function pointWalk() {
    if (naTorre) {
      const ponto = caster.ray.intersectPlane(
        new T.Plane(new V(0, 1, 0), -parque.piso - 9.06),
        new V(),
      )
      if (ponto)
        goal = {
          path: [{ x: clamp(ponto.x, 100.6, 123.4), z: clamp(ponto.z, -109.88, -106.12) }],
          best: Infinity,
          stall: 0,
        }
      return
    }
    let a = caster.intersectObjects(ground, false).find((r) => r.point.y > 0.1)?.point
    if (ponteAberta(g)) {
      const slope = (bridge.origem.y - bridge.destino.y) / (bz - ez)
      const q = caster.ray.intersectPlane(
        new T.Plane(new V(0, 1, -slope), slope * bz - bridge.origem.y - 0.09),
        new V(),
      )
      if (q && onDeck(q.x, q.z) && (!a || q.distanceTo(cam.position) < a.distanceTo(cam.position)))
        a = q
    }
    if (user.y > 3.5) {
      const p = caster.ray.intersectPlane(new T.Plane(new V(0, 1, 0), -rio.altura), new V())
      if (
        p &&
        sobrePassarela(p.x, p.z) &&
        (!a || p.distanceTo(cam.position) < a.distanceTo(cam.position))
      )
        return routeTo(p.x, p.z)
    }
    for (const altura of [LAGO, MAR]) {
      const p = caster.ray.intersectPlane(new T.Plane(new V(0, 1, 0), -altura), new V())
      if (
        p &&
        nivel(p.x, p.z) === altura &&
        land(p.x, p.z) < altura &&
        permitido(p.x, p.z) &&
        (!a || p.distanceTo(cam.position) < a.distanceTo(cam.position)) &&
        hypot(p.x - user.x, p.z - user.z) < 65
      )
        return irNaAgua(p.x, p.z)
    }
    if (molhado && a && permitido(a.x, a.z) && hypot(a.x - user.x, a.z - user.z) < 65)
      return irNaAgua(a.x, a.z)
    if (!a || !dry(a.x, a.z)) {
      goal = null
      camDirty = true
      return toast('Toque perto de você para andar ou nadar.')
    }
    routeTo(a.x, a.z)
  }
  function routeTo(x, z) {
    goal = null
    camDirty = true
    const dist = hypot(user.x - x, user.z - z)
    if (dist > 100) return toast('Escolha um ponto mais perto ou use o mapa.')
    const list = obstacles(user.x, user.z, dist + 18, true),
      end = nearestDry(x, z, list, 3)
    if (!end) return toast('Toque num lugar livre ao lado.')
    function straight(p, q) {
      const n = Math.ceil(hypot(p.x - q.x, p.z - q.z) / 0.25)
      for (let j = 1; j <= n; j++)
        if (!openAt(mix(p.x, q.x, j / n), mix(p.z, q.z, j / n), list)) return false
      return true
    }
    const path = [end]
    if (!straight(user, end)) {
      const queue = [],
        seen = new Map(),
        step = 0.55
      function add(i, j, prev, d) {
        const k = i + 1024 * j
        if (seen.has(k) && seen.get(k) <= d) return
        const x = user.x + i * step,
          z = user.z + j * step
        if (prev && !openAt(x, z, list)) return
        const f = d + hypot(end.x - x, end.z - z) * 1.13,
          node = { x, z, i, j, d, f, prev }
        seen.set(k, d)
        let a = 0,
          b = queue.length
        while (a < b) {
          const n = (a + b) >> 1
          if (queue[n].f > f) a = n + 1
          else b = n
        }
        queue.splice(a, 0, node)
      }
      add(0, 0, null, 0)
      let ok = false
      for (let l = 0; l < 4300 && queue.length; l++) {
        let p = queue.pop()
        if (hypot(p.x - end.x, p.z - end.z) < 2 && straight(p, end)) {
          while (p.prev) {
            if (!straight(p.prev, path[0])) path.unshift(p)
            p = p.prev
          }
          ok = true
          break
        }
        for (const [a, b] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ])
          add(p.i + a, p.j + b, p, p.d + step)
      }
      if (!ok) return toast('Não encontrei passagem. Tente um ponto mais perto.')
    }
    goal = { ...end, path, best: Infinity, stall: 0 }
    marcarDestino(end.x, end.z)
  }
  function marcarDestino(x, z) {
    if (!beacon) {
      beacon = mesh(
        new T.RingGeometry(0.38, 0.59, 40),
        new T.MeshBasicMaterial({ color: 0xffdc32, side: T.DoubleSide }),
        0,
        0,
        0,
      )
      beacon.rotation.x = -PI / 2
      beacon.castShadow = false
    }
    beacon.position.set(
      x,
      (user.y > 3.5 && sobrePassarela(x, z) ? rio.altura : max(nivel(x, z), terrain(x, z))) + 0.18,
      z,
    )
  }

  // Construção e colisões dos dois lotes
  const area = { x0: -16, x1: 16, z0: -16, z1: 12 },
    baseLot = { ...A.LOTE_DA_CASA_GRANDE, ocupadas: [], area },
    lots = [baseLot, { ...A.loteDaCabana('bosque', area), limites: baseLot.limites }]
  function firstHouse(i) {
    const obra = structuredClone(baseLot.obraInicial)
    if (i) obra.paredes = structuredClone(baseLot.paredesTravadas)
    return {
      obra,
      roof: i ? 1 : 0,
      decor: [
        ['bed', -4, -6, 0],
        ['desk', -0.5, -6.8, 0],
        ['sofa', -3.6, -2, 1],
        ['bear', -1, -1.5, 0],
        ['floorlamp', -5.44, -3.53, 0],
      ],
    }
  }
  const furniture = {
    bed: [1.56, 'Cama'],
    desk: [1.38, 'Mesa'],
    sofa: [1.47, 'Sofá'],
    chair: [1.3, 'Poltrona'],
    bear: [0.86, 'Ursinho'],
    stool: [0.74, 'Banco'],
    floorlamp: [2.04, 'Luminária'],
    pot: [0.94, 'Vaso'],
    flowers: [0.65, 'Floreira'],
    bush: [1.16, 'Arbusto'],
    bench: [1.05, 'Banco'],
    sakura: [6, 'Cerejeira'],
    orchard: [4, 'Laranjeira'],
    post: [2.86, 'Luz'],
    parasol: [3.4, 'Guarda-sol'],
    tent: [2.7, 'Barraca'],
    mush: [1.1, 'Cogumelo'],
    rodaVento: [2.8, 'Cata-vento do Moinho'],
  }
  let buildings = [],
    editing = false,
    editI = 0,
    temp,
    history = [],
    redo = [],
    tool = 'room',
    tab = 0,
    mark = null,
    angle = 0,
    editCam,
    vista = cameraDoLote(),
    visitandoObra = false,
    soLote = false,
    cameraAberta = false,
    previaPlantas = false,
    inside = false,
    layoutGrid,
    ghost
  function consolidate(group) {
    const list = []
    group.updateMatrixWorld(true)
    for (const child of [...group.children]) {
      if (!child.isMesh || child.geometry !== boxGeo) continue
      const geo = boxGeo.clone()
      child.updateMatrix()
      geo.applyMatrix4(child.matrix)
      const rgb = new Float32Array(24 * 3)
      for (let j = 0; j < 24; j++) child.material.color.toArray(rgb, j * 3)
      geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
      list.push(geo)
      group.remove(child)
    }
    if (list.length) {
      const merged = mergeGeometries(list)
      const o = mesh(merged, common, 0, 0, 0, group)
      o.userData.join = true
      for (const x of list) x.dispose()
    }
  }
  const roofs = [
    ['#ef5338', '#ae3223', '#ffe29b'],
    ['#129d99', '#086672', '#fff2c2'],
    ['#9262df', '#653ca1', '#ffe8dd'],
    ['#196bd7', '#10479f', '#f6faff'],
  ]
  function buildHouse(i, design = g.houses[i]) {
    const prev = buildings[i]
    if (prev) {
      scene.remove(prev.group)
      prev.group.traverse((o) => {
        if (o.userData.join) o.geometry.dispose()
      })
      for (const a of prev.colliders) world.removeCollider(a.hit, true)
    }
    const group = new T.Group(),
      upper = new T.Group(),
      lower = new T.Group(),
      ox = lotX,
      oz = lotZ(i),
      h = land(ox, oz) + 0.05,
      obra = design.obra,
      plan = A.planta(obra, lots[i]),
      [tile, dark, wall] = roofs[design.roof],
      wood = '#a45932',
      tan = '#e6984d'
    group.add(upper, lower)
    scene.add(group)
    group.position.set(ox, h, oz)
    homeSolids = []
    const block = (x, z, w, d, angle = 0, height = 3.46) => {
      if (!editing) solid(x + ox, z + oz, w, d, angle, true, h, height)
    }
    function panel(x, y, z, w, dy, d, c, dir = 0, p = lower) {
      return cube(p, x, y, z, w, dy, d, c, dir)
    }
    for (const room of plan.comodos) {
      const colors = {
        tabua: ['#eeb470', '#f5c486'],
        azulejo: ['#b3e6ec', '#e7ffff'],
        ladrilho: ['#faab76', '#ffebd5'],
      }[room.quarto && design.baseFloor ? design.baseFloor : room.piso]
      for (const c of room.celulas)
        panel(c.x + 0.5, 0.01, c.z + 0.5, 1, 0.07, 1, colors[abs(c.x + c.z) % 2])
      const r = A.retanguloDoComodo(room)
      if (!r) {
        for (const c of room.celulas) panel(c.x + 0.5, 3.6, c.z + 0.5, 1, 0.31, 1, tile, 0, upper)
        continue
      }
      const w = r.x1 - r.x0,
        d = r.z1 - r.z0,
        x = (r.x0 + r.x1) / 2,
        z = (r.z0 + r.z1) / 2
      for (const side of [-1, 1]) {
        const slope = Math.atan(0.5),
          o = panel(
            x,
            3.45 + d / 8,
            z + (side * d) / 4,
            w + 0.94,
            0.33,
            (d * 0.5 + 0.85) * 1.12,
            tile,
            0,
            upper,
          )
        o.rotation.x = side * slope
        for (let j = 0; j <= d; j++) {
          const f = j * 0.5 + 0.21
          panel(
            x,
            3.62 + (d / 2 - f) * 0.5,
            z + side * f,
            w + 1,
            0.12,
            0.16,
            j % 2 ? tile : dark,
            0,
            upper,
          )
        }
        panel(x, 3.21, z + side * (d / 2 + 0.58), w + 1.08, 0.24, 0.25, '#fff6d9', 0, upper)
        for (const n of [-1, 1])
          panel(
            x + n * (w / 2 + 0.48),
            3.56 + d / 8,
            z + (side * d) / 4,
            0.24,
            0.32,
            (d * 0.5 + 0.88) * 1.12,
            '#fff0c7',
            0,
            upper,
          ).rotation.x = side * slope
      }
      for (let j = 0; j < d; j++)
        panel(x, 3.51 + j * 0.25, z, w, 0.28, (d - j) * 0.98, wall, 0, upper)
      panel(x, 3.63 + d / 4, z, w + 1.2, 0.4, 0.48, dark, 0, upper)
      if (w >= 8) {
        panel(x - w * 0.26, 3.73 + d / 4, z - 0.9, 1, 0.5 + d * 0.24, 1, wood, 0, upper)
        panel(x - w * 0.26, 4.02 + d * 0.36, z - 0.9, 1.26, 0.38, 1.26, '#ffdcaf', 0, upper)
      }
    }
    for (const k of plan.paredes) {
      const ar = A.arestaDaChave(k),
        zAxis = ar.eixo === 'z',
        x = ar.x + (zAxis ? 0 : 0.5),
        z = ar.z + (zAxis ? 0.5 : 0),
        rot = zAxis ? PI / 2 : 0,
        ap = obra.aberturas[A.aberturaEm(obra, ar)]
      const edge = (v, y, w, t, c, dep = 0.24, part = upper) =>
        panel(x + (zAxis ? 0 : v), y, z + (zAxis ? v : 0), w, t, dep, c, rot, part)
      if (ap?.tipo !== 'porta') {
        edge(0, 0.14, 1, 0.28, ap ? '#4ebbe9' : wood, 0.32, lower)
        edge(0, 0.65, 1, 0.86, wall)
        block(x, z, zAxis ? 0.18 : 1, zAxis ? 1 : 0.18)
        if (!ap) edge(0, 1.84, 1, 1.6, wall)
        else {
          edge(0, 1.81, 1, 1.58, '#52b6df', 0.21)
          edge(0, 1.84, 1, 0.095, '#fffcea', 0.31)
          edge(0, 1.84, 0.09, 1.58, '#fffcea', 0.31)
          edge(0, 1.1, 1, 0.17, wood, 0.54)
          edge(0, 2.62, 1, 0.14, wood, 0.38)
        }
      } else {
        edge(0, 0.04, 1, 0.1, tan, 0.6, lower)
      }
      edge(0, 3, 1, 0.87, wall)
      edge(0, 3.34, 1, 0.18, wood, 0.34)
      if (!ap && (ar.x + ar.z) % 3 === 0) edge(-0.42, 1.75, 0.13, 3.5, tan, 0.29)
    }
    for (const ap of obra.aberturas) {
      const v = ap.eixo === 'z',
        len = A.LARGURA_DA_ABERTURA[ap.tipo],
        door = ap.tipo === 'porta'
      for (const t of [0, len])
        panel(
          ap.x + (v ? 0 : t),
          door ? 1.41 : 1.87,
          ap.z + (v ? t : 0),
          0.22,
          door ? 2.84 : 1.75,
          0.35,
          wood,
          v ? PI / 2 : 0,
          upper,
        )
      if (door)
        panel(
          ap.x + (v ? 0 : len / 2),
          2.73,
          ap.z + (v ? len / 2 : 0),
          len + 0.46,
          0.31,
          0.53,
          wood,
          v ? PI / 2 : 0,
          upper,
        )
    }
    for (const t of obra.cercas)
      for (const a of A.arestasDoTrecho(t)) {
        const v = a.eixo === 'z',
          x = a.x + (v ? 0 : 0.5),
          z = a.z + (v ? 0.5 : 0)
        for (const y of [0.3, 0.7]) panel(x, y, z, 1, 0.17, 0.11, tan, v ? PI / 2 : 0)
        panel(a.x, 0.5, a.z, 0.17, 1, 0.17, wood)
        block(x, z, v ? 0.1 : 1, v ? 1 : 0.1, 0, 1.02)
      }
    for (const c of obra.caminhos) panel(c.x + 0.5, 0.034, c.z + 0.5, 0.98, 0.064, 0.98, '#e1c7a0')
    if (i === 0) panel(2.5, 0.03, 1, 5, 0.08, 2, '#ca8c4c')
    const giram = []
    for (const [idx, [id, x, z, dir]] of design.decor.entries()) {
      const size = furniture[id][0]
      const o = shape(id, x, 0.078, z, size, (dir * PI) / 2, lower),
        d = files[id].d
      const w = (size * d[0]) / d[1],
        l = (size * d[2]) / d[1]
      if (id === 'rodaVento') giram.push([o, dir])
      o.userData.decorIndex = idx
      const f = ['sakura', 'orchard', 'parasol'].includes(id) ? 0.21 : id === 'flowers' ? 0.7 : 0.88
      block(x, z, max(0.2, w * f), max(0.2, l * f), (dir * PI) / 2, size + 0.12)
    }
    for (const [o] of giram) group.add(o)
    consolidate(lower)
    consolidate(upper)
    upper.visible = !editing
    const vasos = montarVasos(design.decor, group, shape, cube)
    vasos.atualizar(ordenarCulturas(i, design))
    buildings[i] = {
      vasos,
      group,
      upper,
      plan,
      giram,
      colliders: homeSolids,
      tall: lower.children.filter((o) => ['orchard', 'sakura', 'parasol', 'tent'].includes(o.name)),
    }
    camDirty = true
    if (!editing) world.step()
  }
  function boxOf([id, x, z, a]) {
    const [w, h, d] = files[id].d,
      k = furniture[id][0] / h,
      c = abs(cos((a * PI) / 2)),
      s = abs(sin((a * PI) / 2))
    return { x, z, w: (w * c + d * s) * k, d: (d * c + w * s) * k }
  }
  function overlapBox(a, b, m = 0) {
    return abs(a.x - b.x) < (a.w + b.w) / 2 + m && abs(a.z - b.z) < (a.d + b.d) / 2 + m
  }
  function conflict(entry, design, plan, ignore = -1, structureOnly = false) {
    const p = boxOf(entry),
      o = design.obra
    if (!structureOnly) {
      if (abs(p.x) + p.w / 2 > 16 || abs(p.z + 2) + p.d / 2 > 14)
        return 'O objeto precisa caber na grade inteira.'
      if (design.decor.some((d, j) => j !== ignore && overlapBox(p, boxOf(d))))
        return 'Esse espaço já tem outro objeto.'
    }
    if (
      ['orchard', 'tent', 'sakura', 'parasol', 'post'].includes(entry[0]) &&
      plan.dentro.has(A.chaveDaCelula(A.celulaEm(p.x, p.z)))
    )
      return 'Deixe esse objeto no quintal.'
    for (const a of o.aberturas)
      if (a.tipo === 'porta') {
        const v = a.eixo === 'z'
        if (
          overlapBox(p, {
            x: a.x + (v ? 0 : 1.5),
            z: a.z + (v ? 1.5 : 0),
            w: v ? 2 : 3,
            d: v ? 3 : 2,
          })
        )
          return 'Deixe a passagem da porta livre.'
      }
    for (const k of [...plan.paredes, ...A.chavesDosTrechos(o.cercas)]) {
      const a = A.arestaDaChave(k),
        v = a.eixo === 'z'
      if (
        overlapBox(p, {
          x: a.x + (v ? 0 : 0.5),
          z: a.z + (v ? 0.5 : 0),
          w: v ? 0.24 : 1,
          d: v ? 1 : 0.24,
        })
      )
        return 'O objeto encosta na parede ou na cerca.'
    }
  }
  function accessible(design, plan) {
    const o = design.obra,
      blocks = new Set([...plan.paredes, ...A.chavesDosTrechos(o.cercas)])
    for (const a of o.aberturas)
      if (a.tipo === 'porta')
        for (const k of A.arestasDaAbertura(a)) blocks.delete(A.chaveDaAresta(k))
    const seen = new Set(),
      rooms = new Set(),
      queue = [[-17, 12]],
      boxes = design.decor.map(boxOf)
    for (let j = 0; j < queue.length; j++) {
      const [x, z] = queue[j],
        k = A.chaveDaCelula({ x, z })
      if (x < -17 || x > 16 || z < -17 || z > 12 || seen.has(k)) continue
      seen.add(k)
      if (boxes.some((b) => overlapBox(b, { x: x + 0.5, z: z + 0.5, w: 0.39, d: 0.39 }))) continue
      if (plan.dentro.has(k)) rooms.add(plan.comodoDe.get(k))
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        if (
          !blocks.has(
            A.chaveDaAresta({ x: x + max(0, dx), z: z + max(0, dz), eixo: dx ? 'z' : 'x' }),
          )
        )
          queue.push([x + dx, z + dz])
    }
    return rooms.size === plan.comodos.length
  }

  function fresh() {
    return {
      phase: 0,
      houses: [firstHouse(0), firstHouse(1)],
      pos: null,
      found: [],
      pets: [],
      farm: 0,
      fruit: 0,
      rides: 0,
      dirs: [0, 0],
      weather: false,
      mark: 0,
      mode: '',
      signal: false,
    }
  }

  const g = structuredClone(perfil.estado ?? fresh())
  // Uma mudança de faixa preserva os lotes e as descobertas. Só uma sequência
  // ainda incompleta precisa recomeçar se o conjunto de placas mudar.
  if (g.phase === 3 && g.faixaDaTrilha !== faixa) {
    Object.assign(g, { phase: 2, dirs: [0, 0], mode: '', etapa: 0, weather: false, signal: false })
  }
  let cuidados = { ...perfil.necessidades },
    uso = null,
    ritmo = { esforco: 0, pausa: 0 },
    tempoCuidado = 0,
    ultimaAcao = 0
  const anotarAcao = () => {
    ultimaAcao = time
  }
  for (const evento of ['pointerdown', 'wheel']) ouvir(container, evento, anotarAcao)
  ouvir(window, 'keydown', anotarAcao)
  let frutaNaMesa
  const pertoDaCasa = () => Math.abs(user.x - lotX) < 23 && Math.abs(user.z - lotZ(island())) < 23
  const livre = () =>
    !mission &&
    !ride &&
    !editing &&
    !visitandoObra &&
    !projetos?.ocupado &&
    !molhado &&
    !naTorre &&
    !salto &&
    emPista < 0
  const correr = () => opts.fast && (!livre() || !onGround || (cuidados.fome > 20 && !ritmo.pausa))
  let referencias = [],
    originais = new WeakMap()
  function ordenarCulturas(i, design) {
    const codigos = g.mapa?.vasos?.[i] ?? []
    return editing && design === temp
      ? reordenar(
          referencias,
          codigos,
          design.decor.filter((v) => v[0] === 'pot').map((v) => originais.get(v) ?? v),
        )
      : codigos
  }
  function cultivarEmCasa(id, v) {
    const i = island(),
      casa = buildings[i].vasos,
      n = casa.locais.length
    if (id === 'vaso-sair') return click('levantar')
    const sel = id === 'vaso-anterior' ? -1 : id === 'vaso-proximo' ? 1 : 0
    if (sel) {
      casa.animar(time, null, true)
      usarMovel(casa.locais[(uso.vaso + n + sel) % n].idx)
    } else {
      const antes = g.mapa,
        antiga = livro.colheitas,
        lotes = structuredClone(antes?.vasos ?? [[], []])
      const r = distribuir(lotes[i], uso.vaso, id.slice(5), +v, n, antiga, cuidados.diversao > 20)
      if (!r) return
      lotes[i] = r.vasos
      g.mapa = { paginas: [], ...antes, vasos: lotes }
      livro.colheitas = r.cesta
      if (!save()) {
        g.mapa = antes
        livro.colheitas = antiga
        return
      }
      casa.atualizar(r.vasos)
      uso.texto = r.texto
      uso.molhados = r.molhados
      uso.fim = time + 2
      if (id === 'vaso-colher') void perfil.confirmar()
      renderHUD()
    }
    const painel = $('#dial')
    ;(
      painel.querySelector('[data-id="' + id + '"]') ??
      painel.querySelector(
        '[data-id="vaso-regar"],[data-id="vaso-colher"],[data-id^="vaso-semear"]',
      )
    )?.focus({ preventScroll: true })
  }
  function usarMovel(indice) {
    const i = island(),
      decor = g.houses[i].decor[indice]
    if (!livre() || !pertoDaCasa() || !decor || !moveis[decor[0]]) return
    const [id, x, z, dir] = decor,
      [acao, jeito, h, frente] = moveis[id],
      a = (dir * PI) / 2
    goal = null
    io = {}
    joy = [0, 0]
    tapJump = false
    velocity = { x: 0, z: 0 }
    uso = {
      id,
      acao,
      jeito,
      a,
      x: lotX + x + sin(a) * frente,
      y: buildings[i].group.position.y + 0.08 + h,
      z: lotZ(i) + z + cos(a) * frente,
    }
    if (id === 'pot') uso.vaso = buildings[i].vasos.locais.findIndex((o) => o.idx === indice)
    if (jeito === 'comer') {
      cuidados = lanche(cuidados, true)
      if (id === 'desk') {
        frutaNaMesa ??= shape('berry', 0, 0, 0, 0.38)
        frutaNaMesa.position.set(lotX + x, uso.y + 1.39, lotZ(i) + z)
        frutaNaMesa.visible = true
      }
    }
    save()
    renderHUD()
  }
  function atualizarCuidados(dt) {
    if (
      !uso &&
      !ride &&
      !salto &&
      !goal &&
      !joy[0] &&
      !joy[1] &&
      !Object.keys(io).length &&
      time - ultimaAcao > 45
    )
      return
    const antes = motivos(cuidados, ritmo.pausa),
      estavaEmPausa = ritmo.pausa > 0
    const correndo = livre() && !uso && correr() && hypot(velocity.x, velocity.z) > 1.5
    ritmo = folego(cuidados, ritmo, dt, correndo)
    cuidados = cuidar(
      cuidados,
      dt,
      uso?.jeito,
      correndo,
      !!(ride?.atracao || salto || editing || projetos?.ocupado || challenge),
    )
    tempoCuidado += dt
    if (tempoCuidado >= 25 && !editing && !projetos?.ocupado && !mission && !ride) {
      tempoCuidado = 0
      save()
    }
    const depois = motivos(cuidados, ritmo.pausa)
    if (antes !== depois && livre() && !uso) {
      renderHUD()
      if (depois && !ritmo.pausa && !estavaEmPausa) toast(depois)
    }
    if (uso) {
      const k = uso.jeito === 'brincar' ? 'diversao' : uso.jeito === 'comer' ? 'fome' : 'energia'
      const medidor = $('#medidorUso'),
        texto = Math.round(cuidados[k]) + '%'
      if (medidor && medidor.textContent !== texto) medidor.textContent = texto
    }
  }
  const livro = abrirLivro(g)
  g.livro = livro
  const sinais = abrirSinais(livro)
  let cenario,
    localSinal = -1,
    lembrancaPerto = -1
  let projetos
  let recantos,
    pagina = 0,
    paginaPerto = -1,
    recado = '',
    dica = false
  let salto = null,
    emPista = -1,
    plataforma = -1
  const opts = {
    reduce: g.reduce ?? matchMedia('(prefers-reduced-motion: reduce)').matches,
    fast: g.fast ?? true,
  }
  let mission = false,
    ride = null,
    running = null,
    activeMap = 0,
    ultimo = ''
  const fotos = []
  function save() {
    if (perfil.somenteLeitura || signal.aborted || perfil.pausa()) return false
    g.reduce = opts.reduce
    g.fast = opts.fast
    const atual = JSON.stringify([g, cuidados])
    if (atual === ultimo) return true
    if (!perfil.guardar(g, { ...cuidados })) {
      toast('Não foi possível guardar. Confira o espaço disponível.')
      return false
    }
    ultimo = atual
    return true
  }
  let margemSegura = null,
    entradaGuiada = null
  let ultimoLimite = -10
  let molhado = false,
    nadando = false,
    mudouAgua = false,
    trocaAgua = -1
  function place(x, z, view = 0) {
    margemSegura = null
    entradaGuiada = null
    molhado = nadando = false
    trocaAgua = -1
    mudouAgua = true
    salto = null
    onGround = true
    naTorre = false
    jump = A.criarPulo()
    sincronizar()
    user.x = x
    user.z = z
    user.y = terrain(x, z) + 0.12
    user.vy = 0
    goal = null
    velocity = { x: 0, z: 0 }
    user.angle = view + 0.22
    yaw = view
    zoom = 10.2
    pitch = 0.23
    camDirty = true
    io = {}
    onGround = true
    tapJump = false
  }

  // Distribuição das trilhas e dos modelos
  let trunk, alternate, parque, canoa, stars
  const sites = [
    [
      ['Morada', -7, 45, 'house'],
      ['Praça da Capi', 13, 26, 'paw-print'],
      ['Parque', 62, 24, 'ferris-wheel'],
      ['Horta da Íris', -79, 11, 'sprout'],
      ['Moinho', -137, 75, 'wind'],
      ['Porto do Nico', 25, 201, 'sailboat'],
      ['Praia', 119, 134, 'umbrella'],
      ['Pomar', -92, -76, 'apple'],
      ['Farol', 10, -17, 'sun'],
      ['Castelo', 112, -81, 'castle'],
      ['Ponte', 0, -200, 'route'],
      ['Mirante', -151, -119, 'mountain'],
      ['Parkour', -136, 51, 'footprints'],
      ...lugares.slice(0, 2).map((l) => [l.nome, l.x, l.z, l.icone]),
      ['Rio das Estrelas', -34, 149, 'waves'],
    ],
    [
      ['Cabana', -8, 55, 'house'],
      ['Acampamento', -103, 60, 'tent'],
      ['Lago da Lua', -88, -38, 'waves'],
      ['Vila Cogumelo', -8, -128, 'trees'],
      ['Clareira', 117, -46, 'rabbit'],
      ['Casa na árvore', 153, 79, 'tree-pine'],
      ['Ponte', 0, 254, 'route'],
      ['Trilha da Capi', 10, 28, 'paw-print'],
      ['Abrigo', 10, -8, 'heart'],
      ['Ruínas', -144, -134, 'castle'],
      ['Piquenique', 72, 137, 'apple'],
      ['Bosque Rosa', 104, -154, 'flower-2'],
      ['Parkour', -109, -117, 'footprints'],
      ...lugares.slice(2, 4).map((l) => [l.nome, l.x, l.z, l.icone]),
    ],
  ]
  const tracks = [
    [
      [
        [-8.5, 40],
        [-8.5, 47],
        [-8.5, 53],
        [-2, 56],
        [8, 47],
        [9, 38],
        [13, 26],
        [13, 10],
        [10, -17],
        [2, -52],
        [8, -94],
        [0, -144],
        [0, -205],
      ],
      [
        [13, 26],
        [35, 31],
        [62, 24],
        [88, 6],
        [99, -42],
        [112, -81],
        [34, -86],
        [8, -94],
        [-44, -95],
        [-92, -76],
        [-151, -119],
      ],
      [
        [13, 26],
        [-7, 16],
        [-41, 19],
        [-79, 11],
        [-95, -28],
        [-92, -76],
      ],
      [
        [62, 24],
        [83, 66],
        [119, 134],
        [81, 169],
        [25, 201],
        [1, 143],
        [-38, 90],
        [-8.5, 54],
      ],
      [
        [-79, 11],
        [-137, 75],
        [-38, 90],
      ],
      [
        [-151, -119],
        [-178, -19],
        [-137, 75],
      ],
      [
        [-137, 75],
        [-117, 140],
        [-64, 183],
        [25, 201],
      ],
      [
        [0, -144],
        [44, -176],
        [112, -81],
      ],
      [
        [119, 134],
        [172, 74],
        [193, 9],
        [112, -81],
      ],
    ],
    [
      [
        [0, 263],
        [26, 198],
        [72, 137],
        [56, 95],
        [20, 67],
        [3, 68],
        [-8.5, 65],
        [-8.5, 59],
        [-8.5, 50],
      ],
      [
        [20, 67],
        [13, 49],
        [10, 28],
        [10, 21],
        [3, 15],
        [3, 6],
        [10, -8],
        [2, -52],
        [-8, -128],
        [-77, -154],
        [-144, -134],
        [-151, -48],
        [-103, 60],
      ],
      [
        [10, 21],
        [17, 15],
        [17, 6],
        [10, -8],
      ],
      [
        [3, 6],
        [-8, 0],
        [-54, 4],
        [-88, -38],
      ],
      [
        [17, 6],
        [39, -2],
        [117, -46],
        [104, -154],
        [-8, -128],
      ],
      [
        [13, 49],
        [70, 47],
        [153, 79],
        [117, -46],
      ],
      [
        [-103, 60],
        [-43, 68],
        [-8.5, 65],
      ],
      [
        [-103, 60],
        [-144, 133],
        [-24, 197],
        [26, 198],
      ],
      [
        [72, 137],
        [128, 173],
        [153, 79],
      ],
      [
        [104, -154],
        [24, -212],
        [-8, -128],
      ],
      [
        [117, -46],
        [191, -103],
        [217, 13],
        [153, 79],
      ],
      [
        [-103, 60],
        [-176, 32],
        [-211, -58],
        [-144, -134],
      ],
    ],
  ]
  function decorate(i) {
    const Z = offset(i),
      paths = [],
      safe = [],
      road = [],
      putL = (id, x, z, h, a = 0, b = 0, v = 0, d = 0) => put(id, x, z + Z, h, a, b, v, d)
    function main(id, x, z, h, a = 0, block = 0.78) {
      const o = putL(id, x, z, h, a, block, -0.07, 195)
      safe.push([x, z, max(o.w, o.d) * 0.52])
      return o
    }
    function grove(x, z, s, k = 0) {
      const h = s * between(0.87, 1.12)
      putL(
        pick(
          k === 3
            ? ['sakura', 'sakura', 'oak']
            : k === 2
              ? ['palm']
              : k || i
                ? ['pine', 'pine2', 'oak', 'pine', 'tree']
                : ['tree', 'oak', 'orchard', 'tree', 'sakura'],
        ),
        x,
        z,
        h,
        rnd() * TAU,
        0.14,
        -0.18,
        k === 2 ? 132 : 96,
      )
      if (rnd() < 0.68) putL('bush', x + 1, z + 0.83, h * 0.16, rnd() * TAU, 0, -0.1, 46)
    }
    for (const [x, z, r] of i
      ? [
          [-103, 60, 15],
          [-8, -128, 24],
          [153, 73, 12],
          [-144, -140, 16],
          [70, 132, 12],
        ]
      : [
          [114, -97, 28],
          [-78, 7, 29],
          [-139, 65, 8],
          [124, 126, 8],
          [-93, -78, 16],
          [10, -23, 9],
          [38, 198, 6],
          [26, 33, 12],
        ])
      flats.push({ i, x, z, r, h: land(x, z + Z) })
    for (const { x, z, segredo } of lugares.slice(i * 2, i * 2 + 2)) {
      flats.push({ i, x, z: z - 4, r: 13, h: land(x, Z + z - 4) })
      safe.push([...segredo, 2])
    }
    prepararPracas(i, flats, land)
    const pista = percursos[i]
    flats.push({ i, x: pista.x, z: pista.z - 12, r: 18, h: land(pista.x, Z + pista.z - 12) })
    const acesso = i
      ? [
          [-144, -134],
          [-130, -126],
          [-119, -118],
          [-109, -117],
        ]
      : [
          [-137, 75],
          [-129, 64],
          [-130, 56],
          [-136, 51],
        ]
    const atalhos = i
      ? [
          [
            [-65, 51],
            [-63, 67],
          ],
          [
            [35, -142],
            [36, -139],
          ],
        ]
      : [
          [
            [-38, 90],
            [-34, 149],
            [-36, 189],
          ],
          [
            [25, 201],
            [23, 223],
          ],
          [
            [76, 150],
            [83, 167],
          ],
          [
            [-128, -83],
            [-124, -98],
          ],
        ]
    for (const p of [...tracks[i], acesso, ...atalhos]) {
      const pts = new T.CatmullRomCurve3(p.map(([x, z]) => new V(x, 0, z))).getSpacedPoints(
        max(
          8,
          Math.round(
            p.reduce((v, b, j) => v + (j ? hypot(b[0] - p[j - 1][0], b[1] - p[j - 1][1]) : 0), 0) /
              1.6,
          ),
        ),
      )
      paths.push(pts)
      road.push(...pts)
    }
    const tx = document.createElement('canvas')
    tx.width = tx.height = 3072
    const q = tx.getContext('2d'),
      scale = tx.width / 640
    q.scale(scale, scale)
    q.translate(320, 320)
    q.fillStyle = i ? '#79be55' : '#9edb58'
    q.fillRect(-320, -320, 640, 640)
    function dot(x, z, w, d, c) {
      q.fillStyle = c
      q.beginPath()
      q.ellipse(x, z, w, d, 0, 0, TAU)
      q.fill()
    }
    q.beginPath()
    for (let k = 0; k <= 360; k++) {
      const a = (k * TAU) / 360,
        r = A.raioDoContorno(geo[i], a) - 6
      q.lineTo(r * cos(a), r * sin(a))
    }
    q.closePath()
    q.lineWidth = 28
    q.strokeStyle = '#fcdf8c'
    q.stroke()
    for (let j = 0; j < 4500; j++) {
      const x = between(-300, 300),
        z = between(-300, 300)
      dot(
        x,
        z,
        between(1, 10),
        between(1, 9),
        pick(['#ffe45715', '#0fa25612', '#ffdd4010', '#3388350f']),
      )
    }
    for (let j = 0; j < 52000; j++)
      dot(
        between(-290, 290),
        between(-290, 290),
        between(0.08, 0.38),
        between(0.06, 0.21),
        pick(['#fff99066', '#2e8d3535']),
      )
    matizesDaIlha(i, q)
    q.lineCap = q.lineJoin = 'round'
    for (let j = 0; j < 3; j++)
      for (const [p, pts] of paths.entries()) {
        q.beginPath()
        for (const a of pts) q.lineTo(a.x, a.z)
        q.strokeStyle = ['#d2d759', '#e9b75e', '#ffd98d'][j]
        q.lineWidth = (i ? 4.2 : 5.4) + (p === 0 ? 1 : 0) - j * 0.52
        q.stroke()
      }
    for (const a of road)
      for (let j = 0; j < 5; j++)
        dot(
          a.x + between(-1.9, 1.9),
          a.z + between(-1.9, 1.9),
          between(0.06, 0.19),
          between(0.04, 0.14),
          pick(['#fff1b2', '#edbd72']),
        )
    for (const [label, x, z] of sites[i]) {
      if (label === 'Morada' || label === 'Cabana') continue
      const w = label === 'Parque' ? 23 : label.startsWith('Praça') ? 13 : 5.2
      dot(x, z, w, w, '#f0bd69')
      dot(x, z, w - 0.45, w - 0.45, '#ffe2a3')
    }
    if (!i) {
      for (let z = 124; z <= 236; z++) dot(centroDoRio(z), z, 11.6, 11.6, '#fcdf8c')
      q.strokeStyle = '#ffdfa2'
      q.lineWidth = 4.8
      for (const { x, z } of atracoes) {
        q.beginPath()
        q.moveTo(62, 28)
        q.lineTo(x, z)
        q.stroke()
        dot(x, z, 3.2, 3.2, '#ffe2a3')
      }
    }
    for (const lado of [-1, 1]) {
      dot(pista.x + lado * 4.6, pista.z - 12, 2.5, 16, i ? '#4d994e' : '#7cbd43')
      for (let j = 0; j < 9; j++)
        dot(pista.x + lado * 4.6, pista.z - j * 3, 1.48, 1.6, i ? '#64af4c' : '#91d945')
    }
    dot(pista.x, pista.z - 12, 4, 16, i ? '#80ce92' : '#eccc77')
    if (!i) {
      q.fillStyle = '#ce8741'
      q.fillRect(-86, 4, 14, 4)
      q.fillStyle = '#f0c375'
      q.fillRect(-86, 8, 14, 4)
    }
    jardins(i, putL, safe, dot)
    const floor = i ? 50 : 40
    q.fillStyle = i ? '#85c459' : '#a5d95d'
    q.fillRect(lotX - 16, floor - 16, 32, 28)
    for (let j = 0; j < 12; j++) dot(lotX + 2.5, floor + j + 0.5, 1.25, 0.56, '#f4d992')
    for (const k of [-1, 1]) {
      const z = i ? 250 : -196
      putL('post', k * 4, z, 3.5, k === 1 ? PI : 0, 0.18)
      putL('bush', k * 5, z + 0.6, 1.2)
      putL('flowers', k * 5, z + 1.65, 0.7)
    }
    for (const a of [-1, 1]) {
      for (let j = 0; j < (a > 0 ? 3 : 4); j++)
        putL('fence', lotX + (4.7 + j * 3.7) * a + 2.5, floor + 12.4, 1, 0, 0.82)
      for (let j = 0; j < 6; j++)
        if (a === -1 || j === 0 || j >= 3)
          putL('fence', lotX + a * 16.45, floor + 10 - j * 4, 1, -PI / 2, 0.77)
      putL('post', -8.6 + 3.51 * a, floor + 13.25, 3, a > 0 ? PI : 0, 0.13)
      for (let j = 0; j < 8; j++) {
        const x = -8.5 + (4.1 + j * 0.92) * a
        putL('bush', x, floor + 13.34, between(0.65, 1.12), rnd() * 2)
        putL(j % 2 ? 'pink' : 'red', x, floor + 14.22, 0.62)
      }
    }
    for (const [x, z, h] of [
      [-29, floor - 11, 10],
      [-31, floor + 3, 7],
      [-30, floor + 6, 6],
      [-29, floor - 3, 8],
      [1, floor - 18, 6],
      [-2, floor - 18, 7],
      [-5, floor - 18, 8],
    ])
      grove(x, z, h, i ? 1 : 0)
    if (!i) {
      main('light2', 10, -23, 24, 0, 0.67)
      for (let j = 0; j < 14; j++) {
        const a = j * 0.46
        if (cos(a) < 0.8 && !(sin(a) > 0.26 && cos(a) > -0.42))
          putL('rock', 10 + sin(a) * 6, -23 + cos(a) * 6, between(1.4, 3.5), a, 0.44, -0.32)
      }
      main('home', 4, 8, 11, 0.4)
      main('shop', 23, 11, 10, -0.45)
      main('villa', -9, 8, 9, 0.4)
      main('house', 27, 39, 10, -1.99)
      main('market', 21, 28, 3.9, -1.27)
      main('market', 22, 21, 3.9, -1.64)
      safe.push([13, 33, 8])
      main('well', 13, 22, 4)
      main('board', 10, 26, 2.68, 0.48)
      main('bench', 6, 30, 1.16, 1.11, 0.54)
      main('parasol', 20.6, 36, 3.85, 0, 0.4)
      for (const [x, z] of [
        [5, 35],
        [8, 16],
        [19, 18],
        [20, 34],
        [-4, 18],
        [25, 29],
        [-2, 27],
        [33, 15],
      ])
        putL('lamp', x, z, 4.15, 0, 0.15)
      for (const [x, z, h] of [
        [-9, 21, 6],
        [2, 24, 6],
        [3, 15, 7],
        [-1, 34, 5.1],
        [25, 20, 7.8],
        [34, 37, 10],
        [22, 43, 6.7],
        [-18, 17, 10],
        [-14, 22, 8],
        [30, 3, 9],
        [-30, 7, 9],
        [29, 49, 6],
        [24, 55, 8],
        [10, 53, 6],
      ])
        grove(x, z, h)
      for (const [x, z] of [
        [6.9, 38],
        [4, 21],
        [22, 36],
        [24, 15],
        [2, 19],
        [31, 41],
        [-15, 19],
        [-20, 23],
      ]) {
        putL('bush', x, z, 1.15, 0)
        putL('flowers', x, z + 1.2, 0.62, 0.18)
      }
      for (const [x, z] of [
        [32, 26],
        [38, 8],
      ]) {
        putL('flowers', x, z, 0.72, 0.3)
        putL('post', x - 1, z - 0.65, 3.2, 0.3)
      }
      for (const [x, z] of [
        [-21, 12],
        [-18, 10],
        [8, 39],
        [11, 40],
        [31, 31],
        [39, 17],
        [26, 8],
        [54, 33],
        [29, 35],
      ]) {
        putL('bush', x, z, 1.1, 0.3)
        for (let j = 0; j < 6; j++)
          putL(
            ['tulip', 'pink', 'red', 'daisy'][j % 4],
            x + j * 0.32 - 1,
            z + 1,
            0.54 + (j % 3) * 0.11,
            j,
          )
      }
      safe.push([72, 19, 53], [112, -100, 24])
      main('pop', 68, 33, 4, 1)
      main('ice', 101, 15, 6, -0.68)
      // Os balões usam o modelo original, agora com a base fixa e as cestas móveis.
      main('seat', 56, 36, 1, PI)
      main('fountain', 118, -81, 3, 0, 0.55)
      for (let j = 0; j < 14; j++) {
        const a = (j * TAU) / 14
        putL('flag2', 72 + sin(a) * 39, 19 + cos(a) * 41, 4.2, a)
      }
      for (const [x, z, h] of [
        [-79, -7, 10],
        [-102, 9, 7],
        [-63, -11, 8],
      ])
        main(x === -79 ? 'barn' : x === -102 ? 'farm' : 'green', x, z, h)
      main('mill', -139, 65, 17)
      main('cart', -70, 16, 2)
      main('pit', -87, 16, 3)
      for (let j = 0; j < 4; j++)
        for (let l = 0; l < 4; l++)
          putL(j < 2 ? 'tomato' : 'carrots', -88 + j * 5, 24 + l * 2, j < 2 ? 1.4 : 0.76, 0)
      for (let j = 0; j < 9; j++) {
        putL('sunflower', -61, j * 2, 1.7)
        putL('wheat', -114 + j * 2, 65, 1.4)
      }
      for (let j = 0; j < 5; j++)
        for (let l = 0; l < 4; l++)
          putL('orchard', -113 + j * 6, -76 - l * 7, 4.2, rnd() * TAU, 0.22)
      for (let j = 0; j < 6; j++)
        putL('sheep', -96 + rnd() * 14, 44 + rnd() * 12, 1.25, rnd() * TAU)
      main('sakura', -151, -127, 16, 0, 0.13)
      main('arch', -151, -117, 5, 0, 0)
      main('surf', 124, 126, 7)
      main('lighthouse', 38, 198, 18)
      putL('ship', 11, 261, 13, 0.92, 0.74, -0.23 - land(11, 261), 132)
      for (let j = 0; j < 7; j++) {
        putL('umb', 92 + j * 5, 156 - j * 3, 3.4, j)
        grove(110 + 4 * j, 146 - 4 * j, 7, 2)
      }
      for (let j = 0; j < 6; j++) {
        const x = 25 + j * 6,
          z = 264 + rnd() * 4
        putL('boat', x, z, 4, rnd() * 2, 0.84, -0.12 - land(x, z), 88)
      }
    } else {
      main('cabin', 10, -16, 7.5)
      for (const k of [-1, 1]) {
        for (let j = 0; j < 16; j++) {
          const x = 10 + k * (16 + sin(j) * 3.8),
            z = -21 + j * 3.14
          if (abs(z - 2) > 4 && !(k === -1 && z > 16)) grove(x, z, between(6, 11), 1)
        }
        for (let j = 0; j < 7; j++) {
          const a = -7 + j * 4
          putL('bush', 10 + k * 11, a, between(1, 2.3))
          putL('flowers', 10 + k * 11, a + 1, 0.68, 0.5)
        }
        for (let j = 0; j < 4; j++) putL('fence', 10 + k * 3.25, 5.6 + j * 3.54, 0.94, PI / 2, 0.65)
        for (let j = 0; j < 26; j++) {
          const x = 10 + k * between(2.8, 4.8),
            z = between(-5, 19)
          putL(pick(['pink', 'red', 'tulip', 'daisy']), x, z, 0.84, rnd() * 6)
        }
        for (let j = 0; j < 5; j++) {
          putL('stone', 10 + k * between(13, 17), between(-12, -8), between(2, 4), j)
        }
        putL('post', 10 + k * 3.6, -8, 3.4, k > 0 ? PI : 0)
      }
      main('mushhouse', -16, -16, 10)
      main('treehouse', 36, -18, 13, 0, 0.37)
      main('treehouse', 153, 70, 19)
      main('zoo', 10, 46, 5, 0, 0)
      main('log', -7, -1, 3, 0, 0.64)
      main('rock', 28, 2, 4)
      trunk = main('rock', 17, 11, 3.4, 0, 0.63)
      alternate = main('rock', 3, 11, 3.4, 0, 0.63)
      for (const [x, z] of [
        [-10, 13],
        [31, 15],
        [19, -8],
        [1, -7],
        [4, 29],
        [20, 30],
        [-13, 6],
        [29, 30],
        [23, -17],
        [-12, -12],
      ])
        grove(x, z, between(7, 14), 1)
      for (let j = 0; j < 12; j++) {
        const a = (j * TAU) / 12
        putL('mush', 10 + cos(a) * 2.35, 11 + sin(a) * 5, between(0.44, 1.44), j)
      }
      for (let j = 0; j < 4; j++) {
        main('mushhouse', -29 + 13 * j, -142 + abs(j - 1) * 5, 9.5)
        main('cap', -21 + j * 11, -116, 6, 0, 0.24)
      }
      for (let j = 0; j < 7; j++)
        putL('tent', -107 + sin(j) * 10, 60 + cos(j) * 10, 3.2, j + PI, 0.58)
      main('fire', -103, 57, 0.88)
      main('treehouse', -131, 75, 17, 0, 0.48)
      main('arch', -141, -138, 7, 0, 0)
      main('castle2', -152, -146, 12)
      main('castle2', -129, -147, 9)
      for (let j = 0; j < 12; j++)
        grove(104 + cos(j * 0.53) * 17, -154 + sin(j * 0.53) * 13, between(6, 11), 3)
      for (let j = 0; j < 4; j++) putL('parasol', 62 + j * 6, 130, 3.3, j)
      for (let j = 0; j < 16; j++) {
        if (j === 4) continue
        const a = (j * TAU) / 16
        putL('rock', -92 + 31 * cos(a), -62 + 23 * sin(a), j > 8 ? between(5, 15) : 2, a, 0.48)
      }
      for (let j = 0; j < 4; j++)
        putL('duck', -94 + sin(j) * 6, -62 + cos(j) * 5, 0.95, j, 0, LAGO - 10.7 - 0.14, 84)
      for (const [id, x, z, h] of [
        ['deer', 117, -49, 2.8],
        ['squirrel', 149, 77, 1.2],
        ['bunny', -7, -130, 1.3],
        ['panda', 103, -157, 2],
        ['duck', -86, -40, 1.2],
        ['sheep', 73, 135, 1.6],
      ]) {
        const o = shape(id, x, land(x, z + Z), z + Z, h, 0.25)
        pals.push({ id, x, z: z + Z, o, h })
        solid(x, z + Z, h * 0.48, h * 0.48, 0.25, false, land(x, z + Z), h)
      }
    }
    if (!i) {
      for (const lado of [-1, 1]) {
        for (let j = 0; j < 29; j++) {
          const z = 119 + j * 3.62 + lado * 1.4
          if (Math.abs(z - 186) < 9 || Math.abs(z - 149) < 5) continue
          const x = centroDoRio(z) + lado * (11.9 + Math.sin(j * 1.7))
          if (land(x, z) < 0.35) continue
          putL(j % 4 === 0 ? 'stone' : 'grass', x, z, j % 4 === 0 ? 1.22 : 0.85, j, 0, -0.17)
          putL(j % 2 ? 'bush' : 'daisy', x + lado * 1.2, z - 0.65, 0.72, j, 0, -0.06)
          if (j % 3 === 0 && Math.abs(z - 149) > 9)
            putL(
              z > 194 ? 'palm' : j % 2 ? 'oak' : 'sakura',
              x + lado * 5,
              z,
              6.8 + (j % 4),
              j,
              0.14,
              -0.35,
              108,
            )
        }
        for (let j = 0; j < 4; j++) {
          const x = centroDoRio(119) + lado * (5 + j * 2.7)
          putL('rock', x, 115 + j, 4.6 - j * 0.77, j, 0.42, -0.64)
          putL(j % 2 ? 'oak' : 'tree', x + lado * 1.6, 112 + j, 7 + j, j, 0.14, -0.18)
        }
      }
      for (let z = 116; z < 246; z += 8) safe.push([centroDoRio(z), z, 16])
      safe.push([23, 223, 6])
    }
    prepararRecantos(i, putL, safe)
    decorarPracas(i, safe, putL, solid, land)
    for (let j = 0; j < (i ? 3350 : 1900); j++) {
      const x = between(-288, 288),
        z = between(-288, 288),
        margin = A.raioDoContorno(geo[i], atan2(z, x)) - hypot(x, z)
      if (
        margin < 9 ||
        gems.some(([a, b]) => hypot(a - x, b - z - Z) < 4) ||
        (abs(x) < 6 && abs(z) > 166) ||
        solids.some((o) => abs(o.x - x) < 4 && abs(o.z - z - Z) < 4) ||
        (abs(x + 11) < 20 && abs(z - floor) < 18) ||
        safe.some(([a, b, r]) => hypot(a - x, b - z) < r + 3) ||
        sites[i].some(([, a, b]) => hypot(a - x, b - z) < 8) ||
        (i && hypot((x + 92) * 0.78, z + 62) < 34) ||
        (abs(x - 8) < 30 && abs(z - 20) < 43) ||
        road.some((v) => abs(v.x - x) < 5 && abs(v.z - z) < 5)
      )
        continue
      if (j % 8 === 1) putL('rock', x, z, between(1, 6), rnd() * 6, 0.51, -0.42)
      else
        grove(
          x,
          z,
          between(4, i ? 14 : 9),
          margin < 20 && !i ? 2 : z < -95 && x > 61 && i ? 3 : z < 0 ? 1 : 0,
        )
    }
    for (let j = 0; j < road.length; j += 2) {
      const a = road[j],
        b = road[j + 1] || road[j - 1],
        ang = atan2(b.z - a.z, b.x - a.x),
        d = (rnd() < 0.5 ? -1 : 1) * between(3.4, 4.8),
        x = a.x + sin(ang) * d,
        z = a.z - cos(ang) * d
      if ((abs(x + 11) < 16 && abs(z - floor) < 12) || (i && abs(x - 10) < 9 && z > -10 && z < 27))
        continue
      if (
        safe.some(([a, b, r]) => hypot(a - x, b - z) < r + 1) ||
        sites[i].some(([, a, b]) => hypot(a - x, b - z) < 3) ||
        gems.some(([a, b]) => hypot(a - x, b - z - Z) < 2)
      )
        continue
      if (j % 24 === 0) putL('post', x, z, 3, ang, 0.15)
      else if (j % 6 === 0) putL('bush', x, z, 1.4, rnd() * 6)
      else
        for (let k = 0; k < 4; k++)
          putL(
            pick(
              i ? ['mush', 'grass', 'leaf', 'daisy'] : ['pink', 'daisy', 'grass', 'tulip', 'red'],
            ),
            x + between(-0.65, 0.65),
            z + between(-0.6, 0.6),
            between(0.29, 0.8),
            rnd() * 6,
          )
    }
    for (let j = 0; j < 200; j++) {
      const a = (TAU * j) / 200,
        r = A.raioDoContorno(geo[i], a) - between(3, 9),
        x = cos(a) * r,
        z = sin(a) * r
      if (abs(x) > 4 && (i || z < 195 || x < -85 || x > 147))
        putL('stone', x, z, between(1, 4), a, 0)
    }
    for (const [title, x, z] of sites[i]) {
      if (
        title.includes('Ponte') ||
        title.includes('Capi') ||
        title === 'Morada' ||
        title === 'Cabana' ||
        title === 'Abrigo'
      )
        continue
      for (let j = 0; j < 12; j++) {
        const f = (j * TAU) / 12,
          r = between(9, 15),
          px = x + sin(f) * r,
          pz = z + cos(f) * r
        if (i && hypot((px + 92) * 0.78, pz + 62) < 26) continue
        if (
          safe.some(([a, b, d]) => hypot(px - a, pz - b) < d + 1.4) ||
          road.some((v) => abs(v.x - px) < 3 && abs(v.z - pz) < 3)
        )
          continue
        putL(j % 2 ? 'bush' : i ? 'mush' : 'grass', px, pz, between(0.7, 1.6), f)
        for (let u = 0; u < 4; u++)
          putL(
            pick(['pink', 'red', 'daisy', 'tulip']),
            px + u * 0.35,
            pz + 0.82,
            0.52 + rnd() * 0.42,
            u,
          )
      }
    }
    for (let [x, z, r] of shadows) {
      z -= Z
      if (abs(z) > 325) continue
      const gr = q.createRadialGradient(x, z, 0, x, z, r * 1.33)
      gr.addColorStop(0, '#24371991')
      gr.addColorStop(0.55, '#39571652')
      gr.addColorStop(1, '#3c531600')
      dot(x, z, r * 1.4, r * 1.4, gr)
    }
    const tex = new T.CanvasTexture(tx)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    mapImages.push(tx)
    const seg = 320,
      geom = new T.PlaneGeometry(640, 640, seg, seg)
    geom.rotateX(-PI / 2)
    const pos = geom.attributes.position
    for (let j = 0; j < pos.count; j++) {
      const x = pos.getX(j),
        v = pos.getZ(j),
        h = land(x, v + Z)
      pos.setY(j, h)
    }
    geom.computeVertexNormals()
    const groundM = mesh(geom, new T.MeshLambertMaterial({ map: tex }), 0, 0, Z)
    groundM.castShadow = false
    groundM.visible = false
    ground.push(groundM)
    let corners = [],
      tri = [],
      uv = []
    for (let a = 0; a < 320; a += 40)
      for (let b = 0; b < 320; b += 40) {
        corners = []
        tri = []
        uv = []
        for (let j = 0; j <= 40; j++)
          for (let k = 0; k <= 40; k++) {
            const index = (a + j) * 321 + b + k
            corners.push(pos.getX(index), pos.getY(index), pos.getZ(index))
            uv.push((b + k) / 320, 1 - (a + j) / 320)
            if (j < 40 && k < 40) {
              const p = j * 41 + k
              tri.push(p, p + 41, p + 1, p + 1, p + 41, p + 42)
            }
          }
        const piece = new T.BufferGeometry()
        piece.setAttribute('position', new T.Float32BufferAttribute(corners, 3))
        piece.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
        piece.setIndex(tri)
        piece.computeVertexNormals()
        const groundPart = mesh(piece, groundM.material, 0, 0, Z)
        groundPart.castShadow = false
      }
    const col = R.ColliderDesc.trimesh(pos.array, geom.index.array).setTranslation(0, 0, Z)
    world.createCollider(col)
  }

  // Editor de construção
  const catalogue = [
    [
      ['room', 'Cômodo', 'square-plus'],
      ['oficinaLote', 'Oficina 8 × 12', 'hammer'],
      ['estufaLote', 'Estufa 8 × 12', 'sprout'],
      ['wall', 'Parede', 'panel-top'],
      ['porta', 'Porta', 'door-open'],
      ['janela-grande', 'Janela', 'grid-3x3'],
      ['erase', 'Apagar', 'trash-2'],
    ],
    [
      ['paint', 'Cor da casa', 'palette'],
      ['tabua', 'Madeira', 'panels-top-left'],
      ['ladrilho', 'Ladrilho', 'grid-3x3'],
      ['azulejo', 'Azulejo', 'grid-3x3'],
    ],
    Object.keys(furniture)
      .slice(0, 8)
      .map((id, j) => [
        id,
        furniture[id][1],
        ['bed', 'table', 'sofa', 'armchair', 'rabbit', 'armchair', 'lightbulb', 'flower-2'][j],
      ]),
    [
      ['fence', 'Cerca', 'fence'],
      ['path', 'Caminho', 'route'],
      ...Object.keys(furniture)
        .slice(8)
        .map((id, j) => [
          id,
          furniture[id][1],
          [
            'flower-2',
            'leaf',
            'armchair',
            'flower-2',
            'apple',
            'lightbulb',
            'umbrella',
            'tent',
            'sprout',
            'wind',
          ][j],
        ]),
    ],
  ]
  let showRoof = false,
    picked = -1
  function startBuild() {
    if (mission || ride || running) return
    editI = island()
    if (user.z < bz && user.z > ez) editI = 0
    picked = -1
    editing = true
    temp = structuredClone(g.houses[editI])
    referencias = temp.decor.filter((v) => v[0] === 'pot')
    originais = new WeakMap()
    history = []
    redo = []
    tab = 0
    tool = 'room'
    angle = 0
    mark = null
    vista = cameraDoLote()
    cameraAberta = soLote = previaPlantas = false
    pointer = null
    showRoof = false
    place(lotX, lotZ(editI))
    editCam = new T.OrthographicCamera(-20, 20, 20, -20, 0.1, 180)
    const lines = []
    for (let x = -16; x <= 16; x++) lines.push(x, 0, -14, x, 0, 14)
    for (let z = -14; z <= 14; z++) lines.push(-16, 0, z, 16, 0, z)
    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(lines, 3))
    layoutGrid = new T.LineSegments(geom, new T.LineBasicMaterial({ color: 0x235384 }))
    layoutGrid.position.set(lotX, land(lotX, lotZ(editI)) + 0.15, lotZ(editI) - 2)
    layoutGrid.material.opacity = 0.42
    layoutGrid.material.transparent = true
    scene.add(layoutGrid)
    ghost = cube(scene, 0, 0, 0, 1, 0.17, 1, '#175bfa')
    ghost.visible = false
    ghost.material = new T.MeshBasicMaterial({
      color: 0x175bfa,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      depthTest: false,
    })
    ghost.castShadow = false
    ghost.renderOrder = 110
    $('#edit').hidden = false
    container.classList.add('editor')
    hero.visible = shadow.visible = false
    buildHouse(editI, temp)
    editDraw()
  }
  function endBuild(commit) {
    let semCopia = false
    if (commit) {
      if (!accessible(temp, buildings[editI].plan))
        return toast('Um cômodo ficou sem acesso. Coloque uma porta ou libere a passagem.')
      const anterior = g.houses[editI]
      const mapaAntes = g.mapa
      const mudou = JSON.stringify(anterior) !== JSON.stringify(temp)
      g.houses[editI] = temp
      if (mudou) {
        const anteriores = [...(g.mapa?.anteriores ?? [null, null])]
        const primeiras = [...(g.mapa?.primeiras ?? [null, null])]
        primeiras[editI] ??= anteriores[editI] ?? anterior
        anteriores[editI] = anterior
        const comAnterior = { ...g.mapa, paginas: g.mapa?.paginas ?? [], anteriores }
        g.mapa = { ...comAnterior, primeiras }
        // Nunca descartar cópias existentes para abrir espaço para uma nova.
        if (perfil.cabe && !perfil.cabe(g)) {
          g.mapa = comAnterior
          if (!perfil.cabe(g)) {
            g.mapa = mapaAntes
            semCopia = true
          }
        }
      }
      if (mudou && mapaAntes?.vasos) {
        const lista = structuredClone(mapaAntes.vasos)
        lista[editI] = ordenarCulturas(editI, temp)
        g.mapa = { ...g.mapa, vasos: lista }
      }
      if (!save()) {
        g.mapa = mapaAntes
        g.houses[editI] = anterior
        return
      }
    }
    editing = false
    container.classList.remove('editor')
    $('#edit').hidden = true
    layoutGrid.removeFromParent()
    layoutGrid.geometry.dispose()
    layoutGrid.material.dispose()
    ghost.removeFromParent()
    ghost.material.dispose()
    hero.visible = shadow.visible = true
    buildHouse(editI)
    place(lotX + 2.5, lotZ(editI) + 7, -0.2)
    safeLanding()
    proximity(true)
    remember()
    if (commit) {
      toast('Guardando a casa…')
      perfil
        .confirmar()
        .then((ok) => {
          if (!signal.aborted)
            toast(
              ok
                ? semCopia
                  ? 'Casa salva. Sem espaço para mais uma cópia.'
                  : 'Casa salva no seu perfil.'
                : 'Aguardando sincronização da casa.',
            )
        })
        .catch(() => toast('Aguardando sincronização da casa.'))
    } else if (history.length) toast('Você saiu sem salvar as mudanças.')
  }
  function editDraw() {
    const hints = {
      move: 'Toque no objeto que quer mover ou girar.',
      oficinaLote: 'Escolha um lado ou toque no centro da oficina. Inclui porta, janelas e móveis.',
      estufaLote:
        'Escolha um lado ou toque no centro da estufa. Mova os vasos e plante no quintal.',
      room: 'Toque em dois cantos opostos de uma área livre para fechar o cômodo.',
      wall: 'Marque as duas pontas da parede.',
      fence: 'Marque as duas pontas da cerca.',
      path: 'Toque no quintal para colocar uma pedra.',
      porta: 'Toque no meio de uma parede livre com 3 quadrados.',
      'janela-grande': 'Toque numa parede livre com 3 quadrados.',
      erase: 'Toque no objeto ou na linha que quer apagar.',
      paint: 'Toque em Cor da casa para mudar o telhado e a fachada.',
    }
    let tools = catalogue[tab]
      .filter(([id]) => id !== 'rodaVento' || g.mapa?.paginas.some((p) => p.id === 4 && p.atual))
      .map(([id, t, ic]) => b('pick:' + id, t, ic, id === tool ? 'selected' : ''))
      .join('')
    if (tab === 3 && temp.decor.some(([id]) => planta(id)))
      tools = b('plantas', 'Guardar plantas', 'leaf') + tools
    if (tab !== 1)
      tools =
        b('pick:move', 'Mover', 'move', tool === 'move' || picked >= 0 ? 'selected' : '') + tools
    if (furniture[tool])
      tools =
        '<div class="spin">' +
        b('rotate', 'Girar ' + Math.round(angle * 90) + '°', 'rotate-cw') +
        '</div>' +
        tools
    if (tool === 'oficinaLote' || tool === 'estufaLote')
      tools =
        b('anexo:esq', 'À esquerda', 'arrow-left') +
        b('anexo:dir', 'À direita', 'arrow-right') +
        tools
    if (cameraAberta) {
      tools =
        b('vista:mover', 'Mover', 'move', vista.girando ? '' : 'selected') +
        b('vista:girar', 'Girar e inclinar', 'move-3d', vista.girando ? 'selected' : '') +
        b('vista:inicio', 'Enquadrar', 'maximize') +
        b('visitarObra', 'Passear', 'footprints') +
        (g.mapa?.primeiras?.[editI] ? b('obraInicial', 'Primeira versão', 'star') : '') +
        (g.mapa?.anteriores?.[editI] ? b('obraAnterior', 'Versão anterior', 'undo-2') : '') +
        b('vista:cima', 'De cima', 'grid-3x3') +
        b('vista:q', '45°', 'rotate-ccw', '', 'aria-label="Girar à esquerda"') +
        b('vista:e', '45°', 'rotate-cw', '', 'aria-label="Girar à direita"') +
        b('vista:subir', 'Elevar', 'arrow-up') +
        b('vista:baixar', 'Baixar', 'arrow-down') +
        b(
          'soLote',
          soLote ? 'Mostrar casa' : 'Ver só o lote',
          soLote ? 'eye' : 'eye-off',
          soLote ? 'selected' : '',
        )
    }
    const scroll = $('#edit .tools>div:nth-child(2)')?.scrollLeft || 0
    $('#edit').innerHTML =
      '<div class="row"><div>' +
      b('cancel', '', 'x', '', 'aria-label="Sair sem salvar"') +
      b('undo', '', 'undo-2', '', 'aria-label="Desfazer" ' + (!history.length ? 'disabled' : '')) +
      b('redo', '', 'redo-2', '', 'aria-label="Refazer" ' + (!redo.length ? 'disabled' : '')) +
      '</div><div>' +
      b('minus', '', 'zoom-out', '', 'aria-label="Afastar"') +
      b('plus', '', 'zoom-in', '', 'aria-label="Aproximar"') +
      b(
        'roof',
        '<span>Telhado</span>',
        'house',
        showRoof ? 'selected' : '',
        'aria-label="Telhado"',
      ) +
      b('save', 'Salvar', 'check', 'finish') +
      '</div></div>' +
      '<div class="tools"><div class="tabs">' +
      b(
        'cameraLote',
        '<span>Câmera</span>',
        'camera',
        cameraAberta ? 'selected' : '',
        'aria-label="Câmera"',
      ) +
      ['Construir', 'Cores', 'Móveis', 'Jardim']
        .map((n, j) => b('tab:' + j, n, '', !cameraAberta && tab === j ? 'selected' : ''))
        .join('') +
      '</div><div>' +
      tools +
      (!cameraAberta && tab > 1
        ? b('pick:erase', 'Apagar', 'trash-2', tool === 'erase' ? 'selected' : '')
        : '') +
      '</div><p>' +
      (cameraAberta
        ? 'Arraste para ajustar a vista. Use dois dedos para o zoom. Toque em Câmera para voltar.'
        : showRoof
          ? 'Prévia da casa. Toque no telhado para continuar.'
          : mark
            ? 'Toque no segundo ponto.'
            : picked >= 0
              ? furniture[tool][1] + ' · Toque no novo lugar ou em Girar.'
              : hints[tool] ||
                (furniture[tool]
                  ? 'Toque para colocar. Arraste para mover a câmera.'
                  : 'Toque dentro de um cômodo para mudar o piso.')) +
      '</p></div>'
    const list = $('#edit .tools>div:nth-child(2)')
    list.scrollLeft = scroll
    const select = picked >= 0 ? null : list.querySelector('.selected')
    if (picked >= 0) list.scrollLeft = 0
    if (select) {
      const r = select.getBoundingClientRect(),
        v = list.getBoundingClientRect()
      const margin = list.querySelector('.spin')?.offsetWidth || 0
      if (r.left < v.left + margin || r.right > v.right)
        list.scrollLeft += r.left - v.left - margin - 10
    }
    buildings[editI].group.visible = !soLote
    buildings[editI].upper.visible = showRoof
    if (showRoof) ghost.visible = false
    layoutGrid.visible = !showRoof || soLote
    camDirty = true
  }
  function mutate(next) {
    if (next.ok === false) {
      toast(A.falaDaRecusa(next) || 'Escolha outro lugar.')
      return
    }
    const candidate = next.obra && next.ok ? { ...temp, obra: next.obra } : next
    if (candidate.obra !== temp.obra) {
      const plan = A.planta(candidate.obra, lots[editI])
      for (const entry of candidate.decor) {
        const msg = conflict(entry, candidate, plan, -1, true)
        if (msg && msg !== conflict(entry, temp, buildings[editI].plan, -1, true)) {
          toast('Mova primeiro o objeto ' + furniture[entry[0]][1] + '.')
          return false
        }
      }
    }
    ghost.visible = false
    history.push(temp)
    if (history.length > 60) history.shift()
    redo = []
    temp = candidate
    buildHouse(editI, temp)
    editDraw()
    return true
  }
  function visitarObra(andar) {
    visitandoObra = andar
    editing = !andar
    pointer = null
    vista.cancelar()
    layoutGrid.visible = !andar
    ghost.visible = false
    $('#edit').hidden = andar
    container.classList.toggle('editor', !andar)
    container.classList.toggle('visitandoObra', andar)
    buildHouse(editI, temp)
    if (andar) {
      place(lotX + 2.5, lotZ(editI) + 12.8)
      $('#dial').innerHTML = go('voltarObra', 'Voltar a construir', 'hammer')
      $('#motion').innerHTML = b('jump', 'Pular', 'arrow-up')
    } else {
      place(lotX, lotZ(editI))
      editDraw()
    }
  }
  function incluirAnexo(x, z) {
    const lote = lots[editI]
    const a = projetarAnexo(temp.obra, lote, x, z, tool === 'estufaLote')
    if (!a) return toast('Reserve uma área livre de 8 × 12 dentro do lote.')
    const planta = A.planta(a.obra, lote)
    const obra = { ...temp, obra: a.obra, decor: temp.decor.slice() }
    for (const m of a.decor) {
      if (conflict(m, obra, planta) || obra.decor.length >= 120)
        return toast('Libere espaço para os móveis do anexo.')
      obra.decor.push(m)
    }
    if (!accessible(obra, planta)) return toast('Mantenha um caminho entre o portão e as portas.')
    if (mutate(obra)) {
      tool = 'move'
      editDraw()
      toast('Anexo pronto. Use Passear para entrar ou Desfazer para retirar.')
    }
  }
  function editorAction(id, v) {
    if (id === 'anexo' && (tool === 'oficinaLote' || tool === 'estufaLote'))
      return incluirAnexo(v === 'esq' ? -15 : 7, -10)
    if (id === 'visitarObra') {
      visitarObra(true)
      return
    }

    if (id === 'cameraLote' || id === 'vista' || id === 'soLote') {
      if (id === 'cameraLote') {
        cameraAberta = !cameraAberta
        if (!cameraAberta) vista.acao('mover')
        soLote = false
      } else if (id === 'vista') vista.acao(v)
      else soLote = !soLote
      ghost.visible = false
      editDraw()
      if (id === 'cameraLote') $('#edit .tools>div:nth-child(2)').scrollLeft = 0
      return
    }
    if (id === 'undo' || id === 'redo') {
      picked = -1
      mark = null
      tool = 'move'
    }
    if (id === 'tab' || id === 'roof') {
      cameraAberta = false
      soLote = false
      vista.acao('mover')
    }
    if (id === 'plantas') {
      picked = -1
      tool = 'move'
      previaPlantas = true
      ghost.visible = false
      plantasGuardadas.clear()
      temp.decor.forEach(([tipo], i) => {
        if (planta(tipo)) plantasGuardadas.add(i)
      })
      previewJardim()
      return
    }
    if (id === 'guardarPlantas') {
      previaPlantas = false
      if (plantasGuardadas.size) mutate(semPlantas())
      else buildHouse(editI, temp)
      return
    }
    if (id === 'obraAnterior' || id === 'obraInicial') {
      const antiga = g.mapa?.[id === 'obraInicial' ? 'primeiras' : 'anteriores']?.[editI]
      if (antiga) {
        picked = -1
        mark = null
        tool = 'move'
        mutate(structuredClone(antiga))
        toast('Versão recuperada. Use Desfazer para voltar.')
      }
      return
    }
    if (id === 'cancel') {
      if (history.length) modal('discard')
      else endBuild(false)
      return
    }
    if (id === 'discard') {
      endBuild(false)
      return
    }
    if (id === 'save') {
      endBuild(true)
      return
    }
    if (!['rotate', 'plus', 'minus'].includes(id)) {
      if (picked >= 0) tool = 'move'
      picked = -1
    }
    if (id === 'undo' && history.length) {
      redo.push(temp)
      temp = history.pop()
      buildHouse(editI, temp)
    }
    if (id === 'redo' && redo.length) {
      history.push(temp)
      temp = redo.pop()
      buildHouse(editI, temp)
    }
    if (id === 'tab') {
      tab = +v
      tool = catalogue[tab][0][0]
      showRoof = false
    }
    if (id === 'pick') {
      tool = v
      showRoof = false
      if (v === 'paint') {
        showRoof = true
        mutate({ ...temp, roof: (temp.roof + 1) % 4 })
      }
    }
    if (id === 'rotate') {
      const old = angle
      angle = (Math.round(angle) + 1) % 4
      if (picked >= 0) {
        const [, x, z] = temp.decor[picked]
        if (!putDecor(x, z, true)) angle = old
      }
    }
    if (id === 'roof') showRoof = !showRoof
    if (id === 'minus' || id === 'plus') vista.acao(id)
    if (id !== 'plus' && id !== 'minus') mark = null
    ghost.visible = false
    editDraw()
  }
  function editPoint(e) {
    ray(e, editView())
    const q = caster.ray.intersectPlane(
      new T.Plane(new V(0, 1, 0), -layoutGrid.position.y),
      new V(),
    )
    if (!q) return
    return { x: q.x - lotX, z: q.z - lotZ(editI) }
  }
  function editClick(e) {
    if (showRoof) {
      showRoof = false
      editDraw()
      return
    }
    const q = editPoint(e)
    if (!q) return
    if (tool === 'move' || tool === 'erase') {
      buildings[editI].group.updateMatrixWorld(true)
      let item = caster
        .intersectObject(buildings[editI].group, true)
        .find((h) => h.object.userData.decorIndex != null)?.object.userData.decorIndex
      if (item == null) {
        const j = temp.decor.findIndex((d) =>
          overlapBox(boxOf(d), { x: q.x, z: q.z, w: 0.05, d: 0.05 }),
        )
        if (j >= 0) item = j
      }
      if (item != null) {
        if (tool === 'erase')
          return mutate({ ...temp, decor: temp.decor.filter((_, k) => k !== item) })
        picked = item
        tool = temp.decor[item][0]
        angle = temp.decor[item][3]
        editDraw()
        return
      }
      if (tool === 'move') return toast('Toque no objeto que deseja mover.')
    }
    let p = A.pontoMaisPerto(q.x, q.z),
      c = A.celulaEm(q.x, q.z),
      ar = A.arestaMaisPerto(q.x, q.z),
      l = lots[editI],
      o = temp.obra
    if (
      q.x < area.x0 - 0.25 ||
      q.z < area.z0 - 0.25 ||
      q.x > area.x1 + 0.25 ||
      q.z > area.z1 + 0.25
    ) {
      toast('Escolha um lugar dentro da grade.')
      return
    }
    if (tool === 'oficinaLote' || tool === 'estufaLote')
      return incluirAnexo(Math.round(q.x) - 4, Math.round(q.z) - 6)
    if (['room', 'wall', 'fence'].includes(tool)) {
      if (!mark) {
        mark = p
        ghost.material.color.set(0x175bfa)
        ghost.visible = true
        ghost.scale.set(0.57, 0.32, 0.57)
        ghost.position.set(lotX + p.x, layoutGrid.position.y + 0.15, lotZ(editI) + p.z)
        editDraw()
        return
      }
      const f = mark
      mark = null
      ghost.visible = false
      editDraw()
      if (tool === 'room') {
        if (abs(p.x - f.x) < 3 || abs(p.z - f.z) < 3)
          return toast('Deixe pelo menos 3 quadrados de cada lado.')
        const points = [f, { x: p.x, z: f.z }, p, { x: f.x, z: p.z }, f]
        for (let j = 1; j < 5; j++) {
          const a = points[j - 1],
            d = points[j],
            r = A.esticarParede(o, l, a, d)
          if (!r.ok && r.motivo !== 'nada') return mutate(r)
          if (r.ok) o = r.obra
        }
        if (o === temp.obra) return toast('Esse cômodo já existe.')
        const x0 = min(f.x, p.x),
          x1 = max(f.x, p.x),
          z0 = min(f.z, p.z),
          z1 = max(f.z, p.z),
          x = Math.floor((x0 + x1 - 1) / 2),
          z = Math.floor((z0 + z1 - 1) / 2)
        for (const ar of [
          { x, z: z1, eixo: 'x' },
          { x: x1, z, eixo: 'z' },
          { x: x0, z, eixo: 'z' },
          { x, z: z0, eixo: 'x' },
        ]) {
          const r = A.porAbertura(o, l, 'porta', ar)
          if (!r.ok || r.aviso) continue
          const proposal = { ...temp, obra: r.obra },
            plan = A.planta(r.obra, l)
          if (
            proposal.decor.some(
              (d) =>
                conflict(d, proposal, plan, -1, true) &&
                !conflict(d, temp, buildings[editI].plan, -1, true),
            )
          )
            continue
          if (accessible(proposal, plan)) {
            if (mutate(proposal)) toast('Cômodo criado com porta.')
            return
          }
        }
        if (mutate({ ...temp, obra: o })) toast('Adicione uma porta para entrar.')
        return
      }
      return mutate((tool === 'wall' ? A.esticarParede : A.esticarCerca)(o, l, f, p))
    }
    if (tool === 'porta' || tool === 'janela-grande') return mutate(A.porAbertura(o, l, tool, ar))
    if (['tabua', 'ladrilho', 'azulejo'].includes(tool)) {
      const plan = buildings[editI].plan,
        j = plan.comodoDe.get(A.chaveDaCelula(c))
      if (plan.comodos[j]?.quarto) return mutate({ ...temp, baseFloor: tool })
      return mutate(A.trocarPiso(o, l, c, tool))
    }
    if (tool === 'path') return mutate(A.pintarCaminho(o, l, [c], 'pedra'))
    if (tool === 'erase') {
      if (A.aberturaEm(o, ar) !== -1) return mutate(A.tirarAbertura(o, ar, l))
      if (o.caminhos.some((a) => a.x === c.x && a.z === c.z))
        return mutate(A.apagarNaCelula(o, c, []))
      if (A.chavesDosTrechos(o.cercas).has(A.chaveDaAresta(ar)))
        return mutate(A.apagarCerca(o, [ar]))
      return mutate(A.apagarParede(o, l, [ar]))
    }
    if (furniture[tool]) return putDecor(c.x + 0.5, c.z + 0.5)
  }
  function putDecor(x, z, rotate = false) {
    const item = [tool, x, z, angle],
      msg = conflict(item, temp, buildings[editI].plan, picked)
    if (msg) {
      toast(msg)
      return false
    }
    if (picked < 0 && temp.decor.length >= 120) return toast('O lote atingiu o limite de objetos.')
    const decor = temp.decor.slice()
    if (picked < 0) decor.push(item)
    else {
      if (item[0] === 'pot') originais.set(item, originais.get(decor[picked]) ?? decor[picked])
      decor[picked] = item
      if (!rotate) {
        picked = -1
        tool = 'move'
      }
    }
    return mutate({ ...temp, decor })
  }
  function preview(e) {
    ghost.visible = false
    camDirty = true
    if (!mark && !furniture[tool]) return
    const q = editPoint(e)
    if (!q || abs(q.x) > 16 || abs(q.z + 2) > 14) return
    let p = A.pontoMaisPerto(q.x, q.z),
      x = Math.floor(q.x) + 0.5,
      z = Math.floor(q.z) + 0.5,
      w,
      d,
      invalid = false
    if (mark) {
      let dx = p.x - mark.x,
        dz = p.z - mark.z
      if (tool !== 'room') {
        if (abs(dx) > abs(dz)) dz = 0
        else dx = 0
      }
      x = mark.x + dx / 2
      z = mark.z + dz / 2
      w = max(0.17, abs(dx))
      d = max(0.17, abs(dz))
      invalid = tool === 'room' && (w < 3 || d < 3)
      $('.tools p').textContent =
        (tool === 'room' ? w + ' × ' + d : max(w, d)) +
        ' m · ' +
        (invalid ? 'Use pelo menos 3 × 3.' : 'Toque para confirmar.')
    } else {
      const item = [tool, x, z, angle]
      ;({ w, d } = boxOf(item))
      invalid = !!conflict(item, temp, buildings[editI].plan, picked)
    }
    ghost.material.color.set(invalid ? 0xe83d52 : 0x175bfa)
    ghost.visible = true
    ghost.scale.set(w, 0.08, d)
    ghost.position.set(lotX + x, layoutGrid.position.y + 0.05, lotZ(editI) + z)
  }
  function editView() {
    const w = renderer.domElement.clientWidth,
      h = renderer.domElement.clientHeight,
      top = $('#edit .row').getBoundingClientRect().bottom - $('#bar').offsetHeight + 8,
      bot = $('.tools').getBoundingClientRect().top - $('#bar').offsetHeight - 8
    const { x, z, dx, dy, dz, escala: scale, giro } = vista.ajustar(w, bot - top)
    const mid = (top + bot) / 2
    Object.assign(editCam, {
      left: -w / 2 / scale,
      right: w / 2 / scale,
      top: mid / scale,
      bottom: (mid - h) / scale,
    })
    const cx = lotX + x,
      cz = lotZ(editI) - 2 + z,
      cy = layoutGrid.position.y + 2
    editCam.position.set(cx + dx, cy + dy, cz + dz)
    editCam.up.set(-sin(giro), 0, -cos(giro))
    editCam.lookAt(cx, cy, cz)
    editCam.updateProjectionMatrix()
    editCam.updateMatrixWorld()
    return editCam
  }

  // Primeira aventura e atividades livres
  let spans = [],
    started = -50,
    bridgeSolids = [],
    prize,
    beam,
    trail = new T.Group(),
    feedback = '',
    tokens = [],
    atSite = '',
    challenge = 0,
    frutaPerto = false,
    quiet = false
  const gems = [
    [-16, 16],
    [40, 34],
    [-62, 16],
    [-138, 80],
    [19, 195],
    [119, 139],
    [-95, -70],
    [118, -74],
    [-148, -114],
    [3, -155],
    [-100, -635],
    [-83, -737],
    [-12, -830],
    [114, -742],
    [157, -616],
    [-147, -830],
    [72, -558],
    [113, -855],
    [-19, -708],
    [0, -494],
  ]
  const macas = []
  function atualizarPomar() {
    macas.forEach((o, j) => {
      o.visible = !!challenge && j === g.fruit
    })
    camDirty = true
  }
  function initExtra() {
    cenario = montarSinais({ scene, land, solid, shape, mesh, cube, paint, sinais })
    recantos = montarRecantos({ scene, land, solid, shape, cube, mesh, paint, livro })
    for (const [x, z] of [
      [-92, -75],
      [-96, -73],
      [-98, -78],
      [-95, -81],
      [-91, -80],
      [-88, -77],
    ]) {
      macas.push(shape('berry', x, land(x, z) + 0.9, z, 1.12))
    }
    atualizarPomar()
    scene.add(trail)
    aguas = montarAgua({
      scene,
      land,
      mesh,
      shape,
      cube,
      solid,
      atualizar: () => {
        camDirty = true
      },
    })
    aguas.conectarParque(parque)
    canoa = criarCanoa({ scene, shape, land, enquadrar: aguas.enquadrar })
    const pts = []
    for (let j = 0; j < 900; j++)
      pts.push(-102 + between(-96, 96), land(-102, -636) + between(6, 86), -636 - between(16, 92))
    const starGeo = new T.BufferGeometry()
    starGeo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    stars = new T.Points(starGeo, new T.PointsMaterial({ color: 0xfff2a6, size: 0.29, fog: false }))
    scene.add(stars)

    for (const p of A.modulosDaPonte(bridge)) {
      const o = new T.Group()
      o.position.set(p.x, p.y, p.z)
      o.rotation.x = -p.inclinacao
      scene.add(o)
      spans.push(o)
      for (let j = 0; j < 9; j++)
        cube(
          o,
          0,
          -0.12,
          ((j - 4) * p.comprimento) / 9,
          5,
          0.4,
          p.comprimento / 9 - 0.012,
          j % 2 ? '#d98947' : '#eba764',
        )
      for (const k of [-2.4, 2.4]) {
        cube(o, k, 0.64, 0, 0.24, 1.68, 0.24, '#743a1c')
        cube(o, k, 1.37, 0, 0.35, 0.15, 0.35, '#ffe8a2')
        for (const y of [0.5, 1.1]) cube(o, k, y, 0, 0.1, 0.13, p.comprimento + 0.03, '#ffe3a1')
      }
      consolidate(o)
    }
    beam = mesh(
      new T.SphereGeometry(1.56, 16, 12),
      new T.MeshBasicMaterial({ color: 0xfff487 }),
      10,
      land(10, -23) + 19.7,
      -23,
    )
    for (const [x, z] of gems) {
      const y = land(x, z)
      const o = shape('box', x, y, z, 1.13, 0.35),
        j = mesh(
          new T.OctahedronGeometry(0.43),
          new T.MeshBasicMaterial({ color: 0xffcf00 }),
          x,
          y + 2,
          z,
        )
      tokens.push({ x, z, o, j })
    }
    syncExtra()
  }
  function syncExtra() {
    const opened = ponteAberta(g)
    tokens.forEach(({ o, j }, i) => {
      o.visible = j.visible = !g.found.includes(i)
    })
    beam.visible = opened
    for (const o of spans) o.visible = opened
    for (const a of bridgeSolids) world.removeCollider(a, true)
    bridgeSolids = []
    if (opened) {
      const desnivel = bridge.destino.y - bridge.origem.y
      const a = R.ColliderDesc.cuboid(
          bridge.largura / 2,
          0.26,
          Math.hypot(bridge.comprimento, desnivel) / 2 + 0.23,
        ).setTranslation(0, (bridge.origem.y + bridge.destino.y) / 2 + 0.08 - 0.26, (bz + ez) / 2),
        ang = Math.atan2(desnivel, bridge.comprimento)
      a.setRotation({ x: sin(ang / 2), y: 0, z: 0, w: cos(ang / 2) })
      bridgeSolids.push(world.createCollider(a))
    }
    world.step()
    camDirty = true
  }
  function visit(i, j) {
    if (i && !ponteAberta(g)) return toast('Ajude a Capi e acenda o Farol para abrir a ponte.')
    if (ride || running) return
    naTorre = false
    mission = false
    quiet = g.free = g.phase === 3
    feedback = ''
    const [, x, z] = sites[i][j]
    place(x, z + offset(i), j === 0 ? -0.38 : 0)
    if (i && j === 2) place(-88, -735, 0)
    if (i === 0 && j === 2) {
      place(62, 28, 0)
      zoom = 15
      pitch = 0.33
    }
    if (!i && j === 1) place(11, 30, 0.18)
    if (!i && j === 15) {
      yaw = 1.25
      user.angle = -1.6
    }
    if (j >= 13) {
      zoom = cam.aspect < 0.75 ? 16 : 9
      pitch = 0.29
    }
    if (j === 12) {
      pitch = 0.5
      zoom = 8
    }
    if (!i && j === 3) {
      pitch = 0.5
      zoom = 9
    }
    if (i && j === 10) {
      place(70, -562)
      pitch = 0.52
      zoom = cam.aspect < 0.8 ? 15 : 10
    }
    if (i && j === 7) place(11, -669, 0)
    if (i && j === 2) {
      pitch = 0.41
      yaw = 0.15
      user.angle = yaw + 0.25
    }
    if (!i && j === 5) {
      yaw = PI - 0.19
      zoom = 13
      pitch = 0.32
      user.angle = yaw + 0.23
    }
    if (!i && j === 9) {
      pitch = 0.21
      zoom = 25
    }
    if (!i && j === 8) {
      place(10, -13)
      zoom = 14
      if (sinais.bandeira) {
        pitch = 0.13
        zoom = 19
      }
    }
    if (i && j === 5) {
      place(153, -619)
      zoom = 17
      pitch = 0.17
    }
    if (i && j === 8) place(10, -706)
    if (i && g.phase === 5) g.phase = 6
    if (!challenge) atualizarPomar()
    safeLanding()
    proximity(true)
    g.pos = [user.x, user.z, yaw]
    save()
    renderHUD()
  }
  function goQuest() {
    switch (g.phase) {
      case 0:
        visit(0, 1)
        g.phase = 1
        break
      case 1:
        g.phase = 2
        break
      case 2:
        challenge = 0
        if (faixa === 'inventor') {
          g.dirs = [-1, -1]
          g.mode = 'sign'
        }
        place(10, -671)
        mission = true
        g.faixaDaTrilha = faixa
        g.phase = 3
        break
      case 3:
        mission = true
        place(10, -671)
        break
      case 4:
        if (atSite !== '0:8') {
          place(10, -13)
          safeLanding()
          proximity(true)
          break
        } else {
          g.phase = 5
          started = time
          syncExtra()
          place(0, bz + 4)
          ride = { type: 'bridge', t: time }
        }
        break
      case 5:
        ride = { type: 'cross', t: time }
        place(0, bz + 1)
        break
      default:
        modal('map')
        return
    }
    quiet = g.free = false
    save()
    renderHUD()
  }
  function missionUI() {
    let a = '',
      h,
      d,
      m = g.mode,
      v = band === 2
    if (!band) {
      h =
        faixa === 'explorador'
          ? g.dirs[0]
            ? 'E a segunda curva?'
            : 'Qual é a primeira curva?'
          : 'Por onde a Capi vai?'
      d = proposta.objetivo
      a = b('go:l', 'Esquerda', 'arrow-left') + b('go:r', 'Direita ' + ico('arrow-right'))
    }
    if (faixa === 'realizador' && g.etapa === 1) {
      h = 'Revisão final'
      d = 'Qual aviso orienta alguém sem som e sem cores?'
      a = b('incompleto', 'Luz e som', 'volume-2') + b('validar', 'Seta e texto', 'arrow-right')
    } else if (band === 1 && !m) {
      h = 'Crie as placas da trilha'
      d = 'Qual sinal a Capi deve seguir?'
      a = ['Folha', 'Estrela', 'Patinha']
        .map((t, j) => b('symbol:' + j, t, ['leaf', 'star', 'paw-print'][j]))
        .join('')
    } else if (v && !m) {
      h = 'Para quem é o guia?'
      d = 'Você vai testar uma rota e depois adaptá-la a um visitante.'
      a = b('mode:gray', 'Sem cor', 'palette') + b('mode:mute', 'Sem som', 'volume-x')
    } else if (v && g.weather && !g.signal) {
      h = 'Como sinalizar um desvio?'
      d = m === 'gray' ? 'A pessoa vê o mapa sem cor.' : 'A pessoa usa o mapa sem som.'
      a =
        b(
          'bad',
          m === 'gray' ? 'Só com cores' : 'Só com som',
          m === 'gray' ? 'palette' : 'volume-2',
        ) + b('signal', 'Com um X', 'x')
    } else if (band) {
      h =
        faixa === 'inventor'
          ? 'Corrija a placa'
          : faixa === 'arquiteto'
            ? g.weather
              ? 'Planeje o desvio'
              : 'Planeje a rota'
            : v
              ? g.weather
                ? 'Teste 2 · Desvio ' + (m === 'gray' ? 'sem cor' : 'sem som')
                : 'Teste 1 · Rota inicial'
              : 'Monte o caminho'
      d = g.weather ? 'A passagem mudou. Ajuste as duas direções.' : proposta.objetivo
      for (let j = 0; j < 2; j++)
        a +=
          '<div class="pair"><strong>' +
          (j + 1) +
          'ª placa</strong>' +
          [-1, 1]
            .map((k) =>
              b(
                'turn:' + j + (k < 0 ? 'l' : 'r'),
                '',
                k < 0 ? 'arrow-left' : 'arrow-right',
                g.dirs[j] === k ? 'selected' : '',
                'aria-label="' +
                  (j + 1) +
                  'ª placa para a ' +
                  (k < 0 ? 'esquerda' : 'direita') +
                  '"',
              ),
            )
            .join('') +
          '</div>'
      a += b('test', 'Testar', 'play', 'primary', g.dirs.includes(0) ? 'disabled' : '')
    }
    if (running) {
      a = ''
      d = 'A Capi está seguindo as placas…'
    }
    $('#view').classList.toggle('grayscale', v && g.weather && m === 'gray')
    puzzleSigns()
    return [h, feedback || d, a]
  }
  function setRock() {
    for (const o of [trunk, alternate]) {
      const desvio = !mission && livro.rotaFinal ? livro.rotaFinal[0] === 1 : g.weather
      const active = o === trunk ? !desvio : desvio
      if (o.collider.isEnabled() !== active) {
        o.collider.setEnabled(active)
        world.step()
      }
      o.visible = active
    }
  }
  function puzzleSigns() {
    for (const o of [...trail.children]) {
      trail.remove(o)
      o.material.map?.dispose()
      o.material.dispose()
    }
    setRock()
    if (!mission && g.phase < 4 && !ponteAberta(g)) return
    const direcoes = !mission && livro.rotaFinal ? livro.rotaFinal : g.dirs
    const k = (!mission && livro.rotaFinal ? livro.rotaFinal[0] === 1 : g.weather) ? 1 : -1
    function label(x, z, text, color = '#fff5bf', symbol = '') {
      const c = document.createElement('canvas')
      c.width = 256
      c.height = 160
      const q = c.getContext('2d')
      q.fillStyle = '#79401c'
      q.beginPath()
      q.roundRect(0, 0, 256, 160, 24)
      q.fill()
      q.fillStyle = color
      q.beginPath()
      q.roundRect(10, 10, 236, 136, 19)
      q.fill()
      q.fillStyle = '#092357'
      q.textAlign = 'center'
      q.font = '900 113px sans-serif'
      q.fillText(text, symbol ? 169 : 128, 113)
      if (text === '←' || text === '→') {
        q.strokeStyle = '#092357'
        q.lineWidth = 5
        q.strokeText(text, symbol ? 169 : 128, 113)
      }
      const t = new T.CanvasTexture(c)
      t.colorSpace = T.SRGBColorSpace
      if (symbol) {
        const im = new Image()
        im.onload = () => {
          q.drawImage(im, 24, 44, 70, 70)
          t.needsUpdate = true
        }
        im.src =
          'data:image/svg+xml,' +
          encodeURIComponent(
            ico(symbol).replace(
              '<svg',
              '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" fill="none" stroke="#175bfa" stroke-width="2.5"',
            ),
          )
      }
      const o = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false }))
      o.position.set(x, land(x, z - 700) + 2, z - 700)
      if (mission) {
        o.scale.set(5, 3.125, 1)
        o.renderOrder = 100
      } else {
        o.scale.set(1.54, 0.96, 1)
        o.material.depthTest = true
        o.position.y -= 0.35
      }
      trail.add(o)
    }
    if (!g.weather || g.signal) label(10 - k * 7, 11, '×', '#ffdf91')
    if (!band && mission) {
      if (faixa === 'explorador' && g.dirs[0]) {
        label(10, 20, '←')
        label(-1, 5, '←')
        label(6, 5, '→')
      } else {
        label(4, 20, '←')
        label(16, 20, '→')
      }
    } else if (g.mode || g.phase >= 4 || ponteAberta(g)) {
      for (let j = 0; j < 2; j++)
        label(
          j ? 10 + (direcoes[0] || k) * 7 : 10,
          j ? 5 : 20,
          direcoes[j] === 1 ? '→' : direcoes[j] ? '←' : String(j + 1),
          '#fffcdd',
          band === 1 ? ['leaf', 'star', 'paw-print'][g.mark] : '',
        )
    }
    camDirty = true
  }
  function missionAction(id, v) {
    if (running) return
    feedback = ''
    if (id === 'symbol') {
      g.mode = 'sign'
      g.mark = +v
    }
    if (id === 'mode') g.mode = v
    if (id === 'signal') g.signal = true
    if (id === 'bad')
      feedback =
        g.mode === 'gray'
          ? 'As cores parecem iguais. Tente uma forma.'
          : 'Sem áudio, o aviso não chega. Use uma marca visível.'
    if (id === 'turn') g.dirs[Number(v[0])] = v[1] === 'l' ? -1 : 1
    if (id === 'incompleto') feedback = 'Sem som e sem cores, procure uma forma com uma instrução.'
    if (id === 'validar' && faixa === 'realizador' && g.etapa === 1) {
      g.etapa = 2
      resgate()
      return
    }
    if (id === 'go') {
      const lado = v === 'l' ? -1 : 1
      if (faixa === 'explorador') {
        if (!g.dirs[0]) {
          if (lado === 1) feedback = 'Uma pedra! Tente a outra seta.'
          else g.dirs = [-1, 0]
          save()
          renderHUD()
          return
        }
        g.dirs[1] = lado
      } else g.dirs = [lado, 1]
    }
    if (id === 'test' || id === 'go') {
      const [a] = g.dirs,
        error = avaliarRota(g.dirs, g.weather),
        blocked = error === 1,
        miss = error === 2
      const points = [
        [10, 25],
        [10, 21],
        [10 + a * 7, 15],
      ]
      if (!blocked) points.push([10 + a * 7, 6], miss ? [10 + a * 15, 1] : [10, -8])
      livro.primeiraRota ??= [...g.dirs]
      running = { t: time, pts: points, error }
    }
    save()
    renderHUD()
  }
  function walkMission() {
    const a = running
    capi.scale.setScalar((mission ? 3.54 : 1.67) / files.capi.d[1])
    pup.scale.setScalar((mission ? 2.03 : 0.8) / files.dog.d[1])
    if (!mission) {
      capi.rotation.y = pup.rotation.y = 0
      const z = g.phase >= 4 || ponteAberta(g) ? -709 : -675
      capi.position.set(9, land(9, z), z)
      pup.position.set(11, land(11, z), z)
      stepAnim(capi, false)
      stepAnim(pup, false)
      return
    }
    const t = a ? min(1, (time - a.t) / (opts.reduce ? 0.36 : a.pts.length * 0.62)) : 0
    function follow(o, k) {
      const points = a
          ? a.pts
          : [
              [10, 25],
              [10, 24],
            ],
        f = clamp(t * (points.length - 1) - k * 0.24, 0, points.length - 1),
        j = min(points.length - 2, Math.floor(f)),
        [x, z] = points[j],
        [xx, zz] = points[j + 1],
        u = mix(x, xx, f - j) + k * 1.3,
        v = mix(z, zz, f - j) - 700
      o.position.set(u, land(u, v), v)
      o.rotation.y = a ? atan2(xx - x, zz - z) : 0
      stepAnim(o, !!a && !opts.reduce)
    }
    follow(capi, 0)
    follow(pup, 1)
    if (t === 1) {
      running = null
      if (a.error)
        feedback =
          a.error === 1
            ? 'Tem uma pedra! Troque a primeira direção.'
            : 'A trilha termina aqui. Troque a segunda direção.'
      else if ((band === 2 || faixa === 'arquiteto') && !g.weather) {
        g.weather = true
        g.signal = faixa === 'arquiteto'
        feedback =
          faixa === 'arquiteto'
            ? 'Uma pedra fechou a passagem. Refaça a rota.'
            : 'A primeira rota funcionou. Uma pedra fechou a passagem. Como avisar?'
      } else if (faixa === 'realizador') {
        g.etapa = 1
      } else return resgate()
      save()
      renderHUD()
    }
  }
  function resgate() {
    mission = false
    livro.rotaFinal = [...g.dirs]
    const revisita = ponteAberta(g)
    g.phase = revisita ? 6 : 4
    if (revisita) place(10, -706)
    else place(11, 30, 0.18)
    safeLanding()
    g.pos = [user.x, user.z, yaw]
    proximity(true)
    puzzleSigns()
    setRock()
    $('#view').classList.remove('grayscale')
    toast(revisita ? 'Novo caminho guardado no Livro Dourado!' : 'Você encontrou a primeira luz!')
    if (save()) void perfil.confirmar()
    renderHUD()
  }
  let naTorre = false,
    localAtual = '',
    sequencia = retomarEnigma(faixa, g.enigma),
    aviso = ''
  const visita = visitas[faixa]
  const salas = {
    patio: ['Salão real', 112, -96, 'castle'],
    biblioteca: ['Biblioteca', 102, -103, 'book-open'],
    escada: ['Torre do Sol', 122, -102, 'chevrons-up'],
    real: ['Trono', 112, -106, 'star'],
    passagem: ['Passagem secreta', 102, -110, 'gem'],
    saida: ['Sair do castelo', 112, -82, 'door-open'],
  }
  function painelLocal() {
    const atracao = atracoes.find((a) => a.id === localAtual)
    const mais = b('parque', 'Parque', 'ferris-wheel')
    if (atracao)
      return [
        atracao.nome,
        band === 0 ? 'Toque em Brincar.' : '',
        go('embarcar', 'Brincar', 'play') + mais,
      ]
    const salasBtn = b('castelo', 'Salas', 'castle')
    switch (localAtual) {
      case 'parque':
        return [
          'Parque de diversões',
          (g.brinquedos?.length ?? 0) + ' de ' + atracoes.length + ' brinquedos',
          go('parque', 'Brinquedos', 'ticket'),
        ]
      case 'castelo':
        return ['Castelo do Sol', '', go('sala:patio', 'Entrar', 'door-open')]
      case 'trono':
        return ['Trono real', '', go('sentar', 'Sentar', 'star') + salasBtn]
      case 'torre':
        return ['Torre do Sol', '', go('subir', 'Subir', 'chevrons-up') + salasBtn]
      case 'mirante':
        return [
          'Torre da Lua',
          '',
          go('olhar', 'Ver o parque', 'eye') + b('descer', 'Descer', 'arrow-down'),
        ]
      case 'passarela':
        return [
          'Passarela das torres',
          'Siga até a luneta na outra ponta.',
          go('descer', 'Descer', 'arrow-down'),
        ]
      case 'livros':
        return [
          'Biblioteca',
          g.castelo ? 'A estante se abriu.' : 'Há um segredo nos livros.',
          (g.castelo
            ? go('sala:passagem', 'Passar')
            : go('enigma', sequencia ? 'Continuar' : 'Investigar', 'book-open')) + salasBtn,
        ]
      case 'tesouro':
        return [
          g.castelo === 2 ? 'Tesouro encontrado!' : 'Tesouro do castelo',
          '',
          (g.castelo === 2 ? '' : go('tesouro', 'Abrir', 'gift')) + salasBtn,
        ]
      default:
        return [
          'Salão real',
          'Explore as salas e procure a passagem.',
          go('castelo', 'Salas', 'castle'),
        ]
    }
  }
  function menuLocal(id, row) {
    if (id === 'parque')
      return [
        'Parque de diversões',
        '<p class="selos">' +
          ico('ticket') +
          ' ' +
          (g.brinquedos?.length ?? 0) +
          ' de ' +
          atracoes.length +
          ' brinquedos visitados</p><p>' +
          visita.ajuda +
          '</p><div class="atracoes">' +
          atracoes
            .map((a, i) =>
              b(
                'estacao:' + a.id,
                a.nome,
                g.brinquedos?.includes(i) ? 'circle-check' : a.icone,
                g.brinquedos?.includes(i) ? 'selected' : '',
                'aria-label="' + a.nome + (g.brinquedos?.includes(i) ? ', visitado' : '') + '"',
              ),
            )
            .join('') +
          '</div>',
      ]
    if (id === 'cavalos')
      return [
        'Escolha um cavalinho',
        '<div class="atracoes">' +
          ['Coral', 'Dourado', 'Verde', 'Azul', 'Violeta', 'Rosa']
            .map((cor, i) => b('cavalo:' + i, '<i class="sela"></i>' + cor))
            .join('') +
          '</div>',
      ]
    if (id === 'castelo')
      return [
        'Castelo do Sol',
        (g.castelo
          ? row('repetir', 'Refazer o enigma', 'Sua passagem continua aberta.', 'rotate-ccw')
          : '') +
          Object.entries(salas)
            .map(([k, [nome, , , ic]]) =>
              k === 'passagem' && !g.castelo ? '' : row('sala:' + k, nome, '', ic),
            )
            .join(''),
      ]
    return [
      'O segredo da estante',
      '<p>' +
        visita.pista +
        '</p><p role="status">' +
        (aviso || (sequencia ? 'Continue de onde parou.' : 'Escolha os símbolos na ordem.')) +
        '</p><div class="simbolos">' +
        simbolos.map((n, i) => b('simbolo:' + i, n, ['sun', 'moon', 'star'][i])).join('') +
        '</div><p>' +
        sequencia.length +
        ' de ' +
        visita.codigo.length +
        '</p><div class="passos" aria-label="Símbolos escolhidos">' +
        Array.from(visita.codigo, (_, i) => {
          const n = sequencia[i]
          return n === undefined
            ? '<span>' + (i + 1) + '</span>'
            : '<span class="feito" role="img" aria-label="' +
                simbolos[n] +
                '">' +
                ico(['sun', 'moon', 'star'][n]) +
                '</span>'
        }).join('') +
        '</div>' +
        row('pista', 'Ver sequência', '', 'lightbulb'),
    ]
  }
  function levar(x, z) {
    place(x, z)
    safeLanding()
    proximity(true)
    remember()
  }
  function iniciar(tipo, titulo, atracao, indice = 0) {
    remember()
    ride = {
      type: tipo,
      tipoParque: true,
      cansado: cuidados.energia <= 20,
      titulo,
      atracao,
      indice,
      fracao: 0,
      lento: opts.reduce,
      t: time,
    }
    io = {}
    velocity = { x: 0, z: 0 }
    goal = null
    joy = [0, 0]
    if (atracao) {
      g.rides++
      g.brinquedos ??= []
      const i = atracoes.indexOf(atracao)
      const novo = !g.brinquedos.includes(i)
      if (novo) g.brinquedos.push(i)
      if (save() && novo) void perfil.confirmar()
    }
    renderHUD()
  }
  function acaoLocal(id, v) {
    if (ride?.tipoParque && id === 'ritmo') {
      ride.lento = !ride.lento
      renderHUD()
      return true
    }
    if (ride?.tipoParque && id === 'parque') {
      modal('parque')
      return true
    }
    if (ride?.tipoParque && (id === 'estacao' || id === 'portao')) desembarcar()
    if (ride || mission || running) return false
    const a = atracoes.find((a) => a.id === localAtual)
    if (id === 'parque' || id === 'castelo' || id === 'enigma') {
      aviso = ''
      modal(id)
    } else if (id === 'portao') visit(0, 9)
    else if (id === 'estacao') {
      const destino = atracoes.find((item) => item.id === v)
      if (destino) {
        challenge = 0
        levar(destino.x, destino.z)
        if (destino.id === 'trem') {
          yaw = PI
          user.angle = PI
          remember()
        }
        zoom = destino.id === 'roda' ? 17 : 11
        pitch = 0.26
      }
    } else if (id === 'embarcar' && a) {
      if (a.id === 'carrossel') modal('cavalos')
      else iniciar(a.id, a.nome, a)
    } else if (id === 'cavalo' && a?.id === 'carrossel') iniciar(a.id, a.nome, a, +v)
    else if (id === 'sala' && salas[v]) {
      if (v === 'passagem' && !g.castelo) return true
      const [, x, z] = salas[v]
      levar(x, z)
    } else if (id === 'repetir' && g.castelo) {
      levar(102, -103)
      aviso = ''
      modal('enigma')
    } else if (id === 'olhar' && naTorre && localAtual === 'mirante')
      iniciar('mirante', 'Vista do parque')
    else if (id === 'sentar' && localAtual === 'trono') iniciar('trono', 'Trono real')
    else if (id === 'subir' && localAtual === 'torre') iniciar('escada', 'Subindo a torre')
    else if (id === 'descer' && naTorre) levar(122, -102)
    else if (id === 'pista') {
      aviso = visita.codigo
        .split('')
        .map((n) => simbolos[n])
        .join(' → ')
      modal('enigma', 'pista')
    } else if (id === 'simbolo' && localAtual === 'livros') {
      const resposta = testarSequencia(faixa, sequencia, v)
      sequencia = resposta.atual
      aviso = resposta.erro ? 'Tente outro símbolo. Mantive os acertos.' : 'Muito bem! Continue.'
      if (resposta.abriu) {
        const repetiu = !!g.castelo
        sequencia = ''
        delete g.enigma
        if (!repetiu) {
          g.castelo = 1
          parque.abrir(true)
          world.step()
        }
        if (save()) void perfil.confirmar()
        dlg.close()
        renderHUD()
        toast(repetiu ? 'Você resolveu o enigma de novo!' : 'Você abriu a passagem secreta!')
      } else {
        if (!resposta.erro) {
          g.enigma = { faixa, acertos: sequencia.length }
          save()
        }
        modal('enigma', 'simbolo:' + v)
      }
    } else if (id === 'tesouro' && localAtual === 'tesouro' && g.castelo === 1) {
      g.castelo = 2
      parque.abrir(true, true)
      const gravou = save()
      if (gravou) void perfil.confirmar()
      renderHUD()
      toast(gravou ? 'Tesouro do Sol registrado no diário!' : 'Tesouro encontrado nesta sessão.')
    } else return false
    return true
  }
  function desembarcar() {
    const a = ride.atracao
    const mirante = ride.type === 'mirante'
    ride = null
    if (mirante) {
      proximity(true)
      return
    }
    parque.zerar()
    if (a) levar(a.x, a.z)
    else levar(localAtual === 'trono' ? 112 : 122, localAtual === 'trono' ? -106 : -102)
  }
  function poseDoPasseio() {
    if (uso)
      return { deitar: 'deitado', sentar: 'sentado', brincar: 'dancar', comer: 'comemorar' }[
        uso.jeito
      ]
    if (ride?.type === 'sail') return 'sentado_no_barco'
    if (!ride && !mission && !editing) {
      if (time - trocaAgua < 0.36 && !nadando) return molhado ? 'entrar_na_agua' : 'sair_da_agua'
      if (nadando) return hypot(velocity.x, velocity.z) > 0.18 ? 'nadar' : 'boiar'
      if (molhado) return 'andar_na_agua'
    }
    if (!ride?.tipoParque) return
    if (ride.type === 'escada') return 'subir_escada'
    if (ride.type === 'baloes' || ride.type === 'mirante') return 'parado_relaxado'
    if (ride.type === 'carrossel') return 'montado_largo'
    if (ride.type === 'pulo') return saltoNaLona(ride.fracao).pose
    if (ride.type === 'toboga') return poseEscorregador(ride.fracao)
    return 'sentado'
  }
  function quadroLocal(dt) {
    if (ride.atracao) {
      ride.fracao = min(1, ride.fracao + dt / (ride.atracao.segundos * (ride.lento ? 1.55 : 1)))
      if (ride.fracao >= 1) {
        desembarcar()
        return true
      }
      parque.animar(ride.type, ride.fracao, ride.indice, hero, cam, opts.reduce, time, ride.lento)
      if (ride.type === 'toboga') {
        stepAnim(hero, false)
        if (ride.fracao < 0.42) {
          const progresso = ride.fracao / 0.42
          personalizado?.subirDegraus(progresso * 12, 1, 0.27)
        }
      }
      if (ride.type === 'pulo') {
        stepAnim(hero, false)
        if (personalizado) hero.position.y -= personalizado.alturaDaSola()
      }
    } else if (ride.type === 'mirante') {
      hero.visible = false
      cam.position.set(101, parque.piso + 13, -104)
      cam.lookAt(68, 11, 14)
    } else if (ride.type === 'trono') {
      hero.position.set(112, parque.piso + 0.85, -108.32)
      hero.rotation.y = 0
      cam.position.set(113, parque.piso + 3.25, -103.8)
      cam.lookAt(112, parque.piso + 1.6, -109)
    } else {
      const duracao = time - ride.t
      const pausa = ride.cansado ? clamp(duracao - 1.65, 0, 1.45) : 0
      const f = opts.reduce ? 1 : min(1, (duracao - pausa) / 3.3)
      hero.position.set(122, parque.piso + f * 9.1, -104.5)
      hero.rotation.y = PI
      personalizado?.subirDegraus(f * 21, -1, 0.15)
      cam.position.set(118, parque.piso + 7, -96)
      cam.lookAt(122, parque.piso + 5, -105)
      if (f === 1) {
        ride = null
        place(122, -108, PI)
        naTorre = true
        user.y = parque.piso + 9.06
        pitch = 0.33
        proximity(true)
        return true
      }
    }
    return false
  }

  function irAoMiranteAereo() {
    const { x, z } = lugares[ride.parada]
    place(x, z + offset(ride.parada >> 1))
    ride.t = time
    nearLabel = ride.parada < 2 ? 'Ilha Faísca' : 'Bosque dos Bichos'
    renderHUD()
  }
  const destinos = ['0:5', '1:2', '0:15']
  function embarcar(i) {
    remember()
    ride = canoa.iniciar(i, opts.reduce)
    const p = passeio(i, ride.fase)
    place(p.x, p.z)
    user.y = nivel(p.x, p.z)
    renderHUD()
  }
  function activity() {
    const [i, j] = atSite.split(':').map(Number)
    if (challenge && frutaPerto) {
      g.fruit++
      if (g.fruit >= 6) {
        challenge = 0
        g.fruit = 0
        toast('Cesta cheia! Você colheu 6 maçãs.')
      }
      atualizarPomar()
      save()
      proximity(true)
      return
    }
    if (i === 0 && j === 7) {
      challenge = 1
      if (g.fruit >= 6) g.fruit = 0
      atualizarPomar()
      proximity(true)
    }
    if (destinos.includes(atSite)) return embarcar(destinos.indexOf(atSite))
    if (i === 1 && j === 1) {
      ride = { type: 'night', t: time }
      place(-102, -636)
    }
    if (i === 1 && j === 5) {
      ride = { type: 'look', t: time }
      place(153, -620)
    }
    save()
    renderHUD()
  }

  // Interface da plataforma e controles de entrada
  const ico = (id) =>
    '<svg viewBox="0 0 24 24" aria-hidden="true">' + (glyphs[id] || glyphs.star) + '</svg>'
  const b = (id, t, ic = '', s = '', attr = '') =>
      '<button data-id="' +
      id +
      '" class="' +
      s +
      '" ' +
      attr +
      '>' +
      (ic ? ico(ic) : '') +
      t +
      '</button>',
    go = (id, t, ic = 'arrow-right') => b(id, t + ico(ic), '', 'primary')
  const dlg = $('dialog')
  const plantasGuardadas = new Set()
  function semPlantas() {
    return {
      ...temp,
      decor: temp.decor.filter((item, i) => !plantasGuardadas.has(i) || !planta(item[0])),
    }
  }
  function previewJardim() {
    buildHouse(editI, semPlantas())
    modal('plantas')
  }
  function cancelarPrevia() {
    if (!previaPlantas || !editing) return
    previaPlantas = false
    buildHouse(editI, temp)
    editDraw()
  }
  dlg.addEventListener('cancel', cancelarPrevia, { signal })
  let hunting = false,
    timer = 0,
    nearToken = -1,
    nearPet = -1,
    nearLabel = '',
    updated = 0,
    joy = [0, 0],
    pointer = null
  function toast(t) {
    clearTimeout(timer)
    $('#note').hidden = false
    $('#note').textContent = t
    timer = setTimeout(() => ($('#note').hidden = true), 3200)
  }
  function ray(e, c = cam) {
    const r = $('#view').getBoundingClientRect()
    caster.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - r.left)) / r.width - 1,
        1 - (2 * (e.clientY - r.top)) / r.height,
      ),
      c,
    )
  }
  function proximity(force = false) {
    force ||= mudouAgua
    mudouAgua = false
    let d = 1e5,
      site = '',
      i = island(),
      label = '',
      tok = -1,
      pet = -1
    sites[i].forEach(([name, x, z], j) => {
      const f = hypot(user.x - x, user.z - z - offset(i))
      if (f < d) {
        d = f
        site = i + ':' + j
        label = name
      }
    })
    if (d > 12) site = ''
    const animalPerto = lugares.findIndex(
      ({ segredo: [x, z] }, k) =>
        sinais.acesos.includes(k) && hypot(x - user.x, z + offset(k >> 1) - user.z) < 3.2,
    )
    if (animalPerto !== lembrancaPerto) {
      lembrancaPerto = animalPerto
      force = true
    }
    if (site !== atSite) roteiro.limparDica()
    localSinal = site === i + ':13' ? 2 * i : site === i + ':14' ? 2 * i + 1 : -1
    if (challenge && site !== '0:7') {
      challenge = 0
      toast('Sua cesta ficou guardada no pomar.')
    }
    if (!challenge && macas.some((o) => o.visible)) atualizarPomar()
    const maca = challenge && macas[g.fruit]?.position
    const perto =
      !!maca && hypot(maca.x - user.x, maca.z - user.z) < (cuidados.diversao > 20 ? 3.6 : 2.45)
    if (perto !== frutaPerto) {
      frutaPerto = perto
      force = true
    }
    const folha =
      esconderijos.find(
        ([j, x, z]) => !livro.paginas.includes(j) && hypot(user.x - x, user.z - z) < 3,
      )?.[0] ?? -1
    if (folha !== paginaPerto) {
      paginaPerto = folha
      force = true
    }
    if (!mission && !ride && detectarSalto(i)) force = true
    if (d > 27) label = i ? 'Bosque dos Bichos' : 'Ilha Faísca'
    if (!mission && !ride && g.phase === 5 && user.z <= ez) {
      g.phase = 6
      force = true
      save()
    }
    if (molhado) label = nomes[trecho(user.x, user.z)]
    else if (user.z < bz && user.z > ez && abs(user.x) < 3) {
      label = 'Ponte do Bosque'
      site = ''
    }
    tokens.forEach(({ x, z }, j) => {
      if (!g.found.includes(j) && hypot(x - user.x, z - user.z) < 7) tok = j
    })
    pals.forEach(({ x, z }, j) => {
      if (hypot(x - user.x, z - user.z) < 10) pet = j
    })
    const local = naTorre
      ? user.x < 104
        ? 'mirante'
        : 'passarela'
      : pontoDeVisita(user.x, user.z, !!g.castelo)
    if (local) {
      label = local === 'parque' || atracoes.some((a) => a.id === local) ? 'Parque' : 'Castelo'
    }
    if (local !== localAtual) {
      localAtual = local
      force = true
    }
    if (force || site !== atSite || label !== nearLabel || tok !== nearToken || pet !== nearPet) {
      nearLabel = label
      atSite = site
      nearToken = tok
      nearPet = pet
      renderHUD()
    }
  }
  function registrar() {
    cenario.atualizar()
    recantos.atualizar()
    if (save()) void perfil.confirmar()
    renderHUD()
  }
  function pegarPagina(j) {
    pagina = j
    if (!livro.paginas.includes(j)) livro.paginas.push(j)
    paginaPerto = -1
    registrar()
    modal('pagina')
  }
  function detectarSalto(i) {
    const { p, plataformas } = recantos.pistas[i]
    const noCircuito =
      abs(user.x - p.x) < 6 && user.z <= p.z + 5.2 - 700 * i && user.z >= p.z - 28 - 700 * i
    const j =
      noCircuito && onGround
        ? plataformas.findIndex(
            (t) =>
              abs(user.x - t.x) < t.largura / 2 + 0.08 &&
              abs(user.z - t.z) < t.largura / 2 + 0.08 &&
              abs(t.y - user.y) < 0.16,
          )
        : -1
    const pista = noCircuito ? i : -1
    if (pista === emPista && plataforma === j) return false
    emPista = pista
    plataforma = j
    if (j === livro.saltos[i] + 1) {
      livro.saltos[i] = j
      if (j === 6) {
        if (!livro.paginas.includes(3 * i)) pegarPagina(3 * i)
        else {
          registrar()
          toast('Percurso completo!')
        }
      } else registrar()
    }
    return true
  }
  function acaoDaJornada(id, v) {
    if (mission || running) return false
    if (
      ride?.tipoParque &&
      ['irHorta', 'irMesa', 'irFoto', 'irSaltos', 'pistaPagina', 'missaoCapi'].includes(id)
    )
      desembarcar()
    if (id === 'caminho') modal('caminho')
    else if (id === 'verTrilha' && ponteAberta(g)) visit(1, 7)
    else if (id === 'horta' && atSite === '0:3') modal('horta')
    else if (id === 'jornada' || id === 'paginas' || id === 'percursos') modal(id)
    else if (id === 'missaoCapi') click('mission')
    else if (id === 'irHorta') visit(0, 3)
    else if (id === 'irMesa') visit(1, 10)
    else if (id === 'irFoto') visit(1, locaisDosBichos[2])
    else if (id === 'irSaltos' && percursos[v]) visit(+v, 12)
    else if (id === 'pistaPagina' && paginas[v]) {
      const destinos = [
        [0, 12],
        [0, 6],
        [0, 11],
        [1, 12],
        [1, 1],
        [1, 3],
      ]
      visit(...destinos[v])
      if (+v < 3 || ponteAberta(g)) toast(paginas[v][1])
    } else if (id === 'ler' && livro.paginas.includes(+v)) {
      pagina = +v
      modal('pagina')
    } else if (id === 'achar' && paginaPerto >= 0) pegarPagina(paginaPerto)
    else if ((plantas.includes(id) || id === 'regar' || id === 'colher') && atSite === '0:3') {
      const especie = livro.canteiros[+v]?.planta
      let resultado = cultivar(livro, +v, id)
      if (resultado && id === 'colher' && cuidados.diversao > 20) {
        const indice = plantas.indexOf(especie)
        if (livro.colheitas[indice] < 99) {
          livro.colheitas[indice]++
          resultado += ' Bom humor! Mais uma na cesta.'
        }
      }
      if (resultado) {
        g.farm = 0
        registrar()
        toast(resultado)
      }
    } else if ((id === 'convites' || id === 'reconvidar') && ponteAberta(g)) {
      recado = ''
      dica = false
      if (id === 'reconvidar') {
        delete livro.convidados
        save()
      }
      modal('convites')
    } else if (id === 'ajudaFila') {
      dica = true
      modal('convites', 'chamar:' + convites[faixa].ordem[filaDeConvidados(livro, faixa).length])
    } else if (id === 'chamar' && ponteAberta(g)) {
      dica = false
      const ok = convidar(livro, faixa, +v)
      if (ok) {
        save()
        if (filaDeConvidados(livro, faixa).length === convites[faixa].ordem.length) {
          dlg.close()
          registrar()
          modal('jornada')
          return true
        }
      }
      recado = ok
        ? 'Convite entregue! Quem vem depois?'
        : 'Tente outro bicho. Seus acertos continuam na fila.'
      modal(
        'convites',
        'chamar:' +
          (ok ? animal.findIndex((_, i) => !filaDeConvidados(livro, faixa).includes(i)) : +v),
      )
    } else if (id === 'festejar' && atSite === '1:10' && tarefa(g, livro, faixa) === 'mesa') {
      livro.piquenique = true
      registrar()
      modal('festa')
    } else if (id === 'fimPomar') {
      challenge = 0
      atualizarPomar()
      proximity(true)
    } else if (id === 'irMaca' && challenge && macas[g.fruit]) {
      const alvo = macas[g.fruit].position
      routeTo(alvo.x, alvo.z)
    } else if (id === 'sairPista' && emPista >= 0) {
      visit(emPista, emPista ? 9 : 4)
    } else if ((id === 'retomarPista' || id === 'repetirPista') && emPista >= 0 && !salto) {
      const i = emPista
      if (id === 'repetirPista') livro.saltos[i] = 0
      const t = recantos.pistas[i].plataformas[livro.saltos[i]]
      place(t.x, t.z)
      user.y = t.y + 0.04
      user.angle = PI
      pitch = 0.54
      zoom = 7.5
      proximity(true)
      registrar()
    } else if (
      id === 'saltar' &&
      emPista >= 0 &&
      !salto &&
      onGround &&
      plataforma === livro.saltos[emPista]
    ) {
      const destino = recantos.pistas[emPista].plataformas[plataforma + 1]
      if (!destino) return true
      const v0 = A.MUNDO.pulo
      const duracao =
        (v0 + Math.sqrt(v0 * v0 - 2 * A.MUNDO.gravidade * (destino.y - user.y))) / A.MUNDO.gravidade
      salto = { vx: (destino.x - user.x) / duracao, vz: (destino.z - user.z) / duracao, tempo: 0 }
      tapJump = true
      goal = null
    } else return false
    return true
  }

  const roteiro = historia({
    g,
    livro,
    sinais,
    faixa,
    b,
    go,
    modal,
    visit,
    registrar,
    renderHUD,
    toast,
  })
  function renderHUD() {
    if (editing || visitandoObra || projetos?.ocupado) return
    camDirty = true
    container.dataset.band = band
    const u = island(),
      nearHome = atSite === u + ':0'
    $('#band').innerHTML = ico(['zap', 'hammer', 'rocket'][band]) + proposta.nome
    $('#left').innerHTML =
      '<div class="pill">' +
      ico('map-pin') +
      (mission ? 'Trilha da Capi' : nearLabel || 'Ilha Faísca') +
      '</div>' +
      b('map', '<span>Mapa</span>', 'map', '', 'aria-label="Mapa"')
    $('#right').innerHTML =
      '<div class="pill r">' +
      ico('lightbulb') +
      (g.phase >= 4 || ponteAberta(g) ? 1 : 0) +
      '/1' +
      ico('gem') +
      g.found.length +
      '/20</div>' +
      (livre()
        ? b(
            'cuidados',
            '<span>Cuidados</span>',
            'heart',
            motivos(cuidados) ? 'precisa' : '',
            'aria-label="Meus cuidados"',
          )
        : '') +
      b('book', '<span>Diário</span>', 'book-open', '', 'aria-label="Diário"') +
      b('build', '<span>Construir</span>', 'hammer', 'construct', 'aria-label="Construir"')
    $('#motion').innerHTML =
      b(
        'speed',
        livre() && cuidados.fome <= 20
          ? 'Comer'
          : livre() && ritmo.pausa
            ? 'Respirar'
            : opts.fast
              ? 'Correr'
              : 'Andar',
        'footprints',
        correr() ? 'selected' : '',
      ) + b('jump', 'Pular', 'arrow-up')
    if (naTorre) $('#motion').innerHTML = b('speed', opts.fast ? 'Correr' : 'Andar', 'footprints')
    container.classList.toggle('passeando', !!ride?.tipoParque)
    if (molhado || ride?.type === 'sail') $('#motion').innerHTML = ''
    container.classList.toggle(
      'busy',
      !!(mission || ride) && !(ride?.type === 'sail' && !ride.guiado),
    )
    container.classList.toggle('solving', !!mission)
    if (mission) $('#note').hidden = true
    let h = '',
      d = '',
      a = '',
      face = 'happy',
      special = false
    if (ride) {
      h = {
        bridge: 'A ponte está pronta!',
        cross: 'Travessia do Bosque',

        sail: 'Passeio de barco',
        night: 'Noite no acampamento',
        look: 'Mirante da árvore',
      }[ride.type]
      a = go(
        'exitride',
        ride.type === 'bridge'
          ? 'Atravessar'
          : ride.type === 'cross'
            ? 'Chegar ao Bosque'
            : 'Voltar',
      )
      face = 'celebrating'
      if (ride.type === 'sail') {
        h = nomes[ride.i]
        d = ride.guiado
          ? band === 0
            ? 'Toque em Remar para dirigir.'
            : 'Passeio de canoa'
          : band === 0
            ? 'Mova o controle redondo ou use as setas.'
            : 'Use o controle ou as setas para remar.'
        a =
          (ride.guiado
            ? go('remar', 'Remar', 'sailboat')
            : go('guiar', 'Passeio guiado', 'route')) + b('exitride', 'Sair', 'door-open')
      }
      if (ride.type === 'voo') {
        h = 'Voo da Íris · ' + (ride.parada + 1) + '/4'
        d = lugares[ride.parada].nome
        a = go('proximaVista', 'Próxima vista', 'arrow-right') + b('exitride', 'Pousar', 'map-pin')
      }
      if (ride.tipoParque) {
        h = ride.titulo
        a = go('exitride', ride.type === 'mirante' ? 'Voltar' : 'Sair', 'door-open')
        if (ride.atracao) a += b('ritmo', ride.lento ? 'Normal' : 'Devagar', 'wind')
      }
    } else if (mission) {
      ;[h, d, a] = missionUI()
      special = true
    } else if (molhado) {
      h = nadando ? 'Nadando' : 'Água rasa'
      d = nomes[trecho(user.x, user.z)]
      a = go('margem', 'Voltar à margem', 'footprints')
    } else if (emPista >= 0) {
      const feitos = livro.saltos[emPista]
      h = percursos[emPista].nome
      d =
        feitos === 6
          ? 'Você encontrou uma página!'
          : feitos +
            ' de 6 · ' +
            (plataforma === feitos
              ? 'Pule até o próximo número.'
              : feitos
                ? 'Volte à plataforma ' + feitos + '.'
                : 'Suba na plataforma com a seta.')
      if (salto) {
        d = 'A caminho da plataforma ' + (feitos + 1) + '.'
        a = b('saltar', 'Saltando…', 'arrow-up', '', 'disabled')
      } else if (feitos === 6)
        a =
          go('ler:' + emPista * 3, 'Ler página', 'book-open') +
          b('repetirPista', 'Repetir', 'rotate-ccw')
      else
        a =
          plataforma === feitos
            ? go('saltar', 'Salto guiado', 'arrow-up')
            : go('retomarPista', feitos ? 'Retomar' : 'Começar', 'flag')
      if (!salto) a += b('sairPista', 'Sair', 'door-open')
    } else if (paginaPerto >= 0) {
      h = 'Página da Íris'
      d = 'Um rascunho do Livro Dourado!'
      a = go('achar', 'Pegar', 'book-open')
    } else if (lembrancaPerto >= 0) {
      h = lugares[lembrancaPerto].bicho
      d = 'Uma lembrança da Íris'
      a = go(
        'guardarLembranca',
        sinais.lembrancas.includes(lembrancaPerto) ? 'Reler' : 'Descobrir',
        'heart',
      )
      if (nearPet >= 0) a += b('photo', 'Fotografar', 'camera')
    } else if (localSinal >= 0) {
      ;[h, d, a] = roteiro.painel(localSinal)
    } else if (atSite === '0:8' && sinais.acesos.length === 4 && g.phase !== 4) {
      h = sinais.bandeira ? 'A bandeira das ilhas' : 'Os quatro sinais'
      d = sinais.bandeira
        ? 'Sua criação está no Farol e nas duas casas.'
        : 'Íris deixou um desenho para você.'
      a =
        (sinais.bandeira
          ? go('voar', 'Voar', 'wind') + b('bandeira', 'Bandeira', 'flag')
          : go('bandeira', 'Criar bandeira', 'flag')) + b('sinais', 'História', 'book-open')
    } else if (challenge) {
      h = 'Pomar · ' + g.fruit + ' de 6'
      d = frutaPerto ? 'Você chegou à maçã!' : 'Ande até a maçã vermelha.'
      a =
        (frutaPerto ? go('activity', 'Colher', 'apple') : go('irMaca', 'Ir à maçã', 'footprints')) +
        b('fimPomar', 'Sair', 'door-open')
    } else if (
      atSite === '1:10' &&
      ponteAberta(g) &&
      (livro.piquenique || tarefa(g, livro, faixa) === 'mesa')
    ) {
      h = 'Piquenique da Capi'
      d = livro.piquenique ? 'Os amigos estão reunidos.' : 'A cesta e os convites estão prontos.'
      a = livro.piquenique
        ? go('jornada', 'Ver missão', 'book-open')
        : go('festejar', 'Arrumar a mesa', 'gift')
      if (nearPet >= 0) a += b('photo', 'Fotografar', 'camera')
      if (nearToken >= 0) a += b('collect', 'Abrir baú', 'gem')
    } else if (nearToken >= 0) {
      h = 'Um baú escondido!'
      d = 'Guarde a descoberta no diário.'
      a = go('collect', 'Abrir baú', 'gem')
      if (nearPet >= 0) a += b('photo', 'Fotografar', 'camera')
      else if (atSite === '0:7') a += b('activity', 'Colher maçãs', 'apple')
      else if (atSite === '0:4' || atSite === '1:9')
        a += b('irSaltos:' + u, 'Parkour', 'footprints')
    } else if (nearPet >= 0 && (!g.pets.includes(nearPet) || !['1:2', '1:5'].includes(atSite))) {
      h = animal[nearPet]
      d = g.pets.includes(nearPet)
        ? 'Você já conhece este bichinho.'
        : 'Adicione uma imagem ao seu diário.'
      a = go('photo', 'Fotografar', 'camera')
    } else if (localAtual) {
      ;[h, d, a] = painelLocal()
    } else if (atSite === '0:4' || atSite === '1:9') {
      h = atSite === '0:4' ? 'Moinho' : 'Ruínas'
      d = 'Há um percurso de saltos aqui perto.'
      a = go('irSaltos:' + u, 'Parkour', 'footprints')
    } else if (atSite === '1:10') {
      h = 'Piquenique da Capi'
      a = go('jornada', 'Ver missão', 'book-open')
    } else if (atSite === '0:3') {
      h = 'Horta da Íris'
      const total = livro.colheitas.reduce((s, n) => s + n, 0)
      d = total
        ? total === 1
          ? 'Uma colheita na cesta'
          : total + ' colheitas na cesta'
        : 'Plante no seu canteiro.'
      a = go('horta', 'Cuidar', 'sprout') + b('jornada', 'Missão', 'flag')
    } else if (atSite === '0:7') {
      h = 'Pomar'
      a = go('activity', g.fruit ? 'Continuar a colheita' : 'Colher maçãs', 'apple')
    } else if (destinos.includes(atSite)) {
      h = 'Hora de navegar'
      a = go('activity', 'Passear de canoa', 'sailboat')
    } else if (atSite === '1:1') {
      h = 'Fogueira'
      a = go('activity', 'Ver as estrelas', 'moon')
    } else if (atSite === '1:5') {
      h = 'Casa na árvore'
      a = go('activity', 'Subir ao mirante', 'tree-pine')
    } else if (quiet) {
      h = nearLabel
      d = nearHome
        ? 'Entre pela porta ou mude a casa.'
        : 'Procure baús, visite o parque e conheça os bichos.'
      a = b('quest', 'Aventura', 'flag')
    } else if (g.phase === 0) {
      h = 'Vamos ajudar a Capi?'
      d = 'Ela deixou um pedido na praça.'
      a = go('quest', 'Ir à praça')
    } else if (g.phase === 1) {
      h = 'Um filhote perdido'
      d = 'O Cinza apagou as placas. Ajude a Capi a levar o filhote ao abrigo.'
      a = go('quest', 'Ajudar a Capi', 'paw-print')
    } else if (g.phase === 2) {
      h = 'O Livro Dourado'
      d = 'Íris deixou um rascunho no livro. Abra a passagem e teste o caminho.'
      a = go('quest', 'Abrir livro', 'book-open')
    } else if (g.phase === 3) {
      h = 'A trilha da Capi'
      a = go('quest', 'Retomar', 'flag')
    } else if (g.phase === 4) {
      const far = atSite === '0:8'
      h = far ? 'Acenda o Farol' : 'O filhote chegou!'
      d = far ? 'Use a luz para reconstruir a ponte.' : 'Leve a primeira luz ao Farol.'
      a = go('quest', far ? 'Acender' : 'Ir ao Farol', 'sun')
      face = 'celebrating'
    } else if (g.phase === 5) {
      h = 'Ponte aberta'
      a = go('quest', 'Atravessar', 'footprints')
    } else {
      h = nearHome ? 'Sua casa' : 'Explore as duas ilhas'
      d = livro.piquenique
        ? 'Procure as páginas da Íris nas duas ilhas.'
        : 'A Capi quer reunir os bichos para um piquenique.'
      a = livro.piquenique
        ? go('paginas', 'Livro Dourado', 'book-open')
        : go('jornada', 'Piquenique', 'flag')
    }
    if (!ride && !mission && localSinal < 0 && atSite === '0:1' && g.phase >= 6)
      a += b('sinais', 'Sinais da Íris', 'sparkles')
    const busca = lugares.findIndex(
      (l, j) =>
        atSite === (j >> 1) + ':' + l.visita &&
        sinais.acesos.includes(j) &&
        !sinais.lembrancas.includes(j),
    )
    if (busca >= 0 && !mission && !ride && paginaPerto < 0 && lembrancaPerto < 0) {
      const bicho = lugares[busca]
      if (nearToken < 0) d = bicho.pista
      a += b('seguirBicho:' + busca, 'Seguir pista', 'footprints')
    }
    if (!ride && !mission && !molhado && destinos.includes(atSite)) {
      if (!a.includes('data-id="activity"')) a += b('activity', 'Canoa', 'sailboat')
      a += b('nadar', 'Nadar', 'waves')
    }
    container.classList.toggle('usando', !!uso)
    if (uso?.id === 'pot') {
      const painel = $('#dial')
      painel.className = 'cultivo'
      painel.innerHTML = painelEstufa(
        uso,
        g.mapa?.vasos?.[u] ?? [],
        livro.colheitas,
        buildings[u].vasos.locais.length,
        faixa,
        b,
        go,
      )
      return
    }
    if (uso) {
      h = {
        deitar: 'Dormindo',
        sentar: 'Sentado',
        comer: 'Hora do lanche',
        brincar: 'Hora de dançar',
      }[uso.jeito]
      d =
        (uso.jeito === 'brincar' ? 'Diversão' : uso.jeito === 'comer' ? 'Alimentação' : 'Energia') +
        ' <strong id="medidorUso"></strong>'
      a = go(
        'levantar',
        ['comer', 'brincar'].includes(uso.jeito) ? 'Continuar' : 'Levantar',
        'footprints',
      )
    }
    $('#dial').className = special ? 'puzzle' : a.includes('data-id="rodar:') ? 'sinal' : ''
    $('#dial').innerHTML =
      '<img alt="Zappy" src="' +
      raw[face] +
      '"><section><h2>' +
      h +
      '</h2>' +
      (d ? '<p>' + d + '</p>' : '') +
      '</section><div class="buttons">' +
      a +
      '</div>'
    container.style.setProperty('--dh', $('#dial').offsetHeight + 'px')
  }
  function modal(id, foco, indice) {
    let html = '',
      title = '',
      row = (id, t, sub, ic, active = false) =>
        b(
          id,
          '<span>' +
            t +
            (sub ? '<small>' + sub + '</small>' : '') +
            '</span>' +
            ico(active ? 'check' : 'chevron-right'),
          ic,
          active ? 'selected' : '',
        )
    const menuLivro =
      projetos?.menu(id, row, indice) ??
      roteiro.menu(id, indice ?? (id === 'lembranca' ? lembrancaPerto : localSinal), row) ??
      menuDoLivro(id, { g, livro, faixa, row, b, go, recado, pagina, dica })
    if (id === 'cuidados') {
      ;[title, html] = menuCuidados(
        row,
        cuidados,
        g.houses[island()].decor,
        furniture,
        pertoDaCasa(),
      )
    } else if (menuLivro) {
      ;[title, html] = menuLivro
    } else if (['parque', 'cavalos', 'castelo', 'enigma'].includes(id)) {
      ;[title, html] = menuLocal(id, row)
    } else if (id === 'map') {
      title = 'Mapa do Arquipélago'
      html =
        '<div class="seg">' +
        ['Ilha Faísca', 'Bosque dos Bichos']
          .map((v, i) =>
            b('mapTab:' + i, v, i ? 'trees' : 'house', i === activeMap ? 'selected' : ''),
          )
          .join('') +
        (!mission && !ride ? b('vooMapa:' + activeMap, 'Vista aérea', 'eye') : '') +
        '</div><div id="atlas"><canvas width="510" height="510"></canvas><div class="places">' +
        sites[activeMap]
          .map(([n, x, z, ic], i) =>
            b(
              'place:' + i,
              '<strong>' + (i + 1) + '</strong> ' + n,
              ic,
              atSite === activeMap + ':' + i ? 'selected' : '',
              activeMap && !ponteAberta(g) ? 'disabled' : '',
            ),
          )
          .join('') +
        '</div></div><p>' +
        (activeMap && !ponteAberta(g)
          ? 'Resolva a missão e acenda o Farol para liberar a visita ao Bosque.'
          : 'Escolha um lugar para ir direto até ele. O ponto azul é você.') +
        '</p>'
    } else if (id === 'book') {
      title = 'Meu diário'
      html =
        (!ride && !mission
          ? row(
              'segundoMapa',
              'O segundo mapa da Íris',
              g.mapa?.ultima !== undefined
                ? 'Continuar, explorar ou rever'
                : 'Aventuras, pistas e criações',
              'map-pinned',
            )
          : '') +
        row(
          g.phase >= 5 && !ride ? 'caminho' : 'mission',
          'O caminho da Capi',
          g.phase >= 5 ? 'Ponte reconstruída' : 'Continuar a aventura',
          'flag',
        ) +
        (!mission && (!ride || ride.tipoParque)
          ? row(
              'jornada',
              'O Piquenique da Capi',
              livro.piquenique
                ? 'Festa preparada'
                : !ponteAberta(g)
                  ? 'Depois de abrir a ponte'
                  : 'Ver missão',
              'flag',
            ) +
            (!ride
              ? row(
                  'sinais',
                  'Os sinais da Íris',
                  sinais.acesos.length +
                    ' de 4 lugares · ' +
                    sinais.lembrancas.length +
                    ' de 4 lembranças',
                  'sparkles',
                )
              : '') +
            row(
              'paginas',
              'Livro Dourado',
              livro.paginas.length + ' de 6 páginas da Íris',
              'book-open',
            ) +
            row(
              'percursos',
              'Parkour',
              livro.saltos[0] + livro.saltos[1] + ' de 12 saltos',
              'footprints',
            ) +
            row('irHorta', 'Horta da Íris', 'Visitar os três canteiros', 'sprout') +
            row(
              'parque',
              'Parque de diversões',
              (g.brinquedos?.length ?? 0) + ' de ' + atracoes.length + ' brinquedos',
              'ferris-wheel',
            ) +
            row(
              'portao',
              'Castelo',
              g.castelo === 2
                ? 'Tesouro encontrado'
                : g.castelo
                  ? 'Passagem aberta'
                  : 'Descubra a passagem',
              'castle',
            )
          : '') +
        '<p>' +
        g.found.length +
        ' de 20 baús encontrados · ' +
        g.pets.length +
        ' de 6 bichos registrados</p><div class="places">' +
        animal
          .map((n, j) => b('animal:' + j, n, g.pets.includes(j) ? 'circle-check' : 'paw-print'))
          .join('') +
        '</div><p>Procure baús dourados perto dos pontos do mapa. Os animais vivem no Bosque.</p>' +
        (!mission && !ride
          ? row(
              'hunt',
              hunting ? 'Desligar bússola' : 'Procurar baús',
              'A seta indica o baú mais próximo nesta ilha',
              'compass',
              hunting,
            )
          : '') +
        row('map', 'Mapa', '', 'map')
    } else if (id === 'help') {
      title = 'Como jogar'
      html =
        '<p>Arraste a cena para olhar ao redor. Use o controle redondo, as setas ou WASD para andar. Toque no chão para ir até lá.</p><p>Use Espaço para pular, M para o mapa e E para interagir. A roda do mouse aproxima a câmera.</p>' +
        '<p>No Porto, no Rio das Estrelas e no Lago da Lua, escolha Nadar ou Canoa. Entre pela margem para nadar. Use Voltar à margem para sair. Na canoa, escolha Remar para dirigir. E ou Esc encerra o passeio.</p>' +
        '<p>No parque, vá até uma seta ou escolha Brinquedos. Use E ou Esc para sair. Menos movimento mantém a câmera fixa nos passeios.</p>' +
        row(
          'reduce',
          'Menos movimento',
          opts.reduce ? 'Ativado' : 'Desativado',
          'footprints',
          opts.reduce,
        ) +
        row(
          'efeitos',
          'Sons de passos e água',
          efeitos.ativo ? 'Ativados' : 'Desativados',
          'footprints',
          efeitos.ativo,
        ) +
        row('qualidade', 'Qualidade da imagem', perfis[qualidade].nome, 'locate-fixed') +
        row('hint', 'Dica da missão', '', 'lightbulb') +
        row('center', 'Centralizar câmera', '', 'locate-fixed') +
        (!ride && !mission
          ? row('unstick', 'Voltar à praça ou à trilha', 'Se ficar preso', 'house')
          : '')
    } else if (id === 'hint') {
      title = 'Dica do Zappy'
      html =
        '<p>' +
        (g.phase < 3
          ? 'Vá à praça e abra o Livro Dourado.'
          : g.phase === 3
            ? proposta.dica
            : g.phase === 4
              ? 'Use a luz no Farol para abrir a ponte.'
              : 'No Diário, abra O Piquenique da Capi. Ele mostra o que falta fazer.') +
        '</p>' +
        go('close', 'Entendi', 'check')
    } else if (id === 'plantas') {
      title = 'Guardar as plantas?'
      html =
        '<p>Confira o quintal. Marque apenas as plantas que quer guardar.</p>' +
        temp.decor
          .map(([tipo, x, z], i) =>
            planta(tipo)
              ? b(
                  'incluirPlanta:' + i,
                  furniture[tipo][1] + ' · ' + x + ', ' + z,
                  plantasGuardadas.has(i) ? 'check' : 'leaf',
                  plantasGuardadas.has(i) ? 'selected' : '',
                  'aria-pressed="' + plantasGuardadas.has(i) + '"',
                )
              : '',
          )
          .join('') +
        '<p>' +
        plantasGuardadas.size +
        ' selecionadas. Você pode desfazer antes de salvar.</p>' +
        b('close', 'Manter como está', 'undo-2') +
        go('guardarPlantas', 'Guardar plantas', 'leaf')
    } else if (id === 'discard') {
      title = 'Sair da construção?'
      html = b('discard', 'Descartar alterações', 'trash-2') + go('close', 'Continuar construindo')
    } else if (id === 'reset') {
      title = 'Recomeçar a missão?'
      html =
        '<p>Suas casas, descobertas e a ponte já construída serão mantidas.</p>' +
        b('again', 'Recomeçar', 'rotate-ccw') +
        go('close', 'Continuar')
    } else {
      title = 'Arquipélago Vagalume'
      html =
        '<p>' +
        proposta.nome +
        ' · ' +
        (perfil.somenteLeitura ? 'Somente leitura' : 'Salvamento no perfil') +
        '</p>' +
        row('explore', 'Explorar livremente', 'Voltar à missão pelo diário', 'compass') +
        row('book', 'Diário de aventuras', '', 'book-open') +
        row('reset', 'Recomeçar missão', '', 'rotate-ccw') +
        row('classico', 'Mundo anterior', 'Morada e aventuras anteriores', 'house') +
        row('leave', 'Voltar à plataforma', '', 'arrow-left') +
        go('close', 'Continuar', 'play')
    }
    dlg.setAttribute('aria-label', title)
    dlg.className = id === 'map' ? 'map' : ''
    dlg.innerHTML =
      '<div class="row"><h2>' +
      title +
      '</h2>' +
      b('close', '', 'x', 'square', 'aria-label="Fechar"') +
      '</div>' +
      html
    if (!dlg.open) {
      dlg.showModal()
      dlg.scrollTop = 0
    }
    if (foco) dlg.querySelector('[data-id="' + foco + '"]')?.focus()
    io = {}
    goal = null
    tapJump = false
    joy = [0, 0]
    if (id === 'map') drawMap()
  }
  function drawMap() {
    const c = $('#atlas canvas'),
      q = c.getContext('2d'),
      i = activeMap,
      k = 0.82
    q.fillStyle = '#44cce3'
    q.fillRect(0, 0, 510, 510)
    q.translate(255, 255)
    q.scale(k, k)
    q.beginPath()
    for (let j = 0; j <= 146; j++) {
      const a = (j * TAU) / 146,
        r = A.raioDoContorno(geo[i], a) - 6
      q.lineTo(r * cos(a), r * sin(a))
    }
    q.closePath()
    q.strokeStyle = '#fff2aa'
    q.lineWidth = 12
    q.stroke()
    q.save()
    q.clip()
    q.drawImage(mapImages[i], -320, -320, 640, 640)
    if (!i) {
      q.beginPath()
      for (let z = 123; z < 239; z++) q.lineTo(centroDoRio(z), z)
      q.strokeStyle = '#30c4ce'
      q.lineWidth = 18
      q.lineCap = 'round'
      q.stroke()
      q.beginPath()
      q.moveTo(-73, 181.5)
      q.lineTo(-31, 190.5)
      q.strokeStyle = '#995636'
      q.lineWidth = 5
      q.stroke()
    }
    q.restore()
    const pins = sites[i].map(([name, x, z], j) => {
      const [dx, dz] = (i
        ? {
            0: [-21, 10],
            7: [18, 4],
            8: [0, -8],
            12: [10, -1],
            2: [4, 1],
            13: [-1, -3],
            14: [5, 0],
          }
        : {
            0: [-20, 18],
            1: [9, 3],
            2: [17, 0],
            8: [0, -9],
            12: [0, -13],
            4: [0, 5],
            13: [-4, 2],
            14: [-1, 4],
          })[j] || [0, 0]
      q.lineWidth = 3
      q.strokeStyle = 'white'
      q.beginPath()
      q.moveTo(x, z)
      q.lineTo(x + dx, z + dz)
      q.stroke()
      x += dx
      z += dz
      q.fillStyle = atSite === i + ':' + j ? '#175bfa' : '#002b71'
      q.beginPath()
      q.arc(x, z, 18, 0, TAU)
      q.fill()
      q.stroke()
      q.font = '900 21px Nunito'
      q.textAlign = 'center'
      q.fillStyle = 'white'
      q.fillText(String(j + 1), x, z + 7)
      return [x, z]
    })
    if (!mission && island() === i) {
      q.fillStyle = '#175bfa'
      q.beginPath()
      q.arc(user.x, user.z - offset(i), 7, 0, TAU)
      q.fill()
      q.stroke()
    }
    c.style.cursor = 'pointer'
    c.onclick = (e) => {
      const rect = c.getBoundingClientRect(),
        x = (((e.clientX - rect.left) / rect.width) * 510 - 255) / k,
        z = (((e.clientY - rect.top) / rect.height) * 510 - 255) / k
      let j = -1,
        distancia = 22
      pins.forEach(([a, b], n) => {
        const d = hypot(x - a, z - b)
        if (d < distancia) {
          j = n
          distancia = d
        }
      })
      if (j >= 0) {
        if (activeMap && !ponteAberta(g)) return
        click('place', String(j))
      }
    }
  }
  function click(id, v) {
    if (visitandoObra) {
      if (id === 'voltarObra' || id === 'pause') visitarObra(false)
      if (id === 'jump') tapJump = true
      return
    }
    if (
      dlg.open &&
      !['incluirPlanta', 'simbolo', 'pista', 'chamar', 'ajudaFila', 'desenho', 'tinta'].includes(id)
    )
      dlg.close()
    camDirty = true
    if (previaPlantas && id === 'incluirPlanta') {
      if (plantasGuardadas.has(+v)) plantasGuardadas.delete(+v)
      else plantasGuardadas.add(+v)
      previewJardim()
      return
    }
    if (previaPlantas && id !== 'guardarPlantas') cancelarPrevia()
    if (id === 'close') return
    if (id === 'full') {
      if (document.fullscreenElement) document.exitFullscreen()
      else el.requestFullscreen()?.catch(() => toast('Use o modo de tela cheia do navegador.'))
      return
    }
    if (editing) {
      if (id === 'pause' || id === 'band' || id === 'help') return
      editorAction(id, v)
      return
    }
    if (uso) {
      if (uso.id === 'pot' && id.startsWith('vaso-')) return cultivarEmCasa(id, v)
      if (['levantar', 'pause', 'help'].includes(id)) {
        if (uso.id === 'pot') buildings[island()].vasos.animar(time, null, true)
        const casa = uso.id != null
        uso = null
        if (casa && !naTorre && !molhado) safeLanding()
        if (frutaNaMesa) frutaNaMesa.visible = false
        save()
        proximity(true)
        if (id !== 'levantar') modal(id)
      }
      return
    }
    if (livre()) {
      if (id === 'cuidados' || (id === 'speed' && cuidados.fome <= 20)) return modal('cuidados')
      if (id === 'irCasa') {
        levar(lotX + 2.5, lotZ(island()) + 3)
        return modal('cuidados')
      }
      if (id === 'descansoLivre' || id === 'dancaLivre') {
        if (!onGround) return toast('Espere chegar ao chão.')
        goal = null
        io = {}
        joy = [0, 0]
        tapJump = false
        velocity = { x: 0, z: 0 }
        uso = {
          jeito: id === 'dancaLivre' ? 'brincar' : 'sentar',
          x: user.x,
          y: user.y,
          z: user.z,
          a: yaw,
          livre: true,
        }
        renderHUD()
        return
      }
      if (id === 'usarMovel') return usarMovel(+v)
      if (id === 'lanche') {
        cuidados = lanche(cuidados)
        save()
        renderHUD()
        return toast('Fruta da mochila · alimentação ' + Math.round(cuidados.fome) + '%')
      }
      if (id === 'speed' && ritmo.pausa) return toast('Respire um pouco. A corrida já vai voltar.')
    }
    if (!ride && !mission && projetos?.acao(id, v)) return
    if (
      ride?.tipoParque &&
      ((id === 'place' && (!activeMap || ponteAberta(g))) ||
        (id === 'animal' && ponteAberta(g) && !fotos[v]) ||
        (id === 'build' && !perfil.somenteLeitura))
    )
      desembarcar()
    if (
      id === 'voar' &&
      !ride &&
      !mission &&
      sinais.bandeira &&
      ponteAberta(g) &&
      atSite === '0:8'
    ) {
      remember()
      ride = { type: 'voo', t: time, parada: 0 }
      irAoMiranteAereo()
      return
    }
    if (ride?.type === 'voo' && id === 'proximaVista') {
      ride.parada = (ride.parada + 1) % lugares.length
      irAoMiranteAereo()
      return
    }
    if (id === 'seguirBicho' && !ride && !mission && lugares[+v] && sinais.acesos.includes(+v)) {
      const [x, z] = lugares[+v].segredo
      routeTo(x, z + offset(+v >> 1))
      return
    }
    const localDoTeclado = raiz.activeElement?.matches('button:focus-visible')
      ? raiz.activeElement.dataset.id
      : null
    if (!mission && !ride && !running && roteiro.acao(id, v, localSinal, lembrancaPerto, atSite)) {
      if (!dlg.open && localDoTeclado && ['rodar', 'dicaSinal'].includes(id)) {
        const alvo =
          $('#dial').querySelector('[data-id="' + localDoTeclado + '"]') ?? $('#dial button')
        alvo?.focus({ preventScroll: true })
      }
      return
    }
    if (acaoDaJornada(id, v)) return
    if (acaoLocal(id, v)) return
    if (id === 'mapTab') {
      activeMap = +v
      modal('map')
      return
    }
    if (id === 'map') activeMap = mission ? 0 : island()
    if (id === 'leave' || id === 'classico') {
      remember()
      save()
      void perfil.sair(id === 'classico')
      return
    }
    if (['help', 'hint', 'pause', 'map', 'book', 'reset'].includes(id)) {
      modal(id)
      return
    }
    if (id === 'efeitos') {
      if (!efeitos.alternar()) toast('Áudio indisponível neste navegador.')
      modal('help')
      return
    }
    if (id === 'qualidade') {
      qualidade = (qualidade + 1) % perfis.length
      renderer.setPixelRatio(limite())
      quadrosLentos = quadrosRapidos = 0
      resize()
      modal('help')
      return
    }
    if (id === 'reduce') {
      opts.reduce = !opts.reduce
      if (ride?.atracao && opts.reduce) ride.lento = true
      if (opts.reduce && ride?.type === 'sail') {
        ride.camera = 0
        ride.altura = 5.4
      }
      if (ride?.atracao) renderHUD()
      save()
      modal('help')
      return
    }
    if (id === 'unstick') {
      challenge = 0
      visit(island(), island() ? 7 : 1)
      return
    }
    if (id === 'hunt') {
      hunting = !hunting
      return
    }
    if (id === 'center') {
      pitch = 0.28
      yaw = 0
      zoom = 10
      camDirty = true
      return
    }
    if (id === 'again') {
      if (ponteAberta(g)) livro.ponte = true
      Object.assign(g, {
        etapa: 0,
        phase: 0,
        free: false,
        mode: '',
        dirs: [0, 0],
        weather: false,
        signal: false,
        pos: null,
      })
      loadProfile()
      save()
      return
    }
    if (id === 'animal' && mission) {
      toast('Termine a missão para visitar os animais.')
      return
    }
    if (id === 'animal' && fotos[v]) {
      dlg.className = ''
      dlg.setAttribute('aria-label', animal[v])
      dlg.innerHTML =
        '<div class="row"><h2>' +
        animal[v] +
        '</h2>' +
        b('close', '', 'x', 'square', 'aria-label="Fechar"') +
        '</div><img style="width:100%;border-radius:14px" src="' +
        fotos[v] +
        '">' +
        go('book', 'Meu diário', 'book-open')
      dlg.showModal()
      return
    }
    if (id === 'animal') {
      if (!ponteAberta(g)) {
        toast('Acenda o Farol para visitar o Bosque.')
        return
      }
      visit(1, locaisDosBichos[+v])
      return
    }
    if (id === 'explore' || id === 'mission') {
      if (ride) {
        click('exitride')
        if (ride) click('exitride')
      }
      quiet = g.free = id === 'explore'
      if (mission && quiet) {
        running = null
        mission = false
        place(-4.8, 46.4, -0.62)
        puzzleSigns()
        $('#view').classList.remove('grayscale')
      }
      if (!quiet && !mission && g.phase === 6) modal('caminho')
      if (!quiet && !mission && g.phase < 6) {
        challenge = 0
        if (g.phase === 3) goQuest()
        else if (g.phase < 4) visit(0, 1)
        else if (g.phase === 4) visit(0, 8)
        else visit(0, 10)
      }
      save()
      renderHUD()
      return
    }
    if (id === 'place') {
      if (activeMap && !ponteAberta(g)) return
      // Ao escolher outro destino, encerra o deslocamento antes de visitar.
      if (ride?.type === 'cross' || ride?.type === 'sail') click('exitride')
      if (running || ride) return toast('Termine o passeio primeiro.')
      if (mission) {
        puzzleSigns()
        $('#view').classList.remove('grayscale')
      }
      challenge = 0
      visit(activeMap, +v)
      proximity(true)
      puzzleSigns()
      return
    }
    if (id === 'build') {
      if (perfil.somenteLeitura) return toast('Construção indisponível em modo de leitura.')
      if (mission || ride) return toast('Termine o passeio ou volte à sua ilha pelo mapa.')
      challenge = 0
      startBuild()
      return
    }
    if (id === 'quest') {
      if (quiet) {
        click('mission')
      } else goQuest()
      return
    }
    if (id === 'activity') {
      activity()
      return
    }
    if (ride?.type === 'sail' && (id === 'remar' || id === 'guiar')) {
      ride.guiado = id === 'guiar'
      ride.vel = 0
      io = {}
      joy = [0, 0]
      renderHUD()
      return
    }
    if (id === 'nadar' && !ride && !mission && destinos.includes(atSite)) {
      const tipo = destinos.indexOf(atSite)
      remember()
      const origem = [praia, margemDoLago, { x: -34, z: 149 }][tipo]
      place(origem.x, origem.z, [PI, 0, PI / 2][tipo])
      entradaGuiada = tipo
      user.angle = yaw + PI
      if (tipo === 1) irNaAgua(-89, -750)
      else if (tipo === 2) irNaAgua(centroDoRio(149), 149)
      else irNaAgua(23, 234)
      proximity(true)
      return
    }
    if (id === 'margem' && molhado) {
      if (margemSegura && island(margemSegura.z) === island()) {
        place(margemSegura.x, margemSegura.z, margemSegura.yaw)
        proximity(true)
        remember()
        return
      }
      const tipo = entradaGuiada ?? trecho(user.x, user.z)
      return visit(island(), tipo === 1 ? 2 : tipo === 2 ? 15 : island() ? 6 : 5)
    }
    if (id === 'exitride' && ride?.tipoParque) return desembarcar()
    if (id === 'exitride' && ride) {
      const { type, parada, i: origem } = ride
      ride = null
      if (type === 'voo') {
        visit(parada >> 1, 13 + (parada % 2))
        return
      }
      if (type === 'bridge') {
        started = -50
        for (const o of spans) o.visible = true
        goQuest()
        return
      }
      if (type === 'cross') {
        g.phase = 6
        visit(1, 6)
        toast('O Bosque está aberto para explorar!')
      } else if (type === 'sail') visit(origem === 1 ? 1 : 0, [5, 2, 15][origem])
      else if (type === 'night') visit(1, 1)
      else if (type === 'look') visit(1, 5)
      proximity(true)
      return
    }
    if (id === 'collect' && nearToken >= 0) {
      g.found.push(nearToken)
      toast('Baú encontrado! ' + g.found.length + ' de 20.')
      syncExtra()
      save()
      proximity(true)
      return
    }
    if (id === 'photo' && nearPet >= 0 && !snapshot) {
      const n = nearPet,
        pet = pals[n],
        owner = g

      place(pet.x + 0.55, pet.z + 4, 0)
      safeLanding()
      pitch = 0.14
      zoom = 5.5
      snapshot = () => {
        if (g !== owner || editing || mission || ride) return
        const c = document.createElement('canvas')
        c.width = 440
        c.height = 248
        const ctx = c.getContext('2d'),
          v = renderer.domElement
        const w = min(v.width, (v.height * 440) / 248),
          h = (w * 248) / 440
        ctx.drawImage(v, (v.width - w) / 2, (v.height - h) / 2, w, h, 0, 0, 440, 248)
        if (!g.pets.includes(n)) g.pets.push(n)
        fotos[n] = c.toDataURL('image/jpeg', 0.86)
        if (save()) {
          void perfil.confirmar()
          toast(animal[n] + ' entrou no diário!')
        } else toast('Foto disponível nesta sessão.')
        renderHUD()
      }
      return
    }
    if (id === 'jump' && !salto && !molhado && !ride) tapJump = true
    if (id === 'speed') {
      opts.fast = !opts.fast
      save()
      renderHUD()
    }
    if (mission) missionAction(id, v)
  }
  ouvir(raiz, 'click', (e) => {
    if (perfil.pausa()) return
    const btn = e.target.closest('button[data-id]')
    if (btn && !btn.disabled) click(...btn.dataset.id.split(':'))
  })
  function loadProfile() {
    naTorre = false
    parque.zerar()
    hunting = false
    quiet = !!g.free
    challenge = 0
    ride = null
    running = null
    feedback = ''
    mission = !quiet && g.phase === 3
    $('#view').classList.remove('grayscale')
    puzzleSigns()
    started = -50
    buildHouse(0)
    buildHouse(1)
    syncExtra()
    atualizarPomar()
    if (mission) place(10, -671)
    else if (g.pos) place(...g.pos)
    else place(-4.8, 46.4, -0.62)
    if (!mission) safeLanding()
    proximity(true)
  }
  function input() {
    $('[data-id=pause]').innerHTML = ico('arrow-left')
    $('.mark').innerHTML = ico('compass')
    $('#help').innerHTML = ico('sliders-horizontal') + '<span>Apoios</span>'
    $('#full').innerHTML = ico('maximize')
    $('#full').hidden = !document.fullscreenEnabled
    $('#knob').innerHTML = ico('move')
    $('#pin').onclick = () => {
      if (g.phase < 2) click('quest')
    }
    const joypad = $('#joystick'),
      view = $('#view')
    function stick(e) {
      const r = joypad.getBoundingClientRect(),
        x = (e.clientX - r.left) / r.width - 0.5,
        y = (e.clientY - r.top) / r.height - 0.5,
        d = max(0.29, hypot(x, y))
      joy = [x / d, y / d]
      goal = null
      $('#knob').style.transform = 'translate(' + joy[0] * 32 + 'px,' + joy[1] * 32 + 'px)'
    }
    joypad.onpointerdown = (e) => {
      joypad.setPointerCapture(e.pointerId)
      stick(e)
    }
    joypad.onpointermove = (e) => {
      if (joypad.hasPointerCapture(e.pointerId)) stick(e)
    }
    joypad.onlostpointercapture = () => {
      joy = [0, 0]
      $('#knob').style.transform = ''
    }
    view.onpointerdown = (e) => {
      if (projetos?.ocupado && !projetos.correndo) {
        projetos.tocar(e, view)
        camDirty = true
        return
      }
      if (editing) {
        ghost.visible = false
        vista.iniciar(e.pointerId, e.clientX, e.clientY)
        view.setPointerCapture(e.pointerId)
        return
      }
      pointer = {
        x: e.clientX,
        y: e.clientY,
        a: yaw,
        p: pitch,
        moved: false,
      }
      view.setPointerCapture(e.pointerId)
    }
    view.onpointermove = (e) => {
      if (editing) {
        if (vista.tocando) {
          vista.arrastar(e.pointerId, e.clientX, e.clientY, e.shiftKey)
          camDirty = true
        } else if (!showRoof && !cameraAberta) preview(e)
        return
      }
      if (!pointer || mission || ride) return
      const dx = e.clientX - pointer.x,
        dy = e.clientY - pointer.y
      if (hypot(dx, dy) > 5) pointer.moved = true
      if (pointer.moved) {
        yaw = pointer.a - dx * 0.008
        pitch = clamp(pointer.p + dy * 0.005, 0.09, 1.33)
        camDirty = true
      }
    }
    view.onpointercancel = () => {
      pointer = null
      vista.cancelar()
    }
    view.onlostpointercapture = (e) => {
      if (editing) vista.soltar(e.pointerId)
    }
    view.onpointerup = (e) => {
      if (editing) {
        if (vista.soltar(e.pointerId) && !cameraAberta && !perfil.pausa()) editClick(e)
        return
      }
      if (perfil.pausa()) {
        pointer = null
        return
      }
      const p = pointer
      pointer = null
      if (!p || p.moved || ride) return

      if (mission) {
        if (!band && !running)
          missionAction(
            'go',
            e.clientX < (sidePuzzle() ? $('#dial').offsetLeft : innerWidth) / 2 ? 'l' : 'r',
          )
        return
      }
      if (uso) return
      ray(e)
      if (livre() && pertoDaCasa()) {
        const casa = buildings[island()]
        casa.group.updateMatrixWorld(true)
        const toque = caster
          .intersectObject(casa.group, true)
          .find((h) => h.object.visible && (casa.upper.visible || h.object.parent !== casa.upper))
        const j = toque?.object.userData.decorIndex
        if (j != null && moveis[g.houses[island()].decor[j][0]]) {
          if (!acessoMovel(R, world, body, user, toque.point))
            return toast('Chegue mais perto do móvel pelo lado livre.')
          return usarMovel(j)
        }
      }
      pointWalk()
    }
    view.onwheel = (e) => {
      if (editing) {
        e.preventDefault()
        vista.aproximar(Math.exp(-e.deltaY * 0.0016))
        ghost.visible = false
      } else zoom = clamp(zoom + e.deltaY * 0.013, 4.7, 30)
      camDirty = true
    }
    ouvir(window, 'keydown', (e) => {
      if (perfil.pausa()) return
      if (dlg.open || !loaded || e.ctrlKey || e.metaKey || e.altKey) return
      const k = e.key.toLowerCase()
      if (uso) {
        if (k === 'escape' || k === 'e') click('levantar')
        return
      }
      if (!e.repeat && /^[123]$/.test(k) && $('#dial').classList.contains('sinal')) {
        click('rodar', String(Number(k) - 1))
        return
      }
      if (
        (ride?.type === 'voo' || ride?.type === 'sail') &&
        (k === 'escape' || k === 'e') &&
        !e.repeat
      ) {
        click('exitride')
        return
      }
      if ((ride?.tipoParque || ride?.type === 'sail') && k === 'm' && !e.repeat) {
        click('map')
        return
      }
      if (ride?.tipoParque && (k === 'e' || k === 'escape') && !e.repeat) {
        click('exitride')
        return
      }
      if (k === 'escape') {
        click(editing ? 'cancel' : 'pause')
        return
      }
      if (projetos?.ocupado && !projetos.correndo) return
      if (editing && vista.acao(k)) {
        camDirty = true
        ghost.visible = false
        e.preventDefault()
        return
      }
      if (editing || (ride && !(ride.type === 'sail' && !ride.guiado))) return
      if (mission && k !== 'e' && k !== 'm') return
      if (k === 'm') click('map')
      if (k === 'e' && !e.repeat) $('#dial button:not(:disabled)')?.click()
      if (k === ' ' && raiz.activeElement?.matches('button')) return
      if (k === ' ' && !naTorre && !salto && !molhado && !ride) {
        e.preventDefault()
        if (!e.repeat) tapJump = true
      }
      if (
        ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 's', 'd', 'w', 'q', 'r'].includes(
          k,
        )
      ) {
        e.preventDefault()
        goal = null
        io[k] = 1
      }
    })
    ouvir(window, 'keyup', (e) => {
      delete io[e.key.toLowerCase()]
    })
    function soltar() {
      vista.cancelar()
      io = {}
      pointer = null
      goal = null
      tapJump = false
      joypad.onlostpointercapture()
      camDirty = true
    }
    ouvir(renderer.domElement, 'webglcontextlost', (e) => {
      e.preventDefault()
      perdido = true
      soltar()
      sincronizar()
      toast('A imagem foi pausada. Recuperando a cena…')
    })
    ouvir(renderer.domElement, 'webglcontextrestored', () => {
      perdido = false
      painel?.restaurar()
      sincronizar()
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = T.PCFShadowMap
      renderer.shadowMap.autoUpdate = false
      renderer.shadowMap.needsUpdate = true
      resize()
      toast('Cena recuperada.')
    })
    ouvir(window, 'blur', soltar)
    ouvir(document, 'visibilitychange', () => {
      sincronizar()
      if (document.hidden) {
        soltar()
        remember()
      }
    })
    ouvir(window, 'pagehide', remember)
  }
  function remember() {
    if (visitandoObra || projetos?.ocupado) return
    if (
      loaded &&
      !editing &&
      !mission &&
      !ride &&
      !naTorre &&
      !molhado &&
      dry(user.x, user.z) &&
      !sobrePassarela(user.x, user.z)
    ) {
      const p = [user.x, user.z, yaw].map((n) => Math.round(n * 100) / 100)
      if (g.pos?.every((n, j) => n === p[j])) return
      g.pos = p
      save()
    }
  }

  // Simulação em passos fixos e desenho
  function sidePuzzle() {
    return innerHeight <= 520 && innerWidth >= 560
  }
  function physics(dt) {
    const x = controle.x + joy[0] + (io.d || io.arrowright || 0) - (io.a || io.arrowleft || 0),
      z = controle.z + joy[1] + (io.s || io.arrowdown || 0) - (io.w || io.arrowup || 0)
    yaw += dt * (controle.giro + (io.q || 0) - (io.r || 0)) * 2
    let vx = x * cos(yaw) + z * sin(yaw),
      vz = z * cos(yaw) - x * sin(yaw)
    if (salto) goal = null
    if (goal) {
      const p = goal.path[0],
        rx = p.x - user.x,
        rz = p.z - user.z,
        r = hypot(rx, rz)
      if (r < goal.best - 0.035) {
        goal.best = r
        goal.stall = 0
      } else goal.stall += dt
      if (r < 0.22 || goal.stall > 0.72) {
        if (goal.stall > 0.72) {
          toast('Há um obstáculo aqui. Escolha outro ponto.')
          goal = null
        } else {
          goal.path.shift()
          goal.best = Infinity
          if (!goal.path.length) goal = null
        }
        vx = vz = 0
        velocity = { x: 0, z: 0 }
      } else {
        const f = min(1, r * 1.65) / r
        vx = rx * f
        vz = rz * f
      }
    }
    const d = max(1, hypot(vx, vz)),
      speed = molhado ? 3.65 : correr() ? A.MUNDO.correr * 1.68 : A.MUNDO.andar
    A.aproximarVelocidade(
      velocity,
      (vx / d) * speed,
      (vz / d) * speed,
      onGround || molhado ? A.PERFIS.chao : A.PERFIS.ar,
      dt,
    )
    if (naTorre) {
      user.vy = 0
      const movimento = moverCapsula(controller, body, user, velocity, dt, A.CORPO.doCentroAoPe)
      user.x = clamp(user.x + movimento.x, 100.6, 123.4)
      user.z = clamp(user.z + movimento.z, -109.88, -106.12)
      user.y = parque.piso + 9.06
      if (hypot(vx, vz) > 0.07) user.angle = atan2(vx, vz)
      tapJump = false
      return
    }
    if (salto) {
      // Mesmo impulso, gravidade e colisores do pulo livre. Só a direção é guiada.
      velocity.x = salto.vx + (salto.aceleracao ?? 0) * salto.tempo
      velocity.z = salto.vz
      salto.tempo += dt
    }
    if (A.passoDoPulo(jump, onGround && !molhado, tapJump && !molhado, dt))
      user.vy = salto?.impulso ?? A.MUNDO.pulo
    tapJump = false
    user.vy -= A.MUNDO.gravidade * dt
    let delta = moverCapsula(controller, body, user, velocity, dt, A.CORPO.doCentroAoPe, apoio),
      nx = user.x + delta.x,
      nz = user.z + delta.z
    if (ponteAberta(g) && nz < bz && nz > ez && abs(user.x) <= 2.18) nx = clamp(nx, -2.17, 2.17)
    if (!permitido(nx, nz)) {
      if (molhado && time - ultimoLimite > 5) {
        toast('Fim da área de nado. Vire ou volte à margem.')
        ultimoLimite = time
      }

      if (permitido(user.x, nz)) nx = user.x
      else if (permitido(nx, user.z)) nz = user.z
      else {
        nx = user.x
        nz = user.z
      }
    }
    if (molhado) {
      // Encostar em um casco ou no limite interrompe a braçada e a esteira.
      if (Math.abs(nx - user.x) < 0.0001) velocity.x = 0
      if (Math.abs(nz - user.z) < 0.0001) velocity.z = 0
    }
    if (visitandoObra) {
      if (abs(nx - lotX) > 17 || nz - lotZ(editI) < -17 || nz - lotZ(editI) > 13.8) {
        goal = null
        nx = user.x
        nz = user.z
      }
    }
    user.x = nx
    user.z = nz
    user.y += delta.y
    const piso = terrain(nx, nz)
    const agua = nivel(nx, nz)
    const flutuar = agua - 0.82 + onda(nx, nz, opts.reduce ? 0 : time, agua === LAGO)
    if (user.y < piso - 0.34) user.y = piso + 0.08
    if (piso < flutuar && (user.y < flutuar || (nadando && user.vy < 0))) {
      user.y = flutuar
      user.vy = 0
    }
    const dentro = user.y < agua - (molhado ? 0.025 : 0.095)
    const fundo = dentro && user.y < agua - (nadando ? 0.54 : 0.65)
    if (!dentro && molhado) entradaGuiada = null
    if (
      !dentro &&
      piso > agua + 0.34 &&
      onGround &&
      Math.abs(piso - user.y) < 0.22 &&
      !onDeck(nx, nz)
    ) {
      if (
        entradaGuiada === null &&
        (!margemSegura || hypot(margemSegura.x - nx, margemSegura.z - nz) > 0.8)
      )
        margemSegura = { x: nx, z: nz, yaw }
    }
    if (dentro !== molhado || fundo !== nadando) {
      if (dentro !== molhado) trocaAgua = time
      molhado = dentro
      nadando = fundo
      mudouAgua = true
    }
    onGround = noChao(controller, user, piso, onGround)
    if (salto && ((onGround && salto.tempo > 0.18) || salto.tempo > 2)) {
      salto = null
      velocity = { x: 0, z: 0 }
    }
    if (onGround && user.vy < 0) user.vy = 0
    if (hypot(vx, vz) > 0.07) {
      const diff = atan2(vx, vz) - user.angle
      user.angle += atan2(sin(diff), cos(diff)) * min(1, dt * 15)
    }
  }
  function init() {
    setup()
    decorate(0)
    decorate(1)
    parque = construirParque({ scene, land, solid, baloes: files.baloes.frames[0] })
    parque.abrir(!!g.castelo, g.castelo === 2)
    initExtra()
    projetos = abrirSegundoMapa({
      lumi,
      perfil,
      parque,
      scene,
      land,
      shape,
      cube,
      solid,
      world,
      g,
      livro,
      sinais,
      faixa,
      b,
      go,
      $,
      container,
      modal,
      save,
      toast,
      place,
      safeLanding,
      opts,
      leitura: perfil.somenteLeitura,
      chegarNaSala(qual) {
        if (qual === 'escada' && naTorre) {
          place(102, -108, PI)
          naTorre = true
          user.y = parque.piso + 9.06
          pitch = 0.33
          proximity(true)
          return
        }
        const [, x, z] = salas[qual]
        levar(x, z)
      },
      invalidar() {
        camDirty = true
      },
      foto(n) {
        snapshot = () => {
          if (!projetos.ocupado) return
          const c = document.createElement('canvas'),
            v = renderer.domElement
          c.width = 440
          c.height = 248
          const w = min(v.width, (v.height * 440) / 248),
            h = (w * 248) / 440
          c.getContext('2d').drawImage(
            v,
            (v.width - w) / 2,
            max(0, (v.height - h) / 2 - v.height * 0.14),
            w,
            h,
            0,
            0,
            440,
            248,
          )
          fotos[n] = c.toDataURL('image/jpeg', 0.85)
          toast('Foto no Diário durante esta sessão.')
        }
      },
      parar() {
        io = {}
        joy = [0, 0]
        pointer = goal = salto = null
        tapJump = false
        velocity = { x: 0, z: 0 }
        camDirty = true
      },
      retomar() {
        safeLanding()
        proximity(true)
        remember()
      },
      atualizarHorta() {
        recantos.atualizar()
      },
      guiar(p, como, vento = 0) {
        if (como === 'inicio') {
          user.y = p.y + 0.04
          pitch = 0.52
          zoom = 8
          return
        }
        if (como === 'andar') {
          goal = { path: [p], best: Infinity, stall: 0 }
          return
        }
        if (!onGround || salto) return
        const v = A.MUNDO.pulo * (como === 'cipo' ? 1.18 : como === 'impulso' ? 1.06 : 1),
          grav = A.MUNDO.gravidade
        const d = v * v - 2 * grav * (p.y - user.y)
        if (d < 0 || hypot(user.x - p.x, user.z - p.z) > 6) {
          toast('Use Retomar para voltar à última plataforma.')
          return
        }
        const duracao = (v + Math.sqrt(d)) / grav
        const aceleracao = como === 'impulso' ? vento * 6 : 0
        salto = {
          impulso: v,
          aceleracao,
          vx: (p.x - user.x) / duracao - aceleracao * duracao * 0.5,
          vz: (p.z - user.z) / duracao,
          tempo: 0,
        }
        tapJump = true
        goal = null
      },
    })
    makeBatches()
    input()
    loadProfile()
    resize()
    painel = inspecao({ scene, world, renderer, container, signal, controller, body, sim, faixa })
    loaded = true
    $('#load').remove()
    frame = requestAnimationFrame(tick)
  }
  let alturaDaCena = 1
  function resize() {
    const w = innerWidth,
      h = max(1, innerHeight - $('#bar').offsetHeight)
    alturaDaCena = h
    renderer.setSize(w, h, false)
    cam.aspect = w / h
    cam.updateProjectionMatrix()
    camDirty = true
    container.style.setProperty('--dh', $('#dial').offsetHeight + 'px')
  }
  let lastShadow = 0,
    lastPaint = 0,
    quadrosLentos = 0,
    quadrosRapidos = 0,
    snapshot = null
  function tick(t) {
    frame = requestAnimationFrame(tick)
    if (perdido || painel?.parado) return
    if (perfil.pausa()) {
      if (dlg.open) dlg.close()
      io = {}
      goal = null
      joy = [0, 0]
      tapJump = false
      sincronizar()
      return
    }
    if (dlg.open || document.hidden) {
      io = {}
      tapJump = false
      joy = [0, 0]
      sincronizar()
      return
    }
    const intervalo = sim.quadro(t),
      dt = painel ? painel.tempo(intervalo) : intervalo
    painel?.iniciar()
    let pad
    if (
      document.hasFocus() &&
      !editing &&
      !mission &&
      !uso &&
      (!projetos.ocupado || projetos.correndo)
    ) {
      try {
        pad = navigator.getGamepads?.()[0]
      } catch {}
    }
    controle.atualizar(pad)
    if (controle.acao) {
      if (ride) click('exitride')
      else $('#dial button:not(:disabled)')?.click()
      return
    }
    if (controle.pulo && !naTorre && !salto && !molhado && !ride) tapJump = true
    if (controle.x || controle.z) goal = null
    const moving =
      controle.x ||
      controle.z ||
      controle.giro ||
      goal ||
      salto ||
      Object.keys(io).length ||
      tapJump ||
      time - trocaAgua < 0.6 ||
      (!onGround && !nadando) ||
      hypot(velocity.x, velocity.z) > 0.005 ||
      joy[0] ||
      joy[1]
    const redraw =
      painel ||
      camDirty ||
      uso ||
      moving ||
      running ||
      ride ||
      (projetos?.animar && !opts.reduce) ||
      projetos?.transicao ||
      (g.phase === 5 && time - started < 9) ||
      snapshot

    if (dt && !perfil.somenteLeitura) atualizarCuidados(dt)
    time += dt
    const animar =
      !opts.reduce &&
      !editing &&
      (molhado ||
        destinos.includes(atSite) ||
        hypot(user.x - 94, user.z - 43) < 31 ||
        user.y < 3 ||
        hypot(user.x, user.z - offset(island())) > 170 ||
        (localSinal >= 0 && sinais.acesos.includes(localSinal)) ||
        (atSite === '0:8' && sinais.bandeira) ||
        projetos?.pertoDeCena)
    if (
      !redraw &&
      t - lastPaint < (editing || opts.reduce ? 20000 : animar ? 42 : 900) &&
      !challenge
    )
      return
    if (moving && !editing && !snapshot && dt) {
      quadrosLentos = dt > 0.049 ? quadrosLentos + 1 : max(0, quadrosLentos - 1)
      quadrosRapidos = dt < 0.023 ? quadrosRapidos + 1 : 0
      if (quadrosLentos >= 42 || quadrosRapidos >= 240) {
        const teto = limite()
        const escala = min(
          teto,
          max(0.85, renderer.getPixelRatio() + (quadrosLentos >= 42 ? -0.15 : 0.1)),
        )
        if (escala !== renderer.getPixelRatio()) {
          renderer.setPixelRatio(escala)
          resize()
        }
        quadrosRapidos = quadrosLentos = 0
      }
    }
    lastPaint = t
    if (!uso && !editing && !mission && !ride && (!projetos.ocupado || projetos.correndo)) {
      alpha = sim.avancar(dt, integrar)
      if (!visitandoObra && !projetos?.ocupado) proximity()
      if (time - updated > 1) {
        if (time - ultimaPosicao > 6) {
          remember()
          ultimaPosicao = time
        }
        updated = time
      }
    } else {
      pose.reset()
      apoio.reset()
    }
    projetos.proximidade(
      user,
      !uso && !ride && !mission && !editing && !visitandoObra && !molhado && !challenge,
      atSite,
      localAtual,
      naTorre,
    )
    projetos.atualizar(user, dt, time, onGround)
    for (const casa of buildings)
      for (const [o, dir] of casa.giram)
        o.rotation.y = (dir * PI) / 2 + (opts.reduce || editing ? 0 : sin(time * 1.6) * 0.68)
    recantos.mostrar(user.x, user.z, projetos.aerea)
    cenario.mostrar(user, time, opts.reduce, projetos.aerea)
    walkMission()
    if (ponteAberta(g) && time - started < 10) {
      const phase = A.estadoDaPonte(true, started, time)
      spans.forEach((o, j) => {
        o.visible = opts.reduce || phase === 'aberta' || j < (spans.length * (time - started)) / 8
      })
    }
    let u = ride || editing || mission || uso || projetos.ocupado ? user : pose.ler(user, alpha),
      visibleCam = cam
    hero.visible = !editing
    hero.position.set(u.x, u.y, u.z)
    hero.rotation.set(0, u.angle, 0, 'YXZ')
    if (!ride && !naTorre && u.x > 97 && u.x < 127 && u.z < -89 && u.z > -115) {
      hero.position.y +=
        smooth(min(u.x - 97, 127 - u.x, -89 - u.z, u.z + 115) * 3) *
        (0.09 + 0.07 * smooth((2.55 - abs(u.x - 112)) * 3))
    }
    if (ride?.type !== 'cross' && ride?.type !== 'pulo' && ride?.type !== 'toboga')
      stepAnim(hero, !ride && !uso && !editing && !mission && deslocando)
    // Corrige a altura dos ombros sem deslocar a cápsula que colide com o leito.
    if (personalizado && !ride && !editing && !mission) hero.position.y += personalizado.flutuacao()
    shadow.position.set(
      u.x,
      plataforma >= 0 && emPista >= 0
        ? recantos.pistas[emPista].plataformas[plataforma].y + 0.03
        : u.y > 3.5 && sobrePassarela(u.x, u.z)
          ? rio.altura + 0.035
          : terrain(u.x, u.z) + 0.093,
      u.z,
    )
    const i = island(),
      inHome = buildings[i].plan.dentro.has(A.chaveDaCelula(A.celulaEm(u.x - lotX, u.z - lotZ(i))))
    const compass = $('#finder')
    compass.hidden = true
    if (hunting && !editing && !mission && !ride && nearToken < 0 && !(u.z < bz && u.z > ez)) {
      let dst = Infinity,
        heading
      for (const [indice, t] of tokens.entries()) {
        if (g.found.includes(indice) || island(t.z) !== i) continue
        const dx = t.x - u.x,
          dz = t.z - u.z,
          r = hypot(dx, dz)
        if (r < dst) {
          dst = r
          heading = atan2(dx, -dz) + yaw
        }
      }
      if (!isFinite(dst)) {
        hunting = false
        toast('Você já encontrou todos os baús desta ilha!')
      } else {
        compass.hidden = false
        compass.firstChild.style.transform = 'rotate(' + heading + 'rad)'
        compass.lastChild.textContent = 'Baú · ' + Math.round(dst) + ' m'
      }
    }
    if (beacon) beacon.visible = !!goal && !mission && !ride && !editing
    const dentroCastelo = !ride && u.x > 96 && u.x < 128 && u.z < -87 && u.z > -117
    parque.mostrar(
      projetos.visitanteCastelo ?? u,
      naTorre || ride?.type === 'escada',
      projetos.aerea,
    )
    const dst =
        (dentroCastelo ? (naTorre ? 10 : 12.8) : inHome ? 6.5 : zoom) *
        (cam.aspect < 0.88 ? 1.19 : 1),
      tilt = dentroCastelo ? max(0.75, pitch) : inHome ? max(0.61, pitch) : pitch
    const high = nadando
      ? 0.94
      : localAtual === 'castelo' && zoom > 20
        ? 5.8
        : cam.aspect < 0.88
          ? 1
          : 1.38
    cam.position.set(
      u.x + dst * sin(yaw) * cos(tilt),
      u.y + high + dst * sin(tilt),
      u.z + dst * cos(yaw) * cos(tilt),
    )
    cam.position.y = max(cam.position.y, land(cam.position.x, cam.position.z) + 1.25)
    if (!ride && !mission && !editing)
      for (let k = 0.2; k < 1; k += 0.14) {
        const h = terrain(mix(u.x, cam.position.x, k), mix(u.z, cam.position.z, k))
        cam.position.y = max(cam.position.y, u.y + high + (h + 0.58 - u.y - high) / k)
      }
    if (molhado) aguas.enquadrar(cam, u)
    cam.lookAt(u.x, u.y + high, u.z)
    if (!editing && !mission && !ride && localSinal >= 0) {
      const p = lugares[localSinal]
      const z = p.z + offset(localSinal >> 1)
      const peso =
        1 - smooth(hypot(u.x - p.x, u.z - z) / 4 + abs(sin(yaw / 2)) * 3 + abs(pitch - 0.29) * 3)
      if (peso > 0) {
        const dist = max(zoom + 3, 12 / cam.aspect)
        cam.position.lerp(new V(p.x, u.y + dist * 0.27 + 1.65, z + dist - 4), peso)
        cam.lookAt(
          mix(u.x, p.x, peso),
          u.y + mix(high, cam.aspect > 1.8 ? 0.5 : 0.72, peso),
          mix(u.z, z - 4, peso),
        )
      }
    }
    if (!editing && !mission && !ride && !projetos.ocupado && !uso && !inHome)
      braco.ajustar(cam, u, high, dt)
    else braco.reset()
    if (!editing) {
      let cut = inHome
      if (!cut && !ride && abs(u.x - lotX) < 40 && abs(u.z - lotZ(i)) < 40) {
        for (let t = 0.025; t < 1; t += 0.025) {
          if (mix(u.y + 1, cam.position.y, t) > u.y + 5.8) break
          const x = mix(u.x, cam.position.x, t) - lotX,
            z = mix(u.z, cam.position.z, t) - lotZ(i)
          if (buildings[i].plan.dentro.has(A.chaveDaCelula(A.celulaEm(x, z)))) {
            cut = true
            break
          }
        }
      }
      for (let j = 0; j < 2; j++) {
        const building = buildings[j]
        if (cut && j === i) building.ocultarAte = time + 0.16
        building.upper.visible =
          projetos.aerea >= 0 || j !== i || (!cut && time >= (building.ocultarAte ?? 0))
        for (const tree of building.tall) {
          const x = tree.position.x + lotX - u.x,
            z = tree.position.z + lotZ(j) - u.z
          const dx = cam.position.x - u.x,
            dz = cam.position.z - u.z,
            f = (dx * x + dz * z) / (dx * dx + dz * dz)
          tree.visible =
            projetos.aerea >= 0 ||
            !(
              f > 0.01 &&
              f < 1.25 &&
              hypot(x - f * dx, z - f * dz) < (tree.visible ? 2.05 : 2.4) &&
              building.group.position.y + furniture[tree.name][0] >
                mix(u.y + 0.9, cam.position.y, f)
            )
        }
      }
    }
    if (mission) {
      const w = innerWidth,
        h = renderer.domElement.clientHeight,
        top = 8,
        side = sidePuzzle(),
        pane = side ? $('#dial').offsetLeft - 8 : w,
        base = side ? h - 8 : $('#dial').getBoundingClientRect().top - $('#bar').offsetHeight - 12
      const sc = min(pane / 28, max(100, base - top) / 33),
        mid = (top + base) / 2
      Object.assign(questCam, {
        left: -pane / 2 / sc,
        right: (w - pane / 2) / sc,
        top: mid / sc,
        bottom: (mid - h) / sc,
      })
      questCam.position.set(10, 69, -649)
      questCam.lookAt(10, 19, -692)
      questCam.updateProjectionMatrix()
      questCam.updateMatrixWorld()
      visibleCam = questCam
      hero.rotation.y = PI
    }
    canoa.casco.visible = ride?.type === 'sail'
    shadow.visible = !editing && !ride && !naTorre && !molhado
    if (!mission) trail.visible = !editing && island() === 1
    else trail.visible = true
    if (ride) {
      const f = time - ride.t
      if (ride?.type === 'voo') {
        cenario.voar(cam, hero, u, f, opts.reduce)
      }
      if (ride?.type === 'bridge') {
        cam.position.set(-24, 29, bz + 13)
        cam.lookAt(0, 4, bz - 43)
      }
      if (ride?.type === 'cross') {
        const k = opts.reduce ? 1 : min(1, f / 6.5)
        u.z = mix(bz, ez, k)
        u.y = terrain(0, u.z) + 0.06
        hero.rotation.y = PI
        stepAnim(hero, true)
        cam.position.set(0, 10 + u.y, u.z + 17)
        cam.lookAt(0, u.y, u.z - 5)
        if (k === 1) {
          click('exitride')
          return
        }
      }
      if (ride.tipoParque && quadroLocal(dt)) return
      if (ride?.type === 'sail')
        canoa.atualizar({
          u,
          hero,
          cam,
          ride,
          t: time,
          dt,
          reduzir: opts.reduce,
          io,
          joy: [joy[0] + controle.x, joy[1] + controle.z],
          aviso: toast,
        })
      if (ride?.type === 'night') {
        cam.position.set(-102, land(-102, -636) + 1, -636)
        cam.lookAt(-101, land(-102, -636) + 6, -646)
      }
      if (ride?.type === 'look') {
        cam.position.set(153, land(153, -630) + 16, -623)
        cam.lookAt(108, 13, -670)
      }
    }
    sky.material.uniformsNeedUpdate = false
    // O crepúsculo acompanha a entrada no vale, inclusive quando se chega a pé.
    const vale = lugares[2]
    const intensidade =
      (!ride && !mission && !editing) || ride?.type === 'voo'
        ? smooth((19 - hypot(u.x - vale.x, u.z - vale.z - offset(1))) / 11)
        : 0
    const night = ride?.type === 'night' || intensidade > 0.98
    stars.visible = night
    sky.visible = !night
    scene.background.set(night ? 0x182954 : 0x91deff)
    sun.intensity = ride?.type === 'night' ? 0.32 : mix(2.28, 0.55, intensidade)
    scene.fog.color.set(night ? 0x213458 : 0xbeeafa)
    ambiente.intensity = mix(1.54, 0.8, intensidade)
    if (ride?.type !== 'barco' && !(projetos.ocupado && !projetos.correndo))
      parque.repouso(time, opts.reduce)
    aguas.animar({
      aerea: projetos.aerea,
      gotas: perfis[qualidade].gotas,
      u,
      t: time,
      reduzir: opts.reduce,
      noite: night,
      molhado,
      barco: ride?.type === 'sail',
      velocidade: ride?.vel ?? hypot(velocity.x, velocity.z),
    })
    for (const a of tokens) {
      a.j.rotation.y = time
      a.j.position.y = a.o.position.y + 2 + 0.17 * sin(2 * time)
    }
    const panoramica = ride?.type === 'mirante' || (ride?.atracao && opts.reduce)
    scene.fog.density = panoramica ? 0.0018 : editing ? 0.0019 : mission ? 0.0046 : 0.0103
    if (editing) visibleCam = editView()
    if (uso) {
      const { x, y, z, a, jeito } = uso
      if (!uso.livre) buildings[i].upper.visible = false
      shadow.visible = false
      hero.position.set(x, y, z)
      hero.rotation.y = a + (jeito === 'comer' ? PI : 0)
      const lado =
        a + (jeito === 'deitar' ? 0.7 : jeito === 'comer' ? 1.23 : uso.id === 'bear' ? -0.95 : 0.24)
      const recuo = innerWidth < 500 ? 3.8 : 2.85
      cam.position.set(x + sin(lado) * recuo, y + 3.55, z + cos(lado) * recuo)
      cam.lookAt(x, y + 0.37, z)
      if (uso.id === 'pot') {
        hero.visible = false
        buildings[i].vasos.animar(time, uso, opts.reduce)
        cam.position.set(x + sin(a) * 2.3, y + 4.2, z + cos(a) * 2.3)
        cam.lookAt(x, y + 0.04, z)
      }
    }
    const vistaProjeto = projetos.camera(innerWidth, alturaDaCena)
    for (const p of pals) p.o.visible = !vistaProjeto
    for (const [j, t] of tokens.entries())
      t.o.visible = t.j.visible = (!vistaProjeto || projetos.aerea >= 0) && !g.found.includes(j)
    if (vistaProjeto) {
      visibleCam = vistaProjeto
      scene.fog.density = projetos.aerea >= 0 ? 0.00006 : 0.0022
      sky.visible = false
      hero.visible = shadow.visible = false
      projetos.passageiro(hero)
      const hora = projetos.horario
      scene.background.set(
        hora === 2 ? 0x213458 : projetos.entardecer || hora === 1 ? 0xffab89 : 0x82d9fe,
      )
      if (hora >= 0) {
        scene.fog.color.copy(scene.background)
        sun.intensity = [2.28, 1.72, 0.54][hora]
        ambiente.intensity = hora === 2 ? 1.02 : 1.54
        stars.visible = hora === 2
      }
    }
    // Em telas baixas, reserve a faixa do mapa e a dos controles do passeio.
    const fixa = ride?.atracao && opts.reduce
    const escala = fixa ? clamp((alturaDaCena - 185) / (alturaDaCena * 0.6), 0.48, 1) : 1
    if (cam.zoom !== escala) {
      cam.zoom = escala
      cam.updateProjectionMatrix()
    }
    cam.updateMatrixWorld()
    sky.position.copy(visibleCam.position)

    const indicador = $('#passageiro')
    indicador.hidden = !fixa
    if (!indicador.hidden) {
      const pt = hero.position
        .clone()
        .add(new V(0, 1.7, 0))
        .project(cam)
      const abaixo = ((1 - pt.y) * alturaDaCena) / 2 < 109
      indicador.classList.toggle('abaixo', abaixo)
      if (abaixo) pt.copy(hero.position).project(cam)
      indicador.style.left = (pt.x + 1) * 50 + '%'
      indicador.style.top = (1 - pt.y) * 50 + '%'
    }
    const pin = $('#pin')
    pin.hidden = true
    if (
      !mission &&
      !editing &&
      !ride &&
      !quiet &&
      !localAtual &&
      g.phase < 2 &&
      atSite !== '0:1' &&
      nearToken < 0
    ) {
      const pt = new V(10, land(10, 26) + 3.8, 26).project(cam)
      if (pt.z < 1 && abs(pt.x) < 0.96 && abs(pt.y) < 0.76) {
        pin.hidden = false
        pin.style.left = (pt.x + 1) * 50 + '%'
        pin.style.top = (1 - pt.y) * 50 + '%'
      }
    }
    if (
      camDirty ||
      abs(user.x - lastX) + abs(user.z - lastZ) > 1.6 ||
      ((moving || ride?.tipoParque) && t - lastShadow > perfis[qualidade].sombra)
    ) {
      const texel = 52 / sun.shadow.mapSize.x
      const sx = Math.round(u.x / texel) * texel,
        sz = Math.round(u.z / texel) * texel
      const sy = Math.round(u.y * 4) / 4
      sun.position.set(sx + 23, sy + 37, sz + 18)
      sun.target.position.set(sx, sy, sz)
      renderer.shadowMap.needsUpdate = true
      lastShadow = t
    }
    updateBatches(visibleCam)
    painel?.antes(
      hero,
      visibleCam,
      ride?.type ??
        (editing
          ? 'construir'
          : mission
            ? 'missão'
            : uso
              ? 'móvel'
              : nadando
                ? 'nadar'
                : projetos.ocupado
                  ? 'oficina'
                  : 'livre'),
    )
    renderer.render(scene, visibleCam)
    painel?.fim(sim.intervalo)
    if (snapshot) {
      snapshot()
      snapshot = null
    }
  }

  let frame = 0,
    ultimaPosicao = 0
  ouvir(window, 'resize', () => {
    if (loaded) resize()
  })
  signal.addEventListener(
    'abort',
    () => {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      if (dlg.open) dlg.close()
      liberarCena(scene, files)
      sun?.shadow.dispose()
      aguas?.soltar()
      renderer?.dispose()
      world?.free()
      raiz.replaceChildren()
    },
    { once: true },
  )
  $('#zappy').src = raw.happy
  rapier ??= R.init()
  const [lumi] = await Promise.all([carregarLumis(signal), rapier, unpack()])
  if (!signal.aborted) init()
}
