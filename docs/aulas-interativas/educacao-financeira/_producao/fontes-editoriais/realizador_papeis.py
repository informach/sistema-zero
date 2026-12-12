"""Dois percursos adultos com base financeira comum e formação específica em vídeo."""
from pathlib import Path
import json,re,copy
from projeto import BASE

# Título, objetivo, explicação integral, caso resolvido, verificação e resposta.
PARENTS=[
('Acompanhar sem tomar a decisão','Distinguir apoio de acesso e resposta financeira.',
'''Imagine que a criança entende a história, mas ainda não lê a pergunta. Você pode ler. Se o movimento na tela for difícil, pode tocar na opção indicada por ela. O que precisamos preservar é a decisão: qual situação ela escolheu e por quê? Ajudar no acesso não apaga a aprendizagem. Já escolher por ela deixa uma resposta correta sem revelar o que compreendeu.

Antes de começar, veja o vídeo da faixa e prepare só o que o exemplo precisa. Conte uma instrução por vez e dê espaço para uma resposta por fala, gesto, desenho ou recurso de comunicação. Espere uma indicação antes de completar a frase. O tempo necessário pode variar de uma atividade para outra; rapidez não é o objetivo financeiro.

Durante uma tentativa, uma pergunta útil é: o que mudou nesta história? Ela aponta para a relação estudada sem dizer a solução. Se ainda faltar uma base, volte ao vídeo ou mostre outro exemplo. Nesse momento você está ensinando de novo. Registre a tentativa seguinte como uma nova oportunidade, em vez de tratar uma resposta feita em conjunto como resposta independente.''',
'Há oito fichas e três foram usadas. A criança aponta cinco como o que ficou, e você move as fichas conforme a indicação. O cálculo foi dela; a operação foi apoiada. Se você primeiro separar cinco e perguntar se está certo, a cena já oferece a resposta. Na próxima rodada, troque os valores e observe de novo.',
'O adulto leu a pergunta, e a criança apontou a resposta. O apoio invalida a decisão?','Não. Registre leitura apoiada e decisão da criança; confira a compreensão em outra situação.'),
('Conhecer a faixa e observar a pessoa','Escolher apoios pelo perfil e pela resposta observada.',
'''As faixas do guia ajudam a preparar a linguagem e as representações. Elas não descrevem uma criança inteira nem garantem uma habilidade pelo aniversário. Duas crianças da mesma idade podem precisar de apoios diferentes para ler, contar ou acompanhar uma comparação. Comece por uma situação pequena e observe a ideia que ela consegue explicar.

No Faísca, fichas, imagens e uma mudança visível tornam o dinheiro compreensível. No Explorador, mantenha histórias curtas e leitura disponível. No Construtor, ligue imagens, tabelas e contas. Com o Inventor, ensine a passagem do exemplo para a regra. Arquiteto e Visionário podem comparar condições e modelos, sem perder o direito a exemplos e retomadas.

Se uma criança não conhece a palavra saldo, explique antes de usar a palavra para avaliar. Saldo é o que fica depois dos movimentos que estamos comparando. Se ela compreende usando fichas e se perde com uma tabela, a dificuldade pode estar na representação. Isso orienta a próxima explicação; não autoriza concluir que ela não sabe nada de finanças. Troque um apoio de cada vez e observe o efeito.''',
'Uma estudante calcula oito menos três com objetos, mas não entende uma tabela de entradas e saídas. Você mantém os mesmos valores e liga cada linha a um movimento dos objetos. Depois oferece outro caso com a tabela. Assim a passagem de representação é ensinada, em vez de cobrada como algo já dominado.',
'Uma idade maior permite retirar automaticamente os apoios visuais?','Não. A retirada depende de compreensão observada em outra situação, não só da idade.'),
('Dinheiro sem vergonha ou obrigação','Usar situações fictícias sem transferir responsabilidades adultas.',
'''Educação financeira pode começar sem mesada, conta bancária ou compras reais. Uma história com recursos inventados já permite comparar um preço, perceber uma falta e planejar um objetivo. Não é necessário pedir renda, dívidas ou patrimônio da família. Os exemplos devem permitir que qualquer criança participe sem se expor.

Uma necessidade depende da situação. Comprar material escolar que falta pode ter uma finalidade diferente de comprar outro item que a personagem já possui. Isso ajuda a analisar escolhas, mas não transforma famílias com menos recursos em famílias que planejam mal. Renda, preços, acesso e acontecimentos inesperados também afetam possibilidades.

Convide a criança a pensar sobre o caso apresentado, sem exigir que resolva contas essenciais da casa ou ganhe dinheiro para merecer participar. Responsabilidades de cuidado e sustento continuam com os adultos. Evite classificar a criança como gastadora ou poupadora a partir de uma resposta. Mostre a relação: esta escolha usa este recurso e deixa esta consequência. Uma preferência pode mudar quando aparecem informações novas.''',
'A personagem tem dez fichas e dois objetivos que custam oito cada. Não consegue realizar ambos agora. A criança pode escolher um, propor outro prazo ou pedir novos dados. O estudo é sobre a restrição do caso. Não precisamos perguntar quanto a família dela ganha nem dizer que querer os dois é um defeito.',
'É preciso estabelecer mesada para a criança aprender o curso?','Não. Valores e objetos fictícios ensinam as relações sem exigir uma prática financeira familiar.'),
('Explicar uma conta sem pular a ideia','Mostrar base, movimento e resultado antes de pedir rapidez.',
'''Vamos olhar uma oferta: o produto custa quarenta reais e tem desconto de metade do preço. Primeiro mostramos o todo, quarenta. Depois dividimos em duas partes iguais, vinte e vinte. Uma parte foi retirada do preço. A outra é o que será pago. A conta fica ligada ao significado de cada número.

O erro de responder vinte pode não aparecer nesse exemplo, porque desconto e preço final coincidem. Para conferir se a diferença foi compreendida, use outro caso que já tenha sido ensinado: um preço de quarenta com desconto de dez reais. O desconto é dez; o preço final é trinta. A mudança separa as duas ideias.

Com crianças menores, use quantidades pequenas e visíveis. Para quem já trabalha com porcentagens, mostre a base e o fator que permanece. Um desconto de vinte por cento em cem deixa oitenta. Um novo aumento de vinte por cento usa oitenta como base e chega a noventa e seis. Somar as taxas apagaria a mudança de referência. Não é preciso transformar a conversa numa competição de cálculo mental; peça que a pessoa mostre o que o número representa.''',
'Uma resposta diz que o desconto foi trinta num preço de quarenta com dez de abatimento. Peça para indicar o que saiu e o que será pago. Refaça a representação e ofereça outro caso, agora cinquenta com dez de desconto. O objetivo é distinguir as grandezas, não decorar a resposta anterior.',
'Qual dado precisa ficar visível em toda porcentagem?','O todo usado como base; também é preciso dizer se o resultado é desconto, preço final ou outra grandeza.'),
('Conversar sobre economia e investimentos','Ajudar a distinguir função, regra e risco sem recomendar aplicações.',
'''Os três macrotemas da preparação incluem planejamento financeiro, renda fixa e renda variável. A criança não precisa aplicar dinheiro para compreender essas relações. Podemos estudar empréstimo e participação com contratos e cartões fictícios. Quem empresta tem um compromisso de pagamento a conhecer. Quem compra uma ação passa a ter uma participação, cujo resultado pode variar.

Renda fixa significa que a regra de remuneração é definida. O valor futuro pode depender de uma referência ainda desconhecida. Uma promessa de cem por cento do CDI não significa dobrar o capital. Primeiro identificamos a regra; depois olhamos devedor, prazo, acesso, custos e proteção, quando houver.

Na economia, mais reais e maior poder de compra também são ideias diferentes. Se o saldo cresce e a mesma cesta de produtos fica proporcionalmente mais cara, talvez o dinheiro compre menos. Uma notícia sobre Selic não é uma notícia sobre PIB: a primeira trata de uma referência de juros; o segundo, da produção num período. A conversa fica mais clara quando cada palavra responde a uma pergunta concreta. Se a dúvida ultrapassar o que você conhece, consulte a explicação do curso antes de improvisar uma regra.''',
'A criança diz que renda fixa nunca perde e que toda ação sempre sobe. Você apresenta dois cartões: um compromisso com regra conhecida, mas sujeito a condições, e uma participação com duas trajetórias de preço. O contraexemplo desfaz as duas certezas sem pedir nenhuma transação real.',
'Comprar um investimento num aplicativo de banco garante cobertura do FGC?','Não. A cobertura depende do produto, da instituição e das condições, e não do aplicativo.'),
('Telas, anúncios e pedidos de ajuda','Ensinar verificação de ofertas e proteção de informações.',
'''Uma oferta pode chamar atenção para o menor número e deixar outras condições em segundo plano. Por isso, olhamos produto, quantidade, entrega e total. Se a história apresenta um item por vinte com frete de oito e outro por vinte e cinco com entrega incluída, os totais são vinte e oito e vinte e cinco. A menor etiqueta não foi o menor custo.

Também precisamos reconhecer situações em que a melhor ação é interromper e pedir apoio. Uma mensagem pede senha, código ou segredo para liberar um prêmio? Não use uma conta real para testar. Na preparação, podemos comparar mensagens fictícias e praticar uma frase: vou conferir com uma pessoa de confiança antes de continuar.

Se a criança já compartilhou algo ou clicou numa mensagem, acolha o pedido de ajuda. Uma ameaça de castigo pode dificultar que ela conte da próxima vez. O adulto cuida das medidas necessárias. O aprendizado financeiro é reconhecer sinais, conferir condições e procurar apoio. Ele não depende de uma criança conseguir identificar sozinha toda tentativa de engano.''',
'Um anúncio promete um prêmio imediato e exige um código recebido no celular. A resposta segura na atividade é parar e buscar ajuda, sem informar o código. Compare depois com um anúncio fictício que informa total e condições, mas ainda precisa ser avaliado pelo objetivo e pelo orçamento.',
'Um preço atraente dispensa conferir entrega e condições?','Não. Preço, custo completo, finalidade e condições precisam ser analisados juntos.'),
('Usar as três bibliotecas','Distinguir reconhecer, aplicar e combinar uma ideia.',
'''Depois do curso, a biblioteca básica trabalha o reconhecimento das relações e os fundamentos que a pessoa ainda precisa construir. A intermediária coloca a ideia em uso com dados e condições. A avançada combina relações, pede uma justificativa ou altera uma hipótese. Esses nomes descrevem tarefas dentro da faixa; não são rótulos de inteligência.

Não precisamos cumprir um grande bloco sem pausa. Escolha um conjunto pequeno, observe a resposta e consulte a devolutiva depois da tentativa. Um acerto por eliminação ou memória pode ser um começo, mas precisa ser confirmado num caso diferente. Uma resposta errada também informa: faltou entender uma palavra, escolher a regra, calcular ou conferir o pedido?

Use o vínculo com a parte do vídeo para retomar a dúvida específica. Depois tente uma variação que não seja a mesma pergunta com a resposta já lembrada. A criança pode manter áudio, leitura apoiada e objetos no estudo. Na preparação para a prova, introduza progressivamente as condições da avaliação, sem retirar apoios de aprendizagem antes de ensinar o que falta.''',
'A criança reconhece que o frete entra no total, mas escolhe a menor etiqueta num problema com duas lojas. Ela conhece a frase e ainda precisa aplicar a relação. Retome a soma dos custos e ofereça outra comparação. Mandar repetir toda a biblioteca básica não esclarece necessariamente essa dificuldade.',
'Acertar uma afirmação no básico demonstra domínio de todo o tópico?','Não. É preciso observar aplicação e transferência em outra situação.'),
('Dar devolutiva e retomar','Transformar o erro em informação sobre o próximo estudo.',
'''Uma devolutiva útil aponta o que foi observado e qual relação precisa ser revista. Dizer você é bom nisso pode agradar, mas não mostra como continuar. Dizer você não sabe porcentagem também é amplo demais. Prefira algo verificável: você encontrou a parte retirada, mas a pergunta pede o que será pago.

Depois da explicação, deixe a criança refazer com outros valores. Se você resolver tudo e pedir que repita, observará a reprodução do caminho. Para observar compreensão, mude uma condição e peça uma previsão. A resposta pode vir por fala ou demonstração. Não transforme escrita longa numa condição para demonstrar uma ideia financeira.

Registre só o necessário: assunto, tipo de dúvida, apoio utilizado e resultado de outra tentativa. Não use comparação pública entre irmãos ou colegas. Um apoio pode continuar necessário mesmo quando há avanço. O critério é conseguir usar a relação com os recursos combinados, e não parecer independente a qualquer custo.''',
'No exemplo cem, cento e dez, cento e vinte e um, a criança diz que o segundo aumento foi dez. Você compara o saldo antes e depois e mostra onze. Em outro exemplo com saldos preparados, pergunta de qual valor saiu o novo acréscimo. Assim observa a mudança de base, sem exigir uma fórmula ainda não ensinada.',
'O que registrar além de certo ou errado?','A relação que faltou, o apoio usado e a compreensão numa nova tentativa.'),
('Organizar uma rotina possível','Construir um plano de estudo ajustável, sem sessões rígidas por idade.',
'''Uma rotina de preparação precisa caber nas condições da família. Comece combinando momentos possíveis e uma meta de estudo concreta: assistir a uma parte, explicar o exemplo e tentar poucas atividades. O tempo de uma sessão não é uma medida da maturidade da criança. Pausas, retomadas e mudanças de apoio podem fazer parte do plano.

Depois de cada conjunto, escolha o próximo passo pela evidência. Se a ideia ficou clara e se aplica num caso novo, avance. Se a dúvida foi uma base necessária, retome essa base. Se a pessoa cansou ou perdeu o acesso à tarefa, preserve o ponto e volte depois. Não é necessário terminar toda uma dificuldade num único dia.

Uma tabela simples pode ter assunto, tentativa, apoio e próxima ação. Use dados fictícios e registro privado. O planejamento também precisa de folga para imprevistos. O objetivo é chegar às situações de prova com compreensão e familiaridade com o formato, mantendo o estudo possível. O calendário ajuda a distribuir oportunidades; ele não garante uma pontuação.''',
'A família dispõe de três momentos curtos na semana. No primeiro, assiste e conversa sobre um conceito. No segundo, pratica e identifica uma dúvida. No terceiro, retoma e tenta uma variação. Se uma semana mudar, reajusta o plano a partir do último registro, sem tratar a mudança como fracasso.',
'É obrigatório usar uma duração fixa de estudo para toda criança da faixa?','Não. Combine condições e observe compreensão, acesso e necessidade de pausa.'),
('Preparar a experiência de prova','Distinguir treino com ajuda e simulado com condições combinadas.',
'''No estudo, a explicação, a consulta e novas tentativas ajudam a aprender. No simulado, primeiro vem a tentativa; depois, a correção. Separar esses momentos permite observar o que a pessoa consegue mobilizar nas condições combinadas. Guarde as respostas comentadas para depois, sem transformar essa separação em pressão.

Na edição de dois mil e vinte e sete consultada, Anos Iniciais tem quinze questões e noventa minutos. Os demais níveis têm vinte questões e cem minutos. Há cinco alternativas e uma correta; calculadora e consulta não são permitidas. As condições de acesso da aplicação devem ser verificadas com a escola. A leitura prevista para o terceiro ano não autoriza explicar o conteúdo ou sugerir alternativas.

O Faísca encerra com um desafio de compreensão, sem imitar uma prova formal para a qual ainda não tem a elegibilidade usual. No Explorador, confirme a matrícula no terceiro ano para participação oficial. O perfil de idade orienta a explicação; o regulamento define a participação. Uma preparação cuidadosa conhece as duas referências.''',
'Durante um simulado, a criança pergunta se cem por cento do CDI significa ganhar cem por cento do dinheiro. Se você explicar a regra e ela mudar a resposta, registre que houve ensino durante a tentativa. Na correção, ensine a distinção e depois use outro item para verificar a aprendizagem.',
'O familiar pode interpretar uma alternativa durante um simulado reservado?','Isso altera a condição da tentativa. A explicação deve ocorrer na correção ou ser registrada como apoio de ensino.'),
('Lidar com expectativas de resultado','Usar domínio como meta de treino sem prometer medalha.',
'''Queremos uma preparação que dê condições de compreender todos os assuntos e resolver questões exigentes. Podemos usar acertar tudo como meta de treino. Isso pede cobertura do conteúdo, boa explicação, prática variada e revisão das dúvidas. Não permite prometer que toda criança terá uma pontuação específica no dia da prova.

Uma resposta depende de conhecimento e também de interpretação, cálculo, condições de acesso e atenção naquele momento. Observe esses componentes sem atribuir um erro a falta de vontade. Se o estudo só treina reconhecimento de frases, a pessoa pode se surpreender quando o mesmo conceito aparecer de outra forma. Por isso, as bibliotecas incluem aplicação e variação.

Converse sobre o resultado como informação. A criança pode dizer o que aprendeu, o que ainda precisa retomar e que apoio ajudou. Não use medalha ou comparação pública como medida de valor pessoal. Um objetivo ambicioso de aprendizagem cabe junto com o direito de perguntar, revisar e precisar de tempo.''',
'Um treino teve acerto total, mas todos os itens eram conhecidos. Antes de concluir que o assunto está dominado, ofereça uma situação nova. Se aparecer dúvida, o registro fica mais preciso: houve domínio daquele conjunto e ainda falta generalizar a relação.',
'Um acerto total numa lista repetida garante o mesmo desempenho na prova?','Não. A prontidão precisa incluir situações novas e condições de aplicação; não é garantia de resultado.'),
('Montar o plano de acompanhamento','Integrar vídeos, atividades, registros e revisão final.',
'''Agora podemos organizar o acompanhamento em quatro movimentos. Primeiro, conheça o curso e os apoios da faixa. Depois, ofereça a explicação em vídeo e uma conversa curta sobre o exemplo. Em seguida, use as três bibliotecas para observar reconhecimento, aplicação e combinação. Por fim, faça a avaliação adequada e transforme a correção num plano de revisão.

O plano pode escolher poucos assuntos por vez. Não precisa expor dados financeiros da família nem comprar materiais. Use os exemplos fictícios e os meios de comunicação da criança. Para cada dúvida, procure a parte de vídeo ligada ao tópico e uma nova situação de prática. Um registro curto evita repetir tudo sem saber o que está sendo retomado.

Seu papel é criar condições, ajudar a acessar e preservar a decisão da criança. Se ela pedir uma explicação que você ainda não sabe dar, consulte o curso comum de fundamentos financeiros. Aprender junto é possível. O que dá confiança ao acompanhamento é conseguir mostrar uma relação, reconhecer um limite e escolher um próximo passo compreensível.''',
'No plano fictício, preços já foi aplicado bem, juros compostos ainda depende de copiar a tabela e liquidez foi compreendida com cartões de prazo. A semana seguinte retoma a mudança de base e mantém uma pequena variação de preços e liquidez, em vez de reiniciar todo o curso.',
'Que evidência deve orientar a revisão?','A compreensão observada por tópico e numa situação nova, com o apoio utilizado registrado.')]

TEACHERS=[
('Planejar pela matriz e pela evidência','Ligar conteúdo, representação, prática e avaliação.',
'''Planejar começa com uma pergunta concreta: o que o estudante deverá conseguir explicar ou resolver ao final? Em orçamento, por exemplo, queremos que relacione entradas, saídas e saldo no mesmo período. Essa finalidade orienta o vídeo, o exemplo, a prática e a avaliação. Uma lista de termos sozinha não mostra qual relação será ensinada.

A matriz de preparação reúne os três macrotemas: planejamento financeiro, renda fixa e renda variável. Nos níveis mais altos, não podemos reduzir o curso a contas de consumo. Precisamos incluir instituições, economia, regras de remuneração, riscos e instrumentos. Os cadernos oficiais e as provas anteriores ajudam a observar o vocabulário e os tipos de relação cobrados.

Separe o que a fonte confirma do que foi adaptado pedagogicamente. Para os Anos Iniciais, o regulamento consultado confirma a estrutura da prova e os macrotemas. A distribuição detalhada de microtemas proposta aqui é uma adaptação dos materiais disponíveis, sujeita a revisão quando houver orientação específica. Essa distinção permite oferecer uma formação completa sem chamar uma escolha editorial de programa oficial publicado.''',
'Ao planejar liquidez, registre o objetivo: relacionar acesso e necessidade de uso. O vídeo compara prazos; o básico reconhece a função; o intermediário escolhe uma condição adequada; o avançado altera a necessidade e pede nova análise. Cada etapa observa a mesma relação com exigência diferente.',
'Uma lista de produtos estudados comprova que o aluno sabe comparar investimentos?','Não. A matriz precisa incluir relações observáveis e situações de aplicação.'),
('Diagnosticar sem confundir barreiras','Distinguir leitura, operação, matemática e conceito financeiro.',
'''Uma resposta errada pode ter origens diferentes. A pessoa pode desconhecer uma palavra, não conseguir operar a interface, perder uma informação do texto ou escolher uma regra financeira inadequada. O diagnóstico precisa separar essas possibilidades antes de decidir qual conteúdo retomar.

Apresente uma situação curta com dados visíveis. Se a leitura for barreira, leia sem interpretar. Se a operação for barreira, registre a escolha da pessoa e opere conforme a indicação. Depois peça que explique ou represente o que fez. A resposta oral, o desenho e a demonstração podem revelar uma compreensão que um texto escrito longo esconderia.

Ensine uma operação ou um termo desconhecido antes de usá-lo como condição de avaliação. Registre o apoio, porque desempenho com leitura assistida e desempenho com leitura autônoma respondem a perguntas diferentes. Nenhum deles autoriza uma conclusão global sobre capacidade. Para o adulto da EJA, mantenha linguagem respeitosa e retome fundamentos sem supor escolarização uniforme. A trilha adulta chega ao Ensino Médio, mas começa pelo que precisa ser construído.''',
'Uma aluna soma corretamente com fichas e erra o enunciado que usa a palavra despesa. Você explica o termo e oferece outro caso. Se a relação aparece, o próximo estudo é de vocabulário e representação, sem repetir indiscriminadamente todas as operações.',
'Como verificar se o problema foi a leitura e não o conceito?','Ofereça acesso equivalente, preserve a decisão e observe a relação numa situação nova.'),
('Do concreto à representação','Construir a passagem entre objetos, desenhos, tabelas e expressões.',
'''Uma representação ajuda quando torna visível a relação que queremos ensinar. No saldo, podemos começar com fichas disponíveis, mover as usadas e observar o que ficou. Depois ligamos os movimentos a um desenho e a uma tabela. Só então a expressão entrada menos saída passa a resumir algo compreendido.

Não é obrigatório percorrer sempre a mesma sequência. Um estudante pode entender por tabela e precisar de objetos para outra relação. O importante é explicitar a correspondência: esta linha registra este movimento; este número é o saldo depois dele. Evite apresentar várias representações novas ao mesmo tempo sem mostrar o que cada uma conserva.

Nos juros compostos, uma tabela preparada com cem, cento e dez e cento e vinte e um mostra que a segunda base é cento e dez. A fórmula com potência representa a repetição do fator. Antes de pedir a fórmula, confira se a pessoa identifica base, taxa e período. Na faixa inicial, reconhecer a mudança numa tabela pode ser o objetivo adequado; o cálculo geral vem quando os fundamentos forem ensinados.''',
'O professor escreve cem vezes um vírgula um ao quadrado. Uma estudante obtém cento e vinte porque somou dez duas vezes. Volte à linha do segundo período, calcule dez por cento de cento e dez e relacione o resultado à segunda multiplicação. Depois varie o exemplo.',
'O material concreto deve ser retirado automaticamente quando aparece a fórmula?','Não. A conexão entre representações deve ser ensinada e pode continuar disponível.'),
('Adaptar a faixa sem reduzir o conceito','Variar linguagem e apoio preservando a relação financeira.',
'''Adaptar não significa trocar todo conceito por uma moral sobre economizar. Uma criança pequena pode compreender que um recurso usado não continua disponível e que uma participação pode mudar de valor. Ela não precisa memorizar uma sigla nem calcular uma taxa geral para iniciar essas relações.

No Faísca, escolha poucas possibilidades, uma instrução e uma mudança visível. No Explorador, mantenha leitura e imagens disponíveis. No Construtor, ensine a ligação entre porcentagens usuais e partes do todo. Inventor pode passar da tabela à regra; Arquiteto compara critérios e contraexemplos; Visionário explicita hipóteses e limites dos modelos. Essas orientações não dispensam observar a pessoa.

O avançado de uma faixa deve aumentar a exigência de raciocínio que ela teve oportunidade de construir. Para uma criança menor, mudar o prazo e pedir nova escolha pode ser um avanço relevante. Para quem já domina modelos, podemos combinar inflação, custos e período. Aumentar apenas os números não garante maior profundidade; antecipar álgebra sem ensino também não.''',
'Na liquidez, o básico reconhece que acesso importa. O intermediário compara necessidade amanhã e resgate em noventa dias. O avançado muda a necessidade para cento e vinte dias e pergunta quais outros critérios faltam. A relação fica mais exigente sem depender de multiplicações maiores.',
'Qual mudança distingue uma tarefa avançada de uma básica?','Mais relações, transferência ou análise de condições previamente ensinadas, dentro da faixa.'),
('Ensinar as contas financeiras','Expor dados, unidade, base, período e conferência.',
'''Uma resolução didática precisa mostrar por que a conta foi escolhida. Primeiro identificamos o que se pede e quais dados têm a mesma unidade e período. Depois representamos a relação, calculamos e conferimos se o resultado responde à pergunta. Escrever apenas a fórmula e o resultado deixa invisível a decisão principal.

Em juros simples, o acréscimo de cada período usa o capital inicial. Nos compostos, o saldo atualizado pode se tornar a nova base. Taxa mensal e número de anos precisam ser colocados numa referência compatível. Converter uma taxa composta por simples multiplicação pode produzir um resultado incorreto; o fator acumulado depende do regime.

Na comparação de retorno real, alinhe períodos e custos. Um rendimento líquido de oito por cento e uma inflação de quatro por cento dão fator real de um vírgula zero oito dividido por um vírgula zero quatro. O resultado é aproximadamente três vírgula oitenta e cinco por cento. A diferença de quatro pontos percentuais é uma aproximação, que precisa ser identificada como tal. Ensine primeiro o poder de compra que justifica a divisão.''',
'Um saldo de cem chega a cento e oito. A cesta de cem passa a cento e quatro. O saldo final compra cento e oito dividido por cento e quatro cestas, aproximadamente uma vírgula zero três oito cinco. Isso explica o ganho real sem começar por uma fórmula sem significado.',
'Por que não basta subtrair inflação para obter toda taxa real exata?','Porque o poder de compra compara fatores; a subtração é uma aproximação que deve ser explicitada.'),
('Ensinar economia e instrumentos','Distinguir instituição, indicador, contrato e ativo.',
'''Muitos erros nas provas são de classificação de funções. B3 é uma instituição de mercado; Ibovespa é um índice. Selic é uma referência de juros; PIB mede produção num território e período. CDB é uma dívida bancária; ação é participação societária. Organizar essas diferenças prepara a interpretação antes de qualquer cálculo.

Use cartões com a pergunta a que cada termo responde. Quem recebeu o dinheiro? Qual regra remunera? Quando o recurso pode ser usado? Quem assume o compromisso? Há proteção e quais limites? A regra conhecida de renda fixa não elimina todos os riscos. Uma ação pode gerar distribuições e variar de preço; o retorno precisa considerar os dois movimentos e os custos pertinentes.

Trate os exemplos do curso como modelos de estudo. Produtos e normas têm condições próprias e podem mudar. O professor não precisa converter a aula numa recomendação de investimento nem pedir que os estudantes abram contas. O propósito é compreender relações, ler condições e reconhecer quando uma informação não basta para concluir.''',
'Uma pergunta apresenta uma debênture vendida num aplicativo de banco. O canal de venda não muda o emissor nem dá cobertura ordinária do FGC ao produto. Outra apresenta um ETF: conhecer o índice e os ativos é necessário antes de afirmar quais riscos ele acompanha.',
'Qual pergunta evita confundir dívida e participação?','Que relação o comprador assume com o emissor: credor de um compromisso ou participante societário?'),
('Construir problemas por dificuldade','Planejar progressão com transferência e condições alteradas.',
'''Na biblioteca básica, ofereça relações claras e verifique os fundamentos. Na intermediária, peça aplicação com dados selecionados. Na avançada, combine relações, altere uma hipótese ou exija justificar uma conclusão. Cada dificuldade é relativa ao perfil; não corresponde automaticamente ao nível oficial da olimpíada.

Uma família de questões pode começar reconhecendo que frete entra no custo. Em seguida, comparar duas ofertas. Depois, introduzir quantidades diferentes e uma necessidade limitada. A oferta com menor preço unitário pode deixar de ser a escolha de menor gasto para aquela necessidade. A tarefa avançada exige usar o critério certo, não apenas fazer uma divisão maior.

Antes de usar um problema, confira se há dados suficientes, unidade clara e uma resposta compatível com o que foi perguntado. Nas alternativas, use erros plausíveis, como ignorar o frete ou confundir desconto com preço final. Uma alternativa absurda pode facilitar a eliminação sem mostrar compreensão. Na justificativa, uma rubrica descreve relações observáveis; não premia tamanho do texto ou vocabulário sofisticado.''',
'Para comparar compra parcelada, o básico distingue parcela e total; o intermediário soma pagamentos; o avançado pode analisar datas sob uma taxa informada, depois de ensinar equivalência temporal. Sem essa hipótese, não é correto inferir uma taxa efetiva mensal apenas pela diferença entre os totais.',
'Trocar cem por mil numa questão torna a exigência necessariamente avançada?','Não. A progressão deve alterar a relação ou a decisão exigida, não só a magnitude dos números.'),
('Mediar sem entregar a resposta','Separar convite, explicação e evidência de aprendizagem.',
'''Durante o estudo, a mediação pode apontar para o dado relevante sem fornecer a conclusão. Pergunte de qual valor saiu esse acréscimo ou qual prazo a história exige. Se a dúvida permanecer, explique com outro caso. Ensinar não é um problema; o que precisamos evitar é registrar a resposta construída pelo professor como demonstração independente.

Depois da explicação, ofereça uma nova situação. A pessoa pode mostrar, falar, desenhar ou escrever a relação. Registre o tipo de apoio e observe se a ideia se conserva quando muda um dado. Um acerto acompanhado de justificativa incompatível ainda precisa de investigação; um cálculo errado com modelo correto pede uma retomada diferente.

No simulado reservado, respeite as condições combinadas e deixe o comentário de conteúdo para a correção. Se for necessário interromper para ensinar, registre essa mudança. A avaliação pode ser retomada com outro conjunto, mas o primeiro resultado já não descreve uma tentativa sem esse apoio. Essa clareza torna os registros úteis para planejar.''',
'O estudante escolhe o título com maior taxa, embora só possa resgatar depois da data necessária. No estudo, pergunte quando ele precisa usar o recurso. Na revisão, confronte a necessidade com o prazo e ofereça outro caso. No simulado, essa pergunta já seria uma pista de conteúdo.',
'Uma pergunta de mediação tem o mesmo papel durante estudo e simulado?','Não. Ela pode ensinar no estudo e alterar a evidência de uma tentativa reservada.'),
('Corrigir por relações e não só por letras','Usar categorias de erro e rubricas para decidir retomadas.',
'''O gabarito mostra qual alternativa foi escolhida, mas a correção precisa explicar por que ela atende ao pedido. Compare dado, regra, conta e interpretação. Uma letra certa com uma justificativa incompatível pode indicar acaso; uma conta incompleta pode revelar que parte do raciocínio já foi construída.

Use categorias simples para registrar a necessidade: vocabulário, representação, seleção de dados, base ou período, procedimento, cálculo e conferência. Elas ajudam a escolher a retomada sem transformar um erro numa característica da pessoa. Um mesmo estudante pode precisar de apoio em uma categoria e trabalhar bem em outra.

Na rubrica de justificativa, procure a relação que sustenta a conclusão e uma condição pertinente de revisão. Aceite diferentes meios de comunicação. Não exija uma frase idêntica ao modelo. Depois, observe o uso numa questão nova. A correção só vira aprendizagem quando oferece um caminho de revisão e uma oportunidade de aplicar a relação novamente.''',
'Numa compra de oitenta com desconto de vinte, um estudante responde vinte à pergunta sobre preço final. A intervenção é distinguir o que foi retirado do que permanece, não ensinar novamente toda a multiplicação. Uma nova oferta permite verificar se a distinção foi conservada.',
'Que dado torna a correção útil para o planejamento?','A relação ou barreira identificada, o apoio oferecido e a resposta em nova situação.'),
('Aplicar simulados e analisar o conjunto','Preservar tentativas reservadas e interpretar limites do resultado.',
'''O simulado é uma amostra de desempenho sob condições definidas. Ele precisa ser separado das listas abertas, com gabarito comentado acessível depois da tentativa. Dificuldade prevista pelo autor não é dificuldade estatisticamente validada. Para validar itens, seria necessário observar respostas reais e revisar o conjunto.

Na estrutura de dois mil e vinte e sete consultada, Anos Iniciais usa quinze questões em noventa minutos, com distribuição de oito, cinco e duas entre os macrotemas. Os demais níveis usam vinte em cem minutos, com dez, oito e duas. As questões têm cinco alternativas. O uso de calculadora e consulta é vedado; os recursos de acesso precisam seguir o regulamento e a organização escolar.

Analise o total junto com a cobertura dos tópicos e os registros de estudo. Duas questões de um macrotema não permitem concluir domínio de todos os seus instrumentos. O resultado orienta uma revisão, mas precisa ser combinado com prática variada e transferência. Para o adulto da EJA, esta preparação usa percurso único até o Nível três, sem selecionar série na plataforma; isso não redefine a elegibilidade oficial.''',
'Uma turma acerta as duas questões de renda variável no simulado. Ainda é preciso verificar se distingue ação, fundo, índice e retorno com distribuições em outros problemas. A pontuação daquele conjunto é real, mas a inferência sobre todo o conteúdo precisa de mais evidência.',
'As duas questões finais comprovam domínio integral da renda variável?','Não. São uma amostra; combine o resultado com evidências por tópico e situações novas.'),
('Trabalhar com famílias e com EJA','Definir papéis e preservar privacidade e tratamento adulto.',
'''As famílias podem ajudar a organizar acesso, rotina e conversa sobre o exemplo. A escola continua responsável por planejar ensino e aplicação. Uma orientação clara informa o que foi estudado, qual apoio é permitido e como registrar uma dúvida, sem pedir renda ou expor dificuldades de um estudante no grupo.

Na EJA, parta dos objetivos e experiências de cada pessoa, sem presumir que todo adulto administra orçamento doméstico, tem emprego formal ou é responsável por crianças. Use situações fictícias e permita que a experiência pessoal entre por escolha, com privacidade. Retomar uma metade ou uma operação básica não exige linguagem infantil.

A trilha adulta desta proposta cobre os fundamentos e avança aos conteúdos do Ensino Médio em básico, intermediário e avançado. Ela não precisa perguntar a série para escolher o percurso. O diagnóstico orienta apoios e retomadas dentro dessa trilha comum. Pais e professores têm cursos próprios de acompanhamento e ensino, porque exercer esses papéis exige aprendizagens diferentes da preparação como estudante.''',
'Uma pessoa adulta compreende parcelamento no cotidiano, mas ainda não usa fatores percentuais. O professor parte de uma oferta fictícia, representa parcelas e total e ensina a notação. Não exige que ela exponha uma dívida real para demonstrar experiência.',
'A trilha adulta precisa selecionar série escolar para oferecer os fundamentos?','Não. O percurso é comum até o nível mais alto, com retomadas e apoios definidos pela necessidade observada.'),
('Revisar o curso e produzir um plano de ensino','Integrar matriz, vídeos, prática, avaliação e atualização das fontes.',
'''Um plano de ensino completo liga cinco elementos. A matriz indica o que deve ser aprendido. O vídeo apresenta a explicação e um exemplo resolvido. A prática permite reconhecer, aplicar e combinar. A avaliação observa uma tentativa reservada. A revisão escolhe o próximo estudo a partir das dúvidas identificadas.

Antes de gravar, confira a clareza da fala, os números e a sincronia entre a representação e a explicação. A parte de vídeo precisa ensinar o conceito inteiro; a apostila é consulta opcional. As experiências curtas entram quando tornam uma relação visível, sem substituir a base teórica. Legendas, contraste, leitura e alternativas de resposta precisam estar previstas na produção.

Depois do primeiro uso, observe estudantes dos perfis atendidos. Uma conferência editorial ou um teste automático não demonstra que uma criança compreendeu. Registre quais representações ajudaram e quais termos ainda confundiram. Mantenha também a data das fontes. Quando o acervo oficial mudar, revise a matriz, os roteiros e os bancos afetados antes de anunciar alinhamento com uma nova edição.''',
'No plano de porcentagem, o vídeo ensina todo e parte; a prática básica reconhece a base; a intermediária calcula e distingue grandezas; a avançada muda sucessivamente os preços; o simulado reserva outra situação. Uma dúvida sobre base volta à parte correspondente do vídeo e a uma variação inédita.',
'Quais evidências faltam depois da revisão editorial dos arquivos?','Gravação e escuta, revisão da edição, uso com estudantes e análise da compreensão; revisão editorial não substitui essas etapas.')]

SPECS=[('realizador-responsaveis','Pais e responsáveis','Acompanhar a aprendizagem financeira',PARENTS),('realizador-educadores','Professores e educadores','Ensinar educação financeira',TEACHERS)]

def profiles_and_courses():
    foundation=json.loads((BASE/'cursos/realizador/curso.json').read_text(encoding='utf-8'))
    from perfis import PROFILES
    result=[]
    for slug,label,title,rows in SPECS:
        p=copy.deepcopy(PROFILES[-1]);p.update(slug=slug,name=label,ages='Público adulto',title=title,promise=('Compreender os fundamentos financeiros e '+('acompanhar a criança com apoios adequados, preservando suas decisões.' if 'responsaveis' in slug else 'planejar ensino, mediação e avaliação por perfil, com práticas fundamentadas.')))
        c=json.loads((BASE/'cursos'/slug/'curso.json').read_text(encoding='utf-8'))
        result.append((p,c))
    return result

def generate():
    # Funções de formatação compartilhadas, sem importar o gerador executável.
    import markdown,html
    from visual_educacao import DESIGN
    foundation=json.loads((BASE/'cursos/realizador/curso.json').read_text(encoding='utf-8'))
    allroles=[]
    for slug,label,title,rows in SPECS:
        folder=BASE/'cursos'/slug;folder.mkdir(exist_ok=True)
        c=dict(key='olitef-'+slug,profile=slug,name='Educação financeira • '+title,format='video-gravado-teorico',learnerTextLessons=False,scriptAudience='equipe-de-producao',presenterAvatar='a-definir-Helena-ou-Julio',activityGuide='Zappy com Ouvir sob demanda',publicationState='editorial-local',foundationModule=dict(required=True,courseKey=foundation['key'],lessonKeys=[l['key'] for l in foundation['lessons']],source='../realizador/curso.json',sharedVideoReuse=True),lessons=[])
        guide=[f'# Produção • {label}',f'Curso em vídeo: {title}.','Módulo 1 obrigatório: 14 aulas / 28 partes de fundamentos financeiros do curso Realizador estudante, reutilizando os mesmos vídeos e incluindo os três macrotemas até o Ensino Médio.','Módulo 2: seis aulas / 12 partes próprias do papel adulto. A reutilização não exige selecionar série nem gravar a base três vezes.','Apostila: consulta opcional. Falas e direções a seguir são material da equipe, sem aulas obrigatórias em texto.','']
        for li in range(6):
            lesson=dict(key=c['key']+f'-a{li+1:02d}',title=rows[li*2][0]+' / '+rows[li*2+1][0],delivery='video-gravado',videoState='a-gravar',parts=[])
            md=[f'# Aula {li+1:02d} • {lesson["title"]}',''];voices=[];edits=[]
            for si,row in enumerate(rows[li*2:li*2+2],1):
                heading,goal,core,case,prompt,answer=row
                script=core+'\n\n'+case+'\n\nPara conferir a ideia: '+prompt+' '+answer
                paragraphs=script.split('\n\n')
                audio='\n\n'.join(('[curious] ' if i==0 else '[confident, clear, unhurried voice] ' if i==len(paragraphs)-1 else '[engaging, conversational voice] ')+t for i,t in enumerate(paragraphs))
                key=lesson['key']+f'-p{si:02d}';topic=slug+'-'+str(li*2+si)
                anchors=[paragraphs[0].split('. ')[0].rstrip('.'),case.split('. ')[0].rstrip('.')]
                visual=' '.join(f'No "{a}", apresentar '+('a relação por palavras e imagens essenciais' if i==0 else 'o caso com dados e apoios visíveis')+' [na edição: uma representação por vez, acompanhando a fala].' for i,a in enumerate(anchors))
                part=dict(key=key,topic=topic,title=heading,objective=goal,macro='Formação do papel adulto',script=script,audioScript=audio,screenDirection=visual,optionalActivity=None,source='Guia de perfis fornecido; matriz de preparação; regulamento e cadernos oficiais citados no estudo das fontes.',takeaway=answer,resolvedExample=case)
                lesson['parts'].append(part);voices.append(audio);edits.append(dict(clipKey=key,interventions=[]))
                md += [f'## Parte {si} • {heading}',f'**Objetivo:** {goal}',f'**Clipe:** `{key}`',f'**Na tela:** {visual}','**Fala para ElevenLabs:**','```text',audio,'```',f'**Verificação opcional:** {prompt}',f'**Devolutiva:** {answer}','']
            c['lessons'].append(lesson)
            (folder/f'{lesson["key"]}.roteiro.md').write_text('\n\n'.join(md),encoding='utf-8')
            (folder/f'{lesson["key"]}.elevenlabs.txt').write_text('\n\n[long pause]\n\n'.join(voices),encoding='utf-8')
            (folder/f'{lesson["key"]}.edicao.json').write_text(json.dumps(dict(lessonKey=lesson['key'],clips=edits,characters=[],state='texto-sem-audio-gerado'),ensure_ascii=False,indent=2),encoding='utf-8')
            guide.append(f'- Aula {li+1:02d}: [{lesson["title"]}]({lesson["key"]}.roteiro.md).')
        guide += ['','Prática própria do papel: estudos de caso no arquivo atividades-de-formacao.json. A família ou o professor não resolve a biblioteca da criança como substituto dela.','Gravação, áudio, ensaio e publicação ainda não realizados.']
        (folder/'curso.json').write_text(json.dumps(c,ensure_ascii=False,indent=2),encoding='utf-8')
        (folder/'producao.md').write_text('\n\n'.join(guide),encoding='utf-8')
        activities=[]
        for tier in ['basico','intermediario','avancado']:
            for i,row in enumerate(rows):
                heading,goal,core,case,prompt,answer=row
                q=prompt if tier=='basico' else case+' Explique qual intervenção preserva a decisão de quem aprende.' if tier=='intermediario' else case+' Proponha uma variação pertinente e diga que evidência distinguiria compreensão de repetição.'
                activities.append(dict(key=f'{slug}-{tier}-{i+1:02d}',difficultyWithinBand=tier,title=heading,objective=goal,responseType='justification',prompt=q,expectedAnswer=answer if tier=='basico' else 'A análise deve conservar a relação: '+goal,explanation=core,modelCase=case,rubric=['Relacionar a intervenção à aprendizagem e ao apoio necessário.','Preservar privacidade e decisão de quem aprende.']+(['Alterar uma condição pertinente e prever como observar transferência.'] if tier=='avancado' else [])))
        (folder/'atividades-de-formacao.json').write_text(json.dumps(dict(state='autoria-local-nao-publicada',activities=activities),ensure_ascii=False,indent=2),encoding='utf-8')
        allroles.append(c)
    (BASE/'autoria/cursos-realizador-papeis.json').write_text(json.dumps(allroles,ensure_ascii=False,indent=2),encoding='utf-8')
    print('Realizador: base comum de 14 aulas; dois módulos próprios de 6 aulas e 36 casos cada.')

if __name__=='__main__':generate()
