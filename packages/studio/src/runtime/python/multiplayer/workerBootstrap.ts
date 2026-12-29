/** Worker-side shape/identity check. Admission still requires both actual Frame-owned ports. */
import { copyRuleWireJson, MULTIPLAYER_LIMITS_V1 } from '@sistemazero/core/multiplayer'
import { captureNativeBridgePortFactory } from '@sistemazero/multiplayer-client/bridge'
import type { StudioExecutionIdentity } from '../../types'
import { readPythonExecutionIdentity } from '../frameProtocol'
import type { PythonNativeFrameEngine } from './frameBootstrap'
import { readPythonMultiplayerInitialization } from './protocol'

export interface PythonMultiplayerWorkerMetadata {
  readonly initialization: ReturnType<typeof readPythonMultiplayerInitialization>
  readonly identity: StudioExecutionIdentity
}
export interface PythonMultiplayerWorkerBootstrap extends PythonMultiplayerWorkerMetadata {
  readonly roomPort: MessagePort
  readonly nativePort: MessagePort
}
const capturePort = captureNativeBridgePortFactory(MessagePort.prototype)

export function closePythonBootstrapPorts(ports: readonly MessagePort[]) {
  const errors: unknown[] = []
  for (const port of ports) {
    try {
      capturePort(port).close()
    } catch (error) {
      errors.push(error)
    }
  }
  if (errors.length)
    throw new AggregateError(errors, 'Não foi possível encerrar as portas recebidas.')
}
export function readPythonWorkerBootstrap(
  raw: unknown,
  ports: readonly MessagePort[],
  snapshot: Pick<StudioExecutionIdentity, 'projectId' | 'revision' | 'runtimeManifestSha256'>,
  /** The snapshot's own canvas engine; the transient initialization must name the same one. */
  engineId: PythonNativeFrameEngine = 'python-turtle',
): PythonMultiplayerWorkerBootstrap | undefined {
  if (raw === undefined && ports.length === 0) return undefined
  try {
    if (
      ports.length !== 2 ||
      !ports[0] ||
      !ports[1] ||
      ports[0] === ports[1] ||
      raw === null ||
      typeof raw !== 'object' ||
      Array.isArray(raw)
    )
      throw new Error()
    const fields = Object.getOwnPropertyDescriptors(raw),
      keys = Reflect.ownKeys(raw)
    if (
      keys.length !== 2 ||
      keys.some((key) => key !== 'identity' && key !== 'initialization') ||
      !fields.identity ||
      !('value' in fields.identity) ||
      !fields.initialization ||
      !('value' in fields.initialization)
    )
      throw new Error()
    const copied = copyRuleWireJson(
      fields.identity.value,
      MULTIPLAYER_LIMITS_V1.maxControlEnvelopeBytes,
    )
    if (!copied.ok) throw new Error()
    const identity = readPythonExecutionIdentity(copied.value)
    if (
      !identity ||
      identity.projectId !== snapshot.projectId ||
      identity.revision !== snapshot.revision ||
      identity.runtimeManifestSha256 !== snapshot.runtimeManifestSha256
    )
      throw new Error()
    const initialization = readPythonMultiplayerInitialization(fields.initialization.value, {
      identity,
      engineId,
    })
    return Object.freeze({
      initialization,
      identity: initialization.identity,
      roomPort: ports[0],
      nativePort: ports[1],
    })
  } catch (error) {
    closePythonBootstrapPorts(ports)
    throw new Error('A capacidade da partida não corresponde a este programa.', { cause: error })
  }
}
