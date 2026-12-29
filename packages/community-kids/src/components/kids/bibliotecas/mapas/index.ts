import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import type { Materia } from '@sistemazero/ui/kids/mapa'
import type { MapasDaMateria } from './tipos'

type Carregar = () => Promise<{ default: MapasDaMateria }>

/** Os desenhos de cada faixa e matéria. Só o da biblioteca aberta é baixado. */
export const MAPAS: Readonly<Record<AgeBand, Readonly<Record<Materia, Carregar>>>> = {
  faisca: {
    empreendedorismo: () =>
      import('./empreendedorismo').then((m) => ({ default: m.mapasDaOficina('faisca') })),
    digitacao: () => import('./digitacao').then((m) => ({ default: m.mapasDeDigitacao('faisca') })),
    matematica: () => import('./faisca-matematica'),
    financas: () => import('./faisca-financas'),
    computacao: () => import('./faisca-computacao'),
  },
  explorador: {
    empreendedorismo: () =>
      import('./empreendedorismo').then((m) => ({ default: m.mapasDaOficina('explorador') })),
    digitacao: () =>
      import('./digitacao').then((m) => ({ default: m.mapasDeDigitacao('explorador') })),
    matematica: () => import('./explorador-matematica'),
    financas: () => import('./explorador-financas'),
    computacao: () => import('./explorador-computacao'),
  },
  construtor: {
    empreendedorismo: () =>
      import('./empreendedorismo').then((m) => ({ default: m.mapasDaOficina('construtor') })),
    digitacao: () =>
      import('./digitacao').then((m) => ({ default: m.mapasDeDigitacao('construtor') })),
    matematica: () => import('./construtor-matematica'),
    financas: () => import('./construtor-financas'),
    computacao: () => import('./construtor-computacao'),
  },
  inventor: {
    empreendedorismo: () =>
      import('./empreendedorismo').then((m) => ({ default: m.mapasDaOficina('inventor') })),
    digitacao: () =>
      import('./digitacao').then((m) => ({ default: m.mapasDeDigitacao('inventor') })),
    matematica: () => import('./inventor-matematica'),
    financas: () => import('./inventor-financas'),
    computacao: () => import('./inventor-computacao'),
  },
  arquiteto: {
    empreendedorismo: () =>
      import('./empreendedorismo').then((m) => ({ default: m.mapasDaOficina('arquiteto') })),
    digitacao: () =>
      import('./digitacao').then((m) => ({ default: m.mapasDeDigitacao('arquiteto') })),
    matematica: () => import('./arquiteto-matematica'),
    financas: () => import('./arquiteto-financas'),
    computacao: () => import('./arquiteto-computacao'),
  },
  visionario: {
    empreendedorismo: () =>
      import('./empreendedorismo').then((m) => ({ default: m.mapasDaOficina('visionario') })),
    digitacao: () =>
      import('./digitacao').then((m) => ({ default: m.mapasDeDigitacao('visionario') })),
    matematica: () => import('./visionario-matematica'),
    financas: () => import('./visionario-financas'),
    computacao: () => import('./visionario-computacao'),
  },
  realizador: {
    empreendedorismo: () =>
      import('./empreendedorismo').then((m) => ({ default: m.mapasDaOficina('realizador') })),
    digitacao: () =>
      import('./digitacao').then((m) => ({ default: m.mapasDeDigitacao('realizador') })),
    matematica: () => import('./realizador-matematica'),
    financas: () => import('./realizador-financas'),
    computacao: () => import('./realizador-computacao'),
  },
}

export type { LugarDesenhado, MapaDesenhado, MapasDaMateria, NivelDoMapa } from './tipos'
