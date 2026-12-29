// Textos dos jogos de finanças do Visionário trocados na revisão de 22/12/2026 (aplicados por
// jogos_dicas_20261222.ts). Cada entrada é [nível, posição, texto de antes, texto novo]; a posição é
// "jogo.rodada.campo" ou "jogo.words.índice". O registro recusa rodar se o texto de antes não estiver lá.
//
// PORTADOS: os laboratórios do Visionário são os do Arquiteto, com as mesmas mesas, os mesmos números e as
// mesmas calculadoras no player, e o caderno (words) de vários jogos também era o mesmo. A revisão do Arquiteto
// já tinha trocado esses textos, que davam a resposta (ver
// docs/aulas-interativas/arquiteto/educacao-financeira/producao-flat2d/jogos_dicas_20261222.ts); aqui eles
// entram no Visionário só onde o texto do Visionário era igual ao do Arquiteto antes da revisão.
//
// PROPRIOS: textos do Visionário que davam a resposta ou que deixaram de bater com os casos novos
// (jogos_casos_*.ts). No intermediário do Visionário, a lâmpada da justificativa das fichas em linhas é
// words[3]; no avançado, words[3] é a lâmpada das justificativas do jogo todo.
export type Troca = [nivel: 'b' | 'i' | 'a', posicao: string, antes: unknown, depois: unknown]

export const PORTADOS: Troca[] = [
  [
    'b',
    '5.2.cue',
    'Com 13 canetas, duas caixas A já não bastam. Compare três A com duas B.',
    'Quantas caixas de cada tipo cobrem 13 canetas? Calcule o total de cada pedido.',
  ],
  [
    'b',
    '7.2.cue',
    'A parte ficou fixa. Dividir a base por dois dobra a proporção.',
    'A parte continua sendo R$ 60. Compare esse valor com a nova verba.',
  ],
  [
    'b',
    '9.2.cue',
    'A taxa de 3% rende R$ 9 por mês sobre R$ 300.',
    'Use a taxa mensal que você encontrou, agora sobre R$ 300. Quanto rende um mês? E dois?',
  ],
  [
    'b',
    '11.2.forecast',
    ['Seis prestações de R$ 70 superam o preço de R$ 360 em quanto?', 'R$ 70', 'R$ 60'],
    [
      'Para o total ficar R$ 60 acima dos R$ 360, cada uma das seis prestações passa de R$ 65?',
      'Sim',
      'Não',
    ],
  ],
  [
    'b',
    '12.2.cue',
    'A diferença em reais é R$ 1. Dividir esse real pelo novo preço dá cerca de 0,91%.',
    'A conta exata compara quantas cestas o saldo compra agora. Qual opção faz essa comparação?',
  ],
  [
    'b',
    '14.words.2',
    'Divida os R$ 120 pelo preço de cada peça.',
    'Exemplo: 6 pulseiras a R$ 5 rendem R$ 30. Se o preço sobe para R$ 6, 5 pulseiras rendem os mesmos R$ 30.',
  ],
  [
    'b',
    '14.1.q',
    'No mês passado, o ateliê vendeu 10 peças a R$ 12 cada. Agora cada peça custa R$ 12.',
    'O ateliê recebeu R$ 120 por uma encomenda. Cada peça custa R$ 12.',
  ],
  [
    'b',
    '14.1.goal',
    'A receita veio de uma encomenda de R$ 120. Quantas peças o ateliê entregou pelo preço atual?',
    'Quantas peças o ateliê entregou?',
  ],
  [
    'b',
    '14.1.h',
    'Divida os R$ 120 pelo preço de cada peça.',
    'Receita é preço vezes quantidade. Teste quantidades até a receita bater com os R$ 120.',
  ],
  [
    'b',
    '14.2.h',
    'Divida os R$ 120 pelo preço de cada peça.',
    'Receita é preço vezes quantidade. Teste quantidades até a receita bater com os R$ 120.',
  ],
  [
    'b',
    '40.2.cue',
    'A diferença de R$ 1 se repete cinco vezes. O ganho de R$ 9 cai para R$ 4.',
    'Com R$ 1 a menos por cota, quanto muda o total das cinco cotas? Refaça o ganho líquido.',
  ],
  [
    'i',
    '5.words.3',
    'Somando R$ 13 a R$ 40, A chega a R$ 53.',
    'Para B ficar R$ 1 mais barata, quanto A precisa custar no total? Depois descubra o frete.',
  ],
  [
    'i',
    '6.words.3',
    'O último aporte pode cobrir apenas a distância entre R$ 95 e R$ 110.',
    'Se a última rodada pode ser menor, ela só precisa completar o que falta. Quanto faltava antes dela?',
  ],
  [
    'i',
    '9.words.3',
    'Quando os juros entram na base, o regime passa a ser composto.',
    'R$ 22 seriam 10% de qual saldo? Veja qual opção usa esse saldo como base.',
  ],
  [
    'i',
    '18.words.3',
    'Multiplique a nova referência por 1,10. A regra é simplificada para um período.',
    'O percentual do contrato vale sobre a referência, não sobre o capital. Use a nova referência.',
  ],
  [
    'i',
    '25.words.3',
    'Divida 109 por 106 e retire uma unidade. O resultado é uma fração da cesta.',
    'Com a tarifa menor, qual é o saldo líquido? Compare esse saldo com o preço novo da cesta.',
  ],
  [
    'i',
    '26.words.3',
    'Para voltar um período, divida por 1,10.',
    'Quantos períodos separam o pagamento de hoje? Desfaça um fator para cada período.',
  ],
  [
    'i',
    '26.2.cue',
    'Para recuar só uma data, divida R$ 242 por 1,10.',
    'Com um mês só, quantas vezes o fator 1,10 entra na conta?',
  ],
  [
    'i',
    '41.2.evidence',
    '70% de 8,5% dão 5,95% ao ano. Para depósitos novos, acima de 8,5% vale o adicional de 0,5% ao mês.',
    '70% de 8,5% dão 5,95% ao ano. Para depósitos novos, a regra muda quando a meta passa de 8,5% ao ano.',
  ],
  [
    'i',
    '43.words.3',
    'Seis depósitos de R$ 166,66 deixam quatro centavos faltando. Arredonde para cima.',
    'Divida o que falta por seis. Se a conta não fechar em centavos, confira se os seis depósitos completam a meta.',
  ],
  [
    'i',
    '43.2.cue',
    'Cada R$ 100 a mais no início diminui em R$ 10 o aporte de cada um dos dez meses.',
    'Com R$ 300 guardados, quanto falta para a meta? Divida pelo mesmo prazo.',
  ],
  [
    'i',
    '44.words.3',
    'Se a base ficar fixa, cada um dos seis meses acrescenta R$ 10.',
    'Quanto cada mês teria de render para o total ser R$ 1.060? Que regra faz isso acontecer?',
  ],
  [
    'i',
    '45.words.3',
    'Divida o fator do saldo pelo fator dos preços. Fatores iguais dão razão 1.',
    'Se o saldo e os preços sobem igual, quantas cestas o saldo compra no fim?',
  ],
  [
    'i',
    '45.1.h',
    'Divida o fator do saldo pelo dos preços. Subtraia 1 e converta para porcentagem.',
    'Ajuste os dois dados do enunciado e observe os fatores acumulados na tela.',
  ],
  [
    'i',
    '45.2.h',
    'Divida o fator do saldo pelo dos preços. Subtraia 1 e converta para porcentagem.',
    'Ajuste os dois dados do enunciado e observe os fatores acumulados na tela.',
  ],
  [
    'i',
    '47.words.3',
    'Cada pacote daria 675 g úteis. Três forneceriam 2.025 g.',
    'Com a perda, quantos gramas úteis cada pacote entrega? Some pacote a pacote até passar de 2.200 g.',
  ],
  [
    'i',
    '47.2.cue',
    'Apenas 10 g além da capacidade de três pacotes exigem mais um pacote.',
    'Três pacotes ainda bastam para 2.260 g? Refaça o total com o frete uma vez.',
  ],
  [
    'i',
    '48.words.3',
    'O ganho necessário é de R$ 300 sobre R$ 1.200. A base da recuperação é menor.',
    'A recuperação parte de qual preço? Compare os R$ 300 com esse preço.',
  ],
  [
    'a',
    '1.words.2',
    'Troque duas notas de R$ 10 por uma de R$ 20 e compare as somas.',
    'Exemplo: uma nota de R$ 10 e duas de R$ 5 têm o mesmo valor, com quantidades diferentes.',
  ],
  [
    'a',
    '1.1.h',
    'Troque duas notas de R$ 10 por uma de R$ 20 e compare as somas.',
    'Compare uma nota de R$ 20 com duas de R$ 10. O que muda na quantidade e o que fica igual no valor?',
  ],
  [
    'a',
    '1.2.h',
    'Troque duas notas de R$ 10 por uma de R$ 20 e compare as somas.',
    'Compare uma nota de R$ 20 com duas de R$ 10. O que muda na quantidade e o que fica igual no valor?',
  ],
  [
    'a',
    '3.2.cue',
    'Separados custam R$ 110. Juntos custam R$ 105.',
    'Some quanto custariam os dois itens comprados separados e compare com o conjunto.',
  ],
  [
    'a',
    '5.words.1',
    'O pacote custa 69, que é maior que 35. A necessidade é de apenas uma unidade.',
    'O menor preço por peça nem sempre é o menor gasto: depende de quantas peças você vai usar.',
  ],
  [
    'a',
    '5.2.cue',
    'R$ 79 menos R$ 40 deixam R$ 39 disponíveis.',
    'Compare o que sai do caixa nas duas compras, lembrando que só uma peça tem uso.',
  ],
  [
    'a',
    '6.2.cue',
    'Quatro aportes deixam R$ 120. O quinto leva a R$ 145, com R$ 10 de sobra.',
    'Conte rodada a rodada a partir dos R$ 20 até passar de R$ 135.',
  ],
  [
    'a',
    '7.2.cue',
    'O dobro da base pede metade da taxa para manter a quantidade.',
    'Quanto são 60 peças em cada coleção, em porcentagem do total dela?',
  ],
  [
    'a',
    '9.words.2',
    'Três juros de 10% da mesma base dão fator 1,30.',
    'Exemplo: R$ 50 a 10% ao mês, juros simples, por dois meses, viram R$ 60.',
  ],
  [
    'a',
    '9.1.h',
    'Três juros de 10% da mesma base dão fator 1,30.',
    'Nos juros simples, cada mês soma 10% da mesma base. Teste capitais e compare com o saldo.',
  ],
  [
    'a',
    '9.2.h',
    'Três juros de 10% da mesma base dão fator 1,30.',
    'Nos juros simples, cada mês soma 10% da mesma base. Teste capitais e compare com o saldo.',
  ],
  [
    'a',
    '9.2.cue',
    'O ganho é 30% da base inicial. O total é 1,30 vez essa base.',
    'Nos juros simples, a base não muda. Que número junta os três meses de juros numa conta só?',
  ],
  [
    'a',
    '10.words.2',
    'Divida o saldo por 1,10 para voltar cada mês.',
    'Exemplo: R$ 50 a 10% ao mês, juros compostos, por dois meses, viram R$ 60,50.',
  ],
  [
    'a',
    '10.1.h',
    'Divida o saldo por 1,10 para voltar cada mês.',
    'Nos juros compostos, cada mês multiplica o saldo do mês anterior. Teste capitais e compare com o saldo.',
  ],
  [
    'a',
    '10.2.h',
    'Divida o saldo por 1,10 para voltar cada mês.',
    'Nos juros compostos, cada mês multiplica o saldo do mês anterior. Teste capitais e compare com o saldo.',
  ],
  [
    'a',
    '10.2.cue',
    'Cada passo inverso desfaz um dos três fatores.',
    'Pense em quantos meses de juros entraram no saldo e no que cada mês fez com ele.',
  ],
  [
    'a',
    '11.2.cue',
    'Com R$ 340, a opção à vista preserva a reserva e custa R$ 20 a menos no total.',
    'Refaça o caixa de hoje com R$ 340: reserve a conta de amanhã e teste o pagamento à vista.',
  ],
  [
    'a',
    '14.2.cue',
    'O preço subiu 20% e o volume caiu 10%. O fator combinado é 1,20 × 0,90. A receita cresceu 8%.',
    'Compare quanto o preço subiu com quanto o volume caiu.',
  ],
  [
    'a',
    '18.words.3',
    '110% de uma taxa equivale a 1,10 vezes essa taxa.',
    'O percentual do contrato vale sobre a referência, não sobre o capital. Use a nova referência.',
  ],
  [
    'a',
    '25.1.h',
    'Divida o saldo final pelo preço da cesta. Subtraia 1 e multiplique por 100.',
    'Reconstrua os dois valores do enunciado e veja quantas cestas o saldo compra.',
  ],
  [
    'a',
    '25.2.h',
    'Divida o saldo final pelo preço da cesta. Subtraia 1 e multiplique por 100.',
    'Reconstrua os dois valores do enunciado e veja quantas cestas o saldo compra.',
  ],
  [
    'a',
    '25.2.cue',
    'O saldo compra cerca de 1,0566 cesta. O ganho real é 5,66%.',
    'Quantas cestas novas o saldo compra? Transforme isso em porcentagem de ganho.',
  ],
  [
    'a',
    '26.2.cue',
    'Com 10% ao mês, R$ 100 passam a R$ 110 no primeiro mês e a R$ 121 no segundo.',
    'Leve os R$ 100 de A até a data de B, um mês de cada vez.',
  ],
  [
    'a',
    '31.words.1',
    'Poder retirar não significa receber integralmente um ciclo ainda não encerrado.',
    'Um saldo pode crescer por dinheiro novo ou por rendimento. São coisas diferentes.',
  ],
  [
    'a',
    '31.2.cue',
    'Poder retirar não significa receber integralmente um ciclo ainda não encerrado.',
    'Separe o que entrou de fora do que a aplicação gerou.',
  ],
  [
    'a',
    '37.2.cue',
    'R$ 300 mil menos o limite de R$ 250 mil.',
    'No mesmo grupo, os saldos se somam antes do teto. Compare essa soma com o limite.',
  ],
  [
    'a',
    '42.words.1',
    'R$ 1.000.000 − R$ 900.000 = R$ 100.000. No modelo, esse saldo da janela é menor que o teto ordinário. Não transfira o resultado para uma situação real sem conferir todos os requisitos.',
    'O FGC tem dois limites ao mesmo tempo: o teto ordinário por grupo e o teto global da janela de quatro anos. Vale o que estiver mais apertado.',
  ],
  [
    'a',
    '43.words.2',
    'Divida o que falta pelo prazo. A soma de lazer e aporte não pode exceder R$ 400.',
    'Divida o que falta pelo prazo. Lazer e aporte juntos não podem passar do que sobra depois dos compromissos.',
  ],
  [
    'a',
    '43.1.h',
    'Divida o que falta pelo prazo. A soma de lazer e aporte não pode exceder R$ 400.',
    'Divida o que falta pelo prazo. Lazer e aporte juntos não podem passar do que sobra depois dos compromissos.',
  ],
  [
    'a',
    '43.2.h',
    'Divida o que falta pelo prazo. A soma de lazer e aporte não pode exceder R$ 570.',
    'Divida o que falta pelo prazo. Lazer e aporte juntos não podem passar do que sobra depois dos compromissos.',
  ],
  [
    'a',
    '48.2.cue',
    'Multiplique 1,15 por 0,90. O resultado é 1,035.',
    'Aplique a queda sobre o valor depois da alta e compare com os R$ 1.500.',
  ],
]

export const PROPRIOS: Troca[] = [
  // Básico 8: a dica da montagem e a lâmpada da justificativa faziam a conta da alternativa certa (20 sobre 80).
  [
    'b',
    '8.3.h',
    'Compare os R$ 20 que faltam com a base de R$ 80.',
    'Sobre qual preço a nova alta é calculada?',
  ],
  [
    'b',
    '8.words.3',
    'Compare os R$ 20 que faltam com a base de R$ 80.',
    'Sobre qual preço a nova alta é calculada?',
  ],
  // Básico 41: "só acima de 8,5%" decidia a justificativa (meta de 10%).
  [
    'b',
    '41.3.h',
    'Só acima de 8,5% se aplica a outra faixa.',
    'Em qual faixa da regra cai exatamente 8,5%? Releia a palavra que marca o limite.',
  ],
  [
    'b',
    '41.words.3',
    'Só acima de 8,5% se aplica a outra faixa.',
    'Em qual faixa da regra cai a meta nova? Releia o limite.',
  ],
  // Básico 25: a lâmpada fazia a conta e dizia o resultado.
  [
    'b',
    '25.2.cue',
    'R$ 115 menos R$ 6 deixam R$ 109. O saldo compra menos que uma cesta.',
    'Refaça o saldo líquido com os custos novos e compare com o preço da cesta.',
  ],
  // Intermediário 26: a lâmpada era a operação inteira da alternativa certa.
  [
    'i',
    '26.3.cue',
    'Desconte R$ 242 por três meses, dividindo por 1,10 em cada mês.',
    'Conte quantos meses separam o recebimento de hoje e desfaça um fator para cada mês.',
  ],
  // Intermediário: lâmpada das fichas em linhas (words[3]) alinhada aos casos novos.
  [
    'i',
    '27.words.3',
    'Compare o gasto de todo o contrato. Uma cobrança leva A a R$ 54.',
    'Código de acesso é segredo. Onde se confirmam custo e cancelamento com segurança?',
  ],
  [
    'i',
    '29.words.3',
    'A CVM supervisiona o mercado de valores mobiliários. O Banco Central fiscaliza os bancos.',
    'Qual é a atividade supervisionada: banco, mercado de ações, seguro ou fundo de pensão?',
  ],
  [
    'i',
    '32.words.3',
    'A parte ligada ao IPCA reage à inflação do período.',
    'A taxa combinada vale até o vencimento. E o preço de quem compra antes?',
  ],
  [
    'i',
    '33.words.3',
    'A primeira série termina. A segunda completa 60 de 240.',
    'Quantas parcelas a série longa tem ao todo? Quantas já saíram?',
  ],
  [
    'i',
    '34.words.3',
    'O fim da manutenção não comprova a hora do crédito. Horários fictícios.',
    'Os horários são de treino. Cada produto tem a sua ficha de condições?',
  ],
  [
    'i',
    '39.words.3',
    'Instrumentos distintos podem carregar exposição à mesma empresa.',
    'O formato do fundo e o que ele segue são a mesma coisa?',
  ],
  // Avançado 4: a definição do caderno dava o resultado do laboratório 1 (faltam R$ 5).
  [
    'a',
    '4.words.1',
    'Depois do compromisso restam 510. A nova compra supera esse valor em 5.',
    'Um compromisso já assumido sai do caixa antes de qualquer compra nova.',
  ],
  // Avançado: lâmpada das justificativas (words[3]) que fazia a conta ou citava o caso antigo.
  [
    'a',
    '10.words.3',
    'Para voltar um mês, divida o saldo por 1,10.',
    'Para voltar um mês, desfaça o fator de um mês de juros.',
  ],
  [
    'a',
    '19.words.3',
    'Para depósitos novos, o limite entre as regras é 8,5% ao ano.',
    'Confira a regra de cada depósito com a meta nova.',
  ],
  [
    'a',
    '40.words.3',
    'Multiplique o repasse aprovado pela quantidade de ações.',
    'O repasse aprovado vale por ação. O que muda com o número de ações?',
  ],
  [
    'a',
    '41.words.3',
    'Eleve 1,005 à potência 12 antes de descontar a unidade.',
    'Leve a taxa mensal para o ano, mês a mês, antes de comparar.',
  ],
]

// A previsão portada do básico 11 tem outras opções: o gabarito acompanha.
export const GABARITO: [nivel: 'b' | 'i' | 'a', posicao: string, campos: Record<string, string>][] =
  [
    [
      'b',
      '11.2',
      {
        prediction: 'Sim',
        detail: 'Seis prestações de R$ 70 somam R$ 420, R$ 60 acima do preço à vista.',
      },
    ],
  ]
