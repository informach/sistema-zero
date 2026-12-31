import type { Construcao } from './construcao/casa'
import type * as C from './contratos'
import type { Morador, Patamar } from './ilhas/montagem'
import type { PerfilAventura } from './sessao'

type UsoEmCurso = C.Uso & { acao?: string; texto?: string; molhados?: number[]; fim?: number }

import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import { perfilDoAparelho } from '../sistemas/qualidade'
import {
  centroDoRio,
  dentroDaBoia,
  LAGO,
  leito,
  MAR,
  margemDoLago,
  NIVEL_PARQUE,
  nivel,
  noLaguinho,
  nomes,
  passeio,
  praia,
  rio,
  sobrePassarela,
  trecho,
} from './aguas'
import { efeitosLocais } from './apresentacao/audio'
import { enquadrar } from './apresentacao/camera'
import { atoresDaMissao } from './apresentacao/capi'
import { instancias, lotesDeInstancias } from './apresentacao/instancias'
import { marcadores } from './apresentacao/marcadores'
import { poseDoAvatar } from './apresentacao/pose'
import { criarRenderizador, observarContexto } from './apresentacao/renderizador'
import { controleVisual, perfisGraficos as perfis } from './apresentacao/resolucao'
import { vestirAvatar, vestirReserva } from './avatar'
import { construirParque } from './brinquedos'
import { invadeLote } from './cameraDoLote'
import { criarCanoa } from './canoa'
import celebrando from './celebrating.webp'
import { montarSinais } from './cenariosSinais'
import { consolidate, montarCasa } from './construcao/casa'
import { criarEditor } from './construcao/editor'
import { casaInicial } from './construcao/inicial'
import { validacaoDoLote } from './construcao/validar'
import { acessoMovel, apoioMovel, bracoCamera, camada, grupo as grupos } from './contato'
import { cuidar, folego, lanche, motivos, moveis } from './cuidados'
import { inspecaoSolicitada } from './diagnostico/ativacao'
import css from './estilos.css' with { type: 'text' }
import { distribuir } from './estufaCasa'
import { avaliarRota, propostas } from './faixas'
import { teclado } from './fisica/comandos'
import { criarMovimento, locomover } from './fisica/locomocao'
import { MundoDasIlhas } from './fisica/mundo'
import { navegacao } from './fisica/navegacao'
import feliz from './happy.webp'
import { historia } from './historia'
import glyphs from './icones.json'
import { destino, gems, sites } from './ilhas/geografia'
import { montarIlha } from './ilhas/montagem'
import { sorteio } from './ilhas/sementes'
import { modoAventura, modos } from './interacoes'
import { acaoLocal, encaminhar } from './interface/acoes'
import { atualizarTrecho } from './interface/conteudo'
import {
  continuar,
  criarDespacho,
  fecharDialogo,
  focoDeTeclado,
  restaurarFoco,
} from './interface/despacho'
import { mostrarDialogo } from './interface/dialogos'
import { acionarBotao, interpretar, receptorDeEntrada } from './interface/entrada'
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
import { apresentarPasseio } from './parque/apresentar'
import { embarqueProximo, noParque } from './parque/exploracao'
import { salas } from './parque/paineis'
import { abrirVisita } from './parque/visita'
import { atracoes, pontoDeVisita } from './passeios'
import { montarRecantos } from './recantos'
import { carregarAcervo } from './recursos/acervo'
import { pincel2D } from './recursos/canvas'
import { liberarCena } from './recursosDaCena'
import { atravessar, avancarPasseio, faseCapi } from './regras/atividades'
import { abrirSegundoMapa } from './segundoMapa'
import { controleAnalogico, poseVisual, relogio } from './simulacao'
import { abrirSinais, lugares } from './sinais'
import { montarAgua } from './superficie'
import tela from './tela.html' with { type: 'text' }

const url = (path: string) => new URL(path, import.meta.url).href
const raw = { happy: url(feliz), celebrating: url(celebrando) }
let rapier: Promise<void> | undefined

export async function montarIlhas(el: HTMLElement, perfil: PerfilAventura) {
  const origemCarga = performance.now()
  const { signal, faixa } = perfil
  const proposta = propostas[faixa],
    band = proposta.tamanho
  const raiz = el.shadowRoot ?? el.attachShadow({ mode: 'open' })
  const estilo = document.createElement('style')
  estilo.textContent = css
  const template = document.createElement('template')
  template.innerHTML = tela
  raiz.append(estilo, template.content)
  const elemento = raiz.querySelector('.mundo')
  if (!(elemento instanceof HTMLElement)) throw Error('Faltou o contêiner das ilhas')
  const container = elemento
  function ouvir<K extends keyof (WindowEventMap & DocumentEventMap)>(
    alvo: EventTarget,
    nome: K,
    acao: (evento: (WindowEventMap & DocumentEventMap)[K]) => void,
  ) {
    alvo.addEventListener(nome, acao as EventListener, { signal })
  }
  function $(s: '#view'): HTMLCanvasElement
  function $(s: 'dialog'): HTMLDialogElement
  function $(s: '#zappy'): HTMLImageElement
  function $(s: string): HTMLElement
  function $(s: string) {
    const no = raiz.querySelector(s)
    if (!(no instanceof HTMLElement)) throw Error('Elemento ausente na Aventura ' + s)
    return no
  }
  const V = T.Vector3,
    { sin, cos, PI, hypot, max, min, abs, atan2 } = Math,
    TAU = PI * 2,
    clamp = (v: number, l: number, h: number) => max(l, min(h, v)),
    mix = (a: number, b: number, t: number) => a + (b - a) * t,
    smooth = (t: number) => {
      const n = clamp(t, 0, 1)
      return n * n * (3 - 2 * n)
    }
  const flats: Patamar[] = []
  const { between: brilho } = sorteio('luzes')

  const files: Record<string, ReturnType<typeof import('./recursos/acervo').montarGeometrias>> = {},
    mapImages: HTMLCanvasElement[] = [],
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(47, 1, 0.09, 480),
    caster = new T.Raycaster()
  const fundoDaCena = new T.Color(0x91deff),
    nevoa = new T.FogExp2(0xbeeafa, 0.0103)
  let questCam = new T.OrthographicCamera(-30, 30, 30, -30, 0.1, 160),
    renderer: T.WebGLRenderer,
    world: MundoDasIlhas,
    body: R.Collider,
    controller: R.KinematicCharacterController,
    sun: T.DirectionalLight,
    aguas: ReturnType<typeof montarAgua>,
    sky: T.Mesh<T.BufferGeometry, T.ShaderMaterial>,
    hero: T.Group,
    capi: T.Mesh,
    pup: T.Mesh,
    shadow: T.Mesh,
    ground: T.Mesh[] = [],
    solids: C.Volume[] = [],
    homeSolids: C.Volume[] = [],
    pals: Morador[] = [],
    batch = lotesDeInstancias(),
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
  let braco: ReturnType<typeof bracoCamera>,
    deslocando = false
  function sincronizar() {
    sim.pausar()
    pose.reset()
    braco?.reset()
    apoio.reset()
    deslocando = false
  }
  function integrar(dt: number) {
    pose.antes(user)
    const x = user.x,
      z = user.z
    const inicio = painel ? performance.now() : 0,
      pulo = mov.tapJump
    const antes = mov.molhado
    physics(dt)
    painel?.medirFisica(inicio)
    efeitos.tocar(hypot(user.x - x, user.z - z), mov.onGround, mov.molhado, antes !== mov.molhado)
    painel?.passo(
      user,
      mov.velocity,
      io,
      [joy[0] + controle.x, joy[1] + controle.z],
      pulo,
      mov.yaw,
      mov.onGround,
      modoAtual(),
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
    offset = (i: number) => (i ? -700 : 0),
    lotX = -11,
    lotZ = (i: number) => (i ? -650 : 40)
  function terrain(x: number, z: number) {
    if (z < bz && z > ez && abs(x) < 2.61 && ponteAberta(g))
      return mix(bridge.origem.y, bridge.destino.y, (bz - z) / bridge.comprimento) + 0.09
    return land(x, z)
  }
  function land(x: number, z: number) {
    let i = island(z),
      v = z - offset(i),
      h = A.alturaDoTerritorio(geo[i]!, x, v)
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
    paints: Record<string, T.MeshLambertMaterial> = {}
  function paint(c: number | string) {
    paints[c] ??= new T.MeshLambertMaterial({ color: c })
    return paints[c]
  }

  function mesh<M extends T.Material>(
    geo: T.BufferGeometry,
    mat: M,
    x: number,
    y: number,
    z: number,
    parent: T.Object3D = scene,
  ) {
    const o = new T.Mesh(geo, mat)
    o.position.set(x, y, z)
    o.castShadow = o.receiveShadow = true
    parent.add(o)
    return o
  }
  function cube(
    parent: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: number | string,
    angle = 0,
  ) {
    const o = mesh(boxGeo, paint(col), x, y, z, parent)
    o.scale.set(w, h, d)
    o.rotation.y = angle
    return o
  }

  function shape(
    id: string,
    x: number,
    y: number,
    z: number,
    h: number,
    dir = 0,
    parent: T.Object3D = scene,
  ) {
    const f = files[id]!,
      o = mesh(f.frames[0]!, common, x, y, z, parent)
    o.scale.setScalar(h / f.d[1]!)
    o.rotation.y = dir
    o.name = id
    return o
  }
  function actor(id: string, h: number) {
    const o = shape(id, 0, 0, 0, h)
    o.frustumCulled = false
    return o
  }
  let personalizado: C.Avatar | Awaited<ReturnType<typeof vestirReserva>> | null = null,
    ultimoQuadro = 0
  function stepAnim(o: T.Object3D, moving: boolean) {
    if (o === hero) {
      personalizado?.animar(
        moving,
        correr(),
        !mov.onGround && !ride,
        min(0.1, time - ultimoQuadro),
        poseDoPasseio(),
      )
      ultimoQuadro = time
      return
    }
    if (o instanceof T.Mesh)
      o.geometry = files[o.name]!.frames[moving ? (Math.floor(time * 11) % 8) + 1 : 0]!
  }
  function solid(
    x: number,
    z: number,
    w: number,
    d: number,
    ang = 0,
    home = false,
    base = land(x, z),
    height = 6,
    circular = false,
  ) {
    const hit: C.Colisor = world.criarObstaculo(x, z, w, d, ang, home, base, height, circular)
    const dados = { x, z, w, d, ang, c: cos(ang), s: sin(ang), hit, base, height, circular }
    hit.funcao = home ? 'morada' : 'sólido'
    hit.moverPara = (pos) => {
      navegante.mover(dados, pos.x, pos.z)
      dados.base = pos.y - height / 2 + A.RECUO_OBSTACULO
      hit.funcao = 'apoio'
      hit.setTranslation(pos)
      hit.setCollisionGroups(grupos(camada.apoio))
    }
    ;(home ? homeSolids : solids).push(dados)
    if (!home) navegante.inserir(dados)
    return hit
  }
  const mtx = new T.Object3D()
  function put(id: string, x: number, z: number, h: number, a = 0, block = 0, off = 0, idist = 0) {
    const f = files[id]!,
      k = h / f.d[1]!,
      y = land(x, z) + off,
      w = f.d[0]! * k,
      d = f.d[2]! * k
    mtx.position.set(x, y, z)
    mtx.scale.setScalar(k)
    mtx.rotation.set(0, a, 0)
    mtx.updateMatrix()
    const item: C.Instancia = {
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
  const shadows: [number, number, number][] = []

  let painel: ReturnType<typeof import('./inspecao').inspecao> | undefined,
    perdido = false,
    qualidade = 1
  const { meta } = perfilDoAparelho({
    toque: matchMedia('(pointer: coarse)').matches,
    userAgent: navigator.userAgent,
    nucleos: navigator.hardwareConcurrency,
  })
  const marcacao = marcadores($, land)
  const perfilGrafico = () => perfis[qualidade] ?? perfis[1]
  const limite = () =>
    min(
      matchMedia('(pointer: coarse)').matches ? perfilGrafico().movel : perfilGrafico().dpr,
      devicePixelRatio,
    )
  const ambiente = new T.HemisphereLight(0xfffbf9, 0xffe7de, 1.54)
  const visibilidade = instancias({ batch, files, common, scene, lotX, lotZ, island, mix, perfis })
  function setup() {
    renderer = criarRenderizador($('#view'), limite())
    scene.background = fundoDaCena
    scene.fog = nevoa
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
    const pen = pincel2D(texture),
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
    if (!personalizado) throw Error('Avatar indisponível')
    hero = personalizado.grupo
    scene.add(hero)
    capi = actor('capi', 1.67)
    pup = actor('dog', 0.8)
    apresentarMissao = atoresDaMissao(
      capi,
      pup,
      files.capi!.d[1]!,
      files.dog!.d[1]!,
      land,
      stepAnim,
    )
  }

  function onDeck(x: number, z: number) {
    return ponteAberta(g) && z < bz && z > ez && abs(x) <= 2.17
  }
  function dry(x: number, z: number) {
    if (z < bz && z > ez && abs(x) < 2.61 && ponteAberta(g)) return onDeck(x, z)
    return land(x, z) > nivel(x, z) + 0.16
  }
  function permitido(x: number, z: number) {
    if (z < bz && z > ez && abs(x) < 2.61) return onDeck(x, z) && user.y > 1
    return dentroDaBoia(x, z, island()) || onDeck(x, z)
  }
  function irDireto(x: number, z: number) {
    mov.goal = { path: [{ x, z }], best: Infinity, stall: 0 }
    marcarDestino(x, z)
    camDirty = true
  }

  function safeLanding() {
    const remota = !ponteAberta(g) && island()
    const p = navegante.chegada(
      remota ? 11 : user.x,
      remota ? 30 : user.z,
      (z) => ponteAberta(g) || !island(z),
    )
    if (!p) {
      toast('Procure um ponto livre no mapa.')
      return
    }
    if (p.x !== user.x || p.z !== user.z) place(p.x, p.z, remota ? 0.18 : mov.yaw)
  }
  let beacon: T.Mesh | undefined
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
    if (noParque(user.x, user.z)) {
      const p = parque.apontar(caster)
      if (
        p &&
        noParque(p.x, p.z) &&
        hypot(p.x - user.x, p.z - user.z) < 14 &&
        (!a || p.distanceTo(cam.position) < a.distanceTo(cam.position))
      )
        return irDireto(p.x, p.z)
      if (a && noParque(a.x, a.z) && hypot(a.x - user.x, a.z - user.z) < 10 && dry(a.x, a.z))
        return irDireto(a.x, a.z)
    }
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
    for (const altura of [NIVEL_PARQUE, LAGO, MAR]) {
      const p = caster.ray.intersectPlane(new T.Plane(new V(0, 1, 0), -altura), new V())
      if (
        p &&
        nivel(p.x, p.z) === altura &&
        land(p.x, p.z) < altura &&
        permitido(p.x, p.z) &&
        (!a || p.distanceTo(cam.position) < a.distanceTo(cam.position)) &&
        hypot(p.x - user.x, p.z - user.z) < 65
      )
        return irDireto(p.x, p.z)
    }
    if (mov.molhado && a && permitido(a.x, a.z) && hypot(a.x - user.x, a.z - user.z) < 65)
      return irDireto(a.x, a.z)
    if (!a || !dry(a.x, a.z)) {
      mov.goal = null
      camDirty = true
      return toast('Toque perto de você para andar ou nadar.')
    }
    routeTo(a.x, a.z)
  }
  function routeTo(x: number, z: number) {
    mov.goal = null
    camDirty = true
    mov.goal = navegante.rota(user, x, z, toast) ?? null
    if (mov.goal?.x !== undefined && mov.goal.z !== undefined) marcarDestino(mov.goal.x, mov.goal.z)
  }
  function marcarDestino(x: number, z: number) {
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

  const buildings: Construcao[] = []
  const inside = false
  const navegante = navegacao({
    agua: () => aguas,
    land,
    dry,
    mix,
  })
  function buildHouse(i: number, design = g.houses[i]!) {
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
      editing: editor.editing,
      solid,
      cube,
      shape,
      files,
      ordenarCulturas: editor.ordenarCulturas,
      homeSolids,
    })
    navegante.atualizarLote(i, homeSolids)
    camDirty = true
  }
  const { boxOf, overlapBox, conflict, accessible } = validacaoDoLote(files)

  function fresh(): C.Estado {
    return {
      phase: 0,
      houses: [casaInicial(baseLot, 0), casaInicial(baseLot, 1)],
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
    uso: UsoEmCurso | null = null,
    ritmo = { esforco: 0, pausa: 0 },
    tempoCuidado = 0,
    ultimaAcao = 0
  const anotarAcao = () => {
    ultimaAcao = time
  }
  for (const evento of ['pointerdown', 'wheel'] as const) ouvir(container, evento, anotarAcao)
  ouvir(window, 'keydown', anotarAcao)
  let frutaNaMesa: T.Mesh | undefined
  const pertoDaCasa = () => Math.abs(user.x - lotX) < 23 && Math.abs(user.z - lotZ(island())) < 23
  const livre = () =>
    !mission &&
    !ride &&
    !editor.editing &&
    !editor.visitandoObra &&
    !projetos?.ocupado &&
    !mov.molhado &&
    !naTorre &&
    !mov.salto &&
    emPista < 0
  const correr = () =>
    opts.fast && (!livre() || !mov.onGround || (cuidados.fome > 20 && !ritmo.pausa))
  function cultivarEmCasa(id: string, v = '') {
    if (uso?.vaso === undefined) return
    const i = island(),
      casa = buildings[i]!.vasos,
      n = casa.locais.length
    if (id === 'vaso-sair') return click('levantar')
    const sel = id === 'vaso-anterior' ? -1 : id === 'vaso-proximo' ? 1 : 0
    if (sel) {
      casa.animar(time, null, true)
      usarMovel(casa.locais[(uso.vaso + n + sel) % n]!.idx)
    } else {
      const antes = g.mapa,
        antiga = livro.colheitas,
        lotes: [number[], number[]] = structuredClone(antes?.vasos ?? [[], []])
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
      painel.querySelector<HTMLElement>('[data-id="' + id + '"]') ??
      painel.querySelector<HTMLElement>(
        '[data-id="vaso-regar"],[data-id="vaso-colher"],[data-id^="vaso-semear"]',
      )
    )?.focus({ preventScroll: true })
  }
  function usarMovel(indice: number) {
    const i = island(),
      decor = g.houses[i].decor[indice]
    if (!livre() || !pertoDaCasa() || !decor) return
    const interacao = moveis[decor[0]]
    if (!interacao) return
    const [id, x, z, dir] = decor,
      [acao, jeito, h, frente] = interacao,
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
      y: buildings[i]!.group.position.y + 0.08 + h,
      z: lotZ(i) + z + cos(a) * frente,
    }
    if (id === 'pot')
      Object.assign(uso, { vaso: buildings[i]!.vasos.locais.findIndex((o) => o.idx === indice) })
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
  function atualizarCuidados(dt: number) {
    if (
      !uso &&
      !ride &&
      !mov.salto &&
      !mov.goal &&
      !joy[0] &&
      !joy[1] &&
      !entradas.mantida &&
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
      !!(ride?.atracao || mov.salto || editor.editing || projetos?.ocupado || challenge),
    )
    tempoCuidado += dt
    if (tempoCuidado >= 25 && !editor.editing && !projetos?.ocupado && !mission && !ride) {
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
      const medidor = raiz.querySelector('#medidorUso'),
        texto = Math.round(cuidados[k]) + '%'
      if (medidor && medidor.textContent !== texto) medidor.textContent = texto
    }
  }
  const livro = abrirLivro(g)
  g.livro = livro
  const sinais = abrirSinais(livro)
  let cenario: ReturnType<typeof montarSinais>,
    localSinal = -1,
    lembrancaPerto = -1
  let projetos: ReturnType<typeof abrirSegundoMapa>
  let recantos: ReturnType<typeof montarRecantos>,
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
    ride: C.Viagem | null = null,
    running: C.Corrida | null = null,
    activeMap = 0,
    ultimo = ''
  const fotos: string[] = []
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
  function place(x: number, z: number, view = 0) {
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
  let trunk: C.Instancia | undefined,
    alternate: C.Instancia | undefined,
    parque: ReturnType<typeof construirParque>,
    canoa: ReturnType<typeof criarCanoa>,
    stars: T.Points

  // Primeira aventura e atividades livres
  let spans: T.Group[] = [],
    started = -50,
    bridgeSolids: R.Collider[] = [],
    beam: T.Mesh,
    trail = new T.Group(),
    feedback = '',
    tokens: (C.Ponto & { o: T.Mesh; j: T.Mesh })[] = [],
    atSite = '',
    challenge = 0,
    frutaPerto = false,
    quiet = false

  const macas: T.Mesh[] = []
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
    ] as const) {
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
  function chegar(x: number, z: number, alcance = 20) {
    const i = island(z)
    const p = navegante.destinoLivre(
      x,
      z,
      (b) => island(b) === i && (!i || ponteAberta(g)),
      alcance,
    )
    if (!p) toast('Procure um ponto livre no mapa.')
    return p
  }
  function visit(i: number, j: number) {
    if (i && !ponteAberta(g)) return toast('Ajude a Capi e acenda o Farol para abrir a ponte.')
    if (ride || running) return
    const vista = destino(i, j, offset(i), cam.aspect, !!sinais.bandeira)
    if (!vista) return
    const p = chegar(vista.x, vista.z)
    if (!p) return
    mission = false
    quiet = g.free = g.phase === 3
    feedback = ''
    place(p.x, p.z, vista.rumo)
    if (p.x === vista.x && p.z === vista.z) {
      zoom = vista.zoom
      pitch = vista.inclinacao
      user.angle = vista.olhar
    }
    if (i && g.phase === 5) g.phase = 6
    if (!challenge) atualizarPomar()
    proximity(true)
    g.pos = [user.x, user.z, mov.yaw]
    save()
    renderHUD()
    return true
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
      if (!o?.collider) throw Error('Faltou o colisor da trilha da Capi')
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
      if (!(o instanceof T.Sprite)) continue
      o.material.map?.dispose()
      o.material.dispose()
    }
    setRock()
    if (!mission && g.phase < 4 && !ponteAberta(g)) return
    const direcoes = !mission && livro.rotaFinal ? livro.rotaFinal : g.dirs
    const k = (!mission && livro.rotaFinal ? livro.rotaFinal[0] === 1 : g.weather) ? 1 : -1
    function label(x: number, z: number, text: string, color = '#fff5bf', symbol = '') {
      const c = document.createElement('canvas')
      c.width = 256
      c.height = 160
      const q = pincel2D(c)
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
  function missionAction(id: string, v = '') {
    if (running) return
    feedback = ''
    if (id === 'symbol') {
      g.mode = 'sign'
      g.mark = +v
    }
    if (id === 'mode' && (v === 'sign' || v === 'gray' || v === 'mute' || v === '')) g.mode = v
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
  let apresentarMissao: ReturnType<typeof atoresDaMissao>
  function simularMissao() {
    const a = running
    if (mission && a && faseCapi(a, time, opts.reduce) === 1) {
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
    acaoParque = '',
    visitaParque: ReturnType<typeof abrirVisita>
  function desembarcar() {
    visitaParque.desembarcar()
  }
  function levar(x: number, z: number) {
    const p = chegar(x, z)
    if (!p) return
    place(p.x, p.z)
    proximity(true)
    remember()
  }
  function poseDoPasseio() {
    return poseDoAvatar({
      uso,
      ride,
      mission,
      editing: editor.editing,
      time,
      trocaAgua: mov.trocaAgua,
      nadando: mov.nadando,
      molhado: mov.molhado,
      velocity: mov.velocity,
    })
  }
  function concluirTravessia() {
    ride = null
    if (visit(1, 6)) toast('O Bosque está aberto para explorar!')
    else {
      // Um destino obstruído não concede progresso nem deixa o avatar no vão.
      place(0, bz + 1)
      renderHUD()
    }
  }
  function chegarNaTorre() {
    ride = null
    place(122, -108, PI)
    naTorre = true
    user.y = parque.piso + 9.06
    pitch = 0.33
    proximity(true)
  }
  function quadroLocal() {
    if (!ride?.tipoParque || !personalizado) return
    return apresentarPasseio({
      ride,
      parque,
      hero,
      cam,
      opts,
      time,
      stepAnim,
      personalizado,
    })
  }
  function irAoMiranteAereo() {
    if (ride?.type !== 'voo') return
    const { x, z } = lugares[ride.parada]!
    place(x, z + offset(ride.parada >> 1))
    ride.t = time
    nearLabel = ride.parada < 2 ? 'Ilha Faísca' : 'Bosque dos Bichos'
    renderHUD()
  }
  const destinos = ['0:5', '1:2', '0:15']
  function embarcar(i: number) {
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
  const icones: Record<string, string> = glyphs
  const ico = (id: string) =>
    '<svg viewBox="0 0 24 24" aria-hidden="true">' + (icones[id] || glyphs.star) + '</svg>'
  const b = (id: string, t: string, ic = '', s = '', attr = '') =>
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
    go = (id: string, t: string, ic = 'arrow-right') => b(id, t + ico(ic), '', 'primary')
  const dlg = $('dialog')

  const editor = criarEditor({
    ilha: { island, user, bz, ez, place, lotX, lotZ, land, safeLanding, proximity, remember },
    obra: { lots, buildings, buildHouse, area, accessible, conflict, boxOf, overlapBox },
    cena: {
      scene,
      cube,
      ray,
      caster,
      visivel: (ativo) => {
        hero.visible = shadow.visible = ativo
      },
      invalidar: () => {
        camDirty = true
      },
      soltar: () => {
        pointer = null
      },
      tamanho: () => renderer.domElement,
    },
    tela: { $, container, b, go, modal, toast, dlg },
    perfil,
    g,
    save,
    podeAbrir: () =>
      !mission && !ride && !running && !uso && !projetos?.ocupado && !perfil.somenteLeitura,
  })
  let hunting = false,
    timer = 0,
    nearToken = -1,
    nearPet = -1,
    nearLabel = '',
    updated = 0,
    joy: [number, number] = [0, 0],
    pointer: { x: number; y: number; a: number; p: number; moved: boolean } | null = null
  function toast(t: string) {
    clearTimeout(timer)
    $('#note').hidden = false
    $('#note').textContent = t
    timer = window.setTimeout(() => ($('#note').hidden = true), 3200)
  }

  function ray(e: PointerEvent, c: T.Camera = cam) {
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
    sites[i]!.forEach(([name, x, z], j) => {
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
    if (mov.molhado) label = nomes[trecho(user.x, user.z)]!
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
    const embarque = embarqueProximo(user.x, user.z, user.y)
    const acao = embarque?.acao ?? ''
    const local = naTorre
      ? user.x < 104
        ? 'mirante'
        : 'passarela'
      : (embarque?.id ?? pontoDeVisita(user.x, user.z, !!g.castelo))
    if (local && !mov.molhado) {
      label = local === 'parque' || atracoes.some((a) => a.id === local) ? 'Parque' : 'Castelo'
    }
    if (local !== localAtual || acao !== acaoParque) {
      acaoParque = acao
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
  function pegarPagina(j: number) {
    pagina = j
    if (!livro.paginas.includes(j)) livro.paginas.push(j)
    paginaPerto = -1
    registrar()
    modal('pagina')
  }
  function detectarSalto(i: number) {
    const { p, plataformas } = recantos.pistas[i]!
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
    if (j === livro.saltos[i]! + 1) {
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
  function acaoDaJornada(id: string, v = '') {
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
    else if (id === 'irFoto') visit(1, locaisDosBichos[2]!)
    else if (id === 'irSaltos' && percursos[+v]) visit(+v, 12)
    else if (id === 'pistaPagina' && paginas[+v]) {
      const destinos: [number, number][] = [
        [0, 12],
        [0, 6],
        [0, 11],
        [1, 12],
        [1, 1],
        [1, 3],
      ]
      visit(...destinos[+v]!)
      if (+v < 3 || ponteAberta(g)) toast(paginas[+v]![1])
    } else if (id === 'ler' && livro.paginas.includes(+v)) {
      pagina = +v
      modal('pagina')
    } else if (id === 'achar' && paginaPerto >= 0) pegarPagina(paginaPerto)
    else if (
      (plantas.some((planta) => planta === id) || id === 'regar' || id === 'colher') &&
      atSite === '0:3'
    ) {
      const especie = livro.canteiros[+v]?.planta
      let resultado = cultivar(livro, +v, id)
      if (resultado && especie && id === 'colher' && cuidados.diversao > 20) {
        const indice = plantas.indexOf(especie)
        if (livro.colheitas[indice]! < 99) {
          livro.colheitas[indice]!++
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
      const alvo = macas[g.fruit]!.position
      routeTo(alvo.x, alvo.z)
    } else if (id === 'sairPista' && emPista >= 0) {
      visit(emPista, emPista ? 9 : 4)
    } else if ((id === 'retomarPista' || id === 'repetirPista') && emPista >= 0 && !mov.salto) {
      const i = emPista
      if (id === 'repetirPista') livro.saltos[i] = 0
      const t = recantos.pistas[i]!.plataformas[livro.saltos[i]!]
      if (!t) return true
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
      const destino = recantos.pistas[emPista]!.plataformas[plataforma + 1]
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
    if (editor.editing || editor.visitandoObra || projetos?.ocupado) return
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
      painelLocal: visitaParque.painelLocal,
      destinos,
      quiet,
      uso,
      buildings,
      raw,
    })
  }
  function modal(id: string, foco?: string | null, indice?: number) {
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
      menuLocal: visitaParque.menuLocal,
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
      temp: editor.temp,
      plantasGuardadas: editor.plantasGuardadas,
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
  function click(chave: string, valor?: string) {
    const acao = acaoLocal(chave, valor, {
      ilha: activeMap,
      distritos: sites,
      animais: animal.length,
      pistas: lugares.length,
    })
    if (acao) return encaminhar(acao, executarAcao)
  }
  const executarAcao = criarDespacho({
    edicao(id, v) {
      if (editor.visitandoObra) {
        if (id === 'voltarObra' || id === 'pause') editor.visitarObra(false)
        if (id === 'jump') mov.tapJump = true
        return
      }
      if (dlg.open && fecharDialogo(id)) dlg.close()
      camDirty = true
      if (editor.previaPlantas && id === 'incluirPlanta') {
        if (editor.plantasGuardadas.has(Number(v))) editor.plantasGuardadas.delete(Number(v))
        else editor.plantasGuardadas.add(Number(v))
        editor.previewJardim()
        return
      }
      if (editor.previaPlantas && id !== 'guardarPlantas') editor.cancelarPrevia()
      if (id === 'close') return
      if (id === 'full') {
        if (document.fullscreenElement) document.exitFullscreen()
        else el.requestFullscreen()?.catch(() => toast('Use o modo de tela cheia do navegador.'))
        return
      }
      if (editor.editing) {
        if (id === 'pause' || id === 'band' || id === 'help') return
        editor.editorAction(id, v)
        return
      }
      return continuar
    },
    cuidados(id, v) {
      if (uso) {
        if (uso.id === 'pot' && id.startsWith('vaso-')) return cultivarEmCasa(id, v)
        if (['levantar', 'pause', 'help'].includes(id)) {
          if (uso.id === 'pot') buildings[island()]!.vasos.animar(time, null, true)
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
        if (id === 'usarMovel') return usarMovel(Number(v))
        if (id === 'lanche') {
          cuidados = lanche(cuidados)
          save()
          renderHUD()
          return toast('Fruta da mochila · alimentação ' + Math.round(cuidados.fome) + '%')
        }
        if (id === 'speed' && ritmo.pausa)
          return toast('Respire um pouco. A corrida já vai voltar.')
      }
      return continuar
    },
    projetos(id, v) {
      if (!ride && !mission && projetos?.acao(id, v)) return
      if (
        ride?.tipoParque &&
        ((id === 'place' && (!activeMap || ponteAberta(g))) ||
          (id === 'animal' && ponteAberta(g) && !fotos[Number(v)]) ||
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
      if (
        id === 'seguirBicho' &&
        !ride &&
        !mission &&
        lugares[Number(v)] &&
        sinais.acesos.includes(Number(v))
      ) {
        const [x, z] = lugares[Number(v)]!.segredo
        routeTo(x, z + offset(Number(v) >> 1))
        return
      }
      return continuar
    },
    jornada(id, v) {
      const localDoTeclado = focoDeTeclado(raiz)
      if (
        !mission &&
        !ride &&
        !running &&
        roteiro.acao(id, v, localSinal, lembrancaPerto, atSite)
      ) {
        if (!dlg.open && localDoTeclado && ['rodar', 'dicaSinal'].includes(id)) {
          restaurarFoco($('#dial'), localDoTeclado)
        }
        return
      }
      if (acaoDaJornada(id, v)) return
      if (visitaParque.acaoLocal(id, v ?? '')) return
      return continuar
    },
    apoios(id, v) {
      if (id === 'mapTab') {
        activeMap = Number(v)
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
        ajustar = controleVisual(qualidade, meta)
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
      return continuar
    },
    exploracao(id, v) {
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
      if (id === 'animal' && fotos[Number(v)]) {
        dlg.className = ''
        dlg.setAttribute('aria-label', animal[Number(v)]!)
        atualizarTrecho(
          dlg,
          '<div class="row"><h2>' +
            animal[Number(v)] +
            '</h2>' +
            b('close', '', 'x', 'square', 'aria-label="Fechar"') +
            '</div><img style="width:100%;border-radius:14px" src="' +
            fotos[Number(v)] +
            '">' +
            go('book', 'Meu diário', 'book-open'),
        )
        dlg.showModal()
        return
      }
      if (id === 'animal') {
        if (!ponteAberta(g)) {
          toast('Acenda o Farol para visitar o Bosque.')
          return
        }
        visit(1, locaisDosBichos[Number(v)]!)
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
        const anterior = challenge
        const emMissao = mission
        challenge = 0
        if (!visit(activeMap, Number(v))) {
          challenge = anterior
          return
        }
        if (emMissao) $('#view').classList.remove('grayscale')
        puzzleSigns()
        return
      }
      if (id === 'build') {
        if (perfil.somenteLeitura) return toast('Construção indisponível em modo de leitura.')
        if (mission || ride) return toast('Termine o passeio ou volte à sua ilha pelo mapa.')
        challenge = 0
        editor.startBuild()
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
      return continuar
    },
    agua(id, v) {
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
        const origem = [praia, margemDoLago, { x: -34, z: 149 }][tipo]!
        place(origem.x, origem.z, [PI, 0, PI / 2][tipo])
        mov.entradaGuiada = tipo
        user.angle = mov.yaw + PI
        if (tipo === 1) irDireto(-89, -750)
        else if (tipo === 2) irDireto(centroDoRio(149), 149)
        else irDireto(23, 234)
        proximity(true)
        return
      }
      if (id === 'margem' && mov.molhado) {
        if (noLaguinho(user.x, user.z)) {
          const cais = atracoes.find((a) => a.id === 'barco')
          if (cais) levar(cais.x, cais.z)
          return
        }
        if (mov.margemSegura && island(mov.margemSegura.z) === island()) {
          place(mov.margemSegura.x, mov.margemSegura.z, mov.margemSegura.yaw)
          proximity(true)
          remember()
          return
        }
        const tipo = mov.entradaGuiada ?? trecho(user.x, user.z)
        return visit(island(), tipo === 1 ? 2 : tipo === 2 ? 15 : island() ? 6 : 5)
      }
      return continuar
    },
    desembarque(id, v) {
      if (id === 'exitride' && ride?.tipoParque) return desembarcar()
      if (id === 'exitride' && ride) {
        const anterior = ride,
          { type } = anterior
        ride = null
        if (type === 'voo') {
          visit(anterior.parada >> 1, 13 + (anterior.parada % 2))
          return
        }
        if (type === 'bridge') {
          started = -50
          for (const o of spans) o.visible = true
          goQuest()
          return
        }
        if (type === 'cross') return concluirTravessia()
        if (type === 'sail') visit(anterior.i === 1 ? 1 : 0, [5, 2, 15][anterior.i]!)
        else if (type === 'night') visit(1, 1)
        else if (type === 'look') visit(1, 5)
        proximity(true)
        return
      }
      return continuar
    },
    descobertas(id, v) {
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
          pet = pals[n]!,
          owner = g
        const foto = chegar(pet.x + 0.55, pet.z + 4, 4)
        if (!foto) return
        place(foto.x, foto.z, 0)
        pitch = 0.14
        zoom = 5.5
        snapshot = () => {
          if (g !== owner || editor.editing || mission || ride) return
          const c = document.createElement('canvas')
          c.width = 440
          c.height = 248
          const ctx = pincel2D(c),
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
      return continuar
    },
    missao(id, v) {
      if (id === 'jump') executarEntrada({ tipo: 'pular' })
      if (id === 'speed') {
        opts.fast = !opts.fast
        save()
        renderHUD()
      }
      if (mission) missionAction(id, v)
    },
  })
  ouvir(raiz, 'click', (e) => {
    if (perfil.pausa()) return
    acionarBotao(e.target, click)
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

  const executarEntrada = receptorDeEntrada({
    botao: click,
    interagir: () => raiz.querySelector<HTMLElement>('#dial button:not(:disabled)')?.click(),
    camera(tecla) {
      if (!editor.vista.acao(tecla)) return false
      camDirty = true
      editor.ghost.visible = false
      return true
    },
    andar(tecla) {
      mov.goal = null
      entradas.receber(tecla, true)
    },
    pular() {
      if (naTorre || mov.salto || mov.molhado || ride || !modos[modoAtual()].andar) return false
      mov.tapJump = true
      return true
    },
  })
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
    function stick(e: PointerEvent) {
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
    const soltarJoystick = () => {
      joy = [0, 0]
      $('#knob').style.transform = ''
    }
    joypad.onlostpointercapture = soltarJoystick
    view.onpointerdown = (e) => {
      if (projetos?.ocupado && !projetos.correndo) {
        projetos.tocar(e, view)
        camDirty = true
        return
      }
      if (editor.editing) {
        editor.ghost.visible = false
        editor.vista.iniciar(e.pointerId, e.clientX, e.clientY)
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
      if (editor.editing) {
        if (editor.vista.tocando) {
          editor.vista.arrastar(e.pointerId, e.clientX, e.clientY, e.shiftKey)
          camDirty = true
        } else if (!editor.showRoof && !editor.cameraAberta) editor.preview(e)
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
      editor.vista.cancelar()
    }
    view.onlostpointercapture = (e) => {
      if (editor.editing) editor.vista.soltar(e.pointerId)
    }
    view.onpointerup = (e) => {
      if (editor.editing) {
        if (editor.vista.soltar(e.pointerId) && !editor.cameraAberta && !perfil.pausa())
          editor.editClick(e)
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
        const casa = buildings[island()]!
        casa.group.updateMatrixWorld(true)
        const toque = caster
          .intersectObject(casa.group, true)
          .find((h) => h.object.visible && (casa.upper.visible || h.object.parent !== casa.upper))
        const j: unknown = toque?.object.userData.decorIndex
        const movel = typeof j === 'number' ? g.houses[island()].decor[j] : undefined
        if (toque && typeof j === 'number' && movel && moveis[movel[0]]) {
          if (!acessoMovel(R, world, body, user, toque.point))
            return toast('Chegue mais perto do móvel pelo lado livre.')
          return usarMovel(j)
        }
      }
      pointWalk()
    }
    view.onwheel = (e) => {
      if (editor.editing) {
        e.preventDefault()
        editor.vista.aproximar(Math.exp(-e.deltaY * 0.0016))
        editor.ghost.visible = false
      } else zoom = clamp(zoom + e.deltaY * 0.013, 4.7, 30)
      camDirty = true
    }
    ouvir(window, 'keydown', (e) => {
      if (perfil.pausa()) return
      if (dlg.open || !loaded || e.ctrlKey || e.metaKey || e.altKey) return
      const evento = interpretar(e.key.toLowerCase(), e.repeat, {
        modo: modoAtual(),
        passeio: ride,
        sinal: $('#dial').classList.contains('sinal'),
        foco: !!raiz.activeElement?.matches('button'),
        torre: naTorre,
        saltando: !!mov.salto,
        molhado: mov.molhado,
      })
      if (evento && executarEntrada(evento)) e.preventDefault()
    })
    ouvir(window, 'keyup', (e) => {
      entradas.receber(e.key.toLowerCase(), false)
    })
    function soltar() {
      editor.vista.cancelar()
      entradas.limpar()
      pointer = null
      mov.goal = null
      mov.tapJump = false
      soltarJoystick()
      camDirty = true
    }
    observarContexto(renderer.domElement, signal, {
      perder() {
        perdido = true
        // Retire os vínculos da geração anterior enquanto o contexto ainda
        // está perdido. Geometrias e imagens na CPU permanecem para reenvio.
        liberarCena(scene, files, 'contexto-perdido')
        // Os mapas da água são uniforms de shader, fora dos materiais padrão.
        aguas?.soltar()
        sun.shadow.dispose()
        sun.shadow.map = null
        // A tabela de iluminação do Three pertence ao renderizador. Liberar
        // também essa geração antes de o navegador restaurar o mesmo canvas.
        renderer.dispose()
        soltar()
        sincronizar()
        toast('A imagem foi pausada. Recuperando a cena…')
      },
      restaurar() {
        renderer = criarRenderizador($('#view'), limite())
        perdido = false
        painel?.restaurar(renderer)
        sincronizar()
        renderer.shadowMap.needsUpdate = true
        resize()
        toast('Cena recuperada.')
      },
      falhar: perfil.falhar,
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
    if (editor.visitandoObra || projetos?.ocupado) return
    if (
      loaded &&
      !editor.editing &&
      !mission &&
      !ride &&
      !naTorre &&
      !mov.molhado &&
      dry(user.x, user.z) &&
      (!noParque(user.x, user.z) || Math.abs(user.y - land(user.x, user.z)) < 0.18) &&
      !sobrePassarela(user.x, user.z)
    ) {
      const arredondar = (n: number) => Math.round(n * 100) / 100
      const p: [number, number, number] = [
        arredondar(user.x),
        arredondar(user.z),
        arredondar(mov.yaw),
      ]
      if (g.pos?.every((n, j) => n === p[j])) return
      g.pos = p
      save()
    }
  }

  // Simulação em passos fixos e desenho
  function sidePuzzle() {
    return innerHeight <= 520 && innerWidth >= 560
  }
  function physics(dt: number) {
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
      visitandoObra: editor.visitandoObra,
      lotX,
      lotZ,
      editI: editor.editI,
      terrain,
      opts,
      onDeck,
      aberta: ponteAberta(g),
    })
  }
  function init(carga: Awaited<ReturnType<typeof carregarAcervo>>) {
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
    parque = construirParque({ scene, land, solid, baloes: files.baloes!.frames[0]! })
    parque.abrir(!!g.castelo, g.castelo === 2)
    visitaParque = abrirVisita({
      mundo: { user, mov, entradas, parque, world, levar, proximity, visit, remember },
      tela: {
        renderHUD,
        modal,
        dlg,
        toast,
        b,
        band,
        go,
        ico,
        enquadrar: (z, p) => {
          zoom = z
          pitch = p
        },
      },
      perfil,
      g,
      faixa,
      opts,
      ler: () => ({ cuidados, time, ride, mission, running, localAtual, naTorre, acaoParque }),
      trocarPasseio: (r) => {
        ride = r
        joy = [0, 0]
        sincronizar()
      },
      encerrarDesafio: () => {
        challenge = 0
      },
      save,
    })
    initExtra()
    projetos = abrirSegundoMapa({
      navegante,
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
        const sala = salas[qual]
        if (!sala) return
        const [, x, z] = sala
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
          pincel2D(c).drawImage(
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
    painel = diagnostico?.inspecao({
      meta,
      origemCarga,
      batch,
      solids,
      visibilidade,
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
  let ajustar = controleVisual(qualidade, meta)
  let lastShadow = 0,
    lastPaint = 0,
    snapshot: (() => void) | null = null
  // O desenho pode dormir. O avanço da atividade e o consumo de comandos
  // ocorrem antes de decidir se há uma imagem nova a apresentar.
  function modoAtual() {
    return modoAventura(uso, editor.editing, mission, ride, projetos, mov.nadando)
  }
  function passoDaAventura(dt: number) {
    entradas.consumir()
    time += dt
    if (!perfil.somenteLeitura) atualizarCuidados(dt)

    if (ride?.type === 'sail') {
      const inicio = painel ? performance.now() : 0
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
      painel?.medirFisica(inicio)
    }
    projetos.prepararPisos()
    if (modos[modoAtual()].andar) integrar(dt)
    projetos.simular(user, dt, mov.onGround)
    simularMissao()
    if (ride?.type === 'cross') {
      if (atravessar(user, time - ride.t, opts.reduce, bz, ez, terrain)) concluirTravessia()
    } else if (ride?.tipoParque) {
      const fim = avancarPasseio(ride, time, dt, opts.reduce)
      if (fim === 'torre') chegarNaTorre()
      else if (fim === 'desembarcar') desembarcar()
    }
  }
  function tick(t: number) {
    if (!personalizado) return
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
    let pad: Gamepad | null | undefined
    if (document.hasFocus() && modos[modoAtual()].controle) {
      try {
        pad = navigator.getGamepads?.()[0]
      } catch {}
    }
    controle.atualizar(pad)
    if (controle.acao) {
      executarEntrada(ride ? { tipo: 'botao', id: 'exitride' } : { tipo: 'interagir' })
      return
    }
    if (controle.pulo) executarEntrada({ tipo: 'pular' })
    if (controle.x || controle.z) mov.goal = null
    const moving =
      controle.x ||
      controle.z ||
      controle.giro ||
      mov.goal ||
      mov.salto ||
      entradas.pendente ||
      entradas.mantida ||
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

    alpha = sim.avancar(dt, passoDaAventura)
    if (painel?.semCena) return
    const podeMover = modos[modoAtual()].andar
    if (!podeMover) {
      pose.reset()
      apoio.reset()
    }
    const animar =
      !opts.reduce &&
      !editor.editing &&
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
      t - lastPaint < (editor.editing || opts.reduce ? 20000 : animar ? 42 : 900) &&
      !challenge
    ) {
      painel?.repouso()
      return
    }
    if ((moving || ride || running || mov.nadando) && !editor.editing && !snapshot && dt) {
      const escala = ajustar.atualizar(sim.intervalo, renderer.getPixelRatio(), limite())
      if (escala !== renderer.getPixelRatio()) {
        renderer.setPixelRatio(escala)
        resize()
      }
    }
    lastPaint = t
    if (podeMover) {
      if (!editor.visitandoObra && !projetos?.ocupado) proximity()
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
      !uso &&
        !ride &&
        !mission &&
        !editor.editing &&
        !editor.visitandoObra &&
        !mov.molhado &&
        !challenge,
      atSite,
      localAtual,
      naTorre,
    )
    projetos.apresentar(user, time)
    for (const casa of buildings)
      for (const [o, dir] of casa.giram)
        o.rotation.y = (dir * PI) / 2 + (opts.reduce || editor.editing ? 0 : sin(time * 1.6) * 0.68)
    recantos.mostrar(user.x, user.z, projetos.aerea)
    cenario.mostrar(user, time, opts.reduce, projetos.aerea)
    apresentarMissao(mission, g.phase >= 4 || ponteAberta(g), running, time, opts.reduce)
    if (ponteAberta(g) && time - started < 10) {
      const phase = A.estadoDaPonte(true, started, time)
      spans.forEach((o, j) => {
        o.visible = opts.reduce || phase === 'aberta' || j < (spans.length * (time - started)) / 8
      })
    }
    let u =
        ride || editor.editing || mission || uso || projetos.ocupado ? user : pose.ler(user, alpha),
      visibleCam: T.Camera = cam
    hero.visible = !editor.editing
    hero.position.set(u.x, u.y, u.z)
    hero.rotation.set(0, u.angle, 0, 'YXZ')
    if (!ride && !naTorre && u.x > 97 && u.x < 127 && u.z < -89 && u.z > -115) {
      hero.position.y +=
        smooth(min(u.x - 97, 127 - u.x, -89 - u.z, u.z + 115) * 3) *
        (0.09 + 0.07 * smooth((2.55 - abs(u.x - 112)) * 3))
    }
    if (ride?.type !== 'cross' && ride?.type !== 'pulo' && ride?.type !== 'toboga')
      stepAnim(hero, !ride && !uso && !editor.editing && !mission && deslocando)
    // Corrige a altura dos ombros sem deslocar a cápsula que colide com o leito.
    if (!ride && !editor.editing && !mission) hero.position.y += personalizado.flutuacao()
    shadow.position.set(
      u.x,
      plataforma >= 0 && emPista >= 0
        ? recantos.pistas[emPista]!.plataformas[plataforma]!.y + 0.03
        : u.y > 3.5 && sobrePassarela(u.x, u.z)
          ? rio.altura + 0.035
          : terrain(u.x, u.z) + 0.093,
      u.z,
    )
    const i = island(),
      inHome = buildings[i]!.plan.dentro.has(A.chaveDaCelula(A.celulaEm(u.x - lotX, u.z - lotZ(i))))
    let rumoBau: number | undefined, distanciaBau: number | undefined
    if (
      hunting &&
      !editor.editing &&
      !mission &&
      !ride &&
      nearToken < 0 &&
      !(u.z < bz && u.z > ez)
    ) {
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
        rumoBau = heading
        distanciaBau = dst
      }
    }
    marcacao.bussola(rumoBau, distanciaBau)
    if (beacon) beacon.visible = !!mov.goal && !mission && !ride && !editor.editing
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
      editing: editor.editing,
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
    shadow.visible = !editor.editing && !ride && !naTorre && !mov.molhado
    if (!mission) trail.visible = !editor.editing && island() === 1
    else trail.visible = true
    if (ride) {
      const f = ride.type === 'voo' ? time - ride.t : 0
      if (ride?.type === 'voo') {
        cenario.voar(cam, hero, u, f, opts.reduce)
      }
      if (ride?.type === 'bridge') {
        cam.position.set(-24, 29, bz + 13)
        cam.lookAt(0, 4, bz - 43)
      }
      if (ride?.type === 'cross') {
        hero.rotation.y = PI
        stepAnim(hero, true)
        cam.position.set(0, 10 + u.y, u.z + 17)
        cam.lookAt(0, u.y, u.z - 5)
      }
      if (ride.tipoParque) quadroLocal()
      if (ride?.type === 'sail')
        canoa.apresentar({
          u,
          hero,
          cam,
          ride,
          t: time,
          reduzir: opts.reduce,
          maos: personalizado.maos,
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
      (!ride && !mission && !editor.editing) || ride?.type === 'voo'
        ? smooth((19 - hypot(u.x - vale.x, u.z - vale.z - offset(1))) / 11)
        : 0
    const night = ride?.type === 'night' || intensidade > 0.98
    stars.visible = night
    sky.visible = !night
    fundoDaCena.set(night ? 0x182954 : 0x91deff)
    sun.intensity = ride?.type === 'night' ? 0.32 : mix(2.28, 0.55, intensidade)
    nevoa.color.set(night ? 0x213458 : 0xbeeafa)
    ambiente.intensity = mix(1.54, 0.8, intensidade)
    if (ride?.type !== 'barco' && !(projetos.ocupado && !projetos.correndo))
      parque.repouso(time, opts.reduce)
    aguas.animar({
      aerea: projetos.aerea,
      gotas: ajustar.custo.gotas,
      u,
      t: time,
      reduzir: opts.reduce,
      noite: night,
      molhado: mov.molhado,
      barco: ride?.type === 'sail',
      velocidade: ride?.type === 'sail' ? ride.vel : hypot(mov.velocity.x, mov.velocity.z),
    })
    for (const a of tokens) {
      a.j.rotation.y = time
      a.j.position.y = a.o.position.y + 2 + 0.17 * sin(2 * time)
    }
    const panoramica = ride?.type === 'mirante' || (ride?.atracao && opts.reduce)
    nevoa.density = panoramica ? 0.0018 : editor.editing ? 0.0019 : mission ? 0.0046 : 0.0103
    if (editor.editing) visibleCam = editor.editView()
    if (uso) {
      const { x, y, z, a, jeito } = uso
      if (!uso.livre) buildings[i]!.upper.visible = false
      shadow.visible = false
      hero.position.set(x, y, z)
      hero.rotation.y = a + (jeito === 'comer' ? PI : 0)
      if (jeito === 'sentar' && !uso.livre && uso.id !== 'parasol')
        personalizado.sentarNaSuperficie()
      const lado =
        a + (jeito === 'deitar' ? 0.7 : jeito === 'comer' ? 1.23 : uso.id === 'bear' ? -0.95 : 0.24)
      const recuo = innerWidth < 500 ? 3.8 : 2.85
      cam.position.set(x + sin(lado) * recuo, y + 3.55, z + cos(lado) * recuo)
      cam.lookAt(x, y + 0.37, z)
      if (uso.id === 'pot') {
        hero.visible = false
        buildings[i]!.vasos.animar(time, uso, opts.reduce)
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
      nevoa.density = projetos.aerea >= 0 ? 0.00006 : 0.0022
      sky.visible = false
      hero.visible = shadow.visible = false
      projetos.passageiro(hero)
      const hora = projetos.horario
      fundoDaCena.set(
        hora === 2 ? 0x213458 : projetos.entardecer || hora === 1 ? 0xffab89 : 0x82d9fe,
      )
      if (hora >= 0) {
        nevoa.color.copy(fundoDaCena)
        sun.intensity = [2.28, 1.72, 0.54][hora]!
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

    marcacao.passageiro(!!fixa, hero.position, cam, alturaDaCena)
    marcacao.destino(
      !mission &&
        !editor.editing &&
        !ride &&
        !quiet &&
        !localAtual &&
        g.phase < 2 &&
        atSite !== '0:1' &&
        nearToken < 0,
      cam,
    )
    if (
      camDirty ||
      visibilidade.distancia(user) > 1.6 ||
      ((moving || ride?.tipoParque) && t - lastShadow > ajustar.custo.sombra)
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
      editing: editor.editing,
      editI: editor.editI,
      mission,
      projetos,
      qualidade,
      camDirty,
    })
    camDirty = false
    painel?.antes(hero, visibleCam, ride?.type ?? modoAtual())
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
    if (loaded && !perdido) resize()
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
      if (!perdido) renderer?.dispose()
      world?.free()
      raiz.replaceChildren()
    },
    { once: true },
  )
  $('#zappy').src = raw.happy
  vestirAvatar(perfil.avatar, signal)
    .then((avatar) => {
      if (signal.aborted) return
      personalizado?.soltar()
      personalizado = avatar
      if (!hero) return
      hero.removeFromParent()
      hero = avatar.grupo
      hero.visible = !editor.editing
      scene.add(hero)
      camDirty = true
    })
    .catch((e) => {
      if (!signal.aborted) perfil.falhaAvatar(e)
    })

  rapier ??= R.init().catch((erro) => {
    rapier = undefined
    throw erro
  })
  const [lumi, , carga, diagnostico] = await Promise.all([
    carregarLumis(signal),
    rapier,
    carregarAcervo(
      files,
      signal,
      island(g.pos?.[1]),
      () => personalizado !== null,
      async (dados) => {
        const reserva = await vestirReserva(dados, signal)
        if (personalizado || signal.aborted) reserva.soltar()
        else personalizado = reserva
      },
    ),
    inspecaoSolicitada(location) ? import('./inspecao') : undefined,
  ])
  if (!signal.aborted) init(carga)
}
