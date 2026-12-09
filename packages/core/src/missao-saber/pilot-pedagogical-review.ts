/** Curadoria privada dos nove modelos do Admin; mantém o restante do acervo fora do navegador. */
import pilotoPecas from './classification-data/piloto-pecas.json'
import { createMissaoSaberPedagogicalReviewCatalog } from './pedagogical-review-catalog'

const namespace = 'informach.missao-saber'
const catalog = createMissaoSaberPedagogicalReviewCatalog(
  pilotoPecas.filter((entry) => entry.sourceNamespace === namespace),
)

export function missaoSaberPilotPedagogicalClassifications(key: string) {
  return catalog.classifications(namespace, key)
}

export function missaoSaberPilotCurricularReferences(key: string) {
  return catalog.curricularReferences(namespace, key)
}
