// A prova da 3ª rodada (o relatório) do básico do Realizador, com os casos próprios de adulto da revisão de
// 22/12/2026 (docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/jogos_casos_basico*.ts).
// Antes, o realizador.js montava a investigação com os testes e as fontes do Visionário (`testsV` e `refsV`
// de visionario.js) e a prática de realizador-pratica.json, todos presos aos casos do Visionário, que o
// Realizador repetia. Agora cada relatório novo tem o seu teste (ou as suas duas fontes) com a situação e os
// números do caso. Só o Realizador básico lê este arquivo: o Visionário continua com `testsV` e `refsV`.
// A investigação é AVALIADA: o servidor compara o índice do valor registrado (`investigation` do gabarito)
// com a posição da prática no teste ((prática − mínimo) ÷ passo) ou com a posição do documento certo nas
// fontes (`reverse` em realizador.js). Cada teste novo tem o MESMO número de posições (`testLimit` da rodada)
// e a prática no MESMO índice de antes, então o gabarito não muda; o teste do member-shell
// (tests/realizador-basico-laboratorios.test.ts) confere os dois. Os jogos 30, 31, 42 e 44 a 47 são só do
// Realizador (25/12/2026): neles o gabarito e o `testLimit` foram escritos junto com o caso.
//
// TESTES_R[n] = [rótulo do controle, mínimo, máximo, passo, inicial, formato, contexto (lido no Ouvir),
//   ler(x) → [nome do resultado, resultado, conta, sentido]]
// PRATICA_R[n] = [valor da prática, tarefa curta que diz o que testar]
// FONTES_R[n] = [pergunta, título do documento que responde, dado dele, título do outro documento, dado
//   dele, explicação que aparece depois de escolher qualquer um dos dois]
import { mil as milNaEscala, num, pct, M as reaisNaEscala } from './arquiteto-calculos'
import { comEscala } from './escala-do-dinheiro'

// Os valores do caso nunca passam pela escala do laboratório.
const M = (x) => comEscala(1, () => reaisNaEscala(x))
const mil = (x) => comEscala(1, () => milNaEscala(x))
const saldo = (v) =>
  Math.abs(v) < 0.005 ? 'O valor é exato.' : `${(v > 0 ? 'Sobram ' : 'Faltam ') + M(Math.abs(v))}.`
const prazo = (x, y) =>
  x === y
    ? 'No limite da data.'
    : x > y
      ? 'O dinheiro chega tarde.'
      : 'O dinheiro chega antes do uso.'

export const TESTES_R = {
  1: [
    'Preço de uma mesa',
    250,
    450,
    50,
    300,
    M,
    'Duas mesas e duas cadeiras de R$ 150. Júlio tem R$ 900.',
    (x) => ['Custo da compra', M(2 * x + 300), `2 × ${M(x)} + R$ 300`, saldo(600 - 2 * x)],
  ],
  2: [
    'Valor devolvido',
    0,
    1200,
    100,
    0,
    M,
    'Helena pagou R$ 1.200 por Pix à oficina, sem tarifa.',
    (x) => [
      'Saída líquida',
      M(1200 - x),
      `R$ 1.200 − ${M(x)}`,
      `A oficina fica com ${M(1200 - x)} do pagamento.`,
    ],
  ],
  3: [
    'Preço da câmara de ar',
    20,
    200,
    4,
    100,
    M,
    'A bicicleta funciona. O kit de pneus anunciado custa R$ 190.',
    (x) => [
      'Diferença',
      M(Math.abs(190 - x)),
      `Kit de R$ 190 e câmara de ${M(x)}`,
      x < 190
        ? 'A câmara custa menos e resolve o problema.'
        : 'O kit custa menos. Confira se serve na bicicleta.',
    ],
  ],
  4: [
    'Fatura de junho',
    200,
    700,
    50,
    350,
    M,
    'Maio fechou com R$ 450. A restituição ainda não caiu.',
    (x) => ['Saldo após a fatura', M(450 - x), `R$ 450 − ${M(x)}`, saldo(450 - x)],
  ],
  5: [
    'Pessoas',
    5,
    25,
    1,
    12,
    num,
    'Uma cápsula por pessoa. Pacotes de 6 por R$ 15 ou de 10 por R$ 22.',
    (x) => {
      const a = Math.ceil(x / 6),
        b = Math.ceil(x / 10)
      return [
        'Pedidos A e B',
        `${M(a * 15)} e ${M(b * 22)}`,
        `${a} × R$ 15 ou ${b} × R$ 22`,
        `Cápsulas de sobra · A ${6 * a - x} e B ${10 * b - x}.`,
      ]
    },
  ],
  6: [
    'Prazo em meses',
    1,
    8,
    1,
    4,
    num,
    'Caução de R$ 3.000 e R$ 1.200 já guardados. Sem juros.',
    (x) => [
      'Depósito mensal médio',
      M(1800 / x),
      `(R$ 3.000 − R$ 1.200) ÷ ${x}`,
      'Ajuste os centavos no último depósito, se necessário.',
    ],
  ],
  7: [
    'Parte para o cartão',
    0,
    100,
    10,
    30,
    pct,
    'A reserva recebe metade do que sobra dos R$ 2.400.',
    (x) => [
      'Valor para a reserva',
      M((2400 - 24 * x) / 2),
      `(R$ 2.400 − ${M(24 * x)}) ÷ 2`,
      `A reserva recebe ${pct((100 - x) / 2)} do total.`,
    ],
  ],
  8: [
    'Alta após o desconto',
    0,
    50,
    5,
    20,
    pct,
    'A mensalidade caiu de R$ 150 para R$ 120.',
    (x) => {
      const d = 150 - (120 + 1.2 * x)
      return [
        'Mensalidade reajustada',
        M(120 + 1.2 * x),
        `R$ 120 + ${M(1.2 * x)}`,
        Math.abs(d) < 0.005
          ? 'Voltou exatamente aos R$ 150.'
          : d > 0
            ? `Ainda abaixo dos R$ 150 em ${M(d)}.`
            : `Acima dos R$ 150 em ${M(-d)}.`,
      ]
    },
  ],
  9: [
    'Meses',
    0,
    10,
    1,
    3,
    num,
    'Empréstimo de R$ 3.000 a juros simples de 2% ao mês.',
    (x) => [
      'Dívida',
      M(3000 + 60 * x),
      `R$ 3.000 + ${x} × R$ 60`,
      `Juros acumulados · ${M(60 * x)}`,
    ],
  ],
  10: [
    'Meses',
    0,
    6,
    1,
    1,
    num,
    'Empréstimo de R$ 1.000 a juros compostos de 10% ao mês, sem pagamentos.',
    (x) => [
      'Dívida ao fim do período',
      M(1000 * 1.1 ** x),
      `R$ 1.000 × 1,10 elevado a ${x}`,
      'Esse valor vira a base do mês seguinte.',
    ],
  ],
  11: [
    'Juros da primeira parcela',
    0,
    180,
    18,
    36,
    M,
    'Uma parcela de R$ 264 tem só juros e amortização.',
    (x) => [
      'Quanto abate da dívida',
      M(264 - x),
      `R$ 264 − ${M(x)}`,
      'A parte que paga juros não reduz a dívida.',
    ],
  ],
  12: [
    'Valor das compras',
    720,
    1000,
    40,
    800,
    M,
    'Helena tem R$ 800 para as compras do mês.',
    (x) => ['Saldo após as compras', M(800 - x), `R$ 800 − ${M(x)}`, saldo(800 - x)],
  ],
  14: [
    'Valor da madeira',
    4,
    36,
    4,
    12,
    mil,
    'Os móveis prontos somam R$ 50 mil. A madeira só foi usada neles.',
    (x) => [
      'Custo já incluído',
      mil(x),
      `Somar a madeira outra vez daria ${mil(50 + x)}.`,
      'O valor dos móveis prontos segue em R$ 50 mil.',
    ],
  ],
  15: [
    'Prazo de acesso em dias',
    0,
    120,
    10,
    30,
    num,
    'A mudança exige R$ 2.000 no dia 45. O dinheiro é liberado de uma vez.',
    (x) => [
      'Disponível no dia 45',
      M(x <= 45 ? 2000 : 0),
      `Liberação no dia ${x} · uso no dia 45`,
      prazo(x, 45),
    ],
  ],
  16: [
    'Mês do resgate',
    2,
    9,
    1,
    4,
    num,
    'A matrícula de Helena vence no fim do mês 5.',
    (x) => [
      'Liberação',
      `Mês ${x}`,
      `Distância até o vencimento em meses · ${Math.abs(5 - x)}`,
      prazo(x, 5),
    ],
  ],
  // testLimit 12, investigation 12: (1.200 − 0) ÷ 100 = 12.
  19: [
    'Valor na poupança',
    0,
    1200,
    100,
    400,
    M,
    'Helena separou R$ 1.200 para a reserva. O que não vai para a poupança fica numa conta sem rendimento.',
    (x) => [
      'Na conta sem rendimento',
      M(1200 - x),
      `R$ 1.200 − ${M(x)}`,
      `Total da reserva · ${M(1200)}, em qualquer divisão.`,
    ],
  ],
  // testLimit 10, investigation 4: (150 − 30) ÷ 30 = 4. Empate com R$ 150 de dividendos.
  23: [
    'Dividendos',
    30,
    330,
    30,
    90,
    M,
    'Júlio comprou as ações por R$ 1.800 e vendeu por R$ 1.650, sem custos.',
    (x) => [
      'Resultado total',
      M(x - 150),
      `R$ 1.650 + ${M(x)} − R$ 1.800`,
      x === 150
        ? 'Os dividendos cobrem exatamente a queda do preço.'
        : x > 150
          ? 'Os dividendos cobrem a queda do preço.'
          : 'A queda do preço ainda pesa mais.',
    ],
  ],
  // testLimit 8, investigation 2: (4.000 − 3.600) ÷ 200 = 2. Com a cesta em 4.000: ganho real de 10%.
  25: [
    'Preço final da cesta',
    3600,
    5200,
    200,
    4400,
    M,
    'Saldo líquido de R$ 4.400 depois de imposto e taxas. A cesta custava R$ 4.000 no início.',
    (x) => [
      'Ganho real',
      pct((4400 / x - 1) * 100),
      `(R$ 4.400 ÷ ${M(x)} − 1) × 100`,
      `Cestas que o saldo compra · ${num(4400 / x)}`,
    ],
  ],
  // testLimit 16, investigation 8: (2.200 − 2.180) ÷ 2,5 = 8. Equivalente no mês 2: 2.000 × 1,05 × 1,05 = 2.205.
  26: [
    'Proposta no mês 2',
    2180,
    2220,
    2.5,
    2190,
    M,
    'R$ 2.000 hoje, atualizados a 5% ao mês com juros compostos.',
    (x) => [
      'Diferença',
      M(x - 2205),
      `${M(x)} − (R$ 2.000 × 1,05 × 1,05)`,
      x === 2205
        ? 'Valores equivalentes.'
        : x < 2205
          ? 'Receber hoje vale mais no mês 2.'
          : 'A proposta futura vale mais.',
    ],
  ],
  // testLimit 2, investigation 2: (3 − 1) ÷ 1 = 2. Três meses: 29,90 + 2 × 119,90 = 269,70.
  27: [
    'Meses de academia',
    1,
    3,
    1,
    1,
    num,
    'Primeiro mês por R$ 29,90 e os seguintes por R$ 119,90 cada.',
    (x) => [
      'Gasto acumulado',
      M(29.9 + 119.9 * (x - 1)),
      `R$ 29,90 + ${x - 1} × R$ 119,90`,
      'Confira a fidelidade no canal oficial. Código de acesso não se passa a ninguém.',
    ],
  ],
  // testLimit 10, investigation 5: (25 − 0) ÷ 5 = 5. 25% de 480 = 120 de economia, 360 a pagar.
  28: [
    'Desconto',
    0,
    50,
    5,
    10,
    pct,
    'Passagem de R$ 480. Compare a economia com o valor a pagar.',
    (x) => ['Economia', M(4.8 * x), `R$ 480 × ${pct(x)}`, `A pagar · ${M(480 - 4.8 * x)}`],
  ],
  // testLimit 10, investigation 5: (6.500 − 4.000) ÷ 500 = 5. Ano de R$ 78.000, sobram R$ 3.000.
  31: [
    'Faturamento por mês',
    4000,
    9000,
    500,
    5000,
    M,
    'Em 2026, o MEI pode faturar até R$ 81 mil no ano. A loja abre os 12 meses.',
    (x) => [
      'Faturamento do ano',
      M(12 * x),
      `12 × ${M(x)}`,
      12 * x > 81000
        ? `Passa do limite em ${M(12 * x - 81000)}.`
        : `Cabe no limite. Sobram ${M(81000 - 12 * x)}.`,
    ],
  ],
  33: [
    'Anos de renda',
    1,
    20,
    1,
    5,
    num,
    'Depois da conversão, o título de Júlio paga 12 parcelas por ano.',
    (x) => [
      'Parcelas mensais',
      num(x * 12),
      `${x} × 12`,
      'Essas parcelas só começam depois da data de conversão.',
    ],
  ],
  40: [
    'Custos totais',
    12,
    42,
    5,
    12,
    M,
    'Helena comprou 10 cotas por R$ 850, vendeu por R$ 810 e recebeu R$ 72 de rendimentos.',
    (x) => [
      'Resultado líquido',
      M(32 - x),
      `R$ 810 + R$ 72 − R$ 850 − ${M(x)}`,
      'Compare os custos com o ganho bruto de R$ 32.',
    ],
  ],
  // testLimit 10, investigation 6: (840 − 600) ÷ 40 = 6. 35% de 2.400 = 840.
  42: [
    'Nova parcela',
    600,
    1000,
    40,
    720,
    M,
    'Renda de R$ 2.400 depois dos descontos. Margem de 35%, sem outra parcela.',
    (x) => [
      'Fica para o mês',
      M(2400 - x),
      `R$ 2.400 − ${M(x)}`,
      x === 840
        ? 'A parcela usa a margem inteira.'
        : x < 840
          ? `Ainda sobram ${M(840 - x)} de margem.`
          : `Passa da margem em ${M(x - 840)}.`,
    ],
  ],
  43: [
    'Conserto',
    0,
    400,
    20,
    0,
    M,
    'Júlio tem R$ 3.100, com R$ 2.200 de fixos, R$ 400 da reserva e R$ 300 do curso já separados.',
    (x) => ['Saldo livre', M(200 - x), `R$ 200 − ${M(x)}`, saldo(200 - x)],
  ],
  // testLimit 8, investigation 2: (200 − 150) ÷ 25 = 2. 12 × 200 = 2.400, desconto de 1.600.
  44: [
    'Parcela do acordo',
    150,
    350,
    25,
    250,
    M,
    'Dívida de R$ 4.000. O acordo tem 12 parcelas iguais.',
    (x) => [
      'Total do acordo',
      M(12 * x),
      `12 × ${M(x)}`,
      12 * x < 4000
        ? `São ${M(4000 - 12 * x)} a menos que a dívida.`
        : `São ${M(12 * x - 4000)} a mais que a dívida.`,
    ],
  ],
  // testLimit 10, investigation 4: 4% de 1.500 = 60, aluguel de 1.560 e 720 a mais no ano.
  45: [
    'Reajuste',
    0,
    10,
    1,
    0,
    pct,
    'Aluguel de R$ 1.500. O novo valor vale por 12 meses.',
    (x) => [
      'Novo aluguel',
      M(1500 + 15 * x),
      `R$ 1.500 + ${M(15 * x)}`,
      x ? `No ano, são ${M(180 * x)} a mais.` : 'O aluguel não muda.',
    ],
  ],
  // testLimit 10, investigation 5: (7.000 − 2.000) ÷ 1.000 = 5. Multa de 2.800, 9.800 ao todo.
  46: [
    'Depósitos no FGTS',
    2000,
    12000,
    1000,
    3000,
    M,
    'Demissão sem justa causa. A multa é de 40% dos depósitos, e quem paga é a empresa.',
    (x) => ['Multa', M(0.4 * x), `40% de ${M(x)}`, `Com os depósitos, são ${M(1.4 * x)}.`],
  ],
}

/** @type {Record<number, [number, string]>} */
export const PRATICA_R = {
  1: [350, 'Teste a compra com cada mesa a R$ 350.'],
  2: [300, 'Simule uma devolução de R$ 300 e confira o que saiu da conta de Helena.'],
  3: [36, 'Confira quanto Júlio economiza comprando só a câmara de R$ 36.'],
  4: [500, 'Teste uma fatura de R$ 500 sem contar com a restituição.'],
  5: [20, 'Compare os dois pedidos para uma equipe de 20 pessoas.'],
  6: [2, 'Encurte o prazo para dois meses. Quanto Júlio precisa guardar por mês?'],
  7: [50, 'Mande metade para o cartão. Confira quanto vai para a reserva.'],
  8: [25, 'Encontre a alta que devolve a mensalidade a R$ 150.'],
  9: [5, 'Leve a simulação de Júlio até o fim do mês 5.'],
  10: [2, 'Descubra a base do terceiro mês pela dívida ao fim do segundo.'],
  11: [72, 'Teste uma primeira parcela com R$ 72 de juros.'],
  12: [880, 'Veja se R$ 800 ainda pagam compras de R$ 880.'],
  14: [20, 'Confira a dupla contagem com R$ 20 mil de madeira.'],
  15: [90, 'Teste um prazo de acesso de 90 dias para uma mudança no dia 45.'],
  16: [7, 'Confira o risco de prazo com o resgate no mês 7.'],
  19: [1200, 'Passe toda a reserva para a poupança. O total da reserva mudou?'],
  23: [150, 'Encontre o valor de dividendos que deixa o resultado em zero.'],
  25: [4000, 'Deixe a cesta no preço do início e confira o ganho real.'],
  26: [2200, 'Compare a proposta de R$ 2.200 com o valor de hoje levado ao mês 2.'],
  27: [3, 'Confira quanto Helena gasta nos três meses da fidelidade.'],
  28: [25, 'Aplique 25% de desconto e separe a economia do valor a pagar.'],
  31: [6500, 'Teste R$ 6.500 por mês e veja se o ano cabe no limite.'],
  33: [20, 'Conte as parcelas dos 20 anos de renda do RendA+.'],
  40: [27, 'Teste o resultado com R$ 27 de custos totais.'],
  42: [840, 'Procure a parcela que usa a margem inteira.'],
  43: [340, 'Confira o saldo livre com um conserto de R$ 340.'],
  44: [200, 'Teste uma parcela de R$ 200 e veja o desconto sobre a dívida.'],
  45: [4, 'Aplique um reajuste de 4% e veja quanto o aluguel sobe no ano.'],
  46: [7000, 'Calcule a multa de quem tem R$ 7.000 de depósitos no FGTS.'],
}

export const FONTES_R = {
  13: [
    'A meta Selic mudou nesta reunião do Copom?',
    'Comunicado do Copom',
    'A meta Selic foi mantida na reunião desta semana.',
    'Aviso do banco',
    'Os juros do cheque especial passam de 7% para 8% ao mês.',
    'O banco define o preço do próprio crédito. A meta Selic é decidida pelo Copom.',
  ],
  17: [
    'Como é calculado o rendimento deste CDB?',
    'Nota de aplicação',
    'O CDB rende 100% do CDI de cada dia útil, sem taxa anual fixa.',
    'Rendimento do ano anterior',
    'No ano passado, este CDB rendeu 11,2%.',
    'A nota de aplicação traz a regra. O resultado passado fala de um período que já terminou.',
  ],
  18: [
    'Por que IPCA e IGP-M subiram percentuais diferentes?',
    'Nota sobre os índices',
    'O IPCA acompanha preços ao consumidor. O IGP-M mistura preços ao produtor, ao consumidor e da construção.',
    'Resumo do ano',
    'O IPCA subiu 4,8% e o IGP-M, 6,1% em doze meses.',
    'Os números mostram a diferença. O que cada índice mede ajuda a explicar por quê.',
  ],
  20: [
    'Quem paga o Prefixado de Júlio no vencimento?',
    'Ficha do título',
    'Título público federal emitido pelo Tesouro Nacional, com vencimento em 2031.',
    'Nota de negociação',
    'Compra registrada pelo aplicativo do banco digital, que guarda o título em nome de Júlio.',
    'Quem emite o título assume a dívida. O banco só executou a compra.',
  ],
  21: [
    'O CDB torna Helena sócia do banco?',
    'Termo do CDB',
    'Certificado de Depósito Bancário emitido pelo Banco Ipê, com vencimento em dois anos.',
    'Página da corretora',
    'A corretora também vende ações da construtora Pilar.',
    'O contrato diz se é dívida ou participação. A vitrine da corretora junta produtos diferentes.',
  ],
  22: [
    'O fundo multimercado do anúncio tem a cobertura do FGC?',
    'Regras do FGC',
    'Cotas de fundos de investimento não estão entre os créditos cobertos pelo FGC.',
    'Cadastro do banco',
    'O banco que vende o fundo é associado ao FGC.',
    'Confira se o produto é coberto, além de a instituição ser associada.',
  ],
  24: [
    'A que se refere a alta de 8% do post?',
    'Legenda do gráfico',
    'Índice acompanhado · Ibovespa. Variação da carteira teórica no ano · 8%.',
    'Perfil da empresa',
    'A B3 opera o ambiente de negociação de ações e de outros ativos.',
    'A legenda diz o que foi medido. O perfil descreve a empresa.',
  ],
  29: [
    'Quem supervisiona a oferta de ações da varejista?',
    'Atribuições dos órgãos',
    'A CVM supervisiona o mercado de valores mobiliários, inclusive as ofertas públicas de ações.',
    'Notícia sobre o banco digital',
    'O Banco Central acompanha a situação do banco digital.',
    'Procure a atividade fiscalizada. A palavra banco não decide uma questão sobre ações.',
  ],
  30: [
    'O que foi descontado da segunda parcela de Helena?',
    'Contracheque de dezembro',
    'Décimo terceiro de R$ 3.000. Adiantado em novembro, R$ 1.500. INSS, R$ 248,60.',
    'Aviso da empresa',
    'A segunda parcela cai na conta até o dia 20 de dezembro.',
    'O contracheque mostra cada desconto. O aviso só diz a data do pagamento.',
  ],
  32: [
    'Por quanto o Prefixado de Helena pode ser vendido hoje?',
    'Preço de resgate do dia',
    'Valor de venda disponível agora · R$ 1.164 por título.',
    'Nota da compra',
    'Valor pago na compra · R$ 1.200 por título.',
    'O preço da compra não fixa o preço de venda antes do vencimento.',
  ],
  34: [
    'O dinheiro do Tesouro Reserva cai na conta no feriado?',
    'Regras de resgate',
    'Dá para resgatar todos os dias, também em feriado, menos entre 0h e 1h.',
    'Resumo do rendimento',
    'O título rende 100% da Selic.',
    'O rendimento não diz quando o dinheiro chega. Quem diz é a regra de resgate, aqui a de dezembro de 2026.',
  ],
  35: [
    'Quem tem a obrigação de pagar as letras de Júlio?',
    'Termo de emissão',
    'Letras emitidas pelo Banco Aurora, que paga no vencimento conforme o contrato.',
    'Destino dos recursos',
    'O banco aplica o dinheiro em financiamentos de imóveis e do campo.',
    'O destino do dinheiro não muda quem emitiu a letra.',
  ],
  36: [
    'Onde ver a garantia do RDC de Helena?',
    'Termo de adesão do RDC',
    'Depósito na Cooperativa Vale Forte, associada ao FGCoop, nas condições de cobertura do fundo.',
    'Mensagem do banco',
    'Abra um RDB com cobertura do FGC.',
    'A mensagem do banco trata de outro produto, em outra instituição.',
  ],
  37: [
    'Quanto o empréstimo novo custa no total?',
    'Proposta do banco',
    'Custo efetivo total de 3,4% ao mês, com juros, imposto e tarifa.',
    'Anúncio no aplicativo',
    'Dinheiro na hora, com parcela que cabe no bolso.',
    'O custo efetivo total junta tudo o que se paga. O anúncio não diz esse número.',
  ],
  38: [
    'De onde vem a receita do Fiagro de Helena?',
    'Relatório gerencial',
    'Neste exemplo, a carteira reúne créditos de cooperativas e produtores de grãos.',
    'Tabela de rendimentos',
    'O fundo pagou R$ 1,05 por cota no último mês.',
    'O relatório mostra os ativos. Um pagamento passado, sozinho, não diz de onde vem o dinheiro.',
  ],
  39: [
    'Qual empresa está por trás do BDR de Júlio?',
    'Documento do programa de BDR',
    'Cada certificado do exemplo representa uma fração de ação da empresa americana Orbe.',
    'Lâmina do ETF',
    'O ETF busca acompanhar um índice de ações brasileiras.',
    'Para saber o que o BDR representa, leia o documento do próprio certificado.',
  ],
  41: [
    'Que meta Selic define a faixa da simulação de Helena?',
    'Comunicado do Copom',
    'Meta Selic em vigor no início do período · 8,5% ao ano.',
    'Extrato da poupança',
    'Saldo no início do mês · R$ 3.400.',
    'O saldo serve para calcular reais. A faixa depende da meta anual.',
  ],
  47: [
    'Para quem vai o dinheiro do boleto da mensagem?',
    'Tela de confirmação do banco',
    'Quem recebe · RF Cobranças, com um CNPJ que não está no contrato de Júlio.',
    'Mensagem recebida',
    'Sua internet vence no dia 5. Pague hoje para não ficar sem sinal.',
    'A tela do banco mostra quem recebe. A mensagem só tenta apressar.',
  ],
  48: [
    'Se o banco quebrar, Helena recebe o dinheiro no dia seguinte?',
    'Regras da garantia',
    'O pagamento depende da conferência dos créditos e não tem prazo de um dia.',
    'Projeção do emissor',
    'Ganho projetado de 11% em um ano, nas condições descritas.',
    'Nada garante o dinheiro no dia seguinte. A projeção de ganho não fala do prazo da garantia.',
  ],
}
