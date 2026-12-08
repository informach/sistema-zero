import type { CreationSourceMode } from '../ports/creation-source-mode.port'
import { CreationReopenRequiredError, CreationSourceMigratingError } from './creation.errors'

/**
 * Virada, lote V5: a regra única dos transportes canônicos de um sujeito da família (perfil com
 * criador) ou adulto. Só a fonte global em `canonical` deixa passar; o resto recusa com a semântica
 * do V1:
 *
 * - `legacy`: 409 `CREATION_REOPEN_REQUIRED`. O caminho V1 é quem serve; o cliente reabre a criação
 *   pelo caminho de sempre. É o espelho do gravador V1 com a fonte em `canonical` (o mesmo código).
 * - `frozen`: 503 `CREATION_SOURCE_MIGRATING` com `retry-after` (a pausa da virada).
 */
export function canonicalCreationSourceRefusal(mode: CreationSourceMode): Error | null {
  if (mode === 'canonical') return null
  // Lote V6: a recusa em `legacy` leva `creationSource: 'legacy'` (o cliente volta ao V1).
  return mode === 'frozen'
    ? new CreationSourceMigratingError()
    : new CreationReopenRequiredError('legacy')
}
