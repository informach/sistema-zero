"""Inventor, módulo 7: aulas 25 a 28 (divisão em etapas e o resto, soma dos ângulos pelos triângulos de um canto,
quadrado mágico pela soma de todos, desfazer uma máquina do último passo para o primeiro).

Estas aulas têm dois clipes (`ideia` e `aplicar`); o Faça você vem depois do clipe 2 e fecha a aula.
"""
from . import B, C, D, F, H, V, X, Z, Zp

FIGURINOS = {
    'dede-inventor-oficina': ('Dedé', 'Avental de lona azul-marinho com bolsos sobre a camisa vermelha aberta e a camiseta azul-marinho, jeans e tênis vermelho', '**falta**'),
    'debinha-inventor-oficina': ('Debinha', 'Avental de lona rosa-escuro sobre a camiseta rosa, a jaqueta jeans clara amarrada na cintura, legging azul-marinho e tênis rosa; o cabelo preso num coque baixo, com a franja de sempre', '**falta**'),
}

CENARIOS = {
    'deposito-da-escola': 'Depósito da escola no dia da corrida: fardos de garrafinhas de água, caixas de papelão abertas, uma mesa dobrável e uma prancheta; a vista de cima da mesa',
    'mural-do-intervalo': 'Corredor da escola com o mural de desafios do intervalo: um quadrado de três por três desenhado num papel grande, canetas presas por barbante e um banco encostado na parede; a vista de frente do quadrado',
    'sala-de-estar-com-tv': 'Sala de estar com sofá, tapete, televisão e o console de videogame; a vista de frente da tela, com o placar grande e legível',
}

AULAS = {
 # ───────────── Aula 25 · dividir em etapas e o resto (jogo: aula_con_divisao, com previsão e "Por quê?")
 25: dict(
  objetivo='Dividir uma quantidade grande tirando primeiro os grupos grandes e depois os menores, escrever o resultado como grupos vezes o tamanho do grupo mais o resto, e explicar por que o resto é sempre menor que o grupo.',
  rever=('No vídeo: tire primeiro os grupos grandes e depois os menores.',
         'No vídeo: o resto é sempre menor que o tamanho do grupo.'),
  clipes=[
   C('Grupos grandes primeiro', [H, D, B, Zp], 'laboratorio-maker', {D: 'dede-inventor-oficina', B: 'debinha-inventor-oficina'},
     ['parafuso', 'kit-de-robotica', 'pote-de-parafusos', 'quadro-de-investigacao', 'quadro-de-registro', 'numeral-grande', 'analogia-pagar-com-notas'],
     'o quadro de registro com cem kits, setenta kits e a sobra de três, e a conta escrita embaixo, parados, enquanto quem assiste explica o que cada número da conta quer dizer', [
    F('w', 'O clube de robótica do Dedé e da Debinha recebeu seiscentos e oitenta e três parafusos, e cada kit de montagem leva quatro.', 'conjunto', 'Bancada do laboratório; Dedé e Debinha de avental diante de um pote enorme de parafusos e de uma fila de kits vazios. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'pote', 'situar', 'aparecer', 'cena'),
    F('c', 'Quantos kits completos dá para montar, e sobra algum parafuso?', 'conjunto', 'Na área Problema do quadro de investigação: 683 parafusos, kits de 4; a área Hipótese pulsa.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'levantar uma hipótese', 'lugar-vazio', 'hipotese', pausa=3),
    Z('Eu separo de quatro em quatro; só vai levar a tarde inteira!', 'medio', 'O Zappy aparece ao lado do pote, longe do quadro de investigação, e fala; nada mais se mexe.', 'h:escuta/satisfeita d:repouso b:repouso', 'pote', 'propor o caminho lento, com humor'),
    F('e', 'Tem jeito mais rápido, Zappy: tire primeiro os grupos grandes e depois os menores.', 'detalhe', 'Um quadro de registro aparece embaixo do pote, com três linhas vazias.', 'z:pensando', 'pote', 'mostrar a estratégia', 'aparecer', 'registro'),
    F('n', 'Cem kits usam quatrocentos parafusos, e sobram duzentos e oitenta e três. Mais cem kits já não cabem, mas setenta cabem: usam duzentos e oitenta, e sobram três.', 'detalhe', 'No registro, a linha 100 kits → 400 acende e o pote baixa; depois a linha 70 kits → 280, e o pote fica só com 3 parafusos.', '', 'registro', 'contar junto', 'separar-juntar', 'registro'),
    F('c', 'Dá para montar mais um kit com esses três parafusos?', 'detalhe', 'Os três parafusos parados no fundo do pote.', '', 'tudo', 'prever', 'lugar-vazio', 'sobra', pausa=3),
    F('p', 'Não dá, porque um kit precisa de quatro. São cento e setenta kits, e o resto é três.', 'detalhe', 'O 170 aparece somando as duas linhas do registro; o 3 ganha contorno com o rótulo “resto”.', '', 'registro', 'mostrar o resultado', 'contar', 'registro'),
    F('n', 'Dá para escrever tudo numa linha só: seiscentos e oitenta e três é igual a quatro vezes cento e setenta, mais três. Cada número conta uma coisa: o total, o tamanho do kit, quantos kits e o que sobrou.', 'detalhe', 'Embaixo do registro aparece 683 = 4 × 170 + 3, e cada número ganha um rótulo curto: total, por kit, kits, resto.', '', 'registro', 'notação com significado', 'aparecer', 'notacao'),
    F('e', 'É como pagar uma compra com as notas maiores primeiro: só no fim entram as moedas.', 'proximo', 'Desenho de 2 a 3 s no mesmo traço: uma mão separa duas notas grandes, depois uma nota pequena e, por último, algumas moedas sobre o balcão.', 'h:repouso/satisfeita', 'nada da cena principal', 'analogia', 'analogia', 'quadro-analogia', transicao='corte'),
    F('u', 'Aponte cada número da conta e pense o que ele conta: o total, o kit, os kits ou a sobra.', 'detalhe', 'Volta ao registro com a conta 683 = 4 × 170 + 3, parada.', 'h:escuta/atencao', 'tudo', 'passar a vez', 'contorno', 'notacao', pausa=3, transicao='corte'),
    X('u', 'O resto conta as peças que não completam outro kit.'),
   ]),
   C('Um resto grande demais', [H, D, B], 'deposito-da-escola', {D: 'dede-inventor-escola', B: 'debinha-inventor-escola'},
     ['garrafinha-de-agua', 'caixa-de-papelao', 'prancheta', 'folha-de-contas', 'cartao-do-plano', 'estoque-do-jogo'],
     'o estoque do jogo com mil seiscentos e quarenta e sete peças e o grupo de oito, sem nenhum grupo tirado, e o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'No dia da corrida da escola, o Dedé e a Debinha precisavam guardar quinhentas e trinta garrafinhas de água em caixas de nove.', 'conjunto', 'Depósito da escola; Dedé e Debinha de uniforme, cada um com uma prancheta, diante de uma montanha de garrafinhas e de caixas de papelão vazias. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'garrafinhas', 'situar', 'aparecer', 'cena'),
    F('e', 'O Dedé foi de dez em dez caixas: cinquenta caixas usaram quatrocentas e cinquenta garrafinhas, e sobraram oitenta. Depois, mais sete caixas usaram sessenta e três, e sobraram dezessete.', 'comparacao', 'Na metade esquerda, a prancheta do Dedé, uma linha de cada vez: 50 caixas → 450, sobram 80; 7 caixas → 63, sobram 17.', '', 'garrafinhas', 'mostrar a estratégia 1', 'aparecer', 'prancheta-do-dede'),
    V('d', 'Sobraram dezessete, então anoto aqui: resto dezessete.', 'comparacao', 'Dedé fala e circula o 17 na prancheta; nada mais se mexe.', 'b:repouso', 'garrafinhas', 'apostar numa conclusão', 'contorno', tom='[confident, clear, unhurried voice]'),
    F('e', 'A Debinha também começou com cinquenta caixas e as oitenta que sobraram. Depois, oito caixas usaram setenta e duas, e sobraram oito.', 'comparacao', 'Na metade direita, na mesma altura, a prancheta da Debinha: 50 caixas → 450, sobram 80; 8 caixas → 72, sobram 8.', '', 'prancheta do Dedé', 'mostrar a estratégia 2', 'aparecer', 'prancheta-da-debinha'),
    F('c', 'Os dois partiram do mesmo começo e chegaram a sobras diferentes. Qual sobra pode ser o resto, e como dá para saber sem refazer a conta?', 'comparacao', 'As duas pranchetas paradas, lado a lado; o 17 e o 8 com contorno.', '', 'tudo', 'comparar estratégias', alvo='duas-estrategias', pausa=3, ancora='Qual sobra pode ser o resto, e como dá para saber sem refazer a conta?'),
    F('r', 'Dezessete garrafinhas ainda enchem mais uma caixa de nove. Por isso, o resto é sempre menor que o tamanho do grupo: se sobrar nove ou mais, ainda cabe mais um grupo.', 'comparacao', 'Nove das 17 garrafinhas do Dedé pulam para uma caixa nova; sobram 8, igual à prancheta da Debinha.', '', 'prancheta da Debinha', 'nomear a ideia', 'separar-juntar', 'prancheta-do-dede'),
    F('p', 'O Dedé acrescentou a caixa que faltava, e as duas pranchetas passaram a dizer a mesma coisa.', 'conjunto', 'Volta ao depósito: Dedé corrige a prancheta e mostra para a Debinha, que confere; os dois sorriem.', 'h:apresentar/satisfeita d:comemorar b:repouso', 'pranchetas', 'conferir', 'troca-estado', 'cena'),
    F('u', 'Agora é a sua vez. O plano tem três passos: grupos grandes, grupos menores e o que sobra.', 'medio', 'Fusão para o palco do jogo da aula 25; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Grupos grandes”, “Grupos menores”, “O que sobra”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'O estoque tem mil seiscentos e quarenta e sete peças, e cada grupo leva oito.', 'conjunto', 'Visual do jogo: o estoque com 1647 peças e o grupo de 8, sem nenhum grupo tirado.', 'h:apontar-d/atencao', 'estoque', 'apresentar o caso', 'aparecer', 'estoque-do-jogo'),
    F('c', 'Antes de tirar, aposte: cabem mais ou menos que duzentos grupos?', 'conjunto', 'Nenhum grupo sai do estoque.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'estoque-do-jogo', pausa=3),
    X('u', 'Forme os grupos e confira o resto.'),
   ]),
  ]),

 # ───────────── Aula 26 · a soma dos ângulos pelos triângulos de um canto (jogo: aula_con_diagonais, com previsão e "Por quê?")
 26: dict(
  objetivo='Somar os ângulos de um polígono cortando-o em triângulos com as diagonais de um canto e explicar, pelos lados que encostam nesse canto, por que os triângulos são sempre dois a menos que os lados.',
  rever=('No vídeo: de um canto, as diagonais cortam o polígono em triângulos, e cada triângulo soma cento e oitenta graus.',
         'No vídeo: os dois lados que encostam no canto não ganham triângulo próprio.'),
  clipes=[
   C('Triângulos a partir de um canto', [H, D], 'quarto-do-dede-inventor', {D: 'dede-inventor'},
     ['notebook', 'emblema-da-guilda', 'decagono', 'canto-amarelo', 'diagonal', 'arco-de-angulo', 'numeral-grande', 'quadro-de-investigacao'],
     'o decágono com as diagonais do canto amarelo e os oito triângulos coloridos, parados, enquanto quem assiste conta os triângulos com o dedo', [
    F('w', 'O Dedé está desenhando o emblema da guilda do jogo dele, e o emblema tem dez lados: é um decágono.', 'conjunto', 'Quarto do Dedé; no notebook, o emblema azul-marinho de dez lados, grande, com uma estrela amarela no centro. Helena à esquerda.', 'h:apresentar/curiosa d:sentado', 'notebook', 'situar', 'aparecer', 'cena'),
    F('e', 'Ele quer saber quanto somam os dez ângulos de dentro do emblema, sem medir um por um.', 'detalhe', 'O decágono sozinho, com um arco pequeno em cada canto; na área Problema do quadro de investigação, “soma dos 10 ângulos”.', '', 'emblema', 'apresentar o problema', 'contorno', 'angulos'),
    F('e', 'Lembra do pentágono? De um canto, as diagonais cortam o polígono em triângulos, e cada triângulo soma cento e oitenta graus.', 'detalhe', 'Um canto do decágono fica amarelo.', '', 'decágono', 'retomar a ideia', 'troca-estado', 'canto-amarelo'),
    V('d', 'Aposto que cada lado faz um triângulo, então são dez.', 'detalhe', 'Dedé fala, olhando o emblema; na área Hipótese aparece “10 lados → 10 triângulos?”; nada mais se mexe.', '', 'decágono', 'apostar numa hipótese', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('c', 'Você concorda?', 'detalhe', 'O decágono e a hipótese parados.', 'h:escuta/curiosa d:sentado', 'tudo', 'pôr a hipótese à prova', 'lugar-vazio', 'hipotese', pausa=3),
    F('n', 'O teste é traçar. Do canto amarelo saem diagonais para todos os cantos que não são vizinhos dele, e aparecem oito triângulos.', 'detalhe', 'Do canto amarelo saem sete diagonais, uma de cada vez; os oito triângulos ganham cores diferentes e um número cada, de 1 a 8.', '', 'canto amarelo', 'testar', 'contar', 'triangulos'),
    F('p', 'Oito triângulos de cento e oitenta graus: oito vezes cento e oitenta, mil quatrocentos e quarenta graus. Os ângulos dos triângulos juntos cobrem exatamente os ângulos do emblema.', 'detalhe', 'Embaixo, 8 × 180° = 1440°; os arcos dos cantos do decágono acendem, cobertos pelos ângulos dos triângulos.', '', 'triângulos', 'mostrar o resultado', 'aparecer', 'conta'),
    F('t', 'Só cuidado: cento e oitenta graus é a soma de um triângulo inteiro, e não o tamanho de um canto do emblema.', 'medio', 'Helena de volta; ao lado, um triângulo com os três arcos juntos numa meia volta e, separado, um canto do emblema com um arco menor.', 'h:apresentar/atencao d:pensar', 'octógono', 'o limite da ideia', 'aparecer', 'cena'),
    F('u', 'Com o dedo na tela, conte os triângulos que saem do canto amarelo e diga quantos são.', 'detalhe', 'Volta ao decágono com as diagonais e os oito triângulos coloridos, parado.', 'h:escuta/atencao', 'tudo', 'passar a vez', 'contorno', 'triangulos', pausa=3),
    X('u', 'De um canto do decágono, são oito triângulos.'),
   ]),
   C('A tabela e o porquê', [H, D, B], 'sala-de-aula-fundamental', {D: 'dede-inventor-escola', B: 'debinha-inventor-escola'},
     ['quadro-branco', 'tabela-de-poligonos', 'quadrilatero', 'pentagono', 'hexagono', 'octogono', 'decagono', 'diagonal', 'cartao-do-plano', 'poligono-do-jogo'],
     'o polígono de oito lados do jogo com o canto amarelo marcado, sem nenhuma diagonal, e o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'Na aula, a Debinha e o Dedé juntaram tudo o que já tinham traçado numa tabela: o número de lados e o número de triângulos de um canto.', 'conjunto', 'Sala do 6º ano; Debinha e Dedé de uniforme diante do quadro branco. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'quadro', 'situar', 'aparecer', 'cena'),
    F('e', 'Quatro lados, dois triângulos. Cinco lados, três. Seis lados, quatro. Oito lados, seis. Dez lados, oito.', 'detalhe', 'Uma tabela de duas colunas, lados e triângulos, cresce linha a linha: 4 e 2, 5 e 3, 6 e 4, 8 e 6, 10 e 8; ao lado de cada linha, o polígono pequeno com as diagonais de um canto.', '', 'tabela', 'organizar os casos', 'aparecer', 'tabela'),
    F('e', 'O Dedé olhou a tabela e viu um padrão: os triângulos são sempre dois a menos que os lados.', 'comparacao', 'Na metade esquerda, a tabela com uma seta “− 2” ao lado de cada linha.', '', 'polígonos', 'mostrar a estratégia 1', 'aparecer', 'tabela'),
    F('c', 'Cinco casos deram certo. Isso prova que o padrão vale para qualquer polígono?', 'comparacao', 'Nada se mexe.', '', 'tudo', 'separar teste de prova', alvo='tabela', pausa=3),
    F('n', 'A Debinha procurou o porquê no desenho. Cada triângulo tem, do lado de lá do canto amarelo, um lado do polígono só dele. Os dois lados que encostam no canto não ganham triângulo próprio, por isso sobram os outros.', 'comparacao', 'Na metade direita, o hexágono grande: cada lado longe do canto amarelo acende junto com o seu triângulo; os dois lados que encostam no canto ficam cinza.', '', 'tabela', 'mostrar a estratégia 2', 'contorno', 'hexagono'),
    F('p', 'A tabela do Dedé mostrou o padrão, e o desenho da Debinha explicou por que ele vale sempre. Uma hipótese vira certeza quando ganha uma justificativa.', 'comparacao', 'As duas metades acesas juntas; embaixo, “lados − 2 = triângulos”.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez. O plano tem três passos: as diagonais de um canto, contar os triângulos e cento e oitenta para cada um.', 'medio', 'Fusão para o palco do jogo da aula 26; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Diagonais de um canto”, “Contar triângulos”, “180 cada”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'O polígono tem oito lados, e um dos cantos é amarelo.', 'conjunto', 'Visual do jogo: o polígono de oito lados com o canto amarelo, sem nenhuma diagonal.', 'h:apontar-d/atencao', 'polígono', 'apresentar o caso', 'aparecer', 'poligono-do-jogo'),
    F('c', 'Antes de traçar, aposte: quantos triângulos vão sair do canto amarelo?', 'conjunto', 'Nenhuma diagonal aparece.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'poligono-do-jogo', pausa=3),
    X('u', 'Trace as diagonais e conte os triângulos.'),
   ]),
  ]),

 # ───────────── Aula 27 · quadrado mágico pela soma de todos (jogo: aula_inv_magico, com previsão e "Por quê?")
 27: dict(
  objetivo='Achar a soma de cada linha de um quadrado mágico somando todos os números e repartindo pelas três linhas, explicar por que isso vale para todas as linhas e prever como a soma muda quando cada número cresce igual.',
  rever=('No vídeo: as três linhas usam todos os números, uma vez cada, então a soma de todos se reparte igualmente entre elas.',
         'No vídeo: cada linha tem três números, então, se cada número cresce, a linha cresce três vezes isso.'),
  clipes=[
   C('A soma de todos, repartida', [H, D, B], 'mural-do-intervalo', {D: 'dede-inventor-escola', B: 'debinha-inventor-escola'},
     ['quadrado-tres-por-tres', 'caneta', 'cartela-de-numeros', 'numeral-grande', 'quadro-de-investigacao'],
     'o quadrado do mural com a linha 7, 0 e 5 preenchida e a conta da soma de todos ao lado, parados, enquanto quem assiste explica por que vale para as três linhas', [
    F('w', 'No mural do intervalo, o desafio da semana é um quadrado mágico: os números de zero a oito, cada um uma vez, numa grade de três por três.', 'conjunto', 'Corredor da escola; Debinha de caneta na mão diante do mural com a grade vazia; Dedé ao lado, com a cartela dos números de 0 a 8. Helena à esquerda.', 'h:apresentar/curiosa b:repouso d:repouso', 'mural', 'situar', 'aparecer', 'cena'),
    F('e', 'A regra é que todas as linhas, todas as colunas e as duas diagonais tenham a mesma soma.', 'detalhe', 'A grade vazia; as linhas, as colunas e as diagonais acendem, uma família de cada vez.', '', 'grade', 'apresentar a regra', 'contorno', 'grade'),
    F('c', 'Antes de preencher, quanto você aposta que cada linha vai somar?', 'detalhe', 'Nada se mexe; a área Hipótese do quadro de investigação pulsa.', '', 'tudo', 'levantar uma hipótese', 'lugar-vazio', 'hipotese', pausa=3),
    V('b', 'Vou chutando números até encaixar, uma hora dá certo.', 'conjunto', 'Debinha fala, destampando a caneta diante da grade; nada mais se mexe.', 'd:repouso', 'cartela', 'anunciar o plano', 'nenhum', tom='[confident, clear, unhurried voice]'),
    F('t', 'Só que cada troca desmanchava outra linha.', 'conjunto', 'Debinha escreve e apaga números na grade; uma linha fica certa e outra fica errada.', 'b:pensar d:repouso', 'cartela', 'mostrar a dificuldade', 'troca-estado', 'grade'),
    F('n', 'Então o Dedé sugeriu olhar só as linhas. As três linhas usam todos os números, uma vez cada, então a soma de todos se reparte igualmente entre elas.', 'detalhe', 'As três linhas da grade ganham cores diferentes; os nove números da cartela caem, cada um numa linha, sem sobrar nenhum.', '', 'cartela', 'nomear a ideia', 'separar-juntar', 'linhas'),
    F('n', 'De zero a oito, a soma de todos é trinta e seis. Repartido em três linhas iguais, dá doze para cada uma.', 'detalhe', 'Ao lado da grade, 0 + 1 + … + 8 = 36 e, embaixo, 36 ÷ 3 = 12, com os rótulos “soma de todos” e “linhas”.', '', 'grade', 'notação com significado', 'aparecer', 'conta'),
    F('p', 'A Debinha testou numa linha: sete, zero e cinco somam doze.', 'detalhe', 'A primeira linha da grade recebe 7, 0 e 5; o 12 aparece ao lado dela.', '', 'conta', 'testar', 'aparecer', 'linha-1'),
    F('t', 'Mas uma linha certa é só um caso. O que garante as três é a conta da soma de todos.', 'medio', 'Helena de volta; atrás dela, a grade com uma linha preenchida e a conta 36 ÷ 3 = 12.', 'h:apresentar/atencao b:repouso d:repouso', 'grade', 'separar teste de prova', 'nenhum', 'cena'),
    F('u', 'Explique do seu jeito por que a conta da soma de todos vale para as três linhas ao mesmo tempo.', 'conjunto', 'O mural parado, com a linha preenchida e a conta ao lado.', 'h:escuta/atencao b:repouso d:repouso', 'tudo', 'passar a vez', alvo='conta', pausa=3),
    X('u', 'As três linhas repartem a mesma soma em três partes iguais.'),
   ]),
   C('Se cada número cresce', [H, D, B], 'clube-de-programacao', {D: 'dede-inventor-escola', B: 'debinha-inventor-escola'},
     ['notebook', 'quadrado-tres-por-tres', 'cartela-de-numeros', 'folha-de-contas', 'cartao-do-plano', 'grade-do-jogo'],
     'a grade do jogo vazia e os números de 1 a 9 ao lado, com o cartão do plano: a aposta fica com quem assiste', [
    F('w', 'No clube de programação, o Dedé e a Debinha querem um quadrado mágico com os números de quatro a doze.', 'conjunto', 'Sala do clube; no notebook, uma grade três por três vazia e a cartela 4, 5, …, 12. Dedé e Debinha sentados. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:sentado', 'notebook', 'situar', 'aparecer', 'cena'),
    F('e', 'A Debinha somou tudo de novo: de quatro a doze dá setenta e dois, e setenta e dois dividido por três são vinte e quatro.', 'comparacao', 'Na metade esquerda, a folha de contas da Debinha: 4 + 5 + … + 12 = 72 e 72 ÷ 3 = 24.', '', 'notebook', 'mostrar a estratégia 1', 'aparecer', 'contas-da-debinha'),
    F('e', 'O Dedé comparou com o quadrado do mural: cada número cresceu quatro. Então cada linha cresce três vezes quatro, e doze mais doze são vinte e quatro.', 'comparacao', 'Na metade direita, na mesma altura, uma linha 7, 0, 5 do mural vira 11, 4, 9; um +4 aparece em cima de cada número e um +12 no fim da linha.', '', 'folha da Debinha', 'mostrar a estratégia 2', 'troca-estado', 'linha-do-dede'),
    F('c', 'Por que o atalho do Dedé é seguro? Por que a linha não cresce só quatro?', 'comparacao', 'As duas metades paradas.', '', 'tudo', 'comparar estratégias', alvo='duas-estrategias', pausa=3),
    F('n', 'Porque cada linha tem três números, então, se cada número cresce, a linha cresce três vezes isso.', 'comparacao', 'Os três +4 da linha do Dedé se juntam num +12; o 24 acende ao mesmo tempo nas duas metades.', '', 'as duas estratégias', 'nomear a ideia', 'comparar', 'duas-estrategias'),
    F('p', 'A conta da Debinha funciona para qualquer lista de números. O atalho do Dedé é mais rápido quando todos os números cresceram igual.', 'conjunto', 'Volta ao clube: Debinha e Dedé comparam as folhas e concordam com a cabeça.', 'h:apresentar/satisfeita d:repouso b:repouso', 'folhas', 'comparar estratégias', 'nenhum', 'cena'),
    F('u', 'Agora é a sua vez. O plano tem três passos: somar todos, repartir em três e completar.', 'medio', 'Fusão para o palco do jogo da aula 27; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Somar todos”, “Repartir em 3”, “Completar”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'Os números vão de um a nove.', 'conjunto', 'Visual do jogo: a grade três por três vazia e os números de 1 a 9 ao lado, aparecendo quando falados.', 'h:apontar-d/atencao', 'grade', 'apresentar o caso', 'aparecer', 'grade-do-jogo'),
    F('c', 'Antes de completar, aposte: a soma de cada linha passa de dez?', 'conjunto', 'Nenhum número entra na grade.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'grade-do-jogo', pausa=3),
    X('u', 'Some as cartas e confira cada linha.'),
   ]),
  ]),

 # ───────────── Aula 28 · desfazer uma máquina (jogo: aula_inv_maquina, com previsão e "Por quê?")
 28: dict(
  objetivo='Achar a entrada de uma máquina de dois passos desfazendo do último passo para o primeiro com a operação inversa, e conferir voltando pela máquina.',
  rever=('No vídeo: desfazer é usar a operação inversa, do último passo para o primeiro.',
         'No vídeo: confira voltando pela máquina.'),
  clipes=[
   C('Do último passo para o primeiro', [H, D, B], 'sala-de-estar-com-tv', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['televisao', 'controle-de-videogame', 'placar-do-jogo', 'maquina-de-dois-passos', 'quadro-de-investigacao', 'numeral-grande', 'analogia-meia-e-tenis'],
     'a máquina desenhada com as setas de volta, menos quatro e dividir por três, e a conferência até vinte e cinco, paradas, enquanto quem assiste diz por que a ordem importa', [
    F('w', 'No jogo do Dedé, um poder faz duas coisas com os pontos: primeiro multiplica por três e depois dá um bônus de quatro.', 'conjunto', 'Sala de estar; Dedé e Debinha no sofá, de controle na mão; na televisão, um poder brilhando com “× 3” e “+ 4”. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:sentado', 'televisão', 'situar', 'aparecer', 'cena'),
    F('e', 'Depois do poder, o placar marcou vinte e cinco.', 'detalhe', 'O placar grande: 25; ao lado, a máquina desenhada com dois passos, × 3 e + 4, e uma entrada vazia com um ponto de interrogação.', '', 'placar', 'apresentar o problema', 'aparecer', 'maquina'),
    F('c', 'Com quantos pontos o Dedé estava antes do poder?', 'detalhe', 'Nada se mexe; a entrada vazia pulsa.', '', 'tudo', 'levantar uma hipótese', 'lugar-vazio', 'entrada', pausa=3),
    F('n', 'Para voltar, desfaça cada passo. Desfazer somar quatro é tirar quatro, e desfazer multiplicar por três é dividir por três: é a operação inversa.', 'detalhe', 'Embaixo de cada passo da máquina aparece uma seta de volta: “− 4” sob o “+ 4” e “÷ 3” sob o “× 3”.', '', 'máquina', 'notação com significado', 'aparecer', 'setas-de-volta'),
    F('i', 'E a ordem importa. O bônus foi o último passo, então ele sai primeiro: vinte e cinco menos quatro, vinte e um; vinte e um dividido por três, sete.', 'detalhe', 'O 25 anda pelas setas de volta, da direita para a esquerda: vira 21 e depois 7, que entra na caixa da entrada.', '', 'máquina', 'contar junto', 'trajeto', 'setas-de-volta'),
    F('p', 'Ou seja, desfazer é usar a operação inversa, do último passo para o primeiro.', 'medio', 'Helena de volta; atrás dela, a máquina com as setas de volta acesas.', 'h:apresentar/satisfeita d:repouso b:repouso', 'máquina', 'nomear a ideia', 'nenhum', 'cena'),
    F('e', 'É como tirar a meia e o tênis: quem calçou a meia e depois o tênis tira primeiro o tênis.', 'proximo', 'Desenho de 2 a 3 s no mesmo traço: um pé calça a meia e depois o tênis; em seguida, o tênis sai primeiro e a meia depois.', 'h:repouso/satisfeita', 'nada da cena principal', 'analogia', 'analogia', 'quadro-analogia', transicao='corte'),
    F('n', 'Para ter certeza, confira voltando pela máquina: sete vezes três, vinte e um, mais quatro, vinte e cinco.', 'detalhe', 'O 7 passa pela máquina para a frente: vira 21 e depois 25, igual ao placar.', '', 'placar', 'conferir', 'trajeto', 'maquina', transicao='corte'),
    F('u', 'Explique do seu jeito por que o bônus de quatro precisa sair antes da divisão por três.', 'detalhe', 'A máquina parada, com as setas de volta e o 7 na entrada.', 'h:escuta/atencao', 'tudo', 'passar a vez', alvo='maquina', pausa=3),
    X('u', 'O bônus entrou por último. Por isso sai primeiro.'),
   ]),
   C('Testar entradas ou desfazer', [H, D, B], 'laboratorio-maker', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['maquina-de-dois-passos', 'tabela-de-entradas', 'folha-de-contas', 'cartao-do-plano', 'maquina-do-jogo'],
     'a máquina do jogo com a saída 17 e a entrada vazia, com o cartão do plano ao lado: a pergunta fica com quem assiste', [
    F('w', 'No laboratório, o desafio do quadro era uma máquina que soma dois e depois multiplica por quatro. A saída foi trinta e seis.', 'conjunto', 'Bancada do laboratório; no quadro, a máquina com “+ 2” e “× 4” e a saída 36; Debinha e Dedé de frente para ela. Helena à esquerda.', 'h:apresentar/curiosa b:repouso d:repouso', 'quadro', 'situar', 'aparecer', 'cena'),
    V('b', 'Deixa comigo: desfaço na mesma ordem, primeiro o dois, depois o quatro.', 'comparacao', 'Debinha fala, pegando a folha; nada mais se mexe.', 'd:repouso', 'quadro', 'anunciar o plano', 'nenhum', tom='[confident, clear, unhurried voice]'),
    F('t', 'Trinta e seis menos dois, trinta e quatro, dividido por quatro, oito e meio.', 'comparacao', 'Na metade esquerda, a folha da Debinha: 36 − 2 = 34 e 34 ÷ 4 = 8,5.', 'b:pensar', 'quadro', 'mostrar a estratégia 1', 'aparecer', 'contas-da-debinha'),
    F('e', 'O Dedé fez uma tabela testando entradas: seis dá trinta e dois, sete dá trinta e seis.', 'comparacao', 'Na metade direita, na mesma altura, a tabela do Dedé: entrada 6 → 32, entrada 7 → 36, com um visto.', '', 'folha da Debinha', 'mostrar a estratégia 2', 'aparecer', 'tabela-do-dede'),
    F('c', 'As duas respostas não batem. Como saber qual está certa?', 'comparacao', 'As duas metades paradas; o 8,5 e o 7 com contorno.', '', 'tudo', 'comparar estratégias', alvo='duas-estrategias', pausa=3, ancora='Como saber qual está certa?'),
    F('r', 'Confira voltando pela máquina. Oito e meio mais dois, dez e meio, vezes quatro, quarenta e dois: não é trinta e seis. A Debinha desfez o primeiro passo antes do último.', 'comparacao', 'O 8,5 passa pela máquina para a frente e sai 42; o 42 fica com um contorno cinza ao lado do 36.', '', 'tabela do Dedé', 'conferir', 'trajeto', 'contas-da-debinha'),
    F('n', 'Ela refez do último para o primeiro: trinta e seis dividido por quatro, nove; nove menos dois, sete. Agora as duas estratégias concordam.', 'comparacao', 'Na folha da Debinha, 36 ÷ 4 = 9 e 9 − 2 = 7; o 7 acende nas duas metades.', 'b:surpresa d:repouso', 'tabela do Dedé', 'corrigir', 'troca-estado', 'duas-estrategias'),
    F('p', 'A tabela do Dedé acha a entrada testando, mas fica longa quando os números crescem. Desfazer vai direto, desde que a ordem esteja certa.', 'conjunto', 'Volta à bancada; os dois olham o quadro e sorriem.', 'h:apresentar/satisfeita d:repouso b:repouso', 'quadro', 'comparar estratégias', 'nenhum', 'cena'),
    F('u', 'Agora é a sua vez. O plano tem três passos: desfazer o último, desfazer o primeiro e conferir.', 'medio', 'Fusão para o palco do jogo da aula 28; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Desfazer o último”, “Desfazer o primeiro”, “Conferir”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'A máquina dobra e depois soma cinco. Saiu dezessete.', 'conjunto', 'Visual do jogo: a máquina com os dois passos, a saída 17 e a entrada vazia.', 'h:apontar-d/atencao', 'máquina', 'apresentar o caso', 'aparecer', 'maquina-do-jogo'),
    F('c', 'Qual era a entrada?', 'conjunto', 'A entrada vazia pulsa; nada se desfaz.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'maquina-do-jogo', pausa=3),
    X('u', 'Desfaça a última operação e siga de trás para a frente.'),
   ]),
  ]),
}
