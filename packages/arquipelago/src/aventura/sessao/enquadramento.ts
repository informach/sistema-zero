import type * as T from 'three'
import { enquadrar } from '../apresentacao/camera'
import type { Construcao } from '../construcao/casa'
import type { criarEditor } from '../construcao/editor'
import type * as C from '../contratos'
import type { criarMovimento } from '../fisica/locomocao'
import type { montarTela } from '../interface/tela'
import type {
  AtracoesDaSessao,
  CicloDeQuadros,
  ColisaoDasIlhas,
  TrilhaDaMissao,
  VistaDasIlhas,
} from './estado-da-cena'
import type {
  AtividadeAtual,
  Descobertas,
  IndicadoresLocais,
  RotinaDoJogador,
} from './estado-do-jogador'
import { max, min, mix, PI, smooth } from './matematica'

interface Dependencias {
  patio?: import('../sessao').PerfilAventura['patio']
  atividade: AtividadeAtual
  ciclo: CicloDeQuadros
  colisao: ColisaoDasIlhas
  descobertas: Descobertas
  indicadores: IndicadoresLocais
  lugaresDaIlha: AtracoesDaSessao
  rotina: RotinaDoJogador
  trilha: TrilhaDaMissao
  visao: VistaDasIlhas
  $: ReturnType<typeof montarTela>['$']
  buildings: Construcao[]
  bz: number
  cam: T.PerspectiveCamera
  editor: ReturnType<typeof criarEditor>
  island: (z?: number) => 0 | 1
  land: C.Terreno
  lotX: number
  lotZ: (i: number) => number
  mov: ReturnType<typeof criarMovimento>
  offset: (i: number) => number
  opts: { reduce: boolean; fast: boolean }
  sidePuzzle: () => boolean
  stepAnim: (o: T.Object3D, moving: boolean) => void
  terrain: C.Terreno
  quadroLocal: () => void
}
export function prepararCamera({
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
}: Dependencias) {
  function posicionarCamera(
    u: Readonly<import('../simulacao').Pose>,
    i: number,
    inHome: boolean,
    dt: number,
    avatar: NonNullable<VistaDasIlhas['personalizado']>,
  ) {
    let visibleCam: T.Camera = cam
    const dentroCastelo = !atividade.ride && u.x > 96 && u.x < 128 && u.z < -87 && u.z > -117
    lugaresDaIlha.parque.mostrar(
      lugaresDaIlha.projetos.visitanteCastelo ?? u,
      atividade.naTorre || atividade.ride?.type === 'escada',
      lugaresDaIlha.projetos.aerea,
    )
    // A aproximação pela trilha é contínua e não altera o giro escolhido pelo jogador.
    const peso = patio && !atividade.ride && !editor.editing ? patio.proximidade(u.x, u.z) : 0
    enquadrar({
      dentroCastelo,
      naTorre: atividade.naTorre,
      inHome,
      zoom: visao.zoom * (1 + 0.56 * peso),
      cam,
      pitch: mix(visao.pitch, max(1.12, visao.pitch), peso),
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
    patio?.desenhar(cam, dt)
    if (atividade.mission) {
      const w = innerWidth,
        h = visao.renderer.domElement.clientHeight,
        top = 8,
        side = sidePuzzle(),
        pane = side ? $('#dial').offsetLeft - 8 : w,
        base = side
          ? h - 8
          : $('#dial').getBoundingClientRect().top - $('#view').getBoundingClientRect().top - 12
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
          maos: avatar.maos,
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
    return visibleCam
  }

  return { posicionarCamera }
}
