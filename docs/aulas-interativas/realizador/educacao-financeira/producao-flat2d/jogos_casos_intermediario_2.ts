// Casos próprios do intermediário de finanças do Realizador, jogos 13 a 24 (revisão de 22/12/2026, aplicados
// por jogos_dicas_intermediario_20261222.ts). Cada rodada aqui repetia a do Visionário de antes da revisão (e a
// do Arquiteto) com a mesma situação e os mesmos números; 15.3 e 24.2 só trocavam "turma" por "coletivo" ou
// "equipe". Agora cada uma tem situação de adulto e números próprios, diferentes também dos casos novos do
// Visionário, com a mesma mecânica, o mesmo accepted e a alternativa certa na mesma posição. Nos relatórios,
// as frases mantêm o padrão de verdadeiras e falsas; nas fichas em linhas, a linha i pede a mesma ficha de antes.
// FONTES_I2 refaz o "Investigar o caso" dos jogos sem teste numérico pelo relatório novo.
import type { Caso, Fontes, Palavra } from './jogos_casos_intermediario_tipos'

export const CASOS_I2: Caso[] = [
  {
    // Bilhetes: Meta Selic, IPCA, Taxa DI, nesta ordem.
    g: 13,
    r: 1,
    antes: 'A redação misturou três indicadores. Reconstrua a legenda da notícia.',
    q: 'O informativo do sindicato misturou três indicadores. Reconstrua a legenda de cada nota.',
    facts: [
      'Na reunião de quarta, o Copom levou a meta para 11,25% ao ano.',
      'O IBGE divulgou que os preços pagos pelas famílias subiram 0,4% no mês.',
      'A aplicação automática da conta de Fernanda rende 95% do CDI.',
    ],
  },
  {
    // Linha A → Meta Selic; linha B → IPCA (accepted [1, 0]). Certa: 0.
    g: 13,
    r: 2,
    antes: 'Um jornal publica duas altas de 0,5. Qual indicador aparece em cada linha?',
    q: 'No grupo de mensagens do trabalho, duas notícias trazem o número 0,75. Qual indicador aparece em cada linha?',
    rows: [
      'O Copom elevou a meta em 0,75 ponto percentual.',
      'Os preços ao consumidor subiram 0,75% no mês.',
    ],
    ask: 'A alta da meta garante que um aluguel corrigido pelo IPCA subirá 0,75% no mês seguinte?',
    proof: [
      'Não. Os preços dependem de vários fatores e reagem com atraso.',
      'Sim, porque os dois números já coincidiram.',
      'Sim, basta repetir a variação da meta.',
    ],
    cue: 'A decisão sobre juros age aos poucos no crédito e no consumo. Onde se mede a variação dos preços?',
  },
  {
    // Padrão F, V, V. Certa: 1 (o índice de preços do IBGE).
    g: 13,
    r: 3,
    antes:
      'O Copom subiu a meta da Selic. A manchete concluiu que a inflação do mês já tinha aumentado na mesma proporção.',
    q: 'O Copom manteve a meta da Selic. Um influenciador de finanças concluiu que os preços do mês ficaram parados.',
    items: [
      'Manter a meta prova que os preços não mudaram.',
      'A decisão trata da taxa básica de juros.',
      'Para saber a inflação do mês, é preciso consultar um índice de preços.',
    ],
    h: 'Separe a decisão tomada na reunião da medição feita nos preços das compras.',
    ask: 'Gilberto quer saber quanto subiram os preços das famílias no mês antes de negociar um reajuste. Que dado deve consultar?',
    proof: [
      'A taxa do cheque especial.',
      'O índice de preços do período, divulgado pelo IBGE.',
      'A meta Selic mantida pelo Copom.',
    ],
    cue: 'Que instituição mede os preços ao consumidor, e em qual série?',
  },
  {
    // Bilhetes: PIB, Distribuição, Bem-estar, nesta ordem.
    g: 14,
    r: 1,
    antes:
      'A cidade produziu mais, mas a renda continua baixa em alguns bairros. Separe as evidências.',
    q: 'O município produziu mais, mas muitos trabalhadores ainda passam duas horas no ônibus. Separe as evidências do relatório.',
    facts: [
      'Os serviços e mercadorias finais feitos no município somaram R$ 4 bilhões.',
      'Os 10% com maior renda ficaram com 45% de tudo o que foi recebido.',
      'Tempo de deslocamento até o trabalho e acesso a saneamento.',
    ],
  },
  {
    // Linha A → PIB; linha B → Distribuição (accepted [0, 1]). Certa: 2.
    g: 14,
    r: 2,
    antes: 'Qual série usar para verificar cada afirmação sobre a cidade?',
    q: 'Duas frases do boletim da prefeitura precisam de checagem. Que série confere cada uma?',
    rows: [
      'O valor dos serviços e mercadorias produzidos subiu 2% acima da inflação.',
      'Os 10% de menor renda passaram a receber uma parte menor do total.',
    ],
    ask: 'Que comparação ajuda a saber se a renda ficou mais bem dividida?',
    proof: [
      'O PIB de um único ano.',
      'A quantidade de lojas abertas no centro.',
      'A parte de cada faixa de renda em anos diferentes.',
    ],
    cue: 'Crescer o total e dividir o total são perguntas diferentes. Que dado acompanha os mesmos grupos no tempo?',
  },
  {
    // Padrão V, V, F. 18% de 500 milhões = 90 milhões; 15% de 640 milhões = 96 milhões: aumentou 6 milhões.
    // Certa: 0.
    g: 14,
    r: 3,
    antes:
      'O PIB real da cidade cresceu 4%. A parcela da renda recebida pelos moradores mais pobres caiu de 15% para 12%.',
    q: 'O PIB real do município cresceu 5%. A fatia da renda dos 30% mais pobres caiu de 18% para 15%.',
    items: [
      'A produção do município aumentou.',
      'Esse grupo ficou com uma fatia menor da renda.',
      'Todo trabalhador teve 5% de aumento.',
    ],
    h: 'Separe o que aconteceu com a produção do que aconteceu com a fatia de cada grupo.',
    ask: 'A renda total passou de R$ 500 milhões para R$ 640 milhões. Como mudou o valor em reais recebido por esse grupo?',
    proof: ['Aumentou R$ 6 milhões.', 'Diminuiu R$ 6 milhões.', 'Ficou em R$ 90 milhões.'],
    cue: 'Cada porcentagem vale sobre o total do próprio ano. Faça uma conta para cada ano antes de comparar.',
  },
  {
    // 600 + 50 = 650 de alta (2.000 → 2.650). Bilhetes: Aporte, Rendimento, Meta.
    g: 15,
    r: 1,
    antes: 'O caixa tinha R$ 10 e passou a R$ 15. Identifique a origem de cada registro.',
    q: 'A reserva de emergência de Kátia passou de R$ 2.000 para R$ 2.650. Identifique a origem de cada registro.',
    facts: [
      'Ela transferiu R$ 600 da rescisão do emprego antigo.',
      'O extrato mostra R$ 50 de rendimento creditado.',
      'Ela quer juntar R$ 9.000 até o fim do ano.',
    ],
  },
  {
    // Alta de 60; 45 de depósito: 15 de rendimento. Linha A → Aporte; B → Rendimento. Certa: 1.
    g: 15,
    r: 2,
    antes: 'Dois saldos subiram de R$ 10 para R$ 15. O que explica cada alta?',
    q: 'Duas contas subiram de R$ 2.000 para R$ 2.060. O que explica cada alta?',
    rows: [
      'Jorge mandou R$ 60 do salário para uma conta que não paga juros.',
      'Ninguém mexeu na conta, e o extrato registrou R$ 60 de rendimento.',
    ],
    ask: 'E se R$ 45 dessa alta fossem depósito, sem saques nem tarifas?',
    proof: [
      'O depósito passaria a ser R$ 60.',
      'Os outros R$ 15 seriam rendimento no modelo.',
      'Os R$ 60 inteiros seriam juros.',
    ],
    cue: 'Tire da alta o que veio de fora. O que sobra foi produzido onde?',
  },
  {
    // Padrão V, V, F. 3.000 ÷ 2.500 = 1,2 (+20%). Juros de 100 sobre 2.500 = 4%; 400 ÷ 2.500 = 16%.
    // Certa: 2.
    g: 15,
    r: 3,
    antes:
      'O fundo do coletivo passou de R$ 10 para R$ 15 com um depósito de R$ 5. Não houve juros nem saques.',
    q: 'A conta reserva de Moisés, que não paga juros, passou de R$ 2.500 para R$ 3.000 com um depósito de R$ 500. Não houve saques.',
    items: ['O saldo cresceu 20%.', 'Não houve rendimento no período.', 'A aplicação rendeu 20%.'],
    h: 'Antes de falar em rendimento, veja se entrou dinheiro novo.',
    ask: 'Noutra conta, a mesma alta de R$ 500 sobre R$ 2.500 veio de R$ 100 de juros e R$ 400 de depósito. Que taxa incidiu sobre os R$ 2.500?',
    proof: ['20%.', '16%.', '4%.'],
    cue: 'Só uma parte da alta veio da aplicação. Compare essa parte com o saldo de partida.',
  },
  {
    // Bilhetes: Liquidez, Mercado, Crédito, nesta ordem.
    g: 16,
    r: 1,
    antes: 'A reserva será usada amanhã. Relacione cada obstáculo ao risco correspondente.',
    q: 'Rita conta com o dinheiro aplicado para pagar amanhã a caução do apartamento. Ligue cada obstáculo ao risco.',
    facts: [
      'A aplicação só deixa resgatar depois de 120 dias.',
      'O título valia menos na hora da venda antes do vencimento.',
      'A concessionária que emitiu a debênture não pagou na data combinada.',
    ],
  },
  {
    // Linha A → Liquidez; linha B → Mercado (accepted [1, 0]). Certa: 0.
    g: 16,
    r: 2,
    antes: 'O mesmo título foi usado em dois testes. Qual é o obstáculo em cada um?',
    q: 'Rita simulou dois resgates do mesmo título. Qual é o obstáculo em cada simulação?',
    rows: [
      'O resgate só é liberado no dia 120.',
      'Dá para vender hoje, mas por R$ 300 a menos do que ela pagou.',
    ],
    ask: 'Se a caução puder ser paga no dia 130, o que muda na primeira simulação?',
    proof: [
      'A liberação passa a caber no prazo, mas outros riscos continuam.',
      'O preço de venda fica garantido.',
      'O emissor fica proibido de atrasar.',
    ],
    cue: 'Ponha no calendário a liberação e o pagamento. Perder valor na venda é outra pergunta.',
  },
  {
    // Padrão V, F, V. Pedido no dia 120 + 5 dias = dia 125; vencimento no dia 122: três dias depois. Certa: 1.
    g: 16,
    r: 3,
    antes: 'A viagem será paga amanhã. Um título rende mais, mas só libera o resgate em 90 dias.',
    q: 'A caução do novo aluguel vence amanhã. Um CDB de Rita rende mais, mas só libera o resgate em 120 dias.',
    items: [
      'O CDB não resolve o pagamento de amanhã.',
      'A taxa maior encurta a carência.',
      'Olhar só a taxa não resolve o problema.',
    ],
    h: 'Compare o dia do pagamento com o dia em que o dinheiro fica livre. A taxa mexe nessas datas?',
    ask: 'A caução passou para o dia 122. Se o pedido sair no dia 120 e o dinheiro levar 5 dias para cair, qual é o efeito?',
    proof: [
      'Basta trocar por uma taxa maior.',
      'O dinheiro cai três dias depois do vencimento.',
      'O dinheiro cai dois dias antes.',
    ],
    cue: 'Depois do pedido, o dinheiro ainda leva alguns dias. Em que dia ele cai na conta?',
  },
  {
    // Bilhetes: Prefixado, Pós-fixado, Híbrido, nesta ordem.
    g: 17,
    r: 1,
    antes:
      'Uma regra está assinada. Isso basta para conhecer o valor final? Classifique os contratos.',
    q: 'Vanderlei recebeu três propostas para guardar o dinheiro da troca do carro. Ele já sabe o valor final de todas? Classifique os contratos.',
    facts: [
      '12,4% ao ano até o vencimento.',
      'Rende 97% do CDI acumulado.',
      'IPCA mais 6,1% ao ano.',
    ],
  },
  {
    // Linha A → Prefixado; linha B → Pós-fixado. Certa: 2.
    g: 17,
    r: 2,
    antes: 'A instituição manteve o prazo e trocou a cláusula. Como fica a regra?',
    q: 'O banco manteve o prazo da proposta de Vanderlei e trocou só a forma de remuneração. Como fica a regra?',
    rows: ['A taxa contratada é 12,4% ao ano.', 'A taxa passou a ser 97% do CDI.'],
    ask: 'O que Vanderlei já sabe ao assinar o segundo contrato?',
    proof: [
      'Quanto vai resgatar em reais.',
      'A inflação de todo o prazo.',
      'A fração do CDI combinada; o CDI ainda vai variar.',
    ],
    cue: 'Separe o que está escrito no contrato do que só será conhecido depois.',
  },
  {
    // Padrão F, V, V. Certa: 0.
    g: 17,
    r: 3,
    antes: 'O contrato paga 100% de um indicador variável. Ele rendeu 8% no período anterior.',
    q: 'A aplicação de Vanderlei paga 100% do CDI. Nos últimos 12 meses, o CDI acumulou 10,4%.',
    items: [
      'Os próximos 12 meses vão render 10,4%.',
      'A forma de calcular o rendimento já está combinada.',
      'O ganho futuro depende de como o CDI vai andar.',
    ],
    h: 'Separe a regra escrita no contrato do número de um período que já passou.',
    ask: 'O banco oferece trocar por 10,4% prefixados ao ano. Mantendo até o vencimento e com o banco pagando, o que muda?',
    proof: [
      'A taxa nominal fica conhecida, sem depender do CDI que virá.',
      'O ganho acima da inflação fica garantido.',
      'O valor de resgate antes do prazo fica fixo.',
    ],
    cue: 'Prefixar trava a taxa nominal. Inflação e resgate antecipado dependem do quê?',
  },
  {
    // Padrão F, V, V. 9% × 1,20 = 10,8%. Com CDI de 7%: 7% × 1,20 = 8,4% < 8,5%: o fixo vence por 0,1 ponto.
    // Certa: 2.
    g: 18,
    r: 3,
    antes:
      'Num único período, o CDI rendeu 10%. O modelo proporcional paga 110% dessa taxa, sem custos.',
    q: 'Num único período, o CDI rendeu 9%. O modelo proporcional paga 120% dessa taxa, sem custos.',
    items: [
      'O ganho é de 120% do capital.',
      'O fator 1,20 multiplica a taxa de referência.',
      'O ganho é de 10,8% do capital.',
    ],
    h: 'Escreva 120% como fator. Ele multiplica o dinheiro aplicado ou a taxa de referência?',
    ask: 'Um CDB concorrente paga 8,5% fixos. Se o CDI fechar em 7%, qual rende mais no modelo sem custos?',
    proof: [
      'O de 120% do CDI, por 1,5 ponto.',
      'Empatam em 8,5%.',
      'O fixo, por 0,1 ponto percentual.',
    ],
    cue: 'Primeiro descubra quanto rende o CDB pós-fixado com o CDI novo. Só então compare com a taxa fixa.',
  },
  {
    // Bilhetes: Crédito, Saque, Poupar, nesta ordem.
    g: 19,
    r: 1,
    antes: 'Houve um saque antes do aniversário. Organize os eventos na linha do extrato.',
    q: 'Heloísa sacou parte da poupança antes do aniversário do depósito. Organize os eventos na linha do extrato.',
    facts: [
      'O banco creditou o rendimento sobre o saldo que completou o mês.',
      'Ela tirou R$ 400 para pagar o conserto da geladeira.',
      'Todo dia 5, ela separa uma parte do salário.',
    ],
  },
  {
    // Linha A → Saque; linha B → Crédito (accepted [1, 0]). Certa: 0.
    g: 19,
    r: 2,
    antes:
      'Um depósito faz aniversário no dia 18. Classifique os registros de um extrato fictício.',
    q: 'O depósito que Heloísa fez num dia 12 completa o ciclo no dia 12 do mês seguinte. Classifique os dois registros.',
    rows: [
      'Dia 11, saída para pagar o conserto.',
      'Dia 12, entrada do rendimento sobre o saldo que ficou o mês todo.',
    ],
    ask: 'Se todo o depósito saísse no dia 11, o que aconteceria com ele?',
    proof: [
      'Ficaria sem o rendimento desse ciclo.',
      'Receberia o ciclo inteiro antes de sair.',
      'Ficaria preso até o dia 12.',
    ],
    cue: 'O banco deixa sacar antes do aniversário. Quem recebe o rendimento no dia do crédito?',
  },
  {
    // Padrão V, V, F. 1.200 − 400 = 800 no ciclo. Com saque de 900: 1.200 − 900 = 300. Certa: 1.
    g: 19,
    r: 3,
    antes:
      'Um depósito de R$ 300 faz aniversário amanhã. Hoje saíram R$ 100. O restante segue na poupança.',
    q: 'Um depósito de R$ 1.200 na poupança de Heloísa faz aniversário amanhã. Hoje ela sacou R$ 400. O resto continua lá.',
    items: [
      'Ela podia sacar antes do aniversário.',
      'R$ 800 continuam no ciclo.',
      'O saque garante o rendimento sobre os R$ 1.200.',
    ],
    h: 'Separe o que saiu hoje do que fica na conta até amanhã.',
    ask: 'E se ela sacasse R$ 900 hoje, deixando o resto até amanhã? Que parte completa o ciclo?',
    proof: ['R$ 1.200.', 'R$ 300.', 'R$ 900.'],
    cue: 'Quanto do depósito ainda estará na conta quando o ciclo fechar?',
  },
  {
    // Bilhetes: Educa+, RendA+, Prefixado, nesta ordem.
    g: 20,
    r: 1,
    antes: 'Organize três fichas do Tesouro pelo fluxo previsto, mantendo os títulos até o fim.',
    q: 'No simulador do Tesouro, Rita compara três títulos pelo jeito de pagar, sem vender nenhum antes do fim.',
    facts: [
      'O curso superior do filho vai precisar de renda por cinco anos.',
      'Ela quer um complemento mensal na aposentadoria por vinte anos.',
      'Ela quer receber tudo de uma vez em 2031, com taxa já conhecida.',
    ],
  },
  {
    // 60 meses = 5 anos; 240 meses = 20 anos. Linha A → Educa+; B → RendA+. Certa: 2.
    g: 20,
    r: 2,
    antes: 'O grupo quer identificar as fichas pela duração da fase de renda.',
    q: 'No simulador, Rita vê duas fases de renda. Qual título corresponde a cada uma?',
    rows: [
      'São 60 depósitos mensais e depois a renda acaba.',
      'Os depósitos mensais seguem por 240 meses.',
    ],
    ask: 'O segundo título paga por quatro vezes mais meses. Isso garante quatro vezes mais dinheiro por mês?',
    proof: [
      'Sim, o valor mensal cresce com o prazo.',
      'Sim, porque o Tesouro é o mesmo emissor.',
      'Não. Ainda falta comparar o valor de cada pagamento.',
    ],
    cue: 'Saber quantos pagamentos existem diz quanto vale cada um?',
  },
  {
    // Padrão V, F, V. Mensalidades de março a setembro, antes da parcela de outubro: 7. Certa: 0.
    g: 20,
    r: 3,
    antes:
      'Um título prevê pagamentos mensais por cinco anos após a conversão. O primeiro pagamento ainda não ocorreu.',
    q: 'O título que Rita comprou para o curso do filho paga 60 parcelas mensais depois da conversão. Nenhuma parcela chegou ainda.',
    items: [
      'O desenho é o do Educa+.',
      'A compra já garante renda mensal desde hoje.',
      'A fase de renda tem 60 pagamentos.',
    ],
    h: 'Separe o dia da compra do dia do primeiro pagamento. Cinco anos são quantos meses?',
    ask: 'O curso começa em março, mas a primeira parcela só cai em outubro. Quantas mensalidades precisam de outra fonte até lá?',
    proof: ['Sete.', 'Oito.', 'Nenhuma, pois a renda dura cinco anos.'],
    cue: 'Conte as mensalidades que vencem antes de a primeira parcela cair.',
  },
  {
    // Bilhetes: Credor, Sócio, Emissor, nesta ordem.
    g: 21,
    r: 1,
    antes: 'Uma empresa emitiu debêntures e ações. Identifique o vínculo de cada documento.',
    q: 'Uma rede de hospitais lançou debêntures e ações. Identifique o vínculo de cada parte.',
    facts: [
      'Cláudio comprou uma debênture da rede.',
      'Ivone comprou ações da companhia na bolsa.',
      'A rede assinou a dívida ao lançar o título.',
    ],
  },
  {
    // Linha A → Credor; linha B → Sócio. Certa: 1.
    g: 21,
    r: 2,
    antes: 'Uma mesma empresa busca recursos. Qual é o papel de quem compra em cada emissão?',
    q: 'Cláudio e Ivone investiram na mesma rede de hospitais, cada um num papel. Qual é o direito de cada um?',
    rows: [
      'Receberá juros a cada semestre e o valor investido no vencimento.',
      'Vota em assembleia e fica com uma fatia do lucro que for distribuído.',
    ],
    ask: 'A debênture de Cláudio era conversível e ele pediu a conversão em ações. O que mudou?',
    proof: [
      'A debênture virou poupança.',
      'Nessa parte, Cláudio passou a participar do capital.',
      'Nessa parte, a dívida continua igual.',
    ],
    cue: 'Depois da conversão, Cláudio ainda tem o que cobrar da rede?',
  },
  {
    // Padrão V, F, V. Certa: 2.
    g: 21,
    r: 3,
    antes:
      'A empresa emitiu uma debênture sem conversão. O contrato estabelece juros e vencimento.',
    q: 'A rede de hospitais emitiu uma debênture simples, sem conversão. A escritura fixa juros de 13% ao ano e vencimento em 2030.',
    items: [
      'Quem compra vira credor da rede.',
      'A escritura dá direito a voto nas assembleias.',
      'Receber depende de a rede ter caixa para pagar.',
    ],
    h: 'Procure no documento o direito de quem compra. Uma dívida dá voto na empresa?',
    ask: 'A rede lança outra série, conversível em ações a partir de 2028. Hoje, antes de qualquer conversão, qual é o papel de quem compra?',
    proof: [
      'Acionista desde a compra.',
      'Fiador da dívida da rede.',
      'Credor, com a opção de virar acionista.',
    ],
    cue: 'Enquanto a troca não acontece, o que o papel garante a quem comprou?',
  },
  {
    // Bilhetes: Pode ter FGC, Fora do FGC, Cota de fundo, nesta ordem.
    g: 22,
    r: 1,
    antes: 'CDB, fundo e debênture estão na mesma corretora. Encaminhe cada ficha para análise.',
    q: 'No aplicativo de investimentos de Fernanda aparecem um CDB, uma debênture e um fundo. Encaminhe cada ficha para análise.',
    facts: [
      'CDB emitido por banco associado, com valor abaixo do teto.',
      'Debênture de uma concessionária de rodovias.',
      'Cotas de um fundo de renda fixa cheio de CDBs.',
    ],
  },
  {
    // Linha A → Pode ter FGC; linha B → Fora do FGC (accepted [1, 0]). Certa: 0.
    g: 22,
    r: 2,
    antes: 'Classifique pelo produto. Considere o banco associado e os limites atendidos.',
    q: 'Fernanda separa os produtos pelo tipo. O banco é associado e os limites estão folgados.',
    rows: [
      'CDB de banco comprado pelo aplicativo da corretora.',
      'Debênture da concessionária, comprada no mesmo aplicativo.',
    ],
    ask: 'E se Fernanda comprar a mesma debênture pelo aplicativo do banco dela?',
    proof: [
      'Muda o canal; a debênture continua fora do FGC.',
      'O banco passa a garantir a debênture.',
      'A debênture ganha cobertura de até R$ 250 mil.',
    ],
    cue: 'Quem emitiu o papel muda quando muda o aplicativo?',
  },
  {
    // Padrão F, V, V. Certa: 1.
    g: 22,
    r: 3,
    antes:
      'A mesma corretora oferece CDB elegível, debênture e cota de fundo. O anúncio destaca o FGC.',
    q: 'A corretora de Fernanda anuncia “investimentos com proteção do FGC” numa página que tem CDB, debênture e fundo.',
    items: [
      'Tudo o que aparece na página tem FGC.',
      'É preciso olhar produto por produto.',
      'Mesmo o CDB depende dos limites da garantia.',
    ],
    h: 'O anúncio fala da página inteira. O que Fernanda leva em cada compra?',
    ask: 'Fernanda decide comprar o CDB direto. O que conferir antes de contar com a garantia?',
    proof: [
      'Se a página também tem fundos.',
      'O tipo de produto, se o banco é associado e quanto ainda cabe nos limites.',
      'Só o nome da corretora.',
    ],
    cue: 'A vitrine vende. Quem garante o quê depende do papel e de quem o emitiu.',
  },
  {
    // Padrão V, V, F. Venda 1.100 − compra 1.200 = −100; + 150 = 50. Com dividendo de 64: 1.100 + 64 − 1.200 =
    // −36; 36 ÷ 1.200 = 3%. Distrator: 100 ÷ 1.200 ≈ 8,33%. Certa: 0.
    g: 23,
    r: 3,
    antes: 'Uma ação custou R$ 60, distribuiu R$ 8 e foi vendida por R$ 56. Ignore custos.',
    q: 'Um lote de ações custou R$ 1.200, pagou R$ 150 de dividendos e foi vendido por R$ 1.100. Ignore custos e impostos.',
    items: [
      'Na venda, o lote perdeu R$ 100.',
      'O resultado bruto ficou positivo em R$ 50.',
      'Os dividendos vão se repetir no próximo ano.',
    ],
    h: 'Junte o que entrou na venda e nos dividendos antes de comparar com a compra. O que garantiria o próximo pagamento?',
    ask: 'Se os dividendos tivessem sido de R$ 64, qual seria o retorno bruto sobre os R$ 1.200?',
    proof: ['Perda de 3%.', 'Ganho de 3%.', 'Perda de 8,33%.'],
    cue: 'Some a venda e o dividendo novo, tire a compra e compare o resultado com o dinheiro investido.',
  },
  {
    // Bilhetes: ETF, Índice, Bolsa, nesta ordem.
    g: 24,
    r: 1,
    antes:
      'Reconstrua a tela de consulta. Uma coisa é o fundo, outra é o indicador ou o ambiente de negociação.',
    q: 'Moisés monta um resumo para o grupo de investimentos do trabalho. Separe o fundo, o indicador e o lugar onde se negocia.',
    facts: [
      'Tem cotas e compra as ações de uma lista para seguir o desempenho dela.',
      'Número que mostra quanto variou uma carteira teórica.',
      'Ambiente onde as ofertas de compra e venda são fechadas.',
    ],
  },
  {
    // Linha A → ETF; linha B → Índice. Certa: 1.
    g: 24,
    r: 2,
    antes: 'A equipe acompanha uma carteira de referência e um fundo ligado a ela.',
    q: 'No aplicativo, Moisés vê um índice de ações e o ETF que tenta segui-lo.',
    rows: [
      'Cobra 0,3% ao ano de taxa de administração e tem cotas na bolsa.',
      'É recalculado durante o pregão a partir de uma carteira teórica.',
    ],
    ask: 'No ano, o ETF ficou um pouco abaixo do índice. Isso pode acontecer?',
    proof: [
      'Não. O índice garante o retorno do fundo.',
      'Sim. Taxas e diferenças na carteira mexem no resultado.',
      'Não. Fundo e índice são o mesmo papel.',
    ],
    cue: 'O fundo tenta copiar o índice. Copiar tem algum custo?',
  },
  {
    // Padrão V, V, F. 11% − 10,7% = 0,3 ponto percentual; as taxas tiraram 0,3 ponto. Certa: 2.
    g: 24,
    r: 3,
    antes:
      'Um ETF de ações tenta acompanhar um índice. O índice subiu 5% e a cota subiu 4,8% no período.',
    q: 'Um ETF de ações tenta seguir um índice. Em 12 meses, o índice subiu 11% e a cota do ETF, 10,7%.',
    items: [
      'A diferença foi de 0,3 ponto percentual.',
      'Índice e fundo cumprem papéis diferentes.',
      'A bolsa garante os 11% a todo cotista.',
    ],
    h: 'Meça a distância entre os dois em pontos percentuais. Um índice é promessa de alguém?',
    ask: 'O relatório do fundo mostra que as taxas tiraram 0,3 ponto percentual do retorno. Elas explicam a diferença?',
    proof: [
      'Não, faltam 3 pontos percentuais.',
      'Sim, e a diferença será igual todo ano.',
      'Sim, explicam a diferença nesses 12 meses.',
    ],
    cue: 'Ponha lado a lado o efeito das taxas e a diferença entre índice e cota. O que vale para outros anos?',
  },
]

// "Investigar o caso" do relatório (jogos sem teste numérico), pelo caso novo de cada jogo.
export const FONTES_I2: Fontes = {
  13: [
    'Fonte consultada',
    'Comunicado do Copom',
    'Divulgação do IPCA',
    'Registra a decisão de manter a meta da taxa básica de juros.',
    'Mostra a variação média dos preços pagos pelas famílias no mês.',
    'Juros',
    'Preços',
    'Manter a meta deixa a taxa básica no mesmo nível da reunião anterior.',
    'Uma cesta de R$ 800 com alta de 0,5% passa a custar R$ 804.',
  ],
  // 15% de 500 = 75; 15% de 640 = 96; 18% de 500 = 90 (milhões).
  14: [
    'Renda total no segundo ano',
    'R$ 500 milhões',
    'R$ 640 milhões',
    'Se o total não mudasse, 15% de R$ 500 milhões dariam R$ 75 milhões, abaixo dos R$ 90 milhões do primeiro ano.',
    'Com o total de R$ 640 milhões, 15% dão R$ 96 milhões, acima dos R$ 90 milhões do primeiro ano.',
    'Primeiro ano',
    'Segundo ano',
    'No primeiro ano, 18% de R$ 500 milhões eram R$ 90 milhões.',
    'A fatia agora é de 15%. O valor em reais depende do novo total.',
  ],
  // 120 + 1 = 121 < 122; 120 + 5 = 125 > 122.
  16: [
    'Prazo de crédito após o pedido',
    'Crédito em 1 dia',
    'Crédito em 5 dias',
    'Com o pedido no dia 120, o dinheiro cai no dia 121, antes da caução do dia 122.',
    'Com o mesmo pedido no dia 120, o dinheiro só cai no dia 125.',
    'Taxa maior',
    'Liberação antes',
    'Uma remuneração maior não antecipa o dia em que o dinheiro cai.',
    'Um título com liberação mais cedo pode deixar o dinheiro disponível a tempo.',
  ],
  17: [
    'Cláusula do contrato',
    '100% do CDI',
    '10,4% prefixados',
    'A fração está combinada, mas o CDI dos próximos meses ainda não é conhecido.',
    'A taxa nominal até o vencimento está definida, nas condições do contrato.',
    'Histórico',
    'Projeção',
    'Os 10,4% são de um período que já terminou.',
    'Uma estimativa para o próximo ano pode mudar e não vira regra do contrato.',
  ],
  20: [
    'Primeira parcela',
    'Março',
    'Outubro',
    'O curso começa em março. A primeira parcela cai junto com a primeira mensalidade.',
    'O curso começa em março. A primeira parcela só cai em outubro.',
    'Educa+',
    'RendA+',
    'Cinco anos de parcelas mensais depois da conversão.',
    'Vinte anos de parcelas mensais depois da conversão.',
  ],
  21: [
    'Conversão em ações',
    'Antes de converter',
    'Depois de converter',
    'Na debênture conversível, a opção de trocar por ações ainda não foi usada.',
    'A parte convertida passou a ser participação no capital da rede.',
    'Debênture simples',
    'Ação',
    'Quem compra tem direito de receber juros e o valor investido nas datas da escritura.',
    'Quem compra participa do capital. Os dividendos não são garantidos.',
  ],
  22: [
    'Como Fernanda aplicou',
    'CDB direto',
    'Cota de fundo',
    'Dá para conferir o produto, o banco emissor e os limites da garantia do CDB.',
    'Fernanda teria uma cota. Os CDBs da carteira do fundo não passam a garantia para a cota.',
    'Banco emissor',
    'Corretora',
    'Quem emitiu o CDB é o banco. A garantia segue as regras do FGC.',
    'A corretora só distribui. Ela também vende papéis sem garantia.',
  ],
  // 11% − 10,7% = 0,3 ponto.
  24: [
    'Relatório do ETF',
    'Taxas',
    'Composição',
    'Em 12 meses, as taxas tiraram 0,3 ponto percentual do resultado que seria de 11%.',
    'Se a carteira do fundo tiver pesos diferentes dos do índice, o resultado pode se afastar um pouco.',
    'Índice',
    'Cota',
    'A carteira teórica subiu 11% em 12 meses.',
    'A cota subiu 10,7%. O relatório completo ajuda a explicar a diferença.',
  ],
}

// O caderno dos jogos 13 a 24 continua coerente com os casos novos: nenhuma definição citava a situação antiga
// nem dava a resposta das rodadas novas.
export const PALAVRAS_I2: Palavra[] = []
