/** Transient presentation only. This never opens a bridge or grants room admission. */
import {
  type EntityDefinition,
  MULTIPLAYER_LIMITS_V1 as limits,
  multiplayerActionChannel,
  type RulesArtifact,
} from '@sistemazero/core/multiplayer'
import { z } from 'zod'
import { TURTLE_RESERVED_CONTROL_KEYS } from '../../../official-extensions/multiplayer/adapters/pythonTurtleRuntimeBridge'
import {
  readTurtlePresentationKey,
  TURTLE_PRESENTATION_LIMITS,
} from '../turtle/presentationProtocol'

const color = z.string().regex(/^#[0-9a-f]{6}$/i)
const field = z
  .string()
  .max(256)
  .regex(/^(?:field|private)\..+$/)
const size = z.number().min(1).max(64)
const id = z.string().min(1).max(limits.maxActionIdChars)
const label = z
  .string()
  .max(TURTLE_PRESENTATION_LIMITS.labelChars)
  .refine((value) =>
    [...value].every((char) => char.charCodeAt(0) >= 32 && char.charCodeAt(0) !== 127),
  )
const appearance = z.discriminatedUnion('role', [
  z
    .object({ role: z.literal('turtle'), size, colorField: field.nullable() })
    .strict()
    .readonly(),
  z
    .object({ role: z.literal('point'), colorField: field, lineField: field, orderField: field })
    .strict()
    .readonly(),
  z
    .object({
      role: z.literal('marker'),
      shape: z.enum(['circle', 'square']),
      size,
      color,
      doneField: field.optional(),
      doneColor: color.optional(),
      label: label.optional(),
    })
    .strict()
    .readonly(),
])
const actionKey = z
  .string()
  .max(32)
  .refine(
    (key) =>
      readTurtlePresentationKey({ key, down: true }) !== undefined &&
      !TURTLE_RESERVED_CONTROL_KEYS.includes(key) &&
      !(key.length === 1 && key !== key.toLowerCase()),
  )
export const TurtleFramePresentationSchema = z
  .object({
    version: z.literal(1),
    appearance: z.array(appearance).max(limits.maxEntities).readonly(),
    palette: z.array(color).min(1).max(limits.maxChoicesPerField).readonly(),
    drawingBudget: z.number().int().min(0).max(TURTLE_PRESENTATION_LIMITS.strokePoints),
    controls: z
      .object({
        movement: z
          .object({
            action: id,
            arity: z.number().int().min(2).max(limits.maxActionValues),
            axes: z.literal(2),
          })
          .strict()
          .readonly()
          .nullable(),
        buttons: z.array(id).max(limits.maxRuleActions).readonly(),
        keys: z.preprocess((raw, context) => {
          if (
            raw !== null &&
            typeof raw === 'object' &&
            Object.keys(raw).some((key) => ['__proto__', 'prototype', 'constructor'].includes(key))
          ) {
            context.addIssue({ code: 'custom', message: 'Tecla reservada.' })
            return z.NEVER
          }
          return raw
        }, z.record(actionKey, id).readonly()),
      })
      .strict()
      .readonly(),
  })
  .strict()
  .readonly()
export type TurtleFramePresentation = z.infer<typeof TurtleFramePresentationSchema>

function invalid(): never {
  throw new Error('Confira a aparência e os controles desta partida antes de abrir o jogo.')
}
function projectedField(definition: EntityDefinition, key: string, kinds: readonly string[]) {
  const dot = key.indexOf('.')
  const scope = key.slice(0, dot) === 'private' ? 'owner' : 'public'
  return definition.fields.some(
    (field) =>
      field.id === key.slice(dot + 1) &&
      field.scope === scope &&
      kinds.includes(field.valueType.kind),
  )
}

/** The caller supplies already-validated rules and bounded JSON from the trusted parent. */
export function readTurtleFramePresentation(
  raw: unknown,
  rules: RulesArtifact,
): TurtleFramePresentation {
  if (typeof raw !== 'string' || raw.length > limits.maxRulesBytes || rules.dimension !== '2d')
    invalid()
  let input: unknown
  try {
    input = JSON.parse(raw)
  } catch {
    invalid()
  }
  const checked = TurtleFramePresentationSchema.safeParse(input)
  if (!checked.success) invalid()
  const data = checked.data
  if (
    data.appearance.length !== rules.entities.length ||
    new Set(data.controls.buttons).size !== data.controls.buttons.length
  )
    invalid()
  let points = 0
  for (let index = 0; index < data.appearance.length; index++) {
    const item = data.appearance[index],
      definition = rules.entities[index]
    if (!item || !definition) invalid()
    if (item.role === 'turtle') {
      if (definition.owner !== 'player') invalid()
      if (
        item.colorField !== null &&
        !projectedField(definition, item.colorField, ['number', 'choice'])
      )
        invalid()
    } else if (item.role === 'point') {
      if (
        !projectedField(definition, item.colorField, ['number', 'choice']) ||
        !projectedField(definition, item.lineField, ['number']) ||
        !projectedField(definition, item.orderField, ['number'])
      )
        invalid()
      points += definition.maxInstances
    } else if (
      (item.doneField === undefined) !== (item.doneColor === undefined) ||
      (item.doneField !== undefined && !projectedField(definition, item.doneField, ['boolean']))
    )
      invalid()
  }
  if (points > data.drawingBudget) invalid()
  const movement = data.controls.movement
  if (movement) {
    const action = rules.actions.find((action) => action.id === movement.action)
    if (
      action?.trigger !== 'input' ||
      multiplayerActionChannel(action) !== 'movement' ||
      action.arguments.length !== movement.arity ||
      !action.arguments.every((argument, index) =>
        index < 2
          ? argument.valueType.kind === 'number' &&
            argument.valueType.minimum === -1 &&
            argument.valueType.maximum === 1
          : argument.valueType.kind === 'boolean',
      )
    )
      invalid()
  }
  for (const button of data.controls.buttons) {
    const action = rules.actions.find((action) => action.id === button)
    if (action?.trigger !== 'input' || action.arguments.length !== 0) invalid()
  }
  if (
    Object.keys(data.controls.keys).length > limits.maxRuleActions ||
    Object.values(data.controls.keys).some((action) => !data.controls.buttons.includes(action))
  )
    invalid()
  return data
}
