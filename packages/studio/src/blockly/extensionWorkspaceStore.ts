/**
 * Onde ficam, por workspace, os dados que uma extensão de chapéus guarda fora dos blocos
 * (`HatExtensionAreaSet.data`). Módulo puro: o `buildIR` lê daqui sem arrastar o Blockly; o
 * serializador e a escrita estão em `extensionWorkspaceData.ts`.
 */
const STORES = new WeakMap<object, Map<string, unknown>>()

export function extensionWorkspaceData(workspace: object, key: string): unknown {
  return STORES.get(workspace)?.get(key)
}

/** Grava (ou apaga, com `undefined`) sem avisar ninguém: quem avisa é quem chama. */
export function storeExtensionWorkspaceData(workspace: object, key: string, value: unknown): void {
  const store = STORES.get(workspace) ?? new Map<string, unknown>()
  STORES.set(workspace, store)
  if (value === undefined) store.delete(key)
  else store.set(key, value)
}
