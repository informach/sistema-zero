const data = [
  [
    'Em uma caixa há 6 pares de meias. Quantas meias há na caixa?',
    [6, 12, 18],
    null,
    'Leia de novo: o que a pergunta quer saber?',
    [],
    [],
  ],
  [
    'Lia contou os dedos de 4 mãos. Qual é a forma mais rápida de saber o total?',
    [],
    null,
    'Leia de novo: o que a pergunta quer saber?',
    ['Contar de 2 em 2 até 8', 'Contar de 1 em 1 até 4', 'Contar de 5 em 5: 5, 10, 15, 20'],
    [],
  ],
  [
    'Em uma estante há 3 prateleiras com 10 livros em cada uma. Quantos livros há na estante?',
    [13, 20, 30],
    null,
    'Leia de novo: o que a pergunta quer saber?',
    [],
    [],
  ],
  [
    'Pedro quer contar as cadeiras de uma sala sem se perder. O que ele deve fazer?',
    [],
    null,
    'Leia de novo: o que a pergunta quer saber?',
    [
      'Contar as cadeiras que estão mais perto primeiro',
      'Contar bem rápido para não esquecer',
      'Contar fileira por fileira, sempre na mesma ordem',
    ],
    [],
  ],
  [
    'Um triciclo tem 3 rodas. Quantas rodas têm 5 triciclos?',
    [3, 5, 8, 10, 15],
    null,
    'Leia de novo: o que a pergunta quer saber?',
    [],
    [],
  ],
  [
    'Ana contou as pernas de 4 cachorros e chegou a 16. Como ela pode conferir?',
    [],
    null,
    'Leia de novo: o que a pergunta quer saber?',
    [
      'Contar os cachorros de novo: 1, 2, 3, 4',
      'Contar de 2 em 2: 2, 4, 6, 8',
      'Contar de 4 em 4: 4, 8, 12, 16',
    ],
    [],
  ],
  [
    'Em uma fila há 8 crianças. Entre cada duas crianças vizinhas há um espaço. Quantos espaços há na fila?',
    [7, 8, 9],
    null,
    'Leia de novo: o que a pergunta quer saber?',
    [],
    [],
  ],
  [
    'Em uma caixa há 2 dúzias de ovos. Quantos ovos são?',
    [],
    null,
    'Leia de novo: o que a pergunta quer saber?',
    ['24', '12', '20'],
    [],
  ],
  [
    'Há 7 bicicletas, cada uma com 2 rodas. Quantas rodas há?',
    [7, 9, 14],
    null,
    'Conte um grupo e veja quantos grupos há.',
    [],
    [],
  ],
  [
    'Vinte e sete figurinhas são repartidas igualmente por 3 crianças. Quantas cada uma recebe?',
    [8, 9, 10],
    null,
    'Todos devem receber a mesma quantidade.',
    [],
    [],
  ],
  [
    'Há 3 tipos de pão e 3 recheios. Quantos sanduíches diferentes usam um pão e um recheio?',
    [],
    null,
    'Cada opção da primeira lista combina com cada opção da segunda.',
    [],
    [],
  ],
  [
    'Uma bandeja tem 5 fileiras de 4 pães. Quantos pães há?',
    [5, 9, 16, 20, 24],
    null,
    'Conte um grupo e veja quantos grupos há.',
    [],
    [],
  ],
  [
    'Quarenta botões enchem igualmente 8 saquinhos. Quantos botões vão em cada um?',
    [4, 5, 6],
    null,
    'Todos devem receber a mesma quantidade.',
    [],
    [],
  ],
  [
    'Um convite pode ter 4 cores de papel e 2 desenhos. Quantos modelos usam uma cor e um desenho?',
    [],
    null,
    'Cada opção da primeira lista combina com cada opção da segunda.',
    [],
    [],
  ],
  [
    'Registro de empréstimos: segunda 13, terça 21, quarta 16. Quantos foram feitos na terça?',
    [20, 22, 21],
    null,
    'Encontre a categoria pedida antes de fazer contas.',
    [],
    [],
  ],
  [
    'Em uma votação, gato recebeu 12 votos, cão 17 e peixe 5. Cada pessoa votou uma vez. Quantas pessoas votaram?',
    [33, 34, 35],
    null,
    'O total reúne todas as categorias pedidas.',
    [],
    [],
  ],
  [
    'Uma tabela de frutas registra 15 maçãs, algumas peras e 37 frutas ao todo. Quantas peras há?',
    [21, 23, 22],
    null,
    'Um valor desconhecido pode ser obtido pelo total.',
    [],
    [],
  ],
  [
    'Uma lista mostra: suco 8 copos, água 14 copos, leite 6 copos. Quantos copos de água foram servidos?',
    [13, 15, 14],
    null,
    'Encontre a categoria pedida antes de fazer contas.',
    [],
    [],
  ],
  [
    'A oficina usou 23 folhas na manhã e 18 na tarde. Quantas folhas usou no dia?',
    [40, 41, 42],
    null,
    'O total reúne todas as categorias pedidas.',
    [],
    [],
  ],
  [
    'No sábado venderam-se 26 ingressos. No fim de semana inteiro foram 60. Quantos foram vendidos no domingo?',
    [33, 35, 34],
    null,
    'Um valor desconhecido pode ser obtido pelo total.',
    [],
    [],
  ],
  [
    'Separe as fichas em grupos do mesmo tamanho. Quantos grupos completos você fez? Confira o total contando grupos e sobras.',
    [],
    null,
    '',
    [],
    [],
  ],
  [
    'Reparta as fichas igualmente entre as pessoas indicadas. Quantas fichas inteiras cada pessoa recebe? Se sobrarem fichas, deixe-as separadas e confira o total.',
    [],
    null,
    '',
    [],
    [],
  ],
  [
    'Cada caixa recebe a quantidade indicada. Monte as caixas. Quantas ficam completas? As fichas que sobram não completam outra caixa.',
    [],
    null,
    '',
    [],
    [],
  ],
  [
    'Escolha onde começar e faça pulos iguais na reta. Em qual número você chega?',
    [],
    null,
    '',
    [],
    [],
  ],
  [
    'Reparta as fichas em grupos iguais. Quantas fichas sobram fora dos grupos completos?',
    [],
    null,
    '',
    [],
    [],
  ],
  [
    'Vamos medir o comprimento de uma sala. Escolha a unidade mais prática entre as opções. A pergunta é sobre comprimento, e não sobre massa ou capacidade.',
    [],
    null,
    '',
    [],
    [],
  ],
  [
    'A balança informa a massa em gramas. Troque a unidade de leitura entre g e kg sem alterar a massa. Qual é o valor na unidade escolhida?',
    [],
    null,
    '',
    [],
    [],
  ],
  [
    'Toque nos quadradinhos para montar uma figura. Cada peça vale uma unidade quadrada. Quantas peças você usou?',
    [],
    null,
    '',
    [],
    [],
  ],
  [
    'Gire a peça em quartos de volta no sentido da seta. Compare a marca antes e depois. Quantos quartos de volta formam o giro que você fez? Dois quartos formam meia volta.',
    [],
    null,
    '',
    [],
    [],
  ],
  [
    'Olhe as colunas numeradas do mapa. Mova o ponto de partida. Em qual coluna ele está?',
    [],
    null,
    '',
    [],
    [],
  ],
  [
    'Cada caixa azul tem a massa indicada no controle. Monte os dois pratos. Qual prato tem maior massa na montagem atual?',
    [],
    null,
    '',
    [],
    [],
  ],
  [
    'Compare a caixa A (massa p), a caixa B (massa q) e a caixa C (massa d). Qual é a mais pesada? Se duas ou mais empatarem na maior massa, escolha “empate”.',
    [],
    null,
    '',
    [],
    [],
  ],
  [
    'Escolha uma linha e uma coluna. Quantos livros há exatamente nessa célula? Compare o valor com as células vizinhas.',
    [],
    null,
    '',
    [],
    [],
  ],
  [
    'Um número tem 2 centenas, 6 dezenas e 2 unidades. Qual é ele?',
    [],
    null,
    'Relacione cada algarismo ao valor da posição que ocupa.',
    [],
    [],
  ],
  [
    'Um número tem 3 centenas, 3 dezenas e 2 unidades. Qual é ele?',
    [331, 333, 332],
    null,
    'Relacione cada algarismo ao valor da posição que ocupa.',
    [],
    [],
  ],
  [
    'Um número tem 4 centenas, 4 dezenas e 2 unidades. Qual é ele?',
    [442, 242, 422, 444, 462],
    null,
    'Relacione cada algarismo ao valor da posição que ocupa.',
    [],
    [],
  ],
  [
    'Um número tem 5 centenas, 5 dezenas e 2 unidades. Qual é ele?',
    [352, 552, 532, 554, 572],
    null,
    'Relacione cada algarismo ao valor da posição que ocupa.',
    [],
    [],
  ],
  [
    '2+□=8. Qual é o número escondido?',
    [5, 7, 6],
    null,
    'Mostre o que os dois lados representam e preserve a equivalência.',
    [],
    [],
  ],
  [
    '3+□=6. Qual é o número escondido?',
    [3, 2, 4],
    null,
    'Mostre o que os dois lados representam e preserve a equivalência.',
    [],
    [],
  ],
  [
    '4+□=8. Qual é o número escondido?',
    [3, 4, 8, 9, 12],
    null,
    'Mostre o que os dois lados representam e preserve a equivalência.',
    [],
    [],
  ],
  [
    '5+□=10. Qual é o número escondido?',
    [4, 5, 10, 11, 15],
    null,
    'Mostre o que os dois lados representam e preserve a equivalência.',
    [],
    [],
  ],
  [
    'A sequência começa em 2 e aumenta sempre de 3 em 3. Qual é o quarto termo?',
    [10, 12, 11],
    null,
    'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
    [],
    [],
  ],
  [
    'A sequência começa em 3 e aumenta sempre de 3 em 3. Qual é o quarto termo?',
    [11, 12, 13],
    null,
    'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
    [],
    [],
  ],
  [
    'A sequência começa em 4 e aumenta sempre de 3 em 3. Qual é o quarto termo?',
    [7, 10, 12, 13, 16],
    null,
    'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
    [],
    [],
  ],
  [
    'A sequência começa em 5 e aumenta sempre de 3 em 3. Qual é o quarto termo?',
    [8, 11, 14, 15, 17],
    null,
    'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
    [],
    [],
  ],
  [
    'Há 12 pessoas em fila. Uma está em terceiro lugar da esquerda. Quantas estão antes dela?',
    [2, 1, 3],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Há 13 pessoas em fila. Uma está em terceiro lugar da esquerda. Quantas estão antes dela?',
    [1, 3, 2],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Há 14 pessoas em fila. Uma está em terceiro lugar da esquerda. Quantas estão antes dela?',
    [2, 1, 3],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Há 15 pessoas em fila. Uma está em terceiro lugar da esquerda. Quantas estão antes dela?',
    [1, 2, 3],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Uma tarefa começa às 9h e dura 20 minutos. Quantos minutos depois das 9h ela termina?',
    [],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Uma tarefa começa às 9h e dura 25 minutos. Quantos minutos depois das 9h ela termina?',
    [25, 24, 26],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Uma tarefa começa às 9h e dura 30 minutos. Quantos minutos depois das 9h ela termina?',
    [20, 30, 25, 35, 40],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Uma tarefa começa às 9h e dura 35 minutos. Quantos minutos depois das 9h ela termina?',
    [25, 30, 35, 40, 45],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Uma fita começa na marca 2 e termina na marca 8 de uma régua em centímetros. Quanto mede?',
    [5, 7, 6],
    null,
    'Use a mesma unidade e observe a diferença entre início e fim.',
    [],
    [],
  ],
  [
    'Uma fita começa na marca 3 e termina na marca 6 de uma régua em centímetros. Quanto mede?',
    [3, 2, 4],
    null,
    'Use a mesma unidade e observe a diferença entre início e fim.',
    [],
    [],
  ],
  [
    'Uma fita começa na marca 4 e termina na marca 8 de uma régua em centímetros. Quanto mede?',
    [3, 5, 4],
    null,
    'Use a mesma unidade e observe a diferença entre início e fim.',
    [],
    [],
  ],
  [
    'Uma fita começa na marca 5 e termina na marca 10 de uma régua em centímetros. Quanto mede?',
    [5, 4, 6],
    null,
    'Use a mesma unidade e observe a diferença entre início e fim.',
    [],
    [],
  ],
  [
    'Uma fita de 12 cm é repartida em seis partes iguais. Quanto mede cada parte?',
    [],
    null,
    'Marque qual é o todo antes e depois de cada ação.',
    [],
    [],
  ],
  [
    'Uma fita de 18 cm é repartida em seis partes iguais. Quanto mede cada parte?',
    [2, 4, 3],
    null,
    'Marque qual é o todo antes e depois de cada ação.',
    [],
    [],
  ],
  [
    'Uma fita de 24 cm é repartida em seis partes iguais. Quanto mede cada parte?',
    [4, 3, 5, 2, 6],
    null,
    'Marque qual é o todo antes e depois de cada ação.',
    [],
    [],
  ],
  [
    'Uma fita de 30 cm é repartida em seis partes iguais. Quanto mede cada parte?',
    [4, 5, 6, 3, 7],
    null,
    'Marque qual é o todo antes e depois de cada ação.',
    [],
    [],
  ],
  [
    'Quanto é 25% de 40?',
    [],
    null,
    'Diga a qual quantidade a porcentagem se refere em cada etapa.',
    [],
    [],
  ],
  [
    'Quanto é 25% de 60?',
    [15, 14, 16],
    null,
    'Diga a qual quantidade a porcentagem se refere em cada etapa.',
    [],
    [],
  ],
  [
    'Quanto é 25% de 80?',
    [20, 25, 40, 60, 80],
    null,
    'Diga a qual quantidade a porcentagem se refere em cada etapa.',
    [],
    [],
  ],
  [
    'Quanto é 25% de 100?',
    [4, 25, 50, 75, 100],
    null,
    'Diga a qual quantidade a porcentagem se refere em cada etapa.',
    [],
    [],
  ],
  [
    'Para cada 2 peças claras há 6 escuras. Se há 4 claras, quantas escuras mantêm a razão?',
    [11, 13, 12],
    null,
    'Mantenha as grandezas e a unidade identificadas ao comparar a razão.',
    [],
    [],
  ],
  [
    'Para cada 3 peças claras há 3 escuras. Se há 6 claras, quantas escuras mantêm a razão?',
    [5, 6, 7],
    null,
    'Mantenha as grandezas e a unidade identificadas ao comparar a razão.',
    [],
    [],
  ],
  [
    'Para cada 4 peças claras há 4 escuras. Se há 8 claras, quantas escuras mantêm a razão?',
    [7, 9, 6, 8, 10],
    null,
    'Mantenha as grandezas e a unidade identificadas ao comparar a razão.',
    [],
    [],
  ],
  [
    'Para cada 5 peças claras há 5 escuras. Se há 10 claras, quantas escuras mantêm a razão?',
    [9, 11, 8, 12, 10],
    null,
    'Mantenha as grandezas e a unidade identificadas ao comparar a razão.',
    [],
    [],
  ],
  [
    'Um retângulo tem lados 2 cm e 6 cm. Qual é o perímetro?',
    [8, 12, 16],
    null,
    'Acompanhe somente o contorno externo; observe bordas compartilhadas.',
    [],
    [],
  ],
  [
    'Um retângulo tem lados 3 cm e 3 cm. Qual é o perímetro?',
    [6, 9, 12],
    null,
    'Acompanhe somente o contorno externo; observe bordas compartilhadas.',
    [],
    [],
  ],
  [
    'Um retângulo tem lados 4 cm e 4 cm. Qual é o perímetro?',
    [4, 8, 12, 16, 18],
    null,
    'Acompanhe somente o contorno externo; observe bordas compartilhadas.',
    [],
    [],
  ],
  [
    'Um retângulo tem lados 5 cm e 5 cm. Qual é o perímetro?',
    [5, 10, 15, 20, 25],
    null,
    'Acompanhe somente o contorno externo; observe bordas compartilhadas.',
    [],
    [],
  ],
  [
    'Um retângulo tem 2 linhas e 6 colunas de quadradinhos unitários. Qual é a área?',
    [8, 12, 16],
    null,
    'Marque a superfície contada e explique a unidade quadrada.',
    [],
    [],
  ],
  [
    'Um retângulo tem 3 linhas e 3 colunas de quadradinhos unitários. Qual é a área?',
    [6, 9, 12],
    null,
    'Marque a superfície contada e explique a unidade quadrada.',
    [],
    [],
  ],
  [
    'Um retângulo tem 4 linhas e 4 colunas de quadradinhos unitários. Qual é a área?',
    [8, 15, 16],
    null,
    'Marque a superfície contada e explique a unidade quadrada.',
    [],
    [],
  ],
  [
    'Um retângulo tem 5 linhas e 5 colunas de quadradinhos unitários. Qual é a área?',
    [10, 20, 25],
    null,
    'Marque a superfície contada e explique a unidade quadrada.',
    [],
    [],
  ],
  [
    'Um bloco tem 2 cubinhos de comprimento, 2 de largura e 2 de altura, sem vazios. Quantos cubinhos há?',
    [4, 6, 8],
    null,
    'Diferencie cubos, faces e vistas; confira o que pode ficar escondido.',
    [],
    [],
  ],
  [
    'Um bloco tem 3 cubinhos de comprimento, 2 de largura e 2 de altura, sem vazios. Quantos cubinhos há?',
    [6, 8, 12],
    null,
    'Diferencie cubos, faces e vistas; confira o que pode ficar escondido.',
    [],
    [],
  ],
  [
    'Um bloco tem 4 cubinhos de comprimento, 2 de largura e 2 de altura, sem vazios. Quantos cubinhos há?',
    [8, 10, 12, 16, 18],
    null,
    'Diferencie cubos, faces e vistas; confira o que pode ficar escondido.',
    [],
    [],
  ],
  [
    'Um bloco tem 5 cubinhos de comprimento, 2 de largura e 2 de altura, sem vazios. Quantos cubinhos há?',
    [9, 10, 12, 14, 20],
    null,
    'Diferencie cubos, faces e vistas; confira o que pode ficar escondido.',
    [],
    [],
  ],
  [
    'Uma seta aponta para cima. Quantos quartos de volta no mesmo sentido a trazem à direção inicial?',
    [1, 2, 3, 4, 8],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Um grupo tem 8 participantes; 2 usam somente A e os demais somente B. Quantos usam B?',
    [5, 6, 7],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Um grupo tem 6 participantes; 3 usam somente A e os demais somente B. Quantos usam B?',
    [3, 2, 4],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Um grupo tem 8 participantes; 4 usam somente A e os demais somente B. Quantos usam B?',
    [3, 4, 5, 2, 6],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Um grupo tem 10 participantes; 5 usam somente A e os demais somente B. Quantos usam B?',
    [4, 6, 5, 3, 7],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Há 2 símbolos e 6 molduras. Cada símbolo pode usar qualquer moldura. Quantos pares diferentes existem?',
    [2, 8, 12],
    null,
    'Defina o que distingue dois resultados e organize os casos sem repetição.',
    [],
    [],
  ],
  [
    'Há 3 símbolos e 3 molduras. Cada símbolo pode usar qualquer moldura. Quantos pares diferentes existem?',
    [3, 6, 9],
    null,
    'Defina o que distingue dois resultados e organize os casos sem repetição.',
    [],
    [],
  ],
  [
    'Há 4 símbolos e 4 molduras. Cada símbolo pode usar qualquer moldura. Quantos pares diferentes existem?',
    [4, 8, 12, 16, 17],
    null,
    'Defina o que distingue dois resultados e organize os casos sem repetição.',
    [],
    [],
  ],
  [
    'Há 5 símbolos e 5 molduras. Cada símbolo pode usar qualquer moldura. Quantos pares diferentes existem?',
    [5, 10, 20, 25, 26],
    null,
    'Defina o que distingue dois resultados e organize os casos sem repetição.',
    [],
    [],
  ],
  [
    'Um trajeto tem 2 passos para a direita e 2 para cima, sem voltas. Quantos passos tem?',
    [3, 4, 5],
    null,
    'Marque partida, destino e movimentos permitidos antes de contar.',
    [],
    [],
  ],
  [
    'Um trajeto tem 3 passos para a direita e 2 para cima, sem voltas. Quantos passos tem?',
    [5, 4, 6, 3, 7],
    null,
    'Marque partida, destino e movimentos permitidos antes de contar.',
    [],
    [],
  ],
  [
    'Um trajeto tem 4 passos para a direita e 2 para cima, sem voltas. Quantos passos tem?',
    [5, 6, 7, 4, 8],
    null,
    'Marque partida, destino e movimentos permitidos antes de contar.',
    [],
    [],
  ],
  [
    'Todos os cartões triangulares são listrados. Um cartão é triangular. O que se pode concluir?',
    [],
    null,
    'Confira cada pista sem trocar possível por necessário.',
    [],
    [],
  ],
  [
    'Uma tabela tem frequências 2, 6 e 3 em categorias exclusivas. Qual é o total?',
    [10, 12, 11],
    null,
    'Leia categorias, unidade e escala antes de comparar números.',
    [],
    [],
  ],
  [
    'Uma tabela tem frequências 3, 3 e 3 em categorias exclusivas. Qual é o total?',
    [9, 8, 10],
    null,
    'Leia categorias, unidade e escala antes de comparar números.',
    [],
    [],
  ],
  [
    'Uma tabela tem frequências 4, 4 e 3 em categorias exclusivas. Qual é o total?',
    [10, 12, 9, 11, 13],
    null,
    'Leia categorias, unidade e escala antes de comparar números.',
    [],
    [],
  ],
  [
    'Uma tabela tem frequências 5, 5 e 3 em categorias exclusivas. Qual é o total?',
    [12, 14, 11, 15, 13],
    null,
    'Leia categorias, unidade e escala antes de comparar números.',
    [],
    [],
  ],
  [
    'Há 2 caixas com 6 peças em cada. Quantas peças há ao todo?',
    [2, 8, 12],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Há 3 caixas com 3 peças em cada. Quantas peças há ao todo?',
    [3, 6, 9],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Há 4 caixas com 4 peças em cada. Quantas peças há ao todo?',
    [4, 8, 12, 16, 17],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Há 5 caixas com 5 peças em cada. Quantas peças há ao todo?',
    [5, 10, 20, 25, 26],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Calcule 1227+2368, mostrando as trocas entre ordens.',
    [],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Calcule 1237+2338, mostrando as trocas entre ordens.',
    [3574, 3576, 3575],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Calcule 1247+2348, mostrando as trocas entre ordens.',
    [3595, 3585, 3605, 3495, 3695],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Calcule 1257+2358, mostrando as trocas entre ordens.',
    [3605, 3615, 3625, 3515, 3715],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Calcule 22×16 decompondo o segundo fator em 10+6.',
    [351, 352, 353],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Calcule 23×13 decompondo o segundo fator em 10+3.',
    [299, 298, 300],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Calcule 24×14 decompondo o segundo fator em 10+4.',
    [326, 346, 336, 236, 436],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Calcule 25×15 decompondo o segundo fator em 10+5.',
    [365, 385, 275, 375, 475],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Qual é o quociente inteiro de 1046 dividido por 7?',
    [149, 148, 150],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Qual é o quociente inteiro de 1063 dividido por 7?',
    [150, 151, 152],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Qual é o quociente inteiro de 1084 dividido por 7?',
    [153, 155, 152, 156, 154],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Qual é o quociente inteiro de 1105 dividido por 7?',
    [157, 156, 158, 155, 159],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    '2 metros correspondem a quantos centímetros?',
    [199, 200, 201],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    '3 metros correspondem a quantos centímetros?',
    [299, 301, 300],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    '4 metros correspondem a quantos centímetros?',
    [4, 400, 40, 4000, 500],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    '5 metros correspondem a quantos centímetros?',
    [5, 50, 500, 5000, 600],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Hoje é segunda-feira. Que dia da semana será daqui a 16 dias?',
    [],
    null,
    'A cada 7 dias volta a ser segunda-feira. Separe as semanas inteiras e veja quantos dias sobram.',
    ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira'],
    [],
  ],
  [
    'Hoje é segunda-feira. Que dia da semana será daqui a 18 dias?',
    [],
    null,
    'A cada 7 dias volta a ser segunda-feira. Separe as semanas inteiras e veja quantos dias sobram.',
    ['Segunda-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'],
    [],
  ],
  [
    'Hoje é segunda-feira. Que dia da semana será daqui a 24 dias?',
    [],
    null,
    'A cada 7 dias volta a ser segunda-feira. Separe as semanas inteiras e veja quantos dias sobram.',
    ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira'],
    [],
  ],
  [
    'Hoje é segunda-feira. Que dia da semana será daqui a 34 dias?',
    [],
    null,
    'A cada 7 dias volta a ser segunda-feira. Separe as semanas inteiras e veja quantos dias sobram.',
    ['Segunda-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo'],
    [],
  ],
  [
    'Qual é o maior número de três algarismos formado usando 0, 2 e 3 uma única vez?',
    [],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Qual é o maior número de três algarismos formado usando 0, 3 e 4 uma única vez?',
    [],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Qual é o maior número de três algarismos formado usando 0, 4 e 5 uma única vez?',
    [540, 504, 450, 405, 54],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Qual é o maior número de três algarismos formado usando 0, 5 e 6 uma única vez?',
    [605, 650, 560, 506, 65],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Um polígono convexo tem 5 lados. Em quantos triângulos ele se divide ao traçar todas as diagonais a partir de um vértice?',
    [3, 2, 4],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Um polígono convexo tem 6 lados. Em quantos triângulos ele se divide ao traçar todas as diagonais a partir de um vértice?',
    [3, 5, 4],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Um polígono convexo tem 7 lados. Em quantos triângulos ele se divide ao traçar todas as diagonais a partir de um vértice?',
    [3, 4, 5, 6, 7],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Um polígono convexo tem 8 lados. Em quantos triângulos ele se divide ao traçar todas as diagonais a partir de um vértice?',
    [4, 5, 6, 7, 8],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Você distribui 3 peças em 2 caixas. Qual é a menor quantidade que alguma caixa certamente terá, ou mais?',
    [],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Você distribui 4 peças em 3 caixas. Qual é a menor quantidade que alguma caixa certamente terá, ou mais?',
    [],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Você distribui 5 peças em 4 caixas. Qual é a menor quantidade que alguma caixa certamente terá, ou mais?',
    [1, 2, 3, 4, 5],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Você distribui 6 peças em 5 caixas. Qual é a menor quantidade que alguma caixa certamente terá, ou mais?',
    [1, 2, 3, 4, 5],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Antes de montar, as peças têm, respectivamente, 5, 1, 6 unidades. Quantas unidades há ao todo? Conte todas as camadas.',
    [11, 13, 12],
    null,
    'Represente as quantidades e identifique a pergunta.',
    [],
    [],
  ],
  [
    'Cubra o alvo com todas as peças, sem sobreposição e sem espaços vazios.',
    [],
    null,
    'Procure os cantos e as bordas do alvo.',
    [],
    [],
  ],
  [
    'Duas construções diferentes podem ter a mesma vista de frente? Mostre um exemplo e diga qual outra informação ajudaria a distingui-las.',
    [],
    null,
    'Teste um caso pequeno e registre sua estratégia.',
    [],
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
  normal.hidden = true
  hint.hidden = true
  feedback.hidden = false
  feedback.className = 'feedback ' + (ok ? 'good' : '')
  feedback.innerText = t
}
const games = [
  [
    'A caixa dos pares',
    [0, 1, 3, 5],
    [2, 7, 8],
    [4, 11],
    'Cada par tem duas meias. Separe os pares e faça a contagem.',
    'Conte os grupos e descubra quantos objetos cabem em cada um.',
  ],
  [
    'A corrida dos ponteiros',
    [49],
    [50],
    [51, 52],
    'Mova o ponteiro de cinco em cinco minutos.',
    'Cada marca maior vale cinco minutos. Conte a partir das nove.',
  ],
  [
    'A pista dos saltos',
    [23, 41],
    [42],
    [43, 44],
    'Leve o peão até o fim da pista com saltos iguais.',
    'O início já conta como primeiro termo.',
  ],
  [
    'A fita em seis partes',
    [57],
    [58],
    [59, 60],
    'Escolha o comprimento dos pedaços. Eles precisam cobrir a fita inteira.',
    'As seis partes têm a mesma medida. Junte todas para conferir.',
  ],
  [
    'Os pratos do mercado',
    [30, 31],
    [37, 38],
    [39, 40],
    'Mude as cargas e compare os dois pratos.',
    'Os pratos ficam na mesma altura quando os totais são iguais.',
  ],
  [
    'O bloco escondido',
    [77, 134],
    [78, 135],
    [79, 80],
    'Complete as duas camadas do bloco.',
    'Olhe por baixo do topo. Não deixe cubos escondidos fora da conta.',
  ],
  [
    'Gira e confere',
    [28],
    [136],
    [81],
    'Gire um quarto de volta por vez.',
    'Compare duas posições. O que permanece igual?',
  ],
  [
    'O chão e a cerca',
    [27, 73, 74, 75, 76],
    [69, 70],
    [71, 72],
    'Cubra o chão com ladrilhos inteiros.',
    'Passe uma fita só pela borda. Não conte o interior.',
  ],
  [
    'A fábrica de combinações',
    [10, 13],
    [86, 87],
    [88, 89],
    'Escolha um item de cada grupo e guarde os pares diferentes.',
    'Cada linha combina uma opção com todas as colunas.',
  ],
  [
    'A trilha das setas',
    [29],
    [90],
    [91, 92],
    'Mova a peça pelo mapa seguindo as colunas numeradas.',
    'Use as setas para visitar a estrela. Observe quantos passos deu.',
  ],
  [
    'A mesa de pesquisa',
    [32, 14, 17],
    [15, 16, 18, 19, 94, 95],
    [96, 97],
    'Cruze uma linha com uma coluna para descobrir o valor.',
    'Veja se a pergunta pede uma parte ou o total.',
  ],
  [
    'As pistas da fila',
    [6, 45],
    [46, 47, 48],
    [93],
    'Observe os vizinhos e os espaços que ficam entre eles.',
    'Marque somente quem está antes da estrela.',
  ],
  [
    'Quatro partes do todo',
    [61],
    [62],
    [63, 64],
    'Divida a coleção em quatro grupos iguais.',
    '25% é uma das quatro partes iguais do total.',
  ],
  [
    'O mosaico de duas cores',
    [65],
    [66],
    [67, 68],
    'Copie o motivo inteiro, mantendo as duas cores.',
    'Se dobrar um grupo, dobre o outro também.',
  ],
  [
    'A última peça',
    [130],
    [131],
    [132, 133],
    'Tente deixar a caixa mais cheia com o mínimo de peças.',
    'Coloque uma em cada caixa. Onde vai a última?',
  ],
  [
    'Os dois clubes',
    [82],
    [83],
    [84, 85],
    'Cada participante usa um único crachá. Separe os grupos.',
    'As pessoas de A e as de B formam a turma inteira.',
  ],
  [
    'O cofre das centenas',
    [33],
    [34],
    [35, 36],
    'Monte o código do cofre com placas, barras e cubinhos.',
    'Cada posição vale dez vezes a posição à direita.',
  ],
  [
    'A encomenda das caixas',
    [98, 99],
    [9, 12],
    [100, 101],
    'Separe as encomendas em caixas com a mesma quantidade.',
    'Use grupos iguais e confira multiplicando.',
  ],
  [
    'A central de trocas',
    [102],
    [103],
    [104, 105],
    'Troque dez unidades por uma dezena. O valor continua igual.',
    'Observe a coluna que recebe a troca antes de somar.',
  ],
  [
    'O painel de produtos',
    [106],
    [107],
    [108, 109],
    'Divida o painel em duas regiões.',
    'Some as duas partes para reconstruir o retângulo.',
  ],
  [
    'Lotes e sobras',
    [20, 21, 22, 24],
    [110, 111],
    [112, 113],
    'Separe as fichas sem perder nenhuma.',
    'O resto precisa ser menor do que o tamanho de um lote.',
  ],
  [
    'A régua que perdeu o zero',
    [25, 26, 53, 54],
    [55, 56, 114, 115],
    [116, 117],
    'Use a unidade que corresponde ao que você mede.',
    'Um metro inteiro equivale a cem centímetros.',
  ],
  [
    'De segunda a segunda',
    [118],
    [119],
    [120, 121],
    'Separe as semanas inteiras e ande os dias que sobram.',
    'Cada sete dias levam você ao mesmo dia da semana.',
  ],
  [
    'A maior senha',
    [122],
    [123],
    [124, 125],
    'Ponha as cartas em ordem. Use cada uma só uma vez.',
    'A maior carta vale mais na posição das centenas.',
  ],
  [
    'O leque de triângulos',
    [126],
    [127],
    [128, 129],
    'Abra um leque de diagonais a partir do ponto dourado.',
    'Conte os triângulos, não apenas as linhas que traçou.',
  ],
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
  const b = { n: 0, m: 0, k: 0, l: 0, a: [], b: [], v: [], pieces: [], pick: 0 }
  if (i === 30) {
    b.n = 2
    b.m = 3
  }
  if (i === 28) b.n = 1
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
  normal.hidden = false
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

  home.innerHTML = `<div class="mapTop"><div><strong>Matemática · Construtor · Básico</strong><h1>Mapa de atividades</h1></div>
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
  feedback.hidden = true
  hint.hidden = !hint.hidden
  normal.hidden = !hint.hidden
  if (!hint.hidden) {
    helped = true
    pose(1)
    remember()
  } else pose(0)
  bulb.setAttribute('aria-pressed', String(!hint.hidden))
  fit()
}
function repeatQ() {
  normal.hidden = false
  hint.hidden = true
  feedback.hidden = true
  pose(0)
  bulb.setAttribute('aria-pressed', 'false')
}
function speak(brief = false) {
  if (!narracao) return
  const words = [normal, hint, feedback].filter((el) => !el.hidden).map((el) => el.innerText)
  if (!brief && !won)
    words.push(
      instruction.innerText,
      ...Array.from(answer.children, (b) => b.innerText.replace(/\n/g, ' ')),
    )
  send({
    type: 'narrate',
    text: words
      .join('. ')
      .replace(/×/g, ' vezes ')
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
function finish(detail) {
  won = true
  pose(2)
  board.inert = true
  answer.inert = true
  remember()
  stats()
  const j = cardMode ? choice : picked
  if (options.length) get('op' + j)?.classList.add('right')
  detail = why || detail || hint.innerText
  book.cases[i].detail = detail
  remember()
  if (i === 136) detail = 'A vista de cima revela os cubos que ficaram escondidos atrás dos outros.'
  if (i === 135)
    detail = 'As três peças cobrem duas camadas de seis cubos, sem espaços nem sobreposição.'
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
// Calcula o que foi construído a partir das peças da criança.
function responseValue() {
  const j = cardMode ? choice : picked
  if (options.length) return options[j]
  if (i === 10 || i === 13) return s.a.length
  if (i === 33) return 100 * s.n + 10 * s.m + s.k
  if (i === 102)
    return data[i][0]
      .match(/\d+/g)
      .slice(0, 2)
      .reduce((sum, x) => sum + Number(x), 0)
  if (i === 122 || i === 123) return Number(s.a.join(''))
  if (i === 130 || i === 131) return Math.max(...s.a.map((x) => s.a.filter((y) => x === y).length))
  return s.n
}
function wrongAnswer(message) {
  const j = cardMode ? choice : picked
  attempts++
  remember()
  get('op' + j)?.classList.add('bad')
  pose(1)
  msg((cardMode ? explainCard(options[j]) : explainPlay(options[j])) || message || hint.innerText)
}
function verify() {
  if (trial) return backCard()
  if (won) return next()
  const j = cardMode ? choice : picked
  if (!cardMode && need) {
    pose(1)
    return msg(need)
  }
  if (options.length && j == null)
    return msg(
      cardMode ? 'Escolha uma das cinco alternativas.' : 'Escolha uma resposta para conferir.',
    )
  if (options.length && target != null && j !== target) return wrongAnswer()
  get('play').inert = true
  check.innerText = 'Conferindo…'
  send({ type: 'submit', id: i, answer: String(responseValue()), helped, pieces: s.pieces })
}
function result({ error, passed, feedback, lab }) {
  get('play').inert = false
  check.innerText = 'Conferir'
  if (error) return msg('Não consegui salvar. Confira a conexão e toque em Conferir de novo.')
  if (!passed) return wrongAnswer(feedback)
  if (lab) activeLabs.add(i)
  finish(feedback)
}

function explainCard(val) {
  // Nos dias da semana, cada alternativa tem o seu recado, que vem com a correção.
  if (i >= 118 && i <= 121) return ''
  if (i === 4)
    return {
      3: 'São três rodas por triciclo. Ainda faltam os outros quatro.',
      5: 'Você contou os triciclos. Agora conte as rodas de cada um.',
      8: 'Você juntou 5 e 3. Há três rodas em cada um dos cinco grupos.',
      10: 'Com duas rodas por veículo seriam dez. Quantas tem um triciclo?',
    }[val]
  if (i === 39 || i === 40 || i === 71 || i === 72 || i === 84 || i === 85) return explainPlay(val)
  if (i === 67 || i === 68) return 'Conte as peças escuras em cada cópia do conjunto.'
  if (i === 91 || i === 92)
    return 'Conte os passos para a direita e depois os dois passos para cima.'
  const extra =
    {
      4: 'São cinco triciclos com três rodas cada. Some cinco grupos de três.',
      11: 'Há quatro pães em cada uma das cinco fileiras.',
      51: 'O ponteiro longo percorre cinco minutos a cada marca grande.',
      52: 'Sete intervalos de cinco minutos separam o começo do fim.',
      43: 'O 4 já ocupa a primeira posição. São três saltos de três.',
      44: 'O 5 já ocupa a primeira posição. São três saltos de três.',
      39: 'Some sua escolha a 4. Precisa chegar a 8.',
      40: 'Somando sua escolha a 5, você precisa chegar a 10.',
      81: 'Dois quartos formam meia volta. Continue até a seta apontar para cima de novo.',
      93: 'A regra vale para todo triângulo. Procure a conclusão que ela garante.',
    }[i] || hint.innerText
  if (i >= 59 && i <= 60)
    return (
      'Se fossem ' +
      val +
      ' cm, as seis partes dariam ' +
      6 * val +
      ' cm. Compare com a fita inteira.'
    )
  if (i >= 63 && i <= 64)
    return 'Quatro grupos de ' + val + ' somam ' + 4 * val + '. Compare com o total.'
  if (i >= 79 && i <= 80 && val === correct / 2)
    return 'Você contou uma das camadas. Há outra inteira embaixo.'
  if (i >= 71 && i <= 72 && val === correct / 2)
    return 'Esses são dois lados. Faltam os dois lados opostos.'
  if (i === 112 || i === 113) {
    const left = +data[i][0].match(/\d+/)[0] - 7 * val
    return left < 0
      ? 'Esses grupos pedem ' + -left + ' unidades a mais do que há.'
      : 'Ainda sobrariam ' + left + ' unidades. Dá para formar outro grupo de sete.'
  }
  if (i === 132 || i === 133)
    return val < 2
      ? 'Depois de pôr uma em cada caixa, sobra uma peça.'
      : 'Dá para diminuir a pilha mais alta. Ponha uma em cada caixa antes de repetir.'
  if (i === 93)
    return {
      'É azul': 'A regra só fala de listras. Não sabemos a cor.',
      'É liso': 'Um cartão liso não teria as listras exigidas.',
      'É quadrado': 'O enunciado já diz que o cartão é triangular.',
      'Não dá para saber': 'Sabemos que a regra vale para todos os cartões triangulares.',
    }[val]
  if (i === 88 || i === 89) return 'Complete uma linha por símbolo, usando todas as molduras.'
  if (i === 96 || i === 97)
    return 'As categorias não se repetem. Some as três frequências, incluindo a última.'
  if (i === 116 || i === 117)
    return 'Há 100 centímetros em cada metro. Confira quantos grupos você juntou.'
  if (i === 128 || i === 129)
    return 'Não confunda as linhas com as regiões. Conte cada triângulo entre as linhas vizinhas.'
  if (i === 104 || i === 105)
    return 'Confira o transporte de dezenas. Quando surgir um grupo de dez, registre uma unidade na coluna seguinte.'
  if (i === 124 || i === 125)
    return 'Compare da esquerda para a direita. Use todos os algarismos e deixe o maior nas centenas.'
  return 'Você escolheu ' + val + '. ' + extra
}
function optionsFor(v, count) {
  let pool
  if (i >= 122 && i <= 125) {
    const [a, b, c] = String(v)
    pool = [a + c + b, b + a + c, b + c + a, c + a + b].map(Number)
  } else if (i >= 63 && i <= 64) pool = [v / 5, 2 * v, 3 * v, 4 * v]
  else if (i >= 116 && i <= 117) pool = [v / 100, v / 10, v * 10, v + 100]
  else if (i >= 104 && i <= 105) pool = [v - 10, v + 10, v - 100, v + 100]
  else if (i >= 108 && i <= 109) pool = [v - 10, v + 10, v - 100, v + 100]
  else if (i >= 35 && i <= 36) pool = [v - 200, v - 20, v + 2, v + 20]
  else if (i === 51 || i === 52) pool = [v - 10, v - 5, v + 5, v + 10]
  else if (i === 26) pool = v === 250 ? [25, 2500] : [2.5, 25]
  else if (i === 4) pool = [3, 5, 8, 10]
  else pool = [v - 1, v + 1, v - 2, v + 2, v / 2, 2 * v, v + 3, v + 4]
  const wrong = [...new Set(pool.filter((t) => t !== v && t >= 0))].slice(0, count - 1)
  wrong.splice((game * 3 + round + i) % count, 0, v)
  return wrong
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
function explainPlay(value) {
  if (i >= 118 && i <= 121) return ''
  const [x, y] = data[i][0].match(/\d+/g)?.map(Number) || []
  if (i === 0)
    return value === 6
      ? 'Você contou os pares. Cada um tem duas meias. Conte as peças de cada par.'
      : 'Conte duas meias por par. Use a outra forma de organizar para conferir.'
  if (i === 2) return 'Você separou três grupos de dez. Experimente somar 10 + 10 + 10.'
  if (i === 6) return 'Um espaço liga duas pessoas vizinhas. Depois da última não há outro espaço.'
  if (i === 9 || i === 12)
    return (
      'Se cada um recebesse ' +
      value +
      ', seriam ' +
      value * (i === 9 ? 3 : 8) +
      ' itens. Compare com a quantidade inicial.'
    )
  if (i === 20 || i === 22)
    return value * 4 > 17
      ? 'Esses grupos precisariam de ' + value * 4 + ' fichas. Você só tem 17.'
      : 'Depois de montar esses grupos ainda restariam ' +
          (17 - value * 4) +
          ' fichas. Cabe mais um grupo?'
  if (i === 21)
    return (
      'Com ' +
      value +
      ' fichas para cada pessoa, seriam distribuídas ' +
      value * 4 +
      '. Compare com as 17 fichas.'
    )
  if (i === 24)
    return 'A reserva mostra o que ficou de fora dos grupos. Conte só as fichas que sobraram.'
  if (i === 25)
    return value === 'Litro'
      ? 'O litro mede capacidade. Qual instrumento mede a distância entre as paredes?'
      : 'O quilograma mede massa. Qual instrumento mede comprimento?'
  if (i === 26)
    return 'Um quilo vale mil gramas. O pacote pesa um quarto de quilo. Observe a unidade pedida.'
  if (i === 27)
    return (
      'Confira a sua área linha por linha. Há ' +
      range(6)
        .map((r) => s.a.filter((j) => Math.floor(j / 6) === r).length)
        .join(' + ') +
      ' ladrilhos.'
    )
  if (i === 29) return 'Suba em linha reta a partir do ponto. Você escolheu a coluna ' + value + '.'
  if (i === 30)
    return (
      'Compare as caixas. Há ' +
      s.n +
      ' no prato esquerdo e ' +
      s.m +
      ' no direito. Todas têm a mesma massa.'
    )
  if (i === 31)
    return 'As massas são 4, 6 e ' + (11 - s.n) + '. Observe se o maior valor aparece duas vezes.'
  if (i === 32)
    return (
      'Siga a linha ' +
      'AB'[Math.floor(s.n / 3)] +
      ' até a coluna ' +
      (1 + (s.n % 3)) +
      '. Leia só aquela célula.'
    )
  if (i >= 37 && i <= 40)
    return x + ' + ' + value + ' dá ' + (x + value) + '. O outro prato pede ' + y + '.'
  if (i >= 41 && i <= 44)
    return 'O primeiro termo é ' + x + '. Faça três saltos de três, contando a primeira posição.'
  if (i >= 53 && i <= 56)
    return (
      'Se a fita medisse ' +
      value +
      ' cm e começasse em ' +
      x +
      ', terminaria em ' +
      (x + value) +
      '. Ela termina em ' +
      y +
      '.'
    )
  if (i >= 57 && i <= 60)
    return (
      'Seis partes de ' + value + ' cm formam ' + value * 6 + ' cm. O total pedido é ' + x + ' cm.'
    )
  if (i >= 61 && i <= 64)
    return 'Quatro vezes ' + value + ' dá ' + value * 4 + '. Compare com o total de ' + y + '.'
  if (i >= 69 && i <= 72)
    return (
      'Percorra os quatro lados. O contorno mede ' + x + ' + ' + y + ' + ' + x + ' + ' + y + ' cm.'
    )
  if (i >= 77 && i <= 80)
    return 'A base tem duas fileiras de ' + x + ' cubos. Quantas bases iguais cabem no bloco?'
  if (i >= 82 && i <= 85)
    return (
      'Com ' +
      y +
      ' no grupo A e ' +
      value +
      ' no B, teríamos ' +
      (y + value) +
      ' pessoas. A turma tem ' +
      x +
      '.'
    )
  if (i >= 110 && i <= 113) return explainCard(value)
  if (i >= 126 && i <= 129)
    return (
      'O ponto dourado liga-se a ' +
      (x - 3) +
      ' vértices não vizinhos. Conte os espaços entre as linhas, incluindo as bordas.'
    )
  return hint.innerText
}
function smartOptions(v, count) {
  const [x, y] = data[i][0].match(/\d+/g)?.map(Number) || []
  const pools = {
    0: [6, 18],
    2: [13, 20],
    4: [3, 5, 8, 10],
    6: [8, 9],
    8: [7, 9],
    11: [5, 9, 16, 24],
    28: [1, 4],
    81: [1, 2, 3, 8],
  }
  let pool = pools[i]
  if (i >= 39 && i <= 40) pool = [y, x + y, y + 1, v - 1, v + 1]
  if (i >= 43 && i <= 44) pool = [x + 3, x + 6, x + 12, x * 3]
  if (i >= 63 && i <= 64) pool = [y / 2, y, (y * 3) / 4, 25, 4]
  if (i >= 69 && i <= 72) pool = [x + y, x * y, x, y * 3, v + 2, v + 4]
  if (i >= 73 && i <= 76) pool = [x + y, 2 * (x + y), v - 1, v + 1]
  if (i >= 77 && i <= 80) pool = [2 * x, 2 * x + 2, x + 4, 2 * (x + 2), v + 2, v * 2, v + 4]
  if ((i >= 86 && i <= 89) || (i >= 98 && i <= 101))
    pool = [x + y, x, y, 2 * x + 2 * y, v - x, v + 1, v + 2, v - 1]
  if (i >= 128 && i <= 129) pool = [x - 3, x - 1, x, x - 4]
  if (i >= 132 && i <= 133) pool = [1, 3, 4, 5]
  if (!pool) return optionsFor(v, count)
  const valid = [...new Set(pool.filter((t) => t !== v && t >= 0))].slice(0, count - 1)
  if (valid.length < count - 1) return optionsFor(v, count)
  return valid.concat(v).sort((a, b) => a - b)
}
function paintRow(j, width) {
  const cells = range(width).map((k) => j * width + k)
  s.a = cells.every((k) => s.a.includes(k))
    ? s.a.filter((k) => !cells.includes(k))
    : [...new Set([...s.a, ...cells])]
  change()
}
function frame(q, ins, tip, html, opts, unit) {
  cardMode = round === 2 && !trial
  options = opts.slice()
  target = correct
  pose(0)
  board.inert = false
  answer.inert = false
  check.classList.remove('passed')
  check.innerText = trial ? 'Voltar ao cartão' : 'Conferir'
  bulb.disabled = false
  bulb.setAttribute('aria-pressed', 'false')
  if (data[i][1].length) options = data[i][1]
  else if (!options.length && i !== 135 && correct !== null) {
    options = smartOptions(correct, cardMode ? 5 : 3)
    target = options.indexOf(correct)
  }
  if (cardMode && i === 93) {
    options = ['É azul', 'É liso', 'É listrado', 'É quadrado', 'Não dá para saber']
    target = 2
  }
  if ((!cardMode && model === 'direct') || trial) {
    options = []
    target = null
  }
  const selected = cardMode ? choice : picked
  question.innerText = cardMode ? 'Cartão de desafio' : trial ? 'Teste sua ideia' : ''
  instruction.innerText = cardMode ? '' : ins
  hint.innerText = tip || games[game][5]
  normal.innerText = q
  board.innerHTML = cardMode ? diagram() : html
  board.classList.toggle('cardFace', cardMode)
  answer.className = cardMode ? 'row letters' : 'row'
  answer.classList.toggle(
    'long',
    options.some((t) => String(t).length > 10),
  )
  answer.innerHTML = options
    .map(
      (t, j) =>
        '<button id="op' +
        j +
        '" aria-pressed="' +
        (selected === j) +
        '" class="' +
        (selected === j ? 'on' : '') +
        '" onclick="selectAnswer(' +
        j +
        ')">' +
        (cardMode ? '<b>' + 'ABCDE'[j] + '</b> ' : '') +
        (typeof t === 'number' ? String(t).replace('.', ',') + (unit ? ' ' + unit : '') : t) +
        '</button>',
    )
    .join('')
  get('tray').innerHTML = cardMode ? btn('Testar no brinquedo', 'openTest()') : ''
  board.querySelectorAll('button').forEach((el, j) => {
    const label = el.getAttribute('aria-label') || ''
    if (label.startsWith('Posição ') && el.textContent.trim().length > 1)
      el.removeAttribute('aria-label')
    if (!el.hasAttribute('aria-label') && ['', '·', '✓'].includes(el.textContent.trim()))
      el.setAttribute('aria-label', 'Casa ' + (j + 1))
  })
  fit()
}
function pose(n) {
  zappy.src = pics[n]
}
