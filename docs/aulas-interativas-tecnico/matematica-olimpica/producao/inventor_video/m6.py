"""Inventor, módulo 6: aulas 21 a 24 (soma e diferença, dois aros, trocas na subtração, produto pelas quatro áreas).

Estas aulas têm dois clipes (`ideia` e `aplicar`); o Faça você vem depois do clipe 2 e fecha a aula.
"""
from . import B, C, D, F, H, V, X, Z, Zp

FIGURINOS = {
}

CENARIOS = {
    'patio-do-gremio': 'Pátio da escola com a mesa do grêmio estudantil, uma faixa do grêmio, urna de papelão e um mural de cortiça grande para o resultado da pesquisa; a vista de frente do mural',
    'teatro-da-escola': 'Teatro da escola com palco de madeira, cortina azul-marinho aberta, fileiras de cadeiras e uma pilha de placas quadradas de borracha; a vista de cima do piso do palco em malha',
    'horta-da-escola-inventor': 'Horta da escola com canteiros retangulares marcados por barbante em malha, regador, placas com o nome das mudas e uma cerca baixa de madeira; a vista de cima de um canteiro em malha',
}

AULAS = {
 # ───────────── Aula 21 · soma e diferença (jogo: aula_inv_barras, com previsão e "Por quê?")
 21: dict(
  objetivo='Achar dois números conhecendo a soma e a diferença: tirar a diferença, repartir o que sobra e devolver a diferença ao maior, conferindo as duas condições.',
  rever=('No vídeo: tire a diferença primeiro, e as duas barras ficam iguais.',
         'No vídeo: depois de repartir, devolva a diferença ao maior. Confira as duas condições.'),
  clipes=[
   C('Duas condições ao mesmo tempo', [H, D, B], 'quadra-da-escola', {D: 'dede-inventor-esporte', B: 'debinha-inventor-esporte'},
     ['placar-eletronico', 'quadro-de-investigacao', 'barra-de-medida', 'chave-de-total', 'numeral-grande'],
     'o quadro de investigação com a hipótese que falhou e o teste de 12 e 7 aprovado nas duas condições, enquanto quem assiste explica em voz alta', [
    F('w', 'No campeonato interclasse, a Debinha torce pelo sexto ano A. O A e o sexto ano B fizeram juntos dezenove gols, e o A fez cinco gols a mais que o B.', 'conjunto', 'Quadra da escola; no placar eletrônico, “6º A ? × ? 6º B” e, embaixo, “juntos: 19” e “A: +5”; Dedé e Debinha de camiseta de time na arquibancada. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:sentado', 'placar', 'situar', 'aparecer', 'cena'),
    F('e', 'São duas condições ao mesmo tempo: a soma é dezenove, e a diferença é cinco.', 'detalhe', 'O quadro de investigação ao lado do placar; na área Problema, “soma 19” e “diferença 5”.', '', 'placar', 'apresentar o problema', 'aparecer', 'quadro-de-investigacao'),
    V('b', 'Metade de dezenove dá nove e meio; arredondo para dez e nove.', 'detalhe', 'Debinha fala, da arquibancada; na área Hipótese aparece 19 ÷ 2 = 9,5 → 10 e 9; nada mais se mexe.', 'd:sentado', 'problema', 'apostar numa hipótese', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('c', 'Essa hipótese passa no teste das duas condições?', 'detalhe', 'Nada se mexe; a área Teste, vazia, pulsa.', '', 'tudo', 'pôr a hipótese à prova', 'lugar-vazio', 'teste', pausa=3),
    F('n', 'Dez mais nove dá dezenove, então a soma confere. Mas dez menos nove dá um, e não cinco: a hipótese falha na segunda condição.', 'detalhe', 'Na área Teste: 10 + 9 = 19 com um visto verde; 10 − 9 = 1 com um x vermelho ao lado do 5.', '', 'hipótese', 'testar', 'aparecer', 'teste'),
    F('e', 'Lembra das barras da aula oito? A barra do A é do tamanho da barra do B, mais um pedaço de cinco.', 'detalhe', 'Duas barras na mesma escala: a de cima com um pedaço extra de 5 em outra cor; a de baixo igual à parte clara da de cima; uma chave de 19 abraça as duas.', '', 'quadro', 'retomar a representação', 'barra', 'barras'),
    F('n', 'Tire a diferença primeiro, e as duas barras ficam iguais: dezenove menos cinco, catorze, sete em cada. Depois o pedaço volta para o A: doze para o A e sete para o B.', 'detalhe', 'O pedaço de 5 sai para o lado; as barras iguais somam 14 e se separam em 7 e 7; o pedaço volta para a barra de cima, que fica com 12.', '', 'chave de 19', 'nomear a ideia', 'separar-juntar', 'barras'),
    F('p', 'E agora o teste passa nas duas: doze mais sete dá dezenove, e doze menos sete dá cinco. Uma resposta só vale quando confere todas as condições.', 'detalhe', 'Na área Teste: 12 + 7 = 19 e 12 − 7 = 5, os dois com visto verde.', '', 'barras', 'conferir as duas condições', 'troca-estado', 'teste'),
    F('u', 'Pense por que dez e nove pareciam certos e onde eles falharam.', 'conjunto', 'Volta ao quadro de investigação completo, parado, ao lado do placar.', 'h:escuta/atencao d:repouso b:pensar', 'tudo', 'passar a vez', 'contorno', 'quadro-de-investigacao', pausa=3),
    X('u', 'A soma bateu. A diferença foi um, e precisava ser cinco.'),
   ]),
   C('Tabela de tentativas ou barras', [H, D, B], 'quarto-da-debinha-inventor', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['notebook', 'editor-de-video', 'tabela-de-tentativas', 'barra-de-medida', 'numeral-grande', 'cartao-do-plano', 'barras-do-jogo'],
     'as duas barras do jogo, com o pedaço de 1 a mais e o 11 na chave, sem nenhum corte, e o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'A Debinha e o Dedé gravaram juntos trinta minutos de vídeo para o canal da turma, e a parte da Debinha ficou com oito minutos a mais.', 'conjunto', 'Quarto da Debinha; os dois diante do notebook com a linha do tempo de um editor de vídeo, uma faixa rosa e uma azul; no alto, “30 min”. Helena à esquerda.', 'h:apresentar/curiosa b:sentado d:sentado', 'notebook', 'situar', 'aparecer', 'cena'),
    F('e', 'O Dedé fez uma tabela de tentativas: começou em quinze e quinze, com diferença zero, e foi passando um minuto de uma parte para a outra.', 'comparacao', 'Na metade esquerda, a tabela do Dedé cresce linha a linha: 15 e 15 (0), 16 e 14 (2), 17 e 13 (4), 18 e 12 (6), 19 e 11 (8).', '', 'notebook', 'mostrar a estratégia 1', 'aparecer', 'tabela-do-dede'),
    F('c', 'Repare na diferença: ela cresce de dois em dois. Por quê?', 'comparacao', 'A coluna das diferenças pulsa: 0, 2, 4, 6, 8.', '', 'tudo', 'prever', alvo='tabela-do-dede', pausa=3),
    F('n', 'Porque cada minuto que sai de uma parte entra na outra: uma perde um, a outra ganha um, e a distância entre elas muda em dois.', 'comparacao', 'Uma seta leva 1 minuto da faixa azul para a rosa; o −1 e o +1 aparecem nas duas faixas.', '', 'tabela', 'explicar a regularidade', 'mover', 'tabela-do-dede'),
    F('e', 'A Debinha foi pelas barras: tirou os oito minutos a mais, sobraram vinte e dois, onze para cada um. Depois de repartir, devolva a diferença ao maior: dezenove para ela.', 'comparacao', 'Na metade direita, na mesma altura, as barras da Debinha: o pedaço de 8 sai, 22 se separa em 11 e 11, e o pedaço volta para a barra rosa, que fica com 19.', '', 'tabela do Dedé', 'mostrar a estratégia 2', 'separar-juntar', 'barras-da-debinha'),
    F('p', 'A tabela mostra o caminho até a resposta, e as barras chegam direto. Confira as duas condições: dezenove mais onze dá trinta, e dezenove menos onze dá oito.', 'comparacao', 'O 19 e o 11 acendem nas duas metades; embaixo, 19 + 11 = 30 e 19 − 11 = 8, com vistos verdes.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez. O plano tem três passos: tirar a diferença, repartir e achar o maior.', 'medio', 'Fusão para o palco do jogo da aula 21; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Tirar a diferença”, “Repartir”, “Achar o maior”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'Juntos são onze, e o maior tem um a mais.', 'conjunto', 'Visual do jogo: as duas barras, a de cima com o pedaço de 1 a mais, e o 11 na chave, sem nenhum corte.', 'h:apontar-d/atencao', 'barras', 'apresentar o caso', 'aparecer', 'barras-do-jogo'),
    F('c', 'Antes de tirar o pedaço, aposte: os dois números são quase iguais ou bem diferentes?', 'conjunto', 'O pedaço continua no lugar; nada se corta.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'barras-do-jogo', pausa=3),
    X('u', 'Use as barras para testar as duas condições.'),
   ]),
  ]),

 # ───────────── Aula 22 · dois aros (jogo: aula_con_aros, com previsão e "Por quê?")
 22: dict(
  objetivo='Contar quem está em pelo menos um de dois grupos pondo no meio quem está nos dois, e explicar por que a soma dos dois grupos conta o meio duas vezes.',
  rever=('No vídeo: quem está nos dois grupos fica no meio, dentro dos dois aros.',
         'No vídeo: a soma dos dois grupos conta o meio duas vezes, então tire o meio uma vez só.'),
  clipes=[
   C('Contado duas vezes', [H, D, B], 'patio-do-gremio', {D: 'dede-inventor-escola', B: 'debinha-inventor-escola'},
     ['prancheta', 'mural-de-pesquisa', 'quadro-de-investigacao', 'aro-desenhado', 'bolinha-de-pessoa', 'numeral-grande'],
     'os dois aros cheios no mural, com 11, 6 e 2 nas regiões e a conta embaixo, enquanto quem assiste faz os aros com as mãos', [
    F('w', 'O grêmio da escola fez uma pesquisa sobre o intervalo: dezessete colegas jogam futebol, oito jogam xadrez, e seis fazem as duas coisas.', 'conjunto', 'Pátio; mesa do grêmio com a faixa; Dedé e Debinha de uniforme com uma prancheta; no mural, 17 ao lado de uma bola, 8 ao lado de um peão de xadrez e 6 ao lado dos dois juntos, cada um quando é falado. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'mural', 'situar', 'aparecer', 'cena'),
    F('t', 'O Dedé já começou o relatório.', 'detalhe', 'Dedé escreve na prancheta; o quadro de investigação aparece ao lado do mural.', 'd:repouso b:repouso', 'mural', 'situar', 'aparecer', 'quadro-de-investigacao'),
    V('d', 'Fechou: dezessete mais oito, vinte e cinco colegas em alguma atividade.', 'detalhe', 'Dedé fala, batendo a caneta na prancheta; na área Hipótese aparece 17 + 8 = 25; nada mais se mexe.', 'b:repouso', 'mural', 'apostar numa hipótese', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('c', 'São mesmo vinte e cinco pessoas diferentes? O que você acha?', 'detalhe', 'Nada se mexe.', '', 'tudo', 'pôr a hipótese à prova', alvo='hipotese', pausa=3, ancora='São mesmo vinte e cinco pessoas diferentes?'),
    F('e', 'A Debinha testou com um desenho: dois aros que se cruzam, um para o futebol e outro para o xadrez.', 'detalhe', 'Na área Teste, dois aros que se cruzam aparecem, com a bola sobre um e o peão sobre o outro.', '', 'hipótese', 'testar', 'aparecer', 'aros'),
    F('n', 'Quem está nos dois grupos fica no meio, dentro dos dois aros. Os seis entram lá, e por isso foram contados no dezessete e também no oito.', 'detalhe', 'Seis bolinhas entram na região do meio; depois piscam uma vez dentro do aro do futebol e outra vez dentro do aro do xadrez.', '', 'aros', 'nomear a ideia', 'mover', 'meio'),
    F('n', 'Então só futebol são onze, só xadrez são dois, e o meio tem seis: dezenove pessoas diferentes.', 'detalhe', 'Onze bolinhas entram na parte só do futebol e duas na parte só do xadrez; as três regiões acendem com 11, 2 e 6; um 19 aparece embaixo.', '', 'o meio', 'contar junto', 'contar', 'regioes'),
    F('i', 'Na conta, isso fica dezessete mais oito, menos seis. O menos seis tira a segunda contagem do meio.', 'detalhe', 'Embaixo dos aros, 17 + 8 − 6 = 19; o − 6 ganha contorno e uma seta aponta para o meio.', '', 'aros', 'notação com significado', 'contorno', 'notacao'),
    F('u', 'Com as duas mãos, faça os dois aros e aponte onde ficam os colegas que foram contados duas vezes.', 'conjunto', 'Volta ao mural com os aros cheios e a conta embaixo, parados.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', 'contorno', 'aros', pausa=3),
    X('u', 'Quem está na interseção entrou nas duas contagens.'),
   ]),
   C('Tirar o meio uma vez só', [H, D, B, Zp], 'sala-de-aula-fundamental', {D: 'dede-inventor-escola', B: 'debinha-inventor-escola'},
     ['quadro-branco', 'mascara-de-teatro', 'nota-musical', 'aro-desenhado', 'conta-armada', 'cartao-do-plano', 'aros-do-jogo'],
     'os dois aros vazios do jogo, A e B, com 26, 18 e 6 ao lado e o cartão do plano: a pergunta fica com quem assiste', [
    F('w', 'Na semana cultural, catorze colegas se inscreveram no teatro, dez na música, e sete nas duas oficinas.', 'conjunto', 'Sala do 6º ano; no quadro branco, uma máscara de teatro com 14, uma nota musical com 10 e as duas juntas com 7; Dedé e Debinha de uniforme diante do quadro. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'quadro', 'situar', 'aparecer', 'cena'),
    F('e', 'O Dedé foi pela conta: catorze mais dez, vinte e quatro, menos os sete do meio: dezessete.', 'comparacao', 'Na metade esquerda do quadro, a conta do Dedé, uma parte de cada vez: 14 + 10 = 24 e 24 − 7 = 17.', '', 'quadro', 'mostrar a estratégia 1', 'aparecer', 'conta-do-dede'),
    F('e', 'A Debinha foi pelas regiões: só teatro são sete, só música são três, e o meio tem sete. Sete, mais três, mais sete: dezessete também.', 'comparacao', 'Na metade direita, na mesma altura, os aros da Debinha com 7, 7 e 3 nas regiões, acesos um de cada vez.', '', 'conta do Dedé', 'mostrar a estratégia 2', 'contar', 'aros-da-debinha'),
    F('c', 'Na conta do Dedé, por que tirar o meio uma vez só, e não duas?', 'comparacao', 'As duas metades paradas; o − 7 da conta pulsa.', '', 'tudo', 'comparar estratégias', alvo='duas-estrategias', pausa=3),
    Z('Se o meio foi contado duas vezes, eu tiraria duas vezes!', 'medio', 'O Zappy aparece no canto do quadro branco, longe das contas e dos aros, e fala; nada mais se mexe.', 'h:escuta/curiosa d:repouso b:pensar', 'quadro', 'tentar o engano comum'),
    F('r', 'Boa tentativa, Zappy. A soma dos dois grupos conta o meio duas vezes, então tire o meio uma vez só. Tirando duas vezes, os sete colegas das duas oficinas sumiriam da contagem.', 'comparacao', 'O meio aparece dentro do 14 e dentro do 10; um dos dois brilhos some; ao lado, a conta 24 − 7 − 7 = 10 aparece riscada, e o meio dos aros fica vazio por um instante.', '', 'aros da Debinha', 'explicar', 'contorno', 'duas-estrategias'),
    F('p', 'A conta é mais rápida, e o desenho mostra cada pessoa no lugar dela. Quando os dois concordam, a resposta fica segura.', 'comparacao', 'O 17 acende ao mesmo tempo na conta e nos aros.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez, com dois aros. O plano tem três passos: os dois juntos, só A e só B, e todos.', 'medio', 'Fusão para o palco do jogo da aula 22; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Os dois juntos”, “Só A e só B”, “Todos”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'Vinte e seis pessoas usam A, dezoito usam B, e seis usam os dois.', 'conjunto', 'Visual do jogo: dois aros vazios, A e B, e os números 26, 18 e 6 ao lado, aparecendo quando falados.', 'h:apontar-d/atencao', 'aros vazios', 'apresentar o caso', 'aparecer', 'aros-do-jogo'),
    F('c', 'Onde ficam os seis que usam os dois, e quantas pessoas usam pelo menos um?', 'conjunto', 'Nenhum número entra nos aros.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'aros-do-jogo', pausa=3),
    X('u', 'Coloque primeiro quem pertence aos dois grupos.'),
   ]),
  ]),

 # ───────────── Aula 23 · trocas na subtração (jogo: aula_con_trocas, com previsão e "Por quê?")
 23: dict(
  objetivo='Subtrair com trocas em cadeia quando há casas vazias, explicando por que a troca muda a escrita sem mudar a quantidade, e conferir o resultado pela soma.',
  rever=('No vídeo: quando falta numa casa, troque uma ficha da casa da esquerda por dez.',
         'No vídeo: some o resultado com o que foi tirado: tem de voltar ao número de cima.'),
  clipes=[
   C('A troca não muda a quantidade', [H, D], 'quarto-do-dede-inventor', {D: 'dede-inventor'},
     ['notebook', 'loja-do-jogo', 'quadro-de-ordens', 'ficha-de-mil', 'ficha-de-cem', 'ficha-de-dez', 'ficha-de-um', 'numeral-grande'],
     'o quadro de ordens com as setas das trocas e 1476 embaixo, enquanto quem assiste mostra o caminho da troca com o dedo', [
    F('w', 'No jogo do Dedé, o personagem juntou três mil e quatro moedas e quer comprar uma armadura que custa mil quinhentas e vinte e oito.', 'conjunto', 'Quarto do Dedé; no notebook, a loja do jogo com a armadura e o preço 1528, e o saldo 3004 no canto. Helena à esquerda.', 'h:apresentar/curiosa d:sentado', 'notebook', 'situar', 'aparecer', 'cena'),
    F('e', 'Para saber quanto sobra, ele montou a conta num quadro de ordens: milhar, centena, dezena e unidade.', 'detalhe', 'Um quadro de ordens com quatro colunas; em cima, 3004 em fichas: três de mil, nenhuma de cem, nenhuma de dez e quatro de um; embaixo, 1528.', '', 'notebook', 'apresentar o problema', 'aparecer', 'quadro-de-ordens'),
    F('c', 'Nas unidades, quatro menos oito não dá, e as casas da centena e da dezena estão vazias. De onde vem a troca?', 'detalhe', 'As colunas vazias da centena e da dezena pulsam.', '', 'tudo', 'levantar uma hipótese', 'lugar-vazio', 'colunas-vazias', pausa=3, ancora='De onde vem a troca?'),
    F('n', 'Quando falta numa casa, troque uma ficha da casa da esquerda por dez. Aqui, a troca vem lá do milhar: um milhar vira dez centenas, uma centena vira dez dezenas, e uma dezena vira dez unidades.', 'detalhe', 'Uma ficha de mil se abre em dez de cem; uma de cem se abre em dez de dez; uma de dez se abre em dez de um; as colunas ficam com 2, 9, 9 e 14.', '', 'subtraendo', 'troca em cadeia', 'separar-juntar', 'quadro-de-ordens'),
    F('c', 'Depois de tantas trocas, o personagem ficou com menos moedas?', 'detalhe', 'Nada se mexe.', '', 'tudo', 'pôr a hipótese à prova', alvo='quadro-de-ordens', pausa=3),
    F('p', 'Não: dois mil, mais novecentos, mais noventa, mais catorze continua dando três mil e quatro. A troca muda o jeito de escrever, não a quantidade.', 'detalhe', 'Embaixo do quadro, 2000 + 900 + 90 + 14 = 3004, cada parcela debaixo da sua coluna.', '', 'quadro', 'notação com significado', 'aparecer', 'notacao'),
    F('n', 'Agora dá para tirar por ordem: catorze menos oito, nove menos dois, nove menos cinco e dois menos um. Sobram mil quatrocentas e setenta e seis moedas.', 'detalhe', 'As colunas perdem fichas, uma de cada vez, e ficam com 1, 4, 7 e 6; 1476 aparece embaixo.', '', 'notação', 'tirar por ordem', 'contar', 'quadro-de-ordens'),
    F('u', 'Com o dedo no ar, mostre o caminho da troca: do milhar até as unidades.', 'medio', 'Helena de volta; atrás dela, o quadro de ordens parado, com as setas das trocas.', 'h:escuta/atencao d:repouso', 'tudo', 'passar a vez', 'contorno', 'setas', pausa=3),
    X('u', 'Uma troca alimenta a próxima, até chegar às unidades.'),
   ]),
   C('Conferir somando', [H, D, B], 'clube-de-programacao', {D: 'dede-inventor-escola', B: 'debinha-inventor-escola'},
     ['telao-de-ranking', 'conta-armada', 'numeral-grande', 'cartao-do-plano', 'quadro-do-jogo'],
     'o quadro de ordens do jogo com 5007 em fichas e a conta 5007 menos 1382 sem resultado, com o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'No campeonato de jogos da escola, o time da Debinha tem cinco mil e dois pontos, e o do Dedé, dois mil setecentos e trinta e seis. Quanto falta para o time do Dedé empatar?', 'conjunto', 'Sala do clube; no telão, o ranking com 5002 e 2736; Dedé e Debinha de uniforme diante dos notebooks. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:sentado', 'telão', 'situar', 'aparecer', 'cena'),
    V('d', 'Vou no atalho: em cada casa, tiro o menor do maior.', 'comparacao', 'Dedé fala, já com a conta armada na metade esquerda; nada mais se mexe.', 'b:sentado', 'telão', 'anunciar o plano', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('t', 'Com esse atalho, ele chegou a três mil setecentos e trinta e quatro.', 'comparacao', 'Na metade esquerda, a conta armada do Dedé, coluna por coluna: 4, 3, 7 e 3; 3734 embaixo.', '', 'telão', 'mostrar a estratégia 1', 'aparecer', 'conta-do-dede'),
    F('e', 'A Debinha fez com as trocas, como no jogo das moedas, e chegou a dois mil duzentos e sessenta e seis.', 'comparacao', 'Na metade direita, na mesma altura, a conta da Debinha com as trocas marcadas em cima das colunas: 2266.', '', 'conta do Dedé', 'mostrar a estratégia 2', 'aparecer', 'conta-da-debinha'),
    F('c', 'As duas respostas não podem estar certas. Como decidir sem refazer tudo?', 'comparacao', 'As duas contas paradas, lado a lado.', '', 'tudo', 'comparar estratégias', alvo='duas-estrategias', pausa=3, ancora='Como decidir sem refazer tudo?'),
    F('n', 'Some o resultado com o que foi tirado: tem de voltar ao número de cima. Com o resultado do Dedé, a soma passa de seis mil. Com o da Debinha, volta exatamente a cinco mil e dois.', 'comparacao', 'Embaixo de cada conta, a soma de conferência: 3734 + 2736 = 6470, com um x vermelho; 2266 + 2736 = 5002, com um visto verde.', '', 'as contas', 'conferir', 'comparar', 'conferencia'),
    F('r', 'O atalho do Dedé esqueceu que, em três casas, o número de cima era o menor. Ali precisava de troca, e não de inverter a conta.', 'medio', 'Helena de volta; Dedé olha a conta e faz cara de descoberta; Debinha aponta a coluna das unidades.', 'h:apresentar/atencao d:surpresa b:apontar-d', 'contas', 'explicar o engano', 'troca-estado', 'cena'),
    F('u', 'Agora é a sua vez. O plano tem três passos: trocar quando falta, tirar por ordem e conferir somando.', 'medio', 'Fusão para o palco do jogo da aula 23; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Trocar quando falta”, “Tirar por ordem”, “Conferir somando”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('c', 'A conta é cinco mil e sete menos mil trezentos e oitenta e dois. Antes de começar, aposte: o resultado dá mais ou menos que quatro mil?', 'conjunto', 'Visual do jogo: o quadro de ordens com 5007 em fichas e a conta 5007 menos 1382, sem resultado.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'quadro-do-jogo', pausa=3, ancora='Antes de começar, aposte: o resultado dá mais ou menos que quatro mil?'),
    X('u', 'Comece pelas unidades e registre as trocas.'),
   ]),
  ]),

 # ───────────── Aula 24 · o produto pelas quatro áreas (jogo: aula_con_produtos, com previsão e "Por quê?")
 24: dict(
  objetivo='Multiplicar cortando os dois lados do retângulo em dezenas e unidades, somar as quatro áreas e explicar por que elas formam o produto inteiro.',
  rever=('No vídeo: corte cada lado em dezenas e unidades.',
         'No vídeo: os quatro pedaços cobrem o retângulo inteiro, sem sobrar nem repetir.'),
  clipes=[
   C('Cortar os lados', [H, D], 'teatro-da-escola', {D: 'dede-inventor-escola'},
     ['placa-de-borracha', 'malha-do-palco', 'linha-de-corte', 'numeral-grande', 'expressao-com-produtos'],
     'a malha do palco com os quatro pedaços e a expressão embaixo, enquanto quem assiste faz os cortes no ar', [
    F('w', 'O Dedé está no grupo do grêmio que vai cobrir o piso do palco do teatro com placas quadradas: vinte e três placas de comprimento por dezesseis de largura.', 'conjunto', 'Teatro da escola; Dedé de uniforme no palco, ao lado de uma pilha de placas quadradas; o piso do palco marcado por uma malha. Helena à esquerda.', 'h:apresentar/curiosa d:repouso', 'palco', 'situar', 'aparecer', 'cena'),
    F('c', 'Quantas placas são? Como você contaria sem contar uma por uma?', 'superior', 'Vista de cima do palco com a malha de 23 por 16 e os dois lados rotulados.', '', 'tudo', 'levantar uma hipótese', alvo='malha', pausa=3, ancora='Como você contaria sem contar uma por uma?'),
    F('n', 'Corte cada lado em dezenas e unidades: vinte e três vira vinte mais três, e dezesseis vira dez mais seis.', 'superior', 'Uma linha corta o lado de 23 depois da coluna 20, e outra corta o lado de 16 depois da linha 10; os rótulos 20, 3, 10 e 6 aparecem.', '', 'malha', 'cortar os lados', 'separar-juntar', 'malha'),
    F('n', 'Os dois cortes fazem quatro pedaços, e cada um é uma conta fácil: vinte vezes dez são duzentas, vinte vezes seis são cento e vinte, três vezes dez são trinta, e três vezes seis são dezoito.', 'superior', 'Os quatro retângulos acendem um de cada vez, com 200, 120, 30 e 18 no meio de cada um.', '', 'cortes', 'contar junto', 'contar', 'pedacos'),
    F('p', 'Juntando os quatro, são trezentas e sessenta e oito placas.', 'superior', 'O 368 aparece embaixo da malha.', '', 'pedaços', 'mostrar o resultado', 'contar', 'total'),
    F('c', 'Mas por que somar os quatro pedaços dá exatamente o palco todo?', 'superior', 'Nada se mexe.', '', 'tudo', 'pôr a ideia à prova', alvo='pedacos', pausa=3),
    F('r', 'Porque os cortes não tiram nem repetem nenhuma placa: cada placa fica em um pedaço, e só em um.', 'superior', 'Uma placa qualquer pisca dentro do pedaço dela; depois outra, em outro pedaço.', '', 'malha', 'justificar', 'contorno', 'pedacos'),
    F('i', 'Na conta, o desenho vira vinte e três vezes dezesseis igual a vinte vezes dez, mais vinte vezes seis, mais três vezes dez, mais três vezes seis. Cada produto é um pedaço do piso.', 'detalhe', 'Embaixo da malha, 23 × 16 = 20 × 10 + 20 × 6 + 3 × 10 + 3 × 6, cada produto ligado por uma linha ao pedaço dele.', '', 'malha', 'notação com significado', 'aparecer', 'notacao'),
    F('u', 'Com o dedo no ar, faça os dois cortes no palco e aponte o menor dos quatro pedaços.', 'medio', 'Helena de volta; atrás dela, a malha com os quatro pedaços e a expressão, parados.', 'h:escuta/atencao d:repouso', 'tudo', 'passar a vez', 'contorno', 'malha', pausa=3),
    X('u', 'O menor mede três por seis. São dezoito placas.'),
   ]),
   C('Os quatro pedaços', [H, D, B], 'horta-da-escola-inventor', {D: 'dede-inventor-horta', B: 'debinha-inventor-horta'},
     ['canteiro-em-malha', 'muda-de-alface', 'prancheta', 'linha-de-corte', 'numeral-grande', 'cartao-do-plano', 'retangulo-do-jogo'],
     'o retângulo do jogo, de 43 por 16, sobre a malha e sem nenhum corte, com o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'Na horta da escola, a Debinha e o Dedé vão plantar alface num canteiro de dezessete covas por treze.', 'conjunto', 'Horta da escola; Dedé e Debinha de luvas e chapéu diante de um canteiro marcado por barbante em malha de 17 por 13. Helena à esquerda.', 'h:apresentar/curiosa b:repouso d:repouso', 'canteiro', 'situar', 'aparecer', 'cena'),
    F('t', 'A Debinha cortou os lados e fez dez vezes dez, cem, mais sete vezes três, vinte e um: cento e vinte e uma mudas.', 'comparacao', 'Na metade esquerda, a malha da Debinha com os cortes e só dois pedaços pintados, o de 10 por 10 e o de 7 por 3; 121 embaixo.', '', 'canteiro', 'mostrar a estratégia 1', 'aparecer', 'malha-da-debinha'),
    F('e', 'O Dedé fez os quatro pedaços: cem, mais trinta, mais setenta, mais vinte e um. Duzentas e vinte e uma mudas.', 'comparacao', 'Na metade direita, na mesma escala, a malha do Dedé com os quatro pedaços pintados: 100, 30, 70 e 21; 221 embaixo.', '', 'malha da Debinha', 'mostrar a estratégia 2', 'contar', 'malha-do-dede'),
    F('c', 'Os dois cortaram os lados do mesmo jeito. Que parte do canteiro a conta da Debinha deixou de fora?', 'comparacao', 'As duas malhas paradas; na da Debinha, dois retângulos sem cor.', '', 'tudo', 'comparar estratégias', alvo='duas-estrategias', pausa=3, ancora='Que parte do canteiro a conta da Debinha deixou de fora?'),
    F('r', 'Os outros dois pedaços, dez por três e sete por dez. Os quatro pedaços cobrem o retângulo inteiro, sem sobrar nem repetir, por isso todos entram na soma.', 'comparacao', 'Os dois retângulos sem cor da malha da Debinha se acendem com 30 e 70; agora as duas malhas ficam iguais.', '', 'malha do Dedé', 'explicar o engano', 'contorno', 'malha-da-debinha'),
    F('p', 'Uma estimativa também avisa: dezessete por treze fica perto de quinze por quinze, que dá duzentos e vinte e cinco. Cento e vinte e um estava longe demais.', 'medio', 'Helena de volta; a Debinha refaz a conta na prancheta e sorri; o Dedé faz sinal de positivo.', 'h:apresentar/satisfeita b:surpresa d:comemorar', 'malhas', 'conferir pela estimativa', 'troca-estado', 'cena'),
    F('u', 'Agora é a sua vez. O plano tem três passos: cortar os lados, fazer as quatro áreas e somar.', 'medio', 'Fusão para o palco do jogo da aula 24; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Cortar os lados”, “Quatro áreas”, “Somar”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('c', 'O retângulo mede quarenta e três por dezesseis. Antes de cortar, aposte: a área passa de seiscentos?', 'conjunto', 'Visual do jogo: o retângulo de 43 por 16 sobre a malha, sem nenhum corte.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'retangulo-do-jogo', pausa=3, ancora='Antes de cortar, aposte: a área passa de seiscentos?'),
    X('u', 'Corte o retângulo e confira as quatro áreas.'),
   ]),
  ]),
}
