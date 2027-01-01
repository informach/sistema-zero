import { parametrosDasIlhas } from '../parametros'

export { aproximarVelocidade, criarPulo, PERFIS, passoDoPulo } from '../../sistemas/movimento'

import { AVATAR_CATALOG } from '@sistemazero/avatar-quarto/avatar/pack-catalog'
import { mundoPedido } from '../../mundo/mundo-escolhido'
import { corpoDoMundo } from '../../sistemas/corpo'
// Mesma escala do avatar e do cenário, sem alterar as constantes do jogo clássico.
export const MUNDO = mundoPedido(parametrosDasIlhas.mundo)
// A cápsula do catálogo termina abaixo do alto da cabeça. Na aventura, o
// avatar completo precisa parar sob a verga, inclusive no topo do salto.
export const ALTURA_AVATAR = parametrosDasIlhas.corpo.alturaM
export const RECUO_OBSTACULO = parametrosDasIlhas.corpo.recuoM
const base = corpoDoMundo(AVATAR_CATALOG, MUNDO)
const raio = base.raio * (ALTURA_AVATAR / base.medidas.height)
export const CORPO = {
  raio,
  meiaAltura: ALTURA_AVATAR / 2 - raio,
  doCentroAoPe: ALTURA_AVATAR / 2,
  folga: base.folga,
}
export const diametroLivre = (CORPO.raio + CORPO.folga) * 2
