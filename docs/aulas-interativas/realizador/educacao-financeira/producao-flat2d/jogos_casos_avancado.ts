// Casos próprios do avançado de finanças do Realizador (18 anos ou mais; revisão de 22/12/2026, aplicados por
// jogos_dicas_avancado_20261222.ts). O avançado do Realizador era uma cópia quase inteira do avançado do
// Visionário de antes da revisão (que por sua vez repetia o do Arquiteto): quem chega do Visionário ou do
// Arquiteto já tinha resolvido estes casos, e vários bilhetes tinham até o mesmo enunciado genérico ("Ligue
// cada bilhete à ficha que explica seu papel neste caso."). Cada rodada de bilhetes, fichas em linhas e
// relatório ganhou uma situação de adulto (emprego, aluguel, contas da casa, cartão, empréstimo, MEI,
// primeira aplicação, reserva, herança, rescisão), com personagens e números próprios, diferentes do
// Arquiteto e do Visionário (antes e depois da revisão dele). Mesma mecânica, mesmo accepted e a alternativa
// certa na mesma posição; cada conta está no comentário. No avançado o relatório não tem lâmpada própria: a
// lição do gabarito repete a alternativa certa e a dica (h) da rodada. Os laboratórios ficam com o registro
// deles (jogos_laboratorios_avancado_20261222.ts). Jogos 1 a 24 aqui; 25 a 48 em jogos_casos_avancado_2.ts.
import type { Caso } from '../../../visionario/educacao-financeira/producao-flat2d/jogos_casos_tipos'
import { CASOS_A2 } from './jogos_casos_avancado_2'

const CASOS_A1: Caso[] = [
  {
    // 10 × 20 = 200 = 2 × 100. Onze notas de 20 (220) pelas mesmas duas de 100 (200): cai 20.
    g: 1,
    r: 3,
    antes: 'Uma carteira tinha cinco notas de R$ 10. Elas foram trocadas por uma nota de R$ 50.',
    q: 'Rosa recebeu o pagamento de uma faxina em dez notas de R$ 20. No mercado, trocou todas por duas notas de R$ 100.',
    items: [
      'O total em reais continuou o mesmo.',
      'A quantidade de notas caiu de dez para duas.',
      'Rosa perdeu R$ 160 na troca.',
    ],
    h: 'Uma coisa é o número de notas; outra é a soma em reais.',
    ask: 'E se fossem onze notas de R$ 20 pelas mesmas duas notas de R$ 100?',
    proof: ['O valor aumentaria R$ 20.', 'O valor cairia R$ 20.', 'O valor não mudaria.'],
  },
  {
    g: 2,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Juliana fez a primeira aplicação depois do emprego com carteira assinada. Ligue cada bilhete à ficha.',
    facts: [
      'Capta o dinheiro de Juliana com um CDB de dois anos.',
      'Manteve a taxa básica de juros na última reunião.',
      'Diz que o CDB rende 98% do CDI até o vencimento.',
    ],
  },
  {
    g: 2,
    r: 2,
    antes: 'Quem pode mudar a oferta de um banco e quem pode mudar a meta de juros?',
    q: 'Quem pode mudar a taxa da aplicação de Juliana e quem pode mudar a meta de juros do país?',
    rows: [
      'Baixou a taxa do CDB oferecido a novos clientes.',
      'Anunciou depois da reunião a nova meta para os juros do país.',
    ],
    ask: 'O banco de Juliana passou a pagar mais no CDB. Isso altera a meta da Selic?',
    proof: [
      'Sim. A taxa do maior banco vira a meta.',
      'Sim. Todo banco vota a meta.',
      'Não. Oferecer um CDB e fixar a meta são funções separadas.',
    ],
    cue: 'Quem assina a oferta do CDB? E quem assina a decisão sobre a meta?',
  },
  {
    g: 2,
    r: 3,
    antes: 'Um banco aumentou o rendimento do CDB. A ata do Copom manteve a meta Selic.',
    q: 'O banco de Juliana baixou a taxa do CDB para novos clientes. Na mesma semana, o Copom manteve a meta Selic.',
    items: [
      'A oferta do CDB mudou para quem chega agora.',
      'Ao baixar a taxa, o banco reduziu a meta.',
      'A meta do país continuou a mesma.',
    ],
    h: 'Veja quem publicou cada informação.',
    ask: 'Que informação levaria Juliana a rever a conclusão sobre a meta?',
    proof: [
      'Um novo comunicado do Copom com outra meta.',
      'A taxa de um CDB de outro banco.',
      'O saldo da conta de Juliana.',
    ],
  },
  {
    // Kit 700 − 640 = 60 a mais. Os dois necessários: 640 + 85 − 700 = 25 de economia.
    g: 3,
    r: 3,
    antes:
      'Uma mochila custa R$ 90. Com o estojo anunciado como brinde, o total é R$ 105. O estojo avulso custa R$ 20.',
    q: 'Edson vai trabalhar em casa. A cadeira custa R$ 640. Com o apoio de pés “de brinde”, o kit sai por R$ 700. O apoio avulso custa R$ 85.',
    items: [
      'O kit cobra R$ 60 a mais que a cadeira.',
      'A palavra brinde prova que o apoio sai de graça.',
      'Se o apoio não tem uso, gastar R$ 640 basta.',
    ],
    h: 'Some só o que tem uso e compare com o preço do kit.',
    ask: 'Se a cadeira e o apoio forem necessários, sem frete, quanto o kit economiza?',
    proof: ['R$ 60.', 'R$ 85.', 'R$ 25.'],
  },
  {
    // Livre: 3.260 − 1.840 = 1.420; a geladeira de 1.450 excede em 30. Com 45 a mais: 1.465 − 1.450 = 15.
    g: 4,
    r: 3,
    antes: 'Há R$ 1.540 em caixa. R$ 770 já estão comprometidos. A compra nova custa R$ 780.',
    q: 'O salário de Patrícia deixou R$ 3.260 na conta. R$ 1.840 já vão para o aluguel e as contas da casa. A geladeira nova custa R$ 1.450.',
    items: [
      'Dá para pagar tudo sem nova entrada.',
      'Sobram R$ 1.420 livres.',
      'Faltam R$ 30 para a geladeira.',
    ],
    h: 'O dinheiro que já tem destino não paga outra compra.',
    ask: 'Se entrar um extra de R$ 45 antes da compra, qual será o saldo final?',
    proof: ['Faltarão R$ 15.', 'R$ 15.', 'R$ 45.'],
  },
  {
    // 228 ÷ 2 = 114 por galão. Um só: 228 − 120 = 108 a menos hoje. Os dois: 240 − 228 = 12.
    g: 5,
    r: 3,
    antes: 'Uma peça custa R$ 40 e o pacote com duas custa R$ 79. Hoje só uma tem uso.',
    q: 'Um galão de tinta para pintar a sala alugada custa R$ 120 e a promoção leva dois por R$ 228. Hoje Márcio só precisa de um.',
    items: [
      'A promoção sai a R$ 114 por galão.',
      'Comprar um só gasta R$ 108 a menos hoje.',
      'A promoção sempre economiza R$ 12.',
    ],
    h: 'Compare os totais para a quantidade de que Márcio precisa.',
    ask: 'Se os dois galões forem necessários, quanto a promoção economiza?',
    proof: ['R$ 12.', 'R$ 108.', 'R$ 120.'],
  },
  {
    // 500 + 4 × 300 = 1.700; faltam 1.940 − 1.700 = 240. Um aporte extra: 2.000 ≥ 1.940.
    // Mínimo: (1.940 − 500) ÷ 4 = 360. A armadilha 485 = 1.940 ÷ 4 esquece o que já está guardado.
    g: 6,
    r: 3,
    antes: 'Já há R$ 20. Quatro aportes de R$ 25 completam R$ 120. O novo preço é R$ 135.',
    q: 'Denise já guardou R$ 500 para a caução do aluguel. Quatro aportes de R$ 300 completariam R$ 1.700. O proprietário pediu R$ 1.940.',
    items: [
      'O plano ficou R$ 240 abaixo da meta.',
      'Um aporte extra de R$ 300 resolve.',
      'Ainda sobram R$ 60 com quatro aportes.',
    ],
    h: 'Comece pelo que ainda falta, não pelo valor total.',
    ask: 'Para manter quatro aportes iguais, qual é o mínimo por aporte?',
    proof: ['R$ 300.', 'R$ 485.', 'R$ 360.'],
  },
  {
    // A: 40% de 80 = 32. B: 40% de 320 = 128 = 4 × 32. 32 ÷ 320 = 10%.
    g: 7,
    r: 3,
    antes: 'O grupo A separou metade de 120 peças. O grupo B separou metade de 240.',
    q: 'Na loja A da rede de farmácias, 40% dos 80 funcionários aderiram ao plano odontológico. Na loja B, 40% dos 320.',
    items: [
      'A loja A teve 32 adesões.',
      'A mesma porcentagem vale sempre a mesma quantidade de pessoas.',
      'B teve o quádruplo de adesões de A.',
    ],
    h: 'Pergunte sempre: porcentagem de qual total?',
    ask: 'Que porcentagem dos 320 de B daria a mesma quantidade de A?',
    proof: ['30%.', '10%.', '40%.'],
  },
  {
    // 1.500 × 1,30 = 1.950 (alta de 450); 1.950 × 0,30 = 585 de desconto → 1.365.
    // Promoção de 20% depois da alta: 1.950 × 0,80 = 1.560. A armadilha 1.650 tira 20% de 1.500.
    g: 8,
    r: 3,
    antes: 'Um produto de R$ 200 sobe 20% e depois cai 20%.',
    q: 'A passagem aérea de R$ 1.500 que Vanessa acompanha sobe 30% e depois cai 30%.',
    items: [
      'A alta e a queda se cancelaram.',
      'O acréscimo foi de R$ 450.',
      'O desconto foi de R$ 585.',
    ],
    h: 'Cada porcentagem vale sobre o preço daquele momento.',
    ask: 'Depois da alta, se a promoção fosse de 20%, qual seria o preço?',
    proof: ['R$ 1.560.', 'R$ 1.650.', 'R$ 1.500.'],
  },
  {
    // 2% de 1.500 = 30 por mês; 5 × 30 = 150 → 1.650 (fator 1,10). Sexto mês: 1.680.
    // A armadilha 1.683 = 1.650 × 1,02 (como se fosse composto).
    g: 9,
    r: 3,
    antes: 'Em juros simples de 10% ao mês, R$ 200 viraram R$ 260 em três meses.',
    q: 'A juros simples de 2% ao mês, a dívida de R$ 1.500 de Sérgio com a loja de materiais chegou a R$ 1.650 em cinco meses.',
    items: [
      'No quinto mês, a base passou a R$ 1.620.',
      'Cada mês somou R$ 30.',
      'O fator acumulado foi 1,10.',
    ],
    h: 'Nos juros simples, de que valor saem os juros de cada mês?',
    ask: 'Quanto a dívida somaria no fim do sexto mês, sem pagamentos?',
    proof: ['R$ 1.683.', 'R$ 1.710.', 'R$ 1.680.'],
  },
  {
    // 2.500 × 1,08 = 2.700; × 1,08 = 2.916; × 1,08 = 3.149,28. Juros do 3º mês: 2.916 × 0,08 = 233,28.
    // Um mês antes: 2.916. As armadilhas: 2.900 (8% simples) e 3.149,28 − 200 = 2.949,28.
    g: 10,
    r: 3,
    antes: 'A 10% compostos por mês, R$ 200 chegaram a R$ 266,20 em três meses.',
    q: 'No rotativo a 8% ao mês, com juros compostos, a fatura de R$ 2.500 de Vera virou uma dívida de R$ 3.149,28 em três meses.',
    items: [
      'O segundo mês começou com R$ 2.700.',
      'O terceiro mês somou R$ 233,28.',
      'Os juros ficaram fixos em R$ 200 por mês.',
    ],
    h: 'Nos juros compostos, cada mês cobra sobre o saldo de qual mês?',
    ask: 'Se o prazo terminasse um mês antes, qual seria a dívida?',
    proof: ['R$ 2.900.', 'R$ 2.916.', 'R$ 2.949,28.'],
  },
  {
    // À vista: 2.100 − 1.000 = 1.100, faltam 100 para o aluguel de 1.200. Parcelas: 2 × 540 = 1.080.
    // Com 250 a mais: 2.350 − 1.000 − 1.200 = 150.
    g: 11,
    r: 3,
    antes:
      'A equipe tem R$ 300 e precisa de R$ 130 amanhã. Uma compra custa R$ 200 à vista ou duas vezes R$ 110, a primeira hoje.',
    q: 'Fábio tem R$ 2.100 e paga R$ 1.200 de aluguel amanhã. A máquina de lavar custa R$ 1.000 à vista ou duas vezes de R$ 540, a primeira hoje.',
    items: [
      'À vista, faltariam R$ 100 para o aluguel.',
      'Basta olhar qual opção custa menos no total.',
      'As duas parcelas somam R$ 1.080.',
    ],
    h: 'Olhe o caixa até o dia do aluguel e também o total pago no fim.',
    ask: 'Com mais R$ 250 hoje, quanto sobra pagando à vista e guardando o aluguel?',
    proof: ['R$ 150.', 'R$ 250.', 'Faltam R$ 100.'],
  },
  {
    // 1,07 ÷ 1,03 ≈ 1,0388: ganho real ≈ 3,88%, não 4%. Preços +7% com salário +7%: 1,07 ÷ 1,07 = 1.
    g: 12,
    r: 3,
    antes: 'O saldo líquido subiu 12% e os preços subiram 6% no mesmo período.',
    q: 'O salário de Aline teve reajuste de 7% e os preços do que ela compra subiram 3% no mesmo ano.',
    items: [
      'O poder de compra de Aline cresceu.',
      'O ganho real exato é de 4%.',
      'O fator real é 1,07 dividido por 1,03.',
    ],
    h: 'Ponha o reajuste e a alta dos preços lado a lado, no mesmo ano.',
    ask: 'Se os preços subissem 7%, como o salário, o que mudaria?',
    proof: [
      'O ganho real seria de 7%.',
      'O poder de compra cairia 7%.',
      'O ganho real seria zero.',
    ],
  },
  {
    g: 13,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Renato simula um empréstimo pessoal no aplicativo do banco. Ligue cada bilhete à ficha.',
    facts: [
      'O Copom deixou a taxa básica em 11,25% ao ano.',
      'A proposta do banco cobra 3,9% ao mês.',
      'Junta juros, IOF e a tarifa de cadastro.',
    ],
  },
  {
    g: 13,
    r: 2,
    antes: 'A taxa de referência e o custo de um empréstimo precisam andar juntos?',
    q: 'A taxa básica e o preço do empréstimo de Renato precisam andar juntos?',
    rows: [
      'Ficou em 11,25% ao ano depois da reunião do comitê.',
      'Subiu para 4,5% ao mês quando o banco reavaliou o cadastro de Renato.',
    ],
    ask: 'O empréstimo de Renato pode custar mais que a Selic?',
    proof: [
      'Sim. Risco, prazo e custos também formam o preço do crédito.',
      'Não. A Selic fixa o preço de cada contrato.',
      'Não. O banco só muda a taxa quando o Copom autoriza.',
    ],
    cue: 'O que o banco olha em Renato que o Copom não olha?',
  },
  {
    // 23 − 11,25 = 11,75 pontos percentuais.
    g: 13,
    r: 3,
    antes: 'Meta Selic de 9% ao ano. Empréstimo a 17% ao ano, antes de tarifas.',
    q: 'Meta Selic de 11,25% ao ano. O consignado de Renato cobra 23% ao ano, antes do IOF e das tarifas.',
    items: [
      'O contrato é irregular por ser diferente da Selic.',
      'Há 11,75 pontos percentuais de diferença.',
      'Ainda é preciso ver o custo efetivo total.',
    ],
    h: 'Taxa de juros e custo efetivo total medem a mesma coisa?',
    ask: 'A taxa do contrato cai para 11,25%. O custo total já fica igual aos juros?',
    proof: [
      'Sim, porque o IOF deixa de existir.',
      'É preciso conferir IOF, tarifas e outros encargos.',
      'Sim, basta a taxa coincidir com a Selic.',
    ],
  },
  {
    // 4.000 × 1,15 = 4.600. Fretes −20%: 4.600 × 0,80 = 3.680. A armadilha 3.800 soma −5% (15 − 20).
    g: 14,
    r: 3,
    antes:
      'O preço unitário subiu 20%. A quantidade produzida não mudou. A receita inicial era R$ 1.000.',
    q: 'Gilberto faz fretes como MEI. Subiu o preço do frete em 15% e fez o mesmo número de viagens. O faturamento era R$ 4.000 por mês.',
    items: [
      'O faturamento novo é R$ 4.600.',
      'O ganho em reais veio do preço.',
      'O número de viagens subiu 15%.',
    ],
    h: 'Leve as duas mudanças ao faturamento do começo, uma depois da outra.',
    ask: 'E se o número de viagens caísse 20%, mantida a alta de preço?',
    proof: [
      'O faturamento seria R$ 3.680.',
      'O faturamento seria R$ 3.800.',
      'O faturamento voltaria a R$ 4.000.',
    ],
  },
  {
    g: 15,
    r: 1,
    antes: 'Qual critério combina com cada bilhete?',
    q: 'Simone separa a reserva da casa por objetivo. Que critério combina com cada bilhete?',
    facts: [
      'O IPVA vence no começo do mês que vem.',
      'A entrada do apartamento fica para daqui a seis anos.',
      'Um problema de saúde na família pode aparecer sem aviso.',
    ],
  },
  {
    g: 15,
    r: 2,
    antes: 'Em qual dos dois projetos o acesso rápido ao dinheiro é mais importante?',
    q: 'Qual dos objetivos de Simone pede o dinheiro à mão primeiro?',
    rows: [
      'A segunda parcela do IPVA vence na próxima semana.',
      'A troca do carro está planejada para daqui a sete anos.',
    ],
    ask: 'Simone e a cunhada guardam para metas em datas diferentes. Devem usar sempre a mesma aplicação?',
    proof: [
      'Sim. Existe uma aplicação melhor para qualquer meta.',
      'Não. Finalidade, prazo, acesso e riscos precisam ser comparados.',
      'Sim. A maior taxa anunciada decide.',
    ],
    cue: 'Quando cada dinheiro vai ser usado?',
  },
  {
    g: 15,
    r: 3,
    antes:
      'A taxa de B é maior. A permite saque hoje. B bloqueia o dinheiro por dois anos. A meta vence amanhã.',
    q: 'A aplicação B rende mais. A permite resgate no mesmo dia. B só libera o dinheiro em três anos. O IPVA de Simone vence na sexta.',
    items: [
      'B não devolve o dinheiro a tempo.',
      'A data de uso muda a escolha.',
      'O rendimento maior compensa o atraso.',
    ],
    h: 'Pergunte quando o dinheiro precisa estar livre.',
    ask: 'A meta passa a ser a troca do carro, daqui a cinco anos. Qual é o próximo passo?',
    proof: [
      'Ficar com B sem olhar os custos.',
      'Descartar B porque antes não servia.',
      'Reavaliar B, comparando riscos e valores líquidos.',
    ],
  },
  {
    g: 16,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Cláudia revisa o que deu errado nas aplicações do ano. Ligue cada bilhete à ficha.',
    facts: [
      'A financeira da letra de câmbio atrasou o pagamento combinado.',
      'O preço do título prefixado recuou com a alta dos juros.',
      'A cota do fundo fechado não achou comprador quando ela precisou.',
    ],
  },
  {
    g: 16,
    r: 2,
    antes: 'Que risco se concretizou em cada caso?',
    q: 'Que risco apareceu em cada aplicação de Cláudia?',
    rows: [
      'A empresa da debênture entrou em recuperação judicial e suspendeu os juros.',
      'O título de Cláudia perdeu valor no dia em que os juros futuros subiram.',
    ],
    ask: 'Uma aplicação tem proteção contra calote e pode mudar de preço antes do vencimento. Qual frase separa os riscos?',
    proof: [
      'Proteção contra calote não impede perda pelo preço do dia.',
      'Qualquer garantia trava o preço.',
      'Toda queda de preço é calote do emissor.',
    ],
    cue: 'Alguém deixou de cumprir o combinado, ou só o preço mudou?',
  },
  {
    // 5.000 − 4.650 = 350.
    g: 16,
    r: 3,
    antes: 'O emissor paga em dia. A cotação do título cai de R$ 100 para R$ 94.',
    q: 'A empresa paga os juros em dia. O título de Cláudia caiu de R$ 5.000 para R$ 4.650 na tela da corretora.',
    items: [
      'Vender hoje daria perda de R$ 350.',
      'A queda mostra que a empresa não pagou.',
      'A queda pode ter vindo do mercado.',
    ],
    h: 'Separe a parcela que deixou de ser paga do preço que aparece na tela.',
    ask: 'A empresa deixa de pagar os juros na data. Que risco se concretizou?',
    proof: ['Só demora para encontrar comprador.', 'Crédito.', 'Só variação da cotação.'],
  },
  {
    g: 17,
    r: 1,
    antes: 'Qual critério combina com cada bilhete?',
    q: 'Tânia guardou o 13º salário num prefixado. Que critério combina com cada bilhete?',
    facts: [
      'Recebe os R$ 4.000 previstos no último dia, se o emissor pagar.',
      'Pode sair antes do fim pelo preço que o mercado oferecer.',
      'Pagou R$ 3.400 pelo título em janeiro.',
    ],
  },
  {
    g: 17,
    r: 2,
    antes: 'Quando o preço de mercado interfere no que você recebe?',
    q: 'Em que momento o preço de mercado mexe no que Tânia recebe?',
    rows: [
      'Tânia espera até a data final e recebe o valor previsto.',
      'Para quitar o cartão, Tânia vende o título um ano antes.',
    ],
    ask: 'Um prefixado foi vendido antes do vencimento. Dá para garantir o valor previsto para o fim?',
    proof: [
      'Sim. Renda fixa nunca oscila.',
      'Sim. A data de venda não interfere.',
      'Não. A venda antes do prazo segue o preço do dia.',
    ],
    cue: 'O valor previsto tem data. O que vale em outra data?',
  },
  {
    // Hoje: 3.320 − 3.400 = −80. Lucro no vencimento seria 4.000 − 3.400 = 600 (só no fim).
    // Oferta de 3.580: 3.580 − 3.400 = 180.
    g: 17,
    r: 3,
    antes:
      'Por R$ 900, Caio comprou um título que paga R$ 1.000 no vencimento. Hoje oferece-se R$ 880.',
    q: 'Tânia pagou R$ 3.400 por um título que paga R$ 4.000 no vencimento. Hoje a corretora oferece R$ 3.320 por ele.',
    items: [
      'Vender hoje dá R$ 600 de lucro.',
      'Hoje a venda daria perda de R$ 80.',
      'O valor de R$ 4.000 vale para outra data.',
    ],
    h: 'Compare o preço oferecido hoje com o que Tânia pagou.',
    ask: 'Se a oferta subir para R$ 3.580, o que muda, sem custos?',
    proof: [
      'A venda agora dá ganho de R$ 180.',
      'O ganho passa a R$ 600.',
      'O vencimento muda sozinho.',
    ],
  },
  {
    // 12% × 0,92 = 11,04%. Com CDI de 9%: 9 × 0,92 = 8,28%. A armadilha 9,92% soma 0,92 ponto.
    g: 18,
    r: 3,
    antes:
      'O contrato usa 110% de uma referência. Para simular, a equipe supôs referência de 10% no período.',
    q: 'A LCI de Wagner paga 92% do CDI. Para planejar, ele supôs um CDI de 12% no ano.',
    items: [
      'O retorno garantido é 92% do capital.',
      'O cenário dá taxa de 11,04%.',
      'O CDI do ano ainda é incerto.',
    ],
    h: 'Primeiro a taxa do CDI do cenário; depois a fração dela que o contrato paga.',
    ask: 'Na mesma conta, com CDI de 9%, qual taxa resulta?',
    proof: ['9%.', '9,92%.', '8,28%.'],
  },
  {
    g: 19,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Luciana herdou a caderneta de poupança do pai. Ligue cada bilhete à ficha.',
    facts: [
      'Dinheiro depositado pelo pai em 2008.',
      'Dinheiro que Luciana depositou no mês passado.',
      'A taxa básica está em 9,25% ao ano.',
    ],
  },
  {
    g: 19,
    r: 2,
    antes: 'Duas quantias na mesma poupança podem seguir regras diferentes?',
    q: 'Dois saldos na mesma caderneta de Luciana podem seguir regras diferentes?',
    rows: [
      'Valor depositado pelo pai em 2006 e nunca sacado.',
      'Depósito que Luciana fez na semana passada.',
    ],
    ask: 'Um gerente diz que a poupança paga sempre a mesma parcela adicional, com qualquer Selic. Qual é o problema?',
    proof: [
      'A regra depende do nível da Selic e da data de cada depósito.',
      'O erro é que poupança é um título de empresa.',
      'Nenhum. Essa regra nunca muda.',
    ],
    cue: 'A regra olha só a data do depósito?',
  },
  {
    // Meta 11% > 8,5%: depósitos novos também usam 0,5% ao mês + TR; os antigos sempre usam.
    g: 19,
    r: 3,
    antes: 'A meta Selic é de 8% ao ano. Uma conta reúne depósitos feitos em 2011 e em 2025.',
    q: 'A meta Selic está em 8,25% ao ano. A caderneta de Luciana tem um depósito de 2008 e outro deste ano.',
    items: [
      'A data de cada depósito importa.',
      'Os dois saldos precisam ser vistos em separado.',
      'Os dois saldos são obrigados a render 70% da meta.',
    ],
    h: 'Compare a meta nova com o corte que separa as regras dos depósitos novos.',
    ask: 'A meta sobe para 11% ao ano. Como ficam as parcelas adicionais neste cenário?',
    proof: [
      'O depósito antigo deixa de render.',
      'Os dois usam 0,5% ao mês, além da TR.',
      'Os dois usam 70% da Selic.',
    ],
  },
  {
    g: 20,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Anderson lê a ficha de um título do Tesouro antes de aplicar a reserva. Ligue cada bilhete à ficha.',
    facts: [
      'Conta em quanto tempo o resgate vira saldo na conta.',
      'Diz qual indicador faz o valor crescer.',
      'Informa o ano em que o título termina.',
    ],
  },
  {
    g: 20,
    r: 2,
    antes: 'Qual informação ajuda a planejar o dia do pagamento?',
    q: 'Que dado ajuda Anderson a marcar o dia de pagar o dentista?',
    rows: [
      'O resgate pedido numa segunda cai na conta na terça.',
      'O título acompanha a inflação mais uma taxa fixa.',
    ],
    ask: 'Um influenciador diz que todo título do Tesouro libera o dinheiro como o Tesouro Reserva. O que conferir?',
    proof: [
      'Só a data do vídeo.',
      'Nada. Todos seguem o mesmo fluxo.',
      'A ficha de cada título, que tem regras próprias.',
    ],
    cue: 'O que diz a ficha do título que Anderson tem?',
  },
  {
    g: 20,
    r: 3,
    antes:
      'Uma postagem copia para todos os títulos o horário de resgate anunciado para o Tesouro Reserva.',
    q: 'Uma corrente de mensagens repete para todo o Tesouro Direto o horário de resgate divulgado só para o Tesouro Reserva.',
    items: [
      'O aviso original fala de um título específico.',
      'Ter o mesmo emissor garante horários iguais.',
      'Falta consultar as regras dos demais títulos.',
    ],
    h: 'Confira de qual título fala a informação e de quando ela é.',
    ask: 'Anderson confere hoje as fichas oficiais de dois títulos e acha o mesmo horário. O que dá para afirmar?',
    proof: [
      'Os horários coincidem nesses dois títulos, nesta data.',
      'Todo título sempre terá o mesmo horário.',
      'Os dois títulos rendem igual.',
    ],
  },
  {
    g: 21,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Kátia recebeu três propostas para o dinheiro da rescisão. Ligue cada bilhete à ficha.',
    facts: [
      'A cooperativa de crédito de que ela é associada capta o dinheiro.',
      'Um banco médio pega o dinheiro emprestado até 2028.',
      'A compra torna Kátia sócia de uma rede de varejo.',
    ],
  },
  {
    g: 21,
    r: 2,
    antes: 'O que o tipo de instituição revela sobre o depósito?',
    q: 'O que o tipo de instituição diz sobre cada proposta de Kátia?',
    rows: [
      'A cooperativa de crédito registra o depósito de Kátia como associada.',
      'O banco emite um certificado pelo depósito a prazo.',
    ],
    ask: 'As siglas RDC e CDB aparecem lado a lado no extrato. O que ajuda a separar uma da outra?',
    proof: [
      'As duas medem a inflação.',
      'O RDC vem da cooperativa e o CDB, do banco.',
      'O RDC é uma ação de outro país.',
    ],
    cue: 'Quem assumiu cada dívida com Kátia?',
  },
  {
    g: 21,
    r: 3,
    antes: 'Ana tem RDC de uma cooperativa e CDB de um banco, oferecidos no mesmo aplicativo.',
    q: 'Pelo site de uma corretora, Kátia aplicou num RDC de cooperativa e num CDB de banco.',
    items: [
      'Há duas instituições devendo a Kátia.',
      'O site torna os dois produtos bancários.',
      'A corretora é o caminho de acesso.',
    ],
    h: 'Ache quem deve o dinheiro em cada contrato.',
    ask: 'Kátia troca de corretora e os contratos seguem iguais. O que mudou?',
    proof: ['O emissor do RDC.', 'O CDB virou participação.', 'O canal de acesso.'],
  },
  {
    // 170 + 110 = 280 mil; 280 − 250 = 30 mil acima do teto. Segundo em 50: 170 + 50 = 220 mil.
    g: 22,
    r: 3,
    antes:
      'Uma pessoa tem dois créditos elegíveis no mesmo conglomerado, de R$ 180 mil e R$ 120 mil. Há folga no teto global.',
    q: 'Neusa aplicou a indenização em dois bancos do mesmo conglomerado: R$ 170 mil e R$ 110 mil elegíveis. Há folga no teto global.',
    items: [
      'Cada banco tem o seu próprio teto.',
      'Os dois somam R$ 280 mil.',
      'R$ 30 mil passam do teto de R$ 250 mil.',
    ],
    h: 'Os dois bancos contam como um só grupo?',
    ask: 'Se o segundo crédito cair para R$ 50 mil, quanto fica dentro do limite?',
    proof: ['R$ 170 mil.', 'R$ 220 mil.', 'R$ 250 mil.'],
  },
  {
    // 84 ÷ 1.200 = 7% (só dividendos, não o retorno total). Venda a 1.090: 1.090 + 84 − 1.200 = −26.
    g: 23,
    r: 3,
    antes:
      'Uma ação custou R$ 100 e distribuiu R$ 8. O preço de venda é desconhecido. Ignore custos.',
    q: 'Leandro comprou ações por R$ 1.200 e recebeu R$ 84 de dividendos. O preço de venda ainda é desconhecido. Ignore custos.',
    items: [
      'Os dividendos são uma entrada.',
      'O resultado total ainda pode ser negativo.',
      'O retorno total já é de 7%.',
    ],
    h: 'Junte tudo o que entrou e compare com o que saiu na compra.',
    ask: 'Se a venda for por R$ 1.090, qual é o resultado total?',
    proof: ['Perda de R$ 26.', 'Ganho de R$ 84.', 'Perda de R$ 110.'],
  },
  {
    g: 24,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Roberto estuda onde aplicar a reserva de longo prazo. Ligue cada bilhete à ficha.',
    facts: [
      'Fundo que recebe aluguel de hospitais e clínicas.',
      'Fundo que compra créditos de usinas de cana.',
      'Fundo que replica um índice da bolsa.',
    ],
  },
  {
    g: 24,
    r: 2,
    antes: 'Que tipo de fundo aparece em cada descrição?',
    q: 'Que fundo aparece em cada descrição do relatório que Roberto recebeu?',
    rows: [
      'Fundo dono de galpões de logística alugados a transportadoras.',
      'Fundo que financia máquinas de produtores de soja.',
    ],
    ask: 'Um fundo depende de imóveis e outro do agronegócio. Que nomes ajudam a separar os dois?',
    proof: ['Selic e limite do cartão.', 'FII e Fiagro.', 'CDB e fatura.'],
    cue: 'Que tipo de bem cada fundo tem na carteira?',
  },
  {
    g: 24,
    r: 3,
    antes: 'Um FII investe em galpões. Um Fiagro investe em dívidas do agronegócio.',
    q: 'O FII da carteira de Roberto tem galpões de logística. O Fiagro compra créditos de usinas de cana.',
    items: [
      'As duas carteiras têm riscos diferentes.',
      'É preciso olhar os ativos de cada fundo.',
      'Os dois fundos garantem renda fixa.',
    ],
    h: 'O nome do fundo conta o que ele tem hoje?',
    ask: 'O FII vende os galpões e passa a ter salas comerciais. O que rever?',
    proof: [
      'A promessa de renda certa todo mês.',
      'A cobertura do FGC para as cotas.',
      'Os riscos dos ativos que entraram e saíram.',
    ],
  },
]

export const CASOS_A: Caso[] = [...CASOS_A1, ...CASOS_A2]
