import type { Receptores } from '../interface/despacho'
import { continuar } from '../interface/despacho'
import type { TrilhaDaMissao } from './estado-da-cena'
import type { AtividadeAtual } from './estado-do-jogador'

interface Dependencias {
  atividade: AtividadeAtual
  trilha: TrilhaDaMissao
  concluirTravessia: () => void
  desembarcar: () => void
  goQuest: () => void
  proximity: (force?: boolean) => void
  visit: (i: number, j: number) => true | void
}
export function acaoDesembarque({
  atividade,
  trilha,
  concluirTravessia,
  desembarcar,
  goQuest,
  proximity,
  visit,
}: Dependencias): Receptores['desembarque'] {
  return function desembarque(id, v) {
    if (id === 'exitride' && atividade.ride?.tipoParque) return desembarcar()
    if (id === 'exitride' && atividade.ride) {
      const anterior = atividade.ride,
        { type } = anterior
      atividade.ride = null
      if (type === 'voo') {
        visit(anterior.parada >> 1, 13 + (anterior.parada % 2))
        return
      }
      if (type === 'bridge') {
        trilha.started = -50
        for (const o of trilha.spans) o.visible = true
        goQuest()
        return
      }
      if (type === 'cross') return concluirTravessia()
      if (type === 'sail') visit(anterior.i === 1 ? 1 : 0, [5, 2, 15][anterior.i]!)
      else if (type === 'night') visit(1, 1)
      else if (type === 'look') visit(1, 5)
      proximity(true)
      return
    }
    return continuar
  }
}
