import * as Blockly from 'blockly/core'
import { assetPickerBuiltins, builtinDataUrl } from './fields/assetPickerBuiltins'
import { FieldAssetPicker } from './fields/FieldAssetPicker'

/**
 * MONTADOR POR CARTÕES: a criança escolhe o valor de um campo tocando num cartão grande, sem
 * arrastar bloco. Quais campos aparecem é marca da professora no `data` do bloco:
 * `{ "szAssembler": ["NOME_DO_CAMPO", ...] }` (os outros dados do `data` ficam como estão).
 *
 * Campos que o montador sabe mostrar: lista (`field_dropdown`, um cartão por opção), arte pronta
 * (`field_asset_picker` com `builtins`, um cartão por miniatura), número ("−  N  +") e texto
 * (caixa de digitar). Os outros (nomes, cores, sprites) ficam só no bloco.
 */

export const ASSEMBLER_DATA_KEY = 'szAssembler'

export type AssemblerFieldKind = 'choice' | 'number' | 'text'

export interface AssemblerOption {
  /** Só rótulos estáticos podem entrar na narração pública. */
  fixa?: boolean
  value: string
  label: string
  /** Miniatura (arte pronta), como endereço de imagem. */
  thumb?: () => Promise<string>
}

export interface AssemblerEntry {
  /** Chave estável do cartão: `<id do bloco>:<campo>`. */
  key: string
  blockId: string
  fieldName: string
  kind: AssemblerFieldKind
  /** O que a criança lê acima dos cartões (o texto do bloco em volta do campo). */
  title: string
  value: string
  options?: AssemblerOption[]
  min?: number
  max?: number
  step?: number
}

type DataRecord = Record<string, unknown>

/** O `data` do bloco como objeto; null quando ele tem um texto que não é JSON de objeto. */
function readData(block: Blockly.Block): DataRecord | null {
  const raw = block.data
  if (!raw) return {}
  try {
    const parsed: unknown = JSON.parse(raw)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as DataRecord)
      : null
  } catch {
    return null
  }
}

/** Os campos que a professora marcou para o montador. */
export function assemblerMarkedFields(block: Blockly.Block): string[] {
  const list = readData(block)?.[ASSEMBLER_DATA_KEY]
  return Array.isArray(list)
    ? [...new Set(list.filter((name): name is string => typeof name === 'string'))]
    : []
}

/** O `data` deste bloco aceita a marca (vazio ou JSON de objeto). */
export function canMarkAssembler(block: Blockly.Block): boolean {
  return readData(block) !== null
}

/** Marca (ou desmarca, com lista vazia) os campos do montador, preservando o resto do `data`. */
export function setAssemblerMarkedFields(block: Blockly.Block, fields: readonly string[]): void {
  const data = readData(block)
  if (data === null) return
  const next: DataRecord = { ...data }
  if (fields.length > 0) next[ASSEMBLER_DATA_KEY] = [...fields]
  else delete next[ASSEMBLER_DATA_KEY]
  block.data = Object.keys(next).length > 0 ? JSON.stringify(next) : null
}

function kindOf(field: Blockly.Field): AssemblerFieldKind | null {
  if (field instanceof Blockly.FieldDropdown) return 'choice'
  if (field instanceof FieldAssetPicker) {
    return assetPickerBuiltins(field.getBuiltinsKey()).length > 0 ? 'choice' : null
  }
  if (field instanceof Blockly.FieldNumber) return 'number'
  // Só o texto comum: os seletores de nome, sprite, som etc. também herdam de FieldTextInput.
  if (field.constructor === Blockly.FieldTextInput) return 'text'
  return null
}

/** Os campos do bloco que o montador sabe mostrar (na ordem do bloco). */
export function assemblerEligibleFields(block: Blockly.Block): string[] {
  const names: string[] = []
  for (const input of block.inputList) {
    for (const field of input.fieldRow) {
      if (field.name && kindOf(field)) names.push(field.name)
    }
  }
  return names
}

function optionLabel(option: Blockly.MenuOption): string {
  const label = option[0]
  if (typeof label === 'string') return label
  if (typeof HTMLElement !== 'undefined' && label instanceof HTMLElement) {
    return label.textContent?.trim() || String(option[1])
  }
  return (label as { alt?: string }).alt || String(option[1])
}

/** O texto fixo do bloco (os rótulos), que diz à criança do que é o cartão. */
function blockTitle(block: Blockly.Block): string {
  const words: string[] = []
  for (const input of block.inputList) {
    for (const field of input.fieldRow) {
      if (field.EDITABLE || field.name) continue
      const text = field.getText().trim()
      if (text) words.push(text)
    }
  }
  return words.join(' ').replace(/\s+/g, ' ').trim()
}

function entryFor(block: Blockly.Block, field: Blockly.Field): AssemblerEntry | null {
  const kind = kindOf(field)
  if (!kind || !field.name) return null
  const base = {
    key: `${block.id}:${field.name}`,
    blockId: block.id,
    fieldName: field.name,
    kind,
    title: blockTitle(block) || field.name,
    value: String(field.getValue() ?? ''),
  }
  if (field instanceof FieldAssetPicker) {
    return {
      ...base,
      options: assetPickerBuiltins(field.getBuiltinsKey()).map((art) => ({
        value: art.value,
        label: art.label,
        fixa: true,
        thumb: () => builtinDataUrl(art.svg),
      })),
    }
  }
  if (field instanceof Blockly.FieldDropdown) {
    return {
      ...base,
      options: field
        .getOptions(false)
        .filter((option): option is Blockly.MenuOption => Array.isArray(option))
        .map((option) => ({
          value: String(option[1]),
          label: optionLabel(option),
          fixa: !field.isOptionListDynamic(),
        })),
    }
  }
  if (field instanceof Blockly.FieldNumber) {
    const min = field.getMin()
    const max = field.getMax()
    const precision = field.getPrecision()
    return {
      ...base,
      ...(Number.isFinite(min) ? { min } : {}),
      ...(Number.isFinite(max) ? { max } : {}),
      step: precision > 0 ? precision : 1,
    }
  }
  return base
}

/** Os cartões do montador, na ordem dos blocos no espaço (de cima para baixo). */
export function assemblerEntries(workspace: Blockly.Workspace): AssemblerEntry[] {
  const entries: AssemblerEntry[] = []
  for (const block of workspace.getAllBlocks(true)) {
    if (block.isInsertionMarker()) continue
    const marked = assemblerMarkedFields(block)
    for (const name of marked) {
      const field = block.getField(name)
      const entry = field ? entryFor(block, field) : null
      if (entry) entries.push(entry)
    }
  }
  return entries
}

/**
 * Muda o valor do campo pelo cartão. Vale também no bloco TRAVADO: a trava impede a criança de
 * editar o campo NO BLOCO, mas o `setValue` é a API do valor (não pergunta se o bloco é
 * editável), e o montador é justamente o caminho que a professora abriu. Um grupo de eventos só:
 * desfazer volta o cartão inteiro.
 */
export function setAssemblerValue(
  workspace: Blockly.Workspace,
  blockId: string,
  fieldName: string,
  value: string | number,
): boolean {
  if (workspace.isReadOnly()) return false
  const block = workspace.getBlockById(blockId)
  if (!block || !assemblerMarkedFields(block).includes(fieldName)) return false
  if (!assemblerEligibleFields(block).includes(fieldName)) return false
  const field = block.getField(fieldName)
  if (!field) return false
  const existingGroup = Blockly.Events.getGroup()
  if (!existingGroup) Blockly.Events.setGroup(true)
  try {
    field.setValue(value)
  } finally {
    if (!existingGroup) Blockly.Events.setGroup(false)
  }
  return true
}
