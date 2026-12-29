import type { CasosDoVisionario } from './visionario-casos'

/**
 * O caso próprio do Visionário nas aulas 1 a 5 (revisão de 22/12/2026; ver `visionario-casos.ts`).
 * Cada aula traz `[momento 1, momento 2]`; `null` deixa o momento do protótipo como está.
 *
 * Os protótipos (`wr1-aulas.ts`) repetiam os números do Construtor (aulas 1, 3, 4 e 14) e do
 * Inventor (aula 7). Aqui cada momento ganha um caso que nenhuma outra faixa usa (a config sem o que
 * é só da faixa), com tudo o que depende dos números recalculado pela mecânica (`k1.ts`, `k3.ts`,
 * `n1.ts`): a fala do começo, as dicas, a config, a solução, a previsão e a fronteira. As dicas e os
 * retornos de resposta errada apontam o que conferir, sem dizer a resposta; as falas da fronteira
 * (que só aparecem depois do acerto) podem dizer.
 */

const LEIA = 'Leia na ordem das casas: centena, dezena, unidade.'
const METROS = 'Cada 100 cm é 1 m. Divida os centímetros por 100.'
const SEGMENTO_4 = {
  certo: 4,
  erros: [
    { valor: 3, fala: 'O segmento passa do 3. Olhe na régua onde ele termina.' },
    { valor: 5, fala: 'O segmento termina antes do 5. Olhe na régua.' },
  ],
} as const

export const CASOS_WV1: CasosDoVisionario = {
  // ── Aula 1 · Contar, comparar e transformar quantidades (`aula_con_casas`)
  // Antes: 0, 3 e 4 (430) e 0, 4 e 5 (540), os do Construtor 1 (e do Realizador 1).
  // Agora: momento 1 com 0, 6 e 8 → 860 (registro 8 × 100 + 6 × 10 + 0); momento 2 com 0, 6 e 9 →
  // 960: só o cartão da centena mudou de 8 para 9, e o número sobe 100 (a de 100a + 10b + c).
  // `semAntecipar` no momento 2: o retorno do número com a centena certa não diz o cartão da dezena.
  1: [
    {
      prompt: 'Forme o maior número com os três cartões. Comece pela centena.',
      hints: [
        'A casa da esquerda vale dez vezes a do meio: comece pela centena, com o maior cartão.',
        'Toque num cartão e depois na casa.',
      ],
      config: { cartas: [6, 0, 8] },
      solution: {
        numero: 860,
        registro: [
          {
            certo: 860,
            erros: [
              {
                valor: 14,
                fala: 'Isso soma os algarismos. Cada um vale pela casa em que está: o da centena vale cem vezes ele.',
              },
              { valor: 806, fala: LEIA },
              { valor: 680, fala: LEIA },
              { valor: 608, fala: LEIA },
              { valor: 86, fala: LEIA },
              { valor: 68, fala: LEIA },
            ],
            outro: 'Leia o número que você montou, casa por casa, da esquerda para a direita.',
          },
        ],
        explanation: 'Isso! 8 × 100 + 6 × 10 + 0 = 860, o maior número com 0, 6 e 8.',
      },
      prever: {
        pergunta: 'Com 0, 6 e 8, o maior número passa de 850?',
        opcoes: ['Passa de 850', 'Não passa'],
        certo: 0,
      },
      fronteira: {
        afirmacao:
          'Para o menor número de três algarismos, basta pôr os cartões em ordem crescente.',
        casos: [
          {
            t: '3, 5 e 9',
            fala: '3, 5 e 9 em ordem crescente dá 359, o menor. Este caso só confirma.',
          },
          {
            t: 'Só dois cartões: 4 e 7',
            fala: 'Com dois cartões não se forma número de três algarismos: nem testa a afirmação.',
          },
          {
            t: '0, 6 e 8',
            fala: 'Em ordem crescente dá 068, que não tem três algarismos. O menor é 608. A afirmação cai!',
          },
        ],
        casoCerto: 2,
        pergunta: 'Para a afirmação valer, o que precisa estar nos dados?',
        condicoes: [
          {
            t: 'Os três cartões são pares.',
            porque: '0, 6 e 8 são pares, e a ordem crescente dá 068.',
          },
          { t: 'Nenhum cartão é zero.', porque: '' },
          {
            t: 'O maior cartão passa de 5.',
            porque: 'Em 0, 6 e 8 o maior passa de 5, e 068 nem tem três algarismos.',
          },
        ],
        certa: 1,
      },
    },
    {
      prompt: 'Agora sem registro: forme o maior número com estes cartões.',
      hints: [
        'Mudou um cartão só. Veja em que casa ele fica e quanto essa casa vale.',
        'Toque num cartão e depois na casa.',
      ],
      config: { cartas: [0, 9, 6], semAntecipar: true },
      solution: {
        numero: 960,
        explanation:
          '960 é o maior. O 8 da centena virou 9, e o número subiu 100: a centena vale 100.',
      },
      prever: {
        pergunta: 'Agora o 8 vira 9. Quanto o maior número aumenta?',
        opcoes: ['Aumenta 1', 'Aumenta 10', 'Aumenta 100'],
        certo: 2,
      },
      fronteira: {
        afirmacao: 'Aumentar um cartão em 1 sempre aumenta o maior número em 100.',
        casos: [
          {
            t: 'O 8 vira 9: de 0, 6 e 8 para 0, 6 e 9',
            fala: '860 vira 960: aumenta 100. Este caso só confirma.',
          },
          {
            t: 'O 6 vira 7: de 0, 6 e 8 para 0, 7 e 8',
            fala: '860 vira 870: aumenta só 10, porque o 7 fica na dezena. A afirmação cai!',
          },
          {
            t: 'Só a ordem muda: 8, 6 e 0',
            fala: 'Nenhum cartão aumentou: o maior segue 860. Nem testa a afirmação.',
          },
        ],
        casoCerto: 1,
        pergunta: 'Quando aumentar um cartão em 1 aumenta o maior número em 100?',
        condicoes: [
          { t: 'Quando o cartão que aumenta é o maior de todos.', porque: '' },
          { t: 'Quando o número tem um zero.', porque: '860 tem zero, e o 6 virar 7 dá só 870.' },
          {
            t: 'Quando o cartão que aumenta é par.',
            porque: 'O 6 é par, mas fica na dezena: virar 7 soma só 10.',
          },
        ],
        certa: 0,
      },
    },
  ],

  // ── Aula 2 · Frações com um inteiro de referência (`aula_con_fracoes`)
  // Antes: barras de 12 (sobram 4) e de 24 (sobram 8), as do Construtor 4 (e do Realizador 15).
  // Agora: momento 1 com 36 peças, sem as tesouras e com o registro inteiro (metade 18, um terço do
  // resto 6, sobram 12: um terço da barra, 2/3 · 1/2 = 1/3); momento 2 com 18 peças, a metade de 36,
  // só o "sobram" (6, a metade de antes: tudo é fração do que restou, então tudo cai pela metade).
  // A barra aceita só 6 a 36 peças, múltiplos de 6 (o teste do Arquiteto recusa 42), e todas já são
  // usadas por alguma faixa: o caso é próprio pela combinação (36 com o registro inteiro em 2
  // algarismos, 18 sem as tesouras e só com o "sobram"), que nenhuma faixa usa.
  2: [
    {
      prompt: 'Use a metade: corte a barra em 2 partes iguais.',
      hints: [
        'Cada passo tem o seu inteiro: a barra no primeiro, o que restou no segundo.',
        'Use os botões ÷ 2 e ÷ 3 e toque na parte que vai usar.',
      ],
      config: { pecas: 36, tesouras: false, lacunas: [2, 2, 2] },
      solution: {
        sobram: 12,
        registro: [
          { certo: 18, outro: 'Conte as peças de uma metade.' },
          {
            certo: 6,
            erros: [
              {
                valor: 12,
                fala: 'Esse é o terço da barra toda. O inteiro agora é o que restou da metade.',
              },
            ],
            outro: 'Conte as peças da parte que você usou agora.',
          },
          {
            certo: 12,
            erros: [
              { valor: 6, fala: 'Esse é o terço que você usou. Conte as peças que ficaram.' },
              { valor: 18, fala: 'Falta tirar o terço que você usou.' },
              {
                valor: 30,
                fala: 'A metade usada também saiu da barra. Conte só as peças que não estão cinza.',
              },
              {
                valor: 24,
                fala: 'O terço é do que restou da metade, e a metade usada também saiu da barra.',
              },
            ],
            outro: 'Conte as peças que não estão cinza.',
          },
        ],
        realce: [
          { lacuna: 0, marca: 'usada' },
          { lacuna: 1, valor: 12, marca: 'resto' },
          { lacuna: 1, marca: 'terco' },
          { lacuna: 2, valor: 6, marca: 'terco' },
          { lacuna: 2, valor: 18, marca: 'terco' },
          { lacuna: 2, valor: 30, marca: 'usada' },
          { lacuna: 2, valor: 24, marca: 'resto' },
          { lacuna: 2, marca: 'sobra' },
        ],
        explanation:
          'Isso! Metade de 36 é 18. Um terço de 18 é 6. Sobram 12: um terço da barra, porque 2/3 de 1/2 é 1/3.',
      },
      prever: {
        pergunta:
          'Da barra inteira, use metade e depois um terço do que restou. Que fração do inteiro sobra?',
        opcoes: ['Um sexto', 'Um terço', 'Metade'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Tirando 1/2 e depois 1/3, sempre sobra 1/3 das peças.',
        casos: [
          {
            t: '36: 1/2, depois 1/3 da barra toda',
            fala: '1/2 de 36 é 18 e 1/3 de 36 é 12: sobram 6, um sexto da barra. A afirmação cai!',
          },
          {
            t: '36: só a metade',
            fala: 'Sem o segundo passo não há terço nenhum: nem testa a afirmação.',
          },
          {
            t: '36: 1/3, depois 1/2 do resto',
            fala: 'Tira 12, restam 24; a metade é 12 e sobram 12, um terço. Este caso só confirma.',
          },
        ],
        casoCerto: 0,
        pergunta: 'Para a afirmação valer, o que precisa ser dito?',
        condicoes: [
          {
            t: 'Que o total é múltiplo de 6.',
            porque: '36 é múltiplo de 6, e tirar 1/3 da barra toda deixa só 6 peças.',
          },
          {
            t: 'Que a metade sai primeiro.',
            porque: 'No caso que cai, a metade sai primeiro e mesmo assim sobram só 6.',
          },
          { t: 'Que cada fração é do que restou antes dela.', porque: '' },
        ],
        certa: 2,
      },
    },
    {
      prompt: 'Agora são 18 peças. Comece usando a metade.',
      hints: ['Primeiro a metade. Depois um terço do que restou, não das 18.'],
      config: { pecas: 18, tesouras: false, lacunas: [2] },
      solution: {
        sobram: 6,
        registro: [
          {
            certo: 6,
            erros: [
              {
                valor: 3,
                fala: 'O terço é do resto, as peças que sobraram da metade, e não das 18.',
              },
              { valor: 9, fala: 'Essa é a metade. Falta usar um terço do resto.' },
              {
                valor: 12,
                fala: 'A metade usada também saiu da barra. Conte só as peças que não estão cinza.',
              },
              {
                valor: 15,
                fala: 'Falta tirar a metade usada. Conte só as peças que não estão cinza.',
              },
            ],
            outro: 'Conte as peças que não estão cinza.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 3, marca: 'resto' },
          { lacuna: 0, valor: 9, marca: 'terco' },
          { lacuna: 0, valor: 12, marca: 'usada' },
          { lacuna: 0, valor: 15, marca: 'usada' },
          { lacuna: 0, marca: 'sobra' },
        ],
        explanation:
          'Sobram 6, a metade das 12 de antes: metade de 18 é 9, um terço de 9 é 3, e 9 − 3 = 6.',
      },
      prever: {
        pergunta: 'Agora são 18 peças, a metade de 36. Sobra a metade de antes?',
        opcoes: ['Sim, a metade', 'Não'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Se o total cai pela metade, o que sobra também cai pela metade.',
        casos: [
          {
            t: '36 → 18: 1/2 e 1/3 do resto',
            fala: 'Sobravam 12 e agora sobram 6: a metade. Este caso só confirma.',
          },
          {
            t: '36 → 18: a metade e mais 3 peças',
            fala: '36 − 18 − 3 = 15, mas 18 − 9 − 3 = 6, que não é a metade de 15. A afirmação cai!',
          },
          {
            t: 'As mesmas 36 peças de novo',
            fala: 'O total não caiu pela metade: nem testa a afirmação.',
          },
        ],
        casoCerto: 1,
        pergunta: 'Quando o que sobra acompanha o total?',
        condicoes: [
          { t: 'Quando todo passo tira uma fração do que restou.', porque: '' },
          {
            t: 'Quando o total é par.',
            porque: '36 e 18 são pares, e com 3 peças fixas sobram 15 e depois 6, não a metade.',
          },
          {
            t: 'Quando a metade sai primeiro.',
            porque:
              'No caso que cai, a metade sai primeiro: são as 3 peças fixas que quebram a conta.',
          },
        ],
        certa: 0,
      },
    },
  ],

  // ── Aula 3 · Do desenho à generalização (`aula_con_ciclo`)
  // Antes: posição 23 (círculo) e 30 (quadrado) com estrela, círculo, quadrado: o Construtor 3 (e o
  // Realizador 2). Agora: o bloco círculo, estrela, quadrado e a posição 47 = 3 × 15 + 2 → a estrela
  // (registro: sobra 2); momento 2 com o bloco estrela, quadrado, círculo, marcado, e a posição
  // 51 = 3 × 17 + 0 → o círculo, o último deste bloco (o resto zero não é o primeiro).
  3: [
    {
      prompt: 'Qual símbolo fica na posição 47? Primeiro toque no bloco que se repete.',
      hints: [
        'Escreva a posição como blocos inteiros mais uma sobra: só a sobra decide o símbolo.',
      ],
      config: { bloco: ['circulo', 'estrela', 'quadrado'], posicao: 47 },
      solution: {
        figura: 'estrela',
        registro: [
          {
            certo: 2,
            erros: [
              { valor: 3, fala: 'Com 3 fecha outro bloco: chegaria ao 48, depois do 47.' },
              {
                valor: 1,
                fala: 'Com sobra 1, a posição seria a 46. Confira até onde chegam os blocos.',
              },
            ],
            outro:
              'Os blocos inteiros não passam da posição perguntada. Conte o que fica depois deles.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 3, marca: 'outro' },
          { lacuna: 0, marca: 'sobra' },
        ],
        porques: [
          {
            figura: 'circulo',
            text: 'O círculo abre o bloco: seria sobra 1. Confira a sobra do registro.',
            marca: 'sobra',
          },
          {
            figura: 'quadrado',
            text: 'O quadrado fecha o bloco: seria sobra zero. Confira a sobra do registro.',
            marca: 'sobra',
          },
        ],
        explanation: 'Isso! 47 = 3 × 15 + 2. Sobra 2: o 2º do bloco é a estrela.',
      },
      prever: {
        pergunta:
          'O padrão repete três símbolos, sempre na mesma ordem. A posição 47 cai no começo, no meio ou no fim de um bloco?',
        opcoes: ['Começo', 'Meio', 'Fim'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Duas posições ímpares sempre têm o mesmo símbolo.',
        casos: [
          { t: '47 e 53', fala: '53 = 3 × 17 + 2: estrela, como o 47. Este caso só confirma.' },
          { t: '47 e 50', fala: '50 é par: nem testa uma afirmação sobre posições ímpares.' },
          { t: '47 e 49', fala: '49 = 3 × 16 + 1: círculo. O 47 é estrela. A afirmação cai!' },
        ],
        casoCerto: 2,
        pergunta: 'Quando duas posições têm, de fato, o mesmo símbolo?',
        condicoes: [
          {
            t: 'Quando as duas passam de 40.',
            porque: '47 e 49 passam de 40 e têm símbolos diferentes.',
          },
          {
            t: 'Quando as duas estão na mesma dezena.',
            porque: '47 e 49 estão na mesma dezena: estrela e círculo.',
          },
          { t: 'Quando a diferença entre elas é múltiplo de 3.', porque: '' },
        ],
        certa: 2,
      },
    },
    {
      prompt: 'Agora a posição 51. O bloco já está marcado: pule blocos até lá.',
      hints: [
        'Pule blocos até o 51 e veja se sobra alguma posição. Em que símbolo termina cada bloco?',
      ],
      config: { bloco: ['estrela', 'quadrado', 'circulo'], posicao: 51 },
      solution: {
        figura: 'circulo',
        porques: [
          {
            figura: 'estrela',
            text: 'A estrela abre o bloco: seria sobra 1. Veja se sobra alguma posição depois dos blocos inteiros.',
            marca: 'ultimo',
          },
          {
            figura: 'quadrado',
            text: 'O quadrado fica no meio do bloco. Veja onde termina o último bloco inteiro.',
            marca: 'meio',
          },
        ],
        explanation:
          'Círculo! 51 = 3 × 17 + 0: o 51 fecha o 17º bloco, e este bloco termina no círculo.',
      },
      prever: {
        pergunta: 'Na posição 51, o resto da divisão por 3 vai ser zero?',
        opcoes: ['Sim', 'Não'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Toda posição múltipla de 3 tem o último símbolo do bloco.',
        casos: [
          {
            t: 'Posição 51, bloco de 3 símbolos',
            fala: '51 = 3 × 17: fecha um bloco, é o último. Este caso só confirma.',
          },
          {
            t: 'Posição 52, bloco de 3 símbolos',
            fala: '52 não é múltiplo de 3: nem testa a afirmação.',
          },
          {
            t: 'Posição 51, bloco de 4 símbolos',
            fala: '51 = 4 × 12 + 3: é o 3º de 4 símbolos, não o último. A afirmação cai!',
          },
        ],
        casoCerto: 2,
        pergunta: 'Para a afirmação valer, o que precisa ser dito?',
        condicoes: [
          {
            t: 'Que a posição é ímpar.',
            porque: '51 é ímpar e, num bloco de 4, cai no 3º símbolo, não no último.',
          },
          { t: 'Que o bloco tem exatamente 3 símbolos.', porque: '' },
          {
            t: 'Que a posição passa de 50.',
            porque: '51 passa de 50 e, num bloco de 4, não é o último.',
          },
        ],
        certa: 1,
      },
    },
  ],

  // ── Aula 4 · Razões, proporcionalidade e situações que não são proporcionais (`aula_con_escala`)
  // Antes: 3 cm em 1 : 2000 (60 m) e em 1 : 4000 (120 m), os do Construtor 14 (e do Realizador 21).
  // Agora: 4 cm em 1 : 7500 → 4 × 7500 = 30000 cm = 300 m; momento 2 com o mesmo segmento em
  // 1 : 4500 → 18000 cm = 180 m, três quintos dos 300 m, como 4500 é três quintos de 7500 (a
  // distância real é proporcional ao número da escala quando o segmento não muda).
  4: [
    {
      prompt: 'Leve a régua até o começo do segmento, ou toque nela.',
      hints: [
        'Ponha o 0 da régua no começo do segmento.',
        'Cada cm do mapa vale 7500 cm de verdade. E 100 cm = 1 m.',
      ],
      config: {
        escala: 7500,
        cm: 4,
        cartas: [3, 4, 5],
        lacunas: [5, 5],
        plano: ['Medir no mapa', 'Cada cm vale 7500', 'Passar a metros'],
      },
      solution: {
        medida: SEGMENTO_4,
        registro: [
          {
            certo: 30000,
            erros: [
              {
                valor: 3000,
                fala: 'Faltou um zero? Confira quanto vale cada um dos cm do segmento.',
              },
            ],
            outro: 'Olhe o contador: quatro cm de 7500 cm cada.',
          },
          {
            certo: 300,
            erros: [
              { valor: 30000, fala: 'Isso está em centímetros. A pergunta pede metros.' },
              { valor: 3000, fala: '1 m tem 100 cm, não 10.' },
              { valor: 30, fala: '1 m tem 100 cm, não 1000.' },
            ],
            outro: METROS,
          },
        ],
        falas: [
          'Leve a régua até o começo do segmento, ou toque nela.',
          'O 0 está no começo. Quanto mede o segmento no mapa?',
          'Isso: 4 cm. Cada cm do mapa vale 7500 cm de verdade. Toque em cada cm.',
          'Quatro cm: complete o registro. 4 × 7500 é igual a quanto?',
          'Isso: 30000 cm. Agora passe para metros: 100 cm = 1 m.',
        ],
        explanation: 'Isso! 4 × 7500 cm = 30000 cm, que são 300 m.',
      },
      prever: {
        pergunta:
          'O segmento mede menos de 6 cm no mapa. Na escala 1 : 7500, representa mais ou menos que meio quilômetro na rua?',
        opcoes: ['Mais de meio km', 'Menos de meio km'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Na escala 1 : 7500, toda medida do mapa vira 7500 vezes a de verdade.',
        casos: [
          { t: 'A cor da rua no mapa', fala: 'Cor não é medida: nem testa a afirmação.' },
          {
            t: 'O ângulo de 90° de uma esquina',
            fala: 'A esquina tem 90° no mapa e 90° na rua: o ângulo não vira 7500 vezes. A afirmação cai!',
          },
          {
            t: 'O contorno de uma quadra: 10 cm',
            fala: 'Contorno é comprimento: 10 cm viram 75000 cm, 750 m. Este caso só confirma.',
          },
        ],
        casoCerto: 1,
        pergunta: 'Quando o fator 7500 vale de verdade?',
        condicoes: [
          {
            t: 'Quando a figura é um quadrado.',
            porque: 'A esquina de uma quadra quadrada tem 90° no mapa e na rua.',
          },
          {
            t: 'Quando a medida passa de 1 cm.',
            porque: 'Um ângulo nem se mede em cm, e o de 90° continua 90° na rua.',
          },
          { t: 'Quando a medida é um comprimento.', porque: '' },
        ],
        certa: 2,
      },
    },
    {
      prompt: 'Agora a escala é 1 : 4500. Meça o segmento com a régua.',
      hints: [
        'Meça, conte os cm e passe para metros: 100 cm = 1 m.',
        'Com 1 : 4500, cada cm do mapa vale 4500 cm de verdade.',
      ],
      config: {
        escala: 4500,
        cm: 4,
        cartas: [3, 4, 5],
        lacunas: [5],
        plano: ['Medir no mapa', 'Cada cm vale 4500', 'Passar a metros'],
      },
      solution: {
        medida: SEGMENTO_4,
        registro: [
          {
            certo: 180,
            erros: [
              { valor: 18000, fala: 'Isso está em centímetros. A pergunta pede metros.' },
              { valor: 1800, fala: '1 m tem 100 cm, não 10.' },
              { valor: 18, fala: '1 m tem 100 cm, não 1000.' },
              {
                valor: 300,
                fala: 'Essa é a distância da escala de antes. Confira quanto vale cada cm agora.',
              },
            ],
            outro: METROS,
          },
        ],
        falas: [
          'Agora a escala é 1 : 4500. Meça o segmento com a régua.',
          'O 0 está no começo. Quanto mede o segmento no mapa?',
          'Isso: 4 cm. Cada cm do mapa vale 4500 cm de verdade. Toque em cada cm.',
          'Agora passe para metros: 100 cm = 1 m. Quantos metros?',
        ],
        explanation:
          'Isso! 4 × 4500 cm = 18000 cm, que são 180 m: três quintos dos 300 m, como 4500 é três quintos de 7500.',
      },
      prever: {
        pergunta:
          'De 1 : 7500 para 1 : 4500, no mesmo segmento: a distância fica com que fração dos 300 m?',
        opcoes: ['Três quintos', 'Metade', 'Cinco terços'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Quando o número da escala cai, a distância real cai na mesma razão.',
        casos: [
          {
            t: 'Mesmo segmento: 1 : 7500 → 1 : 4500',
            fala: '300 m viram 180 m: três quintos, como a escala. Este caso só confirma.',
          },
          {
            t: 'Outro mapa: 1 : 4500 e um segmento de 8 cm',
            fala: '8 × 4500 cm = 36000 cm = 360 m: a escala caiu e a distância subiu. A afirmação cai!',
          },
          { t: 'A mesma escala, outro dia', fala: 'A escala não mudou: nem testa a afirmação.' },
        ],
        casoCerto: 1,
        pergunta: 'Quando a distância real acompanha a escala?',
        condicoes: [
          { t: 'Quando o segmento medido é o mesmo.', porque: '' },
          {
            t: 'Quando as escalas são múltiplas de 100.',
            porque: '7500 e 4500 são múltiplos de 100, e com 8 cm dá 360 m, mais que os 300.',
          },
          {
            t: 'Quando a escala nova é menor que a antiga.',
            porque: '4500 é menor que 7500, e com 8 cm a distância sobe para 360 m.',
          },
        ],
        certa: 0,
      },
    },
  ],

  // ── Aula 5 · Fatores, primos, representações e relações (`aula_inv_sinais`)
  // Antes: 12 e 18 s → 36; 16 e 24 s → 48, os do Inventor 7 (e do Realizador 24).
  // Agora: 18 e 30 s → o 3º toque de A, 54, e o encontro 90 (18 = 2 × 3², 30 = 2 × 3 × 5, MMC
  // 2 × 3² × 5 = 90, longe do produto 540); 15 e 20 s → 60 (o 5 comum entra uma vez, 2² × 3 × 5),
  // que não é o tempo do mais lento.
  5: [
    {
      prompt: 'O sino A toca a cada 18 s e o apito B a cada 30 s. Toque em +18 s para marcar A.',
      hints: [
        'Marque os toques das duas trilhas. O primeiro encontro é o menor múltiplo comum, não o produto.',
      ],
      config: { a: 18, b: 30, ate: 90, marca: 6 },
      solution: {
        encontro: 90,
        registro: [
          {
            certo: 54,
            erros: [{ valor: 66, fala: '66 é 36 + 30, o passo de B. A toca a cada 18 s.' }],
            outro: 'Os toques de A vão de 18 em 18. Confira o toque que vem depois do 36.',
          },
          {
            certo: 90,
            erros: [
              { valor: 540, fala: '18 × 30 também é um encontro, mas não o primeiro.' },
              { valor: 6, fala: '6 divide os dois. A pergunta é quando tocam juntos.' },
              { valor: 48, fala: 'Somar não dá o encontro: 48 não é múltiplo de 18.' },
            ],
            outro: 'Procure a primeira marca que brilha nas duas trilhas.',
          },
        ],
        toques: {
          ambos: '{n} também é encontro, mas antes já tocaram juntos.',
          soA: 'Aos {n} s só o sino A toca.',
          soB: 'Aos {n} s só o apito B toca.',
        },
        realce: [
          { lacuna: 0, valor: 66, marca: 'trilha-a' },
          { lacuna: 0, marca: 'trilha-a' },
        ],
        explanation:
          'Isso! 90 está nas duas listas: 18 = 2 × 3² e 30 = 2 × 3 × 5, e o MMC é 2 × 3² × 5 = 90.',
      },
      prever: {
        pergunta: '18 s e 30 s: o primeiro encontro vem antes de 2 minutos?',
        opcoes: ['Antes', 'Depois'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Sinais de a e b segundos se reencontram primeiro em a × b segundos.',
        casos: [
          {
            t: '7 e 10 s',
            fala: '7 e 10: o 1º encontro é aos 70 s, e 70 = 7 × 10. Este caso só confirma.',
          },
          {
            t: 'Um sinal só, de 18 s',
            fala: 'Com um sinal só não há encontro: nem testa a afirmação.',
          },
          {
            t: '10 e 15 s',
            fala: '10 e 15 tocam juntos aos 30 s, bem antes de 10 × 15 = 150. A afirmação cai!',
          },
        ],
        casoCerto: 2,
        pergunta: 'Quando o 1º encontro é mesmo em a × b?',
        condicoes: [
          {
            t: 'Quando a e b são múltiplos de 5.',
            porque: '10 e 15 são múltiplos de 5, e o encontro vem aos 30, não aos 150.',
          },
          { t: 'Quando a e b não têm divisor comum além de 1.', porque: '' },
          {
            t: 'Quando b é maior que a.',
            porque: '15 é maior que 10, e o encontro vem aos 30, antes de 10 × 15.',
          },
        ],
        certa: 1,
      },
    },
    {
      prompt: 'Agora 15 s e 20 s, sem o registro do meio. Marque os toques de A.',
      hints: ['Decomponha 15 e 20 em primos. Depois confira nas trilhas.'],
      config: { a: 15, b: 20, ate: 60, marca: 5 },
      solution: {
        encontro: 60,
        registro: [
          {
            certo: 60,
            erros: [
              { valor: 300, fala: 'Também é encontro, mas antes já tocaram juntos.' },
              { valor: 5, fala: 'Aos 5 s nenhum sinal toca.' },
              { valor: 20, fala: 'A toca aos 15, 30, 45: não toca aos 20.' },
              { valor: 35, fala: 'Somar não dá o encontro: A não toca aos 35.' },
            ],
            outro: 'Compare as marcas: quando as duas trilhas tocam juntas?',
          },
        ],
        toques: {
          ambos: 'Também é encontro, mas antes já tocaram juntos.',
          soA: 'A toca aos {n}, mas B não: confira os toques de B, de 20 em 20.',
          soB: 'B toca aos {n}, mas A não: confira os toques de A, de 15 em 15.',
        },
        explanation: '60 s! 15 = 3 × 5 e 20 = 2² × 5: o 5 comum entra uma vez, 2² × 3 × 5 = 60.',
      },
      prever: {
        pergunta: '15 s e 20 s: o primeiro encontro é aos 20 s, no tempo do mais lento?',
        opcoes: ['Sim', 'Não, depois'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Com três sinais, o 1º encontro é o MMC dos dois mais lentos.',
        casos: [
          {
            t: '15, 20 e 30 s',
            fala: 'O MMC de 20 e 30 é 60, e o 15 também toca aos 60. Este caso só confirma.',
          },
          {
            t: 'Dois sinais: 15 e 20 s',
            fala: 'Com dois sinais não há três para comparar: nem testa a afirmação.',
          },
          {
            t: '4, 6 e 9 s',
            fala: 'O MMC de 6 e 9 é 18, mas o 4 não toca aos 18: os três só se encontram aos 36. A afirmação cai!',
          },
        ],
        casoCerto: 2,
        pergunta: 'Quando o MMC dos dois mais lentos já é o encontro dos três?',
        condicoes: [
          {
            t: 'Quando os três períodos são diferentes.',
            porque: '4, 6 e 9 são diferentes, e os três só tocam juntos aos 36, não aos 18.',
          },
          { t: 'Quando o mais rápido divide o MMC dos outros dois.', porque: '' },
          {
            t: 'Quando o período mais lento é ímpar.',
            porque: '9 é ímpar, e os três só se encontram aos 36, não aos 18.',
          },
        ],
        certa: 1,
      },
    },
  ],
}
