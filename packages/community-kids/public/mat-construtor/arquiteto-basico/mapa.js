function openQ() {
  return D.kind === 'justification'
}
const data = [
    {
      i: 103,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Um número tem 6 centenas, 4 dezenas e 2 unidades. Qual é ele?',
      o: [],
      d: ['6 centenas são 6 × 100. Quanto valem as 4 dezenas?', 'Junte tudo: 600 + 40 + 2.'],
      e: '6 × 100 + 4 × 10 + 2 = 642.',
      m: 'Olhe o seu {r}: quantas centenas ele tem? A pergunta pede 6 centenas, 4 dezenas e 2 unidades.',
      transfer: false,
      lab: null,
    },
    {
      i: 104,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Um número tem 2 centenas, 5 dezenas e 2 unidades. Qual é ele?',
      o: [],
      d: ['2 centenas são 2 × 100. Quanto valem as 5 dezenas?', 'Junte tudo: 200 + 50 + 2.'],
      e: '2 × 100 + 5 × 10 + 2 = 252.',
      m: 'Olhe o seu {r}: quantas centenas ele tem? A pergunta pede 2 centenas, 5 dezenas e 2 unidades.',
      transfer: false,
      lab: null,
    },
    {
      i: 105,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Um número tem 3 centenas, 6 dezenas e 2 unidades. Qual é ele?',
      o: [],
      d: ['3 centenas são 3 × 100. Quanto valem as 6 dezenas?', 'Junte tudo: 300 + 60 + 2.'],
      e: '3 × 100 + 6 × 10 + 2 = 362.',
      m: 'Olhe o seu {r}: quantas centenas ele tem? A pergunta pede 3 centenas, 6 dezenas e 2 unidades.',
      transfer: false,
      lab: null,
    },
    {
      i: 106,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Um número tem 4 centenas, 3 dezenas e 2 unidades. Qual é ele?',
      o: [],
      d: ['4 centenas são 4 × 100. Quanto valem as 3 dezenas?', 'Junte tudo: 400 + 30 + 2.'],
      e: '4 × 100 + 3 × 10 + 2 = 432.',
      m: 'Olhe o seu {r}: quantas centenas ele tem? A pergunta pede 4 centenas, 3 dezenas e 2 unidades.',
      transfer: false,
      lab: null,
    },
    {
      i: 162,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: 'Use os algarismos 0, 6 e 7, uma vez cada. Qual é o maior número que você consegue formar?',
      n: [0, 6, 7],
      o: [],
      d: [
        'Qual dos três algarismos vale mais no lugar das centenas?',
        'Com o 7 na frente, sobram 0 e 6. Qual deles vai nas dezenas?',
      ],
      e: 'O maior algarismo vai na frente: 7. Depois vem o 6, e o 0 fica no fim: 760.',
      m: 'Use o 0, o 6 e o 7, uma vez cada. Não sobra nenhum e nenhum se repete.',
      transfer: false,
      lab: null,
    },
    {
      i: 163,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: 'Use os algarismos 0, 2 e 3, uma vez cada. Qual é o maior número que você consegue formar?',
      n: [0, 2, 3],
      o: [],
      d: [
        'Qual dos três algarismos vale mais no lugar das centenas?',
        'Com o 3 na frente, sobram 0 e 2. Qual deles vai nas dezenas?',
      ],
      e: 'O maior algarismo vai na frente: 3. Depois vem o 2, e o 0 fica no fim: 320.',
      m: 'Use o 0, o 2 e o 3, uma vez cada. Não sobra nenhum e nenhum se repete.',
      transfer: false,
      lab: null,
    },
    {
      i: 164,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: 'Use os algarismos 0, 3 e 4, uma vez cada. Qual é o maior número que você consegue formar?',
      n: [0, 3, 4],
      o: [],
      d: [
        'Qual dos três algarismos vale mais no lugar das centenas?',
        'Com o 4 na frente, sobram 0 e 3. Qual deles vai nas dezenas?',
      ],
      e: 'O maior algarismo vai na frente: 4. Depois vem o 3, e o 0 fica no fim: 430.',
      m: 'Use o 0, o 3 e o 4, uma vez cada. Não sobra nenhum e nenhum se repete.',
      transfer: false,
      lab: null,
    },
    {
      i: 165,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: 'Use os algarismos 0, 4 e 5, uma vez cada. Qual é o maior número que você consegue formar?',
      n: [0, 4, 5],
      o: [],
      d: [
        'Qual dos três algarismos vale mais no lugar das centenas?',
        'Com o 5 na frente, sobram 0 e 4. Qual deles vai nas dezenas?',
      ],
      e: 'O maior algarismo vai na frente: 5. Depois vem o 4, e o 0 fica no fim: 540.',
      m: 'Use o 0, o 4 e o 5, uma vez cada. Não sobra nenhum e nenhum se repete.',
      transfer: false,
      lab: null,
    },
    {
      i: 107,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: '6 + □ = 10. Que número vai no □?',
      o: [],
      d: ['Você já tem 6. Quanto falta para 10?', 'Tire 6 de 10.'],
      e: '10 − 6 = 4. Confira: 6 + 4 = 10.',
      m: 'Com {r}, a soma dá {r+6}. Ela precisa dar 10.',
      transfer: false,
      lab: null,
    },
    {
      i: 108,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: '2 + □ = 7. Que número vai no □?',
      o: [],
      d: ['Você já tem 2. Quanto falta para 7?', 'Tire 2 de 7.'],
      e: '7 − 2 = 5. Confira: 2 + 5 = 7.',
      m: 'Com {r}, a soma dá {r+2}. Ela precisa dar 7.',
      transfer: false,
      lab: null,
    },
    {
      i: 109,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: '3 + □ = 9. Que número vai no □?',
      o: [],
      d: ['Você já tem 3. Quanto falta para 9?', 'Tire 3 de 9.'],
      e: '9 − 3 = 6. Confira: 3 + 6 = 9.',
      m: 'Com {r}, a soma dá {r+3}. Ela precisa dar 9.',
      transfer: false,
      lab: null,
    },
    {
      i: 110,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: '4 + □ = 7. Que número vai no □?',
      o: [],
      d: ['Você já tem 4. Quanto falta para 7?', 'Tire 4 de 7.'],
      e: '7 − 4 = 3. Confira: 4 + 3 = 7.',
      m: 'Com {r}, a soma dá {r+4}. Ela precisa dar 7.',
      transfer: false,
      lab: null,
    },
    {
      i: 166,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Quanto é 1.267 + 2.348?',
      n: [1267, 2348],
      o: [],
      d: [
        'Some as unidades: 7 + 8. O total passou de 10?',
        'Deixe 5 nas unidades e leve 1 para as dezenas: 6 + 4 + 1.',
      ],
      e: '7 + 8 = 15: fica 5 e vai 1 dezena. 6 + 4 + 1 = 11: fica 1 e vai 1 centena. 2 + 3 + 1 = 6 e 1 + 2 = 3. Total: 3.615.',
      m: 'Some uma coluna por vez, da direita para a esquerda. As unidades dão 7 + 8 = 15.',
      transfer: false,
      lab: null,
    },
    {
      i: 167,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Quanto é 1.227 + 2.358?',
      n: [1227, 2358],
      o: [],
      d: [
        'Some as unidades: 7 + 8. O total passou de 10?',
        'Deixe 5 nas unidades e leve 1 para as dezenas: 2 + 5 + 1.',
      ],
      e: '7 + 8 = 15: fica 5 e vai 1 dezena. 2 + 5 + 1 = 8: não passou de 9. 2 + 3 = 5 e 1 + 2 = 3. Total: 3.585.',
      m: 'Some uma coluna por vez, da direita para a esquerda. As unidades dão 7 + 8 = 15.',
      transfer: false,
      lab: null,
    },
    {
      i: 168,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Quanto é 1.237 + 2.368?',
      n: [1237, 2368],
      o: [],
      d: [
        'Some as unidades: 7 + 8. O total passou de 10?',
        'Deixe 5 nas unidades e leve 1 para as dezenas: 3 + 6 + 1.',
      ],
      e: '7 + 8 = 15: fica 5 e vai 1 dezena. 3 + 6 + 1 = 10: fica 0 e vai 1 centena. 2 + 3 + 1 = 6 e 1 + 2 = 3. Total: 3.605.',
      m: 'Some uma coluna por vez, da direita para a esquerda. As unidades dão 7 + 8 = 15.',
      transfer: false,
      lab: null,
    },
    {
      i: 169,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Quanto é 1.247 + 2.338?',
      n: [1247, 2338],
      o: [],
      d: [
        'Some as unidades: 7 + 8. O total passou de 10?',
        'Deixe 5 nas unidades e leve 1 para as dezenas: 4 + 3 + 1.',
      ],
      e: '7 + 8 = 15: fica 5 e vai 1 dezena. 4 + 3 + 1 = 8: não passou de 9. 2 + 3 = 5 e 1 + 2 = 3. Total: 3.585.',
      m: 'Some uma coluna por vez, da direita para a esquerda. As unidades dão 7 + 8 = 15.',
      transfer: false,
      lab: null,
    },
    {
      i: 150,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Há 6 caixas com 4 peças em cada uma. Quantas peças há ao todo?',
      o: [],
      d: [
        'Uma caixa tem 4 peças. Quantas peças há em 2 caixas?',
        'Some 4 uma vez para cada uma das 6 caixas.',
      ],
      e: 'São 6 caixas com 4 peças: 6 × 4 = 24.',
      m: '{r} não é a soma de 6 caixas com 4 peças. Conte 4 para cada caixa.',
      transfer: false,
      lab: null,
    },
    {
      i: 151,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Há 2 caixas com 5 peças em cada uma. Quantas peças há ao todo?',
      o: [],
      d: [
        'Uma caixa tem 5 peças. A outra tem quantas?',
        'Some 5 uma vez para cada uma das 2 caixas.',
      ],
      e: 'São 2 caixas com 5 peças: 2 × 5 = 10.',
      m: '{r} não é a soma de 2 caixas com 5 peças. Conte 5 para cada caixa.',
      transfer: false,
      lab: null,
    },
    {
      i: 152,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Há 3 caixas com 6 peças em cada uma. Quantas peças há ao todo?',
      o: [],
      d: [
        'Uma caixa tem 6 peças. Quantas peças há em 2 caixas?',
        'Some 6 uma vez para cada uma das 3 caixas.',
      ],
      e: 'São 3 caixas com 6 peças: 3 × 6 = 18.',
      m: '{r} não é a soma de 3 caixas com 6 peças. Conte 6 para cada caixa.',
      transfer: false,
      lab: null,
    },
    {
      i: 153,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Há 4 caixas com 3 peças em cada uma. Quantas peças há ao todo?',
      o: [],
      d: [
        'Uma caixa tem 3 peças. Quantas peças há em 2 caixas?',
        'Some 3 uma vez para cada uma das 4 caixas.',
      ],
      e: 'São 4 caixas com 3 peças: 4 × 3 = 12.',
      m: '{r} não é a soma de 4 caixas com 3 peças. Conte 3 para cada caixa.',
      transfer: false,
      lab: null,
    },
    {
      i: 170,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Quanto é 26 × 14? Separe o 14 em 10 + 4.',
      n: [26, 14],
      o: [],
      d: ['26 × 10 = 260. Quanto é 26 × 4?', 'Some as duas partes: 260 + 104.'],
      e: '26 × 10 = 260 e 26 × 4 = 104. Juntas, as partes dão 260 + 104 = 364.',
      m: 'Faça uma parte de cada vez: 26 × 10 e 26 × 4. Depois some as duas.',
      transfer: false,
      lab: null,
    },
    {
      i: 171,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Quanto é 22 × 15? Separe o 15 em 10 + 5.',
      n: [22, 15],
      o: [],
      d: ['22 × 10 = 220. Quanto é 22 × 5?', 'Some as duas partes: 220 + 110.'],
      e: '22 × 10 = 220 e 22 × 5 = 110. Juntas, as partes dão 220 + 110 = 330.',
      m: 'Faça uma parte de cada vez: 22 × 10 e 22 × 5. Depois some as duas.',
      transfer: false,
      lab: null,
    },
    {
      i: 172,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Quanto é 23 × 16? Separe o 16 em 10 + 6.',
      n: [23, 16],
      o: [],
      d: ['23 × 10 = 230. Quanto é 23 × 6?', 'Some as duas partes: 230 + 138.'],
      e: '23 × 10 = 230 e 23 × 6 = 138. Juntas, as partes dão 230 + 138 = 368.',
      m: 'Faça uma parte de cada vez: 23 × 10 e 23 × 6. Depois some as duas.',
      transfer: false,
      lab: null,
    },
    {
      i: 173,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Quanto é 24 × 13? Separe o 13 em 10 + 3.',
      n: [24, 13],
      o: [],
      d: ['24 × 10 = 240. Quanto é 24 × 3?', 'Some as duas partes: 240 + 72.'],
      e: '24 × 10 = 240 e 24 × 3 = 72. Juntas, as partes dão 240 + 72 = 312.',
      m: 'Faça uma parte de cada vez: 24 × 10 e 24 × 3. Depois some as duas.',
      transfer: false,
      lab: null,
    },
    {
      i: 4,
      j: 0,
      t: '4',
      kind: 'numeric',
      q: 'Uma escola vai levar 250 estudantes em ônibus de 42 lugares. Quantos ônibus são precisos para todos irem sentados?',
      o: [],
      d: [
        'Quantos estudantes cabem em 5 ônibus? Faça 5 × 42.',
        '5 ônibus levam 210. Onde vão os outros 40?',
      ],
      e: '5 ônibus levam 210 estudantes e sobram 40. Eles precisam de mais um ônibus: 6.',
      m: 'Com {r} ônibus, há {42*r} lugares. São 250 estudantes.',
      transfer: false,
      lab: null,
    },
    {
      i: 4,
      j: 1,
      t: '4',
      kind: 'choice',
      q: 'Dividindo 100 por 7, o quociente é 14 e o resto é 2. Que conta mostra isso?',
      o: ['100 = 7 × 14 + 2', '100 = 14 × 2 + 7', '100 ÷ 14 = 7 exatamente'],
      d: ['Quanto é 7 × 14?', '7 × 14 = 98. Quanto falta para 100?'],
      e: 'São 14 grupos de 7, que dão 98, e sobram 2: 7 × 14 + 2 = 100.',
      transfer: false,
      lab: null,
    },
    {
      i: 4,
      j: 2,
      t: '4',
      kind: 'numeric',
      q: 'Uma fábrica guarda 1.000 parafusos em caixas de 24. Quantos parafusos sobram fora das caixas cheias?',
      o: [],
      d: [
        'Quantas caixas de 24 dá para encher com 1.000 parafusos?',
        'Dá para encher 41 caixas: 41 × 24 = 984. Quanto falta para 1.000?',
      ],
      e: '41 caixas levam 41 × 24 = 984 parafusos. Sobram 1.000 − 984 = 16.',
      m: 'A sobra é menor que 24, porque 24 já enchem uma caixa. Confira o seu {r}.',
      transfer: false,
      lab: null,
    },
    {
      i: 4,
      j: 3,
      t: '4',
      kind: 'choice',
      q: 'Você divide um número por 9. Qual destes restos é impossível?',
      o: ['9', '8', '0'],
      d: [
        'Se sobrassem 9, daria para formar mais um grupo de 9?',
        'O resto é sempre menor que 9. Qual opção não é?',
      ],
      e: 'Se sobrassem 9, caberia mais um grupo. O resto vai de 0 a 8.',
      transfer: false,
      lab: null,
    },
    {
      i: 4,
      j: 4,
      t: '4',
      kind: 'numeric',
      q: 'Hoje é quarta-feira. Daqui a 30 dias, quantos dias sobram depois de tirar as semanas inteiras?',
      o: [],
      d: [
        'Quantas semanas de 7 dias cabem em 30 dias?',
        '4 semanas são 28 dias. Quanto falta para 30?',
      ],
      e: '4 semanas são 28 dias. 30 − 28 = 2. Sobram 2 dias, então será sexta-feira.',
      m: 'Uma semana tem 7 dias. Tire todas as semanas que cabem em 30. A sobra é menor que 7.',
      transfer: false,
      lab: null,
    },
    {
      i: 4,
      j: 5,
      t: '4',
      kind: 'choice',
      q: 'As luzes acendem nesta ordem: vermelho, verde, azul, amarelo. Depois a ordem se repete. Qual é a cor da 50ª luz?',
      o: ['Verde', 'Amarelo', 'Vermelho'],
      d: [
        'A ordem se repete a cada 4 luzes. Quantos grupos de 4 cabem em 50?',
        '12 grupos são 48 luzes. Ande mais 2 a partir do vermelho.',
      ],
      e: '12 grupos de 4 são 48 luzes. A 49ª é vermelha e a 50ª é verde.',
      transfer: false,
      lab: null,
    },
    {
      i: 4,
      j: 6,
      t: '4',
      kind: 'numeric',
      q: 'Dividindo um número por 8, o quociente é 15 e o resto é 7. Que número é esse?',
      o: [],
      d: ['São 15 grupos de 8. Quanto é 15 × 8?', '15 × 8 = 120. Agora junte o resto 7.'],
      e: '15 grupos de 8 são 120. Com o resto 7: 120 + 7 = 127.',
      m: 'Divida o seu {r} por 8. O quociente dá 15 e sobram 7?',
      transfer: false,
      lab: null,
    },
    {
      i: 4,
      j: 7,
      t: '4',
      kind: 'choice',
      q: 'Repartindo 85 balas igualmente entre 6 crianças, quanto cada uma recebe?',
      o: ['14 balas, e sobram 6', '14 balas, e sobra 1', '15 balas, e não sobra nada'],
      d: ['Quanto é 6 × 14?', '6 × 14 = 84. Quantas balas faltam para 85?'],
      e: '6 × 14 = 84. Cada criança recebe 14 balas, e sobra 1.',
      transfer: false,
      lab: null,
    },
    {
      i: 174,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Quantos grupos inteiros de 7 cabem em 1.124? Esse número é o quociente de 1.124 ÷ 7.',
      n: [1124, 7],
      o: [],
      d: [
        '150 grupos de 7 são 1.050. Quanto falta para 1.124?',
        'Faltam 74. Quantos grupos de 7 cabem em 74?',
      ],
      e: '160 grupos de 7 são 1.120, e sobram 4. Com 4, não dá outro grupo de 7.',
      m: '7 × {r} = {7*r}. Chegue o mais perto que der de 1.124, sem passar.',
      transfer: false,
      lab: null,
    },
    {
      i: 175,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Quantos grupos inteiros de 7 cabem em 1.045? Esse número é o quociente de 1.045 ÷ 7.',
      n: [1045, 7],
      o: [],
      d: [
        '140 grupos de 7 são 980. Quanto falta para 1.045?',
        'Faltam 65. Quantos grupos de 7 cabem em 65?',
      ],
      e: '149 grupos de 7 são 1.043, e sobram 2. Com 2, não dá outro grupo de 7.',
      m: '7 × {r} = {7*r}. Chegue o mais perto que der de 1.045, sem passar.',
      transfer: false,
      lab: null,
    },
    {
      i: 176,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Quantos grupos inteiros de 7 cabem em 1.066? Esse número é o quociente de 1.066 ÷ 7.',
      n: [1066, 7],
      o: [],
      d: [
        '150 grupos de 7 são 1.050. Quanto falta para 1.066?',
        'Faltam 16. Quantos grupos de 7 cabem em 16?',
      ],
      e: '152 grupos de 7 são 1.064, e sobram 2. Com 2, não dá outro grupo de 7.',
      m: '7 × {r} = {7*r}. Chegue o mais perto que der de 1.066, sem passar.',
      transfer: false,
      lab: null,
    },
    {
      i: 177,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Quantos grupos inteiros de 7 cabem em 1.083? Esse número é o quociente de 1.083 ÷ 7.',
      n: [1083, 7],
      o: [],
      d: [
        '150 grupos de 7 são 1.050. Quanto falta para 1.083?',
        'Faltam 33. Quantos grupos de 7 cabem em 33?',
      ],
      e: '154 grupos de 7 são 1.078, e sobram 5. Com 5, não dá outro grupo de 7.',
      m: '7 × {r} = {7*r}. Chegue o mais perto que der de 1.083, sem passar.',
      transfer: false,
      lab: null,
    },
    {
      i: 17,
      j: 0,
      t: 'divisibilidade',
      kind: 'numeric',
      q: 'Dividindo 25 por 4, qual é o resto?',
      o: [],
      d: [
        'Quantos grupos inteiros de 4 cabem em 25?',
        '6 grupos de 4 são 24. Quanto falta para 25?',
      ],
      e: '6 grupos de 4 são 24. 25 − 24 = 1.',
      m: 'O resto é menor que 4. Tire de 25 todos os grupos de 4 que couberem.',
      transfer: false,
      lab: null,
    },
    {
      i: 18,
      j: 0,
      t: 'divisibilidade',
      kind: 'numeric',
      q: 'Dividindo 11 por 5, qual é o resto?',
      o: [],
      d: [
        'Quantos grupos inteiros de 5 cabem em 11?',
        '2 grupos de 5 são 10. Quanto falta para 11?',
      ],
      e: '2 grupos de 5 são 10. 11 − 10 = 1.',
      m: 'O resto é menor que 5. Tire de 11 todos os grupos de 5 que couberem.',
      transfer: false,
      lab: null,
    },
    {
      i: 19,
      j: 0,
      t: 'divisibilidade',
      kind: 'numeric',
      q: 'Dividindo 19 por 6, qual é o resto?',
      o: [],
      d: [
        'Quantos grupos inteiros de 6 cabem em 19?',
        '3 grupos de 6 são 18. Quanto falta para 19?',
      ],
      e: '3 grupos de 6 são 18. 19 − 18 = 1.',
      m: 'O resto é menor que 6. Tire de 19 todos os grupos de 6 que couberem.',
      transfer: false,
      lab: null,
    },
    {
      i: 20,
      j: 0,
      t: 'divisibilidade',
      kind: 'numeric',
      q: 'Dividindo 13 por 3, qual é o resto?',
      o: [],
      d: [
        'Quantos grupos inteiros de 3 cabem em 13?',
        '4 grupos de 3 são 12. Quanto falta para 13?',
      ],
      e: '4 grupos de 3 são 12. 13 − 12 = 1.',
      m: 'O resto é menor que 3. Tire de 13 todos os grupos de 3 que couberem.',
      transfer: false,
      lab: null,
    },
    {
      i: 21,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Qual é o maior número que divide 36 e 54 sem sobra? Ele se chama máximo divisor comum (MDC).',
      n: [36, 54],
      o: [],
      d: [
        '6 divide os dois: 36 ÷ 6 = 6 e 54 ÷ 6 = 9. Que número ainda divide 6 e 9?',
        'O 3 ainda divide 6 e 9. Junte: 6 × 3.',
      ],
      e: '36 = 18 × 2 e 54 = 18 × 3. Nenhum número maior que 18 divide os dois.',
      m: 'Divida 36 e 54 por {r}. As duas contas precisam dar sem sobra.',
      transfer: false,
      lab: null,
    },
    {
      i: 22,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Qual é o maior número que divide 12 e 18 sem sobra? Ele se chama máximo divisor comum (MDC).',
      n: [12, 18],
      o: [],
      d: [
        '2 divide os dois: 12 ÷ 2 = 6 e 18 ÷ 2 = 9. Que número ainda divide 6 e 9?',
        'O 3 ainda divide 6 e 9. Junte: 2 × 3.',
      ],
      e: '12 = 6 × 2 e 18 = 6 × 3. Nenhum número maior que 6 divide os dois.',
      m: 'Divida 12 e 18 por {r}. As duas contas precisam dar sem sobra.',
      transfer: false,
      lab: null,
    },
    {
      i: 23,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Qual é o maior número que divide 18 e 27 sem sobra? Ele se chama máximo divisor comum (MDC).',
      n: [18, 27],
      o: [],
      d: [
        '3 divide os dois: 18 ÷ 3 = 6 e 27 ÷ 3 = 9. Que número ainda divide 6 e 9?',
        'O 3 ainda divide 6 e 9. Junte: 3 × 3.',
      ],
      e: '18 = 9 × 2 e 27 = 9 × 3. Nenhum número maior que 9 divide os dois.',
      m: 'Divida 18 e 27 por {r}. As duas contas precisam dar sem sobra.',
      transfer: false,
      lab: null,
    },
    {
      i: 24,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Qual é o maior número que divide 24 e 36 sem sobra? Ele se chama máximo divisor comum (MDC).',
      n: [24, 36],
      o: [],
      d: [
        '4 divide os dois: 24 ÷ 4 = 6 e 36 ÷ 4 = 9. Que número ainda divide 6 e 9?',
        'O 3 ainda divide 6 e 9. Junte: 4 × 3.',
      ],
      e: '24 = 12 × 2 e 36 = 12 × 3. Nenhum número maior que 12 divide os dois.',
      m: 'Divida 24 e 36 por {r}. As duas contas precisam dar sem sobra.',
      transfer: false,
      lab: null,
    },
    {
      i: 115,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma fita de 36 cm é cortada em 6 partes iguais. Quantos centímetros tem cada parte?',
      n: [36, 6],
      o: [],
      d: ['Cortar em partes iguais é dividir. Por quanto?', 'Que número, somado 6 vezes, dá 36?'],
      e: '36 ÷ 6 = 6. Cada parte tem 6 cm.',
      m: '6 partes de {r} cm dão {6*r} cm. A fita mede 36 cm.',
      transfer: false,
      lab: null,
    },
    {
      i: 116,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma fita de 12 cm é cortada em 6 partes iguais. Quantos centímetros tem cada parte?',
      n: [12, 6],
      o: [],
      d: ['Cortar em partes iguais é dividir. Por quanto?', 'Que número, somado 6 vezes, dá 12?'],
      e: '12 ÷ 6 = 2. Cada parte tem 2 cm.',
      m: '6 partes de {r} cm dão {6*r} cm. A fita mede 12 cm.',
      transfer: false,
      lab: null,
    },
    {
      i: 117,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma fita de 18 cm é cortada em 6 partes iguais. Quantos centímetros tem cada parte?',
      n: [18, 6],
      o: [],
      d: ['Cortar em partes iguais é dividir. Por quanto?', 'Que número, somado 6 vezes, dá 18?'],
      e: '18 ÷ 6 = 3. Cada parte tem 3 cm.',
      m: '6 partes de {r} cm dão {6*r} cm. A fita mede 18 cm.',
      transfer: false,
      lab: null,
    },
    {
      i: 118,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma fita de 24 cm é cortada em 6 partes iguais. Quantos centímetros tem cada parte?',
      n: [24, 6],
      o: [],
      d: ['Cortar em partes iguais é dividir. Por quanto?', 'Que número, somado 6 vezes, dá 24?'],
      e: '24 ÷ 6 = 4. Cada parte tem 4 cm.',
      m: '6 partes de {r} cm dão {6*r} cm. A fita mede 24 cm.',
      transfer: false,
      lab: null,
    },
    {
      i: 154,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: '6 metros são quantos centímetros?',
      o: [],
      d: [
        'Quantos centímetros cabem em 1 metro?',
        '1 metro tem 100 cm. Some 100 uma vez para cada um dos 6 metros.',
      ],
      e: '1 metro tem 100 cm: 6 × 100 = 600 cm.',
      m: '1 metro tem 100 cm. Conte 100 para cada um dos 6 metros.',
      transfer: false,
      lab: null,
    },
    {
      i: 155,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: '2 metros são quantos centímetros?',
      o: [],
      d: [
        'Quantos centímetros cabem em 1 metro?',
        '1 metro tem 100 cm. Some 100 uma vez para cada um dos 2 metros.',
      ],
      e: '1 metro tem 100 cm: 2 × 100 = 200 cm.',
      m: '1 metro tem 100 cm. Conte 100 para cada um dos 2 metros.',
      transfer: false,
      lab: null,
    },
    {
      i: 156,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: '3 metros são quantos centímetros?',
      o: [],
      d: [
        'Quantos centímetros cabem em 1 metro?',
        '1 metro tem 100 cm. Some 100 uma vez para cada um dos 3 metros.',
      ],
      e: '1 metro tem 100 cm: 3 × 100 = 300 cm.',
      m: '1 metro tem 100 cm. Conte 100 para cada um dos 3 metros.',
      transfer: false,
      lab: null,
    },
    {
      i: 157,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: '4 metros são quantos centímetros?',
      o: [],
      d: [
        'Quantos centímetros cabem em 1 metro?',
        '1 metro tem 100 cm. Some 100 uma vez para cada um dos 4 metros.',
      ],
      e: '1 metro tem 100 cm: 4 × 100 = 400 cm.',
      m: '1 metro tem 100 cm. Conte 100 para cada um dos 4 metros.',
      transfer: false,
      lab: null,
    },
    {
      i: 130,
      j: 0,
      t: 'porcentagem',
      kind: 'numeric',
      q: 'Quanto é 25% de 120?',
      o: [],
      d: ['50% de 120 é a metade: 60. E 25%?', '25% é a metade de 50%. Divida 60 por 2.'],
      e: '25% é um quarto: 120 ÷ 4 = 30.',
      m: '25% é um quarto. Quatro partes de {r} dão {4*r}, e não 120.',
      transfer: false,
      lab: null,
    },
    {
      i: 131,
      j: 0,
      t: 'porcentagem',
      kind: 'numeric',
      q: 'Quanto é 25% de 40?',
      o: [],
      d: ['50% de 40 é a metade: 20. E 25%?', '25% é a metade de 50%. Divida 20 por 2.'],
      e: '25% é um quarto: 40 ÷ 4 = 10.',
      m: '25% é um quarto. Quatro partes de {r} dão {4*r}, e não 40.',
      transfer: false,
      lab: null,
    },
    {
      i: 132,
      j: 0,
      t: 'porcentagem',
      kind: 'numeric',
      q: 'Quanto é 25% de 60?',
      o: [],
      d: ['50% de 60 é a metade: 30. E 25%?', '25% é a metade de 50%. Divida 30 por 2.'],
      e: '25% é um quarto: 60 ÷ 4 = 15.',
      m: '25% é um quarto. Quatro partes de {r} dão {4*r}, e não 60.',
      transfer: false,
      lab: null,
    },
    {
      i: 133,
      j: 0,
      t: 'porcentagem',
      kind: 'numeric',
      q: 'Quanto é 25% de 80?',
      o: [],
      d: ['50% de 80 é a metade: 40. E 25%?', '25% é a metade de 50%. Divida 40 por 2.'],
      e: '25% é um quarto: 80 ÷ 4 = 20.',
      m: '25% é um quarto. Quatro partes de {r} dão {4*r}, e não 80.',
      transfer: false,
      lab: null,
    },
    {
      i: 6,
      j: 0,
      t: '6',
      kind: 'lab',
      q: 'O 100% vale {base}. Quanto valem {percent}%? Se você mexer no controle, a resposta muda junto.',
      o: [],
      d: [
        '1% de {base} é {base} ÷ 100. Quanto dá?',
        '1% de {base} é {base/100}. Agora faça {percent} vezes isso.',
      ],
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
      label: 'Quanto vale?',
      transfer: false,
    },
    {
      i: 6,
      j: 0,
      t: '6',
      kind: 'lab',
      q: 'O 100% vale {base}. Quanto valem {percent}%? Se você mexer no controle, a resposta muda junto.',
      o: [],
      d: [
        '1% de {base} é {base} ÷ 100. Quanto dá?',
        '1% de {base} é {base/100}. Agora faça {percent} vezes isso.',
      ],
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
      label: 'Quanto vale?',
      transfer: true,
    },
    {
      i: 5,
      j: 0,
      t: '5',
      kind: 'lab',
      q: 'O 100% vale {base}. Quanto valem {percent}%? Olhe na barra se passa de 100%.',
      o: [],
      d: [
        '100% valem {base}. Quanto valem os outros {percent-100}%?',
        '1% de {base} é {base/100}. Agora faça {percent} vezes isso.',
      ],
      lab: {
        base: 200,
        percent: 150,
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
      label: 'Quanto vale?',
      transfer: false,
    },
    {
      i: 5,
      j: 0,
      t: '5',
      kind: 'lab',
      q: 'O 100% vale {base}. Quanto valem {percent}%? Olhe na barra se passa de 100%.',
      o: [],
      d: [
        '100% valem {base}. Quanto valem os outros {percent-100}%?',
        '1% de {base} é {base/100}. Agora faça {percent} vezes isso.',
      ],
      lab: {
        base: 300,
        percent: 150,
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
      label: 'Quanto vale?',
      transfer: true,
    },
    {
      i: 3,
      j: 0,
      t: '3',
      kind: 'numeric',
      q: '5 cadernos iguais custam R$ 40. Quantos reais custam 8 desses cadernos?',
      o: [],
      d: [
        'Quanto custa 1 caderno? Divida 40 por 5.',
        'Cada caderno custa R$ 8. Agora são 8 cadernos.',
      ],
      e: '1 caderno custa 40 ÷ 5 = 8 reais. 8 cadernos custam 8 × 8 = 64 reais.',
      m: 'Se 8 cadernos custassem R$ {r}, cada um sairia por R$ {r/8}. Quanto custa cada um na conta dos 5?',
      transfer: false,
      lab: null,
    },
    {
      i: 3,
      j: 1,
      t: '3',
      kind: 'choice',
      q: 'Uma torneira enche 30 litros em 6 minutos. No mesmo ritmo, quantos litros ela enche em 15 minutos?',
      o: ['45 litros', '75 litros', '39 litros'],
      d: [
        '30 litros em 6 minutos: quantos litros saem em 1 minuto?',
        'Saem 5 litros por minuto. E em 15 minutos?',
      ],
      e: '30 ÷ 6 = 5 litros por minuto. 5 × 15 = 75 litros.',
      transfer: false,
      lab: null,
    },
    {
      i: 3,
      j: 2,
      t: '3',
      kind: 'numeric',
      q: '3 kg de laranja custam R$ 18. Quantos reais custa 1 kg?',
      o: [],
      d: ['1 kg custa mais ou menos que R$ 18?', 'Reparta R$ 18 em 3 partes iguais.'],
      e: '18 ÷ 3 = 6. Cada quilo custa R$ 6.',
      m: 'Se 1 kg custasse R$ {r}, 3 kg custariam R$ {3*r}. Eles custam R$ 18.',
      transfer: false,
      lab: null,
    },
    {
      i: 3,
      j: 3,
      t: '3',
      kind: 'choice',
      q: 'y é sempre o mesmo número de vezes x: eles são diretamente proporcionais. Se x = 4, y = 20. Quanto é y se x = 7?',
      n: [20, 4, 7],
      o: ['23', '35', '28'],
      d: ['De 4 para 20: por quanto se multiplica?', 'y é 5 vezes x. Agora use x = 7.'],
      e: '20 ÷ 4 = 5: y é 5 vezes x. Com x = 7, y = 5 × 7 = 35.',
      transfer: false,
      lab: null,
    },
    {
      i: 3,
      j: 4,
      t: '3',
      kind: 'choice',
      q: 'Na proporção direta, dobrar uma medida dobra a outra. Em qual destas situações isso NÃO acontece?',
      o: [
        'Idade de uma pessoa e sua altura',
        'Quantidade de litros e preço da gasolina',
        'Número de páginas iguais e tempo de impressão',
      ],
      d: [
        'Aos 6 anos, 1,16 m. Aos 12 anos, 1,54 m. A altura dobrou?',
        'Compare os três exemplos do quadro. Em qual a segunda medida não dobrou?',
      ],
      e: 'Dos 6 aos 12 anos, a idade dobra, mas a altura vai de 1,16 m para 1,54 m. Não dobra.',
      transfer: false,
      lab: null,
    },
    {
      i: 3,
      j: 5,
      t: '3',
      kind: 'numeric',
      q: 'Uma impressora faz 45 páginas em 3 minutos. Quantas páginas ela faz em 8 minutos?',
      o: [],
      d: [
        '45 páginas em 3 minutos: quantas saem em 1 minuto?',
        'Saem 15 por minuto. E em 8 minutos?',
      ],
      e: '45 ÷ 3 = 15 páginas por minuto. 15 × 8 = 120 páginas.',
      m: 'Com {r} páginas em 8 minutos, sairiam {r/8} por minuto. Compare com 45 páginas em 3 minutos.',
      transfer: false,
      lab: null,
    },
    {
      i: 3,
      j: 6,
      t: '3',
      kind: 'choice',
      q: 'Num mapa, 2 cm valem 50 km. Duas cidades estão a 7 cm uma da outra no mapa. Qual é a distância de verdade?',
      o: ['350 km', '175 km', '55 km'],
      d: ['2 cm valem 50 km. Quanto vale 1 cm?', '1 cm vale 25 km. E 7 cm?'],
      e: '1 cm vale 50 ÷ 2 = 25 km. 7 × 25 = 175 km.',
      transfer: false,
      lab: null,
    },
    {
      i: 3,
      j: 7,
      t: '3',
      kind: 'numeric',
      q: 'Para pintar 4 m² de parede, gastam-se 600 mL de tinta. Quantos mL são precisos para 10 m²?',
      o: [],
      d: ['600 mL para 4 m²: quanta tinta vai em 1 m²?', 'São 150 mL em 1 m². E em 10 m²?'],
      e: '600 ÷ 4 = 150 mL em 1 m². 150 × 10 = 1.500 mL.',
      m: 'Com {r} mL para 10 m², iriam {r/10} mL em cada m². Compare com 600 mL para 4 m².',
      transfer: false,
      lab: null,
    },
    {
      i: 134,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Cada pacote tem 6 peças claras e 4 escuras. Se há 12 claras, quantas escuras há?',
      n: [6, 4, 12],
      o: [],
      d: ['Em quantos pacotes cabem 12 peças claras?', 'São 2 pacotes. Cada um tem 4 escuras.'],
      e: '12 claras são 2 pacotes. 2 pacotes têm 2 × 4 = 8 escuras. A razão continua 6 para 4.',
      m: '1 pacote tem 4 escuras. Com 12 claras, quantos pacotes são?',
      transfer: false,
      lab: null,
    },
    {
      i: 135,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Cada pacote tem 2 peças claras e 5 escuras. Se há 4 claras, quantas escuras há?',
      n: [2, 5, 4],
      o: [],
      d: ['Em quantos pacotes cabem 4 peças claras?', 'São 2 pacotes. Cada um tem 5 escuras.'],
      e: '4 claras são 2 pacotes. 2 pacotes têm 2 × 5 = 10 escuras.',
      m: '1 pacote tem 5 escuras. Com 4 claras, quantos pacotes são?',
      transfer: false,
      lab: null,
    },
    {
      i: 136,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Cada pacote tem 3 peças claras e 6 escuras. Se há 6 claras, quantas escuras há?',
      n: [3, 6, 6],
      o: [],
      d: ['Em quantos pacotes cabem 6 peças claras?', 'São 2 pacotes. Cada um tem 6 escuras.'],
      e: '6 claras são 2 pacotes. 2 pacotes têm 2 × 6 = 12 escuras.',
      m: '1 pacote tem 6 escuras. Com 6 claras, quantos pacotes são?',
      transfer: false,
      lab: null,
    },
    {
      i: 137,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Cada pacote tem 4 peças claras e 3 escuras. Se há 8 claras, quantas escuras há?',
      n: [4, 3, 8],
      o: [],
      d: ['Em quantos pacotes cabem 8 peças claras?', 'São 2 pacotes. Cada um tem 3 escuras.'],
      e: '8 claras são 2 pacotes. 2 pacotes têm 2 × 3 = 6 escuras.',
      m: '1 pacote tem 3 escuras. Com 8 claras, quantos pacotes são?',
      transfer: false,
      lab: null,
    },
    {
      i: 7,
      j: 0,
      t: '7',
      kind: 'lab',
      q: 'Um carro anda {base} km em {partA|hora|horas}, sempre na mesma velocidade. Quantos quilômetros ele anda em cada hora?',
      o: [],
      d: [
        'Em {partA|hora|horas} são {base} km. Em 1 hora é mais ou menos que isso?',
        'Reparta os {base} km pelo tempo: {base} ÷ {partA}.',
      ],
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
      label: 'Quantos quilômetros em cada hora?',
      transfer: false,
    },
    {
      i: 7,
      j: 0,
      t: '7',
      kind: 'lab',
      q: 'Um carro anda {base} km em {partA|hora|horas}, sempre na mesma velocidade. Quantos quilômetros ele anda em cada hora?',
      o: [],
      d: [
        'Em {partA|hora|horas} são {base} km. Em 1 hora é mais ou menos que isso?',
        'Reparta os {base} km pelo tempo: {base} ÷ {partA}.',
      ],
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
      label: 'Quantos quilômetros em cada hora?',
      transfer: true,
    },
    {
      i: 8,
      j: 0,
      t: '8',
      kind: 'lab',
      q: 'Um carro anda {base} km com {partA|litro|litros} de combustível. Quantos quilômetros ele anda com 1 litro?',
      o: [],
      d: [
        'Com {partA|litro|litros} são {base} km. Com 1 litro é mais ou menos que isso?',
        'Reparta os {base} km pelos litros: {base} ÷ {partA}.',
      ],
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
      label: 'Quantos quilômetros com 1 litro?',
      transfer: false,
    },
    {
      i: 8,
      j: 0,
      t: '8',
      kind: 'lab',
      q: 'Um carro anda {base} km com {partA|litro|litros} de combustível. Quantos quilômetros ele anda com 1 litro?',
      o: [],
      d: [
        'Com {partA|litro|litros} são {base} km. Com 1 litro é mais ou menos que isso?',
        'Reparta os {base} km pelos litros: {base} ÷ {partA}.',
      ],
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
      label: 'Quantos quilômetros com 1 litro?',
      transfer: true,
    },
    {
      i: 57,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Uma figura tem um lado de 6 cm. Na ampliação, tudo fica 3 vezes maior. Quanto mede esse lado agora?',
      n: [6, 3],
      o: [],
      d: ['3 vezes maior: é somar 3 ou multiplicar por 3?', 'Junte 3 pedaços de 6 cm.'],
      e: 'Tudo é multiplicado por 3: 6 × 3 = 18 cm.',
      m: 'Quantas vezes 6 cabe no seu {r}? Precisa caber 3 vezes.',
      transfer: false,
      lab: null,
    },
    {
      i: 58,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Uma figura tem um lado de 2 cm. Na ampliação, tudo fica 3 vezes maior. Quanto mede esse lado agora?',
      n: [2, 3],
      o: [],
      d: ['3 vezes maior: é somar 3 ou multiplicar por 3?', 'Junte 3 pedaços de 2 cm.'],
      e: 'Tudo é multiplicado por 3: 2 × 3 = 6 cm.',
      m: 'Quantas vezes 2 cabe no seu {r}? Precisa caber 3 vezes.',
      transfer: false,
      lab: null,
    },
    {
      i: 59,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Uma figura tem um lado de 3 cm. Na ampliação, tudo fica 3 vezes maior. Quanto mede esse lado agora?',
      n: [3, 3],
      o: [],
      d: ['3 vezes maior: é somar 3 ou multiplicar por 3?', 'Junte 3 pedaços de 3 cm.'],
      e: 'Tudo é multiplicado por 3: 3 × 3 = 9 cm.',
      m: 'Quantas vezes 3 cabe no seu {r}? Precisa caber 3 vezes.',
      transfer: false,
      lab: null,
    },
    {
      i: 60,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Uma figura tem um lado de 4 cm. Na ampliação, tudo fica 3 vezes maior. Quanto mede esse lado agora?',
      n: [4, 3],
      o: [],
      d: ['3 vezes maior: é somar 3 ou multiplicar por 3?', 'Junte 3 pedaços de 4 cm.'],
      e: 'Tudo é multiplicado por 3: 4 × 3 = 12 cm.',
      m: 'Quantas vezes 4 cabe no seu {r}? Precisa caber 3 vezes.',
      transfer: false,
      lab: null,
    },
    {
      i: 10,
      j: 0,
      t: '10',
      kind: 'lab',
      q: 'Um retângulo mede {sideA} de largura e {sideB} de altura. Os dois lados são multiplicados por {scale}. Qual é a nova largura?',
      o: [],
      d: [
        'O lado de {sideA} é multiplicado por {scale}. Que conta é essa?',
        'A largura é {sideA}. Faça {sideA} × {scale}.',
      ],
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
      label: 'Qual é a nova largura?',
      transfer: false,
    },
    {
      i: 10,
      j: 0,
      t: '10',
      kind: 'lab',
      q: 'Um retângulo mede {sideA} de largura e {sideB} de altura. Os dois lados são multiplicados por {scale}. Qual é a nova largura?',
      o: [],
      d: [
        'O lado de {sideA} é multiplicado por {scale}. Que conta é essa?',
        'A largura é {sideA}. Faça {sideA} × {scale}.',
      ],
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
      label: 'Qual é a nova largura?',
      transfer: true,
    },
    {
      i: 11,
      j: 0,
      t: '11',
      kind: 'lab',
      q: 'O retângulo mede {sideA} por {sideB}. A cópia usa o fator {scale} nos dois lados. Qual é a largura da cópia?',
      o: [],
      d: [
        'O lado de {sideA} é multiplicado por {scale}. Que conta é essa?',
        'A largura é {sideA}. Faça {sideA} × {scale}.',
      ],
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
      label: 'Qual é a largura da cópia?',
      transfer: false,
    },
    {
      i: 11,
      j: 0,
      t: '11',
      kind: 'lab',
      q: 'O retângulo mede {sideA} por {sideB}. A cópia usa o fator {scale} nos dois lados. Qual é a largura da cópia?',
      o: [],
      d: [
        'O lado de {sideA} é multiplicado por {scale}. Que conta é essa?',
        'A largura é {sideA}. Faça {sideA} × {scale}.',
      ],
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
      label: 'Qual é a largura da cópia?',
      transfer: true,
    },
    {
      i: 1,
      j: 0,
      t: '1',
      kind: 'choice',
      q: 'Um número somado ao seu dobro dá 27. Se o número é x, qual equação diz isso?',
      o: ['x + 2 = 27', 'x + 2x = 27', '2x = 27'],
      d: [
        'Se o número é x, como se escreve o dobro dele?',
        'O dobro é 2x. Some o número com o dobro.',
      ],
      e: 'O número é x e o dobro é 2x. Somados: x + 2x = 27.',
      transfer: false,
      lab: null,
    },
    {
      i: 1,
      j: 1,
      t: '1',
      kind: 'numeric',
      q: 'x + 15 = 42. Quanto vale x?',
      o: [],
      d: ['Que número, com mais 15, dá 42?', 'Tire 15 dos dois lados.'],
      e: 'Tirando 15 dos dois lados: x = 42 − 15 = 27.',
      m: 'Com x = {r}, o lado esquerdo dá {r+15}. Ele precisa dar 42.',
      transfer: false,
      lab: null,
    },
    {
      i: 1,
      j: 2,
      t: '1',
      kind: 'choice',
      q: 'Debinha tem o triplo da idade do primo. Se o primo tem i anos, qual é a idade de Debinha?',
      o: ['3i', 'i + 3', 'i ÷ 3'],
      d: [
        'Se o primo tivesse 4 anos, quantos teria Debinha?',
        'Com 4 anos, seriam 3 × 4. Agora troque o 4 por i.',
      ],
      e: 'O triplo é 3 vezes: 3 × i, que se escreve 3i.',
      transfer: false,
      lab: null,
    },
    {
      i: 1,
      j: 3,
      t: '1',
      kind: 'numeric',
      q: '6y = 84. Quanto vale y?',
      o: [],
      d: ['6y quer dizer 6 × y. Que número, vezes 6, dá 84?', 'Divida os dois lados por 6.'],
      e: 'Dividindo os dois lados por 6: y = 84 ÷ 6 = 14.',
      m: 'Com y = {r}, 6 × y dá {6*r}. Precisa dar 84.',
      transfer: false,
      lab: null,
    },
    {
      i: 1,
      j: 4,
      t: '1',
      kind: 'choice',
      q: 'Qual valor de x deixa verdadeira a conta 4x − 7 = 21?',
      o: ['3,5', '7', '5'],
      d: ['Troque x por um dos números e faça 4 × x − 7.', 'Some 7 dos dois lados: 4x = 28.'],
      e: 'Somando 7 dos dois lados: 4x = 28. Então x = 7. Confira: 4 × 7 − 7 = 21.',
      transfer: false,
      lab: null,
    },
    {
      i: 1,
      j: 5,
      t: '1',
      kind: 'numeric',
      q: 'O perímetro (o contorno) de um quadrado mede 52 cm. Quantos centímetros tem cada lado?',
      o: [],
      d: ['Quantos lados iguais tem um quadrado?', 'São 4 lados iguais. Divida 52 por 4.'],
      e: 'São 4 lados iguais: 52 ÷ 4 = 13 cm.',
      m: '4 lados de {r} cm dão {4*r} cm. O contorno mede 52 cm.',
      transfer: false,
      lab: null,
    },
    {
      i: 1,
      j: 6,
      t: '1',
      kind: 'choice',
      q: 'Um táxi cobra R$ 5 fixos e mais R$ 2 por quilômetro. Que expressão, ou seja, que conta com letra, dá o preço de k quilômetros?',
      o: ['5 + 2k', '7k', '2 + 5k'],
      d: [
        'Quanto custam 3 quilômetros? Faça a conta com números.',
        'Com 3 km: 5 + 2 × 3. Agora troque o 3 por k.',
      ],
      e: 'Os R$ 5 são pagos uma vez. Os R$ 2 são pagos em cada quilômetro: 5 + 2k.',
      transfer: false,
      lab: null,
    },
    {
      i: 1,
      j: 7,
      t: '1',
      kind: 'choice',
      q: 'Resolva a equação 3(x + 2) = 24. Quanto vale x?',
      o: ['6', '8', '22'],
      d: [
        '3 vezes alguma coisa dá 24. Quanto vale essa coisa?',
        'x + 2 vale 8. Quanto falta tirar?',
      ],
      e: 'Dividindo por 3: x + 2 = 8. Tirando 2: x = 6.',
      transfer: false,
      lab: null,
    },
    {
      i: 33,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: '3x + 6 = 18. Quanto vale x?',
      o: [],
      d: ['Tire 6 dos dois lados. Quanto vale 3x?', '3x vale 12. Divida por 3.'],
      e: 'Tirando 6: 3x = 12. Dividindo por 3: x = 4. Confira: 3 × 4 + 6 = 18.',
      m: 'Com x = {r}, o lado esquerdo dá {3*r+6}. Ele precisa dar 18.',
      transfer: false,
      lab: null,
    },
    {
      i: 34,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: '3x + 2 = 17. Quanto vale x?',
      o: [],
      d: ['Tire 2 dos dois lados. Quanto vale 3x?', '3x vale 15. Divida por 3.'],
      e: 'Tirando 2: 3x = 15. Dividindo por 3: x = 5. Confira: 3 × 5 + 2 = 17.',
      m: 'Com x = {r}, o lado esquerdo dá {3*r+2}. Ele precisa dar 17.',
      transfer: false,
      lab: null,
    },
    {
      i: 35,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: '3x + 3 = 21. Quanto vale x?',
      o: [],
      d: ['Tire 3 dos dois lados. Quanto vale 3x?', '3x vale 18. Divida por 3.'],
      e: 'Tirando 3: 3x = 18. Dividindo por 3: x = 6. Confira: 3 × 6 + 3 = 21.',
      m: 'Com x = {r}, o lado esquerdo dá {3*r+3}. Ele precisa dar 21.',
      transfer: false,
      lab: null,
    },
    {
      i: 36,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: '3x + 4 = 13. Quanto vale x?',
      o: [],
      d: ['Tire 4 dos dois lados. Quanto vale 3x?', '3x vale 9. Divida por 3.'],
      e: 'Tirando 4: 3x = 9. Dividindo por 3: x = 3. Confira: 3 × 3 + 4 = 13.',
      m: 'Com x = {r}, o lado esquerdo dá {3*r+4}. Ele precisa dar 13.',
      transfer: false,
      lab: null,
    },
    {
      i: 95,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'numeric',
      q: 'Neste quadrado mágico, cada linha, coluna e diagonal soma 15. A primeira linha tem 8 e 1. Que número falta nela?',
      o: [],
      d: ['Some os dois números que já estão na linha: 8 + 1.', '8 + 1 = 9. Quanto falta para 15?'],
      e: '8 + 1 = 9. Para chegar a 15, faltam 6.',
      m: 'Com {r}, a linha soma {r+9}. Ela precisa somar 15.',
      transfer: false,
      lab: null,
    },
    {
      i: 96,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'numeric',
      q: 'Neste quadrado mágico, cada linha, coluna e diagonal soma 18. A primeira linha tem 8 e 1. Que número falta nela?',
      o: [],
      d: ['Some os dois números que já estão na linha: 8 + 1.', '8 + 1 = 9. Quanto falta para 18?'],
      e: '8 + 1 = 9. Para chegar a 18, faltam 9.',
      m: 'Com {r}, a linha soma {r+9}. Ela precisa somar 18.',
      transfer: false,
      lab: null,
    },
    {
      i: 97,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'numeric',
      q: 'Neste quadrado mágico, cada linha, coluna e diagonal soma 21. A primeira linha tem 8 e 3. Que número falta nela?',
      o: [],
      d: [
        'Some os dois números que já estão na linha: 8 + 3.',
        '8 + 3 = 11. Quanto falta para 21?',
      ],
      e: '8 + 3 = 11. Para chegar a 21, faltam 10.',
      m: 'Com {r}, a linha soma {r+11}. Ela precisa somar 21.',
      transfer: false,
      lab: null,
    },
    {
      i: 98,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'numeric',
      q: 'Neste quadrado mágico, cada linha, coluna e diagonal soma 24. A primeira linha tem 9 e 4. Que número falta nela?',
      o: [],
      d: [
        'Some os dois números que já estão na linha: 9 + 4.',
        '9 + 4 = 13. Quanto falta para 24?',
      ],
      e: '9 + 4 = 13. Para chegar a 24, faltam 11.',
      m: 'Com {r}, a linha soma {r+13}. Ela precisa somar 24.',
      transfer: false,
      lab: null,
    },
    {
      i: 87,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'x + y = 16 e x − y = 4. Quanto vale x?',
      o: [],
      d: ['Some as duas contas: o y some, e sobra 2x = 16 + 4.', '2x = 20. Quanto é x?'],
      e: 'Somando as duas contas: 2x = 20, então x = 10. E y = 6. Confira: 10 − 6 = 4.',
      m: 'Com x = {r}, a soma pede y = {16-r} e a diferença pede y = {r-4}. O y tem de ser o mesmo.',
      transfer: false,
      lab: null,
    },
    {
      i: 88,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'x + y = 9 e x − y = 5. Quanto vale x?',
      o: [],
      d: ['Some as duas contas: o y some, e sobra 2x = 9 + 5.', '2x = 14. Quanto é x?'],
      e: 'Somando as duas contas: 2x = 14, então x = 7. E y = 2. Confira: 7 − 2 = 5.',
      m: 'Com x = {r}, a soma pede y = {9-r} e a diferença pede y = {r-5}. O y tem de ser o mesmo.',
      transfer: false,
      lab: null,
    },
    {
      i: 89,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'x + y = 12 e x − y = 6. Quanto vale x?',
      o: [],
      d: ['Some as duas contas: o y some, e sobra 2x = 12 + 6.', '2x = 18. Quanto é x?'],
      e: 'Somando as duas contas: 2x = 18, então x = 9. E y = 3. Confira: 9 − 3 = 6.',
      m: 'Com x = {r}, a soma pede y = {12-r} e a diferença pede y = {r-6}. O y tem de ser o mesmo.',
      transfer: false,
      lab: null,
    },
    {
      i: 90,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'x + y = 11 e x − y = 3. Quanto vale x?',
      o: [],
      d: ['Some as duas contas: o y some, e sobra 2x = 11 + 3.', '2x = 14. Quanto é x?'],
      e: 'Somando as duas contas: 2x = 14, então x = 7. E y = 4. Confira: 7 − 4 = 3.',
      m: 'Com x = {r}, a soma pede y = {11-r} e a diferença pede y = {r-3}. O y tem de ser o mesmo.',
      transfer: false,
      lab: null,
    },
    {
      i: 119,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: 'Uma sequência começa em 6 e aumenta de 3 em 3. Qual é o quarto termo, ou seja, o quarto número?',
      n: [6, 3, 3],
      o: [],
      d: [
        'O primeiro é 6 e o segundo é 9. Qual é o terceiro?',
        'O terceiro é 12. Dê mais um passo de 3.',
      ],
      e: '6, 9, 12, 15. Do primeiro ao quarto são 3 passos.',
      m: 'Escreva os quatro números: 6, 9 e os dois seguintes. O quarto não é {r}.',
      transfer: false,
      lab: null,
    },
    {
      i: 120,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: 'Uma sequência começa em 2 e aumenta de 3 em 3. Qual é o quarto termo, ou seja, o quarto número?',
      n: [2, 3, 3],
      o: [],
      d: [
        'O primeiro é 2 e o segundo é 5. Qual é o terceiro?',
        'O terceiro é 8. Dê mais um passo de 3.',
      ],
      e: '2, 5, 8, 11. Do primeiro ao quarto são 3 passos.',
      m: 'Escreva os quatro números: 2, 5 e os dois seguintes. O quarto não é {r}.',
      transfer: false,
      lab: null,
    },
    {
      i: 121,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: 'Uma sequência começa em 3 e aumenta de 3 em 3. Qual é o quarto termo, ou seja, o quarto número?',
      n: [3, 3, 3],
      o: [],
      d: [
        'O primeiro é 3 e o segundo é 6. Qual é o terceiro?',
        'O terceiro é 9. Dê mais um passo de 3.',
      ],
      e: '3, 6, 9, 12. Do primeiro ao quarto são 3 passos.',
      m: 'Escreva os quatro números: 3, 6 e os dois seguintes. O quarto não é {r}.',
      transfer: false,
      lab: null,
    },
    {
      i: 122,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: 'Uma sequência começa em 4 e aumenta de 3 em 3. Qual é o quarto termo, ou seja, o quarto número?',
      n: [4, 3, 3],
      o: [],
      d: [
        'O primeiro é 4 e o segundo é 7. Qual é o terceiro?',
        'O terceiro é 10. Dê mais um passo de 3.',
      ],
      e: '4, 7, 10, 13. Do primeiro ao quarto são 3 passos.',
      m: 'Escreva os quatro números: 4, 7 e os dois seguintes. O quarto não é {r}.',
      transfer: false,
      lab: null,
    },
    {
      i: 13,
      j: 0,
      t: '13',
      kind: 'lab',
      q: 'Uma sequência começa em {start} e aumenta de {step} em {step}. Qual é o {position}º número?',
      o: [],
      d: [
        'O 1º número já é {start}. Quantos passos faltam até o {position}º?',
        'São {position-1|passo|passos} de {step}. Some tudo a {start}.',
      ],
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
      label: 'Qual é o número?',
      transfer: false,
    },
    {
      i: 13,
      j: 0,
      t: '13',
      kind: 'lab',
      q: 'Uma sequência começa em {start} e aumenta de {step} em {step}. Qual é o {position}º número?',
      o: [],
      d: [
        'O 1º número já é {start}. Quantos passos faltam até o {position}º?',
        'São {position-1|passo|passos} de {step}. Some tudo a {start}.',
      ],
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
      label: 'Qual é o número?',
      transfer: true,
    },
    {
      i: 158,
      j: 0,
      t: 'calendario',
      kind: 'choice',
      q: 'Hoje é segunda-feira. Que dia da semana será daqui a 45 dias?',
      o: ['segunda-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira'],
      d: [
        'A cada 7 dias volta a ser segunda-feira. Tire de 45 todas as semanas inteiras.',
        '6 semanas são 42 dias. Ande só os dias que faltam a partir da segunda-feira.',
      ],
      e: '6 semanas são 42 dias, e é segunda-feira de novo. Faltam 3 dias: quinta-feira.',
      transfer: false,
      lab: null,
    },
    {
      i: 159,
      j: 0,
      t: 'calendario',
      kind: 'choice',
      q: 'Hoje é segunda-feira. Que dia da semana será daqui a 40 dias?',
      o: ['segunda-feira', 'sexta-feira', 'sábado', 'domingo'],
      d: [
        'A cada 7 dias volta a ser segunda-feira. Tire de 40 todas as semanas inteiras.',
        '5 semanas são 35 dias. Ande só os dias que faltam a partir da segunda-feira.',
      ],
      e: '5 semanas são 35 dias, e é segunda-feira de novo. Faltam 5 dias: sábado.',
      transfer: false,
      lab: null,
    },
    {
      i: 160,
      j: 0,
      t: 'calendario',
      kind: 'choice',
      q: 'Hoje é segunda-feira. Que dia da semana será daqui a 60 dias?',
      o: ['segunda-feira', 'quinta-feira', 'sexta-feira', 'sábado'],
      d: [
        'A cada 7 dias volta a ser segunda-feira. Tire de 60 todas as semanas inteiras.',
        '8 semanas são 56 dias. Ande só os dias que faltam a partir da segunda-feira.',
      ],
      e: '8 semanas são 56 dias, e é segunda-feira de novo. Faltam 4 dias: sexta-feira.',
      transfer: false,
      lab: null,
    },
    {
      i: 161,
      j: 0,
      t: 'calendario',
      kind: 'choice',
      q: 'Hoje é segunda-feira. Que dia da semana será daqui a 100 dias?',
      o: ['segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira'],
      d: [
        'A cada 7 dias volta a ser segunda-feira. Tire de 100 todas as semanas inteiras.',
        '14 semanas são 98 dias. Ande só os dias que faltam a partir da segunda-feira.',
      ],
      e: '14 semanas são 98 dias, e é segunda-feira de novo. Faltam 2 dias: quarta-feira.',
      transfer: false,
      lab: null,
    },
    {
      i: 91,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Uma máquina dobra o número e depois soma 4. Entrou o 6. Que número sai?',
      n: [4, 6],
      o: [],
      d: ['Primeiro a máquina dobra. Quanto é o dobro de 6?', 'O dobro é 12. Agora some 4.'],
      e: 'O dobro de 6 é 12. 12 + 4 = 16.',
      m: 'Siga a ordem: dobre o 6 e só depois some 4. Não dá {r}.',
      transfer: false,
      lab: null,
    },
    {
      i: 92,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Uma máquina dobra o número e depois soma 5. Entrou o 2. Que número sai?',
      n: [5, 2],
      o: [],
      d: ['Primeiro a máquina dobra. Quanto é o dobro de 2?', 'O dobro é 4. Agora some 5.'],
      e: 'O dobro de 2 é 4. 4 + 5 = 9.',
      m: 'Siga a ordem: dobre o 2 e só depois some 5. Não dá {r}.',
      transfer: false,
      lab: null,
    },
    {
      i: 93,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Uma máquina dobra o número e depois soma 6. Entrou o 3. Que número sai?',
      n: [6, 3],
      o: [],
      d: ['Primeiro a máquina dobra. Quanto é o dobro de 3?', 'O dobro é 6. Agora some 6.'],
      e: 'O dobro de 3 é 6. 6 + 6 = 12.',
      m: 'Siga a ordem: dobre o 3 e só depois some 6. Não dá {r}.',
      transfer: false,
      lab: null,
    },
    {
      i: 94,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Uma máquina dobra o número e depois soma 3. Entrou o 4. Que número sai?',
      n: [3, 4],
      o: [],
      d: ['Primeiro a máquina dobra. Quanto é o dobro de 4?', 'O dobro é 8. Agora some 3.'],
      e: 'O dobro de 4 é 8. 8 + 3 = 11.',
      m: 'Siga a ordem: dobre o 4 e só depois some 3. Não dá {r}.',
      transfer: false,
      lab: null,
    },
    {
      i: 61,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'f(x) = 2x + 6. Quanto vale f(4)?',
      o: [],
      d: ['f(4) quer dizer: troque o x por 4. Quanto é 2 × 4?', '2 × 4 = 8. Agora some 6.'],
      e: 'Trocando x por 4: 2 × 4 + 6 = 14.',
      m: 'Troque x por 4 em 2x + 6: 2 × 4 primeiro, e depois + 6.',
      transfer: false,
      lab: null,
    },
    {
      i: 62,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'f(x) = 2x + 2. Quanto vale f(5)?',
      o: [],
      d: ['f(5) quer dizer: troque o x por 5. Quanto é 2 × 5?', '2 × 5 = 10. Agora some 2.'],
      e: 'Trocando x por 5: 2 × 5 + 2 = 12.',
      m: 'Troque x por 5 em 2x + 2: 2 × 5 primeiro, e depois + 2.',
      transfer: false,
      lab: null,
    },
    {
      i: 63,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'f(x) = 2x + 3. Quanto vale f(6)?',
      o: [],
      d: ['f(6) quer dizer: troque o x por 6. Quanto é 2 × 6?', '2 × 6 = 12. Agora some 3.'],
      e: 'Trocando x por 6: 2 × 6 + 3 = 15.',
      m: 'Troque x por 6 em 2x + 3: 2 × 6 primeiro, e depois + 3.',
      transfer: false,
      lab: null,
    },
    {
      i: 64,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'f(x) = 2x + 4. Quanto vale f(3)?',
      o: [],
      d: ['f(3) quer dizer: troque o x por 3. Quanto é 2 × 3?', '2 × 3 = 6. Agora some 4.'],
      e: 'Trocando x por 3: 2 × 3 + 4 = 10.',
      m: 'Troque x por 3 em 2x + 4: 2 × 3 primeiro, e depois + 4.',
      transfer: false,
      lab: null,
    },
    {
      i: 37,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'Quanto é 2 elevado a 6? São 6 fatores iguais a 2, multiplicados.',
      n: [2, 6],
      o: [],
      d: [
        '2 × 2 = 4. Quantos fatores 2 ainda faltam multiplicar?',
        'Dobre uma vez para cada fator: 2, 4, 8…',
      ],
      e: '2 × 2 × 2 × 2 × 2 × 2 = 64.',
      m: 'Comece em 2 e dobre até usar 6 fatores: 2, 4, 8… Não passa por {r}.',
      transfer: false,
      lab: null,
    },
    {
      i: 38,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'Quanto é 2 elevado a 2? São 2 fatores iguais a 2, multiplicados.',
      n: [2, 2],
      o: [],
      d: ['São 2 fatores: 2 e 2. É para multiplicar.', 'Faça 2 × 2.'],
      e: '2 × 2 = 4.',
      m: 'São dois fatores: 2 × 2.',
      transfer: false,
      lab: null,
    },
    {
      i: 39,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'Quanto é 2 elevado a 3? São 3 fatores iguais a 2, multiplicados.',
      n: [2, 3],
      o: [],
      d: [
        '2 × 2 = 4. Quantos fatores 2 ainda faltam multiplicar?',
        'Dobre uma vez para cada fator: 2, 4, 8…',
      ],
      e: '2 × 2 × 2 = 8.',
      m: 'Comece em 2 e dobre até usar 3 fatores: 2, 4, 8… Não passa por {r}.',
      transfer: false,
      lab: null,
    },
    {
      i: 40,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'Quanto é 2 elevado a 4? São 4 fatores iguais a 2, multiplicados.',
      n: [2, 4],
      o: [],
      d: [
        '2 × 2 = 4. Quantos fatores 2 ainda faltam multiplicar?',
        'Dobre uma vez para cada fator: 2, 4, 8…',
      ],
      e: '2 × 2 × 2 × 2 = 16.',
      m: 'Comece em 2 e dobre até usar 4 fatores: 2, 4, 8… Não passa por {r}.',
      transfer: false,
      lab: null,
    },
    {
      i: 65,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'P(x) = x² − 6x + 4. Quanto vale P(1)?',
      o: [],
      d: [
        'Troque x por 1. Quanto valem 1² e 6 × 1?',
        'Agora faça 1 − 6 + 4, da esquerda para a direita.',
      ],
      e: 'P(1) = 1² − 6 × 1 + 4 = 1 − 6 + 4 = −1.',
      m: 'Troque x por 1 nos três pedaços: 1² = 1, 6 × 1 = 6 e 4. Olhe os sinais.',
      transfer: false,
      lab: null,
    },
    {
      i: 66,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'P(x) = x² − 2x + 5. Quanto vale P(1)?',
      o: [],
      d: [
        'Troque x por 1. Quanto valem 1² e 2 × 1?',
        'Agora faça 1 − 2 + 5, da esquerda para a direita.',
      ],
      e: 'P(1) = 1² − 2 × 1 + 5 = 1 − 2 + 5 = 4.',
      m: 'Troque x por 1 nos três pedaços: 1² = 1, 2 × 1 = 2 e 5. Olhe os sinais.',
      transfer: false,
      lab: null,
    },
    {
      i: 67,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'P(x) = x² − 3x + 6. Quanto vale P(1)?',
      o: [],
      d: [
        'Troque x por 1. Quanto valem 1² e 3 × 1?',
        'Agora faça 1 − 3 + 6, da esquerda para a direita.',
      ],
      e: 'P(1) = 1² − 3 × 1 + 6 = 1 − 3 + 6 = 4.',
      m: 'Troque x por 1 nos três pedaços: 1² = 1, 3 × 1 = 3 e 6. Olhe os sinais.',
      transfer: false,
      lab: null,
    },
    {
      i: 68,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'P(x) = x² − 4x + 3. Quanto vale P(1)?',
      o: [],
      d: [
        'Troque x por 1. Quanto valem 1² e 4 × 1?',
        'Agora faça 1 − 4 + 3, da esquerda para a direita.',
      ],
      e: 'P(1) = 1² − 4 × 1 + 3 = 1 − 4 + 3 = 0.',
      m: 'Troque x por 1 nos três pedaços: 1² = 1, 4 × 1 = 4 e 3. Olhe os sinais.',
      transfer: false,
      lab: null,
    },
    {
      i: 25,
      j: 0,
      t: 'paridade',
      kind: 'numeric',
      q: 'Dividindo 17 por 2, qual é o resto?',
      o: [],
      d: [
        'Forme pares com as 17 peças. Quantos pares inteiros dá?',
        '8 pares são 16 peças. Quantas ficam sozinhas?',
      ],
      e: '8 pares são 16 peças. Sobra 1. Por isso 17 é ímpar.',
      m: 'Ao formar pares, só podem sobrar 0 ou 1 peça.',
      transfer: false,
      lab: null,
    },
    {
      i: 26,
      j: 0,
      t: 'paridade',
      kind: 'numeric',
      q: 'Dividindo 9 por 2, qual é o resto?',
      o: [],
      d: [
        'Forme pares com as 9 peças. Quantos pares inteiros dá?',
        '4 pares são 8 peças. Quantas ficam sozinhas?',
      ],
      e: '4 pares são 8 peças. Sobra 1. Por isso 9 é ímpar.',
      m: 'Ao formar pares, só podem sobrar 0 ou 1 peça.',
      transfer: false,
      lab: null,
    },
    {
      i: 27,
      j: 0,
      t: 'paridade',
      kind: 'numeric',
      q: 'Dividindo 11 por 2, qual é o resto?',
      o: [],
      d: [
        'Forme pares com as 11 peças. Quantos pares inteiros dá?',
        '5 pares são 10 peças. Quantas ficam sozinhas?',
      ],
      e: '5 pares são 10 peças. Sobra 1. Por isso 11 é ímpar.',
      m: 'Ao formar pares, só podem sobrar 0 ou 1 peça.',
      transfer: false,
      lab: null,
    },
    {
      i: 28,
      j: 0,
      t: 'paridade',
      kind: 'numeric',
      q: 'Dividindo 13 por 2, qual é o resto?',
      o: [],
      d: [
        'Forme pares com as 13 peças. Quantos pares inteiros dá?',
        '6 pares são 12 peças. Quantas ficam sozinhas?',
      ],
      e: '6 pares são 12 peças. Sobra 1. Por isso 13 é ímpar.',
      m: 'Ao formar pares, só podem sobrar 0 ou 1 peça.',
      transfer: false,
      lab: null,
    },
    {
      i: 14,
      j: 0,
      t: '14',
      kind: 'lab',
      q: 'Forme pares com as {n} peças. A quantidade {n} é par ou ímpar?',
      o: ['par', 'ímpar'],
      d: [
        'Junte as peças de duas em duas. Sobra alguma sozinha?',
        'Se todas têm par, o número é par. Se sobra uma, é ímpar.',
      ],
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
      label: 'Par ou ímpar?',
      transfer: false,
    },
    {
      i: 14,
      j: 0,
      t: '14',
      kind: 'lab',
      q: 'Forme pares com as {n} peças. A quantidade {n} é par ou ímpar?',
      o: ['par', 'ímpar'],
      d: [
        'Junte as peças de duas em duas. Sobra alguma sozinha?',
        'Se todas têm par, o número é par. Se sobra uma, é ímpar.',
      ],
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
      label: 'Par ou ímpar?',
      transfer: true,
    },
    {
      i: 77,
      j: 0,
      t: 'invariante',
      kind: 'justification',
      rubric: [
        'Testei um total par.',
        'Testei um total ímpar.',
        'Disse que as 2 peças que saem formam um par.',
      ],
      q: 'De uma coleção, saem 2 peças. Se o total era par, ele continua par? E se era ímpar, continua ímpar?',
      n: [],
      o: [],
      d: [
        'Teste com 6 peças. Tire 2. O que era par continua par?',
        'Agora teste com 7 peças. Tire 2 e veja se ainda sobra uma sozinha.',
      ],
      e: 'Continua do mesmo jeito. As 2 peças que saem formam um par. Com 6, ficam 4: ainda é par. Com 7, ficam 5: ainda é ímpar.',
      transfer: false,
      pede: [
        {
          l: 'Havia 13 peças e saíram 2. O que ficou é par ou ímpar?',
          o: ['Par', 'Ímpar'],
          v: 'Ímpar',
          d: '13 − 2 = 11. Forme pares com 11 peças: sobra alguma?',
        },
      ],
      lab: null,
    },
    {
      i: 78,
      j: 0,
      t: 'logica',
      kind: 'choice',
      q: 'Todos os cartões de triângulo são listrados. Júlio tirou um cartão de triângulo. O que dá para dizer dele?',
      o: ['Pode não ter listras', 'É listrado', 'Não dá para saber'],
      d: [
        'A regra fala de quais cartões?',
        'A regra fala de todos os cartões de triângulo, e este é um deles.',
      ],
      e: 'Ele é listrado. A regra vale para todos os cartões de triângulo, e este é um deles.',
      transfer: false,
      lab: null,
    },
    {
      i: 111,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Numa fila de 16 pessoas, Dedé está no terceiro lugar a partir da esquerda. Quantas pessoas estão à esquerda dele?',
      n: [16],
      o: [],
      d: [
        'Quem está no primeiro e no segundo lugar?',
        'Conte só quem está à esquerda. Dedé não entra na conta.',
      ],
      e: 'À esquerda do terceiro lugar estão o primeiro e o segundo: 2 pessoas.',
      m: 'Toque no terceiro lugar da fila e conte só as pessoas à esquerda.',
      transfer: false,
      lab: null,
    },
    {
      i: 112,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Numa fila de 12 pessoas, Dedé está no terceiro lugar a partir da esquerda. Quantas pessoas estão à esquerda dele?',
      n: [12],
      o: [],
      d: [
        'Quem está no primeiro e no segundo lugar?',
        'Conte só quem está à esquerda. Dedé não entra na conta.',
      ],
      e: 'À esquerda do terceiro lugar estão o primeiro e o segundo: 2 pessoas.',
      m: 'Toque no terceiro lugar da fila e conte só as pessoas à esquerda.',
      transfer: false,
      lab: null,
    },
    {
      i: 113,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Numa fila de 13 pessoas, Dedé está no terceiro lugar a partir da esquerda. Quantas pessoas estão à esquerda dele?',
      n: [13],
      o: [],
      d: [
        'Quem está no primeiro e no segundo lugar?',
        'Conte só quem está à esquerda. Dedé não entra na conta.',
      ],
      e: 'À esquerda do terceiro lugar estão o primeiro e o segundo: 2 pessoas.',
      m: 'Toque no terceiro lugar da fila e conte só as pessoas à esquerda.',
      transfer: false,
      lab: null,
    },
    {
      i: 114,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Numa fila de 14 pessoas, Dedé está no terceiro lugar a partir da esquerda. Quantas pessoas estão à esquerda dele?',
      n: [14],
      o: [],
      d: [
        'Quem está no primeiro e no segundo lugar?',
        'Conte só quem está à esquerda. Dedé não entra na conta.',
      ],
      e: 'À esquerda do terceiro lugar estão o primeiro e o segundo: 2 pessoas.',
      m: 'Toque no terceiro lugar da fila e conte só as pessoas à esquerda.',
      transfer: false,
      lab: null,
    },
    {
      i: 29,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Você guarda 7 peças em 6 caixas. Alguma caixa fica com pelo menos quantas peças?',
      o: [],
      d: [
        'Ponha 1 peça em cada uma das 6 caixas. Quantas sobram?',
        'Sobra 1 peça. Em que caixa ela pode ir?',
      ],
      e: 'Com 1 em cada caixa, só cabem 6. A peça que sobra vai para uma caixa que já tem 1. Essa fica com 2.',
      m: 'Espalhe o máximo que der: 1 peça em cada caixa. Sobra 1 das 7.',
      transfer: false,
      lab: null,
    },
    {
      i: 30,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Você guarda 3 peças em 2 caixas. Alguma caixa fica com pelo menos quantas peças?',
      o: [],
      d: [
        'Ponha 1 peça em cada uma das 2 caixas. Quantas sobram?',
        'Sobra 1 peça. Em que caixa ela pode ir?',
      ],
      e: 'Com 1 em cada caixa, só cabem 2. A peça que sobra vai para uma caixa que já tem 1. Essa fica com 2.',
      m: 'Espalhe o máximo que der: 1 peça em cada caixa. Sobra 1 das 3.',
      transfer: false,
      lab: null,
    },
    {
      i: 31,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Você guarda 4 peças em 3 caixas. Alguma caixa fica com pelo menos quantas peças?',
      o: [],
      d: [
        'Ponha 1 peça em cada uma das 3 caixas. Quantas sobram?',
        'Sobra 1 peça. Em que caixa ela pode ir?',
      ],
      e: 'Com 1 em cada caixa, só cabem 3. A peça que sobra vai para uma caixa que já tem 1. Essa fica com 2.',
      m: 'Espalhe o máximo que der: 1 peça em cada caixa. Sobra 1 das 4.',
      transfer: false,
      lab: null,
    },
    {
      i: 32,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Você guarda 5 peças em 4 caixas. Alguma caixa fica com pelo menos quantas peças?',
      o: [],
      d: [
        'Ponha 1 peça em cada uma das 4 caixas. Quantas sobram?',
        'Sobra 1 peça. Em que caixa ela pode ir?',
      ],
      e: 'Com 1 em cada caixa, só cabem 4. A peça que sobra vai para uma caixa que já tem 1. Essa fica com 2.',
      m: 'Espalhe o máximo que der: 1 peça em cada caixa. Sobra 1 das 5.',
      transfer: false,
      lab: null,
    },
    {
      i: 127,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Um caminho tem 4 passos para a direita e 2 para cima. Quantos passos são ao todo?',
      o: [],
      d: [
        'Conte os 4 passos para a direita. Depois continue subindo.',
        'Some os passos para a direita com os passos para cima.',
      ],
      e: '4 + 2 = 6 passos.',
      m: 'São 4 para a direita e 2 para cima. Conte de novo cada passo.',
      transfer: false,
      lab: null,
    },
    {
      i: 128,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Um caminho tem 2 passos para a direita e 2 para cima. Quantos passos são ao todo?',
      o: [],
      d: [
        'Conte os 2 passos para a direita. Depois continue subindo.',
        'Some os passos para a direita com os passos para cima.',
      ],
      e: '2 + 2 = 4 passos.',
      m: 'São 2 para a direita e 2 para cima. Conte de novo cada passo.',
      transfer: false,
      lab: null,
    },
    {
      i: 129,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Um caminho tem 3 passos para a direita e 2 para cima. Quantos passos são ao todo?',
      o: [],
      d: [
        'Conte os 3 passos para a direita. Depois continue subindo.',
        'Some os passos para a direita com os passos para cima.',
      ],
      e: '3 + 2 = 5 passos.',
      m: 'São 3 para a direita e 2 para cima. Conte de novo cada passo.',
      transfer: false,
      lab: null,
    },
    {
      i: 123,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Um cartão tem 1 símbolo e 1 moldura. Há 6 símbolos e 4 molduras. Quantos cartões diferentes dá para fazer?',
      n: [6, 4],
      o: [],
      d: [
        'Escolha um símbolo. Com quantas molduras ele combina?',
        'Cada símbolo faz 4 cartões. São 6 símbolos.',
      ],
      e: 'Cada símbolo combina com 4 molduras: 6 × 4 = 24 cartões.',
      m: 'Cada símbolo faz 4 cartões. Some isso para os 6 símbolos.',
      transfer: false,
      lab: null,
    },
    {
      i: 124,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Um cartão tem 1 símbolo e 1 moldura. Há 2 símbolos e 5 molduras. Quantos cartões diferentes dá para fazer?',
      n: [2, 5],
      o: [],
      d: [
        'Escolha um símbolo. Com quantas molduras ele combina?',
        'Cada símbolo faz 5 cartões. São 2 símbolos.',
      ],
      e: 'Cada símbolo combina com 5 molduras: 2 × 5 = 10 cartões.',
      m: 'Cada símbolo faz 5 cartões. Some isso para os 2 símbolos.',
      transfer: false,
      lab: null,
    },
    {
      i: 125,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Um cartão tem 1 símbolo e 1 moldura. Há 3 símbolos e 6 molduras. Quantos cartões diferentes dá para fazer?',
      n: [3, 6],
      o: [],
      d: [
        'Escolha um símbolo. Com quantas molduras ele combina?',
        'Cada símbolo faz 6 cartões. São 3 símbolos.',
      ],
      e: 'Cada símbolo combina com 6 molduras: 3 × 6 = 18 cartões.',
      m: 'Cada símbolo faz 6 cartões. Some isso para os 3 símbolos.',
      transfer: false,
      lab: null,
    },
    {
      i: 126,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Um cartão tem 1 símbolo e 1 moldura. Há 4 símbolos e 3 molduras. Quantos cartões diferentes dá para fazer?',
      n: [4, 3],
      o: [],
      d: [
        'Escolha um símbolo. Com quantas molduras ele combina?',
        'Cada símbolo faz 3 cartões. São 4 símbolos.',
      ],
      e: 'Cada símbolo combina com 3 molduras: 4 × 3 = 12 cartões.',
      m: 'Cada símbolo faz 3 cartões. Some isso para os 4 símbolos.',
      transfer: false,
      lab: null,
    },
    {
      i: 15,
      j: 0,
      t: '15',
      kind: 'lab',
      q: 'Uma senha tem uma letra e um número. Há {first} letras e {second} números para escolher. Quantas senhas existem?',
      o: [],
      d: [
        'Escolha uma letra. Com quantos números ela combina?',
        'Cada letra faz {second} senhas. São {first} letras.',
      ],
      lab: { kind: 'tree', first: 2, second: 3, selected: [] },
      label: 'Quantas senhas?',
      transfer: false,
    },
    {
      i: 15,
      j: 0,
      t: '15',
      kind: 'lab',
      q: 'Uma senha tem uma letra e um número. Há {first} letras e {second} números para escolher. Quantas senhas existem?',
      o: [],
      d: [
        'Escolha uma letra. Com quantos números ela combina?',
        'Cada letra faz {second} senhas. São {first} letras.',
      ],
      lab: { kind: 'tree', first: 3, second: 4, selected: [] },
      label: 'Quantas senhas?',
      transfer: true,
    },
    {
      i: 146,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Um grupo tem 10 pessoas. 6 só usam A, e as outras só usam B. Quantas usam B?',
      o: [],
      d: ['Ninguém usa os dois. Quem não usa A usa o quê?', 'Tire as 6 que usam A das 10 pessoas.'],
      e: 'Quem não usa A usa B: 10 − 6 = 4.',
      m: 'Com 6 em A e {r} em B, o grupo teria {r+6} pessoas. Ele tem 10.',
      transfer: false,
      lab: null,
    },
    {
      i: 147,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Um grupo tem 7 pessoas. 2 só usam A, e as outras só usam B. Quantas usam B?',
      o: [],
      d: ['Ninguém usa os dois. Quem não usa A usa o quê?', 'Tire as 2 que usam A das 7 pessoas.'],
      e: 'Quem não usa A usa B: 7 − 2 = 5.',
      m: 'Com 2 em A e {r} em B, o grupo teria {r+2} pessoas. Ele tem 7.',
      transfer: false,
      lab: null,
    },
    {
      i: 148,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Um grupo tem 9 pessoas. 3 só usam A, e as outras só usam B. Quantas usam B?',
      o: [],
      d: ['Ninguém usa os dois. Quem não usa A usa o quê?', 'Tire as 3 que usam A das 9 pessoas.'],
      e: 'Quem não usa A usa B: 9 − 3 = 6.',
      m: 'Com 3 em A e {r} em B, o grupo teria {r+3} pessoas. Ele tem 9.',
      transfer: false,
      lab: null,
    },
    {
      i: 149,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Um grupo tem 7 pessoas. 4 só usam A, e as outras só usam B. Quantas usam B?',
      o: [],
      d: ['Ninguém usa os dois. Quem não usa A usa o quê?', 'Tire as 4 que usam A das 7 pessoas.'],
      e: 'Quem não usa A usa B: 7 − 4 = 3.',
      m: 'Com 4 em A e {r} em B, o grupo teria {r+4} pessoas. Ele tem 7.',
      transfer: false,
      lab: null,
    },
    {
      i: 69,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Quantas duplas diferentes dá para formar com 8 pessoas?',
      o: [],
      d: [
        'Cada pessoa pode formar dupla com quantas outras?',
        '8 × 7 = 56 conta cada dupla duas vezes. O que falta fazer?',
      ],
      e: 'Cada uma das 8 pessoas forma dupla com 7. Cada dupla foi contada duas vezes: 8 × 7 ÷ 2 = 28.',
      m: 'Comece por uma pessoa e liste as duplas dela. Passe para a próxima sem repetir.',
      transfer: false,
      lab: null,
    },
    {
      i: 70,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Quantas duplas diferentes dá para formar com 4 pessoas?',
      o: [],
      d: [
        'Cada pessoa pode formar dupla com quantas outras?',
        '4 × 3 = 12 conta cada dupla duas vezes. O que falta fazer?',
      ],
      e: 'Cada uma das 4 pessoas forma dupla com 3. Cada dupla foi contada duas vezes: 4 × 3 ÷ 2 = 6.',
      m: 'Comece por uma pessoa e liste as duplas dela. Passe para a próxima sem repetir.',
      transfer: false,
      lab: null,
    },
    {
      i: 71,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Quantas duplas diferentes dá para formar com 5 pessoas?',
      o: [],
      d: [
        'Cada pessoa pode formar dupla com quantas outras?',
        '5 × 4 = 20 conta cada dupla duas vezes. O que falta fazer?',
      ],
      e: 'Cada uma das 5 pessoas forma dupla com 4. Cada dupla foi contada duas vezes: 5 × 4 ÷ 2 = 10.',
      m: 'Comece por uma pessoa e liste as duplas dela. Passe para a próxima sem repetir.',
      transfer: false,
      lab: null,
    },
    {
      i: 72,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Quantas duplas diferentes dá para formar com 6 pessoas?',
      o: [],
      d: [
        'Cada pessoa pode formar dupla com quantas outras?',
        '6 × 5 = 30 conta cada dupla duas vezes. O que falta fazer?',
      ],
      e: 'Cada uma das 6 pessoas forma dupla com 5. Cada dupla foi contada duas vezes: 6 × 5 ÷ 2 = 15.',
      m: 'Comece por uma pessoa e liste as duplas dela. Passe para a próxima sem repetir.',
      transfer: false,
      lab: null,
    },
    {
      i: 79,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: '6 pessoas escolheram azul, 4 escolheram verde e 3 escolheram rosa. Quantas responderam?',
      o: [],
      d: [
        'Junte quem escolheu azul e verde: 6 + 4.',
        '6 + 4 = 10. Falta juntar quem escolheu rosa.',
      ],
      e: '6 + 4 + 3 = 13 pessoas. Cada uma dessas quantidades se chama frequência.',
      m: 'Junte as três cores: 6, 4 e 3. Cada pessoa conta uma vez.',
      transfer: false,
      lab: null,
    },
    {
      i: 80,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: '2 pessoas escolheram azul, 5 escolheram verde e 3 escolheram rosa. Quantas responderam?',
      o: [],
      d: [
        'Junte quem escolheu azul e verde: 2 + 5.',
        '2 + 5 = 7. Falta juntar quem escolheu rosa.',
      ],
      e: '2 + 5 + 3 = 10 pessoas.',
      m: 'Junte as três cores: 2, 5 e 3. Cada pessoa conta uma vez.',
      transfer: false,
      lab: null,
    },
    {
      i: 81,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: '3 pessoas escolheram azul, 6 escolheram verde e 3 escolheram rosa. Quantas responderam?',
      o: [],
      d: [
        'Junte quem escolheu azul e verde: 3 + 6.',
        '3 + 6 = 9. Falta juntar quem escolheu rosa.',
      ],
      e: '3 + 6 + 3 = 12 pessoas.',
      m: 'Junte as três cores: 3, 6 e 3. Cada pessoa conta uma vez.',
      transfer: false,
      lab: null,
    },
    {
      i: 82,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: '4 pessoas escolheram azul, 3 escolheram verde e 3 escolheram rosa. Quantas responderam?',
      o: [],
      d: [
        'Junte quem escolheu azul e verde: 4 + 3.',
        '4 + 3 = 7. Falta juntar quem escolheu rosa.',
      ],
      e: '4 + 3 + 3 = 10 pessoas.',
      m: 'Junte as três cores: 4, 3 e 3. Cada pessoa conta uma vez.',
      transfer: false,
      lab: null,
    },
    {
      i: 73,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Numa caixa há 6 peças A e 4 peças B, todas iguais no toque. Você tira uma sem olhar. Qual é a chance de ser A? Responda com uma fração.',
      o: [],
      d: [
        'Quantas peças há na caixa, contando as duas?',
        'São 10 peças, e 6 são A. Ponha as A em cima e o total embaixo.',
      ],
      e: 'São 6 peças A em 10 peças: a chance é 6/10, que é o mesmo que 3/5.',
      m: 'Em cima vão as 6 peças A. Embaixo vão todas as peças da caixa.',
      transfer: false,
      lab: null,
    },
    {
      i: 74,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Numa caixa há 2 peças A e 5 peças B, todas iguais no toque. Você tira uma sem olhar. Qual é a chance de ser A? Responda com uma fração.',
      o: [],
      d: [
        'Quantas peças há na caixa, contando as duas?',
        'São 7 peças, e 2 são A. Ponha as A em cima e o total embaixo.',
      ],
      e: 'São 2 peças A em 7 peças: a chance é 2/7.',
      m: 'Em cima vão as 2 peças A. Embaixo vão todas as peças da caixa.',
      transfer: false,
      lab: null,
    },
    {
      i: 75,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Numa caixa há 3 peças A e 6 peças B, todas iguais no toque. Você tira uma sem olhar. Qual é a chance de ser A? Responda com uma fração.',
      o: [],
      d: [
        'Quantas peças há na caixa, contando as duas?',
        'São 9 peças, e 3 são A. Ponha as A em cima e o total embaixo.',
      ],
      e: 'São 3 peças A em 9 peças: a chance é 3/9, que é o mesmo que 1/3.',
      m: 'Em cima vão as 3 peças A. Embaixo vão todas as peças da caixa.',
      transfer: false,
      lab: null,
    },
    {
      i: 76,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Numa caixa há 4 peças A e 3 peças B, todas iguais no toque. Você tira uma sem olhar. Qual é a chance de ser A? Responda com uma fração.',
      o: [],
      d: [
        'Quantas peças há na caixa, contando as duas?',
        'São 7 peças, e 4 são A. Ponha as A em cima e o total embaixo.',
      ],
      e: 'São 4 peças A em 7 peças: a chance é 4/7.',
      m: 'Em cima vão as 4 peças A. Embaixo vão todas as peças da caixa.',
      transfer: false,
      lab: null,
    },
    {
      i: 53,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'O ponto (6, 4) anda 3 casas para a direita. Qual é o novo x, o primeiro número?',
      n: [6, 4],
      o: [],
      d: [
        'Andar para a direita muda qual número: o primeiro ou o segundo?',
        'O x era 6. Some os 3 passos.',
      ],
      e: 'Para a direita, só o x aumenta: 6 + 3 = 9. O ponto vai para (9, 4).',
      m: 'O x começa em 6. Conte 3 casas para a direita.',
      transfer: false,
      lab: null,
    },
    {
      i: 54,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'O ponto (2, 5) anda 3 casas para a direita. Qual é o novo x, o primeiro número?',
      n: [2, 5],
      o: [],
      d: [
        'Andar para a direita muda qual número: o primeiro ou o segundo?',
        'O x era 2. Some os 3 passos.',
      ],
      e: 'Para a direita, só o x aumenta: 2 + 3 = 5. O ponto vai para (5, 5).',
      m: 'O x começa em 2. Conte 3 casas para a direita.',
      transfer: false,
      lab: null,
    },
    {
      i: 55,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'O ponto (3, 6) anda 3 casas para a direita. Qual é o novo x, o primeiro número?',
      n: [3, 6],
      o: [],
      d: [
        'Andar para a direita muda qual número: o primeiro ou o segundo?',
        'O x era 3. Some os 3 passos.',
      ],
      e: 'Para a direita, só o x aumenta: 3 + 3 = 6. O ponto vai para (6, 6).',
      m: 'O x começa em 3. Conte 3 casas para a direita.',
      transfer: false,
      lab: null,
    },
    {
      i: 56,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'O ponto (4, 3) anda 3 casas para a direita. Qual é o novo x, o primeiro número?',
      n: [4, 3],
      o: [],
      d: [
        'Andar para a direita muda qual número: o primeiro ou o segundo?',
        'O x era 4. Some os 3 passos.',
      ],
      e: 'Para a direita, só o x aumenta: 4 + 3 = 7. O ponto vai para (7, 3).',
      m: 'O x começa em 4. Conte 3 casas para a direita.',
      transfer: false,
      lab: null,
    },
    {
      i: 0,
      j: 0,
      t: '0',
      kind: 'choice',
      q: 'Saindo do ponto (0, 0), você anda 3 para a direita e 4 para baixo. Em que ponto você para?',
      n: [3, 4],
      o: ['(3, −4)', '(−4, 3)', '(3, 4)'],
      d: [
        'Primeiro vem o x: direita ou esquerda. Quanto ele vale?',
        'x = 3. Para baixo, o y fica positivo ou negativo?',
      ],
      e: '3 para a direita: x = 3. 4 para baixo: y = −4. O ponto é (3, −4).',
      transfer: false,
      lab: null,
    },
    {
      i: 0,
      j: 1,
      t: '0',
      kind: 'numeric',
      q: 'O ponto (−5, 2) está a quantas casas do eixo y, a linha em pé?',
      o: [],
      d: [
        'Do ponto até a linha em pé, você anda para o lado. Qual número diz isso?',
        'O x é −5. Quantas casas são do −5 até o 0?',
      ],
      e: 'O x é −5: são 5 casas até a linha em pé. Distância não tem sinal.',
      m: 'Saia do ponto e ande só para o lado, até a linha em pé. Conte as casas.',
      transfer: false,
      lab: null,
    },
    {
      i: 0,
      j: 2,
      t: '0',
      kind: 'choice',
      q: 'Em que quadrante está o ponto (−3, −7)?',
      o: ['Segundo', 'Terceiro', 'Quarto'],
      d: [
        'x é −3: o ponto está à esquerda ou à direita do zero?',
        'Está à esquerda. y é −7: está acima ou abaixo?',
      ],
      e: 'x negativo: à esquerda. y negativo: abaixo. É o terceiro quadrante.',
      transfer: false,
      lab: null,
    },
    {
      i: 0,
      j: 3,
      t: '0',
      kind: 'numeric',
      q: 'Um ponto está na linha do eixo x, 6 casas à esquerda do (0, 0). Quanto vale o y dele?',
      n: [6],
      o: [],
      d: [
        'O ponto subiu ou desceu em relação ao (0, 0)?',
        'Ele andou só para o lado. Quanto vale o y de quem não subiu nem desceu?',
      ],
      e: 'Ele andou só para o lado. O y continua 0: o ponto é (−6, 0).',
      m: 'O y diz quanto o ponto subiu ou desceu. Este ponto andou só para o lado.',
      transfer: false,
      lab: null,
    },
    {
      i: 0,
      j: 4,
      t: '0',
      kind: 'choice',
      q: 'Um ponto tem x positivo e y negativo. Onde ele está?',
      o: ['No segundo quadrante', 'No quarto quadrante', 'No primeiro quadrante'],
      d: [
        'x positivo: à direita ou à esquerda do zero?',
        'À direita. E y negativo: acima ou abaixo?',
      ],
      e: 'À direita e abaixo do zero: é o quarto quadrante.',
      transfer: false,
      lab: null,
    },
    {
      i: 0,
      j: 5,
      t: '0',
      kind: 'numeric',
      q: 'Um ponto foi de (2, 3) até (2, 11). Quantas casas ele subiu?',
      o: [],
      d: [
        'Qual número mudou: o primeiro ou o segundo?',
        'O y foi de 3 para 11. Quantas casas são?',
      ],
      e: 'O x não mudou. O y foi de 3 para 11: 11 − 3 = 8 casas.',
      m: 'O y começou em 3 e chegou a 11. Subindo {r}, ele chegaria a {r+3}.',
      transfer: false,
      lab: null,
    },
    {
      i: 0,
      j: 6,
      t: '0',
      kind: 'choice',
      q: 'Os pontos (4, 1), (4, 5) e (4, 9) estão em que tipo de linha?',
      o: ['Em uma mesma reta vertical', 'Em uma mesma reta horizontal', 'Em uma diagonal'],
      d: [
        'O que os três pontos têm de igual?',
        'Os três têm x = 4. Só o y muda. Eles sobem ou andam para o lado?',
      ],
      e: 'Os três têm x = 4, e só o y muda. Eles ficam um em cima do outro: reta vertical.',
      transfer: false,
      lab: null,
    },
    {
      i: 0,
      j: 7,
      t: '0',
      kind: 'choice',
      q: 'Qual é o ponto médio, o que fica bem no meio, entre (2, 4) e (8, 10)?',
      o: ['(10, 14)', '(6, 6)', '(5, 7)'],
      d: ['Que número fica no meio entre 2 e 8?', 'O x é 5. Agora ache o meio entre 4 e 10.'],
      e: 'O meio de 2 e 8 é (2 + 8) ÷ 2 = 5. O meio de 4 e 10 é (4 + 10) ÷ 2 = 7. É o ponto (5, 7).',
      transfer: false,
      lab: null,
    },
    {
      i: 12,
      j: 0,
      t: '12',
      kind: 'lab',
      q: 'O ponto A está em ({start.x}, {start.y}). Em que quadrante ele está? Você pode mover o ponto.',
      o: ['I', 'II', 'III', 'IV', 'Eixo'],
      d: [
        'x é {start.x}. O ponto está à direita ou à esquerda do zero?',
        'Agora olhe o y, {start.y}: acima ou abaixo do zero?',
      ],
      lab: {
        start: { x: -2, y: 1 },
        target: { x: 2, y: 2 },
        commands: [],
        obstacles: [],
        heading: 0,
        unit: 2,
        horizontalAxis: 'x',
        recorded: [],
      },
      label: 'Onde está o ponto?',
      transfer: false,
    },
    {
      i: 12,
      j: 0,
      t: '12',
      kind: 'lab',
      q: 'O ponto A está em ({start.x}, {start.y}). Em que quadrante ele está? Você pode mover o ponto.',
      o: ['I', 'II', 'III', 'IV', 'Eixo'],
      d: [
        'x é {start.x}. O ponto está à direita ou à esquerda do zero?',
        'Agora olhe o y, {start.y}: acima ou abaixo do zero?',
      ],
      lab: {
        start: { x: -3, y: 1 },
        target: { x: 3, y: 2 },
        commands: [],
        obstacles: [],
        heading: 1,
        unit: 3,
        horizontalAxis: 'x',
        recorded: [],
      },
      label: 'Onde está o ponto?',
      transfer: true,
    },
    {
      i: 2,
      j: 0,
      t: '2',
      kind: 'choice',
      q: 'Um triângulo retângulo tem um canto reto (90°). Qual lado dele se chama hipotenusa?',
      n: [],
      o: [
        'O lado oposto ao ângulo reto, sempre o maior',
        'O lado mais curto',
        'Qualquer lado que encoste no ângulo reto',
      ],
      d: [
        'Ache o canto reto. Que lado não encosta nele?',
        'O lado que não encosta fica de frente para o canto reto. É curto ou comprido?',
      ],
      e: 'A hipotenusa fica de frente para o canto reto e é sempre o maior lado.',
      transfer: false,
      lab: null,
    },
    {
      i: 2,
      j: 1,
      t: '2',
      kind: 'numeric',
      q: 'Um triângulo retângulo tem catetos de 6 cm e 8 cm. Quantos centímetros mede a hipotenusa, o lado maior?',
      o: [],
      d: [
        'Multiplique cada lado por ele mesmo: 6 × 6 e 8 × 8. Depois some.',
        'A soma dá 100. Que número, vezes ele mesmo, dá 100?',
      ],
      e: '6² + 8² = 36 + 64 = 100. 10 × 10 = 100, então a hipotenusa mede 10 cm.',
      m: '{r} × {r} = {r*r}. Precisa dar 6² + 8² = 100.',
      transfer: false,
      lab: null,
    },
    {
      i: 2,
      j: 2,
      t: '2',
      kind: 'choice',
      q: 'Quais três medidas formam um triângulo retângulo?',
      o: ['5, 12 e 17', '5, 12 e 13', '4, 5 e 6'],
      d: [
        'No triângulo retângulo, os quadrados dos dois lados menores somam o quadrado do maior.',
        'Teste 5, 12 e 13: 25 + 144 dá quanto? E 13 × 13?',
      ],
      e: '5² + 12² = 25 + 144 = 169, e 13² = 169. As contas dão igual.',
      transfer: false,
      lab: null,
    },
    {
      i: 2,
      j: 3,
      t: '2',
      kind: 'numeric',
      q: 'Os catetos de um triângulo retângulo medem 9 e 12. Quanto mede a hipotenusa, o lado maior?',
      o: [],
      d: [
        'Multiplique cada lado por ele mesmo: 9 × 9 e 12 × 12. Depois some.',
        'A soma dá 225. Que número, vezes ele mesmo, dá 225?',
      ],
      e: '9² + 12² = 81 + 144 = 225. 15 × 15 = 225, então a hipotenusa mede 15.',
      m: '{r} × {r} = {r*r}. Precisa dar 9² + 12² = 225.',
      transfer: false,
      lab: null,
    },
    {
      i: 2,
      j: 4,
      t: '2',
      kind: 'choice',
      q: 'Num triângulo retângulo, os catetos são a e b, e a hipotenusa é c. Qual conta vale sempre?',
      o: ['a + b = c', 'a² + b² = c²', 'a² + c² = b²'],
      d: [
        'Teste com os lados 3, 4 e 5. O maior é o 5.',
        '3² + 4² = 9 + 16 = 25, e 5² = 25. Qual opção diz isso com letras?',
      ],
      e: 'O quadrado do lado maior é a soma dos quadrados dos outros dois: a² + b² = c².',
      transfer: false,
      lab: null,
    },
    {
      i: 2,
      j: 5,
      t: '2',
      kind: 'numeric',
      q: 'Um triângulo retângulo tem catetos 7 e 24. Quanto mede o contorno dele (o perímetro)?',
      o: [],
      d: [
        'Falta um lado. 7² + 24² = 49 + 576 = 625. Que número, vezes ele mesmo, dá 625?',
        'O lado que falta mede 25. Some os três lados.',
      ],
      e: '7² + 24² = 625, e 25 × 25 = 625: a hipotenusa mede 25. Contorno: 7 + 24 + 25 = 56.',
      m: 'O contorno soma três lados: 7, 24 e a hipotenusa. Quanto mede a hipotenusa?',
      transfer: false,
      lab: null,
    },
    {
      i: 2,
      j: 6,
      t: '2',
      kind: 'choice',
      q: 'Um quadrado tem lado 1. Quanto mede a diagonal dele?',
      o: ['1,5', '√2', '2'],
      d: [
        'A diagonal faz um triângulo retângulo com dois lados do quadrado. Quanto é 1² + 1²?',
        'A soma dá 2. A diagonal é o número que, vezes ele mesmo, dá 2.',
      ],
      e: '1² + 1² = 2. A diagonal é √2, perto de 1,41.',
      transfer: false,
      lab: null,
    },
    {
      i: 2,
      j: 7,
      t: '2',
      kind: 'choice',
      q: 'Um triângulo tem lados 8, 15 e 17. Como é o ângulo de frente para o lado 17?',
      o: ['Agudo, pois 17 < 8 + 15', 'Obtuso, pois 17 é o maior lado', 'Reto, pois 8² + 15² = 17²'],
      d: ['Some os quadrados dos dois menores: 8² + 15².', 'A soma dá 289. Compare com 17 × 17.'],
      e: '8² + 15² = 64 + 225 = 289, e 17² = 289. Deu igual: o ângulo é reto.',
      transfer: false,
      lab: null,
    },
    {
      i: 45,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Um triângulo retângulo tem catetos de 18 cm e 24 cm. Quantos centímetros mede a hipotenusa?',
      o: [],
      d: [
        'Multiplique cada lado por ele mesmo: 18 × 18 e 24 × 24. Depois some.',
        'A soma dá 900. Que número, vezes ele mesmo, dá 900?',
      ],
      e: '18² + 24² = 324 + 576 = 900. 30 × 30 = 900, então a hipotenusa mede 30 cm.',
      m: '{r} × {r} = {r*r}. Precisa dar 18² + 24² = 900.',
      transfer: false,
      lab: null,
    },
    {
      i: 46,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Um triângulo retângulo tem catetos de 6 cm e 8 cm. Quantos centímetros mede a hipotenusa?',
      o: [],
      d: [
        'Multiplique cada lado por ele mesmo: 6 × 6 e 8 × 8. Depois some.',
        'A soma dá 100. Que número, vezes ele mesmo, dá 100?',
      ],
      e: '6² + 8² = 36 + 64 = 100. 10 × 10 = 100, então a hipotenusa mede 10 cm.',
      m: '{r} × {r} = {r*r}. Precisa dar 6² + 8² = 100.',
      transfer: false,
      lab: null,
    },
    {
      i: 47,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Um triângulo retângulo tem catetos de 9 cm e 12 cm. Quantos centímetros mede a hipotenusa?',
      o: [],
      d: [
        'Multiplique cada lado por ele mesmo: 9 × 9 e 12 × 12. Depois some.',
        'A soma dá 225. Que número, vezes ele mesmo, dá 225?',
      ],
      e: '9² + 12² = 81 + 144 = 225. 15 × 15 = 225, então a hipotenusa mede 15 cm.',
      m: '{r} × {r} = {r*r}. Precisa dar 9² + 12² = 225.',
      transfer: false,
      lab: null,
    },
    {
      i: 48,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Um triângulo retângulo tem catetos de 12 cm e 16 cm. Quantos centímetros mede a hipotenusa?',
      o: [],
      d: [
        'Multiplique cada lado por ele mesmo: 12 × 12 e 16 × 16. Depois some.',
        'A soma dá 400. Que número, vezes ele mesmo, dá 400?',
      ],
      e: '12² + 16² = 144 + 256 = 400. 20 × 20 = 400, então a hipotenusa mede 20 cm.',
      m: '{r} × {r} = {r*r}. Precisa dar 12² + 16² = 400.',
      transfer: false,
      lab: null,
    },
    {
      i: 16,
      j: 0,
      t: '16',
      kind: 'lab',
      q: 'Um retângulo tem lados {a} e {b}. Quanto mede a diagonal? Se não der conta exata, use 3 casas depois da vírgula.',
      o: [],
      d: [
        'Faça {a} × {a} e {b} × {b}. Depois some.',
        'A soma dá {a*a+b*b}. Que número, vezes ele mesmo, dá {a*a+b*b}?',
      ],
      lab: {
        a: 3,
        b: 4,
        c: 5,
        angle: 30,
        secondAngle: 60,
        radius: 3,
        distance: 5,
        ratio: 'seno',
        law: 'cossenos',
      },
      label: 'Quanto mede a diagonal?',
      transfer: false,
    },
    {
      i: 16,
      j: 0,
      t: '16',
      kind: 'lab',
      q: 'Um retângulo tem lados {a} e {b}. Quanto mede a diagonal? Se não der conta exata, use 3 casas depois da vírgula.',
      o: [],
      d: [
        'Faça {a} × {a} e {b} × {b}. Depois some.',
        'A soma dá {a*a+b*b}. Que número, vezes ele mesmo, dá {a*a+b*b}?',
      ],
      lab: {
        a: 5,
        b: 12,
        c: 13,
        angle: 45,
        secondAngle: 60,
        radius: 4,
        distance: 8,
        ratio: 'cosseno',
        law: 'senos',
      },
      label: 'Quanto mede a diagonal?',
      transfer: true,
    },
    {
      i: 41,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um triângulo tem ângulos de 36° e 54°. Quantos graus tem o terceiro?',
      o: [],
      d: ['Some os dois ângulos: 36 + 54.', 'Os três ângulos juntos dão 180°. Quanto falta?'],
      e: '36° + 54° = 90°. Os três somam 180°: 180° − 90° = 90°.',
      m: 'Com {r}°, os três ângulos somam {r+90}°. Eles precisam somar 180°.',
      transfer: false,
      lab: null,
    },
    {
      i: 42,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um triângulo tem ângulos de 32° e 58°. Quantos graus tem o terceiro?',
      o: [],
      d: ['Some os dois ângulos: 32 + 58.', 'Os três ângulos juntos dão 180°. Quanto falta?'],
      e: '32° + 58° = 90°. Os três somam 180°: 180° − 90° = 90°.',
      m: 'Com {r}°, os três ângulos somam {r+90}°. Eles precisam somar 180°.',
      transfer: false,
      lab: null,
    },
    {
      i: 43,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um triângulo tem ângulos de 33° e 57°. Quantos graus tem o terceiro?',
      o: [],
      d: ['Some os dois ângulos: 33 + 57.', 'Os três ângulos juntos dão 180°. Quanto falta?'],
      e: '33° + 57° = 90°. Os três somam 180°: 180° − 90° = 90°.',
      m: 'Com {r}°, os três ângulos somam {r+90}°. Eles precisam somar 180°.',
      transfer: false,
      lab: null,
    },
    {
      i: 44,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um triângulo tem ângulos de 34° e 56°. Quantos graus tem o terceiro?',
      o: [],
      d: ['Some os dois ângulos: 34 + 56.', 'Os três ângulos juntos dão 180°. Quanto falta?'],
      e: '34° + 56° = 90°. Os três somam 180°: 180° − 90° = 90°.',
      m: 'Com {r}°, os três ângulos somam {r+90}°. Eles precisam somar 180°.',
      transfer: false,
      lab: null,
    },
    {
      i: 99,
      j: 0,
      t: 'poligonos',
      kind: 'numeric',
      q: 'Um polígono tem 9 lados. De um vértice (uma ponta) só, você traça todas as diagonais. Em quantos triângulos ele fica dividido?',
      o: [],
      d: [
        'Teste com 4 lados: uma diagonal faz 2 triângulos. E com 5 lados?',
        '4 lados: 2 triângulos. 5 lados: 3. Cada lado a mais faz mais um.',
      ],
      e: 'A quantidade de triângulos é sempre 2 a menos que a de lados: 9 − 2 = 7.',
      m: 'Trace as diagonais de uma ponta só e conte os triângulos no desenho.',
      transfer: false,
      lab: null,
    },
    {
      i: 100,
      j: 0,
      t: 'poligonos',
      kind: 'numeric',
      q: 'Um polígono tem 5 lados. De um vértice (uma ponta) só, você traça todas as diagonais. Em quantos triângulos ele fica dividido?',
      o: [],
      d: [
        'Teste com 4 lados: uma diagonal faz 2 triângulos. E com 5 lados?',
        '4 lados fazem 2 triângulos. Um lado a mais faz mais um.',
      ],
      e: 'A quantidade de triângulos é sempre 2 a menos que a de lados: 5 − 2 = 3.',
      m: 'Trace as diagonais de uma ponta só e conte os triângulos no desenho.',
      transfer: false,
      lab: null,
    },
    {
      i: 101,
      j: 0,
      t: 'poligonos',
      kind: 'numeric',
      q: 'Um polígono tem 6 lados. De um vértice (uma ponta) só, você traça todas as diagonais. Em quantos triângulos ele fica dividido?',
      o: [],
      d: [
        'Teste com 4 lados: uma diagonal faz 2 triângulos. E com 5 lados?',
        '4 lados: 2 triângulos. 5 lados: 3. Cada lado a mais faz mais um.',
      ],
      e: 'A quantidade de triângulos é sempre 2 a menos que a de lados: 6 − 2 = 4.',
      m: 'Trace as diagonais de uma ponta só e conte os triângulos no desenho.',
      transfer: false,
      lab: null,
    },
    {
      i: 102,
      j: 0,
      t: 'poligonos',
      kind: 'numeric',
      q: 'Um polígono tem 7 lados. De um vértice (uma ponta) só, você traça todas as diagonais. Em quantos triângulos ele fica dividido?',
      o: [],
      d: [
        'Teste com 4 lados: uma diagonal faz 2 triângulos. E com 5 lados?',
        '4 lados: 2 triângulos. 5 lados: 3. Cada lado a mais faz mais um.',
      ],
      e: 'A quantidade de triângulos é sempre 2 a menos que a de lados: 7 − 2 = 5.',
      m: 'Trace as diagonais de uma ponta só e conte os triângulos no desenho.',
      transfer: false,
      lab: null,
    },
    {
      i: 138,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um retângulo tem 6 fileiras com 4 quadradinhos em cada uma. Quantos quadradinhos cobrem ele todo?',
      o: [],
      d: [
        'Uma fileira tem 4 quadradinhos. E 2 fileiras?',
        'Conte 4 uma vez para cada uma das 6 fileiras.',
      ],
      e: '6 fileiras de 4: 6 × 4 = 24 quadradinhos. Essa é a área.',
      m: 'Conte 4 para cada fileira. São 6 fileiras.',
      transfer: false,
      lab: null,
    },
    {
      i: 139,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um retângulo tem 2 fileiras com 5 quadradinhos em cada uma. Quantos quadradinhos cobrem ele todo?',
      o: [],
      d: [
        'Uma fileira tem 5 quadradinhos. E 2 fileiras?',
        'Conte 5 uma vez para cada uma das 2 fileiras.',
      ],
      e: '2 fileiras de 5: 2 × 5 = 10 quadradinhos. Essa é a área.',
      m: 'Conte 5 para cada fileira. São 2 fileiras.',
      transfer: false,
      lab: null,
    },
    {
      i: 140,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um retângulo tem 3 fileiras com 6 quadradinhos em cada uma. Quantos quadradinhos cobrem ele todo?',
      o: [],
      d: [
        'Uma fileira tem 6 quadradinhos. E 2 fileiras?',
        'Conte 6 uma vez para cada uma das 3 fileiras.',
      ],
      e: '3 fileiras de 6: 3 × 6 = 18 quadradinhos. Essa é a área.',
      m: 'Conte 6 para cada fileira. São 3 fileiras.',
      transfer: false,
      lab: null,
    },
    {
      i: 141,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um retângulo tem 4 fileiras com 3 quadradinhos em cada uma. Quantos quadradinhos cobrem ele todo?',
      o: [],
      d: [
        'Uma fileira tem 3 quadradinhos. E 2 fileiras?',
        'Conte 3 uma vez para cada uma das 4 fileiras.',
      ],
      e: '4 fileiras de 3: 4 × 3 = 12 quadradinhos. Essa é a área.',
      m: 'Conte 3 para cada fileira. São 4 fileiras.',
      transfer: false,
      lab: null,
    },
    {
      i: 9,
      j: 0,
      t: '9',
      kind: 'lab',
      q: 'Mude quadradinhos de lugar, se quiser. Quantos quadradinhos pintados a figura tem?',
      o: [],
      d: [
        'Conte uma fileira por vez. Os totais aparecem embaixo do desenho.',
        'Some os totais das fileiras. Mudar um quadradinho de lugar não muda a soma.',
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
      label: 'Quantos quadradinhos?',
      transfer: false,
    },
    {
      i: 9,
      j: 0,
      t: '9',
      kind: 'lab',
      q: 'Mude quadradinhos de lugar, se quiser. Quantos quadradinhos pintados a figura tem?',
      o: [],
      d: [
        'Conte uma fileira por vez. Os totais aparecem embaixo do desenho.',
        'Some os totais das fileiras. Mudar um quadradinho de lugar não muda a soma.',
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
      label: 'Quantos quadradinhos?',
      transfer: true,
    },
    {
      i: 49,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'Um círculo tem raio 6. A área dele é quantas vezes π?',
      o: [],
      d: ['A área é π × raio × raio. O raio aparece quantas vezes?', 'Faça 6 × 6.'],
      e: 'Área = π × 6 × 6 = 36 × π. São 36 vezes π.',
      m: 'A área usa raio × raio. O raio é 6.',
      transfer: false,
      lab: null,
    },
    {
      i: 50,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'Um círculo tem raio 2. A área dele é quantas vezes π?',
      o: [],
      d: ['A área é π × raio × raio. O raio aparece quantas vezes?', 'Faça 2 × 2.'],
      e: 'Área = π × 2 × 2 = 4 × π. São 4 vezes π.',
      m: 'A área usa raio × raio. O raio é 2.',
      transfer: false,
      lab: null,
    },
    {
      i: 51,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'Um círculo tem raio 3. A área dele é quantas vezes π?',
      o: [],
      d: ['A área é π × raio × raio. O raio aparece quantas vezes?', 'Faça 3 × 3.'],
      e: 'Área = π × 3 × 3 = 9 × π. São 9 vezes π.',
      m: 'A área usa raio × raio. O raio é 3.',
      transfer: false,
      lab: null,
    },
    {
      i: 52,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'Um círculo tem raio 4. A área dele é quantas vezes π?',
      o: [],
      d: ['A área é π × raio × raio. O raio aparece quantas vezes?', 'Faça 4 × 4.'],
      e: 'Área = π × 4 × 4 = 16 × π. São 16 vezes π.',
      m: 'A área usa raio × raio. O raio é 4.',
      transfer: false,
      lab: null,
    },
    {
      i: 83,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Um bloco mede 6 de comprimento, 4 de largura e 2 de altura. Quantos cubinhos de lado 1 cabem nele?',
      n: [6, 4, 2],
      o: [],
      d: ['Conte a camada de baixo: 6 × 4.', 'A camada de baixo tem 24. São 2 camadas.'],
      e: 'Cada camada tem 6 × 4 = 24 cubinhos. Com 2 camadas: 48. Esse é o volume.',
      m: 'Uma camada tem 6 × 4 cubinhos. Conte as 2 camadas.',
      transfer: false,
      lab: null,
    },
    {
      i: 84,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Um bloco mede 2 de comprimento, 5 de largura e 2 de altura. Quantos cubinhos de lado 1 cabem nele?',
      n: [2, 5, 2],
      o: [],
      d: ['Conte a camada de baixo: 2 × 5.', 'A camada de baixo tem 10. São 2 camadas.'],
      e: 'Cada camada tem 2 × 5 = 10 cubinhos. Com 2 camadas: 20. Esse é o volume.',
      m: 'Uma camada tem 2 × 5 cubinhos. Conte as 2 camadas.',
      transfer: false,
      lab: null,
    },
    {
      i: 85,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Um bloco mede 3 de comprimento, 6 de largura e 2 de altura. Quantos cubinhos de lado 1 cabem nele?',
      n: [3, 6, 2],
      o: [],
      d: ['Conte a camada de baixo: 3 × 6.', 'A camada de baixo tem 18. São 2 camadas.'],
      e: 'Cada camada tem 3 × 6 = 18 cubinhos. Com 2 camadas: 36. Esse é o volume.',
      m: 'Uma camada tem 3 × 6 cubinhos. Conte as 2 camadas.',
      transfer: false,
      lab: null,
    },
    {
      i: 86,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Um bloco mede 4 de comprimento, 3 de largura e 2 de altura. Quantos cubinhos de lado 1 cabem nele?',
      n: [4, 3, 2],
      o: [],
      d: ['Conte a camada de baixo: 4 × 3.', 'A camada de baixo tem 12. São 2 camadas.'],
      e: 'Cada camada tem 4 × 3 = 12 cubinhos. Com 2 camadas: 24. Esse é o volume.',
      m: 'Uma camada tem 4 × 3 cubinhos. Conte as 2 camadas.',
      transfer: false,
      lab: null,
    },
    {
      i: 142,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Um bloco cheio tem 6 cubinhos de comprimento, 2 de largura e 2 de altura. Quantos cubinhos são?',
      o: [],
      d: [
        'Quantos cubinhos há na camada de baixo? Faça 6 × 2.',
        'A camada de baixo tem 12. Há outra igual em cima.',
      ],
      e: 'Cada camada tem 6 × 2 = 12 cubinhos. São 2 camadas: 24.',
      m: 'Conte por camadas: cada uma tem 6 × 2. Lembre dos cubinhos escondidos atrás.',
      transfer: false,
      lab: null,
    },
    {
      i: 143,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Um bloco cheio tem 2 cubinhos de comprimento, 2 de largura e 2 de altura. Quantos cubinhos são?',
      o: [],
      d: [
        'Quantos cubinhos há na camada de baixo? Faça 2 × 2.',
        'A camada de baixo tem 4. Há outra igual em cima.',
      ],
      e: 'Cada camada tem 2 × 2 = 4 cubinhos. São 2 camadas: 8.',
      m: 'Conte por camadas: cada uma tem 2 × 2. Lembre dos cubinhos escondidos atrás.',
      transfer: false,
      lab: null,
    },
    {
      i: 144,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Um bloco cheio tem 3 cubinhos de comprimento, 2 de largura e 2 de altura. Quantos cubinhos são?',
      o: [],
      d: [
        'Quantos cubinhos há na camada de baixo? Faça 3 × 2.',
        'A camada de baixo tem 6. Há outra igual em cima.',
      ],
      e: 'Cada camada tem 3 × 2 = 6 cubinhos. São 2 camadas: 12.',
      m: 'Conte por camadas: cada uma tem 3 × 2. Lembre dos cubinhos escondidos atrás.',
      transfer: false,
      lab: null,
    },
    {
      i: 145,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Um bloco cheio tem 4 cubinhos de comprimento, 2 de largura e 2 de altura. Quantos cubinhos são?',
      o: [],
      d: [
        'Quantos cubinhos há na camada de baixo? Faça 4 × 2.',
        'A camada de baixo tem 8. Há outra igual em cima.',
      ],
      e: 'Cada camada tem 4 × 2 = 8 cubinhos. São 2 camadas: 16.',
      m: 'Conte por camadas: cada uma tem 4 × 2. Lembre dos cubinhos escondidos atrás.',
      transfer: false,
      lab: null,
    },
    {
      i: 178,
      j: 0,
      t: 'oficina-pecas',
      kind: 'numeric',
      q: 'As peças têm 4, 2, 7 e 5 cubinhos. Quantos cubinhos há ao todo?',
      o: [],
      d: ['Some duas de cada vez: 4 + 2 e 7 + 5.', '6 de um lado e 12 do outro. Junte.'],
      e: '4 + 2 + 7 + 5 = 18. É o mesmo que o bloco de 3 × 3 × 2.',
      m: 'Some as quatro peças: 4, 2, 7 e 5. Não dá {r}.',
      transfer: false,
      lab: null,
    },
    {
      i: 178,
      j: 1,
      t: 'oficina-pecas',
      kind: 'pieces',
      q: 'Encha o bloco com todas as peças, sem deixar buraco e sem uma entrar na outra.',
      o: [],
      d: [
        'Comece pela peça de 7 cubinhos. Ela é a mais difícil de encaixar.',
        'Se uma peça não couber, gire ou tombe. Confira as duas camadas.',
      ],
      e: 'Há mais de um jeito de encher o bloco. O seu encheu tudo, sem buraco e sem peça por cima da outra.',
      transfer: false,
      lab: null,
    },
    {
      i: 178,
      j: 2,
      t: 'oficina-pecas',
      kind: 'justification',
      rubric: [
        'Falei de dois blocos diferentes.',
        'Disse que eles são iguais de frente.',
        'Disse de que lado dá para ver a diferença.',
      ],
      q: 'Dois blocos diferentes podem ser iguais vistos de frente? Conte um exemplo.',
      o: [],
      d: [
        'Monte uma fileira de cubos. Ponha outra igual atrás e olhe de frente.',
        'De frente não mudou nada. De que lado dá para ver a diferença?',
      ],
      e: 'Sim. Uma fileira de 2 cubos e duas fileiras iguais, uma atrás da outra, têm a mesma vista de frente. De cima ou de lado, dá para ver a diferença.',
      transfer: false,
      pede: [
        {
          l: '2 fileiras de 3 cubos têm quantos cubos?',
          v: '6',
          d: 'São 2 fileiras com 3 cubos cada uma.',
          e: [
            ['3', '3 é uma fileira só. A segunda fica escondida atrás.'],
            ['5', 'Você somou 2 + 3. São 2 fileiras de 3 cubos.'],
          ],
        },
      ],
      lab: null,
    },
  ],
  games = [
    [
      'Casas e ordens',
      [0, 1, 2],
      [3, 4],
      [5, 6, 7],
      'No número 274, o 2 e o 7 trocam de lugar e formam 724. Por que o número aumenta?',
    ],
    [
      'Trocas na soma',
      [8, 9, 10],
      [11, 12],
      [13, 14, 15],
      'Você somou as unidades e deu 16. Quanto vai para a casa das dezenas?',
    ],
    [
      'Produtos em partes',
      [16, 17, 18],
      [19, 20],
      [21, 22, 23],
      'Qual conta dá o mesmo que 32 × 17?',
    ],
    [
      'Divisão na prática',
      [24, 25, 26, 27],
      [28, 29, 30, 31],
      [32, 33, 34, 35],
      'São 73 pessoas, e cada van leva 12. Quantas vans são precisas?',
    ],
    [
      'Restos e divisores',
      [36, 37, 38],
      [39, 40],
      [41, 42, 43],
      'Você vai dividir 18 e 24 em grupos do mesmo tamanho, sem sobrar nada. Qual é o maior tamanho possível?',
    ],
    [
      'Medidas e cortes',
      [44, 45, 46],
      [47, 48],
      [49, 50, 51],
      'Uma fita de 2 m é cortada em 5 partes iguais. Quanto mede cada parte?',
    ],
    ['Além dos 100%', [52, 53, 54], [55, 56], [57, 58, 59], 'Quanto é 150% de 80?'],
    [
      'Razão constante',
      [60, 61, 62],
      [63, 64],
      [65, 66, 67],
      'Uma gráfica cobra uma taxa fixa e mais um valor por folha. Se as folhas dobram, o preço total dobra?',
    ],
    [
      'Taxas e consumo',
      [68, 69, 70],
      [71, 72],
      [73, 74, 75],
      'Qual carro vai mais longe com 1 litro de combustível?',
    ],
    [
      'Escalas de projeto',
      [76, 77, 78],
      [79, 80],
      [81, 82, 83],
      'A planta de uma casa tem os dois lados multiplicados por 3. O que acontece com a área?',
    ],
    [
      'Equações em teste',
      [84, 85, 86, 87],
      [88, 89, 90, 91],
      [92, 93, 94, 95],
      'Dedé diz: “x = 5 resolve 3x + 1 = 15.” Que teste mostra se ele está certo?',
    ],
    [
      'Somas e sistemas',
      [96, 97, 98],
      [99, 100],
      [101, 102, 103],
      'Quais dois números somam 14 e têm diferença 2?',
    ],
    [
      'Passos e ciclos',
      [104, 105, 106],
      [107, 108, 109, 110],
      [111, 112, 113],
      'Uma sequência começa em 7 e sobe de 2 em 2. Quantos passos levam até o 6º número?',
    ],
    [
      'Máquina de funções',
      [114, 115, 116],
      [117, 118],
      [119, 120, 121],
      'Comece no 3. Dobrar e depois somar 4 dá o mesmo que somar 4 e depois dobrar?',
    ],
    [
      'Potências e termos',
      [122, 123, 124],
      [125, 126],
      [127, 128, 129],
      'Em x² − 3x, você troca x = 2 por x = −2. O que acontece com cada parte?',
    ],
    [
      'Paridade e lógica',
      [130, 131, 132],
      [133, 134],
      [135, 136, 137],
      'Todo múltiplo de 4 é par. Então todo número par é múltiplo de 4?',
    ],
    [
      'Lugares e caixas',
      [138, 139, 140],
      [141, 142],
      [143, 144, 145],
      'Você guarda 9 peças em 4 caixas. De qualquer jeito, a caixa mais cheia tem pelo menos quantas?',
    ],
    [
      'Rotas e códigos',
      [146, 147, 148],
      [149, 150, 151],
      [152, 153, 154],
      'Cada crachá tem um símbolo e uma moldura. São 5 símbolos. Chega 1 moldura nova. Quantos crachás novos dá para montar?',
    ],
    [
      'Grupos e duplas',
      [155, 156, 157],
      [158, 159],
      [160, 161, 162],
      'Você contou as duplas de uma turma. Agora cada dupla tem líder e vice. O que acontece com a contagem?',
    ],
    [
      'Dados e chances',
      [163, 164, 165],
      [166, 167],
      [168, 169, 170],
      'Um saco tem 3 fichas A e 2 fichas B. Você dobra as duas quantidades. A chance de tirar A muda?',
    ],
    [
      'Plano cartesiano',
      [171, 172, 173, 174, 175],
      [176, 177, 178, 179],
      [180, 181, 182, 183, 184],
      'O eixo y é a linha em pé. O ponto (3, 2) anda e continua à mesma distância dela. Para onde ele andou?',
    ],
    [
      'Diagonais e lados',
      [185, 186, 187, 188, 189],
      [190, 191, 192, 193],
      [194, 195, 196, 197, 198],
      'Uma escada de 5 m encosta na parede a 4 m de altura. A que distância da parede está o pé da escada?',
    ],
    [
      'Ângulos e cortes',
      [199, 200, 201],
      [202, 203],
      [204, 205, 206],
      'Quanto somam os ângulos de dentro de um pentágono, a figura de 5 lados?',
    ],
    [
      'Área em movimento',
      [207, 208, 209],
      [210, 211, 212, 213],
      [214, 215, 216],
      'Qual mudança deixa a área igual?',
    ],
    [
      'Oficina de sólidos',
      [217, 218, 219, 220],
      [221, 222, 223],
      [224, 225, 226, 227],
      'Dois blocos têm a mesma frente: 3 de largura e 2 de altura. Que medida falta para comparar os volumes?',
    ],
  ],
  mapIcons = [
    '\n<svg\n  class="lucide lucide-blocks"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M10 22V7a1 1 0 0 0-1-1H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5a1 1 0 0 0-1-1H2" />\n  <rect x="14" y="2" width="8" height="8" rx="1" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-plus"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M5 12h14" />\n  <path d="M12 5v14" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-grid-2x2"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 3v18" />\n  <path d="M3 12h18" />\n  <rect x="3" y="3" width="18" height="18" rx="2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-divide"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <circle cx="12" cy="6" r="1" />\n  <line x1="5" x2="19" y1="12" y2="12" />\n  <circle cx="12" cy="18" r="1" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-hash"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <line x1="4" x2="20" y1="9" y2="9" />\n  <line x1="4" x2="20" y1="15" y2="15" />\n  <line x1="10" x2="8" y1="3" y2="21" />\n  <line x1="16" x2="14" y1="3" y2="21" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-ruler"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z" />\n  <path d="m14.5 12.5 2-2" />\n  <path d="m11.5 9.5 2-2" />\n  <path d="m8.5 6.5 2-2" />\n  <path d="m17.5 15.5 2-2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-percent"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <line x1="19" x2="5" y1="5" y2="19" />\n  <circle cx="6.5" cy="6.5" r="2.5" />\n  <circle cx="17.5" cy="17.5" r="2.5" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-equal"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <line x1="5" x2="19" y1="9" y2="9" />\n  <line x1="5" x2="19" y1="15" y2="15" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-gauge"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="m12 14 4-4" />\n  <path d="M3.34 19a10 10 0 1 1 17.32 0" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-scaling"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />\n  <path d="M14 15H9v-5" />\n  <path d="M16 3h5v5" />\n  <path d="M21 3 9 15" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-scale"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 3v18" />\n  <path d="m19 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1" />\n  <path d="m5 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M7 21h10" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-square-function"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />\n  <path d="M9 17c2 0 2.8-1 2.8-2.8V10c0-2 1-3.3 3.2-3" />\n  <path d="M9 11.2h5.7" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-calendar-days"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M8 2v3" />\n  <path d="M16 2v3" />\n  <rect x="3" y="3" width="18" height="18" rx="2" />\n  <path d="M3 9h18" />\n  <path d="M8 13h.01" />\n  <path d="M12 13h.01" />\n  <path d="M16 13h.01" />\n  <path d="M8 17h.01" />\n  <path d="M12 17h.01" />\n  <path d="M16 17h.01" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-workflow"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="8" height="8" x="3" y="3" rx="2" />\n  <path d="M7 11v4a2 2 0 0 0 2 2h4" />\n  <rect width="8" height="8" x="13" y="13" rx="2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-superscript"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="m4 19 8-8" />\n  <path d="m12 19-8-8" />\n  <path d="M20 12h-4c0-1.5.442-2 1.5-2.5S20 8.334 20 7.002c0-.472-.17-.93-.484-1.29a2.105 2.105 0 0 0-2.617-.436c-.42.239-.738.614-.899 1.06" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-binary"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect x="14" y="14" width="4" height="6" rx="2" />\n  <rect x="6" y="4" width="4" height="6" rx="2" />\n  <path d="M6 20h4" />\n  <path d="M14 10h4" />\n  <path d="M6 14h2v6" />\n  <path d="M14 4h2v6" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-boxes"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3z" />\n  <path d="m7 16.5-4.74-2.85" />\n  <path d="m7 16.5 5-3" />\n  <path d="M7 16.5v5.17" />\n  <path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5z" />\n  <path d="m17 16.5-5-3" />\n  <path d="m17 16.5 4.74-2.85" />\n  <path d="M17 16.5v5.17" />\n  <path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0z" />\n  <path d="M12 8 7.26 5.15" />\n  <path d="m12 8 4.74-2.85" />\n  <path d="M12 13.5V8" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-route"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M9 5h8.5a1 1 0 0 1 0 7h-11a1 1 0 0 0 0 7H15" />\n  <circle cx="18" cy="19" r="3" />\n  <circle cx="6" cy="5" r="3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-users"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />\n  <path d="M16 3.128a4 4 0 0 1 0 7.744" />\n  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />\n  <circle cx="9" cy="7" r="4" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-chart-no-axes-column"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M5 21v-6" />\n  <path d="M12 21V3" />\n  <path d="M19 21V9" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-axis-3d"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M13.5 10.5 15 9" />\n  <path d="M4 4v15a1 1 0 0 0 1 1h15" />\n  <path d="M4.293 19.707 6 18" />\n  <path d="m9 15 1.5-1.5" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-triangle-right"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M22 18a2 2 0 0 1-2 2H3c-1.1 0-1.3-.6-.4-1.3L20.4 4.3c.9-.7 1.6-.4 1.6.7Z" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-pentagon"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M10.83 2.38a2 2 0 0 1 2.34 0l8 5.74a2 2 0 0 1 .73 2.25l-3.04 9.26a2 2 0 0 1-1.9 1.37H7.04a2 2 0 0 1-1.9-1.37L2.1 10.37a2 2 0 0 1 .73-2.25z" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-shapes"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z" />\n  <rect x="3" y="14" width="7" height="7" rx="1" />\n  <circle cx="17.5" cy="17.5" r="3.5" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-box"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />\n  <path d="m3.3 7 8.7 5 8.7-5" />\n  <path d="M12 22V12" />\n</svg>\n',
  ],
  pieces = [
    {
      id: 'p1',
      nome: 'Peça 1',
      cor: '#0b6b74',
      celulas: [
        [0, 0, 0],
        [0, 1, 0],
        [1, 1, 0],
        [2, 1, 0],
      ],
    },
    {
      id: 'p2',
      nome: 'Peça 2',
      cor: '#1b5cf3',
      celulas: [
        [0, 0, 0],
        [1, 0, 0],
      ],
    },
    {
      id: 'p3',
      nome: 'Peça 3',
      cor: '#a34a00',
      celulas: [
        [0, 0, 0],
        [0, 1, 1],
        [1, 0, 0],
        [1, 0, 1],
        [1, 1, 0],
        [1, 1, 1],
        [1, 2, 0],
      ],
    },
    {
      id: 'p4',
      nome: 'Peça 4',
      cor: '#7036a7',
      celulas: [
        [0, 0, 0],
        [0, 1, 0],
        [0, 2, 0],
        [1, 1, 0],
        [1, 2, 0],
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
  home.innerHTML = `<div class="mapTop"><div><strong>Matemática · Arquiteto · Básico</strong><h1>Mapa de atividades</h1></div>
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
// Pergunta, resposta certa, resposta errada, explicação e dica
const bridges = [
  [
    'No número 274, o 2 e o 7 trocam de lugar e formam 724. Por que o número aumenta?',
    'O 7 passa a valer 700',
    'Os algarismos somam mais',
    'O 7 saiu da dezena, onde valia 70, e foi para a centena.',
    'Quanto o 7 vale em 274? E em 724?',
  ],
  [
    'Você somou as unidades e deu 16. Quanto vai para a casa das dezenas?',
    '1 dezena',
    '6 dezenas',
    '16 são 1 dezena e 6 unidades. As 6 ficam na casa das unidades.',
    'Junte as 16 unidades em grupos de 10. Quantos grupos completos dá?',
  ],
  [
    'Qual conta dá o mesmo que 32 × 17?',
    '320 + 32 × 7',
    '320 + 7',
    '17 é 10 + 7. O 32 multiplica os dois: 32 × 10 e 32 × 7.',
    'Separe o 17 em 10 + 7. O 32 multiplica só o 10?',
  ],
  [
    'São 73 pessoas, e cada van leva 12. Quantas vans são precisas?',
    '7 vans',
    '6 vans',
    '6 vans levam 72 pessoas. A última pessoa também precisa de lugar.',
    'Quantas pessoas cabem em 6 vans? Alguém fica de fora?',
  ],
  [
    'Você vai dividir 18 e 24 em grupos do mesmo tamanho, sem sobrar nada. Qual é o maior tamanho possível?',
    '6',
    '12',
    'Os números que dividem os dois são 1, 2, 3 e 6. O 12 não divide o 18.',
    'Divida 18 por 12. Sobra alguma coisa?',
  ],
  [
    'Uma fita de 2 m é cortada em 5 partes iguais. Quanto mede cada parte?',
    '40 cm',
    '4 cm',
    '2 m são 200 cm, e 200 ÷ 5 = 40.',
    'Passe os 2 m para centímetros. Depois, divida por 5.',
  ],
  [
    'Quanto é 150% de 80?',
    'É 80 mais a metade de 80',
    'É 80 mais 50',
    '100% são os 80. Os outros 50% são a metade de 80, que é 40. O total é 120.',
    'Os 50% a mais são de 80, e não de 100. Quanto é a metade de 80?',
  ],
  [
    'Uma gráfica cobra uma taxa fixa e mais um valor por folha. Se as folhas dobram, o preço total dobra?',
    'Não, a taxa aparece só uma vez',
    'Sim, a taxa também dobra',
    'Com taxa de R$ 5 e R$ 1 por folha, 2 folhas custam R$ 7 e 4 custam R$ 9. O dobro de 7 seria 14.',
    'Imagine uma taxa de R$ 5 e R$ 1 por folha. Quanto custam 2 folhas? E 4?',
  ],
  [
    'Qual carro vai mais longe com 1 litro de combustível?',
    '180 km com 12 L',
    '140 km com 10 L',
    '180 ÷ 12 = 15 km por litro. 140 ÷ 10 = 14 km por litro.',
    'Em cada carro, divida os quilômetros pelos litros.',
  ],
  [
    'A planta de uma casa tem os dois lados multiplicados por 3. O que acontece com a área?',
    'Fica 9 vezes maior',
    'Fica 3 vezes maior',
    'Cabem 3 plantas pequenas em cada direção: 3 × 3 = 9.',
    'Quantas plantas pequenas cabem lado a lado na grande? E em quantas fileiras?',
  ],
  [
    'Dedé diz: “x = 5 resolve 3x + 1 = 15.” Que teste mostra se ele está certo?',
    'Fazer 3 × 5 + 1 e comparar com 15',
    'Ver se 3 × 5 dá 15',
    '3 × 5 + 1 = 16, e não 15. O + 1 também faz parte da conta.',
    'Ponha o 5 no lugar do x. Depois de 3 × 5, o que ainda falta fazer?',
  ],
  [
    'Quais dois números somam 14 e têm diferença 2?',
    '8 e 6',
    '9 e 5',
    '8 + 6 = 14 e 8 − 6 = 2. Já 9 − 5 dá 4.',
    'Os dois pares somam 14. Agora, em cada par, tire o menor do maior.',
  ],
  [
    'Uma sequência começa em 7 e sobe de 2 em 2. Quantos passos levam até o 6º número?',
    '5',
    '6',
    'O 7 já é o 1º número, sem passo nenhum. Do 1º ao 6º são 5 passos.',
    'Diga os números: 7, 9, 11… Pare no 6º. Quantas vezes você somou 2?',
  ],
  [
    'Comece no 3. Dobrar e depois somar 4 dá o mesmo que somar 4 e depois dobrar?',
    'Não, dá 10 e 14',
    'Sim, dá 10 nos dois casos',
    'Dobrar e somar: 6 + 4 = 10. Somar e dobrar: 7 × 2 = 14. No segundo caso, o 4 também dobra.',
    'Faça o segundo caminho na ordem: primeiro 3 + 4, depois o dobro.',
  ],
  [
    'Em x² − 3x, você troca x = 2 por x = −2. O que acontece com cada parte?',
    'x² fica igual e 3x troca de sinal',
    'Os dois trocam de sinal',
    '2 × 2 e (−2) × (−2) dão 4. Já 3 × 2 = 6 e 3 × (−2) = −6.',
    'Quanto dá (−2) × (−2)? É positivo ou negativo?',
  ],
  [
    'Todo múltiplo de 4 é par. Então todo número par é múltiplo de 4?',
    'Não, o 6 mostra que não',
    'Sim, a regra vale na volta',
    'O 6 é par, e 6 ÷ 4 deixa resto. Um caso já basta para mostrar que a volta é falsa.',
    'Divida 4, 6 e 8 por 4. Em algum deles sobra resto?',
  ],
  [
    'Você guarda 9 peças em 4 caixas. De qualquer jeito, a caixa mais cheia tem pelo menos quantas?',
    '3',
    '2',
    'Com 2 em cada caixa, cabem só 8. A última peça faz uma caixa chegar a 3.',
    'Ponha 2 peças em cada caixa. Quantas você usou? E a que sobrou?',
  ],
  [
    'Cada crachá tem um símbolo e uma moldura. São 5 símbolos. Chega 1 moldura nova. Quantos crachás novos dá para montar?',
    '5',
    '1',
    'A moldura nova combina com cada um dos 5 símbolos.',
    'Pegue a moldura nova. Com quantos símbolos ela pode combinar?',
  ],
  [
    'Você contou as duplas de uma turma. Agora cada dupla tem líder e vice. O que acontece com a contagem?',
    'Ela dobra',
    'Ela fica igual',
    'Em cada dupla, qualquer um dos dois pode ser o líder: são 2 jeitos por dupla.',
    'Pense na dupla Debinha e Dedé. De quantos jeitos dá para escolher líder e vice?',
  ],
  [
    'Um saco tem 3 fichas A e 2 fichas B. Você dobra as duas quantidades. A chance de tirar A muda?',
    'Não, 3/5 e 6/10 são iguais',
    'Sim, há mais fichas A',
    'O total de fichas também dobra: 3 em 5 é a mesma parte que 6 em 10.',
    'Conte as fichas A e o total de fichas, antes e depois. Compare as duas frações.',
  ],
  [
    'O eixo y é a linha em pé. O ponto (3, 2) anda e continua à mesma distância dela. Para onde ele andou?',
    '4 casas para cima',
    '4 casas para a direita',
    'A distância até o eixo y depende só do x. Subindo, o x continua 3.',
    'O ponto está a 3 casas do eixo y. Em qual caminho ele continua a 3 casas?',
  ],
  [
    'Uma escada de 5 m encosta na parede a 4 m de altura. A que distância da parede está o pé da escada?',
    '3 m',
    '1 m',
    'A escada é o lado maior: 5² − 4² = 25 − 16 = 9, e 3 × 3 = 9.',
    'A escada, a parede e o chão formam um triângulo retângulo. Quanto dá 5² − 4²?',
  ],
  [
    'Quanto somam os ângulos de dentro de um pentágono, a figura de 5 lados?',
    '540°',
    '900°',
    'As diagonais de um canto só formam 3 triângulos: 3 × 180° = 540°.',
    'Trace as diagonais que saem de um canto só. Quantos triângulos aparecem?',
  ],
  [
    'Qual mudança deixa a área igual?',
    'Mudar as peças de lugar sem sobrepor',
    'Dobrar o raio de um círculo',
    'As peças são as mesmas e cobrem o mesmo tanto. Com o dobro do raio, a área do círculo fica 4 vezes maior.',
    'Imagine um círculo de raio 1 e outro de raio 2. Os dois cobrem o mesmo tanto?',
  ],
  [
    'Dois blocos têm a mesma frente: 3 de largura e 2 de altura. Que medida falta para comparar os volumes?',
    'Profundidade',
    'Altura',
    'A frente já mostra a largura e a altura. A profundidade diz quantas fileiras há atrás.',
    'Olhando de frente, você vê 3 por 2. O que fica escondido?',
  ],
]
const get = (id) => document.getElementById(id),
  range = (n) => Array.from({ length: n }, (_, j) => j),
  islands = [
    'Números e operações',
    'Medidas e proporções',
    'Álgebra e padrões',
    'Lógica e dados',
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
    'Matemática. Arquiteto. Básico. ' +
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
  get('speech').scrollTop = 0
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
        .split(/(?=[*/])/)
        .reduce(
          (total, x) =>
            x[0] === '*'
              ? total * value(x.slice(1))
              : x[0] === '/'
                ? total / value(x.slice(1))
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
      const n = calc(key, board)
      return fmt(n).replace('-', '−') + (one ? ' ' + (Math.abs(n) === 1 ? one : many) : '')
    },
  )
}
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
    whole = fill(D.e) || labExplanation() || second,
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
}
// O botão fica sempre ligado. Quando falta algo, ele diz o quê.
function missing() {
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
  S = draft?.S || structuredClone(D.lab || {})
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
  document.body.dataset.theme = Math.floor(game / 5)
  get('no').textContent = game + 1
  get('nameTitle').textContent = games[game][0]
  get('play').classList.remove('dense')
  repeatQ()
  draw()
  document.querySelector('article').scrollTop = 0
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
  if (end && (n.solved || n.tried != null)) judge(n.solved ? order(game) : n.tried)
}
// Em um onclick inline, id pertence ao botão. Aqui ele identifica o caso do mapa.
function openLab() {
  if (activeLabs.has(id)) send({ type: 'lab', id })
}
function draw() {
  options = D.o
  ready = ''

  detail = (win && S.labFeedback) || D.e || ''
  let art = tool()
  if (D.i === 178 && D.j === 1 && !win) art += pieceButtons()
  if (D.i === 178 && D.j === 0 && pieces[S.v || 0].celulas.length > 1)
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
  get('board').classList.toggle('studyPairs', D.i >= 69 && D.i <= 72)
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
      : D.label ||
        {
          ordering: 'Toque nos passos em ordem. Toque de novo para retirar.',
          pieces: D.kind === 'pieces' && !win ? pieceTip() : '',
          justification: D.pede
            ? 'Responda e depois conte como pensou.'
            : 'Conte com as suas palavras.',
        }[D.kind] ||
        (options.length ? 'Escolha sua resposta.' : 'Qual é sua resposta?')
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
          : '<input id="num" autocomplete="off" inputmode="text" placeholder="Número ou fração" aria-label="Resposta" value="' +
            esc(ans) +
            '" oninput="ans=this.value;save()" onkeydown="if(event.key===\'Enter\')verify()">'
  get('play').classList.toggle('reviewMode', review && !win)
  get('play').classList.toggle('assembling', D.kind === 'pieces')
  get('tray').innerHTML = '<button class="purple" onclick="diary()">✎ Diário de testes</button>'
  // Uma por linha quando a palavra não cabe em três colunas.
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
  bindPlot()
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
    S.lacking = []
  }
  if (D.lab && prior !== JSON.stringify(native())) {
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
  S.helped = true
  save()
  learnHint()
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
  const wrong = openQ() && askedMistake(),
    gap = wrong || missing()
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
  } else if (D.kind === 'ordering') ans = 'Ordem conferida'
  else if (!D.lab && D.kind !== 'pieces' && !options.length) {
    if (String(ans).trim().length > 40) return msg('Use uma forma mais curta para a resposta.')
    if (!Number.isFinite(number(ans)))
      return msg('Escreva um número ou uma fração, como 3/4. Embaixo da fração não pode ter zero.')
  }
  const placement =
    D.kind === 'pieces'
      ? pieces.map((_, j) => S.ar.flatMap((v, i) => (v === j + 1 ? [i] : [])))
      : []
  const answer = D.kind === 'numeric' || D.lab ? normalizedAnswer() : String(ans).trim()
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
  if (!openQ() && feedback) S.labFeedback = (D.lab && labExplanation()) || feedback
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
