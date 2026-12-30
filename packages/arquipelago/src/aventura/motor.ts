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
// A cápsula do catálogo termina abaixo do alto da cabeça. Na aventura, o
// avatar completo precisa parar sob a verga, inclusive no topo do salto.
export const ALTURA_AVATAR = 1.62
export const RECUO_OBSTACULO = 0.08
const base = corpoDoMundo(AVATAR_CATALOG, MUNDO)
const raio = base.raio * (ALTURA_AVATAR / base.medidas.height)
export const CORPO = {
  raio,
  meiaAltura: ALTURA_AVATAR / 2 - raio,
  doCentroAoPe: ALTURA_AVATAR / 2,
  folga: base.folga,
}
export const diametroLivre = (CORPO.raio + CORPO.folga) * 2
