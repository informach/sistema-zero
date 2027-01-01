import * as T from 'three'
import { perfilDoAparelho } from '../../sistemas/qualidade'
import { efeitosLocais } from '../apresentacao/audio'
import { instancias } from '../apresentacao/instancias'
import { marcadores } from '../apresentacao/marcadores'
import { orientacao } from '../apresentacao/orientacao'
import { cadenciaDeDesenho } from '../apresentacao/quadro'
import { perfisGraficos as perfis } from '../apresentacao/resolucao'
import { retrato } from '../apresentacao/retrato'
import type { vestirReserva } from '../avatar'
import celebrando from '../celebrating.webp'
import { implantarCenarios, ramaisDosCenarios } from '../cenarios/montagem'
import type { Construcao } from '../construcao/casa'
import { criarEditor } from '../construcao/editor'
import { validacaoDoLote } from '../construcao/validar'
import { apoioMovel } from '../contato'
import type * as C from '../contratos'
import { propostas } from '../faixas'
import { teclado } from '../fisica/comandos'
import { criarMovimento } from '../fisica/locomocao'
import feliz from '../happy.webp'
import { historia } from '../historia'
import glyphs from '../icones.json'
import { objetosDaIlha } from '../ilhas/objetos'
import { liberarDecoracao } from '../ilhas/reserva'
import { sorteio } from '../ilhas/sementes'
import { modoAventura, modos } from '../interacoes'
import { receptorDoEditor } from '../interface/acaoEditor'
import { criarControles } from '../interface/aparelho'
import { continuar, criarDespacho } from '../interface/despacho'
import { criarMedidores } from '../interface/medidores'
import type { montarTela } from '../interface/tela'
import { abrirLivro, ponteAberta } from '../jornada'
import { montarCorrespondencia } from '../missoes/correspondencia/cena'
import { correspondencia } from '../missoes/correspondencia/sessao'
import * as A from '../motor'
import { parametrosDasIlhas } from '../parametros'
import { comporRecanto, montarLuzes } from '../recanto/cena'
import { ramalDoRecanto, recuo, reservaDoRecanto } from '../recanto/planta'
import { prepararRecanto } from '../recanto/sessao'
import { liberarCena } from '../recursosDaCena'
import type { PerfilAventura } from '../sessao'
import { controleAnalogico, poseVisual, relogio } from '../simulacao'
import { abrirSinais } from '../sinais'
import { conectarAcoes } from './acoes-de-entrada'
import { resolverToque } from './alvo'
import { prepararAnimacao } from './animacao'
import { protegerCanvas } from './canvas'
import { prepararCasa } from './casa'
import { comandosDeApoio } from './comandos-de-apoio'
import { comandosDeJogo } from './comandos-de-jogo'
import { comandosDeViagem } from './comandos-de-viagem'
import { comporVista } from './compor-vista'
import { prepararCorpo } from './corpo-e-passo'
import { prepararCuidados } from './cuidados'
import { prepararDescobertas } from './descobertas'
import { conectarEditor } from './editor-da-ilha'
import { prepararEntrada } from './entrada'
import { prepararCena } from './escala-e-cena'
import { definirEspaco } from './espaco'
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
import {
  prepararAnimacaoLocal,
  prepararApresentacao,
  prepararEfeitosDoQuadro,
  prepararExibicao,
  prepararRedesenho,
  prepararResolucaoDoQuadro,
} from './exibicao'
import { prepararJanela } from './janela'
import { min, mix } from './matematica'
import { prepararMissao } from './missao'
import { montarParque } from './montagem-parque'
import { montarProjetos } from './montagem-projetos'
import { montarTerreno } from './montagem-terreno'
import { iniciarQuadros, prepararMontagem } from './montar'
import { prepararCaminhos } from './navegar'
import { prepararPaineis } from './paineis'
import { prepararPasseios } from './passeio'
import { criarPasso } from './passo'
import { gravacaoDaAventura, restaurarProgresso } from './progresso'
import { prepararProximidade } from './proximidade'
import { criarQuadro, prepararLeitura, prepararPassoDoQuadro } from './quadro'
import { prepararRetomada } from './retomada'
import { prepararTrilha } from './trilha'

const url = (path: string) => new URL(path, import.meta.url).href
const raw = { happy: url(feliz), celebrating: url(celebrando) }
export function prepararExecucao(
  el: HTMLElement,
  perfil: PerfilAventura,
  origemCarga: number,
  tela: ReturnType<typeof montarTela>,
  registrarRecurso: import('../recursos/escopo').Escopo['registrar'],
) {
  const { raiz, container, ouvir, $ } = tela
  const { signal, faixa, patio } = perfil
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
  const { between: brilho } = sorteio('luzes')

  const files: Record<
      string,
      ReturnType<typeof import('../recursos/acervo').montarGeometrias>
    > = {},
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(
      parametrosDasIlhas.camera.campoVerticalGraus,
      1,
      parametrosDasIlhas.camera.pertoM,
      parametrosDasIlhas.camera.longeM,
    )
  const fontes: T.Object3D[] = []
  const { meta } = perfilDoAparelho({
    toque: matchMedia('(pointer: coarse)').matches,
    userAgent: navigator.userAgent,
    nucleos: navigator.hardwareConcurrency,
  })
  const ciclo = new CicloDeQuadros(meta)
  // O renderizador da geração ativa deve sobreviver aos descartes da cena.
  registrarRecurso(() => {
    if (!ciclo.perdido) visao.renderer?.dispose()
  })
  registrarRecurso(() => {
    visao.hero?.removeFromParent()
    liberarCena(scene, files, 'saida', fontes)
  })
  const fundoDaCena = new T.Color(0x91deff),
    nevoa = new T.FogExp2(0xbeeafa, 0.0103)
  const apoio = apoioMovel(),
    efeitos = efeitosLocais(signal)
  const sim = relogio(),
    pose = poseVisual(),
    controle = controleAnalogico()
  const mov = criarMovimento(),
    entradas = teclado(),
    io = entradas.consumir()
  const user: C.Jogador = { x: -5.65, y: 0, z: 47, angle: 0.27, vy: 0 }
  const {
    flats,
    bridge,
    bz,
    ez,
    geo,
    island,
    offset,
    lotX,
    lotZ,
    terrain,
    land,
    onDeck,
    dry,
    navegante,
    solid,
  } = definirEspaco(user, visao, colisao, () => ponteAberta(g), patio?.nivelar)
  const { common, boxGeo, paint, mesh, cube, shape, actor, put, batch, shadows } = objetosDaIlha(
    scene,
    files,
    land,
    solid,
    lotX,
    lotZ,
    island,
  )
  const caminho = orientacao($('#setaGuia'), navegante, land, patio?.ramais[0]?.pontos)
  const marcacao = marcadores($, land, (cam) => {
    caminho.desenhar(
      cam,
      user,
      mov.yaw,
      livre() && !indicadores.hunting && !rotina.uso && !indicadores.challenge,
    )
  })
  const perfilGrafico = () => perfis[ciclo.qualidade] ?? perfis[1]
  const limite = () =>
    min(
      matchMedia('(pointer: coarse)').matches ? perfilGrafico().movel : perfilGrafico().dpr,
      devicePixelRatio,
    )
  const ambiente = new T.HemisphereLight(0xfffbf9, 0xffe7de, 1.54)
  const visibilidade = instancias({ batch, files, common, scene, lotX, lotZ, island, mix, perfis })

  // Construção e colisões dos dois lotes
  const area = { x0: -16, x1: 16, z0: -16, z1: 12 },
    baseLot = { ...A.LOTE_DA_CASA_GRANDE, ocupadas: [], area },
    lots = [baseLot, { ...A.loteDaCabana('bosque', area), limites: baseLot.limites }]

  const buildings: Construcao[] = []
  const { boxOf, overlapBox, conflict, accessible } = validacaoDoLote(files)

  const g = restaurarProgresso(perfil, baseLot)
  const anotarAcao = () => {
    rotina.ultimaAcao = ciclo.time
  }
  for (const evento of ['pointerdown', 'wheel'] as const) ouvir(container, evento, anotarAcao)
  ouvir(window, 'keydown', anotarAcao)
  const pertoDaCasa = () => Math.abs(user.x - lotX) < 23 && Math.abs(user.z - lotZ(island())) < 23
  const livre = () =>
    !patio?.bloqueada &&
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
  container.dataset.faixa = faixa
  const controles = criarControles(container)
  const medir = criarMedidores($('#medidores'), b, ico, band === 0)
  const dlg = $('dialog')
  registrarRecurso(() => {
    if (dlg.open) dlg.close()
  })
  registrarRecurso(() => clearTimeout(comandos.timer))
  const { cena, ray, caster } = conectarEditor(scene, cube, cam, $, visao, comandos)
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
    cena,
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
  const { click, executarEntrada } = conectarAcoes({
    raiz,
    ouvir,
    perfil,
    comandos,
    atividade,
    visao,
    mov,
    entradas,
    editor,
    modoAtual,
    despachar: () => executarAcao,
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
    poseDoPasseio: () => (patio?.sentada ? 'escorregar' : poseDoPasseio()),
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
    registrarRecurso,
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
      patio,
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
      sincronizar,
    })
  const { cultivarEmCasa, usarMovel, atualizarCuidados } = prepararCuidados({
    medir,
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
    registrarRecurso,
    atividade,
    colisao,
    indicadores,
    lugaresDaIlha,
    trilha,
    visao,
    band,
    files,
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
    regiao: {
      get locais() {
        return patio?.atlas?.locais
      },
      tokens: trilha.tokens,
      moradores: visao.pals,
      inicio: bz,
      fim: ez,
      offset,
    },
    g,
    island,
    livro,
    mov,
    roteiro,
    save,
    sinais,
    toast,
    user,
    atualizarPomar,
    detectarSalto,
    acaoLocal: () => recanto.acaoPerto(),
    renderHUD: () => renderHUD(),
  })
  const nico = correspondencia({
    estado: g,
    faixa,
    pessoa: user,
    leitura: perfil.somenteLeitura,
    dlg,
    signal,
    podeJogar: () =>
      livre() && !rotina.uso && !indicadores.challenge && !atividade.running && !perfil.pausa(),
    modal: (...args) => modal(...args),
    salvar: () => {
      remember()
      return save()
    },
    toast,
    tempo: () => ciclo.time,
    reduzir: () => opts.reduce,
    redesenhar: () => renderHUD(),
  })
  const recanto = prepararRecanto({
    estado: g,
    faixa,
    pessoa: user,
    dlg,
    leitura: perfil.somenteLeitura,
    podeJogar: () =>
      livre() && !rotina.uso && !indicadores.challenge && !atividade.running && !perfil.pausa(),
    modal: (...args) => modal(...args),
    salvar: () => {
      remember()
      return save()
    },
    toast,
    redesenhar: () => renderHUD(),
    reduzir: () => opts.reduce,
  })
  const { renderHUD, modal, guia } = prepararPaineis({
    nico,
    recanto,
    orientar: (p) => {
      indicadores.seguindo = !!p
      caminho.definir(p)
    },
    controles,
    medir,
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
    imagemDoMapa: (i) => visao.mapasDoTerreno[i]!.image,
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
  const tocar = resolverToque({
    tocarEstacao: () => nico.toque(caster),
    atividade,
    colisao,
    rotina,
    $,
    band,
    buildings,
    caster,
    g,
    island,
    livre,
    pertoDaCasa,
    ray,
    sidePuzzle,
    toast,
    user,
    missionAction,
    pointWalk,
    usarMovel,
  })
  const { input, soltar } = prepararEntrada({
    atividade,
    ciclo,
    comandos,
    lugaresDaIlha,
    visao,
    $,
    click,
    dlg,
    editor,
    entradas,
    executarEntrada,
    g,
    ico,
    modoAtual,
    mov,
    opts,
    ouvir,
    perfil,
    raiz,
    remember: () => remember(),
    sincronizar,
    tocar,
  })
  const { loadProfile, remember } = prepararRetomada({
    patio,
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
    signal,
    setup: () => {
      setup()
      return protegerCanvas({
        visao,
        ciclo,
        signal,
        scene,
        files,
        limite,
        soltar,
        sincronizar,
        toast,
        resize,
        falhar: perfil.falhar,
      })
    },
    *terreno(i) {
      for (const etapa of montarTerreno(
        i,
        {
          ramais:
            i === 0
              ? [...(patio?.ramais ?? []), ramalDoRecanto, recuo, ...ramaisDosCenarios]
              : undefined,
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
          prepararMapa(textura) {
            visao.mapasDoTerreno.push(textura)
            visao.renderer.initTexture(textura)
          },
          mesh,
          ground: visao.ground,
          world: colisao.world,
        },
        trilha,
      )) {
        if (etapa === 'volumes') {
          const publicar = perfil.composicao?.aplicar(put) ?? put
          implantarCenarios(
            i,
            offset(i),
            scene,
            land,
            solid,
            { batch, shadows, put: publicar },
            colisao,
            navegante,
          )
          if (i === 0) {
            patio?.reservar({ batch, shadows, put }, colisao, navegante)
            liberarDecoracao({ batch, shadows }, colisao, navegante, reservaDoRecanto)
            comporRecanto(publicar)
          }
        }
        yield etapa
      }
    },
    *parque() {
      recanto.montar(montarLuzes(scene, land, { shape }, files.recantoLia!.frames))
      yield 'recanto'
      nico.montar(montarCorrespondencia(scene, land, solid, { boxGeo, paint, shape, cube }))
      yield 'correspondencia'
      if (patio)
        yield* patio.montar({
          prepararArte: (grupo) => {
            visao.renderer.compile(grupo, cam, scene)
          },
          reduzir: () => opts.reduce,
          neutro: () =>
            !entradas.mantida && !comandos.joy[0] && !comandos.joy[1] && !controle.x && !controle.z,
          livreEm: (x, z) => navegante.openAt(x, z, navegante.obstacles(x, z, 2, true)),
          faixa,
          invalidar: () => {
            visao.camDirty = true
          },
          scene,
          colisao,
          land,
          solid,
          navegante,
          mov,
          user,
          container,
          dlg,
          b,
          place,
          toast,
          livre: () => modoAtual() === 'livre' && !perfil.pausa(),
        })
      Object.assign(
        lugaresDaIlha,
        yield* montarParque(
          {
            cena: { scene, land, solid, baloes: files.baloes!.frames[0]! },
            mundo: { user, mov, entradas, world: colisao.world, levar, proximity, visit, remember },
            tela: { renderHUD, modal, dlg, toast, b, band, go, ico },
            perfil,
            g,
            opts,
            save,
            sincronizar,
          },
          { atividade, ciclo, comandos, indicadores, rotina, visao },
        ),
      )
      yield* initExtra()
    },
    projetos: (lumi) => {
      lugaresDaIlha.projetos = montarProjetos(
        { navegante, lumi, scene, land, shape, cube, solid, world: colisao.world },
        { b, go, $, container, modal, toast },
        { perfil, g, livro, sinais, save, place, safeLanding, opts },
        {
          atividade,
          ciclo,
          comandos,
          lugaresDaIlha,
          visao,
          entradas,
          fotos,
          mov,
          user,
          levar,
          proximity,
          remember,
        },
      )
    },
    lotes: visibilidade.lotes,
    finalizar(carga, etapasMs, montagem, diagnostico, fatias) {
      input()
      loadProfile()
      resize()
      ciclo.painel = diagnostico?.inspecao({
        terreno: terrain,
        meta,
        origemCarga,
        batch,
        files,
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
        carga: { ...carga, fatias, etapasMs: etapasMs(), montagem: performance.now() - montagem },
      })

      signal.throwIfAborted()
      $('#load').remove()
      iniciarQuadros(ciclo, tick, registrarRecurso)
    },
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
    atualizarGuia: guia.atualizar,
    patio,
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
    prepararPisos() {
      const custos = ciclo.painel?.custosCena.quadro
      const inicio = custos ? performance.now() : 0
      lugaresDaIlha.projetos.prepararPisos()
      if (custos) custos.pisos += performance.now() - inicio
    },
    podeAndar: () => !patio?.bloqueada && modos[modoAtual()].andar,
    integrar,
    simularProjetos(dt) {
      const custos = ciclo.painel?.custosCena.quadro
      const inicio = custos ? performance.now() : 0
      const descendo = patio?.bloqueada
      if (descendo) pose.antes(user)
      patio?.passo(dt)
      if (descendo) {
        pose.depois(user)
        ciclo.deslocando = false
        ciclo.painel?.passo(
          user,
          mov.velocity,
          io,
          [0, 0],
          false,
          mov.yaw,
          false,
          'descida do mirante',
        )
      }
      lugaresDaIlha.projetos.simular(user, dt, mov.onGround)
      if (custos) custos.projetos += performance.now() - inicio
    },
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
  const { lerControle, interromper, consumirBotoes } = prepararLeitura({
    atividade,
    ciclo,
    comandos,
    controle,
    dlg,
    entradas,
    executarEntrada,
    modoAtual,
    mov,
    perfil,
    sim,
    sincronizar,
  })
  const passo = prepararPassoDoQuadro({
    ciclo,
    comandos,
    editor,
    lugaresDaIlha,
    modoAtual,
    passoDaAventura,
    proximity,
    remember,
    interromper,
  })
  const precisaRedesenhar = prepararRedesenho({
    atividade,
    ciclo,
    g,
    lugaresDaIlha,
    opts,
    rotina,
    trilha,
    visao,
  })
  const entregarEfeitos = prepararEfeitosDoQuadro({
    atividade,
    editor,
    indicadores,
    lugaresDaIlha,
    mov,
    rotina,
    sim,
    user,
    visao,
  })
  const ambienteAnimado = prepararAnimacaoLocal({
    descobertas,
    destinos,
    editor,
    indicadores,
    island,
    lugaresDaIlha,
    mov,
    offset,
    opts,
    sinais,
    user,
  })
  const ajustarResolucao = prepararResolucaoDoQuadro({
    atividade,
    ciclo,
    editor,
    limite,
    mov,
    resize,
    sim,
    visao,
  })
  const exibir = prepararExibicao({
    ajustarVista,
    animarIlhas,
    apresentarCorpo,
    buildings,
    iluminarVale,
    island,
    lotX,
    lotZ,
    orientarBusca,
    posicionarCamera,
    renderizar,
    visao,
  })
  const apresentar = prepararApresentacao({
    apoio,
    ciclo,
    desenhar,
    editor,
    indicadores,
    modoAtual,
    opts,
    pose,
    visao,
    ambienteAnimado: () => recanto.animando() || nico.animando() || ambienteAnimado(),
    ajustarResolucao,
    exibir: (t, dt, moving) => {
      nico.desenhar(ciclo.time)
      recanto.desenhar(ciclo.time)
      exibir(t, dt, moving)
    },
  })
  const { tick } = criarQuadro({
    ciclo,
    dlg,
    perfil,
    sim,
    visao,
    lerControle,
    interromper,
    consumirBotoes,
    passo,
    precisaRedesenhar,
    entregarEfeitos,
    apresentar,
  })
  const receptores = {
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
      chegar,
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
      controles,
      soltar,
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
  }
  const executarAcao = criarDespacho(receptores, (id, v) => {
    for (const receptor of [recanto.comando, nico.comando, guia.comando]) {
      const resultado = receptor(id, v)
      if (resultado !== continuar) return resultado
    }
    return continuar
  })
  ouvir(window, 'resize', () => {
    if (ciclo.loaded && !ciclo.perdido) resize()
  })
  $('#zappy').src = raw.happy
  return {
    files,
    fontes,
    ilha: island(g.pos?.[1]),
    iniciar,
    temAvatar: () => visao.personalizado !== null,
    reserva(avatar: Awaited<ReturnType<typeof vestirReserva>>) {
      if (visao.personalizado || signal.aborted) avatar.soltar()
      else visao.personalizado = avatar
    },
    vestir(avatar: C.Avatar) {
      if (signal.aborted) return avatar.soltar()
      visao.personalizado?.soltar()
      visao.personalizado = avatar
      if (!visao.hero) return
      visao.hero.removeFromParent()
      visao.hero = avatar.grupo
      retrato(visao.renderer, visao.hero, $('#retrato'))
      visao.hero.visible = !editor.editing
      scene.add(visao.hero)
      visao.camDirty = true
    },
  }
}
