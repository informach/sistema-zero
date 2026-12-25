const data = [
    {
      i: 0,
      j: 0,
      kind: 'choice',
      t: '0',
      q: 'Uma fita de 24 cm foi dividida em 6 partes iguais. Quantos centímetros mede cada parte?',
      o: ['4', '6', '18'],
      hint: 'As 6 partes juntas medem 24 cm. Reparta os 24 cm em 6 partes iguais.',
      lab: null,
      label: null,
      transfer: false,
      step: '24 ÷ 6 = ?',
    },
    {
      i: 0,
      j: 1,
      kind: 'choice',
      t: '0',
      q: 'Você coloriu 3 de 8 faixas iguais. Quantas faixas ainda faltam para completar o inteiro?',
      o: ['8', '3', '5'],
      hint: 'O inteiro tem 8 faixas. Quantas ainda estão sem cor?',
      lab: null,
      label: null,
      transfer: false,
      step: '8 − 3 = ?',
    },
    {
      i: 0,
      j: 2,
      kind: 'choice',
      t: '0',
      q: 'Uma coleção tem 20 pedras. Um quarto delas é azul. Quantas pedras são azuis?',
      o: ['4', '16', '5'],
      hint: 'Um quarto é uma de 4 partes iguais. Reparta as 20 pedras em 4 grupos.',
      lab: null,
      label: null,
      transfer: false,
      step: '20 ÷ 4 = ?',
    },
    {
      i: 0,
      j: 3,
      kind: 'choice',
      t: '0',
      q: 'Dois terços de uma trilha de 18 km já foram percorridos. Quantos quilômetros foram percorridos?',
      o: ['16', '12', '6'],
      hint: 'Ache primeiro um terço da trilha. Depois pegue dois terços.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Um terço: 18 ÷ 3 = 6. Dois terços: 2 × 6 = ?',
    },
    {
      i: 0,
      j: 4,
      kind: 'choice',
      t: '0',
      q: 'Um copo comporta 300 mL. Ele contém metade da capacidade. Quantos mL faltam para enchê-lo?',
      o: ['300', '150', '100'],
      hint: 'O copo cheio tem 300 mL. Reparta em duas partes iguais.',
      lab: null,
      label: null,
      transfer: false,
      step: '300 ÷ 2 = ?',
    },
    {
      i: 0,
      j: 5,
      kind: 'choice',
      t: '0',
      q: 'Quatro pedaços iguais de uma corda medem, juntos, 28 m. Quantos metros medem três desses pedaços?',
      o: ['7', '21', '24'],
      hint: 'Descubra primeiro quanto mede um pedaço.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Um pedaço: 28 ÷ 4 = 7 m. Três pedaços: 3 × 7 = ?',
    },
    {
      i: 21,
      j: 0,
      kind: 'numeric',
      t: 'fracoes',
      q: 'Uma fita de 24 cm é repartida em seis partes iguais. Quanto mede cada parte?',
      o: [],
      hint: 'As 6 partes juntas medem 24 cm. Reparta em 6 partes iguais.',
      lab: null,
      label: null,
      transfer: false,
      step: '24 ÷ 6 = ?',
    },
    {
      i: 22,
      j: 0,
      kind: 'numeric',
      t: 'fracoes',
      q: 'Uma fita de 30 cm é repartida em seis partes iguais. Quanto mede cada parte?',
      o: [],
      hint: 'As 6 partes juntas medem 30 cm. Reparta em 6 partes iguais.',
      lab: null,
      label: null,
      transfer: false,
      step: '30 ÷ 6 = ?',
    },
    {
      i: 23,
      j: 0,
      kind: 'numeric',
      t: 'fracoes',
      q: 'Uma fita de 36 cm é repartida em seis partes iguais. Quanto mede cada parte?',
      o: [],
      hint: 'As 6 partes juntas medem 36 cm. Reparta em 6 partes iguais.',
      lab: null,
      label: null,
      transfer: false,
      step: '36 ÷ 6 = ?',
    },
    {
      i: 24,
      j: 0,
      kind: 'numeric',
      t: 'fracoes',
      q: 'Uma fita de 12 cm é repartida em seis partes iguais. Quanto mede cada parte?',
      o: [],
      hint: 'As 6 partes juntas medem 12 cm. Reparta em 6 partes iguais.',
      lab: null,
      label: null,
      transfer: false,
      step: '12 ÷ 6 = ?',
    },
    {
      i: 1,
      j: 0,
      kind: 'numeric',
      t: '1',
      q: 'Dos 42 livros do carrinho, 2/7 são de poesia. Quantos são de poesia?',
      o: [],
      hint: 'Reparta os 42 livros em 7 partes iguais. Quantas dessas partes são de poesia?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Uma parte: 42 ÷ 7 = 6. Duas partes: 2 × 6 = ?',
    },
    {
      i: 1,
      j: 1,
      kind: 'numeric',
      t: '1',
      q: 'Uma jarra estava cheia. Depois de servir 3/10 de sua capacidade, que fração da capacidade continua ocupada?',
      o: [],
      hint: 'A jarra cheia é 10/10. Tire a parte que foi servida.',
      lab: null,
      label: null,
      transfer: false,
      step: '10/10 − 3/10 = ?',
    },
    {
      i: 1,
      j: 2,
      kind: 'numeric',
      t: '1',
      q: 'Em um painel, 7/9 da área está pintada. Se o painel for dividido em 27 partes iguais, quantas estarão pintadas?',
      o: [],
      hint: 'O painel tem 27 partes. Cada nono vale quantas dessas partes?',
      lab: null,
      label: null,
      transfer: false,
      step: '27 ÷ 9 = 3 partes em cada nono. 7 × 3 = ?',
    },
    {
      i: 2,
      j: 0,
      kind: 'numeric',
      t: '2',
      q: 'Uma equipe examinou 5/8 de 64 sementes. Quantas sementes examinou?',
      o: [],
      hint: 'Reparta as 64 sementes em 8 partes iguais. A equipe examinou 5 dessas partes.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Uma parte: 64 ÷ 8 = 8. Cinco partes: 5 × 8 = ?',
    },
    {
      i: 2,
      j: 1,
      kind: 'numeric',
      t: '2',
      q: 'Uma bateria estava completamente carregada e perdeu 5/12 da carga completa. Que fração da carga completa restou?',
      o: [],
      hint: 'A carga completa é 12/12. Tire a parte que a bateria perdeu.',
      lab: null,
      label: null,
      transfer: false,
      step: '12/12 − 5/12 = ?',
    },
    {
      i: 2,
      j: 2,
      kind: 'numeric',
      t: '2',
      q: 'Uma receita usa 6/15 de litro. Ao simplificar para uma fração com denominador 5, qual será o numerador?',
      o: [],
      hint: 'O denominador foi de 15 para 5. Por quanto ele foi dividido? Faça o mesmo com o 6.',
      lab: null,
      label: null,
      transfer: false,
      step: '15 ÷ 3 = 5. Então 6 ÷ 3 = ?',
    },
    {
      i: 7,
      j: 0,
      kind: 'lab',
      t: '7',
      q: 'Pinte uma parte da faixa. Que fração do inteiro ficou sem pintar?',
      o: [],
      hint: null,
      lab: {
        first: { whole: 1, pieces: [1, 1, 2, 4], painted: [false, false, false, false] },
        second: { whole: 1, pieces: [1, 1, 1, 1], painted: [true, true, false, false] },
        quantity: 24,
        representation: 'faixa',
      },
      label: 'Fração que ficou sem pintar',
      transfer: false,
    },
    {
      i: 7,
      j: 0,
      kind: 'lab',
      t: '7',
      q: 'Pinte outra parte desta faixa. Que fração do inteiro ficou sem pintar?',
      o: [],
      hint: null,
      lab: {
        first: {
          whole: 1,
          pieces: [1, 1, 1, 1, 2, 2],
          painted: [false, false, false, false, false, false],
        },
        second: { whole: 1, pieces: [1, 1, 1, 1], painted: [true, true, false, false] },
        quantity: 36,
        representation: 'faixa',
      },
      label: 'Fração que ficou sem pintar',
      transfer: true,
    },
    {
      i: 8,
      j: 0,
      kind: 'lab',
      t: '8',
      q: 'A faixa A vale 8. Pinte a metade dela e a metade da faixa B. Quantos oitavos da faixa A você pintou? Escreva como fração.',
      o: [],
      hint: null,
      lab: {
        first: { whole: 1, pieces: [1, 1, 2, 4], painted: [false, false, false, false] },
        second: { whole: 1, pieces: [1, 1, 1, 1], painted: [true, true, false, false] },
        quantity: 24,
        representation: 'faixa',
      },
      label: 'Parte pintada da faixa A',
      transfer: false,
    },
    {
      i: 8,
      j: 0,
      kind: 'lab',
      t: '8',
      q: 'A faixa A vale 8. Agora com outra divisão: pinte a metade dela e a metade da faixa B. Quantos oitavos da faixa A você pintou? Escreva como fração.',
      o: [],
      hint: null,
      lab: {
        first: {
          whole: 1,
          pieces: [1, 1, 1, 1, 2, 2],
          painted: [false, false, false, false, false, false],
        },
        second: { whole: 1, pieces: [1, 1, 1, 1], painted: [true, true, false, false] },
        quantity: 36,
        representation: 'faixa',
      },
      label: 'Parte pintada da faixa A',
      transfer: true,
    },
    {
      i: 9,
      j: 0,
      kind: 'lab',
      t: '9',
      q: 'A faixa inteira mede 1 metro. Pinte até a metade. Quanto mede a parte pintada, em metros?',
      o: [],
      hint: null,
      lab: {
        first: { whole: 1, pieces: [1, 1, 2, 4], painted: [false, false, false, false] },
        second: { whole: 1, pieces: [1, 1, 1, 1], painted: [true, true, false, false] },
        quantity: 24,
        representation: 'faixa',
      },
      label: 'Comprimento pintado, em metros',
      transfer: false,
    },
    {
      i: 9,
      j: 0,
      kind: 'lab',
      t: '9',
      q: 'Esta faixa também mede 1 metro, com outra divisão. Pinte até a metade. Quanto mede a parte pintada, em metros?',
      o: [],
      hint: null,
      lab: {
        first: {
          whole: 1,
          pieces: [1, 1, 1, 1, 2, 2],
          painted: [false, false, false, false, false, false],
        },
        second: { whole: 1, pieces: [1, 1, 1, 1], painted: [true, true, false, false] },
        quantity: 36,
        representation: 'faixa',
      },
      label: 'Comprimento pintado, em metros',
      transfer: true,
    },
    {
      i: 150,
      j: 0,
      kind: 'numeric',
      t: 'medidas-unidades',
      q: '4 metros correspondem a quantos centímetros?',
      o: [],
      hint: '1 metro tem 100 centímetros. E 4 metros?',
      lab: null,
      label: null,
      transfer: false,
      step: '4 × 100 = ?',
    },
    {
      i: 151,
      j: 0,
      kind: 'numeric',
      t: 'medidas-unidades',
      q: '5 metros correspondem a quantos centímetros?',
      o: [],
      hint: '1 metro tem 100 centímetros. E 5 metros?',
      lab: null,
      label: null,
      transfer: false,
      step: '5 × 100 = ?',
    },
    {
      i: 152,
      j: 0,
      kind: 'numeric',
      t: 'medidas-unidades',
      q: '6 metros correspondem a quantos centímetros?',
      o: [],
      hint: '1 metro tem 100 centímetros. E 6 metros?',
      lab: null,
      label: null,
      transfer: false,
      step: '6 × 100 = ?',
    },
    {
      i: 153,
      j: 0,
      kind: 'numeric',
      t: 'medidas-unidades',
      q: '2 metros correspondem a quantos centímetros?',
      o: [],
      hint: '1 metro tem 100 centímetros. E 2 metros?',
      lab: null,
      label: null,
      transfer: false,
      step: '2 × 100 = ?',
    },
    {
      i: 10,
      j: 0,
      kind: 'lab',
      t: '10',
      q: 'A barra inteira é 100%. Mude a porcentagem. Que fração do inteiro ficou marcada?',
      o: [],
      hint: null,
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
      label: 'Fração do inteiro',
      transfer: false,
    },
    {
      i: 10,
      j: 0,
      kind: 'lab',
      t: '10',
      q: 'Marque outra porcentagem nesta barra. Que fração do inteiro ela mostra?',
      o: [],
      hint: null,
      lab: {
        base: 300,
        percent: 75,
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
      label: 'Fração do inteiro',
      transfer: true,
    },
    {
      i: 25,
      j: 0,
      kind: 'numeric',
      t: 'porcentagem',
      q: 'Quanto é 25% de 80?',
      o: [],
      hint: '25% é um quarto. Reparta 80 em 4 partes iguais.',
      lab: null,
      label: null,
      transfer: false,
      step: '80 ÷ 4 = ?',
    },
    {
      i: 26,
      j: 0,
      kind: 'numeric',
      t: 'porcentagem',
      q: 'Quanto é 25% de 100?',
      o: [],
      hint: '25% é um quarto. Reparta 100 em 4 partes iguais.',
      lab: null,
      label: null,
      transfer: false,
      step: '100 ÷ 4 = ?',
    },
    {
      i: 27,
      j: 0,
      kind: 'numeric',
      t: 'porcentagem',
      q: 'Quanto é 25% de 120?',
      o: [],
      hint: '25% é um quarto. Reparta 120 em 4 partes iguais.',
      lab: null,
      label: null,
      transfer: false,
      step: '120 ÷ 4 = ?',
    },
    {
      i: 28,
      j: 0,
      kind: 'numeric',
      t: 'porcentagem',
      q: 'Quanto é 25% de 40?',
      o: [],
      hint: '25% é um quarto. Reparta 40 em 4 partes iguais.',
      lab: null,
      label: null,
      transfer: false,
      step: '40 ÷ 4 = ?',
    },
    {
      i: 29,
      j: 0,
      kind: 'numeric',
      t: 'proporcao',
      q: 'Para cada 4 peças claras há 5 escuras. Se há 8 claras, quantas escuras mantêm a razão?',
      o: [],
      hint: 'De 4 para 8, as claras foram multiplicadas por quanto? Faça igual com as escuras.',
      lab: null,
      label: null,
      transfer: false,
      step: '8 ÷ 4 = 2. Então 2 × 5 = ?',
    },
    {
      i: 30,
      j: 0,
      kind: 'numeric',
      t: 'proporcao',
      q: 'Para cada 5 peças claras há 6 escuras. Se há 10 claras, quantas escuras mantêm a razão?',
      o: [],
      hint: 'De 5 para 10, as claras foram multiplicadas por quanto? Faça igual com as escuras.',
      lab: null,
      label: null,
      transfer: false,
      step: '10 ÷ 5 = 2. Então 2 × 6 = ?',
    },
    {
      i: 31,
      j: 0,
      kind: 'numeric',
      t: 'proporcao',
      q: 'Para cada 6 peças claras há 3 escuras. Se há 12 claras, quantas escuras mantêm a razão?',
      o: [],
      hint: 'De 6 para 12, as claras foram multiplicadas por quanto? Faça igual com as escuras.',
      lab: null,
      label: null,
      transfer: false,
      step: '12 ÷ 6 = 2. Então 2 × 3 = ?',
    },
    {
      i: 32,
      j: 0,
      kind: 'numeric',
      t: 'proporcao',
      q: 'Para cada 2 peças claras há 4 escuras. Se há 4 claras, quantas escuras mantêm a razão?',
      o: [],
      hint: 'De 2 para 4, as claras foram multiplicadas por quanto? Faça igual com as escuras.',
      lab: null,
      label: null,
      transfer: false,
      step: '4 ÷ 2 = 2. Então 2 × 4 = ?',
    },
    {
      i: 142,
      j: 0,
      kind: 'numeric',
      t: 'conjuntos',
      q: 'Dedé chamou 9 amigos. 4 jogam xadrez e os outros jogam damas. Quantos jogam damas?',
      o: [],
      hint: 'Tire do total quem está no primeiro grupo.',
      lab: null,
      label: null,
      transfer: false,
      step: '9 − 4 = ?',
    },
    {
      i: 143,
      j: 0,
      kind: 'numeric',
      t: 'conjuntos',
      q: 'Dedé chamou 11 amigos. 5 jogam basquete e os outros jogam vôlei. Quantos jogam vôlei?',
      o: [],
      hint: 'Tire do total quem está no primeiro grupo.',
      lab: null,
      label: null,
      transfer: false,
      step: '11 − 5 = ?',
    },
    {
      i: 144,
      j: 0,
      kind: 'numeric',
      t: 'conjuntos',
      q: 'Dedé chamou 9 amigos. 6 jogam dominó e os outros jogam memória. Quantos jogam memória?',
      o: [],
      hint: 'Tire do total quem está no primeiro grupo.',
      lab: null,
      label: null,
      transfer: false,
      step: '9 − 6 = ?',
    },
    {
      i: 145,
      j: 0,
      kind: 'numeric',
      t: 'conjuntos',
      q: 'Dedé chamou 6 amigos. 2 jogam pingue-pongue e os outros jogam peteca. Quantos jogam peteca?',
      o: [],
      hint: 'Tire do total quem está no primeiro grupo.',
      lab: null,
      label: null,
      transfer: false,
      step: '6 − 2 = ?',
    },
    {
      i: 146,
      j: 0,
      kind: 'numeric',
      t: 'operacoes',
      q: 'Há 4 caixas com 5 peças em cada. Quantas peças há ao todo?',
      o: [],
      hint: 'São 4 caixas, e cada uma tem 5 peças. Repita o 5 uma vez para cada caixa.',
      lab: null,
      label: null,
      transfer: false,
      step: '4 × 5 = ?',
    },
    {
      i: 147,
      j: 0,
      kind: 'numeric',
      t: 'operacoes',
      q: 'Há 5 caixas com 6 peças em cada. Quantas peças há ao todo?',
      o: [],
      hint: 'São 5 caixas, e cada uma tem 6 peças. Repita o 6 uma vez para cada caixa.',
      lab: null,
      label: null,
      transfer: false,
      step: '5 × 6 = ?',
    },
    {
      i: 148,
      j: 0,
      kind: 'numeric',
      t: 'operacoes',
      q: 'Há 6 caixas com 3 peças em cada. Quantas peças há ao todo?',
      o: [],
      hint: 'São 6 caixas, e cada uma tem 3 peças. Repita o 3 uma vez para cada caixa.',
      lab: null,
      label: null,
      transfer: false,
      step: '6 × 3 = ?',
    },
    {
      i: 149,
      j: 0,
      kind: 'numeric',
      t: 'operacoes',
      q: 'Há 2 caixas com 4 peças em cada. Quantas peças há ao todo?',
      o: [],
      hint: 'São 2 caixas, e cada uma tem 4 peças. Repita o 4 uma vez para cada caixa.',
      lab: null,
      label: null,
      transfer: false,
      step: '2 × 4 = ?',
    },
    {
      i: 81,
      j: 0,
      kind: 'numeric',
      t: 'contagem',
      q: 'Há 4 símbolos e 5 molduras. Cada símbolo pode usar qualquer moldura. Quantos pares diferentes existem?',
      o: [],
      hint: 'Escolha um símbolo. Com quantas molduras ele combina? Repita para cada símbolo.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Cada símbolo combina com 5 molduras: 4 × 5 = ?',
    },
    {
      i: 82,
      j: 0,
      kind: 'numeric',
      t: 'contagem',
      q: 'Há 5 símbolos e 6 molduras. Cada símbolo pode usar qualquer moldura. Quantos pares diferentes existem?',
      o: [],
      hint: 'Escolha um símbolo. Com quantas molduras ele combina? Repita para cada símbolo.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Cada símbolo combina com 6 molduras: 5 × 6 = ?',
    },
    {
      i: 83,
      j: 0,
      kind: 'numeric',
      t: 'contagem',
      q: 'Há 6 símbolos e 3 molduras. Cada símbolo pode usar qualquer moldura. Quantos pares diferentes existem?',
      o: [],
      hint: 'Escolha um símbolo. Com quantas molduras ele combina? Repita para cada símbolo.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Cada símbolo combina com 3 molduras: 6 × 3 = ?',
    },
    {
      i: 84,
      j: 0,
      kind: 'numeric',
      t: 'contagem',
      q: 'Há 2 símbolos e 4 molduras. Cada símbolo pode usar qualquer moldura. Quantos pares diferentes existem?',
      o: [],
      hint: 'Escolha um símbolo. Com quantas molduras ele combina? Repita para cada símbolo.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Cada símbolo combina com 4 molduras: 2 × 4 = ?',
    },
    {
      i: 122,
      j: 0,
      kind: 'numeric',
      t: 'decimal',
      q: 'Um número tem 4 centenas, 5 dezenas e 2 unidades. Qual é ele?',
      o: [],
      hint: '4 centenas valem 400. 5 dezenas valem 50. Junte tudo.',
      lab: null,
      label: null,
      transfer: false,
      step: '400 + 50 + 2 = ?',
    },
    {
      i: 123,
      j: 0,
      kind: 'numeric',
      t: 'decimal',
      q: 'Um número tem 5 centenas, 6 dezenas e 2 unidades. Qual é ele?',
      o: [],
      hint: '5 centenas valem 500. 6 dezenas valem 60. Junte tudo.',
      lab: null,
      label: null,
      transfer: false,
      step: '500 + 60 + 2 = ?',
    },
    {
      i: 124,
      j: 0,
      kind: 'numeric',
      t: 'decimal',
      q: 'Um número tem 6 centenas, 3 dezenas e 2 unidades. Qual é ele?',
      o: [],
      hint: '6 centenas valem 600. 3 dezenas valem 30. Junte tudo.',
      lab: null,
      label: null,
      transfer: false,
      step: '600 + 30 + 2 = ?',
    },
    {
      i: 125,
      j: 0,
      kind: 'numeric',
      t: 'decimal',
      q: 'Um número tem 2 centenas, 4 dezenas e 2 unidades. Qual é ele?',
      o: [],
      hint: '2 centenas valem 200. 4 dezenas valem 40. Junte tudo.',
      lab: null,
      label: null,
      transfer: false,
      step: '200 + 40 + 2 = ?',
    },
    {
      i: 158,
      j: 0,
      kind: 'numeric',
      t: 'extremos',
      q: 'Qual é o maior número de três algarismos formado usando 0, 4 e 5 uma única vez?',
      o: [],
      hint: 'A casa das centenas vale mais. Qual algarismo deve ir para lá?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Centena: 5. Agora ponha o maior dos que sobraram na dezena.',
    },
    {
      i: 159,
      j: 0,
      kind: 'numeric',
      t: 'extremos',
      q: 'Qual é o maior número de três algarismos formado usando 0, 5 e 6 uma única vez?',
      o: [],
      hint: 'A casa das centenas vale mais. Qual algarismo deve ir para lá?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Centena: 6. Agora ponha o maior dos que sobraram na dezena.',
    },
    {
      i: 160,
      j: 0,
      kind: 'numeric',
      t: 'extremos',
      q: 'Qual é o maior número de três algarismos formado usando 0, 6 e 7 uma única vez?',
      o: [],
      hint: 'A casa das centenas vale mais. Qual algarismo deve ir para lá?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Centena: 7. Agora ponha o maior dos que sobraram na dezena.',
    },
    {
      i: 161,
      j: 0,
      kind: 'numeric',
      t: 'extremos',
      q: 'Qual é o maior número de três algarismos formado usando 0, 2 e 3 uma única vez?',
      o: [],
      hint: 'A casa das centenas vale mais. Qual algarismo deve ir para lá?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Centena: 3. Agora ponha o maior dos que sobraram na dezena.',
    },
    {
      i: 98,
      j: 0,
      kind: 'numeric',
      t: 'trocas-posicionais',
      q: 'Calcule 1247+2358, mostrando as trocas entre ordens.',
      o: [],
      hint: 'Comece pelas unidades. Se passar de 9, troque 10 unidades por 1 dezena.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Unidades: 7 + 8 = 15. Fica 5 e passa 1 dezena. Dezenas: 4 + 5 + 1 = ?',
    },
    {
      i: 99,
      j: 0,
      kind: 'numeric',
      t: 'trocas-posicionais',
      q: 'Calcule 1257+2368, mostrando as trocas entre ordens.',
      o: [],
      hint: 'Comece pelas unidades. Se passar de 9, troque 10 unidades por 1 dezena.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Unidades: 7 + 8 = 15. Fica 5 e passa 1 dezena. Dezenas: 5 + 6 + 1 = ?',
    },
    {
      i: 100,
      j: 0,
      kind: 'numeric',
      t: 'trocas-posicionais',
      q: 'Calcule 1267+2338, mostrando as trocas entre ordens.',
      o: [],
      hint: 'Comece pelas unidades. Se passar de 9, troque 10 unidades por 1 dezena.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Unidades: 7 + 8 = 15. Fica 5 e passa 1 dezena. Dezenas: 6 + 3 + 1 = ?',
    },
    {
      i: 101,
      j: 0,
      kind: 'numeric',
      t: 'trocas-posicionais',
      q: 'Calcule 1227+2348, mostrando as trocas entre ordens.',
      o: [],
      hint: 'Comece pelas unidades. Se passar de 9, troque 10 unidades por 1 dezena.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Unidades: 7 + 8 = 15. Fica 5 e passa 1 dezena. Dezenas: 2 + 4 + 1 = ?',
    },
    {
      i: 102,
      j: 0,
      kind: 'numeric',
      t: 'multiplicar-decompor',
      q: 'Calcule 24×15 decompondo o segundo fator em 10+5.',
      o: [],
      hint: 'Separe o 15 em 10 + 5. Multiplique 24 por cada parte e some.',
      lab: null,
      label: null,
      transfer: false,
      step: '24 × 10 = 240 e 24 × 5 = 120. Agora some: 240 + 120 = ?',
    },
    {
      i: 103,
      j: 0,
      kind: 'numeric',
      t: 'multiplicar-decompor',
      q: 'Calcule 25×16 decompondo o segundo fator em 10+6.',
      o: [],
      hint: 'Separe o 16 em 10 + 6. Multiplique 25 por cada parte e some.',
      lab: null,
      label: null,
      transfer: false,
      step: '25 × 10 = 250 e 25 × 6 = 150. Agora some: 250 + 150 = ?',
    },
    {
      i: 104,
      j: 0,
      kind: 'numeric',
      t: 'multiplicar-decompor',
      q: 'Calcule 26×13 decompondo o segundo fator em 10+3.',
      o: [],
      hint: 'Separe o 13 em 10 + 3. Multiplique 26 por cada parte e some.',
      lab: null,
      label: null,
      transfer: false,
      step: '26 × 10 = 260 e 26 × 3 = 78. Agora some: 260 + 78 = ?',
    },
    {
      i: 105,
      j: 0,
      kind: 'numeric',
      t: 'multiplicar-decompor',
      q: 'Calcule 22×14 decompondo o segundo fator em 10+4.',
      o: [],
      hint: 'Separe o 14 em 10 + 4. Multiplique 22 por cada parte e some.',
      lab: null,
      label: null,
      transfer: false,
      step: '22 × 10 = 220 e 22 × 4 = 88. Agora some: 220 + 88 = ?',
    },
    {
      i: 106,
      j: 0,
      kind: 'numeric',
      t: 'divisao-euclidiana',
      q: 'Qual é o quociente inteiro de 1085 dividido por 7?',
      o: [],
      hint: 'Quantos grupos de 7 cabem em 1085? Comece com 100 grupos, que são 700.',
      lab: null,
      label: null,
      transfer: false,
      step: '150 grupos de 7 são 1050. Sobram 35. Quantos 7 ainda cabem em 35?',
    },
    {
      i: 107,
      j: 0,
      kind: 'numeric',
      t: 'divisao-euclidiana',
      q: 'Qual é o quociente inteiro de 1106 dividido por 7?',
      o: [],
      hint: 'Quantos grupos de 7 cabem em 1106? Comece com 100 grupos, que são 700.',
      lab: null,
      label: null,
      transfer: false,
      step: '150 grupos de 7 são 1050. Sobram 56. Quantos 7 ainda cabem em 56?',
    },
    {
      i: 108,
      j: 0,
      kind: 'numeric',
      t: 'divisao-euclidiana',
      q: 'Qual é o quociente inteiro de 1123 dividido por 7?',
      o: [],
      hint: 'Quantos grupos de 7 cabem em 1123? Comece com 100 grupos, que são 700.',
      lab: null,
      label: null,
      transfer: false,
      step: '150 grupos de 7 são 1050. Sobram 73. Quantos 7 ainda cabem em 73?',
    },
    {
      i: 109,
      j: 0,
      kind: 'numeric',
      t: 'divisao-euclidiana',
      q: 'Qual é o quociente inteiro de 1044 dividido por 7?',
      o: [],
      hint: 'Quantos grupos de 7 cabem em 1044? Comece com 100 grupos, que são 700.',
      lab: null,
      label: null,
      transfer: false,
      step: '140 grupos de 7 são 980. Sobram 64. Quantos 7 ainda cabem em 64?',
    },
    {
      i: 45,
      j: 0,
      kind: 'numeric',
      t: 'divisibilidade',
      q: 'Dividindo 21 por 5, qual é o resto?',
      o: [],
      hint: 'Forme grupos de 5 até não dar mais. Quantas sobram?',
      lab: null,
      label: null,
      transfer: false,
      step: '5 × 4 = 20. De 20 até 21 faltam quantos?',
    },
    {
      i: 46,
      j: 0,
      kind: 'numeric',
      t: 'divisibilidade',
      q: 'Dividindo 31 por 6, qual é o resto?',
      o: [],
      hint: 'Forme grupos de 6 até não dar mais. Quantas sobram?',
      lab: null,
      label: null,
      transfer: false,
      step: '6 × 5 = 30. De 30 até 31 faltam quantos?',
    },
    {
      i: 47,
      j: 0,
      kind: 'numeric',
      t: 'divisibilidade',
      q: 'Dividindo 19 por 3, qual é o resto?',
      o: [],
      hint: 'Forme grupos de 3 até não dar mais. Quantas sobram?',
      lab: null,
      label: null,
      transfer: false,
      step: '3 × 6 = 18. De 18 até 19 faltam quantos?',
    },
    {
      i: 48,
      j: 0,
      kind: 'numeric',
      t: 'divisibilidade',
      q: 'Dividindo 9 por 4, qual é o resto?',
      o: [],
      hint: 'Forme grupos de 4 até não dar mais. Quantas sobram?',
      lab: null,
      label: null,
      transfer: false,
      step: '4 × 2 = 8. De 8 até 9 faltam quantos?',
    },
    {
      i: 53,
      j: 0,
      kind: 'numeric',
      t: 'paridade',
      q: 'Qual é o resto de 13 na divisão por 2?',
      o: [],
      hint: 'Forme pares com 13 peças. Sobra alguma sem par?',
      lab: null,
      label: null,
      transfer: false,
      step: '6 pares usam 12 peças. De 12 até 13 falta quanto?',
    },
    {
      i: 54,
      j: 0,
      kind: 'numeric',
      t: 'paridade',
      q: 'Qual é o resto de 15 na divisão por 2?',
      o: [],
      hint: 'Forme pares com 15 peças. Sobra alguma sem par?',
      lab: null,
      label: null,
      transfer: false,
      step: '7 pares usam 14 peças. De 14 até 15 falta quanto?',
    },
    {
      i: 55,
      j: 0,
      kind: 'numeric',
      t: 'paridade',
      q: 'Qual é o resto de 17 na divisão por 2?',
      o: [],
      hint: 'Forme pares com 17 peças. Sobra alguma sem par?',
      lab: null,
      label: null,
      transfer: false,
      step: '8 pares usam 16 peças. De 16 até 17 falta quanto?',
    },
    {
      i: 56,
      j: 0,
      kind: 'numeric',
      t: 'paridade',
      q: 'Qual é o resto de 9 na divisão por 2?',
      o: [],
      hint: 'Forme pares com 9 peças. Sobra alguma sem par?',
      lab: null,
      label: null,
      transfer: false,
      step: '4 pares usam 8 peças. De 8 até 9 falta quanto?',
    },
    {
      i: 18,
      j: 0,
      kind: 'lab',
      t: '18',
      q: 'Forme pares até não dar mais. A quantidade de peças é par ou ímpar?',
      o: [],
      hint: null,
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
      label: 'A quantidade é',
      transfer: false,
    },
    {
      i: 18,
      j: 0,
      kind: 'lab',
      t: '18',
      q: 'Agora a quantidade mudou. Forme pares até não dar mais. A quantidade de peças é par ou ímpar?',
      o: [],
      hint: null,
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
      label: 'A quantidade é',
      transfer: true,
    },
    {
      i: 92,
      j: 0,
      kind: 'justification',
      t: 'invariante',
      q: 'Tirar duas peças de uma coleção muda se a quantidade é par ou ímpar? Conte por quê.',
      o: [],
      e: 'Não muda. 7 é ímpar e 7 − 2 = 5 também é ímpar. 8 é par e 8 − 2 = 6 também é par. Sai um par inteiro, então a peça que sobrava continua sobrando.',
      hint: 'Escolha uma quantidade ímpar, como 7. Tire duas peças e veja se ficou par ou ímpar.',
      lab: null,
      label: null,
      transfer: false,
      step: '7 − 2 = 5. Agora teste com uma quantidade par, como 8.',
      rubric: [
        'Testei com uma quantidade par e com uma ímpar.',
        'Contei por que tirar duas peças não muda.',
      ],
      ask: {
        q: 'Havia 11 peças. Saíram 2. A quantidade que ficou é par ou ímpar?',
        o: ['Par', 'Ímpar'],
        a: 'Ímpar',
        r: { Par: '11 − 2 = 9. Forme pares com 9 peças: sobra uma?' },
        e: '11 − 2 = 9, que é ímpar como o 11.',
        h: 'Faça 11 − 2. Depois forme pares com o que ficou.',
      },
    },
    {
      i: 49,
      j: 0,
      kind: 'numeric',
      t: 'mdc',
      q: 'Qual é o máximo divisor comum de 24 e 36?',
      o: [],
      hint: 'Liste os números que dividem 24 sem sobra. Quais deles também dividem 36?',
      lab: null,
      label: null,
      transfer: false,
      step: '1, 2, 3, 4, 6, 8, 12, 24 dividem 24. Teste cada um em 36, começando pelo maior.',
    },
    {
      i: 50,
      j: 0,
      kind: 'numeric',
      t: 'mdc',
      q: 'Qual é o máximo divisor comum de 30 e 45?',
      o: [],
      hint: 'Liste os números que dividem 30 sem sobra. Quais deles também dividem 45?',
      lab: null,
      label: null,
      transfer: false,
      step: '1, 2, 3, 5, 6, 10, 15, 30 dividem 30. Teste cada um em 45, começando pelo maior.',
    },
    {
      i: 51,
      j: 0,
      kind: 'numeric',
      t: 'mdc',
      q: 'Qual é o máximo divisor comum de 36 e 54?',
      o: [],
      hint: 'Liste os números que dividem 36 sem sobra. Quais deles também dividem 54?',
      lab: null,
      label: null,
      transfer: false,
      step: '1, 2, 3, 4, 6, 9, 12, 18, 36 dividem 36. Teste cada um em 54, começando pelo maior.',
    },
    {
      i: 52,
      j: 0,
      kind: 'numeric',
      t: 'mdc',
      q: 'Qual é o máximo divisor comum de 12 e 18?',
      o: [],
      hint: 'Liste os números que dividem 12 sem sobra. Quais deles também dividem 18?',
      lab: null,
      label: null,
      transfer: false,
      step: '1, 2, 3, 4, 6, 12 dividem 12. Teste cada um em 18, começando pelo maior.',
    },
    {
      i: 57,
      j: 0,
      kind: 'numeric',
      t: 'gavetas',
      q: 'Você guarda 5 peças em 4 caixas, do jeito que quiser. Uma das caixas sempre fica com pelo menos quantas peças?',
      o: [],
      hint: 'Tente deixar todas as caixas com o menor número de peças. Ponha uma em cada.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Com 1 em cada caixa, cabem só 4 peças. Para onde vai a peça 5?',
    },
    {
      i: 58,
      j: 0,
      kind: 'numeric',
      t: 'gavetas',
      q: 'Você guarda 6 peças em 5 caixas, do jeito que quiser. Uma das caixas sempre fica com pelo menos quantas peças?',
      o: [],
      hint: 'Tente deixar todas as caixas com o menor número de peças. Ponha uma em cada.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Com 1 em cada caixa, cabem só 5 peças. Para onde vai a peça 6?',
    },
    {
      i: 59,
      j: 0,
      kind: 'numeric',
      t: 'gavetas',
      q: 'Você guarda 7 peças em 6 caixas, do jeito que quiser. Uma das caixas sempre fica com pelo menos quantas peças?',
      o: [],
      hint: 'Tente deixar todas as caixas com o menor número de peças. Ponha uma em cada.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Com 1 em cada caixa, cabem só 6 peças. Para onde vai a peça 7?',
    },
    {
      i: 60,
      j: 0,
      kind: 'numeric',
      t: 'gavetas',
      q: 'Você guarda 3 peças em 2 caixas, do jeito que quiser. Uma das caixas sempre fica com pelo menos quantas peças?',
      o: [],
      hint: 'Tente deixar todas as caixas com o menor número de peças. Ponha uma em cada.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Com 1 em cada caixa, cabem só 2 peças. Para onde vai a peça 3?',
    },
    {
      i: 134,
      j: 0,
      kind: 'numeric',
      t: 'ciclo',
      q: 'A sequência começa em 4 e aumenta sempre de 3 em 3. Qual é o quarto termo?',
      o: [],
      hint: 'O primeiro número é 4. Dele até o quarto são quantos aumentos?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 3 aumentos de 3: 4 + 3 × 3 = ?',
    },
    {
      i: 135,
      j: 0,
      kind: 'numeric',
      t: 'ciclo',
      q: 'A sequência começa em 5 e aumenta sempre de 3 em 3. Qual é o quarto termo?',
      o: [],
      hint: 'O primeiro número é 5. Dele até o quarto são quantos aumentos?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 3 aumentos de 3: 5 + 3 × 3 = ?',
    },
    {
      i: 136,
      j: 0,
      kind: 'numeric',
      t: 'ciclo',
      q: 'A sequência começa em 6 e aumenta sempre de 3 em 3. Qual é o quarto termo?',
      o: [],
      hint: 'O primeiro número é 6. Dele até o quarto são quantos aumentos?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 3 aumentos de 3: 6 + 3 × 3 = ?',
    },
    {
      i: 137,
      j: 0,
      kind: 'numeric',
      t: 'ciclo',
      q: 'A sequência começa em 2 e aumenta sempre de 3 em 3. Qual é o quarto termo?',
      o: [],
      hint: 'O primeiro número é 2. Dele até o quarto são quantos aumentos?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 3 aumentos de 3: 2 + 3 × 3 = ?',
    },
    {
      i: 154,
      j: 0,
      kind: 'choice',
      t: 'calendario',
      q: 'Hoje é segunda-feira. Que dia da semana será daqui a 30 dias?',
      o: ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira'],
      hint: 'A cada 7 dias, o dia da semana se repete. Quantos dias sobram depois das semanas inteiras?',
      lab: null,
      label: null,
      transfer: false,
      step: '30 = 7 × 4 + 2. Conte 2 dias a partir de hoje.',
    },
    {
      i: 155,
      j: 0,
      kind: 'choice',
      t: 'calendario',
      q: 'Hoje é segunda-feira. Que dia da semana será daqui a 40 dias?',
      o: ['Segunda-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo'],
      hint: 'A cada 7 dias, o dia da semana se repete. Quantos dias sobram depois das semanas inteiras?',
      lab: null,
      label: null,
      transfer: false,
      step: '40 = 7 × 5 + 5. Conte 5 dias a partir de hoje.',
    },
    {
      i: 156,
      j: 0,
      kind: 'choice',
      t: 'calendario',
      q: 'Hoje é segunda-feira. Que dia da semana será daqui a 45 dias?',
      o: ['Segunda-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Domingo'],
      hint: 'A cada 7 dias, o dia da semana se repete. Quantos dias sobram depois das semanas inteiras?',
      lab: null,
      label: null,
      transfer: false,
      step: '45 = 7 × 6 + 3. Conte 3 dias a partir de hoje.',
    },
    {
      i: 157,
      j: 0,
      kind: 'choice',
      t: 'calendario',
      q: 'Hoje é terça-feira. Que dia da semana será daqui a 38 dias?',
      o: ['Terça-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo'],
      hint: 'A cada 7 dias, o dia da semana se repete. Quantos dias sobram depois das semanas inteiras?',
      lab: null,
      label: null,
      transfer: false,
      step: '38 = 7 × 5 + 3. Conte 3 dias a partir de hoje.',
    },
    {
      i: 65,
      j: 0,
      kind: 'numeric',
      t: 'potencias',
      q: 'Quanto vale 2 elevado a 4?',
      o: [],
      hint: '2 elevado a 4 é 2 × 2 × 2 × 2. Multiplique dois por vez.',
      lab: null,
      label: null,
      transfer: false,
      step: '2 elevado a 3 é 8. Dobre: 2 × 8 = ?',
    },
    {
      i: 66,
      j: 0,
      kind: 'numeric',
      t: 'potencias',
      q: 'Quanto vale 2 elevado a 5?',
      o: [],
      hint: '2 elevado a 5 é 2 × 2 × 2 × 2 × 2. Multiplique dois por vez.',
      lab: null,
      label: null,
      transfer: false,
      step: '2 elevado a 4 é 16. Dobre: 2 × 16 = ?',
    },
    {
      i: 67,
      j: 0,
      kind: 'numeric',
      t: 'potencias',
      q: 'Quanto vale 2 elevado a 6?',
      o: [],
      hint: '2 elevado a 6 é 2 × 2 × 2 × 2 × 2 × 2. Multiplique dois por vez.',
      lab: null,
      label: null,
      transfer: false,
      step: '2 elevado a 5 é 32. Dobre: 2 × 32 = ?',
    },
    {
      i: 68,
      j: 0,
      kind: 'numeric',
      t: 'potencias',
      q: 'Quanto vale 2 elevado a 2?',
      o: [],
      hint: '2 elevado a 2 é 2 × 2. Multiplique dois por vez.',
      lab: null,
      label: null,
      transfer: false,
      step: '2 × 2 = ?',
    },
    {
      i: 4,
      j: 0,
      kind: 'choice',
      t: '4',
      q: 'Uma sequência começa em 4 e aumenta sempre 3. Qual é o quinto termo?',
      o: ['16', '19', '15'],
      hint: 'O primeiro número é 4. Do primeiro ao quinto são quantos aumentos?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 4 aumentos de 3: 4 + 4 × 3 = ?',
    },
    {
      i: 4,
      j: 1,
      kind: 'choice',
      t: '4',
      q: 'Uma máquina dobra o número recebido. Que número produz ao receber 13?',
      o: ['26', '15', '169'],
      hint: 'Dobrar é juntar duas vezes a mesma quantidade.',
      lab: null,
      label: null,
      transfer: false,
      step: '2 × 13 = ?',
    },
    {
      i: 4,
      j: 2,
      kind: 'choice',
      t: '4',
      q: 'A sequência repete azul, verde, amarelo. Qual cor ocupa a posição 8, começando em 1?',
      o: ['Verde', 'Amarelo', 'Azul'],
      hint: 'As cores se repetem de 3 em 3. Separe as 8 posições em grupos de 3.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Dois grupos completos usam 6 posições. Conte da 7 até a 8: azul, ...',
    },
    {
      i: 4,
      j: 3,
      kind: 'choice',
      t: '4',
      q: 'Com palitos, uma fila de quadrados compartilha lados: 1 quadrado usa 4; cada novo acrescenta 3. Quantos palitos usam 5 quadrados?',
      o: ['20', '15', '16'],
      hint: 'O primeiro quadrado usa 4 palitos. Cada quadrado novo usa um lado do vizinho.',
      lab: null,
      label: null,
      transfer: false,
      step: 'O primeiro usa 4. Os outros 4 quadrados usam 3 cada: 4 + 4 × 3 = ?',
    },
    {
      i: 4,
      j: 4,
      kind: 'choice',
      t: '4',
      q: 'Uma sequência começa em 2 e dobra a cada passo. Qual é o quarto termo?',
      o: ['16', '8', '32'],
      hint: 'Escreva os números um por um, sempre dobrando. O primeiro é 2.',
      lab: null,
      label: null,
      transfer: false,
      step: '2, 4, 8, ... Dobre mais uma vez.',
    },
    {
      i: 4,
      j: 5,
      kind: 'choice',
      t: '4',
      q: 'Uma máquina soma 5 ao número recebido. Sua saída foi 17. Qual era a entrada?',
      o: ['22', '85', '12'],
      hint: 'A máquina somou 5 e saiu 17. O que desfaz “somar 5”?',
      lab: null,
      label: null,
      transfer: false,
      step: '17 − 5 = ?',
    },
    {
      i: 17,
      j: 0,
      kind: 'lab',
      t: '17',
      q: 'A sequência começa em 2 e soma 2 a cada posição. Escolha outra posição. Que número fica nela?',
      o: [],
      hint: null,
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
      label: 'Número dessa posição',
      transfer: false,
    },
    {
      i: 17,
      j: 0,
      kind: 'lab',
      t: '17',
      q: 'Agora a sequência começa em 3 e soma 3. Escolha outra posição. Que número fica nela?',
      o: [],
      hint: null,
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
      label: 'Número dessa posição',
      transfer: true,
    },
    {
      i: 126,
      j: 0,
      kind: 'numeric',
      t: 'igualdade',
      q: '4+□=9. Qual é o número escondido?',
      o: [],
      hint: 'Tire 4 dos dois pratos da balança. O que sobra no outro?',
      lab: null,
      label: null,
      transfer: false,
      step: '9 − 4 = ?',
    },
    {
      i: 127,
      j: 0,
      kind: 'numeric',
      t: 'igualdade',
      q: '5+□=11. Qual é o número escondido?',
      o: [],
      hint: 'Tire 5 dos dois pratos da balança. O que sobra no outro?',
      lab: null,
      label: null,
      transfer: false,
      step: '11 − 5 = ?',
    },
    {
      i: 128,
      j: 0,
      kind: 'numeric',
      t: 'igualdade',
      q: '6+□=9. Qual é o número escondido?',
      o: [],
      hint: 'Tire 6 dos dois pratos da balança. O que sobra no outro?',
      lab: null,
      label: null,
      transfer: false,
      step: '9 − 6 = ?',
    },
    {
      i: 129,
      j: 0,
      kind: 'numeric',
      t: 'igualdade',
      q: '2+□=6. Qual é o número escondido?',
      o: [],
      hint: 'Tire 2 dos dois pratos da balança. O que sobra no outro?',
      lab: null,
      label: null,
      transfer: false,
      step: '6 − 2 = ?',
    },
    {
      i: 61,
      j: 0,
      kind: 'numeric',
      t: 'equacao',
      q: 'Resolva 3x+4=19.',
      o: [],
      hint: '3x quer dizer 3 vezes x. Tire 4 dos dois lados da balança.',
      lab: null,
      label: null,
      transfer: false,
      step: '19 − 4 = 15. Então 3x = 15. Divida por 3.',
    },
    {
      i: 62,
      j: 0,
      kind: 'numeric',
      t: 'equacao',
      q: 'Resolva 3x+5=23.',
      o: [],
      hint: '3x quer dizer 3 vezes x. Tire 5 dos dois lados da balança.',
      lab: null,
      label: null,
      transfer: false,
      step: '23 − 5 = 18. Então 3x = 18. Divida por 3.',
    },
    {
      i: 63,
      j: 0,
      kind: 'numeric',
      t: 'equacao',
      q: 'Resolva 3x+6=15.',
      o: [],
      hint: '3x quer dizer 3 vezes x. Tire 6 dos dois lados da balança.',
      lab: null,
      label: null,
      transfer: false,
      step: '15 − 6 = 9. Então 3x = 9. Divida por 3.',
    },
    {
      i: 64,
      j: 0,
      kind: 'numeric',
      t: 'equacao',
      q: 'Resolva 3x+2=14.',
      o: [],
      hint: '3x quer dizer 3 vezes x. Tire 2 dos dois lados da balança.',
      lab: null,
      label: null,
      transfer: false,
      step: '14 − 2 = 12. Então 3x = 12. Divida por 3.',
    },
    {
      i: 114,
      j: 0,
      kind: 'numeric',
      t: 'quadrados-magicos',
      q: 'Neste quadrado mágico, toda linha, toda coluna e toda diagonal soma 15. Na primeira linha já estão 8 e 1. Que número falta?',
      o: [],
      hint: 'Some 8 e 1, que já estão na linha. Quanto falta para chegar a 15?',
      lab: null,
      label: null,
      transfer: false,
      step: '8 + 1 = 9. Agora 15 − 9 = ?',
    },
    {
      i: 115,
      j: 0,
      kind: 'numeric',
      t: 'quadrados-magicos',
      q: 'Neste quadrado mágico, toda linha, toda coluna e toda diagonal soma 18. Na primeira linha já estão 9 e 2. Que número falta?',
      o: [],
      hint: 'Some 9 e 2, que já estão na linha. Quanto falta para chegar a 18?',
      lab: null,
      label: null,
      transfer: false,
      step: '9 + 2 = 11. Agora 18 − 11 = ?',
    },
    {
      i: 116,
      j: 0,
      kind: 'numeric',
      t: 'quadrados-magicos',
      q: 'Neste quadrado mágico, toda linha, toda coluna e toda diagonal soma 21. Na primeira linha já estão 10 e 3. Que número falta?',
      o: [],
      hint: 'Some 10 e 3, que já estão na linha. Quanto falta para chegar a 21?',
      lab: null,
      label: null,
      transfer: false,
      step: '10 + 3 = 13. Agora 21 − 13 = ?',
    },
    {
      i: 117,
      j: 0,
      kind: 'numeric',
      t: 'quadrados-magicos',
      q: 'Neste quadrado mágico, toda linha, toda coluna e toda diagonal soma 24. Na primeira linha já estão 11 e 4. Que número falta?',
      o: [],
      hint: 'Some 11 e 4, que já estão na linha. Quanto falta para chegar a 24?',
      lab: null,
      label: null,
      transfer: false,
      step: '11 + 4 = 15. Agora 24 − 15 = ?',
    },
    {
      i: 118,
      j: 0,
      kind: 'numeric',
      t: 'algoritmos',
      q: 'Uma máquina dobra a entrada e soma 5. Qual saída produz a entrada 4?',
      o: [],
      hint: 'Faça na ordem da máquina: primeiro dobre, depois some.',
      lab: null,
      label: null,
      transfer: false,
      step: '2 × 4 = 8. Agora some 5.',
    },
    {
      i: 119,
      j: 0,
      kind: 'numeric',
      t: 'algoritmos',
      q: 'Uma máquina dobra a entrada e soma 6. Qual saída produz a entrada 5?',
      o: [],
      hint: 'Faça na ordem da máquina: primeiro dobre, depois some.',
      lab: null,
      label: null,
      transfer: false,
      step: '2 × 5 = 10. Agora some 6.',
    },
    {
      i: 120,
      j: 0,
      kind: 'numeric',
      t: 'algoritmos',
      q: 'Uma máquina dobra a entrada e soma 3. Qual saída produz a entrada 6?',
      o: [],
      hint: 'Faça na ordem da máquina: primeiro dobre, depois some.',
      lab: null,
      label: null,
      transfer: false,
      step: '2 × 6 = 12. Agora some 3.',
    },
    {
      i: 121,
      j: 0,
      kind: 'numeric',
      t: 'algoritmos',
      q: 'Uma máquina dobra a entrada e soma 4. Qual saída produz a entrada 2?',
      o: [],
      hint: 'Faça na ordem da máquina: primeiro dobre, depois some.',
      lab: null,
      label: null,
      transfer: false,
      step: '2 × 2 = 4. Agora some 4.',
    },
    {
      i: 130,
      j: 0,
      kind: 'numeric',
      t: 'fila',
      q: 'Há 14 pessoas em fila. Uma está em terceiro lugar da esquerda. Quantas estão antes dela?',
      o: [],
      hint: 'Quem está na frente da pessoa? Conte só esses.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Ela é a 3ª. Conte a 1ª e a 2ª pessoa.',
    },
    {
      i: 131,
      j: 0,
      kind: 'numeric',
      t: 'fila',
      q: 'Há 15 pessoas em fila. Uma está em terceiro lugar da esquerda. Quantas estão antes dela?',
      o: [],
      hint: 'Quem está na frente da pessoa? Conte só esses.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Ela é a 3ª. Conte a 1ª e a 2ª pessoa.',
    },
    {
      i: 132,
      j: 0,
      kind: 'numeric',
      t: 'fila',
      q: 'Há 16 pessoas em fila. Uma está em terceiro lugar da esquerda. Quantas estão antes dela?',
      o: [],
      hint: 'Quem está na frente da pessoa? Conte só esses.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Ela é a 3ª. Conte a 1ª e a 2ª pessoa.',
    },
    {
      i: 133,
      j: 0,
      kind: 'numeric',
      t: 'fila',
      q: 'Há 12 pessoas em fila. Uma está em terceiro lugar da esquerda. Quantas estão antes dela?',
      o: [],
      hint: 'Quem está na frente da pessoa? Conte só esses.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Ela é a 3ª. Conte a 1ª e a 2ª pessoa.',
    },
    {
      i: 93,
      j: 0,
      kind: 'justification',
      t: 'logica',
      q: 'Todos os cartões triangulares têm listras. Este cartão é triangular. O que dá para concluir? Conte por quê.',
      o: [],
      e: 'O cartão tem listras. A regra vale para todos os triangulares, e este é triangular. Se ele não tivesse listras, a regra seria falsa.',
      hint: 'Leia a regra: todos os cartões triangulares têm listras. Este cartão é triangular?',
      lab: null,
      label: null,
      transfer: false,
      step: 'O cartão faz parte de “todos os triangulares”. O que a regra diz sobre eles?',
      rubric: [
        'Usei a regra que vale para todos os triangulares.',
        'Terminei com uma frase sobre este cartão.',
      ],
      ask: {
        q: 'O cartão tem listras?',
        o: ['Sim, com certeza', 'Talvez', 'Não'],
        a: 'Sim, com certeza',
        r: {
          Talvez: 'A regra diz “todos os triangulares”. Este cartão é triangular.',
          Não: 'Um triangular sem listras quebraria a regra.',
        },
        e: 'A regra vale para todos os triangulares.',
        h: 'O cartão faz parte de “todos os triangulares”. O que a regra diz sobre eles?',
      },
    },
    {
      i: 77,
      j: 0,
      kind: 'numeric',
      t: 'coordenadas',
      q: 'O ponto (4,5) anda três unidades para a direita. Qual fica sendo sua coordenada horizontal?',
      o: [],
      hint: 'Andar para a direita muda só o primeiro número, a posição horizontal.',
      lab: null,
      label: null,
      transfer: false,
      step: '4 + 3 = ?',
    },
    {
      i: 78,
      j: 0,
      kind: 'numeric',
      t: 'coordenadas',
      q: 'O ponto (5,6) anda três unidades para a direita. Qual fica sendo sua coordenada horizontal?',
      o: [],
      hint: 'Andar para a direita muda só o primeiro número, a posição horizontal.',
      lab: null,
      label: null,
      transfer: false,
      step: '5 + 3 = ?',
    },
    {
      i: 79,
      j: 0,
      kind: 'numeric',
      t: 'coordenadas',
      q: 'O ponto (6,3) anda três unidades para a direita. Qual fica sendo sua coordenada horizontal?',
      o: [],
      hint: 'Andar para a direita muda só o primeiro número, a posição horizontal.',
      lab: null,
      label: null,
      transfer: false,
      step: '6 + 3 = ?',
    },
    {
      i: 80,
      j: 0,
      kind: 'numeric',
      t: 'coordenadas',
      q: 'O ponto (2,4) anda três unidades para a direita. Qual fica sendo sua coordenada horizontal?',
      o: [],
      hint: 'Andar para a direita muda só o primeiro número, a posição horizontal.',
      lab: null,
      label: null,
      transfer: false,
      step: '2 + 3 = ?',
    },
    {
      i: 13,
      j: 0,
      kind: 'lab',
      t: '13',
      q: 'Ande com a figura para o lado e para cima ou para baixo. Qual é o novo x, a posição na horizontal?',
      o: [],
      hint: null,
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
      label: 'Novo x',
      transfer: false,
    },
    {
      i: 13,
      j: 0,
      kind: 'lab',
      t: '13',
      q: 'Ande com esta figura também. Qual é o novo x, a posição na horizontal?',
      o: [],
      hint: null,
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
      label: 'Novo x',
      transfer: true,
    },
    {
      i: 85,
      j: 0,
      kind: 'numeric',
      t: 'caminhos',
      q: 'Um trajeto tem 3 passos para a direita e 2 para cima, sem voltas. Quantos passos tem?',
      o: [],
      hint: 'Cada passo conta 1, para o lado ou para cima.',
      lab: null,
      label: null,
      transfer: false,
      step: '3 + 2 = ?',
    },
    {
      i: 86,
      j: 0,
      kind: 'numeric',
      t: 'caminhos',
      q: 'Um trajeto tem 4 passos para a direita e 2 para cima, sem voltas. Quantos passos tem?',
      o: [],
      hint: 'Cada passo conta 1, para o lado ou para cima.',
      lab: null,
      label: null,
      transfer: false,
      step: '4 + 2 = ?',
    },
    {
      i: 87,
      j: 0,
      kind: 'numeric',
      t: 'caminhos',
      q: 'Um trajeto tem 2 passos para a direita e 2 para cima, sem voltas. Quantos passos tem?',
      o: [],
      hint: 'Cada passo conta 1, para o lado ou para cima.',
      lab: null,
      label: null,
      transfer: false,
      step: '2 + 2 = ?',
    },
    {
      i: 15,
      j: 0,
      kind: 'lab',
      t: '15',
      q: 'Você começa olhando para o Norte. Faça pelo menos dois giros. Para que direção você olha no fim?',
      o: [],
      hint: null,
      lab: {
        start: { x: 0, y: 0 },
        target: { x: 2, y: 2 },
        commands: [],
        obstacles: [],
        heading: 0,
        unit: 2,
        horizontalAxis: 'x',
        recorded: [],
      },
      label: 'Direção no fim',
      transfer: false,
    },
    {
      i: 15,
      j: 0,
      kind: 'lab',
      t: '15',
      q: 'Agora você começa olhando para o Leste. Faça pelo menos dois giros. Para que direção você olha no fim?',
      o: [],
      hint: null,
      lab: {
        start: { x: 0, y: 0 },
        target: { x: 3, y: 2 },
        commands: [],
        obstacles: [],
        heading: 1,
        unit: 3,
        horizontalAxis: 'x',
        recorded: [],
      },
      label: 'Direção no fim',
      transfer: true,
    },
    {
      i: 16,
      j: 0,
      kind: 'lab',
      t: '16',
      q: 'Faça um caminho de A até B. O quadro mostra quantos metros tem cada passo. Quantos metros tem o seu caminho?',
      o: [],
      hint: null,
      lab: {
        start: { x: 0, y: 0 },
        target: { x: 2, y: 2 },
        commands: [],
        obstacles: [],
        heading: 0,
        unit: 2,
        horizontalAxis: 'x',
        recorded: [],
      },
      label: 'Metros do caminho',
      transfer: false,
    },
    {
      i: 16,
      j: 0,
      kind: 'lab',
      t: '16',
      q: 'Agora o passo tem outra medida. Faça um caminho de A até B. Quantos metros tem o seu caminho?',
      o: [],
      hint: null,
      lab: {
        start: { x: 0, y: 0 },
        target: { x: 3, y: 2 },
        commands: [],
        obstacles: [],
        heading: 1,
        unit: 3,
        horizontalAxis: 'x',
        recorded: [],
      },
      label: 'Metros do caminho',
      transfer: true,
    },
    {
      i: 33,
      j: 0,
      kind: 'numeric',
      t: 'perimetro',
      q: 'Um retângulo tem lados 4 cm e 5 cm. Qual é o perímetro?',
      o: [],
      hint: 'O perímetro é a volta inteira. Some os quatro lados.',
      lab: null,
      label: null,
      transfer: false,
      step: '4 + 5 = 9. A volta tem isso duas vezes: 2 × 9 = ?',
    },
    {
      i: 34,
      j: 0,
      kind: 'numeric',
      t: 'perimetro',
      q: 'Um retângulo tem lados 5 cm e 6 cm. Qual é o perímetro?',
      o: [],
      hint: 'O perímetro é a volta inteira. Some os quatro lados.',
      lab: null,
      label: null,
      transfer: false,
      step: '5 + 6 = 11. A volta tem isso duas vezes: 2 × 11 = ?',
    },
    {
      i: 35,
      j: 0,
      kind: 'numeric',
      t: 'perimetro',
      q: 'Um retângulo tem lados 6 cm e 3 cm. Qual é o perímetro?',
      o: [],
      hint: 'O perímetro é a volta inteira. Some os quatro lados.',
      lab: null,
      label: null,
      transfer: false,
      step: '6 + 3 = 9. A volta tem isso duas vezes: 2 × 9 = ?',
    },
    {
      i: 36,
      j: 0,
      kind: 'numeric',
      t: 'perimetro',
      q: 'Um retângulo tem lados 2 cm e 4 cm. Qual é o perímetro?',
      o: [],
      hint: 'O perímetro é a volta inteira. Some os quatro lados.',
      lab: null,
      label: null,
      transfer: false,
      step: '2 + 4 = 6. A volta tem isso duas vezes: 2 × 6 = ?',
    },
    {
      i: 37,
      j: 0,
      kind: 'numeric',
      t: 'area',
      q: 'Um retângulo tem 4 linhas e 5 colunas de quadradinhos. Quantos quadradinhos formam a área dele?',
      o: [],
      hint: 'São 4 linhas, e cada linha tem 5 quadradinhos.',
      lab: null,
      label: null,
      transfer: false,
      step: '4 × 5 = ?',
    },
    {
      i: 38,
      j: 0,
      kind: 'numeric',
      t: 'area',
      q: 'Um retângulo tem 5 linhas e 6 colunas de quadradinhos. Quantos quadradinhos formam a área dele?',
      o: [],
      hint: 'São 5 linhas, e cada linha tem 6 quadradinhos.',
      lab: null,
      label: null,
      transfer: false,
      step: '5 × 6 = ?',
    },
    {
      i: 39,
      j: 0,
      kind: 'numeric',
      t: 'area',
      q: 'Um retângulo tem 6 linhas e 3 colunas de quadradinhos. Quantos quadradinhos formam a área dele?',
      o: [],
      hint: 'São 6 linhas, e cada linha tem 3 quadradinhos.',
      lab: null,
      label: null,
      transfer: false,
      step: '6 × 3 = ?',
    },
    {
      i: 40,
      j: 0,
      kind: 'numeric',
      t: 'area',
      q: 'Um retângulo tem 2 linhas e 4 colunas de quadradinhos. Quantos quadradinhos formam a área dele?',
      o: [],
      hint: 'São 2 linhas, e cada linha tem 4 quadradinhos.',
      lab: null,
      label: null,
      transfer: false,
      step: '2 × 4 = ?',
    },
    {
      i: 3,
      j: 0,
      kind: 'numeric',
      t: '3',
      q: 'Um canteiro retangular tem área 84 m² e largura 7 m. Qual é seu comprimento em m?',
      o: [],
      hint: 'A área é o comprimento vezes a largura. 7 vezes quanto dá 84?',
      lab: null,
      label: null,
      transfer: false,
      step: '84 ÷ 7 = ?',
    },
    {
      i: 3,
      j: 1,
      kind: 'numeric',
      t: '3',
      q: 'Uma moldura quadrada usa 148 cm de fita em uma volta. Quanto mede cada lado em cm?',
      o: [],
      hint: 'O quadrado tem 4 lados iguais, e a fita dá a volta inteira.',
      lab: null,
      label: null,
      transfer: false,
      step: '148 ÷ 4 = ?',
    },
    {
      i: 3,
      j: 2,
      kind: 'numeric',
      t: '3',
      q: 'Dois retângulos de áreas 26 e 35 cm² são unidos sem sobreposição. Qual é a área da união em cm²?',
      o: [],
      hint: 'Os retângulos ficam lado a lado, sem um cobrir o outro. Junte as duas áreas.',
      lab: null,
      label: null,
      transfer: false,
      step: '26 + 35 = ?',
    },
    {
      i: 11,
      j: 0,
      kind: 'lab',
      t: '11',
      q: 'Pinte uma figura que não seja um retângulo, com 7 quadradinhos ou mais. Qual é a área dela?',
      o: [],
      hint: null,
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
      label: 'Área em quadradinhos',
      transfer: false,
    },
    {
      i: 11,
      j: 0,
      kind: 'lab',
      t: '11',
      q: 'Pinte outra figura que não seja um retângulo, com 10 quadradinhos ou mais. Qual é a área dela?',
      o: [],
      hint: null,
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
      label: 'Área em quadradinhos',
      transfer: true,
    },
    {
      i: 69,
      j: 0,
      kind: 'numeric',
      t: 'angulos',
      q: 'Um triângulo tem ângulos de 34° e 71°. Quanto mede o terceiro?',
      o: [],
      hint: 'Os três ângulos de um triângulo somam 180°. Some os dois que você já tem.',
      lab: null,
      label: null,
      transfer: false,
      step: '34 + 71 = 105. Agora 180 − 105 = ?',
    },
    {
      i: 70,
      j: 0,
      kind: 'numeric',
      t: 'angulos',
      q: 'Um triângulo tem ângulos de 48° e 95°. Quanto mede o terceiro?',
      o: [],
      hint: 'Os três ângulos de um triângulo somam 180°. Some os dois que você já tem.',
      lab: null,
      label: null,
      transfer: false,
      step: '48 + 95 = 143. Agora 180 − 143 = ?',
    },
    {
      i: 71,
      j: 0,
      kind: 'numeric',
      t: 'angulos',
      q: 'Um triângulo tem ângulos de 25° e 25°. Quanto mede o terceiro?',
      o: [],
      hint: 'Os três ângulos de um triângulo somam 180°. Some os dois que você já tem.',
      lab: null,
      label: null,
      transfer: false,
      step: '25 + 25 = 50. Agora 180 − 50 = ?',
    },
    {
      i: 72,
      j: 0,
      kind: 'numeric',
      t: 'angulos',
      q: 'Um triângulo tem um ângulo reto, de 90°, e outro de 28°. Quanto mede o terceiro?',
      o: [],
      hint: 'O ângulo reto mede 90°. Os três ângulos do triângulo somam 180°.',
      lab: null,
      label: null,
      transfer: false,
      step: '90 + 28 = 118. Agora 180 − 118 = ?',
    },
    {
      i: 110,
      j: 0,
      kind: 'numeric',
      t: 'poligonos',
      q: 'Um polígono convexo tem 7 lados. Em quantos triângulos ele se divide ao traçar todas as diagonais a partir de um vértice?',
      o: [],
      hint: 'Fique em um vértice só. Ligue esse vértice a cada um que não é vizinho dele.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Saem 4 diagonais. Conte os triângulos: há um a mais que as diagonais.',
    },
    {
      i: 111,
      j: 0,
      kind: 'numeric',
      t: 'poligonos',
      q: 'Um polígono convexo tem 8 lados. Em quantos triângulos ele se divide ao traçar todas as diagonais a partir de um vértice?',
      o: [],
      hint: 'Fique em um vértice só. Ligue esse vértice a cada um que não é vizinho dele.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Saem 5 diagonais. Conte os triângulos: há um a mais que as diagonais.',
    },
    {
      i: 112,
      j: 0,
      kind: 'numeric',
      t: 'poligonos',
      q: 'Um polígono convexo tem 9 lados. Em quantos triângulos ele se divide ao traçar todas as diagonais a partir de um vértice?',
      o: [],
      hint: 'Fique em um vértice só. Ligue esse vértice a cada um que não é vizinho dele.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Saem 6 diagonais. Conte os triângulos: há um a mais que as diagonais.',
    },
    {
      i: 113,
      j: 0,
      kind: 'numeric',
      t: 'poligonos',
      q: 'Um polígono convexo tem 5 lados. Em quantos triângulos ele se divide ao traçar todas as diagonais a partir de um vértice?',
      o: [],
      hint: 'Fique em um vértice só. Ligue esse vértice a cada um que não é vizinho dele.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Saem 2 diagonais. Conte os triângulos: há um a mais que as diagonais.',
    },
    {
      i: 73,
      j: 0,
      kind: 'numeric',
      t: 'circulo',
      q: 'Qual é a área dividida por π de um círculo de raio 4?',
      o: [],
      hint: 'A área do círculo é π × raio × raio. Tirando o π, o que sobra?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Raio × raio: 4 × 4 = ?',
    },
    {
      i: 74,
      j: 0,
      kind: 'numeric',
      t: 'circulo',
      q: 'Qual é a área dividida por π de um círculo de raio 5?',
      o: [],
      hint: 'A área do círculo é π × raio × raio. Tirando o π, o que sobra?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Raio × raio: 5 × 5 = ?',
    },
    {
      i: 75,
      j: 0,
      kind: 'numeric',
      t: 'circulo',
      q: 'Qual é a área dividida por π de um círculo de raio 6?',
      o: [],
      hint: 'A área do círculo é π × raio × raio. Tirando o π, o que sobra?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Raio × raio: 6 × 6 = ?',
    },
    {
      i: 76,
      j: 0,
      kind: 'numeric',
      t: 'circulo',
      q: 'Qual é a área dividida por π de um círculo de raio 2?',
      o: [],
      hint: 'A área do círculo é π × raio × raio. Tirando o π, o que sobra?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Raio × raio: 2 × 2 = ?',
    },
    {
      i: 6,
      j: 0,
      kind: 'choice',
      t: '6',
      q: 'Um ponto está 3 quadradinhos à esquerda de um eixo vertical. Sua imagem refletida fica a quantos quadradinhos à direita?',
      o: ['3', '0', '6'],
      hint: 'O reflexo fica à mesma distância do espelho, do outro lado.',
      lab: null,
      label: null,
      transfer: false,
      step: 'O ponto está a 3 quadradinhos do eixo. Conte essa distância do outro lado.',
    },
    {
      i: 6,
      j: 1,
      kind: 'choice',
      t: '6',
      q: 'Um ponto está 3 quadradinhos à esquerda de um eixo vertical e é refletido nesse eixo. O ponto e sua imagem estão separados por quantos quadradinhos?',
      o: ['9', '3', '6'],
      hint: 'Conte do ponto até o eixo e depois do eixo até o reflexo.',
      lab: null,
      label: null,
      transfer: false,
      step: '3 + 3 = ?',
    },
    {
      i: 6,
      j: 2,
      kind: 'choice',
      t: '6',
      q: 'Quantos eixos de simetria tem um quadrado?',
      o: ['2', '8', '4'],
      hint: 'Dobre o quadrado pela metade dos lados. Depois tente dobrar pelas pontas.',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 2 eixos pelo meio dos lados e mais os que passam pelas pontas. Quantos passam pelas pontas?',
    },
    {
      i: 6,
      j: 3,
      kind: 'choice',
      t: '6',
      q: 'Quantos eixos de simetria tem um retângulo de lados 3 e 5?',
      o: ['4', '0', '2'],
      hint: 'Dobre em cada linha. As duas metades se cobrem certinho?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Pela diagonal, um lado de 3 cai em cima de um lado de 5. Conte só as linhas que funcionam.',
    },
    {
      i: 6,
      j: 4,
      kind: 'choice',
      t: '6',
      q: 'Uma seta aponta para cima. Após meia-volta, para onde aponta?',
      o: ['Para baixo', 'Para a direita', 'Para cima'],
      hint: 'Uma volta inteira volta para cima. Meia-volta é a metade disso.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Um quarto de volta leva a seta para a direita. Gire mais um quarto.',
    },
    {
      i: 6,
      j: 5,
      kind: 'choice',
      t: '6',
      q: 'Uma peça ocupa 7 quadradinhos. Quantos ocupa depois de ser refletida, sem deformação?',
      o: ['7', '14', '4'],
      hint: 'O espelho muda a posição da peça. Ele muda o tamanho?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Conte os quadradinhos da peça no espelho.',
    },
    {
      i: 12,
      j: 0,
      kind: 'lab',
      t: '12',
      q: 'Leve o ponto para outro lugar. A quantos passos do espelho fica o reflexo?',
      o: [],
      hint: null,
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
      label: 'Passos do espelho até o reflexo',
      transfer: false,
    },
    {
      i: 12,
      j: 0,
      kind: 'lab',
      t: '12',
      q: 'Leve este ponto para outro lugar. A quantos passos do espelho fica o reflexo?',
      o: [],
      hint: null,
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
      label: 'Passos do espelho até o reflexo',
      transfer: true,
    },
    {
      i: 14,
      j: 0,
      kind: 'lab',
      t: '14',
      q: 'Leve o ponto para outro lugar, com o espelho vertical. Que número troca de sinal no reflexo: o x ou o y?',
      o: [],
      hint: null,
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
      label: 'Número que troca de sinal',
      transfer: false,
    },
    {
      i: 14,
      j: 0,
      kind: 'lab',
      t: '14',
      q: 'Agora escolha o espelho horizontal. Que número troca de sinal no reflexo: o x ou o y?',
      o: [],
      hint: null,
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
      label: 'Número que troca de sinal',
      transfer: true,
    },
    {
      i: 5,
      j: 0,
      kind: 'choice',
      t: '5',
      q: 'Um saco tem 3 fichas verdes e 2 amarelas, iguais ao toque. Qual é a chance de sortear uma verde?',
      o: ['3/5', '3/2', '2/5'],
      hint: 'Conte as fichas verdes. Depois conte todas as fichas do saco.',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 3 verdes. No saco há 3 + 2 fichas. Escreva 3 sobre o total.',
    },
    {
      i: 5,
      j: 1,
      kind: 'choice',
      t: '5',
      q: 'Um dado comum e equilibrado tem faces de 1 a 6. Qual é a chance de sair um número par?',
      o: ['1/3', '2/3', '1/2'],
      hint: 'Quais faces do dado são pares? Conte.',
      lab: null,
      label: null,
      transfer: false,
      step: 'As pares são 2, 4 e 6: são 3 em 6 faces. Simplifique 3/6.',
    },
    {
      i: 5,
      j: 2,
      kind: 'choice',
      t: '5',
      q: 'Um dado comum e equilibrado tem faces numeradas de 1 a 6. Qual é a chance de sair um número maior que 6?',
      o: ['1', '1/6', '0'],
      hint: 'Procure no dado uma face maior que 6. Existe?',
      lab: null,
      label: null,
      transfer: false,
      step: 'São 0 faces em 6. Quanto é 0 ÷ 6?',
    },
    {
      i: 5,
      j: 3,
      kind: 'choice',
      t: '5',
      q: 'Uma caixa só contém bolas azuis. Qual é a chance de uma bola sorteada ser azul?',
      o: ['0', '1/2', '1'],
      hint: 'Existe bola de outra cor na caixa?',
      lab: null,
      label: null,
      transfer: false,
      step: 'Todas as bolas são azuis. A chance é “todas” sobre “todas”.',
    },
    {
      i: 5,
      j: 4,
      kind: 'choice',
      t: '5',
      q: 'Uma roleta tem 8 setores de mesma área; 2 dão um prêmio. Qual é a chance de não ganhar?',
      o: ['1/4', '1/2', '3/4'],
      hint: 'Conte os setores que não dão prêmio.',
      lab: null,
      label: null,
      transfer: false,
      step: '8 − 2 = 6 setores sem prêmio. Simplifique 6/8.',
    },
    {
      i: 5,
      j: 5,
      kind: 'choice',
      t: '5',
      q: 'Qual saco oferece maior chance de ficha vermelha: A com 2 vermelhas em 4, ou B com 3 vermelhas em 8?',
      o: ['A', 'B', 'Chances iguais'],
      hint: 'Compare a parte vermelha de cada saco, não só a quantidade.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Em A são 2 em 4, ou 4 em 8. Em B são 3 em 8. Qual parte é maior?',
    },
    {
      i: 19,
      j: 0,
      kind: 'lab',
      t: '19',
      q: 'Uma ficha é tirada sem olhar. Todas têm a mesma chance de sair. Mude a quantidade de fichas vermelhas. Qual é a chance de sair vermelha?',
      o: [],
      hint: null,
      lab: {
        red: 2,
        blue: 3,
        replacement: true,
        trials: 0,
        seed: 1837,
        prizeCents: 1000,
        ticketCents: 100,
      },
      label: 'Chance de sair vermelha',
      transfer: false,
    },
    {
      i: 19,
      j: 0,
      kind: 'lab',
      t: '19',
      q: 'Nesta urna, mude outra vez as fichas vermelhas. Todas têm a mesma chance de sair. Qual é a chance de sair vermelha?',
      o: [],
      hint: null,
      lab: {
        red: 3,
        blue: 2,
        replacement: false,
        trials: 0,
        seed: 2808,
        prizeCents: 1200,
        ticketCents: 150,
      },
      label: 'Chance de sair vermelha',
      transfer: true,
    },
    {
      i: 88,
      j: 0,
      kind: 'numeric',
      t: 'probabilidade',
      q: 'Uma urna tem 4 peças A e 5 peças B, todas com igual chance de retirada. Qual é a chance de A, como fração?',
      o: [],
      hint: 'Embaixo da fração vai o total de peças da urna: A e B juntas.',
      lab: null,
      label: null,
      transfer: false,
      step: 'No total são 4 + 5 = 9 peças. 4 delas são A. Escreva a fração.',
    },
    {
      i: 89,
      j: 0,
      kind: 'numeric',
      t: 'probabilidade',
      q: 'Uma urna tem 5 peças A e 6 peças B, todas com igual chance de retirada. Qual é a chance de A, como fração?',
      o: [],
      hint: 'Embaixo da fração vai o total de peças da urna: A e B juntas.',
      lab: null,
      label: null,
      transfer: false,
      step: 'No total são 5 + 6 = 11 peças. 5 delas são A. Escreva a fração.',
    },
    {
      i: 90,
      j: 0,
      kind: 'numeric',
      t: 'probabilidade',
      q: 'Uma urna tem 6 peças A e 3 peças B, todas com igual chance de retirada. Qual é a chance de A, como fração?',
      o: [],
      hint: 'Embaixo da fração vai o total de peças da urna: A e B juntas.',
      lab: null,
      label: null,
      transfer: false,
      step: 'No total são 6 + 3 = 9 peças. 6 delas são A. Escreva a fração.',
    },
    {
      i: 91,
      j: 0,
      kind: 'numeric',
      t: 'probabilidade',
      q: 'Uma urna tem 2 peças A e 4 peças B, todas com igual chance de retirada. Qual é a chance de A, como fração?',
      o: [],
      hint: 'Embaixo da fração vai o total de peças da urna: A e B juntas.',
      lab: null,
      label: null,
      transfer: false,
      step: 'No total são 2 + 4 = 6 peças. 2 delas são A. Escreva a fração.',
    },
    {
      i: 94,
      j: 0,
      kind: 'numeric',
      t: 'dados',
      q: 'Cada pessoa votou uma vez: 4 em futebol, 5 em vôlei e 3 em natação. Quantas pessoas votaram?',
      o: [],
      hint: 'Cada pessoa votou uma vez. Junte os votos das três colunas.',
      lab: null,
      label: null,
      transfer: false,
      step: '4 + 5 = 9. Agora some 3.',
    },
    {
      i: 95,
      j: 0,
      kind: 'numeric',
      t: 'dados',
      q: 'Cada pessoa votou uma vez: 5 em ação, 6 em aventura e 3 em comédia. Quantas pessoas votaram?',
      o: [],
      hint: 'Cada pessoa votou uma vez. Junte os votos das três colunas.',
      lab: null,
      label: null,
      transfer: false,
      step: '5 + 6 = 11. Agora some 3.',
    },
    {
      i: 96,
      j: 0,
      kind: 'numeric',
      t: 'dados',
      q: 'Cada pessoa votou uma vez: 6 em banana, 3 em uva e 3 em manga. Quantas pessoas votaram?',
      o: [],
      hint: 'Cada pessoa votou uma vez. Junte os votos das três colunas.',
      lab: null,
      label: null,
      transfer: false,
      step: '6 + 3 = 9. Agora some 3.',
    },
    {
      i: 97,
      j: 0,
      kind: 'numeric',
      t: 'dados',
      q: 'Cada pessoa votou uma vez: 2 em gato, 4 em cachorro e 3 em peixe. Quantas pessoas votaram?',
      o: [],
      hint: 'Cada pessoa votou uma vez. Junte os votos das três colunas.',
      lab: null,
      label: null,
      transfer: false,
      step: '2 + 4 = 6. Agora some 3.',
    },
    {
      i: 20,
      j: 0,
      kind: 'lab',
      t: '20',
      q: 'Os dois dados foram lançados 30 vezes. Toque em todas as vezes em que a soma deu 7. Em que fração dos lançamentos isso aconteceu?',
      o: [],
      hint: null,
      lab: { faces: 6, sum: 7, face: 4, trials: 30, seed: 1879 },
      label: 'Fração dos lançamentos',
      transfer: false,
    },
    {
      i: 20,
      j: 0,
      kind: 'lab',
      t: '20',
      q: 'Agora são 36 lançamentos. Toque em todas as vezes em que a soma deu 8. Em que fração dos lançamentos isso aconteceu?',
      o: [],
      hint: null,
      lab: { faces: 6, sum: 8, face: 3, trials: 36, seed: 1976 },
      label: 'Fração dos lançamentos',
      transfer: true,
    },
    {
      i: 41,
      j: 0,
      kind: 'numeric',
      t: 'cubos',
      q: 'Um bloco tem 4 cubinhos de comprimento, 2 de largura e 2 de altura, sem vazios. Quantos cubinhos há?',
      o: [],
      hint: 'Conte os cubinhos de uma camada: 4 de comprimento e 2 de largura.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Uma camada tem 4 × 2 = 8 cubinhos. São 2 camadas: 2 × 8 = ?',
    },
    {
      i: 42,
      j: 0,
      kind: 'numeric',
      t: 'cubos',
      q: 'Um bloco tem 5 cubinhos de comprimento, 2 de largura e 2 de altura, sem vazios. Quantos cubinhos há?',
      o: [],
      hint: 'Conte os cubinhos de uma camada: 5 de comprimento e 2 de largura.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Uma camada tem 5 × 2 = 10 cubinhos. São 2 camadas: 2 × 10 = ?',
    },
    {
      i: 43,
      j: 0,
      kind: 'numeric',
      t: 'cubos',
      q: 'Um bloco tem 6 cubinhos de comprimento, 2 de largura e 2 de altura, sem vazios. Quantos cubinhos há?',
      o: [],
      hint: 'Conte os cubinhos de uma camada: 6 de comprimento e 2 de largura.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Uma camada tem 6 × 2 = 12 cubinhos. São 2 camadas: 2 × 12 = ?',
    },
    {
      i: 44,
      j: 0,
      kind: 'numeric',
      t: 'cubos',
      q: 'Um bloco tem 2 cubinhos de comprimento, 2 de largura e 2 de altura, sem vazios. Quantos cubinhos há?',
      o: [],
      hint: 'Conte os cubinhos de uma camada: 2 de comprimento e 2 de largura.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Uma camada tem 2 × 2 = 4 cubinhos. São 2 camadas: 2 × 4 = ?',
    },
    {
      i: 138,
      j: 0,
      kind: 'numeric',
      t: 'espacial',
      q: 'Um bloco retangular tem dimensões 4, 5 e 2. Qual é seu volume?',
      o: [],
      hint: 'O volume é comprimento × largura × altura. Comece pelos dois primeiros.',
      lab: null,
      label: null,
      transfer: false,
      step: '4 × 5 = 20. Agora 20 × 2 = ?',
    },
    {
      i: 139,
      j: 0,
      kind: 'numeric',
      t: 'espacial',
      q: 'Um bloco retangular tem dimensões 5, 6 e 2. Qual é seu volume?',
      o: [],
      hint: 'O volume é comprimento × largura × altura. Comece pelos dois primeiros.',
      lab: null,
      label: null,
      transfer: false,
      step: '5 × 6 = 30. Agora 30 × 2 = ?',
    },
    {
      i: 140,
      j: 0,
      kind: 'numeric',
      t: 'espacial',
      q: 'Um bloco retangular tem dimensões 6, 3 e 2. Qual é seu volume?',
      o: [],
      hint: 'O volume é comprimento × largura × altura. Comece pelos dois primeiros.',
      lab: null,
      label: null,
      transfer: false,
      step: '6 × 3 = 18. Agora 18 × 2 = ?',
    },
    {
      i: 141,
      j: 0,
      kind: 'numeric',
      t: 'espacial',
      q: 'Um bloco retangular tem dimensões 2, 4 e 2. Qual é seu volume?',
      o: [],
      hint: 'O volume é comprimento × largura × altura. Comece pelos dois primeiros.',
      lab: null,
      label: null,
      transfer: false,
      step: '2 × 4 = 8. Agora 8 × 2 = ?',
    },
    {
      i: 162,
      j: 0,
      kind: 'numeric',
      t: 'oficina-pecas',
      q: 'As três peças têm 5, 6 e 1 cubos. Quantos cubos elas têm ao todo?',
      o: [],
      hint: 'Some os cubos das três peças. Depois confira quantos cabem na caixa.',
      lab: null,
      label: null,
      transfer: false,
      step: '5 + 6 + 1 = ?',
    },
    {
      i: 162,
      j: 1,
      kind: 'pieces',
      t: 'oficina-pecas',
      q: 'Encha a caixa de 12 cubos com as 3 peças. Ela tem dois andares: Base e Topo. Escolha uma peça e toque nas casas que ela ocupa em cada andar.',
      o: [],
      hint: 'Comece pela peça de 6 cubos. Depois encaixe a de 5 e deixe a de 1 para o fim.',
      lab: null,
      label: null,
      transfer: false,
      step: 'Toque em “Ver modelo da peça”. Conte quantos cubos dela ficam na Base e quantos no Topo.',
    },
    {
      i: 162,
      j: 2,
      kind: 'justification',
      t: 'oficina-pecas',
      q: 'Duas construções diferentes podem ter a mesma vista de frente? Dê um exemplo e diga que outra vista mostra a diferença.',
      o: [],
      e: 'Sim. Uma fileira de 2 cubos e duas fileiras de 2, uma atrás da outra, mostram 2 quadrados de frente. Olhando de cima, uma mostra 2 quadrados e a outra mostra 4.',
      hint: 'Imagine uma fileira de dois cubos. Ponha outra igual atrás dela. O que muda de frente?',
      lab: null,
      label: null,
      transfer: false,
      step: 'De frente você vê 2 cubos nos dois casos. Olhe agora de cima.',
      rubric: ['Dei um exemplo de duas construções.', 'Disse que outra vista mostra a diferença.'],
      ask: {
        q: 'Uma construção tem 2 cubos lado a lado. A outra tem mais 2 cubos escondidos atrás desses. De frente, quantos quadrados você vê?',
        o: ['São 2 nas duas', '2 em uma e 4 na outra', 'São 4 nas duas'],
        a: 'São 2 nas duas',
        r: {
          '2 em uma e 4 na outra': 'Os 2 cubos de trás ficam escondidos atrás dos da frente.',
          'São 4 nas duas': 'A primeira construção só tem 2 cubos.',
        },
        e: 'De frente, os cubos de trás ficam escondidos.',
        h: 'Olhe só de frente. Dá para ver um cubo que está atrás de outro?',
      },
    },
  ],
  games = [
    [
      'Fitas e frações',
      [0, 1, 2],
      [3, 4, 5, 6],
      [7, 8, 9],
      'Se a fita dobrar de comprimento e o número de cortes continuar igual, o que muda em cada parte?',
    ],
    [
      'O que falta?',
      [10, 11, 12],
      [13, 14],
      [15, 16, 17],
      'Uma bateria perdeu 1/4 e outra perdeu 2/8. Quando as cargas restantes são iguais?',
    ],
    [
      'Escalas da régua',
      [18, 19, 20],
      [21, 22],
      [23, 24, 25],
      'Como você mostraria meio metro usando centímetros e uma fração de metro?',
    ],
    [
      'Razões e descontos',
      [26, 27, 28],
      [29, 30, 31, 32],
      [33, 34, 35],
      'Um desconto de 25% vale sempre a mesma quantia? Compare duas etiquetas.',
    ],
    [
      'Pares e grupos',
      [36, 37, 38, 39],
      [40, 41, 42, 43],
      [44, 45, 46, 47],
      'Quando faz sentido multiplicar as opções e quando você apenas soma os grupos?',
    ],
    [
      'Casas e trocas',
      [48, 49, 50, 51],
      [52, 53, 54, 55],
      [56, 57, 58, 59],
      'Como uma única troca de posição pode mudar o valor de um algarismo?',
    ],
    [
      'Dividir e decompor',
      [60, 61, 62],
      [63, 64],
      [65, 66, 67],
      'Como a multiplicação permite conferir o quociente e o resto?',
    ],
    [
      'O que sobra?',
      [68, 69, 70, 71],
      [72, 73, 74],
      [75, 76, 77, 78],
      'Tirar dois objetos funciona como tirar quatro para testar a paridade? Por quê?',
    ],
    [
      'Caixas e divisores',
      [79, 80, 81],
      [82, 83],
      [84, 85, 86],
      'Quando é possível fazer grupos iguais sem que sobre uma peça?',
    ],
    [
      'Ciclos e potências',
      [87, 88, 89, 90],
      [91, 92, 93, 94],
      [95, 96, 97, 98],
      'Compare somar dois a cada passo com dobrar. Em que momento as duas previsões se separam?',
    ],
    [
      'Ache a regra',
      [99, 100, 101],
      [102, 103],
      [104, 105, 106],
      'Duas regras podem começar com o mesmo termo? Que teste separaria as duas?',
    ],
    [
      'Balança de valores',
      [107, 108, 109],
      [110, 111],
      [112, 113, 114],
      'Se acrescentar cinco aos dois pratos da balança, o valor escondido muda?',
    ],
    [
      'Máquinas e somas',
      [115, 116, 117],
      [118, 119],
      [120, 121, 122],
      'Como desfazer as duas operações da máquina na ordem certa?',
    ],
    [
      'Pistas e conclusões',
      [123, 124],
      [125],
      [126, 127],
      'Se todo triângulo tem listras, todo cartão listrado precisa ser triangular?',
    ],
    [
      'Pontos no plano',
      [128, 129],
      [130, 131],
      [132, 133],
      'Qual coordenada permanece igual quando você só se desloca na horizontal?',
    ],
    [
      'Rotas e giros',
      [134, 135],
      [136, 137, 138],
      [139, 140],
      'Dois caminhos diferentes podem terminar no mesmo ponto e ter comprimentos diferentes?',
    ],
    [
      'Contorno e área',
      [141, 142, 143, 144],
      [145, 146, 147, 148, 149],
      [150, 151, 152, 153],
      'Desenhe dois retângulos de mesma área. Eles têm o mesmo perímetro?',
    ],
    [
      'Cortes e ângulos',
      [154, 155, 156],
      [157, 158],
      [159, 160, 161],
      'O que acontece com o número de triângulos quando você acrescenta um lado ao polígono?',
    ],
    [
      'Círculos e eixos',
      [162, 163, 164],
      [165, 166, 167, 168],
      [169, 170, 171],
      'Compare os eixos de simetria de um círculo com os de um quadrado.',
    ],
    [
      'Espelhos',
      [172],
      [173, 174],
      [175],
      'Em qual eixo você refletiria uma figura para trocar somente o sinal de y?',
    ],
    [
      'Chance em jogo',
      [176, 177],
      [178, 179],
      [180, 181],
      'Como construir duas roletas com números de setores diferentes e a mesma chance de ganhar?',
    ],
    [
      'Dentro da urna',
      [182, 183],
      [184, 185],
      [186, 187],
      'Dobre as duas quantidades da urna. A chance de cada cor muda?',
    ],
    [
      'Dados e amostras',
      [188, 189],
      [190, 191],
      [192, 193],
      'Se repetir a experiência, a frequência será idêntica? Compare com a chance teórica.',
    ],
    [
      'Camadas de cubos',
      [194, 195, 196],
      [197, 198],
      [199, 200, 201],
      'Dois blocos com a mesma base podem ter volumes diferentes? Mostre como.',
    ],
    [
      'Oficina de peças',
      [202],
      [203],
      [204],
      'Qual informação se perde ao olhar a montagem apenas de frente?',
    ],
  ],
  mapIcons = [
    '\n<svg\n  class="lucide lucide-ruler"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z" />\n  <path d="m14.5 12.5 2-2" />\n  <path d="m11.5 9.5 2-2" />\n  <path d="m8.5 6.5 2-2" />\n  <path d="m17.5 15.5 2-2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-chart-pie"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z" />\n  <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-between-horizontal-start"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="13" height="7" x="8" y="3" rx="1" />\n  <path d="m2 9 3 3-3 3" />\n  <rect width="13" height="7" x="8" y="14" rx="1" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-badge-percent"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76" />\n  <path d="m15 9-6 6" />\n  <path d="M9 9h.01" />\n  <path d="M15 15h.01" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-boxes"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3z" />\n  <path d="m7 16.5-4.74-2.85" />\n  <path d="m7 16.5 5-3" />\n  <path d="M7 16.5v5.17" />\n  <path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5z" />\n  <path d="m17 16.5-5-3" />\n  <path d="m17 16.5 4.74-2.85" />\n  <path d="M17 16.5v5.17" />\n  <path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0z" />\n  <path d="M12 8 7.26 5.15" />\n  <path d="m12 8 4.74-2.85" />\n  <path d="M12 13.5V8" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-calculator"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="16" height="20" x="4" y="2" rx="2" />\n  <line x1="8" x2="16" y1="6" y2="6" />\n  <line x1="16" x2="16" y1="14" y2="18" />\n  <path d="M16 10h.01" />\n  <path d="M12 10h.01" />\n  <path d="M8 10h.01" />\n  <path d="M12 14h.01" />\n  <path d="M8 14h.01" />\n  <path d="M12 18h.01" />\n  <path d="M8 18h.01" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-divide"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <circle cx="12" cy="6" r="1" />\n  <line x1="5" x2="19" y1="12" y2="12" />\n  <circle cx="12" cy="18" r="1" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-binary"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect x="14" y="14" width="4" height="6" rx="2" />\n  <rect x="6" y="4" width="4" height="6" rx="2" />\n  <path d="M6 20h4" />\n  <path d="M14 10h4" />\n  <path d="M6 14h2v6" />\n  <path d="M14 4h2v6" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-package"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" />\n  <path d="M12 22V12" />\n  <polyline points="3.29 7 12 12 20.71 7" />\n  <path d="m7.5 4.27 9 5.15" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-repeat"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="m17 2 4 4-4 4" />\n  <path d="M3 11v-1a4 4 0 0 1 4-4h14" />\n  <path d="m7 22-4-4 4-4" />\n  <path d="M21 13v1a4 4 0 0 1-4 4H3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-workflow"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="8" height="8" x="3" y="3" rx="2" />\n  <path d="M7 11v4a2 2 0 0 0 2 2h4" />\n  <rect width="8" height="8" x="13" y="13" rx="2" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-scale"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 3v18" />\n  <path d="m19 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1" />\n  <path d="m5 8 3 8a5 5 0 0 1-6 0zV7" />\n  <path d="M7 21h10" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-cpu"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12 20v2" />\n  <path d="M12 2v2" />\n  <path d="M17 20v2" />\n  <path d="M17 2v2" />\n  <path d="M2 12h2" />\n  <path d="M2 17h2" />\n  <path d="M2 7h2" />\n  <path d="M20 12h2" />\n  <path d="M20 17h2" />\n  <path d="M20 7h2" />\n  <path d="M7 20v2" />\n  <path d="M7 2v2" />\n  <rect x="4" y="4" width="16" height="16" rx="2" />\n  <rect x="8" y="8" width="8" height="8" rx="1" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-list-checks"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M13 5h8" />\n  <path d="M13 12h8" />\n  <path d="M13 19h8" />\n  <path d="m3 17 2 2 4-4" />\n  <path d="m3 7 2 2 4-4" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-axis-3d"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M13.5 10.5 15 9" />\n  <path d="M4 4v15a1 1 0 0 0 1 1h15" />\n  <path d="M4.293 19.707 6 18" />\n  <path d="m9 15 1.5-1.5" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-route"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M9 5h8.5a1 1 0 0 1 0 7h-11a1 1 0 0 0 0 7H15" />\n  <circle cx="18" cy="19" r="3" />\n  <circle cx="6" cy="5" r="3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-grid-3x3"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="18" height="18" x="3" y="3" rx="2" />\n  <path d="M3 9h18" />\n  <path d="M3 15h18" />\n  <path d="M9 3v18" />\n  <path d="M15 3v18" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-triangle"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M13.73 4a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-circle-dashed"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M10.1 2.182a10 10 0 0 1 3.8 0" />\n  <path d="M13.9 21.818a10 10 0 0 1-3.8 0" />\n  <path d="M17.609 3.721a10 10 0 0 1 2.69 2.7" />\n  <path d="M2.182 13.9a10 10 0 0 1 0-3.8" />\n  <path d="M20.279 17.609a10 10 0 0 1-2.7 2.69" />\n  <path d="M21.818 10.1a10 10 0 0 1 0 3.8" />\n  <path d="M3.721 6.391a10 10 0 0 1 2.7-2.69" />\n  <path d="M6.391 20.279a10 10 0 0 1-2.69-2.7" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-flip-horizontal-2"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M10 12H8" />\n  <path d="M16 12h-2" />\n  <path d="M22 12h-2" />\n  <path d="M4 12H2" />\n  <path d="M7.298 20.288A1 1 0 0 0 8 22h8a1 1 0 0 0 .703-1.712l-3.991-3.99a1 1 0 0 0-1.424-.001z" />\n  <path d="M7.298 3.712A1 1 0 0 1 8 2h8a1 1 0 0 1 .703 1.712l-3.991 3.99a1 1 0 0 1-1.424.001z" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-dice-5"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />\n  <path d="M16 8h.01" />\n  <path d="M8 8h.01" />\n  <path d="M8 16h.01" />\n  <path d="M16 16h.01" />\n  <path d="M12 12h.01" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-circle-dot"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <circle cx="12" cy="12" r="1" />\n  <circle cx="12" cy="12" r="10" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-chart-column"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M3 3v16a2 2 0 0 0 2 2h16" />\n  <path d="M18 17V9" />\n  <path d="M13 17V5" />\n  <path d="M8 17v-3" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-layers"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" />\n  <path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" />\n  <path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" />\n</svg>\n',
    '\n<svg\n  class="lucide lucide-box"\n  xmlns="http://www.w3.org/2000/svg"\n  width="24"\n  height="24"\n  viewBox="0 0 24 24"\n  fill="none"\n  stroke="currentColor"\n  stroke-width="2"\n  stroke-linecap="round"\n  stroke-linejoin="round"\n>\n  <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />\n  <path d="m3.3 7 8.7 5 8.7-5" />\n  <path d="M12 22V12" />\n</svg>\n',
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
        [1, 0, 1],
        [1, 1, 1],
      ],
    },
    {
      id: 'p2',
      nome: 'Peça 2',
      cor: '#1b5cf3',
      celulas: [
        [0, 0, 0],
        [0, 0, 1],
        [0, 1, 0],
        [1, 1, 0],
        [2, 0, 0],
        [2, 1, 0],
      ],
    },
    { id: 'p3', nome: 'Peça 3', cor: '#a34a00', celulas: [[0, 0, 0]] },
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
  home.innerHTML = `<div class="mapTop"><div><strong>Matemática · Inventor · Básico</strong><h1>Mapa de atividades</h1></div>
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
   .join('')}</div><div class="mapFoot">${downloadLink()}</div>`
  home.scrollTop = mapY
  if (game >= 0) home.querySelectorAll('.stop')[game].focus({ preventScroll: true })
}
const bridges = [
  [
    'A fita de 24 cm vira uma de 48 cm. Com seis partes iguais, cada parte…',
    'dobra',
    'fica igual',
    'O mesmo número de partes reparte o dobro de comprimento. Cada parte passa de 4 para 8 cm.',
    'A mesma quantidade de partes divide uma fita maior.',
  ],
  [
    'Uma bateria perdeu 1/4 e outra 2/8. O que sabemos?',
    'Restam os mesmos 3/4 em ambas.',
    'Restam os mesmos watts-hora.',
    'A fração restante é igual. A carga em watts-hora também depende da capacidade.',
    'As baterias podem ter tamanhos diferentes. Só a fração é igual.',
  ],
  [
    'Qual etiqueta representa meio metro?',
    '50 cm',
    '5 cm',
    'Um metro tem 100 cm. Divida por dois.',
    '5 cm é a metade de 10 cm. O metro tem 100 cm.',
  ],
  [
    '25% de R$ 80 supera 25% de R$ 40 em quanto?',
    'R$ 10',
    'R$ 40',
    'Os descontos são R$ 20 e R$ 10. A diferença é R$ 10.',
    'R$ 40 é a diferença entre os preços. Calcule cada desconto.',
  ],
  [
    'Três símbolos podem receber duas molduras cada. Como contar os pares?',
    '3 × 2',
    '3 + 2',
    'Cada um dos três símbolos tem duas possibilidades.',
    '3 + 2 conta os símbolos e as molduras separados.',
  ],
  [
    'Em 452, o 4 troca de lugar com o 5. Seu valor passa a ser…',
    '40',
    '400',
    'O algarismo 4 passa das centenas às dezenas.',
    '400 é o valor antes da troca. O 4 foi para a casa das dezenas.',
  ],
  [
    'Qual conta confere 38 dividido por 7?',
    '7 × 5 + 3',
    '7 × 4 + 10',
    'Os dois totais dão 38, mas o resto precisa ser menor que 7.',
    'Essa conta dá 38, mas no resto 10 ainda cabe um grupo de 7.',
  ],
  [
    'Retirar quatro peças de uma coleção ímpar deixa um total…',
    'ímpar',
    'par',
    'Cada par retirado preserva a paridade. Quatro peças formam dois pares.',
    'Quatro peças são dois pares completos. A peça sozinha continua lá.',
  ],
  [
    'Qual tamanho de grupo divide 24 e 36 sem sobra?',
    '12',
    '8',
    '24 e 36 são múltiplos de 12. Dividir 36 por 8 deixa 4.',
    '24 ÷ 8 dá certo, mas 36 ÷ 8 deixa sobra.',
  ],
  [
    'Partindo de 2, somar 2 e dobrar dão 4. E no passo seguinte?',
    '6 e 8',
    '8 e 8',
    'A primeira regra soma 2 a 4. A segunda multiplica 4 por 2.',
    'A primeira regra soma 2. Ela parte do 4 e não dobra.',
  ],
  [
    'A sequência começa em 3. Qual segundo termo descarta a regra de somar 3?',
    '9',
    '6',
    'Somar 3 exige que o segundo termo seja 6. O 9 contradiz essa hipótese.',
    '6 é o que a regra de somar 3 prevê. Ele não descarta a regra.',
  ],
  [
    'Em x + 4 = 9, somo 5 aos dois lados. O valor de x…',
    'continua 5',
    'passa a 10',
    'A igualdade vira x + 9 = 14. Subtraia 9 para conferir.',
    'Os dois lados ganharam 5. O x não mudou.',
  ],
  [
    'Uma máquina dobra e soma 5. Para voltar da saída à entrada, primeiro…',
    'subtraio 5',
    'divido por 2',
    'Desfaça a última operação primeiro. Para sair de 13, volte a 8 e depois a 4.',
    'Dobrar foi a primeira operação. Para voltar, comece pela última.',
  ],
  [
    'Todo triângulo tem listras. Um quadrado pode ter listras?',
    'Pode.',
    'Não pode.',
    'A regra fala dos triângulos e não restringe os quadrados.',
    'A regra fala só dos triângulos. Ela não proíbe os quadrados.',
  ],
  [
    'De (3, 5), ande quatro unidades para a direita. Onde chega?',
    '(7, 5)',
    '(3, 9)',
    'Apenas a coordenada horizontal aumenta.',
    'Andar para a direita muda o primeiro número, não o segundo.',
  ],
  [
    'É possível ir de A a B por um caminho dois passos mais longo?',
    'Sim.',
    'Não.',
    'Inclua um passo para a direita seguido de um para a esquerda. A posição final se mantém.',
    'Imagine dar um passo para a direita e voltar. Você ainda chega a B?',
  ],
  [
    'Dois retângulos medem 2 × 6 e 3 × 4. O que é igual?',
    'Área',
    'Perímetro',
    'Ambos cobrem 12 quadrados. Os contornos medem 16 e 14 unidades.',
    'Some os lados: um contorno dá 16 e o outro dá 14.',
  ],
  [
    'Ao passar de um pentágono para um hexágono convexo, quantos triângulos a mais surgem a partir de um vértice?',
    'Um',
    'Dois',
    'A contagem passa de três para quatro, pois são n − 2 triângulos.',
    'Trace as linhas a partir de um canto só. Compare as duas figuras.',
  ],
  [
    'Qual figura tem mais eixos de simetria?',
    'Círculo',
    'Quadrado',
    'Todo diâmetro é um eixo de simetria do círculo. O quadrado tem quatro eixos.',
    'O quadrado tem 4 eixos. Em quantas direções dá para dobrar um círculo ao meio?',
  ],
  [
    'Qual eixo de reflexão leva (2, 3) a (2, −3)?',
    'Horizontal',
    'Vertical',
    'A distância ao eixo horizontal é 3 nos dois pontos e x não muda.',
    'No eixo vertical, quem troca de sinal é o x.',
  ],
  [
    'Em setores iguais, qual chance equivale a 2 em 8?',
    '3 em 12',
    '4 em 12',
    'Duas em oito e três em doze representam um quarto.',
    '4 em 12 é um terço. 2 em 8 é um quarto.',
  ],
  [
    'Ao dobrar a quantidade de cada cor na urna, a chance de sair vermelha…',
    'fica igual',
    'dobra',
    'O total também dobra. Compare 2/5 com 4/10.',
    'As vermelhas dobraram, mas o total também dobrou.',
  ],
  [
    'A soma 7 apareceu 5 vezes em 30 rodadas. Em mais 30, ela vai aparecer 5 vezes?',
    'Pode variar.',
    'Sempre 5 vezes.',
    'A frequência mede o que aconteceu na amostra. Uma nova sequência pode dar outro resultado.',
    'Cada sequência de lançamentos pode dar um resultado diferente.',
  ],
  [
    'A base tem 12 cubos. Se a altura passar de duas para três camadas, o volume aumenta em…',
    '12 cubos',
    '6 cubos',
    'Uma camada completa acrescenta uma base de 12 cubos.',
    '6 cubos são só meia camada. Cada camada tem 12.',
  ],
  [
    'Qual vista distingue dois blocos com mesma largura e altura, mas profundidades diferentes?',
    'De cima',
    'De frente',
    'Na vista superior você vê o número de fileiras que ficavam escondidas atrás da primeira.',
    'De frente, os dois blocos parecem iguais.',
  ],
]
const get = (id) => document.getElementById(id),
  range = (n) => Array.from({ length: n }, (_, j) => j),
  islands = [
    'Partes e relações',
    'Números e operações',
    'Regras e lógica',
    'Espaço e formas',
    'Dados e modelos',
  ]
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
  expected,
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
  if (game >= 0 && id != null)
    book.draft[id] = { S, ans, feedback: win ? detail : book.draft[id]?.feedback }
  send({ type: 'save', book })
}
function downloadLink() {
  return ''
}
function say(t) {
  if (narracao) send({ type: 'narrate', text: t.slice(0, 2000) })
}
function readMap() {
  say(
    'Matemática. Inventor. Básico. ' +
      get('goMap').innerText +
      '. Ou escolha um dos vinte e cinco jogos.',
  )
}
// “Ouvir” lê sempre a pergunta e o que há para escolher; o recado do Zappy vem no fim.
function speak() {
  const list = win
    ? []
    : asking()
      ? D.ask.o
      : D.order
        ? D.order.map((x) => x.label)
        : openQ()
          ? []
          : options
  say(
    spoken(
      [
        D.q,
        asking() ? D.ask.q : '',
        list.length ? (D.order ? 'Passos: ' : 'Respostas: ') + list.join('; ') + '.' : '',
        get('feedback').textContent,
      ]
        .filter(Boolean)
        .join(' '),
    ),
  )
}
function msg(s, p = 0) {
  get('normal').textContent = D.q
  const f = get('feedback')
  f.hidden = s === D.q
  f.textContent = f.hidden ? '' : s
  f.className = p === 2 ? 'good' : ''
  get('speech').scrollTop = f.hidden ? 0 : get('speech').scrollHeight
  get('zappy').src = pics[p]
}
function repeatQ() {
  msg(D.q, 1)
}
const openQ = () => D.kind === 'justification'

// As duas ajudas de cada conta: a dica diz por onde ir e o passo traz a conta começada, com “?” no que
// falta. No laboratório as duas saem da montagem que está na tela (`labTalk`, no desenhos.js).
const talkNow = () => (D.lab && D.kind === 'lab' ? labTalk() : D)
function helps() {
  if (asking()) return [D.ask.h]
  const { hint, step } = talkNow()
  return [hint || tip, step].filter(Boolean)
}
function remember(t) {
  S.told = (S.told ?? []).filter((x) => x !== t).concat(t)
}
const unsaid = (list) =>
  list.find((t) => !S.told?.includes(t)) ?? list.find((t) => t !== S.told.at(-1)) ?? list[0]
// O mesmo aviso não sai duas vezes seguidas com as mesmas palavras.
function reworded(list) {
  const t = unsaid(list)
  remember(t)
  return t
}
// O mesmo erro não repete a frase: primeiro o engano, depois o passo, depois o que falta dizer.
function mistake(own) {
  const [hint, step = ''] = helps(),
    first = !S.errors,
    list = own
      ? first
        ? [own, hint, step]
        : [S.told?.includes(own) ? '' : own, step, hint]
      : first
        ? [hint, step]
        : [step, hint]
  let text = unsaid(list.filter(Boolean))
  S.errors = (S.errors ?? 0) + 1
  remember(text)
  if (!own && String(ans).trim() && D.kind !== 'ordering')
    text = ans + ' ainda não dá certo. ' + text
  else if (!first && text === own && step && !S.told.includes(step)) {
    text = own + ' ' + step
    remember(step)
  }
  save()
  return text
}
// O engano que a montagem do laboratório deixa prever.
const slip = () =>
  labTalk().slips?.find(([v]) => v === ans || Math.abs(number(ans) - v) < 1e-9)?.[1] ?? ''
const praise = (star) =>
  lastStep() ? 'Três estrelas! ' : star ? 'Estrela conquistada! ' : 'Isso! '

// A pergunta aberta começa por uma parte que a tela confere (`ask`); depois a pessoa conta como pensou.
const asking = () => openQ() && !!D.ask && !S.asked && !win
function pick(j) {
  S.pick = D.ask.o[j]
  repeatQ()
  save()
  draw()
  get('answer').querySelectorAll('button')[j]?.focus({ preventScroll: true })
}
const askButtons = () =>
  D.ask.o
    .map((x, j) => btn(x, 'pick(' + j + ')', S.pick === x, 'aria-pressed="' + (S.pick === x) + '"'))
    .join('')
const askDone = () => (D.ask ? '<p>✓ ' + D.ask.q + ' <b>' + D.ask.a + '</b></p>' : '')
function verifyAsk() {
  if (S.pick == null) return msg('Escolha uma resposta antes de conferir.')
  if (S.pick !== D.ask.a) return msg(mistake(D.ask.r[S.pick]))
  S.asked = true
  save()
  draw()
  msg('Isso! ' + D.ask.e + ' Agora conte como você pensou.', 1)
}
// “Não sei” e uma palavra solta não contam como explicação.
function unready(t) {
  const s = String(t).trim()
  if (!s) return 'Escreva a sua ideia em uma frase ou toque em “Expliquei em voz alta”.'
  if (s === 'Expliquei em voz alta') return ''
  if (
    /^(n[ãa]o (sei|entendi|consigo|consegui|lembro)|sei l[áa]|teste)(?![a-zà-ú])/i.test(s) &&
    s.length < 45
  )
    return 'Tudo bem não saber ainda. Toque na Dica, descubra uma parte e escreva o que achou.'
  return s.split(/\s+/).length < 3 ? 'Conte em uma frase inteira como você pensou.' : ''
}
const criteria = () =>
  D.rubric?.length
    ? D.rubric
    : ['Dei um exemplo com números.', 'Terminei com uma frase que responde à pergunta.']
const unmarked = () => {
  const j = criteria().findIndex((_, i) => !S.reviewed?.includes(i))
  return j < 0
    ? ''
    : 'Falta marcar: “' +
        criteria()[j] +
        '” Se a sua resposta ainda não tem isso, complete e marque.'
}

// A comparação da pergunta aberta: o exemplo e o que a pessoa marca que a resposta dela já tem.
function sample() {
  return (
    '<p><b>Um jeito de responder</b><br>' +
    esc(D.e) +
    '</p><p><b>A minha resposta tem isto?</b></p>' +
    criteria()
      .map((t, i) => {
        const on = !!S.reviewed?.includes(i)
        return btn((on ? '✓ ' : '') + esc(t), 'tick(' + i + ')', on, 'aria-pressed="' + on + '"')
      })
      .join('')
  )
}
function tick(i) {
  const now = S.reviewed ?? []
  S.reviewed = now.includes(i) ? now.filter((n) => n !== i) : [...now, i]
  save()
  draw()
}

// Na voz, os sinais viram palavras.
const spoken = (t) =>
  String(t)
    .replace(/=\s*\?/g, ' é igual a quanto?')
    .replace(/(\d)\s*\/\s*(\d)/g, '$1 sobre $2')
    .replaceAll('×', ' vezes ')
    .replaceAll('÷', ' dividido por ')
    .replaceAll('−', ' menos ')
    .replaceAll('+', ' mais ')
    .replaceAll('=', ' é igual a ')
    .replaceAll('²', ' ao quadrado')
    .replaceAll('³', ' ao cubo')
    .replaceAll('□', ' um número escondido ')
    .replace(/ {2,}/g, ' ')
let replay = false,
  redone = new Set(),
  fresh = new Set()
book.retests ??= {}
function isActive(g) {
  return totalDone(g) < 3 || !!book.retests[g]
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
  const first = all(g).find((k) => !passed(k))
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
// A pergunta pode ter mudado desde a última visita: a resposta guardada que não serve mais sai.
function draftOf(k) {
  const draft = book.draft[k],
    { kind, o } = data[k]
  if (!draft?.ans) return draft
  const fits =
    kind === 'choice'
      ? o.includes(draft.ans)
      : kind !== 'numeric' || Number.isFinite(number(draft.ans))
  return fits ? draft : { S: draft.S }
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
  const draft = reset ? null : draftOf(k)
  S = draft?.S || structuredClone(D.lab || {})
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
  repeatQ()
  draw()
  document.querySelector('article').scrollTop = 0
}
function again() {
  enter(id, true)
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
    '<h2>Para acompanhar</h2><p>Peça uma previsão antes do teste. Mude apenas uma condição e compare com a previsão no diário. Uma explicação pode ser oral.</p><h3>Ponte</h3><p>' +
      games[game][4] +
      '</p><p>' +
      all(game).filter(complete).length +
      ' de ' +
      all(game).length +
      ' etapas concluídas. As explicações abertas são autoavaliadas. Os registros ficam neste navegador.</p><button onclick="library.close()">Voltar</button>',
  )
}
function snapshots() {
  const n = book.notes[game],
    tests = n.tests || []
  return (
    '<div class="saved">' +
    tests
      .map(
        (r, j) =>
          '<button ' +
          (r.id === id ? 'onclick="restoreTest(' + j + ')"' : 'disabled') +
          '>Teste ' +
          (j + 1) +
          ' · ' +
          esc(data[r.id].q.slice(0, 46)) +
          (data[r.id].q.length > 46 ? '…' : '') +
          (r.evidence ? '<small>' + esc(r.evidence.slice(0, 175)) + '</small>' : '') +
          '<br>Resposta · ' +
          esc(r.ans || 'em aberto') +
          (r.id === id ? ' ↗' : ' · registro') +
          '</button>',
      )
      .join('') +
    '<button onclick="recordTest()">+ Guardar montagem atual</button><small>Ficam aqui os dois últimos testes deste jogo. Você pode reabrir as montagens desta etapa.</small></div>'
  )
}
function recordTest() {
  const n = book.notes[game]
  const evidence = get('board')
    .innerText.split('\n')
    .map((t) => t.trim())
    .filter((x) => x && x !== '+' && x !== '−')
    .join(' · ')
  n.tests = [...(n.tests || []), structuredClone({ id, S, ans, evidence })].slice(-2)
  save()
  get('records').innerHTML = snapshots()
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
      ['Minha hipótese', 'O que testei e o que mudou', 'Ponte · ' + games[game][4]]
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
      (end ? '<button onclick="replayGame()">Jogar de novo</button>' : '') +
      (end && game < 24
        ? '<button class="purple" onclick="library.close();resumeGame(game+1)">Próximo jogo →</button>'
        : '') +
      '</div>',
  )
}
function draw() {
  expected = null
  options = D.o
  ready = ''
  tip = ''
  detail = D.e || book.draft[id]?.feedback || ''
  let art = tool()
  if (D.i === 162 && D.j < 2)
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
  get('board').inert = win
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
    ? openQ()
      ? detail
      : 'Sua resposta'
    : review
      ? 'Compare com a sua ideia.'
      : asking()
        ? D.ask.q
        : D.label ||
          {
            pieces: 'Use todas as peças. Confira as duas camadas.',
            justification: 'Conte como você pensou.',
          }[D.kind] ||
          (options.length ? 'Escolha a sua resposta.' : 'Qual é a sua resposta?')
  get('answer').innerHTML = win
    ? '<strong class="ok">✓ ' +
      esc(openQ() ? 'Explicação guardada' : ans || 'Montagem conferida') +
      '</strong>'
    : asking()
      ? askButtons()
      : openQ()
        ? askDone() +
          '<textarea id="written" maxlength="4000" placeholder="Minha ideia…" aria-label="Minha explicação" oninput="ans=this.value;save()">' +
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
            : '<input id="num" maxlength="160" autocomplete="off" inputmode="text" placeholder="Resposta" aria-label="Resposta" value="' +
              esc(ans) +
              '" oninput="ans=this.value;save()" onkeydown="if(event.key===\'Enter\')verify()">'
  get('tray').innerHTML = '<button class="purple" onclick="diary()">✎ Diário de testes</button>'
  if (D.lab && activeLabs.has(D.i))
    get('tray').insertAdjacentHTML(
      'beforeend',
      btn('Continuar no laboratório', "send({type:'lab',id})"),
    )
  enhance()
  get('check').classList.toggle('advancing', win)
  get('check').textContent = win
    ? lastStep()
      ? 'Desafio final →'
      : 'Continuar →'
    : review
      ? 'Já comparei'
      : openQ() && !asking()
        ? 'Comparar'
        : 'Conferir'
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
  Object.assign(S, o)
  S.touched = true
  win = false
  repeatQ()
  draw()
  save()
  board.querySelectorAll('button')[idx]?.focus({ preventScroll: true })
  document.querySelector('article').scrollTop = pos
}
function showHint() {
  const t = unsaid(helps())
  S.helped = true
  remember(t)
  save()
  msg(t)
}
const unitNames = [
  ['mm', 'milímetro'],
  ['cm', 'centímetro'],
  ['m', 'metro'],
  ['km', 'quilômetro'],
  ['ml', 'mililitro'],
  ['l', 'litro'],
  ['g', 'grama'],
  ['kg', 'quilograma', 'quilo'],
  ['s', 'segundo'],
  ['min', 'minuto'],
  ['h', 'hora'],
  ['°', 'grau'],
]
const unitOf = (w) => unitNames.findIndex((m) => m.includes(w) || m.includes(w.replace(/s$/, '')))
// "R$ 108", "30 cm²", "12 livros", "20%", "2 248" e "1 1/2" também são respostas certas.
function plain(x) {
  const q = D.q.toLowerCase(),
    text = String(x)
      .trim()
      .replace(/\s+/g, ' ')
      .replaceAll('−', '-')
      .replace(/^R\$ ?/i, '')
      .replace(/(\d) (?=\d{3}(?!\d))/g, '$1'),
    mixed = text.match(/^(\d+) (\d+) ?\/ ?(\d+)$/),
    [, value, tail] = text.match(/^(-?\d[\d.,/ ]*?) ?([^\d.,/ ][^\d ]*)$/) || []
  if (mixed) return mixed[1] * mixed[3] + +mixed[2] + '/' + mixed[3]
  if (!tail) return text
  if (tail === '%') {
    if (/chance|probabilidade/.test(q)) return String(+(number(value) / 100).toFixed(12))
    return /qual[^?]*(percentual|porcentagem)/.test(q) ? value : text
  }
  const power = { '²': 2, '³': 3 }[tail.at(-1)] || 1,
    named = unitOf(tail.toLowerCase().replace(/[²³]$/, '')),
    words = q.match(/[a-zà-ú°]+/g).reverse(),
    asked = unitOf(words.find((w) => unitOf(w) >= 0) ?? ''),
    wanted = q.split(/(?<=[.!]) /).at(-1),
    size = /volume|cúbic|m³/.test(wanted)
      ? 3
      : /área|superfície|m²|metros? quadrad/.test(wanted)
        ? 2
        : 1
  if (named >= 0) return named === asked && power === size ? value : text
  return tail.length > 2 && q.includes(tail.toLowerCase()) ? value : text
}
function number(x) {
  const s = plain(x).replace(',', '.')
  if (!/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:\s*\/\s*\d+)?$/.test(s)) return NaN
  const [a, b = 1] = s.split('/')
  return +a / +b
}
const onlyNumber = () =>
  /\/ *0+$/.test(plain(ans))
    ? 'Embaixo da fração não pode ficar zero.'
    : 'Escreva só o número, sem R$, % ou unidade. Ex.: 20 ou 3/4.'
// O que ainda falta para conferir, com o nome da coisa.
const missing = () => {
  if (String(ans).trim()) return ''
  get('answer').scrollIntoView({ block: 'nearest' })
  return options.length
    ? 'Escolha uma resposta antes de conferir.'
    : 'Escreva uma resposta antes de conferir.'
}
function verify() {
  if (get('play').inert) return
  if (win) return proceed()
  if (ready) return msg(ready)
  if (D.kind === 'justification') {
    if (asking()) return verifyAsk()
    const gap = unready(ans)
    if (gap) {
      get('answer').scrollIntoView({ block: 'nearest' })
      return msg(gap)
    }
    if (!review) {
      review = true
      draw()
      get('answer').scrollIntoView({ block: 'nearest' })
      return msg('Compare a sua ideia com o exemplo e marque o que ela já tem.', 1)
    }
    if (unmarked()) return msg(unmarked())
    detail = D.e
  } else if (D.kind !== 'pieces') {
    if (!String(ans).trim()) return msg(missing())
    if (D.t === 'probabilidade' && !/^[0-9]+\s*\/\s*[1-9]\d*$/.test(String(ans).trim()))
      return msg(
        reworded([
          'Escreva a chance como fração, com a barra no meio. Ex.: 1/2.',
          'São dois números com a barra no meio. Depois da barra vai o total de peças.',
        ]),
      )
    if (!options.length && !Number.isFinite(number(ans))) return msg(onlyNumber())
    if (D.lab && (options.length ? ans !== expected : !equivalent(ans, expected)))
      return msg(mistake(slip()))
  }
  let labState
  if (D.lab) {
    labState = structuredClone(D.lab)
    for (const k in labState) labState[k] = S[k]
    if (D.i <= 9) {
      labState.first.painted = labState.first.pieces.map((_, i) => S.pa?.includes(i) ?? false)
      if (D.i === 8)
        labState.second.painted = labState.second.pieces.map((_, i) => S.pb?.includes(i) ?? false)
    }
    if (D.i === 15 || D.i === 16)
      labState.commands = S.commands.map((n) =>
        n === -1 ? 'L' : n === -2 ? 'R' : D.i === 15 ? 'F' : 'NESW'[n],
      )
  }
  const placement =
    D.kind === 'pieces'
      ? pieces.map((_, j) => S.ar.flatMap((v, i) => (v === j + 1 ? [i] : [])))
      : []
  get('play').inert = true
  get('check').textContent = 'Conferindo…'
  send({
    type: 'submit',
    id,
    answer: D.kind === 'justification' || options.length ? String(ans) : plain(ans),
    pieces: placement,
    labState,
    helped: !!S.helped,
  })
}
function result({ error, passed: accepted, lab, feedback }) {
  get('play').inert = false
  draw()
  if (error) return msg('Não consegui salvar. Confira a conexão e tente novamente.')
  // O recado de quem trocou uma conta conhecida vale mais que a dica geral.
  if (!accepted)
    return msg(mistake(D.lab ? slip() : /^Seu valor ficou/.test(feedback) ? '' : feedback))
  if (lab) activeLabs.add(D.i)
  const why = openQ() ? 'Sua explicação ficou guardada.' : D.lab ? labTalk().done : feedback
  const star =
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
  msg(praise(star) + why, 2)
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
