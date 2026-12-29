// Casos próprios do básico de finanças do Realizador, jogos 1 a 18 (revisão de 22/12/2026, aplicados por
// jogos_dicas_basico_20261222.ts). Cada rodada aqui repetia, com a mesma situação e os mesmos números, uma rodada
// do Visionário de antes da revisão (que eram as do Arquiteto e do avançado do Inventor) ou do Visionário atual
// (os relatórios da 3ª rodada). Quem chega do Visionário já resolveu esses casos. A situação nova é de adulto
// (primeiro emprego, aluguel, cartão e rotativo, empréstimo, financiamento, imposto de renda, primeira aplicação,
// reserva de emergência), com personagens fictícios e a mesma mecânica: nos bilhetes, o fato i continua sendo da
// ficha accepted[0][i]; nas fichas em linhas, cada linha continua pedindo a mesma ficha (accepted igual); nos
// relatórios, as frases seguem o mesmo padrão de verdadeiras e falsas; na justificativa, a alternativa certa
// continua na mesma posição (reason igual). Contas conferidas uma a uma no comentário de cada caso. As provas da
// 3ª rodada (teste ou fontes) acompanham estes casos em realizador-casos.js, no member-shell.
import type { Caso } from './jogos_casos_basico_tipos'

export const CASOS_B: Caso[] = [
  {
    // Mesa 300 = 2 × 150. Três mesas: 3 × 300 = 900. Mesa a 350: 2 × 350 + 2 × 150 = 1.000; faltam 100.
    g: 1,
    r: 3,
    antes:
      'A equipe da feira tem R$ 90. A gráfica aceita R$ 30 por kit ou dois cartazes de R$ 15 pelo mesmo valor.',
    q: 'Marcos tem R$ 900 para mobiliar a quitinete. A loja vende cadeira por R$ 150 e mesa por R$ 300, o preço de duas cadeiras.',
    items: [
      'Uma mesa vale duas cadeiras pelos preços dados.',
      'Três mesas usam todo o dinheiro de Marcos.',
      'Pagar no débito dobra o dinheiro disponível.',
    ],
    h: 'Some o preço de cada item da compra e compare o total com os R$ 900.',
    ask: 'Se a mesa subir para R$ 350, cabem duas mesas e duas cadeiras?',
    proof: [
      'Não. Faltam R$ 50.',
      'Não. Faltam R$ 100.',
      'Sim. A mesa continua valendo duas cadeiras.',
    ],
  },
  {
    g: 2,
    r: 1,
    antes: 'Um Pix de R$ 28 saiu da conta de Jo. Localize os três elementos no extrato.',
    q: 'Lucas pagou por Pix os R$ 1.200 do aluguel da quitinete. Localize os três elementos no extrato.',
    facts: [
      'Depois do aluguel, ficaram R$ 640 na conta.',
      'Levou os R$ 1.200 à conta da proprietária em segundos.',
      'Mantém a conta de Lucas e registra o pagamento.',
    ],
  },
  {
    // 1.840 − 1.200 = 640; 300 + 1.200 = 1.500. Soma: 2.140 antes e depois.
    // Devolução de 200: 840 e 1.300.
    g: 2,
    r: 2,
    antes: 'Jo tinha R$ 100 e Iara, R$ 10. Jo transferiu R$ 28 para Iara, sem tarifa.',
    q: 'Lucas tinha R$ 1.840 e a proprietária, Sônia, R$ 300. Ele pagou o aluguel de R$ 1.200 por Pix, sem tarifa.',
    cards: [
      ['Lucas', 'Quem pagou'],
      ['Sônia', 'Quem recebeu'],
    ],
    rows: ['Qual conta terminou com R$ 640?', 'Qual passou a ter R$ 1.500?'],
    ask: 'Sônia devolveu R$ 200 cobrados a mais. Qual é o novo par de saldos?',
    proof: [
      'Lucas com R$ 440 e Sônia com R$ 1.700.',
      'Lucas com R$ 1.840 e Sônia com R$ 300.',
      'Lucas com R$ 840 e Sônia com R$ 1.300.',
    ],
    evidence: 'Depois do Pix, há R$ 640 e R$ 1.500 nas duas contas.',
    cue: 'A devolução sai de uma conta e entra na outra. Em que sentido ela vai?',
    forecast: [
      'Depois do Pix de R$ 1.200, qual é a soma dos saldos de Lucas e Sônia?',
      'R$ 2.140',
      'R$ 3.340',
    ],
    pred: 'R$ 2.140',
    detail: 'O que sai de uma conta entra na outra. Sem tarifa, a soma fica em R$ 2.140.',
  },
  {
    // Devolução de 300: 1.200 − 300 = 900 saíram, no fim, da conta de Renata.
    g: 2,
    r: 3,
    antes:
      'O caixa enviou R$ 60 por Pix à gráfica. O extrato mostra a saída e o recibo da gráfica confirma a entrada. Sem tarifa.',
    q: 'Renata pagou por Pix R$ 1.200 à oficina pelo conserto do carro. O extrato mostra a saída e a nota da oficina confirma a entrada. Sem tarifa.',
    items: [
      'O Pix moveu saldo de uma conta para outra.',
      'O Pix criou R$ 1.200 para pagar a oficina.',
      'O valor saiu da conta de Renata.',
    ],
    h: 'Siga o dinheiro: de onde saiu, para onde foi e quanto voltou.',
    ask: 'A oficina devolveu R$ 300 de uma peça que não usou. Quanto saiu, no fim, da conta de Renata?',
    proof: ['R$ 900.', 'R$ 1.500.', 'R$ 300.'],
  },
  {
    g: 3,
    r: 1,
    antes:
      'A rádio comunitária tem R$ 60. Precisa gravar hoje e já tem fone. Classifique cada informação.',
    q: 'Joana começa amanhã num emprego de atendimento remoto e já tem notebook. Ela tem R$ 250. Classifique cada informação.',
    fichas: [
      ['Prioridade', 'Sem isso não dá para trabalhar'],
      ['Extra', 'Recurso opcional'],
      ['Pressão', 'Tenta apressar a compra'],
    ],
    facts: [
      'O headset com microfone que a empresa exige.',
      'Um suporte de notebook com luz colorida.',
      '“Oferta só até a meia-noite!”',
    ],
  },
  {
    // Avulso: 250 − 180 = 70; paga o adaptador de 45 e sobram 25. Kit: 250 − 230 = 20, não paga o adaptador.
    // Adaptador em casa e mouse exigido: o kit de 230 cabe nos 250.
    g: 3,
    r: 2,
    antes: 'O microfone custa R$ 48. Amanhã será preciso um cabo de R$ 15. Há R$ 65.',
    q: 'O headset custa R$ 180. Amanhã Joana vai precisar de um adaptador de R$ 45. Ela tem R$ 250.',
    cards: [
      ['Avulso', 'Só o headset'],
      ['Kit', 'Headset e mouse por R$ 230'],
    ],
    rows: ['Qual inclui um extra e deixa só R$ 20?', 'Qual deixa dinheiro para o adaptador?'],
    ask: 'E se o adaptador já estivesse em casa e a empresa exigisse o mouse?',
    proof: [
      'Faltariam R$ 20 para o kit.',
      'O kit atenderia ao novo pedido.',
      'O mouse continuaria sendo um extra.',
    ],
    evidence: 'Sem o mouse, o headset e o adaptador somam R$ 225.',
    cue: 'Reveja o que a empresa exige e compare o preço do kit com o dinheiro de Joana.',
    forecast: ['Com R$ 250, depois do headset e do adaptador, quanto sobra?', 'R$ 25', 'R$ 70'],
    pred: 'R$ 25',
    detail: 'O adaptador também entra na conta: R$ 180 mais R$ 45 deixam R$ 25.',
  },
  {
    // Câmara de 36 contra kit de 190: economia de 154.
    g: 3,
    r: 3,
    antes:
      'Uma equipe precisa gravar hoje. O microfone funciona, mas falta um cabo de R$ 18. A loja anuncia um kit de R$ 95 com contagem regressiva.',
    q: 'Ítalo faz entregas de bicicleta e o pneu furou. Falta só uma câmara de ar de R$ 36. Um aplicativo anuncia um kit de pneus de R$ 190 com contagem regressiva.',
    items: [
      'A câmara de ar resolve o problema descrito.',
      'A contagem regressiva prova que os pneus precisam ser trocados.',
      'A pressa criada pelo anúncio pode pesar na decisão.',
    ],
    h: 'Primeiro descreva o problema. Depois veja se a oferta resolve esse problema.',
    ask: 'Se o pneu também rasgar, o que revisar primeiro?',
    proof: [
      'A cor do kit anunciado.',
      'Só o tempo que falta na contagem.',
      'O que a bicicleta precisa agora e o preço de cada peça.',
    ],
  },
  {
    // 300 + 2.600 − 2.450 = 450; movimento de maio: 2.600 − 2.450 = 150. Fatura de 500 sem a restituição:
    // 450 − 500 = −50 (faltam 50). Com a restituição seriam 350.
    g: 4,
    r: 3,
    antes:
      'O cineclube abriu com R$ 50. Recebeu R$ 250 e pagou R$ 190 em maio. Um patrocínio de R$ 80 só chega em junho.',
    q: 'Tainá abriu maio com R$ 300 na conta. Recebeu R$ 2.600 de salário e pagou R$ 2.450 de contas. A restituição do imposto de renda, de R$ 400, só cai em junho.',
    items: [
      'A conta já tem os R$ 400 da restituição.',
      'O saldo final de maio é R$ 450.',
      'O movimento de maio acrescentou R$ 150.',
    ],
    h: 'Conte só o que já caiu na conta. O que tem data futura fica de fora.',
    ask: 'Se a restituição atrasar e junho começar com uma fatura de cartão de R$ 500, o que acontece?',
    proof: ['A fatura não altera o saldo.', 'Faltam R$ 50.', 'Sobram R$ 350.'],
  },
  {
    // A: 15 ÷ 6 = 2,50 por cápsula; B: 22 ÷ 10 = 2,20. Duas A: 30 por 12 cápsulas. Uma B: só 10.
    // 20 pessoas: A precisa de 4 pacotes (60); B, de 2 (44). Três A dão 18 cápsulas (não bastam).
    g: 5,
    r: 3,
    antes:
      'A oficina precisa de 12 canetas. Há caixas fechadas de 6 por R$ 18 ou de 10 por R$ 25. Compare compras de um só tipo.',
    q: 'Cláudio compra o café de uma equipe de 12 pessoas no escritório. Há pacotes fechados de 6 cápsulas por R$ 15 ou de 10 por R$ 22. Compare compras de um só tipo.',
    items: [
      'O pacote maior custa menos por cápsula.',
      'Dois pacotes menores custam R$ 30 e bastam.',
      'Um pacote maior atende as 12 pessoas.',
    ],
    h: 'Primeiro garanta uma cápsula por pessoa. Só depois compare o preço de cada compra.',
    ask: 'Com 20 pessoas, qual compra de um só tipo custa menos?',
    proof: ['Dois maiores por R$ 44.', 'Três menores por R$ 45.', 'Quatro menores por R$ 60.'],
  },
  {
    // 3.000 − 1.200 = 1.800; 4 × 450 = 1.800 (quatro depósitos bastam). Em dois meses: 1.800 ÷ 2 = 900.
    g: 6,
    r: 3,
    antes:
      'Para a viagem são necessários R$ 600. O grupo já tem R$ 200 e pode juntar R$ 100 por mês. Não há juros.',
    q: 'Bruno precisa de R$ 3.000 para a caução do aluguel. Ele já tem R$ 1.200 e consegue guardar R$ 450 por mês. Não há juros.',
    items: [
      'Ainda faltam R$ 1.800.',
      'Com quatro depósitos, Bruno chega à caução.',
      'Ele vai precisar de seis depósitos.',
    ],
    h: 'Comece pelo que já está guardado. Depois veja quanto cada mês acrescenta.',
    ask: 'Se o proprietário pedir a caução em dois meses, qual depósito mensal igual fecha o valor?',
    proof: ['R$ 1.500.', 'R$ 450.', 'R$ 900.'],
  },
  {
    // Cartão: 2.400 ÷ 2 = 1.200. Reserva: 50% de 1.200 = 600 = um quarto de 2.400.
    g: 7,
    r: 3,
    antes: 'A equipe destina metade de R$ 360 à iluminação. O som recebe 50% do que restou.',
    q: 'Paula recebeu R$ 2.400 de décimo terceiro. Metade foi para quitar o cartão. Da outra metade, 50% foi para a reserva de emergência.',
    items: [
      'O cartão recebeu R$ 1.200.',
      'O cartão e a reserva receberam a mesma quantia.',
      'A reserva recebeu R$ 600.',
    ],
    h: 'Cada percentual tem a sua base. Sobre qual valor foi calculada a parte da reserva?',
    ask: 'Que fração do décimo terceiro foi para a reserva?',
    proof: ['Três quartos.', 'Um quarto.', 'Metade.'],
  },
  {
    // 150 − 20% = 120; 120 + 20% = 144 (alta de 24). Para voltar a 150: 30 ÷ 120 = 25%.
    g: 8,
    r: 3,
    antes:
      'Um ingresso de R$ 100 teve desconto de 20%. Depois, a organização elevou o preço promocional em 20%.',
    q: 'A mensalidade da academia de Davi, de R$ 150, teve desconto de 20%. Depois, a academia elevou o preço promocional em 20%.',
    items: [
      'A mensalidade voltou a R$ 150.',
      'O preço promocional foi R$ 120.',
      'O aumento foi de R$ 24.',
    ],
    h: 'Cada percentual é calculado sobre o preço daquele momento. Qual era o preço quando veio a alta?',
    ask: 'Qual alta levaria os R$ 120 de volta a R$ 150?',
    proof: ['25%.', '20%.', '30%.'],
  },
  {
    // 2% de 3.000 = 60 por mês. Três meses: 3.000 + 180 = 3.180. Mês 5: 3.000 + 300 = 3.300.
    g: 9,
    r: 3,
    antes: 'O caixa simulou R$ 500 a juros simples de 2% ao mês por três meses, sem taxas extras.',
    q: 'Gustavo simulou um empréstimo pessoal de R$ 3.000 a juros simples de 2% ao mês por três meses, sem tarifas.',
    items: [
      'A base dos juros cresce R$ 60 por mês.',
      'Os juros de cada mês são R$ 60.',
      'Ao fim de três meses, a dívida é R$ 3.180.',
    ],
    h: 'No regime simples, sobre qual valor a taxa é calculada a cada mês?',
    ask: 'Quanto Gustavo deveria ao fim do mês 5, sem pagamentos?',
    proof: ['R$ 3.600.', 'R$ 3.060.', 'R$ 3.300.'],
  },
  {
    // 1.000 × 1,1 = 1.100; juros do 2º mês: 10% de 1.100 = 110; fim do 2º mês: 1.210 (base do 3º mês).
    g: 10,
    r: 3,
    antes: 'O jornal simulou R$ 100 a juros compostos de 10% ao mês. Não houve depósitos extras.',
    q: 'Vítor deixou R$ 1.000 da fatura no rotativo do cartão, a 10% ao mês com juros compostos, sem novos gastos nem pagamentos.',
    items: [
      'Ao fim do primeiro mês, a dívida é R$ 1.100.',
      'No segundo mês, os juros são R$ 110.',
      'O segundo mês começa com base de R$ 1.000.',
    ],
    h: 'Os juros de um mês entram na dívida. O que isso muda no cálculo do mês seguinte?',
    ask: 'Sobre qual valor os juros do terceiro mês serão calculados?',
    proof: ['R$ 1.000.', 'R$ 1.210.', 'R$ 1.200.'],
  },
  {
    // 10 × 264 = 2.640; 2.640 − 2.400 = 240. Juros de 72 na 1ª parcela: 264 − 72 = 192 abatem a dívida.
    g: 11,
    r: 3,
    antes:
      'Uma câmera custa R$ 640 à vista ou quatro parcelas de R$ 170, sem entrada ou tarifa extra.',
    q: 'Uma geladeira custa R$ 2.400 à vista ou dez parcelas de R$ 264, sem entrada ou tarifa extra.',
    items: [
      'As parcelas somam R$ 2.640.',
      'As dez parcelas são só juros.',
      'A diferença nominal é R$ 240.',
    ],
    h: 'Uma parcela tem duas partes: juros e o que abate a dívida. Qual parte diminui o que se deve?',
    ask: 'Se o contrato indicar R$ 72 de juros na primeira parcela, quanto ela abate da dívida?',
    proof: ['R$ 192.', 'R$ 264.', 'R$ 72.'],
  },
  {
    // 880 ÷ 800 = 1,10 (alta de 10%). 800 − 880 = −80: os R$ 800 já não pagam as mesmas compras.
    g: 12,
    r: 3,
    antes:
      'Na simulação, a cesta do grupo passou de R$ 200 para R$ 220. O gasto disponível continuou em R$ 200. Um suco ficou mais barato.',
    q: 'Na planilha de Marina, as compras do mês no mercado passaram de R$ 800 para R$ 880. O que ela pode gastar continuou em R$ 800. O café ficou mais barato.',
    items: [
      'As compras do mês subiram 10%.',
      'O café mais barato prova que os preços caíram no país.',
      'Os R$ 800 já não pagam as mesmas compras.',
    ],
    h: 'Uma lista de compras mostra os preços daquela casa. Até onde ela permite tirar conclusões?',
    ask: 'O que falta para Marina falar da inflação do país?',
    proof: [
      'O preço do café na semana passada.',
      'Apenas a marca do café.',
      'Um índice com amostra, pesos e período definidos.',
    ],
  },
  {
    g: 13,
    r: 1,
    antes: 'A rádio comunitária vai explicar três taxas. Ligue cada manchete ao indicador.',
    q: 'Fernanda ouviu três notícias no rádio do carro, a caminho do trabalho. Ligue cada uma ao indicador.',
    facts: [
      'O Banco Central manteve a taxa básica da economia.',
      'Aluguel, energia e comida pesaram mais no bolso em março.',
      'A financeira cobra 2,4% ao mês no financiamento do carro de Fernanda.',
    ],
  },
  {
    // 26 − 15 = 11 pontos percentuais.
    g: 13,
    r: 2,
    antes: 'O banco cobra 14% ao ano. A meta Selic no exemplo é 9% ao ano.',
    q: 'O financiamento do carro usado de Fernanda cobra 26% ao ano. No exemplo, a meta Selic está em 15% ao ano.',
    cards: [
      ['Meta', '15% ao ano'],
      ['Contrato', '26% ao ano'],
    ],
    rows: ['Onde está a taxa que Fernanda vai pagar?', 'Qual taxa o Copom decidiu?'],
    ask: 'Qual é a distância entre as duas taxas, em pontos percentuais?',
    proof: ['11 pontos.', '26 pontos.', '41 pontos.'],
    evidence: 'No financiamento, a taxa é 26% ao ano. A meta Selic é 15% ao ano.',
    cue: 'As duas taxas estão no mesmo período? Então compare uma com a outra.',
    forecast: [
      'O financiamento cobra 26% ao ano e a meta Selic é 15% ao ano. Qual taxa define as parcelas de Fernanda?',
      'A meta Selic',
      'A taxa do contrato',
    ],
    pred: 'A taxa do contrato',
    detail: 'O Copom decide a meta. As parcelas seguem o que Fernanda assinou com a financeira.',
  },
  {
    g: 13,
    r: 3,
    antes:
      'A ata do Copom registrou manutenção da meta Selic. Na mesma semana, uma loja elevou o custo do parcelamento.',
    q: 'O Copom manteve a meta Selic. Na mesma semana, o banco de Wagner aumentou os juros do cheque especial.',
    items: [
      'O banco mudou a meta Selic.',
      'A meta Selic ficou igual.',
      'O cheque especial de Wagner ficou mais caro.',
    ],
    h: 'Quem decide a meta e quem decide o preço do cheque especial? Confira cada um.',
    ask: 'Que documento confirma se a meta Selic mudou?',
    proof: [
      'O extrato da conta de Wagner.',
      'O comunicado do Copom publicado pelo Banco Central.',
      'A tabela de tarifas do banco.',
    ],
  },
  {
    // 50 mil já incluem os 20 mil de madeira; somar de novo daria 70 mil.
    g: 14,
    r: 3,
    antes:
      'A cidade produziu R$ 900 em pães finais. A farinha de R$ 300 foi usada só nesses pães. Ignore outras produções.',
    q: 'Num município do exemplo, as marcenarias venderam R$ 50 mil em móveis prontos. A madeira de R$ 20 mil foi usada só nesses móveis. Ignore outras produções.',
    items: [
      'Os móveis prontos valem R$ 50 mil.',
      'Somar a madeira de novo conta parte do valor duas vezes.',
      'Cada família do município recebeu a mesma renda.',
    ],
    h: 'Separe o que o valor da produção mede do que ele não mede. Que insumo já está dentro do preço final?',
    ask: 'Qual dado ajuda a estudar a desigualdade no município?',
    proof: [
      'A distribuição da renda entre as famílias.',
      'Só o número de marcenarias.',
      'Só o preço de uma cadeira.',
    ],
  },
  {
    g: 15,
    r: 1,
    antes: 'A equipe planeja um curta. Encaixe as anotações do orçamento.',
    q: 'Aline junta dinheiro para tirar a carteira de motorista. Encaixe as anotações do plano.',
    facts: [
      'R$ 3.200 para a autoescola em agosto.',
      'Aline transferiu R$ 400 do salário.',
      'A aplicação rendeu R$ 18 no mês.',
    ],
  },
  {
    // A: 3.160 ≥ 3.150 no dia 10 (antes do dia 15); B só no dia 40 (25 dias depois). No dia 45 os dois estão
    // livres: 3.210 − 3.160 = 50.
    g: 15,
    r: 2,
    antes: 'Há R$ 400 guardados. O equipamento custa R$ 420 e será pago em 15 dias.',
    q: 'Aline tem R$ 3.100 aplicados. A primeira parcela da autoescola, de R$ 3.150, vence no dia 15.',
    cards: [
      ['Plano A', 'R$ 3.160 no dia 10'],
      ['Plano B', 'R$ 3.210 no dia 40'],
    ],
    rows: ['Qual rende mais, mas libera depois do vencimento?', 'Qual libera o dinheiro a tempo?'],
    ask: 'Se o pagamento passar para o dia 45 e os valores se mantiverem, quanto B entrega a mais?',
    proof: ['Só B chega a tempo.', 'R$ 50 a mais.', 'R$ 60 a mais.'],
    evidence: 'Na data antiga, só um dos planos pagava a autoescola a tempo.',
    cue: 'Na nova data, os dois valores já estão livres? Compare quanto cada um entrega.',
    forecast: [
      'R$ 3.160 ficam livres no dia 10 e R$ 3.210 no dia 40. Qual valor paga a autoescola no dia 15?',
      'R$ 3.210',
      'R$ 3.160',
    ],
    pred: 'R$ 3.160',
    detail: 'O plano B só libera o dinheiro 25 dias depois do vencimento.',
  },
  {
    // 1.500 + 500 = 2.000, tudo de depósitos (sem rendimento). Prazo de 90 dias passa da mudança no dia 45.
    g: 15,
    r: 3,
    antes:
      'Para gravar em 30 dias, a equipe separou R$ 300 e depois adicionou R$ 50. Não houve rendimento.',
    q: 'Para a mudança daqui a 45 dias, Rogério separou R$ 1.500 e depois depositou mais R$ 500. Não houve rendimento.',
    items: [
      'Separar o dinheiro já foi uma decisão de poupar.',
      'Os R$ 2.000 vieram dos depósitos.',
      'Os R$ 500 foram ganho da aplicação.',
    ],
    h: 'Dinheiro que entrou de fora e ganho da aplicação são coisas diferentes. E a mudança tem data.',
    ask: 'Um CDB oferece taxa maior com o dinheiro preso por 90 dias. O que Rogério deve verificar primeiro?',
    proof: [
      'Só a taxa prometida.',
      'O nome do banco no anúncio.',
      'Se o dinheiro estará livre antes da mudança.',
    ],
  },
  {
    g: 16,
    r: 1,
    antes: 'O clube investiga três problemas. Qual risco apareceu em cada um?',
    q: 'Três colegas de trabalho contam problemas com aplicações. Qual risco apareceu em cada caso?',
    facts: [
      'A empresa que emitiu a debênture de Sérgio atrasou os juros.',
      'Vender hoje as cotas de Lia daria prejuízo.',
      'O dinheiro de Ana só sai depois da data em que ela precisa.',
    ],
  },
  {
    g: 16,
    r: 2,
    antes: 'Há cobertura de crédito nas condições do contrato. Ela resolve as duas perdas?',
    q: 'O CDB de Sérgio é de um banco associado ao FGC. A garantia resolve as duas perdas abaixo?',
    cards: [
      ['Mercado', 'Preço de venda caiu'],
      ['Garantia', 'Conferir o FGC'],
    ],
    rows: [
      'O banco emissor quebrou antes do vencimento.',
      'Sérgio vendeu antes do prazo e recebeu menos.',
    ],
    ask: 'O banco está em dia, mas ninguém compra o título antes do prazo. Que risco apareceu?',
    proof: ['Liquidez.', 'Crédito.', 'Calote do banco.'],
    evidence:
      'O FGC cobre certos créditos se o banco quebrar. O preço de venda antes do prazo pode oscilar.',
    cue: 'O problema é o banco não pagar ou é conseguir o dinheiro antes da hora?',
    forecast: [
      'Sérgio vendeu antes do prazo pelo preço do dia e recebeu menos do que pagou. Que risco foi esse?',
      'De mercado',
      'De crédito',
    ],
    pred: 'De mercado',
    detail: 'A perda veio do preço de venda. O banco continuava pagando em dia.',
  },
  {
    // Resgate no mês 7, matrícula no mês 5: dois meses de atraso.
    g: 16,
    r: 3,
    antes:
      'Uma aplicação simulada só permite resgate no mês 6. O evento precisa da verba no mês 4.',
    q: 'A aplicação de Tânia só permite resgate no mês 7. A matrícula da pós-graduação vence no mês 5.',
    items: [
      'O prazo da aplicação não atende à matrícula.',
      'Uma taxa maior garante o dinheiro antes.',
      'Há risco de faltar dinheiro na data.',
    ],
    h: 'Separe três perguntas: quando o dinheiro sai, por quanto sai e se o emissor paga.',
    ask: 'Se o emissor não pagar no vencimento, qual risco se concretiza?',
    proof: ['Só inflação.', 'Crédito.', 'Só oscilação de preço.'],
  },
  {
    g: 17,
    r: 1,
    antes: 'O mural mostra três regras de renda fixa. Combine o contrato com sua descrição.',
    q: 'Cíntia compara três CDBs no aplicativo do banco. Combine cada regra com o tipo.',
    facts: ['13% ao ano até o vencimento.', '102% do CDI do período.', 'IPCA mais 6% ao ano.'],
  },
  {
    // B − A = 13,5% − 12% = 1,5 ponto; 1,5% de 5.000 = 75.
    g: 17,
    r: 2,
    antes: 'Dois contratos de um ano, mantidos até o fim, sem custos ou atraso.',
    q: 'Cíntia aplicou R$ 5.000 em cada um de dois CDBs de um ano, mantidos até o fim, sem custos nem imposto no exemplo.',
    cards: [
      ['A', '12% ao ano'],
      ['B', '100% do CDI'],
    ],
    rows: [
      'Qual permite calcular hoje o valor final em reais?',
      'Qual depende dos juros dos próximos meses?',
    ],
    ask: 'O CDI do ano fechou em 13,5%. Quanto B rendeu a mais que A?',
    proof: ['R$ 7,50.', 'R$ 675.', 'R$ 75.'],
    evidence: 'No fim do ano, o CDI acumulado foi 13,5%. A pagou 12% e B, 13,5%.',
    cue: 'Quantos pontos percentuais separam as duas taxas? Leve essa diferença aos R$ 5.000.',
    forecast: [
      'A paga 12% ao ano e B paga 100% do CDI. Qual taxa anual já está definida quando Cíntia aplica?',
      'A',
      'B',
    ],
    pred: 'A',
    detail: 'B tem regra definida, mas o número final depende do CDI dos próximos meses.',
  },
  {
    g: 17,
    r: 3,
    antes:
      'Um contrato prevê 100% de um indicador que muda a cada dia. Não há taxa numérica final definida hoje.',
    q: 'O CDB da reserva de emergência de Hélio paga 100% do CDI. Hoje não há uma taxa final em número.',
    items: [
      'Hélio já sabe quantos reais terá no fim.',
      'A regra do rendimento é conhecida desde a aplicação.',
      'O ganho depende do CDI de cada dia.',
    ],
    h: 'Saber como o rendimento é calculado é o mesmo que saber o resultado?',
    ask: 'Qual aplicação fixa a taxa nominal até o vencimento?',
    proof: [
      'Um CDB prefixado, cumpridas as condições.',
      'Um CDB que paga só um percentual do CDI.',
      'Um título que soma inflação e taxa fixa.',
    ],
  },
  {
    g: 18,
    r: 3,
    antes:
      'O jornal compara IPCA e IGP-M no mesmo ano. Os índices usam cestas e métodos distintos e mostram variações diferentes.',
    q: 'O aluguel de Nádia é reajustado por um índice de preços. Ela compara o IPCA e o IGP-M do mesmo ano, que subiram percentuais diferentes.',
    items: [
      'O CDI também é um índice de preços ao consumidor.',
      'IPCA e IGP-M medem variação de preços.',
      'Cestas e métodos diferentes ajudam a explicar a diferença.',
    ],
    h: 'Antes de comparar os números, descubra o que cada índice mede e qual deles o contrato cita.',
    ask: 'O contrato diz que o aluguel é reajustado pelo IGP-M. Qual dado Nádia deve consultar?',
    proof: [
      'A meta Selic de hoje.',
      'A cotação do dólar.',
      'O IGP-M acumulado no período do contrato.',
    ],
  },
]
