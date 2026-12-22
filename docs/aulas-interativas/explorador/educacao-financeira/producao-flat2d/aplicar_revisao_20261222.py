"""Registro da revisão de 22/12/2026 da Educação financeira do Explorador (ver REVIEW.md).

Aplica em roteiros/curso.json o título, o objetivo, a fala, a voz (voiceTags), o Na tela e a mediação de cada
parte revisada, os títulos das aulas e a apresentadora Helena; em roteiros/faca-voce.json, só os textos do Zappy
(nomes Debinha e Dedé e as dicas alinhadas ao vídeo), sem mudar cenas, números nem respostas.

A fonte continua sendo roteiros/curso.json. Este arquivo guarda como a revisão foi feita e permite refazê-la:
rodá-lo de novo sobrescreve esses campos com o texto daqui, então uma edição posterior do curso.json precisa
ser copiada para cá ou este arquivo deixa de ser usado. Uso, na raiz do repositório:
    python docs/aulas-interativas/explorador/educacao-financeira/producao-flat2d/aplicar_revisao_20261222.py
Depois rode faisca_derivados.py --faixa explorador, faisca_pratica.py --explorador e gerar_storyboards.py.
"""
import json
import re
from pathlib import Path

PASTA = Path(__file__).resolve().parent.parent / 'roteiros'

AULAS = {
    1: 'Dinheiro, troca e Pix',
    2: 'Escolher e anotar',
    4: 'Metade e desconto',
    7: 'Notícias da economia',
    11: 'Quem deve e quem protege',
    12: 'Ser dono de um pedacinho',
    13: 'Ler com calma e conferir',
}

P = {}

P['a01-p01'] = dict(
    objective='Perceber que a troca direta pode travar, pagar com fichas e mostrar o que ficou na carteira.',
    voiceTags=['[warmly]', '[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[curious]'],
    script='''Oi! Eu sou a Helena, e este é o nosso curso sobre dinheiro, o mesmo que a gente usa na padaria e na feira. Comigo está o Zappy, o vaga-lume. Dinheiro é só para gastar? Boa pergunta, Zappy! Aqui, você vai pagar e ver o que sobra, comparar preços e juntar fichas para um plano. Primeiro a gente assiste, e depois é você quem brinca. Vamos começar?

Debinha tem uma bola e quer muito um livro de histórias. Dedé tem esse livro, mas não quer a bola, porque ele queria mesmo era um jogo de cartas. E agora, será que essa troca vai dar certo?

Não deu, porque Dedé não quer o que Debinha tem. É aí que o dinheiro ajuda: com ele, Debinha pode comprar o livro na livraria, mesmo que o vendedor não queira bola nenhuma. Aqui cada ficha vale um real de brincadeira, e o livro custa três fichas.

Debinha tem cinco fichas. Ela entrega uma, duas, três fichas para a livraria e leva o livro. E na carteira, quantas fichas ficaram? Duas. Só que Debinha também gostou do jogo de cartas, que custa três fichas. Será que dá para levar?''',
    screenDirection='''No "Oi! Eu sou a Helena", abertura do curso: Helena em plano médio, com uma ficha grande, amarela com estrela, ao lado. No "Dinheiro é só para gastar?", o Zappy entra voando, pousa longe da ficha e fala. No "Aqui, você vai pagar e ver o que sobra", três desenhos entram um por vez, cada um quando é falado: uma ficha indo para um balcão, duas etiquetas lado a lado e um cofrinho com lugares, sem nenhum caso da atividade. No "Vamos começar?", a abertura sai por fusão e o Zappy voa para fora. No "Debinha tem uma bola e quer muito um livro de histórias", plano conjunto na calçada da Vila: Debinha segura a bola e tem um balão com o livro; Dedé segura o livro e tem um balão com o jogo de cartas. No "será que essa troca vai dar certo?", pausa de três segundos com a seta de troca tracejada entre os dois. No "Não deu, porque Dedé não quer o que Debinha tem", a metade da seta que chega a Dedé se apaga. No "Aqui cada ficha vale um real de brincadeira", cortar para a livraria: o livro na prateleira com três contornos de ficha ao lado. No "Debinha tem cinco fichas", mover uma ficha por vez da carteira ao balcão, com origem e chegada à vista; só depois o livro vai para a mão de Debinha. No "E na carteira, quantas fichas ficaram?", aproximar a carteira e fazer pausa de três segundos antes da contagem. No "Será que dá para levar?", o jogo de cartas aparece com três contornos de ficha ao lado das fichas da carteira; a imagem para sem resposta.''',
)

P['a01-p02'] = dict(
    title='Pix: o dinheiro muda de conta',
    objective='Mostrar que o Pix tira dinheiro de uma conta e põe em outra, que o celular só leva a ordem e que o banco guarda o registro.',
    voiceTags=['[curious]', '[interested, animated voice]', '[thoughtful]'],
    script='''Sabe quando um adulto paga alguma coisa pelo celular, com Pix, e nem aparece dinheiro na mão? Parece que o dinheiro sumiu no ar, mas não sumiu. Ele mudou de lugar: saiu de uma conta no banco e foi para outra conta.

Olha a conta de brincadeira da família de Debinha. Cada ficha vale um real, e na conta tem dez fichas. O lanche do passeio custa quatro reais, e um adulto paga com Pix. Uma, duas, três, quatro fichas saem da conta da família e chegam à conta da lanchonete.

Quem guarda o registro dessas contas é o banco. O celular só levou a ordem, e a senha quem digita é o adulto. Agora pense: se o celular desligar depois do Pix, quanto vai ter na conta da família?''',
    screenDirection='''No "Sabe quando um adulto paga alguma coisa pelo celular", inserto desenhado de uma mão adulta com um celular e uma tela de Pix sem marca, banco, nome ou número de verdade. No "Parece que o dinheiro sumiu no ar", meme vetorial de dois segundos: notas com asinhas saindo do celular, riscadas logo depois. No "Ele mudou de lugar", duas caixas de conta, uma de cada lado, ligadas por uma seta. No "Olha a conta de brincadeira da família de Debinha", a conta da família com dez fichas em duas fileiras de cinco e a conta da lanchonete vazia. No "Uma, duas, três, quatro fichas saem da conta da família", cada ficha percorre a seta e acende ao chegar, com origem e chegada à vista. No "Quem guarda o registro dessas contas é o banco", o prédio do banco aparece atrás das duas caixas. No "se o celular desligar depois do Pix", a tela do celular apaga e a imagem para por quatro segundos com as fichas da conta da família à vista, sem número escrito.''',
)

P['a02-p01'] = dict(
    objective='Escolher entre o que protege agora e o que pode esperar, perceber a força de um anúncio e ver que a situação muda a prioridade.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[curious]'],
    script='''Está chovendo na Vila, e Debinha precisa ir a pé até a casa da avó. Na vitrine tem uma capa de chuva do tamanho dela e uma bola nova, com uma placa piscando: desconto na bola! Eu quero a bola nova! Só que as fichas de Debinha dão para uma coisa só. O que ajuda agora?

Querer a bola é natural, e a placa piscando chama mesmo a atenção. Mas Debinha já tem uma bola em casa, e é a capa que impede a roupa de molhar no caminho. Por isso, hoje a capa vem primeiro, e a bola pode esperar.

Uma semana depois, o sol apareceu e o time da Vila vai treinar. O problema é que a bola do time furou. Repare que a situação mudou. E agora, o que faz falta?''',
    screenDirection='''No "Está chovendo na Vila", plano conjunto da rua com chuva: Debinha de capuz improvisado diante da vitrine. No "uma capa de chuva do tamanho dela e uma bola nova", os dois objetos lado a lado na vitrine, do mesmo tamanho. No "uma placa piscando", a placa de desconto pisca uma única vez sobre a bola. No "Eu quero a bola nova!", a Debinha fala, olhando a bola. No "O que ajuda agora?", pausa de três segundos com os dois objetos parados. No "Mas Debinha já tem uma bola em casa", abrir um pequeno retrato da bola no quarto de Debinha. No "é a capa que impede a roupa de molhar", Debinha veste a capa e as gotas escorrem por ela. No "Uma semana depois, o sol apareceu", fusão para a quadra com sol e o time sem bola; a bola furada murcha no chão. No "E agora, o que faz falta?", pausa final de três segundos com a quadra parada.''',
)

P['a02-p02'] = dict(
    title='O que entrou e o que saiu',
    objective='Anotar o que entrou e o que saiu, juntar as saídas e reconhecer o que ficou como saldo.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[curious]'],
    script='''Dedé ganhou oito fichas da avó para o passeio. Para não se perder, ele resolveu anotar tudo numa folha com duas colunas: de um lado o que entrou, do outro o que saiu.

No passeio, o lanche custou três fichas, e depois o suco custou mais duas. Ih, as fichas sumiram! Calma, Zappy: as fichas não somem, elas mudam de coluna, uma de cada vez. E o que ficou na carteira de Dedé tem um nome: saldo.

Com as duas colunas, dá para ver tudo de uma vez. Quantas fichas saíram ao todo? E quantas ficaram? Na volta, Dedé viu um caderno de quatro fichas. Com o saldo que sobrou, será que dá para comprar?''',
    screenDirection='''No "Dedé ganhou oito fichas da avó para o passeio", Dedé com a carteira e oito fichas numa fileira. No "anotar tudo numa folha com duas colunas", a folha aparece com uma seta entrando no alto de uma coluna e uma seta saindo no alto da outra. No "o lanche custou três fichas", três fichas passam da carteira para a coluna do que saiu, uma por vez, com o lanche desenhado ao lado. No "depois o suco custou mais duas", mais duas fichas passam para a mesma coluna, separadas das três por um pequeno espaço. No "Ih, as fichas sumiram!", o Zappy pousa na beirada da folha, longe das colunas, e fala; nenhuma ficha se mexe. No "tem um nome: saldo", contorno nas fichas que ficaram na carteira, sem número. No "E quantas ficaram?", pausa de quatro segundos com a folha inteira à vista. No "Com o saldo que sobrou, será que dá para comprar?", o caderno aparece com quatro contornos de ficha ao lado da carteira e a imagem para por três segundos, sem juntar nada.''',
    optionalActivity=dict(
        title='O que saiu e o que ficou',
        format='escolha visual ou objetos',
        reason='Separar fisicamente os grupos permite observar o saldo sem depender de leitura ou de cálculo mental.',
        instructions='Use sete tampinhas e uma folha com duas colunas desenhadas, uma com seta entrando e outra com seta saindo. Conte que o picolé custou duas e a figurinha, mais três. A criança move cada gasto para a coluna do que saiu; o adulto pode mover segundo a indicação dela. Pergunte quantas saíram ao todo e quantas ficaram. Depois pergunte se dá para comprar um gibi de três.',
        feedback='Saíram cinco e ficaram duas, então o gibi de três não cabe: falta uma. Para conferir, junte o que saiu com o que ficou; volta a dar sete. Se houver dúvida, conte de novo tocando cada tampinha. Não retire a decisão de quem aprende.',
        evidence='Junta duas saídas, reconhece o saldo e decide se uma compra cabe, numa situação diferente da do vídeo.',
    ),
)

P['a03-p01'] = dict(
    title='O preço com tudo junto',
    objective='Comparar duas lojas pelo total, juntando a entrega ao preço, antes de escolher.',
    voiceTags=['[upbeat, welcoming voice]', '[thoughtful]', '[confident, clear, unhurried voice]'],
    script='''Debinha vai fazer um piquenique e quer uma caixa de suco. Ela achou a mesma caixa em duas lojas da Vila. Na loja A custa dez reais, e na loja B custa catorze. Qual parece mais barata?

Dez é menos que catorze, eu levo a da loja A! Espera aí, Zappy, tem uma letra pequena embaixo do preço. A loja A cobra mais seis reais para entregar a caixa em casa, e a loja B entrega sem cobrar nada. A entrega também sai do bolso, então ela entra na conta.

Vamos juntar na loja A: dez e mais seis. Conte comigo a partir do dez: onze, doze, treze, catorze, quinze, dezesseis. A loja B continua em catorze. Agora, com tudo junto, qual loja custa menos? A loja B! Antes de escolher, olhe sempre o preço com tudo junto.''',
    screenDirection='''No "Debinha vai fazer um piquenique", Debinha com uma cesta de piquenique e um balão com a caixa de suco. No "Ela achou a mesma caixa em duas lojas da Vila", duas vitrines lado a lado com a mesma caixa e as letras A e B nos toldos. No "Na loja A custa dez reais", a etiqueta 10 aparece embaixo da caixa da loja A e a etiqueta 14 embaixo da loja B. No "Qual parece mais barata?", pausa de três segundos com as duas etiquetas. No "Dez é menos que catorze, eu levo a da loja A!", o Zappy pousa no toldo da loja A, longe das etiquetas, e fala. No "tem uma letra pequena embaixo do preço", aproximar a etiqueta da loja A e mostrar um caminhãozinho de entrega com 6. No "a loja B entrega sem cobrar nada", o caminhãozinho da loja B com 0. No "Vamos juntar na loja A", um quadro com preço, entrega e total abre uma coluna por vez; na contagem, uma ficha acende a cada número falado depois do dez. No "qual loja custa menos?", pausa de três segundos com os totais 16 e 14 lado a lado. No "A loja B!", contorno no total da loja B.''',
)

P['a03-p02'] = dict(
    objective='Ver quanto falta para uma meta, guardar um pouco por semana e prever quando a meta chega.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[curious]'],
    script='''Dedé quer um livro de dinossauros que custa seis fichas, e ele já guardou duas no cofrinho. Olha o cofrinho com seis lugares: dois estão cheios. Quantas fichas ainda faltam?

Faltam quatro, os quatro lugares vazios. Então Dedé fez um plano. Toda semana eu vou guardar mais duas fichas! O dinheiro que a gente coloca para juntar se chama depósito. Na primeira semana, mais dois lugares se enchem.

Conte os lugares que ainda estão vazios e pense: em que semana o cofrinho fica cheio? E se numa semana Dedé esquecer de guardar, o dia do livro muda?''',
    screenDirection='''No "Dedé quer um livro de dinossauros", Dedé diante da estante da livraria; o livro com seis contornos de ficha. No "Olha o cofrinho com seis lugares", cofrinho transparente visto de frente com seis lugares em fila, dois com ficha. No "Quantas fichas ainda faltam?", pausa de três segundos com os quatro lugares vazios pulsando devagar. No "Toda semana eu vou guardar mais duas fichas!", o Dedé fala, com duas fichas na mão, e uma faixa de calendário com hoje, primeira semana e segunda semana aparece embaixo do cofrinho. No "Na primeira semana, mais dois lugares se enchem", duas fichas entram juntas pela fenda e ocupam o terceiro e o quarto lugares; a primeira semana ganha um traço. No "em que semana o cofrinho fica cheio?", pausa de três segundos com os dois lugares vazios pulsando. No "o dia do livro muda?", uma semana do calendário ganha uma nuvem cinza e nenhuma ficha; a imagem para por três segundos.''',
)

P['a04-p01'] = dict(
    title='Metade de um grupo',
    objective='Repartir um grupo em duas partes iguais, reconhecer a metade e ler 50% numa etiqueta como metade.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[curious]'],
    script='''Debinha e Dedé vão dividir oito fichas da gincana da Vila entre duas equipes, a azul e a verde. Para ser justo, cada equipe precisa receber a mesma quantidade. Como dá para dividir sem errar?

Um jeito bom é dar uma ficha para cada lado, de novo e de novo, até acabar: uma para a azul, uma para a verde, e assim por diante. Pronto, quatro de cada lado. Quando a gente reparte um todo em duas partes iguais, cada parte é a metade. Cinquenta por cento é cinquenta fichas? Não, Zappy: numa etiqueta, cinquenta por cento também quer dizer metade.

Aí chegaram mais duas fichas. Se uma equipe ficar com as duas, as partes continuam iguais? Como você faria para as duas equipes continuarem com a metade?''',
    screenDirection='''No "vão dividir oito fichas da gincana da Vila", oito fichas em fila no meio da mesa; à esquerda um cartão azul com um círculo e à direita um cartão verde com um triângulo, para a cor não ser a única pista. No "Como dá para dividir sem errar?", pausa de três segundos com as fichas no meio. No "dar uma ficha para cada lado", as fichas vão uma para cada lado, alternando, e as de lados opostos ficam alinhadas em pares. No "Pronto, quatro de cada lado", cada grupo acende ficha por ficha. No "cada parte é a metade", um contorno envolve um dos grupos. No "Cinquenta por cento é cinquenta fichas?", o Zappy pousa na beirada da mesa, longe dos grupos, e fala. No "cinquenta por cento", uma etiqueta 50% aparece ao lado do grupo contornado. No "Aí chegaram mais duas fichas", duas fichas entram no meio da mesa e param. No "Como você faria", pausa final de quatro segundos com as duas fichas paradas no meio.''',
)

P['a04-p02'] = dict(
    title='O que a loja tirou do preço',
    objective='Separar o desconto do preço a pagar com fichas e prever o preço com outro desconto.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[upbeat, encouraging voice]'],
    script='''Dedé quer um carrinho que custava dez fichas. Hoje a vitrine tem um cartaz: desconto! Agora o carrinho custa oito. Oba, o carrinho ficou mais barato! Mas, afinal, quanto a loja tirou do preço?

Vamos ver com as fichas. As dez fichas são o preço de antes. Se Dedé vai pagar oito, a gente separa oito de um lado, e as que sobram do outro lado mostram o desconto, o que a loja tirou. Repare que são dois grupos diferentes: um é o que sai do preço e o outro é o que você paga.

No mês seguinte, a loja anuncia outra promoção, de novo sobre as dez fichas: metade de desconto! Se a loja tira metade de dez, quanto Dedé vai pagar?''',
    screenDirection='''No "Dedé quer um carrinho que custava dez fichas", Dedé diante da vitrine; ao lado do carrinho, dez fichas em duas fileiras de cinco. No "desconto!", o cartaz aparece uma vez, sem piscar sem parar. No "Agora o carrinho custa oito", a etiqueta 10 ganha um risco e a etiqueta 8 aparece ao lado. No "Oba, o carrinho ficou mais barato!", o Dedé fala, encostado na vitrine. No "quanto a loja tirou do preço?", pausa de três segundos. No "a gente separa oito de um lado", oito fichas deslizam para a área do que Dedé paga, uma fileira por vez; as outras ficam na área do desconto, marcada com uma tesourinha. No "um é o que sai do preço e o outro é o que você paga", as duas áreas acendem uma depois da outra. No "metade de desconto!", as dez fichas voltam a ficar juntas e um cartaz novo aparece. No "quanto Dedé vai pagar?", pausa final de quatro segundos com as dez fichas juntas, sem separar.''',
)

P['a05-p01'] = dict(
    title='O juro de cada rodada',
    objective='Acompanhar um empréstimo com um juro fixo por rodada e separar o que foi emprestado do que foi acrescentado.',
    voiceTags=['[upbeat, welcoming voice]', '[interested, animated voice]', '[curious]'],
    script='''Sabe quando alguém empresta uma coisa e pede um pouquinho a mais na volta? Na brincadeira da Vila, Dedé pegou dez fichas emprestadas do banco de brincadeira da praça. O combinado é devolver as dez e mais uma ficha a cada rodada que passar. Ué, por que devolver mais do que pegou? Boa pergunta, Zappy! Quem empresta fica um tempo sem as fichas e cobra por isso. Essa ficha a mais se chama juro.

Olha só: depois da primeira rodada, Dedé teria que devolver dez e mais uma, onze. Depois da segunda rodada, chega mais uma ficha de juro: doze. Repare que as dez do começo ficam paradas, e só as fichas novas vão chegando ao lado.

Então, das doze, quantas são de juro? Conte só as fichas que chegaram depois. São duas, uma de cada rodada. Quando o juro tem sempre o mesmo tamanho, porque é calculado sobre as dez do começo, ele se chama juro simples. E se passar mais uma rodada, quanto Dedé vai devolver?''',
    screenDirection='''No "Sabe quando alguém empresta uma coisa", Helena em plano médio, com gesto de apresentar. No "Dedé pegou dez fichas emprestadas", Dedé no balcão do banco de brincadeira; dez fichas azuis em duas fileiras passam para a mão dele. No "Ué, por que devolver mais do que pegou?", o Zappy pousa no balcão, longe das fichas, e fala. No "Essa ficha a mais se chama juro", uma ficha dourada aparece ao lado das dez, com contorno. No "depois da primeira rodada", um quadro com as colunas início, primeira e segunda rodada; na primeira, as dez azuis e uma dourada. No "Depois da segunda rodada", entra mais uma dourada; as dez azuis não se movem. No "das doze, quantas são de juro?", pausa de três segundos com as douradas à vista. No "ele se chama juro simples", as duas douradas ganham o mesmo contorno. No "E se passar mais uma rodada", a coluna da terceira rodada aparece vazia e pulsando; a imagem para por três segundos.''',
)

P['a05-p02'] = dict(
    title='A bola de neve dos juros',
    objective='Comparar uma regra que soma sempre o mesmo com outra em que o que entra depende do que já se juntou, a ideia dos juros compostos.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[thoughtful]'],
    script='''Sabe a bola de neve que desce o morro? Quanto maior ela fica, mais neve gruda nela, e ela cresce cada vez mais depressa. Agora imagine duas trilhas de fichas, as duas começando com duas fichas.

Na trilha de cima, a regra é simples: entram sempre mais duas por rodada. Na trilha de baixo, a regra é de bola de neve: entra um grupo igual ao que já está lá, ou seja, o grupo dobra. Na primeira rodada, em cima entram duas, e embaixo também entram duas, porque havia duas. Deu empate: as duas trilhas ficaram com quatro.

Quando o que entra depende do que já se juntou, como na bola de neve, a gente chama de juros compostos. Essas regras são de brincadeira, só para enxergar a diferença, e não são promessa de ganho. E na próxima rodada, embaixo, quantas fichas vão entrar?''',
    screenDirection='''No "Sabe a bola de neve que desce o morro?", meme vetorial de dois a três segundos: uma bola de neve rolando morro abaixo e crescendo. No "imagine duas trilhas de fichas", duas trilhas horizontais, a de cima marcada com um quadrado e a de baixo com uma estrela, cada uma com duas fichas no início. No "entram sempre mais duas por rodada", duas fichas entram na trilha de cima. No "entra um grupo igual ao que já está lá", o grupo de baixo é copiado por um contorno pontilhado, e o contorno vira ficha. No "Deu empate", as duas trilhas com quatro fichas, alinhadas por pares. No "a gente chama de juros compostos", a bola de neve volta pequena no canto por um instante. No "Essas regras são de brincadeira", um selo de brincadeira aparece no canto do quadro. No "E na próxima rodada, embaixo, quantas fichas vão entrar?", pausa final de quatro segundos com o espaço da próxima rodada vazio nas duas trilhas.''',
    optionalActivity=dict(
        title='Qual grupo serviu de base?',
        format='peças contáveis em duas faixas; um movimento por vez',
        reason='Distingue a regra de soma constante da regra que usa o grupo atual, sem decorar uma fórmula.',
        instructions='Use duas faixas de papel com peças. Na de cima, acrescente sempre duas: 2, depois 4, depois 6. Na de baixo, junte um grupo igual ao que já está lá: 2, depois 4, depois 8. Mostre um movimento por vez e, antes de cada um, peça uma previsão de quantas peças vão entrar em cada faixa.',
        feedback='No primeiro movimento entram duas nas duas faixas. No segundo, a de cima recebe duas e a de baixo recebe quatro, porque a regra de baixo usa o grupo que já está lá, como a bola de neve.',
        evidence='Aponta qual grupo serviu de base e prevê um terceiro movimento; se só copiou, retome a passagem de 4 para 8.',
    ),
)

P['a06-p01'] = dict(
    title='Parcelas são um compromisso',
    objective='Juntar as parcelas, comparar o total com o preço à vista e reconhecer que parcelar é um compromisso com datas.',
    voiceTags=['[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[thoughtful]'],
    script='''Debinha quer uma bicicleta de brinquedo. Na loja, ela custa seis fichas para pagar hoje, de uma vez. Mas tem outro jeito: três parcelas de três fichas, uma por semana. Três fichas por semana é pouquinho! Mas quantas fichas vão sair até o fim?

Vamos juntar as parcelas no calendário. Primeira semana, três. Segunda semana, mais três, seis. Terceira semana, mais três, nove. Parcelando, a bicicleta custa nove fichas, três a mais do que pagando hoje.

E tem mais uma coisa: Debinha leva a bicicleta hoje, mas as próximas semanas já têm fichas combinadas para a loja. Parcela é um compromisso. Por isso, antes de parcelar, vale olhar quanto vai sair ao todo. Agora é a sua vez de juntar as parcelas.''',
    screenDirection='''No "Debinha quer uma bicicleta de brinquedo", Debinha na loja de brinquedos diante da bicicleta. No "ela custa seis fichas para pagar hoje", seis fichas em fila ao lado da etiqueta. No "três parcelas de três fichas", uma faixa de calendário com três semanas, cada uma com três lugares de ficha vazios. No "Três fichas por semana é pouquinho!", a Debinha fala, apontando o calendário. No "quantas fichas vão sair até o fim?", pausa de três segundos. No "Vamos juntar as parcelas no calendário", cada semana se enche com três fichas quando é falada, e um total corre embaixo: 3, 6, 9. No "três a mais do que pagando hoje", as seis fichas à vista ficam alinhadas por pares com as nove; as três sem par ganham contorno. No "Debinha leva a bicicleta hoje", Debinha sai com a bicicleta, e as duas semanas seguintes do calendário continuam com os lugares marcados. No "Agora é a sua vez", a cena volta à loja com a bicicleta, os dois jeitos de pagar e o calendário vazio.''',
)

P['a06-p02'] = dict(
    objective='Ver que, quando o preço sobe, o mesmo dinheiro compra menos e perceber que um preço sozinho não mostra a inflação.',
    voiceTags=['[upbeat, welcoming voice]', '[curious]', '[thoughtful]'],
    script='''Dedé foi à feira com dez fichas para comprar maçãs. Cada maçã custava duas fichas. Então, para cada maçã, ele separa um par de fichas: um par, dois, três, quatro, cinco pares. Couberam cinco maçãs na sacola.

Meses depois, Dedé voltou com as mesmas dez fichas. Mesmas dez fichas, mesmas cinco maçãs! Calma, Zappy: agora cada maçã custa cinco. Com cinco fichas para cada maçã, ele só consegue levar duas. O dinheiro é o mesmo, mas comprou menos maçãs. A gente diz que ele perdeu poder de compra.

Quando muitos preços sobem ao mesmo tempo, isso tem um nome: inflação. E aí vem a pergunta: só olhando a maçã, dá para dizer que tudo na Vila ficou mais caro?''',
    screenDirection='''No "Dedé foi à feira com dez fichas", Dedé na barraca de frutas com dez fichas na mão; as maçãs com a etiqueta 2. No "ele separa um par de fichas", as fichas se juntam em pares e cada par puxa uma maçã para a sacola, um par por número falado. No "Couberam cinco maçãs na sacola", a sacola com cinco maçãs fica no canto esquerdo, como uma foto. No "Meses depois", as folhas do calendário viram; a mesma barraca, agora com a etiqueta 5. No "Mesmas dez fichas, mesmas cinco maçãs!", o Zappy pousa no toldo da barraca, longe da etiqueta, e fala. No "ele só consegue levar duas", as dez fichas formam dois grupos de cinco e cada grupo puxa uma maçã; a sacola de hoje fica ao lado da foto. No "A gente diz que ele perdeu poder de compra", as duas sacolas lado a lado na mesma escala. No "isso tem um nome: inflação", o quadro abre para a feira inteira, com várias barracas e etiquetas sem destaque. No "dá para dizer que tudo na Vila ficou mais caro?", pausa final de quatro segundos com só a etiqueta da maçã destacada e as outras barracas com um ponto de interrogação.''',
)

P['a07-p01'] = dict(
    title='Quem decide a Selic?',
    objective='Reconhecer a Selic como um número de referência dos juros, decidido pelo Copom, e diferente do preço de cada produto.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[curious]'],
    script='''Chegou uma notícia de mentirinha no jornal da Vila: a Selic subiu. Selic é nome de bicho? Bicho não, Zappy! A Selic é um número que serve de referência para os juros, aquele dinheiro a mais que se paga quando se pega emprestado. Quando ela sobe, pegar emprestado tende a ficar mais caro.

Quem decide esse número é um grupo de pessoas do Banco Central chamado Copom. Na notícia, a meta da Selic estava em dez por cento ao ano e passou para doze. É como um ponteiro que andou duas marquinhas para cima.

Agora olhe a padaria da Vila no mesmo dia. O pão custava dois reais ontem e continua custando dois reais hoje, porque quem decide o preço do pão é a padaria. Então, nesta notícia, o que subiu: o pão, a Selic ou os dois? Só a Selic. A notícia não troca a etiqueta do pão na mesma hora.''',
    screenDirection='''No "Chegou uma notícia de mentirinha no jornal da Vila", Debinha abre o jornal da Vila, com um selo de exemplo no canto. No "Selic é nome de bicho?", o Zappy pousa no canto do jornal, longe da palavra Selic, e fala. No "A Selic é um número que serve de referência para os juros", um mostrador com ponteiro aparece ao lado da palavra Selic. No "Quem decide esse número", uma mesa redonda com figurantes adultos sem rosto detalhado, a palavra Copom e o prédio do Banco Central ao fundo, sem brasão. No "estava em dez por cento ao ano e passou para doze", o ponteiro anda de 10% para 12%, marca por marca, com ao ano sempre à vista. No "Agora olhe a padaria da Vila", corte para a padaria: a etiqueta do pão com 2 reais, ontem e hoje lado a lado. No "o que subiu", pausa de três segundos com o mostrador e a etiqueta lado a lado. No "Só a Selic", contorno no mostrador; a etiqueta do pão continua parada.''',
)

P['a07-p02'] = dict(
    title='O que a Vila produziu',
    objective='Separar o que foi produzido hoje do que já existia, conhecer o PIB como a soma do que se produz e perceber que ele não mostra como vive cada família.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[curious]'],
    script='''Hoje a Vila acordou cedo. A padaria fez pão quentinho, e a oficina consertou a bicicleta de Debinha. Minha bicicleta ficou novinha! E Dedé vendeu para um amigo a bola que ele já tinha. Qual dessas coisas já existia ontem?

A bola, porque ela foi feita muito antes e só trocou de dono. Já o pão e o conserto foram feitos hoje. Quando a gente soma o valor de tudo o que um lugar produz num tempo, os produtos e também os serviços, como o conserto, chega a um número chamado PIB. A bola revendida não entra de novo, porque já foi contada quando foi feita.

Agora imagine que este ano a Vila produziu mais do que no ano passado, e o PIB cresceu. Só com esse número, dá para saber se cada família da Vila ganhou mais?''',
    screenDirection='''No "Hoje a Vila acordou cedo", plano conjunto da rua de manhã, com a padaria, a oficina e a calçada. No "A padaria fez pão quentinho", o pão sai do forno. No "a oficina consertou a bicicleta de Debinha", o mecânico aperta a corrente e a bicicleta brilha uma vez. No "Minha bicicleta ficou novinha!", a Debinha fala, segurando a bicicleta. No "Dedé vendeu para um amigo a bola que ele já tinha", a bola passa da mão de Dedé para a do amigo. No "Qual dessas coisas já existia ontem?", pausa de três segundos com as três cenas lado a lado. No "A bola, porque ela foi feita muito antes", a folha do calendário volta a ontem e a bola aparece nela. No "chega a um número chamado PIB", o pão e o conserto entram numa caixa grande com a palavra PIB; a bola fica fora, na folha de ontem. No "este ano a Vila produziu mais", a caixa do PIB cresce. No "dá para saber se cada família da Vila ganhou mais?", três casas com pontos de interrogação, sem dividir nada; pausa final de quatro segundos.''',
)

P['a08-p01'] = dict(
    title='De onde veio o aumento?',
    objective='Mostrar que o dinheiro guardado só aumenta com depósito ou com rendimento e que o cofrinho não cria fichas.',
    voiceTags=['[curious]', '[pleased, lively voice]', '[thoughtful]'],
    script='''Debinha abre o cofrinho e encontra três fichas. Ela traz mais duas na mão e coloca lá dentro. Agora feche os olhos por um instante. Quando ela abrir o cofrinho de novo, quantas fichas você espera encontrar?

Cinco! E de onde veio o aumento? Das duas fichas que Debinha colocou. O cofrinho não fabrica fichas, ele só guarda. Guardar uma parte para usar depois é poupar, e o dinheiro que a gente coloca para guardar se chama depósito.

Num banco, às vezes o dinheiro guardado ganha um pouquinho a mais com o tempo, e esse ganho se chama rendimento. Ele aparece separado, numa linha só dele. No cofrinho de Debinha não tem rendimento. Então, se amanhã ela colocar mais uma ficha, de onde vai vir esse aumento?''',
    screenDirection='''No "Debinha abre o cofrinho e encontra três fichas", o cofrinho aberto na mesa com três fichas; Debinha segura duas na mão. No "coloca lá dentro", as duas fichas entram pela fenda, com origem e chegada à vista, e a tampa fecha. No "Agora feche os olhos por um instante", a tela escurece devagar. No "quantas fichas você espera encontrar?", pausa de três segundos com o cofrinho fechado. No "Cinco!", a tampa abre e as fichas acendem uma por número, as três de antes num grupo e as duas novas noutro. No "O cofrinho não fabrica fichas", meme vetorial de dois segundos: o cofrinho com chapéu de mágico e um X por cima. No "Num banco, às vezes o dinheiro guardado ganha um pouquinho a mais", um extrato desenhado com três linhas: o que tinha, depósito e rendimento. No "No cofrinho de Debinha não tem rendimento", a linha do rendimento fica vazia. No "de onde vai vir esse aumento?", pausa final de três segundos com uma ficha na mão de Debinha, ainda fora do cofrinho.''',
)

P['a08-p02'] = dict(
    title='Dá para usar a tempo?',
    objective='Escolher onde guardar pelo dia em que o dinheiro vai ser usado e conhecer a palavra liquidez.',
    voiceTags=['[upbeat, welcoming voice]', '[curious]', '[thoughtful]'],
    script='''Dedé vai precisar de fichas amanhã, para pagar o passeio. Oba, amanhã tem passeio! Ele guardou fichas em duas caixas. A caixa A abre a qualquer hora. A caixa B tem um cadeado que só abre no dia cinco, e hoje ainda é dia um.

Então, amanhã, qual caixa ajuda Dedé? A caixa A, porque ela já abre. As fichas da caixa B existem, mas ainda estão presas. Conseguir usar o dinheiro na hora em que precisa, sem perder valor, tem um nome: liquidez. A caixa A tem mais liquidez.

Agora mude uma coisa: imagine que o passeio foi adiado para o dia cinco. Se Dedé puder esperar até lá, quais caixas servem?''',
    screenDirection='''No "Dedé vai precisar de fichas amanhã", Dedé com o bilhete do passeio, desenhado com um ônibus. No "Oba, amanhã tem passeio!", o Dedé fala e mostra o bilhete. No "Ele guardou fichas em duas caixas", duas caixas iguais: a A com a tampa aberta e a letra A, a B com cadeado e a letra B. No "hoje ainda é dia um", uma faixa de calendário com hoje, amanhã e dia cinco; hoje destacado. No "qual caixa ajuda Dedé?", o destaque passa para amanhã; pausa de três segundos com as duas caixas paradas. No "A caixa A, porque ela já abre", Dedé tira fichas da caixa A. No "As fichas da caixa B existem, mas ainda estão presas", as fichas aparecem por uma janelinha da caixa B, com o cadeado fechado. No "tem um nome: liquidez", a palavra liquidez aparece junto da caixa A. No "imagine que o passeio foi adiado para o dia cinco", o bilhete do passeio desliza no calendário até o dia cinco. No "quais caixas servem?", pausa final de quatro segundos com o calendário no dia cinco e o cadeado ainda fechado.''',
    optionalActivity=dict(
        title='Precisa amanhã ou depois?',
        format='comparação de duas caixas desenhadas e uma faixa de calendário',
        reason='Poder usar o dinheiro é uma relação de tempo; dias contados no calendário deixam a liquidez concreta.',
        instructions='Desenhe duas caixas com fichas e uma faixa de calendário com hoje e mais quatro dias. A caixa A abre a qualquer hora; a caixa B tem um cadeado que só abre no quarto dia. Conte que o dinheiro é para amanhã e pergunte qual caixa serve. Depois mude: o dinheiro só vai ser usado no quinto dia.',
        feedback='Para amanhã, só a caixa A serve, porque a B ainda está trancada. Para o quinto dia, as duas servem, porque o cadeado da B já abriu. Mudar o dia em que se precisa pode mudar a escolha.',
        evidence='Usa o dia da necessidade para justificar e percebe que, quando o prazo muda, a comparação muda.',
    ),
)

P['a09-p01'] = dict(
    objective='Reconhecer, com a legenda, três regras de renda fixa: número já fixado, número que acompanha uma referência e a mistura dos dois.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[thoughtful]'],
    script='''Quando alguém empresta dinheiro, combina antes como ele vai voltar, com juros. Esse tipo de combinado se chama renda fixa. Debinha abriu três envelopes. No primeiro está escrito: nove por cento ao ano. Esse número fica preso desde o começo, como num cadeado, e essa regra se chama prefixada.

No segundo envelope, o juro acompanha um número que pode mudar, como um ponteiro que sobe e desce. No cartão, esse número se chama CDI, e a regra se chama pós-fixada. No terceiro, aparecem as duas coisas juntas: uma parte que acompanha os preços e uma parte presa. Essa mistura é a regra híbrida.

Os nomes ficam na legenda, para você consultar quando quiser. Mas saber a regra garante que tudo vai dar certo? Não garante, porque quem pegou emprestado pode não conseguir pagar. Agora é a sua vez de ligar cada cartão à sua regra.''',
    screenDirection='''No "Quando alguém empresta dinheiro", uma ficha vai de uma mão a outra e volta com uma ficha a mais, por um trajeto em arco. No "Debinha abriu três envelopes", três envelopes fechados numa mesa. No "No primeiro está escrito: nove por cento ao ano", o primeiro envelope abre com um cartão 9% ao ano e um cadeado ao lado. No "essa regra se chama prefixada", a legenda abre na lateral com o cadeado e a palavra prefixada. No "No segundo envelope, o juro acompanha um número que pode mudar", o segundo cartão mostra CDI e um ponteiro que oscila; a legenda ganha o ponteiro e a palavra pós-fixada. No "No terceiro, aparecem as duas coisas juntas", o terceiro cartão mostra o ponteiro e o cadeado juntos; a legenda ganha a palavra híbrida. No "Mas saber a regra garante que tudo vai dar certo?", pausa de três segundos com os três cartões. No "quem pegou emprestado pode não conseguir pagar", a seta de volta fica tracejada, com um ponto de interrogação. No "Agora é a sua vez", os três cartões ficam soltos sobre a mesa e a legenda continua aberta.''',
)

P['a09-p02'] = dict(
    title='Cartões de preços e de juros',
    objective='Separar, com a legenda, os nomes que acompanham preços dos que acompanham juros e escolher qual serve para acompanhar a cesta de compras.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[upbeat, encouraging voice]'],
    script='''O jornal da Vila trouxe uns cartões com letras juntas, como IPCA e CDI. Parece sopa de letrinhas! Mas cada cartão é o nome de um número que alguém acompanha, e esses números são de dois tipos.

Alguns acompanham os preços, como o da maçã, o do pão e o da passagem de ônibus. Na legenda, eles ficam com o desenho de uma cesta de compras. Outros acompanham os juros e ficam com o desenho de um ponteiro. Lembra da Selic, da notícia do Copom? Ela é do grupo do ponteiro.

Você não precisa decorar essas letras, porque a legenda fica aberta o tempo todo. Agora imagine que Debinha quer saber se a cesta de compras da família ficou mais cara. Em qual grupo ela deve procurar?''',
    screenDirection='''No "O jornal da Vila trouxe uns cartões com letras juntas", quatro cartões saem do jornal, misturados: CDI, IPCA, IGP-M e Selic. No "Parece sopa de letrinhas!", a Debinha fala; meme vetorial de dois segundos: as letras dos cartões boiando numa tigela de sopa. No "esses números são de dois tipos", dois espaços vazios abrem na mesa, um com a cesta de compras e outro com o ponteiro. No "Alguns acompanham os preços", a cesta se enche de desenhos de maçã, pão e passagem de ônibus. No "Outros acompanham os juros", o ponteiro oscila. No "Ela é do grupo do ponteiro", só o cartão Selic desliza para o espaço do ponteiro; os outros três continuam soltos. No "a legenda fica aberta o tempo todo", a legenda aparece na lateral, só com os desenhos da cesta e do ponteiro. No "Em qual grupo ela deve procurar?", pausa final de quatro segundos com os três cartões ainda soltos.''',
)

P['a10-p01'] = dict(
    title='Poupar e poupança',
    objective='Distinguir o hábito de poupar da caderneta de poupança e ler num calendário quando o rendimento chega.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[thoughtful]'],
    script='''Poupar é guardar uma parte para usar depois, e isso dá para fazer até com um cofrinho em casa. Então poupar e poupança são a mesma coisa? Os nomes são parecidos, Zappy, mas são coisas diferentes. A poupança, ou caderneta de poupança, é um jeito de guardar dinheiro no banco, com uma regra própria.

Olha a regra da poupança no calendário. Um adulto da família de Dedé guardou dinheiro na poupança no dia cinco. O rendimento, aquele ganho a mais, só chega no dia cinco do mês seguinte. Esse dia se chama aniversário da poupança.

E se a família precisar tirar o dinheiro antes, no dia vinte? Pode tirar, sim. Mas, como o aniversário ainda não chegou, leva só o que guardou, sem o rendimento daquele mês. Então são duas perguntas diferentes: quando dá para tirar e quando o rendimento chega. Agora é a sua vez de olhar o calendário.''',
    screenDirection='''No "Poupar é guardar uma parte para usar depois", Debinha coloca uma ficha no cofrinho, em casa. No "Então poupar e poupança são a mesma coisa?", o Zappy pousa perto do cofrinho e fala. No "Os nomes são parecidos", as palavras poupar e poupança lado a lado, com o cofrinho embaixo de uma e a caderneta embaixo da outra. No "A poupança, ou caderneta de poupança", um cartão do banco com o desenho de uma caderneta. No "Olha a regra da poupança no calendário", um calendário de dois meses com o dia cinco marcado nos dois. No "guardou dinheiro na poupança no dia cinco", fichas entram na caderneta no primeiro dia cinco. No "Esse dia se chama aniversário da poupança", um pequeno bolo desenhado aparece no dia cinco do mês seguinte. No "no dia vinte?", o destaque para no dia vinte; pausa de três segundos. No "leva só o que guardou", as fichas saem da caderneta no dia vinte, e o bolo continua lá na frente, sem ganho. No "Agora é a sua vez", o calendário fica inteiro à vista.''',
)

P['a10-p02'] = dict(
    title='Emprestar ao Tesouro',
    objective='Seguir a seta de um título público até quem recebe o empréstimo e reconhecer que os títulos têm prazos e objetivos diferentes.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[thoughtful]'],
    script='''Sabe a escola pública, o posto de saúde e a pracinha da Vila? Quem cuida deles é o governo. E, às vezes, o governo precisa de dinheiro emprestado para fazer essas coisas.

Um jeito de emprestar para o governo é comprar um título do Tesouro Nacional. Olha a seta: o dinheiro sai da família e vai até o prédio do Tesouro. No combinado tem uma data, e nessa data o dinheiro volta com juros.

Tem títulos com objetivos diferentes. Um deles, o Educa Mais, ajuda a família a juntar dinheiro hoje para pagar os estudos lá na frente, durante cinco anos. Outros pagam por mais tempo. Agora siga a seta de novo: nessa história, quem recebeu o empréstimo e combinou devolver?''',
    screenDirection='''No "Sabe a escola pública, o posto de saúde e a pracinha da Vila?", os três desenhos aparecem um por vez numa rua da Vila. No "Quem cuida deles é o governo", um prédio com escadaria e colunas, sem bandeira, brasão ou texto, liga-se aos três por linhas finas. No "Um jeito de emprestar para o governo é comprar um título do Tesouro Nacional", um cartão de título aparece na mão de um adulto da família de Debinha. No "Olha a seta", uma seta sai da família carregando fichas e chega ao prédio, desenhada por contorno progressivo. No "No combinado tem uma data", um calendário com uma data marcada e uma seta de volta tracejada, com uma ficha a mais. No "Tem títulos com objetivos diferentes", duas linhas do tempo, uma curta com um capelo de formatura e outra comprida. No "durante cinco anos", a linha curta ganha cinco marcas. No "quem recebeu o empréstimo e combinou devolver?", volta ao plano da seta; pausa final de quatro segundos, sem contorno em ninguém.''',
)

P['a11-p01'] = dict(
    objective='Seguir a seta de cada cartão até quem recebeu o dinheiro e separar o empréstimo, que precisa ser devolvido, da participação, que é um pedacinho da empresa.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[curious]'],
    script='''Debinha quer descobrir quem combinou devolver o dinheiro em três cartões. No primeiro está escrito CDB. Siga a seta: o dinheiro vai da pessoa para o banco. Então, no CDB, quem pegou emprestado e combinou devolver foi o banco.

No segundo cartão está escrito debênture. Aqui a seta vai até uma empresa, a fábrica de bicicletas da Vila. É outro empréstimo, e quem combinou devolver é a empresa.

O terceiro cartão é diferente, porque uma ação não é empréstimo: é um pedacinho da empresa, como uma fatia de uma pizza. Ninguém combinou devolver o dinheiro de quem comprou a fatia. Agora é a sua vez de separar os cartões: quais são empréstimo e qual é participação?''',
    screenDirection='''No "Debinha quer descobrir quem combinou devolver o dinheiro", Debinha com três cartões em leque. No "No primeiro está escrito CDB", o cartão CDB vai para o centro. No "Siga a seta", uma seta sai da mão de um adulto carregando fichas e chega ao prédio do banco, sem logotipo. No "quem pegou emprestado e combinou devolver foi o banco", uma seta de volta tracejada sai do banco em direção à pessoa. No "No segundo cartão está escrito debênture", o cartão debênture vai para o centro; a seta chega a uma fábrica de bicicletas, com a seta de volta tracejada. No "O terceiro cartão é diferente", o cartão ação aparece com a fábrica dividida em fatias e uma fatia destacada, sem seta de volta. No "como uma fatia de uma pizza", meme vetorial de dois segundos: uma pizza com uma fatia saindo. No "quais são empréstimo e qual é participação?", pausa final de três segundos com os três cartões soltos e dois espaços vazios, um com a seta de volta e outro com a fatia.''',
)

P['a11-p02'] = dict(
    title='Uma proteção com regras',
    objective='Reconhecer que a proteção do FGC vale para alguns produtos, dentro de regras e limites, e que estar na vitrine de um banco não basta.',
    voiceTags=['[curious]', '[thoughtful]', '[upbeat, encouraging voice]'],
    script='''Lembra do CDB, em que o banco combinou devolver? E se o banco quebrar e não conseguir pagar? Para alguns produtos, como o CDB, existe uma proteção chamada FGC. Ela funciona como um escudo: se o banco não conseguir pagar, o FGC devolve o dinheiro até um limite.

Só que esse escudo não protege tudo. Ele vale para certos produtos, em certos lugares e até um certo valor, e essas regras ficam escritas. Se um produto está fora das regras, o escudo não cobre.

Na vitrine de um banco da Vila aparecem vários cartões juntos: um CDB, um depósito numa cooperativa e uma ação. Será que todos ficam protegidos pelo escudo só porque estão na mesma vitrine?''',
    screenDirection='''No "Lembra do CDB", o cartão CDB com a seta de volta tracejada do banco. No "E se o banco quebrar e não conseguir pagar?", a seta de volta se apaga; pausa de três segundos. No "existe uma proteção chamada FGC", um escudo com as letras FGC cobre o cartão CDB. No "Só que esse escudo não protege tudo", o escudo encolhe até o tamanho do cartão. No "essas regras ficam escritas", uma folha de regras com três ícones em linha (produto, lugar e limite), sem texto miúdo. No "Na vitrine de um banco da Vila", uma vitrine com três cartões lado a lado, CDB, depósito na cooperativa e ação, nenhum com escudo. No "Será que todos ficam protegidos pelo escudo", pausa final de quatro segundos com o escudo parado acima da vitrine, sem cobrir nenhum cartão.''',
)

P['a12-p01'] = dict(
    title='Um pedacinho da empresa',
    objective='Reconhecer a ação como um pedacinho de uma empresa cujo preço pode subir ou cair, sem promessa de ganho.',
    voiceTags=['[upbeat, welcoming voice]', '[interested, animated voice]', '[thoughtful]'],
    script='''Lembra da fatia de pizza? Uma ação é um pedacinho de uma empresa. Imagine que a sorveteria da Vila foi dividida em muitos pedacinhos, e Debinha comprou um por dez fichas. Agora eu sou dona da sorveteria! Dona de uma partezinha, Debinha.

Só que o preço desse pedacinho pode mudar. Se chega o verão e a sorveteria vende muito, as pessoas podem querer pagar mais por ele, doze fichas. Se vem o frio e ela vende pouco, o preço pode cair para oito. Num caminho subiu, no outro caiu. Qual dos dois mostra uma queda?

No caminho do frio, o preço ficou menor do que as dez do começo. E amanhã, sobe ou cai? Ninguém sabe. Pode subir, pode cair ou ficar igual, e ninguém pode prometer ganho. Agora é a sua vez de comparar os caminhos.''',
    screenDirection='''No "Lembra da fatia de pizza?", a pizza da aula anterior aparece por um instante no canto. No "Imagine que a sorveteria da Vila foi dividida em muitos pedacinhos", a fachada da sorveteria se divide em pedacinhos, como um quebra-cabeça. No "Debinha comprou um por dez fichas", um pedacinho vai para a mão de Debinha, e dez fichas vão para o balcão. No "Agora eu sou dona da sorveteria!", a Debinha fala, segurando o pedacinho; a fachada continua dividida. No "Só que o preço desse pedacinho pode mudar", do pedacinho saem dois caminhos, um para cima e outro para baixo. No "Se chega o verão", o caminho de cima ganha sol, fila na sorveteria e doze fichas na mesma escala das dez. No "Se vem o frio", o caminho de baixo ganha casacos e cachecóis, a sorveteria vazia e oito fichas. No "Qual dos dois mostra uma queda?", pausa de três segundos com os dois caminhos parados. No "No caminho do frio", as oito fichas ficam lado a lado com as dez, por pares, e as duas sem par ganham contorno. No "E amanhã, sobe ou cai?", um ponto de interrogação no céu e os dois caminhos piscam juntos. No "Agora é a sua vez", a bifurcação fica parada, sem caminho marcado.''',
)

P['a12-p02'] = dict(
    title='A feira e o placar',
    objective='Distinguir a bolsa, o lugar onde se negociam ações, do Ibovespa, um número que resume um grupo de ações.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[curious]'],
    script='''Onde as pessoas compram e vendem pedacinhos de empresas? Num lugar parecido com uma feira, só que organizado por computadores: a bolsa de valores. No Brasil, a bolsa se chama B3. Ela é o lugar onde quem quer vender encontra quem quer comprar.

E o Ibovespa? Ele não é um lugar: é um número que resume como foi um grupo de ações, como o placar de um time. O placar conta como o time inteiro foi no jogo, mas não conta o que cada jogador fez.

Hoje o jornal da Vila disse que o Ibovespa subiu. Então pense comigo: só com essa notícia, dá para dizer que todas as ações do grupo subiram?''',
    screenDirection='''No "Onde as pessoas compram e vendem pedacinhos de empresas?", pedacinhos de várias lojas da Vila flutuam no quadro. No "Num lugar parecido com uma feira", uma feira com barracas em que se trocam cartões de pedacinhos, que logo vira um painel de computadores fictício, sem botão de compra. No "No Brasil, a bolsa se chama B3", o cartão B3 aparece sobre a feira, com um contorno tracejado em volta do lugar. No "E o Ibovespa?", o cartão Ibovespa aparece do outro lado. No "como o placar de um time", meme vetorial de dois segundos: um placar de futebol com o time na frente. No "não conta o que cada jogador fez", os jogadores ficam lado a lado, de costas, sem mostrar quem jogou bem. No "Hoje o jornal da Vila disse que o Ibovespa subiu", o placar do Ibovespa ganha uma seta para cima. No "dá para dizer que todas as ações do grupo subiram?", pausa final de quatro segundos com as ações do grupo cobertas por cartões virados.''',
)

P['a13-p01'] = dict(
    title='Pressa, frete e senha',
    objective='Comparar ofertas pelo total com o frete, mesmo com pressa no anúncio, e parar diante de um pedido de senha.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[thoughtful]'],
    script='''Debinha está escolhendo uma mochila pela internet, junto com a avó. Lembra do suco com entrega? Aqui acontece a mesma coisa, só que com mais pressa. Um anúncio da loja A pisca: mochila por quarenta reais, só hoje, corra! Na loja B, a mesma mochila custa cinquenta. Qual parece mais barata?

Antes de correr, olhe o frete, que é o preço da entrega. A loja A cobra mais quinze de frete, e a loja B entrega sem cobrar. Quarenta e quinze dão cinquenta e cinco. Com tudo junto, a loja B sai cinco reais mais barata. A pressa do anúncio quase escondeu isso.

E, de repente, chega uma mensagem: mande a senha em segredo e ganhe desconto! Eu mando a senha e ganho o desconto? Não, Zappy! Senha não se manda para ninguém. O certo é parar, não responder e chamar um adulto de confiança. Agora é a sua vez de comparar as lojas com calma.''',
    screenDirection='''No "Debinha está escolhendo uma mochila pela internet", Debinha e a avó diante de um computador desenhado. No "Lembra do suco com entrega?", o quadro da aula 3 aparece pequeno por um instante. No "Um anúncio da loja A pisca", a tela mostra o anúncio da mochila e um relógio de contagem, sem marca, link ou botão. No "Na loja B, a mesma mochila custa cinquenta", a página da loja B aparece ao lado, com a mesma mochila. No "Qual parece mais barata?", pausa de três segundos com as duas etiquetas. No "olhe o frete, que é o preço da entrega", aproximar a linha do frete embaixo de cada preço. No "Quarenta e quinze dão cinquenta e cinco", um quadro com preço, frete e total abre uma coluna por vez. No "a loja B sai cinco reais mais barata", os totais 55 e 50 lado a lado, com contorno no 50. No "chega uma mensagem", um balão de mensagem desenhado com um cadeado e a palavra senha, sem link, botão ou campo de dados. No "Eu mando a senha e ganho o desconto?", o Zappy pousa ao lado do computador, longe da mensagem, e fala. No "O certo é parar", Debinha tira as mãos do teclado e se vira para a avó. No "Agora é a sua vez", as duas lojas de volta, sem o total.''',
)

P['a13-p02'] = dict(
    title='O que a pergunta pede?',
    objective='Perceber que a mesma imagem responde perguntas diferentes, achar a palavra que decide e conferir a resposta.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[curious]'],
    script='''Na mesa de Dedé chegaram oito fichas. Depois, três fichas saíram para pagar um lanche. A primeira pergunta é: quantas fichas saíram? Antes de contar, ache a palavra que decide o grupo. É saíram, então a gente olha as fichas que foram embora: três.

Numa prova ou num jogo, a pergunta pode mudar e o desenho continuar igual. Por isso vale ler a pergunta com calma, achar a palavra que decide, procurar os dados no desenho e, no fim, conferir se a resposta faz sentido.

Agora a pergunta mudou: quantas fichas ficaram? Repare que nenhuma ficha se mexeu. O que mudou foi só a pergunta. Qual é a palavra que decide agora, e qual grupo você vai contar?''',
    screenDirection='''No "Na mesa de Dedé chegaram oito fichas", oito fichas em duas fileiras de quatro na mesa. No "três fichas saíram para pagar um lanche", três fichas deslizam para o lado direito, com o lanche ao lado; as outras ficam. No "quantas fichas saíram?", a pergunta aparece num balão grande, com a palavra saíram sublinhada. No "Antes de contar, ache a palavra que decide o grupo", pausa de três segundos. No "É saíram", contorno no grupo da direita; as três acendem uma por número. No "Numa prova ou num jogo", três ícones aparecem em fila: um olho lendo, uma lupa nos dados e um visto de conferir, sem relógio nem nota. No "Agora a pergunta mudou", o balão troca a pergunta e a palavra ficaram aparece sublinhada; as fichas continuam nos mesmos lugares. No "qual grupo você vai contar?", pausa final de quatro segundos, sem contorno em nenhum grupo.''',
)

# Falas do Zappy no Faça você: só texto, mesmas cenas, números e respostas.
NOMES_FV = {1: 'Debinha', 3: 'Debinha', 6: 'Dedé', 12: 'Dedé', 15: 'Debinha', 16: 'Dedé'}
FV_TROCAS = {
    1: [('Agora Debinha quer um jogo de 3 fichas. E aí?', 'Agora Debinha quer o jogo de cartas, de 3 fichas. Dá para levar?')],
    3: [('A tarefa agora é jogar.', 'O time precisa de bola para treinar.')],
    10: [('Oito mais oito dá dezesseis. Nos juros compostos a base muda com o saldo. Dobrar foi só a regra deste jogo.',
          'Oito mais oito dá dezesseis. Como na bola de neve, nos juros compostos o que entra depende do que já se juntou. Dobrar foi só a regra deste jogo.')],
    15: [('Deixe três no primeiro lado.', 'As três de antes já estavam no cofrinho.')],
    24: [('Imagine dois preços. Um sobe muito e o outro cai um pouco.', 'Pense no placar do time e em cada jogador.')],
}

curso_path = PASTA / 'curso.json'
curso = json.loads(curso_path.read_text(encoding='utf-8'))
curso['presenterAvatar'] = 'Helena'
for n, aula in enumerate(curso['lessons'], 1):
    if n in AULAS:
        aula['title'] = AULAS[n]
    for parte in aula['parts']:
        chave = parte['key'].split('fundamentos-')[1]
        novo = P[chave]
        paragrafos = novo['script'].split('\n\n')
        assert len(paragrafos) == len(novo['voiceTags']), chave
        for citacao in re.findall(r'No "([^"]+)"', novo['screenDirection']):
            assert citacao in novo['script'], (chave, citacao)
        for campo in ('title', 'objective', 'script', 'screenDirection', 'optionalActivity'):
            if campo in novo:
                parte[campo] = novo[campo]
        itens = [(k, v) for k, v in parte.items() if k != 'voiceTags']
        parte.clear()
        for k, v in itens:
            parte[k] = v
            if k == 'macro':
                parte['voiceTags'] = novo['voiceTags']
curso_path.write_bytes(json.dumps(curso, ensure_ascii=False, indent=2).encode('utf-8'))

fv_path = PASTA / 'faca-voce.json'
fv = json.loads(fv_path.read_text(encoding='utf-8'))
cena = 0
for aula in fv:
    for i, caso in enumerate(aula['casos']):
        cena += 1
        assert caso['cena'] == cena
        texto = json.dumps(caso, ensure_ascii=False)
        if cena in NOMES_FV:
            texto = texto.replace('Lia', NOMES_FV[cena]).replace('Léo', NOMES_FV[cena])
        for de, para in FV_TROCAS.get(cena, []):
            assert de in texto or para in texto, (cena, de)
            texto = texto.replace(de, para)
        aula['casos'][i] = json.loads(texto)
texto = json.dumps(fv, ensure_ascii=False, indent=2)
assert 'Lia' not in texto and 'Léo' not in texto, 'sobrou nome antigo'
fv_path.write_bytes(texto.encode('utf-8'))

for chave, novo in P.items():
    assert chr(0x2014) not in novo['script'] + novo['screenDirection'] and chr(0x2013) not in novo['script'] + novo['screenDirection']
print(f'{len(P)} partes aplicadas em curso.json; faca-voce.json alinhado.')
