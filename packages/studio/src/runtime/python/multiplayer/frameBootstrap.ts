/** Frame metadata only: a successful read does not admit a participant or install Python. */
import { MULTIPLAYER_AUTHORING_VERSION } from '@sistemazero/core/multiplayer'
import type { StudioExecutionIdentity } from '../../types'
import { pythonCanvasExtension } from '../canvasExtension'
import type { PythonExecutionSnapshot } from '../protocol'
import {
  readPgzeroFramePresentation,
  readPygameFramePresentation,
  readRaylib2dFramePresentation,
  readRaylib3dFramePresentation,
} from './pgzeroFramePresentation'
import { readPythonMultiplayerInitialization } from './protocol'
import { readTurtleFramePresentation } from './turtleFramePresentation'

export interface PythonTurtleFrameData {
  readonly initialization: ReturnType<typeof readPythonMultiplayerInitialization>
  readonly presentation: string
}
/**
 * The engines whose protected execution exists (the native turtle, Actor, Sprite or pyray struct
 * binding).
 */
export type PythonNativeFrameEngine =
  | 'python-turtle'
  | 'python-pgzero'
  | 'python-pygame'
  | 'python-raylib-2d'
  | 'python-raylib-3d'
export interface PythonNativeFrameData extends PythonTurtleFrameData {
  readonly engineId: PythonNativeFrameEngine
}

const NEEDS: Record<PythonNativeFrameEngine, string> = {
  'python-turtle': 'Esta partida precisa do Turtle e do Multiplayer disponíveis neste ambiente.',
  'python-pgzero':
    'Esta partida precisa do Pygame Zero e do Multiplayer disponíveis neste ambiente.',
  'python-pygame': 'Esta partida precisa do pygame-ce e do Multiplayer disponíveis neste ambiente.',
  'python-raylib-2d':
    'Esta partida precisa do Raylib 2D e do Multiplayer disponíveis neste ambiente.',
  'python-raylib-3d':
    'Esta partida precisa do Raylib 3D e do Multiplayer disponíveis neste ambiente.',
}
const PRESENTATIONS: Record<
  Exclude<PythonNativeFrameEngine, 'python-turtle'>,
  typeof readPgzeroFramePresentation
> = {
  'python-pgzero': readPgzeroFramePresentation,
  'python-pygame': readPygameFramePresentation,
  'python-raylib-2d': readRaylib2dFramePresentation,
  'python-raylib-3d': readRaylib3dFramePresentation,
}

function read(
  raw: unknown,
  ports: number,
  identity: StudioExecutionIdentity,
  snapshot: PythonExecutionSnapshot,
  accepted: readonly PythonNativeFrameEngine[],
): PythonNativeFrameData | undefined {
  if (raw === undefined && ports === 2) return undefined
  if (ports !== 3 || !raw || typeof raw !== 'object' || Array.isArray(raw))
    throw new Error('Não foi possível preparar esta partida no jogo.')
  const keys = Reflect.ownKeys(raw),
    fields = Object.getOwnPropertyDescriptors(raw)
  const canvas = pythonCanvasExtension(snapshot.configuration.extensions)
  const engineId = accepted.find((engine) => engine === canvas)
  if (
    keys.length !== 2 ||
    keys.some((key) => key !== 'initialization' && key !== 'presentation') ||
    !fields.initialization ||
    !('value' in fields.initialization) ||
    !fields.presentation ||
    !('value' in fields.presentation) ||
    !engineId ||
    !snapshot.configuration.extensions.some(
      (entry) => entry.id === 'multiplayer' && entry.version === MULTIPLAYER_AUTHORING_VERSION,
    )
  )
    throw new Error(NEEDS[engineId ?? accepted[0] ?? 'python-turtle'])
  const initialization = readPythonMultiplayerInitialization(fields.initialization.value, {
    identity,
    engineId,
  })
  const presentation =
    engineId === 'python-turtle'
      ? readTurtleFramePresentation(fields.presentation.value, initialization.rules)
      : PRESENTATIONS[engineId](fields.presentation.value, initialization.rules)
  return Object.freeze({ engineId, initialization, presentation: JSON.stringify(presentation) })
}

/** Turtle only (the MP-30 composition): the result keeps its original two fields. */
export function readPythonTurtleFrameData(
  raw: unknown,
  ports: number,
  identity: StudioExecutionIdentity,
  snapshot: PythonExecutionSnapshot,
): PythonTurtleFrameData | undefined {
  const data = read(raw, ports, identity, snapshot, ['python-turtle'])
  return data
    ? Object.freeze({ initialization: data.initialization, presentation: data.presentation })
    : undefined
}

/**
 * The protected engines (Turtle, Pygame Zero, pygame-ce, Raylib 2D and Raylib 3D). The engine comes
 * only from the validated snapshot's canvas extension; the transient initialization must name that
 * same engine.
 */
export function readPythonNativeFrameData(
  raw: unknown,
  ports: number,
  identity: StudioExecutionIdentity,
  snapshot: PythonExecutionSnapshot,
): PythonNativeFrameData | undefined {
  return read(raw, ports, identity, snapshot, [
    'python-turtle',
    'python-pgzero',
    'python-pygame',
    'python-raylib-2d',
    'python-raylib-3d',
  ])
}
