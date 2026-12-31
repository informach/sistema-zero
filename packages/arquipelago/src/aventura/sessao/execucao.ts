import * as T from 'three'
import { perfilDoAparelho } from '../../sistemas/qualidade'
import { nivel, rio, sobrePassarela } from '../aguas'
import { efeitosLocais } from '../apresentacao/audio'
import { enquadrar } from '../apresentacao/camera'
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
import { abs, atan2, clamp, cos, hypot, max, min, mix, PI, sin, smooth } from './matematica'
import { prepararMissao } from './missao'
import { prepararMontagem } from './montar'
import { prepararCaminhos } from './navegar'
import { prepararPaineis } from './paineis'
import { prepararPasseios } from './passeio'
import { criarPasso } from './passo'
import { gravacaoDaAventura, restaurarProgresso } from './progresso'
import { prepararProximidade } from './proximidade'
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
    tick,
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
    visit,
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
