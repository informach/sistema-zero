import type { marcadores } from '../apresentacao/marcadores'
import type { criarEditor } from '../construcao/editor'

import type { criarMovimento } from '../fisica/locomocao'
import type { TrilhaDaMissao, VistaDasIlhas } from './estado-da-cena'
import type { AtividadeAtual, IndicadoresLocais } from './estado-do-jogador'
import { atan2, hypot } from './matematica'
import type { restaurarProgresso } from './progresso'

interface Dependencias {
  atualizarGuia(): void
  atividade: AtividadeAtual
  indicadores: IndicadoresLocais
  trilha: TrilhaDaMissao
  visao: VistaDasIlhas
  bz: number
  editor: ReturnType<typeof criarEditor>
  ez: number
  g: ReturnType<typeof restaurarProgresso>
  island: (z?: number) => 0 | 1
  marcacao: ReturnType<typeof marcadores>
  mov: ReturnType<typeof criarMovimento>
  toast: (t: string) => void
}
export function prepararBussola({
  atualizarGuia,
  atividade,
  indicadores,
  trilha,
  visao,
  bz,
  editor,
  ez,
  g,
  island,
  marcacao,
  mov,
  toast,
}: Dependencias) {
  function orientarBusca(u: Readonly<import('../simulacao').Pose>, i: number) {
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
        atualizarGuia()
        toast('Você já encontrou todos os baús desta ilha!')
      } else {
        rumoBau = heading
        distanciaBau = dst
      }
    }
    marcacao.bussola(rumoBau, distanciaBau)
    if (visao.beacon)
      visao.beacon.visible = !!mov.goal && !atividade.mission && !atividade.ride && !editor.editing
  }

  return { orientarBusca }
}
