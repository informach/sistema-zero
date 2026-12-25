function openQ() {
  return D.kind === 'justification'
}
const data = [
    {
      i: 900,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: '4.500.000 = 4,5 × 10 elevado a quanto? Esse jeito curto de escrever se chama notação científica.',
      vis: { t: 'power', m: 4.5, goal: '4.500.000', min: 0, max: 9 },
      keys: ['−'],
      o: [],
      d: [
        'Quantas casas a vírgula do 4,5 precisa andar para virar 4.500.000?',
        'Cada casa que a vírgula anda para a direita multiplica por 10. Comece: 45, 450, 4.500…',
      ],
      e: 'A vírgula anda 6 casas para a direita: 4,5 × 10⁶ = 4.500.000.',
      m: 'Com 10 elevado a {r}, a vírgula anda {r} casas. Ela precisa chegar a 4.500.000.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Quanto é 3,2 × 10⁴, escrito por inteiro?',
      vis: { t: 'power', m: 3.2, min: 0, max: 3 },
      o: [],
      d: [
        '10⁴ manda a vírgula andar 4 casas. Para que lado?',
        'Ande uma casa de cada vez: 3,2 vira 32, depois 320…',
      ],
      e: '10⁴ = 10.000. A vírgula anda 4 casas para a direita: 3,2 × 10.000 = 32.000.',
      m: 'No seu {r}, conte quantas casas a vírgula andou desde o 3,2. Precisam ser 4.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: '0,001 = 10 elevado a quanto?',
      vis: { t: 'power', m: 1, goal: '0,001', min: -6, max: 4 },
      keys: ['−'],
      o: [],
      d: [
        '10 elevado a 0 é 1. Quantas vezes você divide 1 por 10 até chegar em 0,001?',
        'Dividir por 10 uma vez dá 0,1, que é 10 elevado a −1. Continue.',
      ],
      e: '1 ÷ 10 ÷ 10 ÷ 10 = 0,001. São 3 divisões por 10: 10⁻³.',
      m: '10 elevado a {r} não dá 0,001. Comece em 1 e conte as divisões por 10.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: '0,00045 = 4,5 × 10 elevado a quanto?',
      vis: { t: 'power', m: 4.5, goal: '0,00045', min: -7, max: 4 },
      keys: ['−'],
      o: [],
      d: [
        'A vírgula de 0,00045 anda até ficar entre o 4 e o 5. Quantas casas são?',
        'O 4,5 é maior que 0,00045. Então o 4,5 precisa ser dividido por 10 várias vezes.',
      ],
      e: 'A vírgula de 4,5 anda 4 casas para a esquerda: 4,5 × 10⁻⁴ = 0,00045.',
      m: 'Com 10 elevado a {r}, o 4,5 não chega a 0,00045. Conte as casas da vírgula.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'extremos',
      kind: 'choice',
      q: 'Na notação científica, o primeiro número vai de 1 até antes de 10. Qual escrita de 360.000 está certa?',
      vis: { t: 'power', m: 3.6, goal: '360.000', min: 0, max: 8 },
      o: ['36 × 10⁴', '0,36 × 10⁶', '3,6 × 10⁵', '360 × 10³'],
      d: [
        'Olhe o número que vem antes do × em cada resposta. Ele é menor que 10?',
        'Agora veja quais começam com um número entre 1 e 10.',
      ],
      e: '3,6 está entre 1 e 10, e 3,6 × 100.000 = 360.000. As outras valem o mesmo, mas começam fora desse intervalo.',
      m: 'Use o 0, o 6 e o 7, uma vez cada. Não sobra nenhum e nenhum se repete.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: 'A distância da Terra ao Sol é de cerca de 1,5 × 10⁸ km. São quantos milhões de quilômetros?',
      vis: { t: 'power', m: 1.5, min: 0, max: 8 },
      o: [],
      d: [
        '1 milhão é 10⁶. Quantas casas ainda sobram em 10⁸?',
        'Sobram 2 casas: multiplique 1,5 por 10 duas vezes.',
      ],
      e: '10⁸ = 100 × 10⁶, ou seja, 100 milhões. 1,5 × 100 milhões = 150 milhões.',
      m: '{r} milhões não é igual a 1,5 × 10⁸. Quantas vezes 10⁶ cabe em 10⁸?',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: '(2 × 10³) × (4 × 10⁵) = 8 × 10 elevado a quanto?',
      vis: { t: 'power', m: 8, goal: '2.000 × 400.000', min: 0, max: 10 },
      o: [],
      d: [
        '2 × 4 = 8. Quantos fatores 10 há em 10³? E em 10⁵?',
        'São 3 fatores 10 de um lado e 5 do outro, todos multiplicados.',
      ],
      e: '2 × 4 = 8. 10³ × 10⁵ tem 3 + 5 = 8 fatores iguais a 10: 8 × 10⁸.',
      m: '{r} não é o total de fatores 10. Junte os de 10³ com os de 10⁵.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: 'Um fio de cabelo tem 8 × 10⁻⁵ m de largura. Uma bactéria tem 2 × 10⁻⁶ m. O fio é quantas vezes mais largo?',
      vis: {
        t: 'test',
        cap: 'Ponha bactérias lado a lado, em milionésimos de metro',
        l: 'Bactérias',
        min: 0,
        max: 60,
        leap: 10,
        rows: [['{v} × 2', '2*v', 80]],
      },
      o: [],
      d: [
        'Escreva os dois com a mesma potência: 8 × 10⁻⁵ = 80 × 10⁻⁶.',
        'Quantas vezes o 2 cabe em 80?',
      ],
      e: '8 × 10⁻⁵ = 80 × 10⁻⁶. Então 80 ÷ 2 = 40 vezes.',
      m: '{r} bactérias lado a lado medem {r*2} milionésimos de metro. O fio mede 80.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: '−7 + □ = 4. Que número vai no □?',
      vis: { t: 'jump', a: -7, min: -12, max: 12, goal: 4 },
      keys: ['−'],
      o: [],
      d: ['Na reta, saia do −7. Quantos passos até o 0?', 'São 7 passos até o 0. E do 0 até o 4?'],
      e: 'Do −7 ao 0 são 7. Do 0 ao 4 são mais 4. 7 + 4 = 11.',
      m: '−7 + {r} = {r-7}. Precisa dar 4.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: '5 + □ = −3. Que número vai no □?',
      vis: { t: 'jump', a: 5, min: -10, max: 10, goal: -3 },
      keys: ['−'],
      o: [],
      d: [
        'O resultado é menor que 5. Para que lado você anda na reta?',
        'Do 5 ao 0 são 5 passos para a esquerda. E do 0 ao −3?',
      ],
      e: 'Do 5 ao −3 são 5 + 3 = 8 passos para a esquerda. O número é −8.',
      m: '5 + ({r}) = {r+5}. Precisa dar −3.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: '−2,5 + □ = 1. Que número vai no □?',
      vis: { t: 'jump', a: -2.5, min: -5, max: 5, d: 0.5, goal: 1 },
      keys: [',', '−'],
      o: [],
      d: ['Quanto falta de −2,5 até o 0?', 'São 2,5 até o 0. Agora falta ir do 0 ao 1.'],
      e: '2,5 até o zero e mais 1: 2,5 + 1 = 3,5.',
      m: '−2,5 + {r} = {r-2.5}. Precisa dar 1.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: 'Quanto é −9 − (−4)?',
      vis: { t: 'jump', a: -9, min: -15, max: 5 },
      keys: ['−'],
      o: [],
      d: [
        'Tirar um número negativo é o mesmo que somar o oposto dele. Qual é o oposto de −4?',
        'A conta vira −9 + 4. Saia do −9 e ande 4 para a direita.',
      ],
      e: 'Tirar −4 é somar 4: −9 + 4 = −5.',
      m: '{r} não fecha. Troque − (−4) por + 4 e ande na reta a partir do −9.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: '1/2 + □ = 5/6. Que fração vai no □?',
      vis: {
        t: 'test',
        cap: 'Some em sextos',
        l: 'Sextos',
        max: 6,
        rows: [['3 sextos + {v} sextos', '3+v', 5]],
      },
      keys: ['/'],
      o: [],
      d: [
        'Escreva 1/2 com 6 embaixo. Quantos sextos são?',
        '1/2 são 3 sextos. Quanto falta para 5 sextos?',
      ],
      e: '1/2 = 3/6. 5/6 − 3/6 = 2/6, que é o mesmo que 1/3.',
      m: 'Passe tudo para sextos: 3 sextos mais alguma coisa dá 5 sextos.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: '−4 + 7 + □ = 0. Que número vai no □?',
      vis: {
        t: 'test',
        cap: 'Procure o número que zera a conta',
        l: 'Número',
        min: -12,
        max: 12,
        rows: [['−4 + 7 + {v}', '3+v', 0]],
      },
      keys: ['−'],
      o: [],
      d: ['Primeiro junte −4 e 7. Quanto dá?', '−4 + 7 = 3. O que somado a 3 dá zero?'],
      e: '−4 + 7 = 3. O oposto de 3 é −3, e 3 + (−3) = 0.',
      m: '−4 + 7 + ({r}) = {r+3}. Precisa dar 0.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'De manhã fazia −3 °C. A temperatura subiu 11 graus e depois caiu 5. Que temperatura ficou?',
      vis: { t: 'jump', a: -3, min: -10, max: 12, l: 'Salto total' },
      keys: ['−'],
      o: [],
      d: ['−3 + 11: quanto dá depois da subida?', 'Chegou a 8 °C. Agora caiu 5.'],
      e: '−3 + 11 = 8. Depois 8 − 5 = 3 °C.',
      m: '{r} °C não é o fim do caminho. Faça a subida e depois a descida.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'A soma de dois números é 40. Um deles aumenta 7 e o outro diminui 12. Qual é a nova soma?',
      vis: { t: 'jump', a: 40, min: 20, max: 60, l: 'Mudança' },
      o: [],
      d: ['O que o +7 faz com a soma? E o −12?', '40 + 7 = 47. Agora tire 12.'],
      e: '40 + 7 − 12 = 35. Não é preciso saber quais eram os dois números.',
      m: '{r} não é 40 + 7 − 12. Faça uma mudança de cada vez.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: '3 × (x + 4) = 3x + □. Que número vai no □?',
      vis: { t: 'split', rows: ['3'], cols: ['x', '+4'], show: [['3x', '12']] },
      o: [],
      d: ['O 3 multiplica o x e também o 4.', 'Quanto é 3 × 4?'],
      e: '3 × x = 3x e 3 × 4 = 12. Então 3 × (x + 4) = 3x + 12.',
      m: 'Com x = 1, 3 × 5 = 15. Já 3 + {r} dá {r+3}.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'x × (x + 6) = x² + □x. Que número vai no □?',
      vis: { t: 'split', rows: ['x'], cols: ['x', '+6'], show: [['x²', '6x']] },
      o: [],
      d: ['x × x = x². Qual é a outra parte da área?', 'A outra parte é x × 6. Quantos x são?'],
      e: 'x × x = x² e x × 6 = 6x. Então o número é 6.',
      m: 'Com x = 1, 1 × 7 = 7. Já 1 + {r} dá {r+1}.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Quanto é 7 × 98? Pense em 7 × (100 − 2).',
      vis: { t: 'split', rows: ['7'], cols: ['100', '−2'], show: [['700', '−14']] },
      o: [],
      d: ['Quanto é 7 × 100?', '7 × 100 = 700. Agora tire 7 × 2.'],
      e: '7 × 100 = 700 e 7 × 2 = 14. 700 − 14 = 686.',
      m: '{r} não é 700 menos 7 × 2.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: '(x + 3) × (x + 5) = x² + □x + 15. Que número vai no □?',
      vis: {
        t: 'split',
        rows: ['x', '+3'],
        cols: ['x', '+5'],
        show: [
          ['x²', '5x'],
          ['3x', '15'],
        ],
      },
      o: [],
      d: ['A área tem 4 partes. Quais duas têm x?', 'As partes com x são 5x e 3x. Junte as duas.'],
      e: 'As quatro partes são x², 5x, 3x e 15. 5x + 3x = 8x.',
      m: 'Com x = 1, 4 × 6 = 24. Já 1 + {r} + 15 dá {r+16}.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: '(x + 2) × (x + 7) = x² + 9x + □. Que número vai no □?',
      vis: {
        t: 'split',
        rows: ['x', '+2'],
        cols: ['x', '+7'],
        show: [
          ['x²', '7x'],
          ['2x', '14'],
        ],
      },
      o: [],
      d: ['Das 4 partes da área, qual não tem x?', 'É a parte 2 × 7.'],
      e: '2 × 7 = 14. As outras partes são x², 7x e 2x.',
      m: 'Com x = 0, 2 × 7 precisa dar o número do □. Você pôs {r}.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: '(x − 2) × (x + 6) = x² + □x − 12. Que número vai no □?',
      vis: {
        t: 'split',
        rows: ['x', '−2'],
        cols: ['x', '+6'],
        show: [
          ['x²', '6x'],
          ['−2x', '−12'],
        ],
      },
      keys: ['−'],
      o: [],
      d: ['As partes com x são x × 6 e −2 × x.', 'Junte 6x com −2x.'],
      e: '6x − 2x = 4x. A parte sem x é −2 × 6 = −12.',
      m: 'Com x = 1, −1 × 7 = −7. Já 1 + {r} − 12 dá {r-11}.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: '(x + 4)² = x² + □x + 16. Que número vai no □?',
      vis: {
        t: 'split',
        rows: ['x', '+4'],
        cols: ['x', '+4'],
        show: [
          ['x²', '4x'],
          ['4x', '16'],
        ],
      },
      o: [],
      d: [
        '(x + 4)² é (x + 4) × (x + 4). Quantas partes têm x?',
        'São duas partes iguais: 4x e 4x.',
      ],
      e: '(x + 4) × (x + 4) tem x², 4x, 4x e 16. 4x + 4x = 8x.',
      m: 'Com x = 1, 5 × 5 = 25. Já 1 + {r} + 16 dá {r+17}.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: '5x + 5y = 35. Quanto vale x + y?',
      vis: { t: 'split', rows: ['5'], cols: ['x', '+y'], show: [['5x', '5y']] },
      o: [],
      d: [
        'O 5 aparece nas duas partes. Escreva como 5 × (x + y).',
        '5 × (x + y) = 35. Que número vezes 5 dá 35?',
      ],
      e: '5x + 5y = 5 × (x + y). Se 5 × (x + y) = 35, então x + y = 7.',
      m: '5 × {r} = {r*5}. Precisa dar 35.',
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
      i: 900,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'choice',
      q: 'Qual destas frações vira um número com vírgula que termina?',
      vis: {
        t: 'divide',
        a: 3,
        b: 8,
        pairs: [
          [2, 3],
          [3, 8],
          [5, 6],
          [1, 7],
        ],
      },
      o: ['2/3', '3/8', '5/6', '1/7'],
      d: [
        'Faça a divisão casa por casa. Quando o resto chega a 0, ela termina.',
        'Se um resto aparece de novo, os algarismos se repetem sem fim.',
      ],
      e: '3 ÷ 8 = 0,375: o resto chega a 0. 2 ÷ 3, 5 ÷ 6 e 1 ÷ 7 repetem um resto e não terminam.',
      m: '7 × {r} = {7*r}. Chegue o mais perto que der de 1.124, sem passar.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'x = 0,333…, com o 3 sem fim. Quanto é 10x − x?',
      vis: { t: 'tenx', digits: '3' },
      o: [],
      d: [
        '10x = 3,333… Compare com x = 0,333…',
        'Depois da vírgula, os dois são iguais. O que sobra quando você tira?',
      ],
      e: '3,333… − 0,333… = 3. Isso é 9x = 3, então x = 3/9 = 1/3.',
      m: 'A parte depois da vírgula some por inteiro. Sobra só o que vem antes dela.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Escreva 0,777… como uma fração. O 7 se repete sem fim.',
      vis: { t: 'tenx', digits: '7' },
      keys: ['/'],
      o: [],
      d: ['Chame o número de x. Quanto é 10x − x?', '9x = 7. Falta dividir por 9.'],
      e: '10x − x = 7,777… − 0,777… = 7. Então 9x = 7 e x = 7/9.',
      m: 'Divida a sua fração: ela precisa dar 0,777… sem fim.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: '5 ÷ 11 = 0,454545… Qual é o algarismo da 20ª casa depois da vírgula?',
      vis: { t: 'divide', a: 5, b: 11, max: 7 },
      o: [],
      d: [
        'O 4 e o 5 se revezam. Em que casas cai o 4: 1ª, 3ª…?',
        'O 4 fica nas casas ímpares, e o 5, nas pares. 20 é o quê?',
      ],
      e: 'O 4 está nas casas 1, 3, 5… e o 5, nas casas 2, 4, 6… A 20ª casa é par: é o 5.',
      m: 'Só aparecem dois algarismos depois da vírgula. {r} é um deles?',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'divisibilidade',
      kind: 'numeric',
      q: 'Dividindo 47 por 6, qual é o resto?',
      vis: { t: 'bins', n: 47, boxes: 6, name: 'peças', box: 'Caixa' },
      o: [],
      d: ['Qual é o maior múltiplo de 6 que não passa de 47?', '6 × 7 = 42. Quanto sobra até 47?'],
      e: '6 × 7 = 42 e 47 − 42 = 5. O resto é 5.',
      m: 'O resto precisa ser menor que 6 e fechar a conta 6 × alguma coisa + {r} = 47.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'divisibilidade',
      kind: 'numeric',
      q: 'Qual é o menor número que, somado a 100, dá um múltiplo de 7?',
      vis: {
        t: 'test',
        cap: 'Some e olhe o resto',
        l: 'Número',
        max: 14,
        rows: [['100 + {v}', '100+v', 0, 7]],
      },
      o: [],
      d: [
        'Divida 100 por 7. Qual é o resto?',
        '100 deixa resto 2. Quanto falta para completar mais um 7?',
      ],
      e: '100 = 7 × 14 + 2. Faltam 7 − 2 = 5: 105 = 7 × 15.',
      m: '100 + {r} = {r+100}. Isso é múltiplo de 7?',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'divisibilidade',
      kind: 'numeric',
      q: 'O número 73□ divide por 3 e também por 4, sem sobra. Que algarismo vai no □?',
      vis: {
        t: 'test',
        cap: 'Teste o algarismo nas duas divisões',
        l: 'Algarismo',
        max: 9,
        rows: [
          ['730 + {v}', '730+v', 0, 3],
          ['730 + {v}', '730+v', 0, 4],
        ],
      },
      o: [],
      d: [
        'Para dividir por 3, a soma 7 + 3 + □ precisa ser múltiplo de 3.',
        'Servem 2, 5 e 8. Para dividir por 4, olhe o fim: 32, 35 ou 38?',
      ],
      e: '7 + 3 + 2 = 12, que é múltiplo de 3. E 32 é múltiplo de 4. O número é 732.',
      m: 'Teste 730 + {r}: ele divide por 3 e por 4?',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'divisibilidade',
      kind: 'numeric',
      q: 'Quantos divisores tem o 36? Divisor é todo número que divide 36 sem sobra.',
      vis: {
        t: 'test',
        cap: 'Quando o resto é 0, você achou um divisor',
        l: 'Dividir por',
        min: 1,
        max: 36,
        start: 1,
        leap: 5,
        rows: [['Resto de 36 ÷ {v}', '36%v', 0]],
      },
      o: [],
      d: [
        'Procure em pares: 1 × 36, 2 × 18…',
        'Os pares são 1 e 36, 2 e 18, 3 e 12, 4 e 9. E o 6?',
      ],
      e: 'Os divisores são 1, 2, 3, 4, 6, 9, 12, 18 e 36. O 6 faz par com ele mesmo. São 9.',
      m: 'Conte de novo, em pares, do 1 ao 36. Você contou {r}.',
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
      q: 'Há 48 canetas e 36 lápis. Você monta o maior número de kits iguais, sem sobrar nada. Quantos lápis vão em cada kit?',
      n: [48, 36],
      o: [],
      d: [
        'Quantos kits? O número precisa dividir 48 e 36.',
        'O maior é 12 kits. Reparta os 36 lápis entre eles.',
      ],
      e: 'O maior número que divide 48 e 36 é 12. São 12 kits, e 36 ÷ 12 = 3 lápis em cada um.',
      m: 'Com {r} lápis em cada kit, quantos kits dá? O número de kits precisa ser o maior possível.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Qual é o menor número, maior que zero, que se divide por 2, 3, 4, 5 e 6 sem sobra?',
      vis: {
        t: 'test',
        cap: 'Os três restos precisam dar 0',
        l: 'Número',
        min: 1,
        max: 130,
        start: 1,
        leap: 10,
        rows: [
          ['{v}', 'v', 0, 4],
          ['{v}', 'v', 0, 5],
          ['{v}', 'v', 0, 6],
        ],
      },
      o: [],
      d: [
        'Se ele divide por 4 e por 3, já divide por 2 e por 6. Qual é o menor que serve para 3 e 4?',
        'É o 12. Agora ele também precisa se dividir por 5.',
      ],
      e: '12 serve para 2, 3, 4 e 6. Com o 5: 12 × 5 = 60.',
      m: 'Teste {r}: ele se divide por 4, por 5 e por 6?',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Um número dividido por 12 deixa resto 5. E dividido por 4, que resto esse número deixa?',
      vis: { t: 'seq', vals: [5, 17, 29, 41, 53], cap: 'Estes deixam resto 5 por 12. E por 4?' },
      o: [],
      d: [
        'Pense em um número assim: 12 + 5 = 17. E outro: 24 + 5 = 29.',
        'O 12 se divide por 4 sem sobra. Então só o 5 deixa resto.',
      ],
      e: 'A parte de 12 em 12 se divide por 4. Sobra o 5, e 5 ÷ 4 deixa resto 1.',
      m: 'Teste com 17: dividido por 4, sobra {r}?',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma caixa mede 50 cm × 40 cm × 30 cm por dentro. Quantos litros cabem nela? Um cubo de 10 cm de lado guarda 1 litro.',
      vis: { t: 'tank', c: 5, l: 4, h: 3 },
      o: [],
      d: [
        'Quantos cubos de 10 cm cabem em cada medida?',
        'Cabem 5 × 4 cubos no fundo. São quantas camadas?',
      ],
      e: '50, 40 e 30 cm são 5, 4 e 3 cubos de 10 cm. 5 × 4 × 3 = 60 litros.',
      m: '{r} litros não enchem a caixa. Conte os cubos de 10 cm: fundo e depois camadas.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Um cubo de 1 metro de lado guarda quantos litros? Um cubo de 10 cm de lado guarda 1 litro.',
      vis: { t: 'tank', c: 10, l: 10, h: 10 },
      o: [],
      d: [
        '1 metro tem quantos pedaços de 10 cm?',
        'São 10 em cada direção. Quantos cubos há no fundo?',
      ],
      e: '10 × 10 = 100 cubos no fundo, em 10 camadas: 1.000 litros. Por isso 1 m³ = 1.000 L.',
      m: 'Conte os cubos de 10 cm: 10 em cada direção. {r} é o total?',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Um cubo tem 5 cm de lado por dentro. Quantos mililitros (mL) cabem nele? Um cubinho de 1 cm guarda 1 mL.',
      vis: { t: 'tank', c: 5, l: 5, h: 5, cap: 'Encha o cubo: cada cubinho de 1 cm é 1 mL' },
      o: [],
      d: ['Quantos cubinhos de 1 cm cobrem o fundo?', 'São 25 no fundo. Quantas camadas?'],
      e: '5 × 5 = 25 cubinhos no fundo, em 5 camadas: 125 mL.',
      m: '{r} mL não enchem o cubo. Conte o fundo e as camadas.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Um tanque mede 2 m × 1 m no fundo. A água está a 1,5 m de altura. Quantos litros de água há nele? 1 m³ tem 1.000 litros.',
      vis: { t: 'tank', c: 2, l: 1, h: 2, fill: 1.5, cap: 'Cada bloco de 1 m guarda 1.000 litros' },
      o: [],
      d: ['Quantos metros cúbicos de água são?', '2 × 1 × 1,5 = 3 m³. Passe para litros.'],
      e: '2 × 1 × 1,5 = 3 m³. 3 × 1.000 = 3.000 litros.',
      m: '{r} litros são {r/1000} m³. A água tem 2 × 1 × 1,5 m³.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: 'O fundo de um aquário mede 60 cm × 30 cm. A água está a 25 cm de altura. Quantos litros de água há nele?',
      vis: { t: 'tank', c: 6, l: 3, h: 4, fill: 2.5 },
      o: [],
      d: [
        'Use cubos de 10 cm: cada um guarda 1 litro. Quantos cobrem o fundo?',
        'São 6 × 3 = 18 no fundo. A água tem 2 camadas e meia.',
      ],
      e: '6 × 3 = 18 litros por camada de 10 cm. 18 × 2,5 = 45 litros.',
      m: '{r} litros não batem com 18 litros por camada e 2,5 camadas.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: 'Um micrômetro é a milésima parte de 1 milímetro. Quantos micrômetros há em 2 cm?',
      vis: { t: 'power', m: 2, min: 0, max: 3 },
      o: [],
      d: [
        'Primeiro passe 2 cm para milímetros.',
        'São 20 mm. Cada milímetro tem 1.000 micrômetros.',
      ],
      e: '2 cm = 20 mm. 20 × 1.000 = 20.000 micrômetros.',
      m: '{r} não bate. 2 cm são 20 mm, e cada milímetro tem 1.000 micrômetros.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: 'Cada vídeo ocupa 1.500 MB. Quantos vídeos inteiros cabem em um cartão de 32 GB? Use 1 GB = 1.000 MB.',
      vis: {
        t: 'test',
        cap: 'Ponha vídeos no cartão de 32.000 MB',
        l: 'Vídeos',
        max: 40,
        leap: 5,
        rows: [['{v} × 1.500', '1500*v', 32000]],
      },
      o: [],
      d: ['32 GB são quantos MB?', 'São 32.000 MB. Quantas vezes o 1.500 cabe em 32.000?'],
      e: '32 GB = 32.000 MB. 21 × 1.500 = 31.500 e sobram 500 MB. O 22º não cabe: são 21.',
      m: '{r} vídeos ocupam {r*1500} MB. O cartão tem 32.000 MB.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: 'Uma torneira pinga 5 mL a cada 10 segundos. Quantos litros ela gasta em 1 dia?',
      vis: { t: 'ratio', x: 'Horas', y: 'Litros', k: 1.8, max: 12, goal: '1 dia' },
      keys: [','],
      o: [],
      d: [
        'Quantos mL por minuto? E por hora?',
        'São 30 mL por minuto e 1.800 mL por hora. O dia tem 24 horas.',
      ],
      e: '6 × 5 = 30 mL por minuto. 30 × 60 = 1.800 mL por hora. 1.800 × 24 = 43.200 mL = 43,2 litros.',
      m: '{r} litros não batem com 1,8 litro por hora durante 24 horas.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'porcentagem',
      kind: 'numeric',
      q: 'Quanto é 15% de 120?',
      vis: { t: 'percent', base: 120, max: 100, d: 5 },
      o: [],
      d: ['Quanto é 10% de 120?', '10% são 12. E 5% são a metade disso.'],
      e: '10% de 120 = 12 e 5% = 6. 12 + 6 = 18.',
      m: '{r} não é 12 + 6. Junte 10% com 5%.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'porcentagem',
      kind: 'numeric',
      q: '12 é quantos por cento de 48?',
      vis: { t: 'percent', base: 48, max: 100, d: 5, goal: 12 },
      o: [],
      d: ['48 são 100%. Quanto são 50%?', '50% são 24. Ainda é o dobro de 12.'],
      e: '12 ÷ 48 = 0,25, que é 25%. Outro jeito: 24 é 50%, e a metade é 25%.',
      m: '{r}% de 48 dá {r*48/100}. Precisa dar 12.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'porcentagem',
      kind: 'numeric',
      q: 'Um jogo custa R$ 80 e aumenta 5%. Qual é o novo preço, em reais?',
      vis: { t: 'percent', base: 80, max: 125, d: 5, start: 100, unit: 'R$ ' },
      o: [],
      d: ['Quanto é 5% de 80?', '5% de 80 são 4. Some ao preço.'],
      e: '5% de 80 = 4. 80 + 4 = 84 reais. É o mesmo que 105% de 80.',
      m: 'R$ {r} não é R$ 80 mais os 5%.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'porcentagem',
      kind: 'numeric',
      q: 'Debinha acertou 27 de 36 perguntas. Quantos por cento ela acertou?',
      vis: { t: 'percent', base: 36, max: 100, d: 5, goal: 27 },
      o: [],
      d: ['36 são 100%. Quanto vale 25%?', '25% de 36 são 9. Quantas vezes o 9 cabe em 27?'],
      e: '27 ÷ 36 = 3/4 = 75%.',
      m: '{r}% de 36 dá {r*36/100}. Precisa dar 27.',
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
      i: 900,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Um carro anda 150 km em 2 horas, sempre na mesma velocidade. Quantos quilômetros ele anda em 1 hora?',
      vis: {
        t: 'test',
        cap: 'Teste uma velocidade',
        l: 'Velocidade',
        max: 120,
        d: 5,
        leap: 20,
        rows: [['2 horas a {v} km/h', '2*v', 150]],
      },
      o: [],
      d: ['Reparta os 150 km em 2 horas iguais.', 'Quanto é a metade de 150?'],
      e: '150 ÷ 2 = 75 km em cada hora. A velocidade é 75 km/h.',
      m: 'A {r} km por hora, em 2 horas ele anda {r*2} km. Precisa dar 150.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Uma cidade tem 90.000 habitantes em 300 km². Qual é a densidade, ou seja, quantos habitantes há em cada km², em média?',
      vis: {
        t: 'test',
        cap: 'Teste uma densidade',
        l: 'Por km²',
        max: 600,
        d: 10,
        leap: 100,
        rows: [['300 km² × {v}', '300*v', 90000]],
      },
      o: [],
      d: [
        'Reparta os habitantes entre os quilômetros quadrados.',
        '90.000 ÷ 300. Tire dois zeros de cada um: 900 ÷ 3.',
      ],
      e: '90.000 ÷ 300 = 300 habitantes por km².',
      m: 'Com {r} em cada km², seriam {r*300} habitantes. São 90.000.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Um ônibus anda a 90 km/h. Quantos quilômetros ele percorre em 40 minutos?',
      vis: {
        t: 'ratio',
        x: 'Minutos',
        y: 'Quilômetros',
        k: 1.5,
        max: 20,
        d: 10,
        goal: '40 minutos',
      },
      o: [],
      d: [
        '90 km/h são 90 km em 60 minutos. Quanto em 10 minutos?',
        'São 15 km em 10 minutos. Quantas vezes 10 cabe em 40?',
      ],
      e: '90 km em 60 min são 15 km a cada 10 min. 4 × 15 = 60 km.',
      m: '{r} km em 40 minutos dá {r*1.5} km em 1 hora. Precisa dar 90.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'A bateria estava em 78% e perde 12% da carga total por hora. Em quantas horas ela chega a 18%?',
      vis: {
        t: 'test',
        cap: 'Teste as horas',
        l: 'Horas',
        max: 6,
        rows: [['78 − 12 × {v}', '78-12*v', 18]],
      },
      o: [],
      d: ['Quanto a bateria perde ao todo, de 78 a 18?', 'Perde 60. Quantas vezes 12 cabe em 60?'],
      e: '78 − 18 = 60. 60 ÷ 12 = 5 horas.',
      m: 'Em {r} horas, a bateria vai a {78-r*12}%. Precisa ir a 18%.',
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
        base: 240,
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
        base: 270,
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
        base: 28,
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
        base: 45,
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
      i: 900,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Numa planta, 1 cm vale 50 cm de verdade. Uma parede tem 6 cm na planta. Quantos metros ela tem de verdade?',
      vis: {
        t: 'ratio',
        x: 'Centímetros na planta',
        y: 'Centímetros de verdade',
        k: 50,
        max: 10,
        goal: '6 cm na planta',
      },
      o: [],
      d: ['Quantos centímetros de verdade são 6 × 50?', 'São 300 cm. Cada metro tem 100 cm.'],
      e: '6 × 50 = 300 cm, que são 3 metros.',
      m: '{r} metros são {r*100} cm. Precisa dar 6 × 50.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Numa maquete, cada 1 cm vale 250 cm de verdade (escala 1:250). Um prédio tem 10 m. Quantos centímetros ele tem na maquete?',
      vis: {
        t: 'ratio',
        x: 'Centímetros na maquete',
        y: 'Centímetros de verdade',
        k: 250,
        max: 8,
        goal: '10 metros',
      },
      o: [],
      d: ['Passe 10 m para centímetros.', 'São 1.000 cm. Quantas vezes o 250 cabe em 1.000?'],
      e: '10 m = 1.000 cm. 1.000 ÷ 250 = 4 cm.',
      m: '{r} cm na maquete são {r*250} cm de verdade. O prédio tem 1.000 cm.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Uma foto de 4 cm por 6 cm é ampliada. O lado de 4 cm vira 10 cm. Quanto mede agora o lado de 6 cm?',
      vis: {
        t: 'test',
        cap: 'Use o mesmo número de vezes nos dois lados',
        l: 'Vezes',
        max: 5,
        min: 1,
        start: 1,
        d: 0.5,
        rows: [
          ['4 × {v}', '4*v', 10],
          ['6 × {v}', '6*v'],
        ],
      },
      o: [],
      d: ['Quantas vezes o 4 cresceu para virar 10?', 'Cresceu 2,5 vezes. Faça o mesmo com o 6.'],
      e: '10 ÷ 4 = 2,5. 6 × 2,5 = 15 cm.',
      m: '6 cm virando {r} cm precisa crescer igual a 4 cm virando 10 cm.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'O lado de um quadrado mede 3 cm e dobra. A área fica quantas vezes maior?',
      vis: {
        t: 'test',
        cap: 'Aumente o lado e compare as áreas',
        l: 'Fator',
        min: 1,
        max: 4,
        start: 1,
        rows: [
          ['Lado: 3 × {v}', '3*v'],
          ['Área: lado × lado', '9*v*v'],
        ],
      },
      o: [],
      d: ['Qual é a área antes? E depois?', 'Antes: 3 × 3 = 9. Depois: 6 × 6 = 36.'],
      e: '9 cm² viram 36 cm². 36 ÷ 9 = 4 vezes.',
      m: 'A área vai de 9 para 36. Isso é {r} vezes?',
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
        sideA: 4,
        sideB: 3,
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
        sideA: 5,
        sideB: 4,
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
        scale: 4,
        sideA: 4,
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
      i: 900,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: '5x − 8 = 2x + 7. Quanto vale x?',
      vis: {
        t: 'test',
        cap: 'Procure o x que iguala os dois lados',
        l: 'x',
        max: 12,
        rows: [
          ['5 × {v} − 8', '5*v-8'],
          ['2 × {v} + 7', '2*v+7'],
        ],
      },
      keys: ['−'],
      o: [],
      d: ['Tire 2x dos dois lados. O que sobra?', 'Sobra 3x − 8 = 7. Agora some 8 dos dois lados.'],
      e: '5x − 2x = 7 + 8, então 3x = 15 e x = 5.',
      m: 'Com x = {r}, a esquerda dá {5*r-8} e a direita dá {2*r+7}.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'x² = 49, e x é positivo. Quanto vale x?',
      vis: { t: 'test', l: 'x', min: -10, max: 10, rows: [['{v} × {v}', 'v*v', 49]] },
      keys: ['−'],
      o: [],
      d: ['Que número vezes ele mesmo dá 49?', '6 × 6 = 36 e 8 × 8 = 64. Qual fica no meio?'],
      e: '7 × 7 = 49. O −7 também serviria, mas aqui x é positivo.',
      m: '{r} × {r} = {r*r}. Precisa dar 49.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: '2x² = 72, e x é positivo. Quanto vale x?',
      vis: { t: 'test', l: 'x', max: 10, rows: [['2 × {v} × {v}', '2*v*v', 72]] },
      keys: ['−'],
      o: [],
      d: ['Divida os dois lados por 2.', 'x² = 36. Que número vezes ele mesmo dá 36?'],
      e: '2x² = 72, então x² = 36 e x = 6.',
      m: 'Com x = {r}, 2 × {r} × {r} = {2*r*r}. Precisa dar 72.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Três números pares seguidos somam 48. Qual é o maior deles?',
      vis: {
        t: 'test',
        cap: 'Teste o menor dos três',
        l: 'Menor',
        min: 0,
        max: 30,
        d: 2,
        rows: [['{v} + os dois pares seguintes', '3*v+6', 48]],
      },
      o: [],
      d: [
        'Chame o menor de x. Os outros são x + 2 e x + 4.',
        '3x + 6 = 48. Quanto vale x? Depois ache o maior.',
      ],
      e: '3x + 6 = 48, então 3x = 42 e x = 14. Os números são 14, 16 e 18.',
      m: 'Se o maior é {r}, a soma dos três dá {3*r-6}. Precisa dar 48.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'numeric',
      q: 'Neste quadrado mágico, toda linha, coluna e diagonal dá a mesma soma. A linha do meio é 1, 5 e 9. A primeira começa com 6 e 7. Que número falta nela?',
      vis: { t: 'magic', cells: [6, 7, 'v', 1, 5, 9], max: 15 },
      o: [],
      d: ['Qual é a soma da linha do meio?', 'A soma é 15. Quanto é 6 + 7?'],
      e: '1 + 5 + 9 = 15. Na primeira linha, 15 − 6 − 7 = 2.',
      m: '6 + 7 + {r} = {r+13}. A linha do meio dá 1 + 5 + 9 = 15.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'numeric',
      q: 'Neste quadrado mágico, toda linha, coluna e diagonal soma 0. A primeira linha começa com 3 e −4. Que número falta nela?',
      vis: { t: 'magic', cells: [3, -4, 'v', -2, 0, 2], min: -9, max: 9 },
      keys: ['−'],
      o: [],
      d: ['Quanto é 3 + (−4)?', '3 + (−4) = −1. O que somado a −1 dá 0?'],
      e: '3 − 4 = −1. O oposto de −1 é 1, e −1 + 1 = 0.',
      m: '3 − 4 + ({r}) = {r-1}. Precisa dar 0.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'numeric',
      q: 'Três números seguidos somam 51. Qual é o número do meio?',
      vis: {
        t: 'test',
        cap: 'Teste o número do meio',
        l: 'Meio',
        max: 30,
        leap: 5,
        rows: [['Um a menos + {v} + um a mais', '3*v', 51]],
      },
      o: [],
      d: [
        'Um é o do meio menos 1, e o outro é o do meio mais 1.',
        'O −1 e o +1 se cancelam. A soma é 3 vezes o do meio.',
      ],
      e: 'A soma é 3 vezes o do meio. 51 ÷ 3 = 17: 16 + 17 + 18 = 51.',
      m: 'Com {r} no meio, a soma é {3*r}. Precisa dar 51.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'choice',
      q: 'Qual par (x, y) serve nas duas contas ao mesmo tempo: x + y = 7 e x − y = 1?',
      vis: {
        t: 'graph',
        lines: [
          [-1, 7],
          [1, -1],
        ],
        xs: [0, 7],
        ys: [0, 8],
      },
      o: ['(3, 4)', '(5, 2)', '(4, 3)', '(3, 2)'],
      d: [
        'Teste cada par na primeira conta: a soma dá 7?',
        'Agora teste os que sobraram na segunda: x menos y dá 1?',
      ],
      e: '4 + 3 = 7 e 4 − 3 = 1. Só o par (4, 3) serve nas duas. É onde as duas retas se cruzam.',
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
      i: 900,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'No estacionamento há 14 veículos, entre carros e motos. Ao todo são 44 rodas. Quantos são os carros?',
      vis: {
        t: 'test',
        cap: 'Troque motos por carros',
        l: 'Carros',
        max: 14,
        rows: [['4 × {v} + 2 × motos', '2*v+28', 44]],
      },
      o: [],
      d: [
        'Se todos fossem motos, quantas rodas seriam?',
        'Seriam 28 rodas. Cada carro no lugar de uma moto põe mais 2.',
      ],
      e: '14 × 2 = 28 rodas. Faltam 44 − 28 = 16, e 16 ÷ 2 = 8 carros. Confira: 8 × 4 + 6 × 2 = 44.',
      m: 'Com {r} carros e {14-r} motos, são {28+2*r} rodas. Precisa dar 44.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: '2x + y = 17 e x + y = 11. Quanto vale y?',
      vis: {
        t: 'test',
        cap: 'Teste o x. O y completa 11',
        l: 'x',
        max: 11,
        rows: [['2 × {v} + o y', 'v+11', 17]],
      },
      o: [],
      d: [
        'Compare as duas contas. O que a primeira tem a mais?',
        'Ela tem um x a mais: 17 − 11 = 6. Então x = 6.',
      ],
      e: 'A diferença das contas é x: 17 − 11 = 6. Como 6 + y = 11, y = 5.',
      m: 'Se y = {r}, então x = {11-r}, e 2x + y dá {22-r}. Precisa dar 17.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'sistemas',
      kind: 'choice',
      q: 'As retas x + y = 6 e y = 2x se cruzam em um ponto. Qual é esse ponto?',
      vis: {
        t: 'graph',
        lines: [
          [-1, 6],
          [2, 0],
        ],
        xs: [0, 6],
        ys: [0, 8],
      },
      o: ['(4, 2)', '(2, 4)', '(3, 3)', '(3, 6)'],
      d: [
        'No ponto do cruzamento, as duas contas são verdadeiras. O y é o dobro do x.',
        'Troque o y por 2x: x + 2x = 6.',
      ],
      e: 'x + 2x = 6, então 3x = 6 e x = 2. O y é o dobro: 4. O ponto é (2, 4).',
      m: 'Com x = {r}, a soma pede y = {11-r} e a diferença pede y = {r-3}. O y tem de ser o mesmo.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: 'Uma sequência começa em 5 e aumenta de 4 em 4. Qual é o 10º número?',
      vis: { t: 'seq', vals: [5, 9, 13, 17, 21, 25] },
      o: [],
      d: [
        'O 1º número já é 5. Quantos passos faltam até o 10º?',
        'São 9 passos de 4. Some tudo a 5.',
      ],
      e: 'Do 1º ao 10º são 9 passos: 5 + 9 × 4 = 41.',
      m: '{r} não é 5 mais 9 passos de 4.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: 'Numa sequência, o número da posição n é 3 × n + 2. Qual é o 20º número?',
      vis: { t: 'seq', vals: [5, 8, 11, 14, 17, 20] },
      o: [],
      d: ['Na 1ª posição, 3 × 1 + 2 = 5. Que n você usa para a 20ª?', 'Troque o n por 20.'],
      e: '3 × 20 + 2 = 62.',
      m: 'Na posição 20, a conta é 3 × 20 + 2. Você chegou a {r}.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: '1, 1, 2, 3, 5, 8, □. Cada número nasce dos dois que vêm antes. Que número vai no □?',
      vis: { t: 'seq', vals: [1, 1, 2, 3, 5, 8] },
      o: [],
      d: ['Olhe o 8: ele é 3 + 5. E o 5?', 'Some os dois últimos: 5 e 8.'],
      e: 'Cada número é a soma dos dois de antes: 5 + 8 = 13.',
      m: '{r} não segue a regra. Use os dois últimos números.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: '1 quadrado usa 4 palitos. 2 quadrados lado a lado usam 7, e 3 usam 10. Quantos palitos usam 10 quadrados?',
      vis: {
        t: 'seq',
        vals: [4, 7, 10, 13, 16],
        names: ['1 quadrado', '2 quadrados', '3 quadrados', '4 quadrados', '5 quadrados'],
      },
      o: [],
      d: [
        'Quantos palitos cada novo quadrado acrescenta?',
        'O primeiro usa 4. Os outros 9 usam 3 cada um, porque dividem um lado.',
      ],
      e: '4 + 9 × 3 = 31. Outro jeito: 3 × 10 + 1.',
      m: '{r} palitos não fecham 10 quadrados: 4 no primeiro e 3 em cada um dos outros.',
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
      i: 900,
      j: 0,
      t: 'calendario',
      kind: 'choice',
      q: 'Hoje é segunda-feira. Que dia da semana foi há 40 dias?',
      vis: {
        t: 'seq',
        vals: ['Segunda', 'Domingo', 'Sábado', 'Sexta'],
        names: ['hoje', 'há 1 dia', 'há 2 dias', 'há 3 dias'],
        cap: 'Volte um dia de cada vez',
      },
      o: ['Sábado', 'Quinta-feira', 'Quarta-feira', 'Segunda-feira'],
      d: [
        'De 7 em 7 dias, o dia da semana volta a ser segunda. Quantas semanas inteiras há em 40 dias?',
        '40 = 5 × 7 + 5. Volte só 5 dias a partir da segunda.',
      ],
      e: '40 = 5 semanas + 5 dias. Voltando 5 dias da segunda: domingo, sábado, sexta, quinta, quarta.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'calendario',
      kind: 'numeric',
      q: 'As luzes acendem nesta ordem: verde, azul, amarelo, azul. Depois a ordem se repete. Nas 50 primeiras luzes, quantas são azuis?',
      vis: {
        t: 'seq',
        vals: ['Verde', 'Azul', 'Amarelo', 'Azul', 'Verde', 'Azul'],
        cap: 'Acenda as luzes, uma de cada vez',
      },
      o: [],
      d: [
        'Quantas azuis há em cada grupo de 4?',
        '50 = 12 × 4 + 2. São 12 grupos inteiros e mais 2 luzes: verde e azul.',
      ],
      e: '12 grupos têm 12 × 2 = 24 azuis. As 2 últimas são verde e azul: mais 1. Total: 25.',
      m: '{r} não bate: são 12 grupos inteiros e mais 2 luzes.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'calendario',
      kind: 'numeric',
      q: 'Qual é o último algarismo de 2⁵⁰?',
      vis: {
        t: 'seq',
        vals: [2, 4, 8, 16, 32, 64, 128, 256],
        names: ['2¹', '2²', '2³', '2⁴', '2⁵', '2⁶', '2⁷', '2⁸'],
      },
      o: [],
      d: [
        'Olhe só o final: 2, 4, 8, 16, 32… Os finais se repetem?',
        'Os finais são 2, 4, 8, 6, e voltam de 4 em 4. 50 dividido por 4 deixa que resto?',
      ],
      e: 'Os finais são 2, 4, 8, 6 e se repetem. 50 = 12 × 4 + 2, então vale o 2º final: 4.',
      m: 'Os finais possíveis são 2, 4, 8 e 6. Em que lugar do ciclo cai o 50?',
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
      i: 900,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Uma máquina multiplica o número por 3 e depois tira 5. Entrou o −2. Que número sai?',
      vis: {
        t: 'test',
        cap: 'Veja a máquina com outras entradas',
        l: 'Entrada',
        min: 0,
        max: 6,
        rows: [['3 × {v} − 5', '3*v-5']],
      },
      keys: ['−'],
      o: [],
      d: ['Quanto é 3 × (−2)?', '3 × (−2) = −6. Agora tire 5.'],
      e: '3 × (−2) = −6 e −6 − 5 = −11.',
      m: '{r} não segue a ordem: primeiro vezes 3, depois tira 5.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Uma máquina dobra o número e depois soma 7. Saiu 1. Que número entrou?',
      vis: {
        t: 'test',
        cap: 'Teste a entrada',
        l: 'Entrada',
        min: -10,
        max: 10,
        rows: [['2 × {v} + 7', '2*v+7', 1]],
      },
      keys: ['−'],
      o: [],
      d: ['Volte de trás para a frente: desfaça o + 7.', '1 − 7 = −6. Agora desfaça o dobro.'],
      e: 'Desfazendo: 1 − 7 = −6 e −6 ÷ 2 = −3.',
      m: 'Entrando {r}, sai {2*r+7}. Precisa sair 1.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'f(x) = 2x + 6. Quanto vale f(−4)?',
      vis: {
        t: 'test',
        cap: 'Veja a função com outros valores',
        l: 'x',
        max: 6,
        rows: [['f({v}) = 2 × {v} + 6', '2*v+6']],
      },
      keys: ['−'],
      o: [],
      d: ['f(−4) quer dizer: troque o x por −4.', '2 × (−4) = −8. Agora some 6.'],
      e: '2 × (−4) + 6 = −8 + 6 = −2.',
      m: 'Troque o x por −4: 2 × (−4) + 6. Você chegou a {r}.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'f(x) = 3x − 5. Para qual x a função dá 10?',
      vis: { t: 'test', cap: 'Procure o x', l: 'x', max: 12, rows: [['3 × {v} − 5', '3*v-5', 10]] },
      o: [],
      d: ['Escreva 3x − 5 = 10. O que você desfaz primeiro?', '3x = 15. Agora divida por 3.'],
      e: '3x − 5 = 10, então 3x = 15 e x = 5.',
      m: 'f({r}) = {3*r-5}. Precisa dar 10.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'Um aplicativo de transporte cobra R$ 6 fixos e mais R$ 2,50 por quilômetro. Quantos reais custa uma viagem de 8 km?',
      vis: {
        t: 'ratio',
        x: 'Quilômetros',
        y: 'Preço',
        k: 2.5,
        c: 6,
        max: 6,
        uy: 'R$ ',
        goal: '8 km',
      },
      o: [],
      d: ['Quanto custam só os 8 quilômetros?', '8 × 2,50 = 20. Some a parte fixa.'],
      e: '8 × 2,50 = 20 e 20 + 6 = 26 reais.',
      m: 'R$ {r} não é 6 fixos mais 8 vezes 2,50.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'funcao',
      kind: 'choice',
      q: 'Uma tabela mostra: x = 0 dá 3, x = 1 dá 5 e x = 2 dá 7. Qual regra faz isso?',
      vis: {
        t: 'table',
        head: ['x', 'y'],
        rows: [
          ['0', '3'],
          ['1', '5'],
          ['2', '7'],
        ],
        cap: 'Compare uma linha com a outra',
      },
      o: ['y = 3x + 2', 'y = x + 3', 'y = 2x + 3', 'y = 5x'],
      d: [
        'Quando o x aumenta 1, quanto o y aumenta?',
        'Aumenta 2: a regra tem 2x. E quando x é 0, quanto dá?',
      ],
      e: 'O y sobe de 2 em 2 e começa em 3: y = 2x + 3.',
      m: 'Troque x por 6 em 2x + 3: 2 × 6 primeiro, e depois + 3.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'Uma reta passa por (0, 1) e por (2, 7). Quando o x aumenta 1, quanto o y aumenta?',
      vis: {
        t: 'graph',
        lines: [[3, 1]],
        xs: [0, 4],
        ys: [0, 14],
        pts: [
          [0, 1],
          [2, 7],
        ],
        d: 2,
      },
      o: [],
      d: [
        'De um ponto ao outro, quanto o y subiu? E quanto o x andou?',
        'O y subiu 6 enquanto o x andou 2.',
      ],
      e: '7 − 1 = 6 para 2 passos do x. 6 ÷ 2 = 3 em cada passo: y = 3x + 1.',
      m: 'Subindo {r} por passo, em 2 passos a reta iria de 1 até {2*r+1}. Ela vai até 7.',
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
      i: 900,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: '2⁵ × 2³ = 2 elevado a quanto?',
      vis: {
        t: 'seq',
        vals: [2, 2, 2, 2, 2, 2, 2, 2],
        names: ['2⁵', '2⁵', '2⁵', '2⁵', '2⁵', '2³', '2³', '2³'],
        cap: 'Abra os fatores, um de cada vez',
      },
      o: [],
      d: [
        '2⁵ são quantos fatores 2? E 2³?',
        'São 5 fatores de um lado e 3 do outro, todos multiplicados.',
      ],
      e: '5 fatores 2 com mais 3 fatores 2 são 8 fatores 2: 2⁸ = 256.',
      m: 'Conte todos os fatores 2 das duas potências. Você contou {r}.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'Quanto é 5⁰ + 5¹?',
      vis: {
        t: 'seq',
        vals: [125, 25, 5],
        names: ['5³', '5²', '5¹'],
        cap: 'Cada passo divide por 5',
      },
      o: [],
      d: [
        'De 5² para 5¹, você divide por 5. E de 5¹ para 5⁰?',
        '5¹ = 5. Dividindo por 5 mais uma vez, quanto dá?',
      ],
      e: '5¹ = 5 e 5⁰ = 5 ÷ 5 = 1. 5 + 1 = 6.',
      m: '{r} não é 5⁰ mais 5¹. Ache cada potência separada.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'Quanto é 2⁻³? Responda com uma fração.',
      vis: {
        t: 'seq',
        vals: [8, 4, 2, 1, '1/2', '1/4'],
        names: ['2³', '2²', '2¹', '2⁰', '2⁻¹', '2⁻²'],
        cap: 'Cada passo divide por 2',
      },
      keys: ['/'],
      o: [],
      d: [
        'De 2¹ para 2⁰, você divide por 2. Continue dividindo.',
        '2⁰ = 1, 2⁻¹ = 1/2 e 2⁻² = 1/4. Falta um passo.',
      ],
      e: '1, 1/2, 1/4, 1/8. O 2⁻³ é 1 dividido por 2³, que é 1/8.',
      m: '{r} não está na fila 1, 1/2, 1/4… Divida por 2 mais uma vez.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'Elevar um número a 1/2 é o mesmo que achar a raiz quadrada dele. Quanto é 25 elevado a 1/2?',
      vis: { t: 'test', l: 'Número', max: 13, rows: [['{v} × {v}', 'v*v', 25]] },
      o: [],
      d: ['Que número vezes ele mesmo dá 25?', '4 × 4 = 16 e 6 × 6 = 36. Qual fica no meio?'],
      e: '5 × 5 = 25. Então 25 elevado a 1/2 é a raiz quadrada de 25, que é 5.',
      m: '{r} × {r} = {r*r}. Precisa dar 25.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'Quanto vale x² − 5x quando x = −3?',
      vis: {
        t: 'test',
        cap: 'Veja a conta com outros valores',
        l: 'x',
        max: 6,
        rows: [['{v} × {v} − 5 × {v}', 'v*v-5*v']],
      },
      keys: ['−'],
      o: [],
      d: [
        'Troque o x por −3. Quanto é (−3) × (−3)?',
        '(−3)² = 9 e 5 × (−3) = −15. Agora tire −15 de 9.',
      ],
      e: '(−3)² = 9. 5 × (−3) = −15. 9 − (−15) = 9 + 15 = 24.',
      m: 'Faça as duas partes separadas, com x = −3. Você chegou a {r}.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'Quanto vale a² − b² quando a = 3 e b = −2?',
      vis: {
        t: 'split',
        rows: ['a', '+b'],
        cols: ['a', '−b'],
        show: [
          ['a²', '−ab'],
          ['+ab', '−b²'],
        ],
      },
      o: [],
      d: ['Quanto é (−2) × (−2)?', '3² = 9 e (−2)² = 4. Agora faça 9 − 4.'],
      e: '3² = 9 e (−2)² = 4. 9 − 4 = 5. É o mesmo que (a + b) × (a − b) = 1 × 5.',
      m: '{r} não é 3² − (−2)². Ache cada quadrado e depois tire.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'Uma bola é jogada para cima. Depois de t segundos, a altura é 20t − 5t², em metros. Qual é a altura aos 3 segundos?',
      vis: {
        t: 'graph',
        curve: [-5, 20],
        lines: null,
        xs: [0, 4],
        ys: [0, 24],
        mark: 4,
        d: 2,
        names: ['tempo', 'Altura'],
      },
      keys: ['−'],
      o: [],
      d: ['Troque o t por 3. Quanto é 3²?', '20 × 3 = 60 e 5 × 9 = 45. Agora tire.'],
      e: '20 × 3 − 5 × 9 = 60 − 45 = 15 metros.',
      m: '{r} metros não é 60 − 45. Troque o t por 3 nas duas partes.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'paridade',
      kind: 'numeric',
      q: 'Some dois números ímpares seguidos: 5 + 7, 7 + 9, 9 + 11… Qual é o maior número que divide todas essas somas?',
      vis: {
        t: 'test',
        cap: 'Troque o primeiro ímpar',
        l: 'Ímpar',
        min: 1,
        max: 21,
        start: 1,
        d: 2,
        rows: [['{v} + o próximo ímpar', '2*v+2']],
      },
      o: [],
      d: [
        'As somas são 12, 16, 20… De quanto em quanto elas andam?',
        'Elas andam de 4 em 4. O 4 divide 12, 16 e 20?',
      ],
      e: 'Dois ímpares seguidos são 2n − 1 e 2n + 1. A soma é 4n, sempre múltiplo de 4.',
      m: '{r} divide 12, 16 e 20 ao mesmo tempo?',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'paridade',
      kind: 'choice',
      q: 'Dedé somou 7 números ímpares. O resultado é par ou ímpar?',
      vis: {
        t: 'seq',
        vals: [3, 8, 15, 24],
        names: ['só o 3', '+ 5', '+ 7', '+ 9'],
        cap: 'Some mais um ímpar de cada vez',
      },
      o: ['Par', 'Ímpar', 'Depende dos números'],
      d: [
        'Junte os ímpares em duplas. Ímpar + ímpar dá o quê?',
        'São 3 duplas, todas pares, e sobra 1 ímpar.',
      ],
      e: 'Cada dupla de ímpares dá par. São 3 duplas e sobra 1 ímpar: par + ímpar = ímpar.',
      m: 'Ao formar pares, só podem sobrar 0 ou 1 peça.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'paridade',
      kind: 'choice',
      q: 'a é par e b é ímpar. Qual conta dá sempre um número par?',
      vis: {
        t: 'test',
        cap: 'O a vale 4. Troque o b',
        l: 'b',
        min: 1,
        max: 15,
        start: 1,
        d: 2,
        rows: [
          ['4 × {v}', '4*v', null, 'par'],
          ['4 + {v}', '4+v', null, 'par'],
          ['{v} × {v}', 'v*v', null, 'par'],
        ],
      },
      o: ['a + b', 'b × b', 'a × b', 'a + 1'],
      d: [
        'Teste com a = 4 e b = 3 em cada conta.',
        'Um número par vezes qualquer inteiro dá o quê?',
      ],
      e: 'a = 2 × alguma coisa, então a × b também é 2 × alguma coisa: sempre par.',
      m: 'Ao formar pares, só podem sobrar 0 ou 1 peça.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'paridade',
      kind: 'choice',
      q: 'n é um número inteiro qualquer. Qual conta dá sempre um número ímpar?',
      vis: {
        t: 'test',
        cap: 'Troque o n e veja o que nunca muda',
        l: 'n',
        max: 10,
        start: 1,
        rows: [
          ['2 × {v} + 1', '2*v+1', null, 'par'],
          ['{v} + 1', 'v+1', null, 'par'],
          ['3 × {v}', '3*v', null, 'par'],
        ],
      },
      o: ['n + 1', '2n + 1', '3n', '2n + 2'],
      d: [
        '2n é sempre par. O que acontece quando você soma 1?',
        'Teste cada conta com n = 1 e com n = 2.',
      ],
      e: '2n é par para qualquer n. Somando 1, o resultado é sempre ímpar.',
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
        n: 36,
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
      i: 900,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Numa fila de 12 pessoas, Dedé é o 5º contando da direita. Quantas pessoas estão à esquerda dele?',
      vis: { t: 'queue', n: 12 },
      o: [],
      d: ['Quantas pessoas estão à direita dele?', 'São 4 à direita, e mais o Dedé. Tire das 12.'],
      e: 'À direita há 4 pessoas. 12 − 4 − 1 = 7 pessoas à esquerda.',
      m: '{r} à esquerda, mais Dedé, mais 4 à direita dá {r+5}. A fila tem 12.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Numa fila de 20 pessoas, Dedé é o 5º da esquerda. Debinha está à direita dele, com 6 pessoas entre os dois. Qual é o lugar dela, contando da esquerda?',
      vis: { t: 'queue', n: 20 },
      o: [],
      d: [
        'Quem está logo depois do Dedé é o 6º. Conte 6 pessoas a partir daí.',
        'As 6 pessoas são do 6º ao 11º. Quem vem depois?',
      ],
      e: 'As 6 pessoas ocupam do 6º ao 11º lugar. Debinha é a 12ª: 5 + 6 + 1.',
      m: 'No {r}º lugar, quantas pessoas ficam entre ela e o 5º? Precisam ser 6.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Uma cerca reta tem 30 m, com um poste a cada 5 m e um poste em cada ponta. Quantos postes são?',
      vis: {
        t: 'seq',
        vals: [0, 5, 10, 15],
        names: ['1º poste', '2º poste', '3º poste', '4º poste'],
        cap: 'Ponha os postes: em que metro fica cada um?',
      },
      o: [],
      d: [
        'Quantos espaços de 5 m cabem em 30 m?',
        'São 6 espaços. Quantos postes seguram 1 espaço? E 2 espaços?',
      ],
      e: '30 ÷ 5 = 6 espaços. Há sempre um poste a mais que os espaços: 7.',
      m: 'Com {r} postes, há {r-1} espaços de 5 m. Precisam ser 6.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Você guarda 13 peças em 6 caixas. De qualquer jeito, a caixa mais cheia tem pelo menos quantas?',
      vis: { t: 'bins', n: 13, boxes: 6 },
      o: [],
      d: [
        'Reparta do jeito mais igual. Quantas ficam em cada caixa?',
        'Ficam 2 em cada uma e sobra 1. Onde ela entra?',
      ],
      e: '6 × 2 = 12. A 13ª peça entra em alguma caixa, que fica com 3.',
      m: 'Dá para todas as caixas ficarem com menos de {r}? Teste repartindo por igual.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'São 25 bolinhas em 6 potes. De qualquer jeito, o pote mais cheio tem pelo menos quantas?',
      vis: { t: 'bins', n: 25, boxes: 6, name: 'bolinhas', box: 'Pote' },
      o: [],
      d: [
        'Reparta do jeito mais igual. Quantas ficam em cada pote?',
        'Ficam 4 em cada um e sobra 1.',
      ],
      e: '6 × 4 = 24. A 25ª bolinha entra em algum pote, que fica com 5.',
      m: 'Dá para todos os potes ficarem com menos de {r}? Teste repartindo por igual.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Numa sala há 40 pessoas. Pelo menos quantas fazem aniversário no mesmo mês, com certeza?',
      vis: { t: 'bins', n: 40, boxes: 12, name: 'pessoas', box: 'Mês' },
      o: [],
      d: ['Os meses são as caixas. Quantas são?', 'São 12 meses. 40 ÷ 12 dá 3 em cada e sobram 4.'],
      e: '12 × 3 = 36. As outras 4 pessoas caem em algum mês: um deles tem pelo menos 4.',
      m: 'Dá para todos os meses ficarem com menos de {r} pessoas?',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Uma gaveta tem 10 meias azuis e 10 pretas, misturadas. No escuro, quantas meias você tira para ter certeza de um par da mesma cor?',
      vis: {
        t: 'bag',
        colors: [
          ['Azul', 10],
          ['Preta', 10],
        ],
        goal: 2,
      },
      o: [],
      d: [
        'Imagine o pior caso: as duas primeiras são de cores diferentes.',
        'Com uma de cada cor na mão, o que acontece na próxima?',
      ],
      e: 'No pior caso saem uma azul e uma preta. A 3ª repete uma das cores.',
      m: 'Com {r} meias, ainda dá para não ter par? Pense no pior caso.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Um saco tem muitas balas de 3 sabores. Sem olhar, quantas você tira para ter certeza de 3 do mesmo sabor?',
      vis: {
        t: 'bag',
        colors: [
          ['Uva', 8],
          ['Limão', 8],
          ['Morango', 8],
        ],
        goal: 3,
      },
      o: [],
      d: [
        'Quantas balas você pode ter sem nenhum sabor chegar a 3?',
        'No pior caso são 2 de cada sabor: 6 balas.',
      ],
      e: 'Com 2 de cada sabor são 6 balas, sem 3 iguais. A 7ª completa 3 de algum.',
      m: 'Com {r} balas, ainda dá para nenhum sabor ter 3? Pense no pior caso.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Da escola ao parque há 3 caminhos. Do parque ao museu há 4. De quantos jeitos dá para ir da escola ao museu passando pelo parque?',
      vis: {
        t: 'cells',
        rows: ['A', 'B', 'C'],
        cols: ['1', '2', '3', '4'],
        show: 'par',
        cap: 'Letra: até o parque. Número: até o museu',
      },
      o: [],
      d: [
        'Escolha o 1º caminho. Com quantos do outro trecho ele combina?',
        'Cada um dos 3 combina com os 4.',
      ],
      e: '3 caminhos × 4 caminhos = 12 trajetos.',
      m: '{r} não conta todos os trajetos. Para cada um dos 3 caminhos há 4 continuações.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Zappy tem 4 bonés, 3 óculos e 2 mochilas. De quantos jeitos ele se arruma, usando um de cada?',
      vis: { t: 'slots', names: ['Bonés', 'Óculos', 'Mochilas'], max: 6 },
      o: [],
      d: [
        'Boné e óculos juntos: quantas duplas dá?',
        'São 12 duplas. Cada uma combina com 2 mochilas.',
      ],
      e: '4 × 3 × 2 = 24.',
      m: '{r} não conta tudo. Multiplique as opções das três escolhas.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Uma senha tem 3 algarismos, de 0 a 9, e pode repetir. Quantas senhas existem?',
      vis: { t: 'slots', names: ['1º lugar', '2º lugar', '3º lugar'], max: 10 },
      o: [],
      d: ['Quantos algarismos servem no 1º lugar?', 'São 10 em cada um dos 3 lugares.'],
      e: '10 × 10 × 10 = 1.000 senhas, de 000 a 999.',
      m: 'Em cada lugar cabem 10 algarismos. {r} é 10 × 10 × 10?',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Uma senha tem 3 algarismos, de 0 a 9, todos diferentes. Quantas senhas existem?',
      vis: { t: 'slots', names: ['1º lugar', '2º lugar', '3º lugar'], max: 10 },
      o: [],
      d: ['No 1º lugar servem 10. E no 2º, sem repetir?', 'São 10, depois 9. E no 3º lugar?'],
      e: '10 × 9 × 8 = 720 senhas.',
      m: 'A cada lugar há um algarismo a menos para escolher. {r} é 10 × 9 × 8?',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Quantos números de dois algarismos são ímpares e têm os algarismos diferentes?',
      vis: { t: 'slots', names: ['Unidade', 'Dezena'], max: 10 },
      o: [],
      d: [
        'Comece pelas unidades. Quantos algarismos ímpares há?',
        'São 5 nas unidades. Na dezena não entra o 0 nem o que já foi usado.',
      ],
      e: 'Unidade: 1, 3, 5, 7 ou 9, são 5. Dezena: 9 menos o já usado, são 8. 5 × 8 = 40.',
      m: '{r} não bate. São 5 opções na unidade e, na dezena, fora o 0 e o já usado.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Quantos números de 4 algarismos você forma com 1, 2, 3 e 4, usando cada um uma vez?',
      vis: { t: 'slots', names: ['1º lugar', '2º lugar', '3º lugar', '4º lugar'], max: 6 },
      o: [],
      d: ['Quantas opções há no 1º lugar? E no 2º, sem repetir?', '4 opções, depois 3, depois 2…'],
      e: '4 × 3 × 2 × 1 = 24 números.',
      m: '{r} não é 4 × 3 × 2 × 1. A cada lugar há uma opção a menos.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Um código tem 1 vogal e depois 2 algarismos diferentes, de 0 a 9. Quantos códigos existem?',
      vis: { t: 'slots', names: ['Vogal', '1º algarismo', '2º algarismo'], max: 10 },
      o: [],
      d: [
        'Quantas são as vogais? E o 1º algarismo?',
        'São 5 vogais e 10 algarismos. E no 2º algarismo, sem repetir?',
      ],
      e: '5 × 10 × 9 = 450 códigos.',
      m: '{r} não é 5 × 10 × 9. Confira as opções de cada lugar.',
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
      i: 900,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Numa turma de 30, 16 tocam violão e 12 cantam. Desses, 5 fazem as duas coisas. Quantos só tocam violão?',
      vis: { t: 'sets', a: 'violão', b: 'canto', na: 16, nb: 12, total: 30 },
      o: [],
      d: ['Os 5 que fazem as duas coisas estão dentro dos 16.', 'Tire esses 5 dos 16.'],
      e: '16 tocam violão, e 5 deles também cantam. 16 − 5 = 11.',
      m: '{r} que só tocam, mais 5 dos dois, dá {r+5}. Precisa dar 16.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Numa turma de 30, 16 tocam violão e 12 cantam. Desses, 5 fazem as duas coisas. Quantos fazem pelo menos uma das duas?',
      vis: { t: 'sets', a: 'violão', b: 'canto', na: 16, nb: 12, total: 30 },
      o: [],
      d: [
        'Se você somar 16 + 12, quem conta duas vezes?',
        'Os 5 contaram duas vezes. Tire uma delas.',
      ],
      e: '16 + 12 = 28, mas os 5 contaram duas vezes. 28 − 5 = 23.',
      m: '{r} não bate. Some os dois grupos e conte os 5 uma vez só.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Numa turma de 30, 16 tocam violão e 12 cantam. Desses, 5 fazem as duas coisas. Quantos não fazem nenhuma das duas?',
      vis: { t: 'sets', a: 'violão', b: 'canto', na: 16, nb: 12, total: 30 },
      o: [],
      d: [
        'Primeiro ache quantos fazem pelo menos uma.',
        'São 16 + 12 − 5 = 23. Quantos faltam para 30?',
      ],
      e: '16 + 12 − 5 = 23 fazem alguma coisa. 30 − 23 = 7.',
      m: '{r} sem nenhuma, mais os que fazem alguma, precisa dar 30.',
      transfer: false,
      lab: null,
    },
    {
      i: 70,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Quantas duplas diferentes dá para formar com 4 pessoas?',
      n: [4],
      o: [],
      d: [
        'Escolha uma pessoa. Com quantas ela pode fazer dupla?',
        'Cada uma faz dupla com 3. 4 × 3 = 12 conta cada dupla duas vezes.',
      ],
      e: '4 × 3 = 12, mas a dupla de Dedé e Júlio é a mesma de Júlio e Dedé. 12 ÷ 2 = 6.',
      m: 'Conte de novo as duplas, sem repetir. Você contou {r}.',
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
      i: 900,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Quantas diagonais tem um octógono, a figura de 8 lados?',
      vis: { t: 'fan', n: 8, all: true, name: '8 lados' },
      o: [],
      d: [
        'De cada canto saem diagonais para quantos outros? Os vizinhos não contam.',
        'De cada um dos 8 cantos saem 5. Cada diagonal tem duas pontas.',
      ],
      e: '8 × 5 = 40, e cada diagonal contou duas vezes: 40 ÷ 2 = 20.',
      m: '{r} não bate. De cada canto saem 5, e cada diagonal tem duas pontas.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Num torneio, cada time joga uma vez com cada um dos outros. Foram 15 jogos. Quantos times há?',
      vis: {
        t: 'test',
        cap: 'Cada jogo tem dois times',
        l: 'Times',
        min: 2,
        max: 12,
        start: 2,
        rows: [['{v} × (um a menos) ÷ 2', 'v*v/2-v/2', 15]],
      },
      o: [],
      d: [
        'Com 4 times são 6 jogos. E com 5?',
        'Com 5 times são 10 jogos. O 6º time joga com quantos?',
      ],
      e: 'Com 6 times: 6 × 5 ÷ 2 = 15 jogos.',
      m: 'Com {r} times, conte os jogos: cada time joga com todos os outros, e cada jogo tem dois times.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Quantos trios diferentes dá para formar com 5 pessoas?',
      vis: { t: 'slots', names: ['1ª pessoa', '2ª pessoa', '3ª pessoa'], max: 5 },
      o: [],
      d: [
        'Escolhendo uma de cada vez: 5 × 4 × 3 = 60. Em quantas ordens sai o mesmo trio?',
        'O mesmo trio sai em 3 × 2 × 1 = 6 ordens. Divida 60 por 6.',
      ],
      e: '5 × 4 × 3 = 60 e cada trio contou 6 vezes: 60 ÷ 6 = 10. Outro jeito: escolher os 2 que ficam de fora.',
      m: '{r} não bate. São 60 escolhas em ordem, e cada trio aparece 6 vezes.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'Nos últimos 5 jogos, o time de Dedé fez 2, 0, 3, 1 e 4 gols. Qual é a média de gols por jogo?',
      vis: { t: 'chart', vals: [2, 0, 3, 1, 4], names: ['1º', '2º', '3º', '4º', '5º'], mean: 1 },
      o: [],
      d: ['Quantos gols foram ao todo?', 'São 10 gols. Reparta por igual nos 5 jogos.'],
      e: '2 + 0 + 3 + 1 + 4 = 10. 10 ÷ 5 = 2 gols por jogo.',
      m: 'Com {r} em cada um dos 5 jogos, dá {r*5} gols. Foram 10.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'As notas de um grupo foram 4, 7, 7, 8 e 9. A moda, a nota que mais aparece, é 7. Qual é a amplitude, ou seja, a distância da menor até a maior?',
      vis: { t: 'chart', vals: [4, 7, 7, 8, 9] },
      o: [],
      d: ['Qual é a menor nota? E a maior?', 'A menor é 4 e a maior é 9.'],
      e: '9 − 4 = 5.',
      m: '{r} não é a distância da menor até a maior nota.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'As idades de um grupo são 13, 15, 12, 14 e 40. Qual é a mediana, ou seja, o número do meio quando elas estão em ordem?',
      vis: { t: 'chart', vals: [13, 15, 12, 14, 40], sort: 1 },
      o: [],
      d: [
        'Ponha as idades em ordem, da menor para a maior.',
        '12, 13, 14, 15, 40. Qual fica no meio?',
      ],
      e: 'Em ordem: 12, 13, 14, 15, 40. O 3º de 5 é o do meio: 14. O 40 quase não mexe na mediana.',
      m: 'Com as idades em ordem, precisam ficar 2 antes e 2 depois de {r}.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Você joga um dado comum. Qual é a chance de sair um número maior que 4? Responda com uma fração.',
      vis: {
        t: 'cells',
        rows: [' '],
        cols: ['1', '2', '3', '4', '5', '6'],
        cap: 'As 6 faces do dado: marque as que servem',
      },
      keys: ['/'],
      o: [],
      d: ['Quais números do dado são maiores que 4?', 'São o 5 e o 6, em 6 resultados possíveis.'],
      e: 'Servem 5 e 6: 2 de 6 resultados. 2/6 = 1/3.',
      m: 'Em cima vão os que servem e embaixo os 6 resultados do dado.',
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
      i: 900,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'A chance de chover amanhã é de 35%. Qual é a chance de não chover, em porcentagem?',
      vis: {
        t: 'test',
        cap: 'As duas chances juntas',
        l: 'Não chover',
        max: 100,
        d: 5,
        leap: 20,
        rows: [['35 + {v}', '35+v', 100]],
      },
      o: [],
      d: [
        'Chover e não chover: juntas, as duas chances dão quanto?',
        'Dão 100%. Quanto falta para 35%?',
      ],
      e: 'Chover ou não chover sempre acontece: 100%. 100 − 35 = 65%.',
      m: '35% + {r}% = {r+35}%. As duas juntas precisam dar 100%.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Você joga duas moedas. Qual é a chance de saírem duas caras? Responda com uma fração.',
      vis: {
        t: 'cells',
        rows: ['C', 'K'],
        cols: ['C', 'K'],
        show: 'par',
        cap: 'C é cara e K é coroa. Marque as que servem',
      },
      keys: ['/'],
      o: [],
      d: [
        'Quais são os resultados das duas moedas juntas?',
        'São 4: cara-cara, cara-coroa, coroa-cara e coroa-coroa.',
      ],
      e: 'São 4 resultados com a mesma chance, e só 1 é cara-cara: 1/4. Também é 1/2 × 1/2.',
      m: 'Em cima vão os que servem e embaixo os 4 resultados.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Uma roleta para em azul com chance 1/2, em verde com chance 1/3 ou em rosa. Qual é a chance de parar em rosa? Responda com uma fração.',
      vis: {
        t: 'test',
        cap: 'Junte as chances em sextos',
        l: 'Rosa',
        max: 6,
        rows: [['3 sextos + 2 sextos + {v} sextos', '5+v', 6]],
      },
      keys: ['/'],
      o: [],
      d: [
        'Todas as chances juntas dão 1. Escreva 1/2 e 1/3 em sextos.',
        '1/2 = 3/6 e 1/3 = 2/6. Quantos sextos faltam?',
      ],
      e: '3/6 + 2/6 = 5/6. Falta 1/6 para dar 1.',
      m: 'As três chances juntas precisam dar 1, que são 6 sextos.',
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
      i: 900,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'O ponto (2, 5) anda 5 casas para a esquerda. Qual é o novo x, o primeiro número?',
      vis: { t: 'move', x: 2, y: 5 },
      keys: ['−'],
      o: [],
      d: [
        'Para a esquerda, o x diminui ou aumenta?',
        'Saia do 2 e volte 5 casas. Você passa pelo 0.',
      ],
      e: '2 − 5 = −3. O y continua 5.',
      m: 'Do 2 até {r}, quantas casas são? Precisam ser 5 para a esquerda.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'O ponto (3, 6) desce 8 casas. Qual é o novo y, o segundo número?',
      vis: { t: 'move', x: 3, y: 6 },
      keys: ['−'],
      o: [],
      d: ['Para baixo, o y diminui ou aumenta?', 'Saia do 6 e desça 8. Você passa pelo 0.'],
      e: '6 − 8 = −2. O x continua 3.',
      m: 'Do 6 até {r}, quantas casas são? Precisam ser 8 para baixo.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'O ponto (4, 3) é refletido no eixo y, a linha em pé, como num espelho. Qual é o x do reflexo?',
      vis: { t: 'move', x: 4, y: 3, mirror: true },
      keys: ['−'],
      o: [],
      d: [
        'O reflexo fica à mesma distância do espelho. De que lado?',
        'O ponto está 4 casas à direita. O reflexo está 4 casas à esquerda.',
      ],
      e: 'A distância até a linha em pé é 4 dos dois lados. O reflexo é (−4, 3).',
      m: 'O reflexo precisa ficar a 4 casas da linha em pé. {r} fica a quantas?',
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
      label: 'Em que quadrante?',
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
        start: { x: 3, y: -2 },
        target: { x: 3, y: 2 },
        commands: [],
        obstacles: [],
        heading: 1,
        unit: 3,
        horizontalAxis: 'x',
        recorded: [],
      },
      label: 'Em que quadrante?',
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
      i: 900,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Um triângulo retângulo tem catetos de 20 cm e 21 cm. Quantos centímetros mede a hipotenusa?',
      vis: {
        t: 'test',
        cap: 'Ache o número que vezes ele mesmo dá 841',
        l: 'Hipotenusa',
        min: 20,
        max: 41,
        start: 20,
        rows: [['{v} × {v}', 'v*v', 841]],
      },
      o: [],
      d: [
        'Quanto é 20² + 21²?',
        '400 + 441 = 841. Que número vezes ele mesmo dá 841? Teste 28, 29…',
      ],
      e: '20² + 21² = 400 + 441 = 841, e 29 × 29 = 841.',
      m: '{r} × {r} = {r*r}. Precisa dar 400 + 441 = 841.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Uma escada de 17 m está apoiada em um muro. O pé dela fica a 8 m do muro. A que altura ela encosta, em metros?',
      vis: {
        t: 'test',
        cap: 'Teste a altura',
        l: 'Altura',
        max: 17,
        rows: [['8² + {v}²', '64+v*v', 289]],
      },
      o: [],
      d: [
        'A escada é a hipotenusa. O 8 é um cateto. O que falta?',
        'altura² = 17² − 8² = 289 − 64.',
      ],
      e: '17² − 8² = 289 − 64 = 225, e 15 × 15 = 225.',
      m: '8² + {r}² = {64+r*r}. Precisa dar 17² = 289.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'A diagonal de um quadrado mede √50 cm. Quantos centímetros mede o lado?',
      vis: {
        t: 'test',
        cap: 'Teste o lado',
        l: 'Lado',
        max: 12,
        rows: [['{v}² + {v}²', '2*v*v', 50]],
      },
      o: [],
      d: [
        'No quadrado, os dois catetos são iguais. Como fica lado² + lado²?',
        '2 × lado² = 50. Então lado² = 25.',
      ],
      e: 'lado² + lado² = 50, então lado² = 25 e o lado mede 5 cm.',
      m: '{r}² + {r}² = {2*r*r}. Precisa dar 50.',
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
      i: 900,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um triângulo tem ângulos de 40° e 65°. Quantos graus tem o terceiro?',
      vis: {
        t: 'test',
        cap: 'Os três juntos',
        l: 'Terceiro',
        max: 180,
        d: 5,
        leap: 20,
        rows: [['40 + 65 + {v}', '105+v', 180]],
      },
      o: [],
      d: ['Quanto somam os três ângulos de um triângulo?', 'Somam 180°. 40 + 65 = 105.'],
      e: '180 − 40 − 65 = 75°.',
      m: '40 + 65 + {r} = {r+105}. Precisa dar 180.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um triângulo retângulo tem um ângulo de 28°. Quantos graus tem o outro ângulo agudo, menor que 90°?',
      vis: {
        t: 'test',
        cap: 'Os três juntos',
        l: 'Terceiro',
        max: 100,
        d: 2,
        leap: 20,
        rows: [['90 + 28 + {v}', '118+v', 180]],
      },
      o: [],
      d: ['Um dos ângulos é o reto. Quanto ele mede?', '90 + 28 = 118. Quanto falta para 180?'],
      e: '180 − 90 − 28 = 62°. Os dois agudos juntos sempre dão 90°.',
      m: '90 + 28 + {r} = {r+118}. Precisa dar 180.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Os ângulos de um triângulo medem x, 2x e 3x. Quantos graus tem o maior?',
      vis: {
        t: 'test',
        cap: 'Teste o x',
        l: 'x',
        max: 60,
        d: 5,
        rows: [['{v} + 2 × {v} + 3 × {v}', '6*v', 180]],
      },
      o: [],
      d: ['Some os três: quantos x são?', '6x = 180. Quanto vale x? O maior é 3x.'],
      e: 'x + 2x + 3x = 6x = 180, então x = 30. O maior é 3 × 30 = 90°.',
      m: 'Se o maior é {r}°, x é {r/3}° e a soma dá {2*r}°. Precisa dar 180°.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Uma avenida corta duas ruas paralelas. Com a primeira rua ela faz um ângulo de 70°. Quantos graus tem o ângulo na mesma posição da outra rua?',
      vis: { t: 'streets', ang: 70, ask: 'same' },
      o: [],
      d: [
        'As duas ruas têm a mesma direção. A avenida é a mesma. O giro muda?',
        'Imagine a primeira rua escorregando até cair em cima da outra.',
      ],
      e: 'Ruas paralelas cortadas pela mesma avenida fazem ângulos iguais na mesma posição: 70°.',
      m: '{r}° não combina com a figura. Escorregue uma rua até a outra.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'poligonos',
      kind: 'numeric',
      q: 'Uma avenida corta duas ruas paralelas. Com a primeira rua ela faz um ângulo de 70°. Na outra rua, quantos graus tem o ângulo vizinho ao da mesma posição?',
      vis: { t: 'streets', ang: 70, ask: 'next' },
      o: [],
      d: [
        'Na outra rua, o ângulo da mesma posição também tem 70°.',
        'Ele e o vizinho formam uma linha reta. Quanto somam?',
      ],
      e: 'Na mesma posição há 70°. Com o vizinho, forma uma linha reta: 180 − 70 = 110°.',
      m: '{r}° e 70° precisam formar uma linha reta. A soma dá {r+70}°.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'poligonos',
      kind: 'numeric',
      q: 'Quantos graus somam os ângulos de dentro de um hexágono, a figura de 6 lados?',
      vis: { t: 'fan', n: 6, name: '6 lados' },
      o: [],
      d: [
        'Trace as diagonais de um canto só. Quantos triângulos aparecem?',
        'São 4 triângulos. Cada um soma 180°.',
      ],
      e: 'O hexágono se divide em 4 triângulos: 4 × 180 = 720°.',
      m: '{r}° são {r/180} triângulos. No hexágono, quantos aparecem?',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'poligonos',
      kind: 'numeric',
      q: 'Um pentágono regular tem 5 lados e 5 ângulos iguais. Quantos graus tem cada ângulo de dentro?',
      vis: { t: 'fan', n: 5, name: '5 lados' },
      o: [],
      d: [
        'Em quantos triângulos ele se divide?',
        'São 3 triângulos: 3 × 180 = 540°. Reparta em 5.',
      ],
      e: '3 × 180 = 540° e 540 ÷ 5 = 108°.',
      m: '5 ângulos de {r}° dão {r*5}°. Precisa dar 540°.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'poligonos',
      kind: 'numeric',
      q: 'Um robô anda 1 m, gira 40° e repete até fechar a figura. Quantos lados ela tem?',
      vis: { t: 'turtle', turn: 40, max: 12 },
      o: [],
      d: [
        'Quando a figura fecha, quantos graus o robô girou ao todo?',
        'Ele deu uma volta: 360°. Quantos giros de 40° são?',
      ],
      e: 'Uma volta tem 360°. 360 ÷ 40 = 9 giros, então são 9 lados.',
      m: '{r} giros de 40° dão {r*40}°. A volta completa tem 360°.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um paralelogramo tem base de 8 cm e altura de 5 cm. Qual é a área, em cm²?',
      vis: { t: 'shape', f: 'paralelogramo', a: 8, b: 0, h: 5 },
      o: [],
      d: [
        'Corte a ponta e leve para o outro lado. Que figura aparece?',
        'Vira um retângulo de 8 por 5.',
      ],
      e: 'Cortando e juntando, vira um retângulo: 8 × 5 = 40 cm².',
      m: '{r} cm² não cobrem o retângulo de 8 por 5.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um triângulo tem base de 10 cm e altura de 6 cm. Qual é a área, em cm²?',
      vis: { t: 'shape', f: 'triangulo', a: 10, b: 0, h: 6 },
      o: [],
      d: [
        'Desenhe por fora um retângulo de 10 por 6. Que parte dele é o triângulo?',
        'O retângulo tem 60 cm². O triângulo é a metade.',
      ],
      e: '10 × 6 = 60 e a metade é 30 cm².',
      m: '{r} cm² não é a metade de 10 × 6.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um trapézio tem lados paralelos de 10 cm e 6 cm e altura de 4 cm. Qual é a área, em cm²?',
      vis: { t: 'shape', f: 'trapezio', a: 10, b: 6, h: 4 },
      o: [],
      d: [
        'Junte dois trapézios iguais, um virado. Que figura aparece?',
        'Vira um paralelogramo com base 10 + 6 e altura 4. O trapézio é a metade.',
      ],
      e: '(10 + 6) × 4 = 64, e a metade é 32 cm².',
      m: '{r} cm² não é a metade de 16 × 4.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um losango tem diagonais de 8 cm e 6 cm. Qual é a área, em cm²?',
      vis: { t: 'shape', f: 'losango', a: 8, b: 0, h: 6 },
      o: [],
      d: [
        'Ponha o losango dentro de um retângulo de 8 por 6. Que parte ele ocupa?',
        'Ele ocupa a metade do retângulo de 48 cm².',
      ],
      e: '8 × 6 = 48, e o losango é a metade: 24 cm².',
      m: '{r} cm² não é a metade de 8 × 6.',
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
      i: 900,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'Um círculo tem raio de 5 cm. O contorno dele mede quantas vezes π, em cm?',
      vis: { t: 'ring', R: 5, unit: ' cm' },
      o: [],
      d: [
        'O contorno é o diâmetro vezes π. Quanto mede o diâmetro?',
        'O diâmetro são dois raios: 2 × 5.',
      ],
      e: 'O contorno é 2 × 5 × π = 10π cm.',
      m: '{r} não é 2 × 5. O contorno usa o diâmetro.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'Um disco de raio 10 cm tem um furo no meio, de raio 6 cm. A área que sobra é quantas vezes π?',
      vis: { t: 'ring', R: 10, r: 6, unit: ' cm' },
      o: [],
      d: ['Qual é a área do disco inteiro? E a do furo?', 'São 100π e 36π. Tire uma da outra.'],
      e: '10² − 6² = 100 − 36 = 64. A área é 64π cm².',
      m: '{r} não é 10 × 10 − 6 × 6.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'O raio de um círculo triplica. A área fica quantas vezes maior?',
      vis: {
        t: 'test',
        cap: 'Aumente o raio, que começa em 1',
        l: 'Raio',
        min: 1,
        max: 2,
        start: 1,
        d: 0.5,
        rows: [['Área sem o π: {v} × {v}', 'v*v']],
      },
      o: [],
      d: ['Teste com raio 1 e com raio 3.', 'Raio 1: 1 × 1 × π. Raio 3: 3 × 3 × π.'],
      e: '3 × 3 = 9: o raio cresce 3 vezes nas duas direções, e a área cresce 9 vezes.',
      m: 'Com raio 3, a área é 3 × 3 × π. São {r} vezes a do raio 1?',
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
      i: 900,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Um cubo tem volume de 125 cm³. Quantos centímetros mede cada aresta, a borda do cubo?',
      vis: {
        t: 'test',
        cap: 'Teste a aresta',
        l: 'Aresta',
        max: 8,
        rows: [['{v} × {v} × {v}', 'v*v*v', 125]],
      },
      o: [],
      d: [
        'Que número, multiplicado três vezes por ele mesmo, dá 125?',
        '4 × 4 × 4 = 64 e 6 × 6 × 6 = 216. Qual fica no meio?',
      ],
      e: '5 × 5 × 5 = 125.',
      m: '{r} × {r} × {r} = {r*r*r}. Precisa dar 125.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Um prisma reto tem base de 6 cm² e altura de 10 cm. Qual é o volume, em cm³?',
      vis: { t: 'solid', f: 'prisma', base: 6, h: 10, labels: ['6 cm²', '10 cm'] },
      o: [],
      d: ['Uma camada de 1 cm de altura tem quanto volume?', '6 cm³ por camada. São 10 camadas.'],
      e: 'Área da base × altura: 6 × 10 = 60 cm³.',
      m: '{r} cm³ não são 10 camadas de 6 cm³.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Um cilindro tem base de 20 cm² e altura de 7 cm. Qual é o volume, em cm³?',
      vis: { t: 'solid', f: 'cilindro', base: 20, h: 7, labels: ['20 cm²', '7 cm'] },
      o: [],
      d: ['Uma camada de 1 cm de altura tem quanto volume?', '20 cm³ por camada. São 7 camadas.'],
      e: 'Área da base × altura: 20 × 7 = 140 cm³.',
      m: '{r} cm³ não são 7 camadas de 20 cm³.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'cubos',
      kind: 'choice',
      q: 'Este é um cubo aberto. Quando você fecha o cubo, qual face fica do lado contrário da C?',
      vis: { t: 'net' },
      o: ['A', 'D', 'E', 'F'],
      d: [
        'Faces vizinhas no desenho dividem uma borda. Quais tocam a C?',
        'Na fila B, C, D e E, pule uma face a partir da C.',
      ],
      e: 'A, B, D e F encostam na C. Só a E não encosta: ela fica do lado contrário.',
      m: 'Conte por camadas: cada uma tem 6 × 2. Lembre dos cubinhos escondidos atrás.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Um bloco tem 3 cubinhos de comprimento, 2 de largura e 2 de altura. Olhando bem de cima, quantos cubinhos aparecem?',
      vis: { t: 'block', w: 3, d: 2, h: 2 },
      o: [],
      d: ['De cima, você vê a altura?', 'Você vê só a camada de cima: 3 por 2.'],
      e: 'De cima aparece o comprimento e a largura: 3 × 2 = 6. A altura some.',
      m: 'De cima, só a camada mais alta aparece. Ela tem {r}?',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Uma caixa tem todas as medidas dobradas. O volume fica quantas vezes maior?',
      vis: {
        t: 'test',
        cap: 'Uma caixa de 3 por 2 por 1',
        l: 'Vezes',
        min: 1,
        max: 3,
        start: 1,
        rows: [
          ['Comprimento: 3 × {v}', '3*v'],
          ['Largura: 2 × {v}', '2*v'],
          ['Altura: 1 × {v}', 'v'],
        ],
      },
      o: [],
      d: [
        'Teste com uma caixa de 3 por 2 por 1. Qual é o volume?',
        'Era 6. Com o dobro, fica 6 por 4 por 2. Qual é o volume agora?',
      ],
      e: 'Cada medida dobra: 2 × 2 × 2 = 8 vezes. Uma caixa de 3 por 2 por 1, por exemplo, vai de 6 para 48.',
      m: 'Teste: 3 × 2 × 1 = 6 e 6 × 4 × 2 = 48. São {r} vezes?',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Um bloco de 5 × 4 × 3 cubinhos é pintado por fora e desmontado. Quantos cubinhos não têm nenhuma tinta?',
      vis: { t: 'painted', a: 5, b: 4, c: 3 },
      o: [],
      d: [
        'Os cubinhos sem tinta estão escondidos lá dentro. Tire a casca.',
        'Sem a casca, cada medida perde 2: 3 × 2 × 1.',
      ],
      e: 'Cada medida perde um cubinho de cada lado: 3 × 2 × 1 = 6.',
      m: '{r} não bate. Tire uma camada de cada lado: 5, 4 e 3 perdem 2 cada.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'oficina-pecas',
      kind: 'numeric',
      q: 'Um bloco de 3 × 3 × 2 cubinhos é montado com 4 peças. Três delas têm 4, 2 e 7 cubinhos. Quantos tem a quarta?',
      vis: {
        t: 'test',
        cap: 'Complete o bloco de 3 × 3 × 2',
        l: 'Quarta peça',
        max: 12,
        rows: [['4 + 2 + 7 + {v}', '13+v']],
      },
      o: [],
      d: ['Quantos cubinhos tem o bloco inteiro?', 'São 18. As três peças têm 4 + 2 + 7 = 13.'],
      e: '3 × 3 × 2 = 18 e 18 − 13 = 5.',
      m: '4 + 2 + 7 + {r} = {r+13}. O bloco tem 18.',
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
    {
      i: 900,
      j: 0,
      t: 'decimal',
      kind: 'choice',
      q: 'Qual destes números é o menor?',
      vis: { t: 'power', m: 5, min: -4, max: 0 },
      o: ['3 × 10⁻²', '5 × 10⁻³', '0,02', '2 × 10⁻¹'],
      d: [
        'Escreva todos por inteiro. Em 10⁻², a vírgula anda 2 casas para a esquerda.',
        '3 × 10⁻² = 0,03. Faça o mesmo com 5 × 10⁻³.',
      ],
      e: '3 × 10⁻² = 0,03, 2 × 10⁻¹ = 0,2 e 5 × 10⁻³ = 0,005. O menor é o que tem só milésimos: 5 × 10⁻³.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: '−1/2 + □ = 1/4. Que número vai no □?',
      vis: { t: 'jump', a: -0.5, min: -1, max: 1, d: 0.25, goal: 0.25 },
      keys: ['/', '−'],
      o: [],
      d: ['Quanto falta de −1/2 até o 0?', 'Falta 1/2 até o 0 e mais 1/4 depois dele.'],
      e: 'Do −1/2 ao 0 falta 1/2, que são 2/4. Do 0 ao 1/4 falta mais 1/4. Juntos, 2/4 + 1/4 = 3/4.',
      m: '−1/2 + {r} = {r-0.5}. Precisa dar 1/4, que é 0,25.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: '(x + 5) × (x − 5) = x² − □. Que número vai no □?',
      vis: {
        t: 'split',
        rows: ['x', '+5'],
        cols: ['x', '−5'],
        show: [
          ['x²', '−5x'],
          ['5x', '−25'],
        ],
      },
      keys: ['−'],
      o: [],
      d: [
        'Faça as quatro partes. O que acontece com 5x e −5x?',
        '5x e −5x se anulam. Sobra a parte sem x.',
      ],
      e: 'As partes são x², −5x, 5x e −25. As duas do meio se anulam: fica x² − 25.',
      m: 'Teste com x = 6: a conta dá 11 × 1 = 11. Já 36 − {r} dá {36-r}.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'mdc',
      kind: 'choice',
      q: 'O maior número que divide 20 e outro número sem sobra é o 5. Qual pode ser o outro número?',
      vis: {
        t: 'test',
        cap: 'Resto 0 quer dizer que divide sem sobra',
        l: 'Dividir por',
        min: 1,
        max: 20,
        start: 1,
        rows: [
          ['Resto de 20 ÷ {v}', '20%v'],
          ['Resto de 15 ÷ {v}', '15%v'],
          ['Resto de 30 ÷ {v}', '30%v'],
          ['Resto de 40 ÷ {v}', '40%v'],
          ['Resto de 12 ÷ {v}', '12%v'],
        ],
      },
      o: ['30', '40', '15', '12'],
      d: [
        'O outro número precisa ser múltiplo de 5.',
        'O 10 e o 20 também dividem 20. Eles não podem dividir o outro número.',
      ],
      e: 'O 5 divide 20 e 15. Os maiores que 5 que dividem 20 são 10 e 20, e nenhum deles divide 15. O MDC de 20 e 15 é 5.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: 'Um tanque mede 2 m × 1 m × 1 m por dentro. Uma torneira solta 25 litros por minuto. Em quantos minutos ela enche o tanque?',
      vis: {
        t: 'test',
        cap: 'Deixe a torneira aberta',
        l: 'Minutos',
        max: 100,
        start: 0,
        leap: 10,
        rows: [['{v} × 25 litros', '25*v']],
      },
      o: [],
      d: [
        'Quantos metros cúbicos tem o tanque? Cada um guarda 1.000 litros.',
        'São 2.000 litros. Quantas vezes 25 cabe em 2.000?',
      ],
      e: 'O tanque tem 2 × 1 × 1 = 2 m³, que são 2.000 litros. 2.000 ÷ 25 = 80 minutos.',
      m: 'Em {r} minutos, entram {25*r} litros. Compare com o que cabe no tanque.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'porcentagem',
      kind: 'numeric',
      q: '50 é 125% de que número?',
      vis: {
        t: 'test',
        cap: 'Procure o número do começo',
        l: 'Número',
        max: 80,
        start: 0,
        leap: 10,
        rows: [['125% de {v}', '1.25*v', 50]],
      },
      o: [],
      d: [
        '125% são 100% e mais 25%. Que fração é 25%?',
        '125% são 5 partes de 25%. Quanto vale cada parte, se as 5 juntas dão 50?',
      ],
      e: '125% são 5 partes de 25%. Cada parte vale 50 ÷ 5 = 10. O 100% tem 4 partes: 4 × 10 = 40.',
      m: '125% de {r} dá {1.25*r}. Precisa dar 50.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'proporcao',
      kind: 'choice',
      q: 'O x vale 1, 2 e 4. No A, o y vale 4, 5 e 7. No B, vale 3, 6 e 12. No C, vale 12, 6 e 3. Em qual deles o y é diretamente proporcional ao x?',
      vis: {
        t: 'table',
        head: ['x', 'A', 'B', 'C'],
        rows: [
          ['1', '4', '3', '12'],
          ['2', '5', '6', '6'],
          ['4', '7', '12', '3'],
        ],
        cap: 'Compare as linhas da tabela',
      },
      o: ['No A', 'No B', 'No C'],
      d: [
        'De x = 1 para x = 2, o x dobra. Em qual deles o y também dobra?',
        'Divida o y pelo x em cada linha. Em qual deles dá sempre o mesmo número?',
      ],
      e: 'No B, o y dividido pelo x dá sempre 3: 3 ÷ 1, 6 ÷ 2 e 12 ÷ 4. O y é sempre 3 vezes o x.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Um carro anda 2 horas a 60 km/h e depois 1 hora a 90 km/h. Qual é a velocidade média da viagem toda, em km/h?',
      vis: {
        t: 'seq',
        vals: [60, 120, 210],
        names: ['1 h', '2 h', '3 h'],
        cap: 'Quantos km ele já andou?',
      },
      o: [],
      d: [
        'Quantos quilômetros ele andou em cada parte?',
        'Foram 120 km e depois 90 km. Quantas horas durou a viagem?',
      ],
      e: 'Ele andou 2 × 60 = 120 km e mais 90 km: são 210 km em 3 horas. 210 ÷ 3 = 70 km/h.',
      m: 'A {r} km/h durante 3 horas, ele andaria {3*r} km. Compare com o caminho da viagem.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Uma copiadora reduz um desenho: os dois lados ficam com a metade do tamanho. A área fica com que fração da área de antes?',
      vis: { t: 'shrink' },
      keys: ['/', ','],
      o: [],
      d: [
        'Pense em um desenho de 10 por 10. Quanto medem os lados da cópia?',
        'A cópia tem 5 por 5. Compare as duas áreas.',
      ],
      e: 'Um desenho de 10 por 10 tem área 100. A cópia tem 5 × 5 = 25. E 25 é 1/4 de 100.',
      m: 'Quantas cópias dessas cabem dentro do desenho de antes? Monte no quadro.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'x é o triplo de y, e x − y = 12. Quanto vale x?',
      vis: {
        t: 'test',
        cap: 'Procure o y',
        l: 'y',
        max: 12,
        start: 0,
        rows: [
          ['x = 3 × {v}', '3*v'],
          ['x − y = 3 × {v} − {v}', '2*v', 12],
        ],
      },
      o: [],
      d: [
        'Se o x vale 3 partes e o y vale 1, quantas partes tem x − y?',
        'x − y são 2 partes, que valem 12. Quanto vale cada parte?',
      ],
      e: 'O x é 3y. Então x − y = 2y = 12, e y = 6. O x é 3 × 6 = 18. Confira: 18 − 6 = 12.',
      m: 'Com x = {r}, o y seria {r/3}. A diferença entre os dois precisa ser 12.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'funcao',
      kind: 'choice',
      q: 'f(x) = x². Quais entradas dão 25?',
      vis: { t: 'graph', curve: [1, 0], xs: [-6, 6], ys: [0, 40], mark: 10 },
      o: ['Só o 5', '5 e −5', '12,5 e −12,5', '625'],
      d: [
        'A função multiplica o número por ele mesmo. Que número dá 25?',
        'Teste também um número negativo no gráfico.',
      ],
      e: '5 × 5 = 25 e (−5) × (−5) = 25. As duas entradas dão a mesma saída.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: '(2³)² = 2 elevado a quanto?',
      vis: {
        t: 'cells',
        rows: ['2³', '2³'],
        cols: ['2', '2', '2'],
        cap: 'Marque cada fator 2',
        total: false,
      },
      o: [],
      d: [
        '(2³)² quer dizer 2³ × 2³. Quantos fatores 2 há em cada 2³?',
        'São 2 grupos, com 3 fatores em cada um.',
      ],
      e: '(2³)² = 2³ × 2³. São 3 + 3 = 6 fatores iguais a 2: 2⁶.',
      m: '{r} não é o total de fatores 2. Marque um por um no quadro.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'paridade',
      kind: 'choice',
      q: 'A soma de dois números inteiros é ímpar. O que dá para dizer da multiplicação dos dois?',
      vis: {
        t: 'cells',
        rows: ['1', '2', '3', '4'],
        cols: ['1', '2', '3', '4'],
        show: 'soma',
        cap: 'Cada casa mostra a soma. Marque as ímpares',
      },
      o: ['É sempre par', 'É sempre ímpar', 'Pode ser par ou ímpar'],
      d: [
        'Se os dois fossem pares, a soma daria ímpar? E se os dois fossem ímpares?',
        'Um é par e o outro é ímpar. O que o par faz com a multiplicação?',
      ],
      e: 'Para a soma dar ímpar, um número é par e o outro é ímpar. Com um número par, a multiplicação é sempre par.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'gavetas',
      kind: 'choice',
      q: 'São 30 bolinhas em 9 potes. Um pote pode ficar vazio. Dá para todos os potes terem quantidades diferentes?',
      vis: {
        t: 'bins',
        n: 30,
        boxes: 9,
        name: 'bolinhas',
        box: 'Pote',
        cap: 'Tente pôr quantidades diferentes',
      },
      o: [
        'Sim: 30 é maior que 9',
        'Sim: basta deixar um pote vazio',
        'Não: seriam precisas 36 bolinhas',
        'Não: 30 não se divide por 9',
      ],
      d: [
        'Use as menores quantidades: 0, 1, 2… Até que número você vai com 9 potes?',
        'Vai de 0 até 8. Quanto dá 1 + 2 + 3 + 4 + 5 + 6 + 7 + 8?',
      ],
      e: 'Com 9 potes, as menores quantidades diferentes vão de 0 até 8. Elas somam 36. Só há 30 bolinhas, então dois potes ficam com a mesma quantidade.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Em um campeonato, 4 times jogam todos contra todos, em ida e volta. Cada dupla joga duas vezes, uma na quadra de cada time. Quantos jogos são?',
      vis: {
        t: 'cells',
        rows: ['A', 'B', 'C', 'D'],
        cols: ['A', 'B', 'C', 'D'],
        cap: 'A linha é o time da casa. Marque os jogos',
        total: false,
      },
      o: [],
      d: [
        'Quantos jogos cada time faz na própria quadra?',
        'Cada time recebe os outros 3 na própria quadra. São 4 times.',
      ],
      e: 'Cada time recebe os outros 3 na própria quadra: 4 × 3 = 12 jogos. Aqui a ordem importa: A contra B na quadra de A é um jogo, e na quadra de B é outro.',
      m: '{r} não bate. Conte os jogos que cada time faz na própria quadra e junte os 4 times.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Um saco tem 3 fichas azuis e 7 brancas. Quantas fichas azuis você precisa pôr para a chance de tirar azul ser 1/2?',
      vis: { t: 'mix', a: 3, b: 7, names: ['Azuis', 'Brancas'] },
      keys: [],
      o: [],
      d: [
        'Com chance 1/2, metade das fichas é azul. E a outra metade?',
        'As azuis precisam ser tantas quanto as 7 brancas.',
      ],
      e: 'Para a chance ser 1/2, as azuis e as brancas são a mesma quantidade. Faltam 7 − 3 = 4 azuis.',
      m: 'Com mais {r}, são {3+r} azuis em {10+r} fichas. Precisa ser a metade.',
      transfer: false,
      lab: null,
    },
    {
      i: 900,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Uma avenida corta duas ruas paralelas. Dois ângulos na mesma posição medem 3x e x + 80 graus. Quanto vale x?',
      vis: {
        t: 'streets',
        ang: 120,
        ask: 'same',
        eq: [
          [3, 0],
          [1, 80],
        ],
      },
      o: [],
      d: [
        'Em ruas paralelas, como são os ângulos na mesma posição?',
        'Eles são iguais: 3x = x + 80. Tire x dos dois lados.',
      ],
      e: 'Os ângulos na mesma posição são iguais: 3x = x + 80. Tirando x dos dois lados, 2x = 80 e x = 40. Confira: 3 × 40 = 120 e 40 + 80 = 120.',
      m: 'Com x = {r}, os ângulos medem {3*r} e {r+80}. Precisam ser iguais.',
      transfer: false,
      lab: null,
    },
  ],
  games = [
    [
      'Casas e ordens',
      [0, 1, 2],
      [3, 4, 228],
      [5, 6, 7],
      'Qual número é maior: 3 × 10⁵ ou 9 × 10⁴?',
    ],
    [
      'Trocas na soma',
      [8, 9, 10],
      [11, 12, 229],
      [13, 14, 15],
      'Qual conta dá o mesmo que 5 − (−3)?',
    ],
    ['Produtos em partes', [16, 17, 18], [19, 20, 230], [21, 22, 23], 'Quanto é (x + 3)²?'],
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
      [39, 40, 231],
      [41, 42, 43],
      'Você vai dividir 18 e 24 em grupos do mesmo tamanho, sem sobrar nada. Qual é o maior tamanho possível?',
    ],
    [
      'Medidas e cortes',
      [44, 45, 46],
      [47, 48, 232],
      [49, 50, 51],
      'Uma caixa guarda meio metro cúbico de água. Quantos litros são?',
    ],
    ['Além dos 100%', [52, 53, 54], [55, 56, 233], [57, 58, 59], 'Quanto é 150% de 80?'],
    [
      'Razão constante',
      [60, 61, 62],
      [63, 64, 234],
      [65, 66, 67],
      'Uma gráfica cobra uma taxa fixa e mais um valor por folha. Se as folhas dobram, o preço total dobra?',
    ],
    [
      'Taxas e consumo',
      [68, 69, 70],
      [71, 72, 235],
      [73, 74, 75],
      'Qual carro vai mais longe com 1 litro de combustível?',
    ],
    [
      'Escalas de projeto',
      [76, 77, 78],
      [79, 80, 236],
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
      [99, 100, 237],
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
      [117, 118, 238],
      [119, 120, 121],
      'Comece no 3. Dobrar e depois somar 4 dá o mesmo que somar 4 e depois dobrar?',
    ],
    [
      'Potências e termos',
      [122, 123, 124],
      [125, 126, 239],
      [127, 128, 129],
      'Em x² − 3x, você troca x = 2 por x = −2. O que acontece com cada parte?',
    ],
    [
      'Paridade e lógica',
      [130, 131, 132],
      [133, 134, 240],
      [135, 136, 137],
      'Todo múltiplo de 4 é par. Então todo número par é múltiplo de 4?',
    ],
    [
      'Lugares e caixas',
      [138, 139, 140],
      [141, 142, 241],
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
      [158, 159, 242],
      [160, 161, 162],
      'Você contou as duplas de uma turma. Agora cada dupla tem líder e vice. O que acontece com a contagem?',
    ],
    [
      'Dados e chances',
      [163, 164, 165],
      [166, 167, 243],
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
      [202, 203, 244],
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
  home.innerHTML = `<div class="mapTop"><div><strong>${biblioteca.label}</strong><h1>${biblioteca.title}</h1></div>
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
    'Qual número é maior: 3 × 10⁵ ou 9 × 10⁴?',
    '3 × 10⁵',
    '9 × 10⁴',
    '3 × 10⁵ = 300.000 e 9 × 10⁴ = 90.000. A potência de 10 pesa mais que o primeiro número.',
    'Escreva os dois por inteiro. Quantos zeros cada um ganha?',
  ],
  [
    'Qual conta dá o mesmo que 5 − (−3)?',
    '5 + 3',
    '5 − 3',
    'Tirar −3 é o mesmo que somar 3. Na reta, você anda para a direita.',
    'Qual é o oposto de −3?',
  ],
  [
    'Quanto é (x + 3)²?',
    'x² + 6x + 9',
    'x² + 9',
    'A área tem quatro partes: x², 3x, 3x e 9. As duas do meio juntas dão 6x.',
    'Teste com x = 1. Quanto é 4 × 4?',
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
    'Uma caixa guarda meio metro cúbico de água. Quantos litros são?',
    '500 litros',
    '50 litros',
    '1 m³ tem 1.000 litros. A metade são 500.',
    'Quantos litros tem 1 metro cúbico?',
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
