import type * as T from 'three'
import type { criarEditor } from '../construcao/editor'

import type { criarMovimento } from '../fisica/locomocao'
import { lugares } from '../sinais'
import type {
  AtracoesDaSessao,
  CicloDeQuadros,
  TrilhaDaMissao,
  VistaDasIlhas,
} from './estado-da-cena'
import type { AtividadeAtual } from './estado-do-jogador'
import { hypot, mix, sin, smooth } from './matematica'

interface Dependencias {
  atividade: AtividadeAtual
  ciclo: CicloDeQuadros
  lugaresDaIlha: AtracoesDaSessao
  trilha: TrilhaDaMissao
  visao: VistaDasIlhas
  ambiente: T.HemisphereLight
  editor: ReturnType<typeof criarEditor>
  fundoDaCena: T.Color
  mov: ReturnType<typeof criarMovimento>
  nevoa: T.FogExp2
  offset: (i: number) => number
  opts: { reduce: boolean; fast: boolean }
}
export function prepararIluminacao({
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
}: Dependencias) {
  function iluminarVale(u: Readonly<import('../simulacao').Pose>) {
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
  }

  return { iluminarVale }
}
