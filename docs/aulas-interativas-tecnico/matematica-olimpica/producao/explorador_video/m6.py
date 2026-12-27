"""Explorador, módulos 7 e 8: aulas 26 a 32 (figuras planas, espelho e dobra, relógio, medidas, chance, pesquisa, pistas).

O conteúdo da BNCC do 2º e do 3º ano e da prova que as aulas 1 a 18 não ensinavam (direção de 24/12/2026)."""
from . import C, V, X, Z, Zp
from .pecas import analogia, detalhe, gesto, nomear, passar, ponte, prever, retomar, situar

H, D, B = 'helena', 'dede-crianca', 'debinha-crianca'

AULAS = {
 # ───────────── Aula 26 · figuras planas e congruentes
 26: dict(
  objetivo='Reconhecer figuras planas pelos lados e cantos, em qualquer posição, e achar as congruentes.',
  clipes=[
   C('Olhe os lados, não a posição', [H, D], 'quarto-do-dede', {D: 'dede-casa'},
     ['pipa-quadrada', 'quadrado', 'retangulo', 'triangulo', 'trapezio', 'paralelogramo', 'trilho'],
     'o quadrado de ponta com os quatro lados acesos, enquanto quem assiste desenha no ar', [
    situar('Oi! O Dedé recortou um quadrado de papel. Agora, olha como ele pendurou na parede. Com uma ponta pra cima!', 'Dedé no quarto olhando um quadrado de papel girado, com um canto para cima.', 'd:repouso', 'quadrado'),
    V('d', 'Olha, agora ele virou um balão!', 'conjunto', 'Dedé fala, apontando a figura; nada mais se mexe.', 'h:escuta/curiosa', 'quadrado', 'dar a opinião que a cena confere'),
    prever('Será que ele ainda é um quadrado?', 'd'),
    detalhe('n', 'Vamos conferir. Siga o contorno comigo. Um, dois, três, quatro lados. Todos têm o mesmo tamanho. E os cantos? Vou encostar o cantinho de uma folha aqui. Encaixou! E cabe direitinho nos outros três cantos também. São quatro cantos retos.', 'Cada lado acende na contagem; uma folha encosta em cada canto e bate certinho.', 'quadrado', 'conferir lados e cantos', 'contar', 'quadrado'),
    detalhe('p', 'Continua sendo um quadrado. Olhe os lados e os cantos, não a posição.', 'O quadrado gira devagar até ficar reto e volta a ficar de ponta.', 'medidas', 'mostrar o resultado', 'mover', 'quadrado'),
    detalhe('e', 'Cada canto da figura se chama vértice. O quadrado tem quatro lados e quatro vértices.', 'Os quatro cantos ganham um ponto, um de cada vez.', 'lados', 'dar nome aos cantos', 'contorno', 'vertices'),
    detalhe('e', 'Junte três lados retos e feche a figura. É um triângulo. Agora, veja esse retângulo. Ele tem quatro cantos retos. Aqui tem dois lados compridos e dois curtos. Lembra do quadrado? Ele também é um retângulo, com os quatro lados iguais.', 'O triângulo e o retângulo aparecem, com os lados acesos e os nomes.', 'quadrado', 'dar nome às figuras', 'aparecer', 'triangulo-e-retangulo'),
    detalhe('e', 'Imagine dois trilhos retos. Mesmo que a gente continue os trilhos, eles nunca se encontram. São paralelos. Veja o paralelogramo. Em cima e embaixo, um par de lados paralelos. Nas laterais, mais um par. E no trapézio? Aqui, só os lados de cima e de baixo são paralelos. Se eu prolongar os outros dois, eles se encontram.', 'Os lados paralelos de cada figura acendem na mesma cor, com trilhos ao lado.', 'outras figuras', 'comparar os paralelos', 'comparar', 'paralelogramo-e-trapezio', plano='comparacao'),
    gesto('Desenhe no ar, com o dedo, um quadrado de ponta para cima.', 'Volta ao quarto; o quadrado de papel parado.', 'apontar-d', 'quadrado'),
    X('u', 'Mesmo de ponta para cima, ele continua sendo um quadrado.'),
   ]),
   C('Figuras congruentes', [H, B, Zp], 'sala-mesa', {B: 'debinha-casa'},
     ['papel-quadriculado', 'figura-recortada', 'figuras-do-jogo'],
     'a figura azul e a primeira casa da cópia, com a segunda linha em destaque', [
    retomar('Lembra do quadrado do Dedé? Mesmo girando, ele continua com os mesmos lados e os mesmos cantos.'),
    situar('A Debinha recortou três triângulos de papel quadriculado.', 'Debinha à mesa com três triângulos: dois iguais, um deles virado, e um maior.', 'b:sentado', 'triângulos'),
    prever('Quais dois triângulos são iguaizinhos?', 'b'),
    detalhe('n', 'No primeiro, vou medir os dois lados que formam o canto reto. Um, dois, três quadradinhos de largura. E um, dois de altura. O terceiro está virado. Se eu girar, também tem três de largura e dois de altura. Vamos colocar um em cima do outro? Encaixou sem faltar nem sobrar papel!', 'Os lados acendem na contagem; um triângulo gira e cobre o outro.', 'triângulo maior', 'conferir', 'mover', 'triangulos'),
    detalhe('p', 'Mesmo formato e mesmo tamanho. Dizemos que as figuras são congruentes.', 'Os dois triângulos iguais ganham a mesma cor.', 'triângulo maior', 'nomear a ideia', 'contorno', 'triangulos-iguais'),
    Z('O maior tem o mesmo jeitinho. Ele também é?', 'conjunto', 'O Zappy aparece na ponta da mesa, longe dos triângulos, e fala.', '', 'triângulos', 'propor o caso de fronteira'),
    detalhe('e', 'Olha o que acontece, Zappy. O papel do meio sobra dos lados! O formato é o mesmo, mas o tamanho é diferente. Então o maior não é congruente com os outros dois.', 'O triângulo maior cobre o menor e sobra papel em volta.', 'triângulos iguais', 'responder ao caso', 'comparar', 'triangulo-maior', 'z:pensando', plano='comparacao'),
    ponte(26, 'No jogo, toque numa figura e depois no grupo com a quantidade de lados dela. Esse triângulo está de cabeça pra baixo. Um, dois, três lados! Toco nele e depois em três lados.', 'cinco figuras misturadas e duas caixas.'),
    detalhe('e', 'Comece a contar num canto. Quando voltar a ele, pare. Depois de separar todas as figuras, toque em Conferir. A pergunta é sobre lados paralelos. Procure a figura com um par só.', 'Percorrer o quadrado e comparar trapézio, paralelogramo e retângulo.', 'figuras', 'comparar os pares', 'comparar', 'lados'),
    detalhe('e', 'Na outra rodada, copie a figura azul quatro casas pra direita. Comece no quadradinho azul de cima. Não conte o azul. Pule pra casa ao lado. Uma, duas, três, quatro! Toque só nessa quarta casa. Se pintar no lugar errado, toque de novo pra apagar.', 'Percorrer quatro casas à direita na primeira linha. Pintar a quarta e desfazer um toque extra.', 'malha', 'mostrar o deslocamento', 'mover', 'casas'),
    passar('Agora olhe o azul logo abaixo. Em qual casa da segunda linha você vai tocar?', 'Ficar na malha com a primeira casa da cópia pintada.', 'malha'),
    X('u', 'Conte quatro casas pra direita, na mesma linha. Faça isso pra cada quadradinho azul. Depois de conferir, pense no nome das figuras com o mesmo formato e tamanho.'),
   ]),
  ]),

 # ───────────── Aula 27 · espelho, dobra e deslize
 27: dict(
  objetivo='Completar uma figura no espelho, prever os furos de um papel dobrado e deslizar uma figura.',
  clipes=[
   C('O outro lado do espelho', [H, B, Zp], 'quarto-da-debinha', {B: 'debinha-casa'},
     ['malha-quadriculada', 'linha-de-espelho', 'borboleta-de-quadradinhos', 'analogia-poca'],
     'a borboleta inteira, metade de cada lado da linha, enquanto quem assiste faz o gesto', [
    situar('A Debinha pintou meia borboleta num papel quadriculado e quer a outra metade.', 'Debinha no quarto com um papel quadriculado: meia borboleta à esquerda de uma linha rosa.', 'b:repouso', 'desenho'),
    prever('Esta asa termina a três casas da linha. Onde ela termina do outro lado?', 'b', plano='superior', alvo='malha'),
    detalhe('n', 'Conto da linha até a asa: uma, duas, três. Do outro lado, conto três também.', 'As casas acendem da linha para a esquerda e depois da linha para a direita.', 'desenho', 'contar junto', 'contar', 'casas', plano='superior'),
    detalhe('p', 'É a mesma distância, do outro lado da linha. A borboleta ficou inteira!', 'As casas da outra metade se pintam, uma a uma.', 'primeira metade', 'mostrar o resultado', 'copiar', 'segunda-metade', plano='superior'),
    Z('Então é só copiar igualzinho do lado?', 'conjunto', 'O Zappy aparece ao lado do papel, longe da borboleta, e fala.', '', 'desenho', 'tentar o engano comum'),
    detalhe('e', 'Quase, Zappy: o espelho troca a esquerda pela direita. Copiar igual, sem virar, é deslizar.', 'Lado a lado: a asa no espelho, virada, e a asa deslizada, na mesma posição.', 'linha', 'comparar espelho e deslize', 'comparar', 'espelho-e-deslize', 'z:pensando', plano='comparacao'),
    analogia('É como olhar uma árvore numa poça de água: do outro lado da borda, tudo aparece virado.', 'uma árvore e o reflexo dela numa poça.'),
    gesto('Encoste as palmas das mãos: uma é o espelho da outra.', 'Volta ao quarto; a borboleta inteira, parada.', 'palma', 'borboleta'),
    X('u', 'Uma palma fica de frente para a outra.'),
   ]),
   C('O papel dobrado', [H, D], 'sala-mesa', {D: 'dede-casa'},
     ['papel-dobrado', 'furador', 'malha-quadriculada', 'linha-de-espelho'],
     'a malha do jogo com a figura azul de um lado da linha rosa e o outro lado vazio', [
    retomar('No espelho, cada casa fica à mesma distância da linha.'),
    situar('O Dedé dobrou um papel ao meio e fez um furo.', 'Dedé à mesa com um papel dobrado e um furador; um furo no papel.', 'd:sentado', 'papel'),
    V('d', 'Vou abrir para ver!', 'conjunto', 'Dedé fala, com as mãos no papel ainda dobrado; nada mais se mexe.', 'h:escuta/satisfeita', 'papel', 'dizer o que vai fazer'),
    prever('Quantos furos vão aparecer no papel aberto?', 'd'),
    detalhe('n', 'O papel dobrado tem duas camadas. O furo passa pelas duas camadas.', 'O papel de perfil: as duas camadas e o furo atravessando.', 'papel', 'mostrar as camadas', 'separar-juntar', 'camadas'),
    detalhe('p', 'Aberto, aparecem dois furos, um de cada lado da dobra, à mesma distância.', 'O papel se abre; os dois furos acendem e as casas até a dobra são contadas.', 'dobra', 'mostrar o resultado', 'troca-estado', 'papel-aberto'),
    nomear('A dobra funciona como o espelho. Essa linha se chama eixo de simetria.', 'O papel aberto, com a dobra acesa.'),
    ponte(27, 'Agora é a sua vez: a linha rosa é o espelho. Pinte o outro lado da figura.', 'a malha com a figura azul de um lado da linha.'),
    passar('Qual casa da figura está mais perto da linha?', 'Nenhuma casa pintada do outro lado.', 'malha'),
    X('u', 'Observe a distância até a linha e procure a mesma distância do outro lado.'),
   ]),
  ]),

 # ───────────── Aula 28 · horas, minutos e segundos
 28: dict(
  objetivo='Ler o relógio de ponteiros e o digital e achar quanto falta para uma hora completa.',
  clipes=[
   C('Dois ponteiros, duas contagens', [H, D, Zp], 'sala-tapete', {D: 'dede-casa'},
     ['relogio-de-ponteiros', 'relogio-digital', 'numeral-grande', 'analogia-pizza-de-minutos'],
     'o relógio em 4 horas e 10 minutos, com os dois saltos de cinco acesos, enquanto quem assiste aponta', [
    situar('O Dedé quer saber que horas são para não perder o desenho animado.', 'Dedé no tapete olhando um relógio de ponteiros que marca 4 horas e 10 minutos.', 'd:sentado', 'relógio'),
    prever('Qual ponteiro você olha primeiro?', 'd'),
    detalhe('e', 'O pequeno. O ponteiro pequeno diz a hora, e o grande conta os minutos. O pequeno passou do quatro: são quatro horas e alguma coisa.', 'O ponteiro pequeno acende, um pouco depois do 4.', 'ponteiro grande', 'ler a hora', 'contorno', 'ponteiro-pequeno', ancora='O pequeno.'),
    detalhe('n', 'O grande anda cinco minutos de um número para o outro. Do doze até o um, cinco. Até o dois, dez.', 'O caminho do ponteiro grande acende em dois arcos, com o 5 e o 10.', 'ponteiro pequeno', 'contar os minutos', 'contar', 'ponteiro-grande'),
    detalhe('p', 'São quatro horas e dez minutos. No relógio digital aparece assim: quatro, dois pontinhos, dez.', 'Um relógio digital aparece ao lado marcando 4:10.', 'relógio de ponteiros', 'mostrar o resultado', 'comparar', 'dois-relogios', plano='comparacao'),
    Z('O ponteiro está no dois. Não são dois minutos?', 'conjunto', 'O Zappy aparece no canto do tapete, longe do relógio, e fala.', '', 'relógio', 'tentar o engano comum'),
    detalhe('e', 'Não, Zappy: aquele dois é das horas. Para os minutos, conto de cinco em cinco.', 'Em volta do relógio aparecem 5, 10, 15, ao lado do 1, do 2 e do 3.', 'ponteiros', 'responder ao engano', 'aparecer', 'minutos-em-volta', 'z:pensando'),
    gesto('Conte comigo, de cinco em cinco, até o número seis do relógio.', 'Volta à sala; o relógio parado, com os minutos em volta.', 'contar-dedos', 'relogio', corte=False),
    X('u', 'Cinco, dez, quinze, vinte, vinte e cinco, trinta minutos.'),
   ]),
   C('Quanto falta para a hora', [H, B], 'quarto-da-debinha', {B: 'debinha-casa'},
     ['relogio-digital', 'linha-do-tempo', 'numeral-grande', 'relogio-do-jogo'],
     'o relógio do jogo marcando 3 horas em ponto, com os ponteiros parados', [
    retomar('No relógio, os minutos contam de cinco em cinco.'),
    situar('São duas e quarenta. A Debinha vai ligar para a avó às três horas.', 'Debinha no quarto ao lado de um relógio digital que marca 2:40.', 'b:repouso', 'relógio'),
    V('b', 'Falta muito para as três?', 'conjunto', 'Debinha fala, olhando o relógio; nada mais se mexe.', 'h:escuta/curiosa', 'relógio', 'mostrar o que ela quer saber'),
    prever('Quantos minutos faltam?', 'b'),
    detalhe('n', 'Uma hora tem 60 minutos. Já passaram quarenta. De quarenta até sessenta: dez, vinte.', 'Uma linha do tempo de 0 a 60; quarenta já cheios, dois saltos de dez até o 60.', 'parte cheia', 'completar a hora', 'barra', 'linha-do-tempo'),
    detalhe('p', 'Faltam vinte minutos.', 'O 20 aparece sobre os dois saltos.', 'linha do tempo', 'mostrar o resultado', 'aparecer', 'resposta', 'b:comemorar'),
    detalhe('e', 'E para saber quando uma coisa começou, eu volto no relógio. Acabou às cinco e durou vinte minutos? Volto vinte: começou às quatro e quarenta.', 'Na linha do tempo, um pino sai das 5 horas e volta dois saltos de dez, até 4h40.', 'linha do tempo', 'achar a hora do começo', 'trajeto', 'volta-no-tempo'),
    detalhe('e', 'E cada minuto tem sessenta segundos. Um segundo passa rápido: é o tempo de uma palma.', 'O ponteiro dos segundos dá uma volta; ao lado, duas mãos batem uma palma.', 'linha do tempo', 'mostrar os segundos', 'mover', 'ponteiro-dos-segundos'),
    ponte(28, 'Agora é a sua vez: o relógio marca três horas. Leve os ponteiros até três e vinte e cinco.', 'o relógio de ponteiros em 3 horas.'),
    passar('Em qual número o ponteiro grande vai parar?', 'Os ponteiros não andam.', 'relogio'),
    X('u', 'Comece no doze e conte de cinco em cinco.'),
   ]),
  ]),

 # ───────────── Aula 29 · litro, quilo e metro
 29: dict(
  objetivo='Escolher e juntar medidas de capacidade, massa e comprimento até completar litro, quilo e metro.',
  clipes=[
   C('Quanto cabe em 1 litro', [H, D], 'sala-mesa', {D: 'dede-casa'},
     ['jarra-com-marca', 'copo-de-duzentos', 'caixa-de-leite', 'balanca-de-ponteiro', 'pacote-com-rotulo', 'numeral-grande'],
     'a jarra cheia até a marca e os cinco copos vazios ao lado, enquanto quem assiste repete', [
    situar('O Dedé vai fazer um litro de suco, mas só tem um copo de duzentos mililitros.', 'Dedé à mesa com uma jarra vazia, com a marca de 1 litro, e um copo com a etiqueta 200 mL.', 'd:sentado', 'jarra'),
    prever('Quantos copos cheios completam a jarra?', 'd'),
    detalhe('e', 'Litro e mililitro medem o que cabe. O litro é a medida grande: 1 litro são 1000 mililitros.', 'A etiqueta 1 L da marca vira 1000 mL.', 'copo', 'trocar a unidade', 'troca-estado', 'marca-da-jarra'),
    detalhe('n', 'Um copo, duzentos. Quatrocentos, seiscentos, oitocentos, mil.', 'Cada copo entra na jarra; a água sobe e o número muda.', 'marca', 'contar junto', 'contar', 'copos'),
    detalhe('p', 'Cinco copos enchem a jarra até a marca.', 'A água encosta na marca; cinco copos vazios ao lado.', 'jarra', 'mostrar o resultado', 'aparecer', 'copos'),
    detalhe('e', 'Com o peso é parecido: um quilo são mil gramas. Na feira, você escolhe: uma maçã, em gramas; uma melancia, em quilos.', 'Uma maçã e uma melancia, cada uma na sua balança, com g e kg.', 'jarra', 'ligar ao quilo', 'comparar', 'gramas-e-quilos', plano='comparacao'),
    detalhe('e', 'No rótulo da embalagem está escrito quanto tem. O sal de um biscoito é tão pouquinho que vem em miligramas: mil miligramas formam um grama.', 'Um pacote de biscoito de perto: no rótulo, 200 g e, embaixo, sal 90 mg; os dois acendem na sua vez.', 'pacote', 'ler o rótulo', 'contorno', 'pacote-com-rotulo'),
    gesto('Diga em voz alta: um litro, mil mililitros.', 'Volta à mesa; a jarra cheia, parada.', 'comemorar', 'jarra'),
    X('u', 'Um litro enche o mesmo espaço que mil mililitros.'),
   ]),
   C('Do milímetro ao metro', [H, B, Zp], 'quarto-da-debinha', {B: 'debinha-casa'},
     ['fita', 'regua', 'formiga', 'metro-de-costura', 'jarra-do-jogo'],
     'a jarra do jogo vazia, com a marca de 1 litro e os copos de 500 e de 250 mililitros ao lado', [
    retomar('Um litro são mil mililitros, e um quilo são mil gramas.'),
    situar('A Debinha quer uma fita de um metro para enfeitar a parede, e só tem pedaços de vinte e cinco centímetros.', 'Debinha no quarto com pedaços de fita iguais e uma fita de costura de 1 metro na parede.', 'b:repouso', 'fitas'),
    prever('Quantos pedaços ela precisa emendar?', 'b'),
    detalhe('n', '1 metro são 100 centímetros. Vinte e cinco, cinquenta, setenta e cinco, cem.', 'Os pedaços se emendam embaixo da fita de 1 metro, com a contagem.', 'fita de 1 metro', 'contar junto', 'contar', 'pedacos-de-fita'),
    detalhe('p', 'Quatro pedaços formam um metro.', 'As duas fitas terminam juntas.', 'fitas', 'mostrar o resultado', 'comparar', 'duas-fitas', plano='comparacao'),
    Z('E uma formiga, eu meço em metros?', 'conjunto', 'O Zappy aparece ao lado da parede, longe das fitas, e fala.', '', 'fitas', 'fazer a pergunta de quem assiste'),
    detalhe('e', 'Fica melhor em milímetros, Zappy: são os risquinhos da régua. E 1 centímetro são 10 milímetros.', 'Uma formiga ao lado da régua; os dez risquinhos de um centímetro acendem.', 'régua', 'mostrar o milímetro', 'contar', 'milimetros', 'z:pensando'),
    nomear('Coisa grande, unidade grande. Coisa pequena, unidade pequena.', 'A fita e a formiga paradas.'),
    detalhe('e', 'Para uma sala, uso a trena: é uma fita comprida de medir. Para o peso, a balança. Para o tempo, o relógio.', 'A trena se estica no chão da sala; depois aparecem a balança com uma maçã e o relógio.', 'régua', 'escolher o instrumento', 'aparecer', 'instrumentos'),
    ponte(29, 'Agora é a sua vez: encha a jarra até a marca de um litro. Há copos de quinhentos e de duzentos e cinquenta mililitros.', 'a jarra vazia e os dois tipos de copo.'),
    passar('Qual copo você vai pôr primeiro?', 'Nenhuma água na jarra.', 'jarra'),
    X('u', 'Escolha um copo. Depois veja quanto falta para a marca.'),
   ]),
  ]),

 # ───────────── Aula 30 · chance
 30: dict(
  objetivo='Dizer o que pode sair e classificar em certo, impossível, com mais ou com menos chance.',
  clipes=[
   C('Mais chance não é certeza', [H, B], 'sala-tapete', {B: 'debinha-casa'},
     ['saco-de-pano', 'bola-amarela', 'bola-azul', 'analogia-nuvem'],
     'o saco com três bolas amarelas e uma azul à vista, enquanto quem assiste mostra nos dedos', [
    situar('A Debinha pôs quatro bolas num saco: três amarelas e uma azul. Ela vai tirar uma sem olhar.', 'Debinha no tapete com um saco transparente para quem assiste: três bolas amarelas e uma azul.', 'b:sentado', 'saco', ancora='A Debinha pôs quatro bolas num saco: três amarelas e uma azul.'),
    prever('Que cor tem mais chance de sair?', 'b'),
    detalhe('e', 'Primeiro, o que pode sair: amarela ou azul. São só esses dois resultados de cor.', 'Uma bola amarela e uma azul aparecem ao lado do saco.', 'saco', 'listar o que pode sair', 'copiar', 'resultados'),
    detalhe('p', 'A amarela tem mais chance, porque há três amarelas e só uma azul.', 'As três amarelas acendem; depois, a azul.', 'saco', 'mostrar o resultado', 'comparar', 'bolas'),
    V('b', 'Eu tirei a azul!', 'conjunto', 'Debinha fala, com a bola azul na mão; nada mais se mexe.', 'h:escuta/satisfeita', 'saco', 'mostrar que o menos provável acontece'),
    detalhe('e', 'Pode acontecer! Mais chance não quer dizer certeza. A azul estava no saco, então também podia sair.', 'A bola azul volta ao saco; as quatro bolas à vista.', 'amarelas', 'nomear a ideia', 'mover', 'bola-azul'),
    analogia('É como olhar o céu cheio de nuvens escuras: a chuva tem muita chance, mas pode não vir.', 'uma nuvem escura e um guarda-chuva fechado.'),
    gesto('Mostre nos dedos quantas bolas dão chance para a amarela.', 'Volta ao tapete; o saco parado.', 'contar-dedos', 'saco'),
    X('u', 'Três amarelas. A azul também tem chance.'),
   ]),
   C('Certo e impossível', [H, D, Zp], 'quarto-do-dede', {D: 'dede-casa'},
     ['saco-de-pano', 'bola-verde', 'bola-vermelha', 'saco-do-jogo'],
     'o saco do jogo vazio, com as bolas azuis e vermelhas fora dele', [
    retomar('Quem tem mais bolas no saco tem mais chance de sair.'),
    situar('O Dedé fez outro saco, com cinco bolas, todas verdes.', 'Dedé no quarto com um saco de cinco bolas verdes.', 'd:repouso', 'saco'),
    prever('Se ele tirar uma bola, dá para saber a cor antes?', 'd'),
    detalhe('p', 'Dá! Todas são verdes, então é certo que sai verde.', 'As cinco bolas acendem ao mesmo tempo.', 'saco', 'mostrar o certo', 'contorno', 'bolas'),
    Z('E sair vermelha, tem alguma chance?', 'conjunto', 'O Zappy aparece ao lado da cama, longe do saco, e fala.', '', 'saco', 'fazer a pergunta de quem assiste'),
    detalhe('e', 'Nenhuma, Zappy: não há vermelha nesse saco. Impossível é o que não pode acontecer.', 'Uma bola vermelha aparece fora do saco, com um traço em volta vazio dentro dele.', 'bolas verdes', 'mostrar o impossível', 'lugar-vazio', 'bola-vermelha', 'z:pensando'),
    detalhe('n', 'Se eu puser uma vermelha com as cinco verdes, sair vermelha fica pouco provável, e sair verde, muito provável.', 'A bola vermelha entra no saco, junto das cinco verdes.', 'bolas verdes', 'comparar pouco e impossível', 'mover', 'bola-vermelha'),
    detalhe('e', 'E se fossem cem verdes e uma vermelha? Seria improvável: quase nunca sai, mas pode sair.', 'O saco cresce, cheio de bolas verdes, com uma vermelha no meio.', 'bolas verdes', 'mostrar o improvável', 'troca-estado', 'saco-de-pano'),
    ponte(30, 'Agora é a sua vez: ponha seis bolas no saco, azuis e vermelhas. A azul precisa ter mais chance.', 'o saco vazio e as bolas das duas cores.'),
    passar('De qual cor você vai pôr mais bolas?', 'Nenhuma bola no saco.', 'saco'),
    X('u', 'Antes de testar, compare quantas bolas há de cada cor.'),
   ]),
  ]),

 # ───────────── Aula 31 · pesquisa, tabela e gráfico
 31: dict(
  objetivo='Fazer uma pesquisa, contar cada resposta uma vez, montar o gráfico e comparar as colunas.',
  clipes=[
   C('Da pergunta ao gráfico', [H, B], 'praca', {B: 'debinha-jardineira'},
     ['cartao-de-resposta', 'tabela-de-votos', 'grafico-de-colunas', 'suco'],
     'o gráfico com três colunas, 5, 3 e 2, enquanto quem assiste mostra nos dedos', [
    situar('A Debinha quer saber qual suco a turma prefere e perguntou a cada pessoa.', 'Debinha na praça com uma prancheta e dez cartões misturados, cada um com um suco: laranja, uva ou limão.', 'b:repouso', 'cartões'),
    prever('Como contar sem esquecer nem repetir ninguém?', 'b'),
    detalhe('e', 'Conte cada resposta uma vez só: contou, marca. Cada cartão marcado vira um risquinho na tabela.', 'Um cartão ganha um visto e um risquinho aparece na linha do suco; depois outro.', 'outros cartões', 'mostrar o jeito de contar', 'copiar', 'cartoes'),
    detalhe('n', 'Laranja, cinco. Uva, três. Limão, dois.', 'Os três totais aparecem na tabela, um de cada vez.', 'cartões', 'contar', 'contar', 'tabela'),
    detalhe('e', 'Agora o gráfico: uma coluna para cada suco, um quadradinho para cada resposta.', 'As três colunas crescem, quadradinho por quadradinho.', 'tabela', 'montar o gráfico', 'barra', 'colunas'),
    detalhe('p', 'A coluna mais alta é a da laranja: é o suco que mais aparece. Ele tem a maior frequência. A do limão é a mais baixa: tem a menor frequência.', 'A coluna da laranja acende, e depois a do limão; o título "Suco preferido da turma" aparece em cima.', 'outras colunas', 'mostrar o resultado', 'contorno', 'coluna-laranja'),
    analogia('É como arrumar brinquedos em pilhas: na pilha certa, dá para ver de longe qual tem mais.', 'três pilhas de blocos de alturas diferentes.'),
    gesto('Mostre nos dedos quantas pessoas escolheram uva.', 'Volta à praça; o gráfico parado.', 'contar-dedos', 'colunas'),
    X('u', 'Três pessoas escolheram uva.'),
   ]),
   C('O gráfico responde perguntas', [H, D, Zp], 'sala-mesa', {D: 'dede-casa'},
     ['grafico-de-colunas', 'tabela-de-votos', 'tabela-de-dupla-entrada', 'cartoes-do-jogo'],
     'os doze cartões do jogo misturados e as três colunas vazias', [
    retomar('No gráfico, cada quadradinho é uma resposta.'),
    situar('O Dedé fez outra pesquisa na turma: como cada pessoa vai à escola. Seis vão a pé, quatro de ônibus e duas de bicicleta.', 'Dedé à mesa com um gráfico pronto: a pé 6, ônibus 4, bicicleta 2.', 'd:sentado', 'gráfico'),
    prever('Quantas pessoas vão a pé a mais do que de bicicleta?', 'd'),
    detalhe('n', 'Comparo as duas colunas. Até o dois elas empatam. A do a pé continua: três, quatro, cinco, seis.', 'As duas colunas lado a lado; os quatro quadradinhos que passam acendem na contagem.', 'parte igual', 'comparar as colunas', 'comparar', 'duas-colunas', plano='comparacao'),
    detalhe('p', 'São quatro a mais. A pergunta pede a diferença, não a coluna inteira.', 'O 4 aparece ao lado da parte que passou.', 'colunas', 'mostrar o resultado', 'aparecer', 'diferenca'),
    Z('E quantas pessoas responderam ao todo?', 'conjunto', 'O Zappy aparece na ponta da mesa, longe do gráfico, e fala.', '', 'gráfico', 'fazer a pergunta de quem assiste'),
    detalhe('e', 'Boa, Zappy! Cada pessoa deu uma resposta. Junto as colunas: seis mais quatro mais dois, doze pessoas.', 'As três colunas se empilham numa só, com o 12 ao lado.', 'nomes das colunas', 'achar o total', 'separar-juntar', 'colunas', 'z:celebrando'),
    detalhe('e', 'E se a pergunta falar também da turma? Uso a tabela de dupla entrada: a linha diz o jeito de ir, e a coluna diz a turma.', 'Uma tabela com três linhas (a pé, ônibus, bicicleta) e duas colunas (manhã, tarde): 4 e 2, 1 e 3, 1 e 1. Os nomes das linhas acendem; depois, os das colunas.', 'números da tabela', 'apresentar a tabela', 'aparecer', 'tabela-de-dupla-entrada'),
    detalhe('n', 'A pé e de manhã: sigo a linha, sigo a coluna, e elas se encontram no quatro.', 'A linha a pé e a coluna manhã acendem, e o 4 fica com um contorno.', 'outros números', 'ler o encontro', 'contorno', 'encontro'),
    ponte(31, 'Agora é a sua vez: conte as respostas da turma sobre a fruta preferida e monte o gráfico.', 'os cartões misturados e as três colunas vazias.'),
    passar('Qual fruta você vai contar primeiro?', 'Nenhum cartão marcado.', 'cartoes'),
    X('u', 'Escolha uma fruta e conte cada cartão dela uma vez só.'),
   ]),
  ]),

 # ───────────── Aula 32 · pistas, par e ímpar, verdade
 32: dict(
  objetivo='Usar pistas na ordem certa, separar par de ímpar e testar quem fala a verdade.',
  clipes=[
   C('A pista que vem primeiro', [H, D], 'quarto-do-dede', {D: 'dede-detetive'},
     ['caixa-vermelha', 'caixa-azul', 'caixa-verde', 'cartao-de-pista', 'tabela-de-pistas'],
     'a tabela com um só lugar marcado em cada linha, enquanto quem assiste aponta', [
    situar('O Dedé escondeu um carrinho, uma bola e um pião em três caixas: vermelha, azul e verde.', 'Dedé com lupa, no quarto, diante das três caixas fechadas.', 'd:repouso', 'caixas'),
    detalhe('e', 'Há duas pistas. Uma: a bola não está na caixa azul. Outra: o carrinho está na vermelha.', 'Dois cartões de pista aparecem, um de cada vez.', 'caixas', 'apresentar as pistas', 'aparecer', 'pistas', ancora='Há duas pistas.'),
    prever('Qual pista você usa primeiro?', 'd', plano='detalhe', alvo='pistas'),
    detalhe('n', 'A do carrinho. A pista que só deixa um lugar vem primeiro: carrinho na vermelha.', 'O cartão do carrinho acende; na tabela, a casa carrinho e vermelha ganha um visto, e o resto da linha e da coluna, um xis.', 'outra pista', 'usar a pista forte', 'contorno', 'pista-forte'),
    detalhe('e', 'Agora a bola: a vermelha já tem dono, e a azul não pode. Sobra a verde.', 'Na linha da bola, duas casas ganham xis e a verde ganha um visto.', 'linha do carrinho', 'usar a segunda pista', 'lugar-vazio', 'linha-da-bola'),
    detalhe('p', 'E o pião fica na azul. Cada pista tirou um lugar, até sobrar um só.', 'As três caixas se abrem com os brinquedos dentro.', 'tabela', 'mostrar o resultado', 'troca-estado', 'caixas', 'd:comemorar'),
    analogia('É como montar um quebra-cabeça: você começa pela peça que só cabe num lugar.', 'uma peça de canto entrando no quebra-cabeça.'),
    gesto('Aponte com o dedo a pista que veio primeiro.', 'Volta ao quarto; os dois cartões parados.', 'apontar-d', 'pistas'),
    X('u', 'A pista do carrinho já diz exatamente onde ele fica.'),
   ]),
   C('Par ou ímpar', [H, B, Zp], 'praca', {B: 'debinha-jardineira'},
     ['pessoa-de-papel', 'numeral-grande', 'fila-de-pares', 'analogia-sapatos'],
     'os quatro pares formados e uma figura de papel sozinha, enquanto quem assiste junta os dedos', [
    retomar('Uma boa pista tira lugares até sobrar um só.'),
    situar('A Debinha tem nove bonecos de papel e quer pôr todos em duplas para um desfile.', 'Debinha na praça com nove bonecos de papel numa fila.', 'b:repouso', 'bonecos'),
    prever('Todos vão ter uma dupla?', 'b'),
    detalhe('n', 'Um par, dois pares, três, quatro. E sobrou um.', 'Os bonecos se juntam dois a dois; o nono fica sozinho.', 'pares', 'formar os pares', 'separar-juntar', 'bonecos'),
    detalhe('p', 'Nove é ímpar: sobra um sozinho. Número par não deixa ninguém sozinho.', 'O 9 aparece com o boneco sozinho aceso; ao lado, o 8, com quatro duplas.', 'pares', 'nomear a ideia', 'comparar', 'par-e-impar', plano='comparacao'),
    Z('E se chegar mais um boneco?', 'conjunto', 'O Zappy aparece ao lado de um banco, longe dos bonecos, e fala.', '', 'bonecos', 'propor o caso de fronteira'),
    detalhe('e', 'Boa, Zappy! O que estava sozinho ganha dupla: dez é par. Um a mais troca de ímpar para par.', 'O décimo boneco forma o par que faltava.', 'outros pares', 'responder ao caso', 'mover', 'boneco-novo', 'z:celebrando'),
    analogia('É como sapatos: em número par, cada pé tem o seu companheiro.', 'três pares de sapatos e um pé sozinho.'),
    gesto('Junte os dedos de uma mão com os da outra: dez dedos, cinco pares.', 'Volta à praça; as duplas paradas.', 'palma', 'pares'),
    X('u', 'Cinco pares e nenhum dedo sozinho.'),
   ]),
   C('Quem fala a verdade', [H, D, B], 'sala-mesa', {D: 'dede-casa', B: 'debinha-casa'},
     ['pote-amarelo', 'pote-azul', 'pote-roxo', 'botao', 'placa-de-frase', 'tabela-de-pistas', 'bichos-do-jogo'],
     'a Debinha, o Dedé e o Júlio do jogo longe dos três bichos, com as duas pistas à vista', [
    retomar('Pistas, pares e agora frases: em tudo, a gente testa e tira o que não combina.'),
    situar('O Dedé escondeu um botão num destes três potes, e a Debinha vai achar. Só uma das placas é verdadeira.', 'Dedé e Debinha à mesa com três potes fechados, amarelo, azul e roxo, cada um com uma placa.', 'd:sentado b:sentado', 'potes'),
    detalhe('e', 'Amarelo: o botão está aqui. Azul: o botão não está aqui. Roxo: o botão não está no amarelo.', 'As três placas em destaque, uma de cada vez, na ordem da fala.', 'potes', 'apresentar as placas', 'contorno', 'placas', ancora='Amarelo: o botão está aqui.'),
    prever('Em qual pote está o botão?', 'b', plano='detalhe', alvo='placas'),
    detalhe('n', 'Eu testo um pote de cada vez. Botão no amarelo: a placa amarela e a azul são verdadeiras. São duas, não pode.', 'O botão aparece, transparente, no pote amarelo; as placas amarela e azul ganham um visto, a roxa um xis, e o teste sai da tabela.', 'outros potes', 'testar o amarelo', 'lugar-vazio', 'teste'),
    detalhe('n', 'Botão no roxo: a azul e a roxa são verdadeiras. São duas de novo, não pode.', 'O botão transparente passa ao pote roxo; as placas azul e roxa ganham um visto, a amarela um xis, e o teste sai da tabela.', 'outros potes', 'testar o roxo', 'mover', 'teste'),
    detalhe('p', 'Botão no azul: só a placa roxa é verdadeira. Combinou! O botão está no azul.', 'O botão transparente passa ao pote azul; só a placa roxa ganha um visto; o pote se abre com o botão dentro.', 'outros potes', 'mostrar o resultado', 'troca-estado', 'pote-azul', 'b:comemorar'),
    nomear('Para saber quem fala a verdade, suponha um caso, confira todas as frases e veja se combina.', 'A tabela com os três testes, parada.'),
    ponte(32, 'Agora é a sua vez, com duas pistas e três bichos: gato, cachorro e peixe. O bicho da Debinha mora na água, e o do Dedé não é o gato.', 'a Debinha, o Dedé e o Júlio de um lado e os três bichos do outro.'),
    passar('Qual pista você usa primeiro?', 'Ninguém sai do lugar.', 'pistas'),
    X('u', 'Comece pela pista que deixa uma única possibilidade.'),
   ]),
  ]),
}
