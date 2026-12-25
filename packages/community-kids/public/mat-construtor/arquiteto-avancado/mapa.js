// Resposta aberta: a criança escreve e compara. Com `so`, basta a parte que a tela confere.
function openQ() {
  return (D.open && !D.so) || D.kind === 'justification'
}
const data = [
    {
      i: 0,
      j: 0,
      t: '0',
      kind: 'numeric',
      q: 'Helena vai pôr 5 livros diferentes em fila na prateleira. De quantas maneiras ela pode fazer isso?',
      o: [],
      d: [
        'Há 5 livros para o primeiro lugar. Quantos sobram para o segundo?',
        'Continue até o último lugar e multiplique: 5 × 4 × 3 × 2 × 1.',
      ],
      e: 'São 5 opções no primeiro lugar, 4 no segundo, 3 no terceiro, 2 no quarto e 1 no último: 5 × 4 × 3 × 2 × 1 = 120.',
      m: '{r} não é o total. Quantos livros podem ir no primeiro lugar? E no segundo, depois que um já saiu da pilha?',
    },
    {
      i: 0,
      j: 1,
      t: '0',
      kind: 'choice',
      q: 'Uma corrida tem 5 participantes. De quantas maneiras pode sair o pódio, com 1º, 2º e 3º lugares?',
      n: [1, 2, 3, 5],
      o: ['10', '125', '60'],
      d: [
        'Cinco pessoas podem ficar em 1º. Quantas sobram para o 2º lugar?',
        'Multiplique as opções dos três lugares: 5 × 4 × 3.',
      ],
      e: '5 opções para o 1º lugar, 4 para o 2º e 3 para o 3º: 5 × 4 × 3 = 60.',
    },
    {
      i: 0,
      j: 2,
      t: '0',
      kind: 'numeric',
      q: 'Um anagrama troca a ordem das letras. Quantos anagramas tem a palavra LIVRO? A palavra LIVRO também conta.',
      o: [],
      d: [
        'As 5 letras são diferentes. Quantas podem vir primeiro?',
        'Depois da primeira letra sobram 4, depois 3. Multiplique até o fim.',
      ],
      e: 'As 5 letras são diferentes: 5 × 4 × 3 × 2 × 1 = 120.',
      m: '{r} não é o total. Fixe o L na frente: de quantos jeitos as outras 4 letras se arrumam?',
    },
    {
      i: 0,
      j: 3,
      t: '0',
      kind: 'choice',
      q: 'Quantos anagramas da palavra BOLA começam com vogal?',
      o: ['24', '12', '6'],
      d: [
        'Quais letras de BOLA são vogais? Só elas podem vir na frente.',
        'Com o O na frente, as outras 3 letras se arrumam de 3 × 2 × 1 jeitos. E com o A?',
      ],
      e: 'Na frente vai O ou A: 2 opções. As outras 3 letras se arrumam de 3 × 2 × 1 = 6 jeitos. 2 × 6 = 12.',
    },
    {
      i: 103,
      j: 0,
      t: 'fila',
      kind: 'justification',
      rubric: [
        'Contei quantas pessoas estão antes e depois de Dedé.',
        'Disse por que 5 + 7 não serve.',
      ],
      q: 'Em uma fila, Dedé é o quinto contando da esquerda e o sétimo contando da direita. Quantas pessoas há na fila?',
      o: [],
      d: [
        'Quantas pessoas estão antes de Dedé? E quantas estão depois?',
        'São 4 antes, 6 depois e o próprio Dedé.',
      ],
      e: 'Antes de Dedé há 4 pessoas e depois há 6. Com ele, são 4 + 1 + 6 = 11. Somar 5 + 7 conta Dedé duas vezes.',
      limit: 4000,
      pede: [
        {
          l: 'Pessoas na fila',
          v: '11',
          d: 'Conte quem está antes e quem está depois de Dedé.',
          e: [
            ['12', '5 + 7 = 12 conta Dedé duas vezes: uma de cada lado.'],
            [
              '13',
              'Dedé entrou nas duas contagens. Ele precisa sair uma vez, e não entrar de novo.',
            ],
            ['10', 'Você contou quem está antes e depois. Faltou o próprio Dedé.'],
          ],
        },
      ],
    },
    {
      i: 0,
      j: 4,
      t: '0',
      kind: 'numeric',
      q: 'Debinha, Dedé, Helena e Júlio vão sentar em fila. Debinha e Dedé querem ficar lado a lado. De quantas maneiras isso pode acontecer?',
      n: [4],
      o: [],
      d: [
        'Junte Debinha e Dedé em um bloco. Com Helena e Júlio, são 3 coisas para pôr em fila.',
        'As 3 coisas se arrumam de 6 jeitos. E dentro do bloco, quem pode vir primeiro?',
      ],
      e: 'O bloco, Helena e Júlio se arrumam de 3 × 2 × 1 = 6 jeitos. No bloco, Debinha pode vir antes ou depois de Dedé: 6 × 2 = 12.',
      m: '{r} não é o total. Pense em Debinha e Dedé como um bloco só. Quantas coisas vão para a fila?',
    },
    {
      i: 27,
      j: 0,
      t: '27',
      kind: 'lab',
      q: 'A, B, C e D vão fazer uma fila. A e B ficam lado a lado. Quantas filas diferentes dá para formar?',
      o: [],
      d: [
        'Junte A e B em um bloco. Agora são 3 coisas para pôr em fila.',
        'As 3 coisas se arrumam de 6 jeitos. Dentro do bloco, pode ser A e B ou B e A.',
      ],
      e: 'O bloco e as outras letras se arrumam de 3 × 2 × 1 = 6 jeitos. A e B podem trocar de lugar dentro do bloco: 6 × 2 = 12.',
      m: '{r} não é o total. Pense em A e B grudados, como uma letra só. Quantas coisas vão para a fila?',
      x: [
        ['6', 'Você contou o bloco sempre na ordem A, B. Ele também pode ser B, A.'],
        ['24', 'Esse é o total de filas sem a regra. Em algumas, A e B ficam separados.'],
        [
          '3',
          'Esses são só os lugares em que o bloco cabe. As outras letras também trocam de lugar.',
        ],
      ],
      lab: { kind: 'seating', count: 4 },
      label: 'Quantas filas?',
    },
    {
      i: 27,
      j: 0,
      t: '27',
      kind: 'lab',
      q: 'A, B, C, D e E vão fazer uma fila. A e B ficam lado a lado. Quantas filas diferentes dá para formar?',
      o: [],
      d: [
        'Junte A e B em um bloco. Agora são 4 coisas para pôr em fila.',
        'As 4 coisas se arrumam de 24 jeitos. Dentro do bloco, pode ser A e B ou B e A.',
      ],
      e: 'O bloco e as outras letras se arrumam de 4 × 3 × 2 × 1 = 24 jeitos. A e B podem trocar de lugar dentro do bloco: 24 × 2 = 48.',
      m: '{r} não é o total. Pense em A e B grudados, como uma letra só. Quantas coisas vão para a fila?',
      x: [
        ['24', 'Você contou o bloco sempre na ordem A, B. Ele também pode ser B, A.'],
        ['120', 'Esse é o total de filas sem a regra. Em algumas, A e B ficam separados.'],
        [
          '4',
          'Esses são só os lugares em que o bloco cabe. As outras letras também trocam de lugar.',
        ],
      ],
      lab: { kind: 'seating', count: 5 },
      label: 'Quantas filas?',
      transfer: true,
    },
    {
      i: 0,
      j: 7,
      t: '0',
      kind: 'choice',
      q: 'Três casais vão sentar em 6 cadeiras em fila. Cada casal fica junto. De quantas maneiras isso pode acontecer?',
      n: [3, 6],
      o: ['6', '48', '720'],
      d: [
        'Pense em cada casal como um bloco. De quantos jeitos 3 blocos ficam em fila?',
        'São 6 jeitos para os blocos. Em cada casal, as duas pessoas ainda podem trocar de lugar.',
      ],
      e: 'Os 3 blocos se arrumam de 3 × 2 × 1 = 6 jeitos. Cada casal pode sentar de 2 jeitos: 6 × 2 × 2 × 2 = 48.',
    },
    {
      i: 1,
      j: 3,
      t: '1',
      kind: 'numeric',
      q: 'Seis pessoas vão sentar em uma mesa redonda. Se todas só giram ao redor da mesa, a ordem continua a mesma. Quantas ordens diferentes há?',
      n: [6],
      o: [],
      d: [
        'Deixe uma pessoa parada em um lugar. Quantas ainda vão escolher onde sentar?',
        'As outras 5 se arrumam de 5 × 4 × 3 × 2 × 1 jeitos.',
      ],
      e: 'Uma pessoa fica parada, como referência. As outras 5 se arrumam de 5 × 4 × 3 × 2 × 1 = 120 jeitos.',
      m: '{r} não é o total. Deixe uma pessoa parada, para não contar os giros. De quantos jeitos as outras 5 se arrumam?',
    },
    {
      i: 28,
      j: 0,
      t: '28',
      kind: 'lab',
      q: 'A, B, C e D sentam em uma mesa redonda. Só girar a mesa não muda a ordem. Quantas ordens diferentes há?',
      o: [],
      d: [
        'Deixe o A parado. Quais letras ainda mudam de lugar?',
        'As outras 3 letras se arrumam de 3 × 2 × 1 jeitos.',
      ],
      e: 'Com o A parado, as outras 3 letras se arrumam de 3 × 2 × 1 = 6 jeitos.',
      m: '{r} não é o total. O A fica parado. De quantos jeitos as outras 3 letras se arrumam?',
      x: [
        ['24', '24 conta cada giro como uma ordem nova. Cada ordem apareceu 4 vezes.'],
        ['3', 'Você juntou as ordens espelhadas. Aqui, trocar os lados dá outra ordem.'],
      ],
      lab: { kind: 'seating', count: 4 },
      label: 'Quantas ordens?',
    },
    {
      i: 28,
      j: 0,
      t: '28',
      kind: 'lab',
      q: 'A, B, C, D e E sentam em uma mesa redonda. Só girar a mesa não muda a ordem. Quantas ordens diferentes há?',
      o: [],
      d: [
        'Deixe o A parado. Quais letras ainda mudam de lugar?',
        'As outras 4 letras se arrumam de 4 × 3 × 2 × 1 jeitos.',
      ],
      e: 'Com o A parado, as outras 4 letras se arrumam de 4 × 3 × 2 × 1 = 24 jeitos.',
      m: '{r} não é o total. O A fica parado. De quantos jeitos as outras 4 letras se arrumam?',
      x: [
        ['120', '120 conta cada giro como uma ordem nova. Cada ordem apareceu 5 vezes.'],
        ['12', 'Você juntou as ordens espelhadas. Aqui, trocar os lados dá outra ordem.'],
      ],
      lab: { kind: 'seating', count: 5 },
      label: 'Quantas ordens?',
      transfer: true,
    },
    {
      i: 0,
      j: 6,
      t: '0',
      kind: 'numeric',
      q: 'Um anagrama troca a ordem das letras. Quantos anagramas diferentes tem a palavra ARARA?',
      n: [5],
      o: [],
      d: [
        'Só importa onde ficam os dois R. O A vai nos outros lugares.',
        'Escolha 2 dos 5 lugares para os R: 5 × 4 ÷ 2.',
      ],
      e: 'Basta escolher os 2 lugares dos R entre 5. São 5 × 4 = 20 escolhas em ordem, e trocar um R pelo outro não muda nada: 20 ÷ 2 = 10.',
      m: '{r} não é o total. Procure só os lugares dos dois R. Os A ocupam o que sobra.',
    },
    {
      i: 0,
      j: 8,
      t: '0',
      kind: 'ordering',
      q: 'Quantas sequências de 3 letras diferentes dá para montar com A, B, C e D? Ponha os passos em ordem.',
      n: [],
      o: [],
      d: [
        'Comece pelo primeiro lugar da sequência.',
        'Cada passo usa o resultado do passo anterior. A conferência vem no fim.',
      ],
      e: 'São 4 opções no primeiro lugar, 3 no segundo e 2 no terceiro: 4 × 3 × 2 = 24. Das 24, 6 começam com A, e 4 × 6 = 24.',
      order: [
        { label: 'Com uma letra já usada, restam 3 e depois 2 opções' },
        { label: 'Multiplicar as opções: 4 × 3 × 2 = 24' },
        { label: 'Conferir o 24: são 6 com cada letra na frente, e 4 × 6 = 24' },
        { label: 'Ver que o primeiro lugar tem 4 opções' },
      ],
    },
    {
      i: 96,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Use os algarismos 0, 2 e 3, sem repetir. Quantos números de três algarismos dá para formar?',
      o: [],
      d: [
        'O primeiro algarismo não pode ser 0. Quais sobram?',
        'Com o 2 na frente, dá para formar 203 e 230. E com o 3 na frente?',
      ],
      e: 'Na frente vai o 2 ou o 3: 203, 230, 302 e 320. São 2 × 2 = 4 números.',
      m: '{r} não é o total. Escreva os que começam com 2. Depois, os que começam com 3.',
    },
    {
      i: 97,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Use 0, 3 e 4, sem repetir, para formar números de três algarismos. Quantos deles são pares?',
      o: [],
      d: [
        'Um número é par quando termina em 0, 2, 4, 6 ou 8. Quais finais servem aqui?',
        'Terminados em 0: 340 e 430. E terminados em 4, sem o 0 na frente?',
      ],
      e: 'Terminam em 0: 340 e 430. Termina em 4: 304. São 3 números pares.',
      m: '{r} não é o total. Olhe só o último algarismo: ele precisa ser 0 ou 4.',
    },
    {
      i: 98,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Use 0, 4 e 5. Agora pode repetir. Quantos números de três algarismos dá para formar?',
      o: [],
      d: [
        'O primeiro algarismo não pode ser 0. Quantas opções ele tem?',
        'No segundo e no terceiro lugar valem os três algarismos. Multiplique as opções.',
      ],
      e: 'O primeiro lugar tem 2 opções. O segundo e o terceiro têm 3 cada um: 2 × 3 × 3 = 18.',
      m: '{r} não é o total. Conte as opções de cada lugar, da esquerda para a direita. Depois multiplique.',
    },
    {
      i: 95,
      j: 0,
      t: 'decimal',
      kind: 'justification',
      rubric: [
        'Separei os números pelo primeiro algarismo.',
        'Disse por que o 0 não vai na frente.',
      ],
      q: 'Use 0, 6 e 7, sem repetir. Quantos números de três algarismos dá para formar? Como você sabe que não falta nenhum?',
      o: [],
      d: [
        'O 0 não pode ir na frente. Quais algarismos podem?',
        'Com o 6 na frente, há dois números. Com o 7 na frente, também.',
      ],
      e: 'São 4. Com o 6 na frente: 607 e 670. Com o 7 na frente: 706 e 760. O 0 não vai na frente, então não falta nenhum.',
      limit: 4000,
      pede: [
        {
          l: 'Quantos números',
          v: '4',
          d: 'Separe pelo primeiro algarismo: 6 ou 7.',
          e: [
            ['6', '6 conta também os que começam com 0. Esses têm só dois algarismos.'],
            ['2', '2 são os números com um algarismo na frente. O outro também pode ir na frente.'],
          ],
        },
      ],
    },
    {
      i: 0,
      j: 5,
      t: '0',
      kind: 'choice',
      q: 'Use os algarismos 0, 1, 2, 3 e 4, sem repetir. Quantos números de 3 algarismos dá para formar?',
      n: [3, 0, 1, 2, 3, 4],
      o: ['100', '48', '60'],
      d: [
        'O primeiro algarismo não pode ser 0. Quantas opções ele tem?',
        'Depois do primeiro, o 0 volta a valer. Sobram 4 opções para o segundo e 3 para o terceiro.',
      ],
      e: 'O primeiro lugar tem 4 opções, o segundo tem 4, porque o 0 volta a valer, e o terceiro tem 3: 4 × 4 × 3 = 48.',
    },
    {
      i: 1,
      j: 2,
      t: '1',
      kind: 'choice',
      q: 'Quantos números de 4 algarismos usam só algarismos ímpares? Pode repetir.',
      o: ['500', '3.125', '625'],
      d: [
        'Quais são os algarismos ímpares? Conte quantos são.',
        'Cada um dos 4 lugares tem 5 opções. Multiplique.',
      ],
      e: 'Os ímpares são 1, 3, 5, 7 e 9. São 5 opções em cada um dos 4 lugares: 5 × 5 × 5 × 5 = 625.',
    },
    {
      i: 1,
      j: 4,
      t: '1',
      kind: 'choice',
      q: 'Em quantos números de dois algarismos o das dezenas é maior que o das unidades? O 41 é um deles.',
      n: [2],
      o: ['36', '45', '50'],
      d: [
        'Com dezena 1, só o 10 serve. Com dezena 2, servem 20 e 21.',
        'A dezena 3 dá 3 números. Continue até a dezena 9 e some.',
      ],
      e: 'A dezena 1 dá 1 número, a dezena 2 dá 2, e assim até a dezena 9, que dá 9. 1 + 2 + 3 + 4 + 5 + 6 + 7 + 8 + 9 = 45.',
    },
    {
      i: 25,
      j: 0,
      t: '25',
      kind: 'lab',
      q: 'Use os algarismos de 0 a {count-1}. Quantos números de {width} algarismos seguem as regras ligadas no quadro? O primeiro não pode ser 0.',
      o: [],
      d: [
        'Escolha um primeiro algarismo no quadro. Quantos números aparecem?',
        'Faça isso com cada primeiro algarismo, menos o 0. Depois some.',
      ],
      e: '',
      m: '{r} não é o total. Conte os números de cada primeiro algarismo, um de cada vez, e some.',
      lab: {
        kind: 'digits',
        count: 4,
        width: 2,
        repeat: false,
        firstOdd: false,
        lastEven: true,
        required: -1,
        sum: -1,
      },
      label: 'Quantos números?',
    },
    {
      i: 25,
      j: 0,
      t: '25',
      kind: 'lab',
      q: 'Use os algarismos de 0 a {count-1}. Quantos números de {width} algarismos seguem as regras ligadas no quadro? O primeiro não pode ser 0.',
      o: [],
      d: [
        'Escolha um primeiro algarismo no quadro. Quantos números aparecem?',
        'Faça isso com cada primeiro algarismo, menos o 0. Depois some.',
      ],
      e: '',
      m: '{r} não é o total. Conte os números de cada primeiro algarismo, um de cada vez, e some.',
      lab: {
        kind: 'digits',
        count: 5,
        width: 3,
        repeat: false,
        firstOdd: false,
        lastEven: true,
        required: -1,
        sum: -1,
      },
      label: 'Quantos números?',
      transfer: true,
    },
    {
      i: 30,
      j: 0,
      t: '30',
      kind: 'lab',
      q: 'Use os algarismos de 0 a {count-1}. Quantas senhas de {width} algarismos seguem as regras ligadas no quadro? A senha pode começar com 0.',
      o: [],
      d: [
        'Escolha um primeiro algarismo no quadro. Quantas senhas aparecem?',
        'Faça isso com cada primeiro algarismo. O 0 também vale. Depois some.',
      ],
      e: '',
      m: '{r} não é o total. Conte as senhas de cada primeiro algarismo, incluindo o 0, e some.',
      lab: {
        kind: 'digits',
        count: 4,
        width: 2,
        repeat: false,
        firstOdd: false,
        lastEven: true,
        required: -1,
        sum: -1,
      },
      label: 'Quantas senhas?',
    },
    {
      i: 30,
      j: 0,
      t: '30',
      kind: 'lab',
      q: 'Use os algarismos de 0 a {count-1}. Quantas senhas de {width} algarismos seguem as regras ligadas no quadro? A senha pode começar com 0.',
      o: [],
      d: [
        'Escolha um primeiro algarismo no quadro. Quantas senhas aparecem?',
        'Faça isso com cada primeiro algarismo. O 0 também vale. Depois some.',
      ],
      e: '',
      m: '{r} não é o total. Conte as senhas de cada primeiro algarismo, incluindo o 0, e some.',
      lab: {
        kind: 'digits',
        count: 5,
        width: 3,
        repeat: false,
        firstOdd: false,
        lastEven: true,
        required: -1,
        sum: -1,
      },
      label: 'Quantas senhas?',
      transfer: true,
    },
    {
      i: 6,
      j: 0,
      t: '6',
      kind: 'numeric',
      q: 'Dedé tem 5 camisetas e 4 calças. Quantas combinações de roupa dá para montar com uma camiseta e uma calça?',
      n: [5, 4],
      o: [],
      d: [
        'Escolha uma camiseta. Com quantas calças ela combina?',
        'Cada uma das 5 camisetas combina com 4 calças.',
      ],
      e: 'Cada camiseta combina com 4 calças. São 5 camisetas: 5 × 4 = 20 combinações.',
      m: '{r} não é o total. Cada camiseta combina com todas as 4 calças.',
    },
    {
      i: 6,
      j: 1,
      t: '6',
      kind: 'numeric',
      q: 'Dedé tem 5 camisetas, e 2 são estampadas. Tem 4 calças, e 1 é estampada. Ele não junta duas estampas. Quantas combinações sobram?',
      n: [5, 4],
      o: [],
      d: [
        'Sem a regra, são 5 × 4 combinações. Quais delas juntam duas estampas?',
        'São 2 camisetas estampadas com 1 calça estampada: 2 combinações proibidas.',
      ],
      e: 'São 5 × 4 = 20 combinações. As proibidas são 2 × 1 = 2. Sobram 20 − 2 = 18.',
      m: '{r} não é o que sobra. Conte todas as combinações e tire só as que juntam duas estampas.',
    },
    {
      i: 6,
      j: 2,
      t: '6',
      kind: 'justification',
      rubric: [
        'Contei todas as combinações sem a regra.',
        'Disse quais são proibidas e quantas são.',
      ],
      q: 'Debinha tem 6 blusas, e 3 são estampadas. Tem 5 saias, e 2 são estampadas. Ela não junta duas estampas. Quantas combinações sobram?',
      n: [6, 5],
      o: [],
      d: [
        'Quantas combinações há sem a regra? Multiplique 6 por 5.',
        'As proibidas são as 3 blusas estampadas com as 2 saias estampadas.',
      ],
      e: 'São 6 × 5 = 30 combinações. As proibidas são 3 × 2 = 6. Sobram 30 − 6 = 24. Dá para conferir: 3 blusas lisas com 5 saias são 15, e 3 estampadas com 3 saias lisas são 9. 15 + 9 = 24.',
      limit: 4000,
      pede: [
        {
          l: 'Combinações que sobram',
          v: '24',
          d: 'Conte todas e tire as que juntam duas estampas.',
          e: [
            ['30', '30 são todas. Faltou tirar as que juntam duas estampas.'],
            ['6', '6 são as proibidas. Quantas sobram?'],
            [
              '25',
              'Você tirou 3 + 2. Cada blusa estampada não combina com 2 saias: são 3 × 2 proibidas.',
            ],
            ['9', 'Você só juntou peças lisas. Uma estampada com uma lisa também pode.'],
          ],
        },
      ],
    },
    {
      i: 113,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Monte códigos de 2 letras diferentes com A, B, C e D. AB e BA são códigos diferentes. Quantos códigos dá para montar?',
      n: [4],
      o: [],
      d: [
        'Quantos códigos começam com A?',
        'Cada uma das 4 letras pode vir na frente, e sobram 3 para o segundo lugar.',
      ],
      e: 'São 4 letras para o primeiro lugar e 3 para o segundo: 4 × 3 = 12.',
      m: '{r} não é o total. Conte os códigos que começam com A. As outras letras fazem o mesmo.',
    },
    {
      i: 114,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Entre 5 pessoas, quantas duplas diferentes dá para formar? A dupla A e B é a mesma que B e A.',
      n: [5],
      o: [],
      d: [
        'Se a ordem contasse, seriam 5 × 4 escolhas.',
        'Cada dupla aparece duas vezes nessas 20 escolhas.',
      ],
      e: 'Em ordem, são 5 × 4 = 20 escolhas. Cada dupla aparece duas vezes: 20 ÷ 2 = 10.',
      m: '{r} não é o total. A faz dupla com 4 pessoas. B faz dupla nova com quantas?',
    },
    {
      i: 115,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Seis colegas jogam damas. Cada um joga uma vez com cada um dos outros. Quantas partidas acontecem?',
      n: [6],
      o: [],
      d: [
        'Cada colega joga com 5. Quem mais está em cada partida?',
        '6 × 5 conta cada partida duas vezes. Divida por 2.',
      ],
      e: 'Cada um joga 5 partidas: 6 × 5 = 30. Cada partida entrou duas vezes na conta: 30 ÷ 2 = 15.',
      m: '{r} não é o total. Some: A joga 5, B joga mais 4, C joga mais 3. Continue.',
    },
    {
      i: 112,
      j: 0,
      t: 'contagem',
      kind: 'justification',
      rubric: [
        'Disse em qual escolha a ordem importa.',
        'Expliquei por que a outra conta é dividida por 2.',
      ],
      q: 'Um grupo tem 8 pessoas. De quantas maneiras dá para escolher capitão e vice? E uma dupla sem cargos?',
      n: [8],
      o: [],
      d: [
        'Para capitão e vice, a ordem importa: 8 opções e depois 7.',
        'Na dupla sem cargos, trocar as duas pessoas não muda nada. Divida por 2.',
      ],
      e: 'Capitão e vice: 8 × 7 = 56. Na dupla sem cargos, A e B é a mesma que B e A. Cada dupla entrou duas vezes: 56 ÷ 2 = 28.',
      limit: 4000,
      pede: [
        {
          l: 'Capitão e vice',
          v: '56',
          d: 'São 8 opções para capitão. Quantas sobram para vice?',
          e: [
            ['64', '64 deixa a mesma pessoa ser capitão e vice.'],
            ['28', '28 é sem cargos. Trocar capitão com vice dá outra escolha.'],
          ],
        },
        {
          l: 'Dupla sem cargos',
          v: '28',
          d: 'Cada dupla apareceu duas vezes na primeira conta.',
          e: [['56', '56 conta a dupla A e B e também B e A. Sem cargos, são a mesma.']],
        },
      ],
    },
    {
      i: 0,
      j: 9,
      t: '0',
      kind: 'choice',
      q: 'Entre 5 pessoas, há 5 × 4 = 20 maneiras de chamar duas, uma depois da outra. Mas as duplas são só 10. Por quê?',
      n: [5],
      o: [
        'Metade das pessoas não faz dupla',
        'A pessoa não faz dupla com ela mesma',
        'Cada dupla foi contada duas vezes',
        'Cada pessoa entra em uma dupla só',
      ],
      d: [
        'Chamar A e depois B forma qual dupla? E chamar B e depois A?',
        'Cada dupla pode ser chamada em duas ordens.',
      ],
      e: 'A dupla A e B sai de dois jeitos: A primeiro ou B primeiro. Por isso cada dupla entrou duas vezes nas 20: 20 ÷ 2 = 10.',
    },
    {
      i: 80,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Entre 6 pessoas, quantos grupos de 3 dá para formar sem que A e B fiquem no mesmo grupo?',
      n: [6],
      o: [],
      d: [
        'Conte todos os grupos de 3. Depois conte só os que juntam A e B.',
        'Nos grupos com A e B, falta uma pessoa. Ela pode ser qualquer uma das outras 4.',
      ],
      e: 'Todos os grupos de 3: 6 × 5 × 4 ÷ 6 = 20. Com A e B juntos, a terceira pessoa é uma das outras 4: 4 grupos. 20 − 4 = 16.',
      m: '{r} não é o total. São 20 grupos de 3 ao todo. Quantos deles têm A e B juntos?',
    },
    {
      i: 81,
      j: 0,
      t: 'combinatoria',
      kind: 'justification',
      rubric: ['Contei todos os grupos de 3.', 'Contei os que juntam A e B e tirei do total.'],
      q: 'Entre 7 pessoas, quantos grupos de 3 dá para formar sem que A e B fiquem no mesmo grupo?',
      n: [7],
      o: [],
      d: [
        'Conte todos os grupos de 3. Depois conte só os que juntam A e B.',
        'Nos grupos com A e B, falta uma pessoa. Ela pode ser qualquer uma das outras 5.',
      ],
      e: 'Todos os grupos de 3: 7 × 6 × 5 ÷ 6 = 35. Com A e B juntos, a terceira pessoa é uma das outras 5: 5 grupos. 35 − 5 = 30.',
      limit: 4000,
      pede: [
        {
          l: 'Grupos permitidos',
          v: '30',
          d: 'Conte todos os grupos de 3 e tire os que juntam A e B.',
          e: [
            ['35', '35 são todos os grupos. Alguns juntam A e B.'],
            ['5', '5 são os grupos proibidos. Quantos sobram?'],
            [
              '34',
              'Você tirou só um grupo. A e B podem ter qualquer uma das outras 5 pessoas como companhia.',
            ],
          ],
        },
      ],
    },
    {
      i: 82,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Entre 8 pessoas, quantos grupos de 3 dá para formar sem que A e B fiquem no mesmo grupo?',
      n: [8],
      o: [],
      d: [
        'Conte todos os grupos de 3. Depois conte só os que juntam A e B.',
        'Nos grupos com A e B, falta uma pessoa. Ela pode ser qualquer uma das outras 6.',
      ],
      e: 'Todos os grupos de 3: 8 × 7 × 6 ÷ 6 = 56. Com A e B juntos, a terceira pessoa é uma das outras 6: 6 grupos. 56 − 6 = 50.',
      m: '{r} não é o total. São 56 grupos de 3 ao todo. Quantos deles têm A e B juntos?',
    },
    {
      i: 79,
      j: 0,
      t: 'combinatoria',
      kind: 'justification',
      rubric: ['Contei todos os grupos de 3.', 'Contei os que juntam A e B e tirei do total.'],
      q: 'Entre 10 pessoas, quantos grupos de 3 dá para formar sem que A e B fiquem no mesmo grupo?',
      n: [10],
      o: [],
      d: [
        'Conte todos os grupos de 3. Depois conte só os que juntam A e B.',
        'Nos grupos com A e B, falta uma pessoa. Ela pode ser qualquer uma das outras 8.',
      ],
      e: 'Todos os grupos de 3: 10 × 9 × 8 ÷ 6 = 120. Com A e B juntos, a terceira pessoa é uma das outras 8: 8 grupos. 120 − 8 = 112.',
      limit: 4000,
      pede: [
        {
          l: 'Grupos permitidos',
          v: '112',
          d: 'São 120 grupos de 3 ao todo. Tire os que juntam A e B.',
          e: [
            ['120', '120 são todos os grupos. Alguns juntam A e B.'],
            ['8', '8 são os grupos proibidos. Quantos sobram?'],
            [
              '119',
              'Você tirou só um grupo. A e B podem ter qualquer uma das outras 8 pessoas como companhia.',
            ],
            ['720', '720 é 10 × 9 × 8. Essa conta repete o mesmo grupo em 6 ordens.'],
          ],
        },
      ],
    },
    {
      i: 1,
      j: 5,
      t: '1',
      kind: 'numeric',
      q: 'Uma urna tem bolas numeradas de 1 a 20. De quantas maneiras dá para tirar duas bolas juntas com soma par?',
      o: [],
      d: [
        'A soma é par quando as duas bolas são pares ou as duas são ímpares.',
        'São 10 pares e 10 ímpares. Quantas duplas dá para formar com 10 bolas?',
      ],
      e: 'Duas pares: 10 × 9 ÷ 2 = 45. Duas ímpares: também 45. 45 + 45 = 90.',
      m: '{r} não é o total. Conte as duplas de bolas pares. Depois, as de bolas ímpares.',
    },
    {
      i: 1,
      j: 0,
      t: '1',
      kind: 'choice',
      q: 'Em uma malha, você sai de A e vai até B só para a direita ou para cima. São 3 passos para a direita e 2 para cima. Quantos caminhos há?',
      o: ['6', '5', '10'],
      d: [
        'São 5 passos. Escolha quais 2 deles são para cima.',
        'O primeiro passo para cima tem 5 lugares e o segundo tem 4. A ordem dos dois não importa.',
      ],
      e: 'São 5 passos, e 2 são para cima. 5 × 4 ÷ 2 = 10 maneiras de escolher quais são.',
    },
    {
      i: 117,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Em uma malha, saia de (0, 0) e chegue a (2, 2), só para a direita ou para cima. Quantos caminhos passam por (1, 1)?',
      n: [0, 0, 2, 2, 1, 1],
      o: [],
      d: [
        'De quantos jeitos você vai de (0, 0) até (1, 1)?',
        'São 2 jeitos até (1, 1) e 2 jeitos dali até (2, 2). Cada começo combina com cada fim.',
      ],
      e: 'Até (1, 1) há 2 jeitos. De lá até (2, 2), mais 2. 2 × 2 = 4 caminhos.',
      m: '{r} não é o total. Conte os jeitos de chegar a (1, 1). Depois, os de sair dali até o fim.',
    },
    {
      i: 118,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Em uma malha, saia de (0, 0) e chegue a (3, 2), só para a direita ou para cima. Quantos caminhos não passam por (2, 1)?',
      n: [0, 0, 3, 2, 2, 1],
      o: [],
      d: [
        'Primeiro conte os que passam. Até (2, 1) são 3 passos, e 1 deles é para cima.',
        'Passam 3 × 2 = 6 caminhos. No total há 10.',
      ],
      e: 'Até (2, 1) há 3 passos, e 1 deles é para cima: 3 jeitos. De lá até o fim, 2 jeitos. 3 × 2 = 6 passam. No total são 10 caminhos: 10 − 6 = 4 não passam.',
      m: '{r} não é o total. Conte todos os caminhos e tire os que passam por (2, 1).',
    },
    {
      i: 116,
      j: 0,
      t: 'caminhos',
      kind: 'justification',
      rubric: [
        'Dividi o caminho em duas partes: até (3, 1) e dali até o fim.',
        'Usei o total para achar os que não passam.',
      ],
      q: 'Em uma malha, saia de (0, 0) e chegue a (4, 2), só para a direita ou para cima. Quantos caminhos passam por (3, 1)? E quantos não passam?',
      n: [0, 0, 4, 2, 3, 1],
      o: [],
      d: [
        'Até (3, 1) são 4 passos, e 1 deles é para cima. De quantos jeitos dá para chegar lá?',
        'De (3, 1) até o fim há 2 jeitos. No total são 6 × 5 ÷ 2 caminhos.',
      ],
      e: 'Até (3, 1) há 4 passos, e 1 deles é para cima: 4 jeitos. De lá até o fim, 2 jeitos. 4 × 2 = 8 passam. No total são 6 × 5 ÷ 2 = 15 caminhos: 15 − 8 = 7 não passam.',
      limit: 4000,
      pede: [
        {
          l: 'Passam por (3, 1)',
          v: '8',
          d: 'Conte os jeitos até (3, 1) e os jeitos dali até o fim.',
          e: [
            ['4', '4 são os jeitos de chegar a (3, 1). Dali até o fim há mais 2.'],
            ['6', 'Você somou 4 + 2. Cada começo combina com cada fim: a conta é de vezes.'],
            ['15', '15 são todos os caminhos.'],
          ],
        },
        {
          l: 'Não passam',
          v: '7',
          d: 'Tire do total os que passam. São 15 caminhos ao todo.',
          e: [['15', '15 são todos os caminhos. Tire os que passam por (3, 1).']],
        },
      ],
    },
    {
      i: 29,
      j: 0,
      t: '29',
      kind: 'lab',
      q: 'D é um passo para a direita e C é um passo para cima. Quantos caminhos têm 2 passos D e 2 passos C, sem dois C seguidos?',
      o: [],
      d: [
        'Procure os que têm dois D e dois C. Depois tire os que têm CC.',
        'Os dois C precisam de um D entre eles, pelo menos. Tente começar com C e depois com D.',
      ],
      e: 'Com 2 D e 2 C há 6 caminhos. Três deles têm CC: DDCC, DCCD e CCDD. Sobram CDCD, CDDC e DCDC: 3.',
      m: '{r} não é o total. Marque no quadro só os caminhos com dois D e dois C. Depois tire os que têm CC.',
      x: [
        ['6', '6 são todos os caminhos com dois D e dois C. Alguns têm dois C seguidos.'],
        ['16', '16 são todas as linhas do quadro. Muitas não têm dois D e dois C.'],
        [
          '8',
          '8 junta linhas com quantidades diferentes de D. Conte só as que têm dois D e dois C.',
        ],
      ],
      lab: { kind: 'arrangement', size: 2, take: 4, ordered: true, repeat: true, selected: [] },
      label: 'Quantos caminhos?',
    },
    {
      i: 29,
      j: 0,
      t: '29',
      kind: 'lab',
      q: 'D é um passo para a direita e C é um passo para cima. Quantos caminhos têm 3 passos D e 1 passo C?',
      o: [],
      d: [
        'O caminho tem 4 passos. Só um deles é C.',
        'O C pode ser o primeiro, o segundo, o terceiro ou o quarto passo.',
      ],
      e: 'O único C pode ser o 1º, o 2º, o 3º ou o 4º passo: 4 caminhos. Com um C só, nunca há dois seguidos.',
      m: '{r} não é o total. Em que passo pode ficar o único C?',
      x: [
        ['3', '3 são os passos para a direita. A pergunta é em quantos lugares o C pode ficar.'],
        ['16', '16 são todas as linhas do quadro. Conte só as que têm um C.'],
      ],
      lab: { kind: 'arrangement', size: 2, take: 4, ordered: true, repeat: true, selected: [] },
      label: 'Quantos caminhos?',
      transfer: true,
    },
    {
      i: 26,
      j: 0,
      t: '26',
      kind: 'lab',
      q: 'De 1 a {size}, quantos números são múltiplos de {multiplesA} ou de {multiplesB}?',
      o: [],
      d: [
        'Marque no quadro os múltiplos de {multiplesA}. Quantos são?',
        'Marque também os de {multiplesB} que faltam. Os que já estão marcados não contam de novo.',
      ],
      e: 'São 6 múltiplos de 2 e 4 de 3. O 6 e o 12 estavam nas duas listas: 6 + 4 − 2 = 8.',
      m: '{r} não é o total. Marque no quadro os múltiplos de {multiplesA} e os de {multiplesB}. Cada número conta uma vez só.',
      x: [
        ['10', 'Você somou as duas listas. Quem está nas duas entrou duas vezes.'],
        ['2', 'Você contou só os que estão nas duas listas. Basta ser múltiplo de um dos dois.'],
        ['6', 'Esses são só os múltiplos de {multiplesA}.'],
        ['4', 'Esses são só os múltiplos de {multiplesB}.'],
      ],
      lab: { kind: 'sets', size: 12, multiplesA: 2, multiplesB: 3 },
      label: 'Quantos números?',
    },
    {
      i: 26,
      j: 0,
      t: '26',
      kind: 'lab',
      q: 'De 1 a {size}, quantos números são múltiplos de {multiplesA} ou de {multiplesB}?',
      o: [],
      d: [
        'Marque no quadro os múltiplos de {multiplesA}. Quantos são?',
        'Marque também os de {multiplesB} que faltam. Os que já estão marcados não contam de novo.',
      ],
      e: 'São 5 múltiplos de 3 e 4 de 4. O 12 estava nas duas listas: 5 + 4 − 1 = 8.',
      m: '{r} não é o total. Marque no quadro os múltiplos de {multiplesA} e os de {multiplesB}. Cada número conta uma vez só.',
      x: [
        ['9', 'Você somou as duas listas. Quem está nas duas entrou duas vezes.'],
        ['1', 'Você contou só os que estão nas duas listas. Basta ser múltiplo de um dos dois.'],
        ['5', 'Esses são só os múltiplos de {multiplesA}.'],
        ['4', 'Esses são só os múltiplos de {multiplesB}.'],
      ],
      lab: { kind: 'sets', size: 16, multiplesA: 3, multiplesB: 4 },
      label: 'Quantos números?',
      transfer: true,
    },
    {
      i: 1,
      j: 1,
      t: '1',
      kind: 'numeric',
      q: 'De 1 a 1.000, quantos números não são múltiplos de 2 nem de 5?',
      o: [],
      d: [
        'Um número assim termina em que algarismos?',
        'Ele termina em 1, 3, 7 ou 9. Em cada dez números, 4 servem.',
      ],
      e: 'Só servem os que terminam em 1, 3, 7 ou 9. São 4 em cada dez. Em 1.000 há 100 dezenas: 4 × 100 = 400.',
      m: '{r} não é o total. Conte no primeiro bloco, de 1 a 10. Quantos não são múltiplos de 2 nem de 5?',
    },
    {
      i: 1,
      j: 8,
      t: '1',
      kind: 'ordering',
      q: 'De 1 a 28, quantos números são múltiplos de 2 ou de 7? Ponha os passos em ordem.',
      o: [],
      d: [
        'Comece pelo passo que só usa os números da pergunta.',
        'A soma vem antes de tirar a repetição.',
      ],
      e: 'São 14 + 4 − 2 = 16 números. O 14 e o 28 estavam nas duas listas.',
      order: [
        { label: 'Ver que, nesse 18, o 14 e o 28 entraram duas vezes' },
        { label: 'Contar os múltiplos de 2 e os de 7: são 14 e 4' },
        { label: 'Tirar a repetição: 18 − 2 = 16' },
        { label: 'Somar as duas contagens: 14 + 4 = 18' },
      ],
    },
    {
      i: 1,
      j: 9,
      t: '1',
      kind: 'justification',
      rubric: [
        'Contei os múltiplos de 3 e os de 5: 10 e 6.',
        'Disse por que tirei 2 da soma: o 15 e o 30 foram contados duas vezes.',
      ],
      q: 'De 1 a 30, quantos números são múltiplos de 3 ou de 5?',
      n: [3, 5, 15, 1, 30],
      o: [],
      d: [
        'Quantos múltiplos de 3 há até 30? E de 5?',
        'São 10 e 6. Quais números estão nas duas listas?',
      ],
      e: 'São 10 múltiplos de 3 e 6 de 5. O 15 e o 30 estão nas duas listas e entraram duas vezes. 10 + 6 − 2 = 14.',
      limit: 800,
      pede: [
        {
          l: 'Quantos números',
          v: '14',
          d: 'Some as duas listas e tire os repetidos.',
          e: [
            ['16', '16 conta o 15 e o 30 duas vezes. Eles estão nas duas listas.'],
            ['2', '2 são os que estão nas duas listas. Basta ser múltiplo de um dos dois.'],
            ['12', 'Você tirou os repetidos duas vezes. Eles ainda contam uma vez.'],
          ],
        },
      ],
    },
    {
      i: 124,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Em uma turma de 19 alunos, 9 jogam xadrez, 11 jogam damas e 3 jogam os dois. Quantos não jogam nenhum?',
      o: [],
      d: [
        'Os 3 que jogam os dois já estão nos 9 e nos 11. Quantos alunos jogam algum jogo?',
        '9 + 11 − 3 = 17 jogam algum. Quantos faltam para 19?',
      ],
      e: 'Jogam algum: 9 + 11 − 3 = 17. Os 3 estavam nas duas contas. 19 − 17 = 2 não jogam nenhum.',
      m: '{r} não confere. Preencha no quadro só xadrez, só damas e nenhum. Tudo junto precisa dar 19.',
    },
    {
      i: 125,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Em uma turma de 21 alunos, 10 jogam xadrez, 12 jogam damas e 3 jogam os dois. Quantos jogam um jogo só?',
      o: [],
      d: [
        'Dos 10 que jogam xadrez, 3 jogam também damas. Quantos jogam só xadrez?',
        'Só xadrez são 7. Faça o mesmo com damas e some.',
      ],
      e: 'Só xadrez: 10 − 3 = 7. Só damas: 12 − 3 = 9. 7 + 9 = 16 jogam um jogo só.',
      m: '{r} não é o total. Tire os 3 que jogam os dois de cada grupo. Depois some.',
    },
    {
      i: 126,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Em uma turma de 19 alunos, 11 jogam xadrez, 9 jogam damas e 2 não jogam nenhum. Quantos jogam os dois?',
      n: [19, 11, 9, 3],
      o: [],
      d: [
        'Tire os 2 que não jogam. Quantos alunos jogam algum jogo?',
        'São 17 alunos, mas 11 + 9 = 20. Quem entrou duas vezes?',
      ],
      e: 'Jogam algum: 19 − 2 = 17. Mas 11 + 9 = 20. Os 3 a mais foram contados duas vezes: são os que jogam os dois.',
      m: '{r} não confere. Faça 11 + 9 e compare com quantos alunos jogam algum jogo.',
    },
    {
      i: 123,
      j: 0,
      t: 'conjuntos',
      kind: 'justification',
      rubric: [
        'Tirei os 3 que jogam os dois de cada grupo.',
        'Conferi que as quatro partes somam 22.',
      ],
      q: 'Em uma turma de 22 alunos, 13 jogam xadrez, 10 jogam damas e 3 jogam os dois. Quantos jogam só xadrez? E quantos não jogam nenhum?',
      o: [],
      d: [
        'Dos 13 que jogam xadrez, 3 jogam também damas.',
        'Só xadrez são 10 e só damas são 7. Com os 3, quantos faltam para 22?',
      ],
      e: 'Só xadrez: 13 − 3 = 10. Só damas: 10 − 3 = 7. Com os 3 dos dois: 10 + 7 + 3 = 20. Faltam 2 para 22, que não jogam nenhum.',
      limit: 4000,
      pede: [
        {
          l: 'Só xadrez',
          v: '10',
          d: 'Dos 13 que jogam xadrez, 3 jogam também damas.',
          e: [['13', '13 junta quem joga só xadrez e quem joga os dois. Tire os 3.']],
        },
        {
          l: 'Nenhum',
          v: '2',
          d: 'Some só xadrez, só damas e os dois. Quanto falta para 22?',
          e: [['5', 'Faltou contar os 3 que jogam os dois.']],
        },
      ],
    },
    {
      i: 1,
      j: 7,
      t: '1',
      kind: 'choice',
      q: 'De quantas maneiras dá para guardar 3 bolas iguais em 2 caixas, uma azul e uma verde?',
      o: ['8', '4', '6'],
      d: [
        'Como as bolas são iguais, só importa quantas vão na caixa azul.',
        'A azul pode ficar com 0, 1, 2 ou 3 bolas. A verde fica com o resto.',
      ],
      e: 'A caixa azul pode ter 0, 1, 2 ou 3 bolas, e a verde fica com o resto. São 4 maneiras.',
    },
    {
      i: 31,
      j: 0,
      t: '31',
      kind: 'lab',
      q: 'Há 7 fichas em 3 caixas. De qualquer jeito que você arrume, alguma caixa fica com pelo menos quantas fichas?',
      o: [],
      d: [
        'Espalhe as fichas do jeito mais igual que der. Quantas ficam na caixa mais cheia?',
        'Se cada caixa tivesse só 2 fichas, caberiam 6. E a ficha que sobra?',
      ],
      e: 'Com 2 fichas em cada caixa cabem só 6. Ainda sobra 1 ficha, e alguma caixa chega a 3.',
      m: 'Com {r}, dá para escapar? Espalhe as fichas do jeito mais igual que der e olhe a caixa mais cheia.',
      x: [
        ['7', '7 é quando todas vão na mesma caixa. Isso pode acontecer, mas não é garantido.'],
        ['2', 'Com no máximo 2 em cada caixa cabem 6 fichas. São 7.'],
        ['1', 'Com 1 em cada caixa cabem só 3 fichas. São 7.'],
        ['4', 'Dá para espalhar as fichas sem nenhuma caixa chegar a 4. Tente no quadro.'],
      ],
      lab: { kind: 'drawers', boxes: 3, positions: [0, 0, 0, 0, 0, 0, 0] },
      label: 'Pelo menos quantas?',
    },
    {
      i: 31,
      j: 0,
      t: '31',
      kind: 'lab',
      q: 'Há 10 fichas em 4 caixas. De qualquer jeito que você arrume, alguma caixa fica com pelo menos quantas fichas?',
      o: [],
      d: [
        'Espalhe as fichas do jeito mais igual que der. Quantas ficam na caixa mais cheia?',
        'Se cada caixa tivesse só 2 fichas, caberiam 8. E a ficha que sobra?',
      ],
      e: 'Com 2 fichas em cada caixa cabem só 8. Ainda sobram 2 fichas, e alguma caixa chega a 3.',
      m: 'Com {r}, dá para escapar? Espalhe as fichas do jeito mais igual que der e olhe a caixa mais cheia.',
      x: [
        ['10', '10 é quando todas vão na mesma caixa. Isso pode acontecer, mas não é garantido.'],
        ['2', 'Com no máximo 2 em cada caixa cabem 8 fichas. São 10.'],
        ['1', 'Com 1 em cada caixa cabem só 4 fichas. São 10.'],
        ['4', 'Dá para espalhar as fichas sem nenhuma caixa chegar a 4. Tente no quadro.'],
      ],
      lab: { kind: 'drawers', boxes: 4, positions: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
      label: 'Pelo menos quantas?',
      transfer: true,
    },
    {
      i: 5,
      j: 7,
      t: '5',
      kind: 'choice',
      q: 'Cinco amigos têm, juntos, 47 figurinhas. O que dá para garantir?',
      o: [
        'Algum deles tem pelo menos 10 figurinhas',
        'Todos têm pelo menos 9 figurinhas',
        'Algum deles tem exatamente 10 figurinhas',
      ],
      d: [
        'Se cada um tivesse 9, quantas figurinhas seriam?',
        '5 × 9 = 45. Ainda sobram 2 figurinhas. Quem fica com elas?',
      ],
      e: 'Se todos tivessem no máximo 9, seriam no máximo 5 × 9 = 45. São 47, então alguém tem 10 ou mais.',
    },
    {
      i: 57,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Você põe peças em 4 caixas, sem escolher a caixa. Quantas peças garantem que alguma caixa fica com pelo menos 3?',
      n: [3, 4],
      o: [],
      d: [
        'Tente encher as caixas sem nenhuma chegar a 3. Quantas peças cabem?',
        'Cabem 2 em cada caixa: 8 peças. E a próxima?',
      ],
      e: 'Com 2 peças em cada caixa, cabem 4 × 2 = 8 sem chegar a 3. A 9ª peça faz alguma caixa chegar a 3.',
      m: 'Com {r} peças, teste no quadro: dá para ficar sem 3 em nenhuma caixa?',
    },
    {
      i: 55,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Agora são só 2 caixas. Quantas peças garantem que alguma caixa fica com pelo menos 5?',
      n: [5, 2],
      o: [],
      d: [
        'Tente encher as 2 caixas sem nenhuma chegar a 5. Quantas peças cabem?',
        'Cabem 4 em cada caixa: 8 peças. E a próxima?',
      ],
      e: 'Com 4 peças em cada caixa, cabem 2 × 4 = 8 sem chegar a 5. A 9ª peça faz alguma caixa chegar a 5.',
      m: 'Com {r} peças, teste no quadro: dá para ficar sem 5 em nenhuma caixa?',
    },
    {
      i: 56,
      j: 0,
      t: 'gavetas',
      kind: 'choice',
      q: 'Há 15 peças em 3 caixas. Dá para garantir que alguma caixa tem 6 peças ou mais?',
      n: [6, 3],
      o: [
        'Sim: a conta 15 ÷ 3 garante',
        'Sim: uma caixa pode ficar com 15',
        'Não: podem ficar 5, 5 e 5',
        'Não: podem ficar 4, 4 e 4',
      ],
      d: [
        'Tente espalhar as 15 peças sem nenhuma caixa chegar a 6.',
        'Quantas peças cabem em 3 caixas com 5 em cada uma?',
      ],
      e: 'Com 5 peças em cada caixa, as 15 cabem e nenhuma chega a 6. Só a 16ª peça daria a garantia.',
    },
    {
      i: 54,
      j: 0,
      t: 'gavetas',
      kind: 'justification',
      rubric: [
        'Mostrei como 18 peças ficam sem 4 em nenhuma caixa.',
        'Disse o que acontece com a 19ª peça.',
      ],
      q: 'Você põe peças em 6 caixas, sem escolher a caixa. Quantas peças garantem que alguma caixa fica com pelo menos 4? Por que uma a menos não garante?',
      n: [4, 6],
      o: [],
      d: [
        'Tente encher as 6 caixas sem nenhuma chegar a 4. Quantas peças cabem?',
        'Cabem 3 em cada caixa: 18 peças. E a próxima?',
      ],
      e: 'Com 3 peças em cada caixa, cabem 6 × 3 = 18, e nenhuma chega a 4. Por isso 18 não garantem. A 19ª peça faz alguma caixa chegar a 4.',
      limit: 4000,
      pede: [
        {
          l: 'Peças que garantem',
          v: '19',
          d: 'Encha as caixas sem chegar a 4. Depois ponha mais uma peça.',
          e: [
            ['18', 'Com 18 ainda dá para escapar: 3 em cada caixa.'],
            ['24', '24 é 6 × 4, com 4 em todas as caixas. Basta uma caixa com 4.'],
            ['7', '7 peças garantem só uma caixa com 2.'],
          ],
        },
      ],
    },
    {
      i: 83,
      j: 0,
      t: 'probabilidade',
      kind: 'justification',
      rubric: [
        'Contei os jeitos de fazer soma 2 e soma 7.',
        'Comparei as duas chances e disse se Júlio está certo.',
      ],
      q: 'Júlio lança dois dados e diz que todas as somas, de 2 a 12, têm a mesma chance. Calcule a chance de sair soma 2 e a de sair soma 7. Ele está certo?',
      o: [],
      d: [
        'O primeiro dado tem 6 faces e o segundo também: são 36 resultados. Quantos dão soma 2?',
        'Soma 2 só sai com 1 e 1. Para soma 7, liste: 1 e 6, 2 e 5…',
      ],
      e: 'São 6 × 6 = 36 resultados. Soma 2 sai só com 1 e 1: 1/36. Soma 7 sai de 6 jeitos: 6/36 = 1/6. A soma 7 tem mais chance, então Júlio se enganou.',
      limit: 4000,
      pede: [
        {
          l: 'Chance da soma 2',
          v: '1/36',
          d: 'São 36 resultados. Quantos deles dão soma 2?',
          e: [
            ['1/11', 'Você tratou as 11 somas como iguais. Conte os resultados dos dados: são 36.'],
            ['2/36', 'Só há um jeito: 1 no primeiro dado e 1 no segundo.'],
            ['1/6', '1/6 é a chance de um dado só. Aqui os dois precisam sair 1.'],
          ],
        },
        {
          l: 'Chance da soma 7',
          v: '6/36',
          d: 'Conte no quadro os pares que somam 7. O total é 36.',
          e: [
            ['1/11', 'Você tratou as 11 somas como iguais. Conte os resultados dos dados: são 36.'],
            ['3/36', '1 e 6 é diferente de 6 e 1: o primeiro dado muda. Conte os dois.'],
            ['7/36', 'Conte de novo os pares que somam 7 no quadro.'],
          ],
        },
      ],
    },
    {
      i: 87,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'As medidas são 2, 4 e 9, e a média é 5. Entra uma medida bem maior: 102. Qual é a nova média?',
      n: [2, 4, 9, 102],
      o: [],
      d: ['Some as quatro medidas.', '2 + 4 + 9 + 102 = 117. Divida pelo número de medidas.'],
      e: '2 + 4 + 9 + 102 = 117. São 4 medidas: 117 ÷ 4 = 29,25. Um valor muito alto puxou a média para cima.',
      m: '{r} não confere. Some as quatro medidas e divida por 4.',
    },
    {
      i: 88,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'As medidas são 3, 5 e 10, e a mediana é 5, o valor do meio. Entra o 103. Qual é a nova mediana?',
      n: [3, 5, 10, 103],
      o: [],
      d: [
        'Ponha as quatro medidas em ordem: 3, 5, 10 e 103. Quais ficam no meio?',
        'Com quatro medidas, a mediana fica no meio do 5 e do 10.',
      ],
      e: 'Em ordem: 3, 5, 10 e 103. No meio ficam 5 e 10. A mediana é (5 + 10) ÷ 2 = 7,5.',
      m: '{r} não confere. Com quatro números, a mediana fica no meio do 2º e do 3º: entre 5 e 10.',
    },
    {
      i: 89,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'As medidas são 4, 6 e 11. Depois entra o 104. Quanto a média aumentou?',
      n: [4, 6, 11, 104],
      o: [],
      d: [
        'Ache a média das três medidas. Depois, a média das quatro.',
        'Antes: 21 ÷ 3 = 7. Depois: 125 ÷ 4. Quanto aumentou?',
      ],
      e: 'Antes: 21 ÷ 3 = 7. Depois: 125 ÷ 4 = 31,25. A média aumentou 31,25 − 7 = 24,25.',
      m: '{r} não confere. Calcule a média antes e a média depois. A resposta é a diferença.',
    },
    {
      i: 86,
      j: 0,
      t: 'dados',
      kind: 'choice',
      q: 'As medidas são 6, 8 e 13. Depois entra o 106. O que muda mais, a média ou a mediana?',
      n: [6, 8, 13, 106],
      o: [
        'A mediana, porque a lista cresceu',
        'A média, porque o 106 entra na soma',
        'As duas mudam igual',
        'Nenhuma muda',
      ],
      d: [
        'A média vai de 9 para 133 ÷ 4. E a mediana, que era 8?',
        'Em ordem, ficam 6, 8, 13 e 106. A nova mediana fica entre 8 e 13.',
      ],
      e: 'A média vai de 9 para 33,25: aumenta 24,25. A mediana vai de 8 para 10,5: aumenta 2,5. O 106 entra inteiro na soma, mas na mediana é só mais um da lista.',
    },
    {
      i: 4,
      j: 0,
      t: '4',
      kind: 'numeric',
      q: 'Uma turma tem 20 estudantes. Cada um está em 3 clubes, e cada clube tem 5 estudantes. Quantos clubes há?',
      o: [],
      d: [
        'Cada estudante faz 3 inscrições. Quantas são ao todo?',
        'São 60 inscrições. Cada clube tem 5 delas.',
      ],
      e: '20 estudantes com 3 clubes cada fazem 20 × 3 = 60 inscrições. Cada clube tem 5: 60 ÷ 5 = 12 clubes.',
      m: 'Com {r} clubes de 5 estudantes, há {5*r} inscrições. Quantas os 20 estudantes fazem?',
    },
    {
      i: 4,
      j: 1,
      t: '4',
      kind: 'choice',
      q: 'Um sólido tem 20 faces, todas triângulos. Quantas arestas ele tem?',
      o: ['20', '60', '30'],
      d: [
        'Cada triângulo tem 3 lados. Quantos lados são ao todo?',
        'São 60 lados. Cada aresta junta duas faces.',
      ],
      e: '20 triângulos têm 20 × 3 = 60 lados. Cada aresta junta 2 faces e foi contada duas vezes: 60 ÷ 2 = 30.',
    },
    {
      i: 4,
      j: 2,
      t: '4',
      kind: 'numeric',
      q: 'Em um encontro, cada pessoa apertou a mão de 4 outras. Foram 30 apertos de mão. Quantas pessoas havia?',
      o: [],
      d: [
        'Em cada aperto participam 2 pessoas. Quantas participações há em 30 apertos?',
        'São 60 participações. Cada pessoa fez 4.',
      ],
      e: 'Em 30 apertos há 30 × 2 = 60 participações. Cada pessoa fez 4: 60 ÷ 4 = 15 pessoas.',
      m: 'Com {r} pessoas e 4 apertos cada, são {4*r} participações. Em 30 apertos há quantas?',
    },
    {
      i: 4,
      j: 3,
      t: '4',
      kind: 'choice',
      q: 'Em uma festa, algumas pessoas apertaram a mão de um número ímpar de colegas. A quantidade dessas pessoas é sempre:',
      o: ['Igual ao número de apertos', 'Ímpar', 'Par'],
      d: [
        'Some os apertos de cada pessoa. Quantas vezes cada aperto entra na soma?',
        'A soma dá o dobro dos apertos, que é par. Quantos números ímpares cabem numa soma par?',
      ],
      e: 'Somando os apertos de cada pessoa, cada aperto entra duas vezes. A soma é par. Para isso, a quantidade de números ímpares também precisa ser par.',
    },
    {
      i: 4,
      j: 4,
      t: '4',
      kind: 'numeric',
      q: 'Uma tabela tem 6 linhas e 8 colunas, preenchidas com 0 e 1. Cada linha tem quatro números 1. Quantos 1 há na tabela?',
      o: [],
      d: ['Quantas linhas a tabela tem?', 'São 6 linhas, com quatro 1 em cada uma.'],
      e: 'São 6 linhas com quatro 1 em cada uma: 6 × 4 = 24.',
      m: '{r} não é o total. Conte os 1 de uma linha e repita para as 6 linhas.',
    },
    {
      i: 4,
      j: 5,
      t: '4',
      kind: 'choice',
      q: 'Um cubo tem 8 pontas, e de cada ponta saem 3 arestas. Quantas arestas o cubo tem?',
      o: ['12', '8', '24'],
      d: ['8 pontas com 3 arestas cada. Quanto dá?', 'Dá 24, mas cada aresta tem duas pontas.'],
      e: '8 × 3 = 24 conta cada aresta nas suas duas pontas: 24 ÷ 2 = 12.',
    },
    {
      i: 4,
      j: 6,
      t: '4',
      kind: 'numeric',
      q: 'Um campeonato tem 12 times, e cada time jogou 11 partidas. Quantas partidas aconteceram?',
      o: [],
      d: [
        'Some as partidas de todos os times. Quanto dá?',
        '12 × 11 = 132, mas em cada partida há dois times.',
      ],
      e: '12 × 11 = 132 conta cada partida duas vezes, uma para cada time: 132 ÷ 2 = 66.',
      m: 'Com {r} partidas, os times fariam {2*r} participações. São 12 times com 11 cada.',
    },
    {
      i: 4,
      j: 7,
      t: '4',
      kind: 'choice',
      q: 'Uma escola tem 18 turmas, e cada turma tem 6 professores. Cada professor dá aula em 4 turmas. Quantos professores há?',
      n: [18, 6, 4],
      o: ['12', '72', '27'],
      d: [
        'Conte as vagas de professor: 18 turmas com 6 em cada uma.',
        'São 108 vagas. Cada professor ocupa 4.',
      ],
      e: 'São 18 × 6 = 108 vagas de professor. Cada professor ocupa 4: 108 ÷ 4 = 27.',
    },
    {
      i: 4,
      j: 8,
      t: '4',
      kind: 'ordering',
      q: 'Um torneio tem 8 times, e cada time joga 3 partidas. Quantas partidas acontecem? Ponha os passos em ordem.',
      o: [],
      d: [
        'Comece contando as partidas de todos os times.',
        'Cada partida tem dois times. A conferência vem no fim.',
      ],
      e: 'São 8 × 3 = 24 participações. Cada partida tem 2 times: 24 ÷ 2 = 12 partidas.',
      order: [
        { label: 'Conferir o 12: com 2 times em cada uma, 12 × 2 = 24' },
        { label: 'Ver que, nesse 24, cada partida aparece duas vezes' },
        { label: 'Contar as participações: 8 × 3 = 24' },
        { label: 'Dividir por 2: 24 ÷ 2 = 12 partidas' },
      ],
    },
    {
      i: 4,
      j: 9,
      t: '4',
      kind: 'choice',
      q: 'Em um grupo de 5 pessoas, cada uma quer apertar a mão de exatamente 3 colegas. Isso é possível?',
      n: [5],
      o: [
        'Sim: cada um tem 4 colegas',
        'Sim: são 15 apertos',
        'Não: 5 pessoas é pouco',
        'Não: 5 × 3 dá 15, que é ímpar',
      ],
      d: [
        'Some os apertos de cada pessoa: 5 × 3.',
        'Cada aperto entra duas vezes nessa soma. O 15 dá para dividir por 2?',
      ],
      e: 'A soma seria 5 × 3 = 15. Cada aperto entra duas vezes, então a soma precisa ser par. 15 é ímpar: não dá. Com 6 pessoas daria.',
    },
    {
      i: 93,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'justification',
      rubric: [
        'Achei a soma de cada linha: 45 ÷ 3 = 15.',
        'Usei as 4 linhas que passam pelo centro.',
      ],
      q: 'Um quadrado mágico 3 × 3 usa os números de 1 a 9. Linhas, colunas e diagonais somam o mesmo. Quanto soma cada linha? Por que o centro é 5?',
      o: [],
      d: [
        'Some de 1 a 9. O total se divide em 3 linhas iguais.',
        'Quatro linhas passam pelo centro. Somadas, elas contam cada número uma vez e o centro quatro vezes.',
      ],
      e: 'De 1 a 9 a soma é 45. Cada linha soma 45 ÷ 3 = 15. As 4 linhas que passam pelo centro somam 4 × 15 = 60. Elas contam cada número uma vez e o centro mais 3 vezes: 60 − 45 = 15. O centro é 15 ÷ 3 = 5.',
      limit: 4000,
      pede: [
        {
          l: 'Soma de cada linha',
          v: '15',
          d: 'Some de 1 a 9 e divida pelas 3 linhas.',
          e: [['45', '45 é a soma dos nove números. Divida pelas 3 linhas.']],
        },
        {
          l: 'As 4 linhas do centro',
          v: '60',
          d: 'São 4 linhas, e cada uma soma 15.',
          e: [['45', '45 é a soma dos nove números. Aqui são 4 linhas de 15.']],
        },
      ],
    },
    {
      i: 13,
      j: 0,
      t: '13',
      kind: 'choice',
      q: 'Dizem: “Todo número primo é ímpar.” Que número mostra que a frase é falsa?',
      o: ['1', '2', '9'],
      d: [
        'O número precisa ser primo. Quais destes são primos?',
        'Ele precisa ser primo e, ao mesmo tempo, não ser ímpar.',
      ],
      e: 'O 2 é primo e é par. Basta um caso assim para a frase ser falsa.',
    },
    {
      i: 13,
      j: 1,
      t: '13',
      kind: 'choice',
      q: 'Dizem: “Se uma figura de 4 lados tem todos os lados iguais, ela é um quadrado.” Que figura mostra que a frase é falsa?',
      n: [],
      o: [
        'Um quadrado de lado 5',
        'Um retângulo que não é quadrado',
        'Um losango com ângulos de 60° e 120°',
      ],
      d: [
        'A figura precisa ter os quatro lados iguais.',
        'Além disso, ela não pode ser um quadrado. Mexa nos ângulos do desenho.',
      ],
      e: 'O losango tem os quatro lados iguais, mas seus ângulos não são retos. Ele não é um quadrado.',
    },
    {
      i: 13,
      j: 3,
      t: '13',
      kind: 'numeric',
      q: 'Dedé diz que n² + n + 17 é sempre primo, com n inteiro a partir de 1. Qual é o menor n que mostra que ele se enganou?',
      n: [41],
      o: [],
      d: [
        'Teste valores no quadro. Procure um resultado que seja uma multiplicação de dois números maiores que 1.',
        'Quando n + 1 = 17, dá para tirar 17 de todas as partes. Que n é esse?',
      ],
      e: 'Com n = 16: 256 + 16 + 17 = 289 = 17 × 17, que não é primo. De 1 a 15, o resultado é sempre primo.',
      m: 'Com n = {r}, a conta dá {r*r+r+17}. Esse resultado é primo? Teste no quadro. Existe um n menor que serve?',
    },
    {
      i: 13,
      j: 6,
      t: '13',
      kind: 'numeric',
      q: 'Dizem: “A soma de dois números primos é sempre par.” Um contraexemplo é um caso em que a frase falha. Que primo precisa estar nele?',
      o: [],
      d: [
        'Ímpar mais ímpar dá par. Que primo não é ímpar?',
        'Teste no quadro uma soma com esse primo e o 3.',
      ],
      e: 'O 2 é o único primo par. 2 + 3 = 5, que é ímpar. Sem o 2, a soma é sempre de dois ímpares e dá par.',
      m: 'Com {r} e outro primo ímpar, a soma dá par? Procure o primo que não é ímpar.',
    },
    {
      i: 32,
      j: 0,
      t: '32',
      kind: 'lab',
      q: 'A expressão n² + n + 41 parece dar sempre um número primo. Ache um n em que o resultado não é primo.',
      o: [],
      d: [
        'Teste valores maiores de n no quadro. Toque em “Fatorar” para ver se o resultado é primo.',
        'Quando n é 41, dá para tirar 41 de todas as partes. E quando n + 1 é 41?',
      ],
      e: '',
      m: '',
      lab: { kind: 'counterexample', value: 2 },
      label: 'Qual é o n?',
    },
    {
      i: 32,
      j: 0,
      t: '32',
      kind: 'lab',
      q: 'A expressão n² − n + 41 parece dar sempre um número primo. Ache um n em que o resultado não é primo.',
      o: [],
      d: [
        'Teste valores maiores de n no quadro. Toque em “Fatorar” para ver se o resultado é primo.',
        'Quando n é 41, dá para tirar 41 de todas as partes. E quando n − 1 é 41?',
      ],
      e: '',
      m: '',
      lab: { kind: 'counterexample', value: 3 },
      label: 'Qual é o n?',
      transfer: true,
    },
    {
      i: 33,
      j: 0,
      t: '33',
      kind: 'lab',
      q: 'Dizem: “Para todo número inteiro a partir de 0, n² é maior que n.” Ache um n em que isso não acontece.',
      o: [],
      d: [
        'A frase pede “maior”. Procure um n em que n² e n ficam iguais.',
        'Teste os menores valores de n no quadro.',
      ],
      e: '',
      m: '',
      lab: { kind: 'counterexample', value: 2 },
      label: 'Qual é o n?',
    },
    {
      i: 33,
      j: 0,
      t: '33',
      kind: 'lab',
      q: 'A frase é a mesma: “n² é maior que n”, com n inteiro a partir de 0. Dois valores de n mostram que ela é falsa. Ache o outro.',
      o: [],
      d: [
        'Procure outro n em que n² e n ficam iguais.',
        'Os dois valores são vizinhos e estão no começo da contagem.',
      ],
      e: '',
      m: '',
      lab: { kind: 'counterexample', value: 3 },
      label: 'Qual é o n?',
      transfer: true,
    },
    {
      i: 35,
      j: 0,
      t: '35',
      kind: 'lab',
      rubric: [
        'Disse que nenhum número do conjunto é menor que o menor.',
        'Disse que somar um número maior que 0 aumenta o total.',
      ],
      q: 'Um conjunto tem só números inteiros maiores que 0. O menor deles pode ser a soma de dois números do conjunto?',
      o: [],
      d: [
        'Marque dois números no quadro. A soma fica menor que o menor deles?',
        'Os dois números somados são, cada um, iguais ao menor ou maiores que ele.',
      ],
      e: 'Não. Cada número do conjunto é igual ao menor ou maior que ele. Somar dois deles dá sempre mais que o menor.',
      m: '',
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Qual é a sua resposta?',
      open: true,
      pede: [
        {
          l: 'O menor pode ser a soma de dois deles?',
          v: 'Não',
          d: 'Some os dois menores números do quadro. Dá mais ou menos que o menor?',
          e: [],
          o: ['Sim', 'Não'],
        },
      ],
      so: 1,
      prova: {
        certo: [
          'Chame o menor número do conjunto de m.',
          'Os dois números somados são iguais a m ou maiores.',
          'Somar dois números maiores que 0 passa de m.',
        ],
        mostra: [2, 0, 1],
      },
    },
    {
      i: 35,
      j: 0,
      t: '35',
      kind: 'lab',
      rubric: ['Usei o menor número duas vezes.', 'Comparei o total com o menor número.'],
      q: 'Um conjunto tem só números inteiros, e o menor deles é 3. Você soma dois números do conjunto. Pode usar o mesmo duas vezes. Qual é o menor total possível?',
      o: [],
      d: [
        'Para o total ser pequeno, use os menores números do conjunto.',
        'O menor é 3, e você pode usar o 3 duas vezes.',
      ],
      e: 'O menor total é 3 + 3 = 6. Ele já passa de 3. Por isso o menor número nunca é a soma de dois deles.',
      m: '',
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Qual é a sua resposta?',
      transfer: true,
      open: true,
      pede: [
        {
          l: 'Menor total',
          v: '6',
          d: 'Use os menores números do conjunto.',
          e: [
            ['3', '3 é o menor número. O total é a soma de dois números.'],
            ['7', '7 é 3 + 4. Dá para usar o mesmo número duas vezes.'],
          ],
        },
        {
          l: 'O 3 pode ser a soma de dois deles?',
          v: 'Não',
          d: 'O menor total é 6. Ele é maior que 3.',
          e: [],
          o: ['Sim', 'Não'],
        },
      ],
      so: 1,
    },
    {
      i: 44,
      j: 0,
      t: '44',
      kind: 'lab',
      rubric: ['Disse que um dos dois números é par.', 'Disse por que isso deixa o resultado par.'],
      q: 'O resultado de um número inteiro vezes o próximo, como 6 × 7, é sempre par?',
      o: [],
      d: [
        'Mude o n no quadro. Quando n é ímpar, como fica o próximo?',
        'Em dois números seguidos, um deles é sempre par.',
      ],
      e: 'Sim, sempre. Em dois números seguidos, um deles é par. Ele tem um 2 dentro, e o 2 continua no resultado.',
      m: '',
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Qual é a sua resposta?',
      open: true,
      pede: [
        {
          l: 'O resultado é sempre par?',
          v: 'Sim',
          d: 'Teste 2 × 3, 3 × 4 e 5 × 6 no quadro.',
          e: [],
          o: ['Sim', 'Não'],
        },
      ],
      so: 1,
      prova: {
        certo: [
          'Em dois números seguidos, um deles é par.',
          'Um número par é 2 vezes algum número.',
          'Com esse 2 na conta, o resultado é par.',
        ],
        mostra: [1, 2, 0],
      },
    },
    {
      i: 44,
      j: 0,
      t: '44',
      kind: 'lab',
      rubric: ['Escrevi o ímpar como um par mais 1.', 'Disse o que sobra na multiplicação.'],
      q: 'Um número ímpar vezes ele mesmo, como 7 × 7, é sempre ímpar?',
      o: [],
      d: [
        'Mude o n no quadro e olhe o último algarismo do resultado.',
        'Um ímpar é um par mais 1. Na multiplicação, o 1 × 1 fica sobrando.',
      ],
      e: 'Sim, sempre. Um ímpar é um par mais 1. Em 7 × 7, separe 6 + 1: 6 × 7 é par, e sobra 1 × 7, que é ímpar. Par mais ímpar dá ímpar.',
      m: '',
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Qual é a sua resposta?',
      transfer: true,
      open: true,
      pede: [
        {
          l: 'O resultado é sempre ímpar?',
          v: 'Sim',
          d: 'Teste 3 × 3, 5 × 5 e 9 × 9 no quadro.',
          e: [],
          o: ['Sim', 'Não'],
        },
      ],
      so: 1,
      prova: {
        certo: [
          'Um número ímpar é um par mais 1.',
          'A parte par vezes o número dá um resultado par.',
          'Sobra 1 vez o número, que é ímpar: o total é ímpar.',
        ],
        mostra: [2, 0, 1],
      },
    },
    {
      i: 48,
      j: 0,
      t: 'divisibilidade',
      kind: 'justification',
      rubric: [
        'Mostrei que a soma é 3 vezes o número do meio.',
        'Disse que, em três números seguidos, um é múltiplo de 3.',
      ],
      q: 'Some três números seguidos, como 4 + 5 + 6. O total é sempre múltiplo de 3? E o resultado de 4 × 5 × 6, também?',
      n: [],
      o: [],
      d: [
        'Compare o total com o número do meio.',
        'O primeiro é 1 a menos que o do meio e o último é 1 a mais. Juntos, quanto dá?',
      ],
      e: 'Sim, os dois. Na soma, o primeiro tem 1 a menos que o do meio e o último tem 1 a mais: o total é 3 vezes o do meio. Na multiplicação, um dos três é sempre múltiplo de 3.',
      limit: 4000,
      pede: [
        {
          l: 'A soma é sempre múltipla de 3?',
          v: 'Sim',
          d: 'Teste 1 + 2 + 3, 2 + 3 + 4 e 7 + 8 + 9.',
          e: [],
          o: ['Sim', 'Não'],
        },
        {
          l: 'E a multiplicação?',
          v: 'Sim',
          d: 'Conte de 3 em 3. Dá para pular três números seguidos?',
          e: [],
          o: ['Sim', 'Não'],
        },
      ],
    },
    {
      i: 13,
      j: 2,
      t: '13',
      kind: 'choice',
      q: '“Nenhum aluno tirou nota abaixo de 6.” Que frase diz a mesma coisa?',
      o: [
        'Todos os alunos tiraram nota acima de 6',
        'Algum aluno tirou nota 6',
        'Todos os alunos tiraram nota maior ou igual a 6',
      ],
      d: [
        'Quem tirou 6 combina com a frase?',
        'A menor nota possível é 6. Que frase deixa entrar o 6?',
      ],
      e: 'Se ninguém ficou abaixo de 6, todos tiraram 6 ou mais.',
    },
    {
      i: 13,
      j: 4,
      t: '13',
      kind: 'choice',
      q: '“Existe um número que é maior que todos os outros.” Essa frase é:',
      o: [
        'Falsa, porque para qualquer número existe um maior',
        'Verdadeira para os números de 1 a 100',
        'Verdadeira, e esse número é infinito',
      ],
      d: [
        'Pense em um número bem grande. O que acontece se você somar 1?',
        'Escreva um número no quadro e veja o próximo. Dá para fazer isso sempre.',
      ],
      e: 'Qualquer número mais 1 dá um número maior. Por isso nenhum deles é o maior de todos.',
    },
    {
      i: 13,
      j: 5,
      t: '13',
      kind: 'choice',
      q: '“Todo número divisível por 9 é divisível por 3.” Só com essa frase, qual destas você não pode concluir?',
      o: [
        'Nenhum número que não é divisível por 3 é divisível por 9',
        'Se 27 é divisível por 9, então é divisível por 3',
        'Todo número divisível por 3 é divisível por 9',
      ],
      d: [
        'Teste o 6 nas frases. Ele é divisível por 3? E por 9?',
        'A frase fala de quem é divisível por 9. Ela diz algo sobre todos os divisíveis por 3?',
      ],
      e: 'O 6 é divisível por 3, mas não por 9. Trocar a ordem da frase muda o sentido.',
    },
    {
      i: 13,
      j: 7,
      t: '13',
      kind: 'choice',
      q: '“Todo retângulo é um paralelogramo.” “Alguns paralelogramos não são retângulos.” O que as duas frases dizem juntas?',
      o: [
        'Os retângulos são uma parte dos paralelogramos, mas não todos',
        'Retângulos e paralelogramos são a mesma coisa',
        'Nenhum paralelogramo é retângulo',
      ],
      d: [
        'A primeira frase põe os retângulos dentro de que grupo?',
        'A segunda frase mostra que esse grupo tem mais figuras.',
      ],
      e: 'Os retângulos ficam dentro do grupo dos paralelogramos, e nesse grupo há outras figuras.',
    },
    {
      i: 85,
      j: 0,
      t: 'logica',
      kind: 'justification',
      rubric: [
        'Disse que um triângulo sem listras já basta.',
        'Disse que “nenhum” fala de todos os triângulos.',
      ],
      q: 'Dizem: “Todo cartão triangular é listrado.” O que basta achar para a frase ser falsa, ou seja, que contraexemplo serve? E o que a frase “Nenhum cartão triangular é listrado” diz a mais?',
      o: [],
      d: [
        'Tire as listras de um triângulo só, no quadro. A frase continua verdadeira?',
        'Com um triângulo sem listras, os outros ainda podem ter listras.',
      ],
      e: 'Basta achar um cartão triangular sem listras. Os outros ainda podem ser listrados. A frase “nenhum é listrado” diz mais: ela tira as listras de todos.',
      limit: 4000,
      pede: [
        {
          l: 'Para a frase ser falsa, basta',
          v: 'Um triângulo sem listras',
          d: 'Tire as listras de um triângulo só, no quadro, e releia a frase.',
          e: [],
          o: ['Um triângulo sem listras', 'Todos sem listras'],
        },
      ],
    },
    {
      i: 45,
      j: 0,
      t: '45',
      kind: 'lab',
      q: 'Dizem: “Existe um aluno que resolveu todos os problemas.” Que frase diz exatamente o contrário?',
      o: [
        'Nenhum aluno resolveu nenhum problema',
        'Todos resolveram pelo menos um problema',
        'Para cada aluno, existe um problema que ele não resolveu',
        'Existe um problema que ninguém resolveu',
      ],
      d: [
        'Marque no quadro o que cada aluno resolveu. Deixe a frase falsa. O que falta em cada linha?',
        'Para ninguém resolver todos, cada aluno precisa ter deixado pelo menos um problema.',
      ],
      e: 'Se ninguém resolveu todos, cada aluno deixou pelo menos um problema sem resolver. Pode ser um problema diferente para cada um.',
      m: 'Teste essa frase no quadro: marque um caso em que ela vale e veja se algum aluno resolveu todos.',
      x: [
        [
          'Nenhum aluno resolveu nenhum problema',
          'Isso é demais. Para a frase falhar, cada aluno só precisa ter deixado um problema.',
        ],
        [
          'Todos resolveram pelo menos um problema',
          'Resolver um não basta para saber. Um deles ainda pode ter resolvido todos.',
        ],
        [
          'Existe um problema que ninguém resolveu',
          'Não precisa ser o mesmo problema. Cada aluno pode ter deixado um diferente.',
        ],
      ],
      lab: { kind: 'quantifier', selected: 0 },
      label: 'Qual é a certa?',
    },
    {
      i: 45,
      j: 0,
      t: '45',
      kind: 'lab',
      q: 'A frase “Existe um problema que todos os alunos resolveram” é falsa. O que aconteceu, com certeza?',
      o: [
        'Nenhum aluno resolveu nenhum problema',
        'Todos os alunos resolveram pelo menos um problema',
        'Para cada aluno, existe um problema que ele não resolveu',
        'Para cada problema, existe um aluno que não o resolveu',
      ],
      d: [
        'Marque no quadro o que cada aluno resolveu. Deixe a frase falsa. O que falta em cada problema?',
        'Olhe só o problema 1. Quantos alunos precisam faltar nele para a frase não valer? E no 2 e no 3?',
      ],
      e: 'Se nenhum problema foi resolvido por todos, em cada um faltou pelo menos um aluno. Pode faltar um aluno diferente em cada problema.',
      m: 'Teste essa frase no quadro: marque um caso em que ela vale e veja se algum problema foi resolvido por todos.',
      x: [
        [
          'Nenhum aluno resolveu nenhum problema',
          'Isso é demais. A frase já fica falsa com alguns problemas resolvidos.',
        ],
        [
          'Todos os alunos resolveram pelo menos um problema',
          'Resolver um não basta para saber. Todos podem ter resolvido o mesmo problema.',
        ],
        [
          'Para cada aluno, existe um problema que ele não resolveu',
          'Ainda não basta. Cada aluno pode ter deixado só o problema 3, e todos terem resolvido o 1.',
        ],
      ],
      lab: { kind: 'quantifier', selected: 1 },
      label: 'Qual é a certa?',
      transfer: true,
    },
    {
      i: 34,
      j: 0,
      t: '34',
      kind: 'lab',
      q: 'P é {p}, Q é {q} e R é {r}. Nessa linha, “se P leva a Q, e Q leva a R, então P leva a R” é verdadeira ou falsa?',
      o: ['Verdadeiro', 'Falso'],
      d: [
        '“P leva a Q” só é falsa em um caso: P verdadeira e Q falsa.',
        'Ache primeiro P → Q e Q → R. Se uma delas é falsa, o “e” fica falso.',
      ],
      e: '',
      m: 'Uma seta só é falsa quando sai de V e chega em F. Confira a última seta no quadro.',
      lab: { kind: 'truth', p: true, q: false, r: false },
      label: 'Verdadeira ou falsa?',
    },
    {
      i: 34,
      j: 0,
      t: '34',
      kind: 'lab',
      q: 'P é {p}, Q é {q} e R é {r}. Nessa linha, “se P leva a Q, e Q leva a R, então P leva a R” é verdadeira ou falsa?',
      o: ['Verdadeiro', 'Falso'],
      d: [
        '“P leva a Q” só é falsa em um caso: P verdadeira e Q falsa.',
        'Ache primeiro P → Q e Q → R. Se uma delas é falsa, o “e” fica falso.',
      ],
      e: '',
      m: 'Uma seta só é falsa quando sai de V e chega em F. Confira a última seta no quadro.',
      lab: { kind: 'truth', p: false, q: true, r: false },
      label: 'Verdadeira ou falsa?',
      transfer: true,
    },
    {
      i: 36,
      j: 0,
      t: '36',
      kind: 'lab',
      q: 'P é {p} e Q é {q}. A frase “P → Q tem o mesmo valor que não Q → não P” é verdadeira ou falsa nessa linha?',
      o: ['Verdadeiro', 'Falso'],
      d: [
        'Uma seta só é falsa quando sai de V e chega em F. Veja P → Q.',
        'Agora troque: “não Q” é o contrário de Q, e “não P” é o contrário de P. Compare as duas setas.',
      ],
      e: '',
      m: 'Compare os dois valores do quadro: P → Q e não Q → não P. São iguais?',
      lab: { kind: 'truth', p: true, q: false, r: false },
      label: 'Verdadeira ou falsa?',
    },
    {
      i: 36,
      j: 0,
      t: '36',
      kind: 'lab',
      q: 'P é {p} e Q é {q}. A frase “P → Q tem o mesmo valor que não Q → não P” é verdadeira ou falsa nessa linha?',
      o: ['Verdadeiro', 'Falso'],
      d: [
        'Uma seta só é falsa quando sai de V e chega em F. Veja P → Q.',
        'Agora troque: “não Q” é o contrário de Q, e “não P” é o contrário de P. Compare as duas setas.',
      ],
      e: '',
      m: 'Compare os dois valores do quadro: P → Q e não Q → não P. São iguais?',
      lab: { kind: 'truth', p: false, q: true, r: false },
      label: 'Verdadeira ou falsa?',
      transfer: true,
    },
    {
      i: 13,
      j: 8,
      t: '13',
      kind: 'ordering',
      q: 'Júlio diz: “Helena e eu mentimos.” Cada um sempre mente ou sempre fala a verdade. Ponha o raciocínio em ordem.',
      o: [],
      d: [
        'Comece supondo que Júlio fala a verdade. O que a frase dele diria?',
        'Só dá para falar de Helena depois de saber quem é Júlio.',
      ],
      e: 'Se Júlio falasse a verdade, a própria frase diria que ele mente. Então Júlio mente, a frase é falsa e Helena fala a verdade.',
      order: [
        { label: 'Então Júlio mente, e a frase dele é falsa' },
        { label: 'Como a frase é falsa e Júlio mente, Helena fala a verdade' },
        { label: 'Supor que Júlio fala a verdade' },
        { label: 'Nesse caso, a frase diz que Júlio mente: não dá certo' },
      ],
    },
    {
      i: 13,
      j: 9,
      t: '13',
      kind: 'choice',
      q: 'Debinha diz: “Dedé mente.” Dedé diz: “Júlio mente.” Júlio diz: “Debinha e Dedé mentem.” Quem fala a verdade?',
      o: ['Só Debinha', 'Só Dedé', 'Só Júlio', 'Ninguém'],
      d: [
        'Suponha que Debinha fala a verdade. Quem mente? O que isso diz sobre Júlio?',
        'Suponha agora que Debinha mente. Então Dedé fala a verdade. Confira as três falas.',
      ],
      e: 'Se Debinha falasse a verdade, Dedé mentiria e Júlio falaria a verdade. Mas Júlio diz que Debinha mente: não dá certo. Então Debinha mente, Dedé fala a verdade e Júlio mente.',
    },
    {
      i: 9,
      j: 0,
      t: '9',
      kind: 'choice',
      q: 'Debinha diz: “Dedé fala a verdade.” Dedé diz: “Pelo menos um dos outros dois mente.” Júlio diz: “Dedé mente.” Quem mente?',
      o: ['Só Debinha', 'Só Dedé', 'Só Júlio', 'Debinha e Dedé'],
      d: [
        'Suponha que Dedé fala a verdade. O que isso diz sobre Debinha e sobre Júlio?',
        'Suponha agora que Dedé mente. Então ninguém mais mente. A fala de Debinha combina com isso?',
      ],
      e: 'Se Dedé fala a verdade, Debinha também fala, e Júlio mente: tudo combina. Se Dedé mentisse, Debinha falaria a verdade ao dizer que ele não mente: não dá certo.',
    },
    {
      i: 9,
      j: 1,
      t: '9',
      kind: 'numeric',
      q: 'Em um enigma, cada pessoa mente ou fala a verdade. Com 3 pessoas, há 8 combinações para testar. E com 4 pessoas?',
      n: [],
      o: [],
      d: [
        'Com 1 pessoa há 2 combinações. Com 2 pessoas, 4. O que acontece a cada pessoa nova?',
        'A quarta pessoa pode mentir ou falar a verdade em cada uma das 8 combinações.',
      ],
      e: 'Cada pessoa nova dobra as combinações: 2, 4, 8 e 16.',
      m: '{r} não é o total. A quarta pessoa tem 2 opções para cada uma das 8 combinações.',
    },
    {
      i: 9,
      j: 2,
      t: '9',
      kind: 'justification',
      rubric: ['Mostrei as duas soluções.', 'Escrevi a fala nova e testei as combinações de novo.'],
      q: 'Helena diz: “Dedé mente.” Dedé diz: “Helena mente.” Quantas soluções esse enigma tem? Que fala você trocaria para sobrar uma só?',
      o: [],
      d: [
        'Teste Helena falando a verdade. Depois, teste Helena mentindo.',
        'Troque a fala de Dedé por “Helena e eu mentimos”. Ele pode estar falando a verdade?',
      ],
      e: 'São 2 soluções: só Helena fala a verdade, ou só Dedé fala. Se Dedé disser “Helena e eu mentimos”, ele não pode falar a verdade. Então Dedé mente e Helena fala a verdade: sobra uma solução.',
      limit: 4000,
      pede: [
        {
          l: 'Soluções do enigma',
          v: '2',
          d: 'Teste as 4 combinações: os dois falam a verdade, só Helena, só Dedé, nenhum.',
          e: [
            ['1', 'Teste também o contrário: quem mentia passa a falar a verdade.'],
            ['4', '4 são as combinações para testar. Quantas dão certo?'],
            ['0', 'Suponha que Helena fala a verdade e Dedé mente. As duas falas combinam.'],
          ],
        },
      ],
    },
    {
      i: 5,
      j: 0,
      t: '5',
      kind: 'choice',
      q: 'Na lousa há 10 sinais de mais e 15 de menos. Você apaga dois: se são iguais, escreve um mais. Se são diferentes, escreve um menos. Que sinal sobra no fim?',
      o: [
        'Mais, porque há mais operações que geram mais',
        'Depende da ordem em que os pares são escolhidos',
        'Menos, porque os sinais de menos seguem em número ímpar',
      ],
      d: [
        'Teste as três jogadas possíveis. O que acontece com a quantidade de sinais de menos?',
        'Ela fica igual ou diminui 2. Começou em 15. Pode chegar a 0?',
      ],
      e: 'Em cada jogada, os sinais de menos ficam iguais ou diminuem 2. Começam em 15, que é ímpar, e continuam ímpares. No fim sobra um sinal: um menos.',
    },
    {
      i: 42,
      j: 0,
      t: '42',
      kind: 'lab',
      rubric: [
        'Contei os sinais de menos no começo.',
        'Disse como essa quantidade muda em cada jogada.',
      ],
      q: 'Junte dois sinais por vez. Iguais viram + e diferentes viram −. Comece com − − + + +. Que sinal sobra no fim?',
      o: [],
      d: [
        'Jogue no quadro até sobrar um sinal. Conte os − depois de cada jogada.',
        'Os − ficam iguais ou diminuem 2 em cada jogada. São 2 no começo.',
      ],
      e: 'Em cada jogada, os − ficam iguais ou diminuem 2. Eram 2, um número par, e continuam pares: no fim sobra um +. A ordem das jogadas não muda isso.',
      m: '',
      lab: { actions: [], selected: [] },
      label: 'Qual é a sua resposta?',
      open: true,
      pede: [
        {
          l: 'Último sinal',
          v: '+',
          d: 'Jogue no quadro até o fim. Quantos − há em cada momento?',
          e: [],
          o: ['+', '−'],
        },
      ],
      so: 1,
    },
    {
      i: 42,
      j: 0,
      t: '42',
      kind: 'lab',
      rubric: [
        'Contei os sinais de menos no começo.',
        'Disse como essa quantidade muda em cada jogada.',
      ],
      q: 'Agora comece com − − − + +. Iguais viram + e diferentes viram −. Que sinal sobra no fim?',
      o: [],
      d: [
        'Jogue no quadro até sobrar um sinal. Conte os − depois de cada jogada.',
        'Os − ficam iguais ou diminuem 2 em cada jogada. São 3 no começo.',
      ],
      e: 'Em cada jogada, os − ficam iguais ou diminuem 2. Eram 3, um número ímpar, e continuam ímpares: no fim sobra um −. A ordem das jogadas não muda isso.',
      m: '',
      lab: { actions: [], selected: [] },
      label: 'Qual é a sua resposta?',
      transfer: true,
      open: true,
      pede: [
        {
          l: 'Último sinal',
          v: '−',
          d: 'Jogue no quadro até o fim. Quantos − há em cada momento?',
          e: [],
          o: ['+', '−'],
        },
      ],
      so: 1,
    },
    {
      i: 38,
      j: 0,
      t: '38',
      kind: 'lab',
      rubric: [
        'Contei as bolas pretas no começo.',
        'Disse como essa quantidade muda em cada jogada.',
      ],
      q: 'Junte duas bolas por vez. Cores iguais viram uma branca. Cores diferentes viram uma preta. Comece com 2 pretas e 3 brancas. Que cor sobra no fim?',
      o: [],
      d: [
        'Jogue no quadro até sobrar uma bola. Conte as pretas depois de cada jogada.',
        'As pretas ficam iguais ou diminuem 2. Começam em 2.',
      ],
      e: 'Em cada jogada, as pretas ficam iguais ou diminuem 2. Eram 2, um número par, e continuam pares. No fim, a única bola não pode ser preta: é branca.',
      m: '',
      lab: { actions: [], selected: [] },
      label: 'Qual é a sua resposta?',
      open: true,
      pede: [
        {
          l: 'Cor da última bola',
          v: 'Branca',
          d: 'Jogue no quadro até o fim. Quantas pretas há em cada momento?',
          e: [],
          o: ['Branca', 'Preta'],
        },
      ],
      so: 1,
    },
    {
      i: 38,
      j: 0,
      t: '38',
      kind: 'lab',
      rubric: [
        'Contei as pretas depois de cada jogada.',
        'Disse que elas ficam iguais ou diminuem 2.',
      ],
      q: 'Agora comece com 3 bolas pretas e 2 brancas. Iguais viram branca e diferentes viram preta. Que cor sobra no fim? Por que a ordem das jogadas não muda isso?',
      o: [],
      d: [
        'Jogue de duas maneiras diferentes. Conte as pretas depois de cada jogada.',
        'As pretas ficam iguais ou diminuem 2. Elas começam em 3 e nunca chegam a 0.',
      ],
      e: 'Sobra uma preta. Em cada jogada, as pretas ficam iguais ou diminuem 2. Eram 3, um número ímpar, e continuam ímpares, em qualquer ordem. Por isso a última bola é preta.',
      m: '',
      lab: { actions: [], selected: [] },
      label: 'Qual é a sua resposta?',
      transfer: true,
      open: true,
      pede: [
        {
          l: 'Cor da última bola',
          v: 'Preta',
          d: 'Jogue no quadro até o fim. Quantas pretas há em cada momento?',
          e: [],
          o: ['Branca', 'Preta'],
        },
      ],
    },
    {
      i: 40,
      j: 0,
      t: '40',
      kind: 'lab',
      rubric: ['Mostrei quais copos virar.', 'Contei as jogadas.'],
      q: 'Há 6 copos: 2 para cima e 4 para baixo. Em cada jogada, você vira dois copos. Dá para deixar todos para baixo?',
      o: [],
      d: [
        'Quais copos ainda estão para cima? Toque neles.',
        'São 2 copos para cima, e você vira 2 por jogada.',
      ],
      e: 'Dá, em 1 jogada: vire os dois copos que estão para cima.',
      m: '',
      lab: { actions: [], selected: [] },
      label: 'Qual é a sua resposta?',
      open: true,
      pede: [
        {
          l: 'Dá para deixar todos para baixo?',
          v: 'Sim',
          d: 'Toque nos dois copos que estão para cima.',
          e: [],
          o: ['Sim', 'Não'],
        },
        {
          l: 'Menor número de jogadas',
          v: '1',
          d: 'Vire logo os dois que estão para cima.',
          e: [['2', 'Dá para fazer com menos. Vire os dois que estão para cima ao mesmo tempo.']],
        },
      ],
      so: 1,
    },
    {
      i: 40,
      j: 0,
      t: '40',
      kind: 'lab',
      rubric: [
        'Disse como muda a quantidade de copos para cima.',
        'Comparei o 3 do começo com o 0 do fim.',
      ],
      q: 'Agora são 3 copos para cima e 3 para baixo. Em cada jogada, você vira dois. Dá para deixar todos para baixo? Por quê?',
      o: [],
      d: [
        'Jogue algumas vezes e anote quantos copos estão para cima.',
        'Os copos para cima aumentam 2, diminuem 2 ou ficam iguais. Começam em 3. Podem chegar a 0?',
      ],
      e: 'Não dá. Em cada jogada, os copos para cima aumentam 2, diminuem 2 ou ficam iguais. Começam em 3, um número ímpar, e continuam ímpares. O 0 é par.',
      m: '',
      lab: { actions: [], selected: [] },
      label: 'Qual é a sua resposta?',
      transfer: true,
      open: true,
      pede: [
        {
          l: 'Dá para deixar todos para baixo?',
          v: 'Não',
          d: 'Conte os copos para cima depois de cada jogada: 3, 1, 3, 5…',
          e: [],
          o: ['Sim', 'Não'],
        },
      ],
    },
    {
      i: 5,
      j: 3,
      t: '5',
      kind: 'numeric',
      q: 'Uma rã pula sobre pontos numerados de 1 a 100. Ela anda 2 ou 4 casas por vez, para os dois lados, e começa no 1. Quantos pontos pares ela consegue visitar?',
      o: [],
      d: [
        'Dê alguns pulos no quadro. Os números visitados são pares ou ímpares?',
        'Somar ou tirar 2 ou 4 de um ímpar dá outro ímpar.',
      ],
      e: 'O 1 é ímpar. Somar ou tirar 2 ou 4 de um ímpar dá sempre um ímpar. Ela não visita nenhum ponto par: 0.',
      m: 'Pule no quadro e olhe as casas visitadas. Alguma é par?',
    },
    {
      i: 5,
      j: 4,
      t: '5',
      kind: 'choice',
      q: 'Em um tabuleiro 5 × 5, o cavalo do xadrez quer passar uma vez por casa e, no fim, voltar para onde começou. Por que isso é impossível?',
      o: [
        'No 5 × 5, o cavalo não consegue alcançar todas as casas',
        'Cada salto troca a cor, e o ciclo teria 25 casas, número ímpar',
        'Do canto, o cavalo tem só 2 saltos possíveis',
      ],
      d: [
        'Em cada salto, a cor da casa do cavalo muda. Depois de 2 saltos, que cor aparece?',
        'Para voltar à cor do começo, o número de saltos precisa ser par. Aqui seriam 25.',
      ],
      e: 'Cada salto troca a cor da casa. Para passar pelas 25 casas e voltar, seriam 25 saltos. Com um número ímpar de saltos, a cor do fim é diferente da cor do começo.',
    },
    {
      i: 53,
      j: 0,
      t: 'paridade',
      kind: 'choice',
      q: 'Um tabuleiro 5 × 5 tem 25 casas. Cada dominó cobre 2 casas vizinhas. Dá para cobrir o tabuleiro todo, sem cortar dominós?',
      n: [5, 5, 1, 2],
      o: [
        'Sim, com 12 dominós',
        'Sim, com 13 dominós',
        'Não: os dominós não cabem na borda',
        'Não: 25 é ímpar, e sobra uma casa',
      ],
      d: [
        'Cada dominó cobre 2 casas. Quantas casas 12 dominós cobrem?',
        '12 dominós cobrem 24 casas, e 13 cobrem 26. O tabuleiro tem 25.',
      ],
      e: 'Cada dominó cobre 2 casas, então o total coberto é sempre par. 25 é ímpar: sempre sobra uma casa.',
    },
    {
      i: 17,
      j: 0,
      t: '17',
      kind: 'lab',
      q: 'A peça em L cobre 3 casas do tabuleiro. Quantas cores diferentes ela cobre?',
      o: [],
      d: [
        'Olhe a casa do canto do L. De que cor são as duas vizinhas dela?',
        'As vizinhas têm sempre a outra cor. Quantas cores são ao todo?',
      ],
      e: '',
      m: 'Conte as cores, e não as casas. O tabuleiro só tem casas claras e escuras.',
      x: [
        ['3', '3 são as casas. A pergunta é sobre as cores.'],
        ['1', 'Olhe as três casas cobertas: há uma clara e uma escura, pelo menos.'],
      ],
      lab: {
        cells: [
          true,
          true,
          true,
          false,
          false,
          false,
          true,
          true,
          true,
          false,
          false,
          false,
          true,
          true,
          true,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
        ],
        side: 1,
        shape: 'triangulo',
        points: [
          { x: 1, y: 1 },
          { x: 5, y: 1 },
          { x: 2, y: 4 },
        ],
        pieceRow: 0,
        pieceColumn: 1,
        pieceTurn: 0,
        tilingPower: 2,
        missingRow: 0,
        missingColumn: 0,
        tilingStep: 0,
      },
      label: 'Quantas cores?',
    },
    {
      i: 17,
      j: 0,
      t: '17',
      kind: 'lab',
      q: 'Agora gire o L e mude de lugar. Em qualquer posição, quantas cores ele cobre?',
      o: [],
      d: [
        'Toque em outra casa e gire a peça. Conte as cores de novo.',
        'Casas vizinhas têm sempre cores diferentes. O L sempre cobre casas vizinhas.',
      ],
      e: '',
      m: 'Conte as cores, e não as casas. Teste outra posição no quadro.',
      x: [
        ['3', '3 são as casas. A pergunta é sobre as cores.'],
        ['1', 'O L sempre cobre casas vizinhas, e vizinhas têm cores diferentes.'],
      ],
      lab: {
        cells: [
          true,
          true,
          true,
          true,
          false,
          false,
          true,
          true,
          true,
          true,
          false,
          false,
          true,
          true,
          true,
          true,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
          false,
        ],
        side: 2,
        shape: 'pentagono',
        points: [
          { x: 1, y: 1 },
          { x: 5, y: 1 },
          { x: 2, y: 5 },
        ],
        pieceRow: 1,
        pieceColumn: 1,
        pieceTurn: 1,
        tilingPower: 3,
        missingRow: 1,
        missingColumn: 1,
        tilingStep: 0,
      },
      label: 'Quantas cores?',
      transfer: true,
    },
    {
      i: 37,
      j: 0,
      t: '37',
      kind: 'lab',
      rubric: ['Disse que os números alcançados são sempre pares.', 'Disse que o 7 é ímpar.'],
      q: 'Você está no 2 e só pode somar ou tirar 2. Dá para chegar ao 7?',
      o: [],
      d: [
        'Toque em + 2 e − 2 no quadro. Os números que aparecem são pares ou ímpares?',
        'Somar ou tirar 2 de um par dá outro par. E o 7?',
      ],
      e: 'Não dá. O 2 é par, e somar ou tirar 2 deixa o número sempre par. O 7 é ímpar.',
      m: '',
      lab: { kind: 'proof', steps: [], example: 2 },
      label: 'Qual é a sua resposta?',
      open: true,
      pede: [
        {
          l: 'Dá para chegar ao 7?',
          v: 'Não',
          d: 'Ande no quadro para os dois lados. O 7 aparece?',
          e: [],
          o: ['Sim', 'Não'],
        },
      ],
      so: 1,
      prova: {
        certo: [
          'O começo, 2, é par.',
          'Somar ou tirar 2 de um par dá outro par.',
          'O 7 é ímpar. Por isso ele nunca aparece.',
        ],
        mostra: [1, 2, 0],
      },
    },
    {
      i: 37,
      j: 0,
      t: '37',
      kind: 'lab',
      rubric: [
        'Disse que somar ou tirar 2 deixa o número par.',
        'Disse por que o 9 nunca aparece.',
      ],
      q: 'Agora você está no 4 e só pode somar ou tirar 2. Dá para chegar ao 9? Como você sabe, sem testar todos os números?',
      o: [],
      d: [
        'Toque em + 2 e − 2 no quadro. Os números que aparecem são pares ou ímpares?',
        'O 4 é par. O que acontece quando você soma ou tira 2 de um par?',
      ],
      e: 'Não dá. O 4 é par, e somar ou tirar 2 deixa o número sempre par. O 9 é ímpar. Não importa quantos passos você dê.',
      m: '',
      lab: { kind: 'proof', steps: [], example: 3 },
      label: 'Qual é a sua resposta?',
      transfer: true,
      open: true,
      pede: [
        {
          l: 'Dá para chegar ao 9?',
          v: 'Não',
          d: 'Ande no quadro para os dois lados. O 9 aparece?',
          e: [],
          o: ['Sim', 'Não'],
        },
      ],
    },
    {
      i: 5,
      j: 6,
      t: '5',
      kind: 'choice',
      q: 'Há 21 palitos. Dois jogadores se revezam e tiram 1, 2 ou 3 por vez. Ganha quem tira o último. Para ganhar, deixe sempre para o outro um múltiplo de:',
      o: ['5', '4', '3'],
      d: [
        'Pense no fim: com quantos palitos na mesa o outro não consegue ganhar?',
        'Se restam 4, ele tira 1, 2 ou 3, e você tira o resto. Isso funciona também com 8.',
      ],
      e: 'Se o outro recebe 4 e tira 1, 2 ou 3, você tira o que falta para 4. Com 8, 12 ou 16 é igual: você sempre devolve um múltiplo de 4.',
    },
    {
      i: 43,
      j: 0,
      t: '43',
      kind: 'lab',
      rubric: ['Disse que o total não muda.', 'Calculei o total do começo.'],
      q: 'Escolha dois números e troque os dois pela soma deles. Comece com 1, 2, 3 e 4. Que número sobra no fim?',
      o: [],
      d: [
        'Troque 1 e 2 por 3. Some tudo antes e depois da troca. O que acontece?',
        'A soma de todos os números não muda. Quanto dá 1 + 2 + 3 + 4?',
      ],
      e: 'Trocar dois números pela soma deles não muda o total. No fim sobra o total: 1 + 2 + 3 + 4 = 10.',
      m: '',
      lab: { actions: [], selected: [] },
      label: 'Qual é a sua resposta?',
      open: true,
      pede: [
        {
          l: 'Último número',
          v: '10',
          d: 'Jogue no quadro até sobrar um número.',
          e: [
            ['7', '7 é 3 + 4. Continue até sobrar um número só.'],
            ['24', '24 é multiplicando. Aqui cada par vira uma soma.'],
          ],
        },
      ],
      so: 1,
    },
    {
      i: 43,
      j: 0,
      t: '43',
      kind: 'lab',
      rubric: ['Disse que o total não muda.', 'Calculei o total do começo.'],
      q: 'Agora comece com 2, 3, 4 e 5. Cada par escolhido vira a soma dos dois. Sem jogar, que número sobra no fim?',
      o: [],
      d: [
        'Lembre: trocar dois números pela soma deles não muda o total.',
        'Some os quatro números do começo.',
      ],
      e: 'O total não muda em nenhuma troca. No fim sobra 2 + 3 + 4 + 5 = 14.',
      m: '',
      lab: { actions: [], selected: [] },
      label: 'Qual é a sua resposta?',
      transfer: true,
      open: true,
      pede: [
        {
          l: 'Último número',
          v: '14',
          d: 'Some os quatro números do começo.',
          e: [
            ['9', '9 é 4 + 5. Faltam o 2 e o 3.'],
            ['10', '10 era o total do jogo anterior. Some os números de agora.'],
          ],
        },
      ],
      so: 1,
    },
    {
      i: 84,
      j: 0,
      t: 'invariante',
      kind: 'justification',
      rubric: ['Mostrei que a soma do par não muda.', 'Comparei a soma do começo com a de 5 e 8.'],
      q: 'Você tem o par 3 e 9. Em cada jogada, o primeiro número ganha 1 e o segundo perde 1. Dá para chegar a 5 e 8? Se o primeiro for 5, quanto é o segundo?',
      n: [3, 9],
      o: [],
      d: [
        'Faça duas jogadas: 3 e 9, depois 4 e 8. Qual vem agora?',
        'Some os dois números em cada jogada. O total muda?',
      ],
      e: 'Não dá. A soma começa em 3 + 9 = 12. Um número ganha 1 e o outro perde 1, então ela não muda. 5 + 8 = 13. Com o primeiro em 5, o par é 5 e 7.',
      limit: 4000,
      pede: [
        {
          l: 'Dá para chegar a 5 e 8?',
          v: 'Não',
          d: 'Some 5 + 8 e compare com 3 + 9.',
          e: [],
          o: ['Sim', 'Não'],
        },
        {
          l: 'O segundo número',
          v: '7',
          d: 'Do 3 ao 5 são 2 jogadas. Quanto o 9 perde?',
          e: [
            ['8', 'Do 3 ao 5 são 2 jogadas. O 9 perde 1 em cada uma.'],
            ['11', 'O segundo número perde 1 a cada jogada. Ele não ganha.'],
          ],
        },
      ],
    },
    {
      i: 5,
      j: 2,
      t: '5',
      kind: 'choice',
      q: 'Você escreve os algarismos 1, 2, 3, 4, 5 e 6 em alguma ordem, duas vezes, e soma os dois números. O total pode ser 999.999?',
      o: [
        'Sim: basta cada coluna somar 9, como 3 + 6 e 4 + 5',
        'Sim, por exemplo 123.456 + 876.543',
        'Não: a soma dos dois deixa resto 6 na divisão por 9',
      ],
      d: [
        'Para a última coluna dar 9, que pares servem? 3 + 6 e 4 + 5. E o 1, com quem somaria 9?',
        'Some 1 + 2 + 3 + 4 + 5 + 6 e veja o resto na divisão por 9.',
      ],
      e: '1 + 2 + 3 + 4 + 5 + 6 = 21, que deixa resto 3 na divisão por 9. Cada número deixa resto 3, e os dois juntos deixam 6. 999.999 é múltiplo de 9 e deixa resto 0: não dá.',
    },
    {
      i: 41,
      j: 0,
      t: '41',
      kind: 'lab',
      rubric: ['Disse quanto cada jogada tira da soma.', 'Comparei com a soma do começo.'],
      q: 'Escolha dois números e troque os dois pela diferença entre eles. Comece com 1, 2, 3 e 4. O último número é par ou ímpar?',
      o: [],
      d: [
        'Jogue no quadro. Depois de cada jogada, a soma fica par ou ímpar?',
        'Trocar 3 e 4 por 1 tira 6 da soma: duas vezes o menor. Tirar um par muda alguma coisa?',
      ],
      e: 'Cada jogada tira da soma duas vezes o menor número, que é par. A soma começa em 10 e continua par. O último número é par.',
      m: '',
      lab: { actions: [], selected: [] },
      label: 'Qual é a sua resposta?',
      open: true,
      pede: [
        {
          l: 'O último número é',
          v: 'Par',
          d: 'Jogue no quadro até sobrar um número. Tente de outro jeito e compare.',
          e: [],
          o: ['Par', 'Ímpar'],
        },
      ],
      so: 1,
    },
    {
      i: 41,
      j: 0,
      t: '41',
      kind: 'lab',
      rubric: ['Calculei a soma do começo: 14.', 'Disse que ela continua par.'],
      q: 'Agora comece com 2, 3, 4 e 5. Cada par escolhido vira a diferença dos dois. O último número pode ser 1?',
      o: [],
      d: [
        'Some os números do começo. O total é par ou ímpar?',
        'Cada jogada tira um número par da soma. Se ela começa par, pode terminar em 1?',
      ],
      e: 'Não pode. 2 + 3 + 4 + 5 = 14, que é par. Cada jogada tira um número par da soma, e ela continua par. O 1 é ímpar.',
      m: '',
      lab: { actions: [], selected: [] },
      label: 'Qual é a sua resposta?',
      transfer: true,
      open: true,
      pede: [
        {
          l: 'O último número pode ser 1?',
          v: 'Não',
          d: 'Some os números do quadro. O total é par ou ímpar?',
          e: [],
          o: ['Sim', 'Não'],
        },
      ],
      so: 1,
    },
    {
      i: 5,
      j: 5,
      t: '5',
      kind: 'choice',
      q: 'Na lousa estão os números de 1 a 2.025. Em cada jogada, você apaga dois e escreve a diferença entre eles. O último número é par ou ímpar?',
      n: [1, 2025, 0, 1],
      o: ['Par', 'Ímpar', 'Depende da ordem das jogadas'],
      d: [
        'Cada jogada tira um número par da soma. Então basta saber se a soma de 1 a 2.025 é par ou ímpar.',
        'Os pares não mudam isso. Conte só os ímpares de 1 a 2.025: são 1.013.',
      ],
      e: 'A soma tem 1.013 números ímpares. Uma quantidade ímpar de ímpares dá soma ímpar. Cada jogada tira um número par da soma, e ela continua ímpar.',
    },
    {
      i: 5,
      j: 9,
      t: '5',
      kind: 'justification',
      rubric: [
        'Mostrei por que a soma de 1 a 2.025 é ímpar.',
        'Disse que cada troca tira um número par da soma.',
      ],
      q: 'Some de 1 a 2.025. O total é par ou ímpar? Por que isso diz como termina o jogo de trocar dois números pela diferença?',
      o: [],
      d: [
        'Junte as pontas: 1 + 2.025, 2 + 2.024. Que número fica sozinho no meio?',
        'Cada par de pontas soma 2.026, que é par. No meio fica o 1.013.',
      ],
      e: 'Cada par de pontas soma 2.026, que é par. Sobra o 1.013 no meio: o total é ímpar. No jogo, cada troca tira da soma duas vezes o menor número, que é par. A soma continua ímpar até sobrar um número só.',
      limit: 800,
      pede: [
        {
          l: 'O total de 1 a 2.025 é',
          v: 'Ímpar',
          d: 'Junte as pontas: 1 + 2.025, 2 + 2.024. O que sobra no meio?',
          e: [],
          o: ['Par', 'Ímpar'],
        },
      ],
    },
    {
      i: 39,
      j: 0,
      t: '39',
      kind: 'lab',
      rubric: [
        'Disse como muda a diferença entre duas cores.',
        'Disse por que nenhuma diferença chega a 0.',
      ],
      q: 'Há 2 camaleões vermelhos, 3 verdes e 4 azuis. Quando dois de cores diferentes se encontram, os dois viram da terceira cor. Dá para todos ficarem da mesma cor?',
      o: [],
      d: [
        'Jogue no quadro. Para uma cor vencer, as outras duas precisam chegar a 0 juntas.',
        'A diferença entre duas cores fica igual ou muda 3 em cada encontro. Ela começa em 1 ou 2.',
      ],
      e: 'Não dá. Para duas cores chegarem a 0 juntas, a diferença entre elas precisa virar 0. Em cada encontro, a diferença fica igual ou muda 3. As diferenças são 1, 1 e 2: nenhuma chega a 0 andando de 3 em 3.',
      m: '',
      lab: { actions: [], selected: [] },
      label: 'Qual é a sua resposta?',
      open: true,
      pede: [
        {
          l: 'Dá para ficar uma cor só?',
          v: 'Não',
          d: 'Faça alguns encontros no quadro. Duas cores chegam a 0 juntas?',
          e: [],
          o: ['Sim', 'Não'],
        },
      ],
    },
    {
      i: 39,
      j: 0,
      t: '39',
      kind: 'lab',
      rubric: ['Achei duas cores com a mesma quantidade.', 'Contei os encontros.'],
      q: 'Agora são 2 camaleões vermelhos, 2 verdes e 5 azuis. Dois de cores diferentes viram da terceira cor. Dá para todos ficarem da mesma cor?',
      o: [],
      d: [
        'Que duas cores têm a mesma quantidade?',
        'Junte sempre um vermelho e um verde. Quantos encontros acabam com os dois?',
      ],
      e: 'Dá. Vermelhos e verdes são 2 e 2. Em cada encontro entre eles, os dois viram azuis. Em 2 encontros, todos os 9 ficam azuis.',
      m: '',
      lab: { actions: [], selected: [] },
      label: 'Qual é a sua resposta?',
      transfer: true,
      open: true,
      pede: [
        {
          l: 'Dá para ficar uma cor só?',
          v: 'Sim',
          d: 'Junte sempre um vermelho e um verde.',
          e: [],
          o: ['Sim', 'Não'],
        },
        {
          l: 'Menor número de encontros',
          v: '2',
          d: 'Junte um vermelho e um verde. Quantos encontros acabam com os dois grupos?',
          e: [
            ['1', 'Depois de 1 encontro ainda sobram 1 vermelho e 1 verde.'],
            ['4', 'Cada encontro gasta um vermelho e um verde ao mesmo tempo.'],
          ],
        },
      ],
      so: 1,
    },
    {
      i: 5,
      j: 1,
      t: '5',
      kind: 'choice',
      q: 'Há 13 camaleões vermelhos, 15 verdes e 17 azuis. Dois de cores diferentes viram da terceira cor. Dá para todos ficarem da mesma cor?',
      n: [13, 15, 17],
      o: [
        'Sim: todos podem virar azuis',
        'Sim: basta fazer muitos encontros',
        'Não: 45 camaleões são muitos',
        'Não: nenhuma diferença chega a 0',
      ],
      d: [
        'Para uma cor vencer, as outras duas precisam chegar a 0 juntas. Veja as diferenças: 2, 2 e 4.',
        'Em cada encontro, a diferença entre duas cores fica igual ou muda 3. O 2 ou o 4 chegam a 0?',
      ],
      e: 'A diferença entre duas cores fica igual ou muda 3 em cada encontro. As diferenças são 2, 2 e 4. Nenhuma é múltipla de 3, então nenhuma chega a 0.',
    },
    {
      i: 5,
      j: 8,
      t: '5',
      kind: 'ordering',
      q: 'No quadro estão 1, 2, 3, 4 e 5. Cada jogada troca dois números pela diferença deles. O último número pode ser 0? Ponha os passos em ordem.',
      o: [],
      d: [
        'Comece pelo que dá para calcular com os números do quadro.',
        'A resposta vem depois de saber o que não muda.',
      ],
      e: 'A soma começa em 15, que é ímpar, e perde sempre um número par. Ela continua ímpar, então o último número não pode ser 0.',
      order: [
        { label: 'Responder: o último número é ímpar, então não pode ser 0' },
        { label: 'Ver que cada jogada tira dessa soma uma quantidade par' },
        { label: 'Concluir que a soma continua ímpar até o fim' },
        { label: 'Somar os números do quadro: 15, que é ímpar' },
      ],
    },
    {
      i: 108,
      j: 0,
      t: 'ciclo',
      kind: 'choice',
      q: 'O padrão ★ ● ■ se repete sem parar. Que símbolo fica na posição 42?',
      n: [42],
      o: ['★', '●', '■'],
      d: [
        'O ■ fica nas posições 3, 6, 9… Que números são esses?',
        'Divida 42 por 3. Sobra alguma coisa?',
      ],
      e: 'O padrão tem 3 símbolos. O ■ fica nos múltiplos de 3. 42 ÷ 3 = 14, sem sobra: é o ■.',
    },
    {
      i: 109,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: 'O padrão ★ ● ■ se repete sem parar. Na posição 43 há uma ★. Em que posição aparece a próxima ★?',
      n: [43],
      o: [],
      d: [
        'Quantos símbolos tem o padrão antes de repetir?',
        'De uma ★ até a próxima são 3 posições.',
      ],
      e: 'O padrão repete a cada 3 posições: 43 + 3 = 46.',
      m: 'Teste a posição {r} no quadro. O resto por 3 é igual ao de 43?',
    },
    {
      i: 110,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: 'O padrão ★ ● ■ se repete sem parar. Na posição 44 há um ●. Quantos ● há da posição 44 até a 60, contando com ele?',
      n: [44],
      o: [],
      d: [
        'O ● volta a cada 3 posições. Escreva: 44, 47, 50…',
        'Continue de 3 em 3 sem passar de 60.',
      ],
      e: 'Os ● ficam em 44, 47, 50, 53, 56 e 59. São 6.',
      m: '{r} não é o total. Escreva 44, 47, 50… e pare antes de passar de 60. Conte todos.',
    },
    {
      i: 111,
      j: 0,
      t: 'ciclo',
      kind: 'justification',
      rubric: [
        'Disse de quantas em quantas posições o símbolo volta.',
        'Usei essa conta para achar a posição.',
      ],
      q: 'O padrão ★ ● ■ se repete sem parar. Na posição 45 há um ■. Que outra posição, de 46 a 50, também tem ■? Como saber sem desenhar tudo?',
      n: [45],
      o: [],
      d: [
        'Quantos símbolos tem o padrão antes de repetir?',
        'De um ■ até o próximo são 3 posições.',
      ],
      e: 'É a posição 48. O padrão tem 3 símbolos, então cada um volta a cada 3 posições: 45 + 3 = 48.',
      limit: 4000,
      pede: [
        {
          l: 'Posição com ■',
          v: '48',
          d: 'O símbolo volta a cada 3 posições. Comece em 45.',
          e: [
            ['46', 'Na 46 vem a ★, logo depois do ■.'],
            ['47', 'Na 47 vem o ●.'],
            ['49', 'Na 49 vem a ★.'],
            ['50', 'Na 50 vem o ●.'],
            ['51', 'Na 51 também há ■, mas ela passa de 50.'],
          ],
        },
      ],
    },
    {
      i: 21,
      j: 0,
      t: '21',
      kind: 'lab',
      q: 'Qual é o resto de {n}{^exponent} na divisão por {modulus}? Descubra os restos um a um.',
      o: [],
      d: [
        'Divida {n} por {modulus}. Esse é o primeiro resto. Toque nas casas do quadro para conferir.',
        'Multiplique cada resto por {n%modulus} e divida de novo por {modulus}. Pare na casa {n}{^exponent}.',
      ],
      e: '',
      m: '',
      lab: {
        n: 23,
        divisor: 5,
        modulus: 6,
        exponent: 4,
        other: 18,
        base: 2,
        step: 2,
        count: 3,
        findLcm: false,
        remainderA: 3,
        remainderB: 1,
      },
      label: 'Qual é o resto?',
    },
    {
      i: 21,
      j: 0,
      t: '21',
      kind: 'lab',
      q: 'Qual é o resto de {n}{^exponent} na divisão por {modulus}? Descubra os restos um a um.',
      o: [],
      d: [
        'Divida {n} por {modulus}. Esse é o primeiro resto. Toque nas casas do quadro para conferir.',
        'Multiplique cada resto por {n%modulus} e divida de novo por {modulus}. Pare na casa {n}{^exponent}.',
      ],
      e: '',
      m: '',
      lab: {
        n: 35,
        divisor: 6,
        modulus: 8,
        exponent: 5,
        other: 24,
        base: 3,
        step: 3,
        count: 4,
        findLcm: true,
        remainderA: 3,
        remainderB: 1,
      },
      label: 'Qual é o resto?',
      transfer: true,
    },
    {
      i: 22,
      j: 0,
      t: '22',
      kind: 'lab',
      q: 'Você está no {n} e só pode pular de {step} em {step}, para a frente ou para trás. Dá para chegar ao {other}?',
      o: ['sim', 'não'],
      d: [
        'Qual é a distância entre {n} e {other}?',
        'Divida essa distância por {step}. Se não sobrar nada, dá para chegar.',
      ],
      e: '',
      m: '',
      lab: {
        n: 23,
        divisor: 5,
        modulus: 6,
        exponent: 4,
        other: 18,
        base: 2,
        step: 2,
        count: 3,
        findLcm: false,
        remainderA: 3,
        remainderB: 1,
      },
      label: 'Dá para chegar?',
    },
    {
      i: 22,
      j: 0,
      t: '22',
      kind: 'lab',
      q: 'Você está no {n} e só pode pular de {step} em {step}, para a frente ou para trás. Dá para chegar ao {other}?',
      o: ['sim', 'não'],
      d: [
        'Qual é a distância entre {n} e {other}?',
        'Divida essa distância por {step}. Se não sobrar nada, dá para chegar.',
      ],
      e: '',
      m: '',
      lab: {
        n: 35,
        divisor: 6,
        modulus: 8,
        exponent: 5,
        other: 24,
        base: 3,
        step: 3,
        count: 4,
        findLcm: true,
        remainderA: 3,
        remainderB: 1,
      },
      label: 'Dá para chegar?',
      transfer: true,
    },
    {
      i: 23,
      j: 0,
      t: '23',
      kind: 'lab',
      q: 'Que número deixa resto {remainderA} na divisão por {divisor} e resto {remainderB} na divisão por {modulus}? Ache o menor. Se não existe, escreva “nenhum”.',
      o: [],
      d: [
        'Toque nos números do quadro. Todos deixam resto {remainderA} na divisão por {divisor}.',
        'Comece pelo menor. Pare no primeiro que deixa resto {remainderB} na divisão por {modulus}.',
      ],
      e: '',
      m: '',
      lab: {
        n: 23,
        divisor: 5,
        modulus: 6,
        exponent: 4,
        other: 18,
        base: 2,
        step: 2,
        count: 3,
        findLcm: false,
        remainderA: 3,
        remainderB: 1,
      },
      label: 'Qual é o menor número?',
    },
    {
      i: 23,
      j: 0,
      t: '23',
      kind: 'lab',
      q: 'Que número deixa resto {remainderA} na divisão por {divisor} e resto {remainderB} na divisão por {modulus}? Ache o menor. Se não existe, escreva “nenhum”.',
      o: [],
      d: [
        'Toque nos números do quadro. Todos deixam resto {remainderA} na divisão por {divisor}.',
        'Comece pelo menor. Pare no primeiro que deixa resto {remainderB} na divisão por {modulus}.',
      ],
      e: '',
      m: '',
      lab: {
        n: 35,
        divisor: 6,
        modulus: 8,
        exponent: 5,
        other: 24,
        base: 3,
        step: 3,
        count: 4,
        findLcm: true,
        remainderA: 3,
        remainderB: 1,
      },
      label: 'Qual é o menor número?',
      transfer: true,
    },
    {
      i: 24,
      j: 0,
      t: '24',
      kind: 'lab',
      q: 'Você está no {n} e só pode pular de {step} em {step}, para a frente ou para trás. Dá para chegar ao {other}?',
      o: ['sim', 'não'],
      d: [
        'Qual é a distância entre {n} e {other}?',
        'Divida essa distância por {step}. Se não sobrar nada, dá para chegar.',
      ],
      e: '',
      m: '',
      lab: {
        n: 7,
        divisor: 5,
        modulus: 6,
        exponent: 4,
        other: 31,
        base: 2,
        step: 4,
        count: 3,
        findLcm: false,
        remainderA: 3,
        remainderB: 1,
      },
      label: 'Dá para chegar?',
    },
    {
      i: 24,
      j: 0,
      t: '24',
      kind: 'lab',
      q: 'Você está no {n} e só pode pular de {step} em {step}, para a frente ou para trás. Dá para chegar ao {other}?',
      o: ['sim', 'não'],
      d: [
        'Qual é a distância entre {n} e {other}?',
        'Divida essa distância por {step}. Se não sobrar nada, dá para chegar.',
      ],
      e: '',
      m: '',
      lab: {
        n: 50,
        divisor: 6,
        modulus: 8,
        exponent: 5,
        other: 8,
        base: 3,
        step: 6,
        count: 4,
        findLcm: true,
        remainderA: 3,
        remainderB: 1,
      },
      label: 'Dá para chegar?',
      transfer: true,
    },
    {
      i: 900,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'O número A deixa resto 3 na divisão por 7. O número B deixa resto 5. Que resto deixa A × B?',
      vis: {
        t: 'test',
        cap: 'Troque o A e olhe o resto de cada produto',
        l: 'Grupos de 7 em A',
        max: 8,
        start: 0,
        rows: [
          ['A = 7 × {v} + 3', '7*v+3'],
          ['A × 5', '35*v+15'],
        ],
      },
      o: [],
      d: ['Escolha exemplos pequenos: A = 3 e B = 5.', '3 × 5 = 15. Que resto 15 deixa por 7?'],
      e: 'Os grupos de 7 não mudam o resto. Basta 3 × 5 = 15, e 15 = 2 × 7 + 1. O resto é 1.',
      m: 'Multiplique só os restos. Depois divida por 7 de novo.',
    },
    {
      i: 900,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Um número deixa resto 4 na divisão por 7. Que resto deixa o quadrado dele?',
      vis: {
        t: 'test',
        cap: 'Troque o número e olhe o quadrado',
        l: 'Grupos de 7',
        max: 8,
        start: 0,
        rows: [
          ['n = 7 × {v} + 4', '7*v+4'],
          ['n × n', '49*v*v+56*v+16'],
        ],
      },
      o: [],
      d: ['Teste com 4 e com 11.', '4 × 4 = 16. Que resto 16 deixa por 7?'],
      e: '4 × 4 = 16, e 16 = 2 × 7 + 2. Com 11 também: 121 = 17 × 7 + 2. O resto é 2.',
      m: 'Faça resto vezes resto. Depois divida por 7 de novo.',
    },
    {
      i: 900,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: '777 é múltiplo de 3. Qual é o número primo maior que 10 que também divide 777 sem sobra?',
      vis: {
        t: 'test',
        cap: 'Procure um resto 0',
        l: 'Dividir por',
        min: 2,
        max: 45,
        start: 2,
        leap: 10,
        rows: [['Resto de 777 ÷ {v}', '777%v', 0]],
      },
      o: [],
      d: ['Divida 777 por 3.', '777 ÷ 3 = 259, e 259 ainda divide por 7. O que sobra?'],
      e: '777 = 3 × 259 e 259 = 7 × 37. O 37 é primo e passa de 10.',
      m: '777 ÷ {r} precisa dar certo, e {r} precisa ser primo.',
    },
    {
      i: 900,
      j: 0,
      t: 'operacoes',
      kind: 'justification',
      rubric: ['Escrevi n como grupos de 4 mais 3.', 'Mostrei que só 3 × 3 sobra em n × n.'],
      q: 'O número n deixa resto 3 na divisão por 4. Que resto deixam n + 1 e n × n? Por que isso vale para todo n assim?',
      vis: {
        t: 'test',
        cap: 'Teste vários n com resto 3',
        l: 'Grupos de 4',
        max: 8,
        start: 0,
        rows: [
          ['n = 4 × {v} + 3', '4*v+3'],
          ['n + 1', '4*v+4'],
          ['n × n', '16*v*v+24*v+9'],
        ],
      },
      o: [],
      d: [
        'Escreva n como grupos de 4 mais 3.',
        'n + 1 completa um grupo. Em n × n, o que sobra vem de 3 × 3.',
      ],
      e: 'n é formado por grupos de 4 e mais 3. Somando 1, fecha mais um grupo: resto 0. Em n × n, tudo tem grupos de 4, menos 3 × 3 = 9, que deixa resto 1.',
      limit: 4000,
      pede: [
        {
          l: 'Resto de n + 1',
          v: '0',
          d: 'Teste com n = 7 e n = 11.',
          e: [
            ['4', '4 já forma mais um grupo. O que sobra?'],
            ['1', 'Teste com n = 7: 8 ÷ 4 deixa resto 0.'],
          ],
        },
        {
          l: 'Resto de n × n',
          v: '1',
          d: 'Teste com n = 3: 3 × 3 = 9.',
          e: [
            ['9', '9 ainda tem grupos de 4. O que sobra?'],
            ['3', '3 é o resto de n. Faça n × n e divida de novo.'],
          ],
        },
      ],
    },
    {
      i: 900,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Um número entre 100 e 130 deixa resto 1 na divisão por 4, por 5 e por 6. Que número é?',
      vis: {
        t: 'test',
        cap: 'Os três restos precisam dar 1',
        l: 'Número',
        min: 100,
        max: 130,
        start: 100,
        leap: 10,
        rows: [
          ['{v}', 'v', 1, 4],
          ['{v}', 'v', 1, 5],
          ['{v}', 'v', 1, 6],
        ],
      },
      o: [],
      d: [
        'Tire 1 do número. Por quais números ele passa a dividir sem sobra?',
        'Sem o 1, ele é múltiplo de 4, 5 e 6. O menor assim é 60.',
      ],
      e: 'O número menos 1 é múltiplo de 60. Entre 100 e 130, só 120. O número é 121.',
      m: 'Teste {r}: quanto sobra por 4, por 5 e por 6?',
    },
    {
      i: 1,
      j: 6,
      t: '1',
      kind: 'choice',
      q: 'Quantos números dividem 72 sem deixar resto? Conte também o 1 e o 72.',
      n: [72],
      o: ['8', '12', '9'],
      d: [
        'Os divisores andam em pares: 1 × 72, 2 × 36, 3 × 24…',
        'Continue os pares: 4, 6 e 8 também servem. Quantos números são ao todo?',
      ],
      e: 'São 6 pares: 1 × 72, 2 × 36, 3 × 24, 4 × 18, 6 × 12 e 8 × 9. São 12 números.',
    },
    {
      i: 50,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Você tem uma tira de 12 cm e outra de 18 cm. Quer cortar as duas em pedaços iguais, sem sobra. Qual é o maior pedaço possível, em cm?',
      n: [12, 18],
      o: [],
      d: [
        'O pedaço precisa dividir o 12 sem sobra. Quais tamanhos servem?',
        'Servem 1, 2, 3, 4, 6 e 12. Qual é o maior que também divide 18?',
      ],
      e: 'O 6 divide 12 e 18 sem sobra: 2 pedaços e 3 pedaços. O próximo, 12, deixa sobra no 18.',
      m: 'Teste {r} cm no quadro. Tem sobra em alguma tira? Se não tem, existe um pedaço maior?',
    },
    {
      i: 51,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Agora as tiras têm 18 cm e 27 cm. Qual é o maior pedaço que corta as duas em partes iguais, sem sobra, em cm?',
      n: [18, 27],
      o: [],
      d: [
        'Quais números dividem 18 sem sobra?',
        'São 1, 2, 3, 6, 9 e 18. Qual é o maior que também divide 27?',
      ],
      e: 'O 9 divide 18 e 27 sem sobra: 2 pedaços e 3 pedaços. O 18 deixa sobra no 27.',
      m: 'Teste {r} cm no quadro. Tem sobra em alguma tira? Se não tem, existe um pedaço maior?',
    },
    {
      i: 52,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Você corta uma tira de 24 cm e outra de 36 cm no maior pedaço que serve nas duas, sem sobra. Quantos pedaços ficam ao todo?',
      n: [24, 36],
      o: [],
      d: [
        'Primeiro ache o maior número que divide 24 e 36.',
        'É o 12. Quantos pedaços de 12 cm saem de cada tira?',
      ],
      e: 'O maior pedaço tem 12 cm. 24 ÷ 12 = 2 e 36 ÷ 12 = 3. São 5 pedaços.',
      m: '{r} não é o total. Ache o maior pedaço que serve nas duas. Depois conte os pedaços de cada tira.',
    },
    {
      i: 49,
      j: 0,
      t: 'mdc',
      kind: 'justification',
      rubric: ['Mostrei que 18 divide 36 e 54.', 'Testei o próximo tamanho, 36, e vi a sobra.'],
      q: 'Agora as tiras têm 36 cm e 54 cm. Qual é o maior pedaço que corta as duas em partes iguais, sem sobra? Por que um pedaço maior não serve?',
      n: [36, 54],
      o: [],
      d: [
        'Quais números dividem 36 sem sobra?',
        'São 1, 2, 3, 4, 6, 9, 12, 18 e 36. Qual é o maior que também divide 54?',
      ],
      e: 'É o de 18 cm: 36 ÷ 18 = 2 e 54 ÷ 18 = 3. Maior que 18, só o 36 divide 36. Mas 36 deixa sobra de 18 cm na tira de 54.',
      limit: 4000,
      pede: [
        {
          l: 'Maior pedaço, em cm',
          v: '18',
          d: 'Ache o maior número que divide 36 e também divide 54.',
          e: [
            ['9', '9 serve nas duas tiras. Mas há um pedaço maior.'],
            ['6', '6 serve nas duas tiras. Mas há um pedaço maior.'],
            ['12', '12 corta a de 36, mas na de 54 sobram 6 cm.'],
            ['36', '36 corta a primeira tira, mas na de 54 sobram 18 cm.'],
          ],
        },
      ],
    },
    {
      i: 92,
      j: 0,
      t: 'algoritmos',
      kind: 'choice',
      q: '48 dividido por 18 deixa resto 12. Um número que divide 48 e 18 sem sobra também divide o 12. Por quê?',
      n: [48, 18],
      o: [
        'Porque 12 é menor que 18',
        'Porque 12 é par',
        'Porque 12 = 48 − 2 × 18',
        'Porque 48 é múltiplo de 12',
      ],
      d: [
        'Escreva o 12 como uma conta: 48 − 18 − 18.',
        'Se um número divide 48 e divide 18, ele divide a diferença entre eles?',
      ],
      e: '12 = 48 − 2 × 18. Quem divide 48 e 18 sem sobra continua sem sobra quando você tira 18 de 48. Por isso dá para trocar o par 48 e 18 pelo par 18 e 12 ao procurar o MDC, o maior divisor comum.',
    },
    {
      i: 900,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: 'De 1 a 99, quantos números deixam resto 1 na divisão por 3 e também na divisão por 4?',
      vis: { t: 'seq', vals: [1, 13, 25, 37], cap: 'Estes servem. Continue até 99' },
      o: [],
      d: ['O primeiro é o 1. Qual é o próximo?', 'Eles andam de 12 em 12: 1, 13, 25…'],
      e: 'O número menos 1 é múltiplo de 12: 1, 13, 25, 37, 49, 61, 73, 85 e 97. São 9.',
      m: '{r} não bate. Eles andam de 12 em 12, começando no 1.',
    },
    {
      i: 900,
      j: 0,
      t: 'calendario',
      kind: 'justification',
      rubric: [
        'Disse que MDC × MMC é o produto dos dois números.',
        'Conferi que 18 e 24 têm MDC 6 e MMC 72.',
      ],
      q: 'O MDC de dois números é 6 e o MMC é 72. Um deles é 18. Qual é o outro? Por que essa conta funciona?',
      vis: {
        t: 'test',
        cap: 'Teste o outro número',
        l: 'Outro',
        min: 6,
        max: 60,
        start: 6,
        d: 6,
        rows: [
          ['18 × {v}', '18*v'],
          ['MDC × MMC = 6 × 72', '432'],
        ],
      },
      o: [],
      d: [
        'MDC × MMC é igual ao produto dos dois números.',
        '6 × 72 = 432. Quanto vezes 18 dá 432?',
      ],
      e: 'O MDC tem o que os dois têm em comum, e o MMC junta tudo sem repetir. Por isso MDC × MMC é o produto dos dois: 432 ÷ 18 = 24.',
      limit: 4000,
      pede: [
        {
          l: 'Outro número',
          v: '24',
          d: 'Faça 6 × 72 e divida por 18.',
          e: [
            ['432', '432 é o produto dos dois. Falta dividir por 18.'],
            ['4', 'Você dividiu 72 por 18. Faltou o MDC, 6.'],
            ['12', '18 e 12 têm MDC 6, mas o MMC é 36.'],
            ['72', '18 e 72 têm MDC 18, e não 6.'],
          ],
        },
      ],
    },
    {
      i: 900,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'choice',
      q: 'Um número de dois algarismos tem a nas dezenas e b nas unidades. Como escrever o valor dele?',
      vis: {
        t: 'test',
        cap: 'Um exemplo: a nas dezenas e b = 7',
        l: 'a',
        min: 1,
        max: 9,
        start: 1,
        rows: [['O número com {v} e 7', '10*v+7']],
      },
      o: ['a + b', 'a × b', '10a + b', '10b + a'],
      d: ['No 47, quanto vale o 4?', '47 = 4 × 10 + 7. Troque 4 por a e 7 por b.'],
      e: 'O a vale dezenas: a × 10. O b vale unidades. Juntos: 10a + b.',
    },
    {
      i: 900,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Pegue um número de dois algarismos, troque a ordem e tire o menor do maior: 72 − 27, 83 − 38, 41 − 14. Qual é o maior número que divide todos esses resultados?',
      vis: {
        t: 'test',
        cap: 'As unidades são 1. Mude as dezenas',
        l: 'Dezenas',
        min: 2,
        max: 9,
        start: 2,
        rows: [['{v}1 − 1{v}', '9*v-9']],
      },
      o: [],
      d: ['Faça as três contas.', 'Dá 45, 45 e 27. Que número divide os dois? Teste 3, 5 e 9.'],
      e: '45 e 27 se dividem por 9. E vale sempre: (10a + b) − (10b + a) = 9a − 9b.',
      m: '{r} precisa dividir 45 e também 27, e precisa ser o maior.',
    },
    {
      i: 900,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: 'A e B são algarismos. O número AB mais o número BA dá 132. Quanto dá A + B?',
      vis: {
        t: 'test',
        cap: 'Um exemplo com B = 5: mude o A',
        l: 'A',
        min: 1,
        max: 9,
        start: 1,
        rows: [['{v}5 + 5{v}', '11*v+55', 132]],
      },
      o: [],
      d: ['Escreva AB como 10A + B. E BA?', '10A + B + 10B + A = 11A + 11B.'],
      e: 'AB + BA = 11A + 11B = 11 × (A + B). 132 ÷ 11 = 12.',
      m: '11 × {r} dá {11*r}. Precisa dar 132.',
    },
    {
      i: 900,
      j: 0,
      t: 'igualdade',
      kind: 'justification',
      rubric: [
        'Escrevi os dois números com 10a + b e 10b + a.',
        'Mostrei que sobra 9 vezes a diferença dos algarismos.',
      ],
      q: 'Quanto é 83 − 38? E por que um número menos ele mesmo com os algarismos trocados é sempre múltiplo de 9?',
      vis: {
        t: 'test',
        cap: 'Unidades iguais a 1: veja o 9 aparecer',
        l: 'Dezenas',
        min: 2,
        max: 9,
        start: 2,
        rows: [
          ['{v}1 − 1{v}', '9*v-9'],
          ['9 × ({v} − 1)', '9*v-9'],
        ],
      },
      o: [],
      d: [
        'Escreva o número como 10a + b. Como fica o trocado?',
        '(10a + b) − (10b + a) = 9a − 9b.',
      ],
      e: '83 − 38 = 45, que é 9 × 5. Com letras: (10a + b) − (10b + a) = 9a − 9b = 9 × (a − b). Tem sempre um 9 multiplicando.',
      limit: 4000,
      pede: [
        {
          l: '83 − 38',
          v: '45',
          d: 'Conte de 38 até 83.',
          e: [
            ['55', 'Troque uma dezena: 13 − 8 = 5 e 7 − 3 = 4.'],
            ['121', 'Você somou. O sinal é de menos.'],
          ],
        },
        {
          l: '9 vezes quanto dá esse resultado?',
          v: '5',
          d: 'Divida 45 por 9. Compare com 8 − 3.',
          e: [
            ['11', '8 + 3 = 11. Aqui aparece a diferença dos algarismos.'],
            ['45', '45 é o resultado. Falta dividir por 9.'],
          ],
        },
      ],
    },
    {
      i: 102,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: 'Debinha tem o triplo das figurinhas de Dedé. Se ela der 4 a ele, os dois ficam com a mesma quantidade. Quantas Debinha tem?',
      n: [4],
      o: [],
      d: [
        'Ao dar 4, a diferença entre eles cai quanto?',
        'A diferença cai 8 e acaba. Ela vale 2 partes. Debinha tem 3 partes.',
      ],
      e: 'Quando ela dá 4, a diferença cai 8 e acaba. Ela vale 2 partes, então cada parte é 8 ÷ 2 = 4. Debinha tem 3 × 4 = 12.',
      m: 'Se Debinha tem {r}, Dedé tem {r/3}. Depois da troca ficam {r-4} e {r/3+4}. Precisam ser iguais.',
    },
    {
      i: 99,
      j: 0,
      t: 'igualdade',
      kind: 'justification',
      rubric: ['Escrevi quanto cada um tem depois da troca.', 'Conferi que os dois ficam com 12.'],
      q: 'Debinha tem o triplo das figurinhas de Dedé. Se ela der 6 a ele, os dois ficam com a mesma quantidade. Quantas cada um tem?',
      n: [6],
      o: [],
      d: [
        'Chame de x o que Dedé tem. Então Debinha tem 3x.',
        'Depois da troca, ele tem x + 6 e ela tem 3x − 6. Ponha um igual ao outro.',
      ],
      e: 'Dedé tem x e Debinha tem 3x. Depois da troca, x + 6 = 3x − 6. Tirando x e somando 6 dos dois lados: 12 = 2x, e x = 6. Dedé tem 6 e Debinha tem 18. Confira: 6 + 6 = 12 e 18 − 6 = 12.',
      limit: 4000,
      pede: [
        {
          l: 'Dedé',
          v: '6',
          d: 'Depois da troca: x + 6 = 3x − 6.',
          e: [
            ['12', '12 é quanto cada um tem depois da troca.'],
            ['18', '18 é o que Debinha tem.'],
            ['3', 'Ela perde 6 e ele ganha 6: a diferença cai 12, e não 6.'],
          ],
        },
        {
          l: 'Debinha',
          v: '18',
          d: 'Debinha tem o triplo de Dedé.',
          e: [['12', '12 é quanto cada um tem depois da troca.']],
        },
      ],
    },
    {
      i: 3,
      j: 1,
      t: '3',
      kind: 'choice',
      q: 'Um tanque está com 3/5 da capacidade. Entram mais 120 litros, e ele fica com 4/5. Quantos litros cabem no tanque cheio?',
      o: ['480 litros', '600 litros', '360 litros'],
      d: [
        'De 3/5 para 4/5, que parte do tanque encheu?',
        '120 litros são 1/5 do tanque. O tanque tem 5 dessas partes.',
      ],
      e: 'De 3/5 para 4/5 entrou 1/5 do tanque, que são 120 litros. O tanque tem 5 partes: 5 × 120 = 600 litros.',
    },
    {
      i: 3,
      j: 3,
      t: '3',
      kind: 'choice',
      q: 'Em um clube, 2/3 dos sócios são mulheres. Se saíssem 10 mulheres, elas seriam metade dos que sobram. Quantos sócios há hoje?',
      o: ['30', '60', '45'],
      d: [
        'Teste um total no quadro. Quantas mulheres seriam? E depois que saem 10?',
        'Depois da saída, mulheres e homens ficam iguais. Hoje as mulheres são o dobro dos homens.',
      ],
      e: 'Hoje as mulheres são o dobro dos homens. Quando saem 10, elas ficam iguais a eles: essas 10 são a metade das mulheres. São 20 mulheres e 10 homens: 30 sócios.',
    },
    {
      i: 105,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'De 24 peças, Dedé usa a metade. Depois usa um terço do que sobrou. Quantas peças sobram?',
      n: [24],
      o: [],
      d: [
        'Quanto sobra depois de usar a metade de 24?',
        'Sobraram 12. O um terço é dessas 12, e não das 24.',
      ],
      e: 'Metade de 24 é 12: sobram 12. Um terço de 12 é 4: 12 − 4 = 8.',
      m: '{r} não confere. Depois da primeira retirada sobram 12. A segunda parte é só dessas 12.',
    },
    {
      i: 106,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'De 36 peças, Debinha usa um terço. Depois usa a metade do que sobrou. Quantas peças sobram?',
      n: [36],
      o: [],
      d: ['Quanto é um terço de 36? Quanto sobra?', 'Sobraram 24. A metade é dessas 24.'],
      e: 'Um terço de 36 é 12: sobram 24. Metade de 24 é 12: sobram 12.',
      m: '{r} não confere. Depois da primeira retirada sobram 24. A segunda parte é só dessas 24.',
    },
    {
      i: 107,
      j: 0,
      t: 'fracoes',
      kind: 'choice',
      q: 'Dedé e Debinha têm 48 peças cada um. Ele usa a metade e depois um terço do que sobrou. Ela usa um terço e depois a metade do que sobrou. Com quem sobra mais?',
      n: [48],
      o: ['Com Dedé', 'Com Debinha', 'Sobra igual', 'Não dá para saber'],
      d: [
        'Faça a conta de Dedé: metade de 48 e, depois, um terço do que sobrou.',
        'Dedé fica com 16. Agora faça a de Debinha: um terço de 48 e, depois, a metade do que sobrou.',
      ],
      e: 'Dedé: 48 − 24 = 24, e 24 − 8 = 16. Debinha: 48 − 16 = 32, e 32 − 16 = 16. Os dois ficam com 16.',
    },
    {
      i: 104,
      j: 0,
      t: 'fracoes',
      kind: 'justification',
      rubric: [
        'Usei, na segunda etapa, só o que tinha sobrado.',
        'Disse por que trocar a ordem não muda o que sobra.',
      ],
      q: 'Dedé e Debinha têm 72 peças cada um. Ele usa a metade e depois um terço do que sobrou. Ela usa um terço e depois a metade do que sobrou. Quanto sobra com cada um? Por que dá igual?',
      n: [72],
      o: [],
      d: [
        'Quanto sobra com Dedé depois da metade? O um terço é só dessa parte.',
        'Tirar a metade deixa 1/2. Tirar um terço deixa 2/3. Multiplique as duas partes.',
      ],
      e: 'Dedé: 72 − 36 = 36, e 36 − 12 = 24. Debinha: 72 − 24 = 48, e 48 − 24 = 24. Tirar a metade deixa 1/2, e tirar um terço deixa 2/3. 1/2 × 2/3 dá 1/3 em qualquer ordem.',
      limit: 4000,
      pede: [
        {
          l: 'Sobra com Dedé',
          v: '24',
          d: 'Tire a metade de 72. Depois, um terço do que sobrou.',
          e: [
            ['12', 'Você tirou um terço de 72. O um terço é só das 36 que sobraram.'],
            ['36', '36 é o que sobra depois da primeira parte. Falta tirar um terço.'],
          ],
        },
        {
          l: 'Sobra com Debinha',
          v: '24',
          d: 'Tire um terço de 72. Depois, a metade do que sobrou.',
          e: [
            ['12', 'Você tirou a metade de 72. A metade é só das 48 que sobraram.'],
            ['48', '48 é o que sobra depois da primeira parte. Falta usar a metade.'],
          ],
        },
      ],
    },
    {
      i: 3,
      j: 0,
      t: '3',
      kind: 'numeric',
      q: 'Um número tem dois algarismos, que somam 11. Trocando os dois de lugar, ele aumenta 27. Qual é o número?',
      o: [],
      d: [
        'Liste os pares que somam 11: 2 e 9, 3 e 8, 4 e 7, 5 e 6.',
        'Teste 38: trocado fica 83, e aumenta 45. É demais. Qual par tem algarismos mais próximos?',
      ],
      e: '4 + 7 = 11. O 47 trocado vira 74, e 74 − 47 = 27.',
      m: '{r} não serve. Os algarismos somam 11? Trocado, ele aumenta 27?',
    },
    {
      i: 3,
      j: 2,
      t: '3',
      kind: 'numeric',
      q: 'Uma torneira enche o tanque em 6 horas. Outra enche em 3 horas. Com as duas abertas, em quantas horas ele enche?',
      o: [],
      d: [
        'Em 1 hora, a primeira enche 1/6 do tanque. E a segunda?',
        'Juntas, em 1 hora, enchem 1/6 + 1/3. Quanto dá?',
      ],
      e: 'Em 1 hora entram 1/6 + 1/3 = 1/6 + 2/6 = 3/6, que é a metade do tanque. Então ele enche em 2 horas.',
      m: '{r} horas não serve. Sozinha, a mais rápida leva 3 horas. Com as duas, precisa ser menos que isso.',
    },
    {
      i: 3,
      j: 4,
      t: '3',
      kind: 'numeric',
      q: 'Tirando de um número a sua terça parte, sobram 18. Qual é o número?',
      o: [],
      d: [
        'Se você tira 1/3, que parte do número sobra?',
        'Sobram 2/3, que valem 18. Quanto vale 1/3?',
      ],
      e: 'Sobram 2/3 do número, que valem 18. Então 1/3 vale 9, e o número é 3 × 9 = 27. Confira: 27 − 9 = 18.',
      m: 'Teste {r}: a terça parte é {r/3}, e sobram {r-r/3}. Precisa sobrar 18.',
    },
    {
      i: 3,
      j: 5,
      t: '3',
      kind: 'choice',
      q: 'Para quais valores de k a equação 2x + k = 2x + 6 tem solução?',
      o: [
        'Só para k = 6, e então qualquer x serve',
        'Para nenhum valor de k',
        'Para qualquer k, com x = 3',
      ],
      d: ['Tire 2x dos dois lados. O que sobra?', 'Sobra k = 6. Se k for 5, algum x resolve?'],
      e: 'Tirando 2x dos dois lados, sobra k = 6. Com k = 6, os dois lados são sempre iguais, com qualquer x. Com outro k, nunca são.',
    },
    {
      i: 3,
      j: 6,
      t: '3',
      kind: 'numeric',
      q: 'Em uma balança, 3 maçãs iguais equilibram 1 pera e mais 60 g. Uma maçã e uma pera juntas pesam 180 g. Quanto pesa uma maçã, em gramas?',
      n: [3, 1, 60, 1, 1, 180],
      o: [],
      d: [
        'Ponha uma maçã a mais nos dois pratos. De um lado ficam 4 maçãs. E do outro?',
        'Do outro lado ficam a pera, a maçã e 60 g: 180 + 60.',
      ],
      e: 'Com uma maçã a mais em cada prato: 4 maçãs = maçã + pera + 60 = 180 + 60 = 240 g. Cada maçã pesa 240 ÷ 4 = 60 g.',
      m: 'Se a maçã pesa {r} g, a pera pesa {180-r} g. As 3 maçãs dão {3*r} g, e a pera com 60 g dá {180-r+60} g.',
    },
    {
      i: 3,
      j: 7,
      t: '3',
      kind: 'choice',
      q: 'Um trem de 200 m atravessa um túnel de 1.000 m. Da entrada da frente até a saída do último vagão passam 60 segundos. Quantos metros ele anda por segundo?',
      o: ['20', '16,7', '60'],
      d: [
        'Quando o último vagão sai, a frente já passou do fim do túnel. Quanto?',
        'A frente andou 1.000 + 200 metros. Divida pelos 60 segundos.',
      ],
      e: 'Até o último vagão sair, o trem anda o túnel e o próprio comprimento: 1.000 + 200 = 1.200 m. 1.200 ÷ 60 = 20 m por segundo.',
    },
    {
      i: 19,
      j: 0,
      t: '19',
      kind: 'lab',
      q: 'O aplicativo A cobra R$ 3 fixos e R$ 2 por viagem. O B cobra R$ 11 por mês, com qualquer número de viagens. Com quantas viagens os dois custam o mesmo?',
      o: [],
      d: [
        'Mude o número de viagens no quadro. Quando os dois preços ficam iguais?',
        'Sem viagem, A custa R$ 8 a menos. Cada viagem gasta R$ 2 dessa diferença.',
      ],
      e: '',
      m: '',
      lab: {
        a: 2,
        b: 3,
        c: 0,
        d: 11,
        e: 2,
        f: 10,
        p: 4,
        q: 6,
        probe: 1,
        added: 0,
        scale: 1,
        domainKind: 'raiz',
      },
      label: 'Quantas viagens?',
    },
    {
      i: 19,
      j: 0,
      t: '19',
      kind: 'lab',
      q: 'O aplicativo A cobra R$ 4 fixos e R$ 3 por viagem. O B cobra R$ 19 por mês, com qualquer número de viagens. Com quantas viagens os dois custam o mesmo?',
      o: [],
      d: [
        'Mude o número de viagens no quadro. Quando os dois preços ficam iguais?',
        'Sem viagem, A custa R$ 15 a menos. Cada viagem gasta R$ 3 dessa diferença.',
      ],
      e: '',
      m: '',
      lab: {
        a: 3,
        b: 4,
        c: 0,
        d: 19,
        e: 2,
        f: 14,
        p: 5,
        q: 7,
        probe: 2,
        added: 0,
        scale: 1,
        domainKind: 'modulo',
      },
      label: 'Quantas viagens?',
      transfer: true,
    },
    {
      i: 20,
      j: 0,
      t: '20',
      kind: 'lab',
      q: 'O aplicativo A cobra R$ 10 fixos e R$ 5 por viagem. O B cobra R$ 22 fixos e R$ 3 por viagem. Com quantas viagens os dois custam o mesmo?',
      o: [],
      d: [
        'Mude o número de viagens no quadro. Quando os dois preços ficam iguais?',
        'Sem viagem, A custa R$ 12 a menos. Em cada viagem, A sobe R$ 2 a mais que B.',
      ],
      e: '',
      m: '',
      lab: {
        a: 5,
        b: 10,
        c: 3,
        d: 22,
        e: 2,
        f: 10,
        p: 4,
        q: 6,
        probe: 1,
        added: 0,
        scale: 1,
        domainKind: 'raiz',
      },
      label: 'Quantas viagens?',
    },
    {
      i: 20,
      j: 0,
      t: '20',
      kind: 'lab',
      q: 'O aplicativo A cobra R$ 7 fixos e R$ 4 por viagem. O B cobra R$ 9 fixos e R$ 4 por viagem. Com quantas viagens os dois custam o mesmo? Se nunca, escreva “nenhuma”.',
      o: [],
      d: [
        'Mude o número de viagens no quadro. Quando os dois preços ficam iguais?',
        'A e B sobem o mesmo a cada viagem. A diferença entre eles muda?',
      ],
      e: '',
      m: '',
      lab: {
        a: 4,
        b: 7,
        c: 4,
        d: 9,
        e: 2,
        f: 14,
        p: 5,
        q: 7,
        probe: 2,
        added: 0,
        scale: 1,
        domainKind: 'modulo',
      },
      label: 'Quantas viagens?',
      transfer: true,
    },
    {
      i: 3,
      j: 8,
      t: '3',
      kind: 'ordering',
      q: 'Ache x e y que servem nas duas igualdades: y = 2x − 1 e 3x + y = 14. Ponha os passos em ordem.',
      o: [],
      d: [
        'A primeira igualdade já diz quanto vale y. Use isso na segunda.',
        'Primeiro ache o x. O y vem no fim.',
      ],
      e: 'x = 3 e y = 5. Confira na segunda igualdade: 3 × 3 + 5 = 14.',
      order: [
        { label: 'Juntar os x e somar 1 aos dois lados: 5x = 15' },
        { label: 'Usar esse x para achar y: 2 × 3 − 1 = 5' },
        { label: 'Pôr 2x − 1 no lugar de y: 3x + 2x − 1 = 14' },
        { label: 'Dividir por 5: x = 3' },
      ],
    },
    {
      i: 3,
      j: 9,
      t: '3',
      kind: 'choice',
      q: 'Um sistema junta duas equações: x + y = 4 e 2x + 2y = 8. Quantos pares de números servem nas duas?',
      n: [2, 8],
      o: [
        'Um só: 2 e 2',
        'Nenhum: 4 é diferente de 8',
        'Só 5 pares',
        'Infinitos: a segunda é o dobro da primeira',
      ],
      d: [
        'Teste x = 1 e y = 3 nas duas igualdades. Depois, x = 2 e y = 2.',
        'Dobre a primeira igualdade: 2x + 2y = 8. O que você percebe?',
      ],
      e: 'A segunda equação é a primeira multiplicada por 2. Todo par que soma 4 serve nas duas, e são infinitos: 1 e 3, 2 e 2, 0 e 4, meio e três e meio…',
    },
    {
      i: 91,
      j: 0,
      t: 'sistemas',
      kind: 'choice',
      q: 'Agora o sistema é x + y = 4 e 2x + 2y = 9. Quantos pares servem nas duas?',
      n: [2, 9],
      o: [
        'Um só: 2 e 2,5',
        'Um só: 1 e 3',
        'Infinitos: as duas são parecidas',
        'Nenhum: a mesma conta daria 8 e 9',
      ],
      d: [
        'Dobre a primeira igualdade. 2x + 2y dá quanto?',
        'Dá 8. A segunda diz que dá 9. As duas podem valer juntas?',
      ],
      e: 'Se x + y = 4, o dobro é 2x + 2y = 8. A segunda equação pede 9. A mesma conta não pode dar 8 e 9: nenhum par serve.',
    },
    {
      i: 8,
      j: 0,
      t: '8',
      kind: 'numeric',
      q: 'Dedé pensou em um número, multiplicou por 2 e somou 3. Deu 17. Em que número ele pensou?',
      n: [2, 3],
      o: [],
      d: [
        'Desfaça de trás para frente. Qual foi a última conta?',
        'Tire 3 de 17. Depois desfaça o vezes 2.',
      ],
      e: 'De trás para frente: 17 − 3 = 14 e 14 ÷ 2 = 7. Confira: 7 × 2 + 3 = 17.',
      m: 'Teste {r}: {r} × 2 + 3 dá {2*r+3}. Precisa dar 17.',
    },
    {
      i: 8,
      j: 1,
      t: '8',
      kind: 'choice',
      q: 'Pense em um número e chame de x. Some 3 e depois multiplique tudo por 2. Que expressão mostra o resultado?',
      n: [2, 3],
      o: ['2x + 3', 'x + 6', '2x + 5', '2x + 6'],
      d: [
        'Teste com x = 5: 5 + 3 = 8, e 8 × 2 = 16. Qual expressão dá 16?',
        'O 2 multiplica o x e multiplica também o 3.',
      ],
      e: 'Primeiro vem x + 3. O vezes 2 vale para os dois: 2 × x e 2 × 3. Fica 2x + 6. Com x = 5: 10 + 6 = 16.',
    },
    {
      i: 8,
      j: 2,
      t: '8',
      kind: 'justification',
      rubric: [
        'Escrevi as contas do meu truque, na ordem.',
        'Expliquei como desfazer cada conta, de trás para frente.',
      ],
      q: 'Crie um truque: multiplique o número pensado por um valor e some outro. Como voltar do resultado ao número pensado? Por qual valor não dá para multiplicar?',
      n: [2, 3],
      o: [],
      d: [
        'Teste o seu truque no quadro com três números. Depois toque em “Inverter”.',
        'Ponha 0 em “Multiplicar”. Todos os números dão o mesmo resultado?',
      ],
      e: 'Um exemplo: multiplicar por 4 e somar 1. Para voltar, tire 1 e divida por 4: com 25, 25 − 1 = 24 e 24 ÷ 4 = 6. Multiplicar por 0 estraga o truque: todo número dá o mesmo resultado, e não dá para voltar.',
      limit: 4000,
      pede: [
        {
          l: 'Valor que estraga o truque',
          v: '0',
          d: 'Ponha valores no quadro, em “Multiplicar”. Com qual deles todos os resultados ficam iguais?',
          e: [
            ['1', 'Multiplicar por 1 não muda nada, e ainda dá para voltar.'],
            ['-1', 'Multiplicar por −1 só troca o sinal. Ainda dá para voltar.'],
          ],
        },
      ],
    },
    {
      i: 59,
      j: 0,
      t: 'equacao',
      kind: 'choice',
      q: 'Que números, multiplicados por eles mesmos, dão 4? Escreva x² = 4 e ache todos os valores de x.',
      n: [4],
      o: ['Só o 2', '2 e −2', '2 e 4', 'Só o 16'],
      d: [
        'O 2 serve: 2 × 2 = 4. Mude o sinal no quadro e olhe o resultado.',
        '(−2) × (−2) também dá um número positivo. Qual?',
      ],
      e: '2 × 2 = 4 e (−2) × (−2) = 4. São dois valores: 2 e −2.',
    },
    {
      i: 60,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Um valor que resolve x² = 9 é o 3. Qual é o outro?',
      n: [9],
      o: [],
      d: [
        'O outro número também dá 9 quando multiplicado por ele mesmo.',
        'Mude o sinal do 3 no quadro. Quanto dá (−3) × (−3)?',
      ],
      e: '3 × 3 = 9 e (−3) × (−3) = 9. O outro valor é −3.',
      m: '{r} × {r} não dá 9. Procure do outro lado do zero, no quadro.',
    },
    {
      i: 61,
      j: 0,
      t: 'equacao',
      kind: 'justification',
      rubric: [
        'Achei os dois valores e conferi os dois.',
        'Disse por que só um serve como medida.',
      ],
      q: 'Que valores de x resolvem x² = 16? Se x for a medida do lado de um quadrado, quais deles servem?',
      n: [16],
      o: [],
      d: [
        '4 × 4 = 16. E do outro lado do zero, há mais um?',
        'O lado de um quadrado pode medir −4?',
      ],
      e: 'x pode ser 4 ou −4, porque os dois ao quadrado dão 16. Se x é a medida de um lado, só o 4 serve: medida não é negativa.',
      limit: 4000,
      pede: [
        {
          l: 'Um valor de x',
          v: '4',
          d: 'Que número, vezes ele mesmo, dá 16?',
          e: [
            ['8', '8 × 8 = 64. Procure um número que, vezes ele mesmo, dá 16.'],
            ['256', '256 é 16². Aqui o quadrado já é 16.'],
          ],
        },
        {
          l: 'Outro valor de x',
          v: '-4',
          d: 'Mude o sinal do primeiro valor no quadro.',
          e: [['8', '8 × 8 = 64. Procure um número que, vezes ele mesmo, dá 16.']],
        },
      ],
      solto: 1,
    },
    {
      i: 58,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Um quadrado tem área de 36 cm². Quanto mede o lado, em cm?',
      n: [36],
      o: [],
      d: ['Que número, vezes ele mesmo, dá 36?', '6 e −6 dão 36. Qual deles pode ser uma medida?'],
      e: '6 × 6 = 36. O −6 também resolve x² = 36, mas um lado não pode medir −6 cm.',
      m: 'Com lado {r}, a área seria {r*r} cm². Precisa ser 36.',
    },
    {
      i: 63,
      j: 0,
      t: 'potencias',
      kind: 'choice',
      q: 'Dedé escreveu √(4 + 25) = 2 + 5 = 7. Que conta mostra que ele se enganou?',
      n: [4, 25, 2, 5, 7],
      o: [
        '2 × 5 = 10, e não 7',
        '√4 não é 2',
        '4 + 25 = 29, que é ímpar',
        '7 × 7 = 49, e 4 + 25 = 29',
      ],
      d: ['Se a raiz fosse 7, então 7 × 7 daria 4 + 25. Dá?', '7 × 7 = 49. E quanto é 4 + 25?'],
      e: 'Se a raiz fosse 7, o número dentro dela seria 7 × 7 = 49. Mas 4 + 25 = 29. A raiz de 29 é perto de 5,4.',
    },
    {
      i: 64,
      j: 0,
      t: 'potencias',
      kind: 'justification',
      rubric: ['Comparei 45 com 81.', 'Achei no desenho os dois retângulos que faltavam.'],
      q: 'Debinha escreveu √(9 + 36) = 3 + 6 = 9. Calcule 9 + 36 e 9 × 9. O que ela esqueceu no desenho?',
      n: [9, 36, 3, 6, 9],
      o: [],
      d: [
        'Quanto dá 9 + 36? E 9 × 9?',
        'O quadrado de lado 9 é maior que os dois quadrados juntos. Que partes faltam?',
      ],
      e: '9 + 36 = 45, mas 9 × 9 = 81. No quadrado de lado 9, além dos quadrados de lado 3 e 6, há dois retângulos de 3 × 6. Eles valem 18 + 18 = 36, que é o que falta de 45 até 81.',
      limit: 4000,
      pede: [
        {
          l: '9 + 36',
          v: '45',
          d: 'Some os dois números de dentro da raiz.',
          e: [['81', '81 é 9 × 9. Aqui a conta é 9 + 36.']],
        },
        {
          l: '9 × 9',
          v: '81',
          d: 'Multiplique 9 por 9.',
          e: [
            ['45', '45 é 9 + 36. Aqui a conta é 9 × 9.'],
            ['18', '18 é 9 + 9. O sinal é de vezes.'],
          ],
        },
      ],
    },
    {
      i: 65,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'Quanto é √(16 + 9)?',
      n: [16, 9, 4, 3, 7],
      o: [],
      d: [
        'Primeiro faça a conta de dentro da raiz.',
        '16 + 9 = 25. Que número, vezes ele mesmo, dá 25?',
      ],
      e: '16 + 9 = 25, e 5 × 5 = 25. A raiz é 5. Repare: 4 + 3 = 7 não serve, porque 7 × 7 = 49.',
      m: 'Confira: {r} × {r} dá {r*r}. Precisa dar 16 + 9 = 25.',
    },
    {
      i: 62,
      j: 0,
      t: 'potencias',
      kind: 'choice',
      q: 'Sem calculadora: √(36 + 16) fica entre quais números?',
      n: [36, 16, 6, 4, 10],
      o: ['Entre 5 e 6', 'Entre 7 e 8', 'Entre 8 e 9', 'É 10, porque 6 + 4 = 10'],
      d: ['Quanto é 36 + 16?', 'É 52. Entre 7 × 7 = 49 e 8 × 8 = 64.'],
      e: '36 + 16 = 52. 7 × 7 = 49 é menor e 8 × 8 = 64 é maior. A raiz fica entre 7 e 8, perto de 7,2.',
    },
    {
      i: 67,
      j: 0,
      t: 'pitagoras',
      kind: 'justification',
      rubric: [
        'Fiz a conta dos quadrados nos três trios.',
        'Disse quais trios têm as duas contas iguais.',
      ],
      q: 'Três trios de medidas: 5, 7 e 9; 6, 8 e 10; 9, 12 e 15. Em quais deles o triângulo tem um ângulo reto? Mostre com contas.',
      o: [],
      d: [
        'Em cada trio, some os quadrados dos dois menores. Compare com o quadrado do maior.',
        'No primeiro: 5² + 7² = 74 e 9² = 81. Não são iguais. Faça os outros dois.',
      ],
      e: '5² + 7² = 74 e 9² = 81: não tem. 6² + 8² = 100 e 10² = 100: tem. 9² + 12² = 225 e 15² = 225: tem. São 2 trios.',
      limit: 4000,
      pede: [
        {
          l: 'Trios com ângulo reto',
          v: '2',
          d: 'Compare as duas contas em cada trio, no quadro.',
          e: [
            ['1', 'Há mais um. Faça a conta com 9, 12 e 15 também.'],
            ['3', 'Confira o trio 5, 7 e 9: 25 + 49 = 74, e 9 × 9 = 81.'],
            ['0', 'Faça a conta com 6, 8 e 10: 36 + 64 e 10 × 10.'],
          ],
        },
      ],
    },
    {
      i: 72,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'Qual é o menor valor que (x − 2)² + 5 pode ter?',
      n: [2, 5],
      o: [],
      d: [
        'Um número ao quadrado pode ser negativo?',
        'O menor valor de (x − 2)² é 0. O que sobra na conta?',
      ],
      e: 'Um quadrado nunca é negativo. O menor valor de (x − 2)² é 0, quando x é 2. Aí sobra 0 + 5 = 5.',
      m: 'Mude o x no quadro. A conta chega a {r}? E passa para baixo disso?',
    },
    {
      i: 73,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'Com que valor de x a conta (x − 3)² + 6 dá o menor resultado?',
      n: [3, 6],
      o: [],
      d: [
        'O resultado é menor quando (x − 3)² é o menor possível.',
        'O menor quadrado é 0. Com que x a conta x − 3 dá 0?',
      ],
      e: '(x − 3)² nunca é negativo. Ele vale 0 quando x é 3, e aí a conta dá 6, o menor resultado.',
      m: 'Com x em {r}, a conta dá {r*r-6*r+15}. Existe um x com resultado menor?',
    },
    {
      i: 74,
      j: 0,
      t: 'funcao',
      kind: 'choice',
      q: 'O resultado de (x − 4)² + 3 nunca é menor que 3. Por quê?',
      n: [4, 3],
      o: [
        'O x nunca é negativo',
        'Um quadrado nunca é negativo',
        'O 4 é maior que o 3',
        'O resultado é sempre 3',
      ],
      d: [
        'Teste valores de x no quadro. Qual é o menor resultado?',
        'Um número vezes ele mesmo pode dar negativo?',
      ],
      e: 'Um quadrado nunca é negativo: ele é 0 ou mais. Somando 3, o total é 3 ou mais. Ele dá exatamente 3 quando x é 4.',
    },
    {
      i: 71,
      j: 0,
      t: 'funcao',
      kind: 'justification',
      rubric: ['Disse que um quadrado nunca é negativo.', 'Disse com que x o quadrado vira 0.'],
      q: 'Qual é o menor valor de (x − 6)² + 4? Com que x ele aparece? Por que não dá para ser menor?',
      n: [6, 4],
      o: [],
      d: [
        'Qual é o menor valor que um quadrado pode ter?',
        'O menor quadrado é 0. Com que x a conta x − 6 dá 0?',
      ],
      e: 'O menor valor é 4, com x = 6. Um quadrado nunca é negativo, e (x − 6)² vale 0 só quando x é 6. Com qualquer outro x, sobra algo a mais que 4.',
      limit: 4000,
      pede: [
        {
          l: 'Menor valor',
          v: '4',
          d: 'Ponha o quadrado em 0. O que sobra na conta?',
          e: [
            ['6', '6 é o valor de x. A pergunta é o resultado da conta.'],
            ['0', '0 é o menor valor do quadrado. Falta somar 4.'],
            ['40', '40 é o valor com x = 0. Teste outros valores de x.'],
          ],
        },
        {
          l: 'Valor de x',
          v: '6',
          d: 'Com que x a conta x − 6 dá 0?',
          e: [
            ['4', '4 é o menor resultado. A pergunta é o x.'],
            ['-6', 'Com x em −6, x − 6 dá −12. Faça x − 6 dar 0.'],
          ],
        },
      ],
    },
    {
      i: 76,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'Para x = 2, a conta x² − 7x + 10 dá 0. Que outro valor de x também dá 0?',
      n: [7, 10],
      o: [],
      d: [
        'Procure dois números que somam 7 e, multiplicados, dão 10.',
        'Um deles é o 2. Qual falta para somar 7?',
      ],
      e: '2 + 5 = 7 e 2 × 5 = 10. Com x = 5: 25 − 35 + 10 = 0.',
      m: 'Com x em {r}, a conta dá {r*r-7*r+10}. Precisa dar 0.',
    },
    {
      i: 77,
      j: 0,
      t: 'polinomio',
      kind: 'choice',
      q: 'Que multiplicação é igual a x² − 9x + 18?',
      n: [9, 18],
      o: ['(x − 2)(x − 9)', '(x + 3)(x + 6)', '(x − 3)(x − 6)', '(x − 1)(x − 18)'],
      d: [
        'Procure dois números que somam 9 e, multiplicados, dão 18.',
        '3 e 6 somam 9, e 3 × 6 = 18. Como ficam os sinais?',
      ],
      e: '3 + 6 = 9 e 3 × 6 = 18. (x − 3)(x − 6) = x² − 6x − 3x + 18 = x² − 9x + 18.',
    },
    {
      i: 78,
      j: 0,
      t: 'polinomio',
      kind: 'justification',
      rubric: [
        'Achei os dois números pela soma e pela multiplicação.',
        'Conferi os dois valores na conta.',
      ],
      q: 'Com quais valores de x a conta x² − 7x + 12 dá 0? Como a soma e a multiplicação deles aparecem na conta?',
      n: [7, 12],
      o: [],
      d: [
        'Procure dois números que somam 7 e, multiplicados, dão 12.',
        'Pares que multiplicados dão 12: 1 e 12, 2 e 6, 3 e 4. Qual soma 7?',
      ],
      e: 'São 3 e 4. 3 + 4 = 7 e 3 × 4 = 12, os números que aparecem na conta. Então x² − 7x + 12 = (x − 3)(x − 4).',
      limit: 4000,
      pede: [
        {
          l: 'Um valor de x',
          v: '3',
          d: 'Dois números somam 7 e, multiplicados, dão 12.',
          e: [
            ['7', '7 é a soma dos dois valores.'],
            ['12', '12 é a multiplicação dos dois valores.'],
            ['2', '2 × 6 = 12, mas 2 + 6 = 8. A soma precisa ser 7.'],
            ['6', '2 × 6 = 12, mas 2 + 6 = 8. A soma precisa ser 7.'],
          ],
        },
        {
          l: 'Outro valor de x',
          v: '4',
          d: 'Quanto falta para somar 7?',
          e: [['7', '7 é a soma dos dois valores.']],
        },
      ],
      solto: 1,
    },
    {
      i: 75,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'As raízes de x² − 10x + 24 são os valores de x que fazem a conta dar 0. São duas. Qual é a maior?',
      n: [10, 24],
      o: [],
      d: [
        'Procure dois números que somam 10 e, multiplicados, dão 24.',
        'Pares que multiplicados dão 24: 2 e 12, 3 e 8, 4 e 6. Qual soma 10?',
      ],
      e: '4 + 6 = 10 e 4 × 6 = 24. As raízes são 4 e 6, e o maior é 6.',
      m: 'Com x em {r}, a conta dá {r*r-10*r+24}. Precisa dar 0.',
    },
    {
      i: 133,
      j: 0,
      t: 'extremos',
      kind: 'justification',
      rubric: ['Listei todos os retângulos com 12 quadradinhos.', 'Comparei o contorno de todos.'],
      q: 'Com 12 quadradinhos, Dedé montou um retângulo de perímetro (contorno) 14. Existe um com perímetro menor? Quantos retângulos diferentes dá para montar com os 12?',
      n: [14],
      o: [],
      d: [
        'Os lados, multiplicados, dão 12. Um deles é 1 por 12. Quais são os outros?',
        'São 1 × 12, 2 × 6 e 3 × 4. Calcule o contorno de cada um.',
      ],
      e: 'Só há 3 retângulos: 1 × 12, com perímetro 26; 2 × 6, com 16; e 3 × 4, com 14. Como foram testados todos, 14 é mesmo o menor.',
      limit: 4000,
      pede: [
        {
          l: 'Retângulos diferentes',
          v: '3',
          d: 'Procure dois números que, multiplicados, dão 12.',
          e: [
            ['6', 'Você contou os deitados e os em pé. 3 × 4 e 4 × 3 são o mesmo retângulo.'],
            ['2', 'Falta um. Os lados podem ser 1 e 12, 2 e 6 ou 3 e 4.'],
            ['12', '12 são os quadradinhos. Quantos retângulos dá para montar com todos eles?'],
          ],
        },
      ],
    },
    {
      i: 14,
      j: 0,
      t: '14',
      kind: 'choice',
      q: 'Dois sócios dividem R$ 350 na razão 2 : 5. Para cada 2 partes de um, o outro recebe 5. Quanto recebe quem fica com 5 partes?',
      n: [350, 2, 5],
      o: ['R$ 100', 'R$ 250', 'R$ 175'],
      d: ['Quantas partes são ao todo?', 'São 7 partes. Quanto vale cada uma: 350 ÷ 7?'],
      e: 'São 2 + 5 = 7 partes. Cada uma vale 350 ÷ 7 = 50. Quem tem 5 partes recebe 5 × 50 = R$ 250.',
    },
    {
      i: 14,
      j: 1,
      t: '14',
      kind: 'numeric',
      q: 'Seis pessoas fazem 300 peças em 5 dias. No mesmo ritmo, quantas peças 9 pessoas fazem em 4 dias?',
      n: [6, 300, 5, 9, 4],
      o: [],
      d: [
        'Quantas peças uma pessoa faz em um dia?',
        '300 ÷ 6 ÷ 5 = 10 peças por pessoa em cada dia. Agora são 9 pessoas e 4 dias.',
      ],
      e: 'Uma pessoa faz 300 ÷ 6 ÷ 5 = 10 peças por dia. 9 pessoas em 4 dias fazem 9 × 4 × 10 = 360.',
      m: '{r} não confere. Ache quantas peças uma pessoa faz em um dia. Depois use 9 pessoas e 4 dias.',
    },
    {
      i: 14,
      j: 2,
      t: '14',
      kind: 'choice',
      q: 'Um suco leva água e polpa na razão 3 : 1. São 3 partes de água para 1 de polpa. Para fazer 2 litros de suco, quantos mL de polpa são?',
      n: [3, 1, 2],
      o: ['1.500 mL', '500 mL', '667 mL'],
      d: [
        'Juntando água e polpa, quantas partes são?',
        'São 4 partes em 2.000 mL. Quanto vale cada uma?',
      ],
      e: 'São 3 + 1 = 4 partes em 2.000 mL: 2.000 ÷ 4 = 500 mL cada. A polpa é 1 parte.',
    },
    {
      i: 14,
      j: 4,
      t: '14',
      kind: 'choice',
      q: 'Três amigos juntaram R$ 200, R$ 300 e R$ 500 para vender camisetas. Ganharam R$ 150 e dividem na proporção do que cada um pôs. Quanto recebe quem pôs R$ 300?',
      o: ['R$ 45', 'R$ 50', 'R$ 30'],
      d: ['Quanto eles juntaram ao todo?', 'Juntaram R$ 1.000. R$ 300 são que parte disso?'],
      e: 'Eles juntaram 200 + 300 + 500 = R$ 1.000. R$ 300 são 3/10 do total: 3/10 de 150 = R$ 45.',
    },
    {
      i: 14,
      j: 5,
      t: '14',
      kind: 'numeric',
      q: 'Um caminhão gasta 20 litros a cada 100 km. Com 45 litros, quantos quilômetros ele anda?',
      o: [],
      d: [
        'Quantos quilômetros ele anda com 1 litro?',
        '100 ÷ 20 = 5 km por litro. E com 45 litros?',
      ],
      e: 'Com 1 litro ele anda 100 ÷ 20 = 5 km. Com 45 litros: 45 × 5 = 225 km.',
      m: 'Para andar {r} km, ele gasta {r/5} litros. São 45.',
    },
    {
      i: 14,
      j: 6,
      t: '14',
      kind: 'choice',
      q: 'Oito máquinas iguais fazem 960 peças em 6 dias. Em quantos dias 12 dessas máquinas fazem 1.440 peças?',
      n: [8, 960, 6, 12, 1440],
      o: ['9 dias', '6 dias', '4 dias'],
      d: [
        'Quantas peças uma máquina faz em um dia?',
        '960 ÷ 8 ÷ 6 = 20. Quantas peças 12 máquinas fazem por dia?',
      ],
      e: 'Uma máquina faz 960 ÷ 8 ÷ 6 = 20 peças por dia. 12 máquinas fazem 240 por dia. 1.440 ÷ 240 = 6 dias.',
    },
    {
      i: 14,
      j: 7,
      t: '14',
      kind: 'choice',
      q: 'Uma mistura de metais leva cobre e estanho na razão 9 : 1. São 9 partes de cobre para 1 de estanho. Em 2,5 kg dela, quantos gramas são de estanho?',
      n: [9, 1, 2, 5],
      o: ['278 g', '2.250 g', '250 g'],
      d: [
        'Juntando os dois metais, quantas partes são?',
        'São 10 partes em 2.500 g. O estanho é 1 delas.',
      ],
      e: 'São 9 + 1 = 10 partes em 2.500 g: 250 g cada. O estanho é 1 parte: 250 g.',
    },
    {
      i: 14,
      j: 8,
      t: '14',
      kind: 'ordering',
      q: '3 máquinas iguais fazem 120 peças em 4 horas. Quantas peças 5 máquinas fazem em 6 horas? Ponha os passos em ordem.',
      o: [],
      d: [
        'Comece achando quanto faz uma máquina só.',
        'Primeiro divida até chegar a 1 máquina e 1 hora. Depois multiplique.',
      ],
      e: 'Uma máquina faz 10 peças por hora. 5 máquinas em 6 horas fazem 10 × 5 × 6 = 300 peças.',
      order: [
        { label: 'Multiplicar por 5 máquinas: 50 peças por hora' },
        { label: 'Repartir essas 40 pelas 4 horas: 10 peças por hora' },
        { label: 'Multiplicar essas 50 por 6 horas: 300 peças' },
        { label: 'Repartir 120 entre as 3 máquinas: 40 peças cada uma' },
      ],
    },
    {
      i: 14,
      j: 9,
      t: '14',
      kind: 'justification',
      rubric: [
        'Disse o que acontece nos dois casos da pergunta.',
        'Dei um exemplo em que nem dobra nem cai pela metade.',
      ],
      q: 'Os litros de gasolina dobram: e o preço? A velocidade dobra: e o tempo da viagem? Dê um exemplo em que não acontece nem uma coisa nem outra.',
      o: [],
      d: [
        'O dobro de litros custa quanto? E com o dobro da velocidade, a viagem demora mais ou menos?',
        'Pense na idade e na altura de uma pessoa. Quem dobra de idade dobra de altura?',
      ],
      e: 'Com o dobro de litros, o preço também dobra: é proporção direta. Com o dobro da velocidade, o tempo cai pela metade: é proporção inversa. Com idade e altura não acontece nenhum dos dois: uma pessoa de 30 anos não tem o dobro da altura que tinha aos 15.',
      limit: 800,
      pede: [
        {
          l: 'Litros dobram: o preço',
          v: 'Dobra',
          d: 'Se 1 litro custa R$ 6, quanto custam 2?',
          e: [],
          o: ['Dobra', 'Cai à metade'],
        },
        {
          l: 'Velocidade dobra: o tempo',
          v: 'Cai à metade',
          d: 'Indo mais rápido, a mesma viagem demora mais ou menos?',
          e: [],
          o: ['Dobra', 'Cai à metade'],
        },
      ],
    },
    {
      i: 11,
      j: 0,
      t: '11',
      kind: 'numeric',
      q: 'Uma receita para 4 pessoas leva 200 g de farinha. Quantos gramas de farinha são para 6 pessoas?',
      n: [4, 200, 2, 30],
      o: [],
      d: ['Quantos gramas são para 1 pessoa?', '200 ÷ 4 = 50 g para cada pessoa. E para 6?'],
      e: '200 ÷ 4 = 50 g por pessoa. Para 6 pessoas: 6 × 50 = 300 g.',
      m: '{r} g não confere. São 50 g para cada pessoa. Quantas pessoas são agora?',
    },
    {
      i: 11,
      j: 1,
      t: '11',
      kind: 'choice',
      q: 'Uma receita para 4 pessoas leva 200 g de farinha, 2 ovos e fica 30 minutos no forno. Para 8 pessoas, em duas fôrmas, o que não dobra?',
      n: [4, 200, 2, 30, 8],
      o: ['A farinha', 'Os ovos', 'O tempo de forno', 'Tudo dobra'],
      d: [
        'Para 8 pessoas, você põe quanta farinha? E quantos ovos?',
        'As duas fôrmas entram no forno ao mesmo tempo. Quanto tempo elas ficam?',
      ],
      e: 'Farinha e ovos acompanham o número de pessoas: 400 g e 4 ovos. As duas fôrmas assam juntas, e o tempo continua perto de 30 minutos.',
    },
    {
      i: 11,
      j: 2,
      t: '11',
      kind: 'justification',
      rubric: [
        'Disse por que duas fôrmas iguais não dobram o tempo.',
        'Disse o que muda com a massa mais alta.',
      ],
      q: 'Uma fôrma de bolo assa em 30 minutos. Você põe duas fôrmas iguais juntas no forno. O tempo dobra? E se toda a massa for em uma fôrma só, mais alta?',
      n: [4, 200, 2, 30, 8],
      o: [],
      d: [
        'Cada fôrma continua com a mesma massa e a mesma altura?',
        'O calor precisa chegar ao meio da massa. Em uma massa mais alta, isso demora mais ou menos?',
      ],
      e: 'Com duas fôrmas iguais, o tempo não dobra: cada uma tem a mesma altura de massa, e as duas assam juntas, em perto de 30 minutos. Em uma fôrma só, a massa fica mais alta. O calor demora mais para chegar ao meio.',
      limit: 4000,
      pede: [
        {
          l: 'Com duas fôrmas iguais, o tempo dobra?',
          v: 'Não',
          d: 'As duas assam ao mesmo tempo, com a mesma altura de massa.',
          e: [],
          o: ['Sim', 'Não'],
        },
      ],
    },
    {
      i: 119,
      j: 0,
      t: 'porcentagem',
      kind: 'justification',
      rubric: [
        'Calculei o desconto sobre R$ 120.',
        'Disse por que o desconto foi maior que o aumento.',
      ],
      q: 'Um tênis custa R$ 100. O preço sobe 20% e, depois, tem 20% de desconto. Quanto ele custa no fim? Por que não volta a R$ 100?',
      n: [100, 20],
      o: [],
      d: [
        'Depois do aumento, o tênis custa R$ 120. O desconto é sobre qual preço?',
        '20% de 120 são 24. Tire 24 de 120.',
      ],
      e: 'Com o aumento, o preço vai a R$ 120. O desconto é 20% de 120, que são R$ 24: 120 − 24 = R$ 96. O aumento foi de R$ 20 e o desconto foi de R$ 24.',
      limit: 4000,
      pede: [
        {
          l: 'Preço final, em reais',
          v: '96',
          d: 'O desconto de 20% é sobre os R$ 120.',
          e: [
            ['100', 'Aumento e desconto não se anulam. 20% de 120 não é R$ 20.'],
            ['120', '120 é o preço depois do aumento. Falta o desconto.'],
            ['80', '80 é com o desconto sobre R$ 100. O preço já tinha subido.'],
            ['24', '24 é o desconto. Tire de 120.'],
          ],
        },
      ],
    },
    {
      i: 46,
      j: 0,
      t: '46',
      kind: 'lab',
      q: 'Você precisa de 1.600 g de fruta limpa. Uma parte de cada pacote se perde na limpeza, e o frete é pago uma vez só. Que oferta sai mais barata?',
      o: ['Oferta A', 'Oferta B', 'Mesmo custo'],
      d: [
        'Aumente os pacotes no quadro até cada oferta chegar a 1.600 g.',
        'Compare os totais das duas ofertas quando as duas já têm fruta suficiente.',
      ],
      e: '',
      m: 'Ajuste os pacotes no quadro até as duas ofertas terem fruta suficiente. Depois compare os totais.',
      x: [
        [
          'Oferta A',
          'Para chegar a 1.600 g, são 3 pacotes de A. Com o frete, o total é R$ 40. Quanto dá com a oferta B?',
        ],
        [
          'Mesmo custo',
          'Os totais são diferentes. Compare 3 pacotes de A com 2 de B, sem esquecer o frete.',
        ],
      ],
      lab: {
        kind: 'shop',
        offerA: { priceCents: 1200, amount: 750, freightCents: 400, lossPercent: 10 },
        offerB: { priceCents: 1500, amount: 1000, freightCents: 800, lossPercent: 20 },
        needed: 1600,
        packsA: 1,
        packsB: 1,
        purchases: 3,
      },
      label: 'Qual sai mais barata?',
    },
    {
      i: 46,
      j: 0,
      t: '46',
      kind: 'lab',
      q: 'Você precisa de 2.200 g de fruta limpa. Uma parte de cada pacote se perde na limpeza, e o frete é pago uma vez só. Que oferta sai mais barata?',
      o: ['Oferta A', 'Oferta B', 'Mesmo custo'],
      d: [
        'Aumente os pacotes no quadro até cada oferta chegar a 2.200 g.',
        'Compare os totais das duas ofertas quando as duas já têm fruta suficiente.',
      ],
      e: '',
      m: 'Ajuste os pacotes no quadro até as duas ofertas terem fruta suficiente. Depois compare os totais.',
      x: [
        [
          'Oferta A',
          'Para chegar a 2.200 g, são 4 pacotes de A. Com o frete, o total é R$ 64. Quanto dá com a oferta B?',
        ],
        [
          'Mesmo custo',
          'Os totais são diferentes. Compare 4 pacotes de A com 3 de B, sem esquecer o frete.',
        ],
      ],
      lab: {
        kind: 'shop',
        offerA: { priceCents: 1500, amount: 750, freightCents: 400, lossPercent: 10 },
        offerB: { priceCents: 1600, amount: 1000, freightCents: 800, lossPercent: 20 },
        needed: 2200,
        packsA: 1,
        packsB: 1,
        purchases: 4,
      },
      label: 'Qual sai mais barata?',
      transfer: true,
    },
    {
      i: 10,
      j: 0,
      t: '10',
      kind: 'numeric',
      q: 'Um anúncio diz: “25% de desconto! Economize R$ 30.” Qual era o preço antes do desconto, em reais?',
      n: [25, 30],
      o: [],
      d: [
        '25% é um quarto do preço. Quanto vale um quarto?',
        'R$ 30 são um quarto do preço. Quantos quartos tem o preço inteiro?',
      ],
      e: '25% é um quarto do preço. Se um quarto vale R$ 30, o preço inteiro é 4 × 30 = R$ 120.',
      m: '25% de {r} são {r/4}. Precisa dar 30.',
    },
    {
      i: 10,
      j: 1,
      t: '10',
      kind: 'justification',
      rubric: [
        'Calculei quantas pessoas aprovaram em cada anúncio.',
        'Usei a quantidade de pessoas ouvidas para escolher.',
      ],
      q: 'Um anúncio diz “90% aprovam!”, depois de ouvir 10 pessoas. Outro diz “80% aprovam!”, depois de ouvir 1.000. Quantas aprovaram em cada um? Em qual você confia mais?',
      n: [10],
      o: [],
      d: [
        'Quanto é 90% de 10? E 80% de 1.000?',
        'Se uma pessoa mudar de ideia, qual dos dois números muda mais?',
      ],
      e: 'No primeiro, 9 de 10 pessoas aprovaram. No segundo, 800 de 1.000. O segundo mostra mais: com 10 pessoas, uma só que mude de ideia leva 90% para 80%.',
      limit: 4000,
      pede: [
        {
          l: 'Aprovaram no primeiro',
          v: '9',
          d: '90% de 10 pessoas.',
          e: [['90', '90 é a porcentagem. Foram ouvidas só 10 pessoas.']],
        },
        {
          l: 'Aprovaram no segundo',
          v: '800',
          d: '80% de 1.000 pessoas.',
          e: [['80', '80 é a porcentagem. Foram ouvidas 1.000 pessoas.']],
        },
      ],
    },
    {
      i: 10,
      j: 2,
      t: '10',
      kind: 'justification',
      rubric: [
        'Comparei os 40 g a mais com os 200 g de antes.',
        'Escrevi de que quantidade é a porcentagem.',
      ],
      q: 'Um pacote tinha 200 g e agora tem 240 g. O anúncio diz “50% a mais!”. De quantos por cento foi o aumento? Como você escreveria o anúncio sem enganar ninguém?',
      n: [200, 240],
      o: [],
      d: [
        'Quantos gramas entraram a mais?',
        'São 40 g a mais. Quanto é 10% de 200? E quantas vezes isso cabe em 40?',
      ],
      e: 'Entraram 240 − 200 = 40 g. 10% de 200 são 20 g, então 40 g são 20%. Um anúncio certo: “Agora com 240 g: 20% a mais que o pacote de 200 g.”',
      limit: 4000,
      pede: [
        {
          l: 'Aumento, em %',
          v: '20',
          d: 'Compare os gramas a mais com os 200 g de antes.',
          e: [
            ['40', '40 são os gramas a mais. Quantos por cento de 200 g eles são?'],
            ['50', '50% de 200 g seriam 100 g a mais. Entraram só 40 g.'],
            ['17', 'Você comparou com os 240 g. O aumento é sobre os 200 g de antes.'],
          ],
        },
      ],
    },
    {
      i: 2,
      j: 0,
      t: '2',
      kind: 'choice',
      q: 'Os pontos (1, 2), (3, 6) e (5, 10) estão na mesma reta?',
      o: [
        'Sim, porque todos têm y maior que x',
        'Não, porque as coordenadas são todas diferentes',
        'Sim: x sobe 2 e y sobe 4 a cada passo',
      ],
      d: [
        'Do primeiro para o segundo, quanto anda para a direita? E para cima?',
        'Compare com o segundo trecho: de (3, 6) até (5, 10).',
      ],
      e: 'Em cada trecho, x anda 2 e y sobe 4. O passo é o mesmo, então os três pontos estão na mesma reta.',
    },
    {
      i: 2,
      j: 1,
      t: '2',
      kind: 'numeric',
      q: 'Um triângulo tem vértices em (0, 0), (6, 0) e (6, 8). Qual é o perímetro (o contorno) dele?',
      o: [],
      d: [
        'Dois lados seguem a malha: um mede 6 e o outro mede 8. Falta o lado inclinado.',
        'O lado inclinado fecha um ângulo reto: 6 × 6 + 8 × 8 = 100. Que número, vezes ele mesmo, dá 100?',
      ],
      e: 'O lado inclinado mede 10, porque 36 + 64 = 100 e 10 × 10 = 100. O contorno é 6 + 8 + 10 = 24.',
      m: '{r} não confere. Some os três lados: 6, 8 e o lado inclinado.',
    },
    {
      i: 2,
      j: 2,
      t: '2',
      kind: 'choice',
      q: 'Um lado de um quadrado vai do ponto (1, 1) até o ponto (4, 5). Qual é a área do quadrado?',
      o: ['12', '16', '25'],
      d: [
        'De (1, 1) até (4, 5), quanto anda para a direita? E para cima?',
        'São 3 para a direita e 4 para cima. O lado inclinado sai de 3 × 3 + 4 × 4.',
      ],
      e: 'São 3 para a direita e 4 para cima: 9 + 16 = 25. O lado mede 5, e a área é 5 × 5 = 25.',
    },
    {
      i: 2,
      j: 3,
      t: '2',
      kind: 'numeric',
      q: 'O ponto (5, 8) é o ponto médio de dois pontos: fica bem no meio deles. Um deles é (2, 3). Quanto dá a soma dos dois números do outro ponto?',
      o: [],
      d: [
        'De (2, 3) até o meio, quanto anda para a direita? E para cima?',
        'São 3 para a direita e 5 para cima. Repita o mesmo passo a partir de (5, 8).',
      ],
      e: 'De (2, 3) até (5, 8) são 3 para a direita e 5 para cima. Repetindo, chega em (8, 13): 8 + 13 = 21.',
      m: '{r} não confere. Ache primeiro o outro ponto: repita, depois do meio, o passo que vai de (2, 3) até o meio.',
    },
    {
      i: 2,
      j: 4,
      t: '2',
      kind: 'choice',
      q: 'Um triângulo tem vértices em (1, 1), (4, 1) e (1, 5). Ele é refletido no eixo x e, depois, no eixo y. Onde fica o vértice (4, 1)?',
      o: ['(−4, −1)', '(4, −1)', '(−4, 1)'],
      d: [
        'Na reflexão no eixo x, o ponto troca de cima para baixo. Qual número muda de sinal?',
        'Depois da primeira, o ponto é (4, −1). Agora troque a direita pela esquerda.',
      ],
      e: 'No eixo x, (4, 1) vira (4, −1). No eixo y, (4, −1) vira (−4, −1). Os dois números trocam de sinal.',
    },
    {
      i: 2,
      j: 5,
      t: '2',
      kind: 'numeric',
      q: 'Um losango tem vértices em (0, 3), (4, 0), (0, −3) e (−4, 0). Qual é a sua área?',
      o: [],
      d: [
        'As diagonais seguem os eixos. Quanto mede cada uma?',
        'As diagonais medem 8 e 6. O losango ocupa a metade do retângulo de 8 por 6.',
      ],
      e: 'As diagonais medem 8 e 6. O retângulo em volta tem área 8 × 6 = 48, e o losango ocupa a metade: 24.',
      m: '{r} não confere. Meça as duas diagonais no desenho e pense no retângulo em volta.',
    },
    {
      i: 2,
      j: 6,
      t: '2',
      kind: 'choice',
      q: 'Qual destes pontos está mais perto de (0, 0)?',
      n: [],
      o: ['(0, 6)', '(5, 5)', '(3, 4)'],
      d: [
        'O ponto (0, 6) está a 6 do começo. E os outros?',
        'Para (3, 4), faça 3 × 3 + 4 × 4 e ache a raiz.',
      ],
      e: '(3, 4) está a 5, porque 9 + 16 = 25. (0, 6) está a 6. (5, 5) está a pouco mais de 7, porque 25 + 25 = 50.',
    },
    {
      i: 2,
      j: 7,
      t: '2',
      kind: 'choice',
      q: 'Os pontos (0, 1), (2, 5) e (k, 9) estão na mesma reta. Quanto vale k?',
      o: ['6', '4', '3'],
      d: [
        'De (0, 1) até (2, 5), x anda 2. E y, quanto sobe?',
        'De (2, 5) até (k, 9), y sobe mais 4. Quanto x precisa andar?',
      ],
      e: 'Quando y sobe 4, x anda 2. De 5 até 9, y sobe 4 de novo, então x vai de 2 para 4.',
    },
    {
      i: 2,
      j: 8,
      t: '2',
      kind: 'ordering',
      q: 'A (1, 2), B (4, 6) e C (8, 3) são os vértices de um triângulo. Ele tem um ângulo reto? Ponha os passos em ordem.',
      o: [],
      d: [
        'Comece pelo que se lê direto nos pontos: quanto cada lado anda para a direita e para cima.',
        'A comparação com o maior lado vem no fim.',
      ],
      e: 'Os quadrados dos lados são 25, 25 e 50. Como 25 + 25 = 50, o ângulo reto fica em B.',
      order: [
        { label: 'Comparar com AC, que também dá 50: o ângulo reto fica em B' },
        { label: 'Achar, em cada lado, as diferenças em x e em y' },
        { label: 'Somar os dois resultados menores: 25 + 25 = 50' },
        { label: 'Somar os quadrados dessas diferenças: AB dá 25, BC dá 25 e AC dá 50' },
      ],
    },
    {
      i: 900,
      j: 9,
      t: '2',
      kind: 'choice',
      q: 'A fica em (0, 0) e B fica em (8, 0). Onde estão todos os pontos à mesma distância de A e de B?',
      vis: { t: 'locus', kind: 'mediatriz' },
      o: ['Só no ponto (4, 0)', 'Na reta x = 4', 'Na reta y = 4', 'Num círculo em volta de A'],
      d: [
        'Leve P até as duas distâncias ficarem iguais. Ache mais de um lugar.',
        '(4, 0) serve. E (4, 3)? E (4, 5)?',
      ],
      e: 'Todo ponto com x = 4 está à mesma distância dos dois. Essa reta se chama mediatriz de AB: passa no meio e forma um canto reto.',
    },
    {
      i: 69,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'Os pontos A (0, 0), B (4, 0) e C (4, 3) formam um triângulo. O ponto médio M fica bem no meio de AC. Qual é a distância de M até B?',
      o: [],
      d: [
        'O meio de AC é (2; 1,5). Leve o marcador até lá.',
        'De M até B, anda 2 para a direita e 1,5 para baixo. Faça 2 × 2 + 1,5 × 1,5.',
      ],
      e: 'M é (2; 1,5). Até B são 2 para a direita e 1,5 para baixo: 4 + 2,25 = 6,25, e 2,5 × 2,5 = 6,25. M fica a 2,5 dos três vértices.',
      m: '{r} não confere. Leve o marcador até o meio de AC e olhe as distâncias no quadro.',
    },
    {
      i: 7,
      j: 0,
      t: '7',
      kind: 'choice',
      q: 'No mapa, o ponto B fica em (3, 4). O tesouro está 4 casas à direita de B e 3 casas abaixo. Em que ponto ele está?',
      n: [],
      o: ['(7, 7)', '(6, 0)', '(7, 1)', '(1, 7)'],
      d: [
        'Andar para a direita muda qual número: o primeiro ou o segundo?',
        'À direita: 3 + 4. Para baixo, o segundo número diminui 3.',
      ],
      e: 'O primeiro número vai de 3 para 7. O segundo vai de 4 para 1. O tesouro está em (7, 1).',
    },
    {
      i: 7,
      j: 1,
      t: '7',
      kind: 'numeric',
      q: 'No mapa, o ponto A fica em (1, 1). O tesouro está em (4, 5). Qual é a distância de A até o tesouro, em linha reta?',
      n: [],
      o: [],
      d: [
        'De A até o tesouro, quantas casas para a direita? E para cima?',
        'São 3 para a direita e 4 para cima. Faça 3 × 3 + 4 × 4 e ache a raiz.',
      ],
      e: 'São 3 casas para a direita e 4 para cima: 9 + 16 = 25. A distância é 5, porque 5 × 5 = 25.',
      m: '{r} não confere. A linha reta corta a malha na diagonal. Faça 3 × 3 + 4 × 4 e ache a raiz.',
    },
    {
      i: 7,
      j: 2,
      t: '7',
      kind: 'justification',
      rubric: [
        'Mostrei dois pontos que ficam a 5 de A.',
        'Escrevi uma pista que deixa um ponto só.',
      ],
      q: 'A fica em (1, 1). Uma pista diz: “O tesouro está a 5 casas de A, em linha reta.” Essa pista leva a um ponto só? Que outra pista você daria?',
      n: [],
      o: [],
      d: [
        'Teste (6, 1) e (1, 6). A distância até A é 5 nos dois?',
        'Uma pista que diga a direção resolve. Exemplo: “3 casas à direita de A”.',
      ],
      e: 'Não leva. (6, 1), (1, 6), (4, 5) e (5, 4) estão todos a 5 de A. Juntando “o tesouro está 3 casas à direita e acima de A”, sobra só (4, 5).',
      limit: 4000,
      pede: [
        {
          l: 'A pista leva a um ponto só?',
          v: 'Não',
          d: 'Teste (6, 1) e (1, 6) no mapa.',
          e: [],
          o: ['Sim', 'Não'],
        },
      ],
    },
    {
      i: 14,
      j: 3,
      t: '14',
      kind: 'numeric',
      q: 'Um mapa tem escala 1 : 2.500.000. Cada centímetro dele vale 2.500.000 cm de verdade. Duas cidades estão a 8 cm uma da outra no mapa. Qual é a distância real, em km?',
      n: [1, 2500000, 8],
      o: [],
      d: [
        'Quantos centímetros são de verdade? Faça 8 × 2.500.000.',
        'São 20.000.000 cm. Cada km tem 100.000 cm.',
      ],
      e: '8 × 2.500.000 = 20.000.000 cm. Cada km tem 100.000 cm: 20.000.000 ÷ 100.000 = 200 km.',
      m: '{r} km não confere. Cada centímetro do mapa vale 25 km. São 8 centímetros.',
    },
    {
      i: 16,
      j: 2,
      t: '16',
      kind: 'choice',
      q: 'Um modelo de avião tem escala 1 : 40. Ele é 40 vezes menor que o avião de verdade. De uma ponta da asa à outra, o modelo mede 75 cm. Quanto mede o avião?',
      n: [1, 40, 75],
      o: ['3 m', '300 m', '30 m'],
      d: ['Quanto dá 75 × 40, em centímetros?', 'São 3.000 cm. Cada metro tem 100 cm.'],
      e: '75 × 40 = 3.000 cm. 3.000 ÷ 100 = 30 m.',
    },
    {
      i: 16,
      j: 4,
      t: '16',
      kind: 'choice',
      q: 'Em uma foto, uma pessoa de 1,7 m aparece com 3,4 cm. Ao lado dela, à mesma distância da câmera, um prédio aparece com 30 cm. Qual é a altura do prédio?',
      o: ['51 m', '15 m', '1,5 m'],
      d: [
        'Quantos metros vale 1 cm da foto? Compare 1,7 m com 3,4 cm.',
        'Cada centímetro da foto vale 0,5 m. O prédio tem 30 cm na foto.',
      ],
      e: '1,7 ÷ 3,4 = 0,5: cada centímetro da foto vale 0,5 m. O prédio mede 30 × 0,5 = 15 m.',
    },
    {
      i: 16,
      j: 5,
      t: '16',
      kind: 'numeric',
      q: 'Um retângulo de 12 cm por 18 cm foi reduzido sem mudar a forma. A largura de 12 cm passou a 8 cm. Quanto mede agora o comprimento, em cm?',
      n: [12, 18, 8],
      o: [],
      d: [
        'De 12 para 8, a largura ficou com que parte do que era?',
        '8 é 2/3 de 12. Quanto é 2/3 de 18?',
      ],
      e: '8 é 2/3 de 12. O comprimento também fica com 2/3: 18 ÷ 3 × 2 = 12 cm.',
      m: '{r} cm não confere. No retângulo antigo, o comprimento é 1,5 vez a largura. E no novo?',
    },
    {
      i: 15,
      j: 2,
      t: '15',
      kind: 'numeric',
      q: 'Uma rampa sobe 2 m a cada 5 m que avança no chão. Uma pessoa já avançou 7,5 m no chão. A que altura ela está, em metros?',
      o: [],
      d: [
        'Quantas vezes 5 m cabem em 7,5 m?',
        'Cabem 1 vez e meia. A altura também é 1 vez e meia os 2 m.',
      ],
      e: '7,5 é 1,5 vez 5. A altura é 1,5 × 2 = 3 m.',
      m: '{r} m não confere. A cada 5 m no chão ela sobe 2 m. Em 7,5 m, sobe 2 m e mais a metade disso.',
    },
    {
      i: 15,
      j: 4,
      t: '15',
      kind: 'numeric',
      q: 'Um espelho está no chão, a 3 m dos pés de Júlio e a 30 m de um prédio. Júlio vê nele o topo do prédio. Os olhos dele estão a 1,6 m do chão. Qual é a altura do prédio, em metros?',
      n: [3, 1, 6, 30],
      o: [],
      d: [
        'Os dois triângulos têm a mesma forma. A base de Júlio mede 3 m. E a do prédio?',
        '30 m é quantas vezes 3 m? A altura cresce o mesmo tanto.',
      ],
      e: '30 é 10 vezes 3. Os triângulos têm a mesma forma, então a altura também é 10 vezes maior: 10 × 1,6 = 16 m.',
      m: '{r} m não confere. A base do prédio é 10 vezes a de Júlio. E a altura?',
    },
    {
      i: 15,
      j: 6,
      t: '15',
      kind: 'numeric',
      q: 'Uma pessoa de 1,8 m está a 4 m de um poste. A lâmpada do poste faz a sombra dela medir 2 m. Qual é a altura do poste, em metros?',
      o: [],
      d: [
        'O triângulo grande vai do poste até a ponta da sombra. Quanto mede essa base?',
        'A base grande mede 4 + 2 = 6 m. Ela é quantas vezes a sombra de 2 m?',
      ],
      e: 'A base do triângulo grande é 4 + 2 = 6 m, 3 vezes a sombra. A altura também é 3 vezes: 3 × 1,8 = 5,4 m.',
      m: '{r} m não confere. O triângulo grande vai do poste até a ponta da sombra. Quantas vezes ele é maior que o da pessoa?',
    },
    {
      i: 16,
      j: 9,
      t: '16',
      kind: 'justification',
      rubric: [
        'Comparei as duas sombras com a conta de vezes.',
        'Disse o que muda com a hora do dia.',
      ],
      q: 'Debinha mede 1,6 m e faz sombra de 2 m. No mesmo momento, uma árvore faz sombra de 10 m. Qual é a altura da árvore? Por que as sombras precisam ser medidas no mesmo momento?',
      n: [],
      o: [],
      d: [
        'A sombra da árvore é quantas vezes a de Debinha?',
        'Pense na sua sombra de manhã cedo e ao meio-dia. Ela tem o mesmo tamanho?',
      ],
      e: 'A sombra da árvore é 5 vezes a de Debinha: 5 × 1,6 = 8 m. No mesmo momento, o sol bate com a mesma inclinação, e os triângulos têm a mesma forma. Em outra hora, a sombra muda e a conta não vale.',
      limit: 800,
      pede: [
        {
          l: 'Altura da árvore',
          v: '8',
          d: '10 m é quantas vezes 2 m? A altura cresce o mesmo tanto.',
          e: [
            ['9.6', 'Você somou 8 m. Nos triângulos de mesma forma, a conta é de vezes.'],
            ['12.5', 'Você inverteu a conta. A altura é menor que a sombra, como a de Debinha.'],
            ['16', 'Você fez 10 × 1,6. A sombra de Debinha mede 2 m, e não 1 m.'],
            ['5', '5 é quantas vezes a sombra cresce. Falta multiplicar por 1,6.'],
          ],
        },
      ],
    },
    {
      i: 12,
      j: 0,
      t: '12',
      kind: 'choice',
      q: 'Debinha mede 1,6 m e faz sombra de 2 m. No mesmo momento, uma árvore faz sombra de 8 m. Que conta dá a altura da árvore?',
      n: [],
      o: ['1,6 + 6', '8 × 1,6', '4 × 1,6', '8 ÷ 1,6'],
      d: [
        'A sombra da árvore é quantas vezes a de Debinha?',
        '8 m é 4 vezes 2 m. O que acontece com a altura?',
      ],
      e: '8 é 4 vezes 2. As sombras são do mesmo momento, então a altura também é 4 vezes maior: 4 × 1,6 = 6,4 m.',
    },
    {
      i: 12,
      j: 1,
      t: '12',
      kind: 'numeric',
      q: 'Uma vara de 1,5 m faz sombra de 2 m. No mesmo momento, um poste faz sombra de 10 m. Qual é a altura do poste, em metros?',
      n: [],
      o: [],
      d: [
        'A sombra do poste é quantas vezes a da vara?',
        '10 m é 5 vezes 2 m. Faça o mesmo com a altura da vara.',
      ],
      e: '10 é 5 vezes 2. A altura também é 5 vezes maior: 5 × 1,5 = 7,5 m.',
      m: '{r} m não confere. A sombra cresceu 5 vezes. E a altura?',
    },
    {
      i: 12,
      j: 2,
      t: '12',
      kind: 'justification',
      rubric: [
        'Disse quantas vezes a árvore é maior que Debinha.',
        'Mostrei que as duas horas dão a mesma altura.',
      ],
      q: 'Às 10 horas, Debinha, de 1,6 m, faz sombra de 2 m, e a árvore faz sombra de 8 m. Às 15 horas, a sombra de Debinha mede 3 m. Quanto mede a da árvore? A altura da árvore mudou?',
      n: [],
      o: [],
      d: [
        'Com as medidas das 10 horas, a árvore é quantas vezes a altura de Debinha?',
        'A árvore é 4 vezes Debinha. A sombra dela é 4 vezes a de Debinha, em qualquer hora.',
      ],
      e: 'Às 10 horas, 8 é 4 vezes 2: a árvore mede 4 × 1,6 = 6,4 m. Às 15 horas, a sombra dela é 4 × 3 = 12 m. A altura é a mesma: só o sol mudou de lugar.',
      limit: 4000,
      pede: [
        {
          l: 'Altura da árvore',
          v: '6.4',
          d: 'Às 10 horas: 8 m é quantas vezes 2 m?',
          e: [
            ['7.6', 'Você somou 6 m. A conta é de vezes.'],
            ['4', '4 é quantas vezes a sombra é maior. Falta multiplicar por 1,6.'],
          ],
        },
        {
          l: 'Sombra às 15 horas',
          v: '12',
          d: 'A árvore é 4 vezes Debinha. A sombra também.',
          e: [
            ['8', '8 m era às 10 horas. A sombra de Debinha mudou, e a da árvore também.'],
            ['9', 'Você somou 1 m. A sombra da árvore é 4 vezes a de Debinha.'],
          ],
        },
      ],
    },
    {
      i: 15,
      j: 0,
      t: '15',
      kind: 'numeric',
      q: 'No triângulo ABC, uma reta paralela a BC corta AB em D e AC em E. AD mede 4, DB mede 6 e AE mede 6. Quanto mede EC?',
      o: [],
      d: [
        'De AD para DB, 4 passa para 6. É quantas vezes mais?',
        '6 é 1,5 vez 4. No outro lado, EC também é 1,5 vez AE.',
      ],
      e: '6 ÷ 4 = 1,5. A paralela mantém essa comparação no outro lado: EC = 1,5 × 6 = 9.',
      m: '{r} não confere. De AD para DB, multiplicou por 1,5. De AE para EC é o mesmo.',
    },
    {
      i: 15,
      j: 1,
      t: '15',
      kind: 'choice',
      q: 'Três retas paralelas cortam outras duas retas. Em uma delas, os pedaços medem 3 cm e 5 cm. Na outra, o primeiro pedaço mede 6 cm. Quanto mede o segundo?',
      o: ['12 cm', '8 cm', '10 cm'],
      d: [
        'O primeiro pedaço passou de 3 para 6. Multiplicou por quanto?',
        'Multiplicou por 2. Faça o mesmo com o pedaço de 5 cm.',
      ],
      e: 'De 3 para 6 multiplica por 2. O segundo pedaço também: 5 × 2 = 10 cm. Isso é o teorema de Tales.',
    },
    {
      i: 15,
      j: 3,
      t: '15',
      kind: 'choice',
      q: 'No triângulo ABC, DE é paralelo a BC, com D em AB e E em AC. AD mede 3, AB mede 9 e BC mede 12. Quanto mede DE?',
      o: ['6', '8', '4'],
      d: ['AD é que parte de AB?', '3 é um terço de 9. DE é a mesma parte de BC.'],
      e: 'AD é 1/3 de AB. O triângulo menor tem todos os lados com 1/3 do maior: 12 ÷ 3 = 4.',
    },
    {
      i: 15,
      j: 5,
      t: '15',
      kind: 'choice',
      q: 'Em um triângulo, um segmento liga o meio de dois lados. Como ele é, comparado com o terceiro lado?',
      o: [
        'Perpendicular e mede a metade dele',
        'Paralelo e mede a metade dele',
        'Paralelo e mede o mesmo que ele',
      ],
      d: [
        'Toque em 1/2 no quadro. O segmento DE fica inclinado ou acompanha BC?',
        'O triângulo de cima tem a metade de cada lado. E o DE?',
      ],
      e: 'O triângulo de cima tem a mesma forma do grande, com a metade do tamanho. Por isso DE é paralelo a BC e mede a metade.',
    },
    {
      i: 900,
      j: 7,
      t: '15',
      kind: 'choice',
      q: 'Duas ruas saem da mesma esquina e formam um ângulo de 70°. Onde estão os pontos à mesma distância das duas ruas?',
      vis: { t: 'locus', kind: 'bissetriz', names: ['a rua azul', 'a rua rosa'] },
      o: [
        'Só na esquina',
        'Numa linha paralela a uma das ruas',
        'Na linha que divide o ângulo em dois de 35°',
      ],
      d: [
        'Leve P até as duas distâncias ficarem iguais. Ache mais de um lugar.',
        'Os pontos formam uma linha que sai da esquina. Em que ângulo?',
      ],
      e: 'Eles ficam na bissetriz, a linha que corta o ângulo ao meio: 35° de cada lado.',
    },
    {
      i: 15,
      j: 8,
      t: '15',
      kind: 'ordering',
      q: 'Dois triângulos têm a mesma forma, e falta uma medida em um deles. Como achar essa medida? Ponha os passos em ordem.',
      o: [],
      d: [
        'Antes de fazer contas, é preciso saber que a forma é a mesma. O que mostra isso?',
        'Só dá para comparar os lados depois de saber quais formam par.',
      ],
      e: 'Primeiro os ângulos mostram que a forma é a mesma. Depois vêm os pares de lados, a conta e a conferência no desenho.',
      order: [
        { label: 'Emparelhar os lados correspondentes dos dois triângulos' },
        { label: 'Escrever a proporção entre lados correspondentes' },
        { label: 'Resolver a proporção e conferir se a medida cabe na figura' },
        { label: 'Identificar os ângulos iguais que garantem a semelhança' },
      ],
    },
    {
      i: 66,
      j: 0,
      t: 'angulos',
      kind: 'justification',
      rubric: [
        'Usei a soma dos três ângulos de dentro.',
        'Disse que o ângulo de dentro e o de fora em C somam 180°.',
      ],
      q: 'Em um triângulo, os ângulos em A e B medem 50° e 60°. O lado BC continua para fora depois de C. Quanto mede o ângulo externo, o de fora? Por que ele é sempre A + B?',
      n: [],
      o: [],
      d: [
        'Os três ângulos de dentro somam 180°. Quanto mede o de dentro em C?',
        'O de dentro mede 70°. Com o de fora, ele forma meia-volta: 180°.',
      ],
      e: 'O ângulo de dentro em C mede 180 − 50 − 60 = 70°. O de fora completa 180°: 180 − 70 = 110°, que é 50 + 60. Isso vale sempre: os dois casos completam o mesmo ângulo C até 180°.',
      limit: 4000,
      pede: [
        {
          l: 'Ângulo de fora em C, em graus',
          v: '110',
          d: 'Ache primeiro o ângulo de dentro em C.',
          e: [
            ['70', '70° é o ângulo de dentro em C. A pergunta é o de fora.'],
            ['180', '180° é a soma do ângulo de dentro com o de fora.'],
            ['250', 'Você fez 360 − 110. O de dentro e o de fora somam 180°.'],
          ],
        },
      ],
    },
    {
      i: 16,
      j: 1,
      t: '16',
      kind: 'numeric',
      q: 'Um triângulo retângulo tem catetos de 6 e 8 e hipotenusa de 10. Qual é a altura dele quando a hipotenusa fica no chão?',
      o: [],
      d: [
        'Calcule a área com os lados do ângulo reto: 6 × 8 ÷ 2.',
        'A área é 24. Com o lado 10 no chão, 10 × altura ÷ 2 também dá 24.',
      ],
      e: 'A área é 6 × 8 ÷ 2 = 24. Com a hipotenusa de 10 no chão, 10 × altura = 48. A altura é 48 ÷ 10 = 4,8.',
      m: 'Com altura {r}, a área seria 10 × {r} ÷ 2 = {5*r}. Ela precisa ser 24.',
    },
    {
      i: 15,
      j: 9,
      t: '15',
      kind: 'justification',
      rubric: [
        'Disse por que os quadrados têm sempre a mesma forma.',
        'Dei dois retângulos com formas diferentes.',
      ],
      q: 'Dois quadrados de tamanhos diferentes têm sempre a mesma forma? E dois retângulos? Mostre com um exemplo.',
      o: [],
      d: [
        'Compare um retângulo de 2 por 3 com outro de 2 por 5. Um é cópia ampliada do outro?',
        'No quadrado, os quatro lados são iguais. Ao ampliar, todos crescem o mesmo tanto.',
      ],
      e: 'Quadrados, sim: os quatro lados são iguais, e todos crescem o mesmo tanto. Retângulos, nem sempre: 2 por 3 e 2 por 5 têm ângulos retos, mas um lado ficou igual e o outro cresceu.',
      limit: 800,
      pede: [
        {
          l: 'Dois quadrados',
          v: 'Sempre',
          d: 'Os quatro lados do quadrado são iguais. Ao ampliar, algum cresce mais?',
          e: [],
          o: ['Sempre', 'Nem sempre'],
        },
        {
          l: 'Dois retângulos',
          v: 'Nem sempre',
          d: 'Compare 2 por 3 com 2 por 5.',
          e: [],
          o: ['Sempre', 'Nem sempre'],
        },
      ],
    },
    {
      i: 18,
      j: 0,
      t: '18',
      kind: 'lab',
      rubric: ['Disse por quanto a base foi multiplicada.', 'Usei o mesmo número na altura.'],
      q: 'Um retângulo de 3 por 2 foi ampliado sem mudar a forma. O novo é semelhante a ele. A base passou de 3 para 6. Quanto mede a altura nova?',
      o: [],
      d: [
        'De 3 para 6, a base foi multiplicada por quanto?',
        'A base foi multiplicada por 2. Faça o mesmo com a altura 2.',
      ],
      e: 'A base foi multiplicada por 2: 3 × 2 = 6. Para manter a forma, a altura também: 2 × 2 = 4.',
      m: '',
      lab: {
        x: 2,
        y: 1,
        tx: 2,
        ty: -1,
        turns: 1,
        axis: 'vertical',
        secondReflection: false,
        figure: 'quadrado',
        axisAngle: 45,
        scale: 2,
        sideA: 3,
        sideB: 2,
        near: 2,
        far: 4,
      },
      label: 'Qual é a sua resposta?',
      open: true,
      pede: [
        {
          l: 'Altura nova',
          v: '4',
          d: 'De 3 para 6, a base foi multiplicada por 2.',
          e: [
            [
              '5',
              'Você somou 3, como na base. Para manter a forma, os dois lados são multiplicados pelo mesmo número.',
            ],
            ['2', '2 é a altura antiga. Se só a base cresce, a forma muda.'],
          ],
        },
      ],
      so: 1,
    },
    {
      i: 18,
      j: 0,
      t: '18',
      kind: 'lab',
      rubric: ['Disse por quanto a base foi multiplicada.', 'Usei o mesmo número na altura.'],
      q: 'Agora o retângulo de 3 por 2 foi ampliado até a base medir 9. A forma é a mesma. Quanto mede a altura nova?',
      o: [],
      d: [
        'De 3 para 9, a base foi multiplicada por quanto?',
        'A base foi multiplicada por 3. Faça o mesmo com a altura 2.',
      ],
      e: 'A base foi multiplicada por 3: 3 × 3 = 9. Para manter a forma, a altura também: 2 × 3 = 6.',
      m: '',
      lab: {
        x: 3,
        y: 2,
        tx: 2,
        ty: -1,
        turns: 2,
        axis: 'vertical',
        secondReflection: false,
        figure: 'retangulo',
        axisAngle: 45,
        scale: 3,
        sideA: 3,
        sideB: 2,
        near: 2,
        far: 5,
      },
      label: 'Qual é a sua resposta?',
      transfer: true,
      open: true,
      pede: [
        {
          l: 'Altura nova',
          v: '6',
          d: 'De 3 para 9, a base foi multiplicada por 3.',
          e: [
            [
              '8',
              'Você somou 6, como na base. Para manter a forma, os dois lados são multiplicados pelo mesmo número.',
            ],
            ['2', '2 é a altura antiga. Se só a base cresce, a forma muda.'],
          ],
        },
      ],
      so: 1,
    },
    {
      i: 16,
      j: 0,
      t: '16',
      kind: 'choice',
      q: 'O que basta para ter certeza de que dois triângulos têm a mesma forma?',
      o: [
        'Dois ângulos de um sejam iguais a dois ângulos do outro',
        'Os dois tenham a mesma área',
        'Um lado de um seja proporcional a um lado do outro',
      ],
      d: [
        'Se dois ângulos são iguais, o que acontece com o terceiro?',
        'Os três ângulos somam 180°. Com dois iguais, o terceiro também fica igual.',
      ],
      e: 'Se dois ângulos são iguais, o terceiro também é, porque os três somam 180°. Com os três ângulos iguais, a forma é a mesma.',
    },
    {
      i: 16,
      j: 7,
      t: '16',
      kind: 'choice',
      q: 'Um triângulo tem lados 5, 12 e 13. Outro tem lados 10, 24 e 26. Qual é a razão entre a área do menor e a do maior?',
      o: ['1 : 4', '1 : 2', '1 : 8'],
      d: [
        'Os lados foram multiplicados por quanto?',
        'Os lados dobraram. A base dobra e a altura também. E a área?',
      ],
      e: 'Os lados dobraram: a base e a altura também. A área fica 2 × 2 = 4 vezes maior. Confira: 5 × 12 ÷ 2 = 30 e 10 × 24 ÷ 2 = 120.',
    },
    {
      i: 16,
      j: 8,
      t: '16',
      kind: 'ordering',
      q: 'No triângulo ABC, DE é paralelo a BC. AD mede 4, AB mede 10 e DE mede 6. Quanto mede BC? Ponha os passos em ordem.',
      o: [],
      d: [
        'Comece pelo que a paralela garante nos ângulos.',
        'A conta com 4, 10 e 6 só vem depois de saber que a forma é a mesma.',
      ],
      e: 'Os triângulos têm a mesma forma. De 4 para 10 multiplica por 2,5, e 6 × 2,5 = 15.',
      order: [
        { label: 'Comparar os lados desses triângulos: 4 está para 10 como 6 está para BC' },
        { label: 'Ver que a paralela repete os ângulos de B e de C' },
        { label: 'Resolver: BC = 6 × 10 ÷ 4 = 15' },
        { label: 'Com esses ângulos iguais, ADE e ABC são semelhantes' },
      ],
    },
    {
      i: 900,
      j: 0,
      t: 'poligonos',
      kind: 'justification',
      rubric: [
        'Disse que a diagonal é lado dos dois triângulos.',
        'Usei os lados paralelos para comparar os ângulos.',
      ],
      q: 'A diagonal separa o paralelogramo em dois triângulos. Eles são iguais? Se um canto mede 70°, quanto mede o canto vizinho? Explique.',
      vis: { t: 'halves', ang: 70 },
      o: [],
      d: [
        'Gire o triângulo rosa meia-volta. Ele cobre o outro?',
        'Os lados de cima e de baixo são paralelos. Quanto somam dois cantos vizinhos?',
      ],
      e: 'São iguais: a diagonal é dos dois triângulos, e as paralelas fazem com ela os mesmos ângulos. Dois cantos vizinhos somam 180°: 180 − 70 = 110°.',
      limit: 4000,
      pede: [
        {
          l: 'Os dois triângulos são iguais?',
          v: 'Sim',
          d: 'Gire o triângulo rosa 180° no quadro.',
          e: [],
          o: ['Sim', 'Não'],
        },
        {
          l: 'Canto vizinho, em graus',
          v: '110',
          d: 'Dois cantos vizinhos somam 180°.',
          e: [
            ['70', '70° é o canto da frente, na diagonal. O vizinho é maior.'],
            ['20', 'Dois cantos vizinhos somam 180°, e não 90°.'],
            ['290', 'Dois cantos vizinhos somam 180°, e não 360°.'],
          ],
        },
      ],
    },
    {
      i: 900,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Uma praça tem a forma de um anel. O raio de fora mede 5 m, e o de dentro, 3 m. A área do anel é quantas vezes π?',
      vis: { t: 'ring', R: 5, r: 3, unit: ' m' },
      o: [],
      d: ['Qual é a área do círculo de fora? E a do furo?', 'O de fora tem 25π e o furo, 9π.'],
      e: '5 × 5 = 25 e 3 × 3 = 9. O anel tem 25π − 9π = 16π.',
      m: 'Faça raio vezes raio em cada círculo e tire o furo.',
    },
    {
      i: 120,
      j: 0,
      t: 'proporcao',
      kind: 'justification',
      rubric: ['Calculei a área antes e depois.', 'Disse por que a área cresce 4 vezes.'],
      q: 'Um retângulo de 4 por 3 foi ampliado, e todos os lados dobraram. Dedé diz que a área também dobrou. Calcule a área nova. Dedé está certo?',
      n: [],
      o: [],
      d: [
        'Quanto medem os lados do retângulo novo?',
        'O novo tem 8 por 6. Quantos retângulos de 4 por 3 cabem nele?',
      ],
      e: 'A área era 4 × 3 = 12 e passou a 8 × 6 = 48. Ela ficou 4 vezes maior, e não 2. A largura dobra e a altura também: 2 × 2 = 4.',
      limit: 4000,
      pede: [
        {
          l: 'Área nova',
          v: '48',
          d: 'Os lados novos medem 8 e 6.',
          e: [
            ['24', '24 é o dobro de 12. Multiplique os lados novos: 8 × 6.'],
            ['12', '12 é a área antiga.'],
          ],
        },
        {
          l: 'Quantas vezes maior',
          v: '4',
          d: 'Compare 48 com 12.',
          e: [
            ['2', '2 é quantas vezes os lados cresceram. Compare as áreas: 48 e 12.'],
            ['36', '36 é a diferença entre as áreas. Quantas vezes 12 cabe em 48?'],
          ],
        },
      ],
    },
    {
      i: 70,
      j: 0,
      t: 'semelhanca',
      kind: 'justification',
      rubric: [
        'Disse que a base e a altura caem à metade.',
        'Juntei as duas metades para chegar a 1/4.',
      ],
      q: 'Um triângulo tem área de 20 cm². Um segmento liga o meio de dois lados e separa um triângulo menor. Qual é a área dele? Por quê?',
      n: [],
      o: [],
      d: [
        'Toque em 1/2 no quadro. Os lados do triângulo de cima medem que parte dos lados do grande?',
        'A base é a metade e a altura também. Metade da metade é quanto?',
      ],
      e: 'O triângulo menor tem metade da base e metade da altura: a área é 1/2 × 1/2 = 1/4 da área grande. 20 ÷ 4 = 5 cm².',
      limit: 4000,
      pede: [
        {
          l: 'Área do triângulo menor, em cm²',
          v: '5',
          d: 'A base e a altura caem à metade. Que parte da área sobra?',
          e: [
            ['10', '10 é a metade de 20. A base e a altura caem à metade: são duas metades.'],
            ['80', 'Você multiplicou por 4. O triângulo menor tem área menor.'],
          ],
        },
      ],
    },
    {
      i: 16,
      j: 3,
      t: '16',
      kind: 'numeric',
      q: 'Dois triângulos têm a mesma forma. As áreas são 20 cm² e 45 cm². Um lado do menor mede 4 cm. Quanto mede o mesmo lado no maior, em cm?',
      o: [],
      d: [
        'De 20 para 45, a área foi multiplicada por quanto?',
        '45 ÷ 20 = 2,25. Que número, vezes ele mesmo, dá 2,25?',
      ],
      e: '45 ÷ 20 = 2,25, e 1,5 × 1,5 = 2,25. Cada lado foi multiplicado por 1,5: 4 × 1,5 = 6 cm.',
      m: 'Com o lado {r}, ele cresceu {r/4} vezes. Multiplique esse número por ele mesmo: precisa dar 2,25.',
    },
    {
      i: 68,
      j: 0,
      t: 'circulo',
      kind: 'justification',
      rubric: [
        'Mostrei que o contorno usa o raio uma vez.',
        'Mostrei que a área usa o raio duas vezes.',
      ],
      q: 'O raio de um círculo passa de 3 cm para 6 cm. A circunferência (o contorno) fica quantas vezes maior? E a área? Por que os dois números são diferentes?',
      n: [],
      o: [],
      d: [
        'O contorno é 2 × π × raio. Com raio 3, ele é 6π. E com raio 6?',
        'O contorno usa o raio uma vez. A área usa o raio vezes o raio.',
      ],
      e: 'O contorno é 2 × π × raio: ele dobra. A área é π × raio × raio: 2 × 2 = 4 vezes maior. O contorno mede uma linha, e a área mede uma superfície.',
      limit: 4000,
      pede: [
        {
          l: 'Vezes no contorno',
          v: '2',
          d: 'O contorno usa o raio uma vez só. De 3 para 6, o raio…',
          e: [['4', '4 é o aumento da área. O contorno usa o raio uma vez só.']],
        },
        {
          l: 'Vezes na área',
          v: '4',
          d: 'A área usa raio × raio. Compare 6 × 6 com 3 × 3.',
          e: [
            ['2', 'O raio dobra, e ele entra duas vezes na conta da área.'],
            ['9', '9 é 3 × 3. Compare 6 × 6 com 3 × 3.'],
          ],
        },
      ],
    },
    {
      i: 16,
      j: 6,
      t: '16',
      kind: 'choice',
      q: 'Um cone é cortado na metade da altura, com o corte paralelo à base. O corte é um círculo. Quanto mede o raio dele, comparado com o da base?',
      o: ['Igual', 'Um quarto', 'A metade'],
      d: [
        'Toque em 1/2 no quadro. Quanto mede o segmento DE, comparado com BC?',
        'O cone de cima tem a mesma forma do grande, com metade da altura.',
      ],
      e: 'O cone de cima tem a mesma forma do grande, com metade da altura. Todas as medidas caem à metade, e o raio também.',
    },
    {
      i: 90,
      j: 0,
      t: 'espacial',
      kind: 'justification',
      rubric: ['Disse quantas vezes a base cresce.', 'Juntei a mudança da base com a da altura.'],
      q: 'Um cilindro tem o raio dobrado e a altura reduzida à metade. O volume fica quantas vezes o de antes? Por que ele não fica igual?',
      o: [],
      d: [
        'A base usa raio × raio. Com o raio dobrado, a base fica quantas vezes maior?',
        'Com o raio dobrado, a base fica 4 vezes maior. Depois, a altura cai à metade.',
      ],
      e: 'Com o raio dobrado, a base fica 2 × 2 = 4 vezes maior. A altura cai à metade: 4 × 1/2 = 2. O volume dobra, porque o raio entra duas vezes na conta e a altura entra uma.',
      limit: 4000,
      pede: [
        {
          l: 'O volume fica multiplicado por',
          v: '2',
          d: 'A base fica 4 vezes maior, e a altura cai à metade.',
          e: [
            ['1', 'Dobrar o raio e cortar a altura não se anulam. A base usa raio × raio.'],
            ['4', '4 é o aumento da base. Falta a altura, que caiu à metade.'],
            ['8', 'A altura caiu à metade. Ela não dobrou.'],
          ],
        },
      ],
    },
    {
      i: 47,
      j: 0,
      t: '47',
      kind: 'lab',
      q: 'Um cilindro tem raio de 3 cm. Um corte paralelo à base forma um círculo. A área dele é __ π cm². Que número vai no espaço?',
      o: [],
      d: [
        'O cilindro tem a mesma largura em toda a altura. Quanto mede o raio do corte?',
        'A área do círculo é π × raio × raio. Com raio 3, quanto dá 3 × 3?',
      ],
      e: '',
      m: '{r} não confere. A área é π × raio × raio. Escreva só o número que fica antes do π.',
      x: [
        ['3', '3 é o raio. A área usa raio × raio.'],
        ['6', 'Você fez 3 + 3. A área usa raio × raio: 3 × 3.'],
        ['18', '18 é 3 × 6, com a altura do cilindro. A área do corte só usa o raio.'],
        ['54', '54 é o volume, com a altura. A área do corte só usa o raio.'],
        ['2.25', 'Você cortou o raio à metade. No cilindro, o raio é o mesmo em toda a altura.'],
      ],
      lab: {
        shape: 'cilindro',
        width: 3,
        depth: 4,
        height: 6,
        radius: 3,
        cut: 50,
        packing: 2,
        stacks: [1, 1, 0, 2, 1, 0, 0, 0, 0],
        view: 'frente',
        rotation: 0,
        unfolded: false,
        normalX: 1,
        normalY: 1,
        normalZ: 1,
        spaceX: 1,
        spaceY: 1,
        spaceZ: 1,
      },
      label: 'Número antes do π',
    },
    {
      i: 47,
      j: 0,
      t: '47',
      kind: 'lab',
      q: 'Um cone tem raio de 3 cm na base. O corte é paralelo à base e fica na metade da altura. A área do corte é __ π cm². Que número vai no espaço?',
      o: [],
      d: [
        'Na metade da altura, quanto mede o raio do corte?',
        'O raio cai à metade: 1,5 cm. Quanto dá 1,5 × 1,5?',
      ],
      e: '',
      m: '{r} não confere. Ache o raio do corte e faça raio × raio.',
      x: [
        ['9', '9 é a área da base, com raio 3. Na metade da altura, o raio é menor.'],
        [
          '4.5',
          'Você cortou a área da base à metade. Quem cai à metade é o raio, e ele entra duas vezes na conta.',
        ],
        ['1.5', '1,5 é o raio do corte. A área usa raio × raio.'],
        ['3', '3 é o raio da base. No meio da altura, o raio é menor.'],
      ],
      lab: {
        shape: 'cone',
        width: 4,
        depth: 4,
        height: 6,
        radius: 3,
        cut: 50,
        packing: 2,
        stacks: [1, 2, 1, 2, 3, 0, 1, 0, 0],
        view: 'frente',
        rotation: 0,
        unfolded: false,
        normalX: 1,
        normalY: 1,
        normalZ: 1,
        spaceX: 1,
        spaceY: 1,
        spaceZ: 1,
      },
      label: 'Número antes do π',
      transfer: true,
    },
    {
      i: 900,
      j: 0,
      t: 'cubos',
      kind: 'justification',
      rubric: ['Disse em qual deles o raio muda.', 'Usei raio vezes raio para achar a fração.'],
      q: 'Um corte paralelo à base sobe por um cilindro e por um cone de mesma base. O que acontece com a área do corte em cada um? Por quê?',
      vis: { t: 'slice', r: 4 },
      o: [],
      d: [
        'Suba o corte no quadro. O raio muda em qual deles?',
        'No cone, na metade da altura, o raio é a metade. A área usa raio vezes raio.',
      ],
      e: 'No cilindro o raio não muda: a área fica igual. No cone o raio diminui. Na metade da altura ele é 1/2 do raio da base, e a área é 1/2 × 1/2 = 1/4.',
      limit: 4000,
      pede: [
        {
          l: 'No cilindro, quando o corte sobe, a área',
          v: 'fica igual',
          d: 'Olhe o raio do círculo verde enquanto o corte sobe.',
          e: [],
          o: ['aumenta', 'fica igual', 'diminui'],
        },
        {
          l: 'No cone, na metade da altura: que fração da área da base?',
          v: '1/4',
          d: 'O raio é a metade. Faça 1/2 × 1/2.',
          e: [
            ['1/2', '1/2 é o raio. A área usa raio vezes raio.'],
            ['2/4', '2/4 é a metade. A área usa raio vezes raio.'],
            ['1/8', '1/8 seria do volume: três medidas. A área usa duas.'],
          ],
        },
      ],
    },
    {
      i: 900,
      j: 0,
      t: 'oficina-pecas',
      kind: 'numeric',
      q: 'Uma construção tem 4 lugares, em 2 filas de 2. De frente, as alturas são 2 e 1. De lado, também 2 e 1. Qual é o maior número de cubos?',
      vis: { t: 'views', front: [2, 1], side: [2, 1] },
      o: [],
      d: [
        'Cada pilha precisa caber na vista de frente e na de lado.',
        'Só um lugar pode ter 2 cubos. E os outros três?',
      ],
      e: 'Só o lugar que tem 2 nas duas vistas pode ter 2 cubos. Os outros três têm 1 cada: 2 + 1 + 1 + 1 = 5.',
      m: '{r} não bate. Encha cada lugar até o limite da vista mais baixa.',
    },
    {
      i: 137,
      j: 1,
      t: 'oficina-pecas',
      kind: 'pieces',
      q: 'Encaixe as seis peças no espaço marcado. Use todas, sem deixar buraco e sem pôr uma em cima da outra.',
      o: [],
      d: [
        'Comece pelos cantos. Que peça de 4 cubos cabe em um deles?',
        'Não coube? Gire ou tombe a peça antes de trocar.',
      ],
      e: 'Há mais de um jeito de encaixar. Vale qualquer um que use as seis peças e encha o espaço todo.',
    },
    {
      i: 137,
      j: 2,
      t: 'oficina-pecas',
      kind: 'justification',
      rubric: [
        'Disse o que fica escondido na vista de frente.',
        'Dei outro par de construções com a mesma vista de frente.',
      ],
      q: 'Uma construção tem 2 cubos lado a lado. Outra tem mais uma fila igual atrás. De frente, parecem iguais? Que vista mostra a diferença? Dê outro exemplo.',
      n: [],
      o: [],
      d: [
        'De frente, dá para ver a fila de trás?',
        'Olhe as duas de cima. Quantos cubos aparecem em cada uma?',
      ],
      e: 'De frente, as duas mostram 2 cubos lado a lado: a fila de trás fica escondida. De cima, uma mostra 2 cubos e a outra mostra 4.',
      limit: 4000,
      pede: [
        {
          l: 'De frente, parecem iguais?',
          v: 'Sim',
          d: 'A fila de trás fica escondida pela da frente.',
          e: [],
          o: ['Sim', 'Não'],
        },
        {
          l: 'Que vista mostra a diferença?',
          v: 'De cima',
          d: 'De qual lado dá para contar as duas filas?',
          e: [],
          o: ['De cima', 'De frente'],
        },
      ],
    },
    {
      i: 900,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'Um terreno quadrado ganhou 5 m em um lado e perdeu 2 m no outro. A área nova é de 60 m². Quanto media cada lado do quadrado, em metros?',
      vis: {
        t: 'test',
        cap: 'Procure o lado do quadrado',
        l: 'Lado',
        min: 2,
        max: 12,
        start: 2,
        rows: [['({v} + 5) × ({v} − 2)', 'v*v+3*v-10', 60]],
      },
      keys: ['−'],
      o: [],
      d: [
        'Chame o lado do quadrado de x. Como ficam os dois lados novos?',
        'Os lados novos são x + 5 e x − 2. Procure dois números com diferença 7 que, multiplicados, dão 60.',
      ],
      e: 'Com lado x, os lados novos são x + 5 e x − 2. Com x = 7: 12 × 5 = 60. O −10 também resolve a conta, mas nenhuma medida é negativa.',
      m: 'Com lado {r}, os lados novos seriam {r+5} e {r-2}. Multiplique os dois: precisa dar 60.',
    },
    {
      i: 900,
      j: 0,
      t: 'extremos',
      kind: 'justification',
      rubric: ['Escrevi a área usando só o x.', 'Disse por que a área não passa desse valor.'],
      q: 'Um canteiro retangular usa um muro como um dos lados. Os outros três lados gastam 24 m de cerca. Qual é a maior área possível? Por que não dá para passar dela?',
      vis: { t: 'yard', fence: 24 },
      o: [],
      d: [
        'Os dois lados que saem do muro têm a mesma medida, x. Quanta cerca sobra para o lado da frente?',
        'O lado da frente mede 24 − 2x. Teste x perto de 6.',
      ],
      e: 'Os lados da cerca medem x, x e 24 − 2x. A área é 24x − 2x² = 72 − 2 × (x − 6)². Um quadrado nunca é negativo, então a área nunca passa de 72 m². Ela chega lá com x = 6.',
      limit: 4000,
      pede: [
        {
          l: 'Lado que sai do muro, em metros',
          v: '6',
          d: 'Mude o lado no quadro e olhe a área.',
          e: [
            ['8', 'Com 8, os três lados ficam iguais: 8 × 8 = 64. Há uma área maior.'],
            ['12', 'Com 12, não sobra cerca para o lado da frente.'],
            ['4', '4 × 16 = 64. Há uma área maior.'],
            ['5', '5 × 14 = 70. Falta pouco.'],
            ['7', '7 × 10 = 70. Falta pouco.'],
          ],
        },
        {
          l: 'Maior área, em m²',
          v: '72',
          d: 'Multiplique os dois lados do melhor canteiro.',
          e: [
            ['64', '64 é de 8 por 8 ou de 4 por 16. Há uma área maior.'],
            ['36', '36 é de 6 por 6. O muro poupa um lado, e a frente pode ser maior.'],
            ['70', '70 é de 5 por 14 ou de 7 por 10. Teste entre 5 e 7.'],
            ['24', '24 é o tamanho da cerca. Multiplique os lados.'],
          ],
        },
      ],
    },
    {
      i: 900,
      j: 0,
      t: 'porcentagem',
      kind: 'numeric',
      q: 'Na compra de dois livros de mesmo preço, o segundo sai pela metade. No total, de quantos por cento é o desconto?',
      vis: {
        t: 'test',
        cap: 'Mude o preço de cada livro',
        l: 'Preço',
        min: 20,
        max: 200,
        start: 20,
        d: 20,
        leap: 100,
        rows: [
          ['Sem a oferta: {v} + {v}', '2*v'],
          ['Com a oferta: {v} + {v} ÷ 2', 'v+v/2'],
        ],
      },
      o: [],
      d: [
        'Escolha um preço, como R$ 100 cada livro. Quanto custam os dois sem a oferta?',
        'Sem a oferta são R$ 200. Com ela, R$ 150. A economia de R$ 50 é que parte dos R$ 200?',
      ],
      e: 'Com livros de R$ 100, os dois custam R$ 200 sem a oferta e 100 + 50 = R$ 150 com ela. A economia é de 50 em 200, que é 1/4, ou 25%.',
      m: 'Com {r}% de desconto em R$ 200, a economia seria de R$ {2*r}. Na oferta, são R$ 50.',
    },
    {
      i: 900,
      j: 0,
      t: 'porcentagem',
      kind: 'choice',
      q: 'Cada camiseta custa R$ 50. A loja A dá 30% de desconto. Na loja B, você leva 4 e paga 3. Você quer 4 camisetas. Onde sai mais barato?',
      vis: {
        t: 'test',
        cap: 'Mude quantas camisetas você leva',
        l: 'Camisetas',
        min: 1,
        max: 8,
        start: 1,
        rows: [
          ['Loja A, em reais', '35*v'],
          ['Loja B, em reais', '37.5*v+v%4*12.5'],
        ],
      },
      o: ['Na B, por R$ 150', 'Na A, por R$ 140', 'Dá o mesmo nas duas', 'Na A, por R$ 170'],
      d: [
        'Quanto custam as 4 camisetas sem desconto nenhum?',
        'São R$ 200. Na A, tire 30%. Na B, pague só 3 camisetas.',
      ],
      e: 'Na A, 30% de 200 são R$ 60, e você paga 200 − 60 = R$ 140. Na B, você paga 3 × 50 = R$ 150. A loja A sai R$ 10 mais barata.',
    },
    {
      i: 900,
      j: 0,
      t: 'porcentagem',
      kind: 'numeric',
      q: 'Um boleto de R$ 200 atrasou 3 meses. A multa é de 2%, cobrada uma vez só. Os juros são de 1% por mês, sempre sobre os R$ 200. Quanto se paga, em reais?',
      vis: {
        t: 'test',
        cap: 'Quanto vale cada porcentagem?',
        l: 'Porcentagem',
        max: 10,
        start: 0,
        rows: [['{v}% de 200', '2*v']],
      },
      o: [],
      d: ['Quanto é 1% de 200? E 2%?', 'A multa entra uma vez. Os juros entram três vezes.'],
      e: '1% de 200 são R$ 2. A multa é de R$ 4, e os juros são 3 × 2 = R$ 6. No total, 200 + 4 + 6 = R$ 210.',
      m: '{r} não bate. Some o boleto, a multa e três meses de juros.',
    },
    {
      i: 900,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'Uma loja anuncia “até 70% de desconto”. São 50 produtos de mesmo preço: 2 têm 70% de desconto, e os outros têm 10%. Qual é a média dos descontos, em porcentagem?',
      vis: { t: 'chart', names: ['com 70%', 'com 10%'], vals: [2, 48] },
      keys: [',', '/'],
      o: [],
      d: [
        'Quantos produtos têm só 10%?',
        'Some os 50 descontos: 2 vezes 70 e 48 vezes 10. O que falta fazer?',
      ],
      e: 'São 48 produtos com 10%. A soma dos descontos é 2 × 70 + 48 × 10 = 620. Dividindo pelos 50 produtos, 620 ÷ 50 = 12,4%.',
      m: 'Com média {r}, os 50 descontos somariam {50*r}. Some os descontos de verdade.',
    },
    {
      i: 900,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: 'Uma loja imprime cartões por R$ 2 cada. Acima de 50 cartões, todos saem por R$ 1,50. Júlio precisa de 48 cartões. Qual é o menor preço que ele pode pagar, em reais?',
      vis: {
        t: 'test',
        cap: 'O preço de baixo só vale acima de 50',
        l: 'Cartões',
        min: 40,
        max: 60,
        start: 48,
        rows: [
          ['{v} cartões a R$ 2', '2*v'],
          ['{v} cartões a R$ 1,50', '1.5*v'],
        ],
      },
      keys: [',', '/'],
      o: [],
      d: [
        'Quanto custam 48 cartões a R$ 2?',
        'E se ele pedir alguns cartões a mais? Quanto custam 51?',
      ],
      e: '48 cartões custam 48 × 2 = R$ 96. Com 51 cartões, todos saem por R$ 1,50: 51 × 1,50 = R$ 76,50. Pedir 3 a mais custa menos.',
      m: '{r} não é o menor preço. Compare 48 cartões com 51.',
    },
    {
      i: 900,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Em cada canto de um triângulo, prolongue um lado e marque o ângulo de fora. Quanto somam os três ângulos de fora, em graus?',
      vis: { t: 'turtle', turn: 120, max: 3 },
      o: [],
      d: [
        'No quadro, cada giro é um ângulo de fora. Com o de dentro, ele forma meia-volta. Quantos graus são nos três cantos?',
        'São 3 × 180 = 540. Quanto disso fica dentro do triângulo?',
      ],
      e: 'Nos três cantos há 3 × 180 = 540°. Os ângulos de dentro somam 180°. Os de fora somam 540 − 180 = 360°, uma volta inteira.',
      m: '{r}° não bate. Junte os três cantos e tire os ângulos de dentro.',
    },
    {
      i: 900,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um triângulo tem dois lados iguais, com 80° entre eles. Uma linha corta ao meio cada ângulo da base. As duas linhas se encontram dentro do triângulo. Ali, quanto mede o ângulo virado para a base?',
      vis: { t: 'bisect', top: 80 },
      o: [],
      d: [
        'Os três ângulos somam 180°. Quanto mede cada ângulo da base?',
        'Cada ângulo da base mede 50°, e a metade é 25°. Olhe o triângulo pequeno de baixo.',
      ],
      e: 'Os dois ângulos da base somam 180 − 80 = 100°: 50° cada. As metades medem 25°. No triângulo de baixo, 180 − 25 − 25 = 130°.',
      m: '{r}° não fecha. No triângulo de baixo, os três ângulos somam 180°.',
    },
    {
      i: 900,
      j: 0,
      t: 'semelhanca',
      kind: 'choice',
      q: 'Um triângulo tem lados de 4 cm e 6 cm, com 50° entre eles. Outro tem lados de 6 cm e 9 cm, também com 50° entre eles. Os dois têm a mesma forma?',
      vis: { t: 'grow', a: [4, 6], b: [6, 9], ang: 50 },
      o: [
        'Não: as medidas são diferentes',
        'Não: um cresce 2 cm e o outro, 3 cm',
        'Sim: os dois lados ficam 1,5 vez maiores',
        'Só dá para saber com os três ângulos',
      ],
      d: [
        'De 4 para 6, por quanto multiplica? E de 6 para 9?',
        'Os dois lados cresceram o mesmo tanto. O ângulo entre eles mudou?',
      ],
      e: 'De 4 para 6 e de 6 para 9, multiplica por 1,5. O ângulo entre os dois lados é o mesmo. Isso basta: a forma é a mesma.',
    },
    {
      i: 900,
      j: 0,
      t: 'semelhanca',
      kind: 'choice',
      q: 'Dois triângulos têm, cada um, dois lados iguais e um ângulo de 50°. Eles têm sempre a mesma forma?',
      vis: { t: 'isos', ang: 50 },
      o: [
        'Sim: os dois têm lados iguais',
        'Nem sempre: depende de onde fica o 50°',
        'Sim: um ângulo igual já basta',
        'Nunca: os lados são diferentes',
      ],
      d: [
        'O ângulo de 50° pode ficar em cima ou na base. Ache os outros dois em cada caso.',
        'Com 50° em cima, sobram 130° para os dois da base. Com 50° na base, o outro da base também mede 50°.',
      ],
      e: 'Com 50° em cima, os ângulos são 50°, 65° e 65°. Com 50° na base, são 50°, 50° e 80°. Os ângulos mudam, e a forma também.',
    },
    {
      i: 900,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Os segmentos AD e BC se cruzam no ponto O. AB e CD são paralelos. AO mede 6, OD mede 9 e AB mede 8. Quanto mede CD?',
      vis: { t: 'bow', a: 6, d: 9, b: 8 },
      o: [],
      d: [
        'Os dois triângulos têm os mesmos ângulos. Que lado do maior faz par com AO?',
        'De 6 para 9, multiplica por 1,5. Faça o mesmo com AB.',
      ],
      e: 'Os dois triângulos têm a mesma forma. AO faz par com OD: 9 ÷ 6 = 1,5. Então CD = 8 × 1,5 = 12.',
      m: 'De 6 para 9, multiplica por 1,5. De 8 para {r}, não.',
    },
    {
      i: 900,
      j: 0,
      t: 'semelhanca',
      kind: 'justification',
      rubric: [
        'Comparei as duas distâncias até a lanterna.',
        'Disse por que a área cresce mais que o lado.',
      ],
      q: 'Uma lanterna ilumina um cartão quadrado de 6 cm de lado. O cartão está a 20 cm da lanterna, e a parede, a 100 cm. Quanto mede o lado da sombra? A área dela é quantas vezes a do cartão? Por quê?',
      vis: { t: 'beam', d: 20, card: 6, wall: 100 },
      o: [],
      d: [
        'A 40 cm da lanterna, a sombra teria o dobro da largura. E a 100 cm?',
        '100 cm são 5 vezes 20 cm. O lado cresce 5 vezes. A área usa o lado duas vezes.',
      ],
      e: 'A parede está 5 vezes mais longe que o cartão: 100 ÷ 20 = 5. O lado da sombra mede 6 × 5 = 30 cm. A área usa o lado duas vezes, e fica 5 × 5 = 25 vezes maior.',
      limit: 4000,
      pede: [
        {
          l: 'Lado da sombra, em cm',
          v: '30',
          d: 'Quantas vezes 20 cabe em 100?',
          e: [
            ['24', 'Você usou os 80 cm entre o cartão e a parede. Meça a partir da lanterna.'],
            ['86', 'Você somou 80. A luz abre multiplicando.'],
            ['120', '120 é o contorno da sombra. Falta um lado só.'],
            ['150', 'Você usou 25 vezes. O lado cresce 5 vezes.'],
          ],
        },
        {
          l: 'A área é quantas vezes a do cartão?',
          v: '25',
          d: 'O lado cresceu 5 vezes. A área usa o lado duas vezes.',
          e: [
            ['5', '5 vezes é o lado. A área usa o lado duas vezes.'],
            ['10', 'Você somou 5 e 5. A área multiplica os dois lados.'],
            ['900', '900 cm² é a área da sombra. Compare com a do cartão, 36 cm².'],
          ],
        },
      ],
    },
    {
      i: 900,
      j: 0,
      t: 'circulo',
      kind: 'choice',
      q: 'Qual tem mais pizza: uma fatia de 90° de uma pizza de raio 20 cm ou uma pizza inteira de raio 10 cm?',
      vis: { t: 'pizzas', R: 20, r: 10 },
      o: [
        'A fatia da pizza grande',
        'A pizza pequena inteira',
        'As duas têm a mesma quantidade',
        'Só dá para saber com o valor de π',
      ],
      d: [
        '90° é que parte da volta inteira?',
        'A pizza grande tem 20 × 20 = 400 vezes π. Quanto é um quarto disso?',
      ],
      e: 'A pizza grande tem 400π cm², e 90° são 1/4 da volta: 100π. A pequena inteira tem 10 × 10 = 100 vezes π. É a mesma quantidade.',
    },
    {
      i: 900,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um lado de um quadrado cresce 20%, e o outro diminui 20%. De quantos por cento a área diminui?',
      vis: { t: 'squash', side: 10 },
      o: [],
      d: [
        'Escolha um quadrado de lado 10. Quanto medem os dois lados novos?',
        'Os lados novos medem 12 e 8. Compare 12 × 8 com 10 × 10.',
      ],
      e: 'Com lado 10, a área é 100. Os lados novos são 12 e 8, e 12 × 8 = 96. A área diminuiu 4 em cada 100: 4%.',
      m: 'Com {r}% a menos, uma área de 100 passaria a {100-r}. Compare com 12 × 8.',
    },
    {
      i: 900,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um alvo tem três círculos com o mesmo centro, de raios 1, 2 e 3. A área da faixa de fora é quantas vezes a do círculo pequeno?',
      vis: { t: 'target', n: 3 },
      o: [],
      d: [
        'A faixa de fora é o círculo de raio 3 sem o de raio 2. Qual é a área de cada um?',
        'São 9π e 4π. Tire um do outro e compare com o pequeno, que tem π.',
      ],
      e: 'O círculo de raio 3 tem 9π, e o de raio 2 tem 4π. A faixa de fora tem 9π − 4π = 5π. O círculo pequeno tem 1π: são 5 vezes.',
      m: '{r} não bate. A faixa de fora vai do raio 2 até o raio 3.',
    },
    {
      i: 900,
      j: 0,
      t: 'area',
      kind: 'choice',
      q: 'Dedé quer um quadrado com o dobro da área de outro. Por quanto ele multiplica o lado?',
      vis: {
        t: 'test',
        cap: 'Procure o lado que dá área 2',
        l: 'Lado',
        min: 1,
        max: 2,
        start: 1,
        d: 0.1,
        rows: [['{v} × {v}', 'v*v', 2]],
      },
      o: ['Por 2', 'Por √2, perto de 1,41', 'Por 1,5', 'Por 4'],
      d: [
        'Comece com lado 1 e área 1. Que lado dá área 2?',
        '1,4 × 1,4 = 1,96 e 1,5 × 1,5 = 2,25. O número fica entre os dois.',
      ],
      e: 'O número precisa dar 2 quando é multiplicado por ele mesmo. Ele se chama raiz quadrada de 2, √2, e fica perto de 1,41.',
    },
    {
      i: 900,
      j: 0,
      t: 'circulo',
      kind: 'choice',
      q: 'Uma corda dá a volta justa em uma bola de 1 m de raio. Outra dá a volta na Terra. As duas vão ficar 1 m mais longe em toda a volta. Qual precisa de mais corda extra?',
      vis: {
        t: 'test',
        cap: 'Compare a corda antes e depois',
        l: 'Raio',
        min: 1,
        max: 101,
        start: 1,
        leap: 10,
        rows: [
          ['Corda justa: 6,28 × {v}', '6.28*v'],
          ['Com 1 m a mais no raio', '6.28*v+6.28'],
        ],
      },
      o: [
        'A da Terra: muitos quilômetros',
        'A da bola: ela é pequena',
        'As duas: perto de 6,28 m cada',
        'A da Terra: perto de 1 km',
      ],
      d: [
        'O contorno é 2 × π × raio. O que muda quando o raio ganha 1 m?',
        'Com raio 1, a corda passa de 6,28 m para 12,56 m. Aumente o raio no quadro e compare de novo.',
      ],
      e: 'O contorno é 2 × π × raio. Quando o raio ganha 1 m, entram mais 2 × π metros, perto de 6,28 m. Isso não depende do tamanho do círculo.',
    },
    {
      i: 900,
      j: 0,
      t: 'circulo',
      kind: 'justification',
      rubric: [
        'Calculei cada área com raio vezes raio.',
        'Comparei a soma dos pequenos com o círculo grande.',
      ],
      q: 'Dentro de um círculo de raio 6 cabem dois círculos de raio 3, lado a lado. Que fração do círculo grande os dois ocupam? E três círculos de raio 2, em fila? Explique.',
      vis: { t: 'nest', R: 6, max: 3 },
      o: [],
      d: [
        'A área do grande é 6 × 6 = 36 vezes π. E a de um círculo de raio 3?',
        'Cada círculo de raio 3 tem 9π. Junte os dois e compare com 36π.',
      ],
      e: 'O grande tem 36π. Dois círculos de raio 3 têm 9π + 9π = 18π, a metade. Três de raio 2 têm 4π + 4π + 4π = 12π, um terço. Mais círculos menores ocupam menos espaço.',
      limit: 4000,
      pede: [
        {
          l: 'Os dois de raio 3',
          v: '1/2',
          d: 'Some as duas áreas e compare com 36π.',
          e: [
            ['1/4', '1/4 é um círculo só. São dois.'],
            ['1', 'Os raios enchem a largura, mas sobra espaço em cima e embaixo.'],
            ['18', '18π é a área dos dois. Compare com 36π.'],
          ],
        },
        {
          l: 'Os três de raio 2',
          v: '1/3',
          d: 'Cada um tem 2 × 2 = 4 vezes π. Some os três.',
          e: [
            ['1/9', '1/9 é um círculo só. São três.'],
            ['1/2', '1/2 é com raio 3. Refaça a conta com raio 2.'],
            ['12', '12π é a área dos três. Compare com 36π.'],
            ['1', 'Os raios enchem a largura, mas sobra espaço em cima e embaixo.'],
          ],
        },
      ],
    },
    {
      i: 900,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'O limpador de um vidro gira 120°. A borracha começa a 10 cm do ponto de giro e termina a 40 cm dele. A área limpa é quantas vezes π, em cm²?',
      vis: { t: 'wiper', r: 10, R: 40 },
      o: [],
      d: [
        'Se a borracha desse a volta inteira, ela limparia um anel. Qual seria a área dele?',
        'O anel inteiro tem 1.600π − 100π. E 120° são que parte da volta?',
      ],
      e: 'O anel inteiro tem 40 × 40 − 10 × 10 = 1.500 vezes π. Um giro de 120° é 1/3 da volta. A área limpa é 1.500 ÷ 3 = 500 vezes π.',
      m: '{r} não bate. Ache o anel inteiro e pegue só a parte do giro.',
    },
    {
      i: 900,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Uma jarra é um cilindro com raio de 10 cm e altura de 20 cm por dentro. Cheia, ela enche quantos copos inteiros de 200 mL? Use π = 3,14. Cada cm³ guarda 1 mL.',
      vis: {
        t: 'solid',
        f: 'cilindro',
        base: null,
        h: 20,
        d: 2,
        labels: ['raio 10 cm', '20 cm'],
        cap: 'Encha a jarra',
      },
      o: [],
      d: [
        'Qual é a área do fundo? Faça raio vezes raio vezes 3,14.',
        'O fundo tem 314 cm². Multiplique pela altura para achar os mL. Depois reparta em copos de 200.',
      ],
      e: 'O fundo tem 3,14 × 10 × 10 = 314 cm². A jarra guarda 314 × 20 = 6.280 mL, ou 6,28 litros. Como 6.280 ÷ 200 = 31,4, ela enche 31 copos inteiros.',
      m: '{r} copos são {200*r} mL. A jarra guarda a área do fundo vezes a altura.',
    },
    {
      i: 900,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Uma piscina tem 10 m de comprimento e 5 m de largura. O fundo é inclinado: a água vai de 1 m até 2 m de altura. Quantos litros cabem nela? 1 m³ guarda 1.000 litros.',
      vis: { t: 'pool', c: 10, a: 1, b: 2 },
      o: [],
      d: [
        'Olhe a piscina de lado: ela é um trapézio. Qual é a altura média da água?',
        'Bem no meio, a água tem 1,5 m. Multiplique as três medidas. Depois passe para litros.',
      ],
      e: 'A altura média da água é (1 + 2) ÷ 2 = 1,5 m. O volume é 10 × 5 × 1,5 = 75 m³. São 75 × 1.000 = 75.000 litros.',
      m: '{r} litros não bate. Use a altura média entre 1 m e 2 m.',
    },
    {
      i: 900,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Um cilindro tem raio de 3 cm e altura de 8 cm. Um corte de pé passa pelo centro das duas bases e forma um retângulo. Qual é a área do retângulo, em cm²?',
      vis: { t: 'upright', r: 3, h: 8 },
      o: [],
      d: [
        'Um lado do retângulo é a altura. O outro atravessa a base, passando pelo centro. Quanto ele mede?',
        'Atravessar a base pelo centro são dois raios: 3 + 3.',
      ],
      e: 'O corte atravessa a base pelo centro. Essa largura é o diâmetro, 6 cm. A altura é 8 cm. A área é 6 × 8 = 48 cm².',
      m: '{r} não bate. Ache os dois lados do retângulo e multiplique.',
    },
    {
      i: 900,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Um cano é um cilindro com um furo de ponta a ponta. O raio de fora mede 3 cm, e o do furo, 2 cm. O cano tem 40 cm de comprimento. O volume do material é quantas vezes π, em cm³?',
      vis: { t: 'ring', R: 3, r: 2, unit: ' cm' },
      o: [],
      d: [
        'Todo corte do cano, de uma ponta à outra, é o mesmo anel. Qual é a área dele?',
        'O anel tem 9π − 4π. Multiplique pelo comprimento.',
      ],
      e: 'Cada corte é um anel: 3 × 3 − 2 × 2 = 5 vezes π. Com 40 cm de comprimento, são 5 × 40 = 200 vezes π.',
      m: '{r} não bate. Ache a área do anel e multiplique pelo comprimento.',
    },
    {
      i: 900,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Um cilindro de raio 5 cm tem água até 12 cm de altura. Toda a água passa para outro cilindro, de raio 10 cm. Que altura ela alcança, em cm?',
      vis: { t: 'pour', r: 5, R: 10, h: 12 },
      o: [],
      d: [
        'A água é a mesma. Quantas vezes maior é a base do segundo cilindro?',
        'O raio dobrou, então a base ficou 2 × 2 = 4 vezes maior.',
      ],
      e: 'O raio dobrou, e a base ficou 4 vezes maior. A mesma água fica 4 vezes mais baixa: 12 ÷ 4 = 3 cm.',
      m: 'Com {r} cm de altura, a água não seria a mesma. Compare as duas bases.',
    },
    {
      i: 900,
      j: 0,
      t: 'espacial',
      kind: 'choice',
      q: 'Uma folha de 20 cm por 30 cm vira um tubo. Com 20 cm de volta, ele fica fino e alto. Com 30 cm de volta, fica largo e baixo. Em qual cabe mais?',
      vis: { t: 'roll', a: 20, b: 30 },
      o: ['No fino e alto', 'No largo e baixo', 'Cabe o mesmo nos dois', 'Depende do valor de π'],
      d: [
        'O volume é π × raio × raio × altura. Que medida entra duas vezes?',
        'O raio cresce junto com a volta. Compare 20 × 20 × 30 com 30 × 30 × 20.',
      ],
      e: 'O raio entra duas vezes no volume, e a altura, uma vez só. O raio cresce junto com a volta. Como 30 × 30 × 20 passa de 20 × 20 × 30, no largo cabe mais.',
    },
    {
      i: 900,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Uma taça tem a forma de um cone com a ponta para baixo. Cheia, ela guarda 270 mL. A água vai só até 1/3 da altura. Quantos mL de água há nela?',
      vis: { t: 'cup', n: 3 },
      o: [],
      d: [
        'A água também forma um cone. O raio dele é que parte do raio da taça?',
        'O raio e a altura ficam com 1/3. O volume usa raio, raio e altura.',
      ],
      e: 'A água forma um cone com 1/3 do raio e 1/3 da altura da taça. O volume usa raio, raio e altura: 1/3 × 1/3 × 1/3 = 1/27. E 270 ÷ 27 = 10 mL.',
      m: '{r} mL não bate. Raio, raio e altura ficam com 1/3 cada um.',
    },
    {
      i: 900,
      j: 0,
      t: 'cubos',
      kind: 'choice',
      q: 'Um sólido visto de cima é um quadrado. Visto de frente e de lado, é um triângulo. Que sólido é esse?',
      vis: {
        t: 'seen',
        looks: [
          ['De cima', 'q'],
          ['De frente', 't'],
          ['De lado', 't'],
        ],
      },
      o: ['Cone', 'Cubo', 'Pirâmide de base quadrada', 'Prisma de base triangular'],
      d: [
        'O quadrado de cima mostra a base. Que opções podem ter a base quadrada?',
        'De frente e de lado, ele termina em ponta. Qual tem a base quadrada e a ponta em cima?',
      ],
      e: 'O quadrado mostra a base. Os triângulos mostram que ele termina em ponta. É uma pirâmide de base quadrada.',
    },
    {
      i: 900,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Uma pirâmide de degraus tem 4 camadas, com 16, 9, 4 e 1 cubos. De frente, quantos quadrados aparecem?',
      vis: { t: 'steps', n: 4 },
      o: [],
      d: [
        'A camada de 16 cubos é um quadrado de 4 por 4. De frente, quantos cubos ela mostra?',
        'De frente, cada camada mostra uma fila só. A de baixo mostra 4. E a de cima dela?',
      ],
      e: 'De frente, cada camada mostra só uma fila: 4 + 3 + 2 + 1 = 10 quadrados.',
      m: '{r} não bate. Conte uma fila de cada camada.',
    },
    {
      i: 900,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Uma construção tem 4 lugares, em 2 filas de 2. De frente, as alturas são 3 e 2. De lado, são 2 e 3. Um lugar pode ficar vazio. Qual é o menor número de cubos?',
      vis: { t: 'views', front: [3, 2], side: [2, 3], top: 3 },
      o: [],
      d: [
        'Uma pilha só pode servir para as duas vistas ao mesmo tempo?',
        'Ponha a pilha de 3 no lugar em que as duas vistas mostram 3. Faça o mesmo com a de 2.',
      ],
      e: 'Uma pilha de 3 serve para a frente e para o lado. Uma pilha de 2 também. Os outros lugares ficam vazios: 3 + 2 = 5 cubos.',
      m: '{r} não é o menor. Use a mesma pilha para as duas vistas.',
    },
    {
      i: 900,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Uma caixa mede 5 cm × 5 cm × 4 cm por dentro. Quantos cubos inteiros de 2 cm de lado cabem nela?',
      vis: { t: 'pack', a: 5, b: 5, h: 4, s: 2 },
      o: [],
      d: [
        'Em 5 cm, quantos cubos de 2 cm cabem lado a lado?',
        'Cabem 2 em cada direção do fundo. Quantas camadas cabem em 4 cm?',
      ],
      e: 'Em 5 cm cabem 2 cubos, e sobra 1 cm. Em 4 cm cabem 2 camadas. São 2 × 2 × 2 = 8 cubos.',
      m: '{r} não bate. Veja quantos cubos cabem em cada direção.',
    },
    {
      i: 900,
      j: 0,
      t: 'cubos',
      kind: 'choice',
      q: 'Um cubo grande tem 3 × 3 × 3 cubinhos. Você tira o cubinho do meio de uma face. O que acontece com a área de fora?',
      vis: {
        t: 'carve',
        n: 3,
        looks: [
          ['Inteiro', 0],
          ['Sem o do meio', 'face'],
        ],
      },
      o: ['Fica igual', 'Diminui 1 quadradinho', 'Cresce 4 quadradinhos', 'Cresce 5 quadradinhos'],
      d: [
        'Quantas faces do cubinho do meio ficavam do lado de fora?',
        'Sai 1 face. Quantas faces novas aparecem no buraco? Conte os lados e o fundo.',
      ],
      e: 'O cubinho do meio mostrava só 1 face. No buraco aparecem 5 faces novas: os quatro lados e o fundo. A área de fora cresce 5 − 1 = 4 quadradinhos.',
    },
    {
      i: 900,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Dedé tem 12 cubinhos iguais. Ele monta um bloco retangular com todos. Qual é a menor área de fora que o bloco pode ter, em quadradinhos?',
      vis: {
        t: 'boxes',
        looks: [
          [12, 1, 1],
          [6, 2, 1],
          [4, 3, 1],
          [3, 2, 2],
        ],
      },
      o: [],
      d: [
        'Que blocos dá para montar? Procure três números que, multiplicados, dão 12.',
        'Compare 1 × 3 × 4 com 2 × 2 × 3. Some as três faces diferentes e dobre.',
      ],
      e: 'O bloco de 2 × 2 × 3 tem faces de 4, 6 e 6. Cada uma aparece duas vezes: 2 × 16 = 32. Os outros blocos são mais finos e mostram mais: 38, 40 e 50.',
      m: '{r} não bate. Some as três faces de cada bloco, dobre e compare.',
    },
    {
      i: 900,
      j: 0,
      t: 'cubos',
      kind: 'justification',
      rubric: ['Disse que cada coluna precisa de um cubo.', 'Pus os cubos em filas diferentes.'],
      q: 'Em uma base de 3 × 3 lugares, cada lugar tem um cubo ou fica vazio. De frente aparecem 3 cubos, e de lado também. Qual é o menor e qual é o maior número de cubos? Por que não dá para usar menos?',
      vis: { t: 'floor', n: 3 },
      o: [],
      d: [
        'De frente, cada coluna precisa de pelo menos um cubo. De lado, cada fila também.',
        'O mesmo cubo enche uma coluna e uma fila. Tente usar cada cubo nas duas vistas.',
      ],
      e: 'O maior é 9, com a base cheia. O menor é 3: são três colunas, e cada uma precisa de um cubo. Com os 3 cubos em filas diferentes, a vista de lado também fica completa.',
      limit: 4000,
      pede: [
        {
          l: 'Menor número',
          v: '3',
          d: 'Ponha cada cubo em uma coluna e em uma fila ainda vazias.',
          e: [
            ['6', 'Os 3 da frente e os 3 do lado podem ser os mesmos cubos.'],
            ['5', 'Uma coluna e uma fila cheias usam 5 cubos. Dá para usar menos.'],
            ['1', 'Com 1 cubo, aparece só 1 em cada vista.'],
            ['4', 'Dá para usar menos. Ponha cada cubo em uma coluna e em uma fila ainda vazias.'],
          ],
        },
        {
          l: 'Maior número',
          v: '9',
          d: 'Quantos lugares tem a base?',
          e: [
            ['6', 'Cabem mais cubos sem mudar as vistas.'],
            ['27', 'Cada lugar tem no máximo um cubo.'],
            ['3', '3 é o menor número.'],
          ],
        },
      ],
    },
    {
      i: 900,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Você põe 3 cubos em uma base de 3 × 3 lugares, um por lugar. De frente aparecem 3 cubos, e de lado também. De quantos jeitos dá para fazer isso?',
      vis: { t: 'floor', n: 3 },
      o: [],
      d: [
        'Cada coluna tem um cubo só. Em quantas filas pode ficar o cubo da primeira coluna?',
        'Na primeira coluna há 3 filas possíveis. Na segunda, a fila já usada não vale.',
      ],
      e: 'O cubo da primeira coluna tem 3 filas possíveis. O da segunda tem as 2 que sobram. O da terceira fica na última: 3 × 2 × 1 = 6.',
      m: '{r} não bate. Escolha a fila de cada coluna, sem repetir.',
    },
    {
      i: 900,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Uma fita dá uma volta em um tubo e sobe da borda de baixo até a de cima. O contorno do tubo mede 15 cm, e a altura, 8 cm. Qual é o menor comprimento da fita, em cm?',
      vis: { t: 'ribbon', a: 7.5, b: 7.5, h: 8 },
      o: [],
      d: [
        'Imagine o tubo cortado de cima a baixo e aberto. Que figura aparece?',
        'Aparece um retângulo de 15 por 8. A fita mais curta vai de um canto ao outro.',
      ],
      e: 'Aberto, o tubo é um retângulo de 15 cm por 8 cm. A fita mais curta é a diagonal. 15 × 15 + 8 × 8 = 289, e 17 × 17 = 289. São 17 cm.',
      m: '{r} cm não bate. Com o tubo aberto, a fita mais curta é uma linha reta.',
    },
  ],
  games = [
    [
      'Arranjos e filas',
      [0, 1, 2, 3, 4],
      [5, 6, 7, 8],
      [9, 10, 11, 12, 13],
      'Cinco pessoas sentam em uma mesa redonda. Só girar a mesa não muda a ordem. Quantas ordens diferentes há?',
    ],
    [
      'Senhas e números',
      [14, 15, 16, 17],
      [18, 19, 20, 21, 22],
      [23, 24, 25, 26, 27],
      'Com 0, 1 e 2, sem repetir, quantas senhas de dois algarismos começam com 0?',
    ],
    [
      'Equipes e pares',
      [28, 29, 30, 31],
      [32, 33, 34],
      [35, 36, 37],
      'Debinha e mais 4 pessoas vão formar duplas. Quantas duplas não têm Debinha?',
    ],
    [
      'Rotas e conjuntos',
      [38, 39, 40, 41, 42, 43],
      [44, 45, 46, 47, 48],
      [49, 50, 51, 52],
      'De 1 a 12, quantos números são múltiplos de 3 ou de 4?',
    ],
    [
      'Garantias e dados',
      [53, 54, 55, 56],
      [57, 58, 59, 60],
      [61, 62, 63, 64, 65],
      'Quatro caixas recebem 13 fichas. O que acontece sempre?',
    ],
    [
      'Contagem dupla',
      [66, 67, 68, 69],
      [70, 71, 72, 73],
      [74, 75, 76],
      'Oito colegas se cumprimentam, uma vez cada dupla. Quantos cumprimentos há?',
    ],
    [
      'Provas e exemplos',
      [77, 78, 79, 80],
      [81, 82, 83, 84],
      [85, 86, 87, 88, 89],
      'Dizem: “n² é sempre maior que n, a partir do 1.” Que número mostra que a frase é falsa?',
    ],
    [
      'Lógica das pistas',
      [90, 91, 92, 93, 94],
      [95, 96, 97, 98, 99, 100],
      [101, 102, 103, 104, 105],
      'Que frase diz o contrário de “Todos chegaram cedo”?',
    ],
    [
      'Jogos de paridade',
      [106, 107, 108, 109, 110],
      [111, 112, 113, 114, 115],
      [116, 117, 118, 119, 120],
      'Cinco copos estão para cima. Em cada jogada, você vira dois. Dá para deixar todos para baixo?',
    ],
    [
      'O que se conserva?',
      [121, 122, 123, 124],
      [125, 126, 127, 128],
      [129, 130, 131, 132],
      'Cada jogada troca dois números pela diferença deles. A soma do começo é 19. O último número pode ser 4?',
    ],
    [
      'Ciclos e restos',
      [133, 134, 135, 136],
      [137, 138, 139, 140],
      [141, 142, 143, 144],
      'Você está no 8 e pula de 5 em 5, para os dois lados. Dá para chegar ao 24?',
    ],
    [
      'Divisão e medidas',
      [145, 146, 147, 148, 149],
      [150, 151, 152, 153, 154],
      [155, 156, 157],
      'Você tem uma tira de 20 cm e outra de 30 cm. Qual é o maior pedaço que corta as duas sem sobra?',
    ],
    [
      'Partes e trocas',
      [158, 159, 160, 161],
      [162, 163, 164, 165],
      [166, 167, 168, 169],
      'Uma coleção perde a metade e, depois, a metade do que sobrou. Que parte sobra?',
    ],
    [
      'Modelos e sistemas',
      [170, 171, 172, 173],
      [174, 175, 176, 177, 178, 179],
      [180, 181, 182, 183, 184, 185],
      'Um aplicativo cobra R$ 5 fixos e R$ 3 por viagem. Outro cobra R$ 7 fixos e R$ 3 por viagem. Quando os dois custam o mesmo?',
    ],
    [
      'Raízes e domínio',
      [186, 187, 188],
      [189, 190, 191],
      [192, 193, 194],
      'A área de um quadrado é 49 cm². Quantos valores servem para o lado?',
    ],
    [
      'Parábolas e fatores',
      [195, 196, 197, 198],
      [199, 200, 201],
      [202, 275, 203, 276],
      'Qual é o menor valor de (x + 2)² + 7?',
    ],
    [
      'Razões em cadeia',
      [204, 205, 206, 207],
      [208, 209, 210, 211, 212],
      [213, 214, 215],
      'Você usa o dobro de máquinas iguais pela metade do tempo. O que acontece com a produção?',
    ],
    [
      'Ofertas e escolhas',
      [216, 217, 218],
      [219, 277, 278, 220],
      [221, 279, 280, 281],
      'Um preço tem 10% de desconto e, depois, mais 20%. De quanto é o desconto no total?',
    ],
    [
      'Plano e distâncias',
      [222, 223, 224, 225],
      [226, 227, 228, 229],
      [230, 231, 232, 233, 234, 235],
      'Que ponto fica bem no meio de (−2, 1) e (6, 5)?',
    ],
    [
      'Escalas na prática',
      [236, 237, 238, 239],
      [240, 241, 242, 243],
      [244, 245, 246],
      'Um poste de 2 m faz sombra de 3 m. No mesmo momento, outro faz sombra de 9 m. Qual é a altura do outro?',
    ],
    [
      'Retas e triângulos',
      [247, 248, 249],
      [250, 251, 252],
      [253, 282, 254, 283],
      'Um segmento liga o meio de dois lados de um triângulo. O terceiro lado mede 18. Quanto mede o segmento?',
    ],
    [
      'Critérios de semelhança',
      [255, 256, 257],
      [258, 284, 285, 259],
      [260, 286, 287, 261],
      'Dois retângulos têm os quatro ângulos retos. Isso basta para terem a mesma forma?',
    ],
    [
      'Áreas em escala',
      [262, 263, 288, 289],
      [264, 290, 291, 265],
      [266, 292, 293, 294],
      'O lado de um quadrado fica 3 vezes maior. A área fica quantas vezes maior?',
    ],
    [
      'Cortes e volumes',
      [267, 295, 296, 268],
      [269, 270, 297, 298],
      [271, 299, 300, 301],
      'Só o raio de um cilindro dobra. O que acontece com o volume?',
    ],
    [
      'Oficina de sólidos',
      [302, 303, 272, 304],
      [305, 306, 273, 307],
      [274, 308, 309, 310],
      'Um bloco cheio de 3 × 2 × 2 e outro de 3 × 1 × 2 têm a mesma vista de frente. Quantos cubos o primeiro tem a mais?',
    ],
  ],
  mapIcons = [
    '\n<svg\n  class="lucide lucide-list-ordered"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M11 5h10" />\n  <path d="M11 12h10" />\n  <path d="M11 19h10" />\n  <path d="M4 4h1v5" />\n  <path d="M4 9h2" />\n  <path d="M6.5 20H3.4c0-1 2.6-1.925 2.6-3.5a1.5 1.5 0 0 0-2.6-1.02" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-binary"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect x="14" y="14" width="4" height="6" rx="2" />\n  <rect x="6" y="4" width="4" height="6" rx="2" />\n  <path d="M6 20h4" />\n  <path d="M14 10h4" />\n  <path d="M6 14h2v6" />\n  <path d="M14 4h2v6" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-users"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />\n  <path d="M16 3.128a4 4 0 0 1 0 7.744" />\n  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />\n  <circle cx="9" cy="7" r="4" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-route"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M9 5h8.5a1 1 0 0 1 0 7h-11a1 1 0 0 0 0 7H15" />\n  <circle cx="18" cy="19" r="3" />\n  <circle cx="6" cy="5" r="3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-chart-no-axes-column"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M5 21v-6" />\n  <path d="M12 21V3" />\n  <path d="M19 21V9" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-network"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect x="16" y="16" width="6" height="6" rx="1" />\n  <rect x="2" y="16" width="6" height="6" rx="1" />\n  <rect x="9" y="2" width="6" height="6" rx="1" />\n  <path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3" />\n  <path d="M12 12V8" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-search"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="m21 21-4.34-4.34" />\n  <circle cx="11" cy="11" r="8" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-messages-square"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />\n  <path d="M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-contrast"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <circle cx="12" cy="12" r="10" />\n  <path d="M12 18a6 6 0 0 0 0-12z" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-repeat-2"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="m2 9 3-3 3 3" />\n  <path d="M13 18H7a2 2 0 0 1-2-2V6" />\n  <path d="m22 15-3 3-3-3" />\n  <path d="M11 6h6a2 2 0 0 1 2 2v10" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-rotate-cw"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />\n  <path d="M21 3v5h-5" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-ruler"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z" />\n  <path d="m14.5 12.5 2-2" />\n  <path d="m11.5 9.5 2-2" />\n  <path d="m8.5 6.5 2-2" />\n  <path d="m17.5 15.5 2-2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-split"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M16 3h5v5" />\n  <path d="M8 3H3v5" />\n  <path d="M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3" />\n  <path d="m15 9 6-6" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-scale"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 3v18" />\n  <path d="m19 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1" />\n  <path d="m5 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M7 21h10" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-radical"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3 12h3.28a1 1 0 0 1 .948.684l2.298 7.934a.5.5 0 0 0 .96-.044L13.82 4.771A1 1 0 0 1 14.792 4H21" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-chart-spline"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3 3v16a2 2 0 0 0 2 2h16" />\n  <path d="M7 16c.5-2 1.5-7 4-7 2 0 2 3 4 3 2.5 0 4.5-5 5-7" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-sliders-horizontal"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M10 5H3" />\n  <path d="M12 19H3" />\n  <path d="M14 3v4" />\n  <path d="M16 17v4" />\n  <path d="M21 12h-9" />\n  <path d="M21 19h-5" />\n  <path d="M21 5h-7" />\n  <path d="M8 10v4" />\n  <path d="M8 12H3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-badge-percent"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76" />\n  <path d="m15 9-6 6" />\n  <path d="M9 9h.01" />\n  <path d="M15 15h.01" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-map-pin"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />\n  <circle cx="12" cy="10" r="3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-scan"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3 7V5a2 2 0 0 1 2-2h2" />\n  <path d="M17 3h2a2 2 0 0 1 2 2v2" />\n  <path d="M21 17v2a2 2 0 0 1-2 2h-2" />\n  <path d="M7 21H5a2 2 0 0 1-2-2v-2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-triangle"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M13.73 4a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-shapes"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z" />\n  <rect x="3" y="14" width="7" height="7" rx="1" />\n  <circle cx="17.5" cy="17.5" r="3.5" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-square-dashed"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M5 3a2 2 0 0 0-2 2" />\n  <path d="M19 3a2 2 0 0 1 2 2" />\n  <path d="M21 19a2 2 0 0 1-2 2" />\n  <path d="M5 21a2 2 0 0 1-2-2" />\n  <path d="M9 3h1" />\n  <path d="M9 21h1" />\n  <path d="M14 3h1" />\n  <path d="M14 21h1" />\n  <path d="M3 9v1" />\n  <path d="M21 9v1" />\n  <path d="M3 14v1" />\n  <path d="M21 14v1" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-cylinder"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <ellipse cx="12" cy="5" rx="9" ry="3" />\n  <path d="M3 5v14a9 3 0 0 0 18 0V5" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-boxes"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3z" />\n  <path d="m7 16.5-4.74-2.85" />\n  <path d="m7 16.5 5-3" />\n  <path d="M7 16.5v5.17" />\n  <path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5z" />\n  <path d="m17 16.5-5-3" />\n  <path d="m17 16.5 4.74-2.85" />\n  <path d="M17 16.5v5.17" />\n  <path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0z" />\n  <path d="M12 8 7.26 5.15" />\n  <path d="m12 8 4.74-2.85" />\n  <path d="M12 13.5V8" />\n</svg>\n',
  ],
  pieces = [
    {
      id: 'p1',
      nome: 'Peça 1',
      cor: '#0b6b74',
      celulas: [
        [0, 0, 0],
        [1, 0, 0],
      ],
    },
    {
      id: 'p2',
      nome: 'Peça 2',
      cor: '#1b5cf3',
      celulas: [
        [0, 0, 0],
        [0, 0, 1],
        [1, 0, 0],
      ],
    },
    {
      id: 'p3',
      nome: 'Peça 3',
      cor: '#a34a00',
      celulas: [
        [0, 0, 0],
        [0, 1, 0],
        [0, 1, 1],
        [0, 2, 0],
      ],
    },
    {
      id: 'p4',
      nome: 'Peça 4',
      cor: '#7036a7',
      celulas: [
        [0, 0, 0],
        [0, 1, 0],
        [1, 1, 0],
      ],
    },
    {
      id: 'p5',
      nome: 'Peça 5',
      cor: '#0b7a3e',
      celulas: [
        [0, 0, 0],
        [0, 0, 1],
        [1, 0, 0],
        [1, 1, 0],
      ],
    },
    {
      id: 'p6',
      nome: 'Peça 6',
      cor: '#a3271f',
      celulas: [
        [0, 0, 0],
        [0, 0, 1],
      ],
    },
  ],
  bridges = [
    [
      'Cinco pessoas sentam em uma mesa redonda. Só girar a mesa não muda a ordem. Quantas ordens diferentes há?',
      '24',
      '120',
      'Uma pessoa fica parada. As outras quatro se arrumam de 4 × 3 × 2 × 1 = 24 jeitos.',
    ],
    [
      'Com 0, 1 e 2, sem repetir, quantas senhas de dois algarismos começam com 0?',
      '2',
      '3',
      'Depois do 0, só podem vir o 1 ou o 2.',
    ],
    [
      'Debinha e mais 4 pessoas vão formar duplas. Quantas duplas não têm Debinha?',
      '6',
      '12',
      'Sobram 4 pessoas. 4 × 3 = 12 conta cada dupla duas vezes: são 6.',
    ],
    [
      'De 1 a 12, quantos números são múltiplos de 3 ou de 4?',
      '6',
      '7',
      'São 3, 4, 6, 8, 9 e 12. O 12 está nas duas listas e conta uma vez.',
    ],
    [
      'Quatro caixas recebem 13 fichas. O que acontece sempre?',
      'Alguma tem 4 ou mais',
      'Todas têm pelo menos 3',
      'Com até 3 fichas em cada caixa, só caberiam 12.',
    ],
    [
      'Oito colegas se cumprimentam, uma vez cada dupla. Quantos cumprimentos há?',
      '28',
      '56',
      'Cada um cumprimenta 7: 8 × 7 = 56. Cada cumprimento foi contado duas vezes: 56 ÷ 2 = 28.',
    ],
    [
      'Dizem: “n² é sempre maior que n, a partir do 1.” Que número mostra que a frase é falsa?',
      '1',
      '2',
      '1 × 1 = 1, que é igual, e não maior.',
    ],
    [
      'Que frase diz o contrário de “Todos chegaram cedo”?',
      'Alguém não chegou cedo',
      'Ninguém chegou cedo',
      'Basta uma pessoa não chegar cedo para a frase ser falsa.',
    ],
    [
      'Cinco copos estão para cima. Em cada jogada, você vira dois. Dá para deixar todos para baixo?',
      'Não',
      'Sim',
      'Os copos para cima aumentam 2, diminuem 2 ou ficam iguais. De 5, que é ímpar, nunca chegam a 0.',
    ],
    [
      'Cada jogada troca dois números pela diferença deles. A soma do começo é 19. O último número pode ser 4?',
      'Não',
      'Sim',
      'Cada jogada tira da soma duas vezes o menor número, que é par. De 19, ela continua ímpar.',
    ],
    [
      'Você está no 8 e pula de 5 em 5, para os dois lados. Dá para chegar ao 24?',
      'Não',
      'Sim',
      '24 − 8 = 16, e 16 não é múltiplo de 5.',
    ],
    [
      'Você tem uma tira de 20 cm e outra de 30 cm. Qual é o maior pedaço que corta as duas sem sobra?',
      '10 cm',
      '5 cm',
      'O 10 cabe 2 vezes em 20 e 3 vezes em 30. Depois dele, só o 20 divide 20, e ele não divide 30.',
    ],
    [
      'Uma coleção perde a metade e, depois, a metade do que sobrou. Que parte sobra?',
      '1/4',
      'Nada',
      'A segunda metade é só do que sobrou: metade de 1/2 é 1/4.',
    ],
    [
      'Um aplicativo cobra R$ 5 fixos e R$ 3 por viagem. Outro cobra R$ 7 fixos e R$ 3 por viagem. Quando os dois custam o mesmo?',
      'Nunca',
      'Com 2 viagens',
      'Os dois sobem R$ 3 por viagem. A diferença é sempre R$ 2.',
    ],
    [
      'A área de um quadrado é 49 cm². Quantos valores servem para o lado?',
      'Um',
      'Dois',
      '7 × 7 e (−7) × (−7) dão 49, mas um lado não mede −7 cm.',
    ],
    [
      'Qual é o menor valor de (x + 2)² + 7?',
      '7',
      '9',
      'O quadrado nunca é negativo. Com x = −2 ele vale 0, e sobra 7.',
    ],
    [
      'Você usa o dobro de máquinas iguais pela metade do tempo. O que acontece com a produção?',
      'Não muda',
      'Dobra',
      'O dobro de máquinas faria o dobro. Na metade do tempo, sai a metade disso: a mesma produção.',
    ],
    [
      'Um preço tem 10% de desconto e, depois, mais 20%. De quanto é o desconto no total?',
      '28%',
      '30%',
      'De R$ 100 vai para R$ 90, e de R$ 90 vai para R$ 72. São R$ 28 a menos.',
    ],
    [
      'Que ponto fica bem no meio de (−2, 1) e (6, 5)?',
      '(2, 3)',
      '(4, 2)',
      'De −2 até 6, o meio é 2. De 1 até 5, o meio é 3.',
    ],
    [
      'Um poste de 2 m faz sombra de 3 m. No mesmo momento, outro faz sombra de 9 m. Qual é a altura do outro?',
      '6 m',
      '13,5 m',
      'A sombra é 3 vezes maior, e a altura também: 3 × 2 = 6 m.',
    ],
    [
      'Um segmento liga o meio de dois lados de um triângulo. O terceiro lado mede 18. Quanto mede o segmento?',
      '9',
      '6',
      'O triângulo menor tem a metade de cada lado: 18 ÷ 2 = 9.',
    ],
    [
      'Dois retângulos têm os quatro ângulos retos. Isso basta para terem a mesma forma?',
      'Não',
      'Sim',
      'Um quadrado e um retângulo de 1 por 3 têm os mesmos ângulos e formas diferentes.',
    ],
    [
      'O lado de um quadrado fica 3 vezes maior. A área fica quantas vezes maior?',
      '9',
      '3',
      'A largura cresce 3 vezes e a altura também: 3 × 3 = 9.',
    ],
    [
      'Só o raio de um cilindro dobra. O que acontece com o volume?',
      'Fica 4 vezes maior',
      'Fica 2 vezes maior',
      'A base usa raio × raio: 2 × 2 = 4. A altura não mudou.',
    ],
    [
      'Um bloco cheio de 3 × 2 × 2 e outro de 3 × 1 × 2 têm a mesma vista de frente. Quantos cubos o primeiro tem a mais?',
      '6',
      '3',
      'A fileira de trás tem 3 colunas com 2 cubos: 3 × 2 = 6.',
    ],
  ],
  prompts = [
    'Deixe uma pessoa parada. De quantos jeitos as outras se arrumam?',
    'Escreva as senhas: o 0 e mais um algarismo. Quais sobram?',
    'Tire Debinha. Liste as duplas com as outras quatro pessoas.',
    'Escreva as duas listas. Algum número aparece nas duas?',
    'Tente fugir: ponha no máximo 3 em cada caixa. Cabem as 13?',
    '8 × 7 conta o mesmo cumprimento quantas vezes?',
    'Calcule 1 × 1 e 2 × 2. Em qual deles o resultado não é maior?',
    'Só uma pessoa se atrasou. A frase “Todos chegaram cedo” ainda vale?',
    'Jogue e anote quantos ficam para cima: 5, 3, 1… O 0 aparece?',
    'Troque 5 e 2 por 3. Quanto a soma diminuiu? É um número par ou ímpar?',
    'Pule a partir do 8: 13, 18… O 24 aparece?',
    'O 5 dá certo. Teste um pedaço maior que também divida 20 e 30.',
    'Comece com 8 peças. Tire a metade. Depois tire a metade do que sobrou.',
    'Calcule os dois preços com 1 viagem e com 2. A diferença mudou?',
    'Que números, vezes eles mesmos, dão 49? Todos podem ser uma medida?',
    'Teste x = 0, x = −1 e x = −2.',
    'Uma máquina faz 10 peças por hora. Compare 1 máquina em 2 horas com 2 máquinas em 1 hora.',
    'Comece com R$ 100. Tire 10%. Depois tire 20% do que sobrou.',
    'De −2 até 6, que número fica no meio?',
    '9 m é quantas vezes 3 m? Faça o mesmo com a altura.',
    'O segmento sai do meio de um lado. O triângulo menor tem que parte desse lado?',
    'Compare um quadrado com um retângulo de 1 por 3. Os ângulos são iguais? E a forma?',
    'Um quadrado de lado 1 passa a ter lado 3. Quantos quadradinhos cabem nele?',
    'A base é um círculo: π × raio × raio. O raio entra quantas vezes?',
    'Calcule 3 × 2 × 2 e 3 × 1 × 2.',
  ]
function menu() {
  send({ type: 'stopNarration' })
  if (library.open) library.close()
  const home = get('trail'),
    recent = book.recent?.[0]
  const total = games.reduce((n, _, g) => n + totalDone(g), 0)
  const next = recent != null && isActive(recent) ? recent : games.findIndex((_, j) => isActive(j))
  const focus = next < 0 ? (recent ?? 24) : next
  const action = next < 0 ? 'Jogar de novo' : book.last[focus] ? 'Continuar' : 'Começar'
  get('play').hidden = true
  home.hidden = false
  document.body.dataset.theme = 0
  if (location.hash)
    try {
      history.replaceState(null, '', location.pathname + location.search)
    } catch {}
  home.innerHTML = `<div class="mapTop"><div><strong>Matemática · Arquiteto · Avançado</strong><h1>Mapa de atividades</h1></div>
 <button id="goMap" onclick="resumeGame(${focus})"><img src="${pics[next < 0 ? 2 : 1]}" alt=""><span>${next < 0 ? 'Rever · ' + (focus + 1) : action + ' · ' + (focus + 1)}<br><b>${games[focus][0]}</b></span>➜</button>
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
   .map(
     (ids) =>
       '<i class="' +
       (ids.every(complete) ? 'earned' : ids.some(complete) ? 'partial' : '') +
       '">★</i>',
   )
   .join('')}</span></span><span>${title}</span></button>`
   })
   .join('')}</div></section>`,
   )
   .join('')}</div><div class="mapFoot"></div>`
  finishFlags()
  home.scrollTop = mapY
  if (game >= 0) home.querySelectorAll('.stop')[game].focus({ preventScroll: true })
}
const get = (id) => document.getElementById(id),
  range = (n) => Array.from({ length: n }, (_, j) => j),
  islands = [
    'Contagem e dados',
    'Lógica e invariantes',
    'Números e álgebra',
    'Modelos e medidas',
    'Geometria e espaço',
  ],
  library = get('library')
let port,
  narracao = false
const activeLabs = new Set()
function send(message) {
  port.postMessage(message)
}
let book = { last: {}, done: {}, notes: {}, draft: {} },
  mapY = 0,
  game = -1,
  id,
  D,
  S,
  ans,
  ready,
  detail,
  options,
  win = false,
  review = false

const complete = (k) => !!book.done[k],
  rounds = (g) => games[g].slice(1, 4),
  totalDone = (g) => rounds(g).filter((r) => r.every(complete)).length,
  all = (g) => rounds(g).flat(),
  esc = (s) =>
    String(s ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('"', '&quot;')
function save() {
  if (game >= 0 && id != null) book.draft[id] = { S, ans }
  send({ type: 'save', book })
}
function say(t) {
  if (narracao) send({ type: 'narrate', text: t.slice(0, 2000) })
}
function readMap() {
  say(
    'Matemática. Arquiteto. Avançado. ' +
      get('goMap').innerText +
      '. Ou escolha um dos vinte e cinco jogos.',
  )
}
function speak(one) {
  readQuestion(one)
}
function msg(s, p = 0) {
  get('normal').textContent = ask()
  const f = get('feedback')
  f.hidden = s === ask()
  f.textContent = f.hidden ? '' : s
  f.className = p === 2 ? 'good' : ''
  updateSpeech()
  get('zappy').src = pics[p]
}
function repeatQ() {
  msg(ask(), 1)
}
// Os textos usam os números da tela. “{base}” é um valor do quadro, “{base/100}” é uma conta com ele,
// “{partA|hora|horas}” concorda com a quantidade e “{r}” é o número que a criança respondeu.
function calc(text, board = S) {
  const value = (key) => {
      if (key === 'r') return number(ans)
      const found = key.split('.').reduce((o, k) => o?.[k], board)
      return found === undefined ? Number(key) : Number(found)
    },
    product = (part) =>
      part
        .split(/(?=[*/%])/)
        .reduce(
          (total, x) =>
            x[0] === '*'
              ? total * value(x.slice(1))
              : x[0] === '/'
                ? total / value(x.slice(1))
                : x[0] === '%'
                  ? total % value(x.slice(1))
                  : value(x),
          1,
        )
  return text
    .split(/(?=[+-])/)
    .reduce(
      (total, x) =>
        x[0] === '-' ? total - product(x.slice(1)) : total + product(x.replace('+', '')),
      0,
    )
}
function fill(text, board = S) {
  return String(text ?? '').replace(
    /\{([^{}|]+)(?:\|([^{}|]+)\|([^{}|]+))?\}/g,
    (_, key, one, many) => {
      if (typeof board[key] === 'string') return board[key]
      if (typeof board[key] === 'boolean') return board[key] ? 'V' : 'F'
      if (key[0] === '^') return raised(board[key.slice(1)])
      const n = calc(key, board)
      return fmt(n).replace('-', '−') + (one ? ' ' + (Math.abs(n) === 1 ? one : many) : '')
    },
  )
}
const raised = (n) => [...String(n)].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('')
const ask = () => fill(D.q)
// Os números do desenho. Quando a pergunta não traz todos, eles vêm em `n`.
const nums = () => D.n || (D.q.replace(/\.(?=\d{3}\b)/g, '').match(/\d+/g) || []).map(Number)
const hintPair = () => (D.d || []).map((t) => fill(t))
// O engano desta resposta: primeiro os previstos, depois o que a conta da criança mostra.
function ownSlip() {
  const n = number(ans),
    known = D.x?.find(([v]) => v === ans || Math.abs(calc(v) - n) < 1e-6),
    local = known ? fill(known[1]) : localSlip()
  if (local) return local
  if (!options.length && !Number.isFinite(n))
    return 'Escreva só o número. Vale usar vírgula ou fração, como 1/2.'
  if (D.t === 'probabilidade' && D.q.includes('fração') && !String(ans).includes('/'))
    return 'Escreva a chance como fração, com a barra: 2/5, por exemplo.'
  return fill(D.m)
}
// Errar ensina aos poucos: só o engano, depois a explicação inteira, depois o próximo passo.
// A mesma frase nunca aparece duas vezes seguidas.
function teach(reply) {
  const [first, second] = hintPair(),
    // Sem um engano previsto, o servidor só diz “acima” ou “abaixo”: isso não ensina.
    slip = reply && !reply.startsWith('Seu valor ficou') ? reply : ownSlip(),
    whole = ([32, 33].includes(D.i) && D.lab ? fill(D.e) : labExplanation()) || fill(D.e) || second,
    fresh = !!slip && !S.slips?.includes(slip)
  S.wrong = (S.wrong || 0) + 1
  const turn =
    S.wrong === 2
      ? [whole, slip]
      : fresh
        ? [slip]
        : [
            [second, whole, first],
            [whole, first, second],
            [first, second, whole],
          ][S.wrong % 3]
  if (fresh) S.slips = [...(S.slips || []), slip].slice(-9)
  S.told = [...turn, first, second, whole, slip].find((t) => t && t !== S.told)
  save()
  msg(S.told)
}
function forgetSlips() {
  delete S.wrong
  delete S.slips
  delete S.told
  delete S.mixed
}
// O botão fica sempre ligado. Quando falta algo, ele diz o quê.
function missing() {
  if (D.so) return ''
  if (openQ())
    return String(ans).trim() ? '' : 'Escreva sua ideia ou toque em “Expliquei em voz alta”.'
  if (D.kind === 'ordering') {
    const left = D.order.length - (S.seq?.length || 0)
    return left
      ? 'Toque em todos os passos. Ainda ' + (left > 1 ? 'faltam ' : 'falta ') + left + '.'
      : ''
  }
  if (D.kind === 'pieces') {
    const k = pieces.findIndex((_, j) => !S.ar?.includes(j + 1))
    return k < 0 ? '' : 'Falta colocar a peça ' + (k + 1) + '.'
  }
  // São dois valores: o que já foi achado na pergunta anterior não vale de novo.
  if (D.i === 33 && D.transfer && passed(id - 1) && number(ans) === number(book.draft[id - 1]?.ans))
    return 'O ' + ans + ' você já achou. Procure o outro.'
  if (String(ans).trim()) return ''
  if (options.length) return 'Escolha uma resposta antes de conferir.'
  return D.label?.endsWith('?')
    ? 'Falta responder: “' + D.label + '”'
    : 'Escreva sua resposta antes de conferir.'
}
let replay = false,
  redone = new Set(),
  fresh = new Set()
book.retests ??= {}
function isActive(g) {
  return totalDone(g) < 3 || !!book.retests[g] || !book.notes[g]?.solved
}
function storeReplay() {
  if (replay) book.retests[game] = { done: [...redone], visited: [...fresh] }
}
function revisit(k) {
  enter(k, replay && !fresh.has(k))
}

function passed(k) {
  return replay ? redone.has(k) : complete(k)
}
function jump(j) {
  const cases = rounds(game)[j]
  if (cases.includes(id)) return
  const k = cases.find((x) => !passed(x)) ?? cases[0]
  revisit(k)
  get('progress').querySelectorAll('button')[j].focus({ preventScroll: true })
}
function resumeGame(g) {
  if (!get('trail').hidden) mapY = get('trail').scrollTop
  game = g
  const session = book.retests[g]
  replay = !!session
  redone = new Set(session?.done)
  fresh = new Set(session?.visited)
  const saved = book.last[g]?.id,
    first = all(g).includes(saved) && !passed(saved) ? saved : all(g).find((k) => !passed(k))
  if (first == null) {
    enter(all(g).at(-1))
    win = true
    draw()
    diary(true)
  } else revisit(first)
}
function replayGame() {
  replay = true
  redone.clear()
  fresh.clear()
  enter(all(game)[0], true)
}
function lastStep() {
  return all(game).every(passed)
}
function proceed() {
  if (lastStep()) return diary(true)
  const list = all(game)
  revisit(
    list
      .slice(list.indexOf(id) + 1)
      .concat(list)
      .find((k) => !passed(k)),
  )
}
function enter(k, reset = false) {
  send({ type: 'stopNarration' })
  library.close()
  id = k
  D = data[k]
  if (replay) {
    fresh.add(id)
    storeReplay()
  }
  const draft = reset ? null : book.draft[k]
  S = draft?.S || initialBoard(k, reset)
  if (!draft) {
    delete S.reviewed
    delete S.lacking
    delete S.asked
    forgetSlips()
  }
  ans = draft?.ans ?? ''
  win = review = false
  book.last[game] = { id }
  book.recent = [game]
  save()
  get('trail').hidden = true
  get('play').hidden = false
  get('play').classList.remove('showMore')
  document.body.dataset.theme = Math.floor(game / 5)
  get('no').textContent = game + 1
  get('nameTitle').textContent = games[game][0]
  get('play').classList.remove('dense')
  repeatQ()
  draw()
  document.querySelector('article').scrollTop = 0
  mobileCheck()
  get('normal').setAttribute('tabindex', '-1')
  get('normal').focus({ preventScroll: true })
}
function again() {
  resetTest()
}
function openBox(html) {
  library.innerHTML =
    '<div class="panel"><button class="dismiss" aria-label="Fechar" onclick="library.close()">×</button>' +
    html +
    '</div>'
  library.showModal()
  library.scrollTop = 0
}
function adult() {
  openBox(
    '<h2>Para acompanhar</h2><p>Leia a pergunta, teste no quadro e responda. Mude uma coisa por vez e compare com o teste guardado no diário. Dá para explicar em voz alta.</p><h3>Desafio final</h3><p>' +
      games[game][4] +
      '</p><p>' +
      all(game).filter(complete).length +
      ' de ' +
      all(game).length +
      ' etapas concluídas. Nas respostas escritas, a própria criança compara e marca o que já fez.</p><button onclick="library.close()">Voltar</button>',
  )
}
function restoreBackup() {
  const n = book.notes[game]
  if (n?.backup?.id === id) {
    book.draft[id] = structuredClone(n.backup)
    delete n.backup
    enter(id)
  }
}
function restoreTest(j) {
  const r = book.notes[game].tests[j]
  if (r.id !== id) return
  book.draft[r.id] = structuredClone(r)
  enter(r.id)
}
function diary(end = false) {
  book.notes[game] ??= {}
  const n = book.notes[game]
  openBox(
    '<h2>' +
      (end ? 'Desafio final' : 'Diário de testes') +
      '</h2><p>' +
      games[game][0] +
      '</p>' +
      (end ? bridge() + '<details><summary>Consultar o diário de testes</summary>' : '') +
      '<div id=records>' +
      snapshots() +
      '</div>' +
      ['O que eu vou tentar', 'Outra estratégia que testei', 'Qual funciona melhor? Conte por quê.']
        .map(
          (t, j) =>
            '<label>' +
            t +
            '<textarea maxlength="750" oninput="book.notes[game][' +
            j +
            ']=this.value;save()">' +
            esc(n[j]) +
            '</textarea></label>',
        )
        .join('') +
      '<small>Registro opcional neste navegador. Você também pode explicar em voz alta.</small>' +
      (end ? '</details>' : '') +
      '<div class="flex"><button onclick="library.close();' +
      (end ? 'menu()' : '') +
      '">' +
      (end ? 'Mapa' : 'Voltar ao teste') +
      '</button>' +
      (end ? '<button onclick="solveAgain()">Jogar de novo</button>' : '') +
      (end && game < 24
        ? '<button class="purple" onclick="library.close();resumeGame(game+1)">Próximo jogo →</button>'
        : '') +
      '</div>',
  )
  if (end) syncFinal()
}
function openLab() {
  if (activeLabs.has(id)) send({ type: 'lab', id })
}
function draw() {
  options = D.o
  ready = ''

  detail = (win && S.labFeedback) || D.e || ''
  let art = revisedTool()
  if (D.i === 137 && D.j === 0 && pieces[S.v || 0].celulas.length > 1)
    art += flex(btn(S.rot ? 'Vista inicial' : 'Girar 180°', 'edit({rot:!S.rot})', S.rot))
  const r = rounds(game),
    idx = r.findIndex((a) => a.includes(id)),
    list = r[idx]
  get('progress').innerHTML =
    '<div class="stars" role="group" aria-label="Rodada ' +
    (idx + 1) +
    ' de 3">' +
    r
      .map(
        (a, j) =>
          '<button type="button" onclick="jump(' +
          j +
          ')" aria-label="Rodada ' +
          (j + 1) +
          (a.every(passed) ? ', concluída' : '') +
          '" aria-current="' +
          (idx === j ? 'step' : 'false') +
          '" class="orb ' +
          (idx === j ? 'current ' : '') +
          (a.every(passed) ? 'won' : '') +
          '"><svg viewBox="0 0 24 24"><path d="m12 2 3.1 6.4 7 1-5.1 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5.1-5 7-1Z"/></svg></button>',
      )
      .join('<i></i>') +
    '</div>'
  get('board').innerHTML = art
  get('board').inert = win || review
  get('play').dataset.topic = D.i
  get('board').classList.toggle('studyPairs', false)
  get('question').innerHTML =
    '<span class="roundLabel">Rodada ' +
    (idx + 1) +
    ' de 3</span><span class="caseLabel">' +
    (D.transfer ? 'Novo caso' : D.lab ? 'Laboratório' : 'Etapa') +
    ' ' +
    (list.indexOf(id) + 1) +
    ' de ' +
    list.length +
    '</span>'
  get('instruction').textContent = win
    ? detail
    : review
      ? 'Compare com a resposta possível e marque cada parte.'
      : openQ() && D.pede
        ? ''
        : (!D.so && D.label) ||
          {
            ordering: 'Toque nos passos em ordem. Toque de novo para retirar.',
            pieces: 'Use todas as peças. Confira as duas camadas.',
            justification: 'Conte com as suas palavras.',
          }[D.kind] ||
          (D.so
            ? 'Responda aqui.'
            : options.length
              ? 'Escolha sua resposta.'
              : 'Qual é sua resposta?')
  get('answer').innerHTML = win
    ? '<strong class="ok">✓ ' +
      esc(openQ() ? 'Ideia guardada' : ans || 'Montagem conferida') +
      '</strong>'
    : openQ()
      ? askedFields() +
        '<textarea id="written" placeholder="Minha ideia…" aria-label="Minha explicação" oninput="ans=this.value;save()">' +
        esc(ans) +
        '</textarea>' +
        (review ? sample() : '')
      : D.so
        ? askedFields()
        : options.length
          ? options
              .map(
                (x, j) =>
                  '<button class="' +
                  (ans === x ? 'on' : '') +
                  '" onclick="choose(' +
                  j +
                  ')">' +
                  x +
                  '</button>',
              )
              .join('')
          : D.kind === 'pieces'
            ? pieceButtons()
            : D.kind === 'ordering'
              ? ''
              : '<input id="num" autocomplete="off" inputmode="text" placeholder="Número ou fração" aria-label="Resposta" value="' +
                esc(ans) +
                '" oninput="ans=this.value;save()" onkeydown="if(event.key===\'Enter\')verify()">'
  get('play').classList.toggle('reviewMode', review && !win)
  get('play').classList.toggle('assembling', D.kind === 'pieces')
  get('tray').innerHTML = '<button class="purple" onclick="diary()">✎ Diário de testes</button>'
  get('answer').classList.toggle(
    'long',
    !win &&
      (!!D.pede || options.some((x) => x.length > 17 || x.split(' ').some((w) => w.length > 9))),
  )
  if (D.lab && activeLabs.has(id))
    get('tray').insertAdjacentHTML('beforeend', btn('Continuar no laboratório', 'openLab()'))
  enhance()
  enrich()
  addReadouts()
  addLiveTools()
  finishStage()
  fitBoard()
  get('check').classList.toggle('advancing', win || review)
  get('check').textContent = win
    ? lastStep()
      ? 'Desafio final →'
      : 'Continuar →'
    : review
      ? 'Revisei'
      : openQ()
        ? 'Comparar'
        : 'Conferir'
  get('check').setAttribute('aria-label', get('check').textContent.replace(' →', ''))
  mobileCheck()
}
function choose(j) {
  ans = options[j]
  repeatQ()
  save()
  draw()
  get('answer').children[j].focus({ preventScroll: true })
  mobileCheck()
}
function edit(o) {
  if (D.i === 103 && o.size && S.idx >= o.size) o.idx = o.size - 1
  if ('a' in o || 'b' in o) {
    if (D.i === 8) o.tricks = []
  }
  if ('bottom' in o || 'tops' in o) o.ban = []
  if ('target' in o && D.i === 83) o.dice = []
  const board = get('board'),
    active = document.activeElement,
    idx = Array.from(board.querySelectorAll('button')).indexOf(active),
    pos = document.querySelector('article').scrollTop
  const prior = D.lab ? JSON.stringify(native()) : ''
  Object.assign(S, o)
  if (!('unfold' in o)) S.unfold = false
  if (review) {
    review = false
    S.reviewed = []
    S.lacking = []
  }
  if (!openQ() && D.lab && prior !== JSON.stringify(native())) {
    delete S.labFeedback
    forgetSlips()
    if (ans !== '') {
      S.previous = ans
      ans = ''
    }
  }
  S.touched = true
  win = false
  repeatQ()
  draw()
  save()
  board.querySelectorAll('button')[idx]?.focus({ preventScroll: true })
  document.querySelector('article').scrollTop = pos
}
function showHint() {
  if (!win && !review) {
    S.helped = true
    save()
    learnHint()
  } else msg(win ? detail : 'Leia a resposta possível e marque o que a sua ideia já tem.')
}
function number(x) {
  const s = String(x).trim().replaceAll('−', '-').replace(',', '.')
  if (!/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:\s*\/\s*\d+)?$/.test(s)) return NaN
  const [a, b = 1] = s.split('/')
  return +a / +b
}
function verify() {
  if (get('play').inert) return
  if (win) return proceed()
  if (ready) return msg(ready)
  const wrong = (openQ() || D.so) && askedMistake(),
    gap = wrong || missing() || (D.prova && proofMistake())
  if (gap) {
    get('answer').scrollIntoView({ block: 'nearest' })
    return msg(gap)
  }
  if (openQ()) {
    if (!review) {
      S.firstTry ??= String(ans)
      review = true
      draw()
      msg('Compare a sua ideia com a resposta possível. Depois marque cada parte.')
      get('answer').scrollIntoView({ block: 'start' })
      return
    }
    const part = reviewGap()
    if (part) return msg(part)
    detail = S.labFeedback = D.e
  } else if (D.so) ans = D.pede.map(({ l }, k) => l + ' ' + S.asked[k]).join(' · ')
  else if (D.kind === 'ordering') ans = 'Ordem conferida'
  else if (!D.lab && D.kind !== 'pieces' && !options.length) {
    if (String(ans).trim().length > 40) return msg('Use uma forma mais curta para a resposta.')
    if (!Number.isFinite(number(ans)))
      return msg('Escreva um número ou uma fração, como 3/4. Embaixo da fração não pode ter zero.')
  }
  // Nas frases “vale sempre”, o quadro acompanha o n da resposta.
  if (D.i === 32 || D.i === 33) {
    const n = number(ans)
    if (Number.isInteger(n) && n >= 0 && n <= 50) S.value = n
  }
  const placement =
    D.kind === 'pieces'
      ? pieces.map((_, j) => S.ar.flatMap((v, i) => (v === j + 1 ? [i] : [])))
      : []
  const answer =
    D.kind === 'ordering'
      ? JSON.stringify(S.seq)
      : D.kind === 'numeric' || (D.lab && !openQ() && !D.so && !options.length)
        ? normalizedAnswer()
        : String(ans).trim()
  get('play').inert = true
  get('check').textContent = 'Conferindo…'
  send({
    type: 'submit',
    id,
    answer,
    pieces: placement,
    labState: D.lab ? native() : undefined,
    helped: !!S.helped,
  })
}
function result({ error, passed: accepted, lab: attempt, feedback }) {
  get('play').inert = false
  if (error || !accepted) {
    draw()
    if (error) return msg('Não consegui salvar. Confira a conexão e tente novamente.')
    return teach(feedback)
  }
  if (attempt) activeLabs.add(id)
  if (!openQ()) S.labFeedback = (D.lab && labExplanation()) || feedback || fill(D.e)
  const earned =
    !passed(id) &&
    rounds(game)
      .find((a) => a.includes(id))
      .every((k) => k === id || passed(k))
  book.done[id] = true
  if (replay) {
    redone.add(id)
    storeReplay()
    if (lastStep()) {
      delete book.retests[game]
      replay = false
    }
  }
  win = true
  save()
  draw()
  document.querySelector('.side').scrollIntoView({ block: 'nearest' })
  msg(
    lastStep()
      ? 'Três estrelas! Agora vem o desafio final.'
      : earned
        ? 'Estrela conquistada! Continue para a próxima rodada.'
        : openQ()
          ? 'Ideia guardada! Continue.'
          : 'Certo! Veja a explicação ao lado.',
    2,
  )
}
const sum = (a) => a.reduce((s, v) => s + v, 0),
  flex = (h) => '<div class="flex">' + h + '</div>',
  big = (h) => '<div class="formula">' + h + '</div>',
  btn = (h, f, on = false, at = '') =>
    '<button ' + at + ' onclick="' + f + '" class="' + (on ? 'on' : '') + '">' + h + '</button>',
  panel = (t, h, b = '') => '<div class="viz"><div class="cap">' + t + '</div>' + h + '</div>' + b,
  svg = (h) => '<svg class="model" viewBox="0 0 400 190" aria-hidden="true">' + h + '</svg>',
  line = (x, y, X, Y, c = 'var(--berry)', w = 3) =>
    '<path d="M' +
    x +
    ' ' +
    y +
    'L' +
    X +
    ' ' +
    Y +
    '" stroke="' +
    c +
    '" stroke-width="' +
    w +
    '" stroke-linecap="round"/>',
  txt = (x, y, t) => '<text x="' + x + '" y="' + y + '" text-anchor="middle">' + t + '</text>',
  step = (k, l, v, min, max, d = 1) =>
    flex(
      btn(
        '−',
        'edit({' + k + ':' + (v - d) + '})',
        false,
        (v <= min ? 'disabled ' : '') + 'aria-label="Diminuir ' + l + '"',
      ) +
        '<b>' +
        l +
        ' ' +
        fmt(v) +
        '</b>' +
        btn(
          '+',
          'edit({' + k + ':' + (v + d) + '})',
          false,
          (v >= max ? 'disabled ' : '') + 'aria-label="Aumentar ' + l + '"',
        ),
    ),
  dots = (n, c = 0, lab = '') =>
    range(n)
      .map((j) => '<span class="bead c' + c + '">' + lab + '</span>')
      .join(''),
  strip = (n, k = 'pa', weights = range(n).map(() => 1)) =>
    '<div class="strip2">' +
    weights
      .map((w, j) =>
        btn(
          '',
          "mark('" + k + "'," + j + ')',
          S[k]?.includes(j),
          'aria-label="Parte ' +
            (j + 1) +
            ' de ' +
            n +
            '" aria-pressed="' +
            !!S[k]?.includes(j) +
            '" style="flex:' +
            w +
            '"',
        ),
      )
      .join('') +
    '</div>',
  grid = (w, h, f) =>
    '<div class="lattice" style="--n:' +
    w +
    '">' +
    range(w * h)
      .map(f)
      .join('') +
    '</div>'
