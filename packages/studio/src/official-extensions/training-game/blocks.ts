import { PROJECT_AREA_SAFE_DELETE_EXTENSION } from '../../blockly/blockExtensionNames'
import type { BlockDefinition } from '../../blockly/blocks/types'
import {
  assetPickerBuiltins,
  registerAssetPickerBuiltins,
} from '../../blockly/fields/assetPickerBuiltins'
import type { ToolboxBlockInputs } from '../../extensions/toolboxTypes'
import { buildExtensionPalette } from '../extensionPalette'
import {
  TRAINING_AREA_CHECKS,
  TRAINING_AREA_COLOUR,
  TRAINING_AREA_FRAMES,
  TRAINING_AREA_HINTS,
  TRAINING_AREA_LABELS,
  TRAINING_AREA_TOOLTIPS,
} from './areas'
import {
  TRAINING_AREAS,
  TRAINING_METHODS,
  type TrainingArgument,
  type TrainingMethod,
  trainingBlockType,
} from './catalog'
import { trainingLiteralShadow } from './codec'
import { TRAINING_GAME_PALETTE } from './palette'
import artwork from './picker.generated.json' with { type: 'json' }

// As artes prontas no seletor de imagem dos blocos de Aparência (antes dos desenhos do Pinta).
// Apenas nomes e identificadores fazem parte da abertura do Blockly.
for (const kind of ['scene', 'character', 'object']) {
  registerAssetPickerBuiltins(
    'jt-' + kind,
    artwork
      .filter((a) => a.kind === kind)
      .map(({ label, value }) => ({
        label,
        value,
        svg: async () => (await import('./art')).pickup(value),
      })),
  )
}

registerAssetPickerBuiltins('jt-companion', [
  {
    label: 'automático',
    value: 'auto',
    copyable: false,
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path d="M4 32L23 13M15 9V1M11 5h8M30 24v10M25 29h10" stroke="#245cce" stroke-width="4"/><circle cx="27" cy="10" r="6" fill="#ffbf24"/></svg>',
  },
  {
    label: 'ninguém',
    value: 'ninguem',
    copyable: false,
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><g fill="none" stroke="#556680" stroke-width="4"><circle cx="20" cy="20" r="15"/><path d="M9 9l22 22"/></g></svg>',
  },
  {
    label: 'gato adulto',
    value: 'pronta:gato-adulto',
    svg: async () => (await import('./art')).adultCat(),
  },
  ...assetPickerBuiltins('jt-character'),
])

/**
 * Jogo de Treino = UMA cor: AZUL-PETRÓLEO. As famílias são tons dela (`categoryShades`).
 * Distinta do índigo (Jogo 3D Avançado), do teal (Jogo 2D Avançado e Canvas 3D), do azul do céu
 * (Avançado) e do azul-escuro do HTML.
 */
export const TRAINING_GAME_COLOUR = '#0e7490'

/**
 * A regra também aceita os blocos de comando comuns (Programação), quando a paleta da aula os
 * oferece: o corpo da regra é uma função que o motor chama a cada rodada.
 */
const RULE_CHILD_CHECKS = [TRAINING_AREA_CHECKS.rule, 'JSStmt']
const EVENT_BODY_CHECKS = [TRAINING_AREA_CHECKS.rounds, 'JSStmt']

function field(arg: TrainingArgument): Record<string, unknown> {
  switch (arg.kind) {
    case 'value':
      return { type: 'input_value', name: arg.name, check: 'JSValue' }
    case 'number':
      return { type: 'field_number', name: arg.name, value: arg.value }
    case 'select':
      return { type: 'field_dropdown', name: arg.name, options: arg.options }
    case 'art':
      return {
        type: 'field_asset_picker',
        name: arg.name,
        text: arg.value,
        kind: 'image',
        builtins: `jt-${arg.art ?? 'object'}`,
      }
    case 'picks':
      return { type: 'field_name_picker', name: arg.name, text: arg.value, kind: 'jt-round' }
    default:
      return { type: 'field_input', name: arg.name, text: arg.value }
  }
}

function methodBlock(entry: TrainingMethod): BlockDefinition {
  const base = {
    type: trainingBlockType(entry),
    message0: entry.message,
    args0: entry.args.map(field),
    inputsInline: true,
    tooltip: entry.tooltip,
  }
  if (entry.value) return { ...base, output: 'JSValue' }
  // Na regra, os blocos do jogo e os comandos comuns (variável, se, repetir) se encaixam uns nos
  // outros: o corpo da regra é uma função. Fora das áreas do jogo, a checagem de posição
  // (`placement` sem raiz nem contexto) continua recusando estes blocos.
  const check =
    (entry.area ?? 'rule') === 'rule'
      ? RULE_CHILD_CHECKS
      : TRAINING_AREA_CHECKS[entry.area ?? 'rule']
  if (entry.event)
    return {
      ...base,
      message1: 'fazer %1',
      args1: [{ type: 'input_statement', name: 'BODY', check: EVENT_BODY_CHECKS }],
      placement: { root: [], nested: [], role: 'event' },
      bodyExecution: 'deferred-callback',
      previousStatement: check,
      nextStatement: check,
    }
  return {
    ...base,
    placement: { root: [], nested: [], role: 'command' },
    previousStatement: check,
    nextStatement: check,
  }
}

/** As três molduras de área do jogo (registradas com os blocos da extensão). */
export const TRAINING_AREA_BLOCKS: BlockDefinition[] = TRAINING_AREAS.map((area) => ({
  type: TRAINING_AREA_FRAMES[area] as `sz_frame_jt_${string}`,
  message0: `${TRAINING_AREA_LABELS[area]} %1`,
  args0: [{ type: 'field_label', text: TRAINING_AREA_HINTS[area], class: 'sz-area-hint' }],
  message1: '%1',
  args1: [
    {
      type: 'input_statement',
      name: 'CHILDREN',
      check: area === 'rule' ? RULE_CHILD_CHECKS : TRAINING_AREA_CHECKS[area],
    },
  ],
  colour: TRAINING_AREA_COLOUR,
  extensions: [PROJECT_AREA_SAFE_DELETE_EXTENSION],
  tooltip: TRAINING_AREA_TOOLTIPS[area],
}))

const TRAINING_METHOD_BLOCKS: BlockDefinition[] = TRAINING_METHODS.map(methodBlock)

/** Os soquetes de valor nascem com o número (ou o texto) do catálogo. */
export const TRAINING_SOCKET_SHADOWS: Record<string, ToolboxBlockInputs> = Object.fromEntries(
  TRAINING_METHODS.map((entry) => [
    trainingBlockType(entry),
    Object.fromEntries(
      entry.args
        .filter((arg) => arg.kind === 'value')
        .map((arg) => [arg.name, { shadow: trainingLiteralShadow(arg) }]),
    ),
  ]),
)

const TRAINING_PALETTE_VIEW = buildExtensionPalette({
  name: 'Jogo de Treino',
  colour: TRAINING_GAME_COLOUR,
  tree: TRAINING_GAME_PALETTE,
  blocks: TRAINING_METHOD_BLOCKS,
  shadows: TRAINING_SOCKET_SHADOWS,
  order: 'source',
})

export const trainingGameBlocks: BlockDefinition[] = [
  ...TRAINING_AREA_BLOCKS,
  ...TRAINING_PALETTE_VIEW.blocks,
]
export const trainingGameToolboxCategory = TRAINING_PALETTE_VIEW.toolbox
