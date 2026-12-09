import { SERVER_BLOCK_CATALOG } from '../blockly/blockCatalog'
import { EXTENSION_SINGLE_AREA_FRAME_TYPES } from '../blockly/extensionAreas'
import { paletteShadowType } from '../blockly/paletteEntries'
import { PROJECT_AREA_FRAME_TYPES } from '../blockly/projectAreas'

const catalogTypes = new Set(SERVER_BLOCK_CATALOG.map((entry) => entry.type))
const literalTypes = new Set(['sz_val_number', 'sz_val_text', 'sz_val_color'])

function record(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined
}

/**
 * Confere o modelo materializado antes de criá-lo; não filtra projetos existentes.
 * As áreas que a paleta deriva dos comandos e os literais de fábrica de seus soquetes não
 * exigem outra conquista. Chapéus, comandos e expressões continuam sujeitos ao repertório.
 */
export function unavailableJavaScriptStarterBlocks(
  blocksState: unknown,
  grantedBlockIds: readonly string[] | undefined,
): readonly string[] {
  if (grantedBlockIds === undefined) return []
  const granted = new Set(grantedBlockIds)
  const unavailable = new Set<string>()
  function visit(value: unknown, shadowOf?: { type: string; input: string }) {
    const block = record(value)
    if (!block || typeof block.type !== 'string') return
    const type = block.type
    const inputs = record(block.inputs)
    // A mesma semântica de shouldEmitAsShadow (IR → Blockly): só o literal puro do preset,
    // nunca um getter/expressão disfarçado de sombra, dispensa conquista própria.
    const factoryLiteral =
      shadowOf &&
      literalTypes.has(type) &&
      paletteShadowType(shadowOf.type, shadowOf.input) === type &&
      (!inputs || Object.keys(inputs).length === 0) &&
      !block.next
    const area = PROJECT_AREA_FRAME_TYPES.has(type) || EXTENSION_SINGLE_AREA_FRAME_TYPES.has(type)
    if (!catalogTypes.has(type) || (!granted.has(type) && !area && !factoryLiteral))
      unavailable.add(type)
    for (const [input, wrapper] of Object.entries(inputs ?? {})) {
      const connection = record(wrapper)
      visit(connection?.block)
      visit(connection?.shadow, { type, input })
    }
    visit(record(block.next)?.block)
  }
  const roots = record(record(blocksState)?.blocks)?.blocks
  if (Array.isArray(roots)) for (const block of roots) visit(block)
  return [...unavailable]
}
