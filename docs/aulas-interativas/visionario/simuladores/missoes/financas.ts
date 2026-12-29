/** Educação financeira do Visionário (15 a 17 anos), na equipe de dados do festival: preço, tempo e risco. */
import { type Parada, reais } from '../../../../aulas-interativas-tecnico/computador/missao'
import {
  avancar,
  carrinhos,
  edicoes,
  momentos,
  pix,
  tabela,
} from '../../../../aulas-interativas-tecnico/computador/moldes'

const virgula = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',')

/* ══ 1. O preço por unidade ══ */

const oPrecoPorUnidade = carrinhos({
  nome: 'O preço por unidade',
  fala: 'As lojas vendem quantidades diferentes de água. Compare o preço de cada garrafa e diga quando a loja mais barata vale a pena.',
  dica: 'Preço por unidade é o total dividido pela quantidade. Depois, olhe quantas a equipe precisa.',
  loja: 'Loja',
  lojas: [
    [
      ['12 garrafas', 30],
      ['Cada uma', 2.5, 'solta'],
    ],
    [
      ['20 garrafas', 44],
      ['Cada uma', 2.2, 'solta'],
    ],
  ],
  perguntas: [
    {
      texto: 'Em qual loja a garrafa sai mais barata?',
      opcoes: ['Na loja A', 'Na loja B', 'Dá no mesmo'],
      certa: 1,
      dica: 'Compare a linha Cada uma, e não o total.',
      enganos: {
        'Na loja A': 'O total de A é menor porque vêm menos garrafas.',
        'Dá no mesmo': 'Uma custa R$ 2,50 e a outra, R$ 2,20.',
      },
      conta: (x) => (x.carrinho(0) / 12 < x.carrinho(1) / 20 ? 'Na loja A' : 'Na loja B'),
    },
    {
      texto: 'A equipe precisa de 12. O que fazer?',
      opcoes: [
        'Levar A e gastar R$ 14 a menos',
        'Levar B, porque a unidade é menor',
        'Levar as duas',
      ],
      certa: 0,
      dica: 'Quanto sai do caixa em cada loja? E o que acontece com as garrafas que sobram?',
      enganos: {
        'Levar B, porque a unidade é menor':
          'Em B vêm 8 garrafas a mais. A equipe pagaria por algo que não vai usar.',
        'Levar as duas': 'Seriam 32 garrafas para uma equipe que precisa de 12.',
      },
      conta: (x) => `Levar A e gastar R$ ${x.carrinho(1) - x.carrinho(0)} a menos`,
    },
  ],
  fim: 'A garrafa custa R$ 2,50 em A e R$ 2,20 em B. Mas, para 12 garrafas, A gasta R$ 14 a menos. O preço por unidade só ganha se tudo for usado.',
})

const aEmbalagemQueEncolheu = edicoes({
  nome: 'A embalagem que encolheu',
  fala: 'O pacote de pipoca do festival custa o mesmo de antes. Leia as duas etiquetas e descubra se o preço mudou.',
  dica: 'Compare o preço da mesma quantidade: um quilo, que são 1.000 gramas.',
  edicoes: [
    ['Etiqueta antiga', 'Pacote de 500 g', 'Preço: R$ 10.'],
    ['Etiqueta nova', 'Pacote de 400 g', 'Preço: R$ 10. Embalagem nova!'],
  ],
  perguntas: [
    {
      texto: 'Quanto custa o quilo agora?',
      opcoes: ['R$ 10', 'R$ 20', 'R$ 25'],
      certa: 2,
      dica: 'Quantos pacotes de 400 g formam 1.000 g?',
      enganos: {
        'R$ 10': 'Dez reais é o pacote. Ele tem menos que um quilo.',
        'R$ 20': 'Esse era o preço do quilo na etiqueta antiga.',
      },
      conta: (x) => (1000 * x.preco(1)) / x.taxa(1),
    },
    {
      texto: 'Então, quanto a pipoca subiu?',
      opcoes: ['0%', '20%', '25%'],
      certa: 2,
      dica: 'O quilo foi de R$ 20 para quanto? Compare o aumento com o preço de antes.',
      enganos: {
        '0%': 'O preço do pacote não mudou. O do quilo, sim.',
        '20%': 'Vinte por cento é o quanto o pacote encolheu. O preço do quilo é outra conta.',
      },
      conta: (x) => {
        const [a, b] = [0, 1].map((i) => x.preco(i) / x.taxa(i))
        return `${Math.round((100 * ((b ?? 0) - (a ?? 0))) / (a ?? 1))}%`
      },
    },
  ],
  fim: 'O pacote encolheu 20% e o quilo foi de R$ 20 para R$ 25: subiu 25%. No Brasil, a embalagem precisa avisar quando a quantidade diminui.',
})

const leveTresPagueDuas = carrinhos({
  nome: 'Leve 3, pague 2',
  fala: 'A camiseta da equipe custa R$ 36 nas duas lojas. Uma faz “leve 3, pague 2” e a outra dá 30% em cada. Compare para 3 camisetas.',
  dica: 'As promoções falam línguas diferentes. Traduza as duas para o total a pagar.',
  loja: 'Loja',
  lojas: [
    [
      ['3 camisetas', 108],
      ['Uma de graça', -36],
    ],
    [
      ['3 camisetas', 108],
      ['Desconto de 30%', '-30%'],
    ],
  ],
  perguntas: [
    {
      texto: '“Leve 3, pague 2” é um desconto de quanto?',
      opcoes: ['Cerca de 33%', '50%', '66%'],
      certa: 0,
      dica: 'De três camisetas, quantas saem de graça? Que parte é essa?',
      enganos: {
        '50%': 'Seria metade se uma em cada duas fosse de graça.',
        '66%': 'Essa é a parte que se paga: duas de três.',
      },
      conta: (x) => `Cerca de ${Math.round((100 * (108 - x.carrinho(0))) / 108)}%`,
    },
    {
      texto: 'E para levar uma camiseta só, quanto custa a mais barata?',
      opcoes: ['R$ 24', 'R$ 25,20', 'R$ 36'],
      certa: 1,
      dica: 'Qual das duas promoções funciona com uma peça só?',
      enganos: {
        'R$ 24': 'Em A, a peça só sai por R$ 24 quando você leva três.',
        'R$ 36': 'Uma das lojas dá desconto em cada peça.',
      },
      conta: (x) => reais(x.carrinho(1) / 3),
    },
  ],
  fim: 'Com três, A custa R$ 72 e B, R$ 75,60. Com uma, A não dá nada e B cobra R$ 25,20. A melhor promoção depende de quantas você precisa.',
})

const oPrecoQueRendeMais = tabela({
  nome: 'O preço que rende mais',
  fala: 'O festival testou quatro preços para o copo. Quanto mais caro, menos gente compra. Cada copo custa R$ 4 para fazer.',
  dica: 'Dinheiro que entra é preço vezes vendas. Lucro é o que sobra depois de pagar os copos.',
  titulo: 'O teste do copo',
  colunas: ['Dia', 'Preço', 'Vendidos'],
  linhas: [
    ['Quinta', 8, 120],
    ['Sexta', 10, 100],
    ['Sábado', 12, 80],
    ['Domingo', 14, 60],
  ],
  coluna: 2,
  comandos: ['grafico', 'ordem'],
  usa: ['grafico'],
  perguntas: [
    {
      texto: 'Em que dia entrou mais dinheiro?',
      opcoes: ['Quinta', 'Sexta', 'Domingo'],
      certa: 1,
      dica: 'Multiplique o preço pelos vendidos em cada dia.',
      enganos: {
        Quinta: 'Quinta vendeu mais copos, mas cada um valia menos: 8 × 120.',
        Domingo: 'Domingo teve o maior preço e poucas vendas: 14 × 60.',
      },
      conta: (x) => {
        const v = [0, 1, 2, 3].map((i) => x.celula(i) * x.celula(i, 1))
        return ['Quinta', 'Sexta', 'Sábado', 'Domingo'][v.indexOf(Math.max(...v))] ?? ''
      },
    },
    {
      texto: 'E que preço deu o maior lucro?',
      opcoes: ['R$ 10', 'R$ 12', 'R$ 14'],
      certa: 1,
      dica: 'Tire os R$ 4 de cada copo antes de multiplicar.',
      enganos: {
        'R$ 10': 'Com R$ 10, sobram 6 por copo: 6 × 100 = 600. Há um dia com mais.',
        'R$ 14': 'Com R$ 14, sobram 10 por copo: 10 × 60 = 600. Há um dia com mais.',
      },
      conta: (x) => {
        const v = [0, 1, 2, 3].map((i) => (x.celula(i) - 4) * x.celula(i, 1))
        return x.celula(v.indexOf(Math.max(...v)))
      },
    },
  ],
  fim: 'Sexta teve a maior entrada, R$ 1.000. Sábado teve o maior lucro: (12 − 4) × 80 = 640. As duas curvas sobem e descem, com picos diferentes.',
})

const custoPrecoEMargem = tabela({
  nome: 'Custo, preço e margem',
  fala: 'A lojinha quer saber que produto deixa a maior parte do preço no caixa. Essa parte se chama margem.',
  dica: 'Margem é o lucro dividido pelo preço de venda, e não pelo custo.',
  titulo: 'A lojinha do festival',
  colunas: ['Produto', 'Custo', 'Preço'],
  linhas: [
    ['Caneca', 20, 30],
    ['Boné', 24, 40],
    ['Camiseta', 35, 50],
  ],
  coluna: 2,
  comandos: ['grafico', 'ordem'],
  usa: ['ordem'],
  perguntas: [
    {
      texto: 'Que produto tem a maior margem?',
      opcoes: ['Caneca', 'Boné', 'Camiseta'],
      certa: 1,
      dica: 'Para cada um, ache o lucro e veja que parte do preço ele é.',
      enganos: {
        Caneca: 'A caneca deixa 10 de 30, cerca de 33%.',
        Camiseta: 'A camiseta tem o maior preço, mas deixa 15 de 50: 30%.',
      },
      conta: (x) => {
        const m = [0, 1, 2].map((i) => (x.celula(i, 1) - x.celula(i)) / x.celula(i, 1))
        return ['Caneca', 'Boné', 'Camiseta'][m.indexOf(Math.max(...m))] ?? ''
      },
    },
    {
      texto: 'Na caneca, o preço é quanto por cento maior que o custo?',
      opcoes: ['10%', '33%', '50%'],
      certa: 2,
      dica: 'Agora a comparação é com o custo.',
      enganos: {
        '10%': 'Dez é o lucro em reais. Compare com o custo de 20.',
        '33%': 'Esse compara com o preço. A pergunta compara com o custo.',
      },
      conta: (x) => `${(100 * (x.celula(0, 1) - x.celula(0))) / x.celula(0)}%`,
    },
  ],
  fim: 'O boné deixa 16 de 40: 40% de margem. Na caneca, R$ 10 são 50% do custo e 33% do preço. Antes de comparar porcentagens, veja sobre o que elas contam.',
})

const aPecaEmDolar = edicoes({
  nome: 'A peça em dólar',
  fala: 'A placa de som custa 40 dólares, mais R$ 30 de frete em reais. O dólar mudou. Descubra o que acontece com o total.',
  dica: 'Só a parte em dólar acompanha o câmbio. Faça as duas partes separadas.',
  edicoes: [
    ['Semana passada', 'Dólar a R$ 5,00', 'A placa custa 40 dólares. Frete: R$ 30.'],
    ['Hoje', 'Dólar a R$ 5,50', 'A placa ainda custa 40 dólares. Frete: R$ 30.'],
  ],
  perguntas: [
    {
      texto: 'Quanto custa a placa hoje, com o frete?',
      opcoes: ['R$ 220', 'R$ 230', 'R$ 250'],
      certa: 2,
      dica: 'Passe os 40 dólares para reais e some o frete.',
      enganos: {
        'R$ 220': 'Isso é só a placa. Falta o frete.',
        'R$ 230': 'Esse era o total da semana passada.',
      },
      conta: (x) => x.preco(1) * x.taxa(1) + 30,
    },
    {
      texto: 'O dólar subiu 10%. O total subiu 10% também?',
      opcoes: ['Não, o frete é em reais', 'Sim, subiu igual', 'Não, a placa ficou mais barata'],
      certa: 0,
      dica: 'De R$ 230 para o total de hoje, quanto subiu? Dez por cento de 230 seriam 23.',
      enganos: {
        'Sim, subiu igual': 'Subiu R$ 20 em R$ 230, menos que 10%.',
        'Não, a placa ficou mais barata': 'Em dólares ela custa o mesmo. Em reais, subiu.',
      },
    },
  ],
  fim: 'A placa foi de R$ 200 para R$ 220 e o frete ficou em R$ 30. O total subiu R$ 20 em 230: cerca de 8,7%. Só a parte em dólar mudou.',
})

const aInflacaoDeCadaUm = tabela({
  nome: 'A inflação de cada um',
  fala: 'Uma pessoa gastava R$ 100 com três coisas. Um ano depois, comprou as mesmas. Some as colunas e meça a inflação dela.',
  dica: 'A inflação compara o preço da mesma cesta em duas datas. O item que pesa mais no gasto pesa mais na conta.',
  titulo: 'A mesma cesta, um ano depois',
  colunas: ['Item', 'Antes', 'Depois'],
  linhas: [
    ['Comida', 50, 56],
    ['Transporte', 30, 33],
    ['Internet', 20, 16],
  ],
  comandos: ['soma', 'grafico'],
  usa: ['soma'],
  perguntas: [
    {
      texto: 'Quanto a cesta inteira subiu?',
      opcoes: ['5%', '12%', '22%'],
      certa: 0,
      dica: 'A cesta custava R$ 100. Some a coluna Depois.',
      enganos: {
        '12%': 'Doze por cento é só a comida. A cesta tem três itens.',
        '22%': 'Você somou 12% e 10%. Porcentagens de itens diferentes não se somam.',
      },
      conta: (x) => `${(100 * (x.soma(1) - x.soma())) / x.soma()}%`,
    },
    {
      texto: 'E para quem não paga internet?',
      opcoes: ['5%', '11,25%', '25%'],
      certa: 1,
      dica: 'Tire a linha da internet das duas colunas e refaça a comparação.',
      enganos: {
        '5%': 'Sem a internet, que ficou mais barata, a conta muda.',
        '25%': 'Vinte e cinco compara com outro total. Antes, comida e transporte somavam R$ 80.',
      },
      conta: (x) => {
        const antes = x.celula(0) + x.celula(1)
        return `${virgula((100 * (x.celula(0, 1) + x.celula(1, 1) - antes)) / antes)}%`
      },
    },
  ],
  fim: 'A cesta foi de R$ 100 para R$ 105: 5%. Sem internet, de 80 para 89: 11,25%. O IPCA usa a cesta de muitas famílias, e a sua pode ser diferente.',
})

const oDescontoDeVerdade = carrinhos({
  nome: 'O desconto de verdade',
  fala: 'No mês passado, a caixa de luz custava R$ 200 nas duas lojas. Hoje, uma anuncia 30% e a outra, 5%. Veja quem baixou o preço.',
  dica: 'Compare o preço final com o do mês passado, e não com o da etiqueta de hoje.',
  loja: 'Loja',
  lojas: [
    [
      ['Preço de hoje', 280],
      ['Desconto de 30%', '-30%'],
    ],
    [
      ['Preço de hoje', 200],
      ['Desconto de 5%', '-5%'],
    ],
  ],
  perguntas: [
    {
      texto: 'Onde a caixa de luz sai mais barata?',
      opcoes: ['Na loja A', 'Na loja B', 'Dá no mesmo'],
      certa: 1,
      dica: 'Olhe o total de cada loja.',
      enganos: {
        'Na loja A': 'O desconto de A é maior, sobre um preço que também é maior.',
        'Dá no mesmo': 'Os totais são diferentes. Leia os dois.',
      },
      conta: (x) => (x.carrinho(0) < x.carrinho(1) ? 'Na loja A' : 'Na loja B'),
    },
    {
      texto: 'Contra os R$ 200 do mês passado, de quanto é o desconto de A?',
      opcoes: ['2%', '4%', '30%'],
      certa: 0,
      dica: 'Quantos reais o total de A está abaixo de 200? Que parte de 200 é isso?',
      enganos: {
        '4%': 'Quatro é a diferença em reais. A pergunta quer a porcentagem de 200.',
        '30%': 'Trinta compara com R$ 280, um preço que a loja acabou de subir.',
      },
      conta: (x) => `${(100 * (200 - x.carrinho(0))) / 200}%`,
    },
  ],
  fim: 'A loja A subiu para 280 e tirou 30%: R$ 196, só 2% abaixo do mês passado. B cobra R$ 190. Anotar o preço antes mostra o desconto de verdade.',
})

const valeAPenaOSeguro = tabela({
  nome: 'Vale a pena o seguro?',
  fala: 'Em 100 festivais, a equipe anotou quantas vezes o som quebrou e quanto custou. O seguro custa R$ 40 por festival.',
  dica: 'Multiplique cada conserto por quantas vezes ele aconteceu. Depois, divida por 100 festivais.',
  titulo: 'O que quebrou em 100 festivais',
  colunas: ['Situação', 'Vezes', 'Conserto'],
  linhas: [
    ['Nada', 95, 0],
    ['Um cabo', 4, 200],
    ['A mesa de som', 1, 1500],
  ],
  comandos: ['grafico', 'soma'],
  usa: ['soma'],
  perguntas: [
    {
      texto: 'Em média, quanto o conserto custa por festival?',
      opcoes: ['R$ 17', 'R$ 23', 'R$ 1.700'],
      certa: 1,
      dica: 'Quatro cabos e uma mesa: quanto foi gasto nos 100 festivais?',
      enganos: {
        'R$ 17': 'Você contou um cabo só. Foram quatro.',
        'R$ 1.700': 'Você somou um conserto de cada. Falta repetir os cabos e dividir por 100.',
      },
      conta: (x) => [0, 1, 2].reduce((t, i) => t + x.celula(i) * x.celula(i, 1), 0) / x.soma(),
    },
    {
      texto: 'Se a média é menor que o seguro, por que alguém paga por ele?',
      opcoes: [
        'Para não ter que pagar R$ 1.500 de uma vez',
        'Porque sai mais barato na média',
        'Porque o som quebra quase sempre',
      ],
      certa: 0,
      dica: 'A média esconde o pior caso. O caixa da equipe aguentaria ele?',
      enganos: {
        'Porque sai mais barato na média': 'Na média, o conserto custa menos que os R$ 40.',
        'Porque o som quebra quase sempre': 'Em 95 de 100 festivais, nada quebrou.',
      },
      conta: (x) => `Para não ter que pagar ${reais(x.celula(2, 1))} de uma vez`,
    },
  ],
  fim: 'Foram 4 × 200 + 1.500 = 2.300 em 100 festivais: R$ 23 cada. O seguro custa mais que isso, e troca um risco grande por um gasto certo.',
})

/* ══ 2. Juro sobre juro ══ */

const juroSobreJuro = avancar({
  nome: 'Juro sobre juro',
  fala: 'A equipe aplicou R$ 1.000 a 10% ao ano. Avance três anos e explique por que o aumento cresce, se a taxa é a mesma.',
  dica: 'Compare o aumento de cada ano, e não só o total.',
  periodo: 'Anos',
  um: 'o ano',
  inicio: 1000,
  conta: { tipo: 'juro', porcento: 10, composto: true },
  rotulo: 'Saldo',
  max: 6,
  ate: 3,
  app: 'Investimentos',
  falta: 'A comparação é no terceiro ano. Avance ou volte até lá.',
  perguntas: [
    {
      texto: 'Por que o terceiro ano rende mais?',
      opcoes: ['Rende sobre R$ 1.210', 'A taxa aumentou', 'A equipe pôs mais dinheiro'],
      certa: 0,
      dica: 'Quanto havia na conta quando o terceiro ano começou?',
      enganos: {
        'A taxa aumentou': 'A taxa é 10% nos três anos. Veja sobre quanto ela conta.',
        'A equipe pôs mais dinheiro': 'Ninguém depositou nada. O que entrou foi juro.',
      },
      conta: (x) => `Rende sobre ${reais(x.periodo(2))}`,
    },
    {
      texto: 'Que conta dá o saldo depois de 3 anos?',
      opcoes: ['1.000 + 3 × 100', '1.000 × 1,1 × 1,1 × 1,1', '1.000 × 3,3'],
      certa: 1,
      dica: 'Aumentar 10% é multiplicar por 1,1. Quantas vezes isso aconteceu?',
      enganos: {
        '1.000 + 3 × 100': 'Essa soma R$ 100 por ano. Os aumentos foram de 100, 110 e 121.',
        '1.000 × 3,3': 'Essa conta daria R$ 3.300. Aumentos seguidos não se somam assim.',
      },
      conta: (x) => (Math.round(1000 * 1.1 ** 3) === x.periodo(3) ? '1.000 × 1,1 × 1,1 × 1,1' : ''),
    },
  ],
  fim: 'Os aumentos foram de R$ 100, 110 e 121, porque o juro entra no saldo e também rende. Em 3 anos: 1.000 × 1,1³ = 1.331.',
})

const quantoTempoOSaldoDura = pix({
  nome: 'Quanto tempo o saldo dura?',
  fala: 'A equipe tem R$ 1.200 e vai pagar R$ 480 à Som e luz. Confira o nome, pague e refaça a previsão das próximas semanas.',
  dica: 'Previsão é um plano com os números de hoje. Quando o saldo muda, ela muda junto.',
  saldo: 1200,
  valor: 480,
  contatos: [
    { nome: 'Som e luz', detalhe: 'Orçamento aprovado' },
    { nome: 'Som & Luz Promoções', detalhe: 'Pediu urgência por mensagem' },
  ],
  quem: [
    0,
    'Escolha para quem vai o Pix.',
    { '1': 'Pressa e nome parecido são sinais de golpe. Procure o nome do orçamento aprovado.' },
  ],
  perguntas: [
    {
      texto: 'Quanto ficou na conta?',
      opcoes: ['R$ 480', 'R$ 720', 'R$ 1.680'],
      certa: 1,
      dica: 'O comprovante mostra o saldo antes e o saldo agora.',
      enganos: {
        'R$ 480': 'Esse foi o pagamento. A pergunta quer o que ficou.',
        'R$ 1.680': 'Você somou. O Pix saiu da conta.',
      },
      conta: (x) => x.saldo - 480,
    },
    {
      texto: 'A equipe gasta R$ 240 por semana. O saldo dura quantas semanas?',
      opcoes: ['2 semanas', '3 semanas', '5 semanas'],
      certa: 1,
      dica: 'Use o saldo de agora. Quantas vezes R$ 240 cabem nele?',
      enganos: {
        '2 semanas': 'Dois gastos somam R$ 480. Ainda sobra dinheiro.',
        '5 semanas': 'Cinco era a previsão com R$ 1.200, antes do Pix.',
      },
      conta: (x) => `${(x.saldo - 480) / 240} semanas`,
    },
  ],
  fim: 'Ficaram R$ 720, que duram 3 semanas. Antes do pagamento, a previsão era de 5. Atualizar a previsão evita descobrir tarde.',
})

const aFaturaAberta = avancar({
  nome: 'A fatura que ficou aberta',
  fala: 'Uma fatura de R$ 400 ficou sem pagar no cartão, a 15% ao mês. Avance dois meses e veja quanto a dívida cresce.',
  dica: 'No cartão, o juro entra na dívida e, no mês seguinte, também paga juro.',
  periodo: 'Meses',
  um: 'o mês',
  inicio: 400,
  conta: { tipo: 'juro', porcento: 15, composto: true, comparar: true },
  rotulo: 'Dívida',
  max: 12,
  ate: 2,
  falta: 'O pedido fala de 2 meses. Avance ou volte até lá.',
  perguntas: [
    {
      texto: 'Quanto de juro em 2 meses?',
      opcoes: ['R$ 60', 'R$ 120', 'R$ 129'],
      certa: 2,
      dica: 'Use a conta do composto: o que há a mais que R$ 400?',
      enganos: {
        'R$ 60': 'Sessenta é o juro do primeiro mês.',
        'R$ 120': 'Cento e vinte é o juro simples. O cartão cobra o composto.',
      },
      conta: (x) => x.periodo(2, true) - x.periodo(0),
    },
    {
      texto: 'O que corta mais juro?',
      opcoes: ['Pagar a fatura inteira', 'Pagar só o mínimo', 'Esperar o mês que vem'],
      certa: 0,
      dica: 'O juro conta sobre o que ficou sem pagar.',
      enganos: {
        'Pagar só o mínimo': 'O mínimo evita o atraso, mas o resto continua pagando juro.',
        'Esperar o mês que vem': 'A cada mês, a dívida cresce 15% sobre tudo.',
      },
    },
  ],
  fim: 'A dívida foi de 400 para 460 e depois para 529: R$ 129 de juro. No cartão, o que mais custa é o tempo que a dívida fica aberta.',
})

const emQuantosAnosDobra = avancar({
  nome: 'Em quantos anos dobra?',
  fala: 'R$ 300 rendem 15% ao ano, juro sobre juro. Avance até o saldo passar do dobro e descubra uma conta rápida para prever isso.',
  dica: 'A linha do gráfico marca R$ 600. Pare no primeiro ano que passa dela.',
  periodo: 'Anos',
  um: 'o ano',
  inicio: 300,
  conta: { tipo: 'juro', porcento: 15, composto: true },
  rotulo: 'Saldo',
  max: 12,
  ate: 5,
  linha: { valor: 600, nome: 'O dobro' },
  app: 'Investimentos',
  passo: [
    'Achar o ano do dobro',
    'Em Investimentos, avance um ano de cada vez. Pare no primeiro que passa de R$ 600.',
    'Compare o saldo com a linha O dobro a cada avanço.',
  ],
  falta: 'Esse não é o primeiro ano acima de R$ 600.',
  enganos: {
    '4': 'No ano 4 ainda faltam mais de R$ 70 para o dobro.',
    '6': 'O dobro já tinha passado um ano antes. Volte um.',
    '7': 'A juro simples seriam 7 anos. Aqui o juro também rende.',
  },
  perguntas: [
    {
      texto:
        '70 dividido por 15 dá perto de 4,7. Pela mesma regra, 10% ao ano dobra em quanto tempo?',
      opcoes: ['Cerca de 5 anos', 'Cerca de 7 anos', 'Cerca de 10 anos'],
      certa: 1,
      dica: 'Troque o 15 pela taxa nova.',
      enganos: {
        'Cerca de 5 anos': 'Cinco é para 15%. Com uma taxa menor, demora mais.',
        'Cerca de 10 anos': 'Dez anos seria a juro simples: 10 vezes 10%.',
      },
      conta: () => `Cerca de ${70 / 10} anos`,
    },
  ],
  fim: 'O saldo passou de R$ 600 no ano 5. A regra dos 70 é um atalho: 70 dividido pela taxa dá, mais ou menos, os anos para dobrar.',
})

const umPorCentoAoMes = avancar({
  nome: '1% ao mês é 12% ao ano?',
  fala: 'Uma aplicação de R$ 100 rende 1% ao mês. Avance 12 meses e confira se a taxa do ano é mesmo 12%.',
  dica: 'A cada mês, o 1% conta sobre um saldo um pouco maior.',
  periodo: 'Meses',
  um: 'o mês',
  inicio: 100,
  conta: { tipo: 'juro', porcento: 1, composto: true, comparar: true },
  rotulo: 'Saldo',
  max: 24,
  ate: 12,
  app: 'Investimentos',
  falta: 'O ano tem 12 meses. Avance ou volte até lá.',
  perguntas: [
    {
      texto: 'Quanto rende em um ano, juro sobre juro?',
      opcoes: ['1%', '12%', '12,68%'],
      certa: 2,
      dica: 'Quanto há a mais que os R$ 100 do começo?',
      enganos: {
        '1%': 'Um por cento é em um mês.',
        '12%': 'Doze é a conta do simples. Olhe a do composto.',
      },
      conta: (x) => `${virgula(x.periodo(12, true) - x.periodo(0))}%`,
    },
    {
      texto: 'O banco A paga 1% ao mês e o banco B, 12% ao ano. Qual rende mais?',
      opcoes: ['O banco A', 'O banco B', 'Os dois iguais'],
      certa: 0,
      dica: 'Leve os dois para o mesmo prazo: um ano.',
      enganos: {
        'O banco B': 'Compare 12% com o que você acabou de achar para o ano.',
        'Os dois iguais': 'Seriam iguais se o juro não rendesse juro.',
      },
      conta: (x) => (x.periodo(12, true) - 100 > 12 ? 'O banco A' : 'O banco B'),
    },
  ],
  fim: 'Em 12 meses, R$ 100 viram R$ 112,68: 12,68% ao ano. Para comparar taxas, ponha as duas no mesmo prazo.',
})

const paraOndeVaiAParcela = tabela({
  nome: 'Para onde vai a parcela',
  fala: 'Uma dívida de R$ 1.200, a 10% ao mês, foi paga em 4 parcelas. Veja quanto de cada uma foi juro e quanto diminuiu a dívida.',
  dica: 'O juro de cada mês conta só sobre o que ainda falta pagar.',
  titulo: 'As quatro parcelas',
  colunas: ['Mês', 'Juro', 'Diminui a dívida'],
  linhas: [
    ['Mês 1', 120, 300],
    ['Mês 2', 90, 300],
    ['Mês 3', 60, 300],
    ['Mês 4', 30, 300],
  ],
  comandos: ['soma', 'grafico'],
  usa: ['soma', 'grafico'],
  perguntas: [
    {
      texto: 'Por que o juro cai a cada mês?',
      opcoes: ['A dívida fica menor', 'A taxa diminui', 'A parcela aumenta'],
      certa: 0,
      dica: 'No mês 2, 10% dão R$ 90. Dez por cento de quanto?',
      enganos: {
        'A taxa diminui': 'A taxa é 10% em todos os meses. Mude o olhar para o que falta pagar.',
        'A parcela aumenta': 'Some as duas colunas: a parcela cai de 420 até 330.',
      },
    },
    {
      texto: 'Se a pessoa quitar tudo logo depois da parcela 2, quanto economiza?',
      opcoes: ['R$ 60', 'R$ 90', 'R$ 600'],
      certa: 1,
      dica: 'O juro dos meses que não vão acontecer deixa de ser cobrado.',
      enganos: {
        'R$ 60': 'Esse é só o juro do mês 3. O mês 4 também sai.',
        'R$ 600': 'Seiscentos é a dívida que falta, e ela precisa ser paga.',
      },
      conta: (x) => x.celula(2) + x.celula(3),
    },
  ],
  fim: 'O juro caiu de 120 para 30, porque a dívida caiu de 1.200 para 300. Pagar antes corta o juro dos meses que faltam: 60 + 30 = 90.',
})

const oGanhoDeVerdade = edicoes({
  nome: 'O ganho de verdade',
  fala: 'A aplicação cresceu, e os preços também. Descubra quantas cestas o dinheiro compra em cada ano. Esse é o ganho de verdade.',
  dica: 'Divida o saldo pelo preço da cesta nas duas edições.',
  edicoes: [
    ['Ano passado', 'Aplicação: R$ 1.000', 'A cesta do mês custa R$ 500.'],
    ['Este ano', 'Aplicação: R$ 1.092', 'A mesma cesta custa R$ 520.'],
  ],
  perguntas: [
    {
      texto: 'Quantas cestas o dinheiro compra agora?',
      opcoes: ['1,9', '2', '2,1'],
      certa: 2,
      dica: 'Quantas vezes R$ 520 cabem em R$ 1.092?',
      enganos: {
        '1,9': 'Confira a divisão: duas cestas já custam R$ 1.040, e ainda sobra.',
        '2': 'Duas era no ano passado. Sobram R$ 52 depois de comprar duas.',
      },
      conta: (x) => virgula(x.taxa(1) / x.preco(1)),
    },
    {
      texto: 'O saldo subiu 9,2% e a cesta, 4%. Quanto o poder de compra subiu?',
      opcoes: ['5%', '5,2%', '13,2%'],
      certa: 0,
      dica: 'De 2 cestas para 2,1. Que parte de 2 é esse aumento?',
      enganos: {
        '5,2%': 'Tirar uma taxa da outra chega perto, mas não é exato. Use as cestas.',
        '13,2%': 'Você somou. O aumento dos preços tira parte do ganho.',
      },
      conta: (x) => {
        const [a, b] = [0, 1].map((i) => x.taxa(i) / x.preco(i))
        return `${virgula((100 * ((b ?? 0) - (a ?? 0))) / (a ?? 1))}%`
      },
    },
  ],
  fim: 'De 2 para 2,1 cestas: 5% de juro real. A conta exata divide 1,092 por 1,04. Se a inflação passa do rendimento, o saldo sobe e compra menos.',
})

const oDobroDoTempo = avancar({
  nome: 'O dobro do tempo',
  fala: 'R$ 1.000 rendem 9% ao ano. Uma pessoa deixa 8 anos e outra, 16. Avance até 16 e compare o que cada uma ganhou.',
  dica: 'Passe devagar pelo ano 8 e anote o saldo. O ganho é o que passa de R$ 1.000.',
  periodo: 'Anos',
  um: 'o ano',
  inicio: 1000,
  conta: { tipo: 'juro', porcento: 9, composto: true },
  rotulo: 'Saldo',
  max: 20,
  ate: 16,
  app: 'Investimentos',
  falta: 'A comparação termina no ano 16. Avance ou volte até lá.',
  perguntas: [
    {
      texto: 'Com o dobro do tempo, o que acontece com o ganho?',
      opcoes: ['Dobra', 'Quase triplica', 'Fica igual'],
      certa: 1,
      dica: 'Nos primeiros 8 anos, o ganho foi perto de R$ 993. E em 16?',
      enganos: {
        Dobra: 'Dobraria com juro simples. Divida um ganho pelo outro.',
        'Fica igual': 'Compare os saldos do ano 8 e do ano 16.',
      },
      conta: (x) => {
        const vezes = (x.periodo(16) - 1000) / (x.periodo(8) - 1000)
        return vezes > 2.8 && vezes < 3.1 ? 'Quase triplica' : 'Dobra'
      },
    },
    {
      texto: 'De 0 a 8 anos, o saldo quase dobrou. E de 8 a 16?',
      opcoes: ['Quase dobrou de novo', 'Subiu o mesmo valor', 'Subiu menos'],
      certa: 0,
      dica: 'Divida o saldo do ano 16 pelo do ano 8.',
      enganos: {
        'Subiu o mesmo valor': 'O valor cresceu mais: foi de 1.993 para 3.970.',
        'Subiu menos': 'Olhe o gráfico: a curva fica mais inclinada.',
      },
      conta: (x) =>
        Math.abs(x.periodo(16) / x.periodo(8) - x.periodo(8) / x.periodo(0)) < 0.01
          ? 'Quase dobrou de novo'
          : 'Subiu menos',
    },
  ],
  fim: 'Em 8 anos, R$ 1.000 viraram perto de 1.993. Em 16, perto de 3.970. A cada 8 anos o saldo dobra: é o crescimento exponencial.',
})

const aPromessaDosOito = avancar({
  nome: 'A promessa de 8% ao mês',
  fala: 'Um anúncio promete 8% ao mês, garantido. Avance 12 meses com R$ 100 e veja o que essa promessa diz para um ano.',
  dica: 'Compare o resultado com a Selic, a taxa básica do país, que fica perto de 1% ao mês quando está alta.',
  periodo: 'Meses',
  um: 'o mês',
  inicio: 100,
  conta: { tipo: 'juro', porcento: 8, composto: true },
  rotulo: 'Promessa',
  max: 12,
  ate: 12,
  app: 'Investimentos',
  falta: 'A promessa é para um ano. Avance até o mês 12.',
  perguntas: [
    {
      texto: 'Quanto o anúncio promete em um ano?',
      opcoes: ['8%', '96%', 'Cerca de 152%'],
      certa: 2,
      dica: 'Quanto há a mais que R$ 100 no mês 12?',
      enganos: {
        '8%': 'Oito por cento é em um mês.',
        '96%': 'Noventa e seis é 12 × 8, a conta do juro simples.',
      },
      conta: (x) => `Cerca de ${Math.round(x.periodo(12) - 100)}%`,
    },
    {
      texto: 'O que fazer diante dessa promessa?',
      opcoes: [
        'Desconfiar e conferir na CVM',
        'Pôr pouco dinheiro para testar',
        'Chamar amigos para ganhar mais',
      ],
      certa: 0,
      dica: 'Quem pode garantir um ganho tão maior que o do mercado?',
      enganos: {
        'Pôr pouco dinheiro para testar':
          'Golpes assim pagam o começo para a pessoa confiar e pôr mais.',
        'Chamar amigos para ganhar mais':
          'Ganhar por trazer gente é o sinal da pirâmide: quem entra paga quem já estava.',
      },
    },
  ],
  fim: 'Oito por cento ao mês dariam 152% ao ano, garantidos. Ninguém garante isso. A CVM mostra quem tem autorização para oferecer investimento.',
})

/* ══ 3. Dividendo e venda ══ */

const oQueOResultadoDiz = momentos({
  nome: 'Dividendo e venda',
  fala: 'Reúna os três fluxos de uma ação que custou R$ 200. Depois, diga o que o resultado permite concluir.',
  itens: [
    ['Compra', -200],
    ['Dividendo', 12],
    ['Venda', 190],
  ],
  perguntas: [
    {
      texto: 'O que este resultado permite dizer?',
      opcoes: [
        'Houve ganho de R$ 2 nesta operação',
        'A próxima também vai dar lucro',
        'Houve perda de R$ 10',
      ],
      certa: 0,
      dica: 'Junte os três fluxos. Um resultado conta o que já aconteceu.',
      enganos: {
        'A próxima também vai dar lucro':
          'Uma operação não prova a próxima. O preço pode subir ou cair.',
        'Houve perda de R$ 10': 'Dez é a queda do preço. O dividendo também entrou no caixa.',
      },
      conta: (x) => `Houve ganho de R$ ${x.caixa} nesta operação`,
    },
    {
      texto: 'Quanto esse ganho é do que foi investido?',
      opcoes: ['1%', '2%', '6%'],
      certa: 0,
      dica: 'O ganho foi de R$ 2. O investimento foi de R$ 200.',
      enganos: {
        '2%': 'Dois é o ganho em reais. Que parte de 200 ele é?',
        '6%': 'Seis por cento é só o dividendo. O preço caiu e levou quase tudo.',
      },
      conta: (x) => `${(100 * x.caixa) / -(x.momentos[0] ?? -1)}%`,
    },
  ],
  fim: 'Saíram 200, entraram 12 e 190: R$ 2, ou 1%. É o que aconteceu desta vez. O passado de uma ação não garante a próxima.',
})

const rendeuMaisOuMaisRapido = tabela({
  nome: 'Rendeu mais ou mais rápido?',
  fala: 'Três aplicações terminaram. Uma ganhou mais reais, outra foi mais rápida. Compare as três pelo mesmo prazo.',
  dica: 'Ache primeiro a porcentagem do ganho. Depois, divida pelos meses.',
  titulo: 'As três aplicações',
  colunas: ['Aplicação', 'Valor', 'Ganho', 'Meses'],
  linhas: [
    ['A', 400, 24, 6],
    ['B', 600, 36, 3],
    ['C', 500, 40, 8],
  ],
  coluna: 2,
  comandos: ['grafico', 'ordem'],
  usa: ['grafico'],
  perguntas: [
    {
      texto: 'Quantos por cento C ganhou no total?',
      opcoes: ['6%', '8%', '40%'],
      certa: 1,
      dica: 'Compare o ganho de C com o valor de C.',
      enganos: {
        '6%': 'Seis por cento foi o ganho de A e de B.',
        '40%': 'Quarenta é o ganho em reais, sobre R$ 500.',
      },
      conta: (x) => `${(100 * x.celula(2, 1)) / x.celula(2)}%`,
    },
    {
      texto: 'Qual rendeu mais por mês?',
      opcoes: ['A', 'B', 'C'],
      certa: 1,
      dica: 'Divida a porcentagem de cada uma pelos meses que ela levou.',
      enganos: {
        A: 'A rendeu 6% em 6 meses: 1% por mês.',
        C: 'C teve o maior ganho total, em 8 meses: 1% por mês.',
      },
      conta: (x) => {
        const m = [0, 1, 2].map((i) => x.celula(i, 1) / x.celula(i) / x.celula(i, 2))
        return 'ABC'[m.indexOf(Math.max(...m))] ?? ''
      },
    },
  ],
  fim: 'A e C renderam 1% por mês. B rendeu 6% em 3 meses: 2% por mês. O ganho em reais, sozinho, esconde o tempo.',
})

const oDividendoCresceu = edicoes({
  nome: 'O dividendo melhorou?',
  fala: 'O dividendo de uma ação é R$ 3 por ano. A propaganda diz que ele “subiu para 7,5%”. Compare as edições e veja o que mudou.',
  dica: 'A taxa do dividendo é o dividendo dividido pelo preço da ação.',
  edicoes: [
    ['Ano passado', 'A ação custa R$ 50', 'Dividendo: R$ 3 no ano.'],
    ['Este ano', 'A ação custa R$ 40', 'Dividendo: R$ 3 no ano.'],
  ],
  perguntas: [
    {
      texto: 'Qual era a taxa do dividendo no ano passado?',
      opcoes: ['3%', '6%', '7,5%'],
      certa: 1,
      dica: 'Três reais são que parte de R$ 50?',
      enganos: {
        '3%': 'Três é o valor em reais. Compare com R$ 50.',
        '7,5%': 'Essa é a taxa deste ano, com a ação a R$ 40.',
      },
      conta: (x) => `${virgula((100 * x.preco(0)) / x.taxa(0))}%`,
    },
    {
      texto: 'Por que a taxa foi para 7,5%?',
      opcoes: ['O preço da ação caiu', 'O dividendo aumentou', 'A empresa cresceu'],
      certa: 0,
      dica: 'Compare o que mudou de uma edição para a outra.',
      enganos: {
        'O dividendo aumentou': 'O dividendo é R$ 3 nas duas edições.',
        'A empresa cresceu': 'As edições não dizem isso. Veja qual número mudou.',
      },
    },
  ],
  fim: 'O dividendo ficou em R$ 3. A ação caiu de 50 para 40, e 3 em 40 são 7,5%. Uma taxa maior pode vir de uma notícia ruim.',
})

const solEChuva = tabela({
  nome: 'Sol e chuva',
  fala: 'A tabela mostra em quanto R$ 100 se transformam em cada negócio, num mês de sol e num mês de chuva. Teste dividir o dinheiro.',
  dica: 'Com R$ 100 em cada um, some os dois na mesma coluna.',
  titulo: 'R$ 100 viram quanto?',
  colunas: ['Negócio', 'Com sol', 'Com chuva'],
  linhas: [
    ['Sorvete', 130, 90],
    ['Guarda-chuva', 80, 125],
  ],
  comandos: ['soma', 'grafico'],
  usa: ['soma'],
  perguntas: [
    {
      texto: 'Com R$ 100 em cada negócio, quanto há depois de um mês de chuva?',
      opcoes: ['R$ 180', 'R$ 215', 'R$ 250'],
      certa: 1,
      dica: 'Some a coluna Com chuva.',
      enganos: {
        'R$ 180': 'Isso é o dobro do sorvete. Metade está no guarda-chuva.',
        'R$ 250': 'Isso é o dobro do guarda-chuva. Metade está no sorvete.',
      },
      conta: (x) => x.soma(1),
    },
    {
      texto: 'O que dividir o dinheiro faz?',
      opcoes: [
        'Diminui a perda e também o maior ganho',
        'Garante o maior ganho',
        'Acaba com todo risco',
      ],
      certa: 0,
      dica: 'Compare a mistura com tudo no sorvete, nos dois meses.',
      enganos: {
        'Garante o maior ganho': 'No sol, R$ 200 só em sorvete virariam 260. A mistura deu 210.',
        'Acaba com todo risco':
          'Aqui funcionou porque um sobe quando o outro cai. Às vezes, os dois caem.',
      },
    },
  ],
  fim: 'Dividindo, R$ 200 viram 210 no sol e 215 na chuva. Sozinho, cada negócio perde em um dos meses. Isso é diversificar.',
})

const oCaminhoDeVolta = edicoes({
  nome: 'O caminho de volta',
  fala: 'A ação caiu de R$ 125 para R$ 100. Descubra quanto ela precisa subir para voltar ao preço de antes.',
  dica: 'A queda conta sobre R$ 125. A subida vai contar sobre outro número.',
  edicoes: [
    ['Segunda', 'A ação custa R$ 125', 'Sem notícias da empresa.'],
    ['Terça', 'A ação custa R$ 100', 'Vendas abaixo do esperado.'],
  ],
  perguntas: [
    {
      texto: 'De quanto foi a queda?',
      opcoes: ['20%', '25%', '80%'],
      certa: 0,
      dica: 'Foram R$ 25 a menos. Que parte de 125 é isso?',
      enganos: {
        '25%': 'Vinte e cinco é a queda em reais. Compare com 125.',
        '80%': 'Oitenta por cento é o que sobrou do preço.',
      },
      conta: (x) => `${(100 * (x.taxa(0) - x.taxa(1))) / x.taxa(0)}%`,
    },
    {
      texto: 'Quanto ela precisa subir para voltar a R$ 125?',
      opcoes: ['20%', '25%', '45%'],
      certa: 1,
      dica: 'Agora o ponto de partida é R$ 100.',
      enganos: {
        '20%': 'Vinte por cento de 100 são 20. Ela chegaria a R$ 120.',
        '45%': 'Você somou as duas porcentagens. Só a subida importa aqui.',
      },
      conta: (x) => `${(100 * (x.taxa(0) - x.taxa(1))) / x.taxa(1)}%`,
    },
  ],
  fim: 'Caiu 20% de 125 e precisa subir 25% de 100. Quanto maior a queda, mais longa a volta: quem perde 50% precisa ganhar 100%.',
})

const quantosAnosDeLucro = tabela({
  nome: 'Quantos anos de lucro?',
  fala: 'Compare duas ações pelo que a empresa lucra. Se o lucro ficasse igual, em quantos anos ele pagaria o preço da ação?',
  dica: 'Divida o preço da ação pelo lucro que cabe a ela em um ano.',
  titulo: 'Preço e lucro por ação',
  colunas: ['Empresa', 'Preço', 'Lucro no ano'],
  linhas: [
    ['Farol', 36, 3],
    ['Ponte', 45, 5],
  ],
  comandos: ['grafico', 'ordem'],
  usa: ['grafico'],
  perguntas: [
    {
      texto: 'Em quantos anos o lucro da Ponte paga o preço da ação?',
      opcoes: ['5 anos', '9 anos', '12 anos'],
      certa: 1,
      dica: 'Use só a linha da Ponte.',
      enganos: {
        '5 anos': 'Cinco é o lucro por ano, em reais.',
        '12 anos': 'Doze é a conta da Farol: 36 dividido por 3.',
      },
      conta: (x) => `${x.celula(1) / x.celula(1, 1)} anos`,
    },
    {
      texto: 'Isso prova que a Ponte é a melhor escolha?',
      opcoes: [
        'Não, falta saber se o lucro continua',
        'Sim, o número é menor',
        'Sim, a ação é mais cara',
      ],
      certa: 0,
      dica: 'A conta supõe que o lucro fica igual todos os anos. Isso é certo?',
      enganos: {
        'Sim, o número é menor': 'O preço pode estar baixo porque o mercado espera um lucro menor.',
        'Sim, a ação é mais cara': 'O preço de uma ação, sozinho, não diz se ela é cara ou barata.',
      },
    },
  ],
  fim: 'Farol: 36 ÷ 3 = 12 anos. Ponte: 45 ÷ 5 = 9. Esse número se chama P/L. Ele abre a pergunta, e não fecha: o lucro de amanhã ninguém sabe.',
})

const oQueSobraDepoisDoImposto = tabela({
  nome: 'O que sobra depois do imposto',
  fala: 'R$ 1.000 ficaram 11 meses em cada aplicação. Uma paga imposto sobre o que rendeu e a outra não. Compare o que sobra.',
  dica: 'O imposto conta só sobre o rendimento. O dinheiro que você pôs não paga.',
  titulo: 'Onze meses com R$ 1.000',
  colunas: ['Aplicação', 'Rendeu', 'Imposto'],
  linhas: [
    ['CDB', 120, 24],
    ['LCI', 100, 0],
    ['Poupança', 70, 0],
  ],
  comandos: ['grafico', 'ordem'],
  usa: ['grafico'],
  perguntas: [
    {
      texto: 'Quem deixa mais dinheiro no bolso?',
      opcoes: ['CDB', 'LCI', 'Poupança'],
      certa: 1,
      dica: 'Tire o imposto de cada rendimento.',
      enganos: {
        CDB: 'O CDB rendeu mais, mas pagou R$ 24 de imposto.',
        Poupança: 'A poupança não paga imposto, e rendeu menos que a LCI.',
      },
      conta: (x) => {
        const v = [0, 1, 2].map((i) => x.celula(i) - x.celula(i, 1))
        return ['CDB', 'LCI', 'Poupança'][v.indexOf(Math.max(...v))] ?? ''
      },
    },
    {
      texto: 'Quanto o CDB precisa render, com 20% de imposto, para empatar com a LCI?',
      opcoes: ['R$ 120', 'R$ 124', 'R$ 125'],
      certa: 2,
      dica: 'Depois do imposto, sobram 80% do que rendeu. Oitenta por cento de quanto dá 100?',
      enganos: {
        'R$ 120': 'Com 120, sobram 96. Falta um pouco.',
        'R$ 124': 'Você somou o imposto de antes. Com 124, sobram 99,20.',
      },
      conta: (x) => (x.celula(1) - x.celula(1, 1)) / (1 - x.celula(0, 1) / x.celula(0)),
    },
  ],
  fim: 'CDB: 120 − 24 = 96. LCI: 100. Para empatar, o CDB precisaria de 100 ÷ 0,8 = R$ 125. Compare sempre depois do imposto.',
})

const quandoOJuroSobe = edicoes({
  nome: 'Quando o juro sobe',
  fala: 'Um título paga R$ 1.265 daqui a um ano. O juro do país subiu. Calcule quanto alguém aceita pagar por ele hoje.',
  dica: 'O preço é o valor que, crescendo com a taxa, chega a R$ 1.265 em um ano.',
  edicoes: [
    ['Ontem', 'Meta da Selic: 10% ao ano', 'O título custa R$ 1.150.'],
    ['Hoje', 'Meta da Selic: 15% ao ano', 'O título ainda paga R$ 1.265 em um ano.'],
  ],
  perguntas: [
    {
      texto: 'Quanto pagar hoje para ganhar 15% em um ano?',
      opcoes: ['R$ 1.075,25', 'R$ 1.100', 'R$ 1.150'],
      certa: 1,
      dica: 'Que valor vezes 1,15 dá 1.265?',
      enganos: {
        'R$ 1.075,25': 'Você tirou 15% de 1.265. Os 15% contam sobre o preço, e não sobre o final.',
        'R$ 1.150': 'Com 1.150, o ganho seria de 10%, a taxa de ontem.',
      },
      conta: (x) => Math.round((100 * x.preco(1)) / (1 + x.taxa(1) / 100)) / 100,
    },
    {
      texto: 'E quem já tinha o título e espera até o fim?',
      opcoes: ['Recebe R$ 1.265', 'Perde R$ 50', 'Recebe 15%'],
      certa: 0,
      dica: 'O que foi combinado para daqui a um ano mudou?',
      enganos: {
        'Perde R$ 50': 'Só perde se vender hoje. No fim do prazo, o valor é o combinado.',
        'Recebe 15%': 'Quem comprou por R$ 1.150 continua ganhando 10%.',
      },
      conta: (x) => `Recebe ${reais(x.preco(1))}`,
    },
  ],
  fim: 'O preço foi de 1.150 para 1.265 ÷ 1,15 = 1.100. Quando o juro sobe, o título antigo vale menos para quem vende antes do fim.',
})

const aMediaEOCaminho = tabela({
  nome: 'A média e o caminho',
  fala: 'A tabela mostra em quanto R$ 100 se transformaram em cada ano. O anúncio diz “média de 10% ao ano”. Confira o que sobrou.',
  dica: 'O segundo ano começa com o que sobrou do primeiro, e não com R$ 100.',
  titulo: 'R$ 100 viram quanto no ano?',
  colunas: ['Ano', 'Viram'],
  linhas: [
    ['Ano 1', 130],
    ['Ano 2', 80],
    ['Ano 3', 120],
  ],
  comandos: ['media', 'grafico'],
  usa: ['media', 'grafico'],
  perguntas: [
    {
      texto: 'Quem deixou R$ 100 pelos três anos ficou com quanto?',
      opcoes: ['R$ 110', 'R$ 124,80', 'R$ 133,10'],
      certa: 1,
      dica: 'Faça 100 × 1,3. Depois, multiplique por 0,8 e por 1,2.',
      enganos: {
        'R$ 110': 'Esse é o valor médio de um ano. Aqui são três, um depois do outro.',
        'R$ 133,10': 'Isso seria com 10% certos nos três anos. O caminho foi outro.',
      },
      conta: (x) => (x.celula(0) * x.celula(1) * x.celula(2)) / 10_000,
    },
    {
      texto: 'O que o anúncio esconde?',
      opcoes: [
        'Um ano de queda pesa mais que a média',
        'A média está errada',
        'Nada, deu na mesma',
      ],
      certa: 0,
      dica: 'A média das taxas está certa. Por que o resultado ficou menor que R$ 133,10?',
      enganos: {
        'A média está errada': 'De +30, −20 e +20, a média é 10. A conta está certa.',
        'Nada, deu na mesma': 'Faltaram mais de R$ 8 para chegar ao que a média sugere.',
      },
    },
  ],
  fim: 'Foi 100 → 130 → 104 → 124,80, e não 133,10. A queda age sobre tudo o que você já tinha. Pergunte pelo caminho, e não só pela média.',
})

export const FINANCAS: [Parada, Parada, Parada] = [
  {
    nome: 'O preço por unidade',
    sobre: 'Unidade, promoção, margem, câmbio, inflação e seguro em decisões do festival.',
    aprende: 'Escolher a comparação certa antes de decidir: por unidade, por custo ou por risco.',
    casa: 'Ache um produto com dois tamanhos. Qual tem o menor preço por quilo ou por litro?',
    bncc: ['EM13MAT314', 'EM13MAT503', 'EM13MAT104'],
    niveis: [
      [oPrecoPorUnidade, aEmbalagemQueEncolheu, leveTresPagueDuas],
      [oPrecoQueRendeMais, custoPrecoEMargem, aPecaEmDolar],
      [aInflacaoDeCadaUm, oDescontoDeVerdade, valeAPenaOSeguro],
    ],
  },
  {
    nome: 'Juro sobre juro',
    sobre: 'Juro composto a favor e contra: aplicação, cartão, parcelas e promessas.',
    aprende: 'Prever como um valor cresce no tempo e desconfiar de promessa boa demais.',
    casa: 'Procure uma taxa ao mês em uma propaganda. Quanto ela dá em um ano?',
    bncc: ['EM13MAT303', 'EM13MAT304', 'EM13MAT203'],
    niveis: [
      [juroSobreJuro, quantoTempoOSaldoDura, aFaturaAberta],
      [emQuantosAnosDobra, umPorCentoAoMes, paraOndeVaiAParcela],
      [oGanhoDeVerdade, oDobroDoTempo, aPromessaDosOito],
    ],
  },
  {
    nome: 'Dividendo e venda',
    sobre: 'Resultado, prazo, risco, imposto e o que um número do mercado permite dizer.',
    aprende: 'Ler um investimento por inteiro: o que entrou, em quanto tempo e com que risco.',
    casa: 'Leia uma notícia sobre ações. O que é fato ali e o que é previsão?',
    bncc: ['EM13MAT101', 'EM13MAT106', 'EM13MAT203'],
    niveis: [
      [oQueOResultadoDiz, rendeuMaisOuMaisRapido, oDividendoCresceu],
      [solEChuva, oCaminhoDeVolta, quantosAnosDeLucro],
      [oQueSobraDepoisDoImposto, quandoOJuroSobe, aMediaEOCaminho],
    ],
  },
]
