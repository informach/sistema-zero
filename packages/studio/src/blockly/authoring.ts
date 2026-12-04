import * as Blockly from 'blockly/core'
import {
  assemblerEligibleFields,
  assemblerMarkedFields,
  canMarkAssembler,
  setAssemblerMarkedFields,
} from './assembler'
import { GAP_BLOCK_TYPE } from './blocks/gap'
import { isBlockLocked, setBlockLocked, syncLockIcons } from './lockIcon'

/**
 * MENU DE AUTORIA da atividade guiada (botão direito num bloco): travar, virar lacuna, oferecer na
 * paleta, criar objetivo e marcar o montador. Os itens são GLOBAIS (o registro do Blockly é um só
 * por página), mas só aparecem no espaço de blocos cujo Estúdio ligou a autoria: a ligação é POR
 * WORKSPACE (um `WeakMap`), como o colar de blocos. Duas instâncias na mesma página (a aula da
 * criança e a da professora) não se misturam, e a paleta (outro workspace) nunca mostra os itens.
 */

/** O que o host passa na prop `authoring` (os dois callbacks são opcionais). */
export interface StudioAuthoringHandlers {
  /** "Oferecer este bloco na paleta": o host acrescenta o tipo à lista da aula. */
  onOfferInPalette?: (blockType: string) => void
  /** "Criar objetivo a partir deste bloco": o host abre o objetivo já preenchido. */
  onCreateObjective?: (input: {
    blockType: string
    fields: Record<string, string | number | boolean>
  }) => void
}

const AUTHORING = new WeakMap<Blockly.Workspace, StudioAuthoringHandlers>()
const METADATA_LISTENERS = new WeakMap<Blockly.Workspace, Set<() => void>>()

/** Liga (handlers) ou desliga (null) a autoria neste espaço de blocos. */
export function setWorkspaceAuthoring(
  workspace: Blockly.Workspace,
  handlers: StudioAuthoringHandlers | null,
): void {
  if (handlers) AUTHORING.set(workspace, handlers)
  else AUTHORING.delete(workspace)
}

export function workspaceAuthoring(workspace: Blockly.Workspace): StudioAuthoringHandlers | null {
  return AUTHORING.get(workspace) ?? null
}

/**
 * Trava e `data` do bloco mudam SEM evento do Blockly. Quem precisa saber (gravar o projeto,
 * redesenhar o montador) se inscreve aqui, por workspace.
 */
export function onBlockMetadataChange(
  workspace: Blockly.Workspace,
  listener: () => void,
): () => void {
  let set = METADATA_LISTENERS.get(workspace)
  if (!set) {
    set = new Set()
    METADATA_LISTENERS.set(workspace, set)
  }
  set.add(listener)
  return () => {
    METADATA_LISTENERS.get(workspace)?.delete(listener)
  }
}

export function notifyBlockMetadataChange(workspace: Blockly.Workspace): void {
  for (const listener of [...(METADATA_LISTENERS.get(workspace) ?? [])]) listener()
}

/** O bloco de valor está num soquete que aceita a lacuna. */
export function canTurnIntoGap(block: Blockly.Block): boolean {
  if (block.isShadow() || block.type === GAP_BLOCK_TYPE) return false
  const socket = block.outputConnection?.targetConnection
  if (!socket || socket.type !== Blockly.ConnectionType.INPUT_VALUE) return false
  const check = socket.getCheck()
  return !check || check.includes('JSValue')
}

/**
 * "Virar lacuna": o soquete passa a ter a sombra "?" e o bloco sai. A sombra fica guardada no
 * soquete (`setShadowState`), então ela volta sempre que a criança tirar o bloco que encaixou.
 */
export function turnIntoGap(block: Blockly.Block): boolean {
  if (!canTurnIntoGap(block)) return false
  const socket = block.outputConnection?.targetConnection
  if (!socket) return false
  const existingGroup = Blockly.Events.getGroup()
  if (!existingGroup) Blockly.Events.setGroup(true)
  try {
    socket.setShadowState({ type: GAP_BLOCK_TYPE })
    // Apagar o bloco desencaixa e o soquete faz nascer a sombra guardada.
    block.dispose(false)
    if (!socket.targetBlock()) socket.setShadowState({ type: GAP_BLOCK_TYPE })
  } finally {
    if (!existingGroup) Blockly.Events.setGroup(false)
  }
  return true
}

/** Os valores dos campos do bloco (o que o objetivo vai conferir). */
export function blockFieldValues(block: Blockly.Block): Record<string, string | number | boolean> {
  const saved = Blockly.serialization.blocks.save(block, {
    addCoordinates: false,
    addInputBlocks: false,
    addNextBlocks: false,
    doFullSerialization: false,
  })
  const fields: Record<string, string | number | boolean> = {}
  for (const [name, value] of Object.entries(saved?.fields ?? {})) {
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      fields[name] = value
    }
  }
  return fields
}

/** Trava ou destrava (com o que está dentro) e avisa quem acompanha. */
export function toggleBlockLock(block: Blockly.Block): void {
  setBlockLocked(block, !isBlockLocked(block))
  syncLockIcons(block.workspace)
  notifyBlockMetadataChange(block.workspace)
}

/** Mostra todos os campos que o montador sabe mostrar, ou tira o bloco do montador. */
export function toggleAssembler(block: Blockly.Block): void {
  const marked = assemblerMarkedFields(block).length > 0
  setAssemblerMarkedFields(block, marked ? [] : assemblerEligibleFields(block))
  notifyBlockMetadataChange(block.workspace)
}

type Scope = Blockly.ContextMenuRegistry.Scope

function authoringBlock(scope: Scope): Blockly.Block | null {
  const block = scope.block
  if (!block || block.isInFlyout || !workspaceAuthoring(block.workspace)) return null
  return block
}

export const AUTHORING_MENU_IDS = {
  lock: 'sz_author_lock',
  gap: 'sz_author_gap',
  offer: 'sz_author_offer',
  objective: 'sz_author_objective',
  assembler: 'sz_author_assembler',
} as const

/** Registra os itens de autoria no menu do bloco. Idempotente. */
export function registerAuthoringContextMenu(): void {
  const registry = Blockly.ContextMenuRegistry.registry
  if (registry.getItem(AUTHORING_MENU_IDS.lock)) return
  const BLOCK = Blockly.ContextMenuRegistry.ScopeType.BLOCK
  registry.register({
    id: AUTHORING_MENU_IDS.lock,
    weight: 30,
    scopeType: BLOCK,
    displayText: (scope) =>
      scope.block && isBlockLocked(scope.block) ? 'Destravar este bloco' : 'Travar este bloco',
    preconditionFn: (scope) => (authoringBlock(scope) ? 'enabled' : 'hidden'),
    callback: (scope) => {
      const block = authoringBlock(scope)
      if (block) toggleBlockLock(block)
    },
  })
  registry.register({
    id: AUTHORING_MENU_IDS.gap,
    weight: 31,
    scopeType: BLOCK,
    displayText: () => 'Virar lacuna',
    preconditionFn: (scope) => {
      const block = authoringBlock(scope)
      return block && canTurnIntoGap(block) ? 'enabled' : 'hidden'
    },
    callback: (scope) => {
      const block = authoringBlock(scope)
      if (block) turnIntoGap(block)
    },
  })
  registry.register({
    id: AUTHORING_MENU_IDS.offer,
    weight: 32,
    scopeType: BLOCK,
    displayText: () => 'Oferecer este bloco na paleta',
    preconditionFn: (scope) => {
      const block = authoringBlock(scope)
      return block && workspaceAuthoring(block.workspace)?.onOfferInPalette ? 'enabled' : 'hidden'
    },
    callback: (scope) => {
      const block = authoringBlock(scope)
      if (block) workspaceAuthoring(block.workspace)?.onOfferInPalette?.(block.type)
    },
  })
  registry.register({
    id: AUTHORING_MENU_IDS.objective,
    weight: 33,
    scopeType: BLOCK,
    displayText: () => 'Criar objetivo a partir deste bloco',
    preconditionFn: (scope) => {
      const block = authoringBlock(scope)
      return block && workspaceAuthoring(block.workspace)?.onCreateObjective ? 'enabled' : 'hidden'
    },
    callback: (scope) => {
      const block = authoringBlock(scope)
      if (!block) return
      workspaceAuthoring(block.workspace)?.onCreateObjective?.({
        blockType: block.type,
        fields: blockFieldValues(block),
      })
    },
  })
  registry.register({
    id: AUTHORING_MENU_IDS.assembler,
    weight: 34,
    scopeType: BLOCK,
    displayText: (scope) =>
      scope.block && assemblerMarkedFields(scope.block).length > 0
        ? 'Tirar do montador'
        : 'Mostrar no montador',
    preconditionFn: (scope) => {
      const block = authoringBlock(scope)
      if (!block || !canMarkAssembler(block)) return 'hidden'
      return assemblerEligibleFields(block).length > 0 ? 'enabled' : 'hidden'
    },
    callback: (scope) => {
      const block = authoringBlock(scope)
      if (block) toggleAssembler(block)
    },
  })
}
