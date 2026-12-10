/** Private parent capability. Never part of a project, snapshot, URL or frame command. */
import type { LocalMultiplayerExecution } from '../../../official-extensions/multiplayer/bridge/localExecution'
import type { StudioExecutionIdentity } from '../../types'
import type { PythonExecutionSnapshot } from '../protocol'

export const PRIVATE_PYTHON_MULTIPLAYER = Symbol('python-multiplayer-admission')
export interface PythonMultiplayerAdmission {
  readonly signal: AbortSignal
  prepare(
    snapshot: PythonExecutionSnapshot,
    identity: StudioExecutionIdentity,
    signal: AbortSignal,
  ): Promise<{
    readonly execution: LocalMultiplayerExecution
    readonly declarationRules: unknown
    readonly presentation: string
  }>
}
export interface PythonMultiplayerPrepareOptions {
  readonly [PRIVATE_PYTHON_MULTIPLAYER]?: PythonMultiplayerAdmission
}
