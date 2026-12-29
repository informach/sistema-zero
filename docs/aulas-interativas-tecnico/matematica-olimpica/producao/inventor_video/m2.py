"""Inventor, módulo 2: aulas 5 a 8 (o resto da divisão, pares e ímpares, o primeiro encontro de dois ritmos, soma e diferença).

Sem o Zappy neste módulo. O Dedé ou a Debinha falam em um clipe por aula: o engano do clipe 3 (aulas 5 e 6) ou a
aposta do clipe 1 (aulas 7 e 8).
"""
from . import B, C, D, F, H, V, X

FIGURINOS = {
}

CENARIOS = {
    'parque-de-diversoes': 'Parque de diversões de dia, com a montanha-russa ao fundo, a fila na plataforma e os carrinhos de três lugares; a vista de frente da fila de carrinhos',
    'mesa-de-jogos': 'Sala do clube de jogos de tabuleiro da escola: mesa grande com tabuleiros, caixas de dominó e de xadrez numa estante e um relógio de xadrez; a vista de cima da mesa',
    'sala-de-musica': 'Sala de música da escola com bateria, gongo num suporte, estantes de partitura, caixa de som e um painel acústico na parede; uma faixa do tempo pode aparecer sobre a cena',
    'terminal-de-onibus': 'Terminal de ônibus urbano de manhã, com a plataforma coberta, um painel de horários e dois ônibus, um azul e um amarelo, parados lado a lado',
    'pista-de-atletismo': 'Pista de atletismo oval da escola vista de lado, com a linha de largada pintada, a arquibancada baixa e um cronômetro grande no poste; a vista de cima da pista',
    'pista-de-skate': 'Pista de skate do bairro com rampas, um corrimão baixo, a arquibancada de concreto e o placar de pontos do campeonato preso na grade',
}

AULAS = {
 # ───────────── Aula 5 · o resto da divisão (jogo: aula_inv_restos, com previsão e "Por quê?")
 5: dict(
  objetivo='Dividir uma quantidade em grupos iguais escrevendo o total como grupos vezes tamanho, mais o resto, conferir que o resto é menor que o grupo e explicar por que, numa conta com o número, só o resto importa.',
  rever=('No vídeo: o resto precisa ser menor que o grupo, senão cabe mais um grupo.',
         'No vídeo: os grupos inteiros continuam grupos inteiros, então só o resto importa.'),
  clipes=[
   C('O resto é menor que o grupo', [H, B], 'quadra-da-escola', {B: 'debinha-inventor-escola'},
     ['prancheta', 'quadro-de-investigacao', 'bolinha-de-pessoa', 'arco-de-grupo', 'numeral-grande'],
     'o quadro de investigação com os cinco grupos de quatro, as três bolinhas soltas e a conta 23 = 4 × 5 + 3, parados, enquanto quem assiste divide trinta pessoas em times de quatro', [
    F('w', 'A Debinha está organizando o torneio de vôlei do grêmio: vinte e três pessoas se inscreveram, e cada time tem quatro jogadores.', 'conjunto', 'Quadra da escola; Debinha de uniforme, com a prancheta de inscrições, ao lado da rede de vôlei. Helena à esquerda.', 'h:apresentar/curiosa b:repouso', 'quadra', 'situar', 'aparecer', 'cena'),
    F('c', 'Quantos times completos dá para formar, e vai sobrar alguém?', 'detalhe', 'O quadro de investigação com as três áreas fixas; na área Problema, 23 bolinhas e o rótulo “times de 4”.', 'h:escuta/curiosa b:pensar', 'tudo', 'apresentar o problema', 'aparecer', 'quadro-de-investigacao', pausa=3),
    F('t', 'O primeiro rascunho da Debinha foi quatro times e sete pessoas sobrando.', 'detalhe', 'Na área Hipótese, quatro grupos de 4 bolinhas cercados por arcos e 7 bolinhas soltas.', '', 'problema', 'registrar a hipótese', 'aparecer', 'hipotese'),
    F('c', 'Esse rascunho pode estar certo?', 'detalhe', 'Nada se mexe; as 7 bolinhas soltas pulsam.', '', 'tudo', 'pôr a hipótese à prova', 'contorno', 'sobra', pausa=3),
    F('r', 'Não pode, porque com sete pessoas soltas ainda cabe mais um time de quatro. São cinco times, e sobram três.', 'detalhe', 'Quatro das 7 bolinhas soltas ganham um arco e formam o quinto grupo; 3 ficam soltas.', '', 'os quatro grupos', 'testar', 'separar-juntar', 'teste'),
    F('n', 'Repare na conta: vinte e três é igual a quatro vezes cinco, mais três. O vinte e três é o total, o quatro é o tamanho do time, o cinco é o número de times, e o três é o resto.', 'detalhe', 'Na área Teste, 23 = 4 × 5 + 3; cada número ganha o rótulo quando é falado: total, tamanho, times, resto.', '', 'grupos', 'notação com significado', 'aparecer', 'notacao'),
    F('p', 'E aqui está a condição que confere qualquer divisão: o resto precisa ser menor que o grupo, senão cabe mais um grupo.', 'detalhe', 'O 3 do resto e o 4 do tamanho ganham contorno, com o sinal de menor entre eles.', '', 'conta', 'nomear a ideia', 'contorno', 'notacao'),
    F('u', 'Diga em voz alta quantos times de quatro saem de trinta pessoas e quantas sobram, e confira se a sobra é menor que quatro.', 'medio', 'Volta ao quadro de investigação completo, parado; Helena ao lado.', 'h:escuta/atencao b:repouso', 'tudo', 'passar a vez', 'contorno', 'quadro-de-investigacao', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Só o resto importa', [H, D, B], 'feira-de-ciencias', {D: 'dede-inventor-feira', B: 'debinha-inventor-feira'},
     ['cartaz-adivinho-o-resto', 'tabela-de-testes', 'bolinha', 'arco-de-grupo', 'cartao-do-plano', 'pecas-do-jogo'],
     'as dezesseis peças do jogo soltas, sem nenhum grupo formado, com o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'Na feira de ciências, o Dedé e a Debinha montaram um truque: a pessoa pensa num número que deixa resto três na divisão por quatro, dobra esse número e soma um.', 'conjunto', 'Estande da feira com o cartaz “Adivinho o resto”; Dedé e Debinha de jaleco atrás da mesa. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'estande', 'situar', 'aparecer', 'cena'),
    F('c', 'Eles prometem dizer o resto do resultado na divisão por quatro sem saber o número pensado. Dá para ter certeza?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'levantar uma hipótese', alvo='cartaz', pausa=3, ancora='Dá para ter certeza?'),
    F('e', 'A Debinha testou com sete: o dobro mais um dá quinze, que deixa resto três. Testou com onze: dá vinte e três, resto três de novo.', 'comparacao', 'Na metade esquerda, a tabela de testes da Debinha, uma linha de cada vez: 7 → 15 → resto 3; 11 → 23 → resto 3.', '', 'estande', 'mostrar a estratégia 1', 'aparecer', 'testes-da-debinha'),
    F('c', 'Dois testes deram certo. Isso prova o truque para qualquer número?', 'comparacao', 'A tabela parada; um ponto de interrogação ao lado dela.', '', 'tudo', 'separar teste de prova', alvo='testes-da-debinha', pausa=3, ancora='Isso prova o truque para qualquer número?'),
    F('e', 'O Dedé pensou nos grupos: um número que deixa resto três é feito de grupos de quatro, mais três soltos.', 'comparacao', 'Na metade direita, na mesma altura, um número desenhado como vários grupos de 4 bolinhas e 3 bolinhas soltas.', '', 'tabela da Debinha', 'mostrar a estratégia 2', 'aparecer', 'grupos-do-dede'),
    F('n', 'Dobrando, os grupos de quatro continuam grupos de quatro, e as três soltas viram seis. Somando um, ficam sete soltas: mais um grupo de quatro, e sobram três.', 'comparacao', 'Os grupos se copiam e continuam grupos; as soltas viram 6 e depois 7; quatro delas fecham um grupo novo e 3 ficam soltas.', '', 'tabela da Debinha', 'argumentar', 'copiar', 'grupos-do-dede'),
    F('p', 'Os grupos inteiros continuam grupos inteiros, então só o resto importa. Os testes da Debinha deram confiança, e o argumento do Dedé vale para todos os números.', 'comparacao', 'Embaixo da tabela, o rótulo “Dá confiança”; embaixo dos grupos, “Vale para todos”.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez. O plano tem três passos: grupos de três, ver a sobra e registrar.', 'medio', 'Fusão para o palco do jogo da aula 5; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Grupos de 3”, “Ver a sobra”, “Registrar”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('c', 'São dezesseis peças, em grupos de três. Antes de agrupar, aposte: vai sobrar alguma peça?', 'conjunto', 'Visual do jogo: as 16 peças soltas, sem nenhum grupo formado.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'pecas-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
   C('Olho no raciocínio: o último algarismo', [H, D, B], 'parque-de-diversoes', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['carrinho-de-tres-lugares', 'balao-de-pensamento', 'bolinha-de-pessoa', 'arco-de-grupo', 'numeral-grande'],
     'as vinte e duas bolinhas em sete grupos de três e uma solta, com a conta ao lado, enquanto quem assiste explica em voz alta', [
    F('w', 'Na excursão ao parque de diversões, cada carrinho da montanha-russa leva três pessoas, e a turma tem vinte e dois alunos.', 'conjunto', 'Plataforma da montanha-russa; Dedé e Debinha na fila, com a turma desenhada como silhuetas atrás; os carrinhos de três lugares parados. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'carrinhos', 'situar', 'aparecer', 'cena'),
    F('t', 'A Debinha nem fez conta.', 'conjunto', 'Um balão de pensamento sobre a Debinha: 22 termina em 2 → sobram 2.', 'b:pensar d:repouso', 'carrinhos', 'mostrar o engano', 'aparecer', 'balao'),
    V('b', 'Vinte e dois termina em dois: sobram duas pessoas para o último carrinho.', 'conjunto', 'Debinha fala, apontando os carrinhos; nada mais se mexe.', 'd:repouso', 'carrinhos', 'mostrar o engano', tom='[confident, clear, unhurried voice]'),
    F('c', 'Onde está a falha nesse atalho?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa b:repouso d:pensar', 'tudo', 'localizar a falha', alvo='balao', pausa=3),
    F('r', 'O último algarismo conta o que sobra em grupos de dez, e não de três. Em grupos de três, vinte e dois é igual a três vezes sete, mais um: sete carrinhos cheios, e sobra uma pessoa.', 'detalhe', '22 bolinhas se arrumam em 7 grupos de 3 e 1 solta; embaixo, 22 = 3 × 7 + 1.', '', 'balão', 'explicar o engano', 'separar-juntar', 'grupos'),
    F('n', 'O atalho funciona para grupos de dez, de cinco e de dois, porque esses grupos cabem certinho em dez. Para grupos de três, não cabem.', 'detalhe', 'Uma dezena de bolinhas: separa-se em 2 grupos de 5 e em 5 grupos de 2, sem sobra; em grupos de 3, sobra 1.', '', 'grupos de 22', 'o limite do atalho', 'separar-juntar', 'dezena'),
    F('p', 'No fim, a pessoa que sobrou foi no carrinho seguinte, com outra turma.', 'conjunto', 'Debinha ri e aponta o último carrinho, com um lugar ocupado e dois vazios; Dedé acena.', 'h:apresentar/satisfeita b:surpresa d:comemorar', 'carrinhos', 'mostrar o resultado', 'troca-estado', 'balao'),
    F('u', 'Explique em voz alta, como se fosse para a Debinha, por que terminar em dois não diz a sobra em grupos de três.', 'medio', 'A cena parada nos grupos de 3 e na conta.', 'h:escuta/atencao b:repouso d:repouso', 'tudo', 'passar a vez', alvo='grupos', pausa=3),
    X('u', 'Quando terminar, clique em Concluir aula.'),
   ]),
  ]),

 # ───────────── Aula 6 · pares e ímpares (jogo: aula_inv_paridade, com previsão e "Por quê?")
 6: dict(
  objetivo='Explicar a soma de números pares e ímpares pelas sobras ao formar pares e usar a contagem de casas para mostrar que uma cobertura com dominós é impossível, sem depender de tentativas.',
  rever=('No vídeo: as sobras de dois ímpares formam mais um par.',
         'No vídeo: cada dominó cobre duas casas, então um número ímpar de casas nunca fecha.'),
  clipes=[
   C('As sobras formam um par', [H, D, B], 'quadra-da-escola', {D: 'dede-inventor-esporte', B: 'debinha-inventor-esporte'},
     ['quadro-de-investigacao', 'bolinha-de-pessoa', 'arco-de-dupla', 'numeral-grande'],
     'os dois grupos juntos, com as duas sobras formando uma dupla, parados, enquanto quem assiste responde sobre onze e cinco', [
    F('w', 'Na educação física, o professor pediu duplas. O grupo do Dedé tem nove pessoas, e o grupo da Debinha tem sete.', 'conjunto', 'Quadra da escola; Dedé e Debinha de camiseta de time, cada um à frente do seu grupo desenhado em silhuetas. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'quadra', 'situar', 'aparecer', 'cena'),
    F('n', 'Nos dois grupos, sobra uma pessoa sem dupla. Um número ímpar é isso: forma pares e sobra um.', 'detalhe', 'No quadro de investigação, área Problema: 9 bolinhas em 4 duplas e 1 solta; 7 bolinhas em 3 duplas e 1 solta.', '', 'quadra', 'nomear par e ímpar', 'separar-juntar', 'quadro-de-investigacao'),
    F('c', 'Se os dois grupos jogarem juntos, vai sobrar alguém sem dupla?', 'detalhe', 'Nada se mexe; a área Hipótese pulsa.', 'h:escuta/curiosa', 'tudo', 'levantar uma hipótese', 'lugar-vazio', 'hipotese', pausa=3),
    F('n', 'Junte os grupos: as duplas continuam duplas, e as duas pessoas que estavam sozinhas formam uma dupla nova.', 'detalhe', 'Na área Teste, os dois grupos deslizam um para o outro; as duas bolinhas soltas se encontram e ganham um arco de dupla.', '', 'duplas', 'testar', 'mover', 'teste'),
    F('p', 'Então as sobras de dois ímpares formam mais um par, e a soma de dois ímpares é par.', 'detalhe', 'O arco da dupla nova acende; embaixo, “ímpar + ímpar = par”.', '', 'duplas', 'nomear a ideia', 'contorno', 'teste'),
    F('n', 'Dá para escrever isso: nove é igual a duas vezes quatro, mais um. O duas vezes quatro são as duplas, e o mais um é a sobra.', 'detalhe', '9 = 2 × 4 + 1 aparece embaixo do grupo do Dedé, com os rótulos “duplas” e “sobra”.', '', 'grupos', 'notação com significado', 'aparecer', 'notacao'),
    F('e', 'E um par com um ímpar? A sobra do ímpar continua sozinha, então a soma é ímpar.', 'detalhe', 'Um grupo de 6 em duplas desliza para junto de um grupo de 7; a bolinha solta continua solta.', '', 'notação', 'outro caso', 'mover', 'teste'),
    F('u', 'Diga em voz alta se um grupo de onze e um grupo de cinco, juntos, formam duplas sem sobra, e explique pelas sobras.', 'medio', 'Volta ao quadro de investigação completo, parado; Helena ao lado.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', 'contorno', 'quadro-de-investigacao', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Tentar ou contar', [H, D, B], 'mesa-de-jogos', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['tabuleiro-tres-por-tres', 'domino', 'casa-vazia', 'numeral-grande', 'cartao-do-plano', 'cartoes-do-jogo'],
     'os cartões de números ímpares do jogo, cada um com as suas bolinhas, separados, com o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'No clube de jogos, o Dedé e a Debinha pegaram um pedaço de tabuleiro de três por três e um monte de dominós, cada um do tamanho de duas casas.', 'conjunto', 'Mesa do clube de jogos; um tabuleiro de 3 por 3 casas no meio e uma pilha de dominós; Dedé e Debinha sentados. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:sentado', 'mesa', 'situar', 'aparecer', 'cena'),
    F('c', 'Dá para cobrir as nove casas com dominós, sem sobrepor e sem deixar casa vazia?', 'superior', 'Vista de cima do tabuleiro vazio, parado.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'levantar uma hipótese', alvo='tabuleiro', pausa=3),
    F('e', 'O Dedé tentou de vários jeitos, deitando e levantando as peças, e sempre sobrou uma casa.', 'comparacao', 'Na metade esquerda, três tentativas do Dedé lado a lado, vistas de cima, cada uma com uma casa vazia num lugar diferente.', '', 'tabuleiro', 'mostrar a estratégia 1', 'aparecer', 'tentativas-do-dede'),
    F('e', 'A Debinha nem pegou as peças: contou as casas. Cada dominó cobre duas, então os dominós sempre cobrem um número par de casas, e nove é ímpar.', 'comparacao', 'Na metade direita, na mesma altura, o tabuleiro com as 9 casas numeradas; ao lado, os números que os dominós cobrem: 2, 4, 6, 8, 10; o 9 fica entre o 8 e o 10.', '', 'tentativas do Dedé', 'mostrar a estratégia 2', 'contar', 'contagem-da-debinha'),
    F('c', 'As tentativas do Dedé provam que é impossível?', 'comparacao', 'As duas metades paradas.', '', 'tudo', 'comparar estratégias', alvo='duas-estrategias', pausa=3),
    F('p', 'Ainda não: alguém poderia achar um jeito que ele não tentou. A conta da Debinha prova, porque vale para qualquer arrumação: cada dominó cobre duas casas, então um número ímpar de casas nunca fecha.', 'comparacao', 'Embaixo das tentativas, o rótulo “Tentou alguns”; embaixo da contagem, “Vale para todos”.', '', 'as duas estratégias', 'nomear a ideia', 'comparar', 'duas-estrategias'),
    F('e', 'As tentativas não foram inúteis: foram elas que levantaram a desconfiança.', 'medio', 'Helena de volta; Dedé e Debinha olham o tabuleiro juntos.', 'h:apresentar/satisfeita d:repouso b:repouso', 'tabuleiro', 'valorizar o teste', 'nenhum', 'cena'),
    F('u', 'Agora é a sua vez, com cartões de números ímpares. O plano tem três passos: juntar dois, juntar o terceiro e concluir.', 'medio', 'Fusão para o palco do jogo da aula 6; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Juntar dois”, “Juntar o terceiro”, “Concluir”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('c', 'Antes de juntar, aposte: três números ímpares podem somar um número par?', 'conjunto', 'Visual do jogo: os cartões de números ímpares, cada um com as suas bolinhas, separados; nenhum cartão junto de outro.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'cartoes-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
   C('Olho no raciocínio: quadrado não é o motivo', [H, D, B], 'quarto-do-dede-inventor', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['notebook', 'planta-quadriculada', 'placa-de-duas-casas', 'balao-de-pensamento', 'numeral-grande'],
     'a sala de três por três e a de quatro por quatro lado a lado, a segunda toda coberta, enquanto quem assiste explica em voz alta', [
    F('w', 'O Dedé está criando as salas de um jogo, e o chão de cada sala é coberto por placas do tamanho de duas casas.', 'conjunto', 'Quarto do Dedé; no notebook, a planta de uma sala quadriculada e uma placa de duas casas; Debinha sentada ao lado. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:sentado', 'notebook', 'situar', 'aparecer', 'cena'),
    F('t', 'Depois do tabuleiro de três por três, o Dedé anotou uma regra para o jogo.', 'conjunto', 'Um balão de pensamento sobre o Dedé: “sala quadrada → não dá”.', 'd:pensar b:repouso', 'notebook', 'mostrar o engano', 'aparecer', 'balao'),
    V('d', 'Sala quadrada nunca dá para cobrir: o três por três provou.', 'conjunto', 'Dedé fala, digitando a regra no notebook; nada mais se mexe.', 'b:repouso', 'notebook', 'mostrar o engano', tom='[confident, clear, unhurried voice]'),
    F('c', 'Essa regra se sustenta?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:repouso b:pensar', 'tudo', 'localizar a falha', alvo='balao', pausa=3),
    F('r', 'A Debinha desenhou uma sala de quatro por quatro: são dezesseis casas, e oito placas cobrem tudo, duas em cada fileira. Um único caso assim, que derruba a regra, se chama contraexemplo.', 'superior', 'Vista de cima de uma sala de 4 por 4; as placas entram duas por fileira, até cobrir as 16 casas.', '', 'balão', 'mostrar o contraexemplo', 'aparecer', 'sala-quatro'),
    F('n', 'O que impedia no três por três não era ser quadrado, e sim ter nove casas, um número ímpar. O motivo é a conta das casas, e não a forma da sala.', 'comparacao', 'Lado a lado, na mesma escala: a sala de 3 por 3 com 9 casas e uma vazia, e a de 4 por 4 coberta; embaixo, “9: ímpar” e “16: par”.', '', 'as duas salas', 'explicar o engano', 'comparar', 'duas-salas'),
    F('p', 'O Dedé riscou a regra e escreveu outra: com um número ímpar de casas, não dá.', 'conjunto', 'O balão do Dedé troca a regra; ele sorri; Debinha faz sinal de positivo.', 'h:apresentar/satisfeita d:surpresa b:comemorar', 'salas', 'corrigir a regra', 'troca-estado', 'balao'),
    F('u', 'Explique em voz alta, como se fosse para o Dedé, por que um único contraexemplo basta para derrubar a regra dele.', 'medio', 'A cena parada nas duas salas lado a lado.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', alvo='duas-salas', pausa=3),
    X('u', 'Quando terminar, clique em Concluir aula.'),
   ]),
  ]),

 # ───────────── Aula 7 · o primeiro encontro (jogo: aula_inv_sinais, com previsão e "Por quê?")
 7: dict(
  objetivo='Achar quando dois ritmos voltam a coincidir como o menor número que está nas duas listas de múltiplos e explicar por que o produto dos dois intervalos também é um encontro, mas nem sempre o primeiro.',
  rever=('No vídeo: o primeiro encontro é o menor número que está nas duas listas.',
         'No vídeo: o produto também é um encontro, mas nem sempre é o primeiro.'),
  clipes=[
   C('O primeiro número das duas listas', [H, D, B], 'sala-de-musica', {D: 'dede-inventor-banda', B: 'debinha-inventor-banda'},
     ['prato-de-bateria', 'gongo', 'quadro-de-investigacao', 'faixa-do-tempo', 'numeral-grande'],
     'as duas faixas do tempo com o trinta aceso nas duas e a notação do mínimo múltiplo comum, paradas, enquanto quem assiste bate na mesa com as duas mãos', [
    F('w', 'No ensaio da banda da escola, há um trecho em que o prato do Dedé soa a cada seis segundos e o gongo da Debinha, a cada dez. No começo do trecho, os dois soam juntos.', 'conjunto', 'Sala de música; Dedé atrás da bateria com as baquetas, Debinha ao lado do gongo. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:repouso', 'instrumentos', 'situar', 'aparecer', 'cena'),
    F('c', 'Depois de quantos segundos eles voltam a soar juntos?', 'detalhe', 'O quadro de investigação; na área Problema, um prato com “a cada 6 s” e um gongo com “a cada 10 s”.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'apresentar o problema', 'aparecer', 'quadro-de-investigacao', pausa=3),
    V('d', 'Aposto em seis vezes dez: sessenta segundos.', 'conjunto', 'Dedé fala, atrás da bateria, girando uma baqueta; ao lado, na área Hipótese, aparece 6 × 10 = 60?; nada mais se mexe.', 'b:pensar', 'problema', 'registrar a hipótese', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('n', 'Para testar, a Debinha fez as duas listas. O prato soa aos seis, doze, dezoito, vinte e quatro e trinta segundos. O gongo, aos dez, vinte e trinta.', 'detalhe', 'Na área Teste, duas faixas do tempo na mesma escala, uma sobre a outra: as marcas do prato acendem em 6, 12, 18, 24 e 30; as do gongo, em 10, 20 e 30.', '', 'hipótese', 'testar', 'contar', 'faixas'),
    F('p', 'Os dois aparecem juntos no trinta, antes do sessenta. O primeiro encontro é o menor número que está nas duas listas.', 'detalhe', 'A marca 30 acende nas duas faixas, e uma linha vertical une as duas; a hipótese do Dedé ganha um ponto de interrogação.', '', 'faixas', 'nomear a ideia', 'contorno', 'faixas'),
    F('n', 'Esse número tem nome: mínimo múltiplo comum. Múltiplo, porque está na lista de cada um; comum, porque está nas duas; e mínimo, porque é o primeiro.', 'detalhe', 'Embaixo das faixas, MMC(6, 10) = 30; cada palavra ganha um rótulo quando é falada: mínimo, múltiplo, comum.', '', 'faixas', 'notação com significado', 'aparecer', 'notacao'),
    F('u', 'Bata na mesa com uma mão a cada dois tempos e com a outra a cada três, e descubra em que tempo as duas batem juntas.', 'medio', 'Helena de volta, ao lado do quadro parado.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', 'contorno', 'faixas', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('As duas listas ou só a do maior', [H, D, B], 'terminal-de-onibus', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['painel-de-horarios', 'onibus-azul', 'onibus-amarelo', 'lista-de-multiplos', 'cartao-do-plano', 'trilhas-do-jogo'],
     'as duas trilhas de toques do jogo vazias, com o sino A e o apito B no começo e o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'Duas linhas de ônibus saem juntas do terminal às sete da manhã: a azul passa a cada quinze minutos, e a amarela, a cada vinte.', 'conjunto', 'Terminal de ônibus; o ônibus azul e o amarelo lado a lado; Dedé e Debinha com mochila diante do painel de horários. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'ônibus', 'situar', 'aparecer', 'cena'),
    F('e', 'A Debinha escreveu as duas listas: quinze, trinta, quarenta e cinco, sessenta; e vinte, quarenta, sessenta.', 'comparacao', 'Na metade esquerda, as duas listas da Debinha, uma linha de cada vez; o 60 aparece nas duas.', '', 'painel', 'mostrar a estratégia 1', 'aparecer', 'listas-da-debinha'),
    F('e', 'O Dedé andou só pela lista da amarela, a de intervalo maior, e em cada número perguntou se cabia um número exato de intervalos de quinze. Vinte, não; quarenta, não; sessenta, sim.', 'comparacao', 'Na metade direita, na mesma altura, a lista 20, 40, 60 do Dedé; o 20 e o 40 ganham um x, o 60 ganha um visto.', '', 'listas da Debinha', 'mostrar a estratégia 2', 'contorno', 'lista-do-dede'),
    F('c', 'As duas estratégias acharam sessenta minutos. Qual dá menos trabalho quando os números crescem, e por quê?', 'comparacao', 'As duas metades paradas.', '', 'tudo', 'comparar estratégias', alvo='duas-estrategias', pausa=3, ancora='Qual dá menos trabalho quando os números crescem, e por quê?'),
    F('p', 'A do Dedé: a lista do maior pula mais rápido, e basta conferir um número de cada vez. A da Debinha mostra tudo, mas fica comprida. Os ônibus voltam a sair juntos às oito.', 'comparacao', 'Embaixo das listas da Debinha, o rótulo “Mostra tudo”; embaixo da lista do Dedé, “Menos passos”; o painel de horários marca 8h nos dois ônibus.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('t', 'E quinze vezes vinte? Dá trezentos minutos, cinco horas depois. O produto também é um encontro, mas nem sempre é o primeiro.', 'detalhe', 'As duas listas se estendem até 300, que também acende, bem depois do 60.', '', 'listas', 'o limite da hipótese', 'contorno', 'listas'),
    F('u', 'Agora é a sua vez, com dois sinais. O plano tem três passos: os toques de A, os toques de B e o primeiro encontro.', 'medio', 'Fusão para o palco do jogo da aula 7; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Toques de A”, “Toques de B”, “O primeiro encontro”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('c', 'O sino A toca a cada doze segundos, e o apito B, a cada dezoito. Antes de marcar, aposte: eles voltam a tocar juntos antes de um minuto?', 'conjunto', 'Visual do jogo: as duas trilhas de toques vazias, com o sino A e o apito B no começo; nenhum toque marcado.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'trilhas-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
   C('Olho no raciocínio: somar os intervalos', [H, D, B], 'pista-de-atletismo', {D: 'dede-inventor-esporte', B: 'debinha-inventor-esporte'},
     ['cronometro', 'balao-de-pensamento', 'lista-de-multiplos', 'marcador-na-pista', 'numeral-grande'],
     'as duas listas de voltas com o doze aceso nas duas, enquanto quem assiste explica em voz alta', [
    F('w', 'Na pista de atletismo, a Debinha completa uma volta a cada quatro minutos, e o Dedé, a cada seis. Os dois largam juntos.', 'conjunto', 'Pista de atletismo; Debinha e Dedé de camiseta de time na linha de largada; o cronômetro grande no poste marca 0. Helena à esquerda.', 'h:apresentar/curiosa b:repouso d:repouso', 'pista', 'situar', 'aparecer', 'cena'),
    F('t', 'A Debinha calculou: quatro mais seis, então os dois vão passar juntos pela largada daqui a dez minutos.', 'conjunto', 'Um balão de pensamento sobre a Debinha: 4 + 6 = 10 min.', 'b:pensar d:repouso', 'pista', 'mostrar o engano', 'aparecer', 'balao'),
    F('c', 'O que há de errado nessa conta?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa b:repouso d:pensar', 'tudo', 'localizar a falha', alvo='balao', pausa=3),
    F('r', 'Somar os intervalos não dá um encontro. Aos dez minutos, a Debinha está no meio da terceira volta, porque dez não está na lista dos múltiplos de quatro.', 'superior', 'Vista de cima da pista: o marcador da Debinha para no meio do lado oposto à largada, com 10 min ao lado.', '', 'balão', 'explicar o engano', 'trajeto', 'pista'),
    F('n', 'Pelas listas: a Debinha passa pela largada aos quatro, oito e doze minutos; o Dedé, aos seis e doze. Os dois se encontram na largada aos doze.', 'detalhe', 'Duas listas, uma sobre a outra: 4, 8, 12 e 6, 12; o 12 acende nas duas.', '', 'pista', 'mostrar o resultado', 'contar', 'listas'),
    F('p', 'A soma parecia uma boa ideia, mas o encontro precisa estar nas duas listas.', 'conjunto', 'O balão da Debinha some; ela sorri e mostra o cronômetro; Dedé ri.', 'h:apresentar/satisfeita b:surpresa d:comemorar', 'pista', 'nomear a ideia', 'troca-estado', 'balao'),
    F('u', 'Explique em voz alta, como se fosse para a Debinha, por que o encontro precisa estar nas duas listas.', 'medio', 'A cena parada nas duas listas, com o 12 aceso.', 'h:escuta/atencao b:repouso d:repouso', 'tudo', 'passar a vez', alvo='listas', pausa=3),
    X('u', 'Quando terminar, clique em Concluir aula.'),
   ]),
  ]),

 # ───────────── Aula 8 · soma e diferença (jogo: aula_inv_barras, com previsão e "Por quê?")
 8: dict(
  objetivo='Achar dois números pela soma e pela diferença com duas barras, tirando a diferença, repartindo o resto e devolvendo a diferença ao maior, e conferir as duas condições no fim.',
  rever=('No vídeo: tire a diferença, reparta o resto e devolva a diferença ao maior.',
         'No vídeo: confira as duas condições, a soma e a diferença.'),
  clipes=[
   C('Tirar a diferença primeiro', [H, D, B], 'pista-de-skate', {D: 'dede-inventor-skate', B: 'debinha-inventor-skate'},
     ['placar-de-pontos', 'quadro-de-investigacao', 'barra-de-pontos', 'pedaco-da-diferenca', 'numeral-grande'],
     'as duas barras iguais de onze e o pedaço de oito de volta na barra do Dedé, paradas, enquanto quem assiste mostra as barras com as mãos', [
    F('w', 'No campeonato de skate do bairro, o Dedé e a Debinha fizeram, juntos, trinta pontos, e o Dedé fez oito pontos a mais que ela.', 'conjunto', 'Pista de skate; Dedé e Debinha de capacete, com o skate na mão, diante do placar de pontos. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'placar', 'situar', 'aparecer', 'cena'),
    V('b', 'Aposto em quinze para cada um, metade e metade.', 'conjunto', 'Debinha fala, com o skate debaixo do braço; na área Hipótese do quadro de investigação aparece 15 e 15; nada mais se mexe.', 'd:repouso', 'placar', 'registrar a hipótese', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('t', 'Mas, assim, a diferença seria zero, e não oito.', 'detalhe', 'Na área Hipótese, embaixo de 15 e 15, a diferença 0 aparece riscada.', '', 'placar', 'pôr a hipótese à prova', 'troca-estado', 'hipotese'),
    F('c', 'Como partir trinta em duas partes com oito de diferença?', 'detalhe', 'Nada se mexe; a área Teste fica vazia.', '', 'tudo', 'prever', 'lugar-vazio', 'teste', pausa=3),
    F('n', 'Desenhe duas barras: a do Dedé é igual à da Debinha, mais um pedaço de oito. Juntas, as duas valem trinta.', 'detalhe', 'Na área Teste, duas barras: a de cima, do Dedé, um pouco mais comprida, com o pedaço de 8 em outra cor; uma chave junta as duas com 30.', '', 'hipótese', 'representar', 'barra', 'barras'),
    F('n', 'Tire o pedaço da diferença: sobram vinte e dois, e agora as duas barras são iguais. Repartindo, onze para cada uma.', 'detalhe', 'O pedaço de 8 sai para o lado; as duas barras ficam do mesmo tamanho, com 11 em cada.', '', 'pedaço', 'tirar e repartir', 'separar-juntar', 'barras'),
    F('p', 'Devolva o pedaço ao maior: o Dedé fez onze mais oito, dezenove, e a Debinha fez onze. Conferindo: dezenove mais onze dá trinta, e a diferença é oito.', 'detalhe', 'O pedaço de 8 volta para a barra do Dedé: 19; a da Debinha fica com 11; o placar mostra os dois números.', '', 'barra da Debinha', 'conferir', 'mover', 'barras'),
    F('e', 'Ou seja: tire a diferença, reparta o resto e devolva a diferença ao maior.', 'medio', 'Helena de volta, ao lado do quadro parado; os dois skatistas comemoram.', 'h:apresentar/satisfeita d:comemorar b:comemorar', 'quadro', 'nomear a ideia', 'nenhum', 'cena'),
    F('u', 'Com as mãos, mostre duas barras, uma igual à outra mais um pedaço, e aponte o pedaço que sai primeiro.', 'medio', 'As duas barras paradas no quadro.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', 'contorno', 'barras', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('A tabela e as barras', [H, D, B], 'quarto-da-debinha-inventor', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['notebook', 'tabela-de-tentativas', 'barra-de-musicas', 'pedaco-da-diferenca', 'cartao-do-plano', 'barras-do-jogo'],
     'as duas barras do jogo, com o pedaço da diferença na do maior e o total sete ao lado, com o cartão do plano: a aposta fica com quem assiste', [
    F('w', 'O Dedé e a Debinha juntaram as playlists para a festa da turma: são quarenta músicas, e a playlist do Dedé tem seis a mais.', 'conjunto', 'Quarto da Debinha; os dois diante do notebook, com duas playlists abertas lado a lado. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:sentado', 'notebook', 'situar', 'aparecer', 'cena'),
    F('e', 'O Dedé fez uma tabela: começou com vinte e vinte, e foi passando uma música de uma lista para a outra. Vinte e um e dezenove, diferença dois; vinte e dois e dezoito, diferença quatro; vinte e três e dezessete, diferença seis.', 'comparacao', 'Na metade esquerda, a tabela do Dedé cresce linha a linha: 20 e 20 (0), 21 e 19 (2), 22 e 18 (4), 23 e 17 (6).', '', 'notebook', 'mostrar a estratégia 1', 'aparecer', 'tabela-do-dede'),
    F('e', 'A Debinha usou as barras: tirou as seis a mais, repartiu trinta e quatro em dezessete e dezessete, e devolveu as seis ao Dedé.', 'comparacao', 'Na metade direita, na mesma altura, duas barras: o pedaço de 6 sai, as barras iguais ficam com 17 cada, e o pedaço volta para a barra do Dedé: 23.', '', 'tabela do Dedé', 'mostrar a estratégia 2', 'separar-juntar', 'barras-da-debinha'),
    F('c', 'O que a tabela do Dedé mostra que as barras não mostram?', 'comparacao', 'As duas metades paradas.', '', 'tudo', 'comparar estratégias', alvo='duas-estrategias', pausa=3),
    F('p', 'Que cada música que muda de lista aumenta a diferença em dois. As barras chegam direto; a tabela mostra como a diferença cresce.', 'comparacao', 'Na tabela, setas de “+2” aparecem entre as diferenças; embaixo das barras, o rótulo “Direto”.', '', 'barras', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('n', 'Nas duas estratégias, confira as duas condições, a soma e a diferença: vinte e três mais dezessete dá quarenta, e a diferença é seis.', 'comparacao', '23 + 17 = 40 e 23 − 17 = 6 aparecem embaixo das duas metades, cada um com um visto.', '', 'as duas estratégias', 'conferir', 'aparecer', 'conferencia'),
    F('u', 'Agora é a sua vez, com barras. O plano tem três passos: tirar a diferença, repartir e achar o maior.', 'medio', 'Fusão para o palco do jogo da aula 8; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Tirar a diferença”, “Repartir”, “Achar o maior”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('c', 'Juntos são sete, e o maior tem três a mais. Antes de mexer nas barras, aposte: o maior passa da metade de sete?', 'conjunto', 'Visual do jogo: as duas barras, a maior com o pedaço da diferença marcado, e o total 7 ao lado; nada se mexe.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'barras-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
   C('Olho no raciocínio: o que sobra depois de tirar', [H, D, B], 'sala-de-aula-fundamental', {D: 'dede-inventor-escola', B: 'debinha-inventor-escola'},
     ['caixa-de-lapis-de-cor', 'balao-de-pensamento', 'barra-de-lapis', 'pedaco-da-diferenca', 'numeral-grande'],
     'as duas barras com dezoito e oito e as duas conferências, enquanto quem assiste explica em voz alta', [
    F('w', 'Numa caixa de vinte e seis lápis de cor, há dez lápis de tons quentes a mais do que de tons frios.', 'conjunto', 'Sala de aula; Dedé com uma caixa aberta de 26 lápis, os quentes de um lado e os frios do outro; Debinha na carteira ao lado. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:sentado', 'caixa', 'situar', 'aparecer', 'cena'),
    F('t', 'O Dedé fez vinte e seis menos dez e anunciou: dezesseis lápis de tons quentes.', 'conjunto', 'Um balão de pensamento sobre o Dedé: 26 − 10 = 16 quentes.', 'd:pensar b:repouso', 'caixa', 'mostrar o engano', 'aparecer', 'balao'),
    F('c', 'Onde está a falha?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:repouso b:pensar', 'tudo', 'localizar a falha', alvo='balao', pausa=3),
    F('r', 'Os dezesseis são as duas barras iguais juntas, depois que a diferença saiu. Ainda falta repartir: oito para cada uma.', 'detalhe', 'Duas barras: o pedaço de 10 sai da barra dos quentes; as duas barras iguais, juntas, mostram 16; depois se separam com 8 em cada.', '', 'balão', 'explicar o engano', 'separar-juntar', 'barras'),
    F('n', 'Devolvendo a diferença ao maior, são dezoito lápis quentes e oito frios.', 'detalhe', 'O pedaço de 10 volta para a barra dos quentes: 18; a dos frios fica com 8.', '', 'barra dos frios', 'corrigir', 'mover', 'barras'),
    F('p', 'Conferindo as duas condições: dezoito mais oito dá vinte e seis, e dezoito menos oito dá dez. Com dezesseis quentes, os frios seriam dez, e a diferença seria só seis.', 'detalhe', '18 + 8 = 26 e 18 − 8 = 10 com um visto cada; ao lado, 16 e 10 com a diferença 6 riscada.', '', 'barras', 'conferir', 'comparar', 'conferencia'),
    F('u', 'Explique em voz alta, como se fosse para o Dedé, o que os dezesseis representam no desenho das barras.', 'medio', 'A cena parada nas duas barras e nas conferências; Dedé olha as barras, Debinha também.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', alvo='barras', pausa=3),
    X('u', 'Quando terminar, clique em Concluir aula.'),
   ]),
  ]),
}
