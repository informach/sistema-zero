import type { AdapterPresentationDescriptor } from '../adapter-runtime-contract'

/**
 * Pygame Zero (MP-40): 32 pixels da tela do jogo por unidade do kernel, y para baixo (como as
 * coordenadas dos Actors) e origem do kernel no centro da tela. A ponte inverte o y do kernel só
 * na hora de desenhar.
 */
export const PYTHON_PGZERO_PRESENTATION: AdapterPresentationDescriptor = Object.freeze({
  engineId: 'python-pgzero',
  dimension: '2d',
  unitsPerKernelUnit: 32,
  verticalAxis: 'y-down',
  origin: 'stage-center',
})
