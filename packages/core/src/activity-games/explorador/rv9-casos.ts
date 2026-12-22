import type { CasosDoRealizador } from './realizador-casos'

/**
 * Os casos próprios do Realizador no módulo 9 da revisão de 22/12/2026 (aulas 48 a 54). Cada aula:
 * `[momento 1, momento 2]`, `null` para não mudar o protótipo (`AULAS_REALIZADOR_BASE`).
 *
 * Os 14 momentos do protótipo repetiam o caso do Construtor (aulas 16, 17, 18, 19, 22, 23 e 24) com
 * os mesmos números, que também eram os dos protótipos do Arquiteto e do Visionário. São brinquedos
 * dos anos iniciais (aulas de retomada de base): o caso novo usa números de vida adulta que a
 * mecânica aceita (a balança vai até 18 cubinhos, as caixas levam até 6 peças, o retângulo até 24
 * quadradinhos). As respostas foram recalculadas pela mecânica e conferidas em
 * `packages/core/tests/aulas-realizador-casos-9.test.ts`. As situações novas do protótipo continuam
 * (são de adulto, com as contas conferidas); a fala da razão certa acompanha a festa nova. Dicas,
 * retornos e previsões apontam o que conferir, sem dizer o número de uma lacuna vazia; `semAntecipar`
 * ligado nas duas mecânicas que o têm (`aula_con_guardar` e `aula_con_trocas`).
 */
export const CASOS_RV9: CasosDoRealizador = {
  // 48 · Códigos e números escondidos (`aula_con_codigo`). Antes: duas peças e 6 somam 16 (10, 5 e
  // 16) e estrela + estrela = 16, estrela + lua = 13 (8, 5 e 18). Agora: duas peças e 5 cubinhos
  // equilibram 17 (17 − 5 = 12, 12 ÷ 2 = 6, 6 + 6 + 5 = 17; cada peça vale mais que os 5 soltos);
  // estrela + estrela = 28 e estrela + lua = 23 (estrela 14, lua 9, pista 3 = 9 + 9 + 14 = 32).
  48: [
    {
      prompt:
        'Duas peças iguais e mais 5 cubinhos equilibram 17. Tire 5 cubinhos dos dois lados, um de cada vez.',
      hints: ['Alterne: um cubinho do prato das peças, um do outro prato. A balança fica reta.'],
      config: {
        soltas: 5,
        total: 17,
        lacunas: [2, 1, 2],
        plano: ['Tirar o 5', 'Repartir', 'Conferir'],
      },
      solution: {
        registro: [
          {
            certo: 12,
            erros: [
              {
                valor: 22,
                fala: '22 é 17 mais 5. Tirar é menos: conte o que ficou do lado do 17.',
              },
              { valor: 17, fala: 'Os 5 já saíram. Conte os cubinhos que ficaram do lado do 17.' },
              { valor: 5, fala: 'Os 5 já saíram. Conte os cubinhos que ficaram do lado do 17.' },
            ],
            outro: 'Confira: conte os cubinhos que ficaram do lado do 17.',
          },
          {
            certo: 6,
            erros: [
              { valor: 12, fala: '12 é das duas peças juntas. Reparta o 12 nas duas.' },
              { valor: 24, fala: '24 é 12 vezes 2. Repartir é dividir: 12 em 2 partes iguais.' },
              { valor: 5, fala: 'Duas peças de 5 dão 10, não 12.' },
              { valor: 7, fala: 'Duas peças de 7 dão 14, não 12.' },
            ],
            outro: 'Confira: duas peças iguais que juntas dão 12.',
          },
          {
            certo: 17,
            erros: [
              { valor: 12, fala: '12 são só as duas peças. Some também os 5 soltos.' },
              { valor: 11, fala: 'São duas peças iguais, e mais 5.' },
            ],
            outro: 'Confira: as duas peças e mais os 5 cubinhos.',
          },
        ],
        explanation: 'Isso! Cada peça vale 6: 6 + 6 + 5 = 17.',
      },
      prever: {
        pergunta: 'Duas peças e mais 5 somam 17. Cada peça vale mais que 5 ou menos que 5?',
        opcoes: ['Mais que 5', 'Menos que 5'],
        certo: 0,
      },
    },
    {
      hints: ['Comece pela pista que só tem um tipo de símbolo.'],
      config: { pistas: [28, 23], lacunas: [2, 2, 2] },
      solution: {
        registro: [
          { certo: 14 },
          { certo: 9 },
          {
            certo: 32,
            erros: [
              { valor: 23, fala: 'São três símbolos: duas luas e uma estrela.' },
              { valor: 37, fala: 'A pista 3 tem duas luas e uma estrela, não duas estrelas.' },
            ],
            outro: 'Use os mesmos valores das outras pistas.',
          },
        ],
        explanation: 'Isso! Estrela 14 e lua 9 em todas as pistas. A pista 3 dá 9 + 9 + 14 = 32.',
      },
      prever: {
        pergunta:
          'Estrela + estrela = 28 e estrela + lua = 23. A pista 3, lua + lua + estrela, dá mais ou menos que 28?',
        opcoes: ['Mais que 28', 'Menos que 28'],
        certo: 0,
      },
    },
  ],

  // 49 · Escolher e conferir as quatro operações (`aula_con_guardar`). Antes: 31 em caixas de 5
  // (sobra 1, 7 caixas); 47 em caixas de 6 (8 caixas). Agora: 52 em caixas de 6 (52 = 6 × 8 + 4:
  // sobra 4, 9 caixas; bastam 8? não); 37 em caixas de 5 (37 = 5 × 7 + 2: 8 caixas; a última fica
  // com menos de 5). `semAntecipar` (`k4.ts`): a fala que pede a sobra não diz 8 × 6 = 48.
  49: [
    {
      prompt: 'Guarde as 52 peças. Cabem 6 em cada caixa. Toque numa caixa para encher.',
      hints: [
        'Cada toque numa caixa vazia a enche com 6. Quando não couber outra cheia, olhe o que ficou de fora.',
      ],
      config: { pecas: 52, cabe: 6, caixas: 9, semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 4,
            erros: [
              { valor: 0, fala: 'Olhe o montinho: ainda tem peça fora das caixas.' },
              { valor: 48, fala: '48 já estão nas caixas. Quantas ficaram fora?' },
              { valor: 8, fala: '8 são as caixas cheias. Quantas peças ficaram fora?' },
              { valor: 6, fala: '6 cabem numa caixa. Quantas ficaram fora?' },
            ],
            outro: 'Conte as peças que ficaram no montinho.',
          },
          {
            certo: 9,
            erros: [
              { valor: 8, fala: 'As 4 peças que sobraram também precisam de caixa.' },
              { valor: 52, fala: '52 são as peças, não as caixas.' },
            ],
            outro: 'Conte as caixas que têm peças.',
          },
        ],
        explanation:
          'Isso! 52 = 6 × 8 + 4: 8 caixas guardam 48, e as 4 que sobram pedem a caixa 9.',
      },
      prever: {
        pergunta: '52 peças em caixas de 6: bastam 8 caixas?',
        opcoes: ['Bastam', 'Precisa mais'],
        certo: 1,
      },
    },
    {
      prompt: 'Agora são 37 peças e cabem 5 em cada caixa. Guarde todas.',
      hints: ['Encha caixas até não caber outra cheia. O que ficou de fora também precisa ir.'],
      config: { pecas: 37, cabe: 5, caixas: 9, semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 8,
            erros: [
              { valor: 7, fala: 'Sobraram peças fora. Elas também precisam de caixa.' },
              { valor: 2, fala: '2 são as peças que sobram, não as caixas.' },
              { valor: 9, fala: 'A 9ª ficaria vazia.' },
              { valor: 37, fala: '37 são as peças, não as caixas.' },
            ],
            outro: 'Conte as caixas cheias. E as peças que sobram?',
          },
        ],
        explanation: 'Isso! 37 = 5 × 7 + 2: 7 caixas cheias, e as 2 que sobram pedem a caixa 8.',
      },
      prever: {
        pergunta: '37 peças em caixas de 5: a última caixa usada fica cheia?',
        opcoes: ['Fica cheia', 'Fica com menos de 5'],
        certo: 1,
      },
    },
  ],

  // 50 · Comprimento, massa e capacidade: a unidade importa (`aula_con_unidade`). Antes: 6 kg com
  // 5650 g (6000 e 350); 3 kg com 2475 g (3000 e 525). Agora: a caixa de entrega aguenta 7 kg e
  // já tem 6140 g (7000 e 860, pesos de 200 e de 20; cabe mais de meio quilo); 9 kg com 8655 g
  // (9000 e 345, pesos de 100 e de 15; cabe menos do que na primeira caixa).
  50: [
    {
      prompt:
        'A caixa de entrega aguenta 7 kg e já tem 6140 g. Primeiro, tudo em gramas: 7 kg são quantos gramas?',
      hints: [
        'Quilo para grama: cada 1 kg vale 1000 g.',
        'Depois ponha pesos até o ponteiro tocar a linha vermelha.',
      ],
      config: { kg: 7, ja: 6140, escala: 6000, pesos: [200, 20] },
      solution: {
        registro: [
          {
            certo: 7000,
            erros: [
              { valor: 70, fala: '1 kg são 1000 g. 70 g não chega nem a 1 kg.' },
              { valor: 700, fala: '1 kg são 1000 g. 700 g não chega nem a 1 kg.' },
              { valor: 7, fala: '7 é em quilos. Aqui vai em gramas: 1 kg são 1000 g.' },
            ],
            outro: 'Lembre: 1 kg são 1000 g.',
          },
          {
            certo: 860,
            erros: [
              { valor: 6133, fala: '7 está em quilos e 6140 em gramas.' },
              { valor: 760, fala: 'Confira somando: 6140 + 760 não chega a 7000.' },
            ],
            outro: 'Some os pesos que você pôs na caixa.',
          },
        ],
        explanation: 'Isso! 7 kg são 7000 g, e 7000 − 6140 = 860. A caixa ainda recebe 860 g.',
      },
      prever: {
        pergunta: 'A caixa aguenta 7 kg e já tem 6140 g. Ainda cabe mais de meio quilo?',
        opcoes: ['Mais de meio quilo', 'Menos de meio quilo'],
        certo: 0,
      },
    },
    {
      prompt: 'Agora aguenta 9 kg e já tem 8655 g. Quantos gramas ainda cabem?',
      hints: [
        'Passe os quilos para gramas antes de qualquer conta.',
        'Depois complete até a linha vermelha.',
      ],
      config: { kg: 9, ja: 8655, escala: 8000, pesos: [100, 15] },
      solution: {
        registro: [
          {
            certo: 9000,
            erros: [
              { valor: 90, fala: '1 kg são 1000 g. 90 g não chega nem a 1 kg.' },
              { valor: 900, fala: '1 kg são 1000 g. 900 g não chega nem a 1 kg.' },
              { valor: 9, fala: '9 é em quilos. Aqui vai em gramas: 1 kg são 1000 g.' },
            ],
            outro: 'Lembre: 1 kg são 1000 g.',
          },
          {
            certo: 345,
            erros: [
              { valor: 8646, fala: '9 está em quilos e 8655 em gramas.' },
              { valor: 245, fala: 'Confira somando: 8655 + 245 não chega a 9000.' },
            ],
            outro: 'Some os pesos que você pôs na caixa.',
          },
        ],
        explanation: 'Isso! 9 kg são 9000 g, e 8655 + 345 = 9000. Cabem mais 345 g.',
      },
      prever: {
        pergunta:
          'Agora aguenta 9 kg e já tem 8655 g. Cabe mais ou menos do que coube na primeira caixa?',
        opcoes: ['Mais que na primeira', 'Menos que na primeira'],
        certo: 1,
      },
    },
  ],

  // 51 · Semanas, meses e intervalos de tempo (`aula_con_tempo`). Antes: 9h45 + 90 min (pedaços de
  // 15) → 15 e 75; 14h50 + 100 min → 90. Agora: o turno das 6h35 com 175 min (7 pedaços de 25) →
  // 25 até as 7h e 150 depois (até as 9h30); o simulado das 13h30 com 330 min (11 pedaços de 30,
  // como um dia de Enem) → 300 depois das 14h (até as 19h). O plano cita a hora nova.
  51: [
    {
      prompt:
        'O turno começa às 6h35 e dura 175 minutos. Em quantos minutos passa das 7h? Ande até as 7h.',
      hints: ['Ande pedaço por pedaço até a linha das 7h.', 'Quantos minutos andou até ela?'],
      config: {
        inicio: 6 * 60 + 35,
        passo: 25,
        blocos: 7,
        marco: 7 * 60,
        nome: 'turno',
        lacunas: [
          { caixas: 2, max: 2 },
          { caixas: 3, max: 3 },
        ],
        plano: ['Até as 7h', 'O que passa das 7h'],
      },
      solution: {
        registro: [
          {
            certo: 25,
            erros: [
              { valor: 35, fala: '35 é o minuto do começo. Conte de 6h35 até 7h.' },
              { valor: 60, fala: '60 é uma hora inteira. Conte de 6h35 até 7h.' },
            ],
            outro: 'Conte os minutos do pedaço amarelo, até a linha das 7h.',
          },
          {
            certo: 150,
            erros: [
              { valor: 175, fala: '175 é o turno todo.' },
              { valor: 25, fala: '25 é antes das 7h.' },
              {
                valor: 140,
                fala: 'Esse tirou 35, o minuto do relógio. Tire só o pedaço antes das 7h.',
              },
            ],
            outro: 'Conte só os pedaços depois da linha das 7h.',
          },
        ],
        explanation:
          'Isso! 25 minutos até as 7h. Depois das 7h: 175 − 25 = 150 minutos, até as 9h30.',
      },
      prever: {
        pergunta: 'O turno passa das 7h por mais ou menos de 2 horas?',
        opcoes: ['Mais de 2 horas', 'Menos de 2 horas'],
        certo: 0,
      },
    },
    {
      prompt: 'O simulado começa às 13h30 e dura 330 minutos. Em quantos minutos passa das 14h?',
      hints: ['Primeiro até as 14h.', 'Depois conte só o que passa das 14h.'],
      config: {
        inicio: 13 * 60 + 30,
        passo: 30,
        blocos: 11,
        marco: 14 * 60,
        nome: 'simulado',
        lacunas: [{ caixas: 3, max: 3 }],
        plano: ['Até as 14h', 'O que passa das 14h'],
      },
      solution: {
        registro: [
          {
            certo: 300,
            erros: [
              { valor: 330, fala: '330 é o simulado todo.' },
              { valor: 30, fala: 'Esses 30 minutos ficam antes das 14h.' },
            ],
            outro: 'Conte só os pedaços depois da linha das 14h.',
          },
        ],
        explanation: 'Isso! 30 minutos até as 14h. Depois: 330 − 30 = 300 minutos, até as 19h.',
      },
      prever: {
        pergunta: 'O simulado passa das 14h por mais ou menos de 4 horas?',
        opcoes: ['Mais de 4 horas', 'Menos de 4 horas'],
        certo: 0,
      },
    },
  ],

  // 52 · Como saber que não existe uma escolha melhor (`aula_con_retangulos`). Antes: 12 (1 × 12
  // pronto) → 16 e 14; 24, lista vazia → 50, 28, 22 e 20. Agora: 15 (1 × 15 pronto; as linhas 2 e
  // 4 não fecham) → 3 × 5 = 16; 14, lista vazia (as linhas 3 e 4 não fecham) → 1 × 14 = 30 e
  // 2 × 7 = 18. Os números de 3 retângulos ou mais (12, 16, 18, 20, 24) já são de outras faixas.
  52: [
    {
      prompt:
        'Com 15 quadradinhos, que retângulos dá para fazer? 1 × 15 já está na lista. Mude as linhas e guarde.',
      hints: ['Teste 2, 3 e 4 linhas.', 'Guarde só o que fecha retângulo.'],
      config: { quadradinhos: 15, linhasMax: 4, prontos: [[1, 15]] },
      solution: {
        registro: [
          {
            certo: 16,
            erros: [
              {
                valor: 15,
                fala: '15 são os quadradinhos de dentro. Some os 4 lados: 3 + 5 + 3 + 5.',
              },
              { valor: 8, fala: 'Isso é só a metade. Some os 4 lados: 3 + 5 + 3 + 5.' },
            ],
            outro: 'Some os 4 lados: 3 + 5 + 3 + 5.',
          },
        ],
        explanation:
          'Isso! 3 × 5 tem o menor contorno: 16. As linhas 2 e 4 não fecham, então não há outra escolha.',
      },
      prever: {
        pergunta: 'Com 15 quadradinhos, além de 1 × 15, dá para fazer um retângulo de 2 linhas?',
        opcoes: ['Dá', 'Não dá'],
        certo: 1,
      },
    },
    {
      prompt:
        'Agora são 14 quadradinhos, e a lista está vazia. Teste as linhas e guarde cada retângulo.',
      hints: ['Teste as linhas de 1 a 4.', 'Guarde só os que fecham retângulo.'],
      config: { quadradinhos: 14, linhasMax: 4, prontos: [] },
      solution: {
        registro: [
          {
            certo: 30,
            erros: [
              {
                valor: 14,
                fala: '14 são os quadradinhos de dentro. Some os 4 lados: 1 + 14 + 1 + 14.',
              },
              { valor: 15, fala: 'Isso é só a metade. Some os 4 lados: 1 + 14 + 1 + 14.' },
            ],
            outro: 'Some os 4 lados: 1 + 14 + 1 + 14.',
          },
          {
            certo: 18,
            erros: [
              {
                valor: 14,
                fala: '14 são os quadradinhos de dentro. Some os 4 lados: 2 + 7 + 2 + 7.',
              },
              { valor: 9, fala: 'Isso é só a metade. Some os 4 lados: 2 + 7 + 2 + 7.' },
            ],
            outro: 'Some os 4 lados: 2 + 7 + 2 + 7.',
          },
        ],
        explanation:
          'Isso! Com 14 só há 1 × 14 e 2 × 7: o menor contorno é 18. As linhas 3 e 4 não fecham.',
      },
      prever: {
        pergunta: 'Com 14 quadradinhos, o retângulo de 1 linha tem o menor contorno?',
        opcoes: ['Tem', 'Não tem'],
        certo: 1,
      },
    },
  ],

  // 53 · Conjuntos que se sobrepõem (`aula_con_aros`). Antes: 13, 11 e 3 (só A 10, só B 8, pelo
  // menos um 21); 15, 12 e 5 (22). Agora: 52, 39 e 17 (só A 35, só B 22, pelo menos um 74; não
  // passa de 90, embora 52 + 39 passe); 76, 63 e 31 (45 + 31 + 32 = 108; passa de 100). Somar os
  // dois aros (91 e 139) cabe na lacuna, para o retorno do engano comum aparecer.
  53: [
    {
      prompt: '52 usam A, 39 usam B e 17 usam os dois. Onde ficam os 17? Toque na região.',
      hints: ['Quem usa os dois está nos dois grupos ao mesmo tempo. Que região é das duas?'],
      config: { a: 52, b: 39, ab: 17, lacunas: [2, 2, 2] },
      solution: {
        registro: [
          {
            certo: 35,
            erros: [{ valor: 52, fala: '52 conta também os 17 do meio. Só A é sem eles.' }],
            outro: 'Confira: 52 usam A; tire os 17 que estão no meio.',
          },
          {
            certo: 22,
            erros: [{ valor: 39, fala: '39 conta também os 17 do meio. Só B é sem eles.' }],
            outro: 'Confira: 39 usam B; tire os 17 que estão no meio.',
          },
          {
            certo: 74,
            erros: [
              { valor: 91, fala: 'Os 17 do meio foram contados duas vezes.' },
              { valor: 57, fala: 'Faltou o meio: os 17 que usam os dois também contam.' },
            ],
            outro: 'Some as três regiões: só A, o meio e só B.',
          },
        ],
        explanation: 'Isso! 35 + 17 + 22 = 74 usam pelo menos um. Os 17 do meio contam uma vez só.',
      },
      prever: {
        pergunta: '52 usam A, 39 usam B e 17 usam os dois. Quem usa pelo menos um passa de 90?',
        opcoes: ['Passa', 'Não passa'],
        certo: 1,
      },
    },
    {
      prompt: 'Agora: 76 usam A, 63 usam B e 31 usam os dois. Quantos usam pelo menos um?',
      hints: ['Ponha primeiro quem usa os dois. Depois pense em só A e só B.'],
      config: { a: 76, b: 63, ab: 31, lacunas: [3] },
      solution: {
        registro: [
          {
            certo: 108,
            erros: [
              { valor: 139, fala: 'Os 31 do meio foram contados duas vezes.' },
              { valor: 77, fala: 'Tirou o meio duas vezes: o meio conta uma vez.' },
            ],
            outro: 'Conte cada região uma vez: só A, o meio e só B.',
          },
        ],
        explanation: 'Isso! 45 + 31 + 32 = 108. O meio conta uma vez só.',
      },
      prever: {
        pergunta: 'Agora 76, 63 e 31 nos dois. Quem usa pelo menos um passa de 100?',
        opcoes: ['Passa', 'Não passa'],
        certo: 0,
      },
    },
  ],

  // 54 · Somar e subtrair entendendo as trocas (`aula_con_trocas`). Antes: 4006 − 1756 = 2250;
  // 3005 − 1248 = 1757. Agora: 8030 − 4562 = 3468 (as unidades trocam das dezenas; as dezenas, com
  // as centenas vazias, trocam a partir do milhar; dá menos que 4000) e 6002 − 2747 = 3255 (dezenas
  // e centenas vazias: a troca começa no milhar; passa de 3000). `semAntecipar` (`k4.ts`).
  54: [
    {
      prompt: 'Calcule 8030 − 4562 no quadro, das unidades para a esquerda. Quando faltar, troque.',
      hints: [
        'Comece pelas unidades. Quando a ordem de cima não tem ficha, a troca vem de uma ordem mais alta.',
      ],
      config: { a: 8030, b: 4562, semAntecipar: true },
      solution: {
        registro: [
          { certo: 8 },
          { certo: 6 },
          { certo: 4 },
          { certo: 3 },
          {
            certo: 8030,
            erros: [
              {
                valor: 7920,
                fala: 'Faltou o vai-um: quando passa de 9, troque 10 por 1 da ordem de cima.',
              },
              { valor: 1094, fala: 'Para conferir, some: 3468 mais 4562.' },
            ],
            outro:
              'Some ordem por ordem, das unidades. Quando passa de 9, troque 10 por 1 da ordem de cima.',
          },
        ],
        explanation: 'Isso! 8030 − 4562 = 3468, e 3468 + 4562 volta a 8030.',
      },
      prever: {
        pergunta: '8030 − 4562 dá mais ou menos que 4000?',
        opcoes: ['Mais que 4000', 'Menos que 4000'],
        certo: 1,
      },
    },
    {
      prompt: 'Agora 6002 − 2747, sem ajuda por coluna. Troque no quadro e escreva o resultado.',
      hints: [
        'Nas unidades, 2 − 7 não dá, e dezenas e centenas estão vazias: a troca começa no milhar.',
      ],
      config: { a: 6002, b: 2747, semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 3255,
            erros: [
              {
                valor: 4745,
                fala: 'Em cada ordem você tirou o menor do maior. Quando falta, troque.',
              },
              { valor: 4255, fala: 'Depois de trocar, a ordem de cima fica com uma a menos.' },
              { valor: 3355, fala: 'Depois de trocar, a ordem de cima fica com uma a menos.' },
              { valor: 3265, fala: 'Depois de trocar, a ordem de cima fica com uma a menos.' },
            ],
            outro: 'Confira ordem por ordem, das unidades para a esquerda. Quando falta, troque.',
          },
          {
            certo: 6002,
            erros: [
              {
                valor: 5992,
                fala: 'Faltou o vai-um: quando passa de 9, troque 10 por 1 da ordem de cima.',
              },
              { valor: 508, fala: 'Para conferir, some: 3255 mais 2747.' },
            ],
            outro:
              'Some ordem por ordem, das unidades. Quando passa de 9, troque 10 por 1 da ordem de cima.',
          },
        ],
        explanation: 'Isso! 6002 − 2747 = 3255, e 3255 + 2747 volta a 6002.',
      },
      prever: {
        pergunta: '6002 − 2747: o resultado passa de 3000?',
        opcoes: ['Passa', 'Não passa'],
        certo: 0,
      },
    },
  ],
}
