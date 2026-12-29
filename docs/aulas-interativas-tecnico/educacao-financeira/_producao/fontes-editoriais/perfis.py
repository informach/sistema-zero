CORE_PAIRS = [
('O dinheiro e as instituições',['dinheiro','pagamentos']),
('Escolhas e organização',['necessidades','orcamento']),
('Comparar e planejar',['precos','metas']),
('Partes e mudanças de preço',['porcentagem','descontos']),
('O tempo e os juros',['juros-simples','juros-compostos']),
('Compromissos e preços',['credito','inflacao']),
('Entender a economia',['selic','pib']),
('Poupar com uma finalidade',['poupar','risco']),
('Conhecer a renda fixa',['renda-fixa','indexadores']),
('Poupança e títulos públicos',['poupanca','titulos-publicos']),
('Emissores e proteções',['cdb','garantias']),
('Participação e mercado',['acoes','bolsa']),
('Ler situações e continuar a preparação',['digital','prova'])]

PROFILES = [
dict(slug='faisca',name='Faísca',ages='5 a 6 anos',title='Dinheiro nas pequenas escolhas',level='Iniciação, anterior à elegibilidade usual da OLITEF',
 promise='Reconhecer usos do dinheiro, fazer escolhas concretas e começar a distinguir guardar, emprestar e participar de um negócio.',
 entry='Participar por fala, gesto, apontar, desenho ou comunicação assistida. Contagem e reconhecimento de numerais são observados e ensinados, sem exigência de leitura.',
 support='Um adulto próximo ajuda a acessar o vídeo e os objetos e espera a decisão da criança. Pode operar o aparelho seguindo a escolha dela. Uma instrução de cada vez, com poucos elementos visíveis.',
 limit='Não exigir leitura, centavos, porcentagens, fórmulas, memorização de siglas, planejamento longo ou controle emocional constante. Não aplicar simulado OLITEF formal nesta faixa.',
 evidence='Indicar uma escolha, mostrar o que saiu ou ficou e reconhecer o efeito numa pequena variação. Registrar separadamente a decisão da criança e a operação do adulto.',
 mode='concreto',pairs=[('O dinheiro nas trocas',['dinheiro','pagamentos']),('Escolhas que cabem',['necessidades','orcamento']),('Olhar preços e esperar',['precos','metas']),('Guardar e poder usar',['poupar','risco']),('Conhecer um combinado',['renda-fixa','titulos-publicos']),('Conhecer uma participação',['acoes','bolsa'])],
 embedded={'orcamento','metas','risco'},units=5,initial=2,deposit=2,goal=8,price=4),
dict(slug='explorador',name='Explorador',ages='7 a 8 anos',title='Descobrindo o dinheiro',level='Anos Iniciais quando a matrícula for no 3º ano; antes disso, formação de base',
 promise='Acompanhar histórias financeiras, comparar preços e saldos e reconhecer os três macrotemas por exemplos visuais e orais.',
 entry='Observar contagem, juntar, retirar, grupos iguais, metades e leitura de pequenas etiquetas. Áudio e imagens continuam disponíveis, mesmo quando a criança lê.',
 support='Manter o exemplo visível, apresentar pequenas sequências e pedir uma previsão ou escolha. Oferecer leitura compartilhada e aceitar resposta oral sem tomar ortografia como medida financeira.',
 limit='Não presumir domínio de tabuada, divisão convencional ou leitura autônoma de gráficos. Porcentagem só com figura: 100%, 50%, 25% e 10%. Juros compostos aparecem por comparação de saldos preparados. Índices e produtos da prova entram com o nome, um por vez, com desenho e comparação, e a criança diz para que servem.',
 evidence='Escolher entre duas possibilidades, justificar pelo efeito visível e reaplicar numa situação com outros valores ou imagens.',
 mode='inicial',pairs=CORE_PAIRS,embedded={'orcamento','porcentagem','juros-compostos','risco'},units=20,initial=6,deposit=4,goal=22,price=10),
dict(slug='construtor',name='Construtor',ages='9 a 10 anos',title='Planejar, comparar e cuidar',level='Anos Iniciais quando a matrícula for do 3º ao 5º ano',
 promise='Resolver situações de consumo e planejamento, usar dinheiro e porcentagens usuais e comparar regras, riscos e finalidades de investimentos.',
 entry='Observar operações, leitura de valores em reais e centavos, frações e porcentagens usuais. Ensinar as representações ausentes antes de exigir cálculo.',
 support='Separar instrução, tentativa e conferência. Deixar regras e valores visíveis; ligar desenho, tabela e conta progressivamente. Permitir explicar por áudio ou demonstração.',
 limit='Não antecipar álgebra formal, cálculo financeiro geral ou memorização de muitos produtos. Reconhecer o sentido das taxas pode vir antes do cálculo. Regras novas entram com exemplo e apoio.',
 evidence='Selecionar dados, representar uma comparação, conferir uma previsão e explicar uma revisão. Apresentar uma variação pequena sem repetir toda a demonstração.',
 mode='ponte',pairs=CORE_PAIRS,embedded={'juros-compostos','risco'},units=80,initial=20,deposit=15,goal=95,price=40),
dict(slug='inventor',name='Inventor',ages='11 a 12 anos',title='Entendendo as escolhas financeiras',level='Nível 1 quando a matrícula for no 6º ou 7º ano',
 promise='Compreender o programa dos três macrotemas, representar cálculos financeiros básicos e explicar escolhas com dados e critérios.',
 entry='Observar frações, decimais, porcentagem, potências e organização de tabelas. A adolescência não garante domínio desses fundamentos.',
 support='Partir de exemplos numéricos, apresentar uma representação por vez e ensinar a passagem da tabela à expressão. Manter consulta e via privada para dúvidas.',
 limit='Não exigir generalização algébrica sem casos concretos, autogestão total ou experiência prévia com investimentos. Retomada de base mantém linguagem juvenil.',
 evidence='Distinguir dado e hipótese, escolher um procedimento, mostrar uma conta com unidade e explicar por que o resultado atende ao problema.',
 mode='formal',pairs=CORE_PAIRS,embedded={'juros-compostos'},units=200,initial=50,deposit=40,goal=230,price=80),
dict(slug='arquiteto',name='Arquiteto',ages='13 a 14 anos',title='Analisando dinheiro e investimentos',level='Nível 2 quando a matrícula for no 8º ou 9º ano',
 promise='Comparar cenários, taxas e condições; resolver mudanças sucessivas e reconhecer limites de afirmações financeiras.',
 entry='Observar porcentagens, proporcionalidade, potências e leitura de tabelas. Conferir o sentido de base, período e variáveis antes da formalização.',
 support='Usar mapas de conceitos e casos contrastantes. Pedir um critério verificável e um contraexemplo a uma conclusão absoluta; oferecer modelos curtos de justificativa.',
 limit='Não confundir segurança ao falar com compreensão. Não retirar exemplos visuais por idade nem supor capacidade de escolher produtos reais.',
 evidence='Comparar duas alternativas, explicitar uma hipótese, calcular com base correta e reconhecer quando uma conclusão precisa de informação adicional.',
 mode='comparar',pairs=CORE_PAIRS[:-1]+[('Resultados e datas',['retorno-real','valor-tempo']),CORE_PAIRS[-1]],embedded=set(),units=500,initial=150,deposit=70,goal=650,price=120),
dict(slug='visionario',name='Visionário',ages='15 a 17 anos',title='Decidir com números e contexto',level='Nível 3 quando a matrícula for no Ensino Médio',
 promise='Integrar modelos de crescimento, orçamento, retorno real e condições de investimento para analisar problemas e justificar decisões.',
 entry='Observar porcentagem, função linear e exponencial, cálculo com fatores e interpretação de fluxos. Retomar fundamentos sem infantilizar.',
 support='Explicitar hipóteses, critérios e limites do modelo. Mostrar resolução completa e comparar uma condição alterada; permitir consulta e retomada entre sessões.',
 limit='Não tratar o estudante como investidor experiente nem exigir produtividade constante, escrita acadêmica ou independência total. Cálculo mais formal precisa de ensino.',
 evidence='Escolher e justificar um modelo, testar um caso, conferir custo e prazo e dizer quais dados alterariam a conclusão.',
 mode='modelar',pairs=CORE_PAIRS[:-1]+[('Resultados e datas',['retorno-real','valor-tempo']),CORE_PAIRS[-1]],embedded=set(),units=1000,initial=200,deposit=150,goal=1100,price=200),
dict(slug='realizador',name='Realizador',ages='18 a 24 anos; recorte adotado nesta trilha',title='Estudar e resolver problemas financeiros',level='Preparação única até o Nível 3; básico, intermediário e avançado sem seleção de série na plataforma',
 promise='Compreender conceitos financeiros a partir de situações relevantes e construir critérios de decisão, com retomada de fundamentos conforme necessário.',
 entry='Perguntar o objetivo e observar leitura, cálculo, acesso digital e experiência real. Ser adulto, responsável, professor ou ter diploma não demonstra domínio financeiro.',
 support='Usar exemplos de propósito pessoal, cotidiano, cultural, acadêmico ou profissional, sem impor nenhum papel. Permitir áudio, consulta e pausas; oferecer bases com tratamento adulto.',
 limit='Não exigir relatos de renda, dívidas ou escolarização. Não presumir papel parental, disponibilidade contínua ou interesse em investir dinheiro real. A preparação cobre todos os níveis até o Ensino Médio, sem presumir domínio prévio; elegibilidade da prova oficial segue o regulamento.',
 evidence='Explicar uma decisão em caso fictício ou pessoal voluntário, reconhecer uma hipótese, indicar um limite e reaplicar a ideia em contexto diferente.',
 mode='adulto',pairs=CORE_PAIRS[:-1]+[('Resultados e datas',['retorno-real','valor-tempo']),CORE_PAIRS[-1]],embedded=set(),units=1500,initial=300,deposit=200,goal=1500,price=240)
]

PROFILE_NAMES = {profile['slug']: profile['name'] for profile in PROFILES}

# Texto complementar que liga a representação inicial à linguagem técnica sem
# exigir formalização igual em todas as faixas.
BRIDGES = {
'dinheiro':'O dinheiro também ajuda a registrar e comparar preços numa mesma unidade. Uma nota maior vale mais reais, mesmo que haja menos notas na mão. Contar notas e somar seus valores são tarefas diferentes.',
'pagamentos':'Banco, corretora, seguradora e bolsa oferecem funções diferentes. No quadro de consulta, o Banco Central supervisiona seu campo financeiro, a CVM acompanha valores mobiliários, a Susep atua com seguros e a Previc com previdência complementar fechada. Primeiro relacione cada instituição ao serviço; depois retome as siglas.',
'necessidades':'O mesmo objeto pode ser necessário numa situação e adiável em outra. Uma escolha que não cabe agora pode ganhar outro prazo. A justificativa depende do contexto, não de uma lista de compras permitidas.',
'orcamento':'Receitas e despesas precisam ser do mesmo período. Uma conta que aparece todo mês pode mudar de valor. Separe o que você recebeu, o que pagou e o que apenas prometeu pagar depois.',
'precos':'Se uma oferta tem duas unidades e a outra tem três, forme grupos iguais para comparar. No preço por unidade, dividimos o total pela quantidade. Antes de comprar mais, confira de quantas unidades o personagem precisa.',
'metas':'O valor que já existe entra no plano. Primeiro encontre quanto falta; depois compare com os aportes. Se o prazo previsto não for suficiente, reveja o objetivo ou o valor guardado, sem arredondar o que falta para baixo.',
'porcentagem':'Vamos ligar os símbolos às partes do desenho: dez por cento é um décimo; vinte e cinco por cento, um quarto; cinquenta por cento, metade; setenta e cinco por cento, três quartos; cem por cento, o inteiro. Podemos comparar uma parte de cada vez, mantendo o mesmo todo à vista.',
'descontos':'O desconto é uma parte que sai do preço. O preço final é o que permanece para pagar. Ao mudar o preço de novo, a base da nova mudança pode ser diferente. Use duas etiquetas antes de generalizar a regra.',
'juros-simples':'Capital é o valor inicial. Juros são o acréscimo pelo uso do dinheiro no tempo. Montante é o total. No regime simples, o acréscimo de cada período é calculado sobre o mesmo capital.',
'juros-compostos':'Nos saldos preparados de cem, cento e dez e cento e vinte e um, o segundo acréscimo é onze. Ele foi calculado sobre cento e dez, não sobre cem. Uma tabela permite enxergar isso antes de usar potências.',
'credito':'Ter parcelas iguais não demonstra ausência de juros. Compare o total com o preço à vista. Parte de um pagamento pode devolver o principal e outra parte pagar encargos. O nome da devolução do principal é amortização.',
'inflacao':'Subir o preço de um único produto não demonstra a inflação de uma economia. Os índices usam uma cesta de itens. Nesta aula, compare primeiro a mesma cesta em dois momentos e reconheça o papel de um índice.',
'selic':'Copom é o comitê do Banco Central que decide a meta da Selic. A decisão influencia juros, mas não fixa todos os preços das lojas. Selic, inflação e produção respondem a perguntas diferentes.',
'pib':'Produtos e serviços entram na compreensão do PIB. Ele considera produção final num período, não toda a riqueza que já existe. Para saber sobre distribuição da renda e bem-estar, precisamos de outras informações.',
'poupar':'Separar dinheiro é poupar; aplicar com uma regra de remuneração é investir. Uma nova quantia que colocamos é um aporte. Se o total aumentou, confira de onde veio o aumento antes de chamá-lo de rendimento.',
'risco':'Crédito: quem deve pode não pagar. Mercado: o preço pode variar. Liquidez: pode ser difícil obter o dinheiro no momento necessário. Compare um desses critérios por vez antes de combiná-los.',
'renda-fixa':'Três cartões ajudam: taxa já definida, regra que acompanha uma referência e regra que combina referência e taxa. Chamamos de prefixada, pós-fixada e híbrida. A regra conhecida não elimina risco.',
'indexadores':'CDI e Selic aparecem como referências de juros. IPCA e IGP-M aparecem como índices de inflação. TR significa Taxa Referencial. Vamos ligar cada nome à sua função. O quadro fica disponível para consultar; primeiro queremos compreender a diferença.',
'poupanca':'A poupança tem regra ligada à Selic e à TR e um momento de crédito de rendimento. Ela não rende do mesmo jeito em todo cenário. Retirar o dinheiro e receber o rendimento são aspectos diferentes.',
'titulos-publicos':'Selic acompanha juros; Prefixado usa taxa definida; IPCA+ combina inflação e taxa. Educa+ organiza pagamentos por cinco anos e RendA+ por vinte anos, a partir de uma data. Tesouro Reserva tem condições próprias de acesso. O quadro de consulta permite reconhecer sem decorar tudo de uma vez.',
'cdb':'CDB: banco. RDC: cooperativa de crédito. Debênture: empresa emissora. Ação: participação societária. LCI e LCA são títulos de instituições financeiras ligados, respectivamente, ao setor imobiliário e ao agronegócio. O nome do setor não transforma esses títulos em uma casa ou uma fazenda. RDB e RDC são siglas de produtos diferentes.',
'garantias':'FGC protege produtos elegíveis de instituições associadas, dentro de limites. FGCoop tem regras próprias para cooperativas. Isso não transforma ações, fundos ou debêntures em investimentos cobertos pelo FGC.',
'acoes':'Uma participação pode variar de preço. Se houver uma distribuição de resultado, ela também entra na conta do retorno. Não existe promessa de que toda empresa distribuirá o mesmo valor todo mês.',
'bolsa':'B3 é uma instituição; Ibovespa é um índice. FII se liga a ativos imobiliários; Fiagro, ao agronegócio; ETF busca seguir um índice; BDR representa um ativo do exterior. Use o quadro para consultar as diferenças.',
'digital':'O estudo usa telas e ofertas fictícias. Compare preço e frete e reconheça pedidos de segredo, senha ou código. A criança pode interromper e pedir apoio sem realizar uma transação.',
'prova':'No treino pode haver explicação e novas tentativas. No simulado, a resposta vem antes da solução. A leitura em voz alta na prova segue o regulamento; ela não inclui explicar qual alternativa escolher.'
}

def contextual_example(key, p):
    n=p['units']; a=p['initial']; d=p['deposit']; g=p['goal']; v=p['price']
    context={'faisca':'uma personagem e suas fichas','explorador':'um passeio fictício','construtor':'uma compra planejada de materiais','inventor':'um projeto pessoal fictício','arquiteto':'uma escolha de compra e de reserva','visionario':'um plano fictício de estudo e autonomia','realizador':'uma situação cotidiana fictícia escolhida para estudo'}[p['slug']]
    examples={
      'dinheiro':f'Pense em {context}. O valor disponível é de {n} reais. Um pagamento de {v} reais deixa {n-v}. O desenho mostra uma transferência de valor: quem pagou ficou com menos; quem recebeu ficou com mais. A tela do pagamento não criou o recurso.',
      'pagamentos':f'Numa conta fictícia, entram {n} reais e saem {v} por Pix. O saldo final é {n-v}. Se houver um limite de crédito de cinquenta reais, ele não transforma esse saldo em {n-v+50}. O limite é possibilidade de dívida, não receita.',
      'necessidades':'Uma personagem precisa de um material que falta e vê uma promoção de outro que já possui. Para comparar, nomeamos a finalidade de cada compra. O brinde não resolve a falta do primeiro material. Uma justificativa pode ser adiar a promoção e atender à necessidade; outra depende de novos dados sobre uso e orçamento.',
      'orcamento':f'No caso fictício, entram {n} reais. Saem {int(n*.4)} e {int(n*.3)}. Somamos as duas saídas e encontramos {int(n*.4)+int(n*.3)}. O saldo é {n-int(n*.4)-int(n*.3)}. Trocar o nome das despesas não muda a relação: entrada menos saída, no mesmo período.',
      'precos':f'Um item equivalente custa {v} reais na loja A, com entrega de seis reais. Na loja B custa {v+4}, com entrega incluída. A custa {v+6}; B custa {v+4}. Nesta comparação B custa dois reais menos. O menor preço da etiqueta não produziu o menor total.',
      'metas':f'A meta do exemplo é de {g} reais. Já existem {a}; faltam {g-a}. Cada novo aporte é de {d}. Sem rendimento ou mudança de preço, depois de {(g-a+d-1)//d} aportes completos a meta será atingida. Conferimos o aporte anterior para verificar por que ainda não seria suficiente.',
      'porcentagem':f'Use o total de {v} reais. A metade é {v/2:g}; um quarto é {v/4:g}. Podemos dividir o desenho em duas e depois em quatro partes iguais. Se dobrarmos o preço, essas partes também dobram. A fração fica igual; o valor que ela representa muda.',
      'descontos':f'O preço de {v} reais cai pela metade. O desconto é {v/2:g} e o preço final também é {v/2:g}. Agora compare com retirar apenas dez por cento: o desconto seria {v/10:g}, outra parte. Sempre indicamos se o número corresponde ao desconto ou ao que será pago.',
      'juros-simples':f'Uma aplicação hipotética de {n} reais rende dez por cento por período em regime simples. Cada período acrescenta {n/10:g}. Em dois períodos, o total é {n*1.2:g}. O segundo acréscimo não usa um capital novo: a referência continua sendo {n}.',
      'juros-compostos':f'Com os mesmos {n} reais e dez por cento por período, o primeiro saldo é {n*1.1:g}. O segundo é {n*1.21:g}. O acréscimo do segundo período é {n*.11:g}. Para explicar a diferença, apontamos o saldo que serviu de base em cada linha, em vez de apenas repetir o nome do regime.',
      'credito':f'Um preço à vista é {n} reais. Outra proposta tem quatro parcelas de {n/4+5:g}. O total parcelado é {n+20:g}; a diferença nominal é vinte reais. Isso não significa taxa mensal de cinco reais nem de cinco por cento: a taxa depende do fluxo e dos valores financiados.',
      'inflacao':'Compare duas imagens da mesma cesta: antes ela custava cem reais, depois cento e dez. Um saldo de cem compra uma cesta antes e menos de uma depois. Um saldo de cento e dez compra uma cesta depois. O exemplo compara poder de compra, não só o número de reais.',
      'selic':'Numa notícia fictícia, a meta anual vai de dez para doze por cento. Marcamos dois pontos percentuais de diferença. Uma loja não é obrigada por isso a elevar seus preços na mesma proporção. Identificamos primeiro qual variável a notícia informa e só depois discutimos possíveis efeitos.',
      'pib':'Uma cidade fictícia tem mais produção de produtos e serviços, mas parte das famílias continua com baixa renda. As duas informações podem coexistir. Para dizer algo sobre distribuição, precisaríamos observar como a renda foi repartida. Produção agregada e situação de cada pessoa não são a mesma medida.',
      'poupar':f'Começamos com {a} reais e acrescentamos {d}, sem rendimento. O saldo é {a+d}. Todo o crescimento veio de um aporte. Se o extrato mostrasse um rendimento separado de dois reais, então o saldo passaria a {a+d+2}. A origem da mudança fica identificada.',
      'risco':'O personagem precisa usar um recurso amanhã. A alternativa A permite acesso nas condições necessárias; B só permite resgate em noventa dias. B pode anunciar mais retorno e ainda não atender ao objetivo. Trocando a data de uso para um ano, a análise pode mudar; ainda será preciso verificar os outros riscos.',
      'renda-fixa':'Compare os cartões hipotéticos: nove por cento ao ano; cem por cento do CDI; inflação mais quatro por cento ao ano. Eles mostram três regras. Nenhum cartão informa sozinho todas as condições para uma decisão. Não escolhemos apenas o número mais alto.',
      'indexadores':'Monte dois grupos: referências de juros e índices de inflação. Selic e CDI entram no primeiro; IPCA e IGP-M, no segundo. Depois relacione TR à expressão Taxa Referencial. A tarefa inicial é identificar função; cálculos combinados só entram depois dessa compreensão.',
      'poupanca':'Um depósito é retirado antes do aniversário de rendimento. Perguntamos duas coisas: foi possível retirar? Houve rendimento desse ciclo sobre o valor retirado? Uma resposta positiva à primeira não determina a segunda. A linha do tempo deixa o intervalo visível.',
      'titulos-publicos':'Uma personagem quer renda futura por um período ligado aos estudos; outra procura renda complementar por vinte anos. Educa+ e RendA+ aparecem como desenhos diferentes de fluxo. Os títulos não garantem ingresso na faculdade nem renda eterna. O objetivo e as datas precisam ser conhecidos.',
      'cdb':'No primeiro cartão, o devedor é um banco: CDB. No segundo, a empresa capta um empréstimo por debênture. No terceiro, alguém compra participação em ações. Relacione compromisso de devolução aos dois primeiros e participação societária ao terceiro.',
      'garantias':'Uma pessoa tem dois depósitos cobertos no mesmo conglomerado. Para verificar o limite ordinário do FGC, os saldos precisam ser considerados juntos. Trocar o nome do produto não cria uma cobertura independente. Uma debênture no mesmo aplicativo exige outra análise, porque não recebe essa garantia ordinária.',
      'acoes':'Uma participação custa cinquenta reais, distribui quatro e é vendida por quarenta e oito. O resultado bruto é dois reais positivos: quarenta e oito mais quatro menos cinquenta. Sem a distribuição, a venda produziria perda de dois. Todos os fluxos precisam ser contados uma vez.',
      'bolsa':'Separe quatro cartões: imóvel, agronegócio, carteira que segue índice e ativo do exterior representado no Brasil. Relacione FII, Fiagro, ETF e BDR. Depois acrescente B3 como ambiente institucional e Ibovespa como índice. Não confunda o lugar da negociação com o investimento.',
      'retorno-real':'Um investimento hipotético rende dez por cento, há dois reais de custo a cada cem iniciais e a cesta sobe quatro por cento. O líquido nominal é oito por cento. O real líquido vem de um vírgula zero oito dividido por um vírgula zero quatro, menos um: cerca de três vírgula oitenta e cinco por cento.',
      'valor-tempo':'Compare cem reais hoje com cento e vinte e um daqui a dois períodos sob taxa hipotética de dez por cento. Ao multiplicar cem por um vírgula dez duas vezes, chegamos a cento e vinte e um. A equivalência vale nesse modelo, que desconsidera custos e risco e supõe a alternativa disponível.',
      'digital':'A loja A anuncia quarenta reais mais quinze de entrega. B anuncia cinquenta com entrega incluída. O segundo total é menor. Se A oferecer um cupom de cinco reais, os totais ficam iguais. Antes de cadastrar qualquer dado, a simulação já permite comparar a condição.',
      'prova':f'O enunciado informa {n} reais iniciais e vinte de juros e pergunta só os juros. A resposta é vinte. Se pedisse o montante, seria {n+20}. O método começa pela pergunta; não selecionamos uma alternativa apenas porque contém um número que apareceu na conta.'
    }
    return examples[key]

FAISCA_TEXT = {
'titulos-publicos':'''Vamos conhecer um tipo de combinado dos adultos. Quando alguém compra um título público, empresta dinheiro ao governo e existe uma regra de pagamento. É diferente de guardar fichas numa caixa.

Na imagem, o dinheiro vai e existe um caminho de devolução. Primeiro vamos acompanhar quem recebeu e quem precisa devolver. Não precisamos decorar nomes nem escolher um produto. A ideia desta parte é reconhecer que há um combinado que precisa ser conhecido.''',
'renda-fixa':'''Aqui estão dois cartões de história. No primeiro, uma pessoa empresta fichas e existe um combinado de devolução. A gente quer saber o que foi combinado e quando ela poderá usar as fichas de novo.

No mundo dos investimentos, alguns desses combinados recebem o nome de renda fixa. Hoje, essa palavra só nos ajuda a nomear a ideia. Ela não quer dizer que nada possa dar errado. Vamos olhar o desenho do que vai e do que volta, uma coisa de cada vez.''',
'bolsa':'''Duas pessoas querem negociar suas participações de uma empresa. Existe um ambiente organizado para essas negociações. Ele é chamado bolsa de valores. Na nossa imagem, cada pessoa pode querer comprar ou vender.

O lugar organiza a negociação, mas não promete que todas as participações vão valer mais. A gente continua olhando o que pode mudar. Para esta descoberta, basta distinguir o lugar onde se negocia e aquilo que está sendo negociado.''',
'acoes':'''Imagine uma loja desenhada em partes. Uma participação representa uma dessas partes. Isso é diferente de emprestar fichas com um combinado de devolução. Quem participa acompanha resultados que podem mudar.

Na primeira imagem, o cartão da participação vale cinco fichas. Na segunda, pode valer quatro ou seis. Vamos apontar onde aumentou e onde diminuiu. Não precisamos adivinhar o que virá depois. A ideia é perceber que o valor pode mudar para mais ou para menos.'''
}

FAISCA_EXAMPLES = {
'dinheiro':'A personagem tem cinco fichas e entrega três numa troca. Na imagem, separamos as três que saíram e as duas que ficaram. Você pode apontar o grupo que ainda está com ela. Se precisar, vamos contar de novo, uma ficha de cada vez.',
'pagamentos':'Na conta desenhada aparecem cinco reais. Um pagamento de dois deixa três. O adulto pode ler os números enquanto a criança acompanha as marcas. O celular ajudou a fazer o pagamento; o valor disponível diminuiu.',
'necessidades':'A personagem está na chuva. Uma imagem mostra uma capa que serve; outra, um brinquedo. Para ficar protegida agora, a capa atende à situação. Em outro dia ela pode planejar o brinquedo. A escolha depende do que está acontecendo.',
'orcamento':'Chegaram cinco fichas. Duas foram usadas e uma ficou separada para depois. Duas ainda estão livres para uma nova escolha. Vamos manter os três grupos à vista. A mesma ficha não pode ser gasta e continuar no grupo disponível ao mesmo tempo.',
'precos':'O mesmo item custa quatro fichas numa barraca e três na outra. As imagens mostram a mesma quantidade. Na segunda barraca sobra uma ficha a mais para o personagem. Primeiro comparamos o que será recebido; depois, o que será entregue.',
'metas':'O livro custa seis fichas. A personagem já tem duas e guarda mais duas a cada rodada. O caminho mostra duas, quatro e seis. Ela chega ao valor depois de duas novas rodadas. As fichas acrescentadas vieram do combinado da história; a caixa não as criou.',
'poupar':'A personagem coloca três fichas na caixa e depois mais uma. Agora são quatro. Quando perguntamos de onde veio a ficha nova, apontamos a mão que a colocou. Ela guardou mais; a caixa não fabricou uma ficha.',
'risco':'Uma personagem precisa da ficha na próxima rodada. A caixa A abre agora. A caixa B só abre depois de muitas rodadas. Para essa necessidade, o acesso da caixa A ajuda. Não precisamos escolher a caixa que desenha mais fichas se ela não abre a tempo.',
'renda-fixa':'No cartão, saem cinco fichas e existe uma seta de devolução. Vamos acompanhar o caminho e perguntar o que foi combinado. Se a regra não estiver clara, a personagem pede explicação antes de decidir.',
'titulos-publicos':'O desenho mostra uma pessoa, o governo e as setas de um empréstimo. A pessoa entrega um valor; o governo assume um compromisso. A criança pode apontar quem recebeu. Reconhecer esse papel basta para a comparação de hoje.',
'acoes':'O cartão de cinco fichas aparece depois com quatro numa imagem e seis na outra. Uma trajetória diminuiu; outra aumentou. Vamos mostrar as duas possibilidades sem pedir uma previsão de ganho.',
'bolsa':'Um cartão mostra uma participação de uma loja; outro mostra o lugar organizado para negociá-la. A gente pode apontar o que está sendo negociado e onde. Nenhuma negociação real será feita.'
}

INITIAL_EXAMPLES = {
'porcentagem':'Vamos usar oito fichas e dois espaços iguais. Quatro em cada espaço formam duas metades. Agora usamos doze fichas: seis em cada espaço. Em ambos os casos pegamos metade. O número mudou porque o total mudou. O símbolo cinquenta por cento pode aparecer depois dessa relação, sem exigir uma nova conta.',
'descontos':'Um preço desenhado tem dez fichas e passa a oito. Duas saíram do preço; oito é o que será pago. A gente marca desconto no grupo de duas e preço final no grupo de oito. O objetivo desta comparação é distinguir as duas quantidades antes de calcular percentuais gerais.',
'juros-simples':'A imagem mostra dez fichas iniciais e um combinado de acrescentar uma por rodada. Depois de duas rodadas, doze. Deixamos as dez iniciais com um contorno e os dois acréscimos fora dele. Assim vemos o que era o capital e o que veio do combinado de juros.',
'juros-compostos':'Veja duas tabelas já preenchidas. Uma mostra cem, cento e dez e cento e vinte. A outra mostra cem, cento e dez e cento e vinte e um. O primeiro acréscimo é igual; o segundo é diferente. Na segunda tabela, a regra usou o saldo novo. Podemos reconhecer essa mudança sem calcular a porcentagem sozinhos.',
'credito':'O item custa seis fichas hoje. A outra proposta são três pagamentos de três. Três mais três mais três são nove. A parcela é menor que seis, mas o total é maior. Os grupos ficam à vista para comparar sem precisar memorizar todos os números.',
'indexadores':'Use quatro cartões com nome e desenho de função: CDI e Selic ficam junto de juros; IPCA e IGP-M, junto de preços. A gente ouve cada nome. Primeiro vamos compreender que existem referências diferentes, sem decorar todas as siglas nem calcular taxas combinadas.',
'garantias':'Uma vitrine de banco mostra produtos diferentes. Nem todos têm a mesma proteção. Na história, a personagem pergunta qual produto está coberto e quais são as condições. A descoberta é saber fazer essa pergunta; não é memorizar um valor de cobertura.',
'acoes':'Um cartão de participação vale dez fichas. Depois aparece com oito numa trajetória e com doze em outra. Ele pode variar. Não escolhemos qual valor virá na rodada seguinte. Identificamos a diferença entre uma participação e um empréstimo com regra combinada.',
'bolsa':'No desenho, B3 é o nome do ambiente organizado de negociação e Ibovespa é o nome de um indicador. Um cartão é o lugar; o outro é uma medida. Para reconhecer os fundos, usamos imagens de imóveis, agronegócio, cesta de ativos e ativos do exterior como apoio à explicação.',
'prova':'Na imagem chegaram oito fichas e saíram três. Uma pergunta quer saber quanto saiu: três. Outra quer saber o que ficou: cinco. Os mesmos dados geram respostas diferentes porque a pergunta mudou. Durante o estudo, podemos ouvir de novo e apontar os grupos.'
}
