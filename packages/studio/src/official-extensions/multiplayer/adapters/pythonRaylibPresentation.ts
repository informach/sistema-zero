import type { AdapterPresentationDescriptor } from '../adapter-runtime-contract'

/**
 * Raylib 2D (MP-42): 32 pixels da janela do jogo por unidade do kernel, y para baixo (como as
 * coordenadas da tela do Raylib) e origem do kernel no centro da janela, como no pygame-ce. A ponte
 * inverte o y do kernel só na hora de desenhar; a Camera2D do jogo continua sendo do jogo.
 */
export const PYTHON_RAYLIB2D_PRESENTATION: AdapterPresentationDescriptor = Object.freeze({
  engineId: 'python-raylib-2d',
  dimension: '2d',
  unitsPerKernelUnit: 32,
  verticalAxis: 'y-down',
  origin: 'stage-center',
})

/**
 * Raylib 3D (MP-43): 1 unidade do kernel = 1 unidade do mundo do Raylib, y para cima e origem do
 * kernel na origem do mundo; o quaternion `[x, y, z, w]` do kernel é o mesmo do raymath, sem
 * conversão. Câmera, modelo e material são do jogo da criança.
 */
export const PYTHON_RAYLIB3D_PRESENTATION: AdapterPresentationDescriptor = Object.freeze({
  engineId: 'python-raylib-3d',
  dimension: '3d',
  unitsPerKernelUnit: 1,
  verticalAxis: 'y-up',
  origin: 'world-origin',
})
