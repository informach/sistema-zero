export * from '../sistemas/construcao/comodos'
export * from '../sistemas/construcao/falas'
export * from '../sistemas/construcao/grade'
export * from '../sistemas/construcao/lote'
export * from '../sistemas/construcao/obra'
export * from '../sistemas/construcao/quintal'
export * from '../sistemas/construcao/telhado'
export * from '../sistemas/geografia-do-arquipelago'
export * from '../sistemas/movimento'
export * from '../sistemas/ponte-do-arquipelago'

import { AVATAR_CATALOG } from '@sistemazero/avatar-quarto/avatar/pack-catalog'
import { mundoPedido } from '../mundo/mundo-escolhido'
import { corpoDoMundo } from '../sistemas/corpo'
// Mesma escala do avatar e do cenário, sem alterar as constantes do jogo clássico.
export const MUNDO = mundoPedido('macro')
export const CORPO = corpoDoMundo(AVATAR_CATALOG, MUNDO)
