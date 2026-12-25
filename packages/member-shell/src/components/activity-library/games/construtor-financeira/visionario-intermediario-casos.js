// O "Testar mudança" e o gráfico do relatório (3ª estrela) do intermediário do Visionário, com os casos próprios
// da revisão de 22/12/2026 (docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/
// jogos_casos_intermediario*.ts). Antes o Visionário usava os testes do Arquiteto, presos aos casos do Arquiteto.
// Só o Visionário lê este arquivo: o Arquiteto e o Realizador continuam com os testes de antes.
// Formato do teste: [rótulo, valores, índice inicial, formato, rótulo do resultado, resultado(valor), nota].
import { num, pct, M as reaisNaEscala } from './arquiteto-intermediario-calculos'
import { comEscala } from './escala-do-dinheiro'

// Os valores daqui são os do próprio caso: nunca passam pela escala do laboratório.
const M = (x) => comEscala(1, () => reaisNaEscala(x))

// Quanto do ganho vira imposto de renda, em %, pelo tempo de aplicação.
const impostoPorPrazo = (dias) => (dias <= 180 ? 22.5 : dias <= 360 ? 20 : dias <= 720 ? 17.5 : 15)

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
    'Meses trabalhados',
    [1, 2, 3, 6, 12],
    0,
    num,
    'FGTS guardado',
    (v) => M(160 * v),
    'R$ 160 depositados pela empresa em cada mês, sem contar o rendimento.',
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
    'Meses sem depósito',
    [0, 1, 2, 3, 6],
    0,
    num,
    'Saldo',
    (v) => M(606.02 * 1.01 ** v),
    'R$ 606,02 rendendo 1% ao mês, sem novos depósitos.',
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
    'Dia do resgate',
    [100, 180, 190, 350, 370, 730],
    3,
    (v) => 'Dia ' + v,
    'Imposto sobre R$ 100 de ganho',
    (v) => M(impostoPorPrazo(v)),
    'Procure o dia na tabela do imposto. A taxa vale só sobre o ganho.',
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
    'Começo da régua',
    [0, 50, 90, 95, 99],
    4,
    M,
    'Junho comparado com janeiro',
    (v) => num((104 - v) / (100 - v)) + ' vezes a altura',
    'Barras de R$ 100 e R$ 104. Meça cada uma a partir do começo da régua.',
  ],
  33: [
    'Viagens no mês',
    [5, 8, 10, 12, 15, 20],
    2,
    num,
    'Planos A e B',
    (v) => M(36 + v) + ' e ' + M(4 * v),
    'Plano A: R$ 36 mais R$ 1 por viagem. Plano B: R$ 4 por viagem.',
  ],
  40: [
    'Dias do colega em casa',
    [0, 10, 15, 30],
    0,
    num,
    'Parte de Dedé',
    (v) => M(2700 / (45 + v)),
    'R$ 180 divididos pelos dias somados. Dedé ficou 15 dias.',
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
    'Consumo em kWh',
    [90, 100, 120, 150, 180],
    3,
    num,
    'Conta de luz',
    (v) => M(0.8 * Math.min(v, 100) + Math.max(0, v - 100)),
    'R$ 0,80 por kWh até 100 e R$ 1 só no que passa.',
  ],
  43: [
    'Salário na CLT',
    [1200, 1500, 1800, 2000],
    0,
    M,
    'FGTS em 1 mês e em 12',
    (v) => M(v * 0.08) + ' e ' + M(v * 0.96),
    'A empresa deposita 8% do salário por mês.',
  ],
  44: [
    'Ponto do gráfico',
    [1, 2, 3, 4, 5, 6],
    3,
    num,
    'Saldo',
    (v) => M(200 * 1.1 ** (v - 1)),
    'O primeiro ponto é R$ 200. A cada mês, multiplique por 1,1.',
  ],
  45: [
    'Pagamento da fatura',
    [100, 200, 300, 400, 500],
    1,
    M,
    'Próxima fatura',
    (v) => M((500 - v) * 1.15),
    'O que faltou pagar dos R$ 500, com 15% de juros.',
  ],
  46: [
    'Pessoas enganadas',
    [1, 10, 50, 100, 500],
    0,
    num,
    'Dinheiro do golpista',
    (v) => M(90 * v),
    'R$ 90 de cada pessoa. A vaga nunca existiu.',
  ],
  47: [
    'Valor da bicicleta',
    [400, 800, 1200, 1600, 2000],
    4,
    M,
    'Indenização',
    (v) => M(v - 400),
    'Valor da bicicleta menos a franquia de R$ 400.',
  ],
  48: [
    'Preço no aplicativo',
    [80, 90, 92, 95, 110],
    0,
    M,
    'Lucro por bolo',
    (v) => M(v * 0.85 - 40),
    '85% do preço, que é o que o aplicativo repassa, menos R$ 40 de custo.',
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
  7: (v) => ({
    rows: [
      ['FGTS', 160 * v],
      ['Um salário', 2000],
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
      ['Depositado', 600],
      ['Saldo', 606.02 * 1.01 ** v],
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
      ['Imposto', impostoPorPrazo(v)],
      ['Fica', 100 - impostoPorPrazo(v)],
    ],
    tip: 'Divisão de R$ 100 de ganho',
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
      ['Janeiro', 100 - v],
      ['Junho', 104 - v],
    ],
    tip: 'Altura das barras no desenho',
    fmt: num,
  }),
  33: (v) => ({
    rows: [
      ['Plano A', 36 + v],
      ['Plano B', 4 * v],
    ],
  }),
  40: (v) => ({
    rows: [
      ['Dedé', 2700 / (45 + v)],
      ['Os outros', 180 - 2700 / (45 + v)],
    ],
  }),
  42: (v) => ({
    rows: [
      ['Até 100', 0.8 * Math.min(v, 100)],
      ['O que passa', Math.max(0, v - 100)],
    ],
  }),
  43: (v) => ({
    rows: [
      ['Na CLT', v * 0.08],
      ['De aprendiz', v * 0.02],
    ],
    tip: 'Depósito do FGTS em um mês',
  }),
  44: (v) => ({
    rows: [
      ['Curva', 200 * 1.1 ** (v - 1)],
      ['Reta', 180 + 20 * v],
    ],
    tip: 'A reta soma R$ 20 por mês',
  }),
  45: (v) => ({
    rows: [
      ['Faltou pagar', 500 - v],
      ['Próxima', (500 - v) * 1.15],
    ],
  }),
  46: (v) => ({
    rows: [
      ['Cada pessoa', 90],
      ['Golpista', 90 * v],
    ],
  }),
  47: (v) => ({
    rows: [
      ['Bicicleta', v],
      ['Indenização', v - 400],
    ],
  }),
  48: (v) => ({
    rows: [
      ['Preço', v],
      ['Lucro', v * 0.85 - 40],
    ],
  }),
}
