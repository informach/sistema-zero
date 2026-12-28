/** Educação financeira do Arquiteto (13 a 14 anos), no Festival da Praça: descontos, juros e mercado. */
import type { Contas, Parada } from '../../../../aulas-interativas-tecnico/computador/missao'
import {
  avancar,
  carrinhos,
  edicoes,
  momentos,
  pix,
  tabela,
} from '../../../../aulas-interativas-tecnico/computador/moldes'

/** A posição do menor total, entre as lojas de uma missão. */
const maisBarata = (x: Contas, lojas: number, quantidade?: number) => {
  const totais = Array.from({ length: lojas }, (_, i) => x.carrinho(i, quantidade))
  return totais.indexOf(Math.min(...totais))
}

/* ══ 1. Frete e cupom ══ */

const freteECupom = carrinhos({
  nome: 'O maior desconto ganha?',
  fala: 'Um desconto grande nem sempre dá o menor preço. Compare o que cada loja cobra no fim pela caixa de som.',
  dica: 'Quinze por cento é 10% mais metade disso. De R$ 180, são 18 mais 9.',
  loja: 'Loja',
  lojas: [
    [
      ['Caixa de som', 180],
      ['Cupom de 15%', '-15%'],
      ['Frete', 12],
    ],
    [
      ['Caixa de som', 170],
      ['Cupom', -10],
      ['Frete', 0],
    ],
  ],
  perguntas: [
    {
      texto: 'Onde o festival gasta menos?',
      opcoes: ['Na loja A', 'Na loja B', 'Dá no mesmo'],
      certa: 1,
      dica: 'Olhe a última linha das duas lojas, e não o tamanho do cupom.',
      enganos: {
        'Na loja A': 'O cupom de A é maior, mas o preço começa mais alto e tem frete.',
        'Dá no mesmo': 'Os totais ficaram perto, mas não são iguais. Leia os dois.',
      },
      conta: (x) => (maisBarata(x, 2) ? 'Na loja B' : 'Na loja A'),
    },
  ],
  fim: 'Em A: 180 − 27 + 12 = 165. Em B: 170 − 10 = 160. O cupom menor ganhou porque o preço inteiro conta.',
})

const oCacheDaBanda = pix({
  nome: 'O cachê da banda',
  fala: 'A banda Maré mandou a chave do Pix para receber R$ 320. Aparecem dois nomes. Confira antes de pagar.',
  dica: 'O nome na tela precisa ser o de quem vai receber. Na dúvida, pergunte à banda por outro caminho.',
  saldo: 900,
  valor: 320,
  contatos: [
    { nome: 'Banda Maré', detalhe: 'Contrato do sábado' },
    { nome: 'Maré Shows e Vendas', detalhe: 'Chave nova, sem contrato' },
  ],
  quem: [
    0,
    'Escolha para quem vai o Pix.',
    { '1': 'Essa chave é nova e não tem contrato. Procure o nome que está no combinado.' },
  ],
  perguntas: [
    {
      texto: 'O que conferir antes de confirmar?',
      opcoes: ['O nome e o valor', 'Só o valor', 'Nada, é rápido'],
      certa: 0,
      dica: 'O Pix sai na hora. O que você olhou para escolher o contato?',
      enganos: {
        'Só o valor': 'O valor certo na conta errada também se perde.',
        'Nada, é rápido': 'Por ser rápido, quase não dá para voltar atrás.',
      },
    },
    {
      texto: 'Quanto ficou na conta?',
      opcoes: ['R$ 320', 'R$ 580', 'R$ 620'],
      certa: 1,
      dica: 'O comprovante mostra o saldo antes e o saldo agora.',
      enganos: {
        'R$ 320': 'Trezentos e vinte foi o que saiu.',
        'R$ 620': 'Refaça a conta: 900 menos 300 é 600. Ainda faltam 20.',
      },
      conta: (x) => x.saldo - 320,
    },
  ],
  fim: 'O Pix foi para Banda Maré, a do contrato. Saíram R$ 320 dos R$ 900 e ficaram R$ 580.',
})

const cincoMicrofones = carrinhos({
  nome: 'Cinco microfones',
  fala: 'O festival precisa de 5 microfones. Uma loja dá desconto em tudo e a outra vende mais barato, mas cobra frete.',
  dica: 'O cupom conta sobre o preço dos cinco. O frete é cobrado uma vez só.',
  loja: 'Loja',
  lojas: [
    [
      ['Microfones', 48, 'vezes'],
      ['Cupom de 10%', '-10%'],
      ['Frete', 0],
    ],
    [
      ['Microfones', 42, 'vezes'],
      ['Frete', 15],
    ],
  ],
  quantidade: {
    nome: 'Microfones',
    max: 10,
    certa: 5,
    fala: 'Comece pela quantidade: 5 microfones.',
    dica: 'Use o mais. As contas das duas lojas mudam juntas.',
  },
  perguntas: [
    {
      texto: 'Quanto o festival economiza na loja mais barata?',
      opcoes: ['R$ 6', 'R$ 9', 'R$ 30'],
      certa: 1,
      dica: 'Compare os dois totais. A pergunta quer a diferença.',
      enganos: {
        'R$ 6': 'Seis é a diferença no preço de um microfone, sem cupom nem frete.',
        'R$ 30': 'Trinta é a diferença antes do cupom e do frete. Compare os totais.',
      },
      conta: (x) => Math.abs(x.carrinho(0, 5) - x.carrinho(1, 5)),
    },
  ],
  fim: 'Em A: 240 − 24 = 216. Em B: 210 + 15 = 225. A loja de preço mais alto saiu R$ 9 mais barata.',
})

const descontoEmCima = carrinhos({
  nome: 'Um desconto em cima do outro',
  fala: 'A loja A dá 20% e, no caixa, mais 10% sobre o que sobrou. A loja B dá 30% de uma vez. É a mesma coisa?',
  dica: 'O segundo desconto conta sobre o preço que já baixou.',
  loja: 'Loja',
  lojas: [
    [
      ['Refletor', 250],
      ['Desconto de 20%', '-20%'],
      ['Mais 10% de R$ 200', -20],
    ],
    [
      ['Refletor', 250],
      ['Desconto de 30%', '-30%'],
    ],
  ],
  perguntas: [
    {
      texto: 'Na loja A, qual foi o desconto ao todo?',
      opcoes: ['28%', '30%', '72%'],
      certa: 0,
      dica: 'Quantos reais saíram do preço? Que parte de R$ 250 é isso?',
      enganos: {
        '30%': 'Somar 20 com 10 não funciona: os 10% contaram sobre R$ 200, e não sobre 250.',
        '72%': 'Setenta e dois por cento é o que se paga. A pergunta quer o desconto.',
      },
      conta: (x) => `${(100 * (250 - x.carrinho(0))) / 250}%`,
    },
  ],
  fim: 'Em A, saíram 50 e depois 20: R$ 70 de R$ 250, ou 28%. Em B, 30% são R$ 75. Descontos seguidos não se somam.',
})

const quandoEmpata = carrinhos({
  nome: 'Quando dá empate?',
  fala: 'A van vai buscar a banda. A empresa A cobra R$ 35 por hora. A B cobra R$ 30 fixos e R$ 25 por hora. São 4 horas.',
  dica: 'A parte fixa é paga uma vez. A parte por hora cresce junto com o tempo.',
  loja: 'Loja',
  lojas: [
    [
      ['Van por hora', 35, 'vezes'],
      ['Taxa fixa', 0],
    ],
    [
      ['Van por hora', 25, 'vezes'],
      ['Taxa fixa', 30],
    ],
  ],
  quantidade: {
    nome: 'Horas',
    max: 8,
    certa: 4,
    fala: 'Comece pelo tempo: 4 horas de van.',
    dica: 'Use o mais até chegar a 4.',
  },
  perguntas: [
    {
      texto: 'Com 4 horas, quanto a empresa B sai mais barata?',
      opcoes: ['R$ 10', 'R$ 30', 'R$ 40'],
      certa: 0,
      dica: 'Compare os dois totais de agora.',
      enganos: {
        'R$ 30': 'Trinta é a taxa fixa de B. Ela já está dentro do total.',
        'R$ 40': 'Quarenta é a diferença sem contar a taxa fixa de B.',
      },
      conta: (x) => x.carrinho(0, 4) - x.carrinho(1, 4),
    },
    {
      texto: 'Em quantas horas as duas cobrariam igual?',
      opcoes: ['2 horas', '3 horas', '5 horas'],
      certa: 1,
      dica: 'A cada hora, A cobra R$ 10 a mais. Em quantas horas isso paga a taxa fixa de B?',
      enganos: {
        '2 horas': 'Com 2 horas, A cobra 70 e B, 80. Ainda não empatou.',
        '5 horas': 'Com 5 horas, B já está na frente. O empate veio antes.',
      },
      conta: (x) =>
        `${[1, 2, 3, 4, 5, 6, 7, 8].find((h) => x.carrinho(0, h) === x.carrinho(1, h))} horas`,
    },
  ],
  fim: 'Em 3 horas, as duas cobram R$ 105. Antes disso, A é melhor. Depois, B. A taxa fixa pesa menos quando o uso cresce.',
})

const aTaxaDoSite = carrinhos({
  nome: 'A taxa do site',
  fala: 'O ingresso custa R$ 45. No site há uma taxa de 10%. Na bilheteria não há taxa, mas a passagem custa R$ 12. São 2 ingressos.',
  dica: 'A taxa do site cresce com o número de ingressos. A passagem, não.',
  lojas: [
    [
      ['Ingressos no site', 45, 'vezes'],
      ['Taxa de 10%', '10%'],
    ],
    [
      ['Ingressos na porta', 45, 'vezes'],
      ['Passagem', 12],
    ],
  ],
  quantidade: {
    nome: 'Ingressos',
    max: 8,
    certa: 2,
    fala: 'Comece pela quantidade: 2 ingressos.',
    dica: 'Use o mais. A taxa do site muda junto.',
  },
  perguntas: [
    {
      texto: 'Com 2 ingressos, onde sai mais barato?',
      opcoes: ['No site, por R$ 99', 'Na bilheteria, por R$ 102', 'Dá no mesmo'],
      certa: 0,
      dica: 'O carrinho A é o site. O B é a bilheteria, com a passagem.',
      enganos: {
        'Na bilheteria, por R$ 102': 'A passagem custa mais que a taxa de 2 ingressos.',
        'Dá no mesmo': 'Leia os totais: há R$ 3 de diferença.',
      },
      conta: (x) =>
        maisBarata(x, 2, 2)
          ? `Na bilheteria, por R$ ${x.carrinho(1, 2)}`
          : `No site, por R$ ${x.carrinho(0, 2)}`,
    },
    {
      texto: 'E com 4 ingressos?',
      opcoes: ['O site continua melhor', 'A bilheteria sai R$ 6 mais barata', 'Dá no mesmo'],
      certa: 1,
      dica: 'Calcule a taxa de 4 ingressos e compare com a passagem.',
      enganos: {
        'O site continua melhor': 'A taxa dobra com 4 ingressos. A passagem continua R$ 12.',
        'Dá no mesmo': 'A taxa seria de R$ 18, e a passagem é de R$ 12.',
      },
      conta: (x) => `A bilheteria sai R$ ${x.carrinho(0, 4) - x.carrinho(1, 4)} mais barata`,
    },
  ],
  fim: 'Com 2, a taxa é R$ 9, menos que a passagem. Com 4, a taxa é R$ 18. Custo que cresce e custo fixo trocam de lugar.',
})

const tresPropostas = carrinhos({
  nome: 'Três propostas de luz',
  fala: 'Três empresas querem fazer a luz do palco. Cada uma cobra de um jeito. Descubra a proposta que custa menos.',
  dica: 'Calcule o desconto de cada uma sobre o preço dela, e não sobre o das outras.',
  loja: 'Loja',
  lojas: [
    [
      ['Luz do palco', 420],
      ['Desconto de 20%', '-20%'],
      ['Transporte', 24],
    ],
    [
      ['Luz do palco', 390],
      ['Desconto de 10%', '-10%'],
      ['Transporte', 0],
    ],
    [
      ['Luz do palco', 365],
      ['Cupom', -10],
      ['Transporte', 0],
    ],
  ],
  perguntas: [
    {
      texto: 'Que proposta custa menos?',
      opcoes: ['A', 'B', 'C'],
      certa: 1,
      dica: 'Leia os três totais. O preço de cima é só o começo.',
      enganos: {
        A: 'A tem o maior desconto e também o maior preço, mais o transporte.',
        C: 'C começa com o menor preço, mas o cupom dela é pequeno.',
      },
      conta: (x) => 'ABC'[maisBarata(x, 3)] ?? '',
    },
    {
      texto: 'Qual é a diferença entre a mais cara e a mais barata?',
      opcoes: ['R$ 4', 'R$ 9', 'R$ 55'],
      certa: 1,
      dica: 'Use os totais, e não os preços de cima.',
      enganos: {
        'R$ 4': 'Quatro é a diferença entre B e C. Procure a mais cara.',
        'R$ 55': 'Cinquenta e cinco compara os preços sem desconto nem transporte.',
      },
      conta: (x) => {
        const totais = [0, 1, 2].map((i) => x.carrinho(i))
        return Math.max(...totais) - Math.min(...totais)
      },
    },
  ],
  fim: 'A: 420 − 84 + 24 = 360. B: 390 − 39 = 351. C: 365 − 10 = 355. Vence quem cobra menos no fim, e não quem desconta mais.',
})

const subiuEBaixou = tabela({
  nome: 'Subiu 20%, baixou 20%',
  fala: 'O passe do festival custava R$ 150. Subiu 20% e, depois, baixou 20%. Passe os três preços e veja se ele voltou ao começo.',
  dica: 'Cada porcentagem conta sobre o preço daquele momento.',
  titulo: 'O preço do passe',
  colunas: ['Momento', 'Preço'],
  linhas: [
    ['No começo', 150],
    ['Subiu 20%', 180],
    ['Baixou 20%', 144],
  ],
  preencher: true,
  comandos: ['grafico'],
  usa: ['grafico'],
  perguntas: [
    {
      texto: 'Por que o preço não voltou para R$ 150?',
      opcoes: [
        'A baixa contou sobre R$ 180',
        'A loja errou a conta',
        'Vinte por cento é sempre R$ 30',
      ],
      certa: 0,
      dica: 'De quanto foi a subida, em reais? E a baixa?',
      enganos: {
        'A loja errou a conta': 'As duas contas estão certas. Elas usam preços diferentes.',
        'Vinte por cento é sempre R$ 30': 'De 150 são 30. De 180 já são 36.',
      },
      conta: (x) => `A baixa contou sobre R$ ${x.celula(1)}`,
    },
    {
      texto: 'No fim, o passe ficou quanto por cento mais barato que no começo?',
      opcoes: ['0%', '4%', '6%'],
      certa: 1,
      dica: 'Quantos reais ele está abaixo de 150? Que parte de 150 é isso?',
      enganos: {
        '0%': 'O preço final é R$ 144. Compare com o do começo.',
        '6%': 'Seis é a diferença em reais. Que parte de 150 ela é?',
      },
      conta: (x) => `${(100 * (x.celula(0) - x.celula(2))) / x.celula(0)}%`,
    },
  ],
  fim: 'Subiu R$ 30 e baixou R$ 36: foi de 150 para 144, 4% a menos. Também dá para ver em 1,2 × 0,8 = 0,96.',
})

const inteiraEMeia = tabela({
  nome: 'Inteira e meia',
  fala: 'Na bilheteria, a inteira custa R$ 30 e a meia, R$ 15. Veja quantas saíram e descubra o preço médio de um ingresso.',
  dica: 'O preço médio divide todo o dinheiro por todos os ingressos.',
  titulo: 'A bilheteria de sexta',
  colunas: ['Tipo', 'Vendidos', 'Preço'],
  linhas: [
    ['Inteira', 100, 30],
    ['Meia', 200, 15],
  ],
  comandos: ['grafico', 'soma'],
  usa: ['soma'],
  perguntas: [
    {
      texto: 'Quanto a bilheteria recebeu ao todo?',
      opcoes: ['R$ 4.500', 'R$ 6.000', 'R$ 9.000'],
      certa: 1,
      dica: 'Multiplique os vendidos pelo preço em cada linha. Depois, some.',
      enganos: {
        'R$ 4.500': 'Essa conta vende todos os ingressos como meia. Cem foram inteira.',
        'R$ 9.000': 'Essa conta vende todos os ingressos como inteira. Duzentos foram meia.',
      },
      conta: (x) => x.celula(0) * x.celula(0, 1) + x.celula(1) * x.celula(1, 1),
    },
    {
      texto: 'Qual foi o preço médio de um ingresso?',
      opcoes: ['R$ 20', 'R$ 22,50', 'R$ 45'],
      certa: 0,
      dica: 'Divida o que a bilheteria recebeu pelo número de ingressos.',
      enganos: {
        'R$ 22,50': 'Essa é a média entre 30 e 15. Saíram mais meias que inteiras.',
        'R$ 45': 'Quarenta e cinco soma os dois preços.',
      },
      conta: (x) => (x.celula(0) * x.celula(0, 1) + x.celula(1) * x.celula(1, 1)) / x.soma(),
    },
  ],
  fim: 'São 100 × 30 + 200 × 15 = R$ 6.000 em 300 ingressos: R$ 20 cada, em média. A meia puxou o preço para baixo.',
})

/* ══ 2. O juro do palco ══ */

const oJuroDoPalco = avancar({
  nome: 'O empréstimo do palco',
  fala: 'O festival pediu R$ 1.000 a juro simples de 2% ao mês. Veja quanto a dívida cresce em 6 meses.',
  dica: 'No juro simples, o aumento de cada mês é sempre igual.',
  periodo: 'Meses',
  um: 'o mês',
  inicio: 1000,
  conta: { tipo: 'juro', porcento: 2, composto: false },
  rotulo: 'Dívida',
  max: 12,
  ate: 6,
  falta: 'O pedido fala de 6 meses. Avance ou volte até lá.',
  perguntas: [
    {
      texto: 'Quanto de juro em 6 meses?',
      opcoes: ['R$ 20', 'R$ 120', 'R$ 1.120'],
      certa: 1,
      dica: 'Quanto a dívida cresceu desde o começo?',
      enganos: {
        'R$ 20': 'Vinte é o juro de um mês. São 6.',
        'R$ 1.120': 'Essa é a dívida inteira. O juro é só o que passou de R$ 1.000.',
      },
      conta: (x) => x.periodo(6) - x.periodo(0),
    },
  ],
  fim: 'Dois por cento de 1.000 são R$ 20 por mês. Em 6 meses, R$ 120. A dívida foi para R$ 1.120.',
})

const aVistaOuParcelado = avancar({
  nome: 'À vista ou parcelado?',
  fala: 'A mesa de som custa R$ 300 à vista ou 5 parcelas de R$ 66. Some as parcelas e descubra quanto se paga a mais.',
  dica: 'Parcela pequena esconde o total. Some todas antes de comparar.',
  periodo: 'Parcelas',
  um: 'a parcela',
  inicio: 0,
  conta: { tipo: 'soma', valor: 66 },
  rotulo: 'Já pago',
  max: 8,
  ate: 5,
  linha: { valor: 300, nome: 'À vista' },
  falta: 'São 5 parcelas. Avance ou volte até lá.',
  perguntas: [
    {
      texto: 'Quanto se paga a mais no parcelado?',
      opcoes: ['R$ 30', 'R$ 66', 'R$ 330'],
      certa: 0,
      dica: 'Compare o total das 5 parcelas com o preço à vista.',
      enganos: {
        'R$ 66': 'Sessenta e seis é uma parcela. Compare o total com R$ 300.',
        'R$ 330': 'Trezentos e trinta é tudo o que se paga. Quanto passa do preço à vista?',
      },
      conta: (x) => x.periodo(5) - 300,
    },
    {
      texto: 'Isso é quanto por cento do preço à vista?',
      opcoes: ['5%', '10%', '30%'],
      certa: 1,
      dica: 'Que parte de R$ 300 é o que se paga a mais?',
      enganos: {
        '5%': 'Cinco por cento de 300 são R$ 15. O acréscimo é o dobro.',
        '30%': 'Trinta é o valor em reais. Que parte de 300 ele é?',
      },
      conta: (x) => `${(100 * (x.periodo(5) - 300)) / 300}%`,
    },
  ],
  fim: 'Cinco parcelas de 66 dão R$ 330. São R$ 30 a mais, 10% do preço à vista. Esse é o custo de pagar depois.',
})

const deOndeVemOExtra = avancar({
  nome: 'De onde vem o extra?',
  fala: 'R$ 200 rendem 10% ao mês. Compare o juro simples com o composto no segundo mês e descubra de onde vem a diferença.',
  dica: 'O simples conta sempre sobre os R$ 200. O composto conta sobre o que já está lá.',
  periodo: 'Meses',
  um: 'o mês',
  inicio: 200,
  conta: { tipo: 'juro', porcento: 10, composto: true, comparar: true },
  rotulo: 'Valor',
  max: 6,
  ate: 2,
  app: 'Investimentos',
  falta: 'O pedido fala do segundo mês. Avance ou volte até lá.',
  perguntas: [
    {
      texto: 'Quanto o composto tem a mais no segundo mês?',
      opcoes: ['R$ 2', 'R$ 20', 'R$ 42'],
      certa: 0,
      dica: 'Compare os dois valores lado a lado.',
      enganos: {
        'R$ 20': 'Vinte é o juro do primeiro mês. A diferença entre as duas contas é menor.',
        'R$ 42': 'Quarenta e dois é tudo o que o composto rendeu. Compare com o simples.',
      },
      conta: (x) => x.periodo(2, true) - x.periodo(2, false),
    },
    {
      texto: 'De onde veio essa diferença?',
      opcoes: [
        'Do juro sobre o primeiro juro',
        'De uma taxa mais alta no segundo mês',
        'De um depósito novo',
      ],
      certa: 0,
      dica: 'Quanto é 10% dos R$ 20 que renderam no primeiro mês?',
      enganos: {
        'De uma taxa mais alta no segundo mês': 'A taxa foi de 10% nos dois meses.',
        'De um depósito novo': 'Ninguém pôs mais dinheiro. Só o juro ficou na conta.',
      },
    },
  ],
  fim: 'No 2º mês, o composto cobra 10% sobre 220, e não sobre 200. Os R$ 2 são o juro dos R$ 20 que ficaram lá.',
})

const quandoDobra = avancar({
  nome: 'Quando o dinheiro dobra?',
  fala: 'O fundo do festival tem R$ 500 e rende 20% ao ano, a juro simples. Avance até o ano em que ele chega ao dobro.',
  dica: 'Dobrar é ganhar mais uma vez o que se tinha no começo.',
  periodo: 'Anos',
  um: 'o ano',
  inicio: 500,
  conta: { tipo: 'juro', porcento: 20, composto: false },
  rotulo: 'Fundo',
  max: 10,
  ate: 5,
  linha: { valor: 1000, nome: 'O dobro' },
  app: 'Investimentos',
  passo: [
    'Avançar até o dobro',
    'Avance ano a ano e pare quando o fundo chegar ao dobro de R$ 500.',
    'A linha do gráfico marca o dobro. Pare assim que o valor encostar nela.',
  ],
  falta: 'O fundo precisa chegar exatamente ao dobro. Compare com a linha do gráfico.',
  enganos: { '4': 'No ano 4, o fundo tem R$ 900. Falta um pouco.' },
  perguntas: [
    {
      texto: 'E se o fundo rendesse 10% ao ano, em quantos anos dobraria?',
      opcoes: ['5 anos', '10 anos', '20 anos'],
      certa: 1,
      dica: 'Com 10%, quanto ele ganha por ano? Quantas vezes isso cabe em R$ 500?',
      enganos: {
        '5 anos': 'Cinco anos é com 20%. Com metade da taxa, o ganho por ano cai.',
        '20 anos': 'Com 10%, são R$ 50 por ano. Em 20 anos, ele triplicaria.',
      },
      conta: (x) => `${500 / ((x.periodo(1) - x.periodo(0)) / 2)} anos`,
    },
  ],
  fim: 'Com 20%, são R$ 100 por ano: dobra em 5 anos. Com 10%, R$ 50 por ano: 10 anos. Metade da taxa, o dobro do tempo.',
})

const oCompostoDobraAntes = avancar({
  nome: 'O composto dobra antes',
  fala: 'Agora os R$ 500 rendem 20% ao ano a juro composto. Avance até o primeiro ano em que ele passa do dobro.',
  dica: 'Cada ano, os 20% contam sobre um valor maior que o do ano anterior.',
  periodo: 'Anos',
  um: 'o ano',
  inicio: 500,
  conta: { tipo: 'juro', porcento: 20, composto: true, comparar: true },
  rotulo: 'Fundo',
  max: 8,
  ate: 4,
  linha: { valor: 1000, nome: 'O dobro' },
  app: 'Investimentos',
  passo: [
    'Passar do dobro',
    'Avance ano a ano e pare no primeiro em que o composto passa de R$ 1.000.',
    'Compare o valor do juro composto com R$ 1.000 a cada avanço.',
  ],
  falta: 'Procure o primeiro ano em que o composto passa de R$ 1.000.',
  enganos: {
    '3': 'No ano 3, o composto tem R$ 864. Ainda não passou de 1.000.',
    '5': 'No ano 5 ele já tinha passado. Volte um ano.',
  },
  perguntas: [
    {
      texto: 'Nesse ano, quanto o composto tem a mais que o simples?',
      opcoes: ['R$ 36,80', 'R$ 136,80', 'R$ 536,80'],
      certa: 1,
      dica: 'Leia os dois valores ao lado do gráfico.',
      enganos: {
        'R$ 36,80': 'Esse é o que passou de R$ 1.000. Compare com o juro simples.',
        'R$ 536,80': 'Esse é tudo o que o composto rendeu. Compare com o simples.',
      },
      conta: (x) => x.periodo(4, true) - x.periodo(4, false),
    },
  ],
  fim: 'No ano 4, o simples tem R$ 900 e o composto, R$ 1.036,80. O juro sobre juro adiantou o dobro em um ano.',
})

const oImpostoDoGanho = avancar({
  nome: 'O imposto é sobre o ganho',
  fala: 'O fundo aplicou R$ 1.000 a juro simples de 10% ao ano por 2 anos. Na saída, há 15% de imposto, só sobre o que rendeu.',
  dica: 'O dinheiro que já era seu não paga esse imposto. Só o rendimento paga.',
  periodo: 'Anos',
  um: 'o ano',
  inicio: 1000,
  conta: { tipo: 'juro', porcento: 10, composto: false },
  rotulo: 'Aplicação',
  max: 6,
  ate: 2,
  app: 'Investimentos',
  falta: 'A aplicação fica 2 anos. Avance ou volte até lá.',
  perguntas: [
    {
      texto: 'Quanto é o imposto?',
      opcoes: ['R$ 15', 'R$ 30', 'R$ 180'],
      certa: 1,
      dica: 'Quanto rendeu nos 2 anos? Ache 15% disso.',
      enganos: {
        'R$ 15': 'Quinze é a taxa. Ache 15% do que rendeu.',
        'R$ 180': 'Essa conta cobrou imposto sobre os R$ 1.200 inteiros.',
      },
      conta: (x) => 0.15 * (x.periodo(2) - x.periodo(0)),
    },
    {
      texto: 'Quanto o fundo recebe no fim?',
      opcoes: ['R$ 1.020', 'R$ 1.170', 'R$ 1.200'],
      certa: 1,
      dica: 'Tire o imposto do valor que está na aplicação.',
      enganos: {
        'R$ 1.020': 'Essa conta tirou 15% de tudo. O imposto é só sobre o ganho.',
        'R$ 1.200': 'Falta tirar o imposto.',
      },
      conta: (x) => x.periodo(2) - 0.15 * (x.periodo(2) - x.periodo(0)),
    },
  ],
  fim: 'Rendeu R$ 200. Quinze por cento disso são R$ 30 de imposto. O fundo recebe R$ 1.170.',
})

const queDividaPrimeiro = tabela({
  nome: 'Que dívida pagar primeiro?',
  fala: 'O festival tem três dívidas e só dá para pagar uma agora. Descubra qual delas cobra mais juro neste mês.',
  dica: 'O juro do mês é a taxa vezes o que se deve. Olhe as duas colunas.',
  titulo: 'As dívidas do festival',
  colunas: ['Dívida', 'Valor', 'Taxa ao mês'],
  linhas: [
    ['Cartão', 300, 12],
    ['Loja', 800, 3],
    ['Banco', 1000, 2],
  ],
  comandos: ['ordem', 'grafico'],
  usa: ['grafico'],
  perguntas: [
    {
      texto: 'Qual cobra mais juro neste mês?',
      opcoes: ['Cartão, R$ 36', 'Loja, R$ 24', 'Banco, R$ 20'],
      certa: 0,
      dica: 'Ache a porcentagem de cada valor: 12% de 300, 3% de 800, 2% de 1.000.',
      enganos: {
        'Loja, R$ 24': 'A loja cobra R$ 24. Uma dívida menor cobra mais, porque a taxa é alta.',
        'Banco, R$ 20': 'O banco tem a maior dívida e a menor taxa. Compare os juros.',
      },
      conta: (x) => {
        const juros = [0, 1, 2].map((i) => (x.celula(i) * x.celula(i, 1)) / 100)
        const i = juros.indexOf(Math.max(...juros))
        return `${['Cartão', 'Loja', 'Banco'][i]}, R$ ${juros[i]}`
      },
    },
  ],
  fim: 'O cartão deve menos, mas cobra R$ 36 no mês. Com o mesmo dinheiro, pagar a dívida de taxa mais alta corta mais juro.',
})

const queTaxaFoi = tabela({
  nome: 'Que taxa foi essa?',
  fala: 'O contrato mostra só o valor da dívida mês a mês. Passe os números, veja o gráfico e descubra a taxa.',
  dica: 'Veja quanto a dívida cresce de um mês para o outro. O aumento é sempre igual?',
  titulo: 'A dívida por mês',
  colunas: ['Mês', 'Dívida'],
  linhas: [
    ['Começo', 600],
    ['Mês 1', 618],
    ['Mês 2', 636],
    ['Mês 3', 654],
  ],
  preencher: true,
  comandos: ['grafico'],
  usa: ['grafico'],
  perguntas: [
    {
      texto: 'Qual é a taxa ao mês?',
      opcoes: ['3%', '9%', '18%'],
      certa: 0,
      dica: 'Quanto cresceu no mês 1? Que parte de R$ 600 é isso?',
      enganos: {
        '9%': 'Nove por cento é o aumento nos três meses juntos.',
        '18%': 'Dezoito é o aumento em reais. Que parte de 600 ele é?',
      },
      conta: (x) => `${(100 * (x.celula(1) - x.celula(0))) / x.celula(0)}%`,
    },
    {
      texto: 'O juro é simples ou composto?',
      opcoes: ['Simples: o aumento é igual', 'Composto: o aumento cresce', 'Não dá para saber'],
      certa: 0,
      dica: 'Compare o aumento do mês 1, do mês 2 e do mês 3.',
      enganos: {
        'Composto: o aumento cresce': 'O aumento foi de R$ 18 nos três meses. Ele não cresceu.',
        'Não dá para saber': 'Dá: compare os aumentos de cada mês.',
      },
    },
  ],
  fim: 'A dívida cresce R$ 18 por mês, sempre igual: juro simples. Dezoito de 600 são 3% ao mês.',
})

const entradaEParcelas = avancar({
  nome: 'Entrada e parcelas',
  fala: 'O som custa R$ 900. A loja aceita R$ 300 de entrada e 6 parcelas de R$ 110. Descubra o juro sobre o que ficou para depois.',
  dica: 'Quem dá entrada deve menos. O juro conta sobre o que faltou pagar.',
  periodo: 'Parcelas',
  um: 'a parcela',
  inicio: 300,
  conta: { tipo: 'soma', valor: 110 },
  rotulo: 'Já pago',
  max: 8,
  ate: 6,
  linha: { valor: 900, nome: 'À vista' },
  falta: 'São 6 parcelas depois da entrada. Avance ou volte até lá.',
  perguntas: [
    {
      texto: 'Quanto se paga a mais que à vista?',
      opcoes: ['R$ 60', 'R$ 360', 'R$ 660'],
      certa: 0,
      dica: 'Compare o total pago com o preço à vista.',
      enganos: {
        'R$ 360': 'Refaça: o total pago menos R$ 900.',
        'R$ 660': 'Seiscentos e sessenta são as 6 parcelas, sem comparar com o que faltava.',
      },
      conta: (x) => x.periodo(6) - 900,
    },
    {
      texto: 'Isso é quanto por cento do que ficou para depois?',
      opcoes: ['6%', '10%', '20%'],
      certa: 1,
      dica: 'Depois da entrada, quanto faltava pagar dos R$ 900?',
      enganos: {
        '6%': 'Quase 7% seria sobre os R$ 900. A entrada já tinha sido paga.',
        '20%': 'Vinte por cento seria sobre a entrada. O juro conta sobre o que faltou.',
      },
      conta: (x) => `${(100 * (x.periodo(6) - 900)) / (900 - x.periodo(0))}%`,
    },
  ],
  fim: 'São 300 + 6 × 110 = R$ 960: R$ 60 a mais. Sobre os R$ 600 que faltavam, o juro foi de 10%.',
})

/* ══ 3. Duas edições do jornal ══ */

const fatoOuConclusao = edicoes({
  nome: 'Fato ou conclusão?',
  fala: 'Leia as duas edições. Separe o que a notícia informa do que alguém concluiu a partir dela.',
  dica: 'A Selic é a taxa que serve de base para os juros do país. Fato dá para conferir; conclusão é palpite sobre o depois.',
  edicoes: [
    ['Ontem', 'Meta da Selic: 12% ao ano', 'Ingressos do festival sem reajuste.'],
    ['Hoje', 'Meta da Selic: 14% ao ano', 'Loja diz que vai aumentar tudo.'],
  ],
  perguntas: [
    {
      texto: 'O que é fato na edição de hoje?',
      opcoes: ['A meta subiu 2 pontos', 'Tudo vai aumentar', 'O ingresso já subiu'],
      certa: 0,
      dica: 'Procure o que dá para conferir comparando as duas manchetes.',
      enganos: {
        'Tudo vai aumentar':
          'Isso é o que a loja acha. Ela está falando do que ainda não aconteceu.',
        'O ingresso já subiu': 'Nenhuma das edições diz isso. Leia o texto de ontem.',
      },
      conta: (x) => `A meta subiu ${x.taxa(1) - x.taxa(0)} pontos`,
    },
  ],
  fim: 'A meta foi de 12% para 14%: 2 pontos percentuais. “Vai aumentar tudo” é a opinião de uma loja, e não um fato.',
})

const oPrecoNaoContaTudo = momentos({
  nome: 'O preço não conta tudo',
  fala: 'O festival comprou uma ação por R$ 120. Compare o que entrou e o que saiu. O preço sozinho conta a história toda?',
  itens: [
    ['Compra', -120],
    ['Dividendo', 9],
    ['Venda', 126],
  ],
  perguntas: [
    {
      texto: 'Quanto o caixa ganhou?',
      opcoes: ['R$ 6', 'R$ 15', 'R$ 135'],
      certa: 1,
      dica: 'Junte tudo o que entrou e tire o que saiu.',
      enganos: {
        'R$ 6': 'Seis é só a diferença de preço. O dividendo também entrou.',
        'R$ 135': 'Cento e trinta e cinco é tudo o que entrou. Falta tirar a compra.',
      },
      conta: (x) => x.caixa,
    },
  ],
  fim: 'Saíram 120. Entraram 9 e 126. O ganho foi de R$ 15: seis do preço e nove do dividendo.',
})

const oCacheCompraMenos = edicoes({
  nome: 'O cachê compra menos',
  fala: 'O cachê da banda aumentou, e a corda de violão também. Leia as edições e descubra se a banda ganhou ou perdeu.',
  dica: 'Pergunte quantas cordas o cachê compra em cada ano.',
  edicoes: [
    ['Ano passado', 'Cachê da banda: R$ 500', 'A corda de violão custa R$ 20.'],
    ['Este ano', 'Cachê da banda: R$ 550', 'A corda de violão custa R$ 25.'],
  ],
  perguntas: [
    {
      texto: 'Quantas cordas o cachê comprava antes, e quantas compra agora?',
      opcoes: ['Antes 25, agora 22', 'Antes 25, agora 27', 'Antes 20, agora 25'],
      certa: 0,
      dica: 'Em cada edição, divida o cachê pelo preço da corda.',
      enganos: {
        'Antes 25, agora 27': 'Essa conta usou o preço antigo. A corda agora custa R$ 25.',
        'Antes 20, agora 25': 'Vinte e vinte e cinco são os preços da corda.',
      },
      conta: (x) => `Antes ${x.taxa(0) / x.preco(0)}, agora ${x.taxa(1) / x.preco(1)}`,
    },
    {
      texto: 'O que aconteceu com o cachê?',
      opcoes: [
        'Subiu menos que o preço da corda',
        'Subiu mais que o preço da corda',
        'Ficou igual',
      ],
      certa: 0,
      dica: 'O cachê subiu 10%. E a corda?',
      enganos: {
        'Subiu mais que o preço da corda': 'A corda subiu R$ 5 sobre R$ 20, que é 25%.',
        'Ficou igual': 'Ele foi de 500 para 550. O que ele compra é que diminuiu.',
      },
    },
  ],
  fim: 'O cachê subiu 10% e a corda, 25%. Com mais reais na mão, a banda compra 3 cordas a menos. É a perda do poder de compra.',
})

const oJuroFicouCaro = edicoes({
  nome: 'O empréstimo ficou caro',
  fala: 'A Selic subiu, e o banco mudou o preço do empréstimo do festival. Compare as edições e calcule o aumento.',
  dica: 'A porcentagem do aumento conta sobre o valor antigo.',
  edicoes: [
    ['Mês passado', 'Meta da Selic: 10% ao ano', 'Pegar mil reais custa R$ 150 de juro no ano.'],
    ['Este mês', 'Meta da Selic: 13% ao ano', 'Pegar mil reais custa R$ 180 de juro no ano.'],
  ],
  perguntas: [
    {
      texto: 'O juro do empréstimo subiu quantos por cento?',
      opcoes: ['3%', '20%', '30%'],
      certa: 1,
      dica: 'Subiu quantos reais? Que parte de R$ 150 é isso?',
      enganos: {
        '3%': 'Três são os pontos que a Selic subiu. A pergunta é sobre os R$ 150.',
        '30%': 'Trinta é o aumento em reais. Que parte de 150 ele é?',
      },
      conta: (x) => `${(100 * (x.preco(1) - x.preco(0))) / x.preco(0)}%`,
    },
    {
      texto: 'Quando a Selic sobe, o que costuma acontecer?',
      opcoes: [
        'Pegar emprestado fica mais caro',
        'Pegar emprestado fica de graça',
        'O preço de tudo cai no mesmo dia',
      ],
      certa: 0,
      dica: 'Os bancos usam a Selic como base para os juros deles.',
      enganos: {
        'Pegar emprestado fica de graça': 'Foi o contrário: o juro foi de R$ 150 para R$ 180.',
        'O preço de tudo cai no mesmo dia':
          'A Selic age devagar sobre os preços, e nem todos mudam.',
      },
    },
  ],
  fim: 'O juro subiu R$ 30 sobre R$ 150: 20%. Com a Selic mais alta, os bancos costumam cobrar mais de quem pega emprestado.',
})

const duzentosEmCada = tabela({
  nome: 'Duzentos reais em cada',
  fala: 'O fundo pode pôr R$ 200 em uma destas ações. Veja o preço e o dividendo de cada uma e descubra qual paga mais no ano.',
  dica: 'Quantas ações dá para comprar com R$ 200? Cada uma paga o dividendo dela.',
  titulo: 'Preço e dividendo do ano',
  colunas: ['Ação', 'Preço', 'Dividendo'],
  linhas: [
    ['Palco', 50, 4],
    ['Luz', 20, 2],
    ['Som', 100, 6],
  ],
  coluna: 2,
  preencher: true,
  comandos: ['grafico', 'ordem'],
  usa: ['grafico'],
  perguntas: [
    {
      texto: 'Com R$ 200, qual paga mais dividendo no ano?',
      opcoes: ['Palco, R$ 16', 'Luz, R$ 20', 'Som, R$ 12'],
      certa: 1,
      dica: 'Divida 200 pelo preço. Depois, multiplique pelo dividendo.',
      enganos: {
        'Palco, R$ 16': 'Com 200, são 4 ações de Palco. Faça a conta de Luz.',
        'Som, R$ 12': 'Som paga mais por ação, mas só dá para comprar 2.',
      },
      conta: (x) => {
        const pagos = [0, 1, 2].map((i) => (200 / x.celula(i)) * x.celula(i, 1))
        const i = pagos.indexOf(Math.max(...pagos))
        return `${['Palco', 'Luz', 'Som'][i]}, R$ ${pagos[i]}`
      },
    },
  ],
  fim: 'Palco: 4 × 4 = 16. Luz: 10 × 2 = 20. Som: 2 × 6 = 12. O dividendo do ano passado não garante o do próximo.',
})

const oQueSobraDoGanho = momentos({
  nome: 'O que sobra do ganho',
  fala: 'O fundo comprou e vendeu uma ação. No caminho houve taxa, dividendo e imposto. Descubra quanto sobrou de verdade.',
  itens: [
    ['Compra', -300],
    ['Taxa da corretora', -5],
    ['Dividendo', 20],
    ['Venda', 330],
    ['Imposto', -6],
  ],
  perguntas: [
    {
      texto: 'Quanto sobrou para o fundo?',
      opcoes: ['R$ 30', 'R$ 39', 'R$ 50'],
      certa: 1,
      dica: 'Some o que entrou. Depois, some tudo o que saiu, até a taxa e o imposto.',
      enganos: {
        'R$ 30': 'Trinta é só a venda menos a compra. Faltam o dividendo, a taxa e o imposto.',
        'R$ 50': 'Cinquenta esquece a taxa e o imposto.',
      },
      conta: (x) => x.caixa,
    },
    {
      texto: 'Isso é quanto por cento do que foi investido na compra?',
      opcoes: ['10%', '13%', '39%'],
      certa: 1,
      dica: 'Que parte de R$ 300 sobrou? Pense em quanto é 1% de 300.',
      enganos: {
        '10%': 'Dez por cento de 300 são R$ 30. Sobrou mais que isso.',
        '39%': 'Trinta e nove é o valor em reais. Um por cento de 300 são R$ 3.',
      },
      conta: (x) => `${(100 * x.caixa) / -(x.momentos[0] ?? 1)}%`,
    },
  ],
  fim: 'Entraram 350 e saíram 311. Sobraram R$ 39, que são 13% de R$ 300. Taxa e imposto entram na conta de quem investe.',
})

const oGanhoDeVerdade = edicoes({
  nome: 'O ganho de verdade',
  fala: 'O fundo guardou R$ 1.000 e eles renderam. O preço do refletor também mudou. Descubra se o fundo ficou mais rico.',
  dica: 'O ganho de verdade desconta a subida dos preços. Compare o que o dinheiro compra.',
  edicoes: [
    ['Ano passado', 'O fundo tem R$ 1.000', 'Um refletor custa R$ 250.'],
    ['Este ano', 'O fundo tem R$ 1.100', 'Um refletor custa R$ 275.'],
  ],
  perguntas: [
    {
      texto: 'Quantos refletores o fundo comprava antes, e quantos compra agora?',
      opcoes: ['Antes 4, agora 4', 'Antes 4, agora 5', 'Antes 5, agora 4'],
      certa: 0,
      dica: 'Divida o dinheiro do fundo pelo preço do refletor, em cada edição.',
      enganos: {
        'Antes 4, agora 5': 'Cinco refletores custariam R$ 1.375 este ano.',
        'Antes 5, agora 4': 'No ano passado, 1.000 dividido por 250 dava outro número.',
      },
      conta: (x) => `Antes ${x.taxa(0) / x.preco(0)}, agora ${x.taxa(1) / x.preco(1)}`,
    },
    {
      texto: 'O fundo rendeu 10%. Qual foi o ganho de verdade?',
      opcoes: ['Nenhum: o preço também subiu 10%', 'R$ 100 a mais de compras', 'Perdeu metade'],
      certa: 0,
      dica: 'Quanto por cento o refletor subiu?',
      enganos: {
        'R$ 100 a mais de compras': 'Há R$ 100 a mais, mas cada refletor também custa mais.',
        'Perdeu metade': 'Ele compra os mesmos refletores de antes. Não perdeu nem ganhou.',
      },
      conta: (x) =>
        `Nenhum: o preço também subiu ${(100 * (x.preco(1) - x.preco(0))) / x.preco(0)}%`,
    },
  ],
  fim: 'O dinheiro subiu 10%, e o preço também. O fundo compra os mesmos 4 refletores: o ganho real foi zero.',
})

const oPrecoMedio = momentos({
  nome: 'O preço médio',
  fala: 'O fundo comprou 10 ações a R$ 30 e, depois, 5 ações a R$ 24. Vendeu as 15 por R$ 32 cada. Acompanhe o caixa.',
  dica: 'Preço médio é tudo o que se gastou dividido pelo número de ações.',
  itens: [
    ['Compra de 10', -300],
    ['Compra de 5', -120],
    ['Venda das 15', 480],
  ],
  perguntas: [
    {
      texto: 'Qual foi o preço médio de cada ação comprada?',
      opcoes: ['R$ 27', 'R$ 28', 'R$ 30'],
      certa: 1,
      dica: 'Quanto saiu do caixa nas duas compras? São 15 ações.',
      enganos: {
        'R$ 27': 'Vinte e sete é a média entre 30 e 24. Mas foram mais ações a R$ 30.',
        'R$ 30': 'Trinta é o preço da primeira compra. A segunda foi mais barata.',
      },
      conta: (x) => -((x.momentos[0] ?? 0) + (x.momentos[1] ?? 0)) / 15,
    },
    {
      texto: 'Quanto o fundo ganhou ao todo?',
      opcoes: ['R$ 30', 'R$ 60', 'R$ 180'],
      certa: 1,
      dica: 'O caixa mostra tudo o que entrou menos tudo o que saiu.',
      enganos: {
        'R$ 30': 'Trinta seria ganhar R$ 2 em cada ação. Compare 32 com o preço médio.',
        'R$ 180': 'Cento e oitenta desconta só a primeira compra.',
      },
      conta: (x) => x.caixa,
    },
  ],
  fim: 'Foram R$ 420 em 15 ações: R$ 28 cada, em média. Vendendo a 32, são R$ 4 de ganho em cada uma: R$ 60.',
})

const naoTudoNoMesmoLugar = tabela({
  nome: 'Não tudo no mesmo lugar',
  fala: 'O fundo tem três planos para R$ 1.000. A tabela mostra o ganho de cada um em um ano bom e em um ano ruim. Compare o risco.',
  dica: 'Risco é o quanto o resultado pode mudar. Veja a distância entre o ano bom e o ruim.',
  titulo: 'Ganho em reais em cada ano',
  colunas: ['Plano', 'Ano bom', 'Ano ruim'],
  linhas: [
    ['Tudo em uma ação', 300, -200],
    ['Dividir em quatro', 160, -40],
    ['Renda fixa', 100, 90],
  ],
  comandos: ['grafico', 'ordem'],
  usa: ['grafico'],
  perguntas: [
    {
      texto: 'Do ano bom para o ruim, quanto muda o plano de uma ação só?',
      opcoes: ['R$ 100', 'R$ 300', 'R$ 500'],
      certa: 2,
      dica: 'Vá do ganho de 300 até a perda de 200, passando pelo zero.',
      enganos: {
        'R$ 100': 'Trezentos menos duzentos esquece que o ano ruim é uma perda.',
        'R$ 300': 'Trezentos vai só até o zero. A perda também conta.',
      },
      conta: (x) => x.celula(0) - x.celula(0, 1),
    },
    {
      texto: 'O que dividir em quatro fez com o risco?',
      opcoes: ['Diminuiu: muda R$ 200', 'Aumentou: muda R$ 500', 'Sumiu: nunca perde'],
      certa: 0,
      dica: 'Ache a distância entre o ano bom e o ruim nessa linha.',
      enganos: {
        'Aumentou: muda R$ 500': 'Quinhentos é o plano de uma ação só. Olhe a segunda linha.',
        'Sumiu: nunca perde': 'No ano ruim, ele ainda perde R$ 40. O risco diminuiu, mas existe.',
      },
      conta: (x) => `Diminuiu: muda R$ ${x.celula(1) - x.celula(1, 1)}`,
    },
  ],
  fim: 'Uma ação só vai de +300 a −200. Dividindo, vai de +160 a −40. Dividir corta o ganho máximo e corta ainda mais a perda.',
})

export const FINANCAS: [Parada, Parada, Parada] = [
  {
    nome: 'Frete e cupom',
    sobre: 'Totais com cupom, frete, taxa fixa e taxa por unidade, e descontos um depois do outro.',
    aprende: 'Calcular o preço final, comparar propostas e descobrir quando uma passa a outra.',
    casa: 'Peguem uma compra de verdade com frete e cupom. Quanto do preço final não é o produto?',
    bncc: ['EF08MA04', 'EF08MA04', 'EF09MA05'],
    niveis: [
      [freteECupom, oCacheDaBanda, cincoMicrofones],
      [descontoEmCima, quandoEmpata, aTaxaDoSite],
      [tresPropostas, subiuEBaixou, inteiraEMeia],
    ],
  },
  {
    nome: 'O juro do palco',
    sobre: 'Juros simples e compostos em dívidas, parcelas e aplicações, com imposto e entrada.',
    aprende: 'Separar o juro do valor emprestado e prever quanto uma dívida ou aplicação cresce.',
    casa: 'Achem um anúncio com parcelas. Quanto dá a soma delas, comparada ao preço à vista?',
    bncc: ['EF08MA04', 'EF09MA05', 'EF09MA05'],
    niveis: [
      [oJuroDoPalco, aVistaOuParcelado, deOndeVemOExtra],
      [quandoDobra, oCompostoDobraAntes, oImpostoDoGanho],
      [queDividaPrimeiro, queTaxaFoi, entradaEParcelas],
    ],
  },
  {
    nome: 'Duas edições do jornal',
    sobre: 'Notícias de economia e investimentos: Selic, inflação, dividendo, imposto e risco.',
    aprende: 'Separar fato de conclusão e calcular o ganho que sobra depois de tudo.',
    casa: 'Leiam uma notícia sobre preços. O que nela é fato e o que é palpite de alguém?',
    bncc: ['EF08MA04', 'EF09MA05', 'EF09MA05'],
    niveis: [
      [fatoOuConclusao, oPrecoNaoContaTudo, oCacheCompraMenos],
      [oJuroFicouCaro, duzentosEmCada, oQueSobraDoGanho],
      [oGanhoDeVerdade, oPrecoMedio, naoTudoNoMesmoLugar],
    ],
  },
]
