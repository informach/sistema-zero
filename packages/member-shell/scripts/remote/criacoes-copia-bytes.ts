/**
 * Virada, lote V7a: o módulo que o operador manda pelo `railway ssh` para o contêiner do app com o
 * R2 das criações (scripts/criacoes/copiar-bytes.ts o empacota com `conditions: ['react-server']`,
 * para o `server-only` passar, e o roda com o `node` do contêiner). Uma passada pela fila dos bytes
 * da importação; devolve só contagens.
 */
import {
  type CreationHistoryCopyRequest,
  runCreationHistoryCopy,
} from '../../src/server/creation-history-copy-run'

export function run(pedido: CreationHistoryCopyRequest) {
  return runCreationHistoryCopy(pedido)
}
