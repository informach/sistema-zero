"""Decisões de ensino por perfil, aplicadas à fala, à mediação e à avaliação."""
PROFILES={
 'faisca':dict(entrada='Explorar uma coleção ou peça familiar. Observar quantidade, compreensão oral e modo de apontar antes de usar o registro numérico.',modelo='Demonstrar uma ação e deixar o efeito visível. Relacionar a palavra falada ao objeto; não exigir que leia o comando.',participacao='A criança escolhe, monta, aponta ou fala. O adulto pode operar o aparelho enquanto ela toma a decisão.',retirada='Repetir com uma pequena mudança, mantendo o modelo visível se necessário. A ajuda operacional continua disponível.',evidencia='Mostrar a relação e aplicá-la em outro caso pequeno. Não exigir escrita, rapidez, arrasto fino ou explicação formal.'),
 'explorador':dict(entrada='Verificar leitura dos rótulos, contagem e compreensão da ação usada. Demonstrar o gesto de interface separadamente.',modelo='Objeto ou desenho primeiro; explicar cada marca antes do símbolo. Mostrar uma resolução e perguntar o que cada passo representa.',participacao='Completar um passo curto, com plano visível. Oferecer leitura compartilhada, áudio e resposta por fala ou desenho.',retirada='Mudar um dado ou uma condição e convidar a escolher o próximo passo. Retirar pistas matemáticas gradualmente, mantendo apoio de acesso.',evidencia='Resolver um caso novo e mostrar a estratégia. Copiar o exemplo não comprova compreensão nem transferência automática.'),
 'construtor':dict(entrada='Separar compreensão do enunciado, domínio da operação e uso da representação. Ensinar unidades, legenda e referência usadas.',modelo='Conectar desenho, tabela e conta. Apresentar cada condição isolada e depois mostrar como elas atuam juntas.',participacao='Oferecer um registro parcial para completar e um plano curto consultável. Pedir que mostre como um dado aparece no modelo.',retirada='Apresentar outro problema com a mesma relação e retirar uma etapa do modelo. Conservar a consulta às convenções.',evidencia='Relacionar duas condições, conferir e explicar o que mudou no novo caso. Dificuldade de cálculo não é automaticamente dificuldade conceitual.'),
 'inventor':dict(entrada='Pedir uma hipótese em um exemplo concreto. Conferir número, unidade, notação e condições antes de usar uma expressão geral.',modelo='Relacionar caso pequeno, diagrama ou tabela e símbolo. Explicar o que permanece e o que muda em cada registro.',participacao='Registrar previsão e testar uma mudança por vez. Separar resultado observado e interpretação; oferecer modelo de registro.',retirada='Pedir alteração de um exemplo e discussão do limite da hipótese. Oferecer pistas por necessidade, sem pressupor autonomia por idade.',evidencia='Justificativa curta com condições claras e aplicação em outro caso. Vários testes favoráveis não bastam para provar afirmação universal.'),
 'arquiteto':dict(entrada='Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.',modelo='Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.',participacao='Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.',retirada='Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.',evidencia='Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.'),
 'visionario':dict(entrada='Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.',modelo='Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.',participacao='Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.',retirada='Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.',evidencia='Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.'),
 'realizador':dict(entrada='Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.',modelo='Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.',participacao='Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.',retirada='Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.',evidencia='Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.'),
}

MOVES={
 'fracoes':'Marque qual é o todo antes e depois de cada ação.',
 'porcentagem':'Diga a qual quantidade a porcentagem se refere em cada etapa.',
 'proporcao':'Mantenha as grandezas e a unidade identificadas ao comparar a razão.',
 'ciclo':'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
 'decimal':'Relacione cada algarismo ao valor da posição que ocupa.',
 'igualdade':'Mostre o que os dois lados representam e preserve a equivalência.',
 'cubos':'Diferencie cubos, faces e vistas; confira o que pode ficar escondido.',
 'espacial':'Identifique base, altura perpendicular e a grandeza pedida.',
 'area':'Marque a superfície contada e explique a unidade quadrada.',
 'perimetro':'Acompanhe somente o contorno externo; observe bordas compartilhadas.',
 'contagem':'Defina o que distingue dois resultados e organize os casos sem repetição.',
 'combinatoria':'Confira ordem, repetição e restrições antes de escolher uma contagem.',
 'caminhos':'Marque partida, destino e movimentos permitidos antes de contar.',
 'probabilidade':'Defina os resultados possíveis e confira se têm a mesma chance.',
 'condicional':'Atualize o conjunto de possibilidades pela informação recebida.',
 'equacao':'Diga o domínio e substitua a resposta nas condições originais.',
 'sistemas':'Confira o mesmo par de valores nas duas condições.',
 'funcao':'Relacione entrada, saída e domínio antes de interpretar a expressão.',
 'logica':'Confira cada pista sem trocar possível por necessário.',
 'invariante':'Compare uma operação com a propriedade que ela pode preservar.',
 'dados':'Leia categorias, unidade e escala antes de comparar números.',
 'regua':'Use a mesma unidade e observe a diferença entre início e fim.',
 'algoritmos':'Registre o estado a cada ação e respeite a ordem e a parada.',
}

PHASES={
 'explorador':[
 ('Eu mostro uma maneira de começar. Acompanhe as marcas do desenho.', 'Agora a conta precisa combinar com o que aconteceu com as peças.'),
 ('Vamos completar uma parte juntos. Antes de ouvir a resposta, mostre o próximo passo.', 'Compare esse passo com a sua escolha. Mostre o que ele representa.'),
 ('A pergunta mudou. Diga o que ficou igual e escolha onde começar.', 'Volte à pergunta e confira se a resposta fala da quantidade pedida.'),
 ('Use o modelo se precisar. Faça uma previsão e teste sua ideia antes de continuar.', 'Se sua ideia foi diferente, compare as duas com as mesmas peças ou marcas.'),
 ('Tente mostrar sua estratégia neste novo caso. Você pode falar, desenhar ou apontar.', 'Explique o que ajudou a decidir. Depois tente outro caso na biblioteca.'),
 ],
 'construtor':[
 ('Vou mostrar como uma informação do enunciado aparece na representação.', 'Confira a unidade e ligue cada passo à situação.'),
 ('Observe uma condição de cada vez. Depois vamos usá-las juntas.', 'Mostre onde as duas condições foram respeitadas.'),
 ('Complete um registro parcial antes de conferir a resolução.', 'Compare o passo completado e explique a relação usada.'),
 ('Neste caso, escolha uma representação. Faça uma previsão antes da conta.', 'Confira o resultado por outra leitura do modelo ou pela operação inversa.'),
 ('Resolva com uma etapa a menos de apoio. As convenções podem continuar visíveis.', 'Diga o que você precisou retomar e mostre como usaria a ideia em outro caso.'),
 ],
 'inventor':[
 ('Vamos começar por um caso concreto e dar significado a cada símbolo usado.', 'Relacione o resultado ao desenho ou à tabela antes de generalizar.'),
 ('Formule uma previsão para este segundo caso e registre por que a espera.', 'Compare previsão e resultado. Separe o que observou da explicação que propôs.'),
 ('Acompanhe a mesma relação numa representação diferente.', 'Indique o que cada parte do registro representa e onde as duas leituras concordam.'),
 ('Teste uma mudança por vez e observe quais condições continuam necessárias.', 'Um caso favorável pode apoiar uma hipótese, mas sozinho não prova que ela vale sempre.'),
 ('Agora a tarefa pede explicar ou justificar. Prepare um argumento antes de conferir.', 'Confira se o argumento atende a todos os casos declarados. Uma fala ou um esquema pode preparar a escrita.'),
 ],
 'arquiteto':[
 ('Declare as condições e confira os fundamentos usados neste exemplo.', 'Separe leitura da notação, cálculo e relação matemática ao revisar.'),
 ('Escolha uma representação e diga o que ela ajuda a enxergar.', 'Compare sua escolha com o método mostrado, usando as mesmas condições.'),
 ('Antes de conferir, procure uma segunda maneira de começar.', 'Explique qual método organiza melhor os dados deste caso e por quê.'),
 ('Considere uma alteração e pergunte se o método continua válido.', 'Procure uma condição necessária ou um contraexemplo permitido, sem depender da aparência.'),
 ('Construa uma justificativa verificável antes de consultar a referência.', 'Revise a conclusão, as hipóteses e os casos excluídos. Métodos diferentes podem produzir argumentos corretos.'),
 ],
 'visionario':[
 ('Explicite domínio, dados e conclusão desejada antes de escolher um método.', 'Identifique quais transformações preservaram as condições do problema.'),
 ('Escolha uma estratégia e justifique por que ela é adequada aos dados.', 'Compare com a resolução e examine o papel de cada hipótese.'),
 ('Procure uma representação alternativa ou uma maneira de conferir o resultado.', 'Compare o alcance dos métodos; uma representação numérica ou gráfica não substitui toda demonstração.'),
 ('Antes de conferir, teste uma fronteira ou uma hipótese que poderia deixar de valer.', 'Registre o limite da conclusão e o que precisaria ser provado para ampliá-la.'),
 ('Prepare uma demonstração ou uma refutação, de acordo com a pergunta.', 'Confira o argumento completo, inclusive domínio e casos especiais, e selecione outro contexto para aplicar a ideia.'),
 ],
 'realizador':[
 ('Comece dizendo o que esta situação pede. Escolha desenho, tabela ou conta para acompanhá-la.', 'Se alguma operação ou palavra for nova, retome-a com o exemplo antes de avançar.'),
 ('Use a representação que ajudar a organizar os dados e registre uma previsão.', 'Compare o raciocínio com o modelo. Apoio de leitura continua disponível.'),
 ('Resolva este caso em etapas e mantenha um registro que permita retomar depois.', 'Confira a unidade e as condições; você pode explicar por fala ou esquema antes da escrita.'),
 ('Observe uma mudança na pergunta e decida quais partes do método permanecem úteis.', 'Diga por que a resposta atende à situação, além de conferir a conta.'),
 ('Prepare uma justificativa para este novo caso, com o apoio necessário.', 'Combine uma retomada em outro contexto e observe se consegue escolher o método. A experiência anterior não dispensa essa verificação.'),
 ],
}

def enrich(c):
    band=c['band']
    if band not in PROFILES:return c
    profile=PROFILES[band]
    c['didaticaDoPerfil']=profile
    for a in c['aulas']:
        a['planoDidatico']=dict(perfil=band,**profile,objetivoDaAula=a['objetivo'],formaDeRegistro='Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.')
        units=a.get('unidades',[])
        for i,u in enumerate(units):
            before,after=PHASES[band][i]
            q=u['exemplo'];move=MOVES.get(q['topic'],'Identifique os dados, a condição e a pergunta antes de decidir.')
            u['mediacao']=dict(antes=before,foco=move,depois=after)
            text=before+' '+move+' '+q['pergunta']+' Pause o vídeo para preparar sua ideia. Quando quiser conferir, continue. '+q['resolucao']+' '+after
            if u.get('segundoExemplo'):
                extra=u['segundoExemplo'];text+=' Compare outro caso: '+extra['pergunta']+' Pause para tentar. Ao continuar, confira: '+extra['resolucao']
            # Aula com fala própria de vídeo (Explorador e Construtor em flat 2D, explorador_video/ e construtor_video/):
            # o exemplo fica só na apostila.
            if a.get('falaDoVideo'):continue
            a['partes'][i+1]['fala']=text
            a['partes'][i+1]['naTela']='Mostrar o enunciado por etapas, usando exatamente estes dados: '+q['pergunta']+' Relacionar cada ação narrada à representação; reservar a solução para a retomada após a pausa. '+move
        if not units and band!='faisca' and not a.get('falaDoVideo'):
            before,after=PHASES[band][1];q=a['verificacao'];move=MOVES.get(q['topic'],'Identifique as condições e a pergunta antes de decidir.')
            a['partes'][1]['fala']=before+' '+move+' '+q['prompt']+' Pause para preparar sua ideia. Depois continue para conferir. '+q['solution']+' '+after+' Quando terminar, clique em Concluir aula.'
    return c
