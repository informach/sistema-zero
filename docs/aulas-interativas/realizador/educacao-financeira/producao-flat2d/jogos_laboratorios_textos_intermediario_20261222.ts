// Os laboratórios do intermediário de finanças do Realizador (revisão de 22/12/2026), lidos por
// jogos_laboratorios_intermediario_20261222.ts. Duas partes:
//
// ANTES_DA_ESCALA: o que muda no laboratório com os números do Arquiteto (o retrato), antes de a escala
// multiplicar os R$: as dicas que davam a resposta (as mesmas posições que a revisão do Arquiteto e a do
// Visionário trocaram, com texto do Realizador) e os caminhos do Ver exemplo que passavam pela combinação
// aceita (9.1, 9.2, 10.1, 10.2, 42.1, 42.2). Cada troca confere o texto de antes.
//
// TEXTOS: a situação própria de adulto de cada laboratório, com os números JÁ na escala do jogo
// (ESCALA_INTERMEDIARIO de packages/core/src/activity-games/realizador-laboratorios.ts; nos jogos de
// SEM_ESCALA_INTERMEDIARIO, os números do Arquiteto). Chave "jogo.rodada"; `cena` troca campos da rodada
// ("proof.0" = um item da lista), `gabarito` troca campos do gabarito. Contas de cada enunciado:
// o valor do Arquiteto vezes a escala (k), anotado acima.

type Passo = (string | number)[]
type Texto = { cena?: Record<string, unknown>; gabarito?: Record<string, unknown> }

/** [posição "jogo.rodada.campo", texto de antes, texto novo] com os números do Arquiteto. */
export const ANTES_DA_ESCALA: [string, string, string][] = [
  [
    '26.2.cue',
    'Para recuar só uma data, divida R$ 242 por 1,10.',
    'Se faltasse só um mês, quantas vezes o fator do mês entraria na volta?',
  ],
  [
    '41.2.evidence',
    '70% de 8,5% dão 5,95% ao ano. Para depósitos novos, acima de 8,5% vale o adicional de 0,5% ao mês.',
    '70% de 8,5% dão 5,95% ao ano. Para depósitos novos, o limite de 8,5% ao ano separa duas regras.',
  ],
  [
    '43.2.cue',
    'Cada R$ 100 a mais no início diminui em R$ 10 o aporte de cada um dos dez meses.',
    'Refaça o que falta para a meta com o novo valor inicial e reparta pelos mesmos dez meses.',
  ],
  [
    '45.1.h',
    'Divida o fator do saldo pelo dos preços. Subtraia 1 e converta para porcentagem.',
    'Mude um dado por vez e acompanhe, na tela, o fator acumulado do saldo e o dos preços.',
  ],
  [
    '45.2.h',
    'Divida o fator do saldo pelo dos preços. Subtraia 1 e converta para porcentagem.',
    'Mude um dado por vez e acompanhe, na tela, o fator acumulado do saldo e o dos preços.',
  ],
  [
    '47.2.cue',
    'Apenas 10 g além da capacidade de três pacotes exigem mais um pacote.',
    'Confira se o peso de três pacotes ainda cobre o novo pedido. O frete entra uma vez.',
  ],
]

/** Ver exemplo: os caminhos que passavam pela combinação aceita (falas com os números do Arquiteto). */
export const CAMINHOS: { id: string; antes: Passo[]; example: Passo[]; lines: string[] }[] = [
  ...(
    [
      ['9.1', ['R$ 105', 'R$ 110', 'R$ 105', 'R$ 110']],
      ['9.2', ['R$ 210', 'R$ 220', 'R$ 210', 'R$ 220']],
      ['10.1', ['R$ 105', 'R$ 110,25', 'R$ 105', 'R$ 110']],
      ['10.2', ['R$ 210', 'R$ 220,50', 'R$ 210', 'R$ 220']],
    ] as const
  ).map(([id, m]) => ({
    id,
    antes: [
      ['inc', 1, 1],
      ['inc', 0, 1],
      ['inc', 0, -1],
    ],
    example: [
      ['inc', 1, 1],
      ['inc', 1, -1],
      ['inc', 0, 1],
    ],
    lines: [
      `Veja os valores deste teste. Montante · ${m[0]}.`,
      `Meses · 2. Montante · ${m[1]}.`,
      `Meses · 1. Montante · ${m[2]}.`,
      `Taxa mensal · 10%. Montante · ${m[3]}. Agora é a sua vez.`,
    ],
  })),
  ...(
    [
      ['42.1', ['R$ 210 mil', 'R$ 240 mil', 'R$ 210 mil', 'R$ 240 mil']],
      ['42.2', ['R$ 200 mil', 'R$ 200 mil', 'R$ 200 mil', 'R$ 200 mil']],
    ] as const
  ).map(([id, d]) => ({
    id,
    antes: [
      ['inc', 0, 1],
      ['inc', 1, 1],
      ['inc', 1, -1],
    ],
    example: [
      ['inc', 0, 1],
      ['inc', 0, -1],
      ['inc', 1, 1],
    ],
    lines: [
      `Veja os valores deste teste. Dentro dos limites · ${d[0]}.`,
      `CDB · R$ 180 mil. Dentro dos limites · ${d[1]}.`,
      `CDB · R$ 150 mil. Dentro dos limites · ${d[2]}.`,
      `RDB · R$ 90 mil. Dentro dos limites · ${d[3]}. Agora é a sua vez.`,
    ],
  })),
]

export const TEXTOS: Record<string, Texto> = {
  // k = 4: livro 30 → 120, jogo 18 → 72, gibi 6 → 24, caixa inicial 0.
  '1.1': {
    cena: {
      q: 'Edson quer um livro técnico de R$ 120 e o vendedor só aceita Pix. Ele tem R$ 0 e vende online jogos de videogame usados a R$ 72 e gibis de coleção a R$ 24 cada.',
    },
  },
  // k = 4: livro 36 → 144, caixa inicial 6 → 24.
  '1.2': {
    cena: {
      q: 'O livro técnico agora custa R$ 144, só por Pix. Edson tem R$ 24 e vende online jogos de videogame usados a R$ 72 e gibis de coleção a R$ 24 cada.',
      ask: 'Se o vendedor do livro não quer jogos nem gibis, por que a compra funciona?',
      'proof.0': 'Outros compradores ficaram com os itens e o vendedor aceita o dinheiro.',
      'proof.1': 'O vendedor é obrigado a aceitar qualquer troca.',
    },
  },
  // k = 3: 1.520 − 760 + 5 → 4.560 − 2.280 + 15.
  '4.1': {
    cena: {
      q: 'No primeiro mês de carteira assinada de Luana, entraram R$ 4.560 e saíram R$ 2.280 com aluguel e contas. Depois entraram mais R$ 15 de um estorno. O mês começou zerado.',
    },
  },
  // k = 3: 1.540 − 770 + 10 → 4.620 − 2.310 + 30.
  '4.2': {
    cena: {
      q: 'No mês seguinte, entraram R$ 4.620 e saíram R$ 2.310 com aluguel e contas. Depois entraram mais R$ 30 de um reembolso. O mês começou zerado.',
    },
  },
  // k = 20: 35 + 9 contra 46 → 700 + 180 contra 920.
  '5.1': {
    cena: {
      q: 'A máquina de lavar que Renato escolheu custa R$ 700 na loja A, mais R$ 180 de entrega. Na loja B, custa R$ 920 com entrega incluída.',
    },
  },
  // k = 20: 40 + 10 contra 52 → 800 + 200 contra 1.040.
  '5.2': {
    cena: {
      q: 'Outra máquina de lavar custa R$ 800 na loja A, mais R$ 200 de entrega. Na loja B, custa R$ 1.040 com entrega incluída.',
    },
  },
  // k = 50: meta 100, guardado 20, rodada 20 → 5.000, 1.000, 1.000.
  '6.1': {
    cena: {
      q: 'Marina junta a entrada de um carro usado com trabalhos de fotografia. A meta é R$ 5.000. Já há R$ 1.000 e cada rodada de trabalhos acrescenta R$ 1.000, sem juros.',
    },
  },
  // k = 50: meta 110, guardado 20, rodada 25 → 5.500, 1.000, 1.250; a nova meta 125 → 6.250.
  '6.2': {
    cena: {
      q: 'A meta de Marina subiu para R$ 5.500. Ela já tem R$ 1.000 e cada rodada de trabalhos agora acrescenta R$ 1.250, sem juros.',
      ask: 'E se a meta fosse R$ 6.250?',
      'forecast.0': 'Com três rodadas de R$ 1.250, a meta de R$ 5.500 é atingida?',
    },
  },
  // Sem escala (peças e percentuais): 80 e 120 peças.
  '7.1': {
    cena: {
      q: 'Uma reforma recebeu 80 azulejos decorados. Metade vai para a oficina de corte e o restante para o mural da fachada.',
    },
    gabarito: { lesson: 'Metade de 80 equivale a 40 azulejos.' },
  },
  '7.2': {
    cena: {
      q: 'Outra obra recebeu 120 azulejos decorados. Metade vai para a oficina de corte e o restante para o mural da fachada.',
    },
  },
  // k = 25: 100 → 2.500.
  '8.1': {
    cena: {
      q: 'A geladeira de R$ 2.500 que Sueli quer sobe 10%. Depois, a loja dá 10% de desconto sobre o valor reajustado.',
    },
  },
  // k = 25: 200 → 5.000.
  '8.2': {
    cena: {
      q: 'Um pacote de férias de R$ 5.000 sobe 10%. Depois, a agência dá 10% de desconto sobre o valor reajustado.',
    },
  },
  // k = 15: 100 → 1.500 (montante 120 → 1.800).
  '9.1': {
    cena: {
      q: 'Tiago simula um empréstimo de R$ 1.500 a 10% ao mês por 2 meses, com juros simples. Sem pagamentos no meio.',
    },
  },
  // k = 15: 200 → 3.000 (juros 40 → 600).
  '9.2': {
    cena: {
      q: 'Tiago simula um empréstimo maior, de R$ 3.000, a 10% ao mês por 2 meses, com juros simples. Sem pagamentos no meio.',
    },
  },
  // k = 15: 100 → 1.500 (montante 121 → 1.815).
  '10.1': {
    cena: {
      q: 'Uma fatura de R$ 1.500 ficou no rotativo do cartão a 10% ao mês, com juros compostos, por 2 meses. Sem pagamentos nem compras novas.',
    },
  },
  // k = 15: 200 → 3.000; os 20 do primeiro mês → 300; a diferença 2 → 30.
  '10.2': {
    cena: {
      q: 'Joel deixou R$ 3.000 no rotativo do cartão a 10% ao mês, com juros compostos, por 2 meses. Sem pagamentos nem compras novas.',
      'proof.0': 'Os R$ 300 de juros do primeiro mês também entraram na base dos 10%.',
      'proof.2': 'A dívida recebeu R$ 30 de compra nova.',
      'forecast.0': 'Os juros do segundo mês passam de R$ 300?',
    },
  },
  // k = 20: 180 contra 4 × 50 → 3.600 contra 4 × 1.000.
  '11.1': {
    cena: {
      q: 'Um notebook para o trabalho custa R$ 3.600 à vista ou quatro parcelas de R$ 1.000, sem entrada ou taxas extras.',
    },
  },
  // k = 20: 200 contra 4 × 60 → 4.000 contra 4 × 1.200.
  '11.2': {
    cena: {
      q: 'Um celular novo custa R$ 4.000 à vista ou quatro parcelas de R$ 1.200, sem entrada ou taxas extras.',
    },
  },
  // k = 30: 100 → 3.000.
  '12.1': {
    cena: {
      q: 'A reserva de emergência de Wanda e a cesta de compras do mês começam em R$ 3.000 cada. Em um ano, a reserva cresce 10% e a cesta, 5%. Sem custos.',
    },
  },
  '12.2': {
    cena: {
      q: 'A reserva de emergência de Wanda e a cesta de compras do mês começam em R$ 3.000 cada. Em outro ano, a reserva cresce 12% e a cesta, 6%. Sem custos.',
    },
  },
  // Sem escala (só percentuais do CDI).
  '18.1': {
    cena: {
      q: 'Renato vai aplicar a rescisão num CDB. Neste modelo de um período, o CDI ficou em 8%. O contrato paga 100% dessa referência.',
    },
  },
  '18.2': {
    cena: {
      q: 'Outro banco oferece a Renato um CDB que paga 110% do CDI. Neste modelo de um período, o CDI ficou em 10%.',
    },
  },
  // k = 20: 50, 46 e 6 → 1.000, 920 e 120.
  '23.1': {
    cena: {
      q: 'Patrícia comprou um lote de ações por R$ 1.000, vendeu por R$ 920 e recebeu R$ 120 de dividendos no período. Sem custos.',
    },
  },
  // k = 20: 60, 56 e 8 → 1.200, 1.120 e 160.
  '23.2': {
    cena: {
      q: 'Em outro lote, Patrícia pagou R$ 1.200, vendeu por R$ 1.120 e recebeu R$ 160 de dividendos. Sem custos.',
    },
  },
  // k = 20: 100 → 2.000; tarifa 6 → 120.
  '25.1': {
    cena: {
      q: 'A reserva de Ronaldo numa corretora e a cesta do mês começam em R$ 2.000 cada. O saldo cresce 10% e a cesta, 5%. Sem custos.',
    },
  },
  '25.2': {
    cena: {
      q: 'A reserva de Ronaldo e a cesta do mês começam em R$ 2.000 cada. O saldo cresce 12% e a cesta, 6%. Depois, desconte R$ 120 de tarifa da corretora.',
    },
  },
  // k = 25: 121 → 3.025.
  '26.1': {
    cena: {
      q: 'Luana precisa de R$ 3.025 em dois meses para a caução do aluguel. Neste modelo, use 10% ao mês, com juros compostos e sem custos.',
    },
  },
  // k = 25: 242 → 6.050.
  '26.2': {
    cena: {
      q: 'Para a mudança, Luana precisa de R$ 6.050 em dois meses. Neste modelo, use 10% ao mês, com juros compostos e sem custos.',
    },
  },
  // k = 25: 224 e 200 → 5.600 e 5.000.
  '28.1': {
    cena: {
      q: 'Num exercício do curso de contabilidade, o enunciado pede os juros. A resposta anotada foi R$ 5.600, que é o montante. O capital era R$ 5.000.',
    },
  },
  // k = 25: 336 e 300 → 8.400 e 7.500.
  '28.2': {
    cena: {
      q: 'Noutro exercício do curso, o enunciado pede os juros. A resposta anotada foi R$ 8.400, que é o montante. O capital era R$ 7.500.',
    },
  },
  // k = 25: 40, 34 e 4 → 1.000, 850 e 100.
  '40.1': {
    cena: {
      q: 'Joel comprou cotas de um fundo imobiliário por R$ 1.000, vendeu por R$ 850 e recebeu R$ 100 de rendimentos. Sem custos.',
    },
  },
  // k = 25: 80, 74 e 9 → 2.000, 1.850 e 225.
  '40.2': {
    cena: {
      q: 'Em outra compra de cotas, Joel pagou R$ 2.000, vendeu por R$ 1.850 e recebeu R$ 225 de rendimentos. Sem custos.',
    },
  },
  // Sem escala (a regra da poupança).
  '41.1': {
    cena: {
      q: 'Sueli abriu uma poupança para a reserva de emergência. A meta Selic fictícia é de 8% ao ano. Até 8,5%, use 70% da meta antes de mensalizar e incluir a TR.',
    },
  },
  '41.2': {
    cena: {
      q: 'Sueli compara outro depósito novo na poupança. A meta Selic fictícia é de 8,5% ao ano. Até 8,5%, use 70% da meta antes de mensalizar e incluir a TR.',
    },
  },
  // Sem escala (os limites do FGC).
  '42.1': {
    cena: {
      q: 'Depois de vender um imóvel, Edson tem CDB de R$ 180 mil e RDB de R$ 90 mil elegíveis no mesmo conglomerado. Teto por pessoa e conglomerado de R$ 250 mil. Janela global livre.',
    },
  },
  '42.2': {
    cena: {
      q: 'Edson mantém o CDB de R$ 180 mil e o RDB de R$ 90 mil elegíveis no mesmo conglomerado. Teto por pessoa e conglomerado de R$ 250 mil. Restam R$ 200 mil na janela global.',
    },
  },
  // k = 5: 200 e 1.200 → 1.000 e 6.000; aporte 125 → 625.
  '43.1': {
    cena: {
      q: 'Tiago junta dinheiro para trocar de carro. Já tem R$ 1.000 e a meta é R$ 6.000 em 8 meses, sem rendimento.',
    },
    gabarito: {
      lesson: 'Faltavam R$ 5.000. Em oito meses, guardar R$ 625 por mês completa a meta.',
    },
  },
  // k = 5: 200 e 1.800 → 1.000 e 9.000; o novo início 300 → 1.500.
  '43.2': {
    cena: {
      q: 'A meta de Tiago subiu para R$ 9.000 em 10 meses. Ele já tem R$ 1.000, sem rendimento.',
      ask: 'E se Tiago já tivesse R$ 1.500 e o prazo continuasse de dez meses?',
    },
  },
  // k = 5: 1.000 → 5.000.
  '44.1': {
    cena: {
      q: 'Wanda aplicou R$ 5.000 da rescisão a 1% ao mês por 6 meses, com juros compostos. Sem novos depósitos.',
    },
  },
  // k = 5: 1.500 → 7.500.
  '44.2': {
    cena: {
      q: 'Wanda simula R$ 7.500 a 1,5% ao mês por 9 meses, com juros compostos. Sem novos depósitos.',
    },
  },
  // Sem escala (só taxas mensais e meses).
  '45.1': {
    cena: {
      q: 'Luana deixa a reserva de emergência aplicada. Por 6 meses, o saldo cresce 1% ao mês e os preços, 0,5% ao mês. Taxas compostas, sem custos.',
    },
  },
  '45.2': {
    cena: {
      q: 'Luana simula outro título. Por 9 meses, o saldo cresce 1,5% ao mês e os preços, 0,75% ao mês. Taxas compostas, sem custos.',
    },
  },
  // Sem escala (só meses).
  '46.1': {
    cena: {
      q: 'O CDB de Ronaldo só fica disponível no fim do mês 6. O IPVA vence no fim do mês 4. Considere crédito imediato após a carência.',
    },
  },
  '46.2': {
    cena: {
      q: 'Outro CDB de Ronaldo fica disponível no fim do mês 8. A matrícula da pós vence no fim do mês 9. Considere crédito imediato após a carência.',
    },
  },
  // k = 3: pacote 12 → 36, frete 4 → 12.
  '47.1': {
    cena: {
      q: 'A copa do escritório precisa de 1.600 g de café. Cada pacote A tem 750 g por R$ 36. Frete único de R$ 12. Sem perdas.',
    },
  },
  // k = 3: pacote 15 → 45, frete 4 → 12.
  '47.2': {
    cena: {
      q: 'Para a semana de treinamentos, a copa precisa de 2.200 g de café. Cada pacote A tem 750 g por R$ 45. Frete único de R$ 12. Sem perdas.',
    },
  },
  // k = 4: 1.000 → 1.100 vira 4.000 → 4.400.
  '48.1': {
    cena: {
      q: 'As ações que Marina comprou passaram de R$ 4.000 para R$ 4.400. Não houve dividendos, impostos ou tarifas.',
    },
  },
  // k = 4: 1.500 → 1.800 vira 6.000 → 7.200.
  '48.2': {
    cena: {
      q: 'Outra posição de Marina em ações passou de R$ 6.000 para R$ 7.200. Não houve dividendos, impostos ou tarifas.',
    },
  },
}
