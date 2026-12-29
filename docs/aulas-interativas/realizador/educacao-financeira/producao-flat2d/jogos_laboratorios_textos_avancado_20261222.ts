// A situação própria de adulto de cada laboratório do AVANÇADO do Realizador (revisão de 22/12/2026), lida por
// jogos_laboratorios_avancado_20261222.ts. Chave: "jogo.rodada".
// - `cena`: o texto FINAL da rodada, já com o dinheiro na escala do jogo (ESCALA_AVANCADO de
//   packages/core/src/activity-games/realizador-laboratorios.ts; nos jogos de SEM_ESCALA_AVANCADO, os números do
//   Arquiteto). "proof.0" troca um item de uma lista.
// - `escalar`: textos escritos na escala do Arquiteto, que o registro multiplica pela escala do jogo: as dicas
//   que a revisão do Arquiteto e do Visionário já tinham trocado porque davam a resposta (as mesmas mesas e
//   calculadoras) e as falas do Ver exemplo dos laboratórios cujo caminho passava pela resposta.
// - `gabarito`: campos do gabarito.
// Os enunciados ficam presos às palavras das calculadoras comuns (mochila e estojo, peça e pacote, cesta,
// coleção e peças, Comprometido e Compra nova), que o Arquiteto e o Visionário também mostram.
// O treino do exemplo ("Exemplo de treino. …") repetia a dica velha que dava a conta (fator 1,30, "Divida o
// saldo por 1,10", "Subtraia 1 e multiplique por 100", "não pode exceder R$ 400"): passa a repetir a dica nova.
import type { NivelDoRealizador } from '../../../../../packages/core/src/activity-games/realizador-laboratorios'

export type TextoDoLaboratorio = {
  cena?: Record<string, unknown>
  escalar?: Record<string, unknown>
  gabarito?: Record<string, unknown>
}

const NOTAS =
  'Compare uma nota de R$ 20 com duas de R$ 10. O que muda na quantidade e o que fica igual no valor?'
const SIMPLES =
  'Nos juros simples, cada mês soma 10% da mesma base. Teste capitais e compare com o saldo.'
const COMPOSTOS =
  'Nos juros compostos, cada mês multiplica o saldo do mês anterior. Teste capitais e compare com o saldo.'
const CESTAS = 'Reconstrua os dois valores do enunciado e veja quantas cestas o saldo compra.'
const META =
  'Divida o que falta pelo prazo. Lazer e aporte juntos não podem passar do que sobra depois dos compromissos.'
// A dica do 12 era a conta pronta do ganho real (a mesma que a revisão trocou no 25).
const GANHO_REAL =
  'Ajuste as duas taxas do enunciado e compare o ganho real com a diferença em pontos percentuais.'
const treino = (dica: string) => ({ 'training.q': `Exemplo de treino. ${dica}` })

export const TEXTOS_DOS_LABORATORIOS_AVANCADO: Partial<
  Record<NivelDoRealizador, Record<string, TextoDoLaboratorio>>
> = {
  avancado: {
    // Escala 5: notas de R$ 50 e de R$ 100. As falas do exemplo dizem o valor por extenso (a escala não alcança).
    '1.1': {
      cena: {
        q: 'Lia sacou R$ 250 para pagar o eletricista: cinco notas de R$ 50. Dá para manter o valor usando menos notas?',
        lines: [
          'Três notas de cinquenta reais somam cento e cinquenta. Vou trocar duas delas por uma nota de cem.',
          'Separei a primeira nota de cinquenta. Restam cem reais na carteira.',
          'Separei a segunda nota de cinquenta. Agora tenho cem reais para trocar.',
          'Recebi uma nota de cem. Voltei a cento e cinquenta reais, com uma nota a menos. Agora é a sua vez.',
        ],
      },
      escalar: { h: NOTAS },
    },
    '1.2': {
      cena: {
        q: 'No fim da feira, Sérgio contou seis notas de R$ 50 no caixa. Reduza o volume sem perder dinheiro.',
        lines: [
          'Agora há seis notas de cinquenta reais. Vou trocar duas delas por uma de cem.',
          'Retirei cinquenta reais. Ficaram duzentos e cinquenta na carteira.',
          'Retirei mais cinquenta. Ficaram duzentos na carteira e cem para trocar.',
          'A nota de cem entrou. O valor voltou a trezentos reais. Ainda dá para reduzir a quantidade de notas. Agora é a sua vez.',
        ],
      },
      escalar: { h: NOTAS },
    },
    // Escala 4.
    '3.1': {
      cena: {
        q: 'Para o emprego novo, Paula achou uma mochila executiva por R$ 280. Com um estojo de cabos, R$ 328. O estojo avulso custa R$ 72. Só a mochila tem uso.',
      },
    },
    '3.2': {
      cena: {
        q: 'Rui precisa de mochila e estojo para o curso técnico noturno. Mochila por R$ 360. Com estojo, R$ 420. Estojo avulso por R$ 80. Os dois itens têm uso.',
      },
      escalar: {
        cue: 'Some quanto custariam os dois itens comprados separados e compare com o conjunto.',
      },
    },
    // Escala 5 sobre a base própria do Realizador (R$ 1.520 e R$ 1.540).
    '4.1': {
      cena: {
        q: 'Na conta conjunta de Ana e Caio há R$ 7.600, com R$ 3.800 já comprometidos com aluguel e condomínio. A geladeira nova custa R$ 3.825.',
      },
    },
    '4.2': {
      cena: {
        q: 'No mês seguinte, a conta do casal tem R$ 7.700, com R$ 3.850 já comprometidos com aluguel e condomínio. O sofá novo custa R$ 3.900.',
      },
    },
    // Escala 8. 5.1: o caminho do exemplo passava pela resposta (duas peças em R$ 69 e uma em R$ 35).
    '5.1': {
      cena: {
        q: 'Um pneu do carro de Fábio furou sem conserto. Um pneu custa R$ 280 e o par sai por R$ 552. Só um tem uso.',
        example: [
          ['inc', 1, 1],
          ['inc', 1, -1],
          ['inc', 0, 1],
        ],
      },
      escalar: {
        lines: [
          'Veja a montagem inicial. Pacote por peça · R$ 30.',
          'Duas peças · R$ 69. Pacote por peça · R$ 34,50.',
          'Voltei um passo. Duas peças · R$ 60. Pacote por peça · R$ 30.',
          'Uma peça · R$ 35. Gasto extra · R$ 25. Agora é a sua vez.',
        ],
      },
    },
    '5.2': {
      cena: {
        q: 'Em outra loja, o pneu custa R$ 320 e o par sai por R$ 632. Fábio continua precisando de um só.',
      },
      escalar: {
        cue: 'Compare o que sai do caixa nas duas compras, lembrando que só uma peça tem uso.',
      },
    },
    // Escala 25.
    '6.1': {
      cena: {
        q: 'Para o curso de inglês que o trabalho pede, Tânia já tem R$ 500. A meta de R$ 2.500 subiu R$ 500. Cada aporte continua em R$ 500.',
      },
    },
    '6.2': {
      cena: {
        q: 'A escola de inglês reajustou o pacote. Tânia tem R$ 500, a meta de R$ 2.750 subiu R$ 625 e cada aporte continua em R$ 625.',
      },
      escalar: { cue: 'Conte rodada a rodada a partir dos R$ 20 até passar de R$ 135.' },
    },
    // Sem escala (peças e percentuais). O caminho do exemplo passava pela resposta (metade de cada coleção).
    '7.1': {
      cena: {
        q: 'No almoxarifado da empresa, duas coleções de uniformes têm 80 e 160 peças. Separe metade de cada uma.',
        example: [
          ['inc', 1, 1],
          ['inc', 1, -1],
          ['inc', 0, 1],
        ],
        lines: [
          'Veja a montagem inicial. Peças separadas · 60.',
          'Coleção B · 50%. Peças separadas · 100.',
          'Voltei um passo. Coleção B · 25%. Peças separadas · 60.',
          'Coleção A · 50%. Peças separadas · 80. Agora é a sua vez.',
        ],
      },
    },
    '7.2': {
      cena: {
        q: 'O almoxarifado recebeu mais uniformes: as coleções têm agora 120 e 240 peças. Separe metade de cada uma.',
        example: [
          ['inc', 1, 1],
          ['inc', 1, -1],
          ['inc', 0, 1],
        ],
        lines: [
          'Veja a montagem inicial. Peças separadas · 90.',
          'Coleção B · 50%. Peças separadas · 150.',
          'Voltei um passo. Coleção B · 25%. Peças separadas · 90.',
          'Coleção A · 50%. Peças separadas · 120. Agora é a sua vez.',
        ],
        cue: 'Quanto são 60 peças em cada coleção, em porcentagem do total dela?',
      },
    },
    // Escala 25.
    '8.1': {
      cena: {
        q: 'O preço de uma geladeira de R$ 2.500 sobe 20% e depois cai 20%. Sem outros movimentos.',
      },
    },
    '8.2': {
      cena: {
        q: 'O orçamento da reforma do banheiro de Vera, de R$ 5.000, sobe 20% e depois cai 20%. Sem outros movimentos.',
      },
    },
    // Escala 40: uma dívida a juros simples de 10% ao mês.
    '9.1': {
      cena: {
        q: 'Uma dívida de Caio com o antigo senhorio, a juros simples de 10% ao mês, chegou a R$ 5.200 em 3 meses, sem pagamentos.',
        h: SIMPLES,
        ...treino(SIMPLES),
      },
    },
    '9.2': {
      cena: {
        q: 'Outra dívida de Caio, nas mesmas condições, chegou a R$ 10.400 em 3 meses, sem pagamentos.',
        h: SIMPLES,
        cue: 'Nos juros simples, a base não muda. Que número junta os três meses de juros numa conta só?',
        ...treino(SIMPLES),
      },
    },
    // Escala 50: o rotativo do cartão, a juros compostos de 10% ao mês.
    '10.1': {
      cena: {
        q: 'No rotativo do cartão, a 10% ao mês com juros compostos, a fatura de Renata chegou a R$ 6.655 em 3 meses, sem pagamentos.',
        h: COMPOSTOS,
        ...treino(COMPOSTOS),
      },
    },
    '10.2': {
      cena: {
        q: 'Outra fatura no rotativo, nas mesmas condições, chegou a R$ 13.310 em 3 meses, sem pagamentos.',
        h: COMPOSTOS,
        cue: 'Pense em quantos meses de juros entraram no saldo e no que cada mês fez com ele.',
        ...treino(COMPOSTOS),
      },
    },
    // Escala 8.
    '11.1': {
      cena: {
        q: 'Na conta de Edson há R$ 2.400. Uma geladeira custa R$ 1.600 à vista ou duas de R$ 880, a primeira hoje. Amanhã vence o condomínio de R$ 1.040.',
      },
    },
    '11.2': {
      cena: {
        q: 'Edson recebeu um reembolso e tem R$ 2.720. A geladeira custa R$ 1.600 à vista ou duas de R$ 880, a primeira hoje. Amanhã vence o condomínio de R$ 1.040.',
      },
      escalar: {
        cue: 'Refaça o caixa de hoje com R$ 340: reserve a conta de amanhã e teste o pagamento à vista.',
      },
    },
    // Sem escala (só percentuais).
    '12.1': {
      cena: {
        q: 'Depois do imposto, a aplicação de Marta rendeu 10% no ano, e os preços subiram 5% no mesmo período.',
        h: GANHO_REAL,
        ...treino(GANHO_REAL),
      },
    },
    '12.2': {
      cena: {
        q: 'No ano seguinte, a aplicação de Marta rendeu 12% líquidos e os preços subiram 6% no mesmo período.',
        h: GANHO_REAL,
        ...treino(GANHO_REAL),
      },
    },
    // Escala 4.
    '14.1': {
      cena: { q: 'A costureira Dalva vendia 100 peças a R$ 40. Agora vende 100 peças a R$ 48.' },
    },
    '14.2': {
      cena: { q: 'Com o reajuste, Dalva passou de 100 peças a R$ 40 para 90 peças a R$ 48.' },
      escalar: { cue: 'Compare quanto o preço subiu com quanto o volume caiu.' },
    },
    // Escala 5.
    '18.1': {
      cena: {
        q: 'Heitor guardou R$ 5.000 de reserva num CDB. Simule 100% do CDI com CDI de 10% no período, sem custos.',
      },
    },
    '18.2': {
      cena: {
        q: 'Heitor achou outro CDB para os R$ 5.000. Simule 110% do CDI com CDI de 8% no período, sem custos.',
      },
    },
    // Sem escala (limites do FGC).
    '22.1': {
      cena: {
        q: 'Com a venda de um terreno, Jorge ficou com R$ 180 mil e R$ 120 mil elegíveis no mesmo conglomerado. Teto de R$ 250 mil por grupo e folga no global.',
      },
    },
    '22.2': {
      cena: {
        q: 'Jorge reorganizou os depósitos: R$ 150 mil e R$ 150 mil elegíveis, ainda no mesmo conglomerado. Teto de R$ 250 mil por grupo e folga no global.',
      },
    },
    // Escala 4.
    '23.1': {
      cena: {
        q: 'Uma cota de fundo imobiliário de Wagner distribuiu R$ 24. Simule compra por R$ 400 e venda por R$ 400, sem custos.',
      },
    },
    '23.2': {
      cena: {
        q: 'Outra cota de Wagner distribuiu R$ 32. Simule compra por R$ 400 e venda por R$ 356, sem custos.',
      },
    },
    // Escala 40. As contas da justificativa do 25.2 não têm R$: vão à mão.
    '25.1': {
      cena: {
        q: 'A reserva de Lúcia foi de R$ 4.000 a R$ 4.400 líquidos. A cesta de gastos do mês, de R$ 4.000, passou a R$ 4.200.',
        h: CESTAS,
        ...treino(CESTAS),
      },
    },
    '25.2': {
      cena: {
        q: 'Lúcia refez a conta: a reserva foi de R$ 4.000 a R$ 4.480 líquidos e a cesta de R$ 4.000 passou a R$ 4.240.',
        h: CESTAS,
        cue: 'Quantas cestas novas o saldo compra? Transforme isso em porcentagem de ganho.',
        'proof.0': '(4.480 ÷ 4.240 − 1) × 100.',
        'proof.1': '4.480 − 4.240.',
        'proof.2': '4.240 ÷ 4.480 × 100.',
        ...treino(CESTAS),
      },
    },
    // Escala 25.
    '26.1': {
      cena: {
        q: 'Inês faz traduções. O cliente A paga R$ 2.500 hoje. O cliente B paga R$ 2.500 daqui a 1 mês. Taxa de comparação de 10% ao mês.',
      },
    },
    '26.2': {
      cena: {
        q: 'Num novo trabalho de Inês, A paga R$ 2.500 hoje e B paga R$ 2.500 daqui a 2 meses. Taxa de comparação de 10% ao mês.',
      },
      escalar: { cue: 'Leve os R$ 100 de A até a data de B, um mês de cada vez.' },
    },
    // Escala 4 (o enunciado do Realizador já era próprio; os números eram os do Arquiteto).
    '30.1': {
      cena: {
        q: 'O banco ofereceu a Sílvia um CDB de 110% do CDI para o décimo terceiro. Quanto rendem R$ 4.000 se o CDI for de 10% no período? Desconsidere custos.',
      },
    },
    '30.2': {
      cena: {
        q: 'Os R$ 4.000 do décimo terceiro de Sílvia renderam R$ 352 brutos a 110% do CDI. Que taxa do CDI explica esse ganho na simulação?',
      },
    },
    // Escala 20.
    '31.1': {
      cena: {
        q: 'A poupança de Otávio tinha R$ 2.000, recebeu um depósito de R$ 600 e fechou o mês com R$ 2.700. Sem saídas.',
      },
    },
    '31.2': {
      cena: {
        q: 'No mês seguinte, a poupança de Otávio tinha R$ 2.000, recebeu R$ 1.000 do décimo terceiro e fechou com R$ 3.000. Sem saídas.',
      },
      escalar: { cue: 'Separe o que entrou de fora do que a aplicação gerou.' },
    },
    // Sem escala (limites do FGC).
    '37.1': {
      cena: {
        q: 'Depois da fusão de dois bancos, Rosa ficou com R$ 180 mil e R$ 180 mil elegíveis no mesmo conglomerado. Teto de R$ 250 mil por grupo e folga no global.',
      },
    },
    '37.2': {
      cena: {
        q: 'Rosa mudou um dos depósitos de banco: R$ 150 mil e R$ 150 mil elegíveis em grupos independentes. Teto de R$ 250 mil por grupo e folga no global.',
        cue: 'No mesmo grupo, os saldos se somam antes do teto. Compare essa soma com o limite.',
      },
    },
    // Sem escala (taxas).
    '41.1': {
      cena: {
        q: 'Antes de deixar a reserva na poupança, Gilberto compara 0,5% ao mês com 5,6% ao ano, antes da TR. Use capitalização composta.',
      },
    },
    '41.2': {
      cena: {
        q: 'Para guardar o dinheiro da mudança, Gilberto compara 0,5% ao mês com 5,6% ao ano, antes da TR. Use capitalização composta.',
      },
    },
    // Sem escala (limites do FGC).
    '42.1': {
      cena: {
        q: 'Na mesma janela de quatro anos, o FGC já pagou R$ 900 mil computáveis ao CPF de Laura. Novo crédito elegível de R$ 250 mil. Teto global de R$ 1 milhão.',
      },
    },
    '42.2': {
      cena: {
        q: 'Em outra simulação, o FGC já pagou R$ 700 mil computáveis ao CPF de Laura na mesma janela de quatro anos. Novo crédito elegível de R$ 250 mil. Teto global de R$ 1 milhão.',
      },
    },
    // Escala 3. 43.1: o caminho do exemplo passava pela resposta.
    '43.1': {
      cena: {
        q: 'Renda de Joana: R$ 4.500. Contas fixas: R$ 3.300. Ela já tem R$ 600 para juntar R$ 3.600 de reserva em 8 meses, sem juros.',
        h: META,
        ...treino(META),
        example: [
          ['inc', 0, 1],
          ['inc', 0, 1],
          ['inc', 0, -1],
        ],
      },
      escalar: {
        lines: [
          'Veja a montagem inicial. Livre no mês · R$ 200.',
          'Lazer · R$ 150. Livre no mês · R$ 150.',
          'Lazer · R$ 200. Livre no mês · R$ 100.',
          'Voltei um passo. Lazer · R$ 150. Livre no mês · R$ 150. Agora é a sua vez.',
        ],
      },
    },
    '43.2': {
      cena: {
        q: 'Com o emprego novo, a renda de Joana passou a R$ 5.400 e as contas fixas a R$ 3.690. Já há R$ 600 para juntar R$ 5.400 em 10 meses, sem juros.',
        h: META,
        ...treino(META),
      },
    },
    // Escala 8. Os montantes compostos têm centavos arredondados: multiplicar o texto do Arquiteto daria
    // centavos que a tela não mostra (R$ 1.040,60 × 8 = R$ 8.324,80, e a calculadora dá R$ 8.324,83).
    '44.1': {
      cena: {
        q: 'Ivo projeta a rescisão de R$ 8.000 a 1% ao mês por 6 meses, sem aportes.',
        lines: [
          'Veja a montagem inicial. Montante · R$ 8.161,20.',
          'Taxa mensal · 1%. Montante · R$ 8.324,83.',
          'Meses · 5. Montante · R$ 8.408,08.',
          'Voltei um passo. Meses · 4. Montante · R$ 8.324,83. Agora é a sua vez.',
        ],
      },
    },
    '44.2': {
      cena: {
        q: 'Ivo projeta R$ 12.000 do FGTS sacado a 1,5% ao mês por 9 meses, sem aportes.',
        lines: [
          'Veja a montagem inicial. Montante · R$ 12.241,81.',
          'Taxa mensal · 1%. Montante · R$ 12.487,25.',
          'Meses · 5. Montante · R$ 12.612,12.',
          'Voltei um passo. Meses · 4. Montante · R$ 12.487,25. Agora é a sua vez.',
        ],
        evidence: 'Montante · R$ 13.720,68. Simples R$ 13.620 · Diferença R$ 100,68.',
      },
    },
    // Sem escala (pesos e variações).
    '45.1': {
      cena: {
        q: 'No orçamento de uma família, a cesta fixa tem 60% em alimentos, com alta de 10%. O restante é transporte, com queda de 5%.',
      },
    },
    '45.2': {
      cena: {
        q: 'Em outra família, a cesta fixa tem 40% em alimentos, com alta de 15%. O restante é transporte, com queda de 10%.',
      },
    },
    // Escala 8 (a tarifa de R$ 5 da meta vira R$ 40).
    '46.1': {
      cena: {
        q: 'Neide precisa de R$ 8.240 de entrada do carro no mês 4. Ela aplicou R$ 8.000 a 1% ao mês por 6 meses, com bloqueio até o mês 6.',
      },
    },
    '46.2': {
      cena: {
        q: 'A entrada passou para R$ 12.800 no mês 9. A aplicação de Neide, de R$ 12.000, rende 1,5% ao mês por 9 meses, com bloqueio até o mês 8.',
        // R$ 1.677,82 × 8 = R$ 13.422,56, mas a calculadora na escala dá R$ 13.422,58 (centavos arredondados).
        evidence: 'Acesso a tempo. Líquido no mês 9 · R$ 13.422,58.',
      },
    },
    // Escala 4.
    '47.1': {
      cena: {
        q: 'Para o casamento da irmã, Rita precisa de 1.600 g úteis de camarão limpo. A tem 750 g por R$ 48, perda de 10% e frete de R$ 16. B tem 1 kg por R$ 60, perda de 20% e frete de R$ 32.',
      },
    },
    '47.2': {
      cena: {
        q: 'A lista de convidados cresceu: Rita precisa de 2.200 g úteis. A tem 750 g por R$ 60, perda de 10% e frete de R$ 16. B tem 1 kg por R$ 64, perda de 20% e frete de R$ 32.',
      },
    },
    // Escala 6. 48.1: o caminho do exemplo passava pela resposta.
    '48.1': {
      cena: {
        q: 'A carteira de ações de Mauro, de R$ 6.000, sobe 10% e depois cai 5%. Sem outros movimentos.',
        example: [
          ['inc', 1, 1],
          ['inc', 0, 1],
          ['inc', 0, -1],
        ],
        lines: [
          'Veja a montagem inicial. Retorno · -0,25%.',
          'Queda · 10%. Retorno · -5,5%.',
          'Alta · 10%. Retorno · -1%.',
          'Voltei um passo. Alta · 5%. Retorno · -5,5%. Agora é a sua vez.',
        ],
      },
    },
    '48.2': {
      cena: {
        q: 'O fundo de Mauro, de R$ 9.000, sobe 15% e depois cai 10%. Sem outros movimentos.',
      },
      escalar: { cue: 'Aplique a queda sobre o valor depois da alta e compare com os R$ 1.500.' },
    },
  },
}
