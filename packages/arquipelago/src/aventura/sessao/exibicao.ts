import type { Construcao } from '../construcao/casa'
import type { criarEditor } from '../construcao/editor'
import type { apoioMovel } from '../contato'
import type * as C from '../contratos'
import type { criarMovimento } from '../fisica/locomocao'
import { type modoAventura, modos } from '../interacoes'
import * as A from '../motor'
import type { poseVisual, relogio } from '../simulacao'
import type { abrirSinais } from '../sinais'
import type {
  AtracoesDaSessao,
  CicloDeQuadros,
  TrilhaDaMissao,
  VistaDasIlhas,
} from './estado-da-cena'
import type {
  AtividadeAtual,
  Descobertas,
  IndicadoresLocais,
  RotinaDoJogador,
} from './estado-do-jogador'
import { hypot } from './matematica'
import type { restaurarProgresso } from './progresso'

export function prepararRedesenho({
  atividade,
  ciclo,
  g,
  lugaresDaIlha,
  opts,
  rotina,
  trilha,
  visao,
}: {
  atividade: Pick<AtividadeAtual, 'running' | 'ride'>
  ciclo: Pick<CicloDeQuadros, 'painel' | 'time' | 'snapshot'>
  g: Pick<ReturnType<typeof restaurarProgresso>, 'phase'>
  lugaresDaIlha: Pick<AtracoesDaSessao, 'projetos'>
  opts: { reduce: boolean }
  rotina: Pick<RotinaDoJogador, 'uso'>
  trilha: Pick<TrilhaDaMissao, 'started'>
  visao: Pick<VistaDasIlhas, 'camDirty'>
}) {
  return function precisaRedesenhar(moving: boolean) {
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
}
export function prepararEfeitosDoQuadro({
  atividade,
  editor,
  indicadores,
  lugaresDaIlha,
  mov,
  rotina,
  sim,
  user,
  visao,
}: {
  atividade: Pick<AtividadeAtual, 'ride' | 'mission' | 'naTorre'>
  editor: Pick<ReturnType<typeof criarEditor>, 'editing' | 'visitandoObra'>
  indicadores: Pick<IndicadoresLocais, 'challenge' | 'atSite' | 'localAtual'>
  lugaresDaIlha: Pick<AtracoesDaSessao, 'projetos'>
  mov: Pick<ReturnType<typeof criarMovimento>, 'molhado'>
  rotina: Pick<RotinaDoJogador, 'uso'>
  sim: ReturnType<typeof relogio>
  user: C.Jogador
  visao: Pick<VistaDasIlhas, 'camDirty'>
}) {
  return function entregarEfeitos(antes: number) {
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
}
export function prepararAnimacaoLocal({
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
}: {
  descobertas: Pick<Descobertas, 'localSinal'>
  destinos: string[]
  editor: Pick<ReturnType<typeof criarEditor>, 'editing'>
  indicadores: Pick<IndicadoresLocais, 'atSite'>
  island: (z?: number) => 0 | 1
  lugaresDaIlha: Pick<AtracoesDaSessao, 'projetos'>
  mov: Pick<ReturnType<typeof criarMovimento>, 'molhado'>
  offset: (i: number) => number
  opts: { reduce: boolean }
  sinais: Pick<ReturnType<typeof abrirSinais>, 'acesos' | 'bandeira'>
  user: C.Jogador
}) {
  return function ambienteAnimado() {
    return (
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
    )
  }
}
export function prepararResolucaoDoQuadro({
  atividade,
  ciclo,
  editor,
  limite,
  mov,
  resize,
  sim,
  visao,
}: {
  atividade: Pick<AtividadeAtual, 'ride' | 'running'>
  ciclo: Pick<CicloDeQuadros, 'snapshot' | 'painel' | 'ajustar'>
  editor: Pick<ReturnType<typeof criarEditor>, 'editing'>
  limite: () => number
  mov: Pick<ReturnType<typeof criarMovimento>, 'nadando'>
  resize: () => void
  sim: ReturnType<typeof relogio>
  visao: Pick<VistaDasIlhas, 'renderer'>
}) {
  return function ajustarResolucao(dt: number, moving: boolean) {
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
  }
}
export function prepararExibicao({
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
}: {
  ajustarVista: ReturnType<typeof import('./vista-local').prepararVistaLocal>['ajustarVista']
  animarIlhas: ReturnType<typeof import('./animar-ilhas').prepararAnimacaoDasIlhas>['animarIlhas']
  apresentarCorpo: ReturnType<
    typeof import('./corpo-visual').prepararCorpoVisual
  >['apresentarCorpo']
  buildings: Construcao[]
  iluminarVale: ReturnType<typeof import('./luz-e-agua').prepararIluminacao>['iluminarVale']
  island: (z?: number) => 0 | 1
  lotX: number
  lotZ: (i: number) => number
  orientarBusca: ReturnType<typeof import('./bussola').prepararBussola>['orientarBusca']
  posicionarCamera: ReturnType<typeof import('./enquadramento').prepararCamera>['posicionarCamera']
  renderizar: ReturnType<typeof import('./renderizar').prepararRenderizacao>['renderizar']
  visao: Pick<VistaDasIlhas, 'personalizado'>
}) {
  return function exibir(t: number, dt: number, moving: boolean) {
    if (!visao.personalizado) return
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
}
export function prepararApresentacao({
  apoio,
  ciclo,
  desenhar,
  editor,
  indicadores,
  modoAtual,
  opts,
  pose,
  visao,
  ambienteAnimado,
  ajustarResolucao,
  exibir,
}: {
  apoio: ReturnType<typeof apoioMovel>
  ciclo: Pick<CicloDeQuadros, 'painel'>
  desenhar: (
    agora: number,
    alterado: boolean,
    estatico: boolean,
    ambienteAnimado: boolean,
  ) => boolean
  editor: Pick<ReturnType<typeof criarEditor>, 'editing'>
  indicadores: Pick<IndicadoresLocais, 'challenge'>
  modoAtual: () => ReturnType<typeof modoAventura>
  opts: { reduce: boolean }
  pose: ReturnType<typeof poseVisual>
  visao: Pick<VistaDasIlhas, 'personalizado' | 'camDirty'>
  ambienteAnimado: ReturnType<typeof prepararAnimacaoLocal>
  ajustarResolucao(dt: number, moving: boolean): void
  exibir(t: number, dt: number, moving: boolean): void
}) {
  return function apresentar(t: number, dt: number, moving: boolean, redraw: boolean) {
    if (!visao.personalizado) return
    const podeMover = modos[modoAtual()].andar
    if (!podeMover) {
      pose.reset()
      apoio.reset()
    }
    const animar = ambienteAnimado()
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
    ajustarResolucao(dt, moving)
    exibir(t, dt, moving)
  }
}
