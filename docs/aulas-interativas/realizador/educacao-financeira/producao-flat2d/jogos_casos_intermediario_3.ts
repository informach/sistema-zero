// Casos próprios do intermediário de finanças do Realizador, jogos 25 a 36 (revisão de 22/12/2026, aplicados
// por jogos_dicas_intermediario_20261222.ts). Cada rodada aqui repetia o intermediário do Visionário de antes da
// revisão (e o do Arquiteto). Situações de adulto, mesma mecânica, mesmo accepted e a alternativa certa na mesma
// posição; nos relatórios, o mesmo padrão de verdadeiras e falsas. Cada conta está conferida no comentário.
import type { Caso, Fontes, Palavra } from './jogos_casos_intermediario_tipos'

export const CASOS_I3: Caso[] = [
  {
    // 3.240 − 60 = 3.180, o preço novo da cesta: poder de compra igual (T). Bruto 3.240 − 3.000 = 240 (T).
    // "Real líquido 8%" é a taxa bruta (F). Tarifa de 90: 3.150 ÷ 3.180 − 1 ≈ −0,94%.
    g: 25,
    r: 3,
    antes: 'R$ 100 viraram R$ 112 antes de uma tarifa de R$ 6. A cesta de R$ 100 passou a R$ 106.',
    q: 'A reserva de emergência de Márcia passou de R$ 3.000 para R$ 3.240 no ano, antes de uma tarifa de R$ 60. As compras do mês, que custavam R$ 3.000, passaram a R$ 3.180.',
    items: [
      'O ganho bruto foi de R$ 240.',
      'O ganho real líquido foi de 8%.',
      'Depois da tarifa, o saldo paga exatamente as compras do mês.',
    ],
    h: 'Desconte a tarifa do saldo e compare o que sobra com o preço novo das compras.',
    ask: 'Se a tarifa subir para R$ 90, o saldo ainda paga as compras do mês inteiras?',
    proof: [
      'Não. A perda é de exatamente 1%.',
      'Não. A perda real fica perto de 0,94%.',
      'Sim. Há R$ 30 de ganho real.',
    ],
    cue: 'Com a tarifa nova, quanto sobra da reserva? Compare esse valor com o preço atual das compras.',
  },
  {
    // 4.000 × 1,10 = 4.400 (T); × 1,10 = 4.840. 4.840 × 0,8 = 3.872 ≠ 4.000 (F). 1,10² = 1,21 (T).
    // Um mês de atraso: 4.840 ÷ 1,331 ≈ 3.636,36.
    g: 26,
    r: 3,
    antes: 'R$ 200 hoje equivalem a R$ 242 em dois meses a juros compostos de 10% ao mês.',
    q: 'Otávio vai receber R$ 4.840 por um serviço daqui a dois meses. Com juros compostos de 10% ao mês, esse valor equivale a R$ 4.000 hoje.',
    items: [
      'Basta tirar 20% de R$ 4.840 para voltar a hoje.',
      'Daqui a um mês, os R$ 4.000 equivalem a R$ 4.400.',
      'Voltar os dois meses de uma vez é dividir por 1,21.',
    ],
    h: 'Escreva o valor de cada mês, de hoje até o pagamento. Voltar no tempo desfaz cada passo.',
    ask: 'Se o pagamento atrasar mais um mês, mantidos o valor e a taxa, quanto ele equivale hoje?',
    proof: ['Cerca de R$ 3.636,36.', 'R$ 4.000.', 'R$ 4.400.'],
    cue: 'O atraso muda o número de meses até o pagamento. Quantos fatores é preciso desfazer agora?',
  },
  {
    g: 27,
    r: 1,
    antes:
      'Uma oferta de R$ 40 exige frete, mensalidade e um código do celular. Separe os alertas.',
    q: 'A operadora anuncia internet por R$ 99, mas o contrato traz instalação, um pacote obrigatório e um pedido por telefone. Separe os alertas.',
    facts: [
      'Taxa de instalação de R$ 150, cobrada uma vez.',
      'Pacote de canais obrigatório de R$ 29,90 por mês.',
      'Uma ligação pede o código de segurança do aplicativo do banco.',
    ],
  },
  {
    g: 27,
    r: 2,
    antes: 'O mesmo preço de R$ 8 aparece em dois contratos. Como entra no total?',
    q: 'O mesmo valor de R$ 49,90 aparece em dois contratos de academia. Como ele entra no total?',
    rows: [
      'Taxa de adesão cobrada uma vez, no primeiro boleto.',
      'Valor debitado no cartão a cada mês, por doze meses.',
    ],
    ask: 'Para cancelar o plano, uma mensagem pede o código que chegou por SMS. Como agir?',
    proof: [
      'Responder à mensagem com o código para agilizar.',
      'Ignorar a mensagem e cancelar pelo aplicativo ou canal oficial da academia.',
      'Mandar o código e trocar a senha logo depois.',
    ],
    cue: 'Um código de verificação protege a sua conta. Por qual caminho a própria empresa recebe pedidos de cancelamento?',
  },
  {
    // A = 49 + 6 × 39 = 49 + 234 = 283 (T). B = 270: B custa 13 a menos (T). Etiqueta de R$ 39 não decide (F).
    // Cancelar depois da 4ª: 49 + 4 × 39 = 205. 270 − 205 = 65: A economiza R$ 65.
    g: 27,
    r: 3,
    antes:
      'A custa R$ 40, mais R$ 8 de entrega e três mensalidades obrigatórias de R$ 6. B custa R$ 62 no total.',
    q: 'O plano de celular A custa R$ 49 de chip e ativação, mais seis mensalidades obrigatórias de R$ 39. O plano B custa R$ 270 pelos mesmos seis meses.',
    items: [
      'A sai mais barato porque o anúncio mostra R$ 39.',
      'A soma R$ 283 nos seis meses.',
      'B custa R$ 13 a menos.',
    ],
    h: 'Separe o que é pago uma vez do que se repete. Quantas mensalidades entram no total de A?',
    ask: 'A passa a permitir cancelar sem multa depois da quarta mensalidade. Qual é o custo mínimo de A em relação a B?',
    proof: ['A custa R$ 13 a mais.', 'B economiza R$ 26.', 'A economiza R$ 65.'],
    cue: 'Com a regra nova, quantas mensalidades A cobra no mínimo? Refaça o total antes de comparar com B.',
  },
  {
    // Juros = 2.650 − 2.500 = 150 (T); resposta em reais (T); 2.650 é o saldo, não os juros (F).
    // Corrigido: 2.620 − 2.500 = 120; 120 ÷ 2.500 = 4,8%.
    g: 28,
    r: 3,
    antes:
      'A questão pede os juros. No rascunho, o capital é R$ 300 e o saldo final é R$ 336, sem aportes nem saques.',
    q: 'O campo da planilha de Priscila pede os juros recebidos, em reais. A aplicação começou com R$ 2.500 e terminou o ano com R$ 2.650, sem depósitos nem saques.',
    items: [
      'O campo deve ser preenchido em reais.',
      'Os juros são R$ 150.',
      'O valor a preencher é R$ 2.650.',
    ],
    h: 'Separe o dinheiro que já era de Priscila do que a aplicação acrescentou.',
    ask: 'O extrato corrigido mostra saldo final de R$ 2.620. O que preencher, se o campo continua pedindo os juros em reais?',
    proof: ['R$ 2.620.', 'R$ 120.', '4,8%.'],
    cue: 'Leia de novo a grandeza e a unidade do campo. Qual parte do saldo corrigido é ganho?',
  },
  {
    g: 29,
    r: 1,
    antes: 'Reconstrua o painel de supervisão financeira. Observe o setor de cada caso.',
    q: 'Rosângela anota quem supervisiona cada reclamação que ouviu no trabalho.',
    facts: [
      'A financeira do crediário mudou os juros sem avisar.',
      'A gestora de um fundo atrasou o informe aos cotistas.',
      'O seguro do carro negou o conserto do para-brisa.',
    ],
  },
  {
    g: 29,
    r: 2,
    antes:
      'O painel já mostra a Previc na previdência complementar fechada. Complete os dois outros campos.',
    q: 'A planilha de Rosângela já mostra a Previc no fundo de pensão da empresa. Complete os outros dois campos.',
    rows: [
      'Fiscalizar a cooperativa de crédito onde ela tem conta.',
      'Supervisionar a oferta de debêntures de uma empresa na bolsa.',
    ],
    ask: 'O seguro de vida do empréstimo consignado negou um pedido. Que órgão cuida desse campo?',
    proof: ['Previc.', 'Banco Central.', 'Susep.'],
    cue: 'O produto envolvido é um empréstimo ou uma apólice? Siga o produto até o órgão do campo.',
  },
  {
    // Susep · seguros privados (T). Financeiras são do Banco Central, não da CVM (F). Previc · fundo de pensão (T).
    g: 29,
    r: 3,
    antes:
      'Um guia atribuiu seguros privados à Susep, previdência complementar fechada à Previc e bancos comerciais à CVM.',
    q: 'Na apostila do RH, os seguros privados aparecem com a Susep, o fundo de pensão da empresa com a Previc e as financeiras com a CVM.',
    items: [
      'A linha da Susep está correta.',
      'A linha das financeiras está correta.',
      'A linha da Previc está correta.',
    ],
    h: 'Compare o setor de cada linha com o campo de cada órgão. Crédito e valores mobiliários ficam com o mesmo supervisor?',
    ask: 'Uma linha nova trata das informações que uma companhia aberta divulga aos acionistas. Qual órgão cabe nela?',
    proof: ['CVM.', 'Previc.', 'Susep.'],
    cue: 'Pense no que o acionista tem nas mãos e procure no caderno o órgão desse mercado.',
  },
  {
    g: 30,
    r: 1,
    antes: 'O contrato usa três siglas. Ligue cada uma à sua função.',
    q: 'As propostas de financiamento e de aplicação que Nelson recebeu usam três siglas. Ligue cada uma à função.',
    facts: [
      'Base da remuneração do CDB, acumulada dia a dia entre instituições.',
      'Inflação oficial de preços ao consumidor, divulgada pelo IBGE.',
      'Taxa que corrige o saldo do FGTS e entra na conta da poupança.',
    ],
  },
  {
    g: 30,
    r: 2,
    antes: 'Dois informes trazem 6% no ano. Qual referência cada um descreve?',
    q: 'Dois boletins mostram 5,2% em doze meses. Que referência cada um descreve?',
    rows: [
      'Taxa média dos empréstimos de um dia entre bancos, acumulada no período.',
      'Variação dos preços de uma cesta de consumo das famílias, medida pelo IBGE.',
    ],
    ask: 'O mesmo número faz o CDB empatar com a inflação em qualquer período?',
    proof: [
      'Sim, os dois medem preços.',
      'Não, um mede juros e o outro mede preços.',
      'Sim, basta ver o número de um ano.',
    ],
    cue: 'Pergunte o que cada série acompanha. Um ano igual não garante o ano seguinte.',
  },
  {
    // IPCA = inflação oficial (T). CDI ≠ TR (F). TR = Taxa Referencial (T).
    g: 30,
    r: 3,
    antes: 'Uma ficha chama o IPCA de indicador de inflação e diz que CDI e TR são a mesma taxa.',
    q: 'No resumo que Nelson fez para o trabalho, o IPCA aparece como inflação oficial, e CDI e TR aparecem como sinônimos.',
    items: [
      'O IPCA está bem descrito.',
      'Trocar CDI por TR não muda nenhuma conta.',
      'TR é a sigla de Taxa Referencial.',
    ],
    h: 'Qual sigla acompanha os juros entre bancos e qual entra na regra da poupança e do FGTS?',
    ask: 'A proposta de aplicação passa a pagar IPCA mais 5,5% ao ano. Que dado falta para calcular o ganho nominal no prazo?',
    proof: ['A TR de hoje.', 'O CDI do mês passado.', 'O IPCA acumulado no prazo da aplicação.'],
    cue: 'O contrato diz qual índice usar. Falta o valor dele em que período?',
  },
  {
    g: 31,
    r: 1,
    antes: 'Um depósito faz aniversário no dia 12. O extrato mostra três informações distintas.',
    q: 'O depósito de Sérgio na poupança faz aniversário no dia 15. O extrato traz três informações.',
    facts: [
      'O aplicativo libera o resgate hoje, dia 11.',
      'Entrou o rendimento referente ao mês anterior.',
      'Faltam quatro dias para fechar o ciclo atual.',
    ],
  },
  {
    g: 31,
    r: 2,
    antes: 'O saldo continua disponível. Qual informação cada comprovante confirma?',
    q: 'O saldo de Sérgio segue disponível. O que cada comprovante confirma?',
    rows: [
      'Dia 13, o caixa eletrônico libera a retirada.',
      'Dia 15, aparece a remuneração no extrato.',
    ],
    ask: 'Sacar R$ 2.000 de R$ 5.000 no dia 13 afeta qual parte no ciclo em curso?',
    proof: [
      'Os R$ 2.000 que saíram antes de fechar o ciclo.',
      'Os R$ 3.000 que ficaram até o dia 15.',
      'Só os depósitos do mês seguinte.',
    ],
    cue: 'O que saiu no dia 13 completou o ciclo junto com o que ficou?',
  },
  {
    // Sem crédito no dia 14 é o esperado: o ciclo fecha no dia 15 (a frase do erro é F). Ele sacou: havia acesso (T).
    // O saque, no dia 14, veio antes do crédito do dia 15 (T).
    g: 31,
    r: 3,
    antes:
      'Um saque ocorreu no dia 9, antes do aniversário do depósito no dia 10. Nenhum rendimento do ciclo foi lançado no dia 9.',
    q: 'Sérgio sacou R$ 2.000 no dia 14, um dia antes do aniversário do depósito. Nenhum rendimento do ciclo apareceu no dia 14.',
    items: [
      'Não ter rendimento no dia 14 prova um erro do banco.',
      'Sérgio tinha acesso ao dinheiro.',
      'O saque aconteceu antes do crédito do ciclo.',
    ],
    h: 'Ponha o saque e o aniversário numa linha do tempo. O ciclo já tinha fechado no dia 14?',
    ask: 'No dia 15, o extrato mostra rendimento sobre o saldo restante. Isso prova que os R$ 2.000 sacados também renderam no ciclo?',
    proof: [
      'Sim, todo saque rende proporcionalmente.',
      'Não. Falta saber qual saldo serviu de base para o crédito.',
      'Sim, o valor inteiro do depósito rendeu.',
    ],
    cue: 'Lançamento tem data; cálculo tem base. São a mesma informação?',
  },
  {
    g: 32,
    r: 1,
    antes: 'As fichas perderam o nome. Identifique a regra de cada título público.',
    q: 'Alice imprimiu três fichas do Tesouro para comparar, mas os nomes sumiram. Identifique a regra de cada título.',
    facts: [
      'Trava 12,4% ao ano no dia da compra.',
      'Acompanha a taxa básica de juros dia a dia.',
      'Soma a inflação oficial a uma taxa real definida na compra.',
    ],
  },
  {
    g: 32,
    r: 2,
    antes: 'Suponha títulos sem cupons, mantidos até o vencimento e sem custos.',
    q: 'Alice supõe títulos sem juros semestrais, levados até o vencimento e sem custos.',
    rows: [
      'O valor de resgate no vencimento já é conhecido na compra.',
      'O rendimento sobe ou desce com a taxa básica.',
    ],
    ask: 'E se Alice precisar vender o Prefixado três anos antes do vencimento?',
    proof: [
      'Recebe a taxa contratada de qualquer jeito.',
      'O título passa a seguir a Selic.',
      'O preço de mercado do dia pode dar ganho ou perda.',
    ],
    cue: 'O valor combinado vale para quem espera a data final. Antes dela, quem decide o preço?',
  },
  {
    // X prefixado (T). Z tem parte ligada ao IPCA (T). Y segue a Selic: o valor final não é conhecido hoje (F).
    // 1,02 × 1,07 = 1,0914 → 9,14%. A diferença 7 − 2 = 5% é o erro de subtrair.
    g: 32,
    r: 3,
    antes:
      'A ficha X diz 9% ao ano. Y acompanha a Selic. Z combina IPCA e taxa fixa. Considere os títulos até o vencimento.',
    q: 'A ficha X trava 12% ao ano. Y acompanha a Selic. Z soma o IPCA a uma taxa real. Alice levará todos até o vencimento.',
    items: [
      'A taxa nominal de X ficou fixada na compra.',
      'Z tem uma parte que depende da inflação.',
      'Y garante hoje quantos reais Alice terá no fim.',
    ],
    h: 'Separe a taxa que já ficou combinada das referências que ainda vão variar.',
    ask: 'Em Z, o IPCA do ano foi 2% e a taxa real, 7%. Qual é o ganho nominal bruto pelo produto dos fatores?',
    proof: ['9,14%.', '9% exatos.', '5%.'],
    cue: 'A soma das taxas esquece um pedaço. Faça a conta com fatores e só no fim volte para porcentagem.',
  },
  {
    g: 33,
    r: 1,
    antes:
      'Uma família simulada organizou a renda futura. Relacione os documentos às fases e aos produtos.',
    q: 'Lúcia planeja a renda da família com dois títulos do Tesouro. Relacione os documentos às fases e aos produtos.',
    facts: [
      'Renda mensal que acaba no 60º pagamento.',
      'Créditos mensais até completar 240.',
      'Os aportes que Lúcia faz antes de qualquer renda começar.',
    ],
  },
  {
    // 240 − 24 = 216. O erro 60 − 24 = 36 usa a série curta.
    g: 33,
    r: 2,
    antes: 'As séries começam juntas. Relacione a duração ao título.',
    q: 'As duas rendas de Lúcia começam no mesmo mês. Relacione a duração ao título.',
    rows: ['O 61º mês já não tem crédito.', 'Ainda há crédito no mês 200.'],
    ask: 'Depois de 24 pagamentos de cada título, quantos restam no RendA+?',
    proof: ['36 pagamentos.', '216 pagamentos.', '240 pagamentos.'],
    cue: 'Comece pelo total da série longa e tire o que já foi pago.',
  },
  {
    // 60 − 54 = 6 (T); 240 − 54 = 186 (T); acabam em meses diferentes (F).
    // 90 meses: o Educa+ acabou (0) e o RendA+ tem 240 − 90 = 150. O erro 300 − 90 = 210 esquece o fim do Educa+.
    g: 33,
    r: 3,
    antes:
      'Duas séries de renda começaram no mesmo mês. Já foram feitos 48 pagamentos de cada uma. Educa+ prevê 60 e RendA+ prevê 240.',
    q: 'As rendas do Educa+ e do RendA+ de Lúcia começaram no mesmo mês. Já saíram 54 pagamentos de cada uma. O Educa+ prevê 60 e o RendA+, 240.',
    items: ['Restam 6 no Educa+.', 'Restam 186 no RendA+.', 'As duas rendas acabam no mesmo mês.'],
    h: 'Trate cada título com o seu próprio total e desconte o que já saiu.',
    ask: 'Passaram 90 meses desde o primeiro pagamento. Quantas parcelas ainda faltam nos dois títulos, somadas?',
    proof: ['210.', '120.', '150.'],
    cue: 'O título curto ainda tem créditos depois de tantos meses? Some só o que de fato falta.',
  },
  {
    g: 34,
    r: 1,
    antes:
      'A ficha simulada do Tesouro Reserva informa manutenção das 2h às 3h. Classifique os pedidos.',
    q: 'A ficha de treino do Tesouro Reserva mostra manutenção das 4h às 4h50. Classifique os pedidos de Leandro.',
    facts: [
      'Pedido às 4h20, com o serviço parado.',
      'Pedido às 5h05 do mesmo dia.',
      'O terceiro pedido é de um Tesouro IPCA+.',
    ],
  },
  {
    g: 34,
    r: 2,
    antes: 'A janela fictícia do Reserva vai das 2h até antes das 3h. Onde cai cada horário?',
    q: 'Na ficha de treino, a pausa do Reserva vai das 4h até antes das 4h50. Onde cai cada horário?',
    rows: ['Pedido às 4h35.', 'Pedido às 4h55.'],
    ask: 'Essa pausa vale também para o Tesouro Prefixado, sem conferir nada?',
    proof: [
      'Não dá para saber sem consultar as condições desse título.',
      'Sim, todos os títulos param juntos.',
      'Sim, desde que o valor seja o mesmo.',
    ],
    cue: 'A ficha fala de um produto. O outro título tem as próprias condições?',
  },
  {
    // 4h40 está entre 4h e 4h50 (T). Acesso amplo não quer dizer serviço sem pausa (F). Conferir o crédito (T).
    // Pausa até 4h10 + 40 min de crédito = 4h50: dez minutos depois das 4h40.
    g: 34,
    r: 3,
    antes:
      'Uma tela de treino indica manutenção do Tesouro Reserva das 2h às 3h. Uma pessoa precisa do dinheiro às 2h30.',
    q: 'A tela de treino indica manutenção do Tesouro Reserva das 4h às 4h50. Leandro precisa do dinheiro na conta às 4h40.',
    items: [
      'O horário de Leandro cai dentro da pausa.',
      'Acesso amplo significa que o serviço nunca para.',
      'Vale confirmar o crédito antes de contar com o horário.',
    ],
    h: 'Compare 4h40 com o começo e o fim da pausa informada.',
    ask: 'A pausa termina às 4h10. O pedido é aceito na hora e o crédito leva 40 minutos. O dinheiro chega a tempo?',
    proof: [
      'Sim, o fim da pausa já põe o dinheiro na conta.',
      'Não, chega 10 minutos depois.',
      'Sim, chega 10 minutos antes.',
    ],
    cue: 'O fim da pausa é o começo da espera, não a chegada do dinheiro. Onde termina essa espera?',
  },
  {
    g: 35,
    r: 1,
    antes:
      'Identifique a relação financeira. O setor financiado não dá ao credor a propriedade do bem.',
    q: 'Márcia separa documentos do banco e do cartório. O setor financiado não torna quem aplica dono do bem.',
    facts: [
      'Letra que o banco emite com base nos financiamentos habitacionais que concedeu.',
      'Letra que o banco emite com base em empréstimos a cooperativas rurais.',
      'Matrícula do apartamento registrada no nome de Márcia.',
    ],
  },
  {
    g: 35,
    r: 2,
    antes: 'A instituição emite duas letras de crédito. Qual sigla cabe em cada contrato?',
    q: 'O banco de Márcia oferece duas letras isentas de imposto de renda para pessoa física. Que sigla cabe em cada uma?',
    rows: [
      'Os recursos financiam a construção de prédios residenciais.',
      'Os recursos financiam a compra de máquinas para a colheita.',
    ],
    ask: 'Ter a LCI dá a Márcia o direito de morar num dos apartamentos financiados?',
    proof: [
      'Sim, ela vira coproprietária.',
      'Sim, se a letra for grande.',
      'Não, ela tem um crédito a receber do banco.',
    ],
    cue: 'Para onde foi o dinheiro e o que Márcia tem nas mãos são perguntas diferentes.',
  },
  {
    // LCI não dá propriedade (F). Lastros imobiliário e agro (T). Mesmo emissor (T).
    g: 35,
    r: 3,
    antes:
      'Uma LCI tem lastro em crédito imobiliário. Uma LCA se relaciona ao agro. As duas foram emitidas pelo mesmo banco.',
    q: 'Márcia tem uma LCI, com lastro imobiliário, e uma LCA, ligada ao agro. As duas foram emitidas pelo mesmo banco médio.',
    items: [
      'Com a LCI, Márcia é dona de um imóvel.',
      'Os setores do lastro são diferentes.',
      'O mesmo banco deve pagar as duas letras.',
    ],
    h: 'Separe dois dados de cada letra: o setor do lastro e quem promete pagar.',
    ask: 'A LCA é trocada por outra de um banco grande, sem ligação com o primeiro. O que muda na análise?',
    proof: [
      'O risco de crédito passa a ficar dividido entre dois emissores.',
      'A LCI passa a ser um imóvel de Márcia.',
      'As duas letras deixam de ter risco.',
    ],
    cue: 'Pergunte quantas instituições prometem pagar Márcia antes e depois da troca.',
  },
  {
    g: 36,
    r: 1,
    antes: 'A última letra muda o contexto. Separe comprovantes de depósito e proteção.',
    q: 'Otávio guardou três papéis sobre onde aplicou o dinheiro da rescisão. Separe depósitos e proteção.',
    facts: [
      'Recibo emitido pela cooperativa de crédito dos servidores.',
      'Recibo de depósito emitido pelo banco onde ele recebe o salário.',
      'Fundo garantidor a consultar para o depósito da cooperativa.',
    ],
  },
  {
    g: 36,
    r: 2,
    antes: 'Um recibo veio de um banco e outro de uma cooperativa. Use as fichas do caso.',
    q: 'Um comprovante de Otávio veio de uma cooperativa e outro, de um banco. Use as fichas do caso.',
    rows: [
      'Depósito a prazo na cooperativa em que ele é cooperado.',
      'Recibo de depósito do banco, instituição associada ao FGC.',
    ],
    ask: 'Onde Otávio confere a proteção do RDC da cooperativa?',
    proof: [
      'Na lista de ações da bolsa.',
      'Nas regras do FGCoop.',
      'No regulamento de um fundo imobiliário.',
    ],
    cue: 'Primeiro descubra o tipo de instituição. Cooperativas e bancos usam o mesmo fundo garantidor?',
  },
  {
    // Taxa igual não é proteção igual (F). Cooperativa e banco (T). Cada mecanismo (T). Corrigido para banco: FGC.
    g: 36,
    r: 3,
    antes:
      'A cooperativa emitiu RDC. Um banco emitiu RDB. Os dois oferecem a mesma remuneração anunciada.',
    q: 'A cooperativa dos servidores emitiu um RDC e o banco do salário, um RDB. Os dois anunciam 102% do CDI para Otávio.',
    items: [
      'Taxa igual significa a mesma proteção.',
      'Os emissores são instituições de tipos diferentes.',
      'A proteção de cada um deve ser consultada no mecanismo certo.',
    ],
    h: 'Mesma taxa quer dizer mesmo emissor e mesma garantia?',
    ask: 'O primeiro comprovante estava errado: o papel é um RDB emitido por um banco, não pela cooperativa. Que mecanismo conferir, se o depósito for elegível?',
    proof: ['FGCoop.', 'Nenhum, porque a taxa é a mesma.', 'FGC.'],
    cue: 'A correção trocou o tipo de instituição. Siga essa instituição até o fundo garantidor dela.',
  },
]

// "Investigar o caso" do relatório nos jogos sem teste numérico. O primeiro bloco são as duas condições que a
// pessoa registra para responder à pergunta do relatório.
export const FONTES_I3: Fontes = {
  29: [
    'Atividade da linha nova',
    'Financeira',
    'Companhia aberta',
    'A financeira concede crédito ao público. Esse campo é do Banco Central.',
    'A companhia aberta tem ações negociadas e presta informações ao mercado de valores mobiliários, campo da CVM.',
    'Seguro de vida',
    'Fundo de pensão',
    'Seguradoras e seus produtos ficam com a Susep.',
    'Entidades fechadas de previdência complementar ficam com a Previc.',
  ],
  30: [
    'Indexador da proposta',
    '100% do CDI',
    'IPCA + 5,5%',
    'Precisa da taxa DI acumulada entre as datas da aplicação.',
    'Precisa da variação do IPCA no prazo, combinada com os 5,5% ao ano contratados.',
    'TR',
    'IPCA',
    'A Taxa Referencial corrige o FGTS e entra na regra da poupança.',
    'O IBGE calcula o IPCA a partir dos preços ao consumidor.',
  ],
  31: [
    'Dia do saque',
    'Dia 14',
    'Dia 16',
    'Os R$ 2.000 saíram antes do aniversário e não completaram o ciclo.',
    'Com o saque no dia 16, o depósito inteiro teria passado pelo aniversário do dia 15.',
    'Saque total',
    'Saque parcial',
    'Nada desse depósito ficaria para completar o ciclo.',
    'O saldo que ficou pode completar o ciclo. Confira a data e a base do crédito.',
  ],
  32: [
    'IPCA do ano',
    '2%',
    '5%',
    'Com a taxa real de 7%, o fator nominal é 1,02 × 1,07.',
    'Com os mesmos 7% reais, o fator nominal passa a 1,05 × 1,07.',
    'Parte contratada',
    'Parte variável',
    'A taxa real de 7% foi combinada na compra e não muda até o vencimento.',
    'A inflação do período só se conhece depois que o IBGE divulga o índice.',
  ],
  34: [
    'Tempo de crédito',
    'Imediato',
    '40 minutos',
    'Se o pedido for aceito às 4h10 e o crédito for imediato, o dinheiro chega antes das 4h40.',
    'Se o pedido for aceito às 4h10 e o crédito levar 40 minutos, o dinheiro chega às 4h50.',
    'Manutenção',
    'Liquidação',
    'Durante a pausa de treino, nenhum pedido é aceito.',
    'Com o serviço de volta, ainda pode haver espera entre o pedido e o crédito.',
  ],
  35: [
    'Emissor da LCA',
    'Mesmo banco médio',
    'Banco grande',
    'A LCI e a LCA dependem do pagamento da mesma instituição.',
    'A LCI segue no banco médio; a LCA passa a depender de outra instituição.',
    'Lastro',
    'Emissor',
    'Mostra o setor dos créditos ligados à letra.',
    'Mostra quem deve pagar o valor combinado.',
  ],
  36: [
    'Quem emitiu o papel',
    'Cooperativa',
    'Banco',
    'Para um RDC de cooperativa, confira a associação e a elegibilidade no FGCoop.',
    'Para um RDB de banco, confira a elegibilidade nas regras do FGC.',
    'Taxa',
    'Proteção',
    '102% do CDI ajuda a estimar o rendimento, não a cobertura.',
    'A cobertura depende do emissor, do produto e dos limites.',
  ],
}

// Caderno: a lâmpada das fichas em linhas (words[3]) que dava a resposta ou falava do caso antigo.
export const PALAVRAS_I3: Palavra[] = [
  [
    27,
    3,
    'Compare o gasto de todo o contrato. Uma cobrança leva A a R$ 54.',
    'Quem recebe um código de verificação é você, não o atendente. Qual canal da empresa você mesmo pode abrir para cancelar?',
  ],
  [
    29,
    3,
    'A CVM supervisiona o mercado de valores mobiliários. O Banco Central fiscaliza os bancos.',
    'Antes do nome do órgão, descubra o setor de cada pedido: crédito, valores mobiliários, seguro ou previdência fechada.',
  ],
  [
    32,
    3,
    'A parte ligada ao IPCA reage à inflação do período.',
    'Pense em duas datas: o vencimento e o dia em que Alice vende. A promessa da compra vale em qual delas?',
  ],
  [
    33,
    3,
    'A primeira série termina. A segunda completa 60 de 240.',
    'Cada título tem o seu total de créditos. Compare o total da série longa com o que já foi pago.',
  ],
  [
    34,
    3,
    'O fim da manutenção não comprova a hora do crédito. Horários fictícios.',
    'Cada título tem a sua página de condições. A ficha de treino fala de qual produto?',
  ],
]
