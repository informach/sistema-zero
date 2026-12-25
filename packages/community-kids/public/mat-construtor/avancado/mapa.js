const data = [
  [
    'O gato é mais pesado que o coelho. O coelho é mais pesado que o hamster. Qual é o mais leve dos três?',
    [],
    null,
    [
      'Veja a pista 1. O prato que desce tem o mais pesado.',
      'Veja a pista 2. O coelho ou o hamster é mais leve?',
    ],
    ['O hamster', 'O coelho', 'O gato'],
    [],
    'choice',
    'Quem é mais pesado?',
    [],
  ],
  [
    'A caixa azul é mais pesada que a vermelha. A caixa verde é mais leve que a vermelha. Qual é a ordem, da mais pesada para a mais leve?',
    [],
    null,
    [
      'A caixa vermelha aparece nas duas pistas. Compare as outras com ela.',
      'Qual caixa pesa mais que a vermelha? Ela vem primeiro.',
    ],
    ['Vermelha, azul, verde', 'Azul, vermelha, verde', 'Azul, verde, vermelha'],
    [],
    'choice',
    'Quem é mais pesado?',
    [],
  ],
  [
    'São 4 pacotes com pesos diferentes. Você pesa dois de cada vez. O mais pesado fica na balança e enfrenta o próximo. Quantas pesagens bastam para achar o mais pesado?',
    [4, 3, 2, 6],
    null,
    [
      'Pese A com B. Quem ganhar continua na balança.',
      'Quantos pacotes ainda não foram pesados? Cada um precisa de mais uma pesagem.',
    ],
    [],
    [],
    'numeric',
    'Quem é mais pesado?',
    [],
  ],
  [
    'O urso é mais pesado que a boneca. A boneca e o carrinho têm o mesmo peso. O que dá para dizer do urso e do carrinho?',
    [],
    null,
    [
      'Veja a pista 2. O carrinho pesa igual a quem?',
      'Troque a boneca pelo carrinho na pista 1. Que lado desce?',
    ],
    ['O urso é mais pesado', 'O carrinho é mais pesado', 'Ficam equilibrados'],
    [],
    'choice',
    'Quem é mais pesado?',
    [],
  ],
  [
    'As malas de Debinha e Dedé pesam juntas 60 quilos. As de Dedé e Júlio pesam 70. As de Debinha e Júlio pesam 66. Qual é a mala mais pesada?',
    [],
    null,
    [
      'Compare duas duplas que têm a mesma mala.',
      'A mala de Debinha está na dupla de 60 e na de 66. Que mala entrou no lugar da de Dedé?',
    ],
    ['A de Debinha', 'A de Júlio', 'A de Dedé'],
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
      'Os dois pratos pesam o mesmo. Conte as caixas de cada prato.',
      'O mesmo peso foi repartido em 2 caixas ou em 3. Em qual lado cada caixa fica com mais?',
    ],
    ['A caixa A', 'A caixa B', 'Pesam igual'],
    [],
    'choice',
    'Quem é mais pesado?',
    [],
  ],
  [
    'São 3 pedras. Uma é mais pesada, e as outras duas pesam igual. Qual é o menor número de pesagens para achar a mais pesada?',
    [],
    null,
    [
      'Ponha duas pedras na balança e deixe uma de fora.',
      'Se os pratos ficarem iguais, qual pedra é a mais pesada?',
    ],
    ['1 pesagem', '2 pesagens', '3 pesagens'],
    [],
    'choice',
    'Quem é mais pesado?',
    [],
  ],
  [
    'Debinha diz: “O livro é mais pesado que o caderno, e o caderno é mais pesado que o livro.” O que há de errado?',
    [],
    null,
    [
      'Ponha a primeira frase na balança. Que lado desce?',
      'Agora leia a segunda frase. A balança pode descer dos dois lados?',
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
    [
      'O que você olha antes de tirar qualquer coisa?',
      'Só dá para somar os pesos do outro lado depois de deixar o objeto sozinho.',
    ],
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
    'Os dois pacotes têm balas iguais e pesam o mesmo. Dedé tira 1 bala de cada pacote. Por que a balança continua equilibrada?',
    [],
    null,
    [
      'Compare o que saiu de um lado com o que saiu do outro.',
      'O que aconteceria se a bala saísse de um pacote só?',
    ],
    [
      'Porque saiu o mesmo peso dos dois lados',
      'Porque uma bala é leve demais para a balança',
      'Porque a balança só mexe quando um prato fica vazio',
      'Porque um pacote ficou com mais balas',
    ],
    [],
    'choice',
    'Quem é mais pesado?',
    [],
  ],
  [
    'Um tabuleiro de 4 por 6 quadradinhos vai ser coberto com dominós. Cada dominó cobre 2 quadradinhos. Quantos dominós são necessários?',
    [10, 12, 24],
    null,
    [
      'Quantos quadradinhos tem o tabuleiro? São 4 fileiras de 6.',
      'Cada dominó cobre 2 quadradinhos. Separe o total em pares.',
    ],
    [],
    [],
    'numeric',
    'Cobrir sem deixar buracos',
    [],
  ],
  [
    'Dá para cobrir um tabuleiro de 3 por 3 só com dominós? Cada dominó cobre 2 quadradinhos.',
    [],
    null,
    [
      'Conte os quadradinhos do tabuleiro.',
      'Conte de 2 em 2. Você consegue parar exatamente no total?',
    ],
    ['Sim, com 4 dominós', 'Não, porque 9 é ímpar', 'Sim, com 5 dominós'],
    [],
    'choice',
    'Cobrir sem deixar buracos',
    [],
  ],
  [
    'Um retângulo de 6 por 4 vai ser coberto com quadrados de 2 por 2. Quantos quadrados cabem?',
    [12, 5, 24, 6],
    null,
    [
      'Quantas peças de 2 cabem na largura 6?',
      'Agora veja a altura 4. Quantas fileiras de peças cabem?',
    ],
    [],
    [],
    'numeric',
    'Cobrir sem deixar buracos',
    [],
  ],
  [
    'Um piso de 5 por 5 vai ser coberto com quadrados de 2 por 2. O que acontece?',
    [],
    null,
    [
      'Quantas peças de 2 cabem no lado de 5? Sobra alguma coisa?',
      'Ponha as peças nos cantos e olhe o que ficou livre.',
    ],
    ['Cabe certinho, com 7 peças', 'Cabe certinho, com 6 peças', 'Sobra um pedaço sem cobrir'],
    [],
    'choice',
    'Cobrir sem deixar buracos',
    [],
  ],
  [
    'Uma mesa de 60 por 40 centímetros vai ser coberta com azulejos quadrados de 20 centímetros de lado. Quantos azulejos são necessários?',
    [5, 6, 3, 120],
    null,
    ['Quantas vezes 20 cabe em 60?', 'Agora veja quantas vezes 20 cabe em 40. São as fileiras.'],
    [],
    [],
    'numeric',
    'Cobrir sem deixar buracos',
    [],
  ],
  [
    'Um retângulo de 2 por 6 tem 12 quadradinhos. A peça em L tem 3. A conta 12 ÷ 3 = 4 dá certo. Só essa conta garante que as peças cobrem o retângulo?',
    [],
    null,
    [
      'Tente encaixar duas peças em L, uma virada para a outra.',
      'Duas peças formam um retângulo de 2 por 3. Quantos desses cabem no de 2 por 6?',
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
    'Uma parede de 8 por 3 quadradinhos vai ser coberta com tiras. Cada tira cobre 3 quadradinhos. Quantas tiras são necessárias?',
    [11, 8, 24],
    null,
    [
      'Ponha uma tira em pé. Quantas colunas ela cobre?',
      'A parede tem 8 colunas. Cada tira em pé cobre uma coluna inteira.',
    ],
    [],
    [],
    'numeric',
    'Cobrir sem deixar buracos',
    [],
  ],
  [
    'Debinha pôs um dominó no tabuleiro. Depois, os outros não couberam. O que ela deve fazer?',
    [],
    null,
    [
      'Cubra o tabuleiro e veja se sobra um quadradinho sozinho.',
      'Tire um dominó e gire. Os outros agora cabem?',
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
    'Uma mesa tem 60 centímetros de comprimento e 40 de largura. Cada azulejo é um quadrado de 20 centímetros de lado. Coloque em ordem os passos para saber quantos azulejos cobrem a mesa.',
    [],
    null,
    [
      'Quantos azulejos cabem em cada lado da mesa?',
      'A multiplicação usa os dois números: o do comprimento e o da largura.',
    ],
    [
      'Multiplicar: 3 × 2 = 6 azulejos',
      'Ver quantos cabem na largura: 40 ÷ 20 = 2',
      'Conferir: 2 fileiras de 3 cobrem a mesa toda',
      'Ver quantos cabem no comprimento: 60 ÷ 20 = 3',
    ],
    [],
    'ordering',
    'Cobrir sem deixar buracos',
    [],
  ],
  [
    'Uma folha foi dobrada ao meio duas vezes. Depois ganhou 1 furo no meio da parte dobrada. Quantos furos aparecem quando ela é aberta?',
    [4, 1, 2, 8],
    null,
    [
      'Quantas camadas de papel há depois da primeira dobra?',
      'A segunda dobra dobra o número de camadas. O furo atravessa todas.',
    ],
    [],
    [],
    'numeric',
    'Cobrir sem deixar buracos',
    [],
  ],
  [
    'Uma peça em L deu meia volta. O que mudou?',
    [],
    null,
    [
      'Conte os quadradinhos da peça. Gire duas vezes e conte de novo.',
      'Compare as duas figuras. A forma mudou ou só o lado para onde ela aponta?',
    ],
    ['A peça ganha um quadradinho', 'O contorno fica maior', 'Só a posição da peça'],
    [],
    'choice',
    'Mover sem mudar',
    [],
  ],
  [
    'Monte peças com 4 quadradinhos. Cada quadradinho encosta em outro por um lado inteiro. Peça girada ou espelhada conta como a mesma. Quantas peças diferentes existem?',
    [4, 7, 5, 2],
    null,
    [
      'Comece pela fila de 4. Depois mude um quadradinho de lugar.',
      'Guarde cada forma. O brinquedo avisa quando ela é repetida.',
    ],
    [],
    [],
    'numeric',
    'Mover sem mudar',
    [],
  ],
  [
    'Uma fila de 3 quadradinhos está deitada. Outra fila de 3 está em pé. O que dá para dizer das duas?',
    [],
    null,
    [
      'Gire a fila um quarto de volta. Como ela fica?',
      'Gire mais um quarto. Ela fica em pé ou deitada?',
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
    'Um retângulo de 2 por 3 foi cortado em dois pedaços. Os pedaços mudaram de lugar, sem um ficar em cima do outro. Quantos quadradinhos tem a nova figura?',
    [6, 5, 12, 3],
    null,
    [
      'Conte os quadradinhos do retângulo antes do corte.',
      'Mude os pedaços de lugar no brinquedo e conte outra vez.',
    ],
    [],
    [],
    'numeric',
    'Mover sem mudar',
    [],
  ],
  [
    'Um triângulo foi cortado de um lado do quadrado e colado no outro lado, encaixando certinho. O que dá para dizer da nova figura?',
    [],
    null,
    [
      'Mova o recorte. Alguma parte do papel sumiu?',
      'Compare os cantos da figura de antes e da de depois.',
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
    'Monte peças com 3 quadradinhos. Cada quadradinho encosta em outro por um lado inteiro. Peça girada ou espelhada conta como a mesma. Quantas peças diferentes existem?',
    [1, 4, 2, 6],
    null,
    ['Monte a fila de 3 e guarde.', 'Agora mova só um quadradinho da ponta. Que forma aparece?'],
    [],
    [],
    'numeric',
    'Mover sem mudar',
    [],
  ],
  [
    'A peça L foi virada, como num espelho. Só girando, sem virar de novo, ela encaixa em cima da original?',
    [],
    null,
    [
      'Olhe para que lado aponta o pé do L.',
      'Gire a peça virada um quarto de volta de cada vez. Em algum giro ela fica igual à original?',
    ],
    [
      'Sim, com um giro de meia volta',
      'Sim, com um giro de um quarto',
      'Não, é preciso virar a peça outra vez',
    ],
    [],
    'choice',
    'Mover sem mudar',
    [],
  ],
  [
    'Dedé quer saber se duas figuras são a mesma peça. Por que contar os quadradinhos e medir o contorno ajuda?',
    [],
    null,
    [
      'Conte os quadradinhos. Gire a peça e conte outra vez.',
      'Se uma figura tem 3 quadradinhos e a outra tem 4, elas podem ser a mesma peça?',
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
    'Dedé girou uma peça um quarto de volta para a direita. Depois virou a peça num espelho. Coloque em ordem os passos para ela voltar ao começo.',
    [],
    null,
    [
      'Qual foi a última coisa que Dedé fez?',
      'Para calçar, primeiro a meia e depois o tênis. Para descalçar, o tênis sai antes. Aqui é igual.',
    ],
    [
      'Girar um quarto de volta para a esquerda',
      'Conferir: ela está igual à do começo',
      'Virar a peça no mesmo espelho',
    ],
    [],
    'ordering',
    'Mover sem mudar',
    [],
  ],
  [
    'Dá para cobrir um tabuleiro de 3 por 3 só com dominós, sem deixar buraco?',
    [],
    null,
    [
      'Teste no brinquedo. Quantas casas ficam livres com 4 dominós?',
      'Conte de 2 em 2. O número de casas do tabuleiro aparece na contagem?',
    ],
    [
      'Não, porque o tabuleiro é quadrado',
      'Não, porque 9 é ímpar e cada dominó cobre 2 casas',
      'Sim, com 4 dominós e meio',
      'Sim, basta girar algumas peças',
    ],
    [],
    'choice',
    'Mover sem mudar',
    [],
  ],
  [
    'Uma rua tem 40 metros. Vão plantar uma árvore a cada 10 metros, com uma árvore em cada ponta. Quantas árvores serão plantadas?',
    [5, 4, 40, 3],
    null,
    [
      'Marque uma árvore no 0. Depois ande de 10 em 10.',
      'Conte as marcas, não os espaços. A árvore do 0 também conta.',
    ],
    [],
    [],
    'numeric',
    'Contar para decidir',
    [],
  ],
  [
    'Um livro tem páginas numeradas de 1 a 12. Quantos algarismos foram escritos nos números das páginas?',
    [15, 24, 12, 18],
    null,
    [
      'Quantas páginas têm só 1 algarismo?',
      'As páginas 10, 11 e 12 têm 2 algarismos cada. Junte com as outras.',
    ],
    [],
    [],
    'numeric',
    'Contar para decidir',
    [],
  ],
  [
    'Um auditório tem 6 fileiras com 8 cadeiras cada. 40 pessoas sentaram. Quantas cadeiras ficaram vazias?',
    [48, 26, 40, 8],
    null,
    ['Quantas cadeiras há ao todo nas 6 fileiras?', 'Do total, tire as 40 pessoas que sentaram.'],
    [],
    [],
    'numeric',
    'Contar para decidir',
    [],
  ],
  [
    'Numa festa, cada criança ganhou 2 balões. Havia 30 balões e sobraram 4. Quantas crianças havia?',
    [13, 15, 26, 17],
    null,
    ['Primeiro tire os 4 balões que sobraram.', 'Agora separe os balões entregues de 2 em 2.'],
    [],
    [],
    'numeric',
    'Contar para decidir',
    [],
  ],
  [
    'Uma escada tem 12 degraus. Debinha sobe de 2 em 2. Quantos passos ela dá para chegar ao topo?',
    [7, 12, 6, 24],
    null,
    ['Comece no chão, no 0, e suba de 2 em 2.', 'Quantas vezes o 2 cabe em 12?'],
    [],
    [],
    'numeric',
    'Contar para decidir',
    [],
  ],
  [
    'Um mês de 30 dias começou numa segunda-feira. Quantas segundas-feiras ele tem?',
    [],
    null,
    [
      'O dia 1 é segunda-feira. A próxima vem 7 dias depois.',
      'Ande de 7 em 7 a partir do dia 1, até o fim do mês.',
    ],
    ['4', '5', '6'],
    [],
    'choice',
    'Contar para decidir',
    [],
  ],
  [
    'Numa corrida, Dedé chegou em 4º lugar. Atrás dele chegaram 5 crianças. Quantas crianças correram?',
    [8, 5, 20, 9],
    null,
    [
      'Quem chegou em 4º tem quantas crianças na frente?',
      'Junte quem está na frente, Dedé e quem está atrás.',
    ],
    [],
    [],
    'numeric',
    'Contar para decidir',
    [],
  ],
  [
    'São 2 camisetas e 3 bermudas. A pergunta pede quantas roupas diferentes dá para montar, com uma camiseta e uma bermuda. O que você conta?',
    [],
    null,
    [
      'Escolha uma camiseta. Com quantas bermudas ela combina?',
      'Agora pegue a outra camiseta e combine com as mesmas bermudas.',
    ],
    ['Cada par de camiseta com bermuda, uma vez', 'As 5 peças soltas', 'Só as 3 bermudas'],
    [],
    'choice',
    'Contar para decidir',
    [],
  ],
  [
    'Em uma turma de 20 alunos, 12 jogam futebol, 9 jogam vôlei e 4 jogam os dois. Coloque em ordem os passos para saber quantos não jogam nenhum.',
    [],
    null,
    [
      'Quem joga os dois foi contado duas vezes.',
      'Comece por quem joga os dois. Depois ache quem joga só um esporte.',
    ],
    [
      'Somar todos os que jogam: 8 + 5 + 4 = 17',
      'Separar os 4 que jogam os dois',
      'Tirar da turma: 20 − 17 = 3',
      'Achar quem joga um só: 12 − 4 = 8 e 9 − 4 = 5',
    ],
    [],
    'ordering',
    'Contar para decidir',
    [],
  ],
  [
    'Quantas duplas diferentes dá para formar com 4 amigos?',
    [6, 4, 12],
    null,
    [
      'Comece pelo amigo A. Com quem ele pode fazer dupla?',
      'Depois passe para o B, sem repetir a dupla que ele já fez com o A.',
    ],
    [],
    [],
    'numeric',
    'Contar para decidir',
    [],
  ],
  [
    'Você vai da casa até a escola. Só pode andar para a direita ou para cima. São 3 quadras para a direita e 2 para cima. Quantos caminhos diferentes existem?',
    [5, 6, 8, 10],
    null,
    [
      'Trace um caminho e guarde. Depois troque o lugar de uma subida.',
      'Deixe a primeira subida no começo e mude só a segunda. Depois passe a primeira para a frente.',
    ],
    [],
    [],
    'numeric',
    'Todos os caminhos do quarteirão',
    [],
  ],
  [
    'Da casa à escola há 10 caminhos. D é direita e C é cima. Debinha já escreveu 9. Qual caminho falta na lista?',
    [],
    null,
    [
      'Todo caminho tem 3 letras D e 2 letras C.',
      'Leia os caminhos que começam com C. A segunda subida já apareceu em que lugares?',
    ],
    ['D C D C D', 'C C D D D', 'C D D C D', 'C C C D D'],
    [],
    'choice',
    'Todos os caminhos do quarteirão',
    [],
  ],
  [
    'Da casa à escola há 10 caminhos, só para a direita ou para cima. Quantos deles passam pela praça, o ponto rosa?',
    [5, 6, 4, 10],
    null,
    [
      'De quantos jeitos você chega da casa até a praça?',
      'Agora veja de quantos jeitos você vai da praça até a escola. Combine os dois.',
    ],
    [],
    [],
    'numeric',
    'Todos os caminhos do quarteirão',
    [],
  ],
  [
    'Estas são as 5 peças de 4 quadradinhos. Dê meia volta em cada uma. Quantas ficam com o mesmo desenho de antes?',
    [2, 3, 5, 1],
    null,
    [
      'Toque em cada peça. A sombra mostra onde ela estava.',
      'Conte só as peças que cobrem a sombra inteira.',
    ],
    [],
    [],
    'numeric',
    'Peças de papel quadriculado',
    [],
  ],
  [
    'As 5 peças têm 4 quadradinhos cada. O contorno é a volta por fora da peça. Qual peça tem o menor contorno?',
    [],
    null,
    [
      'Escolha uma peça e conte os lados pintados de vermelho.',
      'Em qual peça os quadradinhos ficam mais juntos? Conte o contorno dela.',
    ],
    ['A fila', 'O quadrado', 'O L', 'O T', 'O S'],
    [],
    'choice',
    'Peças de papel quadriculado',
    [],
  ],
  [
    'Dá para cobrir o tabuleiro de 4 por 5 usando as 5 peças de 4 quadradinhos, uma de cada?',
    [],
    null,
    [
      'Ponha cada peça no brinquedo e conte quantas casas claras e escuras ela cobre.',
      'Uma das peças não cobre 2 claras e 2 escuras. Qual é?',
    ],
    [
      'Não. O T cobre 3 casas de uma cor e 1 da outra',
      'Não. As 5 peças juntas não têm 20 quadradinhos',
      'Sim. A conta 5 × 4 = 20 já garante',
      'Sim. Basta girar as peças até caber',
    ],
    [],
    'choice',
    'Peças de papel quadriculado',
    [],
  ],
  [
    'A casa fica em C1. A escola fica 3 quadras ao norte e 2 a leste da casa. A padaria fica 2 quadras ao sul da escola. A praça fica 1 quadra a oeste da casa.\n\nMonte o mapa visto de cima. Em que quadrado fica cada lugar?',
    [],
    null,
    [
      'No mapa, o norte fica em cima, o sul embaixo, o leste à direita e o oeste à esquerda.',
      'Comece pela escola: saia da casa, suba 3 quadras e ande 2 para a direita.',
    ],
    [
      'Escola em F3, padaria em F1, praça em B1',
      'Escola em E4, padaria em E2, praça em B1',
      'Escola em E4, padaria em E2, praça em D1',
      'Escola em E4, padaria em C4, praça em B1',
    ],
    [],
    'choice',
    'O mapa do meu caminho',
    [],
  ],
  [
    'No mapa, a casa fica em C1. A escola fica 3 quadras ao norte e 2 a leste da casa.\n\nO robô só anda para a frente. Ponha os cartões em ordem para ele ir da casa até a escola.',
    [],
    null,
    [
      'O robô precisa saber de onde sai e para onde está olhando.',
      'A escola fica 3 quadras ao norte. Que cartão leva o robô para o norte?',
    ],
    ['Vire à direita', 'Ande 2 quadras', 'Comece na casa, olhando para o norte', 'Ande 3 quadras'],
    [],
    'ordering',
    'O mapa do meu caminho',
    [],
  ],
  [
    'A escola fica 3 quadras ao norte e 2 a leste da casa. O robô saiu da casa, em C1, olhando para o norte. Ele seguiu três cartões: 1. Ande 3 quadras. 2. Vire à esquerda. 3. Ande 2 quadras.\n\nO robô não chegou à escola. Que cartão precisa mudar?',
    [],
    null,
    [
      'Siga os cartões com o dedo, um de cada vez. Onde o robô sai do caminho?',
      'A escola fica a leste. Quem olha para o norte vira para que lado para ir ao leste?',
    ],
    [
      'O cartão 1: ande 2 quadras',
      'O cartão 2: vire à direita',
      'O cartão 3: ande 3 quadras',
      'Os cartões 1 e 3: troque um pelo outro',
    ],
    [],
    'choice',
    'O mapa do meu caminho',
    [],
  ],
  [
    'Olhe a cerca. As cores se repetem. Qual é o bloco que se repete?',
    [],
    null,
    [
      'Procure a primeira amarela. Que tábuas vêm antes dela?',
      'Depois da amarela a cerca começa de novo. Onde aparece a próxima amarela?',
    ],
    ['Azul, amarela', 'Azul, azul, amarela', 'Azul, azul, amarela, azul'],
    [],
    'choice',
    'O padrão da minha casa',
    [],
  ],
  [
    'A cerca repete azul, azul, amarela. Qual destas tábuas é amarela?',
    [],
    null,
    [
      'Em que posições estão as amarelas que você vê?',
      'Continue de 3 em 3. Você passa por qual desses números?',
    ],
    ['A 20ª', 'A 21ª', 'A 22ª', 'A 25ª'],
    [],
    'choice',
    'O padrão da minha casa',
    [],
  ],
  [
    'Uma cerca repete azul, azul, amarela. Ela tem 20 tábuas e começa com um bloco inteiro. Quantas tábuas são amarelas?',
    [6, 7, 10, 3, 14],
    null,
    [
      'Quantos blocos de 3 cabem em 20 tábuas?',
      'Que cores têm as tábuas que sobram depois dos blocos inteiros?',
    ],
    [],
    [],
    'numeric',
    'O padrão da minha casa',
    [],
  ],
  [
    'Copos de água que Debinha bebeu: segunda 6, terça 4, quarta 7, quinta 5, sexta 8, sábado 3, domingo 2.\n\nMonte o gráfico igual à tabela. Em quantos dias ela bebeu mais de 5 copos?',
    [4, 5, 3],
    null,
    ['Olhe a linha do 5 no gráfico.', 'Quais barras passam dela? A que só encosta não conta.'],
    [],
    [],
    'numeric',
    'A tabela da semana',
    [],
  ],
  [
    'Minutos que Dedé leu: segunda 10, terça 20, quarta 15, quinta 35, sexta 25, sábado 40, domingo 30.\n\nNo gráfico, cada quadradinho vale 5 minutos. Quantos quadradinhos tem a barra de quinta-feira?',
    [35, 8, 7],
    null,
    [
      'Cada quadradinho vale 5 minutos. Dois quadradinhos valem 10.',
      'Conte de 5 em 5 até chegar a 35. Quantos quadradinhos você usou?',
    ],
    [],
    [],
    'numeric',
    'A tabela da semana',
    [],
  ],
  [
    'Páginas que Debinha leu: segunda 12, terça 8, quarta 15, quinta 10, sexta 20, sábado 5, domingo 14.\n\nDe segunda a sexta, quantas páginas ela leu a mais do que no fim de semana?',
    [65, 84, 46, 51, 60],
    null,
    [
      'Separe a semana em duas partes: de segunda a sexta, e sábado com domingo.',
      'Some cada parte. Depois tire a menor da maior.',
    ],
    [],
    [],
    'numeric',
    'A tabela da semana',
    [],
  ],
  [
    'A escola fica 2 quarteirões ao norte e 3 a leste da casa de Debinha. Ela já andou os 3 quarteirões para o leste. Para onde deve virar agora?',
    [],
    null,
    [
      'Ela está olhando para o leste. O norte fica de que lado dela?',
      'Trace os 3 passos para a direita. Para onde está a estrela?',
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
    'Da casa de Debinha até a escola são 2 quarteirões ao norte e 3 a leste. Quantos quarteirões ela anda, no mínimo, seguindo as ruas?',
    [6, 3, 7, 5],
    null,
    [
      'Trace um caminho até a estrela, sem voltar para trás.',
      'Conte os passos para o norte e os passos para o leste. Junte os dois.',
    ],
    [],
    [],
    'numeric',
    'Mapas e instruções',
    [],
  ],
  [
    'Numa rua reta, o parque fica ao norte da praça. A padaria fica ao sul da praça. Debinha vai do parque até a padaria por essa rua. Por onde ela passa?',
    [],
    null,
    [
      'Marque o parque e a padaria no desenho. O que há entre os dois?',
      'No desenho, o norte fica em cima. Ela sobe ou desce?',
    ],
    ['Pela praça, andando para o sul', 'Sem passar pela praça', 'Pela praça, andando para o norte'],
    [],
    'choice',
    'Mapas e instruções',
    [],
  ],
  [
    'Ande 4 quarteirões ao norte, 2 a leste, 1 ao sul e 2 a oeste. No fim, você está quantos quarteirões ao norte do começo?',
    [5, 3, 9, 4],
    null,
    [
      'Trace o caminho com as setas, uma parte de cada vez.',
      'Conte só os passos de subir e de descer.',
    ],
    [],
    [],
    'numeric',
    'Mapas e instruções',
    [],
  ],
  [
    'Debinha está 3 passos ao norte de uma árvore. O tesouro está 3 passos ao sul da árvore. Quantos passos ela anda até o tesouro, em linha reta?',
    [],
    null,
    [
      'Marque o caminho de Debinha até a árvore. Quantos passos são?',
      'Continue da árvore até o tesouro e junte os passos.',
    ],
    ['6 passos para o sul', '3 passos para o sul', '6 passos para o norte'],
    [],
    'choice',
    'Mapas e instruções',
    [],
  ],
  [
    'Dedé explicou: “Saia da porta, vire à direita e ande até a segunda rua.” Debinha saiu de costas para a rua e virou para o lado errado. O que faltou dizer?',
    [],
    null,
    [
      'Vire a figura e olhe a seta vermelha. A direita continua no mesmo lugar?',
      'O que Debinha precisava saber antes de virar?',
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
    'Num mapa, cada quadrado vale 100 metros. A biblioteca fica a 4 quadrados da escola, em linha reta. Quantos metros são?',
    [104, 40, 400, 4],
    null,
    [
      'Quantos metros vale 1 quadrado? E 2 quadrados?',
      'Conte de 100 em 100, um para cada quadrado.',
    ],
    [],
    [],
    'numeric',
    'Mapas e instruções',
    [],
  ],
  [
    'Dedé diz: “Vire à esquerda na padaria.” Debinha diz: “Vire para o norte na padaria.” Qual instrução serve para qualquer pessoa, venha de onde vier?',
    [],
    null,
    ['Vire a figura. O norte mudou de lugar?', 'A esquerda da pessoa mudou de lugar?'],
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
    'Para ir à escola, Debinha andou 3 quadras para o norte e depois 2 para o leste. Coloque em ordem os passos da volta para casa, pelo mesmo caminho.',
    [],
    null,
    [
      'Qual foi o último trecho da ida? Ele é o primeiro da volta.',
      'O contrário de leste é oeste. O contrário de norte é sul.',
    ],
    [
      'Andar 3 quadras para o sul',
      'Chegar em casa',
      'Sair da escola',
      'Andar 2 quadras para o oeste',
    ],
    [],
    'ordering',
    'Mapas e instruções',
    [],
  ],
  [
    'Duas pessoas olham para lados diferentes. Com “vire à direita”, cada uma vai para um lado. Com “vire para o norte”, as duas vão para o mesmo lado. Por quê?',
    [],
    null,
    [
      'Gire a pessoa um quarto de volta. A direita dela continua no mesmo lugar?',
      'Compare a mão direita da pessoa com a seta do norte. Qual das duas mudou?',
    ],
    [
      'O norte fica sempre à direita de quem anda',
      'A direita muda conforme a pessoa se vira. O norte não muda',
      'A direita é sempre o lado leste',
      'Quem anda para o norte nunca precisa virar',
    ],
    [],
    'choice',
    'Mapas e instruções',
    [],
  ],
  [
    'Cada linha do quadro tem 5 números seguidos. A 1ª linha vai de 1 a 5, e a 2ª vai de 6 a 10. Qual é o primeiro número da 6ª linha?',
    [30, 21, 25, 26],
    null,
    [
      'Veja como cada linha começa: 1, 6, 11. Quanto aumenta?',
      'Continue de 5 em 5 até a 6ª linha.',
    ],
    [],
    [],
    'numeric',
    'Padrões em tabelas e figuras',
    [],
  ],
  [
    'Cada linha do quadro tem 5 números seguidos. A 1ª linha vai de 1 a 5, e a 2ª vai de 6 a 10. Em que linha está o número 33?',
    [],
    null,
    [
      'Veja como cada linha termina: 5, 10, 15. Continue de 5 em 5.',
      'Entre quais finais de linha fica o 33?',
    ],
    ['8ª linha', '6ª linha', '7ª linha'],
    [],
    'choice',
    'Padrões em tabelas e figuras',
    [],
  ],
  [
    'Uma cerca é feita com palitos. Com 1 quadrado são 4 palitos. Com 2 quadrados são 7. Com 3 quadrados são 10. Quantos palitos são com 6 quadrados?',
    [24, 22, 19, 18],
    null,
    [
      'Cada quadrado novo usa quantos palitos? Conte só os novos.',
      'O primeiro usa 4. Faltam 5 quadrados.',
    ],
    [],
    [],
    'numeric',
    'Padrões em tabelas e figuras',
    [],
  ],
  [
    'Um jardim tem a forma de um quadrado. Na 1ª etapa tem 1 canteiro. Na 2ª, tem 4. Na 3ª, tem 9. Quantos canteiros ele tem na 5ª etapa?',
    [],
    null,
    [
      'Na 3ª etapa, quantos canteiros há em cada lado?',
      'Em cada etapa o lado aumenta 1. Quantas fileiras há na 5ª, e com quantos canteiros?',
    ],
    ['25', '15', '16'],
    [],
    'choice',
    'Padrões em tabelas e figuras',
    [],
  ],
  [
    'Os números crescem de 6 em 6: 6, 12, 18, 24. Qual é o 8º número?',
    [48, 42, 14, 32],
    null,
    ['O 4º número é 24. Continue somando 6.', 'Do 4º ao 8º número são 4 saltos de 6.'],
    [],
    [],
    'numeric',
    'Padrões em tabelas e figuras',
    [],
  ],
  [
    'Uma torre de latas tem 1 lata em cima, 2 logo abaixo, depois 3, e assim por diante. Quantas latas tem uma torre de 4 andares?',
    [],
    null,
    [
      'Monte a torre até o 4º andar. Quantas latas há em cada um?',
      'Junte os andares: 1 mais 2, mais 3, mais 4.',
    ],
    ['10', '4', '16'],
    [],
    'choice',
    'Padrões em tabelas e figuras',
    [],
  ],
  [
    'O dia 4 deste mês é uma terça-feira. Que dia do mês é a terceira terça-feira depois dela?',
    [25, 11, 18, 7],
    null,
    [
      'De uma terça-feira até a próxima, passam quantos dias?',
      'Ande de 7 em 7 a partir do dia 4. Conte 3 saltos.',
    ],
    [],
    [],
    'numeric',
    'Padrões em tabelas e figuras',
    [],
  ],
  [
    'Numa cerca de palitos, 1 quadrado usa 4 palitos. 2 quadrados em fila usam 7, e 3 usam 10. Que regra dá o número de palitos?',
    [],
    null,
    [
      'Teste cada regra com 2 quadrados. Qual delas dá 7?',
      'Cada quadrado novo põe 3 palitos. E o primeiro tem 1 a mais.',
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
    'A 1ª figura tem 3 bolinhas, a 2ª tem 5 e a 3ª tem 7. O aumento é sempre igual. Coloque em ordem os passos para achar quantas bolinhas tem a 10ª figura.',
    [],
    null,
    [
      'Quantas bolinhas entram de uma figura para a próxima?',
      'Para multiplicar, você precisa do tamanho do aumento e de quantos aumentos são.',
    ],
    [
      'Multiplicar: 9 aumentos de 2 são 18',
      'Contar os aumentos da 1ª até a 10ª: são 9',
      'Juntar as 3 bolinhas da 1ª figura: 3 + 18 = 21',
      'Ver o aumento de uma figura para a outra: 2 bolinhas',
    ],
    [],
    'ordering',
    'Padrões em tabelas e figuras',
    [],
  ],
  [
    'Uma fila de números começa em 5 e cresce de 4 em 4: 5, 9, 13. Qual é o 10º número?',
    [45, 41, 40, 37, 50],
    null,
    ['Do 1º ao 2º número há 1 salto. E do 1º ao 10º?', 'Some esses saltos de 4 ao 5 do começo.'],
    [],
    [],
    'numeric',
    'Padrões em tabelas e figuras',
    [],
  ],
  [
    'Monte uma região preenchida na malha. Conte todos os quadrados que ela contém, de todos os tamanhos, com lados sobre as linhas da malha. Um quadrado de lado 2 contém quatro pequenos e também conta como um quadrado maior.',
    [],
    null,
    [
      'Conte primeiro os quadrados de lado 1. Depois os de lado 2.',
      'Mova o quadrado amarelo pela figura. Conte quantos lugares ele ocupa.',
    ],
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
    [
      'Trace um caminho com as setas. As pedras escuras fecham a passagem.',
      'Conte quantos passos sobem e quantos vão para a direita no caminho mais curto.',
    ],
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
    [
      'A tabela mostra segunda, terça e quarta. Ela diz alguma coisa sobre quinta?',
      'Troque os valores de quinta. As duas possibilidades podem acontecer?',
    ],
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
    'Use os algarismos 0, 2 e 3, sem repetir nenhum. Quantos números de 3 algarismos dá para formar?',
    [6, 2, 3, 4],
    null,
    [
      'Que algarismo não pode ficar na frente?',
      'Ponha o 2 na frente e troque os outros dois. Depois faça o mesmo com o 3.',
    ],
    [],
    [],
    'numeric',
    'Três algarismos trocando de lugar',
    [],
  ],
  [
    'Uma senha tem 3 algarismos. O do meio é 7. O primeiro é o dobro do último. Os três juntos somam 13. Qual é a senha?',
    [274, 373, 472, 874],
    null,
    [
      'Tire o 7 do total. Quanto somam os outros dois?',
      'Um é o dobro do outro e juntos dão 6. Quais são?',
    ],
    [],
    [],
    'numeric',
    'Senha com um sete no meio',
    [],
  ],
  [
    'Dedé usou os algarismos 0, 4 e 5 e formou 405, 450, 504 e 540. Por que ele não contou o 045?',
    [],
    null,
    ['Monte 045 com as cartas. Quantas centenas ele tem?', 'Como você lê 045? Compare com 45.'],
    [
      'É o mesmo que 45, que tem 2 algarismos',
      'O zero não vale nada em nenhum lugar',
      'O 045 repete um algarismo',
    ],
    [],
    'choice',
    'Cadê o 045 na lista?',
    [],
  ],
  [
    'Uma senha usa os algarismos 0, 5 e 6, sem repetir nenhum. Numa senha, o zero pode ficar na frente. Quantas senhas diferentes existem?',
    [6, 4, 3, 9, 5],
    null,
    [
      'Ponha o 0 na frente e troque os outros dois. Quantas senhas aparecem?',
      'Faça o mesmo com o 5 e com o 6 na frente.',
    ],
    [],
    [],
    'numeric',
    'Senha pode começar com zero',
    [],
  ],
  [
    'Debinha tem o triplo de figurinhas de Dedé. Ela dá 2 figurinhas para ele, e os dois ficam com a mesma quantidade. Quantas Debinha tinha no começo?',
    [2, 6, 4, 8],
    null,
    [
      'Escolha com quantas Dedé começa. Passe 2 e veja se as barras ficam iguais.',
      'Debinha tem 3 montinhos e Dedé tem 1. Quantos montinhos ela passa para empatar?',
    ],
    [],
    [],
    'numeric',
    'Duas figurinhas e tudo empata',
    [],
  ],
  [
    'A caixa azul tem o triplo de bolinhas da amarela. Você passa 3 bolinhas da azul para a amarela, e as duas ficam iguais. Com quantas bolinhas cada caixa fica?',
    [3, 9, 12, 6],
    null,
    [
      'Passe 3 bolinhas e compare as barras. Mude o começo até elas empatarem.',
      'A azul tem 3 montinhos e a amarela tem 1. Um montinho muda de caixa. Quantos ficam em cada uma?',
    ],
    [],
    [],
    'numeric',
    'Três bolinhas mudam de caixa',
    [],
  ],
  [
    'Debinha tinha o triplo de conchas de Dedé. Ela deu 4 conchas, e os dois ficaram iguais. Dedé tinha 4 conchas no começo. Por quê?',
    [],
    null,
    [
      'Imagine as conchas de Debinha em 3 montinhos iguais ao de Dedé.',
      'Quantos montinhos precisam mudar de lado para cada um ficar com 2?',
    ],
    [
      'Ela tinha 3 montinhos iguais ao dele e deu 1 inteiro',
      'Ela sempre dá a mesma quantidade que ele tem',
      'O triplo de 4 é 12, e 12 é maior que 4',
    ],
    [],
    'choice',
    'O empate das conchas',
    [],
  ],
  [
    'Uma pilha de cartas tem o triplo da outra. Você passa 5 cartas da maior para a menor, e as duas ficam iguais. Quantas cartas há ao todo?',
    [10, 15, 20, 5],
    null,
    [
      'Pense em montinhos iguais: 3 na pilha maior e 1 na menor.',
      'As 5 cartas que mudam de lado são 1 montinho. Quantos montinhos há ao todo?',
    ],
    [],
    [],
    'numeric',
    'Cinco cartas trocam de pilha',
    [],
  ],
  [
    'O padrão repete estrela, círculo, quadrado. A 28ª figura é uma estrela. Qual destas também é uma estrela?',
    [],
    null,
    [
      'Depois da estrela 28ª vem um círculo. Continue o padrão.',
      'De quantas em quantas posições a estrela volta?',
    ],
    ['A 29ª', 'A 30ª', 'A 31ª', 'A 33ª'],
    [],
    'choice',
    'Quando a estrela volta?',
    [],
  ],
  [
    'O padrão repete estrela, círculo, quadrado. A 29ª figura é um círculo. Em que posição está o próximo círculo?',
    [32, 30, 31, 58],
    null,
    [
      'Continue o padrão depois do círculo da posição 29.',
      'Quantas figuras há no bloco que se repete?',
    ],
    [],
    [],
    'numeric',
    'À espera do próximo círculo',
    [],
  ],
  [
    'Uma luz azul pisca de 4 em 4 segundos. Uma amarela pisca de 6 em 6. Elas acabaram de piscar juntas. Daqui a quantos segundos piscam juntas de novo?',
    [24, 10, 12, 6],
    null,
    [
      'Em que segundos a azul pisca? Conte de 4 em 4.',
      'Agora conte a amarela, de 6 em 6. Qual número aparece nas duas listas primeiro?',
    ],
    [],
    [],
    'numeric',
    'Duas luzes piscando juntas',
    [],
  ],
  [
    'Pense nos números de 1 a 24. Quantos deles não são múltiplos de 4?',
    [6, 20, 17, 18, 24],
    null,
    ['Conte de 4 em 4 até o 24. Quantos múltiplos são?', 'Tire esses múltiplos dos 24 números.'],
    [],
    [],
    'numeric',
    'Quem escapa da tabuada do quatro?',
    [],
  ],
  [
    'Debinha é a 5ª da fila, contando da frente. Contando de trás, ela é a 7ª. Quantas crianças há na fila?',
    [12, 11, 10, 2],
    null,
    [
      'Ela é a 5ª. Quantas crianças estão na frente dela?',
      'Ela é a 7ª de trás para a frente. Quantas estão atrás dela?',
    ],
    [],
    [],
    'numeric',
    'A quinta que também é sétima',
    [],
  ],
  [
    'Um sino tocou 4 vezes. De um toque até o próximo passam 6 segundos. Quantos segundos passam do primeiro ao último toque?',
    [18, 24, 12, 10],
    null,
    [
      'Avance um toque de cada vez e conte os espaços entre eles.',
      'O primeiro toque acontece no zero. Quantos intervalos de 6 segundos vêm depois?',
    ],
    [],
    [],
    'numeric',
    'Quatro toques do sino',
    [],
  ],
  [
    'Uma luz piscou 5 vezes, sempre com o mesmo intervalo. Da primeira à última piscada passaram 12 segundos. Quantos segundos dura cada intervalo?',
    [4, 12, 2, 3],
    null,
    [
      'Quantos espaços existem entre 5 piscadas?',
      'Reparta os 12 segundos por igual entre esses espaços.',
    ],
    [],
    [],
    'numeric',
    'Cinco piscadas em 12 segundos',
    [],
  ],
  [
    'Um sino toca de 4 em 4 segundos. O primeiro toque foi agora, no zero. Em que segundo vem o 6º toque?',
    [24, 16, 20, 10],
    null,
    [
      'O 1º toque é no 0 e o 2º é no 4. Continue de 4 em 4.',
      'Do 1º ao 6º toque há quantos intervalos?',
    ],
    [],
    [],
    'numeric',
    'À espera do sexto toque',
    [],
  ],
  [
    'Um sino toca de 5 em 5 segundos. O primeiro toque é no segundo 0 e o último é no segundo 30. Quantas vezes ele toca?',
    [6, 7, 8, 30],
    null,
    [
      'Marque o toque do 0. Depois ande de 5 em 5 até 30.',
      'Conte os toques marcados, não os espaços.',
    ],
    [],
    [],
    'numeric',
    'Meio minuto de sino',
    [],
  ],
  [
    'Debinha mediu uma mesa com peças de 10 centímetros e usou 12. Dedé mediu a mesma mesa com peças de 15 centímetros e usou 8. As duas medidas podem estar certas?',
    [],
    null,
    [
      'Quantos centímetros dão as 12 peças de 10?',
      'Agora veja quantos centímetros dão as 8 peças de 15. Compare.',
    ],
    [
      'Sim. As duas dão 120 centímetros',
      'Não. A mesa não pode ter duas medidas',
      'Não. Quem usa peças maiores precisa de mais peças',
    ],
    [],
    'choice',
    'Uma mesa, duas medidas',
    [],
  ],
  [
    'Dedé tinha 24 peças. Primeiro usou a metade. Depois usou um terço do que sobrou. Com quantas peças ele ficou?',
    [4, 12, 16, 8],
    null,
    [
      'Quantas peças sobraram depois que ele usou a metade?',
      'Reparta esse resto em 3 partes iguais e tire uma.',
    ],
    [],
    [],
    'numeric',
    'Primeiro metade, depois um terço',
    [],
  ],
  [
    'Dedé e Debinha têm 36 peças cada um. Ele usa a metade e depois um terço do que sobrou. Ela usa um terço e depois a metade do que sobrou. Quem fica com mais peças?',
    [],
    null,
    [
      'Faça as duas partes da conta de Dedé. Depois as de Debinha.',
      'Depois da primeira vez, ele tem 18 e ela tem 24. O que acontece na segunda?',
    ],
    ['Dedé', 'Debinha', 'Ninguém. Os dois ficam com a mesma quantidade'],
    [],
    'choice',
    'Mesmas frações, ordem trocada',
    [],
  ],
  [
    'Debinha tinha 48 peças. Usou a metade e depois um terço do que sobrou. Que parte das 48 peças ela ainda tem?',
    [],
    null,
    ['Ache primeiro com quantas peças ela ficou.', 'Quantas vezes esse resto cabe em 48?'],
    ['A metade', 'Um terço', 'Um sexto'],
    [],
    'choice',
    'Que parte das 48 sobrou?',
    [],
  ],
  [
    'Dedé usou um terço das peças dele. Depois usou a metade do que sobrou. Ficou com 20 peças. Quantas ele tinha no começo?',
    [40, 60, 90, 120, 30],
    null,
    [
      'Comece pelo fim. 20 é a metade de quanto?',
      'Ele tinha usado um terço, então o que sobrou são dois terços. Quanto vale cada terço?',
    ],
    [],
    [],
    'numeric',
    'Restaram vinte peças',
    [],
  ],
  [
    'Na lousa estão os números 1, 2, 3, 4, 5 e 6. Dedé apaga dois deles e escreve a soma no lugar. Ele repete até sobrar um número só. Que número sobra?',
    [11, 15, 12, 21, 6],
    null,
    [
      'Some todos os números da lousa antes de começar.',
      'Troque dois e some tudo outra vez. O total mudou?',
    ],
    [],
    [],
    'numeric',
    'Apaga dois, escreve a soma',
    [],
  ],
  [
    'Dedé diz: “Se os lados de um quadrado dobram, a área também dobra.” Qual exemplo mostra que a frase é falsa?',
    [],
    null,
    [
      'O exemplo precisa ter o lado dobrado. Em qual isso acontece?',
      'Dobre os lados no desenho e conte os quadradinhos do quadrado grande.',
    ],
    [
      'O lado vai de 2 para 3, e a área vai de 4 para 9',
      'O lado vai de 2 para 4, e a área vai de 4 para 16',
      'O lado vai de 2 para 4, e a área vai de 4 para 8',
    ],
    [],
    'choice',
    'Dobrou o lado, dobrou a área?',
    [],
  ],
  [
    'Com 4 quadradinhos, dá para montar uma fila ou um quadrado de 2 por 2. Qual dos dois tem o maior contorno?',
    [],
    null,
    ['Meça o contorno das duas figuras.', 'Conte só os lados que ficam do lado de fora.'],
    ['A fila', 'O quadrado de 2 por 2', 'Os dois têm o mesmo contorno'],
    [],
    'choice',
    'Fila ou quadrado?',
    [],
  ],
  [
    'Uma foto mede 4 por 6 centímetros. Na foto ampliada, o lado menor passou a medir 8, e ela não ficou esticada. Quanto mede o lado maior?',
    [12, 10, 6, 14],
    null,
    [
      'De 4 para 8, o lado menor ficou quantas vezes maior?',
      'Faça o mesmo com o lado de 6 centímetros.',
    ],
    [],
    [],
    'numeric',
    'A foto que cresceu sem esticar',
    [],
  ],
  [
    'Debinha tem 16 metros de cerca para dar a volta em um canteiro de 4 cantos retos. Com qual medida o canteiro tem mais espaço dentro?',
    [],
    null,
    [
      'A cerca é sempre a mesma. Conte os quadradinhos de dentro de cada canteiro.',
      'Faça 1 × 7, 2 × 6, 3 × 5 e 4 × 4. Qual é o maior?',
    ],
    ['1 por 7', '2 por 6', '3 por 5', '4 por 4'],
    [],
    'choice',
    'Dezesseis metros de cerca',
    [],
  ],
  [
    'Uma fila tem 10 quadradinhos, um ao lado do outro. Quanto mede o contorno da fila?',
    [20, 10, 22, 40],
    null,
    ['Quantos lados há na parte de cima da fila? E na de baixo?', 'Não esqueça as duas pontas.'],
    [],
    [],
    'numeric',
    'Dez quadradinhos em fila',
    [],
  ],
  [
    'Debinha diz: “Todo número par é múltiplo de 4.” Qual número mostra que a frase é falsa?',
    [],
    null,
    [
      'O exemplo precisa ser um número par.',
      'Forme grupos de 4 com cada número par. Em qual sobra alguma coisa?',
    ],
    ['8', '7', '10', '12'],
    [],
    'choice',
    'Todo par é múltiplo de quatro?',
    [],
  ],
  [
    'Numa base de 2 por 2, você vê duas torres de 2 cubos olhando de frente. De lado, também vê duas torres de 2 cubos. Qual é o menor número de cubos que dá essas duas vistas?',
    [4, 2, 6, 8],
    null,
    [
      'Teste no brinquedo: tire uma pilha e veja se a frente ou o lado mudou.',
      'Uma torre em cada canto oposto aparece nas duas vistas?',
    ],
    [],
    [],
    'numeric',
    'Torres de frente e de lado',
    [],
  ],
  [
    'Gire a peça um quarto de volta e depois espelhe. Na outra peça, espelhe primeiro e depois gire um quarto de volta. As duas ficam iguais?',
    [],
    null,
    [
      'Teste no brinquedo: gire, espelhe e guarde. Depois faça na outra ordem.',
      'Compare só a marca amarela nas duas peças.',
    ],
    [
      'Não. A marca amarela para em lugares diferentes',
      'Sim. Foram os mesmos dois movimentos',
      'Sim. Girar e espelhar não mudam a peça',
    ],
    [],
    'choice',
    'Girar e espelhar ou o contrário?',
    [],
  ],
  [
    'Numa turma de 20 alunos, 9 jogam bola, 12 nadam e 3 fazem as duas coisas. Quantos não fazem nenhuma das duas?',
    [18, 2, 3, 8],
    null,
    [
      'Ponha no meio os 3 alunos que fazem as duas coisas.',
      'Conte cada aluno uma vez só. Quantos estão dentro dos círculos?',
    ],
    [],
    [],
    'numeric',
    'Nem bola, nem natação',
    [],
  ],
  [
    'Numa turma de 18 alunos, 10 desenham, 9 cantam e 3 fazem as duas coisas. Quantos só desenham?',
    [10, 7, 13, 6],
    null,
    [
      'Ponha no meio os 3 alunos que fazem as duas coisas.',
      'Do grupo que desenha, tire quem também canta.',
    ],
    [],
    [],
    'numeric',
    'Quem desenha e não canta',
    [],
  ],
  [
    'Numa turma de 20 alunos, 11 jogam xadrez, 10 jogam damas e 3 jogam os dois. Quantos jogam só um dos dois jogos?',
    [21, 15, 18, 8, 2],
    null,
    [
      'Quantos jogam xadrez, mas não jogam damas?',
      'Ache também quem só joga damas. Depois junte os dois grupos.',
    ],
    [],
    [],
    'numeric',
    'Xadrez ou damas, só um',
    [],
  ],
  [
    'Numa turma de 22 alunos, 12 têm gato e 11 têm cachorro. 2 não têm nenhum dos dois. Quantos têm gato e cachorro?',
    [1, 23, 20, 3, 5],
    null,
    [
      'Quantos alunos têm pelo menos um bicho?',
      'Some quem tem gato e quem tem cachorro. Quantos passaram desse total?',
    ],
    [],
    [],
    'numeric',
    'Gato e cachorro na mesma casa',
    [],
  ],
  [
    'As letras A, B, C e D formam códigos de 2 letras, sem repetir a letra. AB e BA são códigos diferentes. Quantos códigos existem?',
    [6, 12, 16, 8],
    null,
    [
      'Comece com a letra A. Que letras podem vir depois dela?',
      'Cada uma das 4 letras pode começar. Quantos códigos cada uma começa?',
    ],
    [],
    [],
    'numeric',
    'AB e BA não são iguais',
    [],
  ],
  [
    'São 5 amigos: A, B, C, D e E. Quantas duplas diferentes eles podem formar? A dupla AB é a mesma que BA.',
    [20, 5, 15, 10],
    null,
    [
      'Com quantos amigos o A pode fazer dupla?',
      'Passe para o B sem repetir a dupla AB. Depois o C e o D.',
    ],
    [],
    [],
    'numeric',
    'Cinco amigos, quantas duplas?',
    [],
  ],
  [
    'Helena vai sortear uma dupla entre 4 amigos: A, B, C e D. Todas as duplas têm a mesma chance. Qual é a chance de sair a dupla A e B?',
    [],
    null,
    ['Quantas duplas A pode formar?', 'Junte as duplas sem A: BC, BD e CD. Quantas são ao todo?'],
    ['1 em 4', '1 em 12', '2 em 4', '1 em 6'],
    [],
    'choice',
    'Será que sai a dupla AB?',
    [],
  ],
  [
    'Num torneio com 7 times, cada time joga uma vez com cada um dos outros. Quantos jogos acontecem?',
    [21, 42, 49, 7, 6],
    null,
    [
      'Quantos jogos faz o time A?',
      'O jogo de A com B também é o jogo de B com A. Conte uma vez só.',
    ],
    [],
    [],
    'numeric',
    'Sete times, todos contra todos',
    [],
  ],
  [
    'Vá da bolinha verde até a estrela, só para a direita ou para cima. São 6 caminhos ao todo. Quantos passam pelo ponto rosa?',
    [2, 6, 4, 3],
    null,
    [
      'Trace um caminho que passa pelo ponto rosa e guarde.',
      'De quantos jeitos você chega ao ponto? E de quantos jeitos sai dele até a estrela?',
    ],
    [],
    [],
    'numeric',
    'Quais passam pelo ponto rosa?',
    [],
  ],
  [
    'Vá da bolinha verde até a estrela, só para a direita ou para cima. São 10 caminhos ao todo. Quantos não passam pelo ponto rosa?',
    [6, 4, 10, 5],
    null,
    [
      'Conte primeiro os caminhos que passam pelo ponto rosa.',
      'Tire esses caminhos do total de 10.',
    ],
    [],
    [],
    'numeric',
    'Caminhos que fogem do rosa',
    [],
  ],
  [
    'Da bolinha verde ao ponto rosa há 4 caminhos. Do ponto rosa à estrela há 2. Quantos caminhos vão da bolinha à estrela passando pelo ponto rosa?',
    [6, 8, 7, 15, 4],
    null,
    [
      'Escolha um dos 4 começos. De quantos jeitos ele pode terminar?',
      'São 4 começos, e cada um termina de 2 jeitos.',
    ],
    [],
    [],
    'numeric',
    'Quatro começos, dois finais',
    [],
  ],
  [
    'A frase “todo cartão triangular é listrado” é falsa. O que dá para ter certeza?',
    [],
    null,
    [
      'O que faz a palavra “todo” deixar de valer?',
      'Tire as listras de um cartão só. A frase ainda é verdadeira?',
    ],
    [
      'Nenhum cartão triangular é listrado',
      'Há pelo menos um cartão triangular sem listras',
      'Só um cartão triangular é listrado',
      'Todo cartão listrado é triangular',
      'Metade dos cartões triangulares é listrada',
    ],
    [],
    'choice',
    'A frase falsa dos cartões',
    [],
  ],
  [
    'Debinha leu 2 páginas na segunda, 4 na terça e 9 na quarta. Reparta as páginas para os três dias ficarem iguais. Quantas páginas ficam em cada dia?',
    [15, 4, 5, 9],
    null,
    [
      'Tire páginas da coluna mais alta e ponha na mais baixa.',
      'Junte todas as páginas e reparta por igual nos 3 dias.',
    ],
    [],
    [],
    'numeric',
    'Três dias com as mesmas páginas',
    [],
  ],
  [
    'Dedé fez 3 gols em um jogo, 5 em outro e 10 em outro. Qual é a média de gols por jogo? A média é quanto seria se todos os jogos tivessem o mesmo número de gols.',
    [18, 5, 10, 6],
    null,
    ['Quantos gols ele fez nos três jogos juntos?', 'Reparta esse total em 3 partes iguais.'],
    [],
    [],
    'numeric',
    'A média de gols de Dedé',
    [],
  ],
  [
    'Em três dias Debinha leu 4, 6 e 14 páginas. A média foi 8 por dia. No quarto dia ela não leu nada. O que acontece com a média dos quatro dias?',
    [],
    null,
    [
      'Quantas páginas há ao todo? Esse total mudou no quarto dia?',
      'Reparta as mesmas 24 páginas em 4 dias.',
    ],
    [
      'Fica igual, porque não entrou nenhuma página',
      'Diminui, porque o mesmo total se reparte em mais um dia',
      'Aumenta, porque agora há mais um dia',
    ],
    [],
    'choice',
    'Um dia sem ler nada',
    [],
  ],
  [
    'Dedé quer uma média de 8 páginas por dia em três dias. No primeiro dia leu 5 e no segundo leu 7. Quantas precisa ler no terceiro?',
    [8, 24, 6, 9, 12],
    null,
    [
      'Quantas páginas são 8 por dia em 3 dias?',
      'Quantas ele já leu nos dois primeiros dias? Veja o que falta para o total.',
    ],
    [],
    [],
    'numeric',
    'Páginas que faltam para a média',
    [],
  ],
  [
    'Debinha separou bolinhas em saquinhos de 6. Ela disse que o resto da divisão é 6. O que está certo?',
    [],
    null,
    [
      'Quantas bolinhas enchem um saquinho?',
      'Olhe para o que sobrou. Dá para formar mais um grupo de 6?',
    ],
    [
      'O resto pode ser 6. A conta acabou',
      'Dá para encher mais um saquinho. O resto é 0',
      'O resto certo é 5, o maior que existe',
    ],
    [],
    'choice',
    'Saquinhos de seis, resto seis?',
    [],
  ],
  [
    'Dedé tem entre 20 e 30 figurinhas. De 4 em 4, sobra 1. De 5 em 5, sobram 4. Quantas figurinhas ele tem?',
    [21, 29, 24, 25],
    null,
    [
      'Quais números de 20 a 30 deixam 1 de fora, de 4 em 4?',
      'Teste esses números de 5 em 5. Qual deixa 4 de fora?',
    ],
    [],
    [],
    'numeric',
    'Pistas sobre as figurinhas de Dedé',
    [],
  ],
  [
    'Uma fábrica fez 23.450 adesivos. Em cada caixa vão 1.000. Quantas caixas ficam cheias?',
    [24, 234, 23, 450],
    null,
    [
      'Quantos adesivos cabem em 10 caixas? E em 20?',
      'Depois de 20 caixas ficam 3.450 adesivos. Quantas caixas ainda enchem?',
    ],
    [],
    [],
    'numeric',
    'Adesivos aos milhares',
    [],
  ],
  [
    'Quatro amigos vão repartir 10 reais por igual, sem sobrar nada. Quanto cada um recebe?',
    [],
    null,
    [
      'Dê 1 real para cada um, enquanto der. Quantos reais sobram?',
      'Troque os 2 reais que sobraram por 4 moedas iguais. Quanto vale cada uma?',
    ],
    ['R$ 2,00', 'R$ 4,00', 'R$ 2,20', 'R$ 2,50'],
    [],
    'choice',
    'Dez reais para quatro amigos',
    [],
  ],
  [
    'Em uma conta de menos, Debinha trocou 1 centena por 10 dezenas. O número mudou de valor?',
    [],
    null,
    ['Quanto vale 1 dezena?', 'Some 10 dezenas. Compare com 1 centena.'],
    [
      'Sim. Aumentou, porque agora há mais peças',
      'Sim. Diminuiu, porque saiu uma centena',
      'Não. 10 dezenas valem o mesmo que 1 centena',
    ],
    [],
    'choice',
    'A centena trocada em dezenas',
    [],
  ],
  [
    'Dedé juntou 5 moedas de 50 centavos, 3 de 25 e 4 de 10. Quanto dinheiro ele tem?',
    [],
    null,
    [
      'Quanto valem juntas as 5 moedas de 50 centavos?',
      'Faça o mesmo com as de 25 e as de 10. Depois junte os três valores.',
    ],
    ['R$ 3,25', 'R$ 3,65', 'R$ 2,90', 'R$ 12,00'],
    [],
    'choice',
    'Um punhado de moedas misturadas',
    [],
  ],
  [
    '1.234 passageiros vão viajar de van. Em cada van cabem 7. A conta 1.234 ÷ 7 dá 176 e sobram 2. Quantas vans são necessárias para levar todos?',
    [176, 178, 174, 177],
    null,
    [
      'Os 2 que sobraram também precisam viajar.',
      'As 176 vans já estão cheias. Quantas vans levam os 2 que faltam?',
    ],
    [],
    [],
    'numeric',
    'Dois passageiros de sobra',
    [],
  ],
  [
    'Um fio mede 12 clipes pequenos. O mesmo fio mede 6 clipes grandes. Quantos clipes pequenos têm o tamanho de 1 clipe grande?',
    [6, 18, 72, 2],
    null,
    [
      'Preencha as duas fitas. Onde termina o primeiro clipe grande?',
      'Reparta os 12 pequenos por igual entre os 6 grandes.',
    ],
    [],
    [],
    'numeric',
    'Clipe grande, clipe pequeno',
    [],
  ],
  [
    'Uma viagem começou em 28 de abril e terminou em 3 de maio. Abril tem 30 dias. Quantos dias se passaram do primeiro ao último?',
    [25, 6, 4, 3, 5],
    null,
    [
      'Escreva as datas em ordem: 28, 29, 30, 1, 2, 3.',
      'Conte os saltos de uma data para a outra. O dia da saída ainda não é um dia que passou.',
    ],
    [],
    [],
    'numeric',
    'A viagem que virou o mês',
    [],
  ],
  [
    'Dedé montou retângulos com 12 quadradinhos. O de 3 por 4 tem contorno 14. Ele quer ter certeza de que esse é o menor contorno. O que falta fazer?',
    [],
    null,
    [
      'Que outros retângulos usam exatamente 12 quadradinhos?',
      'Procure dois números que, multiplicados, dão 12.',
    ],
    [
      'Nada. 14 já é um contorno pequeno',
      'Medir também o de 1 por 12 e o de 2 por 6',
      'Medir um retângulo de 5 por 3',
      'Medir de novo o de 3 por 4, virado',
    ],
    [],
    'choice',
    'Como ter certeza do menor?',
    [],
  ],
  [
    'Debinha diz: “Todo quadrado é um retângulo.” Dedé diz: “Todo retângulo é um quadrado.” Quem está certo?',
    [],
    null,
    [
      'Um retângulo tem 4 lados e 4 cantos retos. O quadrado também tem?',
      'Mude a largura. Basta um retângulo que não seja quadrado para derrubar uma das frases.',
    ],
    ['Só Debinha', 'Só Dedé', 'Os dois'],
    [],
    'choice',
    'Debinha, Dedé e o quadrado',
    [],
  ],
  [
    'Você vai pôr peças em 2 caixas. Quantas peças são necessárias, no mínimo, para ter certeza de que uma caixa fica com 6 ou mais?',
    [6, 10, 11, 12],
    null,
    [
      'Tente encher as caixas sem deixar nenhuma chegar a 6.',
      'Quando as duas caixas têm 5, onde cabe a próxima peça?',
    ],
    [],
    [],
    'numeric',
    'Seis peças na mesma caixa',
    [],
  ],
  [
    'São 3 caixas. Quantas peças são necessárias, no mínimo, para ter certeza de que uma caixa fica com 3 ou mais?',
    [7, 3, 6, 9],
    null,
    [
      'Quantas peças cabem em cada caixa sem chegar a 3?',
      'Deixe 2 em cada caixa. O que acontece com a próxima peça?',
    ],
    [],
    [],
    'numeric',
    'Uma trinca, três caixas',
    [],
  ],
  [
    'Dedé vai guardar cartas em 4 envelopes. Ele quer ter certeza de que um envelope fica com 4 ou mais. Por que 12 cartas não bastam?',
    [],
    null,
    [
      'Tente arrumar as 12 cartas sem nenhum envelope chegar a 4.',
      'Reparta as cartas por igual nos 4 envelopes. Quantas ficam em cada um?',
    ],
    [
      'Dá para pôr 3 cartas em cada envelope',
      '12 cartas nunca deixam 4 no mesmo envelope',
      '12 é um número par',
    ],
    [],
    'choice',
    'Por que 12 cartas não bastam?',
    [],
  ],
  [
    'São 5 caixas. Quantas peças são necessárias, no mínimo, para ter certeza de que uma caixa fica com 5 ou mais?',
    [21, 5, 20, 25],
    null,
    [
      'Quantas peças cabem em cada caixa sem chegar a 5?',
      'Deixe 4 em cada uma das 5 caixas. Quantas peças são? O que acontece com a próxima?',
    ],
    [],
    [],
    'numeric',
    'Cinco caixas e uma certeza',
    [],
  ],
  [
    'Este molde tem 1 quadrado e 4 triângulos. Que figura aparece quando ele é dobrado?',
    [],
    null,
    [
      'Deixe o quadrado parado, como base. O que acontece com os triângulos?',
      'As 4 pontas se encontram em cima. Que figura tem uma ponta só em cima?',
    ],
    ['Um cubo', 'Uma pirâmide', 'Um prisma de base triangular', 'Um cone'],
    [],
    'choice',
    'Oficina de peças · Avançado',
    [],
  ],
  [
    'Encha a caixa com as 5 peças. Não pode sobrar espaço, e uma peça não pode entrar na outra.',
    [],
    null,
    [
      'Comece com a peça 5. Ponha a estrela no canto de baixo da base.',
      'Depois ponha a peça 4. Deixe as peças de 1 cubinho para o fim.',
    ],
    [],
    [],
    'pieces',
    'Oficina de peças · Avançado',
    [],
  ],
  [
    'Aresta é a linha onde duas faces se encontram. Quantas arestas tem este prisma de base triangular?',
    [6, 5, 9, 3, 8],
    null,
    [
      'Conte primeiro as arestas do triângulo da frente.',
      'Depois conte as do triângulo de trás e as que ligam os dois.',
    ],
    [],
    [],
    'numeric',
    'Oficina de peças · Avançado',
    [],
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
      [33, 32],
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
      'Conte os quadradinhos e teste se as peças encaixam de verdade.',
      'Conte os quadradinhos e teste se as peças encaixam de verdade.',
    ],
    [
      'Girar e refletir',
      [20, 22],
      [26, 27, 28],
      [108],
      'Siga a marca amarela. Trocar a ordem dos movimentos muda o fim?',
      'Siga a marca amarela. Trocar a ordem dos movimentos muda o fim?',
    ],
    [
      'A oficina de recortes',
      [21, 25, 43],
      [23, 24, 44],
      [45],
      'Gire e espelhe antes de dizer que duas peças são diferentes. Depois compare os contornos.',
      'Gire e espelhe antes de dizer que duas peças são diferentes. Depois compare os contornos.',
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
      'As ruas de Debinha',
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
      'Conte os caminhos até o ponto e depois do ponto. Cada começo combina com cada fim.',
      'Conte os caminhos até o ponto e depois do ponto. Cada começo combina com cada fim.',
    ],
    [
      'Entre dois toques',
      [30, 34, 91, 36],
      [92, 93, 94, 35, 90],
      [133],
      'Marque o início antes de contar os espaços entre duas marcas.',
      'Marque o início antes de contar os espaços entre duas marcas.',
    ],
    [
      'Figuras que crescem',
      [65, 66, 67],
      [72, 68, 69, 70, 71, 73],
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
      'Na média, o total se reparte por igual. Quanto há ao todo, e em quantas partes?',
      'Na média, o total se reparte por igual. Quanto há ao todo, e em quantas partes?',
    ],
    [
      'Lugares e grupos',
      [38, 109],
      [110, 111],
      [112],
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
      'De que valor a parte foi tirada? O segundo desconto é sobre o preço novo.',
      'De que valor a parte foi tirada? O segundo desconto é sobre o preço novo.',
    ],
    [
      'Partes do que sobrou',
      [96],
      [97, 98],
      [99],
      'Depois de cada retirada, a próxima parte é calculada sobre o que sobrou.',
      'Depois de cada retirada, a próxima parte é calculada sobre o que sobrou.',
    ],
    [
      'Basta um exemplo?',
      [75, 101],
      [135, 106],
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
let sortMode = false
// Alguns casos começam com o brinquedo já montado: a troca possível no jogo 3 e as torres do jogo 10.
const COMECO = { 84: { n: 3 }, 107: { stack: [2, 2, 2, 2, 0, 0, 0, 0, 0] } }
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
    ...structuredClone(COMECO[i] || {}),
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
  const escolhas = won ? [] : sortMode ? data[i][4] : options
  const words = [
    normal.innerText,
    brief || won ? '' : instruction.innerText,
    escolhas.length
      ? (sortMode ? 'Passos: ' : 'Respostas: ') +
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
  msg((cardMode ? 'Desafio resolvido! ' : 'Muito bem! ') + detail, true)
  check.innerText = all ? (game === 24 ? 'Ver mapa' : 'Próximo jogo') : 'Continuar'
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
