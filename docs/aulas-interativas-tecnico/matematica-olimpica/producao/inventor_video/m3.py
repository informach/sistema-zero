"""Inventor, módulo 3: aulas 9 a 12 (a sobra no ciclo, a reta na malha, ângulos por triângulos, área e contorno).

O Zappy entra na aula 9, clipe 2 (tenta a música número zero), e na aula 10, clipe 1 (pergunta se a relação dos
quadrados vale em qualquer triângulo). O Dedé ou a Debinha falam em um clipe por aula: a aposta do clipe 1 (aulas
9, 11 e 12) ou o engano do clipe 3 (aula 10).
"""
from . import B, C, D, F, H, V, X, Z, Zp

FIGURINOS = {
    'dede-inventor-maker': ('Dedé', 'Avental de lona azul-marinho do clube de robótica sobre a camisa vermelha aberta, crachá do clube, jeans e tênis vermelho', '**falta**'),
    'debinha-inventor-maker': ('Debinha', 'Avental de lona azul-marinho do clube de robótica sobre a camiseta rosa, crachá do clube, saia rosa-escuro com legging e tênis rosa; o cabelo de sempre preso atrás com uma presilha, a franja solta', '**falta**'),
}

CENARIOS = {
    'onibus-da-excursao': 'Interior de um ônibus de excursão escolar: dois bancos lado a lado de frente para a câmera, janela com estrada e árvores passando, mochilas no bagageiro; a vista de frente da tela do celular com a playlist',
    'praca-do-bairro': 'Praça do bairro com gramado aberto, céu amplo, um banco de madeira usado como bancada, varetas, papel de seda e um carretel de linha; a vista de cima do banco com as pipas',
    'praca-do-coreto': 'Praça com um coreto de dez lados no centro, piso de ladrilhos visto de cima com os dez cantos marcados, bancos e árvores em volta',
    'palco-da-escola': 'Auditório da escola visto da plateia: palco retangular de madeira em placas quadradas, cortina recolhida, uma fita de LED desligada enrolada no canto e a planta do palco presa num cavalete; a vista de cima do chão do palco em malha de placas',
}

AULAS = {
 # ───────────── Aula 9 · a sobra no ciclo (jogo: aula_con_ciclo, com previsão e "Por quê?")
 9: dict(
  objetivo='Achar o que fica numa posição distante de uma sequência que se repete, pulando blocos inteiros e olhando a sobra, e explicar por que sobra zero cai no último lugar do bloco.',
  rever=('No vídeo: ache o bloco que se repete, pule de bloco em bloco e veja quanto sobra.',
         'No vídeo: resto zero quer dizer que o bloco fechou, então a posição cai no último do bloco.'),
  clipes=[
   C('A cor do segundo cinquenta', [H, D], 'quarto-do-dede-inventor', {D: 'dede-inventor'},
     ['fita-de-led', 'notebook', 'quadro-de-investigacao', 'reta-numerada', 'arco-de-bloco', 'numeral-grande'],
     'a reta numerada com os doze blocos marcados, a sobra de dois acesa e a escrita 50 = 12 × 4 + 2, parados, enquanto quem assiste diz a cor do segundo cinquenta e três', [
    F('w', 'O Dedé instalou no quarto uma fita de LED que troca de cor a cada segundo, sempre na mesma ordem: azul, verde, roxo e amarelo.', 'conjunto', 'Quarto do Dedé; ele sentado à escrivaninha; acima dela, a fita de LED acende as quatro cores na ordem falada. Helena à esquerda.', 'h:apresentar/curiosa d:sentado', 'fita', 'situar', 'aparecer', 'cena'),
    F('e', 'Ele quer programar um efeito para o segundo cinquenta e precisa saber que cor vai estar acesa nessa hora.', 'detalhe', 'O quadro de investigação aparece ao lado da fita, com as áreas Problema, Hipótese e Teste; na área Problema, “segundo 50: ?”.', '', 'fita', 'apresentar o problema', 'aparecer', 'quadro-de-investigacao'),
    F('c', 'Que cor você aposta para o segundo cinquenta?', 'conjunto', 'Nada se mexe; a área Hipótese, vazia, pulsa.', 'h:escuta/curiosa d:pensar', 'tudo', 'levantar uma hipótese', 'lugar-vazio', 'hipotese', pausa=3),
    V('d', 'Aposto no azul: cinquenta é um número redondo.', 'conjunto', 'Dedé fala, virado para a fita; na área Hipótese aparece “azul?”; nada mais se mexe.', 'h:escuta/curiosa', 'quadro', 'registrar a hipótese', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('e', 'Para testar sem esperar cinquenta segundos, ache o bloco que se repete, pule de bloco em bloco e veja quanto sobra.', 'detalhe', 'Embaixo da fita, um arco envolve as quatro primeiras cores.', '', 'quadro', 'planejar o teste', 'contorno', 'bloco'),
    F('n', 'O bloco tem quatro cores, então os blocos fecham no quatro, no oito, no doze, e assim por diante. O último que cabe antes do cinquenta fecha no quarenta e oito, depois de doze blocos.', 'detalhe', 'Uma reta numerada de 0 a 50; arcos de quatro em quatro acendem até o 48, com o número de blocos contando em cima.', '', 'fita', 'pular blocos', 'contar', 'reta'),
    F('n', 'Do quarenta e oito até o cinquenta, sobram dois segundos: a segunda cor do bloco, o verde.', 'detalhe', 'O trecho do 49 ao 50 acende; acima dele, as duas primeiras cores do bloco, azul e verde, com o verde contornado.', '', 'arcos', 'ver a sobra', 'contorno', 'sobra'),
    F('n', 'Dá para escrever tudo numa linha: cinquenta é igual a doze vezes quatro, mais dois. O doze conta os blocos inteiros, o quatro é o tamanho do bloco, e o dois é a sobra, que diz o lugar dentro do bloco.', 'detalhe', 'Embaixo da reta, 50 = 12 × 4 + 2; cada número ganha um rótulo curto: blocos, tamanho do bloco, sobra.', '', 'reta', 'notação com significado', 'aparecer', 'notacao'),
    F('t', 'A aposta no azul não resistiu ao teste: número redondo não decide nada, quem decide é a sobra.', 'medio', 'Helena de volta; atrás dela, o quadro com “azul?” riscado e “verde” na área Teste.', 'h:apresentar/atencao d:surpresa', 'quadro', 'separar aposta e teste', 'troca-estado', 'hipotese'),
    F('u', 'Diga em voz alta que cor vai estar acesa no segundo cinquenta e três.', 'detalhe', 'A reta parada, com os doze blocos e a sobra de dois marcados.', 'h:escuta/atencao', 'tudo', 'passar a vez', 'lugar-vazio', 'reta', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Quando não sobra nada', [H, D, B, Zp], 'onibus-da-excursao', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['celular', 'caixinha-de-som', 'capa-de-musica', 'reta-numerada', 'arco-de-bloco', 'folha-de-contas', 'cartao-do-plano', 'figura-do-jogo'],
     'a fila de estrela, círculo e quadrado do jogo, com a casa 52 vazia e o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'No ônibus da excursão, a Debinha pôs a playlist da turma para repetir: são cinco músicas, sempre na mesma ordem.', 'conjunto', 'Ônibus da excursão; Debinha e Dedé sentados lado a lado; na tela do celular dela, cinco capas numeradas de 1 a 5. Helena à esquerda.', 'h:apresentar/curiosa b:sentado d:sentado', 'celular', 'situar', 'aparecer', 'cena'),
    F('c', 'A viagem vai durar trinta e cinco músicas. Qual música vai tocar por último, quando o ônibus chegar?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa b:pensar d:pensar', 'tudo', 'prever', alvo='playlist', pausa=3, ancora='Qual música vai tocar por último, quando o ônibus chegar?'),
    F('e', 'O Dedé contou de cinco em cinco nos dedos: cinco, dez, quinze, até trinta e cinco. Cada número desses fecha um bloco, então a música trinta e cinco é a última do bloco, a quinta.', 'comparacao', 'Na metade esquerda, uma reta de 0 a 35 com arcos de cinco em cinco; o último arco fecha exatamente no 35, que ganha contorno.', '', 'celular', 'mostrar a estratégia 1', 'contar', 'reta-do-dede'),
    F('e', 'A Debinha dividiu: trinta e cinco dividido por cinco dá sete, e não sobra nada.', 'comparacao', 'Na metade direita, na mesma altura, a folha de contas da Debinha com 35 = 7 × 5 + 0; o 0 ganha contorno.', '', 'reta do Dedé', 'mostrar a estratégia 2', 'aparecer', 'conta-da-debinha'),
    Z('Não sobrou nada, então vai tocar a música número zero?', 'comparacao', 'O Zappy aparece no encosto do banco da frente, longe da reta e da conta, e fala.', 'h:escuta/curiosa d:repouso b:pensar', 'as duas metades', 'tentar o engano comum'),
    F('c', 'Não existe música zero, Zappy. Sobrar zero quer dizer que a música é a primeira do bloco, ou a última?', 'comparacao', 'As duas metades paradas; o 0 da conta pulsa.', 'h:escuta/curiosa', 'tudo', 'comparar estratégias', 'lugar-vazio', 'conta-da-debinha', pausa=3, ancora='Sobrar zero quer dizer que a música é a primeira do bloco, ou a última?'),
    F('p', 'A última. Resto zero quer dizer que o bloco fechou, então a posição cai no último do bloco.', 'comparacao', 'O último arco da reta do Dedé e o 0 da conta da Debinha acendem juntos; a quinta capa da playlist ganha contorno.', '', 'as duas estratégias', 'nomear a ideia', 'comparar', 'duas-estrategias'),
    F('e', 'A contagem do Dedé mostra o porquê, e a divisão da Debinha é mais rápida com números grandes.', 'comparacao', 'Embaixo da reta, o rótulo “Mostra o porquê”; embaixo da conta, “Rápida com números grandes”.', '', 'as duas estratégias', 'comparar estratégias', 'aparecer', 'duas-estrategias'),
    F('u', 'Agora é a sua vez. O plano tem três passos: achar o bloco, pular blocos e ver a sobra.', 'medio', 'Fusão para o palco do jogo da aula 9; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Achar o bloco”, “Pular blocos”, “Ver a sobra”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'A fila é estrela, círculo e quadrado, e a pergunta é a posição cinquenta e dois.', 'conjunto', 'Visual do jogo: a fila de estrela, círculo e quadrado, com a casa 52 vazia, sem nenhum bloco marcado.', 'h:apontar-d/atencao', 'fila', 'apresentar o caso', 'aparecer', 'fila-do-jogo'),
    F('c', 'Antes de pular, aposte: a posição cinquenta e dois cai no começo, no meio ou no fim de um bloco?', 'conjunto', 'Nenhum bloco é marcado; a casa 52 pulsa.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'casa-52', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
   C('Olho no raciocínio: par não decide', [H, D, B], 'quadra-da-escola', {D: 'dede-inventor-esporte', B: 'debinha-inventor-esporte'},
     ['calendario-de-treino', 'bola-de-volei', 'balao-de-pensamento', 'arco-de-bloco', 'numeral-grande'],
     'o calendário com os blocos de três marcados e o dia 28 no começo de um bloco, enquanto quem assiste explica em voz alta', [
    F('w', 'O time de vôlei do Dedé reveza três treinos, um por dia: saque, defesa e ataque, sempre nessa ordem. O dia primeiro do mês foi de saque.', 'conjunto', 'Quadra da escola; Dedé de camiseta de time segura um calendário de treinos; Debinha quica a bola ao lado. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'calendário', 'situar', 'aparecer', 'cena'),
    F('t', 'O Dedé quer saber o treino do dia vinte e oito. Ele pensou: o dia dois foi de defesa, e vinte e oito também é par, então vai ser defesa.', 'conjunto', 'Um balão de pensamento sobre o Dedé: “2 é par → defesa”, “28 é par → defesa”.', 'd:pensar b:repouso', 'calendário', 'mostrar o engano', 'aparecer', 'balao'),
    F('c', 'Onde está a falha no raciocínio do Dedé?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:repouso b:pensar', 'tudo', 'localizar a falha', alvo='balao', pausa=3),
    F('r', 'O bloco tem três treinos, e não dois. Par ou ímpar só decide quando o bloco tem duas coisas; aqui, quem decide é a sobra na divisão por três.', 'detalhe', 'O calendário de frente; arcos envolvem os dias de três em três: 1 a 3, 4 a 6, e assim por diante.', '', 'balão', 'explicar o engano', 'contorno', 'calendario'),
    F('n', 'O dia vinte e sete fecha nove blocos, então o dia vinte e oito é o primeiro do bloco seguinte: saque.', 'detalhe', 'O arco do 25 ao 27 fecha o nono bloco; o 28 acende no começo do arco seguinte, com o desenho do saque.', '', 'arcos anteriores', 'ver a sobra', 'contorno', 'dia-28'),
    F('p', 'E o dia quatro, que também é par, foi de saque, e não de defesa. Esse caso sozinho já derrubava a regra do par: é um contraexemplo.', 'detalhe', 'O dia 4 pisca no calendário com o desenho do saque; o rótulo “contraexemplo” aparece ao lado.', '', 'calendário', 'nomear o contraexemplo', 'contorno', 'dia-4'),
    F('e', 'Para achar o lugar dentro de um bloco, divida pelo tamanho do bloco e olhe a sobra.', 'conjunto', 'O balão some; Dedé olha o calendário e faz cara de descoberta; Debinha aponta o dia 4.', 'h:apresentar/satisfeita d:surpresa b:apontar-d', 'calendário', 'mostrar o resultado', 'troca-estado', 'balao'),
    F('u', 'Explique em voz alta, como se fosse para o Dedé, por que o par ou ímpar não serve para um bloco de três.', 'medio', 'A cena parada no calendário com os blocos de três marcados.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', alvo='calendario', pausa=3),
    X('u', 'Quando terminar, clique em Concluir aula.'),
   ]),
  ]),

 # ───────────── Aula 10 · a reta na malha (jogo: aula_inv_malha, com previsão e "Por quê?")
 10: dict(
  objetivo='Localizar pontos na malha pelo par de números (quanto andar para a direita e quanto subir), comparar a reta com o caminho pela malha e prever o que acontece com a reta quando o triângulo é ampliado.',
  rever=('No vídeo: o primeiro número diz quanto andar para a direita, e o segundo, quanto subir. A reta é mais curta que o caminho pela malha.',
         'No vídeo: quando o triângulo é ampliado, todos os lados crescem na mesma proporção.'),
  clipes=[
   C('O voo do drone', [H, D, B, Zp], 'laboratorio-maker', {D: 'dede-inventor-maker', B: 'debinha-inventor-maker'},
     ['drone', 'tapete-quadriculado', 'robo-de-rodinhas', 'barbante', 'quadro-de-investigacao', 'quadrado-nos-lados', 'numeral-grande'],
     'a vista de cima do tapete com o caminho em L de sete quadrados, o barbante de cinco e os três quadrados nos lados, parados, enquanto quem assiste mostra os dois caminhos no ar', [
    F('w', 'No clube de robótica, a Debinha testa um drone de entrega sobre um tapete quadriculado.', 'conjunto', 'Laboratório maker; um tapete quadriculado no chão, o drone pousado num canto e uma casinha de papelão na outra ponta; Debinha com o controle, Dedé ao lado. Helena à esquerda.', 'h:apresentar/curiosa b:repouso d:repouso', 'tapete', 'situar', 'aparecer', 'cena'),
    F('n', 'No programa, cada lugar tem um endereço com dois números: a base é o ponto zero, zero, e a casa de entrega é o ponto três, quatro. O primeiro número diz quanto andar para a direita, e o segundo, quanto subir.', 'superior', 'Vista de cima do tapete: os eixos com as marcas 0 a 5, uma seta para a direita e uma para cima; os rótulos (0, 0) na base e (3, 4) na casa aparecem quando falados.', '', 'tapete', 'notação com significado', 'aparecer', 'enderecos'),
    F('e', 'Um robô preso às linhas do tapete anda três e depois quatro: sete quadrados. O drone voa reto.', 'superior', 'O caminho em L acende, três quadrados para a direita e quatro para cima, com 7 no fim; uma linha tracejada liga a base à casa.', '', 'endereços', 'apresentar o problema', 'trajeto', 'caminho-em-L'),
    F('c', 'O voo em linha reta tem quantos quadrados? Faça a sua aposta.', 'superior', 'Nada se mexe; a área Hipótese do quadro de investigação, ao lado, pulsa.', '', 'tudo', 'levantar uma hipótese', 'lugar-vazio', 'hipotese', pausa=3),
    F('n', 'A Debinha esticou um barbante da base até a casa e o deitou na borda do tapete: cinco quadrados.', 'superior', 'Um barbante vermelho cobre a linha tracejada e depois gira até ficar deitado sobre a borda, marcando 5.', '', 'caminho em L', 'testar', 'mover', 'barbante'),
    F('p', 'A reta é mais curta que o caminho pela malha: cinco contra sete, porque ela corta o canto.', 'superior', 'O caminho em L, com 7, e o barbante, com 5, lado a lado na mesma escala.', '', 'tapete', 'nomear a ideia', 'comparar', 'dois-caminhos'),
    F('i', 'E uma curiosidade: desenhe um quadrado em cada lado do triângulo. Nove quadradinhos e dezesseis quadradinhos, juntos, dão vinte e cinco, exatamente o quadrado do lado inclinado.', 'detalhe', 'Sobre cada lado do triângulo nasce um quadrado quadriculado; os quadradinhos se contam, 9 e 16, e depois os 25 do quadrado inclinado.', '', 'triângulo', 'mostrar uma relação', 'contar', 'quadrados'),
    Z('Isso funciona em qualquer triângulo, ou só nesse do drone?', 'detalhe', 'O Zappy pousa no drone, longe dos quadrados, e fala.', '', 'quadrados', 'fazer a pergunta de quem assiste'),
    F('t', 'Boa pergunta, Zappy! Vale em todo triângulo com um canto reto, e você vai estudar essa relação com calma mais adiante.', 'medio', 'Helena de volta; atrás dela, o triângulo com os três quadrados, parado.', 'h:apresentar/atencao z:pensando', 'quadrados', 'o limite do que se mostrou', 'nenhum', 'cena'),
    F('u', 'Com o dedo no ar, mostre o caminho do robô e o voo do drone, e diga qual é mais curto.', 'superior', 'A vista de cima do tapete, parada, com os dois caminhos.', 'h:escuta/atencao', 'tudo', 'passar a vez', 'contorno', 'dois-caminhos', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('O mesmo triângulo, maior', [H, D, B], 'quarto-do-dede-inventor', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['notebook', 'mapa-em-malha', 'dragao-do-jogo', 'quadrado-nos-lados', 'triangulo-ampliado', 'cartao-do-plano', 'malha-do-jogo'],
     'a malha do jogo com A em (0, 0) e B em (12, 16), sem nenhum caminho traçado, com o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'Na fase do Dedé, um dragão voa reto do castelo, no ponto zero, zero, até a torre, no ponto seis, oito.', 'conjunto', 'Quarto do Dedé; no notebook, um mapa em malha com o castelo no canto, a torre em (6, 8) e o dragão; Debinha sentada ao lado. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:sentado', 'notebook', 'situar', 'aparecer', 'cena'),
    F('c', 'Quantos quadrados tem o voo do dragão?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'prever', alvo='voo', pausa=3),
    F('e', 'A Debinha desenhou os quadrados nos lados: trinta e seis e sessenta e quatro quadradinhos, cem ao todo, e o quadrado de cem tem lado dez.', 'comparacao', 'Na metade esquerda, o triângulo de lados 6 e 8 com um quadrado em cada lado: 36, 64 e o inclinado com 100; embaixo, lado 10.', '', 'mapa', 'mostrar a estratégia 1', 'contar', 'quadrados-da-debinha'),
    F('e', 'O Dedé reconheceu o triângulo do drone, com tudo dobrado: se os lados dobram, a reta também dobra, dez.', 'comparacao', 'Na metade direita, na mesma escala, o triângulo 3, 4 e 5 e, ao lado, o mesmo triângulo ampliado duas vezes, com 6, 8 e 10.', '', 'quadrados da Debinha', 'mostrar a estratégia 2', 'copiar', 'triangulos-do-dede'),
    F('c', 'Os quadrados da Debinha ficaram quatro vezes maiores que os do drone. Por que a reta só dobrou?', 'comparacao', 'As duas metades paradas.', '', 'tudo', 'comparar estratégias', alvo='duas-estrategias', pausa=3, ancora='Por que a reta só dobrou?'),
    F('p', 'Porque, quando o triângulo é ampliado, todos os lados crescem na mesma proporção. Quem fica quatro vezes maior é a área de cada quadrado.', 'comparacao', 'O quadrado de lado 3 é coberto por quatro cópias de si mesmo dentro do quadrado de lado 6, enquanto o lado só dobra.', '', 'triângulos do Dedé', 'nomear a ideia', 'comparar', 'quadrados-da-debinha'),
    F('e', 'O atalho do Dedé só serve para um triângulo ampliado; os quadrados da Debinha servem para qualquer canto reto.', 'comparacao', 'Embaixo dos triângulos, o rótulo “Só se for ampliado”; embaixo dos quadrados, “Qualquer canto reto”.', '', 'as duas estratégias', 'comparar estratégias', 'aparecer', 'duas-estrategias'),
    F('u', 'Agora é a sua vez, numa malha em que cada quadrado vale quatro. O plano tem três passos: andar até B, olhar os dois lados e achar a reta de A até B.', 'medio', 'Fusão para o palco do jogo da aula 10; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Andar até B”, “Os dois lados”, “A reta AB”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('c', 'A está no ponto zero, zero, e B no ponto doze, dezesseis. Antes de andar, aposte: a reta de A até B é menor, igual ou maior que doze mais dezesseis?', 'conjunto', 'Visual do jogo: a malha com A em (0, 0) e B em (12, 16), sem nenhum caminho traçado.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'malha-do-jogo', pausa=3, ancora='Antes de andar, aposte: a reta de A até B é menor, igual ou maior que doze mais dezesseis?'),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
   C('Olho no raciocínio: a vareta da pipa grande', [H, D, B], 'praca-do-bairro', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['pipa', 'vareta', 'papel-de-seda', 'balao-de-pensamento', 'quadrado-nos-lados', 'numeral-grande'],
     'a pipa pequena e a pipa grande na mesma escala, com a vareta de um metro dentro da grande, enquanto quem assiste explica em voz alta', [
    F('w', 'A Debinha fez uma pipa com uma vareta atravessada de canto a canto, de cinquenta centímetros. Agora ela quer uma pipa maior, com a largura e a altura dobradas.', 'conjunto', 'Praça do bairro; Debinha no banco com uma pipa pronta e varetas soltas; Dedé segura o carretel. Helena à esquerda.', 'h:apresentar/curiosa b:repouso d:repouso', 'pipa', 'situar', 'aparecer', 'cena'),
    F('t', 'Ela lembrou que, quando o tamanho dobra, a área fica quatro vezes maior.', 'conjunto', 'Um balão de pensamento sobre a Debinha com “área × 4”.', 'b:pensar d:repouso', 'pipa', 'mostrar o engano', 'aparecer', 'balao'),
    V('b', 'Então a vareta também quadruplica: vou comprar uma de dois metros.', 'conjunto', 'Debinha fala, segurando a vareta velha; no balão aparece 50 cm × 4 = 2 m; nada mais se mexe.', 'd:repouso', 'pipa', 'mostrar o engano', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('c', 'Será que a vareta de dois metros serve na pipa nova?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa b:repouso d:pensar', 'tudo', 'localizar a falha', alvo='balao', pausa=3),
    F('r', 'Não serve. Numa ampliação, todo comprimento dobra junto: a largura, a altura e também a vareta de canto a canto. Quem fica quatro vezes maior é o papel, porque ele cobre uma área.', 'detalhe', 'A pipa pequena e a grande lado a lado, na mesma escala; a pipa pequena cabe quatro vezes dentro da grande, e a vareta grande tem o comprimento de duas varetas pequenas.', '', 'balão', 'explicar o engano', 'comparar', 'pipas'),
    F('n', 'Então a vareta nova tem cem centímetros, um metro. A de dois metros sairia muito para fora da pipa.', 'detalhe', 'A vareta de 1 m encaixa de canto a canto na pipa grande; uma vareta de 2 m, tracejada, passa da borda.', '', 'pipa pequena', 'conferir', 'troca-estado', 'vareta'),
    F('p', 'Comprimento dobra, área quadruplica: são medidas diferentes, que crescem de jeitos diferentes.', 'medio', 'O balão da Debinha some; ela faz cara de descoberta e pega a vareta certa; Dedé sorri.', 'h:apresentar/satisfeita b:surpresa d:repouso', 'pipas', 'nomear a ideia', 'troca-estado', 'balao'),
    F('u', 'Explique em voz alta, como se fosse para a Debinha, por que a vareta dobra e o papel fica quatro vezes maior.', 'medio', 'A cena parada nas duas pipas, na mesma escala.', 'h:escuta/atencao b:repouso d:repouso', 'tudo', 'passar a vez', alvo='pipas', pausa=3),
    X('u', 'Quando terminar, clique em Concluir aula.'),
   ]),
  ]),

 # ───────────── Aula 11 · ângulos por triângulos (jogo: aula_con_diagonais, com previsão e "Por quê?")
 11: dict(
  objetivo='Somar os ângulos de um polígono dividindo-o em triângulos com as diagonais de um canto só, e justificar por que essa divisão não deixa sobrar nem faltar ângulo.',
  rever=('No vídeo: a soma dos três ângulos de um triângulo é sempre cento e oitenta graus, meia volta. Medir parece, mas não prova.',
         'No vídeo: conte os triângulos e multiplique por cento e oitenta.'),
  clipes=[
   C('Medir ou provar', [H, D, B], 'quarto-da-debinha-inventor', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['notebook', 'escudo-do-time', 'transferidor', 'diagonal', 'arco-de-angulo', 'quadro-de-investigacao'],
     'o escudo dividido pela diagonal, com os cantos dos dois triângulos formando duas meias voltas e a escrita 2 × 180° = 360°, enquanto quem assiste desenha um quadrilátero no ar', [
    F('w', 'O time de vôlei da Debinha vai ter um escudo novo, de quatro lados, com os quatro cantos diferentes.', 'conjunto', 'Quarto da Debinha; no notebook, um escudo de quatro lados tortos; Debinha à escrivaninha e Dedé ao lado com um transferidor de plástico. Helena à esquerda.', 'h:apresentar/curiosa b:sentado d:repouso', 'notebook', 'situar', 'aparecer', 'cena'),
    F('c', 'Quanto dá a soma dos quatro ângulos do escudo? Faça a sua aposta.', 'conjunto', 'Nada se mexe; a área Hipótese do quadro de investigação, ao lado, pulsa.', 'h:escuta/curiosa b:pensar d:pensar', 'tudo', 'levantar uma hipótese', 'lugar-vazio', 'hipotese', pausa=3),
    F('e', 'O Dedé mediu cada canto com o transferidor e somou.', 'detalhe', 'O transferidor passa pelos quatro cantos do escudo, que ganham 88°, 97°, 71° e 106°.', '', 'escudo', 'testar medindo', 'aparecer', 'medidas'),
    V('d', 'Medi canto por canto: deu trezentos e sessenta e dois graus.', 'medio', 'Dedé fala, segurando o transferidor; a soma 362° vai para a área Teste; nada mais se mexe.', 'b:repouso', 'escudo', 'registrar a medida', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('n', 'Só que todo transferidor tem um errinho de leitura. Para ter certeza, a Debinha traçou uma diagonal, de um canto até o canto oposto, e o escudo virou dois triângulos.', 'detalhe', 'Uma diagonal corta o escudo; um triângulo fica azul e o outro, rosa.', '', 'medidas', 'mostrar outra estratégia', 'aparecer', 'diagonal', ancora='Para ter certeza, a Debinha traçou uma diagonal, de um canto até o canto oposto, e o escudo virou dois triângulos.'),
    F('n', 'A soma dos três ângulos de um triângulo é sempre cento e oitenta graus, meia volta. Dá para ver recortando os três cantos e juntando: eles formam uma linha reta.', 'detalhe', 'Os três cantos do triângulo azul se destacam e se encostam, formando uma linha reta com um arco de meia volta em cima.', '', 'triângulo rosa', 'nomear a ideia', 'separar-juntar', 'meia-volta'),
    F('n', 'Os cantos dos dois triângulos, juntos, formam exatamente os quatro cantos do escudo. Por isso a soma é duas vezes cento e oitenta, trezentos e sessenta graus.', 'detalhe', 'Os cantos dos dois triângulos voltam aos lugares e preenchem os quatro cantos do escudo; embaixo, 2 × 180° = 360°.', '', 'escudo', 'notação com significado', 'contorno', 'notacao'),
    F('p', 'A medida do Dedé chegou perto, e a diagonal mostra o valor exato. Medir parece, mas não prova.', 'medio', 'Helena de volta; atrás dela, o quadro com 362° riscado e 360° na área Teste; Dedé faz sinal de positivo.', 'h:apresentar/satisfeita d:comemorar b:repouso', 'quadro', 'separar medida e prova', 'troca-estado', 'hipotese'),
    F('u', 'Desenhe no ar um quadrilátero qualquer e mostre a diagonal que o divide em dois triângulos.', 'detalhe', 'O escudo dividido pela diagonal, parado.', 'h:escuta/atencao', 'tudo', 'passar a vez', 'contorno', 'diagonal', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('De um canto só', [H, D, B], 'laboratorio-maker', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['maquete-de-transito', 'placa-de-pare', 'diagonal', 'triangulo-colorido', 'cartao-do-plano', 'poligono-do-jogo'],
     'o pentágono do jogo com o canto amarelo marcado, sem nenhuma diagonal, e o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'Na maquete da feira de ciências, o Dedé e a Debinha querem a soma dos ângulos da placa de pare, que tem oito lados.', 'conjunto', 'Laboratório maker; na bancada, uma maquete de rua com uma placa de pare grande de oito lados; Dedé e Debinha diante dela. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'maquete', 'situar', 'aparecer', 'cena'),
    F('e', 'A Debinha traçou diagonais de todos os cantos: virou um emaranhado de triângulos que se cruzam, e ela perdeu a conta.', 'comparacao', 'Na metade esquerda, um octógono com diagonais saindo de todos os cantos, cruzando-se num emaranhado.', '', 'maquete', 'mostrar a estratégia 1', 'aparecer', 'octogono-da-debinha'),
    F('e', 'O Dedé escolheu um canto só e traçou as diagonais dele até os cantos que não são vizinhos. A placa virou seis triângulos, um ao lado do outro.', 'comparacao', 'Na metade direita, na mesma escala, o mesmo octógono com as diagonais de um canto só; os seis triângulos se colorem, um de cada vez.', '', 'octógono da Debinha', 'mostrar a estratégia 2', 'contar', 'octogono-do-dede'),
    F('c', 'Por que os triângulos de um canto só são seguros para somar, e os do emaranhado não?', 'comparacao', 'As duas metades paradas.', '', 'tudo', 'comparar estratégias', alvo='duas-estrategias', pausa=3),
    F('p', 'De um canto só, as diagonais cortam a figura em triângulos que não se sobrepõem, e os cantos deles formam exatamente os cantos da placa. No emaranhado, muitos ângulos ficam no meio da placa, onde não existe canto.', 'comparacao', 'No octógono do Dedé, os cantos dos triângulos acendem só na borda; no da Debinha, pontinhos acendem nos cruzamentos do meio.', '', 'as duas estratégias', 'nomear a ideia', 'comparar', 'duas-estrategias'),
    F('n', 'Então são seis triângulos de cento e oitenta graus: mil e oitenta graus. Conte os triângulos e multiplique por cento e oitenta.', 'comparacao', 'Embaixo do octógono do Dedé, 6 × 180° = 1080°.', '', 'octógono da Debinha', 'notação com significado', 'aparecer', 'notacao'),
    F('u', 'Agora é a sua vez. O plano tem três passos: as diagonais de um canto, contar os triângulos e lembrar que cada um tem cento e oitenta graus.', 'medio', 'Fusão para o palco do jogo da aula 11; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Diagonais de um canto”, “Contar triângulos”, “180 cada”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'A figura é um pentágono, com o canto amarelo marcado.', 'conjunto', 'Visual do jogo: o pentágono com o canto amarelo, sem nenhuma diagonal.', 'h:apontar-d/atencao', 'pentágono', 'apresentar o caso', 'aparecer', 'poligono-do-jogo'),
    F('c', 'Antes de traçar, aposte: do canto amarelo saem cinco triângulos, um por lado, ou menos que isso?', 'conjunto', 'Nenhuma diagonal aparece; o canto amarelo pulsa.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'canto-amarelo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
   C('Olho no raciocínio: a volta do meio', [H, D, B], 'praca-do-coreto', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['coreto', 'piso-de-dez-lados', 'balao-de-pensamento', 'arco-de-angulo', 'diagonal', 'numeral-grande'],
     'o piso do coreto com os dez ângulos do centro formando uma volta inteira, enquanto quem assiste explica em voz alta', [
    F('w', 'O coreto da praça tem dez lados, e o Dedé quis saber a soma dos ângulos dos dez cantos do piso.', 'conjunto', 'Praça com o coreto; Dedé e Debinha nos degraus; ao lado, a vista de cima do piso de dez lados. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'coreto', 'situar', 'aparecer', 'cena'),
    F('t', 'Ele traçou linhas do centro até cada canto, contou dez triângulos e fez dez vezes cento e oitenta: mil e oitocentos graus.', 'superior', 'O piso visto de cima com dez linhas do centro aos cantos e dez triângulos; um balão de pensamento sobre o Dedé com 10 × 180° = 1800°.', 'd:pensar b:repouso', 'piso', 'mostrar o engano', 'aparecer', 'balao'),
    F('c', 'Onde a conta do Dedé passou do ponto?', 'superior', 'Nada se mexe.', 'h:escuta/curiosa d:repouso b:pensar', 'tudo', 'localizar a falha', alvo='balao', pausa=3),
    F('r', 'Os dez triângulos têm um canto no centro do coreto, e o centro não é canto do piso. Esses dez ângulos do meio formam uma volta inteira, trezentos e sessenta graus, que entraram na conta sem fazer parte da figura.', 'superior', 'Os dez ângulos do centro acendem juntos e formam um círculo completo, com 360° ao lado.', '', 'balão', 'explicar o engano', 'contorno', 'centro'),
    F('n', 'Tirando a volta do meio, sobram mil quatrocentos e quarenta graus. E de um canto só sai o mesmo resultado: oito triângulos, sem nenhum ângulo sobrando no meio.', 'comparacao', 'Lado a lado: 1800° − 360° = 1440° e o piso com as diagonais de um canto só, oito triângulos, com 8 × 180° = 1440°.', '', 'piso do centro', 'conferir', 'comparar', 'duas-contas'),
    F('p', 'O caminho do centro também funciona, desde que você desconte a volta do meio.', 'medio', 'O balão do Dedé some; ele faz cara de descoberta; Debinha aponta o centro do piso.', 'h:apresentar/satisfeita d:surpresa b:apontar-d', 'piso', 'nomear a ideia', 'troca-estado', 'balao'),
    F('u', 'Explique em voz alta, como se fosse para o Dedé, de onde vieram os trezentos e sessenta graus a mais.', 'medio', 'A cena parada no piso com a volta do centro acesa.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', alvo='centro', pausa=3),
    X('u', 'Quando terminar, clique em Concluir aula.'),
   ]),
  ]),

 # ───────────── Aula 12 · área e contorno (jogo: aula_con_area com o contorno, com previsão e "Por quê?")
 12: dict(
  objetivo='Calcular a área de uma figura tirando da área toda o pedaço que saiu, comparar com a divisão em retângulos e distinguir o que acontece com a área e com o contorno.',
  rever=('No vídeo: a área é a área toda menos o pedaço que saiu. Área e contorno são perguntas diferentes.',
         'No vídeo: completar o retângulo e tirar o pedaço dá o mesmo que dividir a figura em dois retângulos.'),
  clipes=[
   C('Menos palco, mais fita', [H, D], 'palco-da-escola', {D: 'dede-inventor-escola'},
     ['placa-do-palco', 'fita-de-led', 'prancheta', 'malha-de-placas', 'quadro-de-investigacao', 'numeral-grande'],
     'a vista de cima do palco com o recorte da escada, a área 48 − 4 = 44 e a borda com os lados novos acesos, enquanto quem assiste percorre a borda no ar', [
    F('w', 'O grêmio vai reformar o palco da escola: o chão é um retângulo de oito placas por seis, e uma fita de LED vai contornar a borda.', 'conjunto', 'Auditório da escola; Dedé de uniforme com uma prancheta diante do palco; a fita de LED enrolada no canto. Helena à esquerda.', 'h:apresentar/curiosa d:repouso', 'palco', 'situar', 'aparecer', 'cena'),
    F('e', 'Só que a escada vai ficar num recorte de duas placas por duas, no meio da frente do palco.', 'superior', 'Vista de cima do chão do palco, em malha de 8 por 6 placas; um recorte de 2 por 2 no meio da frente fica cinza.', '', 'malha', 'apresentar o problema', 'aparecer', 'recorte'),
    F('c', 'O palco perdeu placas. A fita da borda também vai diminuir?', 'superior', 'O recorte cinza parado na malha; a borda ainda apagada.', 'h:apresentar/curiosa', 'malha', 'levantar uma hipótese', 'nenhum', 'recorte', ancora='A fita da borda também vai diminuir?'),
    V('d', 'Aposto que sim: menos palco, menos fita.', 'conjunto', 'Dedé fala, com a prancheta na mão; na área Hipótese do quadro de investigação aparece “menos fita?”; nada mais se mexe.', 'h:escuta/curiosa', 'malha', 'registrar a hipótese', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('c', 'E você, o que aposta?', 'superior', 'Nada se mexe; a área Hipótese pulsa.', 'h:escuta/curiosa d:repouso', 'tudo', 'levantar uma hipótese', 'lugar-vazio', 'hipotese', pausa=3),
    F('n', 'A área diminuiu, sim: a área é a área toda menos o pedaço que saiu. Oito vezes seis são quarenta e oito placas, menos quatro do recorte, quarenta e quatro.', 'superior', 'A malha inteira acende linha por linha; embaixo, 8 × 6 − 2 × 2 = 48 − 4 = 44, cada parte com um rótulo: área toda, pedaço, o que sobra.', '', 'borda', 'contar a área', 'contar', 'notacao'),
    F('n', 'Agora siga a borda. A frente do palco perdeu dois lados de placa, mas a borda passou a entrar no recorte e ganhou seis: dois de cada lado e dois no fundo. A fita aumentou de vinte e oito para trinta e dois.', 'superior', 'A borda do palco se acende devagar; os dois lados que saem ficam tracejados e os seis lados novos do recorte acendem em outra cor; embaixo, 28 → 32.', '', 'malha', 'testar a hipótese', 'trajeto', 'borda'),
    F('p', 'A hipótese do Dedé não resistiu: área e contorno são perguntas diferentes. A área conta as placas por dentro, e o contorno mede a borda.', 'medio', 'Helena de volta; atrás dela, o quadro de investigação com “menos fita?” riscado; Dedé coça a cabeça e sorri.', 'h:apresentar/satisfeita d:surpresa', 'quadro', 'nomear a ideia', 'troca-estado', 'hipotese'),
    F('u', 'Com o dedo no ar, percorra a borda do palco com o recorte e conte os lados novos.', 'superior', 'A vista de cima do palco parada, com o recorte e a borda acesa.', 'h:escuta/atencao', 'tudo', 'passar a vez', 'contorno', 'borda', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Dividir ou completar', [H, D, B], 'quarto-do-dede-inventor', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['piso-em-L', 'armario', 'malha-de-placas', 'folha-de-contas', 'cartao-do-plano', 'retangulo-do-jogo', 'pedaco-do-jogo'],
     'o retângulo de sete linhas de oito do jogo, com o pedaço de três por três marcado no canto e o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'O Dedé vai trocar o piso do quarto, que tem forma de L: um retângulo de nove placas por cinco, sem um canto de quatro por dois, onde fica o armário.', 'conjunto', 'Quarto do Dedé; o chão visto de cima em malha de placas, em forma de L, com o armário no canto; Dedé e Debinha olham a planta. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'piso', 'situar', 'aparecer', 'cena'),
    F('e', 'O Dedé cortou o L em dois retângulos: um de nove por três, com vinte e sete placas, e outro de cinco por dois, com dez. Somou e chegou a trinta e sete.', 'comparacao', 'Na metade esquerda, o L do Dedé cortado em dois retângulos coloridos, com 27 e 10, e a soma 37 embaixo.', '', 'piso', 'mostrar a estratégia 1', 'separar-juntar', 'l-do-dede'),
    F('e', 'A Debinha completou o retângulo: nove vezes cinco são quarenta e cinco. Depois tirou o pedaço do armário, quatro vezes dois, oito, e também chegou a trinta e sete.', 'comparacao', 'Na metade direita, na mesma escala, o L da Debinha completado com o canto tracejado; 45 − 8 = 37 embaixo.', '', 'L do Dedé', 'mostrar a estratégia 2', 'separar-juntar', 'l-da-debinha'),
    F('c', 'Os dois chegaram ao mesmo número. Quando vale mais a pena cada estratégia?', 'comparacao', 'As duas metades paradas.', '', 'tudo', 'comparar estratégias', alvo='duas-estrategias', pausa=3, ancora='Quando vale mais a pena cada estratégia?'),
    F('p', 'Completar o retângulo e tirar o pedaço dá o mesmo que dividir a figura em dois retângulos. Tirar é mais rápido quando falta um retângulo só, e dividir ajuda quando não há o que completar. Os dois jeitos juntos conferem a conta.', 'comparacao', 'Embaixo do L do Dedé, o rótulo “Dividir em partes”; embaixo do L da Debinha, “Completar e tirar”; os dois 37 acendem juntos.', '', 'as duas estratégias', 'nomear a ideia', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez. O plano tem três passos: a área toda, tirar o pedaço e ver o que sobra.', 'medio', 'Fusão para o palco do jogo da aula 12; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Área toda”, “Tirar o pedaço”, “O que sobra”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'O retângulo tem sete linhas de oito quadradinhos, e um pedaço de três por três sai do canto.', 'conjunto', 'Visual do jogo: o retângulo de sete linhas de oito, com o pedaço de três por três marcado no canto, sem nenhum número.', 'h:apontar-d/atencao', 'retângulo', 'apresentar o caso', 'aparecer', 'retangulo-do-jogo'),
    F('c', 'Antes de contar, aposte: tirar esse pedaço diminui a área. E o contorno, diminui também ou pode ficar igual?', 'conjunto', 'Nada é contado; o pedaço do canto pulsa.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'pedaco-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
   C('Olho no raciocínio: a borda que muda de lugar', [H, D, B], 'quarto-da-debinha-inventor', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['placa-de-cortica', 'fita-colorida', 'regua-de-escola', 'balao-de-pensamento', 'numeral-grande'],
     'a placa de cortiça com o canto recortado e os dois trechos de borda que saíram ao lado dos dois que entraram, enquanto quem assiste explica em voz alta', [
    F('w', 'A Debinha cortou uma placa de cortiça para o mural do quarto, de cinquenta centímetros por quarenta, e tirou um quadrado de dez por dez num canto, para encaixar perto da tomada.', 'conjunto', 'Quarto da Debinha; ela na escrivaninha com a placa de cortiça, o canto recortado e um rolo de fita colorida; Dedé encostado na estante. Helena à esquerda.', 'h:apresentar/curiosa b:sentado d:repouso', 'placa', 'situar', 'aparecer', 'cena'),
    F('t', 'Ela vai colar a fita em toda a borda e pensou: o retângulo tinha cento e oitenta centímetros de borda, o canto que saiu tinha quarenta de contorno, então ficam cento e quarenta.', 'conjunto', 'Um balão de pensamento sobre a Debinha com 180 − 40 = 140.', 'b:pensar d:repouso', 'placa', 'mostrar o engano', 'aparecer', 'balao'),
    F('c', 'Em que ponto o raciocínio da Debinha escorregou?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa b:repouso d:pensar', 'tudo', 'localizar a falha', alvo='balao', pausa=3),
    F('r', 'Ela tratou o contorno como se fosse área, tirando o pedaço. Mas, quando um canto sai, dois trechos da borda saem e dois trechos novos, do mesmo tamanho, aparecem dentro do recorte. A borda só muda de lugar.', 'detalhe', 'A placa vista de frente; os dois trechos de 10 cm que saem ficam tracejados e os dois trechos de 10 cm do recorte acendem em outra cor, deslizando para o lugar deles.', '', 'balão', 'explicar o engano', 'mover', 'borda'),
    F('n', 'Por isso a fita continua com cento e oitenta centímetros. Quem diminuiu foi a área: cem centímetros quadrados a menos.', 'detalhe', 'A borda inteira acende com 180 cm; o quadrado do canto, cinza, ganha o rótulo 100 cm².', '', 'placa', 'conferir', 'contorno', 'placa'),
    F('p', 'A área conta o que fica por dentro, e o contorno mede a borda.', 'medio', 'O balão da Debinha some; ela corta a fita no comprimento certo; Dedé faz sinal de positivo.', 'h:apresentar/satisfeita b:surpresa d:comemorar', 'placa', 'nomear a ideia', 'troca-estado', 'balao'),
    F('u', 'Explique em voz alta, como se fosse para a Debinha, por que tirar o canto não encurtou a fita.', 'medio', 'A cena parada na placa com os trechos de borda destacados.', 'h:escuta/atencao b:repouso d:repouso', 'tudo', 'passar a vez', alvo='borda', pausa=3),
    X('u', 'Quando terminar, clique em Concluir aula.'),
   ]),
  ]),
}
