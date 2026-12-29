// Continuação de jogos_casos_intermediario.ts: jogos 25 a 48 do intermediário de finanças do Visionário.
import type { Caso } from './jogos_casos_tipos'

export const CASOS_I2: Caso[] = [
  {
    // 560 − 15 = 545, o preço da cesta: poder de compra igual. Taxa de 25: 535 ÷ 545 − 1 ≈ −1,83%.
    g: 25,
    r: 3,
    antes: 'R$ 100 viraram R$ 112 antes de uma tarifa de R$ 6. A cesta de R$ 100 passou a R$ 106.',
    q: 'O dinheiro do estágio de Bia passou de R$ 500 para R$ 560 antes de uma taxa de R$ 15. A cesta de R$ 500 passou a R$ 545.',
    items: [
      'O ganho bruto foi de R$ 60.',
      'O ganho real líquido foi de 9%.',
      'O poder de compra líquido ficou igual.',
    ],
    h: 'Comece pelo saldo depois da taxa. Quantas cestas esse dinheiro compra?',
    ask: 'Se a taxa subir para R$ 25, o saldo ainda compra uma cesta inteira?',
    proof: [
      'Não. A perda é de exatamente 2%.',
      'Não. A perda real fica perto de 1,83%.',
      'Sim. Há R$ 10 de ganho real.',
    ],
    cue: 'Refaça o saldo depois da taxa nova e compare com o preço da cesta.',
  },
  {
    g: 27,
    r: 1,
    antes:
      'Uma oferta de R$ 40 exige frete, mensalidade e um código do celular. Separe os alertas.',
    q: 'Um curso on-line de R$ 90 tem taxa de matrícula, mensalidade e um pedido estranho no chat. Separe os alertas.',
    facts: [
      'Taxa de matrícula de R$ 20, paga uma vez.',
      'Mensalidade obrigatória de R$ 35.',
      'O atendente pede o código que chegou por SMS.',
    ],
  },
  {
    g: 27,
    r: 2,
    antes: 'O mesmo preço de R$ 8 aparece em dois contratos. Como entra no total?',
    q: 'O mesmo valor de R$ 20 aparece em dois contratos. Como entra no total?',
    rows: [
      'Uma taxa paga na matrícula, sem renovação.',
      'Uma cobrança por mês durante o semestre.',
    ],
    ask: 'Para cancelar, o chat pede o seu código de acesso. Como agir?',
    proof: [
      'Responder pelo link enviado no chat.',
      'Sair do chat e usar o canal oficial que você já conhece.',
      'Passar o código e depois trocar a senha.',
    ],
    cue: 'Código de acesso é segredo. Onde se confirmam custo e cancelamento com segurança?',
  },
  {
    // A: 90 + 20 + 4 × 35 = 250; B: 240. Com três mensalidades: 90 + 20 + 105 = 215, R$ 25 abaixo de B.
    g: 27,
    r: 3,
    antes:
      'A custa R$ 40, mais R$ 8 de entrega e três mensalidades obrigatórias de R$ 6. B custa R$ 62 no total.',
    q: 'O curso A custa R$ 90, mais R$ 20 de matrícula e quatro mensalidades obrigatórias de R$ 35. O curso B custa R$ 240 no total.',
    items: ['A é mais barato por ter etiqueta menor.', 'A soma R$ 250.', 'B custa R$ 10 a menos.'],
    h: 'Separe o preço e a matrícula das mensalidades. Quantas vezes aparece cada valor?',
    ask: 'A passa a permitir cancelar sem multa depois da terceira mensalidade. Qual é o custo mínimo de A em relação a B?',
    proof: ['A custa R$ 10 a mais.', 'B economiza R$ 25.', 'A economiza R$ 25.'],
    cue: 'Com o prazo mínimo novo, quantas mensalidades A cobra de verdade?',
  },
  {
    // 1.296 − 1.200 = 96. Corrigido: 1.272 − 1.200 = 72.
    g: 28,
    r: 3,
    antes:
      'A questão pede os juros. No rascunho, o capital é R$ 300 e o saldo final é R$ 336, sem aportes nem saques.',
    q: 'A questão pede os juros em reais. No rascunho de Caio, o capital é R$ 1.200 e o saldo final é R$ 1.296, sem aportes nem saques.',
    items: [
      'A resposta deve ser em reais.',
      'Os juros são R$ 96.',
      'A resposta pedida é R$ 1.296.',
    ],
    h: 'A questão pede o que foi ganho ou tudo o que ficou no fim?',
    ask: 'O extrato corrigido mostra R$ 1.272. O que responder, se a pergunta continua pedindo os juros em reais?',
    proof: ['R$ 1.272.', 'R$ 72.', '6%.'],
    cue: 'Releia a unidade pedida. Os juros são o saldo inteiro ou só o que cresceu?',
  },
  {
    g: 29,
    r: 1,
    antes: 'Reconstrua o painel de supervisão financeira. Observe o setor de cada caso.',
    q: 'Pedro monta um painel de quem supervisiona cada caso do noticiário.',
    facts: [
      'Um banco digital foi fiscalizado.',
      'Um fundo de investimento divulgou informações erradas.',
      'Uma seguradora de celulares demorou a pagar.',
    ],
  },
  {
    g: 29,
    r: 2,
    antes:
      'O painel já mostra a Previc na previdência complementar fechada. Complete os dois outros campos.',
    q: 'O painel de Pedro já mostra a Previc nos fundos de pensão fechados. Complete os outros dois campos.',
    rows: [
      'Fiscalizar o banco onde Pedro recebe o salário.',
      'Supervisionar uma oferta de ações na bolsa.',
    ],
    ask: 'O seguro do celular de Pedro negou um pedido. Que órgão cuida desse campo?',
    proof: ['Previc.', 'CVM.', 'Susep.'],
    cue: 'Qual é a atividade supervisionada: banco, mercado de ações, seguro ou fundo de pensão?',
  },
  {
    g: 29,
    r: 3,
    antes:
      'Um guia atribuiu seguros privados à Susep, previdência complementar fechada à Previc e bancos comerciais à CVM.',
    q: 'Um resumo atribuiu seguros privados à Susep, fundos de pensão fechados à Previc e bancos digitais à CVM.',
    items: [
      'A indicação da Susep está certa.',
      'A supervisão dos bancos indicada está certa.',
      'A indicação da Previc está certa.',
    ],
    h: 'Compare os setores. Supervisionar ações e fundos é o mesmo que fiscalizar bancos?',
    ask: 'A linha agora trata de uma empresa que vende ações na bolsa. Qual órgão cabe nela?',
    proof: ['CVM.', 'Previc.', 'Susep.'],
    cue: 'Separe quem cuida do mercado de valores mobiliários de quem cuida de seguros e de fundos de pensão.',
  },
  {
    g: 30,
    r: 1,
    antes: 'O contrato usa três siglas. Ligue cada uma à sua função.',
    q: 'O contrato do primeiro investimento de Nina usa três siglas. Ligue cada uma à função.',
    facts: [
      'O CDB paga um percentual dessa taxa entre bancos.',
      'Índice de preços ao consumidor medido pelo IBGE.',
      'Parte da regra de rendimento da poupança.',
    ],
  },
  {
    g: 30,
    r: 2,
    antes: 'Dois informes trazem 6% no ano. Qual referência cada um descreve?',
    q: 'Dois informes trazem 4,5% no ano. Que referência cada um descreve?',
    rows: [
      'Taxa entre bancos acumulada que remunera o CDB.',
      'Variação dos preços ao consumidor medida pelo IBGE.',
    ],
    ask: 'O mesmo número torna os dois indicadores equivalentes?',
    proof: [
      'Sim, todo índice mede preços.',
      'Não, eles medem coisas diferentes.',
      'Sim, basta comparar o número.',
    ],
    cue: 'O que cada série mede? Juros e preços podem coincidir num ano e se separar no outro.',
  },
  {
    g: 30,
    r: 3,
    antes: 'Uma ficha chama o IPCA de indicador de inflação e diz que CDI e TR são a mesma taxa.',
    q: 'No resumo de Nina, o IPCA aparece como inflação ao consumidor, e CDI e TR aparecem como a mesma taxa.',
    items: [
      'O IPCA foi descrito do jeito certo.',
      'Dá para trocar CDI por TR em qualquer conta.',
      'A sigla TR significa Taxa Referencial.',
    ],
    h: 'Ache a taxa ligada aos empréstimos entre bancos e a referência que entra na regra da poupança.',
    ask: 'O CDB muda para IPCA mais 6% ao ano. Que dado falta para calcular o ganho nominal?',
    proof: ['A TR do último dia.', 'O CDI de hoje.', 'O IPCA acumulado no prazo.'],
    cue: 'O índice do contrato diz qual série consultar. E em que período?',
  },
  {
    g: 31,
    r: 1,
    antes: 'Um depósito faz aniversário no dia 12. O extrato mostra três informações distintas.',
    q: 'Um depósito de Lara na poupança faz aniversário no dia 28. O extrato mostra três informações.',
    facts: [
      'O aplicativo deixa sacar hoje, dia 25.',
      'Entrou o rendimento do ciclo anterior.',
      'Ainda faltam três dias para fechar o ciclo.',
    ],
  },
  {
    g: 31,
    r: 2,
    antes: 'O saldo continua disponível. Qual informação cada comprovante confirma?',
    q: 'O saldo de Lara continua disponível. O que cada comprovante confirma?',
    rows: [
      'Dia 27, o aplicativo libera o resgate.',
      'Dia 28, o extrato mostra o rendimento lançado.',
    ],
    ask: 'Sacar metade no dia 27 afeta qual parte no ciclo em curso?',
    proof: [
      'A metade que saiu antes de fechar o ciclo.',
      'Todo o saldo que ficou até o dia 28.',
      'Só depósitos futuros.',
    ],
    cue: 'A parte que saiu e a que ficou cumpriram o mesmo prazo?',
  },
  {
    g: 31,
    r: 3,
    antes:
      'Um saque ocorreu no dia 9, antes do aniversário do depósito no dia 10. Nenhum rendimento do ciclo foi lançado no dia 9.',
    q: 'Lara sacou no dia 27, antes do aniversário do depósito, no dia 28. Nenhum rendimento do ciclo entrou no dia 27.',
    items: [
      'A falta de rendimento no dia 27 prova um erro.',
      'Havia acesso ao dinheiro.',
      'O saque veio antes do crédito do ciclo.',
    ],
    h: 'Coloque o saque e o aniversário em ordem. O ciclo já tinha terminado no dia 27?',
    ask: 'O extrato do dia 28 mostra rendimento sobre o saldo que ficou. Isso prova que a parte sacada também rendeu no ciclo?',
    proof: [
      'Sim, todo saque gera rendimento proporcional.',
      'Não. É preciso ver sobre qual saldo o crédito foi calculado.',
      'Sim, todo o valor inicial rendeu.',
    ],
    cue: 'A data do lançamento e o saldo usado na conta são informações diferentes.',
  },
  {
    g: 32,
    r: 1,
    antes: 'As fichas perderam o nome. Identifique a regra de cada título público.',
    q: 'As fichas da simulação de Igor perderam o nome. Identifique a regra de cada título público.',
    facts: [
      'Fixa 11,8% ao ano na compra.',
      'Rende conforme a taxa básica de juros.',
      'Soma a inflação a uma taxa definida.',
    ],
  },
  {
    g: 32,
    r: 2,
    antes: 'Suponha títulos sem cupons, mantidos até o vencimento e sem custos.',
    q: 'Igor supõe títulos sem cupons, mantidos até o vencimento e sem custos.',
    rows: ['A taxa nominal ficou combinada na compra.', 'O rendimento acompanha a taxa básica.'],
    ask: 'E se Igor vender o prefixado antes do vencimento?',
    proof: [
      'A taxa contratada vale em qualquer venda.',
      'Ele passa a seguir o IPCA.',
      'O preço do dia pode mudar o resultado.',
    ],
    cue: 'A taxa combinada vale até o vencimento. E o preço de quem compra antes?',
  },
  {
    // 1,05 × 1,03 = 1,0815: 8,15%.
    g: 32,
    r: 3,
    antes:
      'A ficha X diz 9% ao ano. Y acompanha a Selic. Z combina IPCA e taxa fixa. Considere os títulos até o vencimento.',
    q: 'A ficha X diz 11% ao ano. Y acompanha a Selic. Z combina IPCA e taxa fixa. Todos ficam até o vencimento.',
    items: [
      'X tem taxa nominal prefixada.',
      'Z tem uma parte ligada aos preços.',
      'Y garante hoje o valor final em reais.',
    ],
    h: 'Procure a taxa que já ficou fixa e as duas referências que ainda podem mudar.',
    ask: 'Em Z, o IPCA foi 5% e a taxa real, 3% no ano. Qual o ganho nominal bruto pelo produto dos fatores?',
    proof: ['8,15%.', '8% exatos.', '2%.'],
    cue: 'Escreva cada taxa como fator e combine os dois fatores. Depois volte para porcentagem.',
  },
  {
    g: 33,
    r: 1,
    antes:
      'Uma família simulada organizou a renda futura. Relacione os documentos às fases e aos produtos.',
    q: 'Júlia organizou a renda futura da família. Relacione os documentos às fases e aos produtos.',
    facts: [
      'Sessenta parcelas depois da conversão.',
      'Duzentas e quarenta parcelas depois da conversão.',
      'Os anos de compras para formar a reserva.',
    ],
  },
  {
    // 240 − 36 = 204.
    g: 33,
    r: 2,
    antes: 'As séries começam juntas. Relacione a duração ao título.',
    q: 'As duas séries de Júlia começam juntas. Relacione a duração ao título.',
    rows: ['A série acaba no mês 60.', 'A série acaba no mês 240.'],
    ask: 'Depois de 36 pagamentos de cada título, quantos restam no RendA+?',
    proof: ['24 pagamentos.', '204 pagamentos.', '240 pagamentos.'],
    cue: 'Quantas parcelas a série longa tem ao todo? Quantas já saíram?',
  },
  {
    // 60 − 36 = 24; 240 − 36 = 204. Com 84 meses: o Educa+ acabou; 240 − 84 = 156.
    g: 33,
    r: 3,
    antes:
      'Duas séries de renda começaram no mesmo mês. Já foram feitos 48 pagamentos de cada uma. Educa+ prevê 60 e RendA+ prevê 240.',
    q: 'Duas séries de renda começaram no mesmo mês. Já saíram 36 pagamentos de cada. O Educa+ prevê 60 e o RendA+, 240.',
    items: ['Restam 24 no Educa+.', 'Restam 204 no RendA+.', 'As séries terminam juntas.'],
    h: 'Tire os 36 pagamentos já feitos de cada série, separadamente.',
    ask: 'Passaram 84 meses desde o primeiro pagamento. Quantas parcelas ainda faltam nos dois fluxos, somados?',
    proof: ['180.', '216.', '156.'],
    cue: 'Um dos fluxos já pode ter acabado. Confira cada série antes de somar.',
  },
  {
    g: 34,
    r: 1,
    antes:
      'A ficha simulada do Tesouro Reserva informa manutenção das 2h às 3h. Classifique os pedidos.',
    q: 'A ficha de treino do Tesouro Reserva informa manutenção das 23h às 23h40. Classifique os pedidos de Bia.',
    facts: [
      'Pedido às 23h15, durante a pausa.',
      'Pedido às 23h50 do mesmo dia.',
      'O terceiro pedido é de um Tesouro Prefixado.',
    ],
  },
  {
    g: 34,
    r: 2,
    antes: 'A janela fictícia do Reserva vai das 2h até antes das 3h. Onde cai cada horário?',
    q: 'Na ficha de treino, a pausa do Reserva vai das 23h até antes das 23h40. Onde cai cada horário?',
    rows: ['Pedido às 23h20.', 'Pedido às 23h45.'],
    ask: 'Essa pausa vale também, automaticamente, para o Tesouro Selic?',
    proof: [
      'É preciso consultar as condições desse título.',
      'Sim, todo título tem essa pausa.',
      'Sim, se o valor for igual.',
    ],
    cue: 'Os horários são de treino. Cada produto tem a sua ficha de condições?',
  },
  {
    // 23h10 + 25 min = 23h35, cinco minutos depois das 23h30.
    g: 34,
    r: 3,
    antes:
      'Uma tela de treino indica manutenção do Tesouro Reserva das 2h às 3h. Uma pessoa precisa do dinheiro às 2h30.',
    q: 'A tela de treino mostra manutenção do Tesouro Reserva das 23h às 23h40. Bia precisa do dinheiro às 23h30.',
    items: [
      'A necessidade cai dentro da pausa.',
      'Acesso amplo quer dizer operação sem interrupção.',
      'Vale conferir o crédito antes de depender do horário.',
    ],
    h: 'Compare 23h30 com o começo e o fim da pausa informada.',
    ask: 'A pausa termina às 23h10. O pedido é aceito na hora e o crédito leva 25 minutos. O pagamento chega a tempo?',
    proof: [
      'Sim, o fim da pausa já põe o dinheiro na conta.',
      'Não, chega 5 minutos tarde.',
      'Sim, chega 5 minutos antes.',
    ],
    cue: 'Some o tempo de crédito ao horário do pedido antes de comparar com o prazo.',
  },
  {
    g: 35,
    r: 1,
    antes:
      'Identifique a relação financeira. O setor financiado não dá ao credor a propriedade do bem.',
    q: 'Pedro estuda que relação cada documento cria. O setor financiado não dá ao credor a posse do bem.',
    facts: [
      'Letra ligada a financiamentos de imóveis.',
      'Letra ligada a créditos de produtores rurais.',
      'Escritura do apartamento no nome de quem comprou.',
    ],
  },
  {
    g: 35,
    r: 2,
    antes: 'A instituição emite duas letras de crédito. Qual sigla cabe em cada contrato?',
    q: 'O banco de Pedro emite duas letras de crédito. Que sigla cabe em cada contrato?',
    rows: ['O dinheiro financia a compra de casas.', 'O dinheiro financia a safra de café.'],
    ask: 'Quem tem LCI passa a receber aluguel de imóvel por causa dela?',
    proof: [
      'Sim, recebe todo o aluguel.',
      'Sim, vira dono de uma parte do imóvel.',
      'Não, tem um direito de crédito contra o banco.',
    ],
    cue: 'O setor do lastro e o direito de quem compra a letra são a mesma coisa?',
  },
  {
    g: 35,
    r: 3,
    antes:
      'Uma LCI tem lastro em crédito imobiliário. Uma LCA se relaciona ao agro. As duas foram emitidas pelo mesmo banco.',
    q: 'A LCI de Pedro tem lastro em crédito imobiliário e a LCA, no agro. As duas são do mesmo banco.',
    items: [
      'Quem tem a LCI é dono de um imóvel.',
      'O setor do lastro muda.',
      'O banco é o emissor nas duas.',
    ],
    h: 'Procure quem deve pagar em cada letra e compare os setores do lastro.',
    ask: 'A LCA passa a ser de outro banco, independente. O que muda na análise das duas letras?',
    proof: [
      'A exposição fica dividida entre dois emissores.',
      'A LCI vira propriedade de um imóvel.',
      'As duas letras ficam sem risco.',
    ],
    cue: 'Mudar o emissor muda a quem Pedro está emprestando. O lastro é outro dado.',
  },
  {
    g: 36,
    r: 1,
    antes: 'A última letra muda o contexto. Separe comprovantes de depósito e proteção.',
    q: 'Igor separou comprovantes de depósito e de proteção. A última ficha muda o contexto.',
    facts: [
      'Recibo emitido pela cooperativa de crédito da família.',
      'Recibo de depósito do banco digital.',
      'Fundo a consultar para o depósito elegível da cooperativa.',
    ],
  },
  {
    g: 36,
    r: 2,
    antes: 'Um recibo veio de um banco e outro de uma cooperativa. Use as fichas do caso.',
    q: 'Um recibo de Igor veio de um banco e outro, de uma cooperativa. Use as fichas do caso.',
    rows: [
      'Depósito na cooperativa de que a família é associada.',
      'Recibo de depósito de um banco associado ao FGC.',
    ],
    ask: 'Onde conferir a proteção do RDC dessa cooperativa?',
    proof: [
      'Na tabela de um índice de ações.',
      'Nas regras do FGCoop.',
      'Na carteira de um fundo imobiliário.',
    ],
    cue: 'Primeiro identifique a instituição e o produto. Depois, qual mecanismo cuida desse tipo de instituição?',
  },
  {
    g: 36,
    r: 3,
    antes:
      'A cooperativa emitiu RDC. Um banco emitiu RDB. Os dois oferecem a mesma remuneração anunciada.',
    q: 'Uma cooperativa emitiu um RDC e um banco, um RDB. Os dois anunciam a mesma taxa para Igor.',
    items: [
      'Taxa igual garante a mesma cobertura.',
      'Os emissores são de tipos diferentes.',
      'A proteção precisa ser consultada em cada mecanismo.',
    ],
    h: 'Dois produtos com a mesma taxa têm o mesmo emissor e a mesma cobertura?',
    ask: 'O comprovante corrigido diz RDB emitido por banco. Que mecanismo verificar, se o depósito for elegível?',
    proof: ['FGCoop.', 'Nenhum, porque a taxa é igual.', 'FGC.'],
    cue: 'A correção mudou o tipo de instituição. Que mecanismo cuida dela? Confira também a associação e os limites.',
  },
  {
    g: 37,
    r: 1,
    antes: 'O aplicativo agrupou tudo como protegido. Reconstrua a análise de cada posição.',
    q: 'O aplicativo de Nina marcou tudo como protegido. Refaça a análise de cada posição.',
    facts: [
      'CDB de banco associado, com todas as condições atendidas.',
      'Ações do próprio banco.',
      'CDB com o emissor escondido na tela.',
    ],
  },
  {
    g: 37,
    r: 2,
    antes: 'Considere R$ 5 mil em cada posição e saldo de cobertura suficiente.',
    q: 'Nina tem R$ 3 mil em cada posição e limite de cobertura de sobra.',
    rows: [
      'Depósito a prazo elegível no banco digital associado.',
      'Uma parte do capital desse mesmo banco, comprada na bolsa.',
    ],
    ask: 'Se o banco que emitiu a ação for associado ao FGC, o que muda?',
    proof: [
      'A ação continua fora da garantia.',
      'A ação vira um depósito elegível.',
      'O preço da ação ganha um piso.',
    ],
    cue: 'A garantia olha a instituição, o produto ou os dois?',
  },
  {
    // Depósitos de 15 + 45 = 60 mil; limite global livre de 50 mil: cobertos 50 mil.
    g: 37,
    r: 3,
    antes:
      'Há R$ 20 mil em ação e R$ 30 mil em CDB elegível de banco associado. O teto está livre.',
    q: 'O tio de Nina tem R$ 15 mil em ações e R$ 45 mil em CDB elegível de banco associado. O teto está livre.',
    items: [
      'Só os R$ 45 mil entram na conta da garantia.',
      'As ações continuam expostas ao mercado.',
      'Os R$ 60 mil têm a mesma proteção.',
    ],
    h: 'Separe a parte do negócio do crédito que o banco deve pagar.',
    ask: 'Os R$ 15 mil em ações viram CDB elegível. Se só restarem R$ 50 mil no limite global, quanto fica coberto?',
    proof: ['R$ 45 mil.', 'R$ 50 mil.', 'R$ 60 mil.'],
    cue: 'Some os depósitos e compare com o que ainda está livre no limite.',
  },
  {
    g: 38,
    r: 1,
    antes: 'Um anúncio de fundo promete renda. Classifique a carteira ou identifique o que falta.',
    q: 'Um anúncio de fundo promete renda mensal para Theo. Classifique a carteira ou veja o que falta.',
    facts: [
      'A carteira reúne salas comerciais alugadas.',
      'A política compra créditos de cooperativas agrícolas.',
      'O anúncio mostra só o último pagamento.',
    ],
  },
  {
    g: 38,
    r: 2,
    antes: 'O mesmo gestor criou dois fundos. Qual é o foco de cada carteira?',
    q: 'O mesmo gestor criou dois fundos que Theo pesquisou. Qual é o foco de cada carteira?',
    rows: ['Shoppings e galpões alugados.', 'Créditos de produtores de grãos.'],
    ask: 'Saber o setor do fundo revela o risco de concentração?',
    proof: [
      'Sim, todos os fundos do setor são iguais.',
      'Sim, o nome diz quantos ativos há.',
      'Não. É preciso ver os ativos, os pesos e os devedores.',
    ],
    cue: 'O regulamento mostra a proposta. Onde se vê de quem o fundo depende?',
  },
  {
    g: 38,
    r: 3,
    antes:
      'O FII tem seis galpões alugados à mesma empresa. O Fiagro tem créditos de vários produtores.',
    q: 'O FII que Theo olhou tem quatro salas alugadas à mesma empresa. O Fiagro tem créditos de vários produtores.',
    items: [
      'As salas dependem do mesmo inquilino.',
      'Quatro imóveis garantem quatro rendas independentes.',
      'É preciso ver o peso de cada produtor.',
    ],
    h: 'Conte os inquilinos diferentes. Um único atraso afetaria quantos contratos?',
    ask: 'As quatro salas passam a ter inquilinos independentes, com aluguéis iguais. Se um parar de pagar, que parte da renda prevista fica exposta?',
    proof: ['Um quarto.', 'Toda a renda.', 'Nenhuma parte.'],
    cue: 'Com contratos do mesmo valor, quanto pesa cada um? Diversificar reduz a concentração, mas não zera o risco.',
  },
  {
    g: 39,
    r: 1,
    antes: 'O código de negociação esconde o que há por trás. Leia os documentos.',
    q: 'O código de negociação esconde o que há por trás. Theo lê os documentos.',
    facts: [
      'Cotas de uma carteira que segue um índice de ações.',
      'Representa aqui uma ação negociada no exterior.',
      'A medida usada para comparar o desempenho do fundo.',
    ],
  },
  {
    g: 39,
    r: 2,
    antes: 'Separe o veículo de investimento daquilo que ele acompanha ou representa.',
    q: 'Theo separa o veículo de investimento daquilo que ele segue ou representa.',
    rows: [
      'Fundo que tenta seguir um índice de títulos públicos.',
      'Certificado negociado aqui, ligado a ações de fora.',
    ],
    ask: 'Se o primeiro fundo passar a seguir um índice de ações, continua sendo ETF?',
    proof: [
      'Não, vira BDR automaticamente.',
      'Sim. Mudam o índice e a exposição.',
      'Não, todo ETF é de renda fixa.',
    ],
    cue: 'O formato do fundo e o que ele segue são a mesma coisa?',
  },
  {
    g: 39,
    r: 3,
    antes:
      'Um ETF acompanha renda fixa. Outro acompanha ações. Um BDR representa ações de uma empresa no exterior.',
    q: 'Um ETF de Theo segue títulos públicos. Outro segue ações. Um BDR representa ações de uma empresa de tecnologia de fora.',
    items: [
      'Os dois ETFs podem reagir de jeitos diferentes.',
      'Todo ETF segue as mesmas ações.',
      'O certificado depende do ativo que representa.',
    ],
    h: 'Veja o que há por trás de cada código. O mesmo formato pode seguir índices diferentes.',
    ask: 'O relatório mostra a empresa de tecnologia dentro do ETF de ações, e o BDR também representa essa empresa. O que concluir?',
    proof: [
      'As carteiras são idênticas.',
      'O ETF de títulos públicos também segue essa empresa.',
      'Theo está exposto à mesma empresa por dois caminhos.',
    ],
    cue: 'Ter um ativo em comum torna as carteiras iguais? E o que se repete?',
  },
  {
    // 110 + 14 − 120 = 4; venda sozinha: −10. Com rendimento de 10: 110 + 10 − 120 = 0.
    g: 40,
    r: 3,
    antes: 'Uma cota foi comprada por R$ 80 e vendida por R$ 74. Distribuiu R$ 9, sem custos.',
    q: 'Theo comprou uma cota de fundo por R$ 120 e vendeu por R$ 110. Ela pagou R$ 14 de rendimentos, sem custos.',
    items: [
      'O prejuízo total foi de R$ 10.',
      'A venda, sozinha, perdeu R$ 10.',
      'O resultado bruto total foi positivo em R$ 4.',
    ],
    h: 'Calcule a queda da cota em reais e compare com o rendimento recebido.',
    ask: 'O rendimento pago muda para R$ 10. Qual é o retorno bruto da operação?',
    proof: ['Perda de R$ 10.', 'Zero.', 'Ganho de R$ 10.'],
    cue: 'Refaça a conta com o rendimento novo: o que entrou cobre a queda da cota?',
  },
  {
    // 70% de 7% = 4,9% ao ano; 70% de 8% = 5,6% ao ano (8% ainda está na faixa de até 8,5%).
    g: 41,
    r: 3,
    antes:
      'Para um depósito novo, a meta Selic fictícia é 8% ao ano. A regra usa 70% da meta antes da mensalização e da TR.',
    q: 'Para um depósito novo, a meta Selic do exemplo é 7% ao ano. A regra usa 70% da meta antes de dividir pelos meses e somar a TR.',
    items: [
      'A referência adicional anual é 4,9%.',
      'Ainda falta passar para o mês e juntar a TR.',
      'A conta recebe 4,9% a cada mês.',
    ],
    h: 'A conta pedida ainda é anual. O que falta fazer antes de falar em crédito mensal?',
    ask: 'A meta passa a ser 8% ao ano. Que referência usar antes de passar para o mês e somar a TR?',
    proof: ['5,6% ao ano.', '0,5% ao mês.', '8% ao mês.'],
    cue: '8% ainda está na faixa de até 8,5%? Então aplique a mesma regra à meta nova.',
  },
  {
    // 160 + 130 = 290 mil; 40 mil acima do teto do grupo. Grupos separados, janela de 220: 70 mil fora.
    g: 42,
    r: 3,
    antes:
      'Uma pessoa tem CDB de R$ 180 mil e RDB de R$ 90 mil elegíveis no mesmo conglomerado. Teto de R$ 250 mil e janela global livre.',
    q: 'O tio de Nina tem CDB de R$ 160 mil e RDB de R$ 130 mil, elegíveis, no mesmo conglomerado. Teto de R$ 250 mil e janela global livre.',
    items: [
      'Os créditos somam R$ 290 mil.',
      'R$ 40 mil passam do teto do grupo.',
      'Cada produto tem o seu teto de R$ 250 mil.',
    ],
    h: 'Há dois produtos. Conte quantos conglomerados aparecem antes de aplicar o teto.',
    ask: 'Os emissores passam a ser de grupos independentes. Se só restarem R$ 220 mil no limite global, quanto fica fora da cobertura neste modelo?',
    proof: ['R$ 40 mil.', 'Nada.', 'R$ 70 mil.'],
    cue: 'Confira os dois limites: o de cada grupo e o que resta na janela global. Vale o mais apertado.',
  },
  {
    // Faltam 1.800; 1.800 ÷ 12 = 150. Em 11 meses: 163,636..., arredondado para cima, R$ 163,64.
    g: 43,
    r: 3,
    antes: 'A equipe tem R$ 200 para uma meta de R$ 1.200 em oito meses. Não há juros.',
    q: 'Caio tem R$ 500 para uma meta de R$ 2.300, em doze meses, para o intercâmbio. Não há juros.',
    items: [
      'Faltam R$ 1.800.',
      'É preciso guardar R$ 190 por mês para chegar exatamente à meta.',
      'O aporte mensal exato é R$ 150.',
    ],
    h: 'A meta inclui os R$ 500 que Caio já tem. Quanto ainda falta formar?',
    ask: 'Se o prazo cair para onze meses, qual aporte mensal igual evita faltar dinheiro?',
    proof: ['R$ 209,09.', 'R$ 163,64.', 'R$ 163,63.'],
    cue: 'Divida o que falta pelos meses. Se não fechar nos centavos, para que lado arredondar sem faltar dinheiro?',
  },
  {
    // Compostos: 2.000 × 1,02³ = 2.122,42; simples: 2.120. Diferença ≈ 2,42.
    g: 44,
    r: 3,
    antes: 'R$ 1.000 rendem 1% ao mês por seis meses. Juros compostos, sem depósitos ou saques.',
    q: 'R$ 2.000 rendem 2% ao mês por três meses, a juros compostos, sem depósitos nem saques.',
    items: [
      'O saldo final é exatamente R$ 2.120.',
      'O primeiro mês rende R$ 40.',
      'O segundo mês rende R$ 40,80.',
    ],
    h: 'Compare o primeiro e o segundo mês. Multiplicar o primeiro juro por três respeita a base que muda?',
    ask: 'Se os juros fossem simples, quanto se deixaria de ganhar em três meses?',
    proof: ['Cerca de R$ 2,42.', 'R$ 120.', 'R$ 40.'],
    cue: 'Calcule o saldo final nos dois regimes e compare. Onde entram os juros anteriores?',
  },
  {
    // 1,08 ÷ 1,03 ≈ 1,0485 (+4,85%); 1,08 ÷ 1,10 ≈ 0,9818 (−1,82%).
    g: 45,
    r: 3,
    antes: 'Uma carteira sobe 10% e os preços sobem 5% no mesmo período. Sem taxas ou impostos.',
    q: 'A aplicação de Bia sobe 8% e os preços sobem 3% no mesmo período, sem taxas nem impostos.',
    items: [
      'O ganho real é de exatamente 5%.',
      'O ganho nominal supera a inflação.',
      'O ganho real fica perto de 4,85%.',
    ],
    h: 'Quanto da cesta de hoje o novo saldo compra? A diferença entre as taxas é exata ou aproximada?',
    ask: 'Se os preços subirem 10%, com o mesmo ganho nominal, qual será a variação real?',
    proof: ['Exatamente −2%.', 'Cerca de +1,82%.', 'Cerca de −1,82%.'],
    cue: 'Divida o fator do saldo pelo fator dos preços. O resultado fica acima ou abaixo de 1?',
  },
  {
    g: 46,
    r: 3,
    antes: 'O dinheiro só fica disponível no fim do mês 8. A conta vence no fim do mês 9.',
    q: 'O resgate do CDB de Caio só fica disponível no fim do mês 5. A mensalidade vence no fim do mês 6.',
    items: [
      'O dinheiro chega antes do vencimento.',
      'Sobra um mês de margem.',
      'A margem acaba com qualquer risco de perda.',
    ],
    h: 'A data de liberação diz quando o dinheiro chega. O que ela diz sobre o valor recebido?',
    ask: 'O resgate atrasa um mês e cai no mesmo dia do vencimento. Caio quer um mês de margem. O plano atende?',
    proof: [
      'Não. O dinheiro chega um mês depois da conta.',
      'Não. Paga no limite, sem a margem que ele quer.',
      'Sim. Ainda sobra um mês.',
    ],
    cue: 'Pagar no prazo e ter margem são condições diferentes. Até quando o dinheiro precisaria chegar?',
  },
  {
    // 3 × 900 = 2.700 g; 3 × 22 + 6 = 72. Com 5% de perda: 855 g úteis por saco; 3 sacos dão 2.565 g,
    // menos que 2.600; 4 sacos: 4 × 22 + 6 = 94.
    g: 47,
    r: 3,
    antes:
      'Um pacote tem 750 g e custa R$ 15. O pedido exige 2.200 g e o frete único é R$ 4. Sem perdas.',
    q: 'Um saco de 900 g de ração custa R$ 22. A ONG em que Lara é voluntária precisa de 2.600 g, e o frete único é R$ 6. Sem perdas.',
    items: [
      'Três sacos entregam 2.700 g.',
      'O frete deve ser somado três vezes.',
      'O pedido custa R$ 72.',
    ],
    h: 'Multiplique os gramas pelo número de sacos. Quantos pedidos foram feitos?',
    ask: 'Com perda de 5% em cada saco, qual o custo mínimo para entregar 2.600 g úteis?',
    proof: ['R$ 94.', 'R$ 72.', 'R$ 112.'],
    cue: 'Com a perda, quantos gramas úteis cada saco entrega? Some saco a saco e lembre que o frete é um só.',
  },
  {
    // 50 → 40: perda de 10, 20% de 50. Alta de 20% sobre 40: 48, ainda R$ 2 abaixo.
    g: 48,
    r: 3,
    antes: 'O preço de uma ação caiu de R$ 1.500 para R$ 1.200. Ignore distribuições e custos.',
    q: 'A ação que Theo comprou caiu de R$ 50 para R$ 40. Ignore dividendos e custos.',
    items: [
      'A perda é de R$ 10.',
      'Uma alta de 20% a partir de R$ 40 recupera tudo.',
      'A queda é de 20% do preço inicial.',
    ],
    h: 'Compare o preço de partida da queda com o preço de partida da recuperação.',
    ask: 'Depois da queda, o preço sobe 20%. Qual é o resultado frente à compra?',
    proof: ['Recuperou tudo.', 'Sobram R$ 2.', 'Ainda faltam R$ 2.'],
    cue: 'Sobre qual preço os 20% de alta são calculados? Compare o resultado com o preço de compra.',
  },
]
