import { FAISCA_AVANCADO_ISLANDS, FAISCA_AVANCADO_STOPS } from './avancado'
import { CONSTRUTOR_ANO_ISLANDS, paradasDoConstrutor } from './construtor-biblioteca'
import { EXPLORADOR_AVANCADO_ISLANDS, EXPLORADOR_AVANCADO_STOPS } from './explorador-avancado'
import { EXPLORADOR_BASICO_ISLANDS, EXPLORADOR_BASICO_STOPS } from './explorador-basico'
import {
  EXPLORADOR_INTERMEDIARIO_ISLANDS,
  EXPLORADOR_INTERMEDIARIO_STOPS,
} from './explorador-intermediario'
import { FAISCA_FINANCAS_BASICO_ISLANDS, FAISCA_FINANCAS_BASICO_STOPS } from './financas'
import { PARADAS_AVANCADAS } from './financas-avancado'
import { PARADAS_FINANCEIRAS } from './financas-intermediario'
import {
  FAISCA_INTERMEDIARIO_ISLANDS,
  FAISCA_INTERMEDIARIO_STOPS,
  type FaiscaTrailStop,
} from './intermediario'
import { FAISCA_BASICO_ISLANDS, FAISCA_BASICO_STOPS } from './trilha-basico'

/**
 * As trilhas públicas dos jogos (Faísca e Explorador), uma por biblioteca. O Kids reconhece a
 * trilha quando TODAS as atividades listadas são paradas dela (pelo título publicado). No
 * Construtor, a trilha tem só as paradas 26 a 39 de cada biblioteca: as 25 primeiras rodam no quadro
 * (`construtor-biblioteca.ts`).
 */
/** As bibliotecas com trilha: os três níveis da Matemática e os três da Educação financeira. */
export type FaiscaTrailLevel =
  | 'basico'
  | 'intermediario'
  | 'avancado'
  | 'financas-basico'
  | 'financas-intermediario'
  | 'financas-avancado'

export type FaiscaTrailPerfil = 'faisca' | 'explorador' | 'construtor'

export type FaiscaTrail = Readonly<{
  /** Faísca (5–6 anos, bolinhas), Explorador (7–8, acampamentos) ou Construtor (9–10). */
  perfil: FaiscaTrailPerfil
  level: FaiscaTrailLevel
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
    perfil: 'faisca',
    level: 'financas-basico',
    islands: FAISCA_FINANCAS_BASICO_ISLANDS,
    stops: FAISCA_FINANCAS_BASICO_STOPS,
  },
  {
    perfil: 'faisca',
    level: 'financas-intermediario',
    islands: FAISCA_FINANCAS_BASICO_ISLANDS,
    stops: PARADAS_FINANCEIRAS,
  },
  {
    perfil: 'faisca',
    level: 'financas-avancado',
    islands: FAISCA_FINANCAS_BASICO_ISLANDS,
    stops: PARADAS_AVANCADAS,
  },
  {
    perfil: 'explorador',
    level: 'intermediario',
    islands: EXPLORADOR_INTERMEDIARIO_ISLANDS,
    stops: EXPLORADOR_INTERMEDIARIO_STOPS,
  },
  {
    perfil: 'explorador',
    level: 'avancado',
    islands: EXPLORADOR_AVANCADO_ISLANDS,
    stops: EXPLORADOR_AVANCADO_STOPS,
  },
  ...(['basico', 'intermediario', 'avancado'] as const).map(
    (level): FaiscaTrail => ({
      perfil: 'construtor',
      level,
      islands: CONSTRUTOR_ANO_ISLANDS,
      stops: paradasDoConstrutor(level),
    }),
  ),
]
