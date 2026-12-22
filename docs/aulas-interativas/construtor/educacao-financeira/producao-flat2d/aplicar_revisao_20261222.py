"""Registro da revisão de 22/12/2026 da Educação financeira do Construtor (ver REVIEW.md).

Aplica em roteiros/curso.json o título, o objetivo, a fala, a voz (voiceTags), o Na tela e a mediação de cada
parte revisada, os títulos das aulas e a apresentadora Helena; em roteiros/faca-voce.json, só os textos do Zappy
que davam a resposta antes da hora, sem mudar cenas, números, opções nem respostas.

A fonte continua sendo roteiros/curso.json. Este arquivo guarda como a revisão foi feita e permite refazê-la:
rodá-lo de novo sobrescreve esses campos com o texto daqui, então uma edição posterior do curso.json precisa
ser copiada para cá ou este arquivo deixa de ser usado. Uso, na raiz do repositório:
    python docs/aulas-interativas/construtor/educacao-financeira/producao-flat2d/aplicar_revisao_20261222.py
Depois rode faisca_derivados.py --faixa construtor, faisca_pratica.py --construtor, gerar_storyboards.py e
alinhar_prerequisitos.py (ver README.md).
"""
import json
import re
from pathlib import Path

PASTA = Path(__file__).resolve().parent.parent / 'roteiros'

AULAS = {
    1: 'Dinheiro, reserva e saldo',
    7: 'Notícias da economia',
    11: 'Quem deve e quem protege',
    12: 'Ser sócio e a bolsa',
    13: 'Ler com calma e conferir',
}

P = {}

P['a01-p01'] = dict(
    title='Para que serve o dinheiro?',
    objective='Reconhecer o dinheiro como uma medida comum para comparar e somar preços, separar a reserva antes de escolher e somar valores com centavos.',
    voiceTags=['[warmly]', '[upbeat, welcoming voice]', '[curious]', '[confident, clear, unhurried voice]'],
    script='''Oi! Eu sou a Helena, e este é o nosso curso sobre dinheiro, o mesmo da cantina, da papelaria e do cofrinho. Comigo está o Zappy, o vaga-lume. Promoção é sempre uma boa? Boa pergunta, Zappy! Aqui, você vai somar preços com centavos, comparar lojas pelo total e planejar quanto juntar por semana. Primeiro a gente assiste, e depois é você quem faz. Vamos começar?

A turma de Debinha e Dedé vai fazer cartazes para a feira de ciências. Imagine se, para comprar o papel, a turma tivesse que levar um bolo e torcer para o dono da papelaria querer bolo justo hoje. Ainda bem que existe dinheiro: com ele, todos os preços ficam na mesma medida, em reais, e dá para comparar e somar.

Na caixa da turma tem oitenta reais. Só que quarenta precisam ficar guardados para a oficina do mês que vem, e esse dinheiro separado tem um nome: reserva. Então, sem mexer na reserva, quanto a turma pode gastar hoje?

Pode gastar quarenta. O papel custa vinte e dois reais e cinquenta centavos, e as canetas, dezessete e cinquenta. Junte primeiro os centavos: cinquenta mais cinquenta formam um real. Depois os reais: vinte e dois mais dezessete dão trinta e nove, e com aquele real, quarenta. O kit cabe, e a reserva continua lá. E se a turma pagar esse kit com uma nota de cinquenta, quanto volta de troco?''',
    screenDirection='''No "Oi! Eu sou a Helena", abertura do curso: Helena em plano médio, com uma moeda grande ao lado. No "Promoção é sempre uma boa?", o Zappy entra voando, pousa longe da moeda e fala. No "Aqui, você vai somar preços com centavos", três desenhos entram um por vez, cada um quando é falado: duas moedas que se juntam, duas etiquetas lado a lado e um cofrinho com uma faixa de semanas, sem nenhum caso da atividade. No "Vamos começar?", a abertura sai por fusão e o Zappy voa para fora. No "A turma de Debinha e Dedé vai fazer cartazes", Debinha e Dedé diante de uma mesa com cartolinas, na sala da turma. No "levar um bolo", meme vetorial de dois segundos: o dono da papelaria olha um bolo no balcão com cara de dúvida. No "todos os preços ficam na mesma medida", as etiquetas de papel, canetas e giz aparecem em reais, lado a lado. No "Na caixa da turma tem oitenta reais", uma barra de oitenta em oito blocos de dez. No "esse dinheiro separado tem um nome: reserva", quatro blocos da barra ganham um cadeado. No "quanto a turma pode gastar hoje?", pausa de três segundos com a barra parada. No "O papel custa vinte e dois reais e cinquenta centavos", as etiquetas do papel e das canetas em destaque. No "Junte primeiro os centavos", as duas moedas de cinquenta centavos se juntam numa moeda de um real. No "Depois os reais", a conta trinta e nove mais um dá quarenta, ao lado da parte livre da barra. No "quanto volta de troco?", uma nota de cinquenta ao lado do kit, sem troco desenhado; pausa final de quatro segundos.''',
)

P['a01-p02'] = dict(
    title='O que está na conta hoje?',
    objective='Acompanhar um Pix como dinheiro que muda de conta, reconhecer o saldo e separar o limite do cartão do dinheiro que já está na conta.',
    voiceTags=['[curious]', '[thoughtful]', '[upbeat, encouraging voice]'],
    script='''Sabe quando um adulto paga a padaria pelo celular e parece que o dinheiro sumiu no ar? Ele não sumiu. A avó de Debinha tinha cinquenta reais na conta e pagou vinte por Pix: esses vinte saíram da conta dela e entraram na conta da padaria. O celular só levou a ordem, e o banco anotou a mudança. O que ficou na conta, trinta reais, se chama saldo.

Só que, na tela, aparece outro número: limite do cartão, cem reais. Dá para somar esse limite ao saldo? Não dá, porque esse dinheiro não é da avó. É um valor que o banco pode emprestar, e tudo o que ela usar dele vira uma conta para pagar depois. Isso é crédito.

Agora olhe o extrato da caixa da turma: hoje entrou um depósito, saiu um Pix, aparece um limite e tem uma conta marcada para amanhã. Quais desses movimentos já mudaram o saldo de hoje, e quais ainda não?''',
    screenDirection='''No "Sabe quando um adulto paga a padaria pelo celular", a avó, figurante, no balcão da padaria com um celular desenhado, sem marca nem tela real de banco. No "parece que o dinheiro sumiu no ar", meme vetorial de dois segundos: notas com asinhas saem do celular e um risco cruza o desenho. No "esses vinte saíram da conta dela", duas caixas de conta ligadas por uma seta; duas notas de dez percorrem a seta. No "O celular só levou a ordem", o celular pequeno com uma setinha até o prédio do banco, sem logotipo. No "se chama saldo", contorno nos trinta reais que ficaram na conta da avó. No "limite do cartão, cem reais", uma etiqueta tracejada de cem aparece fora da caixa da conta. No "Dá para somar esse limite ao saldo?", pausa de três segundos com a etiqueta parada fora da caixa. No "vira uma conta para pagar depois", a etiqueta ganha uma seta tracejada até um calendário. No "olhe o extrato da caixa da turma", um extrato com quatro linhas desenhadas, sem valores: depósito, Pix, limite e conta de amanhã. No "Quais desses movimentos já mudaram o saldo de hoje", pausa final de quatro segundos, sem nenhuma linha marcada.''',
)

P['a02-p01'] = dict(
    objective='Separar o que já se tem, o que faz falta e o que só cria pressa numa escolha de compra, e rever o plano quando a situação muda.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[curious]'],
    script='''A exposição da turma é amanhã, e Dedé passa na frente da papelaria. Na vitrine, um cartaz pisca: promoção de lápis, só até o fim da hora! Corre, que a promoção vai acabar! Só que a turma já tem lápis para todo mundo. O que ainda falta mesmo é uma cartolina para montar o painel. Então, o que tem pressa de verdade aqui: a exposição ou a promoção?

A pressa é do anúncio. O relógio piscando existe para a gente decidir rápido, antes de pensar. Por isso, vale separar três coisas: o que a turma já tem, o que faz falta hoje e o que só está criando pressa. Os lápis já estão na caixa, a cartolina faz falta, e o relógio é só pressão. Querer aproveitar uma promoção é natural, e ela até ajuda quando o produto já estava no plano.

Agora imagine que, à tarde, a escola doou uma cartolina para a turma. Antes de gastar o dinheiro que estava separado para ela, o que você faria primeiro?''',
    screenDirection='''No "A exposição da turma é amanhã", Dedé na calçada, com a mochila nas costas, diante da vitrine da papelaria. No "um cartaz pisca", o cartaz com um relógio de contagem pisca uma única vez. No "Corre, que a promoção vai acabar!", o Dedé fala, já virando para a porta. No "a turma já tem lápis para todo mundo", um balão de pensamento com a caixa de lápis cheia. No "O que ainda falta mesmo é uma cartolina", no mesmo balão, o lugar da cartolina vazio e pulsando. No "o que tem pressa de verdade aqui", pausa de três segundos com o cartaz e o balão parados. No "vale separar três coisas", três colunas desenhadas com um ícone em cada, sem palavras: caixa cheia, lugar vazio e relógio. No "Os lápis já estão na caixa", os lápis, a cartolina e o relógio vão, um por vez, para a sua coluna. No "Querer aproveitar uma promoção é natural", Helena sorri, de volta ao quadro. No "a escola doou uma cartolina", uma cartolina chega à mesa da turma; a verba continua à vista, do mesmo tamanho. No "o que você faria primeiro?", pausa final de quatro segundos com a cartolina e a verba paradas.''',
)

P['a02-p02'] = dict(
    objective='Organizar o que entrou e o que saiu num período, calcular o saldo e deixar no plano o que ainda não foi pago.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[curious]'],
    script='''Debinha cuida do dinheiro do lanche dela durante a semana. Na segunda, ganhou vinte reais da avó. Na terça, gastou seis no suco, e na quarta, cinco no sanduíche. Para não se perder, ela anota tudo numa folha com duas colunas: o que entrou de um lado e o que saiu do outro.

Seis mais cinco dão onze reais de saídas. Tirando onze dos vinte que entraram, ficam nove, e esse é o saldo da semana. Só que no sábado tem um passeio que vai custar quatro reais. Já vou tirar os quatro do saldo! Calma, Zappy: ele já entra na coluna do que saiu? Ainda não, porque ainda não foi pago. Ele fica anotado no plano, mas não sai do saldo de hoje.

Agora olhe o caixa da feira da turma nesta semana: entraram oitenta reais, foram pagos os materiais e o transporte, e o lanche da semana que vem já aparece no plano. Quais dessas despesas entram no saldo desta semana, e quais ficam só no plano?''',
    screenDirection='''No "Debinha cuida do dinheiro do lanche", Debinha à mesa de casa com uma carteira e uma folha. No "ganhou vinte reais da avó", duas notas de dez entram na coluna da seta que entra. No "gastou seis no suco", seis reais passam para a coluna da seta que sai, com um copo de suco desenhado ao lado. No "cinco no sanduíche", mais cinco reais vão para a mesma coluna, separados por um pequeno espaço. No "Seis mais cinco dão onze reais de saídas", as saídas se juntam e o número 11 aparece embaixo da coluna. No "ficam nove", contorno no que ficou na carteira e o número 9. No "Já vou tirar os quatro do saldo!", o Zappy pousa na beirada da folha, longe do saldo, e fala. No "ele já entra na coluna do que saiu?", o bilhete do passeio aparece fora das colunas; pausa de três segundos. No "Ele fica anotado no plano", o bilhete vai para um quadrinho de plano, ao lado da folha. No "Agora olhe o caixa da feira da turma", uma folha nova com a entrada de oitenta e três cartões sem valor: materiais, transporte e lanche da semana que vem. No "Quais dessas despesas entram no saldo desta semana", pausa final de quatro segundos com os três cartões fora das colunas.''',
)

P['a03-p01'] = dict(
    title='O preço com tudo junto',
    objective='Comparar duas ofertas pelo total com a entrega e justificar a escolha com a conta.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[thoughtful]'],
    script='''Dedé precisa de uma caixa de tintas para a feira e achou a mesma caixa em duas lojas pela internet. Na loja A, ela custa quarenta reais. Na loja B, quarenta e quatro. Olhando só as etiquetas, qual parece mais barata?

Quarenta é menos, vou comprar na loja A! Espera, Dedé, tem uma letrinha embaixo do preço: a loja A cobra mais seis reais de frete, que é o preço da entrega, e a loja B já entrega sem cobrar a mais. Então, para comparar de verdade, a gente junta tudo o que vai sair do caixa. Quarenta mais seis dão quarenta e seis. Com tudo junto, a loja B sai dois reais mais barata, e é essa conta que explica a escolha.

Repare que a menor etiqueta nem sempre é o menor total. E se, amanhã, a loja A baixar o frete, o que pode mudar nessa comparação?''',
    screenDirection='''No "Dedé precisa de uma caixa de tintas", Dedé diante do computador de casa, com a caixa de tintas num balão. No "Na loja A, ela custa quarenta reais", duas páginas de loja desenhadas lado a lado, com A e B no alto e a mesma caixa nas duas. No "qual parece mais barata?", pausa de três segundos com as duas etiquetas. No "Quarenta é menos, vou comprar na loja A!", o Dedé fala, com a mão no mouse. No "tem uma letrinha embaixo do preço", aproximar a linha do frete embaixo da etiqueta de A; em B, o selo de entrega incluída. No "Quarenta mais seis dão quarenta e seis", um quadro com preço, frete e total abre uma coluna por vez, só na linha A. No "a loja B sai dois reais mais barata", os totais 46 e 44 lado a lado, com contorno no 44. No "o que pode mudar nessa comparação?", o frete de A fica tracejado e pulsando, sem número novo; pausa final de quatro segundos.''',
)

P['a03-p02'] = dict(
    objective='Calcular quanto falta para uma meta e prever em quanto tempo ela fica pronta com aportes iguais, sem confundir aporte com rendimento.',
    voiceTags=['[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Debinha quer um jogo de tabuleiro que custa quarenta reais, e ela já tem dez guardados no cofrinho. Ih, ainda faltam os quarenta inteiros! Calma, Zappy: antes de contar semanas, vale descobrir quanto falta. De dez até quarenta, faltam trinta reais.

O plano dela é guardar dez reais por semana. Cada depósito que faz parte do plano tem um nome: aporte. Então, acompanhe o cofrinho depois de cada aporte: vinte na primeira semana, trinta na segunda e quarenta na terceira. Em três semanas, o jogo cabe. Neste plano o preço não muda e o cofrinho não rende nada: tudo o que cresce vem dos aportes.

Agora a turma tem uma meta maior, de noventa e cinco reais. Já tem vinte guardados e planeja aportes de quinze por semana. Em que semana a turma chega lá?''',
    screenDirection='''No "Debinha quer um jogo de tabuleiro", Debinha olha o jogo na estante, com a etiqueta 40. No "ela já tem dez guardados no cofrinho", uma barra de quarenta com o trecho de dez preenchido. No "Ih, ainda faltam os quarenta inteiros!", o Zappy pousa em cima da estante, longe da barra, e fala. No "faltam trinta reais", o trecho vazio da barra ganha contorno e o número 30. No "Cada depósito que faz parte do plano tem um nome: aporte", um bloco de dez entra no cofrinho, com a faixa das semanas ao lado. No "vinte na primeira semana", cada bloco encaixa na barra quando a semana é falada, com o total embaixo: 20, 30, 40. No "o cofrinho não rende nada", o cofrinho de perfil, sem nada saindo dele. No "Agora a turma tem uma meta maior", uma barra nova de noventa e cinco com o trecho de vinte preenchido e o resto vazio. No "Em que semana a turma chega lá?", a faixa das semanas vazia e pulsando, sem bloco novo; pausa final de quatro segundos.''',
)

P['a04-p01'] = dict(
    objective='Relacionar metade, um quarto e o inteiro a 50%, 25% e 100% de um valor e perceber que a parte muda quando o total muda.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[curious]'],
    script='''Dedé tem uma faixa de papel que representa quarenta reais da caixa da turma. Ele dobra a faixa ao meio, e cada lado vale vinte. Depois dobra de novo e abre. Quantas partes iguais apareceram, e quanto vale cada uma?

Apareceram quatro partes, e cada uma vale dez reais, porque quarenta dividido por quatro dá dez. Uma dessas partes é um quarto da faixa, e na etiqueta de uma loja um quarto aparece como vinte e cinco por cento. Então um quarto vale vinte e cinco reais? Não, Zappy: nesta faixa, cada quarto vale dez reais, e o vinte e cinco é por cento, uma parte de cem. Duas partes são a metade, cinquenta por cento, ou vinte reais. E a faixa inteira, com as quatro partes, é cem por cento.

Agora imagine outra faixa do mesmo tamanho, só que valendo oitenta reais, dividida do mesmo jeito em quatro partes iguais. Um quarto continua sendo um quarto. Mas quanto vale essa parte agora?''',
    screenDirection='''No "Dedé tem uma faixa de papel", Dedé segura uma faixa comprida com o número 40. No "Ele dobra a faixa ao meio", a faixa dobra uma vez e cada metade mostra 20. No "Depois dobra de novo e abre", a segunda dobra, e a faixa abre com quatro partes alinhadas, sem números. No "quanto vale cada uma?", pausa de três segundos com as quatro partes vazias. No "cada uma vale dez reais", o número 10 aparece em cada parte, uma por vez. No "vinte e cinco por cento", uma parte ganha contorno e a etiqueta 25%. No "Então um quarto vale vinte e cinco reais?", o Zappy pousa na ponta da faixa, longe da parte contornada, e fala. No "Duas partes são a metade", duas partes ganham contorno e a etiqueta 50%. No "é cem por cento", a faixa inteira com 100%. No "outra faixa do mesmo tamanho", uma segunda faixa, igual em tamanho, com o número 80, alinhada embaixo da primeira e já dividida em quatro. No "quanto vale essa parte agora?", um quarto da faixa de oitenta com contorno e sem número; pausa final de quatro segundos.''',
)

P['a04-p02'] = dict(
    title='Desconto sobre a etiqueta nova',
    objective='Calcular 10% como a décima parte de um preço e perceber que um segundo desconto é calculado sobre a etiqueta nova.',
    voiceTags=['[curious]', '[thoughtful]', '[upbeat, encouraging voice]'],
    script='''Sabe quando a loja anuncia dez por cento de desconto? Dez por cento é a décima parte do preço: é como dividir a etiqueta em dez partes iguais e tirar uma. Numa bicicleta de duzentos reais, a décima parte é vinte, então ela passa a custar cento e oitenta.

Uma semana depois, a loja dá mais dez por cento de desconto na mesma bicicleta. Sobre qual preço ela calcula agora: os duzentos do começo ou os cento e oitenta da etiqueta nova? É sobre a etiqueta nova, porque é ela que está na loja. A décima parte de cento e oitenta é dezoito, e a bicicleta vai para cento e sessenta e dois.

Repare que o segundo desconto foi menor que o primeiro, porque a base encolheu. Agora pense noutro caso: um jogo de cem reais ganhou dois descontos seguidos de dez por cento. Qual é o preço depois do segundo desconto?''',
    screenDirection='''No "Sabe quando a loja anuncia dez por cento de desconto?", uma vitrine com a etiqueta 10% piscando uma vez. No "dividir a etiqueta em dez partes iguais", a etiqueta de 200 vira uma barra de dez segmentos iguais de 20. No "ela passa a custar cento e oitenta", uma tesoura corta um segmento da barra; a etiqueta nova mostra 180. No "Sobre qual preço ela calcula agora", as duas etiquetas, 200 e 180, lado a lado; pausa de três segundos. No "É sobre a etiqueta nova", a etiqueta de 200 fica apagada. No "A décima parte de cento e oitenta é dezoito", a barra de 180 em dez segmentos de 18; um segmento sai. No "cento e sessenta e dois", a etiqueta 162. No "o segundo desconto foi menor que o primeiro", os dois segmentos cortados, 20 e 18, lado a lado na mesma escala. No "um jogo de cem reais", uma etiqueta 100 ao lado de duas etiquetas vazias. No "Qual é o preço depois do segundo desconto?", pausa final de quatro segundos, com as etiquetas vazias.''',
)

P['a05-p01'] = dict(
    title='Juros sobre o valor do começo',
    objective='Distinguir capital, juros e montante e calcular juros simples de dois períodos sobre o valor inicial.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[thoughtful]'],
    script='''Sabe quando alguém empresta uma coisa e, na hora de devolver, combina dar um pouquinho a mais pelo tempo que ficou com ela? Com dinheiro é assim também. Na simulação da feira, Dedé pegou oitenta reais emprestados no banco de brincadeira. Oitenta reais, agora estou rico! Esse valor do começo tem um nome: capital.

O combinado é de dez por cento por período. A décima parte de oitenta é oito, então cada período acrescenta oito reais, e esse acréscimo se chama juros. Depois do primeiro período, o total vai a oitenta e oito. No segundo, a conta volta aos oitenta do começo: mais oito, e o total chega a noventa e seis. Quando os juros são sempre calculados sobre o valor do começo, a gente chama de juros simples.

O total do fim, com o capital e os juros juntos, também tem nome: montante. Então olhe as barras com calma. Desses noventa e seis reais do montante, quanto é só de juros?''',
    screenDirection='''No "Sabe quando alguém empresta uma coisa", Helena em plano médio, com a praça ao fundo. No "Dedé pegou oitenta reais emprestados", no balcão do banco de brincadeira, uma barra azul de oitenta passa para a mão de Dedé; a atendente, figurante, atrás do balcão. No "Oitenta reais, agora estou rico!", o Dedé fala, abraçado à barra azul. No "tem um nome: capital", a barra azul ganha o rótulo capital. No "A décima parte de oitenta é oito", a barra de oitenta aparece em dez segmentos de oito, sem tirar nenhum. No "esse acréscimo se chama juros", uma barrinha dourada de oito encosta na barra azul, com o rótulo juros. No "No segundo, a conta volta aos oitenta do começo", uma seta sai da barra azul, e não do total, e outra barrinha dourada de oito encosta. No "a gente chama de juros simples", as duas barrinhas douradas ganham o mesmo contorno. No "também tem nome: montante", uma chave junta a barra azul e as douradas, com o rótulo montante e o número 96. No "quanto é só de juros?", pausa final de quatro segundos, sem número somado nas barrinhas douradas.''',
)

P['a05-p02'] = dict(
    title='A bola de neve dos juros',
    objective='Comparar juros simples e compostos período a período e explicar que, nos compostos, os juros de antes entram na base do período seguinte.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[upbeat, encouraging voice]'],
    script='''Sabe a bola de neve que desce o morro e vai ficando maior? Ela cresce porque a neve nova gruda em tudo o que ela já juntou. Com os juros pode acontecer uma coisa parecida.

Imagine dois planos de brincadeira, os dois começando com cem reais, a dez por cento por período. No primeiro período, os dois ganham dez de juros e chegam a cento e dez. Daí para a frente, as regras se separam. No plano de juros simples, a conta sempre volta aos cem do começo. No plano de juros compostos, a conta usa tudo o que já se juntou, inclusive os juros de antes. Juros em cima de juros? Isso mesmo, Zappy, como a bola de neve.

Esses planos são de brincadeira, e nenhum deles é promessa de ganho. Agora pense: no segundo período, sobre quanto cada plano calcula os juros, e qual dos dois termina maior?''',
    screenDirection='''No "Sabe a bola de neve que desce o morro", meme vetorial de dois a três segundos: uma bola de neve rola morro abaixo e cresce. No "Imagine dois planos de brincadeira", um quadro com duas linhas, simples em cima e compostos embaixo, e as colunas começo, primeiro período e segundo período. No "os dois ganham dez de juros e chegam a cento e dez", as duas linhas preenchem a coluna do primeiro período com 110, uma de cada vez. No "No plano de juros simples, a conta sempre volta aos cem do começo", uma seta sai do 100 da linha de cima até a coluna do segundo período. No "No plano de juros compostos", uma seta sai do 110 da linha de baixo até a mesma coluna, e a bola de neve pequena aparece no canto por um instante. No "Juros em cima de juros?", o Zappy pousa no canto do quadro, longe das colunas, e fala. No "Esses planos são de brincadeira", um selo de brincadeira no canto do quadro. No "qual dos dois termina maior?", a coluna do segundo período vazia e pulsando nas duas linhas; pausa final de quatro segundos.''',
    optionalActivity=dict(
        title='Qual saldo serviu de base?',
        format='comparação de tabelas, com controle de um período por vez',
        reason='Distingue a regra que soma sempre o mesmo da regra que atualiza a base; evita decorar uma fórmula sem compreender.',
        instructions='Prepare duas tabelas com outros números, diferentes dos do vídeo e da atividade: simples 200, 220, 240; composto 200, 220, 242. Mostre uma passagem por vez. Peça que a criança aponte a base do segundo período em cada tabela e diga o tamanho do segundo acréscimo. Não exija digitação nem cálculo de porcentagem nesta conversa.',
        feedback='No composto, a base passa a 220 e o segundo acréscimo é 22. No simples, a referência continua em 200 e o acréscimo é 20. Os dois reais a mais vêm dos juros sobre os primeiros juros.',
        evidence='Aponta a mudança de base e compara um terceiro estado mostrado; se só copiou, retome a passagem de um período para o outro.',
    ),
)

P['a06-p01'] = dict(
    objective='Somar as parcelas de uma compra, comparar o total com o preço à vista e reconhecer que cada parcela precisa caber no orçamento de cada mês.',
    voiceTags=['[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[thoughtful]'],
    script='''Debinha precisa de uma mochila nova para o ano que vem. Na loja, o cartaz diz: oitenta reais à vista, ou quatro parcelas de vinte e cinco. Vinte e cinco por mês é baratinho! Mas quanto a família pagaria, ao todo, se escolhesse as parcelas?

Para saber, a gente põe todos os pagamentos numa fila, um em cada mês. Duas parcelas dão cinquenta, e quatro dão cem reais. E cada parcela é um compromisso: a família leva a mochila hoje e precisa ter vinte e cinco reais livres em cada um dos quatro meses, mesmo quando a mochila já estiver nas costas de Debinha.

Agora compare os cem do parcelado com os oitenta à vista. Com só esses dois preços na mão, o que dá para afirmar com certeza, e o que ainda não dá para saber?''',
    screenDirection='''No "Debinha precisa de uma mochila nova", Debinha e a avó diante da vitrine da loja, com a mochila exposta. No "oitenta reais à vista, ou quatro parcelas de vinte e cinco", o cartaz com a etiqueta 80 de um lado e quatro recibos de 25 do outro. No "Vinte e cinco por mês é baratinho!", a Debinha fala, apontando um recibo. No "quanto a família pagaria, ao todo", pausa de três segundos com os recibos parados. No "a gente põe todos os pagamentos numa fila", os quatro recibos vão para uma fila sobre um calendário de quatro meses, um por mês; a etiqueta 80 fica fora da fila. No "Duas parcelas dão cinquenta", os recibos se agrupam em pares: 50 e depois 100. No "cada parcela é um compromisso", cada mês do calendário ganha um cadeado pequeno. No "mesmo quando a mochila já estiver nas costas de Debinha", Debinha anda com a mochila enquanto as folhas do calendário viram. No "Agora compare os cem do parcelado com os oitenta à vista", o total 100 e a etiqueta 80 lado a lado, na mesma escala. No "o que ainda não dá para saber?", pausa final de quatro segundos, sem marcar a diferença.''',
)

P['a06-p02'] = dict(
    objective='Reconhecer a perda de poder de compra quando os preços sobem e distinguir o preço de um produto da inflação, que acompanha muitos preços.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[thoughtful]'],
    script='''Dedé leva vinte reais à banca para comprar pacotes de figurinhas. Cada pacote custa quatro reais, então ele separa quatro reais para cada um: quatro, oito, doze, dezesseis, vinte. Cabem cinco pacotes.

Meses depois, ele volta com os mesmos vinte reais, mas o pacote agora custa cinco. Mesmos vinte reais, mesmos cinco pacotes! Calma, Zappy: com cinco reais por pacote, cabem só quatro. O dinheiro é o mesmo, mas compra menos, e a gente diz que ele perdeu poder de compra. Quando os preços de muitas coisas sobem ao longo do tempo, isso tem um nome: inflação. Para medir a inflação, não basta olhar um produto, é preciso acompanhar muitos preços.

Agora pense na família de Debinha. Ela separou cem reais para a cesta de compras do mês, e no mês passado esse dinheiro dava certinho. Neste mês, a mesma cesta custa cento e dez. Com os mesmos cem reais, o que acontece agora?''',
    screenDirection='''No "Dedé leva vinte reais à banca", Dedé diante da banca, com vinte reais em notas e moedas na mão; o jornaleiro, figurante, atrás do balcão. No "quatro, oito, doze, dezesseis, vinte", grupos de quatro reais se formam, um por número falado, cada um ao lado de um pacote. No "o pacote agora custa cinco", a foto da compra de antes fica pequena no canto, e os vinte reais se reagrupam em grupos de cinco. No "Mesmos vinte reais, mesmos cinco pacotes!", o Zappy pousa no toldo da banca, longe dos pacotes, e fala. No "cabem só quatro", quatro pacotes na mão de Dedé, ao lado da foto com cinco. No "perdeu poder de compra", a foto e a cena de agora lado a lado. No "isso tem um nome: inflação", várias etiquetas da cidade sobem um pouco ao mesmo tempo. No "é preciso acompanhar muitos preços", uma lupa passa por várias etiquetas, uma por vez. No "Ela separou cem reais para a cesta de compras do mês", a cesta da família e uma barra de cem. No "a mesma cesta custa cento e dez", uma barra de cento e dez alinhada embaixo da de cem, na mesma escala. No "o que acontece agora?", pausa final de quatro segundos, sem marcar o trecho que passa.''',
)

P['a07-p01'] = dict(
    title='Quem decide a Selic?',
    objective='Ler uma notícia que separa um preço em reais de uma taxa de juros em por cento ao ano, reconhecer o Copom e calcular a mudança em pontos percentuais.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[thoughtful]'],
    script='''O jornal da cidade chegou com duas notícias lado a lado. Na primeira, o pão da padaria continua custando dois reais. Na segunda, a Selic passou de dez para doze por cento ao ano. Que nome estranho, né? A Selic é uma taxa de juros que serve de referência para o país, como um ponteiro que outros juros acompanham.

Quem decide a Selic é o Copom, um grupo do Banco Central que se reúne de tempos em tempos. Repare nas unidades: o pão está em reais, e a Selic, em por cento ao ano. Na escala, de dez até doze são dois passos, e cada passo se chama ponto percentual. Então a Selic subiu dois reais? Não, Zappy: a Selic subiu dois pontos percentuais, e esse dois não é dinheiro: não são dois reais.

Com o tempo, juros mais altos deixam mais caro pegar dinheiro emprestado, e isso pode mexer com as compras e com os preços. Então pense comigo: no dia seguinte à notícia, a padaria é obrigada a aumentar o pão?''',
    screenDirection='''No "O jornal da cidade chegou com duas notícias", um jornal desenhado com selo de exemplo e as duas notícias recortadas lado a lado. No "o pão da padaria continua custando dois reais", a etiqueta do pão com R$ 2 em destaque. No "a Selic passou de dez para doze por cento ao ano", a notícia da Selic com 10% e 12% ao ano. No "Que nome estranho, né?", Helena com a expressão de surpresa por um instante. No "como um ponteiro", um mostrador com ponteiro que mostradores menores acompanham. No "Quem decide a Selic é o Copom", uma mesa com figurantes de terno e blazer diante de um prédio de colunas sem bandeira nem brasão. No "Repare nas unidades", os cartões reais e por cento ao ano em destaque, um de cada vez. No "de dez até doze são dois passos", um marcador caminha na escala de 10 a 12 em dois passos, e cada passo acende. No "Então a Selic subiu dois reais?", o Zappy pousa no alto da escala, longe dos cartões, e fala. No "não são dois reais", o cartão R$ 2 fica riscado ao lado da escala. No "a padaria é obrigada a aumentar o pão?", a etiqueta do pão parada em R$ 2 ao lado da escala; pausa final de quatro segundos.''',
)

P['a07-p02'] = dict(
    title='O que a cidade produziu',
    objective='Explicar que o PIB soma os produtos finais e os serviços produzidos num lugar e num período, sem contar duas vezes, e que ele não mostra quanto cada família recebeu.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[curious]'],
    script='''Hoje a cidade acordou cedo. A padaria vendeu cinquenta reais de pão para as famílias, e para fazer esses pães usou vinte reais de farinha. Se a gente quiser medir o que a cidade produziu, soma os cinquenta do pão e mais os vinte da farinha?

Não, porque a farinha já está dentro do pão: o preço do pão já paga a farinha. Somar de novo seria contar a mesma coisa duas vezes. Por isso, a conta usa só o que chega pronto para quem vai usar, os produtos finais, e também os serviços, como um conserto de bicicleta. Somando o valor de tudo o que foi produzido de novo num lugar, durante um tempo, a gente chega a um número chamado PIB.

Agora imagine que este ano a cidade produziu mais do que no ano passado, e o PIB cresceu. Só com esse número, dá para saber se cada família da cidade passou a ganhar mais?''',
    screenDirection='''No "Hoje a cidade acordou cedo", a rua da cidade de manhã: padaria aberta, oficina ao lado e famílias na calçada, figurantes. No "A padaria vendeu cinquenta reais de pão", uma barra de cinquenta ao lado dos pães. No "usou vinte reais de farinha", um saco de farinha com uma barra de vinte. No "soma os cinquenta do pão e mais os vinte da farinha?", a barra da farinha flutua ao lado da barra do pão; pausa de três segundos. No "a farinha já está dentro do pão", a barra da farinha encaixa dentro da barra do pão, sem aumentar o tamanho dela. No "como um conserto de bicicleta", o mecânico, figurante, entrega uma bicicleta consertada. No "um número chamado PIB", uma caixa com o rótulo PIB recebe a barra do pão e o conserto. No "este ano a cidade produziu mais", a caixa do PIB fica maior que a do ano passado. No "dá para saber se cada família da cidade passou a ganhar mais?", casinhas com pontos de interrogação ao lado da caixa; pausa final de quatro segundos.''',
)

P['a08-p01'] = dict(
    title='De onde veio o aumento?',
    objective='Separar o saldo de hoje das previsões, reconhecer o aporte como origem do aumento e distinguir aporte de rendimento.',
    voiceTags=['[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[curious]'],
    script='''Debinha está juntando dinheiro para a excursão do fim do ano, e já tinha vinte reais guardados numa conta de brincadeira. Hoje a avó depositou mais quinze. Obrigada, vó, a excursão está chegando! No extrato também aparece um aviso: rendimento previsto de dois reais, só para o mês que vem. Quanto ela tem hoje, de verdade?

Hoje são trinta e cinco: os vinte de antes e os quinze do depósito, que também é um aporte. Guardar uma parte para usar depois se chama poupar, e repare que todo o aumento de hoje veio do aporte. O aviso fala de outra coisa, o rendimento: o que uma aplicação acrescenta pelas regras dela. E ele só conta quando entra de verdade.

Um mês depois, o extrato mostra trinta e sete reais, e ninguém depositou nem tirou nada nesse tempo. De onde veio essa diferença, e de quanto ela é?''',
    screenDirection='''No "Debinha está juntando dinheiro para a excursão", Debinha em casa, de roupa de casa, com o extrato de brincadeira na mesa. No "já tinha vinte reais guardados", a barra de saldo com vinte preenchidos. No "Hoje a avó depositou mais quinze", um bloco de quinze entra na barra, com o calendário marcando hoje. No "Obrigada, vó, a excursão está chegando!", a Debinha fala e abraça a avó. No "rendimento previsto de dois reais", uma etiqueta tracejada de dois fica fora da barra, presa à folha do mês que vem. No "Quanto ela tem hoje, de verdade?", pausa de três segundos com a etiqueta fora da barra. No "Hoje são trinta e cinco", contorno na barra com vinte e quinze e o número 35. No "repare que todo o aumento de hoje veio do aporte", o bloco de quinze pisca uma vez. No "O aviso fala de outra coisa, o rendimento", a etiqueta tracejada ganha o rótulo rendimento e continua fora. No "Um mês depois, o extrato mostra trinta e sete reais", a folha do calendário vira e o extrato mostra 37, sem nenhuma linha nova de depósito. No "De onde veio essa diferença", pausa final de quatro segundos, sem destacar nenhum bloco.''',
)

P['a08-p02'] = dict(
    title='Dá para usar a tempo?',
    objective='Reconhecer a liquidez como a possibilidade de usar o dinheiro na hora em que ele é necessário e comparar duas opções pela data da necessidade.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[thoughtful]'],
    script='''O passeio da escola é na sexta, e Dedé precisa de vinte reais até lá. Ele pode guardar esse dinheiro em dois lugares. No primeiro, dá para tirar quando quiser. No segundo, o dinheiro rende um pouco mais, mas só pode sair no fim do mês. Qual dos dois serve para o passeio?

O primeiro, porque, no segundo, o dinheiro ainda estaria preso na sexta. Render mais não ajuda se o dinheiro só chega depois do passeio. Conseguir usar o dinheiro na hora em que precisa, sem perder valor, tem um nome: liquidez. O primeiro lugar tem mais liquidez.

Só que a data não é a única coisa que pode dar errado quando alguém guarda dinheiro num lugar. Pense comigo: além de o dinheiro ficar preso, o que mais pode acontecer com ele?''',
    screenDirection='''No "O passeio da escola é na sexta", Dedé, de mochila azul, diante de um calendário da semana com a sexta marcada por um ônibus desenhado. No "Ele pode guardar esse dinheiro em dois lugares", duas caixas na mesa: a primeira aberta e a segunda com um cadeado e um calendário pendurado. No "só pode sair no fim do mês", o calendário da segunda caixa mostra o último dia do mês marcado, depois da sexta. No "Qual dos dois serve para o passeio?", pausa de três segundos com as duas caixas paradas. No "o dinheiro ainda estaria preso na sexta", uma linha vertical na sexta passa pelas duas caixas: a primeira aberta, a segunda ainda trancada. No "tem um nome: liquidez", a primeira caixa ganha um contorno e o rótulo liquidez. No "a data não é a única coisa que pode dar errado", as duas caixas se afastam, e aparecem dois lugares vazios ao lado do calendário. No "o que mais pode acontecer com ele?", pausa final de quatro segundos, com os dois lugares vazios pulsando.''',
    optionalActivity=dict(
        title='Precisa amanhã ou depois?',
        format='comparação de dois cartões e uma folha de calendário do mês',
        reason='Poder usar o dinheiro é uma relação de tempo; datas marcadas num calendário deixam a liquidez concreta.',
        instructions='Desenhe dois cartões e uma folha de calendário do mês. O cartão A deixa tirar o dinheiro em qualquer dia; o cartão B só libera no dia 20. Marque hoje no dia 3 e conte que o dinheiro é para o dia 5. Pergunte qual cartão serve. Depois mude: o dinheiro só vai ser usado no dia 25. Pergunte o que mudou e o que ainda seria preciso conferir antes de escolher.',
        feedback='Para o dia 5, só o A serve, porque o B ainda está preso. Para o dia 25, os dois servem pela data; para escolher, ainda é preciso olhar outras coisas, como quem guarda o dinheiro e se o valor pode cair.',
        evidence='Usa a data da necessidade para justificar e percebe que, quando o prazo muda, a comparação muda.',
    ),
)

P['a09-p01'] = dict(
    objective='Classificar regras de renda fixa em prefixada, pós-fixada e híbrida e reconhecer que conhecer a regra não garante receber.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[thoughtful]'],
    script='''Lembra do empréstimo de Dedé, que ele devolveu com juros? Na renda fixa é o contrário: quem aplica o dinheiro é quem empresta. Então quem aplica vira o banco da história? Quase isso, Zappy: quem aplica empresta, e quem pega emprestado combina desde o começo a regra dos juros. Na mesa estão três contratos de brincadeira, cada um com uma regra.

O primeiro paga nove por cento ao ano: o número fica travado desde o início, como um cadeado. Essa regra é prefixada. O segundo paga cem por cento do CDI, uma taxa de juros que muda com o tempo, então o contrato acompanha esse ponteiro, que pode subir ou descer. Essa é pós-fixada. E o terceiro junta as duas coisas, IPCA mais quatro por cento ao ano: um pedaço segue um ponteiro e o outro fica travado. Essa regra se chama híbrida.

Conhecer a regra ajuda muito, mas não garante receber: quem pegou emprestado ainda precisa conseguir pagar. Agora olhe o terceiro contrato de novo. Se o IPCA mudar, que parte da regra continua igual?''',
    screenDirection='''No "Lembra do empréstimo de Dedé", a barra azul e as barrinhas douradas da aula de juros aparecem pequenas por um instante. No "quem aplica o dinheiro é quem empresta", uma seta sai da família, figurante, e vai até um prédio sem logotipo; uma seta tracejada volta. No "Então quem aplica vira o banco da história?", o Zappy pousa na ponta da seta, longe do prédio, e fala. No "Na mesa estão três contratos de brincadeira", três cartões de contrato na mesa, com selo de exemplo, e uma legenda lateral vazia. No "como um cadeado", o 9% do primeiro cartão ganha um cadeado, e o cadeado vai para a legenda com a palavra prefixada. No "O segundo paga cem por cento do CDI", o 100% e o nome CDI aparecem separados no segundo cartão. No "o contrato acompanha esse ponteiro", um ponteiro balança sobre o CDI e vai para a legenda com a palavra pós-fixada. No "E o terceiro junta as duas coisas", o IPCA ganha um ponteiro e o 4% um cadeado, cada um com sua cor e sua forma; os dois juntos vão para a legenda com a palavra híbrida. No "ainda precisa conseguir pagar", a seta de volta ganha um ponto de interrogação. No "que parte da regra continua igual?", o terceiro cartão com os dois pedaços no mesmo destaque, sem nenhum marcado; pausa final de quatro segundos.''',
)

P['a09-p02'] = dict(
    title='Juros de um lado, preços do outro',
    objective='Separar as referências de juros das referências de preços e reconhecer que cada contrato pede o dado da sua própria referência.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[thoughtful]'],
    script='''Nos contratos e nas notícias aparecem umas letras juntas: Selic, CDI, IPCA, IGP-M. Parece sopa de letrinhas, né? Mas cada sigla é o nome de um número que alguém acompanha, e esses números são de dois tipos.

Uns acompanham os juros, como um ponteiro. Outros acompanham os preços do que as famílias compram, como uma cesta de mercado. Lembra da Selic, da notícia do Copom? Ela é uma taxa de juros, então vai para o lado do ponteiro. Com as outras siglas, vale ler o que cada uma mede antes de escolher o lado, e ninguém precisa decorar.

Agora imagine que o contrato da avó de Debinha segue o CDI, e o jornal de hoje diz que os preços subiram. Só com essa notícia, dá para saber quanto o contrato rendeu?''',
    screenDirection='''No "Nos contratos e nas notícias aparecem umas letras juntas", quatro cartões de sigla soltos na mesa: Selic, CDI, IPCA e IGP-M. No "Parece sopa de letrinhas, né?", meme vetorial de dois segundos: uma tigela de sopa com letrinhas boiando. No "esses números são de dois tipos", a mesa ganha dois grupos vazios, um com o desenho de um ponteiro e outro com uma cesta de mercado. No "Uns acompanham os juros, como um ponteiro", o grupo do ponteiro pisca uma vez. No "como uma cesta de mercado", o grupo da cesta pisca uma vez. No "Lembra da Selic, da notícia do Copom?", o recorte do jornal da aula 7 aparece pequeno no canto. No "vai para o lado do ponteiro", o cartão Selic desliza para o grupo do ponteiro; os outros continuam soltos. No "o contrato da avó de Debinha segue o CDI", um cartão de contrato com o nome CDI e, ao lado, um jornal com uma seta para cima sobre uma cesta. No "dá para saber quanto o contrato rendeu?", contrato e jornal lado a lado, sem ligação entre eles; pausa final de quatro segundos.''',
)

P['a10-p01'] = dict(
    title='Poupar e poupança',
    objective='Distinguir o hábito de poupar da poupança e comparar, no calendário, a data em que o dinheiro pode sair com a data do rendimento.',
    voiceTags=['[upbeat, welcoming voice]', '[confident, clear, unhurried voice]', '[thoughtful]'],
    script='''Poupar é guardar uma parte do dinheiro para depois, num cofrinho, numa gaveta ou num banco. Já a poupança é um lugar do banco, com regras próprias. As duas palavras parecem iguais, mas uma é o que você faz, e a outra é onde o dinheiro fica.

Uma das regras da poupança é o aniversário do depósito. Até o dinheiro faz aniversário! A avó de Debinha guardou dinheiro na poupança no dia cinco de março. O aniversário desse depósito é no mesmo dia do mês seguinte, cinco de abril, e é nesse dia que entra o rendimento do mês. No calendário, uma linha liga um dia cinco ao outro.

Só que, no dia vinte de março, a família precisou do dinheiro. Ela pode tirar tudo nesse dia, porque o dinheiro da poupança fica à mão. Mas o depósito ainda não fez aniversário. Então, quem tirou tudo no dia vinte leva o quê para casa?''',
    screenDirection='''No "Poupar é guardar uma parte do dinheiro para depois", um cofrinho, uma gaveta e um prédio de banco sem logotipo, lado a lado. No "Já a poupança é um lugar do banco", só o prédio do banco fica em destaque, com uma caderneta desenhada. No "uma é o que você faz, e a outra é onde o dinheiro fica", a mão de Debinha põe uma moeda no cofrinho de um lado, e a caderneta fica do outro. No "Até o dinheiro faz aniversário!", a Debinha fala, rindo, ao lado da caderneta. No "guardou dinheiro na poupança no dia cinco de março", um calendário de março e abril lado a lado, com o dia 5 de março marcado. No "cinco de abril", um bolo de aniversário pequeno no dia 5 de abril. No "uma linha liga um dia cinco ao outro", a linha se desenha de um dia 5 ao outro. No "no dia vinte de março, a família precisou do dinheiro", o dia 20 de março pisca uma vez, e a linha se divide em dois caminhos. No "Ela pode tirar tudo nesse dia", no caminho de cima, a caderneta abre e o dinheiro sai no dia 20. No "leva o quê para casa?", os dois caminhos parados, sem nada marcado no bolo; pausa final de quatro segundos.''',
)

P['a10-p02'] = dict(
    title='Emprestar ao governo',
    objective='Reconhecer o título público como um empréstimo ao governo federal, com regras e objetivos diferentes e o mesmo devedor.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[thoughtful]'],
    script='''Sabe a escola pública, o posto de saúde e a pracinha? Quem cuida deles é o governo. E, às vezes, o governo precisa de dinheiro emprestado para pagar as contas do país.

Um jeito de emprestar para o governo é comprar um título público, do Tesouro Nacional. Siga a seta: o dinheiro sai da família e vai até o governo, e o combinado diz quando ele volta e com quais juros. Os títulos podem ter regras diferentes, como as dos contratos da mesa, e alguns têm um objetivo no próprio nome, como juntar para os estudos ou garantir uma renda por muitos anos.

A avó de Debinha comprou um título pensando nos estudos da neta. Um vizinho comprou outro, pensando numa renda para quando parar de trabalhar. Os objetivos são diferentes. E quem pegou o dinheiro emprestado, também muda de um título para o outro?''',
    screenDirection='''No "Sabe a escola pública, o posto de saúde e a pracinha?", a rua da cidade com a escola, o posto de saúde e a pracinha, sem bandeira nem brasão. No "o governo precisa de dinheiro emprestado", um prédio de colunas sem bandeira, brasão nem texto, com um balão de contas a pagar. No "Siga a seta", uma seta sai da família, figurante, e chega ao prédio; uma seta tracejada de outra cor faz o caminho de volta. No "Os títulos podem ter regras diferentes", o cadeado e o ponteiro da legenda da aula 9 aparecem pequenos ao lado do prédio. No "alguns têm um objetivo no próprio nome", dois cartões de título sem nome, um com um livro e uma mochila e outro com uma cadeira de balanço. No "A avó de Debinha comprou um título pensando nos estudos da neta", a avó entrega um cartão de título; Debinha, de roupa de casa, ao lado. No "Um vizinho comprou outro", o vizinho, figurante, entrega o outro cartão. No "também muda de um título para o outro?", as duas setas desenhadas pela metade, sem chegar a nenhum destino; pausa final de quatro segundos.''',
)

P['a11-p01'] = dict(
    objective='Seguir o dinheiro até quem assumiu a dívida no CDB, no RDC e na debênture e separar a dívida da ação, que é participação na empresa.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[thoughtful]'],
    script='''Quando alguém aplica dinheiro num papel de dívida, vale uma pergunta: quem ficou com o dinheiro e prometeu devolver? É só seguir a seta. Num CDB, a pessoa empresta para um banco. Num RDC, empresta para uma cooperativa de crédito, que funciona como um banco dos próprios associados.

Uma empresa também pode pegar dinheiro emprestado, com um papel chamado debênture, como a fábrica de bicicletas da cidade. Em todos esses casos, quem empresta é credor: tem o direito de receber de volta, com juros. Já a ação é diferente. Ela não é um empréstimo, é um pedacinho da empresa, como uma fatia de pizza. Quem tem uma ação é sócio, um dos donos.

Agora pense na fábrica de bicicletas. Se uma pessoa trocar a debênture dela por uma ação da mesma fábrica, o papel dela muda como?''',
    screenDirection='''No "quem ficou com o dinheiro e prometeu devolver?", três cartões na mesa, com selo de exemplo, e uma seta que espera. No "Num CDB, a pessoa empresta para um banco", a seta sai do cartão CDB até um prédio de banco sem logotipo. No "Num RDC, empresta para uma cooperativa de crédito", outra seta sai do cartão RDC até uma casa com várias pessoas lado a lado, a cooperativa. No "um papel chamado debênture", a terceira seta sai do cartão debênture até a fábrica de bicicletas. No "quem empresta é credor", as três setas ganham uma seta tracejada de volta. No "Já a ação é diferente", um quarto cartão, ação, aparece sem seta. No "como uma fatia de pizza", meme vetorial de dois segundos: uma pizza com o desenho da fábrica, e uma fatia sai. No "Quem tem uma ação é sócio", a fatia vai para o cartão ação. No "o papel dela muda como?", o cartão debênture e o cartão ação lado a lado, sem seta entre eles; pausa final de quatro segundos.''',
)

P['a11-p02'] = dict(
    title='Um escudo com limite',
    objective='Reconhecer o FGC como uma proteção com regras e limite, que não cobre todo produto, e conferir que o limite vale por pessoa em cada grupo de bancos.',
    voiceTags=['[curious]', '[engaging, energetic, conversational voice]', '[thoughtful]'],
    script='''Lembra do CDB, em que a pessoa empresta para o banco? E se o banco quebrar e não conseguir devolver? Boa pergunta, Zappy! Para alguns produtos, como o CDB, existe uma proteção chamada FGC. Ela funciona como um escudo: se o banco não pagar, o FGC devolve o dinheiro, até um limite.

Só que o escudo tem regras escritas. Ele não cobre tudo: a ação, por exemplo, fica de fora, porque ação não é empréstimo. E o limite vale por pessoa, em cada grupo de bancos. Um grupo é como uma família de bancos com o mesmo dono. Imagine um escudo que cobre até dez fichas: se alguém perder doze, duas ficam de fora.

Agora a avó de Debinha tem dois depósitos com nomes diferentes, um CDB e um RDB, num mesmo grupo de bancos. Para conferir o limite do escudo, cada depósito ganha um escudo só dele, ou os dois contam juntos?''',
    screenDirection='''No "Lembra do CDB", o cartão CDB com a seta de volta tracejada do banco. No "E se o banco quebrar e não conseguir devolver?", o Zappy pousa ao lado do cartão e fala; a seta de volta se apaga. No "existe uma proteção chamada FGC", um escudo com as letras FGC cobre o cartão CDB. No "até um limite", o escudo ganha uma marca de altura, como uma régua. No "Só que o escudo tem regras escritas", uma folha de regras com três ícones em linha (produto, pessoa e limite), sem texto miúdo. No "a ação, por exemplo, fica de fora", o cartão ação aparece ao lado, fora do escudo. No "Um grupo é como uma família de bancos com o mesmo dono", três prédios de banco com toldos de cores diferentes, ligados por uma faixa com o mesmo desenho. No "Imagine um escudo que cobre até dez fichas", doze fichas atrás de um escudo da altura de dez; duas ficam acima da borda. No "ou os dois contam juntos?", dois cartões, CDB e RDB, dentro da faixa do mesmo grupo, e o escudo parado acima, sem cobrir nenhum; pausa final de quatro segundos.''',
)

P['a12-p01'] = dict(
    title='O resultado de uma ação',
    objective='Reconhecer a ação como parte de uma empresa e calcular um resultado bruto com compra, dividendo e venda, sem prometer ganho.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[thoughtful]'],
    script='''Lembra da fatia de pizza? Uma ação é um pedacinho de uma empresa. Numa simulação, Dedé comprou uma ação da sorveteria da cidade por cinquenta reais. No verão, a sorveteria vendeu bastante e dividiu uma parte do lucro com os donos, e Dedé recebeu quatro reais. Essa parte do lucro se chama dividendo.

Meses depois, Dedé vendeu a ação por quarenta e oito, dois reais a menos do que pagou. Ah, não, perdi dois reais! Então ele perdeu dinheiro? Para saber, junte tudo o que voltou para ele: quarenta e oito da venda mais quatro do dividendo dão cinquenta e dois. Comparando com os cinquenta que pagou, sobraram dois reais, sem contar taxas. E o preço que a ação teve depois da venda não entra, porque esse dinheiro não passou pela mão dele.

Os preços sobem e descem, e o dividendo não é garantido, então este resultado não ajuda a prever o próximo. Agora pense: se a venda tivesse sido por quarenta e seis, com o mesmo dividendo, como ficaria a conta?''',
    screenDirection='''No "Lembra da fatia de pizza?", a pizza da aula anterior aparece por um instante no canto. No "Dedé comprou uma ação da sorveteria da cidade por cinquenta reais", a fachada da sorveteria vira um quebra-cabeça e um pedacinho vai para a mão de Dedé; cinquenta reais vão para o balcão. No "No verão, a sorveteria vendeu bastante", sol e fila de figurantes na porta da sorveteria. No "Dedé recebeu quatro reais", quatro reais entram na carteira de Dedé, e uma linha do tempo com compra e dividendo aparece embaixo. No "Meses depois, Dedé vendeu a ação por quarenta e oito", a linha do tempo ganha a venda. No "Ah, não, perdi dois reais!", o Dedé fala, com a mão na testa. No "Então ele perdeu dinheiro?", pausa de três segundos com a linha do tempo parada. No "junte tudo o que voltou para ele", a venda e o dividendo se juntam numa barra de 52, ao lado da barra de 50 da compra, na mesma escala. No "sobraram dois reais, sem contar taxas", o pedaço que passa da barra de 50 ganha contorno. No "o preço que a ação teve depois da venda não entra", uma etiqueta de preço mais adiante na linha do tempo fica apagada, sem número. No "como ficaria a conta?", a etiqueta da venda fica tracejada, sem número novo; pausa final de quatro segundos.''',
)

P['a12-p02'] = dict(
    title='A bolsa e o placar',
    objective='Distinguir a bolsa, o lugar onde se negociam ações, do Ibovespa, um número que resume um grupo de ações.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[thoughtful]'],
    script='''Onde as pessoas compram e vendem pedacinhos de empresas? Num lugar parecido com uma feira, só que organizado por computadores, em que quem quer vender encontra quem quer comprar. Esse lugar é a bolsa de valores, e, no Brasil, a bolsa se chama B3.

Nas notícias também aparece outro nome: Ibovespa. Ele não é um lugar. É um número que resume como foi um grupo grande de ações, como o placar de um time. O placar conta como o time inteiro foi no jogo, mas não conta o que cada jogador fez. Na bolsa também se negociam outros tipos de papel, e o nome de cada um costuma trazer uma pista do que ele acompanha.

Hoje o jornal disse que o Ibovespa subiu. Então pense comigo: só com essa notícia, dá para dizer que todas as ações do grupo subiram?''',
    screenDirection='''No "Onde as pessoas compram e vendem pedacinhos de empresas?", pedacinhos de várias lojas da cidade flutuam ao lado de Helena. No "Num lugar parecido com uma feira", uma feira em que figurantes trocam cartões de pedacinhos, que vira um painel de computadores fictício, sem botão de compra nem número real. No "a bolsa se chama B3", o cartão B3 aparece sobre o painel, com um contorno tracejado em volta do lugar. No "Ele não é um lugar", o cartão Ibovespa aparece do outro lado, fora do contorno. No "como o placar de um time", meme vetorial de dois segundos: um placar de futebol com o time na frente. No "não conta o que cada jogador fez", os jogadores lado a lado, de costas, sem mostrar quem jogou bem. No "outros tipos de papel", três cartões virados passam pelo painel, sem nome. No "Hoje o jornal disse que o Ibovespa subiu", o cartão Ibovespa ganha uma seta para cima. No "dá para dizer que todas as ações do grupo subiram?", as ações do grupo cobertas por cartões virados; pausa final de quatro segundos.''',
)

P['a13-p01'] = dict(
    title='Frete, desconto e senha',
    objective='Comparar ofertas pelo total com frete e desconto, mesmo com pressa no anúncio, e parar diante de um pedido de senha.',
    voiceTags=['[curious]', '[confident, clear, unhurried voice]', '[thoughtful]'],
    script='''Debinha e a avó estão escolhendo uma mochila pela internet. Lembra da caixa de tintas com frete? Aqui acontece a mesma coisa, só que com pressa. Na loja A, a mochila custa quarenta reais, e um anúncio pisca: só hoje! Corre, vó, antes que acabe! Na loja B, a mesma mochila custa cinquenta, com entrega incluída. Qual parece mais barata?

Antes de correr, abra a entrega: a loja A cobra quinze de frete, e quarenta mais quinze dão cinquenta e cinco. Só que a loja A também tem um desconto confirmado de cinco reais. Então junte produto e frete e tire o desconto uma vez só: de cinquenta e cinco, volta para cinquenta. Com tudo junto, as lojas empatam, e quem mostrou isso foi a conta, não o anúncio.

E, de repente, chega uma mensagem: mande sua senha e ganhe mais desconto! Senha não se manda para ninguém, nem um pedacinho dela. O certo é parar, não clicar em nada e chamar um adulto de confiança. Agora é a sua vez de conferir as lojas com calma.''',
    screenDirection='''No "Debinha e a avó estão escolhendo uma mochila pela internet", Debinha, de uniforme da escola, e a avó diante de um computador desenhado. No "Lembra da caixa de tintas com frete?", o quadro de preço, frete e total da aula 3 aparece pequeno por um instante. No "um anúncio pisca", a página da loja A com a mochila e um relógio de contagem, sem marca, link ou botão. No "Corre, vó, antes que acabe!", a Debinha fala, apontando o relógio. No "Na loja B, a mesma mochila custa cinquenta", a página da loja B ao lado, com o selo de entrega incluída. No "Qual parece mais barata?", pausa de três segundos com as duas etiquetas. No "a loja A cobra quinze de frete", aproximar a linha do frete embaixo do preço de A. No "quarenta mais quinze dão cinquenta e cinco", um quadro com preço, frete, desconto e total abre uma coluna por vez, só na linha A. No "tire o desconto uma vez só", o desconto de cinco sai do total uma única vez, e o total vira 50. No "as lojas empatam", os totais 50 e 50 lado a lado, na mesma escala. No "chega uma mensagem", um balão de mensagem desenhado com um cadeado e a palavra senha, sem link, botão ou campo de dados. No "O certo é parar", Debinha tira as mãos do teclado e se vira para a avó, que se aproxima. No "Agora é a sua vez", as duas lojas de volta, sem o total.''',
)

P['a13-p02'] = dict(
    title='O que a pergunta pede?',
    objective='Achar a palavra que decide uma pergunta, separar os dados que ela pede e conferir se a resposta faz sentido.',
    voiceTags=['[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[curious]'],
    script='''Numa prova ou num jogo, às vezes a gente erra uma conta que sabia fazer, só porque respondeu outra pergunta. Olha este caso: Dedé tinha trinta figurinhas e ganhou doze de um amigo. A pergunta é: quantas figurinhas ele ganhou? Trinta mais doze, ele ganhou quarenta e duas! Calma, Zappy: antes de calcular, qual é a palavra que decide?

É ganhou. Então a resposta é doze, e não dá para somar com as trinta, porque quarenta e duas responderia outra pergunta: com quantas ele ficou. Por isso vale seguir quatro passos: ler a pergunta com calma, achar a palavra que decide, separar os dados que ela pede e, no fim, conferir se a resposta faz sentido.

Agora uma questão de prova: alguém pegou oitenta reais emprestados e devolveu cem, e a única cobrança a mais foi de juros. A pergunta é: quanto a pessoa pagou só de juros? Qual é a palavra que decide, e quais dados você vai usar?''',
    screenDirection='''No "Numa prova ou num jogo", Helena em plano médio, com um balão de pergunta ao lado. No "Dedé tinha trinta figurinhas", Dedé à mesa com trinta figurinhas em três montes de dez; um amigo, figurante, entrega mais doze. No "quantas figurinhas ele ganhou?", a pergunta num balão grande, com a palavra ganhou sublinhada. No "Trinta mais doze, ele ganhou quarenta e duas!", o Zappy pousa na borda da mesa, longe das figurinhas, e fala. No "qual é a palavra que decide?", pausa de três segundos com as figurinhas paradas. No "É ganhou", contorno só nas doze figurinhas do amigo. No "quarenta e duas responderia outra pergunta", um segundo balão, com quantas ficou, aparece apagado ao lado. No "vale seguir quatro passos", quatro ícones em fila, sem relógio nem nota: um olho lendo, um sublinhado, uma lupa nos dados e um visto de conferir. No "Agora uma questão de prova", um cartão de questão com duas barras alinhadas, uma de 80 e outra de 100, e a palavra juros ainda sem destaque. No "quais dados você vai usar?", pausa final de quatro segundos, sem destaque em nenhuma parte das barras.''',
)

# Falas do Zappy no Faça você: só texto, mesmas cenas, números, opções e respostas.
FV_TROCAS = {
    3: [('O objetivo da compra já foi atendido.', 'Pense no que a exposição ainda precisa hoje.')],
    4: [('Quando um gasto diminui, o saldo cresce.', 'Veja para onde vão os quatro reais do recibo.')],
    5: [('Compare quarenta mais três com quarenta e quatro.', 'Troque só o frete de A e refaça o total.')],
    6: [('Comece em vinte. Passe por trinta e cinco, cinquenta e sessenta e cinco. Continue até a quinta semana.',
         'Comece em vinte e dê um salto de quinze a cada semana, até a quinta.')],
    8: [('Compare o preço de oitenta com o preço final do quadro.', 'No desconto único, a parte que sai é calculada uma vez só, sobre os cem.'),
        ('O segundo desconto vale nove reais. Retire esse valor da etiqueta de noventa.', 'O segundo desconto é a décima parte da etiqueta nova, e não da de cem.')],
    10: [('Acrescente dez em um caminho e onze no outro.', 'Em cada caminho, ache a base do segundo período antes de somar.')],
    12: [('Um índice considera muitos produtos e serviços.', 'Pense nos outros preços que existem além dessa cesta.')],
    14: [('A farinha já está no pão. O conserto é um serviço novo.', 'Pergunte de cada linha: foi feito neste ano? Já está dentro de outro produto?'),
         ('O total da produção não mostra as parcelas das famílias.', 'Volte à pergunta: o que você precisaria saber sobre cada família?')],
    17: [('Procure o índice de preços e o sinal de mais.', 'Lembre qual pedaço da regra foi travado no começo.')],
    18: [('A taxa básica é a Selic. O índice amplo é o IPCA.', 'Leia cada descrição e procure a sigla que mede aquilo.')],
    19: [('O dia vinte fica entre os dois dias cinco.', 'Comece pelo dia em que o dinheiro entrou.')],
    22: [('Observe o conglomerado financeiro.', 'Observe o grupo de cada depósito.')],
    23: [('Inclua o pagamento, a venda e a compra.', 'Pense no dinheiro que saiu e no que voltou para quem comprou.'),
         ('Junte quarenta e seis e quatro. Compare com cinquenta.', 'Mantenha o dividendo e troque só o preço da venda.')],
    26: [('O capital é o início. O montante é o total devolvido.', 'Releia a história: quanto foi emprestado e quanto voltou?')],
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
        for de, para in FV_TROCAS.get(cena, []):
            assert de in texto or para in texto, (cena, de)
            texto = texto.replace(de, para)
        aula['casos'][i] = json.loads(texto)
fv_path.write_bytes(json.dumps(fv, ensure_ascii=False, indent=2).encode('utf-8'))

for chave, novo in P.items():
    tudo = novo['script'] + novo['screenDirection'] + json.dumps(novo.get('optionalActivity'), ensure_ascii=False)
    assert chr(0x2014) not in tudo and chr(0x2013) not in tudo, chave
print(f'{len(P)} partes aplicadas em curso.json; faca-voce.json alinhado.')
