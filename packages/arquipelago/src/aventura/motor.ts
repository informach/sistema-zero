import { parametrosDasIlhas } from './parametros'

export { planta } from '../sistemas/construcao/comodos'
export { falaDaRecusa } from '../sistemas/construcao/falas'
export {
  arestaDaChave,
  arestaMaisPerto,
  arestasDaAbertura,
  arestasDoTrecho,
  celulaEm,
  chaveDaAresta,
  chavesDosTrechos,
  LARGURA_DA_ABERTURA,
  pontoMaisPerto,
} from '../sistemas/construcao/grade'
export { chaveDaCelula, LOTE_DA_CASA_GRANDE, loteDaCabana } from '../sistemas/construcao/lote'
export {
  aberturaEm,
  apagarParede,
  esticarParede,
  porAbertura,
  tirarAbertura,
  trocarPiso,
} from '../sistemas/construcao/obra'
export {
  apagarCerca,
  apagarNaCelula,
  esticarCerca,
  pintarCaminho,
} from '../sistemas/construcao/quintal'
export { retanguloDoComodo } from '../sistemas/construcao/telhado'
export {
  ARQUIPELAGO,
  alturaDoTerritorio,
  conexaoDaIlha,
  raioDoContorno,
} from '../sistemas/geografia-do-arquipelago'
export { aproximarVelocidade, criarPulo, PERFIS, passoDoPulo } from '../sistemas/movimento'
export { estadoDaPonte, modulosDaPonte } from '../sistemas/ponte-do-arquipelago'

import { AVATAR_CATALOG } from '@sistemazero/avatar-quarto/avatar/pack-catalog'
import { mundoPedido } from '../mundo/mundo-escolhido'
import { corpoDoMundo } from '../sistemas/corpo'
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
