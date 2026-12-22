"""Aplica a revisão de 22/12/2026 na fonte da Faísca (curso.json e faca-voce.json)."""
import json
from pathlib import Path

PASTA = Path(__file__).resolve().parents[2]/'roteiros'

PARTES = {
'olitef-faisca-fundamentos-a01-p01': dict(
    script='''Debinha quer um lápis novo para desenhar, e a loja de brincadeira tem um lápis bem ali. Olha a carteira dela: cada ficha vale um real de faz de conta. Vamos contar juntos? Uma, duas, três, quatro, cinco fichas!

O lápis custa três fichas. Então Debinha entrega uma ficha para a loja, mais uma e mais uma. Agora a loja entrega o lápis para ela. Isso é uma troca: Debinha deu fichas e recebeu o lápis.

E na carteira, quantas fichas ficaram? Aponte com o dedo. Uma, duas! As outras três agora são da loja, por isso Debinha não pode usar essas fichas de novo. Agora é a sua vez de pagar o lápis.''',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[curious]'],
    screenDirection='No "Debinha quer um lápis novo para desenhar", plano conjunto da loja: Debinha diante do balcão com o lápis e a carteira aberta com cinco fichas. No "Vamos contar juntos?", acender uma ficha a cada número falado. No "O lápis custa três fichas", mostrar três lugares vazios no balcão e mover uma ficha por vez, com a carteira e a loja à vista; só depois o lápis passa para a mão de Debinha. No "E na carteira, quantas fichas ficaram?", aproximar a carteira e fazer pausa de três segundos para a criança apontar antes de contar. No "Agora é a sua vez de pagar o lápis", devolver a cena ao começo, com as cinco fichas na carteira e os três lugares do balcão vazios.',
),
'olitef-faisca-fundamentos-a01-p02': dict(
    title='Pagar pelo celular',
    objective='Acompanhar que pagar pelo celular também tira fichas de quem paga e que o celular não cria dinheiro.',
    script='''Sabe quando um adulto paga alguma coisa encostando o celular na maquininha? Parece mágica, mas não é. Debinha tem um celular de faz de conta, e na tela dele cada bolinha azul é uma ficha. Conte comigo: uma, duas, três, quatro, cinco.

O picolé custa duas fichas. Debinha paga pelo celular e, olha só, uma bolinha sai da tela e vai para a loja. A segunda faz o mesmo caminho. O celular não fez bolinha nova. Ele só levou as duas até a loja.

E na tela, quantas bolinhas ficaram? Conte com o dedo, bem devagar. Guarde esse número, porque daqui a pouco é você quem vai pagar pelo celular.''',
    voiceTags=['[curious]', '[interested, animated voice]', '[upbeat, encouraging voice]'],
    screenDirection='No "Sabe quando um adulto paga alguma coisa", mostrar uma mão segurando um celular perto de uma maquininha, sem marca, aplicativo ou número de verdade. No "Debinha tem um celular de faz de conta", trocar para o celular de Debinha em tamanho grande, com cinco bolinhas azuis que acendem uma a uma na contagem. No "O picolé custa duas fichas", mover uma bolinha da tela até a loja e depois a segunda, com a origem e a chegada visíveis. No "E na tela, quantas bolinhas ficaram?", parar a imagem com as bolinhas da tela à vista e fazer pausa de quatro segundos para a criança contar, sem número escrito e sem contagem em voz alta.',
),
'olitef-faisca-fundamentos-a02-p01': dict(
    title='O que ajuda agora?',
    objective='Escolher entre duas opções pelo que a personagem quer fazer agora, quando as fichas só dão para uma.',
    script='''Debinha está desenhando uma casa, mas, ih, a ponta do lápis quebrou! Ela tem três fichas. Na loja tem um lápis por três fichas e uma bola, também por três. Então não dá para levar os dois, e Debinha precisa escolher um.

O que ajuda Debinha a terminar a casa agora? Mostre com o dedo. É o lápis! Com ele, Debinha faz o telhado, e o desenho fica pronto. A bola é legal, mas bola não desenha.

No outro dia, Debinha volta à loja com mais três fichas. Hoje ela quer brincar no quintal com Dedé. Repare: o que ela quer fazer mudou. E agora, o que ajuda mais, o lápis ou a bola?''',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[upbeat, encouraging voice]'],
    screenDirection='No "Debinha está desenhando uma casa", mostrar a folha com a casa sem telhado e o lápis com a ponta quebrada. No "Ela tem três fichas", acender as três fichas de Debinha e mostrar no balcão o lápis e a bola, cada um com três fichas desenhadas ao lado. No "O que ajuda Debinha a terminar a casa agora?", fazer pausa de três segundos para a criança apontar; depois o lápis novo vai para a mão de Debinha e o telhado é traçado. No "No outro dia, Debinha volta à loja", fazer fusão para o quintal com Dedé esperando e terminar com o lápis e a bola lado a lado no balcão, sem escolher nenhum.',
),
'olitef-faisca-fundamentos-a02-p02': dict(
    objective='Comparar o que sobrou em duas compras e prever que usar menos fichas deixa mais na carteira.',
    script='''Lembra do lápis? Debinha tinha cinco fichas, usou três e ficaram duas na carteira. Vou guardar uma foto dessa carteira aqui no canto, para a gente comparar depois.

Hoje Debinha começa de novo com cinco fichas. Só que agora ela quer um picolé, e o picolé custa duas fichas. Repare: da outra vez ela usou três, e hoje vai usar só duas.

Então, o que você acha: hoje vai sobrar mais ou menos fichas do que na foto? Mão para cima é mais, mão para baixo é menos. Mostre com a mão! Guarde a sua ideia, porque daqui a pouco você vai testar.''',
    voiceTags=['[warmly]', '[engaging, energetic, conversational voice]', '[curious]'],
    screenDirection='No "Lembra do lápis?", mostrar de novo a carteira com duas fichas e a loja com três. No "Vou guardar uma foto dessa carteira", encolher essa carteira numa moldura de foto no canto superior esquerdo, onde ela fica até o fim. No "Hoje Debinha começa de novo com cinco fichas", mostrar a carteira cheia e o picolé no balcão com duas fichas desenhadas ao lado, sem mover nenhuma ficha. No "Mão para cima é mais", Helena levanta uma mão. No "mão para baixo é menos", ela abaixa a outra. No "Mostre com a mão!", Helena fica em escuta numa pausa de três segundos, com a foto e a carteira de hoje lado a lado.',
    optionalActivity=dict(
        title='O que saiu e o que ficou',
        format='escolha visual ou objetos',
        reason='Separar fisicamente os grupos deixa ver o que sobrou sem depender de leitura ou de conta de cabeça.',
        instructions='Use quatro tampinhas ou fichas de papel e duas áreas com desenho: carteira e loja. Na primeira rodada, a criança paga três. Na segunda, recomeça com quatro e paga só uma. Antes de mover, pergunte se vai sobrar mais ou menos do que na primeira rodada; o adulto pode mover segundo a indicação da criança.',
        feedback='Na primeira rodada sobra uma; na segunda, sobram três. Para comparar, ponha as duas carteiras lado a lado e faça pares; as tampinhas sem par mostram onde sobrou mais. Não retire a decisão de quem aprende.',
        evidence='Prevê e confere que usar menos deixa mais, comparando por pares numa situação diferente da do vídeo.',
    ),
),
'olitef-faisca-fundamentos-a03-p01': dict(
    script='''Na pracinha tem duas barracas que vendem o mesmo lápis: a barraca do Sol e a barraca da Lua. Olha bem, os dois lápis são iguaizinhos. Então dá para escolher a barraca que pede menos fichas.

Na barraca do Sol, o lápis custa duas fichas. Na barraca da Lua, custa três. Vamos fazer pares, uma ficha de cada lado: um par, mais um par. E uma ficha ficou sozinha, sem par. De que lado ela ficou? Aponte.

Ficou do lado da Lua, então a Lua pede uma ficha a mais, e o Sol pede menos. Mas espera aí: a placa do preço está virando! Se o preço mudar, será que o Sol continua pedindo menos?''',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[excited]'],
    screenDirection='No "Na pracinha tem duas barracas", mostrar as duas barracas lado a lado, a do Sol com um sol no toldo e a da Lua com uma lua, cada uma com o mesmo lápis e nada mais. No "Na barraca do Sol, o lápis custa duas fichas", alinhar as duas fichas do Sol em cima e as três da Lua embaixo, na mesma escala. No "Vamos fazer pares", ligar com um arco uma ficha de cada lado, um par de cada vez, e deixar a terceira ficha da Lua sem arco. No "De que lado ela ficou?", fazer pausa de três segundos para a criança apontar. No "a placa do preço está virando", girar as duas placas até a metade e parar a imagem antes de mostrar qualquer preço novo.',
),
'olitef-faisca-fundamentos-a03-p02': dict(
    script='''Debinha quer comprar uma bola que custa seis fichas, mas ela só tem duas. Então ela desenhou uma trilha com seis lugares, um para cada ficha, e lá no fim fica a bola. As duas fichas que ela já guardou estão nos primeiros lugares.

Hoje chegaram mais duas fichas para Debinha. Ela guarda uma no próximo lugar da trilha, e a outra também. Vamos contar juntos quantas fichas já estão na trilha? Uma, duas, três, quatro.

E quantos lugares ainda estão vazios até a bola? Aponte cada um. Quando a trilha encher, a bola vai ser dela. Guardar um pouco de cada vez é um jeito de chegar lá.''',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[curious]'],
    screenDirection='No "Debinha quer comprar uma bola que custa seis fichas", mostrar a trilha de seis lugares fixos com a bola no fim e duas fichas nos dois primeiros lugares. No "Hoje chegaram mais duas fichas para Debinha", trazer duas fichas de fora da trilha e colocar uma por vez nos lugares seguintes. No "Vamos contar juntos", acender as quatro fichas, uma por número falado. No "E quantos lugares ainda estão vazios até a bola?", fazer os lugares vazios pulsarem e pausar quatro segundos para a criança apontar, sem número escrito e sem preencher nada.',
    optionalActivity=dict(
        title='A trilha até a bola',
        format='sequência visual manipulável',
        reason='Torna visível o que já foi guardado e o que falta, sem exigir um plano abstrato ou um teste de espera.',
        instructions='Desenhe uma trilha com cinco lugares e um brinquedo no fim. Coloque uma ficha no primeiro lugar e entregue mais duas para a criança guardar, uma em cada lugar. Depois pergunte quantos lugares ainda estão vazios. A criança pode apontar, falar, desenhar ou pedir que o adulto mova as fichas.',
        feedback='Com três fichas guardadas, ficam dois lugares vazios. Para conferir, aponte cada lugar vazio contando junto. O adulto nomeia os passos e mantém à vista o antes e o depois.',
        evidence='Relaciona o que já existe ao que falta numa trilha diferente da do vídeo; não avaliar tolerância à espera ou capacidade de ficar sentado.',
    ),
),
'olitef-faisca-fundamentos-a04-p01': dict(
    objective='Reconhecer que a caixa guarda e não cria fichas: uma ficha nova vem de quem a coloca.',
    script='''Debinha tem uma caixa de guardar fichas. Espie lá dentro: tem duas fichas. Agora ela fecha a tampa, e a gente espera um pouquinho. O que você acha, quando abrir, vai ter mais fichas?

Vamos abrir a caixa. Uma, duas. Continuam duas! A caixa guardou as fichas, mas não fez nenhuma ficha nova. Agora olha a mão de Debinha: ela tem mais uma ficha. Siga essa ficha com o dedo até a caixa.

Pronto, agora tem três fichas na caixa. De onde veio a ficha nova? Aponte o lugar onde ela estava antes. A caixa guarda as fichas para depois, e ficha nova só aparece quando alguém coloca.''',
    voiceTags=['[curious]', '[pleased, lively voice]', '[engaging, energetic, conversational voice]'],
    screenDirection='No "Debinha tem uma caixa de guardar fichas", mostrar a caixa aberta com duas fichas e acender uma de cada vez. No "Agora ela fecha a tampa", fechar a tampa da caixa. No "O que você acha, quando abrir", pausar três segundos com a caixa fechada e Helena em escuta, sem som e sem brilho na caixa. No "Vamos abrir a caixa", abrir a tampa e mostrar as mesmas duas fichas, nos mesmos lugares. No "Siga essa ficha com o dedo até a caixa", mover a terceira ficha da mão de Debinha até a caixa por um trajeto pontilhado que fica visível. No "De onde veio a ficha nova?", pausar três segundos para a criança apontar, com o trajeto ainda à vista e sem duplicar a ficha.',
),
'olitef-faisca-fundamentos-a04-p02': dict(
    script='''Debinha guardou uma ficha em cada caixa. Esta caixa abre hoje mesmo. Esta outra tem um cadeado que só abre daqui a três dias. Olha os três sóis no calendário: um sol para cada dia.

Agora passou o carrinho de pipoca, e Debinha quer uma pipoca hoje. Qual caixa ajuda agora? Aponte. A caixa que abre hoje! A do cadeado ainda está fechada, e só abre depois dos três sóis.

Então, para escolher a caixa, a gente olha quando vai precisar da ficha. E quando os três dias passarem, o que vai acontecer com o cadeado? Pense nisso, porque a próxima escolha é sua.''',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[thoughtful]'],
    screenDirection='No "Debinha guardou uma ficha em cada caixa", mostrar as duas caixas iguais, cada uma com uma ficha: a primeira com a tampa solta e a segunda com um cadeado fechado. No "Olha os três sóis no calendário", acender três sóis numa faixa de calendário acima da segunda caixa. No "Agora passou o carrinho de pipoca", o carrinho entra pela direita e para. No "Qual caixa ajuda agora?", Helena fica em escuta numa pausa de três segundos. No "A caixa que abre hoje!", Debinha abre a primeira caixa e pega a ficha, e o cadeado continua fechado. No "E quando os três dias passarem", parar a imagem com o cadeado fechado em detalhe e os três sóis à vista, sem abrir nada.',
    optionalActivity=dict(
        title='Precisa hoje ou depois?',
        format='comparação de duas caixas com cadeado',
        reason='Poder usar o que foi guardado depende de quando a caixa abre; uma comparação concreta com dias desenhados mostra essa relação.',
        instructions='Mostre duas caixas desenhadas, cada uma com uma tampinha: uma abre hoje e a outra tem um cadeado e dois sóis desenhados, porque só abre depois de dois dias. Diga que um boneco precisa da tampinha hoje e pergunte qual caixa ajuda. Depois, cubra os dois sóis com a criança, um de cada vez, e pergunte de novo.',
        feedback='Hoje, só a caixa sem cadeado ajuda. Depois dos dois dias, as duas abrem. Se houver dúvida, volte aos sóis: cada sol coberto é um dia que passou.',
        evidence='Usa o momento da necessidade para justificar a escolha e percebe que, quando o tempo passa, as opções mudam.',
    ),
),
'olitef-faisca-fundamentos-a05-p01': dict(
    objective='Reconhecer que emprestar não é dar: quem recebe emprestado combina quando devolve.',
    script='''Dedé quer comprar um suco, mas está sem fichas. Então ele pede uma ficha emprestada para Debinha. Antes de entregar, Debinha pergunta quando ele vai devolver, e os dois combinam que a ficha volta amanhã.

Hoje, Debinha entrega a ficha. Com quem a ficha ficou agora? Aponte. Com Dedé! Mas a ficha não virou dele, porque emprestar não é dar de presente. Quem empresta combina quando a ficha volta.

Agora o sol se põe e nasce de novo, e chegou o dia combinado. O que você acha: a ficha fica com Dedé ou volta para Debinha? Mostre com o dedo para onde ela vai.''',
    voiceTags=['[warmly]', '[engaging, energetic, conversational voice]', '[curious]'],
    screenDirection='No "Dedé quer comprar um suco", mostrar Dedé diante da barraca de suco e Debinha ao lado com uma ficha na mão. No "os dois combinam que a ficha volta amanhã", Dedé e Debinha apertam as mãos e um sol aparece no calendário. No "Hoje, Debinha entrega a ficha", mover a ficha da mão de Debinha até a mão de Dedé. No "Com quem a ficha ficou agora?", pausar três segundos para a criança apontar. No "Agora o sol se põe e nasce de novo", fazer a passagem do dia com o céu escurecendo e clareando e um segundo sol no calendário. No "Mostre com o dedo para onde ela vai", parar com a ficha na mão de Dedé, sem seta e sem mover a ficha.',
),
'olitef-faisca-fundamentos-a05-p02': dict(
    objective='Seguir o caminho de um empréstimo de brincadeira e indicar quem recebeu as fichas e quem combinou devolver.',
    script='''Lembra da caixa de guardar? A caixa só guarda, e não combina nada com ninguém. Emprestar é diferente, porque quem recebe as fichas combina devolver. Agora olha este prédio: é o governo, que cuida das praças, das ruas e das escolas da cidade.

O governo quer consertar o parquinho da praça e pede fichas emprestadas para as pessoas da cidade. Debinha empresta duas. Siga a seta com o dedo, desde a mão de Debinha. Onde as fichas chegaram?

Então, nessa história, quem recebeu as fichas emprestadas: a caixa ou o governo? E quem combinou devolver? Pense na seta, porque daqui a pouco é a sua vez de mostrar.''',
    voiceTags=['[thoughtful]', '[engaging, energetic, conversational voice]', '[curious]'],
    screenDirection='No "Lembra da caixa de guardar?", mostrar a caixa da aula anterior num canto, parada. No "Agora olha este prédio", apresentar o prédio do governo com a praça e o parquinho quebrado ao lado. No "Debinha empresta duas", mostrar Debinha com duas fichas e desenhar a seta da mão dela até o prédio. No "Siga a seta com o dedo", mover as duas fichas pela seta até a porta do prédio, devagar. No "Onde as fichas chegaram?", pausar três segundos para a criança apontar. No "quem recebeu as fichas emprestadas", deixar a caixa e o prédio lado a lado, com a seta à vista e as fichas paradas no prédio, sem símbolo de combinado e sem resposta escrita.',
),
'olitef-faisca-fundamentos-a06-p01': dict(
    objective='Perceber que o valor de uma participação pode aumentar ou diminuir e que ninguém sabe com certeza como ele vai estar amanhã.',
    script='''Dedé montou uma barraca de limonada, e Debinha ajudou. Por isso ela ganhou este cartão com uma estrela, que mostra que um pedacinho da barraca é dela. Hoje, o cartão vale cinco fichas.

Só que o valor do cartão pode mudar. Num dia de sol, todo mundo quer limonada, e o cartão passa a valer seis fichas. Num dia de chuva, quase ninguém compra, e ele passa a valer quatro. Mostre o caminho em que o cartão vale menos.

E amanhã, vai fazer sol ou vai chover? Ninguém sabe com certeza. Por isso o valor do cartão é um talvez: talvez suba, talvez desça. E aí, dá para prometer que amanhã o cartão vai valer mais?''',
    voiceTags=['[upbeat, welcoming voice]', '[interested, animated voice]', '[thoughtful]'],
    screenDirection='No "Dedé montou uma barraca de limonada", mostrar a barraca com Dedé de avental e Debinha ao lado. No "Por isso ela ganhou este cartão com uma estrela", o cartão aparece na mão de Debinha e a câmera se aproxima dele. No "Hoje, o cartão vale cinco fichas", alinhar cinco fichas ao lado do cartão. No "Só que o valor do cartão pode mudar", abrir dois caminhos a partir do cartão: em cima, um sol com seis fichas; embaixo, uma nuvem de chuva com quatro fichas, na mesma escala das cinco. No "Mostre o caminho em que o cartão vale menos", pausar três segundos com os dois caminhos parados. No "E amanhã, vai fazer sol ou vai chover?", voltar à bifurcação com um ponto de interrogação no céu e os dois caminhos com o mesmo destaque, sem marcar nenhum como certo.',
),
'olitef-faisca-fundamentos-a06-p02': dict(
    script='''Você já foi a uma feira, com barraca de fruta, de verdura e de pastel? As laranjas são o que se vende. E a feira é o lugar onde quem vende encontra quem compra. Uma coisa é o que se vende, e outra coisa é o lugar.

Agora imagine uma feira diferente, onde as pessoas vendem e compram cartões com estrela, como o de Debinha. Debinha leva o cartão dela para vender, e Dedé chega querendo comprar. Os dois se encontram ali, no meio da feira.

Então, nessa feira, o que está à venda? E qual é o lugar onde os dois se encontraram? Aponte uma coisa de cada vez. Depois é a sua vez de mostrar.''',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[upbeat, encouraging voice]'],
    screenDirection='No "Você já foi a uma feira", mostrar uma feira de rua com três barracas e uma pessoa comprando laranjas. No "As laranjas são o que se vende", contornar as laranjas. No "E a feira é o lugar", contornar a feira inteira com outro traço e manter os dois contornos por um instante. No "Agora imagine uma feira diferente", fazer fusão para uma feira de cartões com estrela, com Debinha segurando o cartão de um lado e Dedé chegando do outro. No "Os dois se encontram ali", Debinha e Dedé param frente a frente no meio da feira. No "o que está à venda?", pausar três segundos sem contorno nenhum. No "qual é o lugar onde os dois se encontraram?", pausar outros três segundos, ainda sem contorno.',
),
}

caminho = PASTA / 'curso.json'
curso = json.loads(caminho.read_text(encoding='utf-8'))
curso['presenterAvatar'] = 'Helena'
vistos = set()
for aula in curso['lessons']:
    for parte in aula['parts']:
        novo = PARTES[parte['key']]
        vistos.add(parte['key'])
        # Ordem das chaves preservada; voiceTags entra logo depois de audioScript.
        saida = {}
        for k, v in parte.items():
            saida[k] = novo.get(k, v)
            if k == 'audioScript':
                saida['voiceTags'] = novo['voiceTags']
        parte.clear()
        parte.update(saida)
assert vistos == set(PARTES)
caminho.write_text(json.dumps(curso, ensure_ascii=False, indent=2), encoding='utf-8')

# Faça você
F = {
 (0, 0): dict(depois='Pronto, o lápis é de Debinha! Quantas fichas ficaram na carteira?', ajuste='Ainda falta. Veja os lugares vazios na loja.'),
 (0, 1): dict(prompt='O picolé custa duas fichas. Pague com as bolinhas do celular.', depois='O pagamento chegou! Quantas bolinhas ficaram no celular?', rever='Na tela havia cinco bolinhas. Duas foram para a loja.', hints=['Toque em uma bolinha por vez.', 'Olhe o celular depois do pagamento. Quantas bolinhas ainda estão lá?'], ajuste='A loja precisa receber duas bolinhas. Mande mais uma.', tente='Você contou as que saíram? Conte as que ficaram na tela.', explanation='Ficaram três. O celular não fez bolinha nova, só levou duas para a loja.', excesso='Foram bolinhas demais. Toque na loja para trazer uma de volta.'),
 (1, 0): dict(prompt='Debinha quer terminar o desenho. O que ajuda agora?', depois='Desenho pronto! Agora ela quer brincar no quintal. E agora?', rever='O lápis quebrou. Para terminar a casa, Debinha precisava de outro lápis.', ajuste='A bola rola, mas não desenha. O que faz um risco no papel?', tente='O desenho já ficou pronto. O que ajuda a brincar no quintal?', explanation='Cada coisa ajudou na sua hora. O que ela queria fazer mudou, e a escolha também.'),
 (1, 1): dict(prompt='Hoje o picolé custa duas fichas. Use só duas das cinco.', depois='Da outra vez, sobraram duas. Sobrou mais antes ou agora?', rever='Da outra vez, Debinha usou três das cinco fichas e sobraram duas.', hints=['Toque para separar as fichas usadas.', 'Compare as duas carteiras, uma ficha de cada lado.'], tente='Faça pares. Qual carteira tem uma ficha sem par?', explanation='Agora sobraram três. Usar uma ficha a menos deixou uma a mais.', excesso='Use só duas. Toque nas que passaram para trazer de volta.'),
 (2, 0): dict(prompt='Os lápis são iguais. Qual barraca pede menos fichas?', depois='A placa virou e os preços mudaram! Qual barraca pede menos agora?', rever='No Sol, o lápis custava duas fichas. Na Lua, três. Os lápis eram iguais.', hints=['Faça pares: uma ficha de cada lado.', 'Olhe os preços novos. De que lado sobra uma ficha sem par?'], ajuste='A Lua pede três fichas. Compare com o Sol.', tente='O preço mudou. Faça os pares de novo.', explanation='Desta vez, a Lua pede menos: três é menos que quatro. Vale olhar de novo!'),
 (2, 1): dict(prompt='Debinha já guardou duas fichas. Guarde as duas que chegaram.', depois='Já são quatro! Quantos lugares faltam para completar seis?', rever='A trilha começou com duas fichas. Chegaram mais duas.', hints=['Leve cada ficha nova a um lugar vazio.', 'Agora conte só os lugares que ficaram vazios.'], ajuste='Ainda tem uma ficha para guardar.', tente='Não conte as fichas guardadas. Quantos lugares estão vazios?', explanation='Faltam duas. Com mais duas fichas, a trilha fica completa!'),
 (3, 0): dict(rever='A caixa tinha duas fichas. Debinha colocou mais uma.', tente='A caixa só guarda. Quem trouxe a ficha nova?', explanation='Foi Debinha! A caixa só guardou a ficha que ela trouxe.'),
 (3, 1): dict(prompt='Debinha vai precisar da ficha amanhã. Qual caixa abre a tempo?', depois='Passaram os três dias. Toque numa caixa que já abre.', rever='Uma caixa abre hoje. A outra só abre depois de três dias.', hints=['Procure o cadeado aberto.', 'Os três dias passaram. Olhe os dois cadeados.'], ajuste='Esta só abre daqui a três dias. Amanhã ainda vai estar fechada.', explanation='Agora as duas abrem! Esperar mudou as escolhas de Debinha.'),
 (4, 0): dict(prompt='Dedé pediu uma ficha emprestada. Quem recebe a ficha?', depois='Chegou o dia combinado. Para quem vai a ficha?', rever='Debinha emprestou uma ficha para Dedé. Os dois combinaram o dia de devolver.', hints=['Quem pediu a ficha foi Dedé.', 'Emprestado volta para quem emprestou.'], tente='Emprestar não é dar. A ficha volta para quem emprestou.'),
 (4, 1): dict(prompt='Siga a seta. Quem recebe as fichas emprestadas?', depois='O governo recebeu. Quem combinou devolver?', rever='O prédio é o governo, que cuida da praça. Ele pegou fichas emprestadas e combinou devolver.', hints=['A seta começa em Debinha. Onde ela termina?', 'Quem recebe as fichas emprestadas combina devolver.'], ajuste='A caixa só guarda. Olhe a ponta da seta.', tente='Debinha emprestou. Quem ficou com as fichas?', explanation='O governo recebeu as fichas e combinou devolver. A caixa só guarda.'),
 (5, 0): dict(prompt='O cartão valia cinco. Em que caminho passou a valer menos?', depois='E em que caminho o cartão passou a valer mais?', rever='Um caminho foi de cinco para quatro. O outro, de cinco para seis.', explanation='Talvez suba, talvez desça. Ninguém sabe com certeza o valor de amanhã.'),
 (5, 1): dict(prompt='Na feira dos cartões, mostre o que está à venda.', depois='Achou o cartão! Agora mostre o lugar onde as pessoas se encontram.', rever='O cartão é um pedacinho da barraca. A feira é o lugar onde as pessoas se encontram.', tente='O cartão é o que se vende. Onde as pessoas se encontram?', explanation='O cartão é o que se vende. A feira é o lugar do encontro.'),
}
OBJ = {
 0: 'Pagar com fichas e com bolinhas na tela e mostrar o que ficou disponível.',
 4: 'Acompanhar a entrega e a devolução de um empréstimo e mostrar quem combinou devolver.',
}
cf = PASTA / 'faca-voce.json'
fv = json.loads(cf.read_text(encoding='utf-8'))
for (a, c), mud in F.items():
    caso = fv[a]['casos'][c]
    for k, v in mud.items():
        assert k in caso, (a, c, k)
        caso[k] = v
for a, o in OBJ.items():
    fv[a]['objetivo'] = o
cf.write_text(json.dumps(fv, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print('fonte atualizada')
