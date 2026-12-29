import type { RevisaoDaFaixa } from './revisao-do-faca-voce'

/**
 * A revisão do "Faça você" do Inventor (22/12/2026, a régua da Faísca): pedidos com uma ação por vez
 * e sem o dado que entrega a resposta, dicas e retornos que dizem o que observar. Fica por cima dos
 * momentos de `nr1-aulas.ts`, `nr2-aulas.ts` e `n1-aulas.ts` a `n3-aulas.ts`, que o Arquiteto e o
 * Realizador leem como base e por isso não mudam (`comRevisaoDoFacaVoce`).
 *
 * - Pedido trocado: quando a solução tem `falas` (a fala de cada passo), a primeira é o pedido e
 *   troca junto.
 * - Retornos: tiram a conta pronta da lacuna ainda vazia ("Agora tire o proibido: 20 − 1." vira
 *   "Agora tire o proibido.") e o número que responde ("Sobra 1: é o 1º do bloco.").
 * - `semAntecipar: true` nas mecânicas que já têm o interruptor (as casas, os restos, a paridade, o
 *   invariante de um monte, guardar, trocas, produtos e a divisão): as falas fixas deixam de dizer o
 *   número de uma lacuna ainda vazia. A base, que as outras faixas leem, segue sem ele.
 * - Listas e objetos da solução trocam inteiros (`registro`, `falas`, `porques`, `toques`...): os
 *   números são os mesmos da base, só os textos mudam.
 */
export const REVISAO_DO_INVENTOR: RevisaoDaFaixa = {
  1: [
    {
      prompt: 'Forme o maior número. Siga o plano: comece pela centena.',
      solution: {
        registro: [
          {
            certo: 840,
            erros: [
              {
                valor: 12,
                fala: 'Somar os algarismos não forma o número. Cada cartão vale pela casa em que está.',
              },
              { valor: 804, fala: 'Leia na ordem das casas: centena, dezena, unidade.' },
              { valor: 480, fala: 'Leia na ordem das casas: centena, dezena, unidade.' },
              { valor: 408, fala: 'Leia na ordem das casas: centena, dezena, unidade.' },
              { valor: 84, fala: 'Leia na ordem das casas: centena, dezena, unidade.' },
              { valor: 48, fala: 'Leia na ordem das casas: centena, dezena, unidade.' },
            ],
            outro: 'Confira: quanto vale cada cartão na casa em que ficou?',
          },
        ],
      },
    },
    {
      prompt: 'Agora sem registro: forme o maior número com estes cartões.',
      config: { semAntecipar: true },
    },
  ],
  3: [
    {
      solution: {
        registro: [
          {
            certo: 160,
            erros: [{ valor: 80, fala: '80 é 10%, uma coluna só. 20% são duas colunas.' }],
            outro: 'Cada coluna é 10% de 800. Quanto valem duas?',
          },
          { certo: 960, outro: 'Confira: o valor de antes mais o aumento.' },
          {
            certo: 240,
            erros: [{ valor: 200, fala: 'Os 25% são do novo valor, 960.' }],
            outro: '25% é um quarto: reparta 960 em 4 partes iguais.',
          },
          { certo: 720, outro: 'Confira: o valor novo menos o que saiu.' },
        ],
        falas: [
          'A barra toda é 100% = 800. Aumente 20%: toque nas colunas novas.',
          'Duas colunas novas: 20%. Quanto é 20% de 800? Use o teclado.',
          'Isso: 20% de 800 é 160. Qual é o valor depois do aumento?',
          '800 aumentou para 960. A base mudou: toque em Nova barra.',
          'Agora 100% são 960. Tire 25%, um quarto: toque num quarto da barra.',
          'Você tirou um quarto. Quanto é 25% de 960?',
          'Isso: um quarto de 960 é 240. Quanto fica depois do desconto?',
        ],
      },
    },
    null,
  ],
  4: [
    {
      solution: {
        registro: [
          { certo: 24000, outro: 'Olhe o contador: quanto vale cada cm do mapa?' },
          {
            certo: 240,
            erros: [
              { valor: 24000, fala: 'Isso está em centímetros. A pergunta pede metros.' },
              { valor: 2400, fala: '1 m tem 100 cm, não 10.' },
              { valor: 24, fala: '1 m tem 100 cm, não 1000.' },
            ],
            outro: 'Cada 100 cm é 1 m. Quantos 100 cabem em 24000?',
          },
        ],
        falas: [
          'Escala 1 : 8000. Leve a régua até o começo do segmento, ou toque nela.',
          'O 0 está no começo. Quanto mede o segmento no mapa?',
          'Isso: 3 cm. Cada cm do mapa vale 8000 cm de verdade. Toque em cada cm.',
          'Três cm: complete o registro. Quantos cm de verdade?',
          'Isso: 24000 cm. Agora passe para metros: 100 cm = 1 m.',
        ],
      },
    },
    null,
  ],
  5: [{ config: { semAntecipar: true } }, { config: { semAntecipar: true } }],
  6: [
    {
      config: { semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 15,
            erros: [
              { valor: 8, fala: '8 é a soma de só dois cartões. Falta o terceiro.' },
              { valor: 10, fala: '10 é a soma de só dois cartões. Falta o terceiro.' },
              { valor: 12, fala: '12 é a soma de só dois cartões. Falta o terceiro.' },
            ],
            outro: 'Conte de novo: os dois primeiros cartões e depois o terceiro.',
          },
        ],
      },
    },
    {
      hints: ['Ponha alguns dominós. Depois conte as casas: cada dominó cobre duas.'],
      solution: {
        registro: [
          {
            certo: 1,
            erros: [
              { valor: 0, fala: 'Conte as casas de 2 em 2. A conta chega certinho no fim?' },
              {
                valor: 12,
                fala: '12 são os dominós que cabem. A pergunta é quantas casas sobram.',
              },
            ],
            outro: 'Se sobram {n}, ainda cabe mais um dominó.',
          },
        ],
      },
    },
  ],
  7: [
    {
      solution: {
        registro: [
          {
            certo: 36,
            erros: [{ valor: 48, fala: '48 vem depois. Qual vem logo depois de 24?' }],
            outro: 'A toca a cada 12 s. Qual toque vem depois do 24?',
          },
          {
            certo: 36,
            erros: [
              { valor: 216, fala: '12 × 18 também é um encontro, mas não o primeiro.' },
              { valor: 6, fala: '6 divide os dois. A pergunta é quando tocam juntos.' },
              { valor: 30, fala: 'Somar não dá o encontro: 30 não é múltiplo de 12.' },
            ],
            outro: 'Procure a primeira marca que brilha nas duas trilhas.',
          },
        ],
      },
    },
    {
      solution: {
        registro: [
          {
            certo: 48,
            erros: [
              { valor: 384, fala: 'Também é encontro, mas antes já tocaram juntos.' },
              { valor: 8, fala: 'Aos 8 s nenhum sinal toca.' },
              { valor: 24, fala: 'A toca de 16 em 16: não toca aos 24.' },
              { valor: 40, fala: 'Somar não dá o encontro: A não toca aos 40.' },
            ],
            outro: 'Compare as marcas: quando as duas trilhas tocam?',
          },
        ],
        toques: {
          ambos: 'Também é encontro, mas antes já tocaram juntos.',
          soA: 'A toca aos {n}, mas B não. Olhe a trilha de B.',
          soB: 'B toca aos {n}, mas A não. Olhe a trilha de A.',
        },
      },
    },
  ],
  8: [
    {
      solution: {
        registro: [
          {
            certo: 4,
            erros: [{ valor: 10, fala: 'Tirar o pedaço é subtrair, não somar.' }],
            outro: 'Tire o pedaço da soma. Quanto fica?',
          },
          {
            certo: 2,
            erros: [{ valor: 4, fala: '4 são as duas barras iguais juntas.' }],
            outro: 'Reparta em 2 barras iguais.',
          },
          {
            certo: 5,
            erros: [
              { valor: 2, fala: '2 é o menor. O maior tem o pedaço 3 a mais.' },
              { valor: 3, fala: '3 é só o pedaço. Some o menor e o pedaço.' },
              { valor: 7, fala: '7 é a soma dos dois.' },
            ],
            outro: 'Some o menor e o pedaço.',
          },
        ],
      },
    },
    null,
  ],
  9: [
    {
      solution: {
        registro: [
          {
            certo: 1,
            erros: [{ valor: 3, fala: 'Com 3 fecha outro bloco: chegaria ao 54.' }],
            outro: 'Quantas posições passam do último bloco completo?',
          },
        ],
        porques: [
          { figura: 'circulo', text: 'Conte a sobra a partir do começo do bloco.', marca: 'sobra' },
          {
            figura: 'quadrado',
            text: 'O quadrado fecha o bloco, no 51. A posição 52 vem depois dele.',
            marca: 'sobra',
          },
        ],
      },
    },
    {
      solution: {
        porques: [
          {
            figura: 'estrela',
            text: 'A estrela abre o bloco. Pule blocos até o 57: sobra alguma posição?',
            marca: 'ultimo',
          },
          { figura: 'circulo', text: 'Círculo fica no meio do bloco.', marca: 'meio' },
        ],
      },
    },
  ],
  10: [
    {
      solution: {
        registro: [
          {
            certo: 400,
            erros: [
              { valor: 28, fala: '12 + 16 soma os lados. Aqui some os dois quadrados.' },
              { valor: 144, fala: 'Esse é um quadrado só. Some os dois.' },
              { valor: 256, fala: 'Esse é um quadrado só. Some os dois.' },
            ],
            outro: 'Some os números dos dois quadrados: 144 e 256.',
          },
          {
            certo: 20,
            erros: [
              { valor: 28, fala: 'Pela malha são 28. AB é a reta, mais curta.' },
              { valor: 400, fala: '400 é AB vezes AB.' },
            ],
          },
        ],
      },
    },
    { prompt: 'Agora cada quadrado vale 8. Leve o ponto até B = (24, 32).' },
  ],
  11: [
    {
      solution: {
        registro: [
          {
            certo: 3,
            erros: [
              { valor: 2, fala: '2 são as diagonais. Conte os triângulos pintados.' },
              { valor: 5, fala: '5 são os lados. Conte os triângulos pintados.' },
            ],
            outro: 'Conte os triângulos pintados.',
          },
          {
            certo: 540,
            erros: [
              { valor: 900, fala: '5 × 180 conta um triângulo por lado; de um canto saem 3.' },
            ],
            outro: 'Confira: cada triângulo vale 180°.',
          },
        ],
      },
    },
    {
      prompt: 'Agora o hexágono. Trace as diagonais do canto amarelo.',
      solution: {
        registro: [
          {
            certo: 720,
            erros: [
              { valor: 1080, fala: '6 × 180 conta um por lado. Conte os triângulos pintados.' },
              { valor: 540, fala: '540 é do pentágono.' },
              { valor: 360, fala: '3 são as diagonais. Conte os triângulos pintados.' },
            ],
            outro: 'Conte os triângulos pintados. Cada um tem 180°.',
          },
        ],
      },
    },
  ],
  12: [
    {
      solution: {
        lacunas: [
          {
            certo: 56,
            erros: [{ valor: 15, fala: '7 mais 8 não conta os quadradinhos. São 7 linhas de 8.' }],
            outro: 'Conte: são 7 linhas, cada uma com 8 quadradinhos.',
          },
          {
            certo: 47,
            erros: [
              { valor: 56, fala: '56 era antes de tirar.' },
              { valor: 30, fala: '30 é o contorno. A área conta os quadradinhos.' },
            ],
            outro: 'Confira: a área toda menos os quadradinhos do pedaço.',
          },
        ],
      },
    },
    { prompt: 'Tire o pedaço do canto. Quantos quadradinhos sobram?' },
  ],
  13: [
    {
      solution: {
        registro: [
          {
            certo: 60,
            erros: [
              { valor: 32, fala: '30 + 2 soma. O prisma tem 2 camadas iguais.' },
              { valor: 30, fala: '30 é uma camada só. O prisma tem 2 camadas.' },
            ],
            outro: 'Conte: são 2 camadas de 30 cubinhos.',
          },
          {
            certo: 20,
            erros: [
              { valor: 30, fala: '30 é a área da base.' },
              { valor: 60, fala: '60 é o prisma todo. A pirâmide enche um terço.' },
              { valor: 57, fala: '60 − 3 tira 3. A pirâmide enche um terço do prisma.' },
            ],
            outro: 'Três pirâmides enchem o prisma. Quanto cabe em cada uma?',
          },
        ],
      },
    },
    {
      solution: {
        registro: [
          {
            certo: 32,
            erros: [
              { valor: 96, fala: '96 é o prisma inteiro.' },
              { valor: 48, fala: '48 é a área da base.' },
              { valor: 16, fala: 'O terço é do prisma inteiro, não da base.' },
            ],
            outro: 'O prisma tem 2 camadas de 48. A pirâmide enche um terço dele.',
          },
        ],
      },
    },
  ],
  14: [
    { solution: { proximos: ['Isso, 20 pares ao todo. Agora tire o proibido.'] } },
    { prompt: 'Agora outra tabela, também com um par proibido. Toque num símbolo para testar.' },
  ],
  15: [
    {
      solution: {
        registro: [
          { certo: 10, outro: 'Conte as peças nas cinco caixas: 2 em cada.' },
          {
            certo: 11,
            erros: [{ valor: 10, fala: 'Com 10 dá para não ter 3. Conte a peça a mais.' }],
            outro: 'Conte também a peça que fez 3.',
          },
        ],
        falas: [
          'Quantas peças garantem 3 numa caixa? Monte o pior caso: 2 em cada.',
          '2 em cada: é o pior caso. Complete o registro: quantas peças até aqui?',
          '10 peças e ainda nenhuma caixa com 3. Ponha mais uma.',
          'Mais uma fez 3 numa caixa! Quantas peças garantem 3?',
        ],
      },
    },
    {
      prompt: 'Agora a meta é 4 numa caixa. Monte o pior caso: toque numa caixa para pôr.',
      solution: {
        falas: [
          'Agora a meta é 4 numa caixa. Monte o pior caso: toque numa caixa para pôr.',
          'Todas com 3: é o pior caso. E a próxima peça?',
          'Com mais uma, uma caixa ficou com 4! Quantas peças garantem 4?',
        ],
      },
    },
  ],
  17: [
    {
      solution: {
        conclusao: {
          certa: 'liso',
          erros: [
            { valor: 'listrado', fala: 'Listrado não pode: a regra vale para todo quadrado.' },
            {
              valor: 'nao',
              fala: 'Dá para saber, sim. Releia a regra: ela vale para todo quadrado.',
            },
          ],
        },
      },
    },
    {
      hints: [
        'Monte cartões listrados de várias formas e veja a tabela.',
        'Monte um cartão listrado de outra forma. Ele quebra a regra?',
      ],
    },
  ],
  18: [
    {
      config: { semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 1,
            erros: [
              { valor: 2, fala: '2 são os pares. A sobra é a peça sem par.' },
              { valor: 5, fala: '5 são todas as peças. Quantas ficam sem par?' },
              { valor: 0, fala: 'Olhe o desenho: alguma peça ficou sem par?' },
            ],
            outro: 'Se sobrassem 2, elas formariam mais um par.',
          },
          {
            certo: 1,
            erros: [
              { valor: 0, fala: '+2 ou −2 põe ou tira um par inteiro. E a peça sem par, sai?' },
              { valor: 3, fala: 'Os 2 que entram formam um par novo. A sobra cresce?' },
            ],
            outro: 'A jogada mexe só em pares. O que acontece com a sobra?',
          },
        ],
      },
    },
    {
      solution: {
        registro: [
          {
            certo: 12,
            erros: [{ valor: 27, fala: 'Aqui é somar, não multiplicar.' }],
            outro: 'Some as duas quantidades da 1ª dupla do histórico.',
          },
          {
            certo: 13,
            erros: [
              { valor: 12, fala: 'O alvo não soma 12. Some de novo as duas quantidades dele.' },
              { valor: 40, fala: 'Aqui é somar, não multiplicar.' },
            ],
            outro: 'Confira: some as duas quantidades do alvo.',
          },
        ],
      },
    },
  ],
  19: [
    {
      solution: {
        registro: [
          {
            certo: 8,
            erros: [
              {
                valor: 26,
                fala: '26 é 17 mais 9. Tirar é menos: conte o que ficou do lado do 17.',
              },
              { valor: 17, fala: 'Os 9 já saíram. Conte os cubinhos que ficaram do lado do 17.' },
              { valor: 9, fala: 'Os 9 já saíram. Conte os cubinhos que ficaram do lado do 17.' },
            ],
            outro: 'Confira: conte os cubinhos que ficaram do lado do 17.',
          },
          {
            certo: 4,
            erros: [
              { valor: 8, fala: '8 é para as duas peças. Reparta o 8 nas duas.' },
              { valor: 16, fala: '16 é 8 vezes 2. Repartir é dividir em partes iguais.' },
              { valor: 3, fala: 'Duas peças de 3 dão 6, não 8.' },
              { valor: 5, fala: 'Duas peças de 5 dão 10, não 8.' },
            ],
            outro: 'Confira: duas peças iguais que juntas dão 8.',
          },
          {
            certo: 17,
            erros: [
              { valor: 8, fala: '8 são só as duas peças. Some também o 9.' },
              { valor: 13, fala: 'Faltou uma peça: são duas peças e mais as soltas.' },
            ],
            outro: 'Confira: as duas peças e mais as soltas.',
          },
        ],
      },
    },
    null,
  ],
  20: [
    {
      prompt: 'Ponha as barras em ordem: a menor à esquerda.',
      solution: {
        falas: [
          'Ponha as barras em ordem: a menor à esquerda.',
          'Em ordem! Complete o registro: 6, quanto, 13?',
          'Isso: 6, 8, 13. E qual é a mediana?',
        ],
      },
    },
    {
      prompt: 'Toque em “O 13 virou 31” e veja a barra mudar.',
      solution: {
        registro: [
          {
            certo: 8,
            erros: [
              { valor: 31, fala: '31 é a ponta. A mediana fica no meio.' },
              { valor: 15, fala: '15 é a média, a conta dividida. A mediana é a barra do meio.' },
              { valor: 13, fala: 'O 13 virou 31. Olhe a barra do meio.' },
            ],
            outro: 'A mediana é uma das medidas: a do meio, com a fila em ordem.',
          },
          {
            certo: 15,
            erros: [
              { valor: 45, fala: '45 é a soma. Reparta em 3.' },
              { valor: 9, fala: '9 era a média de antes. Agora é 31, não 13.' },
              { valor: 8, fala: '8 é a mediana. A média é a soma repartida em 3.' },
            ],
            outro: 'Confira: some as três medidas de agora e divida por 3.',
          },
        ],
        falas: [
          'Toque em “O 13 virou 31” e veja a barra mudar.',
          'O 13 virou 31! A fila continua em ordem. Qual é a mediana agora?',
          'A mediana ficou 8. E a média? Some as três e reparta em 3.',
        ],
      },
    },
  ],
  21: [
    {
      solution: {
        registro: [
          {
            certo: 10,
            erros: [{ valor: 12, fala: 'Tirar o pedaço é subtrair, não somar.' }],
            outro: 'Tire o pedaço da soma. Quanto fica?',
          },
          { certo: 5, outro: 'Reparta em 2 barras iguais.' },
          {
            certo: 6,
            erros: [
              { valor: 5, fala: '5 é o menor. O maior tem o pedaço 1 a mais.' },
              { valor: 1, fala: '1 é só o pedaço. Some o menor e o pedaço.' },
              { valor: 11, fala: '11 é a soma dos dois.' },
            ],
            outro: 'Some o menor e o pedaço.',
          },
        ],
      },
    },
    null,
  ],
  22: [
    {
      hints: ['Quem usa os dois está em A e também em B. Que região é dos dois aros?'],
      solution: {
        registro: [
          {
            certo: 20,
            erros: [{ valor: 26, fala: '26 conta também os 6 do meio. Só A é sem eles.' }],
            outro: 'Confira: dos que usam A, tire os que estão no meio.',
          },
          {
            certo: 12,
            erros: [{ valor: 18, fala: '18 conta também os 6 do meio. Só B é sem eles.' }],
            outro: 'Confira: dos que usam B, tire os que estão no meio.',
          },
          {
            certo: 38,
            erros: [
              { valor: 44, fala: 'Os 6 do meio foram contados duas vezes.' },
              { valor: 32, fala: 'Faltou o meio: os 6 que usam os dois.' },
            ],
            outro: 'Some as três regiões, cada uma uma vez.',
          },
        ],
      },
    },
    null,
  ],
  23: [
    {
      config: { semAntecipar: true },
      solution: {
        registro: [
          { certo: 5 },
          { certo: 2 },
          { certo: 6 },
          { certo: 3 },
          {
            certo: 5007,
            erros: [
              { valor: 2243, fala: 'Para conferir, some o resultado com o número de baixo.' },
            ],
            outro:
              'Some ordem por ordem, das unidades. Quando passa de 9, troque 10 por 1 da ordem de cima.',
          },
        ],
      },
    },
    {
      config: { semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 4535,
            erros: [
              {
                valor: 5465,
                fala: 'Em cada ordem você tirou o menor do maior. Quando falta, troque.',
              },
              { valor: 4545, fala: 'Depois de trocar, a ordem de cima fica com uma a menos.' },
              { valor: 4635, fala: 'Depois de trocar, a ordem de cima fica com uma a menos.' },
            ],
            outro: 'Confira ordem por ordem, das unidades para a esquerda. Quando falta, troque.',
          },
          {
            certo: 7003,
            erros: [
              { valor: 2067, fala: 'Para conferir, some o resultado com o número de baixo.' },
            ],
            outro:
              'Some ordem por ordem, das unidades. Quando passa de 9, troque 10 por 1 da ordem de cima.',
          },
        ],
      },
    },
  ],
  24: [
    { config: { semAntecipar: true } },
    {
      solution: {
        registro: [
          { certo: 200 },
          { certo: 70 },
          { certo: 60 },
          { certo: 21 },
          {
            certo: 351,
            erros: [
              { valor: 221, fala: 'Faltaram dois retângulos. Some as quatro áreas.' },
              { valor: 151, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 281, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 291, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 330, fala: 'Faltou um retângulo. Some as quatro áreas.' },
            ],
            outro: 'Some as quatro áreas, uma por uma.',
          },
        ],
      },
    },
  ],
  25: [{ config: { semAntecipar: true } }, null],
  26: [
    {
      solution: {
        registro: [
          {
            certo: 6,
            erros: [{ valor: 5, fala: '5 são as diagonais. Conte os triângulos pintados.' }],
            outro: 'Conte os triângulos pintados.',
          },
          {
            certo: 1080,
            erros: [{ valor: 1440, fala: '1440 usa os 8 lados. Use os triângulos pintados.' }],
            outro: 'Confira: cada triângulo vale 180°.',
          },
        ],
      },
    },
    {
      prompt: 'Agora um polígono de 12 lados. Trace as diagonais do canto amarelo.',
      solution: {
        registro: [
          {
            certo: 1800,
            erros: [
              { valor: 2160, fala: '12 × 180 conta um por lado. Conte os triângulos pintados.' },
              { valor: 1440, fala: '1440 é para 10 lados.' },
              { valor: 1620, fala: '9 são as diagonais. Conte os triângulos pintados.' },
            ],
            outro: 'Conte os triângulos pintados. Cada um tem 180°.',
          },
        ],
      },
    },
  ],
  27: [
    {
      solution: {
        registro: [
          {
            certo: 45,
            erros: [
              { valor: 36, fala: 'Faltou o 9.' },
              { valor: 9, fala: '9 é o último número. Some todos, de 1 a 9.' },
            ],
            outro: 'Some de novo: 1 + 9, 2 + 8… dá para juntar de 10 em 10.',
          },
          {
            certo: 15,
            erros: [
              { valor: 9, fala: '9 é o maior número, não a soma da linha.' },
              { valor: 45, fala: '45 é a soma de todos. Reparta em 3 linhas.' },
              { valor: 42, fala: 'Repartir em 3 é dividir em 3 partes iguais.' },
              { valor: 48, fala: 'Repartir em 3 é dividir em 3 partes iguais.' },
            ],
            outro: 'Reparta a soma de todos entre as 3 linhas.',
          },
        ],
      },
    },
    {
      solution: {
        registro: [
          {
            certo: 18,
            erros: [
              {
                valor: 15,
                fala: 'Os números agora vão de 2 a 10. Some todos de novo e reparta em 3.',
              },
              { valor: 54, fala: '54 é a soma de todos. Reparta em 3 linhas.' },
              { valor: 10, fala: '10 é o maior número, não a soma da linha.' },
            ],
            outro: 'Some de 2 até 10 e reparta em 3 partes iguais.',
          },
        ],
      },
    },
  ],
  28: [
    {
      solution: {
        registro: [
          {
            certo: 12,
            erros: [{ valor: 22, fala: 'Desfazer o + 5 é tirar 5, não somar.' }],
            outro: 'Confira: desfaça o + 5 da saída.',
          },
          {
            certo: 6,
            erros: [
              { valor: 24, fala: 'Desfazer o × 2 é dividir por 2, não dobrar.' },
              { valor: 10, fala: 'Desfazer o × 2 é dividir por 2, não tirar 2.' },
            ],
            outro: 'Desfazer o × 2 é dividir por 2.',
          },
          {
            certo: 17,
            erros: [{ valor: 12, fala: 'Falta o + 5: rode os dois passos da máquina.' }],
            outro: 'Rode na ordem da máquina: primeiro × 2, depois + 5.',
          },
        ],
      },
    },
    null,
  ],
  29: [
    {
      hints: ['Toque numa caixa vazia: ela enche com 5. Depois olhe o que ficou no montinho.'],
      config: { semAntecipar: true },
    },
    { config: { semAntecipar: true } },
  ],
  31: [
    {
      prompt: 'O ensaio das 8h30 dura 150 minutos. Quantos minutos passam das 9h? Ande até as 9h.',
    },
    { prompt: 'O filme das 14h45 dura 120 minutos. Quantos minutos passam das 15h?' },
  ],
  32: [
    {
      prompt: 'Que retângulos dá para fazer com 16 quadradinhos? Mude as linhas e guarde cada um.',
      solution: {
        registro: [
          {
            certo: 20,
            erros: [
              { valor: 16, fala: '16 são os quadradinhos de dentro. O contorno soma os 4 lados.' },
              { valor: 10, fala: 'Isso é só a metade: o contorno tem 4 lados.' },
            ],
            outro: 'Some os 4 lados do retângulo.',
          },
          {
            certo: 16,
            erros: [
              { valor: 8, fala: 'Isso é só a metade: o contorno tem 4 lados.' },
              { valor: 4, fala: '4 é só um lado. O contorno tem 4 lados.' },
            ],
            outro: 'Some os 4 lados do retângulo.',
          },
        ],
      },
    },
    {
      prompt:
        'Agora 20 quadradinhos, e a lista começa vazia. Teste as linhas e guarde cada retângulo.',
      solution: {
        registro: [
          {
            certo: 42,
            erros: [
              { valor: 20, fala: '20 são os quadradinhos de dentro. O contorno soma os 4 lados.' },
              { valor: 21, fala: 'Isso é só a metade: o contorno tem 4 lados.' },
            ],
            outro: 'Some os 4 lados do retângulo.',
          },
          {
            certo: 24,
            erros: [
              { valor: 20, fala: '20 são os quadradinhos de dentro. O contorno soma os 4 lados.' },
              { valor: 12, fala: 'Isso é só a metade: o contorno tem 4 lados.' },
            ],
            outro: 'Some os 4 lados do retângulo.',
          },
          {
            certo: 18,
            erros: [
              { valor: 20, fala: '20 são os quadradinhos de dentro. O contorno soma os 4 lados.' },
              { valor: 9, fala: 'Isso é só a metade: o contorno tem 4 lados.' },
            ],
            outro: 'Some os 4 lados do retângulo.',
          },
        ],
      },
    },
  ],
}
