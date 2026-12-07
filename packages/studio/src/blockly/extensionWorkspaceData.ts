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
): void {
  storeExtensionWorkspaceData(workspace, key, value)
  if (Blockly.Events.isEnabled())
    Blockly.Events.fire(
      new ExtensionDataChange(workspace, key) as unknown as Blockly.Events.Abstract,
    )
}

/** Evento próprio (não de interface): conta como mudança do programa para o autosave. */
class ExtensionDataChange extends Blockly.Events.Abstract {
  override type = EXTENSION_DATA_CHANGE_EVENT
  override isBlank = false
  key: string

  constructor(workspace: Blockly.Workspace, key: string) {
    super()
    this.workspaceId = workspace.id
    this.key = key
    // Fora do desfazer do Blockly: o palco não é bloco, e o desfazer da criança é dos blocos.
    this.recordUndo = false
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
      // Depois dos blocos e das variáveis: os dados não dependem deles, mas a ordem fica estável.
      priority: 10,
      save: (workspace) => extensionWorkspaceData(workspace, key) ?? null,
      load: (state, workspace) => storeExtensionWorkspaceData(workspace, key, state),
      clear: (workspace) => storeExtensionWorkspaceData(workspace, key, undefined),
    })
  }
}
