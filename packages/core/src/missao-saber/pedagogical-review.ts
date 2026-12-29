/**
 * Curadoria editorial privada do acervo completo. Usada pelos geradores e conferências.
 * O importador de modelos no Admin usa pilot-pedagogical-review, sem carregar todo este catálogo.
 * Não reexportar no barrel público nem importar este catálogo no player infantil.
 */
import acervoFinal from './classification-data/acervo-final.json'
import acervoInicial from './classification-data/acervo-inicial.json'
import avaliacoes from './classification-data/avaliacoes.json'
import laboratorios from './classification-data/laboratorios.json'
import pilotoPecas from './classification-data/piloto-pecas.json'
import { createMissaoSaberPedagogicalReviewCatalog } from './pedagogical-review-catalog'

export {
  MISSAO_SABER_BNCC_SOURCES,
  MISSAO_SABER_CLASSIFICATION_REVISION,
  type MissaoSaberPedagogicalReview,
} from './pedagogical-review-catalog'

const catalog = createMissaoSaberPedagogicalReviewCatalog([
  ...acervoInicial,
  ...acervoFinal,
  ...laboratorios,
  ...pilotoPecas,
  ...avaliacoes,
])

export const MISSAO_SABER_PEDAGOGICAL_REVIEW = catalog.reviews
export const missaoSaberPedagogicalReview = catalog.review
export const missaoSaberPedagogicalClassifications = catalog.classifications
export const missaoSaberPedagogicalClassification = catalog.classification
export const missaoSaberCurricularReferences = catalog.curricularReferences
