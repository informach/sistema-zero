/**
 * O recurso da distribuição Python que traz a execução protegida (quadro, Worker e vínculo nativo)
 * de cada motor com a partida. A extensão `multiplayer` declarada na release não basta: sem o
 * recurso do motor, a execução recusaria a partida depois de a sala abrir.
 *
 * Um só lugar para a sessão do anfitrião (`session.ts`) e o laboratório (`editorHost/labPython.ts`),
 * que recusam antes de abrir sala ou quadro.
 *
 * - Turtle: `python-multiplayer-turtle-v1`.
 * - Pygame Zero: `python-multiplayer-pgzero-v1`.
 * - pygame-ce: `python-multiplayer-pygame-v1`.
 * - Raylib 2D: `python-multiplayer-raylib2d-v1` (o Vector2/Rectangle da criança, MP-42).
 * - Raylib 3D: `python-multiplayer-raylib3d-v1` (o Vector3 da criança, MP-43).
 *
 * Uma release sem a marca do motor não abre aquele motor na partida: o laboratório e a sala online
 * recusam com `python-runtime`, antes de abrir sala ou quadro.
 */
import {
  PYTHON_MULTIPLAYER_PGZERO_FEATURE,
  PYTHON_MULTIPLAYER_PYGAME_FEATURE,
  PYTHON_MULTIPLAYER_RAYLIB2D_FEATURE,
  PYTHON_MULTIPLAYER_RAYLIB3D_FEATURE,
  PYTHON_MULTIPLAYER_TURTLE_FEATURE,
  type StudioPythonRuntimeFeature,
} from '@sistemazero/core/studio/python-runtime-features'
import type { PythonNativeFrameEngine } from './frameBootstrap'

export const PYTHON_MULTIPLAYER_ENGINE_FEATURES: Readonly<
  Record<PythonNativeFrameEngine, StudioPythonRuntimeFeature | null>
> = Object.freeze({
  'python-turtle': PYTHON_MULTIPLAYER_TURTLE_FEATURE,
  'python-pgzero': PYTHON_MULTIPLAYER_PGZERO_FEATURE,
  'python-pygame': PYTHON_MULTIPLAYER_PYGAME_FEATURE,
  'python-raylib-2d': PYTHON_MULTIPLAYER_RAYLIB2D_FEATURE,
  'python-raylib-3d': PYTHON_MULTIPLAYER_RAYLIB3D_FEATURE,
})

/** O nome do motor na frase que pede para atualizar o ambiente Python. */
export const PYTHON_MULTIPLAYER_ENGINE_NAMES: Readonly<Record<PythonNativeFrameEngine, string>> =
  Object.freeze({
    'python-turtle': 'o Turtle',
    'python-pgzero': 'o Pygame Zero',
    'python-pygame': 'o pygame-ce',
    'python-raylib-2d': 'o Raylib 2D',
    'python-raylib-3d': 'o Raylib 3D',
  })

export function isPythonNativeFrameEngine(engine: unknown): engine is PythonNativeFrameEngine {
  return typeof engine === 'string' && Object.hasOwn(PYTHON_MULTIPLAYER_ENGINE_FEATURES, engine)
}
