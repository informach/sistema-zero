const data = [
    {
      i: 0,
      j: 0,
      kind: 'choice',
      t: '0',
      q: 'Uma fita de 24 cm foi dividida em 6 partes iguais. Quantos centímetros mede cada parte?',
      o: ['4', '6', '18'],
      hint: 'Aplicando a esta questão: As seis partes precisam recompor os 24 cm.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 0,
      j: 1,
      kind: 'choice',
      t: '0',
      q: 'Você coloriu 3 de 8 faixas iguais. Quantas faixas ainda faltam para completar o inteiro?',
      o: ['8', '3', '5'],
      hint: 'Aplicando a esta questão: Conte também as faixas que não foram pintadas.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 0,
      j: 2,
      kind: 'choice',
      t: '0',
      q: 'Uma coleção tem 20 pedras. Um quarto delas é azul. Quantas pedras são azuis?',
      o: ['4', '16', '5'],
      hint: 'Aplicando a esta questão: Um quarto é um de quatro grupos iguais.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 0,
      j: 3,
      kind: 'choice',
      t: '0',
      q: 'Dois terços de uma trilha de 18 km já foram percorridos. Quantos quilômetros foram percorridos?',
      o: ['16', '12', '6'],
      hint: 'Aplicando a esta questão: Ache um terço antes de achar dois.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 0,
      j: 4,
      kind: 'choice',
      t: '0',
      q: 'Um copo comporta 300 mL. Ele contém metade da capacidade. Quantos mL faltam para enchê-lo?',
      o: ['300', '150', '100'],
      hint: 'Aplicando a esta questão: As duas metades têm o mesmo tamanho.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 0,
      j: 5,
      kind: 'choice',
      t: '0',
      q: 'Quatro pedaços iguais de uma corda medem, juntos, 28 m. Quantos metros medem três desses pedaços?',
      o: ['7', '21', '24'],
      hint: 'Aplicando a esta questão: Descubra primeiro a medida de um pedaço.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 21,
      j: 0,
      kind: 'numeric',
      t: 'fracoes',
      q: 'Uma fita de 24 cm é repartida em seis partes iguais. Quanto mede cada parte?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 22,
      j: 0,
      kind: 'numeric',
      t: 'fracoes',
      q: 'Uma fita de 30 cm é repartida em seis partes iguais. Quanto mede cada parte?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 23,
      j: 0,
      kind: 'numeric',
      t: 'fracoes',
      q: 'Uma fita de 36 cm é repartida em seis partes iguais. Quanto mede cada parte?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 24,
      j: 0,
      kind: 'numeric',
      t: 'fracoes',
      q: 'Uma fita de 12 cm é repartida em seis partes iguais. Quanto mede cada parte?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 1,
      j: 0,
      kind: 'numeric',
      t: '1',
      q: 'Dos 42 livros do carrinho, 2/7 são de poesia. Quantos são de poesia?',
      o: [],
      hint: 'Divida pelo denominador e multiplique pelo numerador.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 1,
      j: 1,
      kind: 'numeric',
      t: '1',
      q: 'Uma jarra estava cheia. Depois de servir 3/10 de sua capacidade, que fração da capacidade continua ocupada?',
      o: [],
      hint: 'Subtraia a parte usada de uma unidade.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 1,
      j: 2,
      kind: 'numeric',
      t: '1',
      q: 'Em um painel, 7/9 da área está pintada. Se o painel for dividido em 27 partes iguais, quantas estarão pintadas?',
      o: [],
      hint: 'Compare os denominadores antes de mudar o numerador.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 2,
      j: 0,
      kind: 'numeric',
      t: '2',
      q: 'Uma equipe examinou 5/8 de 64 sementes. Quantas sementes examinou?',
      o: [],
      hint: 'Divida pelo denominador e multiplique pelo numerador.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 2,
      j: 1,
      kind: 'numeric',
      t: '2',
      q: 'Uma bateria estava completamente carregada e perdeu 5/12 da carga completa. Que fração da carga completa restou?',
      o: [],
      hint: 'Subtraia a parte usada de uma unidade.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 2,
      j: 2,
      kind: 'numeric',
      t: '2',
      q: 'Uma receita usa 6/15 de litro. Ao simplificar para uma fração com denominador 5, qual será o numerador?',
      o: [],
      hint: 'Compare os denominadores antes de mudar o numerador.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 7,
      j: 0,
      kind: 'lab',
      t: '7',
      q: 'Pinte a parte que já foi usada. Que fração do inteiro ainda está sem pintar? Confira que a parte usada e a parte que falta somam um inteiro.',
      o: [],
      hint: null,
      lab: {
        first: { whole: 1, pieces: [1, 1, 2, 4], painted: [false, false, false, false] },
        second: { whole: 1, pieces: [1, 1, 1, 1], painted: [true, true, false, false] },
        quantity: 24,
        representation: 'faixa',
      },
      label: 'Fração que falta para completar',
      transfer: false,
    },
    {
      i: 7,
      j: 0,
      kind: 'lab',
      t: '7',
      q: 'Pinte a parte que já foi usada. Que fração do inteiro ainda está sem pintar? Confira que a parte usada e a parte que falta somam um inteiro.',
      o: [],
      hint: null,
      lab: {
        first: {
          whole: 1,
          pieces: [1, 1, 1, 1, 2, 2],
          painted: [false, false, false, false, false, false],
        },
        second: { whole: 1, pieces: [1, 1, 1, 1], painted: [true, true, false, false] },
        quantity: 36,
        representation: 'faixa',
      },
      label: 'Fração que falta para completar',
      transfer: true,
    },
    {
      i: 8,
      j: 0,
      kind: 'lab',
      t: '8',
      q: 'Faça duas divisões diferentes e pinte metade de cada inteiro. Confira pela medida: 1/2 e 2/4 podem cobrir a mesma parte mesmo com números diferentes. Escreva a fração pintada na faixa A.',
      o: [],
      hint: null,
      lab: {
        first: { whole: 1, pieces: [1, 1, 2, 4], painted: [false, false, false, false] },
        second: { whole: 1, pieces: [1, 1, 1, 1], painted: [true, true, false, false] },
        quantity: 24,
        representation: 'faixa',
      },
      label: 'Parte pintada do inteiro A',
      transfer: false,
    },
    {
      i: 8,
      j: 0,
      kind: 'lab',
      t: '8',
      q: 'Faça duas divisões diferentes e pinte metade de cada inteiro. Confira pela medida: 1/2 e 2/4 podem cobrir a mesma parte mesmo com números diferentes. Escreva a fração pintada na faixa A.',
      o: [],
      hint: null,
      lab: {
        first: {
          whole: 1,
          pieces: [1, 1, 1, 1, 2, 2],
          painted: [false, false, false, false, false, false],
        },
        second: { whole: 1, pieces: [1, 1, 1, 1], painted: [true, true, false, false] },
        quantity: 36,
        representation: 'faixa',
      },
      label: 'Parte pintada do inteiro A',
      transfer: true,
    },
    {
      i: 9,
      j: 0,
      kind: 'lab',
      t: '9',
      q: 'A faixa A inteira mede 1 m. Pinte metade dela e escreva o comprimento pintado. Você pode usar fração ou decimal. A unidade m já está indicada no campo.',
      o: [],
      hint: null,
      lab: {
        first: { whole: 1, pieces: [1, 1, 2, 4], painted: [false, false, false, false] },
        second: { whole: 1, pieces: [1, 1, 1, 1], painted: [true, true, false, false] },
        quantity: 24,
        representation: 'faixa',
      },
      label: 'Seu valor em m',
      transfer: false,
    },
    {
      i: 9,
      j: 0,
      kind: 'lab',
      t: '9',
      q: 'A faixa A inteira mede 1 m. Pinte metade dela e escreva o comprimento pintado. Você pode usar fração ou decimal. A unidade m já está indicada no campo.',
      o: [],
      hint: null,
      lab: {
        first: {
          whole: 1,
          pieces: [1, 1, 1, 1, 2, 2],
          painted: [false, false, false, false, false, false],
        },
        second: { whole: 1, pieces: [1, 1, 1, 1], painted: [true, true, false, false] },
        quantity: 36,
        representation: 'faixa',
      },
      label: 'Seu valor em m',
      transfer: true,
    },
    {
      i: 150,
      j: 0,
      kind: 'numeric',
      t: 'medidas-unidades',
      q: '4 metros correspondem a quantos centímetros?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 151,
      j: 0,
      kind: 'numeric',
      t: 'medidas-unidades',
      q: '5 metros correspondem a quantos centímetros?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 152,
      j: 0,
      kind: 'numeric',
      t: 'medidas-unidades',
      q: '6 metros correspondem a quantos centímetros?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 153,
      j: 0,
      kind: 'numeric',
      t: 'medidas-unidades',
      q: '2 metros correspondem a quantos centímetros?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 10,
      j: 0,
      kind: 'lab',
      t: '10',
      q: 'A barra inteira vale 100%. Escreva a porcentagem escolhida como fração ou decimal do inteiro. Procure uma fração equivalente mais simples.',
      o: [],
      hint: null,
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
      label: 'Fração ou decimal do inteiro',
      transfer: false,
    },
    {
      i: 10,
      j: 0,
      kind: 'lab',
      t: '10',
      q: 'A barra inteira vale 100%. Escreva a porcentagem escolhida como fração ou decimal do inteiro. Procure uma fração equivalente mais simples.',
      o: [],
      hint: null,
      lab: {
        base: 300,
        percent: 75,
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
      label: 'Fração ou decimal do inteiro',
      transfer: true,
    },
    {
      i: 25,
      j: 0,
      kind: 'numeric',
      t: 'porcentagem',
      q: 'Quanto é 25% de 80?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 26,
      j: 0,
      kind: 'numeric',
      t: 'porcentagem',
      q: 'Quanto é 25% de 100?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 27,
      j: 0,
      kind: 'numeric',
      t: 'porcentagem',
      q: 'Quanto é 25% de 120?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 28,
      j: 0,
      kind: 'numeric',
      t: 'porcentagem',
      q: 'Quanto é 25% de 40?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 29,
      j: 0,
      kind: 'numeric',
      t: 'proporcao',
      q: 'Para cada 4 peças claras há 5 escuras. Se há 8 claras, quantas escuras mantêm a razão?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 30,
      j: 0,
      kind: 'numeric',
      t: 'proporcao',
      q: 'Para cada 5 peças claras há 6 escuras. Se há 10 claras, quantas escuras mantêm a razão?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 31,
      j: 0,
      kind: 'numeric',
      t: 'proporcao',
      q: 'Para cada 6 peças claras há 3 escuras. Se há 12 claras, quantas escuras mantêm a razão?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 32,
      j: 0,
      kind: 'numeric',
      t: 'proporcao',
      q: 'Para cada 2 peças claras há 4 escuras. Se há 4 claras, quantas escuras mantêm a razão?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 142,
      j: 0,
      kind: 'numeric',
      t: 'conjuntos',
      q: 'Um grupo tem 9 participantes; 4 usam somente A e os demais somente B. Quantos usam B?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 143,
      j: 0,
      kind: 'numeric',
      t: 'conjuntos',
      q: 'Um grupo tem 11 participantes; 5 usam somente A e os demais somente B. Quantos usam B?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 144,
      j: 0,
      kind: 'numeric',
      t: 'conjuntos',
      q: 'Um grupo tem 9 participantes; 6 usam somente A e os demais somente B. Quantos usam B?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 145,
      j: 0,
      kind: 'numeric',
      t: 'conjuntos',
      q: 'Um grupo tem 6 participantes; 2 usam somente A e os demais somente B. Quantos usam B?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 146,
      j: 0,
      kind: 'numeric',
      t: 'operacoes',
      q: 'Há 4 caixas com 5 peças em cada. Quantas peças há ao todo?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 147,
      j: 0,
      kind: 'numeric',
      t: 'operacoes',
      q: 'Há 5 caixas com 6 peças em cada. Quantas peças há ao todo?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 148,
      j: 0,
      kind: 'numeric',
      t: 'operacoes',
      q: 'Há 6 caixas com 3 peças em cada. Quantas peças há ao todo?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 149,
      j: 0,
      kind: 'numeric',
      t: 'operacoes',
      q: 'Há 2 caixas com 4 peças em cada. Quantas peças há ao todo?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 81,
      j: 0,
      kind: 'numeric',
      t: 'contagem',
      q: 'Há 4 símbolos e 5 molduras. Cada símbolo pode usar qualquer moldura. Quantos pares diferentes existem?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 82,
      j: 0,
      kind: 'numeric',
      t: 'contagem',
      q: 'Há 5 símbolos e 6 molduras. Cada símbolo pode usar qualquer moldura. Quantos pares diferentes existem?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 83,
      j: 0,
      kind: 'numeric',
      t: 'contagem',
      q: 'Há 6 símbolos e 3 molduras. Cada símbolo pode usar qualquer moldura. Quantos pares diferentes existem?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 84,
      j: 0,
      kind: 'numeric',
      t: 'contagem',
      q: 'Há 2 símbolos e 4 molduras. Cada símbolo pode usar qualquer moldura. Quantos pares diferentes existem?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 122,
      j: 0,
      kind: 'numeric',
      t: 'decimal',
      q: 'Um número tem 4 centenas, 5 dezenas e 2 unidades. Qual é ele?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 123,
      j: 0,
      kind: 'numeric',
      t: 'decimal',
      q: 'Um número tem 5 centenas, 6 dezenas e 2 unidades. Qual é ele?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 124,
      j: 0,
      kind: 'numeric',
      t: 'decimal',
      q: 'Um número tem 6 centenas, 3 dezenas e 2 unidades. Qual é ele?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 125,
      j: 0,
      kind: 'numeric',
      t: 'decimal',
      q: 'Um número tem 2 centenas, 4 dezenas e 2 unidades. Qual é ele?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 158,
      j: 0,
      kind: 'numeric',
      t: 'extremos',
      q: 'Qual é o maior número de três algarismos formado usando 0, 4 e 5 uma única vez?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 159,
      j: 0,
      kind: 'numeric',
      t: 'extremos',
      q: 'Qual é o maior número de três algarismos formado usando 0, 5 e 6 uma única vez?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 160,
      j: 0,
      kind: 'numeric',
      t: 'extremos',
      q: 'Qual é o maior número de três algarismos formado usando 0, 6 e 7 uma única vez?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 161,
      j: 0,
      kind: 'numeric',
      t: 'extremos',
      q: 'Qual é o maior número de três algarismos formado usando 0, 2 e 3 uma única vez?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 98,
      j: 0,
      kind: 'numeric',
      t: 'trocas-posicionais',
      q: 'Calcule 1247+2358, mostrando as trocas entre ordens.',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 99,
      j: 0,
      kind: 'numeric',
      t: 'trocas-posicionais',
      q: 'Calcule 1257+2368, mostrando as trocas entre ordens.',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 100,
      j: 0,
      kind: 'numeric',
      t: 'trocas-posicionais',
      q: 'Calcule 1267+2338, mostrando as trocas entre ordens.',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 101,
      j: 0,
      kind: 'numeric',
      t: 'trocas-posicionais',
      q: 'Calcule 1227+2348, mostrando as trocas entre ordens.',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 102,
      j: 0,
      kind: 'numeric',
      t: 'multiplicar-decompor',
      q: 'Calcule 24×15 decompondo o segundo fator em 10+5.',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 103,
      j: 0,
      kind: 'numeric',
      t: 'multiplicar-decompor',
      q: 'Calcule 25×16 decompondo o segundo fator em 10+6.',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 104,
      j: 0,
      kind: 'numeric',
      t: 'multiplicar-decompor',
      q: 'Calcule 26×13 decompondo o segundo fator em 10+3.',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 105,
      j: 0,
      kind: 'numeric',
      t: 'multiplicar-decompor',
      q: 'Calcule 22×14 decompondo o segundo fator em 10+4.',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 106,
      j: 0,
      kind: 'numeric',
      t: 'divisao-euclidiana',
      q: 'Qual é o quociente inteiro de 1085 dividido por 7?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 107,
      j: 0,
      kind: 'numeric',
      t: 'divisao-euclidiana',
      q: 'Qual é o quociente inteiro de 1106 dividido por 7?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 108,
      j: 0,
      kind: 'numeric',
      t: 'divisao-euclidiana',
      q: 'Qual é o quociente inteiro de 1123 dividido por 7?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 109,
      j: 0,
      kind: 'numeric',
      t: 'divisao-euclidiana',
      q: 'Qual é o quociente inteiro de 1044 dividido por 7?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 45,
      j: 0,
      kind: 'numeric',
      t: 'divisibilidade',
      q: 'Dividindo 21 por 5, qual é o resto?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 46,
      j: 0,
      kind: 'numeric',
      t: 'divisibilidade',
      q: 'Dividindo 31 por 6, qual é o resto?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 47,
      j: 0,
      kind: 'numeric',
      t: 'divisibilidade',
      q: 'Dividindo 19 por 3, qual é o resto?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 48,
      j: 0,
      kind: 'numeric',
      t: 'divisibilidade',
      q: 'Dividindo 9 por 4, qual é o resto?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 53,
      j: 0,
      kind: 'numeric',
      t: 'paridade',
      q: 'Qual é o resto de 13 na divisão por 2?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 54,
      j: 0,
      kind: 'numeric',
      t: 'paridade',
      q: 'Qual é o resto de 15 na divisão por 2?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 55,
      j: 0,
      kind: 'numeric',
      t: 'paridade',
      q: 'Qual é o resto de 17 na divisão por 2?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 56,
      j: 0,
      kind: 'numeric',
      t: 'paridade',
      q: 'Qual é o resto de 9 na divisão por 2?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 18,
      j: 0,
      kind: 'lab',
      t: '18',
      q: 'Distribua os objetos em pares. A quantidade atual n é par ou ímpar? Veja se sobra um objeto sem par.',
      o: [],
      hint: null,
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
      label: 'Sua resposta',
      transfer: false,
    },
    {
      i: 18,
      j: 0,
      kind: 'lab',
      t: '18',
      q: 'Distribua os objetos em pares. A quantidade atual n é par ou ímpar? Veja se sobra um objeto sem par.',
      o: [],
      hint: null,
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
      label: 'Sua resposta',
      transfer: true,
    },
    {
      i: 92,
      j: 0,
      kind: 'justification',
      t: 'invariante',
      q: 'Uma operação retira duas peças de uma coleção. A paridade da quantidade muda?',
      o: [],
      e: 'Não. Subtrair dois conserva o resto na divisão por dois.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 49,
      j: 0,
      kind: 'numeric',
      t: 'mdc',
      q: 'Qual é o máximo divisor comum de 24 e 36?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 50,
      j: 0,
      kind: 'numeric',
      t: 'mdc',
      q: 'Qual é o máximo divisor comum de 30 e 45?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 51,
      j: 0,
      kind: 'numeric',
      t: 'mdc',
      q: 'Qual é o máximo divisor comum de 36 e 54?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 52,
      j: 0,
      kind: 'numeric',
      t: 'mdc',
      q: 'Qual é o máximo divisor comum de 12 e 18?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 57,
      j: 0,
      kind: 'numeric',
      t: 'gavetas',
      q: 'Você distribui 5 peças em 4 caixas. Qual é a menor quantidade que alguma caixa certamente terá, ou mais?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 58,
      j: 0,
      kind: 'numeric',
      t: 'gavetas',
      q: 'Você distribui 6 peças em 5 caixas. Qual é a menor quantidade que alguma caixa certamente terá, ou mais?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 59,
      j: 0,
      kind: 'numeric',
      t: 'gavetas',
      q: 'Você distribui 7 peças em 6 caixas. Qual é a menor quantidade que alguma caixa certamente terá, ou mais?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 60,
      j: 0,
      kind: 'numeric',
      t: 'gavetas',
      q: 'Você distribui 3 peças em 2 caixas. Qual é a menor quantidade que alguma caixa certamente terá, ou mais?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 134,
      j: 0,
      kind: 'numeric',
      t: 'ciclo',
      q: 'A sequência começa em 4 e aumenta sempre de 3 em 3. Qual é o quarto termo?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 135,
      j: 0,
      kind: 'numeric',
      t: 'ciclo',
      q: 'A sequência começa em 5 e aumenta sempre de 3 em 3. Qual é o quarto termo?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 136,
      j: 0,
      kind: 'numeric',
      t: 'ciclo',
      q: 'A sequência começa em 6 e aumenta sempre de 3 em 3. Qual é o quarto termo?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 137,
      j: 0,
      kind: 'numeric',
      t: 'ciclo',
      q: 'A sequência começa em 2 e aumenta sempre de 3 em 3. Qual é o quarto termo?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 154,
      j: 0,
      kind: 'choice',
      t: 'calendario',
      q: 'Hoje é segunda-feira. Que dia da semana será daqui a 30 dias?',
      o: ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira'],
      hint: 'A cada 7 dias, o dia da semana se repete. Quantas semanas inteiras cabem em 30 dias? Quantos dias sobram?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 155,
      j: 0,
      kind: 'choice',
      t: 'calendario',
      q: 'Hoje é segunda-feira. Que dia da semana será daqui a 40 dias?',
      o: ['Segunda-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo'],
      hint: 'A cada 7 dias, o dia da semana se repete. Quantas semanas inteiras cabem em 40 dias? Quantos dias sobram?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 156,
      j: 0,
      kind: 'choice',
      t: 'calendario',
      q: 'Hoje é segunda-feira. Que dia da semana será daqui a 45 dias?',
      o: ['Segunda-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Domingo'],
      hint: 'A cada 7 dias, o dia da semana se repete. Quantas semanas inteiras cabem em 45 dias? Quantos dias sobram?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 157,
      j: 0,
      kind: 'choice',
      t: 'calendario',
      q: 'Hoje é terça-feira. Que dia da semana será daqui a 38 dias?',
      o: ['Terça-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo'],
      hint: 'A cada 7 dias, o dia da semana se repete. Quantas semanas inteiras cabem em 38 dias? Quantos dias sobram?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 65,
      j: 0,
      kind: 'numeric',
      t: 'potencias',
      q: 'Quanto vale 2 elevado a 4?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 66,
      j: 0,
      kind: 'numeric',
      t: 'potencias',
      q: 'Quanto vale 2 elevado a 5?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 67,
      j: 0,
      kind: 'numeric',
      t: 'potencias',
      q: 'Quanto vale 2 elevado a 6?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 68,
      j: 0,
      kind: 'numeric',
      t: 'potencias',
      q: 'Quanto vale 2 elevado a 2?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 4,
      j: 0,
      kind: 'choice',
      t: '4',
      q: 'Uma sequência começa em 4 e aumenta sempre 3. Qual é o quinto termo?',
      o: ['16', '19', '15'],
      hint: 'Aplicando a esta questão: Conte aumentos, não apenas posições.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 4,
      j: 1,
      kind: 'choice',
      t: '4',
      q: 'Uma máquina dobra o número recebido. Que número produz ao receber 13?',
      o: ['26', '15', '169'],
      hint: 'Aplicando a esta questão: Duas cópias da mesma quantidade.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 4,
      j: 2,
      kind: 'choice',
      t: '4',
      q: 'A sequência repete azul, verde, amarelo. Qual cor ocupa a posição 8, começando em 1?',
      o: ['Verde', 'Amarelo', 'Azul'],
      hint: 'Aplicando a esta questão: Separe as oito posições em ciclos de três.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 4,
      j: 3,
      kind: 'choice',
      t: '4',
      q: 'Com palitos, uma fila de quadrados compartilha lados: 1 quadrado usa 4; cada novo acrescenta 3. Quantos palitos usam 5 quadrados?',
      o: ['20', '15', '16'],
      hint: 'Aplicando a esta questão: O primeiro quadrado tem uma regra inicial diferente.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 4,
      j: 4,
      kind: 'choice',
      t: '4',
      q: 'Uma sequência começa em 2 e dobra a cada passo. Qual é o quarto termo?',
      o: ['16', '8', '32'],
      hint: 'Aplicando a esta questão: Escreva cada termo para acompanhar a posição.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 4,
      j: 5,
      kind: 'choice',
      t: '4',
      q: 'Uma máquina soma 5 ao número recebido. Sua saída foi 17. Qual era a entrada?',
      o: ['22', '85', '12'],
      hint: 'Aplicando a esta questão: Qual operação desfaz somar cinco?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 17,
      j: 0,
      kind: 'lab',
      t: '17',
      q: 'Comece com a quantidade indicada e faça sempre a mesma mudança. Qual quantidade aparece na posição escolhida? A primeira posição mostra o começo; para chegar à segunda, faça uma mudança.',
      o: [],
      hint: null,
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
      label: 'Sua resposta',
      transfer: false,
    },
    {
      i: 17,
      j: 0,
      kind: 'lab',
      t: '17',
      q: 'Comece com a quantidade indicada e faça sempre a mesma mudança. Qual quantidade aparece na posição escolhida? A primeira posição mostra o começo; para chegar à segunda, faça uma mudança.',
      o: [],
      hint: null,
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
      label: 'Sua resposta',
      transfer: true,
    },
    {
      i: 126,
      j: 0,
      kind: 'numeric',
      t: 'igualdade',
      q: '4+□=9. Qual é o número escondido?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 127,
      j: 0,
      kind: 'numeric',
      t: 'igualdade',
      q: '5+□=11. Qual é o número escondido?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 128,
      j: 0,
      kind: 'numeric',
      t: 'igualdade',
      q: '6+□=9. Qual é o número escondido?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 129,
      j: 0,
      kind: 'numeric',
      t: 'igualdade',
      q: '2+□=6. Qual é o número escondido?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 61,
      j: 0,
      kind: 'numeric',
      t: 'equacao',
      q: 'Resolva 3x+4=19.',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 62,
      j: 0,
      kind: 'numeric',
      t: 'equacao',
      q: 'Resolva 3x+5=23.',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 63,
      j: 0,
      kind: 'numeric',
      t: 'equacao',
      q: 'Resolva 3x+6=15.',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 64,
      j: 0,
      kind: 'numeric',
      t: 'equacao',
      q: 'Resolva 3x+2=14.',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 114,
      j: 0,
      kind: 'numeric',
      t: 'quadrados-magicos',
      q: 'Neste quadrado mágico, toda linha, toda coluna e toda diagonal soma 15. Na primeira linha já estão 8 e 1. Que número falta?',
      o: [],
      hint: 'Some 8 e 1. Quanto falta para chegar a 15?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 115,
      j: 0,
      kind: 'numeric',
      t: 'quadrados-magicos',
      q: 'Neste quadrado mágico, toda linha, toda coluna e toda diagonal soma 18. Na primeira linha já estão 9 e 2. Que número falta?',
      o: [],
      hint: 'Some 9 e 2. Quanto falta para chegar a 18?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 116,
      j: 0,
      kind: 'numeric',
      t: 'quadrados-magicos',
      q: 'Neste quadrado mágico, toda linha, toda coluna e toda diagonal soma 21. Na primeira linha já estão 10 e 3. Que número falta?',
      o: [],
      hint: 'Some 10 e 3. Quanto falta para chegar a 21?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 117,
      j: 0,
      kind: 'numeric',
      t: 'quadrados-magicos',
      q: 'Neste quadrado mágico, toda linha, toda coluna e toda diagonal soma 24. Na primeira linha já estão 11 e 4. Que número falta?',
      o: [],
      hint: 'Some 11 e 4. Quanto falta para chegar a 24?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 118,
      j: 0,
      kind: 'numeric',
      t: 'algoritmos',
      q: 'Uma máquina dobra a entrada e soma 5. Qual saída produz a entrada 4?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 119,
      j: 0,
      kind: 'numeric',
      t: 'algoritmos',
      q: 'Uma máquina dobra a entrada e soma 6. Qual saída produz a entrada 5?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 120,
      j: 0,
      kind: 'numeric',
      t: 'algoritmos',
      q: 'Uma máquina dobra a entrada e soma 3. Qual saída produz a entrada 6?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 121,
      j: 0,
      kind: 'numeric',
      t: 'algoritmos',
      q: 'Uma máquina dobra a entrada e soma 4. Qual saída produz a entrada 2?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 130,
      j: 0,
      kind: 'numeric',
      t: 'fila',
      q: 'Há 14 pessoas em fila. Uma está em terceiro lugar da esquerda. Quantas estão antes dela?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 131,
      j: 0,
      kind: 'numeric',
      t: 'fila',
      q: 'Há 15 pessoas em fila. Uma está em terceiro lugar da esquerda. Quantas estão antes dela?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 132,
      j: 0,
      kind: 'numeric',
      t: 'fila',
      q: 'Há 16 pessoas em fila. Uma está em terceiro lugar da esquerda. Quantas estão antes dela?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 133,
      j: 0,
      kind: 'numeric',
      t: 'fila',
      q: 'Há 12 pessoas em fila. Uma está em terceiro lugar da esquerda. Quantas estão antes dela?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 93,
      j: 0,
      kind: 'justification',
      t: 'logica',
      q: 'Todos os cartões triangulares são listrados. Um cartão é triangular. O que se pode concluir?',
      o: [],
      e: 'Ele é listrado.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 77,
      j: 0,
      kind: 'numeric',
      t: 'coordenadas',
      q: 'O ponto (4,5) anda três unidades para a direita. Qual fica sendo sua coordenada horizontal?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 78,
      j: 0,
      kind: 'numeric',
      t: 'coordenadas',
      q: 'O ponto (5,6) anda três unidades para a direita. Qual fica sendo sua coordenada horizontal?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 79,
      j: 0,
      kind: 'numeric',
      t: 'coordenadas',
      q: 'O ponto (6,3) anda três unidades para a direita. Qual fica sendo sua coordenada horizontal?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 80,
      j: 0,
      kind: 'numeric',
      t: 'coordenadas',
      q: 'O ponto (2,4) anda três unidades para a direita. Qual fica sendo sua coordenada horizontal?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 13,
      j: 0,
      kind: 'lab',
      t: '13',
      q: 'Desloque a figura horizontal e verticalmente. Observe que os lados não mudam. Qual é a nova coordenada x do ponto marcado?',
      o: [],
      hint: null,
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
      label: 'Nova coordenada x',
      transfer: false,
    },
    {
      i: 13,
      j: 0,
      kind: 'lab',
      t: '13',
      q: 'Desloque a figura horizontal e verticalmente. Observe que os lados não mudam. Qual é a nova coordenada x do ponto marcado?',
      o: [],
      hint: null,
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
      label: 'Nova coordenada x',
      transfer: true,
    },
    {
      i: 85,
      j: 0,
      kind: 'numeric',
      t: 'caminhos',
      q: 'Um trajeto tem 3 passos para a direita e 2 para cima, sem voltas. Quantos passos tem?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 86,
      j: 0,
      kind: 'numeric',
      t: 'caminhos',
      q: 'Um trajeto tem 4 passos para a direita e 2 para cima, sem voltas. Quantos passos tem?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 87,
      j: 0,
      kind: 'numeric',
      t: 'caminhos',
      q: 'Um trajeto tem 2 passos para a direita e 2 para cima, sem voltas. Quantos passos tem?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 15,
      j: 0,
      kind: 'lab',
      t: '15',
      q: 'Comece olhando na direção indicada. Gire à esquerda ou à direita, ou avance. Qual é a direção para a qual você olha no final?',
      o: [],
      hint: null,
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
      label: 'Direção final',
      transfer: false,
    },
    {
      i: 15,
      j: 0,
      kind: 'lab',
      t: '15',
      q: 'Comece olhando na direção indicada. Gire à esquerda ou à direita, ou avance. Qual é a direção para a qual você olha no final?',
      o: [],
      hint: null,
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
      label: 'Direção final',
      transfer: true,
    },
    {
      i: 16,
      j: 0,
      kind: 'lab',
      t: '16',
      q: 'Crie um caminho de A até B. Cada passo tem o comprimento indicado em metros. Qual é a distância total percorrida?',
      o: [],
      hint: null,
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
      label: 'Distância total em m',
      transfer: false,
    },
    {
      i: 16,
      j: 0,
      kind: 'lab',
      t: '16',
      q: 'Crie um caminho de A até B. Cada passo tem o comprimento indicado em metros. Qual é a distância total percorrida?',
      o: [],
      hint: null,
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
      label: 'Distância total em m',
      transfer: true,
    },
    {
      i: 33,
      j: 0,
      kind: 'numeric',
      t: 'perimetro',
      q: 'Um retângulo tem lados 4 cm e 5 cm. Qual é o perímetro?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 34,
      j: 0,
      kind: 'numeric',
      t: 'perimetro',
      q: 'Um retângulo tem lados 5 cm e 6 cm. Qual é o perímetro?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 35,
      j: 0,
      kind: 'numeric',
      t: 'perimetro',
      q: 'Um retângulo tem lados 6 cm e 3 cm. Qual é o perímetro?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 36,
      j: 0,
      kind: 'numeric',
      t: 'perimetro',
      q: 'Um retângulo tem lados 2 cm e 4 cm. Qual é o perímetro?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 37,
      j: 0,
      kind: 'numeric',
      t: 'area',
      q: 'Um retângulo tem 4 linhas e 5 colunas de quadradinhos unitários. Qual é a área?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 38,
      j: 0,
      kind: 'numeric',
      t: 'area',
      q: 'Um retângulo tem 5 linhas e 6 colunas de quadradinhos unitários. Qual é a área?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 39,
      j: 0,
      kind: 'numeric',
      t: 'area',
      q: 'Um retângulo tem 6 linhas e 3 colunas de quadradinhos unitários. Qual é a área?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 40,
      j: 0,
      kind: 'numeric',
      t: 'area',
      q: 'Um retângulo tem 2 linhas e 4 colunas de quadradinhos unitários. Qual é a área?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 3,
      j: 0,
      kind: 'numeric',
      t: '3',
      q: 'Um canteiro retangular tem área 84 m² e largura 7 m. Qual é seu comprimento em m?',
      o: [],
      hint: 'Divida a área pela largura para encontrar o comprimento.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 3,
      j: 1,
      kind: 'numeric',
      t: '3',
      q: 'Uma moldura quadrada usa 148 cm de fita em uma volta. Quanto mede cada lado em cm?',
      o: [],
      hint: 'No quadrado, divida o perímetro pelos quatro lados iguais.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 3,
      j: 2,
      kind: 'numeric',
      t: '3',
      q: 'Dois retângulos de áreas 26 e 35 cm² são unidos sem sobreposição. Qual é a área da união em cm²?',
      o: [],
      hint: 'Some as áreas das partes, pois não há sobreposição.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 11,
      j: 0,
      kind: 'lab',
      t: '11',
      q: 'Cubra a região que você desenhar com quadrados inteiros, sem colocar dois no mesmo lugar. Conte a área da região atual.',
      o: [],
      hint: null,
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
      label: 'Área em quadradinhos',
      transfer: false,
    },
    {
      i: 11,
      j: 0,
      kind: 'lab',
      t: '11',
      q: 'Cubra a região que você desenhar com quadrados inteiros, sem colocar dois no mesmo lugar. Conte a área da região atual.',
      o: [],
      hint: null,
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
      label: 'Área em quadradinhos',
      transfer: true,
    },
    {
      i: 69,
      j: 0,
      kind: 'numeric',
      t: 'angulos',
      q: 'Um triângulo tem ângulos de 34° e 56°. Quanto mede o terceiro?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 70,
      j: 0,
      kind: 'numeric',
      t: 'angulos',
      q: 'Um triângulo tem ângulos de 35° e 55°. Quanto mede o terceiro?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 71,
      j: 0,
      kind: 'numeric',
      t: 'angulos',
      q: 'Um triângulo tem ângulos de 36° e 54°. Quanto mede o terceiro?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 72,
      j: 0,
      kind: 'numeric',
      t: 'angulos',
      q: 'Um triângulo tem ângulos de 32° e 58°. Quanto mede o terceiro?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 110,
      j: 0,
      kind: 'numeric',
      t: 'poligonos',
      q: 'Um polígono convexo tem 7 lados. Em quantos triângulos ele se divide ao traçar todas as diagonais a partir de um vértice?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 111,
      j: 0,
      kind: 'numeric',
      t: 'poligonos',
      q: 'Um polígono convexo tem 8 lados. Em quantos triângulos ele se divide ao traçar todas as diagonais a partir de um vértice?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 112,
      j: 0,
      kind: 'numeric',
      t: 'poligonos',
      q: 'Um polígono convexo tem 9 lados. Em quantos triângulos ele se divide ao traçar todas as diagonais a partir de um vértice?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 113,
      j: 0,
      kind: 'numeric',
      t: 'poligonos',
      q: 'Um polígono convexo tem 5 lados. Em quantos triângulos ele se divide ao traçar todas as diagonais a partir de um vértice?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 73,
      j: 0,
      kind: 'numeric',
      t: 'circulo',
      q: 'Qual é a área dividida por π de um círculo de raio 4?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 74,
      j: 0,
      kind: 'numeric',
      t: 'circulo',
      q: 'Qual é a área dividida por π de um círculo de raio 5?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 75,
      j: 0,
      kind: 'numeric',
      t: 'circulo',
      q: 'Qual é a área dividida por π de um círculo de raio 6?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 76,
      j: 0,
      kind: 'numeric',
      t: 'circulo',
      q: 'Qual é a área dividida por π de um círculo de raio 2?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 6,
      j: 0,
      kind: 'choice',
      t: '6',
      q: 'Um ponto está 3 quadradinhos à esquerda de um eixo vertical. Sua imagem refletida fica a quantos quadradinhos à direita?',
      o: ['3', '0', '6'],
      hint: 'Aplicando a esta questão: A distância ao espelho é preservada.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 6,
      j: 1,
      kind: 'choice',
      t: '6',
      q: 'Um ponto está 3 quadradinhos à esquerda de um eixo vertical e é refletido nesse eixo. O ponto e sua imagem estão separados por quantos quadradinhos?',
      o: ['9', '3', '6'],
      hint: 'Aplicando a esta questão: Some as distâncias dos dois lados do eixo.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 6,
      j: 2,
      kind: 'choice',
      t: '6',
      q: 'Quantos eixos de simetria tem um quadrado?',
      o: ['2', '8', '4'],
      hint: 'Aplicando a esta questão: Considere também dobrar pela diagonal.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 6,
      j: 3,
      kind: 'choice',
      t: '6',
      q: 'Quantos eixos de simetria tem um retângulo de lados 3 e 5?',
      o: ['4', '0', '2'],
      hint: 'Aplicando a esta questão: Teste se as duas metades realmente se sobrepõem.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 6,
      j: 4,
      kind: 'choice',
      t: '6',
      q: 'Uma seta aponta para cima. Após meia-volta, para onde aponta?',
      o: ['Para baixo', 'Para a direita', 'Para cima'],
      hint: 'Aplicando a esta questão: Uma volta inteira retornaria à posição original.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 6,
      j: 5,
      kind: 'choice',
      t: '6',
      q: 'Uma peça ocupa 7 quadradinhos. Quantos ocupa depois de ser refletida, sem deformação?',
      o: ['7', '14', '4'],
      hint: 'Aplicando a esta questão: Espelhar não acrescenta nem retira peças.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 12,
      j: 0,
      kind: 'lab',
      t: '12',
      q: 'Leve a marca para perto e para longe do espelho. O reflexo fica à mesma distância, do outro lado. A quantos passos do espelho fica a marca refletida?',
      o: [],
      hint: null,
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
      label: 'Passos entre o espelho e o reflexo',
      transfer: false,
    },
    {
      i: 12,
      j: 0,
      kind: 'lab',
      t: '12',
      q: 'Leve a marca para perto e para longe do espelho. O reflexo fica à mesma distância, do outro lado. A quantos passos do espelho fica a marca refletida?',
      o: [],
      hint: null,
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
      label: 'Passos entre o espelho e o reflexo',
      transfer: true,
    },
    {
      i: 14,
      j: 0,
      kind: 'lab',
      t: '14',
      q: 'Mova o ponto e escolha o eixo do espelho. Qual é a coordenada que muda de sinal na reflexão? Se o eixo é vertical, responda x; se é horizontal, responda y.',
      o: [],
      hint: null,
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
      label: 'Coordenada refletida que muda de sinal',
      transfer: false,
    },
    {
      i: 14,
      j: 0,
      kind: 'lab',
      t: '14',
      q: 'Mova o ponto e escolha o eixo do espelho. Qual é a coordenada que muda de sinal na reflexão? Se o eixo é vertical, responda x; se é horizontal, responda y.',
      o: [],
      hint: null,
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
      label: 'Coordenada refletida que muda de sinal',
      transfer: true,
    },
    {
      i: 5,
      j: 0,
      kind: 'choice',
      t: '5',
      q: 'Um saco tem 3 fichas verdes e 2 amarelas, iguais ao toque. Qual é a chance de sortear uma verde?',
      o: ['3/5', '3/2', '2/5'],
      hint: 'Aplicando a esta questão: O denominador inclui fichas de todas as cores.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 5,
      j: 1,
      kind: 'choice',
      t: '5',
      q: 'Um dado comum e equilibrado tem faces de 1 a 6. Qual é a chance de sair um número par?',
      o: ['1/3', '2/3', '1/2'],
      hint: 'Aplicando a esta questão: Liste as faces pares.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 5,
      j: 2,
      kind: 'choice',
      t: '5',
      q: 'Um dado comum e equilibrado tem faces numeradas de 1 a 6. Qual é a chance de sair um número maior que 6?',
      o: ['1', '1/6', '0'],
      hint: 'Aplicando a esta questão: Verifique quais faces existem.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 5,
      j: 3,
      kind: 'choice',
      t: '5',
      q: 'Uma caixa só contém bolas azuis. Qual é a chance de uma bola sorteada ser azul?',
      o: ['0', '1/2', '1'],
      hint: 'Aplicando a esta questão: Existe alguma cor alternativa?',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 5,
      j: 4,
      kind: 'choice',
      t: '5',
      q: 'Uma roleta tem 8 setores de mesma área; 2 dão um prêmio. Qual é a chance de não ganhar?',
      o: ['1/4', '1/2', '3/4'],
      hint: 'Aplicando a esta questão: Conte os setores sem prêmio.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 5,
      j: 5,
      kind: 'choice',
      t: '5',
      q: 'Qual saco oferece maior chance de ficha vermelha: A com 2 vermelhas em 4, ou B com 3 vermelhas em 8?',
      o: ['A', 'B', 'Chances iguais'],
      hint: 'Aplicando a esta questão: Mais fichas vermelhas não implica maior proporção.',
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 19,
      j: 0,
      kind: 'lab',
      t: '19',
      q: 'Uma ficha é retirada ao acaso. Todas as fichas físicas têm a mesma chance. Qual é a probabilidade de sair uma ficha R?',
      o: [],
      hint: null,
      lab: {
        red: 2,
        blue: 3,
        replacement: true,
        trials: 0,
        seed: 1837,
        prizeCents: 1000,
        ticketCents: 100,
      },
      label: 'Probabilidade (de 0 a 1)',
      transfer: false,
    },
    {
      i: 19,
      j: 0,
      kind: 'lab',
      t: '19',
      q: 'Uma ficha é retirada ao acaso. Todas as fichas físicas têm a mesma chance. Qual é a probabilidade de sair uma ficha R?',
      o: [],
      hint: null,
      lab: {
        red: 3,
        blue: 2,
        replacement: false,
        trials: 0,
        seed: 2808,
        prizeCents: 1200,
        ticketCents: 150,
      },
      label: 'Probabilidade (de 0 a 1)',
      transfer: true,
    },
    {
      i: 88,
      j: 0,
      kind: 'numeric',
      t: 'probabilidade',
      q: 'Uma urna tem 4 peças A e 5 peças B, todas com igual chance de retirada. Qual é a chance de A, como fração?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 89,
      j: 0,
      kind: 'numeric',
      t: 'probabilidade',
      q: 'Uma urna tem 5 peças A e 6 peças B, todas com igual chance de retirada. Qual é a chance de A, como fração?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 90,
      j: 0,
      kind: 'numeric',
      t: 'probabilidade',
      q: 'Uma urna tem 6 peças A e 3 peças B, todas com igual chance de retirada. Qual é a chance de A, como fração?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 91,
      j: 0,
      kind: 'numeric',
      t: 'probabilidade',
      q: 'Uma urna tem 2 peças A e 4 peças B, todas com igual chance de retirada. Qual é a chance de A, como fração?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 94,
      j: 0,
      kind: 'numeric',
      t: 'dados',
      q: 'Uma tabela tem frequências 4, 5 e 3 em categorias exclusivas. Qual é o total?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 95,
      j: 0,
      kind: 'numeric',
      t: 'dados',
      q: 'Uma tabela tem frequências 5, 6 e 3 em categorias exclusivas. Qual é o total?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 96,
      j: 0,
      kind: 'numeric',
      t: 'dados',
      q: 'Uma tabela tem frequências 6, 3 e 3 em categorias exclusivas. Qual é o total?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 97,
      j: 0,
      kind: 'numeric',
      t: 'dados',
      q: 'Uma tabela tem frequências 2, 4 e 3 em categorias exclusivas. Qual é o total?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 20,
      j: 0,
      kind: 'lab',
      t: '20',
      q: 'Nesta amostra salva, qual é a frequência relativa da soma indicada? Divida ocorrências observadas por rodadas; aqui a pergunta é sobre a amostra, não a probabilidade teórica.',
      o: [],
      hint: null,
      lab: { faces: 6, sum: 7, face: 4, trials: 30, seed: 1879 },
      label: 'Frequência relativa (de 0 a 1)',
      transfer: false,
    },
    {
      i: 20,
      j: 0,
      kind: 'lab',
      t: '20',
      q: 'Nesta amostra salva, qual é a frequência relativa da soma indicada? Divida ocorrências observadas por rodadas; aqui a pergunta é sobre a amostra, não a probabilidade teórica.',
      o: [],
      hint: null,
      lab: { faces: 6, sum: 8, face: 3, trials: 36, seed: 1976 },
      label: 'Frequência relativa (de 0 a 1)',
      transfer: true,
    },
    {
      i: 41,
      j: 0,
      kind: 'numeric',
      t: 'cubos',
      q: 'Um bloco tem 4 cubinhos de comprimento, 2 de largura e 2 de altura, sem vazios. Quantos cubinhos há?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 42,
      j: 0,
      kind: 'numeric',
      t: 'cubos',
      q: 'Um bloco tem 5 cubinhos de comprimento, 2 de largura e 2 de altura, sem vazios. Quantos cubinhos há?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 43,
      j: 0,
      kind: 'numeric',
      t: 'cubos',
      q: 'Um bloco tem 6 cubinhos de comprimento, 2 de largura e 2 de altura, sem vazios. Quantos cubinhos há?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 44,
      j: 0,
      kind: 'numeric',
      t: 'cubos',
      q: 'Um bloco tem 2 cubinhos de comprimento, 2 de largura e 2 de altura, sem vazios. Quantos cubinhos há?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 138,
      j: 0,
      kind: 'numeric',
      t: 'espacial',
      q: 'Um bloco retangular tem dimensões 4, 5 e 2. Qual é seu volume?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 139,
      j: 0,
      kind: 'numeric',
      t: 'espacial',
      q: 'Um bloco retangular tem dimensões 5, 6 e 2. Qual é seu volume?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 140,
      j: 0,
      kind: 'numeric',
      t: 'espacial',
      q: 'Um bloco retangular tem dimensões 6, 3 e 2. Qual é seu volume?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 141,
      j: 0,
      kind: 'numeric',
      t: 'espacial',
      q: 'Um bloco retangular tem dimensões 2, 4 e 2. Qual é seu volume?',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 162,
      j: 0,
      kind: 'numeric',
      t: 'oficina-pecas',
      q: 'Antes de montar, as peças têm, respectivamente, 5, 6, 1 unidades. Quantas unidades há ao todo? Conte todas as camadas.',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 162,
      j: 1,
      kind: 'pieces',
      t: 'oficina-pecas',
      q: 'Cubra o alvo com todas as peças, sem sobreposição e sem espaços vazios.',
      o: [],
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
    {
      i: 162,
      j: 2,
      kind: 'justification',
      t: 'oficina-pecas',
      q: 'Duas construções diferentes podem ter a mesma vista de frente? Mostre um exemplo e diga qual outra informação ajudaria a distingui-las.',
      o: [],
      e: 'Sim. Uma fileira de dois cubos e duas fileiras idênticas colocadas uma atrás da outra têm a mesma vista frontal de altura um. Uma vista superior ou lateral pode revelar a profundidade.',
      hint: null,
      lab: null,
      label: null,
      transfer: false,
    },
  ],
  games = [
    [
      'Fitas e frações',
      [0, 1, 2],
      [3, 4, 5, 6],
      [7, 8, 9],
      'Se a fita dobrar de comprimento e o número de cortes continuar igual, o que muda em cada parte?',
    ],
    [
      'O que falta?',
      [10, 11, 12],
      [13, 14],
      [15, 16, 17],
      'Uma bateria perdeu 1/4 e outra perdeu 2/8. Quando as cargas restantes são iguais?',
    ],
    [
      'Escalas da régua',
      [18, 19, 20],
      [21, 22],
      [23, 24, 25],
      'Como você mostraria meio metro usando centímetros e uma fração de metro?',
    ],
    [
      'Razões e descontos',
      [26, 27, 28],
      [29, 30, 31, 32],
      [33, 34, 35],
      'Um desconto de 25% vale sempre a mesma quantia? Compare duas etiquetas.',
    ],
    [
      'Pares e grupos',
      [36, 37, 38, 39],
      [40, 41, 42, 43],
      [44, 45, 46, 47],
      'Quando faz sentido multiplicar as opções e quando você apenas soma os grupos?',
    ],
    [
      'Casas e trocas',
      [48, 49, 50, 51],
      [52, 53, 54, 55],
      [56, 57, 58, 59],
      'Como uma única troca de posição pode mudar o valor de um algarismo?',
    ],
    [
      'Dividir e decompor',
      [60, 61, 62],
      [63, 64],
      [65, 66, 67],
      'Como a multiplicação permite conferir o quociente e o resto?',
    ],
    [
      'O que sobra?',
      [68, 69, 70, 71],
      [72, 73, 74],
      [75, 76, 77, 78],
      'Tirar dois objetos funciona como tirar quatro para testar a paridade? Por quê?',
    ],
    [
      'Caixas e divisores',
      [79, 80, 81],
      [82, 83],
      [84, 85, 86],
      'Quando é possível fazer grupos iguais sem que sobre uma peça?',
    ],
    [
      'Ciclos e potências',
      [87, 88, 89, 90],
      [91, 92, 93, 94],
      [95, 96, 97, 98],
      'Compare somar dois a cada passo com dobrar. Em que momento as duas previsões se separam?',
    ],
    [
      'Ache a regra',
      [99, 100, 101],
      [102, 103],
      [104, 105, 106],
      'Duas regras podem começar com o mesmo termo? Que teste separaria as duas?',
    ],
    [
      'Balança de valores',
      [107, 108, 109],
      [110, 111],
      [112, 113, 114],
      'Se acrescentar cinco aos dois pratos da balança, o valor escondido muda?',
    ],
    [
      'Máquinas e somas',
      [115, 116, 117],
      [118, 119],
      [120, 121, 122],
      'Como desfazer as duas operações da máquina na ordem certa?',
    ],
    [
      'Pistas e conclusões',
      [123, 124],
      [125],
      [126, 127],
      'Se todo triângulo tem listras, todo cartão listrado precisa ser triangular?',
    ],
    [
      'Pontos no plano',
      [128, 129],
      [130, 131],
      [132, 133],
      'Qual coordenada permanece igual quando você só se desloca na horizontal?',
    ],
    [
      'Rotas e giros',
      [134, 135],
      [136, 137, 138],
      [139, 140],
      'Dois caminhos diferentes podem terminar no mesmo ponto e ter comprimentos diferentes?',
    ],
    [
      'Contorno e área',
      [141, 142, 143, 144],
      [145, 146, 147, 148, 149],
      [150, 151, 152, 153],
      'Desenhe dois retângulos de mesma área. Eles têm o mesmo perímetro?',
    ],
    [
      'Cortes e ângulos',
      [154, 155, 156],
      [157, 158],
      [159, 160, 161],
      'O que acontece com o número de triângulos quando você acrescenta um lado ao polígono?',
    ],
    [
      'Círculos e eixos',
      [162, 163, 164],
      [165, 166, 167, 168],
      [169, 170, 171],
      'Compare os eixos de simetria de um círculo com os de um quadrado.',
    ],
    [
      'Espelhos',
      [172],
      [173, 174],
      [175],
      'Em qual eixo você refletiria uma figura para trocar somente o sinal de y?',
    ],
    [
      'Chance em jogo',
      [176, 177],
      [178, 179],
      [180, 181],
      'Como construir duas roletas com números de setores diferentes e a mesma chance de ganhar?',
    ],
    [
      'Dentro da urna',
      [182, 183],
      [184, 185],
      [186, 187],
      'Dobre as duas quantidades da urna. A chance de cada cor muda?',
    ],
    [
      'Dados e amostras',
      [188, 189],
      [190, 191],
      [192, 193],
      'Se repetir a experiência, a frequência será idêntica? Compare com a chance teórica.',
    ],
    [
      'Camadas de cubos',
      [194, 195, 196],
      [197, 198],
      [199, 200, 201],
      'Dois blocos com a mesma base podem ter volumes diferentes? Mostre como.',
    ],
    [
      'Oficina de peças',
      [202],
      [203],
      [204],
      'Qual informação se perde ao olhar a montagem apenas de frente?',
    ],
  ],
  mapIcons = [
    '\n<svg\n  class="lucide lucide-ruler"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z" />\n  <path d="m14.5 12.5 2-2" />\n  <path d="m11.5 9.5 2-2" />\n  <path d="m8.5 6.5 2-2" />\n  <path d="m17.5 15.5 2-2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-chart-pie"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z" />\n  <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-between-horizontal-start"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="13" height="7" x="8" y="3" rx="1" />\n  <path d="m2 9 3 3-3 3" />\n  <rect width="13" height="7" x="8" y="14" rx="1" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-badge-percent"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76" />\n  <path d="m15 9-6 6" />\n  <path d="M9 9h.01" />\n  <path d="M15 15h.01" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-boxes"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3z" />\n  <path d="m7 16.5-4.74-2.85" />\n  <path d="m7 16.5 5-3" />\n  <path d="M7 16.5v5.17" />\n  <path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5z" />\n  <path d="m17 16.5-5-3" />\n  <path d="m17 16.5 4.74-2.85" />\n  <path d="M17 16.5v5.17" />\n  <path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0z" />\n  <path d="M12 8 7.26 5.15" />\n  <path d="m12 8 4.74-2.85" />\n  <path d="M12 13.5V8" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-calculator"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="16" height="20" x="4" y="2" rx="2" />\n  <line x1="8" x2="16" y1="6" y2="6" />\n  <line x1="16" x2="16" y1="14" y2="18" />\n  <path d="M16 10h.01" />\n  <path d="M12 10h.01" />\n  <path d="M8 10h.01" />\n  <path d="M12 14h.01" />\n  <path d="M8 14h.01" />\n  <path d="M12 18h.01" />\n  <path d="M8 18h.01" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-divide"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <circle cx="12" cy="6" r="1" />\n  <line x1="5" x2="19" y1="12" y2="12" />\n  <circle cx="12" cy="18" r="1" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-binary"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect x="14" y="14" width="4" height="6" rx="2" />\n  <rect x="6" y="4" width="4" height="6" rx="2" />\n  <path d="M6 20h4" />\n  <path d="M14 10h4" />\n  <path d="M6 14h2v6" />\n  <path d="M14 4h2v6" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-package"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" />\n  <path d="M12 22V12" />\n  <polyline points="3.29 7 12 12 20.71 7" />\n  <path d="m7.5 4.27 9 5.15" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-repeat"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="m17 2 4 4-4 4" />\n  <path d="M3 11v-1a4 4 0 0 1 4-4h14" />\n  <path d="m7 22-4-4 4-4" />\n  <path d="M21 13v1a4 4 0 0 1-4 4H3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-workflow"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="8" height="8" x="3" y="3" rx="2" />\n  <path d="M7 11v4a2 2 0 0 0 2 2h4" />\n  <rect width="8" height="8" x="13" y="13" rx="2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-scale"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 3v18" />\n  <path d="m19 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1" />\n  <path d="m5 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M7 21h10" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-cpu"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 20v2" />\n  <path d="M12 2v2" />\n  <path d="M17 20v2" />\n  <path d="M17 2v2" />\n  <path d="M2 12h2" />\n  <path d="M2 17h2" />\n  <path d="M2 7h2" />\n  <path d="M20 12h2" />\n  <path d="M20 17h2" />\n  <path d="M20 7h2" />\n  <path d="M7 20v2" />\n  <path d="M7 2v2" />\n  <rect x="4" y="4" width="16" height="16" rx="2" />\n  <rect x="8" y="8" width="8" height="8" rx="1" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-list-checks"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M13 5h8" />\n  <path d="M13 12h8" />\n  <path d="M13 19h8" />\n  <path d="m3 17 2 2 4-4" />\n  <path d="m3 7 2 2 4-4" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-axis-3d"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M13.5 10.5 15 9" />\n  <path d="M4 4v15a1 1 0 0 0 1 1h15" />\n  <path d="M4.293 19.707 6 18" />\n  <path d="m9 15 1.5-1.5" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-route"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M9 5h8.5a1 1 0 0 1 0 7h-11a1 1 0 0 0 0 7H15" />\n  <circle cx="18" cy="19" r="3" />\n  <circle cx="6" cy="5" r="3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-grid-3x3"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="18" height="18" x="3" y="3" rx="2" />\n  <path d="M3 9h18" />\n  <path d="M3 15h18" />\n  <path d="M9 3v18" />\n  <path d="M15 3v18" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-triangle"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M13.73 4a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-circle-dashed"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M10.1 2.182a10 10 0 0 1 3.8 0" />\n  <path d="M13.9 21.818a10 10 0 0 1-3.8 0" />\n  <path d="M17.609 3.721a10 10 0 0 1 2.69 2.7" />\n  <path d="M2.182 13.9a10 10 0 0 1 0-3.8" />\n  <path d="M20.279 17.609a10 10 0 0 1-2.7 2.69" />\n  <path d="M21.818 10.1a10 10 0 0 1 0 3.8" />\n  <path d="M3.721 6.391a10 10 0 0 1 2.7-2.69" />\n  <path d="M6.391 20.279a10 10 0 0 1-2.69-2.7" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-flip-horizontal-2"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M10 12H8" />\n  <path d="M16 12h-2" />\n  <path d="M22 12h-2" />\n  <path d="M4 12H2" />\n  <path d="M7.298 20.288A1 1 0 0 0 8 22h8a1 1 0 0 0 .703-1.712l-3.991-3.99a1 1 0 0 0-1.424-.001z" />\n  <path d="M7.298 3.712A1 1 0 0 1 8 2h8a1 1 0 0 1 .703 1.712l-3.991 3.99a1 1 0 0 1-1.424.001z" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-dice-5"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />\n  <path d="M16 8h.01" />\n  <path d="M8 8h.01" />\n  <path d="M8 16h.01" />\n  <path d="M16 16h.01" />\n  <path d="M12 12h.01" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-circle-dot"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <circle cx="12" cy="12" r="1" />\n  <circle cx="12" cy="12" r="10" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-chart-column"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3 3v16a2 2 0 0 0 2 2h16" />\n  <path d="M18 17V9" />\n  <path d="M13 17V5" />\n  <path d="M8 17v-3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-layers"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" />\n  <path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" />\n  <path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-box"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />\n  <path d="m3.3 7 8.7 5 8.7-5" />\n  <path d="M12 22V12" />\n</svg>\n',
  ],
  pieces = [
    {
      id: 'p1',
      nome: 'Peça 1',
      cor: '#0b6b74',
      celulas: [
        [0, 0, 0],
        [0, 0, 1],
        [0, 1, 1],
        [1, 0, 1],
        [1, 1, 1],
      ],
    },
    {
      id: 'p2',
      nome: 'Peça 2',
      cor: '#1b5cf3',
      celulas: [
        [0, 0, 0],
        [0, 0, 1],
        [0, 1, 0],
        [1, 1, 0],
        [2, 0, 0],
        [2, 1, 0],
      ],
    },
    { id: 'p3', nome: 'Peça 3', cor: '#a34a00', celulas: [[0, 0, 0]] },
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
  home.innerHTML = `<div class="mapTop"><div><strong>Matemática · Inventor · Básico</strong><h1>Mapa de atividades</h1></div>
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
   .join('')}</div><div class="mapFoot">${downloadLink()}</div>`
  home.scrollTop = mapY
  if (game >= 0) home.querySelectorAll('.stop')[game].focus({ preventScroll: true })
}
const bridges = [
  [
    'A fita de 24 cm vira uma de 48 cm. Com seis partes iguais, cada parte…',
    'dobra',
    'fica igual',
    'O mesmo número de partes reparte o dobro de comprimento. Cada parte passa de 4 para 8 cm.',
  ],
  [
    'Uma bateria perdeu 1/4 e outra 2/8. O que sabemos?',
    'Restam os mesmos 3/4 em ambas.',
    'Restam os mesmos watts-hora.',
    'A fração restante é igual. A carga em watts-hora também depende da capacidade.',
  ],
  [
    'Qual etiqueta representa meio metro?',
    '50 cm',
    '5 cm',
    'Um metro tem 100 cm. Divida por dois.',
  ],
  [
    '25% de R$ 80 supera 25% de R$ 40 em quanto?',
    'R$ 10',
    'R$ 40',
    'Os descontos são R$ 20 e R$ 10. A diferença é R$ 10.',
  ],
  [
    'Três símbolos podem receber duas molduras cada. Como contar os pares?',
    '3 × 2',
    '3 + 2',
    'Cada um dos três símbolos tem duas possibilidades.',
  ],
  [
    'Em 452, o 4 troca de lugar com o 5. Seu valor passa a ser…',
    '40',
    '400',
    'O algarismo 4 passa das centenas às dezenas.',
  ],
  [
    'Qual conta confere 38 dividido por 7?',
    '7 × 5 + 3',
    '7 × 4 + 10',
    'Os dois totais dão 38, mas o resto precisa ser menor que 7.',
  ],
  [
    'Retirar quatro peças de uma coleção ímpar deixa um total…',
    'ímpar',
    'par',
    'Cada par retirado preserva a paridade. Quatro peças formam dois pares.',
  ],
  [
    'Qual tamanho de grupo divide 24 e 36 sem sobra?',
    '12',
    '8',
    '24 e 36 são múltiplos de 12. Dividir 36 por 8 deixa 4.',
  ],
  [
    'Partindo de 2, somar 2 e dobrar dão 4. E no passo seguinte?',
    '6 e 8',
    '8 e 8',
    'A primeira regra soma 2 a 4. A segunda multiplica 4 por 2.',
  ],
  [
    'A sequência começa em 3. Qual segundo termo descarta a regra de somar 3?',
    '9',
    '6',
    'Somar 3 exige que o segundo termo seja 6. O 9 contradiz essa hipótese.',
  ],
  [
    'Em x + 4 = 9, somo 5 aos dois lados. O valor de x…',
    'continua 5',
    'passa a 10',
    'A igualdade vira x + 9 = 14. Subtraia 9 para conferir.',
  ],
  [
    'Uma máquina dobra e soma 5. Para voltar da saída à entrada, primeiro…',
    'subtraio 5',
    'divido por 2',
    'Desfaça a última operação primeiro. Para sair de 13, volte a 8 e depois a 4.',
  ],
  [
    'Todo triângulo tem listras. Um quadrado pode ter listras?',
    'Pode.',
    'Não pode.',
    'A regra fala dos triângulos e não restringe os quadrados.',
  ],
  [
    'De (3, 5), ande quatro unidades para a direita. Onde chega?',
    '(7, 5)',
    '(3, 9)',
    'Apenas a coordenada horizontal aumenta.',
  ],
  [
    'É possível ir de A a B por um caminho dois passos mais longo?',
    'Sim.',
    'Não.',
    'Inclua um passo para a direita seguido de um para a esquerda. A posição final se mantém.',
  ],
  [
    'Dois retângulos medem 2 × 6 e 3 × 4. O que é igual?',
    'Área',
    'Perímetro',
    'Ambos cobrem 12 quadrados. Os contornos medem 16 e 14 unidades.',
  ],
  [
    'Ao passar de um pentágono para um hexágono convexo, quantos triângulos a mais surgem a partir de um vértice?',
    'Um',
    'Dois',
    'A contagem passa de três para quatro, pois são n − 2 triângulos.',
  ],
  [
    'Qual figura tem mais eixos de simetria?',
    'Círculo',
    'Quadrado',
    'Todo diâmetro é um eixo de simetria do círculo. O quadrado tem quatro eixos.',
  ],
  [
    'Qual eixo de reflexão leva (2, 3) a (2, −3)?',
    'Horizontal',
    'Vertical',
    'A distância ao eixo horizontal é 3 nos dois pontos e x não muda.',
  ],
  [
    'Em setores iguais, qual chance equivale a 2 em 8?',
    '3 em 12',
    '4 em 12',
    'Duas em oito e três em doze representam um quarto.',
  ],
  [
    'Ao dobrar a quantidade de cada cor na urna, a chance da ficha R…',
    'fica igual',
    'dobra',
    'O total também dobra. Compare 2/5 com 4/10.',
  ],
  [
    'A soma 7 apareceu 5 vezes em 30 rodadas. Em mais 30, ela vai aparecer 5 vezes?',
    'Pode variar.',
    'Sempre 5 vezes.',
    'A frequência mede o que aconteceu na amostra. Uma nova sequência pode dar outro resultado.',
  ],
  [
    'A base tem 12 cubos. Se a altura passar de duas para três camadas, o volume aumenta em…',
    '12 cubos',
    '6 cubos',
    'Uma camada completa acrescenta uma base de 12 cubos.',
  ],
  [
    'Qual vista distingue dois blocos com mesma largura e altura, mas profundidades diferentes?',
    'De cima',
    'De frente',
    'Na vista superior você vê o número de fileiras que ficavam escondidas atrás da primeira.',
  ],
]
const get = (id) => document.getElementById(id),
  range = (n) => Array.from({ length: n }, (_, j) => j),
  islands = [
    'Partes e relações',
    'Números e operações',
    'Regras e lógica',
    'Espaço e formas',
    'Dados e modelos',
  ]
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
  expected,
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
  if (game >= 0 && id != null)
    book.draft[id] = { S, ans, feedback: win ? detail : book.draft[id]?.feedback }
  send({ type: 'save', book })
}
function downloadLink() {
  return ''
}
function say(t) {
  if (narracao) send({ type: 'narrate', text: t.slice(0, 2000) })
}
function readMap() {
  say(
    'Matemática. Inventor. Básico. ' +
      get('goMap').innerText +
      '. Ou escolha um dos vinte e cinco jogos.',
  )
}
function speak(one) {
  say(
    get('normal').innerText +
      ' ' +
      get('feedback').textContent +
      (one ? '' : '. ' + get('instruction').innerText + ' ' + options.join(', '))
        .replaceAll('×', ' vezes ')
        .replaceAll('÷', ' dividido por '),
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
let replay = false,
  redone = new Set(),
  fresh = new Set()
book.retests ??= {}
function isActive(g) {
  return totalDone(g) < 3 || !!book.retests[g]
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
  const first = all(g).find((k) => !passed(k))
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
  S = draft?.S || structuredClone(D.lab || {})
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
  repeatQ()
  draw()
  document.querySelector('article').scrollTop = 0
}
function again() {
  enter(id, true)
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
function snapshots() {
  const n = book.notes[game],
    tests = n.tests || []
  return (
    '<div class="saved">' +
    tests
      .map(
        (r, j) =>
          '<button ' +
          (r.id === id ? 'onclick="restoreTest(' + j + ')"' : 'disabled') +
          '>Teste ' +
          (j + 1) +
          ' · ' +
          esc(data[r.id].q.slice(0, 46)) +
          (data[r.id].q.length > 46 ? '…' : '') +
          (r.evidence ? '<small>' + esc(r.evidence.slice(0, 175)) + '</small>' : '') +
          '<br>Resposta · ' +
          esc(r.ans || 'em aberto') +
          (r.id === id ? ' ↗' : ' · registro') +
          '</button>',
      )
      .join('') +
    '<button onclick="recordTest()">+ Guardar montagem atual</button><small>Ficam aqui os dois últimos testes deste jogo. Você pode reabrir as montagens desta etapa.</small></div>'
  )
}
function recordTest() {
  const n = book.notes[game]
  const evidence = get('board')
    .innerText.split('\n')
    .map((t) => t.trim())
    .filter((x) => x && x !== '+' && x !== '−')
    .join(' · ')
  n.tests = [...(n.tests || []), structuredClone({ id, S, ans, evidence })].slice(-2)
  save()
  get('records').innerHTML = snapshots()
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
      (end ? '<button onclick="replayGame()">Jogar de novo</button>' : '') +
      (end && game < 24
        ? '<button class="purple" onclick="library.close();resumeGame(game+1)">Próximo jogo →</button>'
        : '') +
      '</div>',
  )
}
function draw() {
  expected = null
  options = D.o
  ready = ''
  tip = ''
  detail = D.e || book.draft[id]?.feedback || ''
  let art = tool()
  if (D.i === 162 && D.j < 2)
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
      ? 'Compare com o exemplo e revise sua ideia.'
      : D.label ||
        {
          pieces: 'Use todas as peças. Confira as duas camadas.',
          justification: 'Explique sua conclusão com um exemplo.',
        }[D.kind] ||
        (options.length ? 'Escolha sua resposta.' : 'Qual é sua resposta?')
  get('answer').innerHTML = win
    ? '<strong class="ok">✓ ' +
      esc(D.kind === 'justification' ? 'Revisão registrada' : ans || 'Montagem conferida') +
      '</strong>'
    : D.kind === 'justification'
      ? '<textarea id="written" maxlength="4000" placeholder="Minha ideia…" aria-label="Minha explicação" oninput="ans=this.value;save()">' +
        esc(ans) +
        '</textarea>' +
        (review ? '<p>Exemplo possível · ' + D.e + '</p>' : '')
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
          ? ''
          : '<input id="num" maxlength="160" autocomplete="off" inputmode="text" placeholder="Número ou fração" aria-label="Resposta" value="' +
            esc(ans) +
            '" oninput="ans=this.value;save()" onkeydown="if(event.key===\'Enter\')verify()">'
  get('tray').innerHTML = '<button class="purple" onclick="diary()">✎ Diário de testes</button>'
  if (D.lab && activeLabs.has(D.i))
    get('tray').insertAdjacentHTML(
      'beforeend',
      btn('Continuar no laboratório', "send({type:'lab',id})"),
    )
  enhance()
  get('check').classList.toggle('advancing', win)
  get('check').textContent = win
    ? lastStep()
      ? 'Desafio final →'
      : 'Continuar →'
    : review
      ? 'Revisei minha ideia'
      : D.kind === 'justification'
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
  Object.assign(S, o)
  S.touched = true
  win = false
  repeatQ()
  draw()
  save()
  board.querySelectorAll('button')[idx]?.focus({ preventScroll: true })
  document.querySelector('article').scrollTop = pos
}
function showHint() {
  S.helped = true
  save()
  msg(
    D.hint || tip || 'Compare dois testes e observe o que muda quando você altera só uma condição.',
  )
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
    size = /volume|cúbic|m³/.test(q) ? 3 : /área|superfície|m²/.test(q) ? 2 : 1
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
function verify() {
  if (get('play').inert) return
  if (win) return proceed()
  if (ready) return msg(ready)
  if (D.kind === 'justification') {
    if (String(ans).trim().length < 3)
      return msg('Registre sua ideia ou escreva “oral” se preferiu explicar em voz alta.')
    if (!review) {
      review = true
      draw()
      get('answer').scrollIntoView({ block: 'nearest' })
      return msg('Confira se sua explicação usa as informações do problema.')
    }
    detail = 'Autoavaliação registrada. ' + D.e
  } else if (D.kind !== 'pieces') {
    if (!String(ans).trim()) return msg('Registre sua previsão antes de conferir.')
    if (D.t === 'probabilidade' && !/^[0-9]+\s*\/\s*[1-9]\d*$/.test(String(ans).trim()))
      return msg('Registre a chance como fração. Use a barra para separar as duas quantidades.')
    if (D.lab && (options.length ? ans !== expected : !equivalent(ans, expected)))
      return msg(wrong())
    if (!options.length && !Number.isFinite(number(ans))) return msg(onlyNumber())
  }
  let labState
  if (D.lab) {
    labState = structuredClone(D.lab)
    for (const k in labState) labState[k] = S[k]
    if (D.i <= 9) {
      labState.first.painted = labState.first.pieces.map((_, i) => S.pa?.includes(i) ?? false)
      if (D.i === 8)
        labState.second.painted = labState.second.pieces.map((_, i) => S.pb?.includes(i) ?? false)
    }
    if (D.i === 15 || D.i === 16)
      labState.commands = S.commands.map((n) =>
        n === -1 ? 'L' : n === -2 ? 'R' : D.i === 15 ? 'F' : 'NESW'[n],
      )
  }
  const placement =
    D.kind === 'pieces'
      ? pieces.map((_, j) => S.ar.flatMap((v, i) => (v === j + 1 ? [i] : [])))
      : []
  get('play').inert = true
  get('check').textContent = 'Conferindo…'
  send({
    type: 'submit',
    id,
    answer: D.kind === 'justification' || options.length ? String(ans) : plain(ans),
    pieces: placement,
    labState,
    helped: !!S.helped,
  })
}
function result({ error, passed, lab, feedback }) {
  get('play').inert = false
  draw()
  if (error) return msg('Não consegui salvar. Confira a conexão e tente novamente.')
  // O recado de quem trocou uma conta conhecida vale mais que a dica geral.
  if (!passed)
    return msg(
      feedback && (D.kind === 'choice' || !/^Seu valor ficou/.test(feedback))
        ? feedback
        : wrong() || feedback,
    )
  if (lab) activeLabs.add(D.i)
  if (!D.lab && feedback) detail = feedback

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
  get('instruction').scrollIntoView({ block: 'nearest' })
  msg(
    D.kind === 'justification'
      ? 'Ideia revisada.'
      : lastStep()
        ? 'Três estrelas! Leve sua ideia para o desafio final.'
        : 'Conferido! Veja como a montagem se relaciona com a resposta.',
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
