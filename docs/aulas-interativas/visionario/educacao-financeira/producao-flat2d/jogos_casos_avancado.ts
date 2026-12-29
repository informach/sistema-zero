// Casos próprios do avançado de finanças do Visionário (revisão de 22/12/2026, aplicados por
// jogos_dicas_20261222.ts). Cada rodada aqui era a rodada do avançado do Arquiteto (13 e 14 anos) com a mesma
// situação e os mesmos números; vários bilhetes tinham até o mesmo enunciado genérico ("Ligue cada bilhete à
// ficha que explica seu papel neste caso."). Mesma regra do básico e do intermediário: situação de 15 a 17
// anos, mesma mecânica, mesmo accepted e a alternativa certa na mesma posição. No avançado o relatório não
// tem lâmpada própria: a lição do gabarito repete a alternativa certa e a dica (h) da rodada. Os
// laboratórios ficam como estão (números nas calculadoras do player, comuns ao Arquiteto).
import { CASOS_A2 } from './jogos_casos_avancado_2'
import type { Caso } from './jogos_casos_tipos'

const CASOS_A1: Caso[] = [
  {
    // 8 × 50 = 400 = 4 × 100. Nove notas de 50 (450) por 400: cai 50.
    g: 1,
    r: 3,
    antes: 'Uma carteira tinha cinco notas de R$ 10. Elas foram trocadas por uma nota de R$ 50.',
    q: 'O primeiro salário de Rafa veio em oito notas de R$ 50. No banco, ele trocou todas por quatro notas de R$ 100.',
    items: [
      'O valor se manteve.',
      'A quantidade de notas caiu de oito para quatro.',
      'Rafa perdeu R$ 200 na troca.',
    ],
    h: 'Separe quantas notas há de quanto dinheiro há.',
    ask: 'E se fossem nove notas de R$ 50 pelas mesmas quatro notas de R$ 100?',
    proof: ['O valor aumentaria R$ 50.', 'O valor cairia R$ 50.', 'O valor não mudaria.'],
  },
  {
    g: 2,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'O primeiro CDB de Nina tem três papéis por trás. Ligue cada bilhete à ficha.',
    facts: [
      'Lança o depósito a prazo para captar dinheiro.',
      'Decidiu a taxa básica numa reunião.',
      'Diz que o CDB paga 103% do CDI.',
    ],
  },
  {
    g: 2,
    r: 2,
    antes: 'Quem pode mudar a oferta de um banco e quem pode mudar a meta de juros?',
    q: 'Quem pode mudar a taxa do CDB de Nina e quem pode mudar a meta de juros do país?',
    rows: [
      'Subiu a taxa do CDB para atrair novos clientes.',
      'Decidiu numa reunião a nova meta de juros do país.',
    ],
    ask: 'Um banco digital lança um CDB com taxa alta. Isso muda a meta nacional da Selic?',
    proof: [
      'Sim. O banco com maior taxa define a meta.',
      'Sim. Toda instituição financeira tem essa função.',
      'Não. Emitir CDB e decidir a meta são funções diferentes.',
    ],
    cue: 'Quem decide a meta da Selic? E quem decide a taxa de um CDB?',
  },
  {
    g: 2,
    r: 3,
    antes: 'Um banco aumentou o rendimento do CDB. A ata do Copom manteve a meta Selic.',
    q: 'O banco digital de Nina subiu a taxa do CDB. Na mesma semana, o Copom manteve a meta Selic.',
    items: [
      'A taxa oferecida pelo CDB mudou.',
      'Ao anunciar o CDB, o banco alterou a meta.',
      'A meta do país não mudou.',
    ],
    h: 'Confira quem assina cada comunicado.',
    ask: 'Que documento faria rever a conclusão sobre a meta?',
    proof: [
      'Uma nova decisão do Copom mudando a meta.',
      'Outra oferta no aplicativo.',
      'Um extrato com juros maiores.',
    ],
  },
  {
    // Kit 210 − 180 = 30. As duas peças necessárias: 180 + 45 − 210 = 15.
    g: 3,
    r: 3,
    antes:
      'Uma mochila custa R$ 90. Com o estojo anunciado como brinde, o total é R$ 105. O estojo avulso custa R$ 20.',
    q: 'Um fone custa R$ 180. Com a capa anunciada como “brinde”, o kit sai por R$ 210. A capa avulsa custa R$ 45.',
    items: [
      'O kit cobra R$ 30 a mais.',
      'A palavra brinde prova que a capa sai de graça.',
      'Se a capa não tem uso, gastar R$ 180 basta.',
    ],
    h: 'Compare com o custo de comprar só o que será usado.',
    ask: 'Se o fone e a capa forem necessários, sem frete, quanto o kit economiza?',
    proof: ['R$ 30.', 'R$ 45.', 'R$ 15.'],
  },
  {
    // 104 ÷ 2 = 52; 104 − 55 = 49; as duas: 110 − 104 = 6.
    g: 5,
    r: 3,
    antes: 'Uma peça custa R$ 40 e o pacote com duas custa R$ 79. Hoje só uma tem uso.',
    q: 'Uma camiseta do uniforme do estágio custa R$ 55 e o pacote com duas custa R$ 104. Hoje só uma tem uso.',
    items: [
      'O pacote sai a R$ 52 por camiseta.',
      'Comprar só uma gasta R$ 49 a menos hoje.',
      'O pacote sempre economiza R$ 6.',
    ],
    h: 'Mantenha a mesma necessidade ao comparar os totais.',
    ask: 'Se as duas forem necessárias, quanto o pacote economiza?',
    proof: ['R$ 6.', 'R$ 49.', 'R$ 55.'],
  },
  {
    // 60 + 4 × 85 = 400; preço 450: faltam 50; (450 − 60) ÷ 4 = 97,50.
    g: 6,
    r: 3,
    antes: 'Já há R$ 20. Quatro aportes de R$ 25 completam R$ 120. O novo preço é R$ 135.',
    q: 'Lara já tem R$ 60. Quatro aportes de R$ 85 completariam os R$ 400 da carteira de motorista. O preço subiu para R$ 450.',
    items: [
      'O plano ficou R$ 50 abaixo da meta.',
      'Um aporte extra de R$ 85 resolve.',
      'Ainda sobram R$ 35 com quatro aportes.',
    ],
    h: 'Desconte o valor que já está guardado.',
    ask: 'Para manter quatro aportes iguais, qual o mínimo por aporte?',
    proof: ['R$ 85.', 'R$ 112,50.', 'R$ 97,50.'],
  },
  {
    // 30% de 150 = 45; 30% de 300 = 90; 45 ÷ 300 = 15%.
    g: 7,
    r: 3,
    antes: 'A turma A separou metade de 120 peças. A turma B separou metade de 240.',
    q: 'Na turma A, 30% de 150 estudantes conseguiram estágio. Na turma B, 30% de 300.',
    items: [
      'A turma A teve 45 estagiários.',
      'A mesma porcentagem sempre representa a mesma quantidade.',
      'B teve o dobro de estagiários de A.',
    ],
    h: 'Separe o tamanho da parte do tamanho do todo.',
    ask: 'Que porcentagem dos 300 de B daria a mesma quantidade de A?',
    proof: ['60%.', '15%.', '30%.'],
  },
  {
    // 500 → 550 (+50) → 495 (−55). Com 20% sobre 550: 440.
    g: 8,
    r: 3,
    antes: 'Um produto de R$ 200 sobe 20% e depois cai 20%.',
    q: 'Um curso de R$ 500 sobe 10% e depois cai 10%.',
    items: [
      'As duas mudanças se anularam.',
      'O acréscimo foi de R$ 50.',
      'O desconto foi de R$ 55.',
    ],
    h: 'Sobre qual preço o desconto é calculado?',
    ask: 'Depois da alta, se o desconto fosse de 20%, qual seria o preço?',
    proof: ['R$ 440.', 'R$ 450.', 'R$ 500.'],
  },
  {
    // 5% de 400 = 20 por mês; 4 meses: 480 (fator 1,20); 5 meses: 500.
    g: 9,
    r: 3,
    antes: 'Em juros simples de 10% ao mês, R$ 200 viraram R$ 260 em três meses.',
    q: 'Em juros simples de 5% ao mês, os R$ 400 de Theo viraram R$ 480 em quatro meses.',
    items: [
      'No quarto mês, a base passou a R$ 460.',
      'Cada mês rendeu R$ 20.',
      'O fator acumulado foi 1,20.',
    ],
    h: 'Nos juros simples, a base muda de um mês para o outro?',
    ask: 'Quanto haveria no fim do quinto mês, sem outros movimentos?',
    proof: ['R$ 504.', 'R$ 520.', 'R$ 500.'],
  },
  {
    // 2.000 → 2.100 → 2.205 → 2.315,25; terceiro mês: 110,25.
    g: 10,
    r: 3,
    antes: 'A 10% compostos por mês, R$ 200 chegaram a R$ 266,20 em três meses.',
    q: 'A 5% compostos ao mês, R$ 2.000 chegaram a R$ 2.315,25 em três meses.',
    items: [
      'O segundo mês começou com R$ 2.100.',
      'O terceiro mês rendeu R$ 110,25.',
      'O juro ficou fixo em R$ 100 por mês.',
    ],
    h: 'Cada mês usa qual saldo como base?',
    ask: 'Se o prazo terminasse um mês antes, qual seria o montante?',
    proof: ['R$ 2.200.', 'R$ 2.205.', 'R$ 2.215,25.'],
  },
  {
    // À vista: 900 − 600 = 300, faltam 100 para os 400 de amanhã. Com +150: 1.050 − 600 − 400 = 50.
    g: 11,
    r: 3,
    antes:
      'A turma tem R$ 300 e precisa de R$ 130 amanhã. Uma compra custa R$ 200 à vista ou duas vezes R$ 110, a primeira hoje.',
    q: 'Caio tem R$ 900 e precisa de R$ 400 amanhã para a matrícula. O notebook custa R$ 600 à vista ou duas vezes de R$ 330, a primeira hoje.',
    items: [
      'À vista, faltariam R$ 100 amanhã.',
      'O menor custo total basta para decidir.',
      'As duas parcelas somam R$ 660.',
    ],
    h: 'Compare o caixa de amanhã com o total no fim do contrato.',
    ask: 'Com mais R$ 150 hoje, quanto sobra pagando à vista e guardando a matrícula?',
    proof: ['R$ 50.', 'R$ 150.', 'Faltam R$ 100.'],
  },
  {
    g: 12,
    r: 3,
    antes: 'O saldo líquido subiu 12% e os preços subiram 6% no mesmo período.',
    q: 'O saldo líquido de Bia subiu 9% e os preços subiram 4% no mesmo período.',
    items: [
      'O poder de compra cresceu.',
      'O ganho real exato é de 5%.',
      'O fator real é 1,09 dividido por 1,04.',
    ],
    h: 'Compare fatores no mesmo intervalo de tempo.',
    ask: 'Se os preços subissem 9% e o saldo também 9%, o que mudaria?',
    proof: ['O ganho real dobraria.', 'O poder de compra cairia 9%.', 'O ganho real zeraria.'],
  },
  {
    g: 13,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Caio pesquisa um empréstimo para a moto de entrega. Ligue cada bilhete à ficha.',
    facts: [
      'O comitê manteve a meta em 10,5% ao ano.',
      'O contrato prevê 24% ao ano.',
      'Soma juros, tarifas e seguro obrigatório.',
    ],
  },
  {
    g: 13,
    r: 2,
    antes: 'A taxa de referência e o custo de um empréstimo precisam andar juntos?',
    q: 'A taxa de referência e o custo do empréstimo de Caio precisam andar juntos?',
    rows: [
      'Ficou em 10,5% na reunião do Copom.',
      'Subiu para 26% depois que o banco revisou o risco de Caio.',
    ],
    ask: 'Pode haver uma taxa de empréstimo diferente da Selic?',
    proof: [
      'Sim. Risco e custos também entram no preço do crédito.',
      'Não. A Selic fixa o preço de cada contrato.',
      'Não. A taxa só muda quando o Copom autoriza.',
    ],
    cue: 'A meta é uma referência. O que mais entra no preço que um banco cobra de Caio?',
  },
  {
    // 24 − 10,5 = 13,5 pontos.
    g: 13,
    r: 3,
    antes: 'Meta Selic de 9% ao ano. Empréstimo a 17% ao ano, antes de tarifas.',
    q: 'Meta Selic de 10,5% ao ano. O empréstimo de Caio cobra 24% ao ano, antes das tarifas.',
    items: [
      'O contrato é proibido por ser diferente da Selic.',
      'Há 13,5 pontos percentuais de diferença.',
      'Ainda é preciso ver o custo total.',
    ],
    h: 'Taxa de juros e custo total querem dizer a mesma coisa?',
    ask: 'A taxa do contrato cai para 10,5%. O custo total já é igual aos juros?',
    proof: [
      'Sim, porque as tarifas somem.',
      'É preciso ver tarifas, impostos e outros encargos.',
      'Sim, basta a taxa coincidir com a Selic.',
    ],
  },
  {
    // 800 × 1,25 = 1.000. Quantidade −20%: 1.000 × 0,80 = 800.
    g: 14,
    r: 3,
    antes:
      'O preço unitário subiu 20%. A quantidade produzida não mudou. A receita inicial era R$ 1.000.',
    q: 'O preço do brigadeiro que Lara vende subiu 25%. A quantidade vendida não mudou. A receita era R$ 800 por mês.',
    items: [
      'A receita nova é R$ 1.000.',
      'A alta em reais veio do preço.',
      'A quantidade vendida subiu 25%.',
    ],
    h: 'Aplique as mudanças de preço e de quantidade à receita do começo.',
    ask: 'E se a quantidade caísse 20%, mantida a alta de preço?',
    proof: ['A receita voltaria a R$ 800.', 'A receita seria R$ 840.', 'A receita seria R$ 1.000.'],
  },
  {
    g: 15,
    r: 1,
    antes: 'Qual critério combina com cada bilhete?',
    q: 'Bia separa o dinheiro do estágio por objetivo. Que critério combina com cada bilhete?',
    facts: [
      'A taxa do vestibular vence na semana que vem.',
      'A faculdade começa daqui a dois anos.',
      'O celular pode quebrar a qualquer momento.',
    ],
  },
  {
    g: 15,
    r: 2,
    antes: 'Em qual dos dois projetos o acesso rápido ao dinheiro é mais importante?',
    q: 'Em qual dos dois planos de Bia o acesso rápido ao dinheiro pesa mais?',
    rows: [
      'A inscrição do vestibular vence nesta sexta.',
      'O intercâmbio só começa daqui a quatro anos.',
    ],
    ask: 'Bia e o irmão têm objetivos com prazos diferentes. Devem escolher sempre a mesma aplicação?',
    proof: [
      'Sim. Há um produto melhor para todo mundo.',
      'Não. Finalidade, prazo, acesso e riscos precisam ser comparados.',
      'Sim. Só a taxa anunciada decide.',
    ],
    cue: 'O que muda de um objetivo para o outro, além do valor?',
  },
  {
    g: 15,
    r: 3,
    antes:
      'A taxa de B é maior. A permite saque hoje. B bloqueia o dinheiro por dois anos. A meta vence amanhã.',
    q: 'O CDB B paga mais. O A permite sacar hoje. O B prende o dinheiro por um ano. A inscrição de Bia vence amanhã.',
    items: [
      'B não libera o dinheiro a tempo.',
      'O prazo muda a escolha.',
      'A taxa maior resolve o atraso.',
    ],
    h: 'Veja a data do uso antes de olhar a taxa.',
    ask: 'O objetivo passa a ser daqui a dois anos. Qual é o próximo passo?',
    proof: [
      'Escolher B sem olhar os custos.',
      'Excluir B porque antes não servia.',
      'Reavaliar B, comparando riscos e valores líquidos.',
    ],
  },
  {
    g: 16,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Theo anotou três problemas da primeira carteira de investimentos. Ligue cada um à ficha.',
    facts: [
      'A empresa da debênture não pagou os juros.',
      'A cotação do título caiu na semana.',
      'Ninguém quis comprar o título no dia em que ele precisou.',
    ],
  },
  {
    g: 16,
    r: 2,
    antes: 'Que risco se concretizou em cada caso?',
    q: 'Que risco aconteceu em cada caso da carteira de Theo?',
    rows: [
      'A empresa não pagou na data combinada.',
      'Os juros do mercado subiram e o preço do título caiu.',
    ],
    ask: 'Um título tem proteção de crédito e pode variar de preço antes do vencimento. Qual frase separa os riscos?',
    proof: [
      'Proteção de crédito não elimina perda de mercado.',
      'Toda garantia mantém o preço fixo.',
      'Variação de preço é sempre calote do emissor.',
    ],
    cue: 'De onde vem cada perda: de quem deve ou do preço do dia?',
  },
  {
    g: 16,
    r: 3,
    antes: 'O emissor paga em dia. A cotação do título cai de R$ 100 para R$ 94.',
    q: 'A empresa paga em dia. A cotação do título de Theo cai de R$ 1.000 para R$ 960.',
    items: [
      'Vender hoje daria perda de R$ 40.',
      'A queda prova que a empresa deu calote.',
      'A queda pode vir do mercado.',
    ],
    h: 'Separe a dívida que venceu do preço do dia.',
    ask: 'Agora a empresa deixa de pagar na data. Que risco aconteceu?',
    proof: ['Só demora para achar comprador.', 'Crédito.', 'Só oscilação da cotação.'],
  },
  {
    g: 17,
    r: 1,
    antes: 'Qual critério combina com cada bilhete?',
    q: 'Igor acompanha a vida de um título prefixado. Que critério combina com cada bilhete?',
    facts: [
      'Recebe o valor previsto se o emissor pagar no fim.',
      'Vende o título antes do prazo, pelo preço do dia.',
      'Pagou R$ 2.000 pelo título.',
    ],
  },
  {
    g: 17,
    r: 2,
    antes: 'Quando o preço de mercado interfere no que você recebe?',
    q: 'Quando o preço de mercado mexe no que Igor recebe?',
    rows: [
      'O título chega ao último dia e é pago.',
      'Para pagar a viagem, Igor vende oito meses antes.',
    ],
    ask: 'Um prefixado foi vendido antes do vencimento. Dá para prometer sempre o valor previsto para o vencimento?',
    proof: [
      'Sim. Renda fixa impede qualquer oscilação.',
      'Sim. A data da venda não importa.',
      'Não. A venda antecipada pode ter preço diferente.',
    ],
    cue: 'A regra do contrato vale para quem espera. E para quem sai antes?',
  },
  {
    // Pagou 2.000; oferta 1.950: perda de 50. Oferta 2.120: ganho de 120.
    g: 17,
    r: 3,
    antes:
      'Por R$ 900, Caio comprou um título que paga R$ 1.000 no vencimento. Hoje oferece-se R$ 880.',
    q: 'Por R$ 2.000, Igor comprou um título que paga R$ 2.300 no vencimento. Hoje a oferta de compra é R$ 1.950.',
    items: [
      'Vender hoje dá R$ 300 de lucro.',
      'Hoje a venda daria perda de R$ 50.',
      'O valor combinado vale para outra data.',
    ],
    h: 'Compare a oferta de hoje com o que foi pago.',
    ask: 'Se a oferta subir para R$ 2.120, o que muda, sem custos?',
    proof: [
      'A venda agora dá ganho de R$ 120.',
      'O ganho passa a R$ 300.',
      'O vencimento muda sozinho.',
    ],
  },
  {
    // 104% de 12,5% = 13%; 104% de 10% = 10,4%.
    g: 18,
    r: 3,
    antes:
      'O contrato usa 110% de uma referência. Para simular, a equipe supôs referência de 10% no período.',
    q: 'O CDB de Nina paga 104% do CDI. Para simular, ela supôs um CDI de 12,5% no período.',
    items: [
      'O retorno certo é 104% do capital.',
      'O cenário dá taxa de 13%.',
      'O CDI futuro ainda é incerto.',
    ],
    h: 'Os 104% valem sobre o capital ou sobre a taxa do CDI?',
    ask: 'Na mesma aproximação, com CDI de 10%, qual taxa resulta?',
    proof: ['10%.', '14%.', '10,4%.'],
  },
  {
    g: 19,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'A avó de Lara tem uma poupança antiga. Ligue cada bilhete à ficha.',
    facts: [
      'Dinheiro depositado em 2009.',
      'Dinheiro depositado neste ano.',
      'A taxa básica está em 7,5% ao ano.',
    ],
  },
  {
    g: 19,
    r: 2,
    antes: 'Duas quantias na mesma poupança podem seguir regras diferentes?',
    q: 'Duas quantias na mesma poupança da avó podem seguir regras diferentes?',
    rows: [
      'Valor depositado em 2011 e mantido na conta.',
      'Depósito feito este ano na mesma conta.',
    ],
    ask: 'Um vídeo diz que a poupança sempre paga a mesma parcela adicional, em qualquer cenário da Selic. Qual é o problema?',
    proof: [
      'A regra depende do cenário e da data dos depósitos.',
      'O erro é que poupança é ação de empresa.',
      'Nenhum. Toda regra financeira é fixa.',
    ],
    cue: 'Que dois dados mudam a regra: a data do depósito e o que mais?',
  },
  {
    // Meta de 10% (acima de 8,5%): os dois depósitos usam 0,5% ao mês mais TR.
    g: 19,
    r: 3,
    antes: 'A meta Selic é de 8% ao ano. Uma conta reúne depósitos feitos em 2011 e em 2025.',
    q: 'A meta Selic está em 7,5% ao ano. A poupança da avó de Lara tem depósitos de 2009 e deste ano.',
    items: [
      'As datas dos depósitos importam.',
      'É preciso separar os dois saldos.',
      'É obrigatório aplicar 70% da meta aos dois saldos.',
    ],
    h: 'Para depósitos novos, em que nível da meta a regra muda?',
    ask: 'A meta sobe para 10% ao ano. Como ficam as parcelas adicionais neste cenário?',
    proof: [
      'O depósito antigo perde o rendimento.',
      'Os dois usam 0,5% ao mês, além da TR.',
      'Os dois usam 70% da Selic.',
    ],
  },
  {
    g: 20,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Bia lê a ficha de um título do Tesouro. Ligue cada bilhete à ficha.',
    facts: [
      'Diz em que dia o dinheiro do resgate cai na conta.',
      'Explica qual taxa corrige o valor.',
      'Mostra o último dia do título.',
    ],
  },
  {
    g: 20,
    r: 2,
    antes: 'Qual informação ajuda a planejar o dia do pagamento?',
    q: 'Que informação ajuda Bia a planejar o dia do pagamento da inscrição?',
    rows: ['Se pedir na terça, o dinheiro cai na quarta.', 'O valor acompanha a Selic.'],
    ask: 'Um post diz que todos os títulos têm o acesso do Tesouro Reserva. O que revisar?',
    proof: [
      'Só a cor do post.',
      'Nada. Todos têm o mesmo fluxo e acesso.',
      'As regras de cada título, que não são iguais por definição.',
    ],
    cue: 'Cada título tem a sua ficha. O que vale para um vale para todos?',
  },
  {
    g: 20,
    r: 3,
    antes:
      'Uma postagem copia para todos os títulos o horário de resgate anunciado para o Tesouro Reserva.',
    q: 'Um vídeo copia para todos os títulos o horário de resgate anunciado para o Tesouro Reserva.',
    items: [
      'O anúncio fala de um produto específico.',
      'O emissor ser o mesmo garante horários iguais.',
      'Falta ver as regras dos outros títulos.',
    ],
    h: 'Veja o alcance e a data da informação.',
    ask: 'Duas fichas oficiais confirmam o mesmo horário hoje. O que dá para afirmar?',
    proof: [
      'Os horários coincidem nesses dois casos, nessa data.',
      'Todos os títulos sempre terão o mesmo horário.',
      'As taxas dos dois títulos são iguais.',
    ],
  },
  {
    g: 21,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Davi compara três aplicações da família. Ligue cada bilhete à ficha.',
    facts: [
      'A família aplica na cooperativa de que é associada.',
      'O banco digital pega o dinheiro emprestado por um prazo.',
      'Quem compra vira sócio da empresa.',
    ],
  },
  {
    g: 21,
    r: 2,
    antes: 'O que o tipo de instituição revela sobre o depósito?',
    q: 'O que o tipo de instituição revela sobre cada depósito de Davi?',
    rows: [
      'A cooperativa emite um recibo de depósito.',
      'O banco emite um certificado de depósito.',
    ],
    ask: 'RDC e CDB aparecem em dois cartões. Que relação ajuda a separar os dois?',
    proof: [
      'Os dois são índices de inflação.',
      'O RDC se liga à cooperativa e o CDB, ao banco.',
      'O RDC é sempre uma ação estrangeira.',
    ],
    cue: 'Quem emite cada um? Isso explica as siglas.',
  },
  {
    g: 21,
    r: 3,
    antes: 'Ana tem RDC de uma cooperativa e CDB de um banco, oferecidos no mesmo aplicativo.',
    q: 'Davi tem RDC de uma cooperativa e CDB de um banco, os dois comprados no mesmo aplicativo.',
    items: [
      'Há dois emissores.',
      'O aplicativo transforma os dois em produtos bancários.',
      'O aplicativo é só um canal de acesso.',
    ],
    h: 'Ache a instituição que assumiu cada dívida.',
    ask: 'Muda o aplicativo, e os contratos continuam iguais. O que mudou?',
    proof: ['O emissor do RDC.', 'O CDB virou ação.', 'O canal de acesso.'],
  },
  {
    // 200 + 90 = 290 mil (40 acima de 250). Com 30 no segundo: 230 mil.
    g: 22,
    r: 3,
    antes:
      'Uma pessoa tem dois créditos elegíveis no mesmo conglomerado, de R$ 180 mil e R$ 120 mil. Há folga no teto global.',
    q: 'O tio de Nina tem dois créditos elegíveis no mesmo conglomerado, de R$ 200 mil e R$ 90 mil. Há folga no teto global.',
    items: [
      'Cada produto ganha o seu teto.',
      'Os dois somam R$ 290 mil.',
      'R$ 40 mil passam do teto de R$ 250 mil.',
    ],
    h: 'No mesmo grupo, os créditos do titular se somam antes do teto?',
    ask: 'Se o segundo crédito cair para R$ 30 mil, quanto fica dentro do limite?',
    proof: ['R$ 200 mil.', 'R$ 230 mil.', 'R$ 250 mil.'],
  },
  {
    // 228 + 15 − 250 = −7.
    g: 23,
    r: 3,
    antes:
      'Uma ação custou R$ 100 e distribuiu R$ 8. O preço de venda é desconhecido. Ignore custos.',
    q: 'Theo comprou uma ação por R$ 250 e recebeu R$ 15 de dividendos. O preço de venda ainda é desconhecido. Ignore custos.',
    items: [
      'O dividendo é uma entrada.',
      'Ainda pode haver prejuízo no total.',
      'O retorno total já é de 6%.',
    ],
    h: 'Some o que entra na venda e nos dividendos e desconte a compra.',
    ask: 'Se a venda for por R$ 228, qual é o resultado total?',
    proof: ['Perda de R$ 7.', 'Ganho de R$ 15.', 'Perda de R$ 22.'],
  },
  {
    g: 24,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Theo compara três fundos na corretora. Ligue cada bilhete à ficha.',
    facts: [
      'Fundo que recebe aluguel de escritórios.',
      'Fundo que financia cooperativas do campo.',
      'Fundo que tenta seguir um índice de ações.',
    ],
  },
  {
    g: 24,
    r: 2,
    antes: 'Que tipo de fundo aparece em cada descrição?',
    q: 'Que tipo de fundo aparece em cada descrição que Theo leu?',
    rows: [
      'Fundo de lojas de shopping para aluguel.',
      'Fundo que investe em créditos de produtores de grãos.',
    ],
    ask: 'Um fundo está ligado a imóveis e outro ao agronegócio. Que nomes ajudam a distinguir?',
    proof: ['IPCA e limite de crédito.', 'FII e Fiagro.', 'CDB e fatura do cartão.'],
    cue: 'Os nomes se ligam ao tipo de ativo que cada fundo compra?',
  },
  {
    g: 24,
    r: 3,
    antes: 'Um FII investe em galpões. Um Fiagro investe em dívidas do agronegócio.',
    q: 'Um FII que Theo olhou investe em lojas de shopping. Um Fiagro investe em dívidas de produtores rurais.',
    items: [
      'As carteiras têm exposições diferentes.',
      'É preciso examinar os ativos.',
      'Os dois fundos prometem retorno fixo.',
    ],
    h: 'O nome do fundo basta para descrever a carteira?',
    ask: 'O Fiagro passa a comprar terras agrícolas. O que rever?',
    proof: [
      'A certeza de renda fixa mensal.',
      'O valor garantido pelo FGC para as cotas.',
      'Os riscos dos ativos que entraram e saíram.',
    ],
  },
  {
    // 864 ÷ 832 ≈ 1,0385 (≈ 3,85%). Com taxa extra: 832 ÷ 832 = 1 (0%).
    g: 25,
    r: 3,
    antes: 'R$ 100 viraram R$ 112 líquidos. A cesta de R$ 100 passou a R$ 106.',
    q: 'Os R$ 800 de Bia viraram R$ 864 líquidos. A cesta de R$ 800 passou a R$ 832.',
    items: [
      'O saldo compra mais de uma cesta.',
      'O ganho real é de exatamente 4%.',
      'O ganho real fica perto de 3,85%.',
    ],
    h: 'Quantas cestas o saldo disponível compra?',
    ask: 'Uma taxa extra de R$ 32 reduz o saldo a R$ 832. Qual o novo ganho real?',
    proof: ['3,85%.', '0%.', '4%.'],
  },
  {
    // 500 × 1,08 = 540; 500 ÷ 1,08 ≈ 462,96.
    g: 26,
    r: 3,
    antes:
      'Ana pode receber R$ 100 hoje ou R$ 100 em um mês. A taxa de comparação é 10% ao mês, sem risco nem custos.',
    q: 'Igor pode receber R$ 500 hoje ou R$ 500 daqui a um ano. A taxa de comparação é 8% ao ano, sem risco nem custos.',
    items: [
      'Receber daqui a um ano é sempre melhor.',
      'Os valores nominais são iguais.',
      'R$ 500 hoje equivalem a R$ 540 daqui a um ano.',
    ],
    h: 'Leve as duas propostas para a mesma data.',
    ask: 'Que valor daqui a um ano deixaria as propostas equivalentes?',
    proof: ['R$ 540.', 'R$ 500.', 'R$ 462,96.'],
  },
]

export const CASOS_A: Caso[] = [...CASOS_A1, ...CASOS_A2]
