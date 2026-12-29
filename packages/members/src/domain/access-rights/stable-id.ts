import { sha256Hex } from '@sistemazero/core/security'

/**
 * UUID (formato v4) derivado de forma estável das partes: o retry da mesma operação reencontra os
 * mesmos ids de fonte, concessão e recibo, sem depender de estado em memória.
 */
export function stableAccessId(...parts: readonly string[]): string {
  const hex = sha256Hex(JSON.stringify(['access-rights', ...parts]))
  const variant = ((Number.parseInt(hex[16] ?? '0', 16) & 0x3) | 0x8).toString(16)
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}
