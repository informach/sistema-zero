import type { AdapterPresentationDescriptor } from '../adapter-runtime-contract'

/**
 * pygame-ce (MP-41): 32 pixels da tela do jogo por unidade do kernel, y para baixo (como as
 * coordenadas da Surface) e origem do kernel no centro da tela, como no Pygame Zero. A ponte
 * inverte o y do kernel só na hora de desenhar.
 */
export const PYTHON_PYGAME_PRESENTATION: AdapterPresentationDescriptor = Object.freeze({
  engineId: 'python-pygame',
  dimension: '2d',
  unitsPerKernelUnit: 32,
  verticalAxis: 'y-down',
  origin: 'stage-center',
})
