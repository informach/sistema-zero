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
import type { controleAnalogico, poseVisual, relogio } from '../simulacao'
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

interface Dependencias {
  atividade: AtividadeAtual
  ciclo: CicloDeQuadros
  comandos: ComandosDaTela
  descobertas: Descobertas
  indicadores: IndicadoresLocais
  lugaresDaIlha: AtracoesDaSessao
  rotina: RotinaDoJogador
  trilha: TrilhaDaMissao
  visao: VistaDasIlhas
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
  dlg: HTMLDialogElement
  editor: ReturnType<typeof criarEditor>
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
  perfil: PerfilAventura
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
export function criarQuadro({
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
}: Dependencias) {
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
