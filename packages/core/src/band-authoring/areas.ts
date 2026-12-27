import type { AgeBand } from '../age-bands/vocabulary'
import type { LearningAreaSlug } from './area-slug'
/** Para quem a área tem trilhas: as crianças (e os adultos que aprendem) ou os pais. */
export const LEARNING_AREA_AUDIENCES = ['learners', 'parents'] as const
export type LearningAreaAudience = (typeof LEARNING_AREA_AUDIENCES)[number]

export interface LearningAreaDefinition {
  readonly slug: LearningAreaSlug
  readonly name: string
  /** A primeira e a última faixa em que a área tem trilha. */
  readonly fromBand: AgeBand
  readonly toBand: AgeBand
  readonly audience: LearningAreaAudience
}

/** As áreas da proposta (a migração da T5 grava estas linhas; depois, a equipe edita no admin). */
export const DEFAULT_LEARNING_AREAS: readonly LearningAreaDefinition[] = [
  {
    slug: 'criacao-de-jogos',
    name: 'Criação de Jogos',
    fromBand: 'faisca',
    toBand: 'realizador',
    audience: 'learners',
  },
  {
    slug: 'computacao',
    name: 'Computação',
    fromBand: 'faisca',
    toBand: 'visionario',
    audience: 'learners',
  },
  {
    slug: 'matematica',
    name: 'Matemática',
    fromBand: 'faisca',
    toBand: 'visionario',
    audience: 'learners',
  },
  {
    slug: 'lingua-portuguesa',
    name: 'Língua Portuguesa',
    fromBand: 'faisca',
    toBand: 'visionario',
    audience: 'learners',
  },
  {
    slug: 'ciencias',
    name: 'Ciências',
    fromBand: 'explorador',
    toBand: 'visionario',
    audience: 'learners',
  },
  { slug: 'arte', name: 'Arte', fromBand: 'faisca', toBand: 'visionario', audience: 'learners' },
  {
    slug: 'emocoes-e-convivencia',
    name: 'Emoções e convivência',
    fromBand: 'faisca',
    toBand: 'visionario',
    audience: 'learners',
  },
  {
    slug: 'para-pais',
    name: 'Para pais',
    fromBand: 'realizador',
    toBand: 'realizador',
    audience: 'parents',
  },
]
