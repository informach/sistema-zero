import { entregar, escolher, juntar, medir, type Tarefa, trocar } from './tarefas'

const bancas = [
  ['maçã', 'banana', 'uva'],
  ['pão', 'queijo', 'bolo'],
  ['bola', 'pipa', 'carrinho'],
  ['flor', 'folha', 'morango'],
  ['lápis', 'pincel', 'livro'],
  ['cenoura', 'pera', 'milho'],
] as const
const amigos = ['coelho', 'gato', 'sapo']
/** O pedido é sempre visível. A criança resolve pelas figuras, mesmo sem ler. */
export function feirinha(n: number, r: number, biblioteca: boolean): Tarefa {
  const b = (n - 1 + r + (biblioteca ? 3 : 0)) % bancas.length
  const itens = [...bancas[n === 2 && biblioteca ? 0 : n === 6 && biblioteca && r === 2 ? 3 : b]!]
  const i = (r + n + (biblioteca ? 1 : 0)) % 3,
    j = (i + 1) % 3,
    k = (i + 2) % 3
  const a = itens[i]!,
    outro = itens[j]!
  const igual = 'Olhe o desenho do pedido. Procure o mesmo desenho.'
  const par = 'Olhe um desenho de cada vez. O que falta?'

  const reconhecer = () =>
    escolher(
      'O que o cliente pediu? Toque no desenho igual.',
      a,
      itens,
      i,
      igual,
      'Você ouviu o pedido e achou o que ele queria!',
    )
  const separar = (meta: number[]) =>
    juntar(
      'Monte o pedido. Toque uma vez para cada desenho.',
      meta.map((x) => itens[x]).join('|'),
      itens,
      meta,
      par,
      'O pedido ficou completo!',
    )
  const levar = (meta: number[]) =>
    entregar(
      'Toque num produto. Depois, toque no amigo que pediu.',
      '',
      itens,
      meta.map((x, l) => amigos[l] + '|' + itens[x]),
      meta,
      'Olhe o pedido ao lado de cada amigo.',
      'Cada amigo recebeu o que pediu!',
    )
  const corrigir = (meta: number[], antes: number[]) =>
    trocar(
      'Tem uma troca! Toque no produto certo e depois no que veio errado.',
      '',
      itens,
      meta.map((x) => itens[x]!),
      meta,
      antes,
      'Compare o de cima com o de baixo. Troque só o diferente.',
      'Você consertou o pedido sem mexer no que estava certo!',
    )
  const falta = (meta: number[]) =>
    entregar(
      'Falta um! Toque nele e depois no lugar vazio.',
      '',
      itens,
      meta.map((x) => itens[x]!),
      meta,
      par,
      'Agora não falta nada!',
    )
  const completar = (meta: number[], buraco: number): Tarefa => ({
    ...falta(meta),
    antes: meta.map((x, l) => (l === buraco ? -1 : x)),
  })
  const contar = (q: number) =>
    medir(
      'Use mais ou menos. Deixe um para cada amigo.',
      amigos.slice(0, q).join('|'),
      a,
      q === 3 ? 1 : 3,
      q,
      4,
      'Olhe os amigos e conte os produtos.',
      'Um para cada um. Ninguém ficou sem!',
    )
  const repetido = () =>
    escolher(
      'Qual aparece duas vezes? Toque nele.',
      [a, outro, a].join('|'),
      itens,
      i,
      'Ache os dois desenhos iguais.',
      'Você achou o que se repete!',
    )
  const retirar = () =>
    escolher(
      'Olhe o pedido lá em cima. Qual dos três de baixo ficou de fora?',
      [outro, a].join('|'),
      itens,
      k,
      'Compare com o pedido. Um desenho não aparece lá.',
      'Você achou o que estava sobrando!',
    )
  switch (n) {
    case 1:
      return [reconhecer(), completar([j, i], 1), levar([k, j])][r]!
    case 2:
      return [repetido(), separar([j, j]), corrigir([i, i], [i, k])][r]!
    case 3:
      return [separar([i, j]), levar([k, j]), completar([j, k], 0)][r]!
    case 4:
      return [contar(3), separar([j, j, j]), levar([k, k, k])][r]!
    case 5:
      return [repetido(), completar([j, i, j], 1), separar([k, k, j])][r]!
    case 6:
      return [retirar(), separar([i, k, j]), levar([j, k, i])][r]!
    case 7:
      return [corrigir([i, j], [k, j]), retirar(), corrigir([k, i, j], [k, i, i])][r]!
    case 8:
      return [completar([i, k, i], 0), contar(2), corrigir([j, k, k], [j, i, k])][r]!
    case 9:
      return [completar([k, i, j], 2), corrigir([i, j, i], [i, j, j]), levar([k, i, j])][r]!
    default:
      return [levar([j, k, i]), completar([i, k, k], 1), corrigir([i, j, k], [k, j, k])][r]!
  }
}
