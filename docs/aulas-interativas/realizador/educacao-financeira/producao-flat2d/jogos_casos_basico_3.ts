// Casos próprios do básico de finanças do Realizador, jogos 33 a 48 (continuação de jogos_casos_basico.ts e
// jogos_casos_basico_2.ts; aplicados por jogos_dicas_basico_20261222.ts). Cada rodada aqui repetia a do
// Visionário de antes da revisão (e, várias, a do Arquiteto ou do avançado do Inventor). A situação nova é de
// adulto (primeira aplicação, reserva, Tesouro, FGC, FII, BDR, empréstimo, orçamento do mês), com a mesma
// mecânica: nos bilhetes, o fato i continua sendo da ficha accepted[0][i]; nas fichas em linhas, cada linha
// pede a mesma ficha de antes; nos relatórios, o mesmo padrão de frases verdadeiras e falsas e a alternativa
// certa na mesma posição. Contas conferidas no comentário de cada caso. As provas da 3ª rodada (testes e
// fontes) estão em realizador-casos.js, no member-shell.
import type { Caso } from './jogos_casos_basico_tipos'

export const CASOS_B3: Caso[] = [
  {
    g: 33,
    r: 1,
    antes: 'Leia um cronograma de renda mensal do Tesouro após a fase de acumulação.',
    q: 'Rogério leu o extrato de dois títulos do Tesouro que compra todo mês. Ligue cada trecho à ficha.',
    facts: [
      'Renda mensal por 5 anos para pagar um curso.',
      'Renda mensal por 20 anos a partir da aposentadoria.',
      'A data em que Rogério para de comprar e começa a receber.',
    ],
  },
  {
    // 60 ÷ 12 = 5 anos; 240 ÷ 12 = 20 anos. Depois de 36 parcelas: 240 − 36 = 204.
    g: 33,
    r: 2,
    antes: 'Ambos os fluxos começam em janeiro do mesmo ano. Cada ano tem 12 parcelas.',
    q: 'Rogério compara dois fluxos de renda que começam em julho do mesmo ano. Cada ano tem 12 parcelas.',
    cards: [
      ['Plano A', '60 parcelas mensais'],
      ['Plano B', '240 parcelas mensais'],
    ],
    rows: ['Qual paga por vinte anos?', 'Qual paga por cinco anos?'],
    ask: 'Depois de 36 parcelas recebidas em cada um, quantas faltam no plano B?',
    proof: ['240 parcelas.', '204 parcelas.', '36 parcelas.'],
    evidence: 'Os dois planos já pagaram 36 parcelas.',
    cue: 'O plano B tem um total previsto. Desconte dele o que já foi pago.',
    forecast: ['O plano A paga 60 parcelas mensais. Ele dura quantos anos?', '5 anos', '6 anos'],
    pred: '5 anos',
    detail: 'São 12 parcelas por ano: 60 parcelas dão 5 anos.',
  },
  {
    // Educa+: 5 × 12 = 60 parcelas; RendA+: 20 × 12 = 240. As parcelas contam da conversão, não da compra.
    g: 33,
    r: 3,
    antes:
      'Uma tabela atribuiu 20 anos de pagamentos ao Educa+ e 5 ao RendA+. Os dois prazos foram invertidos.',
    q: 'Rogério anotou que o RendA+ paga por 20 anos e o Educa+, por 5. Ele quer saber quantas parcelas recebe em cada um.',
    items: [
      'O Educa+ paga 60 parcelas mensais.',
      'O RendA+ paga 240 parcelas mensais.',
      'As parcelas começam no mês da primeira compra.',
    ],
    h: 'Separe o tempo em que se compra o título do tempo em que se recebe a renda.',
    ask: 'A partir de quando Rogério conta as parcelas do RendA+?',
    proof: [
      'Desde a primeira compra do título.',
      'Desde o dia em que fez a anotação.',
      'Desde a data de conversão, quando a renda começa.',
    ],
  },
  {
    g: 34,
    r: 1,
    antes: 'O Tesouro Reserva aparece num anúncio curto. Separe o que foi informado e o que falta.',
    q: 'Pâmela pensa em pôr a reserva de emergência no Tesouro Reserva. Separe o que diz o anúncio do aplicativo.',
    facts: [
      '“Acompanha a taxa Selic.”',
      '“O dinheiro cai na conta no prazo do regulamento.”',
      '“Há valor mínimo e máximo por operação.”',
    ],
  },
  {
    // Pedido no sábado, crédito na segunda: o dinheiro não está na conta no domingo.
    g: 34,
    r: 2,
    antes:
      'Um colega quer usar o dinheiro no sábado. Compare uma promessa genérica e o regulamento.',
    q: 'Pâmela precisa pagar o conserto do carro no domingo. Compare a frase do anúncio com o regulamento.',
    cards: [
      ['Regulamento', 'Horários e prazos por escrito'],
      ['Anúncio', 'Promessa curta'],
    ],
    rows: [
      'Onde estava “seu dinheiro quando você quiser”?',
      'Onde conferir quando o resgate cai na conta?',
    ],
    ask: 'O pedido feito no sábado só cai na conta na segunda. Dá para pagar no domingo?',
    proof: [
      'Não, se o pagamento precisa sair no domingo.',
      'Sim, basta pedir no sábado.',
      'Sim, porque o título acompanha a Selic.',
    ],
    evidence: 'O anúncio fala em resgate quando quiser. O regulamento mostra o dia do crédito.',
    cue: 'Olhe o dia em que o dinheiro aparece na conta, não o dia do pedido.',
    forecast: [
      'Que informação mostra se o resgate chega antes de domingo?',
      'O dia do crédito',
      'A rentabilidade',
    ],
    pred: 'O dia do crédito',
    detail: 'O pedido pode ser aceito num dia e o dinheiro cair em outro.',
  },
  {
    g: 34,
    r: 3,
    antes:
      'Um texto copia as condições de movimentação do Tesouro Selic para o Tesouro Reserva só porque os dois usam a Selic.',
    q: 'Um post diz que o Tesouro Reserva tem as mesmas regras de resgate do Tesouro Selic, porque os dois seguem a Selic. Pâmela quer usar o dinheiro num feriado.',
    items: [
      'Seguir a mesma taxa não prova as mesmas regras de resgate.',
      'Quem segue a Selic sempre credita no mesmo horário.',
      'As regras de cada título precisam ser lidas no documento dele.',
    ],
    h: 'Separe quanto o título rende de quando o dinheiro fica disponível.',
    ask: 'Onde Pâmela confere se o dinheiro cai na conta num feriado?',
    proof: [
      'No número de títulos que ela tem.',
      'Nas regras de resgate e crédito de cada título.',
      'Só na taxa do ano.',
    ],
  },
  {
    g: 35,
    r: 1,
    antes: 'Complete um guia de leitura de letras de crédito.',
    q: 'Tiago lê no aplicativo do banco as fichas de duas letras de crédito. Complete o resumo.',
    facts: [
      'Os recursos vão para financiamento de imóveis.',
      'Os recursos vão para crédito a produtores rurais.',
      'O tempo em que o dinheiro fica preso antes do resgate.',
    ],
  },
  {
    // Dia 100: LCI (180) chega tarde; LCA (90) chega antes. Dia 200: 180 e 90 vêm antes, as duas atendem.
    // Dia 50: as duas ainda estão em carência.
    g: 35,
    r: 2,
    antes: 'O projeto usa o dinheiro no dia 40. Considere somente as datas indicadas.',
    q: 'Tiago vai dar a entrada de um carro usado no dia 100. Considere só as datas indicadas.',
    cards: [
      ['LCI', 'Libera no dia 180'],
      ['LCA', 'Libera no dia 90'],
    ],
    rows: ['Qual perde a data da entrada?', 'Qual pode liberar antes do dia 100?'],
    ask: 'Se a entrada passar para o dia 200, quais atendem ao novo prazo?',
    proof: ['Só a LCI.', 'Só a LCA.', 'As duas.'],
    evidence: 'A LCI libera no dia 180 e a LCA, no dia 90.',
    cue: 'Ponha as duas datas de liberação ao lado do novo dia da entrada.',
    forecast: [
      'Se a entrada fosse no dia 50, alguma das duas letras atenderia?',
      'Nenhuma',
      'Só a LCA',
    ],
    pred: 'Nenhuma',
    detail: 'No dia 50, as duas letras ainda estão em carência.',
  },
  {
    g: 35,
    r: 3,
    antes:
      'O jornal chamou LCI de compra de imóvel e LCA de participação em fazenda. As letras foram emitidas por uma instituição financeira.',
    q: 'Um vídeo diz que quem compra LCI vira dono de parte de um imóvel, e quem compra LCA, de parte de uma fazenda. As letras de Tiago foram emitidas pelo Banco Aurora.',
    items: [
      'Comprar a LCI dá a Tiago a propriedade de um imóvel.',
      'A LCI se liga ao crédito imobiliário.',
      'A LCA se liga ao crédito do agronegócio.',
    ],
    h: 'O setor que recebe o crédito é uma coisa. Quem emitiu a letra é outra.',
    ask: 'Quem deve pagar as letras de Tiago no vencimento?',
    proof: [
      'O Banco Aurora, que emitiu as letras.',
      'Quem comprou os imóveis financiados.',
      'A bolsa de valores.',
    ],
  },
  {
    g: 36,
    r: 1,
    antes: 'Uma exposição vai explicar o que cada instituição oferece. Monte as legendas.',
    q: 'No celular de Vânia aparecem três aplicações. Ligue cada descrição à ficha.',
    facts: [
      'Recibo de depósito emitido pelo banco digital dela.',
      'Depósito na cooperativa de crédito de que Vânia é associada.',
      'Uma fração do capital de uma empresa listada na bolsa.',
    ],
  },
  {
    // RDC de cooperativa associada → FGCoop; RDB de banco associado → FGC. Cotas de fundo ficam fora das duas.
    g: 36,
    r: 2,
    antes: 'Considere instituições associadas e depósitos elegíveis. Qual mecanismo consultar?',
    q: 'Vânia guardou a reserva em dois lugares, os dois associados a um fundo garantidor. Qual fundo procurar em cada caso?',
    rows: ['RDC da cooperativa de que ela é associada.', 'RDB do banco digital.'],
    ask: 'Vânia resgatou o RDB e comprou cotas de um fundo de ações. O que muda na proteção?',
    proof: [
      'Os dois limites passam a se somar.',
      'As cotas do fundo ficam fora dessas garantias.',
      'O FGC passa a cobrir as cotas.',
    ],
    cards: [
      ['FGC', 'Depósito em banco'],
      ['FGCoop', 'Depósito em cooperativa'],
    ],
    evidence: 'O RDC está numa cooperativa associada ao FGCoop. O RDB, num banco associado ao FGC.',
    cue: 'A garantia olha a instituição e também o tipo de produto.',
    forecast: ['Para um RDB elegível de banco associado, qual fundo consultar?', 'FGC', 'FGCoop'],
    pred: 'FGC',
    detail: 'Depósitos elegíveis de bancos associados seguem as regras do FGC.',
  },
  {
    g: 36,
    r: 3,
    antes:
      'A cooperativa oferece RDC e o banco oferece RDB. Ambos afirmam participar dos respectivos mecanismos de garantia.',
    q: 'Vânia recebeu duas propostas para a reserva: um RDC da cooperativa de crédito do trabalho e um RDB de um banco. Cada uma cita um fundo garantidor.',
    items: [
      'RDC e RDB usam sempre o mesmo fundo garantidor.',
      'O RDC é um depósito em cooperativa.',
      'O RDB é um depósito em banco.',
    ],
    h: 'Primeiro veja que tipo de instituição recebe o depósito.',
    ask: 'Que fundo garantidor Vânia deve verificar para o RDC?',
    proof: ['O Ibovespa.', 'O IPCA.', 'O FGCoop, nas condições de cobertura dele.'],
  },
  {
    g: 37,
    r: 1,
    antes: 'Um banco associado distribui vários produtos. Selecione a característica relevante.',
    q: 'O aplicativo do banco de Wesley mostra três produtos lado a lado. Ligue cada aviso à ficha.',
    facts: [
      'Entra na garantia do FGC dentro dos limites.',
      'Se o preço cair, nenhuma garantia de depósito repõe a perda.',
      'O valor de cada parte acompanha a carteira do fundo.',
    ],
  },
  {
    // Cenário A, mesmo grupo: 160 + 160 = R$ 320 mil; 320 − 250 = R$ 70 mil acima do limite.
    g: 37,
    r: 2,
    antes:
      'Duas aplicações elegíveis do mesmo CPF. O limite do exemplo é R$ 250 mil por conglomerado.',
    q: 'Wesley vendeu um imóvel e aplicou o dinheiro em CDBs elegíveis de dois bancos. O limite é de R$ 250 mil por CPF em cada conglomerado.',
    cards: [
      ['B', 'Bancos de grupos diferentes'],
      ['A', 'Dois bancos do mesmo grupo'],
    ],
    rows: [
      'Em que caso somar os dois CDBs antes de aplicar o limite?',
      'Em que caso cada banco tem o seu limite?',
    ],
    ask: 'No cenário A, quanto passa do limite do grupo?',
    proof: ['R$ 70 mil.', 'R$ 0.', 'R$ 160 mil.'],
    evidence: 'No cenário A, há R$ 160 mil em cada banco.',
    cue: 'Junte o que Wesley tem no mesmo grupo e compare com o limite.',
    forecast: [
      'Dois bancos do mesmo grupo têm CDBs do mesmo CPF. O limite vale para o grupo ou para cada banco?',
      'Para o grupo',
      'Para cada banco',
    ],
    pred: 'Para o grupo',
    detail: 'O limite ordinário considera o CPF e o conglomerado.',
  },
  {
    g: 37,
    r: 3,
    antes:
      'Um banco vende em um único aplicativo um CDB elegível e cotas de um fundo. A simulação considera a instituição associada ao FGC.',
    q: 'No aplicativo de uma corretora, Wesley vê um CDB elegível de banco associado e um fundo multimercado na mesma tela.',
    items: [
      'É preciso saber qual banco emitiu o CDB.',
      'O fundo não ganha FGC por aparecer na mesma tela.',
      'A corretora garante tudo o que vende.',
    ],
    h: 'Separe a cobertura de cada produto do limite que vale para o titular.',
    ask: 'O que falta saber para estimar quanto do CDB está coberto?',
    proof: [
      'Quantas vezes ele abriu o aplicativo.',
      'Quanto ele já tem em créditos elegíveis no mesmo grupo e o limite livre.',
      'A nota da corretora na loja de aplicativos.',
    ],
  },
  {
    g: 38,
    r: 1,
    antes: 'Uma equipe explica os pagamentos dos fundos. Combine os termos com as pistas.',
    q: 'Kelly recebeu o informe de dois fundos da corretora. Ligue cada trecho à ficha.',
    facts: [
      'Recebe aluguel de lojas em shoppings.',
      'Investe em títulos de crédito de produtores de grãos.',
      'Cada uma das partes iguais em que o fundo é dividido.',
    ],
  },
  {
    // 0,95 − 0,85 = 0,10. Dois meses: 0,95 + 0,85 = 1,80 por cota; 200 × 1,80 = R$ 360.
    g: 38,
    r: 2,
    antes: 'Um fundo distribuiu por cota R$ 3 em maio e R$ 1 em junho. O boletim traz duas frases.',
    q: 'O FII de Kelly pagou R$ 0,95 por cota em março e R$ 0,85 em abril. Um grupo de mensagens traz duas frases.',
    cards: [
      ['Dado', 'Já observado'],
      ['Previsão', 'Ainda incerta'],
    ],
    rows: ['“Abril pagou R$ 0,10 a menos por cota.”', '“Maio vai pagar R$ 0,85 de novo.”'],
    ask: 'Kelly tem 200 cotas desde antes de março. Quanto recebeu nos dois meses?',
    proof: ['R$ 170.', 'R$ 190.', 'R$ 360.'],
    evidence: 'O fundo pagou R$ 0,95 por cota em março e R$ 0,85 em abril.',
    cue: 'Junte o que cada cota recebeu nos dois meses. Depois pense nas 200 cotas.',
    forecast: [
      'O pagamento por cota caiu de março para abril. O que dá para afirmar sobre maio?',
      'Vai cair de novo',
      'Ainda é incerto',
    ],
    pred: 'Ainda é incerto',
    detail: 'Os pagamentos passados não fixam o próximo.',
  },
  {
    g: 38,
    r: 3,
    antes:
      'O clube comparou um FII com imóveis para locação e um Fiagro com recebíveis agrícolas. Ambos tiveram distribuições no último mês.',
    q: 'Kelly compara um FII de galpões alugados a empresas de logística e um Fiagro de créditos rurais. Os dois pagaram rendimentos no mês passado.',
    items: [
      'A receita do FII vem de aluguéis de galpões.',
      'O rendimento do mês passado garante o do próximo mês.',
      'O Fiagro depende da cadeia do agronegócio.',
    ],
    h: 'De onde vem o dinheiro que cada fundo distribui?',
    ask: 'Que informação ajuda Kelly a avaliar o risco de cada fundo?',
    proof: [
      'O que há hoje na carteira de cada fundo e em que condições.',
      'O nome mais fácil de lembrar.',
      'Só o último rendimento pago.',
    ],
  },
  {
    g: 39,
    r: 1,
    antes: 'Um certificado, uma carteira e uma medida. Qual é qual?',
    q: 'Fábio lê o resumo da carteira de investimentos que abriu este ano. Qual é qual?',
    facts: [
      'Negociado na B3, representa ações de uma empresa dos Estados Unidos.',
      'Compra várias ações de uma vez para seguir o Ibovespa.',
      'Mede como uma carteira de ações se comportou.',
    ],
  },
  {
    // 20 dólares × R$ 5,50 = R$ 110; 20 × R$ 6 = R$ 120. Subiu R$ 10.
    g: 39,
    r: 2,
    antes: 'O BDR do exemplo depende de uma ação em dólar. Isole o efeito de cada mudança.',
    q: 'Fábio tem um BDR que acompanha uma ação americana. Em meses diferentes, ele viu duas mudanças.',
    cards: [
      ['Ativo', 'Preço em dólar'],
      ['Câmbio', 'Reais por dólar'],
    ],
    rows: [
      'A ação ficou parada em dólar e o dólar subiu em reais.',
      'O dólar ficou parado e a ação caiu na bolsa americana.',
    ],
    ask: 'No mês em que só o dólar mudou, o que aconteceu com o valor da ação em reais?',
    proof: ['Continuou em R$ 110.', 'Subiu R$ 10.', 'Subiu R$ 0,50.'],
    evidence: 'A ação ficou em 20 dólares. O dólar passou de R$ 5,50 para R$ 6.',
    cue: 'Converta os 20 dólares em reais nas duas datas.',
    forecast: [
      'A ação fica parada em dólar e o dólar cai em reais. Sem outros efeitos, o valor em reais...',
      'Sobe',
      'Cai',
    ],
    pred: 'Cai',
    detail: 'Cada dólar da ação passa a valer menos reais.',
  },
  {
    g: 39,
    r: 3,
    antes:
      'O painel lista um ETF que busca acompanhar um índice e um BDR de uma companhia estrangeira.',
    q: 'A corretora mostra a Fábio um ETF que segue um índice de ações brasileiras e um BDR de uma empresa de tecnologia dos Estados Unidos.',
    items: [
      'O ETF segue um índice de referência.',
      'O BDR reúne todas as ações da bolsa brasileira.',
      'O BDR representa ações de uma empresa de fora.',
    ],
    h: 'Negociar na B3 não muda o que está por trás do certificado.',
    ask: 'O que Fábio precisa investigar para entender esse BDR?',
    proof: [
      'Só o código do ETF.',
      'A data de aniversário da poupança.',
      'A empresa representada e o efeito do dólar.',
    ],
  },
  {
    // Compra 10 × 85 = 850; venda 10 × 81 = 810 (R$ 40 a menos). 810 + 72 − 850 − 12 = R$ 20.
    // Com custos de R$ 27: 810 + 72 − 850 − 27 = R$ 5 de lucro.
    g: 40,
    r: 3,
    antes:
      'Uma cota custou R$ 80 e foi vendida por R$ 75. Houve R$ 7 distribuídos e R$ 1 de custos.',
    q: 'Luana comprou 10 cotas de um FII por R$ 85 cada e vendeu todas por R$ 81. Recebeu R$ 72 de rendimentos no período e pagou R$ 12 de custos.',
    items: [
      'O lucro líquido foi R$ 72.',
      'A venda rendeu R$ 40 a menos que a compra.',
      'O resultado final foi positivo em R$ 20.',
    ],
    h: 'Junte o que entrou com a venda e os rendimentos. Depois tire a compra e os custos.',
    ask: 'E se os custos totais fossem R$ 27?',
    proof: ['Empate.', 'Lucro de R$ 5.', 'Prejuízo de R$ 5.'],
  },
  {
    g: 41,
    r: 1,
    antes: 'Depósitos novos de pessoa física na poupança. Separe os componentes da remuneração.',
    q: 'Sandra quer entender o extrato da poupança que abriu em 2020. Separe as partes do rendimento.',
    facts: [
      'A parte que sempre entra, junto com o adicional.',
      'Meio por cento ao mês, quando a meta Selic é alta.',
      'Setenta por cento da meta anual, levados ao mês.',
    ],
  },
  {
    // 7,5% ≤ 8,5% → regra A; 11% > 8,5% → regra B. Meta de 6%: 0,70 × 6 = 4,2% ao ano.
    // 8,6% passa do limite: vale 0,5% ao mês.
    g: 41,
    r: 2,
    antes: 'Compare apenas a parcela adicional da poupança para depósitos após 3 de maio de 2012.',
    q: 'Sandra compara só a parcela adicional da poupança em anos diferentes, para depósitos feitos depois de maio de 2012.',
    cards: [
      ['Regra A', '70% da meta anual, levados ao mês'],
      ['Regra B', '0,5% ao mês'],
    ],
    rows: [
      'Qual vale num ano com meta de 7,5% ao ano?',
      'Qual vale num ano com meta de 11% ao ano?',
    ],
    ask: 'Com meta de 6% ao ano, qual é a referência adicional antes de passar para o mês?',
    proof: ['4,2% ao mês.', '0,5% ao ano.', '4,2% ao ano.'],
    evidence: 'Num terceiro ano, a meta Selic foi de 6% ao ano.',
    cue: 'Aplique a regra da faixa e preste atenção ao período da taxa.',
    forecast: ['Com meta Selic de 8,6% ao ano, qual adicional vale?', '0,5% ao mês', '70% da meta'],
    pred: '0,5% ao mês',
    detail: '8,6% passa do limite de 8,5%, então vale o adicional fixo.',
  },
  {
    // Meta de 8,5%: faixa de até 8,5% (70% da meta, levada ao mês). Meta de 11%: acima do limite, 0,5% ao mês.
    g: 41,
    r: 3,
    antes:
      'Uma simulação da poupança usa a regra nova para pessoa física. A meta Selic é exatamente 8,5% ao ano.',
    q: 'O gerente mostrou a Sandra uma simulação da poupança para um depósito novo. Na data, a meta Selic estava em 8,5% ao ano.',
    items: [
      'Vale a faixa de até 8,5%.',
      'O adicional é 70% da meta anual, levado ao mês.',
      'Nesse limite, o adicional já é de 0,5% ao mês.',
    ],
    h: 'A palavra “até” inclui ou deixa de fora o próprio limite?',
    ask: 'Se a meta subir para 11% ao ano, qual é o adicional mensal antes da TR?',
    proof: ['0,5%.', '7,7%.', '11%.'],
  },
  {
    // 180 + 120 = R$ 300 mil; 300 − 250 = R$ 50 mil acima do teto. Janela de 220: menor entre 300, 250 e 220.
    g: 42,
    r: 3,
    antes:
      'Um CPF tem R$ 160 mil em CDB e R$ 130 mil em RDB elegíveis do mesmo grupo. O teto ordinário é R$ 250 mil e há limite global livre.',
    q: 'O CPF de Heloísa tem R$ 180 mil em CDB e R$ 120 mil em LCA elegíveis do mesmo conglomerado. O teto ordinário é R$ 250 mil e a janela global está livre.',
    items: [
      'O total elegível no grupo é R$ 300 mil.',
      'O excesso sobre o teto ordinário é de R$ 50 mil.',
      'Cada produto abre um novo teto no mesmo grupo.',
    ],
    h: 'Some os créditos do grupo. Depois veja qual limite aperta primeiro.',
    ask: 'Se restarem só R$ 220 mil da janela global, qual é o máximo coberto?',
    proof: ['R$ 250 mil.', 'R$ 300 mil.', 'R$ 220 mil.'],
  },
  {
    // 3.100 − 2.200 = R$ 900; 900 − 400 − 300 = R$ 200 livres. Conserto de 340: 340 − 200 = R$ 140 faltando.
    g: 43,
    r: 3,
    antes:
      'O evento recebe R$ 1.200. Custos fixos somam R$ 750. A equipe separa R$ 160 para a meta e R$ 150 para divulgação.',
    q: 'O salário líquido de Ricardo é R$ 3.100. Aluguel, contas e transporte somam R$ 2.200. Ele separa R$ 400 para a reserva e R$ 300 para o curso de inglês.',
    items: [
      'Depois das despesas fixas sobram R$ 900.',
      'O dinheiro da reserva também paga o curso.',
      'Ficam R$ 200 livres.',
    ],
    h: 'Cada real que já tem destino sai do que está livre.',
    ask: 'Aparece um conserto de R$ 340. Sem mexer na reserva nem no curso, quanto falta?',
    proof: ['R$ 340.', 'R$ 140.', 'R$ 200.'],
  },
  {
    // Simples: 2.500 × 2% = 50 por mês; 2 meses = R$ 100 (R$ 2.600). Compostos: 2.500 × 1,02 = 2.550;
    // 2.550 × 1,02 = R$ 2.601. A diferença de R$ 1 são os 2% sobre os R$ 50 do primeiro mês.
    g: 44,
    r: 3,
    antes: 'O grupo simulou R$ 2.000 por dois meses a 1% ao mês. Não há custos nem aportes.',
    q: 'Gisele pegou R$ 2.500 emprestados e simulou a dívida por dois meses a 2% ao mês, sem pagamentos nem tarifas, nos juros simples e nos compostos.',
    items: [
      'Os dois regimes terminam o mês 2 com o mesmo valor.',
      'Os juros simples somam R$ 100.',
      'O montante composto é R$ 2.601.',
    ],
    h: 'Qual é a base de cálculo do segundo mês em cada regime?',
    ask: 'De onde vem o R$ 1 de diferença?',
    proof: [
      'Dos juros sobre os R$ 50 do primeiro mês.',
      'De um pagamento extra.',
      'De uma mudança na taxa.',
    ],
  },
  {
    // Moradia: 1.500 × 6% = 90 (1.590). Transporte: 500 × 4% = 20 a menos (480). Total 2.070 (+70).
    // Média simples (6 − 4) ÷ 2 = 1% ≠ 3,5%. Verba de 2.000 + 3% = 2.060; faltam R$ 10.
    g: 45,
    r: 3,
    antes:
      'Uma cesta tem R$ 60 de alimentação e R$ 40 de transporte. A comida sobe 10% e o transporte cai 5%. Quantidades iguais às iniciais.',
    q: 'Otávio gasta R$ 1.500 com moradia e R$ 500 com transporte por mês. A moradia sobe 6% e a passagem cai 4%. O consumo não muda.',
    items: [
      'A média simples dos percentuais dá a variação do total.',
      'A moradia passa a custar R$ 90 a mais.',
      'O total vai para R$ 2.070.',
    ],
    h: 'Calcule a mudança de cada grupo em reais, sobre o valor de antes.',
    ask: 'Se a verba de R$ 2.000 subir 3%, quanto falta?',
    proof: ['R$ 60.', 'R$ 70.', 'R$ 10.'],
  },
  {
    // Carência até o fim do mês 5 + 2 meses = mês 7, depois do pagamento no mês 6. Prazo máximo: 6 − 5 = 1 mês.
    g: 46,
    r: 3,
    antes:
      'A equipe precisa pagar no fim do mês 4. A carência termina no fim do mês 3 e o crédito leva mais dois meses.',
    q: 'Cíntia vai pagar a entrada de um apartamento no fim do mês 6. A carência da aplicação termina no fim do mês 5 e a liberação leva mais dois meses.',
    items: [
      'A carência acaba antes do pagamento.',
      'O dinheiro só chega no mês 7.',
      'Acabar a carência já garante o pagamento no prazo.',
    ],
    h: 'Junte a carência ao tempo de liberação e compare com a data do pagamento.',
    ask: 'Qual é o maior prazo de liberação depois da carência para o dinheiro chegar a tempo?',
    proof: ['Dois meses.', 'Um mês.', 'Três meses.'],
  },
  {
    // Perda de 20%: 1,5 kg × 0,8 = 1,2 kg por peça; 2 peças = 2,4 kg. 2 × 75 + 10 = R$ 160.
    // Perda de 40%: 1,5 × 0,6 = 0,9 kg; 2,4 ÷ 0,9 = 2,67 → 3 peças.
    g: 47,
    r: 3,
    antes:
      'O grupo precisa de 1,8 kg úteis. O pacote de 1 kg custa R$ 16 e perde 10% no preparo. O pedido tem frete único de R$ 6.',
    q: 'Rodrigo precisa de 2,4 kg de carne limpa para um churrasco. A peça de 1,5 kg custa R$ 75 e perde 20% na limpeza. O açougue cobra R$ 10 de entrega por pedido.',
    items: [
      'Duas peças dão 2,4 kg de carne limpa.',
      'A entrega é cobrada por peça.',
      'O pedido completo custa R$ 160.',
    ],
    h: 'Quanto sobra de cada peça depois da limpeza? Só depois conte as peças.',
    ask: 'Se a perda subir para 40%, quantas peças serão necessárias?',
    proof: ['Três.', 'Duas.', 'Quatro.'],
  },
  {
    g: 48,
    r: 1,
    antes: 'Duas empresas projetam o mesmo ganho. Primeiro identifique os vínculos.',
    q: 'Mariana recebeu por e-mail duas ofertas de investimento com o mesmo ganho projetado. Ligue cada trecho à ficha.',
    facts: [
      'A empresa se compromete a devolver o valor com juros na data marcada.',
      'Quem compra passa a ter uma parte da empresa e divide os resultados.',
      'Falta conferir se existe cobertura e até que limite.',
    ],
  },
  {
    g: 48,
    r: 2,
    antes:
      'Um banco associado emite CDB elegível e uma empresa emite debênture comum. Ambos projetam 10%.',
    q: 'Mariana compara um CDB elegível de banco associado e uma debênture de uma rede de farmácias. Os dois projetam 13% ao ano.',
    cards: [
      ['CDB', 'Dentro dos limites do FGC'],
      ['Debênture', 'Sem cobertura do FGC'],
    ],
    rows: [
      'Em qual é preciso estudar a saúde financeira da empresa emissora?',
      'Qual pode contar com a garantia ordinária?',
    ],
    ask: 'Mariana vai precisar do dinheiro na semana que vem. O que ainda falta investigar?',
    proof: [
      'Só a taxa projetada.',
      'O prazo de resgate e, se houver problema, o prazo de pagamento da garantia.',
      'O número de agências do banco.',
    ],
    evidence: 'O CDB está dentro do limite do FGC, mas Mariana precisa do dinheiro em poucos dias.',
    cue: 'Cobertura e acesso ao dinheiro na data são coisas diferentes. Anote o que falta conferir.',
    forecast: [
      'Os dois projetam 13% ao ano. Só com esse número, o que dá para comparar?',
      'O ganho projetado',
      'O risco de cada um',
    ],
    pred: 'O ganho projetado',
    detail: 'O risco depende do emissor, da cobertura, dos limites e dos prazos.',
  },
  {
    g: 48,
    r: 3,
    antes:
      'Um CDB e uma ação aparecem com projeção de 9% no mesmo prazo. A ficha não informa a cobertura do CDB.',
    q: 'Um anúncio mostra a Mariana um CDB e uma ação com a mesma projeção de 11% em um ano. O anúncio não diz se o CDB tem cobertura.',
    items: [
      'O CDB é uma dívida do banco emissor.',
      'Projeções iguais mostram que o risco é igual.',
      'A ação é uma participação com resultado incerto.',
    ],
    h: 'Pergunte o que a projeção informa e o que ela deixa de fora.',
    ask: 'Antes de contar com uma garantia, o que Mariana deve investigar?',
    proof: [
      'Só a projeção de ganho.',
      'Só o preço de ontem.',
      'O emissor, se o produto é elegível, os limites e o prazo de pagamento da garantia.',
    ],
  },
]
