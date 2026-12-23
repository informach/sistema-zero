import type { CasosDoArquiteto } from './arquiteto-casos'

/**
 * O caso próprio do Arquiteto nas aulas 23 a 30 (revisão de 22/12/2026; ver `arquiteto-casos.ts`).
 * Cada aula traz `[momento 1, momento 2]`; `null` deixa o momento do protótipo como está.
 *
 * As aulas 23 (`aula_arq_raiz`) e 28 (`aula_arq_sistema`) usam mecânicas do Arquiteto: os números
 * são do próprio Arquiteto (o Visionário 31 e o Realizador 62 e 63 partem destes protótipos, até a
 * revisão deles) e ficam. Na 28, as duas dicas respondiam a previsão (“sobra 1 inteiro”) e
 * mudaram. As outras seis repetiam o caso do Construtor ou do Inventor com os mesmos números e
 * ganharam um caso novo nos dois momentos; as respostas foram recalculadas pela mecânica e
 * conferidas em `packages/core/tests/aulas-arquiteto-casos-5.test.ts`.
 */
export const CASOS_QA5: CasosDoArquiteto = {
  // 24 · Códigos e números escondidos (`aula_con_codigo`). Antes: as duas peças e 6 somam 16
  // (Construtor 17): 10, 5 e 16; estrela + estrela = 16 e estrela + lua = 13: 8, 5 e 18. Agora:
  // duas peças e 4 equilibram 18 (2x + 4 = 18): 14, 7 e 18; estrela + estrela = 24 e
  // estrela + lua = 31: estrela 12, lua 19, pista 3 (lua + lua + estrela) = 50.
  24: [
    {
      prompt: 'Tire os 4 cubinhos soltos dos dois lados da balança, um de cada vez.',
      config: { soltas: 4, total: 18, plano: ['Tirar o 4', 'Repartir', 'Conferir'] },
      solution: {
        registro: [
          {
            certo: 14,
            erros: [
              {
                valor: 22,
                fala: '22 é 18 mais 4. Tirar é menos: conte o que ficou do lado do 18.',
              },
              { valor: 18, fala: 'Os 4 já saíram. Conte os cubinhos que ficaram do lado do 18.' },
              { valor: 4, fala: 'Os 4 já saíram. Conte os cubinhos que ficaram do lado do 18.' },
            ],
            outro: 'Confira: conte os cubinhos que ficaram do lado do 18.',
          },
          {
            certo: 7,
            erros: [
              { valor: 14, fala: '14 é para as duas peças. Reparta o 14 nas duas.' },
              { valor: 28, fala: '28 é 14 vezes 2. Repartir é dividir: 14 em 2 partes iguais.' },
              {
                valor: 9,
                fala: '18 ÷ 2 reparte também os 4 cubinhos soltos. Reparta só o que ficou com as peças.',
              },
              { valor: 6, fala: 'Duas peças de 6 dão 12, não 14.' },
              { valor: 8, fala: 'Duas peças de 8 dão 16, não 14.' },
            ],
            outro: 'Confira: duas peças iguais que juntas dão 14.',
          },
          {
            certo: 18,
            erros: [
              { valor: 14, fala: '14 são só as duas peças. Some também o 4.' },
              { valor: 11, fala: 'São duas peças, e mais os 4 cubinhos.' },
            ],
            outro: 'Confira: some as duas peças e os 4 cubinhos.',
          },
        ],
        explanation: 'Isso! Cada peça vale 7: 7 + 7 + 4 = 18.',
      },
      prever: {
        pergunta: 'Duas peças e mais 4 somam 18. Cada peça vale mais que 4?',
        opcoes: ['Mais que 4', 'Menos que 4'],
        certo: 0,
      },
      revisar: {
        titulo: 'A solução de um colega para 2 peças e 4',
        linhas: [
          'Duas peças iguais e mais 4 unidades somam 18.',
          'Reparto 18 entre as duas peças: 18 ÷ 2 = 9.',
          'Confiro: 9 + 9 = 18.',
          'Resposta: cada peça vale 9.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: são os dados do problema.',
          '',
          'Esta conferência esqueceu as 4 unidades. O erro começou antes: procure.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 2 certa?',
        certo: 2,
        cartoes: [
          [
            'Tiro o 4: sobram 14, e cada peça vale 14.',
            '14 são as duas peças juntas. Falta repartir em 2.',
          ],
          [
            'Reparto 18 em 3 partes: as 2 peças e o 4.',
            'O 4 não é uma peça igual às outras: são 4 unidades soltas.',
          ],
          ['Tiro 4 dos dois lados: sobram 14 para 2 peças, 14 ÷ 2 = 7.', ''],
        ],
      },
    },
    {
      hints: ['Na pista 1 só há estrelas: duas iguais que dão 24.'],
      config: { pistas: [24, 31] },
      solution: {
        registro: [
          { certo: 12 },
          { certo: 19 },
          {
            certo: 50,
            erros: [
              { valor: 31, fala: 'São três símbolos: duas luas e uma estrela.' },
              { valor: 43, fala: 'A pista 3 tem duas luas e uma estrela, não duas estrelas.' },
            ],
            outro: 'Use os mesmos valores das outras pistas.',
          },
        ],
        explanation: 'Estrela 12 e lua 19 em todas as pistas. A pista 3 dá 50.',
      },
      prever: {
        pergunta: 'Estrela + estrela = 24 e estrela + lua = 31. A lua vale menos que a estrela?',
        opcoes: ['Menos', 'Mais'],
        certo: 1,
      },
      revisar: {
        titulo: 'Outra solução, para a estrela e a lua',
        linhas: [
          'Pista 1: estrela + estrela = 24.',
          'Pista 2: estrela + lua = 31.',
          'Testei estrela 11 e lua 20: 11 + 20 = 31. Serve!',
          'Pista 3: 20 + 20 + 11 = 51.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: é a pista 1.',
          'Esta está certa: é a pista 2.',
          '',
          'A conta está certa, mas usa os valores errados. Procure antes.',
        ],
        pergunta: 'O que está errado na linha 3?',
        certo: 1,
        cartoes: [
          [
            'Nada: 11 + 20 = 31 confere a pista 2.',
            'Confere uma pista só. Na pista 1, 11 + 11 = 22, e não 24.',
          ],
          ['Os valores servem em todas as pistas: a pista 1 dá estrela 12, e a lua 19.', ''],
          [
            'Deveria testar estrela 20 e lua 11.',
            'Também não: 20 + 20 = 40 na pista 1. Comece pela pista que só tem estrelas.',
          ],
        ],
      },
    },
  ],

  // 25 · Média, mediana e conclusões sustentadas pelos dados (`aula_con_mediana`). Antes: 13, 6 e
  // 8 (Inventor 20): em ordem 6, 8, 13, mediana 8; depois o 13 virou 31: mediana 8, média 15.
  // Agora: 14, 2 e 5: em ordem 2, 5, 14, mediana 5 (a média, 7, é o erro do colega); depois a
  // fila 4, 7, 10 (média e mediana 7) e o 10 vira 37: mediana 7, média 48 ÷ 3 = 16.
  25: [
    {
      prompt: 'Ponha as barras em ordem: a menor à esquerda, a maior à direita.',
      hints: [
        'Compare duas barras vizinhas: a mais baixa vai para a esquerda.',
        'Toque numa barra e depois no lugar dela.',
      ],
      config: { medidas: [14, 2, 5] },
      solution: {
        registro: [
          { certo: 5, outro: 'Olhe as barras em ordem: qual fica entre o 2 e o 14?' },
          {
            certo: 5,
            erros: [
              { valor: 7, fala: '7 é a média, a conta dividida. A mediana é a do meio, em ordem.' },
              { valor: 2, fala: 'Essa é uma ponta. A mediana fica no meio.' },
              { valor: 14, fala: 'Essa é uma ponta. A mediana fica no meio.' },
            ],
            outro: 'A mediana é uma das medidas: a do meio, com a fila em ordem.',
          },
        ],
        falas: [
          'Ponha as barras em ordem: a menor à esquerda, a maior à direita.',
          'Em ordem! Complete o registro: 2, quanto, 14?',
          'Isso: 2, 5, 14. E qual é a mediana?',
        ],
        explanation: 'Isso! Em ordem, 2, 5, 14. A mediana é 5, a do meio.',
      },
      prever: {
        pergunta: 'Com 14, 2 e 5, a média e a mediana vão dar o mesmo número?',
        opcoes: ['O mesmo número', 'Números diferentes'],
        certo: 1,
      },
      revisar: {
        titulo: 'A solução de um colega para 14, 2 e 5',
        linhas: [
          'As medidas são 2, 5 e 14.',
          'Somo tudo: 2 + 5 + 14 = 21.',
          'A mediana é 21 ÷ 3 = 7.',
          'Resposta: a mediana é 7.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: são as medidas do problema.',
          'Esta está certa: 2 + 5 + 14 = 21. Mas ela serve para a média.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 3 certa?',
        certo: 0,
        cartoes: [
          ['A mediana é a do meio, em ordem: 2, 5, 14. É o 5.', ''],
          [
            'A mediana é 21 ÷ 2, porque o meio é a metade.',
            'Metade da soma não é o meio da fila. Ponha as medidas em ordem.',
          ],
          [
            'A mediana é a do meio da lista escrita: 14, 2, 5 dá 2.',
            'Na lista embaralhada, o do meio não diz nada. Primeiro ponha em ordem.',
          ],
        ],
      },
    },
    {
      prompt: 'A fila 4, 7, 10 já está em ordem. Toque em “O 10 virou 37” e veja a barra mudar.',
      config: { medidas: [4, 7, 10], muda: { barra: 2, para: 37 } },
      solution: {
        registro: [
          {
            certo: 7,
            erros: [
              { valor: 37, fala: '37 é a ponta. A mediana fica no meio.' },
              {
                valor: 16,
                fala: 'A mediana não é uma conta: é a barra do meio, com a fila em ordem.',
              },
              { valor: 10, fala: 'O 10 virou 37. Olhe a barra do meio.' },
            ],
            outro: 'A mediana é uma das medidas: a do meio, com a fila em ordem.',
          },
          {
            certo: 16,
            erros: [
              { valor: 48, fala: '48 é a soma. Reparta em 3.' },
              {
                valor: 7,
                fala: '7 é a mediana, e era também a média antes da mudança. Agora a ponta é 37.',
              },
            ],
            outro: 'Confira: some as três medidas de agora e divida por 3.',
          },
        ],
        falas: [
          'A fila 4, 7, 10 já está em ordem. Toque em “O 10 virou 37” e veja a barra mudar.',
          'O 10 virou 37! A fila continua em ordem. Qual é a mediana agora?',
          'A mediana ficou 7. E a média? Some as três e reparta em 3.',
        ],
        explanation: 'A mediana ficou 7. A média foi de 7 para 16.',
      },
      prever: {
        pergunta: 'Se o 10 virar 37, o que muda mais?',
        opcoes: ['A mediana', 'A média'],
        certo: 1,
      },
      revisar: {
        titulo: 'Outra solução, quando o 10 vira 37',
        linhas: [
          'Antes: 4, 7, 10. Agora o 10 virou 37.',
          'Mudou uma medida, então todas as medidas mudam.',
          'A média foi de 7 para 16; a mediana também sobe.',
          'Resposta: a nova mediana é 16.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: são os dados, antes e depois.',
          '',
          'A média de 16 está certa. A mediana subir vem do erro de antes: procure.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 2?',
        certo: 2,
        cartoes: [
          [
            'Nada: 37 é maior que 10, então tudo cresce.',
            'A ponta cresceu, mas o meio continua o 7: em ordem, 4, 7, 37.',
          ],
          [
            'Só a mediana muda; a média fica 7.',
            'Ao contrário: a soma virou 48, e a média, 16. O meio ficou 7.',
          ],
          ['Nem toda medida muda: a ponta cresceu, mas o meio ainda é o 7.', ''],
        ],
      },
    },
  ],

  // 26 · Sinais, frações e operações com significado (`aula_inv_barras`). Antes: soma 11 e
  // diferença 1 (Inventor 21): 10, 5 e 6; soma 14 e diferença 4: 9. Agora: soma 23 e diferença
  // 5 (x + y = 23, x − y = 5): 18, 9 e o maior 14; soma 29 e diferença 13: o maior 21 (o menor
  // 8, menor que a própria diferença).
  26: [
    {
      prompt:
        'Juntos são 23; o maior tem o pedaço 5 a mais. Tire o pedaço: arraste, toque nele ou no botão.',
      config: { soma: 23, diferenca: 5 },
      solution: {
        maior: 14,
        registro: [
          {
            certo: 18,
            erros: [{ valor: 28, fala: 'Tire o pedaço: 23 menos 5, não mais.' }],
            outro: 'Tire a diferença da soma: 23 menos o pedaço.',
          },
          { certo: 9, outro: 'Reparta em 2 barras iguais.' },
          {
            certo: 14,
            erros: [
              { valor: 9, fala: '9 é o menor. O maior tem o pedaço 5 a mais.' },
              { valor: 4, fala: 'O pedaço volta para o maior: some, não tire.' },
              { valor: 5, fala: '5 é só o pedaço. Some o menor e o pedaço.' },
              { valor: 23, fala: '23 é a soma dos dois.' },
            ],
            outro: 'Some o menor e o pedaço.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 28, marca: 'pedaco' },
          { lacuna: 0, marca: 'chave' },
          { lacuna: 1, marca: 'iguais' },
          { lacuna: 2, valor: 9, marca: 'pedaco' },
          { lacuna: 2, valor: 4, marca: 'pedaco' },
          { lacuna: 2, valor: 5, marca: 'iguais' },
        ],
        explanation: 'Isso! O maior é 14: 14 + 9 = 23 e 14 − 9 = 5.',
      },
      prever: {
        pergunta: 'Soma 23 e diferença 5. O menor fica abaixo de 10?',
        opcoes: ['Fica abaixo', 'Passa de 10'],
        certo: 0,
      },
      revisar: {
        titulo: 'Um colega resolveu: soma 23, diferença 5',
        linhas: [
          'Dois números somam 23; a diferença é 5.',
          'Tiro a diferença: 23 − 5 = 18.',
          'Reparto 18 em 2: o maior é 9.',
          'Resposta: o maior é 9.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: são os dados do problema.',
          'Esta está certa: sem o pedaço, sobram duas barras iguais.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 3 certa?',
        certo: 1,
        cartoes: [
          [
            'Reparto 23 em 2: 11,5, e arredondo para 12.',
            'Arredondar não vale: o pedaço da diferença tem que voltar ao maior.',
          ],
          ['Reparto 18 em 2: 9 é o menor; o maior é 9 + 5 = 14.', ''],
          [
            'Reparto 18 em 2 e junto a soma: 9 + 23 = 32.',
            '32 passa da soma. Ao maior volta só o pedaço 5.',
          ],
        ],
      },
    },
    {
      prompt: 'Agora somam 29 e a diferença é 13. Tire o pedaço e descubra o maior.',
      config: { soma: 29, diferenca: 13 },
      solution: {
        maior: 21,
        registro: [
          {
            certo: 21,
            erros: [
              {
                valor: 15,
                fala: 'Metade da soma não confere a diferença: o maior tem 13 a mais que o menor.',
              },
              { valor: 16, fala: '16 são as duas barras iguais juntas.' },
              { valor: 8, fala: '8 é o menor.' },
              { valor: 29, fala: '29 é a soma dos dois.' },
              { valor: 13, fala: '13 é a diferença, o pedaço.' },
              { valor: 42, fala: 'Somou o pedaço à soma. Tire o pedaço antes de repartir.' },
            ],
            outro: 'Reparta as barras iguais e junte o pedaço ao maior.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 15, marca: 'pedaco' },
          { lacuna: 0, valor: 16, marca: 'iguais' },
          { lacuna: 0, valor: 8, marca: 'pedaco' },
          { lacuna: 0, valor: 29, marca: 'chave' },
          { lacuna: 0, valor: 13, marca: 'pedaco' },
          { lacuna: 0, valor: 42, marca: 'pedaco' },
          { lacuna: 0, marca: 'iguais' },
        ],
        explanation: 'O maior é 21: 21 + 8 = 29 e 21 − 8 = 13.',
      },
      prever: {
        pergunta: 'Soma 29 e diferença 13. A diferença é maior que o menor dos dois?',
        opcoes: ['É maior', 'É menor'],
        certo: 0,
      },
      revisar: {
        titulo: 'Outra solução, para soma 29 e diferença 13',
        linhas: [
          'Dois números somam 29; a diferença é 13.',
          'Testei 20 e 9: 20 + 9 = 29. Serve!',
          'Confiro a soma: 20 + 9 = 29.',
          'Resposta: o maior é 20.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: são os dados do problema.',
          '',
          'A soma confere, mas e a diferença? O erro começou antes: procure.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 2?',
        certo: 2,
        cartoes: [
          [
            'Nada: 20 + 9 = 29 confere a soma.',
            'Confere só a soma. 20 − 9 = 11, e a diferença tem que ser 13.',
          ],
          [
            'Faltou somar a diferença: 20 + 13 = 33.',
            'Com 33 e 9 a soma dá 42. Tire o pedaço 13 antes de repartir.',
          ],
          ['Tem que servir nas duas condições: 29 − 13 = 16, 8 e 8; o maior é 21.', ''],
        ],
      },
    },
  ],

  // 27 · Conjuntos que se sobrepõem (`aula_con_aros`). Antes: 13, 11 e 3 (Construtor 16): só A 10,
  // só B 8, pelo menos um 21; 15, 12 e 5: 22. Agora: 34, 27 e 8: só A 26, só B 19, pelo menos um
  // 34 + 27 − 8 = 53; 40, 33 e 17 (o meio maior): 23 + 17 + 16 = 56.
  27: [
    {
      prompt: '34 usam A, 27 usam B e 8 usam os dois. Onde ficam os 8? Toque na região.',
      config: { a: 34, b: 27, ab: 8, lacunas: [2, 2, 2] },
      solution: {
        registro: [
          {
            certo: 26,
            erros: [{ valor: 34, fala: '34 conta também os 8 do meio. Só A é sem eles.' }],
            outro: 'Só A é quem usa A e não está no meio.',
          },
          {
            certo: 19,
            erros: [{ valor: 27, fala: '27 conta também os 8 do meio. Só B é sem eles.' }],
            outro: 'Só B é quem usa B e não está no meio.',
          },
          {
            certo: 53,
            erros: [
              { valor: 61, fala: 'Os 8 do meio foram contados duas vezes.' },
              { valor: 45, fala: 'Faltou o meio: os 8 que usam os dois.' },
              { valor: 37, fala: 'Tirou o meio duas vezes: o meio conta uma vez.' },
            ],
            outro: 'Some as três regiões, cada uma uma vez.',
          },
        ],
        explanation: 'Isso! 26 + 8 + 19 = 53. Os 8 do meio contam uma vez só.',
      },
      prever: {
        pergunta: 'Quem usa pelo menos um: dá 34 + 27 = 61?',
        opcoes: ['Dá 61', 'Dá menos'],
        certo: 1,
      },
      revisar: {
        titulo: 'A solução de um colega para 34, 27 e 8',
        linhas: [
          '34 usam A, 27 usam B e 8 usam os dois.',
          'Pelo menos um: 34 + 27 = 61.',
          'Confiro: 61 é mais que 34 e mais que 27.',
          'Resposta: 61 usam pelo menos um.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: são os dados do problema.',
          '',
          'Comparar não confere a conta. O 61 vem do erro de antes: procure.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 2 certa?',
        certo: 2,
        cartoes: [
          [
            'Pelo menos um: 34 + 27 + 8 = 69.',
            'Somar o meio de novo piora: os 8 já estão dentro do 34 e do 27.',
          ],
          ['Pelo menos um: 34 − 8 = 26.', '26 é só A. Faltam o meio e só B.'],
          ['Os 8 do meio estão no 34 e no 27: 34 + 27 − 8 = 53.', ''],
        ],
      },
    },
    {
      prompt: 'Agora: 40 usam A, 33 usam B e 17 usam os dois. Quantos usam pelo menos um?',
      hints: ['Ponha o 17 no meio. Depois pense em só A e só B.'],
      config: { a: 40, b: 33, ab: 17 },
      solution: {
        registro: [
          {
            certo: 56,
            erros: [
              { valor: 73, fala: 'Os 17 do meio foram contados duas vezes.' },
              { valor: 39, fala: 'Tirou o meio duas vezes.' },
              { valor: 90, fala: 'Somar o meio de novo piora: os 17 já estão no 40 e no 33.' },
            ],
            outro: 'Conte cada região uma vez: só A, o meio e só B.',
          },
        ],
        explanation: 'Isso! 23 + 17 + 16 = 56. O meio conta uma vez só.',
      },
      prever: {
        pergunta: 'Agora 40, 33 e 17 nos dois. O total passa de 50?',
        opcoes: ['Passa', 'Não passa'],
        certo: 0,
      },
      revisar: {
        titulo: 'Outra solução, para 40, 33 e 17',
        linhas: [
          '40 usam A, 33 usam B e 17 usam os dois.',
          'Só A: 40 − 17 = 23. Só B: 33 − 17 = 16.',
          'A regra é sempre tirar o meio: 23 + 16 − 17 = 22.',
          'Resposta: 22 usam pelo menos um.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: são os dados do problema.',
          'Esta está certa: só A e só B já estão sem os 17 do meio.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 3?',
        certo: 0,
        cartoes: [
          ['Só A e só B já não têm o meio: some o meio uma vez, 23 + 17 + 16 = 56.', ''],
          [
            'Tirar o meio mais uma vez: 23 + 16 − 17 − 17 = 5.',
            'Tirar de novo piora. Só A e só B já estão sem o meio.',
          ],
          ['Faltou só somar 40 + 33 = 73.', 'Em 73, os 17 do meio contam duas vezes.'],
        ],
      },
    },
  ],

  // 28 · Duas condições precisam valer ao mesmo tempo (`aula_arq_sistema`, mecânica do Arquiteto):
  // os números ficam (28 e 17: inteiro 11, reduzido 6; 34 e 21: 13 e 8). As dicas diziam o que
  // sobra (“sobra 1 inteiro”), que é a resposta da previsão do momento 1 e, no momento 2, a da
  // previsão “ainda dá o inteiro?”: agora apontam o que olhar.
  28: [
    {
      hints: ['Leve a 2ª barra até a 1ª: a parte que as duas têm igual some. Olhe o que sobra.'],
    },
    {
      hints: ['Tire a 2ª da 1ª e olhe o que sobra. Depois confira o par nas duas barras.'],
      // Sem o registro com a conta na tela (o do momento 1), os retornos do protótipo davam a conta
      // pronta de cada lacuna (“34 menos 21”, “21 − 13”): agora dizem o que olhar.
      solution: {
        registro: [
          {
            certo: 13,
            erros: [
              { valor: 55, fala: 'Tire, não some: compare as duas barras.' },
              {
                valor: 11,
                fala: 'Dividir 34 por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.',
              },
              { valor: 17, fala: '34 ÷ 2 trata o reduzido como um inteiro. Olhe o que sobrou.' },
              { valor: 21, fala: '21 é a 2ª barra toda: inteiro mais reduzido.' },
            ],
            outro: 'Olhe o que sobrou na 1ª barra depois de tirar a 2ª.',
          },
          {
            certo: 8,
            erros: [
              { valor: 21, fala: '21 é o inteiro mais o reduzido juntos. Tire o inteiro.' },
              { valor: 13, fala: '13 é o inteiro. O reduzido é o resto da 2ª barra.' },
              {
                valor: 34,
                fala: 'Tire, não some: o reduzido é o que fica da 2ª barra sem o inteiro.',
              },
            ],
            outro: 'Na 2ª barra, tire o inteiro que você achou.',
          },
        ],
      },
    },
  ],

  // 29 · Seguir, desfazer e explicar um procedimento (`aula_inv_maquina`). Antes: × 2 e + 5, saiu
  // 17 (Inventor 28): 12, 6 e 17; + 3 e × 3, saiu 33: 8. Agora: × 3 e − 7, saiu 32
  // ((32 + 7) ÷ 3): 39, 13 e 32; + 8 e × 4, saiu 60 (60 ÷ 4 − 8): 7.
  29: [
    {
      prompt: 'A máquina triplica e depois tira 7. Saiu 32. Qual era a entrada? Desfaça um passo.',
      config: {
        passos: [
          { op: 'vezes', n: 3 },
          { op: 'menos', n: 7 },
        ],
        saida: 32,
        lacunas: [2, 2, 2],
      },
      solution: {
        registro: [
          {
            certo: 39,
            erros: [
              { valor: 25, fala: 'Desfazer o − 7 é somar 7, não tirar de novo.' },
              {
                valor: 96,
                fala: 'O × 3 foi o 1º passo. Do fim para o começo, o − 7 vem antes.',
              },
            ],
            outro: 'Desfaça o − 7 com a operação contrária.',
          },
          {
            certo: 13,
            erros: [
              { valor: 36, fala: 'Desfazer o × 3 é dividir por 3, não tirar 3.' },
              { valor: 42, fala: 'Desfazer o × 3 é dividir por 3, não somar 3.' },
            ],
            outro: 'Desfaça o × 3 com a operação contrária.',
          },
          {
            certo: 32,
            erros: [
              { valor: 39, fala: 'Falta o − 7: a máquina tira 7 depois do × 3.' },
              { valor: 46, fala: 'A máquina tira 7 no fim, não soma.' },
            ],
            outro: 'Rode na ordem da máquina: primeiro × 3, depois − 7.',
          },
        ],
        explanation: 'Isso! (32 + 7) ÷ 3 = 13, e 13 × 3 − 7 = 32. A entrada era 13.',
      },
      prever: {
        pergunta: 'Para achar a entrada, você desfaz primeiro qual passo?',
        opcoes: ['O × 3', 'O − 7'],
        certo: 1,
      },
      revisar: {
        titulo: 'A solução de um colega para a saída 32',
        linhas: [
          'A máquina fez × 3 e depois − 7. Saiu 32.',
          'Desfaço o − 7 tirando mais 7: 32 − 7 = 25.',
          'Desfaço o × 3: 25 ÷ 3 dá 8 e sobra 1.',
          'Resposta: a entrada era 8, e sobra 1.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: são os passos e a saída da máquina.',
          '',
          'A conta 25 ÷ 3 está certa, mas o 25 veio do erro de antes.',
          'A resposta vem do erro de antes. Confira: 8 × 3 − 7 = 17, não 32.',
        ],
        pergunta: 'Como fica a linha 2 certa?',
        certo: 0,
        cartoes: [
          ['Desfazer o − 7 é somar 7: 32 + 7 = 39.', ''],
          [
            'Desfazer o × 3 antes: 32 ÷ 3.',
            'O × 3 foi o 1º passo. Do fim para o começo, o − 7 vem antes.',
          ],
          [
            'Desfazer o − 7 é dividir por 7: 32 ÷ 7.',
            'Dividir desfaz uma multiplicação. A máquina tirou 7: o contrário é somar 7.',
          ],
        ],
      },
    },
    {
      prompt: 'Nova máquina: + 8 e depois × 4. Saiu 60. Desfaça os passos e ache a entrada.',
      hints: ['Olhe qual passo a máquina fez por último. Desfaça esse primeiro.'],
      config: {
        passos: [
          { op: 'mais', n: 8 },
          { op: 'vezes', n: 4 },
        ],
        saida: 60,
      },
      solution: {
        registro: [
          {
            certo: 7,
            erros: [
              { valor: 13, fala: 'Confira: (13 + 8) × 4 = 84. O último passo foi × 4.' },
              { valor: 15, fala: '15 é o meio do caminho: falta desfazer o + 8.' },
              { valor: 52, fala: '60 − 8 desfaz o + 8 primeiro. O último passo foi × 4.' },
              { valor: 23, fala: 'Desfazer o + 8 é tirar 8, não somar.' },
            ],
            outro: 'Desfaça os dois passos: primeiro o × 4, depois o + 8.',
          },
        ],
        explanation: 'Isso! 60 ÷ 4 = 15 e 15 − 8 = 7. A entrada era 7.',
      },
      prever: {
        pergunta: 'Nova máquina: + 8 e depois × 4. Saiu 60. O primeiro a desfazer muda?',
        opcoes: ['Muda: agora é o × 4', 'Não: ainda é a soma'],
        certo: 0,
      },
      revisar: {
        titulo: 'Outra solução, para a saída 60',
        linhas: [
          'A máquina fez + 8 e depois × 4. Saiu 60.',
          'Começo pelo último passo: 60 ÷ 4 = 15.',
          'Depois desfaço o + 8: 15 − 8 = 7.',
          'Conferi: 7 × 4 + 8 = 36, não 60. Então não é 7.',
        ],
        errada: 3,
        falasLinhas: [
          'Esta está certa: são os passos e a saída da máquina.',
          'Esta está certa: o × 4 foi o último, e ÷ 4 desfaz o × 4.',
          'Esta está certa: tirar 8 desfaz o + 8.',
          '',
        ],
        pergunta: 'O que está errado na linha 4?',
        certo: 1,
        cartoes: [
          [
            'A conta: 7 × 4 + 8 dá 38, não 36.',
            '7 × 4 + 8 dá 36 mesmo. O problema é a ordem dos passos.',
          ],
          ['Rodou fora de ordem: a máquina soma 8 antes. (7 + 8) × 4 = 60.', ''],
          [
            'Conferir não precisa: desfazer já basta.',
            'Conferir é bom. Só precisa rodar na ordem da máquina: + 8, depois × 4.',
          ],
        ],
      },
    },
  ],

  // 30 · Somar linhas, colunas e diagonais sem tentar às cegas (`aula_inv_magico`). Antes: de 1 a 9
  // (Inventor 27): 45 e 15; de 2 a 10: 18. Agora: de 5 a 13 (o quadrado de 1 a 9 com 4 a mais
  // em cada casa, espelhado): 81 e 81 ÷ 3 = 27; de 7 a 15 (outra posição, 6 a mais): 99 ÷ 3 = 33.
  30: [
    {
      prompt: 'Qual é a soma de cada linha? Siga o plano: primeiro some todos, de 5 a 13.',
      config: {
        primeiro: 5,
        grade: [8, null, 6, null, 9, null, 12, null, 10],
        pecas: [5, 7, 11, 13],
      },
      solution: {
        grade: [8, 13, 6, 7, 9, 11, 12, 5, 10],
        registro: [
          {
            certo: 81,
            erros: [
              { valor: 68, fala: 'Faltou o 13.' },
              { valor: 13, fala: '13 é o último número. Some todos, de 5 a 13.' },
              { valor: 45, fala: '45 é a soma de 1 a 9. Aqui os números vão de 5 a 13.' },
            ],
            outro: 'Some de novo: 5 + 13, 6 + 12… dá para juntar de 18 em 18.',
          },
          {
            certo: 27,
            erros: [
              { valor: 13, fala: '13 é o maior número, não a soma da linha.' },
              { valor: 81, fala: '81 é a soma de todos. Reparta em 3 linhas.' },
              { valor: 9, fala: '81 ÷ 9 reparte em 9 casas. São 3 linhas.' },
              { valor: 24, fala: 'Repartir em 3 é dividir em 3 partes iguais.' },
              { valor: 30, fala: 'Repartir em 3 é dividir em 3 partes iguais.' },
            ],
            outro: 'Reparta a soma de todos entre as 3 linhas.',
          },
        ],
        explanation: 'Isso! Todas as linhas, colunas e diagonais somam 27.',
      },
      prever: {
        pergunta: 'Os números vão de 5 a 13. A soma de cada linha passa de 30?',
        opcoes: ['Passa', 'Não passa'],
        certo: 1,
      },
      revisar: {
        titulo: 'A solução de um colega para 5 a 13',
        linhas: [
          'De 5 a 13, a soma de todos é 81.',
          'As 3 linhas juntas usam cada número uma vez.',
          'Então cada linha soma 81 ÷ 9 = 9.',
          'Resposta: cada linha soma 9.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: 5 + 6 + … + 13 = 81.',
          'Esta está certa: as 3 linhas cobrem os 9 números, sem repetir.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 3 certa?',
        certo: 2,
        cartoes: [
          [
            'Cada linha soma 81, o total.',
            '81 é a soma das 3 linhas juntas. Cada linha leva uma parte.',
          ],
          ['Cada linha soma 13, o maior número.', '13 é o maior número, não a soma da linha.'],
          ['São 3 linhas iguais, não 9: 81 ÷ 3 = 27.', ''],
        ],
      },
    },
    {
      prompt: 'Agora os números vão de 7 a 15. Quanto soma cada linha? Use o teclado.',
      hints: [
        'Some de 7 até 15 e reparta em 3. Depois comece por uma linha com uma casa só vazia.',
      ],
      config: {
        primeiro: 7,
        grade: [12, null, 14, null, 11, null, null, null, 10],
        pecas: [7, 8, 9, 13, 15],
      },
      solution: {
        grade: [12, 7, 14, 13, 11, 9, 8, 15, 10],
        registro: [
          {
            certo: 33,
            erros: [
              {
                valor: 27,
                fala: '27 era a soma com 5 a 13. Agora os números vão de 7 a 15: some todos de novo.',
              },
              { valor: 29, fala: 'Cada linha tem 3 números, e cada um deles cresceu 2.' },
              { valor: 99, fala: '99 é a soma de todos. Reparta em 3 linhas.' },
              { valor: 15, fala: '15 é o maior número, não a soma da linha.' },
              { valor: 11, fala: 'Isso reparte em 9 casas. São 3 linhas.' },
            ],
            outro: 'Some de 7 até 15 e reparta em 3 partes iguais.',
          },
        ],
        explanation: 'Isso! Com 7 a 15, cada linha, coluna e diagonal soma 33.',
      },
      prever: {
        pergunta:
          'De 5 a 13 para 7 a 15, cada número cresceu 2. A soma de cada linha cresce quanto?',
        opcoes: ['2', '6', '18'],
        certo: 1,
      },
      revisar: {
        titulo: 'Outra solução, para 7 a 15',
        linhas: [
          'Agora vai de 7 a 15: cada número cresceu 2.',
          'Se cada número cresceu 2, cada linha cresce 2.',
          'Antes cada linha somava 27. Agora, 27 + 2 = 29.',
          'Resposta: cada linha soma 29.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: 7 a 15 é 5 a 13 com 2 a mais em cada.',
          '',
          'O 27 está certo, mas o + 2 veio do erro de antes.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 2 certa?',
        certo: 0,
        cartoes: [
          ['Cada linha tem 3 números, e cada um cresceu 2: a linha cresce 6.', ''],
          [
            'Cada linha cresce 18, porque são 9 números.',
            'Uma linha tem só 3 dos 9 números. Só esses 3 cresceram nela.',
          ],
          [
            'A linha não cresce: ainda soma 27.',
            'Os números ficaram maiores, então a soma cresce. Some todos: 99.',
          ],
        ],
      },
    },
  ],
}
