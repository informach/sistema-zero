/** Frame metadata only: a successful read does not admit a participant or install Python. */
import { MULTIPLAYER_AUTHORING_VERSION } from '@sistemazero/core/multiplayer'
import type { StudioExecutionIdentity } from '../../types'
import { pythonCanvasExtension } from '../canvasExtension'
import type { PythonExecutionSnapshot } from '../protocol'
import { readPythonMultiplayerInitialization } from './protocol'
import { readTurtleFramePresentation } from './turtleFramePresentation'

export interface PythonTurtleFrameData {
  readonly initialization: ReturnType<typeof readPythonMultiplayerInitialization>
  readonly presentation: string
}
export function readPythonTurtleFrameData(
  raw: unknown,
  ports: number,
  identity: StudioExecutionIdentity,
  snapshot: PythonExecutionSnapshot,
): PythonTurtleFrameData | undefined {
  if (raw === undefined && ports === 2) return undefined
  if (ports !== 3 || !raw || typeof raw !== 'object' || Array.isArray(raw))
    throw new Error('Não foi possível preparar esta partida no jogo.')
  const keys = Reflect.ownKeys(raw),
    fields = Object.getOwnPropertyDescriptors(raw)
  if (
    keys.length !== 2 ||
    keys.some((key) => key !== 'initialization' && key !== 'presentation') ||
    !fields.initialization ||
    !('value' in fields.initialization) ||
    !fields.presentation ||
    !('value' in fields.presentation) ||
    pythonCanvasExtension(snapshot.configuration.extensions) !== 'python-turtle' ||
    !snapshot.configuration.extensions.some(
      (entry) => entry.id === 'multiplayer' && entry.version === MULTIPLAYER_AUTHORING_VERSION,
    )
  )
    throw new Error('Esta partida precisa do Turtle e do Multiplayer disponíveis neste ambiente.')
  const initialization = readPythonMultiplayerInitialization(fields.initialization.value, {
    identity,
    engineId: 'python-turtle',
  })
  const presentation = readTurtleFramePresentation(fields.presentation.value, initialization.rules)
  return Object.freeze({ initialization, presentation: JSON.stringify(presentation) })
}
