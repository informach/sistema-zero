const data = [
  [
    'O gato é mais pesado que o coelho. O coelho é mais pesado que o hamster. Qual é o mais leve dos três?',
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Com várias comparações de dois em dois, dá para colocar tudo em ordem.',
    ],
    ['O hamster', 'O coelho', 'O gato'],
    [],
    'choice',
    'Quem é mais pesado?',
    [],
  ],
  [
    'A caixa azul é mais pesada que a vermelha. A caixa verde é mais leve que a vermelha. Coloque em ordem, da mais pesada para a mais leve.',
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Com várias comparações de dois em dois, dá para colocar tudo em ordem.',
    ],
    ['Vermelha, azul, verde', 'Azul, vermelha, verde', 'Azul, verde, vermelha'],
    [],
    'choice',
    'Quem é mais pesado?',
    [],
  ],
  [
    'Quatro pacotes têm pesos diferentes. Com uma balança de dois pratos, quantas pesagens bastam para descobrir o mais pesado, comparando o vencedor de cada pesagem com o próximo pacote?',
    [3, 2, 4],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Com várias comparações de dois em dois, dá para colocar tudo em ordem.',
    ],
    [],
    [],
    'numeric',
    'Quem é mais pesado?',
    [],
  ],
  [
    'Numa balança, o urso é mais pesado que a boneca. Em outra, a boneca e o carrinho ficam equilibrados. Comparando o urso com o carrinho:',
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Com várias comparações de dois em dois, dá para colocar tudo em ordem.',
    ],
    ['O urso é mais pesado', 'O carrinho é mais pesado', 'Ficam equilibrados'],
    [],
    'choice',
    'Quem é mais pesado?',
    [],
  ],
  [
    'Três amigos se pesaram em duplas: Ana e Bia juntas pesam 60 quilos, Bia e Caio juntos pesam 70 quilos, Ana e Caio juntos pesam 66 quilos. Quem é o mais pesado?',
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Com várias comparações de dois em dois, dá para colocar tudo em ordem.',
    ],
    ['Ana', 'Caio', 'Bia'],
    [],
    'choice',
    'Quem é mais pesado?',
    [],
  ],
  [
    'Na balança, 2 caixas A equilibram 3 caixas B. Qual caixa é mais pesada?',
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Com várias comparações de dois em dois, dá para colocar tudo em ordem.',
    ],
    ['A caixa A', 'A caixa B', 'Pesam igual'],
    [],
    'choice',
    'Quem é mais pesado?',
    [],
  ],
  [
    'Entre 3 pedras, uma é mais pesada que as outras duas, que pesam igual. Com uma balança de dois pratos, qual é o menor número de pesagens para achar a mais pesada?',
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Com várias comparações de dois em dois, dá para colocar tudo em ordem.',
    ],
    ['1 pesagem', '2 pesagens', '3 pesagens'],
    [],
    'choice',
    'Quem é mais pesado?',
    [],
  ],
  [
    "Duda diz: 'o livro é mais pesado que o caderno, e o caderno é mais pesado que o livro'. O que há de errado?",
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Com várias comparações de dois em dois, dá para colocar tudo em ordem.',
    ],
    [
      'Está certo se os dois pesarem igual',
      'As duas frases não podem ser verdadeiras ao mesmo tempo',
      'Nada; depende da balança',
    ],
    [],
    'choice',
    'Quem é mais pesado?',
    [],
  ],
  [
    'Coloque em ordem os passos para descobrir um peso escondido numa balança equilibrada.',
    [],
    null,
    ['O que você faz primeiro?', 'O primeiro passo é ver o que há em cada prato.'],
    [
      'Tirar dos dois pratos o que é igual',
      'Ver o que sobrou do lado do objeto desconhecido',
      'Somar os pesos que sobraram do outro lado',
      'Ver o que há em cada prato',
    ],
    [],
    'ordering',
    'Quem é mais pesado?',
    [],
  ],
  [
    'Explique por que tirar uma bala de cada pacote mantém a balança equilibrada.',
    [],
    'Os dois pacotes pesavam o mesmo. Se tiro uma bala de cada um, tiro o mesmo peso dos dois lados. O que era igual continua igual, então a balança fica equilibrada. Só desequilibraria se eu tirasse de um lado só.',
    [
      'Comece dizendo qual ideia você usou.',
      'Mostre um exemplo ou uma conta que ajude a entender.',
    ],
    [],
    [],
    'justification',
    'Quem é mais pesado?',
    [
      'Usa bem a ideia da missão: fazer o mesmo nos dois lados.',
      'Mostra um exemplo ou uma conta.',
      'Termina respondendo à pergunta.',
    ],
  ],
  [
    'Um tabuleiro de 4 por 6 quadradinhos será coberto com peças de 2 quadradinhos (dominós). Quantas peças são necessárias?',
    [6, 24, 12],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Cobrir uma região é encaixar peças sem sobrepor e sem deixar buracos.',
    ],
    [],
    [],
    'numeric',
    'Cobrir sem deixar buracos',
    [],
  ],
  [
    'Um tabuleiro de 3 por 3 pode ser coberto só com dominós de 2 quadradinhos?',
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Cobrir uma região é encaixar peças sem sobrepor e sem deixar buracos.',
    ],
    ['Sim, com 4 dominós', 'Não, porque 9 é ímpar', 'Sim, com 5 dominós'],
    [],
    'choice',
    'Cobrir sem deixar buracos',
    [],
  ],
  [
    'Um retângulo de 6 por 4 será coberto com quadrados de 2 por 2. Quantos quadrados cabem?',
    [5, 6, 7],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Cobrir uma região é encaixar peças sem sobrepor e sem deixar buracos.',
    ],
    [],
    [],
    'numeric',
    'Cobrir sem deixar buracos',
    [],
  ],
  [
    'Um piso de 5 por 5 será coberto com quadrados de 2 por 2. O que acontece?',
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Cobrir uma região é encaixar peças sem sobrepor e sem deixar buracos.',
    ],
    ['Cabe certinho, com 7 peças', 'Cabe certinho, com 6 peças', 'Sobra um pedaço sem cobrir'],
    [],
    'choice',
    'Cobrir sem deixar buracos',
    [],
  ],
  [
    'Uma mesa retangular de 60 por 40 centímetros será coberta com azulejos quadrados de 20 centímetros de lado. Quantos azulejos são necessários?',
    [6, 5, 7],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Cobrir uma região é encaixar peças sem sobrepor e sem deixar buracos.',
    ],
    [],
    [],
    'numeric',
    'Cobrir sem deixar buracos',
    [],
  ],
  [
    'Para cobrir um retângulo de 2 por 6 com peças em L de 3 quadradinhos, a conta 12 ÷ 3 = 4 fecha. Isso garante que dá para cobrir?',
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Cobrir uma região é encaixar peças sem sobrepor e sem deixar buracos.',
    ],
    [
      'Sim, a conta fechar sempre garante',
      'Não; peças em L nunca cobrem retângulos',
      'Sozinha não garante, mas aqui as peças encaixam',
    ],
    [],
    'choice',
    'Cobrir sem deixar buracos',
    [],
  ],
  [
    'Uma parede de 8 por 3 quadradinhos será coberta com tiras de 1 por 3. Quantas tiras são necessárias?',
    [8, 7, 9],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Cobrir uma região é encaixar peças sem sobrepor e sem deixar buracos.',
    ],
    [],
    [],
    'numeric',
    'Cobrir sem deixar buracos',
    [],
  ],
  [
    'Ao cobrir um tabuleiro com dominós, uma peça foi colocada e depois não sobrou lugar para as outras. O que deve ser feito?',
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Cobrir uma região é encaixar peças sem sobrepor e sem deixar buracos.',
    ],
    [
      'Desistir: o tabuleiro não pode ser coberto',
      'Deixar um buraco e seguir com as outras',
      'Voltar e tentar outra posição para a peça',
    ],
    [],
    'choice',
    'Cobrir sem deixar buracos',
    [],
  ],
  [
    'Na missão “Cobrir sem deixar buracos”, você resolveu uma atividade. Coloque em ordem os passos para conferir a resposta.',
    [],
    null,
    [
      'O que precisa vir primeiro, antes de fazer qualquer conta?',
      'A conferência termina olhando a resposta de novo.',
    ],
    [
      'Fazer a conta de novo, com calma',
      'Ver se a resposta combina com a história',
      'Ler de novo a pergunta',
      'Olhar o desenho ou a conta que fiz',
    ],
    [],
    'ordering',
    'Cobrir sem deixar buracos',
    [],
  ],
  [
    'Uma folha dobrada ao meio duas vezes recebe um furo pequeno que atravessa todas as camadas sem tocar nas dobras nem nas bordas. Explique quantos furos separados aparecem ao abrir e por quê.',
    [],
    'Cada dobra ao meio dobra as camadas: 1, 2, 4. O furo atravessa as 4 camadas longe das dobras e das bordas, então, ao abrir, aparecem 4 furos separados, um em cada parte da folha.',
    [
      'Comece dizendo qual ideia você usou.',
      'Mostre um exemplo ou uma conta que ajude a entender.',
    ],
    [],
    [],
    'justification',
    'Cobrir sem deixar buracos',
    [
      'Usa bem a ideia da missão: o que muda e o que não muda ao juntar ou mover peças.',
      'Mostra um exemplo ou uma conta.',
      'Termina respondendo à pergunta.',
    ],
  ],
  [
    'Uma peça em forma de L é girada meia volta. O que muda?',
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Girar ou virar uma peça não muda a peça: ela continua com os mesmos quadradinhos e o mesmo contorno.',
    ],
    ['A peça ganha um quadradinho', 'O contorno fica maior', 'Só a posição da peça'],
    [],
    'choice',
    'Mover sem mudar',
    [],
  ],
  [
    'Com 4 quadradinhos formando uma peça só, cada um encostado em outro por um lado inteiro, quantas peças diferentes dá para montar, contando como iguais as que são uma só peça girada ou virada?',
    [4, 5, 6],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Girar ou virar uma peça não muda a peça: ela continua com os mesmos quadradinhos e o mesmo contorno.',
    ],
    [],
    [],
    'numeric',
    'Mover sem mudar',
    [],
  ],
  [
    'Duas figuras de 3 quadradinhos: uma é uma fila deitada e a outra uma fila em pé. Elas são:',
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Girar ou virar uma peça não muda a peça: ela continua com os mesmos quadradinhos e o mesmo contorno.',
    ],
    [
      'A mesma peça, uma girada um quarto de volta',
      'A mesma peça, uma girada meia volta',
      'Peças diferentes, porque uma é mais alta',
    ],
    [],
    'choice',
    'Mover sem mudar',
    [],
  ],
  [
    'Um retângulo de 2 por 3 é cortado em dois pedaços e os pedaços são reorganizados sem sobrepor. Quantos quadradinhos tem a nova figura?',
    [5, 6, 7],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Girar ou virar uma peça não muda a peça: ela continua com os mesmos quadradinhos e o mesmo contorno.',
    ],
    [],
    [],
    'numeric',
    'Mover sem mudar',
    [],
  ],
  [
    'Um triângulo é cortado de um canto de um quadrado e colado no lado oposto, encaixando direitinho. A nova figura tem:',
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Girar ou virar uma peça não muda a peça: ela continua com os mesmos quadradinhos e o mesmo contorno.',
    ],
    [
      'A mesma quantidade de papel, mas outro formato',
      'A mesma quantidade de papel e o mesmo formato',
      'Mais papel, porque ficou mais comprida',
    ],
    [],
    'choice',
    'Mover sem mudar',
    [],
  ],
  [
    'Com 3 quadradinhos formando uma peça só, cada um encostado em outro por um lado inteiro, quantas peças diferentes existem, contando giros e viradas como a mesma peça?',
    [1, 3, 2],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Girar ou virar uma peça não muda a peça: ela continua com os mesmos quadradinhos e o mesmo contorno.',
    ],
    [],
    [],
    'numeric',
    'Mover sem mudar',
    [],
  ],
  [
    'Uma peça em L de 4 quadradinhos é virada como num espelho. A peça virada e a original:',
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Girar ou virar uma peça não muda a peça: ela continua com os mesmos quadradinhos e o mesmo contorno.',
    ],
    [
      'Encaixam uma sobre a outra só girando',
      'São peças diferentes, porque uma foi virada',
      'São a mesma peça, mas só girando não encaixam',
    ],
    [],
    'choice',
    'Mover sem mudar',
    [],
  ],
  [
    'Por que contar os quadradinhos e o contorno ajuda a decidir se duas figuras são a mesma peça?',
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Girar ou virar uma peça não muda a peça: ela continua com os mesmos quadradinhos e o mesmo contorno.',
    ],
    [
      'Porque os números sempre mudam ao girar',
      'Porque girar e virar não mudam esses números',
      'Porque números iguais garantem a mesma peça',
    ],
    [],
    'choice',
    'Mover sem mudar',
    [],
  ],
  [
    'Na missão “Mover sem mudar”, coloque em ordem os passos para resolver uma atividade de dois jeitos e comparar.',
    [],
    null,
    [
      'O que precisa vir primeiro, antes de fazer qualquer conta?',
      'A escolha vem só depois de comparar.',
    ],
    [
      'Escolher a resposta e explicar por quê',
      'Pensar em dois jeitos de resolver',
      'Resolver dos dois jeitos',
      'Comparar as duas respostas',
    ],
    [],
    'ordering',
    'Mover sem mudar',
    [],
  ],
  [
    'Explique por que um tabuleiro de 3 por 3 não pode ser coberto só com dominós.',
    [],
    'O tabuleiro tem 9 quadradinhos. Cada dominó cobre exatamente 2, então qualquer quantidade de dominós cobre um número par de quadradinhos. Como 9 é ímpar, não dá para cobrir tudo: se encaixarmos 4 dominós, sobra 1 quadradinho; outras arrumações podem deixar mais quadradinhos descobertos.',
    [
      'Comece dizendo qual ideia você usou.',
      'Mostre um exemplo ou uma conta que ajude a entender.',
    ],
    [],
    [],
    'justification',
    'Mover sem mudar',
    [
      'Usa bem a ideia da missão: o que muda e o que não muda ao juntar ou mover peças.',
      'Mostra um exemplo ou uma conta.',
      'Termina respondendo à pergunta.',
    ],
  ],
  [
    'Ao longo de uma rua de 40 metros serão plantadas árvores de 10 em 10 metros, com uma árvore em cada ponta. Quantas árvores serão plantadas?',
    [4, 5, 6],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Em um problema de verdade, primeiro é preciso decidir o que contar: pessoas, grupos, espaços, maneiras.',
    ],
    [],
    [],
    'numeric',
    'Contar para decidir',
    [],
  ],
  [
    'Um livro tem páginas numeradas de 1 a 12. Quantos algarismos foram escritos ao todo?',
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Em um problema de verdade, primeiro é preciso decidir o que contar: pessoas, grupos, espaços, maneiras.',
    ],
    ['24', '15', '12'],
    [],
    'choice',
    'Contar para decidir',
    [],
  ],
  [
    'Em um auditório há 6 fileiras com 8 cadeiras cada. 40 pessoas sentaram. Quantas cadeiras ficaram vazias?',
    [8, 6, 10],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Em um problema de verdade, primeiro é preciso decidir o que contar: pessoas, grupos, espaços, maneiras.',
    ],
    [],
    [],
    'numeric',
    'Contar para decidir',
    [],
  ],
  [
    'Numa festa, cada criança ganha 2 balões. Havia 30 balões e sobraram 4. Quantas crianças havia?',
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Em um problema de verdade, primeiro é preciso decidir o que contar: pessoas, grupos, espaços, maneiras.',
    ],
    ['15', '26', '13'],
    [],
    'choice',
    'Contar para decidir',
    [],
  ],
  [
    'Uma escada tem 12 degraus. Duda sobe de 2 em 2 degraus. Quantos passos ela dá para chegar ao topo?',
    [5, 7, 6],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Em um problema de verdade, primeiro é preciso decidir o que contar: pessoas, grupos, espaços, maneiras.',
    ],
    [],
    [],
    'numeric',
    'Contar para decidir',
    [],
  ],
  [
    'Um mês começou numa segunda-feira e tem 30 dias. Quantas segundas-feiras ele tem?',
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Em um problema de verdade, primeiro é preciso decidir o que contar: pessoas, grupos, espaços, maneiras.',
    ],
    ['4', '5', '6'],
    [],
    'choice',
    'Contar para decidir',
    [],
  ],
  [
    'Numa corrida, Téo chegou em 4º lugar e havia 5 pessoas atrás dele. Quantas pessoas correram?',
    [8, 9, 10],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Em um problema de verdade, primeiro é preciso decidir o que contar: pessoas, grupos, espaços, maneiras.',
    ],
    [],
    [],
    'numeric',
    'Contar para decidir',
    [],
  ],
  [
    "Quando um problema pede 'quantas maneiras' em vez de 'quantos objetos', o que muda na contagem?",
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Em um problema de verdade, primeiro é preciso decidir o que contar: pessoas, grupos, espaços, maneiras.',
    ],
    [
      'É preciso sempre somar as opções',
      'Nada muda; é só contar os objetos',
      'Cada combinação de escolhas conta uma vez',
    ],
    [],
    'choice',
    'Contar para decidir',
    [],
  ],
  [
    'Na missão “Contar para decidir”, coloque em ordem os passos para resolver uma atividade de dois jeitos e comparar.',
    [],
    null,
    [
      'O que precisa vir primeiro, antes de fazer qualquer conta?',
      'A escolha vem só depois de comparar.',
    ],
    [
      'Escolher a resposta e explicar por quê',
      'Pensar em dois jeitos de resolver',
      'Resolver dos dois jeitos',
      'Comparar as duas respostas',
    ],
    [],
    'ordering',
    'Contar para decidir',
    [],
  ],
  [
    'Explique como você tem certeza de que contou todas as duplas possíveis entre 4 amigos.',
    [],
    'Chamo os amigos de A, B, C e D. A faz dupla com B, C e D. B já foi com A, então sobram C e D. C já foi com A e B, sobra D. D já foi com todos. São 3 + 2 + 1 = 6 duplas e nenhuma repetida, porque cada vez eu só combino com quem ainda não apareceu.',
    [
      'Comece dizendo qual ideia você usou.',
      'Mostre um exemplo ou uma conta que ajude a entender.',
    ],
    [],
    [],
    'justification',
    'Contar para decidir',
    [
      'Usa bem a ideia da missão: a organização da contagem.',
      'Mostra um exemplo ou uma conta.',
      'Termina respondendo à pergunta.',
    ],
  ],
  [
    'Desenhe um mapa quadriculado pequeno (2 por 3 casas), com a sua casa no canto de baixo à esquerda e um lugar de que você gosta no canto oposto. Liste todos os caminhos de um canto ao canto oposto, andando pelas linhas da malha só para a direita e para cima, sem repetir, e depois conte quantos passam por um ponto que você escolher.\n\nDesenhe a malha e marque o começo e o fim.',
    [],
    'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
    [],
    [],
    [],
    'justification',
    'Todos os caminhos do quarteirão',
    [
      'Malha desenhada com começo e fim (0–1)',
      'Todos os 10 caminhos listados sem repetição (0–3)',
      'Contagem pelo ponto do meio feita e conferida pela multiplicação (0–3)',
      'Explicação de como teve certeza de que a lista estava completa (0–1)',
    ],
  ],
  [
    'Desenhe um mapa quadriculado pequeno (2 por 3 casas), com a sua casa no canto de baixo à esquerda e um lugar de que você gosta no canto oposto. Liste todos os caminhos de um canto ao canto oposto, andando pelas linhas da malha só para a direita e para cima, sem repetir, e depois conte quantos passam por um ponto que você escolher.\n\nListe os caminhos com letras (D para direita, C para cima) até ter certeza de que não falta nenhum.',
    [],
    'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
    [],
    [],
    [],
    'justification',
    'Todos os caminhos do quarteirão',
    [
      'Malha desenhada com começo e fim (0–1)',
      'Todos os 10 caminhos listados sem repetição (0–3)',
      'Contagem pelo ponto do meio feita e conferida pela multiplicação (0–3)',
      'Explicação de como teve certeza de que a lista estava completa (0–1)',
    ],
  ],
  [
    'Desenhe um mapa quadriculado pequeno (2 por 3 casas), com a sua casa no canto de baixo à esquerda e um lugar de que você gosta no canto oposto. Liste todos os caminhos de um canto ao canto oposto, andando pelas linhas da malha só para a direita e para cima, sem repetir, e depois conte quantos passam por um ponto que você escolher.\n\nEscolha um ponto no meio e conte quantos caminhos passam por ele, conferindo com a multiplicação dos trechos.',
    [],
    'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
    [],
    [],
    [],
    'justification',
    'Todos os caminhos do quarteirão',
    [
      'Malha desenhada com começo e fim (0–1)',
      'Todos os 10 caminhos listados sem repetição (0–3)',
      'Contagem pelo ponto do meio feita e conferida pela multiplicação (0–3)',
      'Explicação de como teve certeza de que a lista estava completa (0–1)',
    ],
  ],
  [
    'Recorte peças de 4 quadradinhos em papel quadriculado, todas as formas diferentes que conseguir. Descubra quais têm o maior e o menor contorno e tente montar um retângulo com algumas delas.\n\nRecorte as peças de 4 quadradinhos e confira se alguma é outra girada ou virada.',
    [],
    'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
    [],
    [],
    [],
    'justification',
    'Peças de papel quadriculado',
    [
      'As 5 peças diferentes encontradas, sem repetição por giro (0–2)',
      'Contornos contados corretamente (0–3)',
      'Tentativa de cobertura registrada e explicada com as cores do tabuleiro (0–2)',
      'Explicação de por que o quadrado 2 por 2 tem o menor contorno (0–1)',
    ],
  ],
  [
    'Recorte peças de 4 quadradinhos em papel quadriculado, todas as formas diferentes que conseguir. Descubra quais têm o maior e o menor contorno e tente montar um retângulo com algumas delas.\n\nConte o contorno de cada peça e organize do menor ao maior.',
    [],
    'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
    [],
    [],
    [],
    'justification',
    'Peças de papel quadriculado',
    [
      'As 5 peças diferentes encontradas, sem repetição por giro (0–2)',
      'Contornos contados corretamente (0–3)',
      'Tentativa de cobertura registrada e explicada com as cores do tabuleiro (0–2)',
      'Explicação de por que o quadrado 2 por 2 tem o menor contorno (0–1)',
    ],
  ],
  [
    'Recorte peças de 4 quadradinhos em papel quadriculado, todas as formas diferentes que conseguir. Descubra quais têm o maior e o menor contorno e tente montar um retângulo com algumas delas.\n\nTente cobrir um retângulo de 4 por 5 usando as cinco peças, uma de cada forma, e anote o que acontece. Depois pinte o retângulo como um tabuleiro de xadrez, com 10 casas escuras e 10 claras, e conte quantas casas de cada cor cada peça cobre: isso explica o que você viu.',
    [],
    'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
    [],
    [],
    [],
    'justification',
    'Peças de papel quadriculado',
    [
      'As 5 peças diferentes encontradas, sem repetição por giro (0–2)',
      'Contornos contados corretamente (0–3)',
      'Tentativa de cobertura registrada e explicada com as cores do tabuleiro (0–2)',
      'Explicação de por que o quadrado 2 por 2 tem o menor contorno (0–1)',
    ],
  ],
  [
    'Desenhe um mapa simples de um caminho que você faz sempre (da porta até a escola, até a padaria ou até o quarto de alguém). Escreva os passos. Volte ao início e siga apenas o que escreveu.\n\nDesenhe o mapa visto de cima, com os lugares importantes.',
    [],
    'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
    [],
    [],
    [],
    'justification',
    'O mapa do meu caminho',
    [
      'Mapa visto de cima com os lugares principais (0–2)',
      'Instruções com direção inicial, quantidades e viradas (0–3)',
      'Teste do percurso e ajustes registrados (0–2)',
      'Explicação do que confundiu e por quê (0–1)',
    ],
  ],
  [
    'Desenhe um mapa simples de um caminho que você faz sempre (da porta até a escola, até a padaria ou até o quarto de alguém). Escreva os passos. Volte ao início e siga apenas o que escreveu.\n\nEscreva as instruções com direção inicial, quantidades e viradas.',
    [],
    'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
    [],
    [],
    [],
    'justification',
    'O mapa do meu caminho',
    [
      'Mapa visto de cima com os lugares principais (0–2)',
      'Instruções com direção inicial, quantidades e viradas (0–3)',
      'Teste do percurso e ajustes registrados (0–2)',
      'Explicação do que confundiu e por quê (0–1)',
    ],
  ],
  [
    'Desenhe um mapa simples de um caminho que você faz sempre (da porta até a escola, até a padaria ou até o quarto de alguém). Escreva os passos. Volte ao início e siga apenas o que escreveu.\n\nSiga suas instruções sem olhar o mapa. Anote onde chegou e o que precisou mudar.',
    [],
    'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
    [],
    [],
    [],
    'justification',
    'O mapa do meu caminho',
    [
      'Mapa visto de cima com os lugares principais (0–2)',
      'Instruções com direção inicial, quantidades e viradas (0–3)',
      'Teste do percurso e ajustes registrados (0–2)',
      'Explicação do que confundiu e por quê (0–1)',
    ],
  ],
  [
    'Encontre um padrão que se repete na sua casa ou na rua (azulejos, grades, uma cerca, um calendário). Descreva a regra, preveja o que aparece em uma posição distante e vá conferir.\n\nEscolha o padrão e escreva ou desenhe os primeiros elementos.',
    [],
    'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
    [],
    [],
    [],
    'justification',
    'O padrão da minha casa',
    [
      'Padrão escolhido e registrado com clareza (0–2)',
      'Regra descrita corretamente (0–3)',
      'Previsão feita com a regra, não contando um a um (0–2)',
      'Conferência com o padrão real e explicação (0–1)',
    ],
  ],
  [
    'Encontre um padrão que se repete na sua casa ou na rua (azulejos, grades, uma cerca, um calendário). Descreva a regra, preveja o que aparece em uma posição distante e vá conferir.\n\nDescreva a regra com suas palavras e preveja a 20ª posição ou outra posição distante.',
    [],
    'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
    [],
    [],
    [],
    'justification',
    'O padrão da minha casa',
    [
      'Padrão escolhido e registrado com clareza (0–2)',
      'Regra descrita corretamente (0–3)',
      'Previsão feita com a regra, não contando um a um (0–2)',
      'Conferência com o padrão real e explicação (0–1)',
    ],
  ],
  [
    'Encontre um padrão que se repete na sua casa ou na rua (azulejos, grades, uma cerca, um calendário). Descreva a regra, preveja o que aparece em uma posição distante e vá conferir.\n\nConfira olhando o padrão de verdade e explique se acertou.',
    [],
    'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
    [],
    [],
    [],
    'justification',
    'O padrão da minha casa',
    [
      'Padrão escolhido e registrado com clareza (0–2)',
      'Regra descrita corretamente (0–3)',
      'Previsão feita com a regra, não contando um a um (0–2)',
      'Conferência com o padrão real e explicação (0–1)',
    ],
  ],
  [
    'Escolha algo para contar todos os dias durante uma semana (copos de água, páginas lidas, minutos de brincadeira). Monte a tabela, desenhe o gráfico de barras e escreva três perguntas que a tabela responde.\n\nMonte a tabela com os 7 dias e anote o valor de cada dia.',
    [],
    'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
    [],
    [],
    [],
    'justification',
    'A tabela da semana',
    [
      'Tabela com os 7 dias preenchida (0–2)',
      'Gráfico com escala explicada e barras corretas (0–3)',
      'Três perguntas respondidas corretamente com a tabela (0–3)',
      'Apresentação organizada (0–1)',
    ],
  ],
  [
    'Escolha algo para contar todos os dias durante uma semana (copos de água, páginas lidas, minutos de brincadeira). Monte a tabela, desenhe o gráfico de barras e escreva três perguntas que a tabela responde.\n\nDesenhe o gráfico de barras com uma escala (quanto vale cada quadradinho).',
    [],
    'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
    [],
    [],
    [],
    'justification',
    'A tabela da semana',
    [
      'Tabela com os 7 dias preenchida (0–2)',
      'Gráfico com escala explicada e barras corretas (0–3)',
      'Três perguntas respondidas corretamente com a tabela (0–3)',
      'Apresentação organizada (0–1)',
    ],
  ],
  [
    'Escolha algo para contar todos os dias durante uma semana (copos de água, páginas lidas, minutos de brincadeira). Monte a tabela, desenhe o gráfico de barras e escreva três perguntas que a tabela responde.\n\nEscreva três perguntas e as respostas: um total, uma comparação e uma diferença.',
    [],
    'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
    [],
    [],
    [],
    'justification',
    'A tabela da semana',
    [
      'Tabela com os 7 dias preenchida (0–2)',
      'Gráfico com escala explicada e barras corretas (0–3)',
      'Três perguntas respondidas corretamente com a tabela (0–3)',
      'Apresentação organizada (0–1)',
    ],
  ],
  [
    'Num bairro de ruas retas, a escola fica 2 quarteirões ao norte e 3 a leste da casa de Iris. Se ela anda primeiro os 3 quarteirões a leste, para onde deve virar depois?',
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Um mapa é a cena vista de cima.',
    ],
    [
      'Para a esquerda, rumo ao norte',
      'Para a direita, rumo ao norte',
      'Seguir em frente mais 2 quarteirões',
    ],
    [],
    'choice',
    'Mapas e instruções',
    [],
  ],
  [
    'Da casa de Iris até a escola são 2 quarteirões ao norte e 3 a leste. Quantos quarteirões ela anda no mínimo, sem atalhos, seguindo as ruas?',
    [5, 4, 6],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Um mapa é a cena vista de cima.',
    ],
    [],
    [],
    'numeric',
    'Mapas e instruções',
    [],
  ],
  [
    'Numa rua reta que vai do norte ao sul ficam o parque, a praça e a padaria. O parque fica ao norte da praça, e a padaria, ao sul da praça. Quem vai do parque até a padaria por essa rua passa:',
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Um mapa é a cena vista de cima.',
    ],
    ['Pela praça, andando para o sul', 'Sem passar pela praça', 'Pela praça, andando para o norte'],
    [],
    'choice',
    'Mapas e instruções',
    [],
  ],
  [
    'Instruções: ande 4 quarteirões ao norte, 2 a leste, 1 ao sul e 2 a oeste. Ao final, quantos quarteirões ao norte do início você está?',
    [3, 2, 4],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Um mapa é a cena vista de cima.',
    ],
    [],
    [],
    'numeric',
    'Mapas e instruções',
    [],
  ],
  [
    'Um tesouro fica 3 passos ao sul de uma árvore. Um menino está 3 passos ao norte da árvore. Quantos passos ele anda até o tesouro, em linha reta?',
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Um mapa é a cena vista de cima.',
    ],
    ['6 passos para o sul', '3 passos para o sul', '6 passos para o norte'],
    [],
    'choice',
    'Mapas e instruções',
    [],
  ],
  [
    "Rui dá estas instruções: 'saia da porta, vire à direita e ande até a segunda rua'. Se a pessoa estiver de costas para a casa, vira para o lado errado. O que falta nas instruções?",
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Um mapa é a cena vista de cima.',
    ],
    [
      'Dizer para que lado olhar ao sair da porta',
      'Nada; a instrução está completa',
      'Dizer o nome da segunda rua',
    ],
    [],
    'choice',
    'Mapas e instruções',
    [],
  ],
  [
    'Num mapa quadriculado, cada quadrado representa 100 metros. A biblioteca está a 4 quadrados da escola, em linha reta pelas ruas. Quantos metros são?',
    [400, 390, 410],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Um mapa é a cena vista de cima.',
    ],
    [],
    [],
    'numeric',
    'Mapas e instruções',
    [],
  ],
  [
    "Duas pessoas descrevem o mesmo caminho: uma diz 'vire à esquerda na padaria' e a outra 'vire para o norte na padaria'. Qual instrução funciona para qualquer pessoa, venha de onde vier?",
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Um mapa é a cena vista de cima.',
    ],
    [
      'A que usa o norte, que é sempre o mesmo',
      'As duas, porque descrevem o mesmo caminho',
      'A que usa esquerda, porque é mais fácil',
    ],
    [],
    'choice',
    'Mapas e instruções',
    [],
  ],
  [
    'Na missão “Mapas e instruções”, coloque em ordem os passos para resolver uma atividade de dois jeitos e comparar.',
    [],
    null,
    [
      'O que precisa vir primeiro, antes de fazer qualquer conta?',
      'A escolha vem só depois de comparar.',
    ],
    [
      'Escolher a resposta e explicar por quê',
      'Pensar em dois jeitos de resolver',
      'Resolver dos dois jeitos',
      'Comparar as duas respostas',
    ],
    [],
    'ordering',
    'Mapas e instruções',
    [],
  ],
  [
    "Explique por que 'vire à direita' pode dar errado e 'vire para o norte' não.",
    [],
    'Direita depende de para onde a pessoa está olhando. Quem chega pela outra rua vira para o lado contrário. O norte é sempre o mesmo lugar, não importa de onde a pessoa vem, então a instrução com norte funciona para todo mundo.',
    [
      'Comece dizendo qual ideia você usou.',
      'Mostre um exemplo ou uma conta que ajude a entender.',
    ],
    [],
    [],
    'justification',
    'Mapas e instruções',
    [
      'Usa bem a ideia da missão: a posição de quem olha.',
      'Mostra um exemplo ou uma conta.',
      'Termina respondendo à pergunta.',
    ],
  ],
  [
    'Em um quadro, cada linha tem 5 números seguidos: a 1ª linha é 1 a 5, a 2ª é 6 a 10, e assim por diante. Qual é o primeiro número da 6ª linha?',
    [26, 25, 27],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Padrões também aparecem em tabelas de números e em figuras que crescem.',
    ],
    [],
    [],
    'numeric',
    'Padrões em tabelas e figuras',
    [],
  ],
  [
    'Um quadro tem 5 números seguidos por linha: a 1ª linha vai de 1 a 5, a 2ª de 6 a 10, e assim por diante. Em que linha está o número 33?',
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Padrões também aparecem em tabelas de números e em figuras que crescem.',
    ],
    ['8ª linha', '6ª linha', '7ª linha'],
    [],
    'choice',
    'Padrões em tabelas e figuras',
    [],
  ],
  [
    'Uma figura é feita com palitos: a etapa 1 tem 4 palitos, a etapa 2 tem 7, a etapa 3 tem 10. Quantos palitos tem a etapa 6?',
    [18, 20, 19],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Padrões também aparecem em tabelas de números e em figuras que crescem.',
    ],
    [],
    [],
    'numeric',
    'Padrões em tabelas e figuras',
    [],
  ],
  [
    'Um jardim quadrado tem 1 canteiro na etapa 1, 4 na etapa 2 e 9 na etapa 3, sempre formando um quadrado. Quantos canteiros há na etapa 5?',
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Padrões também aparecem em tabelas de números e em figuras que crescem.',
    ],
    ['25', '15', '16'],
    [],
    'choice',
    'Padrões em tabelas e figuras',
    [],
  ],
  [
    'Em uma tabela de multiplicação, a linha do 6 é 6, 12, 18, 24, ... Qual número fica na 8ª coluna dessa linha?',
    [47, 49, 48],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Padrões também aparecem em tabelas de números e em figuras que crescem.',
    ],
    [],
    [],
    'numeric',
    'Padrões em tabelas e figuras',
    [],
  ],
  [
    'Uma torre de latas tem 1 lata em cima, 2 embaixo dela, 3 embaixo, e assim por diante. Uma torre de 4 andares tem quantas latas?',
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Padrões também aparecem em tabelas de números e em figuras que crescem.',
    ],
    ['10', '4', '16'],
    [],
    'choice',
    'Padrões em tabelas e figuras',
    [],
  ],
  [
    'Em um calendário, os números de uma mesma coluna crescem de 7 em 7. Se um dia da coluna é 4, qual é o próximo dia da mesma coluna?',
    [10, 11, 12],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Padrões também aparecem em tabelas de números e em figuras que crescem.',
    ],
    [],
    [],
    'numeric',
    'Padrões em tabelas e figuras',
    [],
  ],
  [
    'Uma cerca cresce assim: 1 quadrado usa 4 palitos, 2 quadrados em fila usam 7, 3 usam 10. Qual regra dá o número de palitos?',
    [],
    null,
    [
      'Leia de novo: o que a pergunta quer saber?',
      'Lembre o que a missão explicou. Padrões também aparecem em tabelas de números e em figuras que crescem.',
    ],
    [
      'Multiplicar o número de quadrados por 3 e somar 1',
      'Multiplicar o número de quadrados por 4',
      'Somar 4 ao número de quadrados',
    ],
    [],
    'choice',
    'Padrões em tabelas e figuras',
    [],
  ],
  [
    'Na missão “Padrões em tabelas e figuras”, você resolveu uma atividade. Coloque em ordem os passos para conferir a resposta.',
    [],
    null,
    [
      'O que precisa vir primeiro, antes de fazer qualquer conta?',
      'A conferência termina olhando a resposta de novo.',
    ],
    [
      'Fazer a conta de novo, com calma',
      'Ver se a resposta combina com a história',
      'Ler de novo a pergunta',
      'Olhar o desenho ou a conta que fiz',
    ],
    [],
    'ordering',
    'Padrões em tabelas e figuras',
    [],
  ],
  [
    'Uma sequência começa em 5 e cresce de 4 em 4. Explique por que o 10º termo usa 9 saltos e não 10.',
    [],
    'O 1º termo já está lá, sem salto nenhum. Para chegar ao 2º dou 1 salto, ao 3º dou 2 saltos, e para chegar ao 10º dou 9 saltos. Por isso é 5 + 9 × 4 = 41. Se usasse 10 saltos, chegaria no 11º termo.',
    [
      'Comece dizendo qual ideia você usou.',
      'Mostre um exemplo ou uma conta que ajude a entender.',
    ],
    [],
    [],
    'justification',
    'Padrões em tabelas e figuras',
    [
      'Usa bem a ideia da missão: a descoberta e a conferência da regra.',
      'Mostra um exemplo ou uma conta.',
      'Termina respondendo à pergunta.',
    ],
  ],
  [
    'Monte uma região preenchida na malha. Conte todos os quadrados que ela contém, de todos os tamanhos, com lados sobre as linhas da malha. Um quadrado de lado 2 contém quatro pequenos e também conta como um quadrado maior.',
    [],
    null,
    [],
    [],
    [],
    'lab',
    'Os quadrados dentro do quadrado',
    [
      'A montagem representa os dados.',
      'A resposta combina com o que a montagem mostra.',
      'A explicação liga a ação ao resultado.',
    ],
  ],
  [
    'Chegue a B sem entrar nas casas bloqueadas. Construa um caminho com o menor número de passos. Quantos passos ele tem?',
    [],
    null,
    [],
    [],
    [],
    'lab',
    'Desvie do bloqueio',
    [
      'A montagem representa os dados.',
      'A resposta combina com o que a montagem mostra.',
      'A explicação liga a ação ao resultado.',
    ],
  ],
  [
    'A tabela mostra somente três dias. Podemos concluir que a coluna com maior total terá mais empréstimos em TODOS os próximos dias?',
    [],
    null,
    [],
    [],
    [],
    'lab',
    'O que os dados permitem dizer?',
    [
      'Identificar as condições',
      'Relacionar a representação com a resposta',
      'Conferir em outro caso',
    ],
  ],
  [
    'Com 0, 2 e 3, forme todos os números de três algarismos sem repetição. Quantos existem? Explique por que não falta nenhum.',
    [],
    'Existem quatro: a primeira posição tem duas escolhas não nulas e a segunda tem duas escolhas; a última fica determinada.',
    [
      'Relacione cada algarismo ao valor da posição que ocupa.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 01',
    [
      'Exclui zero na centena.',
      'Organiza as duas primeiras escolhas.',
      'Justifica 2×2=4 e a ausência de repetição.',
    ],
  ],
  [
    'Com 0, 3 e 4, forme todos os números de três algarismos sem repetição. Quantos existem? Explique por que não falta nenhum.',
    [],
    'Existem quatro: a primeira posição tem duas escolhas não nulas e a segunda tem duas escolhas; a última fica determinada.',
    [
      'Relacione cada algarismo ao valor da posição que ocupa.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 02',
    [
      'Exclui zero na centena.',
      'Organiza as duas primeiras escolhas.',
      'Justifica 2×2=4 e a ausência de repetição.',
    ],
  ],
  [
    'Com 0, 4 e 5, forme todos os números de três algarismos sem repetição. Quantos existem? Explique por que não falta nenhum.',
    [],
    'Existem quatro: a primeira posição tem duas escolhas não nulas e a segunda tem duas escolhas; a última fica determinada.',
    [
      'Relacione cada algarismo ao valor da posição que ocupa.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 03',
    [
      'Exclui zero na centena.',
      'Organiza as duas primeiras escolhas.',
      'Justifica 2×2=4 e a ausência de repetição.',
    ],
  ],
  [
    'Com 0, 5 e 6, forme todos os números de três algarismos sem repetição. Quantos existem? Explique por que não falta nenhum.',
    [],
    'Existem quatro: a primeira posição tem duas escolhas não nulas e a segunda tem duas escolhas; a última fica determinada.',
    [
      'Relacione cada algarismo ao valor da posição que ocupa.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 04',
    [
      'Exclui zero na centena.',
      'Organiza as duas primeiras escolhas.',
      'Justifica 2×2=4 e a ausência de repetição.',
    ],
  ],
  [
    'Uma coleção tem o triplo de outra. Ao transferir 2 peças da maior para a menor, elas ficam iguais. Quantas havia em cada uma? Justifique.',
    [],
    'Na menor havia 2; na maior, 6. Se a menor é x, 3x−2=x+2, então x=2.',
    [
      'Mostre o que os dois lados representam e preserve a equivalência.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 05',
    [
      'Representa a razão inicial.',
      'Considera perda e ganho na transferência.',
      'Confere os dois totais finais.',
    ],
  ],
  [
    'Uma coleção tem o triplo de outra. Ao transferir 3 peças da maior para a menor, elas ficam iguais. Quantas havia em cada uma? Justifique.',
    [],
    'Na menor havia 3; na maior, 9. Se a menor é x, 3x−3=x+3, então x=3.',
    [
      'Mostre o que os dois lados representam e preserve a equivalência.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 06',
    [
      'Representa a razão inicial.',
      'Considera perda e ganho na transferência.',
      'Confere os dois totais finais.',
    ],
  ],
  [
    'Uma coleção tem o triplo de outra. Ao transferir 4 peças da maior para a menor, elas ficam iguais. Quantas havia em cada uma? Justifique.',
    [],
    'Na menor havia 4; na maior, 12. Se a menor é x, 3x−4=x+4, então x=4.',
    [
      'Mostre o que os dois lados representam e preserve a equivalência.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 07',
    [
      'Representa a razão inicial.',
      'Considera perda e ganho na transferência.',
      'Confere os dois totais finais.',
    ],
  ],
  [
    'Uma coleção tem o triplo de outra. Ao transferir 5 peças da maior para a menor, elas ficam iguais. Quantas havia em cada uma? Justifique.',
    [],
    'Na menor havia 5; na maior, 15. Se a menor é x, 3x−5=x+5, então x=5.',
    [
      'Mostre o que os dois lados representam e preserve a equivalência.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 08',
    [
      'Representa a razão inicial.',
      'Considera perda e ganho na transferência.',
      'Confere os dois totais finais.',
    ],
  ],
  [
    'A posição 28 de um padrão está no símbolo estrela. O bloco declarado é estrela, círculo, quadrado. Em quais das posições 28, 29, 30, 31, 32, 33 aparece o mesmo símbolo? Justifique sem desenhar tudo.',
    [],
    'Nas posições 28 e 31. O bloco tem comprimento três; posições com diferença múltipla de três têm o mesmo símbolo.',
    [
      'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 09',
    [
      'Usa o período declarado.',
      'Identifica as duas posições.',
      'Justifica pela diferença ou pelos restos.',
    ],
  ],
  [
    'A posição 29 de um padrão está no símbolo círculo. O bloco declarado é estrela, círculo, quadrado. Em quais das posições 29, 30, 31, 32, 33, 34 aparece o mesmo símbolo? Justifique sem desenhar tudo.',
    [],
    'Nas posições 29 e 32. O bloco tem comprimento três; posições com diferença múltipla de três têm o mesmo símbolo.',
    [
      'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 10',
    [
      'Usa o período declarado.',
      'Identifica as duas posições.',
      'Justifica pela diferença ou pelos restos.',
    ],
  ],
  [
    'A posição 30 de um padrão está no símbolo quadrado. O bloco declarado é estrela, círculo, quadrado. Em quais das posições 30, 31, 32, 33, 34, 35 aparece o mesmo símbolo? Justifique sem desenhar tudo.',
    [],
    'Nas posições 30 e 33. O bloco tem comprimento três; posições com diferença múltipla de três têm o mesmo símbolo.',
    [
      'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 11',
    [
      'Usa o período declarado.',
      'Identifica as duas posições.',
      'Justifica pela diferença ou pelos restos.',
    ],
  ],
  [
    'A posição 31 de um padrão está no símbolo estrela. O bloco declarado é estrela, círculo, quadrado. Em quais das posições 31, 32, 33, 34, 35, 36 aparece o mesmo símbolo? Justifique sem desenhar tudo.',
    [],
    'Nas posições 31 e 34. O bloco tem comprimento três; posições com diferença múltipla de três têm o mesmo símbolo.',
    [
      'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 12',
    [
      'Usa o período declarado.',
      'Identifica as duas posições.',
      'Justifica pela diferença ou pelos restos.',
    ],
  ],
  [
    'Uma pessoa é a quinta da esquerda e a sétima da direita na mesma fila. Quantas pessoas há? Explique por que não se somam simplesmente as duas posições.',
    [],
    'Há 11: 5+7−1. A pessoa foi contada nas duas posições, então deve ser retirada uma contagem.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 13',
    ['Interpreta as duas posições.', 'Retira a dupla contagem.', 'Confere com uma representação.'],
  ],
  [
    'Um sinal toca 4 vezes, com intervalos iguais de 6 segundos. Quanto tempo passa do primeiro ao último toque? Justifique.',
    [],
    'Passam 18 segundos. Entre 4 toques há 3 intervalos, cada um com 6 segundos.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 14',
    [
      'Distingue toques e intervalos.',
      'Conta um intervalo a menos.',
      'Multiplica e informa a unidade.',
    ],
  ],
  [
    'Um sinal toca 5 vezes, com intervalos iguais de 3 segundos. Quanto tempo passa do primeiro ao último toque? Justifique.',
    [],
    'Passam 12 segundos. Entre 5 toques há 4 intervalos, cada um com 3 segundos.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 15',
    [
      'Distingue toques e intervalos.',
      'Conta um intervalo a menos.',
      'Multiplica e informa a unidade.',
    ],
  ],
  [
    'Um sinal toca 6 vezes, com intervalos iguais de 4 segundos. Quanto tempo passa do primeiro ao último toque? Justifique.',
    [],
    'Passam 20 segundos. Entre 6 toques há 5 intervalos, cada um com 4 segundos.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 16',
    [
      'Distingue toques e intervalos.',
      'Conta um intervalo a menos.',
      'Multiplica e informa a unidade.',
    ],
  ],
  [
    'Um sinal toca 7 vezes, com intervalos iguais de 5 segundos. Quanto tempo passa do primeiro ao último toque? Justifique.',
    [],
    'Passam 30 segundos. Entre 7 toques há 6 intervalos, cada um com 5 segundos.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 17',
    [
      'Distingue toques e intervalos.',
      'Conta um intervalo a menos.',
      'Multiplica e informa a unidade.',
    ],
  ],
  [
    'Dois colegas medem a mesma mesa. Um usa uma peça de 10 cm e conta 12; outro usa uma de 15 cm e conta 8. Sem espaços nem sobreposição, as duas medidas podem estar corretas?',
    [],
    'Sim: 12×10=120 cm e 8×15=120 cm. A quantidade de unidades depende do tamanho da unidade.',
    [
      'Use a mesma unidade e observe a diferença entre início e fim.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 18',
    [
      'Converte ambas para a mesma unidade.',
      'Confere os dois produtos.',
      'Explica a diferença nas contagens.',
    ],
  ],
  [
    'Duas pessoas usam uma coleção de 24 peças: A usa metade e depois um terço do restante. B usa um terço e depois metade do restante. Compare o que sobra e explique.',
    [],
    'Ambas deixam 8. Os fatores de sobra são 1/2 e 2/3; em qualquer ordem, sobra (1/2)×(2/3)=1/3 do total.',
    [
      'Marque qual é o todo antes e depois de cada ação.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 19',
    [
      'Atualiza a base em cada etapa.',
      'Calcula ou representa as duas sobras.',
      'Explica por que os fatores produzem a mesma proporção.',
    ],
  ],
  [
    'Duas pessoas usam uma coleção de 36 peças: A usa metade e depois um terço do restante. B usa um terço e depois metade do restante. Compare o que sobra e explique.',
    [],
    'Ambas deixam 12. Os fatores de sobra são 1/2 e 2/3; em qualquer ordem, sobra (1/2)×(2/3)=1/3 do total.',
    [
      'Marque qual é o todo antes e depois de cada ação.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 20',
    [
      'Atualiza a base em cada etapa.',
      'Calcula ou representa as duas sobras.',
      'Explica por que os fatores produzem a mesma proporção.',
    ],
  ],
  [
    'Duas pessoas usam uma coleção de 48 peças: A usa metade e depois um terço do restante. B usa um terço e depois metade do restante. Compare o que sobra e explique.',
    [],
    'Ambas deixam 16. Os fatores de sobra são 1/2 e 2/3; em qualquer ordem, sobra (1/2)×(2/3)=1/3 do total.',
    [
      'Marque qual é o todo antes e depois de cada ação.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 21',
    [
      'Atualiza a base em cada etapa.',
      'Calcula ou representa as duas sobras.',
      'Explica por que os fatores produzem a mesma proporção.',
    ],
  ],
  [
    'Duas pessoas usam uma coleção de 60 peças: A usa metade e depois um terço do restante. B usa um terço e depois metade do restante. Compare o que sobra e explique.',
    [],
    'Ambas deixam 20. Os fatores de sobra são 1/2 e 2/3; em qualquer ordem, sobra (1/2)×(2/3)=1/3 do total.',
    [
      'Marque qual é o todo antes e depois de cada ação.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 22',
    [
      'Atualiza a base em cada etapa.',
      'Calcula ou representa as duas sobras.',
      'Explica por que os fatores produzem a mesma proporção.',
    ],
  ],
  [
    'Uma quantidade aumenta 20% e depois diminui 20%. Ela volta ao início? Prove com fatores e explique a diferença entre as bases.',
    [],
    'Não. O fator é 1,2×0,8=0,96: fica 4% abaixo do início. O desconto usa a base já aumentada.',
    [
      'Diga a qual quantidade a porcentagem se refere em cada etapa.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 23',
    [
      'Usa bases sucessivas.',
      'Calcula o fator 0,96.',
      'Interpreta a redução de 4% sobre a base inicial.',
    ],
  ],
  [
    'Uma figura é ampliada com todos os comprimentos dobrados. Um colega diz que a área também dobra. Mostre se isso é correto e explique.',
    [],
    'Não: a área quadruplica. Um retângulo de lados x,y passa a 2x,2y e sua área vira 4xy; a decomposição em unidades quadradas mostra o mesmo fator.',
    [
      'Mantenha as grandezas e a unidade identificadas ao comparar a razão.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 24',
    [
      'Distingue comprimento e área.',
      'Apresenta uma demonstração ou decomposição.',
      'Explica o fator quadrático.',
    ],
  ],
  [
    'Usando 4 quadradinhos em um retângulo de duas linhas, compare seu perímetro com o de uma fila com os mesmos quadradinhos. Qual é maior e por quê?',
    [],
    'O retângulo 2×2 tem perímetro 8; a fila 1×4 tem perímetro 10. A fila tem mais bordas expostas.',
    [
      'Acompanhe somente o contorno externo; observe bordas compartilhadas.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 25',
    [
      'Mantém a área de 2a unidades.',
      'Compara dois retângulos válidos.',
      'Relaciona o perímetro às bordas externas.',
    ],
  ],
  [
    'Usando 6 quadradinhos em um retângulo de duas linhas, compare seu perímetro com o de uma fila com os mesmos quadradinhos. Qual é maior e por quê?',
    [],
    'O retângulo 2×3 tem perímetro 10; a fila 1×6 tem perímetro 14. A fila tem mais bordas expostas.',
    [
      'Acompanhe somente o contorno externo; observe bordas compartilhadas.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 26',
    [
      'Mantém a área de 2a unidades.',
      'Compara dois retângulos válidos.',
      'Relaciona o perímetro às bordas externas.',
    ],
  ],
  [
    'Usando 8 quadradinhos em um retângulo de duas linhas, compare seu perímetro com o de uma fila com os mesmos quadradinhos. Qual é maior e por quê?',
    [],
    'O retângulo 2×4 tem perímetro 12; a fila 1×8 tem perímetro 18. A fila tem mais bordas expostas.',
    [
      'Acompanhe somente o contorno externo; observe bordas compartilhadas.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 27',
    [
      'Mantém a área de 2a unidades.',
      'Compara dois retângulos válidos.',
      'Relaciona o perímetro às bordas externas.',
    ],
  ],
  [
    'Usando 10 quadradinhos em um retângulo de duas linhas, compare seu perímetro com o de uma fila com os mesmos quadradinhos. Qual é maior e por quê?',
    [],
    'O retângulo 2×5 tem perímetro 14; a fila 1×10 tem perímetro 22. A fila tem mais bordas expostas.',
    [
      'Acompanhe somente o contorno externo; observe bordas compartilhadas.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 28',
    [
      'Mantém a área de 2a unidades.',
      'Compara dois retângulos válidos.',
      'Relaciona o perímetro às bordas externas.',
    ],
  ],
  [
    'Um triângulo e um retângulo têm a mesma base e a mesma altura perpendicular. Compare suas áreas e explique usando uma composição.',
    [],
    'O triângulo tem metade da área do retângulo. Duas cópias congruentes do triângulo formam um paralelogramo com essa base e altura; a área total é base×altura.',
    [
      'Marque a superfície contada e explique a unidade quadrada.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 29',
    [
      'Usa altura perpendicular.',
      'Apresenta composição ou decomposição válida.',
      'Conclui a razão de metade.',
    ],
  ],
  [
    'Uma vista de frente mostra alturas 2 e 2; uma vista de lado também mostra 2 e 2. O alvo é uma base 2×2, sem cubos suspensos. As vistas obrigam a existência de oito cubos? Dê duas montagens e justifique.',
    [],
    'Não. Quatro colunas de altura 2 usam oito cubos. Duas colunas de altura 2 em cantos diagonais e as outras vazias usam quatro e produzem as mesmas alturas máximas em cada vista.',
    [
      'Diferencie cubos, faces e vistas; confira o que pode ficar escondido.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 30',
    [
      'Constrói duas montagens sem cubos suspensos.',
      'Confere as duas projeções.',
      'Distingue informação de vista e contagem total.',
    ],
  ],
  [
    'Girar uma peça e depois refleti-la no mesmo espelho sempre dá o mesmo resultado que refletir primeiro e depois girar? Mostre um contraexemplo com uma marca assimétrica.',
    [],
    'Não. Use uma seta para a direita, giro horário de 90° e espelho vertical. Girar e refletir deixa seta para baixo; refletir e girar deixa seta para cima.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 31',
    ['Especifica giro e eixo.', 'Acompanha a mesma peça.', 'Mostra resultados diferentes.'],
  ],
  [
    'Em um grupo de 20, 9 usam A, 12 usam B e 3 usam ambos. Quantas não usam nenhum? Mostre uma divisão em regiões que confira o total.',
    [],
    'União: 18. Nenhum: 2. Só A=6; só B=9; ambos=3; nenhum=2.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 32',
    [
      'Conta a interseção uma vez.',
      'Determina o complemento.',
      'Confere regiões disjuntas e total.',
    ],
  ],
  [
    'Em um grupo de 18, 10 usam A, 9 usam B e 3 usam ambos. Quantas não usam nenhum? Mostre uma divisão em regiões que confira o total.',
    [],
    'União: 16. Nenhum: 2. Só A=7; só B=6; ambos=3; nenhum=2.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 33',
    [
      'Conta a interseção uma vez.',
      'Determina o complemento.',
      'Confere regiões disjuntas e total.',
    ],
  ],
  [
    'Em um grupo de 20, 11 usam A, 10 usam B e 3 usam ambos. Quantas não usam nenhum? Mostre uma divisão em regiões que confira o total.',
    [],
    'União: 18. Nenhum: 2. Só A=8; só B=7; ambos=3; nenhum=2.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 34',
    [
      'Conta a interseção uma vez.',
      'Determina o complemento.',
      'Confere regiões disjuntas e total.',
    ],
  ],
  [
    'Em um grupo de 22, 12 usam A, 11 usam B e 3 usam ambos. Quantas não usam nenhum? Mostre uma divisão em regiões que confira o total.',
    [],
    'União: 20. Nenhum: 2. Só A=9; só B=8; ambos=3; nenhum=2.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 35',
    [
      'Conta a interseção uma vez.',
      'Determina o complemento.',
      'Confere regiões disjuntas e total.',
    ],
  ],
  [
    'Forme códigos de duas letras distintas usando 4 letras. Trocar a ordem muda o código. Depois explique como a resposta muda se a ordem deixar de importar.',
    [],
    'Com ordem: 12. Sem ordem: 6. Cada par não ordenado aparece em duas ordens, e as letras são distintas.',
    [
      'Defina o que distingue dois resultados e organize os casos sem repetição.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 36',
    ['Distingue com e sem ordem.', 'Conta sem repetição.', 'Justifica a divisão por dois.'],
  ],
  [
    'Forme códigos de duas letras distintas usando 5 letras. Trocar a ordem muda o código. Depois explique como a resposta muda se a ordem deixar de importar.',
    [],
    'Com ordem: 20. Sem ordem: 10. Cada par não ordenado aparece em duas ordens, e as letras são distintas.',
    [
      'Defina o que distingue dois resultados e organize os casos sem repetição.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 37',
    ['Distingue com e sem ordem.', 'Conta sem repetição.', 'Justifica a divisão por dois.'],
  ],
  [
    'Forme códigos de duas letras distintas usando 6 letras. Trocar a ordem muda o código. Depois explique como a resposta muda se a ordem deixar de importar.',
    [],
    'Com ordem: 30. Sem ordem: 15. Cada par não ordenado aparece em duas ordens, e as letras são distintas.',
    [
      'Defina o que distingue dois resultados e organize os casos sem repetição.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 38',
    ['Distingue com e sem ordem.', 'Conta sem repetição.', 'Justifica a divisão por dois.'],
  ],
  [
    'Forme códigos de duas letras distintas usando 7 letras. Trocar a ordem muda o código. Depois explique como a resposta muda se a ordem deixar de importar.',
    [],
    'Com ordem: 42. Sem ordem: 21. Cada par não ordenado aparece em duas ordens, e as letras são distintas.',
    [
      'Defina o que distingue dois resultados e organize os casos sem repetição.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 39',
    ['Distingue com e sem ordem.', 'Conta sem repetição.', 'Justifica a divisão por dois.'],
  ],
  [
    'Na malha sem obstáculos, parta de (0,0) e chegue a (2,2), só para a direita ou para cima. Quantos caminhos passam por (1,1)? Quantos evitam esse ponto? Justifique.',
    [],
    'Passam 4: C(2,1) até o ponto e duas ordens depois. Totais C(4,2)=6. Evitam 2.',
    [
      'Marque partida, destino e movimentos permitidos antes de contar.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 40',
    [
      'Divide o caminho no ponto obrigatório.',
      'Combina as duas partes sem repetição.',
      'Usa o complementar para evitar o ponto.',
    ],
  ],
  [
    'Na malha sem obstáculos, parta de (0,0) e chegue a (3,2), só para a direita ou para cima. Quantos caminhos passam por (2,1)? Quantos evitam esse ponto? Justifique.',
    [],
    'Passam 6: C(3,1) até o ponto e duas ordens depois. Totais C(5,2)=10. Evitam 4.',
    [
      'Marque partida, destino e movimentos permitidos antes de contar.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 41',
    [
      'Divide o caminho no ponto obrigatório.',
      'Combina as duas partes sem repetição.',
      'Usa o complementar para evitar o ponto.',
    ],
  ],
  [
    'Na malha sem obstáculos, parta de (0,0) e chegue a (4,2), só para a direita ou para cima. Quantos caminhos passam por (3,1)? Quantos evitam esse ponto? Justifique.',
    [],
    'Passam 8: C(4,1) até o ponto e duas ordens depois. Totais C(6,2)=15. Evitam 7.',
    [
      'Marque partida, destino e movimentos permitidos antes de contar.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 42',
    [
      'Divide o caminho no ponto obrigatório.',
      'Combina as duas partes sem repetição.',
      'Usa o complementar para evitar o ponto.',
    ],
  ],
  [
    'Neste conjunto há cartões triangulares. Negue corretamente: todo cartão triangular é listrado. Depois explique por que nenhum cartão triangular é listrado é uma afirmação mais forte que a negação.',
    [],
    'Negação: existe ao menos um cartão triangular que não é listrado. Isso permite outros triângulos listrados; nenhum excluiria todos.',
    [
      'Confira cada pista sem trocar possível por necessário.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 43',
    [
      'Troca todo por existe um contraexemplo.',
      'Nega a propriedade corretamente.',
      'Distingue um contraexemplo da exclusão de todos.',
    ],
  ],
  [
    'As medidas são 2, 4 e 9. Acrescenta-se 102. Qual medida de centro, média ou mediana, muda mais? Mostre os cálculos e explique.',
    [],
    'Média inicial=5.0; final=29.25. Mediana inicial=4; final=6.5. A média muda 24,25; a mediana muda 2,5. O valor extremo pesa mais na média.',
    [
      'Leia categorias, unidade e escala antes de comparar números.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 44',
    [
      'Calcula os centros antes e depois.',
      'Compara mudanças absolutas.',
      'Relaciona o efeito ao valor extremo.',
    ],
  ],
  [
    'As medidas são 3, 5 e 10. Acrescenta-se 103. Qual medida de centro, média ou mediana, muda mais? Mostre os cálculos e explique.',
    [],
    'Média inicial=6.0; final=30.25. Mediana inicial=5; final=7.5. A média muda 24,25; a mediana muda 2,5. O valor extremo pesa mais na média.',
    [
      'Leia categorias, unidade e escala antes de comparar números.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 45',
    [
      'Calcula os centros antes e depois.',
      'Compara mudanças absolutas.',
      'Relaciona o efeito ao valor extremo.',
    ],
  ],
  [
    'As medidas são 4, 6 e 11. Acrescenta-se 104. Qual medida de centro, média ou mediana, muda mais? Mostre os cálculos e explique.',
    [],
    'Média inicial=7.0; final=31.25. Mediana inicial=6; final=8.5. A média muda 24,25; a mediana muda 2,5. O valor extremo pesa mais na média.',
    [
      'Leia categorias, unidade e escala antes de comparar números.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 46',
    [
      'Calcula os centros antes e depois.',
      'Compara mudanças absolutas.',
      'Relaciona o efeito ao valor extremo.',
    ],
  ],
  [
    'As medidas são 5, 7 e 12. Acrescenta-se 105. Qual medida de centro, média ou mediana, muda mais? Mostre os cálculos e explique.',
    [],
    'Média inicial=8.0; final=32.25. Mediana inicial=7; final=9.5. A média muda 24,25; a mediana muda 2,5. O valor extremo pesa mais na média.',
    [
      'Leia categorias, unidade e escala antes de comparar números.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 47',
    [
      'Calcula os centros antes e depois.',
      'Compara mudanças absolutas.',
      'Relaciona o efeito ao valor extremo.',
    ],
  ],
  [
    'Uma divisão de um número natural por 6 deixou resto 6. Essa divisão terminou? Explique e corrija sem conhecer o dividendo.',
    [],
    'Não. O resto ainda contém um grupo completo do tamanho do divisor. Aumente o quociente em um e transforme o resto em zero.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 48',
    ['Relaciona resto e divisor.', 'Corrige o quociente.', 'Confere a identidade da divisão.'],
  ],
  [
    'Uma divisão de um número natural por 3 deixou resto 3. Essa divisão terminou? Explique e corrija sem conhecer o dividendo.',
    [],
    'Não. O resto ainda contém um grupo completo do tamanho do divisor. Aumente o quociente em um e transforme o resto em zero.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 49',
    ['Relaciona resto e divisor.', 'Corrige o quociente.', 'Confere a identidade da divisão.'],
  ],
  [
    'Uma divisão de um número natural por 4 deixou resto 4. Essa divisão terminou? Explique e corrija sem conhecer o dividendo.',
    [],
    'Não. O resto ainda contém um grupo completo do tamanho do divisor. Aumente o quociente em um e transforme o resto em zero.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 50',
    ['Relaciona resto e divisor.', 'Corrige o quociente.', 'Confere a identidade da divisão.'],
  ],
  [
    'Uma divisão de um número natural por 5 deixou resto 5. Essa divisão terminou? Explique e corrija sem conhecer o dividendo.',
    [],
    'Não. O resto ainda contém um grupo completo do tamanho do divisor. Aumente o quociente em um e transforme o resto em zero.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 51',
    ['Relaciona resto e divisor.', 'Corrige o quociente.', 'Confere a identidade da divisão.'],
  ],
  [
    'Ao trocar uma centena por dez dezenas durante uma subtração, o número muda de valor? Justifique.',
    [],
    'Não. Uma centena e dez dezenas representam cem unidades; a decomposição muda, mas o total é conservado.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 52',
    [
      'Relaciona as unidades das duas ordens.',
      'Mostra equivalência de cem unidades.',
      'Distingue valor e forma de registrar.',
    ],
  ],
  [
    'Explique por que 26×14 pode ser calculado como 26×10+26×4. Use grupos ou um desenho.',
    [],
    'Os catorze grupos se separam em dez e quatro, sem faltar nem repetir grupo. A distributividade conserva o total: 260+104=364.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 53',
    [
      'Decompõe catorze em dez e quatro.',
      'Evita repetição ou omissão.',
      'Relaciona a representação à conta.',
    ],
  ],
  [
    'Há 1234 passageiros e cada veículo tem sete lugares. Por que usar o quociente inteiro da divisão não basta para decidir a quantidade de veículos?',
    [],
    '1234=7×176+2. Cento e setenta e seis veículos deixam duas pessoas sem lugar; são necessários 177 para transportar todos.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 54',
    ['Obtém quociente e resto.', 'Interpreta o resto.', 'Justifica o veículo adicional.'],
  ],
  [
    'Uma fita medida em blocos pequenos tem medida 12. A mesma fita mede 6 blocos grandes. O que se pode concluir sobre as unidades, se não há espaços nem sobreposição?',
    [],
    'Um bloco grande equivale a dois pequenos. O comprimento é o mesmo; a quantidade de unidades varia inversamente com o tamanho de cada unidade.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 55',
    ['Mantém a mesma fita.', 'Relaciona as duas contagens.', 'Distingue grandeza e unidade.'],
  ],
  [
    'De 28 de abril a 3 de maio passaram cinco dias, mas alguém contou seis datas. Como as duas contagens podem ser explicadas?',
    [],
    'Há cinco intervalos de um dia. Contando ambas as datas extremas, aparecem seis datas. A duração não conta a partida como um dia já transcorrido.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 56',
    [
      'Lista ou representa as datas.',
      'Distingue intervalos de pontos.',
      'Responde à duração solicitada.',
    ],
  ],
  [
    'Encontrar uma montagem de perímetro 14 com doze quadradinhos prova que 14 é o menor perímetro de um retângulo de lados inteiros? O que falta conferir?',
    [],
    'É preciso examinar todos os pares de fatores de doze ou provar um limite. Os pares 1×12, 2×6, 3×4 esgotam os retângulos, com perímetros 26,16,14.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 57',
    [
      'Distingue exemplo de prova do mínimo.',
      'Esgota os pares ou prova limite.',
      'Mantém o domínio de lados inteiros.',
    ],
  ],
  [
    'Um hexágono tem soma dos ângulos internos igual a 720°. Isso garante que cada ângulo mede 120°? Explique.',
    [],
    'Não. A soma não garante igualdade dos ângulos. É preciso saber que todos são iguais; hexágonos convexos irregulares podem ter ângulos diferentes com a mesma soma.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 58',
    [
      'Distingue soma e igualdade.',
      'Indica a condição adicional.',
      'Apresenta ou descreve um contraexemplo admissível.',
    ],
  ],
  [
    'Qual é a menor quantidade de peças que garante pelo menos 6 numa das 2 caixas? Prove que sua quantidade garante e que uma a menos não garante.',
    [],
    '11. Sem 6, cada caixa comporta no máximo 5, total 10. Essa distribuição é possível; acrescentar uma força o objetivo.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 59',
    [
      'Calcula o limite do pior caso.',
      'Prova a garantia.',
      'Constrói distribuição que falha com uma peça a menos.',
    ],
  ],
  [
    'Qual é a menor quantidade de peças que garante pelo menos 3 numa das 3 caixas? Prove que sua quantidade garante e que uma a menos não garante.',
    [],
    '7. Sem 3, cada caixa comporta no máximo 2, total 6. Essa distribuição é possível; acrescentar uma força o objetivo.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 60',
    [
      'Calcula o limite do pior caso.',
      'Prova a garantia.',
      'Constrói distribuição que falha com uma peça a menos.',
    ],
  ],
  [
    'Qual é a menor quantidade de peças que garante pelo menos 4 numa das 4 caixas? Prove que sua quantidade garante e que uma a menos não garante.',
    [],
    '13. Sem 4, cada caixa comporta no máximo 3, total 12. Essa distribuição é possível; acrescentar uma força o objetivo.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 61',
    [
      'Calcula o limite do pior caso.',
      'Prova a garantia.',
      'Constrói distribuição que falha com uma peça a menos.',
    ],
  ],
  [
    'Qual é a menor quantidade de peças que garante pelo menos 5 numa das 5 caixas? Prove que sua quantidade garante e que uma a menos não garante.',
    [],
    '21. Sem 5, cada caixa comporta no máximo 4, total 20. Essa distribuição é possível; acrescentar uma força o objetivo.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Avançado · Desafio 62',
    [
      'Calcula o limite do pior caso.',
      'Prova a garantia.',
      'Constrói distribuição que falha com uma peça a menos.',
    ],
  ],
  [
    'Antes de montar, as peças têm, respectivamente, 1, 1, 2, 3, 5 unidades. Quantas unidades há ao todo? Conte todas as camadas.',
    [12, 10, 11],
    null,
    [
      'Represente as quantidades e identifique a pergunta.',
      'Procure a relação que permanece ou organize os casos.',
    ],
    [],
    [],
    'numeric',
    'Oficina de peças · Avançado',
    [],
  ],
  [
    'Cubra o alvo com todas as peças, sem sobreposição e sem espaços vazios.',
    [],
    null,
    ['Procure os cantos e as bordas do alvo.', 'Compare a peça escolhida em outra orientação.'],
    [],
    [],
    'pieces',
    'Oficina de peças · Avançado',
    [],
  ],
  [
    'Duas construções diferentes podem ter a mesma vista de frente? Mostre um exemplo e diga qual outra informação ajudaria a distingui-las.',
    [],
    'Sim. Uma fileira de dois cubos e duas fileiras idênticas colocadas uma atrás da outra têm a mesma vista frontal de altura um. Uma vista superior ou lateral pode revelar a profundidade.',
    [
      'Teste um caso pequeno e registre sua estratégia.',
      'Explique por que a ideia funciona para todos os casos permitidos.',
    ],
    [],
    [],
    'justification',
    'Oficina de peças · Avançado',
    [
      'Constrói ou descreve dois exemplos válidos.',
      'Confere a mesma projeção frontal.',
      'Aponta uma informação que distingue os exemplos.',
    ],
  ],
]
let i, s, correct, chosen, why, need
const games = [
    [
      'Quem pesa mais?',
      [0, 1],
      [3, 7],
      [4],
      'Ligue as comparações. Que objeto aparece nas duas pistas?',
      'Ligue as comparações. Que objeto aparece nas duas pistas?',
    ],
    [
      'O torneio da balança',
      [2, 5],
      [6, 8],
      [9],
      'Cada pesagem pode eliminar um candidato. Quem ainda pode vencer?',
      'Cada pesagem pode eliminar um candidato. Quem ainda pode vencer?',
    ],
    [
      'Duas coleções',
      [82],
      [83, 84],
      [85],
      'Quando uma peça muda de lado, uma coleção perde e a outra ganha.',
      'Quando uma peça muda de lado, uma coleção perde e a outra ganha.',
    ],
    [
      'Cabe mais um grupo?',
      [33],
      [125, 126, 127, 128],
      [131],
      'Compare a sobra com o tamanho do grupo. O que acontece com quem sobrou?',
      'Compare a sobra com o tamanho do grupo. O que acontece com quem sobrou?',
    ],
    [
      'A última peça',
      [136],
      [137, 138],
      [139],
      'Espalhe as peças para adiar o primeiro grupo completo.',
      'Espalhe as peças para adiar o primeiro grupo completo.',
    ],
    [
      'Dominós no piso',
      [10, 17],
      [11, 16],
      [29],
      'Cada dominó ocupa duas casas. Teste outro encaixe se sobrar um espaço isolado.',
      'Cada dominó ocupa duas casas. Teste outro encaixe se sobrar um espaço isolado.',
    ],
    [
      'Cobrir sem buracos',
      [12, 14],
      [13, 15, 18],
      [19],
      'Conte a área e teste se as peças realmente cabem.',
      'Conte a área e teste se as peças realmente cabem.',
    ],
    [
      'Girar e refletir',
      [20, 22],
      [26, 27, 28],
      [108],
      'Siga o canto marcado. A ordem das transformações importa?',
      'Siga o canto marcado. A ordem das transformações importa?',
    ],
    [
      'A oficina de recortes',
      [21, 25, 43],
      [23, 24, 44],
      [45],
      'Compare contornos e tente virar o papel antes de chamar duas peças de diferentes.',
      'Compare contornos e tente virar o papel antes de chamar duas peças de diferentes.',
    ],
    [
      'A caixa em camadas',
      [140],
      [141],
      [142, 107],
      'Compare o que aparece de frente com o que fica escondido atrás.',
      'Compare o que aparece de frente com o que fica escondido atrás.',
    ],
    [
      'As ruas de Iris',
      [55, 56, 57],
      [58, 59, 61],
      [76],
      'Acompanhe a posição depois de cada passo e compare com o ponto de partida.',
      'Acompanhe a posição depois de cada passo e compare com o ponto de partida.',
    ],
    [
      'Todos os caminhos',
      [40],
      [41],
      [42],
      'Separe os caminhos pelo primeiro passo. Faça o mesmo na segunda escolha.',
      'Separe os caminhos pelo primeiro passo. Faça o mesmo na segunda escolha.',
    ],
    [
      'Meu mapa de viagem',
      [46, 60],
      [47, 62, 63],
      [48, 64],
      'O que outra pessoa precisa saber para começar na mesma direção?',
      'O que outra pessoa precisa saber para começar na mesma direção?',
    ],
    [
      'Pelo ponto ou por fora?',
      [117],
      [118],
      [119],
      'Conte as rotas antes e depois do ponto. Depois compare com o total.',
      'Conte as rotas antes e depois do ponto. Depois compare com o total.',
    ],
    [
      'Entre dois toques',
      [30, 34, 91],
      [92, 93, 94, 35],
      [133],
      'Marque o início antes de contar os espaços entre duas marcas.',
      'Marque o início antes de contar os espaços entre duas marcas.',
    ],
    [
      'Figuras que crescem',
      [65, 66, 67],
      [68, 69, 70, 71, 72, 73],
      [74],
      'Descubra o que muda entre duas etapas vizinhas.',
      'Descubra o que muda entre duas etapas vizinhas.',
    ],
    [
      'O segredo do ciclo',
      [86, 49],
      [87, 88, 50],
      [89, 51],
      'Avance um bloco inteiro. Qual símbolo volta a aparecer?',
      'Avance um bloco inteiro. Qual símbolo volta a aparecer?',
    ],
    [
      'Senhas sem repetição',
      [78, 31],
      [79, 80],
      [81],
      'Fixe a centena e troque as duas últimas posições. O zero pode começar?',
      'Fixe a centena e troque as duas últimas posições. O zero pode começar?',
    ],
    [
      'Duplas e códigos',
      [37, 39, 113],
      [114, 115],
      [116],
      'Compare AB com BA. Em que situação eles representam a mesma escolha?',
      'Compare AB com BA. Em que situação eles representam a mesma escolha?',
    ],
    [
      'Uma semana em dados',
      [52, 77],
      [53, 121, 122],
      [54, 123, 124],
      'Compare os dados com e sem o valor mais distante. O que mudou mais?',
      'Compare os dados com e sem o valor mais distante. O que mudou mais?',
    ],
    [
      'Lugares e grupos',
      [32, 36, 38],
      [90, 109, 110],
      [111, 112],
      'Ao juntar os grupos, quem foi contado duas vezes?',
      'Ao juntar os grupos, quem foi contado duas vezes?',
    ],
    [
      'A régua e o contorno',
      [95, 132],
      [102, 103, 104, 105],
      [134],
      'Compare figuras com a mesma área. Conte só a borda de fora.',
      'Compare figuras com a mesma área. Conte só a borda de fora.',
    ],
    [
      'Trocas de valor',
      [129],
      [130],
      [100],
      'Identifique o todo usado em cada etapa da conta.',
      'Identifique o todo usado em cada etapa da conta.',
    ],
    [
      'Partes do que sobrou',
      [96],
      [97, 98],
      [99],
      'Compare o que resta depois de cada retirada, na mesma escala.',
      'Compare o que resta depois de cada retirada, na mesma escala.',
    ],
    [
      'Basta um exemplo?',
      [75, 101],
      [106, 135],
      [120],
      'Procure um exemplo que contrarie a frase. Um único caso pode bastar.',
      'Procure um exemplo que contrarie a frase. Um único caso pode bastar.',
    ],
  ],
  lessons = games.map((g) => g[0]),
  questions = games.map((g) => g[5])
const range = (n) => Array.from({ length: n }, (_, j) => j),
  row = (h) => '<div class=row>' + h + '</div>',
  box = (t, h) => '<div class=box><b>' + t + '</b>' + h + '</div>',
  big = (h) => '<div class=big>' + h + '</div>',
  tag = (h) => '<div class=tag>' + h + '</div>',
  dots = (n) => '<span class=tile></span>'.repeat(Math.max(0, n)),
  btn = (t, fn, on = false, extra = '') =>
    '<button class="' + (on ? 'on' : '') + '" onclick="' + fn + '" ' + extra + '>' + t + '</button>'
function toggle(j, key = 'a') {
  let a = s[key]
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
  get('speech').scrollTop = 0
  fit()
}
const get = (k) => document.getElementById(k)
let book = { cases: {}, last: {}, recent: null }
let canSave = true,
  port,
  narracao = false
const activeLabs = new Set()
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
let oral = false,
  sortMode = false
function initial() {
  return {
    a: [],
    b: [],
    v: [],
    n: 0,
    m: 0,
    k: 0,
    l: 0,
    pieces: [],
    pick: 0,
    p: [],
    marks: [],
    stack: [1, 1, 0, 2, 1, 0, 0, 0, 0],
  }
}
function enter(g = 0, r = 0, v = 0, testing = false, resume = false) {
  if (narracao) send({ type: 'stopNarration' })
  if (!get('trail').hidden || get('play').hidden) {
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
  s = structuredClone(
    record?.state ||
      (resume && [41, 42, 44, 47, 48, 50, 51, 53, 54].includes(i)
        ? book.cases[i - 1]?.state
        : null) ||
      initial(),
  )
  s.pieces.forEach((v, j) => {
    if (!v) delete s.pieces[j]
  })
  change()
  if (record?.won && !trial) finish(record.detail)
}
function resumeGame(g) {
  const [r, v] = book.last[g] || [0, 0]
  enter(g, r, v, false, true)
}
function jump(r) {
  if (r !== round || trial) enter(game, r, 0, false, true)
}

function again() {
  if (trial) preview = null
  else choice = null
  picked = null
  s = initial()
  change()
}
function change() {
  let active = document.activeElement
  const selectors = '#board button,#answer button'
  const j = [...document.querySelectorAll(selectors)].indexOf(active)
  let previous = options[picked]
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
  '<svg\n  class="lucide lucide-scale"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 3v18" />\n  <path d="m19 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1" />\n  <path d="m5 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M7 21h10" />\n</svg>',
  '<svg\n  class="lucide lucide-equal"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <line x1="5" x2="19" y1="9" y2="9" />\n  <line x1="5" x2="19" y1="15" y2="15" />\n</svg>',
  '<svg\n  class="lucide lucide-coins"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M13.744 17.736a6 6 0 1 1-7.48-7.48" />\n  <path d="M15 6h1v4" />\n  <path d="m6.134 14.768.866-.5 2 3.464" />\n  <circle cx="16" cy="8" r="6" />\n</svg>',
  '<svg\n  class="lucide lucide-truck"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />\n  <path d="M15 18H9" />\n  <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />\n  <circle cx="17" cy="18" r="2" />\n  <circle cx="7" cy="18" r="2" />\n</svg>',
  '<svg\n  class="lucide lucide-boxes"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3z" />\n  <path d="m7 16.5-4.74-2.85" />\n  <path d="m7 16.5 5-3" />\n  <path d="M7 16.5v5.17" />\n  <path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5z" />\n  <path d="m17 16.5-5-3" />\n  <path d="m17 16.5 4.74-2.85" />\n  <path d="M17 16.5v5.17" />\n  <path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0z" />\n  <path d="M12 8 7.26 5.15" />\n  <path d="m12 8 4.74-2.85" />\n  <path d="M12 13.5V8" />\n</svg>',
  '<svg\n  class="lucide lucide-grid-3x3"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="18" height="18" x="3" y="3" rx="2" />\n  <path d="M3 9h18" />\n  <path d="M3 15h18" />\n  <path d="M9 3v18" />\n  <path d="M15 3v18" />\n</svg>',
  '<svg\n  class="lucide lucide-layers"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" />\n  <path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" />\n  <path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" />\n</svg>',
  '<svg\n  class="lucide lucide-move"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 2v20" />\n  <path d="m15 19-3 3-3-3" />\n  <path d="m19 9 3 3-3 3" />\n  <path d="M2 12h20" />\n  <path d="m5 9-3 3 3 3" />\n  <path d="m9 5 3-3 3 3" />\n</svg>',
  '<svg\n  class="lucide lucide-shapes"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z" />\n  <rect x="3" y="14" width="7" height="7" rx="1" />\n  <circle cx="17.5" cy="17.5" r="3.5" />\n</svg>',
  '<svg\n  class="lucide lucide-box"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />\n  <path d="m3.3 7 8.7 5 8.7-5" />\n  <path d="M12 22V12" />\n</svg>',
  '<svg\n  class="lucide lucide-compass"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <circle cx="12" cy="12" r="10" />\n  <path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z" />\n</svg>',
  '<svg\n  class="lucide lucide-route"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M9 5h8.5a1 1 0 0 1 0 7h-11a1 1 0 0 0 0 7H15" />\n  <circle cx="18" cy="19" r="3" />\n  <circle cx="6" cy="5" r="3" />\n</svg>',
  '<svg\n  class="lucide lucide-map"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z" />\n  <path d="M15 5.764v15" />\n  <path d="M9 3.236v15" />\n</svg>',
  '<svg\n  class="lucide lucide-waypoints"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="m10.586 5.414-5.172 5.172" />\n  <path d="m18.586 13.414-5.172 5.172" />\n  <path d="M6 12h12" />\n  <circle cx="12" cy="20" r="2" />\n  <circle cx="12" cy="4" r="2" />\n  <circle cx="20" cy="12" r="2" />\n  <circle cx="4" cy="12" r="2" />\n</svg>',
  '<svg\n  class="lucide lucide-bell"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M10.268 21a2 2 0 0 0 3.464 0" />\n  <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" />\n</svg>',
  '<svg\n  class="lucide lucide-blocks"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M10 22V7a1 1 0 0 0-1-1H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5a1 1 0 0 0-1-1H2" />\n  <rect x="14" y="2" width="8" height="8" rx="1" />\n</svg>',
  '<svg\n  class="lucide lucide-repeat"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="m17 2 4 4-4 4" />\n  <path d="M3 11v-1a4 4 0 0 1 4-4h14" />\n  <path d="m7 22-4-4 4-4" />\n  <path d="M21 13v1a4 4 0 0 1-4 4H3" />\n</svg>',
  '<svg\n  class="lucide lucide-key-round"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z" />\n  <circle cx="16.5" cy="7.5" r=".5" fill="currentColor" />\n</svg>',
  '<svg\n  class="lucide lucide-binary"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect x="14" y="14" width="4" height="6" rx="2" />\n  <rect x="6" y="4" width="4" height="6" rx="2" />\n  <path d="M6 20h4" />\n  <path d="M14 10h4" />\n  <path d="M6 14h2v6" />\n  <path d="M14 4h2v6" />\n</svg>',
  '<svg\n  class="lucide lucide-chart-column"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3 3v16a2 2 0 0 0 2 2h16" />\n  <path d="M18 17V9" />\n  <path d="M13 17V5" />\n  <path d="M8 17v-3" />\n</svg>',
  '<svg\n  class="lucide lucide-users"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />\n  <path d="M16 3.128a4 4 0 0 1 0 7.744" />\n  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />\n  <circle cx="9" cy="7" r="4" />\n</svg>',
  '<svg\n  class="lucide lucide-ruler"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z" />\n  <path d="m14.5 12.5 2-2" />\n  <path d="m11.5 9.5 2-2" />\n  <path d="m8.5 6.5 2-2" />\n  <path d="m17.5 15.5 2-2" />\n</svg>',
  '<svg\n  class="lucide lucide-calculator"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="16" height="20" x="4" y="2" rx="2" />\n  <line x1="8" x2="16" y1="6" y2="6" />\n  <line x1="16" x2="16" y1="14" y2="18" />\n  <path d="M16 10h.01" />\n  <path d="M12 10h.01" />\n  <path d="M8 10h.01" />\n  <path d="M12 14h.01" />\n  <path d="M8 14h.01" />\n  <path d="M12 18h.01" />\n  <path d="M8 18h.01" />\n</svg>',
  '<svg\n  class="lucide lucide-pie-chart"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z" />\n  <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />\n</svg>',
  '<svg\n  class="lucide lucide-triangle"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M13.73 4a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />\n</svg>',
]
const islands = [
  'Pesos e grupos',
  'Formas e peças',
  'Caminhos e tempo',
  'Padrões e códigos',
  'Provas e decisões',
]
let mapY = 0
function readMap() {
  if (!narracao) return
  send({
    type: 'narrate',
    text:
      'Matemática. Construtor. Avançado. ' +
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

  home.innerHTML = `<div class="mapTop"><div><strong>Matemática · Construtor · Avançado</strong><h1>Mapa de atividades</h1></div>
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
                  data[id][7] +
                  ' · ' +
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
function projectNext() {
  if (i < 40 || i > 54 || (i - 40) % 3 === 2) return null
  const r = round + 1,
    j = games[game][r + 1]?.indexOf(i + 1)
  return j >= 0 && !complete(i + 1) ? [r, j] : null
}
function next() {
  const link = projectNext()
  if (link) return enter(game, link[0], link[1], false, true)

  const ids = games[game].slice(1, 4)
  const pending = [1, 2, 3].map((k) => (round + k) % 3).find((r) => !ids[r].some(complete))
  if (pending !== undefined) return enter(game, pending, 0, false, true)
  if (game === 24) return menu()
  resumeGame(game + 1)
}
function finish(detail) {
  book.cases[i].detail = detail
  won = true
  pose(2)
  board.inert = true
  answer.inert = true
  remember()
  stats()
  let j = cardMode ? choice : picked
  if (options.length) get('op' + j)?.classList.add('right')
  detail = detail || why || hint.innerText
  let all = totalDone(game) === 3
  msg((oral ? 'Ideia revisada. ' : cardMode ? 'Desafio resolvido! ' : 'Muito bem! ') + detail, true)
  check.innerText = projectNext()
    ? 'Continuar projeto'
    : all
      ? game === 24
        ? 'Ver mapa'
        : 'Próximo jogo'
      : 'Continuar'
  check.classList.add('passed')
  bulb.disabled = true
  const ids = games[game][round + 1]
  const pending = ids.findIndex((id) => !complete(id))
  get('tray').innerHTML =
    ids.length > 1
      ? btn('Ver casos', 'chooseCase()') +
        btn(
          pending < 0 ? 'Outro exemplo' : 'Mais um caso',
          'enter(game,round,' +
            (pending < 0 ? (version + 1) % ids.length : pending) +
            ',false,true)',
        )
      : ''
  if (activeLabs.has(i))
    get('tray').insertAdjacentHTML(
      'beforeend',
      btn('Continuar no laboratório', "send({type:'lab',id:i})"),
    )
  fit()
}
function pose(n) {
  zappy.src = pics[n]
}
