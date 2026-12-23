"""Módulo 2 do curso para pais e responsáveis: aulas 5 a 8 (fala e folha do storyboard; ver `__init__.py`).

Uma rotina curta que aguenta a semana e se retoma pelo registro, a frustração acolhida antes da conversa sobre o problema
(e o pedido de ajuda que diz o que tentou e onde parou), a tentativa de prova preparada com a escola, as regras
oficiais e um ensaio curto, e o resultado lido pelo tipo de questão e pela causa de cada erro.

Problemas de verdade da idade dos filhos (autorais, no estilo das provas): o colar que se repete (Debinha, 3º ano,
aula 5), a mesada repartida em frações (Dedé, 7º ano, aula 6), o ensaio de quatro questões em trinta minutos, no
ritmo da primeira fase da OBMEP (Dedé, aula 7) e a prova da primeira fase lida questão a questão (Dedé, aula 8).

Os números da OBMEP e da OBMEP Mirim ditos na aula 7 e as vagas da aula 8 foram conferidos nos regulamentos de 2026
(ver `pais/apoiar-a-preparacao-matematica/producao-flat2d/ALINHAMENTO.md`).

Vozes: a Debinha fala na aula 5, clipe 1 (o motivo do dia) e na aula 8, clipe 1 (o que ela entende do resultado); o
Dedé, na aula 6, clipe 1 (a comparação com o colega) e na aula 7, clipe 2 (o plano de ir até o fim da questão difícil).
O Zappy não aparece neste módulo.
"""
from . import B, C, D, F, H, J, V, X, Z, Zp  # noqa: F401

AULAS = {
 # ───────────── Aula 5 · Organizar uma rotina que pode ser retomada
 5: dict(
  id='organizar-uma-rotina-que-pode-ser-retomada',
  objetivo='Montar com seu filho dois encontros curtos por semana, com um caderno que registra onde parou e a próxima tentativa, e trazer de volta, dias depois, uma ideia antiga com números novos.',
  teoria='Rotina boa é a que aguenta uma semana corrida. Planos de uma hora por dia costumam durar poucos dias. Prefira dois encontros curtos por semana, de quinze a vinte minutos, um problema por vez e um caderno de três colunas: o problema, o que tentou e a próxima tentativa. Quando o tempo acaba, pare, mesmo no meio: o próximo encontro começa pela última coluna. Quando a semana aperta, encurte em vez de cancelar. E traga de volta uma ideia antiga com números novos depois de alguns dias: lembrar depois de um intervalo ajuda a ideia a ficar.',
  experiencia='Marque dois encontros curtos nesta semana e use o caderno de três colunas; no segundo encontro, comece pela coluna da próxima tentativa.',
  criterio='O plano cabe na semana real, tem um registro de onde parou e prevê uma retomada com caso novo.',
  clipes=[
   C('O plano de uma hora por dia', [H, J, B], 'sala-da-familia', {H: 'helena-casa', J: 'julio-casa'},
     ['cartaz-da-rotina', 'cartaz-curto'],
     'o cartaz curto, com dois dias marcados e um deles menor, parado, enquanto quem assiste escolhe os dois dias da própria casa', [
    F('w', 'Em março, a gente fez um plano lindo: uma hora de matemática por dia, todo dia, até a prova.', 'conjunto', 'Sala; na porta da geladeira, um cartaz com uma tabela de uma hora por dia, todos os dias marcados.', 'h:apresentar/curiosa j:apontar-d b:repouso', 'cartaz', 'situar', 'aparecer', 'cartaz-da-rotina'),
    F('t', 'Durou três dias. Na quinta, teve dentista. Na sexta, todo mundo chegou cansado. E no sábado, a Debinha já estava na porta.', 'conjunto', 'Os quadradinhos do cartaz ficam vazios a partir de quinta; no sábado, a Debinha aparece na porta.', 'h:pensar/duvida j:pensar b:repouso', 'cartaz', 'mostrar o efeito', 'troca-estado', 'cartaz-da-rotina'),
    V('b', 'Hoje não dá, mãe, tem aniversário da vovó!', 'conjunto', 'A Debinha fala, com um presente embrulhado na mão.', 'h:escuta/curiosa j:repouso', 'cartaz', 'o motivo do dia'),
    F('t', 'Na semana seguinte, o plano inteiro parecia perdido. E a gente parou de vez.', 'medio', 'O cartaz desliza da geladeira, de leve, e fica no chão.', 'h:pensar/duvida j:repouso', 'geladeira', 'mostrar a desistência', 'mover', 'cartaz-da-rotina'),
    F('c', 'O que fez esse plano acabar: a falta de vontade ou o tamanho dele?', 'medio', 'O cartaz caído, parado.', 'h:escuta/curiosa', 'tudo', 'perguntar a quem assiste', 'lugar-vazio', 'cartaz-da-rotina', pausa=3),
    F('n', 'O tamanho. Rotina boa é a que aguenta uma semana corrida. Dois encontros curtos, de quinze a vinte minutos, rendem mais que uma hora que não acontece.', 'medio', 'Um cartaz novo, pequeno, com só dois dias marcados na semana e um relógio de quinze minutos.', 'h:apresentar/atencao', 'cartaz novo', 'dizer a ideia', 'troca-estado', 'cartaz-curto'),
    F('n', 'E, quando a semana aperta, encurte o encontro em vez de cancelar. Cinco minutos com o caderno aberto já seguram o fio.', 'medio', 'No cartaz curto, um dos encontros fica menor, mas continua marcado.', 'h:apresentar/satisfeita', 'cartaz', 'dizer a condição', 'troca-estado', 'cartaz-curto'),
    F('c', 'Quais dois dias da semana da sua família aguentam quinze minutos?', 'medio', 'O cartaz curto parado.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'cartaz-curto', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('O colar que ficou pela metade', [H, B], 'mesa-da-cozinha', {H: 'helena-casa'},
     ['colar', 'caderno-tres-colunas', 'calendario-da-semana'],
     'o caderno de três colunas e o colar parados, enquanto quem assiste escolhe um problema antigo para trazer de volta', [
    F('w', 'Na terça, no encontro de quinze minutos, a Debinha pegou este problema.', 'conjunto', 'Mesa da cozinha; a Debinha com o caderno de três colunas; Helena ao lado.', 'h:sentado/curiosa b:sentado', 'mesa', 'situar', 'aparecer', 'cena'),
    F('e', 'Um colar tem duas contas vermelhas e uma azul, e depois repete: vermelha, vermelha, azul. De que cor é a vigésima conta?', 'detalhe', 'O colar desenhado com contas de contorno grosso: as vermelhas com um círculo, as azuis com um losango; o colar some na metade.', '', 'mesa', 'apresentar o problema', 'aparecer', 'colar'),
    F('e', 'Ela começou a desenhar conta por conta, chegou na décima segunda, e o tempo acabou.', 'detalhe', 'O desenho da Debinha vai até a conta 12; o relógio da cozinha marca o fim dos quinze minutos.', '', 'colar', 'mostrar a tentativa interrompida', 'contar', 'colar'),
    F('c', 'O que você faria com o problema pela metade?', 'medio', 'O desenho até a conta 12, parado.', 'h:escuta/curiosa b:sentado', 'tudo', 'pedir a decisão', 'lugar-vazio', 'colar', pausa=3),
    F('n', 'A gente não esticou o tempo. Ela preencheu o caderno: problema, o colar; o que tentei, desenhar até a décima segunda; próxima tentativa, achar um jeito mais curto.', 'detalhe', 'O caderno de três colunas, preenchido uma coluna de cada vez: “Problema: colar”, “Tentei: desenhar até 12”, “Próxima: jeito mais curto”.', '', 'desenho', 'registrar onde parou', 'aparecer', 'caderno-tres-colunas'),
    F('p', 'Na quinta, ela começou pela última coluna. Olhou o desenho e notou que a azul sempre cai na terceira, na sexta, na nona. Foi pulando de três em três até a décima oitava, e a vigésima ficou vermelha.', 'detalhe', 'No desenho, as contas azuis ganham os números 3, 6, 9 e 12, e a sequência continua só com números, em pulos de três, até o 18; o 20 aparece em vermelho.', '', 'caderno', 'retomar pela próxima tentativa', 'trajeto', 'colar'),
    F('n', 'Na semana seguinte, sem avisar, eu trouxe o mesmo colar com outra pergunta: a trigésima primeira conta. Voltar a uma ideia depois de alguns dias, com números novos, ajuda a ideia a ficar.', 'medio', 'Uma semana passa no calendário; o colar volta com a pergunta “conta 31?”.', 'h:apresentar/atencao b:pensar', 'calendário', 'retomar com caso novo', 'troca-estado', 'calendario-da-semana'),
    F('c', 'Que problema da semana passada você poderia trazer de volta, com números novos?', 'medio', 'O caderno de três colunas e o colar parados.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'caderno-tres-colunas', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('Nesta semana: dois encontros e um caderno', [H], 'quadro-da-helena', {H: 'helena-casa'},
     ['calendario-da-semana', 'caderno-tres-colunas'],
     'o caderno de três colunas parado na mesa, enquanto quem assiste decide onde ele vai ficar', [
    F('w', 'Nesta semana, marque dois encontros curtos, em dias que a sua família aguenta.', 'medio', 'Helena de frente; um calendário da semana com dois dias marcados.', 'h:apresentar/curiosa', 'calendário', 'retomar', 'aparecer', 'calendario-da-semana'),
    F('n', 'Separe um caderno com três colunas: o problema, o que tentou e a próxima tentativa. No segundo encontro, comece pela última coluna.', 'detalhe', 'O caderno de três colunas com os títulos “Problema”, “Tentei”, “Próxima”.', '', 'calendário', 'o que fazer', 'aparecer', 'caderno-tres-colunas'),
    F('n', 'Quando acabar o tempo, pare, mesmo no meio. Um problema aberto, com a próxima tentativa escrita, é um bom começo para o encontro seguinte.', 'detalhe', 'O caderno com a última coluna preenchida e o problema ainda sem resposta.', '', 'caderno', 'dizer o critério', 'nenhum', 'caderno-tres-colunas'),
    F('t', 'E, na outra semana, traga de volta um problema antigo, com números novos.', 'medio', 'O calendário avança uma semana; uma folha antiga volta com os números trocados.', 'h:apresentar/atencao', 'caderno', 'retomar com caso novo', 'troca-estado', 'calendario-da-semana'),
    F('c', 'Onde esse caderno vai ficar, para ninguém precisar procurar?', 'medio', 'O caderno parado na mesa.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'caderno-tres-colunas', pausa=3),
    X('u', 'No Faça você, duas semanas que não saíram como o planejado. Clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 6 · Acompanhar frustração, comparação e pedido de ajuda
 6: dict(
  id='acompanhar-frustracao-comparacao-e-pedido-de-ajuda',
  objetivo='Diante da frustração, acolher primeiro e combinar uma pausa; depois, num momento calmo, comparar seu filho com o próprio caminho dele e ensinar um pedido de ajuda que diz o que tentou e onde parou.',
  teoria='No pico da frustração, explicação nenhuma entra: acolha e combine uma pausa. A conversa sobre o problema fica para um momento calmo. Comparar com um colega ou com o irmão só mede velocidade; compare com o próprio caminho, no caderno de semanas atrás. E ensine, num dia tranquilo, um pedido de ajuda que funciona: "eu tentei isto, parei aqui". Esse pedido dá a quem ajuda o ponto exato e mantém a criança como autora do próximo passo.',
  experiencia='Num momento calmo, combine com seu filho a frase do pedido de ajuda ("eu tentei isto, parei aqui") e deixe a frase escrita junto do caderno.',
  criterio='A reação acolhe antes de explicar, troca a comparação com outros pelo próprio caminho e transforma o pedido de ajuda num ponto exato.',
  clipes=[
   C('O colega fez em cinco minutos', [H, D], 'quarto-do-dede', {H: 'helena-casa'},
     ['mochila', 'relogio-de-parede', 'dois-cadernos'],
     'os dois cadernos do Dedé lado a lado, o de um mês atrás e o de hoje, parados, enquanto quem assiste pensa com quem o filho se compara', [
    F('w', 'Na quarta, o Dedé voltou do clube de matemática da escola e jogou a mochila no chão.', 'conjunto', 'Quarto do Dedé; a mochila caída; o Dedé sentado na cama, de braços cruzados; Helena na porta.', 'h:apresentar/curiosa d:sentado', 'quarto', 'situar', 'aparecer', 'cena'),
    V('d', 'Eu sou ruim nisso, o Lucas fez em cinco minutos.', 'conjunto', 'O Dedé fala, olhando para o chão.', 'h:escuta/curiosa', 'quarto', 'o que ele sente', tom='[thoughtful]'),
    F('t', 'A minha vontade era abrir o caderno e mostrar que ele sabia, sim. Mas, no pico da frustração, explicação nenhuma entra.', 'medio', 'Helena com a mão na maçaneta, parada; o caderno fechado na escrivaninha.', 'h:pensar/atencao d:sentado', 'caderno fechado', 'mostrar a vontade de explicar', 'nenhum', 'cena'),
    F('c', 'O que você diria agora, nessa porta?', 'medio', 'O quarto parado; Helena na porta, o Dedé na cama.', 'h:escuta/curiosa d:sentado', 'tudo', 'perguntar a quem assiste', 'lugar-vazio', 'cena', pausa=3),
    F('n', 'Eu falei só: chateia mesmo, quando parece que todo mundo foi mais rápido. Quer uma pausa, e depois do jantar a gente olha juntos?', 'medio', 'Helena se senta na beira da cama, a uma distância confortável; o Dedé descruza os braços.', 'h:sentado/satisfeita d:sentado', 'caderno', 'acolher e combinar a pausa', 'troca-estado', 'cena'),
    F('n', 'Acolher primeiro não é passar a mão na cabeça. É deixar a conversa sobre o problema para quando ela puder acontecer.', 'medio', 'O relógio de parede avança até depois do jantar.', '', 'quarto', 'dizer a ideia', 'troca-estado', 'relogio-de-parede'),
    F('t', 'E a comparação com o colega só mede velocidade. Na prova, a pontuação conta acertos, não quem termina primeiro. A comparação que ajuda é com ele mesmo, no caderno de um mês atrás.', 'detalhe', 'Dois cronômetros lado a lado ganham um X discreto; no lugar, aparecem o caderno do Dedé de um mês atrás e o de hoje.', '', 'relógio', 'trocar a comparação', 'troca-estado', 'dois-cadernos'),
    F('c', 'Com quem seu filho costuma se comparar?', 'detalhe', 'Os dois cadernos lado a lado, parados.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'dois-cadernos', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('Depois do jantar: até onde você foi?', [H, D], 'mesa-da-cozinha', {H: 'helena-casa'},
     ['folha-do-problema', 'barra-da-mesada', 'caderno-do-dede', 'balao-do-pedido'],
     'o balão com Tentei e Parei em, parado ao lado da barra resolvida, enquanto quem assiste pensa em como o filho pede ajuda hoje', [
    F('w', 'Depois do jantar, o Dedé trouxe o problema do clube.', 'conjunto', 'Mesa da cozinha à noite; o Dedé com o caderno; Helena ao lado.', 'h:sentado/curiosa d:sentado', 'mesa', 'situar', 'aparecer', 'cena'),
    F('e', 'Um menino gastou um terço da mesada no lanche e um quarto no cinema. Sobraram vinte e cinco reais. Quanto era a mesada?', 'detalhe', 'O enunciado na folha; ao lado, uma barra da mesada, inteira, sem divisões.', '', 'mesa', 'apresentar o problema', 'aparecer', 'barra-da-mesada'),
    F('t', 'Ele já tinha tentado duas vezes. Em vez de perguntar o que ele não sabia, eu pedi: me mostra até onde você foi.', 'medio', 'O caderno do Dedé com duas tentativas riscadas.', 'h:apontar-d/atencao d:sentado', 'folha', 'pedir o ponto exato', 'aparecer', 'caderno-do-dede'),
    F('e', 'Ele tinha somado um terço com um quarto e achado sete doze avos. Aí travou: não sabia o que fazer com os vinte e cinco.', 'detalhe', 'No caderno: “1/3 + 1/4 = 7/12” e, embaixo, “25 ?”.', '', 'caderno', 'ouvir onde parou', 'aparecer', 'caderno-do-dede'),
    F('c', 'Com essa informação, qual seria a sua pergunta?', 'detalhe', 'O caderno parado no “25 ?”.', 'h:escuta/curiosa d:pensar', 'tudo', 'pedir a decisão', 'lugar-vazio', 'caderno-do-dede', pausa=3),
    F('n', 'Eu perguntei: na barra da mesada, onde ficam os vinte e cinco? Ele dividiu a barra em doze partes, pintou sete e viu que os vinte e cinco eram as cinco que sobraram.', 'detalhe', 'A barra se divide em 12 partes; 7 ficam cinzas e pintadas; as 5 restantes ganham a etiqueta “R$ 25”.', '', 'caderno', 'a pergunta no ponto exato', 'separar-juntar', 'barra-da-mesada'),
    F('p', 'Cinco partes, vinte e cinco reais: cada parte vale cinco. Doze partes, sessenta reais. O mesmo menino que se chamava de ruim explicou o caminho inteiro.', 'detalhe', 'Cada parte ganha “R$ 5”; a barra inteira ganha “R$ 60”.', 'h:sentado/satisfeita d:comemorar', 'barra', 'mostrar o resultado', 'aparecer', 'barra-da-mesada'),
    F('n', 'Repare no pedido que funcionou: eu tentei isto, parei aqui. É o pedido de ajuda que vale ensinar, num dia calmo.', 'medio', 'Um balão com duas linhas: “Tentei…” e “Parei em…”.', 'h:apresentar/atencao d:repouso', 'barra', 'sintetizar', 'aparecer', 'balao-do-pedido'),
    F('c', 'Como seu filho pede ajuda hoje, quando trava?', 'medio', 'O balão parado ao lado da barra.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'balao-do-pedido', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('Nesta semana: a frase do pedido de ajuda', [H], 'quadro-da-helena', {H: 'helena-casa'},
     ['balao-do-pedido', 'caderno-do-dede', 'relogio-de-parede', 'dois-cadernos'],
     'o papel com a frase do pedido preso no caderno, parado, enquanto quem assiste escolhe o momento calmo', [
    F('w', 'Nesta semana, num momento calmo, combine com seu filho a frase do pedido de ajuda: eu tentei isto, parei aqui.', 'medio', 'Helena de frente; o balão do pedido ao lado.', 'h:apresentar/curiosa', 'balão', 'retomar', 'aparecer', 'balao-do-pedido'),
    F('n', 'Escreva a frase num papel e deixe junto do caderno. Quando ele travar, aponte o papel, em vez de perguntar o que ele não sabe.', 'detalhe', 'O papel com a frase, preso na capa do caderno.', '', 'balão', 'o que fazer', 'aparecer', 'caderno-do-dede'),
    F('n', 'Se a frustração vier forte, acolha e combine a pausa. A conversa sobre o problema fica para depois.', 'medio', 'O relógio de parede avança; o caderno fechado espera.', 'h:apresentar/atencao', 'caderno', 'lembrar a ordem', 'troca-estado', 'relogio-de-parede'),
    F('t', 'E, se a comparação aparecer, abra o caderno de umas semanas atrás e compare com ele mesmo.', 'detalhe', 'Os dois cadernos lado a lado, o antigo e o de hoje.', '', 'relógio', 'trocar a comparação', 'aparecer', 'dois-cadernos'),
    F('c', 'Em que momento calmo desta semana dá para combinar essa frase?', 'medio', 'O papel com a frase parado no caderno.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'caderno-do-dede', pausa=3),
    X('u', 'No Faça você, duas cenas de frustração. Clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 7 · Preparar uma tentativa de prova
 7: dict(
  id='preparar-uma-tentativa-de-prova',
  objetivo='Conferir com a escola a inscrição, a data e o que levar, ler com seu filho como a prova funciona, fazer com antecedência um ensaio curto para treinar marcar, seguir e voltar, e deixar a véspera leve.',
  teoria='Na OBMEP, na OBMEP Mirim e no Canguru, quem inscreve é a escola; a família não faz a inscrição. O primeiro passo é perguntar na escola se ela está inscrita, qual é a data e o que levar. Leia com seu filho como a prova funciona: na primeira fase da OBMEP, vinte questões de múltipla escolha em duas horas e meia; na OBMEP Mirim, quinze questões em uma hora e meia; celular não entra. Com antecedência, faça em casa um ensaio curto, com tempo, para treinar uma estratégia: marcar a questão em que não viu caminho, seguir e voltar no fim. O ensaio não mede velocidade. Com uma criança de oito anos, duas questões bastam, sem relógio na mesa. Na véspera, nada de prova longa: material separado, sono de sempre e o caminho combinado.',
  experiencia='Confirme com a escola a inscrição e a data, faça um ensaio curto para treinar marcar, seguir e voltar, e combine a véspera.',
  criterio='A preparação parte das regras oficiais, ensaia uma estratégia de tempo com antecedência e deixa a véspera sem treino extra.',
  clipes=[
   C('A véspera da prova', [H, J, D], 'sala-da-familia', {H: 'helena-casa', J: 'julio-casa'},
     ['pilha-de-problemas', 'cronometro', 'tres-cartoes', 'fichas-das-provas'],
     'as duas fichas da OBMEP e da OBMEP Mirim paradas, com o celular riscado, enquanto quem assiste pensa se a escola está inscrita', [
    F('w', 'Faltando uma semana para a primeira fase da OBMEP, o Júlio teve uma ideia: na véspera, uma prova completa em casa, de três horas, para o Dedé treinar.', 'conjunto', 'Sala; o Júlio com uma pilha de folhas e um cronômetro; o Dedé no sofá; Helena à esquerda.', 'h:apresentar/curiosa j:apontar-d d:sentado', 'pilha', 'situar', 'aparecer', 'pilha-de-problemas'),
    F('c', 'Faz sentido uma prova longa na véspera?', 'medio', 'A pilha e o cronômetro parados.', 'h:escuta/curiosa j:repouso d:sentado', 'tudo', 'perguntar a quem assiste', 'lugar-vazio', 'pilha-de-problemas', pausa=3),
    F('n', 'Na véspera, não: ele chegaria cansado. Preparar a tentativa de prova é outra coisa: saber como a prova funciona, ensaiar uma estratégia com antecedência e deixar a véspera leve.', 'medio', 'A pilha some; aparecem três cartões quando nomeados: “Como funciona”, “Ensaio curto”, “Véspera leve”.', 'h:apresentar/atencao j:pensar', 'cartões', 'dizer a ideia', 'troca-estado', 'tres-cartoes'),
    F('n', 'Primeiro, como funciona. Na OBMEP, na OBMEP Mirim e no Canguru, quem inscreve é a escola. A família não faz inscrição: o primeiro passo é perguntar na escola se ela está inscrita e quando é a prova.', 'detalhe', 'O cartão “Como funciona” cresce; dentro, um prédio de escola com um visto e um bilhete com a data.', '', 'cartões', 'o primeiro fato', 'aparecer', 'tres-cartoes'),
    F('n', 'Depois, leia com seu filho o que a prova pede. Na primeira fase da OBMEP, são vinte questões de múltipla escolha em duas horas e meia. Na OBMEP Mirim, quinze questões em uma hora e meia. E celular não entra.', 'detalhe', 'Duas fichas lado a lado: “OBMEP 1ª fase: 20 questões, 2h30” e “OBMEP Mirim: 15 questões, 1h30”; embaixo, um celular com um X.', '', 'escola', 'o que a prova pede', 'comparar', 'fichas-das-provas'),
    F('c', 'Você sabe se a escola do seu filho está inscrita este ano?', 'detalhe', 'As duas fichas paradas.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'fichas-das-provas', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('O ensaio de trinta minutos', [H, D], 'mesa-da-cozinha', {H: 'helena-casa'},
     ['folha-do-ensaio', 'cronometro'],
     'as duas folhas de ensaio lado a lado, a primeira com as questões três e quatro em cinza e a segunda com a volta para a dois, paradas', [
    F('w', 'Duas semanas antes, a gente fez um ensaio curto: quatro questões de provas antigas, em trinta minutos.', 'conjunto', 'Mesa da cozinha; o Dedé com quatro questões na folha; um cronômetro de cozinha; Helena ao lado.', 'h:sentado/curiosa d:sentado', 'mesa', 'situar', 'aparecer', 'folha-do-ensaio'),
    F('e', 'Quatro questões em trinta minutos é o ritmo da prova de verdade: vinte questões em duas horas e meia.', 'detalhe', 'Na folha: “4 questões, 30 min” ao lado de “20 questões, 2h30”.', '', 'mesa', 'dizer a escala', 'comparar', 'folha-do-ensaio'),
    V('d', 'Vou fazer a segunda até o fim, nem que demore.', 'medio', 'O Dedé fala, curvado sobre a questão dois.', 'h:escuta/curiosa', 'folha', 'o plano dele', tom='[confident, clear, unhurried voice]'),
    F('t', 'Ele ficou vinte minutos na questão dois. A três e a quatro, que eram mais fáceis, ele nem chegou a ler.', 'detalhe', 'O cronômetro avança; a questão 2 cheia de rabiscos; as questões 3 e 4 intocadas, em cinza.', '', 'folha', 'mostrar o efeito', 'troca-estado', 'folha-do-ensaio'),
    F('c', 'O que você combinaria com ele para o próximo ensaio?', 'medio', 'A folha parada, com as questões 3 e 4 em cinza.', 'h:escuta/curiosa d:pensar', 'tudo', 'pedir a decisão', 'lugar-vazio', 'folha-do-ensaio', pausa=3),
    F('n', 'A gente combinou uma estratégia: leu e não viu um caminho em alguns minutos, marca a questão, segue para a próxima e volta no fim. O ensaio não é para medir velocidade: é para treinar o que fazer quando trava.', 'medio', 'Na questão 2 aparece uma marquinha; uma seta pula para a 3, e outra volta para a 2 no fim.', 'h:apresentar/atencao d:repouso', 'folha', 'dizer a estratégia', 'trajeto', 'folha-do-ensaio'),
    F('p', 'No ensaio seguinte, ele marcou a dois, fez a três e a quatro, e voltou para a dois com dez minutos sobrando.', 'detalhe', 'A segunda folha de ensaio: marquinha na 2, vistos na 3 e na 4, a seta de volta para a 2 e o cronômetro com 10 min.', '', 'folha', 'mostrar o resultado', 'troca-estado', 'folha-do-ensaio'),
    F('c', 'Na sua casa, o ensaio já cabe em trinta minutos, ou começa com duas questões?', 'medio', 'As duas folhas de ensaio paradas lado a lado.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'folha-do-ensaio', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('Nesta semana: escola, ensaio e véspera', [H], 'quadro-da-helena', {H: 'helena-casa'},
     ['bilhete-da-escola', 'folha-do-ensaio', 'vespera'],
     'os três desenhos da véspera parados, a mochila, a cama e o mapinha, enquanto quem assiste escolhe o que já pode combinar', [
    F('w', 'Nesta semana, comece pela escola: pergunte se ela está inscrita, qual é a data e o que seu filho precisa levar.', 'medio', 'Helena de frente; o bilhete da escola com a data e uma lista curta: “lápis, borracha, caneta”.', 'h:apresentar/curiosa', 'bilhete', 'retomar', 'aparecer', 'bilhete-da-escola'),
    F('n', 'Depois, um ensaio curto, com tempo, para treinar marcar, seguir e voltar. Com uma criança de oito anos, como a Debinha, duas questões bastam, e o relógio fica longe da mesa.', 'detalhe', 'Duas folhas: uma de quatro questões com cronômetro; outra de duas questões com desenhos, sem relógio.', '', 'bilhete', 'ajustar o ensaio à idade', 'comparar', 'folha-do-ensaio'),
    F('n', 'E a véspera fica leve: material separado, horário de dormir de sempre, o caminho até a escola combinado. Nada de prova longa.', 'medio', 'Uma mochila com o estojo, uma cama arrumada e um mapinha da casa à escola, um de cada vez.', 'h:apresentar/satisfeita', 'folhas', 'a véspera', 'aparecer', 'vespera'),
    F('c', 'O que da véspera você já pode deixar combinado hoje?', 'medio', 'Os três desenhos da véspera parados.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'vespera', pausa=3),
    X('u', 'No Faça você, dois casos de preparação. Clique em Próxima parte.'),
   ]),
  ]),

 # ───────────── Aula 8 · Ler o resultado e escolher a próxima etapa
 8: dict(
  id='ler-o-resultado-e-escolher-a-proxima-etapa',
  objetivo='Ler o resultado de uma prova pelo tipo de questão e pela causa de cada erro, separar classificação de aprendizagem, escolher um foco só para as próximas semanas e comemorar uma estratégia que apareceu.',
  teoria='O número final de uma prova diz pouco sobre o que fazer depois. Separe as questões por tipo e, nas erradas, pela causa: leitura, ideia, conta, caso esquecido ou tempo. Escolha um foco só para as próximas quatro semanas: o que mais se repete e dá para treinar. Lembre que passar para a segunda fase da OBMEP depende também de vagas: cada escola classifica um número limitado de alunos por nível, pelas notas. Não passar não quer dizer não ter aprendido. E comemore uma estratégia que apareceu na prova, não só a nota.',
  experiencia='Com a última prova ou lição corrigida, separe os erros pela causa, escolha um foco para as próximas quatro semanas e anote uma estratégia para comemorar.',
  criterio='A leitura do resultado separa tipos e causas dos erros, escolhe um foco possível e reconhece uma estratégia, sem reduzir tudo à nota.',
  clipes=[
   C('Nove acertos em vinte', [H, J, D, B], 'sala-da-familia', {H: 'helena-casa', J: 'julio-casa'},
     ['celular-com-a-nota', 'vagas-da-escola', 'prova-em-quadradinhos'],
     'os vinte quadradinhos da prova parados, nove com visto e onze vazios, enquanto quem assiste pensa na primeira pergunta que a família faz diante de uma nota', [
    F('w', 'Saiu o resultado da primeira fase. O Dedé fez nove acertos em vinte e não foi para a segunda fase.', 'conjunto', 'Sala; o Dedé com o celular mostrando a nota; o Júlio e a Debinha em volta; Helena à esquerda.', 'h:apresentar/curiosa j:repouso d:repouso b:repouso', 'celular', 'situar', 'aparecer', 'celular-com-a-nota'),
    F('t', 'O Júlio já começou a planejar mais horas de estudo. O Dedé só queria esquecer o assunto.', 'conjunto', 'O Júlio rabisca um quadro de horas; o Dedé guarda o celular no bolso.', 'h:pensar/atencao j:apontar-d d:repouso', 'celular', 'mostrar as duas reações', 'troca-estado', 'cena'),
    V('b', 'O Dedé perdeu? Mas ele estudou tanto!', 'conjunto', 'A Debinha fala, olhando para o irmão.', 'h:escuta/curiosa j:repouso d:repouso', 'sala', 'o que ela entende do resultado'),
    F('n', 'Ninguém perdeu. Passar para a segunda fase depende também de vagas: cada escola classifica um número limitado de alunos por nível, pelas notas. Não passar não quer dizer que ele não aprendeu.', 'medio', 'Um desenho simples: a escola com poucas cadeiras marcadas “2ª fase”; ao lado, o caderno do Dedé, cheio.', 'h:apresentar/atencao d:repouso b:repouso', 'sala', 'separar classificação de aprendizagem', 'aparecer', 'vagas-da-escola'),
    F('n', 'O número nove diz pouco sobre o que fazer depois. O que diz é olhar as questões uma por uma: de que tipo eram, e por que cada erro aconteceu.', 'detalhe', 'A prova aparece como vinte quadradinhos: nove com visto, onze vazios.', '', 'vagas', 'dizer a ideia', 'aparecer', 'prova-em-quadradinhos'),
    F('c', 'Quando chega uma nota na sua casa, qual é a primeira pergunta que vocês fazem?', 'detalhe', 'Os quadradinhos parados.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'prova-em-quadradinhos', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('Onze erros, três causas', [H, D], 'mesa-da-cozinha', {H: 'helena-casa'},
     ['prova-em-quadradinhos', 'folha-de-solucoes', 'quatro-gavetas'],
     'a prova em quadradinhos com os três grupos, o foco contornado e as duas estrelinhas, parada, enquanto quem assiste lembra uma estratégia para comemorar', [
    F('w', 'No domingo, com a prova e as soluções oficiais, eu e o Dedé separamos os onze erros.', 'conjunto', 'Mesa da cozinha; a prova do Dedé e a folha de soluções; Helena e o Dedé sentados.', 'h:sentado/curiosa d:sentado', 'mesa', 'situar', 'aparecer', 'cena'),
    F('e', 'Cinco eram de geometria, e em quatro delas ele tinha lido a figura errado, trocando um lado pelo outro.', 'detalhe', 'Os onze quadradinhos vazios se agrupam: cinco ganham um triângulo desenhado; quatro deles, também uma lupa.', '', 'prova', 'agrupar por tipo', 'separar-juntar', 'prova-em-quadradinhos'),
    F('e', 'Quatro ficaram em branco no fim, porque acabou o tempo. E as outras duas eram de contagem, com um caso esquecido em cada uma.', 'detalhe', 'Outros quatro quadradinhos ganham um relógio; os dois restantes, a gaveta “Caso esquecido”.', '', 'grupos', 'agrupar por causa', 'separar-juntar', 'prova-em-quadradinhos'),
    F('c', 'Se você pudesse escolher um foco só para o próximo mês, qual seria?', 'detalhe', 'Os três grupos parados: triângulos com lupa, relógios, gavetas.', 'h:escuta/curiosa d:pensar', 'tudo', 'pedir a decisão', 'lugar-vazio', 'prova-em-quadradinhos', pausa=3),
    F('n', 'A gente escolheu a leitura das figuras: é o que mais se repete, e dá para treinar. Um problema de geometria por encontro, com uma pergunta fixa antes de calcular: o que a figura garante, e o que só parece?', 'medio', 'O grupo dos triângulos com lupa ganha contorno; os outros ficam parados, sem X.', 'h:apresentar/atencao d:repouso', 'grupos', 'escolher o foco e o porquê', 'contorno', 'prova-em-quadradinhos'),
    F('n', 'O tempo melhora junto, com o marcar e voltar do ensaio. Os casos esquecidos ficam para o mês seguinte. Um foco por vez.', 'medio', 'O grupo dos relógios ganha uma setinha para o ensaio; o das gavetas, uma etiqueta “mês que vem”.', '', 'foco', 'ordenar os próximos passos', 'aparecer', 'prova-em-quadradinhos'),
    F('p', 'E a gente comemorou uma coisa: nas duas questões de contagem que ele acertou, ele tinha organizado a lista, como aprendeu em casa.', 'medio', 'Dois quadradinhos com visto ganham uma estrelinha; o Dedé sorri.', 'h:sentado/satisfeita d:comemorar', 'prova', 'comemorar a estratégia', 'aparecer', 'prova-em-quadradinhos'),
    F('c', 'Na última prova do seu filho, que estratégia apareceu e vale comemorar?', 'medio', 'A prova com os grupos e as estrelinhas, parada.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'prova-em-quadradinhos', pausa=3),
    X('u', 'Clique em Próxima parte.'),
   ]),
   C('Nesta semana: um foco para quatro semanas', [H], 'quadro-da-helena', {H: 'helena-casa'},
     ['prova-corrigida', 'caderno-tres-colunas', 'percurso-do-curso'],
     'os desenhos das aulas em fila, parados, enquanto quem assiste escolhe a ideia que mais mudou alguma coisa em casa', [
    F('w', 'Nesta semana, sente com seu filho e com a última prova ou lição corrigida.', 'medio', 'Helena de frente; uma prova corrigida ao lado.', 'h:apresentar/curiosa', 'prova', 'retomar', 'aparecer', 'prova-corrigida'),
    F('n', 'Separe os erros pela causa, escolha um foco só para as próximas quatro semanas e escreva no caderno de três colunas. E anote uma estratégia que apareceu, para comemorar.', 'detalhe', 'O caderno de três colunas com uma linha no topo: “Foco: ler a figura”.', '', 'prova', 'o que fazer', 'aparecer', 'caderno-tres-colunas'),
    F('n', 'Se seu filho quiser tentar de novo no ano que vem, o caminho é o deste curso: um problema por vez, perguntas em vez de respostas, o erro como informação e uma rotina que aguenta a semana.', 'medio', 'Os desenhos das aulas aparecem em fila: o balão de pergunta, a escada, as gavetas, o caderno de três colunas, o calendário.', 'h:apresentar/satisfeita', 'caderno', 'fechar o curso', 'aparecer', 'percurso-do-curso'),
    F('c', 'Qual ideia deste curso mais mudou alguma coisa na sua casa?', 'medio', 'Os desenhos parados em fila.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'percurso-do-curso', pausa=3),
    X('u', 'No Faça você, dois resultados para ler. Depois, vem o simulado final da formação. Clique em Próxima parte.'),
   ]),
  ]),
}
