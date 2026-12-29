// De 181 a 360 dias, o imposto sobre o ganho da renda fixa é de 20%. Seis meses de calendário já têm de 181
// a 184 dias, então vale para os dois prazos do jogo 46 (6 e 9 meses).
const TAX_46 = 0.2
const feeNet = (p, i, t) => p + (1 - TAX_46) * p * ((1 + i / 100) ** t - 1) - 5

import { M, mil, num, pct } from './arquiteto-intermediario-calculos'

const diff = (x) =>
  Math.abs(x) < 0.001 ? 'Valor exato' : (x < 0 ? 'Faltam ' : 'Sobram ') + M(Math.abs(x))
const interest = (p, i, x) => [p * (1 + i * x), p * (1 + i) ** x]
/** @param {number} [opening] Saldo inicial definido pela rodada. */
export function calculateAdvanced(n, r, x, y, vision = false, opening = undefined) {
  const two = (a, b) => (r ? b : a)
  const data = (out, caption, name, a, label, b, fmt = M, extra = []) => [
    out,
    caption,
    [name, a, fmt(a)],
    [label, b, fmt(b)],
    extra,
  ]
  const p = two(100, 200),
    t = two(6, 9),
    capital = two(1000, 1500),
    i = two(1, 1.5)
  // Três jogos do Arquiteto tratam de outro assunto que os de mesmo número nas faixas maiores: 25, o
  // imposto e a aplicação isenta; 30, o título que paga o IPCA mais uma taxa; 37, a carteira dividida.
  if (!vision && n === 25) {
    const cdb = 10 * x * 0.8,
      lci = 10 * y
    return data(
      'CDB depois do imposto · ' + M(cdb),
      'LCI isenta · ' + M(lci),
      'CDB',
      cdb,
      'LCI',
      lci,
      M,
      [
        ['Aplicado em cada um', M(1000)],
        ['Imposto do CDB', M(10 * x * 0.2)],
      ],
    )
  }
  if (!vision && n === 30) {
    const corrigido = 1000 * (1 + x / 100),
      final = corrigido * (1 + y / 100)
    return data(
      'Rendimento total · ' + pct(final / 10 - 100),
      M(1000) + ' viram ' + M(final),
      'Só com o IPCA',
      corrigido,
      'Com a taxa fixa',
      final,
    )
  }
  if (!vision && n === 37) {
    const parte = 1000 / x,
      perda = (parte * y) / 100
    return data(
      'Perda da carteira · ' + M(perda),
      'Em cada empresa · ' + M(parte),
      'Antes',
      1000,
      'Depois',
      1000 - perda,
      M,
      [['Queda da carteira', pct(perda / 10)]],
    )
  }
  switch (n) {
    case 1: {
      const amount = two(50, 60)
      return data(
        'Na carteira · ' + M(10 * x + 20 * y),
        x + y + (x + y === 1 ? ' nota' : ' notas') + ' · ' + diff(10 * x + 20 * y - amount),
        'Notas de ' + M(10),
        10 * x,
        'Notas de ' + M(20),
        20 * y,
        M,
        [['Valor a manter', M(amount)]],
      )
    }
    case 3: {
      const base = two(70, 90)
      return data(
        'Diferença · ' + M(Math.abs(x - (r ? y : 0))),
        'Conjunto ' + M(base + x) + ' · Compra avulsa ' + M(base + (r ? y : 0)),
        'Conjunto',
        base + x,
        'Itens úteis',
        base + (r ? y : 0),
      )
    }
    case 4: {
      const start = opening ?? (vision ? two(1020, 1040) : two(520, 540))
      return data(
        'Saldo final · ' + M(start - x - y),
        'Livre antes da compra · ' + M(start - x),
        'Livre',
        start - x,
        'Compra',
        y,
        M,
        [['Inicial', M(start)]],
      )
    }
    case 5: {
      return data(
        'Pacote por peça · ' + M(y / 2),
        'Gasto extra · ' + M(y - x),
        'Avulsa',
        x,
        'Pacote',
        y,
      )
    }
    case 6: {
      const old = two(100, 110)
      const step = two(20, 25)
      const end = old + step
      return data(
        'Acumulado · ' + M(20 + x * y),
        diff(20 + x * y - end) + ' · meta ' + M(end),
        'Saldo',
        20 + x * y,
        'Meta',
        end,
      )
    }
    case 7: {
      const a = two(80, 120)
      return data(
        'Peças separadas · ' + num((a * (x + 2 * y)) / 100),
        'A tem ' + a + ' peças · B tem ' + a * 2,
        'Parte de A',
        (a * x) / 100,
        'Parte de B',
        (a * y) / 50,
        num,
      )
    }
    case 8:
    case 48: {
      const stock = n === 48
      const base = stock ? capital : p
      // Na 2ª rodada do jogo 48, a queda vem antes: x é a queda e y é a alta que devolve o valor.
      if (stock && r) {
        const low = base * (1 - x / 100),
          end = low * (1 + y / 100)
        return data(
          'Retorno · ' + pct(100 * (end / base - 1)),
          'Queda de ' + M(base - low) + ' · Alta de ' + M(end - low),
          'Início',
          base,
          'Após a queda',
          low,
          M,
          [['Final', M(end)]],
        )
      }
      const a = base * (1 + x / 100),
        b = a * (1 - y / 100)
      return data(
        stock ? 'Retorno · ' + pct(100 * (b / base - 1)) : 'Preço final · ' + M(b),
        'Alta de ' + M(a - base) + ' · Queda de ' + M(a - b),
        'Início',
        base,
        'Após a alta',
        a,
        M,
        [['Final', M(b)]],
      )
    }
    case 9:
    case 10:
    case 44: {
      const simple = n === 9
      const compare = n === 44
      const amt = compare ? capital : p
      const tax = compare ? i : 10
      const end = compare ? t : 3
      const goal = interest(amt, tax / 100, end)[+!simple]
      const a = compare ? amt : x,
        z = compare ? x : tax,
        [s, c] = interest(a, z / 100, y)
      return data(
        'Montante · ' + M(simple ? s : c),
        compare
          ? 'Simples ' + M(s) + ' · Diferença ' + M(c - s)
          : diff((simple ? s : c) - goal) + ' · alvo ' + M(goal),
        'Simples',
        s,
        'Compostos',
        c,
      )
    }
    case 11: {
      const total = two(300, 340)
      return data(
        'Livre hoje · ' + M(total - x - y),
        'Total da compra · ' + M(y === 110 ? 220 : y),
        'Após reserva',
        total - x,
        'Pago hoje',
        y,
        M,
        [['Parcela futura', M(y === 110 ? 110 : 0)]],
      )
    }
    case 12:
    case 25: {
      const cart = n === 25,
        a = x,
        b = y
      const z = cart ? a : 100 + a,
        w = cart ? b : 100 + b
      return data(
        'Ganho real · ' + pct(100 * (z / w - 1)),
        cart
          ? 'Cestas compráveis · ' + (z / w).toFixed(4).replace('.', ',')
          : 'Diferença · ' + num(a - b) + ' pontos percentuais',
        'Saldo',
        z,
        'Cesta',
        w,
        M,
        [['Razão', num(z) + ' ÷ ' + num(w)]],
      )
    }
    case 14: {
      return data(
        'Receita · ' + M(x * y),
        'Volume ' + pct(y - 100) + ' · Receita ' + pct((x * y) / 10 - 100),
        'Antes',
        1000,
        'Agora',
        x * y,
      )
    }
    case 18:
    case 30: {
      const k = n === 30
      return data(
        k ? 'Ganho bruto · ' + M((x * y) / 10) : 'Taxa simulada · ' + pct((x * y) / 100),
        k ? 'Taxa simulada · ' + pct((x * y) / 100) : 'Ganho bruto · ' + M((x * y) / 10),
        'CDI',
        y,
        'Taxa',
        (x * y) / 100,
        pct,
      )
    }
    case 22:
    case 37: {
      const split = n === 37
      const z = split && r ? Math.min(x, 250) + Math.min(y, 250) : Math.min(250, x + y)
      return data(
        'Dentro dos limites · ' + mil(z),
        'Excedente · ' + mil(x + y - z),
        'Soma',
        x + y,
        'Dentro',
        z,
        mil,
        [['Teto por grupo', mil(250)]],
      )
    }
    case 23: {
      const pay = two(6, 8)
      return data(
        'Resultado · ' + M(y + pay - x),
        'Venda ' + M(y) + ' + distribuição ' + M(pay),
        'Pago',
        x,
        'Recebido',
        y + pay,
      )
    }
    case 26: {
      const b = two(110, 121)
      return data(
        'A na data de B · ' + M(100 * (1 + x / 100) ** y),
        'B na mesma data · ' + M(b),
        'A equivalente',
        100 * (1 + x / 100) ** y,
        'B',
        b,
      )
    }
    case 31: {
      return data(
        'Rendimento · ' + M(y - 100 - x),
        'Variação do saldo · ' + M(y - 100),
        'Saldo + aporte',
        100 + x,
        'Fechamento',
        y,
      )
    }
    case 41: {
      return data(
        'Acumulado · ' + pct(100 * ((1 + x / 100) ** y - 1)),
        'Compare com 5,6% somente ao completar 12 meses.',
        'Meses',
        y,
        'Ano',
        12,
        num,
      )
    }
    case 42: {
      return data(
        'Pagamento possível · ' + mil(Math.min(1000 - x, y, 250)),
        'Margem global · ' + mil(1000 - x),
        'Margem',
        1000 - x,
        'Limite ordinário',
        Math.min(y, 250),
        mil,
      )
    }
    case 43: {
      const max = two(400, 570)
      const target = two(1200, 1800)
      const end = two(8, 10)
      const cost = two(1100, 1230)
      return data(
        'Livre no mês · ' + M(max - x - y),
        'Meta · ' + diff(200 + end * y - target),
        'Ao final',
        200 + end * y,
        'Meta',
        target,
        M,
        [
          ['Renda', M(max + cost)],
          ['Contas fixas', M(600)],
          ['Mercado, 4 semanas', M(two(400, 480))],
          ['Gastos do ano ÷ 12', M(100)],
          ['Imprevisto', M(two(0, 50))],
          ['Disponível', M(max)],
          ['Já poupado', M(200)],
        ],
      )
    }
    case 45: {
      const d = two(5, 10)
      return data(
        'Índice da cesta · ' + pct((x * y - (100 - x) * d) / 100),
        'Alimentos +' +
          num((x * y) / 100) +
          ' p.p. · Transporte −' +
          num(((100 - x) * d) / 100) +
          ' p.p.',
        'Peso de A',
        x,
        'Peso de B',
        100 - x,
        pct,
        [
          ['Variação B', pct(-d)],
          ['p.p.', 'pontos percentuais'],
        ],
      )
    }
    case 46: {
      const need = two(1030, 1600)
      const gross = capital * (1 + i / 100) ** t,
        net = feeNet(capital, i, t)
      return data(
        !x || !y ? 'Marque os dois meses' : x <= y ? 'Acesso a tempo' : 'Acesso atrasado',
        'Líquido no mês ' + t + ' · ' + M(net),
        'Liberação',
        x,
        'Uso',
        y,
        num,
        [
          ['Bruto no fim', M(gross)],
          ['Imposto · 20% do ganho', M(TAX_46 * (gross - capital))],
          ['Tarifa', M(5)],
          ['Líquido previsto', M(net)],
          ['Meta', M(need)],
        ],
      )
    }
    case 47: {
      const a = two(12, 15)
      const b = two(15, 16)
      const j = x ? x * a + 4 : 0,
        k = y ? y * b + 8 : 0
      return data(
        'A · ' + M(j) + '   /   B · ' + M(k),
        'A · ' + num(x * 675) + ' g úteis   /   B · ' + num(y * 800) + ' g úteis',
        'Pedido A',
        j,
        'Pedido B',
        k,
        M,
        [
          ['Útil em A', '750 × 0,90 = 675 g'],
          ['Útil em B', '1.000 × 0,80 = 800 g'],
          ['Frete A', M(x ? 4 : 0)],
          ['Frete B', M(y ? 8 : 0)],
        ],
      )
    }
    default:
      throw Error('Simulação desconhecida.')
  }
}

const stepsOf = (count, step = 1) => Array.from({ length: count }, (_, i) => i * step)
export const experiments = {
  1: [
    'Notas de ' + M(10),
    [2, 3, 4, 5, 6, 7],
    3,
    num,
    'Diferença ao receber R$ 50',
    (x) => M(50 - x * 10),
    'R$ 50 recebidos menos o valor das notas entregues.',
  ],
  3: [
    'Preço do estojo avulso',
    [10, 12, 15, 18, 20, 25],
    4,
    M,
    'Economia do conjunto',
    (x) => M(90 + x - 105),
    'Compare o conjunto de R$ 105 com a mochila de R$ 90 mais o estojo avulso. Valor negativo quer dizer que os separados custam menos.',
  ],
  4: [
    'Entrada extra',
    [0, 5, 10, 15, 20],
    0,
    M,
    'Saldo final',
    (x) => M(540 + x - 270 - 280),
    'Caixa mais entrada, menos compromisso e compra.',
  ],
  5: [
    'Peças necessárias',
    [1, 2],
    0,
    num,
    'Economia com o pacote',
    (x) => M(40 * x - 79),
    'Preço das peças avulsas menos R$ 79. Valor negativo indica gasto extra.',
  ],
  6: [
    'Aporte por rodada',
    [20, 25, 27.5, 28.75, 30, 33.75],
    1,
    M,
    'Após quatro rodadas',
    (x) => M(20 + 4 * x),
    'Some R$ 20 a quatro aportes iguais. Busque o mínimo para R$ 135.',
  ],
  7: [
    'Fração de B',
    [10, 20, 25, 40, 50, 75],
    4,
    pct,
    'Peças de B',
    (x) => num((240 * x) / 100),
    'A turma A separou 60 peças. A turma B tem 240 peças.',
  ],
  8: [
    'Desconto',
    [0, 10, 15, 20, 25, 30],
    3,
    pct,
    'Preço após desconto',
    (x) => M(240 * (1 - x / 100)),
    'A alta leva a R$ 240. O desconto atua sobre essa nova base.',
  ],
  9: [
    'Meses',
    [0, 1, 2, 3, 4, 5],
    3,
    num,
    'Juros simples, saldo',
    (x) => M(200 + 20 * x),
    'O capital de R$ 200 rende R$ 20 por mês.',
  ],
  10: [
    'Meses',
    [0, 1, 2, 3, 4, 5],
    3,
    num,
    'Juros compostos, saldo',
    (x) => M(200 * 1.1 ** x),
    'A cada mês multiplique o saldo anterior por 1,10.',
  ],
  11: [
    'Conta de amanhã',
    [60, 80, 100, 130, 150],
    3,
    M,
    'Sobra pagando à vista',
    (x) => M(300 - 200 - x),
    'Dos R$ 300, retire a compra de R$ 200 e a conta de amanhã. Valor negativo quer dizer que falta dinheiro.',
  ],
  12: [
    'Inflação',
    [0, 4, 6, 10, 12, 15],
    2,
    pct,
    'Ganho real',
    (x) => pct(100 * (112 / (100 + x) - 1)),
    'Divida R$ 112 pelo novo preço de uma cesta de R$ 100. Compare a razão com 1.',
  ],
  14: [
    'Mudança do volume',
    [-20, -10, -5, 0, 5, 10],
    3,
    pct,
    'Receita',
    (x) => M(1200 * (1 + x / 100)),
    'A receita de R$ 1.000 já subiu 20% pelo preço. Aplique a variação do volume.',
  ],
  18: [
    'Referência',
    [0, 4, 6, 8, 10, 12],
    4,
    pct,
    'Taxa neste cenário',
    (x) => pct(x * 1.1),
    'Neste modelo de um período, 110% da referência equivale a 1,1 vez a taxa.',
  ],
  22: [
    'Segundo crédito',
    [0, 60, 70, 100, 120, 180],
    4,
    mil,
    'Dentro do limite',
    (x) => mil(Math.min(250, 180 + x)),
    'Mesmo titular e grupo. Some ao crédito de R$ 180 mil e limite a R$ 250 mil.',
  ],
  23: [
    'Venda',
    [80, 89, 90, 92, 100, 108],
    4,
    M,
    'Resultado total',
    (x) => M(x + 8 - 100),
    'Some o repasse de R$ 8 ao preço de venda e retire o custo de R$ 100.',
  ],
  25: [
    'Taxa da LCI',
    [8, 9, 9.9, 10, 11, 12],
    3,
    pct,
    'LCI menos CDB',
    (x) => M(10 * x - 99),
    'R$ 1.000 no CDB de 12% deixam R$ 99 depois do imposto. Valor negativo quer dizer que o CDB deixa mais.',
  ],
  26: [
    'Pagamento em um mês',
    [90, 100, 105, 110, 120],
    1,
    M,
    'Diferença na data futura',
    (x) => M(x - 110),
    'Hoje são R$ 100. Em um mês a 10%, equivalem a R$ 110. Compare na mesma data.',
  ],
  30: [
    'IPCA do ano',
    [0, 2, 4, 6, 8, 10],
    4,
    pct,
    'Rendimento do título',
    (x) => pct((1 + x / 100) * 105 - 100),
    'Corrija R$ 1.000 pelo IPCA. Depois some 5% do valor corrigido.',
  ],
  31: [
    'Aporte',
    [0, 10, 20, 25, 30, 35],
    4,
    M,
    'Rendimento',
    (x) => M(135 - 100 - x),
    'Diferença entre os saldos de R$ 135 e R$ 100 menos o dinheiro novo.',
  ],
  37: [
    'Empresas na carteira',
    [1, 2, 4, 5, 10, 20],
    4,
    num,
    'Perda da carteira',
    (x) => M(500 / x),
    'R$ 1.000 divididos por igual. Uma das empresas caiu 50%, e as outras não mudaram.',
  ],
  41: [
    'Meses',
    stepsOf(13),
    1,
    num,
    'Taxa acumulada',
    (x) => pct(100 * (1.005 ** x - 1)),
    'O fator mensal 1,005 se repete. Arredonde só no fim.',
  ],
  42: [
    'Já pago em quatro anos',
    [500, 600, 700, 750, 800, 900, 950, 1000],
    5,
    mil,
    'Pagamento possível',
    (x) => mil(Math.min(250, 1000 - x)),
    'Use o menor valor entre R$ 250 mil e a margem global restante.',
  ],
  43: [
    'Meses',
    [4, 5, 6, 8, 10, 12],
    4,
    num,
    'Aporte mínimo',
    (x) => M(Math.ceil(160000 / x) / 100),
    'Divida os R$ 1.600 que faltam pelos meses. Se preciso, arredonde para cima ao centavo.',
  ],
  44: [
    'Meses',
    stepsOf(10),
    9,
    num,
    'Compostos menos simples',
    (x) => M(1500 * (1.015 ** x - 1 - 0.015 * x)),
    'Compare R$ 1.500 sob os dois regimes à taxa de 1,5% ao mês.',
  ],
  45: [
    'Peso de A',
    stepsOf(11, 10),
    4,
    pct,
    'Variação da cesta',
    (x) => pct(x * 0.15 - (100 - x) * 0.1),
    'A sobe 15% e B cai 10%. O peso de B é o que falta para 100%.',
  ],
  46: [
    'Mês de liberação',
    [6, 7, 8, 9, 10, 11],
    2,
    num,
    'Disponibilidade',
    (x) => (x <= 9 ? 'A tempo' : 'Depois do prazo'),
    'O recurso precisa estar liberado até o mês 9.',
  ],
  47: [
    'Frete de B',
    [4, 6, 8, 12, 16, 18, 20],
    2,
    M,
    'Pedido B',
    (x) => M(48 + x),
    'B precisa de três pacotes a R$ 16 e um frete. A custa R$ 64.',
  ],
  48: [
    'Segunda queda',
    [0, 5, 10, 12, 15, 20],
    2,
    pct,
    'Retorno acumulado',
    (x) => pct(100 * (1.15 * (1 - x / 100) - 1)),
    'Aplique a queda depois da alta de 15%. Subtraia 1 do fator acumulado.',
  ],
}
