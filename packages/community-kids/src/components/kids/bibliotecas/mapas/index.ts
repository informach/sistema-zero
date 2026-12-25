import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import type { Materia } from '@sistemazero/ui/kids/mapa'
import type { MapasDaMateria } from './tipos'

type Carregar = () => Promise<{ default: MapasDaMateria }>

/** Os 21 desenhos, um arquivo por faixa e matéria. Só o da biblioteca aberta é baixado. */
export const MAPAS: Readonly<Record<AgeBand, Readonly<Record<Materia, Carregar>>>> = {
  faisca: {
    matematica: () => import('./faisca-matematica'),
    financas: () => import('./faisca-financas'),
    computacao: () => import('./faisca-computacao'),
  },
  explorador: {
    matematica: () => import('./explorador-matematica'),
    financas: () => import('./explorador-financas'),
    computacao: () => import('./explorador-computacao'),
  },
  construtor: {
    matematica: () => import('./construtor-matematica'),
    financas: () => import('./construtor-financas'),
    computacao: () => import('./construtor-computacao'),
  },
  inventor: {
    matematica: () => import('./inventor-matematica'),
    financas: () => import('./inventor-financas'),
    computacao: () => import('./inventor-computacao'),
  },
  arquiteto: {
    matematica: () => import('./arquiteto-matematica'),
    financas: () => import('./arquiteto-financas'),
    computacao: () => import('./arquiteto-computacao'),
  },
  visionario: {
    matematica: () => import('./visionario-matematica'),
    financas: () => import('./visionario-financas'),
    computacao: () => import('./visionario-computacao'),
  },
  realizador: {
    matematica: () => import('./realizador-matematica'),
    financas: () => import('./realizador-financas'),
    computacao: () => import('./realizador-computacao'),
  },
}

export type { LugarDesenhado, MapaDesenhado, MapasDaMateria, NivelDoMapa } from './tipos'
