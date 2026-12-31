import type { Construcao } from '../construcao/casa'
import type { criarEditor } from '../construcao/editor'
import type { apoioMovel } from '../contato'
import type * as C from '../contratos'
import type { teclado } from '../fisica/comandos'
import type { criarMovimento } from '../fisica/locomocao'
import { type modoAventura, modos } from '../interacoes'
import type { receptorDeEntrada } from '../interface/entrada'
import * as A from '../motor'
import type { PerfilAventura } from '../sessao'
import type { AmostraDeControle, controleAnalogico, poseVisual, relogio } from '../simulacao'
import type { abrirSinais } from '../sinais'
import type {
  AtracoesDaSessao,
  CicloDeQuadros,
  TrilhaDaMissao,
  VistaDasIlhas,
} from './estado-da-cena'
import type {
  AtividadeAtual,
  ComandosDaTela,
  Descobertas,
  IndicadoresLocais,
  RotinaDoJogador,
} from './estado-do-jogador'
import { hypot } from './matematica'
import type { criarPasso } from './passo'
import type { restaurarProgresso } from './progresso'

interface Navegador {
  agendar: (tick: FrameRequestCallback) => number
  oculto: () => boolean
  lerControle: () => AmostraDeControle | null | undefined
}
const navegador: Navegador = {
  agendar: (tick) => requestAnimationFrame(tick),
  oculto: () => document.hidden,
  lerControle() {
    if (!document.hasFocus()) return
    try {
      return navigator.getGamepads?.()[0]
    } catch {
      // O navegador pode bloquear o acesso a controles.
      return
    }
  },
}

interface Dependencias {
  atividade: AtividadeAtual
  ciclo: CicloDeQuadros
  comandos: ComandosDaTela
  descobertas: Descobertas
  indicadores: IndicadoresLocais
  lugaresDaIlha: Pick<AtracoesDaSessao, 'projetos'>
  rotina: RotinaDoJogador
  trilha: TrilhaDaMissao
  visao: Pick<VistaDasIlhas, 'personalizado' | 'camDirty' | 'renderer'>
  apoio: ReturnType<typeof apoioMovel>
  buildings: Construcao[]
  controle: ReturnType<typeof controleAnalogico>
  desenhar: (
    agora: number,
    alterado: boolean,
    estatico: boolean,
    ambienteAnimado: boolean,
  ) => boolean
  destinos: string[]
  dlg: Pick<HTMLDialogElement, 'open' | 'close'>
  editor: Pick<ReturnType<typeof criarEditor>, 'editing' | 'visitandoObra'>
  entradas: ReturnType<typeof teclado>
  executarEntrada: ReturnType<typeof receptorDeEntrada>
  g: ReturnType<typeof restaurarProgresso>
  island: (z?: number) => 0 | 1
  limite: () => number
  lotX: number
  lotZ: (i: number) => number
  modoAtual: () => ReturnType<typeof modoAventura>
  mov: ReturnType<typeof criarMovimento>
  offset: (i: number) => number
  opts: { reduce: boolean; fast: boolean }
  passoDaAventura: ReturnType<typeof criarPasso>
  perfil: Pick<PerfilAventura, 'signal' | 'pausa'>
  pose: ReturnType<typeof poseVisual>
  sim: ReturnType<typeof relogio>
  sinais: ReturnType<typeof abrirSinais>
  user: C.Jogador
  ajustarVista: ReturnType<typeof import('./vista-local').prepararVistaLocal>['ajustarVista']
  animarIlhas: ReturnType<typeof import('./animar-ilhas').prepararAnimacaoDasIlhas>['animarIlhas']
  apresentarCorpo: ReturnType<
    typeof import('./corpo-visual').prepararCorpoVisual
  >['apresentarCorpo']
  iluminarVale: ReturnType<typeof import('./luz-e-agua').prepararIluminacao>['iluminarVale']
  orientarBusca: ReturnType<typeof import('./bussola').prepararBussola>['orientarBusca']
  posicionarCamera: ReturnType<typeof import('./enquadramento').prepararCamera>['posicionarCamera']
  proximity: (force?: boolean) => void
  remember: () => void
  renderizar: ReturnType<typeof import('./renderizar').prepararRenderizacao>['renderizar']
  resize: () => void
  sincronizar: () => void
}
export function criarQuadro(
  {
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
  }: Dependencias,
  ambiente: Navegador = navegador,
) {
  // Bordas pertencem à sessão e ao modo em que foram lidas. Os eixos
  // continuam valendo para todos os passos do quadro.
  const botoes: { acao: boolean; pulo: boolean }[] = []
  let geracao = sim.geracao
  let modo: ReturnType<typeof modoAtual> | undefined
  function limpar() {
    botoes.length = 0
    entradas.limpar()
    comandos.joy[0] = comandos.joy[1] = 0
    mov.tapJump = false
  }
  function interromper() {
    if (perfil.signal.aborted) {
      sim.pausar()
      return true
    }
    if (perfil.pausa()) {
      if (dlg.open) dlg.close()
      mov.goal = null
    } else if (!dlg.open && !ambiente.oculto()) return false
    limpar()
    sincronizar()
    return true
  }
  function consumirBotoes() {
    if (!botoes.length) return
    if (geracao !== sim.geracao || modo !== modoAtual()) {
      botoes.length = 0
      return
    }
    const { acao, pulo } = botoes.shift()!
    if (acao) {
      executarEntrada(atividade.ride ? { tipo: 'botao', id: 'exitride' } : { tipo: 'interagir' })
      if (interromper()) return
      if (geracao !== sim.geracao || modo !== modoAtual()) {
        limpar()
        if (geracao === sim.geracao) sincronizar()
        return
      }
    }
    if (pulo) {
      executarEntrada({ tipo: 'pular' })
    }
  }
  function passo(dt: number) {
    passoDaAventura(dt)
    if (interromper()) return
    if (modos[modoAtual()].andar) {
      if (!editor.visitandoObra && !lugaresDaIlha.projetos?.ocupado) proximity()
      if (interromper()) return
      if (ciclo.time - comandos.updated > 1) {
        if (ciclo.time - ciclo.ultimaPosicao > 6) {
          remember()
          ciclo.ultimaPosicao = ciclo.time
        }
        comandos.updated = ciclo.time
      }
    }
  }
  function lerControle() {
    const atual = modoAtual()
    const pad = ambiente.lerControle()
    if (geracao !== sim.geracao || modo !== atual || !pad) botoes.length = 0
    geracao = sim.geracao
    modo = atual
    controle.atualizar(pad)
    if (modos[atual].controle) {
      if (controle.acao || controle.pulo) botoes.push({ acao: controle.acao, pulo: controle.pulo })
      if (controle.x || controle.z) mov.goal = null
    } else {
      controle.x = controle.z = controle.giro = 0
    }
    return Boolean(
      controle.x ||
        controle.z ||
        controle.giro ||
        mov.goal ||
        mov.salto ||
        entradas.pendente ||
        entradas.mantida ||
        botoes.length ||
        mov.tapJump ||
        ciclo.time - mov.trocaAgua < 0.6 ||
        (!mov.onGround && !mov.nadando) ||
        hypot(mov.velocity.x, mov.velocity.z) > 0.005 ||
        comandos.joy[0] ||
        comandos.joy[1],
    )
  }
  function precisaRedesenhar(moving: boolean) {
    return Boolean(
      ciclo.painel?.redesenhar() ||
        visao.camDirty ||
        rotina.uso ||
        moving ||
        atividade.running ||
        atividade.ride ||
        (lugaresDaIlha.projetos?.animar && !opts.reduce) ||
        lugaresDaIlha.projetos?.transicao ||
        (g.phase === 5 && ciclo.time - trilha.started < 9) ||
        ciclo.snapshot,
    )
  }
  function tick(t: number) {
    if (!visao.personalizado || perfil.signal.aborted) return
    ciclo.frame = ambiente.agendar(tick)
    if (ciclo.perdido || ciclo.painel?.parado || interromper()) return
    const intervalo = sim.quadro(t),
      dt = ciclo.painel ? ciclo.painel.tempo(intervalo) : intervalo
    ciclo.painel?.iniciar(sim.intervalo)
    const moving = lerControle()
    const redraw = precisaRedesenhar(moving)
    const antes = sim.tick
    ciclo.alpha = sim.avancar(dt, passo, consumirBotoes)
    if (perfil.signal.aborted || dlg.open || perfil.pausa()) return
    entregarEfeitos(antes)
    if (!ciclo.painel?.semCena) apresentar(t, dt, moving, redraw)
  }
  function entregarEfeitos(antes: number) {
    // As dicas do segundo mapa só precisam da última posição do lote.
    if (sim.tick !== antes || visao.camDirty) {
      lugaresDaIlha.projetos?.proximidade(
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
    }
  }
  function apresentar(t: number, dt: number, moving: boolean, redraw: boolean) {
    if (!visao.personalizado) return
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
        Boolean(redraw || visao.camDirty || indicadores.challenge),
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
      !ciclo.painel?.qualidadeFixa &&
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
    animarIlhas()
    const u = apresentarCorpo(visao.personalizado)
    const i = island(),
      inHome = buildings[i]!.plan.dentro.has(A.chaveDaCelula(A.celulaEm(u.x - lotX, u.z - lotZ(i))))

    orientarBusca(u, i)
    const camera = posicionarCamera(u, i, inHome, dt, visao.personalizado)
    iluminarVale(u)
    const vista = ajustarVista(camera, i, visao.personalizado)
    renderizar(t, Boolean(moving), vista, u)
  }

  return { tick }
}
