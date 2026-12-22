"""Inventor, módulo 4: aulas 13 a 16 (o volume do bloco e de um sólido que é parte dele, pares numa tabela com um
proibido, o pior caso para garantir, a urna que muda depois de cada retirada).

O Zappy entra na aula 13, clipe 1 (generaliza a metade da rampa), na aula 15, clipe 1 (propõe tirar a sacola
inteira) e na aula 16, clipe 2 (pergunta por que a segunda chance não é metade). O Dedé ou a Debinha falam no
clipe 3 de cada aula (o engano)."""
from . import B, C, D, F, H, V, X, Z, Zp

FIGURINOS = {
    'dede-inventor-acampamento': ('Dedé', 'Jaqueta corta-vento azul-marinho fechada sobre a camiseta, calça de tactel cinza, tênis vermelho e uma lanterna na mão', '**falta**'),
    'debinha-inventor-acampamento': ('Debinha', 'Jaqueta corta-vento rosa sobre a camiseta, calça legging azul-marinho, tênis rosa e o cabelo preso num rabo baixo, com a franja de sempre', '**falta**'),
}

CENARIOS = {
    'lanchonete-da-escola': 'Balcão da lanchonete da escola com o cardápio de combos na parede (sanduíches numa coluna, sucos na outra) e a geladeira de vidro ao fundo; a vista de frente do cardápio',
    'acampamento-da-escola': 'Acampamento da escola à noite: barracas de lona, uma mochila aberta e uma sacola de meias no chão de uma barraca, iluminada só por uma lanterna',
    'mesa-de-pingue-pongue': 'Pátio coberto da escola com uma mesa de pingue-pongue, raquetes sobre ela e um saco escuro de bolinhas laranjas e brancas pendurado na rede',
}

AULAS = {
 # ───────────── Aula 13 · o volume de um sólido que é parte do bloco (jogo: aula_inv_piramide, com previsão e "Por quê?")
 13: dict(
  objetivo='Calcular o volume de um bloco como a área da base vezes a altura, descobrir enchendo que fração dele um sólido de mesma base e mesma altura ocupa e usar essa fração para achar o volume do sólido.',
  rever=('No vídeo: o volume do bloco é a área da base vezes a altura.',
         'No vídeo: primeiro o volume do bloco inteiro, depois a fração que o sólido ocupa.'),
  clipes=[
   C('Camadas e uma rampa de areia', [H, D, B, Zp], 'feira-de-ciencias', {D: 'dede-inventor-feira', B: 'debinha-inventor-feira'},
     ['caixa-transparente', 'cubinho', 'rampa-oca', 'balde-de-areia', 'quadro-de-investigacao', 'numeral-grande'],
     'a caixa com uma rampa de areia despejada e a marca da metade, enquanto quem assiste mostra com as mãos o espaço da caixa e o da rampa', [
    F('w', 'Na feira de ciências, o estande do Dedé e da Debinha compara sólidos enchendo cada um de areia.', 'conjunto', 'Ginásio da feira; Dedé e Debinha de jaleco atrás da bancada, com uma caixa transparente, uma rampa oca de acrílico e um balde de areia. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'bancada', 'situar', 'aparecer', 'cena'),
    F('n', 'A caixa tem o fundo de três por quatro cubinhos: doze cubinhos por camada. Com três camadas, são três vezes doze, trinta e seis cubinhos.', 'detalhe', 'Uma camada de 3 por 4 cubinhos se monta no fundo da caixa e ganha o rótulo 12; mais duas camadas iguais sobem por cima; embaixo, 3 × 12 = 36.', '', 'caixa', 'contar junto', 'contar', 'camadas'),
    F('n', 'O volume do bloco é a área da base vezes a altura. A área da base diz quantos cubinhos cabem numa camada, e a altura diz quantas camadas cabem.', 'detalhe', 'Ao lado da caixa, “base × altura”; uma seta liga “base” à camada de 12 e outra liga “altura” às 3 camadas.', '', 'caixa', 'notação com significado', 'aparecer', 'notacao'),
    F('e', 'Agora a rampa: ela tem o mesmo fundo e a mesma altura da caixa, mas é cortada na diagonal.', 'detalhe', 'A rampa oca ao lado da caixa, na mesma escala; o fundo dela acende igual ao da caixa e a altura também.', '', 'caixa', 'apresentar o problema', 'contorno', 'rampa'),
    F('c', 'Quantas rampas cheias de areia você acha que enchem a caixa?', 'conjunto', 'Nada se mexe; a área Hipótese do quadro de investigação, atrás da bancada, pulsa.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'levantar uma hipótese', 'lugar-vazio', 'hipotese', pausa=3),
    F('p', 'O teste: a Debinha encheu a rampa de areia e despejou na caixa duas vezes. Na segunda, a caixa ficou cheia. Então a rampa ocupa metade da caixa: dezoito cubinhos.', 'detalhe', 'A areia da rampa cai na caixa até a marca da metade; a segunda leva até a borda; o rótulo 36 ÷ 2 = 18 aparece.', '', 'caixa', 'testar', 'troca-estado', 'caixa'),
    Z('Então qualquer sólido com o mesmo fundo e a mesma altura vale metade?', 'medio', 'O Zappy aparece na ponta da bancada, longe da caixa e da areia, e fala.', 'h:escuta/curiosa d:repouso b:repouso', 'caixa', 'tentar o engano comum'),
    F('t', 'Calma, Zappy: a metade vale para essa rampa. Um sólido com outro formato, de mesmo fundo e mesma altura, pode ocupar outra fração, e só o teste diz qual.', 'medio', 'Helena de volta; atrás dela, na bancada, uma pirâmide oca ainda vazia ao lado da caixa.', 'h:apresentar/atencao z:pensando', 'bancada', 'o limite da hipótese', 'aparecer', 'cena'),
    F('u', 'Com as mãos, mostre o espaço da caixa inteira e, depois, o espaço da rampa.', 'detalhe', 'Volta à caixa com a areia de uma rampa na metade, parada.', 'h:escuta/atencao', 'tudo', 'passar a vez', 'contorno', 'caixa', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Medir ou calcular', [H, D, B], 'laboratorio-maker', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['maquete-de-skate', 'rampa-de-impressao-3d', 'balde-de-areia', 'caixa-medidora', 'folha-de-contas', 'cartao-do-plano', 'prisma-do-jogo', 'piramide-oca-do-jogo'],
     'o prisma do jogo, de base 30 e altura 2, ainda vazio, e a pirâmide oca ao lado, com o cartão do plano: a aposta fica com quem assiste', [
    F('w', 'A Debinha vai imprimir uma rampa maciça para a maquete de uma pista de skate, dentro de um bloco de fundo sete por dois e altura quatro.', 'conjunto', 'Laboratório maker; a maquete da pista na bancada; Debinha diante da impressora 3D; Dedé com um balde de areia. O bloco transparente com a rampa dentro. Helena à esquerda.', 'h:apresentar/curiosa b:repouso d:repouso', 'bancada', 'situar', 'aparecer', 'cena'),
    F('c', 'Quanto material a rampa vai gastar, em cubinhos?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa b:pensar d:pensar', 'tudo', 'prever', alvo='rampa', pausa=3),
    F('e', 'O Dedé mediu: encheu um molde da rampa de areia e despejou numa caixa marcada em cubinhos. Deu quase vinte e oito.', 'comparacao', 'Na metade esquerda, o molde da rampa despeja areia numa caixa medidora com marcas de cubinhos; a areia para perto da marca 28, um pouco abaixo.', '', 'bloco', 'mostrar a estratégia 1', 'trajeto', 'medida-do-dede'),
    F('e', 'A Debinha calculou: o bloco inteiro tem catorze cubinhos de base vezes quatro de altura, cinquenta e seis. A rampa ocupa metade do bloco, então são vinte e oito.', 'comparacao', 'Na metade direita, na mesma altura, a folha da Debinha: 7 × 2 = 14, 14 × 4 = 56, 56 ÷ 2 = 28.', '', 'medida do Dedé', 'mostrar a estratégia 2', 'aparecer', 'conta-da-debinha'),
    F('c', 'Os dois chegaram perto do mesmo número. Por que a medida do Dedé deu quase, e a conta da Debinha deu exato?', 'comparacao', 'As duas metades paradas.', '', 'tudo', 'comparar estratégias', alvo='duas-estrategias', pausa=3, ancora='Por que a medida do Dedé deu quase, e a conta da Debinha deu exato?'),
    F('p', 'Toda medida de verdade é aproximada: sobra areia no molde, e a marca é grossa. A conta não perde nada: primeiro o volume do bloco inteiro, depois a fração que o sólido ocupa.', 'comparacao', 'Embaixo da medida, o rótulo “Aproximado”; embaixo da conta, “Exato”; o 56 e o “÷ 2” da folha ganham contorno.', '', 'as duas estratégias', 'nomear a ideia', 'comparar', 'duas-estrategias'),
    F('u', 'Agora é a sua vez, com uma pirâmide. O plano tem três passos: o prisma, encher com a pirâmide e o volume.', 'medio', 'Fusão para o palco do jogo da aula 13; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “O prisma”, “Encher com a pirâmide”, “O volume”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'O prisma tem base trinta e altura dois, e a pirâmide tem a mesma base e a mesma altura.', 'conjunto', 'Visual do jogo: o prisma vazio, de base 30 e altura 2, e a pirâmide oca ao lado, sem areia.', 'h:apontar-d/atencao', 'prisma', 'apresentar o caso', 'aparecer', 'palco'),
    F('c', 'Ela vai afinando até uma ponta. Antes de encher, aposte: a pirâmide cabe quantas vezes no prisma?', 'conjunto', 'Nada é despejado.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'palco', pausa=3, ancora='Antes de encher, aposte: a pirâmide cabe quantas vezes no prisma?'),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
   C('Olho no raciocínio: faltou a altura', [H, D, B], 'cozinha-de-casa', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['forma-de-vela', 'parafina', 'cubinho', 'balao-de-pensamento', 'numeral-grande'],
     'o bloco de nove por seis com a pirâmide dentro e as duas contas, enquanto quem assiste explica em voz alta', [
    F('w', 'A Debinha vai fazer velas numa forma de pirâmide. A base da forma tem nove centímetros quadrados, e a altura é seis centímetros.', 'conjunto', 'Cozinha; Debinha com uma forma de vela em pirâmide e um pote de parafina; Dedé ao lado. Na forma, “base 9” e “altura 6”. Helena à esquerda.', 'h:apresentar/curiosa b:repouso d:repouso', 'forma', 'situar', 'aparecer', 'cena'),
    F('t', 'Ela lembrou que a pirâmide é um terço do prisma.', 'conjunto', 'Um balão de pensamento sobre a Debinha com “pirâmide = ⅓ do prisma”.', 'b:pensar d:repouso', 'forma', 'mostrar o engano', 'aparecer', 'balao'),
    V('b', 'Então é nove dividido por três: três centímetros cúbicos de parafina.', 'conjunto', 'Debinha fala, já abrindo o pote de parafina; no balão aparece 9 ÷ 3 = 3; nada mais se mexe.', 'd:repouso', 'forma', 'mostrar o engano', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('c', 'O que ficou de fora dessa conta?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa b:repouso d:pensar', 'tudo', 'localizar a falha', alvo='balao', pausa=3),
    F('r', 'A altura. A pirâmide é um terço do prisma, mas o prisma não é só a base: são seis camadas de nove, cinquenta e quatro centímetros cúbicos.', 'detalhe', 'Um prisma de base 9 envolve a forma; seis camadas de 9 sobem uma de cada vez; embaixo, 9 × 6 = 54.', '', 'balão', 'explicar o engano', 'contar', 'camadas'),
    F('n', 'Um terço de cinquenta e quatro são dezoito. A vela gasta dezoito centímetros cúbicos, seis vezes mais do que a conta dela.', 'detalhe', 'O 54 se divide em três partes de 18; uma acende dentro da pirâmide; ao lado, o 3 do balão, bem pequeno.', '', 'prisma', 'mostrar o resultado', 'separar-juntar', 'prisma'),
    F('e', 'A fração vem depois: primeiro a área da base vezes a altura, e só então o terço.', 'medio', 'O balão da Debinha some; ela faz cara de descoberta e corrige o pote de parafina; Dedé sorri.', 'h:apresentar/satisfeita b:surpresa d:repouso', 'forma', 'nomear a ideia', 'troca-estado', 'balao'),
    F('u', 'Explique em voz alta, como se fosse para a Debinha, por que nove dividido por três não é o volume da vela.', 'medio', 'A cena parada no prisma de seis camadas com a pirâmide dentro.', 'h:escuta/atencao b:repouso d:repouso', 'tudo', 'passar a vez', alvo='prisma', pausa=3),
    X('u', 'Quando terminar, clique em Concluir aula.'),
   ]),
  ]),

 # ───────────── Aula 14 · pares numa tabela, com um proibido (jogo: aula_con_tabela, com previsão e "Por quê?")
 14: dict(
  objetivo='Contar todos os pares de duas listas como as casas de uma tabela, linhas vezes colunas, tirar só o par proibido e explicar por que a tabela não repete nem esquece nenhum par.',
  rever=('No vídeo: conte todos os pares numa tabela e depois tire o proibido.',
         'No vídeo: só um par é proibido, então só uma casa sai da tabela.'),
  clipes=[
   C('Uniformes numa tabela', [H, B], 'quadra-da-escola', {B: 'debinha-inventor-esporte'},
     ['camiseta-do-time', 'short-do-time', 'tabela-de-pares', 'cadeado', 'quadro-de-investigacao', 'numeral-grande'],
     'a tabela de três camisetas por quatro shorts com a casa do cadeado, enquanto quem assiste aponta uma linha e conta as casas dela', [
    F('w', 'O time de vôlei da Debinha tem três camisetas, rosa, branca e azul, e quatro shorts de cores diferentes.', 'conjunto', 'Quadra da escola; Debinha de roupa de time ao lado de um cabideiro com 3 camisetas e 4 shorts. Helena à esquerda.', 'h:apresentar/curiosa b:repouso', 'cabideiro', 'situar', 'aparecer', 'cena'),
    F('e', 'Só que o regulamento proíbe uma combinação: a camiseta azul com o short azul, porque é o uniforme do outro time.', 'detalhe', 'A camiseta azul e o short azul lado a lado com um cadeado entre eles.', '', 'cabideiro', 'apresentar a condição', 'aparecer', 'proibido'),
    F('c', 'Quantos uniformes diferentes o time pode usar?', 'conjunto', 'Nada se mexe; a área Hipótese do quadro de investigação pulsa.', 'h:escuta/curiosa b:pensar', 'tudo', 'levantar uma hipótese', 'lugar-vazio', 'hipotese', pausa=3),
    F('n', 'Monte uma tabela: as camisetas nas linhas, os shorts nas colunas. Cada casa é o encontro de uma camiseta com um short, ou seja, um uniforme.', 'detalhe', 'Uma tabela com 3 linhas (as camisetas) e 4 colunas (os shorts); as casas se acendem uma linha de cada vez.', '', 'cabideiro', 'escolher a representação', 'contar', 'tabela'),
    F('n', 'Cada camiseta vai com quatro shorts, e são três camisetas: três vezes quatro, doze casas. O vezes aqui quer dizer três linhas de quatro.', 'detalhe', 'Cada linha ganha o rótulo 4; ao lado, 3 × 4 = 12, com “linhas” embaixo do 3 e “colunas” embaixo do 4.', '', 'tabela', 'notação com significado', 'aparecer', 'notacao'),
    F('p', 'Conte todos os pares numa tabela e depois tire o proibido: ele é uma casa só, a do cadeado. Tirando ela, sobram onze uniformes.', 'detalhe', 'A casa camiseta azul com short azul ganha o cadeado e fica cinza; 12 − 1 = 11 aparece embaixo.', '', 'outras casas', 'mostrar o resultado', 'troca-estado', 'tabela'),
    F('e', 'A tabela também é uma prova: cada uniforme tem uma casa só, então nenhum é contado duas vezes, e nenhum fica de fora.', 'medio', 'Helena de volta; atrás dela, a tabela inteira com o cadeado.', 'h:apresentar/satisfeita', 'tabela', 'nomear a ideia', 'nenhum', 'cena'),
    F('u', 'Aponte na tela a linha da camiseta rosa e conte em voz alta quantos uniformes ela faz.', 'detalhe', 'A tabela parada, com o cadeado.', 'h:escuta/atencao', 'tudo', 'passar a vez', 'contorno', 'tabela', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('A lista e a tabela', [H, D, B], 'lanchonete-da-escola', {D: 'dede-inventor-escola', B: 'debinha-inventor-escola'},
     ['cardapio-de-combos', 'folha-de-lista', 'tabela-de-pares', 'cadeado', 'cartao-do-plano', 'tabela-do-jogo'],
     'a tabela vazia do jogo, com a estrela, a lua, o coração, a gota e o raio nas linhas, as quatro molduras nas colunas e o cadeado numa casa, e o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'Na lanchonete da escola, o combo é um sanduíche com um suco. São seis sanduíches e três sucos, e o cachorro-quente com suco de uva saiu do cardápio.', 'conjunto', 'Lanchonete da escola; Dedé e Debinha de uniforme diante do cardápio de combos, 6 sanduíches numa coluna e 3 sucos na outra; um cadeado no par cachorro-quente e uva. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'cardápio', 'situar', 'aparecer', 'cena'),
    F('e', 'A Debinha foi listando os combos um por um numa folha, e a lista foi ficando comprida.', 'comparacao', 'Na metade esquerda, a folha da Debinha: os combos aparecem um por linha, em ordem bagunçada; dois parecem iguais e piscam.', '', 'cardápio', 'mostrar a estratégia 1', 'aparecer', 'lista-da-debinha'),
    F('e', 'O Dedé fez a tabela: seis linhas de três casas, dezoito combos, e tirou a casa do cadeado.', 'comparacao', 'Na metade direita, na mesma altura, a tabela do Dedé, 6 linhas e 3 colunas; a casa do cadeado fica cinza; embaixo, 6 × 3 = 18 e 18 − 1 = 17.', '', 'lista da Debinha', 'mostrar a estratégia 2', 'contar', 'tabela-do-dede'),
    F('c', 'Qual das duas dá mais segurança de que nenhum combo foi esquecido nem repetido?', 'comparacao', 'As duas metades paradas.', '', 'tudo', 'comparar estratégias', alvo='duas-estrategias', pausa=3),
    F('p', 'A tabela, porque cada combo tem uma casa só. A lista também funciona, mas precisa de uma ordem, um sanduíche de cada vez com os três sucos, e no fim ela vira a própria tabela.', 'comparacao', 'A lista da Debinha se reorganiza em grupos de três e se encaixa nas linhas da tabela do Dedé.', '', 'tabela do Dedé', 'comparar estratégias', 'mover', 'duas-estrategias'),
    F('t', 'E repare no proibido: só um par é proibido, então só uma casa sai da tabela, e não uma de cada linha.', 'detalhe', 'O cadeado pulsa na única casa cinza; as outras linhas continuam inteiras.', '', 'tabela', 'o limite da ideia', 'contorno', 'cadeado'),
    F('u', 'Agora é a sua vez, com símbolos e molduras. O plano tem três passos: todos os pares, tirar o proibido e contar.', 'medio', 'Fusão para o palco do jogo da aula 14; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Todos os pares”, “Tirar o proibido”, “Contar”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'São cinco símbolos e quatro molduras, e a casa do cadeado é proibida.', 'conjunto', 'Visual do jogo: a tabela vazia com a estrela, a lua, o coração, a gota e o raio nas linhas, as quatro molduras nas colunas e o cadeado numa casa.', 'h:apontar-d/atencao', 'tabela', 'apresentar o caso', 'aparecer', 'tabela-do-jogo'),
    F('c', 'Antes de testar, aposte: dá mais de nove pares ou até nove?', 'conjunto', 'Nenhuma casa se preenche.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'tabela-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
   C('Olho no raciocínio: somar não faz pares', [H, D, B], 'quarto-do-dede-inventor', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['notebook', 'avatar-do-jogo', 'bone', 'jaqueta', 'balao-de-pensamento', 'tabela-de-pares'],
     'a tabela de três bonés por quatro jaquetas, cheia, enquanto quem assiste explica em voz alta', [
    F('w', 'No jogo do Dedé, o avatar escolhe um boné e uma jaqueta. Ele desenhou três bonés e quatro jaquetas.', 'conjunto', 'Quarto do Dedé; no notebook, um avatar com 3 bonés de um lado e 4 jaquetas do outro; Debinha sentada ao lado. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:sentado', 'notebook', 'situar', 'aparecer', 'cena'),
    V('d', 'Três bonés mais quatro jaquetas: sete visuais diferentes para o avatar!', 'conjunto', 'Dedé fala, digitando no grupo da turma pelo celular; um balão sobre ele com 3 + 4 = 7; nada mais se mexe.', 'b:repouso', 'notebook', 'mostrar o engano', 'aparecer'),
    F('c', 'O que a conta do Dedé está contando?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:repouso b:pensar', 'tudo', 'localizar a falha', alvo='balao', pausa=3),
    F('r', 'Três mais quatro conta as peças que ele desenhou, e não os visuais. Um visual é um par, um boné com uma jaqueta.', 'detalhe', 'As 7 peças soltas aparecem enfileiradas; depois uma linha liga um boné a uma jaqueta e forma um avatar.', '', 'balão', 'explicar o engano', 'mover', 'pecas'),
    F('n', 'Cada boné vai com as quatro jaquetas: são três linhas de quatro, doze visuais.', 'detalhe', 'Uma tabela de 3 linhas e 4 colunas se enche de avatares, uma linha de cada vez; embaixo, 3 × 4 = 12.', '', 'peças', 'contar junto', 'contar', 'tabela'),
    F('p', 'A Debinha gostou: com doze visuais, quase ninguém da turma vai ficar igual.', 'conjunto', 'O balão do Dedé some; ele corrige a mensagem no grupo; Debinha faz sinal de positivo.', 'h:apresentar/satisfeita d:surpresa b:comemorar', 'notebook', 'mostrar o resultado', 'troca-estado', 'balao'),
    F('u', 'Explique em voz alta, como se fosse para o Dedé, por que juntar boné com jaqueta é multiplicar, e não somar.', 'medio', 'A cena parada na tabela de avatares.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', alvo='tabela', pausa=3),
    X('u', 'Quando terminar, clique em Concluir aula.'),
   ]),
  ]),

 # ───────────── Aula 15 · o pior caso (jogo: aula_con_caixas, com previsão e "Por quê?")
 15: dict(
  objetivo='Achar quantos objetos garantem um tanto numa mesma caixa montando o pior caso, todas com uma a menos do que o pedido, e somando mais um; distinguir o que é possível do que é garantido.',
  rever=('No vídeo: garantir é vencer o pior caso: espalhe o máximo sem chegar lá e ponha mais uma.',
         'No vídeo: no pior caso, todos os montes ficam com uma a menos do que o pedido.'),
  clipes=[
   C('Meias no escuro', [H, D, Zp], 'acampamento-da-escola', {D: 'dede-inventor-acampamento'},
     ['sacola-de-meias', 'meia-preta', 'meia-branca', 'lanterna', 'quadro-de-investigacao', 'numeral-grande'],
     'as quatro meias do pior caso, duas pretas e duas brancas, e a quinta pulsando, enquanto quem assiste mostra nos dedos a conta', [
    F('w', 'No acampamento da escola, a lanterna do Dedé apagou. Na sacola, há meias pretas e brancas misturadas, e ele precisa de duas da mesma cor.', 'conjunto', 'Barraca à noite; Dedé de jaqueta corta-vento, com a lanterna apagada na mão, diante de uma sacola de meias. Helena à esquerda.', 'h:apresentar/curiosa d:pensar', 'sacola', 'situar', 'aparecer', 'cena'),
    F('c', 'Quantas meias ele precisa tirar, sem ver, para ter certeza de um par da mesma cor?', 'conjunto', 'Nada se mexe; a área Hipótese do quadro de investigação pulsa.', 'h:escuta/curiosa d:pensar', 'tudo', 'levantar uma hipótese', 'lugar-vazio', 'hipotese', pausa=3),
    Z('Fácil: e se ele tirar a sacola inteira de uma vez?', 'conjunto', 'O Zappy aparece no alto da barraca, longe da sacola, e fala.', 'h:escuta/curiosa d:pensar', 'sacola', 'propor o caso de fronteira'),
    F('t', 'Garante, Zappy, mas a graça é achar o menor número que dá certeza. Duas podem dar certo, se ele tiver sorte. Mas pode vir uma preta e uma branca.', 'detalhe', 'Duas meias saem da sacola: uma preta e uma branca, lado a lado.', 'z:pensando', 'sacola', 'testar', 'aparecer', 'meias', ancora='Duas podem dar certo, se ele tiver sorte.'),
    F('n', 'Esse é o pior caso: espalhar o máximo sem chegar lá. A terceira meia vai ser preta ou branca, e as duas cores já estão na mão. Três meias garantem um par.', 'detalhe', 'Uma terceira meia sai, ainda cinza; ela se divide em duas possibilidades, preta e branca, e cada uma forma par com a meia igual.', '', 'as duas meias', 'nomear a ideia', 'troca-estado', 'meias'),
    F('p', 'Garantir é vencer o pior caso: espalhe o máximo sem chegar lá e ponha mais uma.', 'detalhe', 'Na área Teste do quadro, “pior caso + 1”, com o pior caso desenhado como uma meia de cada cor.', '', 'meias', 'notação com significado', 'aparecer', 'teste'),
    F('c', 'E se o Dedé quisesse três meias da mesma cor? Qual é o pior caso agora?', 'detalhe', 'Nada se mexe.', '', 'tudo', 'prever', alvo='meias', pausa=3, ancora='Qual é o pior caso agora?'),
    F('n', 'Duas pretas e duas brancas: quatro meias sem conseguir. A quinta garante.', 'detalhe', 'Quatro meias em dois montes, 2 pretas e 2 brancas; uma quinta meia pulsa acima delas.', '', 'montes', 'contar junto', 'separar-juntar', 'meias'),
    F('u', 'Mostre nos dedos o pior caso das três meias e, depois, a que garante.', 'detalhe', 'Os dois montes de 2 e a quinta meia, parados.', 'h:escuta/atencao', 'tudo', 'passar a vez', 'contorno', 'meias', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Testar ou montar o pior caso', [H, D, B], 'sala-do-gremio', {D: 'dede-inventor-escola', B: 'debinha-inventor-escola'},
     ['baralho', 'carta-de-naipe', 'monte-de-cartas', 'folha-de-testes', 'cartao-do-plano', 'caixa-do-jogo', 'peca-do-jogo'],
     'as cinco caixas vazias do jogo e as peças fora delas, com o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'No grêmio, a Debinha e o Dedé discutem um desafio: quantas cartas tirar de um baralho, sem olhar, para garantir três do mesmo naipe?', 'conjunto', 'Sala do grêmio; um baralho na mesa e os quatro naipes desenhados no quadro branco; Dedé e Debinha de uniforme, um de cada lado. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'baralho', 'situar', 'aparecer', 'cena'),
    F('e', 'O Dedé testou: tirou cartas várias vezes e anotou quando apareceram três iguais. Em todos os testes, seis ou sete cartas bastaram.', 'comparacao', 'Na metade esquerda, a folha de testes do Dedé: cinco linhas, com 6, 7, 6, 7 e 6 cartas.', '', 'baralho', 'mostrar a estratégia 1', 'aparecer', 'testes-do-dede'),
    F('e', 'A Debinha montou o pior caso: duas cartas de cada naipe. São oito cartas, e ainda não há três iguais.', 'comparacao', 'Na metade direita, na mesma altura, quatro montes de 2 cartas, um por naipe; embaixo, 4 × 2 = 8.', '', 'testes do Dedé', 'mostrar a estratégia 2', 'separar-juntar', 'montes-da-debinha'),
    F('c', 'Os testes do Dedé deram certo com menos cartas. Por que eles não bastam para garantir?', 'comparacao', 'As duas metades paradas.', '', 'tudo', 'comparar estratégias', alvo='duas-estrategias', pausa=3, ancora='Por que eles não bastam para garantir?'),
    F('p', 'Porque testes que deram certo mostram que é possível, e não que sempre acontece. Os oito da Debinha provam que oito ainda podem falhar, e a nona carta força um naipe a ter três.', 'comparacao', 'Uma nona carta cai sobre um dos montes, que vira 3 e acende; as linhas do Dedé ficam com o rótulo “Possível”, e os montes, com “Garantido”.', '', 'testes do Dedé', 'comparar estratégias', 'troca-estado', 'montes-da-debinha'),
    F('n', 'No pior caso, todos os montes ficam com uma a menos do que o pedido. Depois, mais uma.', 'detalhe', 'Os quatro montes de 2 com o rótulo “3 − 1” em cima de cada um; a nona carta ao lado com “+ 1”.', '', 'montes', 'nomear a ideia', 'contorno', 'montes-da-debinha'),
    F('u', 'Agora é a sua vez, com caixas. O plano tem três passos: pior caso, dois em cada; mais uma; e contar.', 'medio', 'Fusão para o palco do jogo da aula 15; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Pior caso: 2 em cada”, “Mais uma”, “Contar”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'São cinco caixas, e a meta é garantir três peças numa delas.', 'conjunto', 'Visual do jogo: as cinco caixas vazias e as peças fora delas.', 'h:apontar-d/atencao', 'caixas', 'apresentar o caso', 'aparecer', 'caixas-do-jogo'),
    F('c', 'Antes de pôr, aposte: três peças bastam, ou precisa de mais?', 'conjunto', 'Nenhuma peça entra nas caixas.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'caixas-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
   C('Olho no raciocínio: uma regra que bateu por acaso', [H, D, B], 'mesa-de-pingue-pongue', {D: 'dede-inventor-esporte', B: 'debinha-inventor-esporte'},
     ['saco-de-bolinhas', 'bolinha-laranja', 'bolinha-branca', 'raquete', 'balao-de-pensamento', 'numeral-grande'],
     'os dois montes de duas bolinhas e a quinta pulsando, enquanto quem assiste explica em voz alta', [
    F('w', 'No torneio de pingue-pongue, as bolinhas ficam num saco escuro, laranjas e brancas. Para garantir duas da mesma cor, três bolinhas bastam.', 'conjunto', 'Pátio coberto; Debinha e Dedé de roupa de time junto à mesa, com o saco de bolinhas pendurado na rede. Helena à esquerda.', 'h:apresentar/curiosa b:repouso d:repouso', 'saco', 'situar', 'aparecer', 'cena'),
    V('b', 'Achei a regra: é sempre o número de cores mais um.', 'conjunto', 'Debinha fala, com uma bolinha em cada mão; um balão de pensamento sobre ela com “cores + 1”; nada mais se mexe.', 'd:repouso', 'saco', 'mostrar o engano', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('t', 'Ela usou a regra para garantir três bolinhas da mesma cor: duas cores mais um, três bolinhas.', 'conjunto', 'No balão, embaixo de “cores + 1”, aparece 2 + 1 = 3.', 'b:pensar d:repouso', 'saco', 'mostrar o engano', 'aparecer', 'balao'),
    F('c', 'Três bolinhas garantem mesmo três da mesma cor?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa b:repouso d:pensar', 'tudo', 'localizar a falha', alvo='balao', pausa=3),
    F('r', 'Não garantem: pode vir laranja, branca e laranja, só duas iguais. A regra bateu no primeiro caso porque ele pedia duas; ela não diz o porquê.', 'detalhe', 'Três bolinhas saem do saco: laranja, branca, laranja; as duas laranjas ganham contorno e a contagem para em 2.', '', 'balão', 'explicar o engano', 'aparecer', 'bolinhas'),
    F('n', 'O pior caso para três iguais é duas de cada cor: quatro bolinhas sem conseguir. A quinta garante.', 'detalhe', 'Dois montes, 2 laranjas e 2 brancas; uma quinta bolinha pulsa acima deles.', '', 'montes', 'contar junto', 'separar-juntar', 'montes'),
    F('e', 'Uma conta que deu certo num caso ainda é uma hipótese. A regra segura vem do pior caso.', 'medio', 'O balão da Debinha some; ela faz cara de descoberta e risca a regra num papel; Dedé sorri.', 'h:apresentar/satisfeita b:surpresa d:repouso', 'montes', 'nomear a ideia', 'troca-estado', 'balao'),
    F('u', 'Explique em voz alta, como se fosse para a Debinha, por que três bolinhas não garantem três da mesma cor.', 'medio', 'A cena parada nos dois montes de 2 e na quinta bolinha.', 'h:escuta/atencao b:repouso d:repouso', 'tudo', 'passar a vez', alvo='montes', pausa=3),
    X('u', 'Quando terminar, clique em Concluir aula.'),
   ]),
  ]),

 # ───────────── Aula 16 · a urna que muda (jogo: aula_inv_urna, com previsão e "Por quê?")
 16: dict(
  objetivo='Escrever a chance de uma retirada como casos favoráveis sobre casos possíveis, contar a urna de novo depois de cada retirada sem devolução e achar a chance de duas retiradas seguidas como uma fração da chance da primeira.',
  rever=('No vídeo: a chance é casos favoráveis sobre casos possíveis. Sem devolver, a urna muda: conte de novo antes da segunda retirada.',
         'No vídeo: a chance das duas juntas é uma fração da chance da primeira.'),
  clipes=[
   C('A urna muda', [H, D, B], 'sala-do-gremio', {D: 'dede-inventor-escola', B: 'debinha-inventor-escola'},
     ['saco-de-sorteio', 'papel-premiado', 'papel-em-branco', 'fracao-grande', 'quadro-de-investigacao'],
     'o saco com quatro papéis, um premiado e três em branco, e a fração um em quatro, enquanto quem assiste diz a chance com e sem devolução', [
    F('w', 'No sorteio de brindes do grêmio, o saco tem cinco papéis: dois premiados e três em branco. A Debinha tira um primeiro, e o Dedé tira outro depois, sem devolver.', 'conjunto', 'Sala do grêmio; o saco de pano na mesa e, ao lado, cinco papéis desenhados, 2 com estrela e 3 em branco. Debinha com a mão no saco; Dedé esperando. Helena à esquerda.', 'h:apresentar/curiosa b:repouso d:repouso', 'saco', 'situar', 'aparecer', 'cena'),
    F('n', 'Na primeira retirada, são dois papéis premiados entre cinco. A chance é casos favoráveis sobre casos possíveis: dois em cinco, que se escreve dois quintos.', 'detalhe', 'Os 2 papéis com estrela acendem entre os 5; ao lado, a fração 2/5, com “favoráveis” em cima e “possíveis” embaixo.', '', 'papéis', 'notação com significado', 'contar', 'fracao'),
    F('e', 'A Debinha tirou um premiado e ficou com ele.', 'detalhe', 'Um papel com estrela sai do grupo e vai para a mão da Debinha.', 'b:comemorar', 'outros papéis', 'mudar o estado', 'mover', 'papeis'),
    F('c', 'E agora, qual é a chance de o Dedé tirar um premiado?', 'detalhe', 'Nada se mexe; a área Hipótese do quadro de investigação pulsa.', 'h:escuta/curiosa d:pensar', 'tudo', 'levantar uma hipótese', 'lugar-vazio', 'hipotese', pausa=3),
    F('p', 'Conte de novo: sobraram quatro papéis, e só um é premiado. A chance do Dedé é um em quatro, menor que a da Debinha.', 'detalhe', 'Os 4 papéis que sobraram acendem e só 1 tem estrela; a fração 1/4 aparece ao lado da 2/5, as duas na mesma escala de barra.', '', 'papel da Debinha', 'testar', 'comparar', 'fracao'),
    F('n', 'Sem devolver, a urna muda: conte de novo antes da segunda retirada.', 'detalhe', 'Na área Teste do quadro, a urna antes (5 papéis) e a urna depois (4 papéis), lado a lado.', '', 'frações', 'nomear a ideia', 'comparar', 'teste'),
    F('t', 'Se a Debinha devolvesse o papel, a urna voltaria a ser a mesma, e a chance também.', 'medio', 'Helena de volta; ao lado dela, o papel premiado voltando para o saco com um ponto de interrogação.', 'h:apresentar/atencao', 'saco', 'o limite da ideia', 'mover', 'cena'),
    F('u', 'Diga em voz alta a chance do Dedé se a Debinha tivesse devolvido o papel.', 'detalhe', 'O saco com os papéis e as duas frações, parados.', 'h:escuta/atencao b:repouso d:repouso', 'tudo', 'passar a vez', 'contorno', 'fracao', pausa=3),
    X('u', 'Agora clique em Próxima parte.'),
   ]),
   C('Todos os casos ou uma fração da fração', [H, D, B, Zp], 'laboratorio-maker', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['ficha-dourada', 'ficha-cinza', 'saquinho', 'tabela-de-pares', 'barra-de-chance', 'cartao-do-plano', 'urna-do-jogo'],
     'a urna do jogo com duas peças A e cinco peças B, nenhuma retirada, e o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'Num saquinho, há quatro fichas: duas douradas e duas cinzas. Tirando duas, sem devolver, qual é a chance de as duas serem douradas?', 'conjunto', 'Laboratório maker; na bancada, um saquinho e 4 fichas, 2 douradas e 2 cinzas; Debinha e Dedé sentados. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:sentado', 'fichas', 'situar', 'aparecer', 'cena'),
    F('e', 'A Debinha escreveu todos os casos numa tabela: a primeira ficha nas linhas, a segunda nas colunas, sem a mesma ficha duas vezes. São doze casos, e só dois têm as duas douradas.', 'comparacao', 'Na metade esquerda, a tabela da Debinha, 4 por 4, com a diagonal riscada; 12 casas válidas; as 2 casas dourado com dourado acendem; embaixo, 2/12.', '', 'fichas', 'mostrar a estratégia 1', 'contar', 'tabela-da-debinha'),
    F('e', 'O Dedé foi por etapas: a primeira dourada sai em metade das vezes. Depois, sobram três fichas, e uma é dourada: um terço. Então as duas juntas são um terço da metade.', 'comparacao', 'Na metade direita, na mesma altura, uma barra inteira; metade acende; dessa metade, um terço acende mais forte.', '', 'tabela da Debinha', 'mostrar a estratégia 2', 'barra', 'barra-do-dede'),
    F('c', 'Um terço da metade é a mesma coisa que dois em doze?', 'comparacao', 'As duas metades paradas.', '', 'tudo', 'comparar estratégias', alvo='duas-estrategias', pausa=3),
    F('p', 'É: os dois dão um sexto. A tabela mostra cada caso, e a barra mostra o motivo: a chance das duas juntas é uma fração da chance da primeira.', 'comparacao', 'O 2/12 da tabela vira 1/6; na barra, o pedaço mais forte ganha o rótulo 1/6; os dois rótulos acendem juntos.', '', 'as duas estratégias', 'nomear a ideia', 'comparar', 'duas-estrategias'),
    Z('Por que na segunda o Dedé usou um terço, e não metade de novo?', 'comparacao', 'O Zappy aparece no canto da barra do Dedé, longe da tabela e dos rótulos, e fala.', 'h:escuta/curiosa d:repouso b:repouso', 'as duas metades', 'fazer a pergunta de quem assiste'),
    F('t', 'Boa pergunta, Zappy: porque a urna mudou depois da primeira retirada.', 'detalhe', 'A urna de 4 fichas vira uma urna de 3, com 1 dourada.', 'z:pensando', 'barra', 'retomar a ideia', 'troca-estado', 'urna'),
    F('u', 'Agora é a sua vez. O plano tem três passos: a primeira retirada, a segunda retirada e as duas juntas.', 'medio', 'Fusão para o palco do jogo da aula 16; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “A 1ª retirada”, “A 2ª retirada”, “As duas”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'Na urna há duas peças A e cinco peças B.', 'conjunto', 'Visual do jogo: a urna com 2 peças A e 5 peças B, nenhuma retirada.', 'h:apontar-d/atencao', 'urna', 'apresentar o caso', 'aparecer', 'urna-do-jogo'),
    F('c', 'Antes de tirar, aposte: tirar duas A seguidas é mais ou menos provável do que tirar uma A só?', 'conjunto', 'Nenhuma peça sai.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'urna-do-jogo', pausa=3),
    X('u', 'Para descobrir, clique em Próxima parte.'),
   ]),
   C('Olho no raciocínio: metade vezes metade', [H, D, B], 'quarto-do-dede-inventor', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['pacote-de-figurinhas', 'figurinha-rara', 'figurinha-comum', 'balao-de-pensamento', 'barra-de-chance'],
     'a barra com metade acesa e dois quintos dela mais fortes, enquanto quem assiste explica em voz alta', [
    F('w', 'O Dedé tem seis figurinhas viradas para baixo: três raras e três comuns. Ele vai tirar duas, sem devolver.', 'conjunto', 'Quarto do Dedé; 6 figurinhas viradas na escrivaninha; Dedé de mão estendida; Debinha observando. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:repouso', 'figurinhas', 'situar', 'aparecer', 'cena'),
    F('t', 'Ele quer saber a chance de tirar duas raras.', 'conjunto', 'Dedé olha as seis figurinhas viradas, pensando.', 'd:pensar b:repouso', 'figurinhas', 'apresentar a pergunta', 'nenhum', 'figurinhas'),
    V('d', 'Moleza: metade são raras, então é metade vezes metade, um quarto.', 'conjunto', 'Dedé fala, com a mão sobre as figurinhas; um balão de pensamento sobre ele com ½ × ½ = ¼; nada mais se mexe.', 'b:repouso', 'figurinhas', 'mostrar o engano', 'aparecer', tom='[confident, clear, unhurried voice]'),
    F('c', 'Em que retirada a conta do Dedé escorregou?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:repouso b:pensar', 'tudo', 'localizar a falha', alvo='balao', pausa=3),
    F('r', 'Na segunda. A primeira rara sai mesmo em metade das vezes. Mas, depois que ela sai, sobram cinco figurinhas, e só duas são raras: dois quintos, que é menos que metade.', 'detalhe', 'Uma figurinha rara sai do grupo; as 5 que sobram acendem, 2 raras e 3 comuns; a fração 2/5 aparece.', '', 'balão', 'explicar o engano', 'contar', 'figurinhas'),
    F('n', 'As duas raras juntas são dois quintos da metade: um quinto, um pouco menos que o um quarto do Dedé.', 'detalhe', 'Uma barra inteira; metade acende; dessa metade, dois quintos acendem mais forte e ganham o rótulo 1/5; ao lado, uma marca de 1/4 um pouco maior.', '', 'figurinhas', 'mostrar o resultado', 'barra', 'barra'),
    F('e', 'Metade vezes metade só valeria se ele devolvesse a primeira figurinha. Sem devolver, a urna muda.', 'medio', 'O balão do Dedé some; ele faz cara de descoberta; Debinha aponta a barra.', 'h:apresentar/satisfeita d:surpresa b:apontar-d', 'barra', 'nomear a ideia', 'troca-estado', 'balao'),
    F('u', 'Explique em voz alta, como se fosse para o Dedé, por que a segunda chance não é mais metade.', 'medio', 'A cena parada na barra com o um quinto aceso.', 'h:escuta/atencao d:repouso b:repouso', 'tudo', 'passar a vez', alvo='barra', pausa=3),
    X('u', 'Quando terminar, clique em Concluir aula.'),
   ]),
  ]),
}
