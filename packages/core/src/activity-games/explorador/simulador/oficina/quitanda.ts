import { entregar, escolher, juntar, medir, ordenar, type Tarefa, trocar } from './tarefas'

/** Loja da escola. Os valores mudam na biblioteca, assim como a pessoa e o produto. */
export function quitanda(n: number, r: number, b: boolean): Tarefa {
  const x = b ? 3 : 2,
    y = b ? 2 : 1
  const a = b ? 'livro' : 'pincel',
    c = b ? 'lápis' : 'flor',
    d = b ? 'bola' : 'pipa'
  const itens = [a, c, d]
  const precos = itens.map(
    (p, i) => p + '|' + [x, y, 4][i] + ([x, y, 4][i] === 1 ? ' moeda' : ' moedas'),
  )
  const caixa = (q: number, inicio: number, cena: string, dica: string) =>
    medir(
      'Quantas moedas? Ajuste a pilha.',
      cena,
      'moedas',
      inicio,
      q,
      10,
      dica,
      'A pilha mostra a quantidade certa de moedas.',
    )
  const pares = (diferentes: boolean) =>
    entregar(
      'Separe os pedidos. Escolha uma peça e toque no cliente.',
      '',
      itens,
      ['gato|' + c, 'coelho|' + (diferentes ? a : c)],
      [1, diferentes ? 0 : 1],
      'Cada cliente mostra o que quer receber.',
      'As duas entregas combinaram com os pedidos.',
    )
  const pedido = (q: number) =>
    juntar(
      'Escolha ' + q + ' itens diferentes gastando o mínimo.',
      'Um de cada tipo escolhido.',
      precos,
      q === 2 ? [1, 0] : [0, 1, 2],
      'Comece pelo menor preço e compare os demais.',
      'Você completou o pedido sem repetir produtos.',
    )
  const corrigir = () =>
    trocar(
      'Troque só o produto que está errado.',
      '',
      itens,
      [a, c, d],
      [0, 1, 2],
      [0, 2, 2],
      'Compare cada produto com o pedido acima dele.',
      'Uma troca resolveu. Os outros produtos ficaram no lugar.',
    )
  switch (n) {
    case 1:
      return r === 0
        ? escolher(
            'O que dá para levar?',
            'Você tem ' + y + ' ' + (y === 1 ? 'moeda.' : 'moedas.'),
            precos,
            1,
            'Compare cada preço com o que você tem.',
            'O preço coube no bolso!',
          )
        : caixa(
            x,
            0,
            'A etiqueta mostra ' + x + ' moedas. Separe o preço exato.',
            'Use uma moeda por vez.',
          )
    case 2:
      return r === 0
        ? caixa(
            x + y,
            0,
            'Junte os preços de ' + x + ' e ' + y + ' moedas.',
            'Comece com um montinho. Acrescente o outro.',
          )
        : ordenar(
            'Toque do menor preço para o maior.',
            'Organize a vitrine.',
            [precos[1]!, precos[0]!, precos[2]!],
            Number(b),
            'Procure primeiro o menor preço.',
            'Agora fica fácil comparar os preços.',
          )
    case 3:
      return r === 0
        ? pares(!b)
        : juntar(
            'Monte um par de produtos iguais.',
            'Gaste exatamente ' + 2 * x + ' moedas.',
            precos,
            [0, 0],
            'Some duas vezes o preço do mesmo produto.',
            'Você respeitou o par e o preço.',
          )
    case 4:
      return r === 0
        ? caixa(
            x + y + 4,
            2,
            'Some as três etiquetas de ' + x + ', ' + y + ' e 4 moedas.',
            'Junte dois preços. Depois, some o último.',
          )
        : caixa(
            10 - x - y - 4,
            10,
            'Três peças custam ' + x + ', ' + y + ' e 4 moedas. De 10, quantas sobram?',
            'Tire um preço por vez.',
          )
    case 5:
      return r === 0
        ? corrigir()
        : escolher(
            'Qual lanche atende ao pedido?',
            b ? 'Sem leite, até 4 moedas.' : 'Sem queijo, até 3 moedas.',
            b ? ['Leite · 2', 'Suco · 5', 'Água · 3'] : ['Queijo · 2', 'Pão · 3', 'Bolo · 4'],
            b ? 2 : 1,
            'Elimine o que a pessoa não quer. Confira o preço.',
            'Você respeitou a preferência e o limite.',
          )
    case 6:
      return r === 0
        ? juntar(
            'Monte um kit com dois produtos diferentes.',
            'Precisa ter ' + d + ' e custar até ' + (4 + y) + ' moedas.',
            precos,
            [2, 1],
            'Separe o produto obrigatório e veja quanto resta.',
            'O kit tem o que foi pedido e cabe no bolso.',
          )
        : pares(b)
    case 7:
      return r === 0
        ? juntar(
            'Marque todos os preços que servem.',
            'Pode gastar até ' + x + ' moedas.',
            precos,
            [0, 1],
            'Um preço menor também serve.',
            'Até inclui os preços menores e o próprio limite.',
          )
        : escolher(
            'Agora tem que ser o valor certinho.',
            'Gaste exatamente ' + x + ' moedas.',
            precos,
            0,
            'O preço precisa ser igual ao pedido.',
            'Você gastou o valor exato.',
          )
    case 8:
      return r === 0
        ? caixa(
            4 - y,
            0,
            'Sai uma peça de 4 moedas e entra outra de ' + y + '. Quanto você economizou?',
            'Compare o preço antigo com o novo.',
          )
        : trocar(
            'Atualize só a conta que mudou.',
            'O pacote custa 8 moedas. Sai um produto de 4 e entra outro de ' + y + '.',
            ['8 moedas', 4 + y + ' moedas', '4 moedas'],
            ['Antes', 'Depois'],
            [0, 1],
            [0, 0],
            'Desconte o preço antigo e acrescente o novo.',
            'O primeiro registro ficou igual. O segundo mostra a nova soma.',
          )
    case 9:
      return r === 0
        ? ordenar(
            'Organize o atendimento.',
            'O cliente ainda vai contar o que quer.',
            b
              ? ['Escutar o cliente', 'Somar os preços', 'Receber o valor exato']
              : ['Ouvir o pedido', 'Montar o pacote', 'Conferir a entrega'],
            Number(b),
            'Descubra o pedido antes de preparar o pacote.',
            'Você conferiu antes de entregar.',
          )
        : pedido(2)
    default:
      return r === 0
        ? juntar(
            'Separe dois produtos diferentes.',
            'Inclua a bola e gaste exatamente 7 moedas.',
            precos,
            [2, 0],
            'Quanto sobra para a outra peça depois da bola?',
            'O pacote respeita as duas condições.',
          )
        : caixa(
            3,
            10,
            'O pacote custa 7 moedas. De 10, quanto volta?',
            'Tire o preço do pacote do dinheiro recebido.',
          )
  }
}
