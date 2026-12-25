function openQ() {
  return D.open || D.kind === 'justification'
}
const data = [
    {
      i: 110,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Um número tem 3 centenas, 3 dezenas e 2 unidades. Qual é ele?',
      o: [],
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
    },
    {
      i: 111,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Um número tem 4 centenas, 4 dezenas e 2 unidades. Qual é ele?',
      o: [],
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
    },
    {
      i: 112,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Um número tem 5 centenas, 5 dezenas e 2 unidades. Qual é ele?',
      o: [],
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
    },
    {
      i: 113,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Um número tem 6 centenas, 6 dezenas e 2 unidades. Qual é ele?',
      o: [],
      hint: 'Relacione cada algarismo ao valor da posição que ocupa.',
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
      i: 174,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: 'Qual é o maior número de três algarismos formado usando 0, 4 e 5 uma única vez?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 175,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: 'Qual é o maior número de três algarismos formado usando 0, 5 e 6 uma única vez?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 176,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: 'Qual é o maior número de três algarismos formado usando 0, 6 e 7 uma única vez?',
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
      i: 119,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Há 14 pessoas em fila. Uma está em terceiro lugar da esquerda. Quantas estão antes dela?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 120,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Há 15 pessoas em fila. Uma está em terceiro lugar da esquerda. Quantas estão antes dela?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 121,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Há 16 pessoas em fila. Uma está em terceiro lugar da esquerda. Quantas estão antes dela?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 114,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: '3+□=6. Qual é o número escondido?',
      o: [],
      hint: 'Mostre o que os dois lados representam e preserve a equivalência.',
    },
    {
      i: 115,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: '4+□=8. Qual é o número escondido?',
      o: [],
      hint: 'Mostre o que os dois lados representam e preserve a equivalência.',
    },
    {
      i: 116,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: '5+□=10. Qual é o número escondido?',
      o: [],
      hint: 'Mostre o que os dois lados representam e preserve a equivalência.',
    },
    {
      i: 117,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: '6+□=12. Qual é o número escondido?',
      o: [],
      hint: 'Mostre o que os dois lados representam e preserve a equivalência.',
    },
    {
      i: 177,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Calcule 1237+2338, mostrando as trocas entre ordens.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 178,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Calcule 1247+2348, mostrando as trocas entre ordens.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 179,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Calcule 1257+2358, mostrando as trocas entre ordens.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 180,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Calcule 1267+2368, mostrando as trocas entre ordens.',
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
      i: 190,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'numeric',
      q: 'Um quadrado mágico tem soma 19. Uma linha contém 8 e 1. Qual é o terceiro número?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 191,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'numeric',
      q: 'Um quadrado mágico tem soma 20. Uma linha contém 8 e 1. Qual é o terceiro número?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 192,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'numeric',
      q: 'Um quadrado mágico tem soma 21. Uma linha contém 8 e 1. Qual é o terceiro número?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 161,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Há 3 caixas com 3 peças em cada. Quantas peças há ao todo?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 162,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Há 4 caixas com 4 peças em cada. Quantas peças há ao todo?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 163,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Há 5 caixas com 5 peças em cada. Quantas peças há ao todo?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 164,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Há 6 caixas com 6 peças em cada. Quantas peças há ao todo?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 181,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Calcule 23×13 decompondo o segundo fator em 10+3.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 182,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Calcule 24×14 decompondo o segundo fator em 10+4.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 183,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Calcule 25×15 decompondo o segundo fator em 10+5.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 184,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Calcule 26×16 decompondo o segundo fator em 10+6.',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 21,
      j: 0,
      t: 'divisibilidade',
      kind: 'numeric',
      q: 'Dividindo 10 por 3, qual é o resto?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 22,
      j: 0,
      t: 'divisibilidade',
      kind: 'numeric',
      q: 'Dividindo 17 por 4, qual é o resto?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 23,
      j: 0,
      t: 'divisibilidade',
      kind: 'numeric',
      q: 'Dividindo 26 por 5, qual é o resto?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 24,
      j: 0,
      t: 'divisibilidade',
      kind: 'numeric',
      q: 'Dividindo 37 por 6, qual é o resto?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 185,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Qual é o quociente inteiro de 1063 dividido por 7?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 186,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Qual é o quociente inteiro de 1084 dividido por 7?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 187,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Qual é o quociente inteiro de 1105 dividido por 7?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 188,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Qual é o quociente inteiro de 1126 dividido por 7?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 169,
      j: 0,
      t: 'calendario',
      kind: 'choice',
      q: 'Hoje é segunda-feira. Que dia da semana será daqui a 45 dias?',
      o: ['segunda-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'domingo'],
      hint: 'A cada 7 dias volta a ser segunda-feira. Quantas semanas inteiras cabem em 45 dias?',
    },
    {
      i: 170,
      j: 0,
      t: 'calendario',
      kind: 'choice',
      q: 'Hoje é segunda-feira. Que dia da semana será daqui a 60 dias?',
      o: ['segunda-feira', 'terça-feira', 'quinta-feira', 'sexta-feira', 'sábado'],
      hint: 'A cada 7 dias volta a ser segunda-feira. Quantas semanas inteiras cabem em 60 dias?',
    },
    {
      i: 171,
      j: 0,
      t: 'calendario',
      kind: 'choice',
      q: 'Hoje é segunda-feira. Que dia da semana será daqui a 100 dias?',
      o: ['segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira'],
      hint: 'A cada 7 dias volta a ser segunda-feira. Quantas semanas inteiras cabem em 100 dias?',
    },
    {
      i: 172,
      j: 0,
      t: 'calendario',
      kind: 'choice',
      q: 'Hoje é segunda-feira. Que dia da semana será daqui a 1.000 dias?',
      o: ['segunda-feira', 'quarta-feira', 'sexta-feira', 'sábado', 'domingo'],
      hint: 'A cada 7 dias volta a ser segunda-feira. Quantas semanas inteiras cabem em 1.000 dias?',
    },
    {
      i: 17,
      j: 0,
      t: '17',
      kind: 'lab',
      q: 'A quantidade n pode ser repartida em grupos completos do divisor escolhido, sem sobrar nada? Responda “sim” ou “não”.',
      o: ['sim', 'não'],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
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
    },
    {
      i: 17,
      j: 0,
      t: '17',
      kind: 'lab',
      q: 'A quantidade n pode ser repartida em grupos completos do divisor escolhido, sem sobrar nada? Responda “sim” ou “não”.',
      o: ['sim', 'não'],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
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
      i: 165,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: '3 metros correspondem a quantos centímetros?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 166,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: '4 metros correspondem a quantos centímetros?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 167,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: '5 metros correspondem a quantos centímetros?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 168,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: '6 metros correspondem a quantos centímetros?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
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
      i: 123,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma fita de 24 cm é repartida em seis partes iguais. Quanto mede cada parte?',
      o: [],
      hint: 'Marque qual é o todo antes e depois de cada ação.',
    },
    {
      i: 124,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma fita de 30 cm é repartida em seis partes iguais. Quanto mede cada parte?',
      o: [],
      hint: 'Marque qual é o todo antes e depois de cada ação.',
    },
    {
      i: 125,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma fita de 36 cm é repartida em seis partes iguais. Quanto mede cada parte?',
      o: [],
      hint: 'Marque qual é o todo antes e depois de cada ação.',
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
      i: 135,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Qual é o máximo divisor comum de 24 e 36?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 136,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Qual é o máximo divisor comum de 30 e 45?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 137,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Qual é o máximo divisor comum de 36 e 54?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 138,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Há 3 símbolos e 3 molduras. Cada símbolo pode usar qualquer moldura. Quantos pares diferentes existem?',
      o: [],
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
    },
    {
      i: 139,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Há 4 símbolos e 4 molduras. Cada símbolo pode usar qualquer moldura. Quantos pares diferentes existem?',
      o: [],
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
    },
    {
      i: 140,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Há 5 símbolos e 5 molduras. Cada símbolo pode usar qualquer moldura. Quantos pares diferentes existem?',
      o: [],
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
    },
    {
      i: 141,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Há 6 símbolos e 6 molduras. Cada símbolo pode usar qualquer moldura. Quantos pares diferentes existem?',
      o: [],
      hint: 'Defina o que distingue dois resultados e organize os casos sem repetição.',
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
      i: 70,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Entre 6 pessoas, quantos pares diferentes podem ser escolhidos, sem cargos?',
      o: [],
      hint: 'Confira ordem, repetição e restrições antes de escolher uma contagem.',
    },
    {
      i: 71,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Entre 7 pessoas, quantos pares diferentes podem ser escolhidos, sem cargos?',
      o: [],
      hint: 'Confira ordem, repetição e restrições antes de escolher uma contagem.',
    },
    {
      i: 72,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'Entre 8 pessoas, quantos pares diferentes podem ser escolhidos, sem cargos?',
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
      i: 142,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Um trajeto tem 2 passos para a direita e 2 para cima, sem voltas. Quantos passos tem?',
      o: [],
      hint: 'Marque partida, destino e movimentos permitidos antes de contar.',
    },
    {
      i: 143,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Um trajeto tem 3 passos para a direita e 2 para cima, sem voltas. Quantos passos tem?',
      o: [],
      hint: 'Marque partida, destino e movimentos permitidos antes de contar.',
    },
    {
      i: 144,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Um trajeto tem 4 passos para a direita e 2 para cima, sem voltas. Quantos passos tem?',
      o: [],
      hint: 'Marque partida, destino e movimentos permitidos antes de contar.',
    },
    {
      i: 149,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'O ponto (3,3) anda três unidades para a direita. Qual fica sendo sua coordenada horizontal?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 150,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'O ponto (4,4) anda três unidades para a direita. Qual fica sendo sua coordenada horizontal?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 151,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'O ponto (5,5) anda três unidades para a direita. Qual fica sendo sua coordenada horizontal?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 152,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'O ponto (6,6) anda três unidades para a direita. Qual fica sendo sua coordenada horizontal?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 14,
      j: 0,
      t: '14',
      kind: 'lab',
      q: 'Ajuste A e B e localize o ponto médio do segmento. Qual é a coordenada x do ponto médio? Observe também sua coordenada y e a distância aos extremos.',
      o: [],
      hint: 'Use decimal ou fração. Quando necessário, arredonde para 4 casas decimais.',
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
      label: 'Coordenada x do ponto médio',
    },
    {
      i: 14,
      j: 0,
      t: '14',
      kind: 'lab',
      q: 'Ajuste A e B e localize o ponto médio do segmento. Qual é a coordenada x do ponto médio? Observe também sua coordenada y e a distância aos extremos.',
      o: [],
      hint: 'Use decimal ou fração. Quando necessário, arredonde para 4 casas decimais.',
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
      label: 'Coordenada x do ponto médio',
      transfer: true,
    },
    {
      i: 157,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Um grupo tem 6 participantes; 3 usam somente A e os demais somente B. Quantos usam B?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 158,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Um grupo tem 8 participantes; 4 usam somente A e os demais somente B. Quantos usam B?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 159,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Um grupo tem 10 participantes; 5 usam somente A e os demais somente B. Quantos usam B?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 160,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Um grupo tem 12 participantes; 6 usam somente A e os demais somente B. Quantos usam B?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 25,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: '4 peças vão para 3 caixas. Em qualquer distribuição, sempre há uma caixa com pelo menos quantas peças?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 26,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: '5 peças vão para 4 caixas. Em qualquer distribuição, sempre há uma caixa com pelo menos quantas peças?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 27,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: '6 peças vão para 5 caixas. Em qualquer distribuição, sempre há uma caixa com pelo menos quantas peças?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 28,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: '7 peças vão para 6 caixas. Em qualquer distribuição, sempre há uma caixa com pelo menos quantas peças?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 93,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'Uma tabela tem frequências 3, 3 e 3 em categorias exclusivas. Qual é o total?',
      o: [],
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
    },
    {
      i: 94,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'Uma tabela tem frequências 4, 4 e 3 em categorias exclusivas. Qual é o total?',
      o: [],
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
    },
    {
      i: 95,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'Uma tabela tem frequências 5, 5 e 3 em categorias exclusivas. Qual é o total?',
      o: [],
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
    },
    {
      i: 96,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'Uma tabela tem frequências 6, 6 e 3 em categorias exclusivas. Qual é o total?',
      o: [],
      hint: 'Leia categorias, unidade e escala antes de comparar números.',
    },
    {
      i: 73,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Uma urna tem 3 peças A e 3 peças B, todas com igual chance de retirada. Qual é a chance de A, como fração?',
      o: [],
      hint: 'Defina os resultados possíveis e confira se têm a mesma chance.',
    },
    {
      i: 74,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Uma urna tem 4 peças A e 4 peças B, todas com igual chance de retirada. Qual é a chance de A, como fração?',
      o: [],
      hint: 'Defina os resultados possíveis e confira se têm a mesma chance.',
    },
    {
      i: 75,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Uma urna tem 5 peças A e 5 peças B, todas com igual chance de retirada. Qual é a chance de A, como fração?',
      o: [],
      hint: 'Defina os resultados possíveis e confira se têm a mesma chance.',
    },
    {
      i: 76,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Uma urna tem 6 peças A e 6 peças B, todas com igual chance de retirada. Qual é a chance de A, como fração?',
      o: [],
      hint: 'Defina os resultados possíveis e confira se têm a mesma chance.',
    },
    {
      i: 77,
      j: 0,
      t: 'condicional',
      kind: 'numeric',
      q: 'Um dado justo foi lançado e sabemos que saiu número par. Qual é a probabilidade de ter saído 6? Responda com uma fração.',
      o: [],
      hint: 'Atualize o conjunto de possibilidades pela informação recebida.',
      errors: [
        { value: 0.3333, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.333, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.33, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
      ],
    },
    {
      i: 19,
      j: 0,
      t: '19',
      kind: 'lab',
      q: 'Compare os valores de P e Q com o conectivo indicado. O ou é inclusivo: aceita que ambas sejam verdadeiras. Avalie P e Q na linha selecionada.',
      o: ['Verdadeiro', 'Falso'],
      lab: { kind: 'truth', p: true, q: false, r: false },
      label: 'Sua conclusão',
    },
    {
      i: 19,
      j: 0,
      t: '19',
      kind: 'lab',
      q: 'Compare os valores de P e Q com o conectivo indicado. O ou é inclusivo: aceita que ambas sejam verdadeiras. Avalie P ou Q na linha selecionada.',
      o: ['Verdadeiro', 'Falso'],
      lab: { kind: 'truth', p: false, q: true, r: false },
      label: 'Sua conclusão',
      transfer: true,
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
      q: 'Uma máquina dobra a entrada e soma 3. Qual saída produz a entrada 3?',
      o: [],
      hint: 'Registre o estado a cada ação e respeite a ordem e a parada.',
    },
    {
      i: 102,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Uma máquina dobra a entrada e soma 4. Qual saída produz a entrada 4?',
      o: [],
      hint: 'Registre o estado a cada ação e respeite a ordem e a parada.',
    },
    {
      i: 103,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Uma máquina dobra a entrada e soma 5. Qual saída produz a entrada 5?',
      o: [],
      hint: 'Registre o estado a cada ação e respeite a ordem e a parada.',
    },
    {
      i: 104,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Uma máquina dobra a entrada e soma 6. Qual saída produz a entrada 6?',
      o: [],
      hint: 'Registre o estado a cada ação e respeite a ordem e a parada.',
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
      i: 88,
      j: 0,
      t: 'funcional',
      kind: 'numeric',
      q: 'f(x)=3x é definida nos reais. Quanto vale f(4)?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 89,
      j: 0,
      t: 'funcional',
      kind: 'numeric',
      q: 'f(x)=3x é definida nos reais. Quanto vale f(5)?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 90,
      j: 0,
      t: 'funcional',
      kind: 'numeric',
      q: 'f(x)=3x é definida nos reais. Quanto vale f(6)?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 53,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'Se f(x)=2x+3, quanto vale f(3)?',
      o: [],
      hint: 'Relacione entrada, saída e domínio antes de interpretar a expressão.',
    },
    {
      i: 54,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'Se f(x)=2x+4, quanto vale f(4)?',
      o: [],
      hint: 'Relacione entrada, saída e domínio antes de interpretar a expressão.',
    },
    {
      i: 55,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'Se f(x)=2x+5, quanto vale f(5)?',
      o: [],
      hint: 'Relacione entrada, saída e domínio antes de interpretar a expressão.',
    },
    {
      i: 56,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'Se f(x)=2x+6, quanto vale f(6)?',
      o: [],
      hint: 'Relacione entrada, saída e domínio antes de interpretar a expressão.',
    },
    {
      i: 29,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Resolva 3x+3=12.',
      o: [],
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
    },
    {
      i: 30,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Resolva 3x+4=16.',
      o: [],
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
    },
    {
      i: 31,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Resolva 3x+5=20.',
      o: [],
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
    },
    {
      i: 32,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Resolva 3x+6=24.',
      o: [],
      hint: 'Diga o domínio e substitua a resposta nas condições originais.',
    },
    {
      i: 97,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'x+y=9 e x−y=3. Quanto vale x?',
      o: [],
      hint: 'Confira o mesmo par de valores nas duas condições.',
    },
    {
      i: 98,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'x+y=12 e x−y=4. Quanto vale x?',
      o: [],
      hint: 'Confira o mesmo par de valores nas duas condições.',
    },
    {
      i: 99,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'x+y=15 e x−y=5. Quanto vale x?',
      o: [],
      hint: 'Confira o mesmo par de valores nas duas condições.',
    },
    {
      i: 100,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'x+y=18 e x−y=6. Quanto vale x?',
      o: [],
      hint: 'Confira o mesmo par de valores nas duas condições.',
    },
    {
      i: 2,
      j: 2,
      t: '2',
      kind: 'numeric',
      q: 'Uma máquina faz y = 4x − 7. Qual entrada produz saída 45?',
      o: [],
      hint: 'Na inversa, desfaça as operações na ordem contrária.',
    },
    {
      i: 0,
      j: 1,
      t: '0',
      kind: 'numeric',
      q: 'Resolva √(3x + 4) = 5. Qual é x?',
      o: [],
      hint: 'Ao elevar ao quadrado, verifique a solução na expressão original.',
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
      i: 34,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'Quanto vale 2 elevado a 4?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 35,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'Quanto vale 2 elevado a 5?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 36,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'Quanto vale 2 elevado a 6?',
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
      i: 107,
      j: 0,
      t: 'radicais',
      kind: 'numeric',
      q: 'Qual é a raiz quadrada não negativa de 16?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 108,
      j: 0,
      t: 'radicais',
      kind: 'numeric',
      q: 'Qual é a raiz quadrada não negativa de 25?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 109,
      j: 0,
      t: 'radicais',
      kind: 'numeric',
      q: 'Qual é a raiz quadrada não negativa de 36?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 0,
      j: 2,
      t: '0',
      kind: 'numeric',
      q: 'Se 3^(x + 1) = 81, qual é x?',
      o: [],
      hint: 'Bases positivas diferentes de 1 permitem igualar os expoentes.',
    },
    {
      i: 2,
      j: 0,
      t: '2',
      kind: 'numeric',
      q: 'Para g(x) = 5/(2x + 6), qual é a única entrada real proibida?',
      o: [],
      hint: 'Uma raiz quadrada real exige radicando não negativo; denominador não pode zerar.',
    },
    {
      i: 2,
      j: 1,
      t: '2',
      kind: 'numeric',
      q: 'Qual é o menor valor de f(x) = (x + 4)² + 6, para x real?',
      o: [],
      hint: 'Complete o quadrado ou use x = −b/(2a).',
    },
    {
      i: 57,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'P(x)=x²−3x+3. Calcule P(1).',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 58,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'P(x)=x²−4x+4. Calcule P(1).',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 59,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'P(x)=x²−5x+5. Calcule P(1).',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 60,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'P(x)=x²−6x+6. Calcule P(1).',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 16,
      j: 0,
      t: '16',
      kind: 'lab',
      q: 'Altere os coeficientes das peças a·x² + b·x + c. Qual é o grau do polinômio atual? O polinômio nulo tem grau indefinido.',
      o: [],
      lab: {
        a: 1,
        b: -5,
        c: 6,
        d: 11,
        e: 2,
        f: 10,
        p: 2,
        q: 3,
        probe: 1,
        added: 0,
        scale: 1,
        domainKind: 'raiz',
      },
      label: 'Sua resposta',
    },
    {
      i: 16,
      j: 0,
      t: '16',
      kind: 'lab',
      q: 'Altere os coeficientes das peças a·x² + b·x + c. Qual é o grau do polinômio atual? O polinômio nulo tem grau indefinido.',
      o: [],
      lab: {
        a: 1,
        b: -7,
        c: 12,
        d: 19,
        e: 2,
        f: 14,
        p: 3,
        q: 4,
        probe: 2,
        added: 0,
        scale: 1,
        domainKind: 'modulo',
      },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      i: 15,
      j: 0,
      t: '15',
      kind: 'lab',
      q: 'Construa (x − p)(x − q). Quais são as raízes reais distintas? Separe duas raízes por ponto e vírgula; se forem iguais, escreva apenas uma.',
      o: [],
      hint: 'Use ponto e vírgula entre valores; cada valor pode ser uma fração ou decimal com vírgula.',
      lab: {
        a: 1,
        b: -5,
        c: 6,
        d: 11,
        e: 2,
        f: 10,
        p: 2,
        q: 3,
        probe: 1,
        added: 0,
        scale: 1,
        domainKind: 'raiz',
      },
      label: 'Sua resposta',
    },
    {
      i: 15,
      j: 0,
      t: '15',
      kind: 'lab',
      q: 'Construa (x − p)(x − q). Quais são as raízes reais distintas? Separe duas raízes por ponto e vírgula; se forem iguais, escreva apenas uma.',
      o: [],
      hint: 'Use ponto e vírgula entre valores; cada valor pode ser uma fração ou decimal com vírgula.',
      lab: {
        a: 1,
        b: -7,
        c: 12,
        d: 19,
        e: 2,
        f: 14,
        p: 3,
        q: 4,
        probe: 2,
        added: 0,
        scale: 1,
        domainKind: 'modulo',
      },
      label: 'Sua resposta',
      transfer: true,
    },
    {
      i: 0,
      j: 0,
      t: '0',
      kind: 'numeric',
      q: 'Qual é a maior raiz de x² − 13x + 36 = 0?',
      o: [],
      hint: 'Depois de achar as raízes, confira a restrição do enunciado.',
    },
    {
      i: 130,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Para cada 3 peças claras há 3 escuras. Se há 6 claras, quantas escuras mantêm a razão?',
      o: [],
      hint: 'Mantenha as grandezas e a unidade identificadas ao comparar a razão.',
    },
    {
      i: 131,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Para cada 4 peças claras há 4 escuras. Se há 8 claras, quantas escuras mantêm a razão?',
      o: [],
      hint: 'Mantenha as grandezas e a unidade identificadas ao comparar a razão.',
    },
    {
      i: 132,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Para cada 5 peças claras há 5 escuras. Se há 10 claras, quantas escuras mantêm a razão?',
      o: [],
      hint: 'Mantenha as grandezas e a unidade identificadas ao comparar a razão.',
    },
    {
      i: 133,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Para cada 6 peças claras há 6 escuras. Se há 12 claras, quantas escuras mantêm a razão?',
      o: [],
      hint: 'Mantenha as grandezas e a unidade identificadas ao comparar a razão.',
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
      i: 50,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Uma figura tem um lado de 4 cm e é ampliada por fator 3. Quanto mede o lado correspondente?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 51,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Uma figura tem um lado de 5 cm e é ampliada por fator 3. Quanto mede o lado correspondente?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 52,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Uma figura tem um lado de 6 cm e é ampliada por fator 3. Quanto mede o lado correspondente?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 13,
      j: 0,
      t: '13',
      kind: 'lab',
      q: 'As marcas A e B identificam os lados correspondentes dos dois retângulos. Qual é a medida do lado A no segundo retângulo? Compare sempre A com A.',
      o: [],
      hint: 'Use decimal ou fração; arredonde para 4 casas quando necessário.',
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
      label: 'Medida do lado A da imagem',
    },
    {
      i: 13,
      j: 0,
      t: '13',
      kind: 'lab',
      q: 'As marcas A e B identificam os lados correspondentes dos dois retângulos. Qual é a medida do lado A no segundo retângulo? Compare sempre A com A.',
      o: [],
      hint: 'Use decimal ou fração; arredonde para 4 casas quando necessário.',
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
      label: 'Medida do lado A da imagem',
      transfer: true,
    },
    {
      i: 18,
      j: 0,
      t: '18',
      kind: 'lab',
      q: 'Observe a reta e dois pontos separados por uma unidade na horizontal. Qual é a inclinação Δy/Δx? Compare retas crescentes, decrescentes e horizontais.',
      o: [],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
      lab: {
        a: 2,
        b: 0,
        c: -4,
        input: 3,
        secondSlope: 0,
        secondIntercept: 0,
        domainMin: -8,
        domainMax: 8,
        includeMin: true,
        includeMax: true,
        expression: '1/(x-1)',
        shape: 'linear',
        operation: 'compose',
      },
      label: 'Sua resposta',
    },
    {
      i: 18,
      j: 0,
      t: '18',
      kind: 'lab',
      q: 'Observe a reta e dois pontos separados por uma unidade na horizontal. Qual é a inclinação Δy/Δx? Compare retas crescentes, decrescentes e horizontais.',
      o: [],
      hint: 'Você pode escrever decimal com vírgula ou uma fração, como 1/2.',
      lab: {
        a: 3,
        b: 0,
        c: -6,
        input: 4,
        secondSlope: 1,
        secondIntercept: 0,
        domainMin: -8,
        domainMax: 8,
        includeMin: true,
        includeMax: true,
        expression: '1/(x-1)',
        shape: 'sqrt',
        operation: 'compose',
      },
      label: 'Sua resposta',
      transfer: true,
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
      i: 127,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: 'A sequência começa em 4 e aumenta sempre de 3 em 3. Qual é o quarto termo?',
      o: [],
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
    },
    {
      i: 128,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: 'A sequência começa em 5 e aumenta sempre de 3 em 3. Qual é o quarto termo?',
      o: [],
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
    },
    {
      i: 129,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: 'A sequência começa em 6 e aumenta sempre de 3 em 3. Qual é o quarto termo?',
      o: [],
      hint: 'Marque o bloco declarado e relacione a posição ao lugar dentro dele.',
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
      i: 62,
      j: 0,
      t: 'recorrencia',
      kind: 'numeric',
      q: 'Uma PA começa em 4 e tem razão 3. Qual é o décimo termo?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 63,
      j: 0,
      t: 'recorrencia',
      kind: 'numeric',
      q: 'Uma PA começa em 5 e tem razão 3. Qual é o décimo termo?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 64,
      j: 0,
      t: 'recorrencia',
      kind: 'numeric',
      q: 'Uma PA começa em 6 e tem razão 3. Qual é o décimo termo?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 7,
      j: 0,
      t: '7',
      kind: 'numeric',
      q: 'Na PA 7, 11, 15, 19, ..., qual é o 20º termo?',
      o: [],
      hint: 'Retome a ideia da missão. Numa progressão aritmética cada termo é o anterior mais uma razão fixa r.',
    },
    {
      i: 7,
      j: 1,
      t: '7',
      kind: 'choice',
      q: 'Uma PA tem a₃ = 10 e a₇ = 22. A razão é:',
      o: ['3', '4', '12'],
      hint: 'Retome a ideia da missão. Numa progressão aritmética cada termo é o anterior mais uma razão fixa r.',
    },
    {
      i: 7,
      j: 2,
      t: '7',
      kind: 'numeric',
      q: 'Na PA 100, 94, 88, ..., qual é a posição do termo igual a 40?',
      o: [],
      hint: 'Retome a ideia da missão. Numa progressão aritmética cada termo é o anterior mais uma razão fixa r.',
    },
    {
      i: 7,
      j: 3,
      t: '7',
      kind: 'choice',
      q: 'Se x, 2x + 1 e 4x − 3 estão em PA, então x vale:',
      o: ['2', '4', '5'],
      hint: 'Retome a ideia da missão. Numa progressão aritmética cada termo é o anterior mais uma razão fixa r.',
    },
    {
      i: 7,
      j: 4,
      t: '7',
      kind: 'numeric',
      q: 'Quantos múltiplos de 7 existem entre 100 e 500?',
      o: [],
      hint: 'Retome a ideia da missão. Numa progressão aritmética cada termo é o anterior mais uma razão fixa r.',
    },
    {
      i: 7,
      j: 5,
      t: '7',
      kind: 'choice',
      q: 'O termo médio de uma PA de 3 termos com soma 45 é:',
      o: ['45', '22,5', '15'],
      hint: 'Retome a ideia da missão. Numa progressão aritmética cada termo é o anterior mais uma razão fixa r.',
    },
    {
      i: 7,
      j: 6,
      t: '7',
      kind: 'numeric',
      q: 'Uma escada tem degraus de alturas em PA: o 1º está a 18 cm do chão e o 10º a 180 cm. A que altura está o 4º degrau, em centímetros?',
      o: [],
      hint: 'Retome a ideia da missão. Numa progressão aritmética cada termo é o anterior mais uma razão fixa r.',
    },
    {
      i: 7,
      j: 7,
      t: '7',
      kind: 'choice',
      q: 'Numa PA com a₁ = 2 e r = 5, o primeiro termo maior que 100 é:',
      o: ['100', '102', '107'],
      hint: 'Retome a ideia da missão. Numa progressão aritmética cada termo é o anterior mais uma razão fixa r.',
    },
    {
      i: 8,
      j: 0,
      t: '8',
      kind: 'numeric',
      q: 'Uma escada decorativa tem 10 degraus com 4, 7, 10, ... peças, aumentando sempre 3. Quantas peças há nos dez degraus?',
      o: [],
      hint: 'Multiplique a média entre primeiro e último pela quantidade de termos.',
    },
    {
      i: 8,
      j: 1,
      t: '8',
      kind: 'numeric',
      q: 'Um cultivo idealizado começa com 5 unidades e triplica a cada etapa. Quantas unidades há após 4 etapas?',
      o: [],
      hint: 'Depois de quatro etapas, o valor inicial foi multiplicado pela razão quatro vezes.',
    },
    {
      i: 8,
      j: 2,
      t: '8',
      kind: 'numeric',
      q: 'a₁ = 2 e aₙ₊₁ = 3aₙ − 1. Quanto vale a₄?',
      o: [],
      hint: 'Aplique exatamente a regra da recorrência, sem supor diferença constante.',
    },
    {
      i: 9,
      j: 0,
      t: '9',
      kind: 'numeric',
      q: 'Um atleta corre 2 km no primeiro dia e aumenta 0,5 km por dia, durante 9 dias. Quantos km corre ao todo?',
      o: [],
      hint: 'Multiplique a média entre primeiro e último pela quantidade de termos.',
    },
    {
      i: 9,
      j: 1,
      t: '9',
      kind: 'numeric',
      q: 'Uma sequência geométrica começa em 96 e cada termo é metade do anterior. Qual é o quinto termo?',
      o: [],
      hint: 'Do primeiro ao enésimo termo há n − 1 multiplicações.',
    },
    {
      i: 9,
      j: 2,
      t: '9',
      kind: 'numeric',
      q: 'b₁ = 1, b₂ = 4 e cada termo seguinte é a soma dos dois anteriores. Quanto vale b₆?',
      o: [],
      hint: 'Aplique exatamente a regra da recorrência, sem supor diferença constante.',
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
      i: 66,
      j: 0,
      t: 'inducao',
      kind: 'numeric',
      q: 'Calcule a soma dos primeiros 6 números ímpares, sabendo que ela é n².',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 67,
      j: 0,
      t: 'inducao',
      kind: 'numeric',
      q: 'Calcule a soma dos primeiros 7 números ímpares, sabendo que ela é n².',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 68,
      j: 0,
      t: 'inducao',
      kind: 'numeric',
      q: 'Calcule a soma dos primeiros 8 números ímpares, sabendo que ela é n².',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 6,
      j: 0,
      t: '6',
      kind: 'numeric',
      q: 'Para provar uma propriedade P(n) para todo inteiro n ≥ 4, qual deve ser o primeiro caso?',
      o: [],
      hint: 'A hipótese serve para k; a conclusão a provar é o caso k + 1.',
    },
    {
      i: 6,
      j: 1,
      t: '6',
      kind: 'choice',
      q: 'Na passagem de 1 + 3 + ... + (2k − 1) = k² para o caso k + 1, qual termo é acrescentado?',
      o: ['2k + 1', '2k − 1', 'k + 1'],
      hint: 'A diferença entre as fórmulas consecutivas deve ser o novo termo.',
    },
    {
      i: 6,
      j: 2,
      t: '6',
      kind: 'numeric',
      q: 'Uma torre começa com 3 blocos. Em cada etapa são acrescentados 2 blocos. Depois de 7 etapas, quantos blocos há?',
      o: [],
      hint: 'Conte as partes novas e evite recontar as antigas.',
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
      i: 38,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um triângulo tem ângulos de 34° e 56°. Quanto mede o terceiro?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 39,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um triângulo tem ângulos de 35° e 55°. Quanto mede o terceiro?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 40,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um triângulo tem ângulos de 36° e 54°. Quanto mede o terceiro?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 3,
      j: 0,
      t: '3',
      kind: 'numeric',
      q: 'Num triângulo, dois ângulos medem 47° e 68°. Quanto mede o terceiro, em graus?',
      o: [],
      hint: 'Retome a ideia da missão. Os ângulos de um triângulo somam 180°; os de um polígono de n lados somam (n − 2) × 180°.',
    },
    {
      i: 3,
      j: 2,
      t: '3',
      kind: 'numeric',
      q: 'Num triângulo isósceles, o ângulo do vértice (entre os lados iguais) mede 40°. Quanto mede cada ângulo da base, em graus?',
      o: [],
      hint: 'Retome a ideia da missão. Os ângulos de um triângulo somam 180°; os de um polígono de n lados somam (n − 2) × 180°.',
    },
    {
      i: 3,
      j: 3,
      t: '3',
      kind: 'choice',
      q: 'Um ângulo externo de um triângulo mede 110° e um dos ângulos internos não adjacentes mede 45°. O outro não adjacente mede:',
      o: ['65°', '35°', '70°'],
      hint: 'Retome a ideia da missão. Os ângulos de um triângulo somam 180°; os de um polígono de n lados somam (n − 2) × 180°.',
    },
    {
      i: 3,
      j: 5,
      t: '3',
      kind: 'choice',
      q: 'Duas retas paralelas são cortadas por uma transversal. Se um dos ângulos formados mede 70°, os outros sete medem:',
      o: ['70°, 110° e 90°', 'Todos 70°', '70° ou 110°'],
      hint: 'Retome a ideia da missão. Os ângulos de um triângulo somam 180°; os de um polígono de n lados somam (n − 2) × 180°.',
    },
    {
      i: 3,
      j: 6,
      t: '3',
      kind: 'numeric',
      q: 'Os ângulos de um triângulo estão na razão 2 : 3 : 4. Quanto mede o maior, em graus?',
      o: [],
      hint: 'Retome a ideia da missão. Os ângulos de um triângulo somam 180°; os de um polígono de n lados somam (n − 2) × 180°.',
    },
    {
      i: 4,
      j: 0,
      t: '4',
      kind: 'numeric',
      q: 'Um triângulo tem ângulos 2x, 3x e 4x graus. Quanto vale x?',
      o: [],
      hint: 'Em um triângulo, os três ângulos somam 180 graus.',
    },
    {
      i: 20,
      j: 0,
      t: '20',
      kind: 'lab',
      q: 'Duas paralelas são cortadas por uma transversal. O ângulo azul mede o valor indicado. Quanto mede o ângulo adjacente vermelho, que completa uma linha reta com ele? Compare também os correspondentes nas duas paralelas. Para resultados irracionais, use 3 casas decimais.',
      o: [],
      hint: 'A unidade do campo já está incluída. Use decimal com vírgula ou uma fração; tolerância de 0,001 para aproximações.',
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
      label: 'Seu ângulo em graus',
    },
    {
      i: 20,
      j: 0,
      t: '20',
      kind: 'lab',
      q: 'Duas paralelas são cortadas por uma transversal. O ângulo azul mede o valor indicado. Quanto mede o ângulo adjacente vermelho, que completa uma linha reta com ele? Compare também os correspondentes nas duas paralelas. Para resultados irracionais, use 3 casas decimais.',
      o: [],
      hint: 'A unidade do campo já está incluída. Use decimal com vírgula ou uma fração; tolerância de 0,001 para aproximações.',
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
      label: 'Seu ângulo em graus',
      transfer: true,
    },
    {
      i: 145,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um retângulo tem 3 linhas e 3 colunas de quadradinhos unitários. Qual é a área?',
      o: [],
      hint: 'Marque a superfície contada e explique a unidade quadrada.',
    },
    {
      i: 146,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um retângulo tem 4 linhas e 4 colunas de quadradinhos unitários. Qual é a área?',
      o: [],
      hint: 'Marque a superfície contada e explique a unidade quadrada.',
    },
    {
      i: 147,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um retângulo tem 5 linhas e 5 colunas de quadradinhos unitários. Qual é a área?',
      o: [],
      hint: 'Marque a superfície contada e explique a unidade quadrada.',
    },
    {
      i: 148,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um retângulo tem 6 linhas e 6 colunas de quadradinhos unitários. Qual é a área?',
      o: [],
      hint: 'Marque a superfície contada e explique a unidade quadrada.',
    },
    {
      i: 3,
      j: 1,
      t: '3',
      kind: 'choice',
      q: 'A soma dos ângulos internos de um hexágono é:',
      o: ['720°', '1.080°', '540°'],
      hint: 'Retome a ideia da missão. Os ângulos de um triângulo somam 180°; os de um polígono de n lados somam (n − 2) × 180°.',
    },
    {
      i: 3,
      j: 4,
      t: '3',
      kind: 'numeric',
      q: 'Cada ângulo interno de um polígono regular mede 150°. Quantos lados ele tem?',
      o: [],
      hint: 'Retome a ideia da missão. Os ângulos de um triângulo somam 180°; os de um polígono de n lados somam (n − 2) × 180°.',
    },
    {
      i: 3,
      j: 7,
      t: '3',
      kind: 'choice',
      q: 'Num quadrilátero, três ângulos medem 80°, 95° e 100°. O quarto mede:',
      o: ['275°', '85°', '95°'],
      hint: 'Retome a ideia da missão. Os ângulos de um triângulo somam 180°; os de um polígono de n lados somam (n − 2) × 180°.',
    },
    {
      i: 5,
      j: 0,
      t: '5',
      kind: 'numeric',
      q: 'Um polígono regular tem ângulo externo de 24°. Quantos lados tem?',
      o: [],
      hint: 'Os ângulos externos de um polígono convexo somam 360 graus; divida pelo ângulo de cada vértice.',
    },
    {
      i: 12,
      j: 0,
      t: '12',
      kind: 'lab',
      q: 'Construa uma figura composta e mova peças para completar linhas. A área se conserva quando apenas movemos peças. Qual é a área atual em cm²?',
      o: [],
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
      label: 'Área em cm²',
    },
    {
      i: 12,
      j: 0,
      t: '12',
      kind: 'lab',
      q: 'Construa uma figura composta e mova peças para completar linhas. A área se conserva quando apenas movemos peças. Qual é a área atual em cm²?',
      o: [],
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
      label: 'Área em cm²',
      transfer: true,
    },
    {
      i: 4,
      j: 1,
      t: '4',
      kind: 'numeric',
      q: 'Um triângulo de base 17 cm tem área de 102 cm². Qual é a altura relativa a essa base, em cm?',
      o: [],
      hint: 'No triângulo, a área é metade do produto base × altura.',
    },
    {
      i: 5,
      j: 1,
      t: '5',
      kind: 'numeric',
      q: 'Um trapézio tem bases 9 e 15 cm e altura 7 cm. Qual é sua área em cm²?',
      o: [],
      hint: 'No trapézio, some as bases, multiplique pela altura e divida por dois.',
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
      i: 46,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'Qual é a área dividida por π de um círculo de raio 4?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 47,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'Qual é a área dividida por π de um círculo de raio 5?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 48,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'Qual é a área dividida por π de um círculo de raio 6?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 4,
      j: 2,
      t: '4',
      kind: 'numeric',
      q: 'Um setor de 120° pertence a um círculo de raio 6 cm. Sua área é kπ cm². Quanto vale k?',
      o: [],
      hint: 'Multiplique a área total pela razão ângulo/360.',
    },
    {
      i: 5,
      j: 2,
      t: '5',
      kind: 'numeric',
      q: 'Uma coroa circular tem raios 8 cm e 3 cm. Sua área é kπ cm². Quanto vale k?',
      o: [],
      hint: 'Subtraia os quadrados dos raios para encontrar o coeficiente de π.',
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
      i: 42,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Um triângulo retângulo tem catetos 12 e 16 cm. Qual é a hipotenusa?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 43,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Um triângulo retângulo tem catetos 15 e 20 cm. Qual é a hipotenusa?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 44,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Um triângulo retângulo tem catetos 18 e 24 cm. Qual é a hipotenusa?',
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
      i: 79,
      j: 0,
      t: 'trigonometria',
      kind: 'numeric',
      q: 'Num triângulo retângulo, os catetos são 12 e 16. Qual é o seno do ângulo oposto ao cateto 12?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 80,
      j: 0,
      t: 'trigonometria',
      kind: 'numeric',
      q: 'Num triângulo retângulo, os catetos são 15 e 20. Qual é o seno do ângulo oposto ao cateto 15?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 81,
      j: 0,
      t: 'trigonometria',
      kind: 'numeric',
      q: 'Num triângulo retângulo, os catetos são 18 e 24. Qual é o seno do ângulo oposto ao cateto 18?',
      o: [],
      hint: 'Represente as quantidades e identifique a pergunta.',
    },
    {
      i: 10,
      j: 0,
      t: '10',
      kind: 'choice',
      q: 'Num triângulo retângulo de catetos 3 e 4, o seno do ângulo oposto ao cateto 3 é:',
      o: ['4/5', '3/5', '3/4'],
      hint: 'Retome a ideia da missão. Num triângulo retângulo, para um ângulo agudo θ: sen θ = oposto/hipotenusa, cos θ = adjacente/hipotenusa, tg θ = oposto/adjacente.',
    },
    {
      i: 10,
      j: 1,
      t: '10',
      kind: 'numeric',
      q: 'Num triângulo retângulo, a hipotenusa mede 10 e um ângulo agudo tem seno 0,6. Quanto mede o cateto oposto a esse ângulo?',
      o: [],
      hint: 'Retome a ideia da missão. Num triângulo retângulo, para um ângulo agudo θ: sen θ = oposto/hipotenusa, cos θ = adjacente/hipotenusa, tg θ = oposto/adjacente.',
    },
    {
      i: 10,
      j: 2,
      t: '10',
      kind: 'choice',
      q: 'Para qualquer ângulo agudo θ, sen² θ + cos² θ vale:',
      o: ['Depende do ângulo', '2', '1'],
      hint: 'Retome a ideia da missão. Num triângulo retângulo, para um ângulo agudo θ: sen θ = oposto/hipotenusa, cos θ = adjacente/hipotenusa, tg θ = oposto/adjacente.',
    },
    {
      i: 11,
      j: 0,
      t: '11',
      kind: 'numeric',
      q: 'Num triângulo retângulo, o cateto oposto a θ mede 8 e a hipotenusa mede 17. Quanto vale sen θ? Responda com uma fração.',
      o: [],
      hint: 'Seno é oposto/hipotenusa; cosseno é adjacente/hipotenusa.',
      errors: [
        {
          value: 8,
          feedback:
            '8 é só o cateto oposto. O seno compara esse cateto com a hipotenusa: é uma divisão.',
        },
        { value: 2.125, feedback: 'Você inverteu a divisão. No seno, a hipotenusa fica embaixo.' },
        { value: 0.4706, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.471, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.47, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.4705, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
      ],
    },
    {
      i: 10,
      j: 3,
      t: '10',
      kind: 'numeric',
      q: 'Uma rampa sobe 1 metro a cada 8 metros na horizontal. Qual é a tangente do ângulo da rampa? Responda com três casas decimais.',
      o: [],
      hint: 'Retome a ideia da missão. Num triângulo retângulo, para um ângulo agudo θ: sen θ = oposto/hipotenusa, cos θ = adjacente/hipotenusa, tg θ = oposto/adjacente.',
    },
    {
      i: 10,
      j: 4,
      t: '10',
      kind: 'choice',
      q: 'Se sen θ = 0,8 e θ é agudo, então cos θ é:',
      o: ['0,2', '0,8', '0,6'],
      hint: 'Retome a ideia da missão. Num triângulo retângulo, para um ângulo agudo θ: sen θ = oposto/hipotenusa, cos θ = adjacente/hipotenusa, tg θ = oposto/adjacente.',
    },
    {
      i: 10,
      j: 5,
      t: '10',
      kind: 'numeric',
      q: 'Uma escada de 5 m está encostada num muro e forma com o chão um ângulo cujo cosseno é 0,6. A que distância do muro está o pé da escada, em metros?',
      o: [],
      hint: 'Retome a ideia da missão. Num triângulo retângulo, para um ângulo agudo θ: sen θ = oposto/hipotenusa, cos θ = adjacente/hipotenusa, tg θ = oposto/adjacente.',
    },
    {
      i: 10,
      j: 6,
      t: '10',
      kind: 'choice',
      q: 'Num triângulo retângulo, os ângulos agudos α e β somam 90°. Então:',
      o: ['sen α = sen β', 'tg α = tg β', 'sen α = cos β'],
      hint: 'Retome a ideia da missão. Num triângulo retângulo, para um ângulo agudo θ: sen θ = oposto/hipotenusa, cos θ = adjacente/hipotenusa, tg θ = oposto/adjacente.',
    },
    {
      i: 10,
      j: 7,
      t: '10',
      kind: 'numeric',
      q: 'De um ponto no chão, vê-se o topo de uma torre sob um ângulo cuja tangente é 0,75. A torre está a 40 m. Qual é a altura da torre, em metros?',
      o: [],
      hint: 'Retome a ideia da missão. Num triângulo retângulo, para um ângulo agudo θ: sen θ = oposto/hipotenusa, cos θ = adjacente/hipotenusa, tg θ = oposto/adjacente.',
    },
    {
      i: 11,
      j: 1,
      t: '11',
      kind: 'numeric',
      q: 'Dois lados de um triângulo medem 5 e 8 e formam um ângulo de 60°. Quanto mede o lado oposto a esse ângulo?',
      o: [],
      hint: 'A lei dos cossenos diz a² = b² + c² − 2bc cos A.',
    },
    {
      i: 11,
      j: 2,
      t: '11',
      kind: 'numeric',
      q: 'Dois lados de um triângulo medem 9 cm e 14 cm e formam um ângulo de 30°. Qual é a área em cm²?',
      o: [],
      hint: 'Use área = bc sen A/2.',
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
      i: 154,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Um bloco tem 4 cubinhos de comprimento, 2 de largura e 2 de altura, sem vazios. Quantos cubinhos há?',
      o: [],
      hint: 'Diferencie cubos, faces e vistas; confira o que pode ficar escondido.',
    },
    {
      i: 155,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Um bloco tem 5 cubinhos de comprimento, 2 de largura e 2 de altura, sem vazios. Quantos cubinhos há?',
      o: [],
      hint: 'Diferencie cubos, faces e vistas; confira o que pode ficar escondido.',
    },
    {
      i: 156,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Um bloco tem 6 cubinhos de comprimento, 2 de largura e 2 de altura, sem vazios. Quantos cubinhos há?',
      o: [],
      hint: 'Diferencie cubos, faces e vistas; confira o que pode ficar escondido.',
    },
    {
      i: 82,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Um bloco retangular tem dimensões 3, 3 e 2. Qual é seu volume?',
      o: [],
      hint: 'Identifique base, altura perpendicular e a grandeza pedida.',
    },
    {
      i: 83,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Um bloco retangular tem dimensões 4, 4 e 2. Qual é seu volume?',
      o: [],
      hint: 'Identifique base, altura perpendicular e a grandeza pedida.',
    },
    {
      i: 84,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Um bloco retangular tem dimensões 5, 5 e 2. Qual é seu volume?',
      o: [],
      hint: 'Identifique base, altura perpendicular e a grandeza pedida.',
    },
    {
      i: 85,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Um bloco retangular tem dimensões 6, 6 e 2. Qual é seu volume?',
      o: [],
      hint: 'Identifique base, altura perpendicular e a grandeza pedida.',
    },
    {
      i: 1,
      j: 0,
      t: '1',
      kind: 'numeric',
      q: 'Um prisma tem bases pentagonais. Quantas arestas possui?',
      o: [],
      hint: 'Use V − A + F = 2.',
    },
    {
      i: 1,
      j: 1,
      t: '1',
      kind: 'numeric',
      q: 'Uma pirâmide tem base quadrada de lado 9 cm e altura 8 cm. Qual é seu volume em cm³?',
      o: [],
      hint: 'Na pirâmide, divida por três o prisma de mesma base e altura.',
    },
    {
      i: 1,
      j: 2,
      t: '1',
      kind: 'numeric',
      q: 'Uma caixa retangular tem arestas 4, 4 e 7 cm. Quanto mede a diagonal interna em cm?',
      o: [],
      hint: 'Some os quadrados das diferenças em x, y e z.',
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
      q: 'Antes de montar, as peças têm, respectivamente, 6, 8, 6, 7 unidades. Quantas unidades há ao todo? Conte todas as camadas.',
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
      'Somar e equilibrar',
      [12, 13, 14, 15],
      [16, 17, 18, 19],
      [20, 21, 22, 23],
      'O saldo de uma coluna é 30. Dois lançamentos somam 17. Qual valor completa a coluna?',
    ],
    [
      'Produtos em partes',
      [24, 25],
      [26, 27, 28],
      [29, 30, 31],
      'Um estúdio imprime 19 folhas para cada um de 24 kits. Que conta dá o total?',
    ],
    [
      'Divisão e ciclos',
      [32, 33, 34, 35],
      [36, 37, 38, 39],
      [40, 41, 42, 43, 44, 45],
      'Um painel troca de cor a cada dia num ciclo de 6 dias. Após 38 trocas, qual o avanço dentro do ciclo?',
    ],
    [
      'Medidas e lotes',
      [46, 47, 48, 49],
      [50, 51, 52, 53],
      [54, 55, 56, 57],
      'Cabos de 1,2 m e 2 m serão cortados sem sobras. Qual o maior corte comum?',
    ],
    [
      'Pares e escolhas',
      [58, 59, 60, 61],
      [62, 63, 64, 65],
      [66],
      'Há seis candidatos para dois cargos diferentes. Quantas duplas com funções definidas existem?',
    ],
    [
      'Rotas e coordenadas',
      [67, 68, 69],
      [70, 71, 72, 73],
      [74, 75],
      'Um entregador sai de (−2, 1) e termina em (6, 5). Qual é o ponto médio em linha reta?',
    ],
    [
      'Grupos e garantias',
      [76, 77, 78, 79],
      [80, 81],
      [82, 83],
      'Treze estudantes entram em quatro salas. Alguma sala tem ao menos quatro?',
    ],
    [
      'Dados e chances',
      [84, 85, 86, 87],
      [88, 89, 90, 91],
      [92],
      'Um dado justo mostrou um resultado acima de 3. Qual a chance de ser par?',
    ],
    [
      'Condições e lógica',
      [93, 94],
      [95],
      [96],
      'O sistema libera quem tem senha e convite. Uma pessoa com convite e sem senha pode entrar por essa regra?',
    ],
    [
      'Máquinas e funções',
      [97, 98, 99, 100],
      [103, 101, 104, 102],
      [108, 106, 105, 107],
      'Uma plataforma cobra R$ 4 por uso e uma taxa única de R$ 9. Quanto custam cinco usos?',
    ],
    [
      'Equações e sistemas',
      [109, 110, 111, 112],
      [113, 114, 115, 116],
      [117, 118],
      'Uma sessão vendeu 40 ingressos. Houve 8 inteiras a mais que meias. Quantas inteiras foram vendidas?',
    ],
    [
      'Potências e raízes',
      [119, 120, 121, 122],
      [123, 124, 125, 126],
      [127, 128, 129],
      'A versão ampliada de uma imagem quadrada tem o quádruplo de pixels da original. Qual o fator entre os lados?',
    ],
    [
      'Polinômios e zeros',
      [130, 131, 132, 133],
      [134, 135],
      [136, 137, 138],
      'Um modelo de altura é h(t) = (t − 2)(8 − t). Para quais tempos h vale zero?',
    ],
    [
      'Inclinação e escala',
      [139, 140, 141, 142],
      [143, 144, 145, 146],
      [147, 148, 149, 150],
      'Uma reta passa por (0, 4) e (3, 10). Qual é a variação de y por unidade de x?',
    ],
    [
      'Progressões',
      [151, 152, 153, 154],
      [155, 156, 157, 158],
      [159, 160, 161, 162],
      'Uma arquibancada tem 12 lugares na primeira fila e ganha 3 por fila. Quantos há na oitava?',
    ],
    [
      'Sequências em uso',
      [163, 164, 165, 166],
      [167, 168, 169],
      [170, 171, 172],
      'O alcance de um vídeo começa em 40 e dobra a cada ciclo. Qual o alcance após três ciclos?',
    ],
    [
      'Indução e padrões',
      [173, 174],
      [175, 176, 177],
      [178, 179],
      'Uma moldura amplia uma malha de 6 × 6 para 7 × 7. Quantas células novas são necessárias?',
    ],
    [
      'Ângulos e retas',
      [180, 181, 182, 183],
      [184, 185, 186],
      [187, 188, 189, 190, 191],
      'Duas faixas se cruzam formando um ângulo de 38°. Quanto mede o adjacente na mesma reta?',
    ],
    [
      'Áreas e polígonos',
      [192, 193, 194, 195],
      [196, 197, 198, 199],
      [200, 201, 202, 203],
      'Um piso de 6 por 4 metros recebe placas quadradas de 50 cm de lado. Quantas placas inteiras cabem?',
    ],
    [
      'Círculos e setores',
      [204, 205],
      [206, 207, 208],
      [209],
      'Uma praça circular de raio 10 m tem um canteiro concêntrico de raio 6 m. Qual a área livre?',
    ],
    [
      'Triângulos e razões',
      [210, 211, 212, 213],
      [214, 215, 216, 217],
      [218, 219, 220, 221],
      'Um cabo de 13 m sobe 5 m na vertical. Qual é a projeção horizontal do cabo esticado?',
    ],
    [
      'Rampas e distâncias',
      [222, 223],
      [224, 225, 226],
      [227, 228],
      'Uma rampa vence 1,2 m em 15 m horizontais. Qual é a inclinação percentual?',
    ],
    [
      'Sólidos e diagonais',
      [229, 230, 231, 232],
      [233, 234, 235, 236],
      [237, 238, 239, 240],
      'Um sensor vai de (0, 0, 0) a (3, 4, 12) em linha reta. Que distância percorre?',
    ],
    [
      'Oficina de sólidos',
      [241],
      [242],
      [243],
      'Uma maquete tem a frente toda preenchida, com 3 × 3 quadrados. Isso prova que há 27 cubos?',
    ],
  ],
  mapIcons = [
    '\n<svg\n  class="lucide lucide-binary"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect x="14" y="14" width="4" height="6" rx="2" />\n  <rect x="6" y="4" width="4" height="6" rx="2" />\n  <path d="M6 20h4" />\n  <path d="M14 10h4" />\n  <path d="M6 14h2v6" />\n  <path d="M14 4h2v6" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-plus"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M5 12h14" />\n  <path d="M12 5v14" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-grid-2x2"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 3v18" />\n  <path d="M3 12h18" />\n  <rect x="3" y="3" width="18" height="18" rx="2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-divide"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <circle cx="12" cy="6" r="1" />\n  <line x1="5" x2="19" y1="12" y2="12" />\n  <circle cx="12" cy="18" r="1" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-ruler"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z" />\n  <path d="m14.5 12.5 2-2" />\n  <path d="m11.5 9.5 2-2" />\n  <path d="m8.5 6.5 2-2" />\n  <path d="m17.5 15.5 2-2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-users"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />\n  <path d="M16 3.128a4 4 0 0 1 0 7.744" />\n  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />\n  <circle cx="9" cy="7" r="4" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-route"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M9 5h8.5a1 1 0 0 1 0 7h-11a1 1 0 0 0 0 7H15" />\n  <circle cx="18" cy="19" r="3" />\n  <circle cx="6" cy="5" r="3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-inbox"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />\n  <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-chart-no-axes-column"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M5 21v-6" />\n  <path d="M12 21V3" />\n  <path d="M19 21V9" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-network"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect x="16" y="16" width="6" height="6" rx="1" />\n  <rect x="2" y="16" width="6" height="6" rx="1" />\n  <rect x="9" y="2" width="6" height="6" rx="1" />\n  <path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3" />\n  <path d="M12 12V8" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-workflow"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="8" height="8" x="3" y="3" rx="2" />\n  <path d="M7 11v4a2 2 0 0 0 2 2h4" />\n  <rect width="8" height="8" x="13" y="13" rx="2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-scale"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 3v18" />\n  <path d="m19 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1" />\n  <path d="m5 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M7 21h10" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-radical"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3 12h3.28a1 1 0 0 1 .948.684l2.298 7.934a.5.5 0 0 0 .96-.044L13.82 4.771A1 1 0 0 1 14.792 4H21" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-chart-spline"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3 3v16a2 2 0 0 0 2 2h16" />\n  <path d="M7 16c.5-2 1.5-7 4-7 2 0 2 3 4 3 2.5 0 4.5-5 5-7" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-scaling"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />\n  <path d="M14 15H9v-5" />\n  <path d="M16 3h5v5" />\n  <path d="M21 3 9 15" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-list-ordered"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M11 5h10" />\n  <path d="M11 12h10" />\n  <path d="M11 19h10" />\n  <path d="M4 4h1v5" />\n  <path d="M4 9h2" />\n  <path d="M6.5 20H3.4c0-1 2.6-1.925 2.6-3.5a1.5 1.5 0 0 0-2.6-1.02" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-trending-up"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M16 7h6v6" />\n  <path d="m22 7-8.5 8.5-5-5L2 17" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-layers"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" />\n  <path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" />\n  <path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-triangle"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M13.73 4a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-pentagon"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M10.83 2.38a2 2 0 0 1 2.34 0l8 5.74a2 2 0 0 1 .73 2.25l-3.04 9.26a2 2 0 0 1-1.9 1.37H7.04a2 2 0 0 1-1.9-1.37L2.1 10.37a2 2 0 0 1 .73-2.25z" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-circle-dot"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <circle cx="12" cy="12" r="1" />\n  <circle cx="12" cy="12" r="10" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-triangle-right"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M22 18a2 2 0 0 1-2 2H3c-1.1 0-1.3-.6-.4-1.3L20.4 4.3c.9-.7 1.6-.4 1.6.7Z" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-waypoints"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="m10.586 5.414-5.172 5.172" />\n  <path d="m18.586 13.414-5.172 5.172" />\n  <path d="M6 12h12" />\n  <circle cx="12" cy="20" r="2" />\n  <circle cx="12" cy="4" r="2" />\n  <circle cx="20" cy="12" r="2" />\n  <circle cx="4" cy="12" r="2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-box"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />\n  <path d="m3.3 7 8.7 5 8.7-5" />\n  <path d="M12 22V12" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-boxes"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3z" />\n  <path d="m7 16.5-4.74-2.85" />\n  <path d="m7 16.5 5-3" />\n  <path d="M7 16.5v5.17" />\n  <path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5z" />\n  <path d="m17 16.5-5-3" />\n  <path d="m17 16.5 4.74-2.85" />\n  <path d="M17 16.5v5.17" />\n  <path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0z" />\n  <path d="M12 8 7.26 5.15" />\n  <path d="m12 8 4.74-2.85" />\n  <path d="M12 13.5V8" />\n</svg>\n',
  ],
  pieces = [
    {
      id: 'p1',
      nome: 'Peça 1',
      cor: '#0b6b74',
      celulas: [
        [0, 0, 0],
        [1, 0, 0],
        [1, 2, 0],
        [2, 0, 0],
        [2, 1, 0],
        [2, 2, 0],
      ],
    },
    {
      id: 'p2',
      nome: 'Peça 2',
      cor: '#1b5cf3',
      celulas: [
        [0, 0, 0],
        [0, 0, 1],
        [0, 0, 2],
        [0, 1, 1],
        [0, 1, 2],
        [1, 1, 1],
        [2, 1, 0],
        [2, 1, 1],
      ],
    },
    {
      id: 'p3',
      nome: 'Peça 3',
      cor: '#a34a00',
      celulas: [
        [0, 1, 0],
        [1, 0, 0],
        [1, 0, 1],
        [1, 0, 2],
        [1, 1, 0],
        [2, 0, 0],
      ],
    },
    {
      id: 'p4',
      nome: 'Peça 4',
      cor: '#7036a7',
      celulas: [
        [0, 0, 0],
        [0, 0, 1],
        [1, 0, 0],
        [1, 0, 1],
        [2, 0, 0],
        [2, 0, 1],
        [2, 1, 1],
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
      'Cabos de 1,2 m e 2 m serão cortados sem sobras. Qual o maior corte comum?',
      '40 cm',
      '60 cm',
      '120 e 200 são múltiplos de 40 e os quocientes 3 e 5 são coprimos.',
    ],
    [
      'Há seis candidatos para dois cargos diferentes. Quantas duplas com funções definidas existem?',
      '30',
      '15',
      'Há seis escolhas para o primeiro cargo e cinco para o segundo.',
    ],
    [
      'Um entregador sai de (−2, 1) e termina em (6, 5). Qual é o ponto médio em linha reta?',
      '(2, 3)',
      '(4, 2)',
      'Somamos os extremos de cada eixo e dividimos por dois.',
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
      'Um modelo de altura é h(t) = (t − 2)(8 − t). Para quais tempos h vale zero?',
      '2 e 8',
      '−2 e 8',
      'Um único fator nulo já zera o produto.',
    ],
    [
      'Uma reta passa por (0, 4) e (3, 10). Qual é a variação de y por unidade de x?',
      '2',
      '10/3',
      'A variação é de 6 em y e 3 em x.',
    ],
    [
      'Uma arquibancada tem 12 lugares na primeira fila e ganha 3 por fila. Quantos há na oitava?',
      '33',
      '36',
      'Da primeira à oitava fila há sete aumentos.',
    ],
    [
      'O alcance de um vídeo começa em 40 e dobra a cada ciclo. Qual o alcance após três ciclos?',
      '320',
      '120',
      'São três multiplicações sucessivas por dois.',
    ],
    [
      'Uma moldura amplia uma malha de 6 × 6 para 7 × 7. Quantas células novas são necessárias?',
      '13',
      '14',
      'São duas bordas de sete células com um canto compartilhado.',
    ],
    [
      'Duas faixas se cruzam formando um ângulo de 38°. Quanto mede o adjacente na mesma reta?',
      '142°',
      '52°',
      'Um par linear completa meia volta.',
    ],
    [
      'Um piso de 6 por 4 metros recebe placas quadradas de 50 cm de lado. Quantas placas inteiras cabem?',
      '96',
      '48',
      'Há 12 placas de comprimento e 8 de largura.',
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
      'Uma rampa vence 1,2 m em 15 m horizontais. Qual é a inclinação percentual?',
      '8%',
      '12,5%',
      'A inclinação é a razão entre elevação e avanço horizontal vezes cem.',
    ],
    [
      'Um sensor vai de (0, 0, 0) a (3, 4, 12) em linha reta. Que distância percorre?',
      '13',
      '19',
      'A projeção mede 5 e forma um triângulo retângulo com a altura 12.',
    ],
    [
      'Uma maquete tem a frente toda preenchida, com 3 × 3 quadrados. Isso prova que há 27 cubos?',
      'Não',
      'Sim',
      'Uma única camada com nove cubos produz a mesma vista frontal.',
    ],
  ],
  prompts = [
    'Compare o valor de cada posição da esquerda para a direita.',
    'Confira a soma depois de preencher a lacuna.',
    'Separe um fator em partes e multiplique cada parte pelo outro fator.',
    'Compare o resto com o tamanho do ciclo.',
    'Passe para a mesma unidade e teste se há sobras nos dois comprimentos.',
    'Teste se trocar a ordem gera um resultado diferente.',
    'Confira se a distância até cada extremo é igual.',
    'Monte o caso mais equilibrado possível antes de concluir.',
    'Restrinja a amostra antes de contar os resultados favoráveis.',
    'Procure um caso que diferencie as duas regras.',
    'Identifique qual parte depende da entrada.',
    'Substitua os valores nas duas condições.',
    'Teste a operação inversa e confira as restrições.',
    'Substitua cada possível raiz na expressão.',
    'Compare diferenças de coordenadas, não apenas os valores finais.',
    'Conte intervalos entre os termos.',
    'Distinga um termo da soma acumulada e confira a regra de crescimento.',
    'Compare os casos consecutivos e localize o que foi acrescentado.',
    'Procure uma soma conhecida no desenho.',
    'Confira se a unidade de área também foi convertida.',
    'Marque qual parte da figura entra no cálculo.',
    'Identifique o lado oposto ao ângulo reto.',
    'Faça um esboço e escolha a razão que usa os lados conhecidos.',
    'Calcule a diagonal da base antes da diagonal espacial.',
    'Compare duas construções com a mesma frente e profundidades distintas.',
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
      '120 e 200 são múltiplos de 40 e os quocientes 3 e 5 são coprimos.',
      'Basta verificar o cabo menor.',
      'O maior corte é sempre metade do menor cabo.',
    ],
    [
      'Há seis escolhas para o primeiro cargo e cinco para o segundo.',
      'Inverter as funções não altera o resultado.',
      'Cada pessoa pode ocupar as duas vagas ao mesmo tempo.',
    ],
    [
      'Somamos os extremos de cada eixo e dividimos por dois.',
      'Basta dividir o deslocamento por dois, ignorando a origem.',
      'O ponto médio precisa estar sobre um dos eixos.',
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
      'Um único fator nulo já zera o produto.',
      'Os dois fatores precisam ser zero ao mesmo tempo.',
      'O sinal da primeira raiz é o mesmo do termo −2.',
    ],
    [
      'A variação é de 6 em y e 3 em x.',
      'A reta sempre passa pela origem.',
      'A inclinação é o valor inicial de y.',
    ],
    [
      'Da primeira à oitava fila há sete aumentos.',
      'Há oito aumentos porque há oito filas.',
      'O aumento de 3 só ocorre uma vez.',
    ],
    [
      'São três multiplicações sucessivas por dois.',
      'Basta multiplicar a quantidade inicial por três.',
      'Cada ciclo acrescenta duas visualizações.',
    ],
    [
      'São duas bordas de sete células com um canto compartilhado.',
      'Cada borda nova tem seis células independentes.',
      'O canto precisa ser contado duas vezes.',
    ],
    [
      'Um par linear completa meia volta.',
      'Ângulos adjacentes sempre somam 90°.',
      'Todo par de ângulos que se toca é igual.',
    ],
    [
      'Há 12 placas de comprimento e 8 de largura.',
      'Cada placa cobre meio metro quadrado.',
      'Basta dobrar o perímetro do piso.',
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
      'A inclinação é a razão entre elevação e avanço horizontal vezes cem.',
      'A distância horizontal deve ser dividida pela elevação.',
      'A altura em metros já informa a porcentagem.',
    ],
    [
      'A projeção mede 5 e forma um triângulo retângulo com a altura 12.',
      'O trajeto reto soma as três distâncias nos eixos.',
      'A altura não interfere na distância espacial.',
    ],
    [
      'Uma única camada com nove cubos produz a mesma vista frontal.',
      'A vista frontal sempre revela as camadas ocultas.',
      'Qualquer frente quadrada pertence a um cubo maciço.',
    ],
  ]
function menu() {
  send({ type: 'stopNarration' })
  if (library.open) library.close()
  const home = get('trail'),
    recent = book.recent?.[0]
  const total = games.reduce((n, _, g) => n + totalDone(g), 0)
  const next = recent != null && isActive(recent) ? recent : games.findIndex((_, j) => isActive(j))
  const focus = next < 0 ? (recent ?? 24) : next
  const action = next < 0 ? 'Refazer' : book.last[focus] ? 'Continuar' : 'Começar'
  get('play').hidden = true
  home.hidden = false
  document.body.dataset.theme = 0
  if (location.hash)
    try {
      history.replaceState(null, '', location.pathname + location.search)
    } catch {}
  home.innerHTML = `<div class="mapTop"><div><strong>Matemática · Visionário · Básico</strong><h1>Mapa de atividades</h1></div>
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
  if (game >= 0) home.querySelectorAll('.stop')[game]?.focus({ preventScroll: true })
}
const get = (id) => document.getElementById(id),
  range = (n) => Array.from({ length: n }, (_, j) => j),
  islands = [
    'Números e operações',
    'Lógica e dados',
    'Álgebra e funções',
    'Padrões e medidas',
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
function say(t) {
  if (narracao) send({ type: 'narrate', text: t.slice(0, 2000) })
}
function readMap() {
  say(
    'Matemática. Visionário. Básico. ' +
      get('goMap').innerText +
      '. Ou escolha um dos vinte e cinco jogos.',
  )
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
    review = false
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
  S = draft?.S || initialBoard(k, reset)
  if (!draft) {
    delete S.reviewed
    delete S.lacking
  }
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
  library.innerHTML =
    '<div class="panel"><button class="dismiss" aria-label="Fechar" onclick="library.close()">×</button>' +
    html +
    '</div>'
  library.showModal()
  library.scrollTop = 0
}
function adult() {
  openBox(
    '<h2>Revisar o plano</h2><p>Proponha um plano e confira se ele atende a todas as condições. Mude apenas uma condição e compare com a previsão no diário. Uma explicação pode ser oral.</p><h3>Ponte</h3><p>' +
      games[game][4] +
      '</p><p>' +
      all(game).filter(complete).length +
      ' de ' +
      all(game).length +
      ' etapas concluídas. As explicações abertas são autoavaliadas. Os registros ficam neste navegador.</p><button onclick="library.close()">Voltar</button>',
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
      (end && game < 24
        ? '<button class="purple" onclick="library.close();resumeGame(game+1)">Próximo jogo →</button>'
        : '') +
      '</div>',
  )
  if (end) syncFinal()
}
function openLab() {
  if (activeLabs.has(id)) send({ type: 'lab', id })
}
function draw() {
  options = D.o
  ready = ''
  tip = ''
  detail = (win && S.labFeedback) || D.e || ''
  let art = desk()
  if (D.i === 193 && D.j === 1 && !win) art += pieceButtons()
  if (D.i === 193 && D.j === 0 && pieces[S.v || 0].celulas.length > 1)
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
    (D.transfer ? 'Novo caso' : D.lab ? 'Laboratório' : 'Etapa') +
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
          pieces: 'Use todas as peças. Confira as três camadas.',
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
  if (D.lab && activeLabs.has(id))
    get('tray').insertAdjacentHTML('beforeend', btn('Continuar no laboratório', 'openLab()'))
  enhance()
  enrich()
  addLiveTools()
  addReadouts()
  finishStage()
  upgrade()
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
function choose(j) {
  ans = options[j]
  repeatQ()
  save()
  draw()
  get('answer').children[j].focus({ preventScroll: true })
  mobileCheck()
}
function edit(o) {
  const board = get('board'),
    active = document.activeElement,
    idx = Array.from(board.querySelectorAll('button')).indexOf(active),
    pos = document.querySelector('article').scrollTop
  const prior = D.lab ? JSON.stringify(native()) : ''
  Object.assign(S, o)
  if (!('unfold' in o)) S.unfold = false
  if (review) {
    review = false
    S.reviewed = []
    S.lacking = []
  }
  if (!openQ() && D.lab && prior !== JSON.stringify(native())) {
    delete S.labFeedback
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
  if (!win && !review) {
    S.helped = true
    save()
    learnHint()
  } else msg(win ? detail : 'Releia sua ideia e compare com o exemplo.')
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
    if (!review) {
      S.firstTry ??= String(ans)
      review = true
      save()
      draw()
      msg('Compare a sua ideia com a resposta possível. Depois marque cada parte.')
      get('answer').scrollIntoView({ block: 'start' })
      return
    }
    const gap = reviewGap()
    if (gap) return msg(gap)
    detail = S.labFeedback = 'Autoavaliação registrada. ' + D.e
  } else if (D.lab) {
    if (!String(ans).trim()) {
      get('answer').scrollIntoView({ block: 'nearest' })
      return msg(
        options.length
          ? 'Escolha uma resposta antes de conferir.'
          : 'Registre sua previsão antes de conferir.',
      )
    }
  } else if (D.kind !== 'pieces') {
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
    if (!options.length && !Number.isFinite(number(ans)))
      return msg('Use um número ou uma fração com denominador diferente de zero.')
  }
  const placement =
    D.kind === 'pieces'
      ? pieces.map((_, j) => S.ar.flatMap((v, i) => (v === j + 1 ? [i] : [])))
      : []
  const answer =
    D.kind === 'numeric' || (D.lab && !openQ() && !options.length)
      ? normalizedAnswer()
      : String(ans).trim()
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
    return msg(responseTip() || feedback || (D.lab ? labMistake() : firstHint()))
  }
  if (attempt) activeLabs.add(id)
  if (!openQ() && feedback) S.labFeedback = feedback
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
      ? 'Três estrelas! Teste sua ideia no desafio final.'
      : earned
        ? 'Estrela conquistada! Continue para a próxima rodada.'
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
