/**
 * Ponte de apresentação do Pygame Zero (MP-40): a ponte de canvas comum
 * (`pythonCanvasRuntimeBridge.ts`) com o motor `python-pgzero`. Os nomes daqui continuam valendo
 * para quem já os usa.
 */
import {
  createPythonCanvasRuntimeBridge,
  type PythonCanvasAppearance,
  type PythonCanvasBridgeOptions,
  type PythonCanvasPresentationTarget,
  type PythonCanvasRuntimeHost,
  type PythonCanvasShape,
  pythonCanvasShapes,
} from './pythonCanvasRuntimeBridge'

export { PGZERO_INTENT_INTERVAL_MS } from './pythonCanvasRuntimeBridge'

export type PythonPgzeroPresentationTarget = PythonCanvasPresentationTarget
export type PythonPgzeroShape = PythonCanvasShape
export type PythonPgzeroAppearance = PythonCanvasAppearance
export type PythonPgzeroBridgeOptions = PythonCanvasBridgeOptions
export type PythonPgzeroRuntimeHost = PythonCanvasRuntimeHost<'python-pgzero'>

export const pythonPgzeroShapes = pythonCanvasShapes

export function createPythonPgzeroRuntimeBridge(
  options: PythonPgzeroBridgeOptions,
): PythonPgzeroRuntimeHost {
  return createPythonCanvasRuntimeBridge('python-pgzero', options)
}
