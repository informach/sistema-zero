import type { Solido, Volume } from '../contratos'
import type { MundoDasIlhas } from '../fisica/mundo'
import type { navegacao } from '../fisica/navegacao'
export interface Espaco {
  solid: Solido
  navegante: Pick<ReturnType<typeof navegacao>, 'mover' | 'remover'>
}
export interface Colisao {
  world: MundoDasIlhas
  body: ReturnType<MundoDasIlhas['criarAvatar']>['body']
  solids: Volume[]
}
