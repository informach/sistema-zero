// O “Ver exemplo” dos 25 jogos, na ordem do mapa. Quem mostra é o `comum.js`; o desenho é o do jogo.
// `como` é a etapa que empresta o desenho; `dados` troca os números dele; `tela` é o que muda a cada passo.
const contasDoExemplo = (cap, ...linhas) => panel(cap, linhas.map((x) => big(x)).join(''))
const potesDoExemplo = (...potes) =>
  panel(
    'Quanto custam 100 g?',
    potes.map(([nome, preco, escrito]) => readout(nome, escrito) + bar(preco, 2, nome)).join(''),
  )
const parteDoPreco = (porcento, escrito) =>
  panel(
    'O preço antes é 100%',
    bar(porcento, 100, porcento + '%') + big(porcento + '% = ' + escrito),
  )
const exemplos = [
  {
    como: 10,
    q: 'Uma senha tem 3 letras, e cada uma pode ser A, B, C ou D. Quantas senhas têm pelo menos um A?',
    r: '37',
    dados: { vis: { t: 'slots', names: ['1ª letra', '2ª letra', '3ª letra'], max: 5 } },
    passos: [
      {
        fala: 'Conte todas as senhas. São 4 letras em cada lugar: 4 × 4 × 4 = 64.',
        tela: { p0: 4, p1: 4, p2: 4 },
      },
      {
        fala: 'Agora conte as que não têm nenhum A. Sobram 3 letras: 3 × 3 × 3 = 27.',
        tela: { p0: 3, p1: 3, p2: 3 },
      },
      {
        fala: 'Tire uma conta da outra: 64 − 27 = 37 senhas têm pelo menos um A.',
        desenho: () =>
          contasDoExemplo('Tire as que não têm A', 'Todas: 64', 'Sem nenhum A: 27', '64 − 27 = 37'),
      },
    ],
  },
  {
    como: 41,
    q: 'Um robô sai de (0, 0) e vai até (4, 2), andando só para a direita ou para cima. Ele tem que passar por (2, 1). Quantos caminhos há?',
    r: '9',
    dados: {
      vis: {
        t: 'slots',
        names: ['Até (2, 1)', 'De (2, 1) até (4, 2)'],
        max: 10,
        cap: 'Quantos caminhos há em cada trecho?',
      },
    },
    passos: [
      { fala: 'Separe em dois trechos. Até (2, 1) são 3 passos: 2 para a direita e 1 para cima.' },
      {
        fala: 'O passo para cima pode ser o 1º, o 2º ou o 3º. São 3 caminhos nesse trecho.',
        tela: { p0: 3 },
      },
      {
        fala: 'O outro trecho também tem 3. Cada começo combina com cada fim: 3 × 3 = 9 caminhos.',
        tela: { p0: 3, p1: 3 },
        fim: true,
      },
    ],
  },
  {
    como: 62,
    q: 'Um saco tem 5 fichas azuis e 3 brancas. Você tira uma, guarda e tira outra. Qual é a chance de as duas serem azuis?',
    r: '5/14',
    dados: {
      vis: {
        t: 'draws',
        colors: [
          ['Azul', 5],
          ['Branca', 3],
        ],
      },
    },
    passos: [
      { fala: 'Na 1ª tirada, há 5 azuis em 8 fichas. A chance é 5/8.' },
      { fala: 'Saiu azul e ela ficou fora. Agora há 4 azuis em 7 fichas: 4/7.', tela: { k: 0 } },
      {
        fala: 'Multiplique as duas chances: 5/8 vezes 4/7 dá 20/56. Dividindo tudo por 4, fica 5/14.',
        desenho: () => contasDoExemplo('As duas azuis', '5/8 × 4/7 = 20/56', '20/56 = 5/14'),
      },
    ],
  },
  {
    como: 95,
    q: 'Numa fila de 22 pessoas, Debinha é a 15ª contando da esquerda. Dedé é o 17º contando da direita. Quantas pessoas há entre os dois?',
    r: '8',
    dados: { vis: { t: 'queue', n: 22 } },
    passos: [
      {
        fala: 'Conte da esquerda até o 15. Ali está Debinha.',
        tela: { v: 15 },
        desenho: () => scenes.queue({ ...D.vis, who: 'Debinha' }),
      },
      {
        fala: 'Dedé é o 17º pela direita. Pela esquerda, o lugar dele é 22 − 17 + 1 = 6.',
        tela: { v: 17, view: 1 },
        desenho: () => scenes.queue({ ...D.vis, who: 'Dedé' }),
      },
      {
        fala: 'Entre o lugar 6 e o lugar 15 ficam do 7 ao 14: são 8 pessoas.',
        desenho: () =>
          contasDoExemplo('Do lugar 6 ao lugar 15', 'Entre eles: do 7 ao 14', '15 − 6 − 1 = 8'),
      },
    ],
  },
  {
    como: 124,
    q: 'Um saco tem 10 fichas azuis, 6 verdes e 4 rosas. Sem olhar, quantas você tira para ter certeza de ter uma de cada cor?',
    r: '17',
    dados: {
      vis: {
        t: 'bag',
        colors: [
          ['Azul', 10],
          ['Verde', 6],
          ['Rosa', 4],
        ],
        all: 1,
      },
    },
    passos: [
      {
        fala: 'Pense no pior caso: a cor que tem mais fichas sai toda primeiro. São 10 azuis.',
        tela: { got: [10, 0, 0] },
      },
      {
        fala: 'Depois saem as 6 verdes. Já são 10 + 6 = 16 fichas e nenhuma rosa.',
        tela: { got: [10, 6, 0] },
      },
      {
        fala: 'Só sobrou rosa no saco. A próxima com certeza é rosa: 16 + 1 = 17 fichas.',
        tela: { got: [10, 6, 1] },
        fim: true,
      },
    ],
  },
  {
    como: 145,
    q: 'Um número maior que 2 deixa resto 2 por 6 e também por 9. Qual é o menor número assim?',
    r: '20',
    dados: {
      vis: {
        t: 'test',
        cap: 'Os dois restos precisam dar 2',
        l: 'Número',
        min: 3,
        max: 60,
        start: 3,
        leap: 10,
        rows: [
          ['{v}', 'v', 2, 6],
          ['{v}', 'v', 2, 9],
        ],
      },
    },
    passos: [
      {
        fala: 'O 8 deixa resto 2 por 6, mas por 9 sobram 8. Os dois restos precisam dar 2.',
        tela: { v: 8 },
      },
      {
        fala: 'Pense sem o resto. O menor número que divide por 6 e por 9 sem sobra é o 18.',
        tela: { v: 18 },
      },
      {
        fala: 'Ponha o resto de volta: 18 + 2 = 20. Agora sobram 2 nas duas divisões.',
        tela: { v: 20 },
        fim: true,
      },
    ],
  },
  {
    como: 171,
    q: 'Um piso mede 90 cm por 72 cm. Ele será coberto com quadrados iguais, sem cortar nenhum. Qual é o maior lado possível, em centímetros?',
    r: '18',
    dados: {
      vis: {
        t: 'test',
        cap: 'Os dois restos precisam dar 0',
        l: 'Lado',
        min: 1,
        max: 30,
        start: 1,
        rows: [
          ['Resto de 90 ÷ {v}', '90%v', 0],
          ['Resto de 72 ÷ {v}', '72%v', 0],
        ],
      },
    },
    passos: [
      {
        fala: 'O lado precisa dividir 90 e 72 sem sobra. O 5 não serve: no 72 sobram 2.',
        tela: { v: 5 },
      },
      {
        fala: 'O 9 serve. Cabem 10 quadrados de um lado e 8 do outro. O 10 e o 8 ainda dividem por 2.',
        tela: { v: 9 },
      },
      {
        fala: 'Então o lado pode dobrar: 9 × 2 = 18. Cabem 5 e 4, e nada mais divide os dois.',
        tela: { v: 18 },
        fim: true,
      },
    ],
  },
  {
    como: 191,
    q: 'Dois números somam 9. Multiplicados, dão 20. Quanto dá a soma dos quadrados deles?',
    r: '41',
    passos: [
      {
        fala: 'Chame os números de a e b. A soma vezes ela mesma é o quadro inteiro: 9 × 9 = 81.',
        tela: { pa: [] },
      },
      {
        fala: 'Duas partes do quadro são a × b. Cada uma vale 20: juntas, 20 + 20 = 40.',
        tela: { pa: [1, 2] },
      },
      {
        fala: 'Tire essas duas partes: 81 − 40 = 41. Sobram os dois quadrados.',
        tela: { pa: [0, 1, 2, 3] },
        fim: true,
      },
    ],
  },
  {
    como: 212,
    q: 'A sequência 7, 11, 15, 19… aumenta sempre de 4 em 4. Em que lugar está o 67?',
    r: '16',
    dados: { vis: { t: 'seq', vals: [7, 11, 15, 19, 23, 27] } },
    passos: [
      { fala: 'Veja quanto falta do primeiro número até o 67: 67 − 7 = 60.', tela: { v: 1 } },
      { fala: 'Cada passo soma 4. São 60 ÷ 4 = 15 passos.', tela: { v: 4 } },
      {
        fala: 'O 7 já está no lugar 1. Mais 15 passos: 1 + 15 = 16. O 67 está no lugar 16.',
        tela: { v: 6 },
        fim: true,
      },
    ],
  },
  {
    como: 228,
    q: 'Uma bola é chutada para cima. Depois de t segundos, a altura é 40t − 5t², em metros. Depois de quantos segundos ela volta ao chão?',
    r: '8',
    dados: {
      vis: {
        t: 'graph',
        curve: [-5, 40],
        lines: null,
        xs: [0, 8],
        ys: [0, 80],
        mark: 20,
        names: ['tempo', 'Altura'],
      },
    },
    passos: [
      { fala: 'No chão, a altura é 0. Então 40t − 5t² precisa dar 0.' },
      {
        fala: 'As duas partes têm t: t × (40 − 5t) = 0. Ou t é 0, no chute, ou 5t é 40.',
        tela: { v: 4 },
      },
      { fala: '40 ÷ 5 = 8. A bola volta ao chão depois de 8 segundos.', tela: { v: 8 }, fim: true },
    ],
  },
  {
    como: 251,
    q: 'Um pote de 400 g custa R$ 6,00. Um de 900 g custa R$ 12,60. No pote que vale mais a pena, quanto custa 1 quilo, em reais?',
    r: '14',
    passos: [
      {
        fala: 'Compare o preço de 100 g. No pote de 400 g, são 6 ÷ 4 = 1,50. Cada 100 g custam R$ 1,50.',
        desenho: () => potesDoExemplo(['Pote de 400 g', 1.5, 'R$ 1,50']),
      },
      {
        fala: 'No de 900 g, são 12,60 ÷ 9 = 1,40. Cada 100 g custam R$ 1,40: ele vale mais a pena.',
        desenho: () =>
          potesDoExemplo(['Pote de 400 g', 1.5, 'R$ 1,50'], ['Pote de 900 g', 1.4, 'R$ 1,40']),
      },
      {
        fala: '1 quilo tem 10 vezes 100 g. No pote maior, 1 quilo custa 10 × 1,40 = 14 reais.',
        desenho: () =>
          potesDoExemplo(['Pote de 400 g', 1.5, 'R$ 1,50'], ['Pote de 900 g', 1.4, 'R$ 1,40']) +
          big('1 quilo: R$ 14'),
      },
    ],
  },
  {
    como: 281,
    q: 'Um preço caiu 60%. Quantos por cento ele precisa subir para voltar ao valor do começo?',
    r: '150',
    dados: { vis: { t: 'percent', base: 40, max: 200, d: 5, unit: 'R$ ' } },
    passos: [
      {
        fala: 'Comece com um preço de R$ 100. Caiu 60%, então sobram 40%: são R$ 40.',
        tela: { v: 40 },
        desenho: () => scenes.percent({ ...D.vis, base: 100 }),
      },
      {
        fala: 'Agora o preço é R$ 40, e ele é o novo 100%. Faltam 100 − 40 = 60 reais.',
        tela: { v: 100 },
      },
      {
        fala: 'Os 60 são quanto de 40? 60 ÷ 40 = 1,5. O preço precisa subir 150%.',
        tela: { v: 150 },
        fim: true,
      },
    ],
  },
  {
    como: 305,
    q: 'Depois de 40% de desconto, uma blusa custa R$ 84. Quanto custava antes, em reais?',
    r: '140',
    passos: [
      {
        fala: 'Tirou 40%, então sobraram 60%. Os R$ 84 são 60% do preço antes.',
        desenho: () => parteDoPreco(60, 'R$ 84'),
      },
      {
        fala: 'Ache 10%, que é 6 vezes menor: 84 ÷ 6 = 14 reais.',
        desenho: () => parteDoPreco(10, 'R$ 14'),
      },
      {
        fala: 'O preço inteiro tem 10 pedaços de 10%: 10 × 14 = 140. Antes, custava R$ 140.',
        desenho: () => parteDoPreco(100, 'R$ 140'),
      },
    ],
  },
  {
    como: 331,
    q: 'Numa planta de escala 1 : 300, um salão tem 5 cm² de área. Quantos metros quadrados ele tem de verdade?',
    r: '45',
    dados: {
      vis: {
        t: 'poly',
        pts: [
          [1, 1],
          [4, 1],
          [4, 4],
          [1, 4],
        ],
        w: 7,
        h: 5,
        cap: 'Um quadradinho de 1 cm da planta, em metros',
      },
    },
    passos: [
      { fala: 'Cada 1 cm da planta vale 300 cm de verdade. São 3 m.' },
      {
        fala: 'Um quadradinho de 1 cm por 1 cm vira um de 3 m por 3 m: 3 × 3 = 9 m².',
        tela: { v: 1 },
      },
      {
        fala: 'O salão tem 5 quadradinhos: 5 × 9 = 45 metros quadrados.',
        desenho: () =>
          contasDoExemplo('Da planta para o salão', '1 cm² vira 9 m²', '5 × 9 = 45 m²'),
      },
    ],
  },
  {
    como: 345,
    q: 'Oito bombas iguais esvaziam um tanque em 15 horas. Quantas horas dez bombas levam?',
    r: '12',
    dados: {
      vis: {
        t: 'test',
        cap: 'As horas de 10 bombas juntas',
        l: 'Horas',
        max: 20,
        rows: [['10 × {v}', '10*v', 120]],
      },
    },
    passos: [
      { fala: 'Uma bomba sozinha faria o trabalho das 8. Ela levaria 8 × 15 = 120 horas.' },
      {
        fala: 'Agora são 10 bombas para dividir as 120 horas. Em 6 horas, elas fazem 10 × 6 = 60. Falta.',
        tela: { v: 6 },
      },
      {
        fala: '120 ÷ 10 = 12. Mais bombas, menos tempo: dez bombas levam 12 horas.',
        tela: { v: 12 },
        fim: true,
      },
    ],
  },
  {
    como: 356,
    q: '5(x − 2) = 3x + 8. Quanto vale x?',
    r: '9',
    dados: {
      vis: {
        t: 'test',
        cap: 'Procure o x que iguala os dois lados',
        l: 'x',
        max: 15,
        rows: [
          ['5 × ({v} − 2)', '5*v-10'],
          ['3 × {v} + 8', '3*v+8'],
        ],
      },
    },
    passos: [
      { fala: 'O 5 multiplica tudo o que está dentro dos parênteses. Fica 5x − 10.' },
      { fala: 'Tire 3x de cada lado: 2x − 10 = 8. Some 10 de cada lado: 2x = 18.', tela: { v: 5 } },
      {
        fala: 'Divida por 2: 18 ÷ 2 = 9. Com x = 9, os dois lados dão 35.',
        tela: { v: 9 },
        fim: true,
      },
    ],
  },
  {
    como: 393,
    q: 'Helena e Debinha têm 44 anos juntas. Daqui a 3 anos, Helena terá 4 vezes a idade de Debinha. Quantos anos Debinha tem hoje?',
    r: '7',
    dados: {
      vis: {
        t: 'test',
        cap: 'Daqui a 3 anos',
        l: 'Debinha hoje',
        max: 15,
        rows: [
          ['Helena', '47-v'],
          ['4 × a Debinha', '4*v+12'],
        ],
      },
    },
    passos: [
      { fala: 'Daqui a 3 anos, cada uma terá 3 a mais. Juntas, elas terão 44 + 6 = 50 anos.' },
      {
        fala: 'Nesse dia, Helena são 4 partes e Debinha é 1 parte. São 5 partes: 50 ÷ 5 = 10.',
        tela: { v: 4 },
      },
      {
        fala: 'Debinha terá 10 anos daqui a 3 anos. Hoje, ela tem 10 − 3 = 7 anos.',
        tela: { v: 7 },
        fim: true,
      },
    ],
  },
  {
    como: 410,
    q: 'O ponto médio (o do meio) entre (3, −6) e (9, y) tem y igual a 1. Quanto vale o y do segundo ponto?',
    r: '8',
    dados: { vis: { t: 'jump', a: -6, min: -10, max: 12, cap: 'Olhe só o y dos pontos' } },
    passos: [
      { fala: 'Olhe só o y. O primeiro ponto está em −6 e o ponto do meio, em 1.' },
      { fala: 'De −6 até 1 são 7 casas. Essa é a metade do caminho.', tela: { v: 7 } },
      {
        fala: 'A outra metade é igual. Ande mais 7 casas: 1 + 7 = 8. O y é 8.',
        tela: { v: 14 },
        fim: true,
      },
    ],
  },
  {
    como: 433,
    q: 'Um triângulo tem cantos em (2, 1), (10, 1) e (10, 7). Qual é o perímetro, a volta inteira dele?',
    r: '24',
    dados: {
      vis: {
        t: 'poly',
        pts: [
          [2, 1],
          [10, 1],
          [10, 7],
        ],
        w: 12,
        h: 8,
      },
    },
    passos: [
      { fala: 'Conte as casas do lado de baixo. Do 2 até o 10 são 10 − 2 = 8.' },
      { fala: 'O lado da direita sobe do 1 até o 7: são 7 − 1 = 6.', tela: { v: 1 } },
      {
        fala: 'No lado inclinado, 64 + 36 = 100, e a raiz de 100 é 10. A volta é 8 + 6 + 10 = 24.',
        tela: { v: 2 },
      },
    ],
  },
  {
    como: 461,
    q: 'Uma figura tem área 4. Todos os lados dela são multiplicados por 2,5. Qual é a nova área?',
    r: '25',
    dados: {
      vis: {
        t: 'split',
        rows: ['1', '+1', '+0,5'],
        cols: ['1', '+1', '+0,5'],
        show: [
          ['1', '1', '0,5'],
          ['1', '1', '0,5'],
          ['0,5', '0,5', '0,25'],
        ],
      },
    },
    passos: [
      {
        fala: 'Pense num quadradinho de lado 1. Ele vira um quadrado de lado 2,5.',
        tela: { pa: [0] },
      },
      {
        fala: 'A área dele cresce dos dois jeitos, no comprimento e na altura: 2,5 × 2,5 = 6,25.',
        tela: { pa: [0, 1, 2, 3, 4, 5, 6, 7, 8] },
      },
      {
        fala: 'Toda figura cresce assim. A nova área é 4 × 6,25 = 25.',
        tela: { pa: [0, 1, 2, 3, 4, 5, 6, 7, 8] },
        fim: true,
      },
    ],
  },
  {
    como: 478,
    q: 'O corte é paralelo à base do triângulo. De um lado, os pedaços medem 6 e 3. Do outro, o de cima mede 10. Quanto mede o de baixo?',
    r: '5',
    dados: { vis: { t: 'thales', up: 6, down: 3, side: 10, max: 10 } },
    passos: [
      { fala: 'O corte divide os dois lados na mesma razão. De um lado, 6 ÷ 3 = 2.' },
      {
        fala: 'Do outro lado, a conta também precisa dar 2. Com 4, ela dá 2,5. Ainda não.',
        tela: { v: 4 },
      },
      {
        fala: 'O de baixo é a metade do de cima: 10 ÷ 2 = 5. Agora os dois lados dão 2.',
        tela: { v: 5 },
        fim: true,
      },
    ],
  },
  {
    como: 503,
    q: 'Um poste de 8 m tem dois cabos presos no alto. No chão, um está a 6 m do pé do poste e o outro, a 15 m. Quantos metros de cabo há ao todo?',
    r: '27',
    dados: {
      vis: {
        t: 'poly',
        pts: [
          [0, 0],
          [6, 8],
          [21, 0],
        ],
        w: 21,
        h: 9,
        open: true,
        cap: 'Os dois cabos, do chão ao alto do poste',
      },
    },
    passos: [
      { fala: 'No 1º cabo, some os quadrados: 36 + 64 = 100. A raiz de 100 é 10: ele tem 10 m.' },
      {
        fala: 'No 2º cabo: 225 + 64 = 289. A raiz é 17, porque 17 × 17 = 289. Ele tem 17 m.',
        tela: { v: 1 },
      },
      {
        fala: 'Junte os dois cabos: 10 + 17 = 27 metros.',
        desenho: () =>
          contasDoExemplo('Os dois cabos', '1º cabo: 10 m', '2º cabo: 17 m', '10 + 17 = 27 m'),
      },
    ],
  },
  {
    como: 536,
    q: 'Um retângulo mede 20 por 15. Qual é a distância de um canto até a diagonal que não passa por ele?',
    r: '12',
    dados: {
      vis: {
        t: 'test',
        cap: 'A área do triângulo precisa dar 150',
        l: 'Distância',
        max: 15,
        rows: [['25 × {v} ÷ 2', '12.5*v', 150]],
      },
    },
    passos: [
      {
        fala: 'A diagonal corta o retângulo em dois triângulos. 400 + 225 = 625, e a raiz é 25: ela mede 25.',
        desenho: () =>
          panel(
            'A distância é a linha tracejada',
            svg(
              trace('M100 170h200v-150h-200z', 'var(--berry)', 3) +
                trace('M100 170L300 20', pink, 5) +
                trace('M300 170L228 74', blue, 4, 'none', 'stroke-dasharray="8 6"') +
                txt(200, 190, 20) +
                txt(322, 100, 15),
            ),
          ),
      },
      {
        fala: 'O retângulo tem área 20 × 15 = 300. Cada triângulo tem a metade: 150.',
        tela: { v: 6 },
      },
      {
        fala: 'Agora use a diagonal como base. 25 vezes 12, dividido por 2, dá 150. A distância é 12.',
        tela: { v: 12 },
        fim: true,
      },
    ],
  },
  {
    como: 547,
    q: 'Num círculo de raio 12, o arco é a beirada de uma fatia de 150°. Quantas vezes π mede esse arco?',
    r: '10',
    dados: {
      vis: {
        t: 'pie',
        parts: [
          ['Fatia', 150],
          ['Resto', 210],
        ],
        cap: 'A fatia e o resto do círculo',
      },
    },
    passos: [
      {
        fala: 'A volta inteira do círculo mede 2 × raio × π. São 2 × 12 = 24 vezes π.',
        tela: { v: 1 },
      },
      {
        fala: 'A fatia tem 150° dos 360°. Corte a volta em 12 partes de 30°: a fatia fica com 5.',
        tela: { v: 0 },
      },
      {
        fala: 'Cada parte mede 24 ÷ 12 = 2. As 5 partes medem 5 × 2 = 10 vezes π.',
        tela: { v: 0 },
        desenho: () => tool() + big('5 partes de 2π: 10π'),
      },
    ],
  },
  {
    como: 554,
    q: 'Uma lata é um cilindro. O fundo tem 80 cm² e a altura é 15 cm. Quantos litros cabem nela?',
    r: '1,2',
    dados: { vis: { t: 'solid', f: 'cilindro', base: 80, h: 15, labels: ['80 cm²', '15 cm'] } },
    passos: [
      { fala: 'Com 1 cm de altura, cabem 80 cm³: o fundo vezes 1.', tela: { v: 1 } },
      { fala: 'Suba até os 15 cm. A lata guarda 80 vezes 15, que são 1.200 cm³.', tela: { v: 15 } },
      {
        fala: 'Em 1 litro cabem 1.000 cm³. Então 1.200 cm³ são 1,2 litro.',
        desenho: () =>
          contasDoExemplo('De cm³ para litros', '1.000 cm³ = 1 litro', '1.200 cm³ = 1,2 litro'),
      },
    ],
  },
]
