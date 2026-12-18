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
      q: 'Um número tem 5 centenas, 6 dezenas e 2 unidades. Qual é ele?',
      o: [],
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
    },
    {
      i: 110,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Um número tem 6 centenas, 3 dezenas e 2 unidades. Qual é ele?',
      o: [],
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
    },
    {
      i: 110,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Um número tem 2 centenas, 4 dezenas e 2 unidades. Qual é ele?',
      o: [],
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
    },
    {
      i: 110,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Um número tem 3 centenas, 5 dezenas e 2 unidades. Qual é ele?',
      o: [],
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
    },
    {
      i: 173,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: 'Qual é o maior número de três algarismos formado usando 0, 5 e 6 uma única vez?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 173,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: 'Qual é o maior número de três algarismos formado usando 0, 6 e 7 uma única vez?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 173,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: 'Qual é o maior número de três algarismos formado usando 0, 2 e 3 uma única vez?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 173,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: 'Qual é o maior número de três algarismos formado usando 0, 3 e 4 uma única vez?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'Há 16 pessoas em fila. Uma está em terceiro lugar da esquerda. Quantas estão antes dela?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 118,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Há 12 pessoas em fila. Uma está em terceiro lugar da esquerda. Quantas estão antes dela?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 118,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Há 13 pessoas em fila. Uma está em terceiro lugar da esquerda. Quantas estão antes dela?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: '6+□=9. Qual é o número escondido?',
      o: [],
      hint: 'Mostre o que os dois lados representam e preserve a equivalência.',
    },
    {
      i: 114,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: '2+□=6. Qual é o número escondido?',
      o: [],
      hint: 'Mostre o que os dois lados representam e preserve a equivalência.',
    },
    {
      i: 114,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: '3+□=8. Qual é o número escondido?',
      o: [],
      hint: 'Mostre o que os dois lados representam e preserve a equivalência.',
    },
    {
      i: 177,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Calcule 1257+2368, mostrando as trocas entre ordens.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 177,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Calcule 1267+2338, mostrando as trocas entre ordens.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 177,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Calcule 1227+2348, mostrando as trocas entre ordens.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 177,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Calcule 1237+2358, mostrando as trocas entre ordens.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 189,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'numeric',
      q: 'Um quadrado mágico tem soma 20. Uma linha contém 8 e 1. Qual é o terceiro número?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 189,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'numeric',
      q: 'Um quadrado mágico tem soma 21. Uma linha contém 8 e 1. Qual é o terceiro número?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 189,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'numeric',
      q: 'Um quadrado mágico tem soma 17. Uma linha contém 8 e 1. Qual é o terceiro número?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 189,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'numeric',
      q: 'Um quadrado mágico tem soma 18. Uma linha contém 8 e 1. Qual é o terceiro número?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'Há 6 caixas com 3 peças em cada. Quantas peças há ao todo?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 161,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Há 2 caixas com 4 peças em cada. Quantas peças há ao todo?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 161,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Há 3 caixas com 5 peças em cada. Quantas peças há ao todo?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 181,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Calcule 25×16 decompondo o segundo fator em 10+6.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 181,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Calcule 26×13 decompondo o segundo fator em 10+3.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 181,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Calcule 22×14 decompondo o segundo fator em 10+4.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 181,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Calcule 23×15 decompondo o segundo fator em 10+5.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 185,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Qual é o quociente inteiro de 1106 dividido por 7?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 185,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Qual é o quociente inteiro de 1123 dividido por 7?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 185,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Qual é o quociente inteiro de 1044 dividido por 7?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 185,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Qual é o quociente inteiro de 1065 dividido por 7?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'Dividindo 19 por 3, qual é o resto?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 21,
      j: 0,
      t: 'divisibilidade',
      kind: 'numeric',
      q: 'Dividindo 9 por 4, qual é o resto?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 21,
      j: 0,
      t: 'divisibilidade',
      kind: 'numeric',
      q: 'Dividindo 16 por 5, qual é o resto?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 409,
      j: 0,
      t: 'paridade',
      kind: 'numeric',
      q: 'Qual é o resto de 15 na divisão por 2?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 410,
      j: 0,
      t: 'paridade',
      kind: 'numeric',
      q: 'Qual é o resto de 17 na divisão por 2?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 316,
      j: 0,
      t: 'relogio',
      kind: 'numeric',
      q: 'Uma tarefa começa às 9h e dura 35 minutos. Quantos minutos depois das 9h ela termina?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 317,
      j: 0,
      t: 'relogio',
      kind: 'numeric',
      q: 'Uma tarefa começa às 9h e dura 40 minutos. Quantos minutos depois das 9h ela termina?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 318,
      j: 0,
      t: 'relogio',
      kind: 'numeric',
      q: 'Uma tarefa começa às 9h e dura 20 minutos. Quantos minutos depois das 9h ela termina?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 319,
      j: 0,
      t: 'relogio',
      kind: 'numeric',
      q: 'Uma tarefa começa às 9h e dura 25 minutos. Quantos minutos depois das 9h ela termina?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 169,
      j: 0,
      t: 'calendario',
      kind: 'numeric',
      q: 'Hoje é segunda-feira. Daqui a 35 dias, quantos dias terão passado depois da última segunda-feira?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 169,
      j: 0,
      t: 'calendario',
      kind: 'numeric',
      q: 'Hoje é segunda-feira. Daqui a 42 dias, quantos dias terão passado depois da última segunda-feira?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 169,
      j: 0,
      t: 'calendario',
      kind: 'numeric',
      q: 'Hoje é segunda-feira. Daqui a 14 dias, quantos dias terão passado depois da última segunda-feira?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 169,
      j: 0,
      t: 'calendario',
      kind: 'numeric',
      q: 'Hoje é segunda-feira. Daqui a 21 dias, quantos dias terão passado depois da última segunda-feira?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'A sequência começa em 6 e aumenta sempre de 3 em 3. Qual é o quarto termo?',
      o: [],
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
    },
    {
      i: 126,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: 'A sequência começa em 2 e aumenta sempre de 3 em 3. Qual é o quarto termo?',
      o: [],
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
    },
    {
      i: 126,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: 'A sequência começa em 3 e aumenta sempre de 3 em 3. Qual é o quarto termo?',
      o: [],
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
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
      q: 'Uma fita começa na marca 6 e termina na marca 9 de uma régua em centímetros. Quanto mede?',
      o: [],
      hint: 'Use a mesma unidade e observe a diferença entre início e fim.',
    },
    {
      i: 322,
      j: 0,
      t: 'regua',
      kind: 'numeric',
      q: 'Uma fita começa na marca 2 e termina na marca 6 de uma régua em centímetros. Quanto mede?',
      o: [],
      hint: 'Use a mesma unidade e observe a diferença entre início e fim.',
    },
    {
      i: 323,
      j: 0,
      t: 'regua',
      kind: 'numeric',
      q: 'Uma fita começa na marca 3 e termina na marca 8 de uma régua em centímetros. Quanto mede?',
      o: [],
      hint: 'Use a mesma unidade e observe a diferença entre início e fim.',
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
      q: '6 metros correspondem a quantos centímetros?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 165,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: '2 metros correspondem a quantos centímetros?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 165,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: '3 metros correspondem a quantos centímetros?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 134,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Qual é o máximo divisor comum de 30 e 45?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 134,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Qual é o máximo divisor comum de 36 e 54?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 134,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Qual é o máximo divisor comum de 12 e 18?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 134,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Qual é o máximo divisor comum de 18 e 27?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 122,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma fita de 30 cm é repartida em seis partes iguais. Quanto mede cada parte?',
      o: [],
      hint: 'Marque qual é o todo antes e depois de cada ação.',
    },
    {
      i: 122,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma fita de 36 cm é repartida em seis partes iguais. Quanto mede cada parte?',
      o: [],
      hint: 'Marque qual é o todo antes e depois de cada ação.',
    },
    {
      i: 122,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma fita de 12 cm é repartida em seis partes iguais. Quanto mede cada parte?',
      o: [],
      hint: 'Marque qual é o todo antes e depois de cada ação.',
    },
    {
      i: 122,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma fita de 18 cm é repartida em seis partes iguais. Quanto mede cada parte?',
      o: [],
      hint: 'Marque qual é o todo antes e depois de cada ação.',
    },
    {
      i: 369,
      j: 0,
      t: 'porcentagem',
      kind: 'numeric',
      q: 'Quanto é 25% de 100?',
      o: [],
      hint: 'Diga a qual quantidade a porcentagem se refere em cada etapa.',
    },
    {
      i: 370,
      j: 0,
      t: 'porcentagem',
      kind: 'numeric',
      q: 'Quanto é 25% de 120?',
      o: [],
      hint: 'Diga a qual quantidade a porcentagem se refere em cada etapa.',
    },
    {
      i: 371,
      j: 0,
      t: 'porcentagem',
      kind: 'numeric',
      q: 'Quanto é 25% de 40?',
      o: [],
      hint: 'Diga a qual quantidade a porcentagem se refere em cada etapa.',
    },
    {
      i: 372,
      j: 0,
      t: 'porcentagem',
      kind: 'numeric',
      q: 'Quanto é 25% de 60?',
      o: [],
      hint: 'Diga a qual quantidade a porcentagem se refere em cada etapa.',
    },
    {
      i: 130,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Para cada 5 peças claras há 6 escuras. Se há 10 claras, quantas escuras mantêm a razão?',
      o: [],
      hint: 'Mantenha as grandezas e a unidade identificadas ao comparar a razão.',
    },
    {
      i: 130,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Para cada 6 peças claras há 3 escuras. Se há 12 claras, quantas escuras mantêm a razão?',
      o: [],
      hint: 'Mantenha as grandezas e a unidade identificadas ao comparar a razão.',
    },
    {
      i: 130,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Para cada 2 peças claras há 4 escuras. Se há 4 claras, quantas escuras mantêm a razão?',
      o: [],
      hint: 'Mantenha as grandezas e a unidade identificadas ao comparar a razão.',
    },
    {
      i: 130,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Para cada 3 peças claras há 5 escuras. Se há 6 claras, quantas escuras mantêm a razão?',
      o: [],
      hint: 'Mantenha as grandezas e a unidade identificadas ao comparar a razão.',
    },
    {
      i: 49,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Uma figura tem um lado de 5 cm e é ampliada por fator 3. Quanto mede o lado correspondente?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 49,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Uma figura tem um lado de 6 cm e é ampliada por fator 3. Quanto mede o lado correspondente?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 49,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Uma figura tem um lado de 2 cm e é ampliada por fator 3. Quanto mede o lado correspondente?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 49,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Uma figura tem um lado de 3 cm e é ampliada por fator 3. Quanto mede o lado correspondente?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'Um retângulo tem lados 6 cm e 3 cm. Qual é o perímetro?',
      o: [],
      hint: 'Acompanhe somente o contorno externo; observe bordas compartilhadas.',
    },
    {
      i: 379,
      j: 0,
      t: 'perimetro',
      kind: 'numeric',
      q: 'Um retângulo tem lados 2 cm e 4 cm. Qual é o perímetro?',
      o: [],
      hint: 'Acompanhe somente o contorno externo; observe bordas compartilhadas.',
    },
    {
      i: 380,
      j: 0,
      t: 'perimetro',
      kind: 'numeric',
      q: 'Um retângulo tem lados 3 cm e 5 cm. Qual é o perímetro?',
      o: [],
      hint: 'Acompanhe somente o contorno externo; observe bordas compartilhadas.',
    },
    {
      i: 145,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um retângulo tem 5 linhas e 6 colunas de quadradinhos unitários. Qual é a área?',
      o: [],
      hint: 'Marque a superfície contada e explique a unidade quadrada.',
    },
    {
      i: 145,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um retângulo tem 6 linhas e 3 colunas de quadradinhos unitários. Qual é a área?',
      o: [],
      hint: 'Marque a superfície contada e explique a unidade quadrada.',
    },
    {
      i: 145,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um retângulo tem 2 linhas e 4 colunas de quadradinhos unitários. Qual é a área?',
      o: [],
      hint: 'Marque a superfície contada e explique a unidade quadrada.',
    },
    {
      i: 145,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um retângulo tem 3 linhas e 5 colunas de quadradinhos unitários. Qual é a área?',
      o: [],
      hint: 'Marque a superfície contada e explique a unidade quadrada.',
    },
    {
      i: 93,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'Uma tabela tem frequências 5, 6 e 3 em categorias exclusivas. Qual é o total?',
      o: [],
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
    },
    {
      i: 93,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'Uma tabela tem frequências 6, 3 e 3 em categorias exclusivas. Qual é o total?',
      o: [],
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
    },
    {
      i: 93,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'Uma tabela tem frequências 2, 4 e 3 em categorias exclusivas. Qual é o total?',
      o: [],
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
    },
    {
      i: 93,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'Uma tabela tem frequências 3, 5 e 3 em categorias exclusivas. Qual é o total?',
      o: [],
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
    },
    {
      i: 157,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Um grupo tem 11 participantes; 5 usam somente A e os demais somente B. Quantos usam B?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 157,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Um grupo tem 9 participantes; 6 usam somente A e os demais somente B. Quantos usam B?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 157,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Um grupo tem 6 participantes; 2 usam somente A e os demais somente B. Quantos usam B?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 157,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Um grupo tem 8 participantes; 3 usam somente A e os demais somente B. Quantos usam B?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 138,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Há 5 símbolos e 6 molduras. Cada símbolo pode usar qualquer moldura. Quantos pares diferentes existem?',
      o: [],
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
    },
    {
      i: 138,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Há 6 símbolos e 3 molduras. Cada símbolo pode usar qualquer moldura. Quantos pares diferentes existem?',
      o: [],
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
    },
    {
      i: 138,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Há 2 símbolos e 4 molduras. Cada símbolo pode usar qualquer moldura. Quantos pares diferentes existem?',
      o: [],
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
    },
    {
      i: 138,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Há 3 símbolos e 5 molduras. Cada símbolo pode usar qualquer moldura. Quantos pares diferentes existem?',
      o: [],
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
    },
    {
      i: 69,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Entre 7 pessoas, quantos pares diferentes podem ser escolhidos, sem cargos?',
      o: [],
      hint: 'Confira ordem, repetição e restrições antes de escolher uma contagem.',
    },
    {
      i: 69,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Entre 8 pessoas, quantos pares diferentes podem ser escolhidos, sem cargos?',
      o: [],
      hint: 'Confira ordem, repetição e restrições antes de escolher uma contagem.',
    },
    {
      i: 69,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Entre 4 pessoas, quantos pares diferentes podem ser escolhidos, sem cargos?',
      o: [],
      hint: 'Confira ordem, repetição e restrições antes de escolher uma contagem.',
    },
    {
      i: 69,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Entre 5 pessoas, quantos pares diferentes podem ser escolhidos, sem cargos?',
      o: [],
      hint: 'Confira ordem, repetição e restrições antes de escolher uma contagem.',
    },
    {
      i: 105,
      j: 0,
      t: 'repeticao-combinatoria',
      kind: 'numeric',
      q: 'Quantas palavras diferentes se formam com as letras A, A e B, usando todas?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 25,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Você distribui 6 peças em 5 caixas. Qual é a menor quantidade que alguma caixa certamente terá, ou mais?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 25,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Você distribui 7 peças em 6 caixas. Qual é a menor quantidade que alguma caixa certamente terá, ou mais?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 25,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Você distribui 3 peças em 2 caixas. Qual é a menor quantidade que alguma caixa certamente terá, ou mais?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 25,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: 'Você distribui 4 peças em 3 caixas. Qual é a menor quantidade que alguma caixa certamente terá, ou mais?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 411,
      j: 0,
      t: 'paridade',
      kind: 'numeric',
      q: 'Qual é o resto de 9 na divisão por 2?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 412,
      j: 0,
      t: 'paridade',
      kind: 'numeric',
      q: 'Qual é o resto de 11 na divisão por 2?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 73,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Uma urna tem 5 peças A e 6 peças B, todas com igual chance de retirada. Qual é a chance de A, como fração?',
      o: [],
      hint: 'Defina os resultados possíveis e confira se têm a mesma chance.',
    },
    {
      i: 73,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Uma urna tem 6 peças A e 3 peças B, todas com igual chance de retirada. Qual é a chance de A, como fração?',
      o: [],
      hint: 'Defina os resultados possíveis e confira se têm a mesma chance.',
    },
    {
      i: 73,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Uma urna tem 2 peças A e 4 peças B, todas com igual chance de retirada. Qual é a chance de A, como fração?',
      o: [],
      hint: 'Defina os resultados possíveis e confira se têm a mesma chance.',
    },
    {
      i: 73,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Uma urna tem 3 peças A e 5 peças B, todas com igual chance de retirada. Qual é a chance de A, como fração?',
      o: [],
      hint: 'Defina os resultados possíveis e confira se têm a mesma chance.',
    },
    {
      i: 77,
      j: 0,
      t: 'condicional',
      kind: 'numeric',
      q: 'Um dado justo foi lançado e sabemos que saiu número par. Qual é a probabilidade de ter saído 6?',
      o: [],
      hint: 'Atualize o conjunto de possibilidades pela informação recebida.',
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
      q: 'Uma operação retira duas peças de uma coleção. A paridade da quantidade muda?',
      o: [],
      e: 'Não. Subtrair dois conserva o resto na divisão por dois.',
      hint: 'Compare uma operação com a propriedade que ela pode preservar.',
      limit: 4000,
    },
    {
      i: 101,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Uma máquina dobra a entrada e soma 6. Qual saída produz a entrada 5?',
      o: [],
      hint: 'Registre o estado a cada ação e respeite a ordem e a parada.',
    },
    {
      i: 101,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Uma máquina dobra a entrada e soma 3. Qual saída produz a entrada 6?',
      o: [],
      hint: 'Registre o estado a cada ação e respeite a ordem e a parada.',
    },
    {
      i: 101,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Uma máquina dobra a entrada e soma 4. Qual saída produz a entrada 2?',
      o: [],
      hint: 'Registre o estado a cada ação e respeite a ordem e a parada.',
    },
    {
      i: 101,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Uma máquina dobra a entrada e soma 5. Qual saída produz a entrada 3?',
      o: [],
      hint: 'Registre o estado a cada ação e respeite a ordem e a parada.',
    },
    {
      i: 142,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Um trajeto tem 3 passos para a direita e 2 para cima, sem voltas. Quantos passos tem?',
      o: [],
      hint: 'Marque partida, destino e movimentos permitidos antes de contar.',
    },
    {
      i: 142,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Um trajeto tem 4 passos para a direita e 2 para cima, sem voltas. Quantos passos tem?',
      o: [],
      hint: 'Marque partida, destino e movimentos permitidos antes de contar.',
    },
    {
      i: 142,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Um trajeto tem 2 passos para a direita e 2 para cima, sem voltas. Quantos passos tem?',
      o: [],
      hint: 'Marque partida, destino e movimentos permitidos antes de contar.',
    },
    {
      i: 149,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'O ponto (5,6) anda três unidades para a direita. Qual fica sendo sua coordenada horizontal?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 149,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'O ponto (6,3) anda três unidades para a direita. Qual fica sendo sua coordenada horizontal?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 149,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'O ponto (2,4) anda três unidades para a direita. Qual fica sendo sua coordenada horizontal?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 149,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'O ponto (3,5) anda três unidades para a direita. Qual fica sendo sua coordenada horizontal?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 331,
      j: 0,
      t: 'transformacoes',
      kind: 'numeric',
      q: 'Uma seta aponta para cima. Quantos quartos de volta no mesmo sentido a trazem à direção inicial?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 87,
      j: 0,
      t: 'funcional',
      kind: 'numeric',
      q: 'f(x)=3x é definida nos reais. Quanto vale f(5)?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 87,
      j: 0,
      t: 'funcional',
      kind: 'numeric',
      q: 'f(x)=3x é definida nos reais. Quanto vale f(6)?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 87,
      j: 0,
      t: 'funcional',
      kind: 'numeric',
      q: 'f(x)=3x é definida nos reais. Quanto vale f(2)?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 87,
      j: 0,
      t: 'funcional',
      kind: 'numeric',
      q: 'f(x)=3x é definida nos reais. Quanto vale f(3)?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 53,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'Se f(x)=2x+5, quanto vale f(6)?',
      o: [],
      hint: 'Relacione entrada, saída e domínio antes de interpretar a expressão.',
    },
    {
      i: 53,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'Se f(x)=2x+6, quanto vale f(3)?',
      o: [],
      hint: 'Relacione entrada, saída e domínio antes de interpretar a expressão.',
    },
    {
      i: 53,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'Se f(x)=2x+2, quanto vale f(4)?',
      o: [],
      hint: 'Relacione entrada, saída e domínio antes de interpretar a expressão.',
    },
    {
      i: 53,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'Se f(x)=2x+3, quanto vale f(5)?',
      o: [],
      hint: 'Relacione entrada, saída e domínio antes de interpretar a expressão.',
    },
    {
      i: 29,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Resolva 3x+5=23.',
      o: [],
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
    },
    {
      i: 29,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Resolva 3x+6=15.',
      o: [],
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
    },
    {
      i: 29,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Resolva 3x+2=14.',
      o: [],
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
    },
    {
      i: 29,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Resolva 3x+3=18.',
      o: [],
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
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
      q: 'x+y=15 e x−y=3. Quanto vale x?',
      o: [],
      hint: 'Confira o mesmo par de valores nas duas condições.',
    },
    {
      i: 97,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'x+y=8 e x−y=4. Quanto vale x?',
      o: [],
      hint: 'Confira o mesmo par de valores nas duas condições.',
    },
    {
      i: 97,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'x+y=11 e x−y=5. Quanto vale x?',
      o: [],
      hint: 'Confira o mesmo par de valores nas duas condições.',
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
      q: 'Quanto vale 2 elevado a 6?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 33,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'Quanto vale 2 elevado a 2?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 33,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'Quanto vale 2 elevado a 3?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 106,
      j: 0,
      t: 'radicais',
      kind: 'numeric',
      q: 'Qual é a raiz quadrada não negativa de 25?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 106,
      j: 0,
      t: 'radicais',
      kind: 'numeric',
      q: 'Qual é a raiz quadrada não negativa de 36?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 106,
      j: 0,
      t: 'radicais',
      kind: 'numeric',
      q: 'Qual é a raiz quadrada não negativa de 4?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 106,
      j: 0,
      t: 'radicais',
      kind: 'numeric',
      q: 'Qual é a raiz quadrada não negativa de 9?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 57,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'P(x)=x²−5x+6. Calcule P(1).',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 57,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'P(x)=x²−6x+3. Calcule P(1).',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 57,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'P(x)=x²−2x+4. Calcule P(1).',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 57,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'P(x)=x²−3x+5. Calcule P(1).',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 61,
      j: 0,
      t: 'recorrencia',
      kind: 'numeric',
      q: 'Uma PA começa em 5 e tem razão 3. Qual é o décimo termo?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 61,
      j: 0,
      t: 'recorrencia',
      kind: 'numeric',
      q: 'Uma PA começa em 6 e tem razão 3. Qual é o décimo termo?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 61,
      j: 0,
      t: 'recorrencia',
      kind: 'numeric',
      q: 'Uma PA começa em 2 e tem razão 3. Qual é o décimo termo?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 61,
      j: 0,
      t: 'recorrencia',
      kind: 'numeric',
      q: 'Uma PA começa em 3 e tem razão 3. Qual é o décimo termo?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 65,
      j: 0,
      t: 'inducao',
      kind: 'numeric',
      q: 'Calcule a soma dos primeiros 7 números ímpares, sabendo que ela é n².',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 65,
      j: 0,
      t: 'inducao',
      kind: 'numeric',
      q: 'Calcule a soma dos primeiros 8 números ímpares, sabendo que ela é n².',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 65,
      j: 0,
      t: 'inducao',
      kind: 'numeric',
      q: 'Calcule a soma dos primeiros 4 números ímpares, sabendo que ela é n².',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 65,
      j: 0,
      t: 'inducao',
      kind: 'numeric',
      q: 'Calcule a soma dos primeiros 5 números ímpares, sabendo que ela é n².',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 37,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um triângulo tem ângulos de 35° e 55°. Quanto mede o terceiro?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 37,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um triângulo tem ângulos de 36° e 54°. Quanto mede o terceiro?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 37,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um triângulo tem ângulos de 32° e 58°. Quanto mede o terceiro?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 37,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um triângulo tem ângulos de 33° e 57°. Quanto mede o terceiro?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 397,
      j: 0,
      t: 'poligonos',
      kind: 'numeric',
      q: 'Um polígono convexo tem 8 lados. Em quantos triângulos ele se divide ao traçar todas as diagonais a partir de um vértice?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 398,
      j: 0,
      t: 'poligonos',
      kind: 'numeric',
      q: 'Um polígono convexo tem 9 lados. Em quantos triângulos ele se divide ao traçar todas as diagonais a partir de um vértice?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 399,
      j: 0,
      t: 'poligonos',
      kind: 'numeric',
      q: 'Um polígono convexo tem 5 lados. Em quantos triângulos ele se divide ao traçar todas as diagonais a partir de um vértice?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 400,
      j: 0,
      t: 'poligonos',
      kind: 'numeric',
      q: 'Um polígono convexo tem 6 lados. Em quantos triângulos ele se divide ao traçar todas as diagonais a partir de um vértice?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 45,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'Qual é a área dividida por π de um círculo de raio 5?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 45,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'Qual é a área dividida por π de um círculo de raio 6?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 45,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'Qual é a área dividida por π de um círculo de raio 2?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 45,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'Qual é a área dividida por π de um círculo de raio 3?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 41,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Um triângulo retângulo tem catetos 15 e 20 cm. Qual é a hipotenusa?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 41,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Um triângulo retângulo tem catetos 18 e 24 cm. Qual é a hipotenusa?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 41,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Um triângulo retângulo tem catetos 6 e 8 cm. Qual é a hipotenusa?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 41,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Um triângulo retângulo tem catetos 9 e 12 cm. Qual é a hipotenusa?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 78,
      j: 0,
      t: 'trigonometria',
      kind: 'numeric',
      q: 'Num triângulo retângulo, os catetos são 15 e 20. Qual é o seno do ângulo oposto ao cateto 15?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 78,
      j: 0,
      t: 'trigonometria',
      kind: 'numeric',
      q: 'Num triângulo retângulo, os catetos são 18 e 24. Qual é o seno do ângulo oposto ao cateto 18?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 78,
      j: 0,
      t: 'trigonometria',
      kind: 'numeric',
      q: 'Num triângulo retângulo, os catetos são 6 e 8. Qual é o seno do ângulo oposto ao cateto 6?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 78,
      j: 0,
      t: 'trigonometria',
      kind: 'numeric',
      q: 'Num triângulo retângulo, os catetos são 9 e 12. Qual é o seno do ângulo oposto ao cateto 9?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      q: 'Um bloco tem 6 cubinhos de comprimento, 2 de largura e 2 de altura, sem vazios. Quantos cubinhos há?',
      o: [],
      hint: 'Diferencie cubos, faces e vistas; confira o que pode ficar escondido.',
    },
    {
      i: 153,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Um bloco tem 2 cubinhos de comprimento, 2 de largura e 2 de altura, sem vazios. Quantos cubinhos há?',
      o: [],
      hint: 'Diferencie cubos, faces e vistas; confira o que pode ficar escondido.',
    },
    {
      i: 153,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Um bloco tem 3 cubinhos de comprimento, 2 de largura e 2 de altura, sem vazios. Quantos cubinhos há?',
      o: [],
      hint: 'Diferencie cubos, faces e vistas; confira o que pode ficar escondido.',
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
      q: 'Um bloco retangular tem dimensões 6, 3 e 2. Qual é seu volume?',
      o: [],
      hint: 'Identifique base, altura perpendicular e a grandeza pedida.',
    },
    {
      i: 82,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Um bloco retangular tem dimensões 2, 4 e 2. Qual é seu volume?',
      o: [],
      hint: 'Identifique base, altura perpendicular e a grandeza pedida.',
    },
    {
      i: 82,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Um bloco retangular tem dimensões 3, 5 e 2. Qual é seu volume?',
      o: [],
      hint: 'Identifique base, altura perpendicular e a grandeza pedida.',
    },
    {
      i: 86,
      j: 0,
      t: 'analitica3d',
      kind: 'numeric',
      q: 'Qual é a distância da origem ao ponto (2,3,6)?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 193,
      j: 0,
      t: 'oficina-pecas',
      kind: 'numeric',
      q: 'Antes de montar, as peças têm, respectivamente, 3, 4, 5 unidades. Quantas unidades há ao todo? Conte todas as camadas.',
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
  games = [
    [
      'Códigos e posições',
      [0, 1, 2, 3],
      [4, 5, 6, 7],
      [8, 9, 10, 11],
      'Para numerar um lote, use 0, 4 e 9 uma vez cada. Qual é o menor código de três algarismos sem zero inicial?',
    ],
    [
      'Somas e saldos',
      [12, 13, 14, 15],
      [16, 17, 18, 19],
      [20, 21, 22, 23],
      'O saldo de uma coluna é 30. Dois lançamentos somam 17. Qual valor completa a coluna?',
    ],
    [
      'Produtos e lotes',
      [24, 25, 26],
      [27, 28],
      [29, 30, 31],
      'Um estúdio imprime 19 folhas para cada um de 24 kits. Que conta dá o total?',
    ],
    [
      'Divisão e sobras',
      [32, 33, 34, 35],
      [36, 37, 38, 39],
      [40, 41],
      'Um painel troca de cor a cada dia num ciclo de 6 dias. Após 38 trocas, qual o avanço dentro do ciclo?',
    ],
    [
      'Horários e ciclos',
      [42, 43, 44, 45],
      [46, 47, 48, 49],
      [50, 51, 52, 53],
      'Uma escala de plantão se repete a cada 7 dias. Seu turno foi na terça. Que dia será 16 dias depois?',
    ],
    [
      'Medidas e cortes',
      [54, 55, 56, 57],
      [58, 59, 60, 61],
      [62, 63, 64, 65],
      'Cabos de 1,2 m e 2 m serão cortados sem sobras. Qual o maior corte comum?',
    ],
    [
      'Frações e descontos',
      [66, 67, 68],
      [69, 70],
      [71, 72, 73],
      'Um curso de R$ 240 tem 25% de desconto. Qual valor você paga?',
    ],
    [
      'Razões e escalas',
      [74, 75, 76],
      [77, 78],
      [79, 80, 81],
      'Uma planta usa escala 1 para 50. Uma parede mede 8 cm no papel. Quanto mede no local?',
    ],
    [
      'Pisos e contornos',
      [82, 83, 84],
      [85, 86],
      [87, 88, 89],
      'Um piso de 6 por 4 metros recebe placas quadradas de 50 cm de lado. Quantas placas inteiras cabem?',
    ],
    [
      'Leitura de dados',
      [90, 91, 92],
      [93, 94],
      [95, 96, 97],
      'Um relatório conta 26 inscrições presenciais e 18 remotas. Quatro pessoas se inscreveram nas duas. Quantas pessoas distintas há?',
    ],
    [
      'Pares e escolhas',
      [98, 99, 100, 101],
      [102, 103, 104, 105],
      [106],
      'Há seis candidatos para dois cargos diferentes. Quantas duplas com funções definidas existem?',
    ],
    [
      'Distribuições',
      [107, 108],
      [109, 110],
      [111, 112],
      'Treze estudantes entram em quatro salas. Alguma sala tem ao menos quatro?',
    ],
    [
      'Probabilidade',
      [113, 114],
      [115, 116],
      [117],
      'Um dado justo mostrou um resultado acima de 3. Qual a chance de ser par?',
    ],
    [
      'Condições e regras',
      [118],
      [119],
      [120, 121, 122, 123],
      'O sistema libera quem tem senha e convite. Uma pessoa com convite e sem senha pode entrar por essa regra?',
    ],
    [
      'Rotas e posições',
      [124, 125, 126],
      [127, 128, 129, 130],
      [131],
      'Uma rota anda três quadras para leste, faz um quarto de volta à esquerda e segue duas quadras. Onde termina em relação ao início?',
    ],
    [
      'Funções e custos',
      [132, 133, 134],
      [135, 136],
      [137, 138, 139],
      'Uma plataforma cobra R$ 4 por uso e uma taxa única de R$ 9. Quanto custam cinco usos?',
    ],
    [
      'Equações e sistemas',
      [140, 141, 142],
      [143, 144],
      [145, 146, 147],
      'Uma sessão vendeu 40 ingressos. Houve 8 inteiras a mais que meias. Quantas inteiras foram vendidas?',
    ],
    [
      'Potências e raízes',
      [148, 149, 150],
      [151, 152],
      [153, 154, 155],
      'A versão ampliada de uma imagem quadrada tem o quádruplo de pixels da original. Qual o fator entre os lados?',
    ],
    [
      'Valores de polinômios',
      [156],
      [157, 158],
      [159],
      'Uma peça sai da linha de montagem quando o erro P(x) = x² − 5x + 6 é zero. Qual ajuste atende ao critério?',
    ],
    [
      'Sequências e somas',
      [160, 161, 162, 163],
      [164, 165],
      [166, 167],
      'Uma arquibancada tem 12 lugares na primeira fila e ganha 3 por fila. Quantos há na oitava?',
    ],
    [
      'Ângulos e divisões',
      [168, 169, 170],
      [171, 172],
      [173, 174, 175],
      'Uma chapa hexagonal convexa será dividida em triângulos por cortes a partir do mesmo vértice. Quantos triângulos se formam?',
    ],
    [
      'Áreas circulares',
      [176],
      [177, 178],
      [179],
      'Uma praça circular de raio 10 m tem um canteiro concêntrico de raio 6 m. Qual a área livre?',
    ],
    [
      'Triângulos e cabos',
      [180, 181, 182],
      [183, 184],
      [185, 186, 187],
      'Um cabo de 13 m sobe 5 m na vertical. Qual é a projeção horizontal do cabo esticado?',
    ],
    [
      'Volume e distância',
      [188, 189, 190, 191],
      [192, 193, 194, 195],
      [196],
      'Um sensor vai de (0, 0, 0) a (3, 4, 12) em linha reta. Que distância percorre?',
    ],
    [
      'Oficina 3D',
      [197],
      [198],
      [199],
      'Na foto frontal de uma caixa, você vê três colunas de dois cubos. É possível afirmar que a caixa contém doze cubos?',
    ],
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
      'Uma chapa hexagonal convexa será dividida em triângulos por cortes a partir do mesmo vértice. Quantos triângulos se formam?',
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
  reasons = [
    [
      'A centena deve ser a menor opção não nula. Depois vem o zero.',
      'O zero pode abrir qualquer número de três algarismos.',
      'A unidade determina qual número é menor.',
    ],
    [
      'A soma das três parcelas precisa fechar em 30.',
      'Somar 17 ao saldo dá a parcela ausente.',
      'A terceira parcela é a média das outras.',
    ],
    [
      'Ao estimar 20 por kit, sobra uma folha em cada um dos 24 kits.',
      'Só se desconta uma folha do pedido inteiro.',
      'A quantidade de kits também cai para 19.',
    ],
    [
      'Seis ciclos usam 36 trocas e sobram duas.',
      'O número de ciclos completos é o avanço final.',
      'Basta dividir 38 por 2.',
    ],
    [
      'Duas semanas completas devolvem a terça. Restam dois dias.',
      'O dia do plantão já conta como o primeiro avanço.',
      'Um mês sempre tem quatro semanas completas.',
    ],
    [
      '120 e 200 são múltiplos de 40 e os quocientes 3 e 5 são coprimos.',
      'Basta verificar o cabo menor.',
      'O maior corte é sempre metade do menor cabo.',
    ],
    [
      'O desconto é um quarto do preço. Restam três quartos para pagar.',
      'O desconto é igual ao valor final.',
      'Basta subtrair 25 reais do preço inicial.',
    ],
    [
      'O comprimento real é de 400 cm. Cada metro tem 100 cm.',
      'O comprimento real é de 400 cm. Cada metro tem 10 cm.',
      'Multiplicar por 50 já dá o comprimento em metros.',
    ],
    [
      'Há 12 placas de comprimento e 8 de largura.',
      'Cada placa cobre meio metro quadrado.',
      'Basta dobrar o perímetro do piso.',
    ],
    [
      'Na soma das listas, cada uma das quatro repetições entra uma vez a mais.',
      'Toda inscrição representa uma pessoa diferente.',
      'Uma pessoa presente nas duas listas deve sair das duas.',
    ],
    [
      'Há seis escolhas para o primeiro cargo e cinco para o segundo.',
      'Inverter as funções não altera o resultado.',
      'Cada pessoa pode ocupar as duas vagas ao mesmo tempo.',
    ],
    [
      'Com três por sala caberiam no máximo doze.',
      'Basta colocar três em cada sala e encerrar a distribuição.',
      'É necessário que as quatro salas tenham o mesmo tamanho de grupo.',
    ],
    [
      'Entre 4, 5 e 6 há dois resultados pares.',
      'Os seis resultados continuam possíveis.',
      'O único resultado par é 6.',
    ],
    [
      'A conjunção exige as duas condições ao mesmo tempo.',
      'Convite e senha são alternativas equivalentes.',
      'Uma condição verdadeira torna qualquer regra verdadeira.',
    ],
    [
      'O giro muda a direção. Apenas os três primeiros passos afetam o deslocamento para leste.',
      'O giro mantém o sentido do deslocamento.',
      'O total de passos é sempre a distância em linha reta.',
    ],
    [
      'A parcela fixa entra só uma vez, depois dos cinco usos.',
      'A taxa de R$ 9 se repete por uso.',
      'A parcela fixa também é multiplicada por quatro.',
    ],
    [
      'Ao somar total e diferença, contamos as inteiras duas vezes.',
      'Subtrair a diferença já fornece as inteiras.',
      'O total precisa ser dividido pela diferença.',
    ],
    [
      'O fator de área é o quadrado do fator linear.',
      'Número de pixels e lado sempre crescem pelo mesmo fator.',
      'Para dobrar o lado, a área deve ser dividida por dois.',
    ],
    [
      'Substituindo 2, obtemos 4 − 10 + 6 = 0.',
      'Basta que o quadrado do ajuste seja positivo.',
      'A soma dos coeficientes é o valor de P para toda entrada.',
    ],
    [
      'Da primeira à oitava fila há sete aumentos.',
      'Há oito aumentos porque há oito filas.',
      'O aumento de 3 só ocorre uma vez.',
    ],
    [
      'O primeiro e o último lado que saem do vértice escolhido delimitam a abertura. Os outros quatro lados formam as bases dos triângulos.',
      'Todo vértice exige um triângulo separado.',
      'Cada diagonal cria dois triângulos novos.',
    ],
    [
      'Subtraímos as duas áreas, ambas em metros quadrados.',
      'Elevamos ao quadrado a diferença dos raios.',
      'O raio menor deve ser subtraído só após a multiplicação por π.',
    ],
    [
      'O quadrado da projeção é 169 menos 25.',
      'Os comprimentos dos catetos somam a hipotenusa.',
      'O cabo é um cateto do triângulo.',
    ],
    [
      'A projeção mede 5 e forma um triângulo retângulo com a altura 12.',
      'O trajeto reto soma as três distâncias nos eixos.',
      'A altura não interfere na distância espacial.',
    ],
    [
      'Uma fileira de seis cubos e duas fileiras de seis têm a mesma vista frontal.',
      'Observar seis quadrados garante dois cubos atrás de cada um.',
      'A frente mostra toda a profundidade da caixa.',
    ],
  ]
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
  review = !!draft?.review && openQ()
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
      ? 'Revise sua explicação.'
      : D.label ||
        {
          ordering: 'Toque nos passos em ordem. Toque de novo para retirar.',
          pieces: 'Use todas as peças. Confira as duas camadas.',
          justification: 'Justifique sua conclusão.',
        }[D.kind] ||
        (options.length ? 'Escolha sua resposta.' : 'Qual é sua resposta?')
  get('answer').innerHTML = win
    ? '<strong class="ok">✓ ' +
      esc(openQ() ? 'Revisão registrada' : ans || 'Montagem conferida') +
      '</strong>'
    : openQ()
      ? '<textarea id="written" placeholder="Minha ideia…" aria-label="Minha explicação" oninput="ans=this.value;save()">' +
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
        : ['pieces', 'ordering'].includes(D.kind)
          ? ''
          : '<input id="num" autocomplete="off" inputmode="text" placeholder="Número ou fração" aria-label="Resposta" value="' +
            esc(ans) +
            '" oninput="ans=this.value;save()" onkeydown="if(event.key===\'Enter\')verify()">'
  get('play').classList.toggle('reviewMode', review && !win)
  get('play').classList.toggle('assembling', D.kind === 'pieces')
  get('tray').innerHTML = '<button class="purple" onclick="diary()">✎ Diário de testes</button>'
  get('answer').classList.toggle('long', !win && options.some((x) => x.length > 17))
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
      : openQ()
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
    if (!String(ans).trim()) {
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
      draw()
      msg('Compare sua ideia com os critérios. Você pode ajustá-la.')
      get('answer').scrollIntoView({ block: 'start' })
      return
    }
    detail = S.labFeedback = 'Autoavaliação registrada. ' + D.e
  } else if (D.kind === 'numeric') {
    if (!String(ans).trim()) {
      get('answer').scrollIntoView({ block: 'nearest' })
      return msg(
        options.length
          ? 'Escolha uma resposta antes de conferir.'
          : 'Registre sua previsão antes de conferir.',
      )
    }

    if (!options.length && String(ans).trim().length > 40)
      return msg('Use uma forma mais curta para a resposta.')
    if (
      D.t === 'probabilidade' &&
      D.q.includes('fração') &&
      !/^[0-9]+\s*\/\s*[1-9]\d*$/.test(String(ans).trim())
    )
      return msg('Registre a chance como fração. Use a barra para separar as duas quantidades.')
    if (!options.length && /\/\s*0+$/.test(String(ans)))
      return msg('O denominador não pode ser zero. Confira o número depois da barra.')
    if (!options.length && !Number.isFinite(number(ans)))
      return msg('Use um número ou uma fração com denominador diferente de zero.')
  }
  const placement =
    D.kind === 'pieces'
      ? pieces.map((_, j) => S.ar.flatMap((v, i) => (v === j + 1 ? [i] : [])))
      : []
  const answer = D.kind === 'numeric' ? normalizedAnswer() : String(ans).trim()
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
    return msg(responseTip() || feedback || firstHint())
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
