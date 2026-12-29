// Casos próprios do intermediário de finanças do Visionário (revisão de 22/12/2026, aplicados por
// jogos_dicas_20261222.ts). Cada rodada aqui era a rodada do intermediário do Arquiteto (13 e 14 anos) com a
// mesma situação e os mesmos números. Mesma regra do básico (jogos_casos_basico.ts): situação de 15 a 17
// anos, mesma mecânica, mesmo accepted e a alternativa certa na mesma posição. Nos relatórios, as frases
// novas mantêm o padrão de verdadeiras e falsas; nas fichas em linhas, a evidência e o detalhe do gabarito
// ("linha → ficha") são refeitos pelas linhas novas. Os laboratórios ficam como estão: os números deles estão
// nas calculadoras do player, comuns ao Arquiteto (ver REVIEW.md do curso).

import { CASOS_I2 } from './jogos_casos_intermediario_2'
import type { Caso } from './jogos_casos_tipos'

const CASOS_I1: Caso[] = [
  {
    // 140 − 125 = 15. Novo preço 150: faltam 10.
    g: 1,
    r: 3,
    antes:
      'Caio quer o livro de Bia. Ela prefere um jogo. Duda paga R$ 32 pelo jogo de Caio e Bia pede R$ 30 pelo livro.',
    q: 'Rafa quer o fone usado de Bia, que prefere dinheiro. Um vizinho paga R$ 140 pelo patinete de Rafa, e Bia pede R$ 125 pelo fone.',
    items: [
      'Rafa pode vender o patinete e pagar o fone.',
      'Depois das duas operações, sobram R$ 15.',
      'Bia precisa aceitar o patinete para vender o fone.',
    ],
    h: 'Quem paga a Rafa? Quem vende o fone? Acompanhe as duas operações em ordem.',
    ask: 'Bia só aceita dinheiro e agora pede R$ 150. O que recomendar a Rafa depois da venda?',
    proof: [
      'Entregar o patinete que já vendeu.',
      'Juntar mais R$ 10 ou negociar o preço.',
      'Comprar e ficar com R$ 10.',
    ],
    cue: 'Compare o dinheiro recebido na venda com o novo preço. O patinete já não é de Rafa.',
  },
  {
    g: 2,
    r: 1,
    antes: 'Lia vai pagar o conserto do celular e contratar proteção contra roubo. Quem faz o quê?',
    q: 'Nina pagou o conserto do notebook da faculdade e contratou um seguro contra roubo. Quem faz o quê?',
    facts: [
      'Enviou o Pix de R$ 350 autorizado por Nina.',
      'Analisa o pedido de roubo conforme a apólice.',
      'Caiu de R$ 900 para R$ 550.',
    ],
  },
  {
    g: 2,
    r: 2,
    antes: 'Um aplicativo reúne conta e seguro. A quem encaminhar cada pedido?',
    q: 'O aplicativo do banco de Nina mostra a conta e o seguro do notebook. A quem levar cada pedido?',
    rows: [
      'Contestar um Pix de R$ 350 que saiu da conta.',
      'Pedir a indenização prevista na apólice.',
    ],
    ask: 'O seguro foi vendido no aplicativo do banco. Quem assume a cobertura?',
    proof: ['Sempre o banco da conta.', 'Quem recebeu o Pix.', 'A seguradora indicada na apólice.'],
    cue: 'O aplicativo reúne serviços. Quem assinou cada contrato com Nina?',
  },
  {
    g: 2,
    r: 3,
    antes:
      'A apólice foi contratada no app da conta. O pagamento de R$ 28 saiu duas vezes e a seguradora ainda analisa o pedido.',
    q: 'O seguro foi contratado no aplicativo da conta. O pagamento de R$ 350 do conserto saiu duas vezes, e a seguradora ainda analisa um pedido.',
    items: [
      'O banco da conta pode rastrear os dois débitos.',
      'O débito repetido aumenta o valor do seguro.',
      'O que o seguro cobre está na apólice.',
    ],
    h: 'Separe o registro do pagamento da análise do seguro. Um débito repetido muda o contrato de seguro?',
    ask: 'O extrato oficial mostra dois débitos de R$ 350, mas só um era devido. Que valor contestar, e com quem?',
    proof: [
      'R$ 350, com o banco da conta.',
      'R$ 700, com a seguradora.',
      'Nada, porque há seguro.',
    ],
    cue: 'Separe o débito devido do repetido. O pedido ao seguro corre por outro caminho.',
  },
  {
    g: 3,
    r: 1,
    antes: 'A mesma bicicleta aparece em três planos. Identifique o papel de cada informação.',
    q: 'O mesmo notebook aparece no plano de três pessoas. Identifique o papel de cada informação.',
    facts: [
      'O notebook de Caio quebrou e o curso técnico on-line começa amanhã.',
      'Duda quer um modelo mais fino, mas o dela funciona bem.',
      '“Oferta válida só até meia-noite.”',
    ],
  },
  {
    g: 3,
    r: 2,
    antes: 'Uma aluna quer a bicicleta da vitrine. O contexto mudou. Como classificar a compra?',
    q: 'Uma estudante quer o notebook da vitrine. O contexto mudou. Como classificar a compra?',
    rows: [
      'O notebook atual roda os programas do curso sem problema.',
      'O atual queimou, o conserto custa mais que um novo e as aulas são on-line.',
    ],
    ask: 'Que dado poderia mudar a segunda avaliação?',
    proof: [
      'O modelo novo ganhou mais curtidas.',
      'A escola passou a emprestar notebooks para as aulas.',
      'O anúncio mudou de cor.',
    ],
    cue: 'Uma alternativa para assistir às aulas muda a necessidade? O anúncio, sozinho, não decide.',
  },
  {
    g: 3,
    r: 3,
    antes:
      'Rafa precisa ir ao treino. Há ônibus gratuito no horário e uma bicicleta em promoção. A loja anuncia “última chance”.',
    q: 'Duda precisa chegar ao estágio. Há fretado gratuito da empresa no horário e um patinete elétrico em promoção. A loja anuncia “última chance”.',
    items: [
      'O fretado é uma alternativa a considerar.',
      'O desconto prova que o patinete é indispensável.',
      'O anúncio pode criar pressa.',
    ],
    h: 'Quais caminhos levam Duda ao estágio? Separe a informação sobre o trajeto da pressão da loja.',
    ask: 'O fretado foi cancelado. Duda pode ir de carona segura e gratuita com uma colega todo dia. Como avaliar a promoção?',
    proof: [
      'Declarar a compra indispensável.',
      'Comprar antes que o relógio do anúncio zere.',
      'Comparar a carona com os custos de ter o patinete.',
    ],
    cue: 'O que Duda precisa é chegar ao estágio. Existe outro jeito viável de chegar?',
  },
  {
    // 1.100 − 640 = 460; com o reembolso, 495. Sem ele e com a tarifa: 460 − 25 = 435.
    g: 4,
    r: 3,
    antes:
      'O caixa começou zerado. Entraram R$ 540 e saíram R$ 270. Um extra de R$ 10 só chega amanhã.',
    q: 'A conta do estágio de Bia começou o mês zerada. Entraram R$ 1.100 e saíram R$ 640. Um reembolso de R$ 35 só cai amanhã.',
    items: [
      'Os R$ 35 já estão disponíveis hoje.',
      'O fechamento de hoje é R$ 460.',
      'Com o reembolso, amanhã haverá R$ 495 se nada mais mudar.',
    ],
    h: 'Trace uma linha no fim de hoje. Em que lado da linha entra o reembolso?',
    ask: 'O reembolso foi cancelado e amanhã sai uma tarifa de R$ 25. Quanto Bia poderá usar sem ficar no negativo?',
    proof: ['R$ 470.', 'R$ 435.', 'R$ 460.'],
    cue: 'O que ainda não entrou não conta. Parta do fechamento de hoje e veja o que sai amanhã.',
  },
  {
    // A: 260 + 25 = 285; B: 299. A economiza 14. Entrega de 39: A = 299, empate.
    g: 5,
    r: 3,
    antes:
      'A vende por R$ 40 e cobra R$ 10 de entrega. B cobra R$ 52 com entrega. Ambos entregam no prazo.',
    q: 'Na loja A, o tênis de corrida custa R$ 260 mais R$ 25 de entrega. Na B, sai por R$ 299 com entrega. As duas entregam no prazo.',
    items: ['A custa R$ 285 no total.', 'A economiza R$ 14.', 'A economiza R$ 39 com a entrega.'],
    h: 'Coloque a entrega na conta antes de comparar. A diferença das etiquetas é outra medida.',
    ask: 'A entrega de A sobe para R$ 39. Se B puder entregar um dia antes, sem custo a mais, o que muda?',
    proof: [
      'Os custos empatam e B ganha no prazo.',
      'A ainda custa R$ 14 a menos.',
      'B agora custa R$ 39 a mais.',
    ],
    cue: 'Refaça só o total de A com a entrega nova. Se os preços empatarem, outro critério pode decidir.',
  },
  {
    // 80 + 3 × 130 = 470; no quarto mês, 600 > 560. Com 60 no quarto: 530, faltam 30.
    g: 6,
    r: 3,
    antes: 'A meta é R$ 110. Já há R$ 20 e cada rodada completa soma R$ 25, sem juros.',
    q: 'Caio quer juntar R$ 560 para o curso de inglês. Já tem R$ 80 e guarda R$ 130 por mês do trabalho de fim de semana, sem juros.',
    items: [
      'Depois de três meses, ele terá R$ 470.',
      'No quarto mês, o saldo passa da meta.',
      'Faltam cinco meses completos.',
    ],
    h: 'Faça uma linha por mês. Comece com os R$ 80 já guardados e pare na primeira vez que alcançar a meta.',
    ask: 'Depois de três meses, ele só consegue guardar R$ 60 no quarto. Qual ajuste completa a meta?',
    proof: ['Buscar mais R$ 90.', 'Encerrar com R$ 40 de sobra.', 'Buscar mais R$ 30.'],
    cue: 'Some ao saldo dos três meses o que entra no quarto e compare com a meta.',
  },
  {
    // Um terço de 240 = 80; 25% de 80 = 20. Para vender 30: 30 ÷ 0,25 = 120.
    g: 7,
    r: 3,
    antes: 'Uma coleção tem 120 peças. A equipe separa metade e vende 25% das separadas.',
    q: 'O grêmio recebeu 240 camisetas para revender. Separou um terço para a feira e vendeu 25% das separadas.',
    items: [
      'Foram separadas 80 camisetas.',
      'A venda corresponde a 25% das 240 camisetas.',
      'Foram vendidas 20 camisetas.',
    ],
    h: 'Primeiro separe o terço. A venda acontece dentro desse grupo menor.',
    ask: 'O grêmio quer vender 30 camisetas, mantendo os 25% das separadas. Quantas deve separar?',
    proof: ['150 camisetas.', '120 camisetas.', '90 camisetas.'],
    cue: 'Se uma em cada quatro separadas é vendida, qual base dá 30 vendas?',
  },
  {
    // 400 + 80 = 480; 20% de 480 = 96. Com R$ 70 a menos: 410, R$ 10 acima.
    g: 8,
    r: 3,
    antes: 'O preço era R$ 200. Subiu 10% e depois caiu 10% sobre o novo preço.',
    q: 'A mensalidade do cursinho era R$ 400. Subiu 20% e depois teve 20% de desconto sobre o preço novo.',
    items: ['O valor voltou a R$ 400.', 'A alta acrescentou R$ 80.', 'O desconto retirou R$ 96.'],
    h: 'Descubra quanto vale 20% de cada preço. Quanto entrou e quanto saiu?',
    ask: 'Em vez do desconto, a escola oferece R$ 70 a menos sobre os R$ 480. Qual a diferença frente aos R$ 400 do início?',
    proof: ['R$ 10 a mais.', 'R$ 10 a menos.', 'O preço volta ao inicial.'],
    cue: 'Tire os R$ 70 do preço com aumento e compare com o preço de partida.',
  },
  {
    // 4% de 500 = 20 por mês; 3 meses: 560. Base de 450: 18.
    g: 9,
    r: 3,
    antes: 'Uma simulação usa R$ 200 a juros simples de 10% por mês durante dois meses.',
    q: 'Uma simulação do grupo de estudos usa R$ 500 a juros simples de 4% ao mês, durante três meses.',
    items: [
      'O terceiro mês rende mais que o primeiro.',
      'Cada mês produz R$ 20 de juros.',
      'O montante chega a R$ 560.',
    ],
    h: 'Confira qual valor continua sendo a base em todos os meses dos juros simples.',
    ask: 'No terceiro mês, a base contratada passa a R$ 450. Mantidos os 4%, qual o juro só desse mês?',
    proof: ['R$ 20.', 'R$ 468.', 'R$ 18.'],
    cue: 'O contrato novo muda a base. Separe o juro do mês do montante.',
  },
  {
    // 1.000 × 1,05 = 1.050; × 1,05 = 1.102,50. Saque de 50: 1.000 × 1,05 = 1.050.
    g: 10,
    r: 3,
    antes: 'Em dois meses, R$ 200 a 10% compostos ao mês viram R$ 242. Não há depósitos.',
    q: 'Em dois meses, R$ 1.000 a 5% compostos ao mês viram R$ 1.102,50. Não há depósitos.',
    items: [
      'O segundo mês começa com R$ 1.050.',
      'O ganho acumulado é de R$ 102,50.',
      'O segundo mês usa de novo a base de R$ 1.000.',
    ],
    h: 'Calcule o primeiro saldo. Use esse saldo como base e separe o ganho do montante.',
    ask: 'Se forem retirados R$ 50 depois do primeiro mês, quanto haverá no fim do segundo?',
    proof: ['R$ 1.102,50.', 'R$ 1.050.', 'R$ 1.052,50.'],
    cue: 'Depois do saque, qual é a nova base? O segundo mês rende sobre ela.',
  },
  {
    // 10 × 180 = 1.800; 1.800 − 1.500 = 300. Amortização: 180 − 45 = 135.
    g: 11,
    r: 3,
    antes:
      'Um aparelho custa R$ 200 à vista ou quatro parcelas de R$ 60. O anúncio destaca só a parcela.',
    q: 'Um celular custa R$ 1.500 à vista ou 10 parcelas de R$ 180 no cartão. O anúncio destaca só a parcela.',
    items: [
      'O compromisso total soma R$ 1.800.',
      'Cada parcela reduz a dívida em R$ 180, mesmo com juros.',
      'O acréscimo sobre o preço à vista é R$ 300.',
    ],
    h: 'Compare a soma das parcelas com o preço à vista. Uma parcela com juros reduz a dívida pelo valor inteiro?',
    ask: 'Numa parcela de R$ 180 há R$ 45 de juros. Sem outras cobranças, quanto diminui a dívida?',
    proof: ['R$ 135.', 'R$ 180.', 'R$ 45.'],
    cue: 'A parcela traz os juros dentro. Só o restante reduz a dívida.',
  },
  {
    g: 12,
    r: 3,
    antes:
      'O saldo cresceu 12% e o preço da cesta subiu 6% no mesmo ano. Ambos começaram em R$ 100.',
    q: 'Em um ano, a poupança de Lara cresceu 9% e o preço da cesta de compras subiu 4%. Os dois começaram em R$ 300.',
    items: [
      'O saldo final compra mais de uma cesta.',
      'Cada produto da cesta subiu 4%.',
      'O preço de um item pode ter caído.',
    ],
    h: 'Compare as duas altas. A média da cesta diz o que aconteceu com cada produto?',
    ask: 'Se a cesta subisse 9%, em vez de 4%, quantas cestas o saldo final compraria?',
    proof: [
      'Mais de uma, porque o saldo cresceu.',
      'Menos de uma, porque houve inflação.',
      'Uma cesta, como no início.',
    ],
    cue: 'Saldo e cesta partem do mesmo valor. O que acontece se os dois crescerem na mesma proporção?',
  },
  {
    g: 13,
    r: 1,
    antes: 'A redação misturou três indicadores. Reconstrua a legenda da notícia.',
    q: 'Um podcast de economia misturou três indicadores. Reconstrua a legenda do episódio.',
    facts: [
      'O Copom manteve a meta anual em 10,5%.',
      'O IBGE mediu uma alta média nos preços das famílias.',
      'O CDB de Caio paga um percentual do CDI.',
    ],
  },
  {
    g: 13,
    r: 2,
    antes: 'Um jornal publica duas altas de 0,5. Qual indicador aparece em cada linha?',
    q: 'Um portal publicou duas notícias com o número 0,25. Qual indicador aparece em cada linha?',
    rows: [
      'O Copom subiu a meta em 0,25 ponto percentual.',
      'Os preços ao consumidor subiram 0,25% no mês.',
    ],
    ask: 'A alta da meta permite prever o IPCA exato do mês seguinte?',
    proof: [
      'Não. Há outros fatores e efeitos com atraso.',
      'Sim, porque os números coincidiram.',
      'Sim, basta dividir a meta por doze.',
    ],
    cue: 'Uma série mede preços e a outra é decidida numa reunião. Uma define a outra no mesmo mês?',
  },
  {
    g: 13,
    r: 3,
    antes:
      'O Copom subiu a meta da Selic. A manchete concluiu que a inflação do mês já tinha aumentado na mesma proporção.',
    q: 'O Copom reduziu a meta da Selic. Um vídeo concluiu que os preços do mês já tinham caído na mesma proporção.',
    items: [
      'A decisão comprova a inflação do mês.',
      'A decisão trata de juros.',
      'É preciso consultar um índice de preços para saber a inflação.',
    ],
    h: 'Confira se o vídeo mistura uma decisão sobre juros com a medição de preços.',
    ask: 'O canal quer mostrar a variação dos preços ao consumidor. Que dado deve consultar?',
    proof: [
      'A taxa de um empréstimo.',
      'O IPCA do período, divulgado pelo IBGE.',
      'Só a meta Selic do Copom.',
    ],
    cue: 'Quem mede a variação dos preços das famílias? Procure a série que faz essa medição.',
  },
  {
    g: 14,
    r: 1,
    antes:
      'A cidade produziu mais, mas a renda continua baixa em alguns bairros. Separe as evidências.',
    q: 'A região produziu mais, mas muitos jovens continuam sem renda. Separe as evidências do relatório.',
    facts: [
      'Valor dos bens e serviços finais produzidos no ano.',
      'Parte da renda que ficou com os 20% mais pobres.',
      'Acesso a internet e a transporte até a escola.',
    ],
  },
  {
    g: 14,
    r: 2,
    antes: 'Qual série usar para verificar cada afirmação sobre a cidade?',
    q: 'Que série usar para conferir cada frase sobre a região?',
    rows: [
      'O volume produzido cresceu em relação ao ano anterior.',
      'A parte da renda que ficou com o 1% mais rico aumentou.',
    ],
    ask: 'Que comparação ajuda a testar se a renda ficou menos concentrada?',
    proof: [
      'Só o PIB do último ano.',
      'O número de empresas hoje.',
      'A parte de cada grupo em dois anos diferentes.',
    ],
    cue: 'A produção pode crescer enquanto a renda se concentra. Que dados mostram cada grupo ao longo do tempo?',
  },
  {
    // 20% de 200 mil = 40 mil; 16% de 260 mil = 41,6 mil. Aumentou 1,6 mil.
    g: 14,
    r: 3,
    antes:
      'O PIB real da cidade cresceu 4%. A parcela da renda recebida pelos moradores mais pobres caiu de 15% para 12%.',
    q: 'O PIB real da região cresceu 3%. A parte da renda dos moradores mais pobres caiu de 20% para 16%.',
    items: [
      'A produção aumentou.',
      'A participação desse grupo na renda caiu.',
      'Todos os moradores passaram a ganhar 3% a mais.',
    ],
    h: 'Separe a mudança na produção da participação de cada grupo na renda.',
    ask: 'A renda total passou de R$ 200 mil para R$ 260 mil. Qual foi a mudança em reais na renda desse grupo?',
    proof: ['Aumentou R$ 1,6 mil.', 'Diminuiu R$ 1,6 mil.', 'Ficou em R$ 40 mil.'],
    cue: 'Calcule a parte do grupo em cada ano, cada uma com o seu total. A base também mudou.',
  },
  {
    g: 15,
    r: 1,
    antes: 'O caixa tinha R$ 10 e passou a R$ 15. Identifique a origem de cada registro.',
    q: 'A reserva de Theo passou de R$ 300 para R$ 380. Identifique a origem de cada registro.',
    facts: [
      'Entraram R$ 70 do salário, por transferência.',
      'O extrato mostra R$ 10 de juros creditados.',
      'Ele quer juntar R$ 1.200 até dezembro.',
    ],
  },
  {
    // De 20 de alta, 12 de depósito: 8 de rendimento.
    g: 15,
    r: 2,
    antes: 'Dois saldos subiram de R$ 10 para R$ 15. O que explica cada alta?',
    q: 'Dois saldos subiram de R$ 300 para R$ 320. O que explica cada alta?',
    rows: [
      'Theo transferiu R$ 20 do salário para uma conta que não rende.',
      'Ninguém depositou nada, e o extrato registrou R$ 20 de juros.',
    ],
    ask: 'E se tivessem entrado R$ 12 de depósito, sem saques nem custos?',
    proof: [
      'O depósito passaria a ser R$ 20.',
      'Os outros R$ 8 seriam rendimento no modelo.',
      'Todos os R$ 20 seriam juros.',
    ],
    cue: 'Quanto da alta veio de fora? E o resto veio de onde?',
  },
  {
    // 500 ÷ 400 = 1,25 (+25%). Juros de 12 sobre 400: 3%.
    g: 15,
    r: 3,
    antes:
      'O fundo da turma passou de R$ 10 para R$ 15 com um depósito de R$ 5. Não houve juros nem saques.',
    q: 'A caixinha de Theo passou de R$ 400 para R$ 500 com um depósito de R$ 100. Não houve juros nem saques.',
    items: ['O saldo subiu 25%.', 'O rendimento foi zero.', 'A aplicação rendeu 25%.'],
    h: 'Confira se entrou dinheiro novo antes de atribuir a alta aos juros.',
    ask: 'A conferência mostra R$ 12 de juros e R$ 88 de depósito no fim do período. Que taxa incidiu sobre os R$ 400?',
    proof: ['25%.', '22%.', '3%.'],
    cue: 'Só os juros vêm da aplicação. Compare essa parte com o saldo do início.',
  },
  {
    g: 16,
    r: 1,
    antes: 'A reserva será usada amanhã. Relacione cada obstáculo ao risco correspondente.',
    q: 'O dinheiro da reserva vai pagar a matrícula amanhã. Relacione cada obstáculo ao risco.',
    facts: [
      'O resgate só é liberado daqui a 180 dias.',
      'O título caiu de preço antes da venda.',
      'A empresa emissora não pagou no vencimento.',
    ],
  },
  {
    g: 16,
    r: 2,
    antes: 'O mesmo título foi usado em dois testes. Qual é o obstáculo em cada um?',
    q: 'O mesmo título de Bia passou por dois testes. Qual é o obstáculo em cada um?',
    rows: [
      'Não dá para resgatar antes do dia 180.',
      'Dá para vender hoje, mas por menos do que ela pagou.',
    ],
    ask: 'Se a matrícula passar para o dia 200, o que muda no primeiro teste?',
    proof: [
      'A carência cabe no prazo, mas outros riscos continuam.',
      'O preço fica garantido.',
      'O emissor nunca mais poderá atrasar.',
    ],
    cue: 'Compare a data de liberação com a data do gasto. O risco de perder dinheiro é outra conta.',
  },
  {
    // Pedido no dia 60 + 6 dias = dia 66, dois dias depois do vencimento no dia 64.
    g: 16,
    r: 3,
    antes: 'A viagem será paga amanhã. Um título rende mais, mas só libera o resgate em 90 dias.',
    q: 'A inscrição do vestibular vence amanhã. Um título rende mais, mas só libera o resgate em 60 dias.',
    items: [
      'O título não serve para pagar amanhã.',
      'O rendimento maior elimina a carência.',
      'A taxa, sozinha, não resolve o problema.',
    ],
    h: 'Marque a data da inscrição e a de liberação. A taxa anunciada muda alguma dessas datas?',
    ask: 'O pagamento passou para o dia 64. Se o pedido sair no dia 60 e o dinheiro levar 6 dias para cair, qual é o efeito?',
    proof: [
      'Basta escolher uma taxa maior.',
      'O dinheiro chega dois dias depois do vencimento.',
      'O dinheiro chega quatro dias antes.',
    ],
    cue: 'O relógio continua correndo depois do pedido. Conte os dias até o dinheiro cair.',
  },
  {
    g: 17,
    r: 1,
    antes:
      'Uma regra está assinada. Isso basta para conhecer o valor final? Classifique os contratos.',
    q: 'Um contrato assinado basta para saber o valor final? Classifique os CDBs da corretora de Igor.',
    facts: [
      '11,5% ao ano até o vencimento.',
      'Paga 102% do CDI acumulado.',
      'IPCA mais 5,5% ao ano.',
    ],
  },
  {
    g: 17,
    r: 2,
    antes: 'A instituição manteve o prazo e trocou a cláusula. Como fica a regra?',
    q: 'O banco manteve o prazo do CDB de Igor e trocou a cláusula. Como fica a regra?',
    rows: ['A taxa definida é 11,5% ao ano.', 'A taxa passou a seguir 102% do CDI.'],
    ask: 'O que já se sabe ao assinar o segundo contrato?',
    proof: [
      'O valor final em reais.',
      'A inflação de todo o período.',
      'O percentual do CDI; o CDI ainda vai variar.',
    ],
    cue: 'No segundo contrato, o que está escrito é fixo? E a referência futura?',
  },
  {
    g: 17,
    r: 3,
    antes: 'O contrato paga 100% de um indicador variável. Ele rendeu 8% no período anterior.',
    q: 'O CDB de Igor paga 100% do CDI. No ano passado, o CDI rendeu 11%.',
    items: [
      'Há garantia de repetir os 11%.',
      'A regra de cálculo já foi combinada.',
      'O resultado futuro depende do CDI.',
    ],
    h: 'Qual dado pertence ao contrato e qual veio de um período que já acabou?',
    ask: 'O contrato muda para 11% prefixados ao ano. Mantido até o vencimento e pago em dia, o que muda?',
    proof: [
      'A taxa nominal deixa de depender do CDI futuro.',
      'O ganho real fica garantido.',
      'O preço de venda antes do prazo fica fixo.',
    ],
    cue: 'O prefixado define a taxa nominal. Inflação e venda antes do prazo dependem de outros dados?',
  },
  {
    // 105% de 12% = 12,6%. Com CDI de 10%: 10,5% contra 10,8% fixos, o fixo vence por 0,3 ponto.
    g: 18,
    r: 3,
    antes:
      'Num único período, o CDI rendeu 10%. O modelo proporcional paga 110% dessa taxa, sem custos.',
    q: 'Num único período, o CDI rendeu 12%. O modelo proporcional paga 105% dessa taxa, sem custos.',
    items: [
      'O ganho é de 105% do capital.',
      'O fator 1,05 multiplica a taxa de referência.',
      'O ganho é de 12,6% do capital.',
    ],
    h: 'Escreva 105% como fator decimal. Ele multiplica o capital ou a taxa de referência?',
    ask: 'Outro contrato paga 10,8% fixos. Se o CDI fechar em 10%, qual vence no modelo sem custos?',
    proof: [
      'O de 105% do CDI, por 0,5 ponto.',
      'Empatam em 10,8%.',
      'O fixo, por 0,3 ponto percentual.',
    ],
    cue: 'Aplique o fator ao novo CDI e compare com a taxa fixa na mesma unidade.',
  },
  {
    g: 19,
    r: 1,
    antes: 'Houve um saque antes do aniversário. Organize os eventos na linha do extrato.',
    q: 'Lara sacou parte da poupança antes do aniversário. Organize os eventos na linha do extrato.',
    facts: [
      'O banco lançou o rendimento do ciclo completo.',
      'Ela retirou R$ 120 para pagar a inscrição do vestibular.',
      'Todo mês, ela separa uma parte do salário.',
    ],
  },
  {
    g: 19,
    r: 2,
    antes:
      'Um depósito faz aniversário no dia 18. Classifique os registros de um extrato fictício.',
    q: 'Um depósito de Lara faz aniversário no dia 25. Classifique os registros do extrato.',
    rows: [
      'Dia 24, saída para pagar a inscrição.',
      'Dia 25, entrada do rendimento sobre o saldo que completou o ciclo.',
    ],
    ask: 'Se o valor todo saísse no dia 24, o que aconteceria com ele?',
    proof: [
      'Não completaria o ciclo de rendimento.',
      'Receberia o ciclo inteiro antes da saída.',
      'Ficaria bloqueado até o dia 25.',
    ],
    cue: 'Dá para sacar antes do aniversário. O que acontece com o rendimento da parte que saiu?',
  },
  {
    // 800 − 300 = 500 no ciclo. Saindo 650: 150.
    g: 19,
    r: 3,
    antes:
      'Um depósito de R$ 300 faz aniversário amanhã. Hoje saíram R$ 100. O restante segue na poupança.',
    q: 'Um depósito de R$ 800 na poupança faz aniversário amanhã. Hoje saíram R$ 300. O resto continua lá.',
    items: [
      'Dava para sacar antes do aniversário.',
      'R$ 500 continuam no ciclo.',
      'O saque garante os juros do ciclo sobre os R$ 800.',
    ],
    h: 'Separe a quantia retirada hoje da que continua no depósito até amanhã.',
    ask: 'E se saíssem R$ 650 hoje, com o resto mantido até amanhã? Que parte completa o ciclo?',
    proof: ['R$ 800.', 'R$ 150.', 'R$ 650.'],
    cue: 'Só o que fica até o aniversário recebe o rendimento do ciclo.',
  },
  {
    g: 20,
    r: 1,
    antes: 'Organize três fichas do Tesouro pelo fluxo previsto, mantendo os títulos até o fim.',
    q: 'Igor organiza três títulos do Tesouro pelo fluxo de pagamentos, mantendo todos até o fim.',
    facts: [
      'A faculdade vai precisar de renda por cinco anos.',
      'A aposentadoria da avó precisa de renda por vinte anos.',
      'Um único pagamento no vencimento, com taxa definida.',
    ],
  },
  {
    g: 20,
    r: 2,
    antes: 'O grupo quer identificar as fichas pela duração da fase de renda.',
    q: 'Júlia quer reconhecer os títulos pela duração da fase de renda.',
    rows: ['Os pagamentos acabam cinco anos depois de começar.', 'Os pagamentos duram vinte anos.'],
    ask: 'Quatro vezes mais pagamentos querem dizer quatro vezes mais renda por mês?',
    proof: [
      'Sim, o valor mensal acompanha o prazo.',
      'Sim, porque o emissor é o mesmo.',
      'Não. Falta comparar o valor de cada parcela.',
    ],
    cue: 'Quantos pagamentos e quanto vale cada um são dados diferentes. Qual deles você tem?',
  },
  {
    // Fevereiro, março, abril e maio: quatro meses antes da primeira parcela, em junho.
    g: 20,
    r: 3,
    antes:
      'Um título prevê pagamentos mensais por cinco anos após a conversão. O primeiro pagamento ainda não ocorreu.',
    q: 'O título que a família de Júlia comprou paga 60 parcelas mensais depois da conversão. A primeira ainda não chegou.',
    items: [
      'O desenho corresponde ao Educa+.',
      'A compra já começa a renda mensal em qualquer data.',
      'A fase de renda dura cinco anos.',
    ],
    h: 'Transforme as 60 parcelas em anos. Separe a compra do título do primeiro pagamento da série.',
    ask: 'A faculdade começa em fevereiro, mas a primeira parcela só chega em junho. Quantos meses precisam de outra fonte até lá?',
    proof: ['Quatro meses.', 'Cinco meses.', 'Nenhum, pois a renda dura cinco anos.'],
    cue: 'Conte os meses de mensalidade antes de a primeira parcela chegar. Duração e início são dados diferentes.',
  },
  {
    g: 21,
    r: 1,
    antes: 'Uma empresa emitiu debêntures e ações. Identifique o vínculo de cada documento.',
    q: 'Uma empresa de energia emitiu debêntures e ações. Identifique o vínculo de cada um.',
    facts: [
      'Theo comprou uma debênture da empresa.',
      'Nina comprou ações da companhia.',
      'A empresa assinou a dívida ao lançar o título.',
    ],
  },
  {
    g: 21,
    r: 2,
    antes: 'Uma mesma empresa busca recursos. Qual é o papel de quem compra em cada emissão?',
    q: 'A empresa de energia busca dinheiro de dois jeitos. Qual é o papel de quem compra em cada um?',
    rows: [
      'Tem direito a receber juros e o valor de volta na data.',
      'Fica com uma pequena parte do capital da empresa.',
    ],
    ask: 'Uma debênture conversível foi de fato trocada por ações. O que mudou?',
    proof: [
      'As ações viraram depósito bancário.',
      'O titular passou a participar do capital nessa parte.',
      'A dívida continua igual nessa parte.',
    ],
    cue: 'Compare o direito do titular antes e depois da troca.',
  },
  {
    g: 21,
    r: 3,
    antes:
      'A empresa emitiu uma debênture sem conversão. O contrato estabelece juros e vencimento.',
    q: 'A empresa de energia emitiu uma debênture sem conversão. O contrato fixa juros e vencimento.',
    items: [
      'Quem compra é credor.',
      'O contrato dá participação no capital.',
      'O pagamento depende de a empresa conseguir pagar.',
    ],
    h: 'Procure o direito previsto no documento. Uma obrigação de pagar dá parte do capital?',
    ask: 'O contrato vira uma debênture conversível. Antes da conversão, qual é o papel de quem comprou?',
    proof: ['Sócio desde a emissão.', 'Garantidor da empresa.', 'Credor, que pode virar sócio.'],
    cue: 'Poder converter é o mesmo que já ter as ações?',
  },
  {
    g: 22,
    r: 1,
    antes: 'CDB, fundo e debênture estão na mesma corretora. Encaminhe cada ficha para análise.',
    q: 'CDB, debênture e fundo aparecem na mesma corretora de Nina. Encaminhe cada ficha para análise.',
    facts: [
      'CDB de um banco associado, nas condições da garantia.',
      'Debênture de uma empresa de saneamento.',
      'Cota de um fundo que compra CDBs.',
    ],
  },
  {
    g: 22,
    r: 2,
    antes: 'Classifique pelo produto. Considere o banco associado e os limites atendidos.',
    q: 'Classifique pelo produto. O banco é associado e os limites estão atendidos.',
    rows: [
      'CDB elegível de banco, comprado pela corretora de Nina.',
      'Debênture de empresa, comprada no mesmo aplicativo.',
    ],
    ask: 'O que muda se outro aplicativo vender a mesma debênture?',
    proof: [
      'Muda o canal; a exclusão continua.',
      'O novo canal passa a garantir o título.',
      'A dívida ganha um teto de R$ 250 mil.',
    ],
    cue: 'A garantia nasce do produto e do emissor ou da vitrine que vende?',
  },
  {
    g: 22,
    r: 3,
    antes:
      'A mesma corretora oferece CDB elegível, debênture e cota de fundo. O anúncio destaca o FGC.',
    q: 'A corretora de Nina oferece CDB elegível, debênture e cota de fundo. O anúncio diz “com FGC”.',
    items: [
      'Toda a vitrine tem garantia do FGC.',
      'É preciso separar os produtos.',
      'O CDB ainda depende dos limites.',
    ],
    h: 'O anúncio fala da corretora inteira. Veja o que Nina compra em cada produto.',
    ask: 'Se Nina comprar o CDB diretamente, o que conferir antes de contar com a garantia?',
    proof: [
      'Se o aplicativo também vende fundos.',
      'Produto, emissor associado e limites disponíveis.',
      'Só a marca da corretora.',
    ],
    cue: 'O canal não decide a cobertura. O que depende do título e do titular?',
  },
  {
    // 74 + 10 − 80 = 4. Com dividendo de 2: 74 + 2 − 80 = −4, perda de 5% sobre 80.
    g: 23,
    r: 3,
    antes: 'Uma ação custou R$ 60, distribuiu R$ 8 e foi vendida por R$ 56. Ignore custos.',
    q: 'Uma ação custou R$ 80, pagou R$ 10 de dividendos e foi vendida por R$ 74. Ignore custos.',
    items: [
      'A perda na venda foi de R$ 6.',
      'O resultado bruto foi positivo em R$ 4.',
      'O dividendo vai se repetir no próximo ano.',
    ],
    h: 'Some o que entrou na venda e nos dividendos. Que dado garantiria o próximo pagamento?',
    ask: 'Se o dividendo fosse de R$ 2, qual seria o retorno bruto sobre os R$ 80 do início?',
    proof: ['Perda de 5%.', 'Ganho de 5%.', 'Perda de 7,5%.'],
    cue: 'Refaça o resultado com o dividendo novo e compare com o preço de compra.',
  },
  {
    g: 24,
    r: 1,
    antes:
      'Reconstrua a tela de consulta. Uma coisa é o fundo, outra é o indicador ou o ambiente de negociação.',
    q: 'Theo reconstrói a tela de consulta da corretora. Uma coisa é o fundo, outra é o indicador, outra é onde se negocia.',
    facts: [
      'Compra várias ações para acompanhar uma referência.',
      'Resume a variação de uma carteira teórica.',
      'Onde as ordens de compra e venda se encontram.',
    ],
  },
  {
    g: 24,
    r: 2,
    antes: 'A turma acompanha uma carteira de referência e um fundo ligado a ela.',
    q: 'Theo acompanha um índice e um fundo ligado a ele.',
    rows: [
      'Vende cotas e cobra taxa de administração.',
      'É calculado a partir de uma carteira teórica.',
    ],
    ask: 'O fundo rendeu um pouco menos que o índice. Isso é possível?',
    proof: [
      'Não. Um índice garante o retorno.',
      'Sim. Custos e diferenças de composição afetam o resultado.',
      'Não. Os dois são o mesmo ativo.',
    ],
    cue: 'Acompanhar um índice é o objetivo do fundo. Ele consegue copiar tudo sem custo?',
  },
  {
    // 8 − 7,6 = 0,4 ponto percentual.
    g: 24,
    r: 3,
    antes:
      'Um ETF de ações tenta acompanhar um índice. O índice subiu 5% e a cota subiu 4,8% no período.',
    q: 'Um ETF de ações tenta acompanhar um índice. No ano, o índice subiu 8% e a cota subiu 7,6%.',
    items: [
      'A diferença foi de 0,4 ponto percentual.',
      'Índice e fundo têm funções diferentes.',
      'A bolsa garantiu os 8% a toda cota.',
    ],
    h: 'Calcule a distância em pontos percentuais. Um índice é uma promessa da bolsa?',
    ask: 'A auditoria confirma que os custos tiraram 0,4 ponto percentual do retorno. Eles explicam a diferença?',
    proof: [
      'Não, faltam 4 pontos percentuais.',
      'Sim, e o desvio será sempre igual.',
      'Sim, explicam a diferença neste ano.',
    ],
    cue: 'Compare o efeito dos custos com a distância entre índice e cota. Um ano garante o próximo?',
  },
]

export const CASOS_I: Caso[] = [...CASOS_I1, ...CASOS_I2]
