import {
  aplicar,
  type PedidoPatio,
  primeiro,
  type Registro,
} from '@sistemazero/arquipelago-contracts/patio/registro'
import type { Jogador } from '../domain/jogador'
import { SomenteLeituraError } from './erros'

export interface ArmazemPatio {
  ler(perfil: string): Promise<Registro | null>
  substituir(perfil: string, base: number, proximo: Registro): Promise<boolean>
}
export class ServicoPatio {
  constructor(
    private readonly repo: ArmazemPatio,
    private readonly perfis: ReadonlySet<string>,
  ) {}
  async executar(j: Jogador, pedido?: PedidoPatio) {
    if (j.publico !== 'kids' || !this.perfis.has(j.id)) return null
    if (pedido && j.somenteLeitura) throw new SomenteLeituraError()
    const atual = (await this.repo.ler(j.id)) ?? primeiro()
    if (!pedido) return { ok: true, registro: atual }
    const proximo = aplicar(atual, pedido)
    if (!proximo) return { ok: false, registro: atual }
    if (proximo === atual || (await this.repo.substituir(j.id, atual.revisao, proximo)))
      return { ok: true, registro: proximo }
    const concorrente = (await this.repo.ler(j.id)) ?? primeiro()
    return { ok: concorrente.ultimo === pedido.id, registro: concorrente }
  }
}
