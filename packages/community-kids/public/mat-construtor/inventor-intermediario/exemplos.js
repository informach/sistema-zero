// O “Ver exemplo” dos 25 jogos, na ordem do mapa. Quem mostra é o `comum.js`; o desenho é o do jogo.
// `como` é a etapa que empresta o desenho; `tela` é o que muda nele a cada passo.
const duplasDoExemplo = (marcadas) =>
  panel(
    'Marque cada dupla uma única vez',
    grid(4, 4, (k) => {
      const [linha, coluna] = [Math.floor(k / 4), k % 4]
      const dupla = 'ABCD'[Math.min(linha, coluna)] + 'ABCD'[Math.max(linha, coluna)]
      return linha === coluna
        ? '<b>×</b>'
        : btn('ABCD'[linha] + 'ABCD'[coluna], '', marcadas.includes(dupla))
    }),
    big(`${marcadas.length} duplas`) + 'AB e BA são a mesma dupla.',
  )
const filaDoExemplo = (marcadas, conta = '') =>
  panel(
    'Fila de 13 pessoas',
    grid(8, 2, (k) =>
      k < 13
        ? btn(k === 1 ? 'A' : k === 10 ? 'B' : k + 1, '', marcadas.includes(k))
        : '<span></span>',
    ),
    big(conta),
  )
const exemplos = [
  {
    como: 15,
    q: 'Há 3 símbolos e 6 molduras. Exatamente um par é proibido e todos os outros são permitidos. Quantos pares podem ser feitos?',
    r: '17',
    passos: [
      {
        fala: 'O símbolo A combina com as 6 molduras. Marque a linha A: são 6 pares.',
        tela: { marked: range(6) },
      },
      {
        fala: 'As outras linhas também têm 6. No total são 3 × 6 = 18 pares.',
        tela: { marked: range(18) },
        fim: true,
      },
      {
        fala: 'Um par é proibido. Tire só ele: 18 − 1 = 17 pares.',
        tela: { marked: range(17) },
        fim: true,
      },
    ],
  },
  {
    como: 20,
    q: 'Um suco leva 2 frutas diferentes, escolhidas entre 4. A ordem não importa. Quantas duplas de frutas existem?',
    r: '6',
    passos: [
      {
        fala: 'Comece pela fruta A. Ela faz dupla com B, com C e com D: 3 duplas.',
        desenho: () => duplasDoExemplo(['AB', 'AC', 'AD']),
      },
      {
        fala: 'Agora a B. A dupla AB já foi contada. Faltam BC e BD: mais 2.',
        desenho: () => duplasDoExemplo(['AB', 'AC', 'AD', 'BC', 'BD']),
      },
      {
        fala: 'Sobrou só CD: mais 1. São 3 + 2 + 1 = 6 duplas.',
        desenho: () => duplasDoExemplo(['AB', 'AC', 'AD', 'BC', 'BD', 'CD']),
      },
    ],
  },
  {
    como: 54,
    q: 'Numa malha sem obstáculos, quantos caminhos usam exatamente 4 passos para a direita e 1 para cima, em qualquer ordem?',
    r: '5',
    passos: [
      {
        fala: 'Siga uma ordem para não se perder. Comece com o ↑ em primeiro lugar.',
        tela: { path: [0, 1, 1, 1, 1], paths: ['↑→→→→'] },
        fim: true,
      },
      {
        fala: 'Leve o ↑ para o segundo lugar, depois para o terceiro. Anote cada caminho.',
        tela: { path: [1, 1, 0, 1, 1], paths: ['↑→→→→', '→↑→→→', '→→↑→→'] },
        fim: true,
      },
      {
        fala: 'O ↑ passou pelos 5 lugares, sem pular nem repetir. São 5 caminhos.',
        tela: {
          path: [1, 1, 1, 1, 0],
          paths: ['↑→→→→', '→↑→→→', '→→↑→→', '→→→↑→', '→→→→↑'],
        },
        fim: true,
      },
    ],
  },
  {
    como: 71,
    q: 'Qual é a menor quantidade de peças que garante pelo menos quatro numa mesma caixa, usando 3 caixas?',
    r: '10',
    passos: [
      {
        fala: 'Espalhe por igual, para o quatro demorar a aparecer. Ponha uma em cada caixa: 3 peças.',
        tela: { u: 3 },
      },
      {
        fala: 'Continue até cada caixa ter 3: são 3 × 3 = 9 peças. Nenhuma caixa tem 4 ainda.',
        tela: { u: 9 },
      },
      {
        fala: 'A próxima peça cai numa caixa que já tem 3. Com 9 + 1 = 10 peças, uma caixa chega a 4.',
        tela: { u: 10 },
      },
    ],
  },
  {
    como: 88,
    q: 'Toda bicicleta tem rodas. O brinquedo de Dedé tem rodas. Isso garante que ele é uma bicicleta?',
    r: 'Não',
    passos: [
      {
        fala: 'A frase diz que toda bicicleta tem rodas. Ela não diz que só bicicleta tem.',
        desenho: () => panel('Quem tem rodas?', flex(btn('Bicicleta', '', true))),
      },
      {
        fala: 'Procure outro brinquedo com rodas. O skate tem rodas e não é bicicleta.',
        desenho: () =>
          panel('Quem tem rodas?', flex(btn('Bicicleta', '', true) + btn('Skate', '', true))),
      },
      {
        fala: 'Não garante. O brinquedo de Dedé pode ser um skate, e a frase continua certa.',
        desenho: () =>
          panel(
            'Quem tem rodas?',
            flex(btn('Bicicleta', '', true) + btn('Skate', '', true)),
            big('Tem rodas → bicicleta ou skate'),
          ),
      },
    ],
  },
  {
    como: 97,
    q: 'Em uma barra de 15 quadrinhos, um terço foi pintado. Em outra de 16 quadrinhos, metade foi pintada. Quantos quadrinhos a segunda tem a mais pintados?',
    r: '3',
    passos: [
      {
        fala: 'Um terço é uma de 3 partes iguais: 15 ÷ 3 = 5 quadrinhos pintados.',
        tela: { pa: range(5) },
        desenho: () => panel('Barra de 15', strip(15, 'pa'), big('5 pintados')),
      },
      {
        fala: 'Metade é uma de 2 partes iguais: 16 ÷ 2 = 8 quadrinhos pintados.',
        tela: { pa: range(5), pb: range(8) },
        desenho: () =>
          panel('Barra de 15', strip(15, 'pa'), big('5 pintados')) +
          panel('Barra de 16', strip(16, 'pb'), big('8 pintados')),
      },
      {
        fala: 'Compare só o que foi pintado: 8 − 5 = 3. A segunda tem 3 a mais.',
        tela: { pa: range(5), pb: range(8) },
        desenho: () =>
          panel('Barra de 15', strip(15, 'pa'), big('5 pintados')) +
          panel('Barra de 16', strip(16, 'pb'), big('8 pintados')) +
          big('8 − 5 = 3'),
      },
    ],
  },
  {
    como: 138,
    q: 'Uma coleção tem 18 peças. Usa-se metade dela e depois um terço do que restou. Quantas peças sobram?',
    r: '6',
    passos: [
      { fala: 'A coleção tem 18 peças. A metade é tirada das 18.', tela: { u: 0 } },
      {
        fala: 'Metade de 18: 18 ÷ 2 = 9. Restam 9 peças. O terço é tirado só dessas 9.',
        tela: { u: 1 },
      },
      {
        fala: 'Um terço de 9: 9 ÷ 3 = 3. Tire essas 3: 9 − 3 = 6. Sobram 6 peças.',
        tela: { u: 2 },
      },
    ],
  },
  {
    como: 149,
    q: 'Um mapa tem escala 1:3000. Um segmento de 4 cm representa quantos metros?',
    r: '120',
    passos: [
      {
        fala: 'Escala 1:3000 quer dizer: 1 cm no mapa vale 3000 cm de verdade.',
        tela: { cm: 3000 },
      },
      {
        fala: 'O segmento, que é um pedaço de reta, tem 4 cm: 4 × 3000 = 12000 cm de verdade.',
        tela: { cm: 3000 },
        fim: true,
      },
      {
        fala: 'Cada 100 cm formam 1 metro: 12000 ÷ 100 = 120. São 120 metros.',
        tela: { cm: 12000 },
        fim: true,
      },
    ],
  },
  {
    como: 160,
    q: 'Após desconto de 20%, um livro custa R$ 36. Qual era seu preço, em reais?',
    r: '45',
    passos: [
      {
        fala: 'Teste com R$ 100. O desconto tira 20, e ficam 80. Então R$ 36 são 80% do preço.',
        tela: { base: 100, touched: true },
      },
      {
        fala: 'Em 80% cabem 8 partes de 10%. Cada parte vale 36 ÷ 8 = 4,5 reais.',
        tela: { base: 100, touched: true },
        desenho: () => tool() + big('10% → R$ 4,50'),
      },
      {
        fala: 'O preço todo tem 10 partes: 10 × 4,5 = 45. Confira: 45 − 9 = 36.',
        tela: { base: 45, touched: true },
      },
    ],
  },
  {
    como: 177,
    q: 'Uma quantidade de 300 aumenta 10% e depois diminui 20% do novo valor. Qual é o resultado?',
    r: '264',
    passos: [
      { fala: 'Ache 10% de 300: 300 ÷ 10 = 30.', tela: { f: -20 } },
      {
        fala: 'Some o aumento: 300 + 30 = 330. A próxima mudança usa 330, e não 300.',
        tela: { f: -20 },
        desenho: () =>
          panel(
            'A 2ª mudança é sobre o valor novo',
            readout('Início', 300) + bar(300, 330) + readout('+10%', 330) + bar(330, 330),
          ),
      },
      {
        fala: '20% é um quinto: 330 ÷ 5 = 66. Tire do 330: 330 − 66 = 264.',
        tela: { f: -20 },
        fim: true,
      },
    ],
  },
  {
    como: 189,
    q: 'Estrela, círculo e quadrado se repetem nessa ordem. Que símbolo fica na posição 22?',
    r: 'Estrela',
    passos: [
      {
        fala: 'O bloco tem 3 símbolos. Nas posições 3, 6, 9 e 12, o bloco termina com quadrado.',
        tela: { pos: 3 },
      },
      {
        fala: 'Vá de 3 em 3 até perto de 22: 3 × 7 = 21. A posição 21 também termina um bloco.',
        tela: { pos: 21 },
      },
      {
        fala: 'A posição 22 vem logo depois e começa outro bloco. O símbolo é Estrela.',
        tela: { pos: 22 },
      },
    ],
  },
  {
    como: 205,
    q: 'Uma máquina dobra e depois soma 7. Sua saída foi 25. Qual era a entrada?',
    r: '9',
    passos: [
      {
        fala: 'Volte pelo caminho, do fim para o começo. A última conta foi somar 7.',
        desenho: () => panel('Entrada → dobro → soma', big('? → ? → 25')),
      },
      {
        fala: 'Desfaça a soma: 25 − 7 = 18. Esse era o número depois de dobrar.',
        desenho: () => panel('Entrada → dobro → soma', big('? → 18 → 25')),
      },
      {
        fala: 'Desfaça o dobro: 18 ÷ 2 = 9. A entrada era 9. Confira: 2 × 9 + 7 = 25.',
        tela: { v: 9 },
      },
    ],
  },
  {
    como: 219,
    q: 'Um número deixa resto 4 na divisão por 6. Você soma 5 a ele. Que resto ele deixa agora na divisão por 6?',
    r: '3',
    passos: [
      {
        fala: 'Os grupos completos de 6 continuam completos. Olhe só o que sobrou: 4 peças.',
        desenho: () => panel('Fora dos grupos de 6', flex(dots(4)), big('4 peças')),
      },
      {
        fala: 'Chegam mais 5 peças: 4 + 5 = 9 fora dos grupos.',
        desenho: () => panel('Fora dos grupos de 6', flex(dots(4) + dots(5, 1)), big('9 peças')),
      },
      {
        fala: 'Com 9 dá para fechar mais um grupo de 6: 9 − 6 = 3. O resto agora é 3.',
        desenho: () =>
          panel('Mais um grupo de 6', flex(dots(4) + dots(2, 1))) +
          panel('Fora dos grupos de 6', flex(dots(3, 1)), big('3 peças')),
      },
    ],
  },
  {
    como: 239,
    q: 'Quatro peças iguais mais 3 unidades equilibram uma peça mais 15 unidades. Quanto vale cada peça?',
    r: '4',
    dados: {
      fig: {
        t: 'balanca',
        cap: 'Depois de tirar uma peça de cada prato',
        m: 3,
        z: 3,
        alvo: 15,
        esq: '3 peças + 3',
        reta: true,
      },
    },
    passos: [
      {
        fala: 'Tire uma peça de cada prato. O equilíbrio não muda: ficam 3 peças + 3 e, do outro lado, 15.',
        tela: { fv: 0 },
      },
      {
        fala: 'Tire 3 unidades de cada lado: 15 − 3 = 12. Agora 3 peças valem 12.',
        tela: { fv: 0 },
        desenho: () =>
          figuras.balanca({
            cap: 'Depois de tirar 3 unidades',
            m: 3,
            alvo: 12,
            esq: '3 peças',
            reta: true,
          }),
      },
      {
        fala: 'Reparta entre as 3 peças: 12 ÷ 3 = 4. Cada peça vale 4, e a balança fica reta.',
        tela: { fv: 4 },
        desenho: () =>
          figuras.balanca({
            cap: 'Cada peça vale 4',
            m: 3,
            alvo: 12,
            esq: '3 peças',
            nome: 'Peça',
          }),
      },
    ],
  },
  {
    como: 264,
    q: 'Numa fila de 13 pessoas, A está na posição 2 da esquerda e B na posição 3 da direita. Quantas pessoas há entre elas?',
    r: '8',
    passos: [
      {
        fala: 'Conte da esquerda até A, com A na conta: 2 pessoas.',
        desenho: () => filaDoExemplo([0, 1], 'Até A · 2'),
      },
      {
        fala: 'Conte da direita até B, com B na conta: 3 pessoas.',
        desenho: () => filaDoExemplo([0, 1, 10, 11, 12], 'Até A · 2 e até B · 3'),
      },
      {
        fala: 'Tire as duas pontas da fila: 13 − 2 − 3 = 8. Há 8 pessoas entre A e B.',
        desenho: () => filaDoExemplo([2, 3, 4, 5, 6, 7, 8, 9], 'Entre A e B · 8'),
      },
    ],
  },
  {
    como: 285,
    q: 'Dois quadrados de lado 3 cm são unidos por um lado inteiro. Quantos centímetros tem a volta da figura?',
    r: '18',
    dados: {
      fig: {
        t: 'figura',
        cap: 'Dois quadrados de lado 3 cm',
        lados: [8, 5],
        pol: [
          [
            [
              [1, 1],
              [4, 1],
              [4, 4],
              [1, 4],
            ],
            'var(--edge)',
          ],
          [
            [
              [4, 1],
              [7, 1],
              [7, 4],
              [4, 4],
            ],
            '#ffe39a',
          ],
        ],
        cotas: [[2.5, 0.5, '3 cm']],
        outra: { cap: 'O lado colado ficou por dentro', riscos: [[4, 1, 4, 4]] },
        botao: ['Mostrar o lado colado', 'Voltar'],
      },
    },
    passos: [
      { fala: 'Cada quadrado, sozinho, tem 4 lados de 3 cm: 4 × 3 = 12 cm de volta.', tela: {} },
      {
        fala: 'Os dois somam 12 + 12 = 24 cm. Mas o lado tracejado ficou por dentro da figura.',
        tela: { fo: true },
      },
      {
        fala: 'Tire o lado colado dos dois quadrados: 24 − 3 − 3 = 18. A volta tem 18 cm.',
        tela: { fo: true },
        desenho: () => tool() + big('24 − 3 − 3 = 18'),
      },
    ],
  },
  {
    como: 312,
    q: 'De uma placa de 9 por 6 quadradinhos foi cortado um pedaço de 4 por 2. Quantos quadradinhos sobraram?',
    r: '46',
    passos: [
      {
        fala: 'Comece pela placa inteira: 9 × 6 = 54 quadradinhos.',
        tela: { touched: true },
      },
      {
        fala: 'Agora o pedaço cortado: 4 × 2 = 8 quadradinhos.',
        tela: { cx: 4, cy: 2, touched: true },
      },
      {
        fala: 'Tire o pedaço da placa: 54 − 8 = 46. Sobraram 46 quadradinhos.',
        tela: { cx: 4, cy: 2, touched: true },
        desenho: () => tool() + big('54 − 8 = 46'),
      },
    ],
  },
  {
    como: 332,
    q: 'Um ponto tem x = 5. O espelho é a linha em pé que passa em x = 2. Qual é o x do reflexo?',
    r: '−1',
    passos: [
      {
        fala: 'Veja a distância do ponto até o espelho: 5 − 2 = 3 casas.',
        tela: { v: 5 },
      },
      {
        fala: 'O reflexo fica do outro lado do espelho, também a 3 casas.',
        tela: { v: 5, flip: true },
      },
      {
        fala: 'Saia do espelho e ande 3 casas para a esquerda: 2 − 3 = −1. O reflexo tem x = −1.',
        tela: { v: 5, flip: true },
        desenho: () => tool() + big('2 − 3 = −1'),
      },
    ],
  },
  {
    como: 356,
    q: 'Uma figura tem 10 lados. Quanto dá a soma de todos os ângulos de dentro dela, em graus?',
    r: '1440',
    passos: [
      {
        fala: 'Escolha um canto e trace linhas até os cantos que não são vizinhos dele.',
        tela: { u: 1 },
      },
      { fala: 'Dá para traçar 7 linhas. Elas repartem a figura em 8 triângulos.', tela: { u: 7 } },
      {
        fala: 'Os ângulos de cada triângulo somam 180 graus: 8 × 180 = 1440. A soma é 1440 graus.',
        tela: { u: 7 },
        desenho: () => tool() + big('8 × 180 = 1440'),
      },
    ],
  },
  {
    como: 364,
    q: 'Helena anda 14 km de bicicleta em 1 hora, sempre no mesmo ritmo. Quantos quilômetros ela anda em 3 horas e meia?',
    r: '49',
    dados: {
      fig: {
        t: 'razao',
        cap: 'Horas e quilômetros',
        nomes: ['Horas', 'Distância'],
        a: 1,
        b: 14,
        ks: [1, 3, 0.5, 3.5],
        alvo: 3.5,
        unid: [' h', ' km'],
      },
    },
    passos: [
      { fala: 'Em 1 hora são 14 km. Em 3 horas são 3 × 14 = 42 km.', tela: { fu: 2 } },
      { fala: 'Meia hora é metade de 1 hora: 14 ÷ 2 = 7 km.', tela: { fu: 3 } },
      {
        fala: 'Junte as 3 horas com a meia hora: 42 + 7 = 49. Ela anda 49 km.',
        tela: { fu: 4 },
        fim: true,
      },
    ],
  },
  {
    como: 385,
    q: 'Uma sacola tem 3 fichas azuis e 4 amarelas. Tiramos duas, sem devolver a primeira. Qual é a chance de as duas serem azuis? Responda com uma fração.',
    r: '1/7',
    passos: [
      {
        fala: 'Na primeira vez, 3 das 7 fichas são azuis. A chance é 3/7.',
        tela: { u: 0 },
      },
      {
        fala: 'Uma azul saiu e não voltou. Agora 2 das 6 fichas são azuis: 2/6.',
        tela: { u: 1 },
      },
      {
        fala: 'Multiplique as duas: 3/7 × 2/6 = 6/42. Divida em cima e embaixo por 6: fica 1/7.',
        tela: { u: 1 },
        desenho: () => tool() + big('3/7 × 2/6 = 6/42 = 1/7'),
      },
    ],
  },
  {
    como: 408,
    q: 'Em 3 partidas, um time fez 1, 6 e 5 pontos. Se fizesse sempre o mesmo tanto e somasse igual, quantos pontos faria em cada partida?',
    r: '4',
    passos: [
      { fala: 'Junte tudo o que o time fez: 1 + 6 + 5 = 12 pontos.', tela: { towers: [1, 6, 5] } },
      {
        fala: 'Reparta entre as 3 partidas: 12 ÷ 3 = 4. Tire das torres altas o que passa de 4.',
        tela: { towers: [1, 4, 4], hand: 3 },
      },
      {
        fala: 'Ponha os 3 blocos na torre baixa. Todas ficam com 4 pontos. Essa é a média.',
        tela: { towers: [4, 4, 4], hand: 0 },
      },
    ],
  },
  {
    como: 412,
    q: 'Quanto é 3002 − 1458?',
    r: '1544',
    passos: [
      {
        fala: 'Não dá para tirar 8 de 2, e as casas do meio têm zero. Abra 1 milhar em 10 centenas.',
        tela: { have: [2, 10, 0, 2] },
      },
      {
        fala: 'Abra uma centena e depois uma dezena. Agora há 9 centenas, 9 dezenas e 12 unidades.',
        tela: { have: [2, 9, 9, 12] },
      },
      {
        fala: 'Tire em cada casa: 12 − 8 = 4; 9 − 5 = 4; 9 − 4 = 5; 2 − 1 = 1. O resultado é 1544.',
        tela: { have: [1, 5, 4, 4], took: [1, 4, 5, 8] },
      },
    ],
  },
  {
    como: 428,
    dados: { fig: { t: 'camadas', cap: 'Cada cubo leva 1 litro', lados: [4, 3, 2] } },
    q: 'Uma caixa mede 4 dm por 3 dm por 2 dm por dentro. Cada decímetro cúbico leva 1 litro. Quantos litros de água cabem?',
    r: '24',
    passos: [
      {
        fala: 'Comece pela camada de baixo: 4 × 3 = 12 cubos. São 12 litros.',
        tela: { fm: range(12) },
      },
      {
        fala: 'A caixa tem 2 de altura. Então cabem 2 camadas iguais a essa.',
        tela: { fm: range(24) },
      },
      {
        fala: 'Junte as duas camadas: 12 × 2 = 24. Cabem 24 litros.',
        tela: { fm: range(24) },
        desenho: () => tool() + big('4 × 3 × 2 = 24'),
      },
    ],
  },
  {
    como: 433,
    q: 'Uma caixa mede 3 por 2 por 3 cubinhos. Uma peça de 5 e uma de 7 já estão dentro. Quantos cubinhos faltam para encher a caixa?',
    r: '6',
    passos: [
      {
        fala: 'Conte os lugares da caixa: 3 × 2 × 3 = 18 cubinhos.',
        desenho: () => panel('Caixa · 18 lugares', blocks(3, 2, 3)),
      },
      {
        fala: 'As duas peças juntas ocupam 5 + 7 = 12 lugares.',
        desenho: () =>
          panel(
            'Peças · 5 e 7 cubinhos',
            blocks(
              3,
              2,
              3,
              range(18).map((k) => (k < 5 ? 1 : k < 12 ? 2 : 0)),
            ),
          ),
      },
      {
        fala: 'Tire do total: 18 − 12 = 6. Faltam 6 cubinhos, e não sobra buraco.',
        desenho: () =>
          panel(
            'Mais 6 cubinhos',
            blocks(
              3,
              2,
              3,
              range(18).map((k) => (k < 5 ? 1 : k < 12 ? 2 : 3)),
            ),
          ),
      },
    ],
  },
]
