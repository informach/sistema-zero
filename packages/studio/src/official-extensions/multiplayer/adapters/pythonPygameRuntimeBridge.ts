/**
 * Ponte de apresentação do pygame-ce (MP-41): a ponte de canvas comum
 * (`pythonCanvasRuntimeBridge.ts`) com o motor `python-pygame`. O pygame-ce manda a tela inteira
 * como pixels: a camada não recebe as imagens do jogo, então a aparência é o formato do collider,
 * com a cor, o padrão e o nome da vaga (a ponte recusa `image` na aparência dele).
 */
import {
  createPythonCanvasRuntimeBridge,
  type PythonCanvasAppearance,
  type PythonCanvasBridgeOptions,
  type PythonCanvasPresentationTarget,
  type PythonCanvasRuntimeHost,
  pythonCanvasShapes,
} from './pythonCanvasRuntimeBridge'

export type PythonPygamePresentationTarget = PythonCanvasPresentationTarget
export type PythonPygameAppearance = PythonCanvasAppearance
export type PythonPygameBridgeOptions = PythonCanvasBridgeOptions
export type PythonPygameRuntimeHost = PythonCanvasRuntimeHost<'python-pygame'>

export const pythonPygameShapes = pythonCanvasShapes

export function createPythonPygameRuntimeBridge(
  options: PythonPygameBridgeOptions,
): PythonPygameRuntimeHost {
  return createPythonCanvasRuntimeBridge('python-pygame', options)
}
