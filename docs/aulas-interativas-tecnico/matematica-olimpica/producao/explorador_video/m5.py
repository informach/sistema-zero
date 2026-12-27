"""Explorador, módulos 5 a 7: aulas 19 a 25 (números até o milhar, reta, contas com troca, vezes, repartir, partes, sólidos).

O conteúdo da BNCC do 2º e do 3º ano e da prova que as aulas 1 a 18 não ensinavam (direção de 24/12/2026)."""
from . import C, F, V, X, Z, Zp
from .pecas import analogia, detalhe, gesto, nomear, passar, ponte, prever, retomar, situar

H, D, B = 'helena', 'dede-crianca', 'debinha-crianca'

AULAS = {
 # ───────────── Aula 19 · números até o milhar
 19: dict(
  objetivo='Ler, montar e comparar números até a casa do milhar pelo valor de cada casa.',
  clipes=[
   C('Quanto vale cada casa', [H, D], 'quarto-do-dede', {D: 'dede-casa'},
     ['figurinha', 'pacote-de-dez-figurinhas', 'caixa-de-cem-figurinhas', 'quadro-de-casas', 'numeral-grande', 'analogia-onze'],
     'o quadro de casas com 1, 3 e 2 e as figurinhas embaixo, enquanto quem assiste mostra nos dedos', [
    situar('Oi! Vem contar as figurinhas do Dedé? Na caixa tem cem. Fora da caixa, tem três pacotes com dez figurinhas em cada um e duas figurinhas soltas.', 'Começar com a Helena no centro. Abrir para o Dedé diante de uma caixa de cem, três pacotes de dez e duas figurinhas soltas.', 'd:repouso', 'figurinhas'),
    prever('Quantas figurinhas ele tem?', 'd'),
    detalhe('n', 'A caixa vale cem. Os três pacotes valem trinta: dez, vinte, trinta. E mais duas soltas.', 'O 100, o 30 e o 2 aparecem embaixo de cada parte, um de cada vez.', 'figurinhas', 'contar junto', 'contar', 'figurinhas'),
    detalhe('p', 'Cem, mais trinta, mais dois: cento e trinta e duas figurinhas.', 'O 132 aparece grande, cada algarismo na cor da sua parte.', 'figurinhas', 'mostrar o resultado', 'aparecer', 'numeral'),
    detalhe('e', 'Agora olhe as casas do número. Da direita para a esquerda: unidades, dezenas e centenas.', 'Um quadro de três casas aparece embaixo do número; o nome de cada casa acende na sua vez.', 'número', 'dar nome às casas', 'contorno', 'quadro-de-casas'),
    detalhe('e', 'O três está na casa das dezenas. Por isso ele vale trinta, não três.', 'O 3 ganha contorno e os três pacotes de dez acendem embaixo dele.', 'outras casas', 'ligar o algarismo ao valor', 'contorno', 'casa-das-dezenas'),
    detalhe('n', 'Vou juntar dez figurinhas soltas num pacote. Dez unidades formam uma dezena. E com dez pacotes eu encho uma caixa. Dez dezenas formam uma centena. Cada casa vale dez vezes a casa da direita.', 'Dez soltas viram um pacote; dez pacotes viram uma caixa.', 'quadro', 'nomear a ideia', 'separar-juntar', 'quadro-de-casas'),
    analogia('Veja o número onze. Os dois algarismos são iguais! O primeiro um vale uma dezena. O último um vale uma unidade. Dez mais um, onze.', 'o número 11. Um pacote de dez sob o primeiro 1 e uma figurinha sob o segundo.'),
    gesto('Mostre junto com o Dedé, nos dedos, quantos pacotes de dez estão fora da caixa de cem.', 'Volta ao quadro de casas, parado, ao lado do Dedé.', 'contar-dedos', 'quadro-de-casas'),
    X('u', 'Três pacotes fora da caixa! Juntos, eles valem trinta figurinhas.'),
   ]),
   C('Qual número é maior', [H, B, Zp, D], 'sala-mesa', {B: 'debinha-casa', D: 'dede-casa'},
     ['album-de-figurinhas', 'quadro-de-casas', 'numeral-grande', 'placa-de-mil', 'pecas-do-jogo'],
     'o quadro de quatro casas do desafio e o zero das dezenas', [
    retomar('Lembra das figurinhas do Dedé? Uma caixa vale cem, um pacote vale dez e uma figurinha solta vale um. Vamos usar essa ideia para comparar dois números.'),
    situar('A Debinha comparou dois álbuns: um tem trezentas e dezoito figurinhas, e o outro, trezentas e oitenta e uma.', 'Debinha à mesa com dois álbuns; em cima de cada um, o 318 e o 381.', 'b:sentado', 'álbuns'),
    prever('Qual álbum tem mais figurinhas?', 'b'),
    Z('O trezentos e dezoito tem um oito no fim. Ele ganha?', 'conjunto', 'O Zappy aparece na ponta da mesa, longe dos álbuns, e fala.', '', 'álbuns', 'fazer a pergunta de quem assiste'),
    detalhe('e', 'Boa pergunta, Zappy! Para comparar, comece pela casa que vale mais. Nas centenas, empate: três e três.', 'Os dois números um embaixo do outro, casa com casa; as centenas ganham contorno.', 'outras casas', 'comparar a casa maior', 'contorno', 'centenas', 'z:pensando'),
    detalhe('p', 'Vamos para as dezenas. Aqui, o oito no fim vale só oito. No outro álbum, o oito vale oito dezenas. São oitenta! Oito dezenas ganham de uma dezena. O álbum com trezentas e oitenta e uma figurinhas tem mais.', 'As dezenas acendem; o 381 cresce um pouco.', 'centenas', 'mostrar o resultado', 'comparar', 'dezenas'),
    detalhe('e', 'Agora, imagine um álbum inteiro com cem figurinhas. Se eu juntar dez álbuns desses, quantas figurinhas vou ter? Vamos contar de cem em cem. Cem, duzentas, trezentas, quatrocentas, quinhentas, seiscentas, setecentas, oitocentas, novecentas, mil! Dez centenas formam um milhar. É uma casa nova, à esquerda da centena.', 'Dez placas de cem se juntam num bloco de mil; a quarta casa aparece à esquerda.', 'outras casas', 'mostrar a casa do milhar', 'separar-juntar', 'casa-do-milhar'),
    detalhe('n', 'E se eu juntar mais quatro pacotes de dez? Fico com mil e quarenta. Um milhar, nenhuma centena, quatro dezenas e nenhuma unidade solta. O zero guarda a casa que está vazia.', 'O 1040 no quadro de quatro casas; os dois zeros piscam nas casas vazias.', 'quadro', 'mostrar o zero', 'lugar-vazio', 'quadro-de-casas'),
    detalhe('n', 'Vamos ver outra troca. O Dedé tem cento e noventa e nove figurinhas. Ele ganhou mais uma. As nove soltas, com mais uma, fecham um pacote de dez. Junto com os nove pacotes que ele já tinha, são dez pacotes. Cabe tudo em mais uma caixa de cem! Agora são duas caixas cheias. Duzentas figurinhas.', 'Dedé volta com a coleção. No quadro, o 199 ganha uma peça solta; as dez soltas viram um pacote, e os dez pacotes viram uma caixa: 200.', 'casas já cheias', 'mostrar as casas virando', 'separar-juntar', 'quadro-de-casas'),
    ponte(19, 'No jogo, monte duzentos e quarenta e três. A placa rosa vale cem. Toque duas vezes no mais da centena. Uma placa, duas placas.', 'quadro do jogo e dois toques no mais da centena.'),
    detalhe('e', 'A barrinha azul vale dez e o quadradinho amarelo vale um. Use o mais para colocar e o menos para tirar. Quando terminar, toque em Conferir. Vai aparecer uma pergunta. Toque na resposta.', 'Sinalizar mais, menos e Conferir. Mostrar o formato das respostas sem escolher.', 'centenas', 'explicar os controles', 'aparecer', 'pecas'),
    detalhe('e', 'Na outra rodada, toque nos números do menor para o maior. Comece pelas centenas. Se empatar, compare as dezenas. Toque em Conferir e pense no que acontece quando você soma um ao número da pergunta.', 'Mostrar os quatro cartões e a ordem começando em 325. Destacar onde conferir e retomar a ideia das trocas.', 'cartões', 'ordenar', 'comparar', 'ordem'),
    detalhe('e', 'No desafio, o cubo roxo vale mil. Monte mil trezentos e cinco. Escute de novo. Um milhar, três centenas e cinco unidades.', 'Quadro de quatro casas. Mostrar o cubo do milhar. Deixar a composição para a criança.', 'casas', 'usar o milhar', 'aparecer', 'milhar'),
    passar('Qual casa vai ficar vazia?', 'Destacar o quadro, sem dar a resposta.', 'pecas'),
    X('u', 'A das dezenas! Deixe o zero ali. Depois de conferir, escolha como se escreve o novo número que aparecer na pergunta.'),
   ]),
  ]),

 # ───────────── Aula 20 · a reta dos números
 20: dict(
  objetivo='Achar, somar e tirar na reta dos números com saltos e dizer de que centena um número está perto.',
  clipes=[
   C('Saltos na reta dos números', [H, B], 'praca', {B: 'debinha-jardineira'},
     ['reta-no-chao', 'bandeirinha', 'numeral-grande', 'analogia-escada'],
     'a reta com os dois saltos grandes e os cinco pequenos marcados, enquanto quem assiste salta com o dedo', [
    situar('Oi! Vem brincar com a Debinha na praça? Ela desenhou uma linha reta no chão. Cada risquinho marca um número. Aqui está o zero. Ali tem uma bandeirinha.', 'Helena ao centro na abertura. Reta no chão da praça partindo do zero. O pino da Debinha está no início e a bandeira fica adiante.', 'b:repouso', 'reta'),
    detalhe('e', 'O pino da Debinha vai do zero até a bandeira. Primeiro, dois saltos grandes, de cem em cem. Depois, cinco saltos pequenos, de dez em dez.', 'Dois arcos grandes e cinco pequenos aparecem sobre a reta, um a um, até a bandeirinha.', 'reta', 'mostrar os saltos', 'trajeto', 'saltos'),
    prever('Que número está na bandeirinha?', 'b'),
    detalhe('n', 'Os saltos contam o número. Vamos voltar ao zero e acompanhar o pino. Cem, duzentos. Agora, de dez em dez. Duzentos e dez, duzentos e vinte, duzentos e trinta, duzentos e quarenta, duzentos e cinquenta.', 'Cada arco acende na sua vez, com o número da chegada embaixo.', 'reta', 'contar junto', 'contar', 'saltos'),
    detalhe('p', 'Achamos o número da bandeira!', 'O 250 aparece na bandeirinha.', 'saltos', 'mostrar o resultado', 'aparecer', 'bandeirinha'),
    detalhe('e', 'Quando o pino vai para a direita, o número aumenta. A gente soma. Para a esquerda, o número diminui. A gente tira.', 'Duas setas na reta, uma para cada lado, com os sinais de mais e de menos.', 'bandeirinha', 'ligar a direção à conta', 'aparecer', 'setas'),
    detalhe('e', 'Estou no duzentos e cinquenta. Quero tirar trinta. Vou dar três saltos de dez para a esquerda. Duzentos e quarenta, duzentos e trinta, duzentos e vinte.', 'Três arcos pequenos voltam do 250 ao 220.', 'reta', 'tirar na reta', 'trajeto', 'saltos-de-volta'),
    analogia('É como uma escada: subir aumenta, descer diminui, e cada degrau conta.', 'uma escada com um número em cada degrau.'),
    F('u', 'Volte ao zero com a Debinha. Com o dedo no ar, siga os dois saltos grandes e os cinco pequenos até a bandeira.', 'conjunto', 'Acompanhar os sete saltos com a Debinha e um dedo na reta da praça.', 'h:escuta/atencao', 'reta', 'passar a vez', alvo='saltos', pausa=6, junto='apontar-d', transicao='corte'),
    X('u', 'Dois de cem e cinco de dez. Chegamos a duzentos e cinquenta.'),
   ]),
   C('Perto de qual centena', [H, D, Zp], 'sala-tapete', {D: 'dede-casa'},
     ['pote-de-botoes', 'reta-numerica', 'numeral-grande', 'pino-do-jogo'],
     'a conta do novo desafio e o primeiro salto, com a resposta para a criança', [
    retomar('Lembra da reta da Debinha? Cada número tem o seu lugar. Hoje vamos descobrir quais ficam pertinho um do outro.'),
    situar('O Dedé contou duzentos e oitenta botões e quer dizer isso de um jeito rápido.', 'Dedé no tapete com um pote de botões; o 280 aparece em cima do pote.', 'd:sentado', 'pote'),
    prever('Duzentos e oitenta fica mais perto de duzentos ou de trezentos?', 'd'),
    detalhe('n', 'Olhe na reta. Do duzentos e oitenta até o trezentos faltam vinte. De volta até o duzentos são oitenta.', 'O 280 na reta entre 200 e 300; um arco curto de 20 e um comprido de 80.', 'reta', 'medir as distâncias', 'comparar', 'distancias'),
    detalhe('p', 'Vinte passos é bem menos que oitenta. Então, duzentos e oitenta fica mais perto de trezentos. Dá para dizer que são quase trezentos botões. Isso é fazer uma estimativa.', 'O 300 acende.', 'distâncias', 'mostrar o resultado', 'contorno', 'trezentos'),
    detalhe('e', 'A reta ajuda até na conta de cabeça. Quarenta e cinco mais dezenove. Salto vinte e volto um. Olhe só! Começo no quarenta e cinco. Mais vinte, chego ao sessenta e cinco. Mas eu queria somar dezenove. Andei um a mais! Volto um e chego ao sessenta e quatro.', 'Um salto grande do 45 ao 65 e um passinho de volta ao 64.', 'reta', 'usar a reta na conta', 'trajeto', 'salto-e-volta'),
    Z('Por que não dar dezenove saltinhos de um?', 'conjunto', 'O Zappy aparece na beira do tapete, longe da reta, e fala.', '', 'reta', 'fazer a pergunta de quem assiste'),
    nomear('Daria certo, Zappy, mas demora mais. Primeiro os saltos grandes, depois os pequenos.', 'A reta parada, com o salto grande e o passinho.'),
    ponte(20, 'Agora é a sua vez. Leve o pino do zero até trezentos e quarenta. Toque no cem com a seta para a direita. O pino chega ao cem. Mais dois toques e ele chega ao trezentos.', 'a reta com o pino no zero. Acompanhar os três toques e o novo valor a cada salto.'),
    detalhe('e', 'Para os saltos pequenos, toque no dez com a seta para a direita. Se passar, volte com a seta para a esquerda. Quando chegar, toque em Conferir. Escolha o número mais perto de trezentos e quarenta.', 'Mostrar cada toque, o excesso, a volta até 340 e as opções de distância.', 'reta', 'corrigir um salto', 'trajeto', 'saltos'),
    detalhe('e', 'Na outra rodada, o número da bandeira é segredo. Conte os saltos de cem, depois os de dez. Quando aparecer Cheguei, toque em Conferir e escolha o número que você descobriu.', 'Mostrar a bandeira e os controles. Esperar o pino chegar e o aviso aparecer.', 'reta', 'contar saltos', 'trajeto', 'bandeira'),
    detalhe('e', 'No desafio, repita a conta do quarenta e cinco mais dezenove. Na reta, avance vinte e volte um. Toque em Conferir. Agora a pergunta muda! É quarenta e cinco mais vinte e nove.', 'Usar as setas de 20 e 1. Mostrar a nova conta separada da anterior.', 'reta', 'aplicar a estratégia', 'trajeto', 'desafio'),
    passar('Para somar vinte e nove, qual salto grande eu posso dar antes de voltar um?', 'Um salto sem valor e um passo de volta.', 'pino'),
    X('u', 'Um salto de trinta! Comece no quarenta e cinco, some trinta e volte um. Agora escolha o resultado.'),
   ]),
  ]),

 # ───────────── Aula 21 · a conta armada, com troca
 21: dict(
  objetivo='Somar e tirar com troca na conta armada e conferir uma conta com a outra.',
  clipes=[
   C('Dez unidades viram uma dezena', [H, B], 'quarto-da-debinha', {B: 'debinha-casa'},
     ['conta-colorida', 'colar-de-dez', 'conta-armada', 'numeral-grande', 'analogia-caixa-de-ovos'],
     'a conta 27 mais 15 pronta, com o 42 embaixo e a dezena da troca acesa, enquanto quem assiste faz o gesto', [
    situar('A Debinha tem vinte e sete contas de fazer colar e ganhou mais quinze.', 'Debinha no quarto com dois colares de dez e sete contas soltas; ao lado, um colar de dez e cinco soltas.', 'b:repouso', 'contas'),
    prever('Com quantas contas ela ficou?', 'b'),
    detalhe('e', 'Eu escrevo um número embaixo do outro: unidade embaixo de unidade, dezena embaixo de dezena.', 'A conta armada aparece: 27 em cima, 15 embaixo, com as casas alinhadas.', 'contas', 'armar a conta', 'aparecer', 'conta-armada'),
    detalhe('n', 'Começo pelas unidades: sete mais cinco, doze. Doze não cabe numa casa só.', 'As doze contas soltas se juntam embaixo das unidades.', 'dezenas', 'somar as unidades', 'separar-juntar', 'unidades'),
    detalhe('e', 'Dez unidades viram uma dezena. Fica o dois nas unidades, e a dezena nova vai para a casa das dezenas.', 'Dez contas soltas viram um colar de dez, que sobe para as dezenas; o 1 aparece em cima delas.', 'duas soltas', 'trocar', 'mover', 'dezena-nova'),
    detalhe('n', 'Agora as dezenas: duas, mais uma, mais a que chegou. Quatro dezenas.', 'Os quatro colares acendem, um de cada vez; o 4 aparece embaixo.', 'unidades', 'somar as dezenas', 'contar', 'dezenas'),
    detalhe('p', 'Ela ficou com quarenta e duas contas.', 'O 42 completo, com os quatro colares e as duas soltas ao lado.', 'tudo', 'mostrar o resultado', 'aparecer', 'resultado', 'b:comemorar'),
    analogia('É como guardar ovos numa caixa de dez: encheu, a caixa toda passa a contar como uma.', 'dez ovos entram numa caixa, que se fecha.'),
    gesto('Junte as duas mãos, com os dez dedos: é uma dezena.', 'Volta ao quarto; a conta parada.', 'palma', 'conta-armada'),
    X('u', 'São dez dedos juntos. Uma dezena!'),
   ]),
   C('Abrir uma dezena para poder tirar', [H, D], 'sala-mesa', {D: 'dede-casa'},
     ['bloquinho', 'barra-de-dez', 'conta-armada', 'numeral-grande', 'blocos-do-jogo'],
     'a conta 38 mais 25 do jogo, com cinco dezenas e treze unidades sem trocar', [
    retomar('Na soma, dez unidades viram uma dezena. Para tirar, às vezes eu faço o contrário.'),
    situar('O Dedé tinha quarenta e três bloquinhos e usou dezoito numa torre.', 'Dedé à mesa com quatro barras de dez e três bloquinhos soltos; uma torre começada ao lado.', 'd:sentado', 'bloquinhos'),
    V('d', 'Só tenho três soltos, como tiro oito?', 'conjunto', 'Dedé fala, olhando os três bloquinhos soltos; nada mais se mexe.', 'h:escuta/curiosa', 'bloquinhos', 'mostrar a dúvida da cena'),
    prever('O que ele pode fazer para conseguir tirar oito unidades?', 'd'),
    detalhe('e', 'Ele abre uma dezena. Ela vira dez unidades: agora são treze soltos e três dezenas.', 'Uma barra de dez se abre em dez bloquinhos, que se juntam aos três; na conta, o 4 vira 3 e o 3 vira 13.', 'outras barras', 'abrir a dezena', 'separar-juntar', 'dezena-aberta'),
    detalhe('n', 'Treze menos oito, cinco. Três dezenas menos uma, duas. Sobraram vinte e cinco.', 'Oito bloquinhos e uma barra saem; o 25 aparece embaixo da conta.', 'o que fica', 'tirar', 'mover', 'o-que-sai'),
    detalhe('p', 'Para conferir, eu junto de novo: vinte e cinco mais dezoito dá quarenta e três. A conta de mais confere a conta de menos.', 'O que saiu volta para perto do que ficou; as duas contas lado a lado.', 'contas', 'conferir', 'comparar', 'duas-contas', plano='comparacao'),
    detalhe('e', 'E você também pode inventar um problema para a conta: alguém tinha um tanto, e uma parte saiu.', 'A conta 43 − 18 vira a história do Dedé: os bloquinhos na mesa e a torre.', 'contas', 'mostrar como se inventa', 'aparecer', 'historia-da-conta'),
    ponte(21, 'Agora é a sua vez: trinta e oito mais vinte e cinco. Já há treze unidades juntas.', 'cinco dezenas e treze unidades, na conta armada.'),
    passar('Cabem treze unidades numa casa só?', 'Nenhuma troca feita.', 'unidades'),
    X('u', 'Procure dez unidades que você possa trocar por uma dezena.'),
   ]),
  ]),

 # ───────────── Aula 22 · vezes
 22: dict(
  objetivo='Ler uma multiplicação como grupos iguais e usar a tabuada para achar o total.',
  clipes=[
   C('Vezes conta grupos iguais', [H, D, Zp], 'quintal', {D: 'dede-casa'},
     ['vaso', 'flor', 'numeral-grande', 'sinal-de-vezes', 'analogia-pacotes'],
     'os três vasos com quatro flores cada, enquanto quem assiste conta nos dedos', [
    situar('O Dedé plantou três vasos, com quatro flores em cada um.', 'Dedé no quintal ao lado de três vasos iguais, quatro flores em cada.', 'd:repouso', 'vasos'),
    prever('Quantas flores são ao todo?', 'd'),
    detalhe('n', 'Os grupos são iguais, então conto de quatro em quatro: quatro, oito, doze.', 'Cada vaso acende na sua vez, com 4, 8 e 12 embaixo.', 'vasos', 'contar junto', 'contar', 'vasos'),
    detalhe('p', 'São doze flores. Três grupos de quatro: três vezes quatro são doze.', 'Embaixo dos vasos aparece 3 × 4 = 12.', 'vasos', 'mostrar o resultado', 'aparecer', 'conta-de-vezes'),
    Z('E se um vaso tiver só duas flores?', 'conjunto', 'O Zappy aparece ao lado da cerca, longe dos vasos, e fala.', '', 'vasos', 'propor o caso de fronteira'),
    detalhe('e', 'Aí não dá, Zappy: os grupos ficam diferentes. Vezes conta grupos iguais.', 'Um vaso com duas flores aparece ao lado, com um sinal de diferente; depois some.', 'três vasos', 'nomear a ideia', 'comparar', 'vaso-diferente', 'z:pensando', plano='comparacao'),
    analogia('É como comprar pacotes: todos têm o mesmo tanto, e basta saber quantos pacotes são.', 'três pacotes iguais de biscoito, com quatro biscoitos em cada.'),
    gesto('Levante um dedo para cada vaso e conte as flores de quatro em quatro.', 'Volta ao quintal; os vasos parados.', 'contar-dedos', 'vasos'),
    X('u', 'Quatro, oito, doze. Chegamos ao terceiro vaso.'),
   ]),
   C('Trocar a ordem não muda o total', [H, B], 'quarto-da-debinha', {B: 'debinha-casa'},
     ['cartela-de-adesivos', 'adesivo', 'sinal-de-vezes', 'tabuada', 'numeral-grande', 'lapis'],
     'as fileiras vazias do jogo e os lápis ao lado, nenhum grupo montado', [
    retomar('Três vezes quatro são três grupos de quatro.'),
    situar('A Debinha tem uma cartela com duas fileiras de seis adesivos.', 'Debinha mostra uma cartela com duas fileiras de seis adesivos.', 'b:repouso', 'cartela'),
    V('b', 'Vou virar a cartela de lado!', 'conjunto', 'Debinha fala, segurando a cartela com as duas mãos; a cartela ainda não girou.', 'h:escuta/satisfeita', 'cartela', 'dizer o que vai fazer'),
    prever('Se ela virar a cartela, o total de adesivos muda?', 'b'),
    detalhe('n', 'Antes, dois grupos de seis: seis, doze. Virada, seis grupos de dois: dois, quatro, seis, oito, dez, doze.', 'A cartela em pé e deitada, lado a lado; as fileiras acendem na contagem.', 'adesivos', 'contar dos dois jeitos', 'contar', 'cartelas', plano='comparacao'),
    detalhe('p', 'Deu doze nos dois. Trocar a ordem não muda o total.', 'Embaixo de cada cartela: 2 × 6 = 12 e 6 × 2 = 12.', 'cartelas', 'mostrar o resultado', 'comparar', 'contas-de-vezes', plano='comparacao'),
    detalhe('e', 'Quem junta essas contas é a tabuada. Na do três, conto de três em três: três, seis, nove, doze. Na do quatro, de quatro em quatro: quatro, oito, doze, dezesseis. A do dois, a do cinco e a do dez seguem o mesmo jeito.', 'As linhas da tabuada do 3 e do 4 aparecem, uma de cada vez, com os saltos; depois a do 2, a do 5 e a do 10.', 'cartelas', 'mostrar a tabuada', 'aparecer', 'tabuada'),
    nomear('Se você esquecer uma conta, monte os grupos e conte aos saltos.', 'A tabuada parada.'),
    detalhe('e', 'E você também pode inventar um problema para a conta. Duas vezes seis: a Debinha tem duas cartelas, com seis adesivos em cada uma. Quantos adesivos são?', 'A conta 2 × 6 vira a história: duas cartelas com seis adesivos.', 'tabuada', 'mostrar como se inventa', 'aparecer', 'historia-da-conta'),
    ponte(22, 'Agora é a sua vez: monte quatro grupos com cinco lápis em cada um.', 'as fileiras vazias e os lápis ao lado.'),
    passar('Quantos lápis vão ser ao todo?', 'Nenhum lápis entra nas fileiras.', 'fileiras'),
    X('u', 'Monte os quatro grupos e conte de cinco em cinco.'),
   ]),
  ]),

 # ───────────── Aula 23 · repartir, metade, dobro, terça parte, triplo
 23: dict(
  objetivo='Repartir em partes iguais e ligar a divisão à metade, à terça parte, ao dobro e ao triplo.',
  clipes=[
   C('O mesmo tanto para cada um', [H, B], 'sala-mesa', {B: 'debinha-casa'},
     ['biscoito', 'prato', 'numeral-grande', 'sinal-de-dividir', 'analogia-cartas'],
     'os três pratos com cinco biscoitos cada, enquanto quem assiste mostra nos dedos', [
    situar('A Debinha quer pôr quinze biscoitos em três pratos, sem que um tenha mais que o outro.', 'Debinha à mesa com quinze biscoitos e três pratos vazios.', 'b:sentado', 'biscoitos'),
    prever('Quantos biscoitos vão em cada prato?', 'b'),
    detalhe('n', 'Um para cada prato, e de novo, até acabar. Cada volta gasta três biscoitos.', 'Os biscoitos vão um a um aos pratos, volta por volta, até a mesa ficar vazia.', 'pratos', 'repartir', 'mover', 'biscoitos'),
    detalhe('p', 'Cinco em cada prato. Quinze dividido em três partes iguais dá cinco.', 'O 5 aparece em cada prato; embaixo, 15 ÷ 3 = 5.', 'pratos', 'mostrar o resultado', 'aparecer', 'pratos'),
    detalhe('e', 'Repartir é dar o mesmo tanto para cada um. E o tanto de um prato é a terça parte de quinze.', 'Um dos três pratos ganha contorno.', 'outros pratos', 'nomear a ideia', 'contorno', 'um-prato'),
    detalhe('e', 'O vezes confere: três pratos de cinco juntam quinze de novo.', 'Os três pratos se juntam; ao lado, 3 × 5 = 15.', 'conta de dividir', 'conferir com o vezes', 'separar-juntar', 'pratos'),
    detalhe('e', 'E se fossem dezesseis biscoitos? Cinco em cada prato, e sobra um. O que sobra se chama resto.', 'Um biscoito a mais aparece ao lado dos três pratos e fica de fora, com contorno.', 'pratos', 'mostrar o resto', 'contorno', 'biscoito-que-sobra'),
    analogia('É como dar as cartas de um jogo: uma para cada, até o monte acabar.', 'cartas indo, uma a uma, para três lugares na mesa.'),
    gesto('Mostre nos dedos quantos biscoitos ficaram em cada prato.', 'Volta à mesa; os pratos parados.', 'contar-dedos', 'pratos'),
    X('u', 'Cada prato ficou com cinco. O biscoito que sobrou fica de fora.'),
   ]),
   C('Metade, dobro e triplo', [H, D, Zp], 'sala-tapete', {D: 'dede-casa'},
     ['carrinho-de-brinquedo', 'caixa-de-brinquedo', 'numeral-grande', 'maca', 'prato'],
     'as doze maçãs do jogo fora dos três pratos vazios', [
    retomar('Repartir em três partes iguais dá a terça parte.'),
    situar('O Dedé tem oito carrinhos e quer guardar a metade numa caixa.', 'Dedé no tapete com oito carrinhos e uma caixa.', 'd:sentado', 'carrinhos'),
    prever('Quantos carrinhos vão para a caixa?', 'd'),
    detalhe('n', 'Metade é repartir em duas partes iguais: quatro para cá, quatro para lá. A metade de oito é quatro.', 'Os oito carrinhos se separam em dois grupos de quatro.', 'caixa', 'achar a metade', 'separar-juntar', 'carrinhos'),
    Z('E o dobro, também reparte?', 'conjunto', 'O Zappy aparece na beira do tapete, longe dos carrinhos, e fala.', '', 'carrinhos', 'fazer a pergunta de quem assiste'),
    detalhe('e', 'É o contrário, Zappy: o dobro de oito são oito e mais oito, dezesseis. O triplo junta três iguais: vinte e quatro.', 'Um segundo grupo de oito aparece ao lado, com o 16; depois um terceiro, com o 24.', 'primeiro grupo', 'mostrar dobro e triplo', 'copiar', 'grupos-de-oito', 'z:celebrando'),
    detalhe('p', 'Então: a metade reparte em dois, e o dobro junta dois iguais.', 'Lado a lado: oito virando quatro e quatro; oito e oito virando dezesseis.', 'tudo', 'nomear a ideia', 'comparar', 'metade-e-dobro', plano='comparacao'),
    detalhe('e', 'E você também pode inventar um problema para a conta: diga o total e quem vai repartir igual.', 'A conta 8 ÷ 2 vira a história dos carrinhos repartidos em dois grupos.', 'grupos', 'mostrar como se inventa', 'aparecer', 'historia-da-conta'),
    ponte(23, 'Agora é a sua vez: reparta doze maçãs em três pratos iguais.', 'doze maçãs e três pratos vazios.'),
    passar('Quantas maçãs vão ficar em cada prato?', 'Nenhuma maçã vai para o prato.', 'pratos'),
    X('u', 'Distribua uma maçã por prato e continue até acabar.'),
   ]),
  ]),

 # ───────────── Aula 24 · partes do inteiro
 24: dict(
  objetivo='Reconhecer metade, terça, quarta, quinta e décima parte de uma figura e de uma coleção.',
  clipes=[
   C('Pedaços iguais têm nome', [H, D], 'sala-mesa', {D: 'dede-casa'},
     ['bolo-retangular', 'faca-de-bolo', 'numeral-grande', 'analogia-chocolate'],
     'o bolo cortado em três pedaços iguais, um deles aceso, enquanto quem assiste aponta', [
    situar('O Dedé quer dividir um bolo com mais duas pessoas, e todos vão ganhar o mesmo tanto.', 'Dedé à mesa diante de um bolo retangular inteiro.', 'd:sentado', 'bolo'),
    detalhe('c', 'Olhe dois jeitos de cortar em três. Em qual deles cada um ganha a terça parte?', 'Dois bolos iguais: um cortado em três pedaços iguais, o outro em três pedaços de tamanhos diferentes.', 'bolos', 'apresentar os dois cortes', 'comparar', 'cortes', plano='comparacao', ancora='Olhe dois jeitos de cortar em três.'),
    prever('Qual bolo foi cortado do jeito certo?', 'd', plano='comparacao', alvo='cortes'),
    detalhe('p', 'O dos pedaços iguais. Só assim cada pedaço é a terça parte do bolo.', 'Os três pedaços iguais deslizam um sobre o outro e batem certinho; um deles acende.', 'outro bolo', 'mostrar o resultado', 'mover', 'pedacos-iguais'),
    detalhe('e', 'O nome da parte diz em quantos pedaços iguais eu cortei. Em dois, metade. Em três, terça parte. Em quatro, quarta parte.', 'Três bolos do mesmo tamanho, cortados em 2, 3 e 4; um pedaço de cada acende com o nome.', 'bolos', 'nomear a ideia', 'aparecer', 'nomes-das-partes'),
    detalhe('n', 'Em cinco, quinta parte. Em dez, décima parte.', 'Mais dois bolos do mesmo tamanho, cortados em 5 e em 10.', 'bolos', 'completar os nomes', 'aparecer', 'quinta-e-decima'),
    analogia('É como uma barra de chocolate: quanto mais gente divide a barra, menor é o pedaço de cada um.', 'a mesma barra dividida em dois e em dez pedaços.'),
    gesto('Aponte com o dedo o pedaço que é a terça parte do bolo.', 'Volta à mesa; o bolo de três pedaços iguais, parado.', 'apontar-d', 'pedacos-iguais'),
    X('u', 'Uma das três partes iguais é a terça parte.'),
   ]),
   C('A parte de uma coleção', [H, B], 'feira', {B: 'debinha-casa'},
     ['morango', 'pote', 'numeral-grande', 'barra-do-jogo'],
     'a barra do jogo com quatro partes iguais, nenhuma pintada', [
    retomar('Cortar em três pedaços iguais dá a terça parte.'),
    situar('Na feira, a Debinha comprou vinte morangos e vai dar a quarta parte deles.', 'Debinha na feira com vinte morangos num pote.', 'b:repouso', 'morangos'),
    V('b', 'Mas eu não vou cortar os morangos!', 'conjunto', 'Debinha fala, protegendo o pote com as mãos; nada mais se mexe.', 'h:escuta/satisfeita', 'morangos', 'mostrar a dúvida da cena'),
    prever('Quantos morangos são a quarta parte de vinte?', 'b'),
    detalhe('n', 'Nem precisa cortar. Quarta parte: reparto os vinte em quatro grupos iguais. Ficam cinco em cada grupo.', 'Os vinte morangos se separam em quatro grupos de cinco.', 'pote', 'repartir a coleção', 'separar-juntar', 'morangos'),
    detalhe('p', 'Um desses grupos é a quarta parte: cinco morangos.', 'Um grupo acende, com o 5 ao lado.', 'outros grupos', 'mostrar o resultado', 'contorno', 'um-grupo'),
    nomear('A parte também pode ser de uma coleção. É só repartir em grupos iguais e pegar um.', 'Os quatro grupos parados.'),
    ponte(24, 'Agora é a sua vez, com uma barra de quatro partes iguais. Pinte a quarta parte dela.', 'a barra com quatro partes iguais, sem pintura.'),
    passar('Quantas dessas partes você vai pintar?', 'Nenhuma parte pintada.', 'barra'),
    X('u', 'Confira se as quatro partes têm o mesmo tamanho antes de pintar.'),
   ]),
  ]),

 # ───────────── Aula 25 · sólidos e planificação
 25: dict(
  objetivo='Reconhecer cubo, bloco retangular, pirâmide, cone, cilindro e esfera, também com a caixa aberta.',
  clipes=[
   C('Rola, escorrega ou tem ponta', [H, B, Zp], 'sala-tapete', {B: 'debinha-jardineira'},
     ['lata', 'chapeu-de-festa', 'caixa-de-presente', 'bola', 'rampa', 'solidos-com-nome'],
     'a lata e o chapéu lado a lado, com os círculos acesos, enquanto quem assiste desenha um círculo no ar', [
    situar('A Debinha fez uma rampa e juntou uma lata, um chapéu de festa, uma caixa e uma bola.', 'Debinha no tapete com uma rampa baixa e os quatro objetos ao lado.', 'b:sentado', 'objetos'),
    prever('Qual desses objetos não rola de nenhum jeito?', 'b'),
    detalhe('p', 'A caixa. Todas as faces dela são planas, então ela só escorrega.', 'A caixa escorrega na rampa; as faces planas acendem.', 'outros objetos', 'mostrar o resultado', 'mover', 'caixa'),
    detalhe('e', 'Cada forma dessas é um sólido e tem nome. A bola lembra a esfera, redonda por todos os lados.', 'A bola e a esfera lado a lado, com o nome.', 'outros objetos', 'dar nome à esfera', 'copiar', 'esfera'),
    detalhe('n', 'A lata lembra o cilindro, e o chapéu, o cone. O cilindro tem dois círculos, e o cone tem um círculo e uma ponta.', 'O cilindro e o cone ao lado dos objetos; os círculos e a ponta acendem na sua vez.', 'outros objetos', 'comparar os dois', 'comparar', 'cilindro-e-cone', plano='comparacao'),
    Z('E a caixa quadradinha igual em todos os lados?', 'conjunto', 'O Zappy aparece no canto do tapete, longe dos objetos, e fala.', '', 'objetos', 'fazer a pergunta de quem assiste'),
    detalhe('e', 'Essa, Zappy, é o cubo: seis faces quadradas iguais. Se as faces forem retângulos, é o bloco retangular.', 'O cubo e o bloco retangular lado a lado, com as faces acesas e os nomes.', 'outros sólidos', 'dar nome aos blocos', 'comparar', 'cubo-e-bloco', plano='comparacao'),
    detalhe('e', 'O cubo e o bloco retangular são prismas: só têm faces planas, a de cima é igual à de baixo, e as dos lados são retângulos. O quadrado também é um retângulo.', 'As faces de cima e de baixo do cubo e do bloco acendem juntas; depois, as dos lados.', 'outras faces', 'dar nome aos prismas', 'contorno', 'faces-iguais'),
    analogia('A pirâmide é como o telhado de uma torre: embaixo, uma base, e em cima, uma ponta só.', 'uma torre com o telhado em pirâmide.'),
    gesto('Desenhe no ar, com o dedo, um círculo do cilindro.', 'Volta ao tapete; a lata e o chapéu parados.', 'apontar-d', 'cilindro-e-cone'),
    X('u', 'O cilindro tem um círculo em cima e outro embaixo.'),
   ]),
   C('A caixa aberta', [H, D], 'quarto-do-dede', {D: 'dede-casa'},
     ['caixa-de-presente', 'planificacao-do-cubo', 'planificacao-da-piramide', 'planificacao-do-cilindro', 'objetos-do-jogo'],
     'o dado, a lata, o chapéu e a bola do jogo longe dos quatro sólidos', [
    retomar('Cubo, cilindro, cone e esfera: cada sólido tem as suas faces.'),
    situar('O Dedé desmontou uma caixinha em forma de cubo e abriu o papelão no chão.', 'Dedé no quarto com um papelão aberto em forma de cruz.', 'd:agachado', 'papelão'),
    prever('Quantos quadrados aparecem no papelão aberto?', 'd'),
    detalhe('n', 'Um em cada lado, quatro. Mais o de cima e o de baixo: seis.', 'Cada quadrado da cruz acende na sua vez, com a contagem até 6.', 'papelão', 'contar junto', 'contar', 'planificacao'),
    detalhe('p', 'São as seis faces do cubo. A caixa aberta mostra todas as faces. É a planificação.', 'O papelão se dobra e volta a ser cubo, e abre de novo.', 'quadrados', 'nomear a ideia', 'troca-estado', 'planificacao'),
    detalhe('e', 'A pirâmide de base quadrada abre num quadrado e quatro triângulos. O cilindro abre em dois círculos e um retângulo. O cone abre num círculo e num pedaço de círculo, como uma fatia de pizza.', 'As três planificações aparecem lado a lado, uma de cada vez, cada uma com o seu sólido.', 'cubo aberto', 'mostrar outras planificações', 'comparar', 'planificacoes', plano='comparacao'),
    detalhe('e', 'Onde duas faces se encontram há uma aresta. Onde as arestas se encontram há uma ponta, o vértice.', 'No cubo montado, uma aresta e um vértice acendem, um de cada vez.', 'cubo', 'dar nome às partes', 'contorno', 'aresta-e-vertice'),
    ponte(25, 'Agora é a sua vez: há um dado, uma lata, um chapéu e uma bola. Leve cada um ao sólido parecido.', 'os quatro objetos de um lado e os quatro sólidos do outro.'),
    passar('Qual deles tem dois círculos iguais?', 'Nenhum objeto sai do lugar.', 'objetos'),
    X('u', 'Compare o alto e a base de cada objeto.'),
   ]),
  ]),
}
