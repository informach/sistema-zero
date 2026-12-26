import type { FaiscaTrailStop } from './intermediario'
import type { FaiscaPagina } from './paginas'
export const PARADAS_FINANCEIRAS = [
  {
    number: 1,
    title: 'Mercadinho',
    island: 1,
    mechanic: 'planejamento',
    skill: 'Montar uma cesta',
    home: 'Mostre outra compra que também cabe.',
    basico: 2,
  },
  {
    number: 2,
    title: 'Duas para a viagem',
    island: 1,
    mechanic: 'planejamento',
    skill: 'Reservar a passagem',
    home: 'Mostre as duas que ficaram para a volta.',
    basico: 8,
  },
  {
    number: 3,
    title: 'Cartão e saldo',
    island: 1,
    mechanic: 'planejamento',
    skill: 'Conferir o saldo',
    home: 'Aponte de onde vieram as moedinhas do suco.',
    basico: 1,
  },
  {
    number: 4,
    title: 'Chuva no parque',
    island: 1,
    mechanic: 'planejamento',
    skill: 'Priorizar uma necessidade',
    home: 'O que mudou na segunda vez?',
    basico: 3,
  },
  {
    number: 5,
    title: 'O suco e a entrega',
    island: 2,
    mechanic: 'planejamento',
    skill: 'Somar preço e entrega',
    home: 'Mostre como a entrega mudou a escolha.',
    basico: 4,
  },
  {
    number: 6,
    title: 'Os pacotes',
    island: 2,
    mechanic: 'planejamento',
    skill: 'Comparar por quantidade',
    home: 'Mostre por que a escolha mudou.',
    basico: 4,
  },
  {
    number: 7,
    title: 'Quanto falta para a bola?',
    island: 2,
    mechanic: 'planejamento',
    skill: 'Completar uma meta',
    home: 'Mostre quais moedinhas chegaram depois.',
    basico: 5,
  },
  {
    number: 8,
    title: 'Guardar para depois',
    island: 2,
    mechanic: 'planejamento',
    skill: 'Planejar uma reserva',
    home: 'Mostre um lanche que deixaria uma moedinha livre.',
    basico: 6,
  },
  {
    number: 9,
    title: 'Dois destinos',
    island: 3,
    mechanic: 'planejamento',
    skill: 'Distribuir um orçamento',
    home: 'Aponte o que ainda dá para usar.',
    basico: 7,
  },
  {
    number: 10,
    title: 'Chega a tempo?',
    island: 3,
    mechanic: 'planejamento',
    skill: 'Conferir a data de acesso',
    home: 'Mostre por que a caixa com mais moedinhas nem sempre serve.',
    basico: 6,
  },
  {
    number: 11,
    title: 'As duas caixas',
    island: 3,
    mechanic: 'planejamento',
    skill: 'Conferir prazo e valor',
    home: 'Que outra informação ajudou a decidir?',
    basico: 7,
  },
  {
    number: 12,
    title: 'O combinado',
    island: 3,
    mechanic: 'planejamento',
    skill: 'Comparar devoluções',
    home: 'Aponte o que muda entre os combinados.',
    basico: 6,
  },
  {
    number: 13,
    title: 'Para onde vai?',
    island: 4,
    mechanic: 'planejamento',
    skill: 'Entender o título público',
    home: 'Mostre como seria guardar em casa.',
    basico: 5,
  },
  {
    number: 14,
    title: 'Sobe ou desce?',
    island: 4,
    mechanic: 'planejamento',
    skill: 'Observar a variação',
    home: 'Mostre o caminho em que a parte perdeu valor.',
    basico: 4,
  },
  {
    number: 15,
    title: 'Na bolsa',
    island: 4,
    mechanic: 'planejamento',
    skill: 'Distinguir ação e bolsa',
    home: 'Mostre o que foi vendido e onde aconteceu a troca.',
    basico: 1,
  },
  {
    number: 16,
    title: 'Dois combinados',
    island: 4,
    mechanic: 'planejamento',
    skill: 'Distinguir empréstimo e ação',
    home: 'Mostre qual cartão tem um compromisso de devolução.',
    basico: 6,
  },
  {
    number: 17,
    title: 'Meu plano para o parque',
    island: 5,
    mechanic: 'planejamento',
    skill: 'Rever um plano',
    home: 'Mostre o que mudou quando o brinquedo ficou mais caro.',
    basico: 9,
    desafio: true,
  },
] as const satisfies readonly FaiscaTrailStop[]
export const PAGINAS_FINANCEIRAS: Readonly<Record<number, FaiscaPagina>> = {
  '1': {
    fala: 'É dia de piquenique! Temos quatro moedinhas para o lanche.',
    rodadas: ['Montar uma cesta', 'Guardar para a volta', 'Cartão de desafio'],
    ajudar: [
      'Compare as bolinhas dos preços com as moedinhas da carteira.',
      'Conte o que ficou na carteira depois de cada compra.',
    ],
    observar: [
      'Mostre outra compra que também cabe.',
      'Consegue rever o plano quando uma condição muda?',
    ],
  },
  '2': {
    fala: 'Vamos de ônibus. Parte do dinheiro é para a volta.',
    rodadas: ['Reservar a passagem', 'Passagem mais cara', 'Cartão de desafio'],
    ajudar: [
      'Das cinco moedinhas, leve duas para o ônibus.',
      'Separe três das cinco. Conte as que ficaram.',
    ],
    observar: [
      'Mostre as duas que ficaram para a volta.',
      'Consegue rever o plano quando uma condição muda?',
    ],
  },
  '3': {
    fala: 'A Debinha quer comprar um suco. Será que o cartão vai funcionar?',
    rodadas: ['Conferir o saldo', 'Saldo inicial', 'Cartão de desafio'],
    ajudar: [
      'O cartão usa o dinheiro da conta. Experimente pagar.',
      'Já há uma na conta. Junte apenas o que falta.',
    ],
    observar: [
      'Aponte de onde vieram as moedinhas do suco.',
      'Consegue rever o plano quando uma condição muda?',
    ],
  },
  '4': {
    fala: 'Choveu no parque. A Debinha tem quatro moedinhas para se proteger.',
    rodadas: ['Priorizar uma necessidade', 'Chuva e passagem', 'Cartão de desafio'],
    ajudar: ['Veja se ela já tem uma capa.', 'Confira a proteção e a moedinha da volta.'],
    observar: ['O que mudou na segunda vez?', 'Consegue rever o plano quando uma condição muda?'],
  },
  '5': {
    fala: 'O suco é igual. Só uma barraca cobra a entrega à parte.',
    rodadas: ['Somar preço e entrega', 'Outra entrega', 'Cartão de desafio'],
    ajudar: [
      'Conte o suco e a entrega juntos.',
      'Compare a sobra depois de juntar suco e entrega.',
    ],
    observar: [
      'Mostre como a entrega mudou a escolha.',
      'Consegue rever o plano quando uma condição muda?',
    ],
  },
  '6': {
    fala: 'Uma barraca vende uma maçã só. A outra vende o saquinho com duas.',
    rodadas: ['Comparar por quantidade', 'Três maçãs', 'Cartão de desafio'],
    ajudar: [
      'Teste as duas barracas. Conte também a moedinha da entrega.',
      'Veja primeiro se há três maçãs. Depois compare os preços.',
    ],
    observar: [
      'Mostre por que a escolha mudou.',
      'Consegue rever o plano quando uma condição muda?',
    ],
  },
  '7': {
    fala: 'Já guardamos quatro moedinhas. A bola custa seis.',
    rodadas: ['Completar uma meta', 'Outro saldo', 'Cartão de desafio'],
    ajudar: [
      'Cada espaço vazio precisa de uma moedinha. Quantos espaços você vê?',
      'Junte cada grupo às três já guardadas.',
    ],
    observar: [
      'Mostre quais moedinhas chegaram depois.',
      'Consegue rever o plano quando uma condição muda?',
    ],
  },
  '8': {
    fala: 'Amanhã tem festival de pipas. Hoje bateu aquela fome!',
    rodadas: ['Planejar uma reserva', 'A pipa subiu', 'Cartão de desafio'],
    ajudar: [
      'Separe duas para amanhã. O lanche precisa caber no que sobrou.',
      'Compare a sobra com as três moedinhas da pipa.',
    ],
    observar: [
      'Mostre um lanche que deixaria uma moedinha livre.',
      'Consegue rever o plano quando uma condição muda?',
    ],
  },
  '9': {
    fala: 'Uma carteira, dois planos. Será que sobra alguma coisa?',
    rodadas: ['Distribuir um orçamento', 'Uma livre', 'Cartão de desafio'],
    ajudar: [
      'Complete as bolinhas de cada destino. Depois, veja o que ficou livre.',
      'O suco custa duas. Para a pipa vão três ao cofrinho.',
    ],
    observar: [
      'Aponte o que ainda dá para usar.',
      'Consegue rever o plano quando uma condição muda?',
    ],
  },
  '10': {
    fala: 'A festa está chegando. Cada caixa abre num dia diferente.',
    rodadas: ['Conferir a data de acesso', 'Preço e data', 'Cartão de desafio'],
    ajudar: [
      'Olhe o dia de cada caixa. Ela já abriu no dia da festa?',
      'Olhe o dia de abrir e conte as moedinhas da caixa.',
    ],
    observar: [
      'Mostre por que a caixa com mais moedinhas nem sempre serve.',
      'Consegue rever o plano quando uma condição muda?',
    ],
  },
  '11': {
    fala: 'O passeio é no dia quatro. As duas caixas abrem antes.',
    rodadas: ['Conferir prazo e valor', 'Outro passeio', 'Cartão de desafio'],
    ajudar: [
      'Vire os dois cartões para ver quantas moedinhas voltam.',
      'Cheque as moedinhas e depois a data. O próprio dia vale.',
    ],
    observar: [
      'Que outra informação ajudou a decidir?',
      'Consegue rever o plano quando uma condição muda?',
    ],
  },
  '12': {
    fala: 'Quem empresta fica sem as moedinhas por um tempo. No dia combinado, elas voltam.',
    rodadas: ['Comparar devoluções', 'Antes da feira', 'Cartão de desafio'],
    ajudar: [
      'Confira o dia de devolver. O valor é o mesmo.',
      'Antes do dia quatro é até o dia três. Confira o valor.',
    ],
    observar: [
      'Aponte o que muda entre os combinados.',
      'Consegue rever o plano quando uma condição muda?',
    ],
  },
  '13': {
    fala: 'O governo cuida da rua, da escola e do hospital. Para fazer uma ponte, ele pede moedinhas emprestadas.',
    rodadas: ['Entender o título público', 'O caminho de volta', 'Cartão de desafio'],
    ajudar: [
      'Veja quem pediu a moedinha emprestada. Quem pede emprestado devolve.',
      'A Debinha emprestou. Na volta a moedinha chega até ela.',
    ],
    observar: [
      'Mostre como seria guardar em casa.',
      'Consegue rever o plano quando uma condição muda?',
    ],
  },
  '14': {
    fala: 'A padaria foi dividida em pedacinhos iguais. A Debinha comprou um. Esse pedacinho se chama ação.',
    rodadas: ['Observar a variação', 'Mesmo preço', 'Cartão de desafio'],
    ajudar: [
      'Compare cada resultado com as cinco moedinhas do começo.',
      'Compare o preço de hoje com as cinco de ontem.',
    ],
    observar: [
      'Mostre o caminho em que a parte perdeu valor.',
      'Consegue rever o plano quando uma condição muda?',
    ],
  },
  '15': {
    fala: 'Esta bolsa não é de carregar. É o lugar onde as pessoas compram e vendem ações.',
    rodadas: ['Distinguir ação e bolsa', 'Quem comprou?', 'Cartão de desafio'],
    ajudar: [
      'Na bolsa, uma pessoa vende e outra compra. Olhe quem ficou com cada coisa.',
      'Quem pagou as cinco moedinhas? Foi essa pessoa que comprou.',
    ],
    observar: [
      'Mostre o que foi vendido e onde aconteceu a troca.',
      'Consegue rever o plano quando uma condição muda?',
    ],
  },
  '16': {
    fala: 'Quem empresta recebe de volta. Quem compra um pedacinho da loja vira dono junto.',
    rodadas: ['Distinguir empréstimo e ação', 'Participar da loja', 'Cartão de desafio'],
    ajudar: [
      'Emprestar tem combinado de devolução. Uma ação pode mudar de valor.',
      'Procure a parte da loja que pode mudar de preço.',
    ],
    observar: [
      'Mostre qual cartão tem um compromisso de devolução.',
      'Consegue rever o plano quando uma condição muda?',
    ],
  },
  '17': {
    fala: 'Um passeio no parque com seis moedinhas. Vamos fazer um plano?',
    rodadas: ['Rever um plano', 'Pagar a entrada', 'Cartão de desafio'],
    ajudar: [
      'Compare as bolinhas. Qual brinquedo deixa mais moedinhas para o lanche?',
      'Depois de escolher o lanche e o brinquedo, confira a entrada.',
    ],
    observar: [
      'Mostre o que mudou quando o brinquedo ficou mais caro.',
      'Consegue rever o plano quando uma condição muda?',
    ],
  },
}
