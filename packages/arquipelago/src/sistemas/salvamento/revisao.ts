import type { Salvamento, SalvamentoGuardado } from '@sistemazero/arquipelago-contracts'
import { adotarRevisao, mesmosDados } from '../conciliar-salvamento'

export type Transicao = (s: Salvamento) => Salvamento | null
// O serviço decide a revisão. Só reaplicar uma transição econômica local
// quando tanto a revisão quanto a fotografia completa forem as esperadas.
export function reconciliar(
  base: SalvamentoGuardado,
  local: Salvamento,
  enviado: Salvamento | null,
  atual: SalvamentoGuardado,
  comando?: { revisaoBase: number; preparar: Transicao },
) {
  if (atual.revisao < base.revisao) throw Error('A revisão recebida é anterior à base do jogo.')
  if (
    comando &&
    base.salvamento &&
    comando.revisaoBase === base.revisao &&
    atual.revisao === base.revisao + 1
  ) {
    const esperado = comando.preparar(base.salvamento)
    if (esperado && mesmosDados(atual.salvamento, esperado)) {
      const rascunho = comando.preparar(local)
      if (rascunho) return rascunho
    }
  }
  return adotarRevisao(base.salvamento, local, enviado, atual.salvamento)
}
