import * as Blockly from 'blockly/core'
import { syncLockIcons } from './lockIcon'

const TYPE = 'sz_block_metadata'
const LISTENERS = new WeakMap<Blockly.Workspace, Set<() => void>>()

export function onBlockMetadataChange(
  workspace: Blockly.Workspace,
  listener: () => void,
): () => void {
  const listeners = LISTENERS.get(workspace) ?? new Set<() => void>()
  LISTENERS.set(workspace, listeners)
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function notifyBlockMetadataChange(workspace: Blockly.Workspace): void {
  for (const listener of [...(LISTENERS.get(workspace) ?? [])]) listener()
}

interface Metadata {
  movable: boolean
  deletable: boolean
  editable: boolean
  data: string | null
}
interface MetadataJson extends Blockly.Events.BlockBaseJson {
  before: Metadata
  after: Metadata
}
const metadata = (block: Blockly.Block): Metadata => ({
  movable: block.isOwnMovable(),
  deletable: block.isOwnDeletable(),
  editable: block.isOwnEditable(),
  data: block.data ?? null,
})

/** Flags e data não têm evento nativo. Este evento usa a pilha e os grupos do próprio Blockly. */
class BlockMetadataEvent extends Blockly.Events.BlockBase {
  override type = TYPE
  before: Metadata = { movable: true, deletable: true, editable: true, data: null }
  after: Metadata = this.before

  constructor(block?: Blockly.Block, before?: Metadata, after?: Metadata) {
    super(block)
    if (before) this.before = before
    if (after) this.after = after
  }
  override isNull(): boolean {
    return JSON.stringify(this.before) === JSON.stringify(this.after)
  }
  override run(forward: boolean): void {
    if (!this.blockId) return
    const workspace = this.getEventWorkspace_()
    const block = workspace.getBlockById(this.blockId)
    if (!block) return
    const state = forward ? this.after : this.before
    block.setMovable(state.movable)
    block.setDeletable(state.deletable)
    block.setEditable(state.editable)
    block.data = state.data
    syncLockIcons(workspace)
    notifyBlockMetadataChange(workspace)
  }
  override toJson(): MetadataJson {
    return { ...super.toJson(), before: this.before, after: this.after }
  }
  static override fromJson(
    json: MetadataJson,
    workspace: Blockly.Workspace,
    event?: unknown,
  ): BlockMetadataEvent {
    const result = event instanceof BlockMetadataEvent ? event : new BlockMetadataEvent()
    Blockly.Events.BlockBase.fromJson(json, workspace, result)
    result.before = json.before
    result.after = json.after
    return result
  }
}

/** Uma ação, inclusive as travas dos filhos, desfaz inteira e conserva as flags anteriores. */
export function updateBlockMetadata(block: Blockly.Block, change: () => void): void {
  const before = block.getDescendants(false).map((target) => ({ target, state: metadata(target) }))
  const group = Blockly.Events.getGroup()
  if (!group) Blockly.Events.setGroup(true)
  try {
    change()
    if (Blockly.Events.isEnabled()) {
      if (!Blockly.registry.hasItem(Blockly.registry.Type.EVENT, TYPE))
        Blockly.registry.register(Blockly.registry.Type.EVENT, TYPE, BlockMetadataEvent)
      for (const { target, state } of before) {
        const event = new BlockMetadataEvent(target, state, metadata(target))
        if (!event.isNull()) Blockly.Events.fire(event)
      }
    }
  } finally {
    if (!group) Blockly.Events.setGroup(false)
  }
  syncLockIcons(block.workspace)
  notifyBlockMetadataChange(block.workspace)
}
