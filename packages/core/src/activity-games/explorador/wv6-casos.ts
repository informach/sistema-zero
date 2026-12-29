import type { CasosDoVisionario } from './visionario-casos'

/**
 * O caso próprio do Visionário nas aulas 24 a 29 (revisão de 22/12/2026; ver `visionario-casos.ts`).
 * Cada aula traz `[momento 1, momento 2]`; `null` deixa o momento do protótipo como está.
 *
 * As aulas 24 e 25 usam mecânicas só do Visionário (`aula_vis_funcional`, `aula_vis_reta3d`), mas o
 * Realizador 64 e 65 parte do protótipo com os mesmos números: o Visionário ganhou números próprios.
 * A 26 repetia o Inventor 13 (e o Realizador 66) e tinha o momento 2 igual ao da aula 18; ficou com
 * bases de área par até 60 (a aula 18 fica com área ímpar ou acima de 60). As 27, 28 e 29 repetiam o
 * Construtor 17 e o Inventor 20 e 21. Em todos, a previsão e a fronteira são novas e próprias; as
 * respostas foram recalculadas pela mecânica e conferidas em
 * `packages/core/tests/aulas-visionario-casos-6.test.ts` (e jogadas no DOM no member-shell). As dicas
 * e os retornos de resposta errada apontam o que conferir, sem dizer a resposta.
 */
export const CASOS_WV6: CasosDoVisionario = {
  // 24 · Escolhas que revelam a regra (`aula_vis_funcional`). Antes: f(1) = 6 e o alvo f(5) = 30;
  // f(1) = 7 e o alvo f(4) = 28 (os do Realizador 64). Agora: f(1) = 13 e f(5) = 65 (tabela 0, 13,
  // 26, 39, 52, 65); f(1) = 17 e f(4) = 68, com duas escolhas (1 + 1 e 2 + 2). As fronteiras usam
  // funções que não são lineares (x² + 12, x² + 30) para mostrar que f(1) sozinho não decide nada.
  24: [
    {
      prompt: 'f(x + y) = f(x) + f(y) e f(1) = 13. Escolha x e y para revelar f(5).',
      hints: ['Use só entradas que a tabela já tem: f(x) e f(y) precisam estar lá.'],
      config: { f1: 13 },
      solution: {
        tabela: [0, 13, 26, 39, 52, 65].map((certo) => ({ certo })),
        explanation: 'Isso! f(5) = 65: cada escolha somou saídas que a tabela já tinha.',
      },
      prever: {
        pergunta: 'Sabendo que f(x + y) = f(x) + f(y) e f(1) = 13, quanto vale f(5)?',
        opcoes: ['f(1) + 4', '5 vezes f(1)', 'Não dá para saber'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Se f(1) = 13, então f(5) = 65.',
        casos: [
          { t: 'f(x) = 13x', fala: '13x tem f(1) = 13 e f(5) = 65. Este caso só confirma.' },
          {
            t: 'f(x) = x² + 12',
            fala: 'x² + 12 tem f(1) = 13, mas f(5) = 37. E f(1 + 1) = 16, não 26. A afirmação cai!',
          },
          { t: 'f(x) = 2x + 1', fala: 'Em 2x + 1, f(1) = 3, não 13: nem testa a afirmação.' },
        ],
        casoCerto: 1,
        pergunta: 'Para a afirmação valer, o que f precisa cumprir?',
        condicoes: [
          {
            t: 'f(5) precisa ser maior que f(1).',
            porque: 'Em x² + 12, f(5) = 37 é maior que 13, e não é 65.',
          },
          { t: 'f(x + y) = f(x) + f(y) para todos os inteiros.', porque: '' },
          {
            t: 'f precisa dar só valores inteiros.',
            porque: 'x² + 12 só dá inteiros nos inteiros, e f(5) = 37.',
          },
        ],
        certa: 1,
      },
    },
    {
      prompt: 'Agora f(1) = 17. Escolha x e y até revelar f(4).',
      hints: ['Some saídas que a tabela já tem até chegar ao alvo.'],
      config: { f1: 17 },
      solution: {
        tabela: [0, 17, 34, 51, 68, 85].map((certo) => ({ certo })),
        explanation: 'Isso! f(4) = 68: duas escolhas bastam, f(2) = 17 + 17 e f(4) = 34 + 34.',
      },
      prever: {
        pergunta:
          'Você conhece só f(1) = 17. Cada passo soma duas saídas conhecidas, podendo repetir. Quantos passos, no mínimo, revelam f(4)?',
        opcoes: ['Uma', 'Duas', 'Três'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Se f(2) = 34, então f(1) = 17.',
        casos: [
          { t: 'f(x) = 2x + 3', fala: 'Em 2x + 3, f(2) = 7, não 34: nem testa a afirmação.' },
          { t: 'f(x) = 17x', fala: '17x tem f(2) = 34 e f(1) = 17. Este caso só confirma.' },
          { t: 'f(x) = x² + 30', fala: 'x² + 30 tem f(2) = 34, mas f(1) = 31. A afirmação cai!' },
        ],
        casoCerto: 2,
        pergunta: 'Para f(2) = 34 garantir f(1) = 17, o que f precisa cumprir?',
        condicoes: [
          { t: 'f(x + y) = f(x) + f(y) para todos os inteiros.', porque: '' },
          {
            t: 'f precisa ser crescente.',
            porque: 'x² + 30 cresce de f(1) para f(2), e f(1) = 31.',
          },
          {
            t: 'f(0) precisa ser 0.',
            porque: 'x² + 15x tem f(0) = 0 e f(2) = 34, mas f(1) = 16.',
          },
        ],
        certa: 0,
      },
    },
  ],

  // 25 · A reta fura o plano (`aula_vis_reta3d`). Antes: os planos x + y + z = 36 (t = 6) e 24
  // (t = 4), os do Realizador 65. Agora: 42 (registro 6 e 7; P = (7, 14, 21)) e 30 (t = 5; P = (5,
  // 10, 15)); o desenho tem os eixos até 42, e acima disso o triângulo do plano sairia da tela. As
  // fronteiras saem da conta da reta: a reta contida no plano e a direção (1, 1, 1), em que somar 6
  // ao plano soma 2 ao t.
  25: [
    {
      prompt:
        'P anda na reta t(1, 2, 3). Qual t põe P no plano x + y + z = 42? Substitua primeiro.',
      hints: ['Troque x, y e z da equação do plano pelas coordenadas de P: t, 2t e 3t.'],
      config: { total: 42 },
      solution: {
        registro: [
          {
            certo: 6,
            erros: [
              { valor: 3, fala: 'Só 3t olha o z. Junte os três: t + 2t + 3t.' },
              { valor: 2, fala: 'Só 2t olha o y. Junte os três: t + 2t + 3t.' },
            ],
            outro: 'Junte os termos: t, 2t e 3t são quantos t ao todo?',
          },
          {
            certo: 7,
            erros: [
              { valor: 42, fala: '42 é o lado direito. A reta dá 6t = 42: t é bem menor.' },
              { valor: 36, fala: '42 − 6 tira. 6t quer dizer 6 vezes t.' },
              { valor: 14, fala: '3t = 42 olha só o z. A soma toda é 6t.' },
              { valor: 21, fala: '2t = 42 olha só o y. A soma toda é 6t.' },
            ],
          },
        ],
        explanation: 'Isso! t = 7: P = (7, 14, 21) e 7 + 14 + 21 = 42.',
      },
      prever: {
        pergunta:
          'Na reta P = (t, 2t, 3t), qual é a faixa do valor de t que põe P no plano x + y + z = 42?',
        opcoes: ['Perto de 42', 'Perto de 21', 'Abaixo de 10'],
        certo: 2,
      },
      fronteira: {
        afirmacao: 'Uma reta e o plano x + y + z = 42 têm no máximo um ponto em comum.',
        casos: [
          {
            t: 't(0, 0, 0)',
            fala: 'Direção nula não faz reta: P não sai da origem. Nem testa a afirmação.',
          },
          { t: 't(1, 2, 3)', fala: 't(1, 2, 3) fura o plano só em t = 7. Este caso só confirma.' },
          {
            t: '(42, 0, 0) + t(1, −1, 0)',
            fala: 'Aqui x + y + z = 42 + t − t = 42 para todo t: a reta inteira está no plano. A afirmação cai!',
          },
        ],
        casoCerto: 2,
        pergunta: 'Quando a reta A + t(a, b, c) tem no máximo um ponto no plano?',
        condicoes: [
          {
            t: 'Quando a direção não é (0, 0, 0).',
            porque: '(1, −1, 0) não é nula, e a reta inteira fica no plano.',
          },
          {
            t: 'Quando o ponto A, de t = 0, já está no plano.',
            porque: '(42, 0, 0) está no plano em t = 0, e a reta inteira também.',
          },
          { t: 'Quando a + b + c não é 0.', porque: '' },
        ],
        certa: 2,
      },
    },
    {
      prompt: 'Agora o plano é x + y + z = 30. Qual t põe P nele?',
      hints: ['A reta é a mesma: confira quanto dá x + y + z em função de t.'],
      config: { total: 30 },
      solution: {
        registro: [
          {
            certo: 5,
            erros: [
              {
                valor: 30,
                fala: '30 é o lado direito. A reta dá t + 2t + 3t = 6t = 30: t é bem menor.',
              },
              { valor: 24, fala: '30 − 6 tira. 6t quer dizer 6 vezes t.' },
              { valor: 10, fala: '3t = 30 olha só o z. A soma toda é t + 2t + 3t.' },
              { valor: 15, fala: '2t = 30 olha só o y. A soma toda é t + 2t + 3t.' },
            ],
          },
        ],
        explanation: 'Com t = 5, P = (5, 10, 15) e 5 + 10 + 15 = 30: P está no plano.',
      },
      prever: {
        pergunta: 'Agora o plano é x + y + z = 30, abaixo do 42. O t fica:',
        opcoes: ['Menor que antes', 'Igual ao de antes', 'Maior que antes'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Somar 6 ao número do plano sempre soma 1 ao t.',
        casos: [
          {
            t: 'reta t(1, 2, 3), plano 36',
            fala: '6t = 36 dá t = 6, um a mais que 5. Este caso só confirma.',
          },
          {
            t: 'reta t(1, 1, 1), planos 30 e 36',
            fala: 'Aqui x + y + z = 3t: 30 dá t = 10 e 36 dá t = 12. A afirmação cai!',
          },
          {
            t: 'plano 2x + 2y + 2z = 60',
            fala: '2x + 2y + 2z = 60 é o mesmo plano x + y + z = 30: nem testa.',
          },
        ],
        casoCerto: 1,
        pergunta: 'Quando somar 6 ao número do plano soma 1 ao t?',
        condicoes: [
          { t: 'Quando as coordenadas da direção somam 6.', porque: '' },
          {
            t: 'Quando a reta passa pela origem.',
            porque: 't(1, 1, 1) passa pela origem, e o t foi de 10 para 12.',
          },
          {
            t: 'Quando o t dá inteiro.',
            porque: 'Em t(1, 1, 1), 10 e 12 são inteiros, e o t cresceu 2.',
          },
        ],
        certa: 0,
      },
    },
  ],

  // 26 · A pirâmide no prisma (`aula_inv_piramide`). Antes: base 10 × 9 = 90 e altura 2 (prisma 180,
  // pirâmide 60), o do Realizador 66; e base 8 × 6 = 48, altura 2 (32), o do Inventor 13 e o da aula
  // 18. Agora, com base de área par até 60: 9 × 6 = 54 e altura 2 (prisma 108, pirâmide 36); 4 × 9 =
  // 36 e altura 2 (prisma 72, pirâmide 24). As fronteiras: a mesma área de base sem a mesma altura, e
  // dobrar as três medidas (o volume fica oito vezes maior).
  26: [
    {
      prompt: 'Monte o prisma de base 54 e altura 2, uma camada por vez.',
      hints: ['Monte o prisma camada por camada. Depois despeje a pirâmide até encher.'],
      config: {
        largura: 9,
        profundidade: 6,
        altura: 2,
        lacunas: [
          { caixas: 3, max: 3 },
          { caixas: 2, max: 2 },
        ],
      },
      solution: {
        registro: [
          {
            certo: 108,
            erros: [
              {
                valor: 56,
                fala: '54 + 2 soma a base com a altura. A altura conta camadas: cada camada tem 54.',
              },
              { valor: 54, fala: '54 é uma camada só. O prisma tem 2 camadas.' },
            ],
            outro: 'Conte: são 2 camadas iguais à base.',
          },
          {
            certo: 36,
            erros: [
              {
                valor: 54,
                fala: '54 é a área da base, e também a metade do prisma. A pirâmide enche menos que a metade.',
              },
              { valor: 18, fala: '18 é um terço da base: a altura ficou de fora.' },
              { valor: 72, fala: '72 são duas pirâmides. Uma pirâmide enche uma parte só.' },
            ],
            outro: 'Três pirâmides encheram o prisma: reparta o prisma em 3 partes iguais.',
          },
        ],
        realce: [
          { lacuna: 0, marca: 'prisma' },
          { lacuna: 1, valor: 54, marca: 'base' },
          { lacuna: 1, valor: 18, marca: 'base' },
          { lacuna: 1, marca: 'prisma' },
        ],
        explanation: 'Isso! O prisma tem 108, e a pirâmide enche um terço: 36.',
      },
      prever: {
        pergunta: 'Base 54 e altura 2. O volume da pirâmide fica abaixo de 54?',
        opcoes: ['Fica abaixo', 'Dá 54', 'Passa de 54'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Pirâmides com a mesma área de base têm o mesmo volume.',
        casos: [
          {
            t: '9 × 6 e 6 × 9, altura 2 nas duas',
            fala: 'As duas bases têm 54 e a mesma altura: 36 nas duas. Este caso só confirma.',
          },
          {
            t: 'base 54, alturas 2 e 3',
            fala: 'Mesma base 54: altura 2 dá 36, altura 3 dá 54. A afirmação cai!',
          },
          {
            t: 'bases 54 e 48, altura 2',
            fala: 'As bases são diferentes, 54 e 48: nem testa a afirmação.',
          },
        ],
        casoCerto: 1,
        pergunta: 'Para a mesma base garantir o mesmo volume, o que mais precisa?',
        condicoes: [
          { t: 'A mesma altura nas duas pirâmides.', porque: '' },
          {
            t: 'A base com as mesmas medidas, não só a mesma área.',
            porque: '9 × 6 nas duas e alturas 2 e 3 ainda dão 36 e 54.',
          },
          {
            t: 'Altura de no máximo 3.',
            porque: 'As alturas 2 e 3 cabem nesse limite, e os volumes são 36 e 54.',
          },
        ],
        certa: 0,
      },
    },
    {
      prompt: 'Agora a base é 4 × 9 = 36, e a altura é 2. Monte o prisma.',
      hints: ['Primeiro o prisma inteiro. Depois veja que parte dele a pirâmide enche.'],
      config: { largura: 4, profundidade: 9, altura: 2, lacunas: [{ caixas: 2, max: 2 }] },
      solution: {
        registro: [
          {
            certo: 24,
            erros: [
              { valor: 72, fala: '72 é o prisma inteiro. A pirâmide enche só uma parte dele.' },
              { valor: 36, fala: '36 é a área da base.' },
              { valor: 12, fala: '12 é um terço da base: a altura ficou de fora.' },
              { valor: 48, fala: '48 são duas pirâmides: dois terços do prisma.' },
            ],
            outro: 'O prisma tem 2 camadas iguais à base. A pirâmide enche um terço dele.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 72, marca: 'prisma' },
          { lacuna: 0, valor: 36, marca: 'base' },
          { lacuna: 0, valor: 12, marca: 'base' },
          { lacuna: 0, valor: 48, marca: 'prisma' },
          { lacuna: 0, marca: 'prisma' },
        ],
        explanation: 'A pirâmide tem 24: um terço do prisma de 72.',
      },
      prever: {
        pergunta:
          'A base foi de 54 para 36, com a mesma altura. O volume novo é que parte do de antes?',
        opcoes: ['A metade', 'Dois terços', 'Um terço'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Dobrar medidas da pirâmide dobra o volume.',
        casos: [
          {
            t: 'a altura 2 vira 4',
            fala: 'Só a altura dobra: 24 vira 48, o dobro. Este caso só confirma.',
          },
          {
            t: 'a base vira 8 × 18, e a altura, 4',
            fala: 'Largura, profundidade e altura dobram: 24 vira 192, oito vezes. A afirmação cai!',
          },
          {
            t: 'a altura 2 vira 1',
            fala: 'Aqui a altura cai pela metade, nada dobra: nem testa a afirmação.',
          },
        ],
        casoCerto: 1,
        pergunta: 'Quando dobrar medidas dobra mesmo o volume?',
        condicoes: [
          { t: 'Quando só uma das três medidas dobra.', porque: '' },
          {
            t: 'Quando a altura também dobra.',
            porque: 'Em 8 × 18 a altura também dobrou, e o volume ficou oito vezes maior.',
          },
          {
            t: 'Quando a base continua retangular.',
            porque: '8 × 18 é retangular, e o volume ficou oito vezes maior.',
          },
        ],
        certa: 0,
      },
    },
  ],

  // 27 · O código dos símbolos (`aula_con_codigo`). Antes: duas peças e 6 somam 16 (10, 5 e 16) e
  // estrela + estrela = 16, estrela + lua = 13 (8, 5 e 18), os do Construtor 17. Agora: duas peças e
  // 8 equilibram 14 (2p + 8 = 14: 6, 3 e 14; cada peça vale menos que os cubinhos soltos); estrela +
  // estrela = 34 e estrela + lua = 26 (estrela 17, lua 9, pista 3 = 9 + 9 + 17 = 35). As fronteiras:
  // elevar os dois lados ao quadrado (o domínio decide) e duas pistas proporcionais.
  27: [
    {
      prompt: 'Tire os 8 cubinhos soltos dos dois lados, um de cada vez.',
      hints: ['Um cubinho de cada lado por vez: assim a balança continua reta.'],
      config: {
        soltas: 8,
        total: 14,
        lacunas: [1, 1, 2],
        plano: ['Tirar o 8', 'Repartir', 'Conferir'],
      },
      solution: {
        registro: [
          {
            certo: 6,
            erros: [
              {
                valor: 22,
                fala: '22 é 14 mais 8. Tirar é menos: conte o que ficou do lado do 14.',
              },
              { valor: 14, fala: 'Os 8 já saíram. Conte os cubinhos que ficaram do lado do 14.' },
              { valor: 8, fala: 'Os 8 já saíram. Conte os cubinhos que ficaram do lado do 14.' },
            ],
            outro: 'Confira: conte os cubinhos que ficaram do lado do 14.',
          },
          {
            certo: 3,
            erros: [
              { valor: 6, fala: '6 é para as duas peças. Reparta o 6 nas duas.' },
              { valor: 12, fala: '12 é 6 vezes 2. Repartir é dividir: 6 em 2 partes iguais.' },
              {
                valor: 7,
                fala: '14 ÷ 2 reparte também os 8 cubinhos soltos. Reparta só o que ficou com as peças.',
              },
              { valor: 4, fala: 'Duas peças de 4 dão 8, não 6.' },
              { valor: 2, fala: 'Duas peças de 2 dão 4, não 6.' },
            ],
            outro: 'Confira: duas peças iguais que juntas dão 6.',
          },
          {
            certo: 14,
            erros: [
              { valor: 6, fala: '6 são só as duas peças. Some também o 8.' },
              { valor: 11, fala: 'São duas peças iguais, e mais 8.' },
            ],
            outro: 'Confira: as duas peças e mais os 8 cubinhos.',
          },
        ],
        explanation: 'Isso! Cada peça vale 3: 3 + 3 + 8 = 14.',
      },
      prever: {
        pergunta: 'Duas peças e mais 8 somam 14. Cada peça vale mais ou menos que a metade de 14?',
        opcoes: ['Mais que a metade', 'Menos que a metade'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Elevar os dois lados ao quadrado não muda as soluções.',
        casos: [
          {
            t: '2p + 8 = 14: tirar 8',
            fala: 'Aqui se tira 8, não se eleva ao quadrado: nem testa a afirmação.',
          },
          {
            t: 'p = 3 vira p² = 9, com p contando cubinhos',
            fala: 'Cubinhos não são negativos: p² = 9 só aceita p = 3. Este caso só confirma.',
          },
          {
            t: 'p = 3 vira p² = 9, com p inteiro',
            fala: 'Nos inteiros, p² = 9 aceita p = 3 e p = −3: apareceu uma solução nova. A afirmação cai!',
          },
        ],
        casoCerto: 2,
        pergunta: 'Quando elevar ao quadrado não muda as soluções?',
        condicoes: [
          { t: 'Quando os dois lados não podem ser negativos.', porque: '' },
          {
            t: 'Quando a equação tem uma incógnita só.',
            porque: 'p = 3 tem uma incógnita só, e p² = 9 ganhou o −3.',
          },
          {
            t: 'Quando o lado direito é positivo.',
            porque: 'Em p = 3 o lado direito é positivo, e mesmo assim aparece o −3.',
          },
        ],
        certa: 0,
      },
    },
    {
      hints: ['Na pista 1 só há estrelas: comece por ela.'],
      config: { pistas: [34, 26] },
      solution: {
        registro: [
          { certo: 17 },
          { certo: 9 },
          {
            certo: 35,
            erros: [
              { valor: 26, fala: 'São três símbolos: duas luas e uma estrela.' },
              { valor: 43, fala: 'A pista 3 tem duas luas e uma estrela, não duas estrelas.' },
            ],
            outro: 'Use os mesmos valores das outras pistas.',
          },
        ],
        explanation: 'Estrela 17 e lua 9 em todas as pistas. A pista 3 dá 35.',
      },
      prever: {
        pergunta:
          'Estrela + estrela = 34 e estrela + lua = 26. A pista 3, lua + lua + estrela, passa de 34?',
        opcoes: ['Passa', 'Não passa'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Duas pistas sempre bastam para achar a estrela e a lua.',
        casos: [
          {
            t: 'estrela + estrela = 34 e estrela + lua = 26',
            fala: 'Dá estrela 17 e lua 9, um par só. Este caso só confirma.',
          },
          { t: 'só estrela + lua = 26', fala: 'É uma pista só, não duas: nem testa a afirmação.' },
          {
            t: 'estrela + lua = 26 e 2 estrelas + 2 luas = 52',
            fala: 'A segunda pista é a primeira dobrada: 13 e 13, 17 e 9, 20 e 6… todos servem. A afirmação cai!',
          },
        ],
        casoCerto: 2,
        pergunta: 'Quando duas pistas bastam para achar os dois símbolos?',
        condicoes: [
          { t: 'Quando a parte dos símbolos de uma pista não é múltipla da outra.', porque: '' },
          {
            t: 'Quando as duas pistas têm a lua.',
            porque: 'As duas pistas têm a lua, e 13 e 13 servem tanto quanto 17 e 9.',
          },
          {
            t: 'Quando os totais das pistas são diferentes.',
            porque: '26 e 52 são diferentes, e mesmo assim muitos pares servem.',
          },
        ],
        certa: 0,
      },
    },
  ],

  // 28 · A medida do meio (`aula_con_mediana`). Antes: 13, 6 e 8 (mediana 8) e a fila 6, 8, 13 com o
  // 13 virando 31 (mediana 8, média 15), os do Inventor 20. Agora: 15, 4 e 11 (em ordem 4, 11, 15;
  // mediana 11 e média 10, abaixo dela); a fila 2, 12, 13 (mediana 12, média 9) com o 13 virando 34:
  // a mediana fica 12 e a média vai a 16, passando da mediana.
  28: [
    {
      prompt: 'Ponha as barras em ordem: a menor à esquerda.',
      config: { medidas: [15, 4, 11] },
      solution: {
        registro: [
          { certo: 11, outro: 'Olhe as barras em ordem: qual fica entre o 4 e o 15?' },
          {
            certo: 11,
            erros: [
              {
                valor: 10,
                fala: '10 é a média, a conta dividida. A mediana é a do meio, em ordem.',
              },
              { valor: 4, fala: 'Essa é uma ponta. A mediana fica no meio.' },
              { valor: 15, fala: 'Essa é uma ponta. A mediana fica no meio.' },
            ],
            outro: 'A mediana é uma das medidas: a do meio, com a fila em ordem.',
          },
        ],
        falas: [
          'Ponha as barras em ordem: a menor à esquerda.',
          'Em ordem! Complete o registro: 4, quanto, 15?',
          'A fila em ordem está completa. E qual é a mediana?',
        ],
        explanation: 'Isso! Em ordem, 4, 11, 15. A mediana é 11, e a média, 10, fica abaixo dela.',
      },
      prever: {
        pergunta: 'Com 15, 4 e 11, a média fica acima ou abaixo da mediana?',
        opcoes: ['Acima', 'Abaixo'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'A média de três medidas fica sempre abaixo da mediana.',
        casos: [
          {
            t: '4, 11 e 15',
            fala: 'Média 10, mediana 11: abaixo. É o caso do jogo: só confirma.',
          },
          {
            t: '2, 3 e 13',
            fala: 'Média 6, mediana 3: a média passou da mediana. A afirmação cai!',
          },
          { t: 'só 11 e 15', fala: 'São duas medidas, não três: nem testa a afirmação.' },
        ],
        casoCerto: 1,
        pergunta: 'Quando a média de três medidas fica abaixo da mediana?',
        condicoes: [
          {
            t: 'Quando a mediana passa de 10.',
            porque: 'Em 11, 12 e 40 a mediana passa de 10, e a média é 21.',
          },
          { t: 'Quando a menor fica mais longe da mediana que a maior.', porque: '' },
          {
            t: 'Quando as três medidas são diferentes.',
            porque: '2, 3 e 13 são diferentes, e a média 6 passou da mediana 3.',
          },
        ],
        certa: 1,
      },
    },
    {
      prompt: 'A fila já está em ordem. Toque em “O 13 virou 34” e veja a barra mudar.',
      hints: ['Olhe a barra do meio. Para a média, some as três de agora e reparta em 3.'],
      config: { medidas: [2, 12, 13], muda: { barra: 2, para: 34 } },
      solution: {
        registro: [
          {
            certo: 12,
            erros: [
              { valor: 34, fala: '34 é a ponta. A mediana fica no meio.' },
              {
                valor: 16,
                fala: 'A mediana não é uma conta: é a barra do meio, com a fila em ordem.',
              },
              { valor: 13, fala: 'O 13 virou 34. Olhe a barra do meio.' },
            ],
            outro: 'A mediana é uma das medidas: a do meio, com a fila em ordem.',
          },
          {
            certo: 16,
            erros: [
              { valor: 48, fala: '48 é a soma. Reparta em 3.' },
              { valor: 9, fala: '9 era a média de antes. Agora a ponta é 34, não 13.' },
              { valor: 12, fala: '12 é a mediana. A média é a soma repartida em 3.' },
            ],
            outro: 'Confira: some as três medidas de agora e divida por 3.',
          },
        ],
        falas: [
          'A fila já está em ordem. Toque em “O 13 virou 34” e veja a barra mudar.',
          'O 13 virou 34! A fila continua em ordem. Qual é a mediana agora?',
          'A mediana ficou 12. E a média das três medidas de agora?',
        ],
        explanation: 'A mediana ficou 12. A média foi de 9 para 16 e passou da mediana.',
      },
      prever: {
        pergunta:
          'O maior dos três valores é 13. Os outros dois somam 14. Se o maior subir para 34, a média...',
        opcoes: ['Passa da mediana', 'Continua abaixo'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Mudar só a maior medida nunca muda a mediana.',
        casos: [
          { t: 'o 13 vira 34', fala: 'Em ordem, 2, 12, 34: a mediana fica 12. Só confirma.' },
          {
            t: 'o 13 vira 10',
            fala: 'Em ordem, 2, 10, 12: a mediana cai para 10. A afirmação cai!',
          },
          { t: 'o 2 vira 1', fala: 'O 2 não é a maior medida: nem testa a afirmação.' },
        ],
        casoCerto: 1,
        pergunta: 'Quando mudar a maior medida deixa a mediana igual?',
        condicoes: [
          { t: 'Quando o valor novo não fica abaixo da mediana.', porque: '' },
          {
            t: 'Quando o valor novo é menor que o antigo.',
            porque: 'O 13 virou 10, menor que antes, e a mediana caiu para 10.',
          },
          {
            t: 'Quando a média muda pouco.',
            porque: 'Com o 13 virando 10, a média só vai de 9 para 8, e a mediana cai para 10.',
          },
        ],
        certa: 0,
      },
    },
  ],

  // 29 · Soma e diferença (`aula_inv_barras`). Antes: soma 11 e diferença 1 (10, 5 e 6) e soma 14 e
  // diferença 4 (9), os do Inventor 21. Agora: soma 33 e diferença 15 (18, 9 e o maior 24; o menor
  // fica abaixo da diferença); soma 40 e diferença 18 (o maior 29 = 20 + 9: metade da soma mais
  // metade da diferença). As fronteiras: soma e diferença positivas com um número negativo
  // (soma 10, diferença 14: 12 e −2) e o engano "metade da soma mais a diferença".
  29: [
    {
      prompt:
        'Juntos são 33; o maior tem o pedaço 15 a mais. Tire o pedaço: arraste, toque nele ou no botão.',
      hints: ['Sem o pedaço da diferença, as duas barras ficam iguais. Comece por aí.'],
      config: { soma: 33, diferenca: 15 },
      solution: {
        maior: 24,
        registro: [
          {
            certo: 18,
            erros: [{ valor: 48, fala: 'Tire o pedaço: 33 menos 15, não mais.' }],
            outro: 'Tire a diferença da soma: 33 menos o pedaço.',
          },
          { certo: 9, outro: 'Reparta em 2 barras iguais.' },
          {
            certo: 24,
            erros: [
              { valor: 9, fala: '9 é o menor. O maior tem o pedaço 15 a mais.' },
              { valor: 6, fala: 'O pedaço volta para o maior: some, não tire.' },
              { valor: 15, fala: '15 é só o pedaço. Some o menor e o pedaço.' },
              { valor: 33, fala: '33 é a soma dos dois.' },
            ],
            outro: 'Some o menor e o pedaço.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 48, marca: 'pedaco' },
          { lacuna: 0, marca: 'chave' },
          { lacuna: 1, marca: 'iguais' },
          { lacuna: 2, valor: 9, marca: 'pedaco' },
          { lacuna: 2, valor: 6, marca: 'pedaco' },
          { lacuna: 2, valor: 15, marca: 'iguais' },
        ],
        explanation: 'Isso! O maior é 24: 24 + 9 = 33 e 24 − 9 = 15.',
      },
      prever: {
        pergunta: 'Soma 33 e diferença 15. O menor dos dois é maior ou menor que a diferença?',
        opcoes: ['Maior que 15', 'Menor que 15'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Com soma e diferença positivas, os dois números são positivos.',
        casos: [
          {
            t: 'soma 33, diferença 15',
            fala: '33 − 15 = 18, e 18 ÷ 2 = 9: os números são 24 e 9. Este caso só confirma.',
          },
          {
            t: 'soma 10, diferença 14',
            fala: '10 − 14 = −4, e −4 ÷ 2 = −2: os números são 12 e −2. A afirmação cai!',
          },
          { t: 'soma −10, diferença 4', fala: 'A soma −10 não é positiva: nem testa a afirmação.' },
        ],
        casoCerto: 1,
        pergunta: 'Quando os dois números saem positivos?',
        condicoes: [
          { t: 'Quando a soma é par.', porque: '10 é par, e saem 12 e −2.' },
          { t: 'Quando a diferença é menor que a soma.', porque: '' },
          { t: 'Quando a diferença é menor que 15.', porque: '14 é menor que 15, e saem 12 e −2.' },
        ],
        certa: 1,
      },
    },
    {
      prompt: 'Agora somam 40 e a diferença é 18. Tire o pedaço e descubra o maior.',
      hints: ['Sem o pedaço, reparta o que sobra; depois o pedaço volta ao maior.'],
      config: { soma: 40, diferenca: 18 },
      solution: {
        maior: 29,
        registro: [
          {
            certo: 29,
            erros: [
              {
                valor: 20,
                fala: 'Metade da soma não confere a diferença: o maior tem 18 a mais que o menor.',
              },
              { valor: 22, fala: '22 são as duas barras iguais juntas.' },
              { valor: 11, fala: '11 é o menor.' },
              { valor: 18, fala: '18 é a diferença, o pedaço.' },
              { valor: 58, fala: 'Somou o pedaço à soma. Tire o pedaço antes de repartir.' },
              {
                valor: 38,
                fala: 'Metade da soma mais o pedaço inteiro passa da conta: o pedaço também foi repartido.',
              },
            ],
            outro: 'Reparta as barras iguais e junte o pedaço ao maior.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 20, marca: 'pedaco' },
          { lacuna: 0, valor: 22, marca: 'iguais' },
          { lacuna: 0, valor: 11, marca: 'pedaco' },
          { lacuna: 0, valor: 18, marca: 'pedaco' },
          { lacuna: 0, valor: 58, marca: 'pedaco' },
          { lacuna: 0, valor: 38, marca: 'pedaco' },
          { lacuna: 0, marca: 'iguais' },
        ],
        explanation: 'O maior é 29: 29 + 11 = 40 e 29 − 11 = 18.',
      },
      prever: {
        pergunta: 'Soma 40 e diferença 18. O maior fica mais perto de 20 ou de 40?',
        opcoes: ['De 20', 'De 40'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'O maior é a metade da soma mais a diferença.',
        casos: [
          {
            t: 'soma 8, diferença 0',
            fala: '4 + 0 = 4, e os dois são 4. Este caso só confirma.',
          },
          {
            t: 'soma 40, diferença 18',
            fala: '20 + 18 = 38, mas o maior é 29: 29 + 11 = 40. A afirmação cai!',
          },
          {
            t: 'soma 40, sem a diferença',
            fala: 'Sem a diferença não há o que somar: nem testa a afirmação.',
          },
        ],
        casoCerto: 1,
        pergunta: 'Quando metade da soma mais a diferença dá o maior?',
        condicoes: [
          { t: 'Quando a diferença é 0.', porque: '' },
          { t: 'Quando a soma é par.', porque: '40 é par, e 20 + 18 = 38 passa do maior 29.' },
          {
            t: 'Quando a diferença é menor que a metade da soma.',
            porque: '18 é menor que 20, e 20 + 18 = 38 não é o maior.',
          },
        ],
        certa: 0,
      },
    },
  ],
}
