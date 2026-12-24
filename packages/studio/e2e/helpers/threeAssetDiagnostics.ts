// The adaptive renderer deliberately reports a quality change with console.warn.
// Retain the raw report; only the exact quality notices are nonfatal.
const ADAPTIVE_QUALITY_NOTICES = new Set([
  'warning: SZGameKit3D: modo leve ligado: este computador pediu um jogo mais leve (sombra menor, sem efeitos de cinema)',
  'warning: SZWorld3D: modo turbo ligado: este computador pediu um mundo mais leve (menos grama, sombra menor, sem efeitos de cinema)',
])

export function isAdaptiveQualityNotice(message: string): boolean {
  return ADAPTIVE_QUALITY_NOTICES.has(message)
}

export function unexpected3DAssetDiagnostics(messages: readonly string[]): string[] {
  return messages.filter((message) => !isAdaptiveQualityNotice(message))
}
