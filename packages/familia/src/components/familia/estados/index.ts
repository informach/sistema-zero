/**
 * Os estados da Mesa da família (lote 7, prancha `Estados`): um padrão só para carregar, vazio,
 * falha parcial, recurso fechado, salvo com Desfazer e sucesso calmo. As frases e as regras puras
 * ficam em `lib/estados.ts`. A faixa da equipe é o `ImpersonationBanner skin="mesa"` do
 * member-shell, e o 404/erro o `StatusScreen`.
 */
export { Bloco, Carregando } from './carregando'
export { FalhaParcial } from './falha-parcial'
export { RecursoFechado } from './recurso-fechado'
export {
  type AvisoSalvo,
  type NovoAvisoSalvo,
  SalvoComDesfazer,
  type SalvoComDesfazerControle,
  useSalvoComDesfazer,
} from './salvo-com-desfazer'
export { SucessoCalmo } from './sucesso-calmo'
export { type AcaoDoVazio, Vazio } from './vazio'
