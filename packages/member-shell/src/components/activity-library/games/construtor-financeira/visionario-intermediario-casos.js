// O "Testar mudança" e o gráfico do relatório (3ª estrela) do intermediário do Visionário, com os casos próprios
// da revisão de 22/12/2026 (docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/
// jogos_casos_intermediario*.ts). Antes o Visionário usava os testes do Arquiteto, presos aos casos do Arquiteto.
// Só o Visionário lê este arquivo: o Arquiteto e o Realizador continuam com os testes de antes.
// Formato do teste: [rótulo, valores, índice inicial, formato, rótulo do resultado, resultado(valor), nota].
import {
  mil as milNaEscala,
  num,
  pct,
  M as reaisNaEscala,
} from './arquiteto-intermediario-calculos'
import { comEscala } from './escala-do-dinheiro'

// Os valores daqui são os do próprio caso: nunca passam pela escala do laboratório.
const M = (x) => comEscala(1, () => reaisNaEscala(x))
const mil = (x) => comEscala(1, () => milNaEscala(x))

export const EXPERIMENTOS_VI = {
  1: [
    'Preço do fone',
    [120, 125, 130, 140, 150],
    1,
    M,
    'Saldo após a compra',
    (v) => M(140 - v),
    'R$ 140 recebidos pelo patinete − preço do fone',
  ],
  4: [
    'Movimento de amanhã',
    [-40, -25, 0, 25, 35],
    4,
    M,
    'Caixa após o movimento',
    (v) => M(460 + v),
    'R$ 460 de hoje + movimento com sinal',
  ],
  5: [
    'Entrega de A',
    [25, 29, 33, 37, 39, 43],
    0,
    M,
    'Total de A',
    (v) => M(260 + v),
    'Total de B fixo em R$ 299. Em A, some a entrega aos R$ 260.',
  ],
  6: [
    'Depósito do quarto mês',
    [0, 30, 60, 90, 130, 150],
    4,
    M,
    'Acumulado',
    (v) => M(470 + v),
    'R$ 470 depois de três meses + depósito do quarto mês',
  ],
  7: [
    'Camisetas separadas',
    [40, 80, 100, 120, 160],
    1,
    num,
    'Camisetas vendidas',
    (v) => num(v * 0.25),
    '25% das camisetas separadas',
  ],
  8: [
    'Desconto em reais',
    [40, 70, 80, 96, 100],
    3,
    M,
    'Preço final',
    (v) => M(480 - v),
    'R$ 480 menos o desconto',
  ],
  9: [
    'Base do mês 3',
    [400, 450, 500, 550],
    2,
    M,
    'Juros no mês 3',
    (v) => M(v * 0.04),
    'Base escolhida × 4%',
  ],
  10: [
    'Saque no fim do mês 1',
    [0, 25, 50, 75, 100],
    0,
    M,
    'Saldo ao fim do mês 2',
    (v) => M((1050 - v) * 1.05),
    'Retire o saque dos R$ 1.050. Multiplique o que restou por 1,05.',
  ],
  11: [
    'Juros da parcela',
    [0, 15, 30, 45, 60],
    0,
    M,
    'Amortização',
    (v) => M(180 - v),
    'R$ 180 da parcela menos a parte de juros. Sem outros encargos.',
  ],
  12: [
    'Alta da cesta',
    [0, 4, 6, 9, 12, 15],
    1,
    pct,
    'Cestas equivalentes',
    (v) => num(327 / (300 * (1 + v / 100))),
    'R$ 327 divididos pelo novo preço da cesta de R$ 300',
  ],
  15: [
    'Parte da alta que veio de juros',
    [0, 12, 25, 50, 75, 100],
    0,
    M,
    'Taxa sobre o saldo inicial',
    (v) => pct((100 * v) / 400),
    'Só os juros divididos pelos R$ 400 iniciais. O resto da alta de R$ 100 é depósito.',
  ],
  18: [
    'CDI do período',
    [6, 8, 9, 10, 11, 12, 13],
    5,
    pct,
    'Taxa do contrato',
    (v) => pct(1.05 * v),
    'Um período · 105% do CDI',
  ],
  19: [
    'Saque antes do aniversário',
    [0, 150, 300, 450, 650, 800],
    2,
    M,
    'Saldo que cumpre o ciclo',
    (v) => M(800 - v),
    'Um depósito de R$ 800, sem outras movimentações.',
  ],
  23: [
    'Dividendo',
    [0, 2, 6, 10, 14],
    3,
    M,
    'Resultado bruto e retorno',
    (v) => M(74 + v - 80) + ' · ' + pct(((74 + v - 80) / 80) * 100),
    'Some o dividendo aos R$ 74 da venda e desconte o preço de compra. Compare o resultado com os R$ 80 investidos.',
  ],
  25: [
    'Taxa',
    [0, 5, 10, 15, 20, 25],
    3,
    M,
    'Variação real',
    (v) => pct(((560 - v) / 545 - 1) * 100),
    'Saldo de R$ 560 menos a taxa. Divida por R$ 545 e compare com uma cesta inteira.',
  ],
  27: [
    'Mensalidades de A',
    [1, 2, 3, 4, 5, 6],
    3,
    num,
    'Custo de A',
    (v) => M(110 + 35 * v),
    'R$ 110 de curso e matrícula + R$ 35 por mês. B custa R$ 240.',
  ],
  28: [
    'Montante',
    [1200, 1248, 1272, 1296, 1320],
    3,
    M,
    'Juros e taxa do período',
    (v) => M(v - 1200) + ' · ' + pct(((v - 1200) / 1200) * 100),
    'Subtraia o capital de R$ 1.200. Para a taxa, divida o ganho pelo capital. Confira a unidade pedida.',
  ],
  33: [
    'Meses pagos',
    [0, 12, 24, 36, 48, 60, 84],
    3,
    num,
    'Parcelas restantes ao todo',
    (v) => num(Math.max(0, 60 - v) + 240 - v),
    'Duas séries que começaram juntas, com 60 e 240 parcelas.',
  ],
  40: [
    'Rendimento da cota',
    [0, 4, 6, 10, 14, 16],
    4,
    M,
    'Resultado bruto',
    (v) => M(110 - 120 + v),
    'R$ 110 da venda + rendimento − R$ 120 da compra',
  ],
  41: [
    'Meta Selic anual',
    [6, 7, 7.5, 8, 8.5, 9, 10.5],
    1,
    pct,
    'Adicional antes da TR',
    (v) => (v > 8.5 ? '0,5% ao mês' : pct(v * 0.7) + ' ao ano¹'),
    'Depósitos novos. ¹ A referência anual ainda precisa virar mensal. Observe quando a unidade muda.',
  ],
  42: [
    'Limite global restante',
    [160, 190, 220, 250, 270, 280, 320],
    2,
    (v) => M(v) + ' mil',
    'Fora da cobertura',
    (v) => (v >= 280 ? 'R$ 0' : M(280 - v) + ' mil'),
    'Em grupos independentes, cada depósito respeita o seu teto. Compare os R$ 280 mil somados com o limite global ainda livre.',
  ],
  43: [
    'Prazo em meses',
    [8, 9, 10, 11, 12, 13, 14],
    4,
    num,
    'Aporte mínimo mensal',
    (v) => M(Math.ceil(180000 / v) / 100),
    'R$ 1.800 divididos pelo prazo. Arredonde para cima no centavo.',
  ],
  44: [
    'Base dos juros',
    ['Inicial', 'Atualizada'],
    1,
    String,
    'Saldo em três meses',
    (v) => M(v === 'Inicial' ? 2120 : 2000 * 1.02 ** 3),
    'R$ 2.000 a 2% ao mês, sem novos movimentos. Subtraia os saldos para comparar.',
  ],
  45: [
    'Alta dos preços',
    [0, 3, 5, 8, 10, 12],
    1,
    pct,
    'Variação real',
    (v) => pct((108 / (100 + v) - 1) * 100),
    'O saldo cresce 8%. Compare o fator 1,08 com o fator dos preços.',
  ],
  46: [
    'Atraso em meses',
    [0, 1, 2, 3, 4],
    0,
    num,
    'Crédito disponível',
    (v) => 'Mês ' + (5 + v),
    'A mensalidade vence no fim do mês 6. Compare o mês em que o dinheiro cai com o vencimento e com a margem de um mês.',
  ],
  47: [
    'Perda por saco',
    [0, 2, 5, 10, 15, 20],
    0,
    pct,
    'Sacos e custo com frete',
    (v) => {
      const q = Math.ceil(2600 / (900 * (1 - v / 100)))
      return q + ' × 900 g · ' + M(q * 22 + 6)
    },
    'Desconte a perda de cada saco. Divida 2.600 g pelo peso útil e arredonde para cima. Some R$ 6 uma vez, além dos R$ 22 por saco.',
  ],
  48: [
    'Alta após a perda',
    [0, 10, 15, 20, 25, 30],
    0,
    pct,
    'Preço recuperado',
    (v) => M(40 * (1 + v / 100)),
    'A alta parte de R$ 40. A meta é voltar ao preço de compra, R$ 50.',
  ],
}

// O "Outro cenário" (bônus) dos jogos 1 e 19 muda a pergunta e pede outro teste.
export const OUTROS_TESTES_VI = {
  1: [
    'O que Debinha aceita',
    ['Só dinheiro', 'O patinete'],
    0,
    String,
    'Como conseguir o fone',
    (a) => (a === 'O patinete' ? 'Troca direta' : 'Vender e pagar'),
    'Compare os caminhos antes de vender. Se Dedé entregar o patinete a Debinha, não poderá vendê-lo ao vizinho.',
  ],
  19: [
    'Momento do saque',
    ['Antes', 'Depois'],
    0,
    String,
    'Saldo que completa o ciclo',
    (a) => (a === 'Antes' ? M(500) : M(800)),
    'O saque é de R$ 300. Mude o momento do saque em relação ao crédito do rendimento e confira a base.',
  ],
}

// O gráfico de barras do teste: as linhas e a nota de cada jogo. Formato padrão: reais.
export const GRAFICOS_VI = {
  1: (v) => ({
    rows: [
      ['Receita', 140],
      ['Preço', v],
    ],
    tip: v > 140 ? 'Faltam ' + M(v - 140) : v === 140 ? 'Sem troco' : 'Troco de ' + M(140 - v),
  }),
  4: (v) => ({
    rows: [
      ['Hoje', 460],
      ['Amanhã', 460 + v],
    ],
  }),
  5: (v) => ({
    rows: [
      ['Loja A', 260 + v],
      ['Loja B', 299],
    ],
  }),
  6: (v) => ({
    rows: [
      ['Guardado', 470 + v],
      ['Meta', 560],
    ],
  }),
  8: (v) => ({
    rows: [
      ['Início', 400],
      ['Agora', 480 - v],
    ],
  }),
  10: (v) => ({
    rows: [
      ['Após saque', 1050 - v],
      ['Mês 2', (1050 - v) * 1.05],
    ],
  }),
  11: (v) => ({
    rows: [
      ['Juros', v],
      ['Amortização', 180 - v],
    ],
    tip: 'Parcela de R$ 180',
  }),
  12: (v) => ({
    rows: [
      ['Saldo', 327],
      ['Cesta', 300 * (1 + v / 100)],
    ],
  }),
  15: (v) => ({
    rows: [
      ['Juros', v],
      ['Depósito', 100 - v],
    ],
  }),
  19: (v) => ({
    rows: [
      ['Retirada', v],
      ['Na conta', 800 - v],
    ],
  }),
  23: (v) => ({
    rows: [
      ['Compra', 80],
      ['Recebido', 74 + v],
    ],
  }),
  25: (v) => ({
    rows: [
      ['Líquido', 560 - v],
      ['Cesta', 545],
    ],
  }),
  26: (v) => ({
    rows: [
      ['Hoje', 242 / 1.1 ** v],
      ['Na data', 242],
    ],
  }),
  27: (v) => ({
    rows: [
      ['Curso A', 110 + 35 * v],
      ['Curso B', 240],
    ],
  }),
  28: (v) => ({
    rows: [
      ['Capital', 1200],
      ['Saldo', v],
    ],
  }),
  33: (v) => ({
    rows: [
      ['Educa+', Math.max(0, 60 - v)],
      ['RendA+', 240 - v],
    ],
    tip: 'Parcelas restantes',
    fmt: num,
  }),
  40: (v) => ({
    rows: [
      ['Compra', 120],
      ['Recebido', 110 + v],
    ],
  }),
  42: (v) => ({
    rows: [
      ['Total', 280],
      ['Coberto', typeof v === 'number' ? Math.min(v, 280) : v === 'Mesmo grupo' ? 250 : 280],
    ],
    fmt: mil,
  }),
  43: (v) => ({
    rows: [
      ['Aportes', (Math.ceil(180000 / v) * v) / 100],
      ['Faltava', 1800],
    ],
    tip: 'Total de ' + v + ' aportes, com arredondamento para cima',
  }),
  44: () => ({
    rows: [
      ['Simples', 120],
      ['Compostos', 2000 * 1.02 ** 3 - 2000],
    ],
    tip: 'Juros acumulados em três meses',
  }),
  45: (v) => ({
    rows: [
      ['Saldo', 108],
      ['Preços', 100 + v],
    ],
    tip: 'Índices com base 100',
    fmt: num,
  }),
  46: (v) => ({
    rows: [
      ['Crédito', 5 + v],
      ['Vencimento', 6],
    ],
    fmt: (x) => 'Mês ' + x,
  }),
  47: (v) => ({
    rows: [
      ['3 sacos', 2700 * (1 - v / 100)],
      ['Pedido', 2600],
    ],
    tip: 'Peso útil depois das perdas',
    fmt: (x) => num(x) + ' g',
  }),
  48: (v) => ({
    rows: [
      ['Compra', 50],
      ['Após alta', 40 * (1 + v / 100)],
    ],
  }),
}
