// Matemática · Realizador · Intermediário
const ui = {
  'arrow-right':
    '<svg\n  class="lucide lucide-arrow-right"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M5 12h14" />\n  <path d="m12 5 7 7-7 7" />\n</svg>',
  'book-open':
    '<svg\n  class="lucide lucide-book-open"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 5v16" />\n  <path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z" />\n</svg>',
  check:
    '<svg\n  class="lucide lucide-check"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M20 6 9 17l-5-5" />\n</svg>',
  download:
    '<svg\n  class="lucide lucide-download"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 15V3" />\n  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />\n  <path d="m7 10 5 5 5-5" />\n</svg>',
  'chevron-right':
    '<svg\n  class="lucide lucide-chevron-right"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="m9 18 6-6-6-6" />\n</svg>',
  'rotate-ccw':
    '<svg\n  class="lucide lucide-rotate-ccw"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />\n  <path d="M3 3v5h5" />\n</svg>',
  'circle-check':
    '<svg\n  class="lucide lucide-circle-check"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <circle cx="12" cy="12" r="10" />\n  <path d="m16 9-5.5 5.5L8 12" />\n</svg>',
  calculator:
    '<svg\n  class="lucide lucide-calculator"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="16" height="20" x="4" y="2" rx="2" />\n  <line x1="8" x2="16" y1="6" y2="6" />\n  <line x1="16" x2="16" y1="14" y2="18" />\n  <path d="M16 10h.01" />\n  <path d="M12 10h.01" />\n  <path d="M8 10h.01" />\n  <path d="M12 14h.01" />\n  <path d="M8 14h.01" />\n  <path d="M12 18h.01" />\n  <path d="M8 18h.01" />\n</svg>',
  search:
    '<svg\n  class="lucide lucide-search"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="m21 21-4.34-4.34" />\n  <circle cx="11" cy="11" r="8" />\n</svg>',
  x: '<svg\n  class="lucide lucide-x"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M18 6 6 18" />\n  <path d="m6 6 12 12" />\n</svg>',
  'volume-2':
    '<svg\n  class="lucide lucide-volume-2"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z" />\n  <path d="M16 9a5 5 0 0 1 0 6" />\n  <path d="M19.364 18.364a9 9 0 0 0 0-12.728" />\n</svg>',
  'pencil-line':
    '<svg\n  class="lucide lucide-pencil-line"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M13 21h8" />\n  <path d="m15 5 4 4" />\n  <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />\n</svg>',
  'notebook-pen':
    '<svg\n  class="lucide lucide-notebook-pen"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4" />\n  <path d="M2 6h4" />\n  <path d="M2 10h4" />\n  <path d="M2 14h4" />\n  <path d="M2 18h4" />\n  <path d="M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z" />\n</svg>',
  play: '<svg\n  class="lucide lucide-play"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" />\n</svg>',
  compass:
    '<svg\n  class="lucide lucide-compass"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <circle cx="12" cy="12" r="10" />\n  <path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z" />\n</svg>',
  target:
    '<svg\n  class="lucide lucide-target"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <circle cx="12" cy="12" r="10" />\n  <circle cx="12" cy="12" r="6" />\n  <circle cx="12" cy="12" r="2" />\n</svg>',
}
function openQ() {
  return D.kind === 'justification'
}
const data = [
    {
      i: 300,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Forme o maior número de três algarismos usando uma vez cada um: 0, 5, 6.',
      o: [],
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
    },
    {
      i: 301,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Um código tem três algarismos diferentes e não começa com 0. Qual é o menor código possível?',
      o: [],
      hint: 'Qual é o menor algarismo que pode ir na frente?',
      n: {
        r: 'Menor código',
        d: [
          'Qual é o menor algarismo que pode ir na frente?',
          'O 1 vai na frente. Agora use os dois menores que sobraram, do menor para o maior.',
        ],
        x: [
          'Qual é o menor código de quatro algarismos diferentes que não começa com 0?',
          '1 0 2 3',
          'Na frente vai o menor que não é 0. Nas outras casas, os menores que sobraram.',
        ],
        p: [
          'tabela',
          'Uma casa de cada vez',
          {
            i: 1,
            c: ['Casa', 'Podem entrar', 'O menor'],
            l: [
              ['centenas', 'de 1 a 9', '1'],
              ['dezenas', '0 e de 2 a 9', '0'],
              ['unidades', 'de 2 a 9', '2'],
            ],
          },
        ],
      },
    },
    {
      i: 302,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Um arquivo tem 2,5 × 10³ kilobytes e outro tem 4 × 10² kilobytes. Quantos kilobytes têm os dois juntos?',
      o: [],
      hint: '10³ é 1.000 e 10² é 100. Escreva os dois números por extenso.',
      n: {
        r: 'Kilobytes ao todo',
        d: [
          '10³ é 1.000 e 10² é 100. Escreva os dois números por extenso.',
          'O primeiro é 2.500. O segundo é 4 × 100. Some.',
        ],
        x: [
          'Quanto dá 3 × 10³ + 7 × 10²?',
          '3.000 + 700 = 3.700',
          'Só dá para somar direto quando a potência de 10 é a mesma.',
        ],
        p: [
          'tabela',
          'Troque a potência pelo número',
          {
            i: 1,
            c: ['Arquivo', 'Conta', 'Kilobytes'],
            l: [
              ['1º', '2,5 × 1.000', '2.500'],
              ['2º', '4 × 100', '400'],
              ['juntos', '2.500 + 400', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 303,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Um número de dois algarismos tem soma 9. Trocando os dois de lugar, ele aumenta 27. Qual é o número?',
      o: [],
      hint: 'Escreva os números com soma 9: 18, 27, 36, 45.',
      n: {
        r: 'O número',
        d: [
          'Escreva os números com soma 9: 18, 27, 36, 45.',
          'Troque os algarismos de cada um. Qual aumenta 27?',
        ],
        x: [
          'Um número tem algarismos que somam 8. Trocados, ele aumenta 18. Qual é?',
          '35 → 53 e 53 − 35 = 18',
          'Teste os números com a soma pedida, um a um.',
        ],
        p: [
          'teste',
          'Teste um número com soma 9',
          {
            l: 'Primeiro algarismo',
            a: 1,
            z: 8,
            i: 1,
            fim: (a) => Math.floor(number(a) / 10),
            f: (x) => 10 * x + 9 - x + ' → ' + (10 * (9 - x) + x),
            n: (x) => 'Mudou ' + qNum(81 - 18 * x) + '. Precisa aumentar 27.',
          },
        ],
      },
    },
    {
      i: 312,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Numa fila de 15 pessoas, A está na posição 3 da esquerda e B na posição 4 da direita. Quantas pessoas há entre elas?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 313,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Numa fila de 16 pessoas, A é a 10ª da esquerda e B é a 10ª da direita. Quantas pessoas há entre elas?',
      o: [],
      hint: 'Ache a posição de B contando da esquerda. Há 9 pessoas à direita de B.',
      n: {
        r: 'Pessoas entre as duas',
        d: [
          'Ache a posição de B contando da esquerda. Há 9 pessoas à direita de B.',
          'B é a 7ª da esquerda: 16 − 9. A é a 10ª. Quem fica entre as posições 7 e 10?',
        ],
        x: [
          'Numa fila de 14, A é a 9ª da esquerda e B é a 10ª da direita. Quantas há entre elas?',
          'B é a 5ª → entre 5 e 9 há 3',
          'Conte as duas pessoas a partir da mesma ponta.',
        ],
        p: [
          'reta',
          'As 16 posições, da esquerda para a direita',
          {
            a: 1,
            z: 16,
            e: 1,
            i: 16,
            d: 1,
            fim: () => 7,
            l: 'B na posição',
            m: [[10, 'A']],
            n: (x) => 'Contando da direita, B é a ' + (17 - x) + 'ª.',
          },
        ],
      },
    },
    {
      i: 314,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Doze pessoas estão numa roda, numeradas de 1 a 12, em ordem. Qual é o número da pessoa em frente à 3?',
      o: [],
      hint: 'Quem está em frente fica a meia roda de distância.',
      n: {
        r: 'Pessoa em frente',
        d: [
          'Quem está em frente fica a meia roda de distância.',
          'Meia roda são 12 ÷ 2 = 6 lugares. Ande 6 a partir da 3.',
        ],
        x: [
          'Numa roda de 10 pessoas, numeradas em ordem, quem está em frente à 2?',
          '2 + 5 = 7',
          'Ande metade da roda.',
        ],
        p: [
          'figura',
          'Ande pela roda a partir da 3',
          {
            l: 'Lugares andados',
            a: 0,
            z: 11,
            i: 0,
            fim: () => 6,
            v: (x) =>
              qRoda(200, 95, 66, qCores[4]) +
              range(12)
                .map((k) => {
                  const g = (k * Math.PI) / 6,
                    X = 200 + 66 * Math.sin(g),
                    Y = 95 - 66 * Math.cos(g)
                  return (
                    qPonto(
                      X,
                      Y,
                      9,
                      k === 2 ? qCores[1] : k === (2 + x) % 12 ? qCores[2] : qCores[0],
                    ) + qTexto(200 + 85 * Math.sin(g), 100 - 85 * Math.cos(g), k + 1)
                  )
                })
                .join('') +
              line(
                200 + 57 * Math.sin(Math.PI / 3),
                95 - 57 * Math.cos(Math.PI / 3),
                200 + 57 * Math.sin(((2 + x) * Math.PI) / 6),
                95 - 57 * Math.cos(((2 + x) * Math.PI) / 6),
                qCores[2],
                3,
              ),
            n: 'A linha precisa passar pelo centro da roda.',
          },
        ],
      },
    },
    {
      i: 315,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Numa fila há 5 pessoas à frente de Debinha e 15 atrás. Dedé está bem no meio da fila. Quantas pessoas há entre os dois?',
      o: [],
      hint: 'Quantas pessoas há na fila? Não esqueça Debinha.',
      n: {
        r: 'Pessoas entre os dois',
        d: [
          'Quantas pessoas há na fila? Não esqueça Debinha.',
          'São 5 + 1 + 15 = 21. O meio é a 11ª. Debinha é a 6ª. Quem fica entre as duas posições?',
        ],
        x: [
          'Há 2 pessoas à frente de alguém e 10 atrás. Quantas há entre essa pessoa e a do meio?',
          '2 + 1 + 10 = 13 → meio: 7ª → entre 3 e 7 há 3',
          'O total inclui a própria pessoa.',
        ],
        p: [
          'figura',
          'A fila inteira',
          {
            v: () =>
              range(21)
                .map((k) => qPonto(20 + 18 * k, 80, 7, k === 5 ? qCores[2] : qCores[4]))
                .join('') +
              qTexto(110, 60, 'Debinha') +
              qTexto(55, 112, '5 à frente') +
              qTexto(255, 112, '15 atrás'),
            p: [
              '5 + 1 + 15 = 21 pessoas.',
              'O meio é a 11ª: 10 de cada lado.',
              'Debinha é a 6ª da fila.',
            ],
          },
        ],
      },
    },
    {
      i: 304,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: 'Duas peças iguais e mais 5 unidades somam 17. Quanto vale cada peça?',
      o: [],
      hint: 'Mostre o que os dois lados representam e preserve a equivalência.',
    },
    {
      i: 305,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: 'Uma balança está em equilíbrio. De um lado há 3 pesos iguais e 4 kg. Do outro, 1 desses pesos e 18 kg. Quantos quilos tem cada peso?',
      o: [],
      hint: 'Tire 1 peso de cada lado. A balança continua equilibrada.',
      n: {
        r: 'Quilos de cada peso',
        d: [
          'Tire 1 peso de cada lado. A balança continua equilibrada.',
          'Ficam 2 pesos e 4 kg de um lado, e 18 kg do outro. Tire 4 kg dos dois.',
        ],
        x: [
          'De um lado há 4 pesos iguais e 3 kg. Do outro, 2 desses pesos e 15 kg. Quanto tem cada peso?',
          '2 pesos = 12 → 6 kg',
          'Tire o mesmo dos dois lados até sobrarem só pesos de um lado.',
        ],
        p: [
          'teste',
          'Teste um valor para o peso',
          {
            l: 'Peso',
            a: 1,
            z: 12,
            i: 4,
            u: 1,
            w: (x) => x + ' kg',
            f: (x) => '3 × ' + x + ' + 4 = ' + (3 * x + 4) + '<br>' + x + ' + 18 = ' + (x + 18),
            n: (x) =>
              2 * x === 14 ? 'Os dois lados ficam iguais.' : 'Os lados ainda são diferentes.',
          },
        ],
      },
    },
    {
      i: 306,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: 'Você paga R$ 40 de entrada e mais 5 parcelas iguais. O total é R$ 265. De quantos reais é cada parcela?',
      o: [],
      hint: 'Tire a entrada do total.',
      n: {
        r: 'Valor da parcela',
        d: ['Tire a entrada do total.', '265 − 40 = 225. Divida pelas 5 parcelas.'],
        x: [
          'São R$ 30 de entrada e 4 parcelas iguais. O total é R$ 150. De quanto é cada parcela?',
          '150 − 30 = 120 → 120 ÷ 4 = 30',
          'Primeiro tire o que não faz parte das parcelas.',
        ],
        p: [
          'teste',
          'Teste um valor de parcela',
          {
            l: 'Parcela',
            a: 30,
            z: 60,
            g: 5,
            i: 35,
            u: 1,
            w: (x) => 'R$ ' + x,
            f: (x) => '40 + 5 × ' + x + ' = ' + (40 + 5 * x),
            n: (x) =>
              40 + 5 * x < 265
                ? 'Ainda falta para R$ 265.'
                : 40 + 5 * x === 265
                  ? 'Fechou o total.'
                  : 'Passou de R$ 265.',
          },
        ],
      },
    },
    {
      i: 307,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: 'Uma compra de R$ 280 foi paga em três vezes. A segunda parcela foi o dobro da primeira. A terceira foi R$ 30 maior que a segunda. Quantos reais teve a primeira?',
      o: [],
      hint: 'Chame a primeira de 1 parte. A segunda tem 2 partes. A terceira tem 2 partes e mais R$ 30.',
      n: {
        r: 'Primeira parcela',
        d: [
          'Chame a primeira de 1 parte. A segunda tem 2 partes. A terceira tem 2 partes e mais R$ 30.',
          'São 5 partes e R$ 30. Tire os 30 de 280 e divida.',
        ],
        x: [
          'Três parcelas somam R$ 130. A segunda é igual à primeira. A terceira é R$ 10 maior. Quanto é a primeira?',
          '130 − 10 = 120 → 120 ÷ 3 = 40',
          'Conte as partes iguais. O que passa delas sai antes.',
        ],
        p: [
          'teste',
          'Teste a primeira parcela',
          {
            l: 'Primeira',
            a: 10,
            z: 90,
            d: 5,
            i: 30,
            u: 1,
            w: (x) => 'R$ ' + x,
            f: (x) => x + ' + ' + 2 * x + ' + ' + (2 * x + 30) + ' = ' + (5 * x + 30),
            n: (x) =>
              5 * x + 30 < 280
                ? 'Abaixo de R$ 280.'
                : 5 * x + 30 === 280
                  ? 'As três fecham R$ 280.'
                  : 'Acima de R$ 280.',
          },
        ],
      },
    },
    {
      i: 385,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Calcule 4005−1766. Confira somando de volta.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 386,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Um saldo estava em −120 reais. Entraram R$ 350 e saíram R$ 275. Qual é o saldo agora, em reais?',
      o: [],
      hint: 'Comece em −120 e some os R$ 350.',
      n: {
        r: 'Saldo em reais',
        d: [
          'Comece em −120 e some os R$ 350.',
          '−120 + 350 = 230. Agora saem R$ 275. Dá para tirar tudo sem passar do zero?',
        ],
        x: [
          'O saldo era −80. Entraram R$ 200 e saíram R$ 150. Qual é o saldo?',
          '−80 + 200 = 120 → 120 − 150 = −30',
          'Faça uma mudança de cada vez.',
        ],
        p: [
          'tabela',
          'Uma mudança de cada vez',
          {
            i: 1,
            c: ['O que houve', 'Conta', 'Saldo'],
            l: [
              ['começo', '', '−120'],
              ['entraram 350', '−120 + 350', '230'],
              ['saíram 275', '230 − 275', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 387,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Seu saldo é de R$ 1.200. Todo mês entram R$ 150 e saem R$ 210. Em quantos meses o saldo chega a zero?',
      o: [],
      hint: 'Quanto o saldo cai em um mês?',
      n: {
        r: 'Meses',
        d: [
          'Quanto o saldo cai em um mês?',
          'Cai 210 − 150 = 60 reais. Quantas vezes 60 cabe em 1.200?',
        ],
        x: [
          'O saldo é de R$ 900. Entram R$ 100 e saem R$ 130 por mês. Em quantos meses acaba?',
          '900 ÷ 30 = 30',
          'O que importa é a diferença entre o que sai e o que entra.',
        ],
        p: [
          'grafico',
          'O saldo mês a mês',
          {
            x: [0, 24, 4],
            y: [0, 1200, 300],
            i: 0,
            d: 2,
            r: 20,
            lx: 'Mês',
            f: [[(x) => Math.max(0, 1200 - 60 * x), 'saldo']],
          },
        ],
      },
    },
    {
      i: 388,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Você deve R$ 500 no cartão e paga R$ 200. O que falta recebe 10% de juros até o mês seguinte. Quantos reais você vai dever?',
      o: [],
      hint: 'Primeiro ache o que ficou sem pagar.',
      n: {
        r: 'Reais no mês seguinte',
        d: ['Primeiro ache o que ficou sem pagar.', 'Faltam R$ 300. Quanto é 10% de 300? Some.'],
        x: [
          'Você deve R$ 900 e paga R$ 500. O resto recebe 10% de juros. Quanto vai dever?',
          '400 + 40 = 440',
          'Os juros são calculados só sobre o que ficou sem pagar.',
        ],
        p: [
          'tabela',
          'Do pagamento aos juros',
          {
            i: 1,
            c: ['Passo', 'Conta', 'Reais'],
            l: [
              ['falta pagar', '500 − 200', '300'],
              ['juros de 10%', '300 ÷ 10', '30'],
              ['nova dívida', '300 + 30', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 389,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Um retângulo mede 25 por 16. Divida os dois lados em dezenas e unidades. Qual é a soma das quatro áreas?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 390,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Calcule 48 × 52. Pense nele como (50 − 2) × (50 + 2).',
      o: [],
      hint: 'Comece por 50 × 50. O 48 tem 2 a menos e o 52 tem 2 a mais.',
      n: {
        r: 'Resultado',
        d: [
          'Comece por 50 × 50. O 48 tem 2 a menos e o 52 tem 2 a mais.',
          '50 × 50 = 2.500. Tire 2 × 2.',
        ],
        x: [
          'Quanto dá 29 × 31?',
          '30 × 30 − 1 × 1 = 899',
          'Um lado perde o que o outro ganha. Sobra a diferença entre dois quadrados.',
        ],
        p: [
          'tabela',
          'As quatro partes',
          {
            i: 1,
            c: ['Parte', 'Conta', 'Valor'],
            l: [
              ['50 × 50', 'entra', '2.500'],
              ['50 × 2', 'entra', '100'],
              ['2 × 50', 'sai', '−100'],
              ['2 × 2', 'sai', '−4'],
              ['tudo', '2.500 − 4', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 391,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Uma loja vendeu 47 caixas de manhã e 53 à tarde. Cada caixa tem 63 peças. Quantas peças ela vendeu?',
      o: [],
      hint: 'Junte as caixas antes de multiplicar.',
      n: {
        r: 'Peças vendidas',
        d: [
          'Junte as caixas antes de multiplicar.',
          '47 + 53 = 100 caixas. Cada uma tem 63 peças.',
        ],
        x: [
          'Foram 38 pacotes num dia e 62 no outro, com 25 folhas cada. Quantas folhas?',
          '(38 + 62) × 25 = 2.500',
          'Quando as duas contas têm o mesmo fator, junte primeiro.',
        ],
        p: [
          'figura',
          'Dois lotes com a mesma altura',
          {
            v: () =>
              qForma('40,40 188,40 188,120 40,120', qCores[0]) +
              qForma('192,40 360,40 360,120 192,120', qCores[1]) +
              qTexto(114, 85, '47 × 63') +
              qTexto(276, 85, '53 × 63') +
              qTexto(114, 145, '47 caixas') +
              qTexto(276, 145, '53 caixas') +
              qTexto(32, 85, '63', 'end'),
            n: 'Juntos, os dois formam um retângulo só.',
          },
        ],
      },
    },
    {
      i: 392,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Um quadrado tem lado x + 3. A área dele é x² + 6x + mais um número. Que número é esse?',
      o: [],
      hint: 'Corte o quadrado em quatro partes: x por x, duas de 3 por x e uma pequena.',
      n: {
        r: 'Número que falta',
        d: [
          'Corte o quadrado em quatro partes: x por x, duas de 3 por x e uma pequena.',
          'A parte pequena mede 3 por 3. Qual é a área dela?',
        ],
        x: [
          'A área de um quadrado de lado x + 5 é x² + 10x + um número. Qual?',
          '5 × 5 = 25',
          '(x + 5)² = x² + 5x + 5x + 25.',
        ],
        p: [
          'figura',
          'O quadrado em quatro partes',
          {
            v: () =>
              qForma('130,15 230,15 230,115 130,115', qCores[0]) +
              qForma('234,15 274,15 274,115 234,115', qCores[1]) +
              qForma('130,119 230,119 230,159 130,159', qCores[1]) +
              qForma('234,119 274,119 274,159 234,159', qCores[2]) +
              qTexto(180, 70, 'x²') +
              qTexto(254, 70, '3x') +
              qTexto(180, 144, '3x') +
              qTexto(254, 144, qResposta()) +
              qTexto(122, 70, 'x', 'end') +
              qTexto(122, 144, '3', 'end') +
              qTexto(180, 180, 'x') +
              qTexto(254, 180, '3'),
          },
        ],
      },
    },
    {
      i: 344,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Guarde 31 peças em caixas que comportam no máximo 6. Qual é a menor quantidade de caixas para guardar todas?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 345,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Um elevador leva até 480 kg. O operador pesa 75 kg e sobe junto com caixas de 35 kg. Quantas caixas cabem numa viagem?',
      o: [],
      hint: 'Tire o peso do operador do limite.',
      n: {
        r: 'Caixas numa viagem',
        d: [
          'Tire o peso do operador do limite.',
          '480 − 75 = 405 kg. Quantas caixas inteiras de 35 kg cabem?',
        ],
        x: [
          'Um barco leva 300 kg. O piloto pesa 80 kg e leva sacos de 25 kg. Quantos sacos cabem?',
          '220 ÷ 25 = 8,8 → 8 sacos',
          'Primeiro tire o que já está lá. Depois fique com a parte inteira.',
        ],
        p: [
          'teste',
          'Teste um número de caixas',
          {
            l: 'Caixas',
            a: 0,
            z: 15,
            i: 5,
            u: 1,
            f: (x) => '75 + ' + x + ' × 35 = ' + (75 + 35 * x) + ' kg',
            n: (x) => (75 + 35 * x <= 480 ? 'Está dentro do limite.' : 'Passou de 480 kg.'),
          },
        ],
      },
    },
    {
      i: 346,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Uma impressora faz 18 páginas por minuto. Outra faz 12. Trabalhando juntas, em quantos minutos imprimem 450 páginas?',
      o: [],
      hint: 'Quantas páginas as duas fazem em 1 minuto?',
      n: {
        r: 'Minutos',
        d: [
          'Quantas páginas as duas fazem em 1 minuto?',
          'Fazem 18 + 12 = 30 por minuto. Quantos minutos dão 450?',
        ],
        x: [
          'Uma torneira enche 8 litros por minuto e outra, 7. Em quanto tempo juntas enchem 120 litros?',
          '120 ÷ 15 = 8 minutos',
          'Quem trabalha junto soma o que faz por minuto.',
        ],
        p: [
          'tabela',
          'O que cada uma faz',
          {
            i: 1,
            c: ['Minutos', '1ª', '2ª', 'Juntas'],
            l: [
              ['1', '18', '12', '30'],
              ['5', '90', '60', '150'],
              ['10', '180', '120', '300'],
            ],
            n: 'Quantos minutos faltam para 450?',
          },
        ],
      },
    },
    {
      i: 347,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Um suco leva 2 partes de concentrado para 7 partes de água. Quantos litros de concentrado há em 36 litros de suco?',
      o: [],
      hint: 'Quantas partes iguais tem o suco pronto?',
      n: {
        r: 'Litros de concentrado',
        d: [
          'Quantas partes iguais tem o suco pronto?',
          'São 2 + 7 = 9 partes. Quantos litros tem cada uma, em 36 litros?',
        ],
        x: [
          'Uma tinta leva 3 partes de azul para 5 de branco. Quanto azul há em 40 litros?',
          '40 ÷ 8 = 5 → 3 × 5 = 15',
          'Some as partes para achar o todo. Depois veja quanto vale uma.',
        ],
        p: [
          'partes',
          'O suco em 9 partes iguais',
          {
            n: 9,
            i: 0,
            r: 2,
            f: (k) =>
              k +
              (k === 1 ? ' parte: ' : ' partes: ') +
              (k === 2 ? qResposta() : 4 * k) +
              ' litros',
          },
        ],
      },
    },
    {
      i: 393,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Qual é o resto de 1106 dividido por 7?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 394,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'As potências de 3 terminam em 3, 9, 7, 1 e depois a lista se repete. Qual é o último algarismo de 3²²?',
      o: [],
      hint: 'Os finais se repetem de 4 em 4. Quantos grupos de 4 cabem em 22?',
      n: {
        r: 'Último algarismo',
        d: [
          'Os finais se repetem de 4 em 4. Quantos grupos de 4 cabem em 22?',
          '22 = 5 × 4 + 2. Olhe o segundo final da lista.',
        ],
        x: [
          'As potências de 2 terminam em 2, 4, 8, 6 e repetem. Qual é o final de 2¹⁵?',
          '15 = 3 × 4 + 3 → terceiro final: 8',
          'O resto diz em que lugar da lista você para.',
        ],
        p: [
          'tabela',
          'O final muda em ciclo',
          {
            s: 1,
            i: 4,
            c: ['Potências', 'Final'],
            l: [
              ['3¹, 3⁵, 3⁹…', '3'],
              ['3², 3⁶, 3¹⁰…', '9'],
              ['3³, 3⁷, 3¹¹…', '7'],
              ['3⁴, 3⁸, 3¹²…', '1'],
            ],
            n: 'Em qual linha está o 22?',
          },
        ],
      },
    },
    {
      i: 395,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Dividindo um número por 8, o resultado é 15 e o resto é 5. Qual é o número?',
      o: [],
      hint: 'Desfaça a divisão: 15 grupos de 8.',
      n: {
        r: 'O número',
        d: ['Desfaça a divisão: 15 grupos de 8.', '15 × 8 = 120. Junte o que sobrou.'],
        x: [
          'Um número dividido por 6 dá 12 e sobram 4. Qual é o número?',
          '12 × 6 + 4 = 76',
          'O número é feito dos grupos completos e do resto.',
        ],
        p: [
          'teste',
          'Teste um número',
          {
            l: 'Número',
            a: 100,
            z: 140,
            g: 10,
            i: 110,
            u: 1,
            f: (x) => x + ' ÷ 8 = ' + Math.floor(x / 8),
            n: (x) => 'Resto ' + (x % 8) + '.',
          },
        ],
      },
    },
    {
      i: 396,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'De 1 até 100, quantos números se dividem por 6 sem deixar resto?',
      o: [],
      hint: 'São os números 6, 12, 18… Qual é o último antes de 100?',
      n: {
        r: 'Quantos números',
        d: [
          'São os números 6, 12, 18… Qual é o último antes de 100?',
          'O último é 96. Ele é 6 vezes quanto?',
        ],
        x: [
          'De 1 até 50, quantos números se dividem por 7?',
          '50 ÷ 7 = 7 e sobra 1 → 7 números',
          'Conte quantos grupos inteiros cabem.',
        ],
        p: [
          'teste',
          'Ande de 6 em 6',
          {
            l: 'Quantos',
            a: 1,
            z: 18,
            g: 5,
            i: 1,
            f: (x) => '6 × ' + x + ' = ' + 6 * x,
            n: (x) => (6 * x <= 100 ? 'Ainda está até 100.' : 'Passou de 100.'),
          },
        ],
      },
    },
    {
      i: 401,
      j: 0,
      t: 'divisibilidade',
      kind: 'numeric',
      q: 'Um número deixa resto 2 na divisão por 5. Qual resto seu triplo mais 1 deixa por 5?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 402,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Dois sinais repetem a cada 20 e 30 segundos. Tocam juntos agora. Daqui a quantos segundos voltam a coincidir?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 403,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Três avisos tocam juntos às 8 horas. Eles repetem a cada 6, 8 e 9 minutos. Quantos minutos depois tocam juntos de novo?',
      o: [],
      hint: 'Procure o primeiro tempo que se divide por 6, por 8 e por 9.',
      n: {
        r: 'Minutos depois',
        d: [
          'Procure o primeiro tempo que se divide por 6, por 8 e por 9.',
          'Os tempos do de 9 são 9, 18, 27… Qual deles se divide também por 8?',
        ],
        x: [
          'Avisos a cada 4, 6 e 10 minutos tocam juntos agora. Quando tocam de novo?',
          '60 minutos',
          '60 é o primeiro número que se divide por 4, por 6 e por 10.',
        ],
        p: [
          'teste',
          'Ande de 9 em 9 minutos',
          {
            l: 'Minutos',
            a: 9,
            z: 90,
            d: 9,
            i: 9,
            u: 1,
            f: (x) =>
              (x % 6 ? 'O de 6 não toca' : 'O de 6 toca') +
              '<br>' +
              (x % 8 ? 'O de 8 não toca' : 'O de 8 toca'),
            n: 'O de 9 toca em todos estes tempos.',
          },
        ],
      },
    },
    {
      i: 404,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Um terreno de 84 m por 60 m recebe postes em toda a volta, um em cada canto e com a mesma distância entre vizinhos. Qual é o menor número de postes?',
      o: [],
      hint: 'Para usar poucos postes, a distância precisa ser a maior que cabe certinho em 84 e em 60.',
      n: {
        r: 'Número de postes',
        d: [
          'Para usar poucos postes, a distância precisa ser a maior que cabe certinho em 84 e em 60.',
          'A maior é 12 m. A volta mede 84 + 60 + 84 + 60 = 288 m. Quantos espaços de 12 m são?',
        ],
        x: [
          'Um terreno de 30 m por 20 m recebe postes assim. Qual é o menor número?',
          'distância 10 m → volta 100 m → 10 postes',
          'Na volta fechada, o número de postes é igual ao de espaços.',
        ],
        p: [
          'teste',
          'Teste uma distância',
          {
            l: 'Distância',
            a: 1,
            z: 20,
            i: 5,
            fim: () => 12,
            w: (x) => x + ' m',
            f: (x) =>
              '84 ÷ ' + x + ' = ' + qNum(84 / x, 1) + '<br>60 ÷ ' + x + ' = ' + qNum(60 / x, 1),
            n: (x) =>
              84 % x || 60 % x
                ? 'Não cai certo nos cantos.'
                : 'Cai certo nos cantos. Serve uma distância maior?',
          },
        ],
      },
    },
    {
      i: 405,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Um número maior que 1 deixa resto 1 na divisão por 4, por 5 e por 6. Qual é o menor número assim?',
      o: [],
      hint: 'Tire 1 do número. O que sobra se divide por 4, por 5 e por 6.',
      n: {
        r: 'O número',
        d: [
          'Tire 1 do número. O que sobra se divide por 4, por 5 e por 6.',
          'O menor número que se divide por 4, por 5 e por 6 é 60. Devolva o 1.',
        ],
        x: [
          'Um número maior que 2 deixa resto 2 na divisão por 3, por 4 e por 5. Qual é o menor?',
          '60 + 2 = 62',
          'Ache primeiro o número sem resto. Depois some o resto.',
        ],
        p: [
          'teste',
          'Teste um número',
          {
            l: 'Número',
            a: 6,
            z: 126,
            d: 5,
            g: 25,
            i: 16,
            u: 1,
            f: (x) => 'Resto por 4: ' + (x % 4) + '<br>Resto por 6: ' + (x % 6),
            n: 'Todos os números deste teste deixam resto 1 por 5.',
          },
        ],
      },
    },
    {
      i: 316,
      j: 0,
      t: 'relogio',
      kind: 'numeric',
      q: 'Uma sessão começa às 8h35 e termina às 10h10. Quantos minutos dura?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 317,
      j: 0,
      t: 'relogio',
      kind: 'numeric',
      q: 'Um voo sai às 22h40 e chega às 6h15 do dia seguinte, no mesmo fuso. Quantos minutos ele dura?',
      o: [],
      hint: 'Conte primeiro até a meia-noite.',
      n: {
        r: 'Minutos de voo',
        d: [
          'Conte primeiro até a meia-noite.',
          'Até a meia-noite são 80 minutos. Da meia-noite às 6h15 são quantos?',
        ],
        x: [
          'Um ônibus sai às 23h10 e chega às 4h30. Quantos minutos dura a viagem?',
          '50 + 270 = 320',
          'Divida em dois pedaços: antes e depois da meia-noite.',
        ],
        p: [
          'tabela',
          'Antes e depois da meia-noite',
          {
            i: 1,
            c: ['Trecho', 'Conta', 'Minutos'],
            l: [
              ['22h40 a 0h', '20 + 60', '80'],
              ['0h a 6h15', '6 × 60 + 15', '375'],
              ['o voo inteiro', '80 + 375', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 318,
      j: 0,
      t: 'relogio',
      kind: 'numeric',
      q: 'Um voo sai às 14h e dura 3 horas. No destino, os relógios marcam 2 horas a menos que na saída. Que horas o relógio de lá marca na chegada?',
      o: [],
      hint: 'Ache a hora da chegada pelo relógio da saída.',
      n: {
        r: 'Hora no destino',
        d: [
          'Ache a hora da chegada pelo relógio da saída.',
          'São 17h na cidade de saída. Lá o relógio marca 2 horas a menos.',
        ],
        x: [
          'Um voo sai às 10h e dura 4 horas. No destino é 1 hora a mais. Que horas são lá na chegada?',
          '10 + 4 + 1 = 15',
          'Some o tempo de voo. Depois acerte o fuso.',
        ],
        p: [
          'tabela',
          'Os dois relógios',
          {
            i: 1,
            c: ['Momento', 'Na saída', 'No destino'],
            l: [
              ['partida', '14h', '12h'],
              ['1 hora depois', '15h', '13h'],
              ['chegada', '17h', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 319,
      j: 0,
      t: 'relogio',
      kind: 'numeric',
      q: 'Uma pessoa corre 10 km em 50 minutos. No mesmo ritmo, quantos minutos leva para correr 42 km?',
      o: [],
      hint: 'Quantos minutos ela leva em cada quilômetro?',
      n: {
        r: 'Minutos',
        d: [
          'Quantos minutos ela leva em cada quilômetro?',
          'São 50 ÷ 10 = 5 minutos por quilômetro. Multiplique por 42.',
        ],
        x: [
          'Alguém anda 6 km em 90 minutos. Quanto leva em 10 km?',
          '15 × 10 = 150 minutos',
          'Ache o tempo de 1 km. Depois multiplique.',
        ],
        p: [
          'tabela',
          'O tempo cresce com a distância',
          {
            i: 1,
            c: ['Quilômetros', 'Conta', 'Minutos'],
            l: [
              ['1', '50 ÷ 10', '5'],
              ['40', '40 × 5', '200'],
              ['2', '2 × 5', '10'],
              ['42', '200 + 10', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 352,
      j: 0,
      t: 'calendario',
      kind: 'numeric',
      q: 'Um evento começa às 9h45 e dura 85 minutos. Quantos minutos depois das 10h ele termina?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 353,
      j: 0,
      t: 'calendario',
      kind: 'numeric',
      q: 'Uma pessoa faz plantão a cada 6 dias. Hoje é segunda-feira e ela está de plantão. Daqui a quantos dias o plantão cai de novo numa segunda?',
      o: [],
      hint: 'O plantão volta de 6 em 6 dias. A segunda volta de 7 em 7.',
      n: {
        r: 'Dias',
        d: [
          'O plantão volta de 6 em 6 dias. A segunda volta de 7 em 7.',
          'Escreva 7, 14, 21, 28… Qual é o primeiro que se divide por 6?',
        ],
        x: [
          'Um serviço acontece a cada 4 dias. Hoje é domingo. Daqui a quantos dias cai de novo no domingo?',
          '28',
          '28 é o primeiro número que se divide por 4 e por 7.',
        ],
        p: [
          'teste',
          'Ande de plantão em plantão',
          {
            l: 'Dias',
            a: 6,
            z: 60,
            d: 6,
            i: 6,
            u: 1,
            f: (x) => 'Daqui a ' + x + ' dias',
            n: (x) =>
              'Cai em: ' +
              ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'][x % 7] +
              '.',
          },
        ],
      },
    },
    {
      i: 354,
      j: 0,
      t: 'calendario',
      kind: 'numeric',
      q: 'Março tem 31 dias. Num ano, 1º de março cai numa quinta-feira. Quantas quintas-feiras tem esse março?',
      o: [],
      hint: 'Escreva as quintas: dia 1, dia 8, dia 15…',
      n: {
        r: 'Quintas-feiras',
        d: [
          'Escreva as quintas: dia 1, dia 8, dia 15…',
          'Depois vêm 22 e 29. O mês chega até o dia 31.',
        ],
        x: [
          'Um mês de 30 dias começa numa terça. Quantas terças ele tem?',
          '1, 8, 15, 22, 29 → 5',
          'Some 7 a cada vez, até passar do fim do mês.',
        ],
        p: [
          'marcar',
          'Marque as quintas-feiras',
          {
            g: ['1', '7', '8', '14', '15', '21', '22', '28', '29', '31'],
            r: (x) => Number(x) % 7 === 1,
          },
        ],
      },
    },
    {
      i: 355,
      j: 0,
      t: 'calendario',
      kind: 'numeric',
      q: 'Uma pessoa trabalha 5 dias e folga 2, sempre assim. Ela começa hoje, no primeiro dia de trabalho. Em 100 dias, quantos dias ela trabalha?',
      o: [],
      hint: 'Um ciclo tem 7 dias. Quantos ciclos inteiros cabem em 100 dias?',
      n: {
        r: 'Dias de trabalho',
        d: [
          'Um ciclo tem 7 dias. Quantos ciclos inteiros cabem em 100 dias?',
          'Cabem 14 ciclos e sobram 2 dias. São 14 × 5 dias de trabalho, e os 2 que sobram?',
        ],
        x: [
          'Quem trabalha 3 dias e folga 1, começando hoje, trabalha quantos em 30 dias?',
          '7 ciclos → 21, mais 2 → 23',
          'Conte os ciclos inteiros. Depois olhe os dias que sobram.',
        ],
        p: [
          'tabela',
          'Ciclos e sobra',
          {
            i: 1,
            c: ['Trecho', 'Conta', 'Trabalho'],
            l: [
              ['14 ciclos', '14 × 5', '70'],
              ['2 dias que sobram', 'são de trabalho', '2'],
              ['100 dias', '70 + 2', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 308,
      j: 0,
      t: 'ciclo',
      kind: 'justification',
      rubric: ['Identifica o bloco de três.', 'Relaciona resto e posição corretamente.'],
      q: 'Repete-se estrela, círculo, quadrado. Qual símbolo ocupa a posição 56? Explique.',
      o: [],
      e: 'Círculo. 56 dividido por 3 deixa resto 2. O 2º símbolo do bloco é o círculo.',
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
      limit: 4000,
    },
    {
      i: 309,
      j: 0,
      t: 'ciclo',
      kind: 'justification',
      rubric: ['Contei os minutos que passaram.', 'Mostrei que são voltas inteiras.'],
      q: 'Uma roda-gigante dá uma volta a cada 8 minutos. No minuto 3, uma cabine está a 20 m do chão. A que altura ela está no minuto 19? Explique.',
      o: [],
      e: 'Do minuto 3 ao 19 passam 16 minutos, que são 2 voltas. A cabine volta ao mesmo lugar: 20 m.',
      hint: 'A altura se repete a cada volta. Quantos minutos passam do 3 ao 19?',
      limit: 4000,
      n: {
        r: 'Altura da cabine',
        d: [
          'A altura se repete a cada volta. Quantos minutos passam do 3 ao 19?',
          'Passam 16 minutos. Quantas voltas de 8 minutos são?',
        ],
        x: [
          'Um farol pisca a cada 5 segundos. Ele piscou no segundo 2. Pisca no segundo 17?',
          '17 − 2 = 15 = 3 × 5 → sim',
          'O que se repete volta ao mesmo ponto depois de ciclos inteiros.',
        ],
        p: [
          'figura',
          'Avance no tempo',
          {
            l: 'Minuto',
            a: 3,
            z: 19,
            i: 3,
            v: (x) => {
              const g = ((x - 3) * Math.PI) / 4 - 0.6
              return (
                qRoda(200, 88, 70, qCores[4]) +
                range(8)
                  .map((k) =>
                    qPonto(
                      200 + 70 * Math.sin((k * Math.PI) / 4 - 0.6),
                      88 - 70 * Math.cos((k * Math.PI) / 4 - 0.6),
                      6,
                      qCores[4],
                    ),
                  )
                  .join('') +
                qPonto(200 + 70 * Math.sin(g), 88 - 70 * Math.cos(g), 11, qCores[2]) +
                line(90, 172, 310, 172, qCores[4], 4)
              )
            },
            n: (x) => 'Passaram ' + (x - 3) + ' minutos desde o minuto 3.',
          },
        ],
        itens: [
          {
            p: 'Quantas voltas inteiras há do minuto 3 ao minuto 19?',
            r: 2,
            v: { 3: 'Faça 19 − 3 e divida por 8.', 16: 'Esses são os minutos. Cada volta leva 8.' },
            g: 'Do 3 ao 19 passam 16 minutos.',
            n: 'Quantas vezes 8 cabe em 16?',
            c: '19 − 3 = 16 minutos, que são 2 voltas.',
          },
          {
            p: 'A que altura, em metros, está a cabine no minuto 19?',
            r: 20,
            v: {
              0: 'No fim da volta ela está onde estava no minuto 3.',
              40: 'A altura não dobra. A cabine volta ao mesmo lugar.',
            },
            g: 'Depois de voltas inteiras, a cabine está no mesmo lugar.',
            n: 'Onde ela estava no minuto 3?',
            c: 'Depois de 2 voltas, ela está de novo a 20 m.',
          },
        ],
      },
    },
    {
      i: 310,
      j: 0,
      t: 'ciclo',
      kind: 'justification',
      rubric: ['Somei um grupo.', 'Contei os grupos inteiros.', 'Juntei os números que sobraram.'],
      q: 'Uma lista repete 1, 3, 2, 1, 3, 2… Quanto dá a soma dos 20 primeiros números? Explique.',
      o: [],
      e: 'Cada grupo soma 6. Em 20 números há 6 grupos, que dão 36, e sobram 1 e 3. A soma é 40.',
      hint: 'A lista se repete de 3 em 3. Quanto soma um grupo?',
      limit: 4000,
      n: {
        r: 'Soma da lista',
        d: [
          'A lista se repete de 3 em 3. Quanto soma um grupo?',
          'Cabem 6 grupos em 18 números. Quais são os dois que sobram?',
        ],
        x: [
          'A lista repete 2, 5, 2, 5… Quanto somam os 9 primeiros?',
          '4 pares de 7 = 28 → 28 + 2 = 30',
          'Some os grupos inteiros. Depois junte os que sobram.',
        ],
        p: [
          'figura',
          'Os 20 primeiros números',
          {
            v: () =>
              range(20)
                .map((k) => {
                  const x = 34 + 37 * (k % 10),
                    y = 60 + 60 * Math.floor(k / 10)
                  return (
                    qCaixa(x - 15, y - 20, 32, 32, qCores[Math.floor(k / 3) % 2 ? 1 : 0], 0.2) +
                    qTexto(x + 1, y + 2, [1, 3, 2][k % 3])
                  )
                })
                .join(''),
            n: 'Cada cor é um grupo de três.',
          },
        ],
        itens: [
          {
            p: 'Quanto soma um grupo 1, 3, 2?',
            r: 6,
            v: { 3: 'Essa é a quantidade de números. Some os valores.' },
            g: 'Some os três números do grupo.',
            n: 'Faça 1 + 3 e depois some 2.',
            c: '1 + 3 + 2 = 6.',
          },
          {
            p: 'Quanto dá a soma dos 20 números?',
            r: 40,
            v: {
              36: 'Essa é a soma de 18 números. Faltam dois.',
              42: 'O 21º número não entra. São só 20.',
              120: 'São 20 números, não 20 grupos.',
            },
            g: 'Conte os grupos inteiros e veja o que sobra.',
            n: '6 grupos dão 36. Os dois últimos números são 1 e 3.',
            c: '6 × 6 = 36 e 36 + 1 + 3 = 40.',
          },
        ],
      },
    },
    {
      i: 311,
      j: 0,
      t: 'ciclo',
      kind: 'justification',
      rubric: ['Achei o primeiro encontro.', 'Contei os encontros até 60 segundos.'],
      q: 'Duas luzes piscam juntas agora. Uma pisca a cada 4 segundos e a outra, a cada 6. Quantas vezes elas piscam juntas no próximo minuto? Explique.',
      o: [],
      e: 'Elas se encontram aos 12, 24, 36, 48 e 60 segundos: 5 vezes.',
      hint: 'Escreva os tempos de cada luz: 4, 8, 12… e 6, 12, 18…',
      limit: 4000,
      n: {
        r: 'Encontros das luzes',
        d: [
          'Escreva os tempos de cada luz: 4, 8, 12… e 6, 12, 18…',
          'Elas se encontram de 12 em 12 segundos. O minuto tem 60.',
        ],
        x: [
          'Um sinal toca a cada 3 minutos e outro a cada 5. Tocam juntos agora. Quantas vezes se encontram em 1 hora?',
          '60 ÷ 15 = 4',
          'Ache o primeiro encontro. Os outros vêm no mesmo passo.',
        ],
        p: [
          'tabela',
          'Os tempos de cada luz',
          {
            s: 1,
            i: 2,
            c: ['Luz', 'Segundos'],
            l: [
              ['de 4 em 4', '4, 8, 12, 16, 20, 24…'],
              ['de 6 em 6', '6, 12, 18, 24, 30…'],
            ],
          },
        ],
        itens: [
          {
            p: 'Daqui a quantos segundos elas piscam juntas pela primeira vez?',
            r: 12,
            v: {
              10: 'Aos 10 segundos nenhuma das duas pisca.',
              24: 'Elas já se encontram antes disso.',
            },
            g: 'Procure o primeiro número que está nas duas listas.',
            n: 'Passe pelos tempos da luz mais lenta. Qual é o primeiro que se divide por 4?',
            c: '12 é o primeiro número das duas listas.',
          },
          {
            p: 'Quantas vezes piscam juntas em 60 segundos, sem contar agora?',
            r: 5,
            v: {
              4: 'O encontro aos 60 segundos também conta.',
              6: 'O encontro de agora não conta.',
            },
            g: 'Conte de 12 em 12 até 60.',
            n: 'Os encontros são 12, 24, 36… Vá até 60.',
            c: '12, 24, 36, 48 e 60: 5 vezes.',
          },
        ],
      },
    },
    {
      i: 320,
      j: 0,
      t: 'regua',
      kind: 'numeric',
      q: 'Uma fita mede 5 metros e outra mede 535 centímetros. Qual é a diferença, em centímetros?',
      o: [],
      hint: 'Use a mesma unidade e observe a diferença entre início e fim.',
    },
    {
      i: 321,
      j: 0,
      t: 'regua',
      kind: 'numeric',
      q: 'Um parafuso deve ter 8 mm de diâmetro, com erro de até 0,05 mm. Qual é o maior diâmetro aceito, em milímetros?',
      o: [],
      hint: 'O diâmetro pode ficar um pouco abaixo ou um pouco acima de 8 mm.',
      n: {
        r: 'Maior diâmetro',
        d: [
          'O diâmetro pode ficar um pouco abaixo ou um pouco acima de 8 mm.',
          'Para o maior, some 0,05 a 8.',
        ],
        x: [
          'Uma peça tem 12 cm, com erro de até 0,2 cm. Qual é a maior medida aceita?',
          '12 + 0,2 = 12,2 cm',
          'O erro vale para os dois lados: de 11,8 até 12,2.',
        ],
        p: [
          'reta',
          'A faixa em volta de 8 mm',
          {
            a: 7.8,
            z: 8.2,
            e: 0.1,
            d: 0.05,
            i: 8,
            u: 1,
            l: 'Diâmetro',
            m: [[8, 'ideal']],
            n: (x) => 'Está a ' + qNum(Math.abs(x - 8)) + ' mm do ideal.',
          },
        ],
      },
    },
    {
      i: 322,
      j: 0,
      t: 'regua',
      kind: 'numeric',
      q: 'Uma piscina tem 12 m³ de água. 1 m³ são 1.000 litros. Uma bomba tira 200 litros por minuto. Em quantos minutos ela esvazia a piscina?',
      o: [],
      hint: 'Passe os 12 m³ para litros.',
      n: {
        r: 'Minutos',
        d: ['Passe os 12 m³ para litros.', 'São 12.000 litros. Quantas vezes 200 cabe em 12.000?'],
        x: [
          'Um tanque de 3 m³ esvazia 50 litros por minuto. Em quantos minutos fica vazio?',
          '3.000 ÷ 50 = 60',
          'Só divida quando as duas medidas estiverem em litros.',
        ],
        p: [
          'grafico',
          'A água que resta',
          {
            x: [0, 80, 10],
            y: [0, 12000, 3000],
            i: 0,
            d: 10,
            r: 60,
            lx: 'Minutos',
            f: [[(x) => Math.max(0, 12000 - 200 * x), 'litros']],
          },
        ],
      },
    },
    {
      i: 323,
      j: 0,
      t: 'regua',
      kind: 'numeric',
      q: 'Um carro anda 90 km em 1 hora. Quantos metros ele anda em 1 segundo?',
      o: [],
      hint: '90 km são 90.000 metros. 1 hora tem 60 × 60 segundos.',
      n: {
        r: 'Metros por segundo',
        d: ['90 km são 90.000 metros. 1 hora tem 60 × 60 segundos.', 'Divida 90.000 por 3.600.'],
        x: [
          'Um trem anda 72 km em 1 hora. Quantos metros anda por segundo?',
          '72.000 ÷ 3.600 = 20',
          'Troque as duas unidades antes de dividir.',
        ],
        p: [
          'tabela',
          'Troque uma unidade por vez',
          {
            i: 1,
            c: ['Tempo', 'Conta', 'Metros'],
            l: [
              ['1 hora', '90 × 1.000', '90.000'],
              ['1 minuto', '90.000 ÷ 60', '1.500'],
              ['1 segundo', '1.500 ÷ 60', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 348,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: 'Uma caixa suporta 5 kg. Já contém 4650 g. Quantos gramas ainda pode receber?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 349,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: 'Um remédio usa 2 gotas para cada quilo da pessoa. Cada mililitro tem 20 gotas. Quantos mililitros toma alguém de 60 kg?',
      o: [],
      hint: 'Quantas gotas são para 60 kg?',
      n: {
        r: 'Mililitros',
        d: ['Quantas gotas são para 60 kg?', 'São 60 × 2 = 120 gotas. Cada 20 gotas formam 1 mL.'],
        x: [
          'São 3 gotas por quilo e 20 gotas por mL. Quantos mL para 40 kg?',
          '120 gotas ÷ 20 = 6 mL',
          'Vá de quilos para gotas e de gotas para mililitros.',
        ],
        p: [
          'tabela',
          'De quilos a mililitros',
          {
            i: 1,
            c: ['Passo', 'Conta', 'Valor'],
            l: [
              ['gotas', '60 × 2', '120'],
              ['mililitros', '120 ÷ 20', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 350,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: 'O kWh é a unidade da conta de luz. Um chuveiro gasta 5,5 kWh em cada hora ligado e fica ligado meia hora por dia. Quantos kWh gasta em 30 dias?',
      o: [],
      hint: 'Quantas horas ele fica ligado em 30 dias?',
      n: {
        r: 'kWh em 30 dias',
        d: [
          'Quantas horas ele fica ligado em 30 dias?',
          'São 30 × 0,5 = 15 horas. Cada hora gasta 5,5 kWh.',
        ],
        x: [
          'Uma TV gasta 0,1 kWh por hora e fica ligada 4 horas por dia. Quanto gasta em 30 dias?',
          '120 × 0,1 = 12 kWh',
          'Ache as horas do mês. Depois multiplique pelo gasto de cada hora.',
        ],
        p: [
          'tabela',
          'Do dia ao mês',
          {
            i: 1,
            c: ['Passo', 'Conta', 'Valor'],
            l: [
              ['horas no mês', '30 × 0,5', '15'],
              ['kWh no mês', '15 × 5,5', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 351,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: 'Uma foto ocupa 3 megabytes. Quantas fotos inteiras cabem em 2 gigabytes? Use 1 gigabyte = 1.000 megabytes.',
      o: [],
      hint: 'Passe os gigabytes para megabytes.',
      n: {
        r: 'Fotos inteiras',
        d: [
          'Passe os gigabytes para megabytes.',
          'São 2.000 megabytes. Quantos grupos inteiros de 3 cabem?',
        ],
        x: [
          'Um vídeo ocupa 70 megabytes. Quantos cabem em 1 gigabyte?',
          '1.000 ÷ 70 = 14,2… → 14',
          'A parte que sobra não dá para um vídeo inteiro.',
        ],
        p: [
          'teste',
          'Teste um número de fotos',
          {
            l: 'Fotos',
            a: 600,
            z: 700,
            g: 10,
            i: 620,
            u: 1,
            f: (x) => x + ' × 3 = ' + qNum(3 * x),
            n: (x) => (3 * x <= 2000 ? 'Cabe em 2.000 megabytes.' : 'Passa de 2.000 megabytes.'),
          },
        ],
      },
    },
    {
      i: 365,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma coleção tem 30 peças. Usa-se metade dela e depois um terço do que restou. Quantas peças sobram?',
      o: [],
      hint: 'Marque qual é o todo antes e depois de cada ação.',
    },
    {
      i: 366,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma lata tem três quartos de litro de tinta. Você usa dois terços dessa tinta. Que fração de litro você usou?',
      o: [],
      hint: 'Pense em 3 pedaços de um quarto de litro. Quanto é dois terços de 3 pedaços?',
      n: {
        r: 'Fração do litro',
        d: [
          'Pense em 3 pedaços de um quarto de litro. Quanto é dois terços de 3 pedaços?',
          'São 2 pedaços de um quarto. Junte os dois.',
        ],
        x: [
          'Metade de quatro quintos de litro é que fração do litro?',
          '4/5 ÷ 2 = 2/5',
          'Dividir 4 pedaços por 2 dá 2 pedaços do mesmo tamanho.',
        ],
        p: [
          'partes',
          'O litro em quatro partes',
          {
            n: 4,
            i: 3,
            fim: () => 2,
            f: (k) =>
              k === 3
                ? 'A lata: 3 partes de um quarto.'
                : k + (k === 1 ? ' parte' : ' partes') + ' de um quarto de litro.',
          },
        ],
        fr: 1,
      },
    },
    {
      i: 367,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma garrafa tem três quartos de litro. Cada dose tem um oitavo de litro. Quantas doses ela rende?',
      o: [],
      hint: 'Quantos oitavos cabem em um quarto?',
      n: {
        r: 'Doses',
        d: [
          'Quantos oitavos cabem em um quarto?',
          'Um quarto são 2 oitavos. A garrafa tem 3 quartos.',
        ],
        x: [
          'Quantos copos de um quinto de litro saem de 2 litros?',
          '2 × 5 = 10',
          'Dividir por um quinto é contar quantos quintos cabem.',
        ],
        p: [
          'partes',
          'O litro em 8 doses',
          {
            n: 8,
            i: 0,
            r: 6,
            f: (k) =>
              k +
              (k === 1 ? ' dose: ' : ' doses: ') +
              (!k
                ? 'nada ainda'
                : k % 2
                  ? k + '/8 de litro'
                  : k === 8
                    ? '1 litro'
                    : k / 2 + '/4 de litro'),
          },
        ],
      },
    },
    {
      i: 368,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Um terço dos inscritos faltou e 48 pessoas foram. Quantas se inscreveram?',
      o: [],
      hint: 'Se um terço faltou, que fração foi?',
      n: {
        r: 'Inscritos',
        d: [
          'Se um terço faltou, que fração foi?',
          'Foram dois terços, que são 48 pessoas. Quanto vale um terço?',
        ],
        x: [
          'Um quarto dos ingressos sobrou e 60 foram vendidos. Quantos eram?',
          '60 ÷ 3 = 20 → 4 × 20 = 80',
          'Ache o valor de uma parte. Depois junte todas.',
        ],
        p: [
          'partes',
          'Os inscritos em três partes',
          {
            n: 3,
            i: 2,
            fim: () => 3,
            f: (k) =>
              k === 2
                ? 'Quem foi: 2 partes, 48 pessoas.'
                : k === 3
                  ? 'Todos os inscritos: ' + qResposta()
                  : k === 1
                    ? 'Uma parte: metade de 48.'
                    : 'Nenhuma parte.',
          },
        ],
      },
    },
    {
      i: 369,
      j: 0,
      t: 'porcentagem',
      kind: 'numeric',
      q: 'Um serviço de R$ 500 sobe 20%. Depois tem 25% de desconto sobre o novo preço. Quantos reais ele custa agora?',
      o: [],
      hint: 'Diga a qual quantidade a porcentagem se refere em cada etapa.',
    },
    {
      i: 370,
      j: 0,
      t: 'porcentagem',
      kind: 'numeric',
      q: 'Uma dívida de R$ 1.000 cresce 10% ao mês, sempre sobre o total. Quantos reais ela tem depois de 3 meses?',
      o: [],
      hint: 'No primeiro mês a dívida vai a R$ 1.100. Os próximos 10% são sobre esse valor.',
      n: {
        r: 'Reais depois de 3 meses',
        d: [
          'No primeiro mês a dívida vai a R$ 1.100. Os próximos 10% são sobre esse valor.',
          'No segundo mês vai a R$ 1.210. Quanto é 10% de 1.210? Some.',
        ],
        x: [
          'Uma dívida de R$ 2.000 cresce 10% ao mês. Quanto é em 2 meses?',
          '2.200 → 2.420',
          'Cada mês multiplica por 1,1. Isso é juro sobre juro.',
        ],
        p: [
          'tabela',
          'Mês a mês',
          {
            i: 1,
            c: ['Mês', 'Juros de 10%', 'Dívida'],
            l: [
              ['1', '100', '1.100'],
              ['2', '110', '1.210'],
              ['3', '121', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 371,
      j: 0,
      t: 'porcentagem',
      kind: 'numeric',
      q: 'Um produto subiu de R$ 80 para R$ 92. De quantos por cento foi o aumento?',
      o: [],
      hint: 'Quantos reais ele subiu?',
      n: {
        r: 'Porcentagem do aumento',
        d: ['Quantos reais ele subiu?', 'Subiu R$ 12. Que parte de R$ 80 é isso? 10% de 80 são 8.'],
        x: [
          'Um preço foi de R$ 50 para R$ 60. De quantos por cento foi o aumento?',
          '10 ÷ 50 = 0,2 → 20%',
          'Compare o aumento com o preço de antes.',
        ],
        p: [
          'teste',
          'Teste uma porcentagem de R$ 80',
          {
            l: 'Aumento',
            a: 5,
            z: 30,
            d: 5,
            i: 5,
            u: 1,
            w: (x) => x + '%',
            f: (x) => '80 + ' + qNum(0.8 * x) + ' = ' + qNum(80 + 0.8 * x),
            n: (x) =>
              80 + 0.8 * x < 92
                ? 'Ainda não chegou a R$ 92.'
                : Math.abs(80 + 0.8 * x - 92) < 1e-9
                  ? 'É o preço novo.'
                  : 'Passou de R$ 92.',
          },
        ],
      },
    },
    {
      i: 372,
      j: 0,
      t: 'porcentagem',
      kind: 'numeric',
      q: 'Um celular custa R$ 1.000 à vista ou 6 vezes de R$ 200. Quantos por cento a mais se paga em 6 vezes?',
      o: [],
      hint: 'Quanto se paga ao todo em 6 vezes?',
      n: {
        r: 'Porcentagem a mais',
        d: [
          'Quanto se paga ao todo em 6 vezes?',
          'São R$ 1.200, ou seja, R$ 200 a mais. Que porcentagem de R$ 1.000 é isso?',
        ],
        x: [
          'Um sofá custa R$ 800 à vista ou 5 vezes de R$ 200. Quantos por cento a mais?',
          '200 ÷ 800 = 0,25 → 25%',
          'A base é o preço à vista.',
        ],
        p: [
          'tabela',
          'Compare os dois jeitos',
          {
            i: 1,
            c: ['Passo', 'Conta', 'Valor'],
            l: [
              ['total em 6 vezes', '6 × 200', '1.200'],
              ['a mais', '1.200 − 1.000', '200'],
              ['de cada 100', '200 ÷ 10', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 373,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Um mapa tem escala 1:5000. Um segmento de 3 cm representa quantos metros?',
      o: [],
      hint: 'Mantenha as grandezas e a unidade identificadas ao comparar a razão.',
    },
    {
      i: 374,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Num mapa de escala 1:20.000, uma trilha mede 7,5 cm. Quantos quilômetros ela tem de verdade?',
      o: [],
      hint: 'Cada centímetro do mapa vale 20.000 cm, que são 200 m.',
      n: {
        r: 'Quilômetros',
        d: [
          'Cada centímetro do mapa vale 20.000 cm, que são 200 m.',
          '7,5 × 200 = 1.500 m. Passe para quilômetros.',
        ],
        x: [
          'Num mapa 1:50.000, um rio mede 6 cm. Quantos quilômetros?',
          '6 × 500 m = 3.000 m = 3 km',
          'Passe o valor de 1 cm para metros antes de multiplicar.',
        ],
        p: [
          'tabela',
          'De centímetros a quilômetros',
          {
            i: 1,
            c: ['No mapa', 'Conta', 'De verdade'],
            l: [
              ['1 cm', '20.000 cm', '200 m'],
              ['7,5 cm', '7,5 × 200', '1.500 m'],
              ['7,5 cm', '1.500 ÷ 1.000', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 375,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Uma maquete usa escala 1:50. A sala de verdade tem 6 m por 4 m. Quantos centímetros quadrados o piso ocupa na maquete?',
      o: [],
      hint: 'Reduza cada lado: 6 m são 600 cm. Quanto é 600 ÷ 50?',
      n: {
        r: 'Área na maquete',
        d: [
          'Reduza cada lado: 6 m são 600 cm. Quanto é 600 ÷ 50?',
          'O piso fica com 12 cm por 8 cm. Qual é a área?',
        ],
        x: [
          'Na escala 1:100, um piso de 5 m por 3 m ocupa quantos cm²?',
          '5 cm × 3 cm = 15 cm²',
          'Passe cada lado para a escala. Só depois faça a área.',
        ],
        p: [
          'tabela',
          'Um lado de cada vez',
          {
            i: 1,
            c: ['Medida', 'Conta', 'Na maquete'],
            l: [
              ['6 m', '600 ÷ 50', '12 cm'],
              ['4 m', '400 ÷ 50', '8 cm'],
              ['área', '12 × 8', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 376,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Numa planta de escala 1:200, um jardim ocupa 12 cm². Quantos metros quadrados ele tem de verdade?',
      o: [],
      hint: '1 cm da planta vale 200 cm, que são 2 m.',
      n: {
        r: 'Metros quadrados',
        d: [
          '1 cm da planta vale 200 cm, que são 2 m.',
          'Um quadrado de 1 cm² vale 2 m por 2 m. Quantos m² são? Multiplique por 12.',
        ],
        x: [
          'Na escala 1:300, um pátio ocupa 5 cm². Quantos m² tem?',
          '3 × 3 = 9 → 5 × 9 = 45',
          'Ache a área de verdade de um quadradinho da planta.',
        ],
        p: [
          'figura',
          'Um quadradinho da planta',
          {
            v: () =>
              qForma('150,40 250,40 250,140 150,140', qCores[0]) +
              line(200, 40, 200, 140, qCores[0], 1.5) +
              line(150, 90, 250, 90, qCores[0], 1.5) +
              qTexto(200, 32, '2 m') +
              qTexto(260, 95, '2 m', 'start') +
              qTexto(200, 165, '1 cm² da planta'),
            p: ['1 cm² da planta vale 2 × 2 = 4 m².', 'São 12 quadradinhos: 12 × 4.'],
          },
        ],
      },
    },
    {
      i: 445,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Dois triângulos têm a mesma forma. Cada lado do maior mede 2 vezes o lado do menor. O menor tem área 15. Qual é a área do maior?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 446,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Dois terrenos têm a mesma forma. A área do maior é 9 vezes a do menor. O contorno do menor mede 40 m. Quantos metros mede o do maior?',
      o: [],
      hint: 'Se cada lado cresce k vezes, a área cresce k × k vezes.',
      n: {
        r: 'Contorno do maior',
        d: [
          'Se cada lado cresce k vezes, a área cresce k × k vezes.',
          'k × k = 9. Quanto vale k? O contorno cresce como os lados.',
        ],
        x: [
          'A área de um piso é 4 vezes a de outro igual na forma. O contorno do menor é 12 m. E o do maior?',
          'k = 2 → 24 m',
          'O contorno cresce k vezes. A área, k × k vezes.',
        ],
        p: [
          'figura',
          'Aumente o lado',
          {
            l: 'Lado',
            a: 1,
            z: 4,
            i: 1,
            fim: () => 3,
            w: (x) => x + (x === 1 ? ' vez' : ' vezes'),
            v: (x) =>
              range(x * x)
                .map((k) =>
                  qCaixa(
                    120 + 40 * (k % x),
                    8 + 40 * Math.floor(k / x),
                    37,
                    37,
                    qCores[k ? 4 : 0],
                    k ? 0.45 : 0.8,
                  ),
                )
                .join(''),
            n: (x) => 'Área: ' + x * x + (x === 1 ? ' vez' : ' vezes') + ' a do menor.',
          },
        ],
      },
    },
    {
      i: 447,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Uma caixa-d’água em miniatura leva 2 litros. A de verdade tem a mesma forma, com todas as medidas 10 vezes maiores. Quantos litros ela leva?',
      o: [],
      hint: 'O volume usa três medidas: comprimento, largura e altura.',
      n: {
        r: 'Litros',
        d: [
          'O volume usa três medidas: comprimento, largura e altura.',
          'Cada uma cresce 10 vezes. O volume cresce 10 × 10 × 10 vezes.',
        ],
        x: [
          'Uma caixa leva 5 litros. Outra tem todas as medidas 2 vezes maiores. Quanto leva?',
          '2 × 2 × 2 = 8 → 40 litros',
          'A área cresce k × k vezes. O volume, k × k × k.',
        ],
        p: [
          'tabela',
          'Aumente uma medida por vez',
          {
            i: 1,
            c: ['Mudou', 'Conta', 'Litros'],
            l: [
              ['comprimento', '2 × 10', '20'],
              ['largura', '20 × 10', '200'],
              ['altura', '200 × 10', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 448,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Uma pizza de 20 cm de diâmetro serve 1 pessoa. Com a mesma grossura, quantas pessoas serve uma de 60 cm?',
      o: [],
      hint: 'O diâmetro cresce quantas vezes?',
      n: {
        r: 'Pessoas',
        d: ['O diâmetro cresce quantas vezes?', 'Cresce 3 vezes. A área cresce 3 × 3 vezes.'],
        x: [
          'Um prato tem o dobro do diâmetro de outro. A área é quantas vezes maior?',
          '2 × 2 = 4',
          'Em figuras de mesma forma, a área cresce pelo quadrado.',
        ],
        p: [
          'figura',
          'Compare as duas',
          {
            v: () =>
              qRoda(80, 95, 28, qCores[3]) +
              qRoda(270, 95, 84, qCores[3]) +
              line(52, 95, 108, 95, qCores[4], 2) +
              line(186, 95, 354, 95, qCores[4], 2) +
              qTexto(80, 150, '20 cm') +
              qTexto(270, 88, '60 cm'),
            p: ['60 ÷ 20 = 3 vezes o diâmetro.', 'Área: 3 × 3 vezes maior.'],
          },
        ],
      },
    },
    {
      i: 377,
      j: 0,
      t: 'perimetro',
      kind: 'numeric',
      q: 'Dois quadrados de lado 5 cm são unidos por um lado inteiro. Qual é o perímetro externo?',
      o: [],
      hint: 'Acompanhe somente o contorno externo; observe bordas compartilhadas.',
    },
    {
      i: 378,
      j: 0,
      t: 'perimetro',
      kind: 'numeric',
      q: 'Um terreno em L cabe num retângulo de 12 m por 9 m, com um canto retangular faltando. Quantos metros de cerca dão a volta nele?',
      o: [],
      hint: 'Empurre os dois lados do canto para fora. O que aparece?',
      n: {
        r: 'Metros de cerca',
        d: [
          'Empurre os dois lados do canto para fora. O que aparece?',
          'Aparece o retângulo inteiro, com o mesmo contorno. Some os quatro lados dele.',
        ],
        x: [
          'Um piso em L cabe num retângulo de 10 m por 7 m. Quanto mede a volta?',
          '10 + 7 + 10 + 7 = 34 m',
          'Os dois lados do canto são iguais aos pedaços que faltam no retângulo.',
        ],
        p: [
          'figura',
          'O terreno e o canto que falta',
          {
            v: (x, k) =>
              qForma('100,20 210,20 210,75 300,75 300,170 100,170', qCores[1]) +
              (k
                ? line(210, 20, 300, 20, qCores[2], 4) + line(300, 20, 300, 75, qCores[2], 4)
                : '') +
              qTexto(200, 188, '12 m') +
              qTexto(90, 100, '9 m', 'end'),
            p: [
              'Os lados do canto têm o tamanho dos traços rosa.',
              'A volta é igual à do retângulo.',
              '12 + 9 + 12 + 9.',
            ],
          },
        ],
      },
    },
    {
      i: 379,
      j: 0,
      t: 'perimetro',
      kind: 'numeric',
      q: 'Uma pista tem dois trechos retos de 100 m e duas pontas em meio círculo, de raio 30 m. Com π = 3,14, quantos metros tem uma volta?',
      o: [],
      hint: 'As duas pontas juntas formam um círculo inteiro. O contorno dele é 2 × π × raio.',
      n: {
        r: 'Metros em uma volta',
        d: [
          'As duas pontas juntas formam um círculo inteiro. O contorno dele é 2 × π × raio.',
          '2 × 3,14 × 30 = 188,4 m. Junte os dois trechos retos.',
        ],
        x: [
          'Uma pista tem duas retas de 50 m e pontas em meio círculo de raio 10 m. Quanto mede a volta?',
          '100 + 62,8 = 162,8 m',
          'Dois meios círculos formam um inteiro.',
        ],
        p: [
          'figura',
          'A pista vista de cima',
          {
            v: () =>
              line(120, 40, 280, 40, qCores[0], 6) +
              line(120, 150, 280, 150, qCores[0], 6) +
              '<path d="M120 40 A55 55 0 0 0 120 150 M280 40 A55 55 0 0 1 280 150" fill="none" stroke="' +
              qCores[2] +
              '" stroke-width="6"/>' +
              line(280, 95, 335, 95, qCores[4], 2) +
              qTexto(200, 30, '100 m') +
              qTexto(200, 174, '100 m') +
              qTexto(306, 88, '30 m'),
            p: ['Pontas: 2 × 3,14 × 30 = 188,4 m.', 'Trechos retos: 2 × 100 = 200 m.'],
          },
        ],
      },
    },
    {
      i: 380,
      j: 0,
      t: 'perimetro',
      kind: 'numeric',
      q: 'Você tem 40 m de cerca para fechar um canteiro retangular. Um lado mede 14 m. Qual é a área do canteiro, em metros quadrados?',
      o: [],
      hint: 'Dois lados medem 14 m. Quanto de cerca sobra para os outros dois?',
      n: {
        r: 'Área em m²',
        d: [
          'Dois lados medem 14 m. Quanto de cerca sobra para os outros dois?',
          'Sobram 40 − 28 = 12 m. Cada um dos outros lados mede 6 m. Faça a área.',
        ],
        x: [
          'São 30 m de cerca e um lado mede 10 m. Qual é a área?',
          '30 − 20 = 10 → lado 5 → 10 × 5 = 50',
          'O contorno dá o lado que falta. O lado dá a área.',
        ],
        p: [
          'figura',
          'O canteiro',
          {
            v: () =>
              qForma('90,45 310,45 310,140 90,140', qCores[1]) +
              qTexto(200, 36, '14 m') +
              qTexto(200, 162, '14 m') +
              qTexto(320, 97, '?', 'start') +
              qTexto(80, 97, '?', 'end'),
            p: [
              'Dois lados de 14 m: 28 m.',
              'Sobram 40 − 28 = 12 m.',
              'Cada lado menor: 12 ÷ 2 = 6 m.',
            ],
          },
        ],
      },
    },
    {
      i: 357,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'De um retângulo de 8 por 8 foi recortado um pedaço de 3 por 2. Que área sobrou?',
      o: [],
      hint: 'Marque a superfície contada e explique a unidade quadrada.',
    },
    {
      i: 358,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um telhado tem forma de trapézio. Os lados paralelos medem 10 m e 6 m, e a altura é 4 m. Qual é a área, em metros quadrados?',
      o: [],
      hint: 'Junte dois trapézios iguais, um de cabeça para baixo. Que figura aparece?',
      n: {
        r: 'Área em m²',
        d: [
          'Junte dois trapézios iguais, um de cabeça para baixo. Que figura aparece?',
          'Aparece uma figura de base 10 + 6 e altura 4. O trapézio é metade dela.',
        ],
        x: [
          'Um trapézio tem lados paralelos de 8 e 4 e altura 5. Qual é a área?',
          '(8 + 4) × 5 ÷ 2 = 30',
          'Some os lados paralelos, multiplique pela altura e divida por 2.',
        ],
        p: [
          'figura',
          'Dois telhados iguais',
          {
            v: (x, k) =>
              qForma('30,140 90,60 210,60 230,140', qCores[0]) +
              (k ? qForma('230,140 210,60 410,60 350,140', qCores[1]).replace('410', '380') : '') +
              qTexto(130, 160, '10 m') +
              qTexto(150, 52, '6 m') +
              line(100, 62, 100, 138, qCores[4], 2) +
              qTexto(108, 105, '4 m', 'start'),
            p: [
              'Dois juntos têm base 10 + 6 = 16 m.',
              'Área dos dois: 16 × 4 = 64 m².',
              'Um telhado é a metade.',
            ],
          },
        ],
      },
    },
    {
      i: 359,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um piso de 6 m por 4 m recebe placas de 60 cm por 40 cm. Você compra 10% a mais por causa das perdas. Quantas placas compra?',
      o: [],
      hint: 'Quantas placas cabem no comprimento? São 600 ÷ 60. E na largura, 400 ÷ 40?',
      n: {
        r: 'Placas para comprar',
        d: [
          'Quantas placas cabem no comprimento? São 600 ÷ 60. E na largura, 400 ÷ 40?',
          'Cabem 10 × 10 = 100 placas. Some 10%.',
        ],
        x: [
          'Um piso leva 80 placas. Com 10% a mais, quantas comprar?',
          '80 + 8 = 88',
          'Ache as placas que cobrem o piso. Depois some as perdas.',
        ],
        p: [
          'tabela',
          'Do piso à compra',
          {
            i: 1,
            c: ['Passo', 'Conta', 'Placas'],
            l: [
              ['no comprimento', '600 ÷ 60', '10'],
              ['na largura', '400 ÷ 40', '10'],
              ['no piso', '10 × 10', '100'],
              ['com mais 10%', '100 + 10', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 360,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um triângulo tem cantos nos pontos (0, 0), (6, 0) e (2, 5). Qual é a área dele?',
      o: [],
      hint: 'A base está no eixo, de 0 a 6. A altura é a distância do ponto (2, 5) até ela.',
      n: {
        r: 'Área',
        d: [
          'A base está no eixo, de 0 a 6. A altura é a distância do ponto (2, 5) até ela.',
          'A base mede 6 e a altura, 5. A área é metade de 6 × 5.',
        ],
        x: [
          'Um triângulo tem cantos em (0, 0), (8, 0) e (3, 4). Qual é a área?',
          '8 × 4 ÷ 2 = 16',
          'O lugar do terceiro ponto não importa. Só a altura dele.',
        ],
        p: [
          'grafico',
          'O triângulo no plano',
          {
            x: [0, 7, 1],
            y: [0, 6, 1],
            p: [
              [0, 0],
              [6, 0],
              [2, 5],
            ],
            f: [[(x) => (x <= 2 ? 2.5 * x : x <= 6 ? (5 * (6 - x)) / 4 : NaN)]],
            n: 'A base fica no eixo de baixo.',
          },
        ],
      },
    },
    {
      i: 356,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: 'Você tem 36 m de cerca para três lados de um canteiro retangular. O quarto lado é um muro. Qual é a maior área possível, em metros quadrados?',
      o: [],
      hint: 'Chame de x cada lado que encosta no muro. O lado da frente fica com 36 − 2x.',
      n: {
        r: 'Maior área em m²',
        d: [
          'Chame de x cada lado que encosta no muro. O lado da frente fica com 36 − 2x.',
          'Com x = 5, a área é 5 × 26 = 130. Teste valores maiores de x.',
        ],
        x: [
          'São 24 m de cerca para três lados, com um muro. Qual é a maior área?',
          'x = 6 → 6 × 12 = 72',
          'A área sobe, chega a um ponto mais alto e desce.',
        ],
        p: [
          'grafico',
          'A área conforme o lado x',
          {
            x: [0, 18, 2],
            y: [0, 200, 50],
            i: 2,
            d: 1,
            fim: () => 9,
            lx: 'x',
            f: [[(x) => x * (36 - 2 * x), 'área']],
          },
        ],
      },
    },
    {
      i: 340,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'As medidas são 12, 5 e 7. Qual é a mediana, isto é, a do meio quando elas estão em ordem?',
      o: [],
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
    },
    {
      i: 341,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'Cinco pessoas ganham 1, 2, 3, 4 e 25 mil reais. A média é quantos mil reais maior que a mediana?',
      o: [],
      hint: 'Mediana é o valor do meio, em ordem. Média é a soma dividida por 5.',
      n: {
        r: 'Diferença em mil reais',
        d: [
          'Mediana é o valor do meio, em ordem. Média é a soma dividida por 5.',
          'A soma é 35 e a média, 7. Qual é o valor do meio?',
        ],
        x: [
          'Os valores são 1, 1, 2, 2 e 14. A média passa da mediana em quanto?',
          'média 4, mediana 2 → 2',
          'Um valor muito grande puxa a média. A mediana quase não muda.',
        ],
        p: [
          'colunas',
          'Os cinco salários',
          {
            v: [1, 2, 3, 4, 25],
            l: ['A', 'B', 'C', 'D', 'E'],
            n: 'O salário E é bem maior que os outros.',
          },
        ],
      },
    },
    {
      i: 342,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'A prova tem peso 3 e o trabalho, peso 2. Você tirou 6 na prova e 8,5 no trabalho. Qual é a sua média?',
      o: [],
      hint: 'Conte a prova 3 vezes e o trabalho 2 vezes. São 5 notas.',
      n: {
        r: 'Média',
        d: [
          'Conte a prova 3 vezes e o trabalho 2 vezes. São 5 notas.',
          '3 × 6 + 2 × 8,5 = 35. Divida por 5.',
        ],
        x: [
          'Uma nota 5 tem peso 1 e uma nota 9 tem peso 3. Qual é a média?',
          '(5 + 27) ÷ 4 = 8',
          'O peso diz quantas vezes a nota entra na conta.',
        ],
        p: [
          'tabela',
          'Cada nota com o seu peso',
          {
            i: 1,
            c: ['Nota', 'Conta', 'Valor'],
            l: [
              ['prova', '3 × 6', '18'],
              ['trabalho', '2 × 8,5', '17'],
              ['soma', '18 + 17', '35'],
              ['média', '35 ÷ 5', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 343,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'Um gráfico mostra 95 vendas na loja A e 100 na loja B. O eixo começa em 90, e a barra de B fica com o dobro da altura de A. Quantas vendas B tem a mais?',
      o: [],
      hint: 'Olhe os números, não o tamanho das barras.',
      n: {
        r: 'Vendas a mais',
        d: [
          'Olhe os números, não o tamanho das barras.',
          'A vendeu 95 e B vendeu 100. Qual é a diferença?',
        ],
        x: [
          'Um eixo começa em 40. A barra C vai a 44 e a D, a 48. Quanto D tem a mais?',
          '48 − 44 = 4',
          'Quando o eixo não começa no zero, uma diferença pequena parece grande.',
        ],
        p: [
          'figura',
          'Mude onde o eixo começa',
          {
            l: 'Eixo começa em',
            a: 0,
            z: 90,
            d: 45,
            i: 90,
            r: 0,
            v: (x) => {
              const h = (v) => (120 * (v - x)) / (100 - x)
              return (
                line(80, 150, 330, 150, qCores[4], 3) +
                qCaixa(120, 150 - h(95), 60, h(95), qCores[0], 0.85) +
                qCaixa(230, 150 - h(100), 60, h(100), qCores[1], 0.85) +
                qTexto(150, 143 - h(95), '95') +
                qTexto(260, 143 - h(100), '100') +
                qTexto(150, 172, 'A') +
                qTexto(260, 172, 'B') +
                qTexto(72, 155, x, 'end')
              )
            },
            n: 'As vendas são as mesmas. Só o desenho muda.',
          },
        ],
      },
    },
    {
      i: 381,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: '12 pessoas usam A, 12 usam B e 3 usam os dois. Quantas pessoas usam pelo menos um?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 382,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'De 50 pessoas, 28 leem notícias, 25 ouvem podcast e 10 não fazem nem um nem outro. Quantas fazem os dois?',
      o: [],
      hint: 'Quantas fazem pelo menos uma das duas coisas?',
      n: {
        r: 'Pessoas que fazem os dois',
        d: [
          'Quantas fazem pelo menos uma das duas coisas?',
          'São 50 − 10 = 40. Mas 28 + 25 = 53. Por que passou?',
        ],
        x: [
          'De 30 pessoas, 18 usam ônibus, 12 usam trem e 5 não usam nenhum. Quantas usam os dois?',
          '18 + 12 − 25 = 5',
          'O que passa do total é quem foi contado duas vezes.',
        ],
        p: [
          'figura',
          'Dois grupos que se encontram',
          {
            l: 'No meio',
            a: 0,
            z: 25,
            i: 5,
            u: 1,
            v: (x) =>
              qRoda(160, 92, 66, qCores[0]) +
              qRoda(240, 92, 66, qCores[1]) +
              qTexto(128, 97, 28 - x) +
              qTexto(200, 97, x) +
              qTexto(272, 97, 25 - x) +
              qTexto(85, 30, 'Notícias') +
              qTexto(318, 30, 'Podcast'),
            n: (x) => 'Pelo menos um: ' + (53 - x) + '. Precisa ser 40.',
          },
        ],
      },
    },
    {
      i: 383,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'De 60 pessoas numa pesquisa, 36 são adultas e as outras são jovens. Das 30 que gostaram do filme, 20 são adultas. Quantos jovens não gostaram?',
      o: [],
      hint: 'Quantos jovens há? E quantos deles gostaram?',
      n: {
        r: 'Jovens que não gostaram',
        d: [
          'Quantos jovens há? E quantos deles gostaram?',
          'São 24 jovens. Gostaram 30 − 20 = 10 deles.',
        ],
        x: [
          'De 40 pessoas, 25 são adultas. Gostaram 18, das quais 11 adultas. Quantos jovens não gostaram?',
          'jovens: 15 → gostaram 7 → 8 não',
          'Preencha a tabela com o que o texto dá. O resto sai por subtração.',
        ],
        p: [
          'tabela',
          'Complete a tabela',
          {
            s: 1,
            i: 3,
            c: ['', 'Gostou', 'Não gostou', 'Total'],
            l: [
              ['Adultos', '20', '·', '36'],
              ['Jovens', '·', '?', '·'],
              ['Total', '30', '·', '60'],
            ],
            n: 'Complete primeiro o que sai por subtração.',
          },
        ],
      },
    },
    {
      i: 384,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Uma escola tem 800 estudantes. Num grupo sorteado de 50, 12 vão a pé. Por esse grupo, quantos da escola devem ir a pé?',
      o: [],
      hint: 'Quantos grupos de 50 há em 800?',
      n: {
        r: 'Estudantes a pé',
        d: [
          'Quantos grupos de 50 há em 800?',
          'São 16 grupos. Cada um tem perto de 12 pessoas que vão a pé.',
        ],
        x: [
          'Num sorteio de 40 pessoas entre 600, 10 usam óculos. Quantas devem usar no total?',
          '15 grupos × 10 = 150',
          'O grupo sorteado serve de amostra: a parte dele vale para o total.',
        ],
        p: [
          'tabela',
          'Da amostra para a escola',
          {
            i: 1,
            c: ['Grupo', 'Conta', 'A pé'],
            l: [
              ['50', 'sorteio', '12'],
              ['100', '2 × 12', '24'],
              ['800', '8 × 24', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 324,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Cada camiseta tem um tecido e uma cor. Há 5 tecidos e 6 cores, e só uma combinação está em falta. Quantas camisetas diferentes dá para fazer?',
      o: [],
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
    },
    {
      i: 325,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Quantos números pares de três algarismos diferentes se formam com 1, 2, 3, 4 e 5?',
      o: [],
      hint: 'Comece pelo último algarismo. Quais deixam o número par?',
      n: {
        r: 'Números pares',
        d: [
          'Comece pelo último algarismo. Quais deixam o número par?',
          'São 2 finais: 2 ou 4. Sobram 4 algarismos para uma casa e 3 para a outra.',
        ],
        x: [
          'Quantos ímpares de dois algarismos diferentes se formam com 1, 2, 3 e 4?',
          '2 finais × 3 = 6',
          'Comece pela casa que tem a condição.',
        ],
        p: [
          'tabela',
          'Uma casa de cada vez',
          {
            i: 1,
            c: ['Casa', 'Escolhas', 'Até aqui'],
            l: [
              ['unidades', '2 ou 4', '2'],
              ['centenas', '4 que sobraram', '8'],
              ['dezenas', '3 que sobraram', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 326,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'De quantos jeitos quatro pessoas sentam numa fila de quatro cadeiras, se duas delas querem ficar lado a lado?',
      o: [],
      hint: 'Junte as duas num bloco só. Quantas coisas há para pôr em fila?',
      n: {
        r: 'Jeitos',
        d: [
          'Junte as duas num bloco só. Quantas coisas há para pôr em fila?',
          'São 3: o bloco e mais duas pessoas. Dá 6 filas. E dentro do bloco?',
        ],
        x: [
          'Três pessoas numa fila, com duas delas lado a lado. Quantos jeitos?',
          '2 filas × 2 trocas = 4',
          'O bloco conta como uma peça. Depois ele vira por dentro.',
        ],
        p: [
          'tabela',
          'O par como um bloco',
          {
            i: 1,
            c: ['Passo', 'Conta', 'Jeitos'],
            l: [
              ['3 peças em fila', '3 × 2 × 1', '6'],
              ['o par troca', '2', '2'],
              ['ao todo', '6 × 2', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 327,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Quantas ordens diferentes têm as letras da palavra BANANA?',
      o: [],
      hint: 'Com seis letras diferentes seriam 720 ordens. Mas há letras iguais.',
      n: {
        r: 'Ordens diferentes',
        d: [
          'Com seis letras diferentes seriam 720 ordens. Mas há letras iguais.',
          'Os três A trocam entre si de 6 jeitos e os dois N, de 2. Divida 720 por 6 e por 2.',
        ],
        x: [
          'Quantas ordens têm as letras de OVO?',
          '6 ÷ 2 = 3',
          'Trocar duas letras iguais não muda a palavra. Por isso se divide.',
        ],
        p: [
          'tabela',
          'Desconte as repetições',
          {
            i: 1,
            c: ['Passo', 'Conta', 'Ordens'],
            l: [
              ['6 letras', '6 × 5 × 4 × 3 × 2 × 1', '720'],
              ['três A iguais', '720 ÷ 6', '120'],
              ['dois N iguais', '120 ÷ 2', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 457,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Distribua 5 objetos iguais entre as caixas A, B e C. Pode haver caixa vazia. De quantos jeitos dá para fazer?',
      o: [],
      hint: 'Confira ordem, repetição e restrições antes de escolher uma contagem.',
    },
    {
      i: 458,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'De 7 pessoas, quantos grupos de 3 dá para formar?',
      o: [],
      hint: 'Escolhendo em ordem, são 7 × 6 × 5 = 210.',
      n: {
        r: 'Grupos de 3',
        d: [
          'Escolhendo em ordem, são 7 × 6 × 5 = 210.',
          'O mesmo trio aparece em 6 ordens. Divida 210 por 6.',
        ],
        x: [
          'De 6 pessoas, quantos grupos de 3 dá para formar?',
          '6 × 5 × 4 = 120 → 120 ÷ 6 = 20',
          'Conte com ordem. Depois divida pelas ordens de cada grupo.',
        ],
        p: [
          'tabela',
          'Com ordem e sem ordem',
          {
            i: 1,
            c: ['Passo', 'Conta', 'Quantos'],
            l: [
              ['com ordem', '7 × 6 × 5', '210'],
              ['ordens de um trio', '3 × 2 × 1', '6'],
              ['grupos', '210 ÷ 6', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 459,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Há 4 pessoas no atendimento e 3 na entrega. Uma equipe tem 2 do atendimento e 1 da entrega. Quantas equipes são possíveis?',
      o: [],
      hint: 'Quantas duplas dá para formar com as 4 do atendimento?',
      n: {
        r: 'Equipes',
        d: [
          'Quantas duplas dá para formar com as 4 do atendimento?',
          'São 6 duplas. Cada uma combina com 3 pessoas da entrega.',
        ],
        x: [
          'De 5 pessoas da sala A e 2 da B, saem 2 da A e 1 da B. Quantas equipes?',
          '10 × 2 = 20',
          'Resolva cada setor. Depois multiplique.',
        ],
        p: [
          'tabela',
          'Um setor de cada vez',
          {
            i: 1,
            c: ['Setor', 'Conta', 'Escolhas'],
            l: [
              ['atendimento', '4 × 3 ÷ 2', '6'],
              ['entrega', '1 entre 3', '3'],
              ['equipe', '6 × 3', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 460,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Numa reunião de 8 pessoas, todas se cumprimentam uma vez. Só Helena e Júlio não se cumprimentam, porque já se viram. Quantos cumprimentos houve?',
      o: [],
      hint: 'Se todas se cumprimentassem, seriam 8 × 7 ÷ 2.',
      n: {
        r: 'Cumprimentos',
        d: [
          'Se todas se cumprimentassem, seriam 8 × 7 ÷ 2.',
          'Seriam 28. Quantos deixaram de acontecer?',
        ],
        x: [
          'Com 6 pessoas, só uma dupla não se cumprimenta. Quantos cumprimentos há?',
          '15 − 1 = 14',
          'Conte todos os pares. Depois tire a exceção.',
        ],
        p: [
          'figura',
          'Todos os pares',
          {
            v: () => {
              const p = range(8).map((k) => [
                200 + 82 * Math.sin((k * Math.PI) / 4 + 0.39),
                95 - 82 * Math.cos((k * Math.PI) / 4 + 0.39),
              ])
              return (
                p
                  .flatMap((a, i) =>
                    p
                      .slice(i + 1)
                      .map((b, j) =>
                        line(
                          a[0],
                          a[1],
                          b[0],
                          b[1],
                          i === 0 && j === 0 ? qCores[2] : qCores[4],
                          i === 0 && j === 0 ? 4 : 1.2,
                        ),
                      ),
                  )
                  .join('') + p.map(([x, y]) => qPonto(x, y, 7, qCores[0])).join('')
              )
            },
            n: 'Em rosa, o par que não se cumprimenta.',
            p: ['Todos os pares: 8 × 7 ÷ 2 = 28.'],
          },
        ],
      },
    },
    {
      i: 361,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Um armário tem 5 gavetas. Quantas pastas é preciso guardar, no mínimo, para ter certeza de que alguma gaveta fica com quatro ou mais?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 362,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Uma caixa tem 10 cartões azuis, 8 verdes e 6 rosas. Sem olhar, quantos é preciso tirar, no mínimo, para ter certeza de 3 da mesma cor?',
      o: [],
      hint: 'Pense no pior caso: quantos cartões saem sem formar três iguais?',
      n: {
        r: 'Cartões',
        d: [
          'Pense no pior caso: quantos cartões saem sem formar três iguais?',
          'Podem sair 2 de cada cor, que são 6. O que acontece no próximo?',
        ],
        x: [
          'Há bolas de 4 cores. Quantas tirar para ter certeza de 2 iguais?',
          '4 + 1 = 5',
          'No pior caso sai uma de cada cor. A seguinte repete.',
        ],
        p: [
          'tabela',
          'O pior caso',
          {
            i: 1,
            c: ['Cartões', 'No pior caso', 'Três iguais?'],
            l: [
              ['3', '1 de cada cor', 'não'],
              ['6', '2 de cada cor', 'não'],
              ['mais um', 'repete uma cor', 'sim'],
            ],
          },
        ],
      },
    },
    {
      i: 363,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Uma caixa tem 10 cartões azuis, 8 verdes e 6 rosas. Sem olhar, quantos é preciso tirar, no mínimo, para ter certeza de um verde?',
      o: [],
      hint: 'No pior caso, o verde demora o máximo a sair. O que sai antes?',
      n: {
        r: 'Cartões',
        d: [
          'No pior caso, o verde demora o máximo a sair. O que sai antes?',
          'Saem os 10 azuis e os 6 rosas. E o próximo?',
        ],
        x: [
          'Há 5 balas de uva e 7 de limão. Quantas tirar para ter certeza de uma de uva?',
          '7 + 1 = 8',
          'Conte tudo o que não serve e some 1.',
        ],
        p: [
          'pontos',
          'O que pode sair antes do verde',
          {
            g: [
              [10, 'azuis'],
              [8, 'verdes'],
              [6, 'rosas'],
            ],
            c: 12,
            q: [['Sem os verdes', [0, 2]]],
          },
        ],
      },
    },
    {
      i: 364,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Quatro bairros vão ser ligados por cabos. As ligações possíveis custam: A–B 5, A–C 4, B–C 3, B–D 6 e C–D 2. Qual é o menor custo para ligar todos?',
      o: [],
      hint: 'Comece pelas ligações mais baratas. Não feche voltas.',
      n: {
        r: 'Menor custo',
        d: [
          'Comece pelas ligações mais baratas. Não feche voltas.',
          'C–D custa 2 e B–C custa 3. Falta ligar o A. Qual é o jeito mais barato?',
        ],
        x: [
          'Três pontos: X–Y 4, Y–Z 7, X–Z 5. Qual é o menor custo para ligar todos?',
          '4 + 5 = 9',
          'Para ligar 3 pontos bastam 2 cabos. Escolha os mais baratos.',
        ],
        p: [
          'figura',
          'Os bairros e os cabos',
          {
            v: () =>
              line(70, 95, 200, 25, qCores[4], 3) +
              line(70, 95, 200, 165, qCores[4], 3) +
              line(200, 25, 200, 165, qCores[4], 3) +
              line(200, 25, 330, 95, qCores[4], 3) +
              line(200, 165, 330, 95, qCores[4], 3) +
              [
                [70, 95, 'A', -20],
                [200, 25, 'B', 20],
                [200, 165, 'C', 20],
                [330, 95, 'D', 20],
              ]
                .map(([x, y, t, d]) => qPonto(x, y, 9, qCores[0]) + qTexto(x + d, y + 5, t))
                .join('') +
              qTexto(122, 52, '5') +
              qTexto(122, 148, '4') +
              qTexto(188, 100, '3') +
              qTexto(278, 52, '6') +
              qTexto(278, 148, '2'),
            p: ['C–D custa 2.', 'B–C custa 3.', 'Falta o A: por C custa 4.'],
          },
        ],
      },
    },
    {
      i: 483,
      j: 0,
      t: 'repeticao-combinatoria',
      kind: 'numeric',
      q: 'Seis plantões iguais vão ser repartidos entre três pessoas. Cada uma faz pelo menos 1. De quantos jeitos dá para repartir?',
      o: [],
      hint: 'Dê 1 plantão a cada pessoa. Quantos sobram para repartir livremente?',
      n: {
        r: 'Jeitos',
        d: [
          'Dê 1 plantão a cada pessoa. Quantos sobram para repartir livremente?',
          'Sobram 3. A primeira pode levar 0, 1, 2 ou 3 deles. Conte os jeitos de cada caso.',
        ],
        x: [
          'Cinco tarefas para três pessoas, pelo menos 1 para cada. Quantos jeitos?',
          'sobram 2 → 3 + 2 + 1 = 6',
          'Primeiro cumpra o mínimo. Depois reparta o resto.',
        ],
        p: [
          'tabela',
          'Os plantões da primeira pessoa',
          {
            i: 1,
            c: ['A 1ª faz', 'As outras duas', 'Jeitos'],
            l: [
              ['4', '1 e 1', '1'],
              ['3', 'somam 3', '2'],
              ['2', 'somam 4', '3'],
              ['1', 'somam 5', '4'],
              ['todos', '1 + 2 + 3 + 4', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 484,
      j: 0,
      t: 'repeticao-combinatoria',
      kind: 'numeric',
      q: 'De quantos jeitos dá para pagar R$ 20 só com notas de R$ 2, R$ 5 e R$ 10?',
      o: [],
      hint: 'Separe pelo número de notas de R$ 10: duas, uma ou nenhuma.',
      n: {
        r: 'Jeitos',
        d: [
          'Separe pelo número de notas de R$ 10: duas, uma ou nenhuma.',
          'Com duas há 1 jeito. Com uma, faltam R$ 10 em notas de 2 e de 5. Com nenhuma, faltam R$ 20.',
        ],
        x: [
          'De quantos jeitos dá para pagar R$ 10 com notas de R$ 2 e R$ 5?',
          '5 de R$ 2 ou 2 de R$ 5 → 2 jeitos',
          'Fixe a nota maior. Depois veja como completar.',
        ],
        p: [
          'tabela',
          'Pelas notas de R$ 10',
          {
            i: 1,
            c: ['Notas de 10', 'Falta', 'Notas de 5', 'Jeitos'],
            l: [
              ['2', '0', '0', '1'],
              ['1', '10', '0 ou 2', '2'],
              ['0', '20', '0, 2 ou 4', '3'],
              ['todas', '', '1 + 2 + 3', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 485,
      j: 0,
      t: 'repeticao-combinatoria',
      kind: 'numeric',
      q: 'Um caminhão leva até 12 toneladas. Há cargas de 7, 6, 4 e 3 toneladas, que não se dividem. Qual é a maior carga possível numa viagem, em toneladas?',
      o: [],
      hint: 'Some duas cargas de cada vez. Quais ficam até 12?',
      n: {
        r: 'Maior carga',
        d: [
          'Some duas cargas de cada vez. Quais ficam até 12?',
          '7 + 4, 7 + 3, 6 + 4, 6 + 3… Qual chega mais perto de 12?',
        ],
        x: [
          'O limite é 10 e há cargas de 6, 5 e 3. Qual é a maior possível?',
          '6 + 3 = 9',
          'Pegar a maior primeiro nem sempre é o melhor. Compare as somas.',
        ],
        p: [
          'marcar',
          'Marque os grupos que cabem',
          {
            g: ['7 + 6', '7 + 4', '7 + 3', '6 + 4', '6 + 3', '6 + 4 + 3'],
            r: (x) => x.split(' + ').reduce((a, b) => a + Number(b), 0) <= 12,
            t: 'Cabem',
          },
        ],
      },
    },
    {
      i: 486,
      j: 0,
      t: 'repeticao-combinatoria',
      kind: 'numeric',
      q: 'Quatro tarefas duram 6, 5, 4 e 3 horas. Duas máquinas trabalham ao mesmo tempo, e cada tarefa vai inteira para uma delas. Em quantas horas tudo fica pronto, no mínimo?',
      o: [],
      hint: 'O trabalho todo soma 18 horas. O ideal é dividir por igual.',
      n: {
        r: 'Horas',
        d: [
          'O trabalho todo soma 18 horas. O ideal é dividir por igual.',
          'Cada máquina ficaria com 9 horas. Que tarefas somam 9?',
        ],
        x: [
          'Tarefas de 5, 4, 2 e 1 horas em duas máquinas. Qual é o menor tempo?',
          '5 + 1 = 6 e 4 + 2 = 6 → 6 horas',
          'Termina quando a máquina mais carregada termina.',
        ],
        p: [
          'figura',
          'Mude a divisão',
          {
            l: 'Divisão',
            a: 1,
            z: 4,
            i: 1,
            r: 4,
            w: (x) => x + 'ª',
            v: (x) => {
              const d = [
                [
                  [6, 5],
                  [4, 3],
                ],
                [
                  [6, 4],
                  [5, 3],
                ],
                [[6, 5, 3], [4]],
                [
                  [6, 3],
                  [5, 4],
                ],
              ][x - 1]
              return d
                .map((m, j) => {
                  let a = 90
                  return (
                    qTexto(80, 65 + 60 * j, 'Máquina ' + (j + 1), 'end') +
                    m
                      .map((h, k) => {
                        const r =
                          qCaixa(a, 42 + 60 * j, 20 * h - 3, 36, qCores[k], 0.75) +
                          qTexto(a + 10 * h - 2, 65 + 60 * j, h)
                        a += 20 * h
                        return r
                      })
                      .join('')
                  )
                })
                .join('')
            },
            n: (x) => 'Fica pronto em ' + [11, 10, 14, 9][x - 1] + ' horas.',
          },
        ],
      },
    },
    {
      i: 427,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Um sorteio tem 5 cupons com prêmio e 6 sem prêmio. Saem dois cupons, sem devolver o primeiro. Qual é a chance de os dois terem prêmio?',
      o: [],
      hint: 'Defina os resultados possíveis e confira se têm a mesma chance.',
    },
    {
      i: 428,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Uma moeda comum é lançada duas vezes. Qual é a chance de sair cara pelo menos uma vez?',
      o: [],
      hint: 'Escreva os quatro resultados de dois lançamentos.',
      n: {
        r: 'Chance',
        d: [
          'Escreva os quatro resultados de dois lançamentos.',
          'São: cara e cara, cara e coroa, coroa e cara, coroa e coroa. Em quantos aparece alguma cara?',
        ],
        x: [
          'Uma moeda é lançada duas vezes. Qual é a chance de sair duas coroas?',
          '1 em 4 → 1/4',
          'Escreva todos os resultados antes de contar.',
        ],
        p: [
          'marcar',
          'Marque os que têm alguma cara',
          {
            g: ['cara e cara', 'cara e coroa', 'coroa e cara', 'coroa e coroa'],
            r: (x) => x.includes('cara'),
            de: 1,
          },
        ],
        fr: 1,
      },
    },
    {
      i: 429,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Uma rifa vende 100 números de R$ 5 cada e sorteia um prêmio de R$ 300. Em média, quantos reais perde quem compra um número?',
      o: [],
      hint: 'Quanto a rifa arrecada com os 100 números?',
      n: {
        r: 'Reais em média',
        d: [
          'Quanto a rifa arrecada com os 100 números?',
          'Arrecada R$ 500 e paga R$ 300. Os R$ 200 que faltam se dividem pelos 100 números.',
        ],
        x: [
          'São 50 números de R$ 4 e um prêmio de R$ 150. Em média, quanto se perde por número?',
          '200 − 150 = 50 → 50 ÷ 50 = R$ 1',
          'A média junta todos os que compraram, com e sem prêmio.',
        ],
        p: [
          'tabela',
          'A rifa inteira',
          {
            i: 1,
            c: ['Passo', 'Conta', 'Reais'],
            l: [
              ['arrecada', '100 × 5', '500'],
              ['paga', 'prêmio', '300'],
              ['perda de todos', '500 − 300', '200'],
              ['por número', '200 ÷ 100', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 430,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Um sorteio tem 3 cupons com prêmio e 5 sem prêmio. Saem dois, sem devolver o primeiro. Qual é a chance de pelo menos um ter prêmio?',
      o: [],
      hint: 'É mais fácil achar a chance de nenhum ter prêmio.',
      n: {
        r: 'Chance',
        d: [
          'É mais fácil achar a chance de nenhum ter prêmio.',
          'Nenhum: 5/8 no primeiro e 4/7 no segundo, que dá 20/56. Tire de 1.',
        ],
        x: [
          'Há 2 cupons com prêmio e 3 sem. Saem dois. Qual é a chance de pelo menos um ter prêmio?',
          '3/5 × 2/4 = 3/10 → 1 − 3/10 = 7/10',
          'Pelo menos um é o contrário de nenhum.',
        ],
        p: [
          'tabela',
          'Primeiro, a chance de nenhum',
          {
            i: 1,
            c: ['Passo', 'Conta', 'Chance'],
            l: [
              ['1º sem prêmio', '5 em 8', '5/8'],
              ['2º sem prêmio', '4 em 7', '4/7'],
              ['nenhum', '5/8 × 4/7', '20/56'],
              ['pelo menos um', '1 − 20/56', '?'],
            ],
          },
        ],
        fr: 1,
      },
    },
    {
      i: 470,
      j: 0,
      t: 'condicional',
      kind: 'numeric',
      q: 'De 1.000 peças, 50 têm defeito. Um teste acusa 45 dessas e também acusa 90 peças boas. Uma peça foi acusada. Qual é a chance de ela ter defeito?',
      o: [],
      hint: 'Olhe só para as peças acusadas. Quantas são ao todo?',
      n: {
        r: 'Chance',
        d: [
          'Olhe só para as peças acusadas. Quantas são ao todo?',
          'São 45 + 90 = 135 acusadas. Quantas delas têm defeito?',
        ],
        x: [
          'Um alarme tocou 40 vezes, e em 10 havia fogo. Tocou de novo. Qual é a chance de fogo?',
          '10/40 = 1/4',
          'Quando algo já aconteceu, conte só os casos em que ele acontece.',
        ],
        p: [
          'tabela',
          'As 1.000 peças',
          {
            s: 1,
            i: 2,
            c: ['', 'Acusadas', 'Não acusadas', 'Total'],
            l: [
              ['Com defeito', '45', '5', '50'],
              ['Boas', '90', '860', '950'],
            ],
            n: 'Olhe só a coluna das acusadas.',
          },
        ],
        fr: 1,
      },
    },
    {
      i: 339,
      j: 0,
      t: 'logica',
      kind: 'justification',
      rubric: ['Não inverte a implicação.', 'Constrói um contraexemplo permitido.'],
      q: 'Todos os cartões triangulares são listrados. Um cartão é listrado. Ele precisa ser triangular? Dê uma justificativa.',
      o: [],
      e: 'Não. Pode existir cartão quadrado listrado; isso respeita a regra sobre os triângulos.',
      hint: 'Confira cada pista sem trocar possível por necessário.',
      limit: 4000,
    },
    {
      i: 406,
      j: 0,
      t: 'paridade',
      kind: 'justification',
      rubric: ['Usa a paridade de cada parcela.', 'Explica a soma dos três, não só um exemplo.'],
      q: 'É possível que a soma de três números ímpares seja par? Explique por pares ou por expressões.',
      o: [],
      e: 'Não. Dois ímpares somam um par; somar outro ímpar produz ímpar.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      i: 431,
      j: 0,
      t: 'invariante',
      kind: 'justification',
      rubric: [
        'Identifica a propriedade inicial.',
        'Mostra conservação em ambas as jogadas.',
        'Compara com o objetivo.',
      ],
      q: 'Você começa com 5 peças e cada jogada acrescenta ou retira duas. Pode chegar a 12? Justifique.',
      o: [],
      e: 'Não. Todas as quantidades alcançadas são ímpares; 12 é par.',
      hint: 'Compare uma operação com a propriedade que ela pode preservar.',
      limit: 4000,
    },
    {
      i: 328,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Numa malha de ruas, quantos caminhos diferentes têm 3 passos para a direita e 2 para cima, em qualquer ordem?',
      o: [],
      hint: 'Marque partida, destino e movimentos permitidos antes de contar.',
    },
    {
      i: 329,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Você vai do ponto (0, 0) ao (3, 2), andando só para a direita ou para cima. O cruzamento (1, 1) está fechado. Quantos caminhos sobram?',
      o: [],
      hint: 'Em cada ponto, some os caminhos que chegam da esquerda e de baixo. No fechado, ponha 0.',
      n: {
        r: 'Caminhos',
        d: [
          'Em cada ponto, some os caminhos que chegam da esquerda e de baixo. No fechado, ponha 0.',
          'Na linha de baixo é sempre 1. No (2, 1) chegam 0 da esquerda e 1 de baixo. Siga.',
        ],
        x: [
          'Do (0, 0) ao (2, 2), com o (1, 1) fechado, quantos caminhos há?',
          '2',
          'O ponto fechado vale 0. Os outros somam os dois vizinhos.',
        ],
        p: [
          'figura',
          'Quantos caminhos chegam a cada ponto',
          {
            l: 'Passos',
            a: 0,
            z: 5,
            i: 1,
            r: 5,
            v: (x) => {
              const n = [
                [1, 1, 1, 1],
                [1, 0, 1, 2],
                [1, 1, 2, '?'],
              ]
              return (
                range(3)
                  .flatMap((b) =>
                    range(4).map((a) => {
                      const X = 80 + 80 * a,
                        Y = 155 - 60 * b
                      return (
                        (a < 3 ? line(X, Y, X + 80, Y, qCores[4], 2) : '') +
                        (b < 2 ? line(X, Y, X, Y - 60, qCores[4], 2) : '')
                      )
                    }),
                  )
                  .join('') +
                range(3)
                  .flatMap((b) =>
                    range(4).map((a) => {
                      const X = 80 + 80 * a,
                        Y = 155 - 60 * b
                      return a + b > x
                        ? qPonto(X, Y, 6, qCores[4])
                        : '<circle cx="' +
                            X +
                            '" cy="' +
                            Y +
                            '" r="14" fill="#fff" stroke="' +
                            qCores[n[b][a] ? 0 : 2] +
                            '" stroke-width="3"/>' +
                            qTexto(X, Y + 5, n[b][a] === '?' ? qResposta() : n[b][a])
                    }),
                  )
                  .join('')
              )
            },
            n: 'O ponto (1, 1) vale 0: ninguém passa por ele.',
          },
        ],
      },
    },
    {
      i: 330,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'As estradas medem: A–B 4 km, A–C 2 km, C–B 1 km, B–D 5 km e C–D 8 km. Quantos quilômetros tem o caminho mais curto de A até D?',
      o: [],
      hint: 'Escreva os caminhos: A–B–D, A–C–D e A–C–B–D.',
      n: {
        r: 'Quilômetros',
        d: [
          'Escreva os caminhos: A–B–D, A–C–D e A–C–B–D.',
          'O primeiro tem 4 + 5 = 9. O segundo tem 2 + 8 = 10. E o terceiro?',
        ],
        x: [
          'X–Y 6, X–Z 2, Z–Y 3. Qual é o caminho mais curto de X até Y?',
          'por Z: 2 + 3 = 5',
          'Um caminho com mais paradas pode ser mais curto.',
        ],
        p: [
          'figura',
          'As estradas',
          {
            v: () =>
              line(70, 95, 200, 30, qCores[4], 4) +
              line(70, 95, 200, 160, qCores[4], 4) +
              line(200, 30, 200, 160, qCores[4], 4) +
              line(200, 30, 330, 95, qCores[4], 4) +
              line(200, 160, 330, 95, qCores[4], 4) +
              [
                [70, 95, 'A', -20],
                [200, 30, 'B', 20],
                [200, 160, 'C', 20],
                [330, 95, 'D', 20],
              ]
                .map(([x, y, t, d]) => qPonto(x, y, 9, qCores[0]) + qTexto(x + d, y + 5, t))
                .join('') +
              qTexto(122, 54, '4') +
              qTexto(122, 146, '2') +
              qTexto(188, 100, '1') +
              qTexto(278, 54, '5') +
              qTexto(278, 146, '8'),
            p: ['A–B–D: 4 + 5 = 9.', 'A–C–D: 2 + 8 = 10.', 'A–C–B–D: 2 + 1 + 5.'],
          },
        ],
      },
    },
    {
      i: 331,
      j: 0,
      t: 'transformacoes',
      kind: 'numeric',
      q: 'Uma roda gira um quarto de volta por passo, sempre para o mesmo lado. Depois de 15 passos, quantos quartos ela está à frente do começo? Responda de 0 a 3.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 332,
      j: 0,
      t: 'transformacoes',
      kind: 'numeric',
      q: 'O ponto (3, 1) gira um quarto de volta em torno de (0, 0), no sentido contrário ao dos ponteiros do relógio. Qual é a nova altura (y) dele?',
      o: [],
      hint: 'O ponto anda 3 para a direita e 1 para cima. O que era direita vira o quê?',
      n: {
        r: 'Nova altura',
        d: [
          'O ponto anda 3 para a direita e 1 para cima. O que era direita vira o quê?',
          'Direita vira cima. Então os 3 passos para a direita viram altura.',
        ],
        x: [
          'O ponto (5, 2) gira um quarto de volta no mesmo sentido. Para onde vai?',
          '(−2, 5)',
          'O x vira altura. O y vira distância para a esquerda.',
        ],
        p: [
          'figura',
          'Gire o ponto',
          {
            l: 'Giro',
            a: 0,
            z: 90,
            d: 30,
            i: 0,
            r: 90,
            w: (x) => x + '°',
            v: (x) => {
              const g = (x * Math.PI) / 180,
                X = 3 * Math.cos(g) - Math.sin(g),
                Y = 3 * Math.sin(g) + Math.cos(g)
              return (
                range(9)
                  .map((k) => line(60 + 35 * k, 10, 60 + 35 * k, 150, '#dfe6f2', 1))
                  .join('') +
                range(5)
                  .map((k) => line(60, 10 + 35 * k, 340, 10 + 35 * k, '#dfe6f2', 1))
                  .join('') +
                line(60, 150, 340, 150, qCores[4], 3) +
                line(200, 10, 200, 150, qCores[4], 3) +
                line(200, 150, 200 + 35 * X, 150 - 35 * Y, qCores[2], 4) +
                qPonto(200 + 35 * X, 150 - 35 * Y, 8) +
                qPonto(305, 115, 6, qCores[4]) +
                qTexto(200, 172, '0') +
                qTexto(305, 172, '3') +
                qTexto(95, 172, '−3')
              )
            },
          },
        ],
      },
    },
    {
      i: 333,
      j: 0,
      t: 'transformacoes',
      kind: 'numeric',
      q: 'Dedé sai do ponto (0, 3), encosta num rio que é o eixo horizontal e vai até (8, 3). Qual é o comprimento do menor caminho?',
      o: [],
      hint: 'Reflita o ponto (8, 3) no rio: ele vai para (8, −3). O caminho até lá é uma linha reta.',
      n: {
        r: 'Menor caminho',
        d: [
          'Reflita o ponto (8, 3) no rio: ele vai para (8, −3). O caminho até lá é uma linha reta.',
          'Essa reta anda 8 para o lado e 6 para baixo. Some os quadrados: 64 + 36.',
        ],
        x: [
          'De (0, 2) a (3, 2), encostando no eixo, qual é o menor caminho?',
          '3² + 4² = 25 → 5',
          'O reflexo transforma o vai e volta numa reta só.',
        ],
        p: [
          'figura',
          'Escolha onde encostar no rio',
          {
            l: 'Encosta em x',
            a: 0,
            z: 8,
            i: 0,
            fim: () => 4,
            v: (x) => {
              const X = (a) => 60 + 35 * a
              return (
                line(40, 130, 360, 130, qCores[0], 6) +
                line(X(0), 25, X(x), 130, qCores[2], 4) +
                line(X(x), 130, X(8), 25, qCores[2], 4) +
                qPonto(X(0), 25, 8, qCores[1]) +
                qPonto(X(8), 25, 8, qCores[1]) +
                qTexto(X(0), 14, '(0, 3)') +
                qTexto(X(8), 14, '(8, 3)') +
                qTexto(200, 158, 'rio')
              )
            },
            n: (x) =>
              'Comprimento: perto de ' + qNum(Math.hypot(x, 3) + Math.hypot(8 - x, 3), 1) + '.',
          },
        ],
      },
    },
    {
      i: 334,
      j: 0,
      t: 'transformacoes',
      kind: 'numeric',
      q: 'Quantos eixos de simetria tem um hexágono regular? Eixo de simetria é a linha em que a figura dobra e as duas metades se cobrem.',
      o: [],
      hint: 'Há linhas que passam por dois cantos opostos. Quantas são?',
      n: {
        r: 'Eixos de simetria',
        d: [
          'Há linhas que passam por dois cantos opostos. Quantas são?',
          'São 3 pelos cantos. Há outras 3 que passam pelo meio de lados opostos.',
        ],
        x: [
          'Quantos eixos de simetria tem um quadrado?',
          '2 pelos cantos + 2 pelos lados = 4',
          'Uma figura regular tem um eixo para cada lado.',
        ],
        p: [
          'figura',
          'Trace os eixos',
          {
            l: 'Eixos',
            a: 0,
            z: 6,
            i: 0,
            r: 6,
            v: (x) =>
              qForma(
                range(6)
                  .map(
                    (k) =>
                      (200 + 78 * Math.cos((k * Math.PI) / 3)).toFixed(1) +
                      ',' +
                      (95 + 78 * Math.sin((k * Math.PI) / 3)).toFixed(1),
                  )
                  .join(' '),
              ) +
              range(x)
                .map((k) =>
                  line(
                    200 + 90 * Math.cos((k * Math.PI) / 6),
                    95 + 90 * Math.sin((k * Math.PI) / 6),
                    200 - 90 * Math.cos((k * Math.PI) / 6),
                    95 - 90 * Math.sin((k * Math.PI) / 6),
                    qCores[k % 2 ? 1 : 2],
                    3,
                  ),
                )
                .join(''),
            n: 'Rosa: pelos cantos. Verde: pelo meio dos lados.',
          },
        ],
      },
    },
    {
      i: 423,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'A=(0,0) e B=(30,40). Qual é a distância AB?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 424,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'Qual é a distância entre os pontos (2, 1) e (7, 13)?',
      o: [],
      hint: 'Quanto se anda na horizontal, de 2 a 7? E na vertical, de 1 a 13?',
      n: {
        r: 'Distância',
        d: [
          'Quanto se anda na horizontal, de 2 a 7? E na vertical, de 1 a 13?',
          'São 5 e 12. Some os quadrados: 25 + 144.',
        ],
        x: [
          'Qual é a distância entre (1, 2) e (4, 6)?',
          '3² + 4² = 25 → 5',
          'As duas diferenças são os lados menores de um triângulo com ângulo reto.',
        ],
        p: [
          'tabela',
          'Do deslocamento à distância',
          {
            i: 1,
            c: ['Passo', 'Conta', 'Valor'],
            l: [
              ['horizontal', '7 − 2', '5'],
              ['vertical', '13 − 1', '12'],
              ['quadrados', '25 + 144', '169'],
              ['distância', 'raiz de 169', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 425,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'Uma reta passa por (1, 3) e (4, 9). Quanto ela sobe a cada 1 que anda para a direita?',
      o: [],
      hint: 'De um ponto ao outro, quanto a reta sobe? E quanto anda para o lado?',
      n: {
        r: 'Subida a cada 1',
        d: [
          'De um ponto ao outro, quanto a reta sobe? E quanto anda para o lado?',
          'Sobe 6 e anda 3. Divida a subida pelo que andou.',
        ],
        x: [
          'Uma reta passa por (0, 2) e (5, 17). Quanto sobe a cada 1?',
          '15 ÷ 5 = 3',
          'Esse número é a inclinação da reta.',
        ],
        p: [
          'grafico',
          'A reta pelos dois pontos',
          {
            x: [0, 6, 1],
            y: [0, 14, 2],
            p: [
              [1, 3],
              [4, 9],
            ],
            i: 1,
            d: 1,
            fim: () => 2,
            f: [[(x) => 2 * x + 1, 'y']],
          },
        ],
      },
    },
    {
      i: 426,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'Um círculo tem centro em (0, 0) e raio 10. O ponto (6, y) está na borda, com y positivo. Quanto vale y?',
      o: [],
      hint: 'Da borda ao centro são 10. Então 6² + y² = 10².',
      n: {
        r: 'Valor de y',
        d: [
          'Da borda ao centro são 10. Então 6² + y² = 10².',
          'y² = 100 − 36 = 64. Que número, vezes ele mesmo, dá 64?',
        ],
        x: [
          'Um círculo de centro (0, 0) e raio 5 passa por (3, y). Quanto vale y positivo?',
          '25 − 9 = 16 → 4',
          'Todo ponto da borda fica à mesma distância do centro.',
        ],
        p: [
          'figura',
          'O raio até a borda',
          {
            v: () =>
              qRoda(200, 95, 80, qCores[4]) +
              line(110, 95, 290, 95, qCores[4], 1.5) +
              line(200, 95, 248, 31, qCores[2], 4) +
              line(248, 95, 248, 31, qCores[1], 4) +
              line(200, 95, 248, 95, qCores[0], 4) +
              qTexto(224, 113, '6') +
              qTexto(258, 70, qResposta(), 'start') +
              qTexto(212, 58, '10', 'end'),
            p: ['6² + y² = 10².', 'y² = 100 − 36 = 64.'],
          },
        ],
      },
    },
    {
      i: 433,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Uma máquina dobra o número e depois soma 6. Saiu 16. Que número entrou?',
      o: [],
      hint: 'Registre o estado a cada ação e respeite a ordem e a parada.',
    },
    {
      i: 434,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Um programa começa com 200. Ele divide o número por 2 até ficar menor que 10. Quantas divisões ele faz?',
      o: [],
      hint: 'Siga o programa: 200, 100, 50…',
      n: {
        r: 'Divisões',
        d: ['Siga o programa: 200, 100, 50…', 'Depois vêm 25 e 12,5. Já é menor que 10?'],
        x: [
          'Um programa começa com 90 e divide por 3 até ficar menor que 5. Quantas divisões?',
          '30, 10, 3,3 → 3',
          'Conte uma divisão a cada volta e confira a condição.',
        ],
        p: [
          'tabela',
          'O programa, volta por volta',
          {
            i: 1,
            c: ['Divisões', 'Número', 'Menor que 10?'],
            l: [
              ['1', '100', 'não'],
              ['2', '50', 'não'],
              ['3', '25', 'não'],
              ['4', '12,5', 'não'],
              ['mais uma', '6,25', 'sim'],
            ],
          },
        ],
      },
    },
    {
      i: 435,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'A luz custa R$ 0,60 por kWh até 100 kWh. O que passar de 100 custa R$ 0,90 por kWh. Quantos reais custa usar 150 kWh?',
      o: [],
      hint: 'Separe em dois pedaços: os primeiros 100 e os que passam.',
      n: {
        r: 'Reais',
        d: [
          'Separe em dois pedaços: os primeiros 100 e os que passam.',
          'Os 100 primeiros custam R$ 60. Os outros 50 custam 50 × 0,90.',
        ],
        x: [
          'Até 10 GB, R$ 3 por GB. Acima, R$ 5 por GB que passa. Quanto custam 14 GB?',
          '30 + 4 × 5 = 50',
          'O preço novo vale só para a parte que passa do limite.',
        ],
        p: [
          'grafico',
          'O preço muda depois de 100 kWh',
          {
            x: [0, 200, 25],
            y: [0, 160, 40],
            i: 50,
            d: 25,
            r: 150,
            lx: 'kWh',
            f: [[(x) => (x <= 100 ? 0.6 * x : 60 + 0.9 * (x - 100)), 'reais']],
          },
        ],
      },
    },
    {
      i: 436,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Uma máquina multiplica o número por ele mesmo e depois tira 5. Saiu 44. Que número positivo entrou?',
      o: [],
      hint: 'Desfaça de trás para a frente. O último passo foi tirar 5.',
      n: {
        r: 'Número que entrou',
        d: [
          'Desfaça de trás para a frente. O último passo foi tirar 5.',
          '44 + 5 = 49. Que número, vezes ele mesmo, dá 49?',
        ],
        x: [
          'Uma máquina eleva ao quadrado e soma 4. Saiu 40. O que entrou?',
          '40 − 4 = 36 → 6',
          'Para voltar, faça o contrário de cada passo, do último ao primeiro.',
        ],
        p: [
          'teste',
          'Teste uma entrada',
          {
            l: 'Entrada',
            a: 1,
            z: 12,
            i: 4,
            u: 1,
            f: (x) => x + ' × ' + x + ' − 5 = ' + (x * x - 5),
            n: 'Precisa sair 44.',
          },
        ],
      },
    },
    {
      i: 449,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'O plano A custa R$ 5 mais R$ 2 por uso. O B custa R$ 11 mais R$ 1 por uso. Com quantos usos os dois custam o mesmo?',
      o: [],
      hint: 'Relacione entrada, saída e domínio antes de interpretar a expressão.',
    },
    {
      i: 450,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'A locadora A cobra R$ 120 por dia, sem contar quilômetros. A B cobra R$ 60 e mais R$ 0,50 por quilômetro. Com quantos quilômetros o preço é igual?',
      o: [],
      hint: 'Quanto a B ainda pode cobrar até chegar a R$ 120?',
      n: {
        r: 'Quilômetros',
        d: [
          'Quanto a B ainda pode cobrar até chegar a R$ 120?',
          'Faltam R$ 60. Quantos quilômetros de R$ 0,50 dão R$ 60?',
        ],
        x: [
          'O plano X custa R$ 50. O Y custa R$ 20 e mais R$ 0,25 por minuto. Quando empatam?',
          '30 ÷ 0,25 = 120 minutos',
          'A diferença fixa é paga aos poucos pela parte que varia.',
        ],
        p: [
          'grafico',
          'As duas locadoras',
          {
            x: [0, 200, 40],
            y: [0, 160, 40],
            i: 0,
            d: 20,
            r: 120,
            lx: 'km',
            f: [
              [() => 120, 'A'],
              [(x) => 60 + 0.5 * x, 'B'],
            ],
          },
        ],
      },
    },
    {
      i: 451,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'Uma fábrica gasta R$ 900 por mês e mais R$ 4 em cada peça. Ela vende cada peça por R$ 10. Quantas peças pagam todos os gastos do mês?',
      o: [],
      hint: 'Quanto sobra em cada peça vendida?',
      n: {
        r: 'Peças',
        d: [
          'Quanto sobra em cada peça vendida?',
          'Sobram R$ 6. Quantas vezes R$ 6 é preciso para juntar R$ 900?',
        ],
        x: [
          'O gasto fixo é R$ 200. Cada bolo custa R$ 5 e é vendido por R$ 25. Quantos bolos pagam tudo?',
          '200 ÷ 20 = 10',
          'Cada venda paga primeiro o próprio custo. O resto cobre o gasto fixo.',
        ],
        p: [
          'grafico',
          'O que gasta e o que recebe',
          {
            x: [0, 200, 25],
            y: [0, 2000, 500],
            i: 0,
            d: 25,
            r: 150,
            lx: 'Peças',
            f: [
              [(x) => 900 + 4 * x, 'gasta'],
              [(x) => 10 * x, 'recebe'],
            ],
          },
        ],
      },
    },
    {
      i: 452,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'Um carro vale R$ 40.000 e perde R$ 3.000 de valor por ano. Depois de quantos anos ele vale R$ 22.000?',
      o: [],
      hint: 'Quanto ele perde ao todo, de 40.000 até 22.000?',
      n: {
        r: 'Anos',
        d: [
          'Quanto ele perde ao todo, de 40.000 até 22.000?',
          'Perde R$ 18.000. São R$ 3.000 por ano.',
        ],
        x: [
          'Um celular vale R$ 2.000 e perde R$ 250 por ano. Quando vale R$ 1.250?',
          '750 ÷ 250 = 3 anos',
          'Quando a queda é sempre igual, o gráfico é uma reta que desce.',
        ],
        p: [
          'grafico',
          'O valor do carro',
          {
            x: [0, 12, 2],
            y: [0, 40000, 10000],
            i: 0,
            d: 1,
            u: 1,
            lx: 'Anos',
            f: [[(x) => 40000 - 3000 * x, 'reais']],
          },
        ],
      },
    },
    {
      i: 407,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Dois números somam 11; a diferença entre o maior e o menor é 1. Qual é o maior?',
      o: [],
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
    },
    {
      i: 408,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Metade de um valor é igual a um terço dele mais 8. Qual é o valor?',
      o: [],
      hint: 'O 8 é a diferença entre a metade e o terço do valor.',
      n: {
        r: 'O valor',
        d: [
          'O 8 é a diferença entre a metade e o terço do valor.',
          'Divida o valor em 6 partes: a metade tem 3 e o terço tem 2. Quanto vale uma parte?',
        ],
        x: [
          'Metade de um valor é igual a um quarto dele mais 5. Qual é o valor?',
          '1/2 − 1/4 = 1/4 → 4 × 5 = 20',
          'Corte o valor em partes que sirvam para as duas frações.',
        ],
        p: [
          'partes',
          'O valor em seis partes',
          {
            n: 6,
            i: 0,
            r: 1,
            f: (k) =>
              k === 1
                ? 'Uma parte vale 8.'
                : k === 2
                  ? 'Um terço do valor.'
                  : k === 3
                    ? 'Metade do valor.'
                    : k + ' partes.',
          },
        ],
      },
    },
    {
      i: 409,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Hoje Helena tem 40 anos e Dedé tem 12. Daqui a quantos anos a idade de Helena será o dobro da idade de Dedé?',
      o: [],
      hint: 'Daqui a x anos, as idades serão 40 + x e 12 + x.',
      n: {
        r: 'Anos',
        d: [
          'Daqui a x anos, as idades serão 40 + x e 12 + x.',
          '40 + x = 2 × (12 + x). O lado direito é 24 + 2x. Tire x dos dois lados.',
        ],
        x: [
          'Alguém tem 30 anos e outra pessoa, 6. Daqui a quantos anos uma idade será o triplo da outra?',
          '30 + x = 18 + 3x → x = 6',
          'O tempo passa igual para as duas pessoas.',
        ],
        p: [
          'teste',
          'Passe os anos',
          {
            l: 'Anos',
            a: 0,
            z: 24,
            i: 0,
            u: 1,
            f: (x) => 'Helena: ' + (40 + x) + '<br>Dedé: ' + (12 + x),
            n: (x) => 'O dobro de ' + (12 + x) + ' é ' + (24 + 2 * x) + '.',
          },
        ],
      },
    },
    {
      i: 410,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Você tem R$ 50. A entrada custa R$ 14 e cada brinquedo, R$ 5. Quantos brinquedos, no máximo, você pode usar?',
      o: [],
      hint: 'Tire a entrada do dinheiro.',
      n: {
        r: 'Brinquedos',
        d: [
          'Tire a entrada do dinheiro.',
          'Sobram R$ 36. Quantos brinquedos inteiros de R$ 5 cabem?',
        ],
        x: [
          'Você tem R$ 30. O frete é R$ 6 e cada livro custa R$ 7. Quantos livros, no máximo?',
          '24 ÷ 7 = 3,4… → 3',
          'Aqui a conta não precisa fechar. Ela só não pode passar.',
        ],
        p: [
          'teste',
          'Teste um número de brinquedos',
          {
            l: 'Brinquedos',
            a: 0,
            z: 10,
            i: 2,
            u: 1,
            f: (x) => '14 + 5 × ' + x + ' = ' + (14 + 5 * x),
            n: (x) => (14 + 5 * x <= 50 ? 'Cabe em R$ 50.' : 'Passa de R$ 50.'),
          },
        ],
      },
    },
    {
      i: 461,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'Dois ingressos inteiros e um reduzido custam R$ 27. Um inteiro e um reduzido custam R$ 16. Quanto custa o inteiro?',
      o: [],
      hint: 'Confira o mesmo par de valores nas duas condições.',
    },
    {
      i: 462,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'Uma mistura tem 20 litros, e 10% dela é suco. Quantos litros de água se juntam para o suco virar 8% da mistura?',
      o: [],
      hint: 'Quantos litros de suco há? Eles não mudam.',
      n: {
        r: 'Litros de água',
        d: [
          'Quantos litros de suco há? Eles não mudam.',
          'São 2 litros. Eles precisam ser 8% do total novo. Qual total tem 8% igual a 2?',
        ],
        x: [
          'Há 10 litros com 6% de sal. Quanta água se junta para ficar com 4%?',
          '0,6 é 4% de 15 → 15 − 10 = 5',
          'O que é dissolvido fica igual. Só o total cresce.',
        ],
        p: [
          'teste',
          'Junte água',
          {
            l: 'Água',
            a: 0,
            z: 12,
            i: 0,
            u: 1,
            w: (x) => x + ' L',
            f: (x) => '2 litros em ' + (20 + x),
            n: (x) => 'O suco é ' + qNum(200 / (20 + x), 1) + '% da mistura.',
          },
        ],
      },
    },
    {
      i: 463,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'Um terreno retangular tem 40 m². O comprimento tem 3 m a mais que a largura. Quantos metros tem a largura?',
      o: [],
      hint: 'Chame a largura de x. O comprimento é x + 3.',
      n: {
        r: 'Largura em metros',
        d: [
          'Chame a largura de x. O comprimento é x + 3.',
          'x × (x + 3) = 40. Teste x = 4, x = 5, x = 6.',
        ],
        x: [
          'Um retângulo tem área 24. Um lado tem 2 a mais que o outro. Qual é o menor lado?',
          '4 × 6 = 24 → 4',
          'O número aparece vezes ele mesmo. Testar valores resolve.',
        ],
        p: [
          'figura',
          'Mude a largura',
          {
            l: 'Largura',
            a: 1,
            z: 9,
            i: 2,
            u: 1,
            v: (x) =>
              qForma(
                '110,20 ' +
                  (110 + 13 * (x + 3)) +
                  ',20 ' +
                  (110 + 13 * (x + 3)) +
                  ',' +
                  (20 + 13 * x) +
                  ' 110,' +
                  (20 + 13 * x),
                qCores[1],
              ) +
              qTexto(100, 25 + 6.5 * x, x, 'end') +
              qTexto(110 + 6.5 * (x + 3), 38 + 13 * x, x + 3),
            n: (x) => 'Área: ' + x * (x + 3) + ' m².',
          },
        ],
      },
    },
    {
      i: 464,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'Dois números somam 20. Os quadrados deles somam 208. Qual é o maior?',
      o: [],
      hint: 'Escreva os números como 10 + d e 10 − d. A soma é sempre 20.',
      n: {
        r: 'O maior número',
        d: [
          'Escreva os números como 10 + d e 10 − d. A soma é sempre 20.',
          'Os quadrados somam 200 + 2 × d × d. Isso é 208. Quanto vale d?',
        ],
        x: [
          'Dois números somam 10 e os quadrados somam 58. Qual é o maior?',
          '(5 + 2) e (5 − 2) → 7',
          'Quanto mais longe um do outro, maior a soma dos quadrados.',
        ],
        p: [
          'teste',
          'Afaste os dois números',
          {
            l: 'Maior',
            a: 10,
            z: 18,
            i: 10,
            u: 1,
            f: (x) => x + ' e ' + (20 - x) + ': ' + x * x + ' + ' + (20 - x) * (20 - x),
            n: (x) => 'A soma dos quadrados é ' + (x * x + (20 - x) * (20 - x)) + '.',
          },
        ],
      },
    },
    {
      i: 411,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'Qual é a raiz quadrada de 100? Ela é o número positivo que, multiplicado por ele mesmo, dá 100.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 412,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'Quanto dá a raiz quadrada de 2 vezes a raiz quadrada de 18?',
      o: [],
      hint: 'O produto de duas raízes é a raiz do produto.',
      n: {
        r: 'Resultado',
        d: ['O produto de duas raízes é a raiz do produto.', 'É a raiz de 2 × 18 = 36.'],
        x: [
          'Quanto dá a raiz de 3 vezes a raiz de 27?',
          'raiz de 81 = 9',
          'Raízes que não dão certo sozinhas podem dar certo juntas.',
        ],
        p: [
          'figura',
          'Um retângulo vira um quadrado',
          {
            l: 'Lado do quadrado',
            a: 2,
            z: 9,
            i: 3,
            fim: (a) => number(a),
            v: (x) =>
              range(x * x)
                .map((k) =>
                  qCaixa(130 + 16 * (k % x), 12 + 16 * Math.floor(k / x), 14, 14, qCores[1], 0.8),
                )
                .join(''),
            n: (x) => 'O quadrado tem área ' + x * x + '. Precisa ter 2 × 18.',
          },
        ],
      },
    },
    {
      i: 413,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'A raiz quadrada de 75 é igual a um número inteiro vezes a raiz de 3. Que número é esse?',
      o: [],
      hint: 'Escreva 75 como um número vezes 3.',
      n: {
        r: 'O número',
        d: ['Escreva 75 como um número vezes 3.', '75 = 25 × 3. A raiz de 25 sai inteira.'],
        x: [
          'A raiz de 48 é um inteiro vezes a raiz de 3. Qual?',
          '48 = 16 × 3 → 4',
          'Procure dentro do número um fator que tenha raiz exata.',
        ],
        p: [
          'tabela',
          'Um fator de cada vez',
          {
            i: 1,
            c: ['Passo', 'Conta'],
            l: [
              ['separe', '75 = 25 × 3'],
              ['raiz de cada um', 'raiz de 25 × raiz de 3'],
              ['o que sai', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 414,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'As potências de 2 caem pela metade: 2³ = 8, 2² = 4, 2¹ = 2, 2⁰ = 1. Seguindo assim, quanto vale 2⁻³?',
      o: [],
      hint: 'Depois de 1, continue dividindo por 2.',
      n: {
        r: 'Valor de 2⁻³',
        d: [
          'Depois de 1, continue dividindo por 2.',
          '2⁻¹ = 1/2 e 2⁻² = 1/4. Divida mais uma vez.',
        ],
        x: [
          'Quanto vale 10⁻²?',
          '1 ÷ 10 ÷ 10 = 1/100',
          'Expoente negativo quer dizer dividir, não ficar negativo.',
        ],
        p: [
          'tabela',
          'Cada passo divide por 2',
          {
            i: 2,
            c: ['Potência', 'Valor'],
            l: [
              ['2¹', '2'],
              ['2⁰', '1'],
              ['2⁻¹', '1/2'],
              ['2⁻²', '1/4'],
              ['2⁻³', '?'],
            ],
          },
        ],
        fr: 1,
      },
    },
    {
      i: 487,
      j: 0,
      t: 'radicais',
      kind: 'numeric',
      q: 'A raiz quadrada de 26 fica entre dois números inteiros seguidos. Qual é o menor deles?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 488,
      j: 0,
      t: 'radicais',
      kind: 'numeric',
      q: 'Um aviso chega a 1 pessoa. A cada hora, o número de pessoas dobra. Depois de quantas horas são 1.024 pessoas?',
      o: [],
      hint: 'Escreva: 1, 2, 4, 8… Cada passo é uma hora.',
      n: {
        r: 'Horas',
        d: [
          'Escreva: 1, 2, 4, 8… Cada passo é uma hora.',
          'Depois de 5 horas são 32. Mais 5 horas multiplicam por 32 de novo.',
        ],
        x: [
          'Uma célula vira duas a cada dia. Começando com 1, quando são 64?',
          '2 × 2 × 2 × 2 × 2 × 2 = 64 → 6 dias',
          'Procurar o expoente se chama achar o logaritmo.',
        ],
        p: [
          'teste',
          'Avance as horas',
          {
            l: 'Horas',
            a: 0,
            z: 12,
            i: 3,
            u: 1,
            f: (x) => x + ' vezes o dobro',
            n: (x) => 'São ' + qNum(2 ** x) + ' pessoas.',
          },
        ],
      },
    },
    {
      i: 489,
      j: 0,
      t: 'radicais',
      kind: 'numeric',
      q: 'A luz anda 3 × 10⁸ metros por segundo. Em 500 segundos ela anda 1,5 × 10 elevado a que número, em metros?',
      o: [],
      hint: '500 é 5 × 10². Multiplique os números e some os expoentes.',
      n: {
        r: 'O expoente',
        d: [
          '500 é 5 × 10². Multiplique os números e some os expoentes.',
          '3 × 5 = 15 e 10⁸ × 10² = 10¹⁰. Escreva 15 como 1,5 × 10.',
        ],
        x: [
          'Quanto dá (4 × 10³) × (5 × 10²), em notação científica?',
          '20 × 10⁵ = 2 × 10⁶',
          'O número da frente fica entre 1 e 10. O que passa vira mais um 10.',
        ],
        p: [
          'tabela',
          'Números de um lado, potências do outro',
          {
            i: 1,
            c: ['Parte', 'Conta', 'Dá'],
            l: [
              ['números', '3 × 5', '15'],
              ['potências', '10⁸ × 10²', '10¹⁰'],
              ['ajuste', '15 = 1,5 × 10', 'mais um 10'],
            ],
          },
        ],
      },
    },
    {
      i: 490,
      j: 0,
      t: 'radicais',
      kind: 'numeric',
      q: 'Numa escala de terremotos, cada ponto a mais quer dizer um tremor 10 vezes maior. Um tremor de 8 pontos é quantas vezes o de 4 pontos?',
      o: [],
      hint: 'Quantos pontos há de 4 até 8?',
      n: {
        r: 'Quantas vezes',
        d: ['Quantos pontos há de 4 até 8?', 'São 4 pontos. Multiplique por 10 quatro vezes.'],
        x: [
          'Um som sobe 2 pontos numa escala em que cada ponto vale 10 vezes. Quantas vezes ele cresce?',
          '10 × 10 = 100',
          'Nessa escala, somar pontos é multiplicar o tamanho.',
        ],
        p: [
          'tabela',
          'Ponto a ponto',
          {
            i: 1,
            c: ['Pontos', 'Comparado ao de 4'],
            l: [
              ['4', '1 vez'],
              ['5', '10 vezes'],
              ['6', '100 vezes'],
              ['7', '1.000 vezes'],
              ['8', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 453,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'Quanto vale x³+5x+6 quando x é 2? Esse é o resto da divisão por x−2.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 454,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'Quanto dá 103² − 3²? Use que a² − b² = (a + b) × (a − b).',
      o: [],
      hint: 'Aqui a é 103 e b é 3. Ache a soma e a diferença.',
      n: {
        r: 'Resultado',
        d: [
          'Aqui a é 103 e b é 3. Ache a soma e a diferença.',
          'A soma é 106 e a diferença é 100. Multiplique.',
        ],
        x: [
          'Quanto dá 51² − 1²?',
          '52 × 50 = 2.600',
          'A regra troca dois quadrados por uma multiplicação fácil.',
        ],
        p: [
          'tabela',
          'Troque os quadrados',
          {
            i: 1,
            c: ['Parte', 'Conta', 'Valor'],
            l: [
              ['a + b', '103 + 3', '106'],
              ['a − b', '103 − 3', '100'],
              ['produto', '106 × 100', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 455,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'Para que valor de x a conta x² − 6x + 11 dá o menor resultado?',
      o: [],
      hint: 'Calcule com x = 0, 1, 2, 3, 4… e compare.',
      n: {
        r: 'Valor de x',
        d: [
          'Calcule com x = 0, 1, 2, 3, 4… e compare.',
          'Os resultados são 11, 6, 3… Continue até eles voltarem a subir.',
        ],
        x: [
          'Para que x a conta x² − 4x + 5 dá o menor resultado?',
          '(x − 2)² + 1 → x = 2',
          'O quadrado nunca é negativo. O menor caso é quando ele vale 0.',
        ],
        p: [
          'grafico',
          'O resultado conforme x',
          {
            x: [0, 7, 1],
            y: [0, 20, 5],
            i: 0,
            u: 1,
            f: [[(x) => x * x - 6 * x + 11, 'resultado']],
          },
        ],
      },
    },
    {
      i: 456,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'As duas soluções de x² − 9x + 20 = 0 somam 9 e, multiplicadas, dão 20. Qual é a maior?',
      o: [],
      hint: 'Procure dois números que multiplicados dão 20.',
      n: {
        r: 'A maior solução',
        d: [
          'Procure dois números que multiplicados dão 20.',
          'Pode ser 1 e 20, 2 e 10 ou 4 e 5. Qual par soma 9?',
        ],
        x: [
          'As soluções de x² − 8x + 15 = 0 somam 8 e multiplicadas dão 15. Quais são?',
          '3 e 5',
          'Troque x por cada uma e confira: a conta precisa dar 0.',
        ],
        p: [
          'grafico',
          'Onde a curva toca o zero',
          {
            x: [0, 9, 1],
            y: [-5, 20, 5],
            i: 0,
            u: 1,
            f: [[(x) => x * x - 9 * x + 20, 'resultado']],
          },
        ],
      },
    },
    {
      i: 479,
      j: 0,
      t: 'funcional',
      kind: 'numeric',
      q: 'Para números inteiros, vale f(x+y)=f(x)+f(y). Se f(1)=5, quanto vale f(6)?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 480,
      j: 0,
      t: 'funcional',
      kind: 'numeric',
      q: 'Uma função faz f(x) = 3x + 2. Quanto vale f(f(1))?',
      o: [],
      hint: 'Comece por dentro: quanto vale f(1)?',
      n: {
        r: 'Valor de f(f(1))',
        d: ['Comece por dentro: quanto vale f(1)?', 'f(1) = 5. Agora calcule f(5) = 3 × 5 + 2.'],
        x: [
          'Se f(x) = 2x + 1, quanto vale f(f(3))?',
          'f(3) = 7 → f(7) = 15',
          'O resultado da primeira vez é a entrada da segunda.',
        ],
        p: [
          'tabela',
          'A máquina duas vezes',
          {
            i: 1,
            c: ['Entrada', 'Conta', 'Saída'],
            l: [
              ['1', '3 × 1 + 2', '5'],
              ['5', '3 × 5 + 2', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 481,
      j: 0,
      t: 'funcional',
      kind: 'numeric',
      q: 'Uma função faz f(x) = x² quando x é menor que 3, e f(x) = 2x + 1 nos outros casos. Quanto vale f(2) + f(5)?',
      o: [],
      hint: 'Para cada número, veja antes qual regra vale.',
      n: {
        r: 'Soma',
        d: [
          'Para cada número, veja antes qual regra vale.',
          '2 é menor que 3: use x². 5 não é: use 2x + 1.',
        ],
        x: [
          'Se g(x) = 10 até x = 4 e g(x) = 3x acima de 4, quanto vale g(2) + g(6)?',
          '10 + 18 = 28',
          'Primeiro escolha a regra. Depois faça a conta.',
        ],
        p: [
          'grafico',
          'Duas regras no mesmo gráfico',
          {
            x: [0, 6, 1],
            y: [0, 14, 2],
            i: 0,
            d: 1,
            r: 5,
            f: [[(x) => (x < 3 ? x * x : 2 * x + 1), 'f(x)']],
          },
        ],
      },
    },
    {
      i: 482,
      j: 0,
      t: 'funcional',
      kind: 'numeric',
      q: 'O gráfico de y = x² anda 2 para a direita e 3 para cima. Qual é a altura do gráfico novo em x = 5?',
      o: [],
      hint: 'Andando 2 para a direita, x = 5 do novo fica onde estava x = 3 do antigo.',
      n: {
        r: 'Altura em x = 5',
        d: [
          'Andando 2 para a direita, x = 5 do novo fica onde estava x = 3 do antigo.',
          'No antigo, x = 3 dá 9. Agora suba 3.',
        ],
        x: [
          'O gráfico de y = x² anda 1 para a direita e sobe 4. Qual é a altura em x = 3?',
          '(3 − 1)² + 4 = 8',
          'Para a direita, tire do x. Para cima, some no fim.',
        ],
        p: [
          'grafico',
          'O antigo e o novo',
          {
            x: [0, 6, 1],
            y: [0, 25, 5],
            i: 0,
            d: 1,
            r: 5,
            f: [
              [(x) => x * x, 'antigo'],
              [(x) => (x - 2) ** 2 + 3, 'novo'],
            ],
          },
        ],
      },
    },
    {
      i: 432,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'numeric',
      q: 'Um quadrado mágico 3×3 usa os números de 1 a 9, uma vez cada. Todas as linhas têm a mesma soma. Qual é ela?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 465,
      j: 0,
      t: 'recorrencia',
      kind: 'numeric',
      q: 'Uma sequência começa com 1 e 5. Cada termo seguinte é a soma dos dois anteriores. Qual é o quinto termo?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 466,
      j: 0,
      t: 'recorrencia',
      kind: 'numeric',
      q: 'A primeira fila de um teatro tem 20 cadeiras. Cada fila tem 2 a mais que a da frente. São 15 filas. Quantas cadeiras há ao todo?',
      o: [],
      hint: 'Quantas cadeiras tem a última fila? São 14 aumentos de 2.',
      n: {
        r: 'Cadeiras ao todo',
        d: [
          'Quantas cadeiras tem a última fila? São 14 aumentos de 2.',
          'A última tem 48. A média da primeira com a última é 34. Multiplique pelas 15 filas.',
        ],
        x: [
          'São 10 filas: 5, 7, 9… Quantas cadeiras ao todo?',
          '(5 + 23) × 10 ÷ 2 = 140',
          'A média da primeira com a última vale para todas as filas.',
        ],
        p: [
          'tabela',
          'Do começo ao fim',
          {
            i: 1,
            c: ['Passo', 'Conta', 'Valor'],
            l: [
              ['última fila', '20 + 14 × 2', '48'],
              ['média das filas', '(20 + 48) ÷ 2', '34'],
              ['15 filas', '15 × 34', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 467,
      j: 0,
      t: 'recorrencia',
      kind: 'numeric',
      q: 'Uma bola cai de 160 cm. Cada vez que bate no chão, sobe metade da altura anterior. Quantos centímetros ela sobe depois da quinta batida?',
      o: [],
      hint: 'Depois da primeira batida ela sobe 80 cm.',
      n: {
        r: 'Centímetros',
        d: [
          'Depois da primeira batida ela sobe 80 cm.',
          'Siga dividindo por 2: 80, 40, 20… até a quinta batida.',
        ],
        x: [
          'Um valor de 81 cai para um terço a cada mês. Quanto é depois de 3 meses?',
          '27, 9, 3',
          'Aqui cada passo multiplica pelo mesmo número.',
        ],
        p: [
          'colunas',
          'A altura de cada subida',
          { v: [80, 40, 20, 10], l: ['1ª', '2ª', '3ª', '4ª'], n: 'Falta a quinta.' },
        ],
      },
    },
    {
      i: 468,
      j: 0,
      t: 'recorrencia',
      kind: 'numeric',
      q: 'Pilhas de latas formam triângulos: 1, 3, 6, 10… A cada passo entra uma fila com uma lata a mais. Quantas latas tem o 12º triângulo?',
      o: [],
      hint: 'O 12º triângulo tem filas de 1, 2, 3… até 12.',
      n: {
        r: 'Latas',
        d: [
          'O 12º triângulo tem filas de 1, 2, 3… até 12.',
          'Some 1 + 2 + … + 12. O par 1 + 12 dá 13. Quantos pares há?',
        ],
        x: [
          'Quantas latas tem o 8º triângulo?',
          '4 pares de 9 = 36',
          'Dois triângulos iguais formam um retângulo de 8 por 9.',
        ],
        p: [
          'figura',
          'Monte o triângulo',
          {
            l: 'Triângulo',
            a: 1,
            z: 12,
            i: 3,
            fim: () => 12,
            v: (x) =>
              range(x)
                .flatMap((l) =>
                  range(l + 1).map((k) =>
                    qPonto(200 + 14 * (k - l / 2), 14 + 13.5 * l, 5.5, qCores[l % 2]),
                  ),
                )
                .join(''),
            n: (x) => 'Entrou uma fila com ' + x + '.',
          },
        ],
      },
    },
    {
      i: 469,
      j: 0,
      t: 'inducao',
      kind: 'justification',
      rubric: [
        'Identifica o termo novo.',
        'Usa a hipótese somente na soma antiga.',
        'Obtém a expressão para k+1.',
      ],
      q: 'A soma dos k primeiros números ímpares é k × k. Mostre que, com o próximo ímpar, a soma vira (k + 1) × (k + 1).',
      o: [],
      e: 'O termo novo é 2k+1. A soma fica k²+2k+1=(k+1)².',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
    {
      i: 397,
      j: 0,
      t: 'poligonos',
      kind: 'numeric',
      q: 'Qual é a soma dos ângulos internos de um polígono convexo com 8 lados?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 398,
      j: 0,
      t: 'poligonos',
      kind: 'numeric',
      q: 'Um robô anda reto e vira 40° em cada canto, sempre para o mesmo lado. Ele volta ao começo virado como saiu. Quantos lados tem o desenho?',
      o: [],
      hint: 'Quanto ele gira ao todo até ficar virado como saiu?',
      n: {
        r: 'Lados',
        d: [
          'Quanto ele gira ao todo até ficar virado como saiu?',
          'Gira 360°. Quantos giros de 40° cabem?',
        ],
        x: [
          'Um robô vira 30° em cada canto. Quantos lados tem o desenho?',
          '360 ÷ 30 = 12',
          'Em todo polígono convexo, os giros somam uma volta inteira.',
        ],
        p: [
          'figura',
          'Ande e vire',
          {
            l: 'Lados',
            a: 1,
            z: 9,
            i: 1,
            r: 9,
            v: (x) => {
              let X = 172,
                Y = 172,
                g = 0,
                s = ''
              for (let k = 0; k < x; k++) {
                const a = X + 56 * Math.cos(g),
                  b = Y - 56 * Math.sin(g)
                s += line(X, Y, a, b, qCores[k % 2], 5)
                X = a
                Y = b
                g += (2 * Math.PI) / 9
              }
              return s + qPonto(X, Y, 8)
            },
            n: (x) => 'Girou ' + 40 * x + '° até aqui.',
          },
        ],
      },
    },
    {
      i: 399,
      j: 0,
      t: 'poligonos',
      kind: 'numeric',
      q: 'Quantos graus mede cada ângulo de dentro de um polígono regular de 12 lados?',
      o: [],
      hint: 'O giro por fora em cada canto é 360 ÷ 12.',
      n: {
        r: 'Graus de cada ângulo',
        d: [
          'O giro por fora em cada canto é 360 ÷ 12.',
          'Por fora são 30°. Por dentro é o que falta para 180°.',
        ],
        x: [
          'Quanto mede cada ângulo de dentro de um pentágono regular?',
          '360 ÷ 5 = 72 → 180 − 72 = 108',
          'O de dentro e o de fora formam uma linha reta.',
        ],
        p: [
          'figura',
          'Mude o número de lados',
          {
            l: 'Lados',
            a: 3,
            z: 12,
            i: 3,
            r: 12,
            v: (x) =>
              qForma(
                range(x)
                  .map(
                    (k) =>
                      (200 + 82 * Math.sin((2 * k * Math.PI) / x)).toFixed(1) +
                      ',' +
                      (95 - 82 * Math.cos((2 * k * Math.PI) / x)).toFixed(1),
                  )
                  .join(' '),
              ),
            n: (x) => 'Giro por fora: 360 ÷ ' + x + ' = ' + qNum(360 / x, 1) + '°.',
          },
        ],
      },
    },
    {
      i: 400,
      j: 0,
      t: 'poligonos',
      kind: 'numeric',
      q: 'Duas retas paralelas são cortadas por outra. Dois ângulos na mesma posição medem 3x + 10 e 100 graus. Quanto vale x?',
      o: [],
      hint: 'Com retas paralelas, ângulos na mesma posição são iguais.',
      n: {
        r: 'Valor de x',
        d: [
          'Com retas paralelas, ângulos na mesma posição são iguais.',
          '3x + 10 = 100. Tire 10 dos dois lados e divida por 3.',
        ],
        x: [
          'Dois ângulos na mesma posição medem 2x + 20 e 80 graus. Quanto vale x?',
          '2x = 60 → x = 30',
          'Se as retas não fossem paralelas, os ângulos seriam diferentes.',
        ],
        p: [
          'figura',
          'A mesma posição nas duas retas',
          {
            v: () =>
              line(60, 60, 340, 60, qCores[0], 4) +
              line(60, 135, 340, 135, qCores[0], 4) +
              line(216, 14, 184, 180, qCores[2], 4) +
              qTexto(222, 48, '3x + 10', 'start') +
              qTexto(208, 124, '100°', 'start'),
            p: ['Os dois ângulos são iguais.', '3x + 10 = 100.', '3x = 90.'],
          },
        ],
      },
    },
    {
      i: 415,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Os ângulos de um triângulo estão na razão 2 : 3 : 4. Quantos graus mede o maior?',
      o: [],
      hint: 'Quantas partes iguais há em 2 + 3 + 4? E quanto somam os ângulos?',
      n: {
        r: 'O maior ângulo',
        d: [
          'Quantas partes iguais há em 2 + 3 + 4? E quanto somam os ângulos?',
          'São 9 partes em 180°. Cada uma tem 20°.',
        ],
        x: [
          'Os ângulos de um triângulo estão na razão 1 : 2 : 3. Qual é o maior?',
          '180 ÷ 6 = 30 → 3 × 30 = 90',
          'Ache uma parte. Depois multiplique.',
        ],
        p: [
          'partes',
          'Os 180° em nove partes',
          {
            n: 9,
            i: 0,
            r: 4,
            f: (k) =>
              k + (k === 1 ? ' parte: ' : ' partes: ') + (k === 4 ? qResposta() : 20 * k) + '°',
          },
        ],
      },
    },
    {
      i: 416,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Num piso, dois octógonos regulares e mais uma peça regular se encontram num ponto, sem sobra. Quantos lados tem a outra peça?',
      o: [],
      hint: 'Cada ângulo do octógono regular mede 135°. Quanto falta para 360°?',
      n: {
        r: 'Lados da outra peça',
        d: [
          'Cada ângulo do octógono regular mede 135°. Quanto falta para 360°?',
          'Faltam 360 − 270 = 90°. Que figura regular tem ângulos de 90°?',
        ],
        x: [
          'Num ponto se encontram dois ângulos de 120° e mais um. Quanto ele mede?',
          '360 − 240 = 120',
          'Para o piso não ter buraco, os ângulos num ponto somam 360°.',
        ],
        p: [
          'figura',
          'Dois octógonos lado a lado',
          {
            v: () => {
              const p = (cx) =>
                qForma(
                  range(8)
                    .map(
                      (j) =>
                        (cx + 62 * Math.cos(Math.PI / 8 + (j * Math.PI) / 4)).toFixed(1) +
                        ',' +
                        (75 + 62 * Math.sin(Math.PI / 8 + (j * Math.PI) / 4)).toFixed(1),
                    )
                    .join(' '),
                  qCores[0],
                )
              return p(142.7) + p(257.3) + qPonto(200, 98.7, 6) + qTexto(200, 128, '?')
            },
            p: ['135 + 135 = 270°.', '360 − 270 = 90°.'],
          },
        ],
      },
    },
    {
      i: 417,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Num círculo, um ângulo com a ponta no centro mede 100°. Outro olha para o mesmo arco, mas com a ponta na borda. Quantos graus ele mede?',
      o: [],
      hint: 'Mexa a ponta pela borda. O ângulo muda?',
      n: {
        r: 'Graus na borda',
        d: [
          'Mexa a ponta pela borda. O ângulo muda?',
          'Ele é sempre metade do ângulo do centro que olha para o mesmo arco.',
        ],
        x: [
          'O ângulo do centro mede 140°. Quanto mede o da borda, para o mesmo arco?',
          '140 ÷ 2 = 70',
          'Se o arco é meia volta, o da borda é sempre 90°.',
        ],
        p: [
          'figura',
          'Mexa a ponta pela borda',
          {
            l: 'Posição',
            a: 0,
            z: 6,
            i: 0,
            r: 3,
            v: (x) => {
              const q = (g, r = 78) => [
                  200 + r * Math.sin((g * Math.PI) / 180),
                  95 - r * Math.cos((g * Math.PI) / 180),
                ],
                a = q(130),
                b = q(230),
                d = q(-60 + 20 * x)
              return (
                qRoda(200, 95, 78, qCores[4]) +
                line(200, 95, a[0], a[1], qCores[0], 4) +
                line(200, 95, b[0], b[1], qCores[0], 4) +
                line(d[0], d[1], a[0], a[1], qCores[2], 3) +
                line(d[0], d[1], b[0], b[1], qCores[2], 3) +
                qPonto(d[0], d[1], 7) +
                qTexto(200, 128, '100°')
              )
            },
            n: 'O ângulo rosa olha sempre para o mesmo arco.',
          },
        ],
      },
    },
    {
      i: 418,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Num pentágono regular, uma diagonal corta fora um triângulo de dois lados iguais. Quantos graus mede cada ângulo pequeno desse triângulo?',
      o: [],
      hint: 'Cada ângulo do pentágono regular mede 108°. Ele é o ângulo grande do triângulo.',
      n: {
        r: 'Cada ângulo pequeno',
        d: [
          'Cada ângulo do pentágono regular mede 108°. Ele é o ângulo grande do triângulo.',
          'Sobram 180 − 108 = 72° para dois ângulos iguais.',
        ],
        x: [
          'Num hexágono regular, os ângulos medem 120°. Quanto medem os ângulos pequenos do triângulo cortado?',
          '(180 − 120) ÷ 2 = 30',
          'Dois lados iguais fazem dois ângulos iguais.',
        ],
        p: [
          'figura',
          'O pentágono e a diagonal',
          {
            v: () => {
              const q = range(5).map((k) => [
                200 + 82 * Math.sin((2 * k * Math.PI) / 5),
                98 - 82 * Math.cos((2 * k * Math.PI) / 5),
              ])
              return (
                qForma(q.map((a) => a.map((b) => b.toFixed(1)).join(',')).join(' ')) +
                line(q[4][0], q[4][1], q[1][0], q[1][1], qCores[2], 4) +
                qTexto(200, 44, '108°') +
                qTexto(158, 68, '?') +
                qTexto(242, 68, '?')
              )
            },
            p: ['Os três ângulos somam 180°.', '180 − 108 = 72°.', '72° divididos em dois iguais.'],
          },
        ],
      },
    },
    {
      i: 419,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'Uma fatia de círculo tem raio 10 e ângulo de 90°. A área é um número vezes π. Qual é esse número?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 420,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'Uma pista em curva é um arco de 60° num círculo de raio 9 m. O comprimento é um número vezes π. Qual é esse número?',
      o: [],
      hint: 'O contorno inteiro é 2 × π × 9 = 18π.',
      n: {
        r: 'Número que multiplica π',
        d: [
          'O contorno inteiro é 2 × π × 9 = 18π.',
          '60° é uma parte de 360°. Quantas vezes 60 cabe em 360?',
        ],
        x: [
          'Um arco de 90° está num círculo de raio 8. Qual é o comprimento, em π?',
          '16π ÷ 4 = 4π',
          'O arco é a mesma parte do contorno que o ângulo é da volta.',
        ],
        p: [
          'partes',
          'A volta em arcos de 60°',
          {
            n: 6,
            i: 0,
            r: 1,
            f: (k) =>
              k + (k === 1 ? ' arco: ' : ' arcos: ') + (k === 1 ? qResposta() : 3 * k) + 'π',
          },
        ],
      },
    },
    {
      i: 421,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'De uma chapa quadrada de lado 10 cm, corta-se o maior círculo possível. Com π = 3,14, quantos cm² de chapa sobram?',
      o: [],
      hint: 'O círculo encosta nos quatro lados. Qual é o raio?',
      n: {
        r: 'Sobra em cm²',
        d: [
          'O círculo encosta nos quatro lados. Qual é o raio?',
          'O raio é 5. A área do círculo é 3,14 × 25 = 78,5. Tire da chapa.',
        ],
        x: [
          'Num quadrado de lado 4 corta-se o maior círculo. Quanto sobra, com π = 3,14?',
          '16 − 12,56 = 3,44',
          'Sobra sempre perto de um quinto do quadrado.',
        ],
        p: [
          'figura',
          'A chapa e o corte',
          {
            v: () =>
              qForma('120,15 280,15 280,175 120,175', qCores[2]) +
              '<circle cx="200" cy="95" r="80" fill="#fff" stroke="' +
              qCores[0] +
              '" stroke-width="3"/>' +
              line(200, 95, 280, 95, qCores[0], 3) +
              qTexto(238, 86, '5') +
              qTexto(110, 100, '10', 'end'),
            p: ['Chapa: 10 × 10 = 100 cm².', 'Círculo: 3,14 × 5 × 5 = 78,5 cm².'],
          },
        ],
      },
    },
    {
      i: 422,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'Uma roda de bicicleta tem 70 cm de diâmetro. Com π = 3,14, quantos metros a bicicleta anda em 300 voltas da roda?',
      o: [],
      hint: 'Em uma volta, a roda anda o tamanho do seu contorno.',
      n: {
        r: 'Metros',
        d: [
          'Em uma volta, a roda anda o tamanho do seu contorno.',
          'Uma volta: 3,14 × 70 = 219,8 cm. São 300 voltas. Passe para metros.',
        ],
        x: [
          'Uma roda de 50 cm de diâmetro dá 200 voltas. Quantos metros anda, com π = 3,14?',
          '157 cm × 200 = 314 m',
          'Cada volta anda um contorno.',
        ],
        p: [
          'tabela',
          'De uma volta a trezentas',
          {
            i: 1,
            c: ['Voltas', 'Conta', 'Centímetros'],
            l: [
              ['1', '3,14 × 70', '219,8'],
              ['100', '219,8 × 100', '21.980'],
              ['300', '21.980 × 3', '65.940'],
            ],
            n: 'Falta passar para metros.',
          },
        ],
      },
    },
    {
      i: 441,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Um retângulo tem um lado 25 e diagonal 65. Qual é o outro lado?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 442,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Um telhado visto de frente é um triângulo com dois lados de 13 m e base de 10 m. Quantos metros tem a altura?',
      o: [],
      hint: 'A altura divide a base em duas partes iguais.',
      n: {
        r: 'Altura em metros',
        d: [
          'A altura divide a base em duas partes iguais.',
          'Metade da base é 5. Então altura² = 13² − 5² = 169 − 25.',
        ],
        x: [
          'Um triângulo tem dois lados de 5 e base de 6. Qual é a altura?',
          '25 − 9 = 16 → 4',
          'A altura forma dois triângulos com ângulo reto.',
        ],
        p: [
          'figura',
          'O telhado',
          {
            v: () =>
              qForma('80,155 200,20 320,155') +
              line(200, 20, 200, 155, qCores[2], 4) +
              qTexto(126, 82, '13', 'end') +
              qTexto(274, 82, '13', 'start') +
              qTexto(140, 175, '5') +
              qTexto(260, 175, '5') +
              qTexto(210, 105, qResposta(), 'start'),
            p: ['Metade da base: 10 ÷ 2 = 5.', '13² − 5² = 169 − 25 = 144.'],
          },
        ],
      },
    },
    {
      i: 443,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Um ponto está a 13 cm do centro de um círculo de raio 5 cm. Uma reta sai dele e só encosta na borda. Quantos centímetros há do ponto até onde ela encosta?',
      o: [],
      hint: 'Onde a reta encosta, ela forma um ângulo reto com o raio.',
      n: {
        r: 'Centímetros',
        d: [
          'Onde a reta encosta, ela forma um ângulo reto com o raio.',
          'O lado maior é 13 e um dos outros é 5. Faça 169 − 25.',
        ],
        x: [
          'Um ponto está a 10 do centro de um círculo de raio 6. Quanto mede a reta até encostar?',
          '100 − 36 = 64 → 8',
          'O raio e a reta que encosta sempre formam um ângulo reto.',
        ],
        p: [
          'figura',
          'A reta que só encosta',
          {
            v: () => {
              const g = Math.acos(5 / 13),
                X = 110 + 60 * Math.cos(g),
                Y = 100 - 60 * Math.sin(g)
              return (
                qRoda(110, 100, 60, qCores[1]) +
                line(110, 100, 266, 100, qCores[0], 4) +
                line(110, 100, X, Y, qCores[1], 4) +
                line(X, Y, 266, 100, qCores[2], 4) +
                qPonto(266, 100, 7) +
                qPonto(X, Y, 5, qCores[0]) +
                qTexto(200, 120, '13') +
                qTexto(112, 68, '5', 'end') +
                qTexto(212, 62, qResposta())
              )
            },
            p: ['O raio e a reta fazem 90°.', '13² − 5² = 144.'],
          },
        ],
      },
    },
    {
      i: 444,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Dois postes têm 3 m e 8 m de altura e estão a 12 m um do outro. Um cabo esticado liga os dois topos. Quantos metros ele tem?',
      o: [],
      hint: 'Qual é a diferença entre as alturas?',
      n: {
        r: 'Metros de cabo',
        d: [
          'Qual é a diferença entre as alturas?',
          'São 5 m de diferença e 12 m no chão. Some os quadrados: 25 + 144.',
        ],
        x: [
          'Dois postes de 2 m e 5 m estão a 4 m um do outro. Quanto mede o cabo?',
          '9 + 16 = 25 → 5 m',
          'Os lados do ângulo reto são a distância no chão e a diferença das alturas.',
        ],
        p: [
          'figura',
          'Os dois postes',
          {
            v: () =>
              line(70, 165, 330, 165, qCores[4], 4) +
              line(90, 165, 90, 117, qCores[0], 6) +
              line(300, 165, 300, 37, qCores[0], 6) +
              line(90, 117, 300, 37, qCores[2], 4) +
              line(90, 117, 300, 117, qCores[4], 2) +
              qTexto(80, 145, '3', 'end') +
              qTexto(310, 145, '3', 'start') +
              qTexto(310, 82, '5', 'start') +
              qTexto(195, 134, '12') +
              qTexto(180, 68, qResposta()),
            p: ['Diferença das alturas: 8 − 3 = 5.', '5² + 12² = 169.'],
          },
        ],
      },
    },
    {
      i: 471,
      j: 0,
      t: 'trigonometria',
      kind: 'numeric',
      q: 'Um triângulo tem lados de 8 m e 14 m, com um ângulo de 30° entre eles. O seno de 30° é 0,5. Qual é a área, em metros quadrados?',
      o: [],
      hint: 'O seno diz a altura: lado inclinado × seno. Quanto é 8 × 0,5?',
      n: {
        r: 'Área em m²',
        d: [
          'O seno diz a altura: lado inclinado × seno. Quanto é 8 × 0,5?',
          'A altura é 4 m e a base, 14 m. Área do triângulo é base × altura ÷ 2.',
        ],
        x: [
          'Um triângulo tem lados 6 e 9 com 30° entre eles. Qual é a área?',
          'altura 6 × 0,5 = 3 → 9 × 3 ÷ 2 = 13,5',
          'O seno troca o lado inclinado pela altura.',
        ],
        p: [
          'figura',
          'O triângulo e a altura',
          {
            v: () =>
              qForma('70,150 322,150 194.7,78') +
              line(194.7, 78, 194.7, 150, qCores[2], 3) +
              qTexto(120, 104, '8 m', 'end') +
              qTexto(205, 170, '14 m') +
              qTexto(106, 144, '30°', 'start') +
              qTexto(204, 120, 'altura', 'start'),
            p: ['Altura: 8 × 0,5 = 4 m.', 'Base × altura: 14 × 4 = 56.'],
          },
        ],
      },
    },
    {
      i: 472,
      j: 0,
      t: 'trigonometria',
      kind: 'numeric',
      q: 'De um ponto a 20 m de um prédio, no chão, vê-se o topo num ângulo de 35°. A tangente de 35° é perto de 0,7. Quantos metros tem o prédio?',
      o: [],
      hint: 'Tangente é a altura dividida pela distância no chão.',
      n: {
        r: 'Altura em metros',
        d: [
          'Tangente é a altura dividida pela distância no chão.',
          'Altura ÷ 20 = 0,7. Quanto é a altura?',
        ],
        x: [
          'A 10 m de uma árvore, a tangente do ângulo até o topo é 1,2. Qual é a altura?',
          '10 × 1,2 = 12 m',
          'A tangente diz quanto sobe a cada 1 m no chão.',
        ],
        p: [
          'figura',
          'Afaste-se do prédio',
          {
            l: 'Distância',
            a: 0,
            z: 20,
            d: 5,
            i: 5,
            r: 20,
            w: (x) => x + ' m',
            v: (x) =>
              line(40, 165, 360, 165, qCores[4], 4) +
              (x
                ? line(60, 165, 60 + 13 * x, 165 - 7.5 * x, qCores[2], 3) +
                  line(60 + 13 * x, 165, 60 + 13 * x, 165 - 7.5 * x, qCores[0], 6)
                : '') +
              qTexto(50, 158, '35°', 'end'),
            n: (x) =>
              'A ' +
              x +
              ' m, a linha está a ' +
              (x === 20 ? qResposta() : qNum(0.7 * x)) +
              ' m de altura.',
          },
        ],
      },
    },
    {
      i: 473,
      j: 0,
      t: 'trigonometria',
      kind: 'numeric',
      q: 'Um triângulo tem lados de 5 cm e 8 cm, com um ângulo de 60° entre eles. O cosseno de 60° é 0,5. Quantos centímetros tem o terceiro lado?',
      o: [],
      hint: 'Comece como no ângulo reto: 5² + 8² = 89. Como o ângulo é menor que 90°, falta tirar uma parte.',
      n: {
        r: 'Terceiro lado',
        d: [
          'Comece como no ângulo reto: 5² + 8² = 89. Como o ângulo é menor que 90°, falta tirar uma parte.',
          'Tire 2 × 5 × 8 × 0,5 = 40. Sobra 49. Qual é a raiz?',
        ],
        x: [
          'Lados 3 e 5, com ângulo de cosseno −0,5 entre eles. Qual é o terceiro lado?',
          '9 + 25 + 15 = 49 → 7',
          'Essa é a lei dos cossenos. Com 90°, a parte que sai é zero.',
        ],
        p: [
          'tabela',
          'A lei dos cossenos',
          {
            i: 1,
            c: ['Parte', 'Conta', 'Valor'],
            l: [
              ['quadrados', '25 + 64', '89'],
              ['o que sai', '2 × 5 × 8 × 0,5', '40'],
              ['quadrado do lado', '89 − 40', '49'],
              ['lado', 'raiz de 49', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 474,
      j: 0,
      t: 'trigonometria',
      kind: 'numeric',
      q: 'Num porto, a altura da água em metros é 3 + 2 × seno de um ângulo que cresce com o tempo. O seno vai de −1 a 1. Qual é a maior altura da água?',
      o: [],
      hint: 'A altura é maior quando o seno é maior.',
      n: {
        r: 'Maior altura',
        d: ['A altura é maior quando o seno é maior.', 'O maior seno é 1. Calcule 3 + 2 × 1.'],
        x: [
          'Uma onda é 10 + 4 × seno. Entre que valores ela varia?',
          'de 10 − 4 = 6 até 10 + 4 = 14',
          'O número somado é o meio. O que multiplica diz quanto sobe e desce.',
        ],
        p: [
          'grafico',
          'A altura da água',
          {
            x: [0, 360, 45],
            y: [0, 6, 1],
            i: 0,
            r: 90,
            lx: 'Ângulo',
            f: [[(x) => 3 + 2 * Math.sin((x * Math.PI) / 180), 'metros']],
          },
        ],
      },
    },
    {
      i: 335,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Uma construção tem três colunas de alturas 5, 6 e 7, todas apoiadas na mesa e completas. Quantos cubinhos há?',
      o: [],
      hint: 'Diferencie cubos, faces e vistas; confira o que pode ficar escondido.',
    },
    {
      i: 336,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Um cubo de 3 × 3 × 3 cubinhos recebe três furos retos, um em cada direção, bem no centro das faces. Quantos cubinhos sobram?',
      o: [],
      hint: 'Um furo atravessa 3 cubinhos. Os três furos passam pelo mesmo cubinho do centro.',
      n: {
        r: 'Cubinhos que sobram',
        d: [
          'Um furo atravessa 3 cubinhos. Os três furos passam pelo mesmo cubinho do centro.',
          'O primeiro furo tira 3. Cada um dos outros tira só mais 2.',
        ],
        x: [
          'Num cubo de 5 × 5 × 5, um furo reto no centro tira quantos cubinhos?',
          '5',
          'O furo tira uma fila inteira.',
        ],
        p: [
          'tabela',
          'Um furo de cada vez',
          {
            i: 1,
            c: ['Furo', 'Tira', 'Sobram'],
            l: [
              ['antes', '', '27'],
              ['1º', '3', '24'],
              ['2º', '2', '22'],
              ['3º', '2', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 337,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Uma caixa fechada mede 5 cm por 4 cm por 3 cm. Quantos cm² de papel cobrem todas as faces, sem sobrepor?',
      o: [],
      hint: 'A caixa tem três pares de faces iguais.',
      n: {
        r: 'Papel em cm²',
        d: [
          'A caixa tem três pares de faces iguais.',
          'As faces têm 5 × 4, 5 × 3 e 4 × 3. Some as três áreas e dobre.',
        ],
        x: [
          'Quanto papel cobre um cubo de aresta 2 cm?',
          '6 × 4 = 24 cm²',
          'Volume é o que cabe dentro. Papel é o que cobre por fora.',
        ],
        p: [
          'tabela',
          'Três pares de faces',
          {
            i: 1,
            c: ['Face', 'Área', 'O par'],
            l: [
              ['5 × 4', '20', '40'],
              ['5 × 3', '15', '30'],
              ['4 × 3', '12', '24'],
              ['todas', '', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 338,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'De uma folha de 20 cm por 20 cm cortam-se quadrados de 4 cm nos quatro cantos. Dobrando, ela vira uma caixa sem tampa. Quantos cm³ cabem nela?',
      o: [],
      hint: 'Quanto mede o fundo da caixa? O corte sai dos dois lados.',
      n: {
        r: 'cm³ que cabem',
        d: [
          'Quanto mede o fundo da caixa? O corte sai dos dois lados.',
          'O fundo tem 12 cm por 12 cm e a altura é 4 cm.',
        ],
        x: [
          'Uma folha de 10 por 10 perde quadrados de 2 nos cantos. Quanto cabe na caixa?',
          '6 × 6 × 2 = 72',
          'O tamanho do corte vira a altura.',
        ],
        p: [
          'figura',
          'Mude o corte',
          {
            l: 'Corte',
            a: 1,
            z: 9,
            i: 1,
            r: 4,
            w: (x) => x + ' cm',
            v: (x) =>
              qForma('120,15 280,15 280,175 120,175', qCores[4]) +
              [
                [120, 15],
                [280 - 8 * x, 15],
                [120, 175 - 8 * x],
                [280 - 8 * x, 175 - 8 * x],
              ]
                .map(([a, b]) => qCaixa(a, b, 8 * x, 8 * x, qCores[2], 0.7))
                .join('') +
              qCaixa(120 + 8 * x, 15 + 8 * x, 160 - 16 * x, 160 - 16 * x, qCores[1], 0.5) +
              qTexto(110, 100, '20', 'end'),
            n: (x) => 'Fundo: ' + (20 - 2 * x) + ' por ' + (20 - 2 * x) + '. Altura: ' + x + '.',
          },
        ],
      },
    },
    {
      i: 437,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Uma pirâmide tem área da base 90 e altura 2. Qual é seu volume?',
      o: [],
      hint: 'Identifique base, altura perpendicular e a grandeza pedida.',
    },
    {
      i: 438,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Um copo em cone cheio enche um terço de um copo reto de mesma boca e mesma altura. O cone leva 150 mL. Quantos mililitros leva o copo reto?',
      o: [],
      hint: 'Quantos cones cheios são precisos para encher o copo reto?',
      n: {
        r: 'Mililitros',
        d: ['Quantos cones cheios são precisos para encher o copo reto?', 'São 3 cones de 150 mL.'],
        x: [
          'Um cilindro leva 900 mL. Quanto leva um cone de mesma base e altura?',
          '900 ÷ 3 = 300 mL',
          'Vale também para a pirâmide e a caixa de mesma base.',
        ],
        p: [
          'figura',
          'Despeje os cones',
          {
            l: 'Cones',
            a: 0,
            z: 3,
            i: 0,
            r: 3,
            v: (x) =>
              qForma('60,30 140,30 100,160', qCores[2]) +
              qCaixa(230, 160 - (130 * x) / 3, 80, (130 * x) / 3, qCores[0], 0.6) +
              line(230, 30, 230, 160, qCores[0], 4) +
              line(310, 30, 310, 160, qCores[0], 4) +
              line(230, 160, 310, 160, qCores[0], 4) +
              qTexto(100, 22, '150 mL'),
            n: (x) => (x === 3 ? 'O copo reto está cheio.' : 'O copo reto ainda tem espaço.'),
          },
        ],
      },
    },
    {
      i: 439,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Um aquário tem base de 50 cm por 20 cm. Uma pedra afunda e a água sobe 3 cm, sem derramar. Quantos cm³ tem a pedra?',
      o: [],
      hint: 'A água que subiu ocupa o mesmo espaço da pedra.',
      n: {
        r: 'cm³ da pedra',
        d: [
          'A água que subiu ocupa o mesmo espaço da pedra.',
          'Ela forma uma caixa de 50 por 20 por 3.',
        ],
        x: [
          'Num tanque de base 30 × 10, uma peça faz a água subir 2 cm. Qual é o volume dela?',
          '30 × 10 × 2 = 600 cm³',
          'Funciona até para formas sem fórmula.',
        ],
        p: [
          'figura',
          'Ponha a pedra na água',
          {
            l: 'Subiu',
            a: 0,
            z: 3,
            i: 0,
            r: 3,
            w: (x) => x + ' cm',
            v: (x) =>
              qCaixa(90, 85 - 10 * x, 220, 85 + 10 * x, qCores[0], 0.3) +
              line(90, 20, 90, 170, qCores[4], 4) +
              line(310, 20, 310, 170, qCores[4], 4) +
              line(90, 170, 310, 170, qCores[4], 4) +
              line(90, 85, 310, 85, qCores[4], 2) +
              (x === 3 ? qForma('160,168 175,125 215,110 250,135 245,168', qCores[3]) : '') +
              qTexto(200, 188, 'base de 50 cm por 20 cm'),
            n: (x) =>
              x === 3
                ? 'A pedra está toda dentro da água.'
                : 'A linha cinza marca a água de antes.',
          },
        ],
      },
    },
    {
      i: 440,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Um sólido tem 12 faces, todas pentágonos. Cada aresta pertence a duas faces. Quantas arestas ele tem?',
      o: [],
      hint: 'Conte os lados de todas as faces, como se estivessem soltas.',
      n: {
        r: 'Arestas',
        d: [
          'Conte os lados de todas as faces, como se estivessem soltas.',
          'São 12 × 5 = 60 lados. Cada aresta junta dois deles.',
        ],
        x: [
          'Um sólido tem 8 faces triangulares. Quantas arestas tem?',
          '8 × 3 ÷ 2 = 12',
          'No sólido montado, dois lados viram uma aresta.',
        ],
        p: [
          'tabela',
          'Das faces às arestas',
          {
            i: 1,
            c: ['Passo', 'Conta', 'Valor'],
            l: [
              ['lados soltos', '12 × 5', '60'],
              ['arestas', '60 ÷ 2', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 475,
      j: 0,
      t: 'analitica3d',
      kind: 'numeric',
      q: 'Um ponto anda t na direção x, 2t na direção y e 3t na direção z. Quando x + y + z = 30, quanto vale t?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 476,
      j: 0,
      t: 'analitica3d',
      kind: 'numeric',
      q: 'Um drone voa 4 m para o leste, 4 m para o norte e sobe 7 m. A quantos metros ele está do ponto de partida, em linha reta?',
      o: [],
      hint: 'Some os quadrados dos três trechos.',
      n: {
        r: 'Metros',
        d: ['Some os quadrados dos três trechos.', '16 + 16 + 49 = 81. Qual é a raiz?'],
        x: [
          'Um drone anda 1 m, 2 m e sobe 2 m. A que distância está?',
          '1 + 4 + 4 = 9 → 3',
          'É a mesma regra do triângulo reto, com uma medida a mais.',
        ],
        p: [
          'figura',
          'O voo do drone',
          {
            v: () =>
              line(110, 150, 190, 170, qCores[0], 4) +
              line(190, 170, 250, 130, qCores[1], 4) +
              line(250, 130, 250, 20, qCores[3], 4) +
              line(110, 150, 250, 20, qCores[2], 4) +
              qPonto(250, 20, 8) +
              qPonto(110, 150, 6, qCores[0]) +
              qTexto(142, 180, '4 leste') +
              qTexto(232, 168, '4 norte', 'start') +
              qTexto(260, 82, '7 para cima', 'start') +
              qTexto(168, 80, qResposta(), 'end'),
            p: ['4² + 4² = 32.', '32 + 7² = 32 + 49 = 81.'],
          },
        ],
      },
    },
    {
      i: 477,
      j: 0,
      t: 'analitica3d',
      kind: 'numeric',
      q: 'Numa caixa de 3 cm por 5 cm por 6 cm, uma formiga anda pelas faces de um canto até o canto oposto. Quantos centímetros tem o menor caminho?',
      o: [],
      hint: 'Abra duas faces vizinhas no mesmo plano. O caminho vira uma linha reta.',
      n: {
        r: 'Centímetros',
        d: [
          'Abra duas faces vizinhas no mesmo plano. O caminho vira uma linha reta.',
          'Junte os lados 3 e 5: a reta anda 8 para o lado e 6 para cima. Some os quadrados.',
        ],
        x: [
          'Num cubo de aresta 1, o menor caminho pelas faces até o canto oposto tem quadrado igual a quanto?',
          '(1 + 1)² + 1² = 5',
          'Abrir as faces transforma a dobra numa reta.',
        ],
        p: [
          'figura',
          'Escolha as faces que se abrem',
          {
            l: 'Jeito',
            a: 1,
            z: 3,
            i: 3,
            r: 1,
            w: (x) => x + 'º',
            v: (x) => {
              const [a, b, h] = [
                  [3, 5, 6],
                  [3, 6, 5],
                  [5, 6, 3],
                ][x - 1],
                e = 14,
                X = 200 - ((a + b) * e) / 2,
                Y = 150,
                P = (p, q) => X + p * e + ',' + (Y - q * e)
              return (
                qForma(P(0, 0) + ' ' + P(a, 0) + ' ' + P(a, h) + ' ' + P(0, h), qCores[0]) +
                qForma(P(a, 0) + ' ' + P(a + b, 0) + ' ' + P(a + b, h) + ' ' + P(a, h), qCores[1]) +
                line(X, Y, X + (a + b) * e, Y - h * e, qCores[2], 4) +
                qTexto(X + (a * e) / 2, 170, a) +
                qTexto(X + (a + b / 2) * e, 170, b) +
                qTexto(X - 8, Y - (h * e) / 2 + 5, h, 'end')
              )
            },
            n: (x) => 'O quadrado do caminho é ' + [100, 106, 130][x - 1] + '.',
          },
        ],
      },
    },
    {
      i: 478,
      j: 0,
      t: 'analitica3d',
      kind: 'numeric',
      q: 'Uma esfera tem centro em (0, 0, 0) e raio 7. O ponto (2, 3, z) está na superfície, com z positivo. Quanto vale z?',
      o: [],
      hint: 'Todo ponto da superfície está a 7 do centro. Some os quadrados das três medidas.',
      n: {
        r: 'Valor de z',
        d: [
          'Todo ponto da superfície está a 7 do centro. Some os quadrados das três medidas.',
          '4 + 9 + z² = 49. Quanto vale z²?',
        ],
        x: [
          'Uma esfera de raio 3 passa por (1, 2, z). Quanto vale z positivo?',
          '9 − 1 − 4 = 4 → 2',
          'É a regra da distância com três medidas.',
        ],
        p: [
          'teste',
          'Teste uma altura',
          {
            l: 'z',
            a: 0,
            z: 7,
            i: 1,
            u: 1,
            f: (x) => '4 + 9 + ' + x * x + ' = ' + (13 + x * x),
            n: 'Precisa dar 7 × 7 = 49.',
          },
        ],
      },
    },
    {
      i: 193,
      j: 0,
      t: 'oficina-pecas',
      kind: 'numeric',
      q: 'As quatro peças têm 3, 3, 1 e 5 cubinhos. Quantos cubinhos são ao todo?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 193,
      j: 1,
      t: 'oficina-pecas',
      kind: 'pieces',
      q: 'Cubra o alvo com todas as peças, sem sobreposição e sem espaços vazios.',
      o: [],
      hint: 'Procure os cantos e as bordas do alvo.',
    },
    {
      i: 193,
      j: 2,
      t: 'oficina-pecas',
      kind: 'justification',
      rubric: [
        'Constrói ou descreve dois exemplos válidos.',
        'Confere a mesma projeção frontal.',
        'Aponta uma informação que distingue os exemplos.',
      ],
      q: 'Duas construções diferentes podem ter a mesma vista de frente? Mostre um exemplo e diga qual outra informação ajudaria a distingui-las.',
      o: [],
      e: 'Sim. Uma fileira de dois cubos e duas fileiras idênticas colocadas uma atrás da outra têm a mesma vista frontal de altura um. Uma vista superior ou lateral pode revelar a profundidade.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      limit: 4000,
    },
  ],
  roundGroups = [
    ['Códigos e filas', [0, 1, 2], [3, 4], [5, 6, 7]],
    ['Saldos e parcelas', [8, 9, 10, 11], [12, 13], [14, 15]],
    ['Lotes e embalagens', [16, 17, 18], [19, 20], [21, 22, 23]],
    ['Restos e intervalos', [24, 25, 26, 27], [28, 29], [30, 31, 32]],
    ['Turnos e ciclos', [33, 34, 35, 36], [37, 38, 39, 40], [41, 42, 43, 44]],
    ['Medidas e limites', [45, 46, 47], [48, 49], [50, 51, 52]],
    ['Variações de preço', [53, 54, 55], [56, 57], [58, 59, 60]],
    ['Mapas e ampliações', [61, 62, 63], [64, 65], [66, 67, 68]],
    ['Pisos e recortes', [69, 70, 71, 72], [73, 74, 75, 76], [77]],
    ['Dados sem duplicação', [78, 79, 80], [81, 82], [83, 84, 85]],
    ['Pares e escolhas', [86, 87, 88, 89], [90, 91], [92, 93]],
    ['Distribuição de carga', [94, 95, 96, 97], [98, 99], [100, 101]],
    ['Chance sem reposição', [102, 103], [104, 105], [106]],
    ['Regras e argumentos', [107], [108], [109]],
    ['Rotas e distâncias', [110, 111, 112], [113, 114, 115, 116], [117, 118, 119, 120]],
    ['Tarifas e funções', [121, 122, 123], [124, 125], [126, 127, 128]],
    ['Equações e ingressos', [129, 130, 131, 132], [133, 134], [135, 136]],
    ['Raízes e estimativas', [137, 138, 139], [140, 141], [142, 143, 144]],
    ['Regras algébricas', [145, 146, 147, 148], [149, 150], [151, 152]],
    ['Padrões e provas', [153], [154, 155, 156, 157], [158]],
    ['Ângulos internos', [159, 160, 161], [162, 163], [164, 165, 166]],
    ['Setores circulares', [167], [168, 169], [170]],
    ['Diagonais e áreas', [171, 172, 173, 174], [175, 176], [177, 178]],
    ['Volume e posição', [179, 180, 181, 182], [183, 184, 185, 186], [187, 188, 189, 190]],
    ['Oficina 3D', [191], [192], [193]],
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
      ],
    },
    {
      id: 'p2',
      nome: 'Peça 2',
      cor: '#1b5cf3',
      celulas: [
        [0, 0, 0],
        [0, 1, 0],
        [1, 1, 0],
      ],
    },
    { id: 'p3', nome: 'Peça 3', cor: '#a34a00', celulas: [[0, 0, 0]] },
    {
      id: 'p4',
      nome: 'Peça 4',
      cor: '#7036a7',
      celulas: [
        [0, 1, 0],
        [1, 0, 0],
        [1, 1, 0],
        [2, 0, 0],
        [2, 0, 1],
      ],
    },
  ],
  bridges = [
    [
      'O painel chama 18 senhas. A sua é a 5ª do início e a de Debinha é a 4ª do fim. Quantas senhas há entre vocês?',
      '9',
      '10',
      'Debinha ocupa a posição 15. Entre 5 e 15 ficam as posições de 6 a 14.',
    ],
    [
      'Dois reparos de mesmo preço e uma taxa de R$ 18 custaram R$ 94. Quanto custou cada reparo?',
      'R$ 38',
      'R$ 29',
      'Sem a taxa, os dois reparos custaram R$ 76 juntos.',
    ],
    [
      'Para despachar 85 livros em caixas de até 12, quantas caixas são necessárias no mínimo?',
      '8',
      '7',
      'Sete caixas levam 84 livros. O último também precisa de embalagem.',
    ],
    [
      'Duas linhas partem juntas às 8h. Os ônibus saem a cada 12 e 20 minutos. Quando voltarão a sair juntos pela primeira vez?',
      '9h',
      '8h32',
      'O primeiro múltiplo positivo comum a 12 e 20 é 60.',
    ],
    [
      'Uma reunião começa às 14h40 e dura 65 minutos. Por quantos minutos passa das 15h?',
      '45 min',
      '25 min',
      'Os primeiros 20 minutos levam até as 15h, restando 45.',
    ],
    [
      'Uma prateleira suporta 4 kg e já tem 3.280 g. Posso acrescentar um pacote de 750 g?',
      'Não',
      'Sim',
      'Com o pacote, a carga chega a 4.030 g e excede o limite em 30 g.',
    ],
    [
      'Um serviço de R$ 200 sobe 10% e depois recebe desconto de 10%. Qual é o preço final?',
      'R$ 198',
      'R$ 200',
      'O aumento é de R$ 20 e o desconto sobre R$ 220 é de R$ 22.',
    ],
    [
      'Ao ampliar uma planta, todos os comprimentos triplicam. Uma sala ocupava 4 cm² no papel. Qual será a nova área desenhada?',
      '36 cm²',
      '12 cm²',
      'A largura e o comprimento triplicam, então a área fica nove vezes maior.',
    ],
    [
      'Um piso de 6 m por 5 m tem um recorte de 2 m por 2 m para um jardim. Qual área receberá placas?',
      '26 m²',
      '22 m²',
      'Retiram-se os 4 m² do jardim dos 30 m² do piso inteiro.',
    ],
    [
      'Entre os participantes, 24 usam o site, 17 usam o aplicativo e 9 usam ambos. Quantos usam ao menos um dos dois?',
      '32',
      '41',
      'Ao somar 24 e 17, os nove usuários em comum aparecem duas vezes.',
    ],
    [
      'Há 4 materiais e 3 acabamentos para um móvel. Duas combinações são incompatíveis. Quantas opções restam?',
      '10',
      '5',
      'Dos 12 pares possíveis, dois foram excluídos.',
    ],
    [
      'Há 4 balcões de atendimento. A partir de quantas pessoas distribuídas entre eles é inevitável ter ao menos 5 em um balcão?',
      '17',
      '16',
      'Com quatro por balcão cabem 16. A próxima pessoa força um grupo de cinco.',
    ],
    [
      'Há 4 fichas premiadas e 2 comuns. Ao tirar duas sem devolver a primeira, qual é a chance de ambas serem premiadas?',
      '2/5',
      '4/9',
      'A chance é 4/6 na primeira retirada e 3/5 na segunda, se a primeira foi premiada.',
    ],
    [
      'Todo pedido enviado tem um código. Um pedido já tem código. Isso garante que foi enviado?',
      'Não',
      'Sim',
      'O sistema pode gerar o código antes do envio sem violar a regra.',
    ],
    [
      'Um trajeto segue 300 m a leste e 400 m ao norte. Qual é a distância em linha reta entre o início e o fim?',
      '500 m',
      '700 m',
      'Os deslocamentos são perpendiculares e 300² + 400² = 500².',
    ],
    [
      'O plano A custa R$ 8 mais R$ 3 por uso. O B custa R$ 20 mais R$ 1 por uso. Com quantos usos os custos se igualam?',
      '6',
      '12',
      'A diferença fixa de R$ 12 diminui R$ 2 a cada uso.',
    ],
    [
      'Três inteiras e uma meia custam R$ 84. Duas inteiras e uma meia custam R$ 60. Qual é o preço da inteira?',
      'R$ 24',
      'R$ 20',
      'Os pedidos diferem por uma inteira, que custa a diferença entre os totais.',
    ],
    [
      'Um painel quadrado tem 70 cm² de área. Qual é o maior comprimento inteiro, em centímetros, que não ultrapassa o lado?',
      '8 cm',
      '9 cm',
      '8² = 64 fica abaixo de 70 e 9² = 81 passa de 70.',
    ],
    [
      'Um medidor segue f(x+y)=f(x)+f(y) e marca 7 pontos por unidade. Quanto marca para 8 unidades?',
      '56',
      '15',
      'Oito unidades repetem oito vezes a leitura de uma unidade.',
    ],
    [
      'Um mosaico quadrado de 12 por 12 cresce para 13 por 13. Quantas peças novas entram na borda acrescentada?',
      '25',
      '24',
      'Entram duas faixas de 12 e a peça que fecha o canto.',
    ],
    [
      'Uma moldura convexa tem dez lados. Qual é a soma dos ângulos internos?',
      '1.440°',
      '1.800°',
      'As diagonais a partir de um vértice formam oito triângulos de 180°.',
    ],
    [
      'Um irrigador cobre um setor de 90° e raio de 8 m. Qual é a área irrigada?',
      '16π m²',
      '32π m²',
      'O setor ocupa um quarto dos 64π m² do círculo.',
    ],
    [
      'Uma estrutura retangular tem diagonal de 17 m e altura de 8 m. Qual é a largura?',
      '15 m',
      '9 m',
      'O quadrado da largura é 17² − 8² = 225.',
    ],
    [
      'Uma cobertura em forma de pirâmide tem base de 24 m² e altura de 3 m. Qual é seu volume?',
      '24 m³',
      '72 m³',
      'Ela ocupa um terço do prisma de mesma base e altura.',
    ],
    [
      'Duas embalagens retangulares têm a mesma largura e altura. Uma tem o dobro da profundidade da outra. Como fica seu volume?',
      'Dobra',
      'Fica igual',
      'A área frontal é a mesma e o número de camadas dobra.',
    ],
  ],
  prompts = [
    'Numere a fila de um único lado e exclua as duas pontas.',
    'Separe primeiro o valor cobrado uma só vez.',
    'Multiplique a capacidade pelo número de caixas e compare com o pedido.',
    'Liste os horários de cada linha até encontrar a primeira coincidência.',
    'Descubra quanto falta para a hora cheia.',
    'Compare a carga total e o limite em gramas.',
    'Identifique o valor de referência de cada mudança.',
    'Observe o que muda nas duas direções.',
    'Compare superfícies usando unidades quadradas.',
    'Conte cada pessoa uma única vez.',
    'Conte as combinações antes de retirar as proibidas.',
    'Teste o maior total que ainda evita um grupo de cinco.',
    'Atualize a composição do conjunto após retirar uma ficha.',
    'Busque um caso que respeite a regra e contrarie a conclusão.',
    'Desenhe os deslocamentos e identifique a diagonal.',
    'Compare os dois totais para a mesma quantidade de usos.',
    'Risque os ingressos que aparecem nas duas compras.',
    'Encontre dois quadrados consecutivos que cercam a área.',
    'Reescreva oito como uma soma de unidades.',
    'Confira se o canto novo foi contado.',
    'Conte os triângulos formados a partir de um só vértice.',
    'Compare o ângulo coberto com uma volta inteira.',
    'Identifique a hipotenusa antes de fazer a conta.',
    'Compare o sólido com um prisma de mesma base e altura.',
    'Compare as embalagens de frente e de cima.',
  ],
  explainFinal = prompts,
  distractors = [
    [
      'A distância entre as posições é a quantidade de pessoas no intervalo.',
      'A quarta posição do fim é a 14ª do início.',
    ],
    [
      'A taxa deve ser descontada de cada metade do total.',
      'A taxa deve ser dividida e somada ao total.',
    ],
    [
      'A divisão dá sete grupos completos, então bastam sete caixas.',
      'A última caixa só conta se estiver cheia.',
    ],
    [
      'Os dois intervalos devem ser somados.',
      'A partida conjunta só exige completar um ciclo de cada linha, em sequência.',
    ],
    [
      'É preciso descontar os 40 minutos do horário inicial.',
      'O relógio reinicia a contagem ao mudar a hora, anulando a primeira parte.',
    ],
    [
      'Arredondar o peso atual para 3 kg garante que ainda caiba 1 kg.',
      'Como o pacote pesa menos de 1 kg, pode ser acrescentado.',
    ],
    [
      'Os percentuais iguais sempre se anulam.',
      'O desconto continua sendo calculado sobre o preço inicial.',
    ],
    ['A área acompanha o fator linear de três.', 'A escala altera apenas a largura da sala.'],
    [
      'É preciso descontar os 8 m do contorno do jardim.',
      'O recorte reduz os dois lados do piso inteiro em 2 m.',
    ],
    [
      'Os nove usuários em comum já foram excluídos dos dois grupos.',
      'Usar dois canais transforma uma pessoa em dois participantes.',
    ],
    [
      'Somam-se 4 e 3 antes de retirar as duas restrições.',
      'Cada restrição elimina um material inteiro.',
    ],
    [
      'Com 16 pessoas já é impossível formar quatro grupos iguais.',
      'É preciso colocar cinco em todos os balcões primeiro.',
    ],
    [
      'A segunda retirada repete a chance de 4/6 da primeira.',
      'A segunda retirada é independente porque a escolha é aleatória.',
    ],
    [
      'Ter um código implica a recíproca de qualquer regra de envio.',
      'Só pedidos enviados podem receber código pela regra dada.',
    ],
    [
      'A distância em linha reta é a soma dos trechos percorridos.',
      'Os dois deslocamentos estão na mesma direção.',
    ],
    [
      'A diferença fixa de R$ 12 indica diretamente a quantidade de usos.',
      'A taxa de uso de B deve ser somada à de A.',
    ],
    [
      'Basta dividir R$ 60 por três ingressos como se todos tivessem o mesmo preço.',
      'A meia deve ser descontada duas vezes da diferença.',
    ],
    ['É preciso arredondar sempre para o inteiro superior.', 'O quadrado de 9 ainda cabe em 70.'],
    [
      'A regra manda somar 8 ao valor de uma unidade.',
      'A leitura inicial deve ser somada apenas uma vez ao número de unidades.',
    ],
    [
      'Duas faixas de 12 já incluem o novo canto.',
      'A diferença das áreas é o dobro do lado antigo em qualquer caso.',
    ],
    [
      'Cada lado representa um triângulo inteiro de 180°.',
      'É preciso multiplicar o número de vértices por 180°.',
    ],
    [
      'O setor ocupa metade do círculo de raio 8.',
      'É preciso dividir o quadrado do raio por dois para qualquer setor.',
    ],
    [
      'A largura é a diferença entre a diagonal e a altura.',
      'A diagonal e a altura pertencem à mesma reta.',
    ],
    [
      'Basta multiplicar a base pela altura como em um prisma.',
      'A altura deve ser triplicada para compensar a ponta.',
    ],
    [
      'A vista de frente já mostra todas as dimensões do volume.',
      'A profundidade só muda a aparência da caixa.',
    ],
  ],
  games = roundGroups.map((r, i) => [...r, bridges[i][0]]),
  reasons = bridges.map((r, i) => [r[3], ...distractors[i]])
const get = (id) => document.getElementById(id),
  range = (n) => Array.from({ length: n }, (_, j) => j),
  islands = [
    'Operações e tempo',
    'Medidas e proporções',
    'Escolhas e trajetos',
    'Álgebra e padrões',
    'Geometria e espaço',
  ],
  library = get('library')
let port,
  narracao = false,
  stored = true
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
  if (game >= 0 && id != null) book.draft[id] = { S, ans, review: !!review && !win }
  send({ type: 'save', book })
}
function send(message) {
  port.postMessage(message)
}
function say(text) {
  if (narracao) send({ type: 'narrate', text: text.slice(0, 2000) })
}
function storageUnavailable() {
  stored = false
  const message = get('storageStatus')
  if (message)
    message.textContent = 'O diário e os rascunhos ficam disponíveis apenas nesta sessão.'
}

function speak(one) {
  readQuestion(one)
}
function msg(s, p = 0) {
  get('normal').textContent = D.q
  const f = get('feedback')
  f.hidden = s === D.q
  f.textContent = f.hidden ? '' : s
  f.className = p === 2 ? 'good' : ''
  updateSpeech()
}
function repeatQ() {
  msg(D.q, 1)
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
  closeCalculator()
  showDraft = false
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
  if (!draft) delete S.reviewed
  ans = draft?.ans ?? ''
  win = false
  review = !!draft?.review && openQ() && !itemAtual()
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
  if (review) get('answer').scrollIntoView({ block: 'nearest' })
  mobileCheck()
  get('normal').setAttribute('tabindex', '-1')
  get('normal').focus({ preventScroll: true })
}
function again() {
  resetTest()
}
function openBox(html) {
  library.classList.remove('finalDone')
  library.innerHTML =
    '<div class="panel"><button class="dismiss" aria-label="Fechar" onclick="library.close()">×</button>' +
    html +
    '</div>'
  library.showModal()
  library.scrollTop = 0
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
  msg('Teste ' + letters[j] + ' reaberto. Você pode alterar os valores.')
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
      (end ? '' : brief()) +
      (end ? bridge() + '<details><summary>Consultar o diário de testes</summary>' : '') +
      '<div id=records>' +
      snapshots() +
      '</div>' +
      [
        'O que quero testar e qual resultado espero?',
        'O que mudei entre os testes?',
        'Que evidência sustenta minha escolha? Que apoio usei?',
      ]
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
      reportLink() +
      '<div class="flex"><button onclick="library.close();' +
      (end ? 'menu()' : '') +
      '">' +
      (end ? 'Mapa' : 'Voltar ao teste') +
      '</button>' +
      (end ? '<button onclick="solveAgain()">Refazer</button>' : '') +
      (end ? '<button class="purple" onclick="nextGame()">Próximo jogo →</button>' : '') +
      '</div>',
  )
  if (end) syncFinal()
}
function draw() {
  options = D.o
  ready = ''
  tip = ''
  detail = (win && S.labFeedback) || D.e || ''
  let art = solutionPanel()
  if (D.t === 'oficina-pecas' && D.j === 1 && !win) art += pieceButtons()
  if (
    (!win || showDraft) &&
    D.t === 'oficina-pecas' &&
    D.j === 0 &&
    pieces[S.v || 0].celulas.length > 1
  )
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
  get('board').inert = false
  get('play').dataset.topic = D.t === 'oficina-pecas' ? 193 : D.t
  get('board').classList.toggle('studyPairs', false)
  get('question').innerHTML =
    '<span class="roundLabel">Rodada ' +
    (idx + 1) +
    ' de 3</span><span class="caseLabel">' +
    'Etapa' +
    ' ' +
    (list.indexOf(id) + 1) +
    ' de ' +
    list.length +
    '</span>'
  get('instruction').textContent = win
    ? detail
    : review
      ? ans === 'Expliquei em voz alta'
        ? 'Compare com o que você falou'
        : String(ans).trim()
          ? 'Compare com a sua explicação'
          : 'Veja uma resposta possível'
      : D.label ||
        {
          ordering: 'Toque nos passos em ordem. Toque de novo para retirar.',
          pieces: 'Use todas as peças. Confira as duas camadas.',
          justification: openQ() ? perguntaAtual() : '',
        }[D.kind] ||
        (options.length ? 'Escolha sua resposta.' : 'Qual é sua resposta?')
  const item = itemAtual()
  if (!win && S.feitas && openQ())
    get('instruction').innerHTML = feitosAcima() + esc(get('instruction').textContent)
  get('answer').innerHTML = win
    ? (openQ() && listaFeitos()) ||
      '<strong class="ok">✓ ' +
        esc(openQ() ? 'Revisão registrada' : qMilhar(ans) || 'Montagem conferida') +
        '</strong>'
    : openQ()
      ? item
        ? campoItem(item)
        : (review && !String(ans).trim()
            ? ''
            : '<textarea id="written" placeholder="Minha ideia…" aria-label="Minha explicação" oninput="ans=this.value;save()">' +
              esc(ans) +
              '</textarea>') + (review ? sample() : '')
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
          : '<input id="num" autocomplete="off" inputmode="text" placeholder="Número ou fração" aria-label="Resposta" value="' +
            esc(ans) +
            '" oninput="ans=this.value;save()" onkeydown="if(event.key===\'Enter\')verify()">'
  get('play').classList.toggle('reviewMode', review && !win)
  get('play').classList.toggle('assembling', D.kind === 'pieces')
  get('tray').innerHTML = '<button class="purple" onclick="diary()">✎ Diário de testes</button>'
  get('answer').classList.toggle(
    'long',
    !win && (item?.o || options).some((x) => x.length > (item?.o?.length === 3 ? 6 : 17)),
  )
  enhance()
  enrich()
  addLiveTools()
  addReadouts()
  finishStage()
  upgrade()
  addSupports()
  stageContinuation()
  fitBoard()
  get('check').classList.toggle('advancing', win || review)
  get('check').textContent = win
    ? lastStep()
      ? 'Desafio final →'
      : 'Continuar →'
    : review
      ? 'Revisei'
      : openQ() && !item
        ? 'Comparar'
        : 'Conferir'
  get('check').setAttribute('aria-label', get('check').textContent.replace(' →', ''))
  mobileCheck()
}

function edit(o) {
  const board = get('board'),
    active = document.activeElement,
    idx = Array.from(board.querySelectorAll('button')).indexOf(active),
    pos = document.querySelector('article').scrollTop
  Object.assign(S, o)
  if (!('unfold' in o)) S.unfold = false
  if (review) {
    review = false
    S.reviewed = []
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
  if (!win && !review) learnHint()
  else msg(win ? detail : 'Releia sua ideia e compare com o exemplo.')
}
function number(x) {
  const s = plainI(x).replace(',', '.')
  if (!/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:\s*\/\s*\d+)?$/.test(s)) return NaN
  const [a, b = 1] = s.split('/')
  return +a / +b
}
function verify() {
  if (get('play').inert) return
  if (win) return proceed()
  if (ready) return msg(ready)
  if (openQ()) {
    const item = !review && itemAtual()
    if (item) return conferirItem(item)
    // Aqui a explicação é opcional: a resposta curta já foi conferida.
    const texto = String(ans).trim()
    if (review && texto && !S.reviewed?.length) {
      get('answer').querySelector('.self input')?.focus()
      return msg('Marque o que sua explicação já inclui ou volte para completar sua ideia.')
    }
    if (!review) {
      if (texto) S.firstTry ??= texto
      review = true
      save()
      draw()
      msg(
        texto
          ? 'Compare a sua explicação com a resposta possível.'
          : 'Leia a resposta possível. Se quiser, escreva a sua.',
      )
      get('answer').scrollIntoView({ block: 'start' })
      return
    }
    detail = S.labFeedback = D.e
  } else if (D.kind === 'numeric') {
    if (!String(ans).trim()) {
      get('answer').scrollIntoView({ block: 'nearest' })
      return msg(
        options.length
          ? 'Escolha uma resposta antes de conferir.'
          : 'Escreva sua resposta antes de conferir.',
      )
    }

    if (!options.length && String(ans).trim().length > 40)
      return msg('Escreva só o número da resposta.')
    if (
      D.t === 'probabilidade' &&
      D.q.includes('fração') &&
      !/^[0-9]+\s*\/\s*[1-9]\d*$/.test(String(ans).trim())
    )
      return msg('Escreva a chance em fração, com a barra. Por exemplo: 1/2.')
    if (!options.length && /\/\s*0+$/.test(String(ans)))
      return msg('O denominador não pode ser zero. Confira o número depois da barra.')
    if (!options.length && !Number.isFinite(number(ans)))
      return msg('Escreva só um número ou uma fração, como 3/4.')
  }
  const placement =
    D.kind === 'pieces'
      ? pieces.map((_, j) => S.ar.flatMap((v, i) => (v === j + 1 ? [i] : [])))
      : []
  const answer =
    D.kind === 'numeric' ? normalizedAnswer() : openQ() ? textoEnviado() : String(ans).trim()
  get('play').inert = true
  get('check').textContent = 'Conferindo…'
  send({ type: 'submit', id, answer, pieces: placement, helped: !!book.aid?.[id] })
}
function result({ error, passed: accepted, feedback }) {
  if (!get('play').inert) return
  get('play').inert = false
  if (error || !accepted) {
    draw()
    if (error) return msg('Não foi possível salvar. Confira a conexão e tente novamente.')
    // Sem engano previsto, o servidor só diz “acima” ou “abaixo”: aqui entra a dica da conta.
    return msg(recado(/^Seu valor ficou/.test(feedback || '') ? '' : feedback))
  }
  if (!openQ()) S.labFeedback = feedback || 'Resposta conferida.'
  showDraft = false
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
      ? 'Três rodadas concluídas. Teste sua ideia no desafio final.'
      : earned
        ? 'Rodada concluída. Continue para a próxima.'
        : openQ()
          ? 'Revisão registrada.'
          : 'Conferido! Compare seu raciocínio com a explicação.',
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
  grid = (w, h, f) =>
    '<div class="lattice" style="--n:' +
    w +
    '">' +
    range(w * h)
      .map(f)
      .join('') +
    '</div>'
