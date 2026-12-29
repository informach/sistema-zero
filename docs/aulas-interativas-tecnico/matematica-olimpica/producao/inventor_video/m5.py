"""Inventor, módulo 5: aulas 17 a 20 (o que uma regra garante e o contraexemplo, invariantes, códigos na balança, mediana e média).

As aulas 17 e 18 têm três clipes (o engano fecha a aula depois do Faça você); as aulas 19 e 20 têm dois
(`ideia` e `aplicar`), e o Faça você vem depois do clipe 2 e fecha a aula.
"""
from . import B, C, D, F, H, V, X, Z, Zp

FIGURINOS = {
}

CENARIOS = {
    'escape-room-da-feira': 'Sala de fuga montada pela turma na feira cultural da escola: portas de papelão pintadas com cadeados coloridos, baús de madeira com fitas, um cronômetro grande na parede e placas com as regras; a vista de frente de uma placa e de uma porta',
    'praca-com-pista-de-skate': 'Praça do bairro com uma pista de skate pequena, bancos, árvores e um cartaz do passeio de bicicleta de domingo preso num poste, com a regra do capacete escrita grande',
}

AULAS = {
 # ───────────── Aula 17 · o que uma regra garante (jogo: aula_con_pistas, com previsão e "Por quê?")
 17: dict(
  objetivo='Tirar de uma regra com todo só o que ela garante, sem usá-la ao contrário, e derrubar uma conclusão com um contraexemplo, sabendo que vários testes favoráveis não bastam.',
  rever=('No vídeo: uma regra com todo vale para cada um daquele tipo e não diz nada dos outros.',
         'No vídeo: para derrubar uma conclusão, basta um contraexemplo.'),
  clipes=[
   C('O que a placa garante', [H, B, Zp], 'escape-room-da-feira', {B: 'debinha-inventor-escola'},
     ['porta-de-papelao', 'cadeado-vermelho', 'cadeado-azul', 'chave-dourada', 'placa-da-regra', 'seta-da-regra', 'quadro-de-investigacao', 'analogia-aviso-da-piscina'],
     'a placa da regra, a seta e as três portas, paradas, enquanto quem assiste inventa uma regra com todo', [
    F('w', 'Na feira cultural, a turma da Debinha montou uma sala de fuga, e na parede tem uma placa: toda porta com cadeado vermelho abre com a chave dourada.', 'conjunto', 'Sala de fuga da feira; Debinha de uniforme diante de três portas de papelão, uma com cadeado vermelho e duas com cadeado azul; na parede, a placa da regra. Helena à esquerda.', 'h:apresentar/curiosa b:repouso', 'portas', 'situar', 'aparecer', 'cena'),
    F('c', 'A Debinha está diante da porta de cadeado vermelho, com a chave dourada na mão. Essa chave vai abrir a porta, com certeza?', 'detalhe', 'A porta do cadeado vermelho de perto e a chave dourada na mão da Debinha; na área Problema do quadro de investigação, o cadeado vermelho com um ponto de interrogação.', '', 'portas azuis', 'levantar uma hipótese', 'aparecer', 'problema', pausa=3, ancora='Essa chave vai abrir a porta, com certeza?'),
    F('n', 'Vai. A placa fala de toda porta com cadeado vermelho, e essa é uma delas.', 'detalhe', 'A chave gira e o cadeado vermelho se abre; na área Teste, um sinal de certo.', '', 'portas azuis', 'usar a regra', 'troca-estado', 'teste'),
    F('n', 'Dá para escrever a regra com uma seta: cadeado vermelho, seta, chave dourada. A seta se lê assim: se o cadeado é vermelho, então a chave dourada abre.', 'detalhe', 'Embaixo da placa aparece o cadeado vermelho → a chave dourada; a seta pisca uma vez, da esquerda para a direita.', '', 'porta', 'notação com significado', 'aparecer', 'seta'),
    F('c', 'E as portas de cadeado azul?', 'conjunto', 'As duas portas de cadeado azul ganham contorno.', 'h:apontar-d/curiosa b:repouso', 'porta vermelha', 'levantar uma hipótese', 'contorno', 'portas-azuis'),
    Z('Então a chave dourada não abre nenhuma porta azul, né?', 'medio', 'O Zappy aparece no alto, perto da placa e longe das portas azuis, e fala; nada mais se mexe.', 'h:escuta/curiosa b:pensar', 'portas', 'tentar o engano comum'),
    F('c', 'Vamos conferir, Zappy: o que a regra diz delas?', 'conjunto', 'As portas azuis com contorno; a área Hipótese pulsa.', 'h:escuta/curiosa b:pensar', 'tudo', 'levantar uma hipótese', 'lugar-vazio', 'portas-azuis', pausa=3, ancora='o que a regra diz delas?'),
    F('p', 'Nada. A placa só fala das vermelhas, então a chave dourada pode abrir uma porta azul ou não, e só testando para saber. Uma regra com todo vale para cada um daquele tipo e não diz nada dos outros.', 'detalhe', 'Sobre as portas azuis aparecem pontos de interrogação; a seta continua apontando só do cadeado vermelho para a chave.', '', 'seta', 'nomear a ideia', 'aparecer', 'portas-azuis'),
    F('e', 'É como o aviso da piscina: todo mundo que entra na água usa touca. O aviso não diz nada de quem fica sentado na beira.', 'proximo', 'Desenho de 2 a 3 s no mesmo traço: uma piscina com o aviso da touca; quem está na água usa touca, e quem está sentado na beira aparece com e sem touca.', 'h:repouso/satisfeita', 'nada da cena principal', 'analogia', 'analogia', 'quadro-analogia', transicao='corte'),
    F('u', 'Invente uma regra com todo e pense uma coisa que ela garante e uma que ela não diz.', 'conjunto', 'Volta à sala de fuga: a placa, a seta e as três portas, paradas.', 'h:escuta/atencao b:repouso', 'tudo', 'passar a vez', 'contorno', 'placa', pausa=3, transicao='corte'),
    X('u', 'Quem usa touca pode estar só na beira.'),
   ]),
   C('Três testes ou um contraexemplo', [H, D, B], 'escape-room-da-feira', {D: 'dede-inventor-escola', B: 'debinha-inventor-escola'},
     ['bau', 'fita-verde', 'pista-de-papel', 'placa-da-regra', 'tabela-de-testes', 'cartao-do-plano', 'cartao-do-jogo'],
     'a placa “todo quadrado é liso” e o cartão quadrado do jogo, sem nada desenhado por dentro, com o cartão do plano ao lado: a pergunta fica com quem assiste', [
    F('w', 'Na sala seguinte, outra placa: todo baú com fita verde tem uma pista dentro. O Dedé achou uma pista e quis saber se ela só podia ter saído de um baú de fita verde.', 'conjunto', 'Segunda sala da sala de fuga; Dedé e Debinha de uniforme entre cinco baús, alguns com fita verde; a placa na parede; Dedé segura um papel de pista. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'baús', 'situar', 'aparecer', 'cena'),
    F('e', 'Ele abriu três baús que tinham pista, e os três tinham fita verde. Então concluiu: quem tem pista tem fita verde.', 'comparacao', 'Na metade esquerda, a tabela de testes do Dedé com três linhas, cada uma com um baú, uma pista e a fita verde marcada.', '', 'baús', 'mostrar a estratégia 1', 'aparecer', 'tabela-do-dede'),
    F('e', 'A Debinha procurou outro caso: um baú sem fita, com uma pista dentro.', 'comparacao', 'Na metade direita, na mesma altura, a Debinha segura um baú sem fita, aberto, com uma pista dentro; a placa ao lado.', '', 'tabela do Dedé', 'mostrar a estratégia 2', 'aparecer', 'bau-da-debinha'),
    F('c', 'A placa proíbe esse baú?', 'comparacao', 'Nada se mexe; o baú da Debinha pulsa.', '', 'tudo', 'prever', 'contorno', 'bau-da-debinha', pausa=3),
    F('n', 'Não proíbe, porque a placa só fala dos baús de fita verde. Esse baú respeita a regra e derruba a conclusão do Dedé. Um caso assim se chama contraexemplo.', 'comparacao', 'O baú da Debinha ganha contorno verde e o rótulo “Contraexemplo”; a conclusão do Dedé, na tabela, fica riscada.', '', 'placa', 'nomear a ideia', 'contorno', 'bau-da-debinha'),
    F('c', 'Os três testes do Dedé deram certo. Por que eles não bastaram?', 'comparacao', 'As duas metades paradas, lado a lado.', '', 'tudo', 'comparar estratégias', alvo='duas-estrategias', pausa=3, ancora='Por que eles não bastaram?'),
    F('p', 'Porque testes que dão certo só falam daqueles casos. Para derrubar uma conclusão, basta um contraexemplo: um caso que respeita a regra e quebra a conclusão.', 'comparacao', 'Embaixo da tabela, o rótulo “Só esses casos”; embaixo do baú, “Derruba a conclusão”.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez, com cartões. O plano tem três passos: ler a regra, olhar o cartão e concluir.', 'medio', 'Fusão para o palco do jogo da aula 17; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Ler a regra”, “Olhar o cartão”, “Concluir”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'A placa diz: todo quadrado é liso. E o cartão que chega é um quadrado.', 'conjunto', 'Visual do jogo: a placa “todo quadrado é liso” e o cartão quadrado, sem nada desenhado por dentro.', 'h:apontar-d/atencao', 'cartão', 'apresentar o caso', 'aparecer', 'placa-e-cartao'),
    F('c', 'O que essa regra garante sobre esse cartão?', 'conjunto', 'O cartão continua sem nada por dentro.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'cartao-do-jogo', pausa=3),
    X('u', 'Teste sua regra com os cartões.'),
   ]),
   C('Olho no raciocínio: a seta ao contrário', [H, D, B], 'praca-com-pista-de-skate', {D: 'dede-inventor-skate', B: 'debinha-inventor'},
     ['cartaz-do-passeio', 'capacete', 'skate', 'seta-da-regra', 'balao-de-pensamento'],
     'o cartaz com a seta passeio → capacete e a seta do balão riscada, enquanto quem assiste explica em voz alta', [
    F('w', 'O clube de ciclismo do bairro tem uma regra: todo mundo que vai ao passeio de domingo usa capacete.', 'conjunto', 'Praça com a pista de skate; Debinha sentada num banco perto do cartaz do passeio de bicicleta, com a regra do capacete. Helena à esquerda.', 'h:apresentar/curiosa b:sentado', 'cartaz', 'situar', 'aparecer', 'cena'),
    F('t', 'Aí o Dedé apareceu de capacete.', 'conjunto', 'Dedé chega de capacete, com o skate debaixo do braço.', 'd:repouso b:repouso', 'cartaz', 'mostrar o engano', 'mover', 'cena'),
    V('b', 'Olha o Dedé de capacete: então ele vai no passeio de domingo!', 'conjunto', 'Debinha fala, apontando o capacete do Dedé; um balão de pensamento sobre ela: capacete → passeio; nada mais se mexe.', 'd:repouso', 'cartaz', 'mostrar o engano', 'aparecer'),
    F('c', 'Onde está a falha nessa conclusão?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:repouso b:repouso', 'tudo', 'localizar a falha', alvo='balao', pausa=3),
    F('r', 'A regra vai num sentido só: de quem vai ao passeio para o capacete. A Debinha usou a seta ao contrário, do capacete para o passeio, e a regra não garante isso.', 'detalhe', 'No cartaz, a seta passeio → capacete; ao lado, a seta do balão, capacete → passeio, fica riscada.', '', 'cartaz', 'explicar o engano', 'contorno', 'setas'),
    F('n', 'E o próprio Dedé é o contraexemplo: ele usa capacete porque anda de skate, e nem tem bicicleta.', 'conjunto', 'Dedé mostra o skate e dá de ombros, sorrindo; a Debinha ri.', 'h:apresentar/satisfeita d:apresentar b:surpresa', 'cartaz', 'mostrar o contraexemplo', 'troca-estado', 'balao'),
    F('e', 'Uma regra com todo funciona no sentido da seta. Ao contrário, ela não garante nada.', 'medio', 'Helena de frente; atrás dela, o cartaz com a seta certa.', 'h:apresentar/satisfeita', 'cartaz', 'nomear a ideia', 'nenhum', 'cena'),
    F('u', 'Como você explicaria à Debinha por que o capacete do Dedé não prova que ele vai ao passeio?', 'medio', 'A cena parada no cartaz, com as duas setas.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', alvo='setas', pausa=3),
    X('u', 'Um contraexemplo já derruba a volta da regra.'),
   ]),
  ]),

 # ───────────── Aula 18 · invariantes (jogo: aula_inv_invariante, com previsão e "Por quê?")
 18: dict(
  objetivo='Mostrar que um alvo é impossível achando o que nenhuma jogada consegue mudar, como a paridade ou uma soma, e explicar por que muitas tentativas sem sucesso não provam a impossibilidade.',
  rever=('No vídeo: procure o que nenhuma jogada consegue mudar.',
         'No vídeo: o que sai de um monte entra no outro, então a soma dos dois nunca muda.'),
  clipes=[
   C('O que nenhuma jogada muda', [H, D, Zp], 'sala-do-gremio', {D: 'dede-inventor'},
     ['tabuleiro-do-gremio', 'peao', 'carta-de-jogada', 'quadro-de-investigacao', 'bolinhas-em-pares', 'cadeado'],
     'o tabuleiro com as casas ímpares acesas e a casa 10 com o cadeado, enquanto quem assiste diz uma casa possível e uma impossível', [
    F('w', 'O grêmio inventou um jogo de tabuleiro: o peão começa na casa sete, e cada carta manda andar duas casas para frente ou duas para trás.', 'conjunto', 'Sala do grêmio; o tabuleiro numerado de 1 a 20 na mesa, o peão na casa 7; Dedé com as cartas “+2” e “−2” na mão. Helena à esquerda.', 'h:apresentar/curiosa d:sentado', 'tabuleiro', 'situar', 'aparecer', 'cena'),
    F('c', 'O Dedé quer cair na casa dez, que dá prêmio. Aposte: com as cartas certas, ele chega lá?', 'detalhe', 'A casa 10 ganha uma estrela; na área Problema do quadro de investigação, 7 → 10?; a área Hipótese pulsa.', '', 'peão', 'levantar uma hipótese', 'lugar-vazio', 'hipotese', pausa=3, ancora='Aposte: com as cartas certas, ele chega lá?'),
    F('e', 'Ele jogou várias vezes e passou pelo nove, pelo onze, voltou ao nove, ao sete, desceu ao cinco. Nunca caiu no dez.', 'detalhe', 'O peão pula de duas em duas casas; cada casa visitada fica marcada: 9, 11, 9, 7, 5.', '', 'tabuleiro', 'testar', 'trajeto', 'casas-visitadas'),
    Z('E se ele jogar cem vezes e nunca cair no dez, aí prova?', 'medio', 'O Zappy aparece no canto da mesa, longe da casa 10, e fala; nada mais se mexe.', 'h:escuta/curiosa d:pensar', 'tabuleiro', 'propor o engano comum'),
    F('t', 'Boa pergunta, Zappy! Nem cem tentativas provam: talvez a próxima desse certo. Por isso, procure o que nenhuma jogada consegue mudar.', 'medio', 'Helena de volta; atrás dela, o tabuleiro com as casas visitadas marcadas.', 'h:apresentar/atencao d:pensar z:pensando', 'tabuleiro', 'separar teste de prova', 'nenhum', 'cena'),
    F('n', 'Veja o sete como pares de bolinhas: três pares e uma bolinha sozinha. Andar duas casas põe ou tira um par inteiro, e a bolinha sozinha continua lá.', 'detalhe', 'Sete bolinhas: três pares e uma sozinha, destacada; um par entra e o 9 aparece, depois sai e volta o 7; a bolinha sozinha nunca se mexe.', '', 'bolinha sozinha', 'mostrar o que não muda', 'separar-juntar', 'bolinhas'),
    F('p', 'Ou seja, o peão está sempre numa casa ímpar, e o dez é par. Nenhuma sequência de cartas leva até lá. Uma propriedade que nenhuma jogada muda se chama invariante.', 'detalhe', 'Todas as casas ímpares do tabuleiro acendem; a casa 10 fica apagada, com um cadeado.', '', 'casas pares', 'nomear a ideia', 'contorno', 'casas-impares'),
    F('t', 'Repare no limite: se existisse uma carta de andar uma casa só, o argumento deixaria de valer.', 'medio', 'Helena de frente; ao lado dela, uma carta “+1” com um ponto de interrogação.', 'h:apresentar/atencao', 'tabuleiro', 'o limite da ideia', 'aparecer', 'cena'),
    F('u', 'Pense em uma casa onde o peão pode cair e uma onde ele nunca cai, com o porquê.', 'conjunto', 'O tabuleiro parado, com as casas ímpares acesas.', 'h:escuta/atencao d:repouso', 'tudo', 'passar a vez', 'contorno', 'casas-impares', pausa=3),
    X('u', 'Da sete, dá para chegar à nove. A dez é par.'),
   ]),
   C('Tentar muito ou achar o que não muda', [H, D, B], 'sala-do-gremio', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['ficha-do-jogo', 'monte-de-fichas', 'tabela-de-tentativas', 'barra-de-fichas', 'cartao-do-plano', 'pecas-do-jogo'],
     'as cinco peças do jogo e o alvo 12 ao lado, sem nenhuma jogada feita, com o cartão do plano: a aposta fica com quem assiste', [
    F('w', 'No mesmo jogo, cada um tem um monte de fichas: o Dedé tem quatro, a Debinha tem dez, e cada rodada passa uma ficha do monte dela para o dele.', 'conjunto', 'Dedé e Debinha à mesa do grêmio, cada um com o seu monte; uma ficha desliza do monte da Debinha para o do Dedé. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:sentado', 'montes', 'situar', 'mover', 'cena'),
    F('c', 'Dá para os montes ficarem com sete e oito?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'prever', alvo='montes', pausa=3),
    F('e', 'A Debinha foi jogando e anotando: cinco e nove, seis e oito, sete e sete, oito e seis. O sete e oito não apareceu.', 'comparacao', 'Na metade esquerda, a tabela de tentativas da Debinha, uma linha de cada vez: 5 e 9, 6 e 8, 7 e 7, 8 e 6.', '', 'montes', 'mostrar a estratégia 1', 'aparecer', 'tabela-da-debinha'),
    F('e', 'O Dedé olhou para os dois montes juntos. O que sai de um monte entra no outro, então a soma dos dois nunca muda: começa em catorze e fica em catorze. E sete mais oito não dá catorze.', 'comparacao', 'Na metade direita, na mesma altura, os dois montes juntos numa barra de 14 fichas; a fronteira entre os montes anda uma ficha de cada vez, e a barra não muda de tamanho; ao lado, 7 + 8 com o sinal de diferente de 14.', '', 'tabela da Debinha', 'mostrar a estratégia 2', 'barra', 'barra-dos-montes'),
    F('c', 'As duas estratégias apontam para o mesmo lado. Qual delas garante que nunca vai dar?', 'comparacao', 'As duas metades paradas, lado a lado.', '', 'tudo', 'comparar estratégias', alvo='duas-estrategias', pausa=3, ancora='Qual delas garante que nunca vai dar?'),
    F('p', 'A soma. A tabela mostra só as rodadas que alguém jogou, e a soma vale para qualquer rodada, até as que ninguém jogou. Mas foi a tabela que fez desconfiar, e foi olhando para ela que a soma apareceu.', 'comparacao', 'Embaixo da tabela, o rótulo “Fez desconfiar”; embaixo da barra, “Vale para toda rodada”.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez. O plano tem três passos: jogar, olhar o histórico e concluir.', 'medio', 'Fusão para o palco do jogo da aula 18; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Jogar”, “Olhar o histórico”, “Concluir”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'Você começa com cinco peças, e cada jogada põe duas ou tira duas.', 'conjunto', 'Visual do jogo: as 5 peças e o alvo 12 ao lado, sem nenhuma jogada feita.', 'h:apontar-d/atencao', 'peças', 'apresentar o caso', 'aparecer', 'pecas-do-jogo'),
    F('c', 'Antes de jogar, aposte: dá para chegar a doze?', 'conjunto', 'Nenhuma peça se mexe.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'pecas-do-jogo', pausa=3),
    X('u', 'Jogue quatro vezes e observe o que não muda.'),
   ]),
   C('Olho no raciocínio: o invariante errado', [H, D, B], 'quarto-do-dede-inventor', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['celular', 'balao-de-pensamento', 'numeral-grande', 'bolinhas-em-grupos-de-tres'],
     'os números 4, 7 e 10 com os grupos de três e o 11 ao lado, enquanto quem assiste explica em voz alta', [
    F('w', 'No celular, o Dedé achou um jogo de números: começa no quatro, e cada jogada soma três. A Debinha quer chegar ao onze.', 'conjunto', 'Quarto do Dedé; ele e a Debinha olhando o celular; na tela, o número 4 e a jogada “+3”. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:sentado', 'celular', 'situar', 'aparecer', 'cena'),
    V('d', 'Fácil: o quatro é par, fica sempre par, e o onze é ímpar.', 'conjunto', 'Dedé fala, mostrando o celular; um balão de pensamento sobre ele: 4 par → sempre par → 11 nunca; nada mais se mexe.', 'b:pensar', 'celular', 'mostrar o engano', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('c', 'A conclusão até pode estar certa. Mas onde o argumento do Dedé falha?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:repouso b:pensar', 'tudo', 'localizar a falha', alvo='balao', pausa=3, ancora='Mas onde o argumento do Dedé falha?'),
    F('r', 'Ele não conferiu uma jogada. Quatro mais três dá sete, que é ímpar: somar três troca a paridade. Antes de usar um invariante, teste se cada jogada permitida conserva mesmo a propriedade.', 'detalhe', 'A conta 4 + 3 = 7, com o 7 em destaque; no balão, “sempre par” fica riscado.', '', 'celular', 'explicar o engano', 'contorno', 'conta'),
    F('n', 'Aqui, o que não muda é outra coisa: o resto na divisão por três. Quatro deixa resto um, sete deixa resto um, dez deixa resto um. E onze deixa resto dois, por isso nunca aparece.', 'detalhe', 'Os números 4, 7 e 10 enfileirados, cada um em grupos de 3 bolinhas com uma sobrando; o 11, ao lado, com duas sobrando.', '', 'conta', 'mostrar o invariante certo', 'separar-juntar', 'grupos'),
    F('p', 'A resposta do Dedé estava certa, mas o porquê estava errado, e num argumento é o porquê que convence.', 'conjunto', 'O balão some; o Dedé faz cara de descoberta; a Debinha sorri.', 'h:apresentar/satisfeita d:surpresa b:repouso', 'grupos', 'nomear a ideia', 'troca-estado', 'balao'),
    F('u', 'Como você explicaria ao Dedé como conferir se uma propriedade é mesmo um invariante?', 'medio', 'A cena parada nos números com os grupos de três.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', alvo='grupos', pausa=3),
    X('u', 'Confira se a propriedade resiste a cada jogada possível.'),
   ]),
  ]),

 # ───────────── Aula 19 · códigos na balança (jogo: aula_con_codigo, com previsão e "Por quê?")
 19: dict(
  objetivo='Descobrir o valor escondido num código tirando dos dois lados o que já se conhece e repartindo o resto, começando pela pista de um símbolo só e conferindo os valores em todas as pistas.',
  rever=('No vídeo: primeiro tire dos dois lados o que você já conhece, depois reparta o que sobrou.',
         'No vídeo: comece pela pista que tem um símbolo só e confira os valores em todas as pistas.'),
  clipes=[
   C('Tirar o que você já conhece', [H, D, B], 'laboratorio-maker', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['balanca-de-pratos', 'caixa-misteriosa', 'pesinho', 'quadro-de-investigacao', 'balao-de-pensamento', 'numeral-grande'],
     'a balança reta com as três caixas e os quatro pesinhos contra vinte e cinco, e a escrita 3c + 4 = 25 embaixo, enquanto quem assiste desenha a balança no ar', [
    F('w', 'O clube de enigmas da escola deixou um desafio na bancada: uma balança reta, com três caixas iguais e quatro pesinhos de um lado, e vinte e cinco pesinhos do outro.', 'conjunto', 'Laboratório maker; na bancada, uma balança de pratos reta: à esquerda, 3 caixas fechadas iguais e 4 pesinhos; à direita, 25 pesinhos. Dedé e Debinha olhando. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'balança', 'situar', 'aparecer', 'cena'),
    F('c', 'Quantos pesinhos tem em cada caixa?', 'conjunto', 'Nada se mexe; na área Problema do quadro de investigação, uma caixa com um ponto de interrogação.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'levantar uma hipótese', alvo='caixas', pausa=3),
    V('d', 'É só repartir os vinte e cinco pesinhos pelas três caixas.', 'conjunto', 'Dedé fala, apontando os pratos; um balão de pensamento sobre ele com 25 ÷ 3; nada mais se mexe.', 'b:repouso', 'balança', 'registrar o plano', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('t', 'Só que vinte e cinco em três não dá um número inteiro. E, assim, os quatro pesinhos soltos também seriam repartidos, como se estivessem dentro das caixas.', 'conjunto', 'Os 4 pesinhos soltos piscam no prato.', 'd:pensar b:repouso', 'balança', 'testar uma hipótese', 'contorno', 'pesinhos-soltos'),
    F('n', 'A Debinha fez diferente: primeiro tire dos dois lados o que você já conhece, depois reparta o que sobrou. Saem quatro pesinhos de cada prato, e a balança continua reta: três caixas contra vinte e um.', 'detalhe', 'Quatro pesinhos saem da esquerda e quatro da direita, juntos; a balança continua reta: 3 caixas contra 21.', '', 'caixas', 'tirar dos dois lados', 'separar-juntar', 'pratos'),
    F('n', 'Repartindo vinte e um em três grupos iguais, dá sete em cada caixa.', 'detalhe', 'Os 21 pesinhos se separam em três grupos de 7, um embaixo de cada caixa.', '', 'caixas', 'repartir', 'separar-juntar', 'grupos'),
    F('p', 'E a conferência é na balança do começo: sete, mais sete, mais sete, mais quatro dá vinte e cinco. Os dois pratos batem.', 'detalhe', 'Cada caixa se abre e mostra 7 pesinhos; com os 4 soltos, são 25 contra 25, e a balança fica reta.', '', 'prato da direita', 'conferir', 'troca-estado', 'balanca'),
    F('e', 'Dá para escrever o enigma com uma letra, o c, que guarda o lugar do número escondido em cada caixa: três c mais quatro é igual a vinte e cinco.', 'detalhe', 'Embaixo da balança, 3c + 4 = 25; uma seta liga o c a uma das caixas e o 4 aos pesinhos soltos.', '', 'balança', 'notação com significado', 'aparecer', 'notacao'),
    F('u', 'Com o dedo no ar, desenhe a balança e mostre o que sai de cada prato primeiro.', 'conjunto', 'A balança do começo de volta, com as caixas fechadas, parada.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', 'contorno', 'pratos', pausa=3),
    X('u', 'Saem quatro unidades de cada prato. O equilíbrio continua.'),
   ]),
   C('Começar pela pista mais simples', [H, D, B, Zp], 'quarto-da-debinha-inventor', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['mensagem-cifrada', 'simbolo-coracao', 'simbolo-sol', 'tabela-de-chutes', 'cartao-do-plano', 'balanca-do-jogo', 'cubinho'],
     'a balança do jogo reta, com as duas peças iguais e nove cubinhos de um lado e dezessete do outro, e o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'O clube mandou para a Debinha uma mensagem cifrada com três pistas. Coração mais coração vale doze. Coração mais sol vale dez. E sol mais sol mais coração vale catorze.', 'conjunto', 'Quarto da Debinha; ela e o Dedé diante do notebook com a mensagem; as três pistas aparecem uma de cada vez, com os desenhos do coração e do sol. Helena à esquerda.', 'h:apresentar/curiosa b:sentado d:sentado', 'notebook', 'situar', 'aparecer', 'cena'),
    F('e', 'A Debinha chutou os dois de uma vez: cinco e cinco. Deu certo na segunda pista, mas na primeira deu dez, e não doze.', 'comparacao', 'Na metade esquerda, a tabela de chutes da Debinha: coração 5, sol 5; a pista 2 com um sinal de certo e a pista 1 com um X.', '', 'pistas', 'mostrar a estratégia 1', 'aparecer', 'tabela-da-debinha'),
    F('e', 'O Dedé começou pela primeira pista, que tem um símbolo só: dois corações valem doze, então cada coração vale seis.', 'comparacao', 'Na metade direita, na mesma altura: dois corações = 12 e, embaixo, um coração = 6.', '', 'tabela da Debinha', 'mostrar a estratégia 2', 'separar-juntar', 'contas-do-dede'),
    F('c', 'E o sol, quanto vale?', 'comparacao', 'Nada se mexe; a pista 2 pulsa.', '', 'tudo', 'prever', 'contorno', 'pista-2', pausa=3),
    F('n', 'Na segunda pista, coração mais sol vale dez. Com o coração valendo seis, sobram quatro para o sol.', 'comparacao', 'Na metade direita, sol = 4.', '', 'tabela da Debinha', 'achar o segundo valor', 'aparecer', 'contas-do-dede'),
    Z('Se já passou na segunda pista, precisa mesmo conferir a terceira?', 'medio', 'O Zappy aparece no canto do notebook, longe das contas, e fala; nada mais se mexe.', 'h:escuta/curiosa', 'pistas', 'fazer a pergunta de quem assiste'),
    F('n', 'Precisa, Zappy: o chute da Debinha também passou numa pista só. Quatro, mais quatro, mais seis dá catorze.', 'comparacao', 'A pista 3 acende com 4 + 4 + 6 = 14 e um sinal de certo.', 'z:pensando', 'tabela da Debinha', 'conferir', 'aparecer', 'contas-do-dede'),
    F('p', 'O chute pode até acertar uma pista por sorte. Por isso, comece pela pista que tem um símbolo só e confira os valores em todas as pistas.', 'comparacao', 'As duas metades lado a lado: a tabela de chutes com um X e as contas do Dedé com três sinais de certo.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez, com a balança. O plano tem três passos: tirar o nove, repartir e conferir.', 'medio', 'Fusão para o palco do jogo da aula 19; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Tirar o 9”, “Repartir”, “Conferir”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'As duas peças são iguais, e com nove cubinhos elas equilibram dezessete.', 'conjunto', 'Visual do jogo: a balança reta com as duas peças iguais e nove cubinhos de um lado, dezessete do outro.', 'h:apontar-d/atencao', 'balança', 'apresentar o caso', 'aparecer', 'balanca-do-jogo'),
    F('c', 'Antes de tirar qualquer cubinho, aposte: cada peça vale mais ou menos que nove?', 'conjunto', 'Nenhum cubinho sai.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'balanca-do-jogo', pausa=3),
    X('u', 'Retire os cubinhos dos dois pratos e confira.'),
   ]),
  ]),

 # ───────────── Aula 20 · mediana e média (jogo: aula_con_mediana, com previsão e "Por quê?")
 20: dict(
  objetivo='Achar a mediana pondo os valores em ordem e pegando o do meio, dizer o que é a média como a soma repartida igualmente e prever qual das duas muda quando um valor da ponta cresce.',
  rever=('No vídeo: primeiro ponha tudo em ordem; a mediana é o valor do meio.',
         'No vídeo: a média é a soma repartida igualmente. Aumentar uma ponta mexe na média, mas não muda quem está no meio.'),
  clipes=[
   C('O valor do meio', [H, D, B], 'quarto-da-debinha-inventor', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['notebook', 'pagina-do-canal', 'barra-de-visualizacoes', 'numeral-grande', 'quadro-de-investigacao', 'violao'],
     'as cinco barras em ordem com a do meio contornada, dois vídeos de cada lado, enquanto quem assiste diz a mediana dos próprios resultados', [
    F('w', 'A Debinha tem um canal de vídeos de violão e quer saber quantas visualizações tem um vídeo típico dela. Os últimos cinco tiveram quarenta, trezentas, vinte e cinco, noventa e sessenta visualizações.', 'conjunto', 'Quarto da Debinha; ela com o violão no colo e o notebook aberto na página do canal; cinco barras aparecem na ordem falada: 40, 300, 25, 90 e 60. Dedé ao lado. Helena à esquerda.', 'h:apresentar/curiosa b:sentado d:repouso', 'notebook', 'situar', 'aparecer', 'cena'),
    F('t', 'O Dedé apontou o número que estava no meio da lista: vinte e cinco.', 'detalhe', 'A terceira barra da lista, a de 25, ganha contorno; na área Hipótese do quadro de investigação, “25?”.', 'd:apontar-d', 'barras', 'registrar a hipótese', 'contorno', 'barra-25'),
    F('c', 'Vinte e cinco representa bem um vídeo típico da Debinha?', 'detalhe', 'Nada se mexe.', '', 'tudo', 'pôr a hipótese à prova', alvo='barras', pausa=3),
    F('n', 'Não muito, porque é o menor de todos. É que a lista estava fora de ordem. Do menor para o maior, ela fica assim: vinte e cinco, quarenta, sessenta, noventa e trezentas.', 'detalhe', 'As cinco barras deslizam e se arrumam da menor para a maior.', '', 'valores', 'pôr em ordem', 'mover', 'barras'),
    F('p', 'Agora o do meio é o sessenta: dois vídeos tiveram menos e dois tiveram mais. Esse valor do meio, com tudo em ordem, tem um nome: mediana.', 'detalhe', 'A barra de 60 ganha contorno; as duas da esquerda e as duas da direita ficam com o mesmo tom; o rótulo “mediana” aparece embaixo.', '', 'as outras barras', 'nomear a ideia', 'contorno', 'barra-do-meio'),
    F('e', 'Então, primeiro ponha tudo em ordem; a mediana é o valor do meio.', 'medio', 'Helena de volta; atrás dela, as barras em ordem.', 'h:apresentar/satisfeita b:repouso d:surpresa', 'barras', 'resumir a ideia', 'nenhum', 'cena'),
    F('u', 'Aqui estão três placares: oito, dois e cinco. Coloque em ordem. Qual é a mediana?', 'conjunto', 'Três cartões com 8, 2 e 5. Depois da pausa, deslizam para formar 2, 5 e 8. Destacar o cartão central.', 'h:escuta/atencao b:repouso d:repouso', 'tudo', 'passar a vez', 'contorno', 'barra-do-meio', pausa=3),
    X('u', 'É o cinco. Com as pontuações em ordem, fica no meio.'),
   ]),
   C('Uma ponta que cresce', [H, D, B], 'sala-do-gremio', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['placar-do-campeonato', 'barra-de-pontos', 'folha-de-contas', 'cartao-do-plano', 'barras-do-jogo'],
     'as três barras do jogo fora de ordem, 13, 6 e 8, com o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'No campeonato de videogame do grêmio, o Dedé fez quatro, sete e dez pontos nas três partidas.', 'conjunto', 'Sala do grêmio; na TV, o placar do campeonato; Dedé com o controle e a Debinha ao lado; três barras de pontos aparecem: 4, 7 e 10. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:sentado', 'placar', 'situar', 'aparecer', 'cena'),
    F('n', 'Juntando os pontos e repartindo igualmente entre as partidas, quanto fica em cada uma? Quatro, mais sete, mais dez dá vinte e um, e vinte e um repartido em três dá sete. A média é a soma repartida igualmente.', 'detalhe', 'Pedaços da barra de 10 passam para a barra de 4 até as três barras ficarem com 7; o rótulo “média” aparece embaixo.', '', 'placar', 'notação com significado', 'barra', 'barras'),
    F('e', 'A mediana também é sete, o valor do meio. Só que, na última partida, o Dedé acertou uma jogada de sorte, e os dez pontos viraram quarenta.', 'detalhe', 'As barras voltam a 4, 7 e 10; a de 10 cresce até 40, bem mais alta que as outras.', '', 'barras de 4 e 7', 'mudar uma ponta', 'troca-estado', 'barras'),
    F('c', 'Aposte antes da conta: o que muda mais, a mediana ou a média?', 'comparacao', 'Nada se mexe.', '', 'tudo', 'prever', alvo='barras', pausa=3),
    F('e', 'A Debinha refez a média: quatro, mais sete, mais quarenta dá cinquenta e um, e em três partes, dezessete. O Dedé olhou a mediana: em ordem, quatro, sete e quarenta, e o sete continua no meio.', 'comparacao', 'Lado a lado, na mesma escala: à esquerda, a linha da média sobe de 7 para 17; à direita, a barra do meio continua no 7.', '', 'barras', 'comparar os dois resumos', 'comparar', 'duas-estrategias'),
    F('p', 'Aumentar uma ponta mexe na média, mas não muda quem está no meio. Nenhum dos dois resumos é melhor sempre: a média usa todos os valores, e a mediana resiste a uma ponta exagerada.', 'comparacao', 'Embaixo da média, o rótulo “Usa todos”; embaixo da mediana, “Resiste à ponta”.', '', 'as duas metades', 'nomear a ideia', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez, com barras. O plano tem dois passos: pôr em ordem e achar a do meio.', 'medio', 'Fusão para o palco do jogo da aula 20; o cartão do plano aparece à direita com duas linhas, acesas uma de cada vez: “Pôr em ordem”, “Achar a do meio”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('c', 'As medidas são treze, seis e oito. Antes de mexer nas barras, aposte: a mediana vai ser um desses três números?', 'conjunto', 'Visual do jogo: as três barras fora de ordem, 13, 6 e 8, sem nenhuma marcada.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'barras-do-jogo', pausa=3, ancora='Antes de mexer nas barras, aposte: a mediana vai ser um desses três números?'),
    X('u', 'Ordene as barras e confira sua previsão.'),
   ]),
  ]),
}
