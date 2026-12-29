"""Módulo 7 do Visionário: aulas 30 a 35 (fala e folha do storyboard; ver `__init__.py`).

Conjuntos que se sobrepõem (n de A união B), duas equações ao mesmo tempo, desfazer um procedimento
(a inversa de uma composição), peças iguais e separadores (C de n mais dois, dois), a raiz entre dois
quadrados e o resto que pede mais uma caixa. As seis aulas têm dois clipes (`ideia` e `aplicar`); o
Faça você fecha a aula.

Quem tem o método que generaliza no clipe 2: Debinha (30), Dedé (31), Debinha (32), Dedé (33),
Debinha (34), Dedé (35). Não há clipe 3 neste módulo.
O Zappy entra em duas aulas: na 30 (clipe 2), propõe o caso em que um grupo está dentro do outro; na
33 (clipe 1), tenta o engano comum de contar as bolas iguais como se fossem diferentes. As outras
quatro ficam sem ele: a cena já tem quem teste o caso de fronteira.
O Dedé ou a Debinha dizem uma frase com a própria voz (`V`): a conta do Dedé na aula 30, clipe 1; o plano da
Debinha na 31, clipe 1; e a calculadora do Dedé na 34, clipe 2.
"""
from . import B, C, D, F, H, V, X, Z, Zp  # noqa: F401

FIGURINOS = {}
CENARIOS = {}

AULAS = {
 # ───────────── Aula 30 · n de A união B (jogo: aula_con_aros, 47, 39 e 14 com registro; 85, 72 e 38 só o total)
 30: dict(
  objetivo='Separar dois grupos que se sobrepõem em só A, os dois e só B, escrever n de A união B como n de A mais n de B menos n de A interseção B, justificar por que o meio sai uma vez e reconhecer quando a fórmula não se aplica: dados já exclusivos e um grupo dentro do outro.',
  rever=('No vídeo: quem está nos dois grupos aparece no total de A e no total de B, por isso sai uma vez.',
         'No vídeo: a fórmula pede os totais de cada grupo, com o meio dentro.'),
  clipes=[
   C('A lista que não fechava com a soma', [H, D, B], 'sala-do-ensino-medio', {D: 'dede-visionario-escola', B: 'debinha-visionario-escola'},
     ['planilha-do-gremio', 'dois-aros', 'notacao-uniao', 'quadro-de-fronteira'],
     'os dois aros com dezenove, nove e treze, a notação n de A união B e o quadro de fronteira com a condição, parados, enquanto quem assiste explica de onde sai o menos nove', [
    F('w', 'O grêmio fez uma pesquisa: vinte e oito estudantes vão à oficina de robótica, vinte e dois ao clube de leitura, e nove vão aos dois.', 'conjunto', 'Sala da 2ª série; Dedé e Debinha de uniforme diante do notebook com a planilha do grêmio: robótica 28, leitura 22, os dois 9. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:sentado', 'carteiras', 'situar', 'aparecer', 'cena'),
    V('d', 'Vinte e oito mais vinte e dois: cinquenta estudantes no total.', 'detalhe', 'Dedé fala, apontando na planilha a soma 28 + 22 = 50; nada mais se mexe.', 'h:escuta/curiosa b:repouso', 'planilha', 'a conta do Dedé', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('e', 'A Debinha contou a lista de nomes sem repetir e achou quarenta e um.', 'detalhe', 'Ao lado da soma, a lista de nomes; a contagem da lista para em 41.', 'd:pensar b:apontar-d', 'planilha', 'mostrar os dois resultados', 'contar', 'planilha-do-gremio'),
    F('c', 'De onde vem a diferença de nove?', 'detalhe', 'O 50 e o 41 lado a lado; a diferença 9 pulsa.', 'h:escuta/curiosa d:pensar b:repouso', 'tudo', 'prever', 'lugar-vazio', 'planilha-do-gremio', pausa=3),
    F('n', 'Escreva n de A para quantos estão em A, n de B para quantos estão em B, e A interseção B para quem está nos dois.', 'detalhe', 'Dois aros que se cruzam, A robótica e B leitura; embaixo, n(A), n(B) e A ∩ B, cada símbolo com o nome escrito: “quantos em A”, “quantos em B”, “nos dois”.', '', 'planilha', 'notação com significado', 'aparecer', 'dois-aros'),
    F('p', 'Quem está nos dois grupos aparece no total de A e no total de B, por isso sai uma vez. Quem está só em A aparece uma vez, e quem está só em B também.', 'detalhe', 'O 9 do meio acende duas vezes, uma em cada aro; as regiões só A, 19, e só B, 13, acendem uma vez.', '', 'notação', 'justificar', 'contar', 'dois-aros'),
    F('n', 'Então n de A união B é igual a n de A mais n de B menos n de A interseção B, para quaisquer dois grupos finitos.', 'detalhe', 'Embaixo dos aros: n(A ∪ B) = n(A) + n(B) − n(A ∩ B); 28 + 22 − 9 = 41 com um visto.', '', 'aros', 'generalizar', 'aparecer', 'notacao-uniao'),
    F('t', 'Agora a afirmação no quadro: a fórmula vale com qualquer dado da pesquisa. Num caso com os totais, ela confirma. Mas se a planilha já disser só robótica dezenove, só leitura treze e os dois nove, a fórmula dá vinte e três, e a lista tem quarenta e um.', 'detalhe', 'Quadro de fronteira: em Afirmação, “A fórmula vale com qualquer dado”; em Casos, o caso dos totais com um visto e o caso 19, 13 e 9 com 19 + 13 − 9 = 23 riscado ao lado de 41.', 'h:apresentar/atencao d:repouso b:repouso', 'aros', 'pôr a afirmação à prova', 'troca-estado', 'quadro-de-fronteira'),
    F('p', 'A condição que a salva: n de A e n de B são os totais de cada grupo, com o meio dentro. Com grupos exclusivos, só se soma.', 'detalhe', 'Em Condição: “n(A) e n(B) são os totais, com o meio dentro”; ao lado, 19 + 9 + 13 = 41.', '', 'casos', 'nomear a condição', 'contorno', 'quadro-de-fronteira'),
    F('u', 'Explique em voz alta, como se fosse para o Dedé, por que o menos nove aparece na conta.', 'conjunto', 'Volta à cena com os aros, a notação e o quadro, parados.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', 'lugar-vazio', 'dois-aros', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Dois jeitos de contar o simulado', [H, D, B, Zp], 'bancada-de-projeto', {D: 'dede-visionario', B: 'debinha-visionario'},
     ['resultado-do-simulado', 'dois-aros', 'notacao-uniao', 'cartao-do-plano', 'aros-do-jogo'],
     'os dois aros do jogo vazios, com o cartão “14 usam A e B” fora deles e o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'No simulado do Enem, sessenta e um estudantes acertaram a questão de geometria, cinquenta e quatro a de estatística, e quarenta e seis acertaram as duas.', 'conjunto', 'Bancada de projeto; Dedé e Debinha com o resultado do simulado na tela do notebook: geometria 61, estatística 54, as duas 46. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'bancada', 'situar', 'aparecer', 'cena'),
    F('e', 'O Dedé desenhou os dois aros: pôs os quarenta e seis no meio, quinze só em geometria e oito só em estatística, e somou as três regiões.', 'comparacao', 'Na metade esquerda, os aros do Dedé se preenchem: 46 no meio, 15 só G, 8 só E; embaixo, a soma das três regiões.', '', 'tela', 'mostrar a estratégia 1', 'aparecer', 'aros-do-dede'),
    F('e', 'A Debinha usou a fórmula: sessenta e um mais cinquenta e quatro menos quarenta e seis.', 'comparacao', 'Na metade direita, na mesma altura, n(G) + n(E) − n(G ∩ E) com 61 + 54 − 46.', '', 'aros do Dedé', 'mostrar a estratégia 2', 'aparecer', 'formula-da-debinha'),
    F('c', 'As duas dão sessenta e nove. O que cada uma mostra que a outra não mostra?', 'comparacao', 'O 69 aparece embaixo das duas metades; elas ficam paradas, lado a lado.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'comparar estratégias', 'comparar', 'duas-estrategias', pausa=3),
    F('p', 'Os aros mostram cada região e quem acertou só uma. A fórmula é curta, serve para qualquer número e mostra de que o total depende: dos dois grupos e do meio. Mas a fórmula pede os totais de cada grupo, com o meio dentro.', 'comparacao', 'Embaixo dos aros, o rótulo “Cada região”; embaixo da fórmula, “Qualquer número”; as três letras da fórmula acendem: n(G), n(E) e o meio.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    Z('E se todo mundo que acertou estatística também acertou geometria?', 'medio', 'O Zappy aparece ao lado dos aros do Dedé, com o aro de estatística deslizando para dentro do de geometria.', 'h:escuta/curiosa d:pensar b:repouso', 'fórmula', 'propor o caso de fronteira', 'mover'),
    F('t', 'Boa pergunta, Zappy! Aí o meio é o grupo inteiro de estatística, e o total fica do tamanho do grupo de geometria. A fórmula continua valendo, com o meio igual a n de B.', 'detalhe', 'O aro E dentro do aro G; a fórmula com n(G ∩ E) = n(E) e o total igual a n(G).', 'h:apresentar/atencao', 'aros', 'examinar o limite', 'troca-estado', 'aros-do-dede'),
    F('u', 'Agora é a sua vez, com os aros. O plano tem três passos: os dois juntos, só A e só B, e todos.', 'medio', 'Fusão para o palco do jogo da aula 30; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Os dois juntos”, “Só A e só B”, “Todos”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'Quarenta e sete usam A, trinta e nove usam B e catorze usam os dois.', 'conjunto', 'Visual do jogo: os dois aros vazios e o cartão “14 usam A e B” fora deles; 47 e 39 escritos sobre os aros.', 'h:apontar-d/atencao', 'aros vazios', 'apresentar o caso', 'aparecer', 'aros-do-jogo'),
    F('c', 'Antes de contar, aposte: quem usa pelo menos um, o total é quarenta e sete mais trinta e nove?', 'conjunto', 'Nenhum número entra nos aros.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'aros-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 31 · duas equações ao mesmo tempo (jogo: aula_arq_sistema, 63 e 39 com o registro do meio; 73 e 46)
 31: dict(
  objetivo='Escrever duas condições sobre dois preços como duas equações, subtrair uma da outra para eliminar uma incógnita, conferir o par nas duas e explicar, pelas duas retas do plano, por que só o ponto comum resolve e quando a subtração não deixa uma incógnita só.',
  rever=('No vídeo: subtrair uma equação da outra mantém a igualdade e faz sumir o que as duas têm igual.',
         'No vídeo: o par certo precisa valer nas duas equações ao mesmo tempo.'),
  clipes=[
   C('O lanche da festa do grêmio', [H, D, B], 'bancada-de-projeto', {D: 'dede-visionario', B: 'debinha-visionario'},
     ['nota-do-lanche', 'barras-de-preco', 'notacao-sistema', 'quadro-de-fronteira'],
     'as duas barras, as duas equações com a subtração e o quadro de fronteira com a condição, parados, enquanto quem assiste diz o que sumiu na subtração', [
    F('w', 'Na festa do grêmio, o Dedé pagou vinte e seis reais por três salgados e um suco. A Debinha pagou catorze por um salgado e um suco.', 'conjunto', 'Bancada de projeto; Dedé e Debinha com duas notas do lanche na mesa: 3 salgados e 1 suco, R$ 26; 1 salgado e 1 suco, R$ 14. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'notas', 'situar', 'aparecer', 'cena'),
    V('b', 'Vou testando pares de preços até servir nas duas notas.', 'detalhe', 'Debinha fala, com as duas notas fiscais na mão; nada mais se mexe.', 'h:escuta/curiosa d:repouso', 'notas', 'o plano da Debinha', tom='[confident, clear, unhurried voice]'),
    F('e', 'Quatro e dez servem na nota dela, mas na do Dedé dariam vinte e dois.', 'detalhe', 'Ao lado das notas, o par (4, 10): na nota da Debinha 4 + 10 = 14 com um visto; na do Dedé, 3 × 4 + 10 = 22 riscado.', 'b:contar-dedos d:pensar', 'notas', 'testar casos', 'troca-estado', 'nota-do-lanche'),
    F('n', 'Escreva x para o preço do salgado e y para o do suco. As notas viram três x mais y igual a vinte e seis, e x mais y igual a catorze.', 'detalhe', 'Embaixo das notas: 3x + y = 26 e x + y = 14; sob o x, “salgado”; sob o y, “suco”.', '', 'notas', 'notação com significado', 'aparecer', 'notacao-sistema'),
    F('p', 'Subtrair uma equação da outra mantém a igualdade e faz sumir o que as duas têm igual. Sobra dois x igual a doze: o salgado custa seis, e o suco, oito.', 'detalhe', 'As duas barras em escala: a 2ª sai de dentro da 1ª; sobra 2x = 12; embaixo, x = 6 e y = 8.', '', 'equações', 'justificar', 'separar-juntar', 'barras-de-preco'),
    F('n', 'A conferência fecha o argumento: dezoito mais oito dá vinte e seis, e seis mais oito, catorze. O mesmo par vale nas duas.', 'detalhe', 'Ao lado das notas, 3 × 6 + 8 = 26 e 6 + 8 = 14, cada um com um visto.', '', 'barras', 'conferir', 'contorno', 'notacao-sistema'),
    F('c', 'Subtrair uma equação da outra sempre faz sumir uma incógnita?', 'detalhe', 'Quadro de fronteira: em Afirmação, “Subtrair uma da outra sempre deixa uma incógnita só”; Casos e Condição vazios.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'pôr a afirmação à prova', 'lugar-vazio', 'quadro-de-fronteira', pausa=3),
    F('t', 'Com as notas da festa, sim: o y estava uma vez em cada uma. Mas com três x mais y igual a vinte e seis e x mais dois y igual a dezessete, sobra dois x menos y igual a nove, e as duas incógnitas continuam.', 'detalhe', 'Em Casos, o caso da festa com um visto e o caso 3x + y = 26, x + 2y = 17 com 2x − y = 9 e um x vermelho.', '', 'afirmação', 'mostrar o contraexemplo', 'troca-estado', 'quadro-de-fronteira'),
    F('p', 'A condição: uma incógnita precisa aparecer o mesmo número de vezes nas duas equações. Se não aparece, antes se multiplica uma delas.', 'detalhe', 'Em Condição: “a mesma quantidade de y nas duas”.', '', 'casos', 'nomear a condição', 'contorno', 'quadro-de-fronteira'),
    F('u', 'Diga em voz alta o que sumiu na subtração das notas da festa, e por que a igualdade continua valendo.', 'conjunto', 'Volta à bancada com as barras, as equações e o quadro, parados.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', 'lugar-vazio', 'barras-de-preco', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Substituir ou desenhar as retas', [H, D, B], 'sala-do-ensino-medio', {D: 'dede-visionario-escola', B: 'debinha-visionario-escola'},
     ['cardapio-da-cantina', 'notacao-sistema', 'plano-cartesiano', 'cartao-do-plano', 'barras-do-jogo'],
     'as duas barras do jogo, inteiras, com sessenta e três e trinta e nove e o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'Na cantina, dois pães de queijo e um suco custam onze reais. Um pão de queijo e um suco custam sete.', 'conjunto', 'Sala da 2ª série; Dedé e Debinha de uniforme com o cardápio da cantina na carteira. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:sentado', 'cardápio', 'situar', 'aparecer', 'cena'),
    F('e', 'A Debinha substituiu: da segunda equação, y é sete menos x; na primeira, dois x mais sete menos x dá onze, e x é quatro.', 'comparacao', 'Na metade esquerda, a substituição em linhas: y = 7 − x; 2x + 7 − x = 11; x = 4; y = 3.', '', 'cardápio', 'mostrar a estratégia 1', 'aparecer', 'substituicao-da-debinha'),
    F('e', 'O Dedé desenhou as duas equações no plano: cada uma é uma reta, e as duas se cruzam no ponto quatro, três.', 'comparacao', 'Na metade direita, na mesma altura, o plano cartesiano com as retas x + y = 7 e 2x + y = 11 se cruzando no ponto (4, 3).', '', 'linhas da Debinha', 'mostrar a estratégia 2', 'trajeto', 'plano-cartesiano'),
    F('c', 'As duas chegam ao mesmo par. O que cada uma mostra que a outra esconde?', 'comparacao', 'As duas metades paradas, lado a lado.', 'h:escuta/curiosa d:repouso b:pensar', 'tudo', 'comparar estratégias', 'comparar', 'duas-estrategias', pausa=3),
    F('p', 'A substituição dá o número exato, mesmo com preços quebrados. As retas mostram por que o par certo precisa valer nas duas equações ao mesmo tempo: é o único ponto que está nas duas. E mostram quantos pares existem antes de qualquer conta.', 'comparacao', 'Embaixo das linhas, o rótulo “O número exato”; embaixo do plano, “Quantos pares existem”; o ponto (4, 3) pisca nas duas retas.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez, com as barras. O plano tem três passos: tirar a segunda da primeira, achar o inteiro e achar o reduzido.', 'medio', 'Fusão para o palco do jogo da aula 31; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Tirar a 2ª da 1ª”, “Achar o inteiro”, “Achar o reduzido”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'Dois inteiros e um reduzido custam sessenta e três. Um inteiro e um reduzido custam trinta e nove.', 'conjunto', 'Visual do jogo: as duas barras inteiras, a 1ª com 63 e a 2ª com 39, uma embaixo da outra.', 'h:apontar-d/atencao', 'barras', 'apresentar o caso', 'aparecer', 'barras-do-jogo'),
    F('c', 'Antes de tirar, aposte: se os três custassem igual, seriam vinte e um cada. O inteiro custa mais que vinte e um?', 'conjunto', 'Nenhuma barra se mexe.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'barras-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 32 · desfazer um procedimento (jogo: aula_inv_maquina, ÷ 3 e + 14, saiu 39; − 6 e × 4, saiu 92)
 32: dict(
  objetivo='Desfazer um procedimento de dois passos do último para o primeiro com as operações inversas, escrever o procedimento como função e a volta como a inversa na ordem contrária, conferir rodando para a frente e reconhecer quando a ordem dos passos importa e quando a volta não dá uma entrada inteira.',
  rever=('No vídeo: o último passo feito é o primeiro a ser desfeito.',
         'No vídeo: depois de desfazer, rode a máquina para a frente e confira a saída.'),
  clipes=[
   C('A pontuação do jogo do Dedé', [H, D], 'quarto-do-dede-visionario', {D: 'dede-visionario'},
     ['jogo-no-estudio', 'maquina-de-dois-passos', 'notacao-funcao', 'quadro-de-fronteira'],
     'a máquina com as setas de ida e de volta, a notação f inversa e o quadro de fronteira com a condição, parados, enquanto quem assiste explica a ordem da volta', [
    F('w', 'No jogo que o Dedé publicou no Estúdio, a pontuação final é o tempo de sobrevivência vezes quatro, menos dez. Uma jogadora fez setenta pontos e quer saber o tempo dela.', 'conjunto', 'Quarto do Dedé; ele na escrivaninha com o jogo aberto no segundo monitor e o placar 70 na tela. Helena à esquerda.', 'h:apresentar/curiosa d:sentado', 'monitor', 'situar', 'aparecer', 'cena'),
    F('c', 'Qual passo da pontuação você desfaria primeiro?', 'detalhe', 'A máquina de dois passos: caixa “× 4”, depois caixa “− 10”, e a saída 70; a entrada é um ponto de interrogação.', 'h:escuta/curiosa d:pensar', 'tudo', 'prever', 'lugar-vazio', 'maquina-de-dois-passos', pausa=3),
    F('n', 'Escreva a pontuação como uma função: f de x é igual a quatro x menos dez, em que x é o tempo e f de x, os pontos.', 'detalhe', 'Embaixo da máquina, f(x) = 4x − 10; sob o x, “tempo”; sob f(x), “pontos”.', '', 'máquina', 'notação com significado', 'aparecer', 'notacao-funcao'),
    F('p', 'O último passo feito é o primeiro a ser desfeito, como tirar o tênis antes da meia. Setenta mais dez, oitenta; oitenta dividido por quatro, vinte segundos.', 'detalhe', 'Setas de volta embaixo da máquina: 70 + 10 = 80, depois 80 ÷ 4 = 20; o tênis e a meia em miniatura ao lado.', '', 'notação', 'justificar a ordem', 'trajeto', 'maquina-de-dois-passos'),
    F('n', 'Em geral, f inversa de y é igual a y mais dez, dividido por quatro. E vale sempre: aplicando a volta depois da ida, quatro x menos dez mais dez, dividido por quatro, dá x, para qualquer número x.', 'detalhe', 'Embaixo: f⁻¹(y) = (y + 10) ÷ 4 e a linha f⁻¹(f(x)) = (4x − 10 + 10) ÷ 4 = x.', '', 'máquina', 'provar', 'aparecer', 'notacao-funcao'),
    F('t', 'No quadro, a afirmação: toda máquina de dois passos pode ser desfeita. A máquina do Dedé confirma. Mas uma máquina que multiplica por zero e soma três dá três para qualquer entrada, e a saída não diz de onde veio.', 'detalhe', 'Quadro de fronteira: em Afirmação, “Toda máquina de dois passos pode ser desfeita”; em Casos, “× 4, − 10” com um visto e “× 0, + 3” com as entradas 1, 5 e 9 saindo todas 3.', 'h:apresentar/atencao d:repouso', 'máquina', 'pôr a afirmação à prova', 'troca-estado', 'quadro-de-fronteira'),
    F('p', 'A condição que a salva: nenhum passo multiplica por zero. Aí cada passo tem o seu inverso.', 'detalhe', 'Em Condição: “nenhum passo multiplica por zero”.', '', 'casos', 'nomear a condição', 'contorno', 'quadro-de-fronteira'),
    F('u', 'Explique em voz alta, para o Dedé, por que a volta começa somando dez e não dividindo por quatro.', 'conjunto', 'Volta ao quarto com a máquina, a notação e o quadro, parados.', 'h:escuta/atencao d:repouso', 'tudo', 'passar a vez', 'lugar-vazio', 'maquina-de-dois-passos', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Tentar entradas ou desfazer', [H, D, B], 'bancada-de-projeto', {D: 'dede-visionario', B: 'debinha-visionario'},
     ['maquina-de-dois-passos', 'tabela-de-tentativas', 'cartao-do-plano', 'maquina-do-jogo'],
     'a máquina do jogo com as caixas “÷ 3” e “+ 14”, a saída 39 e a entrada vazia, com o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'Na feira de ciências, a máquina da dupla soma oito ao número de entrada e depois multiplica por três. Saiu cinquenta e um.', 'conjunto', 'Bancada de projeto; Dedé e Debinha diante de uma máquina de papelão com duas caixas, “+ 8” e “× 3”, e a saída 51. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'máquina', 'situar', 'aparecer', 'cena'),
    F('e', 'O Dedé tentou entradas numa tabela: cinco deu trinta e nove, pouco; nove deu cinquenta e um.', 'comparacao', 'Na metade esquerda, a tabela do Dedé cresce linha a linha: entrada 5 → 39; entrada 9 → 51 com um visto.', '', 'máquina', 'mostrar a estratégia 1', 'aparecer', 'tabela-de-tentativas'),
    F('e', 'A Debinha desfez do fim para o começo: cinquenta e um dividido por três, dezessete; dezessete menos oito, nove.', 'comparacao', 'Na metade direita, na mesma altura, as setas de volta: 51 ÷ 3 = 17, 17 − 8 = 9.', '', 'tabela do Dedé', 'mostrar a estratégia 2', 'trajeto', 'volta-da-debinha'),
    F('c', 'As duas acharam nove. Qual delas serviria para qualquer saída, sem sorte?', 'comparacao', 'As duas metades paradas, lado a lado.', 'h:escuta/curiosa d:pensar b:repouso', 'tudo', 'comparar estratégias', 'comparar', 'duas-estrategias', pausa=3),
    F('p', 'A tabela mostra a máquina rodando para a frente e serve para conferir, mas acha a entrada por tentativa. A volta da Debinha acha a entrada direto, para qualquer saída. E as duas se completam: depois de desfazer, rode a máquina para a frente e confira a saída.', 'comparacao', 'Embaixo da tabela, o rótulo “Confere”; embaixo das setas, “Acha direto”; a seta (9 + 8) × 3 = 51 liga as duas.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez, com outra máquina. O plano tem três passos: desfazer o último, desfazer o primeiro e conferir.', 'medio', 'Fusão para o palco do jogo da aula 32; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Desfazer o último”, “Desfazer o primeiro”, “Conferir”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'A máquina divide por três e depois soma catorze. Saiu trinta e nove.', 'conjunto', 'Visual do jogo: as caixas “÷ 3” e “+ 14” em fila, a saída 39 e a entrada vazia.', 'h:apontar-d/atencao', 'máquina', 'apresentar o caso', 'aparecer', 'maquina-do-jogo'),
    F('c', 'Antes de desfazer, aposte: a entrada é maior ou menor que a saída trinta e nove?', 'conjunto', 'Nenhuma seta de volta aparece.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'maquina-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 33 · peças iguais e separadores (jogo: aula_vis_separadores, 4 peças listando 3 filas; 3 peças)
 33: dict(
  objetivo='Representar cada distribuição de peças iguais em caixas diferentes como uma fila de peças e separadores, contar escolhendo as posições dos separadores, C de n mais dois, dois, justificar a correspondência nos dois sentidos e dizer as condições em que a contagem vale: peças iguais, caixas com nome e caixa vazia permitida.',
  rever=('No vídeo: cada fila de peças e separadores é uma distribuição, e cada distribuição é uma fila.',
         'No vídeo: escolher os lugares dos dois separadores conta as filas sem listar.'),
  clipes=[
   C('Bolas iguais em caixas da robótica', [H, D, Zp], 'bancada-de-projeto', {D: 'dede-visionario'},
     ['caixas-da-robotica', 'fila-de-separadores', 'notacao-combinacao', 'quadro-de-fronteira'],
     'a fila de bolas e barras, a notação C de sete, dois e o quadro de fronteira com a condição, parados, enquanto quem assiste lê uma fila como distribuição', [
    F('w', 'O Dedé vai guardar cinco bolas iguais da robótica em três caixas com nome: sensores, motores e peças. Caixa vazia vale.', 'conjunto', 'Bancada de projeto; Dedé com cinco bolas iguais na mão e três caixas etiquetadas: Sensores, Motores, Peças. Helena à esquerda.', 'h:apresentar/curiosa d:repouso', 'bancada', 'situar', 'aparecer', 'cena'),
    Z('Cada bola escolhe uma caixa: não são três elevado a cinco jeitos?', 'medio', 'O Zappy aparece sobre a caixa de sensores, contando nas patas três, três, três.', 'h:escuta/curiosa d:pensar', 'caixas', 'tentar o engano comum', 'contar'),
    F('r', 'Boa tentativa, Zappy. Seria assim se as bolas tivessem nome. Com bolas iguais, pôr a primeira nos sensores e a segunda nos motores dá o mesmo que o contrário: só importa quantas ficam em cada caixa.', 'detalhe', 'Duas bolas trocam de caixa e a contagem 1, 1, 0 continua igual; o 3⁵ aparece riscado.', 'h:apresentar/atencao', 'caixas', 'explicar o engano', 'troca-estado', 'caixas-da-robotica'),
    F('n', 'Ponha as bolas numa fila e use duas barras como separadores: o que vem antes da primeira barra vai para os sensores, o que fica entre as barras, para os motores, e o resto, para as peças.', 'detalhe', 'Uma fila de sete lugares: ● ● | ● | ● ●, com as três caixas embaixo, ainda sem números.', '', 'caixas', 'representar', 'aparecer', 'fila-de-separadores'),
    F('c', 'Que distribuição a fila bola, bola, barra, bola, barra, bola, bola representa?', 'detalhe', 'A fila ● ● | ● | ● ● parada, sem a legenda embaixo.', 'h:escuta/curiosa d:pensar', 'tudo', 'ler a fila', 'lugar-vazio', 'fila-de-separadores', pausa=3),
    F('p', 'Cada fila de peças e separadores é uma distribuição, e cada distribuição é uma fila. Então contar distribuições é escolher dois lugares para as barras entre sete.', 'detalhe', 'Embaixo da fila, “sensores 2, motores 1, peças 2”; setas de ida e de volta entre a fila e a distribuição; os 7 lugares numerados, 2 marcados.', '', 'fila', 'justificar a correspondência', 'analogia', 'fila-de-separadores'),
    F('n', 'Isso é C de sete, dois: sete vezes seis dividido por dois, vinte e um. Para n bolas e três caixas, C de n mais dois, dois.', 'detalhe', 'Embaixo: C(7, 2) = 7 · 6 ÷ 2 = 21 e a forma geral C(n + 2, 2); sob o n, “bolas iguais”; sob o 2, “barras”.', '', 'fila', 'notação com significado', 'aparecer', 'notacao-combinacao'),
    F('t', 'No quadro, uma afirmação: a fila conta também caixas sem nome. Com caixas diferentes, confirma. Mas com duas bolas em duas caixas iguais, as filas dois e zero, e zero e dois, viram o mesmo jeito: três filas e só dois jeitos.', 'detalhe', 'Quadro de fronteira: em Afirmação, “A fila conta também caixas sem nome”; em Casos, o caso da robótica com um visto e “2 bolas, 2 caixas iguais” com as filas ●●| e |●● juntas num jeito só.', 'h:apresentar/atencao d:repouso', 'notação', 'pôr a afirmação à prova', 'troca-estado', 'quadro-de-fronteira'),
    F('p', 'A condição: as caixas precisam ter nome, porque a fila diz qual é a primeira e qual é a última.', 'detalhe', 'Em Condição: “as caixas têm nome”.', '', 'casos', 'nomear a condição', 'contorno', 'quadro-de-fronteira'),
    F('u', 'Leia em voz alta a fila bola, barra, barra, bola, bola, bola, bola como uma distribuição.', 'conjunto', 'A fila ● | | ● ● ● ● sozinha no centro, parada.', 'h:escuta/atencao d:repouso', 'tudo', 'passar a vez', 'lugar-vazio', 'fila-de-separadores', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Listar com ordem ou escolher os lugares', [H, D, B], 'sala-do-ensino-medio', {D: 'dede-visionario-escola', B: 'debinha-visionario-escola'},
     ['kits-do-gremio', 'lista-organizada', 'fila-de-separadores', 'cartao-do-plano', 'fila-do-jogo'],
     'a fila do jogo com seis posições vazias e os dois separadores na bandeja, com o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'O grêmio vai montar kits: seis canetas iguais em três estojos com nome, e estojo vazio vale.', 'conjunto', 'Sala da 2ª série; Dedé e Debinha de uniforme com seis canetas iguais e três estojos etiquetados na carteira. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:sentado', 'carteira', 'situar', 'aparecer', 'cena'),
    F('e', 'A Debinha listou com ordem: seis canetas no primeiro estojo, um jeito; cinco, dois jeitos; quatro, três jeitos; e assim até zero, sete jeitos.', 'comparacao', 'Na metade esquerda, a lista organizada da Debinha cresce linha a linha: 6 no 1º → 1; 5 → 2; 4 → 3; … ; 0 → 7.', '', 'carteira', 'mostrar a estratégia 1', 'aparecer', 'lista-organizada'),
    F('e', 'O Dedé fez a fila de seis canetas e duas barras e escolheu dois lugares entre oito: C de oito, dois.', 'comparacao', 'Na metade direita, na mesma altura, a fila de 8 lugares com 2 barras e C(8, 2) = 8 · 7 ÷ 2.', '', 'lista da Debinha', 'mostrar a estratégia 2', 'aparecer', 'fila-de-separadores'),
    F('c', 'A lista soma um mais dois até sete. A fila faz oito vezes sete dividido por dois. Por que dão o mesmo?', 'comparacao', 'As duas metades paradas; embaixo da lista, 1 + 2 + … + 7; embaixo da fila, 8 · 7 ÷ 2.', 'h:escuta/curiosa d:repouso b:pensar', 'tudo', 'comparar estratégias', 'comparar', 'duas-estrategias', pausa=3),
    F('p', 'Porque um mais dois até n mais um é n mais um vezes n mais dois, dividido por dois: as duas contam as mesmas filas, vinte e oito. A lista mostra o padrão e não esquece nenhum jeito, mas cresce com as canetas. Escolher os lugares dos dois separadores conta as filas sem listar, e vale enquanto as canetas forem iguais e o estojo vazio valer.', 'comparacao', 'A soma 1 + 2 + … + (n + 1) = (n + 1)(n + 2) ÷ 2 liga as duas metades; o 28 aparece embaixo das duas; embaixo da fila, “canetas iguais, vazio vale”.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez, com a fila. O plano tem três passos: pôr os separadores, listar algumas e contar sem listar.', 'medio', 'Fusão para o palco do jogo da aula 33; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Pôr os separadores”, “Listar algumas”, “Contar sem listar”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'São quatro peças iguais e três caixas.', 'conjunto', 'Visual do jogo: a fila de seis posições vazias, os dois separadores na bandeja e as três caixas embaixo.', 'h:apontar-d/atencao', 'fila', 'apresentar o caso', 'aparecer', 'fila-do-jogo'),
    F('c', 'Antes de montar, aposte: quatro peças iguais em três caixas, vazia vale. Comparado a três elevado a quatro, oitenta e um, dá menos, exatamente ou mais?', 'conjunto', 'Nenhum separador sai da bandeja.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'fila-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 34 · a raiz entre dois quadrados (jogo: aula_vis_entre_quadrados, √120 com o intervalo; √200, o menor)
 34: dict(
  objetivo='Localizar a raiz quadrada de um inteiro que não é quadrado perfeito entre dois inteiros consecutivos pelos quadrados vizinhos, justificar pela ordem dos quadrados de números não negativos, comparar com o valor da calculadora e reconhecer que a raiz quadrada é sempre não negativa e que a raiz de uma soma não é a soma das raízes.',
  rever=('No vídeo: se a ao quadrado cabe em n e a mais um ao quadrado passa, a raiz de n fica entre a e a mais um.',
         'No vídeo: o menor inteiro é o lado do maior quadrado que cabe.'),
  clipes=[
   C('O painel de azulejos da Debinha', [H, B], 'quarto-da-debinha-visionario', {B: 'debinha-visionario'},
     ['malha-de-azulejos', 'quadrados-vizinhos', 'notacao-raiz', 'quadro-de-fronteira'],
     'os quadrados de sete e de oito na malha, a desigualdade com a raiz de cinquenta e cinco e o quadro de fronteira com a condição, parados, enquanto quem assiste explica a ordem dos quadrados', [
    F('w', 'A Debinha quer um painel quadrado com cinquenta e cinco azulejos para a parede do quarto. Não fecha: cinquenta e cinco não é um quadrado perfeito.', 'conjunto', 'Quarto da Debinha; ela na mesa digitalizadora com uma malha de azulejos e o número 55 no canto. Helena à esquerda.', 'h:apresentar/curiosa b:sentado', 'mesa', 'situar', 'aparecer', 'cena'),
    F('n', 'A raiz quadrada de n é o número não negativo que, ao quadrado, dá n: é o lado do quadrado de n azulejos.', 'detalhe', 'Na malha, um quadrado com o lado marcado; embaixo, √n com o nome escrito: “o lado, nunca negativo”.', '', 'malha', 'notação com significado', 'aparecer', 'notacao-raiz'),
    F('e', 'Ela cresceu o quadrado: sete por sete, quarenta e nove azulejos, ainda cabe; oito por oito, sessenta e quatro, passa.', 'detalhe', 'Na malha, o quadrado 7 × 7 = 49 em azul; a borda até 8 × 8 = 64 em amarelo, passando de 55.', 'b:apontar-d', 'mesa', 'testar casos', 'contorno', 'quadrados-vizinhos'),
    F('c', 'Então a raiz de cinquenta e cinco fica entre quais inteiros, e por que não pode ser outro?', 'detalhe', 'Os dois quadrados parados, o 55 entre o 49 e o 64.', 'h:escuta/curiosa b:pensar', 'tudo', 'prever', 'lugar-vazio', 'quadrados-vizinhos', pausa=3),
    F('p', 'Para números não negativos, o quadrado maior tem o lado maior: se a é menor que b, a ao quadrado é menor que b ao quadrado. Por isso, se a ao quadrado cabe em n e a mais um ao quadrado passa, a raiz de n fica entre a e a mais um. Aqui, entre sete e oito.', 'detalhe', 'Embaixo: a² ≤ n < (a + 1)² ⇒ a ≤ √n < a + 1, com a ≥ 0; ao lado, 49 < 55 < 64 ⇒ 7 < √55 < 8.', '', 'quadrados', 'provar', 'aparecer', 'notacao-raiz'),
    F('t', 'No quadro, uma afirmação que tenta muita gente: a raiz de uma soma é a soma das raízes. Com nove mais zero, confirma. Com nove mais dezesseis, a raiz dá cinco, e três mais quatro dá sete.', 'detalhe', 'Quadro de fronteira: em Afirmação, “√(a + b) = √a + √b”; em Casos, √(9 + 0) = 3 com um visto e √(9 + 16) = 5 contra 3 + 4 = 7, riscado.', 'h:apresentar/atencao b:repouso', 'malha', 'pôr a afirmação à prova', 'troca-estado', 'quadro-de-fronteira'),
    F('p', 'A condição que a salva: a ou b igual a zero. Na malha, juntar dois quadrados não forma um quadrado de lado somado.', 'detalhe', 'Em Condição: “a = 0 ou b = 0”; ao lado, um quadrado de 3 e um de 4 que não fecham um quadrado de 7.', '', 'casos', 'nomear a condição', 'contorno', 'quadro-de-fronteira'),
    F('u', 'Diga em voz alta, para a Debinha, entre quais inteiros fica a raiz de setenta, e qual quadrado prova isso.', 'conjunto', 'Volta ao quarto com a malha, a desigualdade e o quadro, parados.', 'h:escuta/atencao b:repouso', 'tudo', 'passar a vez', 'lugar-vazio', 'malha-de-azulejos', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('A calculadora ou os quadrados vizinhos', [H, D, B], 'bancada-de-projeto', {D: 'dede-visionario', B: 'debinha-visionario'},
     ['planta-da-horta', 'calculadora', 'quadrados-vizinhos', 'cartao-do-plano', 'malha-do-jogo'],
     'a malha do jogo com um quadradinho só e o alvo de cento e vinte quadradinhos, com o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'A dupla planeja um canteiro quadrado de cento e cinquenta metros quadrados na horta da escola. Quantos metros inteiros, no máximo, cabem no lado?', 'conjunto', 'Bancada de projeto; Dedé e Debinha com a planta da horta: um canteiro quadrado de 150 m². Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'planta', 'situar', 'aparecer', 'cena'),
    V('d', 'Na calculadora dá doze vírgula dois e pouco: fico com o doze.', 'comparacao', 'Dedé fala; na metade esquerda, a calculadora dele com √150 = 12,247… e o 12 contornado; nada mais se mexe.', 'h:escuta/curiosa b:repouso', 'planta', 'mostrar a estratégia 1', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('e', 'A Debinha comparou com os quadrados vizinhos: doze por doze, cento e quarenta e quatro, cabe; treze por treze, cento e sessenta e nove, passa.', 'comparacao', 'Na metade direita, na mesma altura, os quadrados 12 × 12 = 144 e 13 × 13 = 169 em volta do 150.', '', 'calculadora do Dedé', 'mostrar a estratégia 2', 'contorno', 'quadrados-vizinhos'),
    F('c', 'Os dois chegaram a doze. Qual dos caminhos prova que é doze?', 'comparacao', 'As duas metades paradas, lado a lado.', 'h:escuta/curiosa d:repouso b:pensar', 'tudo', 'comparar estratégias', 'comparar', 'duas-estrategias', pausa=3),
    F('p', 'A calculadora dá casas decimais, mas depende do aparelho e não diz por quê. Os quadrados vizinhos provam com uma conta de multiplicar e servem para qualquer número: o menor inteiro é o lado do maior quadrado que cabe.', 'comparacao', 'Embaixo da calculadora, o rótulo “Um valor”; embaixo dos quadrados, “Uma prova”; 144 ≤ 150 < 169 acende.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez, com a malha. O plano tem três passos: passar de cento e vinte, o que cabe e os vizinhos.', 'medio', 'Fusão para o palco do jogo da aula 34; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Passar de 120”, “O que cabe”, “Os vizinhos”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'O número é a raiz de cento e vinte.', 'conjunto', 'Visual do jogo: a malha com um quadradinho só, o alvo “120 quadradinhos” e os botões de borda.', 'h:apontar-d/atencao', 'malha', 'apresentar o caso', 'aparecer', 'malha-do-jogo'),
    F('c', 'Antes de crescer, aposte: a raiz de cento e vinte passa de onze?', 'conjunto', 'O quadrado não cresce.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'malha-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 35 · o resto pede mais uma caixa (jogo: aula_con_guardar, 50 em caixas de 6 com a sobra; 29 em caixas de 4)
 35: dict(
  objetivo='Interpretar o resto de uma divisão num problema de guardar: escrever n igual a c vezes q mais r, com r de zero até c menos um, decidir o número de caixas, q quando o resto é zero e q mais um quando não é, e explicar por que o resto precisa ser menor que o divisor e por que arredondar para o mais perto pode errar.',
  rever=('No vídeo: se a divisão deixa resto, a sobra pede uma caixa a mais.',
         'No vídeo: o resto é sempre menor que o divisor; se não fosse, caberia mais um grupo cheio.'),
  clipes=[
   C('As vans da viagem de formatura', [H, D, B], 'sala-do-ensino-medio', {D: 'dede-visionario-escola', B: 'debinha-visionario-escola'},
     ['planilha-da-viagem', 'vans-em-fila', 'notacao-divisao', 'quadro-de-fronteira'],
     'as vans em fila, a divisão com resto, a regra em duas sentenças e o quadro de fronteira com a condição, parados, enquanto quem assiste diz quantas vans e por quê', [
    F('w', 'Na viagem de formatura, trinta e oito estudantes vão de van, e cada van leva oito.', 'conjunto', 'Sala da 2ª série; Dedé e Debinha de uniforme com a planilha da viagem no notebook: 38 estudantes, vans de 8 lugares. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:sentado', 'notebook', 'situar', 'aparecer', 'cena'),
    F('e', 'A Debinha fez a conta: quatro vans cheias levam trinta e dois estudantes, e sobram seis.', 'detalhe', 'Quatro vans cheias em fila com 8 cada; seis estudantes de fora, na calçada.', 'd:contar-dedos b:repouso', 'planilha', 'mostrar o caso', 'contar', 'vans-em-fila'),
    F('c', 'Quantas vans a escola precisa contratar?', 'detalhe', 'As quatro vans e os seis de fora, parados.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'prever', 'lugar-vazio', 'vans-em-fila', pausa=3),
    F('n', 'Escreva n igual a c vezes q mais r: n são as pessoas, c os lugares de cada van, q as vans cheias e r o resto, de zero até c menos um.', 'detalhe', 'Embaixo das vans: n = c · q + r, com 0 ≤ r < c; sob cada letra, o nome: “pessoas”, “lugares”, “vans cheias”, “resto”; ao lado, 38 = 8 · 4 + 6.', '', 'vans', 'notação com significado', 'aparecer', 'notacao-divisao'),
    F('p', 'As q vans cheias levam c vezes q. Se r é zero, bastam. Se não é, faltam r pessoas, e r cabe numa van, porque é menor que c. Em qualquer problema de guardar, se a divisão deixa resto, a sobra pede uma caixa a mais. Aqui, cinco vans.', 'detalhe', 'A regra em duas sentenças: vans = q, se r = 0; vans = q + 1, se r > 0. Uma quinta van chega para os seis de fora.', '', 'notação', 'provar', 'aparecer', 'notacao-divisao'),
    F('t', 'No quadro, uma afirmação: duas turmas que viajam separadas usam as mesmas vans que juntas. Trinta e oito e quarenta confirmam. Mas trinta e três e trinta e três usam cinco mais cinco separadas, e juntas, sessenta e seis, só nove.', 'detalhe', 'Quadro de fronteira: em Afirmação, “Separadas ou juntas, as mesmas vans”; em Casos, 38 e 40 com um visto e 33 e 33: 5 + 5 = 10 contra 66 = 8 · 8 + 2, nove vans.', 'h:apresentar/atencao d:repouso b:repouso', 'vans', 'pôr a afirmação à prova', 'troca-estado', 'quadro-de-fronteira'),
    F('p', 'Uma condição que a salva: uma das turmas sem resto, enchendo as vans certinho.', 'detalhe', 'Em Condição: “uma das turmas com r = 0”.', '', 'casos', 'nomear a condição', 'contorno', 'quadro-de-fronteira'),
    F('u', 'Diga em voz alta quantas vans levam cinquenta e sete estudantes, e qual linha da regra você usou.', 'conjunto', 'Volta à sala com as vans, a regra e o quadro, parados.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', 'lugar-vazio', 'vans-em-fila', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Múltiplos em fila ou divisão com resto', [H, D, B], 'bancada-de-projeto', {D: 'dede-visionario', B: 'debinha-visionario'},
     ['crachas-do-gremio', 'fila-de-multiplos', 'notacao-divisao', 'cartao-do-plano', 'caixas-do-jogo'],
     'as caixas vazias do jogo e o montinho de cinquenta peças, com o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'O grêmio vai imprimir cento e três crachás, e cada folha tem lugar para doze.', 'conjunto', 'Bancada de projeto; Dedé e Debinha com uma pilha de folhas de crachá, 12 por folha, e o pedido: 103 crachás. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'folhas', 'situar', 'aparecer', 'cena'),
    F('e', 'A Debinha escreveu os múltiplos de doze até passar: doze, vinte e quatro, e assim até noventa e seis, ainda pouco, e cento e oito, que passa. São nove folhas.', 'comparacao', 'Na metade esquerda, a fila de múltiplos da Debinha: 12, 24, 36, 48, 60, 72, 84, 96 e 108, que passa de 103 em vermelho.', '', 'folhas', 'mostrar a estratégia 1', 'aparecer', 'fila-de-multiplos'),
    F('e', 'O Dedé dividiu com resto: cento e três é doze vezes oito mais sete. O resto não é zero, então oito mais uma.', 'comparacao', 'Na metade direita, na mesma altura, 103 = 12 · 8 + 7 e a regra: r > 0, folhas = 8 + 1.', '', 'fila da Debinha', 'mostrar a estratégia 2', 'aparecer', 'notacao-divisao'),
    F('c', 'O que a fila de múltiplos mostra que a divisão esconde, e o contrário?', 'comparacao', 'As duas metades paradas, lado a lado.', 'h:escuta/curiosa d:repouso b:pensar', 'tudo', 'comparar estratégias', 'comparar', 'duas-estrategias', pausa=3),
    F('p', 'A fila mostra onde a impressão passa do pedido, mas cresce com o número. A divisão do Dedé vale para qualquer pedido e explica a folha extra pelo resto. E o resto é sempre menor que o divisor; se não fosse, caberia mais um grupo cheio.', 'comparacao', 'Embaixo da fila, o rótulo “Onde passa”; embaixo da divisão, “Qualquer pedido”; ao lado, 103 = 12 · 7 + 19 riscado, porque 19 ainda enche outra folha.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez, com as caixas. O plano tem três passos: encher caixas, ver a sobra e contar caixas.', 'medio', 'Fusão para o palco do jogo da aula 35; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Encher caixas”, “Ver a sobra”, “Contar caixas”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'São cinquenta peças, e cabem seis em cada caixa.', 'conjunto', 'Visual do jogo: o montinho de 50 peças e as caixas vazias de 6 lugares.', 'h:apontar-d/atencao', 'caixas', 'apresentar o caso', 'aparecer', 'caixas-do-jogo'),
    F('c', 'Antes de guardar, aposte: cinquenta dividido por seis dá cerca de oito vírgula três, que arredonda para oito. Bastam oito caixas?', 'conjunto', 'Nenhuma caixa enche.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'caixas-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),
}
