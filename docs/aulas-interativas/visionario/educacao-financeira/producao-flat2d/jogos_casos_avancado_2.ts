// Continuação de jogos_casos_avancado.ts: jogos 27 a 48 do avançado de finanças do Visionário.
import type { Caso } from './jogos_casos_tipos'

export const CASOS_A2: Caso[] = [
  {
    g: 27,
    r: 1,
    antes: 'Qual critério combina com cada bilhete?',
    q: 'Mari recebeu uma proposta de “renda extra” no celular. Que atitude combina com cada bilhete?',
    facts: [
      'O perfil pede a senha do aplicativo do banco.',
      'Ela abre o aplicativo oficial por conta própria.',
      'Ela tira print da conversa sem mostrar dados dela.',
    ],
  },
  {
    g: 27,
    r: 2,
    antes: 'Qual ação protege seu acesso à conta?',
    q: 'Que atitude protege o acesso de Mari à conta em cada momento?',
    rows: [
      'Chega por SMS um pedido do código de segurança.',
      'Mari procura o telefone na página oficial do banco.',
    ],
    ask: 'Uma mensagem promete lucro certo, pede segredo e um código. Como seguir com segurança?',
    proof: [
      'Mandar outro código pessoal para testar.',
      'Parar e conferir por um canal oficial, sem entregar o código.',
      'Enviar o código para não perder a oferta.',
    ],
    cue: 'Urgência e segredo combinam com uma oferta séria? O que nunca se entrega?',
  },
  {
    g: 27,
    r: 3,
    antes:
      'Uma mensagem oferece ganho garantido, pede segredo e um código de acesso. Traz o logotipo do banco.',
    q: 'Uma mensagem para Mari promete lucro garantido, pede segredo e um código de acesso. Ela traz o logotipo do banco.',
    items: [
      'O logotipo prova a origem.',
      'O pedido de segredo dificulta conferir.',
      'O código precisa ficar protegido.',
    ],
    h: 'Logotipos e dados pessoais podem ser copiados?',
    ask: 'A mensagem agora cita o nome completo de Mari. Como agir?',
    proof: [
      'Mandar só o código temporário.',
      'Abrir o link para confirmar a origem.',
      'Parar e consultar o banco por um canal independente.',
    ],
  },
  {
    g: 28,
    r: 1,
    antes: 'Qual critério combina com cada bilhete?',
    q: 'Três colegas estudam para a OLITEF de jeitos diferentes. Que critério combina com cada bilhete?',
    facts: [
      'Caio copia os passos de uma questão resolvida.',
      'Bia usa a mesma regra numa tabela nova.',
      'Theo refaz a conta pela operação inversa.',
    ],
  },
  {
    g: 28,
    r: 2,
    antes: 'Como distinguir quem repetiu uma conta de quem entendeu a relação?',
    q: 'Como separar quem repetiu uma conta de quem entendeu a relação?',
    rows: [
      'Decorou a questão de juros e repete a conta com os mesmos valores.',
      'Percebe que a questão do celular parcelado usa a mesma ideia de juros.',
    ],
    ask: 'Depois de acertar uma questão conhecida, como conferir se Caio entendeu?',
    proof: [
      'Resolver uma situação nova e explicar o critério.',
      'Medir só a velocidade.',
      'Repetir a letra da mesma questão.',
    ],
    cue: 'O que mostra mais: acertar de novo o mesmo caso ou usar a ideia em outro?',
  },
  {
    // 15% de 200 = 30.
    g: 28,
    r: 3,
    antes: 'Uma equipe aplicou 10% sobre R$ 80 e encontrou R$ 8. Repetiu a mesma conta sem erro.',
    q: 'Caio calculou 15% de R$ 200 e achou R$ 30. Depois repetiu a mesma conta, sem erro.',
    items: [
      'O cálculo está correto.',
      'Ele repetiu um exemplo conhecido.',
      'Isso prova domínio de qualquer porcentagem.',
    ],
    h: 'Que mudança obrigaria Caio a escolher o procedimento, em vez de repetir?',
    ask: 'Que desafio testa melhor se a ideia foi transferida?',
    proof: [
      'Repetir só a resposta.',
      'Achar o preço original depois de um desconto de 15% e explicar a base.',
      'Copiar a conta mais rápido.',
    ],
  },
  {
    g: 29,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Pedro abre a primeira conta de investimentos. Ligue cada bilhete à ficha.',
    facts: [
      'O Banco Central confere se o banco segue as normas.',
      'O gerente apresenta um CDB do banco.',
      'Pedro lê as condições e aceita a proposta.',
    ],
  },
  {
    g: 29,
    r: 2,
    antes: 'Qual situação trata de fiscalização e qual trata de atendimento?',
    q: 'Que situação trata de fiscalização e qual trata de atendimento?',
    rows: ['A CVM investiga uma corretora.', 'A corretora mostra a Pedro as taxas de um fundo.'],
    ask: 'Um órgão supervisiona e uma empresa oferece um produto. Eles fazem a mesma função?',
    proof: [
      'A CVM é um índice de inflação.',
      'Todo serviço financeiro tem o mesmo supervisor.',
      'Não. Supervisionar e oferecer são funções diferentes.',
    ],
    cue: 'Quem fiscaliza vende produtos? Pense no papel de cada participante.',
  },
  {
    g: 29,
    r: 3,
    antes:
      'Um banco comercial oferece um depósito. Uma autoridade verifica se a instituição segue as regras.',
    q: 'Uma corretora oferece um fundo a Pedro. A CVM verifica se a corretora segue as regras.',
    items: [
      'Um participante oferece o produto.',
      'Fiscalizar quer dizer recomendar a compra.',
      'Outro participante fiscaliza a conduta.',
    ],
    h: 'Qual é a função de cada participante?',
    ask: 'A CVM publica um alerta. Quem decide se o fundo serve ao objetivo de Pedro?',
    proof: [
      'Pedro, depois de investigar o alerta e as condições.',
      'A CVM, que escolhe por ele.',
      'O vendedor, sem consultar Pedro.',
    ],
  },
  {
    // 105% de 12% = 12,6%; 12,6% de 2.000 = 252. CDI de 8%: 8,4% de 2.000 = 168.
    g: 30,
    r: 3,
    antes:
      'Um anúncio usa 110% do CDI. Uma projeção didática supõe CDI de 10% no período e capital de R$ 1.000.',
    q: 'O anúncio do CDB fala em 105% do CDI. Nina supõe CDI de 12% no período e aplica R$ 2.000.',
    items: [
      'A taxa simulada é de 12,6%.',
      'O anúncio garante ganho de R$ 2.100.',
      'O ganho bruto simulado é R$ 252.',
    ],
    h: 'Primeiro transforme a referência em taxa. Depois aplique a taxa ao capital.',
    ask: 'Se o CDI for de 8%, qual será o ganho nessa aproximação?',
    proof: ['R$ 160.', 'R$ 2.168.', 'R$ 168.'],
  },
  {
    // 780 − 600 = 180; 150 de aporte: 30 de ganho. Com aporte de 180: ganho zero.
    g: 31,
    r: 3,
    antes: 'O saldo passou de R$ 100 para R$ 135. Houve aporte de R$ 30 e nenhuma saída.',
    q: 'A reserva de Theo passou de R$ 600 para R$ 780. Ele aportou R$ 150 e não sacou nada.',
    items: [
      'A aplicação rendeu R$ 180.',
      'R$ 150 vieram de dinheiro novo.',
      'O ganho do período foi de R$ 30.',
    ],
    h: 'Que parte da alta veio de fora?',
    ask: 'Se o aporte fosse de R$ 180 e o saldo final o mesmo, qual seria o ganho?',
    proof: ['R$ 180.', 'R$ 0.', 'R$ 30.'],
  },
  {
    g: 32,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Igor lê o extrato do Tesouro IPCA+ que comprou. Ligue cada bilhete à ficha.',
    facts: [
      'Corrige pelo IPCA e soma juros reais.',
      'Mostra quanto pagariam pelo título hoje.',
      'Faltam oito anos para o vencimento.',
    ],
  },
  {
    g: 32,
    r: 2,
    antes: 'Você precisará vender o título hoje. Qual dos dados indica o preço?',
    q: 'Igor vai precisar vender o título hoje. Que dado indica o preço?',
    rows: ['A ficha diz IPCA mais 6% ao ano.', 'Hoje o Tesouro recompra por R$ 1.940.'],
    ask: 'Um IPCA+ é vendido antes do vencimento. O nome garante um preço sempre crescente?',
    proof: [
      'O nome IPCA+ quer dizer participação numa empresa.',
      'Todo título público paga dividendos.',
      'Não. A venda antes do prazo pode ter oscilação de preço.',
    ],
    cue: 'O nome descreve a regra até o vencimento. E o preço de quem vende antes?',
  },
  {
    g: 32,
    r: 3,
    antes:
      'Um IPCA+ foi comprado por R$ 1.000. Hoje a recompra vale R$ 970, mesmo com inflação positiva.',
    q: 'Igor comprou um IPCA+ por R$ 2.000. Hoje a recompra vale R$ 1.940, mesmo com inflação positiva.',
    items: [
      'Vender agora daria perda bruta.',
      'A cotação pode oscilar.',
      'O nome do título impede a queda.',
    ],
    h: 'Separe a cotação do dia da regra do contrato.',
    ask: 'Se a cotação passar a R$ 2.060, o que mudou?',
    proof: [
      'Vender hoje passa a dar resultado bruto positivo.',
      'O preço nunca mais poderá cair.',
      'A taxa do contrato foi apagada.',
    ],
  },
  {
    g: 33,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Júlia lê a parcela mensal do título da faculdade. Ligue cada bilhete à ficha.',
    facts: [
      'Uma parte da parcela devolve o que a família aplicou.',
      'Outra parte é o que a aplicação ganhou.',
      'A parcela 60 é a última.',
    ],
  },
  {
    g: 33,
    r: 2,
    antes: 'Quanto da parcela devolve o dinheiro aplicado e quanto é rendimento?',
    q: 'Na parcela de Júlia, quanto devolve o dinheiro aplicado e quanto é rendimento?',
    rows: ['R$ 260 da parcela reduzem o capital aplicado.', 'R$ 40 da parcela são juros.'],
    ask: 'Uma parcela mensal devolve parte do investimento e traz rendimentos. Dá para chamar tudo de juro eterno?',
    proof: [
      'Os dois títulos pagam juros para sempre, sem devolver capital.',
      'Não. O fluxo devolve capital e tem duração prevista.',
      'O Educa+ garante vaga em qualquer faculdade.',
    ],
    cue: 'O fluxo tem data para acabar? O que volta em cada parcela?',
  },
  {
    // 300 − 268 = 32.
    g: 33,
    r: 3,
    antes:
      'Uma renda mensal de R$ 100 inclui R$ 75 de capital e R$ 25 de rendimento. Restam 12 parcelas iguais.',
    q: 'Uma parcela mensal de R$ 300 tem R$ 260 de capital e R$ 40 de rendimento. Faltam 24 parcelas iguais.',
    items: [
      'Parte do capital está voltando.',
      'O fluxo previsto tem data para acabar.',
      'O ganho mensal é R$ 300 para sempre.',
    ],
    h: 'Separe o capital devolvido do restante da parcela.',
    ask: 'A parcela seguinte passa a ter R$ 268 de capital, com o mesmo total de R$ 300. Qual é o rendimento?',
    proof: ['R$ 268.', 'R$ 300.', 'R$ 32.'],
  },
  {
    g: 34,
    r: 1,
    antes: 'Qual critério combina com cada bilhete?',
    q: 'Bia analisa a ficha de uma aplicação para a reserva de emergência. Que critério combina com cada bilhete?',
    facts: [
      'O anúncio diz 100% da Selic.',
      'O regulamento explica quando dá para resgatar.',
      'A ficha lista as taxas cobradas.',
    ],
  },
  {
    g: 34,
    r: 2,
    antes: 'Onde procurar a informação sobre quando o dinheiro estará disponível?',
    q: 'Onde Bia acha quando o dinheiro vai estar disponível?',
    rows: [
      'A proposta mostra o indexador da aplicação.',
      'As condições citam uma pausa de manutenção à noite.',
    ],
    ask: 'Uma oferta cita 100% da Selic e acesso amplo. Isso basta para concluir que não há condições a ler?',
    proof: [
      'Não. Ainda é preciso conferir regras, disponibilidade e outras condições.',
      'Reserva é um índice da bolsa.',
      'Produtos de nome parecido têm regras idênticas.',
    ],
    cue: 'Taxa e acesso respondem à mesma pergunta?',
  },
  {
    g: 34,
    r: 3,
    antes:
      'Um cartaz destaca 100% da Selic e acesso amplo. O regulamento prevê uma janela de manutenção.',
    q: 'Um post destaca 100% da Selic e acesso amplo. O regulamento prevê uma pausa de manutenção.',
    items: [
      'O acesso exige ver os horários.',
      'A taxa garante acesso a qualquer momento.',
      'A taxa é uma regra de rendimento.',
    ],
    h: 'Leia a regra de acesso separada da taxa.',
    ask: 'A manutenção foi remarcada. O que Bia deve rever para pagar a inscrição?',
    proof: [
      'A cor do post.',
      'Se o dinheiro estará disponível antes do vencimento.',
      'Se 100% da Selic quer dizer dobrar o dinheiro.',
    ],
  },
  {
    g: 35,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Pedro compara duas letras de crédito do mesmo banco. Ligue cada bilhete à ficha.',
    facts: [
      'O dinheiro vai para financiamentos de apartamentos.',
      'O dinheiro vai para crédito a produtores de leite.',
      'O banco capta o dinheiro e promete pagar.',
    ],
  },
  {
    g: 35,
    r: 2,
    antes: 'Qual é a origem dos créditos em cada letra?',
    q: 'De onde vêm os créditos de cada letra que Pedro olhou?',
    rows: [
      'A letra está ligada a financiamentos de imóveis.',
      'A letra está ligada a créditos do campo.',
    ],
    ask: 'Um produto tem o nome de um setor da economia. Isso dispensa conhecer emissor, prazo e regra?',
    proof: [
      'Comprar LCI é comprar uma casa.',
      'LCA quer dizer virar dono de uma fazenda.',
      'Não. O setor ligado ao título não substitui as condições do produto.',
    ],
    cue: 'O nome do setor diz quem paga, quando e quanto?',
  },
  {
    g: 35,
    r: 3,
    antes:
      'Duas LCIs têm emissores e prazos diferentes. A meta vence em 90 dias. Uma libera em 60 e a outra em 180.',
    q: 'Duas LCIs têm emissores e prazos diferentes. Pedro precisa do dinheiro em 120 dias. Uma libera em 90 e a outra em 360.',
    items: [
      'A sigla garante prazos iguais.',
      'O setor do lastro é o mesmo.',
      'Só uma libera antes do prazo de Pedro.',
    ],
    h: 'Quantos dias faltam até o uso do dinheiro?',
    ask: 'O uso passa para daqui a 400 dias. O que concluir?',
    proof: [
      'As duas cabem no prazo. Compare emissor, custos e riscos.',
      'Os emissores passam a ser iguais.',
      'A segunda continua atrasada.',
    ],
  },
  {
    g: 36,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Igor revisa onde a família guarda dinheiro. Ligue cada bilhete à ficha.',
    facts: [
      'CDB elegível de um banco associado.',
      'RDC elegível da cooperativa de crédito associada.',
      'Cotas de um fundo de ações.',
    ],
  },
  {
    g: 36,
    r: 2,
    antes: 'Quem pode dar cobertura em cada tipo de instituição?',
    q: 'Que mecanismo pode cobrir cada depósito da família de Igor?',
    rows: [
      'Um CDB elegível no banco digital de Igor.',
      'Um RDC elegível na cooperativa da família.',
    ],
    ask: 'Um vídeo usa FGC e FGCoop como se fossem o mesmo nome. O que precisa ser corrigido?',
    proof: [
      'RDC e RDB são a mesma sigla.',
      'Separar os mecanismos e ver as regras de cada um.',
      'FGCoop é o nome de uma ação de banco.',
    ],
    cue: 'Cada tipo de instituição tem o seu fundo garantidor?',
  },
  {
    g: 36,
    r: 3,
    antes:
      'Um guia atribui ao FGC tanto o CDB de banco associado quanto o RDC de cooperativa associada ao FGCoop.',
    q: 'Um resumo atribui ao FGC tanto o CDB do banco associado quanto o RDC da cooperativa associada ao FGCoop.',
    items: [
      'As duas siglas querem dizer a mesma coisa.',
      'É preciso corrigir o caso da cooperativa.',
      'Importa se a instituição é associada.',
    ],
    h: 'Primeiro veja se o produto é elegível. Depois, quem cuida de cada instituição.',
    ask: 'O segundo produto vira uma cota de fundo. Que análise vale?',
    proof: [
      'Toda cota tem cobertura dupla.',
      'A plataforma escolhe o fundo garantidor.',
      'A cota não tem a garantia desses depósitos.',
    ],
  },
  {
    // 150 + 150 = 300 mil, 50 acima de 250. Grupos independentes: 300 mil dentro.
    g: 37,
    r: 3,
    antes:
      'Um titular possui R$ 180 mil elegíveis em cada um de dois bancos. Eles pertencem ao mesmo grupo. Há folga global.',
    q: 'O tio de Nina tem R$ 150 mil elegíveis em cada um de dois bancos do mesmo grupo. Há folga global.',
    items: [
      'A soma é R$ 300 mil.',
      'R$ 50 mil ficam acima do teto do grupo.',
      'Cada marca de banco cria um limite novo.',
    ],
    h: 'De qual conglomerado é cada banco?',
    ask: 'Se fossem dois grupos independentes, nas mesmas condições, quanto ficaria dentro dos tetos?',
    proof: ['R$ 150 mil.', 'R$ 300 mil.', 'R$ 250 mil.'],
  },
  {
    g: 38,
    r: 1,
    antes: 'Qual critério combina com cada bilhete?',
    q: 'Theo organiza os dados do fundo imobiliário que comprou. Que critério combina com cada bilhete?',
    facts: [
      'O extrato mostra R$ 0,90 por cota em outubro.',
      'Um relatório estima R$ 1,00 para dezembro.',
      'Cada cota custou R$ 100.',
    ],
  },
  {
    g: 38,
    r: 2,
    antes: 'Qual registro comprova uma entrada e qual é uma previsão?',
    q: 'Que registro de Theo comprova uma entrada e qual é uma previsão?',
    rows: [
      'O comprovante mostra o rendimento que caiu ontem.',
      'Um analista estima o rendimento do próximo semestre.',
    ],
    ask: 'O fundo pagou rendimento no mês passado. Isso prova que vai pagar sempre o mesmo valor?',
    proof: [
      'Fiagro é poupança com renda garantida.',
      'FII é uma taxa de inflação.',
      'Não. Um pagamento passado não promete um valor fixo no futuro.',
    ],
    cue: 'O que já aconteceu garante o que ainda vai acontecer?',
  },
  {
    // 1,10 − 0,80 = 0,30.
    g: 38,
    r: 3,
    antes: 'Um fundo distribuiu R$ 8 por cota em abril e R$ 5 em maio.',
    q: 'O fundo de Theo pagou R$ 1,10 por cota em agosto e R$ 0,80 em setembro.',
    items: [
      'O pagamento caiu R$ 0,30 por cota.',
      'Outubro vai pagar exatamente R$ 0,80.',
      'Os pagamentos observados variaram.',
    ],
    h: 'Separe a data dos comprovantes da data da projeção.',
    ask: 'Um relatório estima R$ 0,95 para outubro. Como registrar esse valor?',
    proof: [
      'Como projeção, que pode mudar.',
      'Como pagamento já feito.',
      'Como renda mensal garantida.',
    ],
  },
  {
    g: 39,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Theo comprou um BDR de uma empresa de games. Ligue cada bilhete à ficha.',
    facts: [
      'Theo negocia o BDR na bolsa brasileira.',
      'A ação da empresa de games está na bolsa de outro país.',
      'O dólar ficou mais caro em reais.',
    ],
  },
  {
    g: 39,
    r: 2,
    antes: 'Como separar o recibo negociado aqui do ativo que ele representa?',
    q: 'Como separar o recibo negociado aqui da ação que ele representa?',
    rows: [
      'Theo comprou o recibo na bolsa daqui, em reais.',
      'A empresa de games, que dá lastro ao recibo, teve prejuízo.',
    ],
    ask: 'Um certificado representa um ativo de fora. Dá para saber todos os riscos só pela sigla BDR?',
    proof: [
      'Todo BDR é uma conta corrente.',
      'Não. Depende do ativo representado e das condições.',
      'Todo ETF compra uma ação só.',
    ],
    cue: 'O que está por trás do certificado? É ali que o risco começa.',
  },
  {
    g: 39,
    r: 3,
    antes: 'Dois BDRs representam empresas de setores diferentes. Ambos são negociados em reais.',
    q: 'Theo tem dois BDRs de empresas de setores diferentes. Os dois são negociados em reais.',
    items: [
      'O ativo representado importa.',
      'Negociar em reais elimina qualquer risco de fora.',
      'Pode haver exposição ao câmbio.',
    ],
    h: 'Ache a ligação entre cada certificado e o ativo que ele representa.',
    ask: 'Uma das empresas perde o principal cliente. O que investigar primeiro?',
    proof: [
      'Uma perda igual em todos os BDRs.',
      'A garantia de devolução total.',
      'O efeito sobre o ativo que dá lastro àquele BDR.',
    ],
  },
  {
    g: 40,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Nina acompanha a empresa de que é sócia. Ligue cada bilhete à ficha.',
    facts: [
      'O balanço mostrou lucro no semestre.',
      'Os acionistas receberam R$ 0,60 por ação.',
      'Uma ação foi vendida a R$ 18.',
    ],
  },
  {
    g: 40,
    r: 2,
    antes: 'O lucro de uma empresa e o valor repassado aos sócios são a mesma coisa?',
    q: 'O lucro da empresa e o valor repassado a Nina são a mesma coisa?',
    rows: [
      'A empresa vendeu menos e ganhou menos no trimestre.',
      'Caiu na conta de Nina um valor por ação que ela tem.',
    ],
    ask: 'A empresa repassou resultado uma vez. Dá para prometer um pagamento igual todo mês?',
    proof: [
      'Não. Um repasse passado não é promessa de pagamento fixo.',
      'Dividendo é juro fixo garantido por mês.',
      'O preço de venda sozinho mostra todo o retorno.',
    ],
    cue: 'O retorno de quem é sócio vem de onde? E o que nele é garantido?',
  },
  {
    // 0,50 × 40 = 20.
    g: 40,
    r: 3,
    antes:
      'Uma empresa pagou R$ 2 por ação no trimestre. No seguinte, teve lucro e decidiu reinvesti-lo integralmente neste exemplo.',
    q: 'A empresa de Nina pagou R$ 0,60 por ação num semestre. No seguinte, teve lucro e reinvestiu tudo.',
    items: [
      'Cada acionista recebeu R$ 0,60 nos dois semestres.',
      'Lucro e repasse são fatos diferentes.',
      'O primeiro repasse não fixou os próximos.',
    ],
    h: 'Um repasse aprovado vale por ação. O que muda com o número de ações?',
    ask: 'Foi aprovado um repasse novo de R$ 0,50 por ação. Quanto recebe quem tem 40 ações?',
    proof: ['R$ 0,50 no total.', 'R$ 20 neste repasse.', 'R$ 40 garantidos por mês.'],
  },
  {
    // 1,008¹² ≈ 1,1003: cerca de 10,03% ao ano, acima de 9,6%.
    g: 41,
    r: 3,
    antes:
      'Antes da TR, uma ficha diz 0,5% ao mês. Outra indica 5,6% ao ano. Considere capitalização mensal.',
    q: 'Um crédito estudantil cobra 0,8% ao mês. Outro anuncia 9,6% ao ano. Considere capitalização mensal.',
    items: [
      'As taxas usam períodos diferentes.',
      'Doze meses a 0,8% acumulam mais que 9,6%.',
      'O de 9,6% é sempre maior porque o número é maior.',
    ],
    h: 'Leve a taxa mensal para o ano, mês a mês, antes de comparar.',
    ask: 'Que taxa anual equivale a 0,8% ao mês, com duas casas?',
    proof: ['10,03%.', '9,60%.', '0,80%.'],
  },
  {
    // Teto global de 1 milhão: com 850 mil pagos restam 150 mil; com 600 mil restam 400 mil, e vale o ordinário de 250 mil.
    g: 42,
    r: 3,
    antes:
      'Na mesma janela de quatro anos, o FGC já pagou R$ 900 mil ao titular. Um novo crédito elegível chega ao teto ordinário de R$ 250 mil.',
    q: 'Na mesma janela de quatro anos, o FGC já pagou R$ 850 mil ao avô de Nina. Um novo crédito elegível chega ao teto ordinário de R$ 250 mil.',
    items: [
      'Restam R$ 150 mil no teto global de R$ 1 milhão.',
      'O teto global limita este pagamento.',
      'O produto novo reinicia a janela.',
    ],
    h: 'Confira os dois limites ao mesmo tempo: o ordinário e o que sobra do global.',
    ask: 'Se o histórico fosse de R$ 600 mil, quanto poderia ser pago neste caso?',
    proof: ['R$ 400 mil.', 'R$ 150 mil.', 'R$ 250 mil.'],
  },
  {
    // Faltam 2.400 em 12 meses: 200. Lazer de 100: 450 − 200 − 100 = 150. Em 10 meses: 240.
    g: 43,
    r: 3,
    antes:
      'Uma meta de R$ 1.800 já tem R$ 200. Faltam dez meses. Sem juros, o orçamento permite até R$ 570 mensais após as despesas obrigatórias.',
    q: 'A meta de R$ 3.000 para o intercâmbio já tem R$ 600. Faltam doze meses. Sem juros, sobram até R$ 450 por mês depois das despesas obrigatórias.',
    items: [
      'A meta exige R$ 200 por mês.',
      'R$ 150 por mês ainda bastam.',
      'Separando R$ 100 para lazer, sobram R$ 150 depois do aporte.',
    ],
    h: 'Quanto falta? Em quantos meses?',
    ask: 'Se o prazo cair para dez meses, quanto aportar por mês?',
    proof: ['R$ 200.', 'R$ 240.', 'R$ 300.'],
  },
  {
    // Simples: 2.000 × 1,12 = 2.240. Compostos: 2.000 × 1,02⁶ ≈ 2.252,32.
    g: 44,
    r: 3,
    antes: 'R$ 1.500 a 1,5% ao mês, sem novos aportes, por nove meses.',
    q: 'R$ 2.000 a 2% ao mês, sem novos aportes, por seis meses.',
    items: [
      'A diferença entre os regimes é um depósito extra.',
      'Em juros simples, o montante é R$ 2.240.',
      'Em juros compostos, chega a R$ 2.252,32.',
    ],
    h: 'Depois do primeiro crédito de juros, as bases dos dois regimes continuam iguais?',
    ask: 'Quando aparece a primeira diferença entre os regimes?',
    proof: ['No fim do segundo mês.', 'No dia da aplicação.', 'Só depois de seis meses.'],
  },
  {
    // 0,3 × 20 = 6; 0,7 × (−5) = −3,5: +2,5%. Pesos trocados: 14 − 1,5 = +12,5%.
    g: 45,
    r: 3,
    antes: 'Na cesta fixa, A pesa 40% e sobe 15%. B pesa 60% e cai 10%.',
    q: 'Na cesta fixa de Bia, transporte pesa 30% e sobe 20%. Alimentação pesa 70% e cai 5%.',
    items: [
      'A cesta sobe 7,5% pela média simples.',
      'O transporte acrescenta 6 pontos percentuais.',
      'A alimentação retira 3,5 pontos percentuais.',
    ],
    h: 'Quanto cada grupo pesa na cesta? Isso muda o efeito da variação.',
    ask: 'E se o transporte pesasse 70% e a alimentação 30%, com as mesmas variações?',
    proof: ['Queda de 12,5%.', 'Variação zero.', 'Alta de 12,5%.'],
  },
  {
    g: 46,
    r: 3,
    antes:
      'O projeto precisa de R$ 1.600 no mês 9. A projeção líquida é R$ 1.677,82 no mês 9, com resgate permitido a partir do mês 8.',
    q: 'Lara precisa de R$ 2.400 no mês 12 para a faculdade. A projeção líquida é R$ 2.486,50 no mês 12, com resgate liberado a partir do mês 10.',
    items: [
      'O resgate sai antes da data do uso.',
      'O valor previsto passa da meta.',
      'A projeção acaba com todos os riscos.',
    ],
    h: 'O dinheiro vai estar livre no dia em que Lara precisa dele?',
    ask: 'Se o bloqueio durar até o mês 14, qual é o problema imediato?',
    proof: [
      'A meta passa sozinha para o mês 14.',
      'O dinheiro chega tarde.',
      'O valor líquido cai a zero.',
    ],
  },
  {
    // A: 3 × 850 = 2.550 < 3.000, então 4 sacos: 80 + 6 = 86. B: 3 × 1.100 = 3.300: 72 + 10 = 82.
    // Frete de B a 16: 88, e A fica R$ 2 mais barata.
    g: 47,
    r: 3,
    antes:
      'São necessários 2.200 g úteis. A rende 675 g por pacote de R$ 15, com frete de R$ 4. B rende 800 g por R$ 16, com frete de R$ 8.',
    q: 'A ONG de Lara precisa de 3.000 g úteis de ração. A rende 850 g por saco de R$ 20, com frete de R$ 6. B rende 1.100 g por R$ 24, com frete de R$ 10.',
    items: [
      'A exige quatro sacos e custa R$ 86.',
      'A é mais barata pelo preço do saco.',
      'B exige três sacos e custa R$ 82.',
    ],
    h: 'Compare os pedidos completos, com um frete por oferta.',
    ask: 'Se o frete de B subir para R$ 16, qual oferta fica mais barata?',
    proof: ['A, por R$ 2.', 'B, por R$ 4.', 'As duas empatam.'],
  },
  {
    // 2.000 × 1,20 = 2.400; × 0,90 = 2.160 (+8%). Queda de 20%: 1,2 × 0,8 = 0,96 (−4%).
    g: 48,
    r: 3,
    antes: 'Uma carteira de R$ 1.500 sobe 15% e depois cai 10%.',
    q: 'A carteira de Theo, de R$ 2.000, sobe 20% e depois cai 10%.',
    items: [
      'A primeira alta leva a R$ 2.400.',
      'O retorno acumulado é de 10%.',
      'A queda retira R$ 240.',
    ],
    h: 'Sobre qual saldo a queda é calculada?',
    ask: 'Se a queda fosse de 20%, qual seria o retorno acumulado?',
    proof: ['0%.', '−20%.', '−4%.'],
  },
]
