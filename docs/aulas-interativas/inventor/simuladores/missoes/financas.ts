/** Educação financeira do Inventor (11 a 12 anos), no Rali Lunar: comprar, guardar e investir. */
import type { Parada } from '../../../../aulas-interativas-tecnico/computador/missao'
import {
  avancar,
  carrinhos,
  edicoes,
  momentos,
  pix,
  tabela,
} from '../../../../aulas-interativas-tecnico/computador/moldes'

/* ══ 1. Peças do rover ══ */

const rodasDoRover = carrinhos({
  nome: 'As rodas do rover',
  fala: 'O rover precisa de 4 rodas. O carrinho A cobra frete e o B dá um cupom. Veja os dois totais e escolha o menor.',
  lojas: [
    [
      ['4 rodas de R$ 12', 48],
      ['Frete', 8],
    ],
    [
      ['4 rodas de R$ 15', 60],
      ['Cupom', -6],
      ['Frete', 0],
    ],
  ],
  perguntas: [
    {
      texto: 'Quanto a equipe economiza com o menor total?',
      opcoes: ['R$ 2', 'R$ 12', 'R$ 54'],
      certa: 0,
      dica: 'Compare os dois totais, já com o frete e o cupom.',
      enganos: {
        'R$ 12': 'Doze é a diferença só das rodas. O frete e o cupom também entram.',
        'R$ 54': 'Cinquenta e quatro é o total de B. Quanto falta dele até o total de A?',
      },
      conta: (x) => Math.abs(x.carrinho(0) - x.carrinho(1)),
    },
  ],
  fim: 'A fica em 48 mais 8, que dá R$ 56. B fica em 60 menos 6, que dá R$ 54. A roda mais barata não fez a compra mais barata.',
})

const pagarAOficina = pix({
  nome: 'Pagar a oficina',
  fala: 'A oficina consertou a antena por R$ 84. Faça um Pix de treino e confira quanto sobra na conta da equipe.',
  saldo: 250,
  valor: 84,
  contatos: [{ nome: 'Oficina lunar', detalhe: 'Conserto da antena' }],
  perguntas: [
    {
      texto: 'Quanto ficou na conta?',
      opcoes: ['R$ 166', 'R$ 174', 'R$ 334'],
      certa: 0,
      dica: 'O comprovante mostra o saldo antes e o saldo agora.',
      enganos: {
        'R$ 174': 'Refaça a conta: 250 menos 80 é 170. Ainda faltam 4.',
        'R$ 334': 'Trezentos e trinta e quatro soma o Pix. O dinheiro saiu da conta.',
      },
      conta: (x) => x.saldo - 84,
    },
  ],
  fim: 'De R$ 250, saíram R$ 84 e ficaram R$ 166. O comprovante guarda para quem foi, quanto e o saldo.',
})

const cupomDeDez = carrinhos({
  nome: 'Dez por cento de desconto',
  fala: 'A mesma bateria está em duas lojas. A loja A dá 10% de desconto e a B não cobra frete. Compare os totais.',
  dica: 'Dez por cento é uma parte de dez. De R$ 80, são R$ 8.',
  loja: 'Loja',
  lojas: [
    [
      ['Bateria', 80],
      ['Desconto de 10%', '-10%'],
      ['Frete', 5],
    ],
    [
      ['Bateria', 75],
      ['Frete', 0],
    ],
  ],
  perguntas: [
    {
      texto: 'Que loja cobra menos, e quanto menos?',
      opcoes: ['B, R$ 2 a menos', 'A, R$ 3 a menos', 'As duas cobram igual'],
      certa: 0,
      dica: 'Na loja A, tire o desconto e some o frete antes de comparar.',
      enganos: {
        'A, R$ 3 a menos': 'Sem o frete, A sai por 72. O frete entra na conta: compare os totais.',
        'As duas cobram igual': 'Abra as duas lojas de novo e leia o total de cada uma.',
      },
      conta: (x) => {
        const [a, b] = [x.carrinho(0), x.carrinho(1)]
        return a > b ? `B, R$ ${a - b} a menos` : `A, R$ ${b - a} a menos`
      },
    },
  ],
  fim: 'Na A: 80 menos 8 dá 72, mais 5 de frete, R$ 77. Na B, R$ 75. O desconto chama a atenção, mas o total é que decide.',
})

const quantasBaterias = carrinhos({
  nome: 'Quando o frete compensa',
  fala: 'O rover leva 6 baterias. A loja A cobra R$ 14 cada, sem frete. A B cobra R$ 10 cada, com frete de R$ 21. Onde sai menos?',
  dica: 'O frete é cobrado uma vez só. Quanto mais itens, menos ele pesa em cada um.',
  loja: 'Loja',
  quantidade: {
    nome: 'Baterias',
    max: 10,
    certa: 6,
    fala: 'Leia o pedido e escolha a quantidade de baterias.',
    dica: 'A quantidade vale para as duas lojas de uma vez.',
  },
  lojas: [
    [
      ['Bateria', 14, 'vezes'],
      ['Frete', 0],
    ],
    [
      ['Bateria', 10, 'vezes'],
      ['Frete', 21],
    ],
  ],
  perguntas: [
    {
      texto: 'Quanto a equipe economiza comprando na loja B?',
      opcoes: ['R$ 3', 'R$ 4', 'R$ 24'],
      certa: 0,
      dica: 'Compare os totais com 6 baterias, já com o frete.',
      enganos: {
        'R$ 4': 'Quatro é a diferença de uma bateria. Compare os totais.',
        'R$ 24': 'Vinte e quatro é a economia nas baterias. Falta descontar o frete de 21.',
      },
      conta: (x) => x.carrinho(0, 6) - x.carrinho(1, 6),
    },
    {
      texto: 'E se fossem só 5 baterias?',
      opcoes: ['A loja A sairia por menos', 'A loja B continuaria melhor', 'Daria o mesmo total'],
      certa: 0,
      dica: 'Mude a quantidade para 5 e olhe os totais. Depois, volte para 6.',
      enganos: {
        'A loja B continuaria melhor': 'Com 5, a economia nas baterias é de 20. O frete é de 21.',
        'Daria o mesmo total': 'Com 5, A dá 70. Calcule B: 50 mais o frete.',
      },
    },
  ],
  fim: 'Com 6, A dá R$ 84 e B, R$ 81. Com 5, seriam 70 e 71. O frete só compensa a partir da sexta bateria.',
})

const quemRecebe = pix({
  nome: 'Conferir quem recebe',
  fala: 'A equipe comprou 3 cabos de R$ 17 na Peças da Lua. Há dois contatos parecidos. Escolha o certo, calcule e pague.',
  dica: 'Nome parecido é o truque mais comum. Confira o detalhe antes de pagar.',
  saldo: 120,
  valor: 51,
  contatos: [
    { nome: 'Peças da Lua Oficial', detalhe: 'Contato novo, sem compra' },
    { nome: 'Peças da Lua', detalhe: 'Pedido dos 3 cabos' },
  ],
  quem: [
    1,
    'Escolha para quem vai o Pix.',
    { '0': 'Esse contato é novo e não tem o seu pedido. Procure o que fala dos 3 cabos.' },
  ],
  conta: [
    'Escolha quem recebe e escreva o valor dos 3 cabos.',
    'Cada cabo custa R$ 17. O detalhe do contato fala do pedido.',
    'O valor do Pix não é o dos 3 cabos. Faça outro com o valor certo.',
    {
      '17': 'Dezessete paga um cabo só. A equipe comprou 3.',
      '34': 'Trinta e quatro paga 2 cabos. A equipe comprou 3.',
    },
  ],
  perguntas: [
    {
      texto: 'Quanto ficou na conta?',
      opcoes: ['R$ 51', 'R$ 69', 'R$ 103'],
      certa: 1,
      dica: 'Leia o saldo agora no comprovante.',
      enganos: {
        'R$ 51': 'Cinquenta e um foi o que saiu. Quanto ficou?',
        'R$ 103': 'Cento e três seria pagando um cabo só.',
      },
      conta: (x) => x.saldo - 3 * 17,
    },
  ],
  fim: 'Três cabos de 17 dão R$ 51, e a conta ficou com R$ 69. “Oficial” no nome não prova nada: o pedido, sim.',
})

const precoPorUnidade = tabela({
  nome: 'O preço de cada parafuso',
  fala: 'Três caixas de parafusos têm tamanhos diferentes. Passe os preços para a planilha e descubra onde cada parafuso sai por menos.',
  dica: 'Divida o preço da caixa pela quantidade de parafusos dela.',
  titulo: 'Caixas de parafusos',
  colunas: ['Caixa', 'Preço', 'Parafusos'],
  linhas: [
    ['Pequena', 12, 20],
    ['Média', 20, 40],
    ['Grande', 33, 60],
  ],
  preencher: true,
  comandos: ['grafico', 'ordem'],
  usa: ['grafico'],
  perguntas: [
    {
      texto: 'Em que caixa cada parafuso sai por menos?',
      opcoes: ['Pequena', 'Média', 'Grande'],
      certa: 1,
      dica: 'Divida o preço pelos parafusos, uma caixa de cada vez. Use a Calculadora.',
      enganos: {
        Pequena: 'Ela tem o menor preço, mas cada parafuso custa R$ 0,60. Faça a conta das outras.',
        Grande: 'Ela tem mais parafusos, e cada um custa R$ 0,55. Faça a conta da média.',
      },
      conta: (x) => {
        const cada = [0, 1, 2].map((i) => x.celula(i) / x.celula(i, 1))
        return ['Pequena', 'Média', 'Grande'][cada.indexOf(Math.min(...cada))] ?? ''
      },
    },
  ],
  fim: 'Pequena: R$ 0,60 cada. Média: R$ 0,50. Grande: R$ 0,55. A caixa maior nem sempre tem o melhor preço.',
})

const descontoMaior = carrinhos({
  nome: 'O maior desconto',
  fala: 'A loja A anuncia 30% de desconto no painel solar. A B anuncia 15%. Abra as duas antes de acreditar no anúncio.',
  dica: 'Uma porcentagem grande de um preço grande ainda pode ser cara.',
  loja: 'Loja',
  lojas: [
    [
      ['Painel solar', 160],
      ['Desconto de 30%', '-30%'],
    ],
    [
      ['Painel solar', 120],
      ['Desconto de 15%', '-15%'],
    ],
  ],
  perguntas: [
    {
      texto: 'Quanto a compra mais barata custa?',
      opcoes: ['R$ 48', 'R$ 102', 'R$ 112'],
      certa: 1,
      dica: 'Leia o total de cada loja, e não o tamanho do desconto.',
      enganos: {
        'R$ 48': 'Quarenta e oito é o desconto da loja A. O que se paga é o que sobra.',
        'R$ 112': 'Cento e doze é o total da A, com o desconto maior. Compare com a B.',
      },
      conta: (x) => Math.min(x.carrinho(0), x.carrinho(1)),
    },
  ],
  fim: 'A tira 48 de 160 e cobra R$ 112. B tira 18 de 120 e cobra R$ 102. O desconto menor deu o preço menor.',
})

const tresLojas = carrinhos({
  nome: 'Três lojas, um pedido',
  fala: 'A equipe precisa de 8 lâmpadas. Cada loja faz a conta de um jeito. Escolha a quantidade e ache o menor total.',
  loja: 'Loja',
  quantidade: {
    nome: 'Lâmpadas',
    max: 12,
    certa: 8,
    fala: 'Leia o pedido e escolha a quantidade de lâmpadas.',
    dica: 'A quantidade vale para as três lojas de uma vez.',
  },
  lojas: [
    [
      ['Lâmpada', 9, 'vezes'],
      ['Frete', 0],
    ],
    [
      ['Lâmpada', 7, 'vezes'],
      ['Frete', 12],
    ],
    [
      ['Lâmpada', 10, 'vezes'],
      ['Cupom', -15],
      ['Frete', 0],
    ],
  ],
  perguntas: [
    {
      texto: 'Qual é o menor total para 8 lâmpadas?',
      opcoes: ['R$ 65', 'R$ 68', 'R$ 72'],
      certa: 0,
      dica: 'Compare os três totais, um ao lado do outro.',
      enganos: {
        'R$ 68': 'Esse é o total da B, com a lâmpada mais barata. Veja também a C.',
        'R$ 72': 'Esse é o total da A, sem frete e sem cupom. Veja as outras duas.',
      },
      conta: (x) => Math.min(...[0, 1, 2].map((i) => x.carrinho(i, 8))),
    },
  ],
  fim: 'A: R$ 72. B: 56 mais 12, R$ 68. C: 80 menos 15, R$ 65. A lâmpada mais cara, com cupom, fez o menor total.',
})

const aReserva = pix({
  nome: 'Sem mexer na reserva',
  fala: 'A equipe tem R$ 300 e combinou nunca ficar com menos de R$ 180. Pague a pintura com o maior valor possível.',
  dica: 'A reserva é o dinheiro dos imprevistos. Descubra primeiro quanto está livre.',
  saldo: 300,
  valor: 120,
  contatos: [{ nome: 'Pintura do rover', detalhe: 'Aceita de R$ 90 a R$ 150' }],
  conta: [
    'Escreva o maior valor que a equipe pode pagar sem mexer na reserva.',
    'O saldo depois do Pix precisa ser de R$ 180 ou mais.',
    'Esse não é o maior valor possível. Compare o saldo com a reserva de R$ 180.',
    {
      '150': 'Com 150, a conta fica com 150. A reserva combinada é de 180.',
      '90': 'Com 90, sobram 210. Ainda dá para pagar um pouco mais sem mexer na reserva.',
      '180': 'Cento e oitenta é a reserva, o que fica. O Pix usa o que está livre.',
    },
  ],
  perguntas: [
    {
      texto: 'Uma roda fura amanhã e custa R$ 60. De onde sai o dinheiro?',
      opcoes: ['Da reserva, que é para isso', 'De um empréstimo', 'Não há como pagar'],
      certa: 0,
      dica: 'Para que a equipe guardou R$ 180?',
      enganos: {
        'De um empréstimo':
          'Empréstimo cobra juros. A equipe já tem dinheiro guardado para imprevistos.',
        'Não há como pagar': 'A conta tem R$ 180 guardados para imprevistos.',
      },
    },
  ],
  fim: 'De R$ 300, R$ 120 estavam livres e R$ 180 ficaram de reserva. Quando a roda furar, o conserto cabe nela.',
})

/* ══ 2. A meta do rali ══ */

const aSemanaDaMeta = avancar({
  nome: 'A semana da meta',
  fala: 'O rover novo custa R$ 200. A equipe tem R$ 50 e guarda R$ 30 por semana. Avance até a primeira semana em que a meta chega.',
  periodo: 'Semanas',
  um: 'a semana',
  inicio: 50,
  conta: { tipo: 'soma', valor: 30 },
  rotulo: 'Saldo',
  titulo: 'O dinheiro da equipe',
  max: 8,
  ate: 5,
  linha: { valor: 200, nome: 'Rover' },
  passo: [
    'Avançar até a meta',
    'Em Banco, avance uma semana de cada vez. Pare na primeira em que a meta chega.',
    'A linha do gráfico marca o preço do rover.',
  ],
  falta: 'Essa ainda não é a primeira semana em que o saldo chega a R$ 200.',
  enganos: {
    '4': 'Na semana 4 a equipe tem R$ 170. Falta pouco: avance mais.',
    '6': 'Na semana 6 já passou. Volte e veja se a meta chegou antes.',
  },
  perguntas: [
    {
      texto: 'Quanto a equipe guardou nessas semanas?',
      opcoes: ['R$ 50', 'R$ 150', 'R$ 200'],
      certa: 1,
      dica: 'Conte só o que entrou, 30 por semana.',
      enganos: {
        'R$ 50': 'Cinquenta é o que já havia no começo. Quanto entrou depois?',
        'R$ 200': 'Duzentos é o saldo final, com os 50 do começo.',
      },
      conta: (x) => x.periodo(5) - x.periodo(0),
    },
  ],
  fim: 'Faltavam R$ 150. Guardando 30 por semana, a meta chega na semana 5.',
})

const doZero = avancar({
  nome: 'Começar do zero',
  fala: 'A barraca nova custa R$ 96, e a equipe ainda não tem nada. Guardando R$ 12 por semana, em que semana a meta chega?',
  periodo: 'Semanas',
  um: 'a semana',
  inicio: 0,
  conta: { tipo: 'soma', valor: 12 },
  rotulo: 'Saldo',
  max: 10,
  ate: 8,
  linha: { valor: 96, nome: 'Barraca' },
  passo: [
    'Avançar até a meta',
    'Em Banco, avance uma semana de cada vez até o saldo chegar ao preço da barraca.',
    'Antes de avançar, estime: quantas vezes 12 cabe em 96?',
  ],
  falta: 'Essa ainda não é a primeira semana em que o saldo chega a R$ 96.',
  perguntas: [
    {
      texto: 'E se a equipe guardasse o dobro por semana?',
      opcoes: ['Chegaria na semana 4', 'Chegaria na semana 6', 'Chegaria na semana 16'],
      certa: 0,
      dica: 'O dobro de 12 é 24. Quantas vezes 24 cabe em 96?',
      enganos: {
        'Chegaria na semana 6': 'Seis semanas de 24 passam de 96. Faça a divisão.',
        'Chegaria na semana 16': 'Guardando mais, a meta chega antes, e não depois.',
      },
      conta: (x) => `Chegaria na semana ${x.periodo(8) / (2 * (x.periodo(1) - x.periodo(0)))}`,
    },
  ],
  fim: 'Com 12 por semana, 8 semanas. Com 24, 4 semanas. Guardar o dobro corta o tempo pela metade.',
})

const oDinheiroQueSai = avancar({
  nome: 'O dinheiro que sai',
  fala: 'A equipe tem R$ 90 e gasta R$ 14 por semana com energia. Avance 4 semanas e veja quanto sobra.',
  periodo: 'Semanas',
  um: 'a semana',
  inicio: 90,
  conta: { tipo: 'soma', valor: -14 },
  rotulo: 'Saldo',
  max: 6,
  ate: 4,
  falta: 'Avance até a semana 4. Nem antes, nem depois.',
  perguntas: [
    {
      texto: 'Quantas semanas inteiras de energia ainda dá para pagar depois disso?',
      opcoes: ['1', '2', '4'],
      certa: 1,
      dica: 'Veja quanto sobrou na semana 4. Quantas vezes 14 cabe nesse valor?',
      enganos: {
        '1': 'Depois de uma semana ainda sobram R$ 20, mais que 14. Conte mais uma.',
        '4': 'Quatro são as semanas que já passaram. Olhe o que sobrou.',
      },
      conta: (x) => Math.floor(x.periodo(4) / 14),
    },
  ],
  fim: 'Em 4 semanas saíram R$ 56 e sobraram R$ 34. Isso paga mais 2 semanas, e ainda ficam R$ 6.',
})

const jurosSimples = avancar({
  nome: 'O dinheiro que rende',
  fala: 'A equipe guardou R$ 200 em uma conta que paga 5% de juros simples por mês. Avance 4 meses e veja o valor.',
  dica: 'Nos juros simples, a porcentagem é sempre sobre o valor do começo.',
  app: 'Investimentos',
  periodo: 'Meses',
  um: 'o mês',
  inicio: 200,
  conta: { tipo: 'juro', porcento: 5, composto: false },
  rotulo: 'Valor',
  max: 8,
  ate: 4,
  falta: 'Avance até o mês 4. Nem antes, nem depois.',
  perguntas: [
    {
      texto: 'Quanto a conta rendeu em 4 meses?',
      opcoes: ['R$ 10', 'R$ 40', 'R$ 240'],
      certa: 1,
      dica: 'Render é o que entrou a mais. Compare o mês 4 com o começo.',
      enganos: {
        'R$ 10': 'Dez é o que rende em um mês. Foram quatro.',
        'R$ 240': 'Duzentos e quarenta é tudo o que há na conta. Quanto disso é juro?',
      },
      conta: (x) => x.periodo(4) - x.periodo(0),
    },
  ],
  fim: '5% de 200 são R$ 10 por mês. Em 4 meses, R$ 40 de juros, e a conta chega a R$ 240.',
})

const jurosCompostos = avancar({
  nome: 'Juros sobre juros',
  fala: 'Outra conta paga 10% por período, e os juros ficam nela. Comece com R$ 300, avance 2 períodos e veja o que muda.',
  dica: 'No segundo período, os 10% contam sobre o valor novo, já com os juros do primeiro.',
  app: 'Investimentos',
  periodo: 'Períodos',
  um: 'o período',
  inicio: 300,
  conta: { tipo: 'juro', porcento: 10, composto: true },
  rotulo: 'Valor',
  max: 6,
  ate: 2,
  falta: 'Avance até o período 2. Nem antes, nem depois.',
  perguntas: [
    {
      texto: 'Por que o segundo período rendeu mais que o primeiro?',
      opcoes: [
        'Os juros do primeiro também renderam',
        'A porcentagem aumentou',
        'A equipe pôs mais dinheiro',
      ],
      certa: 0,
      dica: 'Dez por cento de quanto, em cada período?',
      enganos: {
        'A porcentagem aumentou': 'Ela continua em 10%. O que mudou foi o valor em que ela conta.',
        'A equipe pôs mais dinheiro':
          'Ninguém pôs nada. O valor cresceu sozinho no primeiro período.',
      },
    },
    {
      texto: 'Quanto há na conta no período 2?',
      opcoes: ['R$ 330', 'R$ 360', 'R$ 363'],
      certa: 2,
      dica: 'Leia o valor do período 2.',
      enganos: {
        'R$ 330': 'Esse é o valor do período 1. Avance mais um.',
        'R$ 360': 'Seria assim se os juros fossem sempre sobre os 300 do começo.',
      },
      conta: (x) => x.periodo(2, true),
    },
  ],
  fim: 'No primeiro período entram R$ 30. No segundo, 10% de 330: R$ 33. Os juros também rendem.',
})

const metaQuebrada = avancar({
  nome: 'Quando a conta não é exata',
  fala: 'O telescópio custa R$ 170. A equipe tem R$ 20 e guarda R$ 35 por semana. Em que semana dá para comprar, e quanto sobra?',
  periodo: 'Semanas',
  um: 'a semana',
  inicio: 20,
  conta: { tipo: 'soma', valor: 35 },
  rotulo: 'Saldo',
  max: 8,
  ate: 5,
  linha: { valor: 170, nome: 'Telescópio' },
  passo: [
    'Avançar até dar para comprar',
    'Em Banco, avance uma semana de cada vez. Pare na primeira em que dá para comprar.',
    'O saldo não precisa bater exato com o preço. Precisa chegar nele ou passar.',
  ],
  falta: 'Essa não é a primeira semana em que dá para comprar o telescópio.',
  enganos: {
    '4': 'Na semana 4 a equipe tem R$ 160. Faltam R$ 10.',
    '6': 'Na semana 6 dá, mas já dava antes. Volte uma semana e confira.',
  },
  perguntas: [
    {
      texto: 'Quanto sobra depois de comprar?',
      opcoes: ['R$ 10', 'R$ 25', 'R$ 35'],
      certa: 1,
      dica: 'Do saldo dessa semana, tire o preço do telescópio.',
      enganos: {
        'R$ 10': 'Dez é o que faltava na semana 4. Use o saldo da semana 5.',
        'R$ 35': 'Trinta e cinco é o que entra por semana. Use o saldo menos o preço.',
      },
      conta: (x) => x.periodo(5) - 170,
    },
  ],
  fim: 'Na semana 5 há R$ 195. O telescópio custa 170 e sobram R$ 25. Na semana 4 ainda faltavam R$ 10.',
})

const simplesOuComposto = avancar({
  nome: 'Simples ou composto?',
  fala: 'As duas contas começam com R$ 500 e pagam 10%. Uma é de juros simples e a outra, compostos. Avance 3 períodos e compare.',
  dica: 'No primeiro período as duas são iguais. A diferença aparece depois.',
  app: 'Investimentos',
  periodo: 'Períodos',
  um: 'o período',
  inicio: 500,
  conta: { tipo: 'juro', porcento: 10, composto: true, comparar: true },
  rotulo: 'Valor',
  max: 6,
  ate: 3,
  falta: 'Avance até o período 3. Nem antes, nem depois.',
  perguntas: [
    {
      texto: 'Quanto a conta de juros compostos tem a mais no período 3?',
      opcoes: ['R$ 0', 'R$ 15,50', 'R$ 165,50'],
      certa: 1,
      dica: 'Leia os dois valores do período 3 e ache a diferença.',
      enganos: {
        'R$ 0': 'Elas só são iguais no período 1. Veja o período 3.',
        'R$ 165,50': 'Isso é tudo o que a composta rendeu. Compare uma conta com a outra.',
      },
      conta: (x) => x.periodo(3, true) - x.periodo(3, false),
    },
  ],
  fim: 'A simples chega a R$ 650 e a composta, a R$ 665,50. São R$ 15,50 a mais, e a distância cresce a cada período.',
})

const aDividaQueCresce = avancar({
  nome: 'A dívida que cresce',
  fala: 'Alguém deve R$ 100 e não paga. A dívida cresce 20% por mês, sobre o valor do mês anterior. Avance 3 meses e veja.',
  dica: 'Juros compostos ajudam quem guarda e pesam para quem deve.',
  periodo: 'Meses',
  um: 'o mês',
  inicio: 100,
  conta: { tipo: 'juro', porcento: 20, composto: true },
  rotulo: 'Dívida',
  max: 6,
  ate: 3,
  falta: 'Avance até o mês 3. Nem antes, nem depois.',
  perguntas: [
    {
      texto: 'Quanto essa pessoa paga a mais por ter esperado 3 meses?',
      opcoes: ['R$ 60', 'R$ 72,80', 'R$ 172,80'],
      certa: 1,
      dica: 'Compare a dívida do mês 3 com a do começo.',
      enganos: {
        'R$ 60':
          'Sessenta seria se os 20% fossem sempre sobre os 100. Aqui contam sobre a dívida nova.',
        'R$ 172,80': 'Esse é o total da dívida. Quanto passou dos 100?',
      },
      conta: (x) => x.periodo(3, true) - x.periodo(0, true),
    },
  ],
  fim: 'De 100 a dívida vai a 120, 144 e R$ 172,80. Em 3 meses, R$ 72,80 a mais. Pagar cedo custa menos.',
})

const asParcelas = avancar({
  nome: 'Em parcelas ou de uma vez',
  fala: 'O rádio custa R$ 210 de uma vez ou 6 parcelas de R$ 40. Avance as parcelas e veja quanto se paga no total.',
  dica: 'Parcela pequena parece leve. O total é que mostra o preço de verdade.',
  periodo: 'Parcelas',
  um: 'a parcela',
  inicio: 0,
  conta: { tipo: 'soma', valor: 40 },
  rotulo: 'Total pago',
  max: 6,
  ate: 6,
  linha: { valor: 210, nome: 'De uma vez' },
  falta: 'Avance até a última parcela, a 6.',
  perguntas: [
    {
      texto: 'Quanto custa a mais pagar em parcelas?',
      opcoes: ['R$ 30', 'R$ 40', 'R$ 240'],
      certa: 0,
      dica: 'Compare o total das 6 parcelas com o preço de uma vez.',
      enganos: {
        'R$ 40': 'Quarenta é uma parcela. Compare os dois totais.',
        'R$ 240': 'Duzentos e quarenta é o total em parcelas. Quanto passa de 210?',
      },
      conta: (x) => x.periodo(6) - 210,
    },
  ],
  fim: 'Seis parcelas de 40 dão R$ 240: R$ 30 a mais. Esse é o preço de pagar depois.',
})

/* ══ 3. Três momentos de uma ação ══ */

const tresMomentos = momentos({
  nome: 'Três momentos de uma ação',
  fala: 'Uma ação é um pedacinho de uma empresa. Acompanhe a compra, o dividendo e a venda, e veja se a equipe ganhou.',
  dica: 'Dividendo é a parte do lucro que a empresa divide com quem tem ação.',
  itens: [
    ['Compra', -80],
    ['Dividendo', 6],
    ['Venda', 71],
  ],
  perguntas: [
    {
      texto: 'Qual foi o resultado no fim?',
      opcoes: ['Ganhou R$ 6', 'Perdeu R$ 3', 'Perdeu R$ 9'],
      certa: 1,
      dica: 'Junte o que entrou, dividendo e venda, e compare com a compra.',
      enganos: {
        'Ganhou R$ 6': 'Seis foi só o dividendo. A venda foi menor que a compra.',
        'Perdeu R$ 9': 'Nove é a diferença entre compra e venda. O dividendo também entrou.',
      },
      conta: (x) => (x.caixa < 0 ? `Perdeu R$ ${-x.caixa}` : `Ganhou R$ ${x.caixa}`),
    },
  ],
  fim: 'Entraram 6 e 71, que são 77. Saíram 80. A equipe perdeu R$ 3: o preço de uma ação sobe e desce.',
})

const aMetaDaBase = edicoes({
  nome: 'A taxa no jornal',
  fala: 'O jornal da base traz duas edições. Compare a taxa de cada uma e diga quanto mudou, do jeito certo.',
  edicoes: [
    ['Ontem', 'Taxa anual de 13%', 'O tubo de oxigênio custa R$ 8.'],
    ['Hoje', 'Taxa anual de 11%', 'O tubo de oxigênio custa R$ 8.'],
  ],
  perguntas: [
    {
      texto: 'Quanto a taxa caiu?',
      opcoes: ['2 pontos percentuais', 'R$ 2', '11%'],
      certa: 0,
      dica: 'A diferença entre duas porcentagens tem um nome próprio.',
      enganos: {
        'R$ 2': 'A taxa é uma porcentagem, e não um preço. O oxigênio nem mudou.',
        '11%': 'Onze por cento é a taxa de hoje. Quanto ela mudou desde ontem?',
      },
      conta: (x) => `${x.taxa(0) - x.taxa(1)} pontos percentuais`,
    },
  ],
  fim: 'De 13% para 11% são 2 pontos percentuais. Dizer “2%” seria outra conta: 2% de 13 é bem menos.',
})

const aTaxaDaCompra = momentos({
  nome: 'A taxa também conta',
  fala: 'Desta vez a corretora cobra uma taxa na compra. Acompanhe os quatro momentos e ache o resultado de verdade.',
  dica: 'Taxa é pequena, mas sai do caixa. Quem esquece dela acha que ganhou mais.',
  itens: [
    ['Compra', -60],
    ['Taxa da corretora', -4],
    ['Dividendo', 5],
    ['Venda', 72],
  ],
  perguntas: [
    {
      texto: 'Quanto a equipe ganhou?',
      opcoes: ['R$ 12', 'R$ 13', 'R$ 17'],
      certa: 1,
      dica: 'Some o que entrou. Depois, tire tudo o que saiu, com a taxa.',
      enganos: {
        'R$ 12': 'Doze é venda menos compra. Faltam o dividendo e a taxa.',
        'R$ 17': 'Dezessete esquece a taxa de R$ 4.',
      },
      conta: (x) => x.caixa,
    },
  ],
  fim: 'Entraram 5 e 72, que são 77. Saíram 60 e 4, que são 64. O ganho foi de R$ 13.',
})

const oPrecoDoOxigenio = edicoes({
  nome: 'Subiu quanto por cento?',
  fala: 'O tubo de oxigênio ficou mais caro. Compare as edições e diga o aumento em reais e em porcentagem.',
  dica: 'A porcentagem do aumento conta sobre o preço antigo.',
  edicoes: [
    ['Mês passado', 'Taxa anual de 11%', 'O tubo de oxigênio custa R$ 8.'],
    ['Este mês', 'Taxa anual de 11%', 'O tubo de oxigênio custa R$ 10.'],
  ],
  perguntas: [
    {
      texto: 'O oxigênio subiu quantos por cento?',
      opcoes: ['2%', '20%', '25%'],
      certa: 2,
      dica: 'Subiu R$ 2. Que parte de R$ 8, o preço antigo, é isso?',
      enganos: {
        '2%': 'Dois é o aumento em reais. Que parte do preço antigo ele é?',
        '20%': 'Vinte por cento compara com o preço novo, 10. O aumento conta sobre o antigo, 8.',
      },
      conta: (x) => `${(100 * (x.preco(1) - x.preco(0))) / x.preco(0)}%`,
    },
  ],
  fim: 'Subiu R$ 2 sobre R$ 8: um quarto, ou 25%. A taxa do jornal continuou igual.',
})

const duasCompras = momentos({
  nome: 'Duas compras, uma venda',
  fala: 'A equipe comprou uma ação cara e, depois, outra igual mais barata. Vendeu as duas juntas. Quanto ganhou?',
  itens: [
    ['Primeira compra', -46],
    ['Segunda compra', -38],
    ['Dividendo', 5],
    ['Venda das duas', 90],
  ],
  perguntas: [
    {
      texto: 'Quanto a equipe ganhou no fim?',
      opcoes: ['R$ 6', 'R$ 11', 'R$ 49'],
      certa: 1,
      dica: 'As duas compras saem do caixa. O dividendo e a venda entram.',
      enganos: {
        'R$ 6': 'Seis é a venda menos as compras. O dividendo também entrou.',
        'R$ 49': 'Quarenta e nove desconta só a primeira compra. Falta a segunda.',
      },
      conta: (x) => x.caixa,
    },
  ],
  fim: 'Saíram 46 e 38, que são 84. Entraram 5 e 90, que são 95. O ganho foi de R$ 11.',
})

const qualRendeuMais = tabela({
  nome: 'Qual rendeu mais?',
  fala: 'A equipe pôs dinheiro em três lugares. Passe os ganhos para a planilha e compare com o que foi investido em cada um.',
  dica: 'Ganhar R$ 12 com 60 é diferente de ganhar R$ 12 com 200.',
  titulo: 'Ganho de cada investimento',
  colunas: ['Onde', 'Ganhou', 'Investiu'],
  linhas: [
    ['Cometa', 12, 60],
    ['Faro', 15, 100],
    ['Lina', 18, 200],
  ],
  preencher: true,
  comandos: ['grafico', 'ordem'],
  usa: ['grafico'],
  perguntas: [
    {
      texto: 'Qual rendeu mais para cada real investido?',
      opcoes: ['Cometa, 20%', 'Faro, 15%', 'Lina, 9%'],
      certa: 0,
      dica: 'Divida o ganho pelo que foi investido, um de cada vez.',
      enganos: {
        'Faro, 15%': 'Faro rendeu 15 em cada 100. Faça a mesma conta com Cometa.',
        'Lina, 9%': 'Lina tem o maior ganho em reais, mas precisou de R$ 200 para isso.',
      },
      conta: (x) => {
        const partes = [0, 1, 2].map((i) => (100 * x.celula(i)) / x.celula(i, 1))
        const i = partes.indexOf(Math.max(...partes))
        return `${['Cometa', 'Faro', 'Lina'][i]}, ${partes[i]}%`
      },
    },
  ],
  fim: 'Cometa rendeu 12 de 60, que é 20%. Lina ganhou mais reais, mas só 9%. Para comparar, use a parte.',
})

const aCestaDaBase = edicoes({
  nome: 'O dinheiro compra menos',
  fala: 'A cesta da base subiu de preço, e a equipe recebeu um aumento. Leia as edições e descubra se ele deu conta.',
  dica: 'Inflação é quando os preços sobem de forma geral. O mesmo dinheiro passa a comprar menos.',
  edicoes: [
    ['Ano passado', 'A equipe recebe R$ 100 por mês', 'A cesta da base custa R$ 80.'],
    ['Este ano', 'A equipe recebe R$ 105 por mês', 'A cesta da base custa R$ 88.'],
  ],
  perguntas: [
    {
      texto: 'Quanto sobrava antes, e quanto sobra agora?',
      opcoes: ['Antes R$ 20, agora R$ 17', 'Antes R$ 20, agora R$ 25', 'Antes R$ 5, agora R$ 8'],
      certa: 0,
      dica: 'Em cada edição, tire o preço da cesta do que a equipe recebe.',
      enganos: {
        'Antes R$ 20, agora R$ 25':
          'Vinte e cinco usa o preço antigo da cesta. Este ano ela custa R$ 88.',
        'Antes R$ 5, agora R$ 8': 'Cinco e oito são os aumentos. Calcule o que sobra em cada ano.',
      },
      conta: (x) => `Antes R$ ${x.taxa(0) - x.preco(0)}, agora R$ ${x.taxa(1) - x.preco(1)}`,
    },
    {
      texto: 'Por que sobra menos se a equipe recebe mais?',
      opcoes: [
        'O preço subiu mais que o dinheiro',
        'A equipe gastou sem pensar',
        'O aumento foi de mentira',
      ],
      certa: 0,
      dica: 'A cesta subiu R$ 8. E o dinheiro da equipe?',
      enganos: {
        'A equipe gastou sem pensar': 'Ela comprou a mesma cesta. O que mudou foi o preço.',
        'O aumento foi de mentira': 'O aumento veio: R$ 5. Compare com o aumento da cesta.',
      },
    },
  ],
  fim: 'O dinheiro subiu R$ 5 e a cesta, R$ 8. Sobravam 20 e agora sobram 17. Receber mais nem sempre é poder comprar mais.',
})

const ganhoEmPorcento = momentos({
  nome: 'O ganho em porcentagem',
  fala: 'A equipe comprou por R$ 50, recebeu dividendos e vendeu. Ache o ganho e compare com o que foi investido.',
  itens: [
    ['Compra', -50],
    ['Primeiro dividendo', 2],
    ['Segundo dividendo', 3],
    ['Venda', 55],
  ],
  perguntas: [
    {
      texto: 'O ganho foi de quantos por cento do que a equipe investiu?',
      opcoes: ['10%', '20%', '60%'],
      certa: 1,
      dica: 'Primeiro, o ganho em reais. Depois, que parte de 50 ele é.',
      enganos: {
        '10%': 'Dez é o ganho em reais. Dez reais são que parte de 50?',
        '60%': 'Sessenta é tudo o que entrou. Tire os 50 da compra antes.',
      },
      conta: (x) => `${(100 * x.caixa) / -(x.momentos[0] ?? 1)}%`,
    },
  ],
  fim: 'Entraram 2, 3 e 55, que são 60. O ganho foi de R$ 10 sobre 50: 20%.',
})

const espalharOsOvos = tabela({
  nome: 'Não pôr tudo em um lugar',
  fala: 'A equipe pôs R$ 100 em cada uma de três ações. Uma caiu. Some os resultados e veja como ficou o conjunto.',
  dica: 'Números negativos são perdas. A soma junta ganhos e perdas.',
  titulo: 'Resultado de cada ação',
  colunas: ['Ação', 'Resultado'],
  linhas: [
    ['Cometa', 14],
    ['Faro', -20],
    ['Lina', 12],
  ],
  comandos: ['soma', 'grafico'],
  usa: ['grafico', 'soma'],
  perguntas: [
    {
      texto: 'E se os R$ 300 estivessem só em Faro?',
      opcoes: ['Perderia R$ 60', 'Perderia R$ 20', 'Ganharia R$ 6'],
      certa: 0,
      dica: 'Faro perdeu 20 em cada 100. Quantos grupos de 100 há em 300?',
      enganos: {
        'Perderia R$ 20': 'Vinte é a perda com R$ 100. Seriam três vezes mais.',
        'Ganharia R$ 6': 'Seis é o resultado com o dinheiro dividido entre as três.',
      },
      conta: (x) => `Perderia R$ ${-3 * x.celula(1)}`,
    },
  ],
  fim: 'Dividido, o resultado foi de R$ 6. Tudo em Faro seria uma perda de R$ 60. Espalhar o dinheiro diminui o risco.',
})

export const FINANCAS: [Parada, Parada, Parada] = [
  {
    nome: 'Peças do rover',
    sobre: 'Comparar compras com frete, cupom, porcentagem e quantidade, e pagar com cuidado.',
    aprende: 'Decidir uma compra pelo total e conferir valor e destinatário antes de pagar.',
    casa: 'Escolham um produto em duas lojas e comparem o total, com frete e desconto.',
    bncc: ['EF06MA03', 'EF06MA13', 'EF07MA02'],
    niveis: [
      [rodasDoRover, pagarAOficina, cupomDeDez],
      [quantasBaterias, quemRecebe, precoPorUnidade],
      [descontoMaior, tresLojas, aReserva],
    ],
  },
  {
    nome: 'A meta do rali',
    sobre: 'Guardar para uma meta, ver o dinheiro render e entender dívidas e parcelas.',
    aprende:
      'Prever em quanto tempo uma meta chega e explicar a diferença entre juros simples e compostos.',
    casa: 'Combinem uma meta de verdade: quanto custa, quanto dá para guardar por semana e quando ela chega?',
    bncc: ['EF06MA03', 'EF07MA02', 'EF07MA02'],
    niveis: [
      [aSemanaDaMeta, doZero, oDinheiroQueSai],
      [jurosSimples, jurosCompostos, metaQuebrada],
      [simplesOuComposto, aDividaQueCresce, asParcelas],
    ],
  },
  {
    nome: 'Três momentos de uma ação',
    sobre: 'Acompanhar um investimento do começo ao fim e ler taxas, preços e inflação no jornal.',
    aprende: 'Calcular ganho e perda com todos os momentos e comparar resultados em porcentagem.',
    casa: 'Procurem no jornal um preço que mudou. Quanto subiu ou desceu, em reais e em porcentagem?',
    bncc: ['EF07MA04', 'EF07MA02', 'EF07MA02'],
    niveis: [
      [tresMomentos, aMetaDaBase, aTaxaDaCompra],
      [oPrecoDoOxigenio, duasCompras, qualRendeuMais],
      [aCestaDaBase, ganhoEmPorcento, espalharOsOvos],
    ],
  },
]
