/**
 * Artes prontas que uma extensão oferece no seletor de imagem (`field_asset_picker` com
 * `builtins` no JSON do bloco). Ficam guardadas UMA vez, na extensão: o bloco guarda só o valor
 * (ex.: `pronta:feira`), e o projeto da criança não carrega cópia nenhuma.
 *
 * Módulo puro (sem Blockly): o catálogo de blocos do servidor pode importar a extensão sem
 * arrastar o editor.
 */
export interface AssetPickerBuiltin {
  /** O valor gravado no bloco. */
  value: string
  /** O nome que a criança vê. */
  label: string
  /** O desenho, como SVG completo (vira a miniatura e a cópia, se a criança quiser mudar). */
  copyable?: boolean
  svg: string | (() => Promise<string>)
}

const BUILTINS = new Map<string, readonly AssetPickerBuiltin[]>()

/** Registra (ou troca) a lista de artes prontas de uma chave. Idempotente. */
export function registerAssetPickerBuiltins(
  key: string,
  list: readonly AssetPickerBuiltin[],
): void {
  BUILTINS.set(key, Object.freeze([...list]))
}

export function assetPickerBuiltins(key: string | undefined): readonly AssetPickerBuiltin[] {
  return key ? (BUILTINS.get(key) ?? []) : []
}

/** O nome que a criança vê para um valor pronto (ou undefined quando não é pronto). */
export function assetPickerBuiltinLabel(value: string): string | undefined {
  for (const list of BUILTINS.values()) {
    const found = list.find((entry) => entry.value === value)
    if (found) return found.label
  }
  return undefined
}

/** O SVG como endereço de imagem (miniatura e cópia para o projeto). */
export async function builtinDataUrl(source: AssetPickerBuiltin['svg']): Promise<string> {
  const svg = typeof source === 'function' ? await source() : source
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
