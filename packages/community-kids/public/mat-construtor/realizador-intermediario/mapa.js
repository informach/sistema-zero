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
      q: 'Forme o maior número de três algarismos usando uma vez cada um: 0, 6, 7.',
      o: [],
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
    },
    {
      i: 302,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Forme o maior número de três algarismos usando uma vez cada um: 0, 2, 3.',
      o: [],
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
    },
    {
      i: 303,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Forme o maior número de três algarismos usando uma vez cada um: 0, 3, 4.',
      o: [],
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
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
      q: 'Numa fila de 16 pessoas, A está na posição 3 da esquerda e B na posição 4 da direita. Quantas pessoas há entre elas?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 314,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Numa fila de 12 pessoas, A está na posição 3 da esquerda e B na posição 4 da direita. Quantas pessoas há entre elas?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 315,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Numa fila de 13 pessoas, A está na posição 3 da esquerda e B na posição 4 da direita. Quantas pessoas há entre elas?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'Duas peças iguais e mais 6 unidades somam 12. Quanto vale cada peça?',
      o: [],
      hint: 'Mostre o que os dois lados representam e preserve a equivalência.',
    },
    {
      i: 306,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: 'Duas peças iguais e mais 2 unidades somam 10. Quanto vale cada peça?',
      o: [],
      hint: 'Mostre o que os dois lados representam e preserve a equivalência.',
    },
    {
      i: 307,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: 'Duas peças iguais e mais 3 unidades somam 13. Quanto vale cada peça?',
      o: [],
      hint: 'Mostre o que os dois lados representam e preserve a equivalência.',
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
      q: 'Calcule 4006−1736. Confira somando de volta.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 387,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Calcule 4002−1746. Confira somando de volta.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 388,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Calcule 4003−1756. Confira somando de volta.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'Um retângulo mede 26 por 13. Divida os dois lados em dezenas e unidades. Qual é a soma das quatro áreas?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 391,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Um retângulo mede 22 por 14. Divida os dois lados em dezenas e unidades. Qual é a soma das quatro áreas?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 392,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Um retângulo mede 23 por 15. Divida os dois lados em dezenas e unidades. Qual é a soma das quatro áreas?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'Guarde 19 peças em caixas que comportam no máximo 3. Qual é a menor quantidade de caixas para guardar todas?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 346,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Guarde 9 peças em caixas que comportam no máximo 4. Qual é a menor quantidade de caixas para guardar todas?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 347,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Guarde 16 peças em caixas que comportam no máximo 5. Qual é a menor quantidade de caixas para guardar todas?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'Qual é o resto de 1123 dividido por 7?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 395,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Qual é o resto de 1044 dividido por 7?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 396,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Qual é o resto de 1065 dividido por 7?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'Dois sinais repetem a cada 24 e 36 segundos. Tocam juntos agora. Daqui a quantos segundos voltam a coincidir?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 404,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Dois sinais repetem a cada 8 e 12 segundos. Tocam juntos agora. Daqui a quantos segundos voltam a coincidir?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 405,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Dois sinais repetem a cada 12 e 18 segundos. Tocam juntos agora. Daqui a quantos segundos voltam a coincidir?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'Uma sessão começa às 8h40 e termina às 10h10. Quantos minutos dura?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 318,
      j: 0,
      t: 'relogio',
      kind: 'numeric',
      q: 'Uma sessão começa às 8h20 e termina às 10h10. Quantos minutos dura?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 319,
      j: 0,
      t: 'relogio',
      kind: 'numeric',
      q: 'Uma sessão começa às 8h25 e termina às 10h10. Quantos minutos dura?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'Um evento começa às 9h45 e dura 90 minutos. Quantos minutos depois das 10h ele termina?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 354,
      j: 0,
      t: 'calendario',
      kind: 'numeric',
      q: 'Um evento começa às 9h45 e dura 70 minutos. Quantos minutos depois das 10h ele termina?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 355,
      j: 0,
      t: 'calendario',
      kind: 'numeric',
      q: 'Um evento começa às 9h45 e dura 75 minutos. Quantos minutos depois das 10h ele termina?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      rubric: ['Identifica o bloco de três.', 'Relaciona resto e posição corretamente.'],
      q: 'Repete-se estrela, círculo, quadrado. Qual símbolo ocupa a posição 57? Explique.',
      o: [],
      e: 'Quadrado. 57 dividido por 3 não deixa resto. Então é o último símbolo do bloco: o quadrado.',
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
      limit: 4000,
    },
    {
      i: 310,
      j: 0,
      t: 'ciclo',
      kind: 'justification',
      rubric: ['Identifica o bloco de três.', 'Relaciona resto e posição corretamente.'],
      q: 'Repete-se estrela, círculo, quadrado. Qual símbolo ocupa a posição 58? Explique.',
      o: [],
      e: 'Estrela. 58 dividido por 3 deixa resto 1. O 1º símbolo do bloco é a estrela.',
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
      limit: 4000,
    },
    {
      i: 311,
      j: 0,
      t: 'ciclo',
      kind: 'justification',
      rubric: ['Identifica o bloco de três.', 'Relaciona resto e posição corretamente.'],
      q: 'Repete-se estrela, círculo, quadrado. Qual símbolo ocupa a posição 59? Explique.',
      o: [],
      e: 'Círculo. 59 dividido por 3 deixa resto 2. O 2º símbolo do bloco é o círculo.',
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
      limit: 4000,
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
      q: 'Uma fita mede 6 metros e outra mede 635 centímetros. Qual é a diferença, em centímetros?',
      o: [],
      hint: 'Use a mesma unidade e observe a diferença entre início e fim.',
    },
    {
      i: 322,
      j: 0,
      t: 'regua',
      kind: 'numeric',
      q: 'Uma fita mede 2 metros e outra mede 235 centímetros. Qual é a diferença, em centímetros?',
      o: [],
      hint: 'Use a mesma unidade e observe a diferença entre início e fim.',
    },
    {
      i: 323,
      j: 0,
      t: 'regua',
      kind: 'numeric',
      q: 'Uma fita mede 3 metros e outra mede 335 centímetros. Qual é a diferença, em centímetros?',
      o: [],
      hint: 'Use a mesma unidade e observe a diferença entre início e fim.',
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
      q: 'Uma caixa suporta 6 kg. Já contém 5650 g. Quantos gramas ainda pode receber?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 350,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: 'Uma caixa suporta 2 kg. Já contém 1650 g. Quantos gramas ainda pode receber?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 351,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: 'Uma caixa suporta 3 kg. Já contém 2650 g. Quantos gramas ainda pode receber?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'Uma coleção tem 36 peças. Usa-se metade dela e depois um terço do que restou. Quantas peças sobram?',
      o: [],
      hint: 'Marque qual é o todo antes e depois de cada ação.',
    },
    {
      i: 367,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma coleção tem 12 peças. Usa-se metade dela e depois um terço do que restou. Quantas peças sobram?',
      o: [],
      hint: 'Marque qual é o todo antes e depois de cada ação.',
    },
    {
      i: 368,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma coleção tem 18 peças. Usa-se metade dela e depois um terço do que restou. Quantas peças sobram?',
      o: [],
      hint: 'Marque qual é o todo antes e depois de cada ação.',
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
      q: 'Um serviço de R$ 600 sobe 20%. Depois tem 25% de desconto sobre o novo preço. Quantos reais ele custa agora?',
      o: [],
      hint: 'Diga a qual quantidade a porcentagem se refere em cada etapa.',
    },
    {
      i: 371,
      j: 0,
      t: 'porcentagem',
      kind: 'numeric',
      q: 'Um serviço de R$ 200 sobe 20%. Depois tem 25% de desconto sobre o novo preço. Quantos reais ele custa agora?',
      o: [],
      hint: 'Diga a qual quantidade a porcentagem se refere em cada etapa.',
    },
    {
      i: 372,
      j: 0,
      t: 'porcentagem',
      kind: 'numeric',
      q: 'Um serviço de R$ 300 sobe 20%. Depois tem 25% de desconto sobre o novo preço. Quantos reais ele custa agora?',
      o: [],
      hint: 'Diga a qual quantidade a porcentagem se refere em cada etapa.',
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
      q: 'Um mapa tem escala 1:6000. Um segmento de 3 cm representa quantos metros?',
      o: [],
      hint: 'Mantenha as grandezas e a unidade identificadas ao comparar a razão.',
    },
    {
      i: 375,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Um mapa tem escala 1:2000. Um segmento de 3 cm representa quantos metros?',
      o: [],
      hint: 'Mantenha as grandezas e a unidade identificadas ao comparar a razão.',
    },
    {
      i: 376,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Um mapa tem escala 1:3000. Um segmento de 3 cm representa quantos metros?',
      o: [],
      hint: 'Mantenha as grandezas e a unidade identificadas ao comparar a razão.',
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
      q: 'Dois triângulos têm a mesma forma. Cada lado do maior mede 2 vezes o lado do menor. O menor tem área 18. Qual é a área do maior?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 447,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Dois triângulos têm a mesma forma. Cada lado do maior mede 2 vezes o lado do menor. O menor tem área 6. Qual é a área do maior?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 448,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Dois triângulos têm a mesma forma. Cada lado do maior mede 2 vezes o lado do menor. O menor tem área 9. Qual é a área do maior?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'Dois quadrados de lado 6 cm são unidos por um lado inteiro. Qual é o perímetro externo?',
      o: [],
      hint: 'Acompanhe somente o contorno externo; observe bordas compartilhadas.',
    },
    {
      i: 379,
      j: 0,
      t: 'perimetro',
      kind: 'numeric',
      q: 'Dois quadrados de lado 2 cm são unidos por um lado inteiro. Qual é o perímetro externo?',
      o: [],
      hint: 'Acompanhe somente o contorno externo; observe bordas compartilhadas.',
    },
    {
      i: 380,
      j: 0,
      t: 'perimetro',
      kind: 'numeric',
      q: 'Dois quadrados de lado 3 cm são unidos por um lado inteiro. Qual é o perímetro externo?',
      o: [],
      hint: 'Acompanhe somente o contorno externo; observe bordas compartilhadas.',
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
      q: 'De um retângulo de 9 por 5 foi recortado um pedaço de 3 por 2. Que área sobrou?',
      o: [],
      hint: 'Marque a superfície contada e explique a unidade quadrada.',
    },
    {
      i: 359,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'De um retângulo de 5 por 6 foi recortado um pedaço de 3 por 2. Que área sobrou?',
      o: [],
      hint: 'Marque a superfície contada e explique a unidade quadrada.',
    },
    {
      i: 360,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'De um retângulo de 6 por 7 foi recortado um pedaço de 3 por 2. Que área sobrou?',
      o: [],
      hint: 'Marque a superfície contada e explique a unidade quadrada.',
    },
    {
      i: 356,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: 'Com 12 quadradinhos, forme um retângulo com lados inteiros. Qual é o menor perímetro?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'As medidas são 13, 6 e 8. Qual é a mediana, isto é, a do meio quando elas estão em ordem?',
      o: [],
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
    },
    {
      i: 342,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'As medidas são 9, 2 e 4. Qual é a mediana, isto é, a do meio quando elas estão em ordem?',
      o: [],
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
    },
    {
      i: 343,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'As medidas são 5, 10 e 3. Qual é a mediana, isto é, a do meio quando elas estão em ordem?',
      o: [],
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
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
      q: '13 pessoas usam A, 9 usam B e 3 usam os dois. Quantas pessoas usam pelo menos um?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 383,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: '9 pessoas usam A, 10 usam B e 3 usam os dois. Quantas pessoas usam pelo menos um?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 384,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: '10 pessoas usam A, 11 usam B e 3 usam os dois. Quantas pessoas usam pelo menos um?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'Cada camiseta tem um tecido e uma cor. Há 6 tecidos e 3 cores, e só uma combinação está em falta. Quantas camisetas diferentes dá para fazer?',
      o: [],
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
    },
    {
      i: 326,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Cada camiseta tem um tecido e uma cor. Há 2 tecidos e 4 cores, e só uma combinação está em falta. Quantas camisetas diferentes dá para fazer?',
      o: [],
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
    },
    {
      i: 327,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Cada camiseta tem um tecido e uma cor. Há 3 tecidos e 5 cores, e só uma combinação está em falta. Quantas camisetas diferentes dá para fazer?',
      o: [],
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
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
      q: 'Distribua 6 objetos iguais entre as caixas A, B e C. Pode haver caixa vazia. De quantos jeitos dá para fazer?',
      o: [],
      hint: 'Confira ordem, repetição e restrições antes de escolher uma contagem.',
    },
    {
      i: 459,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Distribua 2 objetos iguais entre as caixas A, B e C. Pode haver caixa vazia. De quantos jeitos dá para fazer?',
      o: [],
      hint: 'Confira ordem, repetição e restrições antes de escolher uma contagem.',
    },
    {
      i: 460,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Distribua 3 objetos iguais entre as caixas A, B e C. Pode haver caixa vazia. De quantos jeitos dá para fazer?',
      o: [],
      hint: 'Confira ordem, repetição e restrições antes de escolher uma contagem.',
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
      q: 'Um armário tem 6 gavetas. Quantas pastas é preciso guardar, no mínimo, para ter certeza de que alguma gaveta fica com quatro ou mais?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 363,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Um armário tem 2 gavetas. Quantas pastas é preciso guardar, no mínimo, para ter certeza de que alguma gaveta fica com quatro ou mais?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 364,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Um armário tem 3 gavetas. Quantas pastas é preciso guardar, no mínimo, para ter certeza de que alguma gaveta fica com quatro ou mais?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 483,
      j: 0,
      t: 'repeticao-combinatoria',
      kind: 'numeric',
      q: 'Distribua 5 peças iguais entre as caixas A, B e C. Pode haver caixa vazia. De quantos jeitos dá para fazer?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 484,
      j: 0,
      t: 'repeticao-combinatoria',
      kind: 'numeric',
      q: 'Distribua 6 peças iguais entre as caixas A, B e C. Pode haver caixa vazia. De quantos jeitos dá para fazer?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 485,
      j: 0,
      t: 'repeticao-combinatoria',
      kind: 'numeric',
      q: 'Distribua 2 peças iguais entre as caixas A, B e C. Pode haver caixa vazia. De quantos jeitos dá para fazer?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 486,
      j: 0,
      t: 'repeticao-combinatoria',
      kind: 'numeric',
      q: 'Distribua 3 peças iguais entre as caixas A, B e C. Pode haver caixa vazia. De quantos jeitos dá para fazer?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'Um sorteio tem 6 cupons com prêmio e 3 sem prêmio. Saem dois cupons, sem devolver o primeiro. Qual é a chance de os dois terem prêmio?',
      o: [],
      hint: 'Defina os resultados possíveis e confira se têm a mesma chance.',
    },
    {
      i: 429,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Um sorteio tem 2 cupons com prêmio e 4 sem prêmio. Saem dois cupons, sem devolver o primeiro. Qual é a chance de os dois terem prêmio?',
      o: [],
      hint: 'Defina os resultados possíveis e confira se têm a mesma chance.',
    },
    {
      i: 430,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Um sorteio tem 3 cupons com prêmio e 5 sem prêmio. Saem dois cupons, sem devolver o primeiro. Qual é a chance de os dois terem prêmio?',
      o: [],
      hint: 'Defina os resultados possíveis e confira se têm a mesma chance.',
    },
    {
      i: 470,
      j: 0,
      t: 'condicional',
      kind: 'numeric',
      q: 'Uma moeda comum é lançada duas vezes. Qual é a chance de sair cara pelo menos uma vez?',
      o: [],
      hint: 'Atualize o conjunto de possibilidades pela informação recebida.',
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
      q: 'Numa malha de ruas, quantos caminhos diferentes têm 4 passos para a direita e 2 para cima, em qualquer ordem?',
      o: [],
      hint: 'Marque partida, destino e movimentos permitidos antes de contar.',
    },
    {
      i: 330,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Numa malha de ruas, quantos caminhos diferentes têm 2 passos para a direita e 2 para cima, em qualquer ordem?',
      o: [],
      hint: 'Marque partida, destino e movimentos permitidos antes de contar.',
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
      q: 'Uma roda gira um quarto de volta por passo, sempre para o mesmo lado. Depois de 16 passos, quantos quartos ela está à frente do começo? Responda de 0 a 3.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 333,
      j: 0,
      t: 'transformacoes',
      kind: 'numeric',
      q: 'Uma roda gira um quarto de volta por passo, sempre para o mesmo lado. Depois de 12 passos, quantos quartos ela está à frente do começo? Responda de 0 a 3.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 334,
      j: 0,
      t: 'transformacoes',
      kind: 'numeric',
      q: 'Uma roda gira um quarto de volta por passo, sempre para o mesmo lado. Depois de 13 passos, quantos quartos ela está à frente do começo? Responda de 0 a 3.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'A=(0,0) e B=(36,48). Qual é a distância AB?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 425,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'A=(0,0) e B=(12,16). Qual é a distância AB?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 426,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'A=(0,0) e B=(18,24). Qual é a distância AB?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'Uma máquina dobra o número e depois soma 3. Saiu 15. Que número entrou?',
      o: [],
      hint: 'Registre o estado a cada ação e respeite a ordem e a parada.',
    },
    {
      i: 435,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Uma máquina dobra o número e depois soma 4. Saiu 8. Que número entrou?',
      o: [],
      hint: 'Registre o estado a cada ação e respeite a ordem e a parada.',
    },
    {
      i: 436,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Uma máquina dobra o número e depois soma 5. Saiu 11. Que número entrou?',
      o: [],
      hint: 'Registre o estado a cada ação e respeite a ordem e a parada.',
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
      q: 'O plano A custa R$ 6 mais R$ 2 por uso. O B custa R$ 9 mais R$ 1 por uso. Com quantos usos os dois custam o mesmo?',
      o: [],
      hint: 'Relacione entrada, saída e domínio antes de interpretar a expressão.',
    },
    {
      i: 451,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'O plano A custa R$ 2 mais R$ 2 por uso. O B custa R$ 6 mais R$ 1 por uso. Com quantos usos os dois custam o mesmo?',
      o: [],
      hint: 'Relacione entrada, saída e domínio antes de interpretar a expressão.',
    },
    {
      i: 452,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'O plano A custa R$ 3 mais R$ 2 por uso. O B custa R$ 8 mais R$ 1 por uso. Com quantos usos os dois custam o mesmo?',
      o: [],
      hint: 'Relacione entrada, saída e domínio antes de interpretar a expressão.',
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
      q: 'Dois números somam 9; a diferença entre o maior e o menor é 3. Qual é o maior?',
      o: [],
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
    },
    {
      i: 409,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Dois números somam 6; a diferença entre o maior e o menor é 2. Qual é o maior?',
      o: [],
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
    },
    {
      i: 410,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Dois números somam 8; a diferença entre o maior e o menor é 2. Qual é o maior?',
      o: [],
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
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
      q: 'Dois ingressos inteiros e um reduzido custam R$ 24. Um inteiro e um reduzido custam R$ 15. Quanto custa o inteiro?',
      o: [],
      hint: 'Confira o mesmo par de valores nas duas condições.',
    },
    {
      i: 463,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'Dois ingressos inteiros e um reduzido custam R$ 14. Um inteiro e um reduzido custam R$ 8. Quanto custa o inteiro?',
      o: [],
      hint: 'Confira o mesmo par de valores nas duas condições.',
    },
    {
      i: 464,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'Dois ingressos inteiros e um reduzido custam R$ 19. Um inteiro e um reduzido custam R$ 11. Quanto custa o inteiro?',
      o: [],
      hint: 'Confira o mesmo par de valores nas duas condições.',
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
      q: 'Qual é a raiz quadrada de 144? Ela é o número positivo que, multiplicado por ele mesmo, dá 144.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 413,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'Qual é a raiz quadrada de 16? Ela é o número positivo que, multiplicado por ele mesmo, dá 16.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 414,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'Qual é a raiz quadrada de 36? Ela é o número positivo que, multiplicado por ele mesmo, dá 36.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'A raiz quadrada de 37 fica entre dois números inteiros seguidos. Qual é o menor deles?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 489,
      j: 0,
      t: 'radicais',
      kind: 'numeric',
      q: 'A raiz quadrada de 5 fica entre dois números inteiros seguidos. Qual é o menor deles?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 490,
      j: 0,
      t: 'radicais',
      kind: 'numeric',
      q: 'A raiz quadrada de 10 fica entre dois números inteiros seguidos. Qual é o menor deles?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'Quanto vale x³+6x+3 quando x é 2? Esse é o resto da divisão por x−2.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 455,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'Quanto vale x³+2x+4 quando x é 2? Esse é o resto da divisão por x−2.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 456,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'Quanto vale x³+3x+5 quando x é 2? Esse é o resto da divisão por x−2.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'Para números inteiros, vale f(x+y)=f(x)+f(y). Se f(1)=6, quanto vale f(3)?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 481,
      j: 0,
      t: 'funcional',
      kind: 'numeric',
      q: 'Para números inteiros, vale f(x+y)=f(x)+f(y). Se f(1)=2, quanto vale f(4)?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 482,
      j: 0,
      t: 'funcional',
      kind: 'numeric',
      q: 'Para números inteiros, vale f(x+y)=f(x)+f(y). Se f(1)=3, quanto vale f(5)?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'Uma sequência começa com 1 e 6. Cada termo seguinte é a soma dos dois anteriores. Qual é o quinto termo?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 467,
      j: 0,
      t: 'recorrencia',
      kind: 'numeric',
      q: 'Uma sequência começa com 1 e 2. Cada termo seguinte é a soma dos dois anteriores. Qual é o quinto termo?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 468,
      j: 0,
      t: 'recorrencia',
      kind: 'numeric',
      q: 'Uma sequência começa com 1 e 3. Cada termo seguinte é a soma dos dois anteriores. Qual é o quinto termo?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'Qual é a soma dos ângulos internos de um polígono convexo com 9 lados?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 399,
      j: 0,
      t: 'poligonos',
      kind: 'numeric',
      q: 'Qual é a soma dos ângulos internos de um polígono convexo com 5 lados?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 400,
      j: 0,
      t: 'poligonos',
      kind: 'numeric',
      q: 'Qual é a soma dos ângulos internos de um polígono convexo com 6 lados?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 415,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um polígono regular tem 7 lados. Quanto mede a soma dos ângulos internos?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 416,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um polígono regular tem 8 lados. Quanto mede a soma dos ângulos internos?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 417,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um polígono regular tem 4 lados. Quanto mede a soma dos ângulos internos?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 418,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um polígono regular tem 5 lados. Quanto mede a soma dos ângulos internos?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'Uma fatia de círculo tem raio 12 e ângulo de 90°. A área é um número vezes π. Qual é esse número?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 421,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'Uma fatia de círculo tem raio 4 e ângulo de 90°. A área é um número vezes π. Qual é esse número?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 422,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'Uma fatia de círculo tem raio 6 e ângulo de 90°. A área é um número vezes π. Qual é esse número?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'Um retângulo tem um lado 30 e diagonal 78. Qual é o outro lado?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 443,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Um retângulo tem um lado 10 e diagonal 26. Qual é o outro lado?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 444,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Um retângulo tem um lado 15 e diagonal 39. Qual é o outro lado?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 471,
      j: 0,
      t: 'trigonometria',
      kind: 'numeric',
      q: 'Um triângulo tem lados 10 e 12, com um ângulo de 30° entre eles. O seno de 30° é 0,5. Qual é a área?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 472,
      j: 0,
      t: 'trigonometria',
      kind: 'numeric',
      q: 'Um triângulo tem lados 12 e 6, com um ângulo de 30° entre eles. O seno de 30° é 0,5. Qual é a área?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 473,
      j: 0,
      t: 'trigonometria',
      kind: 'numeric',
      q: 'Um triângulo tem lados 4 e 8, com um ângulo de 30° entre eles. O seno de 30° é 0,5. Qual é a área?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 474,
      j: 0,
      t: 'trigonometria',
      kind: 'numeric',
      q: 'Um triângulo tem lados 6 e 10, com um ângulo de 30° entre eles. O seno de 30° é 0,5. Qual é a área?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'Uma construção tem três colunas de alturas 6, 7 e 8, todas apoiadas na mesa e completas. Quantos cubinhos há?',
      o: [],
      hint: 'Diferencie cubos, faces e vistas; confira o que pode ficar escondido.',
    },
    {
      i: 337,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Uma construção tem três colunas de alturas 2, 3 e 4, todas apoiadas na mesa e completas. Quantos cubinhos há?',
      o: [],
      hint: 'Diferencie cubos, faces e vistas; confira o que pode ficar escondido.',
    },
    {
      i: 338,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Uma construção tem três colunas de alturas 3, 4 e 5, todas apoiadas na mesa e completas. Quantos cubinhos há?',
      o: [],
      hint: 'Diferencie cubos, faces e vistas; confira o que pode ficar escondido.',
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
      q: 'Uma pirâmide tem área da base 54 e altura 2. Qual é seu volume?',
      o: [],
      hint: 'Identifique base, altura perpendicular e a grandeza pedida.',
    },
    {
      i: 439,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Uma pirâmide tem área da base 24 e altura 2. Qual é seu volume?',
      o: [],
      hint: 'Identifique base, altura perpendicular e a grandeza pedida.',
    },
    {
      i: 440,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Uma pirâmide tem área da base 45 e altura 2. Qual é seu volume?',
      o: [],
      hint: 'Identifique base, altura perpendicular e a grandeza pedida.',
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
      q: 'Um ponto anda t na direção x, 2t na direção y e 3t na direção z. Quando x + y + z = 36, quanto vale t?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 477,
      j: 0,
      t: 'analitica3d',
      kind: 'numeric',
      q: 'Um ponto anda t na direção x, 2t na direção y e 3t na direção z. Quando x + y + z = 12, quanto vale t?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 478,
      j: 0,
      t: 'analitica3d',
      kind: 'numeric',
      q: 'Um ponto anda t na direção x, 2t na direção y e 3t na direção z. Quando x + y + z = 18, quanto vale t?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      'O painel chama 18 senhas. A sua é a 5ª do início e a de Lia é a 4ª do fim. Quantas senhas há entre vocês?',
      '9',
      '10',
      'Lia ocupa a posição 15. Entre 5 e 15 ficam as posições de 6 a 14.',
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
