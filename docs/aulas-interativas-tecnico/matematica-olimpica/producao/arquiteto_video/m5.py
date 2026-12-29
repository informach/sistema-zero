"""Arquiteto, módulo 5: aulas 23 a 30 (raiz como lado do quadrado, equação e código de símbolos, média contra
mediana, soma e diferença em barras e equações, conjuntos que se cruzam, duas relações ao mesmo tempo, desfazer um
procedimento e a soma mágica).

Estas aulas têm dois clipes (`ideia` e `aplicar`); o Faça você vem depois do clipe 2 e fecha a aula. Quem tem a
estratégia que generaliza alterna: Debinha nas aulas 23, 25, 27 e 29; Dedé nas 24, 26, 28 e 30.
"""
from . import B, C, D, F, H, V, X, Z, Zp

FIGURINOS = {}

CENARIOS = {
    'cantina-da-escola': 'Cantina da escola com balcão, a tabela de preços na parede (suco, pão de queijo, salgado), a máquina de cartão e duas mesas altas; a vista de frente do balcão com a bandeja',
    'feira-de-ciencias-9-ano': 'Feira de ciências no ginásio da escola: bancadas com cartazes dos trabalhos, maquetes com sensores e motores, um painel de votação e o quadro de investigação num cavalete; a vista de frente do painel',
}

FIG_CASA = {D: 'dede-arquiteto', B: 'debinha-arquiteto'}
FIG_ESCOLA = {D: 'dede-arquiteto-escola', B: 'debinha-arquiteto-escola'}
FIG_ESPORTE = {D: 'dede-arquiteto-esporte', B: 'debinha-arquiteto-esporte'}

AULAS = {
 # ───────────── Aula 23 · a raiz como lado do quadrado (jogo: aula_arq_raiz, previsão e revisão)
 23: dict(
  objetivo='Montar o quadrado de área dada e ler o lado como a raiz quadrada, conferindo lado vezes lado com a área exata e escolhendo a raiz principal, que não é negativa.',
  rever=('No vídeo: a metade não é o lado. A raiz quadrada é o número não negativo.',
         'No vídeo: perto não basta: lado vezes lado precisa dar a área exata.'),
  clipes=[
   C('O lado do mapa quadrado', [H, D, B, Zp], 'quarto-do-dede-arquiteto', FIG_CASA,
     ['notebook', 'quadro-de-investigacao', 'malha-quadriculada', 'numeral-grande', 'notacao-algebrica'],
     'o quadro de investigação com a hipótese da metade riscada e a malha de quinze por quinze ao lado, parados, enquanto quem assiste explica em voz alta', [
    F('w', 'O Dedé está fazendo no Estúdio um mapa quadrado para a fase nova do jogo, com duzentos e vinte e cinco blocos de chão.', 'conjunto', 'Quarto do Dedé; ele sentado à escrivaninha, com o editor de fases aberto no notebook; na tela, um quadrado vazio e “225 blocos”. Debinha em pé ao lado. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:repouso', 'notebook', 'situar', 'aparecer', 'cena'),
    F('e', 'O editor pede uma medida só: quantos blocos tem o lado.', 'detalhe', 'O quadro de investigação aparece ao lado do notebook, com as três áreas fixas; na área Problema, um quadrado com “área 225” dentro e “lado ?” embaixo.', '', 'notebook', 'apresentar o problema', 'aparecer', 'quadro-de-investigacao'),
    F('t', 'A hipótese do Dedé: o lado é a metade da área, cento e doze e meio.', 'detalhe', 'Na área Hipótese: 225 ÷ 2 = 112,5.', '', 'problema', 'registrar a hipótese', 'aparecer', 'hipotese'),
    F('c', 'Antes de conferir, o que você acha dessa hipótese?', 'detalhe', 'Nada se mexe; a área Teste, vazia, pulsa.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'pôr a hipótese à prova', 'lugar-vazio', 'teste', pausa=3),
    F('n', 'A Debinha testou: um quadrado com cento e doze e meio de lado teria mais de dez mil blocos. A metade não é o lado.', 'detalhe', 'Na área Teste: 112,5 × 112,5 > 10 000, com um x vermelho ao lado do 225.', '', 'hipótese', 'testar', 'aparecer', 'teste'),
    F('n', 'Na malha, o quadrado cresce uma borda de cada vez: um, quatro, nove, dezesseis, até fechar os duzentos e vinte e cinco com quinze blocos de lado.', 'detalhe', 'Uma malha quadriculada ao lado do quadro: o quadrado cresce borda a borda, cada borda nova em L e em amarelo, e a área aparece a cada passo: 1, 4, 9, 16 … 225; a fila de cima, com 15, acende.', '', 'quadro', 'mostrar o modelo', 'contar', 'malha'),
    F('n', 'Na notação, xis vezes xis, ou xis ao quadrado, é a área A. E o lado xis é a raiz quadrada de A: o número que, vezes ele mesmo, dá A.', 'detalhe', 'Embaixo da malha: x · x = x² = A, com “x: o lado” e “A: a área” escritos embaixo de cada símbolo; depois, x = √A.', '', 'malha', 'notação com significado', 'aparecer', 'notacao'),
    Z('Menos quinze vezes menos quinze também não dá duzentos e vinte e cinco?', 'medio', 'O Zappy aparece no canto da escrivaninha, longe da malha e da notação, e fala; Helena e a dupla olham para ele.', 'h:escuta/curiosa d:sentado b:pensar', 'malha', 'propor o caso de fronteira'),
    F('t', 'Boa pergunta, Zappy! Dá, sim. Por isso se combina: a raiz quadrada é o número não negativo. É a raiz principal, e um lado também nunca é negativo.', 'detalhe', 'Ao lado de 15 × 15 = 225 aparece (−15) × (−15) = 225, mais apagado; o 15 ganha o rótulo “raiz principal”.', 'z:pensando', 'malha', 'mostrar o limite', 'contorno', 'notacao'),
    F('u', 'Explique em voz alta por que a raiz quadrada é o lado do quadrado, e não a metade da área.', 'conjunto', 'Volta ao quadro de investigação completo, parado, com a malha de 15 por 15 ao lado.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', 'contorno', 'quadro-de-investigacao', pausa=3),
    X('u', 'Multiplique o lado por ele mesmo. O resultado precisa ser a área.'),
   ]),
   C('Perto não é exato', [H, D, B], 'sala-do-gremio', FIG_ESCOLA,
     ['placa-de-borracha', 'quadro-branco', 'solucao-em-linhas', 'numeral-grande', 'cartao-do-plano', 'malha-do-jogo'],
     'a malha vazia do jogo com um quadradinho no canto e o alvo 144, com o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'O grêmio vai montar no pátio um tabuleiro de xadrez gigante, quadrado, com trezentas e vinte e quatro placas de borracha.', 'conjunto', 'Sala do grêmio; sobre a mesa, uma pilha de placas quadradas e um cartaz “324 placas”; Dedé e Debinha de uniforme. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'placas', 'situar', 'aparecer', 'cena'),
    F('e', 'O Dedé foi pelo mais perto: dezessete vezes dezessete dá duzentos e oitenta e nove.', 'comparacao', 'Na metade esquerda do quadro branco, a conta do Dedé: 17 × 17 = 289.', '', 'placas', 'mostrar a estratégia 1', 'aparecer', 'conta-do-dede'),
    V('d', 'É perto, então o lado deve ser uns dezessete.', 'comparacao', 'Dedé fala, diante da conta dele; “perto” aparece ao lado do 289; nada mais se mexe.', 'b:repouso', 'conta do Dedé', 'a aposta do Dedé', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('e', 'A Debinha primeiro cercou: dez ao quadrado é cem, e vinte ao quadrado é quatrocentos. O lado está entre dez e vinte.', 'comparacao', 'Na metade direita, na mesma altura: 10² = 100 < 324 < 400 = 20², com uma faixa marcada de 10 a 20.', '', 'conta do Dedé', 'mostrar a estratégia 2', 'aparecer', 'conta-da-debinha'),
    F('c', 'Que número entre dez e vinte, vezes ele mesmo, termina em quatro?', 'comparacao', 'As duas metades paradas; o algarismo 4 de 324 pulsa.', 'h:escuta/curiosa', 'tudo', 'prever', 'lugar-vazio', 'conta-da-debinha', pausa=3),
    F('n', 'Os que terminam em dois ou em oito. A Debinha testou dezoito vezes dezoito: trezentos e vinte e quatro, exato.', 'comparacao', 'Os finais 2 e 8 acendem na faixa; 18 × 18 = 324 aparece com um visto verde.', '', 'conta do Dedé', 'conferir', 'contorno', 'conta-da-debinha'),
    F('e', 'A solução do Dedé, escrita em linhas: um, a área é trezentos e vinte e quatro. Dois, dezessete vezes dezessete dá duzentos e oitenta e nove. Três, é perto, então o lado é dezessete.', 'detalhe', 'A solução do Dedé em três linhas numeradas: “1. Área: 324 placas.”, “2. 17 × 17 = 289.”, “3. É perto: o lado é 17.”', '', 'quadro', 'revisar uma solução', 'aparecer', 'solucao-em-linhas'),
    F('c', 'Qual linha não passa no critério lado vezes lado igual à área?', 'detalhe', 'Nada se mexe; as três linhas paradas.', 'h:escuta/curiosa', 'tudo', 'achar a linha', 'lugar-vazio', 'solucao-em-linhas', pausa=3),
    F('r', 'A linha três. Perto não basta: lado vezes lado precisa dar a área exata.', 'detalhe', 'A linha 3 fica riscada; ao lado, 289 ≠ 324.', '', 'linhas 1 e 2', 'explicar o engano', 'contorno', 'solucao-em-linhas'),
    F('p', 'A conta do Dedé dá um palpite. O jeito da Debinha funciona com qualquer área: cercar entre dois quadrados, olhar o final e conferir o exato.', 'comparacao', 'As duas metades lado a lado; embaixo da da Debinha, “cercar · final · conferir”.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez. O plano tem três passos: montar cento e quarenta e quatro, ler o lado e escolher a raiz principal.', 'medio', 'Fusão para o palco do jogo da aula 23; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Montar 144”, “Ler o lado”, “Raiz principal”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'São cento e quarenta e quatro quadradinhos.', 'conjunto', 'Visual do jogo: a malha vazia com um quadradinho no canto e o alvo 144 em cima.', 'h:apontar-d/atencao', 'malha', 'apresentar o caso', 'aparecer', 'malha-do-jogo'),
    F('c', 'Antes de montar, aposte: o lado tem setenta e dois quadradinhos, bem menos ou bem mais?', 'conjunto', 'Nada cresce na malha.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'malha-do-jogo', pausa=3),
    X('u', 'Experimente e revise seu plano.'),
   ]),
  ]),

 # ───────────── Aula 24 · equação na balança e código de símbolos (jogo: aula_con_codigo, previsão e revisão)
 24: dict(
  objetivo='Achar o valor escondido tirando o mesmo dos dois lados da balança e repartindo o resto, e descobrir dois símbolos começando pela pista que tem um símbolo só, conferindo os valores em todas as pistas.',
  rever=('No vídeo: tirar o mesmo dos dois lados mantém a balança reta.',
         'No vídeo: comece pela pista que tem um símbolo só. Confira os valores em todas as pistas.'),
  clipes=[
   C('A balança e a equação', [H, D, B], 'laboratorio-maker', FIG_CASA,
     ['balanca-de-pratos', 'motor-de-robo', 'sensor', 'quadro-de-investigacao', 'notacao-algebrica', 'numeral-grande'],
     'a balança reta com os dois motores de um lado e oitenta gramas do outro, e a equação com cada símbolo nomeado, enquanto quem assiste explica em voz alta', [
    F('w', 'No clube de robótica, o Dedé pesou dois motores iguais junto com um sensor de trinta gramas: a balança marcou cento e dez gramas.', 'conjunto', 'Bancada do laboratório; uma balança de pratos: num prato, dois motores iguais e um sensor com “30 g”; no outro, pesos que somam 110 g. Dedé e Debinha diante da balança. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'balança', 'situar', 'aparecer', 'cena'),
    F('e', 'O problema é o peso de cada motor.', 'detalhe', 'Na área Problema do quadro de investigação: dois motores + 30 g = 110 g e “um motor = ?”.', '', 'balança', 'apresentar o problema', 'aparecer', 'quadro-de-investigacao'),
    V('b', 'Cento e dez dividido por dois: cinquenta e cinco cada motor.', 'medio', 'Debinha fala, diante da balança; na área Hipótese: 110 ÷ 2 = 55; nada mais se mexe.', '', 'problema', 'registrar a aposta', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('c', 'Essa hipótese passa no teste?', 'detalhe', 'Nada se mexe; a área Teste, vazia, pulsa.', 'h:escuta/curiosa', 'tudo', 'pôr a hipótese à prova', 'lugar-vazio', 'teste', pausa=3),
    F('n', 'Cinquenta e cinco mais cinquenta e cinco mais trinta dá cento e quarenta, e não cento e dez. Dividir por dois repartiu também o sensor.', 'detalhe', 'Na área Teste: 55 + 55 + 30 = 140, com um x vermelho ao lado do 110; o sensor treme.', '', 'hipótese', 'testar', 'aparecer', 'teste'),
    F('n', 'Na equação, dois eme mais trinta é igual a cento e dez. Eme é o peso de um motor, dois eme são os dois motores, e o trinta é o sensor.', 'detalhe', 'Embaixo da balança: 2m + 30 = 110, com “m: um motor”, “2m: os dois motores” e “30: o sensor” escritos embaixo de cada parte.', '', 'balança', 'notação com significado', 'aparecer', 'notacao'),
    F('n', 'Tirar o mesmo dos dois lados mantém a balança reta. Sem os trinta gramas, dois eme é igual a oitenta, e cada motor pesa quarenta.', 'detalhe', 'O sensor sai de um prato e 30 g saem do outro; a balança continua reta; embaixo, 2m = 80 e m = 40.', '', 'equação', 'nomear a ideia', 'separar-juntar', 'balanca'),
    F('p', 'E a conferência é no problema de antes: quarenta mais quarenta mais trinta dá cento e dez.', 'detalhe', 'Na área Teste: 40 + 40 + 30 = 110, com um visto verde.', '', 'balança', 'conferir', 'troca-estado', 'teste'),
    F('u', 'Explique em voz alta por que tirar o mesmo dos dois lados não desequilibra a balança.', 'conjunto', 'Volta à balança reta e ao quadro de investigação completo, parados.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', 'contorno', 'quadro-de-investigacao', pausa=3),
    X('u', 'A diferença continua zero se os dois lados perdem a mesma quantidade.'),
   ]),
   C('A pista que tem um símbolo só', [H, D, B], 'quarto-da-debinha-arquiteto', FIG_CASA,
     ['notebook', 'cadeado-de-simbolos', 'solucao-em-linhas', 'numeral-grande', 'cartao-do-plano', 'balanca-do-jogo'],
     'a balança do jogo com as duas peças e os quatro cubinhos de um lado e dezoito do outro, sem nenhum cubinho tirado, e o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'A Debinha está testando o jogo do Dedé, e a porta da fase tem um cadeado de símbolos com duas pistas: triângulo mais triângulo dá trinta, e triângulo mais círculo dá quarenta e um.', 'conjunto', 'Quarto da Debinha; ela com o notebook; na tela, a porta com “▲ + ▲ = 30” e “▲ + ● = 41”; Dedé sentado ao lado. Helena à esquerda.', 'h:apresentar/curiosa b:sentado d:sentado', 'notebook', 'situar', 'aparecer', 'cena'),
    F('e', 'A Debinha foi tentando: triângulo vinte e círculo vinte e um, porque vinte mais vinte e um dá quarenta e um.', 'comparacao', 'Na metade esquerda, a tentativa da Debinha: ▲ = 20, ● = 21 e 20 + 21 = 41.', '', 'notebook', 'mostrar a estratégia 1', 'aparecer', 'tentativa-da-debinha'),
    F('e', 'O Dedé começou pela pista que tem um símbolo só: dois triângulos dão trinta, então cada triângulo vale quinze. Daí, o círculo vale quarenta e um menos quinze, vinte e seis.', 'comparacao', 'Na metade direita, na mesma altura: ▲ + ▲ = 30, ▲ = 15; depois ● = 41 − 15 = 26.', '', 'tentativa da Debinha', 'mostrar a estratégia 2', 'aparecer', 'pistas-do-dede'),
    F('e', 'A solução da Debinha, escrita em linhas: um, triângulo mais triângulo dá trinta. Dois, triângulo mais círculo dá quarenta e um. Três, testei vinte e vinte e um, e deu quarenta e um.', 'detalhe', 'A solução da Debinha em três linhas numeradas: “1. ▲ + ▲ = 30.”, “2. ▲ + ● = 41.”, “3. Testei 20 e 21: 20 + 21 = 41.”', '', 'pistas', 'revisar uma solução', 'aparecer', 'solucao-em-linhas'),
    F('c', 'Pelo critério de servir em todas as pistas, qual linha falha?', 'detalhe', 'Nada se mexe; as três linhas paradas.', 'h:escuta/curiosa', 'tudo', 'achar a linha', 'lugar-vazio', 'solucao-em-linhas', pausa=3),
    F('r', 'A linha três. Vinte e vinte e um servem na pista dois, mas na pista um, vinte mais vinte dá quarenta, e não trinta. Confira os valores em todas as pistas.', 'detalhe', 'A linha 3 fica riscada; ao lado, 20 + 20 = 40 ≠ 30 com um x vermelho.', 'b:pensar', 'linhas 1 e 2', 'explicar o engano', 'contorno', 'solucao-em-linhas'),
    F('p', 'Tentar pode acertar uma pista só por sorte. A ordem do Dedé funciona com qualquer código desse tipo: comece pela pista que tem um símbolo só. E a conferência em todas as pistas fecha a resposta.', 'comparacao', 'As duas metades lado a lado; embaixo da do Dedé, “uma pista com um símbolo só” e um visto em cada pista.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez, primeiro com a balança. O plano tem três passos: tirar o quatro, repartir e conferir.', 'medio', 'Fusão para o palco do jogo da aula 24; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Tirar o 4”, “Repartir”, “Conferir”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'São duas peças iguais e mais quatro cubinhos, equilibrando dezoito.', 'conjunto', 'Visual do jogo: a balança com as duas peças e quatro cubinhos num prato e dezoito cubinhos no outro, reta.', 'h:apontar-d/atencao', 'balança', 'apresentar o caso', 'aparecer', 'balanca-do-jogo'),
    F('c', 'Antes de tirar, aposte: cada peça vale mais que quatro ou menos que quatro?', 'conjunto', 'Nenhum cubinho sai.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'balanca-do-jogo', pausa=3),
    X('u', 'Compare sua previsão com o resultado.'),
   ]),
  ]),

 # ───────────── Aula 25 · média contra mediana (jogo: aula_con_mediana, previsão e revisão)
 25: dict(
  objetivo='Pôr três medidas em ordem e achar a mediana, o valor do meio, distinguindo-a da média, a soma repartida; e prever o que muda em cada uma quando um valor da ponta cresce muito.',
  rever=('No vídeo: a mediana é o valor do meio, com a lista em ordem.',
         'No vídeo: a mediana só fica parada enquanto o valor que muda continua sendo uma ponta.'),
  clipes=[
   C('O jogo típico do time', [H, D, B], 'quadra-da-escola', FIG_ESPORTE,
     ['placar-eletronico', 'quadro-de-investigacao', 'barra-de-medida', 'numeral-grande', 'notacao-algebrica'],
     'as três barras em ordem, com a mediana e a média marcadas em alturas diferentes, enquanto quem assiste explica em voz alta', [
    F('w', 'No interclasse de basquete, o time do Dedé fez nove pontos no primeiro jogo, trinta no segundo e doze no terceiro.', 'conjunto', 'Quadra da escola; no placar eletrônico, “9 · 30 · 12”; Dedé e Debinha de camiseta de time na arquibancada. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:sentado', 'placar', 'situar', 'aparecer', 'cena'),
    F('e', 'O técnico pediu um número só para resumir um jogo típico do time.', 'detalhe', 'O quadro de investigação ao lado do placar; na área Problema, “um jogo típico = ?”.', '', 'placar', 'apresentar o problema', 'aparecer', 'quadro-de-investigacao'),
    V('d', 'Fácil: a mediana é o número do meio da lista, então é trinta.', 'medio', 'Dedé fala, sentado na arquibancada; na área Hipótese, a lista como foi escrita, 9, 30, 12, com o 30 circulado; nada mais se mexe.', 'b:sentado', 'problema', 'registrar a aposta', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('c', 'O do meio da lista escrita resume bem um jogo típico?', 'detalhe', 'Nada se mexe.', 'h:escuta/curiosa', 'tudo', 'pôr a hipótese à prova', 'lugar-vazio', 'hipotese', pausa=3),
    F('n', 'A Debinha pôs os pontos em ordem: nove, doze, trinta. A mediana é o valor do meio, com a lista em ordem: doze.', 'detalhe', 'Na área Teste, três barras em escala trocam de lugar até ficar 9, 12, 30; a do meio, 12, ganha contorno.', '', 'hipótese', 'testar', 'mover', 'barras'),
    F('n', 'A média é outra conta: a soma repartida igualmente. Nove mais trinta mais doze dá cinquenta e um, e dividido por três dá dezessete.', 'detalhe', 'Embaixo das barras: (9 + 30 + 12) ÷ 3 = 17, com “a soma dos pontos” embaixo do parêntese e “a quantidade de jogos” embaixo do 3; uma linha tracejada na altura 17 cruza as barras.', '', 'barras', 'notação com significado', 'aparecer', 'notacao'),
    F('t', 'O trinta puxou a média para cima, e a mediana nem sentiu. Nenhum dos dois resumos é melhor sempre: para o total da temporada, a média ajuda; para um jogo típico, a mediana.', 'detalhe', 'A barra de 30 pulsa e a linha tracejada da média sobe um pouco; a barra do meio continua parada.', '', 'barras', 'mostrar o limite', 'comparar', 'barras'),
    F('u', 'Explique em voz alta por que é preciso pôr os valores em ordem para achar a mediana, mas não para calcular a média.', 'conjunto', 'Volta às três barras em ordem, com a mediana e a média marcadas, paradas.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', 'contorno', 'barras', pausa=3),
    X('u', 'A ordem revela o valor central. A soma e a quantidade continuam iguais.'),
   ]),
   C('Uma ponta que muda', [H, D, B, Zp], 'sala-de-aula-9-ano', FIG_ESCOLA,
     ['quadro-branco', 'barra-de-medida', 'solucao-em-linhas', 'numeral-grande', 'cartao-do-plano', 'barras-do-jogo'],
     'as três barras do jogo fora de ordem, catorze, dois e cinco, com o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'Três colegas da turma gastam dez, quinze e vinte minutos até a escola. Um deles mudou de bairro, e o vinte virou cinquenta.', 'conjunto', 'Sala do 9º ano; no quadro branco, três barras de 10, 15 e 20 min, e a de 20 cresce até 50; Dedé e Debinha de uniforme diante do quadro. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'quadro', 'situar', 'aparecer', 'cena'),
    F('e', 'O Dedé refez tudo do zero: pôs em ordem, somou e dividiu. A mediana ficou quinze, e a média foi de quinze para vinte e cinco.', 'comparacao', 'Na metade esquerda, as contas do Dedé: 10, 15, 50 em ordem; (10 + 15 + 50) ÷ 3 = 25.', '', 'quadro', 'mostrar a estratégia 1', 'aparecer', 'contas-do-dede'),
    F('e', 'A Debinha pensou antes: só uma ponta mudou e a ordem ficou a mesma, então o meio não muda. A soma cresceu trinta, e, repartida em três, a média sobe dez.', 'comparacao', 'Na metade direita, na mesma altura: a barra do meio parada com um cadeado; a ponta cresce +30, e +30 ÷ 3 = +10 aparece ao lado da média.', '', 'contas do Dedé', 'mostrar a estratégia 2', 'barra', 'barras-da-debinha'),
    Z('E se o vinte tivesse virado cinco, em vez de cinquenta?', 'medio', 'O Zappy aparece no canto do quadro branco, longe das barras, e fala; Helena e a dupla olham para ele.', 'h:escuta/curiosa d:repouso b:pensar', 'as duas metades', 'propor o caso de fronteira'),
    F('c', 'Boa pergunta, Zappy. A ideia da Debinha ainda valeria?', 'comparacao', 'As duas metades paradas; a barra de 20 pisca entre 50 e 5.', 'h:escuta/curiosa', 'tudo', 'testar o limite', 'lugar-vazio', 'barras-da-debinha', pausa=3, ancora='A ideia da Debinha ainda valeria?'),
    F('t', 'Não: o cinco passaria para antes do dez, e o meio da fila mudaria. A mediana só fica parada enquanto o valor que muda continua sendo uma ponta.', 'comparacao', 'A barra de 5 desliza para a esquerda do 10; o cadeado da barra do meio abre.', '', 'contas do Dedé', 'mostrar o limite', 'mover', 'barras-da-debinha'),
    F('e', 'Um colega escreveu em linhas: um, antes, dez, quinze e vinte. Dois, o vinte virou cinquenta. Três, a média subiu, e a mediana também.', 'detalhe', 'A solução em três linhas numeradas: “1. Antes: 10, 15, 20.”, “2. O 20 virou 50.”, “3. A média subiu, e a mediana também.”', '', 'quadro', 'revisar uma solução', 'aparecer', 'solucao-em-linhas'),
    F('c', 'Qual linha não passa no critério da mediana, o valor do meio da lista em ordem?', 'detalhe', 'Nada se mexe; as três linhas paradas.', 'h:escuta/curiosa', 'tudo', 'achar a linha', 'lugar-vazio', 'solucao-em-linhas', pausa=3),
    F('r', 'A linha três. A média sobe com a ponta, mas o meio continua o quinze. Refazer tudo funciona; o jeito da Debinha mostra por que a ponta mexe na média e não no meio.', 'detalhe', 'A linha 3 fica riscada; ao lado, 10, 15, 50 com o 15 contornado.', '', 'linhas 1 e 2', 'explicar o engano', 'contorno', 'solucao-em-linhas'),
    F('u', 'Agora é a sua vez. O plano tem dois passos: pôr em ordem e achar a do meio.', 'medio', 'Fusão para o palco do jogo da aula 25; o cartão do plano aparece à direita com duas linhas, acesas uma de cada vez: “Pôr em ordem”, “Achar a do meio”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'As medidas são catorze, dois e cinco.', 'conjunto', 'Visual do jogo: três barras fora de ordem, 14, 2 e 5, aparecendo quando nomeadas.', 'h:apontar-d/atencao', 'barras', 'apresentar o caso', 'aparecer', 'barras-do-jogo'),
    F('c', 'Antes de ordenar, aposte: a média e a mediana vão dar o mesmo número?', 'conjunto', 'Nenhuma barra se mexe.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'barras-do-jogo', pausa=3),
    X('u', 'Teste seu palpite nos dois casos.'),
   ]),
  ]),

 # ───────────── Aula 26 · soma e diferença: barras e sistema (jogo: aula_inv_barras, previsão e revisão)
 26: dict(
  objetivo='Achar dois números pela soma e pela diferença tirando a diferença, repartindo e devolvendo o pedaço ao maior, ligar as barras às duas equações e conferir o par nas duas condições.',
  rever=('No vídeo: depois de repartir, o pedaço volta ao maior.',
         'No vídeo: um par só vale quando confere as duas condições.'),
  clipes=[
   C('Duas condições, duas equações', [H, D, B], 'sala-do-gremio', FIG_ESCOLA,
     ['bloco-de-rifas', 'quadro-de-investigacao', 'barra-de-medida', 'chave-de-total', 'notacao-algebrica', 'numeral-grande'],
     'as duas barras com o pedaço devolvido ao maior e as duas equações embaixo, paradas, enquanto quem assiste explica em voz alta', [
    F('w', 'Para a viagem de formatura do nono ano, a Debinha e o Dedé venderam juntos quarenta rifas, e a Debinha vendeu oito a mais.', 'conjunto', 'Sala do grêmio; dois blocos de rifas na mesa, um rosa e um azul, e um cartaz “juntos: 40 · Debinha: +8”; Dedé e Debinha de uniforme. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'mesa', 'situar', 'aparecer', 'cena'),
    F('e', 'São duas condições ao mesmo tempo: a soma é quarenta, e a diferença é oito.', 'detalhe', 'O quadro de investigação ao lado; na área Problema, “soma 40” e “diferença 8”.', '', 'mesa', 'apresentar o problema', 'aparecer', 'quadro-de-investigacao'),
    V('d', 'Tirando os oito e dividindo por dois, você vendeu dezesseis.', 'medio', 'Dedé fala, virado para a Debinha; na área Hipótese: 40 − 8 = 32, 32 ÷ 2 = 16 e “Debinha: 16”; nada mais se mexe.', 'b:repouso', 'problema', 'registrar a aposta', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('c', 'Essa conclusão passa nas duas condições?', 'detalhe', 'Nada se mexe; a área Teste, vazia, pulsa.', 'h:escuta/curiosa', 'tudo', 'pôr a hipótese à prova', 'lugar-vazio', 'teste', pausa=3),
    F('n', 'Não: dezesseis é quem vendeu menos. Nas barras, tirar o pedaço de oito deixa duas barras iguais, de dezesseis. Depois de repartir, o pedaço volta ao maior: a Debinha vendeu vinte e quatro.', 'detalhe', 'Duas barras na mesma escala, a rosa com um pedaço de 8 a mais; o pedaço sai, as barras iguais mostram 16 e 16, e o pedaço volta à rosa, que fica com 24.', '', 'quadro', 'testar', 'separar-juntar', 'barras'),
    F('n', 'Em equações: xis mais ípsilon é igual a quarenta, e xis menos ípsilon é igual a oito. Xis são as rifas da Debinha, e ípsilon, as do Dedé.', 'detalhe', 'Embaixo das barras: x + y = 40 e x − y = 8, com “x: rifas da Debinha” e “y: rifas do Dedé” embaixo dos símbolos.', '', 'barras', 'notação com significado', 'aparecer', 'notacao'),
    F('i', 'Somando as duas equações, o ípsilon some: dois xis é igual a quarenta e oito. É o que as barras mostram quando o pedaço volta: duas barras do tamanho do maior.', 'detalhe', 'As duas equações se somam linha a linha: + y e − y se apagam e fica 2x = 48; ao lado, as duas barras ficam do tamanho da rosa.', '', 'equações', 'ligar as representações', 'analogia', 'notacao'),
    F('p', 'Vinte e quatro mais dezesseis dá quarenta, e vinte e quatro menos dezesseis dá oito. O par passa nas duas condições.', 'detalhe', 'Na área Teste: 24 + 16 = 40 e 24 − 16 = 8, os dois com visto verde.', '', 'barras', 'conferir as duas condições', 'troca-estado', 'teste'),
    F('u', 'Explique em voz alta onde o dezesseis do Dedé entra na resposta certa.', 'conjunto', 'Volta às barras com o pedaço devolvido e às equações, paradas.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', 'contorno', 'barras', pausa=3),
    X('u', 'Dezesseis é a venda menor. Oito a mais dá vinte e quatro.'),
   ]),
   C('Tabela ou equações', [H, D, B], 'laboratorio-maker', FIG_CASA,
     ['braco-de-robo', 'tabela-de-tentativas', 'solucao-em-linhas', 'numeral-grande', 'cartao-do-plano', 'barras-do-jogo'],
     'as duas barras do jogo, com o pedaço de cinco a mais e o vinte e três na chave, sem nenhum corte, e o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'No clube de robótica, o braço do robô tem duas peças que somam trinta e um centímetros, e uma é nove centímetros mais comprida.', 'conjunto', 'Bancada do laboratório; um braço de robô desmontado em duas peças, com uma régua ao lado e “31 cm” e “+9 cm” num cartão; Dedé e Debinha na bancada. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'bancada', 'situar', 'aparecer', 'cena'),
    F('e', 'A Debinha fez uma tabela de pares que somam trinta e um e foi aumentando a diferença de dois em dois, até chegar a nove.', 'comparacao', 'Na metade esquerda, a tabela da Debinha cresce linha a linha: 16 e 15 (1), 17 e 14 (3), 18 e 13 (5), 19 e 12 (7), 20 e 11 (9).', '', 'bancada', 'mostrar a estratégia 1', 'aparecer', 'tabela-da-debinha'),
    F('e', 'O Dedé usou as duas equações: somando trinta e um com nove, chega a duas vezes a peça maior. A maior tem vinte, e a menor, onze.', 'comparacao', 'Na metade direita, na mesma altura: x + y = 31 e x − y = 9; somando, 2x = 40, x = 20 e y = 11.', '', 'tabela da Debinha', 'mostrar a estratégia 2', 'aparecer', 'equacoes-do-dede'),
    F('e', 'Um colega do clube resolveu em linhas: um, as peças somam trinta e um. Dois, testei dezesseis e quinze: dá trinta e um, serve. Três, a peça maior tem dezesseis.', 'detalhe', 'A solução em três linhas numeradas: “1. Somam 31.”, “2. Testei 16 e 15: 16 + 15 = 31. Serve!”, “3. A maior tem 16.”', '', 'quadro', 'revisar uma solução', 'aparecer', 'solucao-em-linhas'),
    F('c', 'Pelo critério de valer nas duas condições, qual linha falha?', 'detalhe', 'Nada se mexe; as três linhas paradas.', 'h:escuta/curiosa', 'tudo', 'achar a linha', 'lugar-vazio', 'solucao-em-linhas', pausa=3),
    F('r', 'A linha dois. Dezesseis e quinze conferem a soma, mas a diferença dá um, e não nove. Um par só vale quando confere as duas condições.', 'detalhe', 'A linha 2 fica riscada; ao lado, 16 − 15 = 1 ≠ 9 com um x vermelho.', '', 'linhas 1 e 3', 'explicar o engano', 'contorno', 'solucao-em-linhas'),
    F('p', 'A tabela mostra o caminho e serve bem com números pequenos. As equações do Dedé valem para qualquer soma e qualquer diferença, e a conferência nas duas condições fecha a resposta.', 'comparacao', 'As duas metades lado a lado; embaixo das equações, “qualquer soma, qualquer diferença”.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez, com as barras. O plano tem três passos: tirar a diferença, repartir e achar o maior.', 'medio', 'Fusão para o palco do jogo da aula 26; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Tirar a diferença”, “Repartir”, “Achar o maior”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'Juntos são vinte e três, e o maior tem cinco a mais.', 'conjunto', 'Visual do jogo: as duas barras, a de cima com o pedaço de 5 a mais, e o 23 na chave, sem nenhum corte.', 'h:apontar-d/atencao', 'barras', 'apresentar o caso', 'aparecer', 'barras-do-jogo'),
    F('c', 'Antes de tirar o pedaço, aposte: o menor fica abaixo de dez?', 'conjunto', 'O pedaço continua no lugar; nada se corta.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'barras-do-jogo', pausa=3),
    X('u', 'Experimente e revise seu plano.'),
   ]),
  ]),

 # ───────────── Aula 27 · conjuntos que se cruzam (jogo: aula_con_aros, previsão e revisão)
 27: dict(
  objetivo='Contar quem está em pelo menos um de dois grupos pondo no meio dos aros quem está nos dois, separar só A e só B, e explicar por que a soma dos dois grupos conta o meio duas vezes.',
  rever=('No vídeo: quem aceita os dois fica no meio, dentro dos dois aros.',
         'No vídeo: só sensor e só motor já estão sem o meio, então o meio entra somando, uma vez.'),
  clipes=[
   C('Praia ou serra', [H, D, B], 'sala-de-aula-9-ano', FIG_ESCOLA,
     ['quadro-branco', 'quadro-de-investigacao', 'aro-desenhado', 'bolinha-de-pessoa', 'notacao-algebrica', 'numeral-grande'],
     'os dois aros com trinta, doze e dezoito nas regiões e a fórmula com o significado de cada símbolo embaixo, parados, enquanto quem assiste explica em voz alta', [
    F('w', 'Para escolher o destino da viagem de formatura, a turma votou: quarenta e dois querem praia, trinta querem serra, e doze aceitam os dois.', 'conjunto', 'Sala do 9º ano; no quadro branco, um guarda-sol com 42, uma montanha com 30 e os dois juntos com 12, cada um quando é falado; Dedé e Debinha de uniforme. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'quadro', 'situar', 'aparecer', 'cena'),
    V('d', 'Quarenta e dois mais trinta: setenta e dois votos, fechou.', 'medio', 'Dedé fala, diante do quadro branco; na área Hipótese do quadro de investigação: 42 + 30 = 72; nada mais se mexe.', 'b:repouso', 'quadro', 'registrar a aposta', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('t', 'Só que a turma tem sessenta alunos, e todos votaram.', 'detalhe', 'Na área Problema, “turma: 60, todos votaram”, ao lado do 72.', 'd:pensar', 'hipótese', 'pôr a aposta em dúvida', 'aparecer', 'hipotese'),
    F('c', 'De onde vieram os doze votos a mais?', 'detalhe', 'Nada se mexe; o 72 e o 60 pulsam.', 'h:escuta/curiosa', 'tudo', 'pôr a hipótese à prova', 'lugar-vazio', 'hipotese', pausa=3),
    F('e', 'A Debinha desenhou dois aros que se cruzam, praia e serra. Quem aceita os dois fica no meio, dentro dos dois aros.', 'detalhe', 'Na área Teste, dois aros que se cruzam, com o guarda-sol sobre um e a montanha sobre o outro; doze bolinhas entram no meio.', '', 'quadro', 'testar', 'mover', 'aros'),
    F('n', 'Os doze do meio votaram nos dois: estão dentro dos quarenta e dois e também dentro dos trinta. Só praia são trinta, só serra são dezoito, e o meio tem doze: sessenta.', 'detalhe', 'As bolinhas do meio piscam uma vez dentro de cada aro; as três regiões acendem com 30, 12 e 18; um 60 aparece embaixo.', '', 'aros', 'contar junto', 'contar', 'regioes'),
    F('n', 'Na notação de conjuntos, quem está em A ou em B é o número de A, mais o de B, menos o de quem está em A e em B. O menos tira a segunda contagem do meio.', 'detalhe', 'Embaixo dos aros: n(A ∪ B) = n(A) + n(B) − n(A ∩ B), com “∪: ou” e “∩: e, o meio” embaixo dos símbolos; ao lado, 42 + 30 − 12 = 60.', '', 'aros', 'notação com significado', 'aparecer', 'notacao'),
    F('u', 'Diga em voz alta por que o meio entra uma vez só na conta.', 'conjunto', 'Volta aos aros cheios e à fórmula, parados.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', 'contorno', 'aros', pausa=3),
    X('u', 'Quem está nos dois grupos entrou duas vezes. Tire só uma dessas entradas.'),
   ]),
   C('O meio grande', [H, D, B], 'feira-de-ciencias-9-ano', FIG_ESCOLA,
     ['painel-de-votacao', 'aro-desenhado', 'conta-armada', 'solucao-em-linhas', 'cartao-do-plano', 'aros-do-jogo'],
     'os dois aros vazios do jogo, A e B, com trinta e quatro, vinte e sete e oito ao lado e o cartão do plano: a aposta fica com quem assiste', [
    F('w', 'Na feira de ciências, vinte e cinco trabalhos usam sensor, vinte e dois usam motor, e quinze usam os dois.', 'conjunto', 'Feira de ciências; no painel, um ícone de sensor com 25, um de motor com 22 e os dois juntos com 15; Dedé e Debinha de uniforme diante do painel. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'painel', 'situar', 'aparecer', 'cena'),
    F('e', 'O Dedé foi pela fórmula: vinte e cinco mais vinte e dois, menos quinze, dá trinta e dois trabalhos.', 'comparacao', 'Na metade esquerda do painel, a conta do Dedé: 25 + 22 − 15 = 32.', '', 'painel', 'mostrar a estratégia 1', 'aparecer', 'conta-do-dede'),
    F('e', 'A Debinha foi pelas regiões: só sensor são dez, só motor são sete, e o meio tem quinze. Dez, mais quinze, mais sete: trinta e dois também.', 'comparacao', 'Na metade direita, na mesma altura, os aros da Debinha com 10, 15 e 7 nas regiões, acesos um de cada vez.', '', 'conta do Dedé', 'mostrar a estratégia 2', 'contar', 'aros-da-debinha'),
    F('e', 'Depois, o Dedé usou a fórmula nas regiões e escreveu em linhas: um, só sensor, dez. Dois, só motor, sete. Três, tiro o meio: dez mais sete menos quinze dá dois.', 'detalhe', 'A solução do Dedé em três linhas numeradas: “1. Só sensor: 10.”, “2. Só motor: 7.”, “3. Tiro o meio: 10 + 7 − 15 = 2.”', '', 'painel', 'revisar uma solução', 'aparecer', 'solucao-em-linhas'),
    F('c', 'Pelo critério de contar cada trabalho uma vez só, qual linha falha?', 'detalhe', 'Nada se mexe; as três linhas paradas.', 'h:escuta/curiosa', 'tudo', 'achar a linha', 'lugar-vazio', 'solucao-em-linhas', pausa=3),
    F('r', 'A linha três. Só sensor e só motor já estão sem o meio, então o meio entra somando, uma vez. Tirar de novo apaga os quinze que usam os dois.', 'detalhe', 'A linha 3 fica riscada; nos aros, o meio esvazia por um instante e volta a encher.', '', 'linhas 1 e 2', 'explicar o engano', 'contorno', 'solucao-em-linhas'),
    F('p', 'A fórmula é rápida, mas só tira o meio quando os dois grupos o contam. As regiões da Debinha mostram antes de somar se as partes se cruzam ou não, e servem para qualquer pergunta.', 'comparacao', 'As duas metades lado a lado; os aros da Debinha ganham contorno.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez, com dois aros. O plano tem três passos: os dois juntos, só A e só B, e todos.', 'medio', 'Fusão para o palco do jogo da aula 27; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Os dois juntos”, “Só A e só B”, “Todos”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'Trinta e quatro usam A, vinte e sete usam B, e oito usam os dois.', 'conjunto', 'Visual do jogo: dois aros vazios, A e B, e os números 34, 27 e 8 ao lado, aparecendo quando falados.', 'h:apontar-d/atencao', 'aros vazios', 'apresentar o caso', 'aparecer', 'aros-do-jogo'),
    F('c', 'Antes de contar, aposte: quem usa pelo menos um dá trinta e quatro mais vinte e sete, sessenta e um, ou dá menos?', 'conjunto', 'Nenhum número entra nos aros.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'aros-do-jogo', pausa=3),
    X('u', 'Compare sua previsão com o resultado.'),
   ]),
  ]),

 # ───────────── Aula 28 · duas relações ao mesmo tempo (jogo: aula_arq_sistema, previsão e revisão)
 28: dict(
  objetivo='Resolver duas relações ao mesmo tempo tirando uma da outra para isolar um preço, achar o outro e conferir o mesmo par nas duas relações.',
  rever=('No vídeo: tirando uma relação da outra, a parte igual some.',
         'No vídeo: a primeira relação sozinha tem muitos pares; a segunda escolhe um.'),
  clipes=[
   C('Suco e pão de queijo', [H, D, B], 'cantina-da-escola', FIG_ESCOLA,
     ['bandeja', 'copo-de-suco', 'pao-de-queijo', 'quadro-de-investigacao', 'notacao-algebrica', 'numeral-grande'],
     'as duas compras uma embaixo da outra, com a parte igual apagada e o suco que sobrou, e as equações com cada letra nomeada, enquanto quem assiste explica em voz alta', [
    F('w', 'Na cantina, a Debinha pagou dezenove reais por dois sucos e um pão de queijo. O Dedé pagou doze reais por um suco e um pão de queijo.', 'conjunto', 'Cantina; no balcão, a bandeja da Debinha com dois sucos e um pão de queijo e a do Dedé com um suco e um pão de queijo; acima, “R$ 19” e “R$ 12”. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'balcão', 'situar', 'aparecer', 'cena'),
    V('b', 'Dezenove dividido por três: uns seis reais cada coisa.', 'medio', 'Debinha fala, com a bandeja no balcão; na área Hipótese do quadro de investigação: 19 ÷ 3 ≈ 6 por item; nada mais se mexe.', 'd:repouso', 'balcão', 'registrar o chute', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('c', 'Esse chute pode estar certo?', 'detalhe', 'Nada se mexe; a área Teste, vazia, pulsa.', 'h:escuta/curiosa', 'tudo', 'pôr a hipótese à prova', 'lugar-vazio', 'teste', pausa=3),
    F('n', 'Seis mais seis mais seis dá dezoito, e não dezenove. E dividir por três supõe três preços iguais, mas suco e pão de queijo custam diferente.', 'detalhe', 'Na área Teste: 6 + 6 + 6 = 18 ≠ 19, com um x vermelho; o suco e o pão de queijo aparecem em tamanhos diferentes.', '', 'hipótese', 'testar', 'aparecer', 'teste'),
    F('n', 'Em equações: dois esse mais pê é igual a dezenove, e esse mais pê é igual a doze. Esse é o preço do suco, e pê, o do pão de queijo.', 'detalhe', 'As duas compras viram 2s + p = 19 e s + p = 12, com “s: o suco” e “p: o pão de queijo” embaixo das letras.', '', 'balcão', 'notação com significado', 'aparecer', 'notacao'),
    F('i', 'Repare: a compra da Debinha é a do Dedé com mais um suco. Tirando uma relação da outra, a parte igual some: sobra um suco, de dezenove menos doze, sete reais.', 'detalhe', 'A bandeja do Dedé desce sobre a da Debinha; o suco e o pão de queijo iguais se apagam e sobra um suco; embaixo, (2s + p) − (s + p) = s = 7.', '', 'equações', 'nomear a ideia', 'separar-juntar', 'notacao'),
    F('n', 'Daí o pão de queijo custa doze menos sete, cinco reais. Conferindo nas duas: catorze mais cinco dá dezenove, e sete mais cinco dá doze.', 'detalhe', 'Na área Teste: p = 12 − 7 = 5; depois 2 · 7 + 5 = 19 e 7 + 5 = 12, os dois com visto verde.', '', 'bandejas', 'conferir as duas relações', 'troca-estado', 'teste'),
    F('u', 'Explique em voz alta por que tirar uma compra da outra deixa só um suco.', 'conjunto', 'Volta às duas bandejas e ao quadro de investigação completo, parados.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', 'contorno', 'quadro-de-investigacao', pausa=3),
    X('u', 'Os itens comuns se cancelam. Sobra o suco extra.'),
   ]),
   C('Uma relação só não decide', [H, D, B], 'sala-do-gremio', FIG_ESCOLA,
     ['camiseta-da-turma', 'bone', 'tabela-de-pares', 'solucao-em-linhas', 'cartao-do-plano', 'barras-do-jogo'],
     'as duas barras do jogo, vinte e oito e dezessete, inteiras, com o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'O grêmio encomendou camisetas e bonés. Duas camisetas e um boné custam cem reais, e uma camiseta e um boné custam sessenta e cinco.', 'conjunto', 'Sala do grêmio; sobre a mesa, uma camiseta e um boné com o logotipo da turma e um cartaz com “2 camisetas + 1 boné = R$ 100” e “1 camiseta + 1 boné = R$ 65”; Dedé e Debinha de uniforme. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'mesa', 'situar', 'aparecer', 'cena'),
    F('e', 'A Debinha listou pares que servem na primeira relação: camiseta quarenta e boné vinte, camiseta trinta e cinco e boné trinta, camiseta trinta e boné quarenta.', 'comparacao', 'Na metade esquerda, a tabela da Debinha: (40, 20), (35, 30), (30, 40), cada linha com “= 100” verde.', '', 'mesa', 'mostrar a estratégia 1', 'aparecer', 'tabela-da-debinha'),
    F('c', 'Os três pares dão cem na primeira. Qual deles serve também na segunda?', 'comparacao', 'Nada se mexe; a coluna “2ª relação”, vazia, pulsa.', 'h:escuta/curiosa', 'tudo', 'prever', 'lugar-vazio', 'tabela-da-debinha', pausa=3),
    F('n', 'Só camiseta trinta e cinco e boné trinta, que somam sessenta e cinco. A primeira relação sozinha tem muitos pares; a segunda escolhe um.', 'comparacao', 'Na coluna da 2ª relação: 60 ✗, 65 ✓, 70 ✗.', '', 'tabela', 'conferir', 'troca-estado', 'tabela-da-debinha'),
    F('e', 'O Dedé tirou uma relação da outra: cem menos sessenta e cinco, trinta e cinco reais a camiseta, direto.', 'comparacao', 'Na metade direita, na mesma altura: (2c + b) − (c + b) = c = 100 − 65 = 35.', '', 'tabela da Debinha', 'mostrar a estratégia 2', 'aparecer', 'conta-do-dede'),
    F('e', 'Um colega escreveu em linhas: um, duas camisetas e um boné custam cem. Dois, testei quarenta e vinte, e deu cem. Três, então o par serve.', 'detalhe', 'A solução em três linhas numeradas: “1. 2 camisetas + 1 boné = 100.”, “2. Testei 40 e 20: 40 + 40 + 20 = 100.”, “3. Então o par serve.”', '', 'mesa', 'revisar uma solução', 'aparecer', 'solucao-em-linhas'),
    F('c', 'Qual linha não passa no critério de conferir o mesmo par nas duas relações?', 'detalhe', 'Nada se mexe; as três linhas paradas.', 'h:escuta/curiosa', 'tudo', 'achar a linha', 'lugar-vazio', 'solucao-em-linhas', pausa=3),
    F('r', 'A linha três. Na segunda, quarenta mais vinte dá sessenta, e não sessenta e cinco. A subtração do Dedé chega direto, e vale quando as duas compras têm uma parte igual para sumir.', 'detalhe', 'A linha 3 fica riscada; ao lado, 40 + 20 = 60 ≠ 65; embaixo das duas metades, “uma parte igual nas duas”.', '', 'linhas 1 e 2', 'explicar o engano', 'contorno', 'solucao-em-linhas'),
    F('u', 'Agora é a sua vez, com ingressos. O plano tem três passos: tirar a segunda da primeira, achar o inteiro e achar o reduzido.', 'medio', 'Fusão para o palco do jogo da aula 28; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Tirar a 2ª da 1ª”, “Achar o inteiro”, “Achar o reduzido”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'Dois inteiros e um reduzido custam vinte e oito, e um inteiro e um reduzido custam dezessete.', 'conjunto', 'Visual do jogo: a 1ª barra (inteiro, inteiro, reduzido) com 28 e a 2ª barra (inteiro, reduzido) com 17, em escala, aparecendo quando faladas.', 'h:apontar-d/atencao', 'barras', 'apresentar o caso', 'aparecer', 'barras-do-jogo'),
    F('c', 'Antes de mexer nas barras, aposte: tirando a segunda barra da primeira, o que sobra?', 'conjunto', 'As barras continuam inteiras.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'barras-do-jogo', pausa=3),
    X('u', 'Teste seu palpite nos dois casos.'),
   ]),
  ]),

 # ───────────── Aula 29 · desfazer um procedimento (jogo: aula_inv_maquina, previsão e revisão)
 29: dict(
  objetivo='Desfazer um procedimento de dois passos com a operação inversa, do último passo para o primeiro, e conferir a entrada rodando a máquina para a frente, na ordem dela.',
  rever=('No vídeo: desfaça do último passo para o primeiro, com a operação inversa.',
         'No vídeo: a conferência roda na ordem da máquina.'),
  clipes=[
   C('Do fim para o começo', [H, D, B], 'quarto-do-dede-arquiteto', FIG_CASA,
     ['notebook', 'quadro-de-investigacao', 'maquina-de-passos', 'notacao-algebrica', 'numeral-grande', 'caixa-de-presente'],
     'a máquina do poder desfeita do fim para o começo, com a equação e a conferência para a frente embaixo, parada, enquanto quem assiste explica em voz alta', [
    F('w', 'No jogo do Dedé, um poder multiplica os pontos por quatro e depois cobra nove de taxa. Depois do poder, a Debinha ficou com cinquenta e um pontos.', 'conjunto', 'Quarto do Dedé; no notebook, a tela do jogo com o poder “× 4, depois − 9” e o placar “51”; Debinha com o controle, Dedé ao lado. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:sentado', 'notebook', 'situar', 'aparecer', 'cena'),
    F('e', 'Ela quer saber com quantos pontos entrou.', 'detalhe', 'O quadro de investigação ao lado; na área Problema, uma máquina com duas caixas, “× 4” e “− 9”, a entrada “?” e a saída 51.', '', 'notebook', 'apresentar o problema', 'aparecer', 'quadro-de-investigacao'),
    V('d', 'Eu desfaço na ordem do poder: primeiro divido por quatro.', 'medio', 'Dedé fala, sentado ao lado da Debinha, olhando o notebook; na área Hipótese aparece “51 ÷ 4”; nada mais se mexe.', 'b:sentado', 'problema', 'registrar o plano', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('t', 'Cinquenta e um dividido por quatro não dá um número inteiro.', 'detalhe', 'Na área Hipótese, a conta se completa: 51 ÷ 4 = 12,75, com um ponto de interrogação.', 'd:pensar', 'problema', 'testar o plano', 'aparecer', 'hipotese'),
    F('c', 'Qual passo deveria ser desfeito primeiro?', 'detalhe', 'Nada se mexe; as duas caixas da máquina pulsam.', 'h:escuta/curiosa', 'tudo', 'pôr a hipótese à prova', 'lugar-vazio', 'maquina', pausa=3),
    F('n', 'O último. Desfaça do último passo para o primeiro, com a operação inversa. A taxa veio por último, e tirar nove se desfaz somando nove: cinquenta e um mais nove, sessenta.', 'detalhe', 'Na área Teste, a máquina roda de trás para a frente: a caixa “− 9” vira “+ 9” e 51 vira 60.', '', 'hipótese', 'testar', 'troca-estado', 'maquina'),
    F('n', 'Depois, multiplicar por quatro se desfaz dividindo por quatro: sessenta dividido por quatro, quinze.', 'detalhe', 'A caixa “× 4” vira “÷ 4” e 60 vira 15 na entrada.', '', 'máquina', 'testar', 'troca-estado', 'maquina'),
    F('i', 'É como abrir um presente: o papel foi o último a entrar, então sai primeiro, e só depois abre a caixa.', 'detalhe', 'Um presente embrulhado: o papel sai primeiro, depois a tampa da caixa abre.', '', 'máquina', 'analogia', 'analogia', 'presente'),
    F('n', 'Na notação, quatro xis menos nove é igual a cinquenta e um, e desfazer a máquina é resolver a equação. A conferência roda para a frente: quinze vezes quatro, sessenta, menos nove, cinquenta e um.', 'detalhe', 'Embaixo da máquina: 4x − 9 = 51, com “x: os pontos da entrada”; depois 4x = 60, x = 15; e 15 · 4 − 9 = 51 com um visto verde.', '', 'máquina', 'notação com significado', 'aparecer', 'notacao'),
    F('u', 'Explique em voz alta por que desfazer na ordem do poder não funcionou.', 'conjunto', 'Volta à máquina desfeita e ao quadro de investigação completo, parados.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', 'contorno', 'quadro-de-investigacao', pausa=3),
    X('u', 'Desfaça a última operação primeiro. Depois, teste a volta.'),
   ]),
   C('Os parênteses guardam a ordem', [H, D, B], 'laboratorio-maker', FIG_CASA,
     ['microcontrolador', 'maquina-de-passos', 'solucao-em-linhas', 'notacao-algebrica', 'cartao-do-plano', 'maquina-do-jogo'],
     'a máquina do jogo com as duas caixas, vezes três e menos sete, a saída trinta e dois e a entrada vazia, com o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'No laboratório, a turma programou uma máquina de números: ela soma seis e depois multiplica por cinco. Saiu setenta.', 'conjunto', 'Bancada; um microcontrolador ligado a um visor com “+ 6, depois × 5” e a saída “70”; Dedé e Debinha diante da bancada. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'visor', 'situar', 'aparecer', 'cena'),
    F('e', 'O Dedé desfez na ordem escrita: tirou seis, sessenta e quatro, e dividiu por cinco. Não deu inteiro.', 'comparacao', 'Na metade esquerda, as contas do Dedé: 70 − 6 = 64 e 64 ÷ 5 = 12,8, com um ponto de interrogação.', '', 'visor', 'mostrar a estratégia 1', 'aparecer', 'contas-do-dede'),
    F('e', 'A Debinha desfez do fim para o começo: setenta dividido por cinco, catorze, e catorze menos seis, oito.', 'comparacao', 'Na metade direita, na mesma altura: 70 ÷ 5 = 14 e 14 − 6 = 8.', '', 'contas do Dedé', 'mostrar a estratégia 2', 'aparecer', 'contas-da-debinha'),
    F('e', 'Para conferir, o Dedé escreveu em linhas: um, a máquina soma seis e multiplica por cinco. Dois, a entrada é oito. Três, oito vezes cinco mais seis dá quarenta e seis, e não setenta, então oito está errado.', 'detalhe', 'A conferência do Dedé em três linhas numeradas: “1. + 6, depois × 5.”, “2. Entrada: 8.”, “3. 8 × 5 + 6 = 46 ≠ 70: 8 está errado.”', '', 'contas', 'revisar uma solução', 'aparecer', 'solucao-em-linhas'),
    F('c', 'Qual linha não passa no critério de rodar a máquina na ordem dela?', 'detalhe', 'Nada se mexe; as três linhas paradas.', 'h:escuta/curiosa', 'tudo', 'achar a linha', 'lugar-vazio', 'solucao-em-linhas', pausa=3),
    F('r', 'A linha três. A máquina soma seis antes de multiplicar, e os parênteses guardam essa ordem: oito mais seis, entre parênteses, vezes cinco, dá setenta.', 'detalhe', 'A linha 3 fica riscada; embaixo, (8 + 6) × 5 = 70, com “primeiro o que está dentro” embaixo dos parênteses.', '', 'linhas 1 e 2', 'explicar o engano', 'contorno', 'solucao-em-linhas'),
    F('p', 'Desfazer na ordem escrita só dá certo por acaso. Do último passo para o primeiro funciona com qualquer máquina, e a conferência roda na ordem da máquina.', 'comparacao', 'As duas metades lado a lado; embaixo da da Debinha, “do último para o primeiro”; uma seta para a frente sobre a máquina.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez. O plano tem três passos: desfazer o último, desfazer o primeiro e conferir.', 'medio', 'Fusão para o palco do jogo da aula 29; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Desfazer o último”, “Desfazer o primeiro”, “Conferir”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'A máquina triplica e depois tira sete. Saiu trinta e dois.', 'conjunto', 'Visual do jogo: a máquina com as caixas “× 3” e “− 7”, a saída 32 e a entrada “?”.', 'h:apontar-d/atencao', 'máquina', 'apresentar o caso', 'aparecer', 'maquina-do-jogo'),
    F('c', 'Antes de desfazer, aposte: qual passo você desfaz primeiro?', 'conjunto', 'Nenhuma caixa se mexe.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'maquina-do-jogo', pausa=3),
    X('u', 'Experimente e revise seu plano.'),
   ]),
  ]),

 # ───────────── Aula 30 · a soma mágica (jogo: aula_inv_magico, previsão e revisão)
 30: dict(
  objetivo='Achar a soma de cada linha do quadrado mágico somando todos os números e repartindo em três, completar a grade pelas linhas com uma casa só vazia e prever quanto a soma cresce quando todos os números crescem igual.',
  rever=('No vídeo: as três juntas usam cada número uma vez. Então a soma de todos se reparte igualmente entre as três.',
         'No vídeo: o atalho do Dedé tem uma condição: todos os números crescem o mesmo tanto.'),
  clipes=[
   C('A soma que cada linha precisa ter', [H, D, B], 'sala-do-gremio', FIG_ESCOLA,
     ['grade-tres-por-tres', 'cartao-de-numero', 'quadro-de-investigacao', 'notacao-algebrica', 'numeral-grande'],
     'a grade vazia com as nove dezenas ao lado e a conta da soma mágica embaixo, parada, enquanto quem assiste explica em voz alta', [
    F('w', 'Para a gincana do grêmio, a Debinha quer pôr as dezenas de dez a noventa numa grade de três por três, com a mesma soma em cada linha, coluna e diagonal.', 'conjunto', 'Sala do grêmio; sobre a mesa, uma grade 3 × 3 de papelão e nove cartões: 10, 20, … 90; Dedé e Debinha de uniforme. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'mesa', 'situar', 'aparecer', 'cena'),
    V('b', 'Vou pondo e trocando até todas as linhas darem certo.', 'medio', 'Debinha fala, segurando os cartões sobre a grade; nada mais se mexe.', 'd:repouso', 'mesa', 'registrar o plano', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('t', 'Depois de dez trocas, uma linha deu certo, e as outras não.', 'detalhe', 'Na área Hipótese do quadro de investigação, a grade bagunçada com uma linha verde e as outras vermelhas.', 'b:pensar', 'mesa', 'registrar a tentativa', 'aparecer', 'hipotese'),
    F('c', 'Dá para saber quanto cada linha precisa somar antes de pôr qualquer número?', 'detalhe', 'Nada se mexe; uma interrogação ao lado de cada linha.', 'h:escuta/curiosa', 'tudo', 'levantar uma hipótese', 'lugar-vazio', 'hipotese', pausa=3),
    F('n', 'O Dedé olhou para as linhas: as três juntas usam cada número uma vez. Então a soma de todos se reparte igualmente entre as três.', 'detalhe', 'Na área Teste, a grade vazia; as três linhas acendem uma de cada vez, e os nove cartões caem, cada um numa linha.', '', 'quadro', 'nomear a ideia', 'separar-juntar', 'teste'),
    F('n', 'Dez mais vinte, até noventa, dá quatrocentos e cinquenta. Repartido em três: cento e cinquenta por linha.', 'detalhe', 'Embaixo: 10 + 20 + … + 90 = 450 e 450 ÷ 3 = 150.', '', 'grade', 'contar junto', 'aparecer', 'teste'),
    F('n', 'Na notação, três éle é igual a ésse: éle é a soma de uma linha, e ésse, a soma de todos os números.', 'detalhe', 'Embaixo da conta: 3L = S, com “L: a soma de uma linha” e “S: a soma de todos” embaixo das letras; depois, L = S ÷ 3.', '', 'conta', 'notação com significado', 'aparecer', 'notacao'),
    F('t', 'A conta diz quanto cada linha precisa somar, mas não monta a grade. Para montar, comece pela linha que tem uma casa só vazia.', 'detalhe', 'Uma grade com duas casas de uma linha preenchidas; a casa vazia dessa linha pulsa.', '', 'conta', 'mostrar o limite', 'lugar-vazio', 'teste'),
    F('u', 'Explique em voz alta por que dá para repartir a soma total em três partes iguais.', 'conjunto', 'Volta à grade vazia e à conta, paradas.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', 'contorno', 'quadro-de-investigacao', pausa=3),
    X('u', 'Cada linha tem a mesma soma e cada casa entra uma vez.'),
   ]),
   C('Todos crescem igual', [H, D, B, Zp], 'sala-do-gremio', FIG_ESCOLA,
     ['grade-tres-por-tres', 'cartao-de-numero', 'solucao-em-linhas', 'numeral-grande', 'cartao-do-plano', 'grade-do-jogo'],
     'a grade do jogo com as casas dadas e as peças soltas ao lado, sem nenhum total, com o cartão do plano: a aposta fica com quem assiste', [
    F('w', 'Na segunda rodada da gincana, os números passaram a ser de vinte a cem, de dez em dez.', 'conjunto', 'Sala do grêmio; os nove cartões trocam de número: 20, 30, … 100; Dedé e Debinha diante da grade. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'mesa', 'situar', 'aparecer', 'cena'),
    F('e', 'A Debinha refez a conta toda: vinte mais trinta, até cem, dá quinhentos e quarenta, e dividido por três, cento e oitenta.', 'comparacao', 'Na metade esquerda: 20 + 30 + … + 100 = 540 e 540 ÷ 3 = 180.', '', 'mesa', 'mostrar a estratégia 1', 'aparecer', 'conta-da-debinha'),
    F('e', 'O Dedé foi por um atalho: cada número cresceu dez, e cada linha tem três números. Então cada linha cresce trinta: cento e cinquenta mais trinta, cento e oitenta.', 'comparacao', 'Na metade direita, na mesma altura: uma linha com três cartões, cada um com “+10”; embaixo, 150 + 3 × 10 = 180.', '', 'conta da Debinha', 'mostrar a estratégia 2', 'aparecer', 'atalho-do-dede'),
    F('e', 'Antes, a Debinha tinha anotado em linhas: um, cada número cresceu dez. Dois, então cada linha cresce dez. Três, cento e cinquenta mais dez, cento e sessenta.', 'detalhe', 'A anotação da Debinha em três linhas numeradas: “1. Cada número cresceu 10.”, “2. Cada linha cresce 10.”, “3. 150 + 10 = 160.”', '', 'contas', 'revisar uma solução', 'aparecer', 'solucao-em-linhas'),
    F('c', 'Pelo critério de contar quantos números cada linha tem, qual linha falha?', 'detalhe', 'Nada se mexe; as três linhas paradas.', 'h:escuta/curiosa', 'tudo', 'achar a linha', 'lugar-vazio', 'solucao-em-linhas', pausa=3),
    F('r', 'A linha dois. Cada linha tem três números, e cada um deles cresceu dez: a linha cresce três vezes dez.', 'detalhe', 'A linha 2 fica riscada; numa linha da grade, os três cartões mostram “+10” cada um.', '', 'linhas 1 e 3', 'explicar o engano', 'contorno', 'solucao-em-linhas'),
    Z('E se só o noventa crescesse, o atalho ainda funcionava?', 'medio', 'O Zappy pousa no canto da mesa, longe da grade e das contas, e fala; Helena e a dupla olham para ele.', 'h:escuta/curiosa d:pensar b:repouso', 'as duas estratégias', 'propor o caso de fronteira'),
    F('t', 'Boa pergunta, Zappy! Aí as linhas que passam por ele mudariam, e as outras não. O atalho do Dedé tem uma condição: todos os números crescem o mesmo tanto.', 'comparacao', 'As duas metades lado a lado; numa grade de exemplo, só o cartão de 90 cresce, e as linhas que passam por ele ficam vermelhas.', 'z:pensando', 'as duas estratégias', 'mostrar o limite', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez. O plano tem três passos: somar todos, repartir em três e completar a grade.', 'medio', 'Fusão para o palco do jogo da aula 30; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Somar todos”, “Repartir em 3”, “Completar”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'Os números vão de cinco a treze, e alguns já estão na grade.', 'conjunto', 'Visual do jogo: a grade com as casas dadas e as peças soltas na bandeja, sem nenhum total.', 'h:apontar-d/atencao', 'grade', 'apresentar o caso', 'aparecer', 'grade-do-jogo'),
    F('c', 'Antes de somar, aposte: a soma de cada linha passa de trinta?', 'conjunto', 'Nenhuma peça entra na grade.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'grade-do-jogo', pausa=3),
    X('u', 'Compare sua previsão com o resultado.'),
   ]),
  ]),
}
