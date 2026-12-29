// Casos próprios do básico de finanças do Realizador, jogos 19 a 32 (continuação de jogos_casos_basico.ts;
// revisão de 22/12/2026, aplicados por jogos_dicas_basico_20261222.ts). Cada rodada aqui repetia, com a
// mesma situação e os mesmos números, uma rodada do Visionário (de antes ou de agora), do Arquiteto ou do
// avançado do Inventor. A situação nova é de adulto (primeiro emprego, reserva de emergência, rescisão,
// financiamento, primeira aplicação, golpes, previdência), com a mesma mecânica: nos bilhetes, o fato i
// continua sendo da ficha accepted[0][i]; nas fichas em linhas, cada linha continua pedindo a mesma ficha; no
// relatório, as frases mantêm o padrão de verdadeiras e falsas e a alternativa certa fica na mesma posição.
// As provas da 3ª rodada (teste ou fontes) acompanham estes casos em realizador-casos.js (member-shell).
// Contas conferidas uma a uma no comentário de cada caso.
import type { Caso } from './jogos_casos_basico_tipos'

export const CASOS_B2: Caso[] = [
  {
    g: 19,
    r: 1,
    antes: 'Um projeto separa dinheiro para uma viagem. Distinga a ação, o produto e a data.',
    q: 'Sandra, contratada com carteira assinada há dois meses, começa a reserva de emergência. Distinga a ação, o produto e a data.',
    facts: [
      'Separar R$ 150 no dia em que o salário cai.',
      'Caderneta com regra de remuneração definida em lei.',
      'O dia 5 de cada mês, em que o rendimento é creditado.',
    ],
  },
  {
    // Os dois separam R$ 200. Depositar o dinheiro de casa na poupança muda o lugar, não o total: nada a mais.
    g: 19,
    r: 2,
    antes: 'Ana guarda R$ 30 em um envelope. Bia deposita R$ 30 na poupança.',
    q: 'Wellington guarda R$ 200 do salário em espécie, em casa. A colega de trabalho dele, Priscila, deposita R$ 200 na poupança.',
    cards: [
      ['Poupança', 'Caderneta do banco'],
      ['Em casa', 'Dinheiro em espécie'],
    ],
    rows: [
      'Onde está o dinheiro poupado que fica fora de uma aplicação?',
      'Qual rende pela regra da TR mais a parcela adicional?',
    ],
    ask: 'Se Wellington depositar na poupança o dinheiro de casa, quanto ele poupou a mais com esse depósito?',
    proof: ['Nada. Os mesmos R$ 200 mudaram de lugar.', 'Mais R$ 200.', 'Mais R$ 400.'],
    evidence: 'Os dois separaram R$ 200 do salário, mas só Priscila usou a caderneta.',
    cue: 'Acompanhe de onde sai e para onde vai o dinheiro do depósito.',
    forecast: [
      'Wellington guardou R$ 200 em casa e Priscila pôs R$ 200 na poupança. Quem poupou?',
      'Só Priscila',
      'Os dois',
    ],
    pred: 'Os dois',
    detail: 'Os dois deixaram dinheiro para depois. Só Priscila usou um produto financeiro.',
  },
  {
    // 400 + 800 = 1.200 poupados. Passar os 800 para a poupança não traz dinheiro de fora: o total segue 1.200.
    g: 19,
    r: 3,
    antes:
      'O grupo separou R$ 120 para um passeio. Metade foi para a caderneta e a outra metade ficou no caixa reservado.',
    q: 'Kelly separou R$ 1.200 do 13º salário para a reserva de emergência. Pôs R$ 400 na poupança e deixou R$ 800 numa conta sem rendimento.',
    items: [
      'Kelly poupou R$ 1.200.',
      'R$ 400 foram para a caderneta.',
      'Só conta como poupar o dinheiro que está na caderneta.',
    ],
    h: 'Separe o hábito de poupar do produto em que o dinheiro fica.',
    ask: 'Se Kelly passar o resto para a poupança, entra dinheiro novo na reserva?',
    proof: [
      'Sim. Entram R$ 800 de juros na hora.',
      'Não. Os mesmos R$ 800 mudam de lugar.',
      'Sim. A reserva dobra de tamanho.',
    ],
  },
  {
    g: 20,
    r: 1,
    antes: 'Para comparar os títulos do Tesouro, junte cada regra à sua referência.',
    q: 'Thiago vai fazer a primeira aplicação no Tesouro Direto e anotou três títulos. Junte cada regra à sua referência.',
    facts: [
      'Rende conforme a taxa de juros decidida pelo Copom.',
      'Na compra, Thiago já sabe que receberá 12,5% ao ano até o vencimento.',
      'Repõe a alta de preços e soma um juro de 6% ao ano.',
    ],
  },
  {
    // Educa+: 5 anos × 12 = 60 pagamentos mensais. RendA+: 20 × 12 = 240.
    g: 20,
    r: 2,
    antes: 'Dois objetivos de renda futura. Compare a finalidade e o período de pagamentos.',
    q: 'Fernanda, de 34 anos, quer guardar para a faculdade da filha e para a própria aposentadoria. Compare a finalidade e o tempo de renda.',
    cards: [
      ['Educa+', 'Pagamentos por 5 anos'],
      ['RendA+', 'Pagamentos por 20 anos'],
    ],
    rows: [
      'Pagar cinco anos de mensalidade da faculdade da filha.',
      'Completar a renda depois de se aposentar.',
    ],
    ask: 'Quantos pagamentos mensais o Educa+ prevê para a faculdade?',
    proof: ['5.', '240.', '60.'],
    evidence: 'O Educa+ faz pagamentos mensais por 5 anos. O RendA+, por 20 anos.',
    cue: 'Quantos meses tem cada ano de pagamentos?',
    forecast: [
      'Se os dois títulos começarem a pagar no mesmo mês, qual termina primeiro?',
      'Educa+',
      'RendA+',
    ],
    pred: 'Educa+',
    detail: 'O Educa+ paga por cinco anos, e o RendA+, por vinte.',
  },
  {
    g: 20,
    r: 3,
    antes:
      'Um título público federal foi adquirido pelo aplicativo de uma corretora. O extrato mostra a data de vencimento.',
    q: 'Rogério comprou um Tesouro Prefixado pelo aplicativo do banco digital dele. A nota de negociação mostra o vencimento em 2031.',
    items: [
      'O Tesouro Nacional deve pagar o título.',
      'O banco digital passa a dever o valor do título.',
      'O aplicativo do banco foi o canal da compra.',
    ],
    h: 'Separe quem emitiu o título de quem executou a compra.',
    ask: 'Rogério vai precisar do dinheiro antes de 2031. O que ele deve conferir?',
    proof: [
      'O preço de venda do dia e as condições de resgate.',
      'Só a taxa contratada, que vira o preço de venda.',
      'O limite do FGC para o banco digital.',
    ],
  },
  {
    g: 21,
    r: 1,
    antes: 'Um mural identifica quem recebe o dinheiro emprestado em cada título.',
    q: 'Aline vai aplicar parte da rescisão e anotou quem recebe o dinheiro emprestado em cada opção.',
    facts: [
      'Quem emite é o banco onde ela tem conta.',
      'Aline é associada, e o depósito fica na cooperativa de crédito.',
      'Quem emite é o governo federal.',
    ],
  },
  {
    g: 21,
    r: 2,
    antes: 'Duas aplicações foram exibidas no mesmo aplicativo. Consulte o emissor de cada uma.',
    q: 'O aplicativo de investimentos de Leandro mostra duas opções para a reserva. Confira o emissor de cada uma.',
    cards: [
      ['RDC', 'Cooperativa Vale Verde'],
      ['CDB', 'Banco Ipê'],
    ],
    rows: ['Qual é um empréstimo ao banco?', 'Qual é um depósito feito na cooperativa?'],
    ask: 'Se Leandro trocar de aplicativo, o que mostra quem deve pagar o CDB?',
    proof: [
      'A ordem das opções na tela.',
      'O emissor escrito no contrato.',
      'A cor do aplicativo novo.',
    ],
    evidence:
      'O Banco Ipê emite o CDB e a Cooperativa Vale Verde emite o RDC. O aplicativo só mostra os dois.',
    cue: 'Qual instituição assumiu a dívida com Leandro?',
    forecast: [
      'Se a corretora que vendeu o CDB encerrar a parceria, quem continua devendo a Leandro?',
      'O banco emissor',
      'A corretora',
    ],
    pred: 'O banco emissor',
    detail: 'O canal de venda pode mudar. O devedor continua o mesmo.',
  },
  {
    g: 21,
    r: 3,
    antes: 'Uma plataforma mostra um CDB do banco Alfa e uma ação da empresa Beta.',
    q: 'No aplicativo da corretora, Tatiane vê um CDB do Banco Ipê e ações da construtora Pilar.',
    items: [
      'No CDB, Tatiane empresta dinheiro ao banco.',
      'O CDB torna Tatiane dona de uma parte do banco.',
      'Com a ação, Tatiane vira sócia da empresa.',
    ],
    h: 'Em cada produto, pergunte se Tatiane empresta dinheiro ou compra uma parte.',
    ask: 'Que documento mostra quem deve pagar o CDB de Tatiane?',
    proof: [
      'O logotipo da corretora.',
      'A cotação da construtora.',
      'A nota da aplicação, com o nome do emissor.',
    ],
  },
  {
    g: 22,
    r: 1,
    antes: 'Analise o que precisa ser checado antes de contar com uma garantia.',
    q: 'Antes de pôr a reserva num CDB, Cleiton lista o que conferir sobre a garantia do FGC.',
    facts: [
      'O que ele comprou é um depósito coberto?',
      'O banco emissor participa do FGC?',
      'Quanto ele já tem aplicado nesse grupo de bancos?',
    ],
  },
  {
    g: 22,
    r: 2,
    antes: 'Mesmo aplicativo, mesmo valor investido. Banco associado e dentro dos limites.',
    q: 'Jéssica dividiu um bônus de R$ 10.000 entre um CDB de banco associado, dentro dos limites, e ações da empresa onde trabalha.',
    cards: [
      ['Ação', 'Parte de uma empresa'],
      ['CDB', 'Depósito bancário elegível'],
    ],
    rows: [
      'Qual pode ter a cobertura do FGC?',
      'Qual deixa Jéssica exposta ao resultado da empresa?',
    ],
    ask: 'As ações caíram e Jéssica vendeu com prejuízo. O FGC cobre essa perda?',
    proof: [
      'Não. Queda de preço é risco de mercado.',
      'Sim, toda perda vira crédito no FGC.',
      'Sim, porque a venda foi no mesmo aplicativo.',
    ],
    evidence: 'O CDB foi emitido por banco associado e está dentro do limite.',
    cue: 'Pense em qual evento faz o FGC pagar.',
    forecast: [
      'Qual das duas aplicações de Jéssica pode ter a garantia do FGC?',
      'O CDB',
      'As ações',
    ],
    pred: 'O CDB',
    detail:
      'A ação é uma parte da empresa. O FGC cobre depósitos elegíveis em instituições associadas.',
  },
  {
    g: 22,
    r: 3,
    antes:
      'Uma vitrine exibe um CDB elegível de banco associado e um fundo de ações. A propaganda diz que tudo é garantido pelo FGC.',
    q: 'O banco de Vanessa anuncia um CDB elegível e um fundo multimercado com a frase “tudo protegido pelo FGC”. Ela vai usar o dinheiro na entrada de um apartamento.',
    items: [
      'O anúncio estende a garantia a todos os produtos.',
      'O fundo multimercado fica fora dessa cobertura.',
      'O CDB depende das regras e dos limites do FGC.',
    ],
    h: 'Leia as regras do FGC produto por produto antes de acreditar no anúncio.',
    ask: 'Mesmo com o CDB coberto, o que pode faltar no dia de pagar a entrada, se o banco quebrar?',
    proof: [
      'A garantia de que o fundo vai render.',
      'O dinheiro disponível exatamente naquele dia.',
      'O registro do CDB, que some com o banco.',
    ],
  },
  {
    // Preço: 1.800 − 1.650 = 150 de queda. Resultado: 1.650 + 90 − 1.800 = −60. Empate: dividendos de 150.
    g: 23,
    r: 3,
    antes:
      'Uma ação foi comprada por R$ 40 e vendida por R$ 36. Houve R$ 3 em dividendos. Ignore custos.',
    q: 'Eduardo comprou ações do banco onde tem conta por R$ 1.800 e vendeu por R$ 1.650. No período, recebeu R$ 90 em dividendos. Ignore custos e impostos.',
    items: [
      'O preço caiu R$ 150.',
      'O resultado foi negativo em R$ 60.',
      'Os dividendos garantiram lucro.',
    ],
    h: 'Junte o que entrou na venda e nos dividendos. Depois compare com o que saiu na compra.',
    ask: 'Quanto em dividendos teria levado Eduardo ao empate?',
    proof: ['R$ 150.', 'R$ 90.', 'R$ 240.'],
  },
  {
    g: 24,
    r: 1,
    antes: 'A equipe acompanha o mercado. Identifique o papel de cada item da notícia.',
    q: 'Gustavo leu no celular uma notícia sobre investimentos. Identifique o papel de cada item.',
    facts: [
      'Empresa que opera o ambiente onde as ações são negociadas.',
      'Mede uma carteira teórica das ações mais negociadas.',
      'Fundo com cotas na bolsa que busca seguir um índice.',
    ],
  },
  {
    g: 24,
    r: 2,
    antes: 'Uma manchete fala da bolsa brasileira e de uma alta de 2% no índice.',
    q: 'O aplicativo de notícias de Simone avisa que a bolsa fechou em baixa, com o índice recuando 1,2% no dia.',
    cards: [
      ['B3', 'Local de negociação'],
      ['Ibovespa', 'Referência de desempenho'],
    ],
    rows: ['O que recuou 1,2% no aviso?', 'Onde as ações mudaram de dono no pregão?'],
    ask: 'Uma ação que Simone tem subiu 3% no mesmo dia. Isso contradiz o aviso?',
    proof: [
      'Sim, a B3 define a mesma queda para todas.',
      'Não. Cada ação tem peso e variação próprios.',
      'Sim, todas precisavam cair.',
    ],
    evidence: 'A carteira teórica do índice caiu 1,2% no dia.',
    cue: 'Um indicador resume um grupo. Ele decide o resultado de cada parte?',
    forecast: [
      'O Ibovespa caiu 1,2%. Uma ação da carteira do índice pode ter subido?',
      'Pode',
      'Não pode',
    ],
    pred: 'Pode',
    detail: 'O índice junta ações com pesos e variações diferentes.',
  },
  {
    g: 24,
    r: 3,
    antes: 'A manchete afirma que a B3 subiu 3%. O texto trata da carteira teórica do Ibovespa.',
    q: 'Um post diz que “a B3 rendeu 8% no ano”. O gráfico do post mostra a variação do Ibovespa.',
    items: [
      'A B3 é a empresa que opera a bolsa.',
      'O número do gráfico é do Ibovespa.',
      'Cada ação negociada rendeu 8% no ano.',
    ],
    h: 'Leia a legenda do gráfico. O que foi medido? E quem opera a bolsa?',
    ask: 'Qual título descreve o dado com precisão?',
    proof: [
      'B3 garante 8% ao ano.',
      'Todas as empresas da bolsa cresceram 8%.',
      'Ibovespa sobe 8% no ano.',
    ],
  },
  {
    // Saldo líquido: 4.000 + 560 − 160 = 4.400. Ganho bruto: 560 ÷ 4.000 = 14%. Cesta de 4.000 a 4.400:
    // ganho real zero. Se a cesta ficasse em 4.000: 4.400 ÷ 4.000 − 1 = 10%.
    g: 25,
    r: 3,
    antes:
      'O caixa rendeu R$ 14 sobre R$ 100 e pagou R$ 4 de custos. A cesta de R$ 100 foi a R$ 110.',
    q: 'Patrícia aplicou R$ 4.000 por um ano. Rendeu R$ 560 e ela pagou R$ 160 de imposto e taxas. A cesta de compras do mês dela foi de R$ 4.000 a R$ 4.400.',
    items: [
      'O saldo líquido chegou a R$ 4.400.',
      'O poder de compra cresceu 14%.',
      'O ganho real foi zero.',
    ],
    h: 'Use o saldo que sobrou depois dos custos e o preço novo da cesta, na mesma data.',
    ask: 'Se a cesta tivesse ficado em R$ 4.000, qual seria o ganho real?',
    proof: ['4%.', '10%.', '14%.'],
  },
  {
    // 2.000 × 1,05 = 2.100 no mês 1; 2.100 × 1,05 = 2.205 no mês 2. Proposta de 2.200: faltam 5 para empatar.
    g: 26,
    r: 3,
    antes:
      'O grupo pode receber R$ 500 hoje ou R$ 550 em dois meses. A referência é 5% ao mês, composta, sem custos ou risco.',
    q: 'Diego vende o notebook usado. A compradora oferece R$ 2.000 hoje ou R$ 2.200 daqui a dois meses. A referência é 5% ao mês, composta, sem custos nem risco.',
    items: [
      'As duas opções valem o mesmo na data final.',
      'Depois de um mês, os R$ 2.000 viram R$ 2.100.',
      'No mês 2, receber hoje vale R$ 2.205.',
    ],
    h: 'Escolha uma data e atualize os dois valores até ela, mês a mês.',
    ask: 'Quanto a compradora teria de somar à proposta de daqui a dois meses para empatar?',
    proof: ['R$ 5.', 'R$ 100.', 'R$ 200.'],
  },
  {
    g: 27,
    r: 1,
    antes: 'Uma mensagem pede um código e promete um prêmio. Identifique o papel de cada trecho.',
    q: 'Uma ligação avisa Renata de um Pix suspeito na conta dela e pede um código. Identifique o papel de cada trecho.',
    facts: [
      '“Confirme em dois minutos ou a conta será bloqueada.”',
      '“Me diga o código que chegou por SMS.”',
      'Renata desligou e ligou para o número do verso do cartão.',
    ],
  },
  {
    g: 27,
    r: 2,
    antes: 'Um perfil com foto familiar envia um link. Monte uma sequência segura.',
    q: 'Um número novo, com a foto da irmã de Joana, pede no WhatsApp um Pix urgente. Monte uma sequência segura.',
    cards: [
      ['Parar', 'Não fazer o Pix'],
      ['Conferir', 'Ligar no número antigo'],
    ],
    rows: [
      'Joana não respondeu. Como confirmar quem é?',
      'O pedido de Pix urgente chegou. Primeiro passo?',
    ],
    ask: 'Uma tia de Joana recebeu a mesma mensagem. Como ajudar?',
    proof: [
      'Mandar o print com o número para ela testar.',
      'Avisar a tia do golpe e sugerir que ligue para o número antigo da irmã.',
      'Pedir à tia o código do WhatsApp dela para conferir.',
    ],
    evidence: 'Joana ligou para o número antigo. A irmã não tinha trocado de celular. Era golpe.',
    cue: 'Proteja também quem pode cair no mesmo pedido.',
    forecast: [
      'Um número novo com a foto da irmã pede um Pix. Como Joana confirma quem é?',
      'Responder no número novo',
      'Ligar para o número antigo',
    ],
    pred: 'Ligar para o número antigo',
    detail:
      'A foto pode ser copiada de uma rede social. Confirme por um contato que você já tinha.',
  },
  {
    // Três meses: 29,90 + 2 × 119,90 = 29,90 + 239,80 = 269,70.
    g: 27,
    r: 3,
    antes:
      'Um editor custa R$ 10 no primeiro mês e R$ 40 nos dois seguintes. Um perfil pede o código de acesso para liberar a promoção.',
    q: 'Uma academia cobra R$ 29,90 no primeiro mês e R$ 119,90 nos seguintes, com fidelidade de três meses. Um perfil pede o código que chegou ao celular de Luana para liberar o desconto.',
    items: [
      'Mandar o código é preciso para comparar os preços.',
      'Os três meses custam R$ 269,70.',
      'Luana deve conferir a oferta no canal oficial da academia.',
    ],
    h: 'O anúncio não prova quem está do outro lado. Some todos os meses da fidelidade.',
    ask: 'Qual atitude protege os dados de Luana?',
    proof: [
      'Mandar só os três primeiros números do código.',
      'Entrar pelo link do perfil para confirmar o cadastro.',
      'Recusar o pedido e abrir o aplicativo da academia por conta própria.',
    ],
  },
  {
    // 5% de 200 = 10; 5% de 600 = 30.
    g: 28,
    r: 1,
    antes: 'Uma equipe quer testar se o desconto muda quando o preço muda.',
    q: 'Camila quer testar se o cashback de 5% do cartão dela devolve mais reais em compras maiores.',
    facts: [
      'Numa compra maior, os 5% voltam em mais reais.',
      'Comparei compras de R$ 200 e R$ 600 com 5%.',
      'O cashback foi de R$ 10 e de R$ 30.',
    ],
  },
  {
    // 8% de 2.500 = 200; 8% de 2.000 = 160. No teste A, o desconto cai 200 − 160 = 40.
    g: 28,
    r: 2,
    antes: 'Escolha o teste que isola a variável pedida. A partida é R$ 100 com 10% de desconto.',
    q: 'Escolha o teste que muda uma coisa só. A partida é uma geladeira de R$ 2.500 com 8% de desconto à vista.',
    cards: [
      ['Teste B', 'R$ 2.500 com 12%'],
      ['Teste A', 'R$ 2.000 com 8%'],
    ],
    rows: ['Qual muda só o preço da geladeira?', 'Qual muda só o percentual de desconto?'],
    ask: 'No teste A, o que aconteceu com o desconto em reais?',
    proof: ['Caiu R$ 40.', 'Ficou em R$ 200.', 'Subiu R$ 40.'],
    evidence: 'O preço passou de R$ 2.500 para R$ 2.000. O desconto continuou em 8%.',
    cue: 'O percentual é o mesmo. Mudou a base sobre a qual ele é calculado?',
    forecast: [
      'Com 8% mantidos, se o preço cair de R$ 2.500 para R$ 2.000, o desconto em reais…',
      'Fica igual',
      'Diminui',
    ],
    pred: 'Diminui',
    detail: 'Com a base menor, o desconto vai de R$ 200 para R$ 160.',
  },
  {
    // 25% de 480 = 120 de economia; 480 − 120 = 360 a pagar. A economia confere com 480 − 360 = 120.
    g: 28,
    r: 3,
    antes:
      'A questão pede a economia em reais. O ingresso de R$ 160 recebe desconto de 25%. Uma resposta aponta R$ 120.',
    q: 'A pergunta pede quanto Josué economiza. A passagem de ônibus de R$ 480 tem 25% de desconto. Uma resposta diz R$ 360.',
    items: [
      'O desconto vale R$ 120.',
      'R$ 360 é o preço depois do desconto.',
      'R$ 360 responde à pergunta sobre a economia.',
    ],
    h: 'Releia o que a pergunta pede antes de escolher o número.',
    ask: 'Que conta confirma a economia?',
    proof: ['360 dividido por 480.', '480 menos 360.', '480 mais 120.'],
  },
  {
    g: 29,
    r: 1,
    antes: 'Três relatos chegam à redação. Separe os campos de supervisão.',
    q: 'Marcos anotou três problemas para saber a que órgão recorrer. Separe os campos de supervisão.',
    facts: [
      'A conta-salário cobrou uma tarifa que o banco não informou.',
      'Uma corretora ofereceu ações de uma empresa sem registro da oferta.',
      'A seguradora negou o seguro do carro sem explicar o motivo.',
    ],
  },
  {
    g: 29,
    r: 2,
    antes: 'O tema agora é previdência complementar. Observe se o plano é aberto ou fechado.',
    q: 'No emprego novo, Raimundo pode entrar no fundo de pensão da empresa ou contratar um PGBL no banco. Veja se cada plano é aberto ou fechado.',
    cards: [
      ['Previc', 'Planos fechados'],
      ['Susep', 'Planos abertos'],
    ],
    rows: [
      'Fundo de pensão só para empregados da empresa.',
      'PGBL vendido pelo banco a qualquer cliente.',
    ],
    ask: 'Um site diz que a Susep fiscaliza o fundo de pensão da empresa de Raimundo. Como corrigir?',
    proof: [
      'Trocar os dois nomes por CVM.',
      'Manter a Susep, porque todo plano é aberto.',
      'Citar a Previc e dizer que o plano é fechado.',
    ],
    evidence: 'Os dois são planos de previdência complementar, de segmentos diferentes.',
    cue: 'Quem pode entrar em cada plano? Isso define o segmento.',
    forecast: [
      'Para saber se o plano é com a Previc ou com a Susep, o que Raimundo deve ver?',
      'Se é aberto ou fechado',
      'O valor da contribuição',
    ],
    pred: 'Se é aberto ou fechado',
    detail: 'A Previc supervisiona os planos fechados, e a Susep, os abertos.',
  },
  {
    g: 29,
    r: 3,
    antes:
      'A redação investiga uma oferta de ações e o funcionamento de um banco. O texto atribui os dois assuntos à CVM.',
    q: 'Um vídeo sobre a oferta de ações de uma varejista e sobre a quebra de um banco digital diz que a CVM cuida dos dois assuntos.',
    items: [
      'A oferta de ações é assunto da CVM.',
      'Toda instituição financeira responde só à CVM.',
      'A supervisão do banco digital é do Banco Central.',
    ],
    h: 'Que atividade aparece em cada assunto? Ela indica o órgão.',
    ask: 'E se o vídeo falasse de um seguro de vida?',
    proof: ['Procurar a Susep.', 'Olhar o Ibovespa.', 'Recorrer ao FGC como fiscal.'],
  },
  {
    g: 30,
    r: 1,
    antes: 'Uma tabela usa três siglas. Encontre a função de cada uma.',
    q: 'O contrato do financiamento de Silvana e o extrato da aplicação dela citam três siglas. Encontre a função de cada uma.',
    facts: [
      'Corrige o saldo devedor do financiamento da casa.',
      'Base do CDB que paga 102% desse indicador.',
      'Mede a inflação ao consumidor e é divulgado pelo IBGE.',
    ],
  },
  {
    // 90% de 12% = 0,9 × 12 = 10,8%.
    g: 30,
    r: 2,
    antes: 'Duas cláusulas citam referências diferentes.',
    q: 'Josué compara duas aplicações para a reserva. Cada cláusula cita uma referência diferente.',
    cards: [
      ['Cláusula A', '90% do CDI'],
      ['Cláusula B', 'IPCA mais 5% ao ano'],
    ],
    rows: [
      'Qual traz um índice de inflação na regra?',
      'Qual segue a taxa dos empréstimos entre bancos?',
    ],
    ask: 'No modelo, o CDI do período é 12%. Quanto rende a cláusula A?',
    proof: ['12%.', '10,8%.', '90%.'],
    evidence: 'A cláusula A paga uma fração do CDI, não o CDI inteiro.',
    cue: 'Escreva 90% como número decimal antes de multiplicar.',
    forecast: [
      'No modelo, 90% de um CDI positivo dão uma taxa…',
      'Maior que o CDI',
      'Menor que o CDI',
    ],
    pred: 'Menor que o CDI',
    detail: 'Multiplicar uma taxa positiva por 0,9 diminui o valor.',
  },
  {
    g: 30,
    r: 3,
    antes: 'O contrato usa TR mais uma parcela adicional. O jornal publicou o IPCA no lugar da TR.',
    q: 'O financiamento de Silvana é corrigido pela TR, mais juros de 8% ao ano. Um site calculou a parcela com o IPCA no lugar da TR.',
    items: [
      'A TR do contrato é a Taxa Referencial.',
      'TR e IPCA são dois nomes do mesmo indicador.',
      'Trocar o índice muda a conta da parcela.',
    ],
    h: 'Leia no contrato qual índice foi combinado antes de procurar o número.',
    ask: 'O que Silvana deve conferir para refazer a conta?',
    proof: [
      'Só o IPCA do mês.',
      'Só a cotação do dólar.',
      'A TR do período e os juros do contrato.',
    ],
  },
  {
    g: 31,
    r: 1,
    antes: 'Um único depósito na poupança em 8 de abril continua na conta por um mês.',
    q: 'Kátia pôs a primeira parte da reserva na poupança em 15 de julho e deixou o valor lá por um mês.',
    facts: [
      'O dinheiro entrou na caderneta em 15 de julho.',
      'O primeiro rendimento é creditado em 15 de agosto.',
      'Kátia pode sacar antes de agosto, se precisar.',
    ],
  },
  {
    g: 31,
    r: 2,
    antes: 'Compare dois saques integrais desse depósito, sem movimentações anteriores.',
    q: 'Kátia pensa em sacar todo o depósito de 15 de julho em uma de duas datas. Não houve outras movimentações.',
    cards: [
      ['Dia 16', 'Depois do crédito de 15 de agosto'],
      ['Dia 12', 'Antes do aniversário'],
    ],
    rows: [
      'Qual perde o rendimento do ciclo de julho a agosto?',
      'Qual mantém o rendimento já creditado em agosto?',
    ],
    ask: 'A poupança de Kátia permite saque a qualquer hora. Então o rendimento entra todo dia?',
    proof: [
      'Não. O rendimento entra no aniversário.',
      'Sim, cada dia tem um crédito.',
      'Sim, se ela sacar tudo.',
    ],
    evidence: 'Nos dois dias, o saldo podia ser sacado.',
    cue: 'Separe poder sacar de ter completado o ciclo.',
    forecast: [
      'O depósito de 15 de julho sai inteiro em 12 de agosto. O primeiro ciclo terminou?',
      'Ainda não',
      'Já terminou',
    ],
    pred: 'Ainda não',
    detail: 'O aniversário de 15 de agosto ainda não tinha chegado.',
  },
  {
    // Depósito em 12/9: o primeiro crédito é em 12/10. O saque em 11/10 vem um dia antes.
    g: 31,
    r: 3,
    antes:
      'Um único depósito na poupança entrou em 12 de abril e foi retirado por inteiro em 11 de maio.',
    q: 'Fábio pôs na poupança, em 12 de setembro, o que sobrou do salário. Ele sacou tudo em 11 de outubro.',
    items: [
      'O saque garante o rendimento do mês inteiro.',
      'Fábio pôde sacar o dinheiro.',
      'O primeiro aniversário do depósito ainda não tinha chegado.',
    ],
    h: 'Em que dia o depósito completa o primeiro mês? Compare com o dia do saque.',
    ask: 'Para receber o primeiro rendimento, até que dia Fábio deveria ter esperado?',
    proof: ['30 de setembro.', '12 de outubro.', '11 de outubro.'],
  },
  {
    g: 32,
    r: 1,
    antes: 'Três títulos do Tesouro têm regras distintas até o vencimento. Relacione as pistas.',
    q: 'Débora guarda a reserva e a aposentadoria em três títulos do Tesouro. Relacione as pistas do extrato dela.',
    facts: [
      'O rendimento acompanha a taxa básica de juros.',
      'Rende 13% ao ano, escritos no dia da compra.',
      'Paga a inflação do período mais 5,8% ao ano.',
    ],
  },
  {
    // Cotação de 2.850 hoje. Nova cotação de 2.940: perda de 3.000 − 2.940 = 60.
    g: 32,
    r: 2,
    antes:
      'Uma ficha descreve a regra do título IPCA+. A outra mostra o preço de saída antecipada.',
    q: 'André pôs R$ 3.000 num Tesouro IPCA+ pensando na aposentadoria e agora quer trocar de carro. Compare a regra do título com o preço de venda de hoje.',
    cards: [
      ['Contrato', 'IPCA mais 5,8% ao ano'],
      ['Cotação', 'R$ 2.850 hoje'],
    ],
    rows: [
      'Que regra vale se André ficar até o vencimento?',
      'Quanto ele recebe vendendo hoje, sem custos?',
    ],
    ask: 'A cotação subiu para R$ 2.940. Sem custos, de quanto seria a perda de vender hoje?',
    proof: ['R$ 150.', 'R$ 0.', 'R$ 60.'],
    evidence: 'Hoje a venda pagaria R$ 2.850. O título custou R$ 3.000.',
    cue: 'A cotação melhorou. Compare o preço novo com o que André pagou.',
    forecast: [
      'O título custou R$ 3.000 e a cotação de hoje é R$ 2.850. Quanto André recebe vendendo hoje, sem custos?',
      'R$ 2.850',
      'R$ 3.000',
    ],
    pred: 'R$ 2.850',
    detail: 'Antes do vencimento, a venda segue o preço do dia.',
  },
  {
    g: 32,
    r: 3,
    antes:
      'Uma carteira didática contém Tesouro Selic, Prefixado e IPCA+. A equipe precisa explicar as regras até o vencimento.',
    q: 'O extrato de Débora tem Tesouro Selic, Prefixado e IPCA+. Ela quer entender o que vale se vender algum antes do vencimento.',
    items: [
      'O Prefixado tem a taxa definida na compra.',
      'O IPCA+ junta inflação e uma taxa fixa.',
      'O Tesouro Selic paga o mesmo preço de venda em qualquer dia.',
    ],
    h: 'Separe a regra de cada título do preço que ele tem no dia da venda.',
    ask: 'Se Débora vender antes do vencimento, o que ela deve consultar?',
    proof: [
      'O preço de venda do dia e as condições do resgate.',
      'Só o valor investido no começo.',
      'A taxa contratada, usada como preço de venda.',
    ],
  },
]
