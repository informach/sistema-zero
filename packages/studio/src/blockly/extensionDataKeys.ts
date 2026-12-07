/**
 * As chaves que extensões de chapéus põem na raiz do estado salvo do Blockly
 * (`HatExtensionAreaSet.data`, ex.: o palco da Cena Viva). Módulo puro e mínimo, sem importar as
 * extensões: o validador do projeto (pacote de abertura, com teto) só precisa dos nomes. O teste
 * de desvio em `extensionHatRoots.test.ts` confere esta lista contra `EXTENSION_AREA_SETS`.
 */
export const EXTENSION_WORKSPACE_DATA_KEYS: ReadonlySet<string> = new Set(['szCenaViva'])

/** Teto do valor de uma chave (JSON): o palco de uma cena cabe com muita folga. */
export const MAX_EXTENSION_WORKSPACE_DATA_CHARS = 20_000

/** O valor guardado numa chave de extensão: um objeto JSON plano e pequeno (a extensão valida). */
export function isStorableExtensionWorkspaceData(value: unknown): boolean {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  if (Object.getPrototypeOf(value) !== Object.prototype) return false
  try {
    return JSON.stringify(value).length <= MAX_EXTENSION_WORKSPACE_DATA_CHARS
  } catch {
    return false
  }
}
