import {
  copyRuleWireJson,
  MULTIPLAYER_LIMITS_V1 as limits,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { captureConfirmedAuthoringState } from '@sistemazero/multiplayer-client/authoring'
import type { StudioExecutionIdentity } from '../../types'
import { isPythonCanvasExtension, type PythonCanvasExtension } from '../canvasExtension'
import { readPythonExecutionIdentity, samePythonExecutionIdentity } from '../frameProtocol'

export const PYTHON_MULTIPLAYER_PROTOCOL = 1
const fields = [
  'version',
  'identity',
  'engineId',
  'rules',
  'declarationRules',
  'context',
  'initial',
] as const
const identityFields = [
  'projectId',
  'revision',
  'runtimeManifestSha256',
  'instanceId',
  'runId',
  'writerEpoch',
] as const
const ownKeys = Reflect.ownKeys
const descriptors = Object.getOwnPropertyDescriptors
const prototype = Object.getPrototypeOf
const plain = Object.prototype
const setPrototype = Object.setPrototypeOf
const freeze = Object.freeze

export class PythonMultiplayerInitializationError extends Error {
  readonly code = 'PYTHON_MULTIPLAYER_INIT_INVALID'
  constructor() {
    super('A partida recebida não corresponde a esta execução do jogo.')
    this.name = 'PythonMultiplayerInitializationError'
  }
}
function invalid(): never {
  throw new PythonMultiplayerInitializationError()
}

function dataFields(raw: unknown, allowed: readonly string[]) {
  if (
    raw === null ||
    typeof raw !== 'object' ||
    Array.isArray(raw) ||
    (prototype(raw) !== plain && prototype(raw) !== null)
  )
    return invalid()
  const keys = ownKeys(raw)
  if (
    keys.length !== allowed.length ||
    keys.some((key) => typeof key !== 'string' || !allowed.includes(key))
  )
    return invalid()
  const properties = descriptors(raw)
  const result: Record<string, unknown> = {}
  for (const key of allowed) {
    const field = properties[key]
    if (!field?.enumerable || !('value' in field)) return invalid()
    result[key] = field.value
  }
  return result
}

/** Transient metadata only. A successful read is NOT a port admission, runtime approval or licence.
 * The caller must separately own the current execution and complete its actual bridge handshake.
 * Component budgets preserve the full rules and checkpoint allowances without an extra wrapper cap.
 */
export function readPythonMultiplayerInitialization(
  raw: unknown,
  expected: {
    readonly identity: StudioExecutionIdentity
    readonly engineId: PythonCanvasExtension
  },
) {
  try {
    const fields_ = dataFields(raw, fields)
    if (
      fields_.version !== PYTHON_MULTIPLAYER_PROTOCOL ||
      !isPythonCanvasExtension(fields_.engineId) ||
      fields_.engineId !== expected.engineId
    )
      return invalid()
    const identityCopy = copyRuleWireJson(fields_.identity, limits.maxControlEnvelopeBytes)
    if (!identityCopy.ok) return invalid()
    dataFields(identityCopy.value, identityFields)
    const identity = readPythonExecutionIdentity(identityCopy.value)
    if (!identity || !samePythonExecutionIdentity(identity, expected.identity)) return invalid()
    const context = copyRuleWireJson(fields_.context, limits.maxControlEnvelopeBytes)
    if (!context.ok) return invalid()
    // This is the SDK's own projection/identity/hash/effect validation, not a second decoder.
    const captured = captureConfirmedAuthoringState({
      rules: fields_.rules,
      context: context.value,
      initial: fields_.initial,
    })
    const declaration = validateRules(fields_.declarationRules)
    const dimension = fields_.engineId === 'python-raylib-3d' ? '3d' : '2d'
    if (
      !declaration.ok ||
      captured.rules.dimension !== dimension ||
      declaration.value.dimension !== dimension
    )
      return invalid()
    const initialized = {
      version: PYTHON_MULTIPLAYER_PROTOCOL,
      identity,
      engineId: fields_.engineId,
      rules: captured.rules,
      declarationRules: declaration.value,
      context: captured.context,
      initial: captured.initial,
    } as const
    setPrototype(initialized, null)
    return freeze(initialized)
  } catch {
    return invalid()
  }
}

export type PythonMultiplayerInitialization = ReturnType<typeof readPythonMultiplayerInitialization>
