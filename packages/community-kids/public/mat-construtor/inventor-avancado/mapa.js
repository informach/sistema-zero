function openQ() {
  return D.kind === 'justification' || D.i === 25
}
const data = [
    {
      i: 0,
      j: 0,
      kind: 'choice',
      q: 'Há 4 entradas e 5 oficinas. Você escolhe uma entrada e uma oficina. Quantas combinações existem?',
      o: ['20', '19', '9'],
      hint: 'Fique com uma entrada. Com quantas oficinas ela combina?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Cada entrada combina com 5 oficinas. São 4 entradas: 4 × 5 = ?',
    },
    {
      i: 0,
      j: 1,
      kind: 'choice',
      q: 'Com os algarismos 2, 4, 6 e 8, quantos números de dois algarismos diferentes dá para formar?',
      o: ['12', '6', '16'],
      hint: 'Escolha a dezena. Quantos algarismos sobram para a unidade?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 4 escolhas para a dezena. Para cada uma, sobram 3: 4 × 3 = ?',
    },
    {
      i: 0,
      j: 2,
      kind: 'choice',
      q: 'Num grupo de 6 pessoas, cada dupla conversa uma vez. Quantas conversas são?',
      o: ['30', '12', '15'],
      hint: 'Dedé com Debinha é a mesma conversa que Debinha com Dedé. Conte cada dupla uma vez.',
      lab: null,
      label: null,
      transfer: false,
      step: 'A 1ª pessoa conversa com 5. A 2ª, com mais 4. Continue: 5 + 4 + 3 + 2 + 1 = ?',
    },
    {
      i: 0,
      j: 3,
      kind: 'choice',
      q: 'Há 50 cartões, e 13 têm estrela. Quantos não têm estrela?',
      o: ['37', '63', '13'],
      hint: 'Os cartões com estrela estão dentro do total.',
      lab: null,
      label: null,
      transfer: false,
      step: '50 − 13 = ?',
    },
    {
      i: 0,
      j: 4,
      kind: 'choice',
      q: 'Numa turma de 36, 20 gostam de desenho, 18 de música e 8 dos dois. Quantos gostam de pelo menos um?',
      o: ['30', '46', '38'],
      hint: 'Quem gosta dos dois entrou nas duas contas. Conte essa pessoa uma vez só.',
      lab: null,
      label: null,
      transfer: false,
      step: '20 + 18 = 38. Os 8 que gostam dos dois foram contados duas vezes. Tire uma delas.',
      sets: ['Desenho', 'Música'],
    },
    {
      i: 0,
      j: 5,
      kind: 'choice',
      q: 'A senha tem uma letra, entre 4 opções, e um algarismo, entre 5 opções. A senha A1 é proibida. Quantas são permitidas?',
      o: ['20', '9', '19'],
      hint: 'Conte todas as senhas. Depois tire a que não pode.',
      lab: null,
      label: null,
      transfer: false,
      step: '4 × 5 = 20. Tire a senha proibida.',
    },
    {
      i: 0,
      j: 6,
      kind: 'numeric',
      q: 'Um percurso usa uma de 3 pontes, uma de 4 trilhas e uma de 2 saídas. Quantos percursos existem?',
      o: [],
      hint: 'Fique com uma ponte e uma trilha. Quantas saídas você pode usar?',
      lab: null,
      label: null,
      transfer: false,
      step: '3 pontes × 4 trilhas = 12. Cada uma tem 2 saídas: 12 × 2 = ?',
    },
    {
      i: 0,
      j: 7,
      kind: 'numeric',
      q: 'São 5 adesivos diferentes. Você decide levar ou não cada um. Quantas escolhas existem, contando a de não levar nenhum?',
      o: [],
      hint: 'Com 1 adesivo há 2 escolhas: levar ou não. E com 2 adesivos?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Cada adesivo dobra as escolhas: 2, 4, 8, ... Continue até 5 adesivos.',
    },
    {
      i: 0,
      j: 8,
      kind: 'ordering',
      q: 'Dedé diz: com 3 pontes, 4 trilhas e 2 saídas, há 9 caminhos. Ponha em ordem os passos para conferir.',
      o: [],
      hint: 'Quantos caminhos saem de uma ponte só? Esse passo vem antes das 3 pontes.',
      lab: null,
      label: null,
      transfer: false,
      order: [
        { id: 'solve', label: 'Faço o mesmo com as 3 pontes: 3 × 8 = 24' },
        { id: 'understand', label: 'Leio de novo: é uma ponte, uma trilha e uma saída' },
        { id: 'verify', label: 'Comparo: 9 está errado. Dedé somou em vez de multiplicar' },
        { id: 'represent', label: 'Conto só a ponte 1: 4 trilhas com 2 saídas dão 8' },
      ],
      step: 'De uma ponte saem 4 × 2 = 8 caminhos. Só depois entram as 3 pontes.',
    },
    {
      i: 0,
      j: 9,
      kind: 'justification',
      rubric: [
        'Dei um exemplo com números.',
        'Mostrei que cada escolha combina com todas as outras.',
      ],
      q: 'Quando a gente multiplica para contar escolhas? Conte com um exemplo de entradas e oficinas.',
      o: [],
      e: 'A conta é de multiplicar quando cada escolha combina com todas as da outra parte. Com 2 entradas e 3 oficinas, cada entrada tem 3 combinações: 2 × 3 = 6.',
      hint: 'Marque a linha da entrada A. Depois marque a linha da entrada B.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Uma entrada tem 3 combinações. Com 2 entradas, isso acontece quantas vezes?',
      ask: {
        q: 'São 2 entradas e 3 oficinas. Quantas combinações dá para fazer?',
        o: ['6', '5', '3'],
        a: '6',
        r: {
          3: '3 são as combinações de uma entrada só.',
          5: '5 é 2 + 3. Cada entrada combina com as 3 oficinas.',
        },
        e: 'Cada entrada combina com 3 oficinas: 2 × 3 = 6.',
        h: 'Marque no quadro a linha da entrada A e a linha da entrada B.',
      },
    },
    {
      i: 7,
      j: 0,
      kind: 'numeric',
      q: 'São 2 entradas, 2 oficinas e 2 turnos. Registre uma combinação de cada vez. Quantas são ao todo?',
      o: [],
      hint: 'Fique com a entrada A. Quantas combinações de oficina e turno ela tem?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Cada entrada tem 2 × 2 = 4 combinações. São 2 entradas: 2 × 4 = ?',
    },
    {
      i: 7,
      j: 1,
      kind: 'choice',
      q: 'A lista já tem A1·1, A1·2 e A2·1. São duas oficinas e dois turnos. Qual combinação da entrada A está faltando?',
      o: ['B1·1', 'A2·2', 'A1·1'],
      hint: 'Olhe cada oficina da entrada A. Ela precisa aparecer nos turnos 1 e 2.',
      lab: null,
      label: null,
      transfer: false,
      step: 'A oficina 1 já tem os dois turnos. Que turno falta para a oficina 2?',
    },
    {
      i: 7,
      j: 2,
      kind: 'numeric',
      q: 'Com 2 entradas, 2 oficinas e 2 turnos são 8 combinações. Abriu mais uma entrada. Quantas são agora?',
      o: [],
      hint: 'Quantas combinações uma entrada sozinha tem?',
      lab: null,
      label: null,
      transfer: false,
      step: 'A entrada nova tem 2 × 2 = 4 combinações. Junte com as 8 de antes.',
    },
    {
      i: 1,
      j: 0,
      kind: 'numeric',
      q: 'Quantos números de 10 a 99 têm os dois algarismos iguais?',
      o: [],
      hint: 'O primeiro é o 11. Qual é o próximo?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Eles vão de 11 em 11: 11, 22, 33... Pare antes de passar do 99.',
      fig: { t: 'sequencia', cap: 'De 11 em 11', de: 11, mais: 11, pede: 11 },
    },
    {
      i: 1,
      j: 1,
      kind: 'numeric',
      q: 'Com os algarismos 0, 1, 2 e 3, quantos números de dois algarismos diferentes dá para formar?',
      o: [],
      hint: 'Um número de dois algarismos pode começar com 0?',
      lab: null,
      label: null,
      transfer: false,
      step: 'A dezena tem 3 opções. Para cada uma, sobram 3 opções de unidade.',
      fig: {
        t: 'pares',
        cap: 'Dezena na linha, unidade na coluna',
        lins: ['1', '2', '3'],
        cols: ['0', '1', '2', '3'],
        nota: 'Marque os que têm algarismos diferentes.',
      },
    },
    {
      i: 1,
      j: 2,
      kind: 'numeric',
      q: 'Um polígono tem 7 lados. Diagonal é a linha que liga dois cantos que não são vizinhos. Quantas diagonais ele tem?',
      o: [],
      hint: 'De um canto, quantos dos outros não são vizinhos dele?',
      lab: null,
      label: null,
      transfer: false,
      step: 'De cada canto saem 4 diagonais, e são 7 cantos. Mas cada diagonal tem duas pontas.',
      fig: {
        t: 'figura',
        cap: 'As diagonais de um canto',
        lados: [8, 6.8],
        malha: false,
        pol: [
          [
            [
              [4, 6.4],
              [6.42, 5.23],
              [7.02, 2.61],
              [5.35, 0.51],
              [2.65, 0.51],
              [0.98, 2.61],
              [1.58, 5.23],
            ],
            'var(--ground)',
          ],
        ],
        riscos: [
          [4, 6.4, 7.02, 2.61],
          [4, 6.4, 5.35, 0.51],
          [4, 6.4, 2.65, 0.51],
          [4, 6.4, 0.98, 2.61],
        ],
      },
    },
    {
      i: 1,
      j: 3,
      kind: 'numeric',
      q: 'Você escreve os números de 1 a 100. Quantas vezes escreve o algarismo 7?',
      o: [],
      hint: 'O 7 pode aparecer em dois lugares: na unidade e na dezena.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Na unidade: 7, 17, 27, até 97. Na dezena: de 70 a 79. Conte cada lista.',
      fig: {
        t: 'tabela',
        cap: 'Onde o 7 aparece',
        cab: ['Lugar', 'Números'],
        lin: [
          ['unidade', '7, 17, 27...'],
          ['dezena', '70, 71, 72...'],
        ],
      },
    },
    {
      i: 1,
      j: 4,
      kind: 'numeric',
      q: 'Uma bandeira tem 4 listras, e você tem 3 cores. Listras vizinhas têm cores diferentes. Quantas bandeiras dá para fazer?',
      o: [],
      hint: 'A 1ª listra tem 3 opções. E a 2ª, que não pode repetir a 1ª?',
      lab: null,
      label: null,
      transfer: false,
      step: 'A 1ª tem 3 opções, e cada uma das outras três tem 2.',
      sets: ['Desenho', 'Música'],
      fig: {
        t: 'listras',
        cap: 'Monte bandeiras diferentes',
        n: 4,
        cores: ['azul', 'verde', 'amarela'],
      },
    },
    {
      i: 1,
      j: 5,
      kind: 'numeric',
      q: 'Uma senha tem 4 lugares, e em cada um vai 1 ou 2. Quantas senhas têm exatamente dois algarismos 1?',
      o: [],
      hint: 'Comece pelas que têm 1 no primeiro lugar. Onde fica o outro 1?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Com 1 na frente, o outro 1 pode ir a 3 lugares. Agora conte as que começam com 2.',
      fig: { t: 'cartas', cap: 'Monte as senhas', cartas: ['1', '1', '2', '2'], usa: false },
    },
    {
      i: 1,
      j: 6,
      kind: 'numeric',
      q: 'Quantos números de 10 a 99 têm o algarismo da dezena maior que o da unidade?',
      o: [],
      hint: 'Com dezena 1, só o 10 serve. Quantos servem com dezena 2?',
      lab: null,
      label: null,
      transfer: false,
      step: 'A dezena 1 dá 1 número, a 2 dá 2, a 3 dá 3. Continue até a 9 e some.',
      fig: {
        t: 'tabela',
        cap: 'Organize pela dezena',
        cab: ['Dezena', 'Números'],
        lin: [
          ['1', '10'],
          ['2', '20, 21'],
          ['3', '30, 31, 32'],
        ],
      },
    },
    {
      i: 1,
      j: 7,
      kind: 'numeric',
      q: 'Debinha, Dedé, Helena e Júlio vão tirar uma foto em fila. Debinha e Dedé querem ficar lado a lado. Quantas filas são possíveis?',
      o: [],
      hint: 'Pense na dupla como uma peça só. Quantas peças há na fila?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 3 peças: 3 × 2 × 1 = 6 filas. Dentro da dupla, quantas ordens existem?',
      fig: {
        t: 'cartas',
        cap: 'Monte filas com a dupla junta',
        cartas: ['Debinha', 'Dedé', 'Helena', 'Júlio'],
        usa: false,
      },
    },
    {
      i: 1,
      j: 8,
      kind: 'choice',
      q: 'Um código tem 1 letra (A, B ou C) e 1 número (1, 2, 3 ou 4). Debinha fez 3 × 4 e achou 12. Dedé fez 3 + 4 e achou 7. Quantos códigos existem?',
      o: ['7', '12', '24'],
      hint: 'Com a letra A dá para fazer A1, A2, A3 e A4. E com as outras letras?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Com a letra A são 4 códigos. São 3 letras: 3 × 4 = ?',
    },
    {
      i: 1,
      j: 9,
      kind: 'justification',
      rubric: [
        'Disse que todo código cai em um dos dois grupos.',
        'Mostrei como conferi cada grupo.',
      ],
      q: 'Para contar códigos, Debinha separou os que começam com A e os que começam com B. Como ela sabe que nenhum ficou de fora? Conte por quê.',
      o: [],
      e: 'Todo código começa com A ou com B, então os dois grupos cobrem tudo. Em cada grupo eu sigo os números em ordem: 1, 2 e 3. Assim nada falta e nada repete.',
      hint: 'Escreva em ordem os códigos que começam com A. Depois os que começam com B.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Todo código começa com A ou com B. E dentro do grupo da letra A, como você confere?',
      ask: {
        q: 'As letras são A e B, e os números são 1, 2 e 3. No grupo da letra A já estão A1 e A3. O que falta?',
        o: ['A2', 'B2', 'A4'],
        a: 'A2',
        r: { B2: 'B2 é do grupo da letra B.', A4: 'Os números vão só até 3.' },
        e: 'Seguindo os números em ordem, faltava o 2.',
        h: 'Siga os números em ordem: 1, 2, 3.',
      },
    },
    {
      i: 69,
      j: 0,
      kind: 'numeric',
      q: 'Com 6 letras, forme códigos de duas letras diferentes. AB e BA são códigos diferentes. Quantos são?',
      o: [],
      hint: 'Escolha a primeira letra. Quantas letras sobram para a segunda?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 6 escolhas para a primeira. Sobram 5 para a segunda: 6 × 5 = ?',
    },
    {
      i: 70,
      j: 0,
      kind: 'numeric',
      q: 'Com 7 letras, forme duplas de letras diferentes. AB e BA são a mesma dupla. Quantas são?',
      o: [],
      hint: 'AB e BA são a mesma dupla. Conte cada dupla uma vez.',
      lab: null,
      label: null,
      transfer: false,
      step: 'A 1ª letra forma 6 duplas. A 2ª, mais 5. Continue: 6 + 5 + 4 + 3 + 2 + 1 = ?',
    },
    {
      i: 71,
      j: 0,
      kind: 'numeric',
      q: 'Com 8 letras, forme códigos de duas letras diferentes. AB e BA são códigos diferentes. Quantos são?',
      o: [],
      hint: 'Escolha a primeira letra. Quantas letras sobram para a segunda?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 8 escolhas para a primeira. Sobram 7 para a segunda: 8 × 7 = ?',
    },
    {
      i: 72,
      j: 0,
      kind: 'numeric',
      q: 'Com 4 letras, forme duplas de letras diferentes. AB e BA são a mesma dupla. Quantas são?',
      o: [],
      hint: 'AB e BA são a mesma dupla. Conte cada dupla uma vez.',
      lab: null,
      label: null,
      transfer: false,
      step: 'A 1ª letra forma 3 duplas. A 2ª, mais 2. Continue: 3 + 2 + 1 = ?',
    },
    {
      i: 89,
      j: 0,
      kind: 'numeric',
      q: 'Com 0, 4 e 5, sem repetir nenhum, forme números de três algarismos. Quantos existem?',
      o: [],
      hint: 'O zero não pode ir na centena. Quais algarismos podem?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Com o 4 na centena dá 405 e 450. Agora faça com o 5.',
    },
    {
      i: 90,
      j: 0,
      kind: 'numeric',
      q: 'Com 0, 5 e 6, sem repetir nenhum, forme números de três algarismos. Qual é o menor?',
      o: [],
      hint: 'O menor algarismo que pode ir na centena é o que mais ajuda.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Centena: 5. Agora ponha o menor dos que sobraram na dezena.',
    },
    {
      i: 91,
      j: 0,
      kind: 'numeric',
      q: 'Com 0, 6 e 7, sem repetir nenhum, forme números de três algarismos. Quantos deles são pares?',
      o: [],
      hint: 'Escreva todos os números. Quais terminam em algarismo par?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 607, 670, 706 e 760. Olhe a unidade de cada um.',
    },
    {
      i: 92,
      j: 0,
      kind: 'numeric',
      q: 'Com 0, 2 e 3, sem repetir nenhum, forme números de três algarismos. Qual é o maior?',
      o: [],
      hint: 'O maior algarismo vai na casa que vale mais.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Centena: 3. Agora ponha o maior dos que sobraram na dezena.',
    },
    {
      i: 28,
      j: 0,
      kind: 'lab',
      rubric: [
        'A montagem representa os dados.',
        'A resposta combina com o que a montagem mostra.',
        'A explicação liga a ação ao resultado.',
      ],
      q: 'Vá de A até B só para a direita ou para cima. Guarde cada caminho diferente. Quantos são?',
      o: [],
      hint: 'Use decimal ou fração. Quando necessário, arredonde para 4 casas decimais.',
      lab: {
        start: { x: 0, y: 0 },
        target: { x: 2, y: 2 },
        commands: [],
        obstacles: [],
        heading: 0,
        unit: 2,
        horizontalAxis: 'x',
        recorded: [],
      },
      label: 'Quantidade de caminhos',
      transfer: false,
    },
    {
      i: 28,
      j: 0,
      kind: 'lab',
      rubric: [
        'A montagem representa os dados.',
        'A resposta combina com o que a montagem mostra.',
        'A explicação liga a ação ao resultado.',
      ],
      q: 'Agora a malha é mais larga. Vá de A até B só para a direita ou para cima. Quantos caminhos diferentes existem?',
      o: [],
      hint: 'Use decimal ou fração. Quando necessário, arredonde para 4 casas decimais.',
      lab: {
        start: { x: 0, y: 0 },
        target: { x: 3, y: 2 },
        commands: [],
        obstacles: [],
        heading: 1,
        unit: 3,
        horizontalAxis: 'x',
        recorded: [],
      },
      label: 'Quantidade de caminhos',
      transfer: true,
    },
    {
      i: 73,
      j: 0,
      kind: 'numeric',
      q: 'Vá de (0, 0) até (3, 2), só para a direita ou para cima. Quantos caminhos passam por (2, 1)?',
      o: [],
      hint: 'Conte os caminhos até o ponto marcado. Depois conte do ponto até B.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Até o ponto são 3 caminhos. Dali até B são 2: 3 × 2 = ?',
    },
    {
      i: 74,
      j: 0,
      kind: 'numeric',
      q: 'Vá de (0, 0) até (4, 2), só para a direita ou para cima. Quantos caminhos não passam por (3, 1)? Ao todo são 15.',
      o: [],
      hint: 'Descubra quantos passam pelo ponto marcado. Os outros são o que falta para 15.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Até o ponto são 4 caminhos e dali até B são 2: 4 × 2 = 8. Tire do total.',
    },
    {
      i: 75,
      j: 0,
      kind: 'justification',
      rubric: [
        'Contei os caminhos até o ponto e depois dele.',
        'Mostrei que cada começo combina com cada final.',
      ],
      q: 'De (0, 0) até (2, 2), só para a direita ou para cima. Por que os caminhos que passam por (1, 1) são 2 × 2? Conte como pensou.',
      o: [],
      e: 'Do começo até o ponto são 2 caminhos. Do ponto até o fim são mais 2. Cada começo pode seguir com os dois finais: 2 × 2 = 4.',
      hint: 'Pare no ponto marcado. Conte as chegadas a ele e as saídas dele.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Um começo pode terminar de 2 jeitos. E o outro começo?',
      ask: {
        q: 'De A até o ponto marcado, quantos caminhos há?',
        o: ['1', '2', '4'],
        a: '2',
        r: {
          1: 'Dá para começar por → ou por ↑.',
          4: '4 já conta a segunda metade. Pare no ponto marcado.',
        },
        e: 'São 2: → ↑ e ↑ →.',
        h: 'O ponto está a um passo para a direita e um para cima de A.',
      },
    },
    {
      i: 3,
      j: 0,
      kind: 'choice',
      q: 'Os cartões vão de 1 a 8. Qual é o menor número de cartões que garante dois com soma 9?',
      o: ['4', '5', '8'],
      hint: 'Pegue um cartão de cada par. Algum par ficou completo?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 4 pares. Com 4 cartões dá para pegar um de cada. E com mais um?',
    },
    {
      i: 3,
      j: 1,
      kind: 'choice',
      q: 'Qual é o menor número de inteiros que garante dois com o mesmo resto na divisão por 3?',
      o: ['3', '4', '6'],
      hint: 'Que restos podem sobrar numa divisão por 3?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Os restos são 0, 1 e 2. Três números podem ter um de cada. E se vier mais um?',
    },
    {
      i: 3,
      j: 2,
      kind: 'choice',
      q: 'Os cartões vão de 1 a 10. Em qual grupo de cinco cartões nenhum par soma 11?',
      o: ['1, 2, 3, 4, 5', '2, 3, 4, 5, 9', '1, 2, 3, 4, 10'],
      hint: 'Procure em cada grupo dois cartões que somem 11.',
      lab: null,
      label: null,
      transfer: false,
      step: '1 + 10, 2 + 9, 3 + 8, 4 + 7 e 5 + 6 dão 11. Qual grupo não tem nenhum desses pares?',
    },
    {
      i: 3,
      j: 3,
      kind: 'choice',
      q: 'Entre 9 números inteiros quaisquer, sempre há pelo menos quantos do mesmo tipo, todos pares ou todos ímpares?',
      o: ['4', '9', '5'],
      hint: 'Separe os números em dois grupos: pares e ímpares.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Com 4 pares e 4 ímpares são 8 números. Para onde vai o nono?',
    },
    {
      i: 3,
      j: 4,
      kind: 'choice',
      q: 'Uma estante tem 5 prateleiras. Qual é o menor número de livros que garante alguma com pelo menos 3?',
      o: ['10', '11', '15'],
      hint: 'Encha as prateleiras sem deixar nenhuma com 3 livros.',
      lab: null,
      label: null,
      transfer: false,
      step: '2 livros em cada uma são 5 × 2 = 10. E se vier mais um?',
    },
    {
      i: 3,
      j: 5,
      kind: 'choice',
      q: 'Os cartões vão de 1 a 12. Quantos você pode pegar, no máximo, sem ter dois com soma 13?',
      o: ['7', '5', '6'],
      hint: 'De cada par, você pode ficar com um cartão só.',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 6 pares: 1 e 12, 2 e 11, 3 e 10... Pegue um de cada.',
    },
    {
      i: 4,
      j: 0,
      kind: 'choice',
      q: '13 cartões vão para 12 caixas, o mais espalhados possível. Quantos cartões tem a caixa mais cheia?',
      o: ['3', '1', '2'],
      hint: 'Espalhe um cartão por caixa e repita. Sobrou algum?',
      lab: null,
      label: null,
      transfer: false,
      step: '1 em cada caixa usam 12 cartões. Falta 1 cartão. Para onde vai?',
    },
    {
      i: 4,
      j: 1,
      kind: 'choice',
      q: 'Uma gaveta tem meias de 3 cores. Qual é o menor número de meias que você tira, sem olhar, para garantir duas da mesma cor?',
      o: ['6', '3', '4'],
      hint: 'Imagine o maior azar: as primeiras meias saem de cores diferentes.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Com 3 meias, pode sair uma de cada cor. E a próxima?',
    },
    {
      i: 4,
      j: 2,
      kind: 'choice',
      q: 'Ao dividir números inteiros por 4, quantos restos diferentes podem aparecer?',
      o: ['5', '4', '3'],
      hint: 'O resto pode ser zero. Qual é o maior resto possível?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Os restos vão de 0 até 3. Conte todos, com o zero.',
    },
    {
      i: 4,
      j: 3,
      kind: 'choice',
      q: 'Há 6 tipos de adesivo. Quantos você pode pegar, no máximo, sem repetir nenhum tipo?',
      o: ['5', '12', '6'],
      hint: 'Pegue um adesivo de cada tipo. Dá para pegar mais um?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 6 tipos. Um de cada são 6 × 1 = ?',
    },
    {
      i: 4,
      j: 4,
      kind: 'choice',
      q: '29 sementes vão para 7 vasos, divididas da forma mais igual possível. Quantas sementes tem o vaso mais cheio?',
      o: ['7', '4', '5'],
      hint: 'Ponha a mesma quantidade em todos os vasos. Sobrou alguma semente?',
      lab: null,
      label: null,
      transfer: false,
      step: '4 em cada vaso usam 28 sementes. Falta 1 semente. Para onde vai?',
    },
    {
      i: 4,
      j: 5,
      kind: 'choice',
      q: 'As fichas têm 4 símbolos. Qual é o menor número de fichas que garante três com o mesmo símbolo?',
      o: ['9', '12', '8'],
      hint: 'Junte o máximo que der sem ter três iguais.',
      lab: null,
      label: null,
      transfer: false,
      step: '2 fichas de cada símbolo são 4 × 2 = 8. E se vier mais uma?',
    },
    {
      i: 4,
      j: 6,
      kind: 'numeric',
      q: 'São 9 grupos. Qual é o menor número de pessoas que garante algum grupo com pelo menos 4?',
      o: [],
      hint: 'Encha os grupos sem deixar nenhum chegar a 4 pessoas.',
      lab: null,
      label: null,
      transfer: false,
      step: '3 pessoas em cada grupo são 9 × 3 = 27. E se vier mais uma?',
    },
    {
      i: 4,
      j: 7,
      kind: 'numeric',
      q: '52 arquivos vão para 10 pastas, o mais espalhados possível. Quantos arquivos tem a pasta mais cheia?',
      o: [],
      hint: 'Ponha a mesma quantidade em todas as pastas. Sobrou algum arquivo?',
      lab: null,
      label: null,
      transfer: false,
      step: '5 em cada pasta usam 50 arquivos. Faltam 2 arquivos. Para onde vão?',
    },
    {
      i: 4,
      j: 8,
      kind: 'ordering',
      q: 'Como mostrar o menor número que garante uma repetição? Ponha os passos em ordem.',
      o: [],
      hint: 'Antes de encher as caixas, é preciso saber o que vai em cada uma.',
      lab: null,
      label: null,
      transfer: false,
      order: [
        { id: 'represent', label: 'Encher as caixas sem chegar ao número pedido' },
        { id: 'solve', label: 'Pôr mais uma ficha: ela força a repetição' },
        { id: 'verify', label: 'Mostrar que, com uma ficha a menos, dava para evitar' },
        { id: 'understand', label: 'Dizer o que são as fichas e o que são as caixas' },
      ],
      step: 'Encha as caixas primeiro. Só depois ponha a ficha que força a repetição.',
    },
    {
      i: 4,
      j: 9,
      kind: 'justification',
      rubric: ['Falei do que acontece com 4 fichas.', 'Disse para onde vai a quinta.'],
      q: 'São 4 caixas. Por que 5 fichas sempre deixam alguma caixa com duas ou mais? Conte como pensou.',
      o: [],
      e: 'Com 4 fichas, dá para pôr uma em cada caixa. A quinta não acha caixa vazia: ela entra numa que já tem uma. Por isso alguma caixa fica com duas.',
      hint: 'Ponha 4 fichas, uma em cada caixa. Sobrou caixa vazia?',
      lab: null,
      label: null,
      transfer: false,
      step: 'As 4 caixas já têm uma ficha. Onde a quinta pode entrar?',
      ask: {
        q: 'Com 4 fichas em 4 caixas, dá para evitar duas juntas?',
        o: ['Dá', 'Não dá'],
        a: 'Dá',
        r: { 'Não dá': 'Ponha uma ficha em cada caixa. Alguma ficou com duas?' },
        e: 'Uma em cada caixa: nenhuma fica com duas.',
        h: 'No quadro, aumente as fichas até 4 e olhe cada caixa.',
      },
    },
    {
      i: 8,
      j: 0,
      kind: 'numeric',
      q: 'São 3 caixas. Qual é o menor número de peças que obriga alguma caixa a receber duas?',
      o: [],
      hint: 'Ponha uma peça em cada caixa. Alguma já tem duas?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Com 3 peças, cada uma vai para uma caixa. E se vier mais uma?',
    },
    {
      i: 8,
      j: 1,
      kind: 'choice',
      q: 'São 3 caixas e 3 peças. Como guardar as peças sem deixar duas juntas?',
      o: ['Duas em uma e uma em outra', 'Uma em cada caixa', 'As três na mesma caixa'],
      hint: 'Nenhuma caixa pode ficar com duas peças.',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 3 caixas para 3 peças. Alguma caixa precisa ficar vazia?',
    },
    {
      i: 8,
      j: 2,
      kind: 'numeric',
      q: 'Agora são 5 caixas. Qual é o menor número de peças que obriga alguma caixa a receber duas?',
      o: [],
      hint: 'Ponha uma peça em cada caixa. Alguma já tem duas?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Com 5 peças, cada uma vai para uma caixa. E se vier mais uma?',
    },
    {
      i: 32,
      j: 0,
      kind: 'lab',
      rubric: [
        'Identificar as condições',
        'Relacionar a representação com a resposta',
        'Conferir em outro caso',
      ],
      q: 'São 7 fichas. Espalhe para a caixa mais cheia ficar com o mínimo possível. Quantas fichas ela tem?',
      o: [],
      hint: null,
      lab: { kind: 'drawers', boxes: 3, positions: [0, 0, 0, 0, 0, 0, 0] },
      label: 'Fichas na caixa mais cheia',
      transfer: false,
    },
    {
      i: 32,
      j: 0,
      kind: 'lab',
      rubric: [
        'Identificar as condições',
        'Relacionar a representação com a resposta',
        'Conferir em outro caso',
      ],
      q: 'Agora são 10 fichas em 4 caixas. Espalhe para a mais cheia ficar com o mínimo possível. Quantas fichas ela tem?',
      o: [],
      hint: null,
      lab: { kind: 'drawers', boxes: 4, positions: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
      label: 'Fichas na caixa mais cheia',
      transfer: true,
    },
    {
      i: 5,
      j: 0,
      kind: 'choice',
      q: '25 cartões vão para 8 caixas, o mais espalhados possível. Quantos cartões tem a caixa mais cheia?',
      o: ['3', '5', '4'],
      hint: 'Espalhe um cartão por caixa e repita. Sobrou algum?',
      lab: null,
      label: null,
      transfer: false,
      step: '3 em cada caixa usam 24 cartões. Falta 1 cartão. Para onde vai?',
    },
    {
      i: 5,
      j: 1,
      kind: 'numeric',
      q: 'O menor número de peças que garante 4 numa mesma caixa é 13. Quantas caixas são?',
      o: [],
      hint: 'Com uma peça a menos, 12, ainda dá para escapar. Como elas ficam nas caixas?',
      lab: null,
      label: null,
      transfer: false,
      step: 'No pior caso, cada caixa tem 3 peças, e são 12 peças ao todo.',
      fig: {
        t: 'vezes',
        cap: 'Caixas com 3 peças cada',
        cada: 3,
        tem: 12,
        nome: 'Caixas',
        nomeTem: 'Peças:',
        max: 8,
      },
    },
    {
      i: 5,
      j: 2,
      kind: 'numeric',
      q: 'São 6 caixas. O menor número de peças que garante um certo tanto numa mesma caixa é 25. Que tanto é esse?',
      o: [],
      hint: 'Com 24 peças ainda dá para escapar. Quantas ficam em cada caixa?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 24 peças em 6 caixas, todas iguais. A próxima peça faz uma caixa crescer.',
      fig: {
        t: 'vezes',
        cap: '6 caixas com o mesmo tanto',
        cada: 6,
        tem: 24,
        nome: 'Em cada caixa',
        nomeTem: 'Peças:',
        max: 8,
      },
    },
    {
      i: 5,
      j: 3,
      kind: 'numeric',
      q: 'Júlio guardou 40 peças em 7 caixas e não mostrou como. Que quantidade alguma caixa tem com certeza, pelo menos?',
      o: [],
      hint: 'Espalhe do jeito mais igual possível. Quanto fica na caixa mais cheia?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Com 5 em cada caixa são 35 peças. Sobram 5 para guardar.',
      fig: {
        t: 'vezes',
        cap: '7 caixas com o mesmo tanto',
        cada: 7,
        tem: 40,
        nome: 'Em cada caixa',
        nomeTem: 'Peças:',
        max: 8,
      },
    },
    {
      i: 5,
      j: 4,
      kind: 'numeric',
      q: 'Uma gaveta tem 5 meias azuis e 9 pretas. Quantas você tira, sem olhar, para garantir 2 de cada cor?',
      o: [],
      hint: 'Pense no maior azar. Qual cor pode demorar mais para aparecer?',
      lab: null,
      label: null,
      transfer: false,
      step: 'No maior azar saem as 9 pretas primeiro. Quantas azuis ainda faltam?',
      fig: {
        t: 'gavetas',
        cap: 'O maior azar',
        conta: 'Meias tiradas',
        caixas: 2,
        nomes: ['Azuis', 'Pretas'],
        cabe: [5, 9],
        nota: 'Tire o máximo sem ter 2 de cada cor.',
      },
    },
    {
      i: 5,
      j: 5,
      kind: 'choice',
      q: 'As fichas têm 5 símbolos. Qual é o menor número de fichas que garante três com o mesmo símbolo?',
      o: ['11', '10', '15'],
      hint: 'Junte o máximo que der sem ter três iguais.',
      lab: null,
      label: null,
      transfer: false,
      step: '2 fichas de cada símbolo são 5 × 2 = 10. E se vier mais uma?',
    },
    {
      i: 5,
      j: 6,
      kind: 'numeric',
      q: 'Os cartões vão de 1 a 20. Quantos você tira, sem olhar, para garantir dois números com soma par?',
      o: [],
      hint: 'Par com par dá soma par. Ímpar com ímpar também dá. E par com ímpar?',
      lab: null,
      label: null,
      transfer: false,
      step: 'No maior azar, saem um par e um ímpar. E o próximo cartão?',
      fig: {
        t: 'quadro',
        cap: 'Os cartões de 1 a 20',
        de: 1,
        ate: 20,
        cols: 10,
        nota: 'Marque o máximo sem formar uma soma par.',
      },
    },
    {
      i: 5,
      j: 7,
      kind: 'numeric',
      q: 'Uma caixa tem 5 luvas da mão direita e 5 da mão esquerda, todas do mesmo modelo. Quantas você tira, sem olhar, para garantir um par que serve?',
      o: [],
      hint: 'Um par que serve tem uma luva de cada mão.',
      lab: null,
      label: null,
      transfer: false,
      step: 'No maior azar, todas as primeiras são da mesma mão. Quantas podem ser?',
      fig: {
        t: 'gavetas',
        cap: 'O maior azar',
        conta: 'Luvas tiradas',
        caixas: 2,
        nomes: ['Direita', 'Esquerda'],
        cabe: [5, 5],
        nota: 'Tire o máximo sem formar um par.',
      },
    },
    {
      i: 5,
      j: 8,
      kind: 'ordering',
      q: 'Uma gaveta tem meias de 4 cores. Debinha diz: preciso tirar 8 para garantir um par da mesma cor. Ponha em ordem os passos para conferir.',
      o: [],
      hint: 'A meia que repete uma cor vem depois de qual situação?',
      lab: null,
      label: null,
      transfer: false,
      order: [
        { id: 'verify', label: 'Comparo: 8 é mais do que precisa. Bastam 5' },
        { id: 'solve', label: 'Tiro mais uma: 4 + 1 = 5. Ela repete alguma cor' },
        { id: 'understand', label: 'Leio de novo: quero o menor número que garante um par' },
        { id: 'represent', label: 'Penso no pior caso: saem 4 meias, uma de cada cor' },
      ],
      step: 'Primeiro saem 4 meias de cores diferentes. Só depois vem a que repete.',
    },
    {
      i: 5,
      j: 9,
      kind: 'choice',
      q: 'São 4 caixas. Qual montagem tem o máximo de fichas sem nenhuma caixa chegar a 3?',
      o: ['3, 2, 2 e 1', '2, 2, 1 e 1', '2, 2, 2 e 2'],
      hint: 'Nenhuma caixa pode ter 3 fichas. E não pode caber mais nenhuma.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Se uma caixa tem só 1, ainda cabe mais uma ficha nela.',
    },
    {
      i: 33,
      j: 0,
      kind: 'lab',
      rubric: [
        'Identificar as condições',
        'Relacionar a representação com a resposta',
        'Conferir em outro caso',
      ],
      q: 'Qual é o menor número de fichas que garante duas na mesma caixa, em qualquer distribuição?',
      o: [],
      hint: null,
      lab: { kind: 'drawers', boxes: 3, positions: [0, 0, 0, 0, 0, 0, 0] },
      label: 'Quantidade de fichas',
      transfer: false,
    },
    {
      i: 33,
      j: 0,
      kind: 'lab',
      rubric: [
        'Identificar as condições',
        'Relacionar a representação com a resposta',
        'Conferir em outro caso',
      ],
      q: 'Agora são 4 caixas. Qual é o menor número de fichas que garante duas na mesma caixa, em qualquer distribuição?',
      o: [],
      hint: null,
      lab: { kind: 'drawers', boxes: 4, positions: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
      label: 'Quantidade de fichas',
      transfer: true,
    },
    {
      i: 6,
      j: 0,
      kind: 'numeric',
      q: 'Numa festa há 30 pessoas. Pelo menos quantas delas, com certeza, fazem aniversário no mesmo mês?',
      o: [],
      hint: 'Os meses são as caixas. Espalhe as pessoas por igual.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Com 2 pessoas em cada mês são 24. Sobram 6 para encaixar.',
      fig: {
        t: 'vezes',
        cap: '12 meses com o mesmo tanto',
        cada: 12,
        tem: 30,
        nome: 'Em cada mês',
        nomeTem: 'Pessoas:',
        max: 5,
      },
    },
    {
      i: 6,
      j: 1,
      kind: 'numeric',
      q: 'Uma caixa tem 10 pares de sapatos, todos diferentes e misturados. Quantos sapatos você tira, sem olhar, para garantir um par completo?',
      o: [],
      hint: 'Quantos sapatos dá para tirar sem nenhum par completo?',
      lab: null,
      label: null,
      transfer: false,
      step: 'No maior azar, sai um pé de cada par. São 10 pares.',
      fig: {
        t: 'gavetas',
        cap: 'Um lugar para cada par',
        conta: 'Sapatos tirados',
        caixas: 10,
        nomes: [
          'Par 1',
          'Par 2',
          'Par 3',
          'Par 4',
          'Par 5',
          'Par 6',
          'Par 7',
          'Par 8',
          'Par 9',
          'Par 10',
        ],
        cabe: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
        nota: 'Tire o máximo sem completar um par.',
      },
    },
    {
      i: 6,
      j: 2,
      kind: 'numeric',
      q: 'Os cartões vão de 1 a 20. Quantos você tira, sem olhar, para garantir dois números seguidos?',
      o: [],
      hint: 'Quantos cartões dá para ter sem dois seguidos? Comece com 1, 3, 5...',
      lab: null,
      label: null,
      transfer: false,
      step: 'Separe os cartões em duplas: 1 e 2, 3 e 4, até 19 e 20. Quantas duplas são?',
      fig: {
        t: 'quadro',
        cap: 'Os cartões de 1 a 20',
        de: 1,
        ate: 20,
        cols: 10,
        nota: 'Marque o máximo sem ter dois seguidos.',
      },
    },
    {
      i: 6,
      j: 3,
      kind: 'numeric',
      q: 'Os cartões vão de 1 a 12. Quantos você tira, sem olhar, para garantir um número divisível por 3?',
      o: [],
      hint: 'No maior azar, quais cartões saem primeiro?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Primeiro saem todos os que não são divisíveis por 3. Quantos são eles?',
      fig: {
        t: 'quadro',
        cap: 'Os cartões de 1 a 12',
        de: 1,
        ate: 12,
        cols: 6,
        nota: 'Marque os que não são divisíveis por 3.',
      },
    },
    {
      i: 6,
      j: 4,
      kind: 'numeric',
      q: 'Uma caixa tem 3 lápis vermelhos, 7 azuis e 9 verdes. Quantos você tira, sem olhar, para garantir 5 da mesma cor?',
      o: [],
      hint: 'No maior azar, quantos de cada cor saem antes de uma chegar a 5?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Podem sair 4 azuis e 4 verdes. E quantos vermelhos existem?',
      fig: {
        t: 'gavetas',
        cap: 'O maior azar',
        conta: 'Lápis tirados',
        caixas: 3,
        nomes: ['Vermelhos', 'Azuis', 'Verdes'],
        cabe: [3, 7, 9],
        nota: 'Tire o máximo sem ter 5 iguais.',
      },
    },
    {
      i: 6,
      j: 5,
      kind: 'numeric',
      q: 'Dedé pôs peças em 5 caixas. Nenhuma ficou vazia, e todas têm quantidades diferentes. Quantas peças, no mínimo, ele usou?',
      o: [],
      hint: 'Qual é a menor quantidade da primeira caixa? E a da segunda, que precisa ser diferente?',
      lab: null,
      label: null,
      transfer: false,
      step: 'As menores quantidades diferentes são 1, 2, 3, 4 e 5. Junte todas.',
      fig: {
        t: 'gavetas',
        cap: 'Quantidades todas diferentes',
        caixas: 5,
        nota: 'Nenhuma caixa fica vazia.',
      },
    },
    {
      i: 6,
      j: 6,
      kind: 'numeric',
      q: 'São 20 peças em 5 caixas. Nenhuma está vazia, e todas têm quantidades diferentes. Quantas peças, no máximo, a caixa mais cheia pode ter?',
      o: [],
      hint: 'Para uma caixa ter o máximo, as outras quatro precisam ter o mínimo.',
      lab: null,
      label: null,
      transfer: false,
      step: 'As outras quatro têm, no mínimo, 1, 2, 3 e 4 peças. Quanto sobra das 20?',
      fig: {
        t: 'gavetas',
        cap: 'Guarde 20 peças',
        pecas: 20,
        caixas: 5,
        nota: 'Todas com quantidades diferentes.',
      },
    },
    {
      i: 6,
      j: 7,
      kind: 'numeric',
      q: 'Três números inteiros somam 20. O maior deles vale, no mínimo, quanto?',
      o: [],
      hint: 'Para o maior ficar pequeno, os três precisam ser quase iguais.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Se nenhum passa de 6, a soma chega só a 18. Ainda faltam 2.',
      fig: {
        t: 'vezes',
        cap: 'Três números iguais',
        cada: 3,
        tem: 20,
        nome: 'Cada número',
        nomeTem: 'Soma:',
        max: 9,
      },
    },
    {
      i: 6,
      j: 8,
      kind: 'choice',
      q: 'Numa sala há 13 pessoas. Qual frase é verdade com certeza?',
      o: [
        'Duas fazem aniversário no mesmo mês',
        'Duas fazem aniversário no mesmo dia',
        'Alguém faz aniversário em maio',
        'Três fazem aniversário no mesmo mês',
      ],
      hint: 'Um ano tem quantos meses? Compare com a quantidade de pessoas.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Ponha uma pessoa em cada mês. Sobra alguém?',
      fig: {
        t: 'quadro',
        cap: 'Os 12 meses',
        de: 1,
        ate: 12,
        cols: 6,
        rot: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
        nota: 'Marque um mês para cada pessoa.',
      },
    },
    {
      i: 6,
      j: 9,
      kind: 'justification',
      rubric: ['Mostrei a montagem com 8 fichas.', 'Disse o que a nona ficha faz.'],
      q: 'São 4 caixas. Por que 9 fichas garantem 3 na mesma caixa, e 8 não? Conte como pensou.',
      o: [],
      e: 'Com 8 fichas dá para pôr 2 em cada caixa, e nenhuma tem 3. Então 8 não garante. A nona entra numa caixa que já tem 2 e completa 3. Por isso o menor número é 9.',
      hint: 'Ponha 8 fichas, duas em cada caixa. Alguma tem 3?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Com 8, nenhuma caixa tem 3. Onde a nona ficha pode entrar?',
      ask: {
        q: 'Com 8 fichas em 4 caixas, dá para nenhuma caixa ter 3?',
        o: ['Dá', 'Não dá'],
        a: 'Dá',
        r: { 'Não dá': 'Reparta 8 por 4. Quantas ficam em cada caixa?' },
        e: '8 ÷ 4 = 2: ficam 2 em cada caixa.',
        h: 'No quadro, aumente as fichas até 8 e olhe cada caixa.',
      },
    },
    {
      i: 54,
      j: 0,
      kind: 'numeric',
      q: 'Uma gaveta tem 6 meias azuis e algumas pretas. O menor número de meias que garante uma de cada cor é 10. Quantas pretas há?',
      o: [],
      hint: 'No maior azar, as primeiras meias saem todas da mesma cor. Pode ser a azul?',
      lab: null,
      label: null,
      transfer: false,
      step: 'A 10ª meia trouxe a outra cor. Quantas iguais saíram antes dela? Azuis só há 6.',
      fig: {
        t: 'gavetas',
        cap: 'O maior azar',
        conta: 'Meias tiradas',
        caixas: 2,
        nomes: ['Azuis', 'Pretas'],
        cabe: [6, 15],
        nota: 'Tire o máximo sem ter as duas cores. Só dá para tirar 6 azuis.',
      },
    },
    {
      i: 55,
      j: 0,
      kind: 'numeric',
      q: 'Cada uma de 5 chaves abre um de 5 cadeados. Testar é pôr uma chave num cadeado. Qual é o menor número de testes que garante saber a chave de cada cadeado?',
      o: [],
      hint: 'Fique com uma chave só. No maior azar, quantos cadeados você testa com ela?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Se 4 cadeados não abrem, a 1ª chave é do 5º. Foram 4 testes. Sobram 4 chaves e 4 cadeados.',
      fig: {
        t: 'pares',
        cap: 'Chave na linha, cadeado na coluna',
        lins: ['1', '2', '3', '4', '5'],
        cols: ['A', 'B', 'C', 'D', 'E'],
        nota: 'Marque os testes do maior azar, chave por chave.',
      },
    },
    {
      i: 56,
      j: 0,
      kind: 'numeric',
      q: 'Com 7 números inteiros quaisquer, dois deles têm sempre o mesmo resto na divisão por um certo número. Qual é o maior número que garante isso?',
      o: [],
      hint: 'Na divisão por 3, há 3 restos possíveis. Cada resto é uma caixa.',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 7 números. Quantos restos pode haver para algum se repetir com certeza?',
      fig: {
        t: 'tabela',
        cap: 'Os restos de cada divisão',
        cab: ['Dividir por', 'Restos'],
        lin: [
          ['4', '0, 1, 2, 3'],
          ['5', '0, 1, 2, 3, 4'],
        ],
      },
    },
    {
      i: 57,
      j: 0,
      kind: 'numeric',
      q: 'Um saco tem 6 balas de uva, 5 de limão e 4 de coco. Quantas você tira, sem olhar, para garantir 2 de uva e 1 de limão?',
      o: [],
      hint: 'Há dois azares para testar: faltar uva ou faltar limão.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Sem limão, podem sair 6 de uva e 4 de coco. Com uma uva só, saem 5 de limão e 4 de coco.',
      fig: {
        t: 'gavetas',
        cap: 'O maior azar',
        conta: 'Balas tiradas',
        caixas: 3,
        nomes: ['Uva', 'Limão', 'Coco'],
        cabe: [6, 5, 4],
        nota: 'Tire o máximo sem ter 2 de uva e 1 de limão.',
      },
    },
    {
      i: 14,
      j: 0,
      kind: 'choice',
      q: 'Qual número mostra que a frase “todo número ímpar é primo” é falsa?',
      o: ['9', '5', '3'],
      hint: 'Procure um número ímpar que tenha outro divisor, além do 1 e dele mesmo.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Primo tem só dois divisores. Veja no quadro os divisores de 3, 5 e 9.',
    },
    {
      i: 14,
      j: 1,
      kind: 'choice',
      q: 'Uma regra deu certo com três números. Isso prova que ela vale para todos?',
      o: [
        'Sim, três testes bastam',
        'Não, falta garantir os outros',
        'Sim, se os números forem grandes',
      ],
      hint: 'Três números deram certo. E o quarto?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Existem infinitos números. Três testes falam de quantos deles?',
    },
    {
      i: 14,
      j: 2,
      kind: 'choice',
      q: 'Todo múltiplo de 4 é par. Qual explicação vale para todos eles?',
      o: ['4 e 8 são pares', 'Cada grupo de 4 tem dois pares', 'Os dez primeiros são pares'],
      hint: 'A explicação precisa servir até para um número que você não testou.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Olhe um grupo de 4 no quadro. Ele se divide em pares?',
    },
    {
      i: 14,
      j: 3,
      kind: 'choice',
      q: 'Só uma de duas portas está aberta. A porta A está fechada. O que dá para concluir?',
      o: ['A está aberta', 'B está aberta', 'B também está fechada'],
      hint: 'Uma das duas portas está aberta. Não é a A.',
      lab: null,
      label: null,
      transfer: false,
      step: 'A porta A está fechada. Que porta sobra?',
    },
    {
      i: 14,
      j: 4,
      kind: 'choice',
      q: 'Regra: se chove, a quadra fecha. Hoje a quadra está aberta. O que dá para concluir?',
      o: ['Chove', 'O dia está quente', 'Não chove'],
      hint: 'Imagine que está chovendo. Como a quadra ficaria?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Com chuva, a quadra fecha. Mas hoje ela está aberta.',
    },
    {
      i: 14,
      j: 5,
      kind: 'choice',
      q: 'Qual par mostra que é falsa a frase “retângulos com a mesma área têm sempre o mesmo contorno”?',
      o: ['2 por 3 e 3 por 2', '1 por 12 e 3 por 4', '2 por 5 e 5 por 2'],
      hint: 'A área precisa ser igual, e o contorno precisa mudar.',
      lab: null,
      label: null,
      transfer: false,
      step: '1 × 12 e 3 × 4 dão a mesma área. Some os lados de cada um.',
    },
    {
      i: 9,
      j: 0,
      kind: 'choice',
      q: 'Debinha diz: “quanto maior o número, mais divisores ele tem”. Qual par mostra que ela errou?',
      o: ['4 e 6', '12 e 13', '10 e 12'],
      hint: 'Procure um número maior que tenha menos divisores.',
      lab: null,
      label: null,
      transfer: false,
      step: '12 tem 6 divisores: 1, 2, 3, 4, 6 e 12. Quantos tem o 13?',
    },
    {
      i: 9,
      j: 1,
      kind: 'numeric',
      q: 'Dedé diz: “todo número tem uma quantidade par de divisores”. Qual é o menor número maior que 1 que mostra que ele errou?',
      o: [],
      hint: 'Veja no quadro os divisores do 2, do 3 e dos próximos.',
      lab: null,
      label: null,
      transfer: false,
      step: '2 e 3 têm dois divisores cada um. Conte os do próximo número.',
    },
    {
      i: 9,
      j: 2,
      kind: 'choice',
      q: '“Todo número tem uma quantidade par de divisores” é falsa. Que começo deixa a frase certa?',
      o: ['Nenhum número', 'Todo número maior que 4', 'Alguns números'],
      hint: 'Teste cada frase com o 6 e com o 9.',
      lab: null,
      label: null,
      transfer: false,
      step: '6 tem quatro divisores e 9 tem três. Qual frase combina com os dois?',
    },
    {
      i: 78,
      j: 0,
      kind: 'justification',
      rubric: [
        'Disse quantos cartões sem listras bastam.',
        'Expliquei que os outros podem ter listras.',
      ],
      q: 'Dedé diz: “todo cartão triangular é listrado”. O que basta para a frase dele ser falsa? Conte por quê.',
      o: [],
      e: 'Basta um cartão triangular sem listras para a frase ser falsa. Os outros podem ter listras. Dizer que nenhum é listrado seria muito mais do que isso.',
      hint: 'Deixe um só cartão sem listras. A frase com “todo” ainda vale?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Um cartão sem listras derruba “todo”. E os outros três, podem ter listras?',
      ask: {
        q: 'No quadro, quantos cartões sem listras bastam para a frase “todo cartão triangular é listrado” ser falsa?',
        o: ['1', '2', '4'],
        a: '1',
        r: {
          2: 'Com um só sem listras, a frase já vale para todos?',
          4: 'Não é preciso tirar as listras de todos.',
        },
        e: 'Um cartão sem listras já derruba o “todo”.',
        h: 'Tire as listras de um cartão só e leia a frase de novo.',
      },
    },
    {
      i: 35,
      j: 0,
      kind: 'lab',
      rubric: [
        'Respeitar todas as pistas ou hipóteses',
        'Distinguir um caso de uma afirmação universal',
        'Justificar a conclusão',
      ],
      q: 'Só há uma pista: o Gato vem antes da Raposa. O Panda fica no meio sempre (é necessário), às vezes (é possível) ou nunca (é impossível)?',
      o: ['Necessário', 'Possível, mas não necessário', 'Impossível'],
      hint: null,
      lab: { kind: 'order', order: ['Raposa', 'Panda', 'Gato'], eliminated: [] },
      label: 'Sua conclusão',
      transfer: false,
    },
    {
      i: 35,
      j: 0,
      kind: 'lab',
      rubric: [
        'Respeitar todas as pistas ou hipóteses',
        'Distinguir um caso de uma afirmação universal',
        'Justificar a conclusão',
      ],
      q: 'Agora são duas pistas: o Panda vem antes do Gato, e o Gato vem antes da Raposa. O Panda no meio é necessário (sempre), só possível (às vezes) ou impossível (nunca)?',
      o: ['Necessário', 'Possível, mas não necessário', 'Impossível'],
      hint: null,
      lab: { kind: 'order', order: ['Panda', 'Gato', 'Raposa'], eliminated: [] },
      label: 'Sua conclusão',
      transfer: true,
    },
    {
      i: 15,
      j: 0,
      kind: 'choice',
      q: 'Qual frase é a negação de “todos os times fizeram ponto”?',
      o: [
        'Nenhum time fez ponto',
        'Alguns times fizeram ponto',
        'Pelo menos um time não fez ponto',
      ],
      hint: 'Quando a frase “todos os times fizeram ponto” deixa de ser verdade?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Imagine um só time sem ponto. A frase com “todos” ainda vale?',
    },
    {
      i: 15,
      j: 1,
      kind: 'choice',
      q: 'Regra: se um cartão tem estrela, ele vale dois pontos. Este cartão tem estrela. O que dá para concluir?',
      o: [
        'O cartão vale dois pontos',
        'Todo cartão de dois pontos tem estrela',
        'O cartão vale um ponto',
      ],
      hint: 'O cartão tem estrela. O que a regra diz sobre ele?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Tem estrela, então vale dois pontos. Qual resposta diz isso?',
    },
    {
      i: 15,
      j: 2,
      kind: 'choice',
      q: 'Todo múltiplo de 6 é múltiplo de 3. Um número é múltiplo de 3. O que dá para dizer dele?',
      o: [
        'Pode ser ou não múltiplo de 6',
        'Não é múltiplo de 6, com certeza',
        'É múltiplo de 6, com certeza',
      ],
      hint: 'Teste no quadro o 9 e o 12. Os dois são múltiplos de 3?',
      lab: null,
      label: null,
      transfer: false,
      step: '12 é múltiplo de 6. E o 9, que também é múltiplo de 3?',
    },
    {
      i: 15,
      j: 3,
      kind: 'choice',
      q: '“Todo quadrado é retângulo.” Qual frase diz a mesma coisa?',
      o: [
        'Todo retângulo é quadrado',
        'Se não é retângulo, não é quadrado',
        'Nenhum retângulo é quadrado',
      ],
      hint: 'Pense numa figura que não é retângulo. Ela pode ser um quadrado?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Os quadrados ficam dentro do grupo dos retângulos. E quem está fora desse grupo?',
      fig: {
        t: 'tabela',
        cap: 'Teste a frase em três figuras',
        cab: ['Figura', 'Retângulo?', 'Quadrado?'],
        lin: [
          ['5 por 5', 'sim', 'sim'],
          ['5 por 3', 'sim', 'não'],
          ['triângulo', 'não', 'não'],
        ],
      },
    },
    {
      i: 15,
      j: 4,
      kind: 'choice',
      q: 'É falso que algum cartão da caixa seja azul. O que dá para concluir?',
      o: ['Só um cartão é azul', 'Nenhum cartão é azul', 'Todos os cartões são azuis'],
      hint: 'Para “algum é azul” ser verdade, quantos azuis bastam?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Um azul já basta para a frase ser verdadeira. E ela é falsa.',
      fig: {
        t: 'quadro',
        cap: 'Marque os azuis em cada teste',
        de: 1,
        ate: 5,
        cols: 5,
        nota: 'Com um azul, a frase “algum é azul” é verdadeira?',
      },
    },
    {
      i: 15,
      j: 5,
      kind: 'choice',
      q: 'Debinha fez mais pontos que Dedé. Júlio fez mais que Helena e menos que Dedé. Quem fez menos pontos?',
      o: ['Debinha', 'Dedé', 'Helena', 'Júlio'],
      hint: 'Comece por Debinha e Dedé. Onde entra Júlio?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Do maior para o menor: Debinha, Dedé e Júlio. Onde entra Helena?',
      fig: {
        t: 'pistas',
        cap: 'Do maior para o menor',
        nomes: ['Debinha', 'Dedé', 'Helena', 'Júlio'],
        cols: ['1º', '2º', '3º', '4º'],
      },
    },
    {
      i: 15,
      j: 6,
      kind: 'numeric',
      q: 'Um número ímpar tem dois algarismos e é maior que 50. Os algarismos dele somam 6. Que número é?',
      o: [],
      hint: 'Quais números de dois algarismos têm soma 6? Comece com 15, 24, 33...',
      lab: null,
      label: null,
      transfer: false,
      step: 'Só dois deles passam de 50. Qual é ímpar?',
      sets: ['Júlio', 'Debinha', 'Dedé'],
      fig: {
        t: 'quadro',
        cap: 'De 51 a 70',
        de: 51,
        ate: 70,
        cols: 10,
        nota: 'Marque os que obedecem a todas as pistas.',
      },
    },
    {
      i: 15,
      j: 7,
      kind: 'numeric',
      q: 'Um número está entre 10 e 50. Ele deixa resto 2 na divisão por 5 e resto 1 na divisão por 8. Que número é?',
      o: [],
      hint: 'Liste os que deixam resto 1 na divisão por 8: 17, 25, 33...',
      lab: null,
      label: null,
      transfer: false,
      step: 'Os que deixam resto 2 na divisão por 5 terminam em 2 ou em 7.',
      fig: {
        t: 'quadro',
        cap: 'De 10 a 49',
        de: 10,
        ate: 49,
        cols: 10,
        nota: 'Marque os que obedecem às duas pistas.',
      },
    },
    {
      i: 15,
      j: 8,
      kind: 'ordering',
      q: 'Três caixas estão em fila: vermelha, azul e verde. A azul não está na ponta. A verde está logo depois da azul. Dedé diz: a vermelha está no meio. Ponha em ordem os passos para conferir.',
      o: [],
      hint: 'Uma pista só já mostra o lugar de uma caixa. Qual?',
      lab: null,
      label: null,
      transfer: false,
      order: [
        { id: 'solve', label: 'Com a azul no meio, uso a segunda: a verde fica no lugar 3' },
        {
          id: 'verify',
          label: 'Sobra o lugar 1 para a vermelha. Dedé errou: ela não está no meio',
        },
        { id: 'represent', label: 'Uso a primeira pista: a azul só pode ficar no meio' },
        { id: 'understand', label: 'Leio de novo as duas pistas e a resposta de Dedé' },
      ],
      step: 'Para achar o lugar da verde, você precisa saber onde está a azul.',
    },
    {
      i: 15,
      j: 9,
      kind: 'choice',
      q: 'Todo múltiplo de 6 é múltiplo de 3. Mas nem todo múltiplo de 3 é de 6. Qual número mostra isso?',
      o: ['12', '9', '18'],
      hint: 'Teste os três números no quadro. Qual resto não é zero?',
      lab: null,
      label: null,
      transfer: false,
      step: '12 = 2 × 6 e 18 = 3 × 6. E o 9?',
    },
    {
      i: 16,
      j: 0,
      kind: 'choice',
      q: 'Qual frase é a negação de “nenhum robô parou”?',
      o: ['Todos os robôs pararam', 'Pelo menos um robô parou', 'Pelo menos um robô não parou'],
      hint: 'O que basta acontecer para “nenhum robô parou” ser falsa?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Imagine 3 robôs. Se só um parou, a frase ainda é verdadeira?',
      fig: {
        t: 'quadro',
        cap: 'Marque os robôs que pararam',
        de: 1,
        ate: 4,
        cols: 4,
        rot: ['R1', 'R2', 'R3', 'R4'],
        nota: 'Com quantas marcas a frase deixa de valer?',
      },
    },
    {
      i: 16,
      j: 1,
      kind: 'choice',
      q: 'Qual regra continua certa quando você troca as duas partes de lugar?',
      o: [
        'Se é múltiplo de 6, é par',
        'Se é quadrado, tem 4 lados',
        'Se termina em 0, é múltiplo de 10',
      ],
      hint: 'Troque as partes de cada regra e procure um caso que desmente.',
      lab: null,
      label: null,
      transfer: false,
      step: 'O 4 é par. Ele é múltiplo de 6? Faça um teste assim em cada regra.',
      fig: {
        t: 'tabela',
        cap: 'As regras com as partes trocadas',
        cab: ['Se...', 'Então...'],
        lin: [
          ['é par', 'é múltiplo de 6'],
          ['tem 4 lados', 'é quadrado'],
          ['é múltiplo de 10', 'termina em 0'],
        ],
      },
    },
    {
      i: 16,
      j: 2,
      kind: 'choice',
      q: 'Todo cartão com estrela é azul. Nenhum cartão azul é redondo. O que é verdade com certeza?',
      o: [
        'Todo cartão azul tem estrela',
        'Nenhum cartão com estrela é redondo',
        'Algum cartão redondo tem estrela',
      ],
      hint: 'Pegue um cartão com estrela. De que cor ele é?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Com estrela, ele é azul. E um cartão azul pode ser redondo?',
      fig: {
        t: 'venn',
        cap: 'Onde cabe a estrela?',
        nomes: ['Azuis', 'Redondos'],
        val: { a: '', ab: '0', b: '' },
      },
    },
    {
      i: 16,
      j: 3,
      kind: 'choice',
      q: 'Três caixas têm as etiquetas “maçã”, “uva” e “misturada”. Todas as etiquetas estão erradas. Da caixa “misturada” saiu uma uva. O que há na caixa “uva”?',
      o: ['Só maçãs', 'Só uvas', 'Maçãs e uvas'],
      hint: 'A caixa “misturada” não é misturada, e saiu uma uva dela. O que ela tem?',
      lab: null,
      label: null,
      transfer: false,
      step: 'A caixa “misturada” só tem uvas. Sobram maçãs e as duas frutas para as outras caixas.',
      fig: {
        t: 'pistas',
        cap: 'O que há em cada caixa',
        nomes: ['“maçã”', '“uva”', '“misturada”'],
        cols: ['maçãs', 'uvas', 'as duas'],
      },
    },
    {
      i: 16,
      j: 4,
      kind: 'choice',
      q: 'Cada robô sempre diz a verdade ou sempre mente. O robô A diz: “B mente”. O robô B diz: “Nós dois mentimos”. Quem diz a verdade?',
      o: ['Só o A', 'Só o B', 'Os dois', 'Nenhum dos dois'],
      hint: 'Suponha que B diz a verdade. A fala dele pode ser verdadeira?',
      lab: null,
      label: null,
      transfer: false,
      step: 'B não pode dizer a verdade, porque a fala dele diz que ele mente. Então B mente. E o A?',
      fig: { t: 'pistas', cap: 'Teste cada robô', nomes: ['A', 'B'], cols: ['verdade', 'mentira'] },
    },
    {
      i: 16,
      j: 5,
      kind: 'choice',
      q: 'Quatro pessoas sentam em volta de uma mesa quadrada, uma de cada lado. Debinha fica de frente para Júlio. Dedé fica à direita de Debinha. Quem fica à direita de Júlio?',
      o: ['Debinha', 'Dedé', 'Helena'],
      hint: 'Júlio olha para Debinha. A direita dele é o mesmo lado da direita dela?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Os dois estão de frente um para o outro. A direita de um é a esquerda do outro.',
      fig: {
        t: 'figura',
        cap: 'A mesa vista de cima',
        lados: [10, 6],
        malha: false,
        pol: [
          [
            [
              [3.4, 1.6],
              [6.6, 1.6],
              [6.6, 4.4],
              [3.4, 4.4],
            ],
            'var(--edge)',
          ],
        ],
        cotas: [
          [5, 0.9, 'Debinha'],
          [5, 4.9, 'Júlio'],
          [7.8, 3, 'Dedé'],
          [2.6, 3, '?'],
        ],
        certo: 'Helena',
      },
    },
    {
      i: 16,
      j: 6,
      kind: 'numeric',
      q: 'Um número de três algarismos é par e maior que 200. Os algarismos somam 9, e o do meio é o dobro do primeiro. Que número é?',
      o: [],
      hint: 'Escolha o primeiro algarismo. O do meio é o dobro dele, e o último completa a soma 9.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Teste com 2 e 4 no começo. Depois com 3 e 6. Qual número fica par?',
      sets: ['Debinha', 'Helena', 'Zappy'],
      fig: {
        t: 'tabela',
        cap: 'O do meio é o dobro do primeiro',
        cab: ['1º', '2º', 'Soma dos dois'],
        lin: [
          ['2', '4', '6'],
          ['3', '6', '9'],
          ['4', '8', '12'],
        ],
      },
    },
    {
      i: 16,
      j: 7,
      kind: 'choice',
      q: 'Cada cartão tem uma letra de um lado e um número do outro. Regra: atrás de toda vogal há um número par. Na mesa você vê A, B, 4 e 7. Quais precisa virar para conferir a regra?',
      o: ['A e 4', 'Só o A', 'A e 7', 'Os quatro'],
      hint: 'Procure os cartões que podem derrubar a regra.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Só uma vogal com um número ímpar derruba a regra. Que cartões podem ser assim?',
      fig: {
        t: 'quadro',
        cap: 'Os quatro cartões',
        de: 1,
        ate: 4,
        cols: 4,
        rot: ['A', 'B', '4', '7'],
        nota: 'Marque os que você viraria.',
      },
    },
    {
      i: 16,
      j: 8,
      kind: 'choice',
      q: 'Debinha, Dedé e Zappy estão em fila, da esquerda para a direita. Zappy não está na ponta. Debinha está à esquerda de Zappy. Quem está no lugar 3?',
      o: ['Debinha', 'Dedé', 'Zappy'],
      hint: 'Comece pela pista de Zappy. Que lugar não é ponta?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Zappy está no lugar 2. Debinha está à esquerda dele. Que lugar sobra?',
    },
    {
      i: 16,
      j: 9,
      kind: 'justification',
      rubric: [
        'Dei um exemplo que derruba uma frase com “todo”.',
        'Expliquei por que um exemplo já basta.',
      ],
      q: 'Por que um único exemplo contrário derruba uma frase que começa com “todo”? Conte com um exemplo.',
      o: [],
      e: '“Todo” não aceita exceção. O 9 é ímpar e tem o divisor 3, então não é primo. Por causa dele, “todo número ímpar é primo” é falsa, mesmo que 3, 5 e 7 sejam primos.',
      hint: 'Pense na frase “todo número ímpar é primo”. Um exemplo que falha já basta?',
      lab: null,
      label: null,
      transfer: false,
      step: 'O 9 é ímpar e não é primo. Dá para dizer “todo” depois disso?',
      ask: {
        q: '3, 5 e 7 são ímpares e primos. O 9 é ímpar e não é primo. A frase “todo número ímpar é primo” é…',
        o: ['falsa', 'verdadeira'],
        a: 'falsa',
        r: { verdadeira: '“Todo” não aceita exceção. O 9 é uma.' },
        e: 'O 9 é a exceção.',
        h: 'O 9 está entre os números de que a frase fala?',
      },
    },
    {
      i: 18,
      j: 0,
      kind: 'choice',
      q: 'Uma pilha tem 12 fichas. Cada jogada tira 2. Dá para terminar com exatamente 1 ficha?',
      o: ['Não', 'Sim, em 5 jogadas', 'Sim, em 6 jogadas'],
      hint: 'Tire de 2 em 2 no quadro. Que números aparecem?',
      lab: null,
      label: null,
      transfer: false,
      step: '12, 10, 8, 6... Todos são pares. O 1 é par?',
    },
    {
      i: 18,
      j: 1,
      kind: 'choice',
      q: 'Qual é o resto de 38 dividido por 5?',
      o: ['7', '2', '3'],
      hint: 'Forme grupos de 5 até não caber mais nenhum.',
      lab: null,
      label: null,
      transfer: false,
      step: '7 grupos de 5 usam 35. Quanto falta para 38?',
    },
    {
      i: 18,
      j: 2,
      kind: 'choice',
      q: 'Dois números deixam resto 1 na divisão por 3. Qual é o resto da soma deles por 3?',
      o: ['0', '1', '2'],
      hint: 'Cada número é feito de grupos de 3 e mais 1 que sobra.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Junte as sobras: 1 + 1 = ? Isso forma um grupo de 3?',
    },
    {
      i: 18,
      j: 3,
      kind: 'choice',
      q: 'Uma sequência começa em 2 e soma 3 a cada passo. Qual destes números aparece nela?',
      o: ['20', '22', '21'],
      hint: 'Dê mais saltos no quadro. Que números aparecem?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Todo número da sequência é 2 mais grupos de 3. Tire 2 de cada opção.',
    },
    {
      i: 18,
      j: 4,
      kind: 'choice',
      q: 'A soma dos inteiros de 1 a 6 é par ou ímpar?',
      o: ['Não é possível saber', 'Ímpar', 'Par'],
      hint: 'Quantos números ímpares há de 1 a 6?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Os ímpares são 1, 3 e 5. Dois deles fazem par. E o terceiro?',
    },
    {
      i: 18,
      j: 5,
      kind: 'choice',
      q: 'Dá para cobrir um retângulo de 3 por 5 casas com peças de 2 casas, sem sobrepor e sem sobrar?',
      o: ['Sim, com 7 peças', 'Não, pois a área é ímpar', 'Sim, com 8 peças'],
      hint: 'Conte as casas do retângulo. Cada peça cobre 2.',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 3 × 5 = 15 casas. Dá para juntar 15 casas de 2 em 2?',
    },
    {
      i: 19,
      j: 0,
      kind: 'choice',
      q: 'A soma de 3 números ímpares é par ou ímpar?',
      o: ['depende dos valores', 'ímpar', 'par'],
      hint: 'Junte os ímpares de dois em dois. Sobra algum?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 3 ímpares: 1 dupla e 1 sozinho. Cada dupla soma um número par.',
    },
    {
      i: 19,
      j: 1,
      kind: 'choice',
      q: 'Você multiplica um número par por 2 números ímpares. O resultado é par ou ímpar?',
      o: ['ímpar', 'depende da ordem', 'par'],
      hint: 'Olhe só para o fator par. O que ele tem dentro?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Um número par é 2 vezes alguma coisa. Esse 2 some quando você multiplica?',
    },
    {
      i: 19,
      j: 2,
      kind: 'choice',
      q: 'Qual é o resto de 83 na divisão por 6?',
      o: ['5', '4', '6'],
      hint: 'Forme grupos de 6 até não caber mais nenhum.',
      lab: null,
      label: null,
      transfer: false,
      step: '13 grupos de 6 usam 78. Quanto falta para 83?',
    },
    {
      i: 19,
      j: 3,
      kind: 'choice',
      q: 'Uma sequência começa em 2 e soma 4 a cada passo. Dividindo por 2 qualquer número dela, qual é o resto?',
      o: ['0', '2', '1'],
      hint: 'Olhe os números da sequência. São pares ou ímpares?',
      lab: null,
      label: null,
      transfer: false,
      step: '2, 6, 10... Todos são pares. Que resto isso dá?',
    },
    {
      i: 19,
      j: 4,
      kind: 'choice',
      q: 'Dá para somar 4 números ímpares e achar um número ímpar?',
      o: ['Só se forem seguidos', 'Não', 'Sim, sempre'],
      hint: 'Junte os ímpares de dois em dois. Sobra algum?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 4 ímpares: 2 duplas e ninguém sozinho. Cada dupla soma um número par.',
    },
    {
      i: 19,
      j: 5,
      kind: 'choice',
      q: 'Em que algarismo termina 7 elevado a 5? São 5 fatores iguais a 7.',
      o: ['9', '5', '7'],
      hint: 'Multiplique e olhe só o último algarismo. Quando ele se repete?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Os finais são 7, 9, 3, 1 e recomeçam. O que fica no 5º lugar?',
    },
    {
      i: 19,
      j: 6,
      kind: 'numeric',
      q: 'Quanto falta somar a 74 para chegar ao próximo múltiplo de 9?',
      o: [],
      hint: 'Ache o próximo número da tabuada do 9.',
      lab: null,
      label: null,
      transfer: false,
      step: '74 dividido por 9 deixa resto 2. Quanto falta para completar 9?',
    },
    {
      i: 19,
      j: 7,
      kind: 'numeric',
      q: 'Quantos números ímpares existem de 1 até 31?',
      o: [],
      hint: 'Junte de dois em dois: 1 e 2, 3 e 4... Cada dupla tem um ímpar.',
      lab: null,
      label: null,
      transfer: false,
      step: 'De 1 a 30 são 15 duplas. O 31 ficou sozinho. Ele é ímpar?',
    },
    {
      i: 19,
      j: 8,
      kind: 'ordering',
      q: 'Dá para somar três ímpares e achar 20? Ponha os passos em ordem para responder sem testar números.',
      o: [],
      hint: 'Antes de somar, é preciso saber o tipo de cada número.',
      lab: null,
      label: null,
      transfer: false,
      order: [
        { id: 'represent', label: 'Juntar dois ímpares: a soma é par' },
        { id: 'solve', label: 'Juntar o terceiro: a soma fica ímpar' },
        { id: 'verify', label: 'Comparar: 20 é par, então não dá' },
        { id: 'understand', label: 'Ver que os três números são ímpares' },
      ],
      step: 'Só dá para comparar depois de descobrir se o resultado é par ou ímpar.',
    },
    {
      i: 19,
      j: 9,
      kind: 'justification',
      rubric: [
        'Dei um exemplo com números.',
        'Falei do que acontece com os dois que ficam sozinhos.',
      ],
      q: 'Por que a soma de dois números ímpares é sempre par? Conte com um exemplo.',
      o: [],
      e: 'Todo ímpar forma duplas e deixa 1 sozinho. Quando eu junto dois ímpares, os dois que estavam sozinhos formam mais uma dupla. Não sobra ninguém, então a soma é par. Por exemplo, 5 + 7 = 12.',
      hint: 'Pense em 5 e 7 bolinhas. Arrume cada um em duplas.',
      lab: null,
      label: null,
      transfer: false,
      step: 'No 5 sobra uma bolinha. No 7 também. O que acontece com as duas?',
      ask: {
        q: '5 deixa uma bolinha sem par, e 7 também. Juntando tudo, quantas ficam sem par?',
        o: ['0', '1', '2'],
        a: '0',
        r: {
          1: 'São duas bolinhas sozinhas. Elas podem formar uma dupla?',
          2: 'As duas sozinhas agora estão juntas. Forme uma dupla.',
        },
        e: 'As duas sozinhas formam uma dupla.',
        h: 'Junte a que sobrou do 5 com a que sobrou do 7.',
      },
    },
    {
      i: 53,
      j: 0,
      kind: 'choice',
      q: 'Dá para cobrir um tabuleiro de 5 por 5 casas com dominós de 2 casas, sem cortar e sem sobrepor?',
      o: ['Sim, com 12 dominós', 'Não, sempre sobra uma casa', 'Sim, com 13 dominós'],
      hint: 'Conte as casas do tabuleiro. Cada dominó cobre 2.',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 5 × 5 = 25 casas. Dá para juntar 25 de 2 em 2?',
    },
    {
      i: 20,
      j: 0,
      kind: 'numeric',
      q: 'No quadro estão 1, 2, 3 e 4. Você apaga dois números e escreve a soma deles. Repete até sobrar um só. Que número sobra?',
      o: [],
      hint: 'Compare a soma de todo o quadro antes e depois de uma jogada.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Troque o 1 e o 2 por 3. Some o quadro antes e some o quadro depois.',
      fig: {
        t: 'tabela',
        cap: 'Um jeito de jogar',
        cab: ['Jogada', 'Quadro'],
        lin: [
          ['começo', '1, 2, 3, 4'],
          ['1ª', '3, 3, 4'],
        ],
      },
    },
    {
      i: 20,
      j: 1,
      kind: 'choice',
      q: 'Há 8 moedas na mesa: 3 mostram cara e 5 mostram coroa. Cada jogada vira 2 moedas. Quantas caras podem aparecer depois de algumas jogadas?',
      o: ['4', '5', '6'],
      hint: 'Vire duas coroas. Quantas caras a mais aparecem?',
      lab: null,
      label: null,
      transfer: false,
      step: 'A quantidade de caras sobe 2, desce 2 ou fica igual. Ela começa em 3.',
      fig: {
        t: 'tabela',
        cap: 'O que uma jogada faz',
        cab: ['Vira', 'Caras'],
        lin: [
          ['duas caras', '2 a menos'],
          ['duas coroas', '2 a mais'],
          ['uma de cada', 'não muda'],
        ],
      },
    },
    {
      i: 20,
      j: 2,
      kind: 'numeric',
      q: 'Um número deixa resto 5 na divisão por 8. Que resto o triplo dele deixa na divisão por 8?',
      o: [],
      hint: 'O triplo junta três restos de 5. Quanto dá?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Três restos de 5 são 15. Dá para tirar mais um grupo de 8.',
      fig: {
        t: 'tabela',
        cap: 'Números com resto 5',
        cab: ['Número', 'Resto por 8', 'O triplo'],
        lin: [
          ['5', '5', '15'],
          ['13', '5', '39'],
          ['21', '5', '63'],
        ],
      },
    },
    {
      i: 20,
      j: 3,
      kind: 'numeric',
      q: 'Um número e a soma dos algarismos dele deixam o mesmo resto na divisão por 9. Qual é o resto de 2.345.678 na divisão por 9?',
      o: [],
      hint: 'Some os algarismos: 2 + 3 + 4 + 5 + 6 + 7 + 8.',
      lab: null,
      label: null,
      transfer: false,
      step: 'A soma dá 35. Quantos grupos de 9 cabem em 35, e quanto sobra?',
      fig: {
        t: 'texto',
        cap: 'A soma dos algarismos',
        linhas: ['2 + 3 + 4 + 5', '+ 6 + 7 + 8'],
        nota: 'Depois divida a soma por 9.',
      },
    },
    {
      i: 20,
      j: 4,
      kind: 'choice',
      q: 'Ponha + ou − na frente de cada número: 1, 2, 3, 4 e 5. Depois faça a conta. Qual destes resultados pode aparecer?',
      o: ['4', '7', '10'],
      hint: 'Com todos em +, dá 15. Troque o sinal do 1. Quanto a conta muda?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Trocar o sinal do 1 tira 2. Trocar o do 2 tira 4. O que esses tantos têm em comum?',
      fig: {
        t: 'tabela',
        cap: 'Trocar um sinal só',
        cab: ['Vira −', 'A conta'],
        lin: [
          ['o 1', '15 − 2 = 13'],
          ['o 2', '15 − 4 = 11'],
          ['o 3', '15 − 6 = 9'],
        ],
      },
    },
    {
      i: 20,
      j: 5,
      kind: 'choice',
      q: 'Em que algarismo termina 3 elevado a 8? São 8 fatores iguais a 3.',
      o: ['1', '8', '3'],
      hint: 'Multiplique e olhe só o último algarismo. Quando ele se repete?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Os finais são 3, 9, 7, 1 e recomeçam. O que fica no 8º lugar?',
    },
    {
      i: 20,
      j: 6,
      kind: 'numeric',
      q: 'Qual é o menor número de três algarismos divisível por 2, por 3 e por 5?',
      o: [],
      hint: 'Para ser divisível por 2 e por 5, em que algarismo ele termina?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Os que servem vão de 30 em 30: 30, 60, 90...',
      fig: { t: 'divide', cap: 'Divida os três por 3', as: [100, 110, 120], min: 2, max: 5 },
    },
    {
      i: 20,
      j: 7,
      kind: 'numeric',
      q: 'De 1 a 100, quantos números são divisíveis por 2 e também por 3?',
      o: [],
      hint: 'O primeiro é o 6. Qual é o próximo?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Eles vão de 6 em 6. Quantos grupos de 6 cabem em 100?',
      fig: {
        t: 'vezes',
        cap: 'De 6 em 6',
        cada: 6,
        tem: 100,
        nome: 'Quantos',
        nomeTem: 'Vai até',
        max: 18,
      },
    },
    {
      i: 20,
      j: 8,
      kind: 'ordering',
      q: 'Debinha diz: somei 3 números ímpares e deu 14. Ponha em ordem os passos para conferir.',
      o: [],
      hint: 'Comece por dois números. O terceiro entra depois.',
      lab: null,
      label: null,
      transfer: false,
      order: [
        { id: 'represent', label: 'Somo dois deles: ímpar mais ímpar dá par' },
        { id: 'verify', label: 'Comparo: 14 é par. Debinha errou alguma conta' },
        { id: 'understand', label: 'Leio de novo: são 3 números, todos ímpares' },
        { id: 'solve', label: 'Junto o terceiro: par mais ímpar dá ímpar' },
      ],
      step: 'Para comparar com 14, você precisa saber se a soma dos três é par ou ímpar.',
    },
    {
      i: 20,
      j: 9,
      kind: 'choice',
      q: 'Você soma 4 números ímpares. Qual destes totais nunca aparece?',
      o: ['24', '35', '30'],
      hint: 'Junte os 4 ímpares de dois em dois. Que tipo de número é a soma?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Cada dupla de ímpares soma um número par. Qual total não é par?',
    },
    {
      i: 21,
      j: 0,
      kind: 'choice',
      q: 'O visor de um cofre mostra 10. Um botão soma 4, e o outro tira 6. Qual destes números pode aparecer no visor?',
      o: ['25', '31', '48'],
      hint: 'Aperte cada botão uma vez. O número continua par?',
      lab: null,
      label: null,
      transfer: false,
      step: 'O 10 é par, o 4 é par e o 6 é par. O visor pode mostrar um ímpar?',
      fig: {
        t: 'tabela',
        cap: 'Um toque em cada botão',
        cab: ['Botão', 'O 10 vira'],
        lin: [
          ['+ 4', '14'],
          ['− 6', '4'],
          ['os dois', '8'],
        ],
      },
    },
    {
      i: 21,
      j: 1,
      kind: 'numeric',
      q: 'O número 24□ é divisível por 4. Qual é o maior algarismo que pode ir no lugar do quadrado?',
      o: [],
      hint: 'Um número é divisível por 4 quando os dois últimos algarismos formam um número divisível por 4.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Olhe só o fim: 49, 48, 47... Qual é o primeiro divisível por 4?',
      fig: {
        t: 'tabela',
        cap: 'Os dois últimos algarismos',
        cab: ['Número', 'Fim', 'Por 4'],
        lin: [
          ['240', '40', 'não sobra'],
          ['242', '42', 'sobra 2'],
          ['244', '44', 'não sobra'],
        ],
      },
    },
    {
      i: 21,
      j: 2,
      kind: 'numeric',
      q: 'Dedé escreveu 12 números inteiros seguidos. Quantos deles são divisíveis por 3, seja qual for o começo?',
      o: [],
      hint: 'Escolha um começo e teste. Depois teste outro começo.',
      lab: null,
      label: null,
      transfer: false,
      step: 'De cada 3 números seguidos, exatamente 1 é divisível por 3.',
      fig: {
        t: 'quadro',
        cap: 'Um começo possível: 5',
        de: 5,
        ate: 16,
        cols: 6,
        nota: 'Marque os divisíveis por 3.',
      },
    },
    {
      i: 21,
      j: 3,
      kind: 'numeric',
      q: 'Some todos os números de 1 até 20. Quanto dá?',
      o: [],
      hint: 'Junte o primeiro com o último: 1 + 20. Depois 2 + 19. O que acontece?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Cada par dá 21. Quantos pares há de 1 a 20?',
      fig: {
        t: 'tabela',
        cap: 'Pares com a mesma soma',
        cab: ['Par', 'Soma'],
        lin: [
          ['1 e 20', '21'],
          ['2 e 19', '21'],
          ['3 e 18', '21'],
        ],
      },
    },
    {
      i: 21,
      j: 4,
      kind: 'numeric',
      q: 'Três números seguidos somam 48. Qual é o do meio?',
      o: [],
      hint: 'O menor tem 1 a menos que o do meio, e o maior tem 1 a mais.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Passe 1 do maior para o menor. Os três ficam iguais.',
      fig: { t: 'faixa', cap: 'Os três, depois de igualar', todo: 48, n: 3, max: 20 },
    },
    {
      i: 21,
      j: 5,
      kind: 'numeric',
      q: 'O maior divisor comum de dois números é 6. O menor múltiplo comum é 36. Um deles é 12. Qual é o outro?',
      o: [],
      hint: 'O outro número é divisível por 6 e cabe certinho em 36.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Os candidatos são 6, 12, 18 e 36. Teste cada um com o 12.',
      fig: { t: 'divide', cap: 'Quem divide o 12 e o 36?', as: [12, 36], min: 1, max: 12 },
    },
    {
      i: 21,
      j: 6,
      kind: 'numeric',
      q: 'Qual é o menor número, maior que 1, que deixa resto 1 na divisão por 2, por 3 e por 4?',
      o: [],
      hint: 'Primeiro ache um número que os três dividem sem sobra.',
      lab: null,
      label: null,
      transfer: false,
      step: 'O 12 não deixa resto com nenhum dos três. E se você somar 1?',
      fig: {
        t: 'quadro',
        cap: 'De 2 a 31',
        de: 2,
        ate: 31,
        cols: 10,
        nota: 'Marque os que deixam resto 1 nas três divisões.',
      },
    },
    {
      i: 21,
      j: 7,
      kind: 'numeric',
      q: 'De 1 a 50, quantos números têm uma quantidade ímpar de divisores?',
      o: [],
      hint: 'Os divisores andam em pares: no 6, 1 com 6 e 2 com 3. Quando um deles fica sem par?',
      lab: null,
      label: null,
      transfer: false,
      step: 'No 9, o 3 faz par com ele mesmo. Isso só acontece com 1, 4, 9, 16...',
      fig: {
        t: 'tabela',
        cap: 'Conte os divisores',
        cab: ['Número', 'Divisores'],
        lin: [
          ['4', '1, 2, 4'],
          ['6', '1, 2, 3, 6'],
          ['9', '1, 3, 9'],
          ['10', '1, 2, 5, 10'],
        ],
      },
    },
    {
      i: 21,
      j: 8,
      kind: 'choice',
      q: 'Debinha quer somar 5 números ímpares e chegar a 20. Ela testou 1 + 3 + 5 + 7 + 9 e achou 25. Dedé juntou os ímpares em pares. O que é certo dizer?',
      o: [
        'Dá para chegar a 20 trocando os números',
        'Nunca dá 20, porque a soma é sempre ímpar',
        'Só os números de Debinha não chegam a 20',
      ],
      hint: 'Junte os 5 ímpares de dois em dois. Sobra algum?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Duas duplas somam um número par. Com o quinto, que é ímpar, o que acontece?',
    },
    {
      i: 21,
      j: 9,
      kind: 'numeric',
      q: 'As potências de 3 terminam em 3, 9, 7, 1 e recomeçam. Em que algarismo termina 3 elevado a 22?',
      o: [],
      hint: 'O ciclo tem 4 finais. Quantos ciclos completos cabem em 22?',
      lab: null,
      label: null,
      transfer: false,
      step: '5 ciclos usam 20 fatores. Faltam 2. Quais são os dois primeiros finais?',
    },
    {
      i: 48,
      j: 0,
      kind: 'justification',
      rubric: [
        'Dei um exemplo com três números seguidos.',
        'Mostrei que a soma é 3 vezes algum número.',
      ],
      q: 'Por que a soma de três números seguidos está sempre na tabuada do 3? Conte com um exemplo.',
      o: [],
      e: 'Em três números seguidos, o maior dá 1 para o menor e os três ficam iguais ao do meio. A soma é 3 vezes o do meio. Por exemplo, 7 + 8 + 9 = 3 × 8 = 24.',
      hint: 'Tire 1 do maior e dê para o menor. Como ficam os três?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Em 7, 8 e 9, o 9 dá 1 para o 7. Ficam três números iguais.',
      ask: {
        q: '7 + 8 + 9 é igual a 3 vezes qual número?',
        o: ['7', '8', '9'],
        a: '8',
        r: { 7: '3 × 7 = 21, e a soma dá 24.', 9: '3 × 9 = 27, e a soma dá 24.' },
        e: '3 × 8 = 24, o número do meio.',
        h: 'Some 7 + 8 + 9 e divida por 3.',
      },
    },
    {
      i: 77,
      j: 0,
      kind: 'choice',
      q: 'Comece em (3, 9). Cada jogada soma 1 ao primeiro número e tira 1 do segundo. A qual par dá para chegar?',
      o: ['(5, 8)', '(6, 7)', '(5, 7)'],
      hint: 'Some os dois números antes e depois de uma jogada. O que mudou?',
      lab: null,
      label: null,
      transfer: false,
      step: '3 + 9 = 12, e a soma não muda. Qual par também soma 12?',
    },
    {
      i: 29,
      j: 0,
      kind: 'lab',
      rubric: [
        'Usar posições a partir de 1.',
        'Relacionar cada representação com a regra declarada.',
        'Distinguir uma previsão apoiada na regra de uma prova de que ela é a única possível.',
      ],
      q: 'A sequência cresce sempre pelo mesmo salto. Escreva a regra que dá o valor na posição n. Use n, números, parênteses e + − * /.',
      o: [],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
      lab: {
        rule: 'linear',
        start: 2,
        step: 2,
        ratio: 2,
        position: 6,
        visible: 6,
        second: 3,
        period: 3,
        multiplyFirst: false,
        showSum: false,
      },
      label: 'Regra para a posição n',
      transfer: false,
    },
    {
      i: 29,
      j: 0,
      kind: 'lab',
      rubric: [
        'Usar posições a partir de 1.',
        'Relacionar cada representação com a regra declarada.',
        'Distinguir uma previsão apoiada na regra de uma prova de que ela é a única possível.',
      ],
      q: 'Agora o começo e o salto mudaram. Escreva a regra que dá o valor na posição n. Use n, números, parênteses e + − * /.',
      o: [],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
      lab: {
        rule: 'linear',
        start: 3,
        step: 3,
        ratio: 3,
        position: 7,
        visible: 6,
        second: 4,
        period: 4,
        multiplyFirst: true,
        showSum: false,
      },
      label: 'Regra para a posição n',
      transfer: true,
    },
    {
      i: 30,
      j: 0,
      kind: 'lab',
      rubric: [
        'Usar posições a partir de 1.',
        'Relacionar cada representação com a regra declarada.',
        'Distinguir uma previsão apoiada na regra de uma prova de que ela é a única possível.',
      ],
      q: 'As regras A e B dão os mesmos valores nas posições 1, 2 e 3. Depois a B muda. Qual é o valor da B na posição 6?',
      o: [],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
      lab: {
        rule: 'competing',
        start: 2,
        step: 2,
        ratio: 2,
        position: 6,
        visible: 6,
        second: 3,
        period: 3,
        multiplyFirst: false,
        showSum: false,
      },
      label: 'Valor da B na posição 6',
      transfer: false,
    },
    {
      i: 30,
      j: 0,
      kind: 'lab',
      rubric: [
        'Usar posições a partir de 1.',
        'Relacionar cada representação com a regra declarada.',
        'Distinguir uma previsão apoiada na regra de uma prova de que ela é a única possível.',
      ],
      q: 'As duas regras mudaram, mas ainda são iguais nas posições 1, 2 e 3. Qual é o valor da B na posição 7?',
      o: [],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
      lab: {
        rule: 'competing',
        start: 3,
        step: 3,
        ratio: 3,
        position: 7,
        visible: 6,
        second: 4,
        period: 4,
        multiplyFirst: true,
        showSum: false,
      },
      label: 'Valor da B na posição 7',
      transfer: true,
    },
    {
      i: 31,
      j: 0,
      kind: 'lab',
      rubric: [
        'Relacionar a resposta à montagem atual.',
        'Comparar pelo menos duas configurações.',
        'Explicar as condições necessárias para a regra valer.',
      ],
      q: 'O ponteiro sai do 0 e dá sempre o mesmo salto. Depois de quantos saltos ele para no 0 pela primeira vez?',
      o: [],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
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
      label: 'Quantidade de saltos',
      transfer: false,
    },
    {
      i: 31,
      j: 0,
      kind: 'lab',
      rubric: [
        'Relacionar a resposta à montagem atual.',
        'Comparar pelo menos duas configurações.',
        'Explicar as condições necessárias para a regra valer.',
      ],
      q: 'Agora o relógio tem mais casas. Depois de quantos saltos o ponteiro para no 0 pela primeira vez?',
      o: [],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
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
      label: 'Quantidade de saltos',
      transfer: true,
    },
    {
      i: 98,
      j: 0,
      kind: 'numeric',
      q: 'O bloco estrela, círculo, quadrado se repete. Na posição 35 há um círculo. Qual é a próxima posição com círculo?',
      o: [],
      hint: 'O bloco tem 3 figuras. De quantas em quantas posições cada uma volta?',
      lab: null,
      label: null,
      transfer: false,
      step: 'O círculo volta de 3 em 3 posições: 35 + 3 = ?',
    },
    {
      i: 99,
      j: 0,
      kind: 'choice',
      q: 'O bloco estrela, círculo, quadrado se repete. Na posição 36 há um quadrado. Que figura está na posição 100?',
      o: ['círculo', 'quadrado', 'estrela'],
      hint: 'O quadrado fecha cada bloco de 3: posições 3, 6, 9...',
      lab: null,
      label: null,
      transfer: false,
      step: '99 está na tabuada do 3, então tem um quadrado. O que vem depois?',
    },
    {
      i: 100,
      j: 0,
      kind: 'numeric',
      q: 'O bloco estrela, círculo, quadrado se repete. Na posição 37 há uma estrela. Qual foi a posição da estrela anterior?',
      o: [],
      hint: 'A mesma figura volta de 3 em 3 posições, para a frente e para trás.',
      lab: null,
      label: null,
      transfer: false,
      step: '37 − 3 = ?',
    },
    {
      i: 101,
      j: 0,
      kind: 'justification',
      rubric: ['Falei do tamanho do bloco.', 'Usei a distância entre as duas posições.'],
      q: 'Na posição 38 há um círculo, no bloco estrela, círculo, quadrado. Como saber, sem desenhar tudo, que a posição 41 também tem um círculo? Conte.',
      o: [],
      e: 'O bloco tem 3 figuras, então cada uma volta de 3 em 3 posições. De 38 para 41 são 3 posições: um bloco inteiro. Por isso na posição 41 também há um círculo.',
      hint: 'O bloco tem 3 figuras. O que acontece depois de 3 posições?',
      lab: null,
      label: null,
      transfer: false,
      step: '38 + 3 = 41. Que figura está três posições depois de um círculo?',
      ask: {
        q: 'De quantas em quantas posições o círculo volta?',
        o: ['2', '3', '6'],
        a: '3',
        r: {
          2: 'Entre um círculo e outro há um quadrado e uma estrela. Conte de novo.',
          6: 'De 6 em 6 ele também aparece, mas ele volta antes disso.',
        },
        e: 'O bloco tem 3 figuras.',
        h: 'Conte quantas figuras tem o bloco.',
      },
    },
    {
      i: 2,
      j: 0,
      kind: 'choice',
      q: 'Uma oficina separou 5/6 de 48 peças. Quantas peças ela separou?',
      o: ['8', '48', '40'],
      hint: 'Reparta 48 em 6 partes iguais. Quantas peças tem uma parte?',
      lab: null,
      label: null,
      transfer: false,
      step: '48 ÷ 6 = 8 peças em cada parte. São 5 partes: 5 × 8 = ?',
    },
    {
      i: 2,
      j: 1,
      kind: 'choice',
      q: 'Qual destas frações está mais perto de 1?',
      o: ['14/15', '9/12', '7/10'],
      hint: 'Veja quanto falta em cada fração para chegar a 1.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Faltam 1/15, 3/12 e 3/10. Qual desses pedaços é o menor?',
    },
    {
      i: 2,
      j: 2,
      kind: 'choice',
      q: 'Que número falta para as frações valerem o mesmo: 5/8 = ?/24?',
      o: ['14', '15', '8'],
      hint: 'De 8 para 24, por quanto o número de baixo foi multiplicado?',
      lab: null,
      label: null,
      transfer: false,
      step: '8 × 3 = 24. Faça o mesmo com o número de cima: 5 × 3 = ?',
    },
    {
      i: 2,
      j: 3,
      kind: 'choice',
      q: 'Numa faixa, 5/16 foram pintados de azul e 7/16 de amarelo. Que fração da faixa foi pintada?',
      o: ['12/32', '2/16', '12/16'],
      hint: 'As partes têm o mesmo tamanho. Conte quantas foram pintadas.',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 5 partes azuis e 7 amarelas: 5 + 7 = ? Cada uma vale 1/16.',
    },
    {
      i: 2,
      j: 4,
      kind: 'choice',
      q: 'Uma coleção tem 12 cartões verdes. Ao todo são 18 cartões. Que fração deles é verde?',
      o: ['2/3', '3/2', '6/2'],
      hint: 'Embaixo vai o total de cartões. E em cima?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 12 verdes em 18. Divida os dois números por 6.',
    },
    {
      i: 2,
      j: 5,
      kind: 'choice',
      q: 'Uma trilha tem 7/15 já percorridos. Que fração ainda falta?',
      o: ['7/15', '8/15', '8/30'],
      hint: 'A trilha inteira são 15 partes de 15. Quantas já foram?',
      lab: null,
      label: null,
      transfer: false,
      step: '15 − 7 = ? Cada parte continua valendo 1/15.',
    },
    {
      i: 2,
      j: 6,
      kind: 'numeric',
      q: 'Uma receita usa 4 copos de água para 20 porções. Quantos copos são para 35 porções?',
      o: [],
      hint: 'Quantas porções saem de um copo de água?',
      lab: null,
      label: null,
      transfer: false,
      step: '4 copos para 20 porções: 1 copo faz 5 porções. E 35 porções?',
    },
    {
      i: 2,
      j: 7,
      kind: 'numeric',
      q: 'Uma corda de 42 metros vai ser cortada em partes de 7/2 de metro. Quantas partes completas saem?',
      o: [],
      hint: '7/2 de metro são 3 metros e meio. Quantas partes fazem 7 metros?',
      lab: null,
      label: null,
      transfer: false,
      step: '2 partes de 3,5 m fazem 7 metros. Quantas vezes 7 cabe em 42?',
    },
    {
      i: 2,
      j: 8,
      kind: 'choice',
      q: 'Quanto é 3/4 de 20? Debinha fez 20 ÷ 4 e depois × 3. Dedé fez 20 × 3 e depois ÷ 4. Quem chegou à resposta certa?',
      o: ['Só Debinha', 'Só Dedé', 'Os dois', 'Nenhum dos dois'],
      hint: 'Faça a conta de cada um até o fim.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Debinha: 20 ÷ 4 = 5 e 5 × 3 = ? Dedé: 20 × 3 = 60 e 60 ÷ 4 = ?',
    },
    {
      i: 2,
      j: 9,
      kind: 'choice',
      q: 'Qual conta dá o mesmo que 3 ÷ 1/4?',
      o: ['3 ÷ 4', '3 × 4', '3 × 1/4'],
      hint: 'Quantos pedaços de 1/4 cabem em 1 inteiro?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Em 1 inteiro cabem 4 pedaços de 1/4. E em 3 inteiros?',
    },
    {
      i: 25,
      j: 0,
      kind: 'lab',
      rubric: [
        'Contei quantos metros tem a metade de cada faixa.',
        'Expliquei que a metade depende do tamanho da faixa.',
      ],
      q: 'Pinte a metade de cada faixa. As duas metades têm os mesmos metros? Conte por quê.',
      o: [],
      hint: 'Aceita 1/2, 0,5 ou 0.5. Não é preciso digitar a unidade.',
      lab: {
        first: { whole: 1, pieces: [1, 1, 2, 4], painted: [false, false, false, false] },
        second: { whole: 2, pieces: [1, 1, 1, 1], painted: [true, true, false, false] },
        quantity: 24,
        representation: 'faixa',
      },
      label: 'Por que as medidas são diferentes?',
      transfer: false,
      ask: {
        q: 'A faixa B tem 2 m. Quantos metros tem a metade dela?',
        o: ['2', '1', '1/2'],
        a: '1',
        r: {
          2: '2 m é a faixa B inteira. A pergunta quer a metade.',
          '1/2': '1/2 m é a metade da faixa A, que tem 1 m.',
        },
        e: '2 ÷ 2 = 1.',
        h: 'Reparta 2 metros em duas partes iguais.',
      },
    },
    {
      i: 25,
      j: 0,
      kind: 'lab',
      rubric: [
        'Contei quantos metros tem a metade de cada faixa.',
        'Expliquei que a metade depende do tamanho da faixa.',
      ],
      q: 'Agora a faixa B tem 3 metros. Pinte a metade de cada faixa. As duas metades têm os mesmos metros? Conte por quê.',
      o: [],
      hint: 'Aceita 1/2, 0,5 ou 0.5. Não é preciso digitar a unidade.',
      lab: {
        first: {
          whole: 1,
          pieces: [1, 1, 1, 1, 2, 2],
          painted: [false, false, false, false, false, false],
        },
        second: { whole: 3, pieces: [1, 1, 1, 1], painted: [true, true, false, false] },
        quantity: 36,
        representation: 'faixa',
      },
      label: 'Por que as medidas são diferentes?',
      transfer: true,
      ask: {
        q: 'A faixa B tem 3 m. Quantos metros tem a metade dela?',
        o: ['1 e 1/2', '3', '1/2'],
        a: '1 e 1/2',
        r: {
          3: '3 m é a faixa B inteira. A pergunta quer a metade.',
          '1/2': '1/2 m é a metade da faixa A, que tem 1 m.',
        },
        e: '3 ÷ 2 = 1 e 1/2.',
        h: 'Reparta 3 metros em duas partes iguais.',
      },
    },
    {
      i: 26,
      j: 0,
      kind: 'lab',
      rubric: [
        'A base da razão ou porcentagem está identificada.',
        'A unidade e o fator usados combinam com a situação.',
        'A conclusão considera cada mudança na ordem indicada.',
      ],
      q: 'Uma mistura tem suco e água. Primeiro, toque no que mantém o mesmo sabor. Depois responda: que porcentagem da mistura original é suco?',
      o: [],
      hint: 'Use decimal ou fração. Se houver muitas casas, arredonde para 4 casas decimais.',
      lab: {
        base: 200,
        percent: 25,
        otherPercent: 60,
        otherBase: 240,
        change: 20,
        secondChange: -20,
        partA: 2,
        partB: 3,
        factor: 2,
        addition: 1,
        workers: 3,
        work: 24,
      },
      label: 'Porcentagem de suco',
      transfer: false,
    },
    {
      i: 26,
      j: 0,
      kind: 'lab',
      rubric: [
        'A base da razão ou porcentagem está identificada.',
        'A unidade e o fator usados combinam com a situação.',
        'A conclusão considera cada mudança na ordem indicada.',
      ],
      q: 'Agora a mistura é outra. Primeiro, toque no que mantém o mesmo sabor. Depois responda: que porcentagem da mistura original é suco?',
      o: [],
      hint: 'Use decimal ou fração. Se houver muitas casas, arredonde para 4 casas decimais.',
      lab: {
        base: 300,
        percent: 25,
        otherPercent: 40,
        otherBase: 360,
        change: 30,
        secondChange: -20,
        partA: 3,
        partB: 3,
        factor: 2,
        addition: 1,
        workers: 4,
        work: 24,
      },
      label: 'Porcentagem de suco',
      transfer: true,
    },
    {
      i: 36,
      j: 0,
      kind: 'numeric',
      q: 'Debinha e Dedé têm 48 peças cada um. Debinha usa metade e depois um terço do que sobrou. Dedé usa um terço e depois metade do que sobrou. Com quantas peças cada um fica?',
      o: [],
      hint: 'Siga um dos dois de cada vez. O que sobra depois do primeiro uso?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Debinha fica com 24 e ainda usa um terço disso. 24 ÷ 3 = 8. Quanto sobra?',
    },
    {
      i: 37,
      j: 0,
      kind: 'numeric',
      q: 'Um preço subiu 25%. Qual é a porcentagem de queda que leva o preço de volta ao valor de antes?',
      o: [],
      hint: 'Comece com R$ 100. Com o aumento, ele vai a R$ 125. Quantos reais precisam sair?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Precisam sair 25 dos 125 reais. Que parte de 125 é isso?',
      fig: {
        t: 'razao',
        cap: 'Partes do preço novo',
        nomes: ['Porcentagem', 'Reais'],
        a: 100,
        b: 125,
        ks: [1, 0.5, 0.1, 0.2],
        alvo: 0.2,
        pede: 0,
        unid: ['%', ''],
      },
    },
    {
      i: 38,
      j: 0,
      kind: 'numeric',
      q: 'Um copo tem 200 mL de mistura, e 10% é suco. Quantos mL de suco puro você põe para o suco passar a ser 20%?',
      o: [],
      hint: 'A água não muda. Quantos mL de água há no copo?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 180 mL de água. No fim, ela é 80% da mistura.',
      fig: {
        t: 'tabela',
        cap: 'Ponha suco aos poucos',
        cab: ['Suco a mais', 'Suco', 'Mistura'],
        lin: [
          ['0', '20', '200'],
          ['10', '30', '210'],
          ['20', '40', '220'],
          ['30', '50', '230'],
        ],
      },
    },
    {
      i: 39,
      j: 0,
      kind: 'numeric',
      q: '25% de um número é 30. Quanto é 40% desse número?',
      o: [],
      hint: 'Se 25% é 30, quanto é 5%?',
      lab: null,
      label: null,
      transfer: false,
      step: '5% é 6. Quantas vezes 5% cabe em 40%?',
      fig: {
        t: 'razao',
        cap: 'Da parte para o todo',
        nomes: ['Porcentagem', 'Vale'],
        a: 25,
        b: 30,
        ks: [1, 0.2, 4, 1.6],
        alvo: 1.6,
        unid: ['%', ''],
      },
    },
    {
      i: 40,
      j: 0,
      kind: 'numeric',
      q: 'Um jogo custava 100 moedas. O preço subiu 20% e depois caiu 20%. Quantas moedas ele custa agora?',
      o: [],
      hint: 'O desconto é de 20% do preço novo, não do antigo.',
      lab: null,
      label: null,
      transfer: false,
      step: '100 + 20 = 120. Quanto é 20% de 120? Tire do 120.',
    },
    {
      i: 11,
      j: 0,
      kind: 'numeric',
      q: 'Um jogo custava 100 moedas. Teve 20% de desconto e depois mais 10%. Quantas moedas ele custa agora?',
      o: [],
      hint: 'O segundo desconto é sobre o preço que já baixou.',
      lab: null,
      label: null,
      transfer: false,
      step: '100 − 20 = 80. Quanto é 10% de 80? Tire do 80.',
    },
    {
      i: 11,
      j: 1,
      kind: 'choice',
      q: 'Um jogo de 100 moedas teve 20% de desconto e depois mais 10%. O segundo desconto é 10% de quanto?',
      o: ['100', '80', '20'],
      hint: 'O segundo desconto vem depois do primeiro. Quanto custa o jogo nessa hora?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Depois do primeiro desconto: 100 − 20 = ?',
    },
    {
      i: 11,
      j: 2,
      kind: 'justification',
      rubric: ['Fiz a conta nas duas ordens.', 'Disse se o preço final muda e por quê.'],
      q: 'Um jogo custa 100 moedas e tem dois descontos: 20% e 10%. Trocar a ordem dos descontos muda o preço final? Conte como pensou.',
      o: [],
      e: 'Não muda. Tirando 20% e depois 10%: 100, 80, 72. Tirando 10% e depois 20%: 100, 90, 72. Nos dois caminhos eu multiplico por 0,8 e por 0,9, e a ordem da multiplicação não muda o resultado.',
      hint: 'Troque a ordem no quadro. O preço final mudou?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Numa ordem: 100, 80, 72. Na outra: 100, 90 e depois?',
      ask: {
        q: '100 moedas, com 10% de desconto e depois 20%. Quanto fica?',
        o: ['70', '72', '80'],
        a: '72',
        r: {
          70: 'O segundo desconto é sobre 90, não sobre 100.',
          80: '80 é só com o desconto de 20%. Falta o de 10%.',
        },
        e: '100 − 10 = 90 e 20% de 90 são 18: 90 − 18 = 72.',
        h: 'Depois do primeiro desconto, o preço é 90. Quanto é 20% de 90?',
      },
    },
    {
      i: 49,
      j: 0,
      kind: 'numeric',
      q: 'Uma tira mede 24 cm e a outra mede 36 cm. Você vai cortar as duas em pedaços iguais, sem sobra. Quantos centímetros tem o maior pedaço que serve para as duas tiras?',
      o: [],
      hint: 'O pedaço precisa caber certinho nas duas tiras. Teste um tamanho no quadro.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Alguns que servem: 2, 3, 4, 6. Procure um maior que caiba em 24 e em 36.',
    },
    {
      i: 50,
      j: 0,
      kind: 'numeric',
      q: 'Uma folha de 30 cm por 45 cm vai ser cortada em quadrados iguais, os maiores possíveis, sem sobra. Quantos quadrados saem?',
      o: [],
      hint: 'Primeiro ache o maior lado que divide 30 e 45 sem sobra.',
      lab: null,
      label: null,
      transfer: false,
      step: 'O lado mede 15 cm. Quantos cabem em 30? E em 45?',
      fig: {
        t: 'figura',
        cap: 'Cada quadradinho da malha tem 5 cm',
        lados: [13, 8],
        pol: [
          [
            [
              [1, 1],
              [10, 1],
              [10, 7],
              [1, 7],
            ],
            'var(--edge)',
          ],
        ],
        cotas: [
          [5.5, 0.45, '45 cm'],
          [11.4, 4, '30 cm'],
        ],
      },
    },
    {
      i: 51,
      j: 0,
      kind: 'numeric',
      q: 'Dedé tem 36 balas de uva e 48 de coco. Ele monta sacolas iguais, com os dois sabores, sem sobrar bala. Quantas sacolas dá para montar, no máximo?',
      o: [],
      hint: 'A quantidade de sacolas precisa dividir 36 e 48 sem sobra.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Teste 4, 6, 9, 12... Quais dividem os dois?',
      fig: {
        t: 'divide',
        cap: 'Reparta os dois sabores',
        as: [36, 48],
        min: 1,
        max: 18,
        nome: 'Sacolas',
      },
    },
    {
      i: 52,
      j: 0,
      kind: 'numeric',
      q: 'Três fitas medem 12 cm, 18 cm e 30 cm. Você corta todas em pedaços iguais, os maiores possíveis, sem sobra. Quantos pedaços saem ao todo?',
      o: [],
      hint: 'Ache o maior tamanho que divide 12, 18 e 30 sem sobra.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Cada pedaço mede 6 cm. Quantos saem de cada fita?',
      fig: {
        t: 'divide',
        cap: 'Corte as três fitas',
        as: [12, 18, 30],
        min: 1,
        max: 12,
        nome: 'Pedaços de',
      },
    },
    {
      i: 88,
      j: 0,
      kind: 'numeric',
      q: 'Uma folha mede 48 por 18. Corte sempre o maior quadrado que couber no que sobrou. Quanto mede o lado do último quadrado?',
      o: [],
      hint: 'O primeiro corte tira quadrados de lado 18. O que sobra?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Sobram 12 por 18. Corte de lado 12: sobram 12 por 6. E agora?',
    },
    {
      i: 85,
      j: 0,
      kind: 'numeric',
      q: '1.234 pessoas vão de van. Cada van leva 7. Quantas vans são necessárias para ninguém ficar de fora?',
      o: [],
      hint: 'Quantas pessoas cabem em 176 vans?',
      lab: null,
      label: null,
      transfer: false,
      step: '176 × 7 = 1.232. Quantas pessoas ainda estão sem lugar?',
    },
    {
      i: 107,
      j: 0,
      kind: 'choice',
      q: 'Uma divisão por 5 deixou resto 5. Ela já terminou?',
      o: ['Sim, o resto pode ser 5', 'Não, ainda dá mais um grupo', 'Sim, qualquer resto serve'],
      hint: 'Sobraram 5. Dá para formar mais um grupo de 5?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Forme mais um grupo com os 5 que sobraram. O que muda no resto?',
    },
    {
      i: 108,
      j: 0,
      kind: 'numeric',
      q: 'Numa divisão por 6, qual é o maior resto que pode sobrar?',
      o: [],
      hint: 'Se sobrarem 6, dá para formar mais um grupo?',
      lab: null,
      label: null,
      transfer: false,
      step: 'O resto precisa ser menor que 6. Qual é o maior número assim?',
    },
    {
      i: 109,
      j: 0,
      kind: 'numeric',
      q: 'Dedé formou grupos de 3 fichas. Fez 8 grupos e sobraram 3 fichas. Quantos grupos completos dá para ter?',
      o: [],
      hint: 'Os 3 que sobraram ainda formam um grupo?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Eram 8 grupos. Os 3 que sobraram formam mais um.',
    },
    {
      i: 110,
      j: 0,
      kind: 'justification',
      rubric: [
        'Disse o que dá para fazer com os 4 que sobram.',
        'Mostrei quais restos podem ficar.',
      ],
      q: 'Numa divisão por 4, por que o resto nunca pode ser 4? Conte como pensou.',
      o: [],
      e: 'Se sobram 4, dá para formar mais um grupo de 4. Então a divisão ainda não terminou. Quando ela termina, sobram 0, 1, 2 ou 3: sempre menos que 4.',
      hint: 'Olhe as 4 fichas que sobraram. Dá para fazer algo com elas?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Com 4 sobrando, cabe mais um grupo de 4. Qual é o maior resto que não deixa isso acontecer?',
      ask: {
        q: 'Numa divisão por 4 sobraram 4. Depois de formar mais um grupo, qual é o resto?',
        o: ['4', '1', '0'],
        a: '0',
        r: {
          1: 'O grupo novo usa as 4 fichas que sobraram.',
          4: 'Os 4 formaram um grupo. O que ainda está solto?',
        },
        e: 'As 4 fichas formam mais um grupo e não sobra nenhuma.',
        h: 'Toque em Formar outro grupo e veja o que sobra.',
      },
    },
    {
      i: 58,
      j: 0,
      kind: 'numeric',
      q: 'Um quadrado tem área de 16 cm². Quantos centímetros mede o lado dele?',
      o: [],
      hint: 'O lado, vezes ele mesmo, dá a área. Teste um número.',
      lab: null,
      label: null,
      transfer: false,
      step: '3 × 3 = 9. Ainda é pouco. Tente o próximo lado.',
    },
    {
      i: 59,
      j: 0,
      kind: 'numeric',
      q: 'Um quadrado tem área de 50 cm². O lado não é um número inteiro. Qual inteiro está mais perto dele?',
      o: [],
      hint: 'Que número vezes ele mesmo chega perto de 50?',
      lab: null,
      label: null,
      transfer: false,
      step: '6 × 6 = 36 e 8 × 8 = 64. Teste o que fica no meio.',
      fig: {
        t: 'tabela',
        cap: 'Teste o lado',
        cab: ['Lado', 'Área'],
        lin: [
          ['5', '25'],
          ['6', '36'],
          ['7', '?'],
          ['8', '64'],
        ],
        certo: '49',
      },
    },
    {
      i: 60,
      j: 0,
      kind: 'numeric',
      q: 'Um quadrado perfeito é um número vezes ele mesmo, como 25, que é 5 × 5. Quantos há de 1 até 100?',
      o: [],
      hint: 'Comece: 1 × 1, 2 × 2, 3 × 3. Até qual número dá para ir?',
      lab: null,
      label: null,
      transfer: false,
      step: 'O último é 100. Ele é qual número vezes ele mesmo?',
      fig: {
        t: 'tabela',
        cap: 'Um número vezes ele mesmo',
        cab: ['Número', 'Resultado'],
        lin: [
          ['1', '1'],
          ['2', '4'],
          ['3', '9'],
          ['4', '16'],
        ],
      },
    },
    {
      i: 61,
      j: 0,
      kind: 'numeric',
      q: 'Qual é o menor número que você soma a 40 para chegar a um quadrado perfeito?',
      o: [],
      hint: 'Quadrados perfeitos: 25, 36, 49, 64... Qual é o primeiro depois do 40?',
      lab: null,
      label: null,
      transfer: false,
      step: 'O primeiro depois do 40 é o 49. Quanto falta?',
      fig: { t: 'reta', cap: 'Depois do 40', de: 36, ate: 52, cada: 4, ini: 40 },
    },
    {
      i: 62,
      j: 0,
      kind: 'numeric',
      q: 'Um quadrado usa 9 quadradinhos e outro usa 16. Junte todos e monte um quadrado só. Quantos quadradinhos tem cada lado dele?',
      o: [],
      hint: 'Junte primeiro todos os quadradinhos. Só depois procure o lado.',
      lab: null,
      label: null,
      transfer: false,
      step: '9 + 16 = 25. Que número, vezes ele mesmo, dá 25?',
    },
    {
      i: 63,
      j: 0,
      kind: 'numeric',
      q: 'Um quadrado usa 36 quadradinhos e outro usa 64. Junte todos e monte um quadrado só. Quantos quadradinhos tem cada lado dele?',
      o: [],
      hint: 'Junte primeiro todos os quadradinhos. Só depois procure o lado.',
      lab: null,
      label: null,
      transfer: false,
      step: '36 + 64 = 100. Que número, vezes ele mesmo, dá 100?',
    },
    {
      i: 64,
      j: 0,
      kind: 'numeric',
      q: 'Um quadrado usa 25 quadradinhos e outro usa 144. Junte todos e monte um quadrado só. Quantos quadradinhos tem cada lado dele?',
      o: [],
      hint: 'Junte primeiro todos os quadradinhos. Só depois procure o lado.',
      lab: null,
      label: null,
      transfer: false,
      step: '25 + 144 = 169. Que número, vezes ele mesmo, dá 169?',
    },
    {
      i: 65,
      j: 0,
      kind: 'justification',
      rubric: ['Contei os quadradinhos que existem.', 'Contei quantos o quadrado de lado 6 usa.'],
      q: 'Um quadrado usa 4 quadradinhos e outro usa 16. Os lados são 2 e 4. Juntando tudo, dá para montar um quadrado de lado 6? Conte por quê.',
      o: [],
      e: 'Não dá. 4 + 16 são 20 quadradinhos, e um quadrado de lado 6 usa 6 × 6 = 36. Os lados 2 e 4 somam 6, mas somar os lados não é o mesmo que somar os quadradinhos.',
      hint: 'Junte os quadradinhos. Quantos são ao todo?',
      lab: null,
      label: null,
      transfer: false,
      step: '4 + 16 = 20. E um quadrado de lado 6, quantos quadradinhos usa?',
      ask: {
        q: 'Quantos quadradinhos usa um quadrado de lado 6?',
        o: ['12', '36', '24'],
        a: '36',
        r: {
          12: '12 é 6 + 6. São 6 fileiras com 6 quadradinhos cada.',
          24: '24 é o contorno. Conte os quadradinhos de dentro.',
        },
        e: '6 fileiras de 6: 6 × 6 = 36.',
        h: 'São 6 fileiras com 6 quadradinhos cada.',
      },
    },
    {
      i: 93,
      j: 0,
      kind: 'numeric',
      q: 'Uma coleção tem o triplo de peças da outra. Se 4 peças passam da maior para a menor, as duas ficam iguais. Quantas peças havia na coleção menor?',
      o: [],
      hint: 'A maior perde 4 e a menor ganha 4. Quanto era a diferença entre elas?',
      lab: null,
      label: null,
      transfer: false,
      step: 'A diferença era 8. A maior tem 3 partes e a menor tem 1. Quantas partes são a diferença?',
    },
    {
      i: 94,
      j: 0,
      kind: 'numeric',
      q: 'Um cubo e uma esfera pesam juntos 10 kg. Dois cubos e uma esfera pesam 14 kg. Quantos quilos pesa a esfera?',
      o: [],
      hint: 'Compare as duas pesagens. O que entrou a mais na segunda?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Entrou um cubo, e o peso subiu 4 kg. Quanto sobra para a esfera na primeira pesagem?',
      fig: {
        t: 'tabela',
        cap: 'As duas pesagens',
        cab: ['Na balança', 'Peso'],
        lin: [
          ['1 cubo, 1 esfera', '10 kg'],
          ['2 cubos, 1 esfera', '14 kg'],
        ],
      },
    },
    {
      i: 95,
      j: 0,
      kind: 'numeric',
      q: 'Um pote tem 30 balas, e outro tem 12. Todo dia sai 1 bala de cada pote. Depois de quantos dias o primeiro tem quatro vezes o que há no segundo?',
      o: [],
      hint: 'A diferença entre os potes muda com o passar dos dias?',
      lab: null,
      label: null,
      transfer: false,
      step: 'A diferença é sempre 18. Quando um tem quatro vezes o outro, a diferença são 3 partes.',
      fig: {
        t: 'tabela',
        cap: 'Um dia de cada vez',
        cab: ['Dias', '1º pote', '2º pote'],
        lin: [
          ['0', '30', '12'],
          ['1', '29', '11'],
          ['2', '28', '10'],
          ['3', '27', '9'],
        ],
      },
    },
    {
      i: 96,
      j: 0,
      kind: 'numeric',
      q: 'O dobro de um número, menos 7, dá o mesmo que esse número mais 5. Que número é esse?',
      o: [],
      hint: 'Ponha os dois lados numa balança e some 7 em cada um.',
      lab: null,
      label: null,
      transfer: false,
      step: 'De um lado fica o dobro. Do outro, o número mais 12.',
      fig: {
        t: 'tabela',
        cap: 'Teste os dois lados',
        cab: ['Número', 'Dobro − 7', 'Mais 5'],
        lin: [
          ['8', '9', '13'],
          ['10', '13', '15'],
          ['14', '21', '19'],
        ],
      },
    },
    {
      i: 83,
      j: 0,
      kind: 'numeric',
      q: 'Uma polegada tem mais ou menos 2,5 cm. A tela de uma televisão mede 40 polegadas. Quantos centímetros são?',
      o: [],
      hint: 'Quantos centímetros são 2 polegadas? E 4?',
      lab: null,
      label: null,
      transfer: false,
      step: '4 polegadas são 10 cm. Quantos grupos de 4 há em 40?',
      fig: {
        t: 'razao',
        cap: 'Polegadas e centímetros',
        nomes: ['Polegadas', 'Centímetros'],
        a: 1,
        b: 2.5,
        ks: [1, 2, 4, 40],
        alvo: 40,
      },
    },
    {
      i: 84,
      j: 0,
      kind: 'numeric',
      q: 'Uma torneira pinga 5 mL por minuto. Quantos litros ela desperdiça num dia inteiro?',
      o: [],
      hint: 'Ache primeiro quanto ela pinga em 1 hora, que tem 60 minutos.',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 300 mL por hora. Um dia tem 24 horas, e 1 litro tem 1000 mL.',
      fig: {
        t: 'razao',
        cap: 'A água que pinga',
        nomes: ['Tempo', 'Água'],
        a: 1,
        b: 5,
        ks: [1, 10, 60, 1440],
        alvo: 1440,
        unid: [' min', ' mL'],
      },
    },
    {
      i: 87,
      j: 0,
      kind: 'justification',
      rubric: [
        'Somei as linhas que passam pelo centro.',
        'Expliquei quantas vezes o centro é contado.',
      ],
      q: 'No quadrado mágico de 3 por 3, com os números de 1 a 9, toda linha soma 15. Por que o número do centro é sempre 5? Conte como pensou.',
      o: [],
      e: 'Cada linha soma 15. Quatro passam pelo centro, e juntas somam 4 × 15 = 60. Elas usam todos os números, que somam 45, mas o centro entra 4 vezes: 3 a mais. 60 − 45 = 15 e 15 ÷ 3 = 5.',
      hint: 'Quatro linhas passam pelo centro. Quanto dá a soma das quatro?',
      lab: null,
      label: null,
      transfer: false,
      step: 'As quatro somam 60. Os números de 1 a 9 somam 45. Por que deu 15 a mais?',
      ask: {
        q: 'Quatro linhas passam pelo centro, e cada uma soma 15. Quanto dá a soma das quatro?',
        o: ['45', '60', '15'],
        a: '60',
        r: {
          15: '15 é uma linha só. São quatro.',
          45: '45 é a soma dos números de 1 a 9. Aqui são quatro linhas de 15.',
        },
        e: '4 × 15 = 60.',
        h: 'São a linha do meio, a coluna do meio e as duas diagonais.',
      },
    },
    {
      i: 97,
      j: 0,
      kind: 'numeric',
      q: 'Na fila, Dedé é o quinto contando da esquerda e o sétimo contando da direita. Quantas pessoas há na fila?',
      o: [],
      hint: 'Dedé entrou nas duas contagens. Quantas pessoas estão antes dele?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Antes de Dedé são 4. Depois dele são 6. Falta contar o próprio Dedé.',
    },
    {
      i: 111,
      j: 0,
      kind: 'numeric',
      q: 'A mesma fita mede 12 blocos pequenos ou 8 blocos grandes. Cada bloco grande tem 3 cm. Quantos centímetros tem um bloco pequeno?',
      o: [],
      hint: 'Quantos centímetros tem a fita inteira?',
      lab: null,
      label: null,
      transfer: false,
      step: 'A fita tem 8 × 3 = 24 cm. Reparta entre os 12 blocos pequenos.',
      fig: {
        t: 'faixa',
        cap: 'A fita em 12 blocos pequenos',
        todo: 24,
        n: 12,
        unid: ' cm',
        max: 5,
        escondido: true,
      },
    },
    {
      i: 112,
      j: 0,
      kind: 'numeric',
      q: 'Um acampamento foi de 28 de abril a 3 de maio. Contando o primeiro e o último dia, quantos dias ele durou?',
      o: [],
      hint: 'Escreva os dias em ordem. O dia 28 e o dia 3 também contam.',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 28, 29 e 30 de abril e mais 1, 2 e 3 de maio.',
    },
    {
      i: 17,
      j: 0,
      kind: 'choice',
      q: 'De uma placa de 4 por 4 quadradinhos, tiramos um do canto. Quantos quadradinhos restam?',
      o: ['16', '12', '15'],
      hint: 'Quantos quadradinhos a placa inteira tem?',
      lab: null,
      label: null,
      transfer: false,
      step: '4 × 4 = 16. Saiu um quadradinho: 16 − 1 = ?',
    },
    {
      i: 17,
      j: 1,
      kind: 'choice',
      q: 'De uma placa de 4 por 4 quadradinhos, tiramos só um do canto. Quanto mede o contorno agora? Cada lado de quadradinho vale 1.',
      o: ['14', '16', '18'],
      hint: 'O quadradinho do canto tinha dois lados na beira. O que aparece no lugar deles?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Somem dois lados de fora e aparecem dois de dentro. O contorno era 16.',
    },
    {
      i: 17,
      j: 2,
      kind: 'choice',
      q: 'De uma placa de 4 por 4 quadradinhos, tiramos um da beira de cima, longe do canto. Quanto mede o contorno agora? Cada lado de quadradinho vale 1.',
      o: ['18', '14', '16'],
      hint: 'O quadradinho tinha um lado só na beira. Quantos lados aparecem no buraco?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Some 1 lado e aparecem 3. O contorno era 16.',
    },
    {
      i: 17,
      j: 3,
      kind: 'choice',
      q: 'Os retângulos 2 por 6 e 3 por 4 têm a mesma área. Qual tem o menor perímetro, que é a medida do contorno?',
      o: ['2 por 6', '3 por 4', 'Os dois empatam'],
      hint: 'Some os quatro lados de cada retângulo.',
      lab: null,
      label: null,
      transfer: false,
      step: '2 + 6 + 2 + 6 = 16. E 3 + 4 + 3 + 4?',
    },
    {
      i: 17,
      j: 4,
      kind: 'choice',
      q: 'O lado de um quadrado passou de 3 cm para 6 cm. A área ficou quantas vezes a de antes?',
      o: ['4', '3', '2'],
      hint: 'Ache a área antes e a área depois.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Antes: 3 × 3 = 9. Depois: 6 × 6 = 36. Quantas vezes 9 cabe em 36?',
    },
    {
      i: 17,
      j: 5,
      kind: 'choice',
      q: 'Uma moldura de 5 por 5 quadradinhos tem um buraco de 3 por 3 no meio. Quantos quadradinhos formam a moldura?',
      o: ['20', '25', '16'],
      hint: 'Conte o quadrado inteiro e depois o buraco.',
      lab: null,
      label: null,
      transfer: false,
      step: '5 × 5 = 25 e o buraco tem 3 × 3 = 9. Tire um do outro.',
    },
    {
      i: 10,
      j: 0,
      kind: 'numeric',
      q: 'Com 6 quadradinhos dá para montar uma fila ou um retângulo de 2 por 3. O contorno da fila tem quantos lados de quadradinho a mais?',
      o: [],
      hint: 'Monte as duas figuras na malha e conte o contorno de cada uma.',
      lab: null,
      label: null,
      transfer: false,
      step: 'A fila tem contorno 14 e o retângulo tem 10. Qual é a diferença?',
    },
    {
      i: 10,
      j: 1,
      kind: 'justification',
      rubric: [
        'Contei os lados antes e depois de encostar.',
        'Disse quais lados ficaram por dentro.',
      ],
      q: 'Quando dois quadradinhos se encostam, o contorno fica menor do que com eles separados. Por quê? Conte com números.',
      o: [],
      e: 'Dois quadradinhos separados têm 4 + 4 = 8 lados. Quando eles se encostam, um lado de cada um fica por dentro. São 2 a menos, e o contorno fica com 6.',
      hint: 'Conte o contorno de um quadradinho sozinho. Depois encoste outro.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Dois separados têm 8 lados. Quando encostam, quais lados somem do contorno?',
      ask: {
        q: 'Dois quadradinhos encostados por um lado. Quantos lados tem o contorno?',
        o: ['8', '7', '6'],
        a: '6',
        r: {
          7: 'O lado encostado sai duas vezes: um de cada quadradinho.',
          8: '8 é com os dois separados. O lado encostado ficou por dentro.',
        },
        e: '4 + 4 = 8, e 2 lados ficam por dentro.',
        h: 'Pinte dois quadradinhos vizinhos e conte os lados de fora.',
      },
    },
    {
      i: 10,
      j: 2,
      kind: 'choice',
      q: 'Debinha diz: “quem tem mais quadradinhos tem sempre o contorno maior”. Qual par mostra que ela errou?',
      o: [
        'Fila de 2 e fila de 3',
        'Quadrado de 2 por 2 e de 3 por 3',
        'Fila de 6 e quadrado de 3 por 3',
      ],
      hint: 'Procure uma figura com mais quadradinhos e contorno menor.',
      lab: null,
      label: null,
      transfer: false,
      step: 'A fila de 6 tem contorno 14. O quadrado de 3 por 3 usa 9. Qual é o contorno dele?',
    },
    {
      i: 113,
      j: 0,
      kind: 'numeric',
      q: 'Um retângulo tem contorno de 24 cm, e os lados são números inteiros. Qual é a maior área que ele pode ter, em centímetros quadrados?',
      o: [],
      hint: 'Comprimento e largura juntos dão metade do contorno: 12 cm.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Teste 3 e 9, depois 4 e 8. A área cresce quando os lados ficam parecidos?',
      fig: {
        t: 'cerca',
        cap: 'Mude a largura do retângulo',
        total: 24,
        unid: 'cm',
        nome: 'Contorno',
      },
    },
    {
      i: 42,
      j: 0,
      kind: 'numeric',
      q: 'Com 8 quadradinhos de lado 1 cm, dá para montar uma fila ou um retângulo de duas linhas. Quantos centímetros mede o contorno da fila?',
      o: [],
      hint: 'Conte os lados de cima, os de baixo e as duas pontas.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Em cima são 8 e embaixo são 8. Cada ponta tem 1.',
    },
    {
      i: 43,
      j: 0,
      kind: 'numeric',
      q: 'Um retângulo de 3 cm por 2 cm teve todos os lados multiplicados por 3. Quantos retângulos iguais ao antigo cabem no novo?',
      o: [],
      hint: 'Quantos antigos cabem numa fileira do novo?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Cabem 3 em cada fileira. Quantas fileiras são?',
      fig: {
        t: 'figura',
        cap: 'O antigo dentro do novo',
        lados: [13, 8],
        pol: [
          [
            [
              [1, 1],
              [10, 1],
              [10, 7],
              [1, 7],
            ],
            'var(--ground)',
          ],
          [
            [
              [1, 1],
              [4, 1],
              [4, 3],
              [1, 3],
            ],
            'var(--edge)',
          ],
        ],
        cotas: [
          [5.5, 0.45, '9 cm'],
          [11.2, 4, '6 cm'],
        ],
      },
    },
    {
      i: 44,
      j: 0,
      kind: 'numeric',
      q: 'Numa foto ampliada, um lado de 4 cm passou a ter 10 cm. O outro lado tinha 6 cm. Quantos centímetros ele tem agora?',
      o: [],
      hint: 'Cada 2 cm da foto antiga viraram quantos na nova?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Cada 2 cm viraram 5 cm. Quantos grupos de 2 há em 6?',
      fig: {
        t: 'razao',
        cap: 'A foto antes e depois',
        nomes: ['Antes', 'Depois'],
        a: 4,
        b: 10,
        ks: [1, 0.5, 2, 1.5],
        alvo: 1.5,
        unid: [' cm', ' cm'],
      },
    },
    {
      i: 45,
      j: 0,
      kind: 'numeric',
      q: 'Todos os lados de um quadrado cresceram 50%. Quantos por cento a área cresceu?',
      o: [],
      hint: 'Escolha um quadrado de lado 2. Com mais 50%, quanto mede o lado?',
      lab: null,
      label: null,
      transfer: false,
      step: 'O lado foi de 2 para 3, e a área, de 4 para 9. Compare o aumento com o 4.',
      fig: {
        t: 'figura',
        cap: 'O lado 2 virou 3',
        lados: [7, 5],
        pol: [
          [
            [
              [2, 1],
              [5, 1],
              [5, 4],
              [2, 4],
            ],
            '#ffe39a',
          ],
          [
            [
              [2, 1],
              [4, 1],
              [4, 3],
              [2, 3],
            ],
            'var(--edge)',
          ],
        ],
        nota: 'O quadrado menor é o de antes.',
      },
    },
    {
      i: 41,
      j: 0,
      kind: 'justification',
      rubric: ['Calculei a área antes e depois.', 'Disse quantas vezes ela ficou maior.'],
      q: 'Um retângulo de 3 por 2 teve todos os lados dobrados. Dedé diz que a área também dobrou. Ele está certo? Conte com números.',
      o: [],
      e: 'Dedé errou: a área não dobra, ela fica 4 vezes a de antes. O retângulo de 3 por 2 tem 6 quadradinhos. Com os lados dobrados ele é 6 por 4 e tem 24. O comprimento dobrou e a largura também: 2 × 2 = 4.',
      hint: 'Conte os quadradinhos antes e depois.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Antes: 3 × 2 = 6. Depois: 6 × 4 = 24. Quantas vezes 6 cabe em 24?',
      ask: {
        q: 'O retângulo de 3 por 2 teve todos os lados dobrados. Qual é a área dele agora?',
        o: ['12', '24', '10'],
        a: '24',
        r: {
          10: '10 é 6 + 4. Para a área, multiplique.',
          12: '12 dobra só um dos lados. Os dois dobraram.',
        },
        e: '6 × 4 = 24.',
        h: 'Dobre o 3 e o 2. Depois multiplique os dois lados.',
      },
    },
    {
      i: 46,
      j: 0,
      kind: 'numeric',
      q: 'Um triângulo tem base 8 cm e altura 5 cm. Quantos centímetros quadrados tem a área dele?',
      o: [],
      hint: 'Complete o retângulo com uma cópia do triângulo.',
      lab: null,
      label: null,
      transfer: false,
      step: 'O retângulo tem 8 × 5 = 40. Quantos triângulos cabem nele?',
    },
    {
      i: 24,
      j: 0,
      kind: 'choice',
      q: 'Qual figura você pode dobrar ao meio, de cima para baixo, e os dois lados se encaixam?',
      o: ['Uma espiral', 'Uma letra H de traços iguais', 'Uma letra F'],
      hint: 'Dobre a letra bem no meio, de cima para baixo. Os dois lados se encaixam?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Toque em Refletir. Em qual letra a imagem cai em cima da figura?',
    },
    {
      i: 24,
      j: 1,
      kind: 'choice',
      q: 'Um ponto está 3 casas à esquerda do eixo vertical. O eixo é o espelho. Onde fica a imagem do ponto?',
      o: ['Sobre o eixo', '6 casas à direita do eixo', '3 casas à direita do eixo'],
      hint: 'O eixo funciona como um espelho. A que distância do espelho está o ponto?',
      lab: null,
      label: null,
      transfer: false,
      step: 'O ponto está 3 casas à esquerda. Conte as mesmas casas do outro lado.',
    },
    {
      i: 24,
      j: 2,
      kind: 'choice',
      q: 'Uma seta aponta para cima. Ela gira 180° no sentido dos ponteiros do relógio. Para onde aponta agora?',
      o: ['direita', 'esquerda', 'baixo'],
      hint: '180° são dois quartos de volta. Dê um de cada vez.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Com um quarto de volta, a seta aponta para a direita. Dê mais um.',
    },
    {
      i: 24,
      j: 3,
      kind: 'choice',
      q: 'Um desenho andou 6 casas para a direita e 3 para cima, sem girar. O que mudou nele?',
      o: ['A posição', 'A direção', 'O tamanho'],
      hint: 'Mova o triângulo no quadro. Ele girou? Ele cresceu?',
      lab: null,
      label: null,
      transfer: false,
      step: 'O desenho andou sem girar e sem crescer. O que ficou diferente?',
    },
    {
      i: 24,
      j: 4,
      kind: 'choice',
      q: 'Uma figura é refletida no eixo vertical e depois no eixo horizontal. Que movimento faz o mesmo de uma vez só?',
      o: ['Um giro de 180°', 'Uma translação', 'Nenhum, ela volta ao começo'],
      hint: 'Faça as duas reflexões no quadro. Onde o ponto foi parar?',
      lab: null,
      label: null,
      transfer: false,
      step: 'O ponto foi de (3, 2) para (−3, −2), do outro lado do cruzamento. Que movimento faz isso?',
    },
    {
      i: 24,
      j: 5,
      kind: 'choice',
      q: 'Qual figura se encaixa nela mesma depois de girar 120°?',
      o: ['retângulo comprido', 'quadrado', 'triângulo equilátero'],
      hint: '120° é um terço da volta. Quantos lados iguais a figura precisa ter?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 3 giros de 120° até completar a volta. Qual figura tem 3 lados iguais?',
    },
    {
      i: 24,
      j: 6,
      kind: 'numeric',
      q: 'O ponto (5, 4) é refletido no eixo vertical. Qual é o x da imagem? Se for para a esquerda do 0, use o sinal de menos.',
      o: [],
      hint: 'O espelho é a linha vertical que passa pelo 0. A que distância dela está o ponto?',
      lab: null,
      label: null,
      transfer: false,
      step: 'O ponto está 5 casas à direita. Conte 5 casas para o outro lado.',
    },
    {
      i: 24,
      j: 7,
      kind: 'numeric',
      q: 'Uma peça girou 11 quartos de volta. Tirando as voltas completas, quantos graus sobram?',
      o: [],
      hint: 'Quatro quartos fazem uma volta inteira. Quantas voltas cabem em 11 quartos?',
      lab: null,
      label: null,
      transfer: false,
      step: '8 quartos são 2 voltas. Sobram 3 quartos, e cada um vale 90°.',
    },
    {
      i: 24,
      j: 8,
      kind: 'ordering',
      q: 'O ponto (3, 2) foi refletido no eixo vertical. Dedé diz que a imagem é (3, −2). Ponha em ordem os passos para conferir.',
      o: [],
      hint: 'Para medir a distância, você precisa saber qual é o espelho.',
      lab: null,
      label: null,
      transfer: false,
      order: [
        { id: 'verify', label: 'Comparo: (3, −2) está errado. Dedé usou o outro eixo' },
        { id: 'represent', label: 'Meço: o ponto (3, 2) está 3 casas à direita do espelho' },
        { id: 'understand', label: 'Leio de novo: o espelho é o eixo vertical' },
        { id: 'solve', label: 'Ando 3 casas para o outro lado, na mesma altura: (−3, 2)' },
      ],
      step: 'A imagem fica à mesma distância do espelho. Que passo mede essa distância?',
    },
    {
      i: 24,
      j: 9,
      kind: 'justification',
      rubric: [
        'Falei de quanto anda cada ponta.',
        'Expliquei por que os lados não mudam de tamanho.',
      ],
      q: 'Quando uma figura só anda, sem girar, o tamanho dela não muda. Por quê? Conte o que acontece com cada ponta.',
      o: [],
      e: 'Na translação, todas as pontas andam a mesma distância e para o mesmo lado. Assim, a distância entre duas pontas continua igual, e a figura não gira. Por isso o tamanho e a direção não mudam.',
      hint: 'Mova o triângulo. Olhe quanto anda cada ponta.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Se todas as pontas andam igual, a distância entre duas delas muda?',
      ask: {
        q: 'Uma ponta do triângulo andou 4 casas para a direita. Quanto andou cada uma das outras?',
        o: ['4 casas', '2 casas', 'Nada'],
        a: '4 casas',
        r: {
          '2 casas': 'Mova o triângulo no quadro e conte as casas de cada ponta.',
          Nada: 'O triângulo inteiro andou, não só uma ponta.',
        },
        e: 'Todas andam 4 casas para a direita.',
        h: 'Mova o triângulo para a direita e compare as três pontas.',
      },
    },
    {
      i: 27,
      j: 0,
      kind: 'lab',
      rubric: [
        'Lados e pontos correspondentes estão identificados.',
        'A transformação preserva as propriedades previstas.',
        'Uma razão de comprimentos não é confundida com uma razão de áreas.',
      ],
      q: 'Reflita o ponto no eixo, depois gire e por último mova. Qual é o x no final?',
      o: [],
      hint: 'Use decimal ou fração; arredonde para 4 casas quando necessário.',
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
      label: 'x no final',
      transfer: false,
    },
    {
      i: 27,
      j: 0,
      kind: 'lab',
      rubric: [
        'Lados e pontos correspondentes estão identificados.',
        'A transformação preserva as propriedades previstas.',
        'Uma razão de comprimentos não é confundida com uma razão de áreas.',
      ],
      q: 'Agora o ponto e os movimentos mudaram. Reflita, depois gire e por último mova. Qual é o x no final?',
      o: [],
      hint: 'Use decimal ou fração; arredonde para 4 casas quando necessário.',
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
      label: 'x no final',
      transfer: true,
    },
    {
      i: 13,
      j: 0,
      kind: 'numeric',
      q: 'Um retângulo mede 2 por 4. Quantos eixos de simetria ele tem? O eixo é a linha de dobra em que os dois lados se encaixam.',
      o: [],
      hint: 'Dobre o retângulo de cima para baixo. Depois, de um lado para o outro.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Uma dobra em pé e uma deitada funcionam. E de canto a canto?',
    },
    {
      i: 13,
      j: 1,
      kind: 'choice',
      q: 'Qual destas figuras não tem nenhum eixo de simetria?',
      o: ['Uma cruz de 5 casas', 'Um L com pernas de 3 e 2 casas', 'Uma fila de 3 casas'],
      hint: 'Monte cada figura no quadro e teste as dobras.',
      lab: null,
      label: null,
      transfer: false,
      step: 'A fila dobra ao meio. A cruz também. Que figura sobra?',
    },
    {
      i: 13,
      j: 2,
      kind: 'numeric',
      q: 'Um quadrado cheio tem 3 por 3 casas. Quantos eixos de simetria ele tem?',
      o: [],
      hint: 'Teste as dobras em pé e deitada. Depois, de canto a canto.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Uma em pé e uma deitada: são 2. Quantas de canto a canto?',
    },
    {
      i: 66,
      j: 0,
      kind: 'numeric',
      q: 'Dois ângulos de um triângulo medem 50° e 60°. Quantos graus mede o ângulo de fora, no terceiro canto?',
      o: [],
      hint: 'Os três ângulos de dentro somam 180°. Quanto mede o terceiro?',
      lab: null,
      label: null,
      transfer: false,
      step: 'O terceiro é 180 − 50 − 60 = 70. Dentro e fora, juntos, fazem 180.',
    },
    {
      i: 68,
      j: 0,
      kind: 'choice',
      q: 'Que ponto fica bem no meio do caminho reto de A (0, 0) até C (4, 6)?',
      o: ['(4, 3)', '(2, 3)', '(2, 6)'],
      hint: 'O ponto do meio anda metade para o lado e metade para cima.',
      lab: null,
      label: null,
      transfer: false,
      step: 'De A até C são 4 para o lado e 6 para cima. Qual é a metade de cada um?',
    },
    {
      i: 86,
      j: 0,
      kind: 'justification',
      rubric: [
        'Disse o que a soma conta e o que ela não conta.',
        'Falei de um hexágono com ângulos diferentes.',
      ],
      q: 'Os seis ângulos de um hexágono somam 720°. Isso garante que cada um mede 120°? Conte por quê.',
      o: [],
      e: 'Não garante. A soma diz só o total. No quadro, eu mudo um canto e os ângulos ficam diferentes, mas a soma continua 720°. Cada um só mede 120° quando os seis são iguais.',
      hint: 'Mude um canto no quadro. Os seis ângulos continuam iguais?',
      lab: null,
      label: null,
      transfer: false,
      step: 'A soma não mudou, e os ângulos mudaram. Então a soma sozinha diz quanto mede cada um?',
      ask: {
        q: 'Os seis ângulos somam 720°. Se eles forem todos iguais, quanto mede cada um?',
        o: ['60°', '120°', '720°'],
        a: '120°',
        r: { '60°': '6 × 60 = 360. A soma é 720.', '720°': '720° é a soma dos seis.' },
        e: '720 ÷ 6 = 120.',
        h: 'Reparta 720 em 6 partes iguais.',
      },
    },
    {
      i: 47,
      j: 0,
      kind: 'numeric',
      q: 'Numa base de 2 por 2, a vista de frente mostra alturas 2 e 2. A vista de lado também. Qual é o menor número de cubos que dá essas vistas?',
      o: [],
      hint: 'Uma coluna atrás da outra fica escondida. Dá para tirar alguma?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Deixe só duas colunas de altura 2, em cantos opostos. Confira a frente e o lado.',
    },
    {
      i: 67,
      j: 0,
      kind: 'numeric',
      q: 'Numa base de 2 por 2, a vista de frente mostra torres de 2 e 1. A vista de lado também mostra 2 e 1. Quantos cubos a construção pode ter, no máximo?',
      o: [],
      hint: 'Só uma casa da base pode ter torre de 2. Qual é ela?',
      lab: null,
      label: null,
      transfer: false,
      step: 'A torre de 2 fica onde as duas vistas mostram 2. Quanto cabe em cada uma das outras três casas?',
      fig: {
        t: 'camadas',
        cap: 'O espaço de 2 por 2 por 2',
        lados: [2, 2, 2],
        nota: 'Marque os cubos da sua construção.',
      },
    },
    {
      i: 102,
      j: 0,
      kind: 'justification',
      rubric: ['Contei os cubinhos antes e depois.', 'Expliquei o que cada mudança faz.'],
      q: 'Uma caixa tem 2 de comprimento, 2 de largura e 2 de altura. O comprimento dobra e a altura cai pela metade. O espaço dentro muda? Conte com números.',
      o: [],
      e: 'O espaço não muda. Antes são 2 × 2 × 2 = 8 cubinhos. Depois são 4 × 2 × 1 = 8. O comprimento multiplicou por 2 e a altura dividiu por 2, e uma mudança desfaz a outra.',
      hint: 'Conte os cubinhos de cada caixa no quadro.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Antes são 2 × 2 × 2 = 8. Depois são 4 × 2 × 1. Quanto dá?',
      ask: {
        q: 'A caixa nova tem 4 de comprimento, 2 de largura e 1 de altura. Quantos cubinhos cabem nela?',
        o: ['16', '8', '7'],
        a: '8',
        r: {
          7: '7 é 4 + 2 + 1. Para contar os cubinhos, multiplique.',
          16: '16 seria com altura 2. A altura caiu para 1.',
        },
        e: '4 × 2 × 1 = 8.',
        h: 'Numa camada cabem 4 × 2 cubinhos. Quantas camadas há?',
      },
    },
    {
      i: 22,
      j: 0,
      kind: 'choice',
      q: 'Uma sacola tem 3 fichas azuis e 5 amarelas. Você tira uma sem olhar. Qual é a chance de sair azul?',
      o: ['3/5', '5/8', '3/8'],
      hint: 'Embaixo vai o total de fichas. Quantas são?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 3 azuis em 3 + 5 = 8 fichas. Monte a fração.',
    },
    {
      i: 22,
      j: 1,
      kind: 'choice',
      q: 'A chance de chover amanhã é de 30%. Qual é a chance de não chover?',
      o: ['30%', '70%', '60%'],
      hint: 'Ou chove ou não chove. As duas chances juntas dão 100%.',
      lab: null,
      label: null,
      transfer: false,
      step: '100 − 30 = ?',
    },
    {
      i: 22,
      j: 2,
      kind: 'choice',
      q: 'Em qual sacola é maior a chance de tirar uma ficha verde?',
      o: ['5 verdes em 15 fichas', '4 verdes em 10 fichas', '2 verdes em 8 fichas'],
      hint: 'Compare cada sacola com a metade ou com um terço.',
      lab: null,
      label: null,
      transfer: false,
      step: '4 em 10 são 40%. 5 em 15 são perto de 33%. E 2 em 8?',
    },
    {
      i: 22,
      j: 3,
      kind: 'choice',
      q: 'Uma moeda é lançada 2 vezes. Qual é a chance de sair cara nas duas?',
      o: ['1/2', '3/4', '1/4'],
      hint: 'Escreva os resultados dos dois lançamentos: cara e cara, cara e coroa...',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 4 resultados. Em quantos deles as duas são cara?',
    },
    {
      i: 22,
      j: 4,
      kind: 'choice',
      q: 'Uma caixa tem 4 fichas, e só uma tem estrela. Saiu uma sem estrela, e ela não voltou. Qual é a chance de tirar a com estrela agora?',
      o: ['1/4', '2/3', '1/3'],
      hint: 'Uma ficha já saiu. Quantas ficaram na caixa?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Ficaram 3 fichas, e a com estrela é uma delas.',
    },
    {
      i: 22,
      j: 5,
      kind: 'choice',
      q: 'Em 40 arremessos, Dedé acertou 18. Que porcentagem ele acertou?',
      o: ['55%', '18%', '45%'],
      hint: 'A pergunta é: 18 em 40 são quantos em cada 100?',
      lab: null,
      label: null,
      transfer: false,
      step: '18 em 40 é o mesmo que 9 em 20. E em 100?',
    },
    {
      i: 22,
      j: 6,
      kind: 'numeric',
      q: 'Um dado é lançado 24 vezes. Mais ou menos quantas vezes deve sair o número 5?',
      o: [],
      hint: 'O dado tem 6 lados, e cada um tem a mesma chance.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Reparta 24 lançamentos entre os 6 lados.',
    },
    {
      i: 22,
      j: 7,
      kind: 'numeric',
      q: 'Uma roleta tem 4 cores. Você gira a roleta e lança uma moeda. Quantos resultados diferentes podem sair?',
      o: [],
      hint: 'Fique com uma cor da roleta. Com quantos lados da moeda ela combina?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Cada cor combina com cara e com coroa: 4 × 2 = ?',
    },
    {
      i: 22,
      j: 8,
      kind: 'ordering',
      q: 'Ponha em ordem os passos para calcular uma chance.',
      o: [],
      hint: 'Antes de contar, você precisa saber o que pode sair.',
      lab: null,
      label: null,
      transfer: false,
      order: [
        { id: 'solve', label: 'Contar os resultados que queremos e o total' },
        { id: 'verify', label: 'Escrever a fração e ver se está entre 0 e 1' },
        { id: 'represent', label: 'Ver se todos os resultados têm a mesma chance' },
        { id: 'understand', label: 'Dizer o que é sorteado e o que pode sair' },
      ],
      step: 'A fração precisa de dois números prontos. Que passo conta esses números?',
    },
    {
      i: 22,
      j: 9,
      kind: 'justification',
      rubric: ['Dei um exemplo com quantidades diferentes.', 'Contei as fichas, e não as cores.'],
      q: 'Uma sacola tem fichas de duas cores, azul e vermelha. Isso garante que a chance de cada cor é a metade? Conte por quê.',
      o: [],
      e: 'Não. Só daria metade se houvesse a mesma quantidade das duas cores. Com 3 azuis e 1 vermelha são 4 fichas, e só 1 é vermelha. A chance de vermelha é 1/4. É preciso contar fichas, e não cores.',
      hint: 'Ponha mais fichas azuis no quadro. As duas cores continuam com a mesma quantidade?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Com 3 azuis e 1 vermelha são 4 fichas. Quantas delas são vermelhas?',
      ask: {
        q: 'Numa sacola há 3 fichas azuis e 1 vermelha. Qual é a chance de sair a vermelha?',
        o: ['1/2', '1/4', '1/3'],
        a: '1/4',
        r: {
          '1/2': 'São duas cores, mas há mais fichas azuis que vermelhas.',
          '1/3': '1/3 compara vermelhas com azuis. Embaixo vai o total de fichas.',
        },
        e: '1 vermelha em 4 fichas: 1/4.',
        h: 'Conte todas as fichas. Quantas são vermelhas?',
      },
    },
    {
      i: 34,
      j: 0,
      kind: 'lab',
      rubric: [
        'Definir resultados equiprováveis',
        'Aplicar a condição e a reposição',
        'Separar frequência observada de probabilidade teórica',
      ],
      q: 'Você tira duas fichas. Qual é a chance de sair uma vermelha e uma azul, em qualquer ordem? Olhe se a primeira ficha volta para a urna.',
      o: [],
      hint: 'Use fração, decimal ou percentual: 1/2, 0,5 e 50% representam a mesma probabilidade.',
      lab: {
        red: 2,
        blue: 3,
        replacement: true,
        trials: 0,
        seed: 1837,
        prizeCents: 1000,
        ticketCents: 100,
      },
      label: 'Chance de sair uma de cada cor',
      transfer: false,
    },
    {
      i: 34,
      j: 0,
      kind: 'lab',
      rubric: [
        'Definir resultados equiprováveis',
        'Aplicar a condição e a reposição',
        'Separar frequência observada de probabilidade teórica',
      ],
      q: 'Agora a urna mudou. Você tira duas fichas. Qual é a chance de sair uma vermelha e uma azul, em qualquer ordem? Olhe se a primeira ficha volta.',
      o: [],
      hint: 'Use fração, decimal ou percentual: 1/2, 0,5 e 50% representam a mesma probabilidade.',
      lab: {
        red: 3,
        blue: 2,
        replacement: false,
        trials: 0,
        seed: 2808,
        prizeCents: 1200,
        ticketCents: 150,
      },
      label: 'Chance de sair uma de cada cor',
      transfer: true,
    },
    {
      i: 23,
      j: 0,
      kind: 'choice',
      q: 'Você lança dois dados comuns. Qual é a chance de saírem dois números iguais?',
      o: ['1/36', '1/6', '1/12'],
      hint: 'Quantos resultados têm os dois números iguais?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 6 pares iguais em 36 resultados. Simplifique.',
      fig: {
        t: 'pares',
        cap: 'Um dado na linha, outro na coluna',
        lins: ['1', '2', '3', '4', '5', '6'],
        cols: ['1', '2', '3', '4', '5', '6'],
        nota: 'Marque os pares de números iguais.',
      },
    },
    {
      i: 23,
      j: 1,
      kind: 'choice',
      q: 'Você lança um dado comum. Qual é a chance de sair um número primo?',
      o: ['1/3', '2/3', '1/2'],
      hint: 'Um número primo tem exatamente dois divisores: 1 e ele mesmo. Quais são os do dado?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Teste cada número de 1 a 6. O 1 tem dois divisores?',
      fig: {
        t: 'quadro',
        cap: 'Os números do dado',
        de: 1,
        ate: 6,
        cols: 6,
        nota: 'Marque os primos.',
      },
    },
    {
      i: 23,
      j: 2,
      kind: 'choice',
      q: 'Numa sacola, 2 de 6 fichas são verdes. Em qual destas a chance de tirar uma verde é a mesma?',
      o: ['3 verdes em 9 fichas', '3 verdes em 6 fichas', '4 verdes em 8 fichas'],
      hint: 'Simplifique 2/6. Que parte das fichas é verde?',
      lab: null,
      label: null,
      transfer: false,
      step: '2 em 6 é um terço. Em qual sacola um terço das fichas é verde?',
      fig: {
        t: 'barras',
        cap: 'Compare com a primeira sacola',
        barras: [
          [2, 6, '2 em 6'],
          [3, 6, '3 em 6'],
        ],
        max: 6,
      },
    },
    {
      i: 23,
      j: 3,
      kind: 'choice',
      q: 'Você lança uma moeda 3 vezes. Qual é a chance de sair exatamente uma cara?',
      o: ['1/8', '3/8', '1/3', '1/2'],
      hint: 'Quantos resultados diferentes existem em 3 lançamentos?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 8 resultados. Em quantos deles há uma cara só?',
      fig: {
        t: 'quadro',
        cap: 'C é cara, K é coroa',
        de: 1,
        ate: 8,
        cols: 4,
        rot: ['CCC', 'CCK', 'CKC', 'CKK', 'KCC', 'KCK', 'KKC', 'KKK'],
        nota: 'Marque os que têm um C só.',
      },
    },
    {
      i: 23,
      j: 4,
      kind: 'numeric',
      q: 'Numa roleta, a fatia vermelha tem 90°. Em 200 giros, mais ou menos quantas vezes deve sair vermelho?',
      o: [],
      hint: 'A volta inteira tem 360°. Que parte dela é a fatia de 90°?',
      lab: null,
      label: null,
      transfer: false,
      step: '90° é um quarto da roleta. Quanto é um quarto de 200?',
      fig: {
        t: 'pizza',
        cap: 'A roleta',
        fatias: [90, 270],
        rot: ['90°', '270°'],
        cor: ['#f4a08a', '#a9c4ff'],
        toca: false,
        nota: 'A fatia vermelha tem 90°.',
      },
    },
    {
      i: 23,
      j: 5,
      kind: 'choice',
      q: 'Dedé acertou 12 de 20 arremessos. Debinha acertou 18 de 25. Quem teve a maior porcentagem de acertos?',
      o: ['Dedé', 'Debinha', 'Os dois empataram'],
      hint: 'As quantidades são diferentes. Passe as duas para 100 arremessos.',
      lab: null,
      label: null,
      transfer: false,
      step: '20 cabe 5 vezes em 100. 25 cabe 4 vezes. Multiplique os acertos.',
      fig: {
        t: 'tabela',
        cap: 'Os arremessos',
        cab: ['Quem', 'Acertos', 'Total'],
        lin: [
          ['Dedé', '12', '20'],
          ['Debinha', '18', '25'],
        ],
      },
    },
    {
      i: 23,
      j: 6,
      kind: 'numeric',
      q: 'Numa sacola, a chance de tirar uma ficha azul é 2/5. Há 6 fichas azuis. Quantas fichas há ao todo?',
      o: [],
      hint: 'De cada 5 fichas, 2 são azuis. Quantos grupos de 5 são?',
      lab: null,
      label: null,
      transfer: false,
      step: 'As 6 azuis formam 3 grupos de 2. Quantas fichas há em 3 grupos de 5?',
      fig: {
        t: 'razao',
        cap: 'Grupos de 5 fichas',
        nomes: ['Azuis', 'Fichas'],
        a: 2,
        b: 5,
        ks: [1, 2, 3],
        alvo: 3,
      },
    },
    {
      i: 23,
      j: 7,
      kind: 'numeric',
      q: 'Num lago, 20 peixes foram marcados e soltos. Depois foram pescados 30 peixes, e 5 tinham a marca. Mais ou menos quantos peixes há no lago?',
      o: [],
      hint: 'Na amostra, 1 em cada quantos peixes tinha a marca?',
      lab: null,
      label: null,
      transfer: false,
      step: '5 em 30 é 1 em cada 6. Os 20 marcados são 1 em cada 6 do lago.',
      fig: {
        t: 'razao',
        cap: 'Marcados e todos',
        nomes: ['Marcados', 'Todos'],
        a: 5,
        b: 30,
        ks: [1, 2, 4],
        alvo: 4,
      },
    },
    {
      i: 23,
      j: 8,
      kind: 'choice',
      q: 'Uma sacola tem 3 fichas azuis e 2 verdes. Debinha diz: há duas cores, então a chance de tirar azul é a metade. Dedé conta ficha por ficha. Qual é a chance de tirar azul?',
      o: ['1/2', '3/2', '3/5'],
      hint: 'Conte as fichas, não as cores. Quantas são ao todo?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 3 azuis e 2 verdes: 5 fichas. Quantas delas são azuis?',
    },
    {
      i: 23,
      j: 9,
      kind: 'choice',
      q: 'Uma moeda comum foi lançada 10 vezes e deu cara 7 vezes. Qual é a chance de dar cara no próximo lançamento?',
      o: ['7/10', '1/2', '3/10'],
      hint: 'A moeda se lembra do que já saiu?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Cara e coroa continuam sendo dois lados iguais. Qual é a chance de cada um?',
    },
    {
      i: 12,
      j: 0,
      kind: 'numeric',
      q: 'Antes de lançar uma moeda 10 vezes, faça a previsão. Quantas caras são o mais esperado?',
      o: [],
      hint: 'Cara e coroa têm a mesma chance. Que parte dos lançamentos deve ser cara?',
      lab: null,
      label: null,
      transfer: false,
      step: 'A metade dos lançamentos: 10 ÷ 2 = ?',
    },
    {
      i: 12,
      j: 1,
      kind: 'choice',
      q: 'Uma moeda deu 3 caras em 10 lançamentos. O que dá para dizer?',
      o: [
        'Que a moeda está viciada',
        'Que a próxima será cara',
        'Ainda não dá para saber se há algo errado',
      ],
      hint: 'Lance 10 vezes no quadro e repita. Dá sempre 5 caras?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Em 10 lançamentos, sair 3 caras acontece bastante. O que ajudaria a ter mais certeza?',
    },
    {
      i: 12,
      j: 2,
      kind: 'justification',
      rubric: [
        'Comparei poucos lançamentos com muitos.',
        'Disse que chegar perto não é dar exatamente a metade.',
      ],
      q: 'Você lança uma moeda 10 vezes e depois 1.000 vezes. Em qual dos dois a porcentagem de caras costuma ficar mais perto de 50%? Conte por quê.',
      o: [],
      e: 'Com 1.000 lançamentos, a porcentagem costuma ficar mais perto de 50%. Em 10, um resultado como 7 caras já dá 70%. Em 1.000, 510 caras dão 51%. Mas não é certeza de dar exatamente a metade.',
      hint: 'Lance muitas vezes no quadro. A porcentagem de caras fica perto de quanto?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Em 10 lançamentos, 7 caras são 70%. Em 1.000, 510 caras são quanto?',
      ask: {
        q: 'Em 1.000 lançamentos saíram 510 caras. Que porcentagem é essa?',
        o: ['5,1%', '51%', '510%'],
        a: '51%',
        r: {
          '5,1%': '510 é um pouco mais que a metade de 1.000.',
          '510%': '100% seriam todos os 1.000. As caras foram só uma parte.',
        },
        e: '510 em 1.000 é o mesmo que 51 em 100.',
        h: 'A metade de 1.000 é 500, que são 50%.',
      },
    },
    {
      i: 76,
      j: 0,
      kind: 'numeric',
      q: 'Você lança dois dados de cores diferentes, A e B. De quantos jeitos a soma pode dar 7?',
      o: [],
      hint: 'Escolha o número do dado A. Que número do dado B completa 7?',
      lab: null,
      label: null,
      transfer: false,
      step: '1 e 6, 2 e 5, 3 e 4... Continue até o dado A dar 6.',
    },
    {
      i: 79,
      j: 0,
      kind: 'numeric',
      q: 'Os pontos de três partidas foram 4, 6 e 11. Na partida seguinte, foram 103. Quanto a média aumentou?',
      o: [],
      hint: 'Ache a média das três primeiras: some tudo e divida pela quantidade de partidas.',
      lab: null,
      label: null,
      transfer: false,
      step: 'A média era 21 ÷ 3 = 7. Agora são 4 partidas: 21 + 103 = 124. Divida por 4 e compare.',
    },
    {
      i: 80,
      j: 0,
      kind: 'numeric',
      q: 'A média de 5 números é 8. Um deles sai, e a média dos outros 4 passa a ser 7. Que número saiu?',
      o: [],
      hint: 'Quanto somam os 5 números juntos?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Os 5 somam 40, e os 4 que ficaram somam 28.',
      fig: {
        t: 'tabela',
        cap: 'Média e soma',
        cab: ['Quantos', 'Média', 'Soma'],
        lin: [
          ['5', '8', '40'],
          ['4', '7', '?'],
        ],
        certo: '28',
      },
    },
    {
      i: 81,
      j: 0,
      kind: 'numeric',
      q: 'Em 4 partidas, a média de um time foi 6 pontos. Quantos pontos ele precisa fazer na 5ª para a média virar 7?',
      o: [],
      hint: 'Quantos pontos o time já tem ao todo?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 24 pontos em 4 partidas. Com média 7, quantos seriam em 5?',
      fig: {
        t: 'colunas',
        cap: 'A linha verde é a média 7',
        rot: ['1ª', '2ª', '3ª', '4ª', '5ª'],
        val: [6, 6, 6, 6, 0],
        esc: 2,
        ate: 14,
        media: 7,
        livre: 4,
        toca: false,
        soma: true,
      },
    },
    {
      i: 82,
      j: 0,
      kind: 'justification',
      rubric: [
        'Calculei a média e a mediana antes e depois.',
        'Expliquei por que o 102 pesa mais na média.',
      ],
      q: 'As medidas são 2, 4 e 9. Depois entra mais uma, 102. O que muda mais: a média ou a mediana? Conte como descobriu.',
      o: [],
      e: 'A média muda mais. Antes: 15 ÷ 3 = 5. Depois: 117 ÷ 4 = 29,25. Subiu 24,25. A mediana foi de 4 para 6,5: subiu só 2,5. O 102 entra inteiro na soma da média, mas na mediana ele só ocupa mais um lugar na fila.',
      hint: 'Ache a média e a mediana antes e depois. A mediana é o valor do meio.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Antes, a média é 5 e a mediana é 4. Depois, a mediana é 6,5. E a média?',
      ask: {
        q: 'Antes do 102, as medidas eram 2, 4 e 9. Qual era a média?',
        o: ['4', '5', '15'],
        a: '5',
        r: { 4: '4 é a mediana, o valor do meio.', 15: '15 é a soma. Falta dividir por 3.' },
        e: '2 + 4 + 9 = 15 e 15 ÷ 3 = 5.',
        h: 'Some as três medidas e divida por 3.',
      },
    },
    {
      i: 103,
      j: 0,
      kind: 'numeric',
      q: 'Numa turma de 21, 11 jogam futebol, 11 jogam vôlei e 3 jogam os dois. Quantos não jogam nenhum?',
      o: [],
      hint: 'Descubra quantos jogam pelo menos um. Os 3 do meio contam uma vez só.',
      lab: null,
      label: null,
      transfer: false,
      step: '11 + 11 − 3 = 19. São 21 na turma: 21 − 19 = ?',
      sets: ['Futebol', 'Vôlei'],
    },
    {
      i: 104,
      j: 0,
      kind: 'numeric',
      q: 'De 1 a 30, quantos números não são divisíveis por 2 nem por 3?',
      o: [],
      hint: 'Risque os pares. Depois risque os divisíveis por 3 que sobraram.',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 15 pares. Dos ímpares, 3, 9, 15, 21 e 27 também saem.',
      sets: ['Futebol', 'Vôlei'],
      fig: { t: 'quadro', cap: 'De 1 a 30', de: 1, ate: 30, cols: 10, nota: 'Marque os que saem.' },
    },
    {
      i: 105,
      j: 0,
      kind: 'numeric',
      q: 'Numa turma de 40 alunos, 75% gostam de suco e 55% gostam de leite. Todo mundo gosta de pelo menos um. Quantos alunos gostam dos dois?',
      o: [],
      hint: 'Passe as porcentagens para alunos. Quanto é 75% de 40?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 30 de suco e 22 de leite, em 40 alunos. A soma passa de 40. Quanto?',
      sets: ['Futebol', 'Vôlei'],
      fig: {
        t: 'venn',
        cap: '40 alunos ao todo',
        nomes: ['Suco', 'Leite'],
        val: { a: null, ab: null, b: null },
        mexe: [
          ['a', 'Só suco', 20, 40],
          ['ab', 'Os dois', 10, 40],
          ['b', 'Só leite', 10, 40],
        ],
        somas: [
          ['Suco', ['a', 'ab'], 30],
          ['Leite', ['ab', 'b'], 22],
          ['Total', ['a', 'ab', 'b'], 40],
        ],
      },
    },
    {
      i: 106,
      j: 0,
      kind: 'justification',
      rubric: ['Contei uma vez só quem faz os dois.', 'Conferi se as partes somam a turma toda.'],
      q: 'Numa turma de 18, 9 fazem música, 10 fazem teatro e 3 fazem as duas aulas. Quantos não fazem nenhuma? Conte como conferiu o total.',
      o: [],
      e: 'Só música: 9 − 3 = 6. Só teatro: 10 − 3 = 7. Os dois: 3. Juntos são 16, e 18 − 16 = 2 não fazem nenhum. Conferindo: 6 + 7 + 3 + 2 = 18.',
      hint: 'Separe a turma em partes: só música, só teatro, os dois e nenhum.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Só música são 9 − 3 = 6. Só teatro são 10 − 3 = 7. Junte com os 3 do meio.',
      ask: {
        q: 'Quantos fazem pelo menos uma das aulas?',
        o: ['19', '16', '22'],
        a: '16',
        r: {
          19: '19 conta duas vezes os 3 que fazem as duas.',
          22: '22 passa da turma, que tem 18.',
        },
        e: '9 + 10 − 3 = 16.',
        h: 'Some 9 e 10. Depois tire a repetição dos 3.',
      },
      sets: ['Música', 'Teatro'],
    },
    {
      i: 114,
      j: 0,
      kind: 'numeric',
      q: 'As cinco peças têm 1, 2, 1, 6 e 2 cubinhos. Quantos cubinhos há ao todo?',
      o: [],
      hint: 'Conte os cubinhos de cada peça, até os que ficam atrás.',
      lab: null,
      label: null,
      transfer: false,
      step: '1 + 2 + 1 + 6 + 2 = ?',
    },
    {
      i: 114,
      j: 1,
      kind: 'pieces',
      q: 'Encha a caixa com todas as peças, sem deixar buraco.',
      o: [],
      hint: 'Comece pela peça maior, a P4. Ela pode girar.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Encaixe a P4 num canto. Os buracos que sobram são das peças de 2 e de 1.',
    },
    {
      i: 114,
      j: 2,
      kind: 'justification',
      rubric: [
        'Disse o menor número e mostrei que ele basta.',
        'Disse o maior número e expliquei por quê.',
      ],
      q: 'Uma construção de cubinhos mostra um quadrado de 2 por 2 na vista de frente e outro na vista de cima. Qual é o menor número de cubinhos que ela pode ter? E o maior? Conte como pensou.',
      o: [],
      e: 'No mínimo 6 e no máximo 8. De cima, as 4 casas da base têm cubinho. De frente, cada coluna tem 2 de altura, e basta 1 cubinho a mais em cada uma: 4 + 2 = 6. No máximo, tudo fica cheio: 2 × 2 × 2 = 8.',
      hint: 'A vista de cima está cheia. Então nenhuma casa da base fica vazia. Quantos cubinhos isso pede?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 4 na base. De frente, cada uma das 2 colunas precisa ter 2 de altura. Quantos cubinhos faltam em cada uma?',
      ask: {
        q: 'Marque os cubinhos no espaço de 2 por 2 por 2. Qual é o menor número que mostra as duas vistas?',
        o: ['4', '6', '8'],
        a: '6',
        r: {
          4: 'Com 4, a base fica cheia, mas a vista de frente só tem 1 de altura.',
          8: '8 enche o espaço todo. Dá para tirar 2 e manter as duas vistas.',
        },
        e: 'São 4 na base e mais 1 em cada coluna: 6.',
        h: 'A base leva 4. De frente, cada coluna precisa ter 2 de altura.',
      },
      fig: {
        t: 'camadas',
        cap: 'O espaço de 2 por 2 por 2',
        lados: [2, 2, 2],
        nota: 'Marque os cubinhos da sua construção.',
      },
    },
  ],
  games = [
    [
      'Feira de oficinas',
      [0, 1, 2, 3],
      [4, 5, 6, 7, 8],
      [9, 10, 11, 12],
      'Se cada uma de 3 entradas combina com 4 oficinas, quantas escolhas há?',
    ],
    [
      'Códigos e duplas',
      [13, 14, 15, 16, 17, 18],
      [19, 20, 21, 22, 23, 24],
      [25, 26, 27, 28, 29, 30],
      'Com A, B e C, quantas duplas diferentes dá para formar? AB e BA são a mesma dupla.',
    ],
    [
      'Rotas na malha',
      [31, 32],
      [33],
      [34, 35],
      'Com dois passos para a direita e um para cima, quantos percursos há?',
    ],
    [
      'Pares inevitáveis',
      [36, 37, 38, 39, 40, 41],
      [42, 43, 44, 45, 46, 47, 48],
      [49, 50, 51, 52, 53, 54],
      'Entre 1 e 6, quantos cartões garantem um par de soma 7?',
    ],
    [
      'O pior caso',
      [55, 56, 57, 58, 59, 60, 61, 62, 63],
      [64, 65, 66, 67, 68, 69, 70, 71, 72, 73],
      [74, 75, 76, 77, 78, 79, 80, 81, 82],
      'Em 5 caixas, quantas fichas garantem pelo menos 3 juntas?',
    ],
    [
      'Uma exceção basta',
      [83, 84, 85, 86],
      [87, 88, 89, 90],
      [91, 92, 93, 94],
      'Quantos exemplos contrários bastam para derrubar uma frase que começa com “todo”?',
    ],
    [
      'Pistas e inversões',
      [95, 96, 97, 98, 99, 100, 101],
      [102, 103, 104, 105, 106, 107],
      [108, 109, 110, 111, 112, 113, 114],
      'Todo losango tem quatro lados. Toda figura de quatro lados é um losango?',
    ],
    [
      'Pares e saltos',
      [115, 116, 117, 118, 119, 120],
      [121, 122, 123, 124, 125],
      [126, 127, 128, 129, 130, 131],
      'Se você soma 6 a um ímpar, o resultado fica…',
    ],
    [
      'O que não muda',
      [132, 133, 134, 135, 136, 137, 138],
      [139, 140, 141, 142, 143, 144, 145, 146],
      [147, 148, 149, 150, 151, 152, 153],
      'Ao trocar (a, b) por (a + 2, b − 2), o que sempre se conserva?',
    ],
    [
      'Regras em disputa',
      [154, 155, 156],
      [157, 158, 159, 160],
      [161, 162, 163],
      'A sequência 2, 4, 6 tem necessariamente 8 como próximo termo?',
    ],
    [
      'Inteiros diferentes',
      [164, 165, 166, 167],
      [168, 169, 170, 171],
      [172, 173, 174, 175],
      'Metade de 10 e um quarto de 20 valem a mesma quantidade?',
    ],
    [
      'Mudança de base',
      [176, 177, 178],
      [179, 180, 181, 182],
      [183, 184, 185],
      'Depois de subir 50% e cair 50%, um preço de R$ 100 fica em…',
    ],
    [
      'Cortes sem sobra',
      [186, 187, 188],
      [189, 190, 191, 192],
      [193, 194, 195],
      'Qual é o maior corte inteiro que divide 18 e 24 sem sobra?',
    ],
    [
      'Raízes e equilíbrio',
      [196, 197, 198, 199],
      [200, 201, 202, 203],
      [204, 205, 206, 207],
      'Um quadrado tem 49 quadradinhos. Quantos há em cada lado?',
    ],
    [
      'Trocas de unidade',
      [208, 209],
      [210, 211],
      [212, 213],
      'De segunda a quinta, quantas vezes um dia passa para o seguinte?',
    ],
    [
      'Área e contorno',
      [214, 215, 216],
      [217, 218, 219, 220],
      [221, 222, 223],
      'Tirar só o canto de uma malha 5 por 5 muda o perímetro?',
    ],
    [
      'Ampliar e recortar',
      [224, 225],
      [226, 227],
      [228, 229],
      'Triplicar os dois lados de um retângulo multiplica a área por…',
    ],
    [
      'Giros em sequência',
      [230, 231, 232, 233],
      [234, 235, 236, 237],
      [238, 239, 240, 241],
      'Duas reflexões em eixos perpendiculares equivalem a um giro de…',
    ],
    [
      'Eixos e ângulos',
      [242, 243],
      [244, 245],
      [246, 247],
      'Quantos eixos de simetria tem um retângulo que não é quadrado?',
    ],
    [
      'Sombras e volumes',
      [248],
      [249],
      [250],
      'Se só a altura de uma caixa dobra, o volume é multiplicado por…',
    ],
    [
      'Sorteio duplo',
      [251, 252, 253, 254],
      [255, 256, 257, 258],
      [259, 260, 261, 262],
      'Depois de retirar uma vermelha sem repor, numa urna com duas cores, a chance de nova vermelha…',
    ],
    [
      'Amostras e previsões',
      [263, 264, 265, 266, 267],
      [268, 269, 270, 271],
      [272, 273, 274, 275, 276],
      'Uma moeda justa garante cinco caras em dez lançamentos?',
    ],
    [
      'O efeito dos extremos',
      [277],
      [278, 279],
      [280],
      'Se só a maior de cinco medidas diferentes aumenta, qual centro fica igual?',
    ],
    [
      'Quem ficou de fora?',
      [281],
      [282, 283],
      [284],
      'Numa turma, 9 pintam, 8 dançam e 3 fazem os dois. Quantos fazem pelo menos um?',
    ],
    [
      'Oficina de cinco peças',
      [285],
      [286],
      [287],
      'Duas montagens com a mesma frente têm sempre o mesmo volume?',
    ],
  ],
  mapIcons = [
    '\n<svg\n  class="lucide lucide-store"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5" />\n  <path d="M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244" />\n  <path d="M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-key-round"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z" />\n  <circle cx="16.5" cy="7.5" r=".5" fill="currentColor" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-route"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M9 5h8.5a1 1 0 0 1 0 7h-11a1 1 0 0 0 0 7H15" />\n  <circle cx="18" cy="19" r="3" />\n  <circle cx="6" cy="5" r="3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-layers"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" />\n  <path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" />\n  <path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-package"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" />\n  <path d="M12 22V12" />\n  <polyline points="3.29 7 12 12 20.71 7" />\n  <path d="m7.5 4.27 9 5.15" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-search"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="m21 21-4.34-4.34" />\n  <circle cx="11" cy="11" r="8" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-list-checks"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M13 5h8" />\n  <path d="M13 12h8" />\n  <path d="M13 19h8" />\n  <path d="m3 17 2 2 4-4" />\n  <path d="m3 7 2 2 4-4" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-binary"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect x="14" y="14" width="4" height="6" rx="2" />\n  <rect x="6" y="4" width="4" height="6" rx="2" />\n  <path d="M6 20h4" />\n  <path d="M14 10h4" />\n  <path d="M6 14h2v6" />\n  <path d="M14 4h2v6" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-repeat"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="m17 2 4 4-4 4" />\n  <path d="M3 11v-1a4 4 0 0 1 4-4h14" />\n  <path d="m7 22-4-4 4-4" />\n  <path d="M21 13v1a4 4 0 0 1-4 4H3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-clock"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <circle cx="12" cy="12" r="10" />\n  <path d="M12 6v6l4 2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-chart-pie"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z" />\n  <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-flask-conical"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2" />\n  <path d="M6.453 15h11.094" />\n  <path d="M8.5 2h7" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-scissors"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <circle cx="6" cy="6" r="3" />\n  <path d="M8.12 8.12 12 12" />\n  <path d="M20 4 8.12 15.88" />\n  <circle cx="6" cy="18" r="3" />\n  <path d="M14.8 14.8 20 20" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-scale"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 3v18" />\n  <path d="m19 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1" />\n  <path d="m5 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M7 21h10" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-calculator"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="16" height="20" x="4" y="2" rx="2" />\n  <line x1="8" x2="16" y1="6" y2="6" />\n  <line x1="16" x2="16" y1="14" y2="18" />\n  <path d="M16 10h.01" />\n  <path d="M12 10h.01" />\n  <path d="M8 10h.01" />\n  <path d="M12 14h.01" />\n  <path d="M8 14h.01" />\n  <path d="M12 18h.01" />\n  <path d="M8 18h.01" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-grid-3x3"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="18" height="18" x="3" y="3" rx="2" />\n  <path d="M3 9h18" />\n  <path d="M3 15h18" />\n  <path d="M9 3v18" />\n  <path d="M15 3v18" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-ruler"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z" />\n  <path d="m14.5 12.5 2-2" />\n  <path d="m11.5 9.5 2-2" />\n  <path d="m8.5 6.5 2-2" />\n  <path d="m17.5 15.5 2-2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-flip-horizontal-2"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M10 12H8" />\n  <path d="M16 12h-2" />\n  <path d="M22 12h-2" />\n  <path d="M4 12H2" />\n  <path d="M7.298 20.288A1 1 0 0 0 8 22h8a1 1 0 0 0 .703-1.712l-3.991-3.99a1 1 0 0 0-1.424-.001z" />\n  <path d="M7.298 3.712A1 1 0 0 1 8 2h8a1 1 0 0 1 .703 1.712l-3.991 3.99a1 1 0 0 1-1.424.001z" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-triangle"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M13.73 4a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-box"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />\n  <path d="m3.3 7 8.7 5 8.7-5" />\n  <path d="M12 22V12" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-dice-5"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />\n  <path d="M16 8h.01" />\n  <path d="M8 8h.01" />\n  <path d="M8 16h.01" />\n  <path d="M16 16h.01" />\n  <path d="M12 12h.01" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-chart-column"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3 3v16a2 2 0 0 0 2 2h16" />\n  <path d="M18 17V9" />\n  <path d="M13 17V5" />\n  <path d="M8 17v-3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-chart-line"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3 3v16a2 2 0 0 0 2 2h16" />\n  <path d="m19 9-5 5-4-4-3 3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-combine"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M14 3a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1" />\n  <path d="M19 3a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1" />\n  <path d="m7 15 3 3" />\n  <path d="m7 21 3-3H5a2 2 0 0 1-2-2v-2" />\n  <rect x="14" y="14" width="7" height="7" rx="1" />\n  <rect x="3" y="3" width="7" height="7" rx="1" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-boxes"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3z" />\n  <path d="m7 16.5-4.74-2.85" />\n  <path d="m7 16.5 5-3" />\n  <path d="M7 16.5v5.17" />\n  <path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5z" />\n  <path d="m17 16.5-5-3" />\n  <path d="m17 16.5 4.74-2.85" />\n  <path d="M17 16.5v5.17" />\n  <path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0z" />\n  <path d="M12 8 7.26 5.15" />\n  <path d="m12 8 4.74-2.85" />\n  <path d="M12 13.5V8" />\n</svg>\n',
  ],
  pieces = [
    { id: 'p1', nome: 'Peça 1', cor: '#0b6b74', celulas: [[0, 0, 0]] },
    {
      id: 'p2',
      nome: 'Peça 2',
      cor: '#1b5cf3',
      celulas: [
        [0, 0, 0],
        [1, 0, 0],
      ],
    },
    { id: 'p3', nome: 'Peça 3', cor: '#a34a00', celulas: [[0, 0, 0]] },
    {
      id: 'p4',
      nome: 'Peça 4',
      cor: '#7036a7',
      celulas: [
        [0, 0, 1],
        [0, 1, 1],
        [1, 0, 0],
        [1, 0, 1],
        [1, 1, 0],
        [1, 1, 1],
      ],
    },
    {
      id: 'p5',
      nome: 'Peça 5',
      cor: '#0b7a3e',
      celulas: [
        [0, 0, 0],
        [0, 0, 1],
      ],
    },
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
  home.innerHTML = `<div class="mapTop"><div><strong>Matemática · Inventor · Avançado</strong><h1>Mapa de atividades</h1></div>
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
  home.scrollTop = mapY
  if (game >= 0) home.querySelectorAll('.stop')[game].focus({ preventScroll: true })
}
const bridges = [
  [
    'Se cada uma de 3 entradas combina com 4 oficinas, quantas escolhas há?',
    '12',
    '7',
    'Há quatro pares para cada entrada. Veja se cada linha tem quatro opções.',
    '7 é 3 + 4. Cada entrada combina com as 4 oficinas.',
  ],
  [
    'Com A, B e C, quantas duplas diferentes dá para formar? AB e BA são a mesma dupla.',
    '3',
    '6',
    'As duplas são AB, AC e BC.',
    '6 conta AB e BA como duplas diferentes.',
  ],
  [
    'Com dois passos para a direita e um para cima, quantos percursos há?',
    '3',
    '2',
    'O passo para cima pode ser o primeiro, o segundo ou o último.',
    'O passo para cima também pode ficar no meio.',
  ],
  [
    'Entre 1 e 6, quantos cartões garantem um par de soma 7?',
    '4',
    '3',
    'Há três pares. Três escolhas ainda podem cair em pares distintos.',
    'Com 3, dá para pegar um cartão de cada par.',
  ],
  [
    'Em 5 caixas, quantas fichas garantem pelo menos 3 juntas?',
    '11',
    '10',
    'Duas por caixa ainda evitam a terceira. Pense na próxima ficha.',
    'Com 10, dá para pôr 2 em cada caixa.',
  ],
  [
    'Quantos exemplos contrários bastam para derrubar uma frase que começa com “todo”?',
    '1',
    '3',
    'Um só já derruba a frase. Ele precisa ser um dos casos de que a frase fala.',
    'O primeiro exemplo contrário já mostra que não vale para todos.',
  ],
  [
    'Todo losango tem quatro lados. Toda figura de quatro lados é um losango?',
    'Não',
    'Sim',
    'Um retângulo com lados de medidas diferentes serve de contraexemplo.',
    'Um retângulo comprido tem quatro lados. Ele é um losango?',
  ],
  [
    'Se você soma 6 a um ímpar, o resultado fica…',
    'ímpar',
    'par',
    'Seis acrescenta três pares completos. A unidade que sobrava continua sobrando.',
    'Seis são três pares. A peça sem par continua sem par.',
  ],
  [
    'Ao trocar (a, b) por (a + 2, b − 2), o que sempre se conserva?',
    'A soma',
    'O produto',
    'As duas mudanças se compensam na soma. Teste o produto com um par pequeno.',
    'Teste com (1, 6): o produto é 6. Depois da troca, (3, 4) dá 12.',
  ],
  [
    'A sequência 2, 4, 6 tem necessariamente 8 como próximo termo?',
    'Não',
    'Sim',
    'Uma regra pode repetir o bloco 2, 4, 6. Que outra regra também serve?',
    'Uma regra pode repetir 2, 4, 6, 2, 4, 6. Depois do 6 viria o 2.',
  ],
  [
    'Metade de 10 e um quarto de 20 valem a mesma quantidade?',
    'Sim',
    'Não',
    'As duas quantidades são 5. Identifique o inteiro de cada fração.',
    'Calcule: 10 ÷ 2 e 20 ÷ 4.',
  ],
  [
    'Depois de subir 50% e cair 50%, um preço de R$ 100 fica em…',
    'R$ 75',
    'R$ 100',
    'O segundo cálculo usa R$ 150. Compare as duas bases.',
    'Os 50% da queda são de R$ 150, não de R$ 100.',
  ],
  [
    'Qual é o maior corte inteiro que divide 18 e 24 sem sobra?',
    '6',
    '3',
    'Ambos dividem as tiras, mas 6 permite os maiores pedaços.',
    '3 divide as duas tiras sem sobra, mas existe um corte maior.',
  ],
  [
    'Um quadrado tem 49 quadradinhos. Quantos há em cada lado?',
    '7',
    '14',
    'São 7 fileiras de 7: 7 × 7 = 49.',
    'Com 14 em cada lado seriam 14 × 14 = 196 quadradinhos.',
  ],
  [
    'De segunda a quinta, quantas vezes um dia passa para o seguinte?',
    '3',
    '4',
    'São quatro dias e três passagens: segunda para terça, terça para quarta e quarta para quinta.',
    'São quatro dias. A pergunta quer as passagens de um dia para o outro.',
  ],
  [
    'Tirar só o canto de uma malha 5 por 5 muda o perímetro?',
    'Não',
    'Sim',
    'Dois lados saem do contorno e outros dois aparecem.',
    'Somem dois lados no canto, mas aparecem outros dois.',
  ],
  [
    'Triplicar os dois lados de um retângulo multiplica a área por…',
    '9',
    '3',
    'A base e a altura recebem o fator 3. O produto recebe os dois fatores.',
    '3 é quanto cada lado cresce. A área usa os dois lados.',
  ],
  [
    'Duas reflexões em eixos perpendiculares equivalem a um giro de…',
    '180°',
    '90°',
    'As duas coordenadas trocam de sinal se os eixos se cruzam na origem.',
    'Com 90°, uma seta para cima apontaria para o lado. Aqui ela termina de cabeça para baixo.',
  ],
  [
    'Quantos eixos de simetria tem um retângulo que não é quadrado?',
    '2',
    '4',
    'As diagonais trocariam lados de comprimentos diferentes.',
    'Dobrando pela diagonal, as partes não se encaixam.',
  ],
  [
    'Se só a altura de uma caixa dobra, o volume é multiplicado por…',
    '2',
    '4',
    'A base continua igual. É como pôr duas caixas iguais, uma sobre a outra.',
    '4 seria se dois lados da caixa dobrassem.',
  ],
  [
    'Depois de retirar uma vermelha sem repor, numa urna com duas cores, a chance de nova vermelha…',
    'diminui',
    'aumenta',
    'A urna perdeu uma ficha favorável e manteve todas as outras cores.',
    'Saiu uma vermelha. Ficaram menos vermelhas na urna.',
  ],
  [
    'Uma moeda justa garante cinco caras em dez lançamentos?',
    'Não',
    'Sim',
    'Cinco é uma previsão média. Uma amostra pode se afastar dela.',
    'Cinco é o esperado, mas não é garantido.',
  ],
  [
    'Se só a maior de cinco medidas diferentes aumenta, qual centro fica igual?',
    'Mediana',
    'Média',
    'A posição central não mudou. A soma dos cinco valores mudou.',
    'A média usa a soma. Se um valor cresce, a soma cresce.',
  ],
  [
    'Numa turma, 9 pintam, 8 dançam e 3 fazem os dois. Quantos fazem pelo menos um?',
    '14',
    '17',
    '9 + 8 = 17. Os três que fazem os dois foram contados duas vezes: 17 − 3 = 14.',
    '17 conta duas vezes quem faz as duas coisas.',
  ],
  [
    'Duas montagens com a mesma frente têm sempre o mesmo volume?',
    'Não',
    'Sim',
    'Uma fileira pode esconder outra. Compare também a vista superior.',
    'Pode haver uma fileira escondida atrás da primeira.',
  ],
]
const get = (id) => document.getElementById(id),
  range = (n) => Array.from({ length: n }, (_, j) => j),
  islands = [
    'Contagem e garantia',
    'Lógica e padrões',
    'Números e medidas',
    'Espaço e formas',
    'Dados e modelos',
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
  tip,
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
    'Matemática. Inventor. Avançado. ' +
      get('goMap').innerText +
      '. Ou escolha um dos vinte e cinco jogos.',
  )
}
// “Ouvir” lê sempre a pergunta e o que há para escolher; o recado do Zappy vem no fim.
function speak() {
  const list = win
    ? []
    : asking()
      ? D.ask.o
      : D.order
        ? D.order.map((x) => x.label)
        : openQ()
          ? []
          : options
  say(
    spoken(
      [
        D.q,
        asking() ? D.ask.q : '',
        list.length ? (D.order ? 'Passos: ' : 'Respostas: ') + list.join('; ') + '.' : '',
        get('feedback').textContent,
      ]
        .filter(Boolean)
        .join(' '),
    ),
  )
}
function msg(s, p = 0) {
  get('normal').textContent = D.q
  const f = get('feedback')
  f.hidden = s === D.q
  f.textContent = f.hidden ? '' : s
  f.className = p === 2 ? 'good' : ''
  get('speech').scrollTop = f.hidden ? 0 : get('speech').scrollHeight
  get('zappy').src = pics[p]
}
function repeatQ() {
  msg(D.q, 1)
}

// As duas ajudas de cada conta: a dica diz por onde ir e o passo traz a conta começada, com “?” no que
// falta. No laboratório as duas saem da montagem que está na tela (`labTalk`, no desenhos.js).
const talkNow = () => (D.lab && D.kind === 'lab' ? labTalk() : D)
function helps() {
  // No laboratório, a dica primeiro ajuda a montar.
  if (asking() && !(D.lab && ready)) return [D.ask.h]
  const { hint, step } = talkNow()
  return [hint || tip, step].filter(Boolean)
}
function remember(t) {
  S.told = (S.told ?? []).filter((x) => x !== t).concat(t)
}
const unsaid = (list) =>
  list.find((t) => !S.told?.includes(t)) ?? list.find((t) => t !== S.told.at(-1)) ?? list[0]
// O mesmo erro não repete a frase: primeiro o engano, depois o passo, depois o que falta dizer.
function mistake(own) {
  const [hint, step = ''] = helps(),
    first = !S.errors,
    list = own
      ? first
        ? [own, hint, step]
        : [S.told?.includes(own) ? '' : own, step, hint]
      : first
        ? [hint, step]
        : [step, hint]
  let text = unsaid(list.filter(Boolean))
  S.errors = (S.errors ?? 0) + 1
  remember(text)
  if (!own && String(ans).trim() && D.kind !== 'ordering')
    text = ans + ' ainda não dá certo. ' + text
  else if (!first && text === own && step && !S.told.includes(step)) {
    text = own + ' ' + step
    remember(step)
  }
  save()
  return text
}
// O engano que a montagem do laboratório deixa prever.
const slip = () =>
  labTalk().slips?.find(([v]) => v === ans || Math.abs(number(ans) - v) < 1e-9)?.[1] ?? ''
const praise = (star) =>
  lastStep() ? 'Três estrelas! ' : star ? 'Estrela conquistada! ' : 'Isso! '

// A pergunta aberta começa por uma parte que a tela confere (`ask`); depois a pessoa conta como pensou.
const asking = () => openQ() && !!D.ask && !S.asked && !win
function pick(j) {
  S.pick = D.ask.o[j]
  repeatQ()
  save()
  draw()
  get('answer').querySelectorAll('button')[j]?.focus({ preventScroll: true })
}
const askButtons = () =>
  D.ask.o
    .map((x, j) => btn(x, 'pick(' + j + ')', S.pick === x, 'aria-pressed="' + (S.pick === x) + '"'))
    .join('')
const askDone = () => (D.ask ? '<p>✓ ' + D.ask.q + ' <b>' + D.ask.a + '</b></p>' : '')
function verifyAsk() {
  if (S.pick == null) return msg('Escolha uma resposta antes de conferir.')
  if (S.pick !== D.ask.a) return msg(mistake(D.ask.r[S.pick]))
  S.asked = true
  save()
  draw()
  msg('Isso! ' + D.ask.e + ' Agora conte como você pensou.', 1)
}
// “Não sei” e uma palavra solta não contam como explicação.
function unready(t) {
  const s = String(t).trim()
  if (!s) return 'Escreva a sua ideia em uma frase ou toque em “Expliquei em voz alta”.'
  if (s === 'Expliquei em voz alta') return ''
  if (
    /^(n[ãa]o (sei|entendi|consigo|consegui|lembro)|sei l[áa]|teste)(?![a-zà-ú])/i.test(s) &&
    s.length < 45
  )
    return 'Tudo bem não saber ainda. Toque na Dica, descubra uma parte e escreva o que achou.'
  return s.split(/\s+/).length < 3 ? 'Conte em uma frase inteira como você pensou.' : ''
}
const criteria = () =>
  D.rubric?.length
    ? D.rubric
    : ['Dei um exemplo com números.', 'Terminei com uma frase que responde à pergunta.']
const unmarked = () => {
  const j = criteria().findIndex((_, i) => !S.reviewed?.includes(i))
  return j < 0
    ? ''
    : 'Falta marcar: “' +
        criteria()[j] +
        '” Se a sua resposta ainda não tem isso, complete e marque.'
}

// A comparação da pergunta aberta: o exemplo e o que a pessoa marca que a resposta dela já tem.
function sample() {
  return (
    '<p><b>Um jeito de responder</b><br>' +
    esc(D.e) +
    '</p><p><b>A minha resposta tem isto?</b></p>' +
    criteria()
      .map((t, i) => {
        const on = !!S.reviewed?.includes(i)
        return btn((on ? '✓ ' : '') + esc(t), 'tick(' + i + ')', on, 'aria-pressed="' + on + '"')
      })
      .join('')
  )
}
function tick(i) {
  const now = S.reviewed ?? []
  S.reviewed = now.includes(i) ? now.filter((n) => n !== i) : [...now, i]
  save()
  draw()
}

// Na voz, os sinais viram palavras.
const spoken = (t) =>
  String(t)
    .replace(/=\s*\?/g, ' é igual a quanto?')
    .replace(/(\d)\s*\/\s*(\d)/g, '$1 sobre $2')
    .replaceAll('×', ' vezes ')
    .replaceAll('÷', ' dividido por ')
    .replaceAll('−', ' menos ')
    .replaceAll('+', ' mais ')
    .replaceAll('=', ' é igual a ')
    .replaceAll('²', ' ao quadrado')
    .replaceAll('³', ' ao cubo')
    .replaceAll('□', ' um número escondido ')
    .replace(/ {2,}/g, ' ')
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
// A pergunta pode ter mudado desde a última visita: a resposta guardada que não serve mais sai.
function draftOf(k) {
  const draft = book.draft[k],
    { kind, o } = data[k]
  if (!draft?.ans) return draft
  const fits =
    kind === 'choice'
      ? o.includes(draft.ans)
      : kind !== 'numeric' || Number.isFinite(number(draft.ans))
  return fits ? draft : { S: draft.S }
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
  const draft = reset ? null : draftOf(k)
  S =
    draft?.S ||
    structuredClone(
      !reset && D.i >= 7 && D.i <= 13 && D.j && book.draft[k - 1]
        ? book.draft[k - 1].S
        : D.lab || {},
    )
  if (!draft) delete S.reviewed
  ans = draft?.ans ?? ''
  win = review = false
  book.last[game] = { id }
  book.recent = [game]
  save()
  get('trail').hidden = true
  get('play').hidden = false
  document.body.dataset.theme = Math.floor(game / 5)
  get('no').textContent = game + 1
  get('nameTitle').textContent = games[game][0]
  get('play').classList.remove('dense')
  repeatQ()
  draw()
  document.querySelector('article').scrollTop = 0
}
function again() {
  if (!win && String(ans).trim() && ans !== 'Expliquei em voz alta') {
    book.notes[game] ??= {}
    book.notes[game].backup = structuredClone({ id, S, ans })
    enter(id, true)
    msg('Recomeçamos. Você pode recuperar a tentativa anterior no diário.')
  } else enter(id, true)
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
    '<h2>Para acompanhar</h2><p>Peça uma previsão antes do teste. Mude apenas uma condição e compare com a previsão no diário. Uma explicação pode ser oral.</p><h3>Ponte</h3><p>' +
      games[game][4] +
      '</p><p>' +
      all(game).filter(complete).length +
      ' de ' +
      all(game).length +
      ' etapas concluídas. As explicações abertas são autoavaliadas. Os registros ficam neste navegador.</p><button onclick="library.close()">Voltar</button>',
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
      ['Minha hipótese', 'O que testei e o que mudou', 'Ponte · ' + games[game][4]]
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
  if (end && n.solved) judge(order(game))
}
function draw() {
  options = D.o
  ready = ''
  tip = ''
  detail = (win && S.labFeedback) || D.e || ''
  let art = tool()
  if (D.i === 114 && D.j === 1) art += pieceButtons()
  if (D.i === 114 && D.j === 0 && pieces[S.v || 0].celulas.length > 1)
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
  get('board').inert = win
  get('board').classList.toggle('studyPairs', D.i >= 69 && D.i <= 72)
  get('board').classList.toggle('sumPairs', D.i === 3 && [0, 2, 5].includes(D.j))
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
    ? openQ()
      ? detail
      : 'Sua resposta'
    : review
      ? 'Compare com a sua ideia.'
      : asking()
        ? D.ask.q
        : D.label ||
          {
            ordering: 'Toque nos passos em ordem. Toque de novo para retirar.',
            pieces: 'Use todas as peças. Confira as duas camadas.',
            justification: 'Conte como você pensou.',
          }[D.kind] ||
          (options.length ? 'Escolha a sua resposta.' : 'Qual é a sua resposta?')
  get('answer').innerHTML = win
    ? '<strong class="ok">✓ ' +
      esc(openQ() ? 'Explicação guardada' : ans || 'Montagem conferida') +
      '</strong>'
    : asking()
      ? askButtons()
      : openQ()
        ? askDone() +
          '<textarea id="written" placeholder="Minha ideia…" aria-label="Minha explicação" oninput="ans=this.value;save()">' +
          esc(ans) +
          '</textarea>' +
          (review ? sample() : '')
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
          : ['pieces', 'ordering'].includes(D.kind)
            ? ''
            : '<input id="num" autocomplete="off" inputmode="text" placeholder="Resposta" aria-label="Resposta" value="' +
              esc(ans) +
              '" oninput="ans=this.value;save()" onkeydown="if(event.key===\'Enter\')verify()">'
  get('play').classList.toggle('reviewMode', review && !win)
  get('play').classList.toggle('assembling', D.kind === 'pieces')
  get('tray').innerHTML = '<button class="purple" onclick="diary()">✎ Diário de testes</button>'
  if (D.lab && activeLabs.has(id))
    get('tray').insertAdjacentHTML(
      'beforeend',
      btn('Continuar no laboratório', "send({type:'lab',id})"),
    )
  enhance()
  enrich()
  addReadouts()
  fitBoard()
  get('check').classList.toggle('advancing', win || review)
  get('check').textContent = win
    ? lastStep()
      ? 'Desafio final →'
      : 'Continuar →'
    : review
      ? 'Já comparei'
      : openQ() && !asking()
        ? 'Comparar'
        : 'Conferir'
}
function choose(j) {
  ans = options[j]
  repeatQ()
  save()
  draw()
  get('answer').children[j].focus({ preventScroll: true })
}
function edit(o) {
  const board = get('board'),
    active = document.activeElement,
    idx = Array.from(board.querySelectorAll('button')).indexOf(active),
    pos = document.querySelector('article').scrollTop
  const prior = D.lab ? JSON.stringify(native()) : ''
  Object.assign(S, o)
  if (review) {
    review = false
    S.reviewed = []
  }
  if (D.lab && prior !== JSON.stringify(native())) {
    delete S.labFeedback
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
  const t = unsaid(helps())
  S.helped = true
  remember(t)
  save()
  msg(t)
}
const unitNames = [
  ['mm', 'milímetro'],
  ['cm', 'centímetro'],
  ['m', 'metro'],
  ['km', 'quilômetro'],
  ['ml', 'mililitro'],
  ['l', 'litro'],
  ['g', 'grama'],
  ['kg', 'quilograma', 'quilo'],
  ['s', 'segundo'],
  ['min', 'minuto'],
  ['h', 'hora'],
  ['°', 'grau'],
]
const unitOf = (w) => unitNames.findIndex((m) => m.includes(w) || m.includes(w.replace(/s$/, '')))
// "R$ 108", "30 cm²", "12 livros", "20%", "2 248" e "1 1/2" também são respostas certas.
function plain(x) {
  const q = D.q.toLowerCase(),
    text = String(x)
      .trim()
      .replace(/\s+/g, ' ')
      .replaceAll('−', '-')
      .replace(/^R\$ ?/i, '')
      .replace(/(\d) (?=\d{3}(?!\d))/g, '$1'),
    mixed = text.match(/^(\d+) (\d+) ?\/ ?(\d+)$/),
    [, value, tail] = text.match(/^(-?\d[\d.,/ ]*?) ?([^\d.,/ ][^\d ]*)$/) || []
  if (mixed) return mixed[1] * mixed[3] + +mixed[2] + '/' + mixed[3]
  if (!tail) return text
  if (tail === '%') {
    if (/chance|probabilidade/.test(q)) return String(+(number(value) / 100).toFixed(12))
    return /qual[^?]*(percentual|porcentagem)/.test(q) ? value : text
  }
  const power = { '²': 2, '³': 3 }[tail.at(-1)] || 1,
    named = unitOf(tail.toLowerCase().replace(/[²³]$/, '')),
    words = q.match(/[a-zà-ú°]+/g).reverse(),
    asked = unitOf(words.find((w) => unitOf(w) >= 0) ?? ''),
    wanted = q.split(/(?<=[.!]) /).at(-1),
    size = /volume|cúbic|m³/.test(wanted)
      ? 3
      : /área|superfície|m²|metros? quadrad/.test(wanted)
        ? 2
        : 1
  if (named >= 0) return named === asked && power === size ? value : text
  return tail.length > 2 && q.includes(tail.toLowerCase()) ? value : text
}
function number(x) {
  const s = plain(x).replace(',', '.')
  if (!/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:\s*\/\s*\d+)?$/.test(s)) return NaN
  const [a, b = 1] = s.split('/')
  return +a / +b
}
const onlyNumber = () =>
  /\/ *0+$/.test(plain(ans))
    ? 'Embaixo da fração não pode ficar zero.'
    : 'Escreva só o número, sem R$, % ou unidade. Ex.: 20 ou 3/4.'
// O que ainda falta para conferir, com o nome da coisa.
const missing = () => {
  if (String(ans).trim()) return ''
  get('answer').scrollIntoView({ block: 'nearest' })
  return options.length
    ? 'Escolha uma resposta antes de conferir.'
    : 'Escreva uma resposta antes de conferir.'
}
function verify() {
  if (get('play').inert) return
  if (win) return proceed()
  if (ready) return msg(ready)
  if (openQ()) {
    if (asking()) return verifyAsk()
    const gap = unready(ans)
    if (gap) {
      get('answer').scrollIntoView({ block: 'nearest' })
      return msg(gap)
    }
    if (!review) {
      review = true
      draw()
      get('answer').scrollIntoView({ block: 'nearest' })
      return msg('Compare a sua ideia com o exemplo e marque o que ela já tem.', 1)
    }
    if (unmarked()) return msg(unmarked())
    detail = S.labFeedback = D.e
  } else if (D.kind === 'ordering') {
    if (S.seq?.length !== D.order.length) {
      const n = D.order.length - (S.seq?.length ?? 0)
      return msg(
        n === 1 ? 'Falta colocar 1 passo na ordem.' : 'Falta colocar ' + n + ' passos na ordem.',
      )
    }
    ans = 'Ordem conferida'
  } else if (D.lab) {
    if (missing()) return msg(missing())
  } else if (D.kind !== 'pieces') {
    if (missing()) return msg(missing())

    if (!options.length && !Number.isFinite(number(ans))) return msg(onlyNumber())
  }
  const placement =
    D.kind === 'pieces'
      ? pieces.map((_, j) => S.ar.flatMap((v, i) => (v === j + 1 ? [i] : [])))
      : []
  const answer =
    D.kind === 'ordering'
      ? JSON.stringify(S.seq)
      : D.lab && !openQ()
        ? normalizedAnswer()
        : D.kind === 'numeric'
          ? plain(ans)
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
    // O recado de quem trocou uma conta conhecida vale mais que a dica geral.
    const own = D.lab ? slip() : /^Seu valor ficou/.test(feedback) ? '' : feedback
    return msg(mistake(own))
  }
  if (attempt) activeLabs.add(id)
  const why = openQ() ? 'Sua explicação ficou guardada.' : D.lab ? labTalk().done : feedback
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
  msg(praise(earned) + why, 2)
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
        v +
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
