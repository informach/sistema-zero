import { FAISCA_BASICO_ISLANDS, FAISCA_BASICO_STOPS } from './basico'
import {
  FAISCA_INTERMEDIARIO_ISLANDS,
  FAISCA_INTERMEDIARIO_STOPS,
  type FaiscaTrailStop,
} from './intermediario'

/**
 * As trilhas públicas da Faísca, uma por biblioteca de jogos. O Kids reconhece a trilha quando
 * TODAS as atividades listadas são paradas dela (pelo título publicado).
 */
export type FaiscaTrail = Readonly<{
  level: 'basico' | 'intermediario'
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
]
