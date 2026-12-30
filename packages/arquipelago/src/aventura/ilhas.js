import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import {
  centroDoRio,
  dentroDaBoia,
  LAGO,
  leito,
  MAR,
  margemDoLago,
  nivel,
  nomes,
  passeio,
  praia,
  rio,
  sobrePassarela,
  trecho,
} from './aguas'
import { projetarAnexo } from './anexos'
import { enquadrar } from './apresentacao/camera'
import { instancias } from './apresentacao/instancias'
import { poseDoAvatar } from './apresentacao/pose'
import { controleResolucao } from './apresentacao/resolucao'
import { vestirAvatar } from './avatar'
import { construirParque } from './brinquedos'
import { cameraDoLote, invadeLote, planta } from './cameraDoLote'
import { criarCanoa } from './canoa'
import celebrando from './celebrating.webp'
import { montarSinais } from './cenariosSinais'
import { consolidate, montarCasa } from './construcao/casa'
import { catalogue, furniture } from './construcao/catalogo'
import { validacaoDoLote } from './construcao/validar'
import { acessoMovel, apoioMovel, bracoCamera, camada, grupo as grupos } from './contato'
import { cuidar, folego, lanche, motivos, moveis } from './cuidados'
import { FIM_ESCADA, passosEscada } from './escorregador'
import css from './estilos.css' with { type: 'text' }
import { distribuir, reordenar } from './estufaCasa'
import { avaliarRota, propostas } from './faixas'
import { teclado, teclas } from './fisica/comandos'
import { criarMovimento, locomover } from './fisica/locomocao'
import { MundoDasIlhas } from './fisica/mundo'
import { navegacao } from './fisica/navegacao'
import feliz from './happy.webp'
import { historia } from './historia'
import glyphs from './icones.json'
import { gems, sites } from './ilhas/geografia'
import { montarIlha } from './ilhas/montagem'
import { sorteio } from './ilhas/sementes'
import { inspecao } from './inspecao'
import { podeAndar, progressoTorre, proximaFracao, registrarPasseio } from './interacoes'
import { mostrarDialogo } from './interface/dialogos'
import { desenharAtlas } from './interface/mapa'
import { exibirMissao } from './interface/missao'
import { atualizarPainel } from './interface/painel'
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
import { carregarLumis } from './lumisDaPraca'
import * as A from './motor'
import {
  atracoes,
  pontoDeVisita,
  retomarEnigma,
  simbolos,
  testarSequencia,
  visitas,
} from './passeios'
import { montarRecantos } from './recantos'
import { carregarAcervo } from './recursos/acervo'
import pacote from './recursos/local'
import { efeitosLocais, liberarCena } from './recursosDaCena'
import { abrirSegundoMapa } from './segundoMapa'
import { controleAnalogico, passo, poseVisual, relogio } from './simulacao'
import { abrirSinais, lugares } from './sinais'
import { montarAgua } from './superficie'
import tela from './tela.html' with { type: 'text' }

const url = (path) => new URL(path, import.meta.url).href
const raw = { happy: url(feliz), celebrating: url(celebrando) }
let rapier
/** @param {HTMLElement} el @param {import('./sessao').PerfilAventura} perfil */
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
  const { between: brilho } = sorteio('luzes')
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
      pulo = mov.tapJump
    const antes = mov.molhado
    physics(dt)
    efeitos.tocar(hypot(user.x - x, user.z - z), mov.onGround, mov.molhado, antes !== mov.molhado)
    painel?.passo(
      inicio,
      user,
      mov.velocity,
      io,
      [joy[0] + controle.x, joy[1] + controle.z],
      pulo,
      mov.yaw,
      mov.onGround,
    )
    pose.depois(user)
    deslocando = hypot(user.x - x, user.z - z) / dt > (deslocando ? 0.055 : 0.14)
  }
  const mov = criarMovimento(),
    entradas = teclado(),
    io = entradas.consumir()
  let user = { x: -5.65, y: 0, z: 47, angle: 0.27, vy: 0 },
    pitch = 0.39,
    zoom = 9,
    lookDir = new V(),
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
        !mov.onGround && !ride,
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
    const hit = world.criarObstaculo(x, z, w, d, ang, home, base, height, circular)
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
  const visibilidade = instancias({ batch, files, common, scene, lotX, lotZ, island, mix, perfis })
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
    const { between } = sorteio('ceu')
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
    world = new MundoDasIlhas()
    ;({ controller, body } = world.criarAvatar())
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
    mov.goal = { path: [{ x, z }], best: Infinity, stall: 0 }
    marcarDestino(x, z)
    camDirty = true
  }

  function safeLanding() {
    if (!ponteAberta(g) && island()) {
      place(11, 30, 0.18)
      return
    }
    const p = nearestDry(user.x, user.z, obstacles(user.x, user.z, 22), 20)
    if (!p) place(11, 30, 0.18)
    else if (p.x !== user.x || p.z !== user.z) place(p.x, p.z, mov.yaw)
  }
  let beacon
  function pointWalk() {
    if (naTorre) {
      const ponto = caster.ray.intersectPlane(
        new T.Plane(new V(0, 1, 0), -parque.piso - 9.06),
        new V(),
      )
      if (ponto)
        mov.goal = {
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
    if (mov.molhado && a && permitido(a.x, a.z) && hypot(a.x - user.x, a.z - user.z) < 65)
      return irNaAgua(a.x, a.z)
    if (!a || !dry(a.x, a.z)) {
      mov.goal = null
      camDirty = true
      return toast('Toque perto de você para andar ou nadar.')
    }
    routeTo(a.x, a.z)
  }
  function routeTo(x, z) {
    mov.goal = null
    camDirty = true
    mov.goal = rota(user, x, z, toast) ?? null
    if (mov.goal) marcarDestino(mov.goal.x, mov.goal.z)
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
  const { obstacles, nearestDry, openAt, rota } = navegacao({
    solids,
    buildings,
    agua: () => aguas,
    land,
    dry,
    mix,
  })
  function buildHouse(i, design = g.houses[i]) {
    homeSolids = []
    montarCasa(i, design, {
      boxGeo,
      mesh,
      common,
      buildings,
      scene,
      world,
      lotX,
      lotZ,
      land,
      lots,
      editing,
      solid,
      cube,
      shape,
      files,
      ordenarCulturas,
      homeSolids,
    })
    camDirty = true
  }
  const { boxOf, overlapBox, conflict, accessible } = validacaoDoLote(files)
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
    !mov.molhado &&
    !naTorre &&
    !mov.salto &&
    emPista < 0
  const correr = () =>
    opts.fast && (!livre() || !mov.onGround || (cuidados.fome > 20 && !ritmo.pausa))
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
    mov.goal = null
    entradas.limpar()
    joy = [0, 0]
    mov.tapJump = false
    mov.velocity = { x: 0, z: 0 }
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
      !mov.salto &&
      !mov.goal &&
      !joy[0] &&
      !joy[1] &&
      !Object.keys(io).length &&
      time - ultimaAcao > 45
    )
      return
    const antes = motivos(cuidados, ritmo.pausa),
      estavaEmPausa = ritmo.pausa > 0
    const correndo = livre() && !uso && correr() && hypot(mov.velocity.x, mov.velocity.z) > 1.5
    ritmo = folego(cuidados, ritmo, dt, correndo)
    cuidados = cuidar(
      cuidados,
      dt,
      uso?.jeito,
      correndo,
      !!(ride?.atracao || mov.salto || editing || projetos?.ocupado || challenge),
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
  let emPista = -1,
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
  function place(x, z, view = 0) {
    mov.margemSegura = null
    mov.entradaGuiada = null
    mov.molhado = mov.nadando = false
    mov.trocaAgua = -1
    mov.mudouAgua = true
    mov.salto = null
    mov.onGround = true
    naTorre = false
    mov.jump = A.criarPulo()
    sincronizar()
    user.x = x
    user.z = z
    user.y = terrain(x, z) + 0.12
    user.vy = 0
    mov.goal = null
    mov.velocity = { x: 0, z: 0 }
    user.angle = view + 0.22
    mov.yaw = view
    zoom = 10.2
    pitch = 0.23
    camDirty = true
    entradas.limpar()
    mov.onGround = true
    mov.tapJump = false
  }

  // Distribuição das trilhas e dos modelos
  let trunk, alternate, parque, canoa, stars

  // Editor de construção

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
      pts.push(-102 + brilho(-96, 96), land(-102, -636) + brilho(6, 86), -636 - brilho(16, 92))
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
      consolidate(o, boxGeo, mesh, common)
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
      bridgeSolids.push(world.createCollider(a.setCollisionGroups(grupos(camada.mundo))))
    }
    world.sincronizar()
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
      mov.yaw = 1.25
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
      mov.yaw = 0.15
      user.angle = mov.yaw + 0.25
    }
    if (!i && j === 5) {
      mov.yaw = PI - 0.19
      zoom = 13
      pitch = 0.32
      user.angle = mov.yaw + 0.23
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
    g.pos = [user.x, user.z, mov.yaw]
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
    return exibirMissao({ g, band, faixa, proposta, b, ico, running, $, puzzleSigns, feedback })
  }
  function setRock() {
    for (const o of [trunk, alternate]) {
      const desvio = !mission && livro.rotaFinal ? livro.rotaFinal[0] === 1 : g.weather
      const active = o === trunk ? !desvio : desvio
      if (o.collider.isEnabled() !== active) {
        o.collider.setEnabled(active)
        world.sincronizar()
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
    g.pos = [user.x, user.z, mov.yaw]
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
    entradas.limpar()
    mov.velocity = { x: 0, z: 0 }
    mov.goal = null
    joy = [0, 0]
    if (atracao) {
      const novo = registrarPasseio(g, atracao.id)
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
          mov.yaw = PI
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
          world.sincronizar()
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
    return poseDoAvatar({
      uso,
      ride,
      mission,
      editing,
      time,
      trocaAgua: mov.trocaAgua,
      nadando: mov.nadando,
      molhado: mov.molhado,
      velocity: mov.velocity,
    })
  }
  function quadroLocal() {
    if (ride.atracao) {
      if (ride.fracao >= 1) {
        desembarcar()
        return true
      }
      parque.animar(ride.type, ride.fracao, ride.indice, hero, cam, opts.reduce, time, ride.lento)
      if (ride.type === 'toboga') {
        stepAnim(hero, false)
        if (ride.fracao < FIM_ESCADA) {
          personalizado?.subirDegraus(passosEscada(ride.fracao), 1, 0.27)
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
      const f = progressoTorre(time - ride.t, ride.cansado, opts.reduce)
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
    force ||= mov.mudouAgua
    mov.mudouAgua = false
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
    if (mov.molhado) label = nomes[trecho(user.x, user.z)]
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
      noCircuito && mov.onGround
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
    } else if ((id === 'retomarPista' || id === 'repetirPista') && emPista >= 0 && !mov.salto) {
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
      !mov.salto &&
      mov.onGround &&
      plataforma === livro.saltos[emPista]
    ) {
      const destino = recantos.pistas[emPista].plataformas[plataforma + 1]
      if (!destino) return true
      const v0 = A.MUNDO.pulo
      const duracao =
        (v0 + Math.sqrt(v0 * v0 - 2 * A.MUNDO.gravidade * (destino.y - user.y))) / A.MUNDO.gravidade
      mov.salto = {
        vx: (destino.x - user.x) / duracao,
        vz: (destino.z - user.z) / duracao,
        tempo: 0,
      }
      mov.tapJump = true
      mov.goal = null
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
    return atualizarPainel({
      container,
      band,
      island,
      atSite,
      $,
      ico,
      proposta,
      mission,
      nearLabel,
      b,
      g,
      livre,
      cuidados,
      ritmo,
      opts,
      correr,
      naTorre,
      ride,
      molhado: mov.molhado,
      go,
      missionUI,
      nadando: mov.nadando,
      user,
      emPista,
      livro,
      plataforma,
      salto: mov.salto,
      paginaPerto,
      lembrancaPerto,
      sinais,
      nearPet,
      localSinal,
      roteiro,
      challenge,
      frutaPerto,
      faixa,
      nearToken,
      localAtual,
      painelLocal,
      destinos,
      quiet,
      uso,
      buildings,
      raw,
    })
  }
  function modal(id, foco, indice) {
    mostrarDialogo({
      b,
      ico,
      projetos,
      id,
      indice,
      roteiro,
      lembrancaPerto,
      localSinal,
      g,
      livro,
      faixa,
      go,
      recado,
      pagina,
      dica,
      cuidados,
      island,
      pertoDaCasa,
      menuLocal,
      activeMap,
      mission,
      ride,
      atSite,
      sinais,
      hunting,
      opts,
      efeitos,
      perfis,
      qualidade,
      proposta,
      temp,
      plantasGuardadas,
      perfil,
      dlg,
      foco,
    })
    entradas.limpar()
    mov.goal = null
    mov.tapJump = false
    joy = [0, 0]
    if (id === 'map') drawMap()
  }
  function drawMap() {
    return desenharAtlas({
      $,
      activeMap,
      geo,
      mapImages,
      atSite,
      mission,
      island,
      user,
      offset,
      g,
      click,
    })
  }
  function click(id, v) {
    if (visitandoObra) {
      if (id === 'voltarObra' || id === 'pause') visitarObra(false)
      if (id === 'jump') mov.tapJump = true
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
        if (casa && !naTorre && !mov.molhado) safeLanding()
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
        if (!mov.onGround) return toast('Espere chegar ao chão.')
        mov.goal = null
        entradas.limpar()
        joy = [0, 0]
        mov.tapJump = false
        mov.velocity = { x: 0, z: 0 }
        uso = {
          jeito: id === 'dancaLivre' ? 'brincar' : 'sentar',
          x: user.x,
          y: user.y,
          z: user.z,
          a: mov.yaw,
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
      ajustar = controleResolucao()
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
      mov.yaw = 0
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
      entradas.limpar()
      joy = [0, 0]
      renderHUD()
      return
    }
    if (id === 'nadar' && !ride && !mission && destinos.includes(atSite)) {
      const tipo = destinos.indexOf(atSite)
      remember()
      const origem = [praia, margemDoLago, { x: -34, z: 149 }][tipo]
      place(origem.x, origem.z, [PI, 0, PI / 2][tipo])
      mov.entradaGuiada = tipo
      user.angle = mov.yaw + PI
      if (tipo === 1) irNaAgua(-89, -750)
      else if (tipo === 2) irNaAgua(centroDoRio(149), 149)
      else irNaAgua(23, 234)
      proximity(true)
      return
    }
    if (id === 'margem' && mov.molhado) {
      if (mov.margemSegura && island(mov.margemSegura.z) === island()) {
        place(mov.margemSegura.x, mov.margemSegura.z, mov.margemSegura.yaw)
        proximity(true)
        remember()
        return
      }
      const tipo = mov.entradaGuiada ?? trecho(user.x, user.z)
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
    if (id === 'jump' && !mov.salto && !mov.molhado && !ride) mov.tapJump = true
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
      mov.goal = null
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
        a: mov.yaw,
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
        mov.yaw = pointer.a - dx * 0.008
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
      if (k === 'm' && !e.repeat) click('map')
      if (k === 'e' && !e.repeat) $('#dial button:not(:disabled)')?.click()
      if (k === ' ' && raiz.activeElement?.matches('button')) return
      if (k === ' ' && !naTorre && !mov.salto && !mov.molhado && !ride) {
        e.preventDefault()
        if (!e.repeat) mov.tapJump = true
      }
      if (teclas.includes(k)) {
        e.preventDefault()
        mov.goal = null
        if (!e.repeat) entradas.receber(k, true)
      }
    })
    ouvir(window, 'keyup', (e) => {
      entradas.receber(e.key.toLowerCase(), false)
    })
    function soltar() {
      vista.cancelar()
      entradas.limpar()
      pointer = null
      mov.goal = null
      mov.tapJump = false
      joypad.onlostpointercapture()
      camDirty = true
    }
    ouvir(renderer.domElement, 'webglcontextlost', (e) => {
      e.preventDefault()
      perdido = true
      // Retire os vínculos da geração anterior enquanto o contexto ainda
      // está perdido. Geometrias e imagens na CPU permanecem para reenvio.
      liberarCena(scene, files)
      sun.shadow.dispose()
      sun.shadow.map = null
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
      !mov.molhado &&
      dry(user.x, user.z) &&
      !sobrePassarela(user.x, user.z)
    ) {
      const p = [user.x, user.z, mov.yaw].map((n) => Math.round(n * 100) / 100)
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
    locomover(mov, dt, {
      io,
      joy,
      controle,
      user,
      toast,
      correr,
      naTorre,
      controller,
      body,
      parque,
      apoio,
      bz,
      ez,
      permitido,
      time,
      visitandoObra,
      lotX,
      lotZ,
      editI,
      terrain,
      opts,
      onDeck,
      aberta: ponteAberta(g),
    })
  }
  function init(carga) {
    const montagem = performance.now()
    setup()
    const recursosIlha = {
      offset,
      put,
      flats,
      land,
      geo,
      lotX,
      shape,
      pals,
      solid,
      solids,
      shadows,
      mapImages,
      mesh,
      ground,
      world,
    }
    montarIlha(0, recursosIlha)
    ;({ trunk, alternate } = montarIlha(1, recursosIlha))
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
        entradas.limpar()
        joy = [0, 0]
        pointer = mov.goal = mov.salto = null
        mov.tapJump = false
        mov.velocity = { x: 0, z: 0 }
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
          mov.goal = { path: [p], best: Infinity, stall: 0 }
          return
        }
        if (!mov.onGround || mov.salto) return
        const v = A.MUNDO.pulo * (como === 'cipo' ? 1.18 : como === 'impulso' ? 1.06 : 1),
          grav = A.MUNDO.gravidade
        const d = v * v - 2 * grav * (p.y - user.y)
        if (d < 0 || hypot(user.x - p.x, user.z - p.z) > 6) {
          toast('Use Retomar para voltar à última plataforma.')
          return
        }
        const duracao = (v + Math.sqrt(d)) / grav
        const aceleracao = como === 'impulso' ? vento * 6 : 0
        mov.salto = {
          impulso: v,
          aceleracao,
          vx: (p.x - user.x) / duracao - aceleracao * duracao * 0.5,
          vz: (p.z - user.z) / duracao,
          tempo: 0,
        }
        mov.tapJump = true
        mov.goal = null
      },
    })
    visibilidade.montar()
    input()
    loadProfile()
    resize()
    painel = inspecao({
      scene,
      world,
      renderer,
      container,
      signal,
      controller,
      body,
      sim,
      faixa,
      carga: { ...carga, montagem: performance.now() - montagem },
    })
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
  let ajustar = controleResolucao()
  let lastShadow = 0,
    lastPaint = 0,
    snapshot = null
  // O desenho pode dormir. O avanço da atividade e o consumo de comandos
  // ocorrem antes de decidir se há uma imagem nova a apresentar.
  function passoDaAventura(dt) {
    entradas.consumir()
    time += dt
    if (!perfil.somenteLeitura) atualizarCuidados(dt)
    if (ride?.atracao) ride.fracao = proximaFracao(ride, dt)
    if (ride?.type === 'sail')
      canoa.simular({
        u: user,
        ride,
        t: time,
        dt,
        reduzir: opts.reduce,
        io,
        joy: [joy[0] + controle.x, joy[1] + controle.z],
        aviso: toast,
      })
    if (podeAndar(uso, editing, mission, ride, projetos)) integrar(dt)
  }
  function tick(t) {
    frame = requestAnimationFrame(tick)
    if (perdido || painel?.parado) return
    if (perfil.pausa()) {
      if (dlg.open) dlg.close()
      entradas.limpar()
      mov.goal = null
      joy = [0, 0]
      mov.tapJump = false
      sincronizar()
      return
    }
    if (dlg.open || document.hidden) {
      entradas.limpar()
      mov.tapJump = false
      joy = [0, 0]
      sincronizar()
      return
    }
    const intervalo = sim.quadro(t),
      dt = painel ? painel.tempo(intervalo) : intervalo
    painel?.iniciar(sim.intervalo)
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
    if (controle.pulo && !naTorre && !mov.salto && !mov.molhado && !ride) mov.tapJump = true
    if (controle.x || controle.z) mov.goal = null
    const moving =
      controle.x ||
      controle.z ||
      controle.giro ||
      mov.goal ||
      mov.salto ||
      entradas.pendente ||
      Object.keys(io).length ||
      mov.tapJump ||
      time - mov.trocaAgua < 0.6 ||
      (!mov.onGround && !mov.nadando) ||
      hypot(mov.velocity.x, mov.velocity.z) > 0.005 ||
      joy[0] ||
      joy[1]
    const redraw =
      painel?.redesenhar() ||
      camDirty ||
      uso ||
      moving ||
      running ||
      ride ||
      (projetos?.animar && !opts.reduce) ||
      projetos?.transicao ||
      (g.phase === 5 && time - started < 9) ||
      snapshot

    const inicial = sim.tick
    alpha = sim.avancar(dt, passoDaAventura)
    const decorrido = (sim.tick - inicial) * passo
    const podeMover = podeAndar(uso, editing, mission, ride, projetos)
    if (!podeMover) {
      pose.reset()
      apoio.reset()
    }
    const animar =
      !opts.reduce &&
      !editing &&
      (mov.molhado ||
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
    ) {
      painel?.repouso()
      return
    }
    if (moving && !editing && !snapshot && dt) {
      const escala = ajustar(dt, renderer.getPixelRatio(), limite())
      if (escala !== renderer.getPixelRatio()) {
        renderer.setPixelRatio(escala)
        resize()
      }
    }
    lastPaint = t
    if (podeMover) {
      if (!visitandoObra && !projetos?.ocupado) proximity()
      if (time - updated > 1) {
        if (time - ultimaPosicao > 6) {
          remember()
          ultimaPosicao = time
        }
        updated = time
      }
    }
    projetos.proximidade(
      user,
      !uso && !ride && !mission && !editing && !visitandoObra && !mov.molhado && !challenge,
      atSite,
      localAtual,
      naTorre,
    )
    projetos.atualizar(user, decorrido, time, mov.onGround)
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
          heading = atan2(dx, -dz) + mov.yaw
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
    if (beacon) beacon.visible = !!mov.goal && !mission && !ride && !editing
    const dentroCastelo = !ride && u.x > 96 && u.x < 128 && u.z < -87 && u.z > -117
    parque.mostrar(
      projetos.visitanteCastelo ?? u,
      naTorre || ride?.type === 'escada',
      projetos.aerea,
    )
    enquadrar({
      dentroCastelo,
      naTorre,
      inHome,
      zoom,
      cam,
      pitch,
      nadando: mov.nadando,
      localAtual,
      u,
      yaw: mov.yaw,
      land,
      ride,
      mission,
      editing,
      terrain,
      mix,
      molhado: mov.molhado,
      aguas,
      localSinal,
      offset,
      smooth,
      projetos,
      uso,
      braco,
      dt,
      lotX,
      lotZ,
      i,
      buildings,
      time,
    })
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
    shadow.visible = !editing && !ride && !naTorre && !mov.molhado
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
      if (ride.tipoParque && quadroLocal()) return
      if (ride?.type === 'sail')
        canoa.apresentar({ u, hero, cam, ride, t: time, reduzir: opts.reduce })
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
      molhado: mov.molhado,
      barco: ride?.type === 'sail',
      velocidade: ride?.vel ?? hypot(mov.velocity.x, mov.velocity.z),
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
      visibilidade.distancia(user) > 1.6 ||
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
    visibilidade.atualizar(visibleCam, {
      user,
      yaw: mov.yaw,
      editing,
      editI,
      mission,
      projetos,
      qualidade,
      camDirty,
    })
    camDirty = false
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
              : mov.nadando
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
  const [lumi, , carga] = await Promise.all([
    carregarLumis(signal),
    rapier,
    carregarAcervo(files, signal, island(g.pos?.[1]), url(pacote)),
  ])
  if (!signal.aborted) init(carga)
}
