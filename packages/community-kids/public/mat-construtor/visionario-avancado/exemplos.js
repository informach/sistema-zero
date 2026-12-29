// O “Ver exemplo” de cada jogo, na ordem do mapa. Quem mostra é o `comum.js`; o desenho é o do jogo.
// `como` é a etapa que empresta o desenho; `tela` é o que muda nele a cada passo.
const exemplos = [
  {
    como: 6,
    q: 'Quanto vale na base 10 o número 1101 da base 2?',
    r: '13',
    dados: {
      quadro: 'contas',
      contas: [
        'Cada casa vale o dobro da vizinha',
        ['Casa', 'Vale'],
        [
          ['4 casas', '8, 4, 2 e 1'],
          ['Casas do 8 e do 4', '8 + 4 = 12'],
          ['Mais a casa do 1', '12 + 1 = 13'],
        ],
      ],
    },
    passos: [
      {
        fala: 'Na base 2, da direita para a esquerda, as casas valem 1, 2, 4 e 8.',
        tela: { k: 0 },
      },
      { fala: 'Há 1 nas casas do 8 e do 4: 8 + 4 = 12. A casa do 2 está com 0.', tela: { k: 1 } },
      { fala: 'Falta a casa do 1: 12 + 1 = 13.', tela: { k: 2 }, fim: true },
    ],
  },
  {
    como: 14,
    q: 'Um número deixa resto 9 na divisão por 15. Que resto ele deixa na divisão por 5?',
    r: '4',
    dados: { ns: [9, 15, 5] },
    passos: [
      { fala: 'Cada grupo de 15 se reparte em 3 grupos de 5, sem sobra.', tela: { v: 1 } },
      { fala: 'Isso vale para qualquer quantidade de grupos de 15.', tela: { v: 3 } },
      { fala: 'Só importam os 9 que sobraram: 9 = 5 + 4. O resto é 4.', tela: { v: 0 }, fim: true },
    ],
  },
  {
    como: 29,
    q: 'Um sapo sai do 0. Cada pulo é de 6 para a frente ou de 9 para trás. Ele consegue chegar ao 10?',
    r: 'não',
    dados: {
      quadro: 'contas',
      contas: [
        'Todos se dividem por 3?',
        ['Número', 'Conta'],
        [
          ['O pulo de 6', '6 = 2 × 3'],
          ['O pulo de 9', '9 = 3 × 3'],
          ['O 10', '10 = 3 × 3 + 1'],
        ],
      ],
    },
    passos: [
      {
        fala: 'O 6 se divide por 3. Um pulo de 6 sai de um múltiplo de 3 e cai em outro.',
        tela: { k: 0 },
      },
      {
        fala: 'O 9 também se divide por 3. Então o sapo só pisa em múltiplos de 3.',
        tela: { k: 1 },
      },
      { fala: 'O 10 deixa resto 1 por 3. A resposta é não.', tela: { k: 2 }, fim: true },
    ],
  },
  {
    como: 43,
    q: 'Uma jarra tem 6 litros de suco puro. Você tira 3 litros, completa com água e mistura. Faz isso 2 vezes. Quantos litros de suco puro ficam?',
    r: '1,5',
    dados: { ns: [6, 3] },
    passos: [
      { fala: 'No começo, os 6 litros são de suco puro.', tela: { v: 0 } },
      { fala: 'Na primeira vez sai metade. Ficam 6 ÷ 2 = 3 litros de suco.', tela: { v: 1 } },
      {
        fala: 'Na segunda vez sai metade de novo: 3 ÷ 2 = 1,5 litro de suco.',
        tela: { v: 2 },
        fim: true,
      },
    ],
  },
  {
    como: 56,
    q: 'Dois números somam 10 e se multiplicam dando 21. Quanto dá a soma dos quadrados deles?',
    r: '58',
    dados: {
      quadro: 'contas',
      contas: [
        'Use o quadrado da soma',
        ['Parte', 'Conta'],
        [
          ['O quadrado da soma', '10 × 10 = 100'],
          ['Dois produtos', '2 × 21 = 42'],
          ['Os dois quadrados', '100 − 42 = 58'],
        ],
      ],
    },
    passos: [
      {
        fala: 'O quadrado da soma é 10 × 10 = 100. Dentro dele estão os dois quadrados.',
        tela: { k: 0 },
      },
      { fala: 'Também estão dois produtos iguais: 2 × 21 = 42.', tela: { k: 1 } },
      { fala: 'Tire os produtos: 100 − 42 = 58.', tela: { k: 2 }, fim: true },
    ],
  },
  {
    como: 65,
    q: 'Para qual valor de k a equação x² − 4x + k = 0 tem uma raiz só?',
    r: '4',
    dados: { par: [-4, 0, 12, -2, 6], ini: 1 },
    passos: [
      { fala: 'Com k = 1, a curva corta o eixo x em 2 pontos: são duas raízes.', tela: { v: 1 } },
      { fala: 'Com k = 6, ela fica toda acima do eixo: nenhuma raiz.', tela: { v: 6 } },
      {
        fala: 'x² − 4x + 4 é (x − 2)². A curva só encosta no eixo quando k vale 4.',
        tela: { v: 4 },
        fim: true,
      },
    ],
  },
  {
    como: 86,
    q: 'Quantos números inteiros x têm o quadrado menor que 10?',
    r: '7',
    dados: {
      quadro: 'contas',
      contas: [
        'O quadrado tem de ficar abaixo de 10',
        ['Teste', 'Conta'],
        [
          ['x = 3', '3 × 3 = 9: serve'],
          ['x = 4', '4 × 4 = 16: não serve'],
          ['De −3 a 3', '3 + 1 + 3 = 7'],
        ],
      ],
    },
    passos: [
      { fala: 'Teste os positivos. O 3 serve: 3 × 3 = 9.', tela: { k: 0 } },
      { fala: 'O 4 já passa: 4 × 4 = 16.', tela: { k: 1 } },
      {
        fala: 'Os negativos também servem, e o 0. São 3 + 1 + 3 = 7 números.',
        tela: { k: 2 },
        fim: true,
      },
    ],
  },
  {
    como: 90,
    q: 'Quais números reais resolvem x² = 7x?',
    r: '0 e 7',
    dados: {
      quadro: 'contas',
      contas: [
        'Não divida por x: ele pode ser zero',
        ['Passo', 'Fica'],
        [
          ['Tudo de um lado', 'x² − 7x = 0'],
          ['x em evidência', 'x × (x − 7) = 0'],
          ['Um dos dois é zero', 'x = 0 ou x = 7'],
        ],
      ],
    },
    passos: [
      { fala: 'Passe tudo para um lado: x² − 7x = 0.', tela: { k: 0 } },
      { fala: 'Ponha o x em evidência: x × (x − 7) = 0.', tela: { k: 1 } },
      { fala: 'Se o produto é zero, um dos dois é zero. Servem 0 e 7.', tela: { k: 2 }, fim: true },
    ],
  },
  {
    como: 103,
    q: 'f(x) = 3x − 4. Que número entra na função para sair 11?',
    r: '5',
    dados: {
      quadro: 'contas',
      contas: [
        'Desfaça a máquina de trás para a frente',
        ['Passo', 'Conta'],
        [
          ['A saída', '3x − 4 é 11'],
          ['Some 4', '11 + 4 = 15'],
          ['Divida por 3', '15 ÷ 3 = 5'],
        ],
      ],
    },
    passos: [
      { fala: 'A função multiplica por 3 e depois tira 4. A saída foi 11.', tela: { k: 0 } },
      { fala: 'Desfaça o último passo primeiro: 11 + 4 = 15.', tela: { k: 1 } },
      { fala: 'Agora desfaça a multiplicação: 15 ÷ 3 = 5. Entrou o 5.', tela: { k: 2 }, fim: true },
    ],
  },
  {
    como: 110,
    q: 'Um plano custa R$ 40 fixos mais R$ 2 por hora. Outro custa R$ 7 por hora, sem taxa fixa. Com quantas horas os dois custam o mesmo?',
    r: '8',
    dados: {
      quadro: 'contas',
      contas: [
        'O segundo tem de alcançar os R$ 40',
        ['Parte', 'Conta'],
        [
          ['Taxa fixa', '40'],
          ['A mais por hora', '7 − 2 = 5'],
          ['Horas', '40 ÷ 5 = 8'],
        ],
      ],
    },
    passos: [
      { fala: 'O primeiro plano já começa em 40 reais.', tela: { k: 0 } },
      {
        fala: 'A cada hora, o segundo soma 7 − 2 = 5 reais a mais que o primeiro.',
        tela: { k: 1 },
      },
      { fala: 'Para alcançar os 40 reais: 40 ÷ 5 = 8 horas.', tela: { k: 2 }, fim: true },
    ],
  },
  {
    como: 125,
    q: 'O bloco círculo, quadrado, triângulo, estrela se repete sem parar. Que figura fica na posição 31?',
    r: 'triângulo',
    dados: {
      quadro: 'contas',
      contas: [
        'Tire os blocos inteiros de 4 figuras',
        ['Parte', 'Conta'],
        [
          ['Blocos inteiros', '7 × 4 = 28'],
          ['Sobram', '31 − 28 = 3'],
          ['3ª figura do bloco', 'triângulo'],
        ],
      ],
    },
    passos: [
      { fala: 'O bloco tem 4 figuras. Cabem 7 blocos inteiros: 7 × 4 = 28.', tela: { k: 0 } },
      { fala: 'Até a posição 31 faltam 31 − 28 = 3 figuras.', tela: { k: 1 } },
      { fala: 'A terceira figura do bloco é o triângulo.', tela: { k: 2 }, fim: true },
    ],
  },
  {
    como: 137,
    q: 'Quanto é 1³ + 2³ + 3³ + 4³? Use o quadrado de 1 + 2 + 3 + 4.',
    r: '100',
    dados: {
      quadro: 'contas',
      contas: [
        'A soma dos cubos é o quadrado da soma',
        ['Parte', 'Conta'],
        [
          ['A soma', '1 + 2 + 3 + 4 = 10'],
          ['O quadrado dela', '10 × 10 = 100'],
          ['Confira', '1 + 8 + 27 + 64 = 100'],
        ],
      ],
    },
    passos: [
      { fala: 'Some os números sem o cubo: 1 + 2 + 3 + 4 = 10.', tela: { k: 0 } },
      { fala: 'Faça o quadrado dessa soma: 10 × 10 = 100.', tela: { k: 1 } },
      { fala: 'Confira com os cubos: 1 + 8 + 27 + 64 = 100.', tela: { k: 2 }, fim: true },
    ],
  },
  {
    como: 152,
    q: 'Qual é o menor n, a partir de 1, em que 2ⁿ é maior que 10n?',
    r: '6',
    dados: {
      quadro: 'contas',
      contas: [
        'Compare os dois lados',
        ['n', '2ⁿ e 10n'],
        [
          ['4', '16 e 40'],
          ['5', '32 e 50'],
          ['6', '64 e 60'],
        ],
      ],
    },
    passos: [
      { fala: 'Teste em ordem. Com n = 4, são 16 e 40. Ainda não passou.', tela: { k: 0 } },
      { fala: 'Com n = 5, são 32 e 50. O 2ⁿ dobra, e o 10n só soma 10.', tela: { k: 1 } },
      { fala: 'Com n = 6, são 64 e 60. Agora passou: o menor n é 6.', tela: { k: 2 }, fim: true },
    ],
  },
  {
    como: 162,
    q: 'Uma torre de Hanói com 4 discos pede 15 movimentos. Quantos pede a torre com 5 discos?',
    r: '31',
    dados: {
      quadro: 'contas',
      contas: [
        'A torre menor anda duas vezes',
        ['Parte', 'Movimentos'],
        [
          ['Os 4 discos de cima saem', '15'],
          ['O disco maior anda', '1'],
          ['Os 4 discos voltam', '15 + 1 + 15 = 31'],
        ],
      ],
    },
    passos: [
      {
        fala: 'Para soltar o disco maior, os 4 de cima saem primeiro: 15 movimentos.',
        tela: { k: 0 },
      },
      { fala: 'O disco maior anda uma vez só.', tela: { k: 1 } },
      { fala: 'Os 4 discos voltam para cima dele: 15 + 1 + 15 = 31.', tela: { k: 2 }, fim: true },
    ],
  },
  {
    como: 179,
    q: 'Com notas de 4 e de 7 reais, qual é o maior valor, sem centavos, que não dá para pagar?',
    r: '17',
    dados: {
      quadro: 'contas',
      contas: [
        'Procure 4 valores seguidos que dão',
        ['Valores', 'Dá para pagar?'],
        [
          ['18, 19, 20 e 21', 'todos dão'],
          ['De 22 em diante', 'mais notas de 4'],
          ['17', 'não dá'],
        ],
      ],
    },
    passos: [
      { fala: 'Dá para pagar 18, 19, 20 e 21. Por exemplo, 7 + 7 + 4 = 18.', tela: { k: 0 } },
      {
        fala: 'Pondo mais uma nota de 4 em cada um, saem todos os valores seguintes.',
        tela: { k: 1 },
      },
      {
        fala: 'Tire 7 ou 14 de 17: ficam 10 ou 3, que não se dividem por 4. A resposta é 17.',
        tela: { k: 2 },
        fim: true,
      },
    ],
  },
  {
    como: 189,
    q: 'Quantas ordens diferentes têm as letras da palavra CASA?',
    r: '12',
    dados: {
      quadro: 'contas',
      contas: [
        'Há dois A iguais',
        ['Parte', 'Conta'],
        [
          ['Se fossem 4 letras diferentes', '4 × 3 × 2 × 1 = 24'],
          ['Trocar os dois A', '2 × 1 = 2'],
          ['Ordens diferentes', '24 ÷ 2 = 12'],
        ],
      ],
    },
    passos: [
      { fala: 'Com 4 letras diferentes, seriam 4 × 3 × 2 × 1 = 24 ordens.', tela: { k: 0 } },
      { fala: 'Os dois A são iguais. Trocar um pelo outro não muda a palavra.', tela: { k: 1 } },
      { fala: 'Cada palavra foi contada 2 vezes: 24 ÷ 2 = 12.', tela: { k: 2 }, fim: true },
    ],
  },
  {
    como: 208,
    q: 'De 4 alunos e 3 professores sai uma equipe de 3 pessoas. Quantas equipes têm pelo menos um professor?',
    r: '31',
    dados: { ns: [3, 4, 3] },
    passos: [
      { fala: 'Comece por todas as equipes: escolher 3 entre 7 pessoas dá 35.', tela: { k: 0 } },
      { fala: 'Conte as que não servem. Só com alunos, são 4 equipes.', tela: { k: 1 } },
      { fala: 'Tire as que não servem: 35 − 4 = 31.', tela: { k: 2 }, fim: true },
    ],
  },
  {
    como: 219,
    q: 'Você escolhe números diferentes de 1 a 12. No mínimo, quantos garantem dois com soma 13?',
    r: '7',
    dados: {
      quadro: 'contas',
      contas: [
        'Forme as duplas que somam 13',
        ['Parte', 'Quantos'],
        [
          ['Duplas: 1 e 12, 2 e 11…', '12 ÷ 2 = 6'],
          ['Sem completar dupla', 'até 6 números'],
          ['Com mais um', '6 + 1 = 7'],
        ],
      ],
    },
    passos: [
      { fala: 'Os 12 números formam duplas de soma 13: 12 ÷ 2 = 6 duplas.', tela: { k: 0 } },
      { fala: 'No azar, você pega só um número de cada dupla. São 6 números.', tela: { k: 1 } },
      { fala: 'O próximo completa uma dupla: 6 + 1 = 7.', tela: { k: 2 }, fim: true },
    ],
  },
  {
    como: 226,
    q: 'De 40 pessoas, 20 usam A, 18 usam B e 14 usam C. São 8 em A e B, 6 em A e C, 5 em B e C, e 3 nos três. Quantas não usam nenhum?',
    r: '4',
    dados: { ns: [40, 20, 18, 14, 8, 6, 5, 3] },
    passos: [
      { fala: 'Comece pelo meio: 3 pessoas usam os três.', tela: { k: 0 } },
      { fala: 'Depois, quem usa só dois: 8 − 3 = 5, 6 − 3 = 3 e 5 − 3 = 2.', tela: { k: 1 } },
      {
        fala: 'Só um: 9, 8 e 6. As sete partes somam 36, e 40 − 36 = 4.',
        tela: { k: 2 },
        fim: true,
      },
    ],
  },
  {
    como: 239,
    q: 'A chance de acertar um lance é 70%. São 2 lances, e um não muda o outro. Qual é a chance, em %, de errar os dois?',
    r: '9',
    dados: {
      quadro: 'contas',
      contas: [
        'Os dois têm de dar errado',
        ['Parte', 'Conta'],
        [
          ['Errar um lance', '100 − 70 = 30'],
          ['Errar os dois', '0,3 × 0,3 = 0,09'],
          ['Em porcentagem', '0,09 × 100 = 9'],
        ],
      ],
    },
    passos: [
      { fala: 'A chance de errar um lance é 100 − 70 = 30%.', tela: { k: 0 } },
      { fala: 'Um lance não muda o outro. Então multiplique: 0,3 × 0,3 = 0,09.', tela: { k: 1 } },
      { fala: 'Em porcentagem, 0,09 é 9%.', tela: { k: 2 }, fim: true },
    ],
  },
  {
    como: 243,
    q: 'Qual destes algarismos nunca fica no fim do quadrado de um inteiro: 4, 6 ou 8?',
    r: '8',
    dados: {
      quadro: 'contas',
      contas: [
        'O fim do quadrado só depende do último algarismo',
        ['O número acaba em', 'O quadrado acaba em'],
        [
          ['0, 1, 2, 3 ou 4', '0, 1, 4, 9 ou 6'],
          ['5, 6, 7, 8 ou 9', '5, 6, 9, 4 ou 1'],
          ['Nunca aparece', '8'],
        ],
      ],
    },
    passos: [
      {
        fala: 'Separe em 10 casos, pelo último algarismo. De 0 a 4, veja como o quadrado acaba.',
        tela: { k: 0 },
      },
      { fala: 'Agora de 5 a 9. Com isso, não falta nenhum caso.', tela: { k: 1 } },
      {
        fala: 'O 4 e o 6 aparecem na lista. O que nunca aparece é o 8.',
        tela: { k: 2 },
        fim: true,
      },
    ],
  },
  {
    como: 266,
    q: 'Qual é o contrário exato da frase “todos os gatos são pretos”?',
    r: 'algum gato não é preto',
    dados: {
      quadro: 'contas',
      contas: [
        'O que faz a frase cair?',
        ['Parte', 'Diz'],
        [
          ['A frase', 'todos são pretos'],
          ['Para ela cair', 'basta um gato'],
          ['O contrário', 'algum gato não é preto'],
        ],
      ],
    },
    passos: [
      { fala: 'A frase fala de todos os gatos, sem deixar nenhum de fora.', tela: { k: 0 } },
      { fala: 'Para ela ser falsa, basta um gato de outra cor.', tela: { k: 1 } },
      { fala: 'Então o contrário é: algum gato não é preto.', tela: { k: 2 }, fim: true },
    ],
  },
  {
    como: 273,
    q: 'Um ângulo de fora de um triângulo mede 130°. Os dois ângulos de dentro que não encostam nele são iguais. Quantos graus mede cada um?',
    r: '65',
    dados: {
      quadro: 'contas',
      contas: [
        'O de fora é a soma dos dois',
        ['Parte', 'Graus'],
        [
          ['Os dois juntos', '130'],
          ['Cada um', '130 ÷ 2 = 65'],
          ['Confira a soma', '65 + 65 + 50 = 180'],
        ],
      ],
    },
    passos: [
      {
        fala: 'O ângulo de fora é igual à soma dos dois que não encostam nele: 130 graus.',
        tela: { k: 0 },
      },
      { fala: 'Eles são iguais. Reparta por 2: 130 ÷ 2 = 65.', tela: { k: 1 } },
      {
        fala: 'Confira: o terceiro mede 180 − 130 = 50, e 65 + 65 + 50 = 180.',
        tela: { k: 2 },
        fim: true,
      },
    ],
  },
  {
    como: 294,
    q: 'Um triângulo tem área 5. Todos os lados dele ficam 4 vezes maiores. Qual é a área nova?',
    r: '80',
    dados: {
      quadro: 'contas',
      contas: [
        'A área cresce nas duas direções',
        ['Parte', 'Conta'],
        [
          ['A base', '4 vezes maior'],
          ['A altura', '4 vezes maior'],
          ['A área', '5 × 4 × 4 = 80'],
        ],
      ],
    },
    passos: [
      { fala: 'A base fica 4 vezes maior. Só com isso, a área já cresce 4 vezes.', tela: { k: 0 } },
      { fala: 'A altura também fica 4 vezes maior.', tela: { k: 1 } },
      { fala: 'A área cresce 4 × 4 = 16 vezes: 5 × 16 = 80.', tela: { k: 2 }, fim: true },
    ],
  },
  {
    como: 304,
    q: 'Um bloco tem 3 por 3 por 4 cubinhos. Um furo de 1 por 1 atravessa o bloco de cima a baixo, na altura de 4. Quantos cubinhos sobram?',
    r: '32',
    dados: {
      quadro: 'contas',
      contas: [
        'Conte por camadas',
        ['Parte', 'Cubinhos'],
        [
          ['Uma camada inteira', '3 × 3 = 9'],
          ['Uma camada com o furo', '9 − 1 = 8'],
          ['As 4 camadas', '4 × 8 = 32'],
        ],
      ],
    },
    passos: [
      { fala: 'Olhe uma camada: sem o furo, ela tem 3 × 3 = 9 cubinhos.', tela: { k: 0 } },
      { fala: 'O furo tira 1 cubinho de cada camada: 9 − 1 = 8.', tela: { k: 1 } },
      { fala: 'São 4 camadas iguais: 4 × 8 = 32.', tela: { k: 2 }, fim: true },
    ],
  },
]
