import type { AulasFaiscaDoGrupo } from './aulas-tipos'

/**
 * Os dois momentos de cada aula do grupo 4 do curso do Construtor (aulas 16–20), com as falas, os
 * números e os porquês dos protótipos do canvas de 18/12/2026 (`C16-Aros`, `C17-Codigo`,
 * `C18-Guardar`, `C19-Trocas`, `C20-Produtos`). Nas aulas 16–20 a seção vem depois do vídeo 2,
 * que para no caso do momento 1 sem resolvê-lo (revisão de 22/12/2026); o momento 2 é o mesmo
 * problema com dados trocados (e uma etapa de apoio a menos). O `rever` cita uma frase dos vídeos.
 */
const TEMA = '#b5470a'

export const K4_AULAS: AulasFaiscaDoGrupo = {
  // C16 · Os dois aros
  16: [
    {
      prompt: '13 usam A, 11 usam B e 3 usam os dois. Onde ficam os 3? Toque na região.',
      hints: ['Quem usa os dois fica dentro dos dois aros: no meio.'],
      rever: 'No vídeo: cada um aparece uma vez só no desenho, mesmo quem faz as duas coisas.',
      config: {
        mechanic: 'aula_con_aros',
        momento: 1,
        a: 13,
        b: 11,
        ab: 3,
        lacunas: [2, 1, 2],
        plano: ['Os dois juntos', 'Só A e só B', 'Todos'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_aros',
        registro: [
          {
            certo: 10,
            erros: [{ valor: 13, fala: '13 conta também os 3 do meio. Só A é sem eles.' }],
            outro: 'Confira: 13 usam A; tire os 3 que estão no meio.',
          },
          {
            certo: 8,
            erros: [{ valor: 11, fala: '11 conta também os 3 do meio. Só B é sem eles.' }],
            outro: 'Confira: 11 usam B; tire os 3 que estão no meio.',
          },
          {
            certo: 21,
            erros: [
              { valor: 24, fala: 'Os 3 do meio foram contados duas vezes.' },
              { valor: 18, fala: 'Faltou o meio: os 3 que usam os dois.' },
            ],
            outro: 'Some as três regiões: 10, 3 e 8.',
          },
        ],
        explanation: 'Isso! 10 + 3 + 8 = 21. Os 3 do meio contam uma vez só.',
      },
    },
    {
      prompt: 'Agora: 15 usam A, 12 usam B e 5 usam os dois. Quantos usam pelo menos um?',
      hints: ['Ponha o 5 no meio. Depois pense em só A e só B.'],
      rever:
        'No vídeo: quando você soma os dois grupos, o meio aparece duas vezes, e é preciso tirar uma vez.',
      config: {
        mechanic: 'aula_con_aros',
        momento: 2,
        a: 15,
        b: 12,
        ab: 5,
        lacunas: [2],
        plano: ['Os dois juntos', 'Só A e só B', 'Todos'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_aros',
        registro: [
          {
            certo: 22,
            erros: [
              { valor: 27, fala: 'Os 5 do meio foram contados duas vezes.' },
              { valor: 17, fala: 'Tirou o meio duas vezes.' },
            ],
            outro: 'Conte cada região uma vez: só A, o meio e só B.',
          },
        ],
        explanation: 'Isso! 10 + 5 + 7 = 22. O meio conta uma vez só.',
      },
    },
  ],
  // C17 · O código dos símbolos
  17: [
    {
      prompt: 'As duas peças são iguais. Tire 6 cubinhos dos dois lados, um de cada vez.',
      hints: ['Tire um cubinho de um lado e depois um do outro. A balança fica reta.'],
      rever: 'No vídeo: tire o que você já conhece dos dois lados.',
      config: {
        mechanic: 'aula_con_codigo',
        momento: 1,
        soltas: 6,
        total: 16,
        lacunas: [2, 1, 2],
        plano: ['Tirar o 6', 'Repartir', 'Conferir'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_codigo',
        registro: [
          {
            certo: 10,
            erros: [
              {
                valor: 22,
                fala: '22 é 16 mais 6. Tirar é menos: conte o que ficou do lado do 16.',
              },
              { valor: 16, fala: 'Os 6 já saíram. Conte os cubinhos que ficaram do lado do 16.' },
              { valor: 6, fala: 'Os 6 já saíram. Conte os cubinhos que ficaram do lado do 16.' },
            ],
            outro: 'Confira: conte os cubinhos que ficaram do lado do 16.',
          },
          {
            certo: 5,
            erros: [
              { valor: 10, fala: '10 é para as duas peças. Reparta o 10 nas duas.' },
              { valor: 20, fala: '20 é 10 vezes 2. Repartir é dividir: 10 em 2 partes iguais.' },
              { valor: 4, fala: 'Duas peças de 4 dão 8, não 10.' },
              { valor: 6, fala: 'Duas peças de 6 dão 12, não 10.' },
            ],
            outro: 'Confira: duas peças iguais que juntas dão 10.',
          },
          {
            certo: 16,
            erros: [
              { valor: 10, fala: '10 são só as duas peças. Some também o 6.' },
              { valor: 11, fala: 'São duas peças de 5, e mais 6.' },
            ],
            outro: 'Confira: 5 mais 5 mais 6.',
          },
        ],
        explanation: 'Isso! Cada peça vale 5: 5 + 5 + 6 = 16.',
      },
    },
    {
      prompt: 'Cada símbolo esconde um número. Quanto vale a estrela? Olhe a pista 1.',
      hints: ['Na pista 1 só há estrelas: duas iguais que dão 16.'],
      rever: 'No vídeo: comece pela pista mais simples e confira os valores em todas.',
      config: {
        mechanic: 'aula_con_codigo',
        momento: 2,
        pistas: [16, 13],
        lacunas: [2, 2, 2],
        plano: ['Achar a estrela', 'Achar a lua', 'Conferir a pista 3'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_codigo',
        // A estrela e a lua erradas têm o porquê calculado: “6 mais 6 dá 12, não 16.”
        registro: [
          { certo: 8 },
          { certo: 5 },
          {
            certo: 18,
            erros: [{ valor: 13, fala: 'São três símbolos: duas luas e uma estrela.' }],
            outro: 'Use os mesmos valores das outras pistas.',
          },
        ],
        explanation: 'Estrela 8 e lua 5 em todas as pistas. A pista 3 dá 18.',
      },
    },
  ],
  // C18 · Guardar em caixas
  18: [
    {
      prompt: 'Guarde as 31 peças. Cabem 5 em cada caixa. Toque numa caixa para encher.',
      hints: ['Toque numa caixa vazia: ela enche com 5. A sobra também precisa de caixa.'],
      rever: 'No vídeo: a sobra também precisa de lugar.',
      config: {
        mechanic: 'aula_con_guardar',
        momento: 1,
        pecas: 31,
        cabe: 5,
        caixas: 8,
        lacunas: [1, 1],
        plano: ['Encher caixas', 'Ver a sobra', 'Contar caixas'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_guardar',
        registro: [
          {
            certo: 1,
            erros: [
              { valor: 0, fala: 'Olhe o montinho: ainda tem peça fora das caixas.' },
              { valor: 30, fala: '30 já estão nas caixas. Quantas ficaram fora?' },
              { valor: 6, fala: '6 são as caixas cheias. Quantas peças ficaram fora?' },
              { valor: 5, fala: '5 cabem numa caixa. Quantas ficaram fora?' },
            ],
            outro: 'Conte as peças que ficaram no montinho.',
          },
          {
            certo: 7,
            erros: [
              { valor: 6, fala: 'A peça que sobrou também precisa de caixa.' },
              { valor: 8, fala: 'A 8ª ficou vazia.' },
              { valor: 31, fala: '31 são as peças, não as caixas.' },
            ],
            outro: 'Conte as caixas que têm peças.',
          },
        ],
        explanation: 'Isso! 6 caixas guardam 30. A peça que sobrou precisa da caixa 7.',
      },
    },
    {
      prompt: 'Agora são 47 peças e cabem 6 em cada caixa. Guarde todas.',
      hints: ['Encha caixas até não caber mais uma cheia. E as peças que sobram?'],
      rever: 'No vídeo: a pergunta decide o que fazer com a sobra.',
      config: {
        mechanic: 'aula_con_guardar',
        momento: 2,
        pecas: 47,
        cabe: 6,
        caixas: 9,
        lacunas: [1],
        plano: ['Encher caixas', 'Ver a sobra', 'Contar caixas'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_guardar',
        // 7 com a sobra já guardada tem o porquê calculado: “A caixa com as 5 da sobra também conta.”
        registro: [
          {
            certo: 8,
            erros: [
              { valor: 7, fala: 'Sobraram 5 peças fora. Elas também precisam de caixa.' },
              { valor: 5, fala: '5 são as peças que sobram, não as caixas.' },
              { valor: 9, fala: 'A 9ª ficaria vazia.' },
              { valor: 47, fala: '47 são as peças, não as caixas.' },
            ],
            outro: 'Conte as caixas cheias. E as peças que sobram?',
          },
        ],
        explanation: 'Isso! 7 caixas guardam 42. As 5 que sobram precisam da caixa 8.',
      },
    },
  ],
  // C19 · O quadro das trocas
  19: [
    {
      prompt: 'Comece pelas unidades: 6 − 6. Escreva o resultado embaixo da conta.',
      hints: ['Comece pelas unidades. Se em cima tem menos, troque 1 ficha da ordem de cima.'],
      rever:
        'No vídeo: quando falta numa casa, troque uma ficha da casa da esquerda por dez fichas menores, e só depois tire.',
      config: {
        mechanic: 'aula_con_trocas',
        momento: 1,
        a: 4006,
        b: 1756,
        lacunas: [1, 1, 1, 1, 4],
        plano: ['Trocar quando falta', 'Tirar por ordem', 'Conferir somando'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_trocas',
        // As colunas erradas têm o porquê calculado pelo quadro (“Troque primeiro”, “uma a menos”).
        registro: [
          { certo: 0 },
          { certo: 5 },
          { certo: 2 },
          { certo: 2 },
          {
            certo: 4006,
            erros: [{ valor: 494, fala: 'Para conferir, some: 2250 mais 1756.' }],
            outro:
              'Some ordem por ordem, das unidades. Quando passa de 9, troque 10 por 1 da ordem de cima.',
          },
        ],
        explanation: 'Isso! 4006 − 1756 = 2250, e 2250 + 1756 volta a 4006.',
      },
    },
    {
      prompt: 'Agora 3005 − 1248, sem ajuda por coluna. Troque no quadro e escreva o resultado.',
      hints: ['Nas unidades, 5 − 8 não dá. Dezenas e centenas estão vazias: comece pelo milhar.'],
      rever:
        'No vídeo: é uma troca em cadeia, sempre da esquerda para a direita. Se a soma volta ao começo, a conta de menos está certa.',
      config: {
        mechanic: 'aula_con_trocas',
        momento: 2,
        a: 3005,
        b: 1248,
        lacunas: [4, 4],
        plano: ['Trocar quando falta', 'Tirar por ordem', 'Conferir somando'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_trocas',
        registro: [
          {
            certo: 1757,
            erros: [
              {
                valor: 2243,
                fala: 'Em cada ordem você tirou o menor do maior. Quando falta, troque.',
              },
              { valor: 1767, fala: 'Depois de trocar, a ordem de cima fica com uma a menos.' },
              { valor: 1857, fala: 'Depois de trocar, a ordem de cima fica com uma a menos.' },
            ],
            outro: 'Confira ordem por ordem, das unidades para a esquerda. Quando falta, troque.',
          },
          {
            certo: 3005,
            erros: [{ valor: 509, fala: 'Para conferir, some: 1757 mais 1248.' }],
            outro:
              'Some ordem por ordem, das unidades. Quando passa de 9, troque 10 por 1 da ordem de cima.',
          },
        ],
        explanation: 'Isso! 3005 − 1248 = 1757, e 1757 + 1248 volta a 3005.',
      },
    },
  ],
  // C20 · O retângulo dos produtos
  20: [
    {
      prompt: 'O retângulo mede 26 por 15. Corte cada lado em dezenas e unidades.',
      hints: ['Corte cada lado em dezenas e unidades. Depois faça a área de cada parte.'],
      rever:
        'No vídeo: cortar em dezenas e unidades transforma uma conta difícil em quatro contas fáceis.',
      config: {
        mechanic: 'aula_con_produtos',
        momento: 1,
        largura: 26,
        altura: 15,
        cortesLargura: [
          [13, 13],
          [20, 6],
          [25, 1],
        ],
        cortesAltura: [
          [7, 8],
          [14, 1],
          [10, 5],
        ],
        prontas: [0, 3],
        malha: true,
        ordem: [0, 2, 1, 3],
        lacunas: [3, 3, 3, 3, 3],
        plano: ['Cortar os lados', 'Quatro áreas', 'Somar'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_produtos',
        // As áreas erradas têm o porquê calculado (“soma os lados”, “O 10 vale 10”, “fileiras”).
        registro: [
          { certo: 200 },
          { certo: 60 },
          { certo: 100 },
          { certo: 30 },
          {
            certo: 390,
            erros: [
              { valor: 230, fala: 'Faltaram dois retângulos.' },
              { valor: 190, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 330, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 290, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 360, fala: 'Faltou um retângulo. Some as quatro áreas.' },
            ],
            outro: 'Some as quatro áreas, uma por uma.',
          },
        ],
        explanation: 'Isso! 200 + 100 + 60 + 30 = 390. Então 26 × 15 = 390.',
      },
    },
    {
      prompt: 'Agora 34 por 12, sem nenhuma área pronta. Corte os lados.',
      hints: ['Corte cada lado em dezenas e unidades. Faça as 4 áreas e some todas.'],
      rever:
        'No vídeo: são sempre quatro pedaços, e, se você esquecer um, a área fica menor do que é.',
      config: {
        mechanic: 'aula_con_produtos',
        momento: 2,
        largura: 34,
        altura: 12,
        cortesLargura: [
          [17, 17],
          [30, 4],
          [24, 10],
        ],
        cortesAltura: [
          [10, 2],
          [6, 6],
          [11, 1],
        ],
        prontas: [],
        lacunas: [3, 3, 3, 3, 3],
        plano: ['Cortar os lados', 'Quatro áreas', 'Somar'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_produtos',
        registro: [
          { certo: 300 },
          { certo: 40 },
          { certo: 60 },
          { certo: 8 },
          {
            certo: 408,
            erros: [
              { valor: 308, fala: 'Faltaram dois retângulos: 30 × 2 e 4 × 10.' },
              { valor: 108, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 368, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 348, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 400, fala: 'Faltou um retângulo. Some as quatro áreas.' },
            ],
            outro: 'Some as quatro áreas, uma por uma.',
          },
        ],
        explanation: 'Isso! 300 + 40 + 60 + 8 = 408. Então 34 × 12 = 408.',
      },
    },
  ],
}
