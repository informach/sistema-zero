/**
 * Pontes de apresentação do Raylib 2D (MP-42) e do Raylib 3D (MP-43): a ponte de canvas comum
 * (`pythonCanvasRuntimeBridge.ts`) com o motor de cada extensão. O Raylib desenha o próprio
 * personagem no WebGL dele: a camada não recebe as texturas nem os modelos do jogo, então a
 * aparência é o formato do collider, com a cor, o padrão e o nome da vaga (a ponte recusa `image`).
 * No 3D o ator vai com as coordenadas do mundo e a camada o projeta com a câmera do jogo.
 */
import {
  createPythonCanvasRuntimeBridge,
  type PythonCanvasAppearance,
  type PythonCanvasBridgeOptions,
  type PythonCanvasPresentationTarget,
  type PythonCanvasRuntimeHost,
  pythonCanvasShapes,
} from './pythonCanvasRuntimeBridge'

export type PythonRaylibPresentationTarget = PythonCanvasPresentationTarget
export type PythonRaylibAppearance = PythonCanvasAppearance
export type PythonRaylibBridgeOptions = PythonCanvasBridgeOptions
export type PythonRaylib2dRuntimeHost = PythonCanvasRuntimeHost<'python-raylib-2d'>
export type PythonRaylib3dRuntimeHost = PythonCanvasRuntimeHost<'python-raylib-3d'>

export const pythonRaylibShapes = pythonCanvasShapes

export function createPythonRaylib2dRuntimeBridge(
  options: PythonRaylibBridgeOptions,
): PythonRaylib2dRuntimeHost {
  return createPythonCanvasRuntimeBridge('python-raylib-2d', options)
}

export function createPythonRaylib3dRuntimeBridge(
  options: PythonRaylibBridgeOptions,
): PythonRaylib3dRuntimeHost {
  return createPythonCanvasRuntimeBridge('python-raylib-3d', options)
}
