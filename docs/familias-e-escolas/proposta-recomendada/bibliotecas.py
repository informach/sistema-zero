"""Diretrizes editoriais e funcionais da revisão 2. Exemplos são propostas de autoria."""
import json

EXEMPLOS = [
    {
        'id': 'escola-grupos-que-multiplicam', 'biblioteca': 'escolar',
        'titulo': 'Grupos que multiplicam', 'foco': 'Multiplicação como grupos de mesma quantidade',
        'publico': 'Anos iniciais, conforme o conteúdo trabalhado pela turma',
        'formato': 'Completar uma parte', 'tempo': '35 a 45 minutos, em uma aula',
        'repertorio': 'Arrastar peças, escolher valores e executar um teste; familiarização incluída',
        'pronto': 'Cenário de coleta, personagens, recipientes, imagens dos objetos e comandos simples para mostrar grupos. Menu e salvamento ficam preparados.',
        'crianca': 'Escolhe quantidade de grupos e de objetos por grupo; completa a regra que representa o total; prepara um desafio para outra pessoa.',
        'jogar': 'Quem joga precisa preencher os grupos ou escolher a representação que corresponde ao pedido, conferindo a contagem.',
        'variacao': 'Trocar três grupos de quatro por quatro grupos de três e explicar o que mudou e o que permaneceu.',
        'evidencia': 'Grupos e total coerentes em dois casos diferentes; explicação por fala, desenho ou texto. Contagem de cliques não comprova compreensão.',
        'mediacao': 'Professor pergunta como encontrou o total e permite contar, agrupar ou usar a operação. O conceito matemático precisa aparecer na construção e na jogada.',
        'apoio': 'Mais apoio: oferecer a regra parcialmente montada e objetos contáveis. Mais autonomia: construir a relação entre as quantidades e criar um novo desafio.',
        'limite': 'A criança não precisa programar placar, temporizador ou física. Digitar respostas prontas de tabuada, sozinho, não realiza este objetivo.'
    },
    {
        'id': 'escola-oficina-das-silabas', 'biblioteca': 'escolar',
        'titulo': 'Oficina das sílabas', 'foco': 'Segmentar e recompor palavras com sílabas',
        'publico': 'Turmas que trabalham segmentação silábica; recorte definido pelo professor',
        'formato': 'Adaptar um jogo preparado', 'tempo': '25 a 40 minutos',
        'repertorio': 'Escolher cartões, ouvir palavras e montar uma sequência; versão acessível com apoio adulto',
        'pronto': 'Jogo de encaixe, sons, cartões de sílabas e conjunto de palavras revisado por professor de Língua Portuguesa. A correção dos encaixes vem preparada.',
        'crianca': 'Ouve e segmenta palavras do conjunto, organiza as peças do desafio e escolhe imagens ou palavras para uma rodada; configura a regra de quando mostrar uma pista.',
        'jogar': 'Outra pessoa reconstrói a palavra com as peças; a criança confere, explica e testa uma palavra diferente.',
        'variacao': 'Usar outra palavra revisada, mantendo a mecânica; comparar quantidade de letras e quantidade de sílabas quando pertinente.',
        'evidencia': 'Segmentação correta no conjunto proposto e recomposição de um exemplo adicional. A validação da língua não depende de um gerador automático de sílabas.',
        'mediacao': 'Professor seleciona o conjunto compatível com a turma e pode trabalhar oralmente antes da escrita. Personalizar a capa pode apoiar a autoria, mas não substitui a segmentação.',
        'apoio': 'Mais apoio: som, imagem e duas opções. Mais autonomia: preparar rodadas com palavras adicionais previamente validadas.',
        'limite': 'Não aceitar segmentações inventadas como gabarito, nem exigir leitura fluente para uma atividade cujo objetivo é justamente apoiar a alfabetização.'
    },
    {
        'id': 'escola-pizzaria-das-fracoes', 'biblioteca': 'escolar',
        'titulo': 'Pizzaria das frações', 'foco': 'Relacionar partes iguais e o inteiro',
        'publico': 'Anos iniciais ou retomada nos anos finais, conforme o recorte',
        'formato': 'Completar uma parte', 'tempo': '35 a 45 minutos',
        'repertorio': 'Contagem, seleção de peças e comparação visual; regra de seleção apresentada na atividade',
        'pronto': 'Balcão, pedidos, discos divididos em partes iguais, encaixes e referências de inteiro.',
        'crianca': 'Escolhe a divisão, completa a regra de entrega de partes e cria um pedido que outra pessoa consiga interpretar.',
        'jogar': 'Montar o pedido e conferir se as partes entregues correspondem ao inteiro e à fração indicados.',
        'variacao': 'Representar metade com duas divisões diferentes e comparar as áreas.',
        'evidencia': 'Correspondência entre pedido, partes e inteiro em dois exemplos; explicação de por que as partes precisam ser iguais.',
        'mediacao': 'Manter o inteiro visível e comparar representações. Definir antes se a atividade aborda identificação, equivalência ou operação, sem juntar todos os objetivos.',
        'apoio': 'Mais apoio: trabalhar apenas metade e quartos com encaixes. Mais autonomia: configurar outro pedido e uma representação equivalente.',
        'limite': 'Fatias apenas coloridas não são evidência suficiente. A proporcionalidade visual precisa ser correta.'
    },
    {
        'id': 'escola-mercadinho-do-troco', 'biblioteca': 'escolar',
        'titulo': 'Mercadinho do troco', 'foco': 'Compor valores e calcular uma diferença',
        'publico': 'Turma que trabalha sistema monetário e operações necessárias',
        'formato': 'Adaptar um jogo preparado', 'tempo': '35 a 50 minutos',
        'repertorio': 'Adição e subtração do recorte escolhido; seleção de objetos e comparação',
        'pronto': 'Loja, produtos, valores monetários e arraste das notas ou moedas; representação correta dos valores.',
        'crianca': 'Configura produtos de uma rodada e completa ou modifica a regra que compara o pagamento com o preço; testa situações de troco.',
        'jogar': 'Escolher uma compra, pagar e conferir o troco, com diferentes combinações válidas de moedas.',
        'variacao': 'Usar pagamento exato e depois uma quantia maior, explicando por que o troco muda.',
        'evidencia': 'Valores coerentes e aceitação de composições equivalentes. O teste não exige uma única combinação de moedas.',
        'mediacao': 'Começar com valores inteiros se esse for o conteúdo; introduzir centavos somente quando previsto no objetivo da turma.',
        'apoio': 'Mais apoio: material visual contável e valores pequenos. Mais autonomia: nova rodada e outra combinação válida de pagamento.',
        'limite': 'O código de dinheiro e arredondamento pode vir pronto; não converter falha de representação do programa em erro matemático do aluno.'
    },
    {
        'id': 'escola-queda-e-velocidade', 'biblioteca': 'escolar',
        'titulo': 'Queda e velocidade', 'foco': 'Observar a mudança de velocidade em um modelo de queda',
        'publico': 'Anos finais ou ensino médio, conforme a profundidade conceitual validada',
        'formato': 'Completar uma parte', 'tempo': '40 a 50 minutos, com extensão opcional',
        'repertorio': 'Distinguir posição, velocidade e mudança de velocidade; demonstração e experiência curta na atividade',
        'pronto': 'Cena, chão, objeto, relógio de simulação, marcas de posição e controle de avanço. O modelo e suas simplificações ficam explicitados.',
        'crianca': 'Completa a regra responsável pela mudança da velocidade, escolhe condições seguras do experimento e compara dois casos.',
        'jogar': 'Prever e testar uma queda, observando marcas em intervalos iguais de tempo, com possibilidade de reiniciar e comparar.',
        'variacao': 'Comparar velocidade constante e velocidade que muda. Discutir o que o modelo mantém fixo e o que deixa de representar.',
        'evidencia': 'Relação correta no modelo e explicação das diferenças entre os casos; execução coerente com o tempo de simulação.',
        'mediacao': 'Professor de Ciências ou Física valida unidades, sinais, condições e limites. Valor de gravidade do jogo não é apresentado como medida física sem escala definida.',
        'apoio': 'Mais apoio: peças de regra simples e comparação visual. Mais autonomia: prever outro caso dentro do mesmo modelo.',
        'limite': 'Não usar um ajuste estético de pulo como prova de compreensão de aceleração; não introduzir resistência do ar ou unidades sem explicação.'
    },
    {
        'id': 'escola-rede-do-jardim', 'biblioteca': 'escolar',
        'titulo': 'Rede do jardim', 'foco': 'Representar relações alimentares no recorte estudado',
        'publico': 'Turma que trabalha relações entre seres vivos, com complexidade definida pelo professor',
        'formato': 'Adaptar um jogo preparado', 'tempo': '30 a 45 minutos',
        'repertorio': 'Selecionar e relacionar cartões; leitura ou áudio das relações',
        'pronto': 'Cena de jardim, organismos e relações revisadas; conectores, animação e apresentação de rodadas.',
        'crianca': 'Organiza relações, escolhe uma sequência válida e configura o que muda na rodada quando um elemento é retirado.',
        'jogar': 'Reconstruir relações e prever efeitos dentro das regras do modelo, sem tratar a cena como reprodução completa de um ecossistema.',
        'variacao': 'Retirar um elemento e comparar duas previsões justificadas para o modelo definido.',
        'evidencia': 'Relações corretas no recorte e explicação de uma consequência; gabarito admite alternativas cientificamente válidas.',
        'mediacao': 'Professor valida as relações e explicita as simplificações. Uma sequência gráfica linear não representa toda a complexidade de uma rede alimentar.',
        'apoio': 'Mais apoio: poucas relações com áudio. Mais autonomia: montar uma segunda rede com elementos revisados.',
        'limite': 'Não aceitar relações ecológicas arbitrárias por serem convenientes à mecânica de jogo.'
    },
    {
        'id': 'instituicao-minha-vez-sua-vez', 'biblioteca': 'institucional',
        'titulo': 'Minha vez, sua vez', 'foco': 'Turnos e espera em uma experiência compartilhada',
        'publico': 'Criança e adulto ou dupla, conforme a escolha do profissional',
        'formato': 'Completar uma parte', 'tempo': '20 a 35 minutos, ajustável pelo profissional',
        'repertorio': 'Ação e resposta; escolha de símbolos; comando simples de alternância com apoio',
        'pronto': 'Minijogo de duas pessoas, cenário, movimento, objetivo e controles acessíveis. O sinal de vez tem forma e texto, além de cor.',
        'crianca': 'Escolhe os sinais e completa a regra que troca a vez depois de uma ação; configura rodadas curtas e testa os dois participantes.',
        'jogar': 'Criança e adulto ou colega alternam ações no jogo que construíram e podem renegociar a duração da rodada.',
        'variacao': 'Trocar o sinal de vez ou encurtar a rodada e conversar sobre qual sinal ajuda a acompanhar.',
        'evidencia': 'Regra de alternância funcionando e relato factual da participação, do apoio e do sinal utilizado. Não existe nota automática de capacidade de esperar.',
        'mediacao': 'O profissional escolhe como integrar construção e partida ao trabalho que já realiza com jogos. Ele acompanha a experiência real da criança, não apenas o comportamento do personagem.',
        'apoio': 'Mais apoio: encaixar uma peça de troca e escolher símbolos. Mais autonomia: construir a alternância e propor outra regra combinada.',
        'limite': 'Programar um temporizador não demonstra tolerância à espera. Pausar ou ajustar o combinado continua disponível.'
    },
    {
        'id': 'instituicao-ponte-que-se-refaz', 'biblioteca': 'institucional',
        'titulo': 'A ponte que se refaz', 'foco': 'Revisão de uma tentativa com apoios e possibilidade de recomeçar',
        'publico': 'Atividade mediada de resolução de desafio, adequada pela equipe da instituição',
        'formato': 'Construir um minijogo simples', 'tempo': '25 a 40 minutos',
        'repertorio': 'Organizar peças e testar uma sequência; encaixes e ações apresentados no início',
        'pronto': 'Personagem, peças da ponte, teste de travessia e mecanismo de desfazer; artes opcionais já disponíveis.',
        'crianca': 'Constrói o caminho, define uma regra de travessia e escolhe um sinal que ajude a identificar onde ajustar.',
        'jogar': 'Testa a travessia, identifica uma parte a mudar e experimenta novamente com o adulto.',
        'variacao': 'Resolver outro caminho curto ou usar uma pista diferente, mantendo a criação anterior salva.',
        'evidencia': 'Mudança na solução e resultado do novo teste. Registro de apoio solicitado ou oferecido é descritivo e opcional.',
        'mediacao': 'O profissional usa a tentativa, a conversa e a retomada como já faz com jogos. Ajusta a dificuldade e a duração à experiência da criança.',
        'apoio': 'Mais apoio: poucas peças e uma pista visível. Mais autonomia: criar outro percurso e explicar uma mudança.',
        'limite': 'Não provocar erros artificiais nem aumentar dificuldade para produzir frustração. O objetivo é oferecer uma situação manejável de revisão.'
    },
    {
        'id': 'instituicao-plano-do-resgate', 'biblioteca': 'institucional',
        'titulo': 'O plano do resgate', 'foco': 'Antecipar e organizar uma sequência de ações',
        'publico': 'Atividade individual ou compartilhada com mediação',
        'formato': 'Construir um minijogo simples', 'tempo': '25 a 40 minutos',
        'repertorio': 'Relacionar ações a um resultado; cartões visuais ou áudio',
        'pronto': 'Cenário curto, personagem, objetos e ações elementares. Não exige programar navegação completa.',
        'crianca': 'Escolhe a meta, organiza poucos passos e constrói a sequência de ações que permitirá cumprir o resgate.',
        'jogar': 'Executa o plano e compara o previsto com o que aconteceu, podendo mudar a ordem quando necessário.',
        'variacao': 'Trocar um elemento do cenário e propor uma adaptação no plano.',
        'evidencia': 'Plano e sequência construída, resultado do teste e explicação de uma mudança; várias ordens válidas são aceitas.',
        'mediacao': 'O profissional pergunta o que vem primeiro, oferece apoios visuais e conversa sobre a comparação entre plano e realização.',
        'apoio': 'Mais apoio: três ações e referências visíveis. Mais autonomia: escolher outra meta ou incluir um passo.',
        'limite': 'Não exigir memorização da sequência quando o objetivo principal é planejar; o plano pode ficar visível.'
    },
    {
        'id': 'instituicao-outro-caminho', 'biblioteca': 'institucional',
        'titulo': 'Outro caminho para chegar', 'foco': 'Considerar alternativas em uma situação combinada',
        'publico': 'Experiência mediada, com mudanças previsíveis e adequadas à criança',
        'formato': 'Adaptar um jogo preparado', 'tempo': '20 a 35 minutos',
        'repertorio': 'Escolha entre caminhos e observação de consequências; pistas sempre consultáveis',
        'pronto': 'Jogo com dois percursos curtos, indicação de condição e possibilidade de retornar à configuração anterior.',
        'crianca': 'Configura uma condição da rodada, adapta uma regra de passagem e escolhe um apoio visual para o caminho alternativo.',
        'jogar': 'Testa com o adulto as duas situações combinadas e compara as estratégias.',
        'variacao': 'A criança propõe uma mudança de regra para o adulto experimentar, com explicação prévia.',
        'evidencia': 'Dois casos do jogo funcionando e descrição de como a criança participou da escolha, sem classificar rigidez ou flexibilidade pessoal.',
        'mediacao': 'O profissional decide quando e como introduzir a mudança. A criança conhece o combinado e pode pedir apoio ou pausa.',
        'apoio': 'Mais apoio: dois caminhos visíveis e mudança anunciada. Mais autonomia: configurar outra condição dentro do recorte.',
        'limite': 'Mudança inesperada ou privação de recursos não é usada como mecanismo de teste de comportamento.'
    },
    {
        'id': 'instituicao-jardim-em-dupla', 'biblioteca': 'institucional',
        'titulo': 'Jardim em dupla', 'foco': 'Combinar contribuições e cooperar em uma criação',
        'publico': 'Dupla de crianças ou criança e adulto',
        'formato': 'Completar uma parte', 'tempo': '25 a 40 minutos',
        'repertorio': 'Escolher objetos e ações; papéis explicados visualmente',
        'pronto': 'Jardim com dois papéis, ações simples e um objetivo compartilhado; controles separados e identificáveis.',
        'crianca': 'Combina os papéis, completa uma regra que depende das duas contribuições e personaliza um elemento de cada participante.',
        'jogar': 'Participantes coordenam suas ações para cumprir uma rodada e podem trocar de papel.',
        'variacao': 'Trocar os papéis e decidir uma mudança que facilite a cooperação.',
        'evidencia': 'Regra conjunta funcionando e registro de quem construiu e testou cada parte. Contribuições podem ser por fala, escolha, desenho ou comando.',
        'mediacao': 'O profissional ajuda a combinar funções e observa a interação durante a construção e a partida. O êxito do jogo não mede sozinho cooperação.',
        'apoio': 'Mais apoio: papéis prontos e ações curtas. Mais autonomia: negociar uma regra e apresentar o combinado.',
        'limite': 'Não atribuir toda autoria à criança que controla o mouse nem expor comparações entre os participantes.'
    },
    {
        'id': 'instituicao-pistas-que-eu-escolho', 'biblioteca': 'institucional',
        'titulo': 'Pistas que eu escolho', 'foco': 'Escolher e usar apoios em um desafio de pares',
        'publico': 'Atividade mediada com quantidade de elementos ajustável',
        'formato': 'Adaptar um jogo preparado', 'tempo': '20 a 35 minutos',
        'repertorio': 'Relacionar pares por imagem ou som; leitura dispensável na variante ilustrada',
        'pronto': 'Mecânica de cartas, embaralhamento, virada, conferência de pares e reinício.',
        'crianca': 'Cria ou escolhe os pares, define quantidade de cartas e modifica uma regra de pista: som, imagem de referência ou tempo de exibição.',
        'jogar': 'Experimenta o jogo e compara qual apoio ajuda a realizar a atividade, podendo ajustar a configuração.',
        'variacao': 'Alterar um apoio ou o número de pares e explicar a escolha.',
        'evidencia': 'Jogo configurado coerentemente e escolha de apoio relatada. O resultado não vira pontuação clínica de memória ou atenção.',
        'mediacao': 'O profissional pode integrar o jogo ao uso de jogos que já realiza; define apoios e conversa sobre como a criança vivenciou a atividade.',
        'apoio': 'Mais apoio: poucos pares e referência disponível. Mais autonomia: criar novos pares e comparar configurações.',
        'limite': 'Não remover automaticamente apoios com base em acertos nem interpretar tempo de jogada como diagnóstico.'
    },
]


def integrar(INTERNAL, FAMILY, INSTITUTION, SCHOOL, *, add, section, grid, card, table, note, bullets, faq, steps):
    """Integra bibliotecas nos quatro documentos e devolve o guia de produção."""
    GUIDE = []

    def insert_before(target, anchor, new_id, label, title, subtitle, body):
        entry = (new_id, label, section(new_id, title, subtitle, body, label))
        target.insert(next(i for i,s in enumerate(target) if s[0] == anchor), entry)

    def append_body(target, id, body):
        at = next(i for i,s in enumerate(target) if s[0] == id)
        sid,label,html = target[at]
        if not html.endswith('</section>'):
            raise ValueError(id)
        target[at] = (sid,label,html[:-10]+body+'</section>')

    def replace_in(target, id, old, new):
        at = next(i for i,s in enumerate(target) if s[0] == id)
        sid,label,html = target[at]
        if old not in html:
            raise ValueError(f'Trecho não encontrado: {id}: {old[:70]}')
        target[at] = (sid,label,html.replace(old,new))

    for target in (INTERNAL,FAMILY,INSTITUTION,SCHOOL):
        for i,(sid,label,html) in enumerate(target):
            html = html.replace('conjunto de aulas disponível','conjunto de cursos da Jornada e/ou de atividades publicadas da biblioteca')
            html = html.replace('Selecionar um conjunto de aulas publicado, ritmo sugerido e até três habilidades para acompanhar.',
                'Selecionar cursos-base da Jornada, atividades publicadas da biblioteca ou os dois. Definir um ritmo sugerido e até três focos para acompanhar.')
            html = html.replace('A criança faz as atividades; o profissional acompanha as partes do plano, projetos e explicações selecionadas.',
                'A criança constrói ou completa um jogo e depois joga com a mediação do profissional. O plano reúne a criação, as partidas e a conversa previstas para aquele atendimento.')
            target[i] = (sid,label,html)

    append_body(INTERNAL,'direcao',note('<strong>Revisão 2: bibliotecas de atividades.</strong> A Jornada do Criador permanece como formação de base. A Biblioteca Escolar acrescenta conteúdos curriculares trabalhados por construção de pequenos jogos e experiências. A Biblioteca de Autonomia e Convivência acrescenta jogos para uso mediado por profissionais, com construção integral, complementação ou adaptação pela criança. Na terapia, o profissional mantém o uso de jogos que integra seu trabalho e acrescenta a etapa de criação, conforme sua decisão.'))
    append_body(INTERNAL,'mudancas',table(['Decisão da revisão 2','Diretriz integrada'],[
        ['Conteúdo complementar','Bibliotecas próprias, além de atribuir aulas dos cursos existentes. Cada atividade tem projeto, propósito, autoria e orientação específicos.'],
        ['Tamanho da construção','Construir um minijogo, completar uma parte ou adaptar um jogo preparado. A contribuição precisa ser adequada ao objetivo e à criança.'],
        ['Acesso às coleções','Pacote escolar incluído no contrato da escola; pacote institucional incluído na parceria, para as crianças vinculadas. Comunidade não inclui automaticamente essas coleções.'],
        ['Venda à família','Coleções opcionais de seis atividades, por 12 meses, com oferta própria e preço de referência identificado como hipótese comercial.'],
        ['Relação com os postos','Pré-requisitos mínimos por atividade; sem exigir a conclusão de um posto inteiro como padrão. Biblioteca não substitui requisitos de promoção.'],
        ['Produção','Ficha de autoria obrigatória, protótipo, revisão do conteúdo, ensaio com usuários e conferência do pacote completo antes de publicar.']
    ]))

    insert_before(INTERNAL,'treino','bibliotecas','Jornada e bibliotecas','Uma base de criação. Bibliotecas para ampliar.','Cursos da Jornada, atividades curtas e acompanhamento têm funções distintas e complementares.',
        grid([
            card('Jornada do Criador','<p>Formação progressiva para criar jogos. Projetos mais completos, conceitos de programação, ferramentas e autoria crescente. A escola e a instituição podem combinar um objetivo de avanço nessa base.</p>','create'),
            card('Biblioteca Escolar','<p>Atividades para construir uma mecânica ou um minijogo relacionado ao conteúdo da turma: multiplicação, sílabas, frações, troco, queda ou relações entre seres vivos.</p>','school'),
            card('Biblioteca de Autonomia e Convivência','<p>Jogos simples ou preparados para uso mediado: turnos, retomada de tentativas, planejamento, escolha de apoios e cooperação. O profissional decide sua aplicação ao atendimento.</p>','institution')
        ],'three')+
        '<p>Cada biblioteca funciona como um acervo selecionável, com coleções e percursos sugeridos. Não existe obrigação de percorrer todo o acervo em ordem. A mesma atividade pode servir a mais de um contexto; uma fonte editorial mantém as variantes de conteúdo e apoio.</p>'+
        note('<strong>Atividade de biblioteca não é apenas um trecho recortado de um curso.</strong> Ela precisa terminar numa pequena criação utilizável, com tempo, conteúdo, materiais, apoios e orientação próprios. Uma aula existente pode ser reaproveitada quando cumpre essa ficha. Caso contrário, há produção editorial nova.')+
        '<p><a class="button" href="05-diretrizes-bibliotecas.html">Abrir o guia completo de produção das bibliotecas</a></p>')

    insert_before(INTERNAL,'escolas-operacao','atividade-construcao','Autoria e formato','O tamanho do jogo não determina o tamanho da aprendizagem.','A equipe escolhe quanto vem preparado e qual parte fica com a criança, em função do objetivo da atividade.',
        table(['Formato','O que vem preparado','O que a criança faz'],[
            ['Construir um minijogo simples','Artes, elementos e comandos elementares; infraestrutura de entrada, salvamento e reinício.','Organiza uma experiência curta e constrói as poucas regras centrais, com instrução e ajuda disponíveis.'],
            ['Completar uma parte','Jogo com cenário, controles e estrutura prontos. Uma parte significativa fica para construir.','Completa a relação matemática, o comportamento, a alternância ou outra regra e testa diferentes casos.'],
            ['Adaptar um jogo preparado','Mecânica funcional e componentes revisados. O jogo já pode ser mais elaborado.','Modifica regras, escolhe ou organiza conteúdo, configura apoios e personaliza elementos conforme o objetivo.']
        ])+
        '<p>Personalização visual pode ser uma contribuição autoral importante quando o foco envolve escolha, expressão ou identificação com a criação. Se o objetivo é representar multiplicação, a tarefa também precisa envolver essa relação. A ficha distingue o que a criança construiu, o que adaptou e o que utilizou pronto, sem exigir que ela programe toda a infraestrutura.</p>'+
        steps([
            ('Entender o desafio','Conhecer o minijogo e o que será construído. Uma prévia curta ou demonstração pode ajudar.'),
            ('Construir ou adaptar','Fazer a contribuição prevista, com ajuda completa e possibilidade de experimentar desde o início.'),
            ('Testar e jogar','Conferir o comportamento e participar das partidas; no atendimento, essa vivência pode ser a parte principal da mediação.'),
            ('Conversar e variar','Explicar ou mostrar uma escolha e experimentar uma pequena mudança pertinente ao objetivo.')
        ]))

    insert_before(INTERNAL,'implantacao','selecionar-atividades','Seleção e pré-requisitos','O adulto escolhe um objetivo. O acervo mostra caminhos viáveis.','Atribuir cursos-base e atribuir uma atividade curta são ações diferentes na mesma área de acompanhamento.',
        table(['Escolha','Professor','Profissional'],[
            ['Objetivo','Conteúdo da turma, relação curricular e oportunidade de treino.','Objetivo combinado e uso do jogo no atendimento que realiza.'],
            ['Atividade','Seleciona por assunto, segmento, duração, repertório e formato de autoria.','Seleciona por situação, mediação, quantidade de participantes, apoio e duração.'],
            ['Destinatários','Turma, grupo ou alunos; permite variantes para ritmos diferentes.','Criança ou grupo autorizado, com o profissional designado.'],
            ['Organização','Início, encontros, prazo quando necessário e critério pedagógico informado.','Ritmo, papéis do adulto, partidas previstas e data de revisão; sem nota ou prazo punitivo.'],
            ['Jornada','Pode combinar um curso ou objetivo de avanço, adequado ao tempo real.','Pode combinar um curso-base como parte do plano, além dos jogos do atendimento.']
        ])+
        note('<strong>“Concluir o Faísca no mês”.</strong> Pode ser uma meta negociada quando o ponto de partida, o conteúdo publicado e as horas disponíveis comportam isso. Não é uma condição padrão para receber uma atividade escolar ou clínica. A atribuição mostra os pré-requisitos mínimos e uma alternativa com apoio, quando existente.')+
        '<p>Se o conteúdo exigir um conceito ainda desconhecido, oferecer uma introdução curta dentro da atividade ou encaminhar explicitamente à aula necessária. Uma variante guiada pode disponibilizar recursos limitados apenas naquele projeto; isso não concede ferramentas livres nem promove o posto. Sem variante ou preparo adequado, a atividade fica indisponível para atribuição, com uma alternativa indicada.</p>')

    insert_before(INTERNAL,'faturamento','pacotes-bibliotecas','Pacotes e direitos','A licença acompanha a criança e o contexto contratado.','As coleções complementares têm acesso próprio e escopo expresso, sem alterar os benefícios da Jornada principal.',
        table(['Origem','Inclui','Quem pode usar'],[
            ['Escola na grade','Jornada prevista no programa e Biblioteca Escolar do segmento contratado, com atividades publicadas e guia do professor.','Alunos cobertos pelas vagas; atividades atribuídas e suas variantes autorizadas, na escola e em casa.'],
            ['Escola no contraturno','Jornada e pacote escolar previsto no termo da turma, sem nova compra familiar para as atividades atribuídas.','Crianças com inscrição ativa na escola; a assinatura familiar continua cobrindo seus próprios perfis.'],
            ['Instituição parceira','Jornada e Biblioteca de Autonomia e Convivência prevista na parceria, nos dois modelos de pagamento.','Crianças vinculadas ao acompanhamento. O profissional recebe os materiais de mediação do seu papel.'],
            ['Comunidade ou Essencial, sem vínculo correspondente','Jornada e benefícios do plano base. Coleções das bibliotecas são opcionais e vendidas separadamente.','Perfis expressamente cobertos pela licença de coleção adquirida.'],
            ['Criança com escola e instituição','Os dois pacotes institucionais, em espaços e atribuições separados.','A criança usa cada atividade pelo vínculo correto; o adulto recebe apenas o recorte autorizado.']
        ])+
        '<h3>Coleções avulsas para a família</h3><p>Modelo recomendado de lançamento: coleção fechada de seis atividades, com 12 meses de acesso desde a compra e cobertura para até duas crianças escolhidas. <strong>Preço de referência proposto: R$ 97 por coleção, em pagamento único, sem renovação automática.</strong> É uma hipótese comercial para validar no piloto, não um preço já aplicado. Se houver mais participantes, outra licença da coleção cobre até duas crianças adicionais. O perfil extra do plano base não amplia automaticamente uma coleção adquirida.</p><p>O acesso da coleção continua pelo prazo comprado mesmo se o plano principal terminar: inclui os recursos necessários dentro das atividades e a familiarização correspondente; não abre o uso livre das ferramentas nem os cursos da Jornada. A família pode recuperar os projetos conforme as regras de retenção. A garantia e a devolução proporcional do período antecipado seguem a política desta proposta.</p><p>Uma família que já recebe a coleção por escola ou instituição é avisada antes de comprar. A compra só faz sentido se escolher uma licença independente para continuidade ou outra coleção. Sair de uma instituição encerra sua permissão de acompanhamento; atividades institucionais já iniciadas têm 30 dias para fechamento, sem abrir novos itens após a saída. Projetos e histórico ficam consultáveis e exportáveis pela janela de 90 dias prevista na política; licença avulsa válida mantém seus próprios acessos.</p><p>As coleções familiares de Autonomia e Convivência incluem atividades adequadas à mediação de um responsável e guia doméstico próprio. O guia do profissional é separado. Uma atividade que exige formação profissional não é disponibilizada ao uso doméstico desacompanhado e precisa de alternativa expressa na oferta. Nesta primeira coleção de seis exemplos, a adaptação doméstica é parte da produção e precisa ser testada antes da venda.</p>'+
        note('<strong>Escopo e preço institucional.</strong> Os valores-base da revisão anterior são mantidos como proposta. A inclusão das bibliotecas passa a fazer parte da conta de custo editorial e capacidade do piloto. Se a entrega não couber nesses valores, uma nova versão de preço precisa ser definida antes de novas contratações. Não reduzir silenciosamente a coleção já contratada.'))

    add(GUIDE,'escopo','Mandato e escopo','Construir para jogar. Jogar para explorar.','Diretrizes de produto, autoria e funcionamento das bibliotecas. Esta entrega define o trabalho; não declara os exemplos produzidos ou publicados.',
        note('<strong>Direção integrada nesta revisão.</strong> Na escola, a criança constrói partes de jogos para explorar conteúdos da turma. Na instituição, o profissional pode usar jogos em seu atendimento como já faz, acrescentando a construção integral, a complementação ou a adaptação pela criança. A complexidade da montagem é ajustada; o tamanho do jogo pronto não determina o quanto ela precisa programar.')+
        table(['Elemento','Definição a seguir'],[
            ['Jornada do Criador','Formação de base com seus cursos, postos e requisitos. Pode compor o plano, mas não é substituída por completar atividades complementares.'],
            ['Biblioteca','Acervo de atividades publicadas e pesquisáveis. O Sistema Zero cria novas bibliotecas por tema; Escolar e Autonomia e Convivência são exemplos.'],
            ['Atividade','Unidade curta de autoria e uso: inclui propósito, projeto inicial, participação da criança, teste, partida e fechamento. Pode exigir mais de um encontro, se isso estiver declarado.'],
            ['Coleção','Pacote de atividades com tema, público, escopo, quantidade, licença e preço definidos. Para a primeira oferta avulsa, seis atividades por coleção.'],
            ['Percurso sugerido','Sequência recomendada de cursos e/ou atividades para um objetivo. Pode ser adaptada pelo mediador e não vira nova Jornada obrigatória.'],
            ['Atribuição','Escolha de uma atividade ou curso para destinatários definidos, no espaço da escola ou instituição, com o contexto de acompanhamento.'],
            ['Plano combinado','Objetivo e organização do profissional com a família: pode reunir avanço na Jornada, atividades da biblioteca, partidas e revisões.'],
            ['Projeto da criança','Cópia própria do ponto de partida da atividade, com as regras e escolhas que ela realizou. A referência do autor fica separada.']
        ])+
        '<p>As definições abaixo são critérios para a construção posterior do produto e do conteúdo. O sistema de cursos, ferramentas e registros existentes pode ser reaproveitado onde atende ao comportamento exigido. Bibliotecas, editor de ficha, seleção institucional e licenças complementares precisam ser qualificados antes de oferecer a experiência.</p>')

    add(GUIDE,'autoria','Formatos de autoria','O projeto inicial prepara o terreno para uma contribuição real.','A ficha registra a fronteira entre pronto, construído e adaptado. O produto não apresenta infraestrutura preparada como autoria da criança.',
        table(['Formato','Quando escolher','Parte da criança','Critério de revisão'],[
            ['Construir um minijogo simples','Poucas regras, poucos elementos e objetivo realizável em um encontro.','Organizar a cena ou sequência e construir as regras centrais. Artes e controles elementares podem vir prontos.','O que ficou a cargo dela cabe no tempo e foi ensinado ou tem ajuda completa.'],
            ['Completar uma parte','O jogo exige infraestrutura maior, mas uma regra central representa o objetivo.','Completar a regra de grupos, alternância, seleção, consequência ou comportamento relevante.','A parte completada interfere no funcionamento ou na representação que se pretende explorar.'],
            ['Adaptar um jogo preparado','Um jogo elaborado já funciona e ganha sentido com conteúdo, regras ou apoios escolhidos pela criança.','Modificar regras ou parâmetros significativos, organizar conteúdo e personalizar aspectos pertinentes ao objetivo.','A adaptação altera a experiência prevista e a criança consegue mostrar uma escolha, no modo de comunicação adequado.']
        ])+
        '<h3>Personalização e autoria</h3><p>Escolher nomes, imagens, temas e sinais pode ajudar a criança a se apropriar do jogo. Na instituição, essa escolha pode ser parte importante da atividade, conforme o objetivo do profissional. Para um objetivo curricular específico, também precisa existir participação no conteúdo correspondente: organizar sílabas, representar grupos ou comparar movimentos, por exemplo.</p><p>Não existe percentual mínimo de código escrito nem obrigação de começar com uma tela vazia. O autor define uma contribuição central e uma escolha própria compatível com o foco. “Escolha própria” pode ser um conteúdo selecionado, uma decisão entre alternativas justificáveis, uma configuração significativa ou uma regra proposta. Se o objetivo for só familiarização com a ferramenta, isso deve ser nomeado como tal.</p>'+
        note('<strong>Ajuda disponível desde o início.</strong> A criança pode consultar demonstração, roteiro visual, áudio, exemplo e adulto. Usar apoio não reduz mérito. A montagem ensinada preserva todos os passos necessários; a investigação pode acontecer em ordens diferentes, aceitando soluções equivalentes.'))

    add(GUIDE,'atividade-padrao','Sequência da atividade','Um ciclo completo, com espaço para experimentar.','Roteiro de referência. A duração é estimativa de autoria e precisa ser medida em ensaio; não é prescrição de sessão clínica.',
        table(['Momento','O que deve existir','Saída observável'],[
            ['Apresentar e combinar','Situação concreta, propósito, jogo ou trecho de referência e o que ficará para construir. Na instituição, profissional combina a participação.','A criança identifica o que vai fazer, por fala, gesto, escolha ou demonstração.'],
            ['Prever ou explorar','Comparação curta do conceito, quando necessário. Novo conceito recebe experiência; operação de interface pode ser explicada no gesto.','Uma previsão ou observação pertinente, sem exigir uma sequência arbitrária de cliques.'],
            ['Construir ou adaptar','Instrução completa e/ou escolhas guiadas. Mostrar destino, peça, configuração, efeito e caminho de ajuda.','Contribuição prevista na cópia do projeto da criança.'],
            ['Testar','Casos coerentes com o objetivo. Teste pode acontecer durante toda a construção.','Resultado do próprio projeto, com possibilidade de corrigir e testar novamente.'],
            ['Jogar','Partidas do jogo construído ou adaptado, individualmente, com adulto ou com pares, conforme a atividade.','Experiência de usar as próprias regras e observar seu efeito.'],
            ['Variar e conversar','Uma alteração curta ou outro caso, escolhido pelo mediador ou indicado na ficha. Encerramento com salvamento.','Escolha, comparação ou explicação pertinente ao objetivo, sem exigir produção escrita de quem pode responder de outra forma.']
        ])+
        '<p>Uma versão de 35 minutos pode reservar aproximadamente 3 para combinar, 4 para explorar, 12 para construir, 4 para testar, 8 para jogar e 4 para fechar. Uma atividade escolar de 50 minutos ou uma organização de atendimento diferente pode mudar essa distribuição. Se não couber, reduzir o escopo ou declarar dois encontros; não acelerar os gestos para caber na estimativa.</p><p>Prévia pronta pode ajudar a entender o jogo. A criança também pode testar o que já construiu antes de terminar. As partes que dependem da regra ainda incompleta explicam o que falta, sem bloquear ajuda, pausa, salvamento ou o ensaio das partes prontas. O fluxo não obriga terminar uma fase inteira para descobrir que a instrução estava incompreensível.</p>')

    add(GUIDE,'ficha','Ficha obrigatória','A produção começa por uma ficha completa.','Nenhuma atividade entra em gravação apenas com um título e o nome de uma habilidade.',
        table(['Grupo de campos','O que precisa ser definido','Critério de aceite'],[
            ['Identificação','Identificador estável; título; biblioteca; coleção; revisão; autor; revisores; estado editorial.','Uma revisão pode ser rastreada até seus materiais e decisões.'],
            ['Objetivo principal','Uma frase com ação e conteúdo ou situação a trabalhar. Separar focos secundários.','É possível apontar o que a criança faz que se relaciona ao objetivo.'],
            ['Público e contexto','Segmento sugerido, leitura, conhecimentos prévios, participantes, uso escolar, profissional ou doméstico.','A adequação é descrita pelo que a criança consegue fazer, não só pela idade.'],
            ['Relação curricular','Para a escolar: documento, edição, código, texto oficial, recorte, atividade relacionada e responsável pela validação.','Não atribuir código da BNCC por aproximação automática de palavras. Protótipos sem validação ficam sem selo de alinhamento.'],
            ['Foco da mediação','Na institucional: situação de jogo, papel do profissional, apoios, escolhas, limites e formas de encerramento.','Distinguir comportamento do jogo de observação da criança. O sistema não infere diagnóstico.'],
            ['Autoria','Formato; componentes prontos; contribuição central; escolhas próprias; personalizações; resultado esperado.','Há uma fronteira de autoria compreensível e realizável.'],
            ['Repertório','Conhecimentos de conteúdo e de criação; recursos restritos à atividade; familiarização; aula de referência se necessária.','Nenhum conceito ou comando cobrado aparece sem ensino, referência ou versão com apoio.'],
            ['Tempo e etapas','Duração de construir, testar, jogar e fechar; número de encontros; ponto de retomada.','Ensaio inclui o tempo de iniciante e o uso de ajuda.'],
            ['Materiais','Projeto inicial; referência de autoria; roteiro de tela e fala; imagens; áudio; ajuda completa; guia do mediador; versão doméstica se vendida.','Tudo aponta para os mesmos elementos, controles e objetivos.'],
            ['Verificação','O que o sistema pode conferir; casos corretos; erros plausíveis; soluções alternativas; variação de aplicação.','A conferência depende do comportamento ou conteúdo, não da aparência idêntica à referência.'],
            ['Observação humana','Perguntas e fatos relevantes; forma opcional de registro educacional.','Apoio, pausa e tentativa não são convertidos em nota de traço pessoal.'],
            ['Acessibilidade','Áudio/texto; contraste; símbolos; alternativa a arraste preciso; forma de resposta; apoios por variante.','Conferir o recurso de fato; não declarar acessibilidade sem ensaio do modo prometido.'],
            ['Licença e visibilidade','Coleção; perfis cobertos; vínculo exigido; espaços de acompanhamento; materiais do adulto; prazo.','Não exigir segunda compra para atividade incluída; não expor informação de outro espaço.'],
            ['Encerramento','Contribuição final; teste; partida ou alternativa; fechamento; salvamento; exportação; retenção.','A criança e o adulto sabem quando terminou e como continuar depois.'],
            ['Evidência de revisão','Resultado do ensaio, ajustes, pareceres e responsável pela liberação.','A atividade só muda para publicada com todos os critérios concluídos.']
        ])+
        note('<strong>Obrigatório não significa preenchimento fictício.</strong> Um campo ainda não validado bloqueia a etapa correspondente. Os exemplos deste guia são fichas de concepção para protótipos; seus tempos, referências curriculares e adequação ainda precisam passar pelo processo descrito aqui.'))

    add(GUIDE,'repertorio','Repertório e apoios','A atividade deve chegar no momento do conteúdo.','A Jornada ensina a criar com mais autonomia. A biblioteca usa o repertório necessário e oferece uma versão com apoio quando prevista.',
        table(['Condição','Comportamento esperado'],[
            ['Já tem o repertório','Atribuir a versão correspondente e manter ajuda consultável.'],
            ['Falta uma operação de interface','Familiarização curta na própria atividade: selecionar, arrastar, editar um valor, executar e salvar.'],
            ['Falta um conceito de criação','Oferecer experiência e montagem guiada curta ou indicar a aula-base necessária. Não inserir uma longa formação escondida.'],
            ['Versão com mais apoio','Infraestrutura preparada e escolhas delimitadas; o objetivo principal continua visível. A variante não cobra o que já veio resolvido.'],
            ['Versão com mais autonomia','Maior espaço para construir ou adaptar. Só exigir conceitos ensinados, com ampliação opcional identificada.'],
            ['Sem versão adequada','Atribuição é impedida para aquele caso, com explicação e alternativa. Não liberar uma tarefa que só termina com ajuda não prevista.'],
            ['Meta de posto','Mostrar cursos e tempo estimado envolvidos. Meta ajustável, sem promessa de conclusão por mês para todos.'],
            ['Liberação local','Comando ou recurso oferecido dentro da atividade não abre o uso livre da ferramenta nem altera as regras do posto.']
        ])+
        '<p>O professor seleciona o conteúdo que precisa trabalhar; o catálogo indica versões viáveis. O profissional pode escolher o mesmo jogo em uma variante com construção menor e dedicar mais tempo à partida. A troca de variante conserva o que foi feito quando compatível; caso contrário, oferece nova cópia e mantém a anterior. O registro identifica o apoio utilizado sem hierarquizar as crianças.</p>')

    def examples_html(biblioteca):
        result = '<div class="faq">'
        for e in EXEMPLOS:
            if e['biblioteca'] != biblioteca:
                continue
            result += '<details class="activity-example" id="'+e['id']+'"><summary>'+e['titulo']+'</summary><div>'
            result += '<div class="legend-list"><span class="pill">'+e['formato']+'</span><span class="pill">'+e['tempo']+'</span></div>'
            result += table(['Item da ficha','Direção de autoria'],[
                ['Objetivo',e['foco']],['Público e repertório',e['publico']+'. '+e['repertorio']+'.'],
                ['O que vem pronto',e['pronto']],['O que a criança constrói ou adapta',e['crianca']],
                ['Como joga depois',e['jogar']],['Variação para explorar',e['variacao']],
                ['O que acompanhar',e['evidencia']],['Papel do adulto',e['mediacao']],
                ['Apoios e autoria',e['apoio']],['Limite do exemplo',e['limite']]
            ])+'</div></details>'
        return result+'</div>'

    add(GUIDE,'exemplos-escola','Seis exemplos escolares','O conteúdo participa da construção.','Exemplos para orientar os primeiros protótipos. Tempos e públicos são hipóteses de autoria; relações exatas com a BNCC serão conferidas antes de publicar.',examples_html('escolar'))
    add(GUIDE,'exemplos-instituicao','Seis exemplos institucionais','Jogos para o profissional integrar ao atendimento.','As propostas acrescentam criação ao uso de jogos. O profissional decide o objetivo, os apoios e como conduzir a vivência com a criança.',examples_html('institucional'))

    add(GUIDE,'modelo-escolar','Ficha desenvolvida: escola','Grupos que multiplicam, do projeto inicial à revisão.','Exemplo detalhado de especificação de uma atividade. Ainda é uma proposta de produção.',
        '<h3>Recorte e materiais</h3><p>Objetivo: representar multiplicação como grupos iguais. Um encontro de 35 a 45 minutos para turma que esteja trabalhando esse conteúdo. Cena com três recipientes e quatro objetos por recipiente, com valores editáveis dentro de uma faixa pequena. O kit visual e os comandos de representação ficam preparados; a criança completa a relação entre quantidade de grupos, quantidade por grupo e total.</p><p>O conjunto de imagens deve permitir contagem e comparação. A regra de reposicionar objetos não precisa ser construída pela criança. Representação dos grupos, operação e total permanecem visíveis durante o teste. O guia mostra como apoiar por contagem e como aceitar uma explicação por desenho ou fala.</p>'+
        table(['Etapa','Instrução de autoria','O que conferir'],[
            ['Apresentar','Propor organizar a coleta em grupos iguais e preparar um desafio para outra pessoa.','A criança reconhece o problema antes de manipular peças.'],
            ['Explorar','Comparar poucos casos com objetos contáveis e antecipar um total.','O material não entrega uma sequência de respostas decoradas como única atividade.'],
            ['Construir','Completar a regra do total e escolher um caso para o desafio. A montagem mostra destino, peça, valores e teste.','A regra liga as quantidades; a cena permanece coerente com elas.'],
            ['Testar','Rodar 3 × 4 e 2 × 5; permitir outros valores adequados.','Resultado e representação corretos nos dois casos; valores escolhidos não precisam copiar a professora.'],
            ['Jogar','Uma pessoa escolhe ou monta os grupos do desafio; a criança confere o resultado.','A partida usa o conceito, sem exigir velocidade ou competição.'],
            ['Variar','Comparar 3 × 4 com 4 × 3 e explicar sem exigir formalismo além do recorte.','O total e a organização são comparados; uma nova situação permite observar a aplicação.'],
            ['Fechar','Guardar a criação e uma explicação curta na forma disponível.','Não cobrar uma publicação social para concluir.']
        ])+
        '<h3>Casos obrigatórios da conferência</h3>'+bullets([
            'Solução correta em duas configurações diferentes, incluindo nomes ou escolhas visuais alternativos.',
            'Regra com soma no lugar de multiplicação: o retorno explica o que a representação revelou e aponta o próximo teste.',
            'Total fixo que só funciona no primeiro caso: precisa falhar quando as quantidades mudam.',
            'Troca de cor ou personagem: não altera a correção matemática.',
            'Contagem manual como apoio: permitida e não reduz o valor do trabalho.',
            'Repetir o teste, desfazer uma alteração, sair e retomar: preservar a criação e reconhecer apenas o que foi efetivamente realizado.',
            'Falha ao carregar imagens ou executar o projeto: retorno de funcionamento, sem registrar erro de conteúdo da criança.'
        ])+
        '<p>Relação curricular: a equipe pedagógica registra o código e o texto oficial correspondentes ao recorte e ao ano contratado. Nenhuma associação de BNCC é considerada validada por esta ficha exemplificativa.</p>')

    add(GUIDE,'modelo-institucional','Ficha desenvolvida: instituição','Minha vez, sua vez, construído para uma partida compartilhada.','Exemplo de jogo que pode compor o trabalho do profissional. A atividade não determina, por si só, um objetivo terapêutico para todas as crianças.',
        '<h3>Recorte e materiais</h3><p>Jogo curto para duas pessoas levarem objetos a um destino. Cenário, peças, ações e objetivo vêm preparados. Uma rodada permite uma ação por participante; o jogo precisa sinalizar a vez e alternar corretamente. A criança escolhe os sinais e completa ou adapta a regra de alternância. Em uma versão com mais apoio, essa regra pode ser uma peça guiada. O tempo reservado à construção e às partidas é decidido pelo profissional.</p><p>O sinal usa texto ou forma além da cor, com opção sonora. O profissional pode começar com rodadas curtas, simplificar o objetivo e combinar pausas. Nenhum contador de espera, frustração ou “bom comportamento” é criado automaticamente.</p>'+
        table(['Etapa','Participação da criança','Direção para o profissional'],[
            ['Combinar','Escolher quem joga, o sinal da própria vez e o objetivo curto.','Explicar o combinado de forma acessível e avaliar se esse é um jogo adequado ao momento.'],
            ['Construir','Completar a troca da vez ou adaptar uma regra do modelo preparado.','Manter ajuda e escolhas reais. A construção pode ser compartilhada sem tirar a autoria da criança.'],
            ['Testar','Acionar uma pessoa e depois a outra, conferindo o sinal.','Distinguir problema da regra de uma dificuldade vivida durante a participação.'],
            ['Jogar','Participar da alternância com adulto ou colega.','Conduzir a atividade como integra jogos ao atendimento; oferecer apoio, conversa, ajuste e pausa conforme o caso.'],
            ['Adaptar','Escolher outro sinal, mudar o tamanho da rodada ou propor um combinado viável.','Mudança combinada e explícita, preservando a possibilidade de voltar.'],
            ['Fechar','Mostrar uma escolha ou dizer como prefere jogar novamente.','Registrar fatos educacionais estritamente necessários, se houver autorização, e manter anotação clínica no instrumento próprio.']
        ])+
        '<h3>Conferência do jogo e da experiência</h3>'+bullets([
            'As duas pessoas conseguem jogar; a vez não fica presa em um participante.',
            'O sinal corresponde à regra e funciona em todos os caminhos previstos.',
            'Mudar personagens e símbolos não exige refazer a regra nem invalida a atividade.',
            'O jogo aceita pausa e reinício de partida preservando as escolhas e a construção.',
            'O profissional consegue usar a variante com menos montagem sem precisar construir a infraestrutura.',
            'O acompanhamento distingue “regra construída e testada” de “como ocorreu a participação na partida”.',
            'A versão doméstica só é publicada com guia específico para o responsável e adequação conferida.'
        ])+
        note('<strong>O ganho adicional proposto.</strong> A criança participa da criação do jogo que será usado no atendimento: escolhe, constrói ou adapta e pode conversar sobre suas próprias regras. O profissional mantém a decisão sobre como essa etapa e as partidas se relacionam ao trabalho que realiza.'))

    add(GUIDE,'mediador','Guias de mediação','O material do adulto torna a atividade utilizável.','Uma ficha da criança e um guia do mediador descrevem a mesma experiência, com linguagem e informações adequadas a cada papel.',
        table(['Parte do guia','Professor','Profissional / versão doméstica'],[
            ['Preparação','Conteúdo da turma, recorte curricular, equipamentos, agrupamento e repertório.','Objetivo combinado, participantes, apoios, tempo e adequação da atividade. Guia doméstico usa linguagem de responsável.'],
            ['O que vem pronto','O que é infraestrutura e o que pode ser explorado no encontro.','Quanto da construção pode ser feito em conjunto e quais escolhas ficam com a criança.'],
            ['O que observar','Relação entre construção e conteúdo, explicações e aplicações em outro caso.','Participação na criação e na partida, apoios utilizados e escolhas, sem instrumento diagnóstico automático.'],
            ['Perguntas possíveis','“Como chegou ao total?”, “O que muda se...?”, “Como pode conferir?”.','“Qual sinal ajuda?”, “O que combinamos?”, “Quer tentar outro caminho ou usar uma pista?”.'],
            ['Dificuldades previsíveis','Erros de conteúdo separados de dúvidas de ferramenta.','Dificuldade da montagem separada da experiência com o jogo. Possibilidade de reduzir ou interromper.'],
            ['Variantes','Mais apoio e mais autonomia, mantendo o objetivo principal.','Construção menor, partida mais curta, outro modo de comunicar ou atividade equivalente.'],
            ['Fechamento','Projeto, explicação e próxima atividade; avaliação pedagógica do professor quando prevista.','Conversa sobre a experiência e revisão do combinado. O profissional define seu registro próprio.']
        ])+
        '<p>Guias do profissional e respostas institucionais ficam restritos aos papéis autorizados. O aluno não recebe instruções internas sobre o que o adulto deve observar. Materiais do professor podem conter exemplos de correção; gabaritos e instrumentos reservados não entram no arquivo público da criança. A família conhece o objetivo e o recorte de compartilhamento, em linguagem acessível.</p>')

    add(GUIDE,'registro','Acompanhamento e conclusão','Construção, partida e leitura humana são registros distintos.','Concluir uma regra e vivenciar o jogo são partes relacionadas, com evidências diferentes.',
        table(['Registro','Responsável pela leitura','O que pode afirmar'],[
            ['Projeto e contribuição','Sistema registra versão e resultados dos testes; adulto acompanha quando previsto.','O que a criança construiu ou adaptou e quais comportamentos do projeto foram conferidos.'],
            ['Conteúdo escolar','Verificações objetivas e explicação ou aplicação acompanhadas pelo professor.','A relação trabalhada e os casos realizados. Acertar uma configuração não comprova todo o conteúdo curricular.'],
            ['Partida realizada','Registro simples da atividade; participação pode ser confirmada pelo mediador quando for parte do plano.','Que o jogo foi usado e como a atividade foi organizada. Não inferir estado emocional a partir de tempo ou erros.'],
            ['Explicação ou escolha','Resposta por fala no encontro, apontamento, desenho, texto ou alternativa acessível.','Uma decisão ou observação mostrada pela criança, sem exigir gravação de voz ou vídeo.'],
            ['Observação do adulto','Opcional, curta e educacional no contexto da atribuição.','Fatos relevantes e apoios utilizados. Diagnósticos e anotações clínicas permanecem nos registros próprios do profissional.'],
            ['Prática no Mapa','Fatos marcados com as habilidades pertinentes, com origem e período.','Oportunidade e realização de prática; não nota de traço pessoal nem quantidade de habilidade adquirida.']
        ])+
        '<h3>Estados de participação</h3><p>Disponível, atribuída, em construção, pronta para jogar, em fechamento e concluída. “Em pausa” pode coexistir com qualquer etapa iniciada. “Precisa de apoio” é sinal de acompanhamento, não reprovação. A conclusão reúne a contribuição prevista, os testes aplicáveis e o fechamento ou alternativa acessível. Quando a vivência mediada é essencial ao objetivo, o profissional confirma sua realização; a regra funcionar sozinha não encerra essa parte.</p><p>Não exigir publicação em mural. A referência de conclusão guarda atividade, revisão, projeto e critérios daquele momento. Repetir uma atividade gera uma nova tentativa identificada quando a criança ou adulto escolhe refazê-la; reabrir ou salvar não duplica conclusão. Na primeira versão das bibliotecas, não há XP, moedas, ranking ou promoção automática por essas conclusões. O reconhecimento é a criação, o relato e o registro da atividade.</p>')

    add(GUIDE,'fluxo-adulto','Atribuição e plano','Da busca à atividade que chega à criança.','O produto precisa distinguir catálogo, seleção, atribuição e registro. Um vínculo institucional não autoriza ver toda a produção pessoal.',
        steps([
            ('Buscar e experimentar','Adulto filtra biblioteca, assunto ou situação, segmento, repertório, formato, duração, quantidade de participantes e apoio. Pode abrir o jogo de referência e o guia no modo de preparação, sem gerar progresso de aluno.'),
            ('Conferir a ficha','Visualizar objetivo, pronto, parte da criança, materiais, tempo, acessibilidade, licença e critérios. Mostrar se a atividade está incluída e se há variante adequada aos destinatários.'),
            ('Selecionar destinatários','Professor escolhe turma, grupo ou aluno; profissional escolhe criança ou grupo autorizado. O resumo mostra quantos precisam de apoio e alternativas, sem expor dados de outro espaço.'),
            ('Organizar','Escolher versão de apoio, início, encontros, prazo escolar quando cabível e o fechamento esperado. Plano institucional permite incluir curso-base e partidas, com ritmo e revisão.'),
            ('Publicar a atribuição','Confirmar destinatários e condições antes de enviar. Criança vê título, origem, propósito, próximo passo e prazo ou ritmo; família vê o combinado correspondente.'),
            ('Acompanhar','Separar contribuição no projeto, testes, uso do jogo e fechamento. Oferecer encaminhamento para dificuldades, sem depender de o mediador saber resolver todo o código.'),
            ('Rever ou encerrar','Manter resultados anteriores. Mudança de objetivo ou conteúdo produz nova revisão da atribuição ou uma nova atividade; não alterar silenciosamente o combinado já realizado.')
        ])+
        '<p>Atividade já feita aparece como tal, com data e revisão. O adulto pode reconhecer o trabalho anterior para a parte técnica, propor uma variação ou atribuir nova vivência mediada. Uma sessão de jogo com outro objetivo não é automaticamente dada como realizada porque a criança concluiu a construção em casa. Em duas instituições, o projeto pessoal pode ser reutilizado por escolha autorizada, mas recados, observações e dados do outro vínculo não são transferidos.</p>')

    add(GUIDE,'funcional','Comportamentos exigidos','Diretrizes que a implementação precisa cumprir.','Contrato de experiência e informação. Não prescreve uma arquitetura nem declara funções já disponíveis.',
        table(['Área','Comportamento obrigatório','Como demonstrar antes de liberar'],[
            ['Catálogo e coleções','Uma fonte de atividade, versões identificadas e vínculos com coleções e variantes.','Mesmo item não se duplica ao mudar biblioteca, contexto ou nome de coleção.'],
            ['Projeto inicial','Cópia própria por criança e tentativa; referência de autoria separada e protegida.','Duas crianças modificam suas cópias sem afetar o modelo nem o trabalho uma da outra.'],
            ['Pronto e editável','Fronteira visível, com os elementos que podem ser alterados e como recuperar o ponto inicial.','A criança pode desfazer e restaurar com confirmação, sem perder a versão anterior inadvertidamente.'],
            ['Recursos do projeto','Acesso aos comandos e materiais necessários só dentro do escopo contratado.','Atividade funciona para a vaga escolar sem conceder ferramenta livre ou conteúdo de outra licença.'],
            ['Atribuição','Repertório, variante, destinatários, contexto e licença conferidos no momento da entrega.','Responsável não recebe cobrança; aluno sem repertório recebe alternativa ou orientação viável.'],
            ['Conferência','Critérios por comportamento e conteúdo. Apoio completo disponível e retorno específico ao erro plausível.','Solução diferente e correta passa; cenário sem executar não é registrado como erro da criança.'],
            ['Retomada','Projeto, etapa e referência de teste preservados na saída e no retorno.','Retomar em aparelho autorizado sem recomeçar a atividade inteira.'],
            ['Computador compartilhado','Próximo aluno não vê arquivos, recados ou projeto anterior. Trabalho pendente tem tratamento de salvamento reservado.','Troca real de aluno em sequência, com e sem conexão.'],
            ['Versões','Atribuição e conclusão apontam para revisão e critérios conhecidos.','Correção editorial não apaga conclusão nem modifica relatório emitido sem identificação da mudança.'],
            ['Materiais e exportação','Criação pessoal exportável quando o formato permitir; conteúdo reservado do adulto separado.','Arquivo da criança contém seus materiais necessários, sem observações do profissional nem dados de colegas.'],
            ['Privacidade','Leitura limitada à atividade e aos destinatários do contexto autorizado.','Professor ou profissional não abre registro de outro espaço, mesmo com o mesmo aluno.'],
            ['Fim de licença','Explicar o fim, permitir fechamento quando previsto e preservar consulta/exportação no prazo.','Não apagar o trabalho nem criar compra automática para continuar.']
        ])+
        '<p>O catálogo de exemplos em JSON acompanha esta entrega como referência de conteúdo. Ele não é um esquema de banco nem uma API pronta. A implementação deve mapear esses conceitos aos contratos reais do projeto e manter as aulas existentes compatíveis. Recursos não disponíveis precisam ser implementados e conferidos antes de a atividade que depende deles ser publicada.</p>')

    demo_data = json.dumps(EXEMPLOS,ensure_ascii=False).replace('</','<\\/')
    demo_html = '''<div class="calculator"><h3>Experimente a seleção de uma atividade</h3><p>Esta é uma demonstração da proposta. Não cria tarefa, não registra aluno e não envia informações.</p><div class="form-grid"><div class="field"><label for="demo-library">Biblioteca de exemplo</label><select id="demo-library"><option value="escolar">Escolar</option><option value="institucional">Autonomia e Convivência</option></select></div><div class="field"><label for="demo-activity">Atividade de exemplo</label><select id="demo-activity"></select></div><div class="field"><label for="demo-support">Organização ilustrativa</label><select id="demo-support"><option value="apoio">Construção com mais apoio</option><option value="autonomia">Construção com mais autonomia</option></select></div></div></div><div class="demo" aria-live="polite" aria-atomic="true"><span class="tag" id="demo-context">Exemplo de atribuição</span><h3 id="demo-title">Selecione uma atividade</h3><p id="demo-goal"></p><div class="grid two"><article class="card soft"><h4>O que vem pronto</h4><p id="demo-ready"></p></article><article class="card soft"><h4>O que a criança faz</h4><p id="demo-child"></p></article><article class="card"><h4>Como joga depois</h4><p id="demo-play"></p></article><article class="card"><h4>Como o adulto acompanha</h4><p id="demo-adult"></p></article></div><div class="note"><strong>Apoios e variantes previstos</strong><p id="demo-help"></p></div><p class="quiet" id="demo-status"></p></div><script type="application/json" id="demo-catalog">'''+demo_data+'''</script><script>(()=>{const data=JSON.parse(document.getElementById('demo-catalog').textContent);const library=document.getElementById('demo-library'),activity=document.getElementById('demo-activity'),support=document.getElementById('demo-support');function fill(){activity.replaceChildren();data.filter(e=>e.biblioteca===library.value).forEach(e=>{const option=document.createElement('option');option.value=e.id;option.textContent=e.titulo;activity.append(option)});show()}function text(id,value){document.getElementById(id).textContent=value}function show(){const e=data.find(e=>e.id===activity.value);if(!e)return;text('demo-context',library.value==='escolar'?'Exemplo: tarefa do professor para turma ou grupo':'Exemplo: plano e partida definidos pelo profissional');text('demo-title',e.titulo);text('demo-goal','Objetivo: '+e.foco+'.');text('demo-ready',e.pronto);text('demo-child',e.crianca);text('demo-play',e.jogar);text('demo-adult',e.mediacao);text('demo-help',e.apoio);text('demo-status','Formato: '+e.formato+'. Organização: '+support.options[support.selectedIndex].textContent+'. Tempo de referência: '+e.tempo+'. As variantes e durações precisam de ensaio antes da publicação.')}library.addEventListener('change',fill);activity.addEventListener('change',show);support.addEventListener('change',show);fill()})();</script>'''
    insert_before(GUIDE,'funcional','demonstracao','Exemplo interativo','Veja o que cada adulto realmente seleciona.','Troque a biblioteca e a atividade para comparar pronto, construção, partida e acompanhamento. Os exemplos continuam sendo propostas de autoria.',demo_html)

    add(GUIDE,'producao','Processo de produção','Do objetivo ao pacote pronto para usar.','A equipe produz, testa e revisa a experiência inteira, incluindo o tempo do adulto.',
        table(['Etapa','Entrega','Responsável e passagem'],[
            ['Briefing','Ficha com objetivo, público, contexto, autoria, escopo e coleção.','Produto e responsável pedagógico; objetivo e fronteira de autoria aprovados.'],
            ['Revisão do conteúdo','Recorte curricular e referências ou adequação de uso no atendimento; requisitos da mediação.','Docente da área ou profissional habilitado para o contexto; sem associação diagnóstica automática.'],
            ['Protótipo jogável','Projeto inicial, solução de referência, variante com apoio e partida completa.','Autoria de atividades; regra, materiais e reinício funcionam no recorte.'],
            ['Materiais','Instrução, ajuda completa, fala e recursos visuais quando necessários, guia do mediador e versão doméstica se oferecida.','Autoria e revisão editorial; uma ideia por parte e gestos coerentes com a ferramenta.'],
            ['Conferência funcional','Solução correta, equivalente, erros plausíveis, variação, retomada, licença e isolamento.','Qualidade e implementação; resultados registrados, não apenas verificação da presença de arquivos.'],
            ['Ensaio de compreensão','Aplicação com iniciantes do público e com o mediador que usará o guia. Medir construção, partidas e apoio.','Pedagogia/profissional; ajustar o material que exigir explicação não prevista.'],
            ['Ajuste e repetição focal','Correção dos pontos observados e novo ensaio da parte alterada.','Responsável pela atividade; conferir impacto nos demais materiais.'],
            ['Pacote e liberação','Versão, créditos de artes, critérios, instrução, guias e licenças coerentes.','Responsável de produto e revisor do conteúdo; só então publicado e atribuível.']
        ])+
        '<p>Estados editoriais: rascunho, em revisão de conteúdo, protótipo, em ensaio, aprovado, publicado e retirado. Uma atividade aprovada editorialmente ainda não é publicada. Se faltar aula gravada, guia, recurso ou adequação prometidos, ela não compõe a oferta disponível.</p><h3>Reaproveitar sem diluir o objetivo</h3><p>Começar com seis famílias de mecânicas: agrupar/contar; encaixar/ordenar; comparar/selecionar; ação/alternância; caminho/decisão; movimento/simulação. Reaproveitar cenário, componentes e operações comuns. Cada atividade ainda precisa de objetivo, conteúdo, autoria e conferência próprios. Uma troca de capa não gera outra atividade contabilizada comercialmente.</p><p>Conteúdo, roteiro, projeto, ajuda e materiais derivados usam a mesma revisão. Seguir as diretrizes pedagógicas locais sobre descoberta guiada, instrução completa e ensaio com iniciantes. Não é necessário gravar um novo vídeo quando uma instrução curta e uma referência existente atendem ao objetivo; a escolha deve ser testada.</p>')

    add(GUIDE,'aceite','Critérios de aceite','A equipe consegue dizer por que a atividade está pronta.','O responsável por cada critério registra a revisão e a evidência. Item não atendido impede a publicação correspondente.',
        table(['Critério','Evidência mínima'],[
            ['Objetivo e autoria','Uma ação central da criança ligada ao foco; infraestrutura pronta descrita.'],
            ['Conteúdo correto','Revisão por responsável da área; correspondência curricular validada quando anunciada.'],
            ['Instrução suficiente','Iniciante consegue seguir a atividade e encontrar ajuda, sem passos improvisados pelo autor.'],
            ['Tempo viável','Ensaio inclui preparação, construção, teste, partida e fechamento, com ajuste da estimativa.'],
            ['Jogo utilizável','Partida completa funciona e admite a contribuição prevista, com reinício e variação.'],
            ['Conferência justa','Casos corretos e alternativos aceitos; erros plausíveis recebem retorno pertinente; falha de execução é identificada.'],
            ['Mediação aplicável','Professor ou profissional usa o guia e sabe como ajustar, pedir apoio e encerrar.'],
            ['Acessibilidade declarada','Modos de controle, comunicação e apoio prometidos foram conferidos no público e aparelho correspondentes.'],
            ['Licença coerente','Aluno acessa o incluído; família não compra o mesmo obrigatório; materiais de adultos não vazam.'],
            ['Continuidade','Salvar, sair, retomar, desfazer e exportar funcionam nas condições previstas.'],
            ['Comunicação verdadeira','Título, página, duração, oferta e registro descrevem a mesma atividade; protótipo não é anunciado como publicado.']
        ])+
        '<p>Plano inicial de qualificação, como decisão de produção: para cada atividade, ao menos um revisor de conteúdo e um mediador diferente do autor; ensaiar as variantes com iniciantes do recorte correspondente e registrar a quantidade efetiva. Como ponto de partida operacional, três aplicações individuais e uma aplicação no contexto previsto podem revelar falhas de clareza; essa quantidade não comprova eficácia geral e deve crescer se houver padrões de dificuldade ou variedade de públicos não cobertos.</p>')

    add(GUIDE,'implantacao','Sequência de implantação','Primeiro poucas atividades completas. Depois um acervo.','As bibliotecas acrescentam trabalho editorial e funcional ao plano em andamento. O lote de “conjuntos de aulas” deixa de ser suficiente por si só.',
        steps([
            ('Firmar a ficha e o contrato da atividade','Concluir definições de catálogo, projeto, autoria, atribuição, mediação, licença e histórico antes de produzir em volume.'),
            ('Escolher três protótipos de cada biblioteca','Escolar: Grupos que multiplicam, Oficina das sílabas e Pizzaria das frações. Institucional: Minha vez sua vez, A ponte que se refaz e O plano do resgate. Confirmar adequação com quem aplicará.'),
            ('Entregar um percurso completo de uso','Preparação do adulto, atribuição, construção da criança, partida, fechamento, relato, retomada e encerramento de acesso.'),
            ('Ensaiar com uma escola e uma instituição','Observar compreensão, tempo, mediação, carga de montagem e funcionamento. Ajustar o que a equipe precisou improvisar.'),
            ('Completar a primeira coleção','Seis atividades prontas por biblioteca, com escopo e variantes informados. Os demais exemplos entram depois da revisão correspondente.'),
            ('Qualificar contratação e escala','Conferir custo de produção e atendimento, preços e direitos. Só vender coleção fechada com as seis atividades publicadas; pacotes institucionais iniciais informam exatamente o acervo contratado.')
        ])+
        '<h3>Integração com os lotes existentes</h3><p>O plano atual prevê conjuntos de aulas e tarefas no lote 18, área de instituições no 19, turmas no 24 e tarefas no 25. Esta revisão acrescenta uma unidade editorial própria, projetos preparados, variantes, guia de mediação, atribuições que aceitam atividades e licenças de coleção. O planejamento da implementação precisa incorporar essas entregas antes de considerar a nova oferta pronta. Este documento não altera o controle dos lotes nem declara tarefas implementadas.</p><p>A composição anual de referência pode manter 32 encontros: 16 da Jornada, 8 de atividades escolares, 4 de revisão e conteúdos digitais complementares, 2 de apresentação e 2 de diagnóstico/síntese. Isso é um arranjo para planejamento, ajustável pelo segmento. As bibliotecas não passam a cobrir sozinhas toda a BNCC nem eliminam a produção de conteúdos digitais ainda necessários.</p>')

    add(GUIDE,'excecoes','Casos e exceções','Regras para os caminhos que fogem do exemplo.','Usar esses casos para revisar o produto e preparar o atendimento.',
        table(['Situação','Direção'],[
            ['A criança prefere só jogar naquele encontro','Profissional decide como reorganizar a sessão. A construção pode ficar para outro momento; o sistema não registra autoria que não ocorreu.'],
            ['Montagem se torna longa demais','Escolher variante com mais pronto, dividir encontros ou reduzir o escopo. Preservar o tempo necessário à experiência com o jogo.'],
            ['A personalização é a parte relevante','Registrar as escolhas e a adaptação, sem declarar regra programada quando a criança usou a regra pronta.'],
            ['O projeto já foi feito em casa','Reconhecer a construção anterior quando apropriado e atribuir nova partida, explicação ou variação no contexto da escola/instituição.'],
            ['A criança ainda não concluiu o Faísca','Conferir repertório mínimo e variante; não bloquear pelo posto inteiro sem necessidade expressa.'],
            ['A regra funciona e o conteúdo está incorreto','Retorno sobre o conteúdo e encaminhamento ao professor. Uma execução correta de um gabarito errado não conclui o objetivo curricular.'],
            ['A criança precisa de um apoio permanente','Conservar o apoio no projeto e na avaliação. Não exigir retirada só para elevar dificuldade.'],
            ['Duas pessoas constroem juntas','Identificar contribuições por escolhas, ações ou explicações, sem presumir que só quem usou o aparelho participou.'],
            ['A atividade pede dado pessoal','Usar exemplos fictícios. Não pedir nomes de pacientes, diagnóstico, foto, rotina identificável ou dados de colegas para personalizar o jogo.'],
            ['Uma atividade é retirada por erro','Impedir novas atribuições, informar os adultos afetados e oferecer correção/alternativa. Preservar versões e histórico; tratar impacto da entrega contratada.'],
            ['O vínculo termina no meio','Sem novas atribuições após a saída; fechamento das iniciadas por 30 dias. O profissional deixa de acessar ao encerrar o vínculo, sem manter leitura pela janela da criança.'],
            ['A família tem a coleção avulsa','Prazo independente e materiais domésticos autorizados. A escola/clínica só vê o que foi atribuído no seu contexto, com vínculo válido.']
        ]))

    add(GUIDE,'fontes','Referências e escopo','Uma base de decisão, com exemplos identificados.','A direção das bibliotecas vem da conversa com a usuária; os detalhes são especificações propostas para a produção posterior.',
        '<ul class="sources"><li><strong>Direção do produto:</strong> Jornada como base, catálogo ampliável de bibliotecas adicionais, criança construindo o jogo inteiro quando simples ou completando regras e personalizações de um jogo preparado.</li><li><strong>Projeto:</strong> regras e plano de Famílias e Escolas, Jornada do Criador, diretrizes pedagógicas e descoberta guiada do repositório. Reaproveitar os contratos existentes depois de conferir compatibilidade; conteúdo planejado não é conteúdo publicado.</li><li><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4784508/" target="_blank" rel="noopener">Kafai e Burke: Constructionist Gaming</a>. Fundamentação sobre aprender criando jogos; não demonstra resultados individuais destes protótipos.</li><li><a href="https://doi.org/10.1002/tea.21918" target="_blank" rel="noopener">Puttick e colegas: aprendizagem durante a criação de jogos em Ciências</a>. Estudo exploratório de uma experiência curricular; não é validação das coleções do Sistema Zero.</li></ul>'+
        '<p>Os exemplos não são protocolos clínicos nem um catálogo já disponível. Adequação curricular, uso profissional, tempos e apoios passam pelos revisores e ensaios definidos neste guia. A oferta comercial só inclui o que completar esse processo.</p>'+
        '<p><a class="button" href="01-manual-interno.html#bibliotecas">Voltar à proposta e às regras de contratação</a></p>')

    append_body(INTERNAL,'ofertas',note('<strong>Bibliotecas complementares.</strong> A escola recebe o pacote escolar do segmento contratado; a instituição parceira recebe o pacote de Autonomia e Convivência previsto no termo, para as crianças vinculadas. Comunidade e Essencial não incluem automaticamente as coleções sem esse vínculo. A licença de coleção é uma compra opcional própria, não uma segunda assinatura familiar. A seção “Pacotes e direitos” detalha cobertura, preço de referência, prazo e continuidade.'))
    append_body(INTERNAL,'ofertas','<p>Os cursos e atividades exigidos para cumprir os postos continuam incluídos na oferta da Jornada correspondente. Nenhum requisito obrigatório é deslocado para uma coleção paga adicional. A inclusão das novas coleções respeita os direitos e o escopo já contratados pelos assinantes atuais.</p>')
    append_body(INTERNAL,'contratacao',table(['Caso com biblioteca','Regra'],[
        ['Irmão de aluno ou criança atendida','O vínculo de um filho não abre a biblioteca institucional aos irmãos. Cada criança precisa de vínculo próprio ou licença avulsa que a cubra.'],
        ['Plano completo e vínculo ativo','A criança usa as atividades institucionais sem comprar coleção. O plano completo mantém seus benefícios e não altera o recorte do acompanhamento.'],
        ['Dois vínculos na mesma biblioteca','Acesso ao mesmo conteúdo não duplica compra nem cria progresso compartilhado entre instituições. Atribuições, partidas e observações continuam separadas.'],
        ['Mais de uma licença avulsa da coleção','Cada licença cobre até dois perfis distintos, escolhidos pelo responsável. Não cobrar outra licença para um perfil já coberto, salvo compra expressa para período futuro.'],
        ['Compra avulsa sem plano base','A coleção inclui familiarização e recursos dentro das atividades por 12 meses. Não concede cursos da Jornada nem uso livre das ferramentas.']
    ]))
    append_body(INTERNAL,'ciclo-financeiro','<h3>Cancelamento de coleção avulsa</h3><p>Uma coleção é um pagamento único de 12 meses, sem renovação automática. Arrependimento e devolução proporcional seguem a política dos períodos antecipados. O início do prazo e os perfis cobertos aparecem antes do pagamento; a confirmação não cria outra assinatura. Trocar o plano principal não encerra a coleção válida e não exige recomprá-la.</p>')
    append_body(INTERNAL,'escolas-operacao','<h3>Como as bibliotecas entram no calendário</h3><p>O professor combina formação de base e aplicação curricular. Uma distribuição de referência dos 32 encontros é: 16 da Jornada, 8 da Biblioteca Escolar, 4 de revisão e conteúdos digitais complementares, 2 de apresentação e 2 de diagnóstico/síntese. Ajustar por segmento e conteúdo pronto. Na biblioteca, o aluno pode completar um mecanismo de tabuada, adaptar palavras de um desafio de sílabas ou construir uma pequena simulação; não precisa terminar um jogo completo a cada encontro.</p><p>A atribuição mostra objetivo curricular, contribuição da criança, duração, pré-requisitos e variante. Quem já construiu pode receber nova aplicação ou explicação. Uma atividade realizada na terapia não aparece para a escola como vínculo clínico; somente o trabalho que a família escolher reutilizar e o recorte da atribuição escolar podem ser considerados.</p>')
    append_body(INTERNAL,'implantacao','<h3>Ensaiar a biblioteca no tempo da formação</h3><p>As duas horas de preparação incluem conhecer um jogo preparado e sua fronteira de autoria; o ensaio de uma hora inclui atribuir, construir uma parte, jogar e encontrar ajuda; o planejamento de uma hora define a combinação de Jornada e biblioteca. Usar uma atividade real do pacote contratado. Se a equipe precisar de formação além desse escopo, ajustar a oferta antes de prometer implantação, sem acrescentar trabalho informal ilimitado.</p>')
    replace_in(INTERNAL,'instituicoes-operacao',
        'O profissional recebe fatos de realização e pode perguntar à família sobre o processo.',
        'O profissional pode integrar os jogos ao atendimento que já realiza e acrescentar a construção pela criança. Recebe os registros da criação e combina como conduzir e acompanhar as partidas.')
    append_body(INTERNAL,'instituicoes-operacao','<h3>Construir e jogar no atendimento</h3><p>A atividade pode começar com um minijogo simples para a criança montar, ou com um jogo preparado para completar poucas regras, escolher conteúdo e personalizar elementos. Isso permite que o profissional preserve o tempo que precisa para as partidas e a interação. Se a montagem não for adequada naquele encontro, ele pode usar uma variante com mais apoio ou reorganizar a construção para outro momento, sem registrar uma autoria que não ocorreu.</p><p>Exemplo de plano: curso de entrada da Jornada conforme o ponto da criança; “Minha vez, sua vez” com construção assistida; partidas compartilhadas em dois encontros; revisão do sinal de vez e do combinado com a família. Frequência e foco são definidos pelo profissional, sem prescrição clínica automática da plataforma.</p>')
    append_body(INTERNAL,'visibilidade','<h3>Recorte das atividades da biblioteca</h3><p>O adulto acompanha os projetos, testes, explicações e partidas ligados às próprias atribuições. Comprar uma coleção para casa não autoriza a instituição a ver todo o seu uso. O responsável pode escolher compartilhar uma criação pertinente, mantendo recados e observações de outros espaços fora da cópia. O guia profissional e os gabaritos reservados são materiais do adulto, não arquivos exportados junto do projeto da criança.</p>')
    append_body(INTERNAL,'economia','<h3>Custo específico das bibliotecas</h3><p>Apurar por atividade e por coleção: pesquisa de conteúdo, autoria, componentes, projeto inicial, variantes, guia, mídia, revisão especializada, ensaios e manutenção. Reaproveitar mecânicas reduz repetição de trabalho, mas cada atividade ainda precisa de conteúdo e verificação próprios. Separar receita nova de coleção avulsa do acesso institucional já incluído. O preço de referência de R$ 97 por coleção é hipótese; só liberar a venda depois de conferir seis atividades prontas, capacidade e contribuição.</p>')
    append_body(INTERNAL,'pilotos','<h3>Passagem específica das bibliotecas</h3><p>Começar com três atividades escolares e três institucionais completas. Observar se a construção cabe no encontro, se o conteúdo ou a situação de jogo aparece na participação e se o adulto consegue conduzir usando o guia. Registrar o tempo dedicado à montagem, às partidas e aos apoios. Antes de vender uma coleção avulsa de seis atividades, produzir e qualificar as seis, incluindo a variante doméstica quando prometida. A liberação da oferta passa a exigir também os comportamentos e critérios do guia de produção.</p>')
    append_body(INTERNAL,'fontes','<h3>Documentos desta revisão</h3><p>O <a href="05-diretrizes-bibliotecas.html">guia de produção das bibliotecas</a> detalha definições, ficha de autoria, 12 exemplos, duas fichas desenvolvidas, mediação, licenças, atribuições, revisão e critérios de aceite. O arquivo <a href="catalogo-exemplos-bibliotecas.json">catalogo-exemplos-bibliotecas.json</a> mantém os exemplos de concepção em formato estruturado. Eles não representam conteúdo publicado.</p>')

    # Famílias: novas coleções são opcionais; as atividades institucionais incluídas não geram segunda compra.
    insert_before(FAMILY,'planos','bibliotecas','Bibliotecas adicionais','Pequenas criações para explorar outros assuntos.','Além dos projetos da Jornada, bibliotecas complementares oferecem atividades de construção e jogo.',
        grid([
            card('Conteúdos escolares','<p>Seu filho pode completar uma máquina de multiplicação, preparar um desafio de sílabas ou montar uma representação de frações. Ele constrói uma parte, testa, joga e conversa sobre o conteúdo.</p>','school'),
            card('Autonomia e convivência','<p>Jogos para construir e usar com um adulto: alternar turnos, planejar um caminho, adaptar uma tentativa ou cooperar. Na instituição, o profissional organiza a experiência conforme o acompanhamento.</p>','institution')
        ])+
        '<p>Um jogo simples pode ser construído inteiro. Em um jogo mais complexo, cenário e estrutura vêm preparados para seu filho completar regras, escolher conteúdo ou personalizar o que faz sentido para a atividade. O apoio varia com a experiência e o objetivo.</p>'+
        note('<strong>O que está incluído.</strong> Atividades do pacote contratado pela escola ou instituição chegam às crianças vinculadas sem uma nova compra da família. Para usar outras coleções ou ter uma licença independente, existe contratação opcional à parte.')+
        '<p>A Jornada continua sendo a formação principal. Cada atividade complementar indica o que seu filho precisa conhecer e quais apoios oferece; não existe uma exigência geral de concluir um posto inteiro antes de experimentar uma atividade.</p>')
    append_body(FAMILY,'planos','<h3>Coleções opcionais das bibliotecas</h3><p>Modelo de oferta proposto: seis atividades por coleção, 12 meses de acesso e até duas crianças escolhidas, em pagamento único, sem renovação automática. <strong>Referência desta proposta: R$ 97 por coleção.</strong> O valor e os itens publicados são confirmados na oferta formal. A assinatura base não inclui automaticamente essas coleções.</p><p>Uma coleção avulsa mantém seu prazo próprio mesmo se a assinatura terminar, com os recursos necessários dentro das atividades. A compra não abre o uso livre das ferramentas. Para mais de duas crianças, outra licença cobre até dois perfis adicionais. Se seu filho já recebe a coleção pela escola ou instituição, a equipe informa antes de qualquer nova compra.</p><p class="quiet">O simulador desta página calcula apenas o plano base e seus perfis extras. Coleções opcionais e oficinas ao vivo têm contratação e pagamento separados.</p>')
    append_body(FAMILY,'conexoes','<h3>A escola e a instituição escolhem atividades próprias</h3><p>O professor pode combinar cursos da Jornada com atividades curtas sobre o conteúdo da turma. O profissional pode propor um minijogo para construir ou adaptar e depois utilizá-lo no atendimento. Você vê a origem, o objetivo e o combinado. O vínculo de um filho não abre automaticamente a biblioteca institucional aos irmãos.</p>')
    append_body(FAMILY,'continuidade','<h3>Bibliotecas e saída da instituição</h3><p>Atividades institucionais já iniciadas têm até 30 dias para fechamento após o fim do vínculo, sem abrir novos itens. O profissional deixa de acompanhar ao encerrar o vínculo. Uma coleção comprada pela família continua até sua própria data final. A devolução integral dos primeiros sete dias e a devolução proporcional dos dias futuros depois disso também se aplicam às coleções.</p>')
    append_body(FAMILY,'duvidas',faq([
        ('Meu filho precisa criar o jogo inteiro?','Depende da atividade. Pode construir um minijogo simples, completar uma parte relevante ou adaptar um jogo preparado. A ficha explica o que vem pronto e as escolhas que ele fará.'),
        ('A Comunidade já inclui todas as bibliotecas?','A assinatura mantém a Jornada e os benefícios do plano. As bibliotecas complementares são recebidas pelo vínculo escolar ou institucional correspondente ou por compra opcional de coleção. O acesso incluído em uma tarefa não exige compra adicional.'),
        ('Uma coleção avulsa exige manter a assinatura?','Ela tem licença própria de 12 meses, com recursos dentro das atividades e familiarização prevista. Encerrar o plano base não apaga a coleção válida nem libera ferramentas livres.'),
        ('Uma atividade de convivência substitui o acompanhamento profissional?','As coleções domésticas trazem atividades adequadas ao responsável. Na instituição, o profissional define o uso dos jogos e a mediação no trabalho que realiza. O guia profissional e os objetivos do atendimento pertencem a esse contexto.')
    ]))

    # Instituições: construção integrada ao uso de jogos no atendimento, com flexibilidade de montagem.
    replace_in(INSTITUTION,'proposta',
        'O profissional escolhe as atividades com a família. A criança cria jogos, pratica habilidades e deixa exemplos concretos do processo.',
        'O profissional pode usar jogos em seu atendimento e acrescentar a construção pela criança: criar um jogo simples, completar regras ou adaptar um jogo preparado antes das partidas.')
    insert_before(INSTITUTION,'plano','biblioteca','A biblioteca da instituição','A criança participa da criação do jogo que vai usar.','A Biblioteca de Autonomia e Convivência reúne jogos com diferentes níveis de montagem e orientações ao profissional.',
        grid([
            card('Construir um jogo simples','<p>Montar um pequeno caminho, organizar ações ou criar uma regra curta. Artes e partes de apoio já podem estar preparadas.</p>','create'),
            card('Completar um jogo','<p>Receber cenário e estrutura e construir uma parte significativa, como a troca da vez ou a reação a uma escolha.</p>','steps'),
            card('Adaptar e personalizar','<p>Escolher conteúdo, sinais, regras e apoios de um jogo mais elaborado, conforme o objetivo combinado e o momento da criança.</p>','plan')
        ],'three')+
        '<p>O profissional mantém a decisão sobre como integrar a atividade ao atendimento. A construção pode ser breve, compartilhada ou realizada em outro momento, preservando o tempo para as partidas e a interação. O guia distingue o que foi preparado da contribuição da criança.</p>')
    insert_before(INSTITUTION,'contratar','exemplos','Exemplos de atividades','Uma criação curta pode abrir várias formas de participar.','Exemplos de direção das primeiras atividades propostas; o acervo disponível é identificado na contratação.',
        table(['Jogo','O que a criança constrói ou adapta','Como usar depois'],[
            ['Minha vez, sua vez','Sinais de cada participante e a regra de alternar a vez.','Jogar com adulto ou colega, experimentar os sinais e conversar sobre o combinado.'],
            ['A ponte que se refaz','Um percurso curto e um sinal que ajude a conferir a travessia.','Testar uma tentativa, ajustar com apoio e experimentar de novo.'],
            ['O plano do resgate','Poucos passos e sua ordem para cumprir uma meta.','Executar o plano, comparar o que aconteceu e escolher uma mudança.'],
            ['Outro caminho para chegar','Uma condição e um apoio para um percurso alternativo.','Experimentar duas situações combinadas com o profissional.'],
            ['Jardim em dupla','Papéis e uma regra que usa duas contribuições.','Construir e jogar juntos, trocar funções e rever um combinado.'],
            ['Pistas que eu escolho','Pares de cartas, quantidade e uma regra de pista.','Jogar e comparar apoios, ajustando o desafio com o adulto.']
        ])+
        '<p>O registro descreve a criação e o que foi realizado na atividade. A leitura da experiência da criança é do profissional. A plataforma não converte o resultado da partida em nota clínica de espera, frustração, memória ou atenção.</p>')
    append_body(INSTITUTION,'plano','<h3>Jornada e jogos no mesmo plano</h3><p>Um plano pode combinar um curso de entrada da Jornada, uma atividade da biblioteca e partidas ao longo dos encontros. Exemplo: construir o “Minha vez, sua vez” com apoio, jogar com o profissional e rever o sinal de vez no encontro seguinte. O profissional define frequência, duração e finalidade; o produto mostra os pré-requisitos e as variantes disponíveis.</p>')
    append_body(INSTITUTION,'contratar',note('<strong>Biblioteca incluída na parceria.</strong> Os dois modelos incluem o pacote institucional descrito no termo, para as crianças vinculadas. A família não precisa comprar a mesma coleção para realizar o plano. Outros filhos e outras coleções dependem de vínculo próprio ou licença avulsa. Os preços-base desta proposta permanecem como referência e o escopo pronto é confirmado antes da contratação.'))
    append_body(INSTITUTION,'implantacao','<p>O ensaio usa um jogo real da biblioteca: profissional conhece o que vem pronto, constrói ou adapta a parte da criança e realiza uma partida. A formação cobre como selecionar a variante e como registrar criação e vivência separadamente.</p>')
    append_body(INSTITUTION,'duvidas',faq([
        ('Precisa trocar os jogos que já usamos no atendimento?','A proposta acrescenta a etapa de criação às possibilidades de uso de jogos. O profissional escolhe se e como esse recurso participa do trabalho que já realiza. Não exige substituir todo o material do atendimento.'),
        ('E se o jogo for complexo para construir inteiro?','Cenário, controles e mecânica podem vir preparados. A criança completa regras ou adapta conteúdo, apoios e personalizações previstos na atividade. A montagem precisa caber no momento e no objetivo.'),
        ('A criança pode chegar com o jogo já construído?','Sim. O profissional pode aproveitar a criação e organizar partidas, uma variação ou uma conversa no seu contexto. Concluir a construção em casa não registra automaticamente a vivência do atendimento.'),
        ('O pacote abre para os irmãos?','O acesso da parceria acompanha as crianças efetivamente vinculadas. Um plano familiar com dois perfis não concede o pacote institucional ao irmão sem vínculo. A família pode escolher uma coleção avulsa quando disponível.')
    ]))

    # Escolas: conteúdo curricular próprio, com uma contribuição central e escolhas viáveis.
    replace_in(SCHOOL,'programa',
        'Aulas, atividades e ferramentas se conectam à formação do professor mediador e ao acompanhamento da turma.',
        'A Jornada forma o criador. A Biblioteca Escolar oferece atividades para construir pequenas experiências ligadas aos conteúdos da turma, com orientação ao professor.')
    insert_before(SCHOOL,'habilidades','biblioteca','A Biblioteca Escolar','O conteúdo da turma vira uma pequena construção.','O professor encontra atividades por assunto, segmento, tempo, repertório e apoio disponível.',
        grid([
            card('Multiplicação','<p>Completar a regra de uma máquina que organiza objetos em grupos iguais e representa o total.</p>','split'),
            card('Sílabas','<p>Preparar um desafio com palavras e peças revisadas, organizar sílabas e escolher como oferecer uma pista.</p>','steps'),
            card('Fenômenos e modelos','<p>Construir uma parte de uma cena de queda e comparar como a velocidade muda no modelo estudado.</p>','test')
        ],'three')+
        '<p>Um minijogo simples pode ser construído inteiro. Para algo mais elaborado, cenário, controles e infraestrutura vêm preparados e o aluno completa ou adapta a parte relacionada ao objetivo. Depois ele testa, joga e explica ou mostra uma escolha.</p>'+
        note('<strong>O conteúdo participa da construção.</strong> A atividade de multiplicação precisa envolver grupos e quantidades; a de sílabas envolve segmentar e recompor palavras. O recorte e sua relação curricular são conferidos antes de fazer parte do pacote contratado.'))
    insert_before(SCHOOL,'aula','selecao','O que o professor seleciona','Uma atividade com objetivo, tempo e apoios claros.','Cursos da Jornada e atividades da biblioteca podem compor o planejamento da mesma turma.',
        steps([
            ('Escolher o conteúdo','Buscar uma atividade publicada pelo assunto que a turma trabalha e conhecer o minijogo de referência.'),
            ('Conferir a contribuição','Ver o que vem pronto, o que o aluno constrói ou adapta, quais conhecimentos usa e como joga depois.'),
            ('Ajustar a turma','Selecionar destinatários, versão de apoio, encontros, início e prazo quando necessário. A atividade informa alternativas para ritmos diferentes.'),
            ('Acompanhar o processo','Observar construção, testes, jogo e uma aplicação ou explicação. O registro distingue cada parte.'),
            ('Retomar e variar','Quem já fez pode explicar, adaptar ou resolver outro caso. A Jornada continua com seu percurso próprio.')
        ])+
        '<p>Uma atividade complementar não exige concluir um posto inteiro como regra geral. Quando um conceito for necessário, a atividade oferece familiarização, uma variante com apoio ou indica a aula-base correspondente. A meta de avançar um posto precisa considerar o tempo real de cada grupo.</p>')
    append_body(SCHOOL,'curriculo','<h3>Como combinar a Jornada e a biblioteca</h3><p>Uma organização possível dos 32 encontros reserva 16 para a Jornada, 8 para atividades da Biblioteca Escolar, 4 para revisão e temas digitais complementares, 2 para apresentação e 2 para diagnóstico e síntese. A distribuição é ajustada ao segmento, ao calendário e aos conteúdos contratados. As atividades curtas acrescentam aplicações curriculares; a cobertura completa depende do percurso definido com a coordenação.</p>')
    append_body(SCHOOL,'investimento','<h3>O pacote escolar está incluído</h3><p>Na grade, os valores incluem o pacote da Biblioteca Escolar correspondente ao segmento e ao acervo descritos no contrato. No contraturno, o termo identifica as atividades incluídas para a turma. A família não precisa comprar uma coleção adicional para uma atividade atribuída e coberta pelo programa. Coleções de outros temas ou acesso independente da família têm oferta própria.</p>')
    append_body(SCHOOL,'duvidas',faq([
        ('O professor vai precisar criar todos esses jogos?','O Sistema Zero prepara e revisa as atividades. O professor conhece o guia, escolhe o conjunto adequado e conduz a turma. A criança constrói ou adapta a parte prevista no projeto preparado.'),
        ('Os jogos escolares são os cursos da Jornada recortados?','As bibliotecas têm atividades próprias, com objetivo curricular e uma pequena criação utilizável. Elementos dos cursos podem ser reaproveitados, desde que a atividade tenha instrução, duração, apoios e fechamento adequados.'),
        ('Podemos trabalhar tabuada antes de a turma concluir o Faísca?','A seleção considera o repertório realmente necessário. A atividade pode ter familiarização e versão com apoio. Não há exigência geral de concluir um posto inteiro para receber uma atividade complementar.'),
        ('Todos os assuntos da BNCC já estarão no pacote?','O contrato identifica o acervo publicado, os segmentos e a cobertura. A proposta começa com poucas atividades qualificadas e amplia a biblioteca; não apresenta todos os exemplos ou todos os conteúdos como já disponíveis.')
    ]))

    return GUIDE
