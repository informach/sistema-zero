"""Construtor, módulo 5: aulas 21 a 25 (divisão em etapas, unidade de massa, tempo até um marco, a melhor escolha,
ângulos dos polígonos). Dois clipes por aula; o Faça você fecha a aula.

Vozes (revisão de 22/12/2026): o Zappy entra na aula 22, clipe 1 (compara quatro mil e duzentos com cinco), na
aula 24, clipe 1 (quer a fila comprida sem olhar as outras) e na aula 25, clipe 1 (o triângulo comprido e fininho).
O Dedé diz o engano dele com a própria voz na aula 23, clipe 2, e a certeza apressada na aula 24, clipe 2.
"""
from . import B, C, D, F, H, V, X, Z, Zp

FIGURINOS = {
    'dede-natacao': ('Dedé', 'Roupão azul-marinho com capuz sobre a sunga de listra vermelha, chinelo vermelho e a touca de natação na mão (os óculos de sempre no rosto)', '**falta**'),
    'debinha-coral': ('Debinha', 'Camiseta rosa do coral com notas musicais brancas, saia azul-marinho até o joelho, meia branca e sapatilha rosa', '**falta**'),
}

CENARIOS = {
    'sala-de-materiais': 'Sala de materiais da escola: prateleiras com caixas, uma mesa comprida com uma montanha de lápis de cor e pilhas de estojos vazios',
    'hortifruti': 'Hortifrúti do bairro com caixas de frutas, cestas de vime e uma balança digital de bancada de frente, com o visor grande',
    'piscina-do-clube': 'Beira da piscina coberta do clube, com raias, uma arquibancada baixa e um relógio de ponteiros grande na parede',
    'auditorio-da-escola': 'Auditório da escola com palco baixo, cortina vermelha, fileiras de cadeiras e um relógio de parede ao lado do palco',
    'varanda-com-vasos': 'Varanda com chão de cerâmica, uma prateleira larga de madeira, vasinhos de planta iguais e um regador',
    'quintal-com-ladrilhos': 'Quintal cimentado com uma pilha de ladrilhos de seis lados, um banquinho de madeira e um muro baixo; a vista de cima de um ladrilho',
    'mesa-de-artes': 'Mesa de artes da escola com papéis coloridos, cola e um mosaico de papel começado na parede; a vista de cima da mesa',
}

AULAS = {
 # ───────────── Aula 21 · dividir em etapas (jogo: aula_con_divisao)
 21: dict(
  objetivo='Achar o resto de uma divisão tirando primeiro grupos grandes, depois grupos menores, e conferir que o resto é menor que o grupo.',
  clipes=[
   C('Primeiro os grupos grandes', [H, D], 'sala-de-materiais', {D: 'dede-escola'},
     ['lapis-de-cor', 'estojo', 'quadro-de-registro', 'numeral-grande', 'analogia-mala-arrumada'],
     'os estojos prontos e os três lápis soltos na mesa, enquanto quem assiste pensa por que dá para parar', [
    F('w', 'A escola ganhou seiscentos e trinta e oito lápis de cor, e o Dedé vai ajudar a montar estojos com cinco lápis cada um.', 'conjunto', 'Sala de materiais; Dedé de uniforme diante da mesa comprida com uma montanha de lápis e uma pilha de estojos vazios; uma etiqueta grande com 638. Helena à esquerda.', 'h:apresentar/curiosa d:repouso', 'lápis', 'situar', 'aparecer', 'cena'),
    F('c', 'Quantos estojos dá para montar, e quantos lápis sobram?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:pensar', 'tudo', 'prever', alvo='lapis', pausa=3),
    F('e', 'Tirar de cinco em cinco ia levar a tarde inteira. O jeito esperto é começar pelos grupos grandes.', 'detalhe', 'Um quadro de registro aparece ao lado da montanha, com três colunas vazias: estojos, lápis usados e o que sobra.', '', 'lápis', 'mostrar a estratégia', 'aparecer', 'registro'),
    F('n', 'Cem estojos usam quinhentos lápis. Então, de seiscentos e trinta e oito, sobram cento e trinta e oito.', 'detalhe', 'Um bloco grande de lápis desliza para cem estojos empilhados, com 100 na frente; a primeira linha do registro mostra 100, 500 e 138.', '', 'montanha', 'contar junto', 'separar-juntar', 'cem-estojos'),
    F('n', 'Mais cem estojos já não cabem, por isso vamos para um grupo menor: vinte estojos usam cem lápis, e sobram trinta e oito.', 'detalhe', 'Outro bloco de lápis vai para vinte estojos; a segunda linha do registro mostra 20, 100 e 38.', '', 'estojos prontos', 'contar junto', 'separar-juntar', 'vinte-estojos'),
    F('n', 'Com trinta e oito lápis, cabem mais sete estojos, que usam trinta e cinco. Sobram três.', 'detalhe', 'Sete estojos se enchem um a um; a terceira linha mostra 7, 35 e 3; três lápis ficam soltos na mesa.', '', 'estojos prontos', 'contar junto', 'contar', 'sete-estojos'),
    F('p', 'Então são cento e vinte e sete estojos, e três lápis sobram. Primeiro, os grupos grandes; quando não couber mais, os grupos menores.', 'detalhe', 'A coluna dos estojos soma 100, 20 e 7, e o 127 aparece embaixo; os três lápis soltos pulsam.', '', 'registro', 'nomear a ideia', 'contar', 'registro'),
    F('e', 'É como arrumar uma mala: primeiro entram as coisas grandes, e as pequenas vão nos cantinhos que sobram.', 'proximo', 'Desenho de 2 a 3 s no mesmo traço: uma mala aberta recebe primeiro um casaco dobrado e um tênis, e depois meias e um boné nos cantos.', 'h:repouso/satisfeita', 'nada da cena principal', 'analogia', 'analogia', 'quadro-analogia', transicao='corte'),
    F('c', 'Por que dá para parar quando sobram três lápis?', 'conjunto', 'Volta à mesa: os estojos prontos e os três lápis soltos, parados.', 'h:escuta/curiosa d:pensar', 'tudo', 'passar a vez', 'contorno', 'lapis-soltos', pausa=3, transicao='corte'),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('O que sobra é o resto', [H, D, B], 'mesa-da-cozinha', {D: 'dede-casa', B: 'debinha-casa'},
     ['bala', 'saquinho-de-lembranca', 'pote', 'quadro-de-registro', 'cartao-do-plano', 'estoque-do-jogo'],
     'o estoque do jogo com mil cento e vinte e cinco peças e o grupo de sete, sem nenhum grupo tirado, e o cartão do plano ao lado', [
    F('w', 'Para a festa de aniversário, a Debinha vai montar saquinhos de lembrança com quatro balas cada um, e ela tem oitenta e sete balas.', 'conjunto', 'Mesa da cozinha com saquinhos de papel; Debinha e Dedé lado a lado; um pote com 87 balas. Helena à esquerda.', 'h:apresentar/curiosa b:repouso d:repouso', 'pote', 'situar', 'aparecer', 'cena'),
    F('e', 'A Debinha foi tirando de quatro em quatro e, no meio do caminho, perdeu a conta.', 'conjunto', 'Debinha conta nos dedos com cara de confusa; saquinhos se enchem devagar e numerais pequenos aparecem e somem.', 'b:contar-dedos d:repouso', 'pote', 'mostrar a estratégia 1', 'contar', 'saquinhos'),
    F('n', 'O Dedé começou pelos grupos grandes: vinte saquinhos usam oitenta balas, e sobram sete. Com sete, cabe mais um saquinho, e sobram três.', 'detalhe', 'Um registro de duas linhas ao lado do Dedé: 20, 80 e 7; depois 1, 4 e 3.', '', 'pote', 'mostrar a estratégia 2', 'separar-juntar', 'registro-do-dede'),
    F('c', 'Sobraram três balas. Dá para fazer mais um saquinho com elas?', 'detalhe', 'Três balas soltas pulsam ao lado de um saquinho vazio.', '', 'tudo', 'prever', 'lugar-vazio', 'saquinho-vazio', pausa=3, ancora='Dá para fazer mais um saquinho com elas?'),
    F('p', 'Não dá, porque cada saquinho leva quatro. Esse três é o resto: o que sobra depois de formar todos os grupos completos. O resto é sempre menor que o grupo, senão caberia mais um.', 'detalhe', 'As três balas ganham contorno com a palavra resto embaixo; o saquinho vazio some.', '', 'saquinhos', 'nomear a ideia', 'contorno', 'resto'),
    F('e', 'O jeito do Dedé foi bem mais rápido, e dá para conferir: vinte e um saquinhos de quatro são oitenta e quatro balas, e mais as três que sobraram, oitenta e sete.', 'comparacao', 'Lado a lado: os 21 saquinhos com 84 e as 3 balas soltas, que se juntam no 87 do pote.', '', 'saquinhos', 'conferir', 'separar-juntar', 'conferir'),
    F('u', 'Agora é a sua vez, com um estoque bem maior. O plano tem três passos: os grupos grandes, depois os grupos menores e, por fim, o que sobra.', 'medio', 'Fusão para o palco do jogo da aula 21; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Grupos grandes”, “Grupos menores”, “O que sobra”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'O estoque tem mil cento e vinte e cinco peças, e cada grupo tem sete.', 'conjunto', 'Visual do jogo: o estoque com 1125 peças e um grupo de 7 desenhado ao lado, sem nenhum grupo tirado.', 'h:apontar-d/atencao', 'estoque', 'apresentar o caso', 'aparecer', 'estoque'),
    F('c', 'Qual é o resto dessa divisão?', 'conjunto', 'Nenhum grupo sai do estoque.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'estoque', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 22 · a unidade importa (jogo: aula_con_unidade)
 22: dict(
  objetivo='Passar quilos para gramas antes de comparar ou de fazer a conta e descobrir quanto falta para um limite completando até ele.',
  clipes=[
   C('Tudo na mesma unidade', [H, D, Zp], 'quarto-do-dede', {D: 'dede-passeio'},
     ['mochila', 'etiqueta-de-limite', 'balanca-digital', 'pacote-de-um-quilo', 'pacotinho-de-cem-gramas', 'barra-em-escala', 'analogia-anos-e-meses'],
     'a mochila na balança, com a etiqueta do limite pulsando, enquanto quem assiste diz quantos gramas tem uma mochila de dois quilos', [
    F('w', 'O Dedé vai acampar com a turma, e a mochila dele pode pesar no máximo cinco quilos.', 'conjunto', 'Quarto do Dedé; ele de boné enche uma mochila sobre a cama; uma etiqueta com 5 kg pendurada na alça. Helena à esquerda.', 'h:apresentar/curiosa d:repouso', 'mochila', 'situar', 'aparecer', 'cena'),
    F('e', 'Ele pôs a mochila na balança, e a balança mostrou quatro mil e duzentos gramas.', 'detalhe', 'Uma balança digital com a mochila em cima e o visor 4200 g.', '', 'mochila', 'apresentar os dados', 'aparecer', 'visor'),
    Z('Quatro mil e duzentos é muito mais que cinco, então passou?', 'comparacao', 'O Zappy aparece no canto do quarto, longe da etiqueta e do visor, e fala.', '', 'etiqueta e visor', 'tentar o engano comum'),
    F('c', 'Vamos conferir, Zappy. A mochila passou do limite?', 'comparacao', 'Lado a lado, a etiqueta 5 kg e o visor 4200 g, parados.', '', 'tudo', 'prever', alvo='etiqueta-e-visor', pausa=3, ancora='A mochila passou do limite?'),
    F('e', 'Não dá para comparar assim, porque um número está em quilos e o outro em gramas. Antes de comparar, ponha tudo na mesma unidade: um quilo são mil gramas.', 'detalhe', 'Um quadro: um pacote de 1 kg de um lado, dez pacotinhos de 100 g do outro e um sinal de igual entre eles.', '', 'etiqueta e visor', 'nomear a ideia', 'comparar', 'quadro-unidade'),
    F('n', 'Então cinco quilos são cinco mil gramas.', 'detalhe', 'A etiqueta 5 kg vira 5000 g.', '', 'visor', 'converter', 'troca-estado', 'etiqueta'),
    F('p', 'Agora sim: quatro mil e duzentos é menos que cinco mil, e a mochila ainda está dentro do limite. Faltam oitocentos gramas para chegar a ele.', 'detalhe', 'Uma barra em escala de 0 a 5000 g: a parte cheia vai até 4200, e um pedaço tracejado de 800 completa até a linha vermelha do limite.', '', 'escala', 'mostrar o resultado', 'barra', 'barra-do-limite'),
    F('e', 'É como a idade em anos e em meses: um ano e doze meses são o mesmo tempo, mas o doze parece maior se você esquecer a unidade.', 'proximo', 'Desenho de 2 a 3 s: um bolo com uma vela e a etiqueta 1 ano, ao lado de um calendário de doze folhas, com um sinal de igual.', 'h:repouso/satisfeita', 'nada da cena principal', 'analogia', 'analogia', 'quadro-analogia', transicao='corte'),
    F('u', 'Diga em voz alta quantos gramas tem uma mochila de dois quilos.', 'conjunto', 'Volta à mochila na balança; a etiqueta pulsa.', 'h:escuta/atencao d:pensar', 'tudo', 'passar a vez', 'contorno', 'etiqueta', pausa=3, transicao='corte'),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Completar até o limite', [H, D, B], 'hortifruti', {D: 'dede-casa', B: 'debinha-jardineira'},
     ['cesta-de-vime', 'fruta', 'balanca-digital', 'conta-armada', 'barra-em-escala', 'cartao-do-plano', 'caixa-do-jogo', 'balanca-de-ponteiro'],
     'a caixa do jogo na balança de ponteiro, com o ponteiro antes da linha vermelha e o cartão do plano ao lado', [
    F('w', 'A Debinha está no hortifrúti com uma cesta que aguenta dois quilos, e ela já pôs mil quatrocentos e cinquenta gramas de frutas.', 'conjunto', 'Hortifrúti; Debinha de jardineira com a cesta de frutas na balança de bancada, visor 1450 g; Dedé ao lado. Helena à esquerda.', 'h:apresentar/curiosa b:repouso d:repouso', 'cesta', 'situar', 'aparecer', 'cena'),
    F('c', 'Quantos gramas ainda cabem na cesta?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa b:pensar d:pensar', 'tudo', 'prever', alvo='cesta', pausa=3),
    F('e', 'Primeiro, tudo em gramas: dois quilos são dois mil gramas. Aí o Dedé fez uma conta de menos: dois mil menos mil quatrocentos e cinquenta.', 'detalhe', 'A etiqueta 2 kg vira 2000 g; ao lado do Dedé, a conta armada 2000 menos 1450, com as trocas marcadas nas casas.', '', 'visor', 'mostrar a estratégia 1', 'aparecer', 'conta-do-dede'),
    F('e', 'A Debinha preferiu completar até o limite: de mil quatrocentos e cinquenta, mais cinquenta, chega a mil e quinhentos; mais quinhentos, chega a dois mil.', 'comparacao', 'Embaixo da conta do Dedé, uma barra em escala: dois pulos acendem até a linha do limite, 50 e 500.', '', 'conta do Dedé', 'mostrar a estratégia 2', 'barra', 'barra-da-debinha'),
    F('p', 'Cinquenta mais quinhentos são quinhentos e cinquenta, e a conta do Dedé dá o mesmo. Completar até o limite dá o mesmo que tirar, e muitas vezes é mais fácil de fazer de cabeça.', 'comparacao', 'O 550 aparece ao lado da conta e ao lado da barra, ao mesmo tempo.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'totais'),
    F('u', 'Agora é a sua vez, com uma caixa. O plano tem três passos: tudo em gramas, completar até o limite e ver quanto falta.', 'medio', 'Fusão para o palco do jogo da aula 22; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Tudo em gramas”, “Completar até o limite”, “Quanto falta”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'A caixa aguenta seis quilos e já tem cinco mil seiscentos e cinquenta gramas.', 'conjunto', 'Visual do jogo: a caixa na balança de ponteiro, o ponteiro em 5650 g e a linha vermelha do limite de 6 kg, sem nenhum peso a mais.', 'h:apontar-d/atencao', 'balança', 'apresentar o caso', 'aparecer', 'caixa-do-jogo'),
    F('c', 'Quantos gramas a caixa ainda pode receber?', 'conjunto', 'Nenhum peso entra na caixa.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'linha-do-limite', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 23 · a linha do tempo com um marco (jogo: aula_con_tempo)
 23: dict(
  objetivo='Separar um intervalo de tempo num marco: andar até o marco e descobrir quanto passa dele tirando esse pedaço do total.',
  clipes=[
   C('Até o marco e depois dele', [H, D], 'piscina-do-clube', {D: 'dede-natacao'},
     ['relogio-de-ponteiros', 'linha-do-tempo', 'bandeirinha-do-marco', 'chave-de-total', 'analogia-fita-cortada'],
     'a linha do tempo da aula de natação com a bandeirinha das quatro, enquanto quem assiste desenha a linha no ar', [
    F('w', 'A aula de natação do Dedé começa às três e quarenta da tarde e dura cinquenta minutos.', 'conjunto', 'Beira da piscina do clube; Dedé de roupão, com a touca na mão; o relógio da parede mostra 3h40. Helena à esquerda.', 'h:apresentar/curiosa d:repouso', 'piscina', 'situar', 'aparecer', 'cena'),
    F('e', 'Às quatro em ponto, o professor troca a música e começa a parte das brincadeiras na água.', 'detalhe', 'Uma linha do tempo de 3h40 até 4h30 aparece embaixo, com a marca das 4h destacada por uma bandeirinha.', '', 'relógio', 'apresentar o marco', 'aparecer', 'linha-do-tempo'),
    F('c', 'Quantos minutos da aula ficam depois das quatro?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:pensar', 'tudo', 'prever', alvo='linha-do-tempo', pausa=3),
    F('n', 'Primeiro ande até o marco, depois veja o que passa dele. Das três e quarenta até as quatro, são vinte minutos.', 'detalhe', 'O trecho de 3h40 até a bandeirinha das 4h acende, com 20 min em cima.', '', 'resto da linha', 'contar junto', 'trajeto', 'trecho-ate-o-marco'),
    F('n', 'A aula inteira tem cinquenta minutos. Se vinte ficaram antes das quatro, cinquenta menos vinte dá trinta minutos depois delas.', 'detalhe', 'Uma chave por cima da linha toda mostra 50 min; o trecho depois da bandeirinha acende com 30 min.', '', 'trecho aceso', 'contar junto', 'separar-juntar', 'trecho-depois'),
    F('p', 'Vinte antes do marco e trinta depois: juntos, dão os cinquenta da aula inteira.', 'detalhe', 'Os dois trechos pulsam juntos, 20 e 30, embaixo da chave de 50.', '', 'chave', 'nomear a ideia', 'contorno', 'dois-trechos'),
    F('e', 'É como uma fita cortada numa marca: o pedaço antes da marca e o pedaço depois dela, juntos, dão a fita inteira.', 'proximo', 'Desenho de 2 a 3 s: uma fita com uma marca de caneta; uma tesoura sem ponta corta na marca e os dois pedaços ficam lado a lado, com o comprimento todo em cima.', 'h:repouso/satisfeita', 'nada da cena principal', 'analogia', 'analogia', 'quadro-analogia', transicao='corte'),
    F('u', 'Com o dedo no ar, desenhe a linha da aula e mostre onde fica a marca das quatro.', 'conjunto', 'Volta à linha do tempo; a bandeirinha das 4h pulsa.', 'h:escuta/atencao d:apontar-d', 'tudo', 'passar a vez', 'contorno', 'bandeirinha', pausa=3, transicao='corte'),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('O total menos o pedaço até o marco', [H, D, B], 'auditorio-da-escola', {D: 'dede-escola', B: 'debinha-coral'},
     ['relogio-de-ponteiros', 'linha-do-tempo', 'balao-de-pensamento', 'conta-armada', 'cartao-do-plano', 'linha-do-tempo-do-jogo'],
     'a linha do tempo do jogo começando às 9h45, com a marca das 10h e os blocos apagados, e o cartão do plano ao lado', [
    F('w', 'O ensaio do coral da Debinha começa às seis e trinta e cinco da tarde e dura oitenta minutos. Às sete em ponto, o portão abre para as famílias.', 'conjunto', 'Auditório da escola; Debinha no palco com a camiseta do coral e Dedé na primeira fileira; o relógio ao lado do palco mostra 6h35. Helena à esquerda.', 'h:apresentar/curiosa b:repouso d:sentado', 'palco', 'situar', 'aparecer', 'cena'),
    F('c', 'Quantos minutos do ensaio passam das sete?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa b:pensar d:pensar', 'tudo', 'prever', alvo='relogio', pausa=3),
    F('t', 'O Dedé viu o trinta e cinco no relógio.', 'conjunto', 'Dedé olha o relógio ao lado do palco.', 'd:pensar', 'palco', 'situar o engano', 'nenhum', 'relogio'),
    V('d', 'Fácil: é só fazer oitenta menos trinta e cinco!', 'conjunto', 'Dedé fala, da primeira fileira; um balão de pensamento sobre ele com a conta 80 menos 35; nada mais se mexe.', 'b:repouso', 'palco', 'mostrar o engano', 'aparecer'),
    F('r', 'Mas o trinta e cinco diz onde o ponteiro está, e não quanto falta até as sete. Das seis e trinta e cinco até as sete, são vinte e cinco minutos.', 'detalhe', 'Na linha do tempo, o trecho de 6h35 até a marca das 7h acende com 25 min; o balão do Dedé fica cinza.', '', 'balão', 'explicar o engano', 'trajeto', 'trecho-ate-o-marco'),
    F('e', 'A Debinha andou pela linha e foi contando depois das sete até o fim do ensaio: cinquenta e cinco minutos. O Dedé refez a conta, oitenta menos vinte e cinco, e também chegou a cinquenta e cinco.', 'comparacao', 'Lado a lado: a linha da Debinha com o trecho depois das 7h aceso, 55 min, e a conta nova do Dedé, 80 menos 25 igual a 55.', '', 'trecho até o marco', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('p', 'Os dois jeitos funcionam: o que passa do marco é o total menos o pedaço até o marco.', 'medio', 'Helena volta ao quadro; Debinha comemora no palco e Dedé faz cara de descoberta.', 'h:apresentar/satisfeita b:comemorar d:surpresa', 'linha', 'nomear a ideia', 'nenhum', 'cena'),
    F('u', 'Agora é a sua vez. O plano tem dois passos: primeiro, até as dez horas; depois, o que passa das dez.', 'medio', 'Fusão para o palco do jogo da aula 23; o cartão do plano aparece à direita com duas linhas, acesas uma de cada vez: “Até as 10h”, “O que passa das 10h”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'O evento começa às nove e quarenta e cinco e dura noventa minutos.', 'conjunto', 'Visual do jogo: a linha do tempo começando às 9h45, com a marca das 10h e os blocos de tempo ainda apagados.', 'h:apontar-d/atencao', 'linha', 'apresentar o caso', 'aparecer', 'linha-do-jogo'),
    F('c', 'Em quantos minutos ele passa das dez?', 'conjunto', 'Nenhum bloco acende.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'linha-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 24 · o menor contorno (jogo: aula_con_retangulos)
 24: dict(
  objetivo='Listar todos os retângulos que dá para montar com uma quantidade de quadradinhos, medir o contorno de cada um e justificar qual é o menor.',
  clipes=[
   C('Olhar todas as escolhas', [H, D, Zp], 'sala-de-aula', {D: 'dede-escola'},
     ['foto-quadrada', 'mural-de-cortica', 'rolo-de-fita', 'tabela-de-escolhas', 'analogia-chave-perdida'],
     'o mural com as fotos ainda soltas na mesa, enquanto quem assiste mostra a forma com as mãos', [
    F('w', 'O Dedé vai pôr no mural da sala dezoito fotos quadradas, todas do mesmo tamanho, formando um retângulo. Depois, ele vai contornar o retângulo com uma fita.', 'conjunto', 'Sala de aula; Dedé de uniforme diante do mural de cortiça, com dezoito fotos quadradas soltas na mesa e um rolo de fita colorida. Helena à esquerda.', 'h:apresentar/curiosa d:repouso', 'mural', 'situar', 'aparecer', 'cena'),
    F('c', 'Que formato gasta menos fita?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:pensar', 'tudo', 'prever', alvo='fotos', pausa=3),
    Z('Eu ponho todas numa fila comprida e pronto!', 'conjunto', 'O Zappy aparece ao lado do mural, longe das fotos, e fala.', 'h:escuta/curiosa d:repouso', 'fotos', 'tentar o engano comum'),
    F('e', 'Dá para fazer assim, Zappy. Mas, para ter certeza de qual gasta menos, vamos listar todos os retângulos possíveis, mudando o número de linhas, uma de cada vez.', 'detalhe', 'Uma tabela vazia aparece ao lado, com as colunas linhas, colunas e contorno.', '', 'fotos', 'mostrar a estratégia', 'aparecer', 'tabela', ancora='Mas, para ter certeza de qual gasta menos, vamos listar todos os retângulos possíveis, mudando o número de linhas, uma de cada vez.'),
    F('n', 'Uma linha de dezoito. Duas linhas de nove. Três linhas de seis. Com quatro e com cinco linhas, as fotos não fecham um retângulo.', 'superior', 'As fotos se arrumam em cada formato, um de cada vez, e cada formato que fecha entra na tabela; com 4 e com 5 linhas sobram fotos penduradas e o formato fica tracejado.', '', 'tabela', 'listar', 'copiar', 'tabela'),
    F('n', 'Agora o contorno de cada um, somando os quatro lados: o comprido dá trinta e oito lados de foto, o de duas linhas dá vinte e dois, e o de três linhas dá dezoito.', 'detalhe', 'A fita percorre a borda de cada retângulo, um de cada vez, e a coluna do contorno se enche: 38, 22 e 18.', '', 'tabela', 'medir', 'trajeto', 'contornos'),
    F('p', 'O de três linhas gasta menos fita. E só dá para dizer que é o menor depois de olhar todas as escolhas.', 'detalhe', 'O 18 da coluna do contorno ganha contorno; as outras linhas da tabela ficam mais claras.', '', 'tabela', 'nomear a ideia', 'contorno', 'menor-contorno'),
    F('e', 'É como procurar uma chave perdida: você só pode dizer que ela não está em casa depois de olhar em todos os cômodos.', 'proximo', 'Desenho de 2 a 3 s: a planta de uma casa com quatro cômodos; cada cômodo ganha um visto, um de cada vez.', 'h:repouso/satisfeita', 'nada da cena principal', 'analogia', 'analogia', 'quadro-analogia', transicao='corte'),
    F('u', 'Com as mãos, mostre a forma do mural que gasta menos fita: comprida ou mais parecida com um quadrado?', 'conjunto', 'Volta ao mural vazio, com as fotos ainda soltas na mesa.', 'h:escuta/atencao d:repouso', 'tudo', 'passar a vez', alvo='mural', pausa=3, transicao='corte'),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Quando a lista termina', [H, D, B], 'varanda-com-vasos', {D: 'dede-casa', B: 'debinha-jardineira'},
     ['vasinho', 'prateleira', 'regador', 'tabela-de-escolhas', 'cartao-do-plano', 'quadradinho-do-jogo'],
     'os doze quadradinhos do jogo soltos e a tabela só com a linha de uma linha de doze, com o cartão do plano ao lado', [
    F('w', 'A Debinha quer arrumar quinze vasinhos iguais numa prateleira, em fileiras certinhas, formando um retângulo.', 'conjunto', 'Varanda; Debinha de jardineira com o regador e quinze vasinhos no chão; Dedé ao lado da prateleira. Helena à esquerda.', 'h:apresentar/curiosa b:repouso d:repouso', 'vasinhos', 'situar', 'aparecer', 'cena'),
    F('e', 'O Dedé foi arrumando do jeito que vinha na cabeça: achou cinco fileiras de três e depois uma fileira só de quinze.', 'conjunto', 'Dedé arruma os vasinhos em dois formatos, um depois do outro, sem ordem.', 'd:apontar-d b:repouso', 'vasinhos', 'mostrar a estratégia 1', 'mover', 'vasinhos'),
    V('d', 'Achei dois jeitos, então não tem mais nenhum!', 'conjunto', 'Dedé fala, de braços cruzados diante dos vasinhos; nada mais se mexe.', 'b:repouso', 'vasinhos', 'mostrar o limite da estratégia 1'),
    F('c', 'Será que faltou algum formato?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'prever', alvo='vasinhos', pausa=3),
    F('e', 'A Debinha fez uma lista em ordem, testando uma fileira, duas, três, quatro e cinco. Deu uma de quinze, três de cinco e cinco de três, e com duas e com quatro fileiras sobra vasinho.', 'detalhe', 'Uma tabela cresce linha a linha: 1, 2, 3, 4 e 5 fileiras; as de 2 e de 4 ficam riscadas, com vasinhos sobrando.', '', 'vasinhos', 'mostrar a estratégia 2', 'copiar', 'tabela-da-debinha'),
    F('p', 'E ela sabe quando parar: cinco fileiras de três é o mesmo retângulo que três fileiras de cinco, só que virado. Quando as fileiras passam do tamanho de cada fileira, os retângulos começam a se repetir virados.', 'superior', 'O retângulo de 5 por 3 gira e cai em cima do de 3 por 5: os dois são o mesmo.', '', 'tabela', 'nomear a ideia', 'troca-estado', 'retangulo-virado'),
    F('e', 'Com a lista completa, a Debinha pode medir o contorno de cada um e ter certeza de qual é o menor. A lista do Dedé podia ter esquecido um.', 'comparacao', 'Lado a lado: os dois formatos soltos do Dedé e a tabela completa da Debinha.', '', 'as duas listas', 'comparar estratégias', 'comparar', 'duas-listas'),
    F('u', 'Agora é a sua vez, com quadradinhos. O plano tem três passos: listar todos, medir o contorno e escolher o menor.', 'medio', 'Fusão para o palco do jogo da aula 24; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Listar todos”, “Medir o contorno”, “Escolher o menor”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'São doze quadradinhos, e o retângulo de uma linha de doze já está na lista.', 'conjunto', 'Visual do jogo: doze quadradinhos soltos e a tabela com só uma linha preenchida, 1 por 12.', 'h:apontar-d/atencao', 'quadradinhos', 'apresentar o caso', 'aparecer', 'quadradinhos-do-jogo'),
    F('c', 'Quais retângulos faltam, e qual deles tem o menor contorno?', 'conjunto', 'Nenhum retângulo novo entra na tabela.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'tabela-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 25 · triângulos dentro do polígono (jogo: aula_con_diagonais)
 25: dict(
  objetivo='Achar a soma dos ângulos de um polígono traçando as diagonais de um só canto e contando triângulos de cento e oitenta graus.',
  clipes=[
   C('Três cantos, meia volta', [H, B, Zp], 'mesa-de-artes', {B: 'debinha-escola'},
     ['triangulo-de-papel', 'transferidor-desenhado', 'arco-de-angulo', 'cartao-quadrado', 'analogia-meia-volta'],
     'o cartão quadrado cortado de canto a canto em dois triângulos, enquanto quem assiste pensa na soma dos quatro cantos', [
    F('w', 'A Debinha está fazendo um mosaico na aula de artes e recortou um triângulo de papel colorido.', 'conjunto', 'Mesa de artes; Debinha de uniforme segura um triângulo de papel laranja; na parede, o mosaico começado. Helena à esquerda.', 'h:apresentar/curiosa b:repouso', 'mesa', 'situar', 'aparecer', 'cena'),
    F('e', 'Cada canto do triângulo tem uma abertura, que a gente chama de ângulo. E o ângulo se mede em graus: uma volta inteira tem trezentos e sessenta graus, e meia volta tem cento e oitenta.', 'detalhe', 'Um ponteiro desenhado dá uma volta inteira, com 360° escrito, e depois meia volta, com 180°; em seguida, os três cantos do triângulo ganham arquinhos de três cores.', '', 'triângulo', 'apresentar a medida', 'contorno', 'angulos'),
    F('c', 'Os três cantos juntos dão mais ou menos que meia volta?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa b:pensar', 'tudo', 'prever', alvo='triangulo', pausa=3),
    F('e', 'A Debinha rasgou as três pontas do triângulo e juntou as três, uma do lado da outra, com as pontinhas no mesmo lugar.', 'detalhe', 'As três pontas, cada uma com o seu arquinho, se soltam do triângulo e deslizam até se encostar num ponto.', '', 'pontas', 'mostrar a experiência', 'separar-juntar', 'pontas'),
    F('p', 'Olha só: os três cantos formam uma linha reta, que é meia volta.', 'detalhe', 'As três pontas formam uma linha reta e um arco de meia volta com 180° aparece por cima.', '', 'linha reta', 'mostrar o resultado', 'troca-estado', 'meia-volta'),
    Z('E num triângulo bem comprido e fininho, também dá meia volta?', 'detalhe', 'O Zappy aparece no canto da mesa, longe da linha reta, segurando um triângulo de papel comprido, e fala.', '', 'linha reta', 'propor o caso de fronteira'),
    F('p', 'Boa pergunta, Zappy! Comprido ou pontudo, os três cantos de um triângulo juntos fazem meia volta, cento e oitenta graus, em qualquer triângulo.', 'detalhe', 'Um triângulo comprido e outro pontudo repetem a mesma junção, rapidinho; as pontas de cada um formam a mesma linha reta, com 180° por cima.', 'z:pensando', 'linha reta', 'nomear a ideia', 'troca-estado', 'meia-volta'),
    F('e', 'É como dar meia volta no lugar: você estava de frente e fica de costas, girando cento e oitenta graus.', 'proximo', 'Desenho de 2 a 3 s: uma seta no chão gira meia volta, de frente para trás.', 'h:repouso/satisfeita', 'nada da cena principal', 'analogia', 'analogia', 'quadro-analogia', transicao='corte'),
    F('c', 'E um cartão quadrado? A Debinha cortou o cartão com uma linha de um canto até o canto do outro lado. Quantos graus somam os quatro cantos do cartão?', 'conjunto', 'Volta à mesa: um cartão quadrado com uma linha de canto a canto, dividido em dois triângulos.', 'h:escuta/curiosa b:pensar', 'tudo', 'passar a vez', 'contorno', 'cartao', pausa=3, transicao='corte', ancora='Quantos graus somam os quatro cantos do cartão?'),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('De um canto só', [H, D, B], 'quintal-com-ladrilhos', {D: 'dede-casa', B: 'debinha-casa'},
     ['cartao-quadrado', 'ladrilho-de-seis-lados', 'diagonal', 'canto-amarelo', 'cartao-do-plano', 'poligono-do-jogo'],
     'o polígono de nove lados do jogo com o canto amarelo marcado, sem nenhuma diagonal, e o cartão do plano ao lado', [
    F('w', 'Lembra do cartão quadrado? A linha de canto a canto fez dois triângulos, então os cantos somam duas vezes cento e oitenta: trezentos e sessenta graus.', 'conjunto', 'Quintal; o cartão dividido em dois triângulos, cada um com 180° dentro, sobre um banquinho; Debinha e Dedé ao lado. Helena à esquerda.', 'h:apresentar/satisfeita b:repouso d:repouso', 'cartão', 'retomar', 'aparecer', 'cena'),
    F('e', 'Agora o Dedé achou um ladrilho de seis lados e quer saber quanto somam os ângulos dele.', 'conjunto', 'Dedé mostra um ladrilho de seis lados.', 'd:apontar-d b:pensar', 'quintal', 'situar', 'aparecer', 'ladrilho'),
    F('e', 'Ele traçou linhas de todos os cantos para todos os cantos, e o ladrilho virou uma estrela cheia de pedacinhos, impossível de contar.', 'detalhe', 'O ladrilho se enche de linhas cruzadas, com muitos pedacinhos pequenos.', '', 'ladrilho', 'mostrar a estratégia 1', 'aparecer', 'ladrilho-do-dede'),
    F('e', 'A Debinha escolheu um canto só e traçou dali as diagonais, que são as linhas até os cantos que não são vizinhos. Saíram triângulos certinhos, sem nenhum cruzar o outro.', 'comparacao', 'Ao lado do ladrilho cheio de linhas, outro ladrilho igual: de um canto amarelo saem as diagonais, uma de cada vez, e aparecem triângulos de cores diferentes.', '', 'ladrilho do Dedé', 'mostrar a estratégia 2', 'trajeto', 'ladrilho-da-debinha'),
    F('c', 'Quantos triângulos apareceram no ladrilho da Debinha, e quanto somam os ângulos dele?', 'comparacao', 'Os triângulos coloridos parados, sem nenhum número.', '', 'tudo', 'prever', alvo='ladrilho-da-debinha', pausa=3),
    F('p', 'Quatro triângulos de cento e oitenta graus: setecentos e vinte graus. De um canto só, as diagonais dividem o polígono em triângulos, e cada triângulo vale meia volta.', 'detalhe', 'Cada triângulo acende com 180°, um de cada vez; embaixo, 720° grande.', '', 'ladrilho', 'nomear a ideia', 'contar', 'triangulos'),
    F('u', 'Agora é a sua vez. O plano tem três passos: as diagonais de um canto, contar os triângulos e cento e oitenta para cada um.', 'medio', 'Fusão para o palco do jogo da aula 25; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Diagonais de um canto”, “Contar triângulos”, “180 cada”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'O polígono tem nove lados, e o canto amarelo já está marcado.', 'conjunto', 'Visual do jogo: o polígono de 9 lados com um canto amarelo, sem nenhuma diagonal.', 'h:apontar-d/atencao', 'polígono', 'apresentar o caso', 'aparecer', 'poligono-do-jogo'),
    F('c', 'Quanto somam os ângulos dele?', 'conjunto', 'Nenhuma diagonal aparece.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'poligono-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),
}
