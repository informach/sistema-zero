import type { CasosDoArquiteto } from './arquiteto-casos'
import { ARQ_SEMELHANCA_PEDIDO_CURTO } from './q1'

/**
 * O caso próprio do Arquiteto nas aulas 10 a 16 (revisão de 22/12/2026; ver `arquiteto-casos.ts`).
 * Cada aula traz `[momento 1, momento 2]`; `null` deixa o momento do protótipo como está.
 *
 * Os números saem da mecânica (`q1.ts` para as aulas 10, 13, 15 e 16; `k3.ts` para a 11 e a 12;
 * `n2.ts` para a 14) e são conferidos em `tests/aulas-arquiteto-casos-3.test.ts`. As dicas, os
 * retornos de resposta errada e as previsões apontam o que conferir, sem dizer a resposta de uma
 * lacuna ainda vazia nem o resultado; a festa (`explanation`) e o cartão certo da revisão podem.
 */

const TABELA_ERRO = 'A resposta vem do erro de antes. Procure onde ele começou.'
const REPETE_ERRO = 'Esta só repete o erro de antes. Procure onde ele começou.'

// Aula 10 · Equações, restrições e soluções que precisam voltar ao início (`aula_arq_candidatos`).
// Antes: soma 7 e diferença 3 (maior 5) e soma 8 e diferença 0 (maior 4), os números do jogo das
// barras do Inventor 8 e do protótipo da aula 9; o "No vídeo:" dizia "o maior é 5".
// Agora: soma 8 e diferença 6 → par 7 e 1; registro 8, 6 e maior + maior = 14; o maior é 7.
// Momento 2: soma 6 e diferença 4 → par 5 e 1; o maior é 5.
// `semAntecipar` (`q1.ts`): a fala do par certo não diz a diferença (momento 1) nem o par que
// responde (momento 2).
const A10_M1 = {
  prompt: 'Estes pares somam 8. Toque num par para testar a diferença.',
  config: { soma: 8, diferenca: 6, semAntecipar: true },
  solution: {
    maior: 7,
    registro: [
      {
        certo: 8,
        erros: [{ valor: 6, fala: '6 é a diferença. Aqui é a soma: o maior mais o menor.' }],
        outro: 'Some os dois números da linha marcada.',
      },
      {
        certo: 6,
        erros: [{ valor: 8, fala: '8 é a soma. A diferença é o maior menos o menor.' }],
        outro: 'Tire o menor do maior, na linha marcada.',
      },
      {
        certo: 14,
        erros: [
          {
            valor: 2,
            fala: '8 − 6 tira a diferença: dá menor + menor. Aqui é maior + maior.',
          },
          { valor: 7, fala: 'Esse é um maior só. Aqui são dois: maior + maior.' },
          { valor: 8, fala: '8 é só a soma. Junte também a outra condição, a diferença.' },
          { valor: 48, fala: 'Junte as condições somando, não multiplicando.' },
        ],
        outro: 'Some as duas condições: a soma e a diferença.',
      },
    ],
    explanation: 'Isso! Maior + maior = 14, então o maior é 7. Só o par 7 e 1 serve.',
  },
  prever: {
    pergunta: 'Quantos pares somam 8 e têm diferença 6?',
    opcoes: ['Nenhum', 'Um só', 'Vários'],
    certo: 1,
  },
  revisar: {
    titulo: 'A solução de um colega para soma 8 e diferença 6',
    linhas: [
      'Os números somam 8; a diferença é 6.',
      'Tiro a diferença: 8 − 6 = 2.',
      'Então o maior é 2.',
      'Resposta: o maior é 2.',
    ],
    errada: 2,
    falasLinhas: [
      'Esta está certa: são os dados do enunciado.',
      'Esta está certa: sem a diferença, sobram dois números iguais.',
      '',
      TABELA_ERRO,
    ],
    pergunta: 'Como fica a linha 3 certa?',
    certo: 1,
    cartoes: [
      ['Então o maior é 2 + 6 = 8.', 'Com maior 8, o menor é 0: a diferença daria 8, não 6.'],
      ['O 2 são dois menores iguais: menor 1, maior 1 + 6 = 7.', ''],
      ['Então o maior é 2 ÷ 2 = 1.', '1 é o menor: cada parte igual. O maior tem 6 a mais.'],
    ],
  },
} as const
const A10_M2 = {
  prompt: 'Agora os pares somam 6 e a diferença é 4. Teste os pares.',
  hints: ['Procure o par com diferença 4: o ponto cai na linha tracejada.'],
  config: { soma: 6, diferenca: 4, semAntecipar: true },
  solution: {
    maior: 5,
    registro: [
      {
        certo: 5,
        erros: [
          { valor: 6, fala: '6 é a soma dos dois. O maior é um número só.' },
          { valor: 4, fala: '4 é a diferença. O maior é um dos números do par.' },
          { valor: 1, fala: 'Esse é o menor do par. A pergunta pede o maior.' },
        ],
        outro: 'Leia o maior na linha em que as duas condições batem.',
      },
    ],
    explanation: 'O maior é 5: só 5 e 1 somam 6 com diferença 4.',
  },
  prever: {
    pergunta: 'Soma 6 e diferença 4. O menor dos dois vai ser…',
    opcoes: ['Menos que 2', 'Exatamente 2', 'Mais que 2'],
    certo: 0,
  },
  revisar: {
    titulo: 'Outra solução, para soma 6 e diferença 4',
    linhas: [
      'Os números somam 6; a diferença é 4.',
      'Testei 4 e 2: 4 + 2 = 6. Serve.',
      'O maior desse par é 4.',
      'Resposta: 4.',
    ],
    errada: 1,
    falasLinhas: ['Esta está certa: são os dados do enunciado.', '', TABELA_ERRO, TABELA_ERRO],
    pergunta: 'O que está errado na linha 2?',
    certo: 2,
    cartoes: [
      ['A conta: 4 + 2 não dá 6.', '4 + 2 = 6 está certo. O problema é outro.'],
      ['Faltou testar 3 e 3 também.', '3 − 3 = 0, não 4. Somar 6 não basta: falta a diferença.'],
      ['Esqueceu a diferença: 4 − 2 = 2, não 4. Só 5 e 1 cumpre as duas.', ''],
    ],
  },
} as const

// Aula 11 · Bases diferentes e porcentagens de trás para frente (`aula_con_porcento`).
// Antes: 200, +20% e −25% (180) e 400, +20% e −25% (360), os números do Construtor 13.
// Agora: 400, +30% e −25% → 30% de 400 = 120; 520; 25% de 520 = 130; sobram 390 (abaixo de 400,
// mesmo com o aumento maior que o desconto). Momento 2: 200, +30% e −25% → 260 → 195, a metade
// de 390 (o fator 1,3 × 0,75 não depende do valor do começo).
const A11_M1 = {
  prompt: 'A barra toda é 100% = 400. Aumente 30%: toque nas colunas novas.',
  hints: [
    'Cada coluna da barra é 10% de 400.',
    'Depois do aumento, a nova barra é o novo valor: tire um quarto dela.',
  ],
  config: {
    base: 400,
    aumento: 30,
    lacunas: [3, 3, 3, 3],
    plano: ['Aumentar 30%', 'Nova base', 'Tirar 25%'],
  },
  solution: {
    registro: [
      {
        certo: 120,
        erros: [
          { valor: 40, fala: '40 é 10%, uma coluna só. 30% são três colunas.' },
          { valor: 30, fala: '30 é a taxa, não o valor. Quanto valem três colunas de 10%?' },
        ],
        outro: 'Cada coluna é 10% de 400. Quanto valem três?',
      },
      { certo: 520, outro: 'Confira: 400 mais o aumento que você achou.' },
      {
        certo: 130,
        erros: [{ valor: 100, fala: 'Os 25% são do novo valor, 520, não de 400.' }],
        outro: '25% é um quarto: reparta o novo valor em 4 partes iguais.',
      },
      { certo: 390, outro: 'Confira: 520 menos o quarto que saiu.' },
    ],
    falas: [
      'A barra toda é 100% = 400. Aumente 30%: toque nas colunas novas.',
      'Três colunas novas: 30%. Quanto é 30% de 400? Use o teclado.',
      'Isso: 30% de 400 é 120. Com o aumento, quanto ficou?',
      '400 aumentou para 520. A base mudou: toque em Nova barra.',
      'Agora 100% são 520. Tire 25%, um quarto: toque num quarto da barra.',
      'Você tirou um quarto. Quanto é 25% de 520?',
      'Isso: um quarto de 520 é 130. Quanto sobrou?',
    ],
    explanation: 'Isso! 400 virou 520, e 25% de 520 é 130: sobram 390.',
  },
  prever: {
    pergunta: 'Aumenta 30% e depois diminui 25%. Volta a 400?',
    opcoes: ['Volta a 400', 'Fica acima', 'Fica abaixo'],
    certo: 2,
  },
  revisar: {
    titulo: 'Uma solução para 400, +30% e −25%',
    linhas: [
      '30% de 400 é 120: 400 + 120 = 520.',
      'Tira 25% de 400: 25% de 400 é 100.',
      '520 − 100 = 420.',
      'Resposta: 420.',
    ],
    errada: 1,
    falasLinhas: ['Esta está certa: 30% são 3 colunas de 40.', '', REPETE_ERRO, TABELA_ERRO],
    pergunta: 'Como fica a linha 2 certa?',
    certo: 0,
    cartoes: [
      ['Os 25% são do novo valor: 25% de 520 é 130.', ''],
      [
        'Juntar as taxas: 30% − 25% = 5% de 400.',
        'Não se juntam taxas: cada uma tem a sua base, 400 e depois 520.',
      ],
      ['25% de 520 é 52.', '52 é 10% de 520. 25% é um quarto: 520 ÷ 4.'],
    ],
  },
} as const
const A11_M2 = {
  prompt: 'Agora 200 aumenta 30% e depois perde 25% do novo valor. Use a barra.',
  hints: [
    'Primeiro aumente, depois faça a nova barra e tire um quarto dela.',
    'Os 25% são do novo valor, não de 200.',
  ],
  config: {
    base: 200,
    aumento: 30,
    lacunas: [3],
    plano: ['Aumentar 30%', 'Nova base', 'Tirar 25%'],
  },
  solution: {
    registro: [
      {
        certo: 195,
        erros: [
          {
            valor: 210,
            fala: 'Os 25% são do novo valor, não de 200. E as taxas não se juntam.',
          },
          { valor: 200, fala: 'Aumentar 30% e tirar 25% não se anulam.' },
          { valor: 260, fala: 'Esse é depois do aumento. Falta tirar 25%.' },
          { valor: 150, fala: 'Faltou o aumento: os 25% saem do valor depois dos 30%.' },
          { valor: 65, fala: 'Esse é o quarto que sai. O resultado é o que fica.' },
        ],
        outro: 'Confira: 30% de 200 a mais, depois tire um quarto do novo valor.',
      },
    ],
    falas: [
      'Agora 200 aumenta 30% e depois perde 25% do novo valor. Use a barra.',
      'Três colunas: 30% a mais. Agora a base mudou: toque em Nova barra.',
      'A barra nova é o novo valor. Tire 25%, um quarto: toque num quarto.',
      'Agora digite o resultado: quanto ficou?',
    ],
    explanation: 'Isso! 200 virou 260, e um quarto de 260 é 65: dá 195.',
  },
  prever: {
    pergunta: 'Com 200, a metade de 400, o resultado vai ser a metade do de antes?',
    opcoes: ['Sim', 'Não'],
    certo: 0,
  },
  revisar: {
    titulo: 'Outra solução, para 200',
    linhas: [
      'Começa com 200; sobe 30% e depois desce 25%.',
      'As taxas se juntam: +30% − 25% = +5%.',
      '5% de 200 é 10: 200 + 10 = 210.',
      'Resposta: 210.',
    ],
    errada: 1,
    falasLinhas: ['Esta está certa: são os dados, nessa ordem.', '', REPETE_ERRO, TABELA_ERRO],
    pergunta: 'O que está errado na linha 2?',
    certo: 2,
    cartoes: [
      ['A conta certa é +30% + 25% = 55%.', 'Somar taxas não serve: a 2ª taxa é de outra base.'],
      [
        'Juntar está certo, mas 5% de 200 é 20.',
        '5% de 200 é 10 mesmo. O erro é juntar taxas de bases diferentes.',
      ],
      ['Não se juntam: os 25% são de 260, o valor depois do aumento.', ''],
    ],
  },
} as const

// Aula 12 · Razões, proporcionalidade e situações que não são proporcionais (`aula_con_escala`).
// Antes: 3 cm em 1 : 2000 (60 m) e 3 cm em 1 : 4000 (120 m), os números do Construtor 14.
// Agora: 3 cm em 1 : 2500 → 3 × 2500 = 7500 cm = 75 m. Momento 2: 1 : 3500, mas o segmento é
// outro, 2 cm → 7000 cm = 70 m: a escala cresceu e a distância diminuiu, porque a distância
// depende das duas grandezas (o segmento e o valor de cada cm), não só da escala.
const SEGMENTO_3 = {
  certo: 3,
  erros: [
    { valor: 2, fala: 'O segmento passa do 2. Olhe na régua onde ele termina.' },
    { valor: 4, fala: 'O segmento termina antes do 4. Olhe na régua.' },
  ],
} as const
const SEGMENTO_2 = {
  certo: 2,
  erros: [
    { valor: 1, fala: 'O segmento passa do 1. Olhe na régua onde ele termina.' },
    { valor: 3, fala: 'O segmento termina antes do 3. Olhe na régua.' },
  ],
} as const
const METROS = 'Cada 100 cm é 1 m. Divida os centímetros por 100.'
const A12_M1 = {
  prompt: 'Escala 1 : 2500. Leve a régua até o começo do segmento, ou toque nela.',
  hints: [
    'Ponha o 0 da régua no começo do segmento.',
    'Cada cm do mapa vale 2500 cm de verdade. E 100 cm = 1 m.',
  ],
  config: {
    escala: 2500,
    cm: 3,
    cartas: [2, 3, 4],
    lacunas: [4, 4],
    plano: ['Medir no mapa', 'Cada cm vale 2500', 'Passar a metros'],
  },
  solution: {
    medida: SEGMENTO_3,
    registro: [
      { certo: 7500, outro: 'Olhe o contador: três cm de 2500 cm cada.' },
      {
        certo: 75,
        erros: [
          { valor: 7500, fala: 'Isso está em centímetros. A pergunta pede metros.' },
          { valor: 750, fala: '1 m tem 100 cm, não 10.' },
        ],
        outro: METROS,
      },
    ],
    falas: [
      'Escala 1 : 2500. Leve a régua até o começo do segmento, ou toque nela.',
      'O 0 está no começo. Quanto mede o segmento no mapa?',
      'Isso: 3 cm. Cada cm do mapa vale 2500 cm de verdade. Toque em cada cm.',
      'Três cm: complete o registro. Quantos cm de verdade?',
      'Isso: 7500 cm. Agora passe para metros: 100 cm = 1 m.',
    ],
    explanation: 'Isso! 3 × 2500 cm = 7500 cm, que são 75 m.',
  },
  prever: {
    pergunta: '3 cm no mapa, em 1 : 2500: na rua dá mais ou menos que 100 m?',
    opcoes: ['Mais de 100 m', 'Menos de 100 m'],
    certo: 1,
  },
  revisar: {
    titulo: 'Uma solução para 3 cm em 1 : 2500',
    linhas: [
      'Na escala 1 : 2500, 1 cm vale 2500 cm.',
      '3 cm valem 3 × 2500 = 7500 cm.',
      '1 m tem 1000 cm: 7500 ÷ 1000 = 7,5 m.',
      'Resposta: 7,5 m.',
    ],
    errada: 2,
    falasLinhas: [
      'Esta está certa: é o que a escala diz.',
      'Esta está certa: cada um dos 3 cm vale 2500 cm.',
      '',
      TABELA_ERRO,
    ],
    pergunta: 'Como fica a linha 3 certa?',
    certo: 1,
    cartoes: [
      [
        'Tirar um zero: 7500 cm = 750 m.',
        'Tirar um zero divide por 10. Para metros, divida por 100.',
      ],
      ['1 m tem 100 cm: 7500 ÷ 100 = 75 m.', ''],
      ['Deixar em cm: a resposta é 7500.', '7500 está em centímetros. A pergunta pede metros.'],
    ],
  },
} as const
const A12_M2 = {
  prompt: 'Agora a escala é 1 : 3500. Meça o segmento com a régua.',
  hints: [
    'Meça antes de calcular: o segmento deste mapa é outro.',
    'Com 1 : 3500, cada cm do mapa vale 3500 cm de verdade. E 100 cm = 1 m.',
  ],
  config: {
    escala: 3500,
    cm: 2,
    cartas: [1, 2, 3],
    lacunas: [4],
    plano: ['Medir no mapa', 'Cada cm vale 3500', 'Passar a metros'],
  },
  solution: {
    medida: SEGMENTO_2,
    registro: [
      {
        certo: 70,
        erros: [
          { valor: 7000, fala: 'Isso está em centímetros. A pergunta pede metros.' },
          { valor: 700, fala: '1 m tem 100 cm, não 10.' },
          { valor: 7, fala: '1 m tem 100 cm, não 1000.' },
          { valor: 105, fala: 'Esse segmento tem 3 cm? Confira a medida na régua.' },
        ],
        outro: METROS,
      },
    ],
    falas: [
      'Agora a escala é 1 : 3500. Meça o segmento com a régua.',
      'O 0 está no começo. Quanto mede o segmento no mapa?',
      'Isso: 2 cm. Cada cm do mapa vale 3500 cm de verdade. Toque em cada cm.',
      'Agora passe para metros: 100 cm = 1 m. Quantos metros?',
    ],
    explanation:
      'Isso! 2 × 3500 cm = 7000 cm, que são 70 m: a escala cresceu, mas o segmento encolheu.',
  },
  prever: {
    pergunta:
      'A escala passou de 1 : 2500 para 1 : 3500. A distância vai passar dos 75 m de antes?',
    opcoes: ['Passa', 'Fica igual', 'Fica abaixo'],
    certo: 2,
  },
  revisar: {
    titulo: 'Outra solução, para 1 : 3500',
    linhas: [
      'Na escala 1 : 3500, 1 cm vale 3500 cm.',
      'O segmento é o mesmo de antes: 3 cm.',
      '3 × 3500 = 10500 cm = 105 m.',
      'Resposta: 105 m.',
    ],
    errada: 1,
    falasLinhas: ['Esta está certa: é o que a escala diz.', '', REPETE_ERRO, TABELA_ERRO],
    pergunta: 'O que está errado na linha 2?',
    certo: 0,
    cartoes: [
      ['O segmento mudou: a régua mede 2 cm. São 2 × 3500 = 7000 cm, 70 m.', ''],
      [
        'Nada: o segmento de um mapa nunca muda.',
        'Mapa novo, segmento novo: a medida vem da régua, não do caso de antes.',
      ],
      ['O segmento tem 3 cm, mas cada cm vale 2500.', 'Com 1 : 3500, cada cm vale 3500 cm.'],
    ],
  },
} as const

// Aula 13 · Ligar tabelas, expressões e gráficos (`aula_arq_regras`, mecânica própria).
// Antes: 2x + 2 e x + 7 (empate em x = 5, saída 12) e 2x + 4 e x + 8 (x = 4, saída 12), os mesmos
// do Visionário 7 e do Realizador 35, que partem do protótipo; o "No vídeo:" dizia "x = 5".
// Agora: 2x + 3 e x + 7 → x + 3 = 7, x = 4, as duas dão 11. Momento 2: 2x + 2 e x + 8 → x = 6,
// as duas dão 14 (o empate vem depois do de antes: a distância começa em 6 e cai 1 por passo).
// `semAntecipar` (`q1.ts`): a coluna do empate não é anunciada ("Achou? Toque na coluna.") e o
// toque nela não diz o x nem a saída ("Empate em x = 4: as duas dão 11").
const A13_M1 = {
  prompt: 'Em x = 0, f dá 3 e g dá 7. Avance x, um passo por vez.',
  config: { fMais: 3, gMais: 7, semAntecipar: true },
  solution: {
    entrada: 4,
    saida: 11,
    registro: [
      {
        certo: 7,
        erros: [
          {
            valor: 11,
            fala: '11 é a saída. Aqui é o lado direito depois de tirar x dos dois lados.',
          },
          { valor: 14, fala: 'Tire x dos dois lados, não some.' },
        ],
        outro: 'Tire x dos dois lados: o que sobra do lado direito?',
      },
      {
        certo: 4,
        erros: [
          { valor: 11, fala: '11 é a saída. A pergunta pede a entrada x.' },
          { valor: 10, fala: 'Tire 3 dos dois lados; não some.' },
        ],
        outro: 'Tire 3 dos dois lados da igualdade e leia o x.',
      },
    ],
    explanation: 'Isso! x = 4: as duas regras dão 11. A resposta é a entrada.',
  },
  prever: {
    pergunta: 'f começa em 3 e g em 7. A saída de f vai alcançar a de g?',
    opcoes: ['Vai alcançar', 'Nunca alcança'],
    certo: 0,
  },
  revisar: {
    titulo: 'A solução de um colega para 2x + 3 e x + 7',
    linhas: [
      'f(x) = 2x + 3 e g(x) = x + 7.',
      'Avancei x: 0, 1, 2, 3, 4.',
      'Em x = 4, f e g dão 11.',
      'Resposta: x = 11.',
    ],
    errada: 3,
    falasLinhas: [
      'Esta está certa: são as duas regras do enunciado.',
      'Esta está certa: um x por vez mostra as saídas.',
      'Esta está certa: 2 × 4 + 3 = 11 e 4 + 7 = 11.',
      '',
    ],
    pergunta: 'Como fica a linha 4 certa?',
    certo: 1,
    cartoes: [
      [
        'Resposta: 22, as duas saídas juntas.',
        'Somar as saídas não responde. A pergunta pede a entrada x.',
      ],
      ['Resposta: x = 4. O 11 é a saída, não a entrada.', ''],
      ['Resposta: x = 7, o número de g.', 'Em x = 7, f dá 17 e g dá 14: saídas diferentes.'],
    ],
  },
} as const
const A13_M2 = {
  prompt: 'Agora f(x) = 2x + 2 e g(x) = x + 8. Avance x e ache o empate.',
  config: { fMais: 2, gMais: 8, semAntecipar: true },
  solution: {
    entrada: 6,
    saida: 14,
    registro: [
      {
        certo: 6,
        erros: [
          { valor: 14, fala: '14 é a saída das duas regras. A pergunta pede a entrada x.' },
          { valor: 8, fala: '8 é a saída de g em x = 0. Leia o x da coluna do empate.' },
          { valor: 2, fala: '2 é a saída de f em x = 0. Leia o x da coluna do empate.' },
        ],
        outro: 'Leia o x da coluna onde f e g dão o mesmo.',
      },
    ],
    explanation: 'x = 6: as duas regras dão 14. O 14 é a saída; a resposta é a entrada.',
  },
  prever: {
    pergunta: 'Agora 2x + 2 e x + 8. O empate vem antes ou depois do x = 4 de antes?',
    opcoes: ['Antes', 'No mesmo x', 'Depois'],
    certo: 2,
  },
  revisar: {
    titulo: 'Outra solução, para 2x + 2 e x + 8',
    linhas: [
      'f(x) = 2x + 2 e g(x) = x + 8.',
      'Em x = 0, f dá 2 e g dá 8: g é maior.',
      'Em x = 1, g ainda é maior. Então g é sempre maior.',
      'Resposta: as saídas nunca se encontram.',
    ],
    errada: 2,
    falasLinhas: [
      'Esta está certa: são as duas regras do enunciado.',
      'Esta está certa: 2 × 0 + 2 = 2 e 0 + 8 = 8.',
      '',
      TABELA_ERRO,
    ],
    pergunta: 'O que está errado na linha 3?',
    certo: 0,
    cartoes: [
      ['Dois casos não provam “sempre”: em x = 6, as duas dão 14.', ''],
      ['Em x = 1 é f que é maior.', 'Em x = 1, f dá 4 e g dá 9: g é maior mesmo. O erro é outro.'],
      [
        'Faltou testar x = 2: aí elas se encontram.',
        'Em x = 2, f dá 6 e g dá 10: ainda diferentes.',
      ],
    ],
  },
} as const

// Aula 14 · Pontos e movimentos no plano (`aula_inv_malha`).
// Antes: B = (12, 16), cada quadrado 4 (AB = 20), e B = (24, 32), cada quadrado 8 (AB = 40), os
// números do Inventor 10 (e do Visionário 17 e do Realizador 43).
// Agora: B = (20, 15), 4 quadrados para a direita e 3 para cima, cada quadrado 5 → 400 + 225 =
// 625 = 25 × 25: AB = 25 (pela malha, 35). Momento 2: cada quadrado 15, B = (60, 45) → AB = 75:
// os lados triplicaram e a distância também triplicou (só os quadrados ficam 9 vezes maiores).
const A14_M1 = {
  prompt: 'A está em (0, 0). Leve o ponto até B = (20, 15). Cada quadrado vale 5.',
  hints: ['Primeiro x: para a direita até 20. Depois y: para cima até 15.'],
  config: {
    unidade: 5,
    alvo: [4, 3],
    lacunas: [
      { caixas: 3, max: 3 },
      { caixas: 2, max: 3 },
    ],
  },
  solution: {
    registro: [
      {
        certo: 625,
        erros: [
          { valor: 35, fala: '20 + 15 soma os lados. Aqui some os quadrados dos lados.' },
          { valor: 400, fala: 'Esse é um quadrado só. Some os dois.' },
          { valor: 225, fala: 'Esse é um quadrado só. Some os dois.' },
        ],
        outro: 'Some os números dos dois quadrados.',
      },
      {
        certo: 25,
        erros: [
          { valor: 35, fala: 'Pela malha são 35. AB é a reta, mais curta.' },
          { valor: 625, fala: '625 é AB vezes AB.' },
        ],
      },
    ],
    realce: [
      { lacuna: 0, valor: 35, marca: 'malha' },
      { lacuna: 0, marca: 'quad' },
      { lacuna: 1, valor: 35, marca: 'malha' },
      { lacuna: 1, marca: 'quad' },
    ],
    explanation: 'Isso! AB = 25. A reta é mais curta que os 35 pela malha.',
  },
  prever: {
    pergunta: 'A reta AB é menor que 20 + 15?',
    opcoes: ['Menor', 'Igual', 'Maior'],
    certo: 0,
  },
  revisar: {
    titulo: 'A solução de um colega para B = (20, 15)',
    linhas: [
      'A = (0, 0) e B = (20, 15).',
      'Os lados do triângulo medem 20 e 15.',
      'AB é o caminho pela malha: 20 + 15 = 35.',
      'Resposta: AB = 35.',
    ],
    errada: 2,
    falasLinhas: [
      'Esta está certa: são os dados do problema.',
      'Esta está certa: 20 para a direita e 15 para cima.',
      '',
      TABELA_ERRO,
    ],
    pergunta: 'Como fica a linha 3 certa?',
    certo: 1,
    cartoes: [
      [
        'AB é o que se vê no desenho: medir com a régua.',
        'Medir no desenho engana. A conta 400 + 225 = 625 garante.',
      ],
      ['AB é a reta: 20 × 20 + 15 × 15 = 625 = 25 × 25.', ''],
      [
        'AB é a metade do caminho: 35 ÷ 2 = 17,5.',
        'Metade do caminho não vem de regra nenhuma: 17,5 × 17,5 não dá 625.',
      ],
    ],
  },
} as const
const A14_M2 = {
  prompt: 'Agora cada quadrado vale 15. Leve o ponto até B = (60, 45) e ache AB.',
  hints: ['Cada quadrado vale 15. Compare o triângulo com o de antes, e só depois calcule.'],
  config: {
    unidade: 15,
    alvo: [4, 3],
    lacunas: [{ caixas: 2, max: 4 }],
  },
  solution: {
    registro: [
      {
        certo: 75,
        erros: [
          { valor: 105, fala: 'Pela malha são 105. AB é a reta.' },
          { valor: 5625, fala: '5625 é AB vezes AB.' },
          {
            valor: 225,
            fala: '225 = 9 × 25 usa o fator da área. AB é um comprimento, como os lados.',
          },
          { valor: 25, fala: '25 é a AB de antes. Os lados agora são maiores.' },
        ],
      },
    ],
    realce: [
      { lacuna: 0, valor: 105, marca: 'malha' },
      { lacuna: 0, marca: 'quad' },
    ],
    explanation: 'AB = 75: os lados triplicaram, e a distância também triplicou.',
  },
  prever: {
    pergunta: 'Os dois lados ficaram 3 vezes maiores (60 e 45). E a distância?',
    opcoes: ['Fica 3 vezes maior', 'Fica 9 vezes maior', 'Fica igual'],
    certo: 0,
  },
  revisar: {
    titulo: 'Outra solução, para B = (60, 45)',
    linhas: [
      'B = (60, 45): os lados medem 60 e 45.',
      'Lados 3 vezes maiores: AB fica 9 vezes maior.',
      'Antes AB era 25; agora 9 × 25.',
      'Resposta: AB = 225.',
    ],
    errada: 1,
    falasLinhas: [
      'Esta está certa: 60 para a direita e 45 para cima.',
      '',
      REPETE_ERRO,
      TABELA_ERRO,
    ],
    pergunta: 'O que está errado na linha 2?',
    certo: 0,
    cartoes: [
      ['Só os quadrados ficam 9 vezes maiores. AB triplica: 3 × 25 = 75.', ''],
      [
        'AB fica igual: o triângulo tem a mesma forma.',
        'A forma é a mesma, mas os lados cresceram. 25 × 25 = 625 não dá 5625.',
      ],
      ['AB soma os lados novos: 60 + 45 = 105.', 'Pela malha são 105. AB é a reta, mais curta.'],
    ],
  },
} as const

// Aula 15 · Mesma forma, medidas que mudam por fatores (`aula_arq_semelhanca`, mecânica própria).
// A config só escolhe uma das duas figuras fixas do código (`ARQ_SEMELHANCA_FIGURAS`: o retângulo
// 3-4-5 e o isósceles 5-5-6, razão 2), as mesmas do Visionário 15 e do Realizador 36: trocar os
// números pede mudar a mecânica compartilhada. Corrigidos os retornos que davam a conta pronta
// ("São 4 cópias de 6", "2 cópias cobrem só metade"). Respostas: 4 e 24; 48.
// Revisão do Faça você (22/12/2026): o pedido do protótipo tinha três linhas no balão do tablet;
// `pedidoCurto` (`q1.ts`) troca a fala do começo pela de duas linhas.
const A15_M1 = {
  prompt: ARQ_SEMELHANCA_PEDIDO_CURTO,
  config: { pedidoCurto: true },
  solution: {
    registro: [
      {
        certo: 4,
        erros: [{ valor: 8, fala: 'Conte só as cópias dentro do maior.' }],
        outro: 'O lado é que dobrou. Conte as cópias que cobrem o maior.',
      },
      {
        certo: 24,
        erros: [
          {
            valor: 12,
            fala: '12 = 6 × 2 usa o fator do lado. A área segue as cópias que cobrem o maior.',
          },
          { valor: 10, fala: '6 + 4 soma. Cada cópia tem a área inteira do menor.' },
          {
            valor: 36,
            fala: '36 = 6 × 6 multiplica a área por ela mesma. Use o número de cópias.',
          },
        ],
        outro: 'Cada cópia tem a área do menor. Junte todas as que cobrem o maior.',
      },
    ],
  },
} as const
const A15_M2 = {
  solution: {
    registro: [
      {
        certo: 48,
        erros: [
          {
            valor: 24,
            fala: '24 = 12 × 2 usa o fator do lado. Veja quantas cópias cabem no maior.',
          },
          { valor: 36, fala: '36 = 12 × 3: três cópias ainda não cobrem o maior.' },
        ],
        outro: 'O lado dobrou. Quantas cópias de área 12 cobrem o maior?',
      },
    ],
  },
} as const

// Aula 16 · Distâncias com triângulos retângulos (`aula_arq_pitagoras`, mecânica própria).
// Antes: lado 10 e diagonal 26 (outro lado 24) e lado 20 e diagonal 52 (48), os mesmos do
// Visionário 16 e do Realizador 37; a dica do momento 2 dava a conta ("2704 − 400").
// Agora: lado 8 e diagonal 17 → 289 − 64 = 225 = 15 × 15: o outro lado é 15 (e não 17 − 8 = 9).
// Momento 2: lado 20 e diagonal 29 → 841 − 400 = 441 = 21 × 21: o outro lado é 21, maior que o
// lado dado (a intuição "o outro é menor" não vale).
// `semAntecipar` (`q1.ts`, só a tela): o pedido do lado não diz o quadrado (225) antes de ele ser
// registrado.
const A16_M1 = {
  prompt:
    'Um retângulo tem lado 8 e diagonal 17. Qual é o outro lado? Toque primeiro na hipotenusa.',
  // A dica do protótipo dizia qual lado tocar (“é a diagonal”): agora aponta o que procurar.
  hints: ['A hipotenusa fica de frente para o ângulo reto. Ache o canto reto primeiro.'],
  config: { lado: 8, diagonal: 17, semAntecipar: true },
  solution: {
    outroLado: 15,
    registro: [
      {
        certo: 225,
        erros: [
          { valor: 9, fala: 'Isso tira os lados. Aqui são os quadrados, não os lados.' },
          {
            valor: 353,
            fala: 'Você somou. A hipotenusa tem o quadrado maior: tire o quadrado do lado.',
          },
        ],
        outro: 'Confira a subtração: o quadrado da diagonal menos o quadrado do lado.',
      },
      {
        certo: 15,
        erros: [{ valor: 9, fala: '9 = 17 − 8 tira os lados. 9 × 9 = 81, não 225.' }],
      },
    ],
    explanation: 'Isso! O outro lado é 15: 15 × 15 = 225 = 289 − 64.',
  },
  prever: {
    pergunta: 'O outro lado vai dar mais ou menos que 17 − 8 = 9?',
    opcoes: ['Mais que 9', 'Exatamente 9', 'Menos que 9'],
    certo: 0,
  },
  revisar: {
    titulo: 'A solução de um colega para lado 8 e diagonal 17',
    linhas: [
      'A diagonal 17 é a hipotenusa; 8 é um cateto.',
      'Outro lado = 17 − 8 = 9.',
      'Confiro: 9 é menor que 17, faz sentido.',
      'Resposta: 9.',
    ],
    errada: 1,
    falasLinhas: [
      'Esta está certa: a diagonal fica de frente para o ângulo reto.',
      '',
      'Essa conferência vem do erro de antes. Procure onde ele começou.',
      TABELA_ERRO,
    ],
    pergunta: 'Como fica a linha 2 certa?',
    certo: 2,
    cartoes: [
      ['Outro lado = 17 + 8 = 25.', 'O outro lado é cateto: é menor que a hipotenusa 17.'],
      ['Outro lado = (17 − 8) × 2 = 18.', '18 passa da hipotenusa 17. Um cateto é sempre menor.'],
      ['Tirar os quadrados: 289 − 64 = 225, e 15 × 15 = 225.', ''],
    ],
  },
} as const
const A16_M2 = {
  prompt: 'Agora lado 20 e diagonal 29. Toque na hipotenusa.',
  hints: ['Tire os quadrados, não os lados.'],
  config: { lado: 20, diagonal: 29, semAntecipar: true },
  solution: {
    outroLado: 21,
    registro: [
      {
        certo: 21,
        erros: [
          {
            valor: 9,
            fala: '29 − 20 = 9 tira os lados. 9 × 9 = 81, e o quadrado do outro lado é 841 − 400.',
          },
          {
            valor: 49,
            fala: '29 + 20 soma os lados. Um cateto é menor que a hipotenusa 29.',
          },
          {
            valor: 35,
            fala: '35 × 35 = 1225, perto de 841 + 400. A diagonal é a hipotenusa: tire, não some.',
          },
        ],
      },
    ],
    explanation: 'O outro lado é 21: 841 − 400 = 441 = 21 × 21.',
  },
  prever: {
    pergunta: 'Lado 20 e diagonal 29. O outro lado vai ser maior ou menor que 20?',
    opcoes: ['Maior que 20', 'Igual a 20', 'Menor que 20'],
    certo: 0,
  },
  revisar: {
    titulo: 'Outra solução, para lado 20 e diagonal 29',
    linhas: [
      'O lado 20 e a diagonal 29 formam um triângulo retângulo.',
      '20 × 20 = 400 e 29 × 29 = 841.',
      'Os quadrados dos catetos somam: 400 + 841 = 1241.',
      'Resposta: o outro lado passa de 35.',
    ],
    errada: 2,
    falasLinhas: [
      'Esta está certa: o canto do retângulo é reto.',
      'Esta está certa: são os quadrados dos dois lados dados.',
      '',
      TABELA_ERRO,
    ],
    pergunta: 'O que está errado na linha 3?',
    certo: 1,
    cartoes: [
      [
        'A conta: 400 + 841 não dá 1241.',
        '400 + 841 = 1241 está certo. O erro é usar a soma aqui.',
      ],
      ['29 é a hipotenusa, não cateto: 841 − 400 = 441 = 21 × 21.', ''],
      [
        'Devia somar os lados: 20 + 29 = 49.',
        'Pitágoras usa os quadrados. E 49 passa da diagonal 29.',
      ],
    ],
  },
} as const

export const CASOS_QA3: CasosDoArquiteto = {
  10: [A10_M1, A10_M2],
  11: [A11_M1, A11_M2],
  12: [A12_M1, A12_M2],
  13: [A13_M1, A13_M2],
  14: [A14_M1, A14_M2],
  15: [A15_M1, A15_M2],
  16: [A16_M1, A16_M2],
}
