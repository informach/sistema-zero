import type { RevisaoDaFaixa } from './revisao-do-faca-voce'

/**
 * A revisão do "Faça você" do Construtor (22/12/2026, a régua da Faísca): pedidos com uma ação por
 * vez e sem o dado que entrega a resposta, dicas e retornos que dizem o que observar. Fica por cima
 * dos momentos de `k1-aulas.ts` a `k5-aulas.ts`, que o Inventor e o Arquiteto leem como base e por
 * isso não mudam (`comRevisaoDoFacaVoce`).
 *
 * - Pedido: sem repetir o dado que a tela já mostra (os cartões, os horários, a escala, os números
 *   dos aros) nem o que dá a conta ("Um bloco de 6, por 2, por 2"); cabe em duas linhas. Quando a
 *   solução tem `falas` (a fala de cada passo), a primeira é o pedido e troca junto.
 * - Retornos: tiram a conta pronta da lacuna ainda vazia ("Agora tire o proibido: 10 − 1." vira
 *   "Agora tire o proibido.") e o número que responde ("Sobra 2: é o 2º do bloco.").
 * - `semAntecipar: true` nas mecânicas que já têm o interruptor (as casas no momento 2, guardar,
 *   trocas, produtos e a divisão): as falas fixas deixam de dizer o número de uma lacuna vazia.
 * - Listas e objetos da solução trocam inteiros (`registro`, `lacunas`, `falas`, `porques`,
 *   `conclusao`...): os números são os mesmos da base, só os textos mudam.
 */
export const REVISAO_DO_CONSTRUTOR: RevisaoDaFaixa = {
  // C01 · As casas do número
  1: [
    {
      prompt: 'Monte o maior número com estes cartões. Comece pela centena.',
      solution: {
        registro: [
          {
            certo: 430,
            erros: [
              {
                valor: 7,
                fala: 'Somar os algarismos não forma o número. Cada cartão vale pela casa em que está.',
              },
              { valor: 403, fala: 'Leia na ordem das casas: centena, dezena, unidade.' },
              { valor: 340, fala: 'Leia na ordem das casas: centena, dezena, unidade.' },
              { valor: 304, fala: 'Leia na ordem das casas: centena, dezena, unidade.' },
              { valor: 34, fala: 'Leia na ordem das casas: centena, dezena, unidade.' },
              { valor: 43, fala: 'Leia na ordem das casas: centena, dezena, unidade.' },
            ],
            outro: 'Confira: quanto vale cada cartão na casa em que ficou?',
          },
        ],
      },
    },
    {
      prompt: 'Agora outros cartões. Monte o maior número.',
      config: { semAntecipar: true },
    },
  ],
  // C02 · Quanto dura?
  2: [
    { prompt: 'Quanto dura a sessão? Ande pela linha até a bandeira.' },
    {
      prompt: 'Agora outro horário. Ande até a bandeira e digite quanto durou.',
      solution: {
        registro: [
          {
            certo: 100,
            erros: [
              { valor: 180, fala: 'Isso conta a hora como 100 minutos. Uma hora tem 60.' },
              { valor: 110, fala: 'Esse era o outro caso. Olhe onde a sessão começa agora.' },
            ],
            outro: 'Some os três trechos da linha.',
          },
        ],
      },
    },
  ],
  // C03 · A posição no ciclo
  3: [
    {
      prompt: 'Que figura fica na posição 23? Primeiro toque no bloco que se repete.',
      solution: {
        porques: [
          {
            figura: 'estrela',
            text: 'A estrela abre o bloco. Conte a sobra a partir do começo do bloco.',
            marca: 'sobra',
          },
          {
            figura: 'quadrado',
            text: 'O quadrado fecha o bloco. Conte a sobra a partir do começo do bloco.',
            marca: 'sobra',
          },
        ],
      },
    },
    {
      prompt: 'Agora a posição 30. O bloco já vem marcado: pule de bloco em bloco.',
      hints: ['Pule blocos sem passar do 30. Quanto sobra depois deles?'],
      solution: {
        porques: [
          {
            figura: 'estrela',
            text: 'A estrela abre um bloco novo. Sobra zero: o 30 ainda é do bloco de antes.',
            marca: 'ultimo',
          },
          {
            figura: 'circulo',
            text: 'O círculo fica no meio do bloco. Com sobra zero, onde o 30 cai?',
            marca: 'meio',
          },
        ],
      },
    },
  ],
  // C04 · A barra que se reparte
  4: [
    { prompt: 'Corte a barra em duas partes iguais e use uma delas.' },
    {
      prompt: 'Agora outra barra: use a metade e, depois, um terço do que restou.',
      solution: {
        registro: [
          {
            certo: 8,
            erros: [
              {
                valor: 4,
                fala: 'Esse é um terço da barra toda. O terço é do que restou depois da metade.',
              },
              { valor: 12, fala: 'Essa é a metade. Falta usar um terço do resto.' },
            ],
            outro: 'Conte as peças que não estão cinza.',
          },
        ],
      },
    },
  ],
  // C05 · A balança
  5: [
    { prompt: 'As caixas são iguais. Tire o mesmo dos dois lados.' },
    {
      prompt: 'Agora tire o mesmo dos dois lados e descubra quanto vale cada caixa.',
      hints: [
        'Tire as pequenas dos dois lados até sobrar só as caixas. Depois reparta o que ficou.',
      ],
    },
  ],
  // C06 · Montar e cobrir
  6: [
    {
      prompt: 'Quantos cubinhos tem uma camada? Use as vistas para ver.',
      solution: {
        lacunas: [
          {
            certo: 12,
            erros: [
              {
                valor: 24,
                fala: 'Isso é o bloco todo. Uma camada é o que se vê de cima.',
              },
              {
                valor: 8,
                fala: 'Somar os lados não conta os cubinhos. Conte os quadradinhos de cima.',
              },
            ],
            outro: 'Veja de cima e conte os quadradinhos.',
          },
          {
            certo: 24,
            erros: [
              { valor: 12, fala: 'Essa é uma camada só. Olhe de frente e conte as camadas.' },
              { valor: 16, fala: 'Você contou só as faces que aparecem. Tem cubinho escondido.' },
              { valor: 20, fala: 'Você contou só as faces que aparecem. Tem cubinho escondido.' },
            ],
            outro: 'Veja de frente quantas camadas há e junte todas.',
          },
        ],
      },
    },
    { prompt: 'Cubra o tabuleiro todo com dominós, sem deixar buraco.' },
  ],
  // C08 · A área que sobra
  8: [
    {
      prompt: 'Quantos quadradinhos tem o retângulo todo? Complete o registro.',
      hints: ['Conte os quadradinhos de uma linha. Quantas linhas iguais a ela há?'],
      solution: {
        lacunas: [
          {
            certo: 35,
            erros: [
              { valor: 12, fala: 'Somar os lados não conta os quadradinhos. Conte as linhas.' },
            ],
            outro: 'Conte quantas linhas há e quantos quadradinhos cabem em cada uma.',
          },
          {
            certo: 29,
            erros: [{ valor: 35, fala: '35 era antes de tirar.' }],
            outro: 'Confira: a área toda menos os quadradinhos do pedaço.',
          },
        ],
      },
    },
    { prompt: 'Tire o pedaço e digite quantos quadradinhos sobram.' },
  ],
  // C09 · A tabela dos pares
  9: [
    {
      solution: {
        proximos: ['Isso, 10 pares ao todo. Agora tire o proibido.'],
      },
    },
    { prompt: 'Agora encha esta tabela. Um par é proibido.' },
  ],
  // C10 · Os caminhos
  10: [null, { prompt: 'Toque nos pontos vazios, um de cada vez, e some as entradas.' }],
  // C11 · A do meio
  11: [
    {
      prompt: 'Ponha as barras em ordem, da menor para a maior.',
      solution: {
        falas: [
          'Ponha as barras em ordem, da menor para a maior.',
          'Em ordem! Complete o registro: 2, quanto, 9?',
          'Isso: 2, 4, 9. E qual é a do meio?',
        ],
      },
    },
    {
      prompt: 'Ponha as barras em ordem e digite a mediana.',
      solution: {
        falas: [
          'Ponha as barras em ordem e digite a mediana.',
          'Em ordem! Qual é a mediana? Use o teclado.',
        ],
      },
    },
  ],
  // C12 · As pistas
  12: [
    {
      solution: {
        conclusao: {
          certa: 'listrado',
          erros: [
            { valor: 'liso', fala: 'Liso não pode: a regra vale para todo triângulo.' },
            { valor: 'nao', fala: 'Dá para saber, sim. A regra fala de todo triângulo.' },
          ],
        },
      },
    },
    {
      hints: [
        'Monte cartões listrados de várias formas e veja a tabela.',
        'Algum cartão listrado de outra forma quebra a regra?',
      ],
      solution: {
        resposta: {
          certa: 'nao',
          erros: [
            {
              valor: 'sim',
              fala: 'Monte um listrado de outra forma e olhe a tabela: ele quebra a regra?',
            },
          ],
        },
      },
    },
  ],
  // C13 · Por cento
  13: [
    {
      prompt: 'Aumente 20%: toque nas colunas novas.',
      solution: {
        falas: [
          'Aumente 20%: toque nas colunas novas.',
          'Duas colunas novas: 20%. Quanto é 20% de 200? Use o teclado.',
          'Isso: 20% de 200 é 40. Quanto ficou depois do aumento?',
          '200 aumentou para 240. A base mudou: toque em Nova barra.',
          'Agora 100% são 240. Tire 25%, um quarto: toque num quarto da barra.',
          'Você tirou um quarto. Quanto é 25% de 240?',
          'Isso: um quarto de 240 é 60. Quanto sobrou?',
        ],
      },
    },
    {
      prompt: 'Agora outro valor. Siga o plano na barra e digite o resultado.',
      solution: {
        registro: [
          {
            certo: 360,
            erros: [
              { valor: 380, fala: 'Os 25% são do novo valor, depois do aumento, não de 400.' },
              { valor: 300, fala: 'Os 25% são do novo valor, depois do aumento, não de 400.' },
              { valor: 400, fala: 'Aumentar 20% e tirar 25% não se anulam.' },
              { valor: 480, fala: 'Esse é depois do aumento. Falta tirar 25%.' },
            ],
            outro: 'Confira: primeiro o aumento, depois tire um quarto do novo valor.',
          },
        ],
        falas: [
          'Agora outro valor. Siga o plano na barra e digite o resultado.',
          'Duas colunas: 20% a mais. Agora a base mudou: toque em Nova barra.',
          'A barra nova é o novo valor. Tire 25%, um quarto: toque num quarto.',
          'Agora digite o resultado: quanto ficou?',
        ],
      },
    },
  ],
  // C14 · A escala
  14: [
    {
      prompt: 'Leve a régua até o começo do segmento.',
      solution: {
        falas: [
          'Leve a régua até o começo do segmento.',
          'O 0 está no começo. Quanto mede o segmento no mapa?',
          'Isso: 3 cm. Cada cm do mapa vale 2000 cm de verdade. Toque em cada cm.',
          'Três cm: complete o registro. Quantos cm de verdade?',
          'Isso: 6000 cm. Agora passe para metros: 100 cm = 1 m.',
        ],
      },
    },
    {
      solution: {
        registro: [
          {
            certo: 120,
            erros: [
              { valor: 12000, fala: 'Isso está em centímetros. A pergunta pede metros.' },
              { valor: 1200, fala: '1 m tem 100 cm, não 10.' },
              { valor: 12, fala: '1 m tem 100 cm, não 1000.' },
            ],
            outro: 'Primeiro os centímetros de verdade; depois, cada 100 cm é 1 m.',
          },
        ],
      },
    },
  ],
  // C15 · O pior caso
  15: [
    {
      prompt: 'Monte o pior caso: ponha 3 peças em cada caixa.',
      solution: {
        registro: [
          { certo: 6, outro: 'Conte as peças nas duas caixas.' },
          {
            certo: 7,
            erros: [{ valor: 6, fala: 'Com 6 dá para não ter 4. Conte a peça a mais.' }],
            outro: 'Some a peça a mais às que já estavam.',
          },
        ],
        falas: [
          'Monte o pior caso: ponha 3 peças em cada caixa.',
          '3 em cada: é o pior caso. Quantas peças você pôs?',
          '6 peças e ainda nenhuma caixa com 4. Ponha mais uma.',
          'Mais uma fez 4 numa caixa! Quantas peças ao todo?',
        ],
      },
    },
    {
      prompt: 'Agora monte o pior caso nestas caixas, sem deixar 4 numa.',
      solution: {
        falas: [
          'Agora monte o pior caso nestas caixas, sem deixar 4 numa.',
          'Todas com 3: é o pior caso. E a próxima peça?',
          'Com mais uma, uma caixa ficou com 4! Quantas peças garantem 4?',
        ],
      },
    },
  ],
  // C16 · Os aros
  16: [
    {
      prompt: 'Onde ficam os que usam os dois? Leve o cartão para a região.',
      solution: {
        registro: [
          {
            certo: 10,
            erros: [{ valor: 13, fala: '13 conta também os do meio. Só A é sem eles.' }],
            outro: 'Confira: de quem usa A, tire os que estão no meio.',
          },
          {
            certo: 8,
            erros: [{ valor: 11, fala: '11 conta também os do meio. Só B é sem eles.' }],
            outro: 'Confira: de quem usa B, tire os que estão no meio.',
          },
          {
            certo: 21,
            erros: [
              { valor: 24, fala: 'Os do meio foram contados duas vezes.' },
              { valor: 18, fala: 'Faltou o meio: os que usam os dois.' },
            ],
            outro: 'Some as três regiões: só A, o meio e só B.',
          },
        ],
      },
    },
    {
      prompt: 'Quantos usam pelo menos um dos dois? Comece pelo meio.',
      hints: ['Ponha o cartão no meio. Depois pense em só A e só B.'],
    },
  ],
  // C17 · O código
  17: [
    {
      solution: {
        registro: [
          {
            certo: 10,
            erros: [
              { valor: 22, fala: 'Tirar é menos: conte o que ficou do lado do 16.' },
              { valor: 16, fala: 'Os 6 já saíram. Conte os cubinhos que ficaram do lado do 16.' },
              { valor: 6, fala: 'Os 6 já saíram. Conte os cubinhos que ficaram do lado do 16.' },
            ],
            outro: 'Confira: conte os cubinhos que ficaram do lado do 16.',
          },
          {
            certo: 5,
            erros: [
              { valor: 10, fala: '10 é para as duas peças. Reparta nas duas.' },
              { valor: 20, fala: 'Repartir é dividir: as duas peças juntas dão 10.' },
              { valor: 4, fala: 'Duas peças de 4 dão 8, não 10.' },
              { valor: 6, fala: 'Duas peças de 6 dão 12, não 10.' },
            ],
            outro: 'Confira: duas peças iguais que juntas dão 10.',
          },
          {
            certo: 16,
            erros: [
              { valor: 10, fala: '10 são só as duas peças. Some também os cubinhos soltos.' },
              { valor: 11, fala: 'São duas peças, e mais os cubinhos soltos.' },
            ],
            outro: 'Confira: as duas peças e mais os cubinhos soltos.',
          },
        ],
      },
    },
    null,
  ],
  // C18 · Guardar
  18: [
    {
      prompt: 'Toque numa caixa para encher. Guarde todas as peças.',
      config: { semAntecipar: true },
    },
    {
      prompt: 'Agora outras peças e outras caixas. Guarde todas.',
      config: { semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 8,
            erros: [
              { valor: 7, fala: 'Ainda há peças fora. Elas também precisam de caixa.' },
              { valor: 5, fala: '5 são as peças que sobram, não as caixas.' },
              { valor: 9, fala: 'A 9ª ficaria vazia.' },
              { valor: 47, fala: '47 são as peças, não as caixas.' },
            ],
            outro: 'Conte as caixas cheias. E as peças que sobram?',
          },
        ],
      },
    },
  ],
  // C19 · As trocas
  19: [
    { config: { semAntecipar: true } },
    {
      prompt: 'Agora sem ajuda por coluna. Troque no quadro e escreva o resultado.',
      solution: {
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
            erros: [{ valor: 509, fala: 'Para conferir, some o resultado com o que foi tirado.' }],
            outro:
              'Some ordem por ordem, das unidades. Quando passa de 9, troque 10 por 1 da ordem de cima.',
          },
        ],
      },
    },
  ],
  // C20 · O retângulo dos produtos
  20: [
    {
      prompt: 'Escolha um corte para cada lado do retângulo.',
      config: { semAntecipar: true },
    },
    {
      prompt: 'Agora sem nenhuma área pronta. Corte os dois lados.',
      solution: {
        registro: [
          { certo: 300 },
          { certo: 40 },
          { certo: 60 },
          { certo: 8 },
          {
            certo: 408,
            erros: [
              { valor: 308, fala: 'Faltaram dois retângulos. Some as quatro áreas.' },
              { valor: 108, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 368, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 348, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 400, fala: 'Faltou um retângulo. Some as quatro áreas.' },
            ],
            outro: 'Some as quatro áreas, uma por uma.',
          },
        ],
      },
    },
  ],
  // C21 · A divisão pelo estoque
  21: [
    {
      prompt: 'Qual é o resto? Tire grupos de 7 do estoque.',
      config: { semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 160,
            erros: [
              { valor: 1120, fala: '1120 é o que os grupos usaram. Aqui vai quantos grupos.' },
              { valor: 106, fala: 'Cada toque do meio são 10 grupos. Some os grupos das etapas.' },
              { valor: 7, fala: 'Cada toque do meio são 10 grupos. Some os grupos das etapas.' },
              { valor: 16, fala: 'Cada toque do meio são 10 grupos. Some os grupos das etapas.' },
              { valor: 5, fala: '5 é o que sobrou. Aqui vai quantos grupos.' },
            ],
            outro: 'Confira: some os grupos de cada etapa.',
          },
          { certo: 5, outro: 'Confira: o resto é o que fica no estoque no fim.' },
        ],
      },
    },
    { prompt: 'Agora tire os grupos e digite só o resto.' },
  ],
  // C22 · Tudo em gramas
  22: [
    { prompt: 'Primeiro, tudo em gramas: 6 kg são quantos gramas?' },
    { prompt: 'Agora outra caixa. Quantos gramas ainda cabem nela?' },
  ],
  // C23 · O que passa do marco
  23: [
    { prompt: 'Quantos minutos do evento passam das 10h? Primeiro ande até as 10h.' },
    { prompt: 'Agora o filme. Quantos minutos dele passam das 15h?' },
  ],
  // C24 · O menor contorno
  24: [
    {
      prompt: 'Que outros retângulos dá para fazer? Mude as linhas e guarde cada um.',
      solution: {
        registro: [
          {
            certo: 16,
            erros: [
              {
                valor: 12,
                fala: '12 são os quadradinhos de dentro. O contorno é a volta: some os 4 lados.',
              },
              { valor: 8, fala: 'Isso é só a metade: o contorno tem 4 lados, não 2.' },
            ],
            outro: 'Some os 4 lados do retângulo, um por um.',
          },
          {
            certo: 14,
            erros: [
              {
                valor: 12,
                fala: '12 são os quadradinhos de dentro. O contorno é a volta: some os 4 lados.',
              },
              { valor: 7, fala: 'Isso é só a metade: o contorno tem 4 lados, não 2.' },
            ],
            outro: 'Some os 4 lados do retângulo, um por um.',
          },
        ],
      },
    },
    {
      prompt: 'Agora com 24 quadradinhos. Teste as linhas e guarde cada retângulo.',
      solution: {
        registro: [
          {
            certo: 50,
            erros: [
              {
                valor: 24,
                fala: '24 são os quadradinhos de dentro. O contorno é a volta: some os 4 lados.',
              },
              { valor: 25, fala: 'Isso é só a metade: o contorno tem 4 lados, não 2.' },
            ],
            outro: 'Some os 4 lados do retângulo, um por um.',
          },
          {
            certo: 28,
            erros: [
              {
                valor: 24,
                fala: '24 são os quadradinhos de dentro. O contorno é a volta: some os 4 lados.',
              },
              { valor: 14, fala: 'Isso é só a metade: o contorno tem 4 lados, não 2.' },
            ],
            outro: 'Some os 4 lados do retângulo, um por um.',
          },
          {
            certo: 22,
            erros: [
              {
                valor: 24,
                fala: '24 são os quadradinhos de dentro. O contorno é a volta: some os 4 lados.',
              },
              { valor: 11, fala: 'Isso é só a metade: o contorno tem 4 lados, não 2.' },
            ],
            outro: 'Some os 4 lados do retângulo, um por um.',
          },
          {
            certo: 20,
            erros: [
              {
                valor: 24,
                fala: '24 são os quadradinhos de dentro. O contorno é a volta: some os 4 lados.',
              },
              { valor: 10, fala: 'Isso é só a metade: o contorno tem 4 lados, não 2.' },
            ],
            outro: 'Some os 4 lados do retângulo, um por um.',
          },
        ],
      },
    },
  ],
  // C25 · A soma dos ângulos
  25: [
    {
      prompt: 'Qual é a soma dos ângulos deste polígono? Trace as diagonais do canto amarelo.',
      solution: {
        registro: [
          {
            certo: 7,
            erros: [{ valor: 6, fala: '6 são as diagonais. Conte os triângulos pintados.' }],
            outro: 'Conte os triângulos pintados.',
          },
          {
            certo: 1260,
            erros: [
              {
                valor: 1620,
                fala: '1620 usa os 9 lados. Use os triângulos pintados: cada um tem 180°.',
              },
            ],
            outro: 'Confira a conta: 7 × 100 + 7 × 80.',
          },
        ],
      },
    },
    { prompt: 'Agora este polígono. Trace as diagonais do canto amarelo.' },
  ],
}
