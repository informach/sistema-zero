import type { ToolboxCategory, ToolboxConfiguration } from './toolbox'

/** O nome da categoria de objetos na caixa de blocos comum. */
export const OBJETOS_NOME = '📦 Objetos'

type EntradaDoTopo = ToolboxConfiguration['contents'][number]
type EntradaDaCategoria = ToolboxCategory['contents'][number]

function trocarNaCategoria(categoria: ToolboxCategory, nome: string): ToolboxCategory {
  return {
    ...categoria,
    ...(categoria.name === OBJETOS_NOME ? { name: nome } : {}),
    contents: categoria.contents.map((entrada) => trocarDentro(entrada, nome)),
  }
}

function trocarDentro(entrada: EntradaDaCategoria, nome: string): EntradaDaCategoria {
  if (entrada.kind !== 'category') return entrada
  if ('custom' in entrada)
    return entrada.name === OBJETOS_NOME ? { ...entrada, name: nome } : entrada
  return trocarNaCategoria(entrada, nome)
}

function trocarNoTopo(entrada: EntradaDoTopo, nome: string): EntradaDoTopo {
  if (entrada.kind !== 'category') return entrada
  if ('custom' in entrada)
    return entrada.name === OBJETOS_NOME ? { ...entrada, name: nome } : entrada
  return trocarNaCategoria(entrada, nome)
}

/**
 * O Inventor chama os objetos de "Fichas e coleções" (proposta visual de 11/12/2026, prancha F2):
 * uma ficha guarda as informações de um personagem e a coleção junta as fichas. Só o NOME da
 * categoria muda; os blocos, o nível que libera a categoria e o que ela gera ficam iguais.
 */
export function comFichasDoInventor(
  toolbox: ToolboxConfiguration,
  nome: string,
): ToolboxConfiguration {
  return { ...toolbox, contents: toolbox.contents.map((entrada) => trocarNoTopo(entrada, nome)) }
}
