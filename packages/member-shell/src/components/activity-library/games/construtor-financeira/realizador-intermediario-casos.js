// O "Testar mudança" e o gráfico do relatório (3ª estrela) do intermediário do Realizador, com os casos
// próprios da revisão de 22/12/2026 (docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/
// jogos_casos_intermediario*.ts). Antes o Realizador usava os testes do Arquiteto, presos aos casos do
// Arquiteto e do Visionário de antes. Só o intermediário do Realizador lê este arquivo (pelo
// `experimentVI`/`chartVi` de visionario-intermediario.js e pelo realizador-intermediario-evidencias.js).
// Formato do teste: [rótulo, valores, índice inicial, formato, rótulo do resultado, resultado(valor), nota].
// ALVOS_RI[n] = [índice do cenário 1 (o relatório), índice do cenário 2 (o bônus)]: as duas condições que a
// pessoa registra antes de justificar; no cenário 2, o índice é de OUTROS_TESTES_RI[n] quando ele existe.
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

/** @type {Record<number, [string, number[], number, (v: number) => unknown, string, (v: number) => unknown, string]>} */
export const EXPERIMENTOS_RI = {
  // Grupo A
  1: [
    'Preço da furadeira',
    [180, 190, 210, 230, 260],
    1,
    M,
    'Saldo após a compra',
    (v) => M(230 - v),
    'R$ 230 recebidos pela bicicleta − preço da furadeira',
  ],
  4: [
    'Movimento de amanhã',
    [-120, -45, 0, 45, 120],
    4,
    M,
    'Conta após o movimento',
    (v) => M(950 + v),
    'R$ 950 de hoje + movimento de amanhã, com sinal',
  ],
  5: [
    'Entrega de A',
    [90, 110, 130, 150, 170],
    1,
    M,
    'Total de A',
    (v) => M(1890 + v),
    'Total de B fixo em R$ 2.040. Em A, some a entrega aos R$ 1.890.',
  ],
  6: [
    'Depósito do quarto mês',
    [0, 100, 200, 300, 500, 700],
    5,
    M,
    'Acumulado',
    (v) => M(2700 + v),
    'R$ 2.700 depois de três meses + depósito do quarto mês',
  ],
  7: [
    'Caixas separadas',
    [80, 120, 160, 180, 220],
    1,
    num,
    'Caixas vendidas',
    (v) => num(v * 0.25),
    '25% das caixas separadas',
  ],
  8: [
    'Abatimento em reais',
    [100, 120, 150, 165, 180],
    3,
    M,
    'Aluguel final',
    (v) => M(1650 - v),
    'R$ 1.650 do aluguel reajustado menos o abatimento',
  ],
  9: [
    'Base do mês 4',
    [1600, 1800, 2000, 2200, 2400],
    4,
    M,
    'Juros no mês 4',
    (v) => M(v * 0.02),
    'Base escolhida × 2%',
  ],
  10: [
    'Saque no fim do mês 1',
    [0, 80, 280, 580, 1080],
    0,
    M,
    'Saldo ao fim do mês 2',
    (v) => M((4080 - v) * 1.02),
    'Retire o saque dos R$ 4.080. Multiplique o que restou por 1,02.',
  ],
  11: [
    'Juros da parcela',
    [0, 100, 190, 260, 330],
    0,
    M,
    'Amortização',
    (v) => M(520 - v),
    'R$ 520 da parcela menos a parte de juros. Sem outros encargos.',
  ],
  12: [
    'Alta do supermercado',
    [0, 5, 8, 11, 14],
    1,
    pct,
    'Meses de compras pagos',
    (v) => num(888 / (800 * (1 + v / 100))),
    'R$ 888 do saldo divididos pelo novo custo do supermercado, que partiu de R$ 800',
  ],
  // Grupo B
  // Alta de R$ 500 sobre R$ 2.500. Relatório: R$ 100 de juros → 4%. Bônus: R$ 250 de juros → 10%.
  15: [
    'Parte da alta que veio de juros',
    [0, 25, 50, 100, 250, 500],
    0,
    M,
    'Taxa sobre o saldo inicial',
    (v) => pct((100 * v) / 2500),
    'Só os juros divididos pelos R$ 2.500 iniciais. O resto da alta de R$ 500 é depósito.',
  ],
  // 120% do CDI. Relatório: CDI de 7% → 8,4%. Bônus: CDI de 11% → 13,2%.
  18: [
    'CDI do período',
    [5, 6, 7, 8, 9, 10, 11],
    4,
    pct,
    'Taxa do contrato',
    (v) => pct(1.2 * v),
    'Um período · 120% do CDI',
  ],
  // Depósito de R$ 1.200. Relatório: saque de R$ 900 → R$ 300 no ciclo.
  19: [
    'Saque antes do aniversário',
    [0, 150, 300, 400, 600, 900, 1200],
    3,
    M,
    'Saldo que cumpre o ciclo',
    (v) => M(1200 - v),
    'Um depósito de R$ 1.200, sem outras movimentações.',
  ],
  // Venda R$ 1.100, compra R$ 1.200. Relatório: dividendo de R$ 64 → −R$ 36 (−3%). Bônus: R$ 200 → +R$ 100.
  23: [
    'Dividendos',
    [0, 20, 64, 100, 150, 200],
    4,
    M,
    'Resultado bruto e retorno',
    (v) => M(1100 + v - 1200) + ' · ' + pct(((1100 + v - 1200) / 1200) * 100),
    'Some os dividendos aos R$ 1.100 da venda e desconte os R$ 1.200 da compra. Compare o resultado com o valor investido.',
  ],
  // Grupo C
  // Reserva de R$ 3.240 menos a tarifa, comparada com as compras de R$ 3.180.
  25: [
    'Tarifa',
    [0, 30, 60, 90, 120, 150],
    2,
    M,
    'Variação real',
    (v) => pct(((3240 - v) / 3180 - 1) * 100),
    'Saldo de R$ 3.240 menos a tarifa. Divida pelas compras do mês, R$ 3.180, e compare com uma compra inteira.',
  ],
  // R$ 4.840 trazidos para hoje a 10% ao mês.
  26: [
    'Meses até receber R$ 4.840',
    [0, 1, 2, 3, 4],
    2,
    num,
    'Equivalente hoje',
    (v) => M(4840 / 1.1 ** v),
    'Cada mês a mais até o pagamento divide o valor por 1,10 mais uma vez.',
  ],
  // Plano A: R$ 49 de chip e ativação + R$ 39 por mensalidade. Plano B: R$ 270.
  27: [
    'Mensalidades de A',
    [1, 2, 3, 4, 5, 6],
    5,
    num,
    'Custo de A',
    (v) => M(49 + 39 * v),
    'R$ 49 de chip e ativação + R$ 39 por mês. B custa R$ 270.',
  ],
  // Capital de R$ 2.500.
  28: [
    'Saldo final',
    [2500, 2560, 2620, 2650, 2710],
    3,
    M,
    'Juros e taxa do período',
    (v) => M(v - 2500) + ' · ' + pct(((v - 2500) / 2500) * 100),
    'Subtraia o capital de R$ 2.500. Para a taxa, divida o ganho pelo capital. Confira a grandeza pedida.',
  ],
  // Educa+ com 60 créditos e RendA+ com 240, começando juntos.
  33: [
    'Meses pagos',
    [0, 30, 54, 60, 66, 90, 120],
    2,
    num,
    'Parcelas restantes ao todo',
    (v) => num(Math.max(0, 60 - v) + 240 - v),
    'Duas rendas que começaram juntas, com 60 e 240 créditos mensais.',
  ],
  // Grupo D
  40: [
    'Rendimentos recebidos',
    [0, 40, 90, 150, 190, 230],
    4,
    M,
    'Resultado bruto',
    (v) => M(2250 + v - 2400),
    'R$ 2.250 da venda + rendimentos − R$ 2.400 da compra',
  ],
  41: [
    'Meta Selic anual',
    [5, 6, 7, 7.5, 8.5, 9, 11],
    1,
    pct,
    'Adicional antes da TR',
    (v) => (v > 8.5 ? '0,5% ao mês' : pct(v * 0.7) + ' ao ano¹'),
    'Depósitos novos. ¹ A referência anual ainda precisa virar mensal. Observe quando a regra muda.',
  ],
  42: [
    'Limite global restante',
    [200, 240, 260, 285, 300, 350],
    5,
    (v) => M(v) + ' mil',
    'Fora da cobertura',
    (v) => (v >= 285 ? 'R$ 0' : M(285 - v) + ' mil'),
    'Em conglomerados independentes, cada depósito cabe no seu teto. Compare os R$ 285 mil somados com o limite global ainda livre.',
  ],
  43: [
    'Prazo em meses',
    [6, 7, 8, 9, 10, 12, 15],
    5,
    num,
    'Aporte mínimo mensal',
    (v) => M(Math.ceil(360000 / v) / 100),
    'R$ 3.600 divididos pelo prazo. Arredonde para cima no centavo.',
  ],
  44: [
    'Base dos juros',
    ['Inicial', 'Atualizada'],
    1,
    String,
    'Saldo em quatro meses',
    (v) => M(v === 'Inicial' ? 5300 : 5000 * 1.015 ** 4),
    'R$ 5.000 a 1,5% ao mês, sem novos movimentos. Subtraia os saldos para comparar.',
  ],
  45: [
    'Alta dos preços',
    [0, 4, 6, 9, 11, 14],
    1,
    pct,
    'Variação real',
    (v) => pct((109 / (100 + v) - 1) * 100),
    'O saldo cresce 9%. Compare o fator 1,09 com o fator dos preços.',
  ],
  46: [
    'Atraso em meses',
    [0, 1, 2, 3],
    0,
    num,
    'Mês da liberação',
    (v) => 'Mês ' + (10 + v),
    'A parcela vence no fim do mês 11. Compare o mês da liberação com o vencimento e com a sobra de um mês.',
  ],
  47: [
    'Perda por saco',
    [0, 2, 5, 8, 10, 15],
    0,
    pct,
    'Sacos e custo com frete',
    (v) => {
      const q = Math.ceil(3400 / (1200 * (1 - v / 100)))
      return q + ' × 1.200 g · ' + M(q * 58 + 12)
    },
    'Desconte a perda de cada saco. Divida 3.400 g pelo peso útil e arredonde para cima. Some R$ 12 uma vez, além dos R$ 58 por saco.',
  ],
  48: [
    'Alta após a perda',
    [0, 10, 20, 25, 30, 40],
    0,
    pct,
    'Valor recuperado',
    (v) => M(1800 * (1 + v / 100)),
    'A alta parte de R$ 1.800. A meta é voltar aos R$ 2.400 da compra.',
  ],
}

/** @type {Record<number, [string, (string | number)[], ...unknown[]]>} */
export const OUTROS_TESTES_RI = {
  // Grupo A
  1: [
    'O que Sueli aceita',
    ['Só dinheiro', 'A bicicleta'],
    0,
    String,
    'Como conseguir a furadeira',
    (a) => (a === 'A bicicleta' ? 'Troca direta, sem o vizinho' : 'Vender ao vizinho e pagar'),
    'Compare os dois caminhos antes de vender. Se Joel entregar a bicicleta a Sueli, não poderá vendê-la ao vizinho.',
  ],
  5: [
    'Desconto no Pix em B',
    [0, 20, 40, 60, 80],
    0,
    M,
    'Total de B',
    (v) => M(2040 - v),
    'R$ 2.040 de B menos o desconto. Em A, a entrega volta a R$ 110.',
  ],
  7: [
    'Fatia vendida das separadas',
    [10, 20, 25, 30],
    2,
    pct,
    'Caixas vendidas',
    (v) => num((180 * v) / 100),
    'Base fixa de 180 caixas separadas',
  ],
  9: [
    'Regra dos juros',
    ['Simples', 'Compostos'],
    0,
    String,
    'Juros do segundo mês',
    (a) => (a === 'Simples' ? M(2400 * 0.02) : M(2400 * 1.02 * 0.02)),
    'R$ 2.400 a 2% ao mês. Veja qual base cada regra usa no segundo mês.',
  ],
  12: [
    'Rendimento da reserva',
    [3, 5, 8, 11],
    3,
    pct,
    'Meses de compras pagos',
    (v) => num((800 * (1 + v / 100)) / 840),
    'Supermercado de R$ 800 com alta de 5%. Compare o saldo com esse custo novo.',
  ],
  // Grupo B
  19: [
    'Momento do saque',
    ['Antes', 'Depois'],
    0,
    String,
    'Saldo que completa o ciclo',
    (a) => (a === 'Antes' ? M(800) : M(1200)),
    'O saque é de R$ 400. Mude o dia da retirada em relação ao crédito do rendimento e confira a base.',
  ],
  // Grupo C
}

export const GRAFICOS = {
  25: (v) => ({
    rows: [
      ['Líquido', 3240 - v],
      ['Compras', 3180],
    ],
  }),
  26: (v) => ({
    rows: [
      ['Hoje', 4840 / 1.1 ** v],
      ['Na data', 4840],
    ],
  }),
  27: (v) => ({
    rows: [
      ['Plano A', 49 + 39 * v],
      ['Plano B', 270],
    ],
  }),
  28: (v) => ({
    rows: [
      ['Capital', 2500],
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
  // Grupo D
  42: [
    'Organização dos emissores',
    ['Mesmo conglomerado', 'Conglomerados independentes'],
    1,
    String,
    'Total coberto',
    (v) => (v === 'Mesmo conglomerado' ? 'R$ 250 mil' : 'R$ 285 mil'),
    'CDB de R$ 210 mil e LCI de R$ 75 mil, elegíveis. Teto de R$ 250 mil por conglomerado, janela global livre.',
  ],
}

export const GRAFICOS_RI = {
  // Grupo A
  1: (v) => ({
    rows: [
      ['Receita', 230],
      ['Preço', v],
    ],
    tip: v > 230 ? `Faltam ${M(v - 230)}` : v === 230 ? 'Sem troco' : `Troco de ${M(230 - v)}`,
  }),
  4: (v) => ({
    rows: [
      ['Hoje', 950],
      ['Amanhã', 950 + v],
    ],
  }),
  5: (v) => ({
    rows: [
      ['Loja A', 1890 + v],
      ['Loja B', 2040],
    ],
  }),
  6: (v) => ({
    rows: [
      ['Após 3 meses', 2700],
      ['Após o 4º', 2700 + v],
    ],
  }),
  7: (v) => ({
    rows: [
      ['Separadas', v],
      ['Vendidas', v * 0.25],
    ],
    fmt: (x) => `${num(x)} caixas`,
  }),
  8: (v) => ({
    rows: [
      ['Início', 1500],
      ['Agora', 1650 - v],
    ],
  }),
  9: (v) => ({
    rows: [
      ['Base', v],
      ['Juros', v * 0.02],
    ],
  }),
  10: (v) => ({
    rows: [
      ['Após saque', 4080 - v],
      ['Mês 2', (4080 - v) * 1.02],
    ],
  }),
  11: (v) => ({
    rows: [
      ['Juros', v],
      ['Amortização', 520 - v],
    ],
    tip: 'Parcela de R$ 520',
  }),
  12: (v) => ({
    rows: [
      ['Saldo', 888],
      ['Supermercado', 800 * (1 + v / 100)],
    ],
  }),
  // Grupo B
  15: (v) => ({
    rows: [
      ['Juros', v],
      ['Depósito', 500 - v],
    ],
  }),
  18: (v) => ({
    rows: [
      ['CDI', v],
      ['Contrato', 1.2 * v],
    ],
    fmt: pct,
  }),
  19: (v) => ({
    rows: [
      ['Retirada', v],
      ['Na conta', 1200 - v],
    ],
  }),
  23: (v) => ({
    rows: [
      ['Compra', 1200],
      ['Recebido', 1100 + v],
    ],
  }),
  // Grupo C
  25: (v) => ({
    rows: [
      ['Líquido', 3240 - v],
      ['Compras', 3180],
    ],
  }),
  26: (v) => ({
    rows: [
      ['Hoje', 4840 / 1.1 ** v],
      ['Na data', 4840],
    ],
  }),
  27: (v) => ({
    rows: [
      ['Plano A', 49 + 39 * v],
      ['Plano B', 270],
    ],
  }),
  28: (v) => ({
    rows: [
      ['Capital', 2500],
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
  // Grupo D
  40: (v) => ({
    rows: [
      ['Compra', 2400],
      ['Recebido', 2250 + v],
    ],
  }),
  41: (v) => ({
    rows: [
      ['Meta Selic', v],
      ['Referência anual', v > 8.5 ? 0 : v * 0.7],
    ],
    tip: v > 8.5 ? 'Acima de 8,5% ao ano, a regra é outra' : '70% da meta, ao ano',
    fmt: pct,
  }),
  42: (v) => ({
    rows: [
      ['Total', 285],
      [
        'Coberto',
        typeof v === 'number' ? Math.min(v, 285) : v === 'Mesmo conglomerado' ? 250 : 285,
      ],
    ],
    fmt: mil,
  }),
  43: (v) => ({
    rows: [
      ['Aportes', (Math.ceil(360000 / v) * v) / 100],
      ['Faltava', 3600],
    ],
    tip: 'Total de ' + v + ' aportes, com arredondamento para cima',
  }),
  44: () => ({
    rows: [
      ['Simples', 300],
      ['Compostos', 5000 * 1.015 ** 4 - 5000],
    ],
    tip: 'Juros acumulados em quatro meses',
  }),
  45: (v) => ({
    rows: [
      ['Saldo', 109],
      ['Preços', 100 + v],
    ],
    tip: 'Índices com base 100',
    fmt: num,
  }),
  46: (v) => ({
    rows: [
      ['Liberação', 10 + v],
      ['Vencimento', 11],
    ],
    fmt: (x) => 'Mês ' + x,
  }),
  47: (v) => ({
    rows: [
      ['3 sacos', 3600 * (1 - v / 100)],
      ['Pedido', 3400],
    ],
    tip: 'Peso útil depois das perdas',
    fmt: (x) => num(x) + ' g',
  }),
  48: (v) => ({
    rows: [
      ['Compra', 2400],
      ['Após alta', 1800 * (1 + v / 100)],
    ],
  }),
}

/** @type {Record<number, [number, number]>} */
export const ALVOS_RI = {
  // Grupo A
  1: [4, 1], // 260 (Sueli pede R$ 260) · 'A bicicleta' (troca direta)
  4: [1, 0], // −45 (tarifa, restituição adiada) · −120 (os R$ 120 viram cobrança)
  5: [3, 3], // entrega 150 (empate) · desconto de 60 no Pix em B
  6: [2, 1], // depósito de 200 · caução de 2.800 pede só 100
  7: [3, 1], // 180 separadas · 20% das 180
  8: [1, 4], // abatimento de 120 · abatimento de 180
  9: [2, 1], // base de 2.000 · juros compostos
  10: [3, 4], // saque de 580 · saque de 1.080
  11: [2, 1], // 190 de juros · 100 de juros
  12: [3, 0], // supermercado +11% · reserva rende só 3%
  // Grupo B
  15: [3, 4],
  18: [2, 6],
  19: [5, 1],
  23: [2, 5],
  // Grupo C
  25: [3, 1],
  26: [3, 1],
  27: [3, 2],
  28: [2, 4],
  33: [5, 4],
  // Grupo D
  40: [3, 2], // R$ 150 de rendimentos; R$ 90 no bônus
  41: [3, 6], // meta de 7,5%; 11% no bônus
  42: [1, 0], // R$ 240 mil livres; no bônus, "Mesmo conglomerado" (OUTROS_TESTES)
  43: [1, 3], // 7 meses; 9 meses no bônus
  44: [0, 0], // base inicial (juros simples) nos dois cenários
  45: [4, 3], // preços +11%; +9% no bônus
  46: [1, 3], // um mês de atraso; três no bônus
  47: [3, 5], // perda de 8%; 15% no bônus
  48: [3, 5], // alta de 25%; 40% no bônus
}

/** A tabela que o player passa ao `experimentVI` e ao `chartVi` no intermediário do Realizador. */
export const CASOS_DO_REALIZADOR = {
  experimentos: EXPERIMENTOS_RI,
  outros: OUTROS_TESTES_RI,
  graficos: GRAFICOS_RI,
}
