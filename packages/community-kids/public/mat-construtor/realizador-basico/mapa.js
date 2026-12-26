// Matemática · Realizador · Básico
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
  return D.open || D.kind === 'justification'
}
const data = [
    {
      i: 110,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Uma loja vendeu 5 centenas, 6 dezenas e 2 unidades de parafusos. Quantos parafusos ela vendeu?',
      o: [],
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
    },
    {
      i: 110,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Um estoque tem 7 centenas e 4 unidades de parafusos. Não há dezenas soltas. Quantos parafusos são?',
      o: [],
      hint: '7 centenas valem 700. Que algarismo mostra que não há dezenas?',
      n: {
        r: 'Número de parafusos',
        d: [
          '7 centenas valem 700. Que algarismo mostra que não há dezenas?',
          'Escreva 7 nas centenas e 0 nas dezenas. Falta a casa das unidades.',
        ],
        x: [
          'No depósito há 9 caixas de 100 e 2 peças soltas. Quantas peças são?',
          '9 × 100 + 0 × 10 + 2 = 902',
          'O zero guarda o lugar das dezenas. Sem ele, o 9 passaria a valer 90.',
        ],
        v: [7, 0, 4],
      },
    },
    {
      i: 110,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Um depósito guarda 352 parafusos em pacotes de 10. Quantos pacotes ficam cheios?',
      o: [],
      hint: 'Uma centena dá quantos pacotes de 10? Faça a conta para as 3 centenas.',
      n: {
        r: 'Pacotes cheios',
        d: [
          'Uma centena dá quantos pacotes de 10? Faça a conta para as 3 centenas.',
          '3 centenas dão 30 pacotes. Junte os pacotes das 5 dezenas.',
        ],
        x: [
          'São 284 folhas em blocos de 10. Quantos blocos ficam cheios?',
          '284 = 28 × 10 + 4',
          'Dá para fazer 28 blocos. Sobram 4 folhas, que não completam outro.',
        ],
        p: [
          'teste',
          'Teste um número de pacotes',
          {
            l: 'Pacotes',
            a: 0,
            z: 40,
            i: 20,
            g: 10,
            u: 1,
            f: (x) => x + ' × 10 = ' + x * 10,
            n: (x) =>
              x * 10 > 352
                ? 'Passou de 352 parafusos.'
                : 'Sobram ' + (352 - x * 10) + ' parafusos fora dos pacotes.',
          },
        ],
      },
    },
    {
      i: 110,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'No número 3.582, quanto vale o algarismo 5?',
      o: [],
      hint: 'As casas, da direita para a esquerda, são unidades, dezenas e centenas. Em qual está o 5?',
      n: {
        r: 'Valor do algarismo 5',
        d: [
          'As casas, da direita para a esquerda, são unidades, dezenas e centenas. Em qual está o 5?',
          'O 5 está nas centenas. Cada centena vale 100.',
        ],
        x: [
          'No número 6.417, quanto vale o algarismo 6?',
          '6 × 1.000 = 6.000',
          'O 6 está na casa dos milhares. Cada milhar vale 1.000.',
        ],
        p: [
          'tabela',
          'Cada algarismo tem uma casa',
          {
            s: 1,
            i: 4,
            c: ['Algarismo', 'Casa', 'Quanto vale'],
            l: [
              ['3', 'milhares', '3.000'],
              ['5', 'centenas', '?'],
              ['8', 'dezenas', '80'],
              ['2', 'unidades', '2'],
            ],
          },
        ],
      },
    },
    {
      i: 173,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: 'Qual é o maior número de três algarismos que se forma com 0, 5 e 6, sem repetir?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 173,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: 'Qual é o menor número de três algarismos que se forma com 0, 6 e 7, sem repetir? O zero não pode vir na frente.',
      o: [],
      hint: 'O zero não pode abrir o número. Entre 6 e 7, qual é o menor para a centena?',
      n: {
        r: 'Menor número',
        d: [
          'O zero não pode abrir o número. Entre 6 e 7, qual é o menor para a centena?',
          'Ponha 6 na centena. Agora escolha o menor para a dezena: 0 ou 7?',
        ],
        x: [
          'Qual é o menor número de três algarismos com 0, 3 e 8, sem repetir?',
          '308 < 380 < 803 < 830',
          'O 3 abre o número, porque o zero não pode. O zero vai logo depois, na dezena.',
        ],
        v: [0, 6, 7],
        f: (v) => ({ used: [...String(v)].map((x) => [0, 6, 7].indexOf(+x)) }),
      },
    },
    {
      i: 173,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: 'Com 2, 3 e 5, sem repetir, qual é o maior número par de três algarismos?',
      o: [],
      hint: 'Um número par termina em algarismo par. Qual dos três pode ficar nas unidades?',
      n: {
        r: 'Maior número par',
        d: [
          'Um número par termina em algarismo par. Qual dos três pode ficar nas unidades?',
          'O 2 fica nas unidades. Ponha o maior dos outros na centena.',
        ],
        x: [
          'Com 1, 4 e 9, sem repetir, qual é o maior número par de três algarismos?',
          '914 e 194 são pares → 914',
          'Só o 4 é par, então ele fica no fim. O 9 vai na centena para o número ser o maior.',
        ],
        v: [2, 3, 5],
        f: (v) => ({ used: [...String(v)].map((x) => [2, 3, 5].indexOf(+x)) }),
      },
    },
    {
      i: 173,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: 'Uma cidade tem 2,3 milhões de moradores. Quantos milhares de moradores são?',
      o: [],
      hint: '1 milhão tem 1.000 milhares. Quantos milhares têm 2 milhões?',
      n: {
        r: 'Milhares de moradores',
        d: [
          '1 milhão tem 1.000 milhares. Quantos milhares têm 2 milhões?',
          '2 milhões têm 2.000 milhares. Junte os milhares de 0,3 milhão.',
        ],
        x: [
          'Uma empresa vendeu 1,7 milhão de peças. Quantos milhares são?',
          '1,7 × 1.000 = 1.700',
          '1 milhão são 1.000 milhares. 0,7 milhão são mais 700.',
        ],
        p: [
          'tabela',
          'De milhões para milhares',
          {
            i: 1,
            c: ['Milhões', 'Conta', 'Milhares'],
            l: [
              ['1', '1 × 1.000', '1.000'],
              ['2', '2 × 1.000', '2.000'],
              ['0,3', '0,3 × 1.000', '300'],
              ['2,3', '2.000 + 300', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 118,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Há 15 pessoas em fila. Uma está em terceiro lugar da esquerda. Quantas estão antes dela?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 118,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Há 16 pessoas em fila. Uma está em sexto lugar da esquerda. Quantas estão antes dela?',
      o: [],
      hint: 'Os lugares são primeiro, segundo, terceiro… A pessoa ocupa o sexto.',
      n: {
        r: 'Pessoas antes',
        d: [
          'Os lugares são primeiro, segundo, terceiro… A pessoa ocupa o sexto.',
          'Antes dela vão do primeiro até o quinto lugar. Quantas pessoas são?',
        ],
        x: [
          'Numa fila de 20 senhas, a sua é a oitava. Quantas vêm antes?',
          '8 − 1 = 7',
          'A oitava posição conta a sua senha. Tire essa uma.',
        ],
        v: [16],
      },
    },
    {
      i: 118,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Há 12 pessoas em fila. Uma está em nono lugar da esquerda. Quantas estão depois dela?',
      o: [],
      hint: 'A pessoa ocupa o lugar 9. Os lugares seguintes são 10, 11…',
      n: {
        r: 'Pessoas depois',
        d: [
          'A pessoa ocupa o lugar 9. Os lugares seguintes são 10, 11…',
          'Conte do lugar 10 até o último, que é o 12.',
        ],
        x: [
          'Há 15 carros em fila. O seu é o 11º. Quantos estão depois?',
          '15 − 11 = 4',
          'Os 11 primeiros já incluem o seu. Os que sobram vêm depois.',
        ],
        p: [
          'figura',
          'Escolha um lugar na fila',
          {
            l: 'Lugar',
            a: 1,
            z: 12,
            i: 1,
            r: 9,
            v: (x) =>
              range(12)
                .map(
                  (k) =>
                    qPonto(
                      24 + 32 * k,
                      95,
                      12,
                      k + 1 === x ? qCores[2] : k + 1 < x ? qCores[4] : qCores[0],
                    ) + qTexto(24 + 32 * k, 130, k + 1),
                )
                .join('') + qTexto(24, 60, 'Esquerda', 'start'),
            n: (x) => 'Lugar ' + x + ': antes em cinza, depois em azul.',
          },
        ],
      },
    },
    {
      i: 118,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Uma pessoa é a quarta da esquerda e a sétima da direita, na mesma fila. Quantas pessoas há na fila?',
      o: [],
      hint: 'Antes dela há 3 pessoas. Quantas há depois, se ela é a sétima da direita?',
      n: {
        r: 'Pessoas na fila',
        d: [
          'Antes dela há 3 pessoas. Quantas há depois, se ela é a sétima da direita?',
          'São 3 antes e 6 depois. Falta contar a própria pessoa.',
        ],
        x: [
          'Um livro é o quinto da esquerda e o terceiro da direita na estante. Quantos livros há?',
          '4 + 1 + 2 = 7',
          'São 4 antes, o próprio livro e 2 depois. Se somar 5 + 3, ele entra duas vezes.',
        ],
        p: [
          'figura',
          'Mude o tamanho da fila',
          {
            l: 'Pessoas',
            a: 7,
            z: 13,
            i: 7,
            u: 1,
            v: (x) =>
              range(x)
                .map((k) =>
                  qPonto(
                    200 + (k - (x - 1) / 2) * 29,
                    95,
                    11,
                    k === 3 && k === x - 7
                      ? qCores[1]
                      : k === 3
                        ? qCores[2]
                        : k === x - 7
                          ? qCores[3]
                          : qCores[4],
                  ),
                )
                .join('') +
              qTexto(200 + (3 - (x - 1) / 2) * 29, 66, '4ª') +
              qTexto(200 + (x - 7 - (x - 1) / 2) * 29, 132, '7ª'),
            n: (x) =>
              x - 7 === 3
                ? 'As duas marcas caem na mesma pessoa.'
                : 'As duas marcas caem em pessoas diferentes.',
          },
        ],
      },
    },
    {
      i: 114,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: '5+□=11. Qual é o número escondido?',
      o: [],
      hint: 'Mostre o que os dois lados representam e preserve a equivalência.',
    },
    {
      i: 114,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: '? + 28 = 75. Qual é o número escondido?',
      o: [],
      hint: 'Quanto falta para sair do 28 e chegar ao 75?',
      n: {
        r: 'Número escondido',
        d: [
          'Quanto falta para sair do 28 e chegar ao 75?',
          'De 28 até 30 faltam 2. De 30 até 75, quanto falta?',
        ],
        x: [
          '? + 19 = 64. Qual é o número escondido?',
          '64 − 19 = 45',
          'Tire 19 do total. Confira somando: 45 + 19 = 64.',
        ],
        p: [
          'teste',
          'Teste um número no lugar da ?',
          {
            l: 'Número',
            a: 0,
            z: 80,
            i: 20,
            g: 10,
            u: 1,
            f: (x) => x + ' + 28 = ' + (x + 28),
            n: (x) =>
              x + 28 === 75
                ? 'Chegou a 75.'
                : x + 28 < 75
                  ? 'Ainda está abaixo de 75.'
                  : 'Passou de 75.',
          },
        ],
      },
    },
    {
      i: 114,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: '? − 14 = 23. Qual é o número escondido?',
      o: [],
      hint: 'Saíram 14 e sobraram 23. O número de antes era maior ou menor que 23?',
      n: {
        r: 'Número escondido',
        d: [
          'Saíram 14 e sobraram 23. O número de antes era maior ou menor que 23?',
          'Devolva os 14 que saíram ao 23.',
        ],
        x: [
          '? − 25 = 40. Qual é o número escondido?',
          '40 + 25 = 65',
          'Para desfazer uma retirada, some de volta o que saiu.',
        ],
        p: [
          'teste',
          'Teste um número no lugar da ?',
          {
            l: 'Número',
            a: 14,
            z: 60,
            i: 20,
            g: 10,
            u: 1,
            f: (x) => x + ' − 14 = ' + (x - 14),
            n: (x) =>
              x - 14 === 23
                ? 'Sobraram 23.'
                : x - 14 < 23
                  ? 'Sobrou menos que 23.'
                  : 'Sobrou mais que 23.',
          },
        ],
      },
    },
    {
      i: 114,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: '3 × ? + 4 = 19. Qual é o número escondido?',
      o: [],
      hint: 'Tire primeiro o 4 que foi somado: 19 − 4.',
      n: {
        r: 'Número escondido',
        d: [
          'Tire primeiro o 4 que foi somado: 19 − 4.',
          'Sobrou 3 × ? = 15. Que número, vezes 3, dá 15?',
        ],
        x: [
          '2 × ? + 7 = 25. Qual é o número escondido?',
          '25 − 7 = 18 → 18 ÷ 2 = 9',
          'Desfaça na ordem contrária: primeiro tire o que foi somado, depois divida.',
        ],
        p: [
          'teste',
          'Teste um número no lugar da ?',
          {
            l: 'Número',
            a: 0,
            z: 10,
            i: 1,
            u: 1,
            f: (x) => '3 × ' + x + ' + 4 = ' + (3 * x + 4),
            n: (x) =>
              3 * x + 4 === 19
                ? 'Chegou a 19.'
                : 3 * x + 4 < 19
                  ? 'Ainda está abaixo de 19.'
                  : 'Passou de 19.',
          },
        ],
      },
    },
    {
      i: 177,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Calcule 1257+2368. Comece pelas unidades.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 177,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Uma conta tem R$ 3.000. Saem R$ 1.475. Quantos reais ficam?',
      o: [],
      hint: 'Quanto falta para sair de 1.475 e chegar a 1.500?',
      n: {
        r: 'Reais que ficam',
        d: [
          'Quanto falta para sair de 1.475 e chegar a 1.500?',
          'Faltam 25 até 1.500. De 1.500 até 3.000, quanto falta?',
        ],
        x: [
          'Um carro custa R$ 5.000 e você já tem R$ 2.360. Quantos reais faltam?',
          '2.360 → 2.400 → 5.000: 40 + 2.600 = 2.640',
          'Ir subindo até o total evita as trocas com zeros.',
        ],
        p: [
          'tabela',
          'Suba de 1.475 até 3.000',
          {
            i: 1,
            c: ['De', 'Até', 'Quanto subiu'],
            l: [
              ['1.475', '1.500', '25'],
              ['1.500', '2.000', '500'],
              ['2.000', '3.000', '1.000'],
              ['1.475', '3.000', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 177,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Uma compra deu R$ 18,70. Você paga com R$ 20,00. Quantos reais recebe de troco?',
      o: [],
      hint: 'Quantos centavos faltam para R$ 18,70 virar R$ 19,00?',
      n: {
        r: 'Troco em reais',
        d: [
          'Quantos centavos faltam para R$ 18,70 virar R$ 19,00?',
          'Faltam 30 centavos até R$ 19,00. E de R$ 19,00 até R$ 20,00?',
        ],
        x: [
          'Uma compra deu R$ 32,40. Você paga com R$ 50,00. Quanto é o troco?',
          '32,40 → 33,00 → 50,00: 0,60 + 17,00 = 17,60',
          'Complete os centavos primeiro. Depois suba de real em real.',
        ],
        p: [
          'tabela',
          'Suba do preço até o que você pagou',
          {
            i: 1,
            c: ['De', 'Até', 'Quanto subiu'],
            l: [
              ['18,70', '19,00', '0,30'],
              ['19,00', '20,00', '1,00'],
              ['18,70', '20,00', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 177,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Você compra 3 pacotes de R$ 4,35 cada. Quantos reais dá a compra?',
      o: [],
      hint: 'Estime antes: 3 pacotes de R$ 4 dão R$ 12, e ainda faltam os centavos. Quanto é 3 × 35 centavos?',
      n: {
        r: 'Total em reais',
        d: [
          'Estime antes: 3 pacotes de R$ 4 dão R$ 12, e ainda faltam os centavos. Quanto é 3 × 35 centavos?',
          'São 12 reais e 105 centavos. Quantos reais cabem em 105 centavos?',
        ],
        x: [
          '4 sucos custam R$ 2,40 cada. Quanto dá?',
          '4 × 2 = 8 e 4 × 0,40 = 1,60 → 9,60',
          'Multiplique os reais e os centavos em separado. 100 centavos viram 1 real.',
        ],
        p: [
          'tabela',
          'Reais e centavos em separado',
          {
            i: 1,
            c: ['Parte', 'Conta', 'Resultado'],
            l: [
              ['Reais', '3 × 4', '12 reais'],
              ['Centavos', '3 × 35', '105 centavos'],
              ['Tudo junto', '12 reais + 105 centavos', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 189,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'numeric',
      q: 'Uma compra de três itens deu R$ 20. Dois deles custaram R$ 8 e R$ 1. Quanto custou o terceiro?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 189,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'numeric',
      q: 'Seu saldo é de R$ 40. Cai uma conta de R$ 65. Qual é o saldo agora, em reais?',
      o: [],
      hint: 'Os R$ 40 pagam uma parte da conta. Quanto falta pagar dos R$ 65?',
      n: {
        r: 'Saldo em reais',
        d: [
          'Os R$ 40 pagam uma parte da conta. Quanto falta pagar dos R$ 65?',
          'Faltam R$ 25. Como a conta passou do saldo, ele fica negativo.',
        ],
        x: [
          'O saldo era R$ 30 e saiu um débito de R$ 50. Qual é o saldo?',
          '30 − 50 = −20',
          'Os 30 reais acabam no zero. Os outros 20 ficam como dívida: −20.',
        ],
        p: [
          'reta',
          'Ande para a esquerda a partir do 40',
          {
            a: -40,
            z: 40,
            e: 20,
            d: 5,
            i: 40,
            de: 40,
            u: 1,
            l: 'Saldo',
            n: (x) => 'Já saíram R$ ' + (40 - x) + ' de R$ 65.',
          },
        ],
      },
    },
    {
      i: 189,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'numeric',
      q: 'Seu saldo está em −25 reais. Você deposita R$ 60. Qual é o saldo agora, em reais?',
      o: [],
      hint: 'Primeiro o depósito cobre a dívida de R$ 25. Quanto sobra dos R$ 60?',
      n: {
        r: 'Saldo em reais',
        d: [
          'Primeiro o depósito cobre a dívida de R$ 25. Quanto sobra dos R$ 60?',
          'Faça 60 − 25. O saldo fica acima de zero.',
        ],
        x: [
          'O saldo está em −12 reais e entram R$ 50. Qual é o saldo?',
          '50 − 12 = 38',
          '12 reais levam o saldo até o zero. O resto fica na conta.',
        ],
        p: [
          'reta',
          'Ande para a direita a partir do −25',
          {
            a: -40,
            z: 60,
            e: 20,
            d: 5,
            i: -25,
            de: -25,
            u: 1,
            l: 'Saldo',
            n: (x) => 'Já entraram R$ ' + (x + 25) + ' de R$ 60.',
          },
        ],
      },
    },
    {
      i: 189,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'numeric',
      q: 'À noite fazia −3 graus. À tarde fazia 9 graus. Quantos graus a temperatura subiu?',
      o: [],
      hint: 'Quantos graus vão de −3 até zero?',
      n: {
        r: 'Graus de aumento',
        d: [
          'Quantos graus vão de −3 até zero?',
          'São 3 graus até zero. Some os graus de zero até 9.',
        ],
        x: [
          'Uma câmara fria foi de −8 graus para 5 graus. Quanto subiu?',
          '8 + 5 = 13',
          'São 8 graus até o zero e mais 5 acima dele.',
        ],
        p: [
          'reta',
          'Suba de −3 até 9',
          {
            a: -6,
            z: 12,
            e: 3,
            d: 1,
            i: -3,
            de: -3,
            r: 9,
            l: 'Temperatura',
            n: (x) => 'Está em ' + qNum(x) + (Math.abs(x) === 1 ? ' grau.' : ' graus.'),
          },
        ],
      },
    },
    {
      i: 161,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Há 5 caixas com 6 peças em cada. Quantas peças há ao todo?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 161,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Um pedido tem 12 caixas com 8 peças em cada e mais 5 peças soltas. Quantas peças são?',
      o: [],
      hint: 'Conte primeiro as peças das caixas: 12 × 8. Pode fazer 10 × 8 e 2 × 8.',
      n: {
        r: 'Peças ao todo',
        d: [
          'Conte primeiro as peças das caixas: 12 × 8. Pode fazer 10 × 8 e 2 × 8.',
          'Nas caixas há 96 peças. Junte as soltas.',
        ],
        x: [
          'São 9 caixas de 7 lâmpadas e mais 4 soltas. Quantas lâmpadas há?',
          '9 × 7 = 63 → 63 + 4 = 67',
          'Multiplique o que se repete. O que está solto entra uma vez só.',
        ],
        p: [
          'tabela',
          'Uma parte de cada vez',
          {
            i: 1,
            c: ['Parte', 'Conta', 'Peças'],
            l: [
              ['10 caixas', '10 × 8', '80'],
              ['2 caixas', '2 × 8', '16'],
              ['Todas as caixas', '80 + 16', '96'],
              ['Com as soltas', '96 + 5', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 161,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'São 96 peças para guardar. Cada caixa leva 8. Quantas caixas são?',
      o: [],
      hint: 'Com 10 caixas você guarda 80 peças. Quantas faltam?',
      n: {
        r: 'Caixas',
        d: [
          'Com 10 caixas você guarda 80 peças. Quantas faltam?',
          'Faltam 16 peças. Quantas caixas de 8 elas enchem?',
        ],
        x: [
          'São 91 livros em caixas de 7. Quantas caixas são?',
          '10 × 7 = 70 → faltam 21 → 3 caixas → 13',
          'Comece por 10 caixas. Depois veja o que falta.',
        ],
        p: [
          'teste',
          'Teste um número de caixas',
          {
            l: 'Caixas',
            a: 1,
            z: 20,
            i: 5,
            u: 1,
            f: (x) => x + ' × 8 = ' + x * 8,
            n: (x) =>
              x * 8 === 96
                ? 'Todas as peças foram guardadas.'
                : x * 8 < 96
                  ? 'Ainda há ' + (96 - x * 8) + ' peças fora.'
                  : 'Sobra lugar vazio nas caixas.',
          },
        ],
      },
    },
    {
      i: 161,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Uma tela mostra 6 fileiras com 4 fotos em cada. Três lugares estão vazios. Quantas fotos aparecem?',
      o: [],
      hint: 'Conte todos os lugares da tela: 6 × 4.',
      n: {
        r: 'Fotos na tela',
        d: ['Conte todos os lugares da tela: 6 × 4.', 'São 24 lugares. Tire os 3 vazios.'],
        x: [
          'Um auditório tem 8 filas de 5 cadeiras. Quatro estão quebradas. Quantas servem?',
          '8 × 5 = 40 → 40 − 4 = 36',
          'Conte o retângulo inteiro. Depois tire o que falta.',
        ],
        p: [
          'figura',
          'Uma tela com 6 fileiras',
          {
            v: () =>
              range(24)
                .map((k) =>
                  qCaixa(
                    110 + 46 * (k % 4),
                    8 + 29 * Math.floor(k / 4),
                    40,
                    24,
                    k > 20 ? qCores[4] : qCores[0],
                    k > 20 ? 0.18 : 0.75,
                  ),
                )
                .join(''),
            n: 'As caixas claras são os lugares vazios.',
          },
        ],
      },
    },
    {
      i: 181,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Calcule 25×16. Separe o 16 em 10+6.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 181,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Um trabalho paga R$ 26 por hora. Quantos reais dão 160 horas?',
      o: [],
      hint: 'Separe 160 em 100 + 60. Quanto pagam 100 horas?',
      n: {
        r: 'Reais em 160 horas',
        d: [
          'Separe 160 em 100 + 60. Quanto pagam 100 horas?',
          '100 horas pagam 2.600. Agora faça 60 × 26 e junte.',
        ],
        x: [
          'Um serviço paga R$ 32 por hora. Quanto dão 120 horas?',
          '100 × 32 = 3.200 e 20 × 32 = 640 → 3.840',
          'Separe as horas em partes fáceis e some os resultados.',
        ],
        p: [
          'tabela',
          'Separe as horas',
          {
            i: 1,
            c: ['Horas', 'Conta', 'Reais'],
            l: [
              ['100', '100 × 26', '2.600'],
              ['60', '60 × 26', '1.560'],
              ['160', '2.600 + 1.560', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 181,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Um pacote de 500 g de café custa R$ 9. Pelo mesmo preço por grama, quantos reais custa 1 kg?',
      o: [],
      hint: '1 kg tem 1.000 g. Quantos pacotes de 500 g formam 1 kg?',
      n: {
        r: 'Preço de 1 kg',
        d: [
          '1 kg tem 1.000 g. Quantos pacotes de 500 g formam 1 kg?',
          'São 2 pacotes. Cada um custa R$ 9.',
        ],
        x: [
          '250 g de queijo custam R$ 12. Quanto custa 1 kg?',
          '1.000 ÷ 250 = 4 → 4 × 12 = 48',
          'Quatro porções de 250 g formam 1 kg. O preço também se repete 4 vezes.',
        ],
        p: [
          'partes',
          'Encha 1 kg com pacotes de 500 g',
          { n: 2, f: (k) => qNum(k * 500) + ' g: R$ ' + (k === 2 ? qResposta() : k * 9) },
        ],
      },
    },
    {
      i: 181,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: '35 × 35 = 1.225. Quanto dá 36 × 34?',
      o: [],
      hint: 'Compare com 35 × 35. Troque um 35 por 36: entram 35 a mais.',
      n: {
        r: 'Resultado de 36 × 34',
        d: [
          'Compare com 35 × 35. Troque um 35 por 36: entram 35 a mais.',
          'Agora 1.225 + 35 é 36 × 35. Para chegar a 36 × 34, tire um 36.',
        ],
        x: [
          '20 × 20 = 400. Quanto dá 21 × 19?',
          '400 + 20 − 21 = 399',
          'Um lado ganha 1 e o outro perde 1. O resultado fica sempre 1 abaixo do quadrado.',
        ],
        p: [
          'tabela',
          'Mude um lado de cada vez',
          {
            i: 1,
            c: ['Conta', 'O que mudou', 'Resultado'],
            l: [
              ['35 × 35', 'começo', '1.225'],
              ['36 × 35', 'entram 35', '1.260'],
              ['36 × 34', 'saem 36', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 185,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: '1106 peças vão para caixas de 7. Quantas caixas ficam cheias?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 185,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Um grupo de 130 pessoas vai de van. Cada van leva 15. Quantas vans são necessárias para levar todas?',
      o: [],
      hint: 'Com 8 vans vão 8 × 15 = 120 pessoas. Quantas ficam de fora?',
      n: {
        r: 'Vans',
        d: [
          'Com 8 vans vão 8 × 15 = 120 pessoas. Quantas ficam de fora?',
          'Sobram 10 pessoas. Elas precisam de mais uma van?',
        ],
        x: [
          'Há 50 alunos e cada mesa tem 6 lugares. Quantas mesas são necessárias?',
          '8 × 6 = 48 → sobram 2 → 9 mesas',
          'Quem sobra também precisa de lugar. Por isso entra mais uma mesa.',
        ],
        p: [
          'teste',
          'Teste um número de vans',
          {
            l: 'Vans',
            a: 1,
            z: 14,
            i: 5,
            u: 1,
            f: (x) => x + ' × 15 = ' + x * 15 + ' lugares',
            n: (x) =>
              x * 15 < 130
                ? 'Ficam ' + (130 - x * 15) + ' pessoas de fora.'
                : 'Todas vão. Sobram ' + (x * 15 - 130) + ' lugares.',
          },
        ],
      },
    },
    {
      i: 185,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Uma dívida de R$ 1.044 será paga em 12 parcelas iguais. De quantos reais é cada parcela?',
      o: [],
      hint: 'Teste 80 em cada parcela: 12 × 80 = 960. Quanto falta?',
      n: {
        r: 'Valor da parcela',
        d: [
          'Teste 80 em cada parcela: 12 × 80 = 960. Quanto falta?',
          'Faltam 84. Divida essa parte também por 12.',
        ],
        x: [
          'Um valor de R$ 1.350 será pago em 15 parcelas iguais. Quanto é cada uma?',
          '15 × 90 = 1.350',
          'Comece por um valor redondo. Depois ajuste com o que falta.',
        ],
        p: [
          'teste',
          'Teste um valor de parcela',
          {
            l: 'Parcela',
            a: 60,
            z: 110,
            i: 60,
            g: 10,
            u: 1,
            w: (x) => 'R$ ' + x,
            f: (x) => '12 × ' + x + ' = ' + qNum(12 * x),
            n: (x) =>
              12 * x < 1044
                ? 'Faltam R$ ' + (1044 - 12 * x) + '.'
                : 12 * x > 1044
                  ? 'Passou R$ ' + (12 * x - 1044) + '.'
                  : 'Paga a dívida certinho.',
          },
        ],
      },
    },
    {
      i: 185,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Um rolo tem 50 m de fio. Cada pedaço precisa de 1,5 m. Quantos pedaços inteiros saem?',
      o: [],
      hint: 'Dois pedaços gastam 3 m. Quantos grupos de 3 m cabem em 50 m?',
      n: {
        r: 'Pedaços inteiros',
        d: [
          'Dois pedaços gastam 3 m. Quantos grupos de 3 m cabem em 50 m?',
          'Cabem 16 grupos, e sobram 2 m. Ainda sai mais um pedaço?',
        ],
        x: [
          'Uma tábua de 20 m dá pedaços de 1,2 m. Quantos pedaços inteiros saem?',
          '16 × 1,2 = 19,2 → 16 pedaços',
          'O pedaço 17 passaria de 20 m. O que sobra não dá outro pedaço.',
        ],
        p: [
          'teste',
          'Teste um número de pedaços',
          {
            l: 'Pedaços',
            a: 0,
            z: 40,
            i: 10,
            g: 10,
            u: 1,
            f: (x) => x + ' × 1,5 = ' + qNum(x * 1.5) + ' m',
            n: (x) =>
              x * 1.5 > 50 ? 'Passou dos 50 m.' : 'Sobram ' + qNum(50 - x * 1.5) + ' m no rolo.',
          },
        ],
      },
    },
    {
      i: 21,
      j: 0,
      t: 'divisibilidade',
      kind: 'numeric',
      q: 'Dividindo 31 por 6, qual é o resto?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 21,
      j: 0,
      t: 'divisibilidade',
      kind: 'numeric',
      q: 'Dividindo 50 por 8, qual é o resto?',
      o: [],
      hint: 'Quantos grupos de 8 cabem em 50? Teste 6 × 8.',
      n: {
        r: 'Resto',
        d: [
          'Quantos grupos de 8 cabem em 50? Teste 6 × 8.',
          '6 grupos usam 48. Quanto sobra até 50?',
        ],
        x: [
          'Dividindo 45 por 7, qual é o resto?',
          '6 × 7 = 42 → 45 − 42 = 3',
          'O resto é o que fica fora dos grupos inteiros. Ele é sempre menor que 7.',
        ],
        v: [50, 8],
      },
    },
    {
      i: 21,
      j: 0,
      t: 'divisibilidade',
      kind: 'numeric',
      q: 'Agora são 21 horas. Que horas serão daqui a 50 horas?',
      o: [],
      hint: 'Cada dia tem 24 horas. Quantos dias inteiros cabem em 50 horas?',
      n: {
        r: 'Hora do dia',
        d: [
          'Cada dia tem 24 horas. Quantos dias inteiros cabem em 50 horas?',
          'Dois dias são 48 horas, e volta a ser 21 horas. Quantas horas ainda faltam?',
        ],
        x: [
          'Agora são 15 horas. Que horas serão daqui a 30 horas?',
          '30 = 24 + 6 → 15 + 6 = 21',
          'Um dia inteiro não muda o horário. Só as horas que sobram contam.',
        ],
        p: [
          'teste',
          'Avance o relógio',
          {
            l: 'Horas passadas',
            a: 0,
            z: 50,
            i: 0,
            g: 24,
            r: 50,
            f: (x) => (x === 50 && !S.fim ? 'Agora é com você' : ((21 + x) % 24) + ' horas'),
            n: (x) => 'Já passaram ' + x + ' de 50 horas.',
          },
        ],
      },
    },
    {
      i: 21,
      j: 0,
      t: 'divisibilidade',
      kind: 'numeric',
      q: 'Qual é o menor número maior que 50 que, dividido por 7, deixa resto 3?',
      o: [],
      hint: 'Que múltiplos de 7 ficam perto de 50? Escreva 42, 49, 56.',
      n: {
        r: 'Número procurado',
        d: [
          'Que múltiplos de 7 ficam perto de 50? Escreva 42, 49, 56.',
          'O 49 deixa resto zero. Quanto somar para o resto ser 3?',
        ],
        x: [
          'Qual é o menor número maior que 30 que, dividido por 5, deixa resto 2?',
          '30 + 2 = 32',
          '30 é múltiplo de 5. Some o resto que você quer.',
        ],
        p: [
          'teste',
          'Teste um número',
          {
            l: 'Número',
            a: 40,
            z: 65,
            i: 50,
            u: 1,
            f: (x) => x + ' = 7 × ' + Math.floor(x / 7) + ' + ' + (x % 7),
            n: (x) => (x <= 50 ? 'Precisa ser maior que 50.' : 'Resto ' + (x % 7) + '.'),
          },
        ],
      },
    },
    {
      i: 409,
      j: 0,
      t: 'paridade',
      kind: 'numeric',
      q: 'Que algarismo completa 4.57_ para o número se dividir por 2 e por 5 sem sobrar nada?',
      o: [],
      hint: 'Para dividir por 5 sem sobra, o número termina em 0 ou em 5.',
      n: {
        r: 'Algarismo',
        d: [
          'Para dividir por 5 sem sobra, o número termina em 0 ou em 5.',
          'Dos dois, 0 e 5, qual também deixa o número par?',
        ],
        x: [
          'Que algarismo completa 31_ para o número se dividir por 10 sem sobra?',
          '310 ÷ 10 = 31',
          'Quem se divide por 2 e por 5 também se divide por 10. Então termina em zero.',
        ],
        p: [
          'teste',
          'Teste um algarismo',
          {
            l: 'Algarismo',
            a: 0,
            z: 9,
            i: 7,
            u: 1,
            f: (x) => '4.57' + x,
            n: (x) =>
              'Dividido por 2, sobra ' + (x % 2) + '. Dividido por 5, sobra ' + (x % 5) + '.',
          },
        ],
      },
    },
    {
      i: 410,
      j: 0,
      t: 'paridade',
      kind: 'numeric',
      q: 'Que algarismo completa 52_ para o número se dividir por 9 sem sobrar nada?',
      o: [],
      hint: 'Um número se divide por 9 quando a soma dos algarismos dele também se divide.',
      n: {
        r: 'Algarismo',
        d: [
          'Um número se divide por 9 quando a soma dos algarismos dele também se divide.',
          '5 + 2 = 7. Quanto falta para a soma chegar a 9?',
        ],
        x: [
          'Que algarismo completa 64_ para o número se dividir por 9?',
          '6 + 4 + 8 = 18',
          '6 + 4 = 10. Falta 8 para chegar a 18, que se divide por 9.',
        ],
        p: [
          'teste',
          'Teste um algarismo',
          {
            l: 'Algarismo',
            a: 0,
            z: 9,
            i: 5,
            u: 1,
            f: (x) => '52' + x + ' → 5 + 2 + ' + x + ' = ' + (7 + x),
            n: (x) => 'Na divisão por 9, sobra ' + ((520 + x) % 9) + '.',
          },
        ],
      },
    },
    {
      i: 316,
      j: 0,
      t: 'relogio',
      kind: 'numeric',
      q: 'Um turno começa às 9h40 e a primeira tarefa dura 35 minutos. Quantos minutos depois das 10h ela termina?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 317,
      j: 0,
      t: 'relogio',
      kind: 'numeric',
      q: 'Um turno começa às 8h15 e dura 7 horas e 50 minutos. Quantos minutos depois das 16h ele termina?',
      o: [],
      hint: 'Some primeiro as horas: 8h15 mais 7 horas.',
      n: {
        r: 'Minutos depois das 16h',
        d: [
          'Some primeiro as horas: 8h15 mais 7 horas.',
          'Dá 15h15. Faltam 50 minutos. Quantos deles levam até as 16h?',
        ],
        x: [
          'Um turno começa às 7h40 e dura 6 horas e 35 minutos. A que horas termina?',
          '7h40 + 6 h = 13h40 → + 35 min = 14h15',
          'De 13h40 até 14h vão 20 minutos. Sobram 15 depois das 14h.',
        ],
        p: [
          'reta',
          'Ande 50 minutos a partir das 15h15',
          {
            a: 0,
            z: 60,
            e: 15,
            d: 5,
            i: 0,
            de: 0,
            r: 50,
            l: 'Minutos andados',
            w: (x) => x + ' min',
            m: [[45, '16h', 1]],
            n: (x) =>
              x < 45
                ? 'Faltam ' + (45 - x) + ' minutos para as 16h.'
                : x === 45
                  ? 'Chegou às 16h.'
                  : 'Passou das 16h.',
          },
        ],
      },
    },
    {
      i: 318,
      j: 0,
      t: 'relogio',
      kind: 'numeric',
      q: 'Um filme tem 140 minutos. Ele dura 2 horas e quantos minutos?',
      o: [],
      hint: 'Uma hora tem 60 minutos. Quantos minutos têm 2 horas?',
      n: {
        r: 'Minutos além das 2 horas',
        d: [
          'Uma hora tem 60 minutos. Quantos minutos têm 2 horas?',
          '2 horas são 120 minutos. Quanto falta até 140?',
        ],
        x: [
          'Uma viagem dura 200 minutos. São 3 horas e quantos minutos?',
          '3 × 60 = 180 → 200 − 180 = 20',
          'Tire as horas inteiras. O que sobra são os minutos.',
        ],
        p: [
          'tabela',
          'Horas em minutos',
          {
            i: 1,
            c: ['Tempo', 'Conta', 'Minutos'],
            l: [
              ['1 hora', '1 × 60', '60'],
              ['2 horas', '2 × 60', '120'],
              ['O que passa de 2 horas', '140 − 120', '?'],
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
      q: 'Um trabalho leva 2,5 horas. Quantos minutos são?',
      o: [],
      hint: '2,5 horas são 2 horas e meia. Quantos minutos têm 2 horas?',
      n: {
        r: 'Minutos',
        d: [
          '2,5 horas são 2 horas e meia. Quantos minutos têm 2 horas?',
          '2 horas são 120 minutos. Junte os minutos de meia hora.',
        ],
        x: [
          'Uma aula dura 1,5 hora. Quantos minutos são?',
          '60 + 30 = 90',
          'Vírgula 5 é metade. Metade de 60 minutos são 30.',
        ],
        p: [
          'partes',
          'Cada parte vale meia hora',
          { n: 5, f: (k) => (k === 5 ? qResposta() : k * 30) + ' minutos' },
        ],
      },
    },
    {
      i: 169,
      j: 0,
      t: 'calendario',
      kind: 'choice',
      q: 'Hoje é segunda-feira. Uma conta vence daqui a 37 dias. Em que dia da semana ela vence?',
      o: ['segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sábado'],
      hint: 'A cada 7 dias volta a ser segunda-feira. Quantas semanas inteiras cabem em 37 dias?',
    },
    {
      i: 169,
      j: 0,
      t: 'calendario',
      kind: 'choice',
      q: 'Hoje é quinta-feira. Uma conta vence daqui a 45 dias. Em que dia da semana ela vence?',
      o: ['quinta-feira', 'sábado', 'domingo', 'segunda-feira', 'quarta-feira'],
      hint: 'A cada 7 dias volta a ser quinta-feira. Quantas semanas inteiras cabem em 45 dias?',
      n: {
        r: 'Dia do vencimento',
        d: [
          'A cada 7 dias volta a ser quinta-feira. Quantas semanas inteiras cabem em 45 dias?',
          'Cabem 6 semanas, que são 42 dias. Conte os dias que faltam a partir de quinta.',
        ],
        x: [
          'Hoje é sábado. Uma conta vence daqui a 25 dias. Em que dia da semana ela vence?',
          '25 = 3 semanas e 4 dias → quarta-feira',
          'Três semanas voltam para sábado. Depois conte: domingo, segunda, terça e quarta.',
        ],
        p: [
          'teste',
          'Quantas semanas inteiras cabem?',
          {
            l: 'Semanas',
            a: 0,
            z: 7,
            i: 0,
            r: 6,
            f: (x) => x + ' × 7 = ' + 7 * x + ' dias',
            n: (x) =>
              7 * x > 45
                ? 'Passou de 45 dias.'
                : 'Volta a ser quinta-feira. Ainda faltam ' + (45 - 7 * x) + ' dias.',
          },
        ],
      },
    },
    {
      i: 169,
      j: 0,
      t: 'calendario',
      kind: 'choice',
      q: 'Hoje é dia 18 de junho. Uma conta vence daqui a 20 dias. Junho tem 30 dias. Em que dia de julho ela vence?',
      o: ['dia 7', 'dia 8', 'dia 12', 'dia 20', 'dia 38'],
      hint: 'Quantos dias vão do dia 18 até o dia 30 de junho?',
      n: {
        r: 'Dia do vencimento',
        d: [
          'Quantos dias vão do dia 18 até o dia 30 de junho?',
          'São 12 dias em junho. Quantos dos 20 sobram para julho?',
        ],
        x: [
          'Hoje é 25 de setembro, que tem 30 dias. Uma conta vence daqui a 14 dias. Em que dia de outubro?',
          '30 − 25 = 5 → 14 − 5 = 9 → dia 9',
          'Use primeiro os dias que faltam no mês. O que sobra conta no mês seguinte.',
        ],
        p: [
          'reta',
          'Ande 20 dias a partir de 18 de junho',
          {
            a: 0,
            z: 20,
            e: 5,
            d: 1,
            i: 0,
            de: 0,
            r: 20,
            l: 'Dias andados',
            m: [[12, '30 de junho', 1]],
            n: (x) => (x <= 12 ? 'Está em ' + (18 + x) + ' de junho.' : 'Já é julho.'),
          },
        ],
      },
    },
    {
      i: 169,
      j: 0,
      t: 'calendario',
      kind: 'choice',
      q: 'Hoje é dia 22 de maio. Uma conta vence em 10 de junho. Maio tem 31 dias. Quantos dias faltam?',
      o: ['12 dias', '18 dias', '19 dias', '20 dias', '32 dias'],
      hint: 'Quantos dias vão do dia 22 até o dia 31 de maio?',
      n: {
        r: 'Dias que faltam',
        d: [
          'Quantos dias vão do dia 22 até o dia 31 de maio?',
          'São 9 dias em maio. Junte os 10 dias de junho.',
        ],
        x: [
          'Hoje é dia 20 de março, que tem 31 dias. Uma conta vence em 5 de abril. Quantos dias faltam?',
          '31 − 20 = 11 → 11 + 5 = 16',
          'Conte até o fim do mês. Depois some os dias do mês seguinte.',
        ],
        p: [
          'reta',
          'Ande a partir de 22 de maio',
          {
            a: 0,
            z: 24,
            e: 4,
            d: 1,
            i: 0,
            de: 0,
            fim: (a) => parseInt(a),
            l: 'Dias andados',
            m: [[9, '31 de maio', 1]],
            n: (x) => 'Está em ' + (22 + x <= 31 ? 22 + x + ' de maio.' : x - 9 + ' de junho.'),
          },
        ],
      },
    },
    {
      i: 126,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: 'A sequência começa em 5 e aumenta sempre de 3 em 3. Qual é o quarto termo?',
      o: [],
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
    },
    {
      i: 126,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: 'O primeiro ônibus passa às 6h05. Depois passa um a cada 25 minutos. Quantos minutos depois das 7h passa o quarto ônibus?',
      o: [],
      hint: 'Do primeiro ao quarto ônibus há 3 intervalos de 25 minutos.',
      n: {
        r: 'Minutos depois das 7h',
        d: [
          'Do primeiro ao quarto ônibus há 3 intervalos de 25 minutos.',
          'São 75 minutos depois das 6h05. Quanto isso passa das 7h?',
        ],
        x: [
          'Um trem passa às 8h10 e depois a cada 20 minutos. A que horas passa o quarto?',
          '8h10 → 8h30 → 8h50 → 9h10',
          'São três saltos de 20 minutos, um a menos que o número do trem.',
        ],
        p: [
          'tabela',
          'Horário de cada ônibus',
          {
            i: 1,
            c: ['Ônibus', 'Conta', 'Horário'],
            l: [
              ['1º', 'começo', '6h05'],
              ['2º', '6h05 + 25 min', '6h30'],
              ['3º', '6h30 + 25 min', '6h55'],
              ['4º', '6h55 + 25 min', '7h e ?'],
            ],
          },
        ],
      },
    },
    {
      i: 126,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: 'Um semáforo fica 40 segundos no vermelho, 35 no verde e 5 no amarelo. Quantas voltas completas ele dá em 10 minutos?',
      o: [],
      hint: 'Some os tempos das três cores para achar uma volta.',
      n: {
        r: 'Voltas completas',
        d: [
          'Some os tempos das três cores para achar uma volta.',
          'Uma volta leva 80 segundos. Em 10 minutos há 600. Quantas voltas inteiras cabem?',
        ],
        x: [
          'Um letreiro mostra 3 avisos de 15 segundos cada. Quantas voltas completas ele dá em 5 minutos?',
          '3 × 15 = 45 → 300 ÷ 45 → 6 voltas e sobram 30 s',
          'Ache o tempo de uma volta. Depois veja quantas cabem no tempo todo.',
        ],
        p: [
          'teste',
          'Teste um número de voltas',
          {
            l: 'Voltas',
            a: 0,
            z: 12,
            i: 1,
            u: 1,
            f: (x) => x + ' × 80 = ' + x * 80 + ' segundos',
            n: (x) =>
              x * 80 > 600 ? 'Passou dos 600 segundos.' : 'Restam ' + (600 - x * 80) + ' segundos.',
          },
        ],
      },
    },
    {
      i: 126,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: 'Um remédio é tomado de 8 em 8 horas, durante 5 dias. Quantas doses são ao todo?',
      o: [],
      hint: 'Um dia tem 24 horas. Quantas doses cabem em um dia?',
      n: {
        r: 'Doses',
        d: [
          'Um dia tem 24 horas. Quantas doses cabem em um dia?',
          'São 3 doses por dia. Agora conte os 5 dias.',
        ],
        x: [
          'Um remédio é tomado de 6 em 6 horas por 7 dias. Quantas doses são?',
          '24 ÷ 6 = 4 → 4 × 7 = 28',
          'Ache as doses de um dia. Depois repita pelos dias do tratamento.',
        ],
        p: [
          'tabela',
          'Doses por dia',
          {
            i: 1,
            c: ['Dias', 'Conta', 'Doses'],
            l: [
              ['1', '24 ÷ 8', '3'],
              ['2', '2 × 3', '6'],
              ['5', '5 × 3', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 320,
      j: 0,
      t: 'regua',
      kind: 'numeric',
      q: 'Uma fita começa na marca 5 e termina na marca 11 de uma régua em centímetros. Quanto mede?',
      o: [],
      hint: 'Use a mesma unidade e observe a diferença entre início e fim.',
    },
    {
      i: 321,
      j: 0,
      t: 'regua',
      kind: 'numeric',
      q: 'Uma fita começa na marca 2,5 e termina na marca 9 de uma régua em centímetros. Quanto mede?',
      o: [],
      hint: 'De 2,5 até 3 falta meio centímetro. E de 3 até 9?',
      n: {
        r: 'Medida da fita',
        d: [
          'De 2,5 até 3 falta meio centímetro. E de 3 até 9?',
          'São 6 centímetros de 3 até 9. Junte o meio centímetro.',
        ],
        x: [
          'Um traço vai da marca 1,5 até a marca 8 da régua. Quanto mede?',
          '8 − 1,5 = 6,5',
          'Complete até o número inteiro e depois conte os centímetros.',
        ],
        p: [
          'reta',
          'Ande de 2,5 até 9',
          {
            a: 0,
            z: 10,
            e: 1,
            d: 0.5,
            i: 2.5,
            de: 2.5,
            r: 9,
            l: 'Marca',
            n: (x) => (x === 9 ? 'Chegou ao fim da fita.' : 'A fita vai até a marca 9.'),
          },
        ],
      },
    },
    {
      i: 322,
      j: 0,
      t: 'regua',
      kind: 'numeric',
      q: 'Numa planta, cada quadradinho vale 50 cm. Uma parede ocupa 7 quadradinhos. Quantos metros ela mede?',
      o: [],
      hint: 'Dois quadradinhos formam 1 metro. Quantos metros dão 6 quadradinhos?',
      n: {
        r: 'Metros',
        d: [
          'Dois quadradinhos formam 1 metro. Quantos metros dão 6 quadradinhos?',
          '6 quadradinhos são 3 metros. Falta mais um quadradinho.',
        ],
        x: [
          'Cada quadradinho vale 20 cm. Um balcão ocupa 9 quadradinhos. Quantos metros são?',
          '9 × 20 = 180 cm = 1,8 m',
          'Ache a medida em centímetros. Depois conte quantos grupos de 100 há.',
        ],
        p: [
          'partes',
          'Cada parte é um quadradinho de 50 cm',
          { n: 7, f: (k) => (k === 7 ? qResposta() + ' m' : k * 50 + ' cm') },
        ],
      },
    },
    {
      i: 323,
      j: 0,
      t: 'regua',
      kind: 'numeric',
      q: 'Um corredor de 6 m recebe vasos a cada 1,5 m, com um vaso em cada ponta. Quantos vasos são?',
      o: [],
      hint: 'Quantos espaços de 1,5 m cabem em 6 m?',
      n: {
        r: 'Vasos',
        d: [
          'Quantos espaços de 1,5 m cabem em 6 m?',
          'São 4 espaços. Desenhe os vasos nas pontas e entre os espaços.',
        ],
        x: [
          'Uma cerca de 10 m tem estacas a cada 2 m, com uma em cada ponta. Quantas estacas são?',
          '10 ÷ 2 = 5 espaços → 6 estacas',
          'Cada espaço fica entre duas estacas. Por isso há uma estaca a mais que os espaços.',
        ],
        p: [
          'figura',
          'Coloque os vasos no corredor',
          {
            l: 'Vasos',
            a: 1,
            z: 7,
            i: 1,
            u: 1,
            v: (x) =>
              line(30, 110, 370, 110, qCores[4], 4) +
              qTexto(30, 140, '0') +
              qTexto(370, 140, '6 m') +
              range(x)
                .map((k) => qPonto(30 + 85 * k, 96, 11, qCores[1]))
                .join(''),
            n: (x) =>
              x === 1
                ? 'Um vaso, no começo.'
                : 'O último vaso está a ' + qNum((x - 1) * 1.5) + ' m do começo.',
          },
        ],
      },
    },
    {
      i: 165,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: '5 metros correspondem a quantos centímetros?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 165,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: 'Uma jarra tem 1,6 litro de suco. Cada copo leva 200 mililitros. Quantos copos ela enche?',
      o: [],
      hint: '1 litro tem 1.000 mililitros. Quantos mililitros têm 1,6 litro?',
      n: {
        r: 'Copos cheios',
        d: [
          '1 litro tem 1.000 mililitros. Quantos mililitros têm 1,6 litro?',
          'São 1.600 mL. Quantas vezes 200 cabe em 1.600?',
        ],
        x: [
          'Um galão tem 2,4 litros. Cada garrafa leva 300 mL. Quantas garrafas ele enche?',
          '2.400 ÷ 300 = 8',
          'Passe tudo para mililitros antes de dividir.',
        ],
        p: [
          'teste',
          'Teste um número de copos',
          {
            l: 'Copos',
            a: 0,
            z: 12,
            i: 2,
            u: 1,
            f: (x) => x + ' × 200 = ' + qNum(x * 200) + ' mL',
            n: (x) =>
              x * 200 > 1600
                ? 'Passou do que há na jarra.'
                : 'Sobram ' + qNum(1600 - x * 200) + ' mL na jarra.',
          },
        ],
      },
    },
    {
      i: 165,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: 'Uma prateleira suporta 4 kg e já tem 2.950 g. Quantos gramas ainda cabem?',
      o: [],
      hint: '4 kg são quantos gramas? Cada quilo tem 1.000 g.',
      n: {
        r: 'Gramas que cabem',
        d: [
          '4 kg são quantos gramas? Cada quilo tem 1.000 g.',
          'São 4.000 g. Suba de 2.950 até 3.000 e depois até 4.000.',
        ],
        x: [
          'Uma mala pode levar 8 kg e já tem 6.300 g. Quantos gramas ainda cabem?',
          '8.000 − 6.300 = 1.700',
          'Ponha as duas medidas em gramas antes de tirar.',
        ],
        p: [
          'tabela',
          'Suba de 2.950 g até 4 kg',
          {
            i: 1,
            c: ['De', 'Até', 'Quanto cabe'],
            l: [
              ['2.950 g', '3.000 g', '50 g'],
              ['3.000 g', '4.000 g', '1.000 g'],
              ['2.950 g', '4.000 g', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 165,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: 'Um vídeo tem 600 megabytes. A internet baixa 20 megabytes por segundo. Quantos segundos leva para baixar?',
      o: [],
      hint: 'Em 1 segundo chegam 20 megabytes. Quantos chegam em 10 segundos?',
      n: {
        r: 'Segundos',
        d: [
          'Em 1 segundo chegam 20 megabytes. Quantos chegam em 10 segundos?',
          'Em 10 segundos chegam 200. Quantas vezes 200 cabe em 600?',
        ],
        x: [
          'Um arquivo tem 900 megabytes e baixa a 30 megabytes por segundo. Quanto tempo leva?',
          '900 ÷ 30 = 30 segundos',
          'A velocidade diz quanto chega em cada segundo. Conte quantos segundos são precisos.',
        ],
        p: [
          'teste',
          'Deixe o tempo passar',
          {
            l: 'Segundos',
            a: 0,
            z: 40,
            i: 0,
            d: 5,
            u: 1,
            f: (x) => x + ' × 20 = ' + x * 20 + ' megabytes',
            n: (x) =>
              x * 20 >= 600
                ? 'O vídeo inteiro chegou.'
                : 'Faltam ' + (600 - x * 20) + ' megabytes.',
          },
        ],
      },
    },
    {
      i: 134,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Qual é o maior número que divide 30 e 45 sem deixar resto? Ele é o máximo divisor comum (MDC).',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 134,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Cabos de 2,4 m e 3,6 m serão cortados em pedaços iguais, sem sobra. Qual é o maior pedaço possível, em centímetros?',
      o: [],
      hint: 'Passe para centímetros: 240 e 360. Que números dividem os dois sem sobra?',
      n: {
        r: 'Maior pedaço em cm',
        d: [
          'Passe para centímetros: 240 e 360. Que números dividem os dois sem sobra?',
          'O pedaço de 60 cm serve. Teste o dobro dele.',
        ],
        x: [
          'Fitas de 1,8 m e 2,7 m serão cortadas em pedaços iguais, sem sobra. Qual é o maior pedaço, em cm?',
          '180 = 2 × 90 e 270 = 3 × 90 → 90',
          '90 é o maior número que divide 180 e 270 ao mesmo tempo.',
        ],
        p: [
          'teste',
          'Teste um tamanho de pedaço',
          {
            l: 'Pedaço',
            a: 20,
            z: 240,
            d: 20,
            i: 40,
            u: 1,
            w: (x) => x + ' cm',
            f: (x) => 'Sobras: ' + (240 % x) + ' cm e ' + (360 % x) + ' cm',
            n: (x) =>
              240 % x || 360 % x
                ? 'Um dos cabos ainda tem sobra.'
                : 'Os dois cabos ficam sem sobra.',
          },
        ],
      },
    },
    {
      i: 134,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Um ônibus sai a cada 12 minutos e outro a cada 18. Os dois saíram juntos agora. Daqui a quantos minutos saem juntos de novo?',
      o: [],
      hint: 'Escreva as saídas de cada um. O primeiro sai aos 12, 24… O segundo sai aos 18…',
      n: {
        r: 'Minutos até o encontro',
        d: [
          'Escreva as saídas de cada um. O primeiro sai aos 12, 24… O segundo sai aos 18…',
          'Continue as duas listas. Procure o primeiro número que aparece nas duas.',
        ],
        x: [
          'Um sinal toca a cada 6 minutos e outro a cada 8. Tocaram juntos agora. Quando tocam juntos de novo?',
          '6, 12, 18, 24 e 8, 16, 24 → 24 minutos',
          'O primeiro número comum às duas listas é o mínimo múltiplo comum (MMC).',
        ],
        p: [
          'teste',
          'Avance no tempo',
          {
            l: 'Minutos',
            a: 0,
            z: 72,
            d: 6,
            i: 0,
            u: 1,
            f: (x) =>
              (x % 12 ? 'O primeiro não sai' : 'O primeiro sai') +
              '<br>' +
              (x % 18 ? 'O segundo não sai' : 'O segundo sai'),
            n: (x) => (x ? 'Já passaram ' + x + ' minutos.' : 'Os dois saíram juntos agora.'),
          },
        ],
      },
    },
    {
      i: 134,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Um piso de 4,8 m por 3 m recebe lajotas quadradas iguais, sem cortar nenhuma. Qual é o maior lado possível da lajota, em centímetros?',
      o: [],
      hint: 'O lado da lajota precisa dividir 480 e 300 sem sobra. Teste 30.',
      n: {
        r: 'Lado da lajota em cm',
        d: [
          'O lado da lajota precisa dividir 480 e 300 sem sobra. Teste 30.',
          'O 30 serve. Teste o dobro dele nos dois lados.',
        ],
        x: [
          'Um painel de 3,6 m por 2,4 m recebe placas quadradas iguais, sem cortes. Qual é o maior lado da placa?',
          '360 = 3 × 120 e 240 = 2 × 120 → 120 cm',
          'O maior lado é o maior número que divide as duas medidas.',
        ],
        p: [
          'teste',
          'Teste um lado de lajota',
          {
            l: 'Lado',
            a: 10,
            z: 150,
            d: 10,
            i: 20,
            u: 1,
            w: (x) => x + ' cm',
            f: (x) =>
              '480 ÷ ' + x + ' = ' + qNum(480 / x, 2) + '<br>300 ÷ ' + x + ' = ' + qNum(300 / x, 2),
            n: (x) =>
              480 % x || 300 % x
                ? 'Precisa cortar lajota.'
                : 'Cabe um número inteiro nos dois lados.',
          },
        ],
      },
    },
    {
      i: 122,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma conta de R$ 30 foi dividida igualmente entre seis pessoas. Quantos reais cada uma paga?',
      o: [],
      hint: 'Marque qual é o todo antes e depois de cada ação.',
    },
    {
      i: 122,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma conta deu R$ 36. Você paga dois terços dela. Quantos reais você paga?',
      o: [],
      hint: 'Divida a conta em 3 partes iguais: 36 ÷ 3.',
      n: {
        r: 'Reais que você paga',
        d: [
          'Divida a conta em 3 partes iguais: 36 ÷ 3.',
          'Cada terço vale 12. Você paga dois deles.',
        ],
        x: [
          'Uma dívida é de R$ 40 e você paga três quartos. Quanto paga?',
          '40 ÷ 4 = 10 → 3 × 10 = 30',
          'Ache uma parte primeiro. Depois conte quantas partes são suas.',
        ],
        p: [
          'partes',
          'Divida a conta em terços',
          {
            n: 3,
            r: 2,
            t: 36,
            w: (x) => 'R$ ' + x,
            f: (k) =>
              k === 2 ? '2 partes: R$ ' + qResposta() : k === 1 ? '1 parte: R$ 12' : k + ' partes',
          },
        ],
      },
    },
    {
      i: 122,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Meio litro de leite mais um quarto de litro dão que fração do litro?',
      o: [],
      hint: 'Corte o litro em 4 partes iguais. Meio litro ocupa quantas delas?',
      n: {
        r: 'Fração do litro',
        d: [
          'Corte o litro em 4 partes iguais. Meio litro ocupa quantas delas?',
          'Meio litro são 2 quartos. Junte mais 1 quarto.',
        ],
        x: [
          'Meia hora mais um terço de hora dão que fração da hora?',
          '3/6 + 2/6 = 5/6',
          'Corte a hora em 6 partes iguais. A metade usa 3 e o terço usa 2.',
        ],
        p: [
          'partes',
          'O litro em 4 partes iguais',
          {
            n: 4,
            fim: (a) => number(a) * 4,
            f: (k) =>
              k === 2
                ? '2 partes: meio litro'
                : k === 1
                  ? '1 parte: um quarto de litro'
                  : k === 4
                    ? '4 partes: o litro inteiro'
                    : k
                      ? '3 partes'
                      : 'Nenhuma parte',
          },
        ],
        fr: 1,
      },
    },
    {
      i: 122,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Você já fez três quintos de um trabalho. Que porcentagem ainda falta?',
      o: [],
      hint: 'O trabalho inteiro são 5 partes, ou 100%. Quanto vale cada parte?',
      n: {
        r: 'Porcentagem que falta',
        d: [
          'O trabalho inteiro são 5 partes, ou 100%. Quanto vale cada parte?',
          'Cada parte vale 20%. Quantas partes ainda faltam?',
        ],
        x: [
          'Um tanque está com três quartos de água. Que porcentagem falta para encher?',
          '1 − 3/4 = 1/4 = 25%',
          'O tanque cheio é 100%. Cada quarto vale 25%.',
        ],
        p: [
          'partes',
          'O trabalho em 5 partes iguais',
          {
            n: 5,
            i: 0,
            r: 3,
            f: (k) => k + ' de 5 partes: ' + (k === 2 ? 'duas vezes 20%' : k * 20 + '%'),
          },
        ],
      },
    },
    {
      i: 369,
      j: 0,
      t: 'porcentagem',
      kind: 'numeric',
      q: 'Uma compra de R$ 60 tem 15% de desconto. De quantos reais é o desconto?',
      o: [],
      hint: 'Ache 10% de 60 dividindo por 10.',
      n: {
        r: 'Reais de desconto',
        d: [
          'Ache 10% de 60 dividindo por 10.',
          '10% são R$ 6. Ache 5%, que é a metade disso, e junte.',
        ],
        x: [
          'Uma conta de R$ 80 tem 15% de desconto. De quanto é o desconto?',
          '10% são 8 e 5% são 4 → 12',
          '15% é 10% mais 5%. Os 5% são metade dos 10%.',
        ],
        p: [
          'tabela',
          'Monte os 15%',
          {
            i: 1,
            c: ['Parte', 'Conta', 'Reais'],
            l: [
              ['10%', '60 ÷ 10', '6'],
              ['5%', 'metade de 6', '3'],
              ['15%', '6 + 3', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 370,
      j: 0,
      t: 'porcentagem',
      kind: 'numeric',
      q: 'Um serviço de R$ 240 tem 30% de desconto. Quantos reais você paga?',
      o: [],
      hint: '10% de 240 são 24. Quanto são 30%?',
      n: {
        r: 'Reais a pagar',
        d: ['10% de 240 são 24. Quanto são 30%?', 'O desconto é de R$ 72. Tire do preço.'],
        x: [
          'Um curso de R$ 150 tem 40% de desconto. Quanto você paga?',
          '10% são 15 → 40% são 60 → 150 − 60 = 90',
          'Ache o desconto e tire do preço. Ou ache direto os 60% que ficam.',
        ],
        p: [
          'partes',
          'O preço em 10 partes de 10%',
          {
            n: 10,
            i: 3,
            r: 7,
            f: (k) =>
              k === 7
                ? '7 partes: R$ ' + qResposta()
                : k + (k === 1 ? ' parte' : ' partes') + ': R$ ' + k * 24,
          },
        ],
      },
    },
    {
      i: 371,
      j: 0,
      t: 'porcentagem',
      kind: 'numeric',
      q: 'À vista, um celular custa R$ 600. Parcelado, são 6 vezes de R$ 110. Quantos reais a mais custa parcelado?',
      o: [],
      hint: 'Ache o total das parcelas: 6 × 110.',
      n: {
        r: 'Reais a mais',
        d: [
          'Ache o total das parcelas: 6 × 110.',
          'O total parcelado é R$ 660. Compare com R$ 600.',
        ],
        x: [
          'Um fogão custa R$ 900 à vista ou 10 vezes de R$ 98. Quanto custa a mais parcelado?',
          '10 × 98 = 980 → 980 − 900 = 80',
          'O total das parcelas mostra o preço de verdade. A diferença é o que se paga pelo prazo.',
        ],
        p: [
          'tabela',
          'Compare os dois totais',
          {
            i: 1,
            c: ['Jeito', 'Conta', 'Total'],
            l: [
              ['Parcelado', '6 × 110', '660'],
              ['À vista', 'uma vez só', '600'],
              ['Diferença', '660 − 600', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 372,
      j: 0,
      t: 'porcentagem',
      kind: 'numeric',
      q: 'Com 20% de desconto, uma compra saiu por R$ 96. Quantos reais ela custava antes?',
      o: [],
      hint: 'Com 20% de desconto, você paga 80% do preço. R$ 96 são esses 80%.',
      n: {
        r: 'Preço antes do desconto',
        d: [
          'Com 20% de desconto, você paga 80% do preço. R$ 96 são esses 80%.',
          'Divida 96 por 8 para achar 10%. Depois ache os 100%.',
        ],
        x: [
          'Com 10% de desconto, um tênis saiu por R$ 180. Qual era o preço antes?',
          '90% são 180 → 10% são 20 → 100% são 200',
          'O que você pagou é uma parte do preço antigo. Ache 10% dele e monte os 100%.',
        ],
        p: [
          'teste',
          'Teste um preço antigo',
          {
            l: 'Preço',
            a: 90,
            z: 150,
            d: 5,
            i: 100,
            u: 1,
            w: (x) => 'R$ ' + x,
            f: (x) => x + ' − 20% = ' + qNum(x * 0.8),
            n: (x) =>
              x * 0.8 < 96
                ? 'Ficou abaixo de R$ 96.'
                : x * 0.8 > 96
                  ? 'Ficou acima de R$ 96.'
                  : 'Deu R$ 96.',
          },
        ],
      },
    },
    {
      i: 130,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Um piso usa 5 peças claras para cada 6 escuras. Com 10 claras, quantas escuras são?',
      o: [],
      hint: 'Mantenha as grandezas e a unidade identificadas ao comparar a razão.',
    },
    {
      i: 130,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Uma receita para 4 pessoas leva 300 g de arroz. Quantos gramas são para 10 pessoas?',
      o: [],
      hint: 'Quantos gramas vão para cada pessoa? Divida 300 por 4.',
      n: {
        r: 'Gramas de arroz',
        d: [
          'Quantos gramas vão para cada pessoa? Divida 300 por 4.',
          'São 75 g por pessoa. Faça para 10 pessoas.',
        ],
        x: [
          'Uma receita para 6 pessoas leva 480 g de massa. Quanto é para 9 pessoas?',
          '480 ÷ 6 = 80 → 9 × 80 = 720',
          'Ache a parte de uma pessoa. Depois multiplique pelo número de pessoas.',
        ],
        p: [
          'tabela',
          'Da receita para uma pessoa',
          {
            i: 1,
            c: ['Pessoas', 'Conta', 'Gramas'],
            l: [
              ['4', 'receita', '300'],
              ['1', '300 ÷ 4', '75'],
              ['10', '10 × 75', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 130,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Uma máquina faz 45 peças em 3 minutos. No mesmo ritmo, quantas faz em 8 minutos?',
      o: [],
      hint: 'Quantas peças ela faz em 1 minuto? Divida 45 por 3.',
      n: {
        r: 'Peças em 8 minutos',
        d: [
          'Quantas peças ela faz em 1 minuto? Divida 45 por 3.',
          'São 15 peças por minuto. Faça para 8 minutos.',
        ],
        x: [
          'Uma impressora faz 80 folhas em 4 minutos. Quantas faz em 7 minutos?',
          '80 ÷ 4 = 20 → 7 × 20 = 140',
          'Ache o que ela faz em um minuto. Depois multiplique pelos minutos.',
        ],
        p: [
          'grafico',
          'Peças feitas em cada minuto',
          {
            x: [0, 8, 1],
            y: [0, 150, 30],
            i: 3,
            d: 1,
            r: 8,
            lx: 'Minutos',
            f: [[(x) => 15 * x, 'peças']],
            n: 'O traço é reto porque o ritmo não muda.',
          },
        ],
      },
    },
    {
      i: 130,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: '3 pessoas limpam um galpão em 8 horas. No mesmo ritmo, quantas horas levam 4 pessoas?',
      o: [],
      hint: 'Uma pessoa sozinha levaria 3 × 8 horas. Quanto dá?',
      n: {
        r: 'Horas',
        d: [
          'Uma pessoa sozinha levaria 3 × 8 horas. Quanto dá?',
          'São 24 horas de trabalho. Divida entre 4 pessoas.',
        ],
        x: [
          '5 torneiras enchem um tanque em 6 horas. Quantas horas levam 10 torneiras iguais?',
          '5 × 6 = 30 → 30 ÷ 10 = 3',
          'O dobro de torneiras leva a metade do tempo. O total de trabalho não muda.',
        ],
        p: [
          'tabela',
          'O trabalho total não muda',
          {
            i: 1,
            c: ['Pessoas', 'Conta', 'Horas'],
            l: [
              ['1', '3 × 8', '24'],
              ['2', '24 ÷ 2', '12'],
              ['3', '24 ÷ 3', '8'],
              ['4', '24 ÷ 4', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 49,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Num mapa, 1 cm vale 5 km. Duas cidades estão a 7 cm uma da outra. Quantos quilômetros são?',
      o: [],
      hint: 'Cada centímetro do mapa vale 5 km. Quanto valem 2 cm?',
      n: {
        r: 'Distância em km',
        d: [
          'Cada centímetro do mapa vale 5 km. Quanto valem 2 cm?',
          '2 cm valem 10 km. Continue até 7 cm.',
        ],
        x: [
          'Num mapa, 1 cm vale 20 km. Uma estrada tem 4 cm. Quantos quilômetros são?',
          '4 × 20 = 80 km',
          'A escala diz quanto cada centímetro vale. Repita esse valor.',
        ],
        p: [
          'partes',
          'Cada parte é 1 cm do mapa',
          { n: 7, f: (k) => k + ' cm: ' + (k === 7 ? qResposta() : k * 5) + ' km' },
        ],
      },
    },
    {
      i: 49,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Uma foto de 10 cm por 15 cm é ampliada sem deformar. O lado menor passa a 24 cm. Quantos centímetros mede o maior?',
      o: [],
      hint: 'Por quanto o 10 foi multiplicado para chegar a 24?',
      n: {
        r: 'Lado maior em cm',
        d: [
          'Por quanto o 10 foi multiplicado para chegar a 24?',
          'O fator é 2,4. Multiplique o outro lado por ele.',
        ],
        x: [
          'Uma tela de 8 por 12 é ampliada. O lado menor passa a 20. Quanto mede o maior?',
          '20 ÷ 8 = 2,5 → 12 × 2,5 = 30',
          'Os dois lados crescem pelo mesmo fator.',
        ],
        p: [
          'teste',
          'Teste um fator de ampliação',
          {
            l: 'Fator',
            a: 1,
            z: 3,
            d: 0.2,
            i: 1,
            r: 2.4,
            f: (x) => '10 × ' + qNum(x) + ' = ' + qNum(10 * x, 1),
            n: (x) =>
              Math.abs(10 * x - 24) < 0.01
                ? 'O lado menor chegou a 24. Use o mesmo fator no outro.'
                : 10 * x < 24
                  ? 'Ainda não chegou a 24.'
                  : 'Passou de 24.',
          },
        ],
      },
    },
    {
      i: 49,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Uma planta usa a escala 1 para 50. Uma porta tem 80 cm de largura. Quantos centímetros ela mede na planta?',
      o: [],
      hint: '1 cm na planta vale 50 cm de verdade. A porta tem mais ou menos que isso?',
      n: {
        r: 'Medida na planta em cm',
        d: [
          '1 cm na planta vale 50 cm de verdade. A porta tem mais ou menos que isso?',
          'Divida 80 por 50.',
        ],
        x: [
          'Na escala 1 para 20, um armário tem 90 cm. Quanto mede na planta?',
          '90 ÷ 20 = 4,5 cm',
          'Na planta tudo fica 20 vezes menor. Por isso a medida é dividida.',
        ],
        p: [
          'teste',
          'Teste uma medida na planta',
          {
            l: 'Na planta',
            a: 0,
            z: 4,
            d: 0.2,
            i: 1,
            u: 1,
            w: (x) => qNum(x) + ' cm',
            f: (x) => qNum(x) + ' × 50 = ' + qNum(x * 50, 1) + ' cm',
            n: (x) =>
              Math.abs(x * 50 - 80) < 0.01
                ? 'É a largura da porta.'
                : x * 50 < 80
                  ? 'Menor que a porta.'
                  : 'Maior que a porta.',
          },
        ],
      },
    },
    {
      i: 49,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Uma árvore faz sombra de 6 m. Na mesma hora, uma placa de 2 m de altura faz sombra de 1,5 m. Quantos metros tem a árvore?',
      o: [],
      hint: 'Quantas vezes a sombra da árvore é maior que a da placa? Faça 6 ÷ 1,5.',
      n: {
        r: 'Altura da árvore em metros',
        d: [
          'Quantas vezes a sombra da árvore é maior que a da placa? Faça 6 ÷ 1,5.',
          'A sombra é 4 vezes maior. A altura também é.',
        ],
        x: [
          'Um prédio faz sombra de 20 m. Uma estaca de 1 m faz sombra de 2 m. Que altura tem o prédio?',
          '20 ÷ 2 = 10 → 10 × 1 = 10 m',
          'O Sol bate igual nos dois. A altura e a sombra crescem pelo mesmo fator.',
        ],
        p: [
          'figura',
          'Dois triângulos com a mesma forma',
          {
            v: () =>
              qForma('40,150 80,150 80,97', qCores[1]) +
              qForma('190,150 350,150 350,10', qCores[0]) +
              qTexto(60, 173, '1,5 m') +
              qTexto(270, 173, '6 m') +
              qTexto(88, 128, '2 m', 'start') +
              qTexto(358, 85, qResposta(), 'start'),
            p: ['A sombra cresceu: 6 ÷ 1,5 = 4 vezes.', 'A altura cresce igual: 4 × 2 m.'],
          },
        ],
      },
    },
    {
      i: 377,
      j: 0,
      t: 'perimetro',
      kind: 'numeric',
      q: 'Um retângulo tem lados 5 cm e 6 cm. Qual é o perímetro?',
      o: [],
      hint: 'Acompanhe somente o contorno externo; observe bordas compartilhadas.',
    },
    {
      i: 378,
      j: 0,
      t: 'perimetro',
      kind: 'numeric',
      q: 'Uma sala de 5 m por 6 m recebe rodapé em toda a volta, menos numa porta de 1 m. Quantos metros de rodapé são?',
      o: [],
      hint: 'Some os quatro lados: 5 + 6 + 5 + 6.',
      n: {
        r: 'Metros de rodapé',
        d: ['Some os quatro lados: 5 + 6 + 5 + 6.', 'O contorno tem 22 m. Tire o vão da porta.'],
        x: [
          'Um quarto de 3 m por 4 m tem uma porta de 1 m. Quantos metros de rodapé são?',
          '3 + 4 + 3 + 4 = 14 → 14 − 1 = 13',
          'O rodapé segue o contorno e para na porta.',
        ],
        p: [
          'figura',
          'A sala vista de cima',
          {
            v: () =>
              qForma('110,25 290,25 290,155 110,155') +
              line(180, 155, 215, 155, '#ffffff', 7) +
              qTexto(200, 18, '6 m') +
              qTexto(100, 95, '5 m', 'end') +
              qTexto(198, 180, 'porta de 1 m'),
            p: ['Contorno: 5 + 6 + 5 + 6 = 22 m.', 'Sem a porta: 22 − 1.'],
          },
        ],
      },
    },
    {
      i: 379,
      j: 0,
      t: 'perimetro',
      kind: 'numeric',
      q: 'Um terreno retangular tem 22 m de contorno. A largura é de 5 m. Quantos metros tem o comprimento?',
      o: [],
      hint: 'As duas larguras usam 5 + 5 = 10 m do contorno. Quanto sobra?',
      n: {
        r: 'Comprimento em metros',
        d: [
          'As duas larguras usam 5 + 5 = 10 m do contorno. Quanto sobra?',
          'Sobram 12 m para dois lados iguais.',
        ],
        x: [
          'Um quintal tem 30 m de contorno e 4 m de largura. Qual é o comprimento?',
          '30 − 8 = 22 → 22 ÷ 2 = 11',
          'Tire as duas larguras. O que sobra são dois comprimentos iguais.',
        ],
        p: [
          'teste',
          'Teste um comprimento',
          {
            l: 'Comprimento',
            a: 1,
            z: 12,
            i: 2,
            u: 1,
            w: (x) => x + ' m',
            f: (x) => '5 + ' + x + ' + 5 + ' + x + ' = ' + (10 + 2 * x),
            n: (x) =>
              10 + 2 * x === 22
                ? 'O contorno deu 22 m.'
                : 10 + 2 * x < 22
                  ? 'O contorno ainda está menor que 22 m.'
                  : 'O contorno passou de 22 m.',
          },
        ],
      },
    },
    {
      i: 380,
      j: 0,
      t: 'perimetro',
      kind: 'numeric',
      q: 'Um canteiro em forma de L tem lados de 6 m, 2 m, 3 m, 2 m, 3 m e 4 m. Quantos metros mede o contorno?',
      o: [],
      hint: 'Comece num canto e dê a volta. São seis lados.',
      n: {
        r: 'Contorno em metros',
        d: [
          'Comece num canto e dê a volta. São seis lados.',
          'Some 6 + 2 + 3 + 2 e depois os dois que faltam: 3 e 4.',
        ],
        x: [
          'Uma sala em L tem lados de 8, 3, 5, 2, 3 e 5 metros. Quanto mede o contorno?',
          '8 + 3 + 5 + 2 + 3 + 5 = 26',
          'O contorno é a volta completa. Cada lado entra uma vez.',
        ],
        p: [
          'figura',
          'Dê a volta no canteiro',
          {
            v: () =>
              qForma('110,150 290,150 290,90 200,90 200,30 110,30', qCores[1]) +
              qTexto(200, 174, '6 m') +
              qTexto(298, 125, '2 m', 'start') +
              qTexto(246, 82, '3 m') +
              qTexto(208, 64, '2 m', 'start') +
              qTexto(155, 22, '3 m') +
              qTexto(102, 95, '4 m', 'end'),
            p: ['6 + 2 = 8', '8 + 3 + 2 = 13', '13 + 3 + 4'],
          },
        ],
      },
    },
    {
      i: 145,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um piso de 4 m por 3 m recebe placas quadradas de 50 cm de lado. Quantas placas são necessárias?',
      o: [],
      hint: 'Em cada metro cabem 2 placas de 50 cm. Quantas cabem no lado de 4 m?',
      n: {
        r: 'Placas',
        d: [
          'Em cada metro cabem 2 placas de 50 cm. Quantas cabem no lado de 4 m?',
          'São 8 placas num lado. No lado de 3 m cabem 6. Quantas ao todo?',
        ],
        x: [
          'Uma parede de 2 m por 1 m recebe azulejos de 25 cm de lado. Quantos são?',
          '8 × 4 = 32',
          'Em 1 m cabem 4 azulejos. São 8 num lado e 4 no outro.',
        ],
        p: [
          'figura',
          'Coloque as fileiras de placas',
          {
            l: 'Fileiras',
            a: 0,
            z: 6,
            i: 1,
            r: 6,
            v: (x) =>
              range(8 * x)
                .map((k) =>
                  qCaixa(82 + 30 * (k % 8), 4 + 27 * Math.floor(k / 8), 27, 24, qCores[0], 0.55),
                )
                .join('') +
              qForma('80,2 320,2 320,166 80,166', qCores[4]) +
              qTexto(200, 186, '4 m') +
              qTexto(330, 90, '3 m', 'start'),
            n: (x) => x + (x === 1 ? ' fileira' : ' fileiras') + ' de 8 placas.',
          },
        ],
      },
    },
    {
      i: 145,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um canteiro em forma de L cabe num retângulo de 6 m por 4 m. Falta um canto de 3 m por 2 m. Quantos metros quadrados tem o canteiro?',
      o: [],
      hint: 'Ache a área do retângulo inteiro: 6 × 4.',
      n: {
        r: 'Área em m²',
        d: [
          'Ache a área do retângulo inteiro: 6 × 4.',
          'São 24 m². O canto que falta tem 3 × 2. Tire essa parte.',
        ],
        x: [
          'Um piso de 7 m por 5 m tem um buraco de 2 m por 2 m. Quantos m² sobram?',
          '35 − 4 = 31',
          'Conte o retângulo inteiro e tire a parte que não existe.',
        ],
        p: [
          'figura',
          'O retângulo e o canto que falta',
          {
            v: () =>
              qForma('110,150 290,150 290,90 200,90 200,30 110,30', qCores[1]) +
              qForma('200,30 290,30 290,90 200,90', qCores[4]) +
              qTexto(200, 174, '6 m') +
              qTexto(102, 95, '4 m', 'end') +
              qTexto(245, 22, '3 m') +
              qTexto(298, 64, '2 m', 'start'),
            p: [
              'Retângulo inteiro: 6 × 4 = 24 m².',
              'Canto que falta: 3 × 2 = 6 m².',
              'Canteiro: 24 − 6.',
            ],
          },
        ],
      },
    },
    {
      i: 145,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Uma parede tem 9 m por 3 m. Uma lata de tinta cobre 12 m². Quantas latas você precisa comprar?',
      o: [],
      hint: 'Ache a área da parede: 9 × 3.',
      n: {
        r: 'Latas',
        d: ['Ache a área da parede: 9 × 3.', 'São 27 m². Duas latas cobrem 24. Quanto falta?'],
        x: [
          'Um muro de 10 m por 2 m será pintado. Cada lata cobre 8 m². Quantas latas são?',
          '10 × 2 = 20 → 2 latas cobrem 16 → 3 latas',
          'O que falta também precisa de tinta. Por isso entra mais uma lata.',
        ],
        p: [
          'teste',
          'Teste um número de latas',
          {
            l: 'Latas',
            a: 0,
            z: 5,
            i: 1,
            u: 1,
            f: (x) => x + ' × 12 = ' + x * 12 + ' m²',
            n: (x) =>
              x * 12 < 27
                ? 'Ainda faltam ' + (27 - x * 12) + ' m².'
                : 'A parede inteira fica pintada.',
          },
        ],
      },
    },
    {
      i: 145,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'O lado de um quadrado dobra. A área dele fica quantas vezes maior?',
      o: [],
      hint: 'Pense num quadrado de lado 3. A área é 9. Qual é a área com lado 6?',
      n: {
        r: 'Vezes maior',
        d: [
          'Pense num quadrado de lado 3. A área é 9. Qual é a área com lado 6?',
          'A área foi de 9 para 36. Quantas vezes 9 cabe em 36?',
        ],
        x: [
          'O lado de um quadrado triplica. A área fica quantas vezes maior?',
          '3 × 3 = 9',
          'Cabem 3 quadrados antigos num lado e 3 no outro.',
        ],
        p: [
          'figura',
          'Aumente o lado',
          {
            l: 'Lado',
            a: 1,
            z: 3,
            i: 1,
            r: 2,
            v: (x) =>
              range(x * x)
                .map((k) =>
                  qCaixa(
                    140 + 42 * (k % x),
                    140 - 42 * Math.floor(k / x),
                    38,
                    38,
                    k ? qCores[4] : qCores[0],
                    k ? 0.5 : 0.85,
                  ),
                )
                .join(''),
            n: (x) =>
              'Lado ' + x + (x === 1 ? ' vez' : ' vezes') + ' o do começo. Conte os quadrados.',
          },
        ],
      },
    },
    {
      i: 93,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'Uma pesquisa teve 5 votos para A, 6 para B e 3 para C. Quantos votos ao todo?',
      o: [],
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
    },
    {
      i: 93,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'Em três meses, a conta de luz foi R$ 80, R$ 90 e R$ 130. Quantos reais dá a média por mês?',
      o: [],
      hint: 'Some os três valores: 80 + 90 + 130.',
      n: {
        r: 'Média em reais',
        d: ['Some os três valores: 80 + 90 + 130.', 'A soma é 300. Divida em 3 partes iguais.'],
        x: [
          'Os gastos foram R$ 40, R$ 70 e R$ 100. Qual é a média?',
          '40 + 70 + 100 = 210 → 210 ÷ 3 = 70',
          'A média é o valor que cada mês teria se todos fossem iguais.',
        ],
        p: [
          'colunas',
          'Suba a linha até o que sobra encher o que falta',
          {
            v: [80, 90, 130],
            l: ['1º mês', '2º mês', '3º mês'],
            i: 80,
            u: 1,
            m: { a: 70, z: 130, d: 5 },
          },
        ],
      },
    },
    {
      i: 93,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'Num gráfico, cada linha vale 50 vendas a mais. A barra de maio chega à quinta linha acima do zero. Quantas vendas houve em maio?',
      o: [],
      hint: 'A primeira linha vale 50 e a segunda vale 100. Continue.',
      n: {
        r: 'Vendas em maio',
        d: [
          'A primeira linha vale 50 e a segunda vale 100. Continue.',
          'Conte de 50 em 50 até a quinta linha.',
        ],
        x: [
          'Num gráfico, cada linha vale 20 pessoas. A barra chega à sexta linha. Quantas pessoas são?',
          '6 × 20 = 120',
          'Antes de ler a barra, veja quanto vale cada linha.',
        ],
        p: [
          'colunas',
          'Vendas de cada mês',
          { v: [100, 200, 250], l: ['março', 'abril', 'maio'], e: 50, t: 300 },
        ],
      },
    },
    {
      i: 93,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'As temperaturas da semana foram 18, 24, 21, 27 e 20 graus. A amplitude é a maior menos a menor. Quantos graus ela mede?',
      o: [],
      hint: 'Procure a maior e a menor temperatura da lista.',
      n: {
        r: 'Amplitude em graus',
        d: [
          'Procure a maior e a menor temperatura da lista.',
          'A maior é 27 e a menor é 18. Faça a diferença.',
        ],
        x: [
          'As idades de um grupo são 31, 25, 40, 28 e 33. Qual é a amplitude?',
          '40 − 25 = 15',
          'A amplitude mostra o quanto os valores se espalham, do menor ao maior.',
        ],
        p: ['ordem', 'Ponha as temperaturas em ordem', { v: [18, 24, 21, 27, 20] }],
      },
    },
    {
      i: 157,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'De 20 colegas, 12 usam ônibus e 9 usam bicicleta. Três usam os dois. Quantos não usam nenhum dos dois?',
      o: [],
      hint: 'Some 12 + 9 e tire os 3 que foram contados duas vezes.',
      n: {
        r: 'Colegas que não usam nenhum',
        d: [
          'Some 12 + 9 e tire os 3 que foram contados duas vezes.',
          '18 usam pelo menos um. Quantos dos 20 ficam de fora?',
        ],
        x: [
          'De 30 alunos, 15 fazem dança, 10 fazem teatro e 4 fazem os dois. Quantos não fazem nenhum?',
          '15 + 10 − 4 = 21 → 30 − 21 = 9',
          'Quem faz os dois aparece nas duas listas. Conte essas pessoas uma vez só.',
        ],
        p: [
          'figura',
          'Dois grupos que se encontram',
          {
            v: () =>
              qRoda(155, 90, 72, qCores[0]) +
              qRoda(245, 90, 72, qCores[1]) +
              qTexto(122, 95, '12 − 3') +
              qTexto(200, 95, '3') +
              qTexto(278, 95, '9 − 3') +
              qTexto(95, 30, 'Ônibus', 'end') +
              qTexto(305, 30, 'Bicicleta', 'start') +
              qTexto(372, 170, 'Fora: ' + qResposta(), 'end'),
            p: [
              'Só ônibus: 9. Só bicicleta: 6. Os dois: 3.',
              'Usam pelo menos um: 9 + 6 + 3 = 18.',
              'Fora: 20 − 18.',
            ],
          },
        ],
      },
    },
    {
      i: 157,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Numa pesquisa, 45 de 60 pessoas aprovaram o horário novo. Que porcentagem aprovou?',
      o: [],
      hint: 'Que fração do total é 45 de 60? Divida os dois por 15.',
      n: {
        r: 'Porcentagem que aprovou',
        d: [
          'Que fração do total é 45 de 60? Divida os dois por 15.',
          'São 3 de cada 4 pessoas. Quanto é isso de 100%?',
        ],
        x: [
          'Numa enquete, 12 de 40 pessoas votaram na opção B. Que porcentagem é?',
          '12/40 = 3/10 = 30%',
          'Compare com o total. 3 de cada 10 é o mesmo que 30 de cada 100.',
        ],
        p: [
          'partes',
          '60 pessoas em 4 partes iguais',
          {
            n: 4,
            i: 0,
            r: 3,
            f: (k) =>
              k +
              (k === 1 ? ' parte: ' : ' partes: ') +
              k * 15 +
              ' pessoas' +
              (k === 3 ? ', que são ' + qResposta() + '%' : ', que são ' + k * 25 + '%'),
          },
        ],
      },
    },
    {
      i: 157,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Cinco salários são R$ 1.500, R$ 1.700, R$ 9.000, R$ 1.600 e R$ 1.800. A mediana é o valor do meio, com tudo em ordem. Quanto ela vale, em reais?',
      o: [],
      hint: 'Ponha os salários em ordem, do menor para o maior.',
      n: {
        r: 'Mediana em reais',
        d: [
          'Ponha os salários em ordem, do menor para o maior.',
          'São 5 valores. O do meio é o terceiro da fila.',
        ],
        x: [
          'Cinco aluguéis são 800, 950, 700, 3.000 e 900 reais. Qual é a mediana?',
          '700, 800, 900, 950, 3.000 → 900',
          'Um valor muito alto não muda o do meio. Por isso a mediana mostra melhor o aluguel comum.',
        ],
        p: ['ordem', 'Ponha os salários em ordem', { v: [1500, 1700, 9000, 1600, 1800] }],
      },
    },
    {
      i: 157,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'A média de 4 notas é 7. Três delas são 6, 8 e 5. Qual é a quarta nota?',
      o: [],
      hint: 'Se a média de 4 notas é 7, a soma delas é 4 × 7.',
      n: {
        r: 'Quarta nota',
        d: [
          'Se a média de 4 notas é 7, a soma delas é 4 × 7.',
          'A soma precisa ser 28. As três notas já somam 19.',
        ],
        x: [
          'A média de 3 meses é R$ 50. Dois deles foram R$ 40 e R$ 45. Quanto foi o terceiro?',
          '3 × 50 = 150 → 150 − 85 = 65',
          'A média diz a soma de tudo. Tire o que você já conhece.',
        ],
        p: [
          'teste',
          'Teste uma nota',
          {
            l: 'Nota',
            a: 0,
            z: 10,
            i: 5,
            u: 1,
            f: (x) => '6 + 8 + 5 + ' + x + ' = ' + (19 + x),
            n: (x) => 'Média: ' + qNum((19 + x) / 4, 2),
          },
        ],
      },
    },
    {
      i: 138,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Cada camiseta tem um tecido e uma cor. Há 5 tecidos e 6 cores. Quantas camisetas diferentes dá para fazer?',
      o: [],
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
    },
    {
      i: 138,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Uma senha tem uma vogal e depois dois algarismos, que podem se repetir. Quantas senhas existem?',
      o: [],
      hint: 'São 5 vogais. Cada casa de número tem 10 algarismos, de 0 a 9.',
      n: {
        r: 'Senhas',
        d: [
          'São 5 vogais. Cada casa de número tem 10 algarismos, de 0 a 9.',
          'Com uma vogal fixa há 10 × 10 senhas. Repita para as 5 vogais.',
        ],
        x: [
          'Uma senha tem uma letra, A, B ou C, e depois dois algarismos. Quantas senhas há?',
          '3 × 10 × 10 = 300',
          'Cada escolha combina com todas as outras. Por isso se multiplica.',
        ],
        p: [
          'tabela',
          'As escolhas de cada casa',
          {
            i: 1,
            c: ['Casa', 'Escolhas', 'Senhas até aqui'],
            l: [
              ['Vogal', '5', '5'],
              ['1º algarismo', '10', '50'],
              ['2º algarismo', '10', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 138,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Quantos números de dois algarismos diferentes se formam com 1, 2, 3 e 4?',
      o: [],
      hint: 'Comece pelo 1: 12, 13, 14. Quantos começam com 1?',
      n: {
        r: 'Números',
        d: [
          'Comece pelo 1: 12, 13, 14. Quantos começam com 1?',
          'São 3 com cada começo. Há 4 começos.',
        ],
        x: [
          'Quantos números de dois algarismos diferentes se formam com 5, 6 e 7?',
          '56, 57, 65, 67, 75, 76 → 6',
          'São 3 escolhas para o primeiro e 2 para o segundo.',
        ],
        p: [
          'marcar',
          'Marque os números que servem',
          {
            g: [
              '11',
              '12',
              '13',
              '14',
              '21',
              '22',
              '23',
              '24',
              '31',
              '32',
              '33',
              '34',
              '41',
              '42',
              '43',
              '44',
            ],
            u: 1,
            r: (x) => x[0] !== x[1],
          },
        ],
      },
    },
    {
      i: 138,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'De A até B há 3 estradas. De B até C há 2. Também há 1 estrada direta de A até C. De quantos jeitos dá para ir de A até C?',
      o: [],
      hint: 'Passando por B: cada uma das 3 estradas combina com 2.',
      n: {
        r: 'Jeitos de ir de A até C',
        d: [
          'Passando por B: cada uma das 3 estradas combina com 2.',
          'São 6 jeitos por B. Junte a estrada direta.',
        ],
        x: [
          'De casa à praça há 2 ruas, e da praça à escola há 4. Há ainda 1 atalho direto. Quantos caminhos são?',
          '2 × 4 + 1 = 9',
          'Etapas que se seguem multiplicam. Opções separadas se somam.',
        ],
        p: [
          'figura',
          'As estradas',
          {
            v: () =>
              [40, 95, 150]
                .map(
                  (y) =>
                    '<path d="M50 95Q125 ' +
                    (2 * y - 95) +
                    ' 200 95" fill="none" stroke="' +
                    qCores[0] +
                    '" stroke-width="4"/>',
                )
                .join('') +
              [60, 130]
                .map(
                  (y) =>
                    '<path d="M200 95Q275 ' +
                    (2 * y - 95) +
                    ' 350 95" fill="none" stroke="' +
                    qCores[1] +
                    '" stroke-width="4"/>',
                )
                .join('') +
              '<path d="M50 95Q200 250 350 95" fill="none" stroke="' +
              qCores[2] +
              '" stroke-width="4"/>' +
              [
                [50, 'A'],
                [200, 'B'],
                [350, 'C'],
              ]
                .map(([x, t]) => qPonto(x, 95, 9, '#173b67') + qTexto(x, 78, t))
                .join(''),
            p: ['Por B: 3 × 2 = 6 jeitos.', 'Direto: mais 1 jeito.'],
          },
        ],
      },
    },
    {
      i: 69,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Quantas duplas diferentes dá para formar com 7 pessoas?',
      o: [],
      hint: 'Confira ordem, repetição e restrições antes de escolher uma contagem.',
    },
    {
      i: 69,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Num torneio de 6 times, cada um joga uma vez contra cada outro. Quantos jogos são?',
      o: [],
      hint: 'O primeiro time joga 5 vezes. O segundo faz mais 4 jogos novos.',
      n: {
        r: 'Jogos',
        d: [
          'O primeiro time joga 5 vezes. O segundo faz mais 4 jogos novos.',
          'Continue: 5 + 4 + 3 + 2 + 1.',
        ],
        x: [
          'Num torneio de 5 times, cada um joga uma vez contra cada outro. Quantos jogos são?',
          '4 + 3 + 2 + 1 = 10',
          'Cada time que chega só acrescenta os jogos que ainda não foram contados.',
        ],
        p: [
          'tabela',
          'Só os jogos novos de cada time',
          {
            i: 1,
            c: ['Time', 'Jogos novos', 'Total'],
            l: [
              ['1º', '5', '5'],
              ['2º', '4', '9'],
              ['3º', '3', '12'],
              ['4º', '2', '14'],
              ['5º', '1', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 69,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Uma pizzaria tem 5 sabores. De quantos jeitos você escolhe 3 sabores diferentes para uma pizza?',
      o: [],
      hint: 'Escolher 3 sabores é o mesmo que deixar 2 de fora.',
      n: {
        r: 'Jeitos de escolher',
        d: [
          'Escolher 3 sabores é o mesmo que deixar 2 de fora.',
          'Quantas duplas de sabores podem ficar de fora? O primeiro forma dupla com 4.',
        ],
        x: [
          'Há 4 frutas. De quantos jeitos você escolhe 3 para uma salada?',
          'Fica 1 de fora → 4 jeitos',
          'Escolher as que entram é o mesmo que escolher as que ficam de fora.',
        ],
        p: [
          'marcar',
          'Marque os trios sem repetir. Os sabores são A, B, C, D e E',
          {
            g: ['ABC', 'ABD', 'ABE', 'ACD', 'ACE', 'ADE', 'BCD', 'BCE', 'BDE', 'CDE', 'CBA', 'EDC'],
            u: 1,
            r: (x) => [...x].sort().join('') === x,
          },
        ],
      },
    },
    {
      i: 69,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'De 5 finalistas saem o primeiro e o segundo lugar. Quantos resultados são possíveis?',
      o: [],
      hint: 'Quantas pessoas podem ficar em primeiro?',
      n: {
        r: 'Resultados possíveis',
        d: [
          'Quantas pessoas podem ficar em primeiro?',
          'São 5 para o primeiro lugar. Depois sobram 4 para o segundo.',
        ],
        x: [
          'De 4 candidatos saem o chefe e o vice. Quantos resultados são possíveis?',
          '4 × 3 = 12',
          'Os cargos são diferentes, então a ordem conta. Para o segundo cargo sobra uma pessoa a menos.',
        ],
        p: [
          'tabela',
          'Quem pode ficar em cada lugar',
          {
            i: 1,
            c: ['Lugar', 'Pessoas possíveis', 'Resultados'],
            l: [
              ['1º', '5', '5'],
              ['2º', '4', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 105,
      j: 0,
      t: 'repeticao-combinatoria',
      kind: 'numeric',
      q: 'Quantas ordens diferentes têm as letras A, A, B e B, usando todas?',
      o: [],
      hint: 'Escolha em quais 2 das 4 casas ficam os A. Os B ocupam o resto.',
      n: {
        r: 'Ordens diferentes',
        d: [
          'Escolha em quais 2 das 4 casas ficam os A. Os B ocupam o resto.',
          'Com um A na primeira casa, o outro tem 3 lugares. Falta o caso em que B vem primeiro.',
        ],
        x: [
          'Quantas ordens diferentes têm as letras A, A, A e B?',
          'BAAA, ABAA, AABA, AAAB → 4',
          'Só a casa do B muda. As letras iguais não criam ordem nova.',
        ],
        p: [
          'marcar',
          'Marque as que usam dois A e dois B',
          {
            g: ['AABB', 'ABAB', 'AAAB', 'ABBA', 'BAAB', 'BABA', 'ABBB', 'BBAA'],
            u: 1,
            r: (x) => x.split('A').length === 3,
          },
        ],
      },
    },
    {
      i: 25,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Você guarda 6 peças em 5 caixas. Em pelo menos uma caixa ficam quantas peças, no mínimo?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 25,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Você guarda 17 peças em 5 caixas. Em pelo menos uma caixa ficam quantas peças, no mínimo?',
      o: [],
      hint: 'Espalhe por igual: 3 peças em cada caixa. Quantas você guardou?',
      n: {
        r: 'Mínimo na caixa mais cheia',
        d: [
          'Espalhe por igual: 3 peças em cada caixa. Quantas você guardou?',
          'Foram 15. As 2 que sobraram entram em caixas que já têm 3.',
        ],
        x: [
          'Você guarda 11 livros em 4 gavetas. Em pelo menos uma ficam quantos, no mínimo?',
          '11 = 4 × 2 + 3 → 3 livros',
          'Espalhe por igual. O que sobra sempre faz alguma gaveta ter um a mais.',
        ],
        v: [17, 5],
      },
    },
    {
      i: 25,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Uma gaveta tem meias pretas, azuis e cinza, misturadas. Sem olhar, quantas meias você tira para ter certeza de um par da mesma cor?',
      o: [],
      hint: 'Pense no pior caso: as primeiras meias saem todas de cores diferentes.',
      n: {
        r: 'Meias',
        d: [
          'Pense no pior caso: as primeiras meias saem todas de cores diferentes.',
          'Com 3 meias você pode ter uma de cada cor. E a próxima?',
        ],
        x: [
          'Há luvas de 2 cores numa caixa. Quantas você tira para garantir duas da mesma cor?',
          '2 + 1 = 3',
          'No pior caso sai uma de cada cor. A seguinte repete alguma.',
        ],
        p: [
          'tabela',
          'O pior caso',
          {
            i: 1,
            c: ['Meia tirada', 'No pior caso', 'Já tem par?'],
            l: [
              ['1ª', 'preta', 'não'],
              ['2ª', 'azul', 'não'],
              ['3ª', 'cinza', 'não'],
              ['mais uma', 'repete uma cor', 'sim'],
            ],
            s: 1,
          },
        ],
      },
    },
    {
      i: 25,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Um grupo tem 30 pessoas. Com certeza, pelo menos quantas delas fazem aniversário no mesmo mês?',
      o: [],
      hint: 'São 12 meses. Ponha 2 pessoas em cada um. Quantas são?',
      n: {
        r: 'Pessoas no mesmo mês',
        d: [
          'São 12 meses. Ponha 2 pessoas em cada um. Quantas são?',
          'São 24. As outras 6 caem em meses que já têm 2.',
        ],
        x: [
          'Numa sala há 15 pessoas. Com certeza, pelo menos quantas nasceram no mesmo dia da semana?',
          '15 = 7 × 2 + 1 → 3',
          'Com 2 em cada dia cabem 14. A pessoa 15 faz algum dia ter 3.',
        ],
        p: [
          'teste',
          'Quantas por mês, no máximo?',
          {
            l: 'Por mês',
            a: 1,
            z: 4,
            i: 1,
            u: 1,
            f: (x) => '12 × ' + x + ' = ' + 12 * x + ' lugares',
            n: (x) => (12 * x < 30 ? 'Não cabem as 30 pessoas.' : 'Cabem as 30 pessoas.'),
          },
        ],
      },
    },
    {
      i: 411,
      j: 0,
      t: 'paridade',
      kind: 'numeric',
      q: 'Três copos estão de boca para baixo. Em cada jogada você vira dois copos quaisquer. Qual é o menor número de copos que podem ficar para baixo?',
      o: [],
      hint: 'Vire dois copos. Quantos ficam para baixo?',
      n: {
        r: 'Copos para baixo',
        d: [
          'Vire dois copos. Quantos ficam para baixo?',
          'Ficou 1 para baixo. Virando mais dois, o número vira 1 ou 3. Ele pode ser 0?',
        ],
        x: [
          'Cinco luzes estão apagadas. Cada jogada muda duas luzes. Dá para acender todas?',
          '5 → 3 → 1 → 1…',
          'O número de luzes apagadas muda de 2 em 2 ou fica igual. Ele é sempre ímpar e nunca chega a zero.',
        ],
        p: [
          'figura',
          'Vire dois copos por jogada',
          {
            v: () => {
              const t = S.t || (S.fim ? [1, 1, 0] : [0, 0, 0])
              return t
                .map(
                  (u, k) =>
                    qForma(
                      u
                        ? `${70 + 105 * k},45 ${120 + 105 * k},45 ${110 + 105 * k},130 ${80 + 105 * k},130`
                        : `${80 + 105 * k},45 ${110 + 105 * k},45 ${120 + 105 * k},130 ${70 + 105 * k},130`,
                      qCores[u ? 1 : 4],
                    ) + qTexto(95 + 105 * k, 160, k + 1 + 'º ' + (u ? 'para cima' : 'para baixo')),
                )
                .join('')
            },
            b: () =>
              [
                [0, 1],
                [0, 2],
                [1, 2],
              ]
                .map(([a, b]) =>
                  btn(
                    'Virar ' + (a + 1) + ' e ' + (b + 1),
                    'edit({t:(S.t||[0,0,0]).map((x,k)=>k===' + a + '||k===' + b + '?1-x:x)})',
                  ),
                )
                .join(''),
          },
        ],
      },
    },
    {
      i: 412,
      j: 0,
      t: 'paridade',
      kind: 'numeric',
      q: 'Num mapa há 9 torres. De cada torre saem 4 cabos, e cada cabo liga duas torres. Quantos cabos são?',
      o: [],
      hint: 'Conte as pontas dos cabos: 9 torres com 4 pontas cada.',
      n: {
        r: 'Cabos',
        d: [
          'Conte as pontas dos cabos: 9 torres com 4 pontas cada.',
          'São 36 pontas. Cada cabo tem 2 pontas.',
        ],
        x: [
          'Há 6 pessoas e cada uma aperta a mão de outras 3. Quantos apertos são?',
          '6 × 3 = 18 → 18 ÷ 2 = 9',
          'Cada aperto junta duas pessoas. Por isso ele aparece duas vezes na conta.',
        ],
        p: [
          'figura',
          'Torres em roda, ligadas às vizinhas',
          {
            v: () => {
              const p = range(9).map((k) => [
                200 + 82 * Math.cos((k * 2 * Math.PI) / 9),
                95 + 82 * Math.sin((k * 2 * Math.PI) / 9),
              ])
              return (
                p
                  .map((a, k) =>
                    [1, 2]
                      .map((d) =>
                        line(a[0], a[1], p[(k + d) % 9][0], p[(k + d) % 9][1], qCores[4], 2),
                      )
                      .join(''),
                  )
                  .join('') + p.map(([x, y]) => qPonto(x, y, 8, qCores[0])).join('')
              )
            },
            p: ['Pontas de cabo: 9 × 4 = 36.', 'Cada cabo tem 2 pontas: 36 ÷ 2.'],
          },
        ],
      },
    },
    {
      i: 73,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Um sorteio tem 5 cupons com prêmio e 6 sem prêmio. Todos têm a mesma chance. Qual é a chance de sair um com prêmio? Responda em fração.',
      o: [],
      hint: 'Defina os resultados possíveis e confira se têm a mesma chance.',
    },
    {
      i: 73,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Um sorteio tem 20 cupons. A chance de sair um com prêmio é de 1 em cada 4. Quantos cupons têm prêmio?',
      o: [],
      hint: 'Separe os 20 cupons em grupos de 4. Quantos grupos dão?',
      n: {
        r: 'Cupons com prêmio',
        d: [
          'Separe os 20 cupons em grupos de 4. Quantos grupos dão?',
          'São 5 grupos. Em cada grupo, quantos têm prêmio?',
        ],
        x: [
          'Uma urna tem 30 fichas. A chance de sair azul é de 1 em cada 3. Quantas são azuis?',
          '30 ÷ 3 = 10',
          'De cada 3 fichas, 1 é azul. Conte os grupos de 3.',
        ],
        p: [
          'partes',
          '20 cupons em grupos de 4',
          { n: 5, i: 0, f: (k) => k + (k === 1 ? ' grupo: ' : ' grupos: ') + k * 4 + ' cupons' },
        ],
      },
    },
    {
      i: 73,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Um dado comum foi lançado e saiu um número par. Qual é a chance de ter saído o 6? Responda em fração.',
      o: [],
      hint: 'Risque os ímpares. Quais resultados ainda são possíveis?',
      n: {
        r: 'Chance de ser o 6',
        d: [
          'Risque os ímpares. Quais resultados ainda são possíveis?',
          'Sobram 2, 4 e 6. Em quantos deles saiu o 6?',
        ],
        x: [
          'Um dado comum mostrou um número maior que 2. Qual é a chance de ser o 5? Responda em fração.',
          'Sobram 3, 4, 5 e 6 → 1/4',
          'A pista elimina o 1 e o 2. A conta usa só os que sobraram.',
        ],
        p: [
          'marcar',
          'Marque os resultados que ainda são possíveis',
          { g: ['1', '2', '3', '4', '5', '6'], r: (x) => x % 2 === 0, t: 'Ainda possíveis' },
        ],
        fr: 1,
      },
    },
    {
      i: 73,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'A previsão dá 30% de chance de chuva. Qual é a chance de não chover, em porcentagem?',
      o: [],
      hint: 'Ou chove ou não chove. As duas chances juntas dão quanto?',
      n: {
        r: 'Chance de não chover, em %',
        d: [
          'Ou chove ou não chove. As duas chances juntas dão quanto?',
          'Juntas dão 100%. Tire os 30% da chuva.',
        ],
        x: [
          'A chance de um ônibus atrasar é de 15%. Qual é a chance de ele não atrasar?',
          '100 − 15 = 85%',
          'Os dois casos juntos cobrem tudo. Por isso somam 100%.',
        ],
        p: [
          'partes',
          '100% em 10 partes',
          { n: 10, i: 3, r: 3, f: (k) => k * 10 + '% de chuva. O resto é sem chuva.' },
        ],
      },
    },
    {
      i: 77,
      j: 0,
      t: 'condicional',
      kind: 'numeric',
      q: 'Dois dados comuns são lançados. Qual é a chance de a soma dar 7? Responda em fração.',
      o: [],
      hint: 'Os dois dados juntos têm 6 × 6 = 36 resultados.',
      n: {
        r: 'Chance de a soma dar 7',
        d: [
          'Os dois dados juntos têm 6 × 6 = 36 resultados.',
          'Escreva os que somam 7: 1 e 6, 2 e 5, 3 e 4… Depois troque a ordem.',
        ],
        x: [
          'Dois dados são lançados. Qual é a chance de a soma dar 4? Responda em fração.',
          '1 e 3, 2 e 2, 3 e 1 → 3/36 = 1/12',
          'Conte os resultados que servem entre os 36 possíveis.',
        ],
        p: [
          'figura',
          'Os 36 resultados dos dois dados',
          {
            l: 'Soma',
            a: 2,
            z: 12,
            i: 2,
            r: 7,
            v: (x) =>
              range(36)
                .map((k) => {
                  const a = (k % 6) + 1,
                    b = Math.floor(k / 6) + 1
                  return (
                    qCaixa(
                      92 + 36 * (a - 1),
                      4 + 29 * (b - 1),
                      33,
                      26,
                      a + b === x ? qCores[2] : qCores[4],
                      a + b === x ? 0.55 : 0.18,
                    ) + qTexto(108 + 36 * (a - 1), 22 + 29 * (b - 1), a + b)
                  )
                })
                .join('') +
              qTexto(84, 95, '2º dado', 'end') +
              qTexto(200, 189, '1º dado'),
            n: (x) => 'Em rosa, os resultados com soma ' + x + '.',
          },
        ],
        fr: 1,
      },
    },
    {
      i: 92,
      j: 0,
      t: 'logica',
      kind: 'justification',
      rubric: ['Aplica a implicação na direção dada.'],
      q: 'Todos os cartões triangulares são listrados. Um cartão é triangular. O que se pode concluir?',
      o: [],
      e: 'Ele é listrado.',
      hint: 'Confira cada pista sem trocar possível por necessário.',
      limit: 4000,
    },
    {
      i: 91,
      j: 0,
      t: 'invariante',
      kind: 'justification',
      rubric: ['Relaciona a operação à paridade.'],
      q: 'De uma coleção são retiradas duas peças. A quantidade muda de par para ímpar, ou de ímpar para par?',
      o: [],
      e: 'Não. Saem duas peças, que são um par inteiro. O que estava sem par continua sem par.',
      hint: 'Compare uma operação com a propriedade que ela pode preservar.',
      limit: 4000,
    },
    {
      i: 101,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Uma máquina dobra o número e depois soma 6. Entra o 5. Que número sai?',
      o: [],
      hint: 'Registre o estado a cada ação e respeite a ordem e a parada.',
    },
    {
      i: 101,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Uma máquina dobra o número e depois soma 4. Saiu 18. Que número entrou?',
      o: [],
      hint: 'Volte de trás para a frente. A última coisa foi somar 4. Desfaça.',
      n: {
        r: 'Número que entrou',
        d: [
          'Volte de trás para a frente. A última coisa foi somar 4. Desfaça.',
          'Antes do 4 era 14. Esse é o dobro de quanto?',
        ],
        x: [
          'Uma máquina triplica o número e depois soma 2. Saiu 20. Que número entrou?',
          '20 − 2 = 18 → 18 ÷ 3 = 6',
          'Desfaça os passos na ordem contrária.',
        ],
        p: [
          'teste',
          'Teste uma entrada',
          {
            l: 'Entrada',
            a: 0,
            z: 15,
            i: 1,
            u: 1,
            f: (x) => x + ' → ' + 2 * x + ' → ' + (2 * x + 4),
            n: (x) => (2 * x + 4 === 18 ? 'Saiu 18.' : 'Precisa sair 18.'),
          },
        ],
      },
    },
    {
      i: 101,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Um programa começa com o número 1. Ele dobra o número até passar de 50. Em que número ele para?',
      o: [],
      hint: 'Escreva os números: 1, 2, 4, 8…',
      n: {
        r: 'Número final',
        d: ['Escreva os números: 1, 2, 4, 8…', 'Depois de 32, a regra manda dobrar de novo?'],
        x: [
          'Um programa começa com 2 e triplica até passar de 40. Em que número ele para?',
          '2 → 6 → 18 → 54',
          '18 ainda não passou de 40. Depois de 54 a regra manda parar.',
        ],
        p: [
          'tabela',
          'O programa, volta por volta',
          {
            i: 1,
            c: ['Número', 'Passou de 50?', 'O que ele faz'],
            l: [
              ['1', 'não', 'dobra'],
              ['2', 'não', 'dobra'],
              ['4', 'não', 'dobra'],
              ['8', 'não', 'dobra'],
              ['16', 'não', 'dobra'],
              ['32', 'não', 'dobra'],
              ['?', 'sim', 'para'],
            ],
            s: 1,
          },
        ],
      },
    },
    {
      i: 101,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Um programa cobra a entrada pela idade. Menos de 12 anos: R$ 10. De 12 a 59 anos: R$ 20. A partir de 60 anos: R$ 10. Quantos reais paga uma família com 8, 35, 38 e 61 anos?',
      o: [],
      hint: 'Veja em que faixa cai cada idade. A de 8 anos cai na primeira.',
      n: {
        r: 'Reais da família',
        d: [
          'Veja em que faixa cai cada idade. A de 8 anos cai na primeira.',
          'As de 35 e 38 pagam R$ 20 cada. Veja a de 61 e some tudo.',
        ],
        x: [
          'O frete é R$ 5 até 1 kg e R$ 12 acima disso. Quanto custam pacotes de 0,8 kg, 2 kg e 1 kg?',
          '5 + 12 + 5 = 22',
          '1 kg ainda está na primeira faixa, porque a regra diz até 1 kg.',
        ],
        p: [
          'tabela',
          'Uma pessoa de cada vez',
          {
            i: 1,
            c: ['Idade', 'Faixa', 'Paga'],
            l: [
              ['8', 'menos de 12', 'R$ 10'],
              ['35', 'de 12 a 59', 'R$ 20'],
              ['38', 'de 12 a 59', 'R$ 20'],
              ['61', 'a partir de 60', 'R$ 10'],
              ['Todos', 'soma', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 142,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Um trajeto tem 3 passos para a direita e 2 para cima, sem voltas. Quantos passos são ao todo?',
      o: [],
      hint: 'Marque partida, destino e movimentos permitidos antes de contar.',
    },
    {
      i: 142,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Um trajeto vai do ponto (0,0) ao (2,1), andando só para a direita ou para cima, uma casa por vez. Quantos trajetos diferentes existem?',
      o: [],
      hint: 'Todo trajeto tem 2 passos para a direita e 1 para cima.',
      n: {
        r: 'Trajetos',
        d: [
          'Todo trajeto tem 2 passos para a direita e 1 para cima.',
          'Em que momento pode vir o passo para cima?',
        ],
        x: [
          'De (0,0) a (1,2), só para a direita ou para cima, quantos trajetos existem?',
          'DCC, CDC, CCD → 3',
          'São 3 passos. Escolha qual deles é o da direita.',
        ],
        p: [
          'marcar',
          'D é direita e C é cima. Marque os que chegam a (2,1)',
          {
            g: ['DDC', 'DDD', 'DCD', 'CCD', 'CDD', 'CDC'],
            u: 1,
            r: (x) => x.split('C').length === 2,
          },
        ],
      },
    },
    {
      i: 142,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Um trajeto vai do ponto (0,0) ao (2,2), andando só para a direita ou para cima, uma casa por vez. Quantos trajetos diferentes existem?',
      o: [],
      hint: 'Em cada ponto, some os trajetos que chegam da esquerda e de baixo.',
      n: {
        r: 'Trajetos',
        d: [
          'Em cada ponto, some os trajetos que chegam da esquerda e de baixo.',
          'Em (1,1) chegam 2 trajetos. Em (2,1) chegam 3. Quantos chegam em (2,2)?',
        ],
        x: [
          'De (0,0) a (3,1), só para a direita ou para cima, quantos trajetos existem?',
          '1 + 3 = 4',
          'Em (3,1) chega 1 trajeto por baixo e 3 pela esquerda.',
        ],
        p: [
          'figura',
          'Quantos trajetos chegam a cada ponto',
          {
            l: 'Passos',
            a: 0,
            z: 4,
            i: 0,
            r: 4,
            v: (x) =>
              [0, 1, 2]
                .flatMap((a) => [0, 1, 2].map((b) => [a, b]))
                .map(
                  ([a, b]) =>
                    (a < 2
                      ? line(120 + 80 * a, 155 - 65 * b, 200 + 80 * a, 155 - 65 * b, qCores[4], 2)
                      : '') +
                    (b < 2
                      ? line(120 + 80 * a, 155 - 65 * b, 120 + 80 * a, 90 - 65 * b, qCores[4], 2)
                      : ''),
                )
                .join('') +
              [0, 1, 2]
                .flatMap((a) => [0, 1, 2].map((b) => [a, b]))
                .map(([a, b]) => {
                  const n = [1, 1, 1, 1, 2, 3, 1, 3, 0][3 * a + b]
                  return a + b > x
                    ? qPonto(120 + 80 * a, 155 - 65 * b, 6, qCores[4])
                    : '<circle cx="' +
                        (120 + 80 * a) +
                        '" cy="' +
                        (155 - 65 * b) +
                        '" r="15" fill="#ffffff" stroke="' +
                        qCores[0] +
                        '" stroke-width="3"/>' +
                        qTexto(120 + 80 * a, 160 - 65 * b, n || qResposta())
                })
                .join(''),
            n: 'Cada ponto junta o que chega da esquerda e de baixo.',
          },
        ],
      },
    },
    {
      i: 149,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'O ponto (5,6) anda três casas para a direita. Qual é a nova coordenada horizontal (x)?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 149,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'O ponto (2, 5) é refletido no eixo horizontal, como num espelho d’água. Qual é a nova coordenada vertical (y)?',
      o: [],
      hint: 'O ponto está 5 acima do eixo. O reflexo fica à mesma distância, para baixo.',
      n: {
        r: 'Novo y',
        d: [
          'O ponto está 5 acima do eixo. O reflexo fica à mesma distância, para baixo.',
          'Conte 5 casas abaixo do zero.',
        ],
        x: [
          'O ponto (4, 3) é refletido no eixo horizontal. Onde ele vai parar?',
          '(4, −3)',
          'O x fica igual. A altura troca de sinal.',
        ],
        p: [
          'figura',
          'O eixo horizontal é o espelho',
          {
            l: 'Altura do reflexo',
            a: -6,
            z: 0,
            i: 0,
            u: 1,
            w: (x) => qNum(x),
            v: (y) =>
              line(60, 95, 340, 95, qCores[4], 3) +
              qPonto(160, 25, 8, qCores[0]) +
              qTexto(180, 22, '(2, 5)', 'start') +
              qPonto(160, 95 - 14 * y, 8, qCores[2]) +
              line(160, 25, 160, 95 - 14 * y, qCores[4], 1.5) +
              qTexto(345, 88, 'eixo', 'end'),
            n: (y) => 'De cima até o eixo: 5. Do eixo até o reflexo: ' + -y + '.',
          },
        ],
      },
    },
    {
      i: 149,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'Uma loja fica no ponto (2, 3) e outra no ponto (8, 3). Qual é o x do ponto que fica bem no meio das duas?',
      o: [],
      hint: 'Qual é a distância entre as duas lojas? Vá de 2 até 8.',
      n: {
        r: 'x do meio',
        d: [
          'Qual é a distância entre as duas lojas? Vá de 2 até 8.',
          'São 6 casas. Ande metade delas a partir do 2.',
        ],
        x: [
          'Duas árvores ficam nos pontos (1, 4) e (11, 4). Qual é o x do meio?',
          '(1 + 11) ÷ 2 = 6',
          'O ponto do meio fica à mesma distância dos dois.',
        ],
        p: [
          'reta',
          'Ande até ficar no meio',
          {
            a: 0,
            z: 10,
            e: 1,
            i: 2,
            u: 1,
            l: 'x',
            m: [
              [2, 'loja 1'],
              [8, 'loja 2'],
            ],
            n: (x) => 'Distâncias: ' + Math.abs(x - 2) + ' e ' + Math.abs(8 - x) + '.',
          },
        ],
      },
    },
    {
      i: 149,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'Um entregador vai do ponto (1, 2) ao (4, 6) andando só na horizontal e na vertical. Quantos quarteirões ele anda no caminho mais curto?',
      o: [],
      hint: 'Quantos quarteirões ele anda na horizontal, de 1 até 4?',
      n: {
        r: 'Quarteirões',
        d: [
          'Quantos quarteirões ele anda na horizontal, de 1 até 4?',
          'São 3 na horizontal. E na vertical, de 2 até 6?',
        ],
        x: [
          'Um táxi vai de (2, 1) a (7, 3) pelas ruas. Quantos quarteirões são?',
          '5 + 2 = 7',
          'Some o quanto muda na horizontal e na vertical.',
        ],
        p: [
          'figura',
          'Siga pelas ruas',
          {
            v: () =>
              range(6)
                .map((k) => line(75 + 50 * k, 15, 75 + 50 * k, 165, qCores[4], 1))
                .join('') +
              range(7)
                .map((k) => line(75, 15 + 25 * k, 325, 15 + 25 * k, qCores[4], 1))
                .join('') +
              line(125, 115, 275, 115, qCores[0], 5) +
              line(275, 115, 275, 15, qCores[1], 5) +
              qPonto(125, 115, 7) +
              qPonto(275, 15, 7) +
              qTexto(118, 134, '(1, 2)') +
              qTexto(300, 34, '(4, 6)'),
            p: ['Na horizontal: 4 − 1 = 3.', 'Na vertical: 6 − 2 = 4.', 'Juntos: 3 + 4.'],
          },
        ],
      },
    },
    {
      i: 331,
      j: 0,
      t: 'transformacoes',
      kind: 'numeric',
      q: 'Um robô anda 1 passo e gira 60° para a direita, sempre assim. Depois de quantos passos ele volta ao ponto de partida?',
      o: [],
      hint: 'A volta completa tem 360°. Cada giro usa 60°.',
      n: {
        r: 'Passos',
        d: [
          'A volta completa tem 360°. Cada giro usa 60°.',
          'Quantos giros de 60° completam 360°?',
        ],
        x: [
          'Um robô anda 1 passo e gira 90°, sempre assim. Depois de quantos passos ele volta?',
          '360 ÷ 90 = 4',
          'Quando os giros completam 360°, o desenho se fecha. Aqui sai um quadrado.',
        ],
        p: [
          'figura',
          'O caminho do robô',
          {
            l: 'Passos',
            a: 0,
            z: 8,
            i: 0,
            u: 1,
            v: (x) => {
              let X = 165,
                Y = 25,
                g = 0,
                h = qPonto(165, 25, 8, qCores[1])
              for (let k = 0; k < x; k++) {
                const nx = X + 70 * Math.cos(g),
                  ny = Y + 70 * Math.sin(g)
                h += line(X, Y, nx, ny, qCores[0], 5)
                X = nx
                Y = ny
                g += Math.PI / 3
              }
              return h + qPonto(X, Y, 7)
            },
            n: (x) => 'Já girou ' + 60 * x + '°. O ponto verde é a partida.',
          },
        ],
      },
    },
    {
      i: 87,
      j: 0,
      t: 'funcional',
      kind: 'numeric',
      q: 'O preço de x cópias, em reais, é f(x)=3x. Quanto custam 5 cópias, ou seja, quanto vale f(5)?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 87,
      j: 0,
      t: 'funcional',
      kind: 'numeric',
      q: 'Cada cópia custa R$ 3. Você pagou R$ 42. Quantas cópias fez?',
      o: [],
      hint: '10 cópias custam R$ 30. Quanto falta até R$ 42?',
      n: {
        r: 'Cópias',
        d: ['10 cópias custam R$ 30. Quanto falta até R$ 42?', 'Faltam R$ 12. Quantas cópias são?'],
        x: [
          'Cada foto custa R$ 4. Você pagou R$ 52. Quantas fotos fez?',
          '52 ÷ 4 = 13',
          'O preço sobe R$ 4 por foto. Volte dividindo.',
        ],
        p: [
          'teste',
          'Teste um número de cópias',
          {
            l: 'Cópias',
            a: 0,
            z: 20,
            i: 5,
            u: 1,
            f: (x) => '3 × ' + x + ' = R$ ' + 3 * x,
            n: (x) =>
              3 * x === 42
                ? 'Deu R$ 42.'
                : 3 * x < 42
                  ? 'Ainda falta para R$ 42.'
                  : 'Passou de R$ 42.',
          },
        ],
      },
    },
    {
      i: 87,
      j: 0,
      t: 'funcional',
      kind: 'numeric',
      q: 'Um serviço cobra por hora. 2 horas custam R$ 30 e 4 horas custam R$ 60. Quantos reais custam 7 horas?',
      o: [],
      hint: 'Quanto custa 1 hora, se 2 custam R$ 30?',
      n: {
        r: 'Reais em 7 horas',
        d: ['Quanto custa 1 hora, se 2 custam R$ 30?', 'Cada hora custa R$ 15. Faça para 7 horas.'],
        x: [
          '3 horas custam R$ 60 e 5 horas custam R$ 100. Quanto custam 8 horas?',
          '60 ÷ 3 = 20 → 8 × 20 = 160',
          'O preço de uma hora é sempre o mesmo. No gráfico, os pontos ficam numa reta.',
        ],
        p: [
          'grafico',
          'Preço conforme as horas',
          {
            x: [0, 8, 1],
            y: [0, 120, 30],
            i: 2,
            d: 1,
            r: 7,
            lx: 'Horas',
            f: [[(x) => 15 * x, 'reais']],
            p: [
              [2, 30],
              [4, 60],
            ],
          },
        ],
      },
    },
    {
      i: 87,
      j: 0,
      t: 'funcional',
      kind: 'numeric',
      q: 'Um estacionamento cobra R$ 8 pela primeira hora e R$ 3 por hora a mais. Quantos reais custam 5 horas?',
      o: [],
      hint: 'A primeira hora custa R$ 8. Quantas horas a mais são?',
      n: {
        r: 'Reais em 5 horas',
        d: [
          'A primeira hora custa R$ 8. Quantas horas a mais são?',
          'São 4 horas a mais, de R$ 3 cada. Junte com os R$ 8.',
        ],
        x: [
          'Um estacionamento cobra R$ 10 na primeira hora e R$ 4 por hora a mais. Quanto custam 3 horas?',
          '10 + 2 × 4 = 18',
          'A primeira hora tem preço próprio. As outras se repetem.',
        ],
        p: [
          'tabela',
          'Hora por hora',
          {
            i: 1,
            c: ['Horas', 'Conta', 'Total'],
            l: [
              ['1', 'primeira hora', '8'],
              ['2', '8 + 3', '11'],
              ['3', '11 + 3', '14'],
              ['4', '14 + 3', '17'],
              ['5', '17 + 3', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 53,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'Uma entrega de x quilômetros custa f(x)=2x+5 reais. Quanto custa a de 6 km, ou seja, quanto vale f(6)?',
      o: [],
      hint: 'Relacione entrada, saída e domínio antes de interpretar a expressão.',
    },
    {
      i: 53,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'Uma entrega de x quilômetros custa f(x) = 2x + 6 reais. Você pagou R$ 30. De quantos quilômetros foi a entrega?',
      o: [],
      hint: 'Tire a taxa fixa: 30 − 6.',
      n: {
        r: 'Quilômetros',
        d: ['Tire a taxa fixa: 30 − 6.', 'Sobraram R$ 24 para os quilômetros. Cada um custa R$ 2.'],
        x: [
          'Uma corrida custa f(x) = 3x + 5 reais. Você pagou R$ 41. Quantos quilômetros foram?',
          '41 − 5 = 36 → 36 ÷ 3 = 12',
          'Primeiro saia da taxa fixa. Depois divida pelo preço de cada quilômetro.',
        ],
        p: [
          'teste',
          'Teste uma distância',
          {
            l: 'x',
            a: 0,
            z: 20,
            i: 5,
            u: 1,
            w: (x) => x + ' km',
            f: (x) => '2 × ' + x + ' + 6 = R$ ' + (2 * x + 6),
            n: (x) =>
              2 * x + 6 === 30
                ? 'Deu R$ 30.'
                : 2 * x + 6 < 30
                  ? 'Abaixo de R$ 30.'
                  : 'Acima de R$ 30.',
          },
        ],
      },
    },
    {
      i: 53,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'A conta de água custa R$ 40 para quem gasta até 10 m³. Cada m³ acima disso custa R$ 6. Quantos reais paga quem gastou 14 m³?',
      o: [],
      hint: 'Quantos m³ passaram de 10?',
      n: {
        r: 'Conta de água em reais',
        d: ['Quantos m³ passaram de 10?', 'Passaram 4 m³, de R$ 6 cada. Junte com os R$ 40.'],
        x: [
          'A luz custa R$ 50 até 80 kWh e R$ 1 por kWh acima disso. Quanto paga quem gastou 95 kWh?',
          '50 + 15 × 1 = 65',
          'Até o limite, o preço não muda. Depois dele, cada unidade a mais soma.',
        ],
        p: [
          'grafico',
          'O preço muda depois de 10 m³',
          {
            x: [0, 16, 2],
            y: [0, 80, 20],
            i: 8,
            d: 1,
            r: 14,
            lx: 'm³',
            f: [[(x) => (x <= 10 ? 40 : 40 + 6 * (x - 10)), 'reais']],
          },
        ],
      },
    },
    {
      i: 53,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'Um tanque tem 60 litros e perde 4 litros por minuto. Depois de quantos minutos ele fica vazio?',
      o: [],
      hint: 'Em 10 minutos saem 40 litros. Quanto resta?',
      n: {
        r: 'Minutos até esvaziar',
        d: [
          'Em 10 minutos saem 40 litros. Quanto resta?',
          'Restam 20 litros. Quantos minutos eles duram?',
        ],
        x: [
          'Uma vela tem 24 cm e perde 3 cm por hora. Depois de quantas horas ela acaba?',
          '24 ÷ 3 = 8',
          'O zero é o ponto em que a reta encosta no eixo.',
        ],
        p: [
          'grafico',
          'Litros que restam',
          {
            x: [0, 20, 5],
            y: [0, 60, 20],
            i: 0,
            d: 1,
            u: 1,
            lx: 'Minutos',
            f: [[(x) => Math.max(0, 60 - 4 * x), 'litros']],
          },
        ],
      },
    },
    {
      i: 29,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Resolva 3x+5=23. Quanto vale x?',
      o: [],
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
    },
    {
      i: 29,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Três prestações iguais e uma taxa de R$ 15 somam R$ 135. De quantos reais é cada prestação?',
      o: [],
      hint: 'Tire a taxa do total: 135 − 15.',
      n: {
        r: 'Valor da prestação',
        d: ['Tire a taxa do total: 135 − 15.', 'Sobraram R$ 120 para três prestações iguais.'],
        x: [
          'Quatro ingressos iguais e uma taxa de R$ 12 somam R$ 112. Quanto custa cada ingresso?',
          '112 − 12 = 100 → 100 ÷ 4 = 25',
          'O que não se repete sai primeiro. Depois divida o resto.',
        ],
        p: [
          'teste',
          'Teste um valor',
          {
            l: 'Prestação',
            a: 10,
            z: 60,
            d: 5,
            i: 20,
            u: 1,
            w: (x) => 'R$ ' + x,
            f: (x) => '3 × ' + x + ' + 15 = ' + (3 * x + 15),
            n: (x) =>
              3 * x + 15 === 135
                ? 'Deu R$ 135.'
                : 3 * x + 15 < 135
                  ? 'Abaixo de R$ 135.'
                  : 'Acima de R$ 135.',
          },
        ],
      },
    },
    {
      i: 29,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Resolva 5x − 7 = 2x + 8. Quanto vale x?',
      o: [],
      hint: 'Tire 2x dos dois lados. Quanto x sobra na esquerda?',
      n: {
        r: 'Valor de x',
        d: [
          'Tire 2x dos dois lados. Quanto x sobra na esquerda?',
          'Ficou 3x − 7 = 8. Some 7 aos dois lados.',
        ],
        x: [
          'Resolva 4x − 5 = x + 13. Quanto vale x?',
          '3x = 18 → x = 6',
          'Faça a mesma coisa nos dois lados até o x ficar sozinho.',
        ],
        p: [
          'teste',
          'Compare os dois lados',
          {
            l: 'x',
            a: 0,
            z: 10,
            i: 1,
            u: 1,
            f: (x) =>
              '5 × ' + x + ' − 7 = ' + qNum(5 * x - 7) + '<br>2 × ' + x + ' + 8 = ' + (2 * x + 8),
            n: (x) =>
              5 * x - 7 === 2 * x + 8
                ? 'Os dois lados são iguais.'
                : 'Os lados ainda são diferentes.',
          },
        ],
      },
    },
    {
      i: 29,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Um número menos a quarta parte dele dá 36. Qual é o número?',
      o: [],
      hint: 'Se sai uma parte de 4, quantas partes sobram?',
      n: {
        r: 'Número',
        d: [
          'Se sai uma parte de 4, quantas partes sobram?',
          '36 são 3 partes iguais. Quanto vale cada uma? Depois monte as 4.',
        ],
        x: [
          'Um número menos a terça parte dele dá 20. Qual é o número?',
          '20 são 2 partes → 10 cada → 3 × 10 = 30',
          'Pense no número dividido em partes iguais. Uma delas saiu.',
        ],
        p: [
          'partes',
          'O número em 4 partes iguais',
          {
            n: 4,
            i: 3,
            fim: () => 4,
            f: (k) =>
              k === 3
                ? '3 partes juntas valem 36'
                : k === 4
                  ? 'O número inteiro: ' + qResposta()
                  : k + (k === 1 ? ' parte' : ' partes') + ': ' + k * 12,
          },
        ],
      },
    },
    {
      i: 97,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'x+y=16 e x−y=6. Quanto vale x?',
      o: [],
      hint: 'Confira o mesmo par de valores nas duas condições.',
    },
    {
      i: 97,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'Uma sessão vendeu 30 ingressos: inteiras a R$ 20 e meias a R$ 10. Entraram R$ 480. Quantas inteiras foram vendidas?',
      o: [],
      hint: 'Suponha que os 30 fossem meias. Quanto entraria?',
      n: {
        r: 'Inteiras',
        d: [
          'Suponha que os 30 fossem meias. Quanto entraria?',
          'Entrariam R$ 300. Faltam R$ 180. Cada inteira acrescenta R$ 10.',
        ],
        x: [
          'Uma festa vendeu 20 entradas, a R$ 30 e a R$ 20. Entraram R$ 460. Quantas eram de R$ 30?',
          '20 × 20 = 400 → faltam 60 → 60 ÷ 10 = 6',
          'Comece com todas iguais. Cada troca acrescenta a diferença de preço.',
        ],
        p: [
          'teste',
          'Teste um número de inteiras',
          {
            l: 'Inteiras',
            a: 0,
            z: 30,
            i: 10,
            g: 5,
            u: 1,
            f: (x) => x + ' × 20 + ' + (30 - x) + ' × 10 = ' + (300 + 10 * x),
            n: (x) =>
              300 + 10 * x === 480
                ? 'Deu R$ 480.'
                : 300 + 10 * x < 480
                  ? 'Abaixo de R$ 480.'
                  : 'Acima de R$ 480.',
          },
        ],
      },
    },
    {
      i: 97,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'Dois cafés e um pão custam R$ 14. Um café e um pão custam R$ 9. Quantos reais custa o café?',
      o: [],
      hint: 'O que um pedido tem a mais que o outro?',
      n: {
        r: 'Preço do café',
        d: [
          'O que um pedido tem a mais que o outro?',
          'A diferença é um café. Compare R$ 14 com R$ 9.',
        ],
        x: [
          'Três sucos e um bolo custam R$ 27. Dois sucos e um bolo custam R$ 21. Quanto custa o suco?',
          '27 − 21 = 6',
          'O bolo aparece igual nos dois pedidos. A diferença é um suco.',
        ],
        p: [
          'teste',
          'Teste um preço para o café',
          {
            l: 'Café',
            a: 1,
            z: 9,
            i: 2,
            u: 1,
            w: (x) => 'R$ ' + x,
            f: (x) => 'Pão: 9 − ' + x + ' = ' + (9 - x),
            n: (x) =>
              'Dois cafés e um pão: ' + 2 * x + ' + ' + (9 - x) + ' = ' + (x + 9) + ' reais.',
          },
        ],
      },
    },
    {
      i: 97,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'x + y = 10 e x² − y² = 40. Quanto vale x?',
      o: [],
      hint: 'A diferença de quadrados se separa: x² − y² = (x + y) × (x − y).',
      n: {
        r: 'Valor de x',
        d: [
          'A diferença de quadrados se separa: x² − y² = (x + y) × (x − y).',
          '10 × (x − y) = 40, então x − y = 4. Junte com x + y = 10.',
        ],
        x: [
          'x + y = 8 e x² − y² = 16. Quanto vale x?',
          '16 ÷ 8 = 2 → x − y = 2 → x = 5',
          'Divida a diferença dos quadrados pela soma. Sobra a diferença dos números.',
        ],
        p: [
          'teste',
          'Teste x. O y completa 10',
          {
            l: 'x',
            a: 5,
            z: 10,
            i: 5,
            u: 1,
            f: (x) => x + '² − ' + (10 - x) + '² = ' + (x * x - (10 - x) ** 2),
            n: (x) => (x * x - (10 - x) ** 2 === 40 ? 'Deu 40.' : 'Precisa dar 40.'),
          },
        ],
      },
    },
    {
      i: 33,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'Quanto vale 2 elevado a 5?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 33,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'Uma pessoa manda uma mensagem para 3 pessoas novas. Cada uma delas manda para mais 3, e assim por diante. Quantas pessoas novas recebem na quarta rodada?',
      o: [],
      hint: 'Na primeira rodada são 3. Na segunda, 3 × 3.',
      n: {
        r: 'Pessoas na quarta rodada',
        d: [
          'Na primeira rodada são 3. Na segunda, 3 × 3.',
          'Na terceira são 27. Multiplique por 3 mais uma vez.',
        ],
        x: [
          'Cada galho de uma árvore se abre em 2 galhos novos. Começando com 1, quantos há na quinta divisão?',
          '2 × 2 × 2 × 2 × 2 = 32',
          'Cada etapa multiplica a anterior. Por isso cresce tão depressa.',
        ],
        p: [
          'tabela',
          'Rodada por rodada',
          {
            i: 1,
            c: ['Rodada', 'Conta', 'Pessoas novas'],
            l: [
              ['1ª', '3', '3'],
              ['2ª', '3 × 3', '9'],
              ['3ª', '9 × 3', '27'],
              ['4ª', '27 × 3', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 33,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: '2³ × 2⁴ = 2ⁿ. Quanto vale n?',
      o: [],
      hint: '2³ é 2 × 2 × 2. E 2⁴, quantos 2 tem?',
      n: {
        r: 'Expoente',
        d: [
          '2³ é 2 × 2 × 2. E 2⁴, quantos 2 tem?',
          'São três 2 num grupo e quatro no outro. Quantos ao todo?',
        ],
        x: [
          '5² × 5³ = 5ⁿ. Quanto vale n?',
          '(5 × 5) × (5 × 5 × 5) → n = 5',
          'O expoente conta quantas vezes o número aparece. Os dois grupos se juntam.',
        ],
        p: [
          'figura',
          'Conte os 2 da multiplicação',
          {
            v: () =>
              range(7)
                .map(
                  (k) =>
                    qCaixa(28 + 50 * k + (k > 2 ? 14 : 0), 62, 40, 46, qCores[k < 3 ? 0 : 1], 0.2) +
                    qTexto(48 + 50 * k + (k > 2 ? 14 : 0), 91, '2'),
                )
                .join('') +
              qTexto(98, 134, '2³') +
              qTexto(286, 134, '2⁴'),
          },
        ],
      },
    },
    {
      i: 33,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'O Sol fica a uns 150.000.000 km da Terra. Isso se escreve 1,5 × 10ⁿ. Quanto vale n?',
      o: [],
      hint: 'Cada vez que se multiplica por 10, a vírgula anda uma casa para a direita.',
      n: {
        r: 'Expoente do 10',
        d: [
          'Cada vez que se multiplica por 10, a vírgula anda uma casa para a direita.',
          'De 1,5 até 15 é uma casa. Depois ainda há sete zeros.',
        ],
        x: [
          '4.200.000 se escreve 4,2 × 10ⁿ. Quanto vale n?',
          '4,2 → 4.200.000: 6 casas → n = 6',
          'Conte quantas casas a vírgula andou.',
        ],
        p: [
          'teste',
          'Ande com a vírgula',
          {
            l: 'n',
            a: 0,
            z: 9,
            i: 1,
            u: 1,
            f: (x) =>
              '1,5 × 10' +
              [...String(x)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('') +
              ' = ' +
              qNum(1.5 * 10 ** x),
            n: 'A distância é 150.000.000.',
          },
        ],
      },
    },
    {
      i: 106,
      j: 0,
      t: 'radicais',
      kind: 'numeric',
      q: 'Uma sala quadrada tem 81 m² de piso. Quantos metros mede cada lado?',
      o: [],
      hint: 'A área é o lado vezes ele mesmo. Teste 7 × 7.',
      n: {
        r: 'Lado em metros',
        d: [
          'A área é o lado vezes ele mesmo. Teste 7 × 7.',
          '7 × 7 = 49 é pouco. Teste números maiores.',
        ],
        x: [
          'Um terreno quadrado tem 64 m². Quanto mede cada lado?',
          '8 × 8 = 64 → 8 m',
          'Esse número é a raiz quadrada de 64.',
        ],
        p: [
          'figura',
          'Aumente o lado do quadrado',
          {
            l: 'Lado',
            a: 1,
            z: 10,
            i: 3,
            u: 1,
            w: (x) => x + ' m',
            v: (x) =>
              qForma(
                [
                  [200 - 8 * x, 172 - 16 * x],
                  [200 + 8 * x, 172 - 16 * x],
                  [200 + 8 * x, 172],
                  [200 - 8 * x, 172],
                ].join(' '),
              ),
            n: (x) => x + ' × ' + x + ' = ' + x * x + ' m²',
          },
        ],
      },
    },
    {
      i: 106,
      j: 0,
      t: 'radicais',
      kind: 'numeric',
      q: 'A raiz quadrada de 50 fica entre dois números inteiros seguidos. Qual é o menor deles?',
      o: [],
      hint: 'Teste números inteiros vezes eles mesmos: 6 × 6, 7 × 7…',
      n: {
        r: 'Menor dos dois números',
        d: [
          'Teste números inteiros vezes eles mesmos: 6 × 6, 7 × 7…',
          '7 × 7 = 49 e 8 × 8 = 64. Entre quais está o 50?',
        ],
        x: [
          'Entre quais inteiros fica a raiz de 30?',
          '5 × 5 = 25 e 6 × 6 = 36 → entre 5 e 6',
          'Procure os quadrados vizinhos do número.',
        ],
        p: [
          'teste',
          'Teste um número',
          {
            l: 'Número',
            a: 1,
            z: 10,
            i: 3,
            u: 1,
            f: (x) => x + ' × ' + x + ' = ' + x * x,
            n: (x) => (x * x < 50 ? 'Abaixo de 50.' : 'Acima de 50.'),
          },
        ],
      },
    },
    {
      i: 106,
      j: 0,
      t: 'radicais',
      kind: 'numeric',
      q: 'Uma caixa em forma de cubo tem volume de 27 cm³. Quantos centímetros mede cada aresta, ou seja, cada lado?',
      o: [],
      hint: 'O volume é aresta × aresta × aresta. Teste 2.',
      n: {
        r: 'Aresta em cm',
        d: [
          'O volume é aresta × aresta × aresta. Teste 2.',
          '2 × 2 × 2 = 8 é pouco. Teste o próximo.',
        ],
        x: [
          'Um cubo tem volume de 125 cm³. Quanto mede a aresta?',
          '5 × 5 × 5 = 125 → 5 cm',
          'Esse número é a raiz cúbica de 125.',
        ],
        p: [
          'teste',
          'Teste uma aresta',
          {
            l: 'Aresta',
            a: 1,
            z: 6,
            i: 1,
            u: 1,
            w: (x) => x + ' cm',
            f: (x) => x + ' × ' + x + ' × ' + x + ' = ' + x ** 3,
            n: 'O volume precisa dar 27 cm³.',
          },
        ],
      },
    },
    {
      i: 106,
      j: 0,
      t: 'radicais',
      kind: 'numeric',
      q: '√20 × √5 dá um número inteiro. Qual é ele?',
      o: [],
      hint: 'Raiz vezes raiz é a raiz do produto: √(20 × 5).',
      n: {
        r: 'Resultado',
        d: [
          'Raiz vezes raiz é a raiz do produto: √(20 × 5).',
          '20 × 5 = 100. Que número, vezes ele mesmo, dá 100?',
        ],
        x: [
          'Quanto dá √12 × √3?',
          '√(12 × 3) = √36 = 6',
          'Junte tudo debaixo de uma raiz só. Muitas vezes sai um número inteiro.',
        ],
        p: [
          'tabela',
          'Junte as raízes',
          {
            i: 1,
            c: ['Passo', 'Conta', 'Resultado'],
            l: [
              ['Juntar', '√(20 × 5)', '√100'],
              ['Tirar a raiz', '√100', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 57,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'P(x)=x²−5x+6. Quanto vale P(1), ou seja, a conta com x igual a 1?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 57,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'P(x) = x² − 6x + 3. Quanto vale P(−2), ou seja, a conta com x igual a −2?',
      o: [],
      hint: 'Troque o x por −2 nos dois lugares: (−2)² − 6 × (−2) + 3.',
      n: {
        r: 'Valor de P(−2)',
        d: [
          'Troque o x por −2 nos dois lugares: (−2)² − 6 × (−2) + 3.',
          '(−2)² = 4. E −6 × (−2) é positivo ou negativo?',
        ],
        x: [
          'P(x) = x² − 4x + 1. Quanto vale P(−3)?',
          '9 + 12 + 1 = 22',
          'Menos vezes menos dá mais. Por isso as duas primeiras partes ficam positivas.',
        ],
        p: [
          'tabela',
          'Uma parte de cada vez',
          {
            i: 1,
            c: ['Parte', 'Conta', 'Valor'],
            l: [
              ['x²', '(−2) × (−2)', '4'],
              ['−6x', '−6 × (−2)', '12'],
              ['+3', 'não muda', '3'],
              ['P(−2)', '4 + 12 + 3', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 57,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'P(x) = x² − 2x − 8. Que número positivo, no lugar de x, faz P(x) dar zero?',
      o: [],
      hint: 'Teste números no lugar do x. Com 3: 9 − 6 − 8 = −5.',
      n: {
        r: 'Número positivo',
        d: [
          'Teste números no lugar do x. Com 3: 9 − 6 − 8 = −5.',
          'Com 3 dá −5 e com 5 dá 7. O zero está entre eles.',
        ],
        x: [
          'P(x) = x² − x − 6. Que número positivo faz P(x) dar zero?',
          'P(3) = 9 − 3 − 6 = 0',
          'Quando a curva encosta no eixo horizontal, o valor é zero.',
        ],
        p: [
          'grafico',
          'Procure onde a curva toca o zero',
          {
            x: [-4, 6, 1],
            y: [-10, 20, 5],
            i: 0,
            d: 1,
            u: 1,
            lx: 'x',
            f: [[(x) => x * x - 2 * x - 8, 'P(x)']],
          },
        ],
      },
    },
    {
      i: 57,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'O lucro de uma banca, em reais, é P(x) = −x² + 10x − 16, em que x é o preço cobrado. Que preço dá o maior lucro?',
      o: [],
      hint: 'O lucro é zero com x = 2 e com x = 8. O maior valor fica entre os dois.',
      n: {
        r: 'Preço com o maior lucro',
        d: [
          'O lucro é zero com x = 2 e com x = 8. O maior valor fica entre os dois.',
          'A curva sobe e desce igual dos dois lados. Que número está no meio de 2 e 8?',
        ],
        x: [
          'O lucro é zero com preço 3 e com preço 11. Que preço dá o maior lucro, se a curva é igual dos dois lados?',
          '(3 + 11) ÷ 2 = 7',
          'O ponto mais alto fica bem no meio dos dois zeros.',
        ],
        p: [
          'grafico',
          'Lucro conforme o preço',
          {
            x: [0, 10, 1],
            y: [-16, 12, 4],
            i: 1,
            d: 1,
            u: 1,
            lx: 'Preço',
            f: [[(x) => -x * x + 10 * x - 16, 'lucro']],
          },
        ],
      },
    },
    {
      i: 61,
      j: 0,
      t: 'recorrencia',
      kind: 'numeric',
      q: 'Um auditório tem 5 lugares na primeira fila. Cada fila tem 3 lugares a mais que a anterior. Quantos lugares tem a décima fila?',
      o: [],
      hint: 'Da 1ª até a 10ª fila há 9 aumentos.',
      n: {
        r: 'Lugares na décima fila',
        d: [
          'Da 1ª até a 10ª fila há 9 aumentos.',
          'Cada aumento é de 3 lugares. Junte os 9 aumentos aos 5 do começo.',
        ],
        x: [
          'Uma escada de caixas tem 4 caixas no topo e 2 a mais por linha. Quantas há na oitava linha?',
          '4 + 7 × 2 = 18',
          'Da primeira à oitava são 7 aumentos, um a menos que o número da linha.',
        ],
        v: [5, 3],
      },
    },
    {
      i: 61,
      j: 0,
      t: 'recorrencia',
      kind: 'numeric',
      q: 'Numa progressão aritmética (PA), soma-se sempre o mesmo número. Uma PA começa em 40 e soma −4 a cada termo. Qual é o décimo termo?',
      o: [],
      hint: 'Os primeiros termos são 40, 36, 32… Quantas vezes você tira 4 até o décimo?',
      n: {
        r: 'Décimo termo',
        d: [
          'Os primeiros termos são 40, 36, 32… Quantas vezes você tira 4 até o décimo?',
          'São 9 vezes. Quanto é 9 × 4? Tire de 40.',
        ],
        x: [
          'Uma PA começa em 50 e soma −6 a cada termo. Qual é o sexto termo?',
          '50 − 5 × 6 = 20',
          'Somar um número negativo é tirar. Até o sexto termo são 5 passos.',
        ],
        p: [
          'tabela',
          'Termos da PA',
          {
            i: 1,
            c: ['Termo', 'Conta', 'Valor'],
            l: [
              ['1º', 'começo', '40'],
              ['4º', '40 − 3 × 4', '28'],
              ['7º', '40 − 6 × 4', '16'],
              ['10º', '40 − 9 × 4', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 61,
      j: 0,
      t: 'recorrencia',
      kind: 'numeric',
      q: 'Numa PA, soma-se sempre o mesmo número. O terceiro termo é 11 e o quinto é 19. Qual é o primeiro?',
      o: [],
      hint: 'Do terceiro ao quinto termo são 2 passos. Quanto subiu?',
      n: {
        r: 'Primeiro termo',
        d: [
          'Do terceiro ao quinto termo são 2 passos. Quanto subiu?',
          'Subiu 8 em 2 passos, então cada passo vale 4. Volte 2 passos a partir do 11.',
        ],
        x: [
          'Numa PA, o segundo termo é 9 e o quarto é 19. Qual é o primeiro?',
          '19 − 9 = 10 → passo 5 → 9 − 5 = 4',
          'Divida a subida pelo número de passos. Depois volte até o começo.',
        ],
        p: [
          'teste',
          'Teste um passo',
          {
            l: 'Passo',
            a: 1,
            z: 8,
            i: 1,
            r: 4,
            f: (x) => '11 + ' + x + ' + ' + x + ' = ' + (11 + 2 * x),
            n: (x) =>
              11 + 2 * x === 19
                ? 'Chegou ao quinto termo. Agora volte do terceiro ao primeiro.'
                : 'O quinto termo é 19.',
          },
        ],
      },
    },
    {
      i: 61,
      j: 0,
      t: 'recorrencia',
      kind: 'numeric',
      q: 'Você guarda R$ 20 em janeiro. A cada mês, guarda R$ 5 a mais que no mês anterior. Quantos reais guarda em dezembro?',
      o: [],
      hint: 'De janeiro a dezembro, quantas vezes o valor aumenta?',
      n: {
        r: 'Reais em dezembro',
        d: [
          'De janeiro a dezembro, quantas vezes o valor aumenta?',
          'São 11 aumentos de R$ 5. Junte com os R$ 20.',
        ],
        x: [
          'Você guarda R$ 10 em março e R$ 4 a mais por mês. Quanto guarda em setembro?',
          '10 + 6 × 4 = 34',
          'De março a setembro são 6 aumentos.',
        ],
        p: [
          'grafico',
          'Quanto você guarda em cada mês',
          {
            x: [1, 12, 1],
            y: [0, 80, 20],
            i: 1,
            d: 1,
            r: 12,
            lx: 'Mês',
            p: [
              [1, 20],
              [2, 25],
              [3, 30],
              [4, 35],
              [5, 40],
              [6, 45],
              [7, 50],
              [8, 55],
              [9, 60],
              [10, 65],
              [11, 70],
              [12, 75],
            ],
            f: [[(x) => 15 + 5 * x, 'reais']],
          },
        ],
      },
    },
    {
      i: 65,
      j: 0,
      t: 'inducao',
      kind: 'numeric',
      q: 'Some os 7 primeiros números ímpares: 1 + 3 + 5 + ... A soma de n ímpares dá n × n. Quanto dá aqui?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 65,
      j: 0,
      t: 'inducao',
      kind: 'numeric',
      q: 'Some os números de 1 a 20: 1 + 2 + 3 + … + 20. Quanto dá?',
      o: [],
      hint: 'Junte o primeiro com o último: 1 + 20. Depois 2 + 19.',
      n: {
        r: 'Soma de 1 a 20',
        d: [
          'Junte o primeiro com o último: 1 + 20. Depois 2 + 19.',
          'Cada par soma 21. Quantos pares dá para formar com 20 números?',
        ],
        x: [
          'Quanto dá 1 + 2 + 3 + … + 10?',
          '5 pares × 11 = 55',
          'O primeiro e o último somam 11. O segundo e o penúltimo também.',
        ],
        p: [
          'teste',
          'Forme pares das pontas para o meio',
          {
            l: 'Pares',
            a: 1,
            z: 10,
            i: 1,
            r: 10,
            f: (x) => x + ' + ' + (21 - x) + ' = 21',
            n: (x) => (x === 1 ? 'Já formou 1 par.' : 'Já formou ' + x + ' pares.'),
          },
        ],
      },
    },
    {
      i: 65,
      j: 0,
      t: 'inducao',
      kind: 'numeric',
      q: 'Palitos formam quadrados em fila, e cada quadrado aproveita um lado do anterior. Um quadrado usa 4 palitos, dois usam 7 e três usam 10. Quantos palitos usam 20 quadrados?',
      o: [],
      hint: 'Depois do primeiro, cada quadrado acrescenta quantos palitos?',
      n: {
        r: 'Palitos em 20 quadrados',
        d: [
          'Depois do primeiro, cada quadrado acrescenta quantos palitos?',
          'São 4 no primeiro e 3 em cada um dos outros 19.',
        ],
        x: [
          'Palitos formam triângulos em fila: 3, 5, 7… Quantos palitos usam 10 triângulos?',
          '3 + 9 × 2 = 21',
          'O primeiro usa 3. Cada novo aproveita um lado e acrescenta 2.',
        ],
        p: [
          'figura',
          'Monte a fila de quadrados',
          {
            l: 'Quadrados',
            a: 1,
            z: 6,
            i: 1,
            r: 6,
            v: (x) =>
              range(x)
                .map(
                  (k) =>
                    line(40 + 52 * k, 70, 88 + 52 * k, 70, qCores[0], 5) +
                    line(40 + 52 * k, 122, 88 + 52 * k, 122, qCores[0], 5) +
                    line(90 + 52 * k, 74, 90 + 52 * k, 118, qCores[1], 5),
                )
                .join('') + line(38, 74, 38, 118, qCores[2], 5),
            n: (x) =>
              x === 1 ? '1 quadrado: 4 palitos.' : x + ' quadrados: ' + (3 * x + 1) + ' palitos.',
          },
        ],
      },
    },
    {
      i: 65,
      j: 0,
      t: 'inducao',
      kind: 'numeric',
      q: 'Uma progressão geométrica (PG) multiplica sempre pelo mesmo número. Uma PG começa em 3 e dobra a cada termo. Qual é o oitavo termo?',
      o: [],
      hint: 'Escreva os termos: 3, 6, 12, 24…',
      n: {
        r: 'Oitavo termo',
        d: ['Escreva os termos: 3, 6, 12, 24…', 'O quinto termo é 48. Dobre mais 3 vezes.'],
        x: [
          'Uma PG começa em 2 e triplica a cada termo. Qual é o quinto termo?',
          '2, 6, 18, 54, 162 → 162',
          'Até o quinto termo você multiplica 4 vezes por 3.',
        ],
        p: [
          'tabela',
          'Dobre a cada termo',
          {
            i: 1,
            c: ['Termo', 'Conta', 'Valor'],
            l: [
              ['5º', '3 × 2 × 2 × 2 × 2', '48'],
              ['6º', '48 × 2', '96'],
              ['7º', '96 × 2', '192'],
              ['8º', '192 × 2', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 37,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um triângulo tem ângulos de 40° e 65°. Quanto mede o terceiro?',
      o: [],
      hint: 'Os três ângulos de um triângulo somam 180°. Some os dois que você conhece.',
      n: {
        r: 'Terceiro ângulo',
        d: [
          'Os três ângulos de um triângulo somam 180°. Some os dois que você conhece.',
          '40 + 65 = 105. Quanto falta para 180?',
        ],
        x: [
          'Um triângulo tem ângulos de 50° e 72°. Quanto mede o terceiro?',
          '180 − 50 − 72 = 58°',
          'Os três juntos formam meia volta, que tem 180°.',
        ],
        v: [40, 65],
      },
    },
    {
      i: 37,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um triângulo tem dois lados iguais. O ângulo entre eles mede 40°. Quantos graus mede cada um dos outros dois ângulos?',
      o: [],
      hint: 'Os três ângulos somam 180°. Tire os 40°.',
      n: {
        r: 'Cada ângulo igual',
        d: ['Os três ângulos somam 180°. Tire os 40°.', 'Sobram 140° para dois ângulos iguais.'],
        x: [
          'Um triângulo com dois lados iguais tem 100° entre eles. Quanto mede cada um dos outros?',
          '180 − 100 = 80 → 80 ÷ 2 = 40°',
          'Lados iguais têm ângulos iguais em frente a eles.',
        ],
        p: [
          'figura',
          'Dois lados iguais',
          {
            v: () =>
              qForma('200,15 145,160 255,160', qCores[0]) +
              qTexto(200, 60, '40°') +
              qTexto(168, 150, qResposta() + (S.fim ? '°' : '')) +
              qTexto(232, 150, qResposta() + (S.fim ? '°' : '')),
            p: ['Sobram 180 − 40 = 140°.', 'São dois ângulos iguais: 140 ÷ 2.'],
          },
        ],
      },
    },
    {
      i: 37,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Duas ruas retas se cruzam. Um dos ângulos mede 125°. Quantos graus mede o ângulo ao lado dele?',
      o: [],
      hint: 'Os dois ângulos, um ao lado do outro, formam uma linha reta. Quantos graus ela tem?',
      n: {
        r: 'Ângulo ao lado',
        d: [
          'Os dois ângulos, um ao lado do outro, formam uma linha reta. Quantos graus ela tem?',
          'Uma linha reta tem 180°. Quanto falta de 125 até 180?',
        ],
        x: [
          'Duas retas se cruzam e formam um ângulo de 70°. Quanto mede o ângulo ao lado?',
          '180 − 70 = 110°',
          'Juntos, eles completam meia volta.',
        ],
        p: [
          'figura',
          'O cruzamento',
          {
            v: () =>
              line(40, 110, 360, 110, qCores[4], 7) +
              line(
                200 - 60,
                110 + 60 * Math.tan((55 * Math.PI) / 180) * 0.6,
                200 + 75,
                110 - 75 * Math.tan((55 * Math.PI) / 180) * 0.9,
                qCores[0],
                7,
              ) +
              qTexto(168, 95, '125°') +
              qTexto(252, 98, qResposta() + (S.fim ? '°' : '')),
          },
        ],
      },
    },
    {
      i: 37,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um relógio marca 4 horas em ponto. Quantos graus tem o menor ângulo entre os ponteiros?',
      o: [],
      hint: 'A volta inteira tem 360° e 12 números. Quantos graus há entre dois números seguidos?',
      n: {
        r: 'Ângulo em graus',
        d: [
          'A volta inteira tem 360° e 12 números. Quantos graus há entre dois números seguidos?',
          'São 30° de um número ao outro. Do 12 ao 4 são 4 espaços.',
        ],
        x: [
          'Um relógio marca 5 horas em ponto. Qual é o menor ângulo entre os ponteiros?',
          '5 × 30 = 150°',
          'Cada hora vale 360 ÷ 12 = 30 graus.',
        ],
        p: [
          'figura',
          'Mude a hora',
          {
            l: 'Hora',
            a: 1,
            z: 6,
            i: 1,
            r: 4,
            v: (x) =>
              qRoda(200, 95, 80, qCores[4]) +
              range(12)
                .map((k) =>
                  qTexto(
                    200 + 66 * Math.sin((k * Math.PI) / 6),
                    100 - 66 * Math.cos((k * Math.PI) / 6),
                    k || 12,
                  ),
                )
                .join('') +
              line(200, 95, 200, 42, qCores[0], 5) +
              line(
                200,
                95,
                200 + 36 * Math.sin((x * Math.PI) / 6),
                95 - 36 * Math.cos((x * Math.PI) / 6),
                qCores[2],
                7,
              ),
            n: (x) =>
              x === 1
                ? '1 espaço de 30° entre os ponteiros.'
                : x + ' espaços de 30° entre os ponteiros.',
          },
        ],
      },
    },
    {
      i: 397,
      j: 0,
      t: 'poligonos',
      kind: 'numeric',
      q: 'Um polígono convexo tem 8 lados. De um canto só, trace uma reta até cada um dos outros cantos. Em quantos triângulos ele fica dividido?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 398,
      j: 0,
      t: 'poligonos',
      kind: 'numeric',
      q: 'Quantos graus somam os ângulos internos de um polígono convexo de 5 lados?',
      o: [],
      hint: 'De um canto só, trace retas até os outros. Em quantos triângulos ele se divide?',
      n: {
        r: 'Soma em graus',
        d: [
          'De um canto só, trace retas até os outros. Em quantos triângulos ele se divide?',
          'São 3 triângulos. Cada um tem 180°.',
        ],
        x: [
          'Quanto somam os ângulos internos de um polígono convexo de 7 lados?',
          '5 triângulos × 180 = 900°',
          'O número de triângulos é sempre 2 a menos que o de lados.',
        ],
        p: [
          'figura',
          'Divida em triângulos',
          {
            l: 'Lados',
            a: 3,
            z: 7,
            i: 3,
            r: 5,
            v: (n) => {
              const p = range(n).map((k) => [
                200 + 82 * Math.sin((k * 2 * Math.PI) / n),
                97 - 82 * Math.cos((k * 2 * Math.PI) / n),
              ])
              return (
                qForma(p.map((a) => a.map((x) => x.toFixed(1)).join(',')).join(' ')) +
                p
                  .slice(2, n - 1)
                  .map((a) => line(p[0][0], p[0][1], a[0], a[1], qCores[2], 3))
                  .join('')
              )
            },
            n: (n) => n + ' lados: ' + (n - 2) + (n === 3 ? ' triângulo.' : ' triângulos.'),
          },
        ],
      },
    },
    {
      i: 399,
      j: 0,
      t: 'poligonos',
      kind: 'numeric',
      q: 'Quantas diagonais tem um polígono de 6 lados? Diagonal liga dois cantos que não são vizinhos.',
      o: [],
      hint: 'De cada canto saem 3 diagonais: para todos, menos ele mesmo e os 2 vizinhos.',
      n: {
        r: 'Diagonais',
        d: [
          'De cada canto saem 3 diagonais: para todos, menos ele mesmo e os 2 vizinhos.',
          '6 cantos × 3 = 18. Cada diagonal tem 2 pontas. O que isso faz com a conta?',
        ],
        x: [
          'Quantas diagonais tem um polígono de 5 lados?',
          '5 × 2 = 10 → 10 ÷ 2 = 5',
          'De cada canto saem 2. Cada uma aparece nas contas de dois cantos.',
        ],
        p: [
          'figura',
          'Trace as diagonais de cada canto',
          {
            l: 'Cantos usados',
            a: 0,
            z: 6,
            i: 0,
            r: 6,
            v: (x) => {
              const p = range(6).map((k) => [
                200 + 84 * Math.cos((k * Math.PI) / 3),
                95 + 84 * Math.sin((k * Math.PI) / 3),
              ])
              return (
                qForma(p.map((a) => a.map((v) => v.toFixed(1)).join(',')).join(' '), qCores[4]) +
                range(x)
                  .map((k) =>
                    [2, 3, 4]
                      .map((d) =>
                        line(
                          p[k][0],
                          p[k][1],
                          p[(k + d) % 6][0],
                          p[(k + d) % 6][1],
                          qCores[2],
                          2.5,
                        ),
                      )
                      .join(''),
                  )
                  .join('') +
                p.map(([a, b], k) => qPonto(a, b, 7, k < x ? qCores[2] : qCores[0])).join('')
              )
            },
            n: 'Conte os riscos rosa. Os lados não entram.',
          },
        ],
      },
    },
    {
      i: 400,
      j: 0,
      t: 'poligonos',
      kind: 'numeric',
      q: 'Cada ângulo de um hexágono regular mede 120°. Quantos hexágonos iguais cabem em volta de um ponto, sem sobrar espaço?',
      o: [],
      hint: 'Em volta de um ponto há 360°.',
      n: {
        r: 'Hexágonos em volta do ponto',
        d: ['Em volta de um ponto há 360°.', 'Quantos ângulos de 120° cabem em 360°?'],
        x: [
          'Quantos quadrados iguais cabem em volta de um ponto, sem sobrar espaço?',
          '360 ÷ 90 = 4',
          'Se a divisão de 360 pelo ângulo é exata, as peças fecham o ponto.',
        ],
        p: [
          'figura',
          'Junte hexágonos em volta do ponto',
          {
            l: 'Hexágonos',
            a: 0,
            z: 3,
            i: 0,
            u: 1,
            v: (x) =>
              range(x)
                .map((k) => {
                  const g = Math.PI / 6 + (k * 2 * Math.PI) / 3,
                    X = 200 + 46 * Math.cos(g),
                    Y = 95 + 46 * Math.sin(g)
                  return qForma(
                    range(6)
                      .map(
                        (j) =>
                          (X + 46 * Math.cos(Math.PI / 6 + (j * Math.PI) / 3)).toFixed(1) +
                          ',' +
                          (Y + 46 * Math.sin(Math.PI / 6 + (j * Math.PI) / 3)).toFixed(1),
                      )
                      .join(' '),
                    qCores[k],
                  )
                })
                .join('') + qPonto(200, 95, 7),
            n: (x) => 'Já ocupou ' + 120 * x + '° de 360°.',
          },
        ],
      },
    },
    {
      i: 45,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'A área de um círculo é π × raio × raio. Com raio 5, que número fica multiplicando o π?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 45,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'Uma roda tem raio de 30 cm. Use π = 3,14. Quantos centímetros ela anda em uma volta completa?',
      o: [],
      hint: 'Em uma volta, a roda anda o tamanho do contorno dela: 2 × π × raio.',
      n: {
        r: 'Centímetros em uma volta',
        d: [
          'Em uma volta, a roda anda o tamanho do contorno dela: 2 × π × raio.',
          '2 × 30 = 60. Multiplique por 3,14.',
        ],
        x: [
          'Um prato tem raio de 10 cm. Com π = 3,14, quanto mede a volta dele?',
          '2 × 3,14 × 10 = 62,8 cm',
          'O contorno mede um pouco mais que 3 diâmetros.',
        ],
        p: [
          'figura',
          'Role a roda',
          {
            l: 'Quartos de volta',
            a: 0,
            z: 4,
            i: 0,
            r: 4,
            v: (x) => {
              const X = 60 + 65 * x,
                g = (x * Math.PI) / 2
              return (
                line(20, 146, 380, 146, qCores[4], 4) +
                line(60, 146, X, 146, qCores[2], 7) +
                qRoda(X, 104, 41, qCores[0]) +
                line(X, 104, X - 41 * Math.sin(g), 104 + 41 * Math.cos(g), qCores[2], 4)
              )
            },
            n: (x) =>
              x === 4
                ? 'Uma volta: o traço rosa tem o tamanho do contorno.'
                : 'O traço rosa mostra quanto a roda andou.',
          },
        ],
      },
    },
    {
      i: 45,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'Uma pizza tem diâmetro de 40 cm. A área de um círculo é π × raio × raio. Que número fica multiplicando o π?',
      o: [],
      hint: 'O diâmetro atravessa o círculo inteiro. Qual é o raio?',
      n: {
        r: 'Número antes do π',
        d: ['O diâmetro atravessa o círculo inteiro. Qual é o raio?', 'O raio é 20. Faça 20 × 20.'],
        x: [
          'Um círculo tem diâmetro de 12 cm. Que número multiplica o π na área?',
          '12 ÷ 2 = 6 → 6 × 6 = 36',
          'Ache o raio antes. Ele é metade do diâmetro.',
        ],
        p: [
          'figura',
          'Do diâmetro ao raio',
          {
            v: () =>
              qRoda(200, 95, 82, qCores[3]) +
              line(118, 95, 282, 95, qCores[4], 3) +
              line(200, 95, 282, 95, qCores[2], 6) +
              qPonto(200, 95, 6) +
              qTexto(160, 86, '40 cm') +
              qTexto(241, 86, 'raio'),
            p: ['Raio: 40 ÷ 2 = 20 cm.', 'Área: π × 20 × 20.'],
          },
        ],
      },
    },
    {
      i: 45,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'Um disco de raio 6 cm tem um furo redondo no centro, de raio 3 cm. A área que sobra é um número vezes π. Que número é esse?',
      o: [],
      hint: 'Ache o número do disco inteiro: 6 × 6. Depois o do furo: 3 × 3.',
      n: {
        r: 'Número antes do π',
        d: [
          'Ache o número do disco inteiro: 6 × 6. Depois o do furo: 3 × 3.',
          'São 36 e 9. O furo sai do disco.',
        ],
        x: [
          'Um disco de raio 5 tem um furo de raio 2. A área que sobra é quantas vezes π?',
          '25 − 4 = 21',
          'Ache a área dos dois círculos inteiros. Só depois tire uma da outra.',
        ],
        p: [
          'figura',
          'O disco e o furo',
          {
            v: () =>
              qRoda(200, 95, 84, qCores[0]) +
              '<circle cx="200" cy="95" r="42" fill="#ffffff" stroke="' +
              qCores[2] +
              '" stroke-width="3"/>' +
              line(200, 95, 284, 95, qCores[0], 3) +
              line(200, 95, 200, 53, qCores[2], 3) +
              qTexto(262, 88, '6 cm') +
              qTexto(178, 78, '3 cm'),
            p: ['Disco inteiro: 6 × 6 = 36.', 'Furo: 3 × 3 = 9.', 'O que sobra: 36 − 9.'],
          },
        ],
      },
    },
    {
      i: 41,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Um cabo vai do alto de um poste de 15 m até o chão, a 20 m do pé do poste. Quantos metros mede o cabo esticado?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 41,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Uma escada de 10 m está apoiada numa parede. O pé dela fica a 6 m da parede. A que altura ela chega, em metros?',
      o: [],
      hint: 'A escada é o lado maior: altura² + 6² = 10².',
      n: {
        r: 'Altura em metros',
        d: [
          'A escada é o lado maior: altura² + 6² = 10².',
          '100 − 36 = 64. Que número, vezes ele mesmo, dá 64?',
        ],
        x: [
          'Uma rampa de 13 m avança 12 m no chão. Que altura ela alcança?',
          '169 − 144 = 25 → 5 m',
          'O quadrado do lado maior é a soma dos outros dois quadrados.',
        ],
        p: [
          'figura',
          'A escada e a parede',
          {
            v: () =>
              line(120, 160, 300, 160, qCores[4], 5) +
              line(120, 15, 120, 160, qCores[4], 7) +
              line(120, 45, 206, 160, qCores[0], 6) +
              qTexto(163, 181, '6 m') +
              qTexto(182, 100, '10 m', 'start') +
              qTexto(108, 105, qResposta() + (S.fim ? ' m' : ''), 'end'),
            p: ['10 × 10 = 100 e 6 × 6 = 36.', '100 − 36 = 64.', 'A altura é a raiz de 64.'],
          },
        ],
      },
    },
    {
      i: 41,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Uma tela tem 80 cm de largura e 60 cm de altura. Quantos centímetros mede a diagonal?',
      o: [],
      hint: 'Diagonal² = 80² + 60². Quanto é 80 × 80?',
      n: {
        r: 'Diagonal em cm',
        d: [
          'Diagonal² = 80² + 60². Quanto é 80 × 80?',
          '6.400 + 3.600 = 10.000. Tire a raiz quadrada.',
        ],
        x: [
          'Um portão tem 120 cm por 90 cm. Quanto mede a diagonal?',
          '14.400 + 8.100 = 22.500 → 150 cm',
          'A diagonal é o lado maior de um triângulo com ângulo reto.',
        ],
        p: [
          'figura',
          'A tela e a diagonal',
          {
            v: () =>
              qForma('92,12 308,12 308,162 92,162', qCores[0]) +
              line(92, 162, 308, 12, qCores[2], 5) +
              qTexto(200, 183, '80 cm') +
              qTexto(317, 92, '60 cm', 'start'),
            p: [
              '80 × 80 = 6.400 e 60 × 60 = 3.600.',
              '6.400 + 3.600 = 10.000.',
              'A diagonal é a raiz de 10.000.',
            ],
          },
        ],
      },
    },
    {
      i: 41,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Uma praça quadrada tem 10 m de lado. A diagonal fica entre dois números inteiros de metros seguidos. Qual é o menor deles?',
      o: [],
      hint: 'Diagonal² = 10² + 10². Quanto dá?',
      n: {
        r: 'Menor dos dois números',
        d: ['Diagonal² = 10² + 10². Quanto dá?', 'Dá 200. Teste 13 × 13, 14 × 14 e 15 × 15.'],
        x: [
          'Um quadrado tem 5 m de lado. Entre quais inteiros fica a diagonal?',
          '25 + 25 = 50 → 7² = 49 e 8² = 64 → entre 7 e 8',
          'Quando a raiz não é exata, procure os quadrados vizinhos.',
        ],
        p: [
          'teste',
          'Teste uma medida',
          {
            l: 'Diagonal',
            a: 10,
            z: 20,
            i: 11,
            u: 1,
            w: (x) => x + ' m',
            f: (x) => x + ' × ' + x + ' = ' + x * x,
            n: (x) => (x * x < 200 ? 'Abaixo de 200.' : 'Acima de 200.'),
          },
        ],
      },
    },
    {
      i: 78,
      j: 0,
      t: 'trigonometria',
      kind: 'numeric',
      q: 'Num triângulo retângulo, os lados medem 3, 4 e 5. O seno é o lado em frente ao ângulo dividido pelo lado maior. Qual é o seno do ângulo em frente ao lado 3?',
      o: [],
      hint: 'Qual é o lado maior do triângulo?',
      n: {
        r: 'Seno do ângulo',
        d: [
          'Qual é o lado maior do triângulo?',
          'O lado maior é 5 e o que fica em frente ao ângulo é 3. Divida.',
        ],
        x: [
          'Num triângulo de lados 6, 8 e 10, qual é o seno do ângulo em frente ao lado 8?',
          '8/10 = 4/5',
          'O seno compara o lado em frente ao ângulo com o lado maior.',
        ],
        p: [
          'figura',
          'O ângulo e os lados',
          {
            v: () =>
              qForma('110,160 290,160 290,25', qCores[0]) +
              qTexto(200, 181, '4') +
              qTexto(300, 98, '3', 'start') +
              qTexto(188, 84, '5') +
              qPonto(110, 160, 8) +
              qTexto(96, 148, 'ângulo'),
            n: 'O ângulo marcado fica em frente ao lado 3.',
          },
        ],
        fr: 1,
      },
    },
    {
      i: 78,
      j: 0,
      t: 'trigonometria',
      kind: 'numeric',
      q: 'Num triângulo retângulo, os lados menores medem 5 e 12. Qual é o seno do ângulo em frente ao lado 5?',
      o: [],
      hint: 'Ache o lado maior: 5² + 12² = 25 + 144.',
      n: {
        r: 'Seno do ângulo',
        d: [
          'Ache o lado maior: 5² + 12² = 25 + 144.',
          'Dá 169, que é 13 × 13. Divida o lado em frente ao ângulo por 13.',
        ],
        x: [
          'Num triângulo retângulo de lados menores 7 e 24, qual é o seno do ângulo em frente ao 7?',
          '49 + 576 = 625 = 25² → 7/25',
          'Primeiro ache o lado maior com os quadrados.',
        ],
        p: [
          'figura',
          'Falta o lado maior',
          {
            v: () =>
              qForma('60,150 340,150 340,35', qCores[0]) +
              qTexto(200, 172, '12') +
              qTexto(350, 98, '5', 'start') +
              qPonto(60, 150, 8),
            p: ['Lado maior²: 25 + 144 = 169.', 'Lado maior: 13.', 'Seno: 5 dividido por 13.'],
          },
        ],
        fr: 1,
      },
    },
    {
      i: 78,
      j: 0,
      t: 'trigonometria',
      kind: 'numeric',
      q: 'Uma rampa tem 8 m de comprimento e faz 30° com o chão. O seno de 30° é 1/2. Que altura ela alcança, em metros?',
      o: [],
      hint: 'O seno é a altura dividida pela rampa: altura ÷ 8 = 1/2.',
      n: {
        r: 'Altura em metros',
        d: [
          'O seno é a altura dividida pela rampa: altura ÷ 8 = 1/2.',
          'Que número, dividido por 8, dá 1/2?',
        ],
        x: [
          'Uma escada de 6 m faz 30° com o chão. Que altura ela alcança?',
          '6 × 1/2 = 3 m',
          'Com 30°, a altura é sempre metade do comprimento.',
        ],
        p: [
          'figura',
          'A rampa de 30°',
          {
            v: () =>
              qForma('70,155 330,155 330,5', qCores[1]) +
              qTexto(190, 72, '8 m') +
              qTexto(118, 148, '30°') +
              qTexto(340, 88, qResposta() + (S.fim ? ' m' : ''), 'start'),
            p: ['Altura ÷ 8 = 1/2.', 'Altura = 8 × 1/2.'],
          },
        ],
      },
    },
    {
      i: 78,
      j: 0,
      t: 'trigonometria',
      kind: 'numeric',
      q: 'Num triângulo retângulo de lados 8, 15 e 17, o cosseno é o lado encostado no ângulo dividido pelo lado maior. Qual é o cosseno do ângulo em frente ao lado 8?',
      o: [],
      hint: 'O ângulo fica em frente ao 8. Que lado menor encosta nele?',
      n: {
        r: 'Cosseno do ângulo',
        d: [
          'O ângulo fica em frente ao 8. Que lado menor encosta nele?',
          'O lado 15 encosta no ângulo. O lado maior é 17.',
        ],
        x: [
          'Num triângulo de lados 3, 4 e 5, qual é o cosseno do ângulo em frente ao lado 3?',
          '4/5',
          'O lado 4 encosta no ângulo e o 5 é o maior.',
        ],
        p: [
          'figura',
          'O ângulo e os lados',
          {
            v: () =>
              qForma('60,150 340,150 340,15', qCores[0]) +
              qTexto(200, 172, '15') +
              qTexto(350, 88, '8', 'start') +
              qTexto(188, 72, '17') +
              qPonto(60, 150, 8),
            n: 'O ângulo marcado fica em frente ao lado 8.',
          },
        ],
        fr: 1,
      },
    },
    {
      i: 153,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Um bloco tem 5 cubinhos de comprimento, 2 de largura e 2 de altura, sem vazios. Quantos cubinhos há?',
      o: [],
      hint: 'Diferencie cubos, faces e vistas; confira o que pode ficar escondido.',
    },
    {
      i: 153,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Um bloco de 5 por 3 por 2 cubinhos perdeu os 4 cubinhos dos cantos de cima. Quantos ficaram?',
      o: [],
      hint: 'Conte o bloco inteiro: 5 × 3 × 2.',
      n: {
        r: 'Cubinhos que ficaram',
        d: ['Conte o bloco inteiro: 5 × 3 × 2.', 'São 30 cubinhos. Tire os 4 cantos.'],
        x: [
          'Um bloco de 4 por 4 por 2 perdeu 3 cubinhos. Quantos ficaram?',
          '4 × 4 × 2 = 32 → 32 − 3 = 29',
          'Conte tudo e tire o que saiu.',
        ],
        p: [
          'tabela',
          'Camada por camada',
          {
            i: 1,
            c: ['Camada', 'Conta', 'Cubinhos'],
            l: [
              ['de baixo', '5 × 3', '15'],
              ['de cima', '15 − 4', '11'],
              ['as duas', '15 + 11', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 153,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Quantos cubinhos de 1 cm de aresta cabem num cubo de 4 cm de aresta?',
      o: [],
      hint: 'Uma camada tem 4 × 4 cubinhos.',
      n: {
        r: 'Cubinhos',
        d: [
          'Uma camada tem 4 × 4 cubinhos.',
          'São 16 por camada. Quantas camadas cabem na altura de 4 cm?',
        ],
        x: [
          'Quantos cubinhos de 1 cm cabem num cubo de 5 cm de aresta?',
          '5 × 5 × 5 = 125',
          'Conte uma camada e multiplique pelo número de camadas.',
        ],
        p: [
          'tabela',
          'Encha o cubo por camadas',
          {
            i: 1,
            c: ['Camadas', 'Conta', 'Cubinhos'],
            l: [
              ['1', '4 × 4', '16'],
              ['2', '16 + 16', '32'],
              ['3', '32 + 16', '48'],
              ['4', '48 + 16', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 153,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Um cubo feito de 3 × 3 × 3 cubinhos é pintado por fora. Quantos cubinhos ficam sem tinta nenhuma?',
      o: [],
      hint: 'Todo cubinho de fora recebe tinta. Tire a camada de fora.',
      n: {
        r: 'Cubinhos sem tinta',
        d: [
          'Todo cubinho de fora recebe tinta. Tire a camada de fora.',
          'De 3 por lado, saem 2: um de cada ponta. Quantos sobram por lado?',
        ],
        x: [
          'Um cubo de 4 × 4 × 4 cubinhos é pintado por fora. Quantos ficam sem tinta?',
          '2 × 2 × 2 = 8',
          'Tire uma camada de cada lado. Sobra um cubo menor no meio.',
        ],
        p: [
          'figura',
          'Abra o cubo em três camadas',
          {
            l: 'Camada',
            a: 1,
            z: 3,
            i: 1,
            r: 2,
            v: (x) =>
              range(9)
                .map((k) =>
                  qCaixa(
                    130 + 48 * (k % 3),
                    20 + 48 * Math.floor(k / 3),
                    44,
                    44,
                    qCores[k === 4 && x === 2 ? 4 : 2],
                    k === 4 && x === 2 ? 0.25 : 0.6,
                  ),
                )
                .join(''),
            n: (x) =>
              ['Camada de cima', 'Camada do meio', 'Camada de baixo'][x - 1] +
              ' vista de cima. Em rosa, os que têm tinta.',
          },
        ],
      },
    },
    {
      i: 82,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Um bloco retangular tem dimensões 5, 6 e 2. Qual é seu volume?',
      o: [],
      hint: 'Identifique base, altura perpendicular e a grandeza pedida.',
    },
    {
      i: 82,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Uma caixa mede 5 dm por 2 dm por 2 dm. Cada dm³ vale 1 litro. Quantos litros cabem nela?',
      o: [],
      hint: 'Comece pelo fundo da caixa: 5 × 2.',
      n: {
        r: 'Litros',
        d: ['Comece pelo fundo da caixa: 5 × 2.', 'O fundo tem 10 dm². Multiplique pela altura.'],
        x: [
          'Um aquário mede 6 dm por 3 dm por 4 dm. Quantos litros cabem nele?',
          '6 × 3 × 4 = 72 litros',
          '1 dm³ é um cubo de 10 cm de lado. Nele cabe 1 litro.',
        ],
        v: [5, 2, 2],
      },
    },
    {
      i: 82,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Uma caixa-d’água tem fundo de 1 m por 1 m. A água está a 60 cm de altura. 1 m³ são 1.000 litros. Quantos litros há?',
      o: [],
      hint: 'Passe a altura para metros: 60 cm são 0,6 m.',
      n: {
        r: 'Litros de água',
        d: [
          'Passe a altura para metros: 60 cm são 0,6 m.',
          '1 × 1 × 0,6 = 0,6 m³. Quantos litros são?',
        ],
        x: [
          'Um tanque tem fundo de 2 m por 1 m e água a 50 cm. Quantos litros há?',
          '2 × 1 × 0,5 = 1 m³ = 1.000 litros',
          'Use a mesma unidade nas três medidas. Depois passe para litros.',
        ],
        p: [
          'figura',
          'Encha a caixa',
          {
            l: 'Altura',
            a: 0,
            z: 100,
            d: 20,
            i: 0,
            r: 60,
            w: (x) => x + ' cm',
            v: (x) =>
              qForma('120,15 280,15 280,170 120,170', qCores[4]) +
              qCaixa(122, 169 - 1.53 * x, 156, 1.53 * x, qCores[0], 0.55) +
              qTexto(200, 188, '1 m') +
              qTexto(290, 95, '1 m', 'start'),
            n: (x) => x + ' cm = ' + qNum(x / 100) + ' m de altura.',
          },
        ],
      },
    },
    {
      i: 82,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Um copo reto tem fundo de 45 cm² e 12 cm de altura. O volume é a área do fundo vezes a altura. Quantos cm³ ele tem?',
      o: [],
      hint: 'Pense em camadas de 1 cm: cada uma tem 45 cm³.',
      n: {
        r: 'Volume em cm³',
        d: [
          'Pense em camadas de 1 cm: cada uma tem 45 cm³.',
          'São 12 camadas de 45 cm³. Faça 10 × 45 e 2 × 45.',
        ],
        x: [
          'Uma lata tem fundo de 80 cm² e 15 cm de altura. Qual é o volume?',
          '80 × 15 = 1.200 cm³',
          'Qualquer peça de paredes retas segue essa regra: fundo vezes altura.',
        ],
        p: [
          'tabela',
          'Empilhe camadas de 1 cm',
          {
            i: 1,
            c: ['Camadas', 'Conta', 'cm³'],
            l: [
              ['10', '10 × 45', '450'],
              ['2', '2 × 45', '90'],
              ['12', '450 + 90', '?'],
            ],
          },
        ],
      },
    },
    {
      i: 86,
      j: 0,
      t: 'analitica3d',
      kind: 'numeric',
      q: 'Uma caixa mede 2 m por 3 m por 6 m. Qual é a maior vara reta que cabe dentro dela, em metros?',
      o: [],
      hint: 'A vara vai de um canto ao canto oposto. Some 2 × 2, 3 × 3 e 6 × 6.',
      n: {
        r: 'Vara em metros',
        d: [
          'A vara vai de um canto ao canto oposto. Some 2 × 2, 3 × 3 e 6 × 6.',
          '4 + 9 + 36 = 49. Que número, vezes ele mesmo, dá 49?',
        ],
        x: [
          'Uma caixa mede 1 m por 4 m por 8 m. Qual é a maior vara reta que cabe nela?',
          '1 + 16 + 64 = 81 → 9 m',
          'Some os quadrados das três medidas. Depois tire a raiz.',
        ],
        v: [2, 3, 6],
      },
    },
    {
      i: 193,
      j: 0,
      t: 'oficina-pecas',
      kind: 'numeric',
      q: 'As três peças têm 3, 4 e 5 cubinhos. Quantos cubinhos são ao todo?',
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
    ['Códigos e posições', [0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11]],
    ['Somas e saldos', [12, 13, 14, 15], [16, 17, 18, 19], [20, 21, 22, 23]],
    ['Produtos e lotes', [24, 25, 26], [27, 28], [29, 30, 31]],
    ['Divisão e sobras', [32, 33, 34, 35], [36, 37, 38, 39], [40, 41]],
    ['Horários e ciclos', [42, 43, 44, 45], [46, 47, 48, 49], [50, 51, 52, 53]],
    ['Medidas e cortes', [54, 55, 56, 57], [58, 59, 60, 61], [62, 63, 64, 65]],
    ['Frações e descontos', [66, 67, 68], [69, 70], [71, 72, 73]],
    ['Razões e escalas', [74, 75, 76], [77, 78], [79, 80, 81]],
    ['Pisos e contornos', [82, 83, 84], [85, 86], [87, 88, 89]],
    ['Leitura de dados', [90, 91, 92], [93, 94], [95, 96, 97]],
    ['Pares e escolhas', [98, 99, 100, 101], [102, 103, 104, 105], [106]],
    ['Distribuições', [107, 108], [109, 110], [111, 112]],
    ['Probabilidade', [113, 114], [115, 116], [117]],
    ['Condições e regras', [118], [119], [120, 121, 122, 123]],
    ['Rotas e posições', [124, 125, 126], [127, 128, 129, 130], [131]],
    ['Funções e custos', [132, 133, 134], [135, 136], [137, 138, 139]],
    ['Equações e sistemas', [140, 141, 142], [143, 144], [145, 146, 147]],
    ['Potências e raízes', [148, 149, 150], [151, 152], [153, 154, 155]],
    ['Valores de polinômios', [156], [157, 158], [159]],
    ['Sequências e somas', [160, 161, 162, 163], [164, 165], [166, 167]],
    ['Ângulos e divisões', [168, 169, 170], [171, 172], [173, 174, 175]],
    ['Áreas circulares', [176], [177, 178], [179]],
    ['Triângulos e cabos', [180, 181, 182], [183, 184], [185, 186, 187]],
    ['Volume e distância', [188, 189, 190, 191], [192, 193, 194, 195], [196]],
    ['Oficina 3D', [197], [198], [199]],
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
      ],
    },
    {
      id: 'p2',
      nome: 'Peça 2',
      cor: '#1b5cf3',
      celulas: [
        [0, 0, 0],
        [1, 0, 0],
        [2, 0, 0],
        [2, 0, 1],
      ],
    },
    {
      id: 'p3',
      nome: 'Peça 3',
      cor: '#a34a00',
      celulas: [
        [0, 0, 0],
        [1, 0, 0],
        [1, 0, 1],
        [2, 0, 0],
        [2, 0, 1],
      ],
    },
  ],
  bridges = [
    [
      'Para numerar um lote, use 0, 4 e 9 uma vez cada. Qual é o menor código de três algarismos sem zero inicial?',
      '409',
      '049',
      'A centena deve ser a menor opção não nula. Depois vem o zero.',
    ],
    [
      'O saldo de uma coluna é 30. Dois lançamentos somam 17. Qual valor completa a coluna?',
      '13',
      '47',
      'A soma das três parcelas precisa fechar em 30.',
    ],
    [
      'Um estúdio imprime 19 folhas para cada um de 24 kits. Que conta dá o total?',
      '480 − 24',
      '480 − 1',
      'Ao estimar 20 por kit, sobra uma folha em cada um dos 24 kits.',
    ],
    [
      'Um painel troca de cor a cada dia num ciclo de 6 dias. Após 38 trocas, qual o avanço dentro do ciclo?',
      '2 posições',
      '6 posições',
      'Seis ciclos usam 36 trocas e sobram duas.',
    ],
    [
      'Uma escala de plantão se repete a cada 7 dias. Seu turno foi na terça. Que dia será 16 dias depois?',
      'Quinta-feira',
      'Quarta-feira',
      'Duas semanas completas devolvem a terça. Restam dois dias.',
    ],
    [
      'Cabos de 1,2 m e 2 m serão cortados sem sobras. Qual o maior corte comum?',
      '40 cm',
      '60 cm',
      '120 e 200 são múltiplos de 40 e os quocientes 3 e 5 são coprimos.',
    ],
    [
      'Um curso de R$ 240 tem 25% de desconto. Qual valor você paga?',
      'R$ 180',
      'R$ 60',
      'O desconto é um quarto do preço. Restam três quartos para pagar.',
    ],
    [
      'Uma planta usa escala 1 para 50. Uma parede mede 8 cm no papel. Quanto mede no local?',
      '4 m',
      '40 m',
      'O comprimento real é de 400 cm. Cada metro tem 100 cm.',
    ],
    [
      'Um piso de 6 por 4 metros recebe placas quadradas de 50 cm de lado. Quantas placas inteiras cabem?',
      '96',
      '48',
      'Há 12 placas de comprimento e 8 de largura.',
    ],
    [
      'Um relatório conta 26 inscrições presenciais e 18 remotas. Quatro pessoas se inscreveram nas duas. Quantas pessoas distintas há?',
      '40',
      '44',
      'Na soma das listas, cada uma das quatro repetições entra uma vez a mais.',
    ],
    [
      'Há seis candidatos para dois cargos diferentes. Quantas duplas com funções definidas existem?',
      '30',
      '15',
      'Há seis escolhas para o primeiro cargo e cinco para o segundo.',
    ],
    [
      'Treze estudantes entram em quatro salas. Alguma sala tem ao menos quatro?',
      'Sim',
      'Não',
      'Com três por sala caberiam no máximo doze.',
    ],
    [
      'Um dado justo mostrou um resultado acima de 3. Qual a chance de ser par?',
      '2/3',
      '1/2',
      'Entre 4, 5 e 6 há dois resultados pares.',
    ],
    [
      'O sistema libera quem tem senha e convite. Uma pessoa com convite e sem senha pode entrar por essa regra?',
      'Não',
      'Sim',
      'A conjunção exige as duas condições ao mesmo tempo.',
    ],
    [
      'Uma rota anda três quadras para leste, faz um quarto de volta à esquerda e segue duas quadras. Onde termina em relação ao início?',
      '3 a leste e 2 ao norte',
      '5 a leste',
      'O giro muda a direção. Apenas os três primeiros passos afetam o deslocamento para leste.',
    ],
    [
      'Uma plataforma cobra R$ 4 por uso e uma taxa única de R$ 9. Quanto custam cinco usos?',
      'R$ 29',
      'R$ 65',
      'A parcela fixa entra só uma vez, depois dos cinco usos.',
    ],
    [
      'Uma sessão vendeu 40 ingressos. Houve 8 inteiras a mais que meias. Quantas inteiras foram vendidas?',
      '24',
      '32',
      'Ao somar total e diferença, contamos as inteiras duas vezes.',
    ],
    [
      'A versão ampliada de uma imagem quadrada tem o quádruplo de pixels da original. Qual o fator entre os lados?',
      '2',
      '4',
      'O fator de área é o quadrado do fator linear.',
    ],
    [
      'Uma peça sai da linha de montagem quando o erro P(x) = x² − 5x + 6 é zero. Qual ajuste atende ao critério?',
      'x = 2',
      'x = 4',
      'Substituindo 2, obtemos 4 − 10 + 6 = 0.',
    ],
    [
      'Uma arquibancada tem 12 lugares na primeira fila e ganha 3 por fila. Quantos há na oitava?',
      '33',
      '36',
      'Da primeira à oitava fila há sete aumentos.',
    ],
    [
      'Escolha um vértice de uma chapa hexagonal convexa. Corte a chapa ao longo de todas as diagonais que partem desse vértice. Quantos triângulos se formam?',
      '4',
      '6',
      'O primeiro e o último lado que saem do vértice escolhido delimitam a abertura. Os outros quatro lados formam as bases dos triângulos.',
    ],
    [
      'Uma praça circular de raio 10 m tem um canteiro concêntrico de raio 6 m. Qual a área livre?',
      '64π m²',
      '16π m²',
      'Subtraímos as duas áreas, ambas em metros quadrados.',
    ],
    [
      'Um cabo de 13 m sobe 5 m na vertical. Qual é a projeção horizontal do cabo esticado?',
      '12 m',
      '8 m',
      'O quadrado da projeção é 169 menos 25.',
    ],
    [
      'Um sensor vai de (0, 0, 0) a (3, 4, 12) em linha reta. Que distância percorre?',
      '13',
      '19',
      'A projeção mede 5 e forma um triângulo retângulo com a altura 12.',
    ],
    [
      'Na foto frontal de uma caixa, você vê três colunas de dois cubos. É possível afirmar que a caixa contém doze cubos?',
      'Não',
      'Sim',
      'Uma fileira de seis cubos e duas fileiras de seis têm a mesma vista frontal.',
    ],
  ],
  prompts = [
    'Compare o valor de cada posição da esquerda para a direita.',
    'Confira a soma depois de preencher a lacuna.',
    'Separe um fator em partes e multiplique cada parte pelo outro fator.',
    'Compare o resto com o tamanho do ciclo.',
    'Separe ciclos inteiros e avance apenas o que sobrar.',
    'Passe para a mesma unidade e teste se há sobras nos dois comprimentos.',
    'Diferencie o valor da parte e o valor que sobra.',
    'Registre a unidade de medida antes e depois da conversão.',
    'Confira se a unidade de área também foi convertida.',
    'Confira se as categorias se sobrepõem antes de somar.',
    'Teste se trocar a ordem gera um resultado diferente.',
    'Monte o caso mais equilibrado possível antes de concluir.',
    'Restrinja a amostra antes de contar os resultados favoráveis.',
    'Procure um caso que diferencie as duas regras.',
    'Distinga distância percorrida de posição final.',
    'Identifique qual parte depende da entrada.',
    'Substitua os valores nas duas condições.',
    'Teste a operação inversa e confira as restrições.',
    'Substitua a entrada em todos os termos e respeite a ordem das operações.',
    'Conte intervalos entre os termos.',
    'Desenhe as diagonais a partir de um único vértice e conte as regiões.',
    'Marque qual parte da figura entra no cálculo.',
    'Identifique o lado oposto ao ângulo reto.',
    'Calcule a diagonal da base antes da diagonal espacial.',
    'Compare duas construções com a mesma frente. Use a vista superior para testar sua conclusão.',
  ],
  compareIdeas = prompts,
  explainFinal = prompts,
  distractors = [
    [
      'O zero pode abrir qualquer número de três algarismos.',
      'A unidade determina qual número é menor.',
    ],
    ['Somar 17 ao saldo dá a parcela ausente.', 'A terceira parcela é a média das outras.'],
    ['Só se desconta uma folha do pedido inteiro.', 'A quantidade de kits também cai para 19.'],
    ['O número de ciclos completos é o avanço final.', 'Basta dividir 38 por 2.'],
    [
      'O dia do plantão já conta como o primeiro avanço.',
      'Um mês sempre tem quatro semanas completas.',
    ],
    ['Basta verificar o cabo menor.', 'O maior corte é sempre metade do menor cabo.'],
    ['O desconto é igual ao valor final.', 'Basta subtrair 25 reais do preço inicial.'],
    [
      'O comprimento real é de 400 cm. Cada metro tem 10 cm.',
      'Multiplicar por 50 já dá o comprimento em metros.',
    ],
    ['Cada placa cobre meio metro quadrado.', 'Basta dobrar o perímetro do piso.'],
    [
      'Toda inscrição representa uma pessoa diferente.',
      'Uma pessoa presente nas duas listas deve sair das duas.',
    ],
    [
      'Inverter as funções não altera o resultado.',
      'Cada pessoa pode ocupar as duas vagas ao mesmo tempo.',
    ],
    [
      'Basta colocar três em cada sala e encerrar a distribuição.',
      'É necessário que as quatro salas tenham o mesmo tamanho de grupo.',
    ],
    ['Os seis resultados continuam possíveis.', 'O único resultado par é 6.'],
    [
      'Convite e senha são alternativas equivalentes.',
      'Uma condição verdadeira torna qualquer regra verdadeira.',
    ],
    [
      'O giro mantém o sentido do deslocamento.',
      'O total de passos é sempre a distância em linha reta.',
    ],
    ['A taxa de R$ 9 se repete por uso.', 'A parcela fixa também é multiplicada por quatro.'],
    [
      'Subtrair a diferença já fornece as inteiras.',
      'O total precisa ser dividido pela diferença.',
    ],
    [
      'Número de pixels e lado sempre crescem pelo mesmo fator.',
      'Para dobrar o lado, a área deve ser dividida por dois.',
    ],
    [
      'Basta que o quadrado do ajuste seja positivo.',
      'A soma dos coeficientes é o valor de P para toda entrada.',
    ],
    ['Há oito aumentos porque há oito filas.', 'O aumento de 3 só ocorre uma vez.'],
    ['Todo vértice exige um triângulo separado.', 'Cada diagonal cria dois triângulos novos.'],
    [
      'Elevamos ao quadrado a diferença dos raios.',
      'O raio menor deve ser subtraído só após a multiplicação por π.',
    ],
    ['Os comprimentos dos catetos somam a hipotenusa.', 'O cabo é um cateto do triângulo.'],
    [
      'O trajeto reto soma as três distâncias nos eixos.',
      'A altura não interfere na distância espacial.',
    ],
    [
      'Observar seis quadrados garante dois cubos atrás de cada um.',
      'A frente mostra toda a profundidade da caixa.',
    ],
  ],
  games = roundGroups.map((group, index) => [...group, bridges[index][0]]),
  reasons = bridges.map((bridge, index) => [bridge[3], ...distractors[index]])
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
  detail = (win && S.labFeedback) || D.e || ''
  let art = solutionPanel()
  if (D.i === 193 && D.j === 1 && !win) art += pieceButtons()
  if ((!win || showDraft) && D.i === 193 && D.j === 0 && pieces[S.v || 0].celulas.length > 1)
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
  get('board').classList.toggle('studyPairs', false)
  get('question').innerHTML =
    '<span class="roundLabel">Rodada ' +
    (idx + 1) +
    ' de 3</span><span class="caseLabel">' +
    (D.transfer ? 'Novo caso' : 'Etapa') +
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
  // As perguntas já respondidas ficam acima da atual, na ordem a, b.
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
function choose(j) {
  ans = options[j]
  repeatQ()
  save()
  draw()
  get('answer').children[j].focus({ preventScroll: true })
  mobileCheck()
}
function showHint() {
  if (!win && !review) learnHint()
  else msg(win ? detail : 'Releia sua ideia e compare com o exemplo.')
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
  } else if (D.kind === 'numeric' || D.kind === 'choice') {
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
