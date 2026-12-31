import * as T from 'three'
import { perfilDoAparelho } from '../../sistemas/qualidade'
import { nivel } from '../aguas'
import { efeitosLocais } from '../apresentacao/audio'
import { instancias } from '../apresentacao/instancias'
import { marcadores } from '../apresentacao/marcadores'
import { cadenciaDeDesenho } from '../apresentacao/quadro'
import { perfisGraficos as perfis } from '../apresentacao/resolucao'
import type { vestirReserva } from '../avatar'
import celebrando from '../celebrating.webp'
import type { Construcao } from '../construcao/casa'
import { montarCasa } from '../construcao/casa'
import { criarEditor } from '../construcao/editor'
import { validacaoDoLote } from '../construcao/validar'
import { apoioMovel, camada, grupo as grupos } from '../contato'
import type * as C from '../contratos'
import { propostas } from '../faixas'
import { teclado } from '../fisica/comandos'
import { criarMovimento, locomover } from '../fisica/locomocao'
import { navegacao } from '../fisica/navegacao'
import feliz from '../happy.webp'
import { historia } from '../historia'
import glyphs from '../icones.json'
import { sites } from '../ilhas/geografia'
import type { Patamar } from '../ilhas/montagem'
import { objetosDaIlha } from '../ilhas/objetos'
import { relevoDasIlhas } from '../ilhas/relevo'
import { sorteio } from '../ilhas/sementes'
import { modoAventura, modos } from '../interacoes'
import { receptorDoEditor } from '../interface/acaoEditor'
import { acaoLocal, encaminhar } from '../interface/acoes'
import { criarDespacho } from '../interface/despacho'
import { acionarBotao, receptorDeEntrada } from '../interface/entrada'
import type { montarTela } from '../interface/tela'
import { abrirLivro, animais as animal, ponteAberta } from '../jornada'
import * as A from '../motor'
import { liberarCena } from '../recursosDaCena'
import type { PerfilAventura } from '../sessao'
import { controleAnalogico, poseVisual, relogio } from '../simulacao'
import { abrirSinais, lugares } from '../sinais'
import { acaoAgua } from './acao-agua'
import { acaoApoios } from './acao-apoios'
import { acaoCuidados } from './acao-cuidados'
import { acaoDescobertas } from './acao-descobertas'
import { acaoDesembarque } from './acao-desembarque'
import { acaoExploracao } from './acao-exploracao'
import { acaoJornada } from './acao-jornada'
import { acaoMissao } from './acao-missao'
import { acaoProjetos } from './acao-projetos'
import { criarAnimarIlhas } from './animar-ilhas'
import { criarOrientarBusca } from './bussola'
import { criarApresentarCorpo } from './corpo-visual'
import { prepararCuidados } from './cuidados'
import { prepararDescobertas } from './descobertas'
import { criarPosicionarCamera } from './enquadramento'
import { prepararEntrada } from './entrada'
import { prepararCena } from './escala-e-cena'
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
import { criarIluminarVale } from './luz-e-agua'
import { abs, cos, hypot, max, min, mix, sin } from './matematica'
import { prepararMissao } from './missao'
import { prepararMontagem } from './montar'
import { prepararCaminhos } from './navegar'
import { prepararPaineis } from './paineis'
import { prepararPasseios } from './passeio'
import { criarPasso } from './passo'
import { gravacaoDaAventura, restaurarProgresso } from './progresso'
import { prepararProximidade } from './proximidade'
import { criarQuadro } from './quadro'
import { criarRenderizar } from './renderizar'
import { prepararRetomada } from './retomada'
import { prepararTrilha } from './trilha'
import { criarAjustarVista } from './vista-local'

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

  function onDeck(x: number, z: number) {
    return ponteAberta(g) && z < bz && z > ez && abs(x) <= 2.17
  }
  function dry(x: number, z: number) {
    if (z < bz && z > ez && abs(x) < 2.61 && ponteAberta(g)) return onDeck(x, z)
    return land(x, z) > nivel(x, z) + 0.16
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
  const livro = abrirLivro(g)
  g.livro = livro
  const sinais = abrirSinais(livro)
  const opts = {
    reduce: g.reduce ?? matchMedia('(prefers-reduced-motion: reduce)').matches,
    fast: g.fast ?? true,
  }
  const fotos: string[] = []
  const save = gravacaoDaAventura(perfil, g, opts, () => rotina.cuidados, toast)

  // Distribuição das trilhas e dos modelos

  // Primeira aventura e atividades livres

  const macas: T.Mesh[] = []
  const destinos = ['0:5', '1:2', '0:15']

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
    ilha: {
      island,
      user,
      bz,
      ez,
      place: (x, z, vista) => place(x, z, vista),
      lotX,
      lotZ,
      land,
      safeLanding: () => safeLanding(),
      proximity: (force?: boolean) => proximity(force),
      remember: () => remember(),
    },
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
    tela: {
      $,
      container,
      b,
      go,
      modal: (...args: Parameters<typeof modal>) => modal(...args),
      toast,
      dlg,
    },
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

  const roteiro = historia({
    g,
    livro,
    sinais,
    faixa,
    b,
    go,
    modal: (...args: Parameters<typeof modal>) => modal(...args),
    visit: (...args: Parameters<typeof visit>) => visit(...args),
    registrar: (...args: Parameters<typeof registrar>) => registrar(...args),
    renderHUD: (...args: Parameters<typeof renderHUD>) => renderHUD(...args),
    toast,
  })
  function click(chave: string, valor?: string) {
    const acao = acaoLocal(chave, valor, {
      ilha: comandos.activeMap,
      distritos: sites,
      animais: animal.length,
      pistas: lugares.length,
    })
    if (acao) return encaminhar(acao, executarAcao)
  }
  ouvir(raiz, 'click', (e) => {
    if (perfil.pausa()) return
    acionarBotao(e.target, click)
  })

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
  const desenhar = cadenciaDeDesenho()

  const { setup } = prepararCena({
    colisao,
    trilha,
    visao,
    $,
    actor,
    ambiente,
    files,
    fundoDaCena,
    land,
    limite,
    mesh,
    nevoa,
    scene,
    stepAnim,
  })
  const { permitido, irDireto, safeLanding, pointWalk, routeTo, place, chegar, visit } =
    prepararCaminhos({
      atividade,
      indicadores,
      lugaresDaIlha,
      visao,
      bridge,
      bz,
      cam,
      caster,
      dry,
      entradas,
      ez,
      g,
      island,
      land,
      mesh,
      mov,
      navegante,
      offset,
      onDeck,
      save,
      sinais,
      sincronizar,
      terrain,
      toast,
      user,
      atualizarPomar: (...args) => atualizarPomar(...args),
      proximity: (...args) => proximity(...args),
      renderHUD: (...args) => renderHUD(...args),
    })
  const { cultivarEmCasa, usarMovel, atualizarCuidados } = prepararCuidados({
    atividade,
    ciclo,
    comandos,
    indicadores,
    lugaresDaIlha,
    rotina,
    visao,
    $,
    buildings,
    click,
    correr,
    editor,
    entradas,
    g,
    island,
    livre,
    livro,
    lotX,
    lotZ,
    mov,
    perfil,
    pertoDaCasa,
    raiz,
    save,
    shape,
    toast,
    renderHUD: (...args) => renderHUD(...args),
  })
  const { atualizarPomar, initExtra, syncExtra, setRock, puzzleSigns } = prepararTrilha({
    atividade,
    colisao,
    indicadores,
    lugaresDaIlha,
    trilha,
    visao,
    band,
    boxGeo,
    bridge,
    brilho,
    bz,
    common,
    cube,
    ez,
    faixa,
    g,
    ico,
    land,
    livro,
    macas,
    mesh,
    paint,
    scene,
    shape,
    sinais,
    solid,
  })
  const { goQuest, missionUI, missionAction, simularMissao } = prepararMissao({
    atividade,
    ciclo,
    indicadores,
    trilha,
    $,
    b,
    band,
    bz,
    faixa,
    g,
    ico,
    livro,
    mov,
    opts,
    perfil,
    proposta,
    save,
    toast,
    user,
    modal: (...args) => modal(...args),
    place,
    proximity: (...args) => proximity(...args),
    puzzleSigns,
    renderHUD: (...args) => renderHUD(...args),
    safeLanding,
    setRock,
    syncExtra,
    visit,
  })
  const {
    desembarcar,
    levar,
    poseDoPasseio,
    concluirTravessia,
    chegarNaTorre,
    quadroLocal,
    irAoMiranteAereo,
    activity,
  } = prepararPasseios({
    atividade,
    ciclo,
    indicadores,
    lugaresDaIlha,
    rotina,
    visao,
    bz,
    cam,
    destinos,
    editor,
    g,
    mov,
    offset,
    opts,
    save,
    stepAnim,
    toast,
    user,
    atualizarPomar,
    chegar,
    place,
    proximity: (...args) => proximity(...args),
    remember: (...args) => remember(...args),
    renderHUD: (...args) => renderHUD(...args),
    visit,
  })
  const { registrar, detectarSalto, acaoDaJornada } = prepararDescobertas({
    atividade,
    descobertas,
    indicadores,
    lugaresDaIlha,
    rotina,
    visao,
    click,
    dlg,
    faixa,
    g,
    livro,
    macas,
    mov,
    perfil,
    save,
    toast,
    user,
    atualizarPomar,
    desembarcar,
    modal: (...args) => modal(...args),
    place,
    proximity: (...args) => proximity(...args),
    renderHUD: (...args) => renderHUD(...args),
    routeTo,
    visit,
  })
  const { proximity } = prepararProximidade({
    atividade,
    descobertas,
    indicadores,
    rotina,
    trilha,
    visao,
    bz,
    ez,
    g,
    island,
    livro,
    macas,
    mov,
    offset,
    roteiro,
    save,
    sinais,
    toast,
    user,
    atualizarPomar,
    detectarSalto,
    renderHUD: (...args) => renderHUD(...args),
  })
  const { renderHUD, modal } = prepararPaineis({
    atividade,
    ciclo,
    comandos,
    descobertas,
    indicadores,
    lugaresDaIlha,
    rotina,
    visao,
    $,
    b,
    band,
    buildings,
    click,
    container,
    correr,
    destinos,
    dlg,
    editor,
    efeitos,
    entradas,
    faixa,
    g,
    geo,
    go,
    ico,
    island,
    livre,
    livro,
    mapImages,
    mov,
    offset,
    opts,
    perfil,
    pertoDaCasa,
    proposta,
    raw,
    roteiro,
    sinais,
    user,
    missionUI,
  })
  const { input } = prepararEntrada({
    atividade,
    ciclo,
    colisao,
    comandos,
    lugaresDaIlha,
    rotina,
    visao,
    $,
    band,
    buildings,
    caster,
    click,
    dlg,
    editor,
    entradas,
    executarEntrada,
    files,
    g,
    ico,
    island,
    limite,
    livre,
    modoAtual,
    mov,
    ouvir,
    perfil,
    pertoDaCasa,
    raiz,
    ray,
    resize,
    scene,
    sidePuzzle,
    signal,
    sincronizar,
    toast,
    user,
    missionAction,
    pointWalk,
    remember: (...args) => remember(...args),
    usarMovel,
  })
  const { loadProfile, remember } = prepararRetomada({
    atividade,
    ciclo,
    indicadores,
    lugaresDaIlha,
    trilha,
    $,
    buildHouse,
    dry,
    editor,
    g,
    land,
    mov,
    save,
    user,
    atualizarPomar,
    place,
    proximity,
    puzzleSigns,
    safeLanding,
    syncExtra,
  })
  const { iniciar } = prepararMontagem({
    atividade,
    ciclo,
    colisao,
    comandos,
    indicadores,
    lugaresDaIlha,
    rotina,
    trilha,
    visao,
    $,
    b,
    band,
    batch,
    container,
    cube,
    dlg,
    entradas,
    faixa,
    files,
    flats,
    fotos,
    g,
    geo,
    go,
    ico,
    land,
    livro,
    lotX,
    mapImages,
    mesh,
    meta,
    mov,
    navegante,
    offset,
    opts,
    origemCarga,
    perfil,
    put,
    resize,
    save,
    scene,
    shadows,
    shape,
    signal,
    sim,
    sinais,
    sincronizar,
    solid,
    toast,
    user,
    visibilidade,
    initExtra,
    input,
    levar,
    loadProfile,
    modal,
    place,
    proximity,
    remember,
    renderHUD,
    safeLanding,
    setup,
    tick: (...args) => tick(...args),
    visit,
  })
  const { animarIlhas } = criarAnimarIlhas({
    atividade,
    ciclo,
    indicadores,
    lugaresDaIlha,
    rotina,
    trilha,
    buildings,
    editor,
    g,
    mov,
    opts,
    user,
  })
  const { apresentarCorpo } = criarApresentarCorpo({
    atividade,
    ciclo,
    descobertas,
    lugaresDaIlha,
    rotina,
    visao,
    cam,
    editor,
    pose,
    stepAnim,
    terrain,
    user,
  })
  const { orientarBusca } = criarOrientarBusca({
    atividade,
    indicadores,
    trilha,
    visao,
    bz,
    editor,
    ez,
    g,
    island,
    marcacao,
    mov,
    toast,
  })
  const { posicionarCamera } = criarPosicionarCamera({
    atividade,
    ciclo,
    colisao,
    descobertas,
    indicadores,
    lugaresDaIlha,
    rotina,
    trilha,
    visao,
    $,
    buildings,
    bz,
    cam,
    editor,
    island,
    land,
    lotX,
    lotZ,
    mov,
    offset,
    opts,
    sidePuzzle,
    stepAnim,
    terrain,
    quadroLocal,
  })
  const { iluminarVale } = criarIluminarVale({
    atividade,
    ciclo,
    lugaresDaIlha,
    trilha,
    visao,
    ambiente,
    editor,
    fundoDaCena,
    mov,
    nevoa,
    offset,
    opts,
  })
  const { ajustarVista } = criarAjustarVista({
    atividade,
    ciclo,
    indicadores,
    lugaresDaIlha,
    rotina,
    trilha,
    visao,
    ambiente,
    buildings,
    cam,
    editor,
    fundoDaCena,
    g,
    marcacao,
    nevoa,
    opts,
  })
  const { renderizar } = criarRenderizar({
    atividade,
    ciclo,
    lugaresDaIlha,
    visao,
    editor,
    modoAtual,
    mov,
    scene,
    sim,
    user,
    visibilidade,
  })
  const { tick } = criarQuadro({
    atividade,
    ciclo,
    comandos,
    descobertas,
    indicadores,
    lugaresDaIlha,
    rotina,
    trilha,
    visao,
    apoio,
    buildings,
    controle,
    desenhar,
    destinos,
    dlg,
    editor,
    entradas,
    executarEntrada,
    g,
    island,
    limite,
    lotX,
    lotZ,
    modoAtual,
    mov,
    offset,
    opts,
    passoDaAventura: (...args) => passoDaAventura(...args),
    perfil,
    pose,
    resize,
    sim,
    sinais,
    sincronizar,
    user,
    ajustarVista,
    animarIlhas,
    apresentarCorpo,
    iluminarVale,
    orientarBusca,
    posicionarCamera,
    proximity,
    remember,
    renderizar,
  })
  const executarAcao = criarDespacho({
    edicao: receptorDoEditor(editor, mov, dlg, el, toast, () => {
      visao.camDirty = true
    }),
    cuidados: acaoCuidados({
      atividade,
      ciclo,
      comandos,
      rotina,
      visao,
      buildings,
      entradas,
      island,
      livre,
      lotX,
      lotZ,
      mov,
      save,
      toast,
      user,
      cultivarEmCasa,
      levar,
      modal,
      proximity,
      renderHUD,
      safeLanding,
      usarMovel,
    }),
    projetos: acaoProjetos({
      atividade,
      ciclo,
      comandos,
      indicadores,
      lugaresDaIlha,
      fotos,
      g,
      offset,
      perfil,
      sinais,
      desembarcar,
      irAoMiranteAereo,
      remember,
      routeTo,
    }),
    jornada: acaoJornada({
      atividade,
      descobertas,
      indicadores,
      lugaresDaIlha,
      $,
      dlg,
      raiz,
      roteiro,
      acaoDaJornada,
    }),
    apoios: acaoApoios({
      atividade,
      ciclo,
      comandos,
      indicadores,
      visao,
      efeitos,
      island,
      limite,
      meta,
      mov,
      opts,
      perfil,
      resize,
      save,
      toast,
      modal,
      remember,
      renderHUD,
      visit,
    }),
    exploracao: acaoExploracao({
      atividade,
      comandos,
      indicadores,
      $,
      b,
      click,
      dlg,
      editor,
      fotos,
      g,
      go,
      livro,
      perfil,
      save,
      toast,
      activity,
      goQuest,
      loadProfile,
      modal,
      place,
      puzzleSigns,
      renderHUD,
      visit,
    }),
    agua: acaoAgua({
      atividade,
      comandos,
      indicadores,
      destinos,
      entradas,
      island,
      mov,
      user,
      irDireto,
      levar,
      place,
      proximity,
      remember,
      renderHUD,
      visit,
    }),
    desembarque: acaoDesembarque({
      atividade,
      trilha,
      concluirTravessia,
      desembarcar,
      goQuest,
      proximity,
      visit,
    }),
    descobertas: acaoDescobertas({
      atividade,
      ciclo,
      indicadores,
      visao,
      editor,
      fotos,
      g,
      perfil,
      save,
      toast,
      chegar,
      place,
      proximity,
      renderHUD,
      syncExtra,
    }),
    missao: acaoMissao({ atividade, executarEntrada, opts, save, missionAction, renderHUD }),
  })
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
