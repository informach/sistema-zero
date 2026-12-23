"""Construtor, módulo 4: aulas 16 a 20 (dois aros, códigos, guardar com sobra, trocas, produtos por áreas).

Estas aulas têm dois clipes (`ideia` e `aplicar`); o Faça você vem depois do clipe 2 e fecha a aula.

Vozes (revisão de 22/12/2026): o Zappy entra na aula 18, clipe 1 (quer comer os brigadeiros que sobraram) e na
aula 19, clipe 2 (tenta trocar na casa vazia). O Dedé ou a Debinha dizem uma frase com a própria voz na aula 16,
clipe 2 (a soma do Dedé), na aula 17, clipe 1 (o combinado dos detetives), na aula 19, clipe 1 (a Debinha sem
fichas de um) e na aula 20, clipe 2 (o Dedé que se perde).
"""
from . import B, C, D, F, H, V, X, Z, Zp

FIGURINOS = {
    'dede-detetive': ('Dedé', 'Camiseta da estrela, capa bege de detetive aberta e lupa na mão', '**falta** (a mesma do Explorador)'),
    'debinha-detetive': ('Debinha', 'Casaquinho rosa-escuro de botões grandes sobre o vestido, lupa na mão', '**falta** (o mesmo do Explorador)'),
    'dede-junino': ('Dedé', 'Camisa xadrez azul de festa junina, lenço vermelho no pescoço, chapéu de palha, calça escura e tênis vermelho', '**falta** (o mesmo do Explorador)'),
    'debinha-junina': ('Debinha', 'Vestido xadrez rosa de festa junina com babado, chapéu de palha sobre o cabelo de sempre', '**falta** (o mesmo do Explorador)'),
    'debinha-horta': ('Debinha', 'Chapéu de aba larga sobre o cabelo de sempre, camiseta rosa, avental verde de jardinagem com bolsos, luvas de jardim e galochas amarelas', '**falta**'),
    'dede-pintura': ('Dedé', 'Macacão jeans de pintor com respingos de tinta sobre a camiseta da estrela, boné azul-marinho e tênis vermelho', '**falta**'),
}

CENARIOS = {
    'biblioteca-da-escola': 'Biblioteca da escola com estantes baixas, livros com etiquetas coloridas na lombada, mesa redonda de leitura e um cartaz de pesquisa em branco na parede',
    'barraca-da-festa': 'Festa junina no pátio da escola: barraca de doces e barraca de pipoca lado a lado, bandeirinhas, balcão de madeira e, ao fundo, um palquinho; a vista de cima do balcão para bandejas, caixinhas e cestas',
    'horta-da-escola': 'Horta da escola com canteiros retangulares quadriculados por barbante, mudas de feijão em fila com uma régua de madeira fincada na terra, regador e cerca baixa de madeira; a vista de frente das mudas e a vista de cima de um canteiro em malha',
    'muro-do-patio': 'Muro comprido do pátio da escola com um painel retangular demarcado para azulejos, latas de tinta e uma escadinha; a vista de frente do painel quadriculado',
}

AULAS = {
 # ───────────── Aula 16 · dois aros (jogo: aula_con_aros)
 16: dict(
  objetivo='Contar quem está em pelo menos um de dois grupos pondo no meio quem está nos dois, para que cada pessoa conte uma vez só.',
  clipes=[
   C('Quem está nos dois fica no meio', [H, B], 'sala-de-aula', {B: 'debinha-escola'},
     ['quadro-branco', 'aro-desenhado', 'bolinha-de-pessoa', 'touca-de-natacao', 'faixa-de-judo', 'numeral-grande', 'analogia-esquina'],
     'os dois aros cheios, com 5, 4 e 3 nas regiões, enquanto quem assiste faz os aros com as mãos', [
    F('w', 'Na sala da Debinha, a professora perguntou quem faz natação e quem faz judô, e desenhou dois aros no quadro.', 'conjunto', 'Sala de aula; Debinha de uniforme em pé ao lado do quadro branco com dois aros que se cruzam, um com uma touca de natação desenhada em cima e o outro com uma faixa de judô. Helena à esquerda.', 'h:apresentar/curiosa b:repouso', 'quadro', 'situar', 'aparecer', 'cena'),
    F('e', 'Nove colegas fazem natação, sete fazem judô, e quatro fazem as duas coisas.', 'detalhe', 'Os números 9, 7 e 4 aparecem embaixo dos desenhos, cada um quando é falado.', '', 'aros', 'apresentar os dados', 'aparecer', 'dados'),
    F('c', 'Onde ficam os quatro colegas que fazem as duas coisas?', 'conjunto', 'Os dois aros vazios, parados.', 'h:escuta/curiosa b:pensar', 'tudo', 'prever', alvo='aros', pausa=3),
    F('p', 'Eles ficam no meio, dentro dos dois aros ao mesmo tempo, porque estão nos dois grupos.', 'detalhe', 'Quatro bolinhas entram na região em que os aros se cruzam.', '', 'o resto dos aros', 'nomear a ideia', 'mover', 'meio'),
    F('n', 'Agora, só natação: dos nove, quatro já estão no meio, então sobram cinco. E só judô: dos sete, tirando os quatro do meio, sobram três.', 'detalhe', 'Cinco bolinhas entram na parte só do aro da natação e três na parte só do aro do judô, uma região de cada vez.', '', 'o meio', 'contar junto', 'contar', 'regioes'),
    F('c', 'Quantos colegas fazem pelo menos uma das duas coisas?', 'detalhe', 'As três regiões cheias, paradas, com 5, 4 e 3.', '', 'tudo', 'prever', alvo='regioes', pausa=3),
    F('p', 'Cinco, mais quatro, mais três: doze colegas. Cada um aparece uma vez só no desenho, mesmo quem faz as duas coisas.', 'detalhe', 'As regiões acendem uma de cada vez com 5, 4 e 3; um 12 grande aparece embaixo.', '', 'regiões', 'mostrar o resultado', 'contar', 'regioes'),
    F('e', 'É como a esquina de duas ruas: ela fica nas duas ruas ao mesmo tempo, mas é um lugar só.', 'proximo', 'Desenho de 2 a 3 s no mesmo traço: duas ruas que se cruzam vistas de cima, com a placa de cada rua; o quadradinho da esquina acende.', 'h:repouso/satisfeita', 'nada da cena principal', 'analogia', 'analogia', 'quadro-analogia', transicao='corte'),
    F('u', 'Com as duas mãos, faça dois aros que se cruzam e aponte onde ficam os colegas que fazem as duas coisas.', 'conjunto', 'Volta aos aros cheios no quadro, parados.', 'h:escuta/atencao b:repouso', 'tudo', 'passar a vez', 'contorno', 'aros', pausa=3, transicao='corte'),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('O meio não conta duas vezes', [H, D, B], 'biblioteca-da-escola', {D: 'dede-escola', B: 'debinha-escola'},
     ['prancheta', 'gibi', 'livro-de-aventura', 'aro-desenhado', 'balao-de-pensamento', 'cartao-do-plano', 'aros-do-jogo'],
     'os dois aros vazios do jogo, A e B, com 13, 11 e 3 ao lado e o cartão do plano: a pergunta fica com quem assiste', [
    F('w', 'Na biblioteca da escola, o Dedé fez uma pesquisa: quem leu gibi nas férias e quem leu livro de aventura.', 'conjunto', 'Biblioteca da escola; Dedé de uniforme com uma prancheta, perto de uma estante; Debinha sentada à mesa redonda. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:sentado', 'biblioteca', 'situar', 'aparecer', 'cena'),
    F('e', 'Oito colegas leram gibi, seis leram aventura, e três leram os dois.', 'detalhe', 'Na prancheta: um gibi com 8, um livro com 6 e os dois juntos com 3, cada um quando é falado.', '', 'prancheta', 'apresentar os dados', 'aparecer', 'prancheta'),
    F('t', 'Primeiro, o Dedé somou os dois grupos.', 'conjunto', 'Um balão de pensamento sobre o Dedé com 8 + 6 = 14.', 'd:pensar b:repouso', 'prancheta', 'mostrar a estratégia 1', 'aparecer', 'balao'),
    V('d', 'Oito mais seis: catorze colegas leram nas férias!', 'conjunto', 'Dedé fala e escreve 14 na prancheta; nada mais se mexe.', 'b:repouso', 'prancheta', 'mostrar a estratégia 1'),
    F('c', 'Quem o Dedé contou duas vezes?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:repouso b:pensar', 'tudo', 'prever', alvo='balao', pausa=3),
    F('r', 'Os três que leram os dois entraram no oito e também no seis. Por isso, quando você soma os dois grupos, o meio aparece duas vezes, e é preciso tirar uma vez: catorze menos três, onze.', 'detalhe', 'Dois aros: os 3 do meio piscam primeiro dentro do aro do gibi e depois dentro do aro da aventura; um dos dois brilhos some e o 11 aparece.', '', 'aros', 'explicar o engano', 'contorno', 'meio'),
    F('e', 'A Debinha fez de outro jeito: pôs os três no meio e contou só gibi, que são cinco, e só aventura, que são três. Cinco, mais três, mais três: onze também.', 'comparacao', 'Lado a lado: a conta do Dedé, 8 + 6 − 3, e os aros da Debinha com 5, 3 e 3 nas regiões.', '', 'as duas contas', 'mostrar a estratégia 2', 'comparar', 'duas-estrategias'),
    F('p', 'As duas estratégias chegam lá, desde que cada pessoa seja contada uma vez só, e o desenho ajuda a não esquecer ninguém.', 'conjunto', 'Volta à biblioteca: Dedé risca o 14 da prancheta e escreve 11; Debinha sorri.', 'h:apresentar/satisfeita d:comemorar b:comemorar', 'prancheta', 'comparar estratégias', 'troca-estado', 'prancheta'),
    F('u', 'Agora é a sua vez, com dois aros. O plano tem três passos: os dois juntos, só A e só B, e todos.', 'medio', 'Fusão para o palco do jogo da aula 16; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Os dois juntos”, “Só A e só B”, “Todos”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'Treze pessoas usam A, onze usam B, e três usam os dois.', 'conjunto', 'Visual do jogo: dois aros vazios, A e B, e os números 13, 11 e 3 ao lado, aparecendo quando falados.', 'h:apontar-d/atencao', 'aros vazios', 'apresentar o caso', 'aparecer', 'aros-do-jogo'),
    F('c', 'Onde ficam os três que usam os dois, e quantas pessoas usam pelo menos um?', 'conjunto', 'Nenhum número entra nos aros.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'aros-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 17 · o código dos símbolos (jogo: aula_con_codigo)
 17: dict(
  objetivo='Descobrir o número escondido num código tirando dos dois lados o que já se conhece, começando pela pista mais simples e conferindo os valores em todas as pistas.',
  clipes=[
   C('Tirar o que você já conhece', [H, D, B], 'quarto-do-dede', {D: 'dede-detetive', B: 'debinha-detetive'},
     ['placa-do-clube', 'balanca-de-pratos', 'saquinho', 'bolinha-de-gude', 'lupa'],
     'a balança reta com os saquinhos abertos e dezenove contra dezenove, enquanto quem assiste desenha a balança no ar', [
    F('w', 'O Dedé e a Debinha montaram um clube de detetives, e o enigma de hoje é uma balança.', 'conjunto', 'Quarto do Dedé com a placa “Clube dos detetives” na porta; Dedé de capa e lupa, Debinha ao lado; na escrivaninha, uma balança de dois pratos reta. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'quarto', 'situar', 'aparecer', 'cena'),
    F('e', 'Num prato, dois saquinhos iguais e cinco bolinhas de gude soltas. No outro, dezenove bolinhas soltas.', 'detalhe', 'Prato da esquerda: 2 saquinhos fechados e 5 bolinhas; prato da direita: 19 bolinhas; o fiel reto.', '', 'balança', 'apresentar os dados', 'aparecer', 'pratos'),
    V('d', 'Detetive não abre o saquinho, descobre pela balança!', 'conjunto', 'Dedé fala, erguendo a lupa diante da balança; nada mais se mexe.', 'b:repouso', 'balança', 'combinar o desafio'),
    F('c', 'Quantas bolinhas tem em cada saquinho?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'prever', alvo='saquinhos', pausa=3),
    F('e', 'Lembra da balança da feira de ciências? Primeiro, tire o que você já conhece dos dois lados: cinco bolinhas de um prato e cinco do outro.', 'detalhe', 'Cinco bolinhas saem da esquerda e cinco da direita, juntas; a balança continua reta: 2 saquinhos contra 14 bolinhas.', '', 'saquinhos', 'tirar dos dois lados', 'separar-juntar', 'pratos'),
    F('n', 'Sobram dois saquinhos contra catorze bolinhas. Repartindo catorze em dois grupos iguais, dá sete em cada.', 'detalhe', 'As 14 bolinhas se separam em dois grupos de 7, um embaixo de cada saquinho.', '', 'saquinhos', 'repartir', 'separar-juntar', 'grupos'),
    F('c', 'Como um bom detetive confere essa resposta?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:pensar b:repouso', 'tudo', 'prever', alvo='grupos', pausa=3),
    F('p', 'Volta para a balança do começo: sete, mais sete, mais cinco dá dezenove. Os dois pratos batem, então o enigma está resolvido.', 'detalhe', 'Cada saquinho se abre e mostra 7 bolinhas; com as 5 soltas, são 19 contra 19, e a balança fica reta.', '', 'prato da direita', 'conferir', 'troca-estado', 'balanca'),
    F('e', 'Num código, um desenho igual vale sempre o mesmo número. Por isso dá para tirar o que você conhece e repartir o que sobra.', 'medio', 'Helena volta; atrás dela, a balança reta e os dois detetives comemorando.', 'h:apresentar/satisfeita d:comemorar b:comemorar', 'balança', 'nomear a ideia', 'nenhum', 'cena'),
    F('u', 'Com o dedo no ar, desenhe a balança e mostre de onde saem as cinco bolinhas.', 'conjunto', 'A balança do começo de volta, com os saquinhos fechados, parada.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', 'contorno', 'pratos', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Comece pela pista mais simples', [H, D, B], 'quarto-do-dede', {D: 'dede-detetive', B: 'debinha-detetive'},
     ['bilhete-secreto', 'simbolo-coracao', 'simbolo-sol', 'balao-de-pensamento', 'cartao-do-plano', 'balanca-do-jogo', 'cubinho'],
     'a balança do jogo reta, com as duas peças iguais e seis cubinhos de um lado e dezesseis do outro, e o cartão do plano ao lado', [
    F('w', 'Agora a Debinha trouxe um bilhete secreto, em que cada desenho esconde um número.', 'conjunto', 'Quarto do Dedé; Debinha de casaquinho de detetive segura um bilhete grande; Dedé ao lado com a lupa. Helena à esquerda.', 'h:apresentar/curiosa b:apresentar d:repouso', 'bilhete', 'situar', 'aparecer', 'cena'),
    F('e', 'Na primeira pista, coração mais coração dá doze. Na segunda, coração mais sol dá dez.', 'detalhe', 'O bilhete de perto: pista 1, dois corações e 12; pista 2, um coração, um sol e 10; cada pista aparece quando é falada.', '', 'bilhete', 'apresentar as pistas', 'aparecer', 'pistas'),
    F('t', 'O Dedé começou chutando os dois números ao mesmo tempo, e cada chute bagunçava o outro.', 'conjunto', 'Um balão de pensamento sobre o Dedé com números riscados ao lado do coração e do sol.', 'd:pensar b:repouso', 'bilhete', 'mostrar a estratégia 1', 'aparecer', 'balao'),
    F('c', 'Por qual pista vale a pena começar?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:repouso b:pensar', 'tudo', 'prever', alvo='pistas', pausa=3),
    F('e', 'A Debinha começou pela pista mais simples, a que só tem um tipo de desenho. Se dois corações iguais dão doze, cada coração vale seis.', 'detalhe', 'A pista 1 ganha contorno; o 12 se separa em 6 e 6, um embaixo de cada coração.', '', 'pista 2', 'mostrar a estratégia 2', 'separar-juntar', 'pista-1'),
    F('n', 'Com o coração descoberto, a segunda pista fica fácil: seis mais o sol dá dez, então o sol vale quatro.', 'detalhe', 'Na pista 2, o coração ganha um 6 e o sol ganha um 4.', '', 'pista 1', 'achar o segundo valor', 'troca-estado', 'pista-2'),
    F('p', 'Depois, ela conferiu numa pista nova, sol mais sol mais coração: quatro, mais quatro, mais seis, catorze. Os valores servem em todas as pistas.', 'detalhe', 'Uma terceira pista aparece, com dois sóis, um coração e o 14.', '', 'pistas', 'conferir', 'aparecer', 'pista-3'),
    F('e', 'Chutar os dois de uma vez deixa tudo solto. Por isso, comece pela pista mais simples e confira os valores em todas.', 'comparacao', 'Lado a lado: o balão de chutes riscados do Dedé e as três pistas resolvidas da Debinha.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez, de volta à balança. O plano tem três passos: tirar o seis, repartir e conferir.', 'medio', 'Fusão para o palco do jogo da aula 17; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Tirar o 6”, “Repartir”, “Conferir”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'As duas peças são iguais, e com mais seis cubinhos elas pesam o mesmo que dezesseis cubinhos.', 'conjunto', 'Visual do jogo: a balança reta com 2 peças iguais e 6 cubinhos de um lado e 16 cubinhos do outro, aparecendo quando nomeados.', 'h:apontar-d/atencao', 'balança', 'apresentar o caso', 'aparecer', 'balanca-do-jogo'),
    F('c', 'Quanto vale cada peça?', 'conjunto', 'Nenhum cubinho sai dos pratos.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'pecas', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 18 · guardar em caixas (jogo: aula_con_guardar)
 18: dict(
  objetivo='Guardar uma quantidade em caixas iguais enchendo caixas inteiras, olhando a sobra e decidindo, pela pergunta, se ela precisa de mais uma caixa.',
  clipes=[
   C('A sobra também precisa de lugar', [H, B, Zp], 'barraca-da-festa', {B: 'debinha-junina'},
     ['brigadeiro', 'caixinha-de-quatro', 'bandeja', 'numeral-grande', 'analogia-montanha-russa'],
     'as seis caixinhas em fila, a última com um lugar vazio, enquanto quem assiste mostra nos dedos', [
    F('w', 'Na festa junina da escola, a Debinha ajuda na barraca de doces e precisa guardar vinte e três brigadeiros em caixinhas.', 'conjunto', 'Barraca de doces enfeitada com bandeirinhas; Debinha de vestido de festa junina atrás do balcão, com uma bandeja de brigadeiros. Helena à esquerda.', 'h:apresentar/curiosa b:repouso', 'barraca', 'situar', 'aparecer', 'cena'),
    F('e', 'Em cada caixinha cabem quatro brigadeiros.', 'detalhe', 'Uma caixinha vazia com quatro lugares marcados.', '', 'bandeja', 'apresentar a caixinha', 'aparecer', 'caixinha'),
    F('c', 'Quantas caixinhas ela vai usar?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa b:pensar', 'tudo', 'prever', alvo='bandeja', pausa=3),
    F('n', 'Ela vai enchendo de quatro em quatro: quatro, oito, doze, dezesseis, vinte. São cinco caixinhas cheias.', 'detalhe', 'Cinco caixinhas se enchem uma a uma, com o total acumulado aparecendo: 4, 8, 12, 16 e 20.', '', 'bandeja', 'contar junto', 'contar', 'caixinhas'),
    F('e', 'Mas ainda ficaram três brigadeiros na bandeja.', 'detalhe', 'Três brigadeiros sozinhos na bandeja pulsam.', '', 'caixinhas', 'mostrar a sobra', 'contorno', 'sobra'),
    Z('Se sobraram três brigadeiros, posso comer esses?', 'detalhe', 'O Zappy aparece no canto da barraca, longe da bandeja e das caixinhas, de olho nos brigadeiros, e fala.', '', 'caixinhas', 'errar de um jeito bobo'),
    F('c', 'Nada disso, Zappy! E esses três, ficam de fora?', 'detalhe', 'Nada se mexe; os três continuam na bandeja.', '', 'tudo', 'prever', alvo='sobra', pausa=3, ancora='E esses três, ficam de fora?'),
    F('p', 'Não podem ficar! A sobra também precisa de lugar, então ela usa mais uma caixinha, mesmo que não fique cheia. São seis caixinhas.', 'detalhe', 'Os 3 brigadeiros vão para a sexta caixinha, que fica com um lugar vazio; um 6 grande aparece.', '', 'caixinhas cheias', 'nomear a ideia', 'mover', 'sobra'),
    F('e', 'É como os carrinhos de uma montanha-russa: se sobram duas pessoas na fila, sai mais um carrinho para elas, mesmo meio vazio.', 'proximo', 'Desenho de 2 a 3 s no mesmo traço: carrinhos de montanha-russa cheios de adultos saindo e, por último, um carrinho com só dois passageiros e um banco vazio.', 'h:repouso/satisfeita', 'nada da cena principal', 'analogia', 'analogia', 'quadro-analogia', transicao='corte'),
    F('u', 'Mostre nos dedos quantas caixinhas ficaram cheias e, depois, quantas ficaram com lugar vazio.', 'conjunto', 'Volta à barraca: as seis caixinhas em fila; a última pulsa.', 'h:escuta/atencao b:repouso', 'tudo', 'passar a vez', 'contorno', 'caixinhas', pausa=3, transicao='corte'),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('A pergunta decide o que fazer com a sobra', [H, D, B], 'barraca-da-festa', {D: 'dede-junino', B: 'debinha-junina'},
     ['saquinho-de-pipoca', 'cesta', 'reta-numerada', 'palquinho', 'cartao-do-plano', 'caixas-do-jogo', 'peca-do-jogo'],
     'as 31 peças num montinho e as caixas vazias do jogo, com o cartão do plano ao lado: a pergunta fica com quem assiste', [
    F('w', 'Na mesma festa, o Dedé cuida da pipoca e tem vinte e nove saquinhos para pôr em cestas de seis.', 'conjunto', 'Barraca de pipoca ao lado da de doces; Dedé de camisa xadrez e chapéu de palha, com uma pilha de saquinhos e cestas vazias; Debinha olha da barraca vizinha. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'barraca', 'situar', 'aparecer', 'cena'),
    F('e', 'O Dedé foi enchendo uma cesta de cada vez, contando saquinho por saquinho.', 'conjunto', 'Dedé põe saquinhos numa cesta, um de cada vez, com cara de concentrado.', 'd:contar-dedos b:repouso', 'cestas', 'mostrar a estratégia 1', 'contar', 'cesta'),
    F('n', 'A Debinha pulou de seis em seis: seis, doze, dezoito, vinte e quatro. O próximo pulo já passaria do vinte e nove, então são quatro cestas cheias, e sobram cinco saquinhos.', 'detalhe', 'Uma reta numerada com pulos de 6 acendendo até o 24; um pulo tracejado passa do 29 e some; o trecho do 25 ao 29 pulsa.', '', 'saquinhos', 'mostrar a estratégia 2', 'trajeto', 'pulos'),
    F('e', 'Os dois chegaram ao mesmo lugar, mas pular de seis em seis é bem mais rápido do que contar um por um.', 'comparacao', 'Lado a lado: a cesta do Dedé sendo enchida e a reta da Debinha com quatro pulos.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('c', 'Agora, repare na pergunta. Se ela for quantas cestas cheias o Dedé leva para o palco, quanto dá? E se for quantas cestas ele precisa para guardar todos os saquinhos?', 'conjunto', 'Volta à barraca: as quatro cestas cheias e os cinco saquinhos soltos, parados.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'prever', alvo='cestas', pausa=3, ancora='E se for quantas cestas ele precisa para guardar todos os saquinhos?'),
    F('p', 'Para o palco vão as quatro cestas cheias, e os saquinhos que sobraram ficam esperando. Para guardar tudo, a sobra precisa de mais uma cesta: cinco cestas. A pergunta decide o que fazer com a sobra.', 'comparacao', 'Lado a lado: quatro cestas cheias a caminho do palquinho; cinco cestas guardadas, a última com cinco saquinhos e um lugar vazio.', '', 'as duas respostas', 'nomear a ideia', 'comparar', 'duas-perguntas'),
    F('u', 'Agora é a sua vez, com peças em caixas. O plano tem três passos: encher caixas, ver a sobra e contar caixas.', 'medio', 'Fusão para o palco do jogo da aula 18; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Encher caixas”, “Ver a sobra”, “Contar caixas”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'São trinta e uma peças, e cabem cinco em cada caixa.', 'conjunto', 'Visual do jogo: as 31 peças num montinho e as caixas vazias em fila, aparecendo quando nomeadas.', 'h:apontar-d/atencao', 'caixas vazias', 'apresentar o caso', 'aparecer', 'caixas-do-jogo'),
    F('c', 'Quantas caixas você precisa para guardar todas as peças?', 'conjunto', 'Nenhuma peça entra nas caixas.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'caixas-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 19 · o quadro das trocas (jogo: aula_con_trocas)
 19: dict(
  objetivo='Subtrair números de até quatro algarismos trocando uma ficha da casa da esquerda quando falta, inclusive em cadeia, e conferir somando.',
  clipes=[
   C('Trocar quando falta', [H, D, B], 'sala-tapete', {D: 'dede-casa', B: 'debinha-jardineira'},
     ['tabuleiro', 'ficha-verde', 'ficha-azul', 'ficha-amarela', 'quadro-de-ordens', 'numeral-grande'],
     'o quadro de ordens com 2, 2 e 5 e o numeral 225, enquanto quem assiste mostra a troca com as mãos', [
    F('w', 'O Dedé e a Debinha estão jogando um jogo de tabuleiro com fichas: a verde vale cem, a azul vale dez e a amarela vale um.', 'conjunto', 'Sala; Dedé e Debinha sentados no tapete com um tabuleiro e montinhos de fichas verdes, azuis e amarelas, com 100, 10 e 1 ao lado. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:sentado', 'tabuleiro', 'situar', 'aparecer', 'cena'),
    F('e', 'A Debinha tem três fichas de cem, cinco de dez e duas de um: trezentos e cinquenta e dois. E ela precisa pagar cento e vinte e sete.', 'detalhe', 'Um quadro de três colunas, centenas, dezenas e unidades, com 3 verdes, 5 azuis e 2 amarelas; embaixo, o 127 que ela precisa pagar.', '', 'quadro', 'apresentar os dados', 'aparecer', 'quadro-de-ordens'),
    F('e', 'Ela começa pelas unidades: precisa pagar sete fichas de um.', 'detalhe', 'A coluna das unidades ganha contorno, com as 2 amarelas.', '', 'dezenas e centenas', 'mostrar o problema', 'contorno', 'unidades'),
    V('b', 'Mas eu só tenho duas fichas de um!', 'conjunto', 'Debinha fala, segurando as duas fichas amarelas; nada mais se mexe.', 'd:repouso', 'quadro', 'mostrar o problema', tom='[thoughtful]'),
    F('c', 'E agora?', 'detalhe', 'A coluna das unidades pulsa, com as 2 amarelas.', '', 'tudo', 'prever', alvo='unidades', pausa=3),
    F('e', 'Ela leva uma ficha de dez ao banco e troca por dez fichas de um. O valor não muda: só fica em fichas menores.', 'detalhe', 'Uma ficha azul sai da coluna das dezenas, vira dez amarelas e cai nas unidades: agora são 4 azuis e 12 amarelas.', '', 'centenas', 'mostrar a troca', 'troca-estado', 'quadro-de-ordens'),
    F('n', 'Agora dá: doze menos sete, cinco. Nas dezenas, quatro menos dois, dois. Nas centenas, três menos um, dois. Ficam duzentos e vinte e cinco.', 'detalhe', 'As fichas pagas saem coluna por coluna, das unidades para a esquerda; ficam 2, 2 e 5, e o numeral 225 aparece.', '', 'colunas já feitas', 'contar junto', 'separar-juntar', 'quadro-de-ordens'),
    F('e', 'Então, quando falta numa casa, troque uma ficha da casa da esquerda por dez fichas menores, e só depois tire.', 'medio', 'Helena volta; atrás dela, o quadro com o 225.', 'h:apresentar/satisfeita', 'quadro', 'nomear a ideia', 'nenhum', 'cena'),
    F('c', 'Se a Debinha tivesse que pagar cento e trinta e oito, em qual casa ela precisaria trocar?', 'conjunto', 'Volta ao tapete com as fichas de antes do pagamento; Debinha pensa.', 'h:escuta/curiosa b:pensar d:repouso', 'tudo', 'prever', alvo='quadro-de-ordens', pausa=3),
    F('u', 'Abra e feche as mãos para mostrar uma ficha de dez virando dez fichas de um.', 'conjunto', 'Uma ficha azul pulsa ao lado de dez amarelas, paradas.', 'h:escuta/atencao b:repouso d:repouso', 'tudo', 'passar a vez', 'contorno', 'troca', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Trocar em cadeia e conferir somando', [H, D, B, Zp], 'sala-tapete', {D: 'dede-casa', B: 'debinha-jardineira'},
     ['ficha-verde', 'ficha-azul', 'ficha-amarela', 'quadro-de-ordens', 'conta-armada', 'cartao-do-plano', 'quadro-do-jogo'],
     'o quadro de ordens do jogo com 4006 em fichas e a conta 4006 menos 1756 sem resultado, com o cartão do plano ao lado', [
    F('w', 'Na rodada seguinte, a Debinha tem três fichas de cem e quatro de um, e nenhuma de dez: trezentos e quatro. Ela precisa pagar cento e dezesseis.', 'conjunto', 'O quadro de ordens com 3 verdes, a coluna das dezenas vazia e 4 amarelas; embaixo, o 116 que ela precisa pagar. Dedé e Debinha no tapete; Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:pensar', 'quadro', 'situar', 'aparecer', 'quadro-de-ordens'),
    F('e', 'Nas unidades, quatro não dá para tirar seis.', 'detalhe', 'A coluna das unidades, com 4 amarelas, ganha contorno.', '', 'o resto do quadro', 'mostrar o problema', 'contorno', 'unidades'),
    Z('Então eu troco uma ficha da casa das dezenas!', 'detalhe', 'O Zappy aparece no canto do quadro, longe das colunas, e fala.', '', 'quadro', 'tentar o engano comum'),
    F('c', 'Olha só, Zappy: a casa das dezenas está vazia. De onde vem a troca?', 'detalhe', 'A coluna das dezenas, vazia, pulsa.', '', 'tudo', 'prever', 'lugar-vazio', 'dezenas', pausa=3, ancora='De onde vem a troca?'),
    F('e', 'Vem da casa das centenas. Uma ficha de cem vira dez de dez, e uma dessas fichas de dez vira dez de um. É uma troca em cadeia, sempre da esquerda para a direita.', 'detalhe', 'Uma verde vira dez azuis; depois uma azul vira dez amarelas; o quadro fica com 2 verdes, 9 azuis e 14 amarelas.', '', 'o resto do quadro', 'mostrar a troca em cadeia', 'troca-estado', 'quadro-de-ordens'),
    F('n', 'Agora tire casa por casa: catorze menos seis, oito; nove menos um, oito; dois menos um, um. Ficam cento e oitenta e oito.', 'detalhe', 'As fichas pagas saem coluna por coluna; ficam 1, 8 e 8, e o numeral 188 aparece.', '', 'colunas já feitas', 'contar junto', 'separar-juntar', 'quadro-de-ordens'),
    F('e', 'O Dedé, o banqueiro, conferiu de outro jeito: somou o que ficou com o que foi pago, e deu trezentos e quatro, exatamente o que ela tinha.', 'comparacao', 'Lado a lado: a conta de menos da Debinha e a conta de mais do Dedé, com 304 nas duas pontas.', '', 'as duas contas', 'comparar estratégias', 'comparar', 'duas-contas'),
    F('p', 'Se a soma volta ao começo, a conta de menos está certa, porque tirar e somar se desfazem.', 'conjunto', 'Volta ao tapete: Dedé e Debinha batem as mãos.', 'h:apresentar/satisfeita d:comemorar b:comemorar', 'quadro', 'nomear a ideia', 'nenhum', 'cena'),
    F('u', 'Agora é a sua vez, com números maiores. O plano tem três passos: trocar quando falta, tirar por ordem e conferir somando.', 'medio', 'Fusão para o palco do jogo da aula 19; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Trocar quando falta”, “Tirar por ordem”, “Conferir somando”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'A conta é quatro mil e seis menos mil setecentos e cinquenta e seis.', 'conjunto', 'Visual do jogo: o quadro de ordens com 4 fichas de milhar, as colunas das centenas e das dezenas vazias e 6 fichas de unidade; ao lado, a conta armada 4006 − 1756, sem resultado.', 'h:apontar-d/atencao', 'quadro', 'apresentar o caso', 'aparecer', 'quadro-do-jogo'),
    F('c', 'Quanto dá, e como você confere?', 'conjunto', 'Nenhuma ficha se mexe.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'quadro-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 20 · o retângulo dos produtos (jogo: aula_con_produtos)
 20: dict(
  objetivo='Multiplicar dois números de dois algarismos cortando o retângulo em dezenas e unidades, achando as quatro áreas e somando todas.',
  clipes=[
   C('Cortar para contar', [H, B], 'horta-da-escola', {B: 'debinha-horta'},
     ['muda-de-alface', 'canteiro', 'regador', 'malha-de-quadradinhos', 'linha-de-corte', 'numeral-grande'],
     'a malha de sete por dezesseis inteira, parada, enquanto quem assiste mostra no ar onde cortaria', [
    F('w', 'Na horta da escola, a Debinha plantou mudas de alface em sete fileiras, com dezesseis mudas em cada fileira.', 'conjunto', 'Horta da escola; Debinha de chapéu e galochas com um regador, ao lado de um canteiro com as mudas em fileiras. Helena à esquerda.', 'h:apresentar/curiosa b:repouso', 'canteiro', 'situar', 'aparecer', 'cena'),
    F('c', 'Quantas mudas ela plantou?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa b:pensar', 'tudo', 'prever', alvo='canteiro', pausa=3),
    F('e', 'Contar uma por uma ia demorar. Repare que as mudas formam um retângulo: sete fileiras de dezesseis.', 'superior', 'Vista de cima do canteiro: as mudas viram uma malha de 7 linhas por 16 colunas de quadradinhos verdes, com 7 e 16 nos lados.', '', 'malha', 'mostrar o retângulo', 'troca-estado', 'malha'),
    F('e', 'A Debinha cortou o lado comprido em dez e seis, e o retângulo virou dois retângulos menores.', 'superior', 'Uma linha vertical corta a malha depois da décima coluna: um retângulo de 7 por 10 e outro de 7 por 6, com as medidas nos lados.', '', 'linhas', 'cortar o lado', 'separar-juntar', 'cortes'),
    F('n', 'Sete fileiras de dez são setenta mudas. Sete fileiras de seis são quarenta e duas.', 'superior', 'Cada retângulo acende com o seu número, um de cada vez: 70 e 42.', '', 'o outro retângulo', 'contar junto', 'contar', 'retangulos'),
    F('c', 'E quantas mudas tem a horta toda?', 'superior', 'Os dois retângulos acesos, parados, com 70 e 42.', '', 'tudo', 'prever', alvo='retangulos', pausa=3),
    F('p', 'Setenta mais quarenta e duas, cento e doze mudas. Cada muda foi contada uma vez só, porque o corte não tirou nem repetiu nenhuma.', 'superior', 'Os dois retângulos se juntam de novo e o 112 aparece grande.', '', 'malha', 'nomear a ideia', 'separar-juntar', 'malha'),
    F('u', 'Com o dedo no ar, mostre onde você cortaria a horta para a conta ficar fácil.', 'conjunto', 'Volta à horta; a malha inteira, sem corte, parada ao lado da Debinha.', 'h:escuta/atencao b:repouso', 'tudo', 'passar a vez', 'contorno', 'malha', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Quatro pedaços que se somam', [H, D, B], 'muro-do-patio', {D: 'dede-pintura', B: 'debinha-arte'},
     ['painel-de-azulejos', 'azulejo', 'linha-de-corte', 'balao-de-pensamento', 'cartao-do-plano', 'retangulo-do-jogo', 'malha-de-quadradinhos'],
     'o retângulo do jogo, de 26 por 15, sobre a malha e sem nenhum corte, com o cartão do plano ao lado', [
    F('w', 'No muro do pátio, o Dedé e a Debinha vão cobrir um painel com azulejos: vinte e três azulejos de largura e catorze de altura.', 'conjunto', 'Muro do pátio com o painel retangular demarcado; Dedé de macacão de pintor e Debinha de avental, com uma pilha de azulejos. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'painel', 'situar', 'aparecer', 'cena'),
    F('t', 'O Dedé começou a contar fileira por fileira, vinte e três de cada vez.', 'conjunto', 'Dedé conta nos dedos diante do painel; um balão com números que vão sendo riscados.', 'd:contar-dedos b:repouso', 'painel', 'mostrar a estratégia 1', 'aparecer', 'balao'),
    V('d', 'Ih, me perdi na quinta fileira!', 'conjunto', 'Dedé fala, coçando a cabeça, com cara de confuso; nada mais se mexe.', 'b:repouso', 'painel', 'mostrar o limite da estratégia 1'),
    F('c', 'Como a Debinha pode deixar essa conta mais fácil?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:repouso b:pensar', 'tudo', 'prever', alvo='painel', pausa=3),
    F('e', 'Ela cortou os dois lados em dezenas e unidades: vinte e três virou vinte mais três, e catorze virou dez mais quatro. O painel ficou com quatro retângulos.', 'detalhe', 'O painel visto de frente, em malha: uma linha vertical corta a largura em 20 e 3 e uma horizontal corta a altura em 10 e 4; quatro retângulos aparecem, cada um numa cor clara diferente.', '', 'medidas', 'mostrar a estratégia 2', 'separar-juntar', 'cortes'),
    F('n', 'Vinte por dez, duzentos. Três por dez, trinta. Vinte por quatro, oitenta. E três por quatro, doze.', 'detalhe', 'Cada retângulo acende com a sua área, um de cada vez: 200, 30, 80 e 12.', '', 'retângulos já contados', 'contar junto', 'contar', 'retangulos'),
    F('p', 'Somando as quatro áreas, são trezentos e vinte e dois azulejos. Repare: são sempre quatro pedaços, e, se você esquecer um, a área fica menor do que é.', 'detalhe', 'As quatro áreas se somam embaixo do painel e o 322 aparece grande; os quatro retângulos pulsam juntos.', '', 'painel', 'nomear a ideia', 'contar', 'retangulos'),
    F('e', 'Contar fileira por fileira também chega lá, mas é comprido e fácil de errar. Cortar em dezenas e unidades transforma uma conta difícil em quatro contas fáceis.', 'comparacao', 'Lado a lado: as fileiras riscadas do Dedé e os quatro retângulos da Debinha.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez, com um retângulo. O plano tem três passos: cortar os lados, fazer as quatro áreas e somar.', 'medio', 'Fusão para o palco do jogo da aula 20; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Cortar os lados”, “Quatro áreas”, “Somar”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'O retângulo mede vinte e seis por quinze.', 'conjunto', 'Visual do jogo: o retângulo de 26 por 15 sobre a malha, com as medidas nos lados e nenhum corte.', 'h:apontar-d/atencao', 'retângulo', 'apresentar o caso', 'aparecer', 'retangulo-do-jogo'),
    F('c', 'Onde você corta cada lado, e quanto dá a área toda?', 'conjunto', 'Nenhuma linha de corte aparece.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'retangulo-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
  ]),
}
