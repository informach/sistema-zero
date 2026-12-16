import { FAISCA_AVANCADO_ISLANDS, FAISCA_AVANCADO_STOPS } from './avancado'
import { FAISCA_BASICO_ISLANDS, FAISCA_BASICO_STOPS } from './basico'
import { FAISCA_FINANCAS_BASICO_ISLANDS, FAISCA_FINANCAS_BASICO_STOPS } from './financas'
import { PARADAS_AVANCADAS } from './financas-avancado'
import { PARADAS_FINANCEIRAS } from './financas-intermediario'
import {
  FAISCA_INTERMEDIARIO_ISLANDS,
  FAISCA_INTERMEDIARIO_STOPS,
  type FaiscaTrailStop,
} from './intermediario'

/**
 * As trilhas públicas da Faísca, uma por biblioteca de jogos. O Kids reconhece a trilha quando
 * TODAS as atividades listadas são paradas dela (pelo título publicado).
 */
/** As bibliotecas com trilha: os três níveis da Matemática e os três da Educação financeira. */
export type FaiscaTrailLevel =
  | 'basico'
  | 'intermediario'
  | 'avancado'
  | 'financas-basico'
  | 'financas-intermediario'
  | 'financas-avancado'

export type FaiscaTrail = Readonly<{
  level: FaiscaTrailLevel
  islands: readonly Readonly<{ number: number; title: string }>[]
  stops: readonly FaiscaTrailStop[]
}>

export const FAISCA_TRAILS: readonly FaiscaTrail[] = [
  { level: 'basico', islands: FAISCA_BASICO_ISLANDS, stops: FAISCA_BASICO_STOPS },
  {
    level: 'intermediario',
    islands: FAISCA_INTERMEDIARIO_ISLANDS,
    stops: FAISCA_INTERMEDIARIO_STOPS,
  },
  { level: 'avancado', islands: FAISCA_AVANCADO_ISLANDS, stops: FAISCA_AVANCADO_STOPS },
  {
    level: 'financas-basico',
    islands: FAISCA_FINANCAS_BASICO_ISLANDS,
    stops: FAISCA_FINANCAS_BASICO_STOPS,
  },
  {
    level: 'financas-intermediario',
    islands: FAISCA_FINANCAS_BASICO_ISLANDS,
    stops: PARADAS_FINANCEIRAS,
  },
  { level: 'financas-avancado', islands: FAISCA_FINANCAS_BASICO_ISLANDS, stops: PARADAS_AVANCADAS },
]
