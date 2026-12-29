"""Inventor, módulo 8: aulas 29 a 32 (guardar com sobra, a unidade de massa, o tempo além de um marco, o menor contorno).

Estas aulas têm dois clipes (`ideia` e `aplicar`); o Faça você vem depois do clipe 2 e fecha a aula.
"""
from . import B, C, D, F, H, V, X, Z, Zp

FIGURINOS = {
}

CENARIOS = {
    'estacionamento-da-excursao': 'Estacionamento da escola de manhã cedo, com vans brancas enfileiradas, o portão aberto e uma prancheta com a lista da turma; a vista de cima das vans com os bancos à mostra',
    'salao-do-churrasco': 'Salão de festas com mesas quadradas de seis lugares, cadeiras empilhadas num canto, bandeirinhas e a churrasqueira ao fundo; a vista de cima das mesas',
    'palco-da-banda': 'Pátio da escola com o palco da banda sendo montado com placas quadradas iguais no chão, caixas de som, um rolo de fita de LED e a bateria encostada; a vista de cima das placas',
    'horta-comunitaria': 'Horta comunitária do bairro com canteiros de terra divididos em quadradinhos por barbante, estacas de madeira, um rolo de tela de cerca e um regador; a vista de cima de um canteiro em malha',
}

AULAS = {
 # ───────────── Aula 29 · guardar com sobra (jogo: aula_con_guardar, com previsão e "Por quê?")
 29: dict(
  objetivo='Decidir quantos grupos guardam todas as peças fazendo grupos cheios e olhando a sobra, e explicar por que uma sobra, mesmo pequena, pede mais um grupo.',
  rever=('No vídeo: o quociente conta só os grupos cheios, e a sobra também precisa de lugar.',
         'No vídeo: encha os grupos até não caber mais nenhum cheio. Depois, olhe o que sobrou.'),
  clipes=[
   C('A sobra também viaja', [H, B, Zp], 'estacionamento-da-excursao', {B: 'debinha-inventor-escola'},
     ['van', 'prancheta', 'bolinha-de-pessoa', 'quadro-de-investigacao', 'numeral-grande'],
     'as cinco vans vistas de cima, quatro cheias e uma com seis pessoas, enquanto quem assiste dá os dois exemplos em voz alta', [
    F('w', 'A Debinha ajuda a organizar a excursão do sexto ano: são trinta e oito pessoas, e cada van leva oito.', 'conjunto', 'Estacionamento da escola; Debinha de uniforme com a prancheta da lista, diante das vans enfileiradas. Helena à esquerda.', 'h:apresentar/curiosa b:repouso', 'vans', 'situar', 'aparecer', 'cena'),
    F('c', 'Quantas vans a escola precisa contratar?', 'conjunto', 'Nada se mexe; a área Hipótese do quadro de investigação, ao lado da prancheta, pulsa.', 'h:escuta/curiosa b:pensar', 'tudo', 'levantar uma hipótese', 'lugar-vazio', 'hipotese', pausa=3),
    F('n', 'Encha as vans de oito em oito: quatro vans levam trinta e duas pessoas, e a quinta já passaria do total. Sobram seis pessoas na calçada.', 'superior', 'Vista de cima: as vans se enchem uma de cada vez com oito bolinhas; depois de quatro, seis bolinhas ficam fora, na calçada.', '', 'vans cheias', 'testar', 'separar-juntar', 'vans'),
    F('n', 'Dá para escrever isso numa linha: trinta e oito é igual a quatro vezes oito, mais seis. O trinta e oito é o total, o oito é o tamanho do grupo, o quatro conta os grupos cheios e o seis é a sobra.', 'detalhe', 'Aparece 38 = 4 × 8 + 6, e cada número ganha o rótulo: total, grupos cheios, tamanho do grupo, sobra.', '', 'vans', 'notação com significado', 'aparecer', 'notacao'),
    F('c', 'E as seis pessoas que sobraram ficam na escola?', 'detalhe', 'Nada se mexe; as seis bolinhas da calçada pulsam.', '', 'tudo', 'prever', 'lugar-vazio', 'sobra', pausa=3),
    F('p', 'Claro que não: elas pedem mais uma van, mesmo que vá com lugar vazio. São cinco vans. O quociente conta só os grupos cheios, e a sobra também precisa de lugar.', 'superior', 'Uma quinta van chega; as seis bolinhas entram nela, com dois bancos vazios.', '', 'vans cheias', 'nomear a ideia', 'mover', 'quinta-van'),
    Z('Então é só arredondar sempre para cima?', 'medio', 'O Zappy aparece em cima de uma van estacionada, longe da quinta van, e fala; nada mais se mexe.', 'h:escuta/curiosa b:repouso', 'vans', 'propor a regra geral demais'),
    F('t', 'Nem sempre, Zappy: a pergunta manda. Se alguém perguntasse quantas vans saem lotadas, a resposta seria quatro: a mesma conta, com outra pergunta, dá outra resposta.', 'medio', 'Helena de volta; atrás dela, quatro vans com o selo “lotada” e a quinta sem selo.', 'h:apresentar/atencao', 'vans', 'o limite da ideia', 'troca-estado', 'cena'),
    F('u', 'Pense em uma situação em que a sobra pede mais um grupo e outra em que ela fica de fora.', 'superior', 'Volta à vista de cima das cinco vans, parada.', 'h:escuta/atencao b:repouso', 'tudo', 'passar a vez', 'contorno', 'vans', pausa=3),
    X('u', 'Para levar todo mundo, até uma pessoa pede outra van.'),
   ]),
   C('De seis em seis ou pela tabuada', [H, D, B], 'salao-do-churrasco', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['mesa-de-seis-lugares', 'reta-numerada', 'tabuada', 'bolinha-de-pessoa', 'cartao-do-plano', 'caixas-do-jogo', 'peca-do-jogo'],
     'as 26 peças num montinho e as caixas vazias do jogo, com o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'No churrasco de fim de ano da turma, vieram cinquenta e três pessoas, e cada mesa tem seis lugares. O Dedé e a Debinha arrumam as mesas.', 'conjunto', 'Salão de festas; Dedé e Debinha carregando cadeiras, com as mesas quadradas ao fundo. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'salão', 'situar', 'aparecer', 'cena'),
    F('e', 'A Debinha foi enchendo de seis em seis numa reta: seis, doze, dezoito, e assim por diante, até que mais uma mesa cheia passaria de cinquenta e três.', 'comparacao', 'Na metade esquerda, uma reta numerada com pulos de seis em seis acendendo um de cada vez; o nono pulo, tracejado, passa do 53 e some.', '', 'salão', 'mostrar a estratégia 1', 'trajeto', 'reta-da-debinha'),
    F('e', 'O Dedé foi pela tabuada: seis vezes nove dá cinquenta e quatro, passa; seis vezes oito dá quarenta e oito, cabe.', 'comparacao', 'Na metade direita, na mesma altura, duas linhas da tabuada: 6 × 9 = 54, riscada, e 6 × 8 = 48, com contorno.', '', 'reta da Debinha', 'mostrar a estratégia 2', 'aparecer', 'tabuada-do-dede'),
    F('c', 'Os dois acharam oito mesas cheias. O que cada estratégia mostra melhor?', 'comparacao', 'As duas metades paradas.', '', 'tudo', 'comparar estratégias', alvo='duas-estrategias', pausa=3, ancora='O que cada estratégia mostra melhor?'),
    F('p', 'A reta da Debinha mostra cada mesa enchendo; a tabuada do Dedé chega mais rápido quando o número é grande. Nas duas, o caminho é o mesmo: encha os grupos até não caber mais nenhum cheio. Depois, olhe o que sobrou.', 'comparacao', 'Embaixo da reta, o rótulo “Cada mesa”; embaixo da tabuada, “Mais rápido”; nas duas metades, cinco bolinhas soltas acendem.', '', 'as duas estratégias', 'nomear a ideia', 'comparar', 'duas-estrategias'),
    F('n', 'Sobraram cinco pessoas. E repare: cinco são pessoas, e não mesas. Elas pedem só uma mesa a mais.', 'detalhe', 'As cinco bolinhas soltas vão para uma nona mesa, com um lugar vazio.', '', 'mesas cheias', 'interpretar a sobra', 'mover', 'nona-mesa'),
    F('u', 'Agora é a sua vez. O plano tem três passos: encher caixas, ver a sobra e contar as caixas.', 'medio', 'Fusão para o palco do jogo da aula 29; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Encher caixas”, “Ver a sobra”, “Contar caixas”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'São vinte e seis peças, e cabem cinco em cada caixa.', 'conjunto', 'Visual do jogo: as 26 peças num montinho e as caixas vazias ao lado, aparecendo quando nomeadas.', 'h:apontar-d/atencao', 'caixas vazias', 'apresentar o caso', 'aparecer', 'caixas-do-jogo'),
    F('c', 'Antes de guardar, aposte: cinco caixas bastam, ou precisa de mais?', 'conjunto', 'Nenhuma peça entra nas caixas.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'caixas-do-jogo', pausa=3),
    X('u', 'Guarde todas as peças e confira sua previsão.'),
   ]),
  ]),

 # ───────────── Aula 30 · a unidade de massa (jogo: aula_con_unidade, com previsão e "Por quê?")
 30: dict(
  objetivo='Pôr as duas medidas na mesma unidade antes de subtrair, achar quanto ainda cabe até um limite completando até ele e conferir o resultado somando.',
  rever=('No vídeo: só dá para subtrair quando as duas medidas estão na mesma unidade.',
         'No vídeo: complete até o limite e confira somando.'),
  clipes=[
   C('Quilos e gramas na mesma conta', [H, D, B], 'quarto-da-debinha-inventor', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['mochila-de-acampamento', 'balanca-de-mao', 'etiqueta-de-limite', 'barra-em-escala', 'numeral-grande', 'quadro-de-investigacao'],
     'a barra de cinco mil gramas com o trecho de oitocentos aceso, enquanto quem assiste explica quantos gramas tem um quilo', [
    F('w', 'A Debinha está arrumando a mochila do acampamento da escola. O limite é de cinco quilos, e a balança de mão já marca quatro mil e duzentos gramas.', 'conjunto', 'Quarto da Debinha; ela segura a mochila pendurada numa balança de mão com o visor 4200 g; na mochila, a etiqueta “máximo 5 kg”; Dedé sentado na cama. Helena à esquerda.', 'h:apresentar/curiosa b:repouso d:sentado', 'mochila', 'situar', 'aparecer', 'cena'),
    V('d', 'Quatro mil e duzentos já passou muito de cinco, não cabe mais nada!', 'conjunto', 'Dedé fala da cama, rindo; um balão de pensamento sobre ele com 4200 > 5; nada mais se mexe.', 'b:repouso', 'mochila', 'apostar, brincando', 'aparecer'),
    F('c', 'Cabe mais alguma coisa? Mais ou menos que um quilo?', 'conjunto', 'Nada se mexe; a área Hipótese do quadro de investigação pulsa.', 'h:escuta/curiosa d:repouso b:pensar', 'tudo', 'levantar uma hipótese', 'lugar-vazio', 'hipotese', pausa=3, ancora='Mais ou menos que um quilo?'),
    F('n', 'O cinco conta quilos, e o quatro mil e duzentos conta gramas. É como comparar cinco notas com quatro mil e duzentas moedas sem saber quanto vale cada uma.', 'detalhe', 'O 5 ganha o rótulo “kg” e o 4200, o rótulo “g”; os dois rótulos piscam.', '', 'números', 'mostrar as unidades', 'contorno', 'unidades'),
    F('n', 'O quilo, que se escreve com as letras k e g, quer dizer mil gramas. Então o limite é de cinco mil gramas.', 'detalhe', 'Aparece 1 kg = 1000 g e, embaixo, 5 kg = 5000 g; o “k” de “kg” ganha o rótulo “mil”.', '', 'mochila', 'notação com significado', 'aparecer', 'notacao'),
    F('n', 'Agora, sim, as duas medidas falam a mesma língua: de quatro mil e duzentos até cinco mil faltam oitocentos gramas.', 'detalhe', 'Uma barra em escala fixa de 0 a 5000 g; o trecho até 4200 fica cinza e o trecho até 5000 acende com 800.', '', 'barra cinza', 'contar junto', 'barra', 'barra'),
    F('p', 'Cabem oitocentos gramas, menos que um quilo, e mais que nada. Só dá para subtrair quando as duas medidas estão na mesma unidade.', 'medio', 'Helena de volta; o balão do Dedé some e ele faz cara de descoberta.', 'h:apresentar/satisfeita d:surpresa b:comemorar', 'barra', 'nomear a ideia', 'troca-estado', 'cena'),
    F('u', 'Quantos gramas tem um quilo? Por que o Dedé precisava converter primeiro?', 'detalhe', 'A barra parada, com o trecho de 800 aceso.', 'h:escuta/atencao', 'tudo', 'passar a vez', alvo='barra', pausa=3),
    X('u', 'Um quilo vale mil gramas. Agora dá para comparar.'),
   ]),
   C('Tirar ou completar', [H, D, B], 'quarto-do-dede-inventor', {D: 'dede-inventor', B: 'debinha-inventor'},
     ['mala-de-mao', 'balanca-digital', 'folha-de-contas', 'reta-numerada', 'cartao-do-plano', 'caixa-do-jogo', 'balanca-de-ponteiro'],
     'a caixa do jogo na balança de ponteiro, com o ponteiro antes da linha vermelha e o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'Na viagem da família do Dedé, cada mala de mão pode ter até dois quilos de lembranças, e a dele já tem mil trezentos e sessenta gramas.', 'conjunto', 'Quarto do Dedé; a mala de mão aberta sobre a balança digital com o visor 1360 g; Debinha ao lado com uma folha. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'mala', 'situar', 'aparecer', 'cena'),
    F('e', 'Os dois passaram o limite para dois mil gramas. Depois, a Debinha armou a conta de menos: dois mil menos mil trezentos e sessenta, com trocas em várias casas.', 'comparacao', 'Na metade esquerda, a conta armada 2000 − 1360 da Debinha, com as trocas marcadas em cima dos zeros.', '', 'mala', 'mostrar a estratégia 1', 'aparecer', 'conta-da-debinha'),
    F('e', 'O Dedé completou até o limite em dois saltos: de mil trezentos e sessenta até mil e quatrocentos são quarenta, e de lá até dois mil, mais seiscentos.', 'comparacao', 'Na metade direita, na mesma altura, uma reta de 1360 a 2000 com dois saltos: +40 e +600.', '', 'conta da Debinha', 'mostrar a estratégia 2', 'trajeto', 'reta-do-dede'),
    F('c', 'Os dois chegaram a seiscentos e quarenta gramas. Qual caminho é mais seguro para fazer de cabeça?', 'comparacao', 'As duas metades paradas, com 640 nas duas.', '', 'tudo', 'comparar estratégias', alvo='duas-estrategias', pausa=3, ancora='Qual caminho é mais seguro para fazer de cabeça?'),
    F('p', 'Completar evita as trocas em cadeia por cima dos zeros, e a conta armada funciona em qualquer caso. As duas servem, desde que as medidas estejam em gramas.', 'comparacao', 'Embaixo da conta, o rótulo “Funciona sempre”; embaixo da reta, “Sem trocas”.', '', 'as duas estratégias', 'comparar estratégias', 'comparar', 'duas-estrategias'),
    F('n', 'Para ter certeza, complete até o limite e confira somando: mil trezentos e sessenta mais seiscentos e quarenta dá dois mil.', 'detalhe', 'Aparece 1360 + 640 = 2000, e a mala na balança chega exatamente ao limite.', '', 'reta', 'conferir', 'aparecer', 'conferencia'),
    F('u', 'Agora é a sua vez. O plano tem três passos: tudo em gramas, completar até o limite e ver quanto falta.', 'medio', 'Fusão para o palco do jogo da aula 30; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Tudo em gramas”, “Completar até o limite”, “Quanto falta”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'A caixa aguenta oito quilos e já tem sete mil trezentos e cinquenta gramas.', 'conjunto', 'Visual do jogo: a caixa na balança de ponteiro, com o ponteiro antes da linha vermelha.', 'h:apontar-d/atencao', 'balança', 'apresentar o caso', 'aparecer', 'balanca-do-jogo'),
    F('c', 'Antes de pôr qualquer peso, aposte: ainda cabe mais ou menos que meio quilo?', 'conjunto', 'O ponteiro não se mexe.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'balanca-do-jogo', pausa=3),
    X('u', 'Compare os pesos na mesma unidade.'),
   ]),
  ]),

 # ───────────── Aula 31 · o tempo além de um marco (jogo: aula_con_tempo, com previsão e "Por quê?")
 31: dict(
  objetivo='Achar quanto de um intervalo passa de uma hora marcada cortando o tempo no marco: primeiro quanto falta até ele, depois o que sobra do total.',
  rever=('No vídeo: o marco corta o intervalo em dois pedaços, o de antes e o de depois.',
         'No vídeo: primeiro, quanto falta para o marco. Depois, tire esse pedaço do total.'),
  clipes=[
   C('O marco corta o intervalo', [H, D, Zp], 'quarto-do-dede-inventor', {D: 'dede-inventor'},
     ['notebook', 'relogio-digital', 'linha-do-tempo', 'bandeirinha-do-marco', 'numeral-grande', 'quadro-de-investigacao'],
     'a linha do tempo da live cortada nas oito horas, com os dois pedaços de vinte e de cinquenta, enquanto quem assiste mostra o marco com as mãos', [
    F('w', 'O Dedé vai fazer uma live do jogo dele: começa às sete e quarenta da noite e dura setenta minutos. Só que, às oito em ponto, a família senta para jantar.', 'conjunto', 'Quarto do Dedé; ele ajeita o headset diante do notebook, com o botão “Ao vivo” na tela; no relógio digital da parede, 19:40. Helena à esquerda.', 'h:apresentar/curiosa d:sentado', 'notebook', 'situar', 'aparecer', 'cena'),
    F('c', 'A live passa das oito por mais ou menos de meia hora?', 'conjunto', 'Nada se mexe; a área Hipótese do quadro de investigação pulsa.', 'h:escuta/curiosa d:pensar', 'tudo', 'levantar uma hipótese', 'lugar-vazio', 'hipotese', pausa=3),
    F('n', 'Desenhe a live como uma linha do tempo, das sete e quarenta até o fim, e finque uma bandeirinha nas oito horas.', 'detalhe', 'Uma linha do tempo horizontal começando em 19h40, com uma bandeirinha vermelha em 20h; o fim da linha ainda sem rótulo.', '', 'notebook', 'representar', 'aparecer', 'linha-do-tempo'),
    Z('Para que a bandeirinha, se a live nem para às oito?', 'medio', 'O Zappy aparece no canto do quarto, longe da linha do tempo, e fala; nada mais se mexe.', 'h:escuta/curiosa d:sentado', 'linha do tempo', 'fazer a pergunta de quem assiste'),
    F('n', 'Boa pergunta, Zappy! O marco corta o intervalo em dois pedaços, o de antes e o de depois. Antes das oito, a live tem vinte minutos, de sete e quarenta até a hora cheia.', 'detalhe', 'O trecho de 19h40 até 20h acende com 20 min em cima.', '', 'trecho seguinte', 'cortar no marco', 'trajeto', 'pedaco-antes'),
    F('n', 'Os dois pedaços juntos dão a live inteira: setenta é igual a vinte mais o pedaço de depois. Então, depois das oito, sobram cinquenta minutos.', 'detalhe', 'Aparece 70 = 20 + ?; o trecho depois da bandeirinha acende e o ponto de interrogação vira 50.', '', 'pedaço de antes', 'notação com significado', 'trajeto', 'pedaco-depois'),
    F('p', 'Cinquenta minutos é bem mais que meia hora: o jantar vai esperar, ou a live vai ter de mudar de horário.', 'medio', 'Helena de volta; o Dedé faz uma careta e olha o relógio.', 'h:apresentar/satisfeita d:surpresa', 'linha', 'conferir a hipótese', 'nenhum', 'cena'),
    F('u', 'Com as mãos, mostre onde fica o marco na linha e qual pedaço passa das oito.', 'detalhe', 'A linha do tempo parada, com a bandeirinha e os dois pedaços, 20 e 50.', 'h:escuta/atencao', 'tudo', 'passar a vez', 'contorno', 'linha-do-tempo', pausa=3),
    X('u', 'Do marco até o fim, são cinquenta minutos.'),
   ]),
   C('Pelo fim ou pelo total', [H, D, B], 'sala-de-aula-fundamental', {D: 'dede-inventor-escola', B: 'debinha-inventor-escola'},
     ['relogio-de-ponteiros', 'linha-do-tempo', 'bandeirinha-do-marco', 'folha-de-contas', 'balao-de-pensamento', 'cartao-do-plano', 'linha-do-tempo-do-jogo'],
     'a linha do tempo do jogo começando às 8h30, com a marca das 9h e os blocos apagados, e o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'A prova de redação começa à uma e trinta e cinco e dura oitenta minutos, e às duas toca o sinal do intervalo das outras turmas.', 'conjunto', 'Sala de aula; Dedé e Debinha de uniforme nas carteiras, com a folha de redação; o relógio de ponteiros marca 13h35. Helena à esquerda.', 'h:apresentar/curiosa d:sentado b:sentado', 'relógio', 'situar', 'aparecer', 'cena'),
    F('c', 'Quantos minutos de prova ficam depois do sinal?', 'conjunto', 'Nada se mexe.', 'h:escuta/curiosa d:pensar b:pensar', 'tudo', 'prever', alvo='relogio', pausa=3),
    F('t', 'O Dedé fez oitenta menos trinta e cinco. Mas trinta e cinco é o que o relógio marca, e não o que falta para as duas.', 'conjunto', 'Um balão de pensamento sobre o Dedé com 80 − 35 = 45; o 35 ganha contorno e um ponto de interrogação.', 'd:pensar b:repouso', 'relógio', 'mostrar um engano', 'contorno', 'balao'),
    F('n', 'Então ele corrigiu: primeiro, quanto falta para o marco. Depois, tire esse pedaço do total. Faltam vinte e cinco, e oitenta menos vinte e cinco dá cinquenta e cinco.', 'comparacao', 'Na metade esquerda, a linha do Dedé: o trecho até 14h acende com 25 min; embaixo, 80 − 25 = 55.', '', 'balão', 'mostrar a estratégia 1', 'trajeto', 'linha-do-dede'),
    F('e', 'A Debinha achou a hora do fim, duas e cinquenta e cinco, e mediu do sinal até lá: cinquenta e cinco minutos.', 'comparacao', 'Na metade direita, na mesma escala, a linha da Debinha com o fim marcado em 14h55 e o trecho de 14h até 14h55 aceso com 55 min.', '', 'linha do Dedé', 'mostrar a estratégia 2', 'trajeto', 'linha-da-debinha'),
    F('c', 'Por que os dois caminhos tinham de dar igual?', 'comparacao', 'As duas linhas paradas, uma sobre a outra, com a bandeirinha das 14h alinhada.', '', 'tudo', 'comparar estratégias', alvo='duas-linhas', pausa=3),
    F('p', 'Porque os dois olham o mesmo pedaço da linha, o que fica depois da bandeirinha: um mede esse pedaço, o outro tira do total o pedaço de antes.', 'comparacao', 'O trecho depois da bandeirinha acende ao mesmo tempo nas duas linhas.', '', 'as duas linhas', 'nomear a ideia', 'comparar', 'duas-linhas'),
    F('u', 'Agora é a sua vez. O plano tem dois passos: até as nove e o que passa das nove.', 'medio', 'Fusão para o palco do jogo da aula 31; o cartão do plano aparece à direita com duas linhas, acesas uma de cada vez: “Até as 9h”, “O que passa das 9h”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'O ensaio começa às oito e meia e dura cento e cinquenta minutos.', 'conjunto', 'Visual do jogo: a linha do tempo começando às 8h30, com a marca das 9h e os blocos apagados.', 'h:apontar-d/atencao', 'linha', 'apresentar o caso', 'aparecer', 'linha-do-jogo'),
    F('c', 'Antes de andar, aposte: o ensaio passa das nove por mais ou menos de uma hora?', 'conjunto', 'Nenhum bloco acende.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'linha-do-jogo', pausa=3),
    X('u', 'Avance até as nove e confira quanto falta.'),
   ]),
  ]),

 # ───────────── Aula 32 · o menor contorno (jogo: aula_con_retangulos, com previsão e "Por quê?")
 32: dict(
  objetivo='Listar em ordem todos os retângulos que se formam com uma quantidade de quadradinhos, saber quando a lista está completa e escolher o de menor contorno com a certeza de não ter esquecido nenhum.',
  rever=('No vídeo: liste em ordem, linha por linha, até os retângulos começarem a se repetir virados.',
         'No vídeo: só a lista completa prova que não existe escolha melhor.'),
  clipes=[
   C('Quando a lista está completa', [H, D, B], 'palco-da-banda', {D: 'dede-inventor', B: 'debinha-inventor-banda'},
     ['placa-quadrada', 'rolo-de-fita-de-led', 'tabela-de-retangulos', 'quadro-de-investigacao', 'numeral-grande'],
     'a tabela com os dois retângulos de dez placas e os contornos, enquanto quem assiste explica onde a lista para', [
    F('w', 'A Debinha organiza o palco da banda da escola com dez placas quadradas iguais, e vai passar uma fita de luz em volta. A fita é cara, então ela quer o palco com o menor contorno.', 'conjunto', 'Pátio da escola; Debinha com o crachá de organização ao lado da pilha de 10 placas e do rolo de fita de LED; Dedé carrega uma caixa de som. Helena à esquerda.', 'h:apresentar/curiosa b:repouso d:repouso', 'placas', 'situar', 'aparecer', 'cena'),
    V('d', 'Minha aposta: uma passarela comprida, com uma placa só de largura.', 'medio', 'Dedé fala, abrindo os braços na direção do pátio; nada mais se mexe.', 'b:repouso', 'placas', 'apostar numa hipótese', 'nenhum', tom='[confident, clear, unhurried voice]'),
    F('t', 'Assim, as dez placas ficariam numa fila só.', 'superior', 'Vista de cima: as 10 placas numa fila só, comprida; a área Hipótese do quadro de investigação mostra “a passarela?”.', '', 'placas', 'registrar a hipótese', 'mover', 'passarela'),
    F('c', 'E você, que formato aposta?', 'superior', 'Nada se mexe.', 'h:escuta/curiosa', 'tudo', 'levantar uma hipótese', alvo='hipotese', pausa=3),
    F('n', 'Para testar, a Debinha fez uma lista em ordem pelo número de linhas: uma linha de dez, duas de cinco.', 'superior', 'Os dois retângulos aparecem um de cada vez, na mesma escala, e cada um entra numa linha da tabela: 1 × 10, 2 × 5.', '', 'tabela', 'listar', 'aparecer', 'tabela'),
    F('c', 'Com três ou quatro linhas não dá, porque sobram placas. E com cinco linhas de duas?', 'superior', 'Tentativas tracejadas de 3 e 4 linhas mostram placas sobrando e somem; o retângulo de 5 linhas de 2 aparece.', '', 'tabela', 'prever', alvo='cinco-por-dois', pausa=3, ancora='E com cinco linhas de duas?'),
    F('p', 'É o dois por cinco virado. Por isso, liste em ordem, linha por linha, até os retângulos começarem a se repetir virados: aí todos já apareceram.', 'superior', 'O retângulo de 5 por 2 gira e cai em cima do de 2 por 5; a tabela ganha uma linha de fechamento.', '', 'tabela', 'nomear a ideia', 'troca-estado', 'tabela'),
    F('n', 'O contorno tem dois lados de cada tamanho, então é duas vezes a soma dos lados. A passarela tem vinte e dois, e o dois por cinco tem catorze.', 'detalhe', 'Ao lado da tabela, 2 × (1 + 10) = 22 e 2 × (2 + 5) = 14; o parêntese ganha o rótulo “os dois lados”.', '', 'retângulos', 'notação com significado', 'aparecer', 'contornos'),
    F('e', 'A passarela do Dedé teve o maior contorno. E, como a lista está completa, a Debinha sabe que não existe palco com menos fita.', 'medio', 'Helena de volta; o Dedé ri e desfaz a passarela; Debinha marca o 2 × 5 na prancheta.', 'h:apresentar/satisfeita d:surpresa b:comemorar', 'tabela', 'conferir a hipótese', 'troca-estado', 'cena'),
    F('u', 'Explique do seu jeito como a Debinha soube que a lista tinha acabado.', 'detalhe', 'A tabela parada com os dois retângulos e os contornos.', 'h:escuta/atencao', 'tudo', 'passar a vez', alvo='tabela', pausa=3),
    X('u', 'Depois disso, os lados só trocam de posição.'),
   ]),
   C('Dois testes ou a lista toda', [H, D, B], 'horta-comunitaria', {D: 'dede-inventor-horta', B: 'debinha-inventor'},
     ['canteiro-em-malha', 'rolo-de-tela', 'tabela-de-retangulos', 'folha-de-contas', 'cartao-do-plano', 'quadradinho-do-jogo'],
     'os dezesseis quadradinhos do jogo soltos e a tabela só com a linha de 1 × 16, com o cartão do plano ao lado: a aposta fica com quem assiste', [
    F('w', 'Na horta do bairro, o Dedé vai cercar um canteiro retangular de trinta quadradinhos de terra, e a tela da cerca vem por metro.', 'conjunto', 'Horta comunitária; Dedé de luvas e boné ao lado do rolo de tela; Debinha com uma folha de contas. Helena à esquerda.', 'h:apresentar/curiosa d:repouso b:repouso', 'horta', 'situar', 'aparecer', 'cena'),
    F('e', 'O Dedé testou dois canteiros: um de dois por quinze, com contorno trinta e quatro, e o cinco por seis, com vinte e dois. Escolheu o cinco por seis.', 'comparacao', 'Na metade esquerda, os dois canteiros do Dedé desenhados na malha, com os contornos 34 e 22.', '', 'horta', 'mostrar a estratégia 1', 'aparecer', 'testes-do-dede'),
    F('e', 'A Debinha fez a lista toda, em ordem: um por trinta, dois por quinze, três por dez e cinco por seis.', 'comparacao', 'Na metade direita, na mesma altura, a tabela da Debinha com quatro linhas e os contornos 62, 34, 26 e 22.', '', 'testes do Dedé', 'mostrar a estratégia 2', 'aparecer', 'lista-da-debinha'),
    F('c', 'Os dois escolheram o mesmo canteiro. Quem pode afirmar que não existe um canteiro com menos cerca?', 'comparacao', 'As duas metades paradas.', '', 'tudo', 'comparar estratégias', alvo='duas-estrategias', pausa=3, ancora='Quem pode afirmar que não existe um canteiro com menos cerca?'),
    F('r', 'Só a Debinha. O Dedé acertou, mas dois testes não bastam: algum canteiro fora da conta podia ser melhor. Só a lista completa prova que não existe escolha melhor.', 'comparacao', 'Embaixo dos testes, o rótulo “Dois testes”; embaixo da lista, “Todos os casos”, com contorno.', '', 'as duas estratégias', 'nomear a ideia', 'comparar', 'duas-estrategias'),
    F('t', 'Nas duas listas da aula, o retângulo mais parecido com um quadrado teve o menor contorno. É uma boa hipótese para prever, mas, num caso novo, quem prova é a lista.', 'medio', 'Helena de volta; ao lado dela, as duas tabelas da aula, com a última linha de cada uma acesa.', 'h:apresentar/atencao', 'tabelas', 'o limite da hipótese', 'contorno', 'cena'),
    F('u', 'Agora é a sua vez. O plano tem três passos: listar todos, medir o contorno e escolher o menor.', 'medio', 'Fusão para o palco do jogo da aula 32; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Listar todos”, “Medir o contorno”, “Escolher o menor”.', 'h:apresentar/curiosa', 'palco', 'ponte', 'troca-estado', 'palco-do-jogo', transicao='fusao'),
    F('e', 'São dezesseis quadradinhos, e o um por dezesseis já está na lista.', 'conjunto', 'Visual do jogo: os dezesseis quadradinhos soltos e a tabela só com a linha de 1 × 16, sem o contorno.', 'h:apontar-d/atencao', 'tabela', 'apresentar o caso', 'aparecer', 'quadradinhos-do-jogo'),
    F('c', 'Antes de testar, aposte: esse retângulo mais comprido tem o menor contorno?', 'conjunto', 'Nenhum quadradinho se mexe.', 'h:escuta/curiosa', 'tudo', 'passar a vez', 'lugar-vazio', 'quadradinhos-do-jogo', pausa=3),
    X('u', 'Guarde os retângulos e compare os contornos.'),
   ]),
  ]),
}
