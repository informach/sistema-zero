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
        'Disse por que o 0 não pode ser o primeiro algarismo.',
        'Separei os números pelo primeiro algarismo.',
        'Mostrei que cada começo dá dois números.',
      ],
      q: 'Com 0, 6 e 7, forme todos os números de três algarismos sem repetição. Quantos existem? Explique por que não falta nenhum.',
      o: [],
      e: 'Existem quatro: a primeira posição tem duas escolhas não nulas e a segunda tem duas escolhas; a última fica determinada.',
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
      variant: 2,
      limit: 4000,
    },
    {
      i: 302,
      j: 0,
      t: 'decimal',
      kind: 'justification',
      rubric: [
        'Disse por que o 0 não pode ser o primeiro algarismo.',
        'Separei os números pelo primeiro algarismo.',
        'Mostrei que cada começo dá dois números.',
      ],
      q: 'Com 0, 2 e 3, forme todos os números de três algarismos sem repetição. Quantos existem? Explique por que não falta nenhum.',
      o: [],
      e: 'Existem quatro: a primeira posição tem duas escolhas não nulas e a segunda tem duas escolhas; a última fica determinada.',
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
      variant: 3,
      limit: 4000,
    },
    {
      i: 303,
      j: 0,
      t: 'decimal',
      kind: 'justification',
      rubric: [
        'Disse por que o 0 não pode ser o primeiro algarismo.',
        'Separei os números pelo primeiro algarismo.',
        'Mostrei que cada começo dá dois números.',
      ],
      q: 'Com 0, 3 e 4, forme todos os números de três algarismos sem repetição. Quantos existem? Explique por que não falta nenhum.',
      o: [],
      e: 'Existem quatro: a primeira posição tem duas escolhas não nulas e a segunda tem duas escolhas; a última fica determinada.',
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
      variant: 4,
      limit: 4000,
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
        'Disse que a coleção maior começa com o triplo da menor.',
        'Contei a troca nas duas coleções: uma perde e a outra ganha.',
        'Conferi que as duas terminam iguais.',
      ],
      q: 'Uma coleção tem o triplo de outra. Ao transferir 6 peças da maior para a menor, elas ficam iguais. Quantas havia em cada uma? Justifique.',
      o: [],
      e: 'Na menor havia 6; na maior, 18. Se a menor é x, 3x−6=x+6, então x=6.',
      hint: 'Mostre o que os dois lados representam e preserve a equivalência.',
      variant: 2,
      limit: 4000,
    },
    {
      i: 306,
      j: 0,
      t: 'igualdade',
      kind: 'justification',
      rubric: [
        'Disse que a coleção maior começa com o triplo da menor.',
        'Contei a troca nas duas coleções: uma perde e a outra ganha.',
        'Conferi que as duas terminam iguais.',
      ],
      q: 'Uma coleção tem o triplo de outra. Ao transferir 2 peças da maior para a menor, elas ficam iguais. Quantas havia em cada uma? Justifique.',
      o: [],
      e: 'Na menor havia 2; na maior, 6. Se a menor é x, 3x−2=x+2, então x=2.',
      hint: 'Mostre o que os dois lados representam e preserve a equivalência.',
      variant: 3,
      limit: 4000,
    },
    {
      i: 307,
      j: 0,
      t: 'igualdade',
      kind: 'justification',
      rubric: [
        'Disse que a coleção maior começa com o triplo da menor.',
        'Contei a troca nas duas coleções: uma perde e a outra ganha.',
        'Conferi que as duas terminam iguais.',
      ],
      q: 'Uma coleção tem o triplo de outra. Ao transferir 3 peças da maior para a menor, elas ficam iguais. Quantas havia em cada uma? Justifique.',
      o: [],
      e: 'Na menor havia 3; na maior, 9. Se a menor é x, 3x−3=x+3, então x=3.',
      hint: 'Mostre o que os dois lados representam e preserve a equivalência.',
      variant: 4,
      limit: 4000,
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
      rubric: [
        'Disse quantas unidades há em uma centena e em dez dezenas.',
        'Mostrei que as duas valem o mesmo.',
        'Expliquei que muda o jeito de escrever, e não o valor.',
      ],
      q: 'Ao trocar uma centena por dez dezenas durante uma subtração, o número muda de valor? Justifique.',
      o: [],
      e: 'Não. Uma centena e dez dezenas representam cem unidades; a decomposição muda, mas o total é conservado.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 359,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'justification',
      rubric: [
        'Separei os 14 grupos em 10 e 4.',
        'Conferi que nenhum grupo ficou de fora nem entrou duas vezes.',
        'Liguei o desenho, ou os grupos, à conta.',
      ],
      q: 'Explique por que 26×14 pode ser calculado como 26×10+26×4. Use grupos ou um desenho.',
      o: [],
      e: 'Os catorze grupos se separam em dez e quatro, sem faltar nem repetir grupo. A distributividade conserva o total: 260+104=364.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 360,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'justification',
      rubric: [
        'Encontrei o quociente e o resto.',
        'Disse o que o resto quer dizer: pessoas sem lugar.',
        'Expliquei por que falta mais um veículo.',
      ],
      q: 'Há 1234 passageiros e cada veículo tem sete lugares. Por que usar o quociente inteiro da divisão não basta para decidir a quantidade de veículos?',
      o: [],
      e: '1234=7×176+2. Cento e setenta e seis veículos deixam duas pessoas sem lugar; são necessários 177 para transportar todos.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 332,
      j: 0,
      t: 'operacoes',
      kind: 'justification',
      rubric: [
        'Disse que o resto precisa ser menor que o divisor.',
        'Aumentei o quociente em 1 e refiz o resto.',
        'Conferi que o total não mudou.',
      ],
      q: 'Uma divisão de um número natural por 6 deixou resto 6. Essa divisão terminou? Explique e corrija sem conhecer o dividendo.',
      o: [],
      e: 'Não. O resto ainda contém um grupo completo do tamanho do divisor. Aumente o quociente em um e transforme o resto em zero.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 333,
      j: 0,
      t: 'operacoes',
      kind: 'justification',
      rubric: [
        'Disse que o resto precisa ser menor que o divisor.',
        'Aumentei o quociente em 1 e refiz o resto.',
        'Conferi que o total não mudou.',
      ],
      q: 'Uma divisão de um número natural por 3 deixou resto 3. Essa divisão terminou? Explique e corrija sem conhecer o dividendo.',
      o: [],
      e: 'Não. O resto ainda contém um grupo completo do tamanho do divisor. Aumente o quociente em um e transforme o resto em zero.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 2,
      limit: 4000,
    },
    {
      i: 334,
      j: 0,
      t: 'operacoes',
      kind: 'justification',
      rubric: [
        'Disse que o resto precisa ser menor que o divisor.',
        'Aumentei o quociente em 1 e refiz o resto.',
        'Conferi que o total não mudou.',
      ],
      q: 'Uma divisão de um número natural por 4 deixou resto 4. Essa divisão terminou? Explique e corrija sem conhecer o dividendo.',
      o: [],
      e: 'Não. O resto ainda contém um grupo completo do tamanho do divisor. Aumente o quociente em um e transforme o resto em zero.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 3,
      limit: 4000,
    },
    {
      i: 335,
      j: 0,
      t: 'operacoes',
      kind: 'justification',
      rubric: [
        'Disse que o resto precisa ser menor que o divisor.',
        'Aumentei o quociente em 1 e refiz o resto.',
        'Conferi que o total não mudou.',
      ],
      q: 'Uma divisão de um número natural por 5 deixou resto 5. Essa divisão terminou? Explique e corrija sem conhecer o dividendo.',
      o: [],
      e: 'Não. O resto ainda contém um grupo completo do tamanho do divisor. Aumente o quociente em um e transforme o resto em zero.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 4,
      limit: 4000,
    },
    {
      i: 312,
      j: 0,
      t: 'fila',
      kind: 'justification',
      rubric: [
        'Disse o que cada posição conta.',
        'Expliquei que a pessoa foi contada duas vezes e tirei uma contagem.',
        'Conferi com quem está de cada lado dela.',
      ],
      q: 'Uma pessoa é a quinta da esquerda e a sétima da direita na mesma fila. Quantas pessoas há? Explique por que não se somam simplesmente as duas posições.',
      o: [],
      e: 'Há 11: 5+7−1. A pessoa foi contada nas duas posições, então deve ser retirada uma contagem.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 313,
      j: 0,
      t: 'relogio',
      kind: 'justification',
      rubric: [
        'Disse que toques e intervalos são coisas diferentes.',
        'Expliquei por que há um intervalo a menos que toques.',
        'Multipliquei os intervalos pelos segundos de cada um.',
      ],
      q: 'Um sinal toca 7 vezes, com intervalos iguais de 6 segundos. Quanto tempo passa do primeiro ao último toque? Justifique.',
      o: [],
      e: 'Passam 36 segundos. Entre 7 toques há 6 intervalos, cada um com 6 segundos.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 314,
      j: 0,
      t: 'relogio',
      kind: 'justification',
      rubric: [
        'Disse que toques e intervalos são coisas diferentes.',
        'Expliquei por que há um intervalo a menos que toques.',
        'Multipliquei os intervalos pelos segundos de cada um.',
      ],
      q: 'Um sinal toca 8 vezes, com intervalos iguais de 3 segundos. Quanto tempo passa do primeiro ao último toque? Justifique.',
      o: [],
      e: 'Passam 21 segundos. Entre 8 toques há 7 intervalos, cada um com 3 segundos.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 2,
      limit: 4000,
    },
    {
      i: 315,
      j: 0,
      t: 'relogio',
      kind: 'justification',
      rubric: [
        'Disse que toques e intervalos são coisas diferentes.',
        'Expliquei por que há um intervalo a menos que toques.',
        'Multipliquei os intervalos pelos segundos de cada um.',
      ],
      q: 'Um sinal toca 4 vezes, com intervalos iguais de 4 segundos. Quanto tempo passa do primeiro ao último toque? Justifique.',
      o: [],
      e: 'Passam 12 segundos. Entre 4 toques há 3 intervalos, cada um com 4 segundos.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 3,
      limit: 4000,
    },
    {
      i: 316,
      j: 0,
      t: 'relogio',
      kind: 'justification',
      rubric: [
        'Disse que toques e intervalos são coisas diferentes.',
        'Expliquei por que há um intervalo a menos que toques.',
        'Multipliquei os intervalos pelos segundos de cada um.',
      ],
      q: 'Um sinal toca 5 vezes, com intervalos iguais de 5 segundos. Quanto tempo passa do primeiro ao último toque? Justifique.',
      o: [],
      e: 'Passam 20 segundos. Entre 5 toques há 4 intervalos, cada um com 5 segundos.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 4,
      limit: 4000,
    },
    {
      i: 337,
      j: 0,
      t: 'calendario',
      kind: 'justification',
      rubric: [
        'Listei as datas.',
        'Expliquei a diferença entre datas e passagens de um dia para o outro.',
        'Disse quantos dias passaram.',
      ],
      q: 'De 28 de abril a 3 de maio passaram cinco dias, mas alguém contou seis datas. Como as duas contagens podem ser explicadas?',
      o: [],
      e: 'Há cinco intervalos de um dia. Contando ambas as datas extremas, aparecem seis datas. A duração não conta a partida como um dia já transcorrido.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 317,
      j: 0,
      t: 'regua',
      kind: 'justification',
      rubric: [
        'Passei as duas medidas para centímetros.',
        'Conferi as duas multiplicações.',
        'Expliquei que a peça maior cabe menos vezes na mesma mesa.',
      ],
      q: 'Dois colegas medem a mesma mesa. Um usa uma peça de 10 cm e conta 12; outro usa uma de 15 cm e conta 8. Sem espaços nem sobreposição, as duas medidas podem estar corretas?',
      o: [],
      e: 'Sim: 12×10=120 cm e 8×15=120 cm. A quantidade de unidades depende do tamanho da unidade.',
      hint: 'Use a mesma unidade e observe a diferença entre início e fim.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 336,
      j: 0,
      t: 'medidas-unidades',
      kind: 'justification',
      rubric: [
        'Disse que a fita é a mesma nas duas medidas.',
        'Comparei as duas contagens.',
        'Expliquei que o bloco maior cabe menos vezes.',
      ],
      q: 'Uma fita medida em blocos pequenos tem medida 12. A mesma fita mede 6 blocos grandes. O que se pode concluir sobre as unidades, se não há espaços nem sobreposição?',
      o: [],
      e: 'Um bloco grande equivale a dois pequenos. O comprimento é o mesmo; a quantidade de unidades varia inversamente com o tamanho de cada unidade.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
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
        'Disse que não sobrar quer dizer dividir os dois comprimentos.',
        'Encontrei o maior comprimento que divide os dois.',
        'Expliquei por que um corte maior deixaria sobra.',
      ],
      q: 'Você tem tiras de 36 e 54 cm. Quer cortá-las em pedaços iguais do maior comprimento inteiro possível, sem sobra. Qual comprimento serve? Por que não pode ser maior?',
      o: [],
      e: '18 cm, o MDC. Um comprimento que serve deve dividir os dois; todo divisor comum é no máximo o MDC.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 2,
      limit: 4000,
    },
    {
      i: 365,
      j: 0,
      t: 'mdc',
      kind: 'justification',
      rubric: [
        'Disse que não sobrar quer dizer dividir os dois comprimentos.',
        'Encontrei o maior comprimento que divide os dois.',
        'Expliquei por que um corte maior deixaria sobra.',
      ],
      q: 'Você tem tiras de 12 e 18 cm. Quer cortá-las em pedaços iguais do maior comprimento inteiro possível, sem sobra. Qual comprimento serve? Por que não pode ser maior?',
      o: [],
      e: '6 cm, o MDC. Um comprimento que serve deve dividir os dois; todo divisor comum é no máximo o MDC.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 3,
      limit: 4000,
    },
    {
      i: 366,
      j: 0,
      t: 'mdc',
      kind: 'justification',
      rubric: [
        'Disse que não sobrar quer dizer dividir os dois comprimentos.',
        'Encontrei o maior comprimento que divide os dois.',
        'Expliquei por que um corte maior deixaria sobra.',
      ],
      q: 'Você tem tiras de 18 e 27 cm. Quer cortá-las em pedaços iguais do maior comprimento inteiro possível, sem sobra. Qual comprimento serve? Por que não pode ser maior?',
      o: [],
      e: '9 cm, o MDC. Um comprimento que serve deve dividir os dois; todo divisor comum é no máximo o MDC.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 4,
      limit: 4000,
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
      rubric: [
        'Tirei a segunda parte do que sobrou, e não do começo.',
        'Calculei o que sobra para A e para B.',
        'Expliquei por que a ordem não muda a sobra.',
      ],
      q: 'Duas pessoas usam uma coleção de 72 peças: A usa metade e depois um terço do restante. B usa um terço e depois metade do restante. Compare o que sobra e explique.',
      o: [],
      e: 'Ambas deixam 24. Os fatores de sobra são 1/2 e 2/3; em qualquer ordem, sobra (1/2)×(2/3)=1/3 do total.',
      hint: 'Marque qual é o todo antes e depois de cada ação.',
      variant: 2,
      limit: 4000,
    },
    {
      i: 346,
      j: 0,
      t: 'fracoes',
      kind: 'justification',
      rubric: [
        'Tirei a segunda parte do que sobrou, e não do começo.',
        'Calculei o que sobra para A e para B.',
        'Expliquei por que a ordem não muda a sobra.',
      ],
      q: 'Duas pessoas usam uma coleção de 24 peças: A usa metade e depois um terço do restante. B usa um terço e depois metade do restante. Compare o que sobra e explique.',
      o: [],
      e: 'Ambas deixam 8. Os fatores de sobra são 1/2 e 2/3; em qualquer ordem, sobra (1/2)×(2/3)=1/3 do total.',
      hint: 'Marque qual é o todo antes e depois de cada ação.',
      variant: 3,
      limit: 4000,
    },
    {
      i: 347,
      j: 0,
      t: 'fracoes',
      kind: 'justification',
      rubric: [
        'Tirei a segunda parte do que sobrou, e não do começo.',
        'Calculei o que sobra para A e para B.',
        'Expliquei por que a ordem não muda a sobra.',
      ],
      q: 'Duas pessoas usam uma coleção de 36 peças: A usa metade e depois um terço do restante. B usa um terço e depois metade do restante. Compare o que sobra e explique.',
      o: [],
      e: 'Ambas deixam 12. Os fatores de sobra são 1/2 e 2/3; em qualquer ordem, sobra (1/2)×(2/3)=1/3 do total.',
      hint: 'Marque qual é o todo antes e depois de cada ação.',
      variant: 4,
      limit: 4000,
    },
    {
      i: 348,
      j: 0,
      t: 'porcentagem',
      kind: 'justification',
      rubric: [
        'Disse que a queda é calculada sobre o valor já aumentado.',
        'Fiz as duas contas, ou multipliquei 1,2 por 0,8.',
        'Concluí que o final fica 4% abaixo do começo.',
      ],
      q: 'Uma quantidade aumenta 20% e depois diminui 20%. Ela volta ao início? Prove com fatores e explique a diferença entre as bases.',
      o: [],
      e: 'Não. O fator é 1,2×0,8=0,96: fica 4% abaixo do início. O desconto usa a base já aumentada.',
      hint: 'Diga a qual quantidade a porcentagem se refere em cada etapa.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 350,
      j: 0,
      t: 'perimetro',
      kind: 'justification',
      rubric: [
        'Disse que os dois desenhos usam o mesmo número de quadradinhos.',
        'Somei os quatro lados dos dois retângulos.',
        'Expliquei que na fila mais bordas ficam para fora.',
      ],
      q: 'Usando 10 quadradinhos em um retângulo de duas linhas, compare seu perímetro com o de uma fila com os mesmos quadradinhos. Qual é maior e por quê?',
      o: [],
      e: 'O retângulo 2×5 tem perímetro 14; a fila 1×10 tem perímetro 22. A fila tem mais bordas expostas.',
      hint: 'Acompanhe somente o contorno externo; observe bordas compartilhadas.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 351,
      j: 0,
      t: 'perimetro',
      kind: 'justification',
      rubric: [
        'Disse que os dois desenhos usam o mesmo número de quadradinhos.',
        'Somei os quatro lados dos dois retângulos.',
        'Expliquei que na fila mais bordas ficam para fora.',
      ],
      q: 'Usando 12 quadradinhos em um retângulo de duas linhas, compare seu perímetro com o de uma fila com os mesmos quadradinhos. Qual é maior e por quê?',
      o: [],
      e: 'O retângulo 2×6 tem perímetro 16; a fila 1×12 tem perímetro 26. A fila tem mais bordas expostas.',
      hint: 'Acompanhe somente o contorno externo; observe bordas compartilhadas.',
      variant: 2,
      limit: 4000,
    },
    {
      i: 352,
      j: 0,
      t: 'perimetro',
      kind: 'justification',
      rubric: [
        'Disse que os dois desenhos usam o mesmo número de quadradinhos.',
        'Somei os quatro lados dos dois retângulos.',
        'Expliquei que na fila mais bordas ficam para fora.',
      ],
      q: 'Usando 4 quadradinhos em um retângulo de duas linhas, compare seu perímetro com o de uma fila com os mesmos quadradinhos. Qual é maior e por quê?',
      o: [],
      e: 'O retângulo 2×2 tem perímetro 8; a fila 1×4 tem perímetro 10. A fila tem mais bordas expostas.',
      hint: 'Acompanhe somente o contorno externo; observe bordas compartilhadas.',
      variant: 3,
      limit: 4000,
    },
    {
      i: 353,
      j: 0,
      t: 'perimetro',
      kind: 'justification',
      rubric: [
        'Disse que os dois desenhos usam o mesmo número de quadradinhos.',
        'Somei os quatro lados dos dois retângulos.',
        'Expliquei que na fila mais bordas ficam para fora.',
      ],
      q: 'Usando 6 quadradinhos em um retângulo de duas linhas, compare seu perímetro com o de uma fila com os mesmos quadradinhos. Qual é maior e por quê?',
      o: [],
      e: 'O retângulo 2×3 tem perímetro 10; a fila 1×6 tem perímetro 14. A fila tem mais bordas expostas.',
      hint: 'Acompanhe somente o contorno externo; observe bordas compartilhadas.',
      variant: 4,
      limit: 4000,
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
        'Calculei a média e a mediana antes e depois.',
        'Comparei quanto cada uma mudou.',
        'Expliquei que a medida muito grande puxa mais a média.',
      ],
      q: 'As medidas são 6, 8 e 13. Acrescenta-se 106. Qual medida de centro, média ou mediana, muda mais? Mostre os cálculos e explique.',
      o: [],
      e: 'A média era 9 e passou a 33,25. A mediana era 8 e passou a 10,5. A média mudou 24,25, e a mediana mudou 2,5. A medida muito grande puxa mais a média.',
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
      variant: 2,
      limit: 4000,
    },
    {
      i: 330,
      j: 0,
      t: 'dados',
      kind: 'justification',
      rubric: [
        'Calculei a média e a mediana antes e depois.',
        'Comparei quanto cada uma mudou.',
        'Expliquei que a medida muito grande puxa mais a média.',
      ],
      q: 'As medidas são 2, 4 e 9. Acrescenta-se 102. Qual medida de centro, média ou mediana, muda mais? Mostre os cálculos e explique.',
      o: [],
      e: 'A média era 5 e passou a 29,25. A mediana era 4 e passou a 6,5. A média mudou 24,25, e a mediana mudou 2,5. A medida muito grande puxa mais a média.',
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
      variant: 3,
      limit: 4000,
    },
    {
      i: 331,
      j: 0,
      t: 'dados',
      kind: 'justification',
      rubric: [
        'Calculei a média e a mediana antes e depois.',
        'Comparei quanto cada uma mudou.',
        'Expliquei que a medida muito grande puxa mais a média.',
      ],
      q: 'As medidas são 3, 5 e 10. Acrescenta-se 103. Qual medida de centro, média ou mediana, muda mais? Mostre os cálculos e explique.',
      o: [],
      e: 'A média era 6 e passou a 30,25. A mediana era 5 e passou a 7,5. A média mudou 24,25, e a mediana mudou 2,5. A medida muito grande puxa mais a média.',
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
      variant: 4,
      limit: 4000,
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
      rubric: [
        'Contei uma vez só quem usa os dois.',
        'Tirei do grupo quem usa pelo menos um.',
        'Conferi que as quatro regiões somam o total.',
      ],
      q: 'Em um grupo de 21, 13 usam A, 9 usam B e 3 usam ambos. Quantas não usam nenhum? Mostre uma divisão em regiões que confira o total.',
      o: [],
      e: 'União: 19. Nenhum: 2. Só A=10; só B=6; ambos=3; nenhum=2.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 2,
      limit: 4000,
    },
    {
      i: 356,
      j: 0,
      t: 'conjuntos',
      kind: 'justification',
      rubric: [
        'Contei uma vez só quem usa os dois.',
        'Tirei do grupo quem usa pelo menos um.',
        'Conferi que as quatro regiões somam o total.',
      ],
      q: 'Em um grupo de 18, 9 usam A, 10 usam B e 3 usam ambos. Quantas não usam nenhum? Mostre uma divisão em regiões que confira o total.',
      o: [],
      e: 'União: 16. Nenhum: 2. Só A=6; só B=7; ambos=3; nenhum=2.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 3,
      limit: 4000,
    },
    {
      i: 357,
      j: 0,
      t: 'conjuntos',
      kind: 'justification',
      rubric: [
        'Contei uma vez só quem usa os dois.',
        'Tirei do grupo quem usa pelo menos um.',
        'Conferi que as quatro regiões somam o total.',
      ],
      q: 'Em um grupo de 20, 10 usam A, 11 usam B e 3 usam ambos. Quantas não usam nenhum? Mostre uma divisão em regiões que confira o total.',
      o: [],
      e: 'União: 18. Nenhum: 2. Só A=7; só B=8; ambos=3; nenhum=2.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 4,
      limit: 4000,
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
        'Disse que, com ordem, AB e BA são códigos diferentes.',
        'Expliquei por que a segunda letra tem uma opção a menos.',
        'Expliquei por que, sem ordem, divido por dois.',
      ],
      q: 'Forme códigos de duas letras distintas usando 8 letras. Trocar a ordem muda o código. Quantos códigos existem? Depois explique como a resposta muda se a ordem deixar de importar.',
      o: [],
      e: 'Com ordem: 56. Sem ordem: 28. Cada par não ordenado aparece em duas ordens, e as letras são distintas.',
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
      variant: 2,
      limit: 4000,
    },
    {
      i: 320,
      j: 0,
      t: 'contagem',
      kind: 'justification',
      rubric: [
        'Disse que, com ordem, AB e BA são códigos diferentes.',
        'Expliquei por que a segunda letra tem uma opção a menos.',
        'Expliquei por que, sem ordem, divido por dois.',
      ],
      q: 'Forme códigos de duas letras distintas usando 4 letras. Trocar a ordem muda o código. Quantos códigos existem? Depois explique como a resposta muda se a ordem deixar de importar.',
      o: [],
      e: 'Com ordem: 12. Sem ordem: 6. Cada par não ordenado aparece em duas ordens, e as letras são distintas.',
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
      variant: 3,
      limit: 4000,
    },
    {
      i: 321,
      j: 0,
      t: 'contagem',
      kind: 'justification',
      rubric: [
        'Disse que, com ordem, AB e BA são códigos diferentes.',
        'Expliquei por que a segunda letra tem uma opção a menos.',
        'Expliquei por que, sem ordem, divido por dois.',
      ],
      q: 'Forme códigos de duas letras distintas usando 5 letras. Trocar a ordem muda o código. Quantos códigos existem? Depois explique como a resposta muda se a ordem deixar de importar.',
      o: [],
      e: 'Com ordem: 20. Sem ordem: 10. Cada par não ordenado aparece em duas ordens, e as letras são distintas.',
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
      variant: 4,
      limit: 4000,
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
        'Enchi todas as caixas até o limite, sem chegar à quantidade pedida.',
        'Expliquei por que mais uma peça força o resultado.',
        'Mostrei uma distribuição que falha com uma peça a menos.',
      ],
      q: 'Qual é a menor quantidade de peças que garante pelo menos 3 numa das 6 caixas? Prove que sua quantidade garante e que uma a menos não garante.',
      o: [],
      e: '13. Sem 3, cada caixa comporta no máximo 2, total 12. Essa distribuição é possível; acrescentar uma força o objetivo.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 2,
      limit: 4000,
    },
    {
      i: 342,
      j: 0,
      t: 'gavetas',
      kind: 'justification',
      rubric: [
        'Enchi todas as caixas até o limite, sem chegar à quantidade pedida.',
        'Expliquei por que mais uma peça força o resultado.',
        'Mostrei uma distribuição que falha com uma peça a menos.',
      ],
      q: 'Qual é a menor quantidade de peças que garante pelo menos 4 numa das 2 caixas? Prove que sua quantidade garante e que uma a menos não garante.',
      o: [],
      e: '7. Sem 4, cada caixa comporta no máximo 3, total 6. Essa distribuição é possível; acrescentar uma força o objetivo.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 3,
      limit: 4000,
    },
    {
      i: 343,
      j: 0,
      t: 'gavetas',
      kind: 'justification',
      rubric: [
        'Enchi todas as caixas até o limite, sem chegar à quantidade pedida.',
        'Expliquei por que mais uma peça força o resultado.',
        'Mostrei uma distribuição que falha com uma peça a menos.',
      ],
      q: 'Qual é a menor quantidade de peças que garante pelo menos 5 numa das 3 caixas? Prove que sua quantidade garante e que uma a menos não garante.',
      o: [],
      e: '13. Sem 5, cada caixa comporta no máximo 4, total 12. Essa distribuição é possível; acrescentar uma força o objetivo.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 4,
      limit: 4000,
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
        'Contei os grupos sem ligar para a ordem.',
        'Contei os grupos em que as duas pessoas ficam juntas.',
        'Tirei os proibidos do total e expliquei por quê.',
      ],
      q: 'Quantos grupos de três podem ser escolhidos entre 10 pessoas se duas pessoas específicas não podem ficar juntas? Justifique pelo complementar.',
      o: [],
      e: 'Total C(10,3)=120. Proibidos: as duas fixas e uma entre 8, total 8. Permitidos=112.',
      hint: 'Confira ordem, repetição e restrições antes de escolher uma contagem.',
      variant: 2,
      limit: 4000,
    },
    {
      i: 396,
      j: 0,
      t: 'combinatoria',
      kind: 'justification',
      rubric: [
        'Contei os grupos sem ligar para a ordem.',
        'Contei os grupos em que as duas pessoas ficam juntas.',
        'Tirei os proibidos do total e expliquei por quê.',
      ],
      q: 'Quantos grupos de três podem ser escolhidos entre 6 pessoas se duas pessoas específicas não podem ficar juntas? Justifique pelo complementar.',
      o: [],
      e: 'Total C(6,3)=20. Proibidos: as duas fixas e uma entre 4, total 4. Permitidos=16.',
      hint: 'Confira ordem, repetição e restrições antes de escolher uma contagem.',
      variant: 3,
      limit: 4000,
    },
    {
      i: 397,
      j: 0,
      t: 'combinatoria',
      kind: 'justification',
      rubric: [
        'Contei os grupos sem ligar para a ordem.',
        'Contei os grupos em que as duas pessoas ficam juntas.',
        'Tirei os proibidos do total e expliquei por quê.',
      ],
      q: 'Quantos grupos de três podem ser escolhidos entre 7 pessoas se duas pessoas específicas não podem ficar juntas? Justifique pelo complementar.',
      o: [],
      e: 'Total C(7,3)=35. Proibidos: as duas fixas e uma entre 5, total 5. Permitidos=30.',
      hint: 'Confira ordem, repetição e restrições antes de escolher uma contagem.',
      variant: 4,
      limit: 4000,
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
        'Separei o caminho em dois trechos, antes e depois do ponto.',
        'Expliquei por que multiplico os caminhos dos dois trechos.',
        'Tirei do total os caminhos que passam pelo ponto.',
      ],
      q: 'Na malha sem obstáculos, parta de (0,0) e chegue a (4,2), só para a direita ou para cima. Quantos caminhos passam por (3,1)? Quantos evitam esse ponto? Justifique.',
      o: [],
      e: 'Passam 8: C(4,1) até o ponto e duas ordens depois. Totais C(6,2)=15. Evitam 7.',
      hint: 'Marque partida, destino e movimentos permitidos antes de contar.',
      variant: 2,
      limit: 4000,
    },
    {
      i: 324,
      j: 0,
      t: 'caminhos',
      kind: 'justification',
      rubric: [
        'Separei o caminho em dois trechos, antes e depois do ponto.',
        'Expliquei por que multiplico os caminhos dos dois trechos.',
        'Tirei do total os caminhos que passam pelo ponto.',
      ],
      q: 'Na malha sem obstáculos, parta de (0,0) e chegue a (2,2), só para a direita ou para cima. Quantos caminhos passam por (1,1)? Quantos evitam esse ponto? Justifique.',
      o: [],
      e: 'Passam 4: C(2,1) até o ponto e duas ordens depois. Totais C(4,2)=6. Evitam 2.',
      hint: 'Marque partida, destino e movimentos permitidos antes de contar.',
      variant: 3,
      limit: 4000,
    },
    {
      i: 308,
      j: 0,
      t: 'ciclo',
      kind: 'justification',
      rubric: [
        'Disse que o bloco tem três símbolos.',
        'Encontrei as duas posições com o mesmo símbolo.',
        'Expliquei que o símbolo volta de 3 em 3 posições.',
      ],
      q: 'A posição 56 de um padrão está no símbolo círculo. O bloco declarado é estrela, círculo, quadrado. Em quais das posições 56, 57, 58, 59, 60, 61 aparece o mesmo símbolo? Justifique sem desenhar tudo.',
      o: [],
      e: 'Nas posições 56 e 59. O bloco tem comprimento três; posições com diferença múltipla de três têm o mesmo símbolo.',
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
      variant: 1,
      limit: 4000,
    },
    {
      i: 309,
      j: 0,
      t: 'ciclo',
      kind: 'justification',
      rubric: [
        'Disse que o bloco tem três símbolos.',
        'Encontrei as duas posições com o mesmo símbolo.',
        'Expliquei que o símbolo volta de 3 em 3 posições.',
      ],
      q: 'A posição 57 de um padrão está no símbolo quadrado. O bloco declarado é estrela, círculo, quadrado. Em quais das posições 57, 58, 59, 60, 61, 62 aparece o mesmo símbolo? Justifique sem desenhar tudo.',
      o: [],
      e: 'Nas posições 57 e 60. O bloco tem comprimento três; posições com diferença múltipla de três têm o mesmo símbolo.',
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
      variant: 2,
      limit: 4000,
    },
    {
      i: 310,
      j: 0,
      t: 'ciclo',
      kind: 'justification',
      rubric: [
        'Disse que o bloco tem três símbolos.',
        'Encontrei as duas posições com o mesmo símbolo.',
        'Expliquei que o símbolo volta de 3 em 3 posições.',
      ],
      q: 'A posição 58 de um padrão está no símbolo estrela. O bloco declarado é estrela, círculo, quadrado. Em quais das posições 58, 59, 60, 61, 62, 63 aparece o mesmo símbolo? Justifique sem desenhar tudo.',
      o: [],
      e: 'Nas posições 58 e 61. O bloco tem comprimento três; posições com diferença múltipla de três têm o mesmo símbolo.',
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
      variant: 3,
      limit: 4000,
    },
    {
      i: 311,
      j: 0,
      t: 'ciclo',
      kind: 'justification',
      rubric: [
        'Disse que o bloco tem três símbolos.',
        'Encontrei as duas posições com o mesmo símbolo.',
        'Expliquei que o símbolo volta de 3 em 3 posições.',
      ],
      q: 'A posição 59 de um padrão está no símbolo círculo. O bloco declarado é estrela, círculo, quadrado. Em quais das posições 59, 60, 61, 62, 63, 64 aparece o mesmo símbolo? Justifique sem desenhar tudo.',
      o: [],
      e: 'Nas posições 59 e 62. O bloco tem comprimento três; posições com diferença múltipla de três têm o mesmo símbolo.',
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
      variant: 4,
      limit: 4000,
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
        'Encontrei a solução positiva e a negativa.',
        'Conferi as duas na equação.',
        'Expliquei por que um comprimento só pode ser o positivo.',
      ],
      q: 'Uma pessoa escreve x²=36 e conclui que x=6. A conclusão contém todas as soluções reais? Justifique e depois explique o que muda se x for uma medida de comprimento positiva.',
      o: [],
      e: 'As soluções reais são 6 e −6. Se x representa comprimento positivo, só 6 é admissível.',
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
      variant: 2,
      limit: 4000,
    },
    {
      i: 370,
      j: 0,
      t: 'equacao',
      kind: 'justification',
      rubric: [
        'Encontrei a solução positiva e a negativa.',
        'Conferi as duas na equação.',
        'Expliquei por que um comprimento só pode ser o positivo.',
      ],
      q: 'Uma pessoa escreve x²=4 e conclui que x=2. A conclusão contém todas as soluções reais? Justifique e depois explique o que muda se x for uma medida de comprimento positiva.',
      o: [],
      e: 'As soluções reais são 2 e −2. Se x representa comprimento positivo, só 2 é admissível.',
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
      variant: 3,
      limit: 4000,
    },
    {
      i: 371,
      j: 0,
      t: 'equacao',
      kind: 'justification',
      rubric: [
        'Encontrei a solução positiva e a negativa.',
        'Conferi as duas na equação.',
        'Expliquei por que um comprimento só pode ser o positivo.',
      ],
      q: 'Uma pessoa escreve x²=9 e conclui que x=3. A conclusão contém todas as soluções reais? Justifique e depois explique o que muda se x for uma medida de comprimento positiva.',
      o: [],
      e: 'As soluções reais são 3 e −3. Se x representa comprimento positivo, só 3 é admissível.',
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
      variant: 4,
      limit: 4000,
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
      rubric: [
        'Fiz as duas contas e comparei os resultados.',
        'Expliquei o que falta quando somo só os dois quadrados.',
        'Concluí que não posso tirar a raiz de cada parcela e somar.',
      ],
      q: 'Uma pessoa afirma que a raiz quadrada de (36+9) é sempre 9. Dê uma conta que teste a afirmação e explique o erro geral.',
      o: [],
      e: '(a+b)²=a²+2ab+b², e 2ab>0 para estes a,b positivos. Logo a raiz de a²+b² é menor que a+b.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 2,
      limit: 4000,
    },
    {
      i: 374,
      j: 0,
      t: 'potencias',
      kind: 'justification',
      rubric: [
        'Fiz as duas contas e comparei os resultados.',
        'Expliquei o que falta quando somo só os dois quadrados.',
        'Concluí que não posso tirar a raiz de cada parcela e somar.',
      ],
      q: 'Uma pessoa afirma que a raiz quadrada de (4+16) é sempre 6. Dê uma conta que teste a afirmação e explique o erro geral.',
      o: [],
      e: '(a+b)²=a²+2ab+b², e 2ab>0 para estes a,b positivos. Logo a raiz de a²+b² é menor que a+b.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 3,
      limit: 4000,
    },
    {
      i: 375,
      j: 0,
      t: 'potencias',
      kind: 'justification',
      rubric: [
        'Fiz as duas contas e comparei os resultados.',
        'Expliquei o que falta quando somo só os dois quadrados.',
        'Concluí que não posso tirar a raiz de cada parcela e somar.',
      ],
      q: 'Uma pessoa afirma que a raiz quadrada de (9+25) é sempre 8. Dê uma conta que teste a afirmação e explique o erro geral.',
      o: [],
      e: '(a+b)²=a²+2ab+b², e 2ab>0 para estes a,b positivos. Logo a raiz de a²+b² é menor que a+b.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 4,
      limit: 4000,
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
      rubric: [
        'Disse que um quadrado nunca é menor que zero.',
        'Mostrei qual x deixa o quadrado igual a zero.',
        'Informei o menor valor e o x em que ele acontece.',
      ],
      q: 'Para x real, qual é o menor valor de (x−6)²+3? Justifique e diga quando ocorre.',
      o: [],
      e: 'O mínimo é 3, em x=6, pois o quadrado é não negativo e zera nesse ponto.',
      hint: 'Relacione entrada, saída e domínio antes de interpretar a expressão.',
      variant: 2,
      limit: 4000,
    },
    {
      i: 388,
      j: 0,
      t: 'funcao',
      kind: 'justification',
      rubric: [
        'Disse que um quadrado nunca é menor que zero.',
        'Mostrei qual x deixa o quadrado igual a zero.',
        'Informei o menor valor e o x em que ele acontece.',
      ],
      q: 'Para x real, qual é o menor valor de (x−2)²+4? Justifique e diga quando ocorre.',
      o: [],
      e: 'O mínimo é 4, em x=2, pois o quadrado é não negativo e zera nesse ponto.',
      hint: 'Relacione entrada, saída e domínio antes de interpretar a expressão.',
      variant: 3,
      limit: 4000,
    },
    {
      i: 389,
      j: 0,
      t: 'funcao',
      kind: 'justification',
      rubric: [
        'Disse que um quadrado nunca é menor que zero.',
        'Mostrei qual x deixa o quadrado igual a zero.',
        'Informei o menor valor e o x em que ele acontece.',
      ],
      q: 'Para x real, qual é o menor valor de (x−3)²+5? Justifique e diga quando ocorre.',
      o: [],
      e: 'O mínimo é 5, em x=3, pois o quadrado é não negativo e zera nesse ponto.',
      hint: 'Relacione entrada, saída e domínio antes de interpretar a expressão.',
      variant: 4,
      limit: 4000,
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
        'Escrevi P(x) como uma multiplicação.',
        'Encontrei as duas raízes.',
        'Conferi pela soma e pelo produto das raízes.',
      ],
      q: 'P(x)=x²−9x+18. Fatore, encontre as raízes e explique como soma e produto confirmam a fatoração.',
      o: [],
      e: 'P(x) = (x − 3)(x − 6). As raízes são 3 e 6. A soma é 9 e o produto é 18.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 2,
      limit: 4000,
    },
    {
      i: 392,
      j: 0,
      t: 'polinomio',
      kind: 'justification',
      rubric: [
        'Escrevi P(x) como uma multiplicação.',
        'Encontrei as duas raízes.',
        'Conferi pela soma e pelo produto das raízes.',
      ],
      q: 'P(x)=x²−6x+8. Fatore, encontre as raízes e explique como soma e produto confirmam a fatoração.',
      o: [],
      e: 'P(x) = (x − 2)(x − 4). As raízes são 2 e 4. A soma é 6 e o produto é 8.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 3,
      limit: 4000,
    },
    {
      i: 393,
      j: 0,
      t: 'polinomio',
      kind: 'justification',
      rubric: [
        'Escrevi P(x) como uma multiplicação.',
        'Encontrei as duas raízes.',
        'Conferi pela soma e pelo produto das raízes.',
      ],
      q: 'P(x)=x²−8x+15. Fatore, encontre as raízes e explique como soma e produto confirmam a fatoração.',
      o: [],
      e: 'P(x) = (x − 3)(x − 5). As raízes são 3 e 5. A soma é 8 e o produto é 15.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 4,
      limit: 4000,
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
        'Disse que o ângulo de fora e o vizinho de dentro somam 180°.',
        'Disse que os três ângulos de dentro somam 180°.',
        'Comparei as duas somas para chegar à conclusão.',
      ],
      q: 'Em um triângulo, o ângulo externo num vértice é igual à soma dos dois internos não adjacentes. Prove essa relação.',
      o: [],
      e: 'O externo e o interno adjacente somam 180°. Os três internos também somam 180°. Subtrair o adjacente nas duas expressões deixa a soma dos outros dois.',
      hint: 'Teste um caso pequeno e registre sua estratégia.',
      variant: 1,
      limit: 4000,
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
        'Contei a mudança do raio e a da altura.',
        'Disse que o raio muda a área da base duas vezes.',
        'Expliquei por que o volume dobra.',
      ],
      q: 'Um recipiente cilíndrico tem raio dobrado e altura reduzida à metade. Compare os volumes e explique.',
      o: [],
      e: 'Vnovo=π(2r)²(h/2)=2πr²h: o volume dobra.',
      hint: 'Identifique base, altura perpendicular e a grandeza pedida.',
      variant: 1,
      limit: 4000,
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
    'Teste se Ana com Ivo e Ivo com Ana são a mesma equipe.',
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
  get('board').dataset.lesson = D.t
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
        esc(openQ() ? 'Revisão registrada' : ans || 'Montagem conferida') +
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
