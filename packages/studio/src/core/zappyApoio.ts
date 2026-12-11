/**
 * Quantos blocos do projeto ainda têm a marca "veio do Zappy" (`{ "szZappy": true }` no `data` do
 * bloco, a marca do Construtor em `blockly/zappyMark.ts`). Os créditos do Mostrar no Mural do
 * Inventor contam esses blocos (proposta visual de 11/12/2026, pranchas F4 e P11). Lido do estado
 * salvo, sem o Blockly: módulo leve para o diálogo de mostrar.
 */
export const ZAPPY_MARK_DATA_KEY = 'szZappy'

export function contarMarcasDoZappy(estado: unknown): number {
  let total = 0
  const pendentes: unknown[] = [estado]
  const vistos = new WeakSet<object>()
  while (pendentes.length) {
    const valor = pendentes.pop()
    if (!valor || typeof valor !== 'object' || vistos.has(valor)) continue
    vistos.add(valor)
    const objeto = valor as Record<string, unknown>
    if (typeof objeto.type === 'string' && typeof objeto.data === 'string') {
      try {
        const data: unknown = JSON.parse(objeto.data)
        if (
          data &&
          typeof data === 'object' &&
          (data as Record<string, unknown>)[ZAPPY_MARK_DATA_KEY] === true
        )
          total++
      } catch {
        // `data` em texto livre: não é a marca.
      }
    }
    for (const filho of Array.isArray(valor) ? valor : Object.values(objeto)) pendentes.push(filho)
  }
  return total
}
