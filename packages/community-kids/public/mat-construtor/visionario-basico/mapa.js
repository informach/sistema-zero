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
      hints: [
        'Quanto valem 3 centenas? E 3 dezenas?',
        '3 centenas valem 300, e 3 dezenas valem 30. Junte tudo com as 2 unidades.',
      ],
    },
    {
      i: 111,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Um número tem 4 centenas, 4 dezenas e 2 unidades. Qual é ele?',
      o: [],
      hints: [
        'Quanto valem 4 centenas? E 4 dezenas?',
        '4 centenas valem 400, e 4 dezenas valem 40. Junte tudo com as 2 unidades.',
      ],
    },
    {
      i: 112,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Um número tem 5 centenas, 5 dezenas e 2 unidades. Qual é ele?',
      o: [],
      hints: [
        'Quanto valem 5 centenas? E 5 dezenas?',
        '5 centenas valem 500, e 5 dezenas valem 50. Junte tudo com as 2 unidades.',
      ],
    },
    {
      i: 113,
      j: 0,
      t: 'decimal',
      kind: 'numeric',
      q: 'Um número tem 6 centenas, 6 dezenas e 2 unidades. Qual é ele?',
      o: [],
      hints: [
        'Quanto valem 6 centenas? E 6 dezenas?',
        '6 centenas valem 600, e 6 dezenas valem 60. Junte tudo com as 2 unidades.',
      ],
    },
    {
      i: 173,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: 'Qual é o maior número de três algarismos formado usando 0, 3 e 4 uma única vez?',
      o: [],
      hints: [
        'A centena é a casa que vale mais. Qual algarismo deve ficar nela?',
        'O 4 fica na centena. Agora escolha entre 3 e 0 para a dezena.',
      ],
    },
    {
      i: 174,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: 'Qual é o maior número de três algarismos formado usando 0, 4 e 5 uma única vez?',
      o: [],
      hints: [
        'A centena é a casa que vale mais. Qual algarismo deve ficar nela?',
        'O 5 fica na centena. Agora escolha entre 4 e 0 para a dezena.',
      ],
    },
    {
      i: 175,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: 'Qual é o maior número de três algarismos formado usando 0, 5 e 6 uma única vez?',
      o: [],
      hints: [
        'A centena é a casa que vale mais. Qual algarismo deve ficar nela?',
        'O 6 fica na centena. Agora escolha entre 5 e 0 para a dezena.',
      ],
    },
    {
      i: 176,
      j: 0,
      t: 'extremos',
      kind: 'numeric',
      q: 'Qual é o maior número de três algarismos formado usando 0, 6 e 7 uma única vez?',
      o: [],
      hints: [
        'A centena é a casa que vale mais. Qual algarismo deve ficar nela?',
        'O 7 fica na centena. Agora escolha entre 6 e 0 para a dezena.',
      ],
    },
    {
      i: 118,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Há 13 pessoas em fila. Uma está no 3º lugar, contando da esquerda. Quantas estão antes dela?',
      o: [],
      hints: [
        'No quadro, toque no 3º lugar da fila, contando da esquerda.',
        'Conte do 1º lugar até o lugar logo antes do 3º.',
      ],
    },
    {
      i: 119,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Há 14 pessoas em fila. Uma está no 5º lugar, contando da esquerda. Quantas estão antes dela?',
      o: [],
      hints: [
        'No quadro, toque no 5º lugar da fila, contando da esquerda.',
        'Conte do 1º lugar até o lugar logo antes do 5º.',
      ],
    },
    {
      i: 120,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Há 15 pessoas em fila. Uma está no 6º lugar, contando da esquerda. Quantas estão antes dela?',
      o: [],
      hints: [
        'No quadro, toque no 6º lugar da fila, contando da esquerda.',
        'Conte do 1º lugar até o lugar logo antes do 6º.',
      ],
    },
    {
      i: 121,
      j: 0,
      t: 'fila',
      kind: 'numeric',
      q: 'Há 16 pessoas em fila. Uma está no 9º lugar, contando da esquerda. Quantas estão antes dela?',
      o: [],
      hints: [
        'No quadro, toque no 9º lugar da fila, contando da esquerda.',
        'Conte do 1º lugar até o lugar logo antes do 9º.',
      ],
    },
    {
      i: 114,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: '3 + □ = 8. Qual é o número escondido?',
      o: [],
      hints: ['Quanto falta ao 3 para chegar a 8?', 'Comece com 8 e tire 3.'],
    },
    {
      i: 115,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: '4 + □ = 13. Qual é o número escondido?',
      o: [],
      hints: ['Quanto falta ao 4 para chegar a 13?', 'Comece com 13 e tire 4.'],
    },
    {
      i: 116,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: '5 + □ = 12. Qual é o número escondido?',
      o: [],
      hints: ['Quanto falta ao 5 para chegar a 12?', 'Comece com 12 e tire 5.'],
    },
    {
      i: 117,
      j: 0,
      t: 'igualdade',
      kind: 'numeric',
      q: '6 + □ = 14. Qual é o número escondido?',
      o: [],
      hints: ['Quanto falta ao 6 para chegar a 14?', 'Comece com 14 e tire 6.'],
    },
    {
      i: 177,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Quanto é 1237 + 2338? Monte a conta no quadro, coluna por coluna.',
      o: [],
      hints: [
        'Comece pelas unidades: 7 + 8 = 15. O que fica nas unidades e o que vai para as dezenas?',
        'Nas dezenas, some 3 + 3 e mais 1 que veio das unidades.',
      ],
    },
    {
      i: 178,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Quanto é 1247 + 2348? Monte a conta no quadro, coluna por coluna.',
      o: [],
      hints: [
        'Comece pelas unidades: 7 + 8 = 15. O que fica nas unidades e o que vai para as dezenas?',
        'Nas dezenas, some 4 + 4 e mais 1 que veio das unidades.',
      ],
    },
    {
      i: 179,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Quanto é 1257 + 2358? Monte a conta no quadro, coluna por coluna.',
      o: [],
      hints: [
        'Comece pelas unidades: 7 + 8 = 15. O que fica nas unidades e o que vai para as dezenas?',
        'Nas dezenas, some 5 + 5 e mais 1 que veio das unidades.',
      ],
    },
    {
      i: 180,
      j: 0,
      t: 'trocas-posicionais',
      kind: 'numeric',
      q: 'Quanto é 1267 + 2368? Monte a conta no quadro, coluna por coluna.',
      o: [],
      hints: [
        'Comece pelas unidades: 7 + 8 = 15. O que fica nas unidades e o que vai para as dezenas?',
        'Nas dezenas, some 6 + 6 e mais 1 que veio das unidades.',
      ],
    },
    {
      i: 189,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'numeric',
      q: 'Um quadrado mágico tem soma 18. Uma linha contém 8 e 1. Qual é o terceiro número?',
      o: [],
      hints: [
        'A linha tem três números, e a soma deles é 18. Quanto já dão 8 e 1?',
        '8 + 1 = 9. Quanto falta de 9 até 18?',
      ],
    },
    {
      i: 190,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'numeric',
      q: 'Um quadrado mágico tem soma 19. Uma linha contém 8 e 1. Qual é o terceiro número?',
      o: [],
      hints: [
        'A linha tem três números, e a soma deles é 19. Quanto já dão 8 e 1?',
        '8 + 1 = 9. Quanto falta de 9 até 19?',
      ],
    },
    {
      i: 191,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'numeric',
      q: 'Um quadrado mágico tem soma 20. Uma linha contém 8 e 1. Qual é o terceiro número?',
      o: [],
      hints: [
        'A linha tem três números, e a soma deles é 20. Quanto já dão 8 e 1?',
        '8 + 1 = 9. Quanto falta de 9 até 20?',
      ],
    },
    {
      i: 192,
      j: 0,
      t: 'quadrados-magicos',
      kind: 'numeric',
      q: 'Um quadrado mágico tem soma 21. Uma linha contém 8 e 1. Qual é o terceiro número?',
      o: [],
      hints: [
        'A linha tem três números, e a soma deles é 21. Quanto já dão 8 e 1?',
        '8 + 1 = 9. Quanto falta de 9 até 21?',
      ],
    },
    {
      i: 161,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Há 3 caixas com 3 peças em cada uma. Quantas peças há ao todo?',
      o: [],
      hints: [
        'Uma caixa tem 3 peças. Quantas há em 2 caixas?',
        'Some o 3 uma vez para cada uma das 3 caixas, ou faça 3 × 3.',
      ],
    },
    {
      i: 162,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Há 4 caixas com 4 peças em cada uma. Quantas peças há ao todo?',
      o: [],
      hints: [
        'Uma caixa tem 4 peças. Quantas há em 2 caixas?',
        'Some o 4 uma vez para cada uma das 4 caixas, ou faça 4 × 4.',
      ],
    },
    {
      i: 163,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Há 5 caixas com 5 peças em cada uma. Quantas peças há ao todo?',
      o: [],
      hints: [
        'Uma caixa tem 5 peças. Quantas há em 2 caixas?',
        'Some o 5 uma vez para cada uma das 5 caixas, ou faça 5 × 5.',
      ],
    },
    {
      i: 164,
      j: 0,
      t: 'operacoes',
      kind: 'numeric',
      q: 'Há 6 caixas com 6 peças em cada uma. Quantas peças há ao todo?',
      o: [],
      hints: [
        'Uma caixa tem 6 peças. Quantas há em 2 caixas?',
        'Some o 6 uma vez para cada uma das 6 caixas, ou faça 6 × 6.',
      ],
    },
    {
      i: 181,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Quanto é 23 × 13? Separe o 13 em 10 + 3.',
      o: [],
      hints: ['Quanto é 23 × 10?', '23 × 10 = 230. Agora calcule 23 × 3 e some.'],
    },
    {
      i: 182,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Quanto é 24 × 14? Separe o 14 em 10 + 4.',
      o: [],
      hints: ['Quanto é 24 × 10?', '24 × 10 = 240. Agora calcule 24 × 4 e some.'],
    },
    {
      i: 183,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Quanto é 25 × 15? Separe o 15 em 10 + 5.',
      o: [],
      hints: ['Quanto é 25 × 10?', '25 × 10 = 250. Agora calcule 25 × 5 e some.'],
    },
    {
      i: 184,
      j: 0,
      t: 'multiplicar-decompor',
      kind: 'numeric',
      q: 'Quanto é 26 × 16? Separe o 16 em 10 + 6.',
      o: [],
      hints: ['Quanto é 26 × 10?', '26 × 10 = 260. Agora calcule 26 × 6 e some.'],
    },
    {
      i: 21,
      j: 0,
      t: 'divisibilidade',
      kind: 'numeric',
      q: 'Dividindo 10 por 3, qual é o resto?',
      o: [],
      hints: [
        'Faça grupos de 3 até não dar mais. Quantas unidades ficam de fora?',
        '3 grupos de 3 usam 9. Compare com 10.',
      ],
    },
    {
      i: 22,
      j: 0,
      t: 'divisibilidade',
      kind: 'numeric',
      q: 'Dividindo 19 por 4, qual é o resto?',
      o: [],
      hints: [
        'Faça grupos de 4 até não dar mais. Quantas unidades ficam de fora?',
        '4 grupos de 4 usam 16. Compare com 19.',
      ],
    },
    {
      i: 23,
      j: 0,
      t: 'divisibilidade',
      kind: 'numeric',
      q: 'Dividindo 30 por 5, qual é o resto?',
      o: [],
      hints: [
        'Faça grupos de 5 até não dar mais. Quantas unidades ficam de fora?',
        '6 grupos de 5 usam 30. Compare com 30.',
      ],
    },
    {
      i: 24,
      j: 0,
      t: 'divisibilidade',
      kind: 'numeric',
      q: 'Dividindo 40 por 6, qual é o resto?',
      o: [],
      hints: [
        'Faça grupos de 6 até não dar mais. Quantas unidades ficam de fora?',
        '6 grupos de 6 usam 36. Compare com 40.',
      ],
    },
    {
      i: 185,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Quantos grupos completos de 7 cabem em 1063?',
      o: [],
      hints: [
        '150 × 7 = 1.050. Quanto falta de 1.050 até 1.063?',
        '1.063 − 1.050 = 13. Quantos grupos de 7 ainda cabem em 13?',
      ],
      ns: [1063, 7],
    },
    {
      i: 186,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Quantos grupos completos de 7 cabem em 1084?',
      o: [],
      hints: [
        '150 × 7 = 1.050. Quanto falta de 1.050 até 1.084?',
        '1.084 − 1.050 = 34. Quantos grupos de 7 ainda cabem em 34?',
      ],
      ns: [1084, 7],
    },
    {
      i: 187,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Quantos grupos completos de 7 cabem em 1105?',
      o: [],
      hints: [
        '150 × 7 = 1.050. Quanto falta de 1.050 até 1.105?',
        '1.105 − 1.050 = 55. Quantos grupos de 7 ainda cabem em 55?',
      ],
      ns: [1105, 7],
    },
    {
      i: 188,
      j: 0,
      t: 'divisao-euclidiana',
      kind: 'numeric',
      q: 'Quantos grupos completos de 7 cabem em 1126?',
      o: [],
      hints: [
        '150 × 7 = 1.050. Quanto falta de 1.050 até 1.126?',
        '1.126 − 1.050 = 76. Quantos grupos de 7 ainda cabem em 76?',
      ],
      ns: [1126, 7],
    },
    {
      i: 169,
      j: 0,
      t: 'calendario',
      kind: 'choice',
      q: 'Hoje é segunda-feira. Que dia da semana será daqui a 45 dias?',
      o: ['segunda-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'domingo'],
      hints: [
        'A cada 7 dias volta a ser segunda-feira. Quantas semanas inteiras cabem em 45 dias?',
        'Conte só os dias que sobram depois das semanas inteiras. Hoje é segunda: daqui a 1 dia é terça, daqui a 2 é quarta.',
      ],
    },
    {
      i: 170,
      j: 0,
      t: 'calendario',
      kind: 'choice',
      q: 'Hoje é segunda-feira. Que dia da semana será daqui a 60 dias?',
      o: ['segunda-feira', 'terça-feira', 'quinta-feira', 'sexta-feira', 'sábado'],
      hints: [
        'A cada 7 dias volta a ser segunda-feira. Quantas semanas inteiras cabem em 60 dias?',
        'Conte só os dias que sobram depois das semanas inteiras. Hoje é segunda: daqui a 1 dia é terça, daqui a 2 é quarta.',
      ],
    },
    {
      i: 171,
      j: 0,
      t: 'calendario',
      kind: 'choice',
      q: 'Hoje é segunda-feira. Que dia da semana será daqui a 100 dias?',
      o: ['segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira'],
      hints: [
        'A cada 7 dias volta a ser segunda-feira. Quantas semanas inteiras cabem em 100 dias?',
        'Conte só os dias que sobram depois das semanas inteiras. Hoje é segunda: daqui a 1 dia é terça, daqui a 2 é quarta.',
      ],
    },
    {
      i: 172,
      j: 0,
      t: 'calendario',
      kind: 'choice',
      q: 'Hoje é segunda-feira. Que dia da semana será daqui a 1.000 dias?',
      o: ['segunda-feira', 'quarta-feira', 'sexta-feira', 'sábado', 'domingo'],
      hints: [
        'A cada 7 dias volta a ser segunda-feira. Quantas semanas inteiras cabem em 1.000 dias?',
        'Conte só os dias que sobram depois das semanas inteiras. Hoje é segunda: daqui a 1 dia é terça, daqui a 2 é quarta.',
      ],
    },
    {
      i: 17,
      j: 0,
      t: '17',
      kind: 'lab',
      q: 'Dá para repartir 23 em grupos de 5, sem sobrar nada?',
      o: ['sim', 'não'],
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
      hints: [
        'Faça grupos completos e olhe se alguma unidade ficou sem grupo.',
        'Conte de 5 em 5: você chega exatamente em 23?',
      ],
    },
    {
      i: 17,
      j: 0,
      t: '17',
      kind: 'lab',
      q: 'Dá para repartir 35 em grupos de 6, sem sobrar nada?',
      o: ['sim', 'não'],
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
      hints: [
        'Faça grupos completos e olhe se alguma unidade ficou sem grupo.',
        'Conte de 6 em 6: você chega exatamente em 35?',
      ],
    },
    {
      i: 165,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: 'Quantos centímetros há em 3 metros?',
      o: [],
      hints: [
        'Quantos centímetros há em 1 metro?',
        '1 metro são 100 centímetros. Some 100 uma vez para cada um dos 3 metros.',
      ],
    },
    {
      i: 166,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: 'Quantos centímetros há em 4 metros?',
      o: [],
      hints: [
        'Quantos centímetros há em 1 metro?',
        '1 metro são 100 centímetros. Some 100 uma vez para cada um dos 4 metros.',
      ],
    },
    {
      i: 167,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: 'Quantos centímetros há em 5 metros?',
      o: [],
      hints: [
        'Quantos centímetros há em 1 metro?',
        '1 metro são 100 centímetros. Some 100 uma vez para cada um dos 5 metros.',
      ],
    },
    {
      i: 168,
      j: 0,
      t: 'medidas-unidades',
      kind: 'numeric',
      q: 'Quantos centímetros há em 6 metros?',
      o: [],
      hints: [
        'Quantos centímetros há em 1 metro?',
        '1 metro são 100 centímetros. Some 100 uma vez para cada um dos 6 metros.',
      ],
    },
    {
      i: 122,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma fita de 18 cm é repartida em seis partes iguais. Quanto mede cada parte?',
      o: [],
      hints: [
        'Marque uma parte da fita. Seis partes iguais a ela somam 18 cm.',
        'Que número, vezes 6, dá 18?',
      ],
    },
    {
      i: 123,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma fita de 24 cm é repartida em seis partes iguais. Quanto mede cada parte?',
      o: [],
      hints: [
        'Marque uma parte da fita. Seis partes iguais a ela somam 24 cm.',
        'Que número, vezes 6, dá 24?',
      ],
    },
    {
      i: 124,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma fita de 30 cm é repartida em seis partes iguais. Quanto mede cada parte?',
      o: [],
      hints: [
        'Marque uma parte da fita. Seis partes iguais a ela somam 30 cm.',
        'Que número, vezes 6, dá 30?',
      ],
    },
    {
      i: 125,
      j: 0,
      t: 'fracoes',
      kind: 'numeric',
      q: 'Uma fita de 36 cm é repartida em seis partes iguais. Quanto mede cada parte?',
      o: [],
      hints: [
        'Marque uma parte da fita. Seis partes iguais a ela somam 36 cm.',
        'Que número, vezes 6, dá 36?',
      ],
    },
    {
      i: 134,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Qual é o maior número que divide 18 e 27 sem deixar resto?',
      o: [],
      hints: [
        'Aumente o divisor no quadro. Os restos de 18 e de 27 precisam ser zero juntos.',
        '3 já divide os dois. Teste os divisores de 18 maiores que 3.',
      ],
    },
    {
      i: 135,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Qual é o maior número que divide 24 e 36 sem deixar resto?',
      o: [],
      hints: [
        'Aumente o divisor no quadro. Os restos de 24 e de 36 precisam ser zero juntos.',
        '6 já divide os dois. Teste os divisores de 24 maiores que 6.',
      ],
    },
    {
      i: 136,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Qual é o maior número que divide 30 e 45 sem deixar resto?',
      o: [],
      hints: [
        'Aumente o divisor no quadro. Os restos de 30 e de 45 precisam ser zero juntos.',
        '5 já divide os dois. Teste os divisores de 30 maiores que 5.',
      ],
    },
    {
      i: 137,
      j: 0,
      t: 'mdc',
      kind: 'numeric',
      q: 'Qual é o maior número que divide 36 e 54 sem deixar resto?',
      o: [],
      hints: [
        'Aumente o divisor no quadro. Os restos de 36 e de 54 precisam ser zero juntos.',
        '9 já divide os dois. Teste os divisores de 36 maiores que 9.',
      ],
    },
    {
      i: 138,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Há 3 símbolos e 3 molduras. Cada símbolo pode usar qualquer moldura. Quantos pares de símbolo e moldura existem?',
      o: [],
      hints: [
        'Escolha um símbolo só. Quantas molduras ele pode usar?',
        'Cada símbolo forma 3 pares, e há 3 símbolos.',
      ],
    },
    {
      i: 139,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Há 4 símbolos e 4 molduras. Cada símbolo pode usar qualquer moldura. Quantos pares de símbolo e moldura existem?',
      o: [],
      hints: [
        'Escolha um símbolo só. Quantas molduras ele pode usar?',
        'Cada símbolo forma 4 pares, e há 4 símbolos.',
      ],
    },
    {
      i: 140,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Há 5 símbolos e 5 molduras. Cada símbolo pode usar qualquer moldura. Quantos pares de símbolo e moldura existem?',
      o: [],
      hints: [
        'Escolha um símbolo só. Quantas molduras ele pode usar?',
        'Cada símbolo forma 5 pares, e há 5 símbolos.',
      ],
    },
    {
      i: 141,
      j: 0,
      t: 'contagem',
      kind: 'numeric',
      q: 'Há 6 símbolos e 6 molduras. Cada símbolo pode usar qualquer moldura. Quantos pares de símbolo e moldura existem?',
      o: [],
      hints: [
        'Escolha um símbolo só. Quantas molduras ele pode usar?',
        'Cada símbolo forma 6 pares, e há 6 símbolos.',
      ],
    },
    {
      i: 69,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'De 5 pessoas, quantas duplas diferentes podem ser escolhidas? A ordem na dupla não importa.',
      o: [],
      hints: [
        'A primeira pessoa forma dupla com as outras 4. E a segunda, sem repetir a dupla que já existe?',
        'Cada pessoa tem 4 parceiros. Em 5 × 4, cada dupla aparece duas vezes.',
      ],
    },
    {
      i: 70,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'De 6 pessoas, quantas duplas diferentes podem ser escolhidas? A ordem na dupla não importa.',
      o: [],
      hints: [
        'A primeira pessoa forma dupla com as outras 5. E a segunda, sem repetir a dupla que já existe?',
        'Cada pessoa tem 5 parceiros. Em 6 × 5, cada dupla aparece duas vezes.',
      ],
    },
    {
      i: 71,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'De 7 pessoas, quantas duplas diferentes podem ser escolhidas? A ordem na dupla não importa.',
      o: [],
      hints: [
        'A primeira pessoa forma dupla com as outras 6. E a segunda, sem repetir a dupla que já existe?',
        'Cada pessoa tem 6 parceiros. Em 7 × 6, cada dupla aparece duas vezes.',
      ],
    },
    {
      i: 72,
      j: 0,
      t: 'combinatoria',
      kind: 'numeric',
      q: 'De 8 pessoas, quantas duplas diferentes podem ser escolhidas? A ordem na dupla não importa.',
      o: [],
      hints: [
        'A primeira pessoa forma dupla com as outras 7. E a segunda, sem repetir a dupla que já existe?',
        'Cada pessoa tem 7 parceiros. Em 8 × 7, cada dupla aparece duas vezes.',
      ],
    },
    {
      i: 105,
      j: 0,
      t: 'repeticao-combinatoria',
      kind: 'numeric',
      q: 'Quantas palavras diferentes se formam com as letras A, A e B, usando todas?',
      o: [],
      hints: [
        'Escreva AAB no quadro. Agora mude o B de lugar.',
        'O B pode ficar no começo, no meio ou no fim. Trocar um A pelo outro muda alguma coisa?',
      ],
    },
    {
      i: 142,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Um caminho tem 2 passos para a direita e 2 para cima, sem voltar. Quantos passos ele tem ao todo?',
      o: [],
      hints: [
        'Trace um caminho no quadro. Cada seta é um passo.',
        'São 2 setas para a direita. Junte as 2 para cima.',
      ],
    },
    {
      i: 143,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Um caminho tem 3 passos para a direita e 2 para cima, sem voltar. Quantos passos ele tem ao todo?',
      o: [],
      hints: [
        'Trace um caminho no quadro. Cada seta é um passo.',
        'São 3 setas para a direita. Junte as 2 para cima.',
      ],
    },
    {
      i: 144,
      j: 0,
      t: 'caminhos',
      kind: 'numeric',
      q: 'Um caminho tem 4 passos para a direita e 2 para cima, sem voltar. Quantos passos ele tem ao todo?',
      o: [],
      hints: [
        'Trace um caminho no quadro. Cada seta é um passo.',
        'São 4 setas para a direita. Junte as 2 para cima.',
      ],
    },
    {
      i: 149,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'O ponto (3, 3) anda três unidades para a direita. Qual é o novo x dele?',
      o: [],
      hints: [
        'O ponto começa com x = 3. No quadro, avance 3 unidades para a direita.',
        'Andar para a direita só muda o x: 3 e mais 3.',
      ],
    },
    {
      i: 150,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'O ponto (4, 4) anda três unidades para a direita. Qual é o novo x dele?',
      o: [],
      hints: [
        'O ponto começa com x = 4. No quadro, avance 3 unidades para a direita.',
        'Andar para a direita só muda o x: 4 e mais 3.',
      ],
    },
    {
      i: 151,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'O ponto (5, 5) anda três unidades para a direita. Qual é o novo x dele?',
      o: [],
      hints: [
        'O ponto começa com x = 5. No quadro, avance 3 unidades para a direita.',
        'Andar para a direita só muda o x: 5 e mais 3.',
      ],
    },
    {
      i: 152,
      j: 0,
      t: 'coordenadas',
      kind: 'numeric',
      q: 'O ponto (6, 6) anda três unidades para a direita. Qual é o novo x dele?',
      o: [],
      hints: [
        'O ponto começa com x = 6. No quadro, avance 3 unidades para a direita.',
        'Andar para a direita só muda o x: 6 e mais 3.',
      ],
    },
    {
      i: 14,
      j: 0,
      t: '14',
      kind: 'lab',
      q: 'A está em (−2, 1) e B está em (2, 2). Qual é o x do ponto médio de AB?',
      o: [],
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
      label: 'O x do ponto médio',
      hints: [
        'Olhe o ponto amarelo no quadro. Sobre qual valor de x ele está?',
        'Some o x de A com o x de B e divida por 2.',
      ],
    },
    {
      i: 14,
      j: 0,
      t: '14',
      kind: 'lab',
      q: 'A está em (−3, 1) e B está em (3, 2). Qual é o x do ponto médio de AB?',
      o: [],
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
      label: 'O x do ponto médio',
      transfer: true,
      hints: [
        'Olhe o ponto amarelo no quadro. Sobre qual valor de x ele está?',
        'Some o x de A com o x de B e divida por 2.',
      ],
    },
    {
      i: 157,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Um grupo tem 6 pessoas. 2 usam só o aplicativo A, e todas as outras usam só o B. Quantas usam o B?',
      o: [],
      hints: [
        'No quadro, marque as 2 pessoas que usam A. Quantas ficam sem marca?',
        'Comece com as 6 pessoas e tire as 2 que usam A.',
      ],
    },
    {
      i: 158,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Um grupo tem 8 pessoas. 3 usam só o aplicativo A, e todas as outras usam só o B. Quantas usam o B?',
      o: [],
      hints: [
        'No quadro, marque as 3 pessoas que usam A. Quantas ficam sem marca?',
        'Comece com as 8 pessoas e tire as 3 que usam A.',
      ],
    },
    {
      i: 159,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Um grupo tem 10 pessoas. 6 usam só o aplicativo A, e todas as outras usam só o B. Quantas usam o B?',
      o: [],
      hints: [
        'No quadro, marque as 6 pessoas que usam A. Quantas ficam sem marca?',
        'Comece com as 10 pessoas e tire as 6 que usam A.',
      ],
    },
    {
      i: 160,
      j: 0,
      t: 'conjuntos',
      kind: 'numeric',
      q: 'Um grupo tem 12 pessoas. 5 usam só o aplicativo A, e todas as outras usam só o B. Quantas usam o B?',
      o: [],
      hints: [
        'No quadro, marque as 5 pessoas que usam A. Quantas ficam sem marca?',
        'Comece com as 12 pessoas e tire as 5 que usam A.',
      ],
    },
    {
      i: 25,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: '4 peças vão para 3 caixas. Em qualquer distribuição, sempre há uma caixa com pelo menos quantas peças?',
      o: [],
      hints: [
        'Ponha uma peça em cada uma das 3 caixas. Quantas peças sobram?',
        'Sobra uma peça, e todas as caixas já têm uma. Com quantas fica a caixa que receber essa peça?',
      ],
    },
    {
      i: 26,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: '5 peças vão para 4 caixas. Em qualquer distribuição, sempre há uma caixa com pelo menos quantas peças?',
      o: [],
      hints: [
        'Ponha uma peça em cada uma das 4 caixas. Quantas peças sobram?',
        'Sobra uma peça, e todas as caixas já têm uma. Com quantas fica a caixa que receber essa peça?',
      ],
    },
    {
      i: 27,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: '6 peças vão para 5 caixas. Em qualquer distribuição, sempre há uma caixa com pelo menos quantas peças?',
      o: [],
      hints: [
        'Ponha uma peça em cada uma das 5 caixas. Quantas peças sobram?',
        'Sobra uma peça, e todas as caixas já têm uma. Com quantas fica a caixa que receber essa peça?',
      ],
    },
    {
      i: 28,
      j: 0,
      t: 'gavetas',
      kind: 'numeric',
      q: '7 peças vão para 6 caixas. Em qualquer distribuição, sempre há uma caixa com pelo menos quantas peças?',
      o: [],
      hints: [
        'Ponha uma peça em cada uma das 6 caixas. Quantas peças sobram?',
        'Sobra uma peça, e todas as caixas já têm uma. Com quantas fica a caixa que receber essa peça?',
      ],
    },
    {
      i: 93,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'Numa votação, A teve 3 votos, B teve 3 e C teve 3. Cada pessoa votou uma vez. Quantas pessoas votaram?',
      o: [],
      hints: [
        'Cada pessoa votou uma vez, então cada voto é uma pessoa.',
        'Some os votos de A e de B: 3 + 3. Depois junte os de C.',
      ],
    },
    {
      i: 94,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'Numa votação, A teve 4 votos, B teve 4 e C teve 3. Cada pessoa votou uma vez. Quantas pessoas votaram?',
      o: [],
      hints: [
        'Cada pessoa votou uma vez, então cada voto é uma pessoa.',
        'Some os votos de A e de B: 4 + 4. Depois junte os de C.',
      ],
    },
    {
      i: 95,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'Numa votação, A teve 5 votos, B teve 5 e C teve 3. Cada pessoa votou uma vez. Quantas pessoas votaram?',
      o: [],
      hints: [
        'Cada pessoa votou uma vez, então cada voto é uma pessoa.',
        'Some os votos de A e de B: 5 + 5. Depois junte os de C.',
      ],
    },
    {
      i: 96,
      j: 0,
      t: 'dados',
      kind: 'numeric',
      q: 'Numa votação, A teve 6 votos, B teve 6 e C teve 3. Cada pessoa votou uma vez. Quantas pessoas votaram?',
      o: [],
      hints: [
        'Cada pessoa votou uma vez, então cada voto é uma pessoa.',
        'Some os votos de A e de B: 6 + 6. Depois junte os de C.',
      ],
    },
    {
      i: 73,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Uma urna tem 3 peças A e 3 peças B. Todas têm a mesma chance de sair. Qual é a chance de sair uma peça A? Responda com uma fração.',
      o: [],
      hints: [
        'Quantas peças há na urna, juntando A e B?',
        'São 6 peças ao todo, e 3 são A. Na fração, o total fica embaixo.',
      ],
    },
    {
      i: 74,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Uma urna tem 3 peças A e 5 peças B. Todas têm a mesma chance de sair. Qual é a chance de sair uma peça A? Responda com uma fração.',
      o: [],
      hints: [
        'Quantas peças há na urna, juntando A e B?',
        'São 8 peças ao todo, e 3 são A. Na fração, o total fica embaixo.',
      ],
    },
    {
      i: 75,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Uma urna tem 6 peças A e 2 peças B. Todas têm a mesma chance de sair. Qual é a chance de sair uma peça A? Responda com uma fração.',
      o: [],
      hints: [
        'Quantas peças há na urna, juntando A e B?',
        'São 8 peças ao todo, e 6 são A. Na fração, o total fica embaixo.',
      ],
    },
    {
      i: 76,
      j: 0,
      t: 'probabilidade',
      kind: 'numeric',
      q: 'Uma urna tem 4 peças A e 6 peças B. Todas têm a mesma chance de sair. Qual é a chance de sair uma peça A? Responda com uma fração.',
      o: [],
      hints: [
        'Quantas peças há na urna, juntando A e B?',
        'São 10 peças ao todo, e 4 são A. Na fração, o total fica embaixo.',
      ],
    },
    {
      i: 77,
      j: 0,
      t: 'condicional',
      kind: 'numeric',
      q: 'Um dado justo foi lançado e sabemos que saiu número par. Qual é a probabilidade de ter saído 6? Responda com uma fração.',
      o: [],
      errors: [
        { value: 0.3333, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.333, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.33, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
      ],
      hints: [
        'Se saiu um número par, quais faces ainda são possíveis?',
        'Podem ter saído 2, 4 ou 6. Quantas dessas três são a face 6?',
      ],
    },
    {
      i: 19,
      j: 0,
      t: '19',
      kind: 'lab',
      q: 'P é verdadeira e Q é falsa. A frase “P e Q” é verdadeira ou falsa?',
      o: ['Verdadeiro', 'Falso'],
      lab: { kind: 'truth', p: true, q: false, r: false },
      label: 'Sua conclusão',
      hints: [
        'A frase com “e” diz que as duas partes são verdadeiras. Aqui são?',
        'Basta uma parte falsa para a frase com “e” ser falsa. Alguma parte é falsa?',
      ],
    },
    {
      i: 19,
      j: 0,
      t: '19',
      kind: 'lab',
      q: 'P é falsa e Q é verdadeira. A frase “P ou Q” é verdadeira ou falsa?',
      o: ['Verdadeiro', 'Falso'],
      lab: { kind: 'truth', p: false, q: true, r: false },
      label: 'Sua conclusão',
      transfer: true,
      hints: [
        'A frase com “ou” pede pelo menos uma parte verdadeira. Aqui há alguma?',
        'A frase com “ou” só é falsa quando as duas partes são falsas. As duas são?',
      ],
    },
    {
      i: 92,
      j: 0,
      t: 'logica',
      kind: 'justification',
      rubric: ['Disse que o cartão é listrado?', 'Usei a regra dos cartões triangulares?'],
      q: 'Todos os cartões triangulares são listrados. Um cartão é triangular. O que dá para concluir?',
      o: [],
      e: 'Ele é listrado. A regra vale para todo cartão triangular, e este é triangular.',
      limit: 4000,
      hints: [
        'Toque em “Triângulo liso”. Esse cartão respeita a regra?',
        'A regra vale para todo cartão triangular. O que ela diz deste?',
      ],
    },
    {
      i: 91,
      j: 0,
      t: 'invariante',
      kind: 'justification',
      rubric: ['Disse que par continua par?', 'Expliquei que sai uma dupla, e a sobra não muda?'],
      q: 'Você tira duas peças de um monte. O total pode passar de par para ímpar? Explique.',
      o: [],
      e: 'Não. Um número é par quando forma duplas sem sobra. Tirar duas peças tira uma dupla inteira, e a sobra não muda.',
      limit: 4000,
      hints: [
        'Comece com 12 e tire duas. Depois comece com 13. O que acontece?',
        'As peças ficam em duplas. Quando sai uma dupla, a peça sozinha muda?',
      ],
    },
    {
      i: 101,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Uma máquina dobra o número que entra e depois soma 3. Se entra 5, que número sai?',
      o: [],
      hints: [
        'No quadro, ponha 5 na entrada. O que a máquina faz primeiro?',
        'O dobro de 5 é 10. Falta somar 3.',
      ],
    },
    {
      i: 102,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Uma máquina dobra o número que entra e depois soma 4. Se entra 3, que número sai?',
      o: [],
      hints: [
        'No quadro, ponha 3 na entrada. O que a máquina faz primeiro?',
        'O dobro de 3 é 6. Falta somar 4.',
      ],
    },
    {
      i: 103,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Uma máquina dobra o número que entra e depois soma 5. Se entra 4, que número sai?',
      o: [],
      hints: [
        'No quadro, ponha 4 na entrada. O que a máquina faz primeiro?',
        'O dobro de 4 é 8. Falta somar 5.',
      ],
    },
    {
      i: 104,
      j: 0,
      t: 'algoritmos',
      kind: 'numeric',
      q: 'Uma máquina dobra o número que entra e depois soma 6. Se entra 2, que número sai?',
      o: [],
      hints: [
        'No quadro, ponha 2 na entrada. O que a máquina faz primeiro?',
        'O dobro de 2 é 4. Falta somar 6.',
      ],
    },
    {
      i: 87,
      j: 0,
      t: 'funcional',
      kind: 'numeric',
      q: 'Se f(x) = 3x, quanto vale f(3)?',
      o: [],
      hints: [
        'f(3) pede para trocar x por 3. O que quer dizer 3x?',
        '3x é 3 vezes x. Quanto é 3 vezes 3?',
      ],
    },
    {
      i: 88,
      j: 0,
      t: 'funcional',
      kind: 'numeric',
      q: 'Se f(x) = 3x, quanto vale f(4)?',
      o: [],
      hints: [
        'f(4) pede para trocar x por 4. O que quer dizer 3x?',
        '3x é 3 vezes x. Quanto é 3 vezes 4?',
      ],
    },
    {
      i: 89,
      j: 0,
      t: 'funcional',
      kind: 'numeric',
      q: 'Se f(x) = 3x, quanto vale f(5)?',
      o: [],
      hints: [
        'f(5) pede para trocar x por 5. O que quer dizer 3x?',
        '3x é 3 vezes x. Quanto é 3 vezes 5?',
      ],
    },
    {
      i: 90,
      j: 0,
      t: 'funcional',
      kind: 'numeric',
      q: 'Se f(x) = 3x, quanto vale f(6)?',
      o: [],
      hints: [
        'f(6) pede para trocar x por 6. O que quer dizer 3x?',
        '3x é 3 vezes x. Quanto é 3 vezes 6?',
      ],
    },
    {
      i: 53,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'Se f(x) = 2x + 7, quanto vale f(4)?',
      o: [],
      hints: [
        'Troque x por 4. Qual conta vem primeiro: a de vezes ou a de mais?',
        '2 × 4 = 8. Agora some 7.',
      ],
    },
    {
      i: 54,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'Se f(x) = 2x + 1, quanto vale f(6)?',
      o: [],
      hints: [
        'Troque x por 6. Qual conta vem primeiro: a de vezes ou a de mais?',
        '2 × 6 = 12. Agora some 1.',
      ],
    },
    {
      i: 55,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'Se f(x) = 2x + 9, quanto vale f(2)?',
      o: [],
      hints: [
        'Troque x por 2. Qual conta vem primeiro: a de vezes ou a de mais?',
        '2 × 2 = 4. Agora some 9.',
      ],
    },
    {
      i: 56,
      j: 0,
      t: 'funcao',
      kind: 'numeric',
      q: 'Se f(x) = 2x + 5, quanto vale f(8)?',
      o: [],
      hints: [
        'Troque x por 8. Qual conta vem primeiro: a de vezes ou a de mais?',
        '2 × 8 = 16. Agora some 5.',
      ],
    },
    {
      i: 29,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Resolva 3x + 5 = 17. Quanto vale x?',
      o: [],
      hints: ['Tire 5 dos dois lados. Quanto vale 3x?', '3x = 12. Que número, vezes 3, dá 12?'],
    },
    {
      i: 30,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Resolva 4x + 3 = 31. Quanto vale x?',
      o: [],
      hints: ['Tire 3 dos dois lados. Quanto vale 4x?', '4x = 28. Que número, vezes 4, dá 28?'],
    },
    {
      i: 31,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Resolva 5x + 6 = 21. Quanto vale x?',
      o: [],
      hints: ['Tire 6 dos dois lados. Quanto vale 5x?', '5x = 15. Que número, vezes 5, dá 15?'],
    },
    {
      i: 32,
      j: 0,
      t: 'equacao',
      kind: 'numeric',
      q: 'Resolva 3x + 8 = 35. Quanto vale x?',
      o: [],
      hints: ['Tire 8 dos dois lados. Quanto vale 3x?', '3x = 27. Que número, vezes 3, dá 27?'],
    },
    {
      i: 97,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'x + y = 9 e x − y = 3. Quanto vale x?',
      o: [],
      hints: [
        'Escolha dois números que somam 9. A diferença entre eles dá 3?',
        'Some as duas linhas: o y some, e fica 2x = 9 + 3.',
      ],
    },
    {
      i: 98,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'x + y = 11 e x − y = 5. Quanto vale x?',
      o: [],
      hints: [
        'Escolha dois números que somam 11. A diferença entre eles dá 5?',
        'Some as duas linhas: o y some, e fica 2x = 11 + 5.',
      ],
    },
    {
      i: 99,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'x + y = 14 e x − y = 4. Quanto vale x?',
      o: [],
      hints: [
        'Escolha dois números que somam 14. A diferença entre eles dá 4?',
        'Some as duas linhas: o y some, e fica 2x = 14 + 4.',
      ],
    },
    {
      i: 100,
      j: 0,
      t: 'sistemas',
      kind: 'numeric',
      q: 'x + y = 17 e x − y = 7. Quanto vale x?',
      o: [],
      hints: [
        'Escolha dois números que somam 17. A diferença entre eles dá 7?',
        'Some as duas linhas: o y some, e fica 2x = 17 + 7.',
      ],
    },
    {
      i: 2,
      j: 2,
      t: '2',
      kind: 'numeric',
      q: 'Uma máquina faz y = 4x − 7. Que x entra para sair 45?',
      o: [],
      hints: [
        'A máquina multiplica por 4 e depois tira 7. Volte de trás para a frente: o que você desfaz primeiro?',
        '45 + 7 = 52, que é 4x. Que número, vezes 4, dá 52?',
      ],
    },
    {
      i: 0,
      j: 1,
      t: '0',
      kind: 'numeric',
      q: 'Resolva √(3x + 4) = 5. Quanto vale x?',
      o: [],
      hints: [
        'Qual número tem raiz quadrada igual a 5?',
        '3x + 4 = 25. Tire 4 dos dois lados e depois divida por 3.',
      ],
    },
    {
      i: 33,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'Quanto vale 2 elevado a 3?',
      o: [],
      hints: [
        'O 2 aparece 3 vezes na multiplicação. Quanto é 2 × 2?',
        '2 × 2 = 4. Continue dobrando até usar 3 fatores 2.',
      ],
    },
    {
      i: 34,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'Quanto vale 2 elevado a 4?',
      o: [],
      hints: [
        'O 2 aparece 4 vezes na multiplicação. Quanto é 2 × 2?',
        '2 × 2 = 4. Continue dobrando até usar 4 fatores 2.',
      ],
    },
    {
      i: 35,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'Quanto vale 2 elevado a 5?',
      o: [],
      hints: [
        'O 2 aparece 5 vezes na multiplicação. Quanto é 2 × 2?',
        '2 × 2 = 4. Continue dobrando até usar 5 fatores 2.',
      ],
    },
    {
      i: 36,
      j: 0,
      t: 'potencias',
      kind: 'numeric',
      q: 'Quanto vale 2 elevado a 6?',
      o: [],
      hints: [
        'O 2 aparece 6 vezes na multiplicação. Quanto é 2 × 2?',
        '2 × 2 = 4. Continue dobrando até usar 6 fatores 2.',
      ],
    },
    {
      i: 106,
      j: 0,
      t: 'radicais',
      kind: 'numeric',
      q: 'Qual é a raiz quadrada de 9, sem contar a negativa?',
      o: [],
      hints: [
        'Que número, vezes ele mesmo, dá 9?',
        'No quadro, aumente o lado até o quadrado ter 9 casas.',
      ],
    },
    {
      i: 107,
      j: 0,
      t: 'radicais',
      kind: 'numeric',
      q: 'Qual é a raiz quadrada de 16, sem contar a negativa?',
      o: [],
      hints: [
        'Que número, vezes ele mesmo, dá 16?',
        'No quadro, aumente o lado até o quadrado ter 16 casas.',
      ],
    },
    {
      i: 108,
      j: 0,
      t: 'radicais',
      kind: 'numeric',
      q: 'Qual é a raiz quadrada de 25, sem contar a negativa?',
      o: [],
      hints: [
        'Que número, vezes ele mesmo, dá 25?',
        'No quadro, aumente o lado até o quadrado ter 25 casas.',
      ],
    },
    {
      i: 109,
      j: 0,
      t: 'radicais',
      kind: 'numeric',
      q: 'Qual é a raiz quadrada de 36, sem contar a negativa?',
      o: [],
      hints: [
        'Que número, vezes ele mesmo, dá 36?',
        'No quadro, aumente o lado até o quadrado ter 36 casas.',
      ],
    },
    {
      i: 0,
      j: 2,
      t: '0',
      kind: 'numeric',
      q: 'Se 3^(x + 1) = 81, quanto vale x?',
      o: [],
      hints: [
        'Escreva 81 como multiplicação de fatores 3. Quantos fatores são?',
        '81 = 3 × 3 × 3 × 3, com 4 fatores. Então x + 1 = 4.',
      ],
    },
    {
      i: 2,
      j: 0,
      t: '2',
      kind: 'numeric',
      q: 'Em g(x) = 5/(2x + 6), qual é o único valor de x que não pode entrar?',
      o: [],
      hints: [
        'Não dá para dividir por zero. Que x faz a parte de baixo, 2x + 6, dar zero?',
        '2x + 6 = 0, então 2x = −6. Agora divida por 2.',
      ],
    },
    {
      i: 2,
      j: 1,
      t: '2',
      kind: 'numeric',
      q: 'Qual é o menor valor que f(x) = (x + 4)² + 6 pode ter?',
      o: [],
      hints: [
        'Um número ao quadrado nunca fica negativo. Qual é o menor valor que (x + 4)² pode ter?',
        'O menor valor de (x + 4)² é zero, quando x = −4. Quanto sobra na conta inteira?',
      ],
    },
    {
      i: 57,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'P(x) = x² − 3x + 5. Quanto vale P(1)?',
      o: [],
      hints: ['Troque todo x por 1. Quanto é 1²?', '1² = 1 e 3 × 1 = 3. Faça 1 − 3 + 5.'],
    },
    {
      i: 58,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'P(x) = x² − 3x + 5. Quanto vale P(−2)?',
      o: [],
      hints: [
        'Troque todo x por −2. Quanto é (−2)²?',
        '(−2)² = 4 e −3 × (−2) = 6. Faça 4 + 6 + 5.',
      ],
    },
    {
      i: 59,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'P(x) = x² − 5x + 2. Quanto vale P(4)?',
      o: [],
      hints: ['Troque todo x por 4. Quanto é 4²?', '4² = 16 e 5 × 4 = 20. Faça 16 − 20 + 2.'],
    },
    {
      i: 60,
      j: 0,
      t: 'polinomio',
      kind: 'numeric',
      q: 'P(x) = x² − 6x + 1. Quanto vale P(−1)?',
      o: [],
      hints: [
        'Troque todo x por −1. Quanto é (−1)²?',
        '(−1)² = 1 e −6 × (−1) = 6. Faça 1 + 6 + 1.',
      ],
    },
    {
      i: 16,
      j: 0,
      t: '16',
      kind: 'lab',
      q: 'Qual é o grau do polinômio x² − 5x + 6?',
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
      label: 'O grau do polinômio',
      hints: [
        'Procure o x com o maior expoente. O número que o multiplica não pode ser zero.',
        'x² tem expoente 2, x tem expoente 1, e um número sozinho tem grau 0. Se tudo for zero, escreva “indefinido”.',
      ],
    },
    {
      i: 16,
      j: 0,
      t: '16',
      kind: 'lab',
      q: 'Qual é o grau do polinômio x² − 7x + 12?',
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
      label: 'O grau do polinômio',
      transfer: true,
      hints: [
        'Procure o x com o maior expoente. O número que o multiplica não pode ser zero.',
        'x² tem expoente 2, x tem expoente 1, e um número sozinho tem grau 0. Se tudo for zero, escreva “indefinido”.',
      ],
    },
    {
      i: 15,
      j: 0,
      t: '15',
      kind: 'lab',
      q: 'Quais valores de x fazem (x − 2)(x − 3) dar zero? Se forem dois, separe com ponto e vírgula.',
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
      label: 'Os valores de x',
      hints: [
        'Uma multiplicação dá zero quando um dos fatores é zero. Que x zera o primeiro fator?',
        'Ache o x que zera cada fator. Se for o mesmo, escreva só uma vez.',
      ],
    },
    {
      i: 15,
      j: 0,
      t: '15',
      kind: 'lab',
      q: 'Quais valores de x fazem (x − 3)(x − 4) dar zero? Se forem dois, separe com ponto e vírgula.',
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
      label: 'Os valores de x',
      transfer: true,
      hints: [
        'Uma multiplicação dá zero quando um dos fatores é zero. Que x zera o primeiro fator?',
        'Ache o x que zera cada fator. Se for o mesmo, escreva só uma vez.',
      ],
    },
    {
      i: 0,
      j: 0,
      t: '0',
      kind: 'numeric',
      q: 'Quais números resolvem x² − 13x + 36 = 0? Escreva o maior.',
      o: [],
      hints: [
        'Procure dois números que somam 13 e multiplicados dão 36.',
        '4 e 9 somam 13, e 4 × 9 = 36. Qual deles é o maior?',
      ],
    },
    {
      i: 130,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Para cada 2 peças claras há 3 escuras. Com 8 claras, quantas escuras são precisas?',
      o: [],
      hints: [
        'De 2 para 8 claras, o lote se repetiu quantas vezes?',
        'São 4 lotes, e cada um tem 3 escuras.',
      ],
    },
    {
      i: 131,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Para cada 3 peças claras há 5 escuras. Com 12 claras, quantas escuras são precisas?',
      o: [],
      hints: [
        'De 3 para 12 claras, o lote se repetiu quantas vezes?',
        'São 4 lotes, e cada um tem 5 escuras.',
      ],
    },
    {
      i: 132,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Para cada 4 peças claras há 3 escuras. Com 12 claras, quantas escuras são precisas?',
      o: [],
      hints: [
        'De 4 para 12 claras, o lote se repetiu quantas vezes?',
        'São 3 lotes, e cada um tem 3 escuras.',
      ],
    },
    {
      i: 133,
      j: 0,
      t: 'proporcao',
      kind: 'numeric',
      q: 'Para cada 5 peças claras há 2 escuras. Com 20 claras, quantas escuras são precisas?',
      o: [],
      hints: [
        'De 5 para 20 claras, o lote se repetiu quantas vezes?',
        'São 4 lotes, e cada um tem 2 escuras.',
      ],
    },
    {
      i: 49,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Uma figura tem um lado de 3 cm e foi ampliada 3 vezes. Quanto mede esse lado agora, em cm?',
      o: [],
      hints: [
        'Ampliar 3 vezes é multiplicar cada comprimento por 3.',
        'O lado media 3 cm. Quanto dá 3 vezes 3?',
      ],
    },
    {
      i: 50,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Uma figura tem um lado de 4 cm e foi ampliada 3 vezes. Quanto mede esse lado agora, em cm?',
      o: [],
      hints: [
        'Ampliar 3 vezes é multiplicar cada comprimento por 3.',
        'O lado media 4 cm. Quanto dá 3 vezes 4?',
      ],
    },
    {
      i: 51,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Uma figura tem um lado de 5 cm e foi ampliada 3 vezes. Quanto mede esse lado agora, em cm?',
      o: [],
      hints: [
        'Ampliar 3 vezes é multiplicar cada comprimento por 3.',
        'O lado media 5 cm. Quanto dá 3 vezes 5?',
      ],
    },
    {
      i: 52,
      j: 0,
      t: 'semelhanca',
      kind: 'numeric',
      q: 'Uma figura tem um lado de 6 cm e foi ampliada 3 vezes. Quanto mede esse lado agora, em cm?',
      o: [],
      hints: [
        'Ampliar 3 vezes é multiplicar cada comprimento por 3.',
        'O lado media 6 cm. Quanto dá 3 vezes 6?',
      ],
    },
    {
      i: 13,
      j: 0,
      t: '13',
      kind: 'lab',
      q: 'O lado A mede 3 e a escala é 2. Quanto mede A no segundo retângulo?',
      o: [],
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
      label: 'O lado A do segundo retângulo',
      hints: [
        'Olhe a marca A nos dois retângulos. Por quanto ela foi multiplicada?',
        'Multiplique a medida de A pela escala. Dá para conferir com o lado B.',
      ],
    },
    {
      i: 13,
      j: 0,
      t: '13',
      kind: 'lab',
      q: 'O lado A mede 3 e a escala é 3. Quanto mede A no segundo retângulo?',
      o: [],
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
      label: 'O lado A do segundo retângulo',
      transfer: true,
      hints: [
        'Olhe a marca A nos dois retângulos. Por quanto ela foi multiplicada?',
        'Multiplique a medida de A pela escala. Dá para conferir com o lado B.',
      ],
    },
    {
      i: 18,
      j: 0,
      t: '18',
      kind: 'lab',
      q: 'A reta passa por A (0, 0) e B (1, 2). Qual é a inclinação dela?',
      o: [],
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
      label: 'A inclinação',
      hints: [
        'A inclinação é quanto o y muda quando o x aumenta 1. De A para B, o x aumenta 1.',
        'Tire o y de A do y de B. Se a reta desce, o resultado é negativo.',
      ],
    },
    {
      i: 18,
      j: 0,
      t: '18',
      kind: 'lab',
      q: 'A reta passa por A (0, 0) e B (1, 3). Qual é a inclinação dela?',
      o: [],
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
      label: 'A inclinação',
      transfer: true,
      hints: [
        'A inclinação é quanto o y muda quando o x aumenta 1. De A para B, o x aumenta 1.',
        'Tire o y de A do y de B. Se a reta desce, o resultado é negativo.',
      ],
    },
    {
      i: 126,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: 'Uma sequência começa em 3 e aumenta sempre de 3 em 3. Qual é o quarto termo?',
      o: [],
      hints: [
        'O 1º termo é 3. O 2º é 3 + 3. Continue até o 4º.',
        'Do 1º ao 4º termo são três saltos de 3.',
      ],
    },
    {
      i: 127,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: 'Uma sequência começa em 4 e aumenta sempre de 3 em 3. Qual é o quarto termo?',
      o: [],
      hints: [
        'O 1º termo é 4. O 2º é 4 + 3. Continue até o 4º.',
        'Do 1º ao 4º termo são três saltos de 3.',
      ],
    },
    {
      i: 128,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: 'Uma sequência começa em 5 e aumenta sempre de 3 em 3. Qual é o quarto termo?',
      o: [],
      hints: [
        'O 1º termo é 5. O 2º é 5 + 3. Continue até o 4º.',
        'Do 1º ao 4º termo são três saltos de 3.',
      ],
    },
    {
      i: 129,
      j: 0,
      t: 'ciclo',
      kind: 'numeric',
      q: 'Uma sequência começa em 6 e aumenta sempre de 3 em 3. Qual é o quarto termo?',
      o: [],
      hints: [
        'O 1º termo é 6. O 2º é 6 + 3. Continue até o 4º.',
        'Do 1º ao 4º termo são três saltos de 3.',
      ],
    },
    {
      i: 61,
      j: 0,
      t: 'recorrencia',
      kind: 'numeric',
      q: 'Uma PA começa em 3 e tem razão 3. Qual é o décimo termo?',
      o: [],
      hints: [
        'PA é a progressão aritmética: a cada termo, soma-se sempre o mesmo número, a razão. Do 1º ao 10º termo, quantos saltos há?',
        'São 9 saltos de 3, a partir de 3. Quanto é 9 × 3?',
      ],
    },
    {
      i: 62,
      j: 0,
      t: 'recorrencia',
      kind: 'numeric',
      q: 'Uma PA começa em 4 e tem razão 3. Qual é o décimo termo?',
      o: [],
      hints: [
        'PA é a progressão aritmética: a cada termo, soma-se sempre o mesmo número, a razão. Do 1º ao 10º termo, quantos saltos há?',
        'São 9 saltos de 3, a partir de 4. Quanto é 9 × 3?',
      ],
    },
    {
      i: 63,
      j: 0,
      t: 'recorrencia',
      kind: 'numeric',
      q: 'Uma PA começa em 5 e tem razão 3. Qual é o décimo termo?',
      o: [],
      hints: [
        'PA é a progressão aritmética: a cada termo, soma-se sempre o mesmo número, a razão. Do 1º ao 10º termo, quantos saltos há?',
        'São 9 saltos de 3, a partir de 5. Quanto é 9 × 3?',
      ],
    },
    {
      i: 64,
      j: 0,
      t: 'recorrencia',
      kind: 'numeric',
      q: 'Uma PA começa em 6 e tem razão 3. Qual é o décimo termo?',
      o: [],
      hints: [
        'PA é a progressão aritmética: a cada termo, soma-se sempre o mesmo número, a razão. Do 1º ao 10º termo, quantos saltos há?',
        'São 9 saltos de 3, a partir de 6. Quanto é 9 × 3?',
      ],
    },
    {
      i: 7,
      j: 0,
      t: '7',
      kind: 'numeric',
      q: 'Na PA 7, 11, 15, 19, …, qual é o 20º termo?',
      o: [],
      hints: [
        'Cada termo é o anterior mais 4. Do 1º ao 20º termo, quantos saltos há?',
        'São 19 saltos de 4, a partir do 7. Quanto é 19 × 4?',
      ],
    },
    {
      i: 7,
      j: 1,
      t: '7',
      kind: 'choice',
      q: 'Uma PA tem a₃ = 10 e a₇ = 22. Qual é a razão dela?',
      o: ['3', '4', '12'],
      hints: [
        'De a₃ até a₇, quantos saltos há?',
        'São 4 saltos, que somam 22 − 10 = 12. Quanto vale cada salto?',
      ],
    },
    {
      i: 7,
      j: 2,
      t: '7',
      kind: 'numeric',
      q: 'Na PA 100, 94, 88, …, em que posição está o 40?',
      o: [],
      hints: [
        'De um termo para o outro, a PA perde 6. Quantos saltos de 6 vão de 100 até 40?',
        'São 60 ÷ 6 = 10 saltos. O 100 está na posição 1: onde você chega?',
      ],
    },
    {
      i: 7,
      j: 3,
      t: '7',
      kind: 'choice',
      q: 'x, 2x + 1 e 4x − 3 estão em PA. Quanto vale x?',
      o: ['2', '4', '5'],
      hints: [
        'Numa PA, os dois aumentos são iguais. Teste cada alternativa nos três termos.',
        'O primeiro aumento é x + 1, e o segundo é 2x − 4. Para que x eles são iguais?',
      ],
    },
    {
      i: 7,
      j: 4,
      t: '7',
      kind: 'numeric',
      q: 'Quantos múltiplos de 7 existem entre 100 e 500?',
      o: [],
      hints: [
        'Qual é o primeiro múltiplo de 7 depois de 100? E o último antes de 500?',
        'Vão de 105 até 497. De 105 a 497 são 392 ÷ 7 = 56 saltos. Quantos números isso dá?',
      ],
    },
    {
      i: 7,
      j: 5,
      t: '7',
      kind: 'choice',
      q: 'Uma PA tem 3 termos, e a soma deles é 45. Quanto vale o termo do meio?',
      o: ['45', '22,5', '15'],
      hints: [
        'Numa PA, o que falta ao primeiro termo sobra no último. Os três valem, juntos, 3 vezes o do meio.',
        'Três vezes o termo do meio dá 45.',
      ],
    },
    {
      i: 7,
      j: 6,
      t: '7',
      kind: 'numeric',
      q: 'Os degraus de uma escada têm alturas em PA. O 1º fica a 18 cm do chão, e o 10º, a 180 cm. A que altura fica o 4º, em cm?',
      o: [],
      hints: [
        'Do 1º ao 10º degrau são 9 intervalos iguais. Quanto mede cada um?',
        'Cada intervalo mede (180 − 18) ÷ 9 = 18 cm. Do 1º ao 4º degrau são 3 intervalos.',
      ],
    },
    {
      i: 7,
      j: 7,
      t: '7',
      kind: 'choice',
      q: 'Uma PA começa em 2 e tem razão 5. Qual é o primeiro termo maior que 100?',
      o: ['100', '102', '107'],
      hints: [
        'Os termos são 2, 7, 12, 17, … Em que algarismos eles terminam?',
        'O 97 é termo da PA. Qual é o próximo?',
      ],
    },
    {
      i: 8,
      j: 0,
      t: '8',
      kind: 'numeric',
      q: 'Uma escada tem 10 degraus. O 1º leva 4 peças, o 2º leva 7, o 3º leva 10, e assim por diante. Quantas peças ela leva ao todo?',
      o: [],
      hints: [
        'Quantas peças tem o 10º degrau? São 9 aumentos de 3 a partir de 4.',
        'O 10º degrau tem 31. O primeiro com o último dá 35, e o segundo com o penúltimo também. São 5 pares.',
      ],
    },
    {
      i: 8,
      j: 1,
      t: '8',
      kind: 'numeric',
      q: 'Um cultivo começa com 5 unidades e triplica a cada etapa. Quantas unidades há depois de 4 etapas?',
      o: [],
      hints: [
        'Depois da 1ª etapa há 5 × 3 = 15. E depois da 2ª?',
        '15, 45, 135… Triplique mais uma vez.',
      ],
    },
    {
      i: 8,
      j: 2,
      t: '8',
      kind: 'numeric',
      q: 'A sequência começa em a₁ = 2. Cada termo é o triplo do anterior menos 1. Quanto vale a₄?',
      o: [],
      hints: [
        'Para achar o próximo, multiplique por 3 e tire 1. Começando em 2, quanto vale a₂?',
        'a₂ = 5 e a₃ = 3 × 5 − 1 = 14. Falta um passo.',
      ],
    },
    {
      i: 9,
      j: 0,
      t: '9',
      kind: 'numeric',
      q: 'Um atleta corre 2 km no 1º dia e aumenta 0,5 km a cada dia, durante 9 dias. Quantos km corre ao todo?',
      o: [],
      hints: [
        'Quanto a pessoa corre no 9º dia? São 8 aumentos de 0,5 km a partir de 2.',
        'No 9º dia são 6 km. O primeiro com o último dá 8, e o do meio corre 4 km. Quanto dá 9 dias de 4 km em média?',
      ],
    },
    {
      i: 9,
      j: 1,
      t: '9',
      kind: 'numeric',
      q: 'Uma sequência começa em 96, e cada termo é metade do anterior. Qual é o quinto termo?',
      o: [],
      hints: [
        'O 1º termo é 96, e o 2º é metade dele. Continue até o 5º.',
        '96, 48, 24… Faltam dois termos.',
      ],
    },
    {
      i: 9,
      j: 2,
      t: '9',
      kind: 'numeric',
      q: 'b₁ = 1, b₂ = 4, e cada termo seguinte é a soma dos dois anteriores. Quanto vale b₆?',
      o: [],
      hints: ['b₃ é 1 + 4 = 5. E b₄, que soma b₂ e b₃?', '1, 4, 5, 9, 14… Some os dois últimos.'],
    },
    {
      i: 65,
      j: 0,
      t: 'inducao',
      kind: 'numeric',
      q: 'Somando os primeiros números ímpares, forma-se um quadrado: 1 + 3 = 2² e 1 + 3 + 5 = 3². Quanto dá a soma dos 5 primeiros?',
      o: [],
      hints: [
        'No quadro, cada número ímpar entra como uma borda em L. Quantas casas tem o quadrado com 3 bordas?',
        'Com 5 números ímpares, o quadrado tem lado 5. Quantas casas ele tem?',
      ],
    },
    {
      i: 66,
      j: 0,
      t: 'inducao',
      kind: 'numeric',
      q: 'Somando os primeiros números ímpares, forma-se um quadrado: 1 + 3 = 2² e 1 + 3 + 5 = 3². Quanto dá a soma dos 6 primeiros?',
      o: [],
      hints: [
        'No quadro, cada número ímpar entra como uma borda em L. Quantas casas tem o quadrado com 3 bordas?',
        'Com 6 números ímpares, o quadrado tem lado 6. Quantas casas ele tem?',
      ],
    },
    {
      i: 67,
      j: 0,
      t: 'inducao',
      kind: 'numeric',
      q: 'Somando os primeiros números ímpares, forma-se um quadrado: 1 + 3 = 2² e 1 + 3 + 5 = 3². Quanto dá a soma dos 7 primeiros?',
      o: [],
      hints: [
        'No quadro, cada número ímpar entra como uma borda em L. Quantas casas tem o quadrado com 3 bordas?',
        'Com 7 números ímpares, o quadrado tem lado 7. Quantas casas ele tem?',
      ],
    },
    {
      i: 68,
      j: 0,
      t: 'inducao',
      kind: 'numeric',
      q: 'Somando os primeiros números ímpares, forma-se um quadrado: 1 + 3 = 2² e 1 + 3 + 5 = 3². Quanto dá a soma dos 8 primeiros?',
      o: [],
      hints: [
        'No quadro, cada número ímpar entra como uma borda em L. Quantas casas tem o quadrado com 3 bordas?',
        'Com 8 números ímpares, o quadrado tem lado 8. Quantas casas ele tem?',
      ],
    },
    {
      i: 6,
      j: 0,
      t: '6',
      kind: 'numeric',
      q: 'Você quer provar por indução uma regra que vale para todo inteiro n ≥ 4. Qual é o primeiro caso a conferir?',
      o: [],
      hints: [
        'Quais números cumprem n ≥ 4? Escreva o menor deles.',
        'O sinal ≥ quer dizer “maior ou igual”. O próprio 4 entra?',
      ],
    },
    {
      i: 6,
      j: 1,
      t: '6',
      kind: 'choice',
      q: 'A soma 1 + 3 + … + (2k − 1) vale k². Para chegar ao caso k + 1, qual número entra na soma?',
      o: ['2k + 1', '2k − 1', 'k + 1'],
      hints: [
        'Teste com k = 3: a soma é 1 + 3 + 5. Qual é o próximo ímpar?',
        'Com k = 3, o próximo ímpar é 7. Qual das alternativas dá 7 quando k = 3?',
      ],
    },
    {
      i: 6,
      j: 2,
      t: '6',
      kind: 'numeric',
      q: 'Uma torre começa com 3 blocos e ganha 2 em cada etapa. Quantos blocos tem depois de 7 etapas?',
      o: [],
      hints: [
        'Quantos blocos entram nas 7 etapas, de 2 em 2?',
        'Entram 14 blocos. Junte os 3 que já estavam na torre.',
      ],
    },
    {
      i: 37,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um triângulo tem ângulos de 33° e 57°. Quanto mede o terceiro, em graus?',
      o: [],
      hints: [
        'Os três ângulos somam 180°. Quanto já dão 33° e 57°?',
        '33° + 57° = 90°. Quanto falta para 180°?',
      ],
    },
    {
      i: 38,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um triângulo tem ângulos de 41° e 64°. Quanto mede o terceiro, em graus?',
      o: [],
      hints: [
        'Os três ângulos somam 180°. Quanto já dão 41° e 64°?',
        '41° + 64° = 105°. Quanto falta para 180°?',
      ],
    },
    {
      i: 39,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um triângulo tem ângulos de 52° e 28°. Quanto mede o terceiro, em graus?',
      o: [],
      hints: [
        'Os três ângulos somam 180°. Quanto já dão 52° e 28°?',
        '52° + 28° = 80°. Quanto falta para 180°?',
      ],
    },
    {
      i: 40,
      j: 0,
      t: 'angulos',
      kind: 'numeric',
      q: 'Um triângulo tem ângulos de 35° e 85°. Quanto mede o terceiro, em graus?',
      o: [],
      hints: [
        'Os três ângulos somam 180°. Quanto já dão 35° e 85°?',
        '35° + 85° = 120°. Quanto falta para 180°?',
      ],
    },
    {
      i: 3,
      j: 0,
      t: '3',
      kind: 'numeric',
      q: 'Um triângulo tem ângulos de 47° e 68°. Quanto mede o terceiro, em graus?',
      o: [],
      hints: [
        'Os três ângulos somam 180°. Quanto já dão 47° e 68°?',
        '47° + 68° = 115°. Quanto falta para 180°?',
      ],
    },
    {
      i: 3,
      j: 2,
      t: '3',
      kind: 'numeric',
      q: 'Num triângulo isósceles, o ângulo entre os lados iguais mede 40°. Quanto mede cada ângulo da base, em graus?',
      o: [],
      hints: [
        'Tire os 40° do vértice de 180°. Quanto sobra para os dois ângulos da base?',
        'Sobram 140° para dois ângulos iguais.',
      ],
    },
    {
      i: 3,
      j: 3,
      t: '3',
      kind: 'choice',
      q: 'O ângulo externo de um triângulo mede 110°. Um dos dois ângulos de dentro que não encostam nele mede 45°. Quanto mede o outro?',
      o: ['65°', '35°', '70°'],
      hints: [
        'O ângulo externo é igual à soma dos dois ângulos de dentro que não encostam nele.',
        'Um deles mede 45°. Quanto falta para 110°?',
      ],
    },
    {
      i: 3,
      j: 5,
      t: '3',
      kind: 'choice',
      q: 'Duas retas paralelas são cortadas por uma terceira. Um dos oito ângulos mede 70°. Quanto medem os outros sete?',
      o: ['70°, 110° e 90°', 'Todos 70°', '70° ou 110°'],
      hints: [
        'O ângulo de 70° e o vizinho formam uma reta, que tem 180°. Quanto mede o vizinho?',
        'Na outra paralela, os ângulos se repetem nas mesmas posições. Aparece alguma medida nova?',
      ],
    },
    {
      i: 3,
      j: 6,
      t: '3',
      kind: 'numeric',
      q: 'Os ângulos de um triângulo estão na razão 2 : 3 : 4. Quanto mede o maior, em graus?',
      o: [],
      hints: [
        'Quantas partes há ao todo, somando 2, 3 e 4?',
        'São 9 partes em 180°, e cada uma vale 20°. O maior ângulo tem 4 partes.',
      ],
    },
    {
      i: 4,
      j: 0,
      t: '4',
      kind: 'numeric',
      q: 'Os ângulos de um triângulo medem 2x, 3x e 4x graus. Quanto vale x?',
      o: [],
      hints: ['Junte 2x, 3x e 4x. Quantos x há na soma?', 'São 9x, e os três ângulos somam 180°.'],
    },
    {
      i: 20,
      j: 0,
      t: '20',
      kind: 'lab',
      q: 'O ângulo azul mede 30°. Quanto mede o vermelho, ao lado dele na mesma reta?',
      o: [],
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
      label: 'O ângulo vermelho, em graus',
      hints: [
        'Juntos, o azul e o vermelho formam uma reta. Quantos graus tem meia volta?',
        'Meia volta tem 180°. Tire a medida do azul.',
      ],
    },
    {
      i: 20,
      j: 0,
      t: '20',
      kind: 'lab',
      q: 'O ângulo azul mede 45°. Quanto mede o vermelho, ao lado dele na mesma reta?',
      o: [],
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
      label: 'O ângulo vermelho, em graus',
      transfer: true,
      hints: [
        'Juntos, o azul e o vermelho formam uma reta. Quantos graus tem meia volta?',
        'Meia volta tem 180°. Tire a medida do azul.',
      ],
    },
    {
      i: 145,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um retângulo tem 3 linhas e 5 colunas de quadradinhos. Quantos quadradinhos ele tem ao todo?',
      o: [],
      hints: [
        'No quadro, marque uma linha. Quantos quadradinhos ela tem?',
        'Cada linha tem 5 quadradinhos, e são 3 linhas.',
      ],
    },
    {
      i: 146,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um retângulo tem 4 linhas e 6 colunas de quadradinhos. Quantos quadradinhos ele tem ao todo?',
      o: [],
      hints: [
        'No quadro, marque uma linha. Quantos quadradinhos ela tem?',
        'Cada linha tem 6 quadradinhos, e são 4 linhas.',
      ],
    },
    {
      i: 147,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um retângulo tem 5 linhas e 7 colunas de quadradinhos. Quantos quadradinhos ele tem ao todo?',
      o: [],
      hints: [
        'No quadro, marque uma linha. Quantos quadradinhos ela tem?',
        'Cada linha tem 7 quadradinhos, e são 5 linhas.',
      ],
    },
    {
      i: 148,
      j: 0,
      t: 'area',
      kind: 'numeric',
      q: 'Um retângulo tem 6 linhas e 8 colunas de quadradinhos. Quantos quadradinhos ele tem ao todo?',
      o: [],
      hints: [
        'No quadro, marque uma linha. Quantos quadradinhos ela tem?',
        'Cada linha tem 8 quadradinhos, e são 6 linhas.',
      ],
    },
    {
      i: 3,
      j: 1,
      t: '3',
      kind: 'choice',
      q: 'Quanto somam os ângulos de dentro de um hexágono, que tem 6 lados?',
      o: ['720°', '1.080°', '540°'],
      hints: [
        'No quadro, ajuste para 6 lados. Em quantos triângulos ele se divide?',
        'São 4 triângulos, e os ângulos de cada um somam 180°.',
      ],
    },
    {
      i: 3,
      j: 4,
      t: '3',
      kind: 'numeric',
      q: 'Cada ângulo de dentro de um polígono regular mede 150°. Quantos lados ele tem?',
      o: [],
      hints: [
        'O ângulo de dentro e o de fora somam 180°. Quanto mede o de fora?',
        'O de fora mede 30°. Quantas vezes ele cabe em 360°?',
      ],
    },
    {
      i: 3,
      j: 7,
      t: '3',
      kind: 'choice',
      q: 'Num quadrilátero, três ângulos medem 80°, 95° e 100°. Quanto mede o quarto?',
      o: ['275°', '85°', '95°'],
      hints: [
        'Um quadrilátero se divide em dois triângulos. Quanto somam os quatro ângulos?',
        'Os quatro somam 360°, e os três dados somam 275°.',
      ],
    },
    {
      i: 5,
      j: 0,
      t: '5',
      kind: 'numeric',
      q: 'Cada ângulo de fora de um polígono regular mede 24°. Quantos lados ele tem?',
      o: [],
      hints: [
        'Os ângulos de fora, juntos, completam uma volta de 360°. Quantos de 24° cabem nela?',
        '10 ângulos de 24° dão 240°. Quantos faltam para 360°?',
      ],
    },
    {
      i: 12,
      j: 0,
      t: '12',
      kind: 'lab',
      q: 'Cada quadrado tem 1 cm de lado. Qual é a área da figura toda, em cm²?',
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
      label: 'A área, em cm²',
      hints: [
        'Quantos quadrados a figura tem? E qual é a área de um só?',
        'A área de um quadrado é lado × lado. Multiplique pela quantidade de quadrados.',
      ],
    },
    {
      i: 12,
      j: 0,
      t: '12',
      kind: 'lab',
      q: 'Cada quadrado tem 2 cm de lado. Qual é a área da figura toda, em cm²?',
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
      label: 'A área, em cm²',
      transfer: true,
      hints: [
        'Quantos quadrados a figura tem? E qual é a área de um só?',
        'A área de um quadrado é lado × lado. Multiplique pela quantidade de quadrados.',
      ],
    },
    {
      i: 4,
      j: 1,
      t: '4',
      kind: 'numeric',
      q: 'Um triângulo tem base de 17 cm e área de 102 cm². Quanto mede a altura, em cm?',
      o: [],
      hints: [
        'O triângulo é metade de um retângulo de mesma base e altura. Qual é a área desse retângulo?',
        'O retângulo tem 204 cm², e a base mede 17 cm.',
      ],
    },
    {
      i: 5,
      j: 1,
      t: '5',
      kind: 'numeric',
      q: 'Um trapézio tem bases de 9 cm e 15 cm e altura de 7 cm. Qual é a área dele, em cm²?',
      o: [],
      hints: [
        'Dois trapézios iguais, um deles girado, formam um paralelogramo. Quanto mede a base dele?',
        'A base é 9 + 15 = 24 cm, e a altura é 7 cm. O trapézio é metade disso.',
      ],
    },
    {
      i: 45,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'A área de um círculo de raio 3 é k × π. Quanto vale k?',
      o: [],
      hints: [
        'A área do círculo é π vezes o raio ao quadrado. Qual parte dessa conta é o k?',
        'k é o raio vezes ele mesmo: 3 × 3.',
      ],
    },
    {
      i: 46,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'A área de um círculo de raio 4 é k × π. Quanto vale k?',
      o: [],
      hints: [
        'A área do círculo é π vezes o raio ao quadrado. Qual parte dessa conta é o k?',
        'k é o raio vezes ele mesmo: 4 × 4.',
      ],
    },
    {
      i: 47,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'A área de um círculo de raio 5 é k × π. Quanto vale k?',
      o: [],
      hints: [
        'A área do círculo é π vezes o raio ao quadrado. Qual parte dessa conta é o k?',
        'k é o raio vezes ele mesmo: 5 × 5.',
      ],
    },
    {
      i: 48,
      j: 0,
      t: 'circulo',
      kind: 'numeric',
      q: 'A área de um círculo de raio 6 é k × π. Quanto vale k?',
      o: [],
      hints: [
        'A área do círculo é π vezes o raio ao quadrado. Qual parte dessa conta é o k?',
        'k é o raio vezes ele mesmo: 6 × 6.',
      ],
    },
    {
      i: 4,
      j: 2,
      t: '4',
      kind: 'numeric',
      q: 'Um setor de 120° fica num círculo de raio 6 cm. A área do setor é k × π cm². Quanto vale k?',
      o: [],
      hints: [
        '120° é que parte de uma volta de 360°?',
        '120° é um terço da volta. O círculo inteiro tem área 36π.',
      ],
    },
    {
      i: 5,
      j: 2,
      t: '5',
      kind: 'numeric',
      q: 'Uma coroa circular tem raio de fora 8 cm e raio de dentro 3 cm. A área dela é k × π cm². Quanto vale k?',
      o: [],
      hints: [
        'A coroa é o círculo grande sem o círculo de dentro. Qual é a área de cada um?',
        'O grande tem 64π, e o de dentro tem 9π.',
      ],
    },
    {
      i: 41,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Um triângulo retângulo tem catetos de 9 cm e 12 cm. Quanto mede a hipotenusa, em cm?',
      o: [],
      hints: [
        'Em todo triângulo retângulo, hipotenusa² = cateto² + cateto². Quanto dá 9² + 12²?',
        '9² + 12² = 81 + 144 = 225. Que número, vezes ele mesmo, dá 225?',
      ],
    },
    {
      i: 42,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Um triângulo retângulo tem catetos de 12 cm e 16 cm. Quanto mede a hipotenusa, em cm?',
      o: [],
      hints: [
        'Em todo triângulo retângulo, hipotenusa² = cateto² + cateto². Quanto dá 12² + 16²?',
        '12² + 16² = 144 + 256 = 400. Que número, vezes ele mesmo, dá 400?',
      ],
    },
    {
      i: 43,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Um triângulo retângulo tem catetos de 15 cm e 20 cm. Quanto mede a hipotenusa, em cm?',
      o: [],
      hints: [
        'Em todo triângulo retângulo, hipotenusa² = cateto² + cateto². Quanto dá 15² + 20²?',
        '15² + 20² = 225 + 400 = 625. Que número, vezes ele mesmo, dá 625?',
      ],
    },
    {
      i: 44,
      j: 0,
      t: 'pitagoras',
      kind: 'numeric',
      q: 'Um triângulo retângulo tem catetos de 18 cm e 24 cm. Quanto mede a hipotenusa, em cm?',
      o: [],
      hints: [
        'Em todo triângulo retângulo, hipotenusa² = cateto² + cateto². Quanto dá 18² + 24²?',
        '18² + 24² = 324 + 576 = 900. Que número, vezes ele mesmo, dá 900?',
      ],
    },
    {
      i: 78,
      j: 0,
      t: 'trigonometria',
      kind: 'numeric',
      q: 'Num triângulo retângulo, os catetos medem 9 e 12. Qual é o seno do ângulo em frente ao cateto 9? Responda com uma fração.',
      o: [],
      hints: [
        'O seno é o cateto oposto dividido pela hipotenusa. Primeiro, quanto mede a hipotenusa?',
        '9² + 12² = 225, então a hipotenusa mede 15. O cateto oposto mede 9.',
      ],
    },
    {
      i: 79,
      j: 0,
      t: 'trigonometria',
      kind: 'numeric',
      q: 'Num triângulo retângulo, os catetos medem 12 e 5. Qual é o seno do ângulo em frente ao cateto 12? Responda com uma fração.',
      o: [],
      hints: [
        'O seno é o cateto oposto dividido pela hipotenusa. Primeiro, quanto mede a hipotenusa?',
        '12² + 5² = 169, então a hipotenusa mede 13. O cateto oposto mede 12.',
      ],
      errors: [
        { value: 0.9231, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.923, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.92, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
      ],
    },
    {
      i: 80,
      j: 0,
      t: 'trigonometria',
      kind: 'numeric',
      q: 'Num triângulo retângulo, os catetos medem 8 e 15. Qual é o seno do ângulo em frente ao cateto 8? Responda com uma fração.',
      o: [],
      hints: [
        'O seno é o cateto oposto dividido pela hipotenusa. Primeiro, quanto mede a hipotenusa?',
        '8² + 15² = 289, então a hipotenusa mede 17. O cateto oposto mede 8.',
      ],
      errors: [
        { value: 0.4706, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.471, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.47, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.4705, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
      ],
    },
    {
      i: 81,
      j: 0,
      t: 'trigonometria',
      kind: 'numeric',
      q: 'Num triângulo retângulo, os catetos medem 20 e 21. Qual é o seno do ângulo em frente ao cateto 20? Responda com uma fração.',
      o: [],
      hints: [
        'O seno é o cateto oposto dividido pela hipotenusa. Primeiro, quanto mede a hipotenusa?',
        '20² + 21² = 841, então a hipotenusa mede 29. O cateto oposto mede 20.',
      ],
      errors: [
        { value: 0.6897, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.69, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.689, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
        { value: 0.68, feedback: 'O valor está certo, só que arredondado. Escreva em fração.' },
      ],
    },
    {
      i: 10,
      j: 0,
      t: '10',
      kind: 'choice',
      q: 'Um triângulo retângulo tem catetos 3 e 4. Qual é o seno do ângulo em frente ao cateto 3?',
      o: ['4/5', '3/5', '3/4'],
      hints: [
        'Primeiro, quanto mede a hipotenusa de catetos 3 e 4?',
        'A hipotenusa mede 5. O seno é o cateto oposto dividido por ela.',
      ],
    },
    {
      i: 10,
      j: 1,
      t: '10',
      kind: 'numeric',
      q: 'Num triângulo retângulo, a hipotenusa mede 10 e um ângulo tem seno 0,6. Quanto mede o cateto em frente a ele?',
      o: [],
      hints: [
        'O seno é o cateto oposto dividido pela hipotenusa. Aqui, cateto ÷ 10 = 0,6.',
        'Para desfazer a divisão por 10, multiplique 0,6 por 10.',
      ],
    },
    {
      i: 10,
      j: 2,
      t: '10',
      kind: 'choice',
      q: 'Quanto vale sen² θ + cos² θ para um ângulo agudo θ?',
      o: ['Depende do ângulo', '2', '1'],
      hints: [
        'Teste com o triângulo de lados 3, 4 e 5: (3/5)² + (4/5)².',
        'As frações somam (a² + b²)/c². O que Pitágoras diz sobre a² + b²?',
      ],
    },
    {
      i: 11,
      j: 0,
      t: '11',
      kind: 'numeric',
      q: 'Num triângulo retângulo, o cateto oposto a θ mede 8 e a hipotenusa mede 17. Quanto vale sen θ? Responda com uma fração.',
      o: [],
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
      hints: [
        'O seno é o cateto oposto dividido pela hipotenusa. Qual número fica embaixo?',
        'Em cima vai o cateto oposto, 8. Embaixo vai a hipotenusa, 17.',
      ],
    },
    {
      i: 10,
      j: 3,
      t: '10',
      kind: 'numeric',
      q: 'Uma rampa sobe 1 metro a cada 8 metros na horizontal. Qual é a tangente do ângulo dela? Use três casas depois da vírgula.',
      o: [],
      hints: [
        'A tangente é a subida dividida pela distância na horizontal.',
        'A rampa sobe 1 e anda 8 na horizontal. Quanto é 1 ÷ 8?',
      ],
    },
    {
      i: 10,
      j: 4,
      t: '10',
      kind: 'choice',
      q: 'θ é um ângulo agudo, e sen θ = 0,8. Quanto vale cos θ?',
      o: ['0,2', '0,8', '0,6'],
      hints: [
        'sen² θ + cos² θ = 1. Quanto é 0,8²?',
        '0,8² = 0,64, então cos² θ = 0,36. Falta tirar a raiz.',
      ],
    },
    {
      i: 10,
      j: 5,
      t: '10',
      kind: 'numeric',
      q: 'Uma escada de 5 m está encostada num muro. O cosseno do ângulo dela com o chão é 0,6. A quantos metros do muro está o pé da escada?',
      o: [],
      hints: [
        'O cosseno é o cateto adjacente dividido pela hipotenusa. Qual deles é a escada?',
        'A escada é a hipotenusa: distância ÷ 5 = 0,6.',
      ],
    },
    {
      i: 10,
      j: 6,
      t: '10',
      kind: 'choice',
      q: 'Num triângulo retângulo, α e β são os dois ângulos agudos. O que é sempre verdade?',
      o: ['sen α = sen β', 'tg α = tg β', 'sen α = cos β'],
      hints: [
        'O cateto que fica em frente a α encosta em qual ângulo?',
        'No triângulo 3, 4 e 5, sen α = 3/5. O que dá 3/5 no ângulo β?',
      ],
    },
    {
      i: 10,
      j: 7,
      t: '10',
      kind: 'numeric',
      q: 'A torre está a 40 m de você. A tangente do ângulo de visão até o topo é 0,75. Quantos metros tem a torre?',
      o: [],
      hints: [
        'A tangente é a altura dividida pela distância no chão.',
        'altura ÷ 40 = 0,75. Para desfazer a divisão, multiplique.',
      ],
    },
    {
      i: 11,
      j: 1,
      t: '11',
      kind: 'numeric',
      q: 'Dois lados de um triângulo medem 5 e 8 e formam um ângulo de 60°. Quanto mede o lado oposto a esse ângulo?',
      o: [],
      hints: [
        'Use a lei dos cossenos: some 5² com 8² e tire 2 × 5 × 8 × cos 60°.',
        'cos 60° vale 1/2, então a conta é 25 + 64 − 40. Depois tire a raiz.',
      ],
    },
    {
      i: 11,
      j: 2,
      t: '11',
      kind: 'numeric',
      q: 'Dois lados de um triângulo medem 9 cm e 14 cm e formam um ângulo de 30°. Qual é a área em cm²?',
      o: [],
      hints: [
        'Primeiro ache a altura sobre o lado de 14 cm: 9 × sen 30°.',
        'sen 30° vale 1/2, então a altura é 4,5 cm. A área é base vezes altura, dividido por 2.',
      ],
    },
    {
      i: 153,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Um bloco cheio tem 3 cubinhos de comprimento, 2 de largura e 2 de altura. Quantos cubinhos há ao todo?',
      o: [],
      hints: [
        'A camada de baixo tem 3 por 2 cubinhos. Quantos são?',
        'Uma camada tem 6 cubinhos. O bloco tem 2 camadas.',
      ],
    },
    {
      i: 154,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Um bloco cheio tem 4 cubinhos de comprimento, 2 de largura e 2 de altura. Quantos cubinhos há ao todo?',
      o: [],
      hints: [
        'A camada de baixo tem 4 por 2 cubinhos. Quantos são?',
        'Uma camada tem 8 cubinhos. O bloco tem 2 camadas.',
      ],
    },
    {
      i: 155,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Um bloco cheio tem 5 cubinhos de comprimento, 2 de largura e 2 de altura. Quantos cubinhos há ao todo?',
      o: [],
      hints: [
        'A camada de baixo tem 5 por 2 cubinhos. Quantos são?',
        'Uma camada tem 10 cubinhos. O bloco tem 2 camadas.',
      ],
    },
    {
      i: 156,
      j: 0,
      t: 'cubos',
      kind: 'numeric',
      q: 'Um bloco cheio tem 6 cubinhos de comprimento, 2 de largura e 2 de altura. Quantos cubinhos há ao todo?',
      o: [],
      hints: [
        'A camada de baixo tem 6 por 2 cubinhos. Quantos são?',
        'Uma camada tem 12 cubinhos. O bloco tem 2 camadas.',
      ],
    },
    {
      i: 82,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Um bloco retangular mede 3 por 3 por 2. Qual é o volume dele?',
      o: [],
      hints: ['Calcule a área da base: 3 × 3.', 'A base tem 9. Multiplique pela altura, 2.'],
    },
    {
      i: 83,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Um bloco retangular mede 4 por 4 por 2. Qual é o volume dele?',
      o: [],
      hints: ['Calcule a área da base: 4 × 4.', 'A base tem 16. Multiplique pela altura, 2.'],
    },
    {
      i: 84,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Um bloco retangular mede 5 por 5 por 2. Qual é o volume dele?',
      o: [],
      hints: ['Calcule a área da base: 5 × 5.', 'A base tem 25. Multiplique pela altura, 2.'],
    },
    {
      i: 85,
      j: 0,
      t: 'espacial',
      kind: 'numeric',
      q: 'Um bloco retangular mede 6 por 6 por 2. Qual é o volume dele?',
      o: [],
      hints: ['Calcule a área da base: 6 × 6.', 'A base tem 36. Multiplique pela altura, 2.'],
    },
    {
      i: 1,
      j: 0,
      t: '1',
      kind: 'numeric',
      q: 'Um prisma tem bases de 5 lados. Quantas arestas ele tem ao todo?',
      o: [],
      hints: [
        'A base é um pentágono, de 5 lados. Quantas arestas há nas duas bases juntas?',
        'São 10 arestas nas bases. Conte também as que ligam uma base à outra.',
      ],
    },
    {
      i: 1,
      j: 1,
      t: '1',
      kind: 'numeric',
      q: 'Uma pirâmide tem base quadrada de lado 9 cm e altura de 8 cm. Qual é o volume dela, em cm³?',
      o: [],
      hints: [
        'Qual é a área da base, um quadrado de lado 9 cm?',
        '81 × 8 = 648 é o volume da caixa de mesma base e altura. A pirâmide é um terço dela.',
      ],
    },
    {
      i: 1,
      j: 2,
      t: '1',
      kind: 'numeric',
      q: 'Uma caixa mede 4 cm, 4 cm e 7 cm. Quanto mede a diagonal que atravessa a caixa por dentro, em cm?',
      o: [],
      hints: [
        'Some os quadrados das três medidas: 4² + 4² + 7².',
        '16 + 16 + 49 = 81. Agora tire a raiz.',
      ],
    },
    {
      i: 86,
      j: 0,
      t: 'analitica3d',
      kind: 'numeric',
      q: 'Qual é a distância do ponto (0, 0, 0) até o ponto (2, 3, 6)?',
      o: [],
      hints: [
        'Some os quadrados das três coordenadas: 2² + 3² + 6².',
        '4 + 9 + 36 = 49. Agora tire a raiz.',
      ],
    },
    {
      i: 193,
      j: 0,
      t: 'oficina-pecas',
      kind: 'numeric',
      q: 'As quatro peças têm 6, 8, 6 e 7 cubos. Quantos cubos há ao todo?',
      o: [],
      hints: [
        'Some os cubos das quatro peças: 6, 8, 6 e 7.',
        '6 + 8 = 14 e 6 + 7 = 13. Junte os dois.',
      ],
    },
    {
      i: 193,
      j: 1,
      t: 'oficina-pecas',
      kind: 'pieces',
      q: 'Cubra o alvo com todas as peças, sem sobreposição e sem espaços vazios.',
      o: [],
      hints: [
        'Comece pela peça 2. Tombe uma vez e procure um encaixe que deixe um lado livre.',
        'Na orientação inicial, as peças 1 e 4 são compridas. Experimente girar duas vezes, tombar e girar de novo.',
      ],
    },
    {
      i: 193,
      j: 2,
      t: 'oficina-pecas',
      kind: 'justification',
      rubric: [
        'Disse que sim e deu um exemplo?',
        'As duas construções do exemplo têm a mesma frente?',
        'Disse que outra vista mostra a diferença?',
      ],
      q: 'Duas construções diferentes podem ter a mesma vista de frente? Dê um exemplo. Que outra vista mostra a diferença?',
      o: [],
      e: 'Sim. Uma fileira de cubos e duas fileiras iguais, uma atrás da outra, têm a mesma frente. A vista de cima mostra quantas fileiras há.',
      limit: 4000,
      hints: [
        'Olhe a frente com 1 fileira. Depois ponha 2 fileiras. A frente muda?',
        'A fileira de trás fica escondida na frente. Toque em “Topo”.',
      ],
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
// O quadro da resposta certa, guardado enquanto a pessoa mexe à vontade no laboratório.
let parked = null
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
  if (game >= 0 && id != null) book.draft[id] = { S: parked ?? S, ans, review: !!review && !win }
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
// A pergunta do laboratório usa os números que estão no quadro.
function asked() {
  return (D.lab && labQuestion(parked ?? S)) || D.q
}
function msg(s, p = 0) {
  const f = get('feedback')
  f.hidden = s === asked()
  f.textContent = f.hidden ? '' : s
  f.className = p === 2 ? 'good' : ''
  updateSpeech()
  get('zappy').src = pics[p]
}
function repeatQ() {
  msg(asked(), 1)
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
  parked = null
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
const freeText = 'Resposta certa guardada. Mexa à vontade.'
function openLab() {
  parked = S
  S = structuredClone(S)
  draw()
  msg(freeText, 2)
}
function draw() {
  options = D.o
  ready = ''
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
  get('board').inert = (win && !parked) || review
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
  if (D.lab && win && !parked)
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
  if (parked) {
    Object.assign(S, o)
    draw()
    msg(freeText, 2)
    board.querySelectorAll('button')[idx]?.focus({ preventScroll: true })
    document.querySelector('article').scrollTop = pos
    return
  }
  Object.assign(S, o)
  if (!('unfold' in o)) S.unfold = false
  if (review) {
    review = false
    S.reviewed = []
    S.lacking = []
  }
  if (!openQ() && D.lab && prior !== JSON.stringify(native())) {
    delete S.labFeedback
    delete S.said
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
      msg('Compare a sua ideia com a resposta possível. Depois marque cada parte.', 1)
      get('answer').scrollIntoView({ block: 'start' })
      return
    }
    const gap = reviewGap()
    if (gap) return msg(gap, 1)
    detail = S.labFeedback = 'Autoavaliação registrada. ' + D.e
  } else if (D.lab) {
    if (!String(ans).trim()) {
      get('answer').scrollIntoView({ block: 'nearest' })
      return msg(
        options.length
          ? 'Escolha uma resposta antes de conferir.'
          : 'Escreva a sua resposta antes de conferir.',
      )
    }
  } else if (D.kind !== 'pieces') {
    if (!String(ans).trim()) {
      get('answer').scrollIntoView({ block: 'nearest' })
      return msg(
        options.length
          ? 'Escolha uma resposta antes de conferir.'
          : 'Escreva a sua resposta antes de conferir.',
      )
    }
    if (!options.length && String(ans).trim().length > 40)
      return msg('Use uma forma mais curta para a resposta.')
    if (
      D.t === 'probabilidade' &&
      D.q.includes('fração') &&
      !/^[0-9]+\s*\/\s*[1-9]\d*$/.test(String(ans).trim())
    )
      return msg('Escreva a chance como fração, com a barra entre os dois números.')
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
function result({ error, passed: accepted, feedback }) {
  get('play').inert = false
  if (error || !accepted) {
    draw()
    if (error) return msg('Não consegui salvar. Confira a conexão e tente novamente.')
    return msg(mistake(feedback))
  }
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
