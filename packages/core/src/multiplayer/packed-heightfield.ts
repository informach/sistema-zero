/**
 * O heightfield EMPACOTADO (lote D do passo 3, MP-38): as mesmas alturas do `heightfield`, em
 * milímetros inteiros dentro de um texto (`"120,-35,0,…"`), na mesma ordem (linha por linha do
 * heightfield). Existe porque o contrato das regras reserva 24 bytes por número (`rule-wire.ts`):
 * o chão do Mundo 3D na grade do motor (milhares de alturas) não cabia nos 256 KiB das regras como
 * números, e cabe como texto (cerca de 6 bytes por altura). O kernel lê o mesmo texto
 * (`collision_assets.rs`), com a mesma régua: só a forma canônica de cada inteiro (sem `+`, sem
 * zero à esquerda, sem `-0`), exatamente `rows × columns` valores, cada um até 10⁹ mm.
 */

/** O maior valor de um milímetro empacotado (10⁹ mm = o teto numérico das regras, em metros). */
export const PACKED_HEIGHTFIELD_MAX_MILLIMETRES = 1_000_000_000
/** O maior texto: 4.225 amostras de até 11 caracteres e as vírgulas. */
export const PACKED_HEIGHTFIELD_MAX_CHARS = 4_225 * 12

const CANONICAL = /^(?:0|-?[1-9][0-9]*)$/

/** Alturas em metros → o texto em milímetros inteiros (arredonda ao milímetro). */
export function encodePackedMillimetres(heights: readonly number[]): string {
  return heights
    .map((height) => {
      const millimetres = Math.round(height * 1000)
      return String(millimetres === 0 ? 0 : millimetres)
    })
    .join(',')
}

/** O texto → as alturas em metros, ou `null` fora da forma canônica ou da contagem. */
export function decodePackedMillimetres(text: string, count: number): number[] | null {
  if (typeof text !== 'string' || text.length === 0 || text.length > PACKED_HEIGHTFIELD_MAX_CHARS)
    return null
  const tokens = text.split(',')
  if (tokens.length !== count) return null
  const heights: number[] = []
  for (const token of tokens) {
    if (!CANONICAL.test(token)) return null
    const value = Number(token)
    if (!Number.isSafeInteger(value) || Math.abs(value) > PACKED_HEIGHTFIELD_MAX_MILLIMETRES)
      return null
    heights.push(value / 1000)
  }
  return heights
}
