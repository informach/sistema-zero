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
import { criarEditor } from '../construcao/editor'
import { validacaoDoLote } from '../construcao/validar'
import { apoioMovel, camada, grupo as grupos } from '../contato'
import type * as C from '../contratos'
import { propostas } from '../faixas'
import { teclado } from '../fisica/comandos'
import { criarMovimento } from '../fisica/locomocao'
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
import { parametrosDasIlhas } from '../parametros'
import { liberarCena } from '../recursosDaCena'
import type { PerfilAventura } from '../sessao'
import { controleAnalogico, poseVisual, relogio } from '../simulacao'
import { abrirSinais, lugares } from '../sinais'
import { prepararAnimacao } from './animacao'
import { prepararCasa } from './casa'
import { comandosDeApoio } from './comandos-de-apoio'
import { comandosDeJogo } from './comandos-de-jogo'
import { comandosDeViagem } from './comandos-de-viagem'
import { comporVista } from './compor-vista'
import { prepararCorpo } from './corpo-e-passo'
import { prepararCuidados } from './cuidados'
import { prepararDescobertas } from './descobertas'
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
import { prepararJanela } from './janela'
import { abs, cos, min, mix, sin } from './matematica'
import { prepararMissao } from './missao'
import { prepararMontagem } from './montar'
import { prepararCaminhos } from './navegar'
import { prepararPaineis } from './paineis'
import { prepararPasseios } from './passeio'
import { criarPasso } from './passo'
import { gravacaoDaAventura, restaurarProgresso } from './progresso'
import { prepararProximidade } from './proximidade'
import { criarQuadro } from './quadro'
import { prepararRetomada } from './retomada'
import { prepararTrilha } from './trilha'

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
    cam = new T.PerspectiveCamera(
      parametrosDasIlhas.camera.campoVerticalGraus,
      1,
      parametrosDasIlhas.camera.pertoM,
      parametrosDasIlhas.camera.longeM,
    ),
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
    obra: {
      lots,
      buildings,
      buildHouse: (i, design) => buildHouse(i, design),
      area,
      accessible,
      conflict,
      boxOf,
      overlapBox,
    },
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
      modal: (id, foco, indice) => modal(id, foco, indice),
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

  const cursor = new T.Vector2()
  function ray(e: PointerEvent, c: T.Camera = cam) {
    const r = $('#view').getBoundingClientRect()
    caster.setFromCamera(
      cursor.set(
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
    modal: (id, foco, indice) => modal(id, foco, indice),
    visit: (i, j) => visit(i, j),
    registrar: () => registrar(),
    renderHUD: () => renderHUD(),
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

  // Ligações adiantadas só são chamadas durante o uso, depois da montagem.
  const { sincronizar, integrar } = prepararCorpo({
    atividade,
    ciclo,
    colisao,
    comandos,
    lugaresDaIlha,
    apoio,
    bz,
    controle,
    correr,
    editor,
    efeitos,
    ez,
    g,
    io,
    lotX,
    lotZ,
    modoAtual,
    mov,
    onDeck,
    opts,
    pose,
    sim,
    terrain,
    toast,
    user,
    permitido: (x, z) => permitido(x, z),
  })
  const { stepAnim } = prepararAnimacao({
    atividade,
    ciclo,
    visao,
    correr,
    files,
    mov,
    poseDoPasseio: () => poseDoPasseio(),
  })
  const { buildHouse } = prepararCasa({
    colisao,
    visao,
    boxGeo,
    buildings,
    common,
    cube,
    editor,
    files,
    g,
    land,
    lotX,
    lotZ,
    lots,
    mesh,
    navegante,
    scene,
    shape,
    solid,
  })
  const { resize } = prepararJanela({ visao, $, cam, container })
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
      terrain,
      toast,
      user,
      atualizarPomar: () => atualizarPomar(),
      proximity: (forcar) => proximity(forcar),
      renderHUD: () => renderHUD(),
      sincronizar,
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
    renderHUD: () => renderHUD(),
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
    modal: (id, foco, indice) => modal(id, foco, indice),
    place,
    proximity: (forcar) => proximity(forcar),
    puzzleSigns,
    renderHUD: () => renderHUD(),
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
    toast,
    user,
    atualizarPomar,
    chegar,
    place,
    proximity: (forcar) => proximity(forcar),
    remember: () => remember(),
    renderHUD: () => renderHUD(),
    stepAnim,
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
    modal: (id, foco, indice) => modal(id, foco, indice),
    place,
    proximity: (forcar) => proximity(forcar),
    renderHUD: () => renderHUD(),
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
    renderHUD: () => renderHUD(),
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
    opts,
    ouvir,
    perfil,
    pertoDaCasa,
    raiz,
    ray,
    scene,
    sidePuzzle,
    signal,
    toast,
    user,
    missionAction,
    pointWalk,
    remember: () => remember(),
    resize,
    sincronizar,
    usarMovel,
  })
  const { loadProfile, remember } = prepararRetomada({
    atividade,
    ciclo,
    indicadores,
    lugaresDaIlha,
    trilha,
    $,
    dry,
    editor,
    g,
    land,
    mov,
    save,
    user,
    atualizarPomar,
    buildHouse,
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
    save,
    scene,
    shadows,
    shape,
    signal,
    sim,
    sinais,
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
    resize,
    safeLanding,
    setup,
    sincronizar,
    tick: (agora) => tick(agora),
    visit,
  })
  const {
    animarIlhas,
    apresentarCorpo,
    orientarBusca,
    posicionarCamera,
    iluminarVale,
    ajustarVista,
    renderizar,
  } = comporVista({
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
    ambiente,
    buildings,
    bz,
    cam,
    editor,
    ez,
    fundoDaCena,
    g,
    island,
    land,
    lotX,
    lotZ,
    marcacao,
    modoAtual,
    mov,
    nevoa,
    offset,
    opts,
    pose,
    scene,
    sidePuzzle,
    sim,
    terrain,
    toast,
    user,
    visibilidade,
    quadroLocal,
    stepAnim,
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
    passoDaAventura,
    perfil,
    pose,
    sim,
    sinais,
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
    resize,
    sincronizar,
  })
  const executarAcao = criarDespacho({
    edicao: receptorDoEditor(editor, mov, dlg, el, toast, () => {
      visao.camDirty = true
    }),
    ...comandosDeJogo({
      atividade,
      ciclo,
      comandos,
      descobertas,
      indicadores,
      lugaresDaIlha,
      visao,
      $,
      dlg,
      editor,
      executarEntrada,
      fotos,
      g,
      offset,
      opts,
      perfil,
      raiz,
      roteiro,
      save,
      sinais,
      toast,
      acaoDaJornada,
      chegar,
      desembarcar,
      irAoMiranteAereo,
      missionAction,
      place,
      proximity,
      remember,
      renderHUD,
      routeTo,
      syncExtra,
    }),
    ...comandosDeViagem({
      atividade,
      comandos,
      indicadores,
      trilha,
      $,
      b,
      click,
      destinos,
      dlg,
      editor,
      entradas,
      fotos,
      g,
      go,
      island,
      livro,
      mov,
      perfil,
      save,
      toast,
      user,
      activity,
      concluirTravessia,
      desembarcar,
      goQuest,
      irDireto,
      levar,
      loadProfile,
      modal,
      place,
      proximity,
      puzzleSigns,
      remember,
      renderHUD,
      visit,
    }),
    ...comandosDeApoio({
      atividade,
      ciclo,
      comandos,
      indicadores,
      rotina,
      visao,
      buildings,
      efeitos,
      entradas,
      island,
      limite,
      livre,
      lotX,
      lotZ,
      meta,
      mov,
      opts,
      perfil,
      save,
      toast,
      user,
      cultivarEmCasa,
      levar,
      modal,
      proximity,
      remember,
      renderHUD,
      resize,
      safeLanding,
      usarMovel,
      visit,
    }),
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
