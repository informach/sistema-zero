"""Módulo 1 do curso para pais e responsáveis: aulas 1 a 4 (fala e folha do storyboard; ver `__init__.py`).

Preparar sem transformar a casa em prova (ler, entender e calcular separados), perguntas em escada que devolvem a
decisão, a tecnologia que mostra a relação e depois sai da mesa, e o erro lido pela causa antes da correção.

A aula 1, clipe 1, abre o curso (STORYBOARD-EDISVG.md, "A abertura do curso"): a Helena se apresenta como professora e
mãe, o Zappy fala uma frase com a própria voz, a Helena responde pelo nome, as três coisas do curso aparecem em desenho,
como a aula funciona e "Vamos começar?".

Problemas de verdade da idade dos filhos (autorais, no estilo das provas): a fila da merenda (Debinha, 3º ano, aula 1),
o caderno e a caneta (Dedé, 7º ano, aula 2), a balança do gato, dos coelhos e dos ratinhos (Debinha, aula 3) e os
números de dois algarismos com soma cinco (Dedé, aula 4).

Vozes: o Zappy na abertura (aula 1, clipe 1) e na objeção da aula 3, clipe 1. A Debinha fala na aula 1, clipe 2 (o
desânimo diante do enunciado) e na aula 3, clipe 2 (a vontade de trocar tudo de novo); o Dedé, na aula 2, clipe 1 (o
atalho que ele pede) e na aula 4, clipe 1 (o rótulo que ele mesmo dá ao erro).
"""
from . import B, C, D, F, H, J, V, X, Z, Zp  # noqa: F401

AULAS = {
 # ───────────── Aula 1 · Preparar sem transformar a casa em uma prova
 1: dict(
  id='preparar-sem-transformar-a-casa-em-uma-prova',
  objetivo='Separar, num problema da idade do seu filho, o que é ler o enunciado, o que é entender a situação e o que é fazer a conta, e registrar o que observou em ações, sem rótulo e sem nota.',
  teoria='Preparar para uma olimpíada não é aplicar provas em casa. O objetivo é ver como a criança pensa diante de um problema novo e escolher por onde começar. Antes de concluir que ela não sabe, separe três coisas: ler o enunciado, entender a situação e fazer a conta. Ler junto, sem dar ênfase às pistas, é um apoio de leitura, não uma ajuda na matemática; a leitura se treina à parte, com textos que ela já resolveu. Registre o que ela fez (desenhou, contou, parou numa palavra), não um rótulo. Um problema por vez, sem nota e sem cronômetro.',
  experiencia='Escolha um problema da idade do seu filho, leia junto sem dar ênfase às pistas e anote, em três linhas separadas, o que observou na leitura, no entendimento e na conta.',
  criterio='Separa leitura, entendimento e conta; descreve ações observadas, sem rótulo e sem nota.',
  clipes=[
   C('Uma pilha de problemas no sábado', [H, J, B, D, Zp], 'sala-da-familia', {H: 'helena-aula', J: 'julio-casa', B: 'debinha-pijama', D: 'dede-pijama'},
     ['abertura-do-curso', 'bilhete-da-escola', 'pilha-de-problemas', 'relogio-de-cozinha', 'tres-etiquetas'],
     'a folha única no centro da mesa e as três etiquetas Ler, Entender e Calcular, nenhuma marcada, enquanto quem assiste pensa em qual trava primeiro na sua casa', [
    F('w', 'Oi, eu sou a Helena. Sou professora de matemática e mãe da Debinha, de oito anos, e do Dedé, de doze.', 'medio', 'Fundo claro do curso; Helena de frente. A Debinha e o Dedé entram ao lado dela quando nomeados, cada um com um cartão discreto de nome e idade.', 'h:apresentar/curiosa', 'Helena', 'apresentar-se', 'aparecer', 'abertura'),
    F('e', 'Este curso é para quando a escola avisa que vai ter olimpíada de matemática, e você quer ajudar em casa.', 'medio', 'Um bilhete da escola aparece ao lado da Helena, com o título “Olimpíada de matemática” e uma data.', 'h:apontar-d/atencao', 'família', 'dizer do que é o curso', 'aparecer', 'abertura'),
    Z('E se eu não souber resolver os problemas deles?', 'medio', 'O Zappy entra voando, aceso, e pousa ao lado do bilhete, longe das crianças.', 'h:repouso/curiosa', 'bilhete', 'fazer a pergunta de quem assiste'),
    F('p', 'Boa pergunta, Zappy! Não precisa. Você vai aprender a perguntar sem dar a resposta, a ler o que um erro conta e a montar uma rotina curta.', 'medio', 'Três desenhos aparecem um de cada vez, quando nomeados: um balão de pergunta; uma folha com um erro circulado e uma lupa; um calendário com dois dias marcados.', 'h:apontar-d/atencao z:pensando', 'bilhete', 'contar o que vai fazer', 'aparecer', 'abertura'),
    F('e', 'Em cada aula, primeiro você assiste a uma cena aqui de casa, e depois decide o que faria em dois casos.', 'medio', 'Os três desenhos ficam pequenos, em fila; ao lado, um vídeo e, depois dele, a tela do Faça você com dois cartões.', 'h:apresentar/satisfeita z:saudacao', 'desenhos', 'contar como a aula funciona', 'aparecer', 'abertura'),
    F('c', 'Vamos começar?', 'conjunto', 'A abertura sai da tela; entra a sala de casa num sábado de manhã.', 'h:apresentar/curiosa', 'nada', 'passar à história', 'troca-estado', 'abertura', transicao='iris'),
    F('w', 'Sábado de manhã, o Júlio imprimiu cinquenta problemas de provas antigas, pôs tudo na mesa e marcou uma hora no relógio.', 'conjunto', 'Sala; o Júlio põe uma pilha alta de folhas na mesa de jantar e um relógio de cozinha ao lado; a Debinha e o Dedé chegam de pijama.', 'h:apresentar/curiosa j:apontar-d b:surpresa d:repouso', 'mesa', 'situar', 'aparecer', 'pilha-de-problemas'),
    F('t', 'No terceiro problema, a Debinha começou a chorar. O Dedé fez dez, conferiu o gabarito, viu seis erros e foi para o quarto.', 'conjunto', 'A Debinha com a mão no rosto diante da folha; o Dedé larga o lápis e sai pela porta; o relógio continua correndo.', 'h:pensar/duvida j:pensar b:olhos-fechados d:repouso', 'pilha de folhas', 'mostrar o efeito', 'troca-estado', 'pilha-de-problemas'),
    F('c', 'Se você estivesse ali, o que faria com aquela pilha de problemas?', 'medio', 'A pilha de folhas parada no meio da mesa.', 'h:escuta/curiosa j:pensar', 'tudo', 'perguntar a quem assiste', 'lugar-vazio', 'pilha-de-problemas', pausa=3),
    F('n', 'Eu guardei quarenta e nove. Preparar para uma olimpíada não é fazer prova em casa: é ver como o seu filho pensa diante de um problema novo, para escolher por onde começar.', 'medio', 'A pilha some; fica uma folha só no centro da mesa.', 'h:apresentar/atencao', 'folha', 'dizer a ideia', 'troca-estado', 'pilha-de-problemas'),
    F('n', 'E, antes de concluir que ele não sabe, separe três coisas: ler o enunciado, entender a situação e fazer a conta.', 'detalhe', 'Ao lado da folha, três etiquetas acendem quando nomeadas: “Ler”, “Entender”, “Calcular”.', '', 'folha', 'nomear as três partes', 'aparecer', 'tres-etiquetas'),
    F('c', 'Na sua casa, qual dessas três costuma travar primeiro?', 'detalhe', 'As três etiquetas paradas, nenhuma marcada.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'tres-etiquetas', pausa=3),
    X('u', 'Guarde a sua resposta e clique em Próxima parte.'),
   ]),
   C('A fila da merenda', [H, B], 'mesa-da-cozinha', {H: 'helena-casa'},
     ['folha-do-problema', 'fila-de-bonequinhos', 'tres-cartoes', 'caderno-tres-linhas', 'tres-etiquetas'],
     'as três etiquetas Ler, Entender e Calcular paradas, enquanto quem assiste pensa na última lição que travou em casa', [
    F('w', 'No domingo, eu sentei com a Debinha e um problema só, de uma prova antiga para o terceiro ano.', 'conjunto', 'Mesa da cozinha; Helena e Debinha sentadas lado a lado; uma folha com um problema e um lápis.', 'h:sentado/curiosa b:sentado', 'mesa', 'situar', 'aparecer', 'cena'),
    F('e', 'Na fila da merenda, a Ana ocupa a quarta posição contando da frente, e a sexta posição contando de trás. Quantas crianças estão na fila?', 'detalhe', 'O enunciado escrito na folha, em letra grande, com uma fila de bonequinhos só de contorno ao lado, sem números.', '', 'mesa', 'apresentar o problema', 'aparecer', 'folha-do-problema'),
    F('t', 'Ela leu sozinha, parou na palavra posição e empurrou a folha.', 'medio', 'A Debinha afasta a folha com as duas mãos; a palavra “posição” fica sublinhada a lápis.', 'h:sentado/atencao b:repouso', 'folha', 'mostrar onde travou', 'troca-estado', 'folha-do-problema'),
    V('b', 'Esse eu não sei fazer, mãe.', 'medio', 'A Debinha fala, de braços cruzados; a folha fica parada.', 'h:escuta/curiosa', 'folha', 'o que ela sente', tom='[thoughtful]'),
    F('c', 'O que você faria agora: explicaria a conta, trocaria por um problema mais fácil, ou leria junto com ela?', 'medio', 'Três cartões aparecem ao lado da mesa: “Explicar a conta”, “Problema mais fácil”, “Ler junto”.', 'h:escuta/curiosa b:pensar', 'tudo', 'pedir a decisão', 'lugar-vazio', 'tres-cartoes', pausa=3),
    F('n', 'Eu li junto, devagar, sem apertar a voz em nenhum número. Ler em voz alta é um apoio de leitura: não mexe na matemática.', 'medio', 'O cartão “Ler junto” ganha contorno; o dedo da Helena acompanha a linha, no mesmo ritmo.', 'h:apontar-d/atencao b:sentado', 'cartões', 'dar a razão', 'contorno', 'tres-cartoes'),
    F('e', 'Ela pegou o lápis e desenhou a fila: três bonequinhos na frente, a Ana, e cinco atrás. Contou um por um: nove crianças.', 'detalhe', 'O desenho da Debinha aparece traço a traço: três bonequinhos, a Ana de laço, cinco bonequinhos; cada um acende quando é contado, até o 9.', '', 'cartões', 'mostrar o que ela fez', 'contar', 'fila-de-bonequinhos'),
    F('n', 'No caderno, eu anotei três linhas. Leitura: parou em posição. Entendimento: desenhou a fila sozinha. Conta: contou um por um, sem erro.', 'detalhe', 'Um caderninho com três linhas, escritas uma de cada vez: “Ler: parou em posição”, “Entender: desenhou a fila”, “Conta: um por um”.', '', 'desenho', 'registrar sem rótulo', 'aparecer', 'caderno-tres-linhas'),
    F('p', 'O problema não era de matemática, era uma palavra. Sem esse registro, eu teria trocado por um problema mais fácil, e ela perderia justamente o que sabe fazer.', 'medio', 'O cartão “Problema mais fácil” ganha um X discreto, sem sumir; o desenho da fila fica ao lado.', 'h:apresentar/atencao b:repouso', 'registro', 'concluir', 'troca-estado', 'tres-cartoes'),
    F('c', 'E na sua casa: quando a lição trava, você já sabe se foi a leitura, o entendimento ou a conta?', 'medio', 'Volta às três etiquetas “Ler”, “Entender”, “Calcular”, paradas.', 'h:escuta/atencao', 'tudo', 'passar a vez', 'lugar-vazio', 'tres-etiquetas', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Nesta semana: um problema, três linhas', [H], 'quadro-da-helena', {H: 'helena-casa'},
     ['folha-do-problema', 'provas-antigas', 'caderno-tres-linhas', 'calendario-da-semana'],
     'o calendário da semana sem nenhum dia marcado, ao lado do caderninho de três linhas vazias, enquanto quem assiste escolhe o dia', [
    F('w', 'Nesta semana, faça como eu fiz no domingo, com uma diferença: quem escolhe o problema é você, e ele precisa ser da idade do seu filho.', 'medio', 'Helena de frente; a folha do problema e o caderninho de três linhas, pequenos, no canto.', 'h:apresentar/curiosa', 'caderno', 'retomar', 'aparecer', 'cena'),
    F('e', 'Pode ser um problema da lição de casa, ou das provas antigas da OBMEP, que ficam no site oficial junto com as soluções.', 'detalhe', 'Uma folha de prova antiga e uma folha de soluções, lado a lado, sem texto legível.', '', 'caderno', 'onde achar o problema', 'aparecer', 'provas-antigas'),
    F('n', 'Leia junto, sem apertar a voz nas pistas, e anote três linhas separadas: o que aconteceu na leitura, no entendimento e na conta. Uma frase em cada, sem nota e sem relógio.', 'detalhe', 'O caderninho com as três linhas vazias: “Ler”, “Entender”, “Conta”.', '', 'folhas', 'o que fazer', 'aparecer', 'caderno-tres-linhas'),
    F('t', 'Se faltar tempo, um problema só já basta. O que vale é a frase de cada linha, não a quantidade de acertos.', 'medio', 'O caderninho fica sozinho no centro.', 'h:apresentar/atencao', 'caderno', 'dizer o critério', 'nenhum', 'caderno-tres-linhas'),
    F('c', 'Pense agora: em que dia desta semana cabe esse problema?', 'medio', 'Um calendário da semana aparece ao lado do caderninho, com os dias sem marca.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'calendario-da-semana', pausa=3),
    X('u', 'Agora, no Faça você, dois casos de outras famílias esperam a sua decisão. Clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 2 · Perguntas que ajudam sem entregar a resposta
 2: dict(
  id='perguntas-que-ajudam-sem-entregar-a-resposta',
  objetivo='Ajudar seu filho com perguntas em escada (o que o problema pede, como desenhar ou testar um caso menor, como conferir), esperando o silêncio entre uma e outra e sem dizer a conta.',
  teoria='Uma ajuda boa devolve a decisão para quem está resolvendo. Quando o adulto diz a conta, a criança acerta aquele problema e trava de novo no próximo. Use uma escada: primeiro perguntas sobre o que o problema pede; depois sobre como representar (desenhar, testar um caso menor, conferir um valor); só no fim uma pista sobre a relação, de preferência com outro exemplo. Entre um degrau e outro, silêncio: pensar leva tempo. Evite perguntas que já apontam o caminho, como "não é para dividir?".',
  experiencia='Antes da próxima lição, escreva três perguntas: uma sobre o que o problema pede, uma sobre como desenhar ou testar um caso menor e uma sobre como conferir.',
  criterio='As perguntas seguem a escada, devolvem a decisão e não contêm a conta nem a resposta.',
  clipes=[
   C('Pai, fala logo a conta', [H, J, D], 'mesa-da-cozinha', {H: 'helena-casa', J: 'julio-casa'},
     ['caderno-do-dede', 'balao-de-pergunta', 'escada-de-ajudas'],
     'a escada de três degraus parada, nenhum degrau marcado, enquanto quem assiste pensa em qual degrau começa a ajuda na sua casa', [
    F('w', 'Terça à noite, o Dedé estava com um problema da lista da olimpíada, e o Júlio sentou para ajudar.', 'conjunto', 'Mesa da cozinha à noite; o Dedé com o caderno aberto e o Júlio puxando uma cadeira; Helena à esquerda.', 'h:apresentar/curiosa j:sentado d:sentado', 'mesa', 'situar', 'aparecer', 'cena'),
    V('d', 'Pai, fala logo a conta, que eu tenho jogo às oito.', 'conjunto', 'O Dedé fala, empurrando o caderno para o Júlio; nada mais se mexe.', 'h:escuta/curiosa j:sentado', 'mesa', 'o atalho que ele pede', tom='[thoughtful]'),
    F('e', 'O Júlio leu o problema, mostrou qual era a conta, e o Dedé copiou e acertou.', 'conjunto', 'O Júlio escreve no caderno do Dedé; o Dedé copia; um visto aparece no problema.', 'h:repouso/atencao j:apontar-d d:sentado', 'mesa', 'mostrar a ajuda que resolve', 'troca-estado', 'caderno-do-dede'),
    F('t', 'No problema seguinte, que era parecido, ele parou de novo, no mesmo lugar.', 'medio', 'A página seguinte do caderno; o Dedé parado com o lápis no ar.', 'h:pensar/duvida j:pensar d:pensar', 'caderno', 'mostrar o efeito', 'troca-estado', 'caderno-do-dede'),
    F('c', 'Por que a ajuda do Júlio não serviu para o problema seguinte?', 'medio', 'O caderno parado entre os dois.', 'h:escuta/curiosa j:pensar d:sentado', 'tudo', 'perguntar a quem assiste', 'lugar-vazio', 'caderno-do-dede', pausa=3),
    F('n', 'Porque quem decidiu o caminho foi o Júlio. A ajuda que funciona devolve a decisão para quem está resolvendo.', 'medio', 'Helena de frente; ao lado, um balão de pergunta passa de uma mão adulta para a mão do Dedé.', 'h:apresentar/atencao', 'caderno', 'dizer a ideia', 'mover', 'balao-de-pergunta'),
    F('n', 'Pense numa escada de três degraus. Primeiro, perguntas sobre o que o problema pede. Depois, sobre como desenhar ou testar um caso menor. Só no fim, uma pista sobre a relação, de preferência com outro exemplo.', 'detalhe', 'Uma escada de três degraus é desenhada, um degrau por vez, com os rótulos “O que pede?”, “Como desenhar?”, “Uma pista”.', '', 'balão', 'nomear a escada', 'aparecer', 'escada-de-ajudas'),
    F('t', 'E, entre um degrau e outro, silêncio. Pensar leva tempo, e cada silêncio preenchido com uma pista tira uma tentativa.', 'detalhe', 'A escada parada; uma ampulheta pequena ao lado do primeiro degrau.', '', 'escada', 'dizer a condição', 'aparecer', 'escada-de-ajudas'),
    F('c', 'Em qual degrau costuma começar a ajuda na sua casa?', 'detalhe', 'A escada parada, nenhum degrau marcado.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'escada-de-ajudas', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('O caderno e a caneta', [H, D], 'mesa-da-cozinha', {H: 'helena-casa'},
     ['folha-do-problema', 'rascunho-do-dede', 'barras-do-preco'],
     'as duas barras do desenho do Dedé paradas, com o balão Como você desenharia, enquanto quem assiste decide quanto tempo esperaria', [
    F('w', 'Na quinta, o Dedé travou neste aqui, de uma prova para o sétimo ano.', 'conjunto', 'Mesa da cozinha; Helena sentada ao lado do Dedé; a folha do problema no meio.', 'h:sentado/curiosa d:sentado', 'mesa', 'situar', 'aparecer', 'cena'),
    F('e', 'Um caderno e uma caneta custam, juntos, catorze reais. O caderno custa oito reais a mais que a caneta. Quanto custa a caneta?', 'detalhe', 'O enunciado na folha, com um caderno e uma caneta desenhados e as etiquetas “R$ 14 juntos” e “caderno: R$ 8 a mais”.', '', 'mesa', 'apresentar o problema', 'aparecer', 'folha-do-problema'),
    F('t', 'Ele escreveu seis, porque catorze menos oito dá seis. Eu não falei que estava errado.', 'detalhe', 'No rascunho do Dedé: “14 − 8 = 6”; nada é riscado.', 'h:sentado/atencao d:sentado', 'enunciado', 'mostrar a tentativa', 'aparecer', 'rascunho-do-dede'),
    F('c', 'Qual pergunta você faria agora, sem dizer a conta?', 'detalhe', 'O rascunho parado.', 'h:escuta/curiosa d:pensar', 'tudo', 'pedir a decisão', 'lugar-vazio', 'rascunho-do-dede', pausa=3),
    F('n', 'Eu subi um degrau por vez. Primeiro: se a caneta custar seis, quanto custa o caderno? Ele somou: catorze. E os dois juntos? Vinte.', 'medio', 'Helena aponta a folha; o Dedé escreve “caneta 6”, “caderno 14”, “juntos 20”, uma coisa de cada vez.', 'h:apontar-d/atencao d:sentado', 'folha', 'conferir um valor', 'aparecer', 'rascunho-do-dede'),
    F('e', 'Ele mesmo viu que não batia com os catorze. Aí veio o segundo degrau: como você desenharia o preço dos dois?', 'medio', 'O “juntos 20” ganha um contorno; o Dedé franze a testa.', 'h:escuta/atencao d:pensar', 'rascunho', 'representar', 'contorno', 'rascunho-do-dede'),
    F('p', 'Ele desenhou duas barras: a da caneta, e a do caderno, do mesmo tamanho e mais um pedaço de oito. Tirou o pedaço dos catorze, sobraram seis para duas barras iguais: a caneta custa três.', 'detalhe', 'O desenho do Dedé, traço a traço: duas barras iguais, uma com um pedaço a mais marcado “8”; o pedaço sai; o 6 restante se divide em duas partes de 3.', '', 'folha', 'mostrar o que ele fez', 'separar-juntar', 'barras-do-preco'),
    F('n', 'Ele chegou lá sem eu dizer a conta. E a pergunta que eu vou repetir na próxima é a que funcionou: como você desenharia?', 'medio', 'As barras ficam paradas; ao lado, o balão “Como você desenharia?”.', 'h:apresentar/satisfeita d:repouso', 'barras', 'sintetizar', 'aparecer', 'barras-do-preco'),
    F('c', 'Se ele tivesse ficado em silêncio depois da primeira pergunta, quanto tempo você esperaria?', 'medio', 'As barras paradas.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'barras-do-preco', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('Nesta semana: três perguntas no papel', [H], 'quadro-da-helena', {H: 'helena-casa'},
     ['bloco-de-perguntas'],
     'o bloquinho com as três perguntas parado, enquanto quem assiste escolhe a pergunta mais difícil de fazer sem completar', [
    F('w', 'Nesta semana, antes de sentar para ajudar, escreva três perguntas num papel.', 'medio', 'Helena de frente; um bloquinho de papel ao lado.', 'h:apresentar/curiosa', 'bloco', 'retomar', 'aparecer', 'bloco-de-perguntas'),
    F('n', 'Uma sobre o que o problema pede: o que a pergunta quer saber? Uma sobre como representar: como você desenharia? E uma sobre como conferir: como você sabe que deu certo?', 'detalhe', 'No bloquinho, as três perguntas aparecem uma de cada vez: “O que a pergunta quer saber?”, “Como você desenharia?”, “Como você confere?”.', '', 'bloco', 'o que fazer', 'aparecer', 'bloco-de-perguntas'),
    F('t', 'E combine com você mesmo: depois de cada pergunta, contar até dez em silêncio antes de falar de novo.', 'medio', 'Os dedos de uma mão adulta batem devagar na mesa, sem números escritos.', 'h:apresentar/atencao', 'bloco', 'dizer a condição', 'contar', 'bloco-de-perguntas'),
    F('t', 'Evite as perguntas que já apontam o caminho, como: não é para dividir? Elas parecem pergunta, mas são a resposta.', 'medio', 'Um balão “Não é para dividir?” aparece e ganha um X discreto, sem sumir.', 'h:pensar/atencao', 'bloco', 'o que evitar', 'troca-estado', 'bloco-de-perguntas'),
    F('c', 'Qual das três vai ser a mais difícil de fazer sem completar com a resposta?', 'medio', 'O bloquinho com as três perguntas parado.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'bloco-de-perguntas', pausa=3),
    X('u', 'No Faça você, dois casos para escolher a pergunta. Clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 3 · Usar a tecnologia para enxergar e depois dispensar o apoio
 3: dict(
  id='usar-a-tecnologia-para-enxergar-e-depois-dispensar-o-apoio',
  objetivo='Usar um aplicativo ou outro recurso para seu filho prever, mudar uma coisa e explicar o que viu, e depois guardar o recurso e pedir a mesma ideia no papel, num caso novo.',
  teoria='A tecnologia ajuda quando mostra uma relação que no papel é difícil de ver: mexer, girar, trocar, comparar. Ela atrapalha quando entrega a resposta pronta, como o aplicativo que fotografa o problema e mostra a solução, porque pula justamente o que a olimpíada pede: pensar num problema novo. Combine a ordem: prever antes de mexer, mudar uma coisa por vez, explicar o que mudou. Depois, guarde o recurso e peça a mesma ideia no papel, com números novos. A calculadora entra quando a conta não é o que está sendo treinado. Na prova, não há aplicativo nem celular.',
  experiencia='Escolha um recurso que seu filho já usa e combine a ordem: prever, mudar uma coisa, explicar e, no fim, refazer a ideia no papel, num caso novo.',
  criterio='O recurso serve para prever, testar e explicar; a ideia é retomada no papel, sem o recurso, num caso novo.',
  clipes=[
   C('O aplicativo que resolve', [H, D, Zp], 'quarto-do-dede', {H: 'helena-casa'},
     ['celular-do-dede', 'duas-telas'],
     'as duas telas paradas, a do botão Resolver com o X e a das peças com contorno, enquanto quem assiste pensa no recurso que o filho usa', [
    F('w', 'Na semana passada, eu encontrei o Dedé fazendo a lista da olimpíada em dez minutos.', 'conjunto', 'Quarto do Dedé; ele na escrivaninha, com o celular apontado para a folha; Helena na porta.', 'h:apresentar/curiosa d:sentado', 'escrivaninha', 'situar', 'aparecer', 'cena'),
    F('t', 'O segredo era um aplicativo: ele fotografava o problema, e a tela mostrava a solução inteira. Ele copiava.', 'detalhe', 'Na tela do celular, a foto do problema e, embaixo, linhas de solução desfocadas; o lápis do Dedé copiando.', '', 'escrivaninha', 'mostrar o atalho', 'troca-estado', 'celular-do-dede'),
    Z('Então é só proibir o celular?', 'medio', 'O Zappy pousa na beira da escrivaninha, longe do celular e da folha.', 'h:repouso/curiosa d:sentado', 'celular', 'levantar a objeção'),
    F('n', 'Boa pergunta, Zappy! Proibir resolve a cópia, mas joga fora uma coisa boa. A tecnologia ajuda quando mostra uma relação que no papel é difícil de ver: mexer, girar, trocar, comparar.', 'medio', 'Helena de frente; ao lado, duas telas desenhadas: uma com um botão “Resolver” e outra com peças que se movem.', 'h:apresentar/atencao z:pensando', 'celular', 'dizer a ideia', 'aparecer', 'duas-telas'),
    F('n', 'E atrapalha quando entrega a resposta pronta, porque pula justamente o que a olimpíada pede: pensar num problema novo. Além disso, na prova não tem aplicativo nem celular.', 'detalhe', 'A tela com o botão “Resolver” ganha um X discreto; a tela das peças ganha contorno.', '', 'duas telas', 'dizer o limite', 'troca-estado', 'duas-telas'),
    F('c', 'O recurso que seu filho usa hoje mostra a relação ou entrega a resposta?', 'medio', 'As duas telas paradas.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'duas-telas', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('A balança no tablet', [H, B], 'sala-da-familia', {H: 'helena-casa'},
     ['tablet', 'balanca-no-tablet', 'cartao-da-aposta', 'folha-em-branco'],
     'a folha com o desenho da Debinha e o tablet na gaveta entreaberta, parados, enquanto quem assiste escolhe o recurso de casa', [
    F('w', 'Com a Debinha, eu usei um aplicativo de balança, com um problema de prova para o terceiro ano.', 'conjunto', 'Sala; a Debinha no sofá com um tablet; Helena sentada ao lado.', 'h:sentado/curiosa b:sentado', 'sofá', 'situar', 'aparecer', 'cena'),
    F('e', 'Um gato pesa o mesmo que três coelhos. Um coelho pesa o mesmo que dois ratinhos. Quantos ratinhos pesam o mesmo que um gato?', 'detalhe', 'Na tela do tablet, uma balança de dois pratos: um gato de um lado, três coelhos do outro, em equilíbrio; ao lado, “1 coelho = 2 ratinhos”.', '', 'sofá', 'apresentar o problema', 'aparecer', 'balanca-no-tablet'),
    F('n', 'Antes de mexer, eu pedi uma aposta. Ela apostou três ratinhos.', 'medio', 'A balança parada; um cartão “Aposta: 3” aparece ao lado.', 'h:apontar-d/atencao b:pensar', 'tablet', 'prever antes de mexer', 'aparecer', 'cartao-da-aposta'),
    F('e', 'Aí, uma mudança por vez. Ela trocou um coelho por dois ratinhos, e a balança continuou equilibrada. Trocou o segundo, depois o terceiro: seis ratinhos.', 'detalhe', 'Cada coelho sai do prato e entram dois ratinhos; a balança fica parada no equilíbrio a cada troca; o cartão da aposta continua ao lado.', '', 'gato', 'mudar uma coisa por vez', 'troca-estado', 'balanca-no-tablet'),
    V('b', 'Deixa eu trocar tudo de novo!', 'medio', 'A Debinha fala, com o dedo sobre o tablet.', 'h:escuta/satisfeita', 'balança', 'o que ela quer fazer'),
    F('c', 'Antes de guardar o tablet, o que você pediria para ela explicar?', 'medio', 'O tablet com a balança equilibrada, parado.', 'h:escuta/curiosa b:sentado', 'tudo', 'pedir a decisão', 'lugar-vazio', 'balanca-no-tablet', pausa=3),
    F('n', 'Eu pedi: por que a balança não mexeu quando você trocou? Ela explicou que dois ratinhos pesam o mesmo que um coelho. Aí, sim, o tablet foi para a gaveta.', 'medio', 'O tablet entra na gaveta; na mesa, uma folha em branco e um lápis.', 'h:apresentar/atencao b:sentado', 'folha', 'explicar antes de guardar', 'mover', 'folha-em-branco'),
    F('p', 'No papel, um caso novo: um cachorro pesa o mesmo que dois gatos. Quantos ratinhos? Ela desenhou os gatos, trocou cada um pelo que tinha descoberto e contou.', 'detalhe', 'Na folha, o desenho da Debinha: um cachorro, dois gatos, e cada gato vira um grupo de ratinhos desenhados à mão.', '', 'folha', 'retirar o apoio e levar a outro caso', 'troca-estado', 'folha-em-branco'),
    F('c', 'Na sua casa, qual recurso dá para usar assim: prever, mexer uma coisa, explicar e depois guardar?', 'medio', 'A folha com o desenho e, ao lado, a gaveta entreaberta com o tablet.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'folha-em-branco', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('Nesta semana: prever, mexer, explicar, guardar', [H], 'quadro-da-helena', {H: 'helena-casa'},
     ['icones-de-recursos', 'quatro-passos'],
     'as quatro etiquetas Prever, Mudar uma coisa, Explicar e Guardar e refazer paradas, enquanto quem assiste escolhe o recurso e o caso novo', [
    F('w', 'Nesta semana, escolha um recurso que seu filho já usa: um aplicativo, a calculadora, um vídeo, ou objetos de casa, como tampinhas.', 'medio', 'Helena de frente; ao lado, quatro ícones aparecem quando nomeados: tablet, calculadora, vídeo e tampinhas.', 'h:apresentar/curiosa', 'ícones', 'retomar', 'aparecer', 'icones-de-recursos'),
    F('n', 'Combine a ordem antes de começar: prever, mudar uma coisa só, explicar o que mudou. E, no fim, guardar o recurso e pedir a mesma ideia no papel, com números novos.', 'detalhe', 'Quatro etiquetas em fila, acesas uma de cada vez: “Prever”, “Mudar uma coisa”, “Explicar”, “Guardar e refazer”.', '', 'ícones', 'o que fazer', 'aparecer', 'quatro-passos'),
    F('t', 'A calculadora segue a mesma regra. Quando a conta não é o que está sendo treinado, ela libera a cabeça para o raciocínio. Quando é, fica guardada.', 'medio', 'A calculadora ao lado das etiquetas, primeiro acesa, depois guardada.', 'h:apresentar/atencao', 'etiquetas', 'dizer a condição', 'troca-estado', 'quatro-passos'),
    F('c', 'Qual recurso você vai usar, e com que caso novo vai fechar no papel?', 'medio', 'As quatro etiquetas paradas.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'quatro-passos', pausa=3),
    X('u', 'No Faça você, dois casos com tecnologia. Clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 4 · Erro como informação para o próximo ensino
 4: dict(
  id='erro-como-informacao-para-o-proximo-ensino',
  objetivo='Antes de corrigir, pedir que seu filho conte como pensou, dizer de que tipo é o erro (leitura, ideia, conta ou caso esquecido) e escolher a ajuda que combina com esse tipo.',
  teoria='Um erro conta onde está a dificuldade, se a gente pergunta antes de corrigir. "Falta de atenção" é um rótulo que esconde essa informação. Peça que a criança conte como pensou e veja de que tipo é o erro: leitura (entendeu outra pergunta), ideia (usou uma regra que ali não vale), conta (o caminho estava certo e a operação falhou) ou caso esquecido (faltou uma possibilidade). Cada tipo pede uma ajuda: ler junto, desenhar ou testar um caso menor, combinar uma conferência, organizar a lista. Depois, ofereça outro caso parecido, com números diferentes, para ver se a ideia ficou.',
  experiencia='No próximo erro, peça que seu filho conte como pensou antes de corrigir, anote de que tipo é o erro e escolha uma ajuda que combine com ele.',
  criterio='A causa do erro vem da explicação da criança; a ajuda escolhida combina com o tipo de erro, e um caso novo confere se a ideia ficou.',
  clipes=[
   C('Foi só falta de atenção', [H, J, D], 'mesa-da-cozinha', {H: 'helena-casa', J: 'julio-casa'},
     ['folha-do-simulado', 'carimbo-desatencao', 'quatro-gavetas'],
     'as quatro gavetas Leitura, Ideia, Conta e Caso esquecido paradas, todas fechadas, enquanto quem assiste pensa em qual abre primeiro', [
    F('w', 'O Dedé fez um simulado de olimpíada na escola e trouxe a folha: doze acertos em vinte.', 'conjunto', 'Mesa da cozinha; o Dedé põe a folha do simulado na mesa; o Júlio e a Helena olham.', 'h:apresentar/curiosa j:repouso d:repouso', 'folha', 'situar', 'aparecer', 'folha-do-simulado'),
    V('d', 'Foi falta de atenção, mãe, eu sabia fazer tudo.', 'conjunto', 'O Dedé fala, já se virando para sair; a folha fica na mesa.', 'h:escuta/curiosa j:repouso', 'folha', 'o rótulo que ele dá ao erro', tom='[thoughtful]'),
    F('t', 'O Júlio concordou: era só prestar mais atenção. Parece uma boa conversa, mas não diz nada sobre o que fazer na semana que vem.', 'medio', 'Um carimbo “Desatenção” aparece sobre a folha inteira, cobrindo os oito erros.', 'h:pensar/atencao j:apontar-d d:repouso', 'folha', 'mostrar o rótulo', 'aparecer', 'carimbo-desatencao'),
    F('n', 'Um erro conta onde está a dificuldade, se a gente pergunta antes de corrigir. Eu olho de que tipo ele é. Leitura: entendeu outra pergunta. Ideia: usou uma regra que ali não vale. Conta: o caminho estava certo e a operação falhou. Ou caso esquecido: faltou uma possibilidade.', 'detalhe', 'O carimbo sai; quatro gavetas aparecem, rotuladas quando nomeadas: “Leitura”, “Ideia”, “Conta”, “Caso esquecido”.', '', 'folha', 'dizer a ideia', 'aparecer', 'quatro-gavetas'),
    F('p', 'Cada tipo pede uma ajuda diferente. Erro de leitura pede ler junto. Erro de ideia pede um desenho ou um caso menor. Erro de conta pede um jeito de conferir.', 'detalhe', 'Embaixo de três gavetas, aparece um desenho pequeno: um livro aberto, um lápis desenhando, um visto de conferência.', '', 'gavetas', 'ligar tipo e ajuda', 'aparecer', 'quatro-gavetas'),
    F('c', 'Quando seu filho erra, qual dessas gavetas você costuma abrir primeiro?', 'detalhe', 'As quatro gavetas paradas, fechadas.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'quatro-gavetas', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('O número que faltou', [H, D], 'mesa-da-cozinha', {H: 'helena-casa'},
     ['folha-do-problema', 'lista-do-dede', 'quatro-gavetas'],
     'a lista completa do Dedé, organizada pelas dezenas, parada, enquanto quem assiste pensa no que ele teria aprendido com a correção direta', [
    F('w', 'Um dos erros do Dedé foi neste problema.', 'conjunto', 'Mesa da cozinha; Helena sentada ao lado do Dedé, com a folha do simulado aberta.', 'h:sentado/curiosa d:sentado', 'mesa', 'situar', 'aparecer', 'cena'),
    F('e', 'Quantos números de dois algarismos têm a soma dos algarismos igual a cinco?', 'detalhe', 'O enunciado na folha, em letra grande.', '', 'mesa', 'apresentar o problema', 'aparecer', 'folha-do-problema'),
    F('t', 'Ele marcou quatro. Antes de corrigir, eu pedi: me conta como você pensou.', 'detalhe', 'Ao lado do enunciado, a resposta “4” marcada; nada riscado.', 'h:sentado/atencao d:sentado', 'enunciado', 'pedir a explicação', 'aparecer', 'folha-do-problema'),
    F('e', 'Ele foi listando: catorze, vinte e três, trinta e dois, quarenta e um. Quatro números.', 'detalhe', 'No rascunho, os números aparecem quando falados: 14, 23, 32, 41.', '', 'enunciado', 'ouvir o caminho', 'aparecer', 'lista-do-dede'),
    F('c', 'Ouvindo o caminho dele, de que tipo é esse erro?', 'detalhe', 'A lista parada; as quatro gavetas pequenas no canto, fechadas.', 'h:escuta/curiosa d:pensar', 'tudo', 'pedir a decisão', 'lugar-vazio', 'lista-do-dede', pausa=3),
    F('n', 'A leitura estava certa, a ideia estava certa, as contas também. Faltou um caso. Então a ajuda não era explicar de novo: era uma pergunta sobre organizar.', 'medio', 'A gaveta “Caso esquecido” se abre; as outras três ficam fechadas.', 'h:apresentar/atencao d:repouso', 'lista', 'dizer o tipo', 'contorno', 'quatro-gavetas'),
    F('e', 'Eu perguntei: como você pode arrumar a lista para ter certeza de que não faltou nenhum? Ele reescreveu, começando pelo algarismo das dezenas: um, dois, três, quatro, cinco.', 'detalhe', 'A lista se reorganiza pelas dezenas: 14, 23, 32, 41 e uma quinta linha vazia, que pulsa quando a fala chega ao cinco.', '', 'gavetas', 'a pergunta certa para o tipo', 'lugar-vazio', 'lista-do-dede'),
    F('p', 'No cinco, ele parou e sorriu: cinquenta. O zero também conta. Ele achou sozinho, e ganhou um jeito de conferir que serve para os próximos.', 'detalhe', 'A quinta linha ganha o 50; o zero ganha um contorno.', 'h:sentado/satisfeita d:comemorar', 'lista', 'mostrar a descoberta', 'aparecer', 'lista-do-dede'),
    F('c', 'Se eu tivesse corrigido direto, o que ele teria aprendido?', 'medio', 'A lista completa parada.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'lista-do-dede', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('Nesta semana: pergunte antes de corrigir', [H], 'quadro-da-helena', {H: 'helena-casa'},
     ['folha-com-erro', 'quatro-gavetas', 'duas-folhas'],
     'as duas folhas paradas, a do erro e a do caso novo, enquanto quem assiste prepara a primeira frase', [
    F('w', 'Nesta semana, no primeiro erro que aparecer, segure a correção por um minuto.', 'medio', 'Helena de frente; uma folha com um erro circulado ao lado.', 'h:apresentar/curiosa', 'folha', 'retomar', 'aparecer', 'folha-com-erro'),
    F('n', 'Peça: me conta como você pensou. Ouça até o fim, sem completar. Depois, escolha a gaveta: leitura, ideia, conta ou caso esquecido.', 'detalhe', 'As quatro gavetas aparecem embaixo da folha.', '', 'folha', 'o que fazer', 'aparecer', 'quatro-gavetas'),
    F('n', 'E feche com outro caso parecido, com números diferentes, para ver se a ideia ficou. Acertar o mesmo problema já corrigido não mostra isso.', 'detalhe', 'Uma segunda folha entra ao lado da primeira, com números diferentes.', '', 'gavetas', 'dizer o critério', 'aparecer', 'duas-folhas'),
    F('t', 'Se ele não quiser explicar na hora, tudo bem. A conversa pode ficar para depois do jantar.', 'medio', 'As duas folhas paradas na mesa.', 'h:apresentar/atencao', 'folhas', 'acolher', 'nenhum', 'duas-folhas'),
    F('c', 'Qual vai ser a sua primeira frase quando o erro aparecer?', 'medio', 'As duas folhas paradas.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'duas-folhas', pausa=3),
    X('u', 'No Faça você, dois erros para você ler. Clique em Próxima parte.'),
   ]),
  ]),
}
