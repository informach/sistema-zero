// Continuação de jogos_casos_avancado.ts: jogos 25 a 48 do avançado de finanças do Realizador (18 anos ou
// mais). Mesma regra: situação de adulto com personagem, mesma mecânica, mesmo accepted e a alternativa certa
// na mesma posição; cada conta conferida no comentário. Números e situações diferentes do Arquiteto, do
// Visionário de antes e do Visionário revisado.
import type { Caso } from '../../../visionario/educacao-financeira/producao-flat2d/jogos_casos_tipos'

export const CASOS_A2: Caso[] = [
  {
    // 4.400 ÷ 4.200 ≈ 1,0476: ganho real ≈ 4,76% (a diferença simples, 10% − 5%, daria 5%).
    // Com tarifa de R$ 200: 4.200 ÷ 4.200 = 1, ganho real 0%.
    g: 25,
    r: 3,
    antes: 'R$ 100 viraram R$ 112 líquidos. A cesta de R$ 100 passou a R$ 106.',
    q: 'Rosana aplicou R$ 4.000 da rescisão e saiu com R$ 4.400 líquidos. No período, a cesta de compras da casa foi de R$ 4.000 a R$ 4.200.',
    items: [
      'O saldo compra mais de uma cesta.',
      'O ganho real é de exatamente 5%.',
      'O ganho real fica perto de 4,76%.',
    ],
    h: 'Compare o saldo líquido com o preço novo da cesta.',
    ask: 'Uma tarifa de R$ 200 reduz o saldo a R$ 4.200. Qual o novo ganho real?',
    proof: ['4,76%.', '0%.', '5%.'],
  },
  {
    // 1.200 × 1,02 = 1.224 em um mês; 1.200 × 1,02² = 1.200 × 1,0404 = 1.248,48 em dois meses.
    // 1.200 ÷ 1,0404 ≈ 1.153,40 (o caminho inverso, a distração).
    g: 26,
    r: 3,
    antes:
      'Ana pode receber R$ 100 hoje ou R$ 100 em um mês. A taxa de comparação é 10% ao mês, sem risco nem custos.',
    q: 'A ex-empresa de Sérgio oferece pagar o acerto de R$ 1.200 hoje ou daqui a dois meses, no mesmo valor. A taxa de comparação é 2% ao mês, sem risco nem custos.',
    items: [
      'Receber daqui a dois meses é sempre melhor.',
      'Os valores nominais são iguais.',
      'R$ 1.200 hoje equivalem a R$ 1.224 daqui a um mês.',
    ],
    h: 'Em que data você vai comparar o acerto de hoje com o de daqui a dois meses?',
    ask: 'Que valor daqui a dois meses deixaria as propostas equivalentes?',
    proof: ['R$ 1.248,48.', 'R$ 1.200.', 'R$ 1.153,40.'],
  },
  {
    g: 27,
    r: 1,
    antes: 'Qual critério combina com cada bilhete?',
    q: 'Cláudia recebe a ligação de uma falsa central do banco sobre um Pix que não fez. Que atitude combina com cada bilhete?',
    facts: [
      'A falsa atendente pede o código que chegou por SMS.',
      'Cláudia desliga e liga para o número do verso do cartão.',
      'Ela anota o número que ligou e o horário da chamada.',
    ],
  },
  {
    g: 27,
    r: 2,
    antes: 'Qual ação protege seu acesso à conta?',
    q: 'Que atitude protege a conta de Cláudia em cada momento do golpe?',
    rows: [
      'O suposto gerente pede que ela confirme a senha do cartão por telefone.',
      'Cláudia procura o canal de atendimento no aplicativo oficial do banco.',
    ],
    ask: 'Uma mensagem fala de um Pix suspeito de R$ 2.400 e pede que Cláudia passe o saldo para uma “conta segura”. Como seguir?',
    proof: [
      'Transferir só metade do saldo, por precaução.',
      'Não transferir nada e conferir pelo aplicativo oficial do banco.',
      'Responder com os dados para cancelar o Pix.',
    ],
    cue: 'Um banco de verdade pede senha ou transferência para uma “conta segura”?',
  },
  {
    g: 27,
    r: 3,
    antes:
      'Uma mensagem oferece ganho garantido, pede segredo e um código de acesso. Traz o logotipo do banco.',
    q: 'Um SMS diz que o cartão de Cláudia foi clonado e pede, com pressa, que ela confirme um código. Traz o nome do banco e os quatro últimos números do cartão.',
    items: [
      'Os quatro números do cartão provam que é o banco.',
      'A pressa da mensagem dificulta conferir.',
      'O código precisa ficar só com Cláudia.',
    ],
    h: 'Quem pode ter os números do cartão além do banco?',
    ask: 'Agora a mensagem traz o CPF completo de Cláudia. Como agir?',
    proof: [
      'Confirmar só o código, já que o CPF está certo.',
      'Responder ao SMS para pedir mais detalhes.',
      'Não responder e ligar para o banco pelo número oficial.',
    ],
  },
  {
    g: 28,
    r: 1,
    antes: 'Qual critério combina com cada bilhete?',
    q: 'Três colegas do supletivo estudam porcentagem para um concurso. Que critério combina com cada bilhete?',
    facts: [
      'Valéria refaz a questão da apostila com os mesmos valores.',
      'Wagner usa a mesma ideia para entender o desconto do INSS no holerite.',
      'Denise confere o resultado fazendo a conta de volta.',
    ],
  },
  {
    g: 28,
    r: 2,
    antes: 'Como distinguir quem repetiu uma conta de quem entendeu a relação?',
    q: 'Como saber se Wagner decorou a conta ou entendeu a porcentagem?',
    rows: [
      'Ele refaz o exercício do reajuste do aluguel com os mesmos números da apostila.',
      'Ele percebe que o juro do rotativo do cartão segue a mesma ideia do reajuste.',
    ],
    ask: 'Wagner acertou um exercício que já conhecia. Como conferir se ele entendeu?',
    proof: [
      'Pedir que resolva um caso novo e explique o critério.',
      'Contar quantos segundos ele levou.',
      'Pedir que repita a resposta da mesma questão.',
    ],
    cue: 'Que tipo de tarefa obriga a escolher o procedimento, em vez de copiar?',
  },
  {
    // 12% de R$ 1.500 = 0,12 × 1.500 = R$ 180.
    g: 28,
    r: 3,
    antes: 'Uma equipe aplicou 10% sobre R$ 80 e encontrou R$ 8. Repetiu a mesma conta sem erro.',
    q: 'Denise calculou 12% de R$ 1.500 e achou R$ 180. Depois refez a mesma conta da apostila, sem erro.',
    items: [
      'A conta está certa.',
      'Ela repetiu um exemplo que já conhecia.',
      'Isso prova que ela domina qualquer cálculo de porcentagem.',
    ],
    h: 'Que pergunta faria Denise decidir qual conta usar?',
    ask: 'Que desafio mostra melhor se a ideia foi transferida?',
    proof: [
      'Repetir a resposta de R$ 180.',
      'Achar o salário bruto a partir do líquido, depois de um desconto de 12%, e explicar a base.',
      'Fazer a mesma conta mais depressa.',
    ],
  },
  {
    g: 29,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Rogério vai contratar um empréstimo consignado. Ligue cada bilhete à ficha.',
    facts: [
      'Uma autoridade inspeciona a financeira e aplica uma multa.',
      'A financeira apresenta a proposta com a taxa e as parcelas.',
      'Rogério lê o contrato e decide assinar.',
    ],
  },
  {
    g: 29,
    r: 2,
    antes: 'Qual situação trata de fiscalização e qual trata de atendimento?',
    q: 'No consignado de Rogério, que situação é fiscalização e qual é atendimento?',
    rows: [
      'O Banco Central abre um processo contra a financeira por cobrança indevida.',
      'A financeira liga para Rogério oferecendo um prazo maior.',
    ],
    ask: 'Uma autarquia supervisiona e uma financeira vende crédito. As duas fazem o mesmo papel?',
    proof: [
      'A supervisora define o preço de cada empréstimo.',
      'Toda financeira tem a mesma função do Banco Central.',
      'Não. Fiscalizar e oferecer crédito são papéis diferentes.',
    ],
    cue: 'Quem fiscaliza também vende o produto? Separe o papel de cada um.',
  },
  {
    g: 29,
    r: 3,
    antes:
      'Um banco comercial oferece um depósito. Uma autoridade verifica se a instituição segue as regras.',
    q: 'Uma financeira oferece um consignado a Rogério. O Banco Central confere se a financeira segue as regras do crédito.',
    items: [
      'A financeira faz a oferta.',
      'Ser fiscalizada quer dizer que o Banco Central recomenda o empréstimo.',
      'O Banco Central fiscaliza a conduta.',
    ],
    h: 'Qual é o papel de cada participante neste contrato?',
    ask: 'O Banco Central publica um alerta sobre a financeira. Quem decide se o empréstimo serve a Rogério?',
    proof: [
      'Rogério, depois de ler o alerta e as condições.',
      'O Banco Central, que decide por ele.',
      'O correspondente, sem ouvir Rogério.',
    ],
  },
  {
    // 95% de 12% = 11,4%; 11,4% de R$ 3.000 = R$ 342. 95% de R$ 3.000 = R$ 2.850 (a leitura errada).
    // Com CDI de 10%: 95% de 10% = 9,5%; 9,5% de R$ 3.000 = R$ 285. Distrações: 10% de 3.000 = 300;
    // montante 3.000 + 285 = 3.285.
    g: 30,
    r: 3,
    antes:
      'Um anúncio usa 110% do CDI. Uma projeção didática supõe CDI de 10% no período e capital de R$ 1.000.',
    q: 'O CDB da primeira aplicação de Juliana paga 95% do CDI. Ela supõe CDI de 12% no período e aplica R$ 3.000.',
    items: [
      'A taxa simulada é de 11,4%.',
      'O anúncio garante ganho de R$ 2.850.',
      'O ganho bruto simulado é R$ 342.',
    ],
    h: '95% de quê? Ache a taxa do cenário antes de olhar o capital.',
    ask: 'Se o CDI for de 10%, qual será o ganho nessa aproximação?',
    proof: ['R$ 300.', 'R$ 3.285.', 'R$ 285.'],
  },
  {
    // 2.940 − 2.500 = 440 de alta; 440 − 400 do depósito = R$ 40 de ganho.
    // Com depósito de R$ 440: 440 − 440 = R$ 0.
    g: 31,
    r: 3,
    antes: 'O saldo passou de R$ 100 para R$ 135. Houve aporte de R$ 30 e nenhuma saída.',
    q: 'A reserva de emergência de Elaine passou de R$ 2.500 para R$ 2.940. Ela depositou R$ 400 do 13º e não sacou nada.',
    items: [
      'A reserva rendeu R$ 440.',
      'R$ 400 vieram de dinheiro novo.',
      'O ganho do período foi de R$ 40.',
    ],
    h: 'Que parte da alta veio de dinheiro que Elaine depositou?',
    ask: 'Se o depósito fosse de R$ 440 e o saldo final o mesmo, qual seria o ganho?',
    proof: ['R$ 440.', 'R$ 0.', 'R$ 40.'],
  },
  {
    g: 32,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Márcio confere o Tesouro IPCA+ que comprou para a aposentadoria. Ligue cada bilhete à ficha.',
    facts: [
      'O título corrige pelo IPCA e soma 6,2% ao ano.',
      'O site mostra o valor de recompra de hoje.',
      'O vencimento é só daqui a 15 anos.',
    ],
  },
  {
    g: 32,
    r: 2,
    antes: 'Você precisará vender o título hoje. Qual dos dados indica o preço?',
    q: 'Márcio pensa em vender o título para dar a entrada de um carro. Que dado indica o preço de hoje?',
    rows: [
      'O extrato diz IPCA mais 6,2% ao ano até o vencimento.',
      'Hoje o Tesouro recompra o título por R$ 4.720.',
    ],
    ask: 'Márcio vende o IPCA+ antes do vencimento. O nome garante que o preço só sobe?',
    proof: [
      'IPCA+ quer dizer ser sócio do Tesouro.',
      'Todo título público paga um aluguel mensal.',
      'Não. Quem vende antes recebe o preço do dia, que oscila.',
    ],
    cue: 'A regra vale para quem fica até o fim. E para quem vende antes, o que vale?',
  },
  {
    // 5.000 − 4.720 = R$ 280 de perda bruta. Com recompra de R$ 5.150: 5.150 − 5.000 = R$ 150 de ganho bruto.
    g: 32,
    r: 3,
    antes:
      'Um IPCA+ foi comprado por R$ 1.000. Hoje a recompra vale R$ 970, mesmo com inflação positiva.',
    q: 'Márcio comprou um IPCA+ por R$ 5.000. Hoje a recompra vale R$ 4.720, mesmo com inflação positiva.',
    items: [
      'Vender hoje daria perda bruta de R$ 280.',
      'A cotação pode oscilar.',
      'O nome do título impede que o preço caia.',
    ],
    h: 'O que vale para quem vende hoje: a regra do contrato ou o preço do dia?',
    ask: 'Se a recompra passar a R$ 5.150, o que mudou?',
    proof: [
      'Vender hoje passa a dar ganho bruto de R$ 150.',
      'O preço não pode mais cair.',
      'A taxa do contrato foi trocada.',
    ],
  },
  {
    g: 33,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Nair começou a receber a renda mensal do Tesouro RendA+ que comprou ao longo da vida. Ligue cada bilhete à ficha.',
    facts: [
      'Parte do pagamento reduz o capital que ela investiu.',
      'O extrato separa o ganho acima do capital devolvido.',
      'O contrato termina na parcela 240.',
    ],
  },
  {
    g: 33,
    r: 2,
    antes: 'Quanto da parcela devolve o dinheiro aplicado e quanto é rendimento?',
    q: 'Na parcela de Nair, quanto devolve o capital e quanto é ganho?',
    rows: ['R$ 410 da parcela abatem o capital aplicado.', 'R$ 90 da parcela são rendimento.'],
    ask: 'A renda mensal de Nair devolve capital e traz rendimento. Dá para dizer que é um juro que nunca acaba?',
    proof: [
      'Sim. O RendA+ paga o mesmo juro para sempre.',
      'Não. A parcela devolve capital e o fluxo tem data para terminar.',
      'Sim. O RendA+ substitui a aposentadoria do INSS.',
    ],
    cue: 'Separe a devolução do capital do ganho e confira a última parcela do contrato.',
  },
  {
    // 410 + 90 = 500. Na parcela seguinte: 500 − 416 = R$ 84 de rendimento.
    g: 33,
    r: 3,
    antes:
      'Uma renda mensal de R$ 100 inclui R$ 75 de capital e R$ 25 de rendimento. Restam 12 parcelas iguais.',
    q: 'A parcela mensal de Nair é de R$ 500: R$ 410 de capital e R$ 90 de rendimento. Faltam 180 parcelas.',
    items: [
      'Parte do capital está voltando para Nair.',
      'O fluxo previsto tem data para acabar.',
      'O ganho mensal é de R$ 500 para sempre.',
    ],
    h: 'Que parte da parcela já era de Nair?',
    ask: 'A parcela seguinte passa a ter R$ 416 de capital, com o mesmo total de R$ 500. Qual é o rendimento?',
    proof: ['R$ 416.', 'R$ 500.', 'R$ 84.'],
  },
  {
    g: 34,
    r: 1,
    antes: 'Qual critério combina com cada bilhete?',
    q: 'Adriano escolhe onde deixar a reserva de emergência. Que critério combina com cada bilhete?',
    facts: [
      'A conta remunerada rende 100% do CDI.',
      'O resgate pedido à noite só cai no dia útil seguinte.',
      'Há tarifa de R$ 15 por mês depois do terceiro saque.',
    ],
  },
  {
    g: 34,
    r: 2,
    antes: 'Onde procurar a informação sobre quando o dinheiro estará disponível?',
    q: 'Onde Adriano descobre quando o dinheiro da reserva fica disponível?',
    rows: [
      'A tela da aplicação informa que o saldo rende 100% do CDI.',
      'O regulamento diz que o resgate pedido depois das 17h cai no dia seguinte.',
    ],
    ask: 'Uma oferta diz 100% do CDI e “resgate na hora”. Isso basta para Adriano usar a reserva numa emergência de fim de semana?',
    proof: [
      'Não. Ainda é preciso ler horários, dias úteis e outras condições.',
      'Sim. O que rende 100% do CDI libera a qualquer hora.',
      'Sim. Produtos com o mesmo indexador têm as mesmas regras.',
    ],
    cue: 'Quanto rende e quando o dinheiro sai são a mesma informação?',
  },
  {
    g: 34,
    r: 3,
    antes:
      'Um cartaz destaca 100% da Selic e acesso amplo. O regulamento prevê uma janela de manutenção.',
    q: 'A aplicação da reserva de Adriano rende 100% do CDI. O regulamento diz que resgates pedidos depois das 17h só caem no dia útil seguinte.',
    items: [
      'Para usar a reserva, é preciso ver o horário do pedido.',
      'Render 100% do CDI garante dinheiro na conta a qualquer hora.',
      'O CDI diz quanto o saldo rende.',
    ],
    h: 'Onde está a regra que diz quando o dinheiro chega?',
    ask: 'O aluguel de Adriano vence numa segunda-feira e ele vai pedir o resgate na sexta, às 18h. O que conferir?',
    proof: [
      'Se a taxa vai subir no fim de semana.',
      'Se o dinheiro cai na conta antes do vencimento.',
      'Se 100% do CDI quer dizer dobrar o saldo.',
    ],
  },
  {
    g: 35,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Tatiane lê as letras de crédito que o banco ofereceu para a entrada do apartamento. Ligue cada bilhete à ficha.',
    facts: [
      'Os recursos financiam a construção e a compra de imóveis.',
      'Os recursos financiam produtores rurais e cooperativas.',
      'O banco que emitiu a letra deve devolver o dinheiro.',
    ],
  },
  {
    g: 35,
    r: 2,
    antes: 'Qual é a origem dos créditos em cada letra?',
    q: 'De que setor vem o crédito de cada letra que Tatiane recebeu?',
    rows: [
      'A letra tem lastro em financiamentos habitacionais.',
      'A letra tem lastro em empréstimos para a safra de soja.',
    ],
    ask: 'O nome da letra cita um setor da economia. Isso dispensa Tatiane de ver emissor, prazo e regras?',
    proof: [
      'Quem compra LCI vira dono de parte de um prédio.',
      'Quem compra LCA recebe parte da colheita.',
      'Não. O setor do lastro não substitui as condições do produto.',
    ],
    cue: 'O lastro diz de onde vem o crédito. Onde estão o emissor, o prazo e as regras?',
  },
  {
    // A entrada vence em 150 dias: 120 < 150 libera antes; 270 > 150 libera depois.
    // Com a entrada em 300 dias: 120 e 270 ficam antes.
    g: 35,
    r: 3,
    antes:
      'Duas LCIs têm emissores e prazos diferentes. A meta vence em 90 dias. Uma libera em 60 e a outra em 180.',
    q: 'Tatiane tem duas LCIs de bancos diferentes. A entrada do apartamento vence em 150 dias. Uma libera em 120 dias e a outra em 270.',
    items: [
      'A sigla LCI garante o mesmo prazo nas duas.',
      'As duas têm lastro no mesmo setor.',
      'Só uma libera antes da entrada.',
    ],
    h: 'Compare cada liberação com o dia da entrada.',
    ask: 'A entrada passa para daqui a 300 dias. O que concluir?',
    proof: [
      'As duas cabem no prazo. Compare emissor, custos e riscos.',
      'Os dois bancos passam a ser o mesmo emissor.',
      'A segunda continua atrasada.',
    ],
  },
  {
    g: 36,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Benedito dividiu o dinheiro da rescisão em três aplicações. Ligue cada bilhete à ficha.',
    facts: [
      'Uma LCA elegível de um banco associado.',
      'Um RDC elegível da cooperativa de crédito do sindicato.',
      'Cotas de um fundo multimercado.',
    ],
  },
  {
    g: 36,
    r: 2,
    antes: 'Quem pode dar cobertura em cada tipo de instituição?',
    q: 'Que mecanismo pode cobrir cada aplicação de Benedito?',
    rows: [
      'Uma LCA elegível emitida por um banco associado.',
      'Um RDC elegível na cooperativa de crédito do sindicato.',
    ],
    ask: 'Um folheto diz que “todo depósito tem a mesma garantia”, seja de banco ou de cooperativa. O que precisa ser corrigido?',
    proof: [
      'Cooperativas não podem receber depósitos.',
      'Separar os dois fundos garantidores e as regras de cada um.',
      'O folheto deveria citar só a bolsa.',
    ],
    cue: 'Banco e cooperativa contam com o mesmo fundo garantidor?',
  },
  {
    g: 36,
    r: 3,
    antes:
      'Um guia atribui ao FGC tanto o CDB de banco associado quanto o RDC de cooperativa associada ao FGCoop.',
    q: 'A planilha de Benedito põe no FGC a LCA do banco associado e também o RDC da cooperativa associada ao FGCoop.',
    items: [
      'FGC e FGCoop são nomes do mesmo fundo.',
      'A linha da cooperativa está errada.',
      'Importa se a instituição é associada.',
    ],
    h: 'O produto é elegível? E qual fundo cuida daquela instituição?',
    ask: 'Benedito troca o RDC por cotas de um fundo multimercado. Que análise vale?',
    proof: [
      'As cotas passam a ter cobertura dupla.',
      'A corretora escolhe o fundo garantidor.',
      'As cotas não têm a garantia desses depósitos.',
    ],
  },
  {
    // Mesmo grupo: 140 + 140 = 280 mil; 280 − 250 = 30 mil acima do teto.
    // Grupos independentes: 140 + 140 = 280 mil, cada um abaixo de 250 mil.
    g: 37,
    r: 3,
    antes:
      'Um titular possui R$ 180 mil elegíveis em cada um de dois bancos. Eles pertencem ao mesmo grupo. Há folga global.',
    q: 'Raimundo tem R$ 140 mil elegíveis em cada um de dois bancos do mesmo conglomerado. Há folga global.',
    items: [
      'A soma é R$ 280 mil.',
      'R$ 30 mil ficam acima do teto do grupo.',
      'Cada marca de banco abre um limite novo.',
    ],
    h: 'A que conglomerado pertence cada banco?',
    ask: 'Se os bancos fossem de grupos independentes, com os mesmos saldos, quanto ficaria coberto?',
    proof: ['R$ 140 mil.', 'R$ 280 mil.', 'R$ 250 mil.'],
  },
  {
    g: 38,
    r: 1,
    antes: 'Qual critério combina com cada bilhete?',
    q: 'Luciana anota os números do fundo imobiliário em que aplicou parte do 13º. Que critério combina com cada bilhete?',
    facts: [
      'O extrato mostra R$ 0,75 por cota em março.',
      'A gestora estima R$ 0,80 por cota para maio.',
      'Cada cota custou R$ 95.',
    ],
  },
  {
    g: 38,
    r: 2,
    antes: 'Qual registro comprova uma entrada e qual é uma previsão?',
    q: 'Que dado do fundo de Luciana comprova um pagamento e qual é só uma estimativa?',
    rows: [
      'O extrato da corretora mostra o rendimento creditado na sexta.',
      'O relatório da gestora estima o rendimento do próximo ano.',
    ],
    ask: 'O fundo pagou rendimento em todos os meses do último ano. Isso garante o mesmo valor no ano que vem?',
    proof: [
      'Sim. Fundo imobiliário paga renda fixa por lei.',
      'Sim. O valor do último mês vira o piso.',
      'Não. Pagamentos passados não prometem um valor fixo no futuro.',
    ],
    cue: 'O que já caiu na conta e o que ainda é estimativa?',
  },
  {
    // 0,75 − 0,62 = R$ 0,13 de queda por cota.
    g: 38,
    r: 3,
    antes: 'Um fundo distribuiu R$ 8 por cota em abril e R$ 5 em maio.',
    q: 'O fundo de Luciana pagou R$ 0,75 por cota em março e R$ 0,62 em abril.',
    items: [
      'O pagamento caiu R$ 0,13 por cota.',
      'Maio vai pagar exatamente R$ 0,62.',
      'Os pagamentos observados variaram.',
    ],
    h: 'Qual valor já está no extrato e qual ainda é previsão?',
    ask: 'A gestora estima R$ 0,70 para maio. Como Luciana deve registrar esse valor?',
    proof: [
      'Como estimativa, que pode mudar.',
      'Como rendimento já recebido.',
      'Como renda mensal garantida.',
    ],
  },
  {
    g: 39,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Fernando comprou BDRs de uma fabricante de chips com o bônus do trabalho. Ligue cada bilhete à ficha.',
    facts: [
      'Fernando compra e vende o BDR na B3, em reais.',
      'A ação da fabricante é negociada na bolsa de Nova York.',
      'O real se valorizou frente ao dólar.',
    ],
  },
  {
    g: 39,
    r: 2,
    antes: 'Como separar o recibo negociado aqui do ativo que ele representa?',
    q: 'Como separar o papel que Fernando comprou aqui da ação que ele representa?',
    rows: [
      'O BDR aparece na nota de corretagem da B3.',
      'A fabricante de chips, que dá lastro ao BDR, cortou a previsão de vendas.',
    ],
    ask: 'O BDR é negociado em reais. Dá para saber todos os riscos de Fernando só pela sigla?',
    proof: [
      'Sim. BDR em reais não tem risco de fora.',
      'Não. Depende da empresa representada, do câmbio e das condições.',
      'Sim. Todo BDR acompanha a poupança.',
    ],
    cue: 'Siga o certificado até a empresa que ele representa e a moeda em que ela é cotada.',
  },
  {
    g: 39,
    r: 3,
    antes: 'Dois BDRs representam empresas de setores diferentes. Ambos são negociados em reais.',
    q: 'Fernando tem BDRs de uma fabricante de chips e de uma rede de farmácias dos Estados Unidos. Os dois são negociados em reais.',
    items: [
      'A empresa representada importa.',
      'Negociar em reais tira o risco do câmbio.',
      'O valor em reais depende também do dólar.',
    ],
    h: 'Que empresa está por trás de cada BDR?',
    ask: 'A rede de farmácias perde um grande contrato com o governo de lá. O que Fernando investiga primeiro?',
    proof: [
      'Uma queda igual em todos os BDRs.',
      'Se a B3 devolve o valor pago.',
      'O efeito sobre a ação que dá lastro àquele BDR.',
    ],
  },
  {
    g: 40,
    r: 1,
    antes: 'Ligue cada bilhete à ficha que explica seu papel neste caso.',
    q: 'Cristina acompanha as ações de uma empresa de energia que comprou. Ligue cada bilhete à ficha.',
    facts: [
      'O balanço anual mostrou lucro maior.',
      'Os acionistas receberam R$ 1,20 por ação.',
      'A ação fechou o dia a R$ 41.',
    ],
  },
  {
    g: 40,
    r: 2,
    antes: 'O lucro de uma empresa e o valor repassado aos sócios são a mesma coisa?',
    q: 'O lucro da empresa de energia e o que Cristina recebe são a mesma coisa?',
    rows: [
      'A empresa divulga que o lucro caiu no ano.',
      'A conta de Cristina recebe o valor por ação aprovado em assembleia.',
    ],
    ask: 'A empresa pagou dividendos neste ano. Cristina pode contar com o mesmo valor todo mês?',
    proof: [
      'Não. Um pagamento aprovado não promete pagamentos fixos.',
      'Sim. Dividendo é juro fixo mensal.',
      'Sim. A cotação garante o repasse.',
    ],
    cue: 'De onde vem o retorno de quem é sócio? E qual parte é decidida a cada vez?',
  },
  {
    // 0,35 × 300 = R$ 105.
    g: 40,
    r: 3,
    antes:
      'Uma empresa pagou R$ 2 por ação no trimestre. No seguinte, teve lucro e decidiu reinvesti-lo integralmente neste exemplo.',
    q: 'A empresa de energia pagou R$ 1,20 por ação em um ano. No ano seguinte, teve lucro e decidiu reinvestir tudo.',
    items: [
      'Cristina recebeu R$ 1,20 por ação nos dois anos.',
      'Lucro e repasse são fatos diferentes.',
      'O primeiro repasse não fixou os próximos.',
    ],
    h: 'Separe o que a empresa lucrou do que ela decidiu repassar.',
    ask: 'Foi aprovado um repasse novo de R$ 0,35 por ação. Quanto recebe quem tem 300 ações?',
    proof: ['R$ 0,35 no total.', 'R$ 105 neste repasse.', 'R$ 300 garantidos por mês.'],
  },
  {
    // 1,015¹² ≈ 1,195618: ≈ 19,56% ao ano, mais que 12 × 1,5% = 18%.
    g: 41,
    r: 3,
    antes:
      'Antes da TR, uma ficha diz 0,5% ao mês. Outra indica 5,6% ao ano. Considere capitalização mensal.',
    q: 'O consignado de Gilberto cobra 1,5% ao mês. Outra proposta anuncia 18% ao ano. Considere capitalização mensal.',
    items: [
      'As taxas usam períodos diferentes.',
      'Doze meses a 1,5% acumulam mais que 18%.',
      'A de 18% é sempre maior porque o número é maior.',
    ],
    h: 'Acumule a taxa mensal mês a mês, sobre o saldo que já cresceu.',
    ask: 'Que taxa anual equivale a 1,5% ao mês, com duas casas?',
    proof: ['19,56%.', '18,00%.', '1,50%.'],
  },
  {
    // 1.000 − 820 = 180 mil de margem global, menor que o teto ordinário de 250 mil.
    // Com histórico de 650 mil: margem 350 mil; vale o menor, 250 mil.
    g: 42,
    r: 3,
    antes:
      'Na mesma janela de quatro anos, o FGC já pagou R$ 900 mil ao titular. Um novo crédito elegível chega ao teto ordinário de R$ 250 mil.',
    q: 'Na mesma janela de quatro anos, o FGC já pagou R$ 820 mil a Vânia. Um novo crédito elegível chega ao teto ordinário de R$ 250 mil.',
    items: [
      'Restam R$ 180 mil no teto global de R$ 1 milhão.',
      'O teto global limita este pagamento.',
      'O produto novo reinicia a janela.',
    ],
    h: 'Qual dos dois limites está mais apertado neste caso?',
    ask: 'Se o histórico fosse de R$ 650 mil, quanto poderia ser pago neste caso?',
    proof: ['R$ 350 mil.', 'R$ 180 mil.', 'R$ 250 mil.'],
  },
  {
    // Faltam 4.200 − 1.320 = 2.880; 2.880 ÷ 12 = R$ 240 por mês. 220 × 12 = 2.640 < 2.880.
    // 520 − 240 − 150 = R$ 130. Em nove meses: 2.880 ÷ 9 = R$ 320. Distração: 4.200 ÷ 9 ≈ 467.
    g: 43,
    r: 3,
    antes:
      'Uma meta de R$ 1.800 já tem R$ 200. Faltam dez meses. Sem juros, o orçamento permite até R$ 570 mensais após as despesas obrigatórias.',
    q: 'Para a caução do novo aluguel, Kátia quer juntar R$ 4.200 e já tem R$ 1.320. Faltam doze meses. Sem juros, sobram até R$ 520 por mês depois das despesas obrigatórias.',
    items: [
      'A meta pede R$ 240 por mês.',
      'R$ 220 por mês ainda bastam.',
      'Separando R$ 150 para lazer, sobram R$ 130 depois do aporte.',
    ],
    h: 'Tire da meta o que Kátia já guardou e reparta pelos meses.',
    ask: 'Se o prazo cair para nove meses, quanto aportar por mês?',
    proof: ['R$ 240.', 'R$ 320.', 'R$ 467.'],
  },
  {
    // Simples: 4.000 × (1 + 10 × 0,008) = 4.000 × 1,08 = 4.320.
    // Compostos: 4.000 × 1,008¹⁰ ≈ 4.331,77. No mês 1 os dois dão 4.032; no mês 2 o composto passa 0,26.
    g: 44,
    r: 3,
    antes: 'R$ 1.500 a 1,5% ao mês, sem novos aportes, por nove meses.',
    q: 'Otávio deixa R$ 4.000 da reserva a 0,8% ao mês, sem novos aportes, por dez meses.',
    items: [
      'A diferença entre os regimes é um depósito extra.',
      'Em juros simples, o montante é R$ 4.320.',
      'Em juros compostos, chega a R$ 4.331,77.',
    ],
    h: 'Em qual regime os juros do primeiro mês entram na base do segundo?',
    ask: 'Quando aparece a primeira diferença entre os regimes?',
    proof: ['No fim do segundo mês.', 'No dia da aplicação.', 'Só depois de dez meses.'],
  },
  {
    // 0,35 × 12 = 4,2 pontos; 0,65 × (−4) = −2,6 pontos; cesta +1,6%. Média simples: (12 − 4) ÷ 2 = 4%.
    // Pesos trocados: 0,65 × 12 = 7,8; 0,35 × (−4) = −1,4; alta de 6,4%.
    g: 45,
    r: 3,
    antes: 'Na cesta fixa, A pesa 40% e sobe 15%. B pesa 60% e cai 10%.',
    q: 'Na cesta fixa da casa de Simone, o aluguel pesa 35% e sobe 12%. O mercado pesa 65% e cai 4%.',
    items: [
      'A cesta sobe 4% pela média simples.',
      'O aluguel acrescenta 4,2 pontos percentuais.',
      'O mercado retira 2,6 pontos percentuais.',
    ],
    h: 'Quanto cada grupo pesa no custo da casa?',
    ask: 'E se o aluguel pesasse 65% e o mercado 35%, com as mesmas variações?',
    proof: ['Queda de 6,4%.', 'Variação zero.', 'Alta de 6,4%.'],
  },
  {
    // Liberação no mês 7 ≤ mês 10 da entrada; 5.230 > 5.000. Bloqueio até o mês 12: depois do mês 10.
    g: 46,
    r: 3,
    antes:
      'O projeto precisa de R$ 1.600 no mês 9. A projeção líquida é R$ 1.677,82 no mês 9, com resgate permitido a partir do mês 8.',
    q: 'Edson precisa de R$ 5.000 no mês 10 para a entrada de uma moto. A projeção líquida é R$ 5.230 no mês 10, com resgate liberado a partir do mês 7.',
    items: [
      'O resgate é liberado antes do mês da entrada.',
      'O valor previsto cobre a entrada.',
      'A projeção elimina todos os riscos.',
    ],
    h: 'Compare o mês de liberação com o mês da entrada.',
    ask: 'Se o bloqueio durar até o mês 12, qual é o problema imediato?',
    proof: [
      'A entrada passa sozinha para o mês 12.',
      'O dinheiro chega tarde.',
      'O valor líquido cai a zero.',
    ],
  },
  {
    // A: 4.000 ÷ 900 ≈ 4,4 → 5 pacotes; 5 × 38 + 12 = 202. B: 4.000 ÷ 1.200 ≈ 3,3 → 4 pacotes; 4 × 45 + 20 = 200.
    // Frete de B a R$ 28: 4 × 45 + 28 = 208; A fica R$ 6 mais barata.
    g: 47,
    r: 3,
    antes:
      'São necessários 2.200 g úteis. A rende 675 g por pacote de R$ 15, com frete de R$ 4. B rende 800 g por R$ 16, com frete de R$ 8.',
    q: 'O escritório de Aline precisa de 4.000 g úteis de café. A rende 900 g por pacote de R$ 38, com frete de R$ 12. B rende 1.200 g por R$ 45, com frete de R$ 20.',
    items: [
      'A exige cinco pacotes e custa R$ 202.',
      'A sai mais barata porque o pacote custa menos.',
      'B exige quatro pacotes e custa R$ 200.',
    ],
    h: 'Quantos pacotes inteiros cada pedido exige para chegar aos 4.000 g?',
    ask: 'Se o frete de B subir para R$ 28, qual oferta fica mais barata?',
    proof: ['A, por R$ 6.', 'B, por R$ 2.', 'As duas empatam.'],
  },
  {
    // 8.000 × 1,25 = 10.000; 10% de 10.000 = 1.000; 9.000 ÷ 8.000 = 1,125 (12,5%, não 15%).
    // Queda de 25%: 1,25 × 0,75 = 0,9375, retorno de −6,25%.
    g: 48,
    r: 3,
    antes: 'Uma carteira de R$ 1.500 sobe 15% e depois cai 10%.',
    q: 'A carteira de ações de Renato, de R$ 8.000, sobe 25% e depois cai 10%.',
    items: [
      'A alta leva a carteira a R$ 10.000.',
      'O retorno acumulado é de 15%.',
      'A queda retira R$ 1.000.',
    ],
    h: 'A queda é calculada sobre os R$ 8.000 ou sobre o valor depois da alta?',
    ask: 'Se a queda fosse de 25%, qual seria o retorno acumulado?',
    proof: ['0%.', '−25%.', '−6,25%.'],
  },
]
