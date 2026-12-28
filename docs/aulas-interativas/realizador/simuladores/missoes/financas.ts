/** Educação financeira do Realizador (18 anos ou mais), na casa e na cooperativa: compra, prazo e aplicação. */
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
const milhar = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.')

/* ══ 1. Entrega e cupom ══ */

const entregaECupom = carrinhos({
  nome: 'Entrega e cupom',
  fala: 'O telefone da cooperativa quebrou. Uma loja vende mais barato, a outra dá cupom e não cobra entrega. Compare o preço final.',
  dica: 'O preço da vitrine é só o começo. Some a entrega e tire o cupom.',
  loja: 'Loja',
  lojas: [
    [
      ['Telefone', 240],
      ['Entrega', 18],
    ],
    [
      ['Telefone', 260],
      ['Cupom de 5%', '-5%'],
      ['Entrega', 0],
    ],
  ],
  perguntas: [
    {
      texto: 'Que loja cobra menos no fim?',
      opcoes: ['Loja A', 'Loja B', 'Dá no mesmo'],
      certa: 1,
      dica: 'Abra o total das duas e compare a última linha.',
      enganos: {
        'Loja A': 'O telefone de A é mais barato, mas a entrega entra na conta.',
        'Dá no mesmo': 'Os totais são diferentes. Leia a última linha de cada loja.',
      },
      conta: (x) => (x.carrinho(0) < x.carrinho(1) ? 'Loja A' : 'Loja B'),
    },
    {
      texto: 'Quanto você economiza?',
      opcoes: ['R$ 11', 'R$ 13', 'R$ 20'],
      certa: 0,
      dica: 'Ache a diferença entre os dois totais.',
      enganos: {
        'R$ 13': 'Treze é o valor do cupom.',
        'R$ 20': 'Vinte é a diferença na vitrine, sem cupom e sem entrega.',
      },
      conta: (x) => x.carrinho(0) - x.carrinho(1),
    },
  ],
  fim: 'A loja A cobra R$ 258 no fim, e a B, R$ 247. Quem olha só a vitrine escolhe a que custa R$ 11 a mais.',
})

const umPagamentoDeTreino = pix({
  nome: 'Um pagamento de treino',
  fala: 'Pague a entrega, R$ 135, e registre o comprovante. Confira quem recebe e o valor.',
  dica: 'O nome precisa ser o de quem fez a entrega. O valor precisa ser o da nota.',
  saldo: 640,
  valor: 135,
  contatos: [
    { nome: 'Entregas do bairro', detalhe: 'Fez a entrega de hoje' },
    { nome: 'Entregas Bairro Rápido', detalhe: 'Mandou uma chave por mensagem' },
  ],
  quem: [
    0,
    'Escolha para quem vai o Pix.',
    { '1': 'O nome é parecido, mas essa empresa não fez a entrega de hoje.' },
  ],
  perguntas: [
    {
      texto: 'Quanto sobra na conta?',
      opcoes: ['R$ 505', 'R$ 775', 'R$ 135'],
      certa: 0,
      dica: 'O comprovante mostra o saldo antes e o saldo agora.',
      enganos: {
        'R$ 775': 'Você somou. O pagamento sai da conta.',
        'R$ 135': 'Esse é o valor da entrega.',
      },
      conta: (x) => x.saldo - 135,
    },
    {
      texto: 'O que fazer com o comprovante?',
      opcoes: ['Guardar junto da nota', 'Apagar, já pagou', 'Postar no grupo da rua'],
      certa: 0,
      dica: 'Um dia alguém pode dizer que não recebeu.',
      enganos: {
        'Apagar, já pagou': 'Sem ele, fica difícil provar que você pagou.',
        'Postar no grupo da rua': 'O comprovante tem nome e dados de quem pagou e de quem recebeu.',
      },
    },
  ],
  fim: 'Saíram R$ 135 dos R$ 640, e ficaram R$ 505. Nome, valor e comprovante: três coisas para conferir em todo pagamento.',
})

const oFreteGratis = carrinhos({
  nome: 'O frete grátis',
  fala: 'O frete custa R$ 20, mas é grátis a partir de R$ 180. Sua compra deu R$ 170. Veja se vale levar mais um pacote de arroz.',
  dica: 'Compare o que sai do bolso, com o frete, nos dois carrinhos.',
  lojas: [
    [
      ['Compra', 170],
      ['Frete', 20],
    ],
    [
      ['Compra', 170],
      ['Arroz', 12],
      ['Frete', 0],
    ],
  ],
  perguntas: [
    {
      texto: 'Vale pôr o arroz no carrinho?',
      opcoes: ['Sim, sai R$ 8 mais barato e leva o arroz', 'Não, o arroz custa R$ 12', 'Tanto faz'],
      certa: 0,
      dica: 'Olhe o total dos dois carrinhos.',
      enganos: {
        'Não, o arroz custa R$ 12': 'Ele custa 12, mas tira um frete de 20.',
        'Tanto faz': 'Os totais são diferentes, e um deles leva um produto a mais.',
      },
      conta: (x) => `Sim, sai R$ ${x.carrinho(0) - x.carrinho(1)} mais barato e leva o arroz`,
    },
    {
      texto: 'E se só houvesse um produto de R$ 35, que você não usa?',
      opcoes: ['Pagar o frete', 'Levar para ter frete grátis', 'Levar dois'],
      certa: 0,
      dica: 'Compare R$ 35 com os R$ 20 do frete.',
      enganos: {
        'Levar para ter frete grátis': 'Você gastaria 35 para não pagar 20, em algo que não usa.',
        'Levar dois': 'Seriam R$ 70 a mais no carrinho.',
      },
    },
  ],
  fim: 'Com o arroz, R$ 182. Sem ele, R$ 190. O frete grátis só ajuda quando o que você põe a mais tem uso e custa menos que o frete.',
})

const aOrdemDoCupom = carrinhos({
  nome: 'A ordem do cupom',
  fala: 'A compra deu R$ 300. Você tem um vale de R$ 30 e um cupom de 10%. A loja aplica os dois, mas a ordem muda o total.',
  dica: 'O cupom é uma parte do valor. Descubra sobre que valor ele conta em cada carrinho.',
  lojas: [
    [
      ['Compra, já com o vale', 270],
      ['Cupom de 10%', '-10%'],
    ],
    [
      ['Compra', 300],
      ['Cupom de 10%', '-10%'],
      ['Vale', -30],
    ],
  ],
  perguntas: [
    {
      texto: 'Que ordem é melhor para você?',
      opcoes: ['Primeiro o cupom', 'Primeiro o vale', 'Dá no mesmo'],
      certa: 0,
      dica: 'No carrinho B, o cupom conta sobre o valor cheio.',
      enganos: {
        'Primeiro o vale': 'Com o vale antes, o cupom conta sobre um valor menor.',
        'Dá no mesmo': 'Os totais são 243 e 240.',
      },
      conta: (x) => (x.carrinho(1) < x.carrinho(0) ? 'Primeiro o cupom' : 'Primeiro o vale'),
    },
    {
      texto: 'De onde vêm os R$ 3 de diferença?',
      opcoes: ['São 10% do vale', 'São 1% da compra', 'São da entrega'],
      certa: 0,
      dica: 'Sobre que valor um cupom contou e o outro não?',
      enganos: {
        'São 1% da compra': 'Um por cento de 300 também é 3, mas nenhuma linha usa 1%.',
        'São da entrega': 'Não há entrega nesses carrinhos.',
      },
      conta: (x) => (x.carrinho(0) - x.carrinho(1) === 30 / 10 ? 'São 10% do vale' : ''),
    },
  ],
  fim: 'Com o cupom primeiro, R$ 240. Com o vale primeiro, R$ 243. Porcentagem antes, valor fixo depois: assim o cupom conta sobre mais dinheiro.',
})

const aMaquininha = carrinhos({
  nome: 'A taxa da maquininha',
  fala: 'A cooperativa vende uma cesta por R$ 200. No carrinho A, o cartão desconta 4%. No B, quem paga no Pix ganha 2%. Veja quanto entra.',
  dica: 'Aqui o total é o que a cooperativa recebe. Maior é melhor.',
  lojas: [
    [
      ['Cesta', 200],
      ['Taxa do cartão', '-4%'],
    ],
    [
      ['Cesta', 200],
      ['Desconto no Pix', '-2%'],
    ],
  ],
  perguntas: [
    {
      texto: 'Com qual a cooperativa recebe mais?',
      opcoes: ['Com o Pix, R$ 4 a mais', 'Com o cartão, R$ 4 a mais', 'Dá no mesmo'],
      certa: 0,
      dica: 'Compare os dois totais.',
      enganos: {
        'Com o cartão, R$ 4 a mais': 'O cartão desconta 8, e o Pix, 4.',
        'Dá no mesmo': 'As duas porcentagens são diferentes sobre o mesmo valor.',
      },
      conta: (x) => `Com o Pix, R$ ${x.carrinho(1) - x.carrinho(0)} a mais`,
    },
    {
      texto: 'São 50 cestas por mês. Quanto muda no caixa se todas forem no Pix?',
      opcoes: ['R$ 54', 'R$ 100', 'R$ 200'],
      certa: 2,
      dica: 'Use a diferença de uma cesta.',
      enganos: {
        'R$ 54': 'Você somou 50 e 4. A diferença se repete em cada cesta.',
        'R$ 100': 'Cem usa R$ 2 por cesta. Leia os totais de novo.',
      },
      conta: (x) => 50 * (x.carrinho(1) - x.carrinho(0)),
    },
  ],
  fim: 'Entram R$ 192 no cartão e R$ 196 no Pix. Quatro reais por cesta viram R$ 200 por mês, e quem compra também paga menos.',
})

const oPlanoDeEntregas = carrinhos({
  nome: 'O plano de entregas',
  fala: 'A empresa A cobra R$ 10 por entrega. A B cobra R$ 120 por mês e mais R$ 4 por entrega. Hoje a cooperativa faz 10 por mês.',
  dica: 'O plano fixo pesa muito com poucas entregas e quase some com muitas.',
  loja: 'Loja',
  lojas: [
    [
      ['Entregas', 10, 'vezes'],
      ['Mensalidade', 0],
    ],
    [
      ['Entregas', 4, 'vezes'],
      ['Mensalidade', 120],
    ],
  ],
  quantidade: {
    nome: 'Entregas',
    max: 20,
    certa: 10,
    fala: 'Ponha as entregas de hoje: 10 por mês.',
    dica: 'Use o mais. As contas das duas empresas mudam juntas.',
  },
  perguntas: [
    {
      texto: 'Com 10 entregas, quanto A economiza?',
      opcoes: ['R$ 20', 'R$ 60', 'R$ 100'],
      certa: 1,
      dica: 'Ache a diferença entre os dois totais.',
      enganos: {
        'R$ 20': 'Você comparou só a mensalidade com as entregas de A.',
        'R$ 100': 'Cem é o total de A.',
      },
      conta: (x) => x.carrinho(1, 10) - x.carrinho(0, 10),
    },
    {
      texto: 'Com quantas entregas as duas cobram igual?',
      opcoes: ['12', '20', '30'],
      certa: 1,
      dica: 'Cada entrega em B custa R$ 6 a menos. Quantas pagam os R$ 120?',
      enganos: {
        '12': 'Com 12, A cobra 120 e B, 168.',
        '30': 'Com 30, B já é bem mais barata: 240 contra 300.',
      },
      conta: (x) =>
        String(
          Array.from({ length: 40 }, (_, q) => q).find(
            (q) => x.carrinho(0, q) === x.carrinho(1, q),
          ),
        ),
    },
  ],
  fim: 'Com 10 entregas, A sai por R$ 100 e B, por R$ 160. Em 20, empatam. Se a cooperativa crescer além disso, a mensalidade passa a valer a pena.',
})

const oImpostoPorDentro = carrinhos({
  nome: 'O imposto por dentro',
  fala: 'A nota diz: “imposto, 20% do preço”. O preço é R$ 100. Descubra quanto o imposto é do produto sem ele.',
  dica: 'A mesma quantia em reais muda de porcentagem quando a base muda.',
  lojas: [
    [
      ['Preço na nota', 100],
      ['Imposto dentro do preço', '-20%'],
    ],
    [
      ['Produto sem imposto', 80],
      ['Imposto', 20],
    ],
  ],
  perguntas: [
    {
      texto: 'O imposto é quantos por cento do produto sem ele?',
      opcoes: ['20%', '25%', '80%'],
      certa: 1,
      dica: 'Divida os R$ 20 pelo valor do carrinho A.',
      enganos: {
        '20%': 'Vinte por cento é sobre o preço cheio. A base agora é menor.',
        '80%': 'Oitenta é o produto, em reais.',
      },
      conta: (x) => `${(100 * (x.carrinho(1) - x.carrinho(0))) / x.carrinho(0)}%`,
    },
    {
      texto: 'Sem o imposto, o preço cairia quantos por cento?',
      opcoes: ['20%', '25%', '100%'],
      certa: 0,
      dica: 'A queda conta a partir de R$ 100.',
      enganos: {
        '25%': 'Vinte e cinco por cento é a volta, de 80 para 100.',
        '100%': 'Isso deixaria o produto de graça.',
      },
      conta: (x) => `${(100 * (x.carrinho(1) - x.carrinho(0))) / x.carrinho(1)}%`,
    },
  ],
  fim: 'São os mesmos R$ 20: 20% de 100 e 25% de 80. Subir 25% e cair 20% levam ao mesmo lugar. Pergunte sempre: por cento de quê?',
})

const aMargemDaCesta = carrinhos({
  nome: 'A margem da cesta',
  fala: 'A cesta custa R$ 72 para a cooperativa. Ela quer que 20% do preço de venda sobre. Compare dois jeitos de pôr o preço.',
  dica: 'Vinte por cento do custo é diferente de 20% do preço.',
  lojas: [
    [
      ['Custo', 72],
      ['Mais 20% do custo', '20%'],
    ],
    [
      ['Custo', 72],
      ['Margem', 18],
    ],
  ],
  perguntas: [
    {
      texto: 'Em qual a margem é 20% do preço de venda?',
      opcoes: ['No carrinho A', 'No carrinho B', 'Nos dois'],
      certa: 1,
      dica: 'Divida o que sobra pelo total de cada carrinho.',
      enganos: {
        'No carrinho A': 'Em A sobram R$ 14,40 de R$ 86,40: quase 17%.',
        'Nos dois': 'Os totais são diferentes. Só em um deles a conta fecha.',
      },
      conta: (x) =>
        (x.carrinho(1) - 72) / x.carrinho(1) === 0.2 ? 'No carrinho B' : 'No carrinho A',
    },
    {
      texto: 'Pela mesma regra, qual é o preço de algo que custa R$ 40?',
      opcoes: ['R$ 48', 'R$ 50', 'R$ 60'],
      certa: 1,
      dica: 'O custo é 80% do preço. Divida por 0,8.',
      enganos: {
        'R$ 48': 'Você pôs 20% sobre o custo.',
        'R$ 60': 'Aí a margem seria um terço do preço.',
      },
      conta: () => 40 / 0.8,
    },
  ],
  fim: 'Se 20% do preço é margem, o custo é 80%: 72 ÷ 0,8 = R$ 90. Somar 20% ao custo daria R$ 86,40, e faltaria dinheiro no fim do mês.',
})

const desistirDaCompra = carrinhos({
  nome: 'Desistir da compra',
  fala: 'Você comprou um ventilador pela internet e desistiu 5 dias depois de receber. Veja o que volta e compare com a loja da rua.',
  dica: 'Fora da loja, a lei dá 7 dias para desistir, sem explicar o motivo.',
  loja: 'Loja',
  lojas: [
    [
      ['Ventilador, no site', 180],
      ['Entrega', 25],
    ],
    [
      ['Ventilador, na rua', 190],
      ['Entrega', 0],
    ],
  ],
  perguntas: [
    {
      texto: 'Quanto o site precisa devolver?',
      opcoes: ['R$ 155', 'R$ 180', 'R$ 205'],
      certa: 2,
      dica: 'A devolução inclui tudo o que você pagou na compra.',
      enganos: {
        'R$ 155': 'Você tirou a entrega do preço. Ela também foi paga por você.',
        'R$ 180': 'Falta a entrega. Ela volta junto.',
      },
      conta: (x) => x.carrinho(0),
    },
    {
      texto: 'E se a compra fosse na loja da rua, sem defeito?',
      opcoes: ['Depende da regra da loja', 'A lei dá os mesmos 7 dias', 'Nunca dá para trocar'],
      certa: 0,
      dica: 'Na loja, você viu e testou antes de pagar.',
      enganos: {
        'A lei dá os mesmos 7 dias': 'Os 7 dias valem para compra feita fora da loja.',
        'Nunca dá para trocar': 'Muitas lojas trocam. Pergunte antes e peça por escrito.',
      },
    },
  ],
  fim: 'O site devolve R$ 205, com a entrega. Na loja da rua, a troca sem defeito é combinada com ela. Com defeito, a garantia vale nos dois casos.',
})

/* ══ 2. À vista ou a prazo ══ */

const aVistaOuAPrazo = avancar({
  nome: 'À vista ou a prazo',
  fala: 'A geladeira custa R$ 1.140 à vista ou 10 parcelas de R$ 132. Avance as parcelas e compare os dois jeitos.',
  dica: 'A parcela parece pequena. O que conta é o total.',
  periodo: 'Parcelas',
  um: 'a parcela',
  inicio: 0,
  conta: { tipo: 'soma', valor: 132 },
  rotulo: 'Total pago',
  max: 10,
  ate: 10,
  linha: { valor: 1140, nome: 'À vista: 1.140' },
  falta: 'O plano tem 10 parcelas. Avance até a última.',
  perguntas: [
    {
      texto: 'Quanto custa a mais a prazo?',
      opcoes: ['R$ 132', 'R$ 180', 'R$ 1.320'],
      certa: 1,
      dica: 'Compare o total pago com o preço à vista.',
      enganos: {
        'R$ 132': 'Esse é o valor de uma parcela.',
        'R$ 1.320': 'Esse é o total pago. A pergunta é a diferença.',
      },
      conta: (x) => x.periodo(10) - 1140,
    },
    {
      texto: 'Guardando R$ 132 por mês, em quantos meses dá para comprar à vista?',
      opcoes: ['8 meses', '9 meses', '10 meses'],
      certa: 1,
      dica: 'Volte pelas parcelas e veja quando o total passa da linha.',
      enganos: {
        '8 meses': 'Com 8 meses você teria R$ 1.056. Ainda falta um pouco.',
        '10 meses': 'Com 10 você já teria de sobra. Dá para comprar um mês antes.',
      },
      conta: (x) =>
        `${Array.from({ length: 11 }, (_, i) => i).find((i) => x.periodo(i) >= 1140)} meses`,
    },
  ],
  fim: 'A prazo, R$ 1.320: R$ 180 a mais. Quem consegue esperar 9 meses compra à vista. Quem precisa agora sabe quanto a pressa custa.',
})

const oDescontoAVista = avancar({
  nome: 'O desconto à vista',
  fala: 'A loja anuncia 9 vezes de R$ 100 “sem juros”. À vista, a mesma TV sai por R$ 810. Avance as parcelas e leia o anúncio de novo.',
  dica: 'Se à vista é mais barato, alguém está pagando a diferença.',
  periodo: 'Parcelas',
  um: 'a parcela',
  inicio: 0,
  conta: { tipo: 'soma', valor: 100 },
  rotulo: 'Total pago',
  max: 9,
  ate: 9,
  linha: { valor: 810, nome: 'À vista: 810' },
  falta: 'O plano tem 9 parcelas. Avance até a última.',
  perguntas: [
    {
      texto: 'De quanto é o desconto à vista?',
      opcoes: ['9%', '10%', '90%'],
      certa: 1,
      dica: 'A diferença é de R$ 90. Que parte do total parcelado ela é?',
      enganos: {
        '9%': 'Nove é o número de parcelas.',
        '90%': 'Noventa é a diferença em reais.',
      },
      conta: (x) => `${(100 * (x.periodo(9) - 810)) / x.periodo(9)}%`,
    },
    {
      texto: 'O “sem juros” é verdade?',
      opcoes: ['O juro está dentro das parcelas', 'Sim, as parcelas são iguais', 'Sim, a loja diz'],
      certa: 0,
      dica: 'Quanto você paga a mais só por dividir?',
      enganos: {
        'Sim, as parcelas são iguais': 'Parcelas iguais também podem ter juro dentro.',
        'Sim, a loja diz': 'Compare com o preço à vista, e não com o anúncio.',
      },
    },
  ],
  fim: 'Dividir custa R$ 900, e à vista custa R$ 810. O juro existe, só não aparece no anúncio. Pergunte sempre o preço à vista.',
})

const aEntradaDoNotebook = avancar({
  nome: 'A entrada do notebook',
  fala: 'O notebook custa R$ 2.000 à vista. A prazo, são R$ 500 de entrada e 8 parcelas de R$ 200. Avance até o fim.',
  dica: 'A entrada já conta no total. Por isso ele começa em R$ 500.',
  periodo: 'Parcelas',
  um: 'a parcela',
  inicio: 500,
  conta: { tipo: 'soma', valor: 200 },
  rotulo: 'Total pago',
  max: 8,
  ate: 8,
  linha: { valor: 2000, nome: 'À vista: 2.000' },
  falta: 'O plano tem 8 parcelas. Avance até a última.',
  perguntas: [
    {
      texto: 'Quanto custa a mais a prazo?',
      opcoes: ['R$ 100', 'R$ 400', 'R$ 600'],
      certa: 0,
      dica: 'Compare o total, já com a entrada, com o preço à vista.',
      enganos: {
        'R$ 400': 'Você esqueceu a entrada: 8 × 200 é só uma parte do total.',
        'R$ 600': 'A entrada faz parte do pagamento. Ela não é um custo a mais.',
      },
      conta: (x) => x.periodo(8) - 2000,
    },
    {
      texto: 'Quanto dinheiro a loja emprestou de verdade?',
      opcoes: ['R$ 1.500', 'R$ 1.600', 'R$ 2.000'],
      certa: 0,
      dica: 'Tire do preço à vista o que você pagou na hora.',
      enganos: {
        'R$ 1.600': 'Isso é o que você devolve. Ela emprestou um pouco menos.',
        'R$ 2.000': 'Você já pagou uma parte na hora.',
      },
      conta: (x) => 2000 - x.periodo(0),
    },
  ],
  fim: 'O total é R$ 2.100: R$ 100 a mais, sobre R$ 1.500 emprestados. Uma entrada maior diminui o que a loja empresta e o juro que você paga.',
})

const aDividaQueCresce = avancar({
  nome: 'A dívida que cresce',
  fala: 'Uma conta de R$ 500 ficou no limite do banco, a 8% ao mês. Avance dois meses e compare com um empréstimo a 3%.',
  dica: 'O juro do segundo mês conta também sobre o juro do primeiro.',
  periodo: 'Meses',
  um: 'o mês',
  inicio: 500,
  conta: { tipo: 'juro', porcento: 8, composto: true },
  rotulo: 'Dívida',
  max: 6,
  ate: 2,
  falta: 'O pedido fala de 2 meses. Avance ou volte até lá.',
  perguntas: [
    {
      texto: 'Quanto de juro em 2 meses?',
      opcoes: ['R$ 80', 'R$ 83,20', 'R$ 583,20'],
      certa: 1,
      dica: 'Tire os R$ 500 do que a dívida virou.',
      enganos: {
        'R$ 80': 'Seria assim se o segundo mês contasse só sobre os R$ 500.',
        'R$ 583,20': 'Essa é a dívida inteira.',
      },
      conta: (x) => reais(Math.round(100 * (x.periodo(2, true) - 500)) / 100),
    },
    {
      texto: 'A 3% ao mês, a dívida seria R$ 530,45. Quanto você pagaria a menos?',
      opcoes: ['R$ 30,45', 'R$ 52,75', 'R$ 83,20'],
      certa: 1,
      dica: 'Compare as duas dívidas depois de 2 meses.',
      enganos: {
        'R$ 30,45': 'Esse é o juro do empréstimo a 3%.',
        'R$ 83,20': 'Esse é o juro do limite. O empréstimo também cobra um pouco.',
      },
      conta: (x) => reais(Math.round(100 * (x.periodo(2, true) - 500 * 1.03 ** 2)) / 100),
    },
  ],
  fim: 'A 8%, a dívida vai a R$ 583,20 em 2 meses. A 3%, a R$ 530,45. Trocar uma dívida cara por uma barata ajuda, se a cara for mesmo encerrada.',
})

const quitarAntes = avancar({
  nome: 'Quitar antes',
  fala: 'Faltam 5 parcelas de R$ 220. O banco propõe receber R$ 1.000 hoje e encerrar. Some o que falta e avalie a proposta.',
  dica: 'Quem paga antes tem direito a desconto dos juros que ainda não correram.',
  periodo: 'Parcelas',
  um: 'a parcela',
  inicio: 0,
  conta: { tipo: 'soma', valor: 220 },
  rotulo: 'Total que falta',
  max: 5,
  ate: 5,
  linha: { valor: 1000, nome: 'Hoje: 1.000' },
  falta: 'Faltam 5 parcelas. Avance até a última.',
  perguntas: [
    {
      texto: 'Quanto você deixa de pagar se quitar hoje?',
      opcoes: ['R$ 100', 'R$ 220', 'R$ 780'],
      certa: 0,
      dica: 'Compare o total que falta com a proposta do banco.',
      enganos: {
        'R$ 220': 'Esse é o valor de uma parcela.',
        'R$ 780': 'Você tirou uma parcela só da proposta. Some as 5 que faltam.',
      },
      conta: (x) => x.periodo(5) - 1000,
    },
    {
      texto: 'Você só tem R$ 1.200 guardados. O que pesar antes?',
      opcoes: [
        'Quitar deixa só R$ 200 para emergências',
        'Quitar é sempre melhor',
        'Quitar nunca vale a pena',
      ],
      certa: 0,
      dica: 'Se o carro quebrar amanhã, com que dinheiro você paga?',
      enganos: {
        'Quitar é sempre melhor': 'Sem reserva, um imprevisto pode virar outra dívida.',
        'Quitar nunca vale a pena': 'O desconto é real. O que falta olhar é a reserva.',
      },
      conta: () => `Quitar deixa só R$ ${1200 - 1000} para emergências`,
    },
  ],
  fim: 'Faltam R$ 1.100, e quitar custa R$ 1.000: R$ 100 de desconto. Mas a reserva cairia para R$ 200. Uma conta boa também olha o que sobra.',
})

const quantoCabeNoMes = tabela({
  nome: 'Quanto cabe no mês?',
  fala: 'A renda da casa é R$ 3.000, e a família combinou não passar de 30% em parcelas. Some as que já existem e veja quanto cabe.',
  dica: 'Primeiro ache o limite: 30% da renda. Depois, tire o que já está comprometido.',
  titulo: 'As parcelas do mês',
  colunas: ['Compra', 'Parcela'],
  linhas: [
    ['Moto', 420],
    ['Empréstimo', 280],
  ],
  comandos: ['soma', 'grafico'],
  usa: ['soma'],
  perguntas: [
    {
      texto: 'Quanto ainda cabe em parcelas?',
      opcoes: ['R$ 200', 'R$ 700', 'R$ 900'],
      certa: 0,
      dica: 'O limite é R$ 900. Quanto dele já está em uso?',
      enganos: {
        'R$ 700': 'Setecentos é o que já está comprometido.',
        'R$ 900': 'Novecentos é o limite inteiro.',
      },
      conta: (x) => 0.3 * 3000 - x.soma(),
    },
    {
      texto: 'A loja oferece 12 parcelas de R$ 250. O que fazer?',
      opcoes: [
        'Esperar, passa R$ 50 do limite',
        'Aceitar, 12 vezes é pouco',
        'Aceitar e atrasar a moto',
      ],
      certa: 0,
      dica: 'Compare a parcela nova com o que ainda cabe.',
      enganos: {
        'Aceitar, 12 vezes é pouco': 'Doze vezes é um ano inteiro com o mês apertado.',
        'Aceitar e atrasar a moto': 'O atraso tem multa e juro. A conta só cresce.',
      },
      conta: (x) => `Esperar, passa R$ ${250 - (0.3 * 3000 - x.soma())} do limite`,
    },
  ],
  fim: 'O limite é R$ 900 e já há R$ 700 em parcelas: cabem R$ 200. Um limite combinado antes ajuda a dizer não na hora da oferta.',
})

const aTarifaEscondida = carrinhos({
  nome: 'A tarifa escondida',
  fala: 'Dois empréstimos de R$ 1.000 por 4 meses, com juro simples. A cobra 2% ao mês e uma tarifa de R$ 120. B cobra 3% e nenhuma tarifa.',
  dica: 'O custo total junta juro e tarifas. A taxa menor pode esconder uma tarifa.',
  lojas: [
    [
      ['Empréstimo', 1000],
      ['Tarifa de abertura', 120],
      ['Juro de 4 meses', '8%'],
    ],
    [
      ['Empréstimo', 1000],
      ['Tarifa de abertura', 0],
      ['Juro de 4 meses', '12%'],
    ],
  ],
  perguntas: [
    {
      texto: 'Qual custa menos em 4 meses?',
      opcoes: ['B, R$ 80 a menos', 'A, porque a taxa é menor', 'Os dois custam igual'],
      certa: 0,
      dica: 'Compare os dois totais, com a tarifa.',
      enganos: {
        'A, porque a taxa é menor': 'A taxa é menor, mas a tarifa de R$ 120 entra na conta.',
        'Os dois custam igual': 'Os totais são 1.200 e 1.120.',
      },
      conta: (x) => `B, R$ ${x.carrinho(0) - x.carrinho(1)} a menos`,
    },
    {
      texto: 'Com que prazo os dois custariam igual?',
      opcoes: ['6 meses', '8 meses', '12 meses'],
      certa: 2,
      dica: 'Todo mês, B cobra R$ 10 a mais de juro. Quantos meses pagam a tarifa?',
      enganos: {
        '6 meses': 'Em 6 meses, A custaria 240, e B, 180.',
        '8 meses': 'Em 8 meses, A custaria 280, e B, 240.',
      },
      conta: () => `${120 / (30 - 20)} meses`,
    },
  ],
  fim: 'Em 4 meses, A devolve R$ 1.200 e B, R$ 1.120. Peça sempre o Custo Efetivo Total, o CET: ele junta juro, tarifa e seguro.',
})

const guardarOuFinanciar = avancar({
  nome: 'Guardar ou financiar?',
  fala: 'A moto custa R$ 12.000. Dá para guardar R$ 1.500 por mês ou financiar em 12 parcelas de R$ 1.250. Descubra em que mês dá para comprar à vista.',
  dica: 'Financiar entrega a moto hoje. Guardar entrega mais barato, depois.',
  periodo: 'Meses',
  um: 'o mês',
  inicio: 0,
  conta: { tipo: 'soma', valor: 1500 },
  rotulo: 'Guardado',
  max: 12,
  ate: 8,
  linha: { valor: 12000, nome: 'Moto: 12.000' },
  passo: [
    'Achar o mês',
    'Em Banco, avance os meses até o dinheiro chegar ao preço da moto.',
    'A linha do gráfico marca o preço.',
  ],
  falta: 'Procure o primeiro mês em que o dinheiro alcança o preço da moto.',
  perguntas: [
    {
      texto: 'Quanto a moto financiada custa a mais?',
      opcoes: ['R$ 1.250', 'R$ 3.000', 'R$ 15.000'],
      certa: 1,
      dica: 'Ache o total das 12 parcelas e compare com o preço.',
      enganos: {
        'R$ 1.250': 'Esse é o valor de uma parcela.',
        'R$ 15.000': 'Esse é o total financiado. A pergunta é a diferença.',
      },
      conta: () => 12 * 1250 - 12000,
    },
    {
      texto: 'Quando financiar pode compensar?',
      opcoes: [
        'Se a moto render mais de R$ 3.000 enquanto isso',
        'Sempre, porque ela chega hoje',
        'Se a parcela for pequena',
      ],
      certa: 0,
      dica: 'O que uma moto hoje pode trazer que uma moto daqui a 8 meses não traz?',
      enganos: {
        'Sempre, porque ela chega hoje': 'Chegar hoje custa R$ 3.000. Só vale se ela trouxer mais.',
        'Se a parcela for pequena': 'Parcela pequena costuma ser prazo maior, com mais juro.',
      },
      conta: () => `Se a moto render mais de R$ ${milhar(12 * 1250 - 12000)} enquanto isso`,
    },
  ],
  fim: 'Guardando, 8 meses. Financiando, R$ 15.000. Se a moto trabalha e paga os R$ 3.000, vale. Se é só pressa, fica cara.',
})

const parcelarEAplicar = carrinhos({
  nome: 'Parcelar e aplicar',
  fala: 'A compra custa R$ 1.200. Dá para pagar à vista com 5% de desconto ou em 4 vezes iguais, com o dinheiro rendendo R$ 18 enquanto isso.',
  dica: 'O que rende abate do preço. O desconto também.',
  lojas: [
    [
      ['Preço', 1200],
      ['Desconto à vista', '-5%'],
    ],
    [
      ['Quatro parcelas', 1200],
      ['Rendimento do dinheiro', -18],
    ],
  ],
  perguntas: [
    {
      texto: 'Qual sai melhor?',
      opcoes: ['À vista, R$ 42 a menos', 'Parcelar, porque rende', 'Dá no mesmo'],
      certa: 0,
      dica: 'Compare os dois totais.',
      enganos: {
        'Parcelar, porque rende': 'Rende R$ 18, e o desconto à vista é de R$ 60.',
        'Dá no mesmo': 'Os totais são 1.140 e 1.182.',
      },
      conta: (x) => `À vista, R$ ${x.carrinho(1) - x.carrinho(0)} a menos`,
    },
    {
      texto: 'Com que desconto à vista os dois empatam?',
      opcoes: ['1,5%', '3%', '18%'],
      certa: 0,
      dica: 'O desconto precisa valer os mesmos R$ 18. Que parte de 1.200 é isso?',
      enganos: {
        '3%': 'Três por cento são R$ 36, o dobro do rendimento.',
        '18%': 'Dezoito é o rendimento em reais.',
      },
      conta: (x) => `${virgula((100 * (1200 - x.carrinho(1))) / 1200)}%`,
    },
  ],
  fim: 'O desconto vale R$ 60, e aplicar rende R$ 18. À vista ganha. Sem desconto, parcelar sem juros e deixar o dinheiro rendendo seria melhor.',
})

/* ══ 3. Aplicar e resgatar ══ */

const aplicarEResgatar = momentos({
  nome: 'Aplicar e resgatar',
  fala: 'Siga o dinheiro de uma aplicação: o que saiu, o que rendeu e o que voltou. Descubra o resultado.',
  dica: 'O que sai do bolso tem sinal de menos. Junte os três momentos.',
  itens: [
    ['Aplicação', -500],
    ['Rendimento', 20],
    ['Resgate', 505],
  ],
  perguntas: [
    {
      texto: 'Quanto essa aplicação deixou de ganho?',
      opcoes: ['R$ 5', 'R$ 25', 'R$ 525'],
      certa: 1,
      dica: 'Some tudo o que voltou e tire o que saiu.',
      enganos: {
        'R$ 5': 'Cinco é só a diferença do resgate. O rendimento também entrou.',
        'R$ 525': 'Isso é tudo o que voltou. Falta tirar os R$ 500 que saíram.',
      },
      conta: (x) => x.caixa,
    },
    {
      texto: 'Quanto isso é do valor aplicado?',
      opcoes: ['2,5%', '5%', '25%'],
      certa: 1,
      dica: 'Compare o ganho com os R$ 500.',
      enganos: {
        '2,5%': 'Isso seria sobre R$ 1.000.',
        '25%': 'Vinte e cinco é o ganho em reais.',
      },
      conta: (x) => `${(100 * x.caixa) / -(x.momentos[0] ?? -1)}%`,
    },
  ],
  fim: 'Saíram 500, voltaram 20 e 505: R$ 25, ou 5%. Para saber se foi bom, falta perguntar em quanto tempo e com que risco.',
})

const aTaxaNoCaminho = momentos({
  nome: 'A taxa no caminho',
  fala: 'O fundo cobra uma taxa para guardar o dinheiro. Siga os três momentos e veja quanto dela sai do seu ganho.',
  dica: 'A taxa também sai do bolso. Ela tem sinal de menos.',
  itens: [
    ['Aplicação', -800],
    ['Taxa', -15],
    ['Resgate', 860],
  ],
  perguntas: [
    {
      texto: 'Qual foi o ganho, com a taxa?',
      opcoes: ['R$ 45', 'R$ 60', 'R$ 75'],
      certa: 0,
      dica: 'O que voltou, menos tudo o que saiu.',
      enganos: {
        'R$ 60': 'Esse seria o ganho sem a taxa.',
        'R$ 75': 'Você somou a taxa ao ganho. Ela sai.',
      },
      conta: (x) => x.caixa,
    },
    {
      texto: 'Que parte do ganho a taxa levou?',
      opcoes: ['Um quarto', 'Um terço', 'Quase nada'],
      certa: 0,
      dica: 'Sem a taxa, o ganho seria R$ 60. Quantas vezes 15 cabe em 60?',
      enganos: {
        'Um terço': 'Um terço de 60 seriam R$ 20.',
        'Quase nada': 'São R$ 15 de cada R$ 60. Compare com o ganho, e não com os 800.',
      },
    },
  ],
  fim: 'O ganho seria R$ 60, e a taxa levou R$ 15: um quarto dele. Perto de R$ 800, a taxa parece pequena. Compare com o que rende.',
})

const doisResgates = momentos({
  nome: 'Dois resgates',
  fala: 'Você aplicou R$ 600 e tirou o dinheiro em duas partes. Siga os três momentos e descubra o resultado.',
  dica: 'Depois do primeiro resgate, uma parte ainda está aplicada. Não é perda.',
  itens: [
    ['Aplicação', -600],
    ['Primeiro resgate', 250],
    ['Segundo resgate', 380],
  ],
  perguntas: [
    {
      texto: 'Qual foi o resultado?',
      opcoes: ['Ganho de R$ 30', 'Perda de R$ 220', 'Perda de R$ 350'],
      certa: 0,
      dica: 'Junte os dois resgates antes de comparar.',
      enganos: {
        'Perda de R$ 220': 'Você olhou só o segundo resgate.',
        'Perda de R$ 350': 'Você olhou só o primeiro. O resto ainda estava aplicado.',
      },
      conta: (x) => `Ganho de R$ ${x.caixa}`,
    },
    {
      texto: 'Depois do primeiro resgate, quanto do seu dinheiro ainda estava lá?',
      opcoes: ['R$ 250', 'R$ 350', 'R$ 600'],
      certa: 1,
      dica: 'Dos R$ 600, quanto já tinha voltado?',
      enganos: {
        'R$ 250': 'Esse é o que voltou.',
        'R$ 600': 'Uma parte já tinha voltado para você.',
      },
      conta: (x) => -((x.momentos[0] ?? 0) + (x.momentos[1] ?? 0)),
    },
  ],
  fim: 'Voltaram 250 e 380: R$ 630, um ganho de R$ 30. O resultado de uma aplicação só fecha quando tudo voltou.',
})

const taxaFixaOuQueMuda = edicoes({
  nome: 'Taxa fixa ou que muda?',
  fala: 'Você pôs dinheiro em um título prefixado. Leia as duas edições e compare com quem deixou na taxa que acompanha a Selic.',
  dica: 'No prefixado, a taxa é combinada no começo. Na outra, ela muda junto com a Selic.',
  edicoes: [
    ['No começo', 'Meta da Selic: 13% ao ano', 'Título prefixado oferece 12% ao ano, até o fim.'],
    [
      'Um ano depois',
      'Meta da Selic: 9% ao ano',
      'A meta caiu aos poucos. A média do ano foi 11%.',
    ],
  ],
  perguntas: [
    {
      texto: 'No ano, quem rendeu mais?',
      opcoes: [
        'O prefixado, 1 ponto a mais',
        'O da Selic, 1 ponto a mais',
        'O da Selic, porque começou em 13%',
      ],
      certa: 0,
      dica: 'Compare a taxa combinada com a média da Selic no ano.',
      enganos: {
        'O da Selic, 1 ponto a mais': 'A Selic estava acima só no começo. Depois ela caiu.',
        'O da Selic, porque começou em 13%': 'Ela não ficou em 13%. Leia a média do ano.',
      },
      conta: (x) => `O prefixado, ${x.preco(0) - (x.taxa(0) + x.taxa(1)) / 2} ponto a mais`,
    },
    {
      texto: 'E se a Selic tivesse subido?',
      opcoes: [
        'O prefixado renderia os mesmos 12%',
        'O prefixado subiria junto',
        'O prefixado perderia tudo',
      ],
      certa: 0,
      dica: 'O que quer dizer “combinada no começo”?',
      enganos: {
        'O prefixado subiria junto': 'Quem acompanha a Selic é o outro título.',
        'O prefixado perderia tudo': 'Quem espera até o fim recebe o combinado.',
      },
      conta: (x) => `O prefixado renderia os mesmos ${x.preco(0)}%`,
    },
  ],
  fim: 'O prefixado rendeu 12%, e o da Selic, cerca de 11%. Se a Selic subisse, seria o contrário. Ninguém sabe antes: por isso muita gente divide.',
})

const aReservaDeSeisMeses = avancar({
  nome: 'A reserva de seis meses',
  fala: 'A casa gasta R$ 2.200 por mês. A meta é ter seis meses guardados. Já há R$ 4.400, e entram R$ 1.100 por mês. Descubra quando chega.',
  dica: 'Ache a meta primeiro: seis meses de gasto.',
  periodo: 'Meses',
  um: 'o mês',
  inicio: 4400,
  conta: { tipo: 'soma', valor: 1100 },
  rotulo: 'Reserva',
  max: 12,
  ate: 8,
  linha: { valor: 13200, nome: 'Meta: 13.200' },
  passo: [
    'Achar o mês da meta',
    'Em Banco, avance os meses até a reserva chegar à meta.',
    'A linha do gráfico marca os seis meses de gasto.',
  ],
  falta: 'Procure o primeiro mês em que a reserva alcança a meta.',
  perguntas: [
    {
      texto: 'Hoje, por quantos meses a reserva paga a casa?',
      opcoes: ['2 meses', '4 meses', '6 meses'],
      certa: 0,
      dica: 'Divida os R$ 4.400 pelo gasto de um mês.',
      enganos: {
        '4 meses': 'Quatro meses de gasto são R$ 8.800.',
        '6 meses': 'Seis meses é a meta. Ainda não chegou.',
      },
      conta: (x) => `${x.periodo(0) / 2200} meses`,
    },
    {
      texto: 'Onde guardar essa reserva?',
      opcoes: [
        'Onde dá para tirar no mesmo dia',
        'Em ações, que podem render mais',
        'Em um título que só vence em 5 anos',
      ],
      certa: 0,
      dica: 'Emergência não avisa. O dinheiro precisa estar inteiro e à mão.',
      enganos: {
        'Em ações, que podem render mais': 'Podem render e podem cair bem na semana da emergência.',
        'Em um título que só vence em 5 anos': 'Para tirar antes, você poderia perder uma parte.',
      },
    },
  ],
  fim: 'A meta é R$ 13.200, e ela chega em 8 meses. Reserva serve para não virar dívida: segurança e saque rápido vêm antes do rendimento.',
})

const renderMaisQueAInflacao = tabela({
  nome: 'Render mais que os preços',
  fala: 'Seus R$ 2.000 viraram R$ 2.160. No mesmo ano, as compras de R$ 2.000 passaram a custar R$ 2.100. Descubra o ganho de verdade.',
  dica: 'Ganho de verdade é o que sobra depois de comprar as mesmas coisas.',
  titulo: 'Um ano depois',
  colunas: ['O quê', 'Antes', 'Depois'],
  linhas: [
    ['Dinheiro aplicado', 2000, 2160],
    ['As mesmas compras', 2000, 2100],
  ],
  coluna: 2,
  comandos: ['grafico'],
  usa: ['grafico'],
  perguntas: [
    {
      texto: 'Comprando as mesmas coisas, quanto sobra?',
      opcoes: ['R$ 60', 'R$ 100', 'R$ 160'],
      certa: 0,
      dica: 'Compare as duas linhas na coluna Depois.',
      enganos: {
        'R$ 100': 'Cem é o quanto as compras subiram.',
        'R$ 160': 'Esse é o rendimento, sem contar que os preços subiram.',
      },
      conta: (x) => x.celula(0, 1) - x.celula(1, 1),
    },
    {
      texto: 'E se os preços tivessem subido 8%?',
      opcoes: ['Daria para comprar o mesmo de antes', 'O ganho seria maior', 'O dinheiro sumiria'],
      certa: 0,
      dica: 'Quanto o seu dinheiro rendeu, em porcentagem?',
      enganos: {
        'O ganho seria maior': 'Preços mais altos comem o rendimento.',
        'O dinheiro sumiria': 'Ele continua lá, com o mesmo poder de compra.',
      },
      conta: (x) =>
        (100 * (x.celula(0, 1) - x.celula(0))) / x.celula(0) === 8
          ? 'Daria para comprar o mesmo de antes'
          : '',
    },
  ],
  fim: 'O dinheiro rendeu 8%, e os preços subiram 5%: sobram R$ 60. Se render menos que a inflação, o número cresce e a sacola diminui.',
})

const dividirORisco = momentos({
  nome: 'Dividir o risco',
  fala: 'Dos R$ 6.000, metade foi para um título seguro e metade para ações. As ações caíram 10%. Siga o dinheiro.',
  dica: 'Compare com o que aconteceria se tudo estivesse nas ações.',
  itens: [
    ['Aplicação', -6000],
    ['Título seguro', 3240],
    ['Ações', 2700],
  ],
  perguntas: [
    {
      texto: 'Qual foi o resultado?',
      opcoes: ['Perda de R$ 60', 'Perda de R$ 300', 'Ganho de R$ 240'],
      certa: 0,
      dica: 'Some o que voltou das duas partes e compare com R$ 6.000.',
      enganos: {
        'Perda de R$ 300': 'Isso foi só nas ações. O título rendeu.',
        'Ganho de R$ 240': 'Isso foi só no título. As ações caíram.',
      },
      conta: (x) => `Perda de R$ ${-x.caixa}`,
    },
    {
      texto: 'Com tudo nas ações, de quanto seria a perda?',
      opcoes: ['R$ 300', 'R$ 600', 'R$ 6.000'],
      certa: 1,
      dica: 'Ache 10% de tudo o que foi aplicado.',
      enganos: {
        'R$ 300': 'Isso é 10% da metade.',
        'R$ 6.000': 'As ações caíram 10%. Elas não sumiram.',
      },
      conta: (x) => -(x.momentos[0] ?? 0) / 10,
    },
  ],
  fim: 'Dividido, a perda foi de R$ 60. Tudo em ações, seria de R$ 600. Se elas subissem, dividir também diminuiria o ganho: é o preço da calma.',
})

const aPiramide = tabela({
  nome: 'A promessa da pirâmide',
  fala: 'Convidaram você para um negócio: cada pessoa traz outras 5 e ganha com a entrada delas. A cidade tem 20.000 pessoas. Faça a conta.',
  dica: 'Olhe de onde vem o dinheiro. Há um produto ou só gente nova entrando?',
  titulo: 'Gente nova em cada fase',
  colunas: ['Fase', 'Pessoas'],
  linhas: [
    ['1ª', 5],
    ['2ª', 25],
    ['3ª', 125],
    ['4ª', 625],
    ['5ª', 3125],
  ],
  comandos: ['grafico', 'soma'],
  usa: ['grafico'],
  perguntas: [
    {
      texto: 'Quantas pessoas novas a 6ª fase precisa?',
      opcoes: ['3.130', '6.250', '15.625'],
      certa: 2,
      dica: 'Cada pessoa da 5ª fase traz outras 5.',
      enganos: {
        '3.130': 'Você somou 5. Cada pessoa traz 5.',
        '6.250': 'Você dobrou. Cada pessoa traz 5.',
      },
      conta: (x) => milhar(x.celula(4) * 5),
    },
    {
      texto: 'O que acontece na 7ª fase?',
      opcoes: ['Falta gente na cidade', 'Todos ganham', 'O negócio fica estável'],
      certa: 0,
      dica: 'Multiplique por 5 mais uma vez e compare com 20.000.',
      enganos: {
        'Todos ganham': 'Quem entra por último paga e não acha ninguém para trazer.',
        'O negócio fica estável': 'Sem gente nova, não entra dinheiro. Ele para.',
      },
      conta: (x) => (x.celula(4) * 25 > 20000 ? 'Falta gente na cidade' : ''),
    },
  ],
  fim: 'A 7ª fase pediria 78.125 pessoas em uma cidade de 20.000. A conta sempre quebra, e a maioria fica no prejuízo. Pirâmide é crime.',
})

const sairAntesDoPrazo = momentos({
  nome: 'Sair antes do prazo',
  fala: 'O título era para dois anos, mas surgiu uma conta e você vendeu depois de um. Siga o dinheiro e veja o que a pressa custou.',
  dica: 'Antes do prazo, você vende pelo preço do dia. Ele pode ser menor.',
  itens: [
    ['Aplicação', -1000],
    ['Rendimento', 40],
    ['Venda antecipada', 950],
  ],
  perguntas: [
    {
      texto: 'Qual foi o resultado?',
      opcoes: ['Perda de R$ 10', 'Ganho de R$ 40', 'Perda de R$ 50'],
      certa: 0,
      dica: 'Some o rendimento e a venda. Depois, compare com R$ 1.000.',
      enganos: {
        'Ganho de R$ 40': 'O rendimento entrou, mas a venda saiu por menos.',
        'Perda de R$ 50': 'Essa é só a queda no preço. O rendimento diminuiu a perda.',
      },
      conta: (x) => `Perda de R$ ${-x.caixa}`,
    },
    {
      texto: 'O que perguntar antes de aplicar?',
      opcoes: [
        'Quando posso tirar sem perder?',
        'Quem mais aplicou?',
        'Qual é a cor do aplicativo?',
      ],
      certa: 0,
      dica: 'O que faltou saber antes de pôr esse dinheiro lá?',
      enganos: {
        'Quem mais aplicou?': 'O prazo de outra pessoa pode ser bem diferente do seu.',
        'Qual é a cor do aplicativo?': 'Isso não muda o que você recebe.',
      },
    },
  ],
  fim: 'Entraram 40 e 950, contra 1.000: perda de R$ 10. O título era bom, e o prazo não combinava com a vida. Prazo é parte da escolha.',
})

export const FINANCAS: [Parada, Parada, Parada] = [
  {
    nome: 'Entrega e cupom',
    sobre: 'Preço final, cupom, frete, taxas, imposto, margem e direito de desistir.',
    aprende: 'Comparar o que sai do bolso no fim, e não o preço da vitrine.',
    casa: 'Na próxima compra pela internet, anote o preço da vitrine e o preço final.',
    bncc: ['EM13MAT203', 'EM13MAT302', 'EM13MAT101'],
    niveis: [
      [entregaECupom, umPagamentoDeTreino, oFreteGratis],
      [aOrdemDoCupom, aMaquininha, oPlanoDeEntregas],
      [oImpostoPorDentro, aMargemDaCesta, desistirDaCompra],
    ],
  },
  {
    nome: 'À vista ou a prazo',
    sobre: 'Parcelas, entrada, juro composto, quitação, limite do mês e custo total.',
    aprende: 'Achar o custo de dividir um pagamento e decidir se vale para o seu caso.',
    casa: 'Pegue uma compra parcelada sua. Quanto ela custaria à vista?',
    bncc: ['EM13MAT303', 'EM13MAT304', 'EM13MAT203'],
    niveis: [
      [aVistaOuAPrazo, oDescontoAVista, aEntradaDoNotebook],
      [aDividaQueCresce, quitarAntes, quantoCabeNoMes],
      [aTarifaEscondida, guardarOuFinanciar, parcelarEAplicar],
    ],
  },
  {
    nome: 'Aplicar e resgatar',
    sobre: 'Resultado, taxa, reserva, inflação, risco, golpe e prazo de uma aplicação.',
    aprende: 'Seguir o dinheiro do começo ao fim e perguntar por taxa, prazo e risco.',
    casa: 'Quantos meses de gasto a sua reserva paga hoje?',
    bncc: ['EM13MAT303', 'EM13MAT104', 'EM13MAT106'],
    niveis: [
      [aplicarEResgatar, aTaxaNoCaminho, doisResgates],
      [taxaFixaOuQueMuda, aReservaDeSeisMeses, renderMaisQueAInflacao],
      [dividirORisco, aPiramide, sairAntesDoPrazo],
    ],
  },
]
