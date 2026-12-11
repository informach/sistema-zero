import type { ToolboxCategory, ToolboxConfiguration } from './toolbox'

/** O nome da categoria de objetos na caixa de blocos comum. */
export const OBJETOS_NOME = '📦 Objetos'

type Entrada = ToolboxConfiguration['contents'][number] | ToolboxCategory['contents'][number]

/**
 * O Inventor chama os objetos de "Fichas e coleções" (proposta visual de 11/12/2026, prancha F2):
 * uma ficha guarda as informações de um personagem e a coleção junta as fichas. Só o NOME da
 * categoria muda; os blocos, o nível que libera a categoria e o que ela gera ficam iguais.
 */
export function comFichasDoInventor(
  toolbox: ToolboxConfiguration,
  nome: string,
): ToolboxConfiguration {
  const trocar = <T extends Entrada>(entrada: T): T => {
    if (entrada.kind !== 'category') return entrada
    const renomeada = entrada.name === OBJETOS_NOME ? { ...entrada, name: nome } : entrada
    if ('contents' in renomeada && Array.isArray(renomeada.contents))
      return { ...renomeada, contents: renomeada.contents.map(trocar) } as T
    return renomeada as T
  }
  return { ...toolbox, contents: toolbox.contents.map(trocar) }
}
