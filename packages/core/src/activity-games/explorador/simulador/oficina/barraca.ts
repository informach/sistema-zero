import { entregar, escolher, juntar, medir, ordenar, type Tarefa, trocar } from './tarefas'

export function barraca(n: number, r: number, b: boolean): Tarefa {
  const q = (b ? 8 : 6) + (n === 9 ? 1 : n === 10 ? 3 : 0),
    preco = b ? 5 : 4,
    vendas = q - 2
  const conta = (
    pergunta: string,
    contexto: string,
    unidade: string,
    alvo: number,
    dica: string,
    efeito: string,
  ) =>
    medir(
      pergunta,
      contexto,
      unidade,
      Math.max(0, alvo - (b ? 4 : 3)),
      alvo,
      alvo + 6,
      dica,
      efeito,
    )
  const movimento =
    'Foram preparados ' + q + ' copos. Saíram ' + vendas + ' a R$ ' + preco + ' cada.'
  const receita = vendas * preco
  const lucro = receita - q * 2
  const fechar = () =>
    entregar(
      'Ligue cada valor à linha do caixa.',
      movimento + ' Custo de R$ 2 por copo preparado.',
      [lucro, receita, q * 2].map((v) => 'R$ ' + v),
      ['Receita', 'Custo', 'Lucro'],
      [1, 2, 0],
      'Entram as vendas. Sai o custo de todo o lote.',
      'O caixa mostra o que entrou, o que saiu e o que sobrou.',
    )
  const medirVenda = () =>
    conta(
      'Quantos copos dá para vender?',
      'Há ' + q + ' copos e ' + (q + 3) + ' pessoas querendo comprar.',
      'copos',
      q,
      'Uma venda consome um copo.',
      'O estoque limita as vendas, mesmo com fila.',
    )
  switch (n) {
    case 1:
      return r === 0
        ? escolher(
            'Qual grupo orienta o preparo?',
            q + 5 + ' pessoas passaram. ' + q + ' comprariam pelo preço da placa.',
            [q + 5 + ' visitantes', q + ' compradores', 'Todos da escola'],
            1,
            'Quem aceitou o preço?',
            'Passar pela banca não garante uma compra.',
          )
        : ordenar(
            'Organize o teste da barraca.',
            'Antes de comprar tudo, faça um teste pequeno.',
            b
              ? ['Anunciar o sabor e o preço', 'Registrar as reservas', 'Definir o primeiro lote']
              : ['Mostrar o preço', 'Ouvir quem compraria', 'Planejar a quantidade'],
            Number(b),
            'Para saber se alguém pagaria, primeiro mostre o preço.',
            'Você estimou a procura antes de preparar.',
          )
    case 2:
      return r === 0
        ? medirVenda()
        : conta(
            'Quantos copos sobraram?',
            movimento,
            'copos',
            2,
            'Retire do preparo os que saíram.',
            'A sobra é o que foi preparado e não saiu.',
          )
    case 3:
      return r === 0
        ? conta(
            'Registre a receita.',
            movimento,
            'reais',
            receita,
            'Multiplique o número de vendas pelo preço.',
            'Receita é o dinheiro das vendas, antes dos gastos.',
          )
        : entregar(
            'Separe as entradas e saídas.',
            'O caixa começa vazio.',
            b
              ? ['Pagamento das embalagens', 'Recebimento das encomendas']
              : ['Compra de gelo', 'Venda do suco'],
            ['Entra dinheiro', 'Sai dinheiro'],
            [1, 0],
            'Quem paga em cada situação?',
            'Você distinguiu venda de gasto.',
          )
    case 4:
      return r === 0
        ? conta(
            'Quanto custou o lote?',
            movimento + ' Cada preparo custa R$ 2.',
            'reais',
            q * 2,
            'Os copos que sobraram também custaram.',
            'O custo inclui o lote todo.',
          )
        : juntar(
            'Marque os gastos do preparo.',
            b ? 'Feira de suco de uva' : 'Barraca de limonada',
            [b ? 'Uvas' : 'Limões', 'Vendas', 'Gelo'],
            [0, 2],
            'Selecione o que a barraca precisou comprar.',
            'Receber uma venda é uma entrada.',
          )
    case 5:
      return r === 0
        ? conta(
            'Quanto sobra de uma venda?',
            'Preço de R$ ' + preco + '. Novo custo de R$ 2.',
            'reais',
            preco - 2,
            'Tire o gasto do preço.',
            'O custo maior deixa menos dinheiro por venda.',
          )
        : escolher(
            'Qual receita deixa mais por copo?',
            'As duas vendem por R$ ' + preco + '.',
            ['Custo de R$ 3', 'Custo de R$ 2', 'Mesmo resultado'],
            1,
            'Compare os gastos com o mesmo preço.',
            'A receita com menor custo deixa mais por venda.',
          )
    case 6:
      return r === 0
        ? fechar()
        : conta(
            'Registre o lucro.',
            movimento + ' O lote custou R$ ' + 2 * q + '.',
            'reais',
            lucro,
            'Desconte o lote todo da receita.',
            'O resultado positivo é o lucro.',
          )
    case 7:
      return r === 0
        ? conta(
            'Estime a fila após a promoção.',
            q +
              ' pessoas querem comprar. Cada real de desconto atrai mais duas. O desconto é de R$ ' +
              (b ? 2 : 1) +
              '.',
            'pessoas',
            q + (b ? 4 : 2),
            'Conte duas novas pessoas por real de desconto.',
            'Confira agora se há copos para todos.',
          )
        : escolher(
            'Qual preço gera mais receita hoje?',
            'Só há ' + q + ' copos e em ambos os preços a fila compra tudo.',
            ['R$ ' + (preco - 1), 'R$ ' + preco, 'Tanto faz'],
            1,
            'A quantidade vendida fica igual.',
            'Com estoque esgotado, baixar o preço só reduziria a receita neste caso.',
          )
    case 8:
      return r === 0
        ? conta(
            'Planeje o novo lote sem sobras.',
            movimento + ' A procura vai se repetir.',
            'copos',
            vendas,
            'Use as vendas como previsão.',
            'Ajustar o lote evita gasto com sobras.',
          )
        : trocar(
            'Corrija a linha errada.',
            movimento,
            ['2', String(q), String(vendas)],
            ['Preparados', 'Vendidos', 'Sobra'],
            [1, 2, 0],
            [1, 2, 1],
            'Compare o que entrou e o que saiu do estoque.',
            'Agora vendidos e sobra somam o lote.',
          )
    case 9:
      return r === 0
        ? fechar()
        : ordenar(
            'Monte a conta do resultado.',
            'Comece pelos pedidos.',
            b
              ? ['Registrar os pedidos pagos', 'Somar os pagamentos', 'Tirar os gastos do total']
              : ['Contar as vendas', 'Calcular a receita', 'Descontar os custos'],
            Number(b),
            'A receita depende de quantos compraram.',
            'O resultado considera entradas e saídas.',
          )
    default:
      return r === 0
        ? conta(
            'Quantos copos foram vendidos?',
            'Entraram R$ 35. Cada copo saiu por R$ 5.',
            'copos',
            7,
            'Conte grupos de cinco.',
            'A divisão recupera a quantidade.',
          )
        : fechar()
  }
}
