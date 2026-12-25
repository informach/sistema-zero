// Matemática · Realizador · Avançado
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
      kind: 'justification',
      rubric: [
        'Disse por que o 0 não pode ser o primeiro algarismo.',
        'Separei os números pelo primeiro algarismo.',
        'Mostrei que cada começo dá dois números.',
      ],
      q: 'Com 0, 5 e 6, forme todos os números de três algarismos sem repetição. Quantos existem? Explique por que não falta nenhum.',
      o: [],
      e: 'Existem quatro: a primeira posição tem duas escolhas não nulas e a segunda tem duas escolhas; a última fica determinada.',
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 301,
      j: 0,
      t: 'decimal',
      kind: 'justification',
      rubric: [
        'Comecei pela casa com condição.',
        'Tratei o 0 com cuidado.',
        'Multipliquei as escolhas.',
      ],
      q: 'Quantos números de três algarismos diferentes são ímpares? Explique em que ordem você escolheu as casas.',
      o: [],
      e: 'O final tem 5 escolhas. A centena não pode ser 0 nem o final: 8. A dezena não pode ser nenhum dos dois: 8. São 5 × 8 × 8 = 320.',
      hint: 'Comece pela casa que tem a condição: a das unidades.',
      variant: 2,
      limit: 4000,
      n: {
        r: 'Ímpares sem repetição',
        d: [
          'Comece pela casa que tem a condição: a das unidades.',
          'Depois do final, escolha a centena, que não pode ser 0. A dezena fica por último.',
        ],
        x: [
          'Quantos números de dois algarismos diferentes são ímpares?',
          '5 finais × 8 começos = 40',
          'O final vem primeiro, porque só ele decide se o número é ímpar.',
        ],
        p: [
          'tabela',
          'Uma casa de cada vez',
          {
            s: 1,
            i: 4,
            c: ['Casa', 'O que pode', 'Escolhas'],
            l: [
              ['unidades', '1, 3, 5, 7 ou 9', () => qItem(0, 5)],
              ['centenas', 'sem o 0 e sem o final', () => qItem(1, 8)],
              ['dezenas', 'o que sobrou', () => qItem(2, 8)],
              ['ao todo', 'multiplique', () => qItem(2, 320)],
            ],
          },
        ],
        itens: [
          {
            p: 'Quantos algarismos podem ficar no final?',
            r: 5,
            v: {
              4: 'Confira se você contou o 1 e o 9.',
              10: 'O final precisa deixar o número ímpar.',
            },
            g: 'O número é ímpar quando o final é ímpar.',
            n: 'Conte os ímpares de 0 a 9.',
            c: 'São 1, 3, 5, 7 e 9.',
          },
          {
            p: 'Escolhido o final, quantos algarismos podem ficar na centena?',
            r: 8,
            v: { 9: 'O final já foi usado. Ele também sai.', 10: 'O 0 e o final não podem.' },
            g: 'A centena não pode ser 0 nem repetir o final.',
            n: 'São 10 algarismos. Tire o 0 e o final.',
            c: '10 − 2 = 8.',
          },
          {
            p: 'Quantos números são ao todo?',
            r: 320,
            v: {
              21: 'As escolhas se multiplicam.',
              280: 'O 0 pode ficar na dezena.',
              360: 'Na dezena também saem dois algarismos: o final e a centena.',
              450: 'Os três algarismos precisam ser diferentes.',
            },
            g: 'Multiplique as escolhas das três casas.',
            n: 'A dezena também tem 8 escolhas: o 0 volta a valer.',
            c: '5 × 8 × 8 = 320.',
          },
        ],
      },
    },
    {
      i: 302,
      j: 0,
      t: 'decimal',
      kind: 'justification',
      rubric: [
        'Contei quantos números são.',
        'Mostrei que cada algarismo aparece igual em cada casa.',
        'Juntei as três casas.',
      ],
      q: 'Forme todos os números de três algarismos com 1, 2 e 3, sem repetir. Quanto dá a soma de todos? Explique sem somar um a um.',
      o: [],
      e: 'São 6 números. Em cada casa, cada algarismo aparece 2 vezes, e a casa soma 2 × 6 = 12. O total é 12 × 111 = 1.332.',
      hint: 'Olhe uma casa por vez. Quantas vezes cada algarismo aparece nela?',
      variant: 3,
      limit: 4000,
      n: {
        r: 'Soma de todos',
        d: [
          'Olhe uma casa por vez. Quantas vezes cada algarismo aparece nela?',
          'Em cada casa, 1, 2 e 3 aparecem o mesmo número de vezes. Some a coluna.',
        ],
        x: [
          'Com 4 e 5 formam-se 45 e 54. Quanto somam?',
          '9 dezenas + 9 unidades = 99',
          'Em cada casa os dois algarismos aparecem uma vez.',
        ],
        p: [
          'tabela',
          'A soma de cada casa',
          {
            s: 1,
            i: 3,
            c: ['Casa', 'Cada um aparece', 'Soma'],
            l: [
              ['unidades', () => qItem(1, '2 vezes'), () => qItem(2, 12)],
              ['dezenas', () => qItem(1, '2 vezes'), () => qItem(2, 12)],
              ['centenas', () => qItem(1, '2 vezes'), () => qItem(2, 12)],
            ],
          },
        ],
        itens: [
          {
            p: 'Quantos números são formados?',
            r: 6,
            v: {
              3: 'Para cada começo, os outros dois trocam de lugar.',
              27: 'Os algarismos não se repetem.',
            },
            g: 'Escreva: 123, 132, 213…',
            n: 'São 3 começos e, em cada um, 2 ordens.',
            c: '3 × 2 = 6 números.',
          },
          {
            p: 'Quantas vezes o 1 aparece na casa das unidades?',
            r: 2,
            v: { 1: 'Confira: 231 e 321.', 6: 'O 1 não fica no final de todos.' },
            g: 'Conte os números que terminam em 1.',
            n: 'Com o 1 no final, os outros dois podem trocar de lugar.',
            c: 'São 231 e 321.',
          },
          {
            p: 'Quanto dá a soma dos seis números?',
            r: 1332,
            v: {
              12: 'Essa é a soma de uma casa só.',
              36: 'Você somou os algarismos. Olhe o valor de cada casa.',
              666: 'Cada algarismo aparece 2 vezes em cada casa, não 1.',
            },
            g: 'Some cada casa: 2 vezes 1 + 2 + 3.',
            n: 'Cada casa soma 12. São 12 unidades, 12 dezenas e 12 centenas.',
            c: '12 + 120 + 1.200 = 1.332.',
          },
        ],
      },
    },
    {
      i: 303,
      j: 0,
      t: 'decimal',
      kind: 'justification',
      rubric: [
        'Escrevi os números por casas.',
        'Mostrei o que se anula.',
        'Pus o 99 em evidência.',
      ],
      q: 'Pegue um número de três algarismos com a centena maior que a unidade. Tire dele o mesmo número escrito de trás para a frente. Mostre que o resultado sempre se divide por 99.',
      o: [],
      e: '(100a + 10b + c) − (100c + 10b + a) = 99a − 99c = 99 × (a − c). O resultado é sempre 99 vezes um inteiro.',
      hint: 'Teste com 742: faça 742 − 247 e divida por 99.',
      variant: 4,
      limit: 4000,
      n: {
        r: 'Sempre múltiplo de 99',
        d: [
          'Teste com 742: faça 742 − 247 e divida por 99.',
          'Escreva o número como 100a + 10b + c. O contrário é 100c + 10b + a.',
        ],
        x: [
          'Um número de dois algarismos menos o seu contrário: por qual número sempre se divide?',
          '(10a + b) − (10b + a) = 9a − 9b',
          'Sobra 9 vezes a diferença dos algarismos.',
        ],
        p: [
          'tabela',
          'O que sobra em cada casa',
          {
            s: 1,
            i: 3,
            c: ['Número', 'Por casas'],
            l: [
              ['de frente', '100a + 10b + c'],
              ['de trás', '100c + 10b + a'],
              ['a diferença', () => qItem(2, '99a − 99c')],
            ],
          },
        ],
        itens: [
          {
            p: 'Quanto dá 742 − 247?',
            r: 495,
            v: { 505: 'Confira a conta com reagrupamento.', 989: 'Você somou.' },
            g: 'Faça a subtração.',
            n: '742 − 200 = 542. Agora tire 47.',
            c: '742 − 247 = 495.',
          },
          {
            p: 'Esse resultado é 99 vezes quanto?',
            r: 5,
            v: { 4: '99 × 4 = 396.', 9: '99 × 9 = 891.' },
            g: 'Divida 495 por 99.',
            n: 'Pense em 100 × 5 menos 5.',
            c: '99 × 5 = 495. E 7 − 2 também é 5.',
          },
          {
            p: 'No caso geral, quanto sobra da subtração?',
            o: ['99a − 99c', '100a − c', '99a + 99c', '10b'],
            r: '99a − 99c',
            v: {
              '100a − c': 'O contrário também tem 100c e a. Tire os dois.',
              '99a + 99c': 'O c entra com sinal de menos: c − 100c.',
              '10b': 'Os 10b se anulam.',
            },
            d: 'Os 10b se anulam. Junte o que tem a e o que tem c.',
            n: '100a − a dá 99a. E c − 100c?',
            c: 'Sobra 99 × (a − c).',
          },
        ],
      },
    },
    {
      i: 304,
      j: 0,
      t: 'igualdade',
      kind: 'justification',
      rubric: [
        'Disse que a coleção maior começa com o triplo da menor.',
        'Contei a troca nas duas coleções: uma perde e a outra ganha.',
        'Conferi que as duas terminam iguais.',
      ],
      q: 'Uma coleção tem o triplo de outra. Ao transferir 5 peças da maior para a menor, elas ficam iguais. Quantas havia em cada uma? Justifique.',
      o: [],
      e: 'Na menor havia 5; na maior, 15. Se a menor é x, 3x−5=x+5, então x=5.',
      hint: 'Mostre o que os dois lados representam e preserve a equivalência.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 305,
      j: 0,
      t: 'igualdade',
      kind: 'justification',
      rubric: [
        'Usei a queda da diferença.',
        'Achei o mês em que se igualam.',
        'Expliquei o que vem depois.',
      ],
      q: 'Uma conta tem R$ 900 e outra tem R$ 300. Todo mês, R$ 50 passam da primeira para a segunda. Quando elas ficam iguais, e o que acontece depois? Justifique.',
      o: [],
      e: 'A diferença é 600 e cai 100 por mês. Em 6 meses, as duas têm R$ 600. Depois disso, a segunda fica maior.',
      hint: 'Quanto a diferença entre as contas diminui em um mês?',
      variant: 2,
      limit: 4000,
      n: {
        r: 'As duas contas',
        d: [
          'Quanto a diferença entre as contas diminui em um mês?',
          'A primeira perde 50 e a segunda ganha 50. A diferença cai 100. No começo ela é 600.',
        ],
        x: [
          'Uma conta tem 500 e outra, 100. Passam 20 por mês. Quando ficam iguais?',
          '400 ÷ 40 = 10 meses',
          'A diferença cai o dobro do que passa.',
        ],
        p: [
          'grafico',
          'As duas contas, mês a mês',
          {
            x: [0, 10, 1],
            y: [0, 1000, 200],
            i: 0,
            d: 1,
            lx: 'Mês',
            f: [
              [(x) => 900 - 50 * x, '1ª'],
              [(x) => 300 + 50 * x, '2ª'],
            ],
          },
        ],
        itens: [
          {
            p: 'Quantos reais a diferença entre as contas diminui por mês?',
            r: 100,
            v: {
              50: 'Uma perde 50 e a outra ganha 50. A diferença muda nos dois lados.',
              600: 'Essa é a diferença no começo.',
            },
            g: 'Compare as contas depois de 1 mês.',
            n: 'Depois de 1 mês são 850 e 350.',
            c: 'De 600 para 500: cai 100.',
          },
          {
            p: 'Em quantos meses as contas ficam iguais?',
            r: 6,
            v: {
              12: 'A diferença cai 100 por mês, não 50.',
              18: 'A conta menor também recebe dinheiro.',
            },
            g: 'Divida a diferença do começo pela queda de cada mês.',
            n: 'São 600 de diferença, caindo 100 por mês.',
            c: '600 ÷ 100 = 6 meses.',
          },
          {
            p: 'No mês 7, qual conta tem mais?',
            o: ['A que começou com R$ 300', 'A que começou com R$ 900', 'As duas têm o mesmo'],
            r: 'A que começou com R$ 300',
            v: {
              'A que começou com R$ 900': 'Ela continua perdendo R$ 50 por mês.',
              'As duas têm o mesmo': 'Isso aconteceu no mês 6.',
            },
            d: 'Continue as contas por mais um mês.',
            n: 'No mês 6 as duas têm 600. No mês 7, uma perde 50 e a outra ganha 50.',
            c: 'São 550 e 650.',
          },
        ],
      },
    },
    {
      i: 306,
      j: 0,
      t: 'igualdade',
      kind: 'justification',
      rubric: [
        'Disse que cada peso tem três destinos.',
        'Mostrei um jeito para cada valor.',
        'Achei o maior valor.',
      ],
      q: 'Uma balança de dois pratos tem três pesos: 1 kg, 3 kg e 9 kg. Eles podem ir nos dois pratos. Mostre que dá para medir qualquer número inteiro de quilos de 1 até 13.',
      o: [],
      e: 'Cada peso pode ir sozinho num prato, junto com o objeto ou ficar fora. Assim saem 1, 3 − 1, 3, 3 + 1, 9 − 3 − 1, 9 − 3, 9 − 3 + 1, 9 − 1, 9, 9 + 1, 9 + 3 − 1, 9 + 3 e 9 + 3 + 1: todos de 1 até 13.',
      hint: 'Um peso no mesmo prato do objeto conta como se fosse tirado.',
      variant: 3,
      limit: 4000,
      n: {
        r: 'Todos os valores até 13',
        d: [
          'Um peso no mesmo prato do objeto conta como se fosse tirado.',
          'Para medir 2 kg: 3 de um lado, objeto e 1 do outro. Procure um jeito para 5 e para 7.',
        ],
        x: [
          'Só com os pesos 1 e 3, que valores dá para medir?',
          '1, 3 − 1 = 2, 3, 3 + 1 = 4',
          'Cada peso tem três destinos: um prato, o outro ou fora.',
        ],
        p: [
          'figura',
          'Onde vai cada peso',
          {
            b: () =>
              [1, 3, 9]
                .map((p, k) =>
                  btn(
                    p + ' kg: ' + ['fora', 'sozinho', 'com o objeto'][(S.pa || [0, 0, 0])[k]],
                    'edit({pa:' +
                      JSON.stringify(
                        (S.pa || [0, 0, 0]).map((v, j) => (j === k ? (v + 1) % 3 : v)),
                      ) +
                      '})',
                    (S.pa || [0, 0, 0])[k] > 0,
                  ),
                )
                .join(''),
            v: () => {
              const pa = S.pa || [0, 0, 0],
                L = [1, 3, 9].filter((_, k) => pa[k] === 1),
                R = [1, 3, 9].filter((_, k) => pa[k] === 2),
                t = L.reduce((a, b) => a + b, 0) - R.reduce((a, b) => a + b, 0)
              return (
                line(200, 40, 200, 150, qCores[4], 6) +
                line(80, 60, 320, 60, qCores[4], 6) +
                line(40, 120, 150, 120, qCores[0], 6) +
                line(250, 120, 360, 120, qCores[1], 6) +
                qTexto(95, 105, L.join(' + ') || '·') +
                qTexto(305, 105, ['objeto', ...R].join(' + ')) +
                qTexto(
                  200,
                  178,
                  t > 0 ? 'Mede ' + t + ' kg' : 'Ponha mais peso no prato da esquerda',
                )
              )
            },
          },
        ],
        itens: [
          {
            p: 'Qual é o maior valor que dá para medir, em quilos?',
            r: 13,
            v: {
              9: 'Os pesos podem ir juntos no mesmo prato.',
              12: 'O peso de 1 kg também pode entrar.',
            },
            g: 'Ponha todos os pesos no mesmo prato.',
            n: 'Some 1, 3 e 9.',
            c: '1 + 3 + 9 = 13 kg.',
          },
          {
            p: 'Para medir 5 kg, o peso de 9 fica sozinho num prato. Quantos quilos vão junto com o objeto?',
            r: 4,
            v: {
              5: 'Esse é o objeto. Quanto falta para 9?',
              14: 'Os pesos do lado do objeto tiram do 9.',
            },
            g: 'Os dois pratos precisam ter o mesmo total.',
            n: 'Faça 9 − 5.',
            c: '5 + 3 + 1 = 9.',
          },
          {
            p: 'Para medir 7 kg, que pesos ficam no prato sem o objeto?',
            o: ['9 e 1', '9 e 3', 'só o 9', '3 e 1'],
            r: '9 e 1',
            v: {
              '9 e 3': '9 + 3 = 12. O 1 sozinho não fecha com 7.',
              'só o 9': 'Faltam 2 junto com o objeto, e não há peso de 2.',
              '3 e 1': '3 + 1 = 4 é menos que 7.',
            },
            d: 'O 3 pode ir junto com o objeto.',
            n: '7 + 3 = 10. Que pesos somam 10?',
            c: '7 + 3 = 9 + 1.',
          },
        ],
      },
    },
    {
      i: 307,
      j: 0,
      t: 'igualdade',
      kind: 'justification',
      rubric: [
        'Comecei pelo fim.',
        'Desfiz os passos na ordem contrária.',
        'Conferi da frente para trás.',
      ],
      q: 'A cada hora, um tanque perde metade da água que tem e mais 10 litros. Depois de 3 horas ele fica vazio. Quantos litros havia no começo? Explique.',
      o: [],
      e: 'Antes da 3ª hora: (0 + 10) × 2 = 20. Antes da 2ª: (20 + 10) × 2 = 60. No começo: (60 + 10) × 2 = 140 litros.',
      hint: 'Comece pelo fim e desfaça cada hora.',
      variant: 4,
      limit: 4000,
      n: {
        r: 'Do fim para o começo',
        d: [
          'Comece pelo fim e desfaça cada hora.',
          'Para desfazer uma hora, some 10 e depois dobre.',
        ],
        x: [
          'Um valor perde metade e mais 5, e sobra 0. Quanto era?',
          '(0 + 5) × 2 = 10',
          'De trás para a frente, a ordem dos passos se inverte.',
        ],
        p: [
          'tabela',
          'Desfaça hora por hora',
          {
            s: 1,
            i: 4,
            c: ['Momento', 'Conta', 'Litros'],
            l: [
              ['depois da 3ª hora', '', '0'],
              ['antes da 3ª', '(0 + 10) × 2', () => qItem(0, 20)],
              ['antes da 2ª', 'some 10 e dobre', () => qItem(1, 60)],
              ['antes da 1ª', 'some 10 e dobre', () => qItem(2, 140)],
            ],
          },
        ],
        itens: [
          {
            p: 'Quantos litros havia antes da terceira hora?',
            r: 20,
            v: { 5: 'Para desfazer a metade, dobre.', 10: 'Falta desfazer a metade.' },
            g: 'No fim sobrou 0. Desfaça os 10 litros e a metade.',
            n: 'Some 10 e dobre.',
            c: 'Metade de 20 é 10. Tirando 10, sobra 0.',
          },
          {
            p: 'E antes da segunda hora?',
            r: 60,
            v: {
              30: 'Falta dobrar.',
              40: 'Falta desfazer os 10 litros.',
              50: 'Some 10 antes de dobrar.',
            },
            g: 'Depois da segunda hora havia 20 litros. Desfaça do mesmo jeito.',
            n: '20 + 10 = 30. Agora dobre.',
            c: 'Metade de 60 é 30. Tirando 10, sobram 20.',
          },
          {
            p: 'E no começo?',
            r: 140,
            v: {
              70: 'Você só somou os 10. A metade também volta.',
              120: 'Você só dobrou. Os 10 litros também voltam.',
              130: 'Os 10 litros voltam antes de dobrar.',
            },
            g: 'Desfaça a primeira hora: some 10 e dobre.',
            n: '60 + 10 = 70. Agora dobre.',
            c: 'Metade de 140 é 70. Tirando 10, sobram 60.',
          },
        ],
      },
    },
    {
      i: 380,
      j: 0,
      t: 'invariante',
      kind: 'justification',
      rubric: [
        'Mostrei que a troca não muda a soma dos dois números.',
        'Expliquei por que o alvo (5, 8) é impossível.',
        'Dei um alvo que dá para alcançar e conferi.',
      ],
      q: 'Numa operação, dois inteiros a e b são trocados por a+1 e b−1. Partindo de (3,9), é possível chegar a (5,8)? Justifique. Depois descreva um objetivo alcançável.',
      o: [],
      e: 'Não: a soma inicial é 12, o objetivo soma 13 e toda operação conserva a soma. (5,7) é alcançável em duas operações.',
      hint: 'Compare uma operação com a propriedade que ela pode preservar.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 358,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'justification',
      rubric: ['Disse quanto vale cada casa.', 'Somei só as casas com 1.', 'Escrevi o 6.'],
      q: 'Os computadores escrevem números só com 0 e 1. Da direita para a esquerda, as casas valem 1, 2, 4, 8… Que número é 1101? Explique como ler e como escrever o 6 assim.',
      o: [],
      e: '1101 é 8 + 4 + 0 + 1 = 13. Para escrever 6, junte casas que somam 6: 4 + 2, que é 110.',
      hint: 'Escreva o valor de cada casa: 8, 4, 2 e 1.',
      variant: 1,
      limit: 4000,
      n: {
        r: 'Escrita com 0 e 1',
        d: ['Escreva o valor de cada casa: 8, 4, 2 e 1.', 'Some só as casas que têm 1.'],
        x: [
          'Que número é 101 nessa escrita?',
          '4 + 0 + 1 = 5',
          'Cada casa vale o dobro da que está à direita.',
        ],
        p: [
          'tabela',
          'O valor de cada casa',
          {
            s: 1,
            i: 2,
            c: ['Casa', '4ª', '3ª', '2ª', '1ª'],
            l: [
              ['1101', '1', '1', '0', '1'],
              ['vale', () => qItem(0, '8'), '4', '2', '1'],
            ],
          },
        ],
        itens: [
          {
            p: 'Quanto vale o 1 mais à esquerda?',
            r: 8,
            v: {
              1: 'O valor depende da casa em que ele está.',
              4: 'Essa é a terceira casa.',
              1000: 'Isso vale na escrita de sempre. Aqui cada casa dobra.',
            },
            g: 'As casas valem 1, 2, 4… Qual vem depois?',
            n: 'É a quarta casa. Dobre o 4.',
            c: '1, 2, 4, 8.',
          },
          {
            p: 'Que número é 1101?',
            r: 13,
            v: {
              3: 'Você contou quantos 1 há. Some o valor das casas.',
              11: 'A terceira casa vale 4, não 2.',
              15: 'A segunda casa tem 0. Ela não entra.',
            },
            g: 'Some as casas que têm 1.',
            n: '8 + 4 + 1.',
            c: '8 + 4 + 0 + 1 = 13.',
          },
          {
            p: 'Como se escreve o 6 com 0 e 1?',
            o: ['110', '101', '111', '11'],
            r: '110',
            v: { 11: 'Isso é 2 + 1 = 3.', 101: 'Isso é 4 + 1 = 5.', 111: 'Isso é 4 + 2 + 1 = 7.' },
            d: 'Que casas somam 6?',
            n: '6 = 4 + 2. A casa do 1 fica com 0.',
            c: '4 + 2 + 0 = 6.',
          },
        ],
      },
    },
    {
      i: 359,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'justification',
      rubric: [
        'Escrevi os dois números a partir do meio.',
        'Usei (n − 1)(n + 1) = n² − 1.',
        'Disse que vale para todo n.',
      ],
      q: 'Sem calculadora, mostre que 999 × 1.001 + 1 é o quadrado de um número inteiro. A regra vale para outros pares como esse?',
      o: [],
      e: '(n − 1) × (n + 1) = n² − 1. Somando 1 dá n². Com n = 1.000, o resultado é 1.000². Vale para todo inteiro n.',
      hint: 'Escreva 999 como 1.000 − 1 e 1.001 como 1.000 + 1.',
      variant: 1,
      limit: 4000,
      n: {
        r: 'Um produto e mais 1',
        d: [
          'Escreva 999 como 1.000 − 1 e 1.001 como 1.000 + 1.',
          '(n − 1) × (n + 1) = n² − 1. O que acontece quando se soma 1?',
        ],
        x: [
          'Quanto dá 19 × 21 + 1?',
          '20² − 1 + 1 = 400',
          'Os dois números estão à mesma distância do número do meio.',
        ],
        p: [
          'teste',
          'Teste o número do meio',
          {
            l: 'Meio',
            a: 2,
            z: 30,
            g: 5,
            i: 5,
            f: (n) => n - 1 + ' × ' + (n + 1) + ' + 1 = ' + qNum((n - 1) * (n + 1) + 1),
            n: (n) => 'E ' + n + ' × ' + n + ' = ' + qNum(n * n) + '.',
          },
        ],
        itens: [
          {
            p: 'Quanto dá 999 × 1.001?',
            r: 999999,
            v: {
              998999: 'Confira: 999 × 1.000 = 999.000. Some mais 999.',
              1000000: 'Falta tirar 1.',
              1001000: 'Isso é 1.000 × 1.001. Tire um 1.001.',
            },
            g: 'Faça 999 × 1.000 e some 999.',
            n: '999.000 + 999.',
            c: '999 × 1.001 = 999.999.',
          },
          {
            p: 'Somando 1, o resultado é o quadrado de que número?',
            r: 1000,
            v: {
              999: '999² é menor que 999.999.',
              1001: '1.001² é maior.',
              500000: 'Quadrado é o número vezes ele mesmo, não o dobro.',
            },
            g: 'O resultado é 1.000.000.',
            n: 'Que número vezes ele mesmo dá 1.000.000?',
            c: '1.000 × 1.000 = 1.000.000.',
          },
          {
            p: '57 × 59 + 1 é o quadrado de que número?',
            r: 58,
            v: {
              57: 'Olhe o número que fica no meio dos dois.',
              59: 'Olhe o número que fica no meio dos dois.',
              116: 'Essa é a soma dos dois.',
            },
            g: 'Compare com o caso de 999 e 1.001. O quadrado foi do número do meio.',
            n: 'Que número fica entre 57 e 59?',
            c: '57 × 59 + 1 = 58².',
          },
        ],
      },
    },
    {
      i: 360,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'justification',
      rubric: [
        'Achei os jeitos.',
        'Mostrei o passo de um para o outro.',
        'Expliquei por que não há mais.',
      ],
      q: 'Um pedido de 100 peças sai só em caixas de 9 e caixas de 7, todas cheias. De quantos jeitos dá para montar? Mostre que não há outros.',
      o: [],
      e: '1 caixa de 9 e 13 de 7 dão 9 + 91. O próximo jeito tem 7 caixas de 9 a mais: 8 de 9 e 4 de 7. Depois seriam 15 de 9, que passa de 100. São 2 jeitos.',
      hint: 'Teste 1 caixa de 9, 2 caixas, 3 caixas… O que falta se divide por 7?',
      variant: 1,
      limit: 4000,
      n: {
        r: 'Caixas de 9 e de 7',
        d: [
          'Teste 1 caixa de 9, 2 caixas, 3 caixas… O que falta se divide por 7?',
          'Achado um jeito, trocar 7 caixas de 9 por 9 caixas de 7 mantém o total.',
        ],
        x: [
          'De quantos jeitos dá para juntar 50 com caixas de 8 e de 5?',
          '0 de 8 e 10 de 5, ou 5 de 8 e 2 de 5 → 2',
          'De um jeito para o outro, as caixas andam em passos fixos.',
        ],
        p: [
          'teste',
          'Escolha as caixas de 9',
          {
            l: 'Caixas de 9',
            a: 0,
            z: 11,
            i: 0,
            f: (x) => '100 − ' + 9 * x + ' = ' + (100 - 9 * x),
            n: (x) =>
              (100 - 9 * x) % 7
                ? 'Não enche caixas de 7. Sobram ' + ((100 - 9 * x) % 7) + '.'
                : 'Enche caixas de 7 certinho.',
          },
        ],
        itens: [
          {
            p: 'Com 1 caixa de 9, quantas de 7 completam o pedido?',
            r: 13,
            v: {
              14: '14 × 7 = 98. Com a de 9, passa de 100.',
              91: 'Essas são as peças. Divida por 7.',
            },
            g: 'Tire 9 de 100 e divida por 7.',
            n: '100 − 9 = 91. Quantos 7 há em 91?',
            c: '9 + 13 × 7 = 100.',
          },
          {
            p: 'No outro jeito, quantas caixas de 9 são usadas?',
            r: 8,
            v: {
              2: '100 − 18 = 82 não se divide por 7.',
              7: 'São 7 a mais que no primeiro jeito.',
              9: '100 − 81 = 19 não se divide por 7.',
            },
            g: 'Teste mais caixas de 9 no quadro.',
            n: 'Procure um número de caixas em que 100 − 9x se divida por 7. Ele é maior que 5.',
            c: '8 × 9 = 72, e 28 são 4 caixas de 7.',
          },
          {
            p: 'De quantos jeitos dá para montar o pedido?',
            r: 2,
            v: {
              1: 'Há outro jeito, com mais caixas de 9.',
              3: 'Com 15 caixas de 9 passa de 100.',
              12: 'Nem todo número de caixas de 9 funciona.',
            },
            g: 'Conte os casos do quadro em que tudo fica cheio.',
            n: 'De um jeito para o outro entram 7 caixas de 9. Quantas vezes isso cabe?',
            c: 'Com 1 e com 8 caixas de 9.',
          },
        ],
      },
    },
    {
      i: 332,
      j: 0,
      t: 'operacoes',
      kind: 'justification',
      rubric: ['Usei só o resto por 7.', 'Multipliquei os restos.', 'Andei os dias que sobraram.'],
      q: 'Hoje é quarta-feira. Que dia da semana será daqui a 1.000.000 de dias? Explique sem fazer a divisão grande.',
      o: [],
      e: '1.000 = 142 × 7 + 6, resto 6. Então 1.000.000 deixa o mesmo resto que 6 × 6 = 36, que é 1. Um dia depois de quarta é quinta-feira.',
      hint: 'A semana se repete de 7 em 7. Só importa o resto por 7.',
      variant: 1,
      limit: 4000,
      n: {
        r: 'O dia da semana',
        d: [
          'A semana se repete de 7 em 7. Só importa o resto por 7.',
          '1.000 deixa resto 6 por 7. E 1.000.000 é 1.000 × 1.000: multiplique os restos.',
        ],
        x: [
          'Que resto 100 × 100 deixa por 7?',
          '100 deixa 2 → 2 × 2 = 4',
          'No lugar dos números grandes, multiplique só os restos.',
        ],
        p: [
          'tabela',
          'Só os restos por 7',
          {
            s: 1,
            i: 3,
            c: ['Número', 'O que fazer', 'Resto'],
            l: [
              ['1.000', '1.000 − 994', () => qItem(0, 6)],
              ['1.000.000', 'multiplique os restos', () => qItem(1, 1)],
              ['o dia', 'ande esse resto', () => qItem(2, 'quinta')],
            ],
          },
        ],
        itens: [
          {
            p: 'Que resto 1.000 deixa na divisão por 7?',
            r: 6,
            v: {
              1: 'Confira: 7 × 142 = 994.',
              142: 'Esse é o resultado da divisão. Quanto sobra?',
            },
            g: 'Ache o maior múltiplo de 7 até 1.000.',
            n: '7 × 142 = 994. Quanto falta para 1.000?',
            c: '1.000 − 994 = 6.',
          },
          {
            p: 'Que resto 1.000.000 deixa na divisão por 7?',
            r: 1,
            v: {
              0: 'Confira o resto de 36 por 7.',
              6: 'Esse é o resto de 1.000. Aqui são 1.000 vezes 1.000.',
              36: '36 ainda tem grupos de 7. Tire todos.',
            },
            g: 'Multiplique os restos: 6 × 6.',
            n: '6 × 6 = 36. Quanto sobra ao tirar os grupos de 7?',
            c: '36 = 5 × 7 + 1.',
          },
          {
            p: 'Que dia será?',
            o: ['Quarta-feira', 'Quinta-feira', 'Terça-feira', 'Sexta-feira'],
            r: 'Quinta-feira',
            v: {
              'Quarta-feira': 'Seria quarta se o resto fosse 0.',
              'Terça-feira': 'O tempo anda para a frente.',
              'Sexta-feira': 'O resto é 1, não 2.',
            },
            d: 'As semanas inteiras voltam para quarta. O resto diz quantos dias andar.',
            n: 'Ande 1 dia a partir de quarta.',
            c: 'Um dia depois de quarta é quinta.',
          },
        ],
      },
    },
    {
      i: 333,
      j: 0,
      t: 'operacoes',
      kind: 'justification',
      rubric: ['Achei o menor.', 'Expliquei por que o salto é 35.', 'Conferi os dois restos.'],
      q: 'Um número deixa resto 2 na divisão por 5 e resto 3 na divisão por 7. Qual é o menor? E quais são os seguintes? Justifique.',
      o: [],
      e: '17 = 3 × 5 + 2 = 2 × 7 + 3. Somar 35 não muda os restos, porque 35 se divide por 5 e por 7. Os seguintes são 52, 87…',
      hint: 'Escreva os que deixam resto 3 por 7: 3, 10, 17, 24…',
      variant: 2,
      limit: 4000,
      n: {
        r: 'Dois restos ao mesmo tempo',
        d: [
          'Escreva os que deixam resto 3 por 7: 3, 10, 17, 24…',
          'Achado o primeiro, some um número que não mude nenhum dos dois restos.',
        ],
        x: [
          'Resto 1 por 2 e resto 2 por 3: qual é o menor, e de quanto em quanto se repete?',
          '5, 11, 17… de 6 em 6',
          'Somar um múltiplo dos dois divisores não muda os restos.',
        ],
        p: [
          'teste',
          'Ande de 7 em 7',
          {
            l: 'Número',
            a: 3,
            z: 94,
            d: 7,
            g: 35,
            i: 3,
            f: (x) => 'Resto por 5: ' + (x % 5),
            n: 'Todos os números deste teste deixam resto 3 por 7.',
          },
        ],
        itens: [
          {
            p: 'Qual é o menor número assim?',
            r: 17,
            v: {
              10: '10 deixa resto 0 por 5.',
              12: '12 deixa resto 5 por 7.',
              52: 'Esse serve, mas há um menor.',
            },
            g: 'Teste 3, 10, 17, 24… Qual deixa resto 2 por 5?',
            n: 'O final do número precisa ser 2 ou 7.',
            c: '17 deixa resto 2 por 5 e resto 3 por 7.',
          },
          {
            p: 'De quanto em quanto os números assim se repetem?',
            r: 35,
            v: {
              5: 'Somar 5 mantém um resto e muda o outro.',
              7: 'Somar 7 mantém um resto e muda o outro.',
              12: 'Somar 5 e 7 muda os restos.',
            },
            g: 'O salto precisa se dividir por 5 e por 7.',
            n: 'Qual é o primeiro número que se divide por 5 e por 7?',
            c: '35 = 5 × 7.',
          },
          {
            p: 'Qual é o seguinte depois do menor?',
            r: 52,
            v: { 24: '24 deixa resto 4 por 5.', 34: 'Não é o dobro. Some o salto.' },
            g: 'Some o salto ao primeiro número.',
            n: 'Faça 17 + 35.',
            c: '52 = 10 × 5 + 2 = 7 × 7 + 3.',
          },
        ],
      },
    },
    {
      i: 334,
      j: 0,
      t: 'operacoes',
      kind: 'justification',
      rubric: ['Separei par e ímpar.', 'Achei os restos possíveis.', 'Usei o resto de 2.027.'],
      q: 'Nenhum quadrado perfeito deixa resto 2 ou 3 na divisão por 4. Mostre por quê e use isso para decidir se 2.027 é a soma de dois quadrados.',
      o: [],
      e: 'Par ao quadrado deixa resto 0 e ímpar ao quadrado deixa resto 1. A soma de dois quadrados deixa 0, 1 ou 2. Como 2.027 deixa resto 3, ele não é soma de dois quadrados.',
      hint: 'Separe em dois casos: número par e número ímpar.',
      variant: 3,
      limit: 4000,
      n: {
        r: 'Restos dos quadrados',
        d: [
          'Separe em dois casos: número par e número ímpar.',
          'Par: (2k)² = 4k². Ímpar: (2k + 1)² = 4k² + 4k + 1. Que restos aparecem?',
        ],
        x: [
          'Um quadrado pode deixar resto 2 na divisão por 3?',
          '0² → 0, 1² → 1, 2² → 1: nunca 2',
          'Basta testar um número de cada resto.',
        ],
        p: [
          'teste',
          'Teste um número',
          {
            l: 'Número',
            a: 1,
            z: 20,
            i: 1,
            f: (x) => x + '² = ' + x * x,
            n: (x) => 'Resto por 4: ' + ((x * x) % 4) + '.',
          },
        ],
        itens: [
          {
            p: 'Que resto 7² deixa na divisão por 4?',
            r: 1,
            v: {
              3: 'Esse é o resto de 7. Eleve ao quadrado antes.',
              12: 'Esse é o resultado da divisão. Quanto sobra?',
            },
            g: '7² é 49. Divida por 4.',
            n: '4 × 12 = 48. Quanto sobra?',
            c: '49 = 12 × 4 + 1.',
          },
          {
            p: 'Qual resto a soma de dois quadrados nunca deixa na divisão por 4?',
            r: 3,
            v: {
              0: 'Dois pares ao quadrado deixam resto 0.',
              1: 'Um par e um ímpar deixam resto 1.',
              2: '1 + 1 = 2. Dois ímpares ao quadrado deixam resto 2.',
            },
            g: 'Cada quadrado deixa resto 0 ou 1. Some de todos os jeitos.',
            n: 'As somas são 0 + 0, 0 + 1 e 1 + 1.',
            c: 'As somas dão 0, 1 ou 2. O 3 nunca aparece.',
          },
          {
            p: '2.027 pode ser a soma de dois quadrados?',
            o: ['Sim', 'Não'],
            r: 'Não',
            v: { Sim: 'Confira o resto de 2.027 por 4.' },
            d: 'Divida 27 por 4: as centenas já se dividem por 4.',
            n: '27 = 6 × 4 + 3. A soma de dois quadrados pode deixar resto 3?',
            c: '2.027 deixa resto 3, e isso nunca acontece.',
          },
        ],
      },
    },
    {
      i: 335,
      j: 0,
      t: 'operacoes',
      kind: 'justification',
      rubric: ['Disse de onde vem cada zero.', 'Contei os fatores 5.', 'Lembrei do 25.'],
      q: 'Multiplique 1 × 2 × 3 × … × 30. Em quantos zeros termina o resultado? Explique sem fazer a conta.',
      o: [],
      e: 'Os múltiplos de 5 são 5, 10, 15, 20, 25 e 30: 6 números. O 25 tem dois fatores 5. São 7 fatores 5, e há 2 de sobra: 7 zeros.',
      hint: 'Cada zero no fim vem de um 2 com um 5. Há muitos 2. Conte os 5.',
      variant: 4,
      limit: 4000,
      n: {
        r: 'Zeros no fim',
        d: [
          'Cada zero no fim vem de um 2 com um 5. Há muitos 2. Conte os 5.',
          'Os múltiplos de 5 até 30 dão um 5 cada. O 25 dá dois.',
        ],
        x: [
          'Em quantos zeros termina 1 × 2 × … × 12?',
          '5 e 10 → 2 zeros',
          'Sobram fatores 2. Quem limita é o 5.',
        ],
        p: [
          'marcar',
          'Marque os números que têm fator 5',
          {
            g: ['5', '8', '10', '12', '15', '16', '20', '24', '25', '30'],
            r: (x) => Number(x) % 5 === 0,
          },
        ],
        itens: [
          {
            p: 'Quantos múltiplos de 5 há de 1 até 30?',
            r: 6,
            v: { 3: 'Esses são só os que terminam em 0.', 5: 'Conte também o 30.' },
            g: 'Conte 5, 10, 15… até 30.',
            n: 'Faça 30 ÷ 5.',
            c: '5, 10, 15, 20, 25 e 30.',
          },
          {
            p: 'Quantos fatores 5 tem o 25?',
            r: 2,
            v: { 1: '25 = 5 × 5.', 5: 'Escreva 25 como multiplicação de números 5.' },
            g: 'Escreva 25 só com fatores 5.',
            n: '25 = 5 × 5.',
            c: '25 traz dois fatores 5.',
          },
          {
            p: 'Em quantos zeros termina o resultado?',
            r: 7,
            v: {
              3: 'O 5 com um número par também faz zero.',
              6: 'O 25 traz um fator 5 a mais.',
              8: 'Só o 25 traz dois fatores 5.',
            },
            g: 'Some todos os fatores 5.',
            n: 'São 6 múltiplos, e um deles conta duas vezes.',
            c: '6 + 1 = 7 fatores 5, cada um com um 2.',
          },
        ],
      },
    },
    {
      i: 312,
      j: 0,
      t: 'fila',
      kind: 'justification',
      rubric: ['Comparei os quadrados.', 'Expliquei por que isso funciona.', 'Escrevi a ordem.'],
      q: 'Ponha em ordem, na reta: raiz de 2, raiz de 3, 1,4 e 1,5. Explique como comparar sem calculadora.',
      o: [],
      e: 'Os quadrados são 1,96, 2, 2,25 e 3. A ordem é 1,4, raiz de 2, 1,5 e raiz de 3.',
      hint: 'Compare os quadrados. Entre números positivos, o maior tem o maior quadrado.',
      variant: 1,
      limit: 4000,
      n: {
        r: 'A ordem na reta',
        d: [
          'Compare os quadrados. Entre números positivos, o maior tem o maior quadrado.',
          'Os quadrados são 2, 3, 1,96 e 2,25. Ponha em ordem.',
        ],
        x: [
          'Qual é maior: raiz de 5 ou 2,2?',
          '2,2² = 4,84 e 4,84 < 5 → raiz de 5',
          'Elevar ao quadrado mantém a ordem dos positivos.',
        ],
        p: [
          'tabela',
          'O quadrado de cada um',
          {
            s: 1,
            i: 4,
            c: ['Número', 'Quadrado'],
            l: [
              ['raiz de 2', '2'],
              ['raiz de 3', '3'],
              ['1,4', '1,96'],
              ['1,5', () => qItem(0, '2,25')],
            ],
          },
        ],
        itens: [
          {
            p: 'Quanto é 1,5²?',
            r: 2.25,
            v: {
              3: 'Isso é 1,5 × 2. Multiplique por ele mesmo.',
              2.5: 'Confira: 1,5 × 1,5.',
              22.5: 'Confira a vírgula.',
            },
            g: 'Multiplique 1,5 por 1,5.',
            n: '15 × 15 = 225. Ponha a vírgula.',
            c: '1,5 × 1,5 = 2,25.',
          },
          {
            p: 'Qual é o menor dos quatro?',
            o: ['1,4', 'raiz de 2', '1,5', 'raiz de 3'],
            r: '1,4',
            v: {
              'raiz de 2': 'O quadrado dela é 2, e o de 1,4 é menor.',
              '1,5': 'O quadrado dele é 2,25.',
              'raiz de 3': 'O quadrado dela é 3, o maior de todos.',
            },
            d: 'Compare os quadrados.',
            n: 'Os quadrados são 2, 3, 1,96 e 2,25.',
            c: '1,96 é o menor quadrado.',
          },
          {
            p: 'Que número fica entre raiz de 2 e raiz de 3?',
            o: ['1,4', '1,5', '1,8', '2'],
            r: '1,5',
            v: {
              2: 'O quadrado de 2 é 4.',
              '1,4': 'O quadrado de 1,4 é menor que 2.',
              '1,8': 'O quadrado de 1,8 é 3,24, maior que 3.',
            },
            d: 'O quadrado dele precisa ficar entre 2 e 3.',
            n: 'Eleve cada opção ao quadrado.',
            c: '2,25 fica entre 2 e 3.',
          },
        ],
      },
    },
    {
      i: 313,
      j: 0,
      t: 'relogio',
      kind: 'justification',
      rubric: ['Li o sinal como distância.', 'Decidi se as pontas entram.', 'Contei todos.'],
      q: 'Numa reta, quais números inteiros ficam a menos de 5 passos do 3? Isso se escreve |x − 3| < 5. Quantos são? Explique.',
      o: [],
      e: 'x fica entre −2 e 8, sem as pontas: de −1 até 7. São 9 números. O 3 está no meio, com 4 de cada lado.',
      hint: '|x − 3| é a distância de x até o 3.',
      variant: 1,
      limit: 4000,
      n: {
        r: 'Inteiros perto do 3',
        d: [
          '|x − 3| é a distância de x até o 3.',
          'Ande menos de 5 para cada lado do 3. As pontas −2 e 8 não entram.',
        ],
        x: [
          'Quantos inteiros têm |x − 1| < 3?',
          'de −1 até 3 → 5',
          'As pontas ficam a exatamente 3 e não entram.',
        ],
        p: [
          'reta',
          'Ande pela reta',
          {
            a: -3,
            z: 9,
            e: 1,
            d: 1,
            i: 3,
            de: 3,
            l: 'x =',
            m: [[3, '3', 1]],
            n: (x) => 'Distância até o 3: ' + Math.abs(x - 3) + '.',
          },
        ],
        itens: [
          {
            p: 'Qual é o maior inteiro que serve?',
            r: 7,
            v: {
              5: 'Some a distância ao 3.',
              8: 'O 8 está a exatamente 5. A distância precisa ser menor.',
            },
            g: 'Ande para a direita do 3, menos de 5 passos.',
            n: 'Com 4 passos você chega a que número?',
            c: '7 está a 4 do 3.',
          },
          {
            p: 'E o menor?',
            r: -1,
            v: {
              0: 'Dá para andar mais um passo.',
              1: 'Dá para andar mais.',
              '-2': 'O −2 está a exatamente 5.',
            },
            g: 'Ande para a esquerda do 3, menos de 5 passos.',
            n: 'Ande 4 passos: 2, 1, 0…',
            c: '−1 está a 4 do 3.',
          },
          {
            p: 'Quantos inteiros são ao todo?',
            r: 9,
            v: {
              8: 'Conte também o próprio 3.',
              10: 'As pontas −2 e 8 não entram.',
              11: 'As pontas −2 e 8 não entram.',
            },
            g: 'Conte de −1 até 7, com os dois.',
            n: 'São 4 de cada lado e mais o 3.',
            c: '4 + 1 + 4 = 9.',
          },
        ],
      },
    },
    {
      i: 314,
      j: 0,
      t: 'relogio',
      kind: 'justification',
      rubric: [
        'Escrevi cada fração como diferença.',
        'Mostrei o que se anula.',
        'Fiquei com a primeira e a última parte.',
      ],
      q: 'Quanto dá 1/(1 × 2) + 1/(2 × 3) + 1/(3 × 4) + … + 1/(9 × 10)? Explique sem somar as nove frações.',
      o: [],
      e: 'Cada fração 1/(n × (n + 1)) é 1/n − 1/(n + 1). As partes do meio se anulam e sobra 1 − 1/10 = 9/10.',
      hint: 'Escreva cada fração como uma diferença: 1/(1 × 2) = 1 − 1/2.',
      variant: 2,
      limit: 4000,
      n: {
        r: 'Soma que se desmonta',
        d: [
          'Escreva cada fração como uma diferença: 1/(1 × 2) = 1 − 1/2.',
          '1/(2 × 3) = 1/2 − 1/3. O que sai numa entra na outra.',
        ],
        x: [
          'Quanto dá 1/(1 × 2) + 1/(2 × 3)?',
          '1 − 1/2 + 1/2 − 1/3 = 2/3',
          'As partes do meio se anulam. Ficam a primeira e a última.',
        ],
        p: [
          'tabela',
          'Some aos poucos',
          {
            s: 1,
            i: 4,
            c: ['Até', 'O que sobra', 'Soma'],
            l: [
              ['1ª fração', '1 − 1/2', '1/2'],
              ['2ª', '1 − 1/3', '2/3'],
              ['3ª', '1 − 1/4', () => qItem(1, '3/4')],
              ['9ª', () => qItem(2, '1 − 1/10'), () => qItem(2, '9/10')],
            ],
          },
        ],
        itens: [
          {
            p: 'Qual diferença é igual a 1/(2 × 3)?',
            o: ['1/2 − 1/3', '1 − 1/3', '1/3 − 1/2', '1/2 + 1/3'],
            r: '1/2 − 1/3',
            v: {
              '1 − 1/3': 'Isso dá 2/3, maior que 1/6.',
              '1/3 − 1/2': 'Isso é negativo.',
              '1/2 + 1/3': 'Isso dá 5/6. A fração é 1/6.',
            },
            d: '1/(2 × 3) é 1/6. Qual conta dá 1/6?',
            n: 'Troque por sextos: 1/2 = 3/6 e 1/3 = 2/6.',
            c: '3/6 − 2/6 = 1/6.',
          },
          {
            p: 'Quanto dá a soma das três primeiras frações?',
            r: 0.75,
            v: { 0.25: 'Isso é o que falta para 1.' },
            g: 'Some 1/2, 1/6 e 1/12. Ou use 1 menos a última parte.',
            n: 'Faça 1 − 1/4.',
            c: '1/2 + 1/6 + 1/12 = 9/12 = 3/4.',
          },
          {
            p: 'E a soma das nove?',
            r: 0.9,
            v: { 1: 'Falta tirar a última parte.', 0.1: 'Isso é o que falta para 1.' },
            g: 'Sobram só a primeira parte e a última.',
            n: 'A última parte é 1/10.',
            c: '1 − 1/10 = 9/10.',
          },
        ],
      },
    },
    {
      i: 315,
      j: 0,
      t: 'relogio',
      kind: 'justification',
      rubric: [
        'Somei as velocidades dos trens.',
        'Achei o tempo até o encontro.',
        'Usei esse tempo para o pássaro.',
      ],
      q: 'Dois trens estão a 300 km um do outro. Eles vêm um contra o outro, a 70 e a 80 km por hora. Um pássaro voa a 100 km por hora, indo e voltando entre eles, até os trens se encontrarem. Quanto o pássaro voa? Explique.',
      o: [],
      e: 'Os trens se aproximam 150 km por hora. Eles se encontram em 300 ÷ 150 = 2 horas. O pássaro voa essas 2 horas, a 100 km por hora: 200 km.',
      hint: 'Não siga o vai e volta. Pergunte por quanto tempo o pássaro voa.',
      variant: 3,
      limit: 4000,
      n: {
        r: 'O voo do pássaro',
        d: [
          'Não siga o vai e volta. Pergunte por quanto tempo o pássaro voa.',
          'Os trens se aproximam 70 + 80 km a cada hora. Em quantas horas somem os 300 km?',
        ],
        x: [
          'Duas pessoas a 20 km andam uma contra a outra, a 4 e a 6 km por hora. Quando se encontram?',
          '20 ÷ 10 = 2 horas',
          'Quem vem de frente soma as velocidades.',
        ],
        p: [
          'figura',
          'Passe o tempo',
          {
            l: 'Minutos',
            a: 0,
            z: 120,
            d: 15,
            i: 0,
            v: (x) => {
              const X = (k) => 30 + (340 * k) / 300,
                a = (70 * x) / 60,
                b = 300 - (80 * x) / 60
              return (
                line(30, 100, 370, 100, qCores[4], 4) +
                qCaixa(X(a) - 22, 78, 22, 18, qCores[0]) +
                qCaixa(X(b), 78, 22, 18, qCores[1]) +
                qTexto(30, 128, '0 km', 'start') +
                qTexto(370, 128, '300 km', 'end')
              )
            },
            n: (x) =>
              x === 120
                ? 'Os trens se encontram.'
                : 'Faltam ' + qNum(300 - (150 * x) / 60, 1) + ' km entre os trens.',
          },
        ],
        itens: [
          {
            p: 'Quantos quilômetros os trens se aproximam por hora?',
            r: 150,
            v: {
              10: 'Eles vêm um contra o outro. As velocidades se somam.',
              75: 'Some as duas. Não faça a média.',
            },
            g: 'Em 1 hora, um anda 70 km e o outro, 80 km.',
            n: 'Faça 70 + 80.',
            c: '70 + 80 = 150 km por hora.',
          },
          {
            p: 'Em quantas horas se encontram?',
            r: 2,
            v: { 4: 'São 300 km no total, não 600.', 0.5: 'Divida a distância pela aproximação.' },
            g: 'Faltam 300 km, e eles diminuem 150 por hora.',
            n: 'Faça 300 ÷ 150.',
            c: '300 ÷ 150 = 2 horas.',
          },
          {
            p: 'Quantos quilômetros o pássaro voa?',
            r: 200,
            v: {
              100: 'Isso é em 1 hora.',
              300: 'Ele não faz só o caminho entre os trens. Use o tempo de voo.',
            },
            g: 'O pássaro voa durante todo esse tempo, a 100 km por hora.',
            n: 'São 2 horas a 100 km por hora.',
            c: '2 × 100 = 200 km.',
          },
        ],
      },
    },
    {
      i: 316,
      j: 0,
      t: 'relogio',
      kind: 'justification',
      rubric: [
        'Achei quanto cada ponteiro anda.',
        'Usei a diferença entre eles.',
        'Dividi os 90° por essa diferença.',
      ],
      q: 'Às 3 horas, os ponteiros do relógio formam 90°. Quantos minutos depois eles ficam um em cima do outro pela primeira vez? Explique.',
      o: [],
      e: 'O ponteiro grande ganha 6 − 0,5 = 5,5° por minuto. 90 ÷ 5,5 dá 16 e quase 0,4: perto de 3h16.',
      hint: 'Em 1 minuto, o ponteiro grande anda 6° e o pequeno, 0,5°.',
      variant: 4,
      limit: 4000,
      n: {
        r: 'Ponteiros juntos',
        d: [
          'Em 1 minuto, o ponteiro grande anda 6° e o pequeno, 0,5°.',
          'O grande ganha 5,5° por minuto. Quantos minutos para tirar 90°?',
        ],
        x: [
          'Às 2 horas, quantos graus o ponteiro grande precisa ganhar para alcançar o pequeno?',
          '2 × 30 = 60°',
          'De um número ao outro do relógio são 30°.',
        ],
        p: [
          'figura',
          'Passe os minutos',
          {
            l: 'Minutos',
            a: 0,
            z: 20,
            i: 0,
            v: (x) => {
              const p = (g, r) => [
                  200 + r * Math.sin((g * Math.PI) / 180),
                  95 - r * Math.cos((g * Math.PI) / 180),
                ],
                a = p(6 * x, 62),
                b = p(90 + 0.5 * x, 42)
              return (
                qRoda(200, 95, 80, qCores[4]) +
                range(12)
                  .map((k) => {
                    const q = p(30 * k, 70)
                    return qPonto(q[0], q[1], 3, qCores[4])
                  })
                  .join('') +
                line(200, 95, a[0], a[1], qCores[0], 5) +
                line(200, 95, b[0], b[1], qCores[2], 6)
              )
            },
            n: (x) => {
              const f = 90 - 5.5 * x
              return f > 0
                ? 'Faltam ' + qNum(f, 1) + '° para o grande alcançar.'
                : 'O grande já passou ' + qNum(-f, 1) + '°.'
            },
          },
        ],
        itens: [
          {
            p: 'Quantos graus o ponteiro grande anda em 1 minuto?',
            r: 6,
            v: {
              1: 'A volta tem 360° e 60 minutos.',
              30: 'Isso é em 5 minutos.',
              360: 'Isso é em 1 hora.',
            },
            g: 'Ele dá uma volta de 360° em 60 minutos.',
            n: 'Faça 360 ÷ 60.',
            c: '360 ÷ 60 = 6°.',
          },
          {
            p: 'Quantos graus ele ganha do pequeno por minuto?',
            r: 5.5,
            v: {
              6: 'O pequeno também anda: 0,5° por minuto.',
              6.5: 'O pequeno anda para o mesmo lado. Tire, não some.',
            },
            g: 'O pequeno anda 0,5° por minuto, para o mesmo lado.',
            n: 'Faça 6 − 0,5.',
            c: '6 − 0,5 = 5,5°.',
          },
          {
            p: 'Quantos minutos inteiros passam antes de se juntarem?',
            r: 16,
            v: {
              15: 'Aos 15 minutos o pequeno já saiu do 3.',
              17: 'Aos 17 minutos o grande já passou.',
            },
            g: 'Divida 90 por 5,5 e fique com a parte inteira.',
            n: '5,5 × 10 = 55. Quantas vezes o 5,5 ainda cabe nos 35 que faltam?',
            c: '90 ÷ 5,5 dá 16 e mais um pouco.',
          },
        ],
      },
    },
    {
      i: 337,
      j: 0,
      t: 'calendario',
      kind: 'justification',
      rubric: [
        'Contei os anos que se dividem por 4.',
        'Conferi o ano que termina em 00.',
        'Tirei a exceção.',
      ],
      q: 'O ano com 366 dias é o bissexto. Ele acontece quando o número do ano se divide por 4. Mas os anos que terminam em 00 só entram se o número se divide por 400. Quantos bissextos há de 2001 até 2100? Explique.',
      o: [],
      e: 'De 2001 a 2100 há 25 anos que se dividem por 4. O 2100 termina em 00 e não se divide por 400, então sai. São 24 anos bissextos.',
      hint: 'Conte os anos que se dividem por 4: 2004, 2008… até 2100.',
      variant: 1,
      limit: 4000,
      n: {
        r: 'Anos bissextos',
        d: [
          'Conte os anos que se dividem por 4: 2004, 2008… até 2100.',
          'Depois confira o 2100: ele termina em 00. Divide por 400?',
        ],
        x: [
          'De 1801 a 1900, quantos anos se dividem por 4? E quantos são bissextos?',
          '25 e 24, porque 1900 não se divide por 400',
          'A regra tem uma exceção. Conte tudo e depois tire.',
        ],
        p: [
          'tabela',
          'Teste alguns anos',
          {
            s: 1,
            i: 4,
            c: ['Ano', 'Por 4', 'Final 00', 'Por 400', 'Bissexto'],
            l: [
              ['2000', 'sim', 'sim', 'sim', 'sim'],
              ['2026', 'não', 'não', '·', 'não'],
              ['2028', 'sim', 'não', '·', 'sim'],
              ['2100', 'sim', 'sim', () => qItem(1, 'não'), () => qItem(1, 'não')],
            ],
          },
        ],
        itens: [
          {
            p: 'Quantos anos de 2001 a 2100 se dividem por 4?',
            r: 25,
            v: { 24: 'Conte também o 2100.', 100: 'Só um em cada quatro anos.' },
            g: 'São 100 anos, e um em cada quatro se divide por 4.',
            n: 'Faça 100 ÷ 4.',
            c: '2004, 2008, …, 2100: 25 anos.',
          },
          {
            p: '2100 será bissexto?',
            o: ['Sim', 'Não'],
            r: 'Não',
            v: { Sim: 'Ele termina em 00. Precisa se dividir por 400.' },
            d: 'Ele termina em 00. Que regra vale?',
            n: '400 × 5 = 2.000 e 400 × 6 = 2.400. O 2.100 aparece?',
            c: '2.100 não se divide por 400.',
          },
          {
            p: 'Quantos bissextos há de 2001 até 2100?',
            r: 24,
            v: { 25: 'O 2100 não entra.', 26: 'Tire o 2100, não some.' },
            g: 'Tire a exceção dos anos que se dividem por 4.',
            n: 'São 25 e um deles não vale.',
            c: '25 − 1 = 24.',
          },
        ],
      },
    },
    {
      i: 317,
      j: 0,
      t: 'regua',
      kind: 'justification',
      rubric: [
        'Contei os passos em ordem.',
        'Disse quanto há em cada jarra.',
        'Cheguei aos 4 litros.',
      ],
      q: 'Você tem uma jarra de 5 litros e outra de 3 litros, sem marcas, e água à vontade. Como medir exatamente 4 litros? Explique cada passo.',
      o: [],
      e: 'Encha a de 5 e passe 3 para a outra: sobram 2. Esvazie a de 3 e ponha os 2 nela. Encha a de 5 de novo e complete a de 3 com 1 litro. Ficam 4 litros na de 5.',
      hint: 'Encha a de 5 e passe água para a de 3 até encher.',
      variant: 1,
      limit: 4000,
      n: {
        r: 'Medir 4 litros',
        d: [
          'Encha a de 5 e passe água para a de 3 até encher.',
          'Sobram 2 na de 5. Esvazie a de 3 e ponha esses 2 nela. O que falta para encher a de 3?',
        ],
        x: [
          'Com jarras de 5 e 3 litros, como medir 2 litros?',
          '5 − 3 = 2',
          'Passar água de uma jarra para a outra faz uma subtração.',
        ],
        p: [
          'tabela',
          'O caminho',
          {
            s: 1,
            i: 6,
            c: ['Passo', 'Jarra de 5', 'Jarra de 3'],
            l: [
              ['encha a de 5', '5', '0'],
              ['passe para a de 3', () => qItem(0, '2'), '3'],
              ['esvazie a de 3', () => qItem(0, '2'), '0'],
              ['passe o que sobrou', '0', () => qItem(0, '2')],
              ['encha a de 5', '5', () => qItem(0, '2')],
              ['complete a de 3', () => qItem(2, '4'), '3'],
            ],
          },
        ],
        itens: [
          {
            p: 'Encha a de 5 e passe água até encher a de 3. Quantos litros sobram na de 5?',
            r: 2,
            v: { 3: 'Isso é o que foi para a outra.', 5: 'Parte da água foi para a jarra de 3.' },
            g: 'Saem 3 litros dos 5.',
            n: 'Faça 5 − 3.',
            c: '5 − 3 = 2 litros.',
          },
          {
            p: 'Os 2 litros vão para a jarra de 3, vazia. Quantos litros ainda cabem nela?',
            r: 1,
            v: { 2: 'Isso é o que ela já tem.', 3: 'Ela já tem 2 litros.' },
            g: 'Nela cabem 3 litros, e já há 2.',
            n: 'Faça 3 − 2.',
            c: 'Cabe só mais 1 litro.',
          },
          {
            p: 'Encha a de 5 de novo e complete a de 3. Quantos litros ficam na de 5?',
            r: 4,
            v: {
              2: 'Agora só sai 1 litro, porque a de 3 já tinha 2.',
              5: 'Um pouco de água foi completar a outra.',
            },
            g: 'A de 3 recebe só o que falta para encher.',
            n: 'Faça 5 − 1.',
            c: '5 − 1 = 4 litros.',
          },
        ],
      },
    },
    {
      i: 336,
      j: 0,
      t: 'medidas-unidades',
      kind: 'justification',
      rubric: [
        'Dividi pessoas por área.',
        'Comparei os dois valores.',
        'Expliquei por que o total engana.',
      ],
      q: 'A cidade A tem 120.000 pessoas em 300 km². A cidade B tem 90.000 pessoas em 150 km². Qual tem mais gente por espaço? Explique por que o total de pessoas não basta.',
      o: [],
      e: 'A: 120.000 ÷ 300 = 400 pessoas por km². B: 90.000 ÷ 150 = 600. B tem menos gente no total, mas também menos espaço, e por isso é mais cheia.',
      hint: 'Ache quantas pessoas há em cada quilômetro quadrado.',
      variant: 1,
      limit: 4000,
      n: {
        r: 'Pessoas por km²',
        d: [
          'Ache quantas pessoas há em cada quilômetro quadrado.',
          'Divida as pessoas pela área em cada cidade e compare.',
        ],
        x: [
          'Uma sala de 20 m² tem 10 pessoas e outra de 30 m² tem 12. Qual está mais cheia?',
          '0,5 e 0,4 por m² → a primeira',
          'Só dá para comparar quando a área é a mesma: 1 m².',
        ],
        p: [
          'tabela',
          'Pessoas em cada km²',
          {
            s: 1,
            i: 2,
            c: ['Cidade', 'Conta', 'Por km²'],
            l: [
              ['A', '120.000 ÷ 300', () => qItem(0, '400')],
              ['B', '90.000 ÷ 150', () => qItem(1, '600')],
            ],
          },
        ],
        itens: [
          {
            p: 'Quantas pessoas por km² tem a cidade A?',
            r: 400,
            v: { 40: 'Confira os zeros.', 119700: 'Aqui se divide, não se tira.' },
            g: 'Divida as pessoas pela área.',
            n: 'Corte dois zeros dos dois números. Fica 1.200 ÷ 3.',
            c: '120.000 ÷ 300 = 400.',
          },
          {
            p: 'E a cidade B?',
            r: 600,
            v: { 60: 'Confira os zeros.', 300: 'A área de B é 150 km².' },
            g: 'Divida as pessoas pela área de B.',
            n: '90.000 ÷ 150 é o mesmo que 9.000 ÷ 15.',
            c: '90.000 ÷ 150 = 600.',
          },
          {
            p: 'Qual cidade tem mais gente por espaço?',
            o: ['A', 'B', 'As duas igual'],
            r: 'B',
            v: {
              A: 'A tem mais pessoas, mas muito mais espaço.',
              'As duas igual': 'Compare 400 com 600.',
            },
            d: 'Compare as pessoas em cada km².',
            n: 'São 400 em A e 600 em B.',
            c: '600 é mais que 400.',
          },
        ],
      },
    },
    {
      i: 363,
      j: 0,
      t: 'mdc',
      kind: 'justification',
      rubric: [
        'Disse que não sobrar quer dizer dividir os dois comprimentos.',
        'Encontrei o maior comprimento que divide os dois.',
        'Expliquei por que um corte maior deixaria sobra.',
      ],
      q: 'Você tem tiras de 30 e 45 cm. Quer cortá-las em pedaços iguais do maior comprimento inteiro possível, sem sobra. Qual comprimento serve? Por que não pode ser maior?',
      o: [],
      e: '15 cm, o MDC. Um comprimento que serve deve dividir os dois; todo divisor comum é no máximo o MDC.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 364,
      j: 0,
      t: 'mdc',
      kind: 'justification',
      rubric: [
        'Disse que passam os mesmos dentes.',
        'Achei o primeiro múltiplo dos dois.',
        'Contei as voltas de cada uma.',
      ],
      q: 'Uma engrenagem de 72 dentes gira outra de 48. As duas têm uma marca, e as marcas começam juntas. Depois de quantas voltas de cada uma as marcas se encontram de novo? Justifique.',
      o: [],
      e: 'O primeiro número de dentes que se divide por 72 e por 48 é 144. A maior dá 144 ÷ 72 = 2 voltas e a menor, 144 ÷ 48 = 3 voltas.',
      hint: 'As duas passam o mesmo número de dentes. A marca volta depois de voltas inteiras.',
      variant: 2,
      limit: 4000,
      n: {
        r: 'Marcas juntas de novo',
        d: [
          'As duas passam o mesmo número de dentes. A marca volta depois de voltas inteiras.',
          'Procure o primeiro número que se divide por 72 e por 48.',
        ],
        x: [
          'Engrenagens de 20 e 30 dentes: quando as marcas se encontram?',
          '60 dentes → 3 voltas e 2 voltas',
          'É o primeiro número que está nas duas listas de voltas.',
        ],
        p: [
          'teste',
          'Gire a engrenagem de 72',
          {
            l: 'Voltas da maior',
            a: 1,
            z: 6,
            i: 1,
            f: (x) => 'Passaram ' + 72 * x + ' dentes',
            n: (x) =>
              'A menor deu ' +
              (x % 2
                ? qNum((72 * x) / 48, 1) + ' voltas. A marca dela está do lado contrário.'
                : (72 * x) / 48 + ' voltas inteiras.'),
          },
        ],
        itens: [
          {
            p: 'Depois de quantos dentes as marcas se encontram?',
            r: 144,
            v: {
              24: 'Esse é o maior número que divide os dois. Procure um que os dois dividem.',
              120: 'Você somou. Procure um múltiplo dos dois.',
              3456: 'Elas se encontram antes disso.',
            },
            g: 'Procure o primeiro número que se divide por 72 e por 48.',
            n: '72 ÷ 48 não é inteiro. Teste o dobro de 72.',
            c: '144 = 2 × 72 = 3 × 48.',
          },
          {
            p: 'Quantas voltas dá a engrenagem maior?',
            r: 2,
            v: {
              1: 'Com 1 volta, a menor deu uma volta e meia.',
              3: 'Essas são as voltas da menor.',
            },
            g: 'Divida os dentes que passaram por 72.',
            n: '144 ÷ 72.',
            c: '144 ÷ 72 = 2.',
          },
          {
            p: 'E a menor?',
            r: 3,
            v: { 2: 'Essas são as voltas da maior.', 1.5: 'Isso é em 1 volta da maior.' },
            g: 'Divida os dentes que passaram por 48.',
            n: '144 ÷ 48.',
            c: '144 ÷ 48 = 3.',
          },
        ],
      },
    },
    {
      i: 365,
      j: 0,
      t: 'mdc',
      kind: 'justification',
      rubric: [
        'Resolvi um piso pequeno.',
        'Cortei o piso em pedaços iguais.',
        'Multipliquei pelos pedaços da diagonal.',
      ],
      q: 'Num piso de 12 por 18 quadradinhos, traça-se a diagonal de um canto ao outro. Quantos quadradinhos ela atravessa? Explique.',
      o: [],
      e: 'O maior número que divide 12 e 18 é 6. O piso tem, na diagonal, 6 pedaços de 2 por 3, e cada um tem 4 quadradinhos atravessados: 24. É o mesmo que 12 + 18 − 6.',
      hint: 'Comece com um piso de 2 por 3 e conte.',
      variant: 3,
      limit: 4000,
      n: {
        r: 'A diagonal do piso',
        d: [
          'Comece com um piso de 2 por 3 e conte.',
          'A diagonal passa por cantos no caminho. O piso se corta em pedaços iguais, de 2 por 3.',
        ],
        x: [
          'Num piso de 4 por 6, quantos quadradinhos a diagonal atravessa?',
          '2 pedaços de 2 por 3 → 2 × 4 = 8',
          'Nos cantos ela pula de um pedaço para o outro.',
        ],
        p: [
          'figura',
          'Um pedaço de 2 por 3',
          {
            l: 'Pedaços',
            a: 1,
            z: 3,
            i: 1,
            v: (x) => {
              const e = [40, 24, 17][x - 1],
                w = 3 * x * e,
                h = 2 * x * e,
                X = 200 - w / 2,
                Y = 90 - h / 2
              return (
                range(2 * x)
                  .flatMap((a) =>
                    range(3 * x).map((b) =>
                      qCaixa(
                        X + b * e + 1,
                        Y + (2 * x - 1 - a) * e + 1,
                        e - 2,
                        e - 2,
                        qCores[3 * a < 2 * (b + 1) && 2 * b < 3 * (a + 1) ? 3 : 4],
                        0.45,
                      ),
                    ),
                  )
                  .join('') + line(X, Y + h, X + w, Y, qCores[2], 3)
              )
            },
            n: (x) => 'Piso de ' + 2 * x + ' por ' + 3 * x + '.',
          },
        ],
        itens: [
          {
            p: 'Num piso de 2 por 3, quantos quadradinhos a diagonal atravessa?',
            r: 4,
            v: {
              3: 'Conte também o que ela corta só na ponta.',
              5: 'Ela cruza duas linhas ao mesmo tempo? Conte no desenho.',
              6: 'Ela não passa por todos.',
            },
            g: 'Conte os pintados no desenho.',
            n: 'A diagonal cruza 1 linha deitada e 2 em pé. Cada cruzamento entra num quadradinho novo.',
            c: '1 + 1 + 2 = 4.',
          },
          {
            p: 'Quantos pedaços de 2 por 3 a diagonal do piso de 12 por 18 atravessa?',
            r: 6,
            v: {
              3: '12 ÷ 2 e 18 ÷ 3 dão o mesmo número.',
              36: 'Esses são todos os pedaços do piso. A diagonal passa só por alguns.',
            },
            g: 'A diagonal passa por um pedaço a cada 2 linhas.',
            n: 'Faça 12 ÷ 2.',
            c: '12 ÷ 2 = 18 ÷ 3 = 6.',
          },
          {
            p: 'Quantos quadradinhos ela atravessa ao todo?',
            r: 24,
            v: {
              29: 'Isso valeria se ela não passasse por nenhum canto.',
              30: 'Nos cantos ela cruza duas linhas de uma vez.',
              216: 'Essa é a quantidade do piso inteiro.',
            },
            g: 'Multiplique os pedaços pelos quadradinhos de cada um.',
            n: 'São 6 pedaços com 4 cada.',
            c: '6 × 4 = 24.',
          },
        ],
      },
    },
    {
      i: 366,
      j: 0,
      t: 'mdc',
      kind: 'justification',
      rubric: [
        'Achei os dois lados extremos.',
        'Calculei as duas áreas.',
        'Expliquei por que o erro cresce.',
      ],
      q: 'O lado de um quadrado foi medido: 10 cm, com erro de até 0,1 cm. Entre que valores pode estar a área? Explique por que o erro da área é maior.',
      o: [],
      e: 'O lado fica entre 9,9 e 10,1. A área fica entre 98,01 e 102,01 cm². O lado erra 1%, e a área erra perto de 2%, porque o erro entra duas vezes.',
      hint: 'O lado real está entre 9,9 e 10,1 cm.',
      variant: 4,
      limit: 4000,
      n: {
        r: 'O erro da área',
        d: [
          'O lado real está entre 9,9 e 10,1 cm.',
          'Calcule a área com o menor lado e com o maior.',
        ],
        x: [
          'Um lado mede 5 cm, com erro de até 0,1. Qual é a maior área possível?',
          '5,1² = 26,01',
          'O erro do lado entra nas duas medidas da área.',
        ],
        p: [
          'tabela',
          'Do lado para a área',
          {
            s: 1,
            i: 3,
            c: ['Lado', 'Conta', 'Área em cm²'],
            l: [
              [() => qItem(0, '9,9'), 'lado × lado', () => qItem(1, '98,01')],
              ['10', '10 × 10', '100'],
              ['10,1', 'lado × lado', () => qItem(2, '102,01')],
            ],
          },
        ],
        itens: [
          {
            p: 'Qual é o menor lado possível, em centímetros?',
            r: 9.9,
            v: { 9: 'O erro é de 0,1, não de 1.', 10.1: 'Esse é o maior.' },
            g: 'Tire o erro da medida.',
            n: 'Faça 10 − 0,1.',
            c: '10 − 0,1 = 9,9 cm.',
          },
          {
            p: 'Qual é a menor área possível, em cm²?',
            r: 98.01,
            v: {
              99: 'Multiplique 9,9 por 9,9.',
              99.9: 'O erro é do lado, não da área.',
              19.8: 'Você dobrou o lado. Multiplique por ele mesmo.',
            },
            g: 'Multiplique o menor lado por ele mesmo.',
            n: '9,9 × 9,9. Compare com 99 × 99 = 9.801.',
            c: '9,9 × 9,9 = 98,01 cm².',
          },
          {
            p: 'E a maior, em cm²?',
            r: 102.01,
            v: {
              101: 'Multiplique 10,1 por 10,1.',
              100.1: 'O erro é do lado, não da área.',
              20.2: 'Você dobrou o lado. Multiplique por ele mesmo.',
            },
            g: 'Multiplique o maior lado por ele mesmo.',
            n: '10,1 × 10,1. Compare com 101 × 101 = 10.201.',
            c: '10,1 × 10,1 = 102,01 cm².',
          },
        ],
      },
    },
    {
      i: 382,
      j: 0,
      t: 'algoritmos',
      kind: 'justification',
      rubric: [
        'Mostrei que quem divide a e b também divide o resto r.',
        'Mostrei que quem divide b e r também divide a.',
        'Concluí que o maior divisor comum é o mesmo nos dois pares.',
      ],
      q: 'Por que o algoritmo de Euclides preserva o MDC ao trocar o par (a,b) por (b,r), com a=qb+r e b positivo?',
      o: [],
      e: 'Um divisor comum de a e b divide a−qb=r. Reciprocamente, um divisor comum de b e r divide qb+r=a. Os conjuntos de divisores comuns são iguais.',
      hint: 'Registre o estado a cada ação e respeite a ordem e a parada.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 344,
      j: 0,
      t: 'fracoes',
      kind: 'justification',
      rubric: [
        'Tirei a segunda parte do que sobrou, e não do começo.',
        'Calculei o que sobra para A e para B.',
        'Expliquei por que a ordem não muda a sobra.',
      ],
      q: 'Duas pessoas usam uma coleção de 60 peças: A usa metade e depois um terço do restante. B usa um terço e depois metade do restante. Compare o que sobra e explique.',
      o: [],
      e: 'Ambas deixam 20. Os fatores de sobra são 1/2 e 2/3; em qualquer ordem, sobra (1/2)×(2/3)=1/3 do total.',
      hint: 'Marque qual é o todo antes e depois de cada ação.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 345,
      j: 0,
      t: 'fracoes',
      kind: 'justification',
      rubric: ['Achei a parte que não muda.', 'Usei a porcentagem nova dela.', 'Calculei o total.'],
      q: 'Uma melancia de 10 kg tem 99% de água. Depois de um tempo ao sol, ela fica com 98% de água. Quantos quilos ela pesa agora? Explique.',
      o: [],
      e: 'A parte sem água pesa 0,1 kg e não muda. No fim ela é 2% do peso. Se 2% são 0,1 kg, o total é 0,1 ÷ 0,02 = 5 kg.',
      hint: 'O que não é água não muda. Quanto pesa essa parte?',
      variant: 2,
      limit: 4000,
      n: {
        r: 'A melancia',
        d: [
          'O que não é água não muda. Quanto pesa essa parte?',
          'A parte sem água pesa 0,1 kg. Antes era 1% do total. Agora é 2%.',
        ],
        x: [
          'Uma fruta de 5 kg com 98% de água passa a ter 96%. Quanto pesa?',
          '0,1 kg é 4% → 2,5 kg',
          'Se a porcentagem da parte fixa dobra, o total cai pela metade.',
        ],
        p: [
          'teste',
          'Mude o peso de agora',
          {
            l: 'Peso',
            a: 1,
            z: 10,
            i: 10,
            w: (x) => x + ' kg',
            f: (x) => 'Sem água: ' + qItem(0, '0,1') + ' de ' + x + ' kg',
            n: (x) => 'A água é ' + qNum(100 - 10 / x, 1) + '% do peso.',
          },
        ],
        itens: [
          {
            p: 'Quantos quilos pesa a parte que não é água?',
            r: 0.1,
            v: { 1: 'Isso é 10% de 10 kg. Aqui é 1%.', 9.9: 'Essa é a água.' },
            g: 'Se 99% é água, quanto sobra?',
            n: 'Ache 1% de 10 kg.',
            c: '1% de 10 kg são 0,1 kg.',
          },
          {
            p: 'No fim, essa parte é que porcentagem do peso?',
            r: 2,
            v: { 1: 'Isso era no começo.', 98: 'Essa é a água.' },
            g: 'Agora a água é 98%.',
            n: 'Faça 100 − 98.',
            c: '100 − 98 = 2%.',
          },
          {
            p: 'Quantos quilos a melancia pesa agora?',
            r: 5,
            v: {
              9: 'Use a parte que não muda.',
              9.9: 'Ela perdeu muito mais água do que 1% parece dizer.',
              9.8: 'Os 98% são do peso novo, não do antigo.',
            },
            g: '0,1 kg é 2% do peso novo.',
            n: 'Se 2% são 0,1 kg, quanto são 100%? Multiplique por 50.',
            c: '50 × 0,1 = 5 kg.',
          },
        ],
      },
    },
    {
      i: 346,
      j: 0,
      t: 'fracoes',
      kind: 'justification',
      rubric: [
        'Calculei os dois aumentos.',
        'Usei 121 como base do desconto.',
        'Expliquei por que não é 20%.',
      ],
      q: 'Um preço subiu 10% num mês e mais 10% no outro. Que desconto, de uma vez só, faz ele voltar ao valor do começo? Explique por que não é 20%.',
      o: [],
      e: 'De 100 vai a 110 e a 121. Para voltar, saem 21 de 121, que é perto de 17,4%. A base agora é maior, por isso a porcentagem é menor que 21%.',
      hint: 'Comece com R$ 100. Quanto fica depois dos dois aumentos?',
      variant: 3,
      limit: 4000,
      n: {
        r: 'De volta ao começo',
        d: [
          'Comece com R$ 100. Quanto fica depois dos dois aumentos?',
          'Fica R$ 121. Para voltar a 100, tire 21. Que porcentagem de 121 é isso?',
        ],
        x: [
          'Um preço subiu 25%. Que desconto devolve ao começo?',
          'de 125 para 100: 25 ÷ 125 = 20%',
          'A base do desconto é o preço que já subiu.',
        ],
        p: [
          'tabela',
          'A partir de R$ 100',
          {
            s: 1,
            i: 4,
            c: ['Passo', 'Conta', 'Preço'],
            l: [
              ['começo', '', '100'],
              ['1º aumento', '100 + 10', '110'],
              ['2º aumento', '110 + 11', () => qItem(0, '121')],
              ['volta', () => qItem(1, '121 − 21'), '100'],
            ],
          },
        ],
        itens: [
          {
            p: 'Um preço de R$ 100 chega a quantos reais depois dos dois aumentos?',
            r: 121,
            v: {
              110: 'Falta o segundo aumento.',
              120: 'O segundo aumento é sobre 110, não sobre 100.',
            },
            g: 'Aumente 10% e depois aumente 10% do valor novo.',
            n: '110 + 10% de 110.',
            c: '110 + 11 = R$ 121.',
          },
          {
            p: 'Quantos reais saem para voltar a R$ 100?',
            r: 21,
            v: { 20: 'O preço agora é 121.', 121: 'Esse é o preço. Quanto passa de 100?' },
            g: 'Compare 121 com 100.',
            n: 'Faça 121 − 100.',
            c: '121 − 100 = R$ 21.',
          },
          {
            p: 'Esse desconto é perto de que porcentagem?',
            o: ['21%', '20%', '17%', '10%'],
            r: '17%',
            v: {
              '21%': '21 é sobre 100. A base agora é 121.',
              '20%': '20% de 121 passa de 24.',
              '10%': '10% de 121 são só 12,10.',
            },
            d: 'A base é 121. Compare 21 com 121.',
            n: '10% de 121 são 12,10. E 20% são 24,20.',
            c: '21 ÷ 121 dá perto de 0,17.',
          },
        ],
      },
    },
    {
      i: 347,
      j: 0,
      t: 'fracoes',
      kind: 'justification',
      rubric: [
        'Calculei os dois.',
        'Disse qual é a base em cada um.',
        'Expliquei de onde vem a diferença.',
      ],
      q: 'R$ 1.000 rendem 10% ao ano por 3 anos. Num banco, os juros são sempre sobre os R$ 1.000. No outro, são sobre o total de cada ano. Quanto dá cada um e por que a diferença cresce?',
      o: [],
      e: 'Sempre sobre 1.000: 1.000 + 3 × 100 = R$ 1.300. Sobre o total: 1.000 × 1,1 × 1,1 × 1,1 = R$ 1.331. A diferença de R$ 31 é juro sobre juro, e cresce a cada ano.',
      hint: 'No primeiro, entram sempre R$ 100 por ano.',
      variant: 4,
      limit: 4000,
      n: {
        r: 'Dois jeitos de render',
        d: [
          'No primeiro, entram sempre R$ 100 por ano.',
          'No segundo, multiplique por 1,1 a cada ano: 1.100, 1.210…',
        ],
        x: [
          'R$ 100 a 20% por 2 anos: quanto dá nos dois jeitos?',
          '140 e 144',
          'A diferença é o juro que o próprio juro rendeu.',
        ],
        p: [
          'tabela',
          'Ano a ano',
          {
            s: 1,
            i: 4,
            c: ['Ano', 'Sobre os 1.000', 'Sobre o total'],
            l: [
              ['0', '1.000', '1.000'],
              ['1', '1.100', '1.100'],
              ['2', '1.200', '1.210'],
              ['3', () => qItem(0, '1.300'), () => qItem(1, '1.331')],
            ],
          },
        ],
        itens: [
          {
            p: 'Com juros sempre sobre os R$ 1.000, quantos reais há depois de 3 anos?',
            r: 1300,
            v: {
              300: 'Esses são só os juros.',
              1100: 'Isso é depois de 1 ano.',
              1331: 'Esse é o outro banco.',
            },
            g: 'Entram R$ 100 por ano.',
            n: 'Faça 1.000 + 3 × 100.',
            c: '1.000 + 300 = R$ 1.300.',
          },
          {
            p: 'E com juros sobre o total de cada ano?',
            r: 1331,
            v: { 1210: 'Isso é depois de 2 anos.', 1300: 'Os juros do 2º ano são sobre 1.100.' },
            g: 'Multiplique por 1,1 a cada ano.',
            n: 'Depois de 2 anos são 1.210. Some 10% de 1.210.',
            c: '1.210 + 121 = R$ 1.331.',
          },
          {
            p: 'Qual dos dois cresce multiplicando, e não em linha reta?',
            o: ['O primeiro banco', 'O segundo banco', 'Os dois'],
            r: 'O segundo banco',
            v: {
              'O primeiro banco': 'Ele soma sempre 100. Isso é uma linha reta.',
              'Os dois': 'O primeiro soma sempre o mesmo valor.',
            },
            d: 'Um soma sempre o mesmo. O outro multiplica sempre pelo mesmo.',
            n: 'Os aumentos do segundo são 100, 110, 121.',
            c: 'O segundo multiplica por 1,1 a cada ano.',
          },
        ],
      },
    },
    {
      i: 348,
      j: 0,
      t: 'porcentagem',
      kind: 'justification',
      rubric: [
        'Comparei cada grupo.',
        'Comparei o total.',
        'Expliquei o tamanho diferente dos grupos.',
      ],
      q: 'Dois remédios foram testados. A curou 9 de 10 jovens e 30 de 90 idosos. B curou 80 de 90 jovens e 3 de 10 idosos. Qual vai melhor em cada grupo? E no total? Explique o que acontece.',
      o: [],
      e: 'Nos jovens, A cura 90% e B, 89%. Nos idosos, A cura 33% e B, 30%. A é melhor nos dois grupos. No total, A tem 39% e B, 83%, porque B foi testado quase só em jovens, que se curam mais.',
      hint: 'Compare primeiro só os jovens: 9 de 10 e 80 de 90.',
      variant: 1,
      limit: 4000,
      n: {
        r: 'Grupos e total',
        d: [
          'Compare primeiro só os jovens: 9 de 10 e 80 de 90.',
          'Agora some os grupos: cada remédio teve 100 pacientes. Quem recebeu mais idosos?',
        ],
        x: [
          'A acerta 1 de 1 fácil e 1 de 9 difíceis. B acerta 8 de 9 fáceis e 0 de 1. Quem acerta mais no total?',
          'A: 2 de 10. B: 8 de 10',
          'B parece melhor porque recebeu quase só questões fáceis.',
        ],
        p: [
          'tabela',
          'Curados em cada grupo',
          {
            s: 1,
            i: 3,
            c: ['Grupo', 'Remédio A', 'Remédio B'],
            l: [
              ['jovens', '9 de 10', '80 de 90'],
              ['idosos', '30 de 90', '3 de 10'],
              ['total', () => qItem(1, '39 de 100'), () => qItem(2, '83 de 100')],
            ],
          },
        ],
        itens: [
          {
            p: 'Entre os jovens, qual remédio curou a maior parte?',
            o: ['A', 'B'],
            r: 'A',
            v: { B: 'B curou mais pessoas, mas em 90. Compare as partes.' },
            d: 'Compare 9 de 10 com 80 de 90.',
            n: '9 de 10 é o mesmo que 81 de 90.',
            c: '81 de 90 é mais que 80 de 90.',
          },
          {
            p: 'No total, quantos por cento A curou?',
            r: 39,
            v: {
              30: 'Some também os jovens.',
              61.5: 'Não faça a média das porcentagens. Some as pessoas.',
            },
            g: 'Some os curados dos dois grupos. São 100 pacientes.',
            n: 'Faça 9 + 30.',
            c: '39 de 100 são 39%.',
          },
          {
            p: 'E B, quantos por cento?',
            r: 83,
            v: {
              80: 'Some também os idosos.',
              59.5: 'Não faça a média das porcentagens. Some as pessoas.',
            },
            g: 'Some os curados dos dois grupos. São 100 pacientes.',
            n: 'Faça 80 + 3.',
            c: '83 de 100 são 83%.',
          },
        ],
      },
    },
    {
      i: 350,
      j: 0,
      t: 'perimetro',
      kind: 'justification',
      rubric: [
        'Comparei vários retângulos.',
        'Mostrei que a diferença dos lados aumenta a soma.',
        'Concluí que é o quadrado.',
      ],
      q: 'Entre os retângulos de área 36 m², qual tem o menor contorno? Explique por que nenhum outro ganha dele.',
      o: [],
      e: '(a + b)² = (a − b)² + 4 × 36. A menor soma acontece com a − b = 0, ou seja, a = b = 6. O contorno é 24 m, e o quadrado ganha.',
      hint: 'Teste 1 × 36, 2 × 18, 3 × 12, 4 × 9 e 6 × 6.',
      variant: 1,
      limit: 4000,
      n: {
        r: 'O menor contorno',
        d: [
          'Teste 1 × 36, 2 × 18, 3 × 12, 4 × 9 e 6 × 6.',
          'Para lados a e b, (a + b)² = (a − b)² + 4ab. O 4ab não muda. Quando a soma é menor?',
        ],
        x: [
          'Entre os retângulos de área 16, qual tem o menor contorno?',
          '4 × 4 → 16',
          'Quanto mais parecidos os lados, menor o contorno.',
        ],
        p: [
          'grafico',
          'O contorno conforme um lado',
          {
            x: [2, 18, 2],
            y: [0, 50, 10],
            i: 2,
            d: 1,
            lx: 'Lado',
            f: [[(x) => 2 * (x + 36 / x), 'contorno']],
          },
        ],
        itens: [
          {
            p: 'Qual é o contorno do retângulo de 4 m por 9 m?',
            r: 26,
            v: { 13: 'Você somou só dois lados.', 36: 'Essa é a área.' },
            g: 'Some os quatro lados.',
            n: '4 + 9 + 4 + 9.',
            c: '2 × (4 + 9) = 26 m.',
          },
          {
            p: 'E o menor contorno possível?',
            r: 24,
            v: {
              12: 'Some os quatro lados.',
              26: 'Há um retângulo com contorno menor.',
              36: 'Essa é a área.',
            },
            g: 'Aproxime os dois lados. Que lados iguais dão área 36?',
            n: 'O quadrado tem lado 6. Some os quatro lados.',
            c: '4 × 6 = 24 m.',
          },
          {
            p: 'E para área 100 m², qual é o menor contorno?',
            r: 40,
            v: { 20: 'Some os quatro lados.', 50: 'Teste o quadrado.', 100: 'Essa é a área.' },
            g: 'O menor contorno é o do quadrado.',
            n: 'O lado do quadrado é 10.',
            c: '4 × 10 = 40 m.',
          },
        ],
      },
    },
    {
      i: 351,
      j: 0,
      t: 'perimetro',
      kind: 'justification',
      rubric: [
        'Mostrei que a área cai pela metade.',
        'Repeti o passo.',
        'Usei a multiplicação por 1/2.',
      ],
      q: 'Ligue os meios dos lados de um quadrado de área 64 cm². Aparece um quadrado menor. Faça o mesmo com ele, e de novo. Qual é a área depois de 5 vezes? Explique.',
      o: [],
      e: 'As quatro pontas que saem cobrem justamente o quadrado de dentro. Então ele tem metade da área. Depois de 5 vezes: 64 ÷ 32 = 2 cm².',
      hint: 'Dobre as quatro pontas do quadrado para dentro. O que elas cobrem?',
      variant: 2,
      limit: 4000,
      n: {
        r: 'Quadrados dentro de quadrados',
        d: [
          'Dobre as quatro pontas do quadrado para dentro. O que elas cobrem?',
          'Cada novo quadrado tem metade da área do anterior.',
        ],
        x: [
          'Um quadrado de área 48: qual é a área depois de 3 vezes?',
          '48 → 24 → 12 → 6',
          'Cada passo multiplica por 1/2.',
        ],
        p: [
          'figura',
          'Faça de novo',
          {
            l: 'Vezes',
            a: 0,
            z: 5,
            i: 1,
            v: (x) => {
              let p = [
                  [120, 15],
                  [280, 15],
                  [280, 175],
                  [120, 175],
                ],
                s = ''
              for (let k = 0; k <= x; k++) {
                s += qForma(
                  p.map((a) => a.map((b) => b.toFixed(1)).join(',')).join(' '),
                  qCores[k % 2 ? 2 : 0],
                )
                p = p.map((a, j) => [
                  (a[0] + p[(j + 1) % 4][0]) / 2,
                  (a[1] + p[(j + 1) % 4][1]) / 2,
                ])
              }
              return s
            },
            n: (x) =>
              x
                ? 'São ' + x + (x === 1 ? ' quadrado novo.' : ' quadrados novos.')
                : 'O quadrado do começo.',
          },
        ],
        itens: [
          {
            p: 'Qual é a área do primeiro quadrado de dentro, em cm²?',
            r: 32,
            v: {
              16: 'As pontas que saem formam só metade do quadrado.',
              48: 'São quatro pontas, não uma.',
            },
            g: 'As quatro pontas, juntas, cobrem o quadrado de dentro.',
            n: 'As pontas e o quadrado de dentro são iguais. Juntos dão 64.',
            c: 'Metade de 64 é 32 cm².',
          },
          {
            p: 'E a do segundo?',
            r: 16,
            v: { 0: 'Ele tem metade do anterior, não menos 32.', 8: 'Esse já é o terceiro.' },
            g: 'Cada novo tem metade do anterior.',
            n: 'Tire a metade de 32.',
            c: '32 ÷ 2 = 16 cm².',
          },
          {
            p: 'E depois de 5 vezes?',
            r: 2,
            v: {
              4: 'Isso é depois de 4 vezes.',
              12.8: 'Divida por 2 cinco vezes, não por 5.',
              6.4: 'Divida por 2 cinco vezes, não por 10.',
            },
            g: 'Divida por 2 cinco vezes.',
            n: 'A lista é 64, 32, 16, 8, 4… Mais uma vez.',
            c: '64 ÷ 32 = 2 cm².',
          },
        ],
      },
    },
    {
      i: 352,
      j: 0,
      t: 'perimetro',
      kind: 'justification',
      rubric: [
        'Calculei um quarto de círculo.',
        'Disse que a folha conta duas vezes.',
        'Tirei a área do quadrado.',
      ],
      q: 'Num quadrado de lado 10 cm, trace dois quartos de círculo de raio 10, com centro em cantos opostos. Eles se cruzam e formam uma folha. Com π = 3,14, qual é a área da folha? Explique.',
      o: [],
      e: 'Cada quarto tem 3,14 × 100 ÷ 4 = 78,5 cm². Os dois somam 157. O quadrado tem 100. O que passa é a folha: 57 cm².',
      hint: 'Ache a área de um quarto de círculo de raio 10.',
      variant: 3,
      limit: 4000,
      n: {
        r: 'A área da folha',
        d: [
          'Ache a área de um quarto de círculo de raio 10.',
          'Juntos, os dois quartos cobrem o quadrado, e a folha é coberta duas vezes.',
        ],
        x: [
          'Dois tapetes de 6 m² cobrem um piso de 10 m², sem sobrar chão. Quanto eles se sobrepõem?',
          '12 − 10 = 2 m²',
          'O que passa do total é o que foi contado duas vezes.',
        ],
        p: [
          'figura',
          'Os dois quartos de círculo',
          {
            v: () =>
              qForma('120,15 280,15 280,175 120,175', qCores[4]) +
              '<path d="M120 15 A160 160 0 0 1 280 175 L120 175 Z" fill="' +
              qCores[0] +
              '" fill-opacity=".25" stroke="' +
              qCores[0] +
              '" stroke-width="3"/><path d="M280 175 A160 160 0 0 1 120 15 L280 15 Z" fill="' +
              qCores[1] +
              '" fill-opacity=".25" stroke="' +
              qCores[1] +
              '" stroke-width="3"/>' +
              qTexto(110, 100, '10', 'end'),
          },
        ],
        itens: [
          {
            p: 'Qual é a área de um quarto do círculo, em cm²?',
            r: 78.5,
            v: {
              157: 'Isso é meio círculo.',
              314: 'Esse é o círculo inteiro.',
              15.7: 'Para a área, use raio × raio.',
            },
            g: 'O círculo inteiro tem 3,14 × 10 × 10.',
            n: 'Divida 314 por 4.',
            c: '314 ÷ 4 = 78,5 cm².',
          },
          {
            p: 'Quanto somam os dois quartos?',
            r: 157,
            v: { 100: 'Essa é a área do quadrado.', 314: 'São dois quartos, não quatro.' },
            g: 'Dobre a área de um quarto.',
            n: 'Faça 78,5 + 78,5.',
            c: '2 × 78,5 = 157 cm².',
          },
          {
            p: 'Qual é a área da folha, em cm²?',
            r: 57,
            v: {
              257: 'Tire o quadrado, não some.',
              21.5: 'Isso é o que fica fora de um dos quartos.',
            },
            g: 'Os dois juntos cobrem o quadrado, e a folha conta duas vezes.',
            n: 'Tire a área do quadrado de 157.',
            c: '157 − 100 = 57 cm².',
          },
        ],
      },
    },
    {
      i: 353,
      j: 0,
      t: 'perimetro',
      kind: 'justification',
      rubric: [
        'Comparei os triângulos opostos.',
        'Expliquei por que somam metade.',
        'Calculei a área que faltava.',
      ],
      q: 'Um ponto dentro de um retângulo foi ligado aos quatro cantos. Os triângulos de cima, da direita e de baixo têm áreas 6, 9 e 10. Qual é a área do da esquerda? Justifique.',
      o: [],
      e: 'O de cima e o de baixo somam metade do retângulo: 6 + 10 = 16. O da esquerda e o da direita também somam 16. Então o da esquerda tem 16 − 9 = 7.',
      hint: 'O de cima e o de baixo têm a mesma base. As alturas deles somam a altura do retângulo.',
      variant: 4,
      limit: 4000,
      n: {
        r: 'Triângulos opostos',
        d: [
          'O de cima e o de baixo têm a mesma base. As alturas deles somam a altura do retângulo.',
          'Então os dois juntos têm metade do retângulo. O mesmo vale para os outros dois.',
        ],
        x: [
          'As áreas em volta são 4, 7, 8 e outra. Qual é ela?',
          '4 + 8 = 7 + ? → 5',
          'Triângulos opostos somam sempre metade do retângulo.',
        ],
        p: [
          'figura',
          'Mexa o ponto',
          {
            l: 'Ponto',
            a: 0,
            z: 6,
            i: 3,
            v: (x) => {
              const X = 130 + 24 * x,
                Y = 70,
                A = '80,20',
                B = '320,20',
                C = '320,170',
                D = '80,170',
                P = X + ',' + Y
              return (
                qForma(A + ' ' + B + ' ' + P, qCores[0]) +
                qForma(B + ' ' + C + ' ' + P, qCores[1]) +
                qForma(C + ' ' + D + ' ' + P, qCores[0]) +
                qForma(D + ' ' + A + ' ' + P, qCores[1]) +
                qPonto(X, Y, 6)
              )
            },
            n: 'Azul com azul e verde com verde: cada par é metade do retângulo.',
          },
        ],
        itens: [
          {
            p: 'Quanto somam as áreas do de cima e do de baixo?',
            r: 16,
            v: { 15: 'O de cima tem 6 e o de baixo, 10.', 25: 'Some só os dois opostos.' },
            g: 'O de cima tem 6 e o de baixo, 10.',
            n: 'Faça 6 + 10.',
            c: '6 + 10 = 16.',
          },
          {
            p: 'Qual é a área do triângulo da esquerda?',
            r: 7,
            v: {
              5: 'Junte os opostos: cima com baixo, esquerda com direita.',
              13: 'Os opostos não têm a mesma diferença. Eles têm a mesma soma.',
              16: 'Essa é a soma dos dois. Tire o da direita.',
            },
            g: 'Ele e o da direita também somam 16.',
            n: 'Faça 16 − 9.',
            c: '16 − 9 = 7.',
          },
          {
            p: 'E a área do retângulo inteiro?',
            r: 32,
            v: { 16: 'Essa é a metade.', 25: 'Falta o da esquerda.' },
            g: 'Some os quatro triângulos.',
            n: 'Cada par soma 16.',
            c: '16 + 16 = 32.',
          },
        ],
      },
    },
    {
      i: 338,
      j: 0,
      t: 'extremos',
      kind: 'justification',
      rubric: [
        'Disse que um exemplo não prova que ele é o menor.',
        'Conferi todos os retângulos, sem faltar nenhum.',
        'Usei só lados de número inteiro.',
      ],
      q: 'Encontrar uma montagem de perímetro 14 com doze quadradinhos prova que 14 é o menor perímetro de um retângulo de lados inteiros? O que falta conferir?',
      o: [],
      e: 'É preciso examinar todos os pares de fatores de doze ou provar um limite. Os pares 1×12, 2×6, 3×4 esgotam os retângulos, com perímetros 26,16,14.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 328,
      j: 0,
      t: 'dados',
      kind: 'justification',
      rubric: [
        'Calculei a média e a mediana antes e depois.',
        'Comparei quanto cada uma mudou.',
        'Expliquei que a medida muito grande puxa mais a média.',
      ],
      q: 'As medidas são 5, 7 e 12. Acrescenta-se 105. Qual medida de centro, média ou mediana, muda mais? Mostre os cálculos e explique.',
      o: [],
      e: 'A média era 8 e passou a 32,25. A mediana era 7 e passou a 9,5. A média mudou 24,25, e a mediana mudou 2,5. A medida muito grande puxa mais a média.',
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 329,
      j: 0,
      t: 'dados',
      kind: 'justification',
      rubric: [
        'Usei a distância até a média.',
        'Elevei ao quadrado.',
        'Disse que a média sozinha não mostra isso.',
      ],
      q: 'Três notas da turma A são 6, 7 e 8. As da turma B são 4, 7 e 10. As duas têm média 7. Como medir qual turma é mais espalhada? Explique.',
      o: [],
      e: 'Em A, as distâncias são 1, 0 e 1, com soma dos quadrados 2. Em B, são 3, 0 e 3, com soma 18. B é mais espalhada, mesmo com a mesma média. O desvio-padrão usa essa ideia.',
      hint: 'Veja a distância de cada nota até a média.',
      variant: 2,
      limit: 4000,
      n: {
        r: 'O quanto se espalha',
        d: [
          'Veja a distância de cada nota até a média.',
          'Eleve cada distância ao quadrado e some. Quem tem a maior soma?',
        ],
        x: [
          'Os valores são 3, 5 e 7, com média 5. Qual é a soma dos quadrados das distâncias?',
          '4 + 0 + 4 = 8',
          'Elevar ao quadrado tira o sinal e dá mais peso a quem está longe.',
        ],
        p: [
          'tabela',
          'Distâncias até a média 7',
          {
            s: 1,
            i: 2,
            c: ['Turma', 'Distâncias', 'Soma dos quadrados'],
            l: [
              ['A', '1, 0 e 1', () => qItem(0, '2')],
              ['B', '3, 0 e 3', () => qItem(1, '18')],
            ],
          },
        ],
        itens: [
          {
            p: 'Na turma A, quanto dá a soma dos quadrados das distâncias até a média?',
            r: 2,
            v: {
              0: 'Sem elevar ao quadrado, os lados se anulam.',
              149: 'Use as distâncias até 7, não as notas.',
            },
            g: 'As distâncias são 1, 0 e 1. Eleve ao quadrado e some.',
            n: '1 + 0 + 1.',
            c: '1² + 0² + 1² = 2.',
          },
          {
            p: 'E na turma B?',
            r: 18,
            v: {
              0: 'Sem elevar ao quadrado, os lados se anulam.',
              6: 'Falta elevar cada distância ao quadrado.',
              165: 'Use as distâncias até 7, não as notas.',
            },
            g: 'As distâncias são 3, 0 e 3. Eleve ao quadrado e some.',
            n: '9 + 0 + 9.',
            c: '3² + 0² + 3² = 18.',
          },
          {
            p: 'Qual turma é mais espalhada?',
            o: ['A', 'B', 'São iguais'],
            r: 'B',
            v: {
              A: 'As notas de A ficam perto de 7.',
              'São iguais': 'A média é igual, mas as distâncias são diferentes.',
            },
            d: 'Compare as duas somas.',
            n: 'As somas são 2 e 18.',
            c: '18 é maior que 2.',
          },
        ],
      },
    },
    {
      i: 330,
      j: 0,
      t: 'dados',
      kind: 'justification',
      rubric: [
        'Achei os dois tempos.',
        'Dividi a distância toda pelo tempo todo.',
        'Expliquei por que não é 50.',
      ],
      q: 'Você vai até uma cidade a 120 km, a 60 km por hora, e volta a 40 km por hora. Qual é a velocidade média da viagem inteira? Explique por que não é 50.',
      o: [],
      e: 'A ida leva 2 horas e a volta, 3. São 240 km em 5 horas: 48 km por hora. Não é 50 porque você passa mais tempo na velocidade menor.',
      hint: 'Velocidade média é a distância toda dividida pelo tempo todo.',
      variant: 3,
      limit: 4000,
      n: {
        r: 'A viagem inteira',
        d: [
          'Velocidade média é a distância toda dividida pelo tempo todo.',
          'Quantas horas leva a ida? E a volta? São 240 km ao todo.',
        ],
        x: [
          'Metade do caminho, de 60 km, a 30 km/h, e a outra metade a 60 km/h. Qual é a média?',
          '120 km em 2 + 1 = 3 h → 40 km/h',
          'O trecho lento dura mais e pesa mais na conta.',
        ],
        p: [
          'tabela',
          'Distância e tempo',
          {
            s: 1,
            i: 3,
            c: ['Trecho', 'Quilômetros', 'Horas'],
            l: [
              ['ida', '120', () => qItem(0, '2')],
              ['volta', '120', () => qItem(1, '3')],
              ['tudo', '240', () => qItem(1, '5')],
            ],
          },
        ],
        itens: [
          {
            p: 'Quantas horas leva a ida?',
            r: 2,
            v: { 180: 'Divida, não some.', 0.5: 'Divida a distância pela velocidade.' },
            g: 'São 120 km a 60 km por hora.',
            n: 'Faça 120 ÷ 60.',
            c: '120 ÷ 60 = 2 horas.',
          },
          {
            p: 'E a volta?',
            r: 3,
            v: { 2: 'Na volta a velocidade é 40.', 4: 'Confira: 40 × 4 = 160.' },
            g: 'São 120 km a 40 km por hora.',
            n: 'Faça 120 ÷ 40.',
            c: '120 ÷ 40 = 3 horas.',
          },
          {
            p: 'Qual é a velocidade média, em km por hora?',
            r: 48,
            v: {
              24: 'A viagem inteira tem 240 km.',
              50: 'A média das velocidades não serve: os tempos são diferentes.',
            },
            g: 'Divida a distância toda pelo tempo todo.',
            n: 'São 240 km em 5 horas.',
            c: '240 ÷ 5 = 48 km por hora.',
          },
        ],
      },
    },
    {
      i: 331,
      j: 0,
      t: 'dados',
      kind: 'justification',
      rubric: [
        'Disse o que somar faz.',
        'Disse o que multiplicar faz.',
        'Usei a ideia de distância.',
      ],
      q: 'Um grupo de valores tem média 10 e desvio-padrão 2, que mede o quanto eles se espalham. Some 3 a todos e depois dobre todos. O que acontece com a média e com o desvio? Justifique.',
      o: [],
      e: 'Somando 3, a média vai a 13 e o desvio fica em 2, porque todos andam juntos. Dobrando, a média vai a 26 e o desvio, a 4.',
      hint: 'Somar 3 empurra todos juntos. A distância entre eles muda?',
      variant: 4,
      limit: 4000,
      n: {
        r: 'Mover e esticar',
        d: [
          'Somar 3 empurra todos juntos. A distância entre eles muda?',
          'Dobrar estica tudo: a média e as distâncias dobram.',
        ],
        x: [
          'A média é 5 e o desvio, 1. Todos os valores são multiplicados por 3. O que muda?',
          'média 15 e desvio 3',
          'O desvio mede distâncias. Só esticar muda distâncias.',
        ],
        p: [
          'figura',
          'Some e veja os três pontos',
          {
            a: 0,
            z: 15,
            i: 0,
            l: 'Some',
            v: (x) => {
              const X = (k) => 20 + 12 * k
              return (
                line(X(0), 100, X(30), 100, qCores[4], 3) +
                range(7)
                  .map(
                    (k) =>
                      line(X(5 * k), 94, X(5 * k), 106, qCores[4], 2) +
                      qTexto(X(5 * k), 126, String(5 * k)),
                  )
                  .join('') +
                [8, 10, 12]
                  .map(
                    (k, j) =>
                      qPonto(X(k + x), 100, 8, qCores[j]) +
                      qTexto(X(k + x), j === 1 ? 62 : 82, String(k + x)),
                  )
                  .join('')
              )
            },
            n: (x) =>
              'Os valores 8, 10 e 12 viram ' +
              (8 + x) +
              ', ' +
              (10 + x) +
              ' e ' +
              (12 + x) +
              '. A distância entre eles não muda.',
          },
        ],
        itens: [
          {
            p: 'Qual é a média no fim?',
            r: 26,
            v: {
              13: 'Falta dobrar.',
              20: 'Falta somar 3 antes de dobrar.',
              23: 'Some 3 antes de dobrar.',
            },
            g: 'A média acompanha os valores: some 3 e depois dobre.',
            n: '10 + 3 = 13. Agora dobre.',
            c: '(10 + 3) × 2 = 26.',
          },
          {
            p: 'Somar 3 a todos muda o desvio?',
            o: ['Sim', 'Não'],
            r: 'Não',
            v: { Sim: 'Todos andam juntos. A distância entre eles muda?' },
            d: 'O desvio mede distâncias até a média.',
            n: 'Teste com 8, 10 e 12: somando 3, viram 11, 13 e 15.',
            c: 'As distâncias continuam iguais.',
          },
          {
            p: 'Qual é o desvio no fim?',
            r: 4,
            v: {
              2: 'Dobrar estica as distâncias.',
              7: 'Somar 3 não muda o desvio.',
              10: 'Somar 3 não muda o desvio.',
            },
            g: 'Só a parte de dobrar mexe nas distâncias.',
            n: 'O desvio era 2. Dobre.',
            c: '2 × 2 = 4.',
          },
        ],
      },
    },
    {
      i: 354,
      j: 0,
      t: 'conjuntos',
      kind: 'justification',
      rubric: [
        'Contei uma vez só quem usa os dois.',
        'Tirei do grupo quem usa pelo menos um.',
        'Conferi que as quatro regiões somam o total.',
      ],
      q: 'Em um grupo de 23, 12 usam A, 12 usam B e 3 usam ambos. Quantas não usam nenhum? Mostre uma divisão em regiões que confira o total.',
      o: [],
      e: 'União: 21. Nenhum: 2. Só A=9; só B=9; ambos=3; nenhum=2.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 355,
      j: 0,
      t: 'conjuntos',
      kind: 'justification',
      rubric: ['Somei os grupos.', 'Tirei as contagens repetidas.', 'Devolvi quem está nos três.'],
      q: 'De 100 pessoas, 50 leem jornal, 40 ouvem rádio e 30 veem TV. Fazem os dois: 20 jornal e rádio, 15 jornal e TV, 10 rádio e TV. E 5 fazem os três. Quantas não fazem nenhum? Explique.',
      o: [],
      e: 'Somando os grupos dá 120. Os pares somam 45 e foram contados duas vezes. Quem faz os três saiu três vezes e volta uma: 120 − 45 + 5 = 80. Não fazem nenhum: 100 − 80 = 20.',
      hint: 'Some os três grupos. Quem está em dois grupos foi contado duas vezes.',
      variant: 2,
      limit: 4000,
      n: {
        r: 'Três grupos',
        d: [
          'Some os três grupos. Quem está em dois grupos foi contado duas vezes.',
          'Tire os pares e devolva quem faz os três: 120 − 45 + 5.',
        ],
        x: [
          'Três grupos de 10 têm pares de 4, 4 e 4, e 2 pessoas nos três. Quantas há ao todo?',
          '30 − 12 + 2 = 20',
          'Quem está nos três foi tirado três vezes. Por isso volta.',
        ],
        p: [
          'figura',
          'Os três grupos',
          {
            v: () =>
              qRoda(165, 75, 52, qCores[0]) +
              qRoda(235, 75, 52, qCores[1]) +
              qRoda(200, 128, 52, qCores[2]) +
              qTexto(90, 45, 'Jornal: 50', 'end') +
              qTexto(310, 45, 'Rádio: 40', 'start') +
              qTexto(275, 165, 'TV: 30', 'start') +
              qTexto(200, 60, '15') +
              qTexto(172, 112, '10') +
              qTexto(228, 112, '5') +
              qTexto(200, 96, '5'),
            n: 'Dentro: quantas pessoas há em cada parte.',
          },
        ],
        itens: [
          {
            p: 'Quanto somam os três pares?',
            r: 45,
            v: { 50: 'Os que fazem os três entram depois.', 120: 'Esses são os três grupos.' },
            g: 'Some 20, 15 e 10.',
            n: '20 + 15 = 35. Mais 10.',
            c: '20 + 15 + 10 = 45.',
          },
          {
            p: 'Quantas pessoas fazem pelo menos uma coisa?',
            r: 80,
            v: {
              70: 'Os 5 voltam, não saem.',
              75: 'Quem faz os três foi tirado três vezes. Devolva uma.',
              120: 'Tire quem foi contado duas vezes.',
            },
            g: 'Some os grupos, tire os pares e devolva os três.',
            n: 'Faça 120 − 45 + 5.',
            c: '120 − 45 + 5 = 80.',
          },
          {
            p: 'E quantas não fazem nenhuma?',
            r: 20,
            v: {
              25: 'Refaça a conta de quem faz pelo menos uma.',
              80: 'Essas fazem alguma coisa.',
            },
            g: 'São 100 pessoas ao todo.',
            n: 'Faça 100 − 80.',
            c: '100 − 80 = 20.',
          },
        ],
      },
    },
    {
      i: 356,
      j: 0,
      t: 'conjuntos',
      kind: 'justification',
      rubric: [
        'Contei as duas listas.',
        'Achei os que estão nas duas.',
        'Tirei os repetidos uma vez.',
      ],
      q: 'De 1 até 1.000, quantos números se dividem por 3 ou por 5? Explique por que somar as duas listas não basta.',
      o: [],
      e: 'São 333 múltiplos de 3 e 200 de 5. Os 66 múltiplos de 15 estão nas duas listas e contam uma vez só: 333 + 200 − 66 = 467.',
      hint: 'Conte os múltiplos de 3 e os de 5. Que números estão nas duas listas?',
      variant: 3,
      limit: 4000,
      n: {
        r: 'Por 3 ou por 5',
        d: [
          'Conte os múltiplos de 3 e os de 5. Que números estão nas duas listas?',
          'Os que estão nas duas se dividem por 15. Tire uma vez.',
        ],
        x: [
          'De 1 até 20, quantos se dividem por 2 ou por 5?',
          '10 + 4 − 2 = 12',
          'O 10 e o 20 estão nas duas listas.',
        ],
        p: [
          'tabela',
          'As três listas',
          {
            s: 1,
            i: 3,
            c: ['Lista', 'Conta', 'Quantos'],
            l: [
              ['de 3 em 3', '1.000 ÷ 3', () => qItem(0, '333')],
              ['de 5 em 5', '1.000 ÷ 5', '200'],
              ['nas duas', '1.000 ÷ 15', () => qItem(1, '66')],
            ],
          },
        ],
        itens: [
          {
            p: 'Quantos se dividem por 3?',
            r: 333,
            v: { 300: 'Faça 1.000 ÷ 3.', 334: '3 × 334 = 1.002 passa de 1.000.' },
            g: 'Faça 1.000 ÷ 3 e fique com a parte inteira.',
            n: '3 × 300 = 900. Quantos 3 ainda cabem nos 100 que faltam?',
            c: 'O último é 999 = 3 × 333.',
          },
          {
            p: 'Quantos se dividem por 3 e por 5?',
            r: 66,
            v: {
              67: '15 × 67 = 1.005 passa de 1.000.',
              533: 'Você somou as listas. Procure os que estão nas duas.',
            },
            g: 'Os que estão nas duas listas se dividem por 15.',
            n: 'Faça 1.000 ÷ 15 e fique com a parte inteira.',
            c: 'O último é 990 = 15 × 66.',
          },
          {
            p: 'Quantos se dividem por 3 ou por 5?',
            r: 467,
            v: {
              401: 'Tire os repetidos uma vez só.',
              533: 'Os múltiplos de 15 foram contados duas vezes.',
              599: 'Os repetidos saem, não entram.',
            },
            g: 'Some as duas listas e tire os repetidos.',
            n: 'Faça 333 + 200 − 66.',
            c: '333 + 200 − 66 = 467.',
          },
        ],
      },
    },
    {
      i: 357,
      j: 0,
      t: 'conjuntos',
      kind: 'justification',
      rubric: ['Olhei quem não tem.', 'Usei o pior caso.', 'Mostrei que ele pode acontecer.'],
      q: 'De 100 pessoas, 80 têm celular, 75 têm carro, 70 têm casa e 85 têm emprego. Quantas, no mínimo, têm as quatro coisas? Prove.',
      o: [],
      e: 'Não têm: 20, 25, 30 e 15, que somam 90. No pior caso são 90 pessoas diferentes. Sobram pelo menos 10 com as quatro coisas, e esse caso pode acontecer.',
      hint: 'Pense em quem não tem cada coisa.',
      variant: 4,
      limit: 4000,
      n: {
        r: 'O mínimo com as quatro',
        d: [
          'Pense em quem não tem cada coisa.',
          'Cada falta tira, no máximo, uma pessoa. Some as faltas: 20 + 25 + 30 + 15.',
        ],
        x: [
          'De 10 pessoas, 8 têm A e 7 têm B. Quantas, no mínimo, têm os dois?',
          'faltas: 2 + 3 = 5 → 5',
          'No pior caso, as faltas caem em pessoas diferentes.',
        ],
        p: [
          'tabela',
          'Quem não tem',
          {
            s: 1,
            i: 5,
            c: ['Coisa', 'Têm', 'Não têm'],
            l: [
              ['celular', '80', () => qItem(0, '20')],
              ['carro', '75', '25'],
              ['casa', '70', '30'],
              ['emprego', '85', '15'],
              ['faltas', '', () => qItem(1, '90')],
            ],
          },
        ],
        itens: [
          {
            p: 'Quantas pessoas não têm celular?',
            r: 20,
            v: { 80: 'Essas têm.' },
            g: 'São 100 pessoas, e 80 têm.',
            n: 'Faça 100 − 80.',
            c: '100 − 80 = 20.',
          },
          {
            p: 'Quanto somam todas as faltas?',
            r: 90,
            v: { 70: 'Conte as quatro coisas.', 310: 'Você somou quem tem. Some quem não tem.' },
            g: 'Some 20, 25, 30 e 15.',
            n: '20 + 25 = 45. 30 + 15 = 45.',
            c: '45 + 45 = 90.',
          },
          {
            p: 'Quantas pessoas, no mínimo, têm as quatro coisas?',
            r: 10,
            v: {
              0: 'Mesmo no pior caso sobram pessoas.',
              70: 'Esse é o máximo, quando as faltas se juntam.',
              90: 'Essas podem ter alguma falta.',
            },
            g: 'No pior caso, cada falta é de uma pessoa diferente.',
            n: 'Faça 100 − 90.',
            c: '100 − 90 = 10.',
          },
        ],
      },
    },
    {
      i: 318,
      j: 0,
      t: 'contagem',
      kind: 'justification',
      rubric: [
        'Disse que, com ordem, AB e BA são códigos diferentes.',
        'Expliquei por que a segunda letra tem uma opção a menos.',
        'Expliquei por que, sem ordem, divido por dois.',
      ],
      q: 'Forme códigos de duas letras distintas usando 7 letras. Trocar a ordem muda o código. Quantos códigos existem? Depois explique como a resposta muda se a ordem deixar de importar.',
      o: [],
      e: 'Com ordem: 42. Sem ordem: 21. Cada par não ordenado aparece em duas ordens, e as letras são distintas.',
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 319,
      j: 0,
      t: 'contagem',
      kind: 'justification',
      rubric: [
        'Contei as filas.',
        'Disse quantas filas viram a mesma roda.',
        'Dividi pelas repetições.',
      ],
      q: 'De quantos jeitos 5 pessoas podem se sentar numa mesa redonda? Girar a mesa inteira não conta como outro jeito. Justifique.',
      o: [],
      e: 'Em fila são 5 × 4 × 3 × 2 × 1 = 120 jeitos. Cada roda pode começar em 5 lugares, então aparece em 5 filas. São 120 ÷ 5 = 24 rodas.',
      hint: 'Primeiro conte as filas de 5 pessoas.',
      variant: 2,
      limit: 4000,
      n: {
        r: 'Cinco pessoas na roda',
        d: [
          'Primeiro conte as filas de 5 pessoas.',
          'Cada roda aparece em 5 filas, uma para cada lugar de começo. Divida.',
        ],
        x: [
          'De quantos jeitos 4 pessoas se sentam numa roda?',
          '24 ÷ 4 = 6',
          'Na roda não há primeiro lugar.',
        ],
        p: [
          'figura',
          'Gire a mesa',
          {
            l: 'Giro',
            a: 0,
            z: 4,
            i: 0,
            v: (x) =>
              qRoda(200, 95, 45, qCores[4]) +
              range(5)
                .map((k) => {
                  const g = ((k + x) * 2 * Math.PI) / 5
                  return qBola(
                    200 + 70 * Math.sin(g),
                    95 - 70 * Math.cos(g),
                    String(k + 1),
                    qCores[k],
                    15,
                  )
                })
                .join(''),
            n: 'Girando, cada pessoa continua com os mesmos vizinhos.',
          },
        ],
        itens: [
          {
            p: 'De quantos jeitos as 5 pessoas ficam em fila?',
            r: 120,
            v: {
              15: 'As escolhas se multiplicam.',
              25: 'A cada lugar, sobra uma pessoa a menos.',
              3125: 'Ninguém se senta em dois lugares.',
            },
            g: 'São 5 escolhas para o primeiro lugar, 4 para o segundo…',
            n: 'Faça 5 × 4 × 3 × 2 × 1.',
            c: '5 × 4 × 3 × 2 × 1 = 120.',
          },
          {
            p: 'Cada roda aparece em quantas dessas filas?',
            r: 5,
            v: {
              1: 'Girando a mesa, a fila muda e a roda é a mesma.',
              10: 'Conte só os giros, sem virar.',
            },
            g: 'A fila pode começar em qualquer pessoa da roda.',
            n: 'Quantas pessoas podem ser a primeira?',
            c: 'Há uma fila para cada pessoa que começa.',
          },
          {
            p: 'Quantas rodas diferentes há?',
            r: 24,
            v: {
              12: 'Aqui virar a roda conta como outro jeito.',
              120: 'Assim cada giro contaria como outro jeito.',
              600: 'As repetições se dividem, não se multiplicam.',
            },
            g: 'Divida as filas pelas repetições.',
            n: 'Faça 120 ÷ 5.',
            c: '120 ÷ 5 = 24.',
          },
        ],
      },
    },
    {
      i: 320,
      j: 0,
      t: 'contagem',
      kind: 'justification',
      rubric: ['Usei duas escolhas por cobertura.', 'Contei todas.', 'Tirei as que não servem.'],
      q: 'Uma pizza pode levar de 0 a 6 coberturas diferentes, à sua escolha. Quantas pizzas têm pelo menos duas coberturas? Explique.',
      o: [],
      e: 'Cada cobertura entra ou não: 2⁶ = 64 pizzas. Uma não tem nada e 6 têm uma só. Sobram 64 − 1 − 6 = 57.',
      hint: 'Para cada cobertura há duas escolhas: entra ou não entra.',
      variant: 3,
      limit: 4000,
      n: {
        r: 'Pelo menos duas',
        d: [
          'Para cada cobertura há duas escolhas: entra ou não entra.',
          'Conte todas e tire as que têm nenhuma ou só uma.',
        ],
        x: [
          'Com 4 coberturas, quantas pizzas têm pelo menos duas?',
          '16 − 1 − 4 = 11',
          'É mais rápido tirar o que não serve.',
        ],
        p: [
          'tabela',
          'Pelo número de coberturas',
          {
            s: 1,
            i: 4,
            c: ['Coberturas', 'Pizzas'],
            l: [
              ['nenhuma', '1'],
              ['uma', '6'],
              ['todas as escolhas', () => qItem(1, '64')],
              ['pelo menos duas', () => qItem(2, '57')],
            ],
          },
        ],
        itens: [
          {
            p: 'Quantas escolhas há para cada cobertura?',
            r: 2,
            v: {
              1: 'Ela pode entrar ou ficar de fora.',
              6: 'Essas são as coberturas. O que você decide sobre cada uma?',
            },
            g: 'Pense em uma cobertura: o que pode acontecer com ela?',
            n: 'Ela entra ou não entra.',
            c: 'Entra ou não entra: 2 escolhas.',
          },
          {
            p: 'Quantas pizzas há ao todo?',
            r: 64,
            v: {
              12: 'As escolhas se multiplicam.',
              36: 'São 6 coberturas com 2 escolhas cada, não 6 × 6.',
              63: 'A pizza sem cobertura também conta aqui.',
            },
            g: 'Multiplique 2 por ele mesmo, uma vez para cada cobertura.',
            n: 'Faça 2 × 2 × 2 × 2 × 2 × 2.',
            c: '2⁶ = 64.',
          },
          {
            p: 'Quantas têm pelo menos duas coberturas?',
            r: 57,
            v: {
              15: 'Essas têm exatamente duas.',
              58: 'Tire também a que não tem nenhuma.',
              63: 'Tire também as que têm uma só.',
            },
            g: 'Tire a pizza sem nada e as que têm uma só.',
            n: 'Faça 64 − 1 − 6.',
            c: '64 − 7 = 57.',
          },
        ],
      },
    },
    {
      i: 321,
      j: 0,
      t: 'contagem',
      kind: 'justification',
      rubric: [
        'Separei em dois tipos.',
        'Contei os pares sem ordem.',
        'Expliquei por que os três na mesma linha não servem.',
      ],
      q: 'Há duas linhas paralelas. Numa há 7 pontos e na outra, 5. Quantos triângulos têm os três cantos nesses pontos? Explique.',
      o: [],
      e: '2 em cima e 1 embaixo: 21 pares × 5 = 105. 1 em cima e 2 embaixo: 7 × 10 pares = 70. Ao todo: 175 triângulos.',
      hint: 'Três pontos na mesma linha não formam triângulo. Sobram dois tipos.',
      variant: 4,
      limit: 4000,
      n: {
        r: 'Triângulos entre as linhas',
        d: [
          'Três pontos na mesma linha não formam triângulo. Sobram dois tipos.',
          'Conte os que têm 2 pontos em cima e 1 embaixo. Depois, 1 em cima e 2 embaixo.',
        ],
        x: [
          'Com 3 pontos em cima e 2 embaixo, quantos triângulos há?',
          '3 × 2 + 3 × 1 = 9',
          'Separe pelo lado que fica com dois cantos.',
        ],
        p: [
          'figura',
          'Dois jeitos de escolher',
          {
            b: () =>
              btn(
                S.k ? 'Mostrar 2 em cima e 1 embaixo' : 'Mostrar 1 em cima e 2 embaixo',
                'edit({k:' + (S.k ? 0 : 1) + '})',
              ),
            v: () => {
              const A = range(7).map((k) => 80 + 40 * k),
                B = range(5).map((k) => 120 + 40 * k)
              return (
                line(60, 45, 340, 45, qCores[4]) +
                line(60, 145, 340, 145, qCores[4]) +
                (S.k
                  ? qForma(A[3] + ',45 ' + B[0] + ',145 ' + B[3] + ',145', qCores[2])
                  : qForma(A[1] + ',45 ' + A[4] + ',45 ' + B[2] + ',145', qCores[0])) +
                A.map((x) => qPonto(x, 45)).join('') +
                B.map((x) => qPonto(x, 145)).join('')
              )
            },
          },
        ],
        itens: [
          {
            p: 'Quantos triângulos têm 2 cantos na linha de 7 pontos?',
            r: 105,
            v: {
              21: 'Esses são os pares. Escolha também o ponto da outra linha.',
              35: 'Escolha um par, não um ponto só.',
              210: 'Trocar a ordem do par dá o mesmo triângulo.',
            },
            g: 'Escolha um par entre os 7 e um ponto entre os 5.',
            n: 'Os pares são 7 × 6 ÷ 2 = 21. Multiplique por 5.',
            c: '21 × 5 = 105.',
          },
          {
            p: 'E quantos têm 2 cantos na linha de 5 pontos?',
            r: 70,
            v: {
              10: 'Esses são os pares. Escolha também o ponto da outra linha.',
              35: 'Escolha um par, não um ponto só.',
              140: 'Trocar a ordem do par dá o mesmo triângulo.',
            },
            g: 'Escolha um par entre os 5 e um ponto entre os 7.',
            n: 'Os pares são 5 × 4 ÷ 2 = 10. Multiplique por 7.',
            c: '10 × 7 = 70.',
          },
          {
            p: 'Quantos triângulos há ao todo?',
            r: 175,
            v: {
              220: 'Você contou também três pontos na mesma linha.',
              7350: 'Os dois tipos se somam.',
            },
            g: 'Junte os dois tipos.',
            n: 'Faça 105 + 70.',
            c: '105 + 70 = 175.',
          },
        ],
      },
    },
    {
      i: 405,
      j: 0,
      t: 'repeticao-combinatoria',
      kind: 'justification',
      rubric: [
        'Disse que 3⁴ conta a ordem das escolhas.',
        'Expliquei por que ordens diferentes podem dar as mesmas caixas.',
        'Contei as distribuições, com uma lista ou com uma conta.',
      ],
      q: 'Explique por que distribuir quatro peças idênticas em três caixas identificadas não equivale a escolher quatro vezes uma caixa e obter 3⁴ resultados.',
      o: [],
      e: 'A sequência de escolhas distingue peças ou ordens que a distribuição final esquece. As distribuições correspondem a quatro estrelas e duas barras, C(6,2)=15; 3⁴ conta atribuições de quatro peças identificadas.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 340,
      j: 0,
      t: 'gavetas',
      kind: 'justification',
      rubric: [
        'Enchi todas as caixas até o limite, sem chegar à quantidade pedida.',
        'Expliquei por que mais uma peça força o resultado.',
        'Mostrei uma distribuição que falha com uma peça a menos.',
      ],
      q: 'Qual é a menor quantidade de peças que garante pelo menos 6 numa das 5 caixas? Prove que sua quantidade garante e que uma a menos não garante.',
      o: [],
      e: '26. Sem 6, cada caixa comporta no máximo 5, total 25. Essa distribuição é possível; acrescentar uma força o objetivo.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 341,
      j: 0,
      t: 'gavetas',
      kind: 'justification',
      rubric: [
        'Usei os 4 restos.',
        'Disse que dois números caem no mesmo resto.',
        'Expliquei a diferença.',
      ],
      q: 'Mostre que, entre 5 números inteiros quaisquer, sempre há dois com diferença múltipla de 4.',
      o: [],
      e: 'Só existem 4 restos na divisão por 4. Com 5 números, dois têm o mesmo resto. A diferença entre eles não deixa resto, então se divide por 4.',
      hint: 'Olhe o resto de cada número na divisão por 4.',
      variant: 2,
      limit: 4000,
      n: {
        r: 'Cinco números',
        d: [
          'Olhe o resto de cada número na divisão por 4.',
          'Só há 4 restos: 0, 1, 2 e 3. Com 5 números, o que acontece?',
        ],
        x: [
          'Entre 4 inteiros quaisquer, há dois com diferença múltipla de 3?',
          'Sim: 4 números para 3 restos',
          'Dois números com o mesmo resto têm diferença sem resto.',
        ],
        p: [
          'tabela',
          'Um exemplo com 5 números',
          {
            s: 1,
            i: 5,
            c: ['Número', 'Resto por 4'],
            l: [
              ['3', '3'],
              ['8', '0'],
              ['13', '1'],
              ['18', '2'],
              ['22', () => qItem(1, '2')],
            ],
          },
        ],
        itens: [
          {
            p: 'Quantos restos existem na divisão por 4?',
            r: 4,
            v: { 3: 'O 0 também é um resto.', 5: 'O resto é sempre menor que 4.' },
            g: 'Escreva todos os restos possíveis, começando do 0.',
            n: 'São 0, 1, 2 e 3.',
            c: '0, 1, 2 e 3: são 4.',
          },
          {
            p: 'Entre 3, 8, 13, 18 e 22, quais dois têm diferença múltipla de 4?',
            o: ['18 e 22', '3 e 13', '8 e 18', '13 e 22'],
            r: '18 e 22',
            v: {
              '3 e 13': 'A diferença é 10.',
              '8 e 18': 'A diferença é 10.',
              '13 e 22': 'A diferença é 9.',
            },
            d: 'Compare os restos por 4.',
            n: 'Os restos são 3, 0, 1 e 2. Qual é o resto de 22?',
            c: 'Os dois deixam resto 2. A diferença é 4.',
          },
          {
            p: 'Com só 4 números, a garantia vale?',
            o: ['Sim', 'Não'],
            r: 'Não',
            v: { Sim: 'Teste 0, 1, 2 e 3.' },
            d: 'Procure 4 números com restos todos diferentes.',
            n: 'Em 0, 1, 2 e 3, alguma diferença é múltipla de 4?',
            c: 'Em 0, 1, 2 e 3 nenhuma diferença serve.',
          },
        ],
      },
    },
    {
      i: 342,
      j: 0,
      t: 'gavetas',
      kind: 'justification',
      rubric: [
        'Disse que valores são possíveis.',
        'Mostrei que 0 e 9 não aparecem juntos.',
        'Comparei valores com pessoas.',
      ],
      q: 'Numa festa com 10 pessoas, algumas são amigas entre si. A amizade vale para os dois lados. Mostre que há duas pessoas com o mesmo número de amigos na festa.',
      o: [],
      e: 'Uma pessoa com 0 amigos e outra com 9 não podem estar na mesma festa. Então há no máximo 9 valores para 10 pessoas. Dois valores se repetem.',
      hint: 'Cada pessoa tem de 0 a 9 amigos. Pode haver, juntas, uma com 0 e outra com 9?',
      variant: 3,
      limit: 4000,
      n: {
        r: 'O mesmo número de amigos',
        d: [
          'Cada pessoa tem de 0 a 9 amigos. Pode haver, juntas, uma com 0 e outra com 9?',
          'Se alguém tem 9 amigos, é amigo de todos. Então ninguém tem 0. Quantos valores sobram?',
        ],
        x: [
          'Numa festa com 3 pessoas, isso também vale?',
          'Sim: 0 e 2 não aparecem juntos',
          'Sobram 2 valores para 3 pessoas.',
        ],
        p: [
          'tabela',
          'Os valores possíveis',
          {
            s: 1,
            i: 2,
            c: ['Caso', 'Valores'],
            l: [
              ['ninguém tem 0', '1, 2, 3, 4, 5, 6, 7, 8, 9'],
              ['alguém tem 0', '0, 1, 2, 3, 4, 5, 6, 7, 8'],
            ],
          },
        ],
        itens: [
          {
            p: 'Qual é o maior número de amigos que uma pessoa pode ter na festa?',
            r: 9,
            v: { 10: 'Ninguém conta como amigo de si mesmo.' },
            g: 'São 10 pessoas, contando com ela.',
            n: 'Tire ela mesma.',
            c: '10 − 1 = 9.',
          },
          {
            p: 'Pode haver uma pessoa com 0 amigos e outra com 9, na mesma festa?',
            o: ['Sim', 'Não'],
            r: 'Não',
            v: { Sim: 'Quem tem 9 é amigo de todos. E a pessoa com 0?' },
            d: 'Quem tem 9 amigos é amigo de quem?',
            n: 'Ela é amiga de todos, também da que teria 0.',
            c: 'As duas coisas não acontecem juntas.',
          },
          {
            p: 'Então, quantos valores diferentes podem aparecer, no máximo?',
            r: 9,
            v: { 8: 'Só um dos dois sai: o 0 ou o 9.', 10: 'O 0 e o 9 não aparecem juntos.' },
            g: 'De 0 a 9 são 10 valores, mas dois não aparecem juntos.',
            n: 'Tire um valor de 10.',
            c: 'São 9 valores para 10 pessoas. Um se repete.',
          },
        ],
      },
    },
    {
      i: 343,
      j: 0,
      t: 'gavetas',
      kind: 'justification',
      rubric: [
        'Cortei o quadrado em 4.',
        'Disse que dois pontos caem juntos.',
        'Usei a diagonal como maior distância.',
      ],
      q: 'Num quadrado de lado 2, marcam-se 5 pontos, onde você quiser. Mostre que dois deles ficam a uma distância de no máximo raiz de 2.',
      o: [],
      e: 'Corte em 4 quadradinhos de lado 1. Com 5 pontos, dois caem no mesmo. A maior distância dentro dele é a diagonal, que mede raiz de 1 + 1, ou seja, raiz de 2.',
      hint: 'Corte o quadrado em 4 quadradinhos de lado 1.',
      variant: 4,
      limit: 4000,
      n: {
        r: 'Cinco pontos no quadrado',
        d: [
          'Corte o quadrado em 4 quadradinhos de lado 1.',
          'São 5 pontos para 4 quadradinhos. Qual é a maior distância dentro de um deles?',
        ],
        x: [
          'São 3 pontos num segmento de 2 cm. Há dois a no máximo 1 cm?',
          'Sim: 2 metades para 3 pontos',
          'Corte em partes e conte os pontos.',
        ],
        p: [
          'figura',
          'Corte o quadrado',
          {
            l: 'Pontos',
            a: 1,
            z: 5,
            i: 1,
            v: (x) => {
              const p = [
                [150, 45],
                [255, 40],
                [150, 150],
                [260, 155],
                [222, 112],
              ]
              return (
                [0, 1, 2, 3]
                  .map((k) =>
                    qCaixa(121 + 80 * (k % 2), 16 + 80 * Math.floor(k / 2), 77, 77, qCores[4], 0.3),
                  )
                  .join('') +
                p
                  .slice(0, x)
                  .map((a) => qPonto(a[0], a[1], 7, qCores[2]))
                  .join('') +
                qTexto(108, 100, '2', 'end')
              )
            },
            n: (x) =>
              x < 5
                ? 'Ainda há quadradinhos vazios.'
                : 'O quinto ponto divide um quadradinho com outro.',
          },
        ],
        itens: [
          {
            p: 'Em quantos quadradinhos de lado 1 o quadrado se corta?',
            r: 4,
            v: { 2: 'Corte nos dois sentidos.', 8: 'Cabem 2 em cada lado.' },
            g: 'Cabem 2 em cada lado.',
            n: 'Faça 2 × 2.',
            c: '2 × 2 = 4.',
          },
          {
            p: 'Com 5 pontos, quantos ficam juntos em algum quadradinho, no mínimo?',
            r: 2,
            v: {
              1: 'São 5 pontos para 4 quadradinhos.',
              5: 'Isso pode acontecer, mas não é obrigatório.',
            },
            g: 'Espalhe os pontos o máximo que puder.',
            n: 'Ponha um em cada quadradinho. Onde vai o quinto?',
            c: 'O quinto ponto divide um quadradinho com outro.',
          },
          {
            p: 'Quanto vale o quadrado da diagonal de um quadradinho?',
            r: 2,
            v: { 1: 'Some os quadrados dos dois lados.', 4: 'Some 1² + 1².' },
            g: 'A diagonal fecha um triângulo de canto reto com lados 1 e 1.',
            n: 'Faça 1² + 1².',
            c: 'A diagonal mede raiz de 2.',
          },
        ],
      },
    },
    {
      i: 394,
      j: 0,
      t: 'combinatoria',
      kind: 'justification',
      rubric: [
        'Contei os grupos sem ligar para a ordem.',
        'Contei os grupos em que as duas pessoas ficam juntas.',
        'Tirei os proibidos do total e expliquei por quê.',
      ],
      q: 'Quantos grupos de três podem ser escolhidos entre 9 pessoas se duas pessoas específicas não podem ficar juntas? Justifique pelo complementar.',
      o: [],
      e: 'Total C(9,3)=84. Proibidos: as duas fixas e uma entre 7, total 7. Permitidos=77.',
      hint: 'Confira ordem, repetição e restrições antes de escolher uma contagem.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 395,
      j: 0,
      t: 'combinatoria',
      kind: 'justification',
      rubric: [
        'Contei todas as ordens.',
        'Separei pelo número de cartas certas.',
        'Disse por que não há exatamente três certas.',
      ],
      q: 'São 4 cartas e 4 envelopes, um para cada carta. De quantos jeitos dá para pôr todas as cartas em envelopes errados? Explique.',
      o: [],
      e: 'São 24 ordens. Todas certas: 1. Só duas certas: 6. Só uma certa: 4 × 2 = 8. Três certas não existe, porque a quarta também ficaria certa. Sobram 24 − 1 − 6 − 8 = 9.',
      hint: 'Comece com 3 cartas: escreva as 6 ordens e veja as que não acertam nenhuma.',
      variant: 2,
      limit: 4000,
      n: {
        r: 'Todas as cartas erradas',
        d: [
          'Comece com 3 cartas: escreva as 6 ordens e veja as que não acertam nenhuma.',
          'Com 4: conte as que acertam alguma e tire de 24. Separe por quantas ficam certas.',
        ],
        x: [
          'Com 3 cartas, de quantos jeitos todas ficam erradas?',
          '231 e 312 → 2',
          'Se as cartas são 1, 2 e 3, nenhuma fica no próprio lugar.',
        ],
        p: [
          'tabela',
          'Separe pelas certas',
          {
            s: 1,
            i: 5,
            c: ['Certas', 'Conta', 'Jeitos'],
            l: [
              ['as 4', '', '1'],
              ['só 2', 'escolha o par', '6'],
              ['só 1', '4 × 2', '8'],
              ['nenhuma', 'o que sobra', () => qItem(2, '9')],
              ['total', '4 × 3 × 2 × 1', () => qItem(0, '24')],
            ],
          },
        ],
        itens: [
          {
            p: 'De quantos jeitos as 4 cartas entram nos envelopes?',
            r: 24,
            v: {
              4: 'Conte todas as ordens.',
              10: 'As escolhas se multiplicam.',
              16: 'Cada envelope recebe uma carta só.',
            },
            g: 'São 4 escolhas, depois 3, 2 e 1.',
            n: 'Faça 4 × 3 × 2 × 1.',
            c: '4 × 3 × 2 × 1 = 24.',
          },
          {
            p: 'Com só uma carta certa, de quantos jeitos as outras 3 ficam todas erradas?',
            r: 2,
            v: {
              1: 'Há outro jeito.',
              3: 'Escreva: 231, 312…',
              6: 'Nem todas as 6 ordens têm as três erradas.',
            },
            g: 'Escreva as ordens de 3 cartas e tire as que acertam alguma.',
            n: 'As ordens são 123, 132, 213, 231, 312 e 321.',
            c: 'Só 231 e 312.',
          },
          {
            p: 'De quantos jeitos as 4 ficam erradas?',
            r: 9,
            v: {
              6: 'Essas têm exatamente duas certas.',
              8: 'Essas têm exatamente uma certa.',
              23: 'Tire também as que têm uma ou duas certas.',
            },
            g: 'Tire de 24 as que têm alguma certa.',
            n: 'Têm alguma certa: 1 + 6 + 8.',
            c: '24 − 15 = 9.',
          },
        ],
      },
    },
    {
      i: 396,
      j: 0,
      t: 'combinatoria',
      kind: 'justification',
      rubric: [
        'Separei pelo primeiro algarismo.',
        'Contei cada caso em ordem.',
        'Lembrei que o primeiro não é 0.',
      ],
      q: 'Quantos números de 4 algarismos têm soma dos algarismos igual a 4? Explique como contar sem esquecer nenhum.',
      o: [],
      e: 'Começa com 4: 1 número. Com 3: 3. Com 2: 6. Com 1: 10. Ao todo: 1 + 3 + 6 + 10 = 20.',
      hint: 'Separe pelo primeiro algarismo: 4, 3, 2 ou 1.',
      variant: 3,
      limit: 4000,
      n: {
        r: 'Soma 4',
        d: [
          'Separe pelo primeiro algarismo: 4, 3, 2 ou 1.',
          'Se começa com 2, faltam 2 para repartir nas outras três casas.',
        ],
        x: [
          'Quantos números de 3 algarismos têm soma 3?',
          '1 + 2 + 3 = 6',
          'Começa com 3, com 2 ou com 1. O primeiro nunca é 0.',
        ],
        p: [
          'tabela',
          'Pelo primeiro algarismo',
          {
            s: 1,
            i: 4,
            c: ['Começa com', 'Falta', 'Números'],
            l: [
              ['4', '0', () => qItem(0, '1')],
              ['3', '1', () => qItem(1, '3')],
              ['2', '2', '6'],
              ['1', '3', '10'],
            ],
          },
        ],
        itens: [
          {
            p: 'Quantos começam com 4?',
            r: 1,
            v: { 0: 'Teste o 4.000.', 3: 'A soma já é 4. As outras casas têm que ser 0.' },
            g: 'A soma já está completa.',
            n: 'As outras três casas são 0.',
            c: 'Só o 4.000.',
          },
          {
            p: 'E com 3?',
            r: 3,
            v: { 1: 'O 1 que falta pode ir em três casas.', 6: 'Falta só 1 para repartir.' },
            g: 'Falta 1. Em que casas ele pode ficar?',
            n: 'Ele fica na centena, na dezena ou na unidade.',
            c: '3.100, 3.010 e 3.001.',
          },
          {
            p: 'Quantos números são ao todo?',
            r: 20,
            v: {
              4: 'Conte todos os começos.',
              10: 'Esses começam com 1.',
              35: 'O primeiro algarismo não pode ser 0.',
            },
            g: 'Some os quatro casos.',
            n: 'Faça 1 + 3 + 6 + 10.',
            c: '1 + 3 + 6 + 10 = 20.',
          },
        ],
      },
    },
    {
      i: 397,
      j: 0,
      t: 'combinatoria',
      kind: 'justification',
      rubric: [
        'Contei os casos pequenos.',
        'Expliquei de onde vem o último passo.',
        'Usei a soma dos dois anteriores.',
      ],
      q: 'Você sobe uma escada de 10 degraus, 1 ou 2 por vez. De quantos jeitos dá para chegar ao topo? Explique a regra.',
      o: [],
      e: 'O último passo vem de 1 ou de 2 degraus antes. Por isso cada valor é a soma dos dois anteriores: 1, 2, 3, 5, 8, 13, 21, 34, 55, 89.',
      hint: 'Conte primeiro para 1, 2, 3 e 4 degraus.',
      variant: 4,
      limit: 4000,
      n: {
        r: 'Dez degraus',
        d: [
          'Conte primeiro para 1, 2, 3 e 4 degraus.',
          'O último passo foi de 1 ou de 2. Some os jeitos dos dois degraus de antes.',
        ],
        x: [
          'De quantos jeitos se sobem 5 degraus?',
          '5 + 3 = 8',
          'São os jeitos de 4 degraus mais os de 3.',
        ],
        p: [
          'tabela',
          'Cada um soma os dois de antes',
          {
            i: 4,
            c: ['Degraus', 'Conta', 'Jeitos'],
            l: [
              ['1', '', '1'],
              ['2', '', '2'],
              ['3', '1 + 2', () => qItem(0, '3')],
              ['4', '2 + 3', () => qItem(1, '5')],
              ['5', '3 + 5', '8'],
              ['6', '5 + 8', '13'],
            ],
            s: 1,
          },
        ],
        itens: [
          {
            p: 'De quantos jeitos se sobem 3 degraus?',
            r: 3,
            v: { 2: 'A ordem dos passos conta: 1+2 e 2+1.', 4: 'Escreva: 1+1+1, 1+2, 2+1.' },
            g: 'Escreva todos: 1+1+1…',
            n: 'Faltam 1+2 e 2+1.',
            c: '1+1+1, 1+2 e 2+1.',
          },
          {
            p: 'E 4 degraus?',
            r: 5,
            v: {
              4: 'Some os jeitos de 3 e de 2 degraus.',
              6: 'Some os jeitos de 3 e de 2 degraus.',
            },
            g: 'O último passo vem do degrau 3 ou do 2.',
            n: 'São 3 jeitos mais 2 jeitos.',
            c: '3 + 2 = 5.',
          },
          {
            p: 'E 10 degraus?',
            r: 89,
            v: {
              10: 'Some os dois anteriores a cada degrau.',
              55: 'Isso é com 9 degraus.',
              512: 'O número não dobra. Some os dois anteriores.',
            },
            g: 'Continue a lista: cada um soma os dois anteriores.',
            n: 'Com 8 são 34. Com 9, 21 + 34 = 55. E com 10?',
            c: '34 + 55 = 89.',
          },
        ],
      },
    },
    {
      i: 327,
      j: 0,
      t: 'logica',
      kind: 'justification',
      rubric: [
        'Neguei a frase dizendo que existe um triangular sem listras.',
        'Não troquei “nem todo” por “nenhum”.',
        'Expliquei que um só exemplo é bem menos do que excluir todos.',
      ],
      q: 'Neste conjunto há cartões triangulares. Negue corretamente: todo cartão triangular é listrado. Depois explique por que nenhum cartão triangular é listrado é uma afirmação mais forte que a negação.',
      o: [],
      e: 'Negação: existe ao menos um cartão triangular que não é listrado. Isso permite outros triângulos listrados; nenhum excluiria todos.',
      hint: 'Confira cada pista sem trocar possível por necessário.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 379,
      j: 0,
      t: 'probabilidade',
      kind: 'justification',
      rubric: [
        'Contei 36 pares, com a ordem dos dados.',
        'Contei os pares da soma 2 e os da soma 7.',
        'Expliquei que os pares têm a mesma chance, mas as somas não.',
      ],
      q: 'Dois dados justos são lançados. Um colega diz que as somas 2 a 12 têm a mesma chance. Refute calculando as chances de soma 2 e soma 7.',
      o: [],
      e: 'Há 36 pares ordenados equiprováveis. Soma 2 só tem (1,1): 1/36. Soma 7 tem seis pares: 6/36=1/6. As somas não são equiprováveis.',
      hint: 'Defina os resultados possíveis e confira se têm a mesma chance.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 401,
      j: 0,
      t: 'condicional',
      kind: 'justification',
      rubric: [
        'Encontrei as chances de A, de B e dos dois juntos.',
        'Comparei a chance dos dois juntos com 1/2 × 1/3.',
        'Expliquei que os dois podem acontecer juntos quando sai 6.',
      ],
      q: 'Num lançamento de dado justo, A é sair par e B é sair múltiplo de três. Eles são independentes? E são disjuntos? Justifique.',
      o: [],
      e: 'P(A)=1/2; P(B)=1/3; interseção={6}, chance 1/6, igual ao produto. São independentes e não disjuntos, pois 6 pertence a ambos.',
      hint: 'Atualize o conjunto de possibilidades pela informação recebida.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 322,
      j: 0,
      t: 'caminhos',
      kind: 'justification',
      rubric: [
        'Separei o caminho em dois trechos, antes e depois do ponto.',
        'Expliquei por que multiplico os caminhos dos dois trechos.',
        'Tirei do total os caminhos que passam pelo ponto.',
      ],
      q: 'Na malha sem obstáculos, parta de (0,0) e chegue a (3,2), só para a direita ou para cima. Quantos caminhos passam por (2,1)? Quantos evitam esse ponto? Justifique.',
      o: [],
      e: 'Passam 6: C(3,1) até o ponto e duas ordens depois. Totais C(5,2)=10. Evitam 4.',
      hint: 'Marque partida, destino e movimentos permitidos antes de contar.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 323,
      j: 0,
      t: 'caminhos',
      kind: 'justification',
      rubric: [
        'Contei as linhas de cada canto.',
        'Expliquei por que o meio do caminho é par.',
        'Disse onde começa e onde termina.',
      ],
      q: 'O desenho de uma casinha tem 5 cantos e 8 linhas. Dá para passar por todas as linhas uma vez só, sem parar? Explique por onde começar.',
      o: [],
      e: 'Os dois cantos de baixo têm 3 linhas. Os outros têm 4, 4 e 2. Com só dois cantos ímpares, dá: comece num deles e termine no outro.',
      hint: 'Conte quantas linhas saem de cada canto.',
      variant: 2,
      limit: 4000,
      n: {
        r: 'A casinha',
        d: [
          'Conte quantas linhas saem de cada canto.',
          'Quem não é começo nem fim precisa ter número par: uma linha para entrar e outra para sair.',
        ],
        x: [
          'Num quadrado com as duas diagonais, os 4 cantos têm 3 linhas. Dá?',
          'Não: são 4 cantos ímpares',
          'Só o começo e o fim podem ter número ímpar.',
        ],
        p: [
          'figura',
          'Quantas linhas em cada canto?',
          {
            v: () => {
              const p = [
                [130, 165],
                [270, 165],
                [270, 80],
                [130, 80],
                [200, 20],
              ]
              return (
                [
                  [0, 1],
                  [1, 2],
                  [2, 3],
                  [3, 0],
                  [0, 2],
                  [1, 3],
                  [3, 4],
                  [4, 2],
                ]
                  .map((a) => line(...p[a[0]], ...p[a[1]], qCores[4], 4))
                  .join('') +
                p
                  .map(
                    (a, k) =>
                      qPonto(a[0], a[1], 7, qCores[0]) +
                      qTexto(
                        a[0] + (a[0] < 200 ? -14 : 14),
                        a[1] + 5,
                        'ABCDE'[k],
                        a[0] < 200 ? 'end' : 'start',
                      ),
                  )
                  .join('')
              )
            },
          },
        ],
        itens: [
          {
            p: 'Quantos cantos têm número ímpar de linhas?',
            r: 2,
            v: {
              0: 'Conte as linhas que saem de A.',
              4: 'Os cantos C e D têm 4 linhas cada.',
              5: 'Conte as linhas de cada canto.',
            },
            g: 'Conte as linhas que chegam em A, B, C, D e E.',
            n: 'De A saem 3 linhas. De C saem 4.',
            c: 'Só A e B têm 3 linhas.',
          },
          {
            p: 'Dá para passar por todas as linhas uma vez só?',
            o: ['Sim', 'Não'],
            r: 'Sim',
            v: { Não: 'Tente começar num canto de baixo.' },
            d: 'Dá quando há no máximo dois cantos ímpares.',
            n: 'São só dois: A e B. Um é o começo.',
            c: 'Um jeito: A, B, C, D, A, C, E, D, B.',
          },
          {
            p: 'Dá para terminar no mesmo canto do começo?',
            o: ['Sim', 'Não'],
            r: 'Não',
            v: { Sim: 'Para voltar ao começo, todos os cantos precisam ser pares.' },
            d: 'Se o começo é também o fim, ele tem saída e chegada.',
            n: 'Então todos os cantos teriam número par. E A e B?',
            c: 'A e B são ímpares: um é o começo e o outro, o fim.',
          },
        ],
      },
    },
    {
      i: 324,
      j: 0,
      t: 'caminhos',
      kind: 'justification',
      rubric: [
        'Resolvi os tamanhos menores.',
        'Usei a soma em cada cruzamento.',
        'Pus 0 acima da diagonal.',
      ],
      q: 'Num quadriculado de 4 por 4, você anda só para a direita e para cima, de um canto ao outro, sem passar acima da diagonal. Quantos caminhos há? Explique.',
      o: [],
      e: 'Somando o que vem da esquerda e de baixo, e pondo 0 acima da diagonal, os tamanhos 1, 2, 3 e 4 dão 1, 2, 5 e 14 caminhos.',
      hint: 'Comece com 2 por 2 e escreva os caminhos.',
      variant: 3,
      limit: 4000,
      n: {
        r: 'Caminhos sem cruzar',
        d: [
          'Comece com 2 por 2 e escreva os caminhos.',
          'Escreva em cada cruzamento a soma do que vem da esquerda e de baixo. Acima da diagonal, ponha 0.',
        ],
        x: [
          'Num quadriculado de 2 por 2, sem passar acima da diagonal, quantos caminhos há?',
          'direita, direita, cima, cima · direita, cima, direita, cima → 2 caminhos',
          'Em nenhum momento os passos para cima passam dos passos para a direita.',
        ],
        p: [
          'figura',
          'Some cruzamento por cruzamento',
          {
            l: 'Colunas prontas',
            a: 0,
            z: 3,
            i: 0,
            v: (x) => {
              const t = [[1], [1, 1], [1, 2, 2], [1, 3, 5, 5]],
                e = 36,
                X = (a) => 128 + e * a,
                Y = (b) => 172 - e * b
              return (
                range(5)
                  .map(
                    (a) =>
                      line(X(a), Y(0), X(a), Y(4), qCores[4], 1.5) +
                      line(X(0), Y(a), X(4), Y(a), qCores[4], 1.5),
                  )
                  .join('') +
                line(X(0), Y(0), X(4), Y(4), qCores[2], 4) +
                t
                  .slice(0, x + 1)
                  .map((r, a) =>
                    r.map((v, b) => qBola(X(a), Y(b), String(v), qCores[1], 12)).join(''),
                  )
                  .join('')
              )
            },
            n: 'Cada número é a soma do que está à esquerda com o que está embaixo.',
          },
        ],
        itens: [
          {
            p: 'Num quadriculado de 2 por 2, quantos caminhos não passam acima da diagonal?',
            r: 2,
            v: {
              3: 'Escreva com D e C: a letra C nunca pode passar na frente.',
              6: 'Esses são todos. Alguns passam acima da diagonal.',
            },
            g: 'Escreva com D (direita) e C (cima). Os C nunca passam dos D.',
            n: 'Comece com D: DDCC e…',
            c: 'DDCC e DCDC.',
          },
          {
            p: 'E num de 3 por 3?',
            r: 5,
            v: {
              4: 'Falta um caminho.',
              10: 'Confira a soma nos cruzamentos.',
              20: 'Esses são todos, sem a regra.',
            },
            g: 'Use as somas do quadro, até a coluna 3.',
            n: 'Na coluna 3, some: 1, 1 + 2, 3 + 2… O último número é a resposta.',
            c: 'São 5 caminhos.',
          },
          {
            p: 'E num de 4 por 4?',
            r: 14,
            v: {
              9: 'Esse é o terceiro cruzamento da coluna 4. Continue.',
              10: 'Some também o que vem de baixo em cada cruzamento.',
              70: 'Esses são todos, sem a regra.',
            },
            g: 'Faça mais uma coluna: 1, 1 + 3, …',
            n: 'A coluna 4 é 1, 4, 9… O próximo é 9 + 5.',
            c: 'A coluna 4 é 1, 4, 9, 14 e 14.',
          },
        ],
      },
    },
    {
      i: 308,
      j: 0,
      t: 'ciclo',
      kind: 'justification',
      rubric: ['Achei o ciclo.', 'Usei o resto do expoente.', 'Disse a posição no ciclo.'],
      q: 'Qual é o último algarismo de 7²⁰²⁶? Explique sem fazer a conta inteira.',
      o: [],
      e: 'O último algarismo repete 7, 9, 3, 1, de 4 em 4. 2.026 = 4 × 506 + 2, então o resto é 2. O segundo do ciclo é 9.',
      hint: 'Escreva os últimos algarismos de 7, 7², 7³, 7⁴… até repetir.',
      variant: 1,
      limit: 4000,
      n: {
        r: 'O último algarismo',
        d: [
          'Escreva os últimos algarismos de 7, 7², 7³, 7⁴… até repetir.',
          'O ciclo é 7, 9, 3, 1. Que resto 2.026 deixa por 4?',
        ],
        x: [
          'Qual é o último algarismo de 2³⁰?',
          'ciclo 2, 4, 8, 6; 30 deixa resto 2 → 4',
          'O resto diz em que ponto do ciclo você para.',
        ],
        p: [
          'teste',
          'Mude o expoente',
          {
            l: 'Expoente',
            a: 1,
            z: 24,
            g: 4,
            i: 1,
            f: (x) => 'Final ' + [1, 7, 9, 3][x % 4],
            n: (x) => 'O expoente ' + x + ' deixa resto ' + (x % 4) + ' por 4.',
          },
        ],
        itens: [
          {
            p: 'De quantos em quantos expoentes o último algarismo se repete?',
            r: 4,
            v: {
              3: 'Conte também o 1.',
              7: 'Conte quantos algarismos diferentes aparecem: 7, 9, 3, 1.',
            },
            g: 'Escreva: 7, 49, 343, 2.401… Quando o final volta a ser 7?',
            n: 'Os finais são 7, 9, 3 e 1.',
            c: 'O ciclo tem 4 algarismos.',
          },
          {
            p: 'Que resto 2.026 deixa na divisão por 4?',
            r: 2,
            v: { 0: 'Confira: 4 × 506 = 2.024.', 506: 'Esse é o resultado. Quanto sobra?' },
            g: 'Olhe só o final 26.',
            n: '26 = 4 × 6 + ?',
            c: '2.026 = 4 × 506 + 2.',
          },
          {
            p: 'Qual é o último algarismo de 7²⁰²⁶?',
            r: 9,
            v: {
              1: 'Esse é o quarto, com resto 0.',
              3: 'Esse é o terceiro do ciclo.',
              7: 'Esse é o primeiro do ciclo.',
            },
            g: 'O resto diz a posição no ciclo 7, 9, 3, 1.',
            n: 'Com resto 2, pegue o segundo.',
            c: 'O segundo do ciclo é 9.',
          },
        ],
      },
    },
    {
      i: 309,
      j: 0,
      t: 'ciclo',
      kind: 'justification',
      rubric: [
        'Escrevi a lista até repetir.',
        'Separei o começo do ciclo.',
        'Contei a posição dentro do ciclo.',
      ],
      q: 'Comece com 6. Se o número é par, divida por 2. Se é ímpar, multiplique por 3 e some 1. Repita. Qual é o 30º número da lista? Explique.',
      o: [],
      e: 'A lista é 6, 3, 10, 5, 16, 8, 4, 2, 1, 4, 2, 1… O ciclo 4, 2, 1 começa na 7ª posição. As posições 9, 12, 15… são 1, e 30 é uma delas.',
      hint: 'Escreva a lista: 6, 3, 10… Em algum ponto ela começa a repetir.',
      variant: 2,
      limit: 4000,
      n: {
        r: 'Uma lista com regra',
        d: [
          'Escreva a lista: 6, 3, 10… Em algum ponto ela começa a repetir.',
          'O ciclo é 4, 2, 1. Em que posição aparece o primeiro 4?',
        ],
        x: [
          'A lista 9, 5, 7, 2, 7, 2… segue assim. Qual é o 10º número?',
          '2, porque as posições pares são 2',
          'Tire a parte do começo antes de contar o ciclo.',
        ],
        p: [
          'tabela',
          'Siga a regra',
          {
            i: 3,
            c: ['Posição', 'Número', 'Próximo passo'],
            l: [
              ['1ª', '6', 'par: 6 ÷ 2'],
              ['2ª', '3', 'ímpar: 3 × 3 + 1'],
              ['3ª', () => qItem(0, '10'), 'par: divide'],
              ['4ª', '5', 'ímpar: 5 × 3 + 1'],
              ['5ª', '16', 'par: 16 ÷ 2'],
              ['6ª', '8', 'par: 8 ÷ 2'],
            ],
            s: 1,
          },
        ],
        itens: [
          {
            p: 'Que número vem depois do 3?',
            r: 10,
            v: {
              9: 'Falta somar 1.',
              12: 'Multiplique por 3 antes de somar 1.',
              1.5: '3 é ímpar. Use a outra regra.',
            },
            g: '3 é ímpar: multiplique por 3 e some 1.',
            n: 'Faça 3 × 3 + 1.',
            c: '3 × 3 + 1 = 10.',
          },
          {
            p: 'Quantos números tem o pedaço que se repete?',
            r: 3,
            v: {
              4: 'Do 4 ao próximo 4, sem contar o segundo.',
              9: 'Esses são todos até o primeiro 1. Só o final se repete.',
            },
            g: 'Continue a lista até um número aparecer de novo.',
            n: 'Depois do 1 vem 1 × 3 + 1 = 4. O que há entre um 4 e o outro?',
            c: 'Repete 4, 2, 1.',
          },
          {
            p: 'Qual é o 30º número?',
            r: 1,
            v: {
              2: 'O 2 fica nas posições 8, 11, 14…',
              4: 'O 4 fica nas posições 7, 10, 13…',
              8: 'Depois da 6ª posição, só há 4, 2 e 1.',
            },
            g: 'O 1 aparece nas posições 9, 12, 15… Siga de 3 em 3.',
            n: '30 se divide por 3. Que número fica nas posições 9, 12 e 15?',
            c: 'O 1 fica nas posições que são múltiplas de 3, a partir da 9ª.',
          },
        ],
      },
    },
    {
      i: 310,
      j: 0,
      t: 'ciclo',
      kind: 'justification',
      rubric: ['Achei o tamanho do bloco.', 'Usei o resto de 100.', 'Li a posição certa.'],
      q: '1 ÷ 7 dá 0,142857142857… Qual é o 100º algarismo depois da vírgula? Explique.',
      o: [],
      e: 'O bloco tem 6 algarismos. 100 = 6 × 16 + 4. O 100º algarismo é o quarto do bloco: 8.',
      hint: 'O bloco 142857 se repete. Quantos algarismos ele tem?',
      variant: 3,
      limit: 4000,
      n: {
        r: 'O 100º algarismo',
        d: [
          'O bloco 142857 se repete. Quantos algarismos ele tem?',
          'Divida 100 pelo tamanho do bloco e olhe o resto.',
        ],
        x: [
          '1 ÷ 11 dá 0,0909… Qual é o 25º algarismo?',
          '25 deixa resto 1 por 2 → 0',
          'O resto diz a posição no bloco.',
        ],
        p: [
          'tabela',
          'O bloco e as posições',
          {
            s: 1,
            i: 2,
            c: ['Posição', '1', '2', '3', '4', '5', '6'],
            l: [
              ['algarismo', '1', '4', '2', '8', '5', '7'],
              ['resto por 6', '1', '2', '3', '4', '5', '0'],
            ],
          },
        ],
        itens: [
          {
            p: 'Quantos algarismos tem o bloco que se repete?',
            r: 6,
            v: {
              7: 'Esse é o número que divide. Conte os algarismos do bloco.',
              12: 'O bloco menor é 142857.',
            },
            g: 'Ache onde a escrita recomeça.',
            n: 'Conte: 1, 4, 2, 8, 5, 7.',
            c: '142857 tem 6 algarismos.',
          },
          {
            p: 'Que resto 100 deixa na divisão por 6?',
            r: 4,
            v: { 2: 'Confira: 6 × 16 = 96.', 16: 'Esse é o resultado. Quanto sobra?' },
            g: 'Ache o maior múltiplo de 6 até 100.',
            n: '6 × 16 = 96. Quanto falta para 100?',
            c: '100 − 96 = 4.',
          },
          {
            p: 'Qual é o 100º algarismo?',
            r: 8,
            v: {
              2: 'Esse é o terceiro.',
              4: 'Esse é o resto. Que algarismo está na 4ª posição?',
              5: 'Esse é o quinto.',
            },
            g: 'O resto diz a posição no bloco 142857.',
            n: 'Conte até a quarta posição: 1, 4, 2…',
            c: 'O quarto do bloco é 8.',
          },
        ],
      },
    },
    {
      i: 311,
      j: 0,
      t: 'ciclo',
      kind: 'justification',
      rubric: [
        'Testei alguns pulos.',
        'Comparei os divisores do pulo e do 12.',
        'Disse quais pulos passam por todos.',
      ],
      q: 'Num círculo com 12 pontos, você pula sempre a mesma quantidade de pontos até voltar ao começo. Com que pulos você passa pelos 12 pontos? Explique.',
      o: [],
      e: 'O número de saltos é 12 dividido pelo maior número que divide 12 e o pulo. Pulos de 1, 5, 7 e 11 passam por todos, porque só o 1 divide os dois.',
      hint: 'Teste pulos de 3, de 5 e de 8. Conte quantos saltos até voltar.',
      variant: 4,
      limit: 4000,
      n: {
        r: 'Pulos no círculo',
        d: [
          'Teste pulos de 3, de 5 e de 8. Conte quantos saltos até voltar.',
          'Compare o pulo com 12. Se os dois se dividem por um mesmo número maior que 1, o que acontece?',
        ],
        x: [
          'Num círculo de 10 pontos, pulos de 4 passam por quantos pontos?',
          '10 ÷ 2 = 5',
          '10 e 4 se dividem por 2. Por isso metade dos pontos fica de fora.',
        ],
        p: [
          'figura',
          'Mude o pulo',
          {
            l: 'Pulo',
            a: 1,
            z: 11,
            i: 1,
            v: (x) => {
              const p = (k) => [
                200 + 78 * Math.sin((k * Math.PI) / 6),
                95 - 78 * Math.cos((k * Math.PI) / 6),
              ]
              let s = '',
                k = 0
              do {
                const a = p(k),
                  b = p((k + x) % 12)
                s += line(a[0], a[1], b[0], b[1], qCores[0], 3)
                k = (k + x) % 12
              } while (k)
              return (
                qRoda(200, 95, 78, qCores[4]) +
                s +
                range(12)
                  .map((j) => qPonto(...p(j), 5, j ? qCores[4] : qCores[2]))
                  .join('')
              )
            },
            n: 'O ponto rosa é o começo.',
          },
        ],
        itens: [
          {
            p: 'Com pulos de 3, em quantos saltos você volta ao começo?',
            r: 4,
            v: { 3: 'Conte os saltos: 3, 6, 9, 12.', 12: 'Você volta antes: 3, 6, 9…' },
            g: 'Siga: 3, 6, 9…',
            n: 'Quantos saltos de 3 cabem em 12?',
            c: '12 ÷ 3 = 4 saltos.',
          },
          {
            p: 'E com pulos de 8?',
            r: 3,
            v: {
              2: 'Depois de 2 saltos você está no 4.',
              12: 'Siga: 8, 4, 0.',
              1.5: 'Não precisa parar na primeira volta. Continue.',
            },
            g: 'Siga: 8, depois 16, que é o ponto 4…',
            n: 'Do 4, mais 8 é 12: o começo. Conte os saltos.',
            c: '8, 4, 0: 3 saltos, em duas voltas.',
          },
          {
            p: 'E com pulos de 5?',
            r: 12,
            v: {
              2: 'Com 2 saltos você está no 10.',
              5: 'Siga: 5, 10, 3, 8…',
              60: 'Esse é o total andado. Conte os saltos.',
            },
            g: 'Siga: 5, 10, 3, 8, 1… Algum se repete antes do fim?',
            n: 'O primeiro múltiplo de 5 que também é de 12 é 60. Quantos pulos de 5 são?',
            c: '60 ÷ 5 = 12: passa por todos.',
          },
        ],
      },
    },
    {
      i: 399,
      j: 0,
      t: 'recorrencia',
      kind: 'justification',
      rubric: [
        'Calculei o resto em cada passo.',
        'Procurei a volta de um par, e não de um número só.',
        'Expliquei que cada termo depende só dos dois anteriores.',
      ],
      q: 'Uma sequência começa em 1 e 2. Cada novo termo é o resto da soma dos dois anteriores na divisão por 3. Encontre um ciclo e explique por que a repetição de um par determina o futuro.',
      o: [],
      e: 'Termos: 1,2,0,2,2,1,0,1,1,2,... O par (1,2) reaparece nas posições 9 e 10. Como a regra depende só do par anterior, os oito termos se repetem.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 381,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'justification',
      rubric: [
        'Encontrei a soma 15 de cada linha.',
        'Contei quantas vezes o centro entra nas quatro linhas.',
        'Concluí que o centro é 5 por uma conta, e não por tentativa.',
      ],
      q: 'No quadrado mágico 3×3 com 1 a 9, prove que o centro vale 5.',
      o: [],
      e: 'As quatro linhas que passam pelo centro somam 4×15=60. Contam os demais números uma vez e o centro quatro vezes. Logo 60=45+3c, de onde c=5.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 368,
      j: 0,
      t: 'equacao',
      kind: 'justification',
      rubric: [
        'Encontrei a solução positiva e a negativa.',
        'Conferi as duas na equação.',
        'Expliquei por que um comprimento só pode ser o positivo.',
      ],
      q: 'Uma pessoa escreve x²=25 e conclui que x=5. A conclusão contém todas as soluções reais? Justifique e depois explique o que muda se x for uma medida de comprimento positiva.',
      o: [],
      e: 'As soluções reais são 5 e −5. Se x representa comprimento positivo, só 5 é admissível.',
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 369,
      j: 0,
      t: 'equacao',
      kind: 'justification',
      rubric: [
        'Elevei os dois lados ao quadrado.',
        'Achei as duas soluções da conta.',
        'Conferi na equação do começo.',
      ],
      q: 'Resolva: a raiz quadrada de x + 6 é igual a x. Explique por que uma das contas não serve.',
      o: [],
      e: 'x + 6 = x² dá x² − x − 6 = 0, com soluções 3 e −2. Com 3, a raiz de 9 é 3: serve. Com −2, a raiz de 4 é 2, e não −2: não serve.',
      hint: 'Eleve os dois lados ao quadrado: x + 6 = x².',
      variant: 2,
      limit: 4000,
      n: {
        r: 'Conferir na equação do começo',
        d: [
          'Eleve os dois lados ao quadrado: x + 6 = x².',
          'As soluções são 3 e −2. Ponha cada uma na equação do começo.',
        ],
        x: [
          'A raiz de x + 2 é igual a x. Qual é o x?',
          'x² − x − 2 = 0 → 2 e −1. Só o 2 serve',
          'Elevar ao quadrado pode criar uma solução falsa.',
        ],
        p: [
          'grafico',
          'Onde as duas se cruzam',
          {
            x: [-6, 6, 2],
            y: [-6, 6, 2],
            i: 0,
            d: 1,
            lx: 'x',
            f: [
              [(x) => (x >= -6 ? Math.sqrt(x + 6) : NaN), 'raiz'],
              [(x) => x, 'o próprio x'],
            ],
          },
        ],
        itens: [
          {
            p: 'Elevando ao quadrado, x² − x − 6 = 0. Qual é a maior solução?',
            r: 3,
            v: {
              2: 'Confira: 4 − 2 − 6 = −4.',
              6: 'Confira: 36 − 6 − 6 = 24.',
              '-2': 'Essa é a menor.',
            },
            g: 'Procure dois números com soma 1 e produto −6.',
            n: 'O 6 vem de 1 × 6 ou de 2 × 3. Que par soma 1, com um número negativo?',
            c: '9 − 3 − 6 = 0.',
          },
          {
            p: 'A outra solução dessa conta é −2. Ela serve na equação do começo?',
            o: ['Sim', 'Não'],
            r: 'Não',
            v: { Sim: 'A raiz de −2 + 6 é 2, não −2.' },
            d: 'Ponha −2 no lugar de x: raiz de −2 + 6.',
            n: 'A raiz de 4 é 2. Isso é igual a −2?',
            c: 'A raiz de 4 é 2, e o outro lado é −2.',
          },
          {
            p: 'Quantas soluções tem a equação do começo?',
            r: 1,
            v: { 0: 'Teste o 3.', 2: 'Uma das duas não passa na conferência.' },
            g: 'Conte só as que passam na conferência.',
            n: 'O 3 passa. O −2 não.',
            c: 'Só x = 3.',
          },
        ],
      },
    },
    {
      i: 370,
      j: 0,
      t: 'equacao',
      kind: 'justification',
      rubric: ['Igualei as duas.', 'Separei os casos de k.', 'Disse quando a reta só encosta.'],
      q: 'Em quantos pontos a reta y = 2x + k encontra a curva y = x²? Mostre como isso depende de k.',
      o: [],
      e: 'x² = 2x + k vira (x − 1)² = k + 1. Com k maior que −1 há 2 pontos. Com k = −1 há 1. Com k menor que −1, nenhum.',
      hint: 'Iguale as duas: x² = 2x + k.',
      variant: 3,
      limit: 4000,
      n: {
        r: 'A reta e a curva',
        d: [
          'Iguale as duas: x² = 2x + k.',
          'Complete o quadrado: (x − 1)² = k + 1. O que muda se k + 1 é positivo, zero ou negativo?',
        ],
        x: [
          'Em quantos pontos y = 4 encontra y = x²?',
          'x = 2 e x = −2 → 2 pontos',
          'Cada solução da equação é um encontro.',
        ],
        p: [
          'figura',
          'Suba e desça a reta',
          {
            l: 'k',
            a: -3,
            z: 3,
            i: 2,
            v: (k) => {
              const X = (x) => 200 + 32 * x,
                Y = (y) => 150 - 14 * y,
                P = (f, a, b) =>
                  '<polyline fill="none" stroke-width="4" points="' +
                  range(41)
                    .map((j) => {
                      const x = a + ((b - a) * j) / 40
                      return X(x).toFixed(1) + ',' + Y(f(x)).toFixed(1)
                    })
                    .join(' ') +
                  '" stroke="'
              return (
                line(70, 150, 330, 150, qCores[4], 2) +
                line(200, 10, 200, 190, qCores[4], 2) +
                P((x) => x * x, -3, 3.1) +
                qCores[0] +
                '"/>' +
                P((x) => 2 * x + k, (-2.6 - k) / 2, (9.6 - k) / 2) +
                qCores[2] +
                '"/>'
              )
            },
            n: (k) => 'A reta é y = 2x ' + (k < 0 ? '− ' + -k : '+ ' + k) + '.',
          },
        ],
        itens: [
          {
            p: 'Com k = 0, em quantos pontos elas se encontram?',
            r: 2,
            v: { 0: 'Teste x = 0.', 1: 'x = 0 é um. Há outro.' },
            g: 'Resolva x² = 2x.',
            n: 'x² − 2x = x × (x − 2). Quando dá 0?',
            c: 'Em x = 0 e x = 2.',
          },
          {
            p: 'Para qual k elas se encontram num ponto só?',
            r: -1,
            v: {
              0: 'Com k = 0 são dois pontos.',
              1: 'Com k = 1 são dois pontos.',
              '-2': 'Com k = −2 elas não se encontram.',
            },
            g: '(x − 1)² = k + 1 tem uma solução só quando o lado direito é 0.',
            n: 'Resolva k + 1 = 0.',
            c: 'Com k = −1, sobra (x − 1)² = 0.',
          },
          {
            p: 'Nesse caso, qual é o x do encontro?',
            r: 1,
            v: { 0: 'Resolva (x − 1)² = 0.', 2: 'Resolva (x − 1)² = 0.', '-1': 'Esse é o k.' },
            g: 'Com k = −1, a equação fica (x − 1)² = 0.',
            n: 'O que está entre parênteses precisa ser 0.',
            c: 'x = 1: a reta só encosta na curva.',
          },
        ],
      },
    },
    {
      i: 371,
      j: 0,
      t: 'equacao',
      kind: 'justification',
      rubric: ['Escrevi os dois limites.', 'Testei os cantos da região.', 'Comparei os lucros.'],
      q: 'Um bolo usa 2 ovos e 1 kg de farinha e dá R$ 30 de lucro. Uma torta usa 1 ovo e 2 kg de farinha e dá R$ 40. Há 8 ovos e 10 kg de farinha. Que quantidade de cada dá o maior lucro? Justifique.',
      o: [],
      e: 'Com x bolos e y tortas: 2x + y ≤ 8 e x + 2y ≤ 10. Os limites se cruzam em x = 2 e y = 4, com lucro 60 + 160 = R$ 220. Nos outros cantos: só bolos dá 120 e só tortas dá 200.',
      hint: 'Escreva os limites: 2 × bolos + tortas até 8 e bolos + 2 × tortas até 10.',
      variant: 4,
      limit: 4000,
      n: {
        r: 'O maior lucro',
        d: [
          'Escreva os limites: 2 × bolos + tortas até 8 e bolos + 2 × tortas até 10.',
          'Teste onde os dois limites acabam ao mesmo tempo.',
        ],
        x: [
          'Com 6 ovos e 6 kg, onde os dois acabam juntos?',
          '2 bolos e 2 tortas',
          'O melhor costuma estar num canto da região possível.',
        ],
        p: [
          'teste',
          'Escolha os bolos',
          {
            l: 'Bolos',
            a: 0,
            z: 4,
            i: 0,
            f: (x) => 'Pelos ovos, até ' + (8 - 2 * x) + ' tortas',
            n: (x) =>
              'Pela farinha, até ' + Math.floor((10 - x) / 2) + ' tortas. Vale o menor dos dois.',
          },
        ],
        itens: [
          {
            p: 'Fazendo só bolos, quantos dá para fazer?',
            r: 4,
            v: { 5: 'Confira os ovos.', 8: 'Cada bolo usa 2 ovos.', 10: 'Os ovos acabam antes.' },
            g: 'Cada bolo usa 2 ovos, e há 8.',
            n: 'Faça 8 ÷ 2.',
            c: '4 bolos usam os 8 ovos.',
          },
          {
            p: 'Com 2 bolos, quantas tortas cabem, no máximo?',
            r: 4,
            v: {
              3: 'Cabe mais uma.',
              5: 'Sobram 8 kg de farinha, não 10.',
              8: 'Os bolos já usaram ovos e farinha.',
            },
            g: 'Os 2 bolos gastam 4 ovos e 2 kg. Veja o que sobra.',
            n: 'Sobram 4 ovos e 8 kg. Cada torta usa 1 ovo e 2 kg.',
            c: '4 tortas usam 4 ovos e 8 kg.',
          },
          {
            p: 'Qual é o maior lucro, em reais?',
            r: 220,
            v: {
              120: 'Isso é só com bolos.',
              200: 'Isso é só com tortas.',
              280: 'Não há ovos nem farinha para tudo isso.',
            },
            g: 'Calcule o lucro com 2 bolos e 4 tortas e compare.',
            n: 'Faça 2 × 30 + 4 × 40.',
            c: '60 + 160 = R$ 220.',
          },
        ],
      },
    },
    {
      i: 398,
      j: 0,
      t: 'sistemas',
      kind: 'justification',
      rubric: [
        'Disse que a segunda equação do primeiro sistema repete a primeira.',
        'Mostrei que o segundo sistema pede duas somas diferentes.',
        'Disse quantas soluções cada sistema tem.',
      ],
      q: 'O sistema x+y=4 e 2x+2y=8 tem uma única solução real? E x+y=4 junto de 2x+2y=9? Justifique.',
      o: [],
      e: 'O primeiro descreve duas vezes a mesma reta e tem infinitas soluções reais. No segundo, dobrar a primeira condição dá soma 8, incompatível com 9: não há solução.',
      hint: 'Confira o mesmo par de valores nas duas condições.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 372,
      j: 0,
      t: 'potencias',
      kind: 'justification',
      rubric: [
        'Fiz as duas contas e comparei os resultados.',
        'Expliquei o que falta quando somo só os dois quadrados.',
        'Concluí que não posso tirar a raiz de cada parcela e somar.',
      ],
      q: 'Uma pessoa afirma que a raiz quadrada de (25+36) é sempre 11. Dê uma conta que teste a afirmação e explique o erro geral.',
      o: [],
      e: '(a+b)²=a²+2ab+b², e 2ab>0 para estes a,b positivos. Logo a raiz de a²+b² é menor que a+b.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 373,
      j: 0,
      t: 'potencias',
      kind: 'justification',
      rubric: ['Calculei 2¹⁰.', 'Escrevi os dois em três partes.', 'Comparei parte com parte.'],
      q: 'O que é maior: 2 elevado a 30 ou 1 bilhão? Explique sem calcular 2³⁰ por inteiro.',
      o: [],
      e: '2¹⁰ = 1.024, que é maior que 1.000. Então 2³⁰ = 1.024³ é maior que 1.000³, que é 1 bilhão.',
      hint: 'Comece por 2¹⁰. Compare com 1.000.',
      variant: 2,
      limit: 4000,
      n: {
        r: 'Potências de 2 e de 10',
        d: [
          'Comece por 2¹⁰. Compare com 1.000.',
          '2³⁰ = 2¹⁰ × 2¹⁰ × 2¹⁰. E 1 bilhão é 1.000 × 1.000 × 1.000.',
        ],
        x: [
          'O que é maior: 2²⁰ ou 1 milhão?',
          '1.024 × 1.024 > 1.000 × 1.000',
          'Compare parte com parte.',
        ],
        p: [
          'tabela',
          'Parte com parte',
          {
            s: 1,
            i: 2,
            c: ['Número', 'Em três partes'],
            l: [
              [
                '2³⁰',
                () => qItem(0, '1.024') + ' × ' + qItem(0, '1.024') + ' × ' + qItem(0, '1.024'),
              ],
              ['1 bilhão', '1.000 × 1.000 × 1.000'],
            ],
          },
        ],
        itens: [
          {
            p: 'Quanto é 2¹⁰?',
            r: 1024,
            v: { 20: 'Isso é 2 × 10.', 100: 'Isso é 10².', 512: 'Isso é 2⁹.', 2048: 'Isso é 2¹¹.' },
            g: 'Dobre a partir do 1, dez vezes.',
            n: '2⁵ = 32. E 32 × 32?',
            c: '32 × 32 = 1.024.',
          },
          {
            p: 'Qual é maior?',
            o: ['2³⁰', '1 bilhão', 'São iguais'],
            r: '2³⁰',
            v: {
              '1 bilhão': '1.024 é maior que 1.000, e isso acontece três vezes.',
              'São iguais': '1.024 não é igual a 1.000.',
            },
            d: 'Compare 1.024 × 1.024 × 1.024 com 1.000 × 1.000 × 1.000.',
            n: 'Cada parte de 2³⁰ é maior.',
            c: 'Três partes maiores dão um produto maior.',
          },
          {
            p: 'Quantos algarismos tem 2³⁰?',
            r: 10,
            v: {
              9: 'Conte de novo os algarismos de 1 bilhão.',
              11: 'Para isso, ele precisaria chegar a 10 bilhões.',
              30: 'O expoente não é o número de algarismos.',
            },
            g: 'Ele passa um pouco de 1 bilhão.',
            n: '1.000.000.000 tem quantos algarismos?',
            c: '1.073.741.824 tem 10.',
          },
        ],
      },
    },
    {
      i: 374,
      j: 0,
      t: 'potencias',
      kind: 'justification',
      rubric: [
        'Escrevi os números com 2 e 10.',
        'Transformei produto em soma.',
        'Transformei divisão em subtração.',
      ],
      q: 'O logaritmo diz a que número elevar o 10. Se log 2 é perto de 0,3, quanto valem log 8, log 5 e log 500? Explique.',
      o: [],
      e: 'log 8 = 3 × 0,3 = 0,9. log 5 = log 10 − log 2 = 1 − 0,3 = 0,7. log 500 = log 5 + log 100 = 0,7 + 2 = 2,7.',
      hint: 'Escreva 8 como 2 × 2 × 2. Multiplicar números é somar logaritmos.',
      variant: 3,
      limit: 4000,
      n: {
        r: 'Só com log 2',
        d: [
          'Escreva 8 como 2 × 2 × 2. Multiplicar números é somar logaritmos.',
          'E 5 é 10 ÷ 2: aqui os logaritmos se tiram.',
        ],
        x: [
          'Se log 2 é 0,3, quanto é log 20?',
          'log 2 + log 10 = 1,3',
          '10 elevado a 0,3, vezes 10, é 10 elevado a 1,3.',
        ],
        p: [
          'tabela',
          'Escreva com 2 e 10',
          {
            s: 1,
            i: 3,
            c: ['Número', 'Escrito assim', 'Logaritmo'],
            l: [
              ['8', '2 × 2 × 2', () => qItem(0, '0,9')],
              ['5', '10 ÷ 2', () => qItem(1, '0,7')],
              ['500', '5 × 100', () => qItem(2, '2,7')],
            ],
          },
        ],
        itens: [
          {
            p: 'Quanto é log 8, aproximadamente?',
            r: 0.9,
            v: {
              2.4: 'Você multiplicou por 8. Escreva 8 como 2³.',
              0.027: 'Os logaritmos se somam, não se multiplicam.',
              1.2: '8 é 2 × 2 × 2, com três fatores.',
            },
            g: '8 = 2 × 2 × 2. Some log 2 três vezes.',
            n: 'Faça 3 × 0,3.',
            c: '0,3 + 0,3 + 0,3 = 0,9.',
          },
          {
            p: 'Quanto é log 5, aproximadamente?',
            r: 0.7,
            v: {
              0.6: '5 não é 2 × 2.',
              0.75: 'Use 5 = 10 ÷ 2.',
              3.3: 'Dividir vira subtração: 1 − 0,3.',
              1.3: 'Esse é log 20. Aqui se divide.',
            },
            g: '5 = 10 ÷ 2, e log 10 = 1.',
            n: 'Faça 1 − 0,3.',
            c: '1 − 0,3 = 0,7.',
          },
          {
            p: 'E log 500?',
            r: 2.7,
            v: {
              70: 'Multiplicar por 100 soma 2 no logaritmo.',
              1.4: 'log 100 é 2: some.',
              3.7: '100 é 10². Some 2, não 3.',
            },
            g: '500 = 5 × 100, e log 100 = 2.',
            n: 'Faça 0,7 + 2.',
            c: '0,7 + 2 = 2,7.',
          },
        ],
      },
    },
    {
      i: 375,
      j: 0,
      t: 'potencias',
      kind: 'justification',
      rubric: [
        'Multipliquei em cima e embaixo pelo mesmo número.',
        'Usei a diferença de quadrados.',
        'Conferi o tamanho do resultado.',
      ],
      q: 'Escreva 1 ÷ (raiz de 5 − 2) sem raiz embaixo. Explique por que isso funciona.',
      o: [],
      e: 'Embaixo: (√5 − 2)(√5 + 2) = 5 − 4 = 1. Então o valor é √5 + 2, um pouco mais de 4,2.',
      hint: 'Multiplique em cima e embaixo por raiz de 5 + 2.',
      variant: 4,
      limit: 4000,
      n: {
        r: 'Sem raiz embaixo',
        d: [
          'Multiplique em cima e embaixo por raiz de 5 + 2.',
          '(raiz de 5 − 2) × (raiz de 5 + 2) = 5 − 4.',
        ],
        x: [
          'Quanto é 1 ÷ (raiz de 2 − 1), escrito sem raiz embaixo?',
          '(raiz de 2 + 1) ÷ (2 − 1) = raiz de 2 + 1',
          'Soma vezes diferença é a diferença dos quadrados.',
        ],
        p: [
          'tabela',
          'Multiplique em cima e embaixo',
          {
            s: 1,
            i: 3,
            c: ['Passo', 'Conta'],
            l: [
              ['em cima', '1 × (√5 + 2)'],
              ['embaixo', '(√5 − 2) × (√5 + 2)'],
              ['embaixo dá', () => qItem(0, '1')],
            ],
          },
        ],
        itens: [
          {
            p: 'Quanto dá (raiz de 5 − 2) × (raiz de 5 + 2)?',
            r: 1,
            v: {
              3: 'O 2 também fica ao quadrado: 5 − 4.',
              9: 'É diferença, não soma: 5 − 4.',
              21: 'O quadrado da raiz de 5 é 5.',
            },
            g: 'Soma vezes diferença é o quadrado do primeiro menos o quadrado do segundo.',
            n: 'Faça 5 − 4.',
            c: '5 − 4 = 1.',
          },
          {
            p: 'Então, quanto vale a divisão?',
            o: ['√5 + 2', '√5 − 2', '1', '√3'],
            r: '√5 + 2',
            v: {
              1: 'O 1 ficou embaixo. E em cima?',
              '√5 − 2': 'Esse era o número de baixo.',
              '√3': 'Não dá para tirar 2 de dentro da raiz.',
            },
            d: 'Em cima ficou 1 × (√5 + 2). Embaixo ficou 1.',
            n: 'Dividir por 1 não muda o número.',
            c: '(√5 + 2) ÷ 1.',
          },
          {
            p: 'Qual número inteiro vem logo antes desse valor?',
            r: 4,
            v: {
              2: 'Falta somar a raiz de 5, que passa de 2.',
              5: 'A raiz de 5 é menor que 3.',
              7: 'Você somou 5 + 2 sem a raiz.',
            },
            g: 'A raiz de 5 fica entre 2 e 3.',
            n: 'Então a soma com 2 fica entre 4 e 5.',
            c: 'Raiz de 5 é perto de 2,24. Somando 2: 4,24.',
          },
        ],
      },
    },
    {
      i: 406,
      j: 0,
      t: 'radicais',
      kind: 'justification',
      rubric: [
        'Dei um exemplo com número negativo.',
        'Disse que a raiz quadrada nunca dá número negativo.',
        'Escrevi a forma certa: a raiz de x² é |x|.',
      ],
      q: 'A igualdade raiz de x²=x vale para todo número real x? Justifique e apresente a forma correta.',
      o: [],
      e: 'Não: com x=−3, raiz de 9=3. A forma correta é raiz de x²=|x|, porque a raiz principal é não negativa.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 386,
      j: 0,
      t: 'funcao',
      kind: 'justification',
      rubric: [
        'Disse que um quadrado nunca é menor que zero.',
        'Mostrei qual x deixa o quadrado igual a zero.',
        'Informei o menor valor e o x em que ele acontece.',
      ],
      q: 'Para x real, qual é o menor valor de (x−5)²+6? Justifique e diga quando ocorre.',
      o: [],
      e: 'O mínimo é 6, em x=5, pois o quadrado é não negativo e zera nesse ponto.',
      hint: 'Relacione entrada, saída e domínio antes de interpretar a expressão.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 387,
      j: 0,
      t: 'funcao',
      kind: 'justification',
      rubric: ['Achei quando está no chão.', 'Usei a simetria.', 'Calculei a altura.'],
      q: 'Uma bola é jogada para cima. A altura, em metros, é 20t − 5t², com t em segundos. Qual é a altura máxima e quando ela acontece? Justifique.',
      o: [],
      e: '20t − 5t² = 5t × (4 − t): a bola está no chão em 0 e em 4 s. O meio é 2 s. A altura é 40 − 20 = 20 m.',
      hint: 'Quando a bola volta ao chão? Resolva 20t − 5t² = 0.',
      variant: 2,
      limit: 4000,
      n: {
        r: 'A bola no ar',
        d: [
          'Quando a bola volta ao chão? Resolva 20t − 5t² = 0.',
          'A subida e a descida são iguais. O ponto mais alto fica no meio do tempo.',
        ],
        x: [
          'A altura é 10t − 5t². Quando é máxima?',
          'volta em 2 → máxima em 1: 5 m',
          'O meio entre as duas vezes no chão é o ponto mais alto.',
        ],
        p: [
          'grafico',
          'Altura a cada momento',
          {
            x: [0, 4, 1],
            y: [0, 25, 5],
            i: 0,
            d: 0.5,
            lx: 'Tempo',
            f: [[(x) => 20 * x - 5 * x * x, 'altura']],
          },
        ],
        itens: [
          {
            p: 'Em quantos segundos a bola volta ao chão?',
            r: 4,
            v: {
              2: 'Nesse momento ela está no alto.',
              20: 'Confira: 20 × 20 − 5 × 400 é negativo.',
            },
            g: 'Ponha 5t em evidência: 5t × (4 − t) = 0.',
            n: 'Quando 4 − t é 0?',
            c: '80 − 80 = 0.',
          },
          {
            p: 'Em que segundo ela está mais alta?',
            r: 2,
            v: { 1: 'Aos 1 s a altura é 15 m. Ela ainda sobe.', 4: 'Aí ela já voltou ao chão.' },
            g: 'Fica no meio entre 0 e 4.',
            n: 'Metade de 4.',
            c: 'O meio entre 0 e 4 é 2.',
          },
          {
            p: 'Qual é a altura máxima, em metros?',
            r: 20,
            v: {
              15: 'Isso é em 1 s ou em 3 s.',
              30: 'Eleve o tempo ao quadrado antes de multiplicar por 5.',
              40: 'Falta tirar 5t².',
            },
            g: 'Ponha t = 2 na conta.',
            n: '20 × 2 − 5 × 4.',
            c: '40 − 20 = 20 m.',
          },
        ],
      },
    },
    {
      i: 388,
      j: 0,
      t: 'funcao',
      kind: 'justification',
      rubric: [
        'Usei os limites do seno.',
        'Achei a maior e a menor altura.',
        'Achei o tempo de uma volta.',
      ],
      q: 'A altura de uma cabine na roda-gigante é 8 + 6 × sen(πt ÷ 10), em metros, com t em segundos. Qual é a maior altura, qual é a menor e quanto dura uma volta? Explique.',
      o: [],
      e: 'O seno vai de −1 a 1. A altura vai de 8 − 6 = 2 até 8 + 6 = 14 m. Uma volta termina quando πt ÷ 10 = 2π, ou seja, t = 20 s.',
      hint: 'O seno vai de −1 até 1. O que acontece com 6 × seno?',
      variant: 3,
      limit: 4000,
      n: {
        r: 'A roda-gigante',
        d: [
          'O seno vai de −1 até 1. O que acontece com 6 × seno?',
          'Uma volta inteira do seno é 2π. Para que t a parte de dentro vale 2π?',
        ],
        x: [
          'Entre que valores fica 5 + 2 × seno?',
          '5 − 2 = 3 e 5 + 2 = 7',
          'O 5 é o meio, e o 2 é o quanto sobe e desce.',
        ],
        p: [
          'grafico',
          'A altura no tempo',
          {
            x: [0, 30, 5],
            y: [0, 16, 4],
            i: 0,
            d: 1,
            lx: 'Tempo',
            f: [[(x) => 8 + 6 * Math.sin((Math.PI * x) / 10), 'altura']],
          },
        ],
        itens: [
          {
            p: 'Qual é a maior altura, em metros?',
            r: 14,
            v: { 6: 'Falta somar o 8.', 8: 'Esse é o meio.', 48: 'O 6 se soma ao 8.' },
            g: 'O maior valor do seno é 1.',
            n: 'Faça 8 + 6 × 1.',
            c: '8 + 6 = 14 m.',
          },
          {
            p: 'E a menor?',
            r: 2,
            v: {
              0: 'O 6 não chega a tirar os 8.',
              8: 'Isso é quando o seno é 0. Ele chega a −1.',
              '-6': 'Falta somar o 8.',
            },
            g: 'O menor valor do seno é −1.',
            n: 'Faça 8 − 6.',
            c: '8 − 6 = 2 m.',
          },
          {
            p: 'Quantos segundos dura uma volta?',
            r: 20,
            v: { 5: 'Com 5 s ela está no alto.', 10: 'Com 10 s a cabine fez meia volta.' },
            g: 'A parte de dentro precisa andar 2π.',
            n: 'πt ÷ 10 = 2π. Quanto é t?',
            c: 'π × 20 ÷ 10 = 2π.',
          },
        ],
      },
    },
    {
      i: 389,
      j: 0,
      t: 'funcao',
      kind: 'justification',
      rubric: [
        'Contei as metades.',
        'Escrevi a quantidade com o tempo.',
        'Expliquei por que não chega a zero.',
      ],
      q: 'Um remédio de 80 mg cai pela metade no corpo a cada 4 horas. Quanto há depois de 8 horas? Ele chega a zero? Explique com uma conta.',
      o: [],
      e: 'Depois de t horas há 80 × (1/2)^(t ÷ 4). Em 8 horas são 20 mg, e em 16 horas, 5 mg. Metade de um número positivo é positiva, então nunca chega a zero.',
      hint: 'Divida por 2 a cada 4 horas.',
      variant: 4,
      limit: 4000,
      n: {
        r: 'O remédio no corpo',
        d: [
          'Divida por 2 a cada 4 horas.',
          'Em t horas, foram t ÷ 4 metades: 80 × (1/2) elevado a t ÷ 4.',
        ],
        x: [
          'Uma dose de 40 mg cai pela metade a cada 3 horas. Quanto há em 9 horas?',
          '40 → 20 → 10 → 5 mg',
          'A cada 3 horas entra mais um fator 1/2.',
        ],
        p: [
          'grafico',
          'Quantidade no tempo',
          {
            x: [0, 24, 4],
            y: [0, 80, 20],
            i: 0,
            d: 4,
            lx: 'Horas',
            f: [[(x) => 80 * 2 ** (-x / 4), 'mg']],
          },
        ],
        itens: [
          {
            p: 'Quantos mg há depois de 8 horas?',
            r: 20,
            v: {
              0: 'Cada metade é do que ainda existe.',
              10: 'Isso é em 12 horas.',
              40: 'Isso é em 4 horas.',
            },
            g: 'Em 8 horas passam duas metades.',
            n: '80 → 40 → ?',
            c: '80 ÷ 2 ÷ 2 = 20 mg.',
          },
          {
            p: 'Em quantas horas sobram 5 mg?',
            r: 16,
            v: {
              4: 'São 4 metades, e cada uma leva 4 horas.',
              12: 'Em 12 horas há 10 mg.',
              64: 'Conte as metades, não os 80 mg.',
            },
            g: 'Conte as metades até 5.',
            n: '80, 40, 20, 10, 5: são 4 metades de 4 horas.',
            c: '4 × 4 = 16 horas.',
          },
          {
            p: 'Pela conta, a quantidade chega a zero?',
            o: ['Sim', 'Não'],
            r: 'Não',
            v: { Sim: 'Metade de um número positivo pode ser 0?' },
            d: 'Continue as metades: 5, 2,5, 1,25…',
            n: 'Metade de um número positivo é sempre positiva.',
            c: 'Ela chega cada vez mais perto de 0.',
          },
        ],
      },
    },
    {
      i: 404,
      j: 0,
      t: 'funcional',
      kind: 'justification',
      rubric: [
        'Usei a regra f(x + y) = f(x) + f(y).',
        'Expliquei que q parcelas de f(1/q) formam f(1).',
        'Falei também do zero e dos números negativos.',
      ],
      q: 'Nos racionais, f(x+y)=f(x)+f(y) e f(1)=3. Determine f(p/q), com p inteiro e q inteiro positivo, e justifique.',
      o: [],
      e: 'Aditividade dá f(0)=0 e f(−x)=−f(x). Como q·f(1/q)=f(1)=3, f(1/q)=3/q; somando ou usando sinal, f(p/q)=3p/q.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 390,
      j: 0,
      t: 'polinomio',
      kind: 'justification',
      rubric: [
        'Escrevi P(x) como uma multiplicação.',
        'Encontrei as duas raízes.',
        'Conferi pela soma e pelo produto das raízes.',
      ],
      q: 'P(x)=x²−11x+30. Fatore, encontre as raízes e explique como soma e produto confirmam a fatoração.',
      o: [],
      e: 'P(x) = (x − 5)(x − 6). As raízes são 5 e 6. A soma é 11 e o produto é 30.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 391,
      j: 0,
      t: 'polinomio',
      kind: 'justification',
      rubric: [
        'Achei uma solução testando.',
        'Escrevi o que sobra depois do fator.',
        'Resolvi a parte que sobrou.',
      ],
      q: 'Resolva x³ − 7x² + 14x − 8 = 0. Explique como uma solução ajuda a achar as outras.',
      o: [],
      e: 'Com x = 1: 1 − 7 + 14 − 8 = 0. Então (x − 1) é fator, e sobra x² − 6x + 8 = (x − 2)(x − 4). As soluções são 1, 2 e 4.',
      hint: 'Teste números que dividem o 8: 1, 2, 4 e 8.',
      variant: 2,
      limit: 4000,
      n: {
        r: 'Uma equação com x³',
        d: [
          'Teste números que dividem o 8: 1, 2, 4 e 8.',
          'Se 1 serve, dá para escrever (x − 1) × (x² − 6x + 8).',
        ],
        x: [
          'Que valores de x resolvem x³ − x = 0?',
          'x (x − 1)(x + 1) → 0, 1 e −1',
          'Cada fator que vale 0 dá uma solução.',
        ],
        p: [
          'teste',
          'Teste um valor',
          {
            l: 'x',
            a: -1,
            z: 6,
            i: 0,
            f: (x) =>
              qNum(x ** 3) +
              ' − ' +
              qNum(7 * x * x) +
              (x < 0 ? ' − ' + -14 * x : ' + ' + 14 * x) +
              ' − 8',
            n: 'Faça a conta. Se der 0, esse x é solução.',
          },
        ],
        itens: [
          {
            p: 'Quanto dá a conta com x = 1?',
            r: 0,
            v: {
              1: 'Refaça: 1 − 7 + 14 − 8.',
              14: 'O 7 entra com sinal de menos.',
              '-28': 'Refaça: o 14 é positivo.',
            },
            g: 'Troque x por 1.',
            n: '1 − 7 = −6. Mais 14 dá 8. Menos 8?',
            c: '1 − 7 + 14 − 8 = 0. O 1 é solução.',
          },
          {
            p: 'Qual é a maior solução?',
            r: 4,
            v: {
              1: 'O 1 serve, mas há maiores.',
              2: 'O 2 serve, mas há uma maior.',
              8: 'Teste: 512 − 448 + 112 − 8 = 168.',
            },
            g: 'Resolva x² − 6x + 8 = 0.',
            n: 'Dois números com soma 6 e produto 8.',
            c: '64 − 112 + 56 − 8 = 0.',
          },
          {
            p: 'Quanto dá o produto das três soluções?',
            r: 8,
            v: {
              7: 'Essa é a soma. Multiplique as três.',
              14: 'Essa é a soma dos produtos dois a dois.',
              '-8': 'Multiplique 1 × 2 × 4.',
            },
            g: 'As soluções são 1, 2 e 4.',
            n: 'Multiplique e compare com o último número da equação.',
            c: '1 × 2 × 4 = 8. É o −8 da equação, com o sinal trocado.',
          },
        ],
      },
    },
    {
      i: 392,
      j: 0,
      t: 'polinomio',
      kind: 'justification',
      rubric: ['Tirei a soma e o produto da equação.', 'Usei o quadrado da soma.', 'Tirei 2ab.'],
      q: 'Na equação x² − 5x + 3 = 0, quanto dá a soma dos quadrados das soluções? Explique sem achar as soluções.',
      o: [],
      e: 'x² − 5x + 3 = (x − a)(x − b) dá a + b = 5 e ab = 3. Então a² + b² = 25 − 6 = 19.',
      hint: 'A soma das soluções é 5 e o produto é 3. De onde vêm esses números?',
      variant: 3,
      limit: 4000,
      n: {
        r: 'Sem achar as soluções',
        d: [
          'A soma das soluções é 5 e o produto é 3. De onde vêm esses números?',
          '(a + b)² = a² + b² + 2ab. Tire 2ab.',
        ],
        x: [
          'A soma de dois números é 7 e o produto, 10. Quanto dá a² + b²?',
          '49 − 20 = 29',
          'O quadrado da soma tem 2ab a mais.',
        ],
        p: [
          'tabela',
          'O que já se sabe',
          {
            s: 1,
            i: 3,
            c: ['Valor', 'De onde vem', 'Quanto dá'],
            l: [
              ['a + b', 'o 5, com sinal trocado', () => qItem(0, '5')],
              ['a × b', 'o último número', () => qItem(1, '3')],
              ['a² + b²', '(a + b)² − 2ab', () => qItem(2, '19')],
            ],
          },
        ],
        itens: [
          {
            p: 'Quanto é a soma das soluções?',
            r: 5,
            v: { 3: 'Esse é o produto.', '-5': 'O sinal troca: (x − a)(x − b) dá −(a + b)x.' },
            g: '(x − a)(x − b) = x² − (a + b)x + ab. Compare com a equação.',
            n: '−(a + b) = −5.',
            c: 'a + b = 5.',
          },
          {
            p: 'E o produto?',
            r: 3,
            v: { 5: 'Essa é a soma.', '-3': 'O produto aparece com o mesmo sinal.' },
            g: 'Compare com x² − (a + b)x + ab.',
            n: 'O último número da equação é ab.',
            c: 'ab = 3.',
          },
          {
            p: 'E a soma dos quadrados?',
            r: 19,
            v: {
              22: 'Tire 2 vezes o produto, não 1.',
              25: 'Falta tirar 2ab.',
              31: 'O 2ab sai, não entra.',
            },
            g: 'Use a² + b² = (a + b)² − 2ab.',
            n: 'Faça 25 − 2 × 3.',
            c: '25 − 6 = 19.',
          },
        ],
      },
    },
    {
      i: 393,
      j: 0,
      t: 'polinomio',
      kind: 'justification',
      rubric: [
        'Disse que o resto é ax + b.',
        'Usei os números que zeram o divisor.',
        'Achei a e b.',
      ],
      q: 'Um polinômio P dá 4 quando x = 1 e dá 7 quando x = 2. Qual é o resto da divisão de P por (x − 1)(x − 2)? Justifique.',
      o: [],
      e: 'P(x) = (x − 1)(x − 2) × Q(x) + ax + b. Com x = 1: a + b = 4. Com x = 2: 2a + b = 7. Então a = 3 e b = 1. O resto é 3x + 1.',
      hint: 'O resto tem grau menor que 2: é do tipo ax + b.',
      variant: 4,
      limit: 4000,
      n: {
        r: 'O resto da divisão',
        d: [
          'O resto tem grau menor que 2: é do tipo ax + b.',
          'Com x = 1 e com x = 2, o divisor vale 0. Então o resto dá 4 e 7.',
        ],
        x: [
          'P(0) = 2 e P(1) = 7. Qual é o resto por x(x − 1)?',
          '5x + 2',
          'Nos números que zeram o divisor, P e o resto dão o mesmo valor.',
        ],
        p: [
          'grafico',
          'O resto passa por dois pontos',
          {
            x: [0, 5, 1],
            y: [0, 12, 2],
            p: [
              [1, 4],
              [2, 7],
            ],
          },
        ],
        itens: [
          {
            p: 'Quanto vale o resto quando x = 1?',
            r: 4,
            v: {
              0: 'O divisor é que vale 0. O resto dá o mesmo que P.',
              1: 'O resto dá o mesmo valor que P em x = 1.',
            },
            g: 'Com x = 1, a parte com (x − 1) some.',
            n: 'Sobra P(1) = resto.',
            c: 'O resto vale o mesmo que P: 4.',
          },
          {
            p: 'O resto é ax + b. Quanto vale a?',
            r: 3,
            v: { 1: 'Esse é o b.', 4: 'Esse é o valor em x = 1.', 7: 'Esse é o valor em x = 2.' },
            g: 'De x = 1 para x = 2, o resto vai de 4 para 7.',
            n: 'Quanto ele sobe quando x sobe 1?',
            c: 'De 4 para 7 sobe 3.',
          },
          {
            p: 'Quanto vale o resto quando x = 10?',
            r: 31,
            v: {
              30: 'Falta somar o b.',
              34: 'Confira o b: 3 × 1 + b = 4.',
              40: 'O resto não é proporcional a x.',
            },
            g: 'Ache o b e ponha x = 10 no resto.',
            n: 'O resto é 3x + 1.',
            c: '3 × 10 + 1 = 31.',
          },
        ],
      },
    },
    {
      i: 367,
      j: 0,
      t: 'paridade',
      kind: 'justification',
      rubric: [
        'Dei uma razão que vale para qualquer tentativa.',
        'Disse que cada dominó cobre duas casas, uma de cada cor.',
        'Concluí que é impossível cobrir tudo.',
      ],
      q: 'Um tabuleiro 5×5 alterna duas cores e tem os quatro cantos da mesma cor. Pode ser coberto por dominós 1×2 sem cortar nem sobrepor? Apresente uma razão geral.',
      o: [],
      e: 'Não. Há 25 casas, número ímpar, e cada dominó cobre duas. Também há 13 casas de uma cor e 12 da outra, enquanto cada dominó cobre uma de cada.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 362,
      j: 0,
      t: 'divisibilidade',
      kind: 'justification',
      rubric: [
        'Escrevi os três números seguidos, com exemplo ou com letra.',
        'Mostrei que a soma é três vezes o número do meio.',
        'Expliquei que um dos três é sempre múltiplo de três.',
      ],
      q: 'Prove que a soma de três inteiros consecutivos é divisível por três. Depois diga se o produto deles também é divisível por três e por quê.',
      o: [],
      e: 'A soma é n+(n+1)+(n+2)=3(n+1). Entre três consecutivos há um múltiplo de três, então o produto também é divisível por três.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 400,
      j: 0,
      t: 'inducao',
      kind: 'justification',
      rubric: [
        'Conferi a fórmula com n = 1.',
        'Disse que supus a fórmula certa até k e usei isso na conta.',
        'Mostrei que ela continua certa em k + 1.',
      ],
      q: 'Prove por indução que 1+2+...+n=n(n+1)/2 para todo inteiro n≥1. Explicite base, hipótese e passo.',
      o: [],
      e: 'Base n=1: 1=1·2/2. Hipótese até k. Para k+1: k(k+1)/2+(k+1)=(k+1)(k+2)/2. A indução conclui para todo n≥1.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 339,
      j: 0,
      t: 'area',
      kind: 'justification',
      rubric: [
        'Usei a altura que forma ângulo reto com a base.',
        'Mostrei como duas cópias do triângulo se juntam.',
        'Concluí que o triângulo tem metade da área.',
      ],
      q: 'Um triângulo e um retângulo têm a mesma base e a mesma altura perpendicular. Compare suas áreas e explique usando uma composição.',
      o: [],
      e: 'O triângulo tem metade da área do retângulo. Duas cópias congruentes do triângulo formam um paralelogramo com essa base e altura; a área total é base×altura.',
      hint: 'Marque a superfície contada e explique a unidade quadrada.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 349,
      j: 0,
      t: 'proporcao',
      kind: 'justification',
      rubric: [
        'Disse que comprimento e área mudam de jeitos diferentes.',
        'Mostrei com um desenho ou com uma conta.',
        'Expliquei que 2 × 2 = 4 aparece porque os dois lados dobram.',
      ],
      q: 'Uma figura é ampliada com todos os comprimentos dobrados. Um colega diz que a área também dobra. Mostre se isso é correto e explique.',
      o: [],
      e: 'Não: a área quadruplica. Um retângulo de lados x,y passa a 2x,2y e sua área vira 4xy; a decomposição em unidades quadradas mostra o mesmo fator.',
      hint: 'Mantenha as grandezas e a unidade identificadas ao comparar a razão.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 385,
      j: 0,
      t: 'semelhanca',
      kind: 'justification',
      rubric: [
        'Expliquei por que os dois triângulos têm a mesma forma.',
        'Disse que os lados do menor são a metade.',
        'Expliquei por que a área fica com um quarto.',
      ],
      q: 'Em um triângulo, um segmento une os pontos médios de dois lados. Explique por que o triângulo menor tem um quarto da área do maior.',
      o: [],
      e: 'O segmento é paralelo ao terceiro lado; os triângulos são semelhantes com razão linear 1/2. A razão de áreas é (1/2)²=1/4.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 361,
      j: 0,
      t: 'poligonos',
      kind: 'justification',
      rubric: [
        'Disse que a soma pode ficar igual com ângulos diferentes.',
        'Expliquei que é preciso saber que os seis ângulos são iguais.',
        'Dei um exemplo com ângulos diferentes.',
      ],
      q: 'Um hexágono tem soma dos ângulos internos igual a 720°. Isso garante que cada ângulo mede 120°? Explique.',
      o: [],
      e: 'Não. A soma não garante igualdade dos ângulos. É preciso saber que todos são iguais; hexágonos convexos irregulares podem ter ângulos diferentes com a mesma soma.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 376,
      j: 0,
      t: 'angulos',
      kind: 'justification',
      rubric: [
        'Calculei o caso de 90°.',
        'Usei o cosseno em 60°.',
        'Expliquei o que muda acima de 90°.',
      ],
      q: 'Dois lados de um triângulo medem 3 e 8. O terceiro lado muda com o ângulo entre eles. Compare 60°, 90° e um ângulo maior que 90°. Explique.',
      o: [],
      e: 'Com 90°: 9 + 64 = 73. Com 60°: 73 − 2 × 3 × 8 × 1/2 = 49, e o lado mede 7. Acima de 90°, o cosseno é negativo, e o quadrado passa de 73.',
      hint: 'Com 90° vale 3² + 8². E com outro ângulo?',
      variant: 1,
      limit: 4000,
      n: {
        r: 'O ângulo muda o lado',
        d: [
          'Com 90° vale 3² + 8². E com outro ângulo?',
          'O quadrado do terceiro lado é 3² + 8² − 2 × 3 × 8 × cosseno do ângulo. O cosseno de 60° é 1/2.',
        ],
        x: [
          'Lados 5 e 8, com 60° entre eles. Quanto mede o terceiro?',
          '25 + 64 − 40 = 49 → 7',
          'O último pedaço corrige a conta dos 90°.',
        ],
        p: [
          'figura',
          'Abra e feche o ângulo',
          {
            l: 'Ângulo',
            a: 30,
            z: 150,
            d: 15,
            i: 45,
            w: (x) => x + '°',
            v: (x) => {
              const g = (x * Math.PI) / 180,
                e = 21,
                X = 175 + 3 * e * Math.cos(g),
                Y = 160 - 3 * e * Math.sin(g)
              return (
                qForma(
                  '175,160 ' + (175 + 8 * e) + ',160 ' + X.toFixed(1) + ',' + Y.toFixed(1),
                  qCores[0],
                ) +
                qTexto(260, 180, '8') +
                qTexto((175 + X) / 2 - 12, (160 + Y) / 2, '3', 'end') +
                qPonto(175, 160, 5, qCores[2])
              )
            },
            n: (x) =>
              x < 90
                ? 'O ângulo é menor que 90°.'
                : x === 90
                  ? 'O ângulo é reto.'
                  : 'O ângulo é maior que 90°.',
          },
        ],
        itens: [
          {
            p: 'Com 90°, qual é o quadrado do terceiro lado?',
            r: 73,
            v: {
              11: 'Eleve ao quadrado antes de somar.',
              55: 'O terceiro lado é o maior. Some.',
              121: 'Some os quadrados, não eleve a soma.',
            },
            g: 'Com canto reto, some os quadrados dos dois lados.',
            n: 'Faça 9 + 64.',
            c: '9 + 64 = 73.',
          },
          {
            p: 'Com 60°, quanto mede o terceiro lado?',
            r: 7,
            v: {
              5: 'Confira o último pedaço: 2 × 3 × 8 × 1/2 = 24.',
              49: 'Esse é o quadrado do lado.',
            },
            g: 'Tire 2 × 3 × 8 × 1/2 de 73. Depois ache a raiz.',
            n: '73 − 24 = 49. Qual é a raiz?',
            c: 'A raiz de 49 é 7.',
          },
          {
            p: 'Com o ângulo maior que 90°, como fica o quadrado do terceiro lado?',
            o: ['maior que 73', 'igual a 73', 'menor que 73'],
            r: 'maior que 73',
            v: {
              'igual a 73': 'Isso é só com 90°.',
              'menor que 73': 'Isso é com ângulo menor que 90°.',
            },
            d: 'Abra o ângulo no desenho. O terceiro lado cresce ou diminui?',
            n: 'Quanto mais aberto o ângulo, mais longe ficam as pontas.',
            c: 'Abrir o ângulo afasta as pontas.',
          },
        ],
      },
    },
    {
      i: 402,
      j: 0,
      t: 'trigonometria',
      kind: 'justification',
      rubric: [
        'Pensei no ângulo entre os lados de 5 e de 7.',
        'Mostrei que a altura não passa de 5.',
        'Disse que a maior área acontece com 90°.',
      ],
      q: 'Dois lados de um triângulo medem 5 e 7. Qual é a maior área possível? Justifique e diga quando ocorre.',
      o: [],
      e: 'A=5·7·senθ/2≤35/2. O máximo é 17,5, quando o ângulo entre os lados é 90°.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 378,
      j: 0,
      t: 'coordenadas',
      kind: 'justification',
      rubric: [
        'Calculei o ponto do meio de AC.',
        'Comparei as distâncias até A, B e C.',
        'Expliquei a ligação com o ângulo reto, ou mostrei pelas contas.',
      ],
      q: 'Os pontos A=(0,0), B=(4,0), C=(4,3) formam um triângulo. Encontre o ponto médio de AC e explique por que ele equidista dos três vértices.',
      o: [],
      e: 'M=(2; 1,5), onde 1,5 é a coordenada vertical. MA=MC=2,5; MB também é raiz de 2²+1,5²=2,5. É o ponto médio da hipotenusa de um triângulo retângulo.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 384,
      j: 0,
      t: 'pitagoras',
      kind: 'justification',
      rubric: [
        'Disse que o maior lado é o 10.',
        'Conferi que 36 + 64 é igual a 100.',
        'Expliquei que essa igualdade garante o ângulo reto, sem olhar o desenho.',
      ],
      q: 'Um colega afirma que qualquer triângulo de lados 6, 8 e 10 é retângulo. Justifique a conclusão sem depender do desenho.',
      o: [],
      e: '6²+8²=36+64=100=10². Pela recíproca de Pitágoras, o triângulo é retângulo, com hipotenusa 10.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 403,
      j: 0,
      t: 'analitica3d',
      kind: 'justification',
      rubric: [
        'Olhei o z dos pontos da reta e o z do plano.',
        'Expliquei por que a reta não encontra z = 2.',
        'Expliquei por que a reta inteira fica no plano z = 0.',
      ],
      q: 'Uma reta é (x,y,z)=(1,0,0)+t(1,1,0). Ela encontra o plano z=2? Justifique e explique o que aconteceria com o plano z=0.',
      o: [],
      e: 'Não encontra z=2 porque todos os pontos da reta têm z=0. No plano z=0, a reta inteira está contida.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 377,
      j: 0,
      t: 'circulo',
      kind: 'justification',
      rubric: [
        'Usei a conta do comprimento e a da área.',
        'Disse quantas vezes o raio aparece em cada conta.',
        'Expliquei por que um dobra e a outra fica quatro vezes maior.',
      ],
      q: 'O raio de um círculo dobra. Compare o comprimento da circunferência e a área e explique por que os fatores são diferentes.',
      o: [],
      e: 'Comprimento dobra: 2π·2r=2(2πr). Área quadruplica: π(2r)²=4πr².',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 383,
      j: 0,
      t: 'espacial',
      kind: 'justification',
      rubric: [
        'Disse que a água forma um cone parecido.',
        'Usei as três medidas.',
        'Dividi por 8.',
      ],
      q: 'Um copo em forma de cone tem 200 mL e está cheio só até a metade da altura. Quantos mL há nele? Explique por que não é metade.',
      o: [],
      e: 'A água é um cone com metade da altura e metade da largura. O volume é 200 × 1/2 × 1/2 × 1/2 = 200 ÷ 8 = 25 mL.',
      hint: 'A água também forma um cone, menor. Compare as três medidas.',
      variant: 1,
      limit: 4000,
      n: {
        r: 'O copo de cone',
        d: [
          'A água também forma um cone, menor. Compare as três medidas.',
          'Na metade da altura, a largura também é metade. O volume cai 2 × 2 × 2 vezes.',
        ],
        x: [
          'Um cone de 270 mL está cheio até 1/3 da altura. Quanto há?',
          '270 ÷ 27 = 10 mL',
          'O volume muda com o cubo da escala.',
        ],
        p: [
          'figura',
          'Mude a altura da água',
          {
            l: 'Altura da água',
            w: (x) => x + '%',
            a: 0,
            z: 100,
            d: 25,
            i: 100,
            v: (x) => {
              const f = x / 100
              return (
                qForma('130,20 270,20 200,175', qCores[4]) +
                (x
                  ? qForma(
                      (200 - 70 * f).toFixed(1) +
                        ',' +
                        (175 - 155 * f).toFixed(1) +
                        ' ' +
                        (200 + 70 * f).toFixed(1) +
                        ',' +
                        (175 - 155 * f).toFixed(1) +
                        ' 200,175',
                      qCores[0],
                    )
                  : '')
              )
            },
            n: 'A água tem a mesma forma do copo, só que menor.',
          },
        ],
        itens: [
          {
            p: 'Na metade da altura, o raio da água é quantas vezes menor que o do copo?',
            r: 2,
            v: {
              1: 'O copo fica mais estreito embaixo.',
              4: 'Isso é a área da superfície da água.',
              8: 'Esse é o volume.',
            },
            g: 'As laterais do cone são retas. Olhe a largura na metade da altura.',
            n: 'A altura cai pela metade. E a largura?',
            c: 'Altura e raio caem juntos, 2 vezes.',
          },
          {
            p: 'O volume da água é quantas vezes menor que o do copo?',
            r: 8,
            v: {
              2: 'A largura e a profundidade também mudam.',
              4: 'Falta uma das três medidas.',
              6: 'As três reduções se multiplicam.',
            },
            g: 'São três medidas, e cada uma é 2 vezes menor.',
            n: 'Faça 2 × 2 × 2.',
            c: '2 × 2 × 2 = 8.',
          },
          {
            p: 'Quantos mL há no copo?',
            r: 25,
            v: { 50: 'Divida por 8, não por 4.', 100: 'Metade da altura não é metade do volume.' },
            g: 'Divida o volume do copo pelo número de vezes.',
            n: 'Faça 200 ÷ 8.',
            c: '200 ÷ 8 = 25 mL.',
          },
        ],
      },
    },
    {
      i: 325,
      j: 0,
      t: 'transformacoes',
      kind: 'justification',
      rubric: [
        'Disse para que lado girei e qual espelho usei.',
        'Acompanhei a mesma marca nas duas ordens.',
        'Mostrei que os dois resultados são diferentes.',
      ],
      q: 'Girar uma peça e depois refleti-la no mesmo espelho sempre dá o mesmo resultado que refletir primeiro e depois girar? Mostre um contraexemplo com uma marca assimétrica.',
      o: [],
      e: 'Não. Use uma seta para a direita, giro horário de 90° e espelho vertical. Girar e refletir deixa seta para baixo; refletir e girar deixa seta para cima.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 326,
      j: 0,
      t: 'cubos',
      kind: 'justification',
      rubric: [
        'Descrevi duas montagens sem cubos suspensos.',
        'Conferi a vista de frente e a de lado nas duas.',
        'Expliquei que uma vista não conta todos os cubos.',
      ],
      q: 'Uma vista de frente mostra alturas 2 e 2; uma vista de lado também mostra 2 e 2. O alvo é uma base 2×2, sem cubos suspensos. As vistas obrigam a existência de oito cubos? Dê duas montagens e justifique.',
      o: [],
      e: 'Não. Quatro colunas de altura 2 usam oito cubos. Duas colunas de altura 2 em cantos diagonais e as outras vazias usam quatro e produzem as mesmas alturas máximas em cada vista.',
      hint: 'Diferencie cubos, faces e vistas; confira o que pode ficar escondido.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 193,
      j: 0,
      t: 'oficina-pecas',
      kind: 'numeric',
      q: 'As seis peças têm 6, 2, 2, 1, 4 e 3 cubinhos. Quantos cubinhos são ao todo?',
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
        'Descrevi duas construções diferentes.',
        'Conferi que a vista de frente é a mesma.',
        'Disse qual outra informação mostra a diferença.',
      ],
      q: 'Duas construções diferentes podem ter a mesma vista de frente? Mostre um exemplo e diga qual outra informação ajudaria a distingui-las.',
      o: [],
      e: 'Sim. Uma fileira de dois cubos e duas fileiras idênticas colocadas uma atrás da outra têm a mesma vista frontal de altura um. Uma vista superior ou lateral pode revelar a profundidade.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
  ],
  roundGroups = [
    ['Números sem repetição', [0], [1, 2], [3]],
    ['Transferências e saldo', [4, 5], [6, 7], [8]],
    ['Trocas e lotes', [9], [10], [11]],
    ['Divisão e resto', [12], [13, 14], [15]],
    ['Pontos e intervalos', [16], [17, 18], [19, 20, 21]],
    ['Unidades e cortes', [22, 23], [24, 25], [26, 27, 28]],
    ['Bases de cálculo', [29, 30], [31, 32], [33]],
    ['Área e contorno', [34, 35], [36, 37], [38]],
    ['Média e mediana', [39], [40, 41], [42]],
    ['Grupos e interseções', [43], [44, 45], [46]],
    ['Códigos e escolhas', [47, 48], [49, 50], [51]],
    ['Garantias e restrições', [52, 53], [54, 55, 56], [57, 58, 59]],
    ['Eventos e evidências', [60], [61], [62]],
    ['Rotas com desvio', [63], [64], [65]],
    ['Ciclos e padrões', [66, 67], [68, 69], [70, 71]],
    ['Equações e sistemas', [72, 73], [74, 75], [76]],
    ['Raízes e sinais', [77, 78], [79, 80], [81]],
    ['Mínimos e funções', [82, 83], [84, 85], [86]],
    ['Fatores e raízes', [87], [88, 89], [90]],
    ['Provas e limites', [91], [92], [93]],
    ['Escala e área', [94], [95], [96]],
    ['Ângulos e limites', [97], [98], [99]],
    ['Distâncias e planos', [100], [101], [102]],
    ['Formas e projeções', [103, 104], [105], [106]],
    ['Oficina 3D', [107], [108], [109]],
  ],
  pieces = [
    {
      id: 'p1',
      nome: 'Peça 1',
      cor: '#0b6b74',
      celulas: [
        [0, 0, 1],
        [1, 0, 0],
        [1, 0, 1],
        [1, 1, 1],
        [2, 0, 1],
        [2, 1, 1],
      ],
    },
    {
      id: 'p2',
      nome: 'Peça 2',
      cor: '#1b5cf3',
      celulas: [
        [0, 0, 0],
        [0, 1, 0],
      ],
    },
    {
      id: 'p3',
      nome: 'Peça 3',
      cor: '#a34a00',
      celulas: [
        [0, 0, 0],
        [0, 1, 0],
      ],
    },
    { id: 'p4', nome: 'Peça 4', cor: '#7036a7', celulas: [[0, 0, 0]] },
    {
      id: 'p5',
      nome: 'Peça 5',
      cor: '#0b7a3e',
      celulas: [
        [0, 0, 1],
        [1, 0, 0],
        [1, 0, 1],
        [2, 0, 1],
      ],
    },
    {
      id: 'p6',
      nome: 'Peça 6',
      cor: '#a3271f',
      celulas: [
        [0, 0, 0],
        [1, 0, 0],
        [2, 0, 0],
      ],
    },
  ],
  bridges = [
    [
      'Uma fechadura aceita senhas de três dígitos, inclusive com zero no início. Usando 0, 4 e 9 uma vez cada, quantas senhas há?',
      '6 senhas',
      '4 senhas',
      'Há três escolhas na primeira posição, duas na segunda e uma na última.',
    ],
    [
      'Dois estoques têm 38 e 22 caixas. Quantas devem passar do maior para o menor para igualá-los?',
      '8 caixas',
      '16 caixas',
      'Cada transferência reduz a distância em duas caixas. A metade da diferença basta.',
    ],
    [
      'Há 251 encomendas e cada viagem leva até 12. Qual é o mínimo de viagens para entregar todas?',
      '21',
      '20',
      'Vinte viagens levam 240 encomendas. As 11 restantes cabem em mais uma.',
    ],
    [
      'Um relatório registra 7 pacotes de 8 itens mais 10 itens soltos. Depois de completar todos os pacotes possíveis, quantos sobram soltos?',
      '2',
      '10',
      'Dos dez soltos, oito formam outro pacote e restam dois.',
    ],
    [
      'Um sensor registra a temperatura de 15 em 15 minutos, das 8h às 9h, incluindo as duas pontas. Quantos registros faz?',
      '5',
      '4',
      'Uma hora tem quatro intervalos de 15 minutos e há um registro inicial.',
    ],
    [
      'Para dividir cabos de 42 m e 70 m em trechos iguais, sem sobra, qual é o maior comprimento possível?',
      '14 m',
      '7 m',
      'Um divisor comum divide também 70 − 42 e 42 − 28. O resultado 14 divide ambos.',
    ],
    [
      'Um orçamento de R$ 800 aumenta 25% e depois cai 25%. Qual é o valor final?',
      'R$ 750',
      'R$ 800',
      'A alta produz R$ 1.000. A redução usa essa nova base e retira R$ 250.',
    ],
    [
      'Uma horta retangular de 24 m² terá lados inteiros em metros. Qual o menor comprimento de cerca para fechá-la?',
      '20 m',
      '22 m',
      'Os pares 1 e 24, 2 e 12, 3 e 8, 4 e 6 dão perímetros 50, 28, 22 e 20 m.',
    ],
    [
      'Os tempos de espera foram 8, 9, 10, 11 e 12 minutos. Se o último passar a 52, qual medida muda mais?',
      'A média',
      'A mediana',
      'A soma aumenta 40 e a média sobe 8. O valor central continua 10.',
    ],
    [
      'De 40 pessoas, 22 usam ônibus, 18 usam trem e 7 usam ambos. Quantas não usam nenhum desses meios?',
      '7',
      '0',
      'A união tem 22 + 18 − 7 pessoas. O restante do grupo tem sete.',
    ],
    [
      'Seis pessoas podem compor uma dupla de trabalho sem cargos distintos. Quantas duplas diferentes há?',
      '15',
      '30',
      'As 30 listas ordenadas contam duas vezes cada dupla.',
    ],
    [
      'Ao distribuir 17 chamados entre quatro equipes, alguma necessariamente recebe pelo menos cinco?',
      'Sim',
      'Não',
      'Com no máximo quatro por equipe cabem apenas 16 chamados.',
    ],
    [
      'Em duas moedas justas independentes, A é obter cara na primeira e B é obter cara na segunda. Os eventos podem ocorrer juntos e ser independentes?',
      'Sim',
      'Não',
      'Duas caras têm chance 1/4, igual ao produto 1/2 × 1/2.',
    ],
    [
      'Para chegar a (2,2) desde (0,0), só é permitido subir ou ir à direita uma unidade por vez. Quantas rotas evitam (1,1)?',
      '2',
      '4',
      'Há seis rotas. Duas maneiras de chegar ao centro e duas de sair dele formam quatro rotas pelo centro.',
    ],
    [
      'Um plantão repete a ordem A, B, C, D. Se hoje é a vez de B, quem assume daqui a 30 dias?',
      'D',
      'C',
      'Vinte e oito dias completam sete ciclos. Dois avanços levam de B a D.',
    ],
    [
      'Um terreno quadrado tem área de 81 m². Quantos comprimentos de lado são possíveis?',
      'Um',
      'Dois',
      'A equação admite 9 e −9, mas só 9 é uma medida positiva.',
    ],
    [
      'Uma leitura de posição é x = −12 m. Quanto vale √(x²)?',
      '12 m',
      '−12 m',
      'O quadrado é 144 e sua raiz principal é não negativa.',
    ],
    [
      'Uma perda é modelada por (t − 8)² + 12 para t real. Em que valor de t ela é mínima?',
      '8',
      '12',
      'O quadrado é não negativo e zera em 8. A perda mínima é 12.',
    ],
    [
      'Um painel retangular tem área de 40 m². A largura e a altura somam 13 m. Quais são essas duas medidas?',
      '5 m e 8 m',
      '4 m e 10 m',
      'O par 5 e 8 satisfaz ao mesmo tempo a soma 13 e o produto 40.',
    ],
    [
      'Uma rotina soma os primeiros n inteiros positivos. Conferir a fórmula para os primeiros 100 valores prova que vale para todo n positivo?',
      'Não',
      'Sim',
      'Falta um argumento geral, como provar o início e a passagem de cada n para n + 1.',
    ],
    [
      'Uma planta é ampliada com fator 3 em todas as direções. Quanto passa a medir no papel uma região que ocupava 8 cm²?',
      '72 cm²',
      '24 cm²',
      'Cada dimensão triplica. A área fica nove vezes maior.',
    ],
    [
      'Duas hastes de 4 m e 9 m formam dois lados de um triângulo. Qual a maior área possível?',
      '18 m²',
      '36 m²',
      'Com base 9 a altura máxima é 4 e a área é metade do produto.',
    ],
    [
      'Uma trajetória segue (2 + t, 4 − t, 3). Quantos pontos dela estão no plano z = 3?',
      'Todos',
      'Um só',
      'A terceira coordenada é 3 para todo valor real de t.',
    ],
    [
      'Duas caixas retangulares têm a mesma largura e a mesma altura, mas profundidades diferentes. Só pela vista frontal, dá para saber qual tem maior volume?',
      'Não',
      'Sim',
      'A projeção frontal omite a profundidade e as duas silhuetas coincidem.',
    ],
    [
      'Um conjunto de 24 cubos unitários em peças rígidas deve preencher um bloco 4 × 3 × 2. O volume total, sozinho, garante o encaixe?',
      'Não',
      'Sim',
      'Uma barra rígida de cinco cubos já ultrapassaria qualquer dimensão do bloco em um encaixe na malha.',
    ],
  ],
  prompts = [
    'Confira se 049 e 094 são senhas válidas e distintas.',
    'Acompanhe a saída e a entrada da mesma caixa.',
    'Confira a capacidade total das viagens escolhidas.',
    'Compare o resto com a capacidade de um pacote.',
    'Marque a primeira leitura antes de avançar o relógio.',
    'Investigue os divisores das diferenças sucessivas.',
    'Anote o valor que serve de base para cada taxa.',
    'Liste todos os pares de fatores de 24.',
    'Ordene as duas listas e compare também suas somas.',
    'Distribua cada pessoa em uma só região.',
    'Teste se Helena com Júlio e Júlio com Helena são a mesma equipe.',
    'Tente distribuir os chamados evitando que alguém receba o quinto.',
    'Liste as quatro sequências e compare a interseção com o produto das chances.',
    'Separe as rotas que atravessam o centro das demais.',
    'Retire os ciclos completos e parta do plantão atual.',
    'Compare o domínio da equação com as medidas admissíveis.',
    'Calcule o quadrado antes de extrair a raiz principal.',
    'Separe o valor de entrada do resultado da função.',
    'Teste as duas condições em cada par.',
    'Pense no que liga um caso já confirmado ao próximo.',
    'Organize quadrados em linhas e colunas.',
    'Observe a altura perpendicular à base em cada configuração.',
    'Identifique a coordenada que permanece constante.',
    'Pense no que a vista superior acrescentaria.',
    'Imagine uma peça rígida comprida demais para o alvo.',
  ],
  explainFinal = prompts,
  distractors = [
    [
      'O zero perde o valor e deve ser descartado.',
      'Escolher o primeiro dígito determina os outros dois em ordem única.',
    ],
    [
      'A diferença cai uma unidade a cada transferência.',
      'Basta retirar do maior tudo que excede o menor.',
    ],
    [
      'Uma viagem incompleta deve ser descartada do cálculo.',
      'O resto da divisão indica quantas viagens extras fazer.',
    ],
    [
      'Dez é menor que o total do pedido, então é um resto válido.',
      'Formar mais um pacote reduz o resto em apenas um.',
    ],
    [
      'A primeira leitura acontece depois do primeiro intervalo.',
      'Cada registro exige um intervalo anterior dentro do período.',
    ],
    [
      'Sete é primo e por isso é o maior divisor comum.',
      'A diferença entre os comprimentos é sempre o maior corte possível.',
    ],
    [
      'As taxas iguais se anulam em qualquer ordem.',
      'As duas parcelas são calculadas sobre os R$ 800 iniciais.',
    ],
    [
      'Basta encontrar um retângulo de 3 por 8 para provar o mínimo.',
      'O perímetro é a soma de duas medidas consecutivas dos lados.',
    ],
    [
      'A mediana precisa acompanhar o maior valor.',
      'A média depende apenas da posição central dos tempos.',
    ],
    [
      'Os dois totais somam 40 e cobrem necessariamente o grupo.',
      'É preciso retirar os sete de cada total e ignorá-los na união.',
    ],
    [
      'Trocar os nomes de lugar cria uma nova dupla.',
      'A segunda escolha ainda tem seis possibilidades.',
    ],
    [
      'Só há garantia se todas receberem a mesma quantidade.',
      'É necessário preencher cinco vagas em todas as equipes antes de garantir uma com cinco.',
    ],
    [
      'Independência impede que os eventos ocorram juntos.',
      'Basta terem chances iguais para serem independentes.',
    ],
    [
      'As quatro rotas pelo centro também evitam o centro.',
      'Somar todas as rotas e as que passam pelo centro elimina a repetição.',
    ],
    [
      'O dia de hoje conta como o primeiro avanço.',
      'O resto dois indica o segundo nome mesmo quando o início é B.',
    ],
    [
      'Os dois sinais representam comprimentos distintos e possíveis.',
      'Ao elevar um número negativo ao quadrado, o resultado é negativo.',
    ],
    [
      'Raiz e quadrado sempre se cancelam preservando o sinal.',
      'A raiz principal de 144 tem dois valores.',
    ],
    [
      'A constante 12 é a entrada que minimiza a expressão.',
      'A menor perda ocorre quando t é zero em toda função quadrática.',
    ],
    ['Todo par de fatores da área satisfaz a soma.', 'A soma 13 indica que o produto deve ser 26.'],
    [
      'Após cem casos a regra já cobre todo número inteiro.',
      'A fórmula ser verdadeira no primeiro caso garante todos os demais.',
    ],
    [
      'Uma área recebe o mesmo fator dos comprimentos.',
      'Somar os dois fatores lineares fornece o fator da área.',
    ],
    [
      'A maior área triangular é base vezes altura.',
      'O maior ângulo possível sempre produz a maior área.',
    ],
    [
      'Uma reta sempre atravessa um plano uma única vez.',
      'O valor de t precisa ser 3 para que z seja 3.',
    ],
    [
      'A frente mostra todas as três dimensões.',
      'Volumes distintos sempre produzem silhuetas frontais distintas.',
    ],
    [
      'Todo conjunto com o volume certo pode ser reordenado cubo por cubo.',
      'Girar uma peça sempre permite reduzir seu comprimento.',
    ],
  ],
  games = roundGroups.map((r, i) => [...r, bridges[i][0]]),
  reasons = bridges.map((r, i) => [r[3], ...distractors[i]])
const get = (id) => document.getElementById(id),
  range = (n) => Array.from({ length: n }, (_, j) => j),
  islands = [
    'Operações e tempo',
    'Medidas e dados',
    'Escolhas e padrões',
    'Álgebra e provas',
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
  const done = passed(k) && book.draft[k]
  enter(k, replay && !fresh.has(k))
  if (done) {
    win = true
    review = false
    draw()
    repeatQ()
  }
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
  if (review) focusReviewA()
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
    const won = n.backup.win
    delete n.backup
    enter(id)
    if (won) {
      win = true
      review = false
      draw()
    }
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
  get('board').dataset.lesson = D.n?.p ? '' : D.t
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
        : 'Compare com a sua explicação'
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
        : D.kind === 'pieces'
          ? // Com seis peças, Girar e Encaixar sumiam embaixo das camadas. Aqui ficam à vista.
            pieceButtons()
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
  panelToolsA()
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
  const active = document.activeElement,
    board = get(get('answer').contains(active) ? 'answer' : 'board'),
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
  // Depois de Encaixar há menos botões: o foco fica no último, em vez de sumir.
  const agora = Array.from(board.querySelectorAll('button'))
  if (idx >= 0) (agora[idx] ?? agora.at(-1))?.focus({ preventScroll: true })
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
  if (ready)
    return msg(
      D.kind === 'pieces' && S.ar?.some(Boolean) && !canFinish(S.ar) ? fitAdviceA() : ready,
    )
  if (openQ()) {
    const item = !review && itemAtual()
    if (item) return conferirItem(item)
    if (!String(ans).trim()) {
      get('written')?.focus()
      get('answer').scrollIntoView({ block: 'nearest' })
      return msg('Escreva sua ideia ou escolha “Expliquei em voz alta”.')
    }
    if (review && !S.reviewed?.length) {
      get('answer').querySelector('.self input')?.focus()
      return msg('Marque o que sua explicação já inclui ou volte para completar sua ideia.')
    }
    if (!review) {
      S.firstTry ??= String(ans)
      review = true
      save()
      repeatQ()
      draw()
      focusReviewA()
      return
    }
    detail = S.labFeedback = fallbackA() + D.e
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
  if (D.kind === 'pieces') S.preview = false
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
