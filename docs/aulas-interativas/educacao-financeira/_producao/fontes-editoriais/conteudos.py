"""Fonte editorial autoral. Valores hipotéticos; fontes no dossiê de pesquisa."""
TOPICS = {}
def add(key, title, macro, goal, core, simple, error, practice, answer, libraries, source):
    TOPICS[key] = dict(key=key,title=title,macro=macro,goal=goal,core=core,simple=simple,error=error,practice=practice,answer=answer,libraries=libraries,source=source)

add('dinheiro','Para que existe dinheiro?','MA01/MT01',
'Explicar como uma unidade de valor facilita trocas e reconhecer que o dinheiro disponível é limitado.',
'''Imagine que você tem um livro para trocar por uma bola. Encontrar uma pessoa que tenha a bola e queira exatamente o seu livro pode ser difícil. Na troca direta, chamada escambo, os interesses precisam combinar. O dinheiro facilita a troca: você pode vender o livro e usar o valor recebido para comprar outra coisa.

Ele também permite comparar preços usando uma mesma unidade e guardar valor para usar depois. Guardar o mesmo número de reais, porém, não garante comprar a mesma quantidade no futuro. Os preços podem mudar. Vamos estudar essa diferença ao falar de inflação.

Ao longo da história, diferentes sociedades usaram objetos, metais, moedas e notas nas trocas. Essa história não aconteceu numa sequência idêntica em todos os lugares. Hoje, parte do dinheiro aparece como saldo em contas. O saldo representa um valor disponível; o cartão e o celular são meios para movimentá-lo.

O dinheiro das famílias pode vir de salários, trabalho por conta própria, benefícios, aposentadorias e outras fontes. As condições são diferentes entre as famílias. Estudar finanças ajuda a compreender escolhas e limites; o valor de uma pessoa não é medido pelo que ela tem.''',
'''Veja duas pessoas querendo trocar objetos. Uma tem uma bola e quer um livro. A outra tem um livro e quer um jogo. Elas ainda não combinaram uma troca. O dinheiro ajuda porque pode ser usado para pagar coisas diferentes.

Nesta história, as fichas representam reais de brincadeira. Se eu tenho cinco fichas, posso gastar até cinco. Depois de entregar três, fico com duas. As fichas não aparecem de novo só porque eu quero outra coisa. Posso escolher agora ou guardar para depois. Nenhuma compra de verdade será necessária para aprender.''',
'Tratar o Pix ou o cartão como fontes de dinheiro que criam saldo.',
'Uma pessoa tem R$ 12 e compra um item de R$ 5. Quanto permanece disponível?',
'R$ 7. O pagamento movimenta parte do valor; não cria outro dinheiro.',
['orcamento-1'],'S13 p.28 a 30; S14 p.25 a 27; S15 p.33 a 35')

add('pagamentos','Dinheiro, conta, Pix e instituições','MA01/MT01',
'Distinguir saldo, meio de pagamento e instituição; relacionar serviços a seus responsáveis.',
'''Você vê um saldo de cinquenta reais numa conta e faz um Pix de quinze. O saldo passa a trinta e cinco reais, se não houver outros movimentos. O Pix é um sistema de pagamentos instantâneos. Ele transfere valores entre contas; não é um investimento e não aumenta o saldo por si só.

No débito, o pagamento usa o saldo da conta. No crédito, surge um compromisso a pagar na fatura. O limite do cartão não deve ser somado à renda: ele é uma possibilidade de crédito. Conta, saldo e limite têm funções diferentes.

Os bancos oferecem serviços como pagamentos, depósitos, empréstimos e investimentos. Corretoras intermedeiam operações com investimentos. Seguradoras oferecem seguros. Cooperativas de crédito prestam serviços financeiros aos seus associados. A bolsa organiza ambientes de negociação; não se confunde com a corretora usada pelo cliente.

Essas instituições fazem parte do Sistema Financeiro Nacional. Há quem estabeleça regras, quem supervisione e quem ofereça serviços. Banco Central, CVM, Susep e Previc têm áreas diferentes de supervisão. O Copom, no Banco Central, decide a meta da Selic. O Tesouro Nacional é o emissor dos títulos públicos federais. Saber quem faz o quê ajuda a interpretar situações de prova sem escolher uma sigla apenas por parecer conhecida.''',
'''Imagine uma conta de brincadeira com dez reais. Ao pagar quatro por Pix, o número mostrado passa para seis. O celular ajudou a transferir o pagamento. Ele não fabricou mais dinheiro.

Uma conta pode receber, guardar e enviar valores. O banco oferece esses serviços. O cartão de débito usa o dinheiro da conta. O cartão de crédito deixa uma conta para pagar depois; não é dinheiro de presente. Quando aparece uma operação desconhecida ou alguém pede senha, a criança pode parar e pedir ajuda a uma pessoa responsável. Não precisamos abrir uma conta real para entender a história.''',
'Confundir banco comercial com Banco Central; confundir crédito com renda.',
'Uma conta tem R$ 30 e recebe R$ 8 antes de enviar um Pix de R$ 12. Qual é o saldo final?',
'R$ 26: 30 + 8 − 12. O limite de crédito, se existir, não entra nessa conta.',
[],'S13 p.29 a 30; S21 p.18 a 20; prova 2025 N2 Q10')

add('necessidades','O que importa nesta escolha?','MA01/MT04',
'Comparar necessidades, desejos, contexto e influência da publicidade sem moralizar o consumo.',
'''Duas pessoas querem comprar o mesmo tênis. Uma precisa substituir o único par que ficou pequeno. A outra tem pares em bom estado e gostou de uma novidade. O objeto é igual, mas a necessidade não é. Para decidir, precisamos saber a situação, a finalidade e os recursos disponíveis.

Desejos também fazem parte da vida. Lazer, beleza, presentes e convivência podem ter importância. Planejar não significa proibir tudo de que a gente gosta. Significa perceber o que acontece quando usamos o dinheiro numa escolha e deixamos outras para depois. Essa alternativa que fica de fora é o custo de oportunidade.

Anúncios usam urgência, brindes, comparação com outras pessoas e parcelas pequenas para chamar atenção. Essas mensagens não respondem se a compra cabe no orçamento. Uma pausa pode ajudar a perguntar: preciso disso agora? Qual é o custo completo? O que deixarei de fazer?

As respostas podem mudar quando recebemos informação nova. E nem todo problema financeiro se resolve cortando desejos: renda insuficiente e despesas essenciais também limitam as escolhas. Vamos analisar personagens e dados fictícios, sem pedir que você exponha a situação da sua família.''',
'''Uma personagem vai sair na chuva e precisa de proteção. Ela pode escolher uma capa que serve ou um brinquedo que acabou de ver. O brinquedo pode ser divertido, mas não resolve ficar molhada. A pergunta é: do que ela precisa nessa situação?

Em outro dia, ela já está protegida e guardou fichas para brincar. Agora pode fazer uma escolha diferente. Ter vontade de algo não é errado. A gente aprende a olhar o que precisa primeiro, o que pode esperar e o que cabe nas fichas disponíveis. Também pode pedir ajuda ou dizer que ainda não decidiu.''',
'Classificar um objeto como desejo ou necessidade em qualquer contexto; avaliar caráter pelo gasto.',
'Uma oferta tem brinde, mas custa R$ 15 a mais que comprar só o item necessário. Qual informação deve orientar a decisão?',
'A utilidade do conjunto, o custo total e o orçamento. O brinde não torna a oferta automaticamente vantajosa.',
['orcamento-1','orcamento-n2-3'],'S13 parte1; S14 parte1; PDF complementar p.11 a 16,32 a 34,40 a 41')

add('orcamento','Entradas, saídas e saldo','MA01/MT04',
'Organizar receitas e despesas do mesmo período e calcular ou representar o saldo.',
'''Um orçamento reúne o que se espera receber e gastar num período. Receita é uma entrada; despesa é uma saída. Para comparar, precisamos usar o mesmo período. Não faz sentido subtrair uma conta anual inteira de uma renda semanal sem ajustar as datas.

O saldo é a diferença entre entradas e saídas. Se entram trezentos reais e saem duzentos e quarenta, sobram sessenta. Se as saídas forem trezentos e vinte, faltam vinte. Um saldo positivo é uma informação do período, não uma promessa de que todos os meses serão iguais.

Algumas despesas se repetem, mas nem sempre mantêm o mesmo valor. A conta de energia pode variar todos os meses. Uma despesa fixa também pode ser essencial ou dispensável, e uma variável pode ser essencial. São classificações diferentes.

Registrar ajuda a localizar o que aconteceu e planejar o próximo período. Crédito recebido precisa ser identificado como empréstimo: aumenta o caixa hoje, mas cria uma obrigação futura. E, quando registramos uma compra no cartão e seu pagamento, precisamos escolher uma forma de controle que não conte a mesma despesa duas vezes. O orçamento é uma ferramenta de decisão, não um julgamento da família.''',
'''Aqui estão as fichas que chegaram: oito. Aqui está o que a personagem usou: três para um item e duas para outro. Vamos separar o que saiu do que continua com ela. Três mais duas são cinco. Das oito fichas, sobraram três.

Chamar uma coluna de entrou e outra de saiu ajuda a enxergar. O que sobra é o saldo. Se não der para comprar tudo, a personagem pode mudar a escolha ou esperar. Se precisar, a gente conta as fichas uma a uma e deixa os grupos visíveis. Não precisa fazer a conta só de cabeça.''',
'Somar limite do cartão às receitas; misturar mês e ano; confundir crédito em conta com renda.',
'No mês entram R$ 600. Saem R$ 240, R$ 170 e R$ 90. Qual é o saldo?',
'Saídas de R$ 500; saldo de R$ 100. Ainda é preciso considerar despesas que não foram informadas antes de decidir gastar.',
['orcamento-1','orcamento-3','orcamento-n2-1'],'S13 p.37 a 38; S14 p.34 a 35; PDF complementar p.26 a 31')

add('precos','Comparar o que realmente se compra','MA01/MT02',
'Comparar quantidades equivalentes, preço por unidade e custo completo.',
'''Uma embalagem custa menos, mas vem com menos produto. Só olhar o número maior da etiqueta pode enganar. Para comparar ofertas, precisamos perguntar se o produto, a quantidade e as condições são equivalentes.

Podemos calcular preço por unidade: dividir o custo pela quantidade. Se dois cadernos custam doze reais, cada um custa seis. Três por quinze custam cinco por caderno. A segunda oferta tem preço unitário menor. Mas, se você só precisa de um e pode comprá-lo por seis, gastar quinze ainda exige mais dinheiro.

O custo completo pode incluir entrega, deslocamento e acessórios necessários. Uma loja virtual com etiqueta menor pode ficar mais cara após o frete. Qualidade, tamanho e prazo de entrega também precisam atender ao objetivo.

Promoções com pares, pacotes ou brindes exigem ler a condição. Se o desconto vale só para um par, não devemos aplicar a regra automaticamente ao terceiro item. Primeiro representamos as combinações permitidas, depois comparamos os totais. Nas questões, marque a unidade: reais por item, por quilo ou por litro. Uma divisão correta com unidade errada responde a outra pergunta.''',
'''Na primeira barraca, o mesmo suco custa quatro fichas. Na segunda, custa três. Como a quantidade é igual, posso comparar os preços diretamente. Se eu escolher o de três, gasto uma ficha a menos.

Agora aparece uma caixa maior. Antes de dizer que ela é melhor, vamos olhar quanto vem dentro. Uma caixa pode custar mais porque tem mais unidades. Também precisamos saber quantas queremos. Comprar mais do que precisamos só para receber um brinde pode gastar as fichas que seriam usadas em outra escolha.''',
'Comparar embalagens sem comparar quantidade; ignorar frete ou condição de promoção.',
'A mesma camiseta custa R$ 40 mais R$ 12 de entrega em A e R$ 48 com entrega incluída em B. Qual tem menor custo?',
'B custa R$ 48; A custa R$ 52. A diferença é R$ 4, com produto e condições equivalentes.',
['precos-1','precos-2','precos-3','precos-4'],'S13 p.30 a 32; simulado2025 N1 Q01; provas2025 N1 Q06 e N2 Q02')

add('metas','Quanto falta e em quanto tempo?','MA01/MT04',
'Relacionar valor inicial, objetivo, aporte e prazo sem confundir poupar e obter rendimento.',
'''Uma meta financeira fica mais clara quando a gente sabe o que quer, quanto custa, quanto já tem e quando pretende usar o dinheiro. Esses dados ajudam a descobrir quanto falta e a comparar planos possíveis.

Sem rendimento e sem mudança de preço, o valor futuro é o que já temos mais a soma do que vamos guardar. Se faltam cento e vinte reais e guardamos trinta por mês, precisamos de quatro aportes. É importante dizer quando o primeiro depósito acontece. Guardar hoje e guardar no fim do mês podem produzir calendários diferentes.

Se a divisão não der um número inteiro, precisamos considerar o próximo depósito completo. Faltar cento e trinta e guardar trinta por mês exige cinco aportes, não quatro. Depois de quatro, ainda faltariam dez.

O plano pode mudar: preço, renda ou necessidade podem ser diferentes do previsto. Rever a meta é parte do planejamento. Podemos mudar prazo, valor ou alternativa. Guardar dinheiro não cria rendimento automaticamente; se houver investimento, sua regra precisa ser informada. E nenhuma criança precisa ganhar dinheiro ou resolver o orçamento da família para participar destas aulas.''',
'''A personagem quer um livro de seis fichas e já guardou duas. Vamos mostrar duas fichas no caminho até o seis. Faltam quatro. Se ela conseguir guardar mais duas em cada rodada da história, chega ao objetivo depois de duas rodadas.

Se as fichas não chegarem, podemos esperar ou escolher outra coisa. O plano pode mudar. Quem não recebe mesada também pode aprender usando os cartões da história. Para marcar o progresso, a gente pinta os espaços que já foram preenchidos. O desenho mostra o que tem e o que ainda falta.''',
'Desconsiderar o valor já guardado, contar meses em vez de aportes ou arredondar o prazo para baixo.',
'Uma meta custa R$ 230, já há R$ 50 e serão guardados R$ 40 ao fim de cada mês. Quantos aportes são necessários, sem rendimentos?',
'Faltam R$ 180. Quatro aportes somam R$ 160; são necessários cinco. Ao final haverá R$ 250.',
['orcamento-4','orcamento-n2-4','investimentos-1'],'S13 p.37 a 38; S14 parte1; provas2024 N2 Q07 e2025 N1 Q08')

add('porcentagem','Uma parte de qual total?','MA01/MT02',
'Relacionar fração, decimal e porcentagem e identificar a base de cálculo.',
'''Cinquenta por cento significa cinquenta de cada cem partes iguais. É a metade do total. Esse total não precisa ser cem reais. A metade de vinte reais é dez; a metade de duzentos é cem. A porcentagem é igual e a quantidade muda porque a base mudou.

Uma mesma parte pode ser escrita de formas diferentes: metade, um dividido por dois, zero vírgula cinco ou cinquenta por cento. Para calcular uma porcentagem, podemos usar relações conhecidas ou multiplicar a base pela taxa decimal. Dez por cento é um décimo; vinte e cinco por cento é um quarto.

Comece sempre perguntando: porcentagem de quê? Um desconto de vinte por cento sobre cinquenta reais é diferente de vinte por cento sobre oitenta. E, se dez reais representam vinte por cento de um preço, a pergunta está no sentido inverso: precisamos descobrir o total.

Não é necessário decorar uma coleção de regras sem sentido. Podemos desenhar o todo, marcar as partes e depois registrar a conta. Na prova, a operação precisa corresponder ao que se pede: valor da parte, taxa percentual ou valor total. Escrever a unidade da resposta ajuda a perceber a diferença.''',
'''Vamos dividir uma coleção em duas partes iguais. Uma parte é a metade. Se o total tem dez fichas, a metade tem cinco. Se o total tem vinte, a metade tem dez. O tamanho da metade depende do total que escolhemos.

Em uma etiqueta, cinquenta por cento também quer dizer metade. Para descobrir metade de oito reais, podemos formar dois grupos iguais: quatro em cada grupo. Antes de usar o símbolo de porcentagem, vamos conferir o que ele representa. As partes precisam ser iguais; só separar em dois montes diferentes não forma duas metades.''',
'Tratar 20% como R$ 20 independentemente do total; confundir parte com valor final.',
'Quanto são 25% de R$ 80? Que fração do total isso representa?',
'R$ 20. Representam um quarto: 80 ÷ 4 = 20.',
['porcentagem-1','porcentagem-2','porcentagem-3','porcentagem-n2-1'],'S13 p.31 a 32; guia Construtor/Inventor Matemática')

add('descontos','Desconto, aumento e nova base','MA01/MT02',
'Calcular variações percentuais e verificar a base em mudanças sucessivas.',
'''Um desconto de vinte por cento significa retirar vinte por cento do preço de referência. Se o preço é cem reais, o desconto é vinte e o novo preço é oitenta. Calcular o desconto e calcular o preço final são perguntas diferentes.

Podemos representar o preço final multiplicando por um fator. Com desconto de vinte por cento, fica oitenta por cento: fator zero vírgula oito. Com aumento de vinte por cento, fica cento e vinte por cento: fator um vírgula dois.

Quando há uma segunda mudança, a base pode ser o preço novo. Um item de cem reais aumenta vinte por cento e passa a cento e vinte. Se depois recebe desconto de vinte por cento, o desconto é vinte e quatro, e o preço passa a noventa e seis. Não volta a cem, porque as bases são diferentes.

Para conferir, escreva um valor em cada etapa: antes, depois do aumento e depois do desconto. Se a pergunta pedir o preço original, podemos desfazer a multiplicação dividindo pelo fator. Não basta somar o mesmo percentual ao preço com desconto. Primeiro leia qual preço serve de referência e só então escolha a conta.''',
'''Um brinquedo de dez fichas aparece pela metade do preço. Metade de dez é cinco. Então a gente paga cinco e deixa de pagar cinco. Um número mostra o desconto; o outro mostra o que será pago. Neste exemplo eles são iguais porque dividimos o preço ao meio.

Em outro cartaz, o preço caiu de dez para oito. O desconto foi de duas fichas, mas a compra custa oito. Olhar o antes e o depois ajuda a perceber qual número responde à pergunta. Vamos deixar as duas etiquetas visíveis para comparar.''',
'Somar percentuais sucessivos como se tivessem sempre a mesma base.',
'Um produto de R$ 100 aumenta 10% e depois recebe desconto de 10%. Qual é o preço final?',
'R$ 99: 100 × 1,10 = 110; 110 × 0,90 = 99. Os 10% do desconto são R$ 11.',
['porcentagem-4','porcentagem-5','porcentagem-n2-2','porcentagem-n2-3'],'S13 p.32; prova2025 N2 Q06; guia Arquiteto Matemática')

add('juros-simples','O valor inicial como referência','MA01/MT02',
'Distinguir capital, juros e montante e calcular crescimento simples com taxa e prazo compatíveis.',
'''Juros são uma remuneração pelo uso do dinheiro ao longo do tempo. Quem toma um empréstimo pode pagá-los; quem empresta ou investe pode recebê-los. O valor inicial recebe o nome de capital. O montante é o capital somado aos juros acumulados.

No regime simples, a base de cálculo é sempre o capital inicial. Vamos usar uma simulação com cem reais a dez por cento por mês. Os juros são dez reais em cada mês. Ao fim do primeiro mês, cento e dez. Ao fim do segundo, cento e vinte. Ao fim do terceiro, cento e trinta. O acréscimo é constante.

A expressão é juros iguais a capital vezes taxa vezes número de períodos. Para obter o montante, somamos o capital. Uma taxa de dez por cento entra na multiplicação como zero vírgula dez. Taxa mensal pede prazo em meses; taxa anual pede prazo em anos, salvo conversão ensinada.

Nesta simulação não há depósitos adicionais, pagamentos intermediários, impostos ou tarifas. Se qualquer um deles aparecer, precisamos acompanhar os movimentos. Não basta aplicar uma fórmula e ignorar o que entrou ou saiu. O exemplo serve para entender a regra, não para indicar uma taxa oferecida no mercado.''',
'''Na história, uma pessoa usa dez fichas emprestadas e combina devolver as dez mais uma ficha depois de uma rodada. Essa ficha a mais é chamada de juro. No final ela devolve onze, não apenas uma.

Agora o combinado é acrescentar uma ficha por rodada, sempre por causa das dez iniciais. Duas rodadas acrescentam duas. Três acrescentam três. Podemos colocar as fichas numa linha para enxergar o que foi emprestado e o que foi acrescentado. Esse é um combinado de brincadeira para conhecer a ideia; ninguém precisa emprestar dinheiro de verdade.''',
'Responder apenas os juros quando foi pedido o total; usar 10 em vez de 0,10.',
'R$ 200 rendem juros simples de 5% ao mês durante três meses. Quais são os juros e o montante?',
'R$ 10 por mês; R$ 30 de juros; montante de R$ 230. Hipótese sem outros movimentos.',
['juros-1','modelos-financeiros-1'],'S13 p.33 a 35; S14 p.30 a 32; S15 p.38 a 40')

add('juros-compostos','Quando os juros entram na base','MA01/MT02',
'Acompanhar crescimento composto por períodos e explicar a mudança da base.',
'''Nos juros compostos, o saldo de um período passa a ser a base do período seguinte. Numa simulação de cem reais a dez por cento ao mês, sem retiradas, o primeiro mês termina com cento e dez. No segundo, dez por cento são calculados sobre cento e dez: onze reais. O saldo passa a cento e vinte e um.

Compare com os juros simples: usando o mesmo capital, taxa e dois períodos, o montante simples seria cento e vinte. A diferença de um real aparece porque, no composto, o juro do primeiro período também recebeu juro.

Podemos registrar mês a mês ou escrever montante igual a capital multiplicado pelo fator um mais a taxa, elevado ao número de períodos. A potência representa a repetição da multiplicação. Antes da fórmula, confira se entende qual número é atualizado.

O efeito também pode aumentar dívidas. Não é uma promessa de enriquecimento: depende da taxa, do tempo, das condições e dos riscos. E guardar dez reais novos a cada mês é um aporte, não um juro. Quando há aportes, cada depósito começa a render em sua própria data. Uma tabela de movimentos evita atribuir o mesmo tempo de rendimento a todos.''',
'''Vamos comparar dois combinados de brincadeira. No primeiro, acrescentamos sempre uma ficha por rodada. No segundo, o acréscimo depende do grupo que já existe: quando o grupo cresce, a base para o próximo acréscimo também cresce.

Observe o exemplo desenhado: dez viram onze. Depois, com uma taxa de dez por cento, onze viram doze reais e dez centavos. O segundo acréscimo foi maior porque usamos o novo valor. Para quem ainda não trabalha com centavos, vamos apenas comparar as barras prontas e mostrar que o segundo acréscimo não ficou igual ao primeiro.''',
'Calcular juros compostos sempre sobre o capital; confundir novos depósitos com rendimento.',
'R$ 100 crescem 10% em cada um de dois períodos, sem outros movimentos. Qual é o montante?',
'R$ 121: 100 × 1,10 × 1,10. Os juros são R$ 21.',
['juros-2','investimentos-2','modelos-financeiros-1'],'S13 p.34 a 35; prova2024 N1 Q01; prova2025 N2 Q07')

add('credito','Uma parcela faz parte de um compromisso','MA01/MT04',
'Comparar total, prazo e condições de crédito e distinguir juros de amortização.',
'''Uma parcela pequena pode caber no mês e ainda formar uma compra cara. Se o preço à vista é trezentos reais e a proposta são seis parcelas de sessenta, o total é trezentos e sessenta. A diferença é sessenta reais. Esse cálculo mostra o custo adicional total, mas não informa sozinho a taxa mensal do financiamento.

Crédito antecipa um recurso que precisa ser devolvido. A devolução do principal é chamada amortização. Juros remuneram o uso do dinheiro. Tarifas, seguros e outros encargos podem aumentar o custo. Em contratos reais, o custo efetivo total, ou CET, ajuda a comparar o conjunto dos encargos.

Para comparar as propostas, vamos conferir o preço, a entrada, as datas, o número de parcelas e o custo completo. Também precisamos saber se o compromisso cabe no orçamento sem comprometer despesas essenciais. O menor custo total e a menor parcela são critérios diferentes.

Para entender uma dívida, vamos olhar o motivo, o custo e o prazo. Finalidade, condições e capacidade de pagamento importam. Na prova, vamos fazer a conta com as condições que o enunciado informa. E promessa de ganho rápido, aposta ou compra por pressão não deve ser tratada como plano seguro para pagar uma obrigação.''',
'''A personagem pode pagar seis fichas hoje ou combinar três pagamentos de três. Vamos colocar três grupos de três na mesa: são nove fichas ao todo. Cada pagamento é menor que seis, mas o conjunto custa mais.

O combinado para depois continua existindo mesmo quando a pessoa já levou o objeto. Por isso a gente pergunta quanto vai pagar no total e o que ficará comprometido. Nas nossas histórias, os compromissos são de faz de conta. Crianças podem conhecer o assunto sem assumir dívidas ou responsabilidades dos adultos.''',
'Escolher só pela parcela; dividir o acréscimo total pelo número de meses e chamá-lo de taxa efetiva.',
'Uma compra custa R$ 180 à vista ou quatro parcelas de R$ 50. Qual é o custo adicional nominal do parcelamento?',
'Total de R$ 200; acréscimo de R$ 20. Isso não é uma taxa mensal efetiva calculada.',
['juros-3','equivalencia-temporal-2'],'S13 p.18 a 20,38; PDF complementar p.32 a 34; simulado2025 N1 Q06')

add('inflacao','O mesmo dinheiro compra a mesma coisa?','MA01/MT03',
'Relacionar aumento geral de preços e poder de compra, distinguindo preço isolado e índice.',
'''Ter mais reais e comprar mais coisas não são sempre a mesma situação. Se uma cesta custava cem reais e passa a cento e dez, agora precisamos de dez reais a mais para comprar essa mesma cesta. O poder de compra de cem reais em relação à cesta diminuiu.

Inflação é o aumento do nível geral de preços num período. Um único produto subir não basta para medir a inflação de toda a economia. Índices acompanham conjuntos de produtos e serviços, com pesos e métodos definidos. O IPCA é calculado pelo IBGE; o IGP-M, pela Fundação Getulio Vargas. Eles não medem exatamente a mesma cesta.

Uma família pode perceber aumentos diferentes dos do índice porque seu consumo tem outra composição. Na prova, use o índice e o período informados. Não troque uma taxa mensal por uma anual nem suponha que o preço de todos os itens muda igualmente.

Para comparar rendimento e inflação, precisamos do mesmo período. Se um investimento cresce dez por cento e os preços sobem dez por cento, o poder de compra bruto fica aproximadamente preservado nesse modelo, antes de custos. O saldo pode crescer e ainda comprar menos. Por isso, precisamos comparar o rendimento com a inflação.''',
'''Ontem, dez fichas compravam cinco itens de duas fichas. Na nova etiqueta, cada item custa cinco fichas. As mesmas dez agora compram dois. O número de fichas não mudou, mas a quantidade que conseguimos comprar mudou.

Quando muitos preços aumentam numa economia, usamos a palavra inflação. Nem tudo aumenta igual. Para aprender, vamos olhar as etiquetas da mesma cesta em dois momentos. Podemos comparar usando objetos e apontar em qual situação o mesmo dinheiro compra mais. Não precisamos começar calculando porcentagens.''',
'Definir inflação apenas pela alta de um item; comparar índices de períodos diferentes.',
'Uma cesta custa R$ 100 e passa a R$ 110. Um saldo também passa de R$ 100 para R$ 110. O poder de compra aumentou nessa comparação?',
'Não. Continua comprando uma cesta, antes de custos. O crescimento nominal acompanhou o preço.',
['inflacao-1','inflacao-2','inflacao-3'],'S13 p.36; S14 p.33; S15 p.41; provas2025 N1 Q17 e N2 Q08')

add('selic','A taxa de referência e o Copom','MA01/MT03',
'Distinguir Selic, inflação e CDI e explicar a influência dos juros sem relações automáticas.',
'''Selic é a taxa básica de juros da economia brasileira. A meta da Selic é definida pelo Copom, o Comitê de Política Monetária do Banco Central. Essa decisão influencia o custo do crédito, decisões de consumo e investimento e os rendimentos de certas aplicações.

Quando a inflação e suas expectativas pressionam, juros maiores podem ajudar a conter a demanda e a pressão sobre preços. Esse efeito não é imediato nem garantido pela alta isolada de uma taxa. O Copom considera o cenário e busca cumprir o objetivo de inflação. Não existe uma regra de que todo preço cairá na próxima compra.

A taxa de um empréstimo individual não precisa ser igual à Selic. Ela pode incluir risco de crédito, custos e outras condições. Selic também não é sinônimo de inflação, crescimento do PIB ou lucro da bolsa.

Ao ler uma notícia, confira a data e se ela descreve uma taxa anual, uma variação ou uma expectativa. Se uma taxa passa de dez para onze por cento ao ano, a diferença é um ponto percentual; o aumento relativo é de dez por cento. Distinguir essas duas medidas evita interpretações erradas. Não usaremos uma taxa histórica como se fosse a taxa atual.''',
'''Algumas decisões sobre dinheiro usam uma taxa de referência chamada Selic. Ela ajuda a orientar os juros da economia. Quem decide sua meta é um grupo do Banco Central chamado Copom.

Isso é diferente do preço que aparece na loja. Se um cartaz diz Selic de dez por cento ao ano, ele está falando de uma referência de juros, não de um desconto de dez reais. Nas nossas imagens, vamos separar três cartões: juros, preços e produção. Cada um conta uma parte diferente da história da economia.''',
'Chamar Selic de inflação ou taxa máxima dos empréstimos; confundir porcentagem e ponto percentual.',
'Uma taxa anual vai de 10% para 12%. Quantos pontos percentuais ela aumentou?',
'Dois pontos percentuais. O aumento relativo da taxa é 20%, outra medida.',
['inflacao-5','cenarios-2'],'S13 p.36; provas2024 N1 Q02 e2025 N2 Q05')

add('pib','Produção não conta toda a história','MA01/MT03',
'Explicar o que o PIB mede e reconhecer limites de interpretações sobre bem-estar e distribuição.',
'''O PIB, Produto Interno Bruto, mede o valor dos bens e serviços finais produzidos dentro de um território num período. A palavra finais importa: evita contar várias vezes o mesmo valor nas etapas de produção. Uma padaria compra farinha e vende pão; não devemos simplesmente somar tudo como se fossem produções finais independentes.

O PIB ajuda a acompanhar a atividade econômica. Para comparar a quantidade produzida ao longo do tempo, é preciso separar a variação dos preços. Um valor em reais maior pode refletir aumento de preços, de produção ou dos dois.

Mais atividade pode estar associada a investimentos, empregos e renda, mas essas relações não são garantias para cada pessoa. O PIB sozinho não mostra como a renda é distribuída, a qualidade de todos os serviços, o trabalho não remunerado ou a preservação ambiental.

Em questões, desconfie de afirmações absolutas como crescimento do PIB sempre elimina a pobreza. Podemos reconhecer uma relação geral sem transformá-la numa certeza. Entender o indicador inclui dizer que pergunta ele ajuda a responder e que pergunta precisa de outras informações.''',
'''Numa cidade, pessoas fazem produtos e prestam serviços. Uma pessoa produz pão. Outra conserta bicicletas. Outra oferece um serviço de transporte. A economia reúne muitos tipos de produção.

Existe uma medida chamada PIB que ajuda a acompanhar o valor dessa produção num período. Ela não mostra sozinha se todas as pessoas vivem bem. Na nossa cidade desenhada, pode haver mais produção e ainda existirem pessoas precisando de apoio. Vamos separar duas perguntas: quanto foi produzido e como as pessoas estão vivendo.''',
'Confundir PIB com estoque de riqueza, soma de vendas repetidas ou medida completa de bem-estar.',
'Se o PIB cresceu, podemos concluir que a renda de todas as famílias aumentou igualmente?',
'Não. O PIB não informa sozinho a distribuição da renda nem o resultado para cada família.',
['cenarios-1'],'S13 p.36 a 37; S14 p.33 a 34; prova2025 N3 Q07')

add('poupar','Guardar, investir e ter um objetivo','MA02/MT01',
'Distinguir aportes, rendimento e risco e relacionar objetivo, prazo e recurso disponível.',
'''Poupar é separar uma parte dos recursos para outro momento. Investir é aplicar recursos em algo com expectativa de benefício, respeitando suas condições e riscos. O cofrinho pode ajudar a poupar, mas não paga juros apenas porque o dinheiro ficou ali.

Há três perguntas úteis antes de comparar aplicações: para que será usado o dinheiro, quando pode ser necessário e que perdas ou indisponibilidade a pessoa pode suportar. Uma reserva para imprevistos tem exigências diferentes de um objetivo distante.

O resultado de uma aplicação precisa separar o que foi depositado do que rendeu. Se entraram cem reais iniciais e mais vinte por depósito, chegar a cento e vinte não demonstra juro. O acréscimo pode ter vindo apenas do novo aporte.

Conhecer investimentos não obriga você a abrir conta, comprar produtos ou ter renda. Vamos trabalhar com exemplos hipotéticos. Não há uma aplicação que seja a melhor para todo mundo. A finalidade e as condições vêm antes da maior taxa anunciada. Para crianças, o cuidado com despesas essenciais continua sendo responsabilidade dos adultos.''',
'''Uma personagem guarda três fichas numa caixa e acrescenta duas na rodada seguinte. Agora tem cinco porque colocou mais duas. A caixa não criou fichas. Isso é guardar para usar depois.

Em algumas aplicações, existe uma regra de rendimento, mas também há condições e riscos. Vamos conhecer essas ideias em histórias. Para começar, basta distinguir o que a pessoa colocou do que seria um ganho. Não é preciso receber mesada, ter uma conta ou fazer uma compra para acompanhar.''',
'Atribuir aos juros um crescimento causado por depósitos; prometer ganho sem risco.',
'O saldo passou de R$ 100 para R$ 150 após um depósito de R$ 50, sem rendimento. Quanto foi ganho em juros?',
'Zero. O aumento foi integralmente causado pelo aporte.',
['investimentos-1','investimentos-2'],'S13 p.21 a 22,39; PDF complementar p.21 a 25')

add('risco','Risco, retorno, prazo e liquidez','MA02/MT02',
'Distinguir riscos de crédito, mercado e liquidez e comparar opções segundo uma finalidade.',
'''Rentabilidade é a relação entre resultado e valor investido. Liquidez é a facilidade de transformar um recurso em dinheiro disponível, nas condições e no prazo necessários. Vencimento é a data prevista para o compromisso terminar. Uma aplicação pode ter vencimento distante e permitir venda antes, mas por um preço diferente.

Risco de crédito é a possibilidade de o devedor não pagar. Risco de mercado envolve oscilações de preço ou taxa que afetam o valor. Risco de liquidez envolve dificuldade de obter o dinheiro quando precisamos, inclusive sem aceitar uma perda relevante.

Uma taxa anunciada maior não elimina esses riscos. Pode ser oferecida como compensação por condições menos favoráveis. Diversificar pode reduzir a concentração, mas não retira todos os riscos. Vários produtos do mesmo emissor ainda podem compartilhar uma mesma fonte de risco.

Para comparar, coloque as condições lado a lado. Uma reserva para um gasto inesperado precisa estar acessível; uma aplicação travada pode não servir mesmo oferecendo mais retorno. Na questão, a melhor alternativa é a que atende aos critérios informados, não a que tem sempre o maior número. Pedir a regra de resgate e identificar o devedor é parte da análise.''',
'''Um personagem precisa das fichas amanhã. Uma caixa permite retirar hoje. A outra só abre depois de muitas rodadas. Mesmo que a segunda prometa mais fichas, ela não atende ao prazo de amanhã.

Poder recuperar o dinheiro quando precisamos tem um nome: liquidez. Também precisamos saber se quem deve pagar vai conseguir e se o valor pode mudar. Vamos comparar uma coisa de cada vez: quando posso pegar, quem precisa devolver e quanto pode valer. Os desenhos ajudam a manter essas perguntas visíveis.''',
'Tomar liquidez diária como ausência de oscilação ou garantia de retorno; usar só a rentabilidade.',
'O dinheiro será necessário amanhã. Uma opção só pode ser resgatada em 90 dias. Ela atende ao prazo?',
'Não. A restrição de liquidez impede atender à necessidade, independentemente da taxa anunciada.',
['investimentos-3','renda-fixa-2','renda-variavel-2'],'S13 p.41 a 43; prova2025 N1 Q18; simulado2025 N2 Q15')

add('renda-fixa','O que fica combinado na renda fixa?','MA02/MT01',
'Reconhecer regras prefixadas, pós-fixadas e híbridas sem concluir risco zero.',
'''Ao comprar um título de renda fixa, em geral o investidor se torna credor: empresta recursos a um emissor e recebe um compromisso de pagamento. A regra de remuneração é conhecida na contratação. Isso não significa que o valor nunca oscila ou que não há risco de não pagamento.

Na remuneração prefixada, a taxa é definida de início. Na pós-fixada, o resultado acompanha um indicador, conforme uma regra contratada. Sabemos a regra, mas o valor futuro pode depender de taxas que ainda mudarão. Na híbrida, combinam-se uma parcela ligada a um indicador e uma taxa previamente definida.

Imagine três cartões: dez por cento ao ano; cem por cento do CDI; IPCA mais cinco por cento ao ano. O primeiro é prefixado, o segundo pós-fixado, o terceiro híbrido. Os números são hipóteses para identificar regras, não ofertas atuais.

Para comparar resultados, ainda precisamos de prazo, risco, impostos, custos e condições de resgate. Mesmo uma taxa prefixada não garante receber o montante contratado se houver inadimplência. E vender um título antes do vencimento pode produzir preço diferente do esperado. O nome renda fixa descreve a regra contratada; a análise continua necessária.''',
'''Imagine um combinado que diz quanto será acrescentado depois de uma rodada. Outro combinado diz que o acréscimo seguirá um número que ainda pode mudar. No primeiro conhecemos a taxa. No segundo conhecemos a regra, mas precisamos esperar a referência.

Em investimentos chamados de renda fixa, a regra é combinada no início. Não quer dizer que tudo é igual ou que nada pode dar errado. Vamos comparar os cartões pelo que dizem, sem escolher uma aplicação de verdade: taxa já definida, taxa que acompanha uma referência ou combinação das duas.''',
'Concluir que renda fixa não oscila ou que pós-fixado tem uma regra desconhecida.',
'Classifique: 9% ao ano; 100% do CDI; IPCA mais 4% ao ano.',
'Prefixado, pós-fixado e híbrido, respectivamente. A classificação não basta para escolher o investimento.',
['renda-fixa-1','investimentos-1'],'S13 p.39 a 40; S14 p.36 a 37; prova2025 N1 Q15')

add('indexadores','CDI, IPCA e comparações de rendimento','MA02/MT01',
'Interpretar indicadores e percentuais de uma referência; distinguir aproximação de cálculo exato.',
'''Quando alguém diz cem por cento do CDI, está dizendo que o rendimento segue a referência contratada, não que o dinheiro dobra. O nome CDI aparece nas provas como referência de juros ligada às operações entre instituições financeiras. A taxa DI é a referência normalmente chamada de CDI no cotidiano e costuma acompanhar de perto a Selic, sem ser a mesma coisa.

Num modelo simplificado de um período, se a referência é dez por cento, cento e dez por cento dessa taxa correspondem a onze por cento. A conta é um vírgula dez vezes dez. Na operação real, a aplicação do percentual segue regras de acumulação diária; não devemos apresentar essa aproximação como fórmula universal para qualquer prazo.

IPCA e IGP-M medem inflação por metodologias diferentes. Selic é referência de juros. TR significa Taxa Referencial. Saber a função evita trocar índices só porque todos aparecem como percentuais.

No título IPCA mais cinco por cento, há correção ligada à inflação e uma taxa real contratada. Em um modelo anual com inflação de quatro por cento e taxa real de cinco, o fator é um vírgula zero quatro vezes um vírgula zero cinco: resultado de nove vírgula dois por cento. Somar quatro e cinco dá uma aproximação, não o resultado exato.''',
'''Um cartão pode dizer: o acréscimo vai acompanhar uma referência. Essa referência funciona como uma medida que precisa ser consultada. CDI é um nome que aparece quando falamos de juros. IPCA aparece quando falamos de inflação.

Para começar, vamos ligar cada cartão à pergunta que ele ajuda a responder: preços ou juros? Não é preciso calcular taxas diferentes ao mesmo tempo. Quando a regra acompanha uma referência, sabemos como será calculada, mas a referência ainda pode mudar. Essa é a ideia principal desta comparação.''',
'Ler 110% do CDI como rendimento de 110% sobre o capital; somar exatamente inflação e taxa real.',
'Em um modelo anual, inflação de 4% e taxa real de 5% compõem qual rendimento nominal exato?',
'(1,04 × 1,05) − 1 = 0,092: 9,2%, antes de custos. A soma de 9% é aproximação.',
['renda-fixa-1','inflacao-4'],'S13 p.40 a 41; prova2025 N3 Q12,15,17; CVM/educação financeira')

add('poupanca','Poupar é uma ação; poupança é um produto','MA02/MT02',
'Distinguir o hábito de poupar da aplicação poupança e compreender sua regra de remuneração.',
'''A palavra poupança pode aparecer em dois sentidos. Poupar é guardar parte dos recursos para depois. Caderneta de poupança é um produto financeiro com regras específicas. É possível poupar usando outros produtos e é possível ter uma conta sem manter um plano de poupança.

Para depósitos sujeitos à regra nova, a remuneração combina TR e uma parcela adicional. Se a meta Selic supera oito vírgula cinco por cento ao ano, a parcela adicional é meio por cento ao mês. Se a meta é igual ou inferior ao limite, a parcela adicional corresponde a setenta por cento da meta anual, mensalizada.

Para pessoas físicas, o crédito do rendimento ocorre na data de aniversário, sobre o menor saldo do período. Retirar antes pode impedir o rendimento daquele ciclo sobre o valor retirado. Liquidez e momento do rendimento são coisas diferentes. Depósitos antigos podem seguir regra anterior.

Não vamos comparar produtos apenas pela fama ou por uma taxa solta. Precisamos do mesmo prazo, das condições de acesso e dos custos. Uma alternativa render diariamente não basta para demonstrar que sempre terá o maior resultado líquido em qualquer situação. Nas questões, identifique qual regra e qual cenário foram informados.''',
'''Guardar para depois é poupar. A caderneta de poupança é um dos lugares que aparecem quando os adultos falam de aplicações. Ela tem uma regra para calcular e creditar rendimentos.

Ter dinheiro numa caixa de casa e ter uma aplicação não são a mesma coisa. A caixa guarda as fichas; ela não aumenta o valor sozinha. Na poupança, precisamos observar a regra e a data em que o rendimento é creditado. Para esta primeira conversa, basta separar o hábito de guardar do nome de um produto.''',
'Afirmar que poupança sempre paga 70% da Selic ou que remunera diariamente como crédito ao cliente.',
'Sacar antes da data de aniversário pode afetar qual aspecto da poupança?',
'O rendimento do ciclo sobre o valor retirado. Conseguir sacar e receber rendimento são aspectos distintos.',
['renda-fixa-3','investimentos-3'],'S13 p.42 a 43; Banco Central: Remuneração dos Depósitos de Poupança, consulta12/12/2026')

add('titulos-publicos','Os títulos do Tesouro e seus objetivos','MA02/MT02',
'Relacionar emissão pública, regra de rendimento e fluxo de pagamentos dos principais títulos.',
'''No título público federal, o credor empresta ao Tesouro Nacional. Tesouro Direto é o programa de acesso de pessoas físicas a esses títulos. Não é uma empresa que vende participação societária ao investidor.

Tesouro Selic acompanha uma referência ligada à Selic. Tesouro Prefixado tem taxa definida na contratação. Tesouro IPCA mais combina inflação e taxa real. Em títulos vendidos antes do vencimento, o preço pode variar, inclusive em renda fixa. A maior previsibilidade da regra não elimina essa possibilidade.

Tesouro Educa mais e Tesouro Renda mais organizam uma fase de acumulação e outra de pagamentos mensais. No desenho desses produtos, Educa mais paga durante cinco anos; Renda mais, durante vinte. Esses pagamentos envolvem devolução do investimento e rendimentos; não são juros perpétuos. O nome educação não garante vaga numa faculdade nem obriga o uso do dinheiro numa instituição específica.

O caderno de dois mil e vinte e seis também inclui Tesouro Reserva. A fonte oficial consultada o apresenta com remuneração de cem por cento da Selic e operações praticamente contínuas, sujeitas a condições e janelas de manutenção. Não devemos atribuir suas condições automaticamente ao Tesouro Selic ou aos demais títulos. Para cada objetivo, leia regra, prazo, fluxo e disponibilidade.''',
'''Quando alguém compra um título público, está emprestando dinheiro ao governo federal. Isso é diferente de comprar uma parte de uma loja. Existe um combinado de pagamento e uma regra de rendimento.

Os nomes dos títulos ajudam a reconhecer propostas diferentes. Selic lembra uma referência de juros. IPCA mais lembra inflação e uma taxa. Educa mais foi pensado para uma renda por um período ligado aos estudos; Renda mais, para renda complementar por um período maior. Não vamos decorar todos os detalhes de uma vez. Primeiro, vamos distinguir emprestar de virar sócio e olhar quando o dinheiro será necessário.''',
'Tratar Educa+ como garantia de matrícula; interpretar pagamentos mensais como renda eterna; prometer preço estável.',
'Um título organiza pagamentos mensais por cinco anos a partir de uma data. Qual nome aparece associado a esse desenho no Tesouro Direto?',
'Tesouro Educa+. Isso não representa promessa de vaga nem rendimento perpétuo.',
['renda-fixa-1','renda-fixa-2'],'S13 p.43 a 44; S14 p.40 a 41; Tesouro Direto/Reserva, consulta12/12/2026')

add('cdb','Quem recebe o empréstimo?','MA02/MT02',
'Distinguir títulos de bancos, cooperativas e empresas e separar dívida de participação societária.',
'''Os nomes dos investimentos ficam mais claros quando identificamos o emissor, ou seja, quem assume o compromisso. No CDB, Certificado de Depósito Bancário, emprestamos a um banco. Na debênture, emprestamos à empresa emissora. Comprar uma ação, por sua vez, é adquirir participação societária; o investidor não recebe o mesmo compromisso de juros de um empréstimo.

LCI e LCA são letras de crédito emitidas por instituições financeiras e relacionadas, respectivamente, aos setores imobiliário e do agronegócio. O nome do setor não transforma o título em imóvel ou em ação de uma fazenda. RDC é Recibo de Depósito Cooperativo, associado a cooperativas de crédito. RDB é Recibo de Depósito Bancário; as siglas não são intercambiáveis.

Esses produtos podem ter regras e prazos diferentes. A taxa pode ser prefixada ou ligada a uma referência. A possibilidade de resgate e a proteção aplicável precisam ser verificadas, não presumidas pelo nome.

Uma empresa pode captar com dívida ou com participação societária. Ao ler a história, pergunte: ela se comprometeu a devolver um empréstimo ou ofereceu participação nos resultados e riscos? Essa distinção resolve muitas classificações. Não é necessário escolher um produto real para compreender o papel do credor e do sócio.''',
'''Uma pessoa empresta fichas a um banco numa história e recebe um combinado de devolução. Esse papel é diferente de possuir um pedaço de uma empresa. No empréstimo, queremos saber quem deve pagar e qual é o combinado.

CDB é um nome de título em que o banco é o devedor. Debênture é um título de dívida de empresa. Por enquanto, vamos ligar os dois cartões ao desenho de quem recebeu o empréstimo. Podemos falar e apontar; decorar todas as letras não será a primeira exigência.''',
'Confundir CDB, RDC e RDB; dizer que quem compra debênture virou sócio.',
'Uma empresa vende um título com compromisso de devolver o valor acrescido de juros. Isso descreve dívida ou participação societária?',
'Dívida. Uma debênture é um exemplo; ações representam participação societária.',
['renda-fixa-4'],'S13 p.44 a 45; provas2024 N1 Q10,2025 N3 Q18')

add('garantias','Proteção tem cobertura e limite','MA02/MT02',
'Reconhecer o papel e os limites de garantias sem concluir risco zero.',
'''Garantia de depósitos é uma proteção para créditos e produtos elegíveis quando ocorre uma situação prevista nas regras. Não significa que qualquer investimento seja protegido ou que todo dinheiro seja devolvido de imediato.

O FGC, Fundo Garantidor de Créditos, protege determinados depósitos e títulos de instituições associadas. Na regra ordinária consultada, o limite é de duzentos e cinquenta mil reais por CPF ou CNPJ, por instituição ou conglomerado financeiro, somando os produtos cobertos. Há também teto global de um milhão de reais em quatro anos. Não é um limite novo para cada produto no mesmo banco.

Cooperativas têm mecanismo próprio, o FGCoop, com regras de cobertura a consultar. Não devemos trocar os nomes dos fundos. Títulos do Tesouro são compromissos do Tesouro Nacional e não contam com cobertura do FGC. Ações, cotas de fundos e debêntures também não recebem a garantia ordinária só por serem compradas num banco ou numa corretora.

A proteção de crédito não elimina oscilação de preço, restrição de resgate nem prazo de processamento. Ao analisar, separe quatro perguntas: qual produto, qual emissor, qual proteção e quais limites? A palavra garantido sem essas condições é uma explicação incompleta.''',
'''Alguns depósitos e títulos têm uma proteção específica se a instituição enfrentar uma situação prevista nas regras. Essa proteção tem nome e condições. Ela não cobre tudo que existe num aplicativo de banco.

Vamos usar cartões: o produto, quem deve pagar e a proteção que pode existir. Mesmo com proteção, pode haver regras sobre quando o dinheiro ficará disponível. Por isso a gente não diz que nunca pode acontecer problema. A primeira descoberta é que uma palavra no anúncio não substitui a leitura do combinado.''',
'Aplicar o limite por produto; atribuir FGC a ações, fundos, Tesouro ou a qualquer aplicação vendida por banco.',
'Dois CDBs cobertos de R$ 150 mil estão no mesmo conglomerado. O limite ordinário de R$ 250 mil se aplica uma vez ou uma vez a cada CDB?',
'Uma vez ao conjunto de créditos cobertos naquele conglomerado, observadas as demais regras. Não são R$ 250 mil por CDB.',
['renda-fixa-4','investimentos-3'],'S13 p.41 a 42; FGC Sobre Garantia, consulta12/12/2026')

add('acoes','Emprestar e ser sócio são papéis diferentes','MA03/MT01',
'Reconhecer participação societária, oscilação, dividendos e retorno total sem prometer ganhos.',
'''Uma ação representa participação numa empresa. O acionista participa dos riscos e dos resultados conforme as características de sua posição. Não tem um acordo de que receberá sempre um juro fixo, como numa regra de dívida.

O preço de uma ação pode subir ou cair. Dividendos são distribuições de resultados quando realizadas; não são pagamentos fixos garantidos em todo mês. Para analisar o retorno de uma situação simplificada, precisamos considerar tanto a variação do preço quanto as distribuições recebidas.

Imagine que uma ação custou cem reais, pagou seis de distribuição e foi vendida por noventa e oito. O resultado bruto foi quatro reais positivos: noventa e oito mais seis menos cem. Olhar só a venda mostraria uma perda de dois e deixaria de fora o que foi recebido. Em outros casos pode haver perda mesmo após dividendos.

Oscilação não permite prever sozinho o próximo movimento. Um investimento ter subido no passado não garante repetição. Diversificação pode reduzir a dependência de uma única empresa, mas não assegura lucro. Aqui vamos compreender os mecanismos e as informações do enunciado; não vamos escolher ações nem criar uma competição para ganhar dinheiro real.''',
'''Imagine uma empresa desenhada em partes. Uma ação representa uma participação nessa empresa. Isso é diferente de emprestar fichas com um pagamento combinado. O valor dessa participação pode aumentar ou diminuir.

Na história, o cartão que valia dez passa a valer oito e depois onze. A mudança é chamada oscilação. Não podemos afirmar que a próxima rodada vai subir só porque a última subiu. Vamos observar dois caminhos possíveis e conservar a ideia de que o resultado não é um número certo combinado de antemão.''',
'Prometer dividendos fixos; confundir uma distribuição com lucro total; afirmar que passado garante futuro.',
'Uma participação foi comprada por R$ 50, distribuiu R$ 4 e foi vendida por R$ 48. Qual foi o resultado bruto, sem custos?',
'R$ 2 positivos: 48 + 4 − 50. A queda de preço não é o único fluxo.',
['renda-variavel-1','renda-variavel-2','renda-variavel-4'],'S13 p.46 a 49; S14 p.43 a 46; simulado2025 N1 Q20')

add('bolsa','Bolsa, índices e diferentes fundos','MA03/MT02 a 03',
'Distinguir bolsa e índice e reconhecer FII, Fiagro, ETF e BDR por suas características.',
'''A bolsa organiza a negociação de ativos. No Brasil, a B3 reúne estruturas que se formaram por integrações institucionais. Bovespa e BM&F se uniram em dois mil e oito; a integração com a Cetip originou a B3 em dois mil e dezessete. O Ibovespa é um índice de referência do mercado de ações, não uma instituição nem uma garantia de desempenho de cada empresa.

Um índice acompanha uma carteira definida por metodologia. Ele não é uma média simples de todas as empresas do país. Um ETF é um fundo de índice: busca acompanhar uma referência. Existem ETFs ligados a ações e também a índices de renda fixa. É preciso ler o que está dentro, não concluir a categoria apenas pela forma de negociação.

Fundos imobiliários investem em ativos ligados ao setor imobiliário. Fiagros se ligam às cadeias do agronegócio. BDRs são certificados negociados no Brasil que representam ativos do exterior. As características e riscos dependem do produto representado.

Nenhum desses nomes assegura renda mensal fixa ou lucro. Quando uma questão simplifica a categoria, identifique qual exemplo ela descreve. Para entender, faça duas perguntas: o que estou adquirindo e de que ativos depende o resultado? Nome, emissor, referência e ambiente de negociação são informações diferentes.''',
'''A bolsa é um lugar organizado para negociar investimentos. Hoje essas negociações acontecem por sistemas eletrônicos. B3 é o nome da bolsa brasileira. Ibovespa é o nome de uma medida que acompanha uma carteira de ações. O lugar e a medida não são a mesma coisa.

Também existem fundos que reúnem investimentos. Um pode estar ligado a imóveis; outro ao agronegócio; outro pode seguir um índice. Vamos ligar cada cartão ao assunto que ele representa. Não precisamos comprar um imóvel nem uma ação para comparar esses desenhos e compreender as diferenças.''',
'Dizer que Ibovespa é a bolsa; generalizar todo ETF e todo BDR como a mesma classe de ativos.',
'Um fundo procura acompanhar um índice. Outro se dedica a ativos imobiliários. Quais nomes ajudam a identificá-los?',
'ETF e FII, respectivamente. É necessário ler o índice e a carteira para conhecer os riscos.',
['renda-variavel-3','renda-variavel-5'],'S13 p.47 a 49; provas2025 N2 Q19 a 20; CVM Fundos de Índice')

add('retorno-real','Ganhar reais e ganhar poder de compra','MA01/MT02 a 03; MA02',
'Calcular resultado bruto, líquido e real em um modelo explícito e reconhecer suas hipóteses.',
'''Vamos separar três resultados. O bruto é o rendimento antes dos custos indicados. O líquido considera impostos e taxas aplicáveis no exemplo. O real compara o crescimento do dinheiro com a mudança dos preços. São três perguntas; não devemos usar os nomes como se significassem a mesma coisa.

Imagine cem reais que terminam em cento e dez. Se há dois reais de custos, o valor líquido é cento e oito. Se a cesta de cem passou a cento e quatro, o poder de compra líquido equivale a cento e oito dividido por um vírgula zero quatro. O ganho real líquido é aproximadamente três vírgula oitenta e cinco por cento.

A fórmula do retorno real relaciona fatores: um mais o retorno nominal, dividido por um mais a inflação, menos um. Subtrair as taxas pode ser uma aproximação útil quando explicitada; não produz o resultado exato em geral.

Antes de calcular, confira se os períodos coincidem e se os impostos já foram considerados. Uma comparação pode mudar se houver custos diferentes, prazo diferente ou risco que o modelo não representou. Resolver a conta não transforma a simulação numa previsão do que uma aplicação real entregará.''',
'''Uma personagem tinha dez fichas e depois ficou com onze. Parece que ganhou uma. Mas o mesmo conjunto de coisas também ficou mais caro. Antes de dizer que ela pode comprar mais, precisamos comparar o saldo novo com os preços novos.

Vamos usar duas imagens da mesma cesta e dois saldos. A pergunta é quantas cestas cabem em cada saldo. O número de fichas sozinho não responde. Essa comparação pode ser feita com objetos, sem começar por uma fórmula.''',
'Usar taxa bruta para afirmar ganho real líquido; subtrair taxas sem chamar de aproximação.',
'Um saldo rende 10% e a inflação é de 10% no mesmo período, sem custos. Qual é o ganho real?',
'Zero: 1,10 ÷ 1,10 − 1 = 0. A quantidade de reais cresceu, mas acompanhou os preços.',
['inflacao-4','renda-fixa-3','modelos-financeiros-3'],'prova2025 N1 Q17 e N3 Q12,17; elaboração matemática autoral')

add('valor-tempo','Comparar valores em datas diferentes','MA01/MT02 a 04; MA02',
'Organizar fluxos em linha do tempo e aplicar uma regra consistente para comparar datas.',
'''Cem reais hoje e cem reais daqui a um ano não ocupam a mesma posição numa decisão. Para comparar fluxos em datas diferentes, precisamos de uma data de referência e de uma taxa compatível. Também precisamos saber se a alternativa de investir existe nas condições do problema.

Numa simulação sem custos, cem reais hoje a dez por cento por período equivalem a cento e dez no fim de um período. Para trazer cento e dez do futuro ao presente, dividimos pelo fator um vírgula dez. Não retiramos simplesmente dez por cento do valor futuro: isso daria noventa e nove.

Se houver várias parcelas, cada uma tem sua data. Não podemos tratar o total parcelado como se tudo fosse pago no último dia. Uma linha do tempo mostra entrada, parcelas, aportes e saldo. Ela também ajuda a distinguir aportes no início e no fim do período.

Taxas equivalentes compostas também exigem fatores: uma taxa de um por cento ao mês corresponde a um vírgula zero um elevado a doze, menos um, em um ano. Multiplicar por doze dá doze por cento como aproximação linear; o composto fica perto de doze vírgula sessenta e oito. Na prova, identifique o modelo pedido antes de selecionar a conta.''',
'''Um valor pode ser usado hoje ou ficar reservado para depois. O combinado precisa dizer o que acontece nesse intervalo. Nesta história, guardar uma ficha nova é diferente de receber um acréscimo pela aplicação.

Vamos colocar os acontecimentos numa linha: primeiro o valor inicial; depois um depósito; depois uma compra. Cada cartão fica na sua vez. Assim a gente não usa uma ficha antes de ela chegar nem conta duas vezes o mesmo valor.''',
'Somar parcelas sem considerar a data quando a questão pede equivalência; converter taxa composta por multiplicação simples.',
'Com taxa hipotética de 10% por período, quanto vale hoje receber R$ 121 daqui a dois períodos, sem custos?',
'R$ 100: 121 ÷ (1,10 × 1,10). A comparação usa as hipóteses fornecidas.',
['equivalencia-temporal-1','equivalencia-temporal-2','equivalencia-temporal-4','modelos-financeiros-4'],'S15 matemática financeira; guia Visionário Matemática; aprofundamento autoral')

add('digital','Ofertas, pressão e proteção dos dados','MA01/MT04; transversal',
'Reconhecer custos ocultos, pressão comercial e pedidos de dados e comparar ofertas em simulação.',
'''Uma mensagem diz que uma oportunidade termina em poucos minutos. Outra promete um retorno alto, certo e sem risco. A urgência pode impedir que a gente confira informações. Aprender a parar e verificar é parte da decisão financeira, não sinal de que estamos atrasados.

Numa compra virtual, confira o produto exato, preço, frete, prazo, recorrência e identidade do vendedor. Uma assinatura pode parecer um pagamento único. Um teste gratuito pode prever cobrança posterior. Um cupom só ajuda se o total e as condições forem melhores.

Não precisamos fazer cadastro ou compra real para aprender. Vamos usar páginas fictícias e dados inventados. Senhas, códigos de confirmação e dados financeiros não devem aparecer na atividade. Se houver uma situação desconhecida, o estudante pode interromper e procurar um responsável ou canal oficial.

Pressão de amigos também pode influenciar escolhas. Uma resposta possível é dizer que precisa comparar ou que aquela compra não está no plano. Pedir ajuda não reduz a autoria da decisão. Nas faixas mais novas, proteção e transações continuam mediadas pelo adulto. Nos estudos para a prova, o importante é reconhecer o sinal de alerta e explicar qual verificação está faltando.''',
'''Aparece uma mensagem: compre agora, sem contar para ninguém. Podemos parar. Não precisamos apertar o anúncio nem usar fichas para descobrir o que acontece. Uma pessoa responsável pode ajudar a conferir.

Na nossa loja desenhada, vamos olhar a etiqueta, o que será recebido e se existe outro custo. Para aprender não vamos usar senha, cartão, nome completo ou uma compra verdadeira. A escolha pode ser pedir ajuda. Isso também mostra que entendemos a situação.''',
'Pedir compra ou cadastro real como requisito; classificar pessoas pela resistência à publicidade.',
'Uma oferta promete retorno garantido muito alto e pede segredo e um código recebido no celular. Qual é a primeira decisão prudente?',
'Interromper a interação, não fornecer o código e verificar por um canal oficial ou com apoio responsável.',
['precos-4','investimentos-5','renda-variavel-4'],'PDF complementar p.40 a 49; simulado2025 N2 Q12,14; adaptação ao contexto brasileiro')

add('prova','Como pensar e conferir suas respostas','Transversal: MA01 a MA03',
'Identificar o que se pede, selecionar dados, verificar alternativas e planejar a revisão da prova.',
'''Antes de calcular, diga com suas palavras qual resposta está sendo pedida. Pode ser o saldo, o juro, o montante, uma instituição ou uma afirmação incorreta. As palavras não, exceto, total e no mesmo período mudam a tarefa.

Separe os dados necessários e suas unidades. Escolha uma representação: grupos de objetos, tabela, linha do tempo ou expressão. Resolva e confira se o resultado responde à pergunta. Quando houver várias afirmativas, analise uma de cada vez antes de procurar a combinação nas alternativas.

Faça uma estimativa para perceber erros. Um desconto não pode aumentar o preço nessa mesma etapa. Um prazo de quatro aportes não atende se ainda falta dinheiro. Num problema de rendimento, confira se novos depósitos foram contados como juros.

Na prática das bibliotecas, você pode consultar explicações e tentar de novo. Num simulado, primeiro responde sem ver a solução e depois revisa os erros por assunto. São momentos diferentes. Antes de uma avaliação, confira quais recursos podem ser usados e quais apoios de acesso estão combinados. Depois da tentativa, escolha um assunto para retomar e uma situação nova para aplicar. Registrar o que ajudou a compreender é mais útil do que apenas repetir uma pontuação.''',
'''Vamos olhar uma pergunta de cada vez. Primeiro: o que ela quer descobrir? Depois: quais números ou imagens ajudam? Podemos apontar a resposta, explicar com objetos ou pedir que a frase seja lida novamente durante o estudo.

Quando terminamos, vale conferir se respondemos ao que foi perguntado. Uma pergunta pode querer o que sobra; outra, o que foi gasto. No treino, a explicação ajuda a revisar. A gente pode voltar ao exemplo, pedir uma leitura ou mostrar a ideia com objetos. Em uma avaliação, os recursos de acesso são combinados antes.''',
'Treinar só memorização de letras; usar número de acertos como único registro de aprendizagem.',
'Se a questão pede os juros e o cálculo encontrou capital mais juros, o que precisa ser ajustado?',
'Subtrair o capital do montante para obter os juros; depois conferir período e unidade.',
[],'S01 seções6 a 7; análise das provas2024 a 2025 e simulados2025')
