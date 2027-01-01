import type { criarEditor } from '../construcao/editor'
import type { teclado } from '../fisica/comandos'
import type { criarMovimento } from '../fisica/locomocao'
import { type modoAventura, modos } from '../interacoes'
import type { receptorDeEntrada } from '../interface/entrada'
import type { PerfilAventura } from '../sessao'
import type { AmostraDeControle, controleAnalogico, relogio } from '../simulacao'
import type { AtracoesDaSessao, CicloDeQuadros, VistaDasIlhas } from './estado-da-cena'
import type { AtividadeAtual, ComandosDaTela } from './estado-do-jogador'
import { hypot } from './matematica'
import type { criarPasso } from './passo'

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

export function prepararLeitura(
  {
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
  }: {
    atividade: Pick<AtividadeAtual, 'ride'>
    ciclo: Pick<CicloDeQuadros, 'time'>
    comandos: Pick<ComandosDaTela, 'joy'>
    controle: ReturnType<typeof controleAnalogico>
    dlg: Pick<HTMLDialogElement, 'open' | 'close'>
    entradas: ReturnType<typeof teclado>
    executarEntrada: ReturnType<typeof receptorDeEntrada>
    modoAtual: () => ReturnType<typeof modoAventura>
    mov: Pick<
      ReturnType<typeof criarMovimento>,
      'tapJump' | 'goal' | 'salto' | 'trocaAgua' | 'onGround' | 'nadando' | 'velocity'
    >
    perfil: Pick<PerfilAventura, 'signal' | 'pausa'>
    sim: ReturnType<typeof relogio>
    sincronizar: () => void
  },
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
    controle.suspenderGiro()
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
  return { lerControle, interromper, consumirBotoes }
}
export function prepararPassoDoQuadro({
  ciclo,
  comandos,
  editor,
  lugaresDaIlha,
  modoAtual,
  passoDaAventura,
  proximity,
  remember,
  interromper,
}: {
  ciclo: Pick<CicloDeQuadros, 'time' | 'ultimaPosicao'>
  comandos: Pick<ComandosDaTela, 'updated'>
  editor: Pick<ReturnType<typeof criarEditor>, 'visitandoObra'>
  lugaresDaIlha: Pick<AtracoesDaSessao, 'projetos'>
  modoAtual: () => ReturnType<typeof modoAventura>
  passoDaAventura: ReturnType<typeof criarPasso>
  proximity: (force?: boolean) => void
  remember: () => void
  interromper(): boolean
}) {
  return function passo(dt: number) {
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
}
export function criarQuadro(
  {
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
  }: {
    ciclo: Pick<CicloDeQuadros, 'frame' | 'perdido' | 'painel' | 'alpha'>
    dlg: Pick<HTMLDialogElement, 'open' | 'close'>
    perfil: Pick<PerfilAventura, 'signal' | 'pausa'>
    sim: ReturnType<typeof relogio>
    visao: Pick<VistaDasIlhas, 'personalizado'>
    lerControle(): boolean
    interromper(): boolean
    consumirBotoes(): void
    passo(dt: number): void
    precisaRedesenhar(moving: boolean): boolean
    entregarEfeitos(antes: number): void
    apresentar(t: number, dt: number, moving: boolean, redraw: boolean): void
  },
  ambiente: Navegador = navegador,
) {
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
  return { tick }
}
