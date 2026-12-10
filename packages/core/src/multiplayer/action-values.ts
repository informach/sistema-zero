import { multiplayerErrorView } from './errors'
import { MULTIPLAYER_LIMITS_V1 as limits } from './limits'
import {
  type ActionArgument,
  parseSharedValueShape,
  type SharedValue,
} from './rule-bindings.generated'
import { copyRuleWireJson } from './rule-wire'
import type { ParseResult } from './types'

/** Referências usam low16/high16 do ID e da geração, nessa ordem. Não existe conversão com sinal. */
export function actionValuesWidth(arguments_: readonly ActionArgument[]): number {
  return arguments_.reduce(
    (n, argument) =>
      n + (argument.valueType.kind === 'entity-ref' ? limits.actionEntityReferenceWords : 1),
    0,
  )
}
function invalid<T>(): ParseResult<T> {
  return {
    ok: false,
    diagnostics: [
      {
        code: 'RULES_INVALID',
        path: '$',
        message: multiplayerErrorView('RULES_INVALID', 'child').message,
      },
    ],
  }
}
const radix = 2 ** limits.actionReferenceWordBits
const isWord = (value: number | undefined): value is number =>
  value !== undefined && Number.isInteger(value) && value >= 0 && value < radix
const isWireNumbers = (value: unknown): value is number[] =>
  Array.isArray(value) &&
  value.every(
    (v) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= limits.maxNumericMagnitude,
  )

/** Descritores vêm de validateRules. O vetor recebido continua sem autorização de propriedade. */
export function decodeActionValues(
  arguments_: readonly ActionArgument[],
  input: unknown,
): ParseResult<readonly SharedValue[]> {
  const copied = copyRuleWireJson(input, limits.maxControlEnvelopeBytes)
  if (
    !copied.ok ||
    !isWireNumbers(copied.value) ||
    copied.value.length > limits.maxActionValues ||
    copied.value.length !== actionValuesWidth(arguments_)
  )
    return invalid()
  const wire = copied.value,
    values: SharedValue[] = []
  let offset = 0
  for (const argument of arguments_) {
    const type = argument.valueType,
      value = wire[offset++]
    if (value === undefined) return invalid()
    switch (type.kind) {
      case 'number':
        if (value < type.minimum || value > type.maximum) return invalid()
        values.push(value)
        break
      case 'boolean':
        if (value !== 0 && value !== 1) return invalid()
        values.push(value === 1)
        break
      case 'choice':
        if (!type.options.some((option) => option.id === value)) return invalid()
        values.push({ kind: 'choice', id: value })
        break
      case 'player-ref':
        if (!Number.isInteger(value) || value < 1 || value > limits.playersPerRoom) return invalid()
        {
          const parsed = parseSharedValueShape({ kind: 'player-ref', slot: value })
          if (!parsed.ok) return invalid()
          values.push(parsed.value)
        }
        break
      case 'entity-ref': {
        const idHigh = wire[offset++],
          generationLow = wire[offset++],
          generationHigh = wire[offset++]
        if (!isWord(value) || !isWord(idHigh) || !isWord(generationLow) || !isWord(generationHigh))
          return invalid()
        const entityId = value + idHigh * radix,
          generation = generationLow + generationHigh * radix
        if (entityId < 1 || generation < 1) return invalid()
        values.push({ kind: 'entity-ref', entityId, generation })
        break
      }
    }
  }
  return { ok: true, value: values }
}

export function encodeActionValues(
  arguments_: readonly ActionArgument[],
  input: unknown,
): ParseResult<readonly number[]> {
  const copied = copyRuleWireJson(input, limits.maxControlEnvelopeBytes)
  if (
    !copied.ok ||
    !Array.isArray(copied.value) ||
    copied.value.length !== arguments_.length ||
    actionValuesWidth(arguments_) > limits.maxActionValues
  )
    return invalid()
  const wire: number[] = []
  for (const [i, argument] of arguments_.entries()) {
    const parsed = parseSharedValueShape(copied.value[i])
    if (!parsed.ok) return invalid()
    const value = parsed.value,
      type = argument.valueType
    switch (type.kind) {
      case 'number':
        if (typeof value !== 'number' || value < type.minimum || value > type.maximum)
          return invalid()
        wire.push(value)
        break
      case 'boolean':
        if (typeof value !== 'boolean') return invalid()
        wire.push(value ? 1 : 0)
        break
      case 'choice':
        if (
          typeof value !== 'object' ||
          value.kind !== 'choice' ||
          !type.options.some((o) => o.id === value.id)
        )
          return invalid()
        wire.push(value.id)
        break
      case 'player-ref':
        if (typeof value !== 'object' || value.kind !== 'player-ref') return invalid()
        wire.push(value.slot)
        break
      case 'entity-ref': {
        if (typeof value !== 'object' || value.kind !== 'entity-ref' || value.entityId < 1)
          return invalid()
        wire.push(
          value.entityId % radix,
          Math.floor(value.entityId / radix),
          value.generation % radix,
          Math.floor(value.generation / radix),
        )
        break
      }
    }
  }
  return { ok: true, value: wire }
}
