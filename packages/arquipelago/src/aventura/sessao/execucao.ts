import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import { perfilDoAparelho } from '../../sistemas/qualidade'
import {
  centroDoRio,
  dentroDaBoia,
  LAGO,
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
} from '../aguas'
import { efeitosLocais } from '../apresentacao/audio'
import { enquadrar } from '../apresentacao/camera'
import { atoresDaMissao } from '../apresentacao/capi'
import { instancias } from '../apresentacao/instancias'
import { marcadores } from '../apresentacao/marcadores'
import { poseDoAvatar } from '../apresentacao/pose'
import { cadenciaDeDesenho } from '../apresentacao/quadro'
import { criarRenderizador, observarContexto } from '../apresentacao/renderizador'
import { controleVisual, perfisGraficos as perfis } from '../apresentacao/resolucao'
import type { vestirReserva } from '../avatar'
import { construirParque } from '../brinquedos'
import { criarCanoa } from '../canoa'
import celebrando from '../celebrating.webp'
import { montarSinais } from '../cenariosSinais'
import type { Construcao } from '../construcao/casa'
import { consolidate, montarCasa } from '../construcao/casa'
import { criarEditor } from '../construcao/editor'
import { validacaoDoLote } from '../construcao/validar'
import { acessoMovel, apoioMovel, bracoCamera, camada, grupo as grupos } from '../contato'
import type * as C from '../contratos'
import { cuidar, folego, lanche, motivos, moveis } from '../cuidados'
import { distribuir } from '../estufaCasa'
import { avaliarRota, propostas } from '../faixas'
import { teclado } from '../fisica/comandos'
import { criarMovimento, locomover } from '../fisica/locomocao'
import { MundoDasIlhas } from '../fisica/mundo'
import { navegacao } from '../fisica/navegacao'
import feliz from '../happy.webp'
import { historia } from '../historia'
import glyphs from '../icones.json'
import { destino, gems, sites } from '../ilhas/geografia'
import type { Patamar } from '../ilhas/montagem'
import { montarIlha } from '../ilhas/montagem'
import { objetosDaIlha } from '../ilhas/objetos'
import { relevoDasIlhas } from '../ilhas/relevo'
import { sorteio } from '../ilhas/sementes'
import { modoAventura, modos } from '../interacoes'
import { receptorDoEditor } from '../interface/acaoEditor'
import { acaoLocal, encaminhar } from '../interface/acoes'
import { atualizarTrecho } from '../interface/conteudo'
import { continuar, criarDespacho, focoDeTeclado, restaurarFoco } from '../interface/despacho'
import { mostrarDialogo } from '../interface/dialogos'
import { acionarBotao, interpretar, receptorDeEntrada } from '../interface/entrada'
import { desenharAtlas } from '../interface/mapa'
import { exibirMissao } from '../interface/missao'
import { atualizarPainel } from '../interface/painel'
import { ligarPonteiros } from '../interface/ponteiros'
import type { montarTela } from '../interface/tela'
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
} from '../jornada'
import type { carregarLumis } from '../lumisDaPraca'
import * as A from '../motor'
import { apresentarPasseio } from '../parque/apresentar'
import { embarqueProximo, noParque } from '../parque/exploracao'
import { salas } from '../parque/paineis'
import { abrirVisita } from '../parque/visita'
import { atracoes, pontoDeVisita } from '../passeios'
import { montarRecantos } from '../recantos'
import type { carregarAcervo } from '../recursos/acervo'
import { pincel2D } from '../recursos/canvas'
import { liberarCena } from '../recursosDaCena'
import { faseCapi } from '../regras/atividades'
import { abrirSegundoMapa } from '../segundoMapa'
import type { PerfilAventura } from '../sessao'
import { controleAnalogico, poseVisual, relogio } from '../simulacao'
import { abrirSinais, lugares } from '../sinais'
import { montarAgua } from '../superficie'
import {
  AtracoesDaSessao,
  CicloDeQuadros,
  ColisaoDasIlhas,
  TrilhaDaMissao,
  VistaDasIlhas,
} from './estado-da-cena'
import {
  AtividadeAtual,
  ComandosDaTela,
  Descobertas,
  IndicadoresLocais,
  RotinaDoJogador,
} from './estado-do-jogador'
import { criarPasso } from './passo'
import { gravacaoDaAventura, restaurarProgresso } from './progresso'

const url = (path: string) => new URL(path, import.meta.url).href
const raw = { happy: url(feliz), celebrating: url(celebrando) }
export function prepararExecucao(
  el: HTMLElement,
  perfil: PerfilAventura,
  origemCarga: number,
  tela: ReturnType<typeof montarTela>,
) {
  const { raiz, container, ouvir, $ } = tela
  const { signal, faixa } = perfil
  const visao = new VistaDasIlhas()
  const colisao = new ColisaoDasIlhas()
  const rotina = new RotinaDoJogador(perfil)
  const descobertas = new Descobertas()
  const atividade = new AtividadeAtual()
  const lugaresDaIlha = new AtracoesDaSessao()
  const trilha = new TrilhaDaMissao()
  const indicadores = new IndicadoresLocais()
  const comandos = new ComandosDaTela()
  const proposta = propostas[faixa],
    band = proposta.tamanho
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

  const files: Record<
      string,
      ReturnType<typeof import('../recursos/acervo').montarGeometrias>
    > = {},
    mapImages: HTMLCanvasElement[] = [],
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(47, 1, 0.09, 480),
    caster = new T.Raycaster()
  const fundoDaCena = new T.Color(0x91deff),
    nevoa = new T.FogExp2(0xbeeafa, 0.0103)
  const bridge = A.conexaoDaIlha('bosque'),
    bz = bridge.origem.z,
    ez = bridge.destino.z,
    geo = A.ARQUIPELAGO.slice(0, 2)
  const apoio = apoioMovel(),
    efeitos = efeitosLocais(signal)
  const sim = relogio(),
    pose = poseVisual(),
    controle = controleAnalogico()
  function sincronizar() {
    sim.pausar()
    pose.reset()
    colisao.braco?.reset()
    apoio.reset()
    ciclo.deslocando = false
  }
  function integrar(dt: number) {
    pose.antes(user)
    const x = user.x,
      z = user.z
    const inicio = ciclo.painel ? performance.now() : 0,
      pulo = mov.tapJump
    const antes = mov.molhado
    physics(dt)
    ciclo.painel?.medirFisica(inicio)
    efeitos.tocar(hypot(user.x - x, user.z - z), mov.onGround, mov.molhado, antes !== mov.molhado)
    ciclo.painel?.passo(
      user,
      mov.velocity,
      io,
      [comandos.joy[0] + controle.x, comandos.joy[1] + controle.z],
      pulo,
      mov.yaw,
      mov.onGround,
      modoAtual(),
    )
    pose.depois(user)
    ciclo.deslocando = hypot(user.x - x, user.z - z) / dt > (ciclo.deslocando ? 0.055 : 0.14)
  }
  const mov = criarMovimento(),
    entradas = teclado(),
    io = entradas.consumir()
  const user: C.Jogador = { x: -5.65, y: 0, z: 47, angle: 0.27, vy: 0 }
  const island = (z = user.z) => (z < -323 ? 1 : 0),
    offset = (i: number) => (i ? -700 : 0),
    lotX = -11,
    lotZ = (i: number) => (i ? -650 : 40)
  function terrain(x: number, z: number) {
    if (z < bz && z > ez && abs(x) < 2.61 && ponteAberta(g))
      return mix(bridge.origem.y, bridge.destino.y, (bz - z) / bridge.comprimento) + 0.09
    return land(x, z)
  }
  const land = relevoDasIlhas(flats, geo, island, offset)
  const { common, boxGeo, paint, mesh, cube, shape, actor, put, batch, shadows } = objetosDaIlha(
    scene,
    files,
    land,
    solid,
    lotX,
    lotZ,
    island,
  )
  function stepAnim(o: T.Object3D, moving: boolean) {
    if (o === visao.hero) {
      visao.personalizado?.animar(
        moving,
        correr(),
        !mov.onGround && !atividade.ride,
        min(0.1, ciclo.time - visao.ultimoQuadro),
        poseDoPasseio(),
      )
      visao.ultimoQuadro = ciclo.time
      return
    }
    if (o instanceof T.Mesh)
      o.geometry = files[o.name]!.frames[moving ? (Math.floor(ciclo.time * 11) % 8) + 1 : 0]!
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
    const hit: C.Colisor = colisao.world.criarObstaculo(
      x,
      z,
      w,
      d,
      ang,
      home,
      base,
      height,
      circular,
    )
    const dados = { x, z, w, d, ang, c: cos(ang), s: sin(ang), hit, base, height, circular }
    hit.funcao = home ? 'morada' : 'sólido'
    hit.moverPara = (pos) => {
      navegante.mover(dados, pos.x, pos.z)
      dados.base = pos.y - height / 2 + A.RECUO_OBSTACULO
      hit.funcao = 'apoio'
      hit.setTranslation(pos)
      hit.setCollisionGroups(grupos(camada.apoio))
    }
    ;(home ? colisao.homeSolids : colisao.solids).push(dados)
    if (!home) navegante.inserir(dados)
    return hit
  }
  const { meta } = perfilDoAparelho({
    toque: matchMedia('(pointer: coarse)').matches,
    userAgent: navigator.userAgent,
    nucleos: navigator.hardwareConcurrency,
  })
  const ciclo = new CicloDeQuadros(meta)
  const marcacao = marcadores($, land)
  const perfilGrafico = () => perfis[ciclo.qualidade] ?? perfis[1]
  const limite = () =>
    min(
      matchMedia('(pointer: coarse)').matches ? perfilGrafico().movel : perfilGrafico().dpr,
      devicePixelRatio,
    )
  const ambiente = new T.HemisphereLight(0xfffbf9, 0xffe7de, 1.54)
  const visibilidade = instancias({ batch, files, common, scene, lotX, lotZ, island, mix, perfis })
  function setup() {
    visao.renderer = criarRenderizador($('#view'), limite())
    scene.background = fundoDaCena
    scene.fog = nevoa
    scene.add(ambiente)
    visao.sun = new T.DirectionalLight(0xfff4d5, 2.28)
    visao.sun.castShadow = true
    visao.sun.shadow.mapSize.set(1024, 1024)
    Object.assign(visao.sun.shadow.camera, {
      left: -26,
      right: 26,
      top: 26,
      bottom: -26,
      near: 0.5,
      far: 122,
    })
    visao.sun.shadow.camera.updateProjectionMatrix()
    visao.sun.shadow.normalBias = 0.034
    visao.sun.shadow.bias = -0.00026
    visao.sun.shadow.radius = 2
    scene.add(visao.sun, visao.sun.target)
    visao.sky = mesh(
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
    visao.sky.castShadow = false
    const clouds = new T.InstancedMesh(
      new T.SphereGeometry(1, 9, 7),
      new T.MeshBasicMaterial({ color: 0xfffcf4, fog: false }),
      120,
    )
    visao.sky.add(clouds)
    const mtx = new T.Object3D()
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
    colisao.world = new MundoDasIlhas()
    ;({ controller: colisao.controller, body: colisao.body } = colisao.world.criarAvatar())
    colisao.braco = bracoCamera(R, colisao.world, colisao.body)
    const texture = document.createElement('canvas')
    texture.width = texture.height = 128
    const pen = pincel2D(texture),
      gradient = pen.createRadialGradient(64, 64, 0, 64, 64, 64)
    gradient.addColorStop(0, '#562d12a6')
    gradient.addColorStop(0.54, '#47281866')
    gradient.addColorStop(1, '#48200200')
    pen.fillStyle = gradient
    pen.fillRect(0, 0, 128, 128)
    visao.shadow = mesh(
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
    visao.shadow.castShadow = false
    visao.shadow.rotation.x = -PI / 2
    if (!visao.personalizado) throw Error('Avatar indisponível')
    visao.hero = visao.personalizado.grupo
    scene.add(visao.hero)
    visao.capi = actor('capi', 1.67)
    visao.pup = actor('dog', 0.8)
    trilha.apresentarMissao = atoresDaMissao(
      visao.capi,
      visao.pup,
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
    visao.camDirty = true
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
  function pointWalk() {
    if (atividade.naTorre) {
      const ponto = caster.ray.intersectPlane(
        new T.Plane(new V(0, 1, 0), -lugaresDaIlha.parque.piso - 9.06),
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
    let a = caster.intersectObjects(visao.ground, false).find((r) => r.point.y > 0.1)?.point
    if (noParque(user.x, user.z)) {
      const p = lugaresDaIlha.parque.apontar(caster)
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
      visao.camDirty = true
      return toast('Toque perto de você para andar ou nadar.')
    }
    routeTo(a.x, a.z)
  }
  function routeTo(x: number, z: number) {
    mov.goal = null
    visao.camDirty = true
    mov.goal = navegante.rota(user, x, z, toast) ?? null
    if (mov.goal?.x !== undefined && mov.goal.z !== undefined) marcarDestino(mov.goal.x, mov.goal.z)
  }
  function marcarDestino(x: number, z: number) {
    if (!visao.beacon) {
      visao.beacon = mesh(
        new T.RingGeometry(0.38, 0.59, 40),
        new T.MeshBasicMaterial({ color: 0xffdc32, side: T.DoubleSide }),
        0,
        0,
        0,
      )
      visao.beacon.rotation.x = -PI / 2
      visao.beacon.castShadow = false
    }
    visao.beacon.position.set(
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
    agua: () => visao.aguas,
    land,
    dry,
    mix,
  })
  function buildHouse(i: number, design = g.houses[i]!) {
    colisao.homeSolids = []
    montarCasa(i, design, {
      boxGeo,
      mesh,
      common,
      buildings,
      scene,
      world: colisao.world,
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
      homeSolids: colisao.homeSolids,
    })
    navegante.atualizarLote(i, colisao.homeSolids)
    visao.camDirty = true
  }
  const { boxOf, overlapBox, conflict, accessible } = validacaoDoLote(files)

  const g = restaurarProgresso(perfil, baseLot)
  const anotarAcao = () => {
    rotina.ultimaAcao = ciclo.time
  }
  for (const evento of ['pointerdown', 'wheel'] as const) ouvir(container, evento, anotarAcao)
  ouvir(window, 'keydown', anotarAcao)
  const pertoDaCasa = () => Math.abs(user.x - lotX) < 23 && Math.abs(user.z - lotZ(island())) < 23
  const livre = () =>
    !atividade.mission &&
    !atividade.ride &&
    !editor.editing &&
    !editor.visitandoObra &&
    !lugaresDaIlha.projetos?.ocupado &&
    !mov.molhado &&
    !atividade.naTorre &&
    !mov.salto &&
    descobertas.emPista < 0
  const correr = () =>
    opts.fast && (!livre() || !mov.onGround || (rotina.cuidados.fome > 20 && !rotina.ritmo.pausa))
  function cultivarEmCasa(id: string, v = '') {
    if (rotina.uso?.vaso === undefined) return
    const i = island(),
      casa = buildings[i]!.vasos,
      n = casa.locais.length
    if (id === 'vaso-sair') return click('levantar')
    const sel = id === 'vaso-anterior' ? -1 : id === 'vaso-proximo' ? 1 : 0
    if (sel) {
      casa.animar(ciclo.time, null, true)
      usarMovel(casa.locais[(rotina.uso.vaso + n + sel) % n]!.idx)
    } else {
      const antes = g.mapa,
        antiga = livro.colheitas,
        lotes: [number[], number[]] = structuredClone(antes?.vasos ?? [[], []])
      const r = distribuir(
        lotes[i],
        rotina.uso.vaso,
        id.slice(5),
        +v,
        n,
        antiga,
        rotina.cuidados.diversao > 20,
      )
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
      rotina.uso.texto = r.texto
      rotina.uso.molhados = r.molhados
      rotina.uso.fim = ciclo.time + 2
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
    comandos.joy = [0, 0]
    mov.tapJump = false
    mov.velocity = { x: 0, z: 0 }
    rotina.uso = {
      id,
      acao,
      jeito,
      a,
      x: lotX + x + sin(a) * frente,
      y: buildings[i]!.group.position.y + 0.08 + h,
      z: lotZ(i) + z + cos(a) * frente,
    }
    if (id === 'pot')
      Object.assign(rotina.uso, {
        vaso: buildings[i]!.vasos.locais.findIndex((o) => o.idx === indice),
      })
    if (jeito === 'comer') {
      rotina.cuidados = lanche(rotina.cuidados, true)
      if (id === 'desk') {
        visao.frutaNaMesa ??= shape('berry', 0, 0, 0, 0.38)
        visao.frutaNaMesa.position.set(lotX + x, rotina.uso.y + 1.39, lotZ(i) + z)
        visao.frutaNaMesa.visible = true
      }
    }
    save()
    renderHUD()
  }
  function atualizarCuidados(dt: number) {
    if (
      !rotina.uso &&
      !atividade.ride &&
      !mov.salto &&
      !mov.goal &&
      !comandos.joy[0] &&
      !comandos.joy[1] &&
      !entradas.mantida &&
      ciclo.time - rotina.ultimaAcao > 45
    )
      return
    const antes = motivos(rotina.cuidados, rotina.ritmo.pausa),
      estavaEmPausa = rotina.ritmo.pausa > 0
    const correndo =
      livre() && !rotina.uso && correr() && hypot(mov.velocity.x, mov.velocity.z) > 1.5
    rotina.ritmo = folego(rotina.cuidados, rotina.ritmo, dt, correndo)
    rotina.cuidados = cuidar(
      rotina.cuidados,
      dt,
      rotina.uso?.jeito,
      correndo,
      !!(
        atividade.ride?.atracao ||
        mov.salto ||
        editor.editing ||
        lugaresDaIlha.projetos?.ocupado ||
        indicadores.challenge
      ),
    )
    rotina.tempoCuidado += dt
    if (
      rotina.tempoCuidado >= 25 &&
      !editor.editing &&
      !lugaresDaIlha.projetos?.ocupado &&
      !atividade.mission &&
      !atividade.ride
    ) {
      rotina.tempoCuidado = 0
      save()
    }
    const depois = motivos(rotina.cuidados, rotina.ritmo.pausa)
    if (antes !== depois && livre() && !rotina.uso) {
      renderHUD()
      if (depois && !rotina.ritmo.pausa && !estavaEmPausa) toast(depois)
    }
    if (rotina.uso) {
      const k =
        rotina.uso.jeito === 'brincar'
          ? 'diversao'
          : rotina.uso.jeito === 'comer'
            ? 'fome'
            : 'energia'
      const medidor = raiz.querySelector('#medidorUso'),
        texto = Math.round(rotina.cuidados[k]) + '%'
      if (medidor && medidor.textContent !== texto) medidor.textContent = texto
    }
  }
  const livro = abrirLivro(g)
  g.livro = livro
  const sinais = abrirSinais(livro)
  const opts = {
    reduce: g.reduce ?? matchMedia('(prefers-reduced-motion: reduce)').matches,
    fast: g.fast ?? true,
  }
  const fotos: string[] = []
  const save = gravacaoDaAventura(perfil, g, opts, () => rotina.cuidados, toast)
  function place(x: number, z: number, view = 0) {
    mov.margemSegura = null
    mov.entradaGuiada = null
    mov.molhado = mov.nadando = false
    mov.trocaAgua = -1
    mov.mudouAgua = true
    mov.salto = null
    mov.onGround = true
    atividade.naTorre = false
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
    visao.zoom = 10.2
    visao.pitch = 0.23
    visao.camDirty = true
    entradas.limpar()
    mov.onGround = true
    mov.tapJump = false
  }

  // Distribuição das trilhas e dos modelos

  // Primeira aventura e atividades livres

  const macas: T.Mesh[] = []
  function atualizarPomar() {
    macas.forEach((o, j) => {
      o.visible = !!indicadores.challenge && j === g.fruit
    })
    visao.camDirty = true
  }
  function initExtra() {
    lugaresDaIlha.cenario = montarSinais({ scene, land, solid, shape, mesh, cube, paint, sinais })
    lugaresDaIlha.recantos = montarRecantos({ scene, land, solid, shape, cube, mesh, paint, livro })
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
    scene.add(trilha.trail)
    visao.aguas = montarAgua({
      scene,
      land,
      mesh,
      shape,
      cube,
      solid,
      atualizar: () => {
        visao.camDirty = true
      },
    })
    visao.aguas.conectarParque(lugaresDaIlha.parque)
    lugaresDaIlha.canoa = criarCanoa({ scene, shape, land, enquadrar: visao.aguas.enquadrar })
    const pts = []
    for (let j = 0; j < 900; j++)
      pts.push(-102 + brilho(-96, 96), land(-102, -636) + brilho(6, 86), -636 - brilho(16, 92))
    const starGeo = new T.BufferGeometry()
    starGeo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    visao.stars = new T.Points(
      starGeo,
      new T.PointsMaterial({ color: 0xfff2a6, size: 0.29, fog: false }),
    )
    scene.add(visao.stars)

    for (const p of A.modulosDaPonte(bridge)) {
      const o = new T.Group()
      o.position.set(p.x, p.y, p.z)
      o.rotation.x = -p.inclinacao
      scene.add(o)
      trilha.spans.push(o)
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
    trilha.beam = mesh(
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
      trilha.tokens.push({ x, z, o, j })
    }
    syncExtra()
  }
  function syncExtra() {
    const opened = ponteAberta(g)
    trilha.tokens.forEach(({ o, j }, i) => {
      o.visible = j.visible = !g.found.includes(i)
    })
    trilha.beam.visible = opened
    for (const o of trilha.spans) o.visible = opened
    for (const a of colisao.bridgeSolids) colisao.world.removeCollider(a, true)
    colisao.bridgeSolids = []
    if (opened) {
      const desnivel = bridge.destino.y - bridge.origem.y
      const a = R.ColliderDesc.cuboid(
          bridge.largura / 2,
          0.26,
          Math.hypot(bridge.comprimento, desnivel) / 2 + 0.23,
        ).setTranslation(0, (bridge.origem.y + bridge.destino.y) / 2 + 0.08 - 0.26, (bz + ez) / 2),
        ang = Math.atan2(desnivel, bridge.comprimento)
      a.setRotation({ x: sin(ang / 2), y: 0, z: 0, w: cos(ang / 2) })
      colisao.bridgeSolids.push(
        colisao.world.createCollider(a.setCollisionGroups(grupos(camada.mundo))),
      )
    }
    colisao.world.sincronizar()
    visao.camDirty = true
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
    if (atividade.ride || atividade.running) return
    const vista = destino(i, j, offset(i), cam.aspect, !!sinais.bandeira)
    if (!vista) return
    const p = chegar(vista.x, vista.z)
    if (!p) return
    atividade.mission = false
    indicadores.quiet = g.free = g.phase === 3
    indicadores.feedback = ''
    place(p.x, p.z, vista.rumo)
    if (p.x === vista.x && p.z === vista.z) {
      visao.zoom = vista.zoom
      visao.pitch = vista.inclinacao
      user.angle = vista.olhar
    }
    if (i && g.phase === 5) g.phase = 6
    if (!indicadores.challenge) atualizarPomar()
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
        indicadores.challenge = 0
        if (faixa === 'inventor') {
          g.dirs = [-1, -1]
          g.mode = 'sign'
        }
        place(10, -671)
        atividade.mission = true
        g.faixaDaTrilha = faixa
        g.phase = 3
        break
      case 3:
        atividade.mission = true
        place(10, -671)
        break
      case 4:
        if (indicadores.atSite !== '0:8') {
          place(10, -13)
          safeLanding()
          proximity(true)
          break
        } else {
          g.phase = 5
          trilha.started = ciclo.time
          syncExtra()
          place(0, bz + 4)
          atividade.ride = { type: 'bridge', t: ciclo.time }
        }
        break
      case 5:
        atividade.ride = { type: 'cross', t: ciclo.time }
        place(0, bz + 1)
        break
      default:
        modal('map')
        return
    }
    indicadores.quiet = g.free = false
    save()
    renderHUD()
  }
  function missionUI() {
    return exibirMissao({
      g,
      band,
      faixa,
      proposta,
      b,
      ico,
      running: atividade.running,
      $,
      puzzleSigns,
      feedback: indicadores.feedback,
    })
  }
  function setRock() {
    for (const o of [trilha.trunk, trilha.alternate]) {
      if (!o?.collider) throw Error('Faltou o colisor da trilha da Capi')
      const desvio = !atividade.mission && livro.rotaFinal ? livro.rotaFinal[0] === 1 : g.weather
      const active = o === trilha.trunk ? !desvio : desvio
      if (o.collider.isEnabled() !== active) {
        o.collider.setEnabled(active)
        colisao.world.sincronizar()
      }
      o.visible = active
    }
  }
  function puzzleSigns() {
    for (const o of [...trilha.trail.children]) {
      trilha.trail.remove(o)
      if (!(o instanceof T.Sprite)) continue
      o.material.map?.dispose()
      o.material.dispose()
    }
    setRock()
    if (!atividade.mission && g.phase < 4 && !ponteAberta(g)) return
    const direcoes = !atividade.mission && livro.rotaFinal ? livro.rotaFinal : g.dirs
    const k = (!atividade.mission && livro.rotaFinal ? livro.rotaFinal[0] === 1 : g.weather)
      ? 1
      : -1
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
      if (atividade.mission) {
        o.scale.set(5, 3.125, 1)
        o.renderOrder = 100
      } else {
        o.scale.set(1.54, 0.96, 1)
        o.material.depthTest = true
        o.position.y -= 0.35
      }
      trilha.trail.add(o)
    }
    if (!g.weather || g.signal) label(10 - k * 7, 11, '×', '#ffdf91')
    if (!band && atividade.mission) {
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
    visao.camDirty = true
  }
  function missionAction(id: string, v = '') {
    if (atividade.running) return
    indicadores.feedback = ''
    if (id === 'symbol') {
      g.mode = 'sign'
      g.mark = +v
    }
    if (id === 'mode' && (v === 'sign' || v === 'gray' || v === 'mute' || v === '')) g.mode = v
    if (id === 'signal') g.signal = true
    if (id === 'bad')
      indicadores.feedback =
        g.mode === 'gray'
          ? 'As cores parecem iguais. Tente uma forma.'
          : 'Sem áudio, o aviso não chega. Use uma marca visível.'
    if (id === 'turn') g.dirs[Number(v[0])] = v[1] === 'l' ? -1 : 1
    if (id === 'incompleto')
      indicadores.feedback = 'Sem som e sem cores, procure uma forma com uma instrução.'
    if (id === 'validar' && faixa === 'realizador' && g.etapa === 1) {
      g.etapa = 2
      resgate()
      return
    }
    if (id === 'go') {
      const lado = v === 'l' ? -1 : 1
      if (faixa === 'explorador') {
        if (!g.dirs[0]) {
          if (lado === 1) indicadores.feedback = 'Uma pedra! Tente a outra seta.'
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
      atividade.running = { t: ciclo.time, pts: points, error }
    }
    save()
    renderHUD()
  }
  function simularMissao() {
    const a = atividade.running
    if (atividade.mission && a && faseCapi(a, ciclo.time, opts.reduce) === 1) {
      atividade.running = null
      if (a.error)
        indicadores.feedback =
          a.error === 1
            ? 'Tem uma pedra! Troque a primeira direção.'
            : 'A trilha termina aqui. Troque a segunda direção.'
      else if ((band === 2 || faixa === 'arquiteto') && !g.weather) {
        g.weather = true
        g.signal = faixa === 'arquiteto'
        indicadores.feedback =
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
    atividade.mission = false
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
  function desembarcar() {
    lugaresDaIlha.visitaParque.desembarcar()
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
      uso: rotina.uso,
      ride: atividade.ride,
      mission: atividade.mission,
      editing: editor.editing,
      time: ciclo.time,
      trocaAgua: mov.trocaAgua,
      nadando: mov.nadando,
      molhado: mov.molhado,
      velocity: mov.velocity,
    })
  }
  function concluirTravessia() {
    atividade.ride = null
    if (visit(1, 6)) toast('O Bosque está aberto para explorar!')
    else {
      // Um destino obstruído não concede progresso nem deixa o avatar no vão.
      place(0, bz + 1)
      renderHUD()
    }
  }
  function chegarNaTorre() {
    atividade.ride = null
    place(122, -108, PI)
    atividade.naTorre = true
    user.y = lugaresDaIlha.parque.piso + 9.06
    visao.pitch = 0.33
    proximity(true)
  }
  function quadroLocal() {
    if (!atividade.ride?.tipoParque || !visao.personalizado) return
    return apresentarPasseio({
      ride: atividade.ride,
      parque: lugaresDaIlha.parque,
      hero: visao.hero,
      cam,
      opts,
      time: ciclo.time,
      stepAnim,
      personalizado: visao.personalizado,
    })
  }
  function irAoMiranteAereo() {
    if (atividade.ride?.type !== 'voo') return
    const { x, z } = lugares[atividade.ride.parada]!
    place(x, z + offset(atividade.ride.parada >> 1))
    atividade.ride.t = ciclo.time
    indicadores.nearLabel = atividade.ride.parada < 2 ? 'Ilha Faísca' : 'Bosque dos Bichos'
    renderHUD()
  }
  const destinos = ['0:5', '1:2', '0:15']
  function embarcar(i: number) {
    remember()
    atividade.ride = lugaresDaIlha.canoa.iniciar(i, opts.reduce)
    const p = passeio(i, atividade.ride.fase)
    place(p.x, p.z)
    user.y = nivel(p.x, p.z)
    renderHUD()
  }
  function activity() {
    const [i, j] = indicadores.atSite.split(':').map(Number)
    if (indicadores.challenge && indicadores.frutaPerto) {
      g.fruit++
      if (g.fruit >= 6) {
        indicadores.challenge = 0
        g.fruit = 0
        toast('Cesta cheia! Você colheu 6 maçãs.')
      }
      atualizarPomar()
      save()
      proximity(true)
      return
    }
    if (i === 0 && j === 7) {
      indicadores.challenge = 1
      if (g.fruit >= 6) g.fruit = 0
      atualizarPomar()
      proximity(true)
    }
    if (destinos.includes(indicadores.atSite)) return embarcar(destinos.indexOf(indicadores.atSite))
    if (i === 1 && j === 1) {
      atividade.ride = { type: 'night', t: ciclo.time }
      place(-102, -636)
    }
    if (i === 1 && j === 5) {
      atividade.ride = { type: 'look', t: ciclo.time }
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
        visao.hero.visible = visao.shadow.visible = ativo
      },
      invalidar: () => {
        visao.camDirty = true
      },
      soltar: () => {
        comandos.cancelarPonteiro?.()
      },
      tamanho: () => visao.renderer.domElement,
    },
    tela: { $, container, b, go, modal, toast, dlg },
    perfil,
    g,
    save,
    podeAbrir: () =>
      !atividade.mission &&
      !atividade.ride &&
      !atividade.running &&
      !rotina.uso &&
      !lugaresDaIlha.projetos?.ocupado &&
      !perfil.somenteLeitura,
  })
  function toast(t: string) {
    clearTimeout(comandos.timer)
    $('#note').hidden = false
    $('#note').textContent = t
    comandos.timer = window.setTimeout(() => ($('#note').hidden = true), 3200)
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
    if (animalPerto !== descobertas.lembrancaPerto) {
      descobertas.lembrancaPerto = animalPerto
      force = true
    }
    if (site !== indicadores.atSite) roteiro.limparDica()
    descobertas.localSinal = site === i + ':13' ? 2 * i : site === i + ':14' ? 2 * i + 1 : -1
    if (indicadores.challenge && site !== '0:7') {
      indicadores.challenge = 0
      toast('Sua cesta ficou guardada no pomar.')
    }
    if (!indicadores.challenge && macas.some((o) => o.visible)) atualizarPomar()
    const maca = indicadores.challenge && macas[g.fruit]?.position
    const perto =
      !!maca &&
      hypot(maca.x - user.x, maca.z - user.z) < (rotina.cuidados.diversao > 20 ? 3.6 : 2.45)
    if (perto !== indicadores.frutaPerto) {
      indicadores.frutaPerto = perto
      force = true
    }
    const folha =
      esconderijos.find(
        ([j, x, z]) => !livro.paginas.includes(j) && hypot(user.x - x, user.z - z) < 3,
      )?.[0] ?? -1
    if (folha !== descobertas.paginaPerto) {
      descobertas.paginaPerto = folha
      force = true
    }
    if (!atividade.mission && !atividade.ride && detectarSalto(i)) force = true
    if (d > 27) label = i ? 'Bosque dos Bichos' : 'Ilha Faísca'
    if (!atividade.mission && !atividade.ride && g.phase === 5 && user.z <= ez) {
      g.phase = 6
      force = true
      save()
    }
    if (mov.molhado) label = nomes[trecho(user.x, user.z)]!
    else if (user.z < bz && user.z > ez && abs(user.x) < 3) {
      label = 'Ponte do Bosque'
      site = ''
    }
    trilha.tokens.forEach(({ x, z }, j) => {
      if (!g.found.includes(j) && hypot(x - user.x, z - user.z) < 7) tok = j
    })
    visao.pals.forEach(({ x, z }, j) => {
      if (hypot(x - user.x, z - user.z) < 10) pet = j
    })
    const embarque = embarqueProximo(user.x, user.z, user.y)
    const acao = embarque?.acao ?? ''
    const local = atividade.naTorre
      ? user.x < 104
        ? 'mirante'
        : 'passarela'
      : (embarque?.id ?? pontoDeVisita(user.x, user.z, !!g.castelo))
    if (local && !mov.molhado) {
      label = local === 'parque' || atracoes.some((a) => a.id === local) ? 'Parque' : 'Castelo'
    }
    if (local !== indicadores.localAtual || acao !== indicadores.acaoParque) {
      indicadores.acaoParque = acao
      indicadores.localAtual = local
      force = true
    }
    if (
      force ||
      site !== indicadores.atSite ||
      label !== indicadores.nearLabel ||
      tok !== indicadores.nearToken ||
      pet !== indicadores.nearPet
    ) {
      indicadores.nearLabel = label
      indicadores.atSite = site
      indicadores.nearToken = tok
      indicadores.nearPet = pet
      renderHUD()
    }
  }
  function registrar() {
    lugaresDaIlha.cenario.atualizar()
    lugaresDaIlha.recantos.atualizar()
    if (save()) void perfil.confirmar()
    renderHUD()
  }
  function pegarPagina(j: number) {
    descobertas.pagina = j
    if (!livro.paginas.includes(j)) livro.paginas.push(j)
    descobertas.paginaPerto = -1
    registrar()
    modal('pagina')
  }
  function detectarSalto(i: number) {
    const { p, plataformas } = lugaresDaIlha.recantos.pistas[i]!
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
    if (pista === descobertas.emPista && descobertas.plataforma === j) return false
    descobertas.emPista = pista
    descobertas.plataforma = j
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
    if (atividade.mission || atividade.running) return false
    if (
      atividade.ride?.tipoParque &&
      ['irHorta', 'irMesa', 'irFoto', 'irSaltos', 'pistaPagina', 'missaoCapi'].includes(id)
    )
      desembarcar()
    if (id === 'caminho') modal('caminho')
    else if (id === 'verTrilha' && ponteAberta(g)) visit(1, 7)
    else if (id === 'horta' && indicadores.atSite === '0:3') modal('horta')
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
      descobertas.pagina = +v
      modal('pagina')
    } else if (id === 'achar' && descobertas.paginaPerto >= 0) pegarPagina(descobertas.paginaPerto)
    else if (
      (plantas.some((planta) => planta === id) || id === 'regar' || id === 'colher') &&
      indicadores.atSite === '0:3'
    ) {
      const especie = livro.canteiros[+v]?.planta
      let resultado = cultivar(livro, +v, id)
      if (resultado && especie && id === 'colher' && rotina.cuidados.diversao > 20) {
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
      descobertas.recado = ''
      descobertas.dica = false
      if (id === 'reconvidar') {
        delete livro.convidados
        save()
      }
      modal('convites')
    } else if (id === 'ajudaFila') {
      descobertas.dica = true
      modal('convites', 'chamar:' + convites[faixa].ordem[filaDeConvidados(livro, faixa).length])
    } else if (id === 'chamar' && ponteAberta(g)) {
      descobertas.dica = false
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
      descobertas.recado = ok
        ? 'Convite entregue! Quem vem depois?'
        : 'Tente outro bicho. Seus acertos continuam na fila.'
      modal(
        'convites',
        'chamar:' +
          (ok ? animal.findIndex((_, i) => !filaDeConvidados(livro, faixa).includes(i)) : +v),
      )
    } else if (
      id === 'festejar' &&
      indicadores.atSite === '1:10' &&
      tarefa(g, livro, faixa) === 'mesa'
    ) {
      livro.piquenique = true
      registrar()
      modal('festa')
    } else if (id === 'fimPomar') {
      indicadores.challenge = 0
      atualizarPomar()
      proximity(true)
    } else if (id === 'irMaca' && indicadores.challenge && macas[g.fruit]) {
      const alvo = macas[g.fruit]!.position
      routeTo(alvo.x, alvo.z)
    } else if (id === 'sairPista' && descobertas.emPista >= 0) {
      visit(descobertas.emPista, descobertas.emPista ? 9 : 4)
    } else if (
      (id === 'retomarPista' || id === 'repetirPista') &&
      descobertas.emPista >= 0 &&
      !mov.salto
    ) {
      const i = descobertas.emPista
      if (id === 'repetirPista') livro.saltos[i] = 0
      const t = lugaresDaIlha.recantos.pistas[i]!.plataformas[livro.saltos[i]!]
      if (!t) return true
      place(t.x, t.z)
      user.y = t.y + 0.04
      user.angle = PI
      visao.pitch = 0.54
      visao.zoom = 7.5
      proximity(true)
      registrar()
    } else if (
      id === 'saltar' &&
      descobertas.emPista >= 0 &&
      !mov.salto &&
      mov.onGround &&
      descobertas.plataforma === livro.saltos[descobertas.emPista]
    ) {
      const destino =
        lugaresDaIlha.recantos.pistas[descobertas.emPista]!.plataformas[descobertas.plataforma + 1]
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
    if (editor.editing || editor.visitandoObra || lugaresDaIlha.projetos?.ocupado) return
    visao.camDirty = true
    return atualizarPainel({
      container,
      band,
      island,
      atSite: indicadores.atSite,
      $,
      ico,
      proposta,
      mission: atividade.mission,
      nearLabel: indicadores.nearLabel,
      b,
      g,
      livre,
      cuidados: rotina.cuidados,
      ritmo: rotina.ritmo,
      opts,
      correr,
      naTorre: atividade.naTorre,
      ride: atividade.ride,
      molhado: mov.molhado,
      go,
      missionUI,
      nadando: mov.nadando,
      user,
      emPista: descobertas.emPista,
      livro,
      plataforma: descobertas.plataforma,
      salto: mov.salto,
      paginaPerto: descobertas.paginaPerto,
      lembrancaPerto: descobertas.lembrancaPerto,
      sinais,
      nearPet: indicadores.nearPet,
      localSinal: descobertas.localSinal,
      roteiro,
      challenge: indicadores.challenge,
      frutaPerto: indicadores.frutaPerto,
      faixa,
      nearToken: indicadores.nearToken,
      localAtual: indicadores.localAtual,
      painelLocal: lugaresDaIlha.visitaParque.painelLocal,
      destinos,
      quiet: indicadores.quiet,
      uso: rotina.uso,
      buildings,
      raw,
    })
  }
  function modal(id: string, foco?: string | null, indice?: number) {
    mostrarDialogo({
      b,
      ico,
      projetos: lugaresDaIlha.projetos,
      id,
      indice,
      roteiro,
      lembrancaPerto: descobertas.lembrancaPerto,
      localSinal: descobertas.localSinal,
      g,
      livro,
      faixa,
      go,
      recado: descobertas.recado,
      pagina: descobertas.pagina,
      dica: descobertas.dica,
      cuidados: rotina.cuidados,
      island,
      pertoDaCasa,
      menuLocal: lugaresDaIlha.visitaParque.menuLocal,
      activeMap: comandos.activeMap,
      mission: atividade.mission,
      ride: atividade.ride,
      atSite: indicadores.atSite,
      sinais,
      hunting: indicadores.hunting,
      opts,
      efeitos,
      perfis,
      qualidade: ciclo.qualidade,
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
    comandos.joy = [0, 0]
    if (id === 'map') drawMap()
  }
  function drawMap() {
    return desenharAtlas({
      $,
      activeMap: comandos.activeMap,
      geo,
      mapImages,
      atSite: indicadores.atSite,
      mission: atividade.mission,
      island,
      user,
      offset,
      g,
      click,
    })
  }
  function click(chave: string, valor?: string) {
    const acao = acaoLocal(chave, valor, {
      ilha: comandos.activeMap,
      distritos: sites,
      animais: animal.length,
      pistas: lugares.length,
    })
    if (acao) return encaminhar(acao, executarAcao)
  }
  const executarAcao = criarDespacho({
    edicao: receptorDoEditor(editor, mov, dlg, el, toast, () => {
      visao.camDirty = true
    }),
    cuidados(id, v) {
      if (rotina.uso) {
        if (rotina.uso.id === 'pot' && id.startsWith('vaso-')) return cultivarEmCasa(id, v)
        if (['levantar', 'pause', 'help'].includes(id)) {
          if (rotina.uso.id === 'pot') buildings[island()]!.vasos.animar(ciclo.time, null, true)
          const casa = rotina.uso.id != null
          rotina.uso = null
          if (casa && !atividade.naTorre && !mov.molhado) safeLanding()
          if (visao.frutaNaMesa) visao.frutaNaMesa.visible = false
          save()
          proximity(true)
          if (id !== 'levantar') modal(id)
        }
        return
      }
      if (livre()) {
        if (id === 'cuidados' || (id === 'speed' && rotina.cuidados.fome <= 20))
          return modal('cuidados')
        if (id === 'irCasa') {
          levar(lotX + 2.5, lotZ(island()) + 3)
          return modal('cuidados')
        }
        if (id === 'descansoLivre' || id === 'dancaLivre') {
          if (!mov.onGround) return toast('Espere chegar ao chão.')
          mov.goal = null
          entradas.limpar()
          comandos.joy = [0, 0]
          mov.tapJump = false
          mov.velocity = { x: 0, z: 0 }
          rotina.uso = {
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
          rotina.cuidados = lanche(rotina.cuidados)
          save()
          renderHUD()
          return toast('Fruta da mochila · alimentação ' + Math.round(rotina.cuidados.fome) + '%')
        }
        if (id === 'speed' && rotina.ritmo.pausa)
          return toast('Respire um pouco. A corrida já vai voltar.')
      }
      return continuar
    },
    projetos(id, v) {
      if (!atividade.ride && !atividade.mission && lugaresDaIlha.projetos?.acao(id, v)) return
      if (
        atividade.ride?.tipoParque &&
        ((id === 'place' && (!comandos.activeMap || ponteAberta(g))) ||
          (id === 'animal' && ponteAberta(g) && !fotos[Number(v)]) ||
          (id === 'build' && !perfil.somenteLeitura))
      )
        desembarcar()
      if (
        id === 'voar' &&
        !atividade.ride &&
        !atividade.mission &&
        sinais.bandeira &&
        ponteAberta(g) &&
        indicadores.atSite === '0:8'
      ) {
        remember()
        atividade.ride = { type: 'voo', t: ciclo.time, parada: 0 }
        irAoMiranteAereo()
        return
      }
      if (atividade.ride?.type === 'voo' && id === 'proximaVista') {
        atividade.ride.parada = (atividade.ride.parada + 1) % lugares.length
        irAoMiranteAereo()
        return
      }
      if (
        id === 'seguirBicho' &&
        !atividade.ride &&
        !atividade.mission &&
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
        !atividade.mission &&
        !atividade.ride &&
        !atividade.running &&
        roteiro.acao(id, v, descobertas.localSinal, descobertas.lembrancaPerto, indicadores.atSite)
      ) {
        if (!dlg.open && localDoTeclado && ['rodar', 'dicaSinal'].includes(id)) {
          restaurarFoco($('#dial'), localDoTeclado)
        }
        return
      }
      if (acaoDaJornada(id, v)) return
      if (lugaresDaIlha.visitaParque.acaoLocal(id, v ?? '')) return
      return continuar
    },
    apoios(id, v) {
      if (id === 'mapTab') {
        comandos.activeMap = Number(v)
        modal('map')
        return
      }
      if (id === 'map') comandos.activeMap = atividade.mission ? 0 : island()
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
        ciclo.qualidade = (ciclo.qualidade + 1) % perfis.length
        visao.renderer.setPixelRatio(limite())
        ciclo.ajustar = controleVisual(ciclo.qualidade, meta)
        resize()
        modal('help')
        return
      }
      if (id === 'reduce') {
        opts.reduce = !opts.reduce
        if (atividade.ride?.atracao && opts.reduce) atividade.ride.lento = true
        if (opts.reduce && atividade.ride?.type === 'sail') {
          atividade.ride.camera = 0
          atividade.ride.altura = 5.4
        }
        if (atividade.ride?.atracao) renderHUD()
        save()
        modal('help')
        return
      }
      if (id === 'unstick') {
        indicadores.challenge = 0
        visit(island(), island() ? 7 : 1)
        return
      }
      if (id === 'hunt') {
        indicadores.hunting = !indicadores.hunting
        return
      }
      if (id === 'center') {
        visao.pitch = 0.28
        mov.yaw = 0
        visao.zoom = 10
        visao.camDirty = true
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
      if (id === 'animal' && atividade.mission) {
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
        if (atividade.ride) {
          click('exitride')
          if (atividade.ride) click('exitride')
        }
        indicadores.quiet = g.free = id === 'explore'
        if (atividade.mission && indicadores.quiet) {
          atividade.running = null
          atividade.mission = false
          place(-4.8, 46.4, -0.62)
          puzzleSigns()
          $('#view').classList.remove('grayscale')
        }
        if (!indicadores.quiet && !atividade.mission && g.phase === 6) modal('caminho')
        if (!indicadores.quiet && !atividade.mission && g.phase < 6) {
          indicadores.challenge = 0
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
        if (comandos.activeMap && !ponteAberta(g)) return
        // Ao escolher outro destino, encerra o deslocamento antes de visitar.
        if (atividade.ride?.type === 'cross' || atividade.ride?.type === 'sail') click('exitride')
        if (atividade.running || atividade.ride) return toast('Termine o passeio primeiro.')
        const anterior = indicadores.challenge
        const emMissao = atividade.mission
        indicadores.challenge = 0
        if (!visit(comandos.activeMap, Number(v))) {
          indicadores.challenge = anterior
          return
        }
        if (emMissao) $('#view').classList.remove('grayscale')
        puzzleSigns()
        return
      }
      if (id === 'build') {
        if (perfil.somenteLeitura) return toast('Construção indisponível em modo de leitura.')
        if (atividade.mission || atividade.ride)
          return toast('Termine o passeio ou volte à sua ilha pelo mapa.')
        indicadores.challenge = 0
        editor.startBuild()
        return
      }
      if (id === 'quest') {
        if (indicadores.quiet) {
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
      if (atividade.ride?.type === 'sail' && (id === 'remar' || id === 'guiar')) {
        atividade.ride.guiado = id === 'guiar'
        atividade.ride.vel = 0
        entradas.limpar()
        comandos.joy = [0, 0]
        renderHUD()
        return
      }
      if (
        id === 'nadar' &&
        !atividade.ride &&
        !atividade.mission &&
        destinos.includes(indicadores.atSite)
      ) {
        const tipo = destinos.indexOf(indicadores.atSite)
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
      if (id === 'exitride' && atividade.ride?.tipoParque) return desembarcar()
      if (id === 'exitride' && atividade.ride) {
        const anterior = atividade.ride,
          { type } = anterior
        atividade.ride = null
        if (type === 'voo') {
          visit(anterior.parada >> 1, 13 + (anterior.parada % 2))
          return
        }
        if (type === 'bridge') {
          trilha.started = -50
          for (const o of trilha.spans) o.visible = true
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
      if (id === 'collect' && indicadores.nearToken >= 0) {
        g.found.push(indicadores.nearToken)
        toast('Baú encontrado! ' + g.found.length + ' de 20.')
        syncExtra()
        save()
        proximity(true)
        return
      }
      if (id === 'photo' && indicadores.nearPet >= 0 && !ciclo.snapshot) {
        const n = indicadores.nearPet,
          pet = visao.pals[n]!,
          owner = g
        const foto = chegar(pet.x + 0.55, pet.z + 4, 4)
        if (!foto) return
        place(foto.x, foto.z, 0)
        visao.pitch = 0.14
        visao.zoom = 5.5
        ciclo.snapshot = () => {
          if (g !== owner || editor.editing || atividade.mission || atividade.ride) return
          const c = document.createElement('canvas')
          c.width = 440
          c.height = 248
          const ctx = pincel2D(c),
            v = visao.renderer.domElement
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
      if (atividade.mission) missionAction(id, v)
    },
  })
  ouvir(raiz, 'click', (e) => {
    if (perfil.pausa()) return
    acionarBotao(e.target, click)
  })
  function loadProfile() {
    atividade.naTorre = false
    lugaresDaIlha.parque.zerar()
    indicadores.hunting = false
    indicadores.quiet = !!g.free
    indicadores.challenge = 0
    atividade.ride = null
    atividade.running = null
    indicadores.feedback = ''
    atividade.mission = !indicadores.quiet && g.phase === 3
    $('#view').classList.remove('grayscale')
    puzzleSigns()
    trilha.started = -50
    buildHouse(0)
    buildHouse(1)
    syncExtra()
    atualizarPomar()
    if (atividade.mission) place(10, -671)
    else if (g.pos) place(...g.pos)
    else place(-4.8, 46.4, -0.62)
    if (!atividade.mission) safeLanding()
    proximity(true)
  }

  const executarEntrada = receptorDeEntrada({
    botao: click,
    interagir: () => raiz.querySelector<HTMLElement>('#dial button:not(:disabled)')?.click(),
    camera(tecla) {
      if (!editor.vista.acao(tecla)) return false
      visao.camDirty = true
      editor.ghost.visible = false
      return true
    },
    andar(tecla) {
      mov.goal = null
      entradas.receber(tecla, true)
    },
    pular() {
      if (
        atividade.naTorre ||
        mov.salto ||
        mov.molhado ||
        atividade.ride ||
        !modos[modoAtual()].andar
      )
        return false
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
    const toque = ligarPonteiros({
      $,
      editor,
      mov,
      projetos: lugaresDaIlha.projetos,
      pausa: () => perfil.pausa(),
      emMissao: () => atividade.mission,
      emViagem: () => !!atividade.ride,
      girar: (p) => {
        visao.pitch = p
      },
      inclinacao: () => visao.pitch,
      aproximar: (delta) => {
        visao.zoom = clamp(visao.zoom + delta, 4.7, 30)
      },
      invalidar: () => {
        visao.camDirty = true
      },
      mover: (x, z) => {
        comandos.joy = [x, z]
      },
      tocar(e) {
        if (atividade.mission) {
          if (!band && !atividade.running)
            missionAction(
              'go',
              e.clientX < (sidePuzzle() ? $('#dial').offsetLeft : innerWidth) / 2 ? 'l' : 'r',
            )
          return
        }
        if (rotina.uso) return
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
            if (!acessoMovel(R, colisao.world, colisao.body, user, toque.point))
              return toast('Chegue mais perto do móvel pelo lado livre.')
            return usarMovel(j)
          }
        }
        pointWalk()
      },
    })
    comandos.cancelarPonteiro = toque.cancelar
    ouvir(window, 'keydown', (e) => {
      if (perfil.pausa()) return
      if (dlg.open || !ciclo.loaded || e.ctrlKey || e.metaKey || e.altKey) return
      const evento = interpretar(e.key.toLowerCase(), e.repeat, {
        modo: modoAtual(),
        passeio: atividade.ride,
        sinal: $('#dial').classList.contains('sinal'),
        foco: !!raiz.activeElement?.matches('button'),
        torre: atividade.naTorre,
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
      comandos.cancelarPonteiro?.()
      mov.goal = null
      mov.tapJump = false
      toque.soltarJoystick()
      visao.camDirty = true
    }
    observarContexto(visao.renderer.domElement, signal, {
      perder() {
        ciclo.perdido = true
        // Retire os vínculos da geração anterior enquanto o contexto ainda
        // está perdido. Geometrias e imagens na CPU permanecem para reenvio.
        liberarCena(scene, files, 'contexto-perdido')
        // Os mapas da água são uniforms de shader, fora dos materiais padrão.
        visao.aguas?.soltar()
        visao.sun.shadow.dispose()
        visao.sun.shadow.map = null
        // A tabela de iluminação do Three pertence ao renderizador. Liberar
        // também essa geração antes de o navegador restaurar o mesmo canvas.
        visao.renderer.dispose()
        soltar()
        sincronizar()
        toast('A imagem foi pausada. Recuperando a cena…')
      },
      restaurar() {
        visao.renderer = criarRenderizador($('#view'), limite())
        ciclo.perdido = false
        ciclo.painel?.restaurar(visao.renderer)
        sincronizar()
        visao.renderer.shadowMap.needsUpdate = true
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
    if (editor.visitandoObra || lugaresDaIlha.projetos?.ocupado) return
    if (
      ciclo.loaded &&
      !editor.editing &&
      !atividade.mission &&
      !atividade.ride &&
      !atividade.naTorre &&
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
      joy: comandos.joy,
      controle,
      user,
      toast,
      correr,
      naTorre: atividade.naTorre,
      controller: colisao.controller,
      body: colisao.body,
      parque: lugaresDaIlha.parque,
      apoio,
      bz,
      ez,
      permitido,
      time: ciclo.time,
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
  function iniciar(
    carga: Awaited<ReturnType<typeof carregarAcervo>>,
    lumi: Awaited<ReturnType<typeof carregarLumis>>,
    diagnostico?: typeof import('../inspecao'),
  ) {
    if (signal.aborted) return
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
      pals: visao.pals,
      solid,
      solids: colisao.solids,
      shadows,
      mapImages,
      mesh,
      ground: visao.ground,
      world: colisao.world,
    }
    montarIlha(0, recursosIlha)
    ;({ trunk: trilha.trunk, alternate: trilha.alternate } = montarIlha(1, recursosIlha))
    lugaresDaIlha.parque = construirParque({ scene, land, solid, baloes: files.baloes!.frames[0]! })
    lugaresDaIlha.parque.abrir(!!g.castelo, g.castelo === 2)
    lugaresDaIlha.visitaParque = abrirVisita({
      mundo: {
        user,
        mov,
        entradas,
        parque: lugaresDaIlha.parque,
        world: colisao.world,
        levar,
        proximity,
        visit,
        remember,
      },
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
          visao.zoom = z
          visao.pitch = p
        },
      },
      perfil,
      g,
      faixa,
      opts,
      ler: () => ({
        cuidados: rotina.cuidados,
        time: ciclo.time,
        ride: atividade.ride,
        mission: atividade.mission,
        running: atividade.running,
        localAtual: indicadores.localAtual,
        naTorre: atividade.naTorre,
        acaoParque: indicadores.acaoParque,
      }),
      trocarPasseio: (r) => {
        atividade.ride = r
        comandos.joy = [0, 0]
        sincronizar()
      },
      encerrarDesafio: () => {
        indicadores.challenge = 0
      },
      save,
    })
    initExtra()
    lugaresDaIlha.projetos = abrirSegundoMapa({
      navegante,
      lumi,
      perfil,
      parque: lugaresDaIlha.parque,
      scene,
      land,
      shape,
      cube,
      solid,
      world: colisao.world,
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
        if (qual === 'escada' && atividade.naTorre) {
          place(102, -108, PI)
          atividade.naTorre = true
          user.y = lugaresDaIlha.parque.piso + 9.06
          visao.pitch = 0.33
          proximity(true)
          return
        }
        const sala = salas[qual]
        if (!sala) return
        const [, x, z] = sala
        levar(x, z)
      },
      invalidar() {
        visao.camDirty = true
      },
      foto(n) {
        ciclo.snapshot = () => {
          if (!lugaresDaIlha.projetos.ocupado) return
          const c = document.createElement('canvas'),
            v = visao.renderer.domElement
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
        comandos.joy = [0, 0]
        comandos.cancelarPonteiro?.()
        mov.goal = mov.salto = null
        mov.tapJump = false
        mov.velocity = { x: 0, z: 0 }
        visao.camDirty = true
      },
      retomar() {
        safeLanding()
        proximity(true)
        remember()
      },
      atualizarHorta() {
        lugaresDaIlha.recantos.atualizar()
      },
      guiar(p, como, vento = 0) {
        if (como === 'inicio') {
          user.y = p.y + 0.04
          visao.pitch = 0.52
          visao.zoom = 8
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
    ciclo.painel = diagnostico?.inspecao({
      meta,
      origemCarga,
      batch,
      solids: colisao.solids,
      visibilidade,
      scene,
      world: colisao.world,
      renderer: visao.renderer,
      container,
      signal,
      controller: colisao.controller,
      body: colisao.body,
      sim,
      faixa,
      carga: { ...carga, montagem: performance.now() - montagem },
    })
    ciclo.loaded = true
    $('#load').remove()
    ciclo.frame = requestAnimationFrame(tick)
  }
  function resize() {
    const w = innerWidth,
      h = max(1, innerHeight - $('#bar').offsetHeight)
    visao.alturaDaCena = h
    visao.renderer.setSize(w, h, false)
    cam.aspect = w / h
    cam.updateProjectionMatrix()
    visao.camDirty = true
    container.style.setProperty('--dh', $('#dial').offsetHeight + 'px')
  }
  // O desenho pode dormir. O avanço da atividade e o consumo de comandos
  // ocorrem antes de decidir se há uma imagem nova a apresentar.
  function modoAtual() {
    return modoAventura(
      rotina.uso,
      editor.editing,
      atividade.mission,
      atividade.ride,
      lugaresDaIlha.projetos,
      mov.nadando,
    )
  }
  const passoDaAventura = criarPasso({
    consumir: () => entradas.consumir(),
    avancar: (dt) => (ciclo.time += dt),
    somenteLeitura: perfil.somenteLeitura,
    atualizarCuidados,
    viagem: () => atividade.ride,
    navegar(ride, dt, time) {
      const inicio = ciclo.painel ? performance.now() : 0
      lugaresDaIlha.canoa.simular({
        u: user,
        ride,
        t: time,
        dt,
        reduzir: opts.reduce,
        io,
        joy: [comandos.joy[0] + controle.x, comandos.joy[1] + controle.z],
        aviso: toast,
      })
      ciclo.painel?.medirFisica(inicio)
    },
    prepararPisos: () => lugaresDaIlha.projetos.prepararPisos(),
    podeAndar: () => modos[modoAtual()].andar,
    integrar,
    simularProjetos: (dt) => lugaresDaIlha.projetos.simular(user, dt, mov.onGround),
    simularMissao,
    jogador: user,
    inicio: bz,
    fim: ez,
    terreno: terrain,
    reduzir: () => opts.reduce,
    concluirTravessia,
    chegarNaTorre,
    desembarcar,
  })
  const desenhar = cadenciaDeDesenho()
  function tick(t: number) {
    if (!visao.personalizado) return
    ciclo.frame = requestAnimationFrame(tick)
    if (ciclo.perdido || ciclo.painel?.parado) return
    if (perfil.pausa()) {
      if (dlg.open) dlg.close()
      entradas.limpar()
      mov.goal = null
      comandos.joy = [0, 0]
      mov.tapJump = false
      sincronizar()
      return
    }
    if (dlg.open || document.hidden) {
      entradas.limpar()
      mov.tapJump = false
      comandos.joy = [0, 0]
      sincronizar()
      return
    }
    const intervalo = sim.quadro(t),
      dt = ciclo.painel ? ciclo.painel.tempo(intervalo) : intervalo
    ciclo.painel?.iniciar(sim.intervalo)
    let pad: Gamepad | null | undefined
    if (document.hasFocus() && modos[modoAtual()].controle) {
      try {
        pad = navigator.getGamepads?.()[0]
      } catch {}
    }
    controle.atualizar(pad)
    if (controle.acao) {
      executarEntrada(atividade.ride ? { tipo: 'botao', id: 'exitride' } : { tipo: 'interagir' })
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
      ciclo.time - mov.trocaAgua < 0.6 ||
      (!mov.onGround && !mov.nadando) ||
      hypot(mov.velocity.x, mov.velocity.z) > 0.005 ||
      comandos.joy[0] ||
      comandos.joy[1]
    const redraw =
      ciclo.painel?.redesenhar() ||
      visao.camDirty ||
      rotina.uso ||
      moving ||
      atividade.running ||
      atividade.ride ||
      (lugaresDaIlha.projetos?.animar && !opts.reduce) ||
      lugaresDaIlha.projetos?.transicao ||
      (g.phase === 5 && ciclo.time - trilha.started < 9) ||
      ciclo.snapshot

    ciclo.alpha = sim.avancar(dt, passoDaAventura)
    if (ciclo.painel?.semCena) return
    const podeMover = modos[modoAtual()].andar
    if (!podeMover) {
      pose.reset()
      apoio.reset()
    }
    const animar =
      !opts.reduce &&
      !editor.editing &&
      (mov.molhado ||
        destinos.includes(indicadores.atSite) ||
        hypot(user.x - 94, user.z - 43) < 31 ||
        user.y < 3 ||
        hypot(user.x, user.z - offset(island())) > 170 ||
        (descobertas.localSinal >= 0 && sinais.acesos.includes(descobertas.localSinal)) ||
        (indicadores.atSite === '0:8' && sinais.bandeira) ||
        lugaresDaIlha.projetos?.pertoDeCena)
    if (
      !desenhar(
        t,
        Boolean(redraw || indicadores.challenge),
        editor.editing || opts.reduce,
        Boolean(animar),
      )
    ) {
      ciclo.painel?.repouso()
      return
    }
    if (
      (moving || atividade.ride || atividade.running || mov.nadando) &&
      !editor.editing &&
      !ciclo.snapshot &&
      dt
    ) {
      const escala = ciclo.ajustar.atualizar(
        sim.intervalo,
        visao.renderer.getPixelRatio(),
        limite(),
      )
      if (escala !== visao.renderer.getPixelRatio()) {
        visao.renderer.setPixelRatio(escala)
        resize()
      }
    }
    if (podeMover) {
      if (!editor.visitandoObra && !lugaresDaIlha.projetos?.ocupado) proximity()
      if (ciclo.time - comandos.updated > 1) {
        if (ciclo.time - ciclo.ultimaPosicao > 6) {
          remember()
          ciclo.ultimaPosicao = ciclo.time
        }
        comandos.updated = ciclo.time
      }
    }
    lugaresDaIlha.projetos.proximidade(
      user,
      !rotina.uso &&
        !atividade.ride &&
        !atividade.mission &&
        !editor.editing &&
        !editor.visitandoObra &&
        !mov.molhado &&
        !indicadores.challenge,
      indicadores.atSite,
      indicadores.localAtual,
      atividade.naTorre,
    )
    lugaresDaIlha.projetos.apresentar(user, ciclo.time)
    for (const casa of buildings)
      for (const [o, dir] of casa.giram)
        o.rotation.y =
          (dir * PI) / 2 + (opts.reduce || editor.editing ? 0 : sin(ciclo.time * 1.6) * 0.68)
    lugaresDaIlha.recantos.mostrar(user.x, user.z, lugaresDaIlha.projetos.aerea)
    lugaresDaIlha.cenario.mostrar(user, ciclo.time, opts.reduce, lugaresDaIlha.projetos.aerea)
    trilha.apresentarMissao(
      atividade.mission,
      g.phase >= 4 || ponteAberta(g),
      atividade.running,
      ciclo.time,
      opts.reduce,
    )
    if (ponteAberta(g) && ciclo.time - trilha.started < 10) {
      const phase = A.estadoDaPonte(true, trilha.started, ciclo.time)
      trilha.spans.forEach((o, j) => {
        o.visible =
          opts.reduce ||
          phase === 'aberta' ||
          j < (trilha.spans.length * (ciclo.time - trilha.started)) / 8
      })
    }
    let u =
        atividade.ride ||
        editor.editing ||
        atividade.mission ||
        rotina.uso ||
        lugaresDaIlha.projetos.ocupado
          ? user
          : pose.ler(user, ciclo.alpha),
      visibleCam: T.Camera = cam
    visao.hero.visible = !editor.editing
    visao.hero.position.set(u.x, u.y, u.z)
    visao.hero.rotation.set(0, u.angle, 0, 'YXZ')
    if (!atividade.ride && !atividade.naTorre && u.x > 97 && u.x < 127 && u.z < -89 && u.z > -115) {
      visao.hero.position.y +=
        smooth(min(u.x - 97, 127 - u.x, -89 - u.z, u.z + 115) * 3) *
        (0.09 + 0.07 * smooth((2.55 - abs(u.x - 112)) * 3))
    }
    if (
      atividade.ride?.type !== 'cross' &&
      atividade.ride?.type !== 'pulo' &&
      atividade.ride?.type !== 'toboga'
    )
      stepAnim(
        visao.hero,
        !atividade.ride && !rotina.uso && !editor.editing && !atividade.mission && ciclo.deslocando,
      )
    // Corrige a altura dos ombros sem deslocar a cápsula que colide com o leito.
    if (!atividade.ride && !editor.editing && !atividade.mission)
      visao.hero.position.y += visao.personalizado.flutuacao()
    visao.shadow.position.set(
      u.x,
      descobertas.plataforma >= 0 && descobertas.emPista >= 0
        ? lugaresDaIlha.recantos.pistas[descobertas.emPista]!.plataformas[descobertas.plataforma]!
            .y + 0.03
        : u.y > 3.5 && sobrePassarela(u.x, u.z)
          ? rio.altura + 0.035
          : terrain(u.x, u.z) + 0.093,
      u.z,
    )
    const i = island(),
      inHome = buildings[i]!.plan.dentro.has(A.chaveDaCelula(A.celulaEm(u.x - lotX, u.z - lotZ(i))))
    let rumoBau: number | undefined, distanciaBau: number | undefined
    if (
      indicadores.hunting &&
      !editor.editing &&
      !atividade.mission &&
      !atividade.ride &&
      indicadores.nearToken < 0 &&
      !(u.z < bz && u.z > ez)
    ) {
      let dst = Infinity,
        heading = 0
      for (const [indice, t] of trilha.tokens.entries()) {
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
        indicadores.hunting = false
        toast('Você já encontrou todos os baús desta ilha!')
      } else {
        rumoBau = heading
        distanciaBau = dst
      }
    }
    marcacao.bussola(rumoBau, distanciaBau)
    if (visao.beacon)
      visao.beacon.visible = !!mov.goal && !atividade.mission && !atividade.ride && !editor.editing
    const dentroCastelo = !atividade.ride && u.x > 96 && u.x < 128 && u.z < -87 && u.z > -117
    lugaresDaIlha.parque.mostrar(
      lugaresDaIlha.projetos.visitanteCastelo ?? u,
      atividade.naTorre || atividade.ride?.type === 'escada',
      lugaresDaIlha.projetos.aerea,
    )
    enquadrar({
      dentroCastelo,
      naTorre: atividade.naTorre,
      inHome,
      zoom: visao.zoom,
      cam,
      pitch: visao.pitch,
      nadando: mov.nadando,
      localAtual: indicadores.localAtual,
      u,
      yaw: mov.yaw,
      land,
      ride: atividade.ride,
      mission: atividade.mission,
      editing: editor.editing,
      terrain,
      mix,
      molhado: mov.molhado,
      aguas: visao.aguas,
      localSinal: descobertas.localSinal,
      offset,
      smooth,
      projetos: lugaresDaIlha.projetos,
      uso: rotina.uso,
      braco: colisao.braco,
      dt,
      lotX,
      lotZ,
      i,
      buildings,
      time: ciclo.time,
    })
    if (atividade.mission) {
      const w = innerWidth,
        h = visao.renderer.domElement.clientHeight,
        top = 8,
        side = sidePuzzle(),
        pane = side ? $('#dial').offsetLeft - 8 : w,
        base = side ? h - 8 : $('#dial').getBoundingClientRect().top - $('#bar').offsetHeight - 12
      const sc = min(pane / 28, max(100, base - top) / 33),
        mid = (top + base) / 2
      Object.assign(visao.questCam, {
        left: -pane / 2 / sc,
        right: (w - pane / 2) / sc,
        top: mid / sc,
        bottom: (mid - h) / sc,
      })
      visao.questCam.position.set(10, 69, -649)
      visao.questCam.lookAt(10, 19, -692)
      visao.questCam.updateProjectionMatrix()
      visao.questCam.updateMatrixWorld()
      visibleCam = visao.questCam
      visao.hero.rotation.y = PI
    }
    lugaresDaIlha.canoa.casco.visible = atividade.ride?.type === 'sail'
    visao.shadow.visible = !editor.editing && !atividade.ride && !atividade.naTorre && !mov.molhado
    if (!atividade.mission) trilha.trail.visible = !editor.editing && island() === 1
    else trilha.trail.visible = true
    if (atividade.ride) {
      const f = atividade.ride.type === 'voo' ? ciclo.time - atividade.ride.t : 0
      if (atividade.ride?.type === 'voo') {
        lugaresDaIlha.cenario.voar(cam, visao.hero, u, f, opts.reduce)
      }
      if (atividade.ride?.type === 'bridge') {
        cam.position.set(-24, 29, bz + 13)
        cam.lookAt(0, 4, bz - 43)
      }
      if (atividade.ride?.type === 'cross') {
        visao.hero.rotation.y = PI
        stepAnim(visao.hero, true)
        cam.position.set(0, 10 + u.y, u.z + 17)
        cam.lookAt(0, u.y, u.z - 5)
      }
      if (atividade.ride.tipoParque) quadroLocal()
      if (atividade.ride?.type === 'sail')
        lugaresDaIlha.canoa.apresentar({
          u,
          hero: visao.hero,
          cam,
          ride: atividade.ride,
          t: ciclo.time,
          reduzir: opts.reduce,
          maos: visao.personalizado.maos,
        })
      if (atividade.ride?.type === 'night') {
        cam.position.set(-102, land(-102, -636) + 1, -636)
        cam.lookAt(-101, land(-102, -636) + 6, -646)
      }
      if (atividade.ride?.type === 'look') {
        cam.position.set(153, land(153, -630) + 16, -623)
        cam.lookAt(108, 13, -670)
      }
    }
    visao.sky.material.uniformsNeedUpdate = false
    // O crepúsculo acompanha a entrada no vale, inclusive quando se chega a pé.
    const vale = lugares[2]
    const intensidade =
      (!atividade.ride && !atividade.mission && !editor.editing) || atividade.ride?.type === 'voo'
        ? smooth((19 - hypot(u.x - vale.x, u.z - vale.z - offset(1))) / 11)
        : 0
    const night = atividade.ride?.type === 'night' || intensidade > 0.98
    visao.stars.visible = night
    visao.sky.visible = !night
    fundoDaCena.set(night ? 0x182954 : 0x91deff)
    visao.sun.intensity = atividade.ride?.type === 'night' ? 0.32 : mix(2.28, 0.55, intensidade)
    nevoa.color.set(night ? 0x213458 : 0xbeeafa)
    ambiente.intensity = mix(1.54, 0.8, intensidade)
    if (
      atividade.ride?.type !== 'barco' &&
      !(lugaresDaIlha.projetos.ocupado && !lugaresDaIlha.projetos.correndo)
    )
      lugaresDaIlha.parque.repouso(ciclo.time, opts.reduce)
    visao.aguas.animar({
      aerea: lugaresDaIlha.projetos.aerea,
      gotas: ciclo.ajustar.custo.gotas,
      u,
      t: ciclo.time,
      reduzir: opts.reduce,
      noite: night,
      molhado: mov.molhado,
      barco: atividade.ride?.type === 'sail',
      velocidade:
        atividade.ride?.type === 'sail'
          ? atividade.ride.vel
          : hypot(mov.velocity.x, mov.velocity.z),
    })
    for (const a of trilha.tokens) {
      a.j.rotation.y = ciclo.time
      a.j.position.y = a.o.position.y + 2 + 0.17 * sin(2 * ciclo.time)
    }
    const panoramica =
      atividade.ride?.type === 'mirante' || (atividade.ride?.atracao && opts.reduce)
    nevoa.density = panoramica
      ? 0.0018
      : editor.editing
        ? 0.0019
        : atividade.mission
          ? 0.0046
          : 0.0103
    if (editor.editing) visibleCam = editor.editView()
    if (rotina.uso) {
      const { x, y, z, a, jeito } = rotina.uso
      if (!rotina.uso.livre) buildings[i]!.upper.visible = false
      visao.shadow.visible = false
      visao.hero.position.set(x, y, z)
      visao.hero.rotation.y = a + (jeito === 'comer' ? PI : 0)
      if (jeito === 'sentar' && !rotina.uso.livre && rotina.uso.id !== 'parasol')
        visao.personalizado.sentarNaSuperficie()
      const lado =
        a +
        (jeito === 'deitar'
          ? 0.7
          : jeito === 'comer'
            ? 1.23
            : rotina.uso.id === 'bear'
              ? -0.95
              : 0.24)
      const recuo = innerWidth < 500 ? 3.8 : 2.85
      cam.position.set(x + sin(lado) * recuo, y + 3.55, z + cos(lado) * recuo)
      cam.lookAt(x, y + 0.37, z)
      if (rotina.uso.id === 'pot') {
        visao.hero.visible = false
        buildings[i]!.vasos.animar(ciclo.time, rotina.uso, opts.reduce)
        cam.position.set(x + sin(a) * 2.3, y + 4.2, z + cos(a) * 2.3)
        cam.lookAt(x, y + 0.04, z)
      }
    }
    const vistaProjeto = lugaresDaIlha.projetos.camera(innerWidth, visao.alturaDaCena)
    for (const p of visao.pals) p.o.visible = !vistaProjeto
    for (const [j, t] of trilha.tokens.entries())
      t.o.visible = t.j.visible =
        (!vistaProjeto || lugaresDaIlha.projetos.aerea >= 0) && !g.found.includes(j)
    if (vistaProjeto) {
      visibleCam = vistaProjeto
      nevoa.density = lugaresDaIlha.projetos.aerea >= 0 ? 0.00006 : 0.0022
      visao.sky.visible = false
      visao.hero.visible = visao.shadow.visible = false
      lugaresDaIlha.projetos.passageiro(visao.hero)
      const hora = lugaresDaIlha.projetos.horario
      fundoDaCena.set(
        hora === 2
          ? 0x213458
          : lugaresDaIlha.projetos.entardecer || hora === 1
            ? 0xffab89
            : 0x82d9fe,
      )
      if (hora >= 0) {
        nevoa.color.copy(fundoDaCena)
        visao.sun.intensity = [2.28, 1.72, 0.54][hora]!
        ambiente.intensity = hora === 2 ? 1.02 : 1.54
        visao.stars.visible = hora === 2
      }
    }
    // Em telas baixas, reserve a faixa do mapa e a dos controles do passeio.
    const fixa = atividade.ride?.atracao && opts.reduce
    const escala = fixa
      ? clamp((visao.alturaDaCena - 185) / (visao.alturaDaCena * 0.6), 0.48, 1)
      : 1
    if (cam.zoom !== escala) {
      cam.zoom = escala
      cam.updateProjectionMatrix()
    }
    cam.updateMatrixWorld()
    visao.sky.position.copy(visibleCam.position)

    marcacao.passageiro(!!fixa, visao.hero.position, cam, visao.alturaDaCena)
    marcacao.destino(
      !atividade.mission &&
        !editor.editing &&
        !atividade.ride &&
        !indicadores.quiet &&
        !indicadores.localAtual &&
        g.phase < 2 &&
        indicadores.atSite !== '0:1' &&
        indicadores.nearToken < 0,
      cam,
    )
    if (
      visao.camDirty ||
      visibilidade.distancia(user) > 1.6 ||
      ((moving || atividade.ride?.tipoParque) && t - visao.lastShadow > ciclo.ajustar.custo.sombra)
    ) {
      const texel = 52 / visao.sun.shadow.mapSize.x
      const sx = Math.round(u.x / texel) * texel,
        sz = Math.round(u.z / texel) * texel
      const sy = Math.round(u.y * 4) / 4
      visao.sun.position.set(sx + 23, sy + 37, sz + 18)
      visao.sun.target.position.set(sx, sy, sz)
      visao.renderer.shadowMap.needsUpdate = true
      visao.lastShadow = t
    }
    visibilidade.atualizar(visibleCam, {
      user,
      yaw: mov.yaw,
      editing: editor.editing,
      editI: editor.editI,
      mission: atividade.mission,
      projetos: lugaresDaIlha.projetos,
      qualidade: ciclo.qualidade,
      camDirty: visao.camDirty,
    })
    visao.camDirty = false
    ciclo.painel?.antes(visao.hero, visibleCam, atividade.ride?.type ?? modoAtual())
    visao.renderer.render(scene, visibleCam)
    ciclo.painel?.fim(sim.intervalo)
    if (ciclo.snapshot) {
      ciclo.snapshot()
      ciclo.snapshot = null
    }
  }

  ouvir(window, 'resize', () => {
    if (ciclo.loaded && !ciclo.perdido) resize()
  })
  signal.addEventListener(
    'abort',
    () => {
      cancelAnimationFrame(ciclo.frame)
      clearTimeout(comandos.timer)
      if (dlg.open) dlg.close()
      liberarCena(scene, files)
      visao.sun?.shadow.dispose()
      visao.aguas?.soltar()
      if (!ciclo.perdido) visao.renderer?.dispose()
      colisao.world?.free()
      raiz.replaceChildren()
    },
    { once: true },
  )
  $('#zappy').src = raw.happy
  return {
    files,
    ilha: island(g.pos?.[1]),
    iniciar,
    temAvatar: () => visao.personalizado !== null,
    reserva(avatar: Awaited<ReturnType<typeof vestirReserva>>) {
      if (visao.personalizado || signal.aborted) avatar.soltar()
      else visao.personalizado = avatar
    },
    vestir(avatar: C.Avatar) {
      if (signal.aborted) return
      visao.personalizado?.soltar()
      visao.personalizado = avatar
      if (!visao.hero) return
      visao.hero.removeFromParent()
      visao.hero = avatar.grupo
      visao.hero.visible = !editor.editing
      scene.add(visao.hero)
      visao.camDirty = true
    },
  }
}
