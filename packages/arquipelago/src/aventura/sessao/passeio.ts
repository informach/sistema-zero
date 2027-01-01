import type * as T from 'three'
import { nivel, passeio } from '../aguas'
import { poseDoAvatar } from '../apresentacao/pose'
import type { criarEditor } from '../construcao/editor'
import type * as C from '../contratos'

import type { criarMovimento } from '../fisica/locomocao'
import { fimDaSubida, inicioDaSubida, patamarDaTorre, progressoTorre } from '../interacoes'
import { apresentarPasseio } from '../parque/apresentar'
import { lugares } from '../sinais'
import type { AtracoesDaSessao, CicloDeQuadros, VistaDasIlhas } from './estado-da-cena'
import type { AtividadeAtual, IndicadoresLocais, RotinaDoJogador } from './estado-do-jogador'
import { PI } from './matematica'
import type { restaurarProgresso } from './progresso'

interface Dependencias {
  atividade: AtividadeAtual
  ciclo: CicloDeQuadros
  indicadores: IndicadoresLocais
  lugaresDaIlha: AtracoesDaSessao
  rotina: RotinaDoJogador
  visao: VistaDasIlhas
  bz: number
  cam: T.PerspectiveCamera
  destinos: string[]
  editor: ReturnType<typeof criarEditor>
  g: ReturnType<typeof restaurarProgresso>
  mov: ReturnType<typeof criarMovimento>
  offset: (i: number) => number
  opts: { reduce: boolean; fast: boolean }
  save: () => boolean
  toast: (t: string) => void
  user: C.Jogador
  atualizarPomar: () => void
  chegar: (x: number, z: number, alcance?: number) => { x: number; z: number } | null
  place: (x: number, z: number, view?: number) => void
  proximity: (force?: boolean) => void
  remember: () => void
  renderHUD: () => void
  stepAnim: (o: T.Object3D, moving: boolean) => void
  visit: (i: number, j: number) => true | void
}
export function prepararPasseios({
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
  proximity,
  remember,
  renderHUD,
  stepAnim,
  visit,
}: Dependencias) {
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
    const passeio = atividade.ride
    if (passeio?.type === 'escada') {
      const f = progressoTorre(ciclo.time - passeio.t, passeio.cansado, opts.reduce)
      if ((passeio.inicioEscada && f < inicioDaSubida) || f >= fimDaSubida) return 'andar_frente'
    }
    if (!atividade.ride && mov.naEscada) return 'subir_escada'
    return poseDoAvatar({
      alpha: ciclo.alpha,
      uso: rotina.uso,
      ride: atividade.ride,
      mission: atividade.mission,
      editing: editor.editing,
      time: ciclo.time,
      trocaAgua: mov.trocaAgua,
      nadando: mov.nadando,
      molhado: mov.molhado,
      deslocando: ciclo.deslocando,
      velocity: mov.velocity,
    })
  }
  function concluirTravessia() {
    atividade.ride = null
    if (visit(1, 6)) toast('O Bosque está aberto para explorar!')
    else {
      // Um destino obstruído não concede progresso nem deixa o avatar no vão.
      place(0, bz + 1)
      proximity(true)
    }
  }
  function chegarNaTorre() {
    atividade.ride = null
    place(patamarDaTorre.x, patamarDaTorre.z)
    user.angle = PI
    atividade.naTorre = true
    user.y = lugaresDaIlha.parque.piso + patamarDaTorre.altura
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
      alpha: ciclo.alpha,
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

  return {
    desembarcar,
    levar,
    poseDoPasseio,
    concluirTravessia,
    chegarNaTorre,
    quadroLocal,
    irAoMiranteAereo,
    activity,
  }
}
