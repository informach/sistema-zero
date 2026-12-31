/** Uma prática cabe no quadro da Oficina. Guarda só índices, na ordem dos espaços;
 * -1 indica um espaço livre. O enunciado e a regra vêm do mesmo caso no servidor. */
export type Tarefa = {
  tipo: 'escolher' | 'juntar' | 'ordenar' | 'entregar' | 'trocar' | 'medir'
  pedido: string
  cena: string
  pecas: string[]
  lugares: string[]
  meta: number[]
  dica: string
  efeito: string
  antes?: number[]
  quantidade?: number
  previsao?: readonly { preco: number; usos: number }[]
}
export function escolher(
  pedido: string,
  cena: string,
  itens: string[],
  certa: number,
  dica: string,
  efeito: string,
): Tarefa {
  return {
    tipo: 'escolher',
    pedido,
    cena,
    pecas: itens,
    lugares: ['Escolha'],
    meta: [certa],
    dica,
    efeito,
  }
}
export function juntar(
  pedido: string,
  cena: string,
  pecas: string[],
  meta: number[],
  dica: string,
  efeito: string,
): Tarefa {
  return {
    tipo: 'juntar',
    pedido,
    cena,
    pecas,
    lugares: meta.map((_, i) => String(i + 1)),
    meta,
    dica,
    efeito,
  }
}
export function ordenar(
  pedido: string,
  cena: string,
  ordem: string[],
  giro: number,
  dica: string,
  efeito: string,
): Tarefa {
  const n = 1 + (giro % (ordem.length - 1))
  const pecas = ordem.slice(n).concat(ordem.slice(0, n))
  return {
    ...juntar(
      pedido,
      cena,
      pecas,
      ordem.map((p) => pecas.indexOf(p)),
      dica,
      efeito,
    ),
    tipo: 'ordenar',
  }
}
export function entregar(
  pedido: string,
  cena: string,
  pecas: string[],
  lugares: string[],
  meta: number[],
  dica: string,
  efeito: string,
): Tarefa {
  return { tipo: 'entregar', pedido, cena, pecas, lugares, meta, dica, efeito }
}
export function trocar(
  pedido: string,
  cena: string,
  pecas: string[],
  lugares: string[],
  meta: number[],
  antes: number[],
  dica: string,
  efeito: string,
): Tarefa {
  return { ...entregar(pedido, cena, pecas, lugares, meta, dica, efeito), tipo: 'trocar', antes }
}
export function medir(
  pedido: string,
  cena: string,
  unidade: string,
  inicio: number,
  meta: number,
  limite: number,
  dica: string,
  efeito: string,
): Tarefa {
  return {
    tipo: 'medir',
    pedido,
    cena,
    pecas: [unidade],
    lugares: [unidade],
    meta: [meta],
    antes: [inicio],
    quantidade: limite,
    dica,
    efeito,
  }
}

export const posicoesIniciais = (t: Tarefa) => t.antes ?? t.meta.map(() => -1)
export function lerPosicoes(t: Tarefa, valor: string) {
  if (valor.length > 32) return null
  const partes = valor.split(',')
  if (partes.length !== t.meta.length) return null
  const escolhas = partes.map(Number)
  if (
    escolhas.some(
      (n, i) =>
        !Number.isInteger(n) ||
        String(n) !== partes[i] ||
        n < (t.tipo === 'medir' ? 0 : -1) ||
        n > (t.quantidade ?? t.pecas.length - 1),
    )
  )
    return null
  if (t.tipo === 'ordenar') {
    const usadas = escolhas.filter((i) => i !== -1)
    if (new Set(usadas).size !== usadas.length) return null
  }
  return escolhas
}
export function atende(t: Tarefa, valor: string) {
  const posicoes = lerPosicoes(t, valor)
  if (!posicoes) return false
  if (t.tipo === 'juntar') return [...posicoes].sort().join() === [...t.meta].sort().join()
  return t.meta.every((alvo, i) => posicoes[i] === alvo)
}
export function instrucao(t: Tarefa, valor: string) {
  const escolhas = lerPosicoes(t, valor) ?? posicoesIniciais(t)
  switch (t.tipo) {
    case 'ordenar':
      return 'Toque na ordem. Para corrigir, toque no que já entrou.'
    case 'medir':
      return 'Ajuste com menos e mais.'
    case 'juntar':
      return escolhas.includes(-1)
        ? 'Toque nas peças para completar.'
        : 'Toque numa peça para tirar.'
    case 'entregar':
      return 'Toque numa peça e depois no destino.'
    case 'trocar':
      return 'Escolha a peça e toque onde quer trocar.'
    case 'escolher':
      return 'Toque em uma opção.'
  }
}
