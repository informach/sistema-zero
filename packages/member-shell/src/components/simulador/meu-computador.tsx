import { type SimConfig, simConfig } from '@sistemazero/core/activity-games/simulador'
import ambientes from './ambientes.json'
import type { AltoDoLivre } from './index'
import { chaveLivre } from './livre'
import { MesaPessoal } from './pessoal/mesa'

/** A página do Kids seleciona no servidor só o acervo da faixa ativa. O simulador das
 * aulas e bibliotecas não importa este arquivo nem os exemplos de uso livre. */
export function ambienteLivre(faixa: SimConfig['band']) {
  const { base, paineis } = ambientes[faixa]
  return { config: simConfig.parse(base), paineis }
}

export function MeuComputador({
  perfil,
  faixa,
  ...alto
}: { perfil: string; faixa: SimConfig['band'] } & AltoDoLivre) {
  return (
    <div className="kz-pagina-do-pc" data-band={faixa}>
      <MesaPessoal
        key={chaveLivre(perfil, faixa)}
        perfil={perfil}
        {...alto}
        {...ambienteLivre(faixa)}
      />
    </div>
  )
}
