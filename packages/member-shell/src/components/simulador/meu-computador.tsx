import { type SimConfig, simConfig } from '@sistemazero/core/activity-games/simulador'
import ambientes from './ambientes.json'
import { ComputadorPessoal } from './index'
import { chaveLivre } from './livre'

/** A página do Kids seleciona no servidor só o acervo da faixa ativa. O simulador das
 * aulas e bibliotecas não importa este arquivo nem os exemplos de uso livre. */
export function ambienteLivre(faixa: SimConfig['band']) {
  const { base, paineis } = ambientes[faixa]
  return { config: simConfig.parse(base), paineis }
}

export function MeuComputador({ perfil, faixa }: { perfil: string; faixa: SimConfig['band'] }) {
  return (
    <ComputadorPessoal key={chaveLivre(perfil, faixa)} perfil={perfil} {...ambienteLivre(faixa)} />
  )
}
