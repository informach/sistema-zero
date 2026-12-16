import { FAISCA_AVANCADO_ISLANDS, FAISCA_AVANCADO_STOPS } from './avancado'
import { FAISCA_BASICO_ISLANDS, FAISCA_BASICO_STOPS } from './basico'
import { EXPLORADOR_BASICO_ISLANDS, EXPLORADOR_BASICO_STOPS } from './explorador-basico'
import {
  EXPLORADOR_INTERMEDIARIO_ISLANDS,
  EXPLORADOR_INTERMEDIARIO_STOPS,
} from './explorador-intermediario'
import {
  FAISCA_INTERMEDIARIO_ISLANDS,
  FAISCA_INTERMEDIARIO_STOPS,
  type FaiscaTrailStop,
} from './intermediario'

/**
 * As trilhas públicas dos jogos (Faísca e Explorador), uma por biblioteca. O Kids reconhece a
 * trilha quando TODAS as atividades listadas são paradas dela (pelo título publicado).
 */
export type FaiscaTrail = Readonly<{
  /** Faísca (5–6 anos, bolinhas) ou Explorador (7–8 anos, algarismos e acampamentos). */
  perfil: 'faisca' | 'explorador'
  level: 'basico' | 'intermediario' | 'avancado'
  islands: readonly Readonly<{ number: number; title: string }>[]
  stops: readonly FaiscaTrailStop[]
}>

export const FAISCA_TRAILS: readonly FaiscaTrail[] = [
  { perfil: 'faisca', level: 'basico', islands: FAISCA_BASICO_ISLANDS, stops: FAISCA_BASICO_STOPS },
  {
    perfil: 'faisca',
    level: 'intermediario',
    islands: FAISCA_INTERMEDIARIO_ISLANDS,
    stops: FAISCA_INTERMEDIARIO_STOPS,
  },
  {
    perfil: 'faisca',
    level: 'avancado',
    islands: FAISCA_AVANCADO_ISLANDS,
    stops: FAISCA_AVANCADO_STOPS,
  },
  {
    perfil: 'explorador',
    level: 'basico',
    islands: EXPLORADOR_BASICO_ISLANDS,
    stops: EXPLORADOR_BASICO_STOPS,
  },
  {
    perfil: 'explorador',
    level: 'intermediario',
    islands: EXPLORADOR_INTERMEDIARIO_ISLANDS,
    stops: EXPLORADOR_INTERMEDIARIO_STOPS,
  },
]
