"""Construtor, módulo 1: aulas 1 a 5 (casas do número, duração, ciclos, frações do resto, balança).

Vozes (revisão de 22/12/2026): a aula 1, clipe 1, abre o curso com a Helena e o Zappy. O Zappy entra ainda na
aula 3, clipe 1 (a pergunta de quem assiste: desenhar todas?) e na aula 4, clipe 2 (“metade de quais?”). No clipe
3 de cada aula, quem erra diz o engano com a própria voz: Debinha (aula 1) e Dedé (aulas 2 a 5).
"""
from . import B, C, D, F, H, V, X, Z, Zp

FIGURINOS = {
    'dede-feira': ('Dedé', 'Camiseta da estrela, avental verde de feirante de brincadeira e boné azul-marinho', '**falta** (o mesmo do Explorador)'),
}

CENARIOS = {
    'campinho': 'Campinho de terra batida com uma trave pequena, arquibancada de madeira e um relógio de ponteiros grande no alto do muro',
    'sala-do-videogame': 'Sofá, televisão com o placar do jogo e tapete; a vista da tela da televisão de frente',
    'patio-da-escola': 'Pátio da escola com o portão aberto, um ônibus de excursão estacionado e um relógio de parede grande sobre a porta',
}

AULAS = {
 # ───────────── Aula 1 · casas do número (jogo: aula_con_casas)
 1: dict(
  objetivo='Dizer quanto vale cada algarismo pela casa em que ele está e formar o maior número com três cartões, explicando por que o maior vai para a centena.',
  clipes=[
   C('O zero guarda o lugar', [H, D, Zp], 'quadra-da-escola', {D: 'dede-escola'},
     ['abertura-do-curso', 'ficha-verde', 'ficha-azul', 'ficha-amarela', 'placar-de-tres-casas', 'numeral-grande', 'analogia-cadeira-do-cinema'],
     'o placar com 406 e a casa das dezenas pulsando, enquanto quem assiste mostra com a mão quantas fichas azuis a equipe ganhou', [
    # A abertura do curso (STORYBOARD-EDISVG.md, "A abertura do curso"): a Helena se apresenta, o Zappy fala uma
    # frase, as três coisas do curso em desenho, como as aulas funcionam e "Vamos começar?". Nada de resposta.
    F('w', 'Oi, eu sou a Helena, e este é o curso Construindo soluções matemáticas: aqui a gente resolve problemas como quem monta um brinquedo de encaixe, peça por peça.', 'medio', 'Fundo claro do curso; Helena de frente, com o título “Construindo soluções matemáticas” ao lado dela; embaixo do título, peças de encaixe se juntam uma a uma.', 'h:apresentar/curiosa', 'título', 'abrir o curso', 'aparecer', 'abertura'),
    Z('Posso construir junto com vocês, peça por peça?', 'medio', 'O Zappy entra voando, aceso, e pousa em cima das peças de encaixe, ao lado do título.', 'h:repouso/curiosa', 'título', 'apresentar o parceiro'),
    F('p', 'Pode, Zappy! A gente vai descobrir o número escondido numa balança, contar caminhos sem esquecer nenhum e explicar por que uma resposta está certa.', 'medio', 'Três desenhos aparecem um de cada vez, quando nomeados: uma balança de dois pratos com uma caixinha fechada e um ponto de interrogação; um mapinha de ruas com dois caminhos coloridos; um balão de fala com um visto.', 'h:apontar-d/atencao z:pensando', 'título', 'contar o que vai fazer', 'aparecer', 'abertura'),
    F('e', 'Primeiro a gente assiste, e depois é você quem brinca no Faça você.', 'medio', 'Os três desenhos ficam pequenos em fila; ao lado, um vídeo e, depois dele, a tela do Faça você.', 'h:apresentar/satisfeita z:saudacao', 'título', 'contar como a aula funciona', 'aparecer', 'abertura'),
    F('c', 'Vamos começar?', 'conjunto', 'A abertura sai da tela; entra a quadra da escola.', 'h:apresentar/curiosa', 'nada', 'passar à história', 'troca-estado', 'abertura', transicao='iris'),
    F('w', 'Na gincana da escola, cada tarefa vale fichas: a verde vale cem pontos, a azul vale dez e a amarela vale um.', 'conjunto', 'Quadra da escola; Dedé de uniforme segura um pote de fichas. À direita, uma ficha verde, uma azul e uma amarela, grandes, com 100, 10 e 1 embaixo, aparecendo quando nomeadas. Helena à esquerda.', 'h:apresentar/curiosa d:repouso', 'fichas', 'situar', 'aparecer', 'cena'),
    F('e', 'A equipe do Dedé ganhou quatro fichas verdes, nenhuma azul e seis amarelas.', 'detalhe', 'As fichas caem na mesa em três montes: quatro verdes, um lugar vazio no meio e seis amarelas.', '', 'montes', 'apresentar os dados', 'aparecer', 'montes'),
    F('c', 'O placar da quadra tem três casas: centenas, dezenas e unidades. Que número o Dedé escreve no placar?', 'conjunto', 'O placar eletrônico com três casas vazias e os nomes centena, dezena e unidade embaixo; os montes parados na mesa.', 'h:escuta/curiosa d:pensar', 'tudo', 'prever', alvo='placar', pausa=3, ancora='Que número o Dedé escreve no placar?'),
    F('n', 'Quatro fichas verdes são quatrocentos pontos, por isso o quatro vai na casa das centenas. Seis amarelas são seis pontos, e o seis vai na casa das unidades.', 'detalhe', 'O 4 sai do monte verde e acende na casa da esquerda; o 6 sai do monte amarelo e acende na casa da direita; a casa do meio continua vazia.', '', 'fichas', 'contar junto', 'mover', 'placar'),
    F('c', 'E a casa do meio, que não tem nenhuma ficha azul?', 'conjunto', 'A casa do meio pulsa, vazia.', 'h:escuta/curiosa d:pensar', 'tudo', 'prever', 'lugar-vazio', 'casa-das-dezenas', pausa=3),
    F('p', 'Ela recebe um zero. O zero diz que não tem dezena nenhuma e guarda o lugar, para o quatro continuar valendo quatrocentos: quatrocentos e seis.', 'detalhe', 'Um 0 grande entra na casa do meio; o placar mostra 406.', '', 'casas', 'nomear a ideia', 'troca-estado', 'placar'),
    F('e', 'Sem o zero, o placar mostraria quarenta e seis, um número bem menor, porque o quatro passaria a contar dezenas.', 'comparacao', 'Lado a lado, na mesma escala: 406 sobre quatro fichas verdes e seis amarelas; 46 sobre quatro fichas azuis e seis amarelas, bem mais baixo.', '', 'os dois números', 'comparar', 'comparar', 'dois-numeros'),
    F('e', 'O zero é como uma poltrona vazia na fila do cinema: ninguém está sentado nela, mas, se você tirar a poltrona, quem estava depois dela muda de lugar.', 'proximo', 'Desenho de 2 a 3 s no mesmo traço: uma fila de três poltronas de cinema com um balde de pipoca nas duas das pontas e a do meio vazia; a vazia some e a da direita escorrega para o lado.', 'h:repouso/satisfeita', 'nada da cena principal', 'analogia', 'analogia', 'quadro-analogia', transicao='corte'),
    F('u', 'Mostre com a mão quantas fichas azuis a equipe ganhou.', 'conjunto', 'Volta ao placar com 406; a casa das dezenas pulsa.', 'h:escuta/atencao d:repouso', 'tudo', 'passar a vez', 'contorno', 'casa-das-dezenas', pausa=3, transicao='corte'),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('O cartão maior na casa que vale mais', [H, D, B], 'sala-mesa', {D: 'dede-casa', B: 'debinha-casa'},
     ['carta-de-numero', 'folha-de-lista', 'casa-tracejada', 'placa', 'barra', 'cubinho', 'cartao-do-plano', 'cartao-do-jogo'],
     'três casas vazias e os cartões 3, 0 e 4 fora delas, com o cartão do plano ao lado: a pergunta fica com quem assiste', [
    F('w', 'O Dedé e a Debinha estão jogando cartas: cada um monta um número de três algarismos, e ganha quem fizer o maior.', 'conjunto', 'Dedé e Debinha sentados à mesa, um de cada lado; três cartas viradas para cima entre eles. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:sentado', 'mesa', 'situar', 'aparecer', 'cena'),
    F('e', 'As cartas da rodada são dois, sete e cinco.', 'detalhe', 'Três cartas grandes: 2, 7 e 5.', '', 'cartas', 'apresentar as cartas', 'aparecer', 'cartas'),
    F('e', 'O Dedé resolveu testar todas as ordens e foi fazendo uma lista, até completar seis números.', 'detalhe', 'Uma lista cresce linha a linha numa folha ao lado do Dedé: 257, 275, 527, 572, 725 e 752.', '', 'cartas', 'mostrar a estratégia 1', 'aparecer', 'lista'),
    F('e', 'A Debinha nem fez lista: pôs o sete na primeira casa, o cinco na segunda e o dois na última. Setecentos e cinquenta e dois.', 'comparacao', 'Lado a lado: a lista do Dedé, com 752 no fim, e três casas tracejadas da Debinha recebendo 7, 5 e 2, uma de cada vez.', '', 'lista', 'mostrar a estratégia 2', 'mover', 'casas-da-debinha'),
    F('c', 'Os dois chegaram ao mesmo número. Por que a Debinha pôde ter certeza sem testar tudo?', 'comparacao', 'Nada se mexe.', '', 'tudo', 'comparar estratégias', alvo='casas-da-debinha', pausa=3, ancora='Por que a Debinha pôde ter certeza sem testar tudo?'),
    F('e', 'Porque a casa da esquerda é a das centenas, e uma centena vale mais do que tudo o que cabe nas outras duas casas.', 'detalhe', 'A casa das centenas ganha contorno; embaixo do 7 aparecem sete placas de cem, e embaixo do 5 e do 2, barras e cubinhos que ocupam bem menos espaço.', '', 'as outras casas', 'nomear a ideia', 'contorno', 'casa-das-centenas'),
    F('p', 'Então o maior cartão vai para a casa que vale mais, o seguinte para a dezena, e o menor fica na unidade. As duas estratégias funcionam, mas a da Debinha é mais rápida.', 'conjunto', 'Volta à mesa: Debinha comemora e Dedé olha a lista comprida com cara de surpresa.', 'h:apresentar/satisfeita b:comemorar d:surpresa', 'cartas', 'comparar estratégias', 'nenhum', 'cena'),
    F('u', 'Agora é a sua vez de montar o maior número. O plano tem três passos: primeiro, o maior na centena; depois, a dezena; e, por fim, ler o número.', 'medio', 'Fusão para o palco do jogo da aula 1; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Maior na centena”, “Depois a dezena”, “Ler o número”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'As cartas são zero, três e quatro.', 'conjunto', 'Visual do jogo: três casas vazias e os cartões 3, 0 e 4 fora delas, aparecendo quando nomeados.', 'h:apontar-d/atencao', 'casas vazias', 'apresentar o caso', 'aparecer', 'casas-e-cartoes'),
    F('c', 'Qual é o maior número que dá para formar com elas?', 'conjunto', 'Nenhum cartão entra nas casas.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'casas-vazias', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
   C('Olho no engano: somar os algarismos', [H, D, B], 'sala-do-videogame', {D: 'dede-casa', B: 'debinha-casa'},
     ['televisao', 'placar-do-videogame', 'controle-de-videogame', 'balao-de-pensamento', 'placa', 'numeral-grande'],
     'os dois placares, 199 e 405, com as casas alinhadas, enquanto quem assiste explica em voz alta', [
    F('w', 'No videogame, a Debinha fez cento e noventa e nove pontos, e o Dedé fez quatrocentos e cinco.', 'conjunto', 'Sala com o sofá e a televisão; Debinha e Dedé de controle na mão; na tela, dois placares: 199 e 405. Helena à esquerda.', 'h:apresentar/curiosa b:sentado d:sentado', 'placares', 'situar', 'aparecer', 'cena'),
    F('t', 'A Debinha somou os algarismos de cada número: um mais nove mais nove dá dezenove, e quatro mais zero mais cinco dá nove.', 'conjunto', 'Dois balões de pensamento sobre a Debinha: 1 + 9 + 9 = 19 e 4 + 0 + 5 = 9.', 'b:pensar d:repouso', 'placares', 'mostrar o engano', 'aparecer', 'baloes'),
    V('b', 'Dezenove é mais que nove, então eu ganhei!', 'conjunto', 'Debinha fala e levanta os braços, com os dois balões ainda sobre ela; nada mais se mexe.', 'd:surpresa', 'placares', 'mostrar o engano'),
    F('c', 'A Debinha ganhou mesmo?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa b:repouso d:pensar', 'tudo', 'prever', alvo='cena', pausa=3),
    F('r', 'Não ganhou. Somar os algarismos esquece que cada um vale pela casa em que está. O quatro de quatrocentos e cinco vale quatrocentos, e o um de cento e noventa e nove vale só cem.', 'detalhe', 'Os dois números um embaixo do outro, casas alinhadas; o 4 e o 1 ganham contorno, com quatro placas de cem embaixo do 4 e uma placa embaixo do 1.', '', 'algarismos', 'explicar o engano', 'contorno', 'casa-das-centenas'),
    F('e', 'Por isso, para comparar números, comece pela casa da esquerda: quem tem mais centenas já é o maior, e as outras casas nem precisam entrar na conta.', 'detalhe', 'Uma seta compara as centenas, 4 e 1; as dezenas e as unidades ficam apagadas.', '', 'as outras casas', 'nomear a ideia', 'comparar', 'centenas'),
    F('p', 'Então quem ganhou foi o Dedé.', 'conjunto', 'Os balões da Debinha somem; ela sorri e cumprimenta o Dedé.', 'h:apresentar/satisfeita b:surpresa d:comemorar', 'placares', 'mostrar o resultado', 'troca-estado', 'baloes'),
    F('u', 'Explique em voz alta, como se fosse para a Debinha, por que quatrocentos e cinco é maior, mesmo com a soma dos algarismos menor.', 'medio', 'A cena parada nos dois placares.', 'h:escuta/atencao b:repouso', 'tudo', 'passar a vez', alvo='placares', pausa=3),
    X('u', 'Quando terminar, clique em Concluir aula.'),
   ]),
  ]),

 # ───────────── Aula 2 · quanto dura (jogo: aula_con_duracao)
 2: dict(
  objetivo='Calcular quanto tempo passa entre dois horários andando até a hora cheia, lembrando que uma hora tem sessenta minutos.',
  clipes=[
   C('Primeiro até a hora cheia', [H, D], 'campinho', {D: 'dede-futebol'},
     ['relogio-de-ponteiros', 'linha-do-tempo', 'trecho-da-linha', 'bola', 'numeral-grande', 'analogia-troco-da-padaria'],
     'a linha do tempo com os três trechos pulsando, um de cada vez, enquanto quem assiste mostra os pulos com o dedo no ar', [
    F('w', 'O treino de futebol do Dedé começa às duas e quarenta da tarde e termina às quatro e quinze.', 'conjunto', 'Campinho; Dedé de uniforme de futebol com a bola no pé; o relógio de ponteiros do muro mostra 2h40. Helena à esquerda.', 'h:apresentar/curiosa d:repouso', 'campinho', 'situar', 'aparecer', 'cena'),
    F('c', 'Quanto tempo dura o treino?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:pensar', 'tudo', 'prever', alvo='relogio', pausa=3),
    F('e', 'Contar minuto por minuto ia cansar. O jeito esperto é andar primeiro até a hora cheia.', 'detalhe', 'Uma linha do tempo horizontal aparece embaixo, com as marcas 2h40, 3h, 4h e 4h15, sem nenhum trecho aceso.', '', 'relógio', 'mostrar a estratégia', 'aparecer', 'linha-do-tempo'),
    F('n', 'Das duas e quarenta até as três, faltam vinte minutos.', 'detalhe', 'O trecho de 2h40 até 3h acende com 20 min em cima; no relógio, o ponteiro grande anda até o 12.', '', 'linha', 'contar junto', 'trajeto', 'trecho-1'),
    F('n', 'Das três até as quatro, passa uma hora inteira, que tem sessenta minutos.', 'detalhe', 'O trecho de 3h até 4h acende com 60 min em cima.', '', 'trechos acesos', 'contar junto', 'trajeto', 'trecho-2'),
    F('n', 'E das quatro até as quatro e quinze, mais quinze minutos.', 'detalhe', 'O trecho de 4h até 4h15 acende com 15 min em cima.', '', 'trechos acesos', 'contar junto', 'trajeto', 'trecho-3'),
    F('c', 'Agora junte os três trechos. Quantos minutos dura o treino?', 'detalhe', 'Os três trechos acesos, com 20, 60 e 15, parados.', '', 'tudo', 'prever', alvo='linha-do-tempo', pausa=3, ancora='Quantos minutos dura o treino?'),
    F('p', 'Vinte e sessenta são oitenta, e mais quinze, noventa e cinco minutos. Ou seja, uma hora e trinta e cinco minutos de treino.', 'detalhe', 'Um 95 min grande aparece embaixo da linha e, ao lado, 1 h 35 min.', '', 'trechos', 'mostrar o resultado', 'contar', 'total'),
    F('e', 'É como o troco na padaria: a moça do caixa primeiro completa até o valor redondo e só depois junta o resto.', 'proximo', 'Desenho de 2 a 3 s: um balcão de padaria, moedas completando um valor até uma nota redonda e, depois, mais moedas ao lado.', 'h:repouso/satisfeita', 'nada da cena principal', 'analogia', 'analogia', 'quadro-analogia', transicao='corte'),
    F('u', 'Com o dedo no ar, mostre os três pulos: até a hora cheia, a hora inteira e o pedacinho que falta.', 'conjunto', 'Volta à linha do tempo; os três trechos pulsam, um de cada vez, devagar.', 'h:escuta/atencao d:apontar-d', 'tudo', 'passar a vez', 'contorno', 'linha-do-tempo', pausa=3, transicao='corte'),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Dois caminhos, o mesmo tempo', [H, D, B], 'praca', {D: 'dede-casa', B: 'debinha-ciclista'},
     ['bicicleta', 'relogio-de-ponteiros', 'linha-do-tempo', 'trecho-da-linha', 'cartao-do-plano', 'linha-do-tempo-do-jogo', 'bandeira'],
     'a linha do tempo do jogo começando às 8h20, com a bandeira nas 10h10 e o cartão do plano ao lado, sem nenhum trecho aceso', [
    F('w', 'A Debinha saiu para andar de bicicleta às quatro e trinta e cinco e voltou às seis e cinco.', 'conjunto', 'Praça; Debinha de capacete ao lado da bicicleta parada e Dedé sentado no banco; dois relógios pequenos no alto: 4h35 e 6h05. Helena à esquerda.', 'h:apresentar/curiosa b:repouso d:sentado', 'praça', 'situar', 'aparecer', 'cena'),
    F('e', 'O Dedé fez como no treino: das quatro e trinta e cinco até as cinco, vinte e cinco minutos; das cinco às seis, sessenta; e mais cinco até as seis e cinco.', 'detalhe', 'Uma linha do tempo com os três trechos do Dedé acendendo: 25, 60 e 5.', '', 'relógios', 'mostrar a estratégia 1', 'trajeto', 'linha-do-dede'),
    F('e', 'A Debinha pensou diferente: das quatro e trinta e cinco às cinco e trinta e cinco passa uma hora inteira, e de lá até as seis e cinco, mais trinta minutos.', 'comparacao', 'Embaixo da linha do Dedé, a linha da Debinha, na mesma escala: um pulo grande de 1 hora e um de 30 min.', '', 'linha do Dedé', 'mostrar a estratégia 2', 'trajeto', 'linha-da-debinha'),
    F('c', 'Os dois caminhos dão o mesmo tempo?', 'comparacao', 'As duas linhas paradas, uma sobre a outra, começando e terminando no mesmo lugar.', '', 'tudo', 'comparar estratégias', alvo='duas-linhas', pausa=3),
    F('p', 'Dão, sim. Vinte e cinco, mais sessenta, mais cinco são noventa minutos, e uma hora mais trinta minutos também são noventa. Então escolha o caminho que deixa a conta mais fácil.', 'comparacao', 'O 90 min aparece no fim das duas linhas, ao mesmo tempo.', '', 'linhas', 'comparar estratégias', 'contar', 'totais'),
    F('e', 'Só não dá para esquecer uma coisa: uma hora tem sessenta minutos. Quando o ponteiro grande dá uma volta inteira, o ponteiro pequeno avança uma hora.', 'proximo', 'Um relógio de ponteiros grande: o ponteiro grande dá uma volta inteira e o pequeno avança de uma marca para a seguinte.', 'h:apresentar/satisfeita', 'linhas', 'nomear a ideia', 'troca-estado', 'relogio'),
    F('u', 'Agora é a sua vez, com uma sessão de cinema. O plano é o mesmo do treino: até a hora cheia, depois as horas inteiras e, por fim, os minutos que faltam.', 'medio', 'Fusão para o palco do jogo da aula 2; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Até a hora cheia”, “Horas inteiras”, “Minutos que faltam”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'A sessão começa às oito e vinte e termina às dez e dez.', 'conjunto', 'Visual do jogo: a linha do tempo começando às 8h20, com a bandeira nas 10h10, sem nenhum trecho aceso.', 'h:apontar-d/atencao', 'linha', 'apresentar o caso', 'aparecer', 'linha-do-jogo'),
    F('c', 'Quanto tempo dura a sessão?', 'conjunto', 'Nenhum trecho acende.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'linha-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
   C('Olho no engano: setenta minutos não cabem numa hora', [H, D], 'patio-da-escola', {D: 'dede-escola'},
     ['onibus', 'relogio-de-ponteiros', 'balao-de-pensamento', 'conta-armada', 'linha-do-tempo', 'trecho-da-linha'],
     'a linha do tempo da excursão com 90 min no fim, enquanto quem assiste explica em voz alta', [
    F('w', 'O ônibus da excursão da escola sai às nove e cinquenta e chega no museu às onze e vinte.', 'conjunto', 'Pátio da escola com o ônibus; Dedé de uniforme e mochila, com uma folha na mão; dois relógios pequenos no alto: 9h50 e 11h20. Helena à esquerda.', 'h:apresentar/curiosa d:repouso', 'ônibus', 'situar', 'aparecer', 'cena'),
    F('t', 'O Dedé fez uma conta de menos com as horas e os minutos, como se fossem números comuns.', 'conjunto', 'Um balão de pensamento sobre o Dedé com a conta armada 11:20 menos 9:50.', 'd:pensar', 'relógios', 'mostrar o engano', 'aparecer', 'balao'),
    V('d', 'Pronto: a viagem dura uma hora e setenta minutos!', 'conjunto', 'Dedé fala, com a folha na mão; no balão aparece o resultado 1 h 70 min; nada mais se mexe.', '', 'relógios', 'mostrar o engano', 'aparecer'),
    F('c', 'O que está estranho nessa resposta?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:repouso', 'tudo', 'prever', alvo='balao', pausa=3),
    F('r', 'Setenta minutos já passam de uma hora, então essa resposta não pode estar certa. A conta de números comuns troca um grupo por dez do outro, mas no relógio uma hora vale sessenta minutos.', 'detalhe', 'O 70 min do balão ganha contorno; ao lado, um relógio mostra o ponteiro grande fechando uma volta em 60 minutos.', '', 'balão', 'explicar o engano', 'contorno', 'balao'),
    F('n', 'Pela linha do tempo fica fácil: das nove e cinquenta às dez, dez minutos; das dez às onze, sessenta; e mais vinte até as onze e vinte. São noventa minutos, uma hora e meia.', 'detalhe', 'A linha do tempo acende os três trechos, 10, 60 e 20; o 90 min aparece no fim.', '', 'trechos acesos', 'contar junto', 'trajeto', 'linha-do-tempo'),
    F('e', 'Então, quando a conta der mais de cinquenta e nove minutos, desconfie e volte para a linha do tempo.', 'medio', 'O balão do Dedé some; ele faz cara de descoberta.', 'h:apresentar/satisfeita d:surpresa', 'linha', 'nomear a ideia', 'troca-estado', 'balao'),
    F('u', 'Explique em voz alta, como se fosse para o Dedé, por que uma hora e setenta minutos não aparece no relógio.', 'medio', 'A cena parada na linha do tempo com 90 min.', 'h:escuta/atencao d:repouso', 'tudo', 'passar a vez', alvo='linha-do-tempo', pausa=3),
    X('u', 'Quando terminar, clique em Concluir aula.'),
   ]),
  ]),

 # ───────────── Aula 3 · a posição no ciclo (jogo: aula_con_ciclo)
 3: dict(
  objetivo='Achar o que fica numa posição distante de uma sequência pulando blocos inteiros e olhando a sobra, inclusive quando não sobra nada.',
  clipes=[
   C('Pular de bloco em bloco', [H, B, Zp], 'quarto-da-debinha', {B: 'debinha-casa'},
     ['micanga', 'fio-da-pulseira', 'arco-de-grupo', 'reta-numerada', 'numeral-grande', 'analogia-roda-da-semana'],
     'a pulseira com o lugar 20 vazio pulsando, enquanto quem assiste diz a cor em voz alta', [
    F('w', 'A Debinha está fazendo uma pulseira de miçangas, sempre na mesma ordem: azul, verde, amarela e rosa.', 'conjunto', 'Quarto da Debinha; ela sentada à escrivaninha enfiando miçangas num fio; as miçangas aparecem na ordem falada. Helena à esquerda.', 'h:apresentar/curiosa b:sentado', 'fio', 'situar', 'aparecer', 'cena'),
    F('c', 'A pulseira vai ter muitas miçangas. De que cor vai ser a miçanga número dezoito?', 'conjunto', 'O fio esticado com oito miçangas e, lá na frente, um lugar vazio com o numeral 18 pulsando.', 'h:escuta/curiosa b:pensar', 'tudo', 'prever', 'lugar-vazio', 'lugar-18', pausa=3, ancora='De que cor vai ser a miçanga número dezoito?'),
    Z('Vou ter que desenhar as dezoito miçangas, uma por uma?', 'conjunto', 'O Zappy aparece no canto do quarto, longe do fio e do lugar vazio, e fala.', 'h:escuta/curiosa b:repouso', 'fio', 'fazer a pergunta de quem assiste'),
    F('e', 'Não precisa, Zappy. Primeiro, ache o bloco que se repete: azul, verde, amarela, rosa. São quatro miçangas.', 'detalhe', 'Um arco envolve as quatro primeiras miçangas.', 'z:pensando', 'miçangas', 'achar o bloco', 'contorno', 'bloco', ancora='Primeiro, ache o bloco que se repete: azul, verde, amarela, rosa.'),
    F('n', 'Agora pule de bloco em bloco, sem desenhar todas: quatro, oito, doze, dezesseis. O dezesseis fecha um bloco, e o bloco seguinte já passaria do dezoito.', 'detalhe', 'Uma reta numerada embaixo do fio; arcos de quatro em quatro acendem no 4, 8, 12 e 16; um arco tracejado até o 20 aparece e some.', '', 'miçangas', 'contar junto', 'contar', 'pulos'),
    F('c', 'Do dezesseis até o dezoito, sobram quantas miçangas?', 'detalhe', 'O trecho do 17 ao 18 pulsa na reta.', '', 'tudo', 'prever', alvo='sobra', pausa=3),
    F('p', 'Sobram duas. E a segunda miçanga de cada bloco é a verde. Então a miçanga dezoito é verde.', 'detalhe', 'Duas miçangas acendem depois do 16, azul e verde; o lugar 18 recebe a verde.', '', 'blocos', 'mostrar o resultado', 'troca-estado', 'lugar-18'),
    F('e', 'É como os dias da semana: a cada sete dias o nome volta, por isso dá para saber o dia de daqui a muito tempo sem olhar o calendário inteiro.', 'proximo', 'Desenho de 2 a 3 s: uma roda com os sete dias da semana dá uma volta inteira e para no mesmo dia.', 'h:repouso/satisfeita', 'nada da cena principal', 'analogia', 'analogia', 'quadro-analogia', transicao='corte'),
    F('u', 'E a miçanga número vinte? Pule de bloco em bloco e diga a cor dela em voz alta.', 'conjunto', 'Volta à pulseira; o lugar 20 vazio pulsa.', 'h:escuta/atencao b:pensar', 'tudo', 'passar a vez', 'lugar-vazio', 'lugar-20', pausa=3, transicao='corte'),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Quando não sobra nada', [H, D, B], 'quarto-da-debinha', {D: 'dede-casa', B: 'debinha-casa'},
     ['micanga', 'fio-da-pulseira', 'arco-de-grupo', 'reta-numerada', 'cartao-do-plano', 'figura-do-jogo'],
     'a fila de estrela, círculo e quadrado do jogo, com a casa 23 vazia e o cartão do plano ao lado, sem nenhum bloco marcado', [
    F('w', 'Lembra da miçanga número vinte da pulseira da Debinha?', 'conjunto', 'A pulseira de volta, com o lugar 20 vazio pulsando; Debinha e Dedé sentados à escrivaninha. Helena à esquerda.', 'h:apresentar/curiosa b:sentado d:sentado', 'pulseira', 'situar', 'aparecer', 'cena'),
    F('e', 'O Dedé contou miçanga por miçanga, nos dedos, até chegar ao vinte, e se perdeu duas vezes no meio.', 'conjunto', 'Dedé conta nos dedos com cara de confuso; numerais pequenos aparecem e somem sobre as miçangas.', 'd:contar-dedos b:repouso', 'pulseira', 'mostrar a estratégia 1', 'contar', 'micangas'),
    F('n', 'A Debinha pulou de bloco em bloco: quatro, oito, doze, dezesseis, vinte. O vinte fecha um bloco certinho, e não sobra nenhuma miçanga.', 'detalhe', 'Na reta, os arcos de quatro acendem até o 20; depois dele, nenhum pedaço.', '', 'miçangas', 'mostrar a estratégia 2', 'contar', 'pulos'),
    F('c', 'Se não sobra nenhuma, a miçanga vinte é a primeira ou a última do bloco?', 'detalhe', 'O último arco pulsa; nada mais se mexe.', '', 'tudo', 'prever', alvo='ultimo-bloco', pausa=3),
    F('p', 'É a última, a rosa, porque o vinte fecha o bloco. Quando não sobra nada, a posição cai no fim do bloco.', 'detalhe', 'O lugar 20 recebe a rosa; a rosa de cada bloco ganha contorno no 4, 8, 12, 16 e 20.', '', 'blocos', 'nomear a ideia', 'troca-estado', 'rosas'),
    F('e', 'E repare: pular blocos foi bem mais rápido e mais seguro do que contar uma por uma.', 'comparacao', 'Lado a lado: os dedos do Dedé com vinte risquinhos e a reta da Debinha com cinco arcos.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez, com estrela, círculo e quadrado. O plano tem três passos: achar o bloco, pular blocos e ver a sobra.', 'medio', 'Fusão para o palco do jogo da aula 3; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Achar o bloco”, “Pular blocos”, “Ver a sobra”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'A fila começa com estrela, círculo, quadrado, estrela, círculo, quadrado, e continua assim até bem longe.', 'conjunto', 'Visual do jogo: nove figuras visíveis na fila, aparecendo no ritmo da fala, e depois de reticências uma casa vazia com o numeral 23.', 'h:apontar-d/atencao', 'fila', 'apresentar o caso', 'aparecer', 'fila-do-jogo'),
    F('c', 'Qual figura fica na posição vinte e três?', 'conjunto', 'A casa 23 vazia pulsando; nenhum bloco marcado.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'casa-23', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
   C('Olho no engano: sobra zero não é o começo', [H, D], 'quarto-do-dede', {D: 'dede-casa'},
     ['livro-azul', 'livro-vermelho', 'livro-verde', 'estante', 'reta-numerada', 'arco-de-grupo', 'balao-de-pensamento'],
     'a estante com o livro 15 verde no fim do último bloco e o 16 azul tracejado, enquanto quem assiste explica em voz alta', [
    F('w', 'O Dedé está arrumando a estante com livros de capa colorida, sempre nesta ordem: azul, vermelho e verde.', 'conjunto', 'Quarto do Dedé; ele põe livros na prateleira, na ordem falada. Helena à esquerda.', 'h:apresentar/curiosa d:apontar-d', 'estante', 'situar', 'aparecer', 'cena'),
    F('n', 'Ele quer saber a cor do livro número quinze e pulou de três em três: três, seis, nove, doze, quinze. Não sobrou nenhum.', 'detalhe', 'Na reta embaixo da estante, arcos de três acendem até o 15.', '', 'livros', 'contar junto', 'contar', 'pulos'),
    V('d', 'Deu certinho, então volta para o começo: é azul!', 'conjunto', 'Dedé fala, com um livro azul na mão; um balão de pensamento sobre ele com o livro azul e o numeral 15; nada mais se mexe.', '', 'estante', 'mostrar o engano', 'aparecer'),
    F('c', 'O livro quinze é mesmo azul?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:repouso', 'tudo', 'prever', alvo='balao', pausa=3),
    F('r', 'Não é. O quinze fecha o quinto bloco, então ele é o último do bloco, e o último é o verde. O azul seria o livro dezesseis, que começa o bloco seguinte.', 'detalhe', 'O 15 fecha o último arco e recebe o livro verde; o 16 aparece tracejado, com um livro azul.', '', 'arcos', 'explicar o engano', 'contorno', 'livro-15'),
    F('e', 'Então, quando não sobra nada, a posição está no fim de um bloco, e não no começo do próximo.', 'medio', 'O balão do Dedé some; ele faz cara de descoberta.', 'h:apresentar/satisfeita d:surpresa', 'estante', 'nomear a ideia', 'troca-estado', 'balao'),
    F('u', 'Explique em voz alta, como se fosse para o Dedé, por que o livro quinze não é azul.', 'medio', 'A cena parada na estante, com o 15 verde e o 16 tracejado.', 'h:escuta/atencao d:repouso', 'tudo', 'passar a vez', alvo='estante', pausa=3),
    X('u', 'Quando terminar, clique em Concluir aula.'),
   ]),
  ]),

 # ───────────── Aula 4 · a barra que se reparte (jogo: aula_con_fracoes)
 4: dict(
  objetivo='Achar uma fração de uma quantidade dizendo qual é o inteiro em cada passo, inclusive quando o que sobrou vira o novo inteiro.',
  clipes=[
   C('Metade de quê?', [H, D, B], 'mesa-da-cozinha', {D: 'dede-casa', B: 'debinha-casa'},
     ['barra-de-chocolate', 'linha-de-corte', 'numeral-grande', 'analogia-copo-e-copinho'],
     'as duas barras inteiras, paradas, enquanto quem assiste mostra com as mãos o tamanho de cada metade', [
    F('w', 'O Dedé e a Debinha ganharam uma barra de chocolate cada um, e cada um comeu metade da sua.', 'conjunto', 'Mesa da cozinha; Dedé com uma barra pequena de 8 quadradinhos e Debinha com uma barra comprida de 18. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:sentado', 'barras', 'situar', 'aparecer', 'cena'),
    F('c', 'Os dois comeram metade. Então os dois comeram a mesma quantidade?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'prever', alvo='barras', pausa=3, ancora='Então os dois comeram a mesma quantidade?'),
    F('n', 'Vamos cortar cada barra em duas partes iguais. Metade da barra do Dedé são quatro quadradinhos, e metade da barra da Debinha são nove.', 'comparacao', 'As duas barras, uma sobre a outra, na mesma escala; uma linha corta cada uma ao meio e uma metade de cada fica cinza, com 4 e 9 embaixo.', '', 'barras', 'contar junto', 'separar-juntar', 'barras'),
    F('p', 'A metade da Debinha é bem maior, porque a barra inteira dela era maior. A fração sempre fala de um inteiro: antes de calcular, pergunte de qual inteiro.', 'comparacao', 'As duas metades lado a lado; o contorno de cada barra inteira pulsa.', '', 'metades', 'nomear a ideia', 'comparar', 'metades'),
    F('e', 'Um terço funciona do mesmo jeito: corte o inteiro em três partes iguais e pegue uma. Um terço da barra da Debinha são seis quadradinhos.', 'detalhe', 'A barra da Debinha, inteira de novo, ganha dois cortes que fazem três partes de 6; uma parte acende.', '', 'barra do Dedé', 'mostrar outra fração', 'separar-juntar', 'terco'),
    F('e', 'É como meio copo: meio copo de um copo grande enche muito mais do que meio copinho de café.', 'proximo', 'Desenho de 2 a 3 s: um copo grande e um copinho de café, os dois pela metade, lado a lado.', 'h:repouso/satisfeita', 'nada da cena principal', 'analogia', 'analogia', 'quadro-analogia', transicao='corte'),
    F('u', 'Com as mãos, mostre o tamanho da metade da barra do Dedé e, depois, o da metade da barra da Debinha.', 'conjunto', 'Volta às duas barras inteiras, paradas, uma sobre a outra.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', 'contorno', 'barras', pausa=3, transicao='corte'),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('O resto vira o novo inteiro', [H, D, B, Zp], 'mesa-da-cozinha', {D: 'dede-cozinha', B: 'debinha-cozinha'},
     ['morango', 'travessa', 'forma-de-bolo', 'liquidificador', 'barra-de-quadradinhos', 'folha-de-contas', 'cartao-do-plano', 'barra-do-jogo'],
     'a barra de 12 peças do jogo inteira, sem nenhum corte, e o cartão do plano ao lado', [
    F('w', 'A Debinha e o Dedé estão fazendo um bolo, e ela tem quinze morangos.', 'conjunto', 'Cozinha; Debinha e Dedé de avental; uma travessa com 15 morangos em três fileiras de 5. Helena à esquerda.', 'h:apresentar/curiosa b:repouso d:repouso', 'travessa', 'situar', 'aparecer', 'cena'),
    F('e', 'Primeiro, ela usa um terço dos morangos no bolo.', 'detalhe', 'Os 15 morangos se separam em três grupos iguais de 5; um grupo vai para a forma do bolo.', '', 'morangos', 'primeiro passo', 'separar-juntar', 'morangos'),
    F('e', 'Depois, ela usa metade do que sobrou para fazer suco.', 'detalhe', 'Os 10 morangos que ficaram na travessa ganham contorno.', '', 'forma do bolo', 'segundo passo', 'contorno', 'resto'),
    Z('Ué, metade de quais morangos?', 'detalhe', 'O Zappy aparece no canto da cozinha, longe da travessa, e fala.', '', 'travessa', 'fazer a pergunta de quem assiste'),
    F('c', 'Boa pergunta, Zappy! Dos quinze do começo ou dos que sobraram?', 'detalhe', 'Nada se mexe; o contorno dos 10 continua.', '', 'tudo', 'prever', alvo='resto', pausa=3, ancora='Dos quinze do começo ou dos que sobraram?'),
    F('p', 'Dos que sobraram. Depois do bolo, o inteiro passou a ser dez morangos, e metade de dez são cinco. Então sobram cinco morangos na travessa.', 'detalhe', 'Os 10 se separam em dois grupos de 5; um grupo vai para o liquidificador e 5 ficam na travessa.', '', 'travessa', 'mostrar o resultado', 'separar-juntar', 'resto'),
    F('e', 'A Debinha registrou desenhando uma barra e pintando cada parte. O Dedé registrou com contas: um terço de quinze, cinco; sobram dez; metade de dez, cinco.', 'comparacao', 'Lado a lado: a barra de 15 quadradinhos da Debinha, com 5 pintados de vermelho e 5 de laranja, e a folha do Dedé com as três linhas de conta.', '', 'registros', 'comparar estratégias', 'comparar', 'registros'),
    F('p', 'Os dois registros funcionam, porque os dois marcam qual é o inteiro em cada passo. O resto vira o novo inteiro.', 'conjunto', 'Volta à cozinha: Debinha mostra a barra pintada e Dedé, a folha; os dois sorriem.', 'h:apresentar/satisfeita b:comemorar d:comemorar', 'registros', 'nomear a ideia', 'nenhum', 'cena'),
    F('u', 'Agora é a sua vez, com uma barra. O plano tem três passos: usar a metade, um terço do resto e contar o que sobra.', 'medio', 'Fusão para o palco do jogo da aula 4; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Usar a metade”, “Terço do resto”, “Contar o que sobra”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'A barra tem doze peças. Primeiro, você usa a metade e, depois, um terço do que restou.', 'conjunto', 'Visual do jogo: a barra de 12 peças inteira, sem nenhum corte.', 'h:apontar-d/atencao', 'barra', 'apresentar o caso', 'aparecer', 'barra-do-jogo'),
    F('c', 'Quantas peças sobram no fim?', 'conjunto', 'Nenhum corte aparece.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'barra-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
   C('Olho no engano: o terço era do resto', [H, D, B], 'quarto-do-dede', {D: 'dede-casa', B: 'debinha-casa'},
     ['figurinha', 'album', 'balao-de-pensamento', 'numeral-grande'],
     'as quinze figurinhas que sobraram em três grupos de cinco, enquanto quem assiste explica em voz alta', [
    F('w', 'O Dedé ganhou trinta figurinhas novas e colou metade no álbum.', 'conjunto', 'Quarto do Dedé; ele à escrivaninha com o álbum aberto e um monte de figurinhas; Debinha em pé ao lado. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:repouso', 'álbum', 'situar', 'aparecer', 'cena'),
    F('t', 'Depois, ele quis dar um terço do que sobrou para a Debinha.', 'conjunto', 'Dedé olha o monte de figurinhas que sobrou; Debinha espera ao lado.', 'd:pensar b:repouso', 'álbum', 'o segundo passo', 'nenhum', 'monte'),
    V('d', 'Um terço de trinta é dez: toma, Debinha!', 'conjunto', 'Dedé fala; um balão de pensamento sobre ele com 30 e uma seta para 10; dez figurinhas se separam do monte.', 'b:repouso', 'álbum', 'mostrar o engano', 'aparecer'),
    F('c', 'O Dedé separou a quantidade certa?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:repouso b:pensar', 'tudo', 'prever', alvo='balao', pausa=3),
    F('r', 'Não separou. Depois de colar metade, sobraram quinze figurinhas, e o terço é desses quinze, não dos trinta do começo.', 'detalhe', 'As 15 figurinhas que sobraram ganham contorno; as 15 coladas ficam cinza no álbum.', '', 'álbum', 'explicar o engano', 'contorno', 'resto'),
    F('n', 'Quinze em três grupos iguais dá cinco em cada. Então ele dá cinco para a Debinha e fica com dez.', 'detalhe', 'As 15 se separam em três grupos de 5; um grupo desliza para o lado da Debinha.', '', 'grupos', 'contar junto', 'separar-juntar', 'grupos'),
    F('e', 'Por isso, a cada passo, pergunte de novo: qual é o inteiro agora?', 'medio', 'O balão do Dedé some; ele faz cara de descoberta e a Debinha sorri.', 'h:apresentar/satisfeita d:surpresa b:comemorar', 'grupos', 'nomear a ideia', 'troca-estado', 'balao'),
    F('u', 'Explique em voz alta, como se fosse para o Dedé, por que o terço não era de trinta.', 'medio', 'A cena parada nos três grupos de cinco.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', alvo='grupos', pausa=3),
    X('u', 'Quando terminar, clique em Concluir aula.'),
   ]),
  ]),

 # ───────────── Aula 5 · a balança (jogo: aula_con_balanca)
 5: dict(
  objetivo='Descobrir o valor de uma peça escondida numa balança tirando o mesmo dos dois lados, repartindo o que sobra e conferindo na balança do começo.',
  clipes=[
   C('Tirar o mesmo dos dois lados', [H, B], 'sala-de-aula', {B: 'debinha-escola'},
     ['balanca-de-pratos', 'latinha', 'pesinho', 'fiel-da-balanca', 'analogia-cabo-de-guerra'],
     'a balança reta com três latinhas contra dezoito pesinhos, enquanto quem assiste pensa no peso de cada latinha', [
    F('w', 'Na feira de ciências da escola, a Debinha montou uma balança de dois pratos.', 'conjunto', 'Sala de aula com mesas da feira de ciências; Debinha de uniforme ao lado de uma balança de pratos reta. Helena à esquerda.', 'h:apresentar/curiosa b:repouso', 'balança', 'situar', 'aparecer', 'cena'),
    F('e', 'Num prato, ela pôs três latinhas iguais e dois pesinhos. No outro, vinte pesinhos. E a balança ficou reta.', 'detalhe', 'Prato da esquerda: 3 latinhas e 2 pesinhos; prato da direita: 20 pesinhos em quatro fileiras de 5; o fiel no meio, reto.', '', 'balança', 'apresentar os dados', 'aparecer', 'pratos'),
    F('c', 'Se ela tirar os dois pesinhos só do prato das latinhas, o que acontece com a balança?', 'detalhe', 'Nada se mexe.', '', 'tudo', 'prever', alvo='pratos', pausa=3),
    F('e', 'Ela entorta: o prato dos vinte pesinhos desce, porque ficou mais pesado que o outro.', 'detalhe', 'Os 2 pesinhos saem da esquerda; a balança inclina para a direita.', '', 'pesinhos', 'mostrar o efeito', 'troca-estado', 'balanca'),
    F('p', 'Mas, se ela tirar dois pesinhos de cada lado, a balança continua reta. Tirar o mesmo dos dois lados mantém o equilíbrio.', 'detalhe', 'Os 2 pesinhos voltam e a balança se endireita; depois saem 2 da esquerda e 2 da direita, juntos, e ela continua reta: 3 latinhas contra 18 pesinhos.', '', 'latinhas', 'nomear a ideia', 'separar-juntar', 'balanca'),
    F('e', 'É como um cabo de guerra empatado: se sai uma pessoa de cada lado, continua empatado.', 'proximo', 'Desenho de 2 a 3 s: dois times de adultos, de camiseta azul e de camiseta laranja, puxando uma corda; sai uma pessoa de cada lado e a fita do meio da corda não se mexe.', 'h:repouso/satisfeita', 'nada da cena principal', 'analogia', 'analogia', 'quadro-analogia', transicao='corte'),
    F('c', 'Agora sobraram três latinhas de um lado e dezoito pesinhos do outro. Quanto pesa cada latinha?', 'conjunto', 'Volta à balança reta: 3 latinhas contra 18 pesinhos, parada.', 'h:escuta/curiosa b:pensar', 'tudo', 'passar a vez', alvo='balanca', pausa=3, transicao='corte', ancora='Quanto pesa cada latinha?'),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Repartir e conferir', [H, D, B], 'sala-de-aula', {D: 'dede-escola', B: 'debinha-escola'},
     ['balanca-de-pratos', 'latinha', 'pesinho', 'quadro-de-chutes', 'cartao-do-plano', 'balanca-do-jogo', 'caixa-do-jogo'],
     'a balança do jogo reta, com duas caixas e duas peças pequenas contra doze, e o cartão do plano ao lado', [
    F('w', 'Lembra das três latinhas da Debinha, que pesam o mesmo que dezoito pesinhos?', 'conjunto', 'A balança reta, 3 latinhas contra 18 pesinhos; Debinha e Dedé ao lado. Helena à esquerda.', 'h:apresentar/curiosa b:repouso d:repouso', 'balança', 'situar', 'aparecer', 'cena'),
    F('e', 'O Dedé foi chutando: se cada latinha pesasse cinco pesinhos, as três pesariam quinze, e isso é pouco. Se pesasse sete, seriam vinte e um, e isso é muito.', 'detalhe', 'Um quadro ao lado do Dedé ganha duas linhas: 5 dá 15, pouco; 7 dá 21, muito.', '', 'balança', 'mostrar a estratégia 1', 'aparecer', 'quadro-de-chutes'),
    F('e', 'A Debinha repartiu: dezoito pesinhos em três grupos iguais dão seis em cada grupo. Então cada latinha pesa seis pesinhos.', 'detalhe', 'Os 18 pesinhos se separam em três grupos de 6, cada grupo embaixo de uma latinha.', '', 'latinhas', 'mostrar a estratégia 2', 'separar-juntar', 'grupos'),
    F('c', 'Como dá para ter certeza de que seis está certo?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:pensar b:repouso', 'tudo', 'prever', alvo='grupos', pausa=3),
    F('p', 'Conferindo na balança do começo: três latinhas de seis são dezoito, e mais os dois pesinhos, vinte. É igual ao outro prato!', 'detalhe', 'Cada latinha vira 6 pesinhos no prato da esquerda; com os 2, são 20 contra 20, e a balança fica reta.', '', 'prato da direita', 'conferir', 'troca-estado', 'balanca'),
    F('e', 'O chute do Dedé também chega lá, mas demora. Repartir é mais rápido, e conferir no começo mostra que a resposta vale.', 'comparacao', 'Lado a lado: o quadro de chutes do Dedé e os três grupos de 6 da Debinha.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez, com caixas. O plano tem três passos: tirar dos dois lados, repartir e conferir.', 'medio', 'Fusão para o palco do jogo da aula 5; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Tirar dos dois lados”, “Repartir”, “Conferir”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'Duas caixas iguais e duas peças pequenas pesam o mesmo que doze peças pequenas.', 'conjunto', 'Visual do jogo: a balança reta com 2 caixas e 2 pequenas à esquerda e 12 pequenas à direita, aparecendo quando nomeadas.', 'h:apontar-d/atencao', 'balança', 'apresentar o caso', 'aparecer', 'balanca-do-jogo'),
    F('c', 'Quanto vale cada caixa?', 'conjunto', 'Nenhuma peça sai dos pratos.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'caixas', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
   C('Olho no engano: tirar de um lado só', [H, D], 'feira', {D: 'dede-feira'},
     ['balanca-de-pratos', 'abobora', 'peso-de-um-quilo', 'balao-de-pensamento'],
     'a balança reta com duas abóboras contra catorze pesos, enquanto quem assiste faz a balança com os braços', [
    F('w', 'Na feira, o Dedé está ajudando a pesar abóboras numa balança de dois pratos.', 'conjunto', 'Banca da feira; Dedé de avental de feirante ao lado da balança. Helena à esquerda.', 'h:apresentar/curiosa d:repouso', 'banca', 'situar', 'aparecer', 'cena'),
    F('e', 'Num prato estão duas abóboras iguais e três pesos de um quilo. No outro, dezessete pesos de um quilo. E a balança está reta.', 'detalhe', 'Prato da esquerda: 2 abóboras e 3 pesos de 1 kg; prato da direita: 17 pesos de 1 kg; o fiel reto.', '', 'balança', 'apresentar os dados', 'aparecer', 'pratos'),
    F('t', 'O Dedé tirou os três pesos só do prato das abóboras.', 'conjunto', 'Os 3 pesos saem da esquerda e a balança inclina para a direita.', 'd:apontar-d', 'balança', 'mostrar o engano', 'troca-estado', 'balanca'),
    V('d', 'Achei: duas abóboras pesam dezessete quilos!', 'conjunto', 'Dedé fala, apontando o prato dos pesos; um balão sobre ele mostra 2 abóboras e 17 kg; nada mais se mexe.', '', 'balança', 'mostrar o engano', 'aparecer'),
    F('c', 'O que o Dedé esqueceu?', 'conjunto', 'Nada se mexe; a balança continua inclinada.', 'h:escuta/curiosa d:repouso', 'tudo', 'prever', alvo='balanca', pausa=3),
    F('r', 'Ele tirou peso de um lado só, e a balança entortou: o que era igual deixou de ser. Para continuar igual, ele precisa tirar três pesos do outro prato também.', 'detalhe', 'Três pesos saem da direita; a balança volta a ficar reta: 2 abóboras contra 14 pesos.', '', 'abóboras', 'explicar o engano', 'separar-juntar', 'balanca'),
    F('n', 'Assim, duas abóboras pesam catorze quilos, e cada uma pesa sete.', 'detalhe', 'Os 14 pesos se separam em dois grupos de 7, um embaixo de cada abóbora.', '', 'balança', 'contar junto', 'separar-juntar', 'grupos'),
    F('e', 'Então, antes de tirar, olhe para os dois pratos: o que sai de um tem que sair do outro.', 'medio', 'O balão do Dedé some; ele faz cara de descoberta.', 'h:apresentar/satisfeita d:surpresa', 'balança', 'nomear a ideia', 'troca-estado', 'balao'),
    F('u', 'Com os braços abertos, faça a balança: tire um peso de uma mão só e mostre para que lado ela entorta.', 'medio', 'A cena parada na balança reta.', 'h:escuta/atencao d:repouso', 'tudo', 'passar a vez', alvo='balanca', pausa=3),
    X('u', 'Quando terminar, clique em Concluir aula.'),
   ]),
  ]),
}
