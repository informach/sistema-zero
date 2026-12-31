import type { Construcao } from '../construcao/casa'
import type { criarEditor } from '../construcao/editor'
import type * as C from '../contratos'

import type { criarMovimento } from '../fisica/locomocao'
import { ponteAberta } from '../jornada'
import * as A from '../motor'
import type { AtracoesDaSessao, CicloDeQuadros, TrilhaDaMissao } from './estado-da-cena'
import type { AtividadeAtual, IndicadoresLocais, RotinaDoJogador } from './estado-do-jogador'
import { PI, sin } from './matematica'
import type { restaurarProgresso } from './progresso'

interface Dependencias {
  atividade: AtividadeAtual
  ciclo: CicloDeQuadros
  indicadores: IndicadoresLocais
  lugaresDaIlha: AtracoesDaSessao
  rotina: RotinaDoJogador
  trilha: TrilhaDaMissao
  buildings: Construcao[]
  editor: ReturnType<typeof criarEditor>
  g: ReturnType<typeof restaurarProgresso>
  mov: ReturnType<typeof criarMovimento>
  opts: { reduce: boolean; fast: boolean }
  user: C.Jogador
}
export function prepararAnimacaoDasIlhas({
  atividade,
  ciclo,
  indicadores,
  lugaresDaIlha,
  rotina,
  trilha,
  buildings,
  editor,
  g,
  mov,
  opts,
  user,
}: Dependencias) {
  function animarIlhas() {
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
  }

  return { animarIlhas }
}
