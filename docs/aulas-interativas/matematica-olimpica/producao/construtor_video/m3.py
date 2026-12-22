"""Construtor, módulo 3: aulas 11 a 15 (mediana, regras e contraexemplos, porcentagem com base nova, escala, pior caso).

Vozes (revisão de 22/12/2026): o Zappy entra na aula 12, clipe 1 (propõe o balão amarelo), na aula 14, clipe 1
(esquece a escala e acha que chega ao lago num pulinho) e na aula 15, clipe 1 (conta com a sorte). Quem erra no
clipe 3 diz o engano com a própria voz: Dedé (aulas 11, 12, 14 e 15) e Debinha (aula 13).
"""
from . import B, C, D, F, H, V, X, Z, Zp

FIGURINOS = {
    'dede-educacao-fisica': ('Dedé', 'Camiseta branca de educação física da escola com o escudo amarelo, short azul-marinho, meia branca e tênis vermelho', '**falta**'),
    'debinha-educacao-fisica': ('Debinha', 'Camiseta branca de educação física da escola com gola rosa e o escudo amarelo, bermuda de lycra azul-marinho, meia branca e tênis rosa', '**falta**'),
    'dede-festa': ('Dedé', 'Camisa polo azul-marinho para festa, calça escura e tênis vermelho', '**falta** (a mesma do Explorador)'),
    'debinha-passeio': ('Debinha', 'Camiseta rosa, bermuda jeans, boné rosa, mochila pequena de passeio com garrafinha e tênis rosa', '**falta**'),
}

CENARIOS = {
    'quintal-com-cesta': 'Quintal de piso claro com uma cesta de basquete baixa presa no muro e um quadro de giz para marcar pontos',
    'salao-de-festa': 'Salão de festa de aniversário com mesa de doces, balões vermelhos e amarelos presos nas cadeiras e bandeirinhas',
    'papelaria': 'Balcão de papelaria com caixas de lápis de cor na prateleira e uma etiqueta de preço grande pendurada em cada caixa',
    'parque-da-cidade': 'Entrada de um parque com árvores, lago e uma placa grande com o mapa das trilhas; a vista de frente do mapa',
    'entrada-do-zoologico': 'Portão do zoológico com um painel grande do mapa, os desenhos dos recintos e a régua da escala no canto',
    'quermesse': 'Pátio da escola enfeitado de quermesse, com bandeirinhas, barracas de toldo listrado, uma roda de brincadeiras com seta e sino, saco de pano de sorteio, baldes coloridos e bolinhas de pingue-pongue; a vista de frente da roda',
}

AULAS = {
 # ───────────── Aula 11 · a do meio (jogo: aula_con_mediana)
 11: dict(
  objetivo='Pôr medidas em ordem antes de escolher a do meio e chamar esse valor de mediana, explicando por que a fila precisa estar em ordem.',
  clipes=[
   C('Primeiro, pôr em ordem', [H, B], 'horta-da-escola', {B: 'debinha-horta'},
     ['muda-de-feijao', 'regua-de-madeira', 'barra-de-medida', 'numeral-grande', 'analogia-bonecas-russas'],
     'as três barras em ordem, da menor para a maior, enquanto quem assiste diz as medidas em voz alta', [
    F('w', 'Na horta da escola, a Debinha mediu três mudas de feijão: uma com catorze centímetros, outra com oito e outra com dez.', 'conjunto', 'Horta da escola; Debinha agachada ao lado de três mudas, na ordem 14, 8 e 10 cm, com a régua de madeira fincada na terra; as etiquetas com as medidas aparecem quando faladas. Helena à esquerda.', 'h:apresentar/curiosa b:agachado', 'mudas', 'situar', 'aparecer', 'cena'),
    F('c', 'Qual das três mudas tem a altura do meio, nem a maior nem a menor?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa b:pensar', 'tudo', 'prever', alvo='mudas', pausa=3),
    F('e', 'Olhando a horta do jeito que está, a do meio do canteiro é a de oito. Mas ela é a menor de todas, então não pode ser a altura do meio.', 'detalhe', 'Cada muda vira uma barra vertical com a sua medida embaixo, na mesma ordem do canteiro: 14, 8, 10; a barra do meio, a de 8, pisca e ganha um traço.', '', 'barras', 'mostrar o limite', 'troca-estado', 'barras'),
    F('n', 'Por isso, primeiro a gente põe as medidas em ordem: a menor à esquerda e a maior à direita. Oito, dez, catorze.', 'detalhe', 'As barras deslizam e trocam de lugar até ficar em ordem: 8, 10 e 14.', '', 'medidas', 'pôr em ordem', 'mover', 'barras'),
    F('p', 'Agora sim, a do meio é a de dez centímetros. O do meio só vale com a fila em ordem.', 'detalhe', 'A barra de 10, no meio da fila ordenada, acende.', '', 'pontas', 'nomear a ideia', 'contorno', 'barra-do-meio'),
    F('e', 'É como as bonecas russas enfileiradas da menor para a maior: só depois da fila arrumada dá para apontar a boneca do meio.', 'proximo', 'Desenho de 2 a 3 s: cinco bonecas russas de tamanhos diferentes, misturadas, que se arrumam da menor para a maior; a terceira ganha contorno.', 'h:repouso/satisfeita', 'nada da cena principal', 'analogia', 'analogia', 'quadro-analogia', transicao='corte'),
    F('u', 'Diga em voz alta as três medidas das mudas, da menor para a maior.', 'conjunto', 'Volta às três barras em ordem, paradas.', 'h:escuta/atencao b:repouso', 'tudo', 'passar a vez', 'contorno', 'barras', pausa=3, transicao='corte'),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('O valor do meio se chama mediana', [H, D, B], 'quadra-da-escola', {D: 'dede-educacao-fisica', B: 'debinha-educacao-fisica'},
     ['fita-metrica', 'marca-de-salto', 'barra-de-medida', 'folha-de-anotacao', 'cartao-do-plano', 'barra-do-jogo'],
     'as três barras do jogo fora de ordem, 9, 2 e 4, com o cartão do plano ao lado, sem nenhuma barra no meio marcada', [
    F('w', 'Na aula de educação física, o Dedé deu três saltos em distância: cento e trinta centímetros, cento e cinquenta e cento e dez.', 'conjunto', 'Quadra da escola; Dedé na areia do salto, com três marcas no chão; Debinha segura a fita métrica. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'marcas', 'situar', 'aparecer', 'cena'),
    F('e', 'A professora pediu o salto do meio. A Debinha pôs os três em ordem: cento e dez, cento e trinta, cento e cinquenta. O do meio é cento e trinta.', 'detalhe', 'Três barras com 130, 150 e 110 deslizam até ficar em ordem: 110, 130, 150; a do meio acende.', '', 'barras', 'mostrar a estratégia 1', 'mover', 'barras'),
    F('e', 'O Dedé fez de outro jeito: riscou o salto maior e riscou o menor. O que sobrou foi o do meio, cento e trinta também.', 'comparacao', 'Lado a lado: a fila em ordem da Debinha e a folha do Dedé, com 150 e 110 riscados e o 130 circulado.', '', 'fila da Debinha', 'mostrar a estratégia 2', 'comparar', 'duas-estrategias'),
    F('c', 'Por que o jeito do Dedé também funciona?', 'comparacao', 'Nada se mexe.', '', 'tudo', 'comparar estratégias', alvo='duas-estrategias', pausa=3),
    F('p', 'Porque, tirando as duas pontas, a maior e a menor, só sobra quem está no meio da fila em ordem. Os dois jeitos chegam ao mesmo valor.', 'comparacao', 'Na fila da Debinha, as barras das pontas ficam cinza e a do meio continua acesa, igual ao círculo da folha do Dedé.', '', 'barra do meio', 'comparar estratégias', 'troca-estado', 'pontas'),
    F('e', 'Esse valor do meio, com tudo em ordem, tem um nome: mediana.', 'medio', 'Helena volta; atrás dela, a fila em ordem com a barra do meio acesa e a palavra mediana embaixo.', 'h:apresentar/satisfeita', 'fila', 'nomear a ideia', 'aparecer', 'palavra-mediana'),
    F('u', 'Agora é a sua vez, com barras. O plano tem dois passos: primeiro, pôr em ordem; depois, achar a do meio.', 'medio', 'Fusão para o palco do jogo da aula 11; o cartão do plano aparece à direita com duas linhas, acesas uma de cada vez: “Pôr em ordem”, “Achar a do meio”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'As medidas são nove, dois e quatro, nessa ordem.', 'conjunto', 'Visual do jogo: três barras fora de ordem, 9, 2 e 4, aparecendo quando nomeadas.', 'h:apontar-d/atencao', 'barras', 'apresentar o caso', 'aparecer', 'barras-do-jogo'),
    F('c', 'Qual delas é a mediana?', 'conjunto', 'Nenhuma barra se mexe nem acende.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'barras-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
   C('Olho no engano: o meio da lista bagunçada', [H, D, B], 'quintal-com-cesta', {D: 'dede-casa', B: 'debinha-casa'},
     ['cesta-de-basquete', 'bola-de-basquete', 'quadro-de-giz', 'balao-de-pensamento', 'barra-de-medida'],
     'as três barras em ordem, 3, 8 e 14, com a do meio acesa, enquanto quem assiste explica em voz alta', [
    F('w', 'No quintal, a Debinha jogou três rodadas de basquete e anotou os pontos no quadro: oito, catorze e três.', 'conjunto', 'Quintal com a cesta baixa; Debinha com a bola; no quadro de giz, 8, 14 e 3, um embaixo do outro. Dedé ao lado. Helena à esquerda.', 'h:apresentar/curiosa b:repouso d:repouso', 'quadro', 'situar', 'aparecer', 'cena'),
    V('d', 'A mediana é catorze, que está no meio da lista!', 'conjunto', 'Dedé fala, apontando o 14 do quadro; um balão de pensamento sobre ele mostra o 14 circulado; nada mais se mexe.', 'b:repouso', 'quadro', 'mostrar o engano', 'aparecer'),
    F('c', 'O Dedé acertou a mediana?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:repouso b:pensar', 'tudo', 'prever', alvo='balao', pausa=3),
    F('r', 'Não acertou. O catorze está no meio da lista do jeito que ela foi escrita, mas a lista não estava em ordem. Na verdade, o catorze é o maior de todos.', 'detalhe', 'Os três números viram barras na ordem do quadro, 8, 14 e 3; a barra de 14, a mais alta, ganha contorno.', '', 'barras', 'explicar o engano', 'contorno', 'barra-14'),
    F('n', 'Em ordem fica assim: três, oito, catorze. A mediana é oito.', 'detalhe', 'As barras deslizam até ficar em ordem: 3, 8 e 14; a do meio acende.', '', 'pontas', 'pôr em ordem', 'mover', 'barras'),
    F('e', 'Então, antes de procurar o meio, sempre arrume a fila.', 'medio', 'O balão do Dedé some; ele faz cara de descoberta.', 'h:apresentar/satisfeita d:surpresa b:comemorar', 'barras', 'nomear a ideia', 'troca-estado', 'balao'),
    F('u', 'Explique em voz alta, como se fosse para o Dedé, por que o catorze não é a mediana.', 'medio', 'A cena parada nas barras em ordem.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', alvo='barras', pausa=3),
    X('u', 'Quando terminar, clique em Concluir aula.'),
   ]),
  ]),

 # ───────────── Aula 12 · regras e contraexemplos (jogo: aula_con_pistas)
 12: dict(
  objetivo='Tirar uma conclusão certa de uma regra que vale para todos de um tipo e mostrar, com um contraexemplo, que a regra ao contrário não vale.',
  clipes=[
   C('Uma regra que vale para todos', [H, D, Zp], 'salao-de-festa', {D: 'dede-festa'},
     ['balao-vermelho', 'balao-amarelo', 'bala', 'placa-da-regra', 'analogia-escudo-do-uniforme'],
     'o balão vermelho e o balão amarelo lado a lado, fechados, enquanto quem assiste diz o que a regra garante', [
    F('w', 'Na festa de aniversário, a regra da brincadeira é esta: todo balão vermelho tem uma bala dentro.', 'conjunto', 'Salão de festa com balões vermelhos e amarelos presos nas cadeiras; Dedé de roupa de festa ao lado; uma placa com um balão vermelho e uma bala aparece no alto. Helena à esquerda.', 'h:apresentar/curiosa d:repouso', 'balões', 'situar', 'aparecer', 'cena'),
    F('c', 'O Dedé pegou um balão vermelho, ainda sem estourar. Dá para ter certeza de que tem bala dentro?', 'conjunto', 'Dedé segura um balão vermelho fechado.', 'h:escuta/curiosa d:pensar', 'tudo', 'prever', alvo='balao-vermelho', pausa=3, ancora='Dá para ter certeza de que tem bala dentro?'),
    F('p', 'Dá, sim. A regra fala de todo balão vermelho, então vale para esse também. Ele estoura e, olha só, a bala está lá.', 'conjunto', 'O balão estoura e uma bala aparece na mão do Dedé, que comemora.', 'h:apresentar/satisfeita d:comemorar', 'balões', 'mostrar o resultado', 'troca-estado', 'balao-vermelho'),
    Z('E se o Dedé pegar um balão amarelo?', 'conjunto', 'O Zappy aparece no alto, ao lado das bandeirinhas, longe da placa, e fala; Dedé troca o vermelho por um balão amarelo fechado.', 'h:escuta/curiosa d:pensar', 'placa', 'propor o caso de fronteira'),
    F('c', 'Boa pergunta, Zappy! Tem bala ou não tem?', 'conjunto', 'Dedé segura o balão amarelo fechado; a placa da regra continua no alto.', 'h:escuta/curiosa d:pensar', 'tudo', 'prever', alvo='balao-amarelo', pausa=3, ancora='Tem bala ou não tem?'),
    F('e', 'Aí não dá para saber. A regra só fala dos vermelhos, e sobre os amarelos ela não diz nada: pode ter bala, pode não ter.', 'detalhe', 'A placa da regra ganha contorno só em volta do balão vermelho; ao lado do balão amarelo aparece um ponto de interrogação grande.', '', 'balões', 'mostrar o limite da regra', 'contorno', 'placa-da-regra'),
    F('e', 'Uma regra com todo vale para cada um daquele tipo. É como o escudo do uniforme: se toda camiseta do uniforme tem o escudo, qualquer camiseta do uniforme que você pegar vai ter o escudo.', 'proximo', 'Desenho de 2 a 3 s: uma pilha de camisetas do uniforme, todas com o escudo; uma sai da pilha e o escudo dela acende.', 'h:repouso/satisfeita', 'nada da cena principal', 'analogia', 'analogia', 'quadro-analogia', transicao='corte', ancora='Uma regra com todo vale para cada um daquele tipo.'),
    F('u', 'Diga em voz alta o que a regra garante sobre qualquer balão vermelho da festa.', 'conjunto', 'Volta aos dois balões, o vermelho e o amarelo, fechados e parados.', 'h:escuta/atencao d:repouso', 'tudo', 'passar a vez', 'contorno', 'balao-vermelho', pausa=3, transicao='corte'),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Ao contrário não vale', [H, D, B], 'biblioteca-da-escola', {D: 'dede-escola', B: 'debinha-escola'},
     ['livro-de-dinossauro', 'livro-de-planetas', 'etiqueta-verde', 'placa-da-regra', 'cartao-do-plano', 'cartao-do-jogo'],
     'a placa “todo triângulo é listrado” e o cartão triangular do jogo, sem nada desenhado por dentro, com o cartão do plano ao lado', [
    F('w', 'Na biblioteca da escola, a regra é esta: todo livro de dinossauro tem etiqueta verde na lombada.', 'conjunto', 'Biblioteca; Debinha e Dedé diante de uma estante baixa; uma placa mostra um dinossauro e uma etiqueta verde. Helena à esquerda.', 'h:apresentar/curiosa b:repouso d:repouso', 'estante', 'situar', 'aparecer', 'cena'),
    F('c', 'A Debinha achou um livro com etiqueta verde. Ele precisa ser de dinossauro?', 'conjunto', 'Debinha segura um livro de capa virada para ela, com a etiqueta verde aparecendo na lombada.', 'h:escuta/curiosa b:pensar d:pensar', 'tudo', 'prever', alvo='livro', pausa=3, ancora='Ele precisa ser de dinossauro?'),
    F('e', 'A Debinha pensou na regra: ela só fala dos livros de dinossauro. Ela não diz que só eles podem ter etiqueta verde.', 'detalhe', 'A placa da regra com uma seta que sai do dinossauro e vai para a etiqueta verde; uma seta tracejada no sentido contrário aparece e é riscada.', '', 'estante', 'mostrar a estratégia 1', 'contorno', 'placa-da-regra'),
    F('e', 'O Dedé foi procurar na estante e achou um livro de planetas com etiqueta verde. E a regra continua valendo, porque ela não fala de planetas.', 'detalhe', 'Um livro de planetas sai da estante com a etiqueta verde na lombada, ao lado de um livro de dinossauro, também verde.', '', 'placa', 'mostrar a estratégia 2', 'aparecer', 'livro-de-planetas'),
    F('p', 'Os dois chegaram à mesma resposta: não precisa ser de dinossauro. Um exemplo que mostra que uma frase não vale sempre se chama contraexemplo.', 'conjunto', 'Dedé ergue o livro de planetas; Debinha aponta a placa; os dois sorriem.', 'h:apresentar/satisfeita d:comemorar b:apontar-d', 'livros', 'nomear a ideia', 'nenhum', 'cena'),
    F('u', 'Agora é a sua vez, com cartões. O plano tem três passos: primeiro, ler a regra; depois, olhar o cartão; e, por fim, concluir.', 'medio', 'Fusão para o palco do jogo da aula 12; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Ler a regra”, “Olhar o cartão”, “Concluir”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'A regra diz: todo triângulo é listrado. E o cartão que chegou é um triângulo.', 'conjunto', 'Visual do jogo: a placa da regra, com um triângulo e listras, e um cartão triangular sem nada desenhado por dentro.', 'h:apontar-d/atencao', 'placa', 'apresentar o caso', 'aparecer', 'cartao-do-jogo'),
    F('c', 'Como esse cartão é por dentro?', 'conjunto', 'O cartão continua vazio por dentro.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'cartao-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
   C('Olho no engano: a regra virada ao contrário', [H, D], 'patio-da-escola', {D: 'dede-escola'},
     ['quadra-com-portao', 'cadeado', 'nuvem-de-chuva', 'lata-de-tinta', 'balao-de-pensamento'],
     'o portão fechado da quadra com o céu azul e as latas de tinta, enquanto quem assiste explica em voz alta', [
    F('w', 'Na escola do Dedé tem uma regra: todo dia de chuva, a quadra fica fechada.', 'conjunto', 'Pátio da escola; o portão da quadra; uma placa com uma nuvem de chuva e um cadeado. Dedé de uniforme e mochila. Helena à esquerda.', 'h:apresentar/curiosa d:repouso', 'portão', 'situar', 'aparecer', 'cena'),
    F('t', 'Hoje o Dedé chegou e viu a quadra fechada.', 'conjunto', 'O portão com cadeado; Dedé para diante dele.', 'd:pensar', 'portão', 'situar o engano', 'nenhum', 'portao'),
    V('d', 'A quadra está fechada, então está chovendo!', 'conjunto', 'Dedé fala, olhando o cadeado; um balão de pensamento sobre ele com uma nuvem de chuva; nada mais se mexe.', '', 'portão', 'mostrar o engano', 'aparecer'),
    F('c', 'O Dedé pode ter certeza de que está chovendo?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:repouso', 'tudo', 'prever', alvo='balao', pausa=3),
    F('r', 'Não pode. A regra diz o que acontece quando chove, mas não diz que a quadra só fecha quando chove. Olha o céu: está azul. A quadra está fechada porque estão pintando o chão.', 'conjunto', 'O céu fica azul e sem nuvens; atrás do portão aparecem latas de tinta e o chão da quadra pela metade pintado.', 'd:surpresa', 'portão', 'explicar o engano', 'troca-estado', 'ceu'),
    F('e', 'A pintura é um contraexemplo: quadra fechada sem chuva. Então, quando ler uma regra, não vire ela ao contrário.', 'medio', 'O balão do Dedé some; ele faz cara de descoberta.', 'h:apresentar/satisfeita d:surpresa', 'portão', 'nomear a ideia', 'troca-estado', 'balao'),
    F('u', 'Explique em voz alta, como se fosse para o Dedé, por que a quadra fechada não garante que está chovendo.', 'medio', 'A cena parada no portão fechado com o céu azul.', 'h:escuta/atencao d:repouso', 'tudo', 'passar a vez', alvo='portao', pausa=3),
    X('u', 'Quando terminar, clique em Concluir aula.'),
   ]),
  ]),

 # ───────────── Aula 13 · porcentagem e base (jogo: aula_con_porcento)
 13: dict(
  objetivo='Calcular uma porcentagem pela barra de cem por cento em colunas de dez e usar o novo valor como base quando vem uma segunda mudança.',
  clipes=[
   C('Vinte por cento de quê?', [H, D, B], 'sala-mesa', {D: 'dede-casa', B: 'debinha-casa'},
     ['livro-fino', 'livro-grosso', 'barra-de-cem-por-cento', 'coluna-de-dez-por-cento', 'numeral-grande', 'analogia-bateria'],
     'as duas barras de cem por cento, a do livro fino e a do grosso, com duas colunas acesas em cada, enquanto quem assiste mostra com as mãos', [
    F('w', 'O Dedé e a Debinha combinaram de ler vinte por cento do livro de cada um hoje.', 'conjunto', 'Mesa da sala; Dedé com um livro fino de 50 páginas e Debinha com um livro grosso de 150 páginas, cada número na capa. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:sentado', 'livros', 'situar', 'aparecer', 'cena'),
    F('c', 'O livro do Dedé tem cinquenta páginas, e o da Debinha tem cento e cinquenta. Os dois vão ler a mesma quantidade de páginas?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'prever', alvo='livros', pausa=3, ancora='Os dois vão ler a mesma quantidade de páginas?'),
    F('e', 'Cada livro inteiro é cem por cento. Vamos desenhar o livro como uma barra e cortar em dez colunas iguais. Cada coluna da barra é dez por cento.', 'comparacao', 'Duas barras na mesma largura, uma para cada livro, cada uma cortada em dez colunas iguais; embaixo, 100%.', '', 'livros', 'mostrar a representação', 'separar-juntar', 'barras'),
    F('n', 'No livro do Dedé, cinquenta páginas em dez colunas dá cinco em cada. Vinte por cento são duas colunas: dez páginas.', 'comparacao', 'Na barra do Dedé, cada coluna ganha um 5; duas colunas acendem e aparece 10 páginas.', '', 'barra da Debinha', 'contar junto', 'contar', 'barra-do-dede'),
    F('n', 'No livro da Debinha, cento e cinquenta páginas em dez colunas dá quinze em cada. Vinte por cento são duas colunas: trinta páginas.', 'comparacao', 'Na barra da Debinha, cada coluna ganha um 15; duas colunas acendem e aparece 30 páginas.', '', 'barra do Dedé', 'contar junto', 'contar', 'barra-da-debinha'),
    F('p', 'A porcentagem é a mesma, mas as páginas não, porque a base é diferente. Antes de calcular, descubra quanto vale o cem por cento.', 'comparacao', 'As duas colunas acesas de cada barra pulsam juntas: 10 páginas e 30 páginas.', '', 'barras', 'nomear a ideia', 'comparar', 'barras'),
    F('e', 'É como a bateria cheia: cem por cento da bateria do celular dura muito menos do que cem por cento de um carregador grande.', 'proximo', 'Desenho de 2 a 3 s: um celular pequeno e um carregador portátil grande, os dois com a bateria cheia marcada 100%.', 'h:repouso/satisfeita', 'nada da cena principal', 'analogia', 'analogia', 'quadro-analogia', transicao='corte'),
    F('u', 'Com as mãos, mostre o tamanho de duas colunas de dez colunas.', 'conjunto', 'Volta às duas barras, com duas colunas acesas em cada, paradas.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', 'contorno', 'barras', pausa=3, transicao='corte'),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Depois do aumento, a base mudou', [H, D, B], 'sala-de-aula', {D: 'dede-escola', B: 'debinha-escola'},
     ['tampinha', 'pote-de-reciclagem', 'barra-de-cem-por-cento', 'coluna-de-dez-por-cento', 'folha-de-contas', 'cartao-do-plano', 'barra-do-jogo'],
     'a barra do jogo inteira, cem por cento igual a duzentos, sem nenhuma coluna nova, com o cartão do plano ao lado', [
    F('w', 'A turma do Dedé e da Debinha junta tampinhas para a reciclagem. Na primeira semana, juntaram quinhentas.', 'conjunto', 'Sala de aula; um pote grande de tampinhas com 500 escrito na frente; Dedé e Debinha de uniforme ao lado. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'pote', 'situar', 'aparecer', 'cena'),
    F('e', 'Na segunda semana, o pote aumentou vinte por cento. Dez por cento de quinhentas são cinquenta, então vinte por cento são cem. O pote foi para seiscentas.', 'detalhe', 'A barra de 500 em dez colunas de 50; duas colunas novas, iguais, encostam no fim e a barra mostra 600.', '', 'barra', 'primeiro passo', 'aparecer', 'barra'),
    F('e', 'Depois, a turma doou vinte e cinco por cento do que tinha para outra escola.', 'detalhe', 'A barra de 600 fica parada.', '', 'barra', 'segundo passo', 'nenhum', 'barra'),
    F('c', 'Vinte e cinco por cento de quanto? Das quinhentas do começo ou das seiscentas de agora?', 'detalhe', 'Nada se mexe.', '', 'tudo', 'prever', alvo='barra', pausa=3, ancora='Das quinhentas do começo ou das seiscentas de agora?'),
    F('p', 'Das seiscentas. Depois do aumento, a base mudou: agora o cem por cento são seiscentas.', 'detalhe', 'A barra de 600 é redesenhada inteira como uma barra nova, com 100% embaixo.', '', 'barra', 'nomear a ideia', 'troca-estado', 'nova-barra'),
    F('e', 'A Debinha cortou a barra nova em quatro partes iguais, porque vinte e cinco por cento é um quarto. O Dedé fez a conta: um quarto de seiscentas são cento e cinquenta. Os dois tiraram cento e cinquenta, e ficaram quatrocentas e cinquenta tampinhas.', 'comparacao', 'Lado a lado: a barra nova da Debinha cortada em quatro partes de 150, com uma parte saindo, e a folha do Dedé com 600 e a conta do quarto; nos dois, 450.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez, com uma barra. O plano tem três passos: primeiro, aumentar vinte por cento; depois, fazer a nova base; e, por fim, tirar vinte e cinco por cento.', 'medio', 'Fusão para o palco do jogo da aula 13; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Aumentar 20%”, “Nova base”, “Tirar 25%”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'A barra toda é cem por cento e vale duzentos. Ela aumenta vinte por cento e, depois, perde vinte e cinco por cento do novo valor.', 'conjunto', 'Visual do jogo: a barra inteira com 100% = 200 embaixo, sem nenhuma coluna nova.', 'h:apontar-d/atencao', 'barra', 'apresentar o caso', 'aparecer', 'barra-do-jogo'),
    F('c', 'Quanto fica no fim?', 'conjunto', 'Nenhuma coluna acende nem sai.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'barra-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
   C('Olho no engano: aumento e desconto não se anulam', [H, D, B], 'papelaria', {D: 'dede-casa', B: 'debinha-casa'},
     ['caixa-de-lapis-de-cor', 'etiqueta-de-preco', 'barra-de-cem-por-cento', 'balao-de-pensamento'],
     'as duas barras, a de oitenta e a de cem, com o preço final de setenta e cinco, enquanto quem assiste explica em voz alta', [
    F('w', 'Na papelaria, uma caixa grande de lápis de cor custava oitenta reais. No mês passado, o preço subiu vinte e cinco por cento. Agora, entrou em promoção com vinte e cinco por cento de desconto.', 'conjunto', 'Balcão da papelaria; Debinha e Dedé olham uma caixa de lápis de cor com a etiqueta de R$ 80, que muda para R$ 100 e depois ganha uma faixa de desconto de 25%. Helena à esquerda.', 'h:apresentar/curiosa b:repouso d:repouso', 'caixa', 'situar', 'aparecer', 'cena'),
    V('b', 'Subiu vinte e cinco e desceu vinte e cinco: voltou!', 'conjunto', 'Debinha fala, apontando a etiqueta; um balão de pensamento sobre ela com a etiqueta de R$ 80; nada mais se mexe.', 'd:repouso', 'caixa', 'mostrar o engano', 'aparecer'),
    F('c', 'A caixa voltou mesmo a custar oitenta reais?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa b:repouso d:pensar', 'tudo', 'prever', alvo='balao', pausa=3),
    F('r', 'Não voltou. O aumento foi calculado sobre oitenta: um quarto de oitenta são vinte, e o preço foi para cem. Mas o desconto é sobre o preço novo, que é cem.', 'detalhe', 'A barra de 80 em quatro partes de 20 ganha mais uma parte e vira 100; depois a barra de 100 é redesenhada inteira, com 100% embaixo.', '', 'etiqueta', 'explicar o engano', 'troca-estado', 'barras'),
    F('n', 'Um quarto de cem são vinte e cinco. Cem menos vinte e cinco, setenta e cinco reais. A caixa ficou mais barata do que no começo.', 'detalhe', 'A barra de 100 em quatro partes de 25; uma parte sai e aparece R$ 75.', '', 'barra', 'contar junto', 'separar-juntar', 'barra-de-cem'),
    F('e', 'Então, quando vêm duas mudanças, a segunda usa o valor novo como base, e as duas não se anulam.', 'medio', 'O balão da Debinha some; ela faz cara de descoberta.', 'h:apresentar/satisfeita b:surpresa d:comemorar', 'barras', 'nomear a ideia', 'troca-estado', 'balao'),
    F('u', 'Explique em voz alta, como se fosse para a Debinha, por que o preço não voltou para oitenta reais.', 'medio', 'A cena parada nas barras, com R$ 75 no fim.', 'h:escuta/atencao b:repouso d:repouso', 'tudo', 'passar a vez', alvo='barras', pausa=3),
    X('u', 'Quando terminar, clique em Concluir aula.'),
   ]),
  ]),

 # ───────────── Aula 14 · escala (jogo: aula_con_escala)
 14: dict(
  objetivo='Medir um trecho no mapa a partir do zero da régua, usar a escala para saber quanto ele vale de verdade e passar de centímetros para metros.',
  clipes=[
   C('Cada centímetro do mapa vale muito mais', [H, D, Zp], 'parque-da-cidade', {D: 'dede-passeio'},
     ['mapa-das-trilhas', 'regua-de-escola', 'trecho-da-trilha', 'numeral-grande', 'analogia-carrinho-em-miniatura'],
     'a régua com o zero no começo da trilha e os cinco centímetros acesos, enquanto quem assiste mostra com os dedos', [
    F('w', 'O Dedé está na entrada do parque, olhando o mapa das trilhas. Embaixo do mapa está escrito: escala um para trezentos.', 'conjunto', 'Entrada do parque; Dedé de boné e mochila diante da placa com o mapa das trilhas; no canto do mapa, 1 : 300. Helena à esquerda.', 'h:apresentar/curiosa d:repouso', 'mapa', 'situar', 'aparecer', 'cena'),
    F('e', 'Isso quer dizer que cada centímetro do mapa vale trezentos centímetros de verdade. Cada centímetro do mapa vale muitos centímetros de verdade.', 'proximo', 'Um centímetro do mapa se destaca e, ao lado, uma fita comprida de 300 cm se estende pelo chão do parque.', 'h:apresentar/curiosa', 'mapa', 'nomear a ideia', 'comparar', 'centimetro-do-mapa'),
    F('c', 'O Dedé quer saber quanto mede a trilha até o lago. Por onde ele começa?', 'conjunto', 'No mapa, a trilha até o lago aparece em destaque, ainda sem régua.', 'h:escuta/curiosa d:pensar', 'tudo', 'prever', alvo='trilha', pausa=3, ancora='Por onde ele começa?'),
    F('n', 'Primeiro ele mede no mapa, com a régua. O zero da régua fica bem no começo da trilha, e ele lê onde a trilha termina: cinco centímetros.', 'detalhe', 'A régua desliza até o zero encostar no começo da trilha; os centímetros acendem um a um até o 5.', '', 'mapa', 'medir no mapa', 'contar', 'regua'),
    Z('Então eu chego ao lago com um pulinho só!', 'detalhe', 'O Zappy aparece no canto do mapa, longe da régua e da trilha, e dá um pulinho no ar.', '', 'régua', 'tentar o engano comum'),
    F('n', 'Calma, Zappy: os cinco centímetros são no mapa. Cada centímetro vale trezentos: trezentos, seiscentos, novecentos, mil e duzentos, mil e quinhentos. A trilha tem mil e quinhentos centímetros de verdade.', 'detalhe', 'Cada centímetro medido ganha uma etiqueta de 300 cm, uma de cada vez, e o total 1500 cm aparece grande.', 'z:pensando', 'régua', 'contar junto', 'contar', 'centimetros', ancora='Cada centímetro vale trezentos: trezentos, seiscentos, novecentos, mil e duzentos, mil e quinhentos.'),
    F('e', 'É como um carrinho em miniatura: cada centímetro do carrinho vale muitos centímetros do carro de verdade, e a escala da caixa diz quantos.', 'proximo', 'Desenho de 2 a 3 s: um carrinho de brinquedo na palma da mão ao lado de um carro de verdade, com a etiqueta 1 : 40 na caixinha.', 'h:repouso/satisfeita', 'nada da cena principal', 'analogia', 'analogia', 'quadro-analogia', transicao='corte'),
    F('u', 'Com os dedos, mostre o tamanho de cinco centímetros, como na régua do mapa.', 'conjunto', 'Volta ao mapa com a régua encostada e os cinco centímetros acesos.', 'h:escuta/atencao d:repouso', 'tudo', 'passar a vez', 'contorno', 'regua', pausa=3, transicao='corte'),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('De centímetros para metros', [H, D, B], 'sala-de-aula', {D: 'dede-escola', B: 'debinha-escola'},
     ['planta-da-escola', 'regua-de-escola', 'folha-de-contas', 'fita-de-um-metro', 'cartao-do-plano', 'mapa-do-jogo', 'segmento-do-jogo'],
     'o mapa do jogo com o segmento e a régua fora dele, a escala 1 : 2000 no canto e o cartão do plano ao lado', [
    F('w', 'Na sala, a Debinha e o Dedé estão olhando a planta da escola, na escala um para duzentos. O corredor mede oito centímetros na planta.', 'conjunto', 'Sala de aula; a planta da escola pregada no mural, com 1 : 200 no canto; Debinha aponta o corredor e Dedé segura a régua. Helena à esquerda.', 'h:apresentar/curiosa b:apontar-d d:repouso', 'planta', 'situar', 'aparecer', 'cena'),
    F('c', 'Quantos metros tem o corredor de verdade?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa b:pensar d:pensar', 'tudo', 'prever', alvo='planta', pausa=3),
    F('e', 'O Dedé fez em centímetros: oito vezes duzentos, mil e seiscentos centímetros. Depois lembrou que cem centímetros fazem um metro, então mil e seiscentos centímetros são dezesseis metros.', 'detalhe', 'A folha do Dedé: 8 × 200 = 1600 cm; embaixo, grupos de 100 cm viram 1 m cada, e aparece 16 m.', '', 'planta', 'mostrar a estratégia 1', 'aparecer', 'folha-do-dede'),
    F('e', 'A Debinha passou a escala para metros antes: duzentos centímetros são dois metros, então cada centímetro da planta vale dois metros. Oito centímetros, dezesseis metros.', 'comparacao', 'Lado a lado: a folha do Dedé e a planta da Debinha, em que cada centímetro do corredor ganha uma etiqueta de 2 m, até 16 m.', '', 'folha do Dedé', 'mostrar a estratégia 2', 'contar', 'planta-da-debinha'),
    F('p', 'Os dois chegaram a dezesseis metros. O que não pode faltar é lembrar que cem centímetros fazem um metro.', 'medio', 'Helena volta; atrás dela, uma fita de 1 m com 100 cm marcados.', 'h:apresentar/satisfeita', 'as duas estratégias', 'nomear a ideia', 'aparecer', 'fita-de-um-metro'),
    F('u', 'Agora é a sua vez, com um mapa. O plano tem três passos: primeiro, medir no mapa; depois, cada centímetro vale dois mil; e, por fim, passar a metros.', 'medio', 'Fusão para o palco do jogo da aula 14; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Medir no mapa”, “Cada cm vale 2000”, “Passar a metros”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'A escala é um para dois mil, e tem um trecho desenhado no mapa.', 'conjunto', 'Visual do jogo: o mapa com o segmento, a escala 1 : 2000 no canto e a régua fora do segmento.', 'h:apontar-d/atencao', 'mapa', 'apresentar o caso', 'aparecer', 'mapa-do-jogo'),
    F('c', 'Quantos metros esse trecho tem de verdade?', 'conjunto', 'A régua continua fora do segmento; nada é medido.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'segmento-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
   C('Olho no engano: um metro não tem dez centímetros', [H, D, B], 'entrada-do-zoologico', {D: 'dede-passeio', B: 'debinha-passeio'},
     ['mapa-do-zoologico', 'regua-de-escola', 'balao-de-pensamento', 'campo-de-futebol-desenhado', 'fita-de-um-metro'],
     'o mapa do zoológico com o caminho de setenta metros e a fita de um metro, enquanto quem assiste explica em voz alta', [
    F('w', 'No zoológico, o mapa tem escala um para mil. O caminho da girafa até o leão mede sete centímetros no mapa, então tem sete mil centímetros de verdade.', 'conjunto', 'Portão do zoológico; Dedé e Debinha diante do painel com o mapa, 1 : 1000 no canto; o caminho da girafa ao leão em destaque com 7 cm. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'mapa', 'situar', 'aparecer', 'cena'),
    F('t', 'Para passar para metros, o Dedé dividiu por dez.', 'conjunto', 'Um balão de pensamento sobre o Dedé com 7000 cm, uma seta e 700 m.', 'd:pensar b:repouso', 'mapa', 'mostrar o engano', 'aparecer', 'balao'),
    V('d', 'Nossa, são setecentos metros de caminho!', 'conjunto', 'Dedé fala, apontando o mapa; nada mais se mexe.', 'b:repouso', 'mapa', 'mostrar o engano'),
    F('c', 'Setecentos metros parece certo para um caminho dentro do zoológico?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:repouso b:pensar', 'tudo', 'prever', alvo='balao', pausa=3),
    F('r', 'Parece demais. Setecentos metros seriam uns sete campos de futebol enfileirados. O engano é que um metro tem cem centímetros, e não dez.', 'detalhe', 'Ao lado do balão, sete campos de futebol desenhados em fila; depois uma fita de 1 m com 100 cm marcados ganha contorno.', '', 'balão', 'explicar o engano', 'contorno', 'fita-de-um-metro'),
    F('n', 'Então são sete mil centímetros em grupos de cem: setenta metros.', 'detalhe', 'Os 7000 cm se juntam em grupos de 100 cm e aparece 70 m grande.', '', 'mapa', 'contar junto', 'separar-juntar', 'metros'),
    F('e', 'Por isso, depois de converter, pergunte se o tamanho faz sentido: um caminho no zoológico não tem sete campos de futebol.', 'medio', 'O balão do Dedé some; ele faz cara de descoberta e a Debinha sorri.', 'h:apresentar/satisfeita d:surpresa b:comemorar', 'mapa', 'nomear a ideia', 'troca-estado', 'balao'),
    F('u', 'Explique em voz alta, como se fosse para o Dedé, quantos centímetros tem um metro e por que isso muda a resposta.', 'medio', 'A cena parada no mapa com 70 m e a fita de um metro.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', alvo='mapa', pausa=3),
    X('u', 'Quando terminar, clique em Concluir aula.'),
   ]),
  ]),

 # ───────────── Aula 15 · o pior caso (jogo: aula_con_caixas)
 15: dict(
  objetivo='Garantir um resultado montando o pior caso, com o máximo permitido em cada caixa sem passar do limite, e acrescentando mais uma.',
  clipes=[
   C('Garantir é pensar no pior caso', [H, D, Zp], 'quermesse', {D: 'dede-casa'},
     ['saco-de-sorteio', 'bolinha-vermelha', 'bolinha-azul', 'numeral-grande', 'analogia-guarda-chuva-na-mochila'],
     'as quatro bolinhas do pior caso, duas vermelhas e duas azuis, fora do saco, enquanto quem assiste mostra nos dedos', [
    F('w', 'Na quermesse da escola, o Dedé tira bolinhas de um saco de pano sem olhar. Dentro tem bolinhas vermelhas e azuis, muitas de cada cor.', 'conjunto', 'Barraca da quermesse; Dedé com a mão dentro de um saco de pano; ao lado, uma bolinha vermelha e uma azul de amostra. Helena à esquerda.', 'h:apresentar/curiosa d:repouso', 'saco', 'situar', 'aparecer', 'cena'),
    F('c', 'Quantas bolinhas ele precisa tirar para ter certeza de pegar três da mesma cor?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:pensar', 'tudo', 'prever', alvo='saco', pausa=3),
    Z('Eu tiro três bolinhas e pronto, todas da mesma cor!', 'conjunto', 'O Zappy aparece ao lado da barraca, longe do saco, e fala, animado.', 'h:escuta/curiosa d:repouso', 'saco', 'tentar o engano comum'),
    F('e', 'Com sorte, Zappy, três bolinhas já bastam. Mas sorte não é certeza. Para garantir, a gente imagina o pior que pode acontecer.', 'detalhe', 'Três bolinhas vermelhas saem do saco e depois voltam para dentro.', '', 'saco', 'separar sorte de certeza', 'troca-estado', 'bolinhas'),
    F('n', 'O pior caso é sair o máximo sem formar três: duas vermelhas e duas azuis. São quatro bolinhas, e ainda não tem três da mesma cor.', 'detalhe', 'Saem do saco duas vermelhas e duas azuis, uma de cada vez, e ficam em duas filas de duas.', '', 'saco', 'montar o pior caso', 'contar', 'pior-caso'),
    F('p', 'A próxima bolinha só pode ser vermelha ou azul, e qualquer uma completa três. Então cinco bolinhas garantem. Para garantir, monte o pior caso e depois ponha mais uma.', 'detalhe', 'Uma quinta bolinha sai do saco com um ponto de interrogação; ela fica vermelha numa versão e azul na outra, e nas duas uma fila chega a três.', '', 'pior caso', 'nomear a ideia', 'aparecer', 'quinta-bolinha'),
    F('e', 'É como pôr o guarda-chuva na mochila num dia de sol: quem quer garantir se prepara para o caso mais difícil.', 'proximo', 'Desenho de 2 a 3 s: uma mochila aberta com um guarda-chuva dentro, sob um céu de sol com uma nuvem pequena.', 'h:repouso/satisfeita', 'nada da cena principal', 'analogia', 'analogia', 'quadro-analogia', transicao='corte'),
    F('u', 'E se ele quisesse só duas da mesma cor? Mostre nos dedos quantas bolinhas garantem.', 'conjunto', 'Volta ao saco, com as bolinhas guardadas dentro.', 'h:escuta/atencao d:pensar', 'tudo', 'passar a vez', 'contorno', 'saco', pausa=3, transicao='corte'),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Encher todas até o limite', [H, D, B], 'sala-mesa', {D: 'dede-casa', B: 'debinha-casa'},
     ['carta-de-baralho', 'monte-de-cartas', 'numeral-grande', 'cartao-do-plano', 'caixa-do-jogo', 'peca-do-jogo'],
     'as duas caixas vazias do jogo e as peças fora delas, com o cartão do plano ao lado: a pergunta fica com quem assiste', [
    F('w', 'Na mesa da sala, a Debinha distribui cartas em cinco montes, de qualquer jeito, sem olhar.', 'conjunto', 'Mesa da sala; Debinha solta cartas em cinco montes; Dedé ao lado. Helena à esquerda.', 'h:apresentar/curiosa b:repouso d:sentado', 'montes', 'situar', 'aparecer', 'cena'),
    F('c', 'Quantas cartas garantem que algum monte fique com três?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa b:pensar d:pensar', 'tudo', 'prever', alvo='montes', pausa=3),
    F('e', 'O Dedé testou: soltou seis cartas e, nessa vez, um monte ficou com três. Mas foi sorte, e da próxima vez pode não acontecer.', 'detalhe', 'Seis cartas caem e um monte fica com três; a cena volta e as mesmas seis cartas caem espalhadas, nenhum monte com três.', '', 'montes', 'mostrar a estratégia 1', 'troca-estado', 'montes'),
    F('n', 'A Debinha montou o pior caso: duas cartas em cada monte, o máximo sem chegar a três. Cinco montes com duas são dez cartas, e nenhum monte tem três.', 'detalhe', 'Duas cartas entram em cada um dos cinco montes, um de cada vez, e aparece 10.', '', 'montes', 'mostrar a estratégia 2', 'contar', 'pior-caso'),
    F('p', 'Aí, mais uma carta cai em algum monte que já tem duas e faz três. Então onze cartas garantem.', 'detalhe', 'Uma carta a mais cai num dos montes, que pulsa com três.', '', 'outros montes', 'mostrar o resultado', 'aparecer', 'monte-com-tres'),
    F('e', 'Testar mostra que pode dar certo. O pior caso mostra que sempre dá certo, porque o pior caso enche todas as caixas até o limite, sem passar.', 'comparacao', 'Lado a lado: os montes da sorte do Dedé e os cinco montes de duas da Debinha, com a carta a mais.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez, com peças e caixas. O plano tem três passos: primeiro, o pior caso, com três em cada caixa; depois, mais uma; e, por fim, contar.', 'medio', 'Fusão para o palco do jogo da aula 15; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Pior caso: 3 em cada”, “Mais uma”, “Contar”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'São duas caixas, e você quer ter certeza de que alguma fique com quatro peças.', 'conjunto', 'Visual do jogo: duas caixas vazias e as peças fora delas.', 'h:apontar-d/atencao', 'caixas', 'apresentar o caso', 'aparecer', 'caixas-do-jogo'),
    F('c', 'Quantas peças garantem quatro numa mesma caixa?', 'conjunto', 'Nenhuma peça entra nas caixas.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'caixas-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
   C('Olho no engano: basta uma caixa', [H, D, B], 'quermesse', {D: 'dede-casa', B: 'debinha-casa'},
     ['balde-colorido', 'bolinha-de-pingue-pongue', 'balao-de-pensamento', 'numeral-grande'],
     'os quatro baldes com quatro bolinhas e a bolinha a mais fazendo cinco num deles, enquanto quem assiste explica em voz alta', [
    F('w', 'Na quermesse, as bolinhas de pingue-pongue caem em quatro baldes. Ganha um prêmio quando algum balde fica com cinco bolinhas.', 'conjunto', 'Barraca da quermesse com quatro baldes coloridos em fila; Dedé segura uma cesta de bolinhas; Debinha ao lado. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'baldes', 'situar', 'aparecer', 'cena'),
    V('d', 'Para garantir, cada balde precisa de cinco bolinhas!', 'conjunto', 'Dedé fala, olhando os quatro baldes vazios; nada mais se mexe.', 'b:repouso', 'baldes', 'mostrar o engano', tom='[confident, clear, unhurried voice]'),
    F('t', 'Quatro baldes com cinco, vinte bolinhas.', 'conjunto', 'Um balão de pensamento sobre o Dedé com os quatro baldes cheios, cinco em cada, e o número 20.', 'd:pensar b:repouso', 'baldes', 'mostrar o engano', 'aparecer', 'balao'),
    F('c', 'Precisa mesmo de vinte bolinhas?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:repouso b:pensar', 'tudo', 'prever', alvo='balao', pausa=3),
    F('r', 'Não precisa. O prêmio pede cinco em algum balde, e não em todos. O pior caso é quatro em cada balde, o máximo sem chegar a cinco: dezesseis bolinhas.', 'detalhe', 'Quatro bolinhas caem em cada balde, um de cada vez, e aparece 16; nenhum balde tem cinco.', '', 'baldes', 'explicar o engano', 'contar', 'pior-caso'),
    F('p', 'Mais uma bolinha cai num balde que já tem quatro e faz cinco. Então dezessete bolinhas garantem o prêmio.', 'detalhe', 'Uma bolinha a mais cai num balde, que pulsa com cinco; aparece 17.', '', 'outros baldes', 'contar junto', 'aparecer', 'balde-com-cinco'),
    F('e', 'Então, para garantir em alguma caixa, encha todas até o limite e ponha mais uma. Encher todas com o número pedido é passar do ponto.', 'medio', 'O balão do Dedé some; ele faz cara de descoberta.', 'h:apresentar/satisfeita d:surpresa b:comemorar', 'baldes', 'nomear a ideia', 'troca-estado', 'balao'),
    F('u', 'Explique em voz alta, como se fosse para o Dedé, por que não precisa encher todos os baldes com cinco.', 'medio', 'A cena parada nos quatro baldes, um deles com cinco.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', alvo='baldes', pausa=3),
    X('u', 'Quando terminar, clique em Concluir aula.'),
   ]),
  ]),
}
