import type { AdapterPresentationDescriptor } from '../adapter-runtime-contract'

/**
 * Turtle (MP-39): 20 pixels da tela do Turtle por unidade do kernel, y para cima (como as
 * coordenadas do `turtle.goto`) e origem no centro da tela. A ponte converte para o espaço do
 * canvas (y para baixo) só na hora de desenhar.
 */
export const PYTHON_TURTLE_PRESENTATION: AdapterPresentationDescriptor = Object.freeze({
  engineId: 'python-turtle',
  dimension: '2d',
  unitsPerKernelUnit: 20,
  verticalAxis: 'y-up',
  origin: 'stage-center',
})
