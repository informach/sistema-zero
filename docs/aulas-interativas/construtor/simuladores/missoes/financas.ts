/** Educação financeira do Construtor (9 a 10 anos): comprar, guardar e acompanhar o mercado. */
import {
  type Missao,
  type Parada,
  type Pergunta,
  type Regra,
  reais,
} from '../../../../aulas-interativas-tecnico/computador/missao'

type Linha = [nome: string, valor: number, tipo?: 'vezes']

/* ══ 1. Compras na feira ══ */

export const carrinhos = (m: {
  nome: string
  fala: string
  lojas: Linha[][]
  /** Quantas caixas a compra tem. Sem isto, é uma só e a quantidade não aparece. */
  caixas?: { max: number; certo: number; passo: [titulo: string, fala: string, dica: string] }
  pergunta: Pergunta
  fim: string
}): Missao => {
  const nomes = m.lojas.map((_, i) => 'ABC'[i] ?? '')
  const totais = m.lojas.map((_, i) => `somou:${i}`)
  const dica = m.lojas.some((loja) => loja.some(([, valor]) => valor < 0))
    ? 'Some o frete ao preço e tire o desconto onde houver cupom.'
    : 'Some o frete ao preço de cada carrinho. Compare os totais.'
  return {
    nome: m.nome,
    fala: m.fala,
    dica,
    apps: 'Mercado, Calculadora',
    painel: {
      tipo: 'carrinhos',
      nome: 'Carrinho',
      lojas: m.lojas.map((linhas) => ({
        linhas: linhas.map(([nome, valor, tipo]) => ({
          nome,
          valor,
          ...(tipo ? { vezes: true } : {}),
        })),
      })),
      ...(m.caixas ? { quantidade: { nome: 'Caixas', max: m.caixas.max } } : {}),
    },
    passos: m.caixas
      ? [
          [
            m.caixas.passo[0],
            'Mercado',
            m.caixas.passo[1],
            m.caixas.passo[2],
            `quantidade + ${totais.join(' + ')}`,
          ],
          [
            'Responder',
            '',
            'Compare os dois totais e responda embaixo.',
            m.pergunta.dica,
            'respondeu',
          ],
        ]
      : [
          ...m.lojas.map(
            (_, i) =>
              [
                `Ver o total de ${nomes[i]}`,
                'Mercado',
                i
                  ? `Agora toque no carrinho ${nomes[i]} e compare os dois totais.`
                  : 'Toque no carrinho A para ver o total.',
                dica,
                totais.slice(0, i + 1).join(' + '),
              ] as [string, 'Mercado', string, string, string],
          ),
          [
            'Responder',
            '',
            'Compare os dois totais e responda embaixo.',
            m.pergunta.dica,
            'respondeu',
          ],
        ],
    faz: [
      ...(m.caixas ? [`quantidade ${m.caixas.certo}`] : []),
      ...m.lojas.map((_, i) => `produto ${i}`),
    ],
    confere: [
      ...(m.caixas
        ? [
            [
              'quantidade',
              String(m.caixas.certo),
              'A quantidade de caixas ainda não é a do pedido. Leia de novo quantas são.',
            ] as [string, string, string],
          ]
        : []),
      ...m.lojas.map(
        (_, i) =>
          [`somou:${i}`, 'sim', `Falta ver o total do carrinho ${nomes[i]}.`] as [
            string,
            string,
            string,
          ],
      ),
    ],
    perguntas: [m.pergunta],
    fim: m.fim,
  }
}

export const pix = (m: {
  nome: string
  fala: string
  saldo: number
  valor: number
  contatos: { nome: string; detalhe?: string }[]
  /** O passo de escrever o valor, quando o pedido não diz o número. */
  conta?: [fala: string, dica: string, falta: string, enganos: Record<string, string>]
  /** Para quem: a posição do contato certo. */
  quem?: [posicao: number, falta: string, enganos?: Record<string, string>]
  pergunta: Pergunta
  fim: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: 'Confira o nome e o valor antes de pagar. É dinheiro de treino.',
  apps: 'Banco, Calculadora',
  painel: { tipo: 'pix', saldo: m.saldo, contatos: m.contatos },
  passos: [
    [
      'Escrever o valor',
      'Banco',
      m.conta?.[0] ?? `Em Banco, escreva o valor do Pix: ${reais(m.valor)}.`,
      m.conta?.[1] ?? 'Toque no campo do valor e escreva só o número.',
      m.quem ? 'contato + pago' : 'pago',
    ],
    [
      'Conferir e pagar',
      'Banco',
      'Confira para quem vai e quanto é. Se estiver certo, pague.',
      'Depois de pagar, o comprovante mostra o saldo antes e o saldo agora.',
      'pix',
    ],
    ['Responder', '', 'Leia o comprovante e responda embaixo.', m.pergunta.dica, 'respondeu'],
  ],
  faz: [...(m.quem ? [`contato ${m.quem[0]}`] : []), `pago ${m.valor}`, `pix ${m.valor}`],
  confere: [
    ...(m.quem ? [['recebeu', String(m.quem[0]), m.quem[1], m.quem[2]] as Regra] : []),
    [
      'pix',
      String(m.valor),
      m.conta?.[2] ?? `O Pix precisa ser de ${reais(m.valor)}. Faça outro com o valor certo.`,
      m.conta?.[3] ?? {},
    ],
  ],
  perguntas: [m.pergunta],
  fim: m.fim,
})

const doisCarrinhos = carrinhos({
  nome: 'Dois carrinhos',
  fala: 'Compare o preço da caixa de lápis nos dois carrinhos. Inclua o frete antes de decidir.',
  lojas: [
    [
      ['Caixa de lápis', 10],
      ['Frete', 4],
    ],
    [
      ['Caixa de lápis', 13],
      ['Frete', 0],
    ],
  ],
  pergunta: {
    texto: 'Qual carrinho custa menos?',
    opcoes: ['Carrinho A', 'Carrinho B', 'Os dois custam igual'],
    certa: 1,
    dica: 'Some o frete ao preço da caixa em cada um.',
    enganos: {
      'Carrinho A': 'A caixa de A é mais barata, mas ela tem frete. Compare os totais.',
      'Os dois custam igual': 'Um total é 14 e o outro é 13. Veja qual é qual.',
    },
    conta: (x) => (x.carrinho(0) < x.carrinho(1) ? 'Carrinho A' : 'Carrinho B'),
  },
  fim: 'A caixa de A é mais barata, mas o frete leva o total a R$ 14. O carrinho B sai por R$ 13.',
})
const comDesconto = carrinhos({
  nome: 'O desconto engana?',
  fala: 'O carrinho B tem um cupom de R$ 5. O carrinho A não tem cupom, mas tem frete. Veja os dois totais.',
  lojas: [
    [
      ['Kit de tintas', 23],
      ['Frete', 5],
    ],
    [
      ['Kit de tintas', 36],
      ['Frete', 0],
      ['Cupom', -5],
    ],
  ],
  pergunta: {
    texto: 'Quanto a equipe economiza no mais barato?',
    opcoes: ['R$ 3', 'R$ 5', 'R$ 13'],
    certa: 0,
    dica: 'Compare os dois totais. Quanto falta de um para o outro?',
    enganos: {
      'R$ 5': 'Cinco é o valor do cupom, e também do frete. Compare os totais.',
      'R$ 13': 'Treze é a diferença só dos kits. Falta contar o frete e o cupom.',
    },
    conta: (x) => x.carrinho(1) - x.carrinho(0),
  },
  fim: 'A custa R$ 28 e B custa R$ 31, mesmo com cupom. O desconto só vale a pena quando o total fica menor.',
})
const pixDaFeira = pix({
  nome: 'O Pix da feira',
  fala: 'Simule um Pix de R$ 19 para a feira. Confira o saldo depois do pagamento.',
  saldo: 60,
  valor: 19,
  contatos: [{ nome: 'Feira da vila' }],
  pergunta: {
    texto: 'Quanto sobrou na conta?',
    opcoes: ['R$ 41', 'R$ 51', 'R$ 79'],
    certa: 0,
    dica: 'O Pix sai da conta. Quanto fica de 60 depois de tirar 19?',
    enganos: {
      'R$ 51': 'De 60, tire 20 e devolva 1. Confira com a Calculadora.',
      'R$ 79': 'Você juntou os dois. O Pix tira dinheiro da conta.',
    },
    conta: (x) => x.saldo - 19,
  },
  fim: 'De R$ 60 saíram R$ 19 e ficaram R$ 41. O comprovante mostra as duas pontas: antes e agora.',
})

const tresCaixas = carrinhos({
  nome: 'Três caixas',
  fala: 'A equipe precisa de 3 caixas de sementes. Ponha 3 caixas e compare os dois carrinhos.',
  lojas: [
    [
      ['Cada caixa', 11, 'vezes'],
      ['Frete', 5],
    ],
    [
      ['Cada caixa', 13, 'vezes'],
      ['Frete', 0],
    ],
  ],
  caixas: {
    max: 6,
    certo: 3,
    passo: [
      'Comparar com 3 caixas',
      'No Mercado, ponha 3 caixas. Depois, veja o total dos dois carrinhos.',
      'O frete é um só, não importa quantas caixas são.',
    ],
  },
  pergunta: {
    texto: 'Com 3 caixas, qual carrinho custa menos?',
    opcoes: ['Carrinho A', 'Carrinho B', 'Os dois custam igual'],
    certa: 0,
    dica: 'Confira se as 3 caixas estão no Mercado e leia os totais.',
    enganos: {
      'Carrinho B': 'Com 1 caixa, B custa menos. Com 3, olhe os totais de novo.',
      'Os dois custam igual': 'Os totais são parecidos, mas não iguais. Leia os dois.',
    },
    conta: (x) => (x.carrinho(0, 3) < x.carrinho(1, 3) ? 'Carrinho A' : 'Carrinho B'),
  },
  fim: 'Com 3 caixas, A dá R$ 38 e B dá R$ 39. O frete é pago uma vez só e pesa menos quando a compra cresce.',
})
const cupomOuFrete = carrinhos({
  nome: 'O cupom e o frete',
  fala: 'Os dois carrinhos têm o mesmo kit de jardim. Um dá cupom e o outro tem frete menor. Descubra a diferença entre os totais.',
  lojas: [
    [
      ['Kit de jardim', 48],
      ['Frete', 4],
      ['Cupom', -6],
    ],
    [
      ['Kit de jardim', 45],
      ['Frete', 3],
    ],
  ],
  pergunta: {
    texto: 'Qual é a melhor compra?',
    opcoes: ['A, por R$ 2 a menos', 'B, por R$ 3 a menos', 'B, por R$ 4 a menos'],
    certa: 0,
    dica: 'Em A, some o frete e tire o cupom. Em B, some o frete.',
    enganos: {
      'B, por R$ 3 a menos': 'Três é a diferença só dos kits. Conte o frete e o cupom também.',
      'B, por R$ 4 a menos': 'Você somou o frete, mas esqueceu de tirar o cupom de A.',
    },
    conta: (x) => (x.carrinho(1) - x.carrinho(0) === 2 ? 'A, por R$ 2 a menos' : ''),
  },
  fim: 'A dá 48 mais 4 menos 6: R$ 46. B dá 45 mais 3: R$ 48. O kit mais caro virou a compra mais barata.',
})
const somarEPagar = pix({
  nome: 'Somar antes de pagar',
  fala: 'A equipe comprou 2 caixas de R$ 14 e o frete custa R$ 6. Some tudo e faça um Pix só para a feira.',
  saldo: 70,
  valor: 34,
  contatos: [{ nome: 'Feira da vila' }],
  conta: [
    'São 2 caixas de R$ 14 e R$ 6 de frete. Some e escreva o valor do Pix.',
    'Primeiro as duas caixas. Depois, o frete. A Calculadora ajuda.',
    'O Pix ainda não paga a compra inteira. Some as duas caixas e o frete.',
    {
      20: 'Vinte paga uma caixa e o frete. A equipe comprou duas caixas.',
      28: 'Vinte e oito paga as caixas. Faltou o frete.',
      40: 'O frete é cobrado uma vez só, e não por caixa.',
    },
  ],
  pergunta: {
    texto: 'Quanto sobrou na conta?',
    opcoes: ['R$ 34', 'R$ 36', 'R$ 42'],
    certa: 1,
    dica: 'O comprovante mostra o saldo depois do pagamento.',
    enganos: {
      'R$ 34': 'Trinta e quatro foi o que saiu. A pergunta quer o que ficou.',
      'R$ 42': 'Assim faltou pagar o frete. Confira o valor do Pix.',
    },
    conta: (x) => x.saldo - (2 * 14 + 6),
  },
  fim: 'Duas caixas dão R$ 28. Com o frete, R$ 34. Dos R$ 70 sobraram R$ 36.',
})

const caixasECupom = carrinhos({
  nome: 'Quatro caixas e um cupom',
  fala: 'A escola quer 4 caixas de papel. Compare os carrinhos com 4 caixas, contando o frete e o cupom.',
  lojas: [
    [
      ['Cada caixa', 12, 'vezes'],
      ['Frete', 8],
      ['Cupom', -10],
    ],
    [
      ['Cada caixa', 11, 'vezes'],
      ['Frete', 4],
    ],
  ],
  caixas: {
    max: 8,
    certo: 4,
    passo: [
      'Comparar com 4 caixas',
      'No Mercado, ponha 4 caixas e veja o total dos dois carrinhos.',
      'Só o preço da caixa aumenta com a quantidade. O frete e o cupom ficam iguais.',
    ],
  },
  pergunta: {
    texto: 'Quanto a escola economiza no mais barato?',
    opcoes: ['R$ 2', 'R$ 4', 'R$ 10'],
    certa: 0,
    dica: 'Compare os dois totais com 4 caixas.',
    enganos: {
      'R$ 4': 'Quatro é a diferença só das caixas, ou só dos fretes. Compare os totais.',
      'R$ 10': 'Dez é o cupom. Ele entra na conta de A, mas não é a economia toda.',
    },
    conta: (x) => x.carrinho(1, 4) - x.carrinho(0, 4),
  },
  fim: 'A dá 48 mais 8 menos 10: R$ 46. B dá 44 mais 4: R$ 48. São R$ 2 a menos no carrinho A.',
})
const quandoVira = carrinhos({
  nome: 'Quando A passa a valer a pena',
  fala: 'O carrinho A tem frete, mas cada caixa é mais barata. Aumente as caixas até achar a primeira quantidade em que A custa menos que B.',
  lojas: [
    [
      ['Cada caixa', 9, 'vezes'],
      ['Frete', 10],
    ],
    [
      ['Cada caixa', 11, 'vezes'],
      ['Frete', 0],
    ],
  ],
  caixas: {
    max: 10,
    certo: 6,
    passo: [
      'Testar quantidades',
      'Veja os dois totais e vá aumentando as caixas, uma por uma. Pare na primeira em que A fica menor.',
      'Em cada caixa, A economiza 2 reais. Quantas caixas pagam o frete?',
    ],
  },
  pergunta: {
    texto: 'Com quantas caixas A começa a custar menos?',
    opcoes: ['2', '5', '6'],
    certa: 2,
    dica: 'Compare os totais com 5 caixas e depois com 6.',
    enganos: {
      '2': 'Dois é quanto A economiza por caixa. O frete ainda não está pago.',
      '5': 'Com 5 caixas os totais empatam. A pergunta quer A menor que B.',
    },
    conta: (x) => {
      let n = 1
      while (x.carrinho(0, n) >= x.carrinho(1, n)) n++
      return n
    },
  },
  fim: 'Com 5 caixas, os dois dão R$ 55. Com 6, A dá R$ 64 e B dá R$ 66. A partir daí, A vale a pena.',
})
if (quandoVira.confere)
  quandoVira.confere[0] = [
    'quantidade',
    '6',
    'Deixe no Mercado a primeira quantidade em que o total de A fica menor que o de B.',
    {
      5: 'Com 5 caixas os totais empatam. Tente mais uma.',
      7: 'Com 7, A já custa menos. Mas existe uma quantidade menor em que isso acontece?',
    },
  ]
const metadeDaConta = pix({
  nome: 'Metade para cada equipe',
  fala: 'Duas equipes dividem igualmente uma compra de R$ 58. Pague a parte da sua equipe para a banca da Rita.',
  saldo: 80,
  valor: 29,
  contatos: [
    { nome: 'Feira da vila', detalhe: 'Banca do João' },
    { nome: 'Feira da vila', detalhe: 'Banca da Rita' },
  ],
  quem: [
    1,
    'Falta pagar a banca da Rita.',
    { 0: 'O dinheiro foi para a outra banca. Faça outro Pix, agora para a banca da Rita.' },
  ],
  conta: [
    'Escolha a banca certa. Depois, escreva a metade de R$ 58.',
    'Os dois contatos têm o mesmo nome. Leia a linha de baixo.',
    'O Pix precisa ser a metade de R$ 58.',
    {
      58: 'Cinquenta e oito é a compra inteira. Cada equipe paga a metade.',
      24: 'Confira a metade: a de 50 é 25 e a de 8 é 4.',
    },
  ],
  pergunta: {
    texto: 'Quanto ficou na conta da sua equipe?',
    opcoes: ['R$ 22', 'R$ 29', 'R$ 51'],
    certa: 2,
    dica: 'Veja no comprovante o saldo depois do pagamento.',
    enganos: {
      'R$ 22': 'Vinte e dois é o que sobraria pagando a compra toda.',
      'R$ 29': 'Vinte e nove foi o que você pagou. E o que ficou?',
    },
    conta: (x) => x.saldo - 58 / 2,
  },
  fim: 'A metade de 58 é 29. De R$ 80, ficaram R$ 51. Dois contatos podem ter o mesmo nome: confira o detalhe.',
})

/* ══ 2. A meta da equipe ══ */

export const semanas = (m: {
  nome: string
  fala: string
  inicio: number
  valor: number
  /** Até onde a criança avança. */
  ate: number
  meta?: { valor: number; nome: string }
  passo: [titulo: string, fala: string, dica: string]
  falta: string
  pergunta: Pergunta
  fim: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: 'Avance uma semana de cada vez e leia o saldo.',
  apps: 'Banco, Calculadora',
  painel: {
    tipo: 'periodos',
    nome: 'Semanas',
    max: 8,
    inicio: m.inicio,
    conta: { tipo: 'soma', valor: m.valor },
    rotulo: 'Saldo',
    ...(m.meta ? { linha: m.meta } : {}),
  },
  passos: [
    [m.passo[0], 'Banco', m.passo[1], m.passo[2], m.meta ? 'periodos' : `periodos=${m.ate}`],
    ['Responder', '', 'Leia o saldo e responda embaixo.', m.pergunta.dica, 'respondeu'],
  ],
  faz: [`periodos ${m.ate}`],
  confere: [['periodos', String(m.ate), m.falta]],
  perguntas: [m.pergunta],
  fim: m.fim,
})
export const juros = (m: {
  nome: string
  fala: string
  inicio: number
  porcento: number
  ate: number
  comparar?: boolean
  pergunta: Pergunta
  fim: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: 'Juros são o dinheiro a mais. Eles contam sobre o valor que está na conta.',
  apps: 'Investimentos, Calculadora',
  painel: {
    tipo: 'periodos',
    nome: 'Períodos',
    max: 6,
    inicio: m.inicio,
    conta: {
      tipo: 'juro',
      porcento: m.porcento,
      composto: true,
      ...(m.comparar ? { comparar: true } : {}),
    },
    rotulo: 'Valor',
  },
  passos: [
    [
      m.ate > 1 ? `Avançar ${m.ate} períodos` : 'Avançar 1 período',
      'Investimentos',
      `Comece com ${reais(m.inicio)} e avance ${m.ate > 1 ? `${m.ate} períodos, um de cada vez` : '1 período'}. Veja o valor mudar.`,
      `A cada período entram ${m.porcento}% de juros. Dez por cento é uma parte de dez.`,
      `periodos=${m.ate}`,
    ],
    ['Responder', '', 'Leia o valor e responda embaixo.', m.pergunta.dica, 'respondeu'],
  ],
  faz: [`periodos ${m.ate}`],
  confere: [
    [
      'periodos',
      String(m.ate),
      m.ate > 1 ? `Avance até o período ${m.ate}.` : 'Avance 1 período e pare nele.',
    ],
  ],
  perguntas: [m.pergunta],
  fim: m.fim,
})

const tresSemanas = semanas({
  nome: 'Um pouco por semana',
  fala: 'A equipe já tem R$ 25 e guarda R$ 5 por semana. Avance 3 semanas e veja o saldo.',
  inicio: 25,
  valor: 5,
  ate: 3,
  passo: [
    'Avançar as semanas',
    'Em Banco, avance uma semana de cada vez até a semana 3.',
    'A cada semana entram mais 5 reais.',
  ],
  falta: 'Avance até a semana 3. Nem antes, nem depois.',
  pergunta: {
    texto: 'Quanto a equipe tem na semana 3?',
    opcoes: ['R$ 15', 'R$ 30', 'R$ 40'],
    certa: 2,
    dica: 'Junte o que a equipe já tinha com as três semanas.',
    enganos: {
      'R$ 15': 'Quinze é o que entrou nas três semanas. A equipe já tinha 25.',
      'R$ 30': 'Trinta é o saldo da semana 1. Avance até a 3.',
    },
    conta: (x) => x.periodo(3),
  },
  fim: 'Eram R$ 25. Entraram 5 mais 5 mais 5, que são R$ 15. O saldo chegou a R$ 40.',
})
const pagarAOficina = pix({
  nome: 'Pagar a oficina',
  fala: 'A equipe vai consertar a barraca. Simule um Pix de R$ 30 para a oficina e confira o saldo.',
  saldo: 80,
  valor: 30,
  contatos: [{ nome: 'Oficina da vila' }],
  pergunta: {
    texto: 'O saldo dá para outro conserto igual?',
    opcoes: ['Dá, e ainda sobram R$ 20', 'Dá certinho', 'Não dá'],
    certa: 0,
    dica: 'Veja quanto ficou na conta e tire mais 30.',
    enganos: {
      'Dá certinho': 'Ficaram 50 na conta. Quanto sobra depois de mais 30?',
      'Não dá': 'Leia o saldo no comprovante. Ele é maior que 30?',
    },
    conta: (x) => (x.saldo - 30 - 30 === 20 ? 'Dá, e ainda sobram R$ 20' : ''),
  },
  fim: 'De R$ 80 ficaram R$ 50. Outro conserto de R$ 30 ainda deixaria R$ 20 na conta.',
})
const primeiroJuro = juros({
  nome: 'Dez por cento',
  fala: 'Um investimento de treino começa com R$ 200 e rende 10% por período. Avance 1 período e veja quanto entrou.',
  inicio: 200,
  porcento: 10,
  ate: 1,
  pergunta: {
    texto: 'Quanto entrou de juros?',
    opcoes: ['R$ 10', 'R$ 20', 'R$ 220'],
    certa: 1,
    dica: 'Compare o valor de agora com os 200 do começo.',
    enganos: {
      'R$ 10': 'Dez é a porcentagem. Ela é uma parte de dez dos 200.',
      'R$ 220': 'Duzentos e vinte é o valor todo. Quanto entrou além dos 200?',
    },
    conta: (x) => x.periodo(1) - x.periodo(0),
  },
  fim: 'Dez por cento é uma parte de dez. A décima parte de R$ 200 são R$ 20: esse é o juro.',
})

const chegarAMeta = semanas({
  nome: 'Em que semana chega?',
  fala: 'A equipe tem R$ 30 e guarda R$ 12 por semana. A meta é R$ 90. Avance até o saldo alcançar a meta.',
  inicio: 30,
  valor: 12,
  ate: 5,
  meta: { valor: 90, nome: 'Meta' },
  passo: [
    'Avançar até a meta',
    'Avance uma semana de cada vez. Pare quando o saldo chegar à linha da meta.',
    'Faltam 60 reais. Quantas vezes o 12 cabe em 60?',
  ],
  falta:
    'O saldo ainda não está na meta de R$ 90, ou já passou dela. Procure a primeira semana que chega lá.',
  pergunta: {
    texto: 'Em que semana a equipe chega à meta?',
    opcoes: ['4', '5', '8'],
    certa: 1,
    dica: 'Procure a primeira semana em que o saldo é 90.',
    enganos: {
      '4': 'Na semana 4 o saldo é R$ 78. Ainda faltam 12.',
      '8': 'Noventa dividido por 12 dá mais de 7, mas a equipe já começou com 30.',
    },
    conta: (x) => {
      let n = 0
      while (x.periodo(n) < 90) n++
      return n
    },
  },
  fim: 'Faltavam R$ 60, e 5 semanas de R$ 12 dão 60. Quem começa com dinheiro guardado chega antes.',
})
const oGastoFixo = semanas({
  nome: 'O gasto de toda semana',
  fala: 'A equipe tem R$ 90 e gasta R$ 8 de lanche por semana. Avance 4 semanas e veja quanto sobra.',
  inicio: 90,
  valor: -8,
  ate: 4,
  passo: [
    'Avançar as semanas',
    'Avance até a semana 4. Repare: agora o saldo diminui.',
    'A cada semana saem 8 reais.',
  ],
  falta: 'Avance até a semana 4 e leia o saldo.',
  pergunta: {
    texto: 'A barraca nova custa R$ 60. Dá para comprar na semana 4?',
    opcoes: ['Dá, e sobram R$ 2', 'Faltam R$ 2', 'Faltam R$ 28'],
    certa: 1,
    dica: 'Compare o saldo da semana 4 com 60.',
    enganos: {
      'Dá, e sobram R$ 2': 'O saldo é 58, e a barraca custa 60. Qual é maior?',
      'Faltam R$ 28': 'Confira o saldo: de 90 saem 4 vezes 8.',
    },
    conta: (x) => (60 - x.periodo(4) === 2 ? 'Faltam R$ 2' : ''),
  },
  fim: 'Quatro semanas de R$ 8 levam R$ 32. De 90 ficam 58, e faltam 2 para a barraca.',
})
const jurosDoSegundo = juros({
  nome: 'O segundo período',
  fala: 'Agora são R$ 300, com 10% por período. Avance 2 períodos e compare quanto entrou em cada um.',
  inicio: 300,
  porcento: 10,
  ate: 2,
  pergunta: {
    texto: 'O segundo período rendeu quanto a mais que o primeiro?',
    opcoes: ['R$ 3', 'R$ 33', 'Renderam igual'],
    certa: 0,
    dica: 'De 300 foi para 330. De 330 foi para quanto?',
    enganos: {
      'R$ 33': 'Trinta e três é o que o segundo rendeu. Compare com o primeiro.',
      'Renderam igual': 'No segundo período, os 10% contam sobre 330, e não sobre 300.',
    },
    conta: (x) => Math.round(x.periodo(2) - x.periodo(1) - (x.periodo(1) - x.periodo(0))),
  },
  fim: 'O primeiro rendeu R$ 30 e o segundo, R$ 33. Os R$ 3 a mais são juros sobre os primeiros juros.',
})

const umaSemanaSem = semanas({
  nome: 'Uma semana sem guardar',
  fala: 'A equipe tem R$ 45, guarda R$ 15 por semana e quer chegar a R$ 120. Avance até a meta. Depois, pense: e se na semana 2 ninguém guardar nada?',
  inicio: 45,
  valor: 15,
  ate: 5,
  meta: { valor: 120, nome: 'Meta' },
  passo: [
    'Avançar até a meta',
    'Primeiro, descubra em que semana a equipe chega guardando sempre.',
    'Faltam 75 reais. Conte de 15 em 15.',
  ],
  falta: 'Pare na primeira semana em que o saldo chega a R$ 120.',
  pergunta: {
    texto: 'Se pularem a semana 2, em que semana chegam à meta?',
    opcoes: ['5', '6', '7'],
    certa: 1,
    dica: 'São necessárias as mesmas vezes de guardar. Só que uma delas atrasa.',
    enganos: {
      '5': 'Cinco é guardando toda semana. Uma ficou sem depósito.',
      '7': 'Só uma semana ficou sem guardar. Quanto a data anda por causa dela?',
    },
    conta: (x) => {
      let n = 0
      while (x.periodo(n) < 120) n++
      return n + 1
    },
  },
  fim: 'São 5 vezes de R$ 15 para juntar R$ 75. Pulando uma semana, a quinta vez cai na semana 6.',
})
const pagarESobrar = pix({
  nome: 'Sobra para o museu?',
  fala: 'A guia vai receber num Pix só: R$ 85 do ônibus e R$ 12 do lanche. Depois, veja se o saldo paga a entrada do museu, de R$ 25.',
  saldo: 120,
  valor: 97,
  contatos: [{ nome: 'Marta', detalhe: 'Guia do passeio' }],
  conta: [
    'Junte o ônibus e o lanche. Escreva o valor do Pix para a guia.',
    'São 85 mais 12. A entrada do museu não entra neste Pix.',
    'O Pix da guia paga o ônibus e o lanche: some os dois.',
    {
      85: 'Esse valor paga só o ônibus. Faltou o lanche.',
      110: 'A entrada do museu não vai neste Pix. Some o ônibus e o lanche.',
      122: 'Você juntou a entrada do museu. A guia recebe só o ônibus e o lanche.',
    },
  ],
  pergunta: {
    texto: 'O que sobrou paga a entrada do museu?',
    opcoes: ['Paga, e sobram R$ 2', 'Paga certinho', 'Não, faltam R$ 2'],
    certa: 2,
    dica: 'Compare o saldo do comprovante com 25.',
    enganos: {
      'Paga, e sobram R$ 2': 'O saldo é 23, e a entrada custa 25. Qual é maior?',
      'Paga certinho': 'Leia o saldo no comprovante e compare com 25.',
    },
    conta: (x) => (25 - (x.saldo - 97) === 2 ? 'Não, faltam R$ 2' : ''),
  },
  fim: 'O Pix foi de R$ 97 e sobraram R$ 23. Para a entrada de R$ 25, faltam R$ 2. Vale somar tudo antes de pagar.',
})
const simplesOuComposto = juros({
  nome: 'Dois jeitos de render',
  fala: 'R$ 100 rendem 10% por período de dois jeitos. No simples, os juros são sempre sobre R$ 100. No composto, são sobre o valor de agora. Avance 3 períodos.',
  inicio: 100,
  porcento: 10,
  ate: 3,
  comparar: true,
  pergunta: {
    texto: 'No período 3, qual é a diferença entre os dois?',
    opcoes: ['Nenhuma', 'R$ 3,10', 'R$ 33,10'],
    certa: 1,
    dica: 'Leia os dois valores do período 3 e veja quanto falta de um para o outro.',
    enganos: {
      Nenhuma: 'No período 1 eles são iguais. No período 3, já se separaram.',
      'R$ 33,10': 'Isso é tudo o que o composto rendeu. Compare um com o outro.',
    },
    conta: (x) => x.periodo(3, true) - x.periodo(3, false),
  },
  fim: 'O simples chega a R$ 130 e o composto, a R$ 133,10. A cada período, a distância entre eles aumenta.',
})

/* ══ 3. Acompanhe o mercado ══ */

export const jornal = (m: {
  nome: string
  fala: string
  edicoes: [nome: string, manchete: string, texto: string][]
  perguntas: Pergunta[]
  fim: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: 'Compare a mesma informação nas edições. Taxa se compara com taxa.',
  apps: 'Jornal, Calculadora',
  painel: {
    tipo: 'jornal',
    edicoes: m.edicoes.map(([nome, manchete, texto]) => ({ nome, manchete, texto })),
  },
  passos: [
    ...m.edicoes.map(
      ([nome], i) =>
        [
          `Ler ${nome.toLowerCase()}`,
          'Jornal',
          i
            ? `Agora leia a edição de ${nome.toLowerCase()}.`
            : `Abra a edição de ${nome.toLowerCase()} e leia a taxa.`,
          'Leia a manchete e o texto. Os números estão nos dois.',
          m.edicoes
            .slice(0, i + 1)
            .map((_, n) => `linha:${n}`)
            .join(' + '),
        ] as [string, 'Jornal', string, string, string],
    ),
    [
      'Responder',
      '',
      m.perguntas.length > 1
        ? 'Responda às duas perguntas, uma de cada vez.'
        : 'Compare as edições e responda embaixo.',
      m.perguntas[0]?.dica ?? '',
      'respondeu',
    ],
  ],
  faz: m.edicoes.map((_, i) => `linha ${i}`),
  confere: [
    ...m.edicoes.map(
      ([nome], i) =>
        [`linha:${i}`, 'sim', `Falta ler a edição de ${nome.toLowerCase()}.`] as [
          string,
          string,
          string,
        ],
    ),
    ['linha', String(m.edicoes.length - 1), 'Deixe aberta a edição mais recente.'],
  ],
  perguntas: m.perguntas,
  fim: m.fim,
})
export const acao = (m: {
  nome: string
  fala: string
  itens: [nome: string, valor: number][]
  pergunta: Pergunta
  fim: string
}): Missao => ({
  nome: m.nome,
  fala: m.fala,
  dica: 'Dinheiro que sai conta para baixo. Dinheiro que entra conta para cima.',
  apps: 'Investimentos, Calculadora',
  painel: { tipo: 'momentos', itens: m.itens.map(([nome, valor]) => ({ nome, valor })) },
  passos: [
    ...m.itens.map(
      ([nome, valor], i) =>
        [
          nome,
          'Investimentos',
          valor < 0
            ? `Toque em ${nome}. Saem ${reais(-valor)} do caixa.`
            : `Toque em ${nome}. Entram ${reais(valor)} no caixa.`,
          'Os momentos seguem a ordem em que aconteceram.',
          m.itens
            .slice(0, i + 1)
            .map((_, n) => `mes:${n + 1}`)
            .join(' + '),
        ] as [string, 'Investimentos', string, string, string],
    ),
    ['Responder', '', 'O caixa está completo. Responda embaixo.', m.pergunta.dica, 'respondeu'],
  ],
  faz: m.itens.map((_, i) => `mes ${i + 1}`),
  confere: [
    ...m.itens.map(
      ([nome], i) =>
        [`mes:${i + 1}`, 'sim', `Falta abrir o momento ${nome}.`] as [string, string, string],
    ),
    [
      'mes',
      String(m.itens.length),
      `Termine no último momento, ${m.itens.at(-1)?.[0].toLowerCase()}, para ver o resultado.`,
    ],
  ],
  perguntas: [m.pergunta],
  fim: m.fim,
})

const aTaxaSubiu = jornal({
  nome: 'A taxa no jornal',
  fala: 'Compare as duas edições e deixe aberta a mais recente. Quanto subiu a taxa?',
  edicoes: [
    ['Ontem', 'Taxa anual de 6%', 'O pão continua a R$ 2 na padaria da vila.'],
    ['Hoje', 'Taxa anual de 8%', 'O pão continua a R$ 2 na padaria da vila.'],
  ],
  perguntas: [
    {
      texto: 'Quanto subiu a taxa?',
      opcoes: ['2 pontos percentuais', 'R$ 2', '8 pontos percentuais'],
      certa: 0,
      dica: 'Vá de 6% até 8%. A diferença entre duas porcentagens se chama ponto percentual.',
      enganos: {
        'R$ 2': 'Dois reais é o preço do pão, que não mudou. A taxa é uma porcentagem.',
        '8 pontos percentuais': 'Oito por cento é a taxa de hoje. Quanto ela subiu desde ontem?',
      },
      conta: (x) => (x.taxa(1) - x.taxa(0) === 2 ? '2 pontos percentuais' : ''),
    },
  ],
  fim: 'De 6% para 8% são 2 pontos percentuais. É assim que se diz a diferença entre duas porcentagens.',
})
const compraEVenda = acao({
  nome: 'Compra, dividendo e venda',
  fala: 'Acompanhe a compra, o dividendo e a venda de uma ação. Termine na venda.',
  itens: [
    ['Compra', -30],
    ['Dividendo', 2],
    ['Venda', 34],
  ],
  pergunta: {
    texto: 'Quanto a equipe ganhou no fim?',
    opcoes: ['R$ 4', 'R$ 6', 'R$ 36'],
    certa: 1,
    dica: 'Junte tudo o que entrou e tire o que saiu na compra.',
    enganos: {
      'R$ 4': 'Quatro é a venda menos a compra. O dividendo também entrou.',
      'R$ 36': 'Trinta e seis é tudo o que entrou. Falta tirar a compra.',
    },
    conta: (x) => x.caixa,
  },
  fim: 'Entraram 2 e 34, que são R$ 36. Saíram R$ 30 na compra. O ganho foi de R$ 6.',
})
const tambemSePerde = acao({
  nome: 'Também se perde',
  fala: 'Nem toda ação sobe. Acompanhe a compra, o dividendo e a venda e veja o resultado.',
  itens: [
    ['Compra', -40],
    ['Dividendo', 3],
    ['Venda', 35],
  ],
  pergunta: {
    texto: 'O que aconteceu com o dinheiro?',
    opcoes: ['Ganhou R$ 3', 'Perdeu R$ 2', 'Perdeu R$ 5'],
    certa: 1,
    dica: 'Compare tudo o que entrou com os 40 da compra.',
    enganos: {
      'Ganhou R$ 3': 'Três é o dividendo. Conte também a compra e a venda.',
      'Perdeu R$ 5': 'Cinco é a compra menos a venda. O dividendo devolveu uma parte.',
    },
    conta: (x) => (x.caixa === -2 ? 'Perdeu R$ 2' : ''),
  },
  fim: 'Entraram 3 e 35, que são R$ 38. A compra custou R$ 40. Faltaram R$ 2: ação pode dar prejuízo.',
})

const taxaEPreco = jornal({
  nome: 'Taxa ou preço?',
  fala: 'O jornal traz a taxa e o preço do pão. Leia as duas edições e descubra quanto cada um subiu.',
  edicoes: [
    ['Ontem', 'Taxa anual de 7%', 'Na padaria da vila, o pão custa R$ 2.'],
    ['Hoje', 'Taxa anual de 10%', 'Na padaria da vila, o pão custa R$ 3.'],
  ],
  perguntas: [
    {
      texto: 'Quanto subiu a taxa?',
      opcoes: ['R$ 3', '3 pontos percentuais', '10 pontos percentuais'],
      certa: 1,
      dica: 'A taxa está na manchete. Compare 7% com 10%.',
      enganos: {
        'R$ 3': 'A taxa não é medida em reais. R$ 3 é o preço do pão hoje.',
        '10 pontos percentuais': 'Dez por cento é a taxa de hoje. Quanto ela subiu?',
      },
      conta: (x) => (x.taxa(1) - x.taxa(0) === 3 ? '3 pontos percentuais' : ''),
    },
    {
      texto: 'E o pão, quanto subiu?',
      opcoes: ['R$ 1', 'R$ 3', '1 ponto percentual'],
      certa: 0,
      dica: 'O preço do pão está no texto, embaixo da manchete.',
      enganos: {
        'R$ 3': 'Três reais é o preço de hoje. Compare com o de ontem.',
        '1 ponto percentual': 'Preço é dinheiro. A diferença também é em reais.',
      },
      conta: (x) => x.preco(1) - x.preco(0),
    },
  ],
  fim: 'A taxa subiu 3 pontos percentuais. O pão subiu R$ 1. Porcentagem se compara com porcentagem; preço, com preço.',
})
const doisDividendos = acao({
  nome: 'Vendeu por menos',
  fala: 'A ação foi vendida por menos do que custou, mas pagou dois dividendos. Acompanhe os quatro momentos e veja o resultado.',
  itens: [
    ['Compra', -31],
    ['Primeiro dividendo', 2],
    ['Segundo dividendo', 2],
    ['Venda', 30],
  ],
  pergunta: {
    texto: 'No fim, a equipe ganhou ou perdeu?',
    opcoes: ['Perdeu R$ 1', 'Ganhou R$ 3', 'Ganhou R$ 4'],
    certa: 1,
    dica: 'Some os três valores que entraram e compare com a compra.',
    enganos: {
      'Perdeu R$ 1': 'Isso é só a venda menos a compra. Os dividendos também entraram.',
      'Ganhou R$ 4': 'Quatro são os dividendos. A venda ficou 1 real abaixo da compra.',
    },
    conta: (x) => (x.caixa === 3 ? 'Ganhou R$ 3' : ''),
  },
  fim: 'Entraram 2, 2 e 30: R$ 34. Saíram R$ 31. Mesmo vendendo por menos, os dividendos deixaram R$ 3 de ganho.',
})
const duasAcoes = acao({
  nome: 'Duas ações iguais',
  fala: 'Desta vez a equipe comprou 2 ações por R$ 30 cada uma. Acompanhe os momentos e descubra o ganho de cada ação.',
  itens: [
    ['Compra', -60],
    ['Dividendo', 4],
    ['Venda', 66],
  ],
  pergunta: {
    texto: 'Quanto cada ação ganhou?',
    opcoes: ['R$ 5', 'R$ 6', 'R$ 10'],
    certa: 0,
    dica: 'Ache o ganho das duas juntas. Depois, divida igualmente.',
    enganos: {
      'R$ 6': 'Seis é a venda menos a compra. Conte o dividendo e divida entre as duas.',
      'R$ 10': 'Dez é o ganho das duas juntas. A pergunta quer o de cada uma.',
    },
    conta: (x) => x.caixa / 2,
  },
  fim: 'As duas juntas ganharam R$ 10. Dividindo igualmente, são R$ 5 para cada ação.',
})

const tresEdicoes = jornal({
  nome: 'Três edições',
  fala: 'A taxa subiu e depois desceu. Leia as três edições, deixe aberta a mais recente e compare o começo com o fim.',
  edicoes: [
    ['Janeiro', 'Taxa anual de 8%', 'Primeira edição do ano.'],
    ['Junho', 'Taxa anual de 11%', 'A taxa mudou no meio do ano.'],
    ['Dezembro', 'Taxa anual de 9%', 'Última edição do ano.'],
  ],
  perguntas: [
    {
      texto: 'De janeiro a dezembro, a taxa subiu quanto?',
      opcoes: ['1 ponto percentual', '3 pontos percentuais', '5 pontos percentuais'],
      certa: 0,
      dica: 'Use só a primeira e a última edição: 8% e 9%.',
      enganos: {
        '3 pontos percentuais': 'Isso foi de janeiro a junho. Depois ela desceu.',
        '5 pontos percentuais': 'Você somou a subida e a descida. Compare só o começo com o fim.',
      },
      conta: (x) => (x.taxa(2) - x.taxa(0) === 1 ? '1 ponto percentual' : ''),
    },
    {
      texto: 'E de junho a dezembro, o que ela fez?',
      opcoes: ['Subiu 2 pontos', 'Desceu 2 pontos', 'Desceu 3 pontos'],
      certa: 1,
      dica: 'Vá de 11% até 9%. O número aumentou ou diminuiu?',
      enganos: {
        'Subiu 2 pontos': 'De 11 para 9 o número diminui.',
        'Desceu 3 pontos': 'Três foi a subida até junho. Compare 11% com 9%.',
      },
      conta: (x) => (x.taxa(1) - x.taxa(2) === 2 ? 'Desceu 2 pontos' : ''),
    },
  ],
  fim: 'Subiu 3, desceu 2 e terminou 1 ponto acima. Olhar só uma edição não mostra o caminho todo.',
})
const semPerder = acao({
  nome: 'Por quanto vender?',
  fala: 'Acompanhe os quatro momentos. No fim, descubra por quanto a ação precisava ser vendida para a equipe não perder nada.',
  itens: [
    ['Compra', -45],
    ['Primeiro dividendo', 2],
    ['Segundo dividendo', 3],
    ['Venda', 38],
  ],
  pergunta: {
    texto: 'Que preço de venda deixaria o caixa em zero?',
    opcoes: ['R$ 40', 'R$ 43', 'R$ 45'],
    certa: 0,
    dica: 'Os dividendos já devolveram 5 dos 45. Quanto falta?',
    enganos: {
      'R$ 43': 'Quarenta e três é tudo o que entrou. Pense no que falta para chegar a 45.',
      'R$ 45': 'Vendendo por 45, os dividendos virariam ganho. A pergunta quer zero.',
    },
    conta: ({ momentos: [a = 0, b = 0, c = 0] }) => -(a + b + c),
  },
  fim: 'A compra custou R$ 45 e os dividendos devolveram R$ 5. Vendendo por R$ 40, ninguém ganha nem perde.',
})
const comTaxa = acao({
  nome: 'A taxa também conta',
  fala: 'Para comprar e vender ações, a corretora cobra uma taxa. Acompanhe os cinco momentos e ache o ganho de verdade.',
  itens: [
    ['Compra', -50],
    ['Taxa da compra', -3],
    ['Dividendo', 5],
    ['Venda', 56],
    ['Taxa da venda', -3],
  ],
  pergunta: {
    texto: 'Quanto a equipe ganhou de verdade?',
    opcoes: ['R$ 5', 'R$ 6', 'R$ 11'],
    certa: 0,
    dica: 'Some o que entrou. Depois, tire a compra e as duas taxas.',
    enganos: {
      'R$ 6': 'Seis é a venda menos a compra. Faltaram o dividendo e as taxas.',
      'R$ 11': 'Onze é o ganho sem contar as taxas. São duas de R$ 3.',
    },
    conta: (x) => x.caixa,
  },
  fim: 'Sem as taxas, o ganho seria de R$ 11. As duas taxas levam R$ 6, e sobram R$ 5.',
})

export const FINANCAS: [Parada, Parada, Parada] = [
  {
    nome: 'Compras na feira',
    sobre: 'Comparar o total das compras, com frete e desconto, e conferir um pagamento por Pix.',
    aprende: 'Escolher a compra mais barata pelo total e conferir o saldo depois de pagar.',
    casa: 'Na próxima compra, comparem juntos o preço, o frete e o desconto antes de escolher.',
    bncc: 'EF04MA25',
    niveis: [
      [doisCarrinhos, comDesconto, pixDaFeira],
      [tresCaixas, cupomOuFrete, somarEPagar],
      [caixasECupom, quandoVira, metadeDaConta],
    ],
  },
  {
    nome: 'A meta da equipe',
    sobre: 'Guardar um pouco por semana, planejar um gasto e ver os juros crescerem.',
    aprende: 'Prever em quanto tempo se chega a uma meta e entender de onde vêm os juros.',
    casa: 'Escolham uma meta pequena e calculem quantas semanas faltam para chegar nela.',
    bncc: ['EF05MA06', 'EF05MA06', 'EF05MA06'],
    niveis: [
      [tresSemanas, pagarAOficina, primeiroJuro],
      [chegarAMeta, oGastoFixo, jurosDoSegundo],
      [umaSemanaSem, pagarESobrar, simplesOuComposto],
    ],
  },
  {
    nome: 'Acompanhe o mercado',
    sobre: 'Ler taxas no jornal e acompanhar a compra e a venda de uma ação de treino.',
    aprende:
      'Comparar porcentagens entre si e calcular o resultado de um investimento, ganhando ou perdendo.',
    casa: 'Procurem uma porcentagem numa notícia e contem um ao outro o que ela quer dizer.',
    bncc: ['EF05MA06', 'EF04MA25', 'EF05MA07'],
    niveis: [
      [aTaxaSubiu, compraEVenda, tambemSePerde],
      [taxaEPreco, doisDividendos, duasAcoes],
      [tresEdicoes, semPerder, comTaxa],
    ],
  },
]
