// A situação própria de adulto de cada laboratório do básico do Realizador, com os números já na escala do
// jogo (ESCALA_BASICO de realizador-laboratorios.ts; nos jogos de SEM_ESCALA_BASICO, os números do
// Arquiteto). Chave: "jogo.rodada". `cena` troca campos da rodada ("proof.1" = um item da lista,
// "visual.controls.0.label" = o rótulo de um controle); `gabarito`, campos do gabarito. Lido por
// jogos_laboratorios_basico_20261222.ts, que antes multiplica todo R$ do retrato pela escala.
//
// Além do enunciado:
// - textos que davam a resposta antes da tentativa (a régua do Visionário: pista, dado e caminho, nunca o
//   resultado, a combinação aceita, a alternativa certa nem a conta pronta): as lâmpadas de 5.2, 7.2, 9.2,
//   12.2, 18.2, 25.2, 40.2, 45.2 e 47.1, as previsões de 11.2, 18.2, 26.2, 40.2 e 46.2 (diziam o valor que a
//   montagem pede) e a meta e a dica de 14 ("Divida os R$ 120 pelo preço de cada peça");
// - os caminhos do Ver exemplo que passavam pela resposta (5.1, 10.1 e 42.2, como no Arquiteto e no
//   Visionário), com falas novas;
// - as falas e os rótulos que mudaram com a situação (aluguel em 7, lote de ações em 23; em 4 e 43 os
//   nomes "material" e "evento" ficam, porque o retorno comum do core os escreve) e as contas escritas
//   sem R$ (12.2) ou por extenso (44), que acompanham a escala.
type Texto = { cena?: Record<string, unknown>; gabarito?: Record<string, unknown> }

// 4 e 43: a reserva é de uma pessoa, não de um projeto.
const reservaSua = { lesson: 'Uma reserva reduz o dinheiro livre sem deixar de ser seu.' }
const linhasDoMes = [
  'Cada escolha usa o dinheiro disponível do mês.',
  'Separei R$ 300 para o material. O valor livre caiu R$ 300.',
  'Reservei mais R$ 300 para transporte. Agora há R$ 600 separados.',
  'Desfiz só o transporte. O valor do material continua reservado. Agora é a sua vez.',
]
const linhasDoAluguel = [
  'Vou mudar a parte destinada ao aluguel sem alterar a verba do mês.',
  'Com R$ 200, veja a parte da verba já usada.',
  'Dobrei para R$ 400. A participação na verba também dobrou.',
  'Voltei a R$ 200. Confira qual valor representaria um quarto do total. Agora é a sua vez.',
]
const linhasDoEvento = [
  'As despesas já foram descontadas. Observe o saldo livre.',
  'Separei R$ 240 para a meta. Veja quanto ainda está livre.',
  'Reservei mais R$ 150 para o evento. As duas partes usam o mesmo orçamento.',
  'Retirei os R$ 150 do evento. O dinheiro da meta continua reservado. Agora é a sua vez.',
]
const metaDoEvento =
  'Guarde pelo menos R$ 480 e destine R$ 450 ao evento da formatura. Mantenha o saldo mensal sem déficit.'
const dicaDasPecas =
  'Valor vendido é preço vezes quantidade. Teste quantidades até chegar aos R$ 2.400.'

export const TEXTOS_DOS_LABORATORIOS_BASICO: Record<string, Texto> = {
  // ×5: verba 450 e 600, cartaz 75, kit 150, reserva 100.
  '1.1': {
    cena: {
      q: 'A associação de moradores tem R$ 450 para divulgar o bazar beneficente. Um cartaz grande custa R$ 75 e um kit de panfletos, R$ 150.',
    },
  },
  '1.2': {
    cena: {
      q: 'O bazar da associação tem R$ 600 em caixa. A diretoria precisa reservar R$ 100 para o aluguel das mesas.',
    },
  },
  // ×10: abriu 400, salário 2.400, aluguel 1.000, conta extra 300; disponível 1.800 (1.500 em 4.2).
  '4.1': {
    cena: {
      q: 'O mês de Juliana abriu com R$ 400 na conta. Entrou o salário de R$ 2.400 e saíram R$ 1.000 do aluguel. Ela vai reformar o banheiro.',
      goal: 'Separe R$ 600 para o material da reforma e deixe R$ 300 livres. Use o restante em transporte.',
      lines: linhasDoMes,
    },
    gabarito: reservaSua,
  },
  '4.2': {
    cena: {
      q: 'O mês de Juliana abriu com R$ 400. Entrou o salário de R$ 2.400 e saíram R$ 1.000 do aluguel. A conta de luz veio R$ 300 acima do previsto e a reforma do banheiro continua.',
      goal: 'Separe R$ 600 para o material da reforma e deixe R$ 300 livres. Use o restante em transporte.',
      lines: linhasDoMes,
    },
  },
  // ×3: caixa A com 6 canetas por 54 (R$ 9 cada), caixa B com 10 por 75 (R$ 7,50 cada).
  '5.1': {
    cena: {
      q: 'Fábio compra canetas para os quadros brancos do escritório. A caixa A tem 6 por R$ 54 e a caixa B, 10 por R$ 75. Compare compras separadas.',
      // O caminho de antes passava por uma caixa de cada (a resposta).
      example: [
        ['inc', 1, 1],
        ['inc', 1, 1],
        ['inc', 1, -1],
      ],
      lines: [
        'Vou montar só o pedido B para ver a conta.',
        'Uma caixa B custa R$ 75 e traz dez canetas.',
        'Com duas caixas B são vinte canetas por R$ 150.',
        'Voltei a uma caixa B. O pedido A continua vazio. Agora é a sua vez.',
      ],
    },
  },
  '5.2': {
    cena: {
      q: 'O escritório de Fábio ganhou mais salas. A caixa A tem 6 canetas por R$ 54 e a caixa B, 10 por R$ 75. Compare compras separadas.',
      cue: 'Conte quantas caixas de cada oferta chegam a 13 canetas e some o total de cada pedido.',
    },
  },
  // ×10: meta 4.200, guardado 600 e 1.200, aportes de R$ 200 a R$ 1.400.
  '6.1': {
    cena: {
      q: 'Taís quer juntar R$ 4.200 para a caução e a mudança para um apartamento. Já tem R$ 600 guardados. Sem juros ou retiradas.',
    },
  },
  '6.2': {
    cena: {
      q: 'Taís segue com a meta de R$ 4.200 para a mudança e já tem R$ 1.200 guardados. Sem juros ou retiradas.',
      goal: 'A mudança foi antecipada para daqui a três meses. Chegue ao valor exato com aportes iguais.',
    },
  },
  // ×20: verba 3.200 e 4.800; aluguel de R$ 0 a R$ 1.600.
  '7.1': {
    cena: {
      q: 'Rafael decidiu que o aluguel pode usar até um quarto da verba do mês, de R$ 3.200.',
      'visual.controls.0.label': 'Aluguel',
      lines: linhasDoAluguel,
    },
  },
  '7.2': {
    cena: {
      q: 'Rafael foi efetivado e a verba do mês passou a R$ 4.800. O aluguel pode usar até um quarto dela.',
      'visual.controls.0.label': 'Aluguel',
      lines: linhasDoAluguel,
      evidence: 'A verba de R$ 4.800 permite R$ 1.200 de aluguel.',
      cue: 'O valor do aluguel não mudou, só a verba. Divida um pelo outro de novo.',
    },
  },
  // ×10: preço 2.000.
  '8.1': {
    cena: {
      q: 'Um notebook de R$ 2.000 entra em promoção. Depois, a loja aplica um aumento sobre o novo preço.',
    },
  },
  '8.2': {
    cena: {
      q: 'Uma geladeira de R$ 2.000 entra em promoção. Depois, a loja aplica um aumento sobre o novo preço.',
    },
  },
  // ×4: capital 2.000 e 2.400; alvos de juros 120 e 288.
  '9.1': {
    cena: {
      q: 'Bruno emprestou R$ 2.000 ao primo e combinaram juros simples. A taxa mensal incide sempre sobre o capital inicial.',
    },
  },
  '9.2': {
    cena: {
      q: 'Carla emprestou R$ 2.400 à irmã a juros simples. A taxa mensal incide sempre sobre o capital inicial.',
      cue: 'Aplique a mesma taxa mensal ao novo valor e conte os dois meses.',
    },
  },
  // ×4: R$ 800 no rotativo a 10% ao mês.
  '10.1': {
    cena: {
      q: 'Lucas deixou R$ 800 no rotativo do cartão, a juros compostos de 10% ao mês, sem pagar nem gastar mais. O saldo vira a nova base.',
      // O caminho de antes chegava ao mês 2 (a resposta).
      example: [
        ['inc', 0, 1],
        ['inc', 0, -1],
        ['inc', 0, 1],
      ],
      lines: [
        'Vou avançar um mês e olhar os juros.',
        'No primeiro mês, 10% de R$ 800 dão R$ 80.',
        'Voltei ao início. Ainda não há juros.',
        'Avancei de novo um mês. Compare os juros do mês seguinte com estes R$ 80. Agora é a sua vez.',
      ],
    },
    gabarito: {
      lesson: 'No primeiro mês a dívida cresceu R$ 80. Depois, 10% de R$ 880 somaram R$ 88.',
    },
  },
  '10.2': {
    cena: {
      q: 'A dívida de R$ 800 de Lucas segue no rotativo a 10% ao mês, sem pagamentos. O saldo vira a nova base.',
    },
  },
  // ×10: à vista 2.400 (4 parcelas) e 3.600 (6 parcelas); parcelas de R$ 400 a R$ 800.
  '11.1': {
    cena: {
      q: 'À vista, a geladeira custa R$ 2.400. A loja oferece 4 parcelas iguais, sem entrada ou taxas extras.',
    },
  },
  '11.2': {
    cena: {
      q: 'À vista, o notebook custa R$ 3.600. A loja oferece 6 parcelas iguais, sem entrada ou taxas extras.',
      // A previsão de antes dizia a parcela que a montagem pede (R$ 700).
      forecast: [
        'Para o total passar o preço à vista em R$ 600, cada uma das seis parcelas fica acima de R$ 650?',
        'Sim',
        'Não',
      ],
    },
    gabarito: {
      prediction: 'Sim',
      detail: 'Seis parcelas de R$ 700 somam R$ 4.200, R$ 600 acima do preço à vista.',
    },
  },
  // ×20: renda e cesta de R$ 2.000.
  '12.1': {
    cena: {
      q: 'A renda de Paula e o custo da cesta do mês eram R$ 2.000. A cesta subiu 5%.',
    },
  },
  '12.2': {
    cena: {
      q: 'A renda de Paula e o custo da cesta do mês eram R$ 2.000. A cesta subiu 10%.',
      proof: [
        'Usar só o ganho bruto.',
        'Dividir 2.220 por 2.200 e subtrair 1.',
        'Subtrair 2.200 de 2.220 e chamar de 1% exato.',
      ],
      cue: 'A variação real compara a renda com o preço da cesta na mesma data. Qual opção faz essa comparação?',
    },
    gabarito: {
      lesson:
        'A conta exata divide a renda nova pelo preço novo da cesta e subtrai 1: cerca de 0,91% a mais.',
    },
  },
  // ×20: peças de R$ 240 e R$ 300; receita de R$ 2.400.
  '14.1': {
    cena: {
      q: 'Marta, costureira MEI, recebeu R$ 2.400 por uma encomenda de peças sob medida. Cada peça custa R$ 240.',
      goal: 'Quantas peças Marta entregou?',
      h: dicaDasPecas,
    },
  },
  '14.2': {
    cena: {
      q: 'No mês passado, Marta vendeu 10 peças a R$ 240. Agora cada peça custa R$ 300.',
      h: dicaDasPecas,
      cue: 'Separe a mudança nas quantidades e a mudança nos preços. Este ateliê é só uma parte da economia.',
    },
  },
  // ×5: R$ 5.000 aplicados.
  '18.1': {
    cena: {
      q: 'Renata fez a primeira aplicação: R$ 5.000 num CDB, num período com CDI de 10%. Use um modelo proporcional, sem taxas ou impostos.',
    },
  },
  '18.2': {
    cena: {
      q: 'Renata compara outro CDB de R$ 5.000 num período com CDI de 8%. Use um modelo proporcional, sem taxas ou impostos.',
      cue: 'Ponto percentual é a diferença entre duas taxas. Compare a taxa do contrato com a do CDI.',
      // A previsão de antes dizia o percentual que a montagem pede (110%).
      forecast: [
        'Com CDI de 8% no período, um CDB a 100% do CDI renderia mais ou menos que R$ 440 sobre R$ 5.000?',
        'Mais',
        'Menos',
      ],
    },
    gabarito: {
      prediction: 'Menos',
      detail:
        'A 100% do CDI, o modelo rende R$ 400. Para chegar a R$ 440, o percentual precisa passar de 100%.',
    },
  },
  // ×20: lote de ações de R$ 1.000, queda de R$ 120, custos de R$ 40.
  '23.1': {
    cena: {
      q: 'Diego comprou um lote de ações por R$ 1.000. O valor do lote caiu R$ 120. Sem custos.',
    },
  },
  '23.2': {
    cena: {
      q: 'Diego comprou outro lote de ações por R$ 1.000. O valor caiu R$ 120 e há R$ 40 em custos totais.',
      goal: 'Ajuste os dividendos do lote até alcançar lucro líquido de R$ 40.',
      ask: 'Se fossem 5 lotes nas mesmas condições, qual seria o resultado?',
      cue: 'Multiplique o resultado líquido de um lote pelo número de lotes. O próximo pagamento é incerto.',
      evidence: 'Um lote gerou R$ 40 líquidos depois de todos os custos.',
      forecast: [
        'O lote perdeu R$ 120 e pagou R$ 120 em dividendos. Com R$ 40 de custos, o resultado foi…',
        'Perda de R$ 40',
        'Empate',
      ],
    },
  },
  // ×30: aplicação de R$ 3.000, custos de R$ 60 e R$ 120, cesta de R$ 3.000.
  '25.1': {
    cena: {
      q: 'Sílvia aplicou R$ 3.000 e pagou R$ 60 de custos. A cesta de gastos do mês, de R$ 3.000, subiu 5%.',
    },
  },
  '25.2': {
    cena: {
      q: 'Sílvia aplicou R$ 3.000 e pagou R$ 120 de custos. A cesta de gastos do mês, de R$ 3.000, subiu 10%.',
      cue: 'Tire os custos novos do saldo bruto antes de comparar com o preço da cesta.',
    },
  },
  // ×25: R$ 5.000 hoje; propostas de R$ 4.750 a R$ 5.750.
  '26.1': {
    cena: {
      q: 'Tiago pode receber hoje R$ 5.000 por um trabalho ou aceitar uma proposta para daqui a um mês. Taxa composta de 5% ao mês, sem custos.',
    },
  },
  '26.2': {
    cena: {
      q: 'Tiago pode receber hoje R$ 5.000 por um trabalho ou aceitar uma proposta para daqui a dois meses. Taxa composta de 5% ao mês, sem custos.',
      // A previsão de antes tinha o valor que a montagem pede (R$ 5.512,50).
      forecast: [
        'A 5% ao mês compostos, o valor equivalente a R$ 5.000 no mês 2 fica acima ou abaixo de R$ 5.500?',
        'Acima',
        'Abaixo',
      ],
    },
    gabarito: { prediction: 'Acima' },
  },
  // ×5: cotas de R$ 500, vendidas a R$ 480 e R$ 490, custos de R$ 30.
  '40.1': {
    cena: {
      q: 'Vera comprou 3 cotas de um fundo imobiliário por R$ 500 cada e vendeu por R$ 480 cada. Sem custos. Cada cota pagou a mesma distribuição.',
    },
  },
  '40.2': {
    cena: {
      q: 'Vera comprou 5 cotas por R$ 500 cada e vendeu por R$ 490 cada. Os custos do pedido inteiro foram R$ 30.',
      cue: 'A distribuição menor vale para todas as cotas. Refaça o total recebido e o ganho líquido.',
      // A previsão de antes dizia a distribuição que a montagem pede (R$ 25 por cota).
      forecast: [
        'Uma cota caiu R$ 10. Cinco cotas pagaram R$ 20 cada. Antes dos custos, quanto sobra depois de descontar a queda das cinco?',
        'R$ 50',
        'R$ 90',
      ],
    },
    gabarito: {
      prediction: 'R$ 50',
      detail: 'A queda totalizou R$ 50. Os pagamentos somaram R$ 100.',
    },
  },
  // Sem escala: os limites do FGC são da regra.
  '42.1': {
    cena: {
      q: 'Gilberto tem R$ 160 mil em CDB elegível num conglomerado. O teto ordinário é de R$ 250 mil por grupo e o limite global está livre.',
    },
  },
  '42.2': {
    cena: {
      q: 'Gilberto tem R$ 160 mil em CDB elegível no grupo. Teto ordinário de R$ 250 mil. Restam R$ 180 mil do limite global de quatro anos.',
      // O caminho de antes chegava ao segundo CDB de R$ 20 mil (a resposta).
      example: [
        ['inc', 0, 1],
        ['inc', 0, -1],
        ['inc', 0, 1],
      ],
      lines: [
        'Os dois depósitos pertencem à mesma pessoa e ao mesmo grupo.',
        'Um segundo CDB de R$ 10 mil eleva a soma para R$ 170 mil.',
        'Voltei o segundo CDB a zero. A soma volta a R$ 160 mil.',
        'Pus de novo R$ 10 mil. Compare a soma com o menor limite aplicável. Agora é a sua vez.',
      ],
    },
  },
  // ×3: salário líquido de R$ 3.600, fixas de R$ 2.250, imprevisto de R$ 180, formatura de R$ 450.
  '43.1': {
    cena: {
      q: 'Igor recebe R$ 3.600 de salário líquido. As despesas fixas do mês somam R$ 2.250.',
      goal: metaDoEvento,
      lines: linhasDoEvento,
    },
    gabarito: reservaSua,
  },
  '43.2': {
    cena: {
      q: 'Igor recebe R$ 3.600 de salário líquido. As despesas fixas somam R$ 2.250 e houve R$ 180 de imprevisto.',
      goal: metaDoEvento,
      lines: linhasDoEvento,
      cue: 'Subtraia o valor do evento antes de definir o maior aporte.',
      evidence: 'Há R$ 1.170 para dividir e o evento exige R$ 450.',
      forecast: [
        'Se o imprevisto consome R$ 180 e o evento mantém a verba, o máximo para a meta…',
        'Não muda',
        'Cai R$ 180',
      ],
    },
    gabarito: {
      detail: 'O valor reservado ao evento permanece fixo. A redução recai sobre o restante.',
    },
  },
  // ×5: R$ 5.000 da reserva a 1% ao mês.
  '44.1': {
    cena: {
      q: 'Sandra simula os R$ 5.000 da reserva de emergência a 1% ao mês, sem custos ou aportes.',
      lines: [
        'Os dois saldos começam em R$ 5.000. Vou avançar um mês.',
        'Os juros foram iguais no primeiro mês. Vou avançar mais um.',
        'A diferença chegou a R$ 0,50. Observe a barra do segundo mês.',
        'Voltei ao primeiro mês. Compare os dois regimes ao longo do tempo. Agora é a sua vez.',
      ],
    },
  },
  '44.2': {
    cena: {
      q: 'Sandra compara os dois regimes para os R$ 5.000 da reserva, a 1% ao mês, sem custos ou aportes.',
      lines: [
        'Os dois saldos começam em R$ 5.000. Vou avançar um mês.',
        'Os juros foram iguais no primeiro mês. Vou avançar mais um.',
        'A diferença chegou a R$ 0,50. Observe a barra do segundo mês.',
        'Voltei ao primeiro mês. Compare os dois regimes ao longo do tempo. Agora é a sua vez.',
      ],
    },
  },
  // ×25: gastos de R$ 2.500 com comida e transporte.
  '45.1': {
    cena: {
      q: 'Os gastos de Nádia com comida e transporte somam R$ 2.500 por mês, com quantidades fixas. Alimentos sobem 10%. Transporte fica estável.',
    },
  },
  '45.2': {
    cena: {
      q: 'Os gastos de Nádia com comida e transporte somam R$ 2.500, com quantidades fixas. Alimentos sobem 20%. Transporte cai 10%.',
      cue: 'Calcule a variação do custo da cesta inteira. A renda precisa acompanhar essa mesma variação.',
    },
  },
  // Sem escala: só meses.
  '46.1': {
    cena: {
      q: 'Ana Paula vai pagar a matrícula da pós no fim do mês 3 com o dinheiro de uma aplicação. O crédito ocorre no fim da carência.',
    },
  },
  '46.2': {
    cena: {
      q: 'Ana Paula vai pagar a matrícula da pós no fim do mês 5. O crédito da aplicação demora mais um mês depois da carência.',
      // A previsão de antes dizia a carência que a montagem pede (4 meses).
      forecast: [
        'O uso é no fim do mês 5 e o crédito leva mais um mês depois da carência. Uma carência de 5 meses atende?',
        'Atende',
        'Não atende',
      ],
    },
    gabarito: { prediction: 'Não atende' },
  },
  // ×6: castanha-de-caju, A com 750 g por R$ 72, B com 1 kg por R$ 90, frete de R$ 24 e R$ 48.
  '47.1': {
    cena: {
      q: 'Caio compra castanha-de-caju para a semana. A tem 750 g por R$ 72. B tem 1 kg por R$ 90. Sem frete nem perdas.',
      cue: 'Quanto custam 250 g em A? Um quilo tem quatro vezes isso.',
    },
    gabarito: {
      lesson:
        'R$ 72 por 750 g dão R$ 96 o quilo. A custa mais por quilo, mas dois pacotes de A custam menos que dois de B.',
    },
  },
  '47.2': {
    cena: {
      q: 'Parte das castanhas chega quebrada. A custa R$ 72 por 750 g e perde 10%. B custa R$ 90 por 1 kg e perde 20%. Frete por pedido de R$ 24 em A e R$ 48 em B.',
    },
  },
}
