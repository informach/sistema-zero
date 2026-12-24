"""Explorador, módulos 4 e 5: aulas 13 a 18 (pior caso, códigos, sobra, unidades, tempo, a melhor escolha)."""
from . import C, F, V, X, Z, Zp

H, D, B = 'helena', 'dede-crianca', 'debinha-crianca'

AULAS = {
 # ───────────── Aula 13 · pior caso (jogo: aula_exp_caixas)
 13: dict(
  objetivo='Pensar no caso mais azarado para ter certeza: espalhar o máximo antes de repetir.',
  clipes=[
   C('Mais bolas do que caixas', [H, D], 'quarto-do-dede', {D: 'dede-casa'},
     ['caixa-de-brinquedo', 'bola', 'analogia-sofa'],
     'três caixas com uma bola cada e a quarta bola esperando, enquanto quem assiste mostra nos dedos', [
    F('w', 'O Dedé vai guardar quatro bolas em três caixas.', 'conjunto', 'Quarto do Dedé; três caixas abertas em fila e quatro bolas no chão. Helena à esquerda.', 'h:apresentar/curiosa d:repouso', 'caixas', 'situar', 'aparecer', 'cena'),
    F('c', 'Será que ele consegue guardar sem pôr duas bolas na mesma caixa?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:pensar', 'tudo', 'prever', alvo='cena', pausa=3),
    F('n', 'Vamos tentar espalhar o máximo: uma bola nesta caixa, uma nesta e uma nesta.', 'detalhe', 'Uma bola vai para cada caixa, uma de cada vez, com a origem marcada.', '', 'caixas cheias', 'espalhar', 'mover', 'bolas'),
    F('e', 'Agora sobrou a quarta bola, e não tem mais caixa vazia.', 'detalhe', 'A quarta bola pulsa fora das caixas.', '', 'caixas', 'mostrar o limite', 'contorno', 'quarta-bola'),
    F('p', 'Então alguma caixa vai ficar com duas. Não tem como fugir.', 'detalhe', 'A quarta bola entra numa caixa qualquer, que ganha contorno.', '', 'tudo', 'mostrar o resultado', 'mover', 'quarta-bola'),
    F('e', 'É como quatro amigos querendo sentar num sofá de três lugares: alguém vai dividir o lugar.', 'proximo', 'Desenho de 2 a 3 s: quatro amigos e um sofá de três lugares, dois deles apertados num lugar.', 'h:repouso/satisfeita', 'nada da cena principal', 'analogia', 'analogia', 'quadro-analogia', transicao='corte'),
    F('u', 'Mostre com os dedos: três caixas, e uma bola a mais.', 'conjunto', 'Volta ao quarto; as caixas paradas.', 'h:escuta/atencao d:contar-dedos', 'tudo', 'passar a vez', alvo='cena', pausa=3, junto='contar-dedos', transicao='corte'),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('O caso mais azarado', [H, B], 'quarto-escuro', {B: 'debinha-pijama'},
     ['gaveta-de-meias', 'meia-azul', 'meia-branca', 'caixas-do-jogo', 'peca-do-jogo'],
     'as cinco caixas vazias do jogo e as seis peças fora delas, sem nenhuma guardada', [
    F('t', 'Quando tem mais bolas do que caixas, alguma caixa fica com duas.', 'medio', 'O desenho da ideia da parte 1, pequeno, ao lado da Helena.', 'h:apresentar/satisfeita', 'fundo', 'retomar a parte 1', 'aparecer', 'ideia-da-parte-1'),
    F('w', 'A luz do quarto da Debinha apagou, e ela precisa pegar meias na gaveta sem enxergar. Na gaveta tem meias azuis e meias brancas, todas misturadas.', 'conjunto', 'Quarto à noite, em tons azulados sem escurecer o conteúdo; Debinha de pijama diante da gaveta aberta. Helena à esquerda, iluminada.', 'h:apresentar/curiosa b:repouso', 'gaveta', 'situar', 'aparecer', 'cena'),
    F('c', 'Quantas meias ela precisa tirar para ter certeza de pegar duas da mesma cor?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa b:pensar', 'tudo', 'prever', alvo='cena', pausa=3),
    F('e', 'Para ter certeza, pense no caso mais azarado.', 'detalhe', 'Um ponto de interrogação desenhado sobre a gaveta.', '', 'gaveta', 'como pensar', 'aparecer', 'gaveta'),
    F('n', 'A primeira meia sai azul. A segunda sai branca: ainda não tem par.', 'detalhe', 'Uma meia azul e depois uma branca saem da gaveta, lado a lado.', '', 'gaveta', 'mostrar o pior caso', 'mover', 'meias'),
    F('p', 'A terceira, seja azul ou branca, combina com uma delas. Com três meias, o par está garantido.', 'detalhe', 'A terceira meia sai e as duas opções aparecem lado a lado, cada uma formando par.', '', 'tudo', 'mostrar o resultado', 'comparar', 'meias'),
    F('e', 'Para ter certeza, pense no pior caso: espalhar o máximo antes de repetir.', 'medio', 'A Debinha comemora com o par na mão.', 'h:apresentar/satisfeita b:comemorar', 'meias', 'nomear a ideia', 'nenhum', 'cena'),
    F('u', 'Agora é a sua vez. São seis peças e cinco caixas. Tente não deixar duas peças na mesma caixa.', 'medio', 'Fusão para o palco do jogo da aula 13: cinco caixas vazias e seis peças fora delas.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('c', 'Será que dá?', 'conjunto', 'Nenhuma peça entra nas caixas.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'caixas', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
   C('Olho no engano: deu certo não é certeza', [H, D], 'quarto-escuro', {D: 'dede-pijama'},
     ['gaveta-de-meias', 'meia-azul', 'meia-branca'],
     'as duas jogadas lado a lado, uma com par e outra sem, enquanto quem assiste explica', [
    F('w', 'Agora é o Dedé que tira meias da mesma gaveta, no escuro.', 'conjunto', 'O mesmo quarto à noite; Dedé de pijama diante da gaveta. Helena à esquerda, iluminada.', 'h:apresentar/curiosa d:repouso', 'gaveta', 'situar', 'aparecer', 'cena'),
    F('t', 'Ele tirou duas, e as duas saíram azuis.', 'detalhe', 'Duas meias azuis saem da gaveta.', '', 'gaveta', 'mostrar a jogada', 'mover', 'meias'),
    V('d', 'Duas meias já garantem um par!', 'conjunto', 'Dedé fala, erguendo as duas meias azuis; nada mais se mexe.', '', 'gaveta', 'mostrar o engano'),
    F('c', 'Duas meias garantem?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:pensar', 'tudo', 'prever', alvo='cena', pausa=3),
    F('r', 'Dessa vez deu certo, mas não é certeza. Se a segunda saísse branca, ainda não teria par.', 'comparacao', 'Lado a lado, na mesma escala: a jogada do Dedé com duas azuis e outra jogada possível com uma azul e uma branca.', '', 'as duas jogadas', 'explicar o engano', 'comparar', 'jogadas'),
    F('e', 'Ter certeza é dar certo até no caso mais azarado.', 'medio', 'O Dedé faz cara de descoberta.', 'h:apresentar/satisfeita d:surpresa', 'jogadas', 'nomear a ideia', 'nenhum', 'cena'),
    F('u', 'Explique com as suas palavras a diferença entre pode dar certo e com certeza dá certo.', 'comparacao', 'As duas jogadas paradas.', 'h:escuta/atencao', 'tudo', 'passar a vez', alvo='jogadas', pausa=3),
    X('u', 'Quando terminar, clique em Concluir aula.'),
   ]),
  ]),

 # ───────────── Aula 14 · códigos (jogo: aula_exp_codigo)
 14: dict(
  objetivo='Descobrir o número de cada símbolo começando pela pista mais simples e conferindo nas outras.',
  clipes=[
   C('Um desenho, um número', [H, D], 'quarto-do-dede', {D: 'dede-detetive'},
     ['bilhete-secreto', 'simbolo-coracao', 'numeral-grande', 'analogia-apelido'],
     'o bilhete com os dois corações valendo 4 cada, enquanto quem assiste mostra nos dedos', [
    F('w', 'O Dedé achou um bilhete secreto. Nele, cada desenho esconde um número.', 'conjunto', 'Dedé com lupa e um bilhete na mão, no quarto. Helena à esquerda.', 'h:apresentar/curiosa d:repouso', 'bilhete', 'situar', 'aparecer', 'cena'),
    F('e', 'O bilhete diz: coração, mais coração, mais dois, dá dez.', 'detalhe', 'O bilhete em close: dois corações, o número 2 e o 10, com bolinhas desenhadas embaixo de cada parte.', '', 'bilhete', 'apresentar a pista', 'aparecer', 'pista'),
    F('c', 'Quanto vale um coração?', 'detalhe', 'Nada se mexe.', 'd:pensar', 'tudo', 'prever', alvo='pista', pausa=3),
    F('e', 'Primeiro eu tiro o dois dos dois lados. Sobra: coração mais coração dá oito.', 'detalhe', 'O 2 e duas bolinhas do 10 somem juntos; fica 8 do outro lado.', '', 'corações', 'tirar o que se conhece', 'mover', 'dois'),
    F('n', 'Dois corações iguais que dão oito: quatro e quatro.', 'detalhe', 'As oito bolinhas se separam em dois grupos de quatro, um embaixo de cada coração.', '', 'bilhete', 'repartir', 'separar-juntar', 'coracoes'),
    F('p', 'O coração vale quatro, e vale quatro em qualquer lugar do bilhete.', 'detalhe', 'Um 4 aparece dentro de cada coração.', '', 'tudo', 'mostrar o resultado', 'aparecer', 'coracoes'),
    F('e', 'É como um apelido: o desenho é o apelido de um número, e o apelido não muda no meio da conversa.', 'proximo', 'Desenho de 2 a 3 s: um coração com um crachá escrito 4.', 'h:repouso/satisfeita', 'nada da cena principal', 'analogia', 'analogia', 'quadro-analogia', transicao='corte'),
    F('u', 'Mostre nos dedos quanto vale um coração.', 'detalhe', 'Volta ao bilhete; os corações pulsam.', 'h:escuta/atencao', 'tudo', 'passar a vez', 'contorno', 'coracoes', pausa=3, junto='contar-dedos', transicao='corte'),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Comece pela pista mais simples', [H, B], 'quarto-da-debinha', {B: 'debinha-detetive'},
     ['bilhete-secreto', 'simbolo-sol', 'simbolo-nuvem', 'numeral-grande', 'balanca-do-jogo', 'cubinho'],
     'a balança do jogo reta, com as duas peças iguais e os seis cubinhos de um lado e dezesseis do outro, nada retirado', [
    F('t', 'Num código, o mesmo desenho vale sempre o mesmo número.', 'medio', 'O desenho da ideia da parte 1, pequeno, ao lado da Helena.', 'h:apresentar/satisfeita', 'fundo', 'retomar a parte 1', 'aparecer', 'ideia-da-parte-1'),
    F('w', 'A Debinha recebeu outro código, com duas pistas.', 'conjunto', 'Debinha no quarto com um bilhete de duas linhas. Helena à esquerda.', 'h:apresentar/curiosa b:repouso', 'bilhete', 'situar', 'aparecer', 'cena'),
    V('b', 'Oba, mais um código para eu descobrir!', 'conjunto', 'Debinha fala, segurando o bilhete com as duas mãos; nada mais se mexe.', 'h:escuta/satisfeita', 'bilhete', 'mostrar a vontade dela'),
    F('e', 'Primeira pista: sol mais sol dá oito. Segunda pista: sol mais nuvem dá sete.', 'detalhe', 'As duas pistas aparecem no bilhete, uma de cada vez.', '', 'bilhete', 'apresentar as pistas', 'aparecer', 'pistas'),
    F('c', 'Por qual pista dá para começar?', 'detalhe', 'Nada se mexe.', 'b:pensar', 'tudo', 'prever', alvo='pistas', pausa=3),
    F('e', 'Pela que só tem um tipo de desenho. Dois sóis iguais dão oito, então o sol vale quatro.', 'detalhe', 'A primeira pista ganha contorno; um 4 aparece em cada sol.', '', 'segunda pista', 'escolher por onde começar', 'contorno', 'pista-1'),
    F('n', 'Agora a segunda pista: o sol vale quatro. Quatro mais quanto dá sete? Cinco, seis, sete: a nuvem vale três.', 'detalhe', 'O 4 do sol desce para a segunda pista; três bolinhas aparecem embaixo da nuvem, uma a cada número.', '', 'primeira pista', 'usar o que descobriu', 'contar', 'pista-2'),
    F('p', 'O sol vale quatro e a nuvem vale três, nas duas pistas.', 'detalhe', 'As duas pistas com os números dentro dos desenhos.', 'b:comemorar', 'tudo', 'mostrar o resultado', 'nenhum', 'pistas'),
    F('e', 'Comece pela pista mais simples e leve o que descobriu para as outras.', 'medio', 'O bilhete parado.', 'h:apresentar/satisfeita', 'bilhete', 'nomear a ideia', 'nenhum', 'cena'),
    F('u', 'Agora é a sua vez, numa balança. As duas peças são iguais, e com mais seis cubinhos elas pesam o mesmo que dezesseis cubinhos.', 'medio', 'Fusão para o palco do jogo da aula 14: a balança com duas peças iguais e seis cubinhos de um lado e dezesseis do outro.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('c', 'Quanto vale cada peça?', 'conjunto', 'Nenhum cubinho sai da balança.', 'h:escuta/curiosa', 'tudo', 'passar a vez', alvo='balanca', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 15 · grupos iguais e a sobra (jogo: aula_exp_guardar)
 15: dict(
  objetivo='Encher grupos iguais e decidir o que fazer com a sobra pelo que a pergunta pede.',
  clipes=[
   C('A sobra também precisa de lugar', [H, D, Zp], 'sala-tapete', {D: 'dede-casa'},
     ['carrinho-de-brinquedo', 'garagem-de-quatro-vagas', 'numeral-grande', 'analogia-carros-do-passeio'],
     'as três garagens, duas cheias e uma com dois carrinhos, enquanto quem assiste mostra nos dedos', [
    F('w', 'O Dedé quer guardar dez carrinhos em garagens de brinquedo, e em cada garagem cabem quatro.', 'conjunto', 'Dedé no tapete com dez carrinhos e garagens de quatro vagas. Helena à esquerda.', 'h:apresentar/curiosa d:sentado', 'carrinhos', 'situar', 'aparecer', 'cena'),
    F('c', 'Quantas garagens ele precisa para guardar todos?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:pensar', 'tudo', 'prever', alvo='cena', pausa=3),
    F('n', 'Uma garagem cheia guarda quatro. Duas guardam oito.', 'detalhe', 'Duas garagens se enchem, quatro carrinhos de cada vez; o 4 e o 8 aparecem.', '', 'carrinhos de fora', 'contar junto', 'contar', 'garagens'),
    Z('Então duas garagens bastam, né?', 'detalhe', 'O Zappy aparece no canto do tapete, longe das garagens e dos carrinhos de fora, e fala.', '', 'garagens', 'tentar o engano comum'),
    F('e', 'Olha só, Zappy: sobraram dois carrinhos. Eles também precisam ficar guardados.', 'detalhe', 'Os dois carrinhos que sobraram pulsam fora das garagens.', 'z:pensando', 'garagens cheias', 'mostrar a sobra', 'contorno', 'sobra'),
    F('p', 'Então são três garagens: duas cheias e uma com dois carrinhos.', 'detalhe', 'Os dois carrinhos entram numa terceira garagem.', '', 'tudo', 'mostrar o resultado', 'mover', 'sobra'),
    F('e', 'É como um passeio de carro: se sobra uma pessoa, precisa de mais um carro, mesmo que ele vá meio vazio.', 'proximo', 'Desenho de 2 a 3 s: dois carros cheios e um terceiro com uma pessoa só.', 'h:repouso/satisfeita', 'nada da cena principal', 'analogia', 'analogia', 'quadro-analogia', transicao='corte'),
    F('u', 'Mostre nos dedos quantas garagens o Dedé usou.', 'conjunto', 'Volta ao tapete; as três garagens paradas.', 'h:escuta/atencao d:contar-dedos', 'tudo', 'passar a vez', alvo='garagens', pausa=3, junto='contar-dedos', transicao='corte'),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('A pergunta decide a sobra', [H, B], 'sala-mesa', {B: 'debinha-casa'},
     ['adesivo', 'envelope', 'numeral-grande', 'caixas-do-jogo', 'peca-do-jogo'],
     'as caixas vazias do jogo e as trinta e uma peças fora delas, nenhuma guardada', [
    F('t', 'Para guardar todos os carrinhos, a sobra ganhou uma garagem.', 'medio', 'O desenho da ideia da parte 1, pequeno, ao lado da Helena.', 'h:apresentar/satisfeita', 'fundo', 'retomar a parte 1', 'aparecer', 'ideia-da-parte-1'),
    F('w', 'A Debinha tem dez adesivos e quer dar quatro para cada amiga, num envelope.', 'conjunto', 'Debinha à mesa com dez adesivos e envelopes. Helena à esquerda.', 'h:apresentar/curiosa b:sentado', 'adesivos', 'situar', 'aparecer', 'cena'),
    F('c', 'Quantas amigas ganham um envelope com quatro?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa b:pensar', 'tudo', 'prever', alvo='cena', pausa=3),
    F('n', 'Um envelope com quatro, outro com quatro: oito adesivos. Sobram dois.', 'detalhe', 'Dois envelopes se enchem, quatro adesivos de cada vez; os dois que sobram ficam na mesa.', '', 'adesivos de fora', 'contar junto', 'contar', 'envelopes'),
    F('e', 'Dois adesivos não completam um envelope de quatro. Por isso, duas amigas ganham envelope, e os dois que sobraram ficam com a Debinha.', 'detalhe', 'Os dois que sobraram vão para perto da Debinha.', '', 'envelopes', 'mostrar o resultado', 'mover', 'sobra'),
    F('e', 'Com os carrinhos, a sobra pediu mais uma garagem. Com os adesivos, a sobra não forma outro envelope. Quem decide é a pergunta.', 'comparacao', 'Lado a lado, na mesma escala: as três garagens do Dedé e os dois envelopes da Debinha com a sobra fora.', '', 'as duas situações', 'nomear a ideia', 'comparar', 'duas-situacoes'),
    F('u', 'Agora é a sua vez. São trinta e uma peças, e cabem cinco em cada caixa.', 'medio', 'Fusão para o palco do jogo da aula 15: as caixas vazias e as peças.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('c', 'Quantas caixas você precisa para guardar todas?', 'conjunto', 'Nenhuma caixa se enche.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'caixas', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 16 · quilos e gramas (jogo: aula_exp_unidade)
 16: dict(
  objetivo='Trocar quilos por gramas antes de comparar e completar o que falta até o limite.',
  clipes=[
   C('Um quilo são mil gramas', [H, D], 'feira', {D: 'dede-feira'},
     ['pacote-de-feijao', 'pacote-de-arroz', 'etiqueta-de-peso', 'balanca-de-ponteiro', 'analogia-real-e-centavos'],
     'os dois pacotes na balança, com o 1000 e o 800 lado a lado, enquanto quem assiste repete em voz alta', [
    F('w', 'Na feira, o Dedé quer saber qual pacote pesa mais: o de feijão, que tem um quilo, ou o de arroz, que tem oitocentos gramas.', 'conjunto', 'Banca da feira; Dedé segura um pacote em cada mão, com etiquetas grandes: 1 kg e 800 g. Helena à esquerda.', 'h:apresentar/curiosa d:repouso', 'pacotes', 'situar', 'aparecer', 'cena'),
    F('c', 'Qual pacote pesa mais?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:pensar', 'tudo', 'prever', alvo='cena', pausa=3),
    V('d', 'O arroz, porque oitocentos é muito mais que um!', 'conjunto', 'Dedé fala, erguendo o pacote de arroz; nada mais se mexe.', '', 'pacotes', 'dar a opinião que a cena confere'),
    F('t', 'Cuidado: quilo e grama são unidades diferentes.', 'detalhe', 'As etiquetas lado a lado; o kg e o g ganham contorno.', '', 'números', 'apontar a armadilha', 'contorno', 'unidades'),
    F('e', 'Um quilo são mil gramas.', 'detalhe', 'A etiqueta de 1 kg vira 1000 g.', '', 'etiqueta do arroz', 'trocar a unidade', 'troca-estado', 'etiqueta-feijao'),
    F('p', 'Agora dá para comparar: mil gramas é mais que oitocentos. O feijão pesa mais.', 'comparacao', 'Os dois pacotes numa balança de ponteiro, um de cada vez, na mesma escala.', '', 'tudo', 'mostrar o resultado', 'comparar', 'pacotes'),
    F('e', 'É como um real e cem centavos: um número pequeno numa unidade grande pode valer muito.', 'proximo', 'Desenho de 2 a 3 s: uma moeda de um real e cem moedinhas de um centavo, com um sinal de igual.', 'h:repouso/satisfeita', 'nada da cena principal', 'analogia', 'analogia', 'quadro-analogia', transicao='corte'),
    F('u', 'Diga em voz alta: um quilo, mil gramas.', 'conjunto', 'Volta à feira; os pacotes parados.', 'h:escuta/atencao d:comemorar', 'tudo', 'passar a vez', alvo='cena', pausa=3, junto='comemorar', transicao='corte'),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Quanto ainda cabe', [H, B, Zp], 'praca', {B: 'debinha-jardineira'},
     ['bicicleta-com-cesta', 'fruta', 'balanca-de-ponteiro', 'barra-de-cem', 'caixa-do-jogo'],
     'a caixa do jogo com a linha vermelha do limite e o ponteiro parado antes dela, nenhum peso posto', [
    F('t', 'Um quilo são mil gramas.', 'medio', 'O desenho da ideia da parte 1, pequeno, ao lado da Helena.', 'h:apresentar/satisfeita', 'fundo', 'retomar a parte 1', 'aparecer', 'ideia-da-parte-1'),
    F('w', 'A cestinha da bicicleta da Debinha aguenta um quilo, e ela já pôs seiscentos gramas de frutas.', 'conjunto', 'Debinha ao lado da bicicleta parada, com frutas na cestinha. Helena à esquerda.', 'h:apresentar/curiosa b:repouso', 'cestinha', 'situar', 'aparecer', 'cena'),
    F('c', 'Quantos gramas ainda cabem na cestinha?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa b:pensar', 'tudo', 'prever', alvo='cena', pausa=3),
    Z('Como tira seiscentos gramas de um quilo só?', 'conjunto', 'O Zappy aparece na beira da cestinha, longe das frutas, e fala.', '', 'cestinha', 'fazer a pergunta de quem assiste'),
    F('e', 'Boa pergunta, Zappy! Primeiro, a mesma unidade: um quilo são mil gramas.', 'detalhe', 'A etiqueta da cestinha passa de 1 kg para 1000 g.', '', 'cestinha', 'trocar a unidade', 'troca-estado', 'etiqueta'),
    F('n', 'Agora, do seiscentos até o mil, de cem em cem: setecentos, oitocentos, novecentos, mil. Quatro de cem.', 'detalhe', 'Uma barra de 1000 dividida em pedaços de 100; seis pedaços já cheios; os quatro que faltam acendem na contagem.', '', 'pedaços cheios', 'completar', 'barra', 'barra-de-mil'),
    F('p', 'Cabem mais quatrocentos gramas.', 'detalhe', 'O 400 aparece sobre os quatro pedaços.', 'b:comemorar', 'tudo', 'mostrar o resultado', 'aparecer', 'resposta'),
    F('e', 'Troque tudo para gramas e complete o que falta até o limite.', 'medio', 'A barra parada.', 'h:apresentar/satisfeita', 'barra', 'nomear a ideia', 'nenhum', 'cena'),
    F('u', 'Agora é a sua vez. A caixa aguenta seis quilos e já tem cinco mil seiscentos e cinquenta gramas.', 'medio', 'Fusão para o palco do jogo da aula 16: a caixa na balança, com a linha vermelha do limite.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('c', 'Primeiro: seis quilos são quantos gramas?', 'conjunto', 'Nenhum peso entra na caixa.', 'h:escuta/curiosa', 'tudo', 'passar a vez', alvo='caixa', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 17 · relógio e calendário (jogo: aula_exp_tempo)
 17: dict(
  objetivo='Andar até a hora cheia para medir um intervalo e contar os dias sem contar o dia de partida.',
  clipes=[
   C('Até a hora cheia, e depois o resto', [H, D], 'sala-tapete', {D: 'dede-casa'},
     ['relogio-de-ponteiros', 'linha-do-tempo', 'bloco-de-quinze-minutos', 'televisao'],
     'a linha do tempo com os dois blocos de quinze minutos, um antes e um depois das três, enquanto quem assiste faz o gesto', [
    F('w', 'O desenho animado favorito do Dedé começa às duas e quarenta e cinco e dura meia hora.', 'conjunto', 'Dedé sentado no tapete diante da televisão; um relógio de ponteiros na parede marca 2h45. Helena à esquerda.', 'h:apresentar/curiosa d:sentado', 'relógio', 'situar', 'aparecer', 'cena'),
    F('c', 'Quanto tempo do desenho passa depois das três horas?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:pensar', 'tudo', 'prever', alvo='cena', pausa=3),
    F('e', 'Vamos pôr numa linha. Primeiro eu ando até a hora cheia: das duas e quarenta e cinco até as três faltam quinze minutos.', 'detalhe', 'Uma linha do tempo aparece com a marca das 3h; um bloco de 15 minutos vai de 2h45 até 3h.', '', 'marca das 3h', 'andar até a hora cheia', 'barra', 'linha-do-tempo'),
    F('n', 'Meia hora são trinta minutos. Quinze já foram antes das três, então sobram quinze depois.', 'detalhe', 'Um segundo bloco de 15 minutos aparece depois da marca das 3h.', '', 'primeiro bloco', 'contar o resto', 'barra', 'segundo-bloco'),
    F('p', 'Quinze minutos do desenho passam depois das três.', 'detalhe', 'O segundo bloco ganha contorno.', '', 'tudo', 'mostrar o resultado', 'contorno', 'segundo-bloco'),
    F('e', 'Para medir um tempo que passa da hora cheia, ande até ela e depois conte o resto.', 'conjunto', 'Volta ao tapete; o relógio marca 3h15 e o desenho termina.', 'h:apresentar/satisfeita d:comemorar', 'relógio', 'nomear a ideia', 'troca-estado', 'relogio', transicao='corte'),
    F('u', 'Faça no ar, com o dedo, a volta de quinze minutos do ponteiro grande: um quarto do relógio.', 'detalhe', 'O relógio desenhado com um quarto da volta destacado.', 'h:escuta/atencao', 'tudo', 'passar a vez', 'contorno', 'quarto-de-volta', pausa=3, junto='apontar-d'),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('A casa de partida não conta', [H, B], 'quarto-da-debinha', {B: 'debinha-casa'},
     ['calendario-de-parede', 'pino', 'arco-de-salto', 'linha-do-tempo-do-jogo'],
     'a linha do tempo do jogo com o começo às 9h45 e a marca das 10h, sem nenhum bloco andado', [
    F('t', 'Para medir um tempo, a gente anda até a hora cheia e depois conta o resto.', 'medio', 'O desenho da ideia da parte 1, pequeno, ao lado da Helena.', 'h:apresentar/satisfeita', 'fundo', 'retomar a parte 1', 'aparecer', 'ideia-da-parte-1'),
    F('w', 'A Debinha está contando os dias para o aniversário dela.', 'conjunto', 'Debinha diante do calendário de parede. Helena à esquerda.', 'h:apresentar/curiosa b:repouso', 'calendário', 'situar', 'aparecer', 'cena'),
    V('b', 'Oba, o meu aniversário está chegando!', 'conjunto', 'Debinha fala, sorrindo para o calendário; nada mais se mexe.', 'h:escuta/satisfeita', 'calendário', 'mostrar o que ela sente'),
    F('e', 'Hoje é dia cinco, e o aniversário é no dia oito.', 'conjunto', 'No calendário, o dia 5 fica marcado e o dia 8 ganha um bolo desenhado.', 'b:apontar-d', 'calendário', 'apresentar os dias', 'aparecer', 'calendario'),
    F('c', 'Quantos dias faltam?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa b:pensar', 'tudo', 'prever', alvo='cena', pausa=3),
    F('n', 'Vamos andar uma casa por dia: seis, sete, oito. Três movimentos.', 'detalhe', 'Um pino sai do dia 5 e pula para o 6, o 7 e o 8; cada pulo ganha um arco com o numeral.', '', 'dias já andados', 'contar junto', 'trajeto', 'pino'),
    F('e', 'A casa de hoje não conta, porque a Debinha já está nela. É como no jogo de tabuleiro: a casa onde o pino está não é um movimento.', 'detalhe', 'O dia 5 fica cinza.', '', 'arcos', 'nomear a ideia', 'troca-estado', 'dia-5'),
    F('p', 'Faltam três dias para o aniversário!', 'conjunto', 'A Debinha comemora diante do calendário.', 'h:apresentar/satisfeita b:comemorar', 'calendário', 'mostrar o resultado', 'nenhum', 'cena'),
    F('u', 'Agora é a sua vez, com um relógio. O evento começa às nove e quarenta e cinco e dura noventa minutos.', 'medio', 'Fusão para o palco do jogo da aula 17: a linha do tempo começando às 9h45, com a marca das 10h.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('c', 'Quanto tempo do evento passa depois das dez?', 'conjunto', 'Nenhum bloco de 15 minutos andado.', 'h:escuta/curiosa', 'tudo', 'passar a vez', alvo='linha-do-tempo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 18 · a melhor escolha (jogo: aula_exp_retangulos)
 18: dict(
  objetivo='Testar todas as escolhas, guardar cada uma e só então dizer qual é a melhor.',
  clipes=[
   C('Testar todas antes de escolher', [H, B], 'quintal', {B: 'debinha-jardineira'},
     ['placa-de-grama', 'cercadinho', 'coelho', 'tabela-de-escolhas', 'numeral-grande'],
     'os dois cercadinhos lado a lado com 14 e 10, enquanto quem assiste desenha o contorno no ar', [
    F('w', 'A Debinha vai montar um cercadinho para o coelho com seis placas quadradas de grama.', 'conjunto', 'Quintal; Debinha com seis placas de grama e um coelho ao lado. Helena à esquerda.', 'h:apresentar/curiosa b:repouso', 'placas', 'situar', 'aparecer', 'cena'),
    F('e', 'Ela quer gastar o mínimo de cerca em volta.', 'conjunto', 'Um rolo de cerca aparece ao lado da Debinha.', 'b:pensar', 'placas', 'apresentar o objetivo', 'aparecer', 'cerca'),
    F('c', 'Que formato de cercadinho usa menos cerca?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa b:pensar', 'tudo', 'prever', alvo='cena', pausa=3),
    F('e', 'Eu testo todas as formas de juntar as seis placas num retângulo: uma fila de seis, ou duas filas de três.', 'superior', 'Vista de cima: os dois retângulos de grama aparecem, um de cada vez, e vão para uma tabela.', '', 'placas', 'testar todas', 'copiar', 'retangulos'),
    F('n', 'Agora conto a cerca em volta de cada um. A fila de seis precisa de catorze pedaços. As duas filas de três precisam de dez. Essa volta inteira se chama contorno.', 'superior', 'O contorno de cada retângulo acende pedaço por pedaço; o 14 e o 10 ficam ao lado de cada um.', '', 'retângulos', 'contar junto', 'contar', 'contornos'),
    F('p', 'Testei todas, então posso dizer: duas filas de três é o que gasta menos cerca.', 'comparacao', 'Os dois cercadinhos lado a lado, na mesma escala, com 14 e 10.', '', 'tudo', 'mostrar o resultado', 'comparar', 'retangulos'),
    F('u', 'Desenhe no ar o contorno do cercadinho de duas filas de três.', 'conjunto', 'Volta ao quintal; o coelho dentro do cercadinho.', 'h:escuta/atencao b:comemorar', 'tudo', 'passar a vez', alvo='cena', pausa=3, junto='apontar-d', transicao='corte'),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Será que existe uma melhor?', [H, D], 'quintal', {D: 'dede-casa'},
     ['placa-de-grama', 'cercadinho', 'tabela-de-escolhas', 'quadradinho-do-jogo'],
     'os doze quadradinhos do jogo soltos, sem nenhum retângulo guardado', [
    F('t', 'Para achar a melhor forma, a gente testa todas.', 'medio', 'O desenho da ideia da parte 1, pequeno, ao lado da Helena.', 'h:apresentar/satisfeita', 'fundo', 'retomar a parte 1', 'aparecer', 'ideia-da-parte-1'),
    F('w', 'O Dedé também quer um cercadinho, com oito placas de grama.', 'conjunto', 'Quintal; Dedé com oito placas. Helena à esquerda.', 'h:apresentar/curiosa d:repouso', 'placas', 'situar', 'aparecer', 'cena'),
    F('t', 'Ele montou uma fila de oito e contou dezoito pedaços de cerca.', 'superior', 'Vista de cima: a fila de oito com o contorno de 18.', '', 'placas', 'mostrar a conta', 'contar', 'fila-de-oito'),
    V('d', 'Achei, esse é o meu cercadinho!', 'conjunto', 'Volta ao quintal; Dedé fala, satisfeito, ao lado da fila de oito.', '', 'placas', 'mostrar a pressa'),
    F('c', 'Será que existe outra escolha melhor?', 'superior', 'Nada se mexe.', '', 'tudo', 'prever', alvo='fila-de-oito', pausa=3),
    F('e', 'Ainda falta testar: duas filas de quatro. Em volta, doze pedaços de cerca.', 'superior', 'O retângulo de 2 por 4 aparece ao lado, com o contorno de 12.', '', 'fila de oito', 'testar outra escolha', 'aparecer', 'duas-filas'),
    F('p', 'Doze é menos que dezoito! A escolha que funcionou primeiro não era a melhor.', 'comparacao', 'Os dois retângulos lado a lado, na mesma escala.', '', 'tudo', 'mostrar o resultado', 'comparar', 'retangulos'),
    F('e', 'Por isso eu guardo cada escolha numa tabela e só paro quando testei todas.', 'superior', 'Uma tabela com cada retângulo testado ao lado do seu contorno: uma fila de oito, 18; duas filas de quatro, 12.', '', 'retângulos', 'nomear a ideia', 'copiar', 'tabela'),
    F('u', 'Agora é a sua vez, com doze quadradinhos. Que retângulos dá para fazer?', 'medio', 'Fusão para o palco do jogo da aula 18: doze quadradinhos soltos e a tabela vazia.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('c', 'Qual deles tem o menor contorno?', 'conjunto', 'Nenhum retângulo montado.', 'h:escuta/curiosa', 'tudo', 'passar a vez', alvo='quadradinhos', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),
}
