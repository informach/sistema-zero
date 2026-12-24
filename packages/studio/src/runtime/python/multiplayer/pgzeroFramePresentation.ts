/**
 * Transient Pygame Zero, pygame-ce and Raylib presentation only (the MP-40 layer, shared by the
 * canvas engines): the appearance of each rule definition and the controls, written by the editor
 * (`labPgzeroPresentation`, `labPygamePresentation`, `labRaylibPresentation`) and read again here
 * with the already-validated rules before any presentation batch exists. It never opens a bridge or
 * grants room admission, and nothing here reaches the project document.
 */
import {
  type EntityDefinition,
  MULTIPLAYER_LIMITS_V1 as limits,
  multiplayerActionChannel,
  type RulesArtifact,
} from '@sistemazero/core/multiplayer'
import { z } from 'zod'
import {
  isPythonCanvasScenery,
  pythonCanvasShapes,
} from '../../../official-extensions/multiplayer/adapters/pythonCanvasRuntimeBridge'
import {
  isPgzeroPresentationImage,
  isPgzeroPresentationKey,
  isPgzeroPresentationText,
  PGZERO_PRESENTATION_LIMITS,
} from '../pgzero/presentationProtocol'

/**
 * Keys the Pygame Zero bridge already owns: movement (arrows and WASD) and the personal camera.
 * An action key there would be both a movement and a button.
 */
export const PGZERO_RESERVED_CONTROL_KEYS: readonly string[] = Object.freeze([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'a',
  'd',
  'w',
  's',
  'c',
])

const color = z.string().regex(/^#[0-9a-f]{6}$/i)
const id = z.string().min(1).max(limits.maxActionIdChars)
const label = z
  .string()
  .refine((value) => isPgzeroPresentationText(value, PGZERO_PRESENTATION_LIMITS.labelChars))
const image = z.string().refine((value) => isPgzeroPresentationImage(value))
const field = z
  .string()
  .max(256)
  .regex(/^(?:field|private)\..+$/)
const appearance = z.discriminatedUnion('role', [
  z
    .object({ role: z.literal('player'), image: image.optional() })
    .strict()
    .readonly(),
  z
    .object({
      role: z.literal('item'),
      color,
      pattern: z.enum(['solid', 'stripes', 'dots', 'checks']).optional(),
      label: label.optional(),
      image: image.optional(),
      hiddenField: field.optional(),
      scenery: z.literal(true).optional(),
    })
    .strict()
    .readonly(),
])
const actionKey = z
  .string()
  .max(24)
  .refine(
    (key) =>
      isPgzeroPresentationKey(key) &&
      !PGZERO_RESERVED_CONTROL_KEYS.includes(key) &&
      !(key.length === 1 && key !== key.toLowerCase()),
  )
export const PgzeroFramePresentationSchema = z
  .object({
    version: z.literal(1),
    appearance: z.array(appearance).max(limits.maxEntities).readonly(),
    palette: z.array(color).min(1).max(limits.maxChoicesPerField).readonly(),
    controls: z
      .object({
        movement: z
          .object({
            action: id,
            arity: z.number().int().min(2).max(limits.maxActionValues),
            // Raylib 3D: a movement of three axes (x, y, z) is allowed there only.
            axes: z.union([z.literal(2), z.literal(3)]),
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
export type PgzeroFramePresentation = z.infer<typeof PgzeroFramePresentationSchema>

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
export function readPgzeroFramePresentation(
  raw: unknown,
  rules: RulesArtifact,
): PgzeroFramePresentation {
  return readCanvasFramePresentation(raw, rules, 'python-pgzero')
}

/**
 * pygame-ce: the same layer and controls. Its screen arrives as pixels and the layer never
 * receives the game's images, so an appearance with `image` is refused here (the bridge would
 * refuse it after the room opened).
 */
export function readPygameFramePresentation(
  raw: unknown,
  rules: RulesArtifact,
): PgzeroFramePresentation {
  return readCanvasFramePresentation(raw, rules, 'python-pygame')
}

/**
 * Raylib 2D (MP-42): the same layer and controls as pygame-ce, over the Raylib WebGL screen. The
 * game draws the bound struct itself, so an appearance with `image` is refused here too.
 */
export function readRaylib2dFramePresentation(
  raw: unknown,
  rules: RulesArtifact,
): PgzeroFramePresentation {
  return readCanvasFramePresentation(raw, rules, 'python-raylib-2d')
}

/**
 * Raylib 3D (MP-43): the same layer, projected with the game's 3D camera; 3D rules only, the
 * movement may have two or three axes, and no appearance image.
 */
export function readRaylib3dFramePresentation(
  raw: unknown,
  rules: RulesArtifact,
): PgzeroFramePresentation {
  return readCanvasFramePresentation(raw, rules, 'python-raylib-3d')
}

function readCanvasFramePresentation(
  raw: unknown,
  rules: RulesArtifact,
  engine: 'python-pgzero' | 'python-pygame' | 'python-raylib-2d' | 'python-raylib-3d',
): PgzeroFramePresentation {
  const dimension = engine === 'python-raylib-3d' ? '3d' : '2d'
  if (typeof raw !== 'string' || raw.length > limits.maxRulesBytes || rules.dimension !== dimension)
    invalid()
  let input: unknown
  try {
    input = JSON.parse(raw)
  } catch {
    invalid()
  }
  const checked = PgzeroFramePresentationSchema.safeParse(input)
  if (!checked.success) invalid()
  const data = checked.data
  if (
    data.appearance.length !== rules.entities.length ||
    new Set(data.controls.buttons).size !== data.controls.buttons.length
  )
    invalid()
  // The layer sizes every actor by its declared collider, never by an image: without one the
  // bridge would refuse the presentation after the room had already opened.
  const shapes = pythonCanvasShapes(rules)
  for (let index = 0; index < data.appearance.length; index++) {
    const item = data.appearance[index],
      definition = rules.entities[index]
    // The scenery the game draws itself is never painted by the layer: it needs no shape there.
    if (!item || !definition) invalid()
    if (item.role === 'item' && item.scenery) {
      if (!isPythonCanvasScenery(dimension, definition)) invalid()
    } else if (!shapes[index]) invalid()
    if (engine !== 'python-pgzero' && item.image !== undefined) invalid()
    if (item.role === 'player') {
      if (definition.owner !== 'player') invalid()
    } else if (
      item.hiddenField !== undefined &&
      !projectedField(definition, item.hiddenField, ['boolean'])
    )
      invalid()
  }
  const movement = data.controls.movement
  if (movement) {
    const action = rules.actions.find((action) => action.id === movement.action)
    if (
      (movement.axes === 3 && dimension !== '3d') ||
      movement.arity < movement.axes ||
      action?.trigger !== 'input' ||
      multiplayerActionChannel(action) !== 'movement' ||
      action.arguments.length !== movement.arity ||
      !action.arguments.every((argument, index) =>
        index < movement.axes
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
