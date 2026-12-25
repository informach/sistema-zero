const data = [
  [
    'Há 6 pares de meias na caixa. Quantas meias há ao todo?',
    [12, 6, 8],
    null,
    ['Marque um par. Já são 2 meias.', 'Continue de 2 em 2, um par de cada vez, até o sexto par.'],
    [],
    [],
  ],
  [
    'Debinha quer contar os dedos de 4 mãos bem depressa. Qual é o melhor jeito?',
    [],
    null,
    [
      'Olhe uma mão só. Quantos dedos ela tem?',
      'Cada mão aumenta a conta em 5. Qual jeito anda de 5 em 5?',
    ],
    [
      'Contar de 2 em 2: 2, 4, 6, 8',
      'Contar de 5 em 5: 5, 10, 15, 20',
      'Contar as mãos: 1, 2, 3, 4',
    ],
    [],
  ],
  [
    'Uma estante tem 3 prateleiras. Em cada uma há 10 livros. Quantos livros há ao todo?',
    [13, 30, 10, 20],
    null,
    [
      'Marque a primeira prateleira. Já são 10 livros.',
      'Cada prateleira aumenta a conta em 10. Ainda faltam 2.',
    ],
    [],
    [],
  ],
  [
    'Dedé quer contar as cadeiras da sala sem se perder. O que ele deve fazer?',
    [],
    null,
    [
      'Marque as fileiras no desenho. Dá para ver quais já foram contadas?',
      'Procure o jeito que diz por onde começar e para onde ir depois.',
    ],
    [
      'Começar pelas cadeiras mais perto',
      'Contar bem rápido',
      'Contar uma fileira de cada vez, na ordem',
    ],
    [],
  ],
  [
    'Na garagem há 4 triciclos e 3 bicicletas. Quantas rodas há ao todo?',
    [21, 18, 7, 14, 12],
    null,
    [
      'Conte primeiro só os triciclos, de 3 em 3.',
      'Os triciclos têm 12 rodas. Agora continue com as bicicletas, de 2 em 2.',
    ],
    [],
    [],
  ],
  [
    'Debinha contou as pernas de 4 cachorros e achou 16. Como ela pode conferir?',
    [],
    null,
    [
      'Olhe um cachorro só. Quantas pernas ele tem?',
      'Cada cachorro aumenta a conta em 4. Qual jeito anda de 4 em 4?',
    ],
    [
      'Contar de 4 em 4: 4, 8, 12, 16',
      'Contar os cachorros: 1, 2, 3, 4',
      'Contar de 2 em 2: 2, 4, 6, 8',
    ],
    [],
  ],
  [
    'Há 8 crianças em fila. Entre duas crianças vizinhas há um espaço. Quantos espaços há na fila?',
    [7, 8, 9, 6],
    null,
    [
      'Com 2 crianças há 1 espaço. E com 3 crianças?',
      'Toque nos espaços do desenho. Não conte as pontas da fila.',
    ],
    [],
    [],
  ],
  [
    'Há 2 dúzias de ovos na mesa. Quantos ovos são?',
    [],
    null,
    ['Uma dúzia são 12. Marque a primeira caixa.', 'Agora junte os 12 da outra caixa: 12 + 12.'],
    ['12', '24', '20', '14'],
    [],
  ],
  [
    'Há 7 bicicletas. Cada uma tem 2 rodas. Quantas rodas há ao todo?',
    [9, 7, 12, 14],
    null,
    ['Marque uma bicicleta. Já são 2 rodas.', 'Continue de 2 em 2 até a sétima bicicleta.'],
    [],
    [],
  ],
  [
    '27 figurinhas são repartidas igualmente entre 3 crianças. Quantas figurinhas cada uma recebe?',
    [24, 8, 9, 10],
    null,
    [
      'Dê 5 para cada criança. Quantas sobram?',
      'Com 5 para cada uma vão 15. Sobram 12 para repartir entre as 3.',
    ],
    [],
    [],
  ],
  [
    'Há 3 tipos de pão e 3 recheios. Cada sanduíche leva 1 pão e 1 recheio. Quantos sanduíches diferentes dá para montar?',
    [6, 9, 3, 8],
    null,
    ['Escolha um pão. Com quantos recheios ele combina?', 'Cada pão faz 3 sanduíches. São 3 pães.'],
    [],
    [],
  ],
  [
    'Uma bandeja tinha 5 fileiras de 4 pães. As crianças comeram 3 pães. Quantos pães sobraram?',
    [17, 20, 6, 23, 13],
    null,
    [
      'Descubra primeiro quantos pães cabem na bandeja cheia.',
      'A bandeja cheia tinha 20 pães. Agora tire os 3 que foram comidos.',
    ],
    [],
    [],
  ],
  [
    '40 botões são repartidos igualmente em 8 saquinhos. Quantos botões vão em cada um?',
    [5, 32, 4, 6],
    null,
    [
      'Ponha 1 botão em cada saquinho. Quantos sobram?',
      'A cada vez saem 8 botões. Quantas vezes 8 cabe em 40?',
    ],
    [],
    [],
  ],
  [
    'Um convite usa 1 cor e 1 desenho. Há 4 cores e 2 desenhos. Quantos convites diferentes dá para fazer?',
    [6, 4, 8, 7],
    null,
    ['Escolha uma cor. Com quantos desenhos ela combina?', 'Cada cor faz 2 convites. São 4 cores.'],
    [],
    [],
  ],
  [
    'Empréstimos da biblioteca: segunda 13, terça 21, quarta 16.\n\nQuantos livros foram emprestados na terça?',
    [13, 16, 50, 21],
    null,
    [
      'A pergunta quer um dia só. Ache o nome dele na tabela.',
      'Leia o número que está na linha da terça.',
    ],
    [],
    [],
  ],
  [
    'Votos no bicho preferido: gato 12, cão 17, peixe 5. Cada criança votou uma vez.\n\nQuantas crianças votaram?',
    [34, 29, 24, 17],
    null,
    [
      'Cada voto é de uma criança. Quais linhas entram na conta?',
      'Entram as três linhas. Some 12 e 17. Depois junte 5.',
    ],
    [],
    [],
  ],
  [
    'Frutas da cesta: 15 maçãs e algumas peras. São 37 frutas ao todo.\n\nQuantas peras há?',
    [52, 37, 22, 23],
    null,
    ['Os 37 são maçãs e peras juntas. Quais você já conhece?', 'Tire as 15 maçãs do total de 37.'],
    [],
    [],
  ],
  [
    'Copos servidos na festa: suco 8, água 14, leite 6.\n\nQuantos copos de água foram servidos?',
    [14, 8, 6, 28],
    null,
    [
      'A pergunta quer uma bebida só. Ache o nome dela na tabela.',
      'Leia o número que está na linha da água.',
    ],
    [],
    [],
  ],
  [
    'Folhas usadas na oficina: 23 de manhã e 18 à tarde.\n\nQuantas folhas foram usadas no dia todo?',
    [31, 41, 5, 23],
    null,
    [
      'O dia todo tem manhã e tarde. Quais números entram na conta?',
      'Some 23 e 18. As unidades dão 11: escreva 1 e junte 1 dezena.',
    ],
    [],
    [],
  ],
  [
    'Ingressos vendidos: 26 no sábado e 60 nos dois dias juntos.\n\nQuantos foram vendidos no domingo?',
    [86, 44, 34, 60],
    null,
    [
      'Os 60 são sábado e domingo juntos. Qual dia você já conhece?',
      'Tire os 26 do sábado dos 60.',
    ],
    [],
    [],
  ],
  [
    'Separe as fichas em grupos do mesmo tamanho. Quantos grupos completos você fez? Confira o total contando grupos e sobras.',
    [],
    null,
    [
      'Monte o primeiro grupo de 4. Quantas fichas ainda sobram?',
      'Continue até sobrarem menos de 4 fichas. Conte só os grupos cheios.',
    ],
    [],
    [],
  ],
  [
    'Reparta as fichas igualmente entre as pessoas indicadas. Quantas fichas inteiras cada pessoa recebe? Se sobrarem fichas, deixe-as separadas e confira o total.',
    [],
    null,
    [
      'Dê 1 ficha para cada pessoa. Saem 4 de cada vez.',
      'Continue até sobrarem menos de 4 fichas. Quantas cada pessoa tem?',
    ],
    [],
    [],
  ],
  [
    'Cada caixa recebe a quantidade indicada. Monte as caixas. Quantas ficam completas? As fichas que sobram não completam outra caixa.',
    [],
    null,
    [
      'Encha a primeira caixa com 4 fichas. Quantas ainda sobram?',
      'Continue até não dar para encher outra caixa. Conte só as cheias.',
    ],
    [],
    [],
  ],
  [
    'Escolha onde começar e faça pulos iguais na reta. Em qual número você chega?',
    [],
    null,
    [
      'Saia do 2 e dê o primeiro salto: 2 mais 3.',
      'O primeiro salto chega no 5. Ainda faltam 3 saltos de 3.',
    ],
    [],
    [],
  ],
  [
    'Reparta as fichas em grupos iguais. Quantas fichas sobram fora dos grupos completos?',
    [],
    null,
    ['Monte grupos de 4 até não dar mais.', '4 grupos usam 16 fichas. Quantas ficaram de fora?'],
    [],
    [],
  ],
  [
    'Vamos medir o comprimento de uma sala. Escolha a unidade mais prática entre as opções. A pergunta é sobre comprimento, e não sobre massa ou capacidade.',
    [],
    null,
    [
      'Olhe os três instrumentos. Um mede líquido, um mede distância e um mede peso.',
      'O comprimento da sala vai de uma parede até a outra. É uma distância.',
    ],
    [],
    [],
  ],
  [
    'A balança informa a massa em gramas. Troque a unidade de leitura entre g e kg sem alterar a massa. Qual é o valor na unidade escolhida?',
    [],
    null,
    [
      '1 quilograma tem 1.000 gramas. 250 g é mais ou menos que isso?',
      '4 pacotes de 250 g fazem 1 kg. Um pacote é 1 quilograma dividido por 4.',
    ],
    [],
    [],
  ],
  [
    'Toque nos quadradinhos para montar uma figura. Cada peça vale uma unidade quadrada. Quantas peças você usou?',
    [],
    null,
    [
      'Conte uma linha de cada vez, de cima para baixo.',
      'Escreva na cabeça o total de cada linha e junte os números.',
    ],
    [],
    [],
  ],
  [
    'Gire a peça em quartos de volta no sentido da seta. Compare a marca antes e depois. Quantos quartos de volta formam o giro que você fez? Dois quartos formam meia volta.',
    [],
    null,
    [
      'Dê um quarto de volta e olhe para onde a seta aponta.',
      'Com 1 quarto de volta ela aponta para a direita. Gire mais um.',
    ],
    [],
    [],
  ],
  [
    'Olhe as colunas numeradas do mapa. Mova o ponto de partida. Em qual coluna ele está?',
    [],
    null,
    [
      'Ponha o dedo no ponto e suba em linha reta.',
      'O número no alto da linha de cima é o da coluna.',
    ],
    [],
    [],
  ],
  [
    'Cada caixa azul tem a massa indicada no controle. Monte os dois pratos. Qual prato tem maior massa na montagem atual?',
    [],
    null,
    [
      'Conte as caixas de cada prato.',
      'Todas as caixas pesam 4 kg. O prato com mais caixas pesa mais.',
    ],
    [],
    [],
  ],
  [
    'Compare a caixa A (massa p), a caixa B (massa q) e a caixa C (massa d). Qual é a mais pesada? Se duas ou mais empatarem na maior massa, escolha “empate”.',
    [],
    null,
    [
      'Leia o peso das três caixas.',
      'Ache o maior peso. Depois veja se ele aparece em duas caixas.',
    ],
    [],
    [],
  ],
  [
    'Escolha uma linha e uma coluna. Quantos livros há exatamente nessa célula? Compare o valor com as células vizinhas.',
    [],
    null,
    [
      'Ache a linha que você escolheu. Siga por ela com o dedo.',
      'Pare embaixo do número da coluna que você escolheu.',
    ],
    [],
    [],
  ],
  [
    'Um número tem 2 centenas, 6 dezenas e 2 unidades. Que número é esse?',
    [226, 10, 262, 622],
    null,
    ['2 centenas são 200. Agora ponha as dezenas.', '6 dezenas são 60. Junte 200, 60 e 2.'],
    [],
    [],
  ],
  [
    'Um número tem 4 milhares, 3 dezenas e 2 unidades. Que número é esse?',
    [432, 4032, 4320, 4302],
    null,
    [
      '4 milhares são 4.000. Quanto são 3 dezenas?',
      'Não há centenas. Ponha um zero no lugar delas.',
    ],
    [],
    [],
  ],
  [
    'Um número tem 3 dezenas de milhar, 4 milhares, 5 dezenas e 2 unidades. Que número é esse?',
    [3452, 34502, 30452, 34052, 340052],
    null,
    [
      '3 dezenas de milhar são 30.000. Junte os 4 milhares.',
      'Já são 34.000. Não há centenas. Junte 50 e 2.',
    ],
    [],
    [],
  ],
  [
    'Um número tem 2 milhares, 13 centenas e 5 unidades. Que número é esse?',
    [2135, 3305, 2305, 21305, 3350],
    null,
    ['Troque 10 centenas por 1 milhar.', 'Agora são 3 milhares, 3 centenas e 5 unidades.'],
    [],
    [],
  ],
  [
    'A balança tem 2 bolinhas de um lado e 8 do outro. Quantas bolinhas faltam no lado mais leve para equilibrar?',
    [10, 8, 6, 5],
    null,
    [
      'Ponha bolinhas no lado que tem 2 e olhe a balança.',
      'Conte de 2 até 8. Quantas bolinhas você pôs?',
    ],
    [],
    [],
  ],
  [
    'Um pacote e um peso de 35 g equilibram 80 g. Quantos gramas pesa o pacote?',
    [115, 55, 35, 45],
    null,
    ['O pacote mais 35 tem que dar 80. Teste 40 no pacote.', 'Com 40 dá 75. Quanto falta para 80?'],
    [],
    [],
  ],
  [
    '3 caixas iguais e 5 bolinhas pesam o mesmo que 26 bolinhas. Uma caixa pesa quantas bolinhas?',
    [21, 31, 7, 8, 6],
    null,
    [
      'Tire 5 bolinhas de cada lado. A balança continua reta.',
      'Sobraram 3 caixas de um lado e 21 bolinhas do outro. Reparta.',
    ],
    [],
    [],
  ],
  [
    '3 caixas iguais pesam o mesmo que 1 caixa e 10 bolinhas. Uma caixa pesa quantas bolinhas?',
    [10, 3, 30, 4, 5],
    null,
    [
      'Os dois lados têm caixa. Tire 1 caixa de cada lado.',
      'Sobraram 2 caixas de um lado e 10 bolinhas do outro. Reparta.',
    ],
    [],
    [],
  ],
  [
    'Uma fila de números começa no 2 e sobe de 3 em 3. Qual é o quarto número?',
    [14, 8, 11, 12],
    null,
    [
      'O 2 já é o primeiro número. Qual é o segundo?',
      'A fila começa assim: 2, 5, 8. Some 3 mais uma vez.',
    ],
    [],
    [],
  ],
  [
    'Uma fila de números começa no 5 e sobe de 4 em 4. Qual é o sexto número?',
    [29, 25, 24, 21],
    null,
    [
      'O 5 já é o primeiro. Quantos saltos faltam para chegar ao sexto?',
      'São 5 saltos de 4. Quanto dá 5 vezes 4? Depois some o 5 do começo.',
    ],
    [],
    [],
  ],
  [
    'Uma fila de números começa no 7 e sobe de 6 em 6. Qual é o décimo número?',
    [60, 67, 54, 55, 61],
    null,
    [
      'O 7 já é o primeiro. Quantos saltos faltam para chegar ao décimo?',
      'São 9 saltos de 6. Quanto dá 9 vezes 6? Depois some o 7 do começo.',
    ],
    [],
    [],
  ],
  [
    'Uma fila de números começa no 50 e desce de 4 em 4. Qual é o sexto número?',
    [26, 30, 70, 34, 24],
    null,
    [
      'O 50 já é o primeiro. O segundo é 50 menos 4.',
      'São 5 saltos de 4 para baixo. Tire 5 vezes 4 de 50.',
    ],
    [],
    [],
  ],
  [
    'Há 12 crianças em fila. Debinha é a terceira. Quantas estão na frente dela?',
    [2, 3, 9, 11],
    null,
    [
      'Ache Debinha na fila. Ela é a terceira a partir da frente.',
      'Marque só quem está entre a frente da fila e Debinha.',
    ],
    [],
    [],
  ],
  [
    'Há 14 crianças em fila. Dedé é o quinto. Quantas estão atrás dele?',
    [10, 4, 5, 9],
    null,
    [
      'Ache Dedé na fila. Ele é o quinto a partir da frente.',
      'Até Dedé são 5 crianças. As outras das 14 estão atrás.',
    ],
    [],
    [],
  ],
  [
    'Na fila, Debinha tem 6 crianças na frente e 4 atrás. Quantas crianças há na fila?',
    [10, 12, 11, 2],
    null,
    [
      'Desenhe a fila com os botões: quem está na frente e quem está atrás.',
      'Junte as 6 da frente e as 4 de trás. Depois conte Debinha.',
    ],
    [],
    [],
  ],
  [
    'Há 15 crianças em fila. Dedé é o quarto a partir da frente. Debinha é a terceira a partir do fim. Quantas crianças há entre os dois?',
    [9, 10, 7, 8],
    null,
    [
      'Ache Dedé contando a partir da frente. Ache Debinha contando a partir do fim.',
      'Tire da fila os 4 que vão até Dedé e os 3 que começam em Debinha.',
    ],
    [],
    [],
  ],
  [
    'A pintura começou às 9h e durou 25 minutos. A que horas terminou?',
    [],
    null,
    [
      'De um número do relógio até o outro passam 5 minutos.',
      'Ande de 5 em 5 a partir das 9h: 5, 10, 15… Pare no 25.',
    ],
    ['9h05', '9h25', '10h25', '9h20'],
    [],
  ],
  [
    'O filme começou às 9h40 e durou 35 minutos. A que horas terminou?',
    [],
    null,
    [
      'Primeiro ande até as 10h. Quantos minutos já passaram?',
      'Até as 10h foram 20 minutos. Ande os que faltam para 35.',
    ],
    ['9h75', '10h05', '10h15', '9h15'],
    [],
  ],
  [
    'O treino começou às 9h50 e terminou às 10h20. Quanto tempo durou?',
    [],
    null,
    [
      'Quanto falta para dar 10h, saindo das 9h50?',
      'Até as 10h são 10 minutos. Junte os minutos das 10h às 10h20.',
    ],
    ['70 minutos', '20 minutos', '1 hora e 30 minutos', '40 minutos', '30 minutos'],
    [],
  ],
  [
    'A aula de música terminou às 10h10. Ela durou 35 minutos. A que horas começou?',
    [],
    null,
    [
      'Volte primeiro das 10h10 até as 10h. Quantos minutos foram?',
      'Você já voltou 10 minutos. Volte mais 25 a partir das 10h.',
    ],
    ['10h45', '9h35', '9h45', '9h25', '10h25'],
    [],
  ],
  [
    'Uma fita começa na marca 3 da régua e termina na marca 9. Quantos centímetros ela mede?',
    [9, 7, 6, 12],
    null,
    [
      'Marque os espaços da régua que ficam embaixo da fita.',
      'Comece no espaço entre o 3 e o 4. Pare no 9.',
    ],
    [],
    [],
  ],
  [
    'Uma fita começa na marca 2 da régua e termina na marca 7. Quantos centímetros ela mede?',
    [7, 5, 6, 9],
    null,
    [
      'Marque os espaços da régua que ficam embaixo da fita.',
      'Comece no espaço entre o 2 e o 3. Pare no 7.',
    ],
    [],
    [],
  ],
  [
    'Uma fita começa na marca 7 da régua e termina em 15,5. Quantos centímetros ela mede?',
    [15.5, 9, 8.5, 22.5],
    null,
    [
      'Quantos espaços inteiros a fita cobre a partir do 7?',
      'Meio espaço vale 0,5 cm. Junte aos inteiros.',
    ],
    [],
    [],
  ],
  [
    'Uma fita de 8 cm começa na marca 5 da régua. Em que marca ela termina?',
    [8, 12, 3, 13],
    null,
    [
      'Ponha o começo da fita no 5. Ela vai para a direita.',
      'Marque 8 espaços a partir do 5. Em que marca você parou?',
    ],
    [],
    [],
  ],
  [
    'Uma fita de 12 cm foi cortada em 6 partes iguais. Quanto mede cada parte?',
    [2, 1, 3, 4],
    null,
    [
      'Comece com 1 cm em cada parte. As 6 partes cobrem a fita toda?',
      'Compare as 6 partes com a fita de 12 cm. Elas têm que terminar juntas.',
    ],
    [],
    [],
  ],
  [
    'Metade da fita de cima está pintada. A fita de baixo tem 6 partes iguais. Quantas partes você pinta para ficar igual?',
    [2, 3, 1, 4],
    null,
    [
      'Pinte uma parte. O amarelo já chegou ao meio?',
      'A metade divide as 6 partes em dois grupos iguais.',
    ],
    [],
    [],
  ],
  [
    'Uma fita de 48 cm foi cortada em 8 partes iguais. Quanto medem 3 partes juntas?',
    [18, 6, 16, 24, 11],
    null,
    [
      'Descubra primeiro quanto mede uma parte: 48 dividido por 8.',
      'Cada parte mede 6 cm. Agora junte 3 partes.',
    ],
    [],
    [],
  ],
  [
    'Uma fita foi cortada em 6 partes iguais. 3 partes juntas medem 15 cm. Quanto media a fita inteira?',
    [90, 5, 30, 18, 45],
    null,
    [
      'Descubra primeiro quanto mede uma parte. 3 partes medem 15 cm.',
      'Cada parte mede 5 cm. Agora junte as 6 partes.',
    ],
    [],
    [],
  ],
  [
    '25% é 1 de 4 partes iguais. Quanto é 25% de 40?',
    [4, 10, 20, 15],
    null,
    ['Reparta os 40 em 4 partes iguais.', 'Pense no número que, repetido 4 vezes, dá 40.'],
    [],
    [],
  ],
  [
    '50% são 2 de 4 partes iguais, ou a metade. Quanto é 50% de 60?',
    [15, 50, 30, 45],
    null,
    [
      'Reparta os 60 em 4 partes iguais. Quanto há em cada uma?',
      'Cada parte tem 15. 50% são 2 partes.',
    ],
    [],
    [],
  ],
  [
    '75% são 3 de 4 partes iguais. Quanto é 75% de 80?',
    [20, 40, 75, 80, 60],
    null,
    [
      'Reparta os 80 em 4 partes iguais. Quanto há em cada uma?',
      'Cada parte tem 20. 75% são 3 partes.',
    ],
    [],
    [],
  ],
  [
    '10% é 1 de 10 partes iguais. Quanto é 10% de 70?',
    [10, 7, 60, 35, 14],
    null,
    ['Reparta os 70 em 10 partes iguais.', 'Pense no número que, repetido 10 vezes, dá 70.'],
    [],
    [],
  ],
  [
    'Para cada 2 peças claras há 6 escuras. Com 4 peças claras, quantas são as escuras?',
    [6, 8, 12, 10],
    null,
    [
      'Ponha mais um modelo igual. Quantas claras há agora?',
      'As claras dobraram. As escuras também dobram.',
    ],
    [],
    [],
  ],
  [
    'Para cada 3 peças claras há 5 escuras. Com 9 peças claras, quantas são as escuras?',
    [11, 15, 10, 5],
    null,
    [
      'Ponha modelos iguais até ter 9 peças claras. Quantos modelos são?',
      'São 3 modelos. Cada um tem 5 escuras.',
    ],
    [],
    [],
  ],
  [
    'O mosaico fica igual dos dois lados do espelho. O lado direito já começou a ser pintado. Quantos quadradinhos faltam pintar?',
    [7, 2, 5, 9, 6],
    null,
    [
      'Quantos quadradinhos estão pintados do lado esquerdo?',
      'Procure no lado direito os que já têm par.',
    ],
    [],
    [],
  ],
  [
    'Para cada 4 peças claras há 3 escuras. Com 15 peças escuras, quantas são as claras?',
    [16, 60, 12, 24, 20],
    null,
    [
      'Cada modelo tem 3 escuras. Quantos modelos dão 15 escuras?',
      'São 5 modelos. Cada um tem 4 claras.',
    ],
    [],
    [],
  ],
  [
    'Um cartão mede 5 cm de largura e 2 cm de altura. Quanto mede o contorno?',
    [14, 7, 10, 12],
    null,
    [
      'Toque nos lados, um por um, até dar a volta.',
      'São 2 lados de 5 cm e 2 lados de 2 cm. Junte os quatro.',
    ],
    [],
    [],
  ],
  [
    'Um cartão quadrado tem 3 cm em cada lado. Quanto mede o contorno?',
    [9, 12, 6, 3],
    null,
    ['Toque nos lados, um por um, até dar a volta.', 'São 4 lados de 3 cm. Junte os quatro.'],
    [],
    [],
  ],
  [
    'Um cartão mede 5 cm por 3 cm. Quanto mede o contorno?',
    [16, 8, 15, 13, 11],
    null,
    [
      'O cartão tem 2 lados de 5 cm e 2 lados de 3 cm.',
      'Uma largura e uma altura dão 8. Faltam os outros 2 lados.',
    ],
    [],
    [],
  ],
  [
    'O contorno de um quadrado mede 20 cm. Quanto mede cada lado?',
    [4, 10, 5, 80, 16],
    null,
    ['O quadrado tem 4 lados iguais. Juntos, eles medem 20 cm.', 'Reparta 20 em 4 partes iguais.'],
    [],
    [],
  ],
  [
    'O chão tem 2 fileiras com 6 quadradinhos cada uma. Quantos quadradinhos cobrem o chão?',
    [8, 16, 12, 6],
    null,
    [
      'Pinte a primeira fileira. Já são 6 quadradinhos.',
      'A outra fileira também tem 6. Junte as duas.',
    ],
    [],
    [],
  ],
  [
    'O chão tem 3 fileiras com 5 quadradinhos cada uma. Quantos quadradinhos cobrem o chão?',
    [8, 10, 16, 15],
    null,
    [
      'Pinte uma fileira. Já são 5 quadradinhos.',
      'Cada fileira aumenta a conta em 5. São 3 fileiras.',
    ],
    [],
    [],
  ],
  [
    'O chão tem 4 fileiras com 6 quadradinhos cada uma. Um tapete cobre 5 deles. Quantos quadradinhos ficam à vista?',
    [19, 24, 29, 5],
    null,
    [
      'Descubra primeiro o chão todo: 4 fileiras de 6.',
      'O chão todo tem 24. Tire os 5 que o tapete cobre.',
    ],
    [],
    [],
  ],
  [
    'Um chão teria 5 fileiras com 5 quadradinhos, mas falta um canto de 2 fileiras com 2. Quantos quadradinhos ele tem?',
    [25, 23, 29, 21],
    null,
    [
      'Imagine o quadrado inteiro: 5 fileiras de 5.',
      'O quadrado inteiro teria 25. O canto que falta tem 4.',
    ],
    [],
    [],
  ],
  [
    'Um bloco tem 2 cubinhos de comprimento, 2 de largura e 2 de altura. Quantos cubinhos ele tem?',
    [7, 4, 6, 8],
    null,
    [
      'Separe as camadas. Quantos cubinhos há na de baixo?',
      'A camada de baixo tem 4. A de cima é igual.',
    ],
    [],
    [],
  ],
  [
    'Um bloco tem 3 cubinhos de comprimento, 2 de largura e 2 de altura. Quantos cubinhos ele tem?',
    [10, 6, 12, 7],
    null,
    [
      'Separe as camadas. Quantos cubinhos há na de baixo?',
      'A camada de baixo tem 6. A de cima é igual.',
    ],
    [],
    [],
  ],
  [
    'Um bloco tem 4 cubinhos de comprimento, 2 de largura e 3 de altura. Quantos cubinhos ele tem?',
    [9, 18, 8, 24, 16],
    null,
    [
      'Quantos cubinhos cabem na camada de baixo? São 2 fileiras de 4.',
      'Cada camada tem 8 cubinhos. Junte as 3 camadas.',
    ],
    [],
    [],
  ],
  [
    'Uma caixa mede 5 cubinhos de comprimento, 2 de largura e 2 de altura. Já há 12 cubinhos dentro. Quantos ainda cabem?',
    [20, 32, 10, 8, 9],
    null,
    [
      'Descubra primeiro quantos cubinhos cabem na caixa vazia.',
      'Na caixa cabem 20. Tire os 12 que já estão dentro.',
    ],
    [],
    [],
  ],
  [
    'Uma seta aponta para a direita. Ela dá 7 quartos de volta, no sentido do relógio. Para onde aponta no fim?',
    [],
    null,
    [
      'Com 4 quartos a seta dá a volta inteira e aponta para a direita de novo.',
      'Dos 7 quartos, tire os 4 da volta inteira. Gire só os 3 que sobram.',
    ],
    ['Para a direita', 'Para cima', 'Para baixo', 'Para a esquerda'],
    [],
  ],
  [
    'No clube, todas as crianças jogam bola ou nadam. 5 jogam bola e 4 nadam. 1 delas faz os dois. Quantas crianças há no clube?',
    [9, 10, 8, 7],
    null,
    [
      'Ache o nome que está nas duas listas.',
      'Conte cada nome uma vez só, mesmo o que está nas duas listas.',
    ],
    [],
    [],
  ],
  [
    'No clube, todas as crianças jogam bola ou nadam. 6 jogam bola e 5 nadam. 2 delas fazem os dois. Quantas crianças há no clube?',
    [9, 11, 13, 7],
    null,
    [
      'Ache os nomes que estão nas duas listas.',
      'As duas listas somam 11 nomes. 2 deles estão repetidos.',
    ],
    [],
    [],
  ],
  [
    'O clube tem 12 crianças. 7 jogam bola, 6 nadam e 3 fazem os dois. Quantas não fazem nenhum dos dois?',
    [10, 5, 9, 2, 3],
    null,
    [
      'Descubra quantas fazem alguma coisa. Quem faz os dois conta uma vez só.',
      '10 crianças fazem alguma coisa. O clube tem 12.',
    ],
    [],
    [],
  ],
  [
    'O clube tem 10 crianças. Todas jogam bola ou nadam. 7 jogam bola e 5 nadam. Quantas fazem os dois?',
    [12, 3, 2, 5, 1],
    null,
    [
      'Junte as duas listas: 7 mais 5. Passou de 10?',
      'As listas somam 12 nomes, mas há 10 crianças. Quantos nomes repetem?',
    ],
    [],
    [],
  ],
  [
    'Um adesivo usa 1 símbolo e 1 moldura. Há 2 símbolos e 6 molduras. Quantos adesivos diferentes dá para fazer?',
    [8, 12, 6, 11],
    null,
    [
      'Complete a linha do primeiro símbolo. Quantos adesivos ela tem?',
      'Cada linha tem 6 adesivos. São 2 linhas.',
    ],
    [],
    [],
  ],
  [
    'Um adesivo usa 1 cor, 1 símbolo e 1 moldura. Há 2 cores, 3 símbolos e 3 molduras. Quantos adesivos diferentes dá para fazer?',
    [18, 9, 8, 6],
    null,
    [
      'Pense só na cor azul. Quantos adesivos ela tem?',
      'A outra cor tem o mesmo número de adesivos da azul.',
    ],
    [],
    [],
  ],
  [
    'Debinha gira as duas roletas e soma os dois números. Qual soma tem mais chance de sair?',
    [6, 3, 5, 4],
    null,
    [
      'De quantos jeitos sai a soma 2? E a soma 3?',
      'São 9 jeitos de as roletas pararem. Conte quantos dão cada soma.',
    ],
    [],
    [],
  ],
  [
    'Há 5 símbolos e 4 molduras. A estrela não pode usar a moldura redonda. Quantos adesivos diferentes dá para fazer?',
    [20, 19, 9, 16, 15],
    null,
    [
      'Conte primeiro todos os pares, sem pensar na estrela.',
      'Sem a regra são 20 pares. Quantos deles não valem?',
    ],
    [],
    [],
  ],
  [
    'O robô anda uma casa por vez e não passa pelas pedras. A estrela está 5 casas para a direita e 2 para cima. Quantos passos tem o caminho mais curto?',
    [8, 7, 5, 9],
    null,
    [
      'Ande para a direita ou para cima. Se houver pedra, use a outra seta.',
      'Conte os passos para a direita e os passos para cima. Depois junte.',
    ],
    [],
    [],
  ],
  [
    'O robô está na casa B2. Ele anda 3 casas para a direita e 2 para cima. Em que casa ele para?',
    [],
    null,
    [
      'Ande primeiro para a direita. A partir de B vem a letra C.',
      'Depois de 3 casas para a direita ele está em E2. Agora suba 2.',
    ],
    ['D4', 'E3', 'D5', 'E4', 'F4'],
    [],
  ],
  [
    'O robô vai da casa C1 até a casa F4 e anda uma casa por vez. Quantos passos tem o caminho mais curto?',
    [7, 3, 6, 8, 5],
    null,
    [
      'Quantos passos há da letra C até a letra F?',
      'São 3 para a direita. Agora conte quantos faltam para subir do 1 ao 4.',
    ],
    [],
    [],
  ],
  [
    'Debinha, Dedé, Helena e Júlio estão em fila. Debinha está logo atrás de Dedé. Júlio é o último. Helena está na frente de Dedé. Quem é o segundo da fila?',
    [],
    null,
    [
      'Comece pela pista mais certa: Júlio é o último.',
      'Ponha Dedé e Debinha juntos, nessa ordem. Helena vem antes deles.',
    ],
    ['Debinha', 'Júlio', 'Dedé', 'Helena'],
    [],
  ],
  [
    'Num gráfico de colunas, as linhas vão de 2 em 2. A coluna da pipa para no meio, entre o 6 e o 8.\n\nQuantas crianças escolheram a pipa?',
    [6, 7, 8, 4],
    null,
    [
      'Vá do alto da coluna da pipa até os números da esquerda.',
      'A coluna para entre o 6 e o 8. Que número fica no meio?',
    ],
    [],
    [],
  ],
  [
    'Num gráfico de votos, a coluna da bola para no 4, a da boneca no 10 e a da pipa no 7.\n\nQuantas crianças votaram?',
    [20, 14, 22, 21],
    null,
    [
      'Leia uma coluna de cada vez, começando pela bola.',
      'A bola tem 4 votos e a boneca tem 10. Falta ler a pipa e juntar.',
    ],
    [],
    [],
  ],
  [
    'O gráfico mostra os livros lidos: 6 em março, 9 em abril e 14 em maio.\n\nQuantos livros foram lidos a mais em maio do que em março?',
    [14, 20, 5, 3, 8],
    null,
    [
      'Leia as duas colunas da pergunta: a de maio e a de março.',
      'Maio tem 14 e março tem 6. Quanto falta de 6 para 14?',
    ],
    [],
    [],
  ],
  [
    'Numa votação, 30 crianças escolheram uma cor: verde 7, azul 12, rosa 5 e as outras laranja.\n\nQuantas escolheram laranja?',
    [24, 54, 11, 6, 30],
    null,
    ['Junte as três cores que você já conhece.', 'As três cores somam 24. Quanto falta para 30?'],
    [],
    [],
  ],
  [
    'Há 2 caixas com 6 peças em cada uma. Quantas peças há ao todo?',
    [8, 6, 4, 12],
    null,
    ['Marque a primeira caixa. Já são 6 peças.', 'A outra caixa também tem 6. Junte as duas.'],
    [],
    [],
  ],
  [
    'Há 4 caixas com 5 peças em cada uma. Quantas peças há ao todo?',
    [20, 9, 15, 5],
    null,
    ['Marque uma caixa. Já são 5 peças.', 'Cada caixa aumenta a conta em 5. São 4 caixas.'],
    [],
    [],
  ],
  [
    'Dedé guardou 36 lápis em 2 caixas. A caixa grande ficou com o dobro da pequena. Quantos lápis há na caixa pequena?',
    [18, 12, 24, 9],
    null,
    [
      'Para cada lápis da pequena, quantos vão na grande?',
      'Juntas, as caixas têm 3 partes iguais. A pequena é uma delas.',
    ],
    [],
    [],
  ],
  [
    'Júlio comprou 6 caixas com 25 cadernos em cada uma e mais 14 cadernos soltos. Quantos cadernos são ao todo?',
    [164, 150, 45, 234, 136],
    null,
    [
      'Descubra primeiro quantos cadernos há nas 6 caixas.',
      '2 caixas têm 50 cadernos. 6 caixas têm 150. Agora junte os 14 soltos.',
    ],
    [],
    [],
  ],
  [
    'Some 1.227 e 2.368. Junte 10 unidades para formar 1 dezena. Quanto dá?',
    [3585, 35815, 3695, 3595],
    null,
    [
      'Comece pelas unidades: 7 + 8. Dá para trocar 10?',
      'São 15 unidades: ficam 5 e vai 1 dezena. Some as dezenas com ela.',
    ],
    [],
    [],
  ],
  [
    'Debinha comprou um suco de R$ 2,50 e um pão de R$ 1,75. Quanto ela gastou ao todo?',
    [],
    null,
    [
      'Some primeiro os centavos: 50 mais 75. Passou de 1 real?',
      'Troque 100 centavos por 1 real e junte aos reais.',
    ],
    ['R$ 3,25', 'R$ 4,25', 'R$ 3,75', 'R$ 4,75'],
    [],
  ],
  [
    'Júlio pagou com R$ 5,00 um lanche de R$ 3,65. Quanto ele recebe de troco?',
    [],
    null,
    ['Quanto falta de R$ 3,65 para chegar a R$ 4,00?', 'Junte o que falta de R$ 4,00 até R$ 5,00.'],
    ['R$ 2,65', 'R$ 1,45', 'R$ 1,35', 'R$ 2,35', 'R$ 8,65'],
    [],
  ],
  [
    'Dedé tinha 1.257 pontos. No fim do jogo ficou com 3.600. Quantos pontos ele ganhou?',
    [4857, 2457, 2443, 2343, 2353],
    null,
    [
      'Pense no que falta de 1.257 para chegar a 3.600. A conta é de menos.',
      'Troque 1 centena por 10 dezenas e 1 dezena por 10 unidades. Agora tire 1.257.',
    ],
    [],
    [],
  ],
  [
    'Faça 22 × 16 em duas partes: 22 × 10 e 22 × 6. Quanto dá?',
    [220, 352, 132, 342],
    null,
    ['Abra as duas partes. Quanto dá cada uma?', 'As partes dão 220 e 132. Junte as duas.'],
    [],
    [],
  ],
  [
    'Faça 23 × 13 em duas partes: 23 × 10 e 23 × 3. Quanto dá?',
    [230, 253, 69, 299],
    null,
    ['Abra as duas partes. Quanto dá cada uma?', 'As partes dão 230 e 69. Junte as duas.'],
    [],
    [],
  ],
  [
    'Quanto é 34 × 27? Faça em duas partes: 34 × 20 e 34 × 7.',
    [680, 578, 898, 238, 918],
    null,
    ['34 × 2 dá 68. Então 34 × 20 dá 680.', 'Agora faça 34 × 7: 210 mais 28. Junte com 680.'],
    [],
    [],
  ],
  [
    'Um ônibus leva 45 crianças. Quantas crianças cabem em 16 ônibus?',
    [61, 720, 450, 690, 270],
    null,
    [
      'Faça em duas partes: 10 ônibus e mais 6 ônibus.',
      '10 ônibus levam 450. 6 ônibus levam 270. Junte as partes.',
    ],
    [],
    [],
  ],
  [
    'São 96 ovos. Cada caixa leva 6. Quantas caixas ficam cheias?',
    [90, 15, 17, 16],
    null,
    [
      'Encha 10 caixas de uma vez. Quantos ovos sobram?',
      '10 caixas levam 60. Quantas caixas de 6 dá para encher com os 36 que sobraram?',
    ],
    [],
    [],
  ],
  [
    'São 75 crianças. Cada van leva 8. Quantas vans são necessárias para levar todas?',
    [10, 9, 8, 67],
    null,
    [
      'Encha as vans, uma por uma, até sobrarem menos de 8 crianças.',
      '9 vans levam 72 crianças. E as 3 que sobraram?',
    ],
    [],
    [],
  ],
  [
    'Quantos grupos completos de 7 cabem em 1.046?',
    [150, 149, 148, 1039, 104],
    null,
    [
      'Comece com 100 grupos: são 700. Quanto sobra?',
      'Sobram 346. Mais 40 grupos são 280. Continue com os 66 que sobram.',
    ],
    [],
    [],
  ],
  [
    'São 1.105 figurinhas em pacotes de 7. Quantas ficam fora dos pacotes cheios?',
    [6, 157, 7, 13, 0],
    null,
    [
      'Encha 100 pacotes: são 700. Quantas figurinhas sobram?',
      'Sobram 405. 50 pacotes levam 350. Continue com as 55 que sobram.',
    ],
    [],
    [],
  ],
  [
    '2 metros são quantos centímetros?',
    [200, 102, 20, 2000],
    null,
    [
      '1 metro são 100 centímetros. Marque a primeira barra.',
      'Junte um grupo de 100 para cada metro. São 2 metros.',
    ],
    [],
    [],
  ],
  [
    'Um tapete mede 1,5 metro. Quantos centímetros são?',
    [150, 105, 15, 1500],
    null,
    [
      'Quantos centímetros tem 1 metro inteiro?',
      '0,5 metro é a metade de 1 metro. Quantos centímetros são?',
    ],
    [],
    [],
  ],
  [
    'Uma corda de 4 metros foi cortada em pedaços de 50 centímetros. Quantos pedaços são?',
    [8, 4, 200, 2, 46],
    null,
    [
      'Comece por 1 metro. Ele tem 100 cm. Quantos pedaços de 50 cabem nele?',
      'Cada metro dá 2 pedaços. São 4 metros.',
    ],
    [],
    [],
  ],
  [
    'Uma fita tinha 5 metros. Debinha usou 365 centímetros. Quantos centímetros sobraram?',
    [360, 235, 135, 145, 865],
    null,
    [
      'Troque os 5 metros por centímetros. Cada metro são 100.',
      'A fita tinha 500 cm. Quanto falta de 365 para 500?',
    ],
    [],
    [],
  ],
  [
    'Hoje é segunda-feira. Que dia da semana será daqui a 16 dias?',
    [],
    null,
    [
      'Uma semana tem 7 dias e termina no mesmo dia em que começou. Separe as semanas.',
      '16 dias são 2 semanas e mais 2 dias. Ande 2 dias depois de segunda-feira.',
    ],
    ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira'],
    [],
  ],
  [
    'Hoje é segunda-feira. Que dia da semana será daqui a 18 dias?',
    [],
    null,
    [
      'Uma semana tem 7 dias e termina no mesmo dia em que começou. Separe as semanas.',
      '18 dias são 2 semanas e mais 4 dias. Ande 4 dias depois de segunda-feira.',
    ],
    ['Segunda-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'],
    [],
  ],
  [
    'Hoje é segunda-feira. Que dia da semana será daqui a 24 dias?',
    [],
    null,
    [
      'Uma semana tem 7 dias. Quantas semanas cabem em 24 dias?',
      '24 dias são 3 semanas e mais 3 dias. Ande 3 dias depois de segunda-feira.',
    ],
    ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira'],
    [],
  ],
  [
    'Hoje é segunda-feira. Que dia da semana será daqui a 34 dias?',
    [],
    null,
    [
      'Uma semana tem 7 dias. Quantas semanas cabem em 34 dias?',
      '34 dias são 4 semanas e mais 6 dias. Ande 6 dias depois de segunda-feira.',
    ],
    ['Segunda-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo'],
    [],
  ],
  [
    'Use as cartas 0, 2 e 3, uma vez cada. Qual é o maior número de três algarismos?',
    [302, 230, 203, 32, 23, 320],
    null,
    [
      'A primeira carta vale mais. Qual é a maior carta?',
      'O 3 vai na frente. Das que sobraram, a maior vem em seguida.',
    ],
    [],
    [],
  ],
  [
    'Use as cartas 0, 4, 5 e 7, uma vez cada. Qual é o menor número de quatro algarismos?',
    [4057, 457, 4075, 4507, 5047, 7540],
    null,
    [
      'O zero não pode ir na frente. Qual é a menor carta que pode?',
      'O 4 vai na frente. Das que sobraram, a menor vem em seguida.',
    ],
    [],
    [],
  ],
  [
    'Use as cartas 2, 4, 5 e 8, uma vez cada, para formar um número de quatro algarismos. Qual número fica mais perto de 5.000?',
    [5248, 4852, 4258, 4825, 5284],
    null,
    [
      'O número pode ser um pouco menor ou um pouco maior que 5.000. Teste os dois.',
      'Começando com 4, que carta vem depois para chegar mais perto de 5.000?',
    ],
    [],
    [],
  ],
  [
    'Use as cartas 0, 3, 5 e 8, uma vez cada. Qual é o maior número ímpar de quatro algarismos?',
    [8530, 8305, 5803, 8503, 853],
    null,
    [
      'Um número ímpar termina em 1, 3, 5, 7 ou 9. Quais cartas servem para o fim?',
      'O 8 vai na frente. Compare terminar em 3 e terminar em 5.',
    ],
    [],
    [],
  ],
  [
    'Uma figura tem 5 cantos. Do canto dourado saem linhas até os cantos que não são vizinhos dele. Quantos triângulos aparecem?',
    [2, 3, 5, 4],
    null,
    [
      'Ligue o ponto dourado aos cantos que não estão ao lado dele.',
      'Agora conte os pedaços, um por um, de um lado até o outro.',
    ],
    [],
    [],
  ],
  [
    'Uma figura tem 6 cantos. Do canto dourado saem linhas até os cantos que não são vizinhos dele. Quantos triângulos aparecem?',
    [4, 3, 6, 5],
    null,
    [
      'Ligue o ponto dourado aos cantos que não estão ao lado dele.',
      'Agora conte os pedaços, um por um, de um lado até o outro.',
    ],
    [],
    [],
  ],
  [
    'Diagonal é a linha que liga dois cantos que não são vizinhos. Quantas diagonais tem esta figura de 5 cantos?',
    [10, 2, 3, 7, 5],
    null,
    [
      'De um canto saem 2 diagonais. Ligue também os outros cantos.',
      'A linha do canto 1 ao 3 é a mesma do 3 ao 1. Conte uma vez.',
    ],
    [],
    [],
  ],
  [
    'Numa figura, as linhas que saem do canto dourado formaram 7 triângulos. Quantos cantos a figura tem?',
    [7, 9, 5, 8, 10],
    null,
    [
      'Com 5 cantos aparecem 3 triângulos. Com 6 cantos, 4.',
      'Os triângulos são sempre 2 a menos que os cantos.',
    ],
    [],
    [],
  ],
  [
    'Guarde 3 bolinhas em 2 caixas. A caixa mais cheia deve ter o menor número possível. Quantas bolinhas ela terá?',
    [2, 3],
    null,
    [
      'Ponha uma bolinha em cada caixa. Quantas sobraram?',
      'Sobrou 1 bolinha. Ela entra em qualquer uma das caixas.',
    ],
    [],
    [],
  ],
  [
    'Guarde 7 bolinhas em 3 caixas. A caixa mais cheia deve ter o menor número possível. Quantas bolinhas ela terá?',
    [4, 5, 6, 3, 7],
    null,
    [
      'Ponha uma em cada caixa e repita. Quantas sobram no fim?',
      'Com 2 em cada caixa já foram 6. Falta guardar 1.',
    ],
    [],
    [],
  ],
  [
    'Guarde 13 bolinhas em 4 caixas. A caixa mais cheia deve ter o menor número possível. Quantas bolinhas ela terá?',
    [4, 3, 13, 5, 9],
    null,
    [
      'Reparta por igual primeiro. Quantas cabem em cada caixa?',
      'Com 3 em cada caixa já foram 12. Falta guardar 1.',
    ],
    [],
    [],
  ],
  [
    'Há 15 crianças na sala. A semana tem 7 dias. Pelo menos quantas delas nasceram no mesmo dia da semana?',
    [2, 7, 8, 15, 3],
    null,
    [
      'Espalhe as crianças pelos 7 dias, o mais igual que der.',
      'Com 2 em cada dia já foram 14. Falta 1 criança.',
    ],
    [],
    [],
  ],
  [
    'Este molde dobrado vira um cubo. O 1 fica no chão. Que número fica do lado oposto ao 1?',
    [3, 4, 5, 6],
    null,
    [
      'Os vizinhos do 1 viram paredes. Quais números encostam nele?',
      'Dobre até o fim e veja quem virou a tampa.',
    ],
    [],
    [],
  ],
  [
    'Complete o bloco com as peças 2 e 3. Nenhum lugar pode ficar vazio.',
    [],
    null,
    [
      'Comece pela peça maior. Ela só cabe de um jeito.',
      'A Peça 3 fica na direita e no fundo de cima. A Peça 2 fecha o lugar que sobrar.',
    ],
    [],
    [],
  ],
  [
    'Uma peça está com a ponta vermelha para a direita. Ela dá meia volta. Para onde a ponta aponta agora?',
    [],
    null,
    [
      'Meia volta são 2 quartos de volta. Dê o primeiro.',
      'Depois de 1 quarto, a ponta está para baixo. Gire mais 1 quarto.',
    ],
    ['Para baixo', 'Para a direita', 'Para a esquerda', 'Para cima'],
    [],
  ],
]
let i, s, correct, chosen, why, need
const lessons = [
  'Contar, comparar e transformar quantidades',
  'Tempo, unidades e escalas',
  'Padrões em números, tabelas e desenhos',
  'Frações com um inteiro de referência',
  'Igualdades que se mantêm',
  'Compor sem perder a geometria',
  'O que muda e o que se conserva',
  'Área e perímetro são perguntas diferentes',
  'Listar, separar e contar pelo complementar',
  'Caminhos possíveis, curtos e permitidos',
  'Ler dados antes de calcular',
  'Pistas, certezas e contraexemplos',
  'A porcentagem precisa de uma base',
  'Razões, proporcionalidade e situações que não são proporcionais',
  'Garantir exige olhar o pior caso',
  'Conjuntos que se sobrepõem',
  'Códigos e números escondidos',
  'Escolher e conferir as quatro operações',
  'Somar e subtrair entendendo as trocas',
  'Multiplicação pela decomposição dos fatores',
  'Dividir em etapas e interpretar o resto',
  'Comprimento, massa e capacidade: a unidade importa',
  'Semanas, meses e intervalos de tempo',
  'Como saber que não existe uma escolha melhor',
  'Lados, cantos e decomposições de polígonos',
]
const range = (n) => Array.from({ length: n }, (_, j) => j),
  row = (h) => '<div class=row>' + h + '</div>',
  box = (t, h) => '<div class=box><b>' + t + '</b>' + h + '</div>',
  big = (h) => '<div class=big>' + h + '</div>',
  tag = (h) => '<div class=tag>' + h + '</div>',
  dots = (n) => '<span class=tile></span>'.repeat(Math.max(0, n)),
  btn = (t, fn, on = false, extra = '') =>
    '<button class="' + (on ? 'on' : '') + '" onclick="' + fn + '" ' + extra + '>' + t + '</button>'
function toggle(j, key = 'a') {
  const a = s[key]
  if (a.includes(j)) a.splice(a.indexOf(j), 1)
  else a.push(j)
  change()
}
function msg(t, ok = false) {
  hint.hidden = true
  feedback.hidden = false
  feedback.className = 'feedback ' + (ok ? 'good' : '')
  feedback.innerText = t
  get('speech').scrollTop = 0
  fit()
}
const games = [
  ['A caixa dos pares', [0, 1, 3, 5], [2, 7, 8], [4, 11]],
  ['A corrida dos ponteiros', [49], [50], [51, 52]],
  ['A pista dos saltos', [23, 41], [42], [43, 44]],
  ['A fita em seis partes', [57], [58], [59, 60]],
  ['Os pratos do mercado', [30, 31], [37, 38], [39, 40]],
  ['O bloco escondido', [77], [78, 134, 135], [79, 80]],
  ['Gira e confere', [28], [136], [81]],
  ['O chão e a cerca', [27, 73, 74, 75, 76], [69, 70], [71, 72]],
  ['A fábrica de combinações', [10, 13], [86, 87], [88, 89]],
  ['A trilha das setas', [29], [90], [91, 92]],
  ['A mesa de pesquisa', [32, 14, 17], [15, 16, 18, 19, 94, 95], [96, 97]],
  ['As pistas da fila', [6, 45], [46, 47, 48], [93]],
  ['Quatro partes do todo', [61], [62], [63, 64]],
  ['O mosaico de duas cores', [65], [66], [67, 68]],
  ['A última peça', [130], [131], [132, 133]],
  ['Os dois clubes', [82], [83], [84, 85]],
  ['O cofre das centenas', [33], [34], [35, 36]],
  ['A encomenda das caixas', [98, 99], [9, 12], [100, 101]],
  ['A central de trocas', [102], [103], [104, 105]],
  ['O painel de produtos', [106], [107], [108, 109]],
  ['Lotes e sobras', [20, 21, 22, 24], [110, 111], [112, 113]],
  ['A régua que perdeu o zero', [53, 54, 25, 26], [55, 56, 114, 115], [116, 117]],
  ['De segunda a segunda', [118], [119], [120, 121]],
  ['A maior senha', [122], [123], [124, 125]],
  ['O leque de triângulos', [126], [127], [128, 129]],
]
const get = (k) => document.getElementById(k)
const activeLabs = new Set()
const book = { cases: {}, last: {}, recent: null }
let narracao = false
let canSave = true,
  port
function send(message) {
  port.postMessage(message)
}

let game = -1,
  round = 0,
  version = 0,
  trial = false,
  won = false,
  choice = null,
  helped = false,
  solved = [],
  picked = null,
  model = '',
  options = [],
  target,
  cardMode = false,
  attempts = 0,
  preview = null
// O que o Zappy já disse neste caso: o segundo erro não repete a frase do primeiro.
let dicas = [],
  ditas = [],
  erros = 0
function dizer(t) {
  ditas = [...ditas.filter((u) => u !== t), t]
  return t
}
// A primeira frase ainda não dita. Quando todas já foram, a que foi dita há mais tempo.
function proxima(frases) {
  return dizer(frases.find((t) => !ditas.includes(t)) ?? ditas.find((t) => frases.includes(t)))
}
const complete = (id) => !!book.cases[id]?.complete
const totalDone = (g) => games[g].slice(1, 4).filter((ids) => ids.some(complete)).length
const available = (g) => Math.max(...games[g].slice(1, 4).map((list) => list.length))
function remember() {
  if (game < 0 || !s) return
  const record = {
    complete: complete(i) || (won && !trial),
    detail: book.cases[i]?.detail,
    state: s,
    choice,
    picked,
    helped,
    attempts,
    won,
    preview,
  }
  if (trial) {
    record.preview = s
    record.state = null
    record.picked = null
  }
  book.cases[i] = record
  book.last[game] = [round, version]
  book.recent = [game, round, version]
  send({ type: 'save', book })
}
function initial() {
  const b = { n: 0, m: 0, k: 0, l: 0, a: [], b: [], v: [], pieces: [], pick: 1 }
  if (i === 30) {
    b.n = 2
    b.m = 3
  }
  if (i === 27) b.a = [0, 1, 2, 6, 7, 8, 12, 13, 14]
  return b
}
function enter(g = 0, r = 0, v = 0, testing = false, resume = false) {
  if (narracao) send({ type: 'stopNarration' })
  if (!get('trail').hidden) {
    mapY = get('trail').scrollTop
    get('trail').hidden = true
    get('play').hidden = false
    get('back').focus({ preventScroll: true })
  }
  document.querySelector('article').scrollTop = 0
  game = g
  round = r
  version = v
  trial = testing
  ditas = []
  erros = 0
  const ids = games[g][1 + r]
  i = ids[v % ids.length]
  const record = resume ? book.cases[i] : null
  nameTitle.innerText = games[g][0]
  document.body.dataset.theme = Math.floor(g / 5)
  picked = record?.picked ?? null
  choice = record?.choice ?? null
  attempts = record?.attempts || 0
  helped = !!record?.helped
  preview = record?.preview || null
  options = []
  s = structuredClone(record?.state || initial())
  s.pieces.forEach((v, j) => {
    if (!v) delete s.pieces[j]
  })
  // O que ficou guardado com o desenho antigo de um caso pode não servir no novo: aí ele recomeça.
  try {
    change()
  } catch (erro) {
    if (!resume) throw erro
    s = initial()
    picked = null
    change()
  }
  if (record?.won && !trial) finish(record.detail)
}
function resumeGame(g) {
  const [r, v] = book.last[g] || [0, 0]
  enter(g, r, v, false, true)
}
function jump(r) {
  if (r !== round || trial) enter(game, r, version, false, true)
}

function again() {
  if (trial) preview = null
  else choice = null
  picked = null
  s = initial()
  change()
}
function change() {
  const active = document.activeElement
  const selectors = '#board button,#answer button'
  const j = [...document.querySelectorAll(selectors)].indexOf(active)
  const previous = options[picked]
  won = false
  feedback.hidden = true
  hint.hidden = true
  render()
  if (!cardMode && picked != null && previous !== undefined && previous !== options[picked]) {
    picked = null
    render()
  }
  if (j >= 0) document.querySelectorAll(selectors)[j]?.focus({ preventScroll: true })
  remember()
}
const mapIcons = [
  '<svg\n  class="lucide lucide-boxes"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3z" />\n  <path d="m7 16.5-4.74-2.85" />\n  <path d="m7 16.5 5-3" />\n  <path d="M7 16.5v5.17" />\n  <path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5z" />\n  <path d="m17 16.5-5-3" />\n  <path d="m17 16.5 4.74-2.85" />\n  <path d="M17 16.5v5.17" />\n  <path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0z" />\n  <path d="M12 8 7.26 5.15" />\n  <path d="m12 8 4.74-2.85" />\n  <path d="M12 13.5V8" />\n</svg>',
  '<svg\n  class="lucide lucide-clock"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <circle cx="12" cy="12" r="10" />\n  <path d="M12 6v6l4 2" />\n</svg>',
  '<svg\n  class="lucide lucide-footprints"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0" />\n  <path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0" />\n  <path d="M16 17h4" />\n  <path d="M4 13h4" />\n</svg>',
  '<svg\n  class="lucide lucide-ruler"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z" />\n  <path d="m14.5 12.5 2-2" />\n  <path d="m11.5 9.5 2-2" />\n  <path d="m8.5 6.5 2-2" />\n  <path d="m17.5 15.5 2-2" />\n</svg>',
  '<svg\n  class="lucide lucide-scale"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 3v18" />\n  <path d="m19 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1" />\n  <path d="m5 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M7 21h10" />\n</svg>',
  '<svg\n  class="lucide lucide-box"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />\n  <path d="m3.3 7 8.7 5 8.7-5" />\n  <path d="M12 22V12" />\n</svg>',
  '<svg\n  class="lucide lucide-rotate-cw"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />\n  <path d="M21 3v5h-5" />\n</svg>',
  '<svg\n  class="lucide lucide-fence"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M4 3 2 5v15c0 .6.4 1 1 1h2c.6 0 1-.4 1-1V5Z" />\n  <path d="M6 8h4" />\n  <path d="M6 18h4" />\n  <path d="m12 3-2 2v15c0 .6.4 1 1 1h2c.6 0 1-.4 1-1V5Z" />\n  <path d="M14 8h4" />\n  <path d="M14 18h4" />\n  <path d="m20 3-2 2v15c0 .6.4 1 1 1h2c.6 0 1-.4 1-1V5Z" />\n</svg>',
  '<svg\n  class="lucide lucide-shirt"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23" />\n</svg>',
  '<svg\n  class="lucide lucide-signpost"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 13v8" />\n  <path d="M12 3v3" />\n  <path d="M2.354 10.354a1.207 1.207 0 0 1 0-1.708l2.06-2.06A2 2 0 0 1 5.828 6h12.344a2 2 0 0 1 1.414.586l2.06 2.06a1.207 1.207 0 0 1 0 1.708l-2.06 2.06a2 2 0 0 1-1.414.586H5.828a2 2 0 0 1-1.414-.586z" />\n</svg>',
  '<svg\n  class="lucide lucide-chart-column"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3 3v16a2 2 0 0 0 2 2h16" />\n  <path d="M18 17V9" />\n  <path d="M13 17V5" />\n  <path d="M8 17v-3" />\n</svg>',
  '<svg\n  class="lucide lucide-users"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />\n  <path d="M16 3.128a4 4 0 0 1 0 7.744" />\n  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />\n  <circle cx="9" cy="7" r="4" />\n</svg>',
  '<svg\n  class="lucide lucide-pie-chart"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z" />\n  <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />\n</svg>',
  '<svg\n  class="lucide lucide-grid-2x2"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 3v18" />\n  <path d="M3 12h18" />\n  <rect x="3" y="3" width="18" height="18" rx="2" />\n</svg>',
  '<svg\n  class="lucide lucide-puzzle"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z" />\n</svg>',
  '<svg\n  class="lucide lucide-blend"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <circle cx="15" cy="9" r="7" />\n  <circle cx="9" cy="15" r="7" />\n</svg>',
  '<svg\n  class="lucide lucide-vault"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="18" height="18" x="3" y="3" rx="2" />\n  <circle cx="7.5" cy="7.5" r=".5" fill="currentColor" />\n  <path d="m7.9 7.9 2.7 2.7" />\n  <circle cx="16.5" cy="7.5" r=".5" fill="currentColor" />\n  <path d="m13.4 10.6 2.7-2.7" />\n  <circle cx="7.5" cy="16.5" r=".5" fill="currentColor" />\n  <path d="m7.9 16.1 2.7-2.7" />\n  <circle cx="16.5" cy="16.5" r=".5" fill="currentColor" />\n  <path d="m13.4 13.4 2.7 2.7" />\n  <circle cx="12" cy="12" r="2" />\n</svg>',
  '<svg\n  class="lucide lucide-package-open"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 22v-9" />\n  <path d="M15.17 2.21a1.67 1.67 0 0 1 1.63 0L21 4.57a1.93 1.93 0 0 1 0 3.36L8.82 14.79a1.66 1.66 0 0 1-1.64 0L3 12.43a1.93 1.93 0 0 1 0-3.36z" />\n  <path d="M20 13v3.87a2.06 2.06 0 0 1-1.11 1.83l-6 3.08a1.93 1.93 0 0 1-1.78 0l-6-3.08A2.06 2.06 0 0 1 4 16.87V13" />\n  <path d="M21 12.43a1.93 1.93 0 0 0 0-3.36L8.83 2.2a1.64 1.64 0 0 0-1.63 0L3 4.57a1.93 1.93 0 0 0 0 3.36l12.18 6.86a1.64 1.64 0 0 0 1.63 0z" />\n</svg>',
  '<svg\n  class="lucide lucide-arrow-right-left"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="m16 3 4 4-4 4" />\n  <path d="M20 7H4" />\n  <path d="m8 21-4-4 4-4" />\n  <path d="M4 17h16" />\n</svg>',
  '<svg\n  class="lucide lucide-calculator"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="16" height="20" x="4" y="2" rx="2" />\n  <line x1="8" x2="16" y1="6" y2="6" />\n  <line x1="16" x2="16" y1="14" y2="18" />\n  <path d="M16 10h.01" />\n  <path d="M12 10h.01" />\n  <path d="M8 10h.01" />\n  <path d="M12 14h.01" />\n  <path d="M8 14h.01" />\n  <path d="M12 18h.01" />\n  <path d="M8 18h.01" />\n</svg>',
  '<svg\n  class="lucide lucide-layers"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" />\n  <path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" />\n  <path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" />\n</svg>',
  '<svg\n  class="lucide lucide-move-horizontal"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="m18 8 4 4-4 4" />\n  <path d="M2 12h20" />\n  <path d="m6 8-4 4 4 4" />\n</svg>',
  '<svg\n  class="lucide lucide-calendar-days"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M8 2v3" />\n  <path d="M16 2v3" />\n  <rect x="3" y="3" width="18" height="18" rx="2" />\n  <path d="M3 9h18" />\n  <path d="M8 13h.01" />\n  <path d="M12 13h.01" />\n  <path d="M16 13h.01" />\n  <path d="M8 17h.01" />\n  <path d="M12 17h.01" />\n  <path d="M16 17h.01" />\n</svg>',
  '<svg\n  class="lucide lucide-lock-keyhole"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <circle cx="12" cy="16" r="1" />\n  <rect x="3" y="10" width="18" height="12" rx="2" />\n  <path d="M7 10V7a5 5 0 0 1 10 0v3" />\n</svg>',
  '<svg\n  class="lucide lucide-triangle"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M13.73 4a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />\n</svg>',
]
const islands = [
  'Grupos e medidas',
  'Formas e caminhos',
  'Dados e padrões',
  'Números e trocas',
  'Desafios finais',
]
let mapY = 0
function readMap() {
  if (!narracao) return
  send({
    type: 'narrate',
    text:
      'Matemática. Construtor. Básico. ' +
      get('goMap').innerText +
      '. Ou escolha uma das vinte e cinco atividades.',
  })
}
function menu() {
  if (narracao) send({ type: 'stopNarration' })
  if (library.open) library.close()
  const home = get('trail'),
    recent = book.recent?.[0]
  const total = games.reduce((n, _, g) => n + totalDone(g), 0)
  const next =
    recent != null && totalDone(recent) < 3 ? recent : games.findIndex((_, j) => totalDone(j) < 3)
  const focus = next < 0 ? 24 : next
  const action = next < 0 ? 'Jogar de novo' : book.last[focus] ? 'Continuar' : 'Começar'
  get('play').hidden = true
  home.hidden = false
  document.body.dataset.theme = 0

  home.innerHTML = `<div class="mapTop"><div><strong>${biblioteca.label}</strong><h1>${biblioteca.title}</h1></div>
 <button id="goMap" onclick="resumeGame(${focus})"><img src="${pics[next < 0 ? 2 : 1]}" alt=""><span>${next < 0 ? '75 estrelas!' : action + ' · ' + (focus + 1)}<br><b>${games[focus][0]}</b></span>➜</button>
 <div class="score" aria-label="${total} de 75 estrelas"><span>★</span> ${total} / 75</div>
 <button class="mapAudio" onclick="readMap()" aria-label="Ouvir" ${narracao ? '' : 'hidden'}>${get('audio').innerHTML}</button></div>
 <div class="isles">${islands
   .map(
     (
       name,
       k,
     ) => `<section data-theme="${k}" aria-label="${name}"><h2>${name}</h2><div class="route">
 <svg class="road" preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden="true"><path d="M10 56 Q20 20 30 40 T50 56 T70 40 Q80 22 90 56" fill="none" stroke="var(--edge)" stroke-width="5" stroke-dasharray="5 10" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>
 ${games
   .slice(k * 5, k * 5 + 5)
   .map(([title, ...sets], idx) => {
     const j = k * 5 + idx
     return `<button class="stop" aria-label="${j + 1}. ${title}, ${totalDone(j)} de 3 estrelas" ${j === next ? 'aria-current="step"' : ''} onclick="resumeGame(${j})">
 <span class="disc">${mapIcons[j]}<b>${j + 1}</b><span class="mapStars">${sets
   .slice(0, 3)
   .map((ids) => '<i class="' + (ids.some(complete) ? 'earned' : '') + '">★</i>')
   .join('')}</span></span><span>${title}</span></button>`
   })
   .join('')}</div></section>`,
   )
   .join('')}</div><div class="mapFoot">${downloadLink()}</div>`
  home.scrollTop = mapY
  if (game >= 0) home.querySelectorAll('.stop')[game].focus({ preventScroll: true })
}
function downloadLink() {
  return ''
}
function adult() {
  if (narracao) send({ type: 'stopNarration' })
  const [title, a, b, c] = games[game]
  const count = [...a, ...b, ...c].filter(complete).length
  library.className = 'adult'
  library.innerHTML =
    '<div class=panelHead><div><small>Para o adulto · Jogo ' +
    (game + 1) +
    '</small><h2>' +
    title +
    '</h2></div>' +
    btn('×', 'library.close()', false, 'aria-label="Fechar"') +
    '</div><section><h3>' +
    lessons[game] +
    '</h3><p>' +
    questions[game] +
    '</p><p>' +
    count +
    ' de ' +
    (a.length + b.length + c.length) +
    ' casos resolvidos. ' +
    (canSave ? 'Montagens salvas neste navegador.' : 'Progresso disponível só nesta sessão.') +
    '</p>' +
    [a, b, c]
      .map(
        (ids, r) =>
          '<details ' +
          (r === round ? 'open' : '') +
          '><summary>Rodada ' +
          (r + 1) +
          ' · ' +
          ids.filter(complete).length +
          ' de ' +
          ids.length +
          '</summary>' +
          ids
            .map((id, v) => {
              const rec = book.cases[id] || {}
              return btn(
                '<small>' +
                  (rec.complete ? '✓ Resolvido' : 'Caso ' + (v + 1)) +
                  (rec.helped ? ' · Com apoio' : '') +
                  '</small>' +
                  data[id][0],
                'library.close();enter(game,' + r + ',' + v + ',false,true)',
                id === i,
              )
            })
            .join('') +
          '</details>',
      )
      .join('') +
    '</section><div class=panelFoot>' +
    btn('Voltar ao jogo', 'library.close()') +
    downloadLink() +
    '</div>'
  library.showModal()
  library.scrollTop = 0
}
function showHint() {
  if (won) return
  helped = true
  feedback.hidden = true
  hint.innerText = proxima(dicas)
  hint.hidden = false
  pose(1)
  remember()
  fit()
}
function repeatQ() {
  hint.hidden = true
  feedback.hidden = true
  pose(0)
}
// Lê sempre a pergunta, as alternativas e o recado que estiver na tela.
function speak(brief = false) {
  if (!narracao) return
  const escolhas = won ? [] : options
  const words = [
    normal.innerText,
    brief || won ? '' : instruction.innerText,
    escolhas.length
      ? 'Respostas: ' +
        escolhas.map((t) => String(t).replace('.', typeof t === 'number' ? ',' : '.')).join('; ') +
        '.'
      : '',
    ...[hint, feedback].filter((el) => !el.hidden).map((el) => el.innerText),
  ]
  send({
    type: 'narrate',
    text: words
      .filter(Boolean)
      .join(' ')
      .replace(/×/g, ' vezes ')
      .replace(/−/g, ' menos ')
      .replace(/□/g, ' espaço em branco ')
      .replace(/÷/g, ' dividido por ')
      .replace(/¼/g, ' um quarto '),
  })
}
function selectAnswer(j) {
  if (cardMode) choice = j
  else picked = j
  change()
}
function openTest() {
  helped = true
  trial = true
  picked = null
  s = structuredClone(preview || initial())
  change()
}
function backCard() {
  preview = structuredClone(s)
  trial = false
  helped = true
  picked = null
  s = initial()
  change()
}
function next() {
  const ids = games[game].slice(1, 4)
  const pending = [1, 2, 3].map((k) => (round + k) % 3).find((r) => !ids[r].some(complete))
  if (pending !== undefined) return enter(game, pending, version, false, true)
  if (game === 24) return menu()
  resumeGame(game + 1)
}
const questions = [
  'Depois de contar de dois em dois, peça outra forma de conferir o total. A criança pode mostrar duas fileiras de seis.',
  'Peça que a criança mostre o ponto de partida antes de mover o ponteiro. Qual é a diferença entre horário e duração?',
  'Conte as marcas e os pulos separadamente. Por que o quarto termo só precisa de três pulos?',
  'Peça uma previsão para o comprimento de cada pedaço. Junte as seis partes para testar a medida.',
  'Pergunte o que aconteceria se o mesmo peso fosse colocado nos dois pratos.',
  'Peça que mostre um cubo escondido e diga a qual camada ele pertence.',
  'Que mudança na montagem fica invisível quando se olha de frente? Testem duas possibilidades.',
  'Peça que percorra a borda com o dedo e depois mostre o que cobriria com ladrilhos.',
  'Escolha uma linha da tabela. Como ter certeza de que nenhum par ficou de fora?',
  'Peça outro caminho com o mesmo ponto de chegada. Comparem os passos.',
  'Antes de calcular, pergunte qual linha ou coluna contém a informação necessária.',
  'Peça que mostre por que a conclusão vale para o cartão apresentado. O que a regra não garante?',
  'Mostre uma das quatro partes. O que acontece com ela se o total dobrar?',
  'Compare uma cópia e duas cópias do modelo. Quais quantidades precisam mudar juntas?',
  'Pergunte se é possível deixar apenas uma peça em cada caixa. Peça uma montagem para explicar.',
  'Em que grupo entra quem não pertence ao primeiro? Confiram se o total foi preservado.',
  'Compare o mesmo algarismo em duas posições. Quanto vale em cada uma?',
  'Peça uma forma de conferir a divisão usando a multiplicação.',
  'Antes da troca, peça que a criança preveja quais colunas mudarão. O total muda?',
  'Peça que a criança indique no painel os dois produtos e mostre por que precisam ser somados.',
  'Pergunte se ainda cabe um lote completo na reserva. Como conferir o dividendo usando o resto?',
  'Peça que a criança encontre um intervalo de um centímetro longe do zero da régua.',
  'Comparem sete pulos de um dia com um pulo de uma semana. O dia de chegada é o mesmo?',
  'Troquem apenas as duas primeiras cartas. Qual mudança tem maior efeito sobre o número?',
  'Pergunte o que acontece com o número de triângulos quando se acrescenta um vértice.',
]
function finish(detail) {
  won = true
  pose(2)
  if (fim) board.innerHTML = fim
  board.inert = true
  answer.inert = true
  book.cases[i].detail = detail
  remember()
  stats()
  const j = cardMode ? choice : picked
  if (options.length) get('op' + j)?.classList.add('right')
  const all = totalDone(game) === 3
  msg((cardMode ? 'Desafio resolvido! ' : 'Muito bem! ') + detail, true)
  check.innerText = all ? (game === 24 ? 'Ver mapa' : 'Próximo jogo') : 'Continuar'
  check.classList.add('passed')
  bulb.disabled = true
  const ids = games[game][round + 1]
  const pending = ids.findIndex((id) => !complete(id))
  get('tray').innerHTML =
    ids.length > 1
      ? btn(
          pending < 0 ? 'Outro exemplo' : 'Mais um caso',
          'enter(game,round,' + (pending < 0 ? (version + 1) % ids.length : pending) + ')',
        )
      : ''
  if (activeLabs.has(i))
    get('tray').insertAdjacentHTML(
      'beforeend',
      btn('Continuar no laboratório', "send({type:'lab',id:i})"),
    )
  fit()
}
function verify() {
  if (trial) return backCard()
  if (won) return next()
  const j = cardMode ? choice : picked
  if (!cardMode && need) {
    pose(1)
    return msg(need)
  }
  if (options.length && j == null) {
    pose(1)
    return msg('Falta escolher uma resposta.')
  }
  if (target != null && j !== target) return wrong(enganos[j])
  get('play').inert = true
  check.innerText = 'Conferindo…'
  send({
    type: 'submit',
    id: i,
    answer: String(options.length ? options[j] : valor),
    helped,
    pieces: s.pieces,
  })
}
// O primeiro erro diz só o engano. Do segundo em diante vem também o próximo passo.
function wrong(engano) {
  const j = cardMode ? choice : picked,
    novo = engano && !ditas.includes(engano),
    fala = novo ? [dizer(engano)] : []
  attempts++
  erros++
  remember()
  get('op' + j)?.classList.add('bad')
  pose(1)
  if (erros > 1 || !novo) fala.push(proxima(dicas))
  msg(fala.join(' '))
}
function result({ error, passed, feedback, lab }) {
  get('play').inert = false
  check.innerText = 'Conferir'
  if (error) return msg('Não consegui salvar. Confira a conexão e toque em Conferir de novo.')
  if (!passed) return wrong(options.length ? feedback : engano || feedback)
  if (lab) activeLabs.add(i)
  finish(why || feedback)
}
function pose(n) {
  zappy.src = pics[n]
}
