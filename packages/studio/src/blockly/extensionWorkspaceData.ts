/**
 * Os dados que uma extensão de chapéus guarda FORA dos blocos (`HatExtensionAreaSet.data`, ex.: o
 * palco da Cena Viva), por workspace. Um serializador oficial do Blockly por chave os põe no
 * estado salvo (`Blockly.serialization.registry`), ao lado de `blocks`: salvar, carregar,
 * desfazer o projeto e a Ponte passam pelo mesmo caminho de sempre.
 */
import * as Blockly from 'blockly/core'
import { EXTENSION_AREA_SETS } from './extensionAreas'
import { extensionWorkspaceData, storeExtensionWorkspaceData } from './extensionWorkspaceStore'

export { extensionWorkspaceData }

/** A mudança dos dados avisa o workspace (o Estúdio regera a IR e salva, como num gesto). */
export const EXTENSION_DATA_CHANGE_EVENT = 'sz_extension_data_change'

/**
 * Troca os dados de uma chave (`undefined` apaga). Quem chama já validou o valor; o evento faz o
 * Estúdio regerar o código e salvar.
 */
export function setExtensionWorkspaceData(
  workspace: Blockly.Workspace,
  key: string,
  value: unknown,
  options: { undoable?: boolean } = {},
): void {
  const before = extensionWorkspaceData(workspace, key)
  storeExtensionWorkspaceData(workspace, key, value)
  if (Blockly.Events.isEnabled())
    Blockly.Events.fire(
      new ExtensionDataChange(
        workspace,
        key,
        options.undoable ? { before, after: value } : undefined,
      ) as unknown as Blockly.Events.Abstract,
    )
}

/** Evento próprio (não de interface): conta como mudança do programa para o autosave. */
class ExtensionDataChange extends Blockly.Events.Abstract {
  override type = EXTENSION_DATA_CHANGE_EVENT
  override isBlank = false
  key: string
  private readonly swap?: { before: unknown; after: unknown }

  constructor(
    workspace: Blockly.Workspace,
    key: string,
    swap?: { before: unknown; after: unknown },
  ) {
    super()
    this.workspaceId = workspace.id
    this.key = key
    this.swap = swap
    // Fora do desfazer do Blockly: o palco não é bloco, e o desfazer da criança é dos blocos.
    // A exceção (`undoable`) é a arrumação que anda junto com blocos no mesmo gesto (tirar um
    // personagem com os programas dele): o Desfazer volta os blocos E o palco, no mesmo grupo.
    this.recordUndo = swap !== undefined && this.recordUndo
  }

  override run(forward: boolean): void {
    const workspace = this.getEventWorkspace_()
    if (!this.swap) return
    storeExtensionWorkspaceData(workspace, this.key, forward ? this.swap.after : this.swap.before)
    // O Estúdio regera a IR e salva (o aviso em si não entra no desfazer).
    Blockly.Events.fire(
      new ExtensionDataChange(workspace, this.key) as unknown as Blockly.Events.Abstract,
    )
  }
}

let registered = false

/** Registra um serializador por chave de extensão (idempotente). */
export function registerExtensionWorkspaceSerializers(): void {
  if (registered) return
  registered = true
  for (const set of EXTENSION_AREA_SETS) {
    if (set.kind !== 'hats' || !set.data) continue
    const { key } = set.data
    if (Blockly.registry.hasItem(Blockly.registry.Type.SERIALIZER, key)) continue
    Blockly.serialization.registry.register(key, {
      // O palco precisa existir ao validar os campos dos blocos, como Subir e Descer na mesa.
      priority: Blockly.serialization.priorities.BLOCKS + 1,
      save: (workspace) => extensionWorkspaceData(workspace, key) ?? null,
      load: (state, workspace) => storeExtensionWorkspaceData(workspace, key, state),
      clear: (workspace) => storeExtensionWorkspaceData(workspace, key, undefined),
    })
  }
}
