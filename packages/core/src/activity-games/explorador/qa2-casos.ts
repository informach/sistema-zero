import type { CasosDoArquiteto } from './arquiteto-casos'
import { PLANO_BARRAS_DIFERENTES } from './plano-barras'

/**
 * O caso próprio do Arquiteto nas aulas 5 a 9 (revisão de 22/12/2026; ver `arquiteto-casos.ts`).
 * Cada aula traz `[momento 1, momento 2]`; `null` deixa o momento do protótipo como está.
 *
 * Os protótipos (`qr1-aulas.ts`) repetiam o Construtor 15 e o Inventor 5 a 8 com os mesmos
 * números. Aqui cada momento ganha números que nenhuma outra faixa usa com a mesma mecânica, dentro
 * do que a tela do brinquedo mostra, e as dicas, os retornos e a previsão apontam o que conferir
 * sem dizer a resposta de uma lacuna ainda vazia. A revisão do colega erra no mesmo passo do
 * protótipo, com a notação do 8º e do 9º ano no cartão certo.
 */
export const CASOS_QA2: CasosDoArquiteto = {
  // A05 · O pior caso (aula_con_caixas). Antes: 2 caixas, 4 numa → 6 e 7; 4 caixas, 4 numa → 13
  // (o Construtor 15). Agora: 2 caixas, 5 numa → 8 e 9; 3 caixas, a mesma meta → 13 (cada caixa a
  // mais aceita mais um pior caso inteiro: 2 × 4 + 1 e 3 × 4 + 1). A tela do momento 1 só tem
  // lugar para 2 caixas ao lado do registro, e a do momento 2 para até 5.
  5: [
    {
      prompt: 'Quantas peças garantem 5 numa caixa? Comece pelo pior caso.',
      hints: [
        'Espalhe: ponha nas caixas por igual, sem deixar 5 numa.',
        'Toque numa caixa para pôr a próxima peça.',
      ],
      config: {
        caixas: 2,
        limite: 4,
        pecas: 10,
        lacunas: [1, 1],
        plano: ['Pior caso: 4 em cada', 'Mais uma', 'Contar'],
      },
      solution: {
        espalhar: 'Com 5 numa caixa ficou fácil. Espalhe.',
        registro: [
          { certo: 8, outro: 'Conte as peças nas duas caixas, com 4 em cada.' },
          {
            certo: 9,
            erros: [{ valor: 8, fala: 'Com 8 dá para não ter 5. Conte a peça a mais.' }],
            outro: 'Conte a peça que fez 5, junto com as do pior caso.',
          },
        ],
        falas: [
          'Quantas peças garantem 5 numa caixa? Comece pelo pior caso.',
          '4 em cada: é o pior caso. Quantas peças você pôs? Complete o registro.',
          'Pior caso montado e ainda nenhuma caixa com 5. Ponha mais uma.',
          'Mais uma fez 5 numa caixa! Complete o registro.',
        ],
        explanation: 'Isso! No pior caso, 4 em cada: 8. Mais uma garante 5: 9.',
      },
      prever: {
        pergunta: 'Com 2 caixas, garantir 5 numa pede 10 peças, 5 em cada?',
        opcoes: ['Pede 10', 'Menos basta'],
        certo: 1,
      },
      revisar: {
        titulo: 'Uma solução para 5 numa caixa, com 2 caixas',
        linhas: [
          'Quero garantir 5 peças numa mesma caixa.',
          'Ponho as 5 peças na caixa 1. Pronto: tem 5.',
          'Então 5 peças bastam.',
          'Resposta: 5.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: é isso que a pergunta pede.',
          '',
          'Esta só repete o erro de antes. Procure onde ele começou.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 2?',
        certo: 2,
        cartoes: [
          [
            'Faltou a caixa 2: 5 + 5 = 10 peças.',
            '10 dá 5 em cada uma. Basta uma caixa com 5: antes disso já garante.',
          ],
          [
            'Melhor dividir por igual: 5 ÷ 2 em cada caixa.',
            'A média não garante nada. Garantir é pensar no pior caso.',
          ],
          ['Quem garante não escolhe: no pior caso ficam 4 e 4, e só a 9ª faz 5.', ''],
        ],
      },
    },
    {
      prompt: 'Agora 3 caixas, a mesma meta. Monte o pior caso: toque numa caixa para pôr.',
      hints: [
        'Encha as caixas por igual, uma de cada vez.',
        'Com todas com 4, o que faz a próxima peça?',
      ],
      config: {
        caixas: 3,
        limite: 4,
        pecas: 15,
        lacunas: [2],
        plano: ['Pior caso: 4 em cada', 'Mais uma', 'Contar'],
      },
      solution: {
        espalhar: 'Com 5 numa caixa ficou fácil. Espalhe.',
        registro: [
          {
            certo: 13,
            erros: [
              { valor: 12, fala: 'Com 12 todas ficam com 4.' },
              { valor: 15, fala: '15 é 5 em todas. Basta uma caixa com 5.' },
              { valor: 5, fala: '5 é numa caixa só, se tiver sorte. Garantir é no pior caso.' },
            ],
            outro: 'Conte as peças postas: o pior caso e mais uma.',
          },
        ],
        falas: [
          'Agora 3 caixas, a mesma meta. Monte o pior caso: toque numa caixa para pôr.',
          'Todas com 4: é o pior caso. E a próxima peça?',
          'Com mais uma, uma caixa ficou com 5! Quantas peças garantem 5?',
        ],
        explanation: 'Isso! Com 12, todas podem ficar com 4. Com 13, alguma fica com 5: 3 × 4 + 1.',
      },
      prever: {
        pergunta: 'Uma caixa a mais e a mesma meta de 5. Quantas peças a mais para garantir?',
        opcoes: ['1 a mais', '4 a mais', '5 a mais'],
        certo: 1,
      },
      revisar: {
        titulo: 'Outra solução, com 3 caixas',
        linhas: [
          'Sem 5 numa caixa, cada uma tem no máximo 4.',
          '3 caixas com 4: são 12 peças sem ter 5.',
          'Testei com 12 várias vezes e sempre saiu uma caixa com 5.',
          'Resposta: 12 peças garantem.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: com 4 em cada, ainda não há 5 juntas.',
          'Esta está certa: esse é o pior caso, 12 peças espalhadas.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 3?',
        certo: 1,
        cartoes: [
          [
            'Precisava testar mais vezes com 12.',
            'Testar mais não basta: 4, 4 e 4 já mostra que 12 não garante.',
          ],
          ['Os testes não garantem: 4 em cada caixa usa 12 sem ter 5. Só 13 garante.', ''],
          [
            'Com 12 a média é 4, então falta 1 em cada: 15.',
            'Basta uma caixa com 5, não todas. 15 é mais do que precisa.',
          ],
        ],
      },
    },
  ],

  // A06 · Os sinais que coincidem (aula_inv_sinais). Antes: 12 e 18 s → 36; 16 e 24 s → 48 (o
  // Inventor 7). Agora: 18 e 24 s → o 3º toque de A, 54, e o encontro 72 (18 = 2 × 3², 24 = 2³ × 3,
  // MMC 2³ × 3² = 72); 14 e 35 s → 70 (2 × 7 e 5 × 7: o 7 comum entra uma vez).
  6: [
    {
      prompt: 'O sino A toca a cada 18 s e o apito B a cada 24 s. Toque em +18 s para marcar A.',
      hints: [
        'Liste os toques de A e de B. O primeiro encontro é o menor número que está nas duas listas.',
      ],
      config: { a: 18, b: 24, ate: 96, marca: 6 },
      solution: {
        encontro: 72,
        registro: [
          {
            certo: 54,
            erros: [{ valor: 60, fala: '60 é 36 + 24, o passo de B. A toca a cada 18 s.' }],
            outro: 'Os toques de A vão de 18 em 18. Confira o toque que vem depois do 36.',
          },
          {
            certo: 72,
            erros: [
              { valor: 432, fala: '18 × 24 também é um encontro, mas não o primeiro.' },
              { valor: 6, fala: '6 divide os dois. A pergunta é quando tocam juntos.' },
              { valor: 42, fala: 'Somar não dá o encontro: 42 não é múltiplo de 18.' },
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
          { lacuna: 0, valor: 60, marca: 'trilha-a' },
          { lacuna: 0, marca: 'trilha-a' },
        ],
        explanation:
          'Isso! 72 está nas duas listas: 18 = 2 × 3² e 24 = 2³ × 3, e o MMC é 2³ × 3² = 72.',
      },
      prever: {
        pergunta: '18 s e 24 s: voltam a tocar juntos antes de 1 minuto?',
        opcoes: ['Antes', 'Depois'],
        certo: 1,
      },
      revisar: {
        titulo: 'Uma solução para sinais de 18 e 24 s',
        linhas: [
          'A toca aos 18, 36, 54, 72 segundos…',
          'B toca aos 24, 48, 72 segundos…',
          'Tocam juntos em 18 × 24 = 432 segundos.',
          'Resposta: 432 s.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: são os múltiplos de 18.',
          'Esta está certa: são os múltiplos de 24.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 3 certa?',
        certo: 0,
        cartoes: [
          ['Pelos primos, 18 = 2 × 3² e 24 = 2³ × 3: o primeiro encontro é 2³ × 3² = 72 s.', ''],
          [
            '6 divide 18 e 24: tocam juntos aos 6 s.',
            'Aos 6 s nenhum sinal toca. 6 divide os dois; o encontro é múltiplo.',
          ],
          ['Somar: 18 + 24 = 42 s.', '42 não está na lista de A: 18, 36, 54.'],
        ],
      },
    },
    {
      prompt: 'Agora o sino toca a cada 14 s e o apito, a cada 35 s. Marque os toques de A.',
      hints: ['Decomponha 14 e 35 em primos. Que primo os dois têm em comum?'],
      config: { a: 14, b: 35, ate: 98, marca: 7 },
      solution: {
        encontro: 70,
        registro: [
          {
            certo: 70,
            erros: [
              { valor: 490, fala: 'Também é encontro, mas antes já tocaram juntos.' },
              { valor: 7, fala: 'Aos 7 s nenhum sinal toca.' },
              { valor: 35, fala: 'A toca aos 14, 28, 42: não toca aos 35.' },
              { valor: 49, fala: 'Somar não dá o encontro: A não toca aos 49.' },
            ],
            outro: 'Compare as marcas: quando as duas trilhas tocam?',
          },
        ],
        toques: {
          ambos: 'Também é encontro, mas antes já tocaram juntos.',
          soA: 'A toca aos {n}, mas B não: confira os toques de B, de 35 em 35.',
          soB: 'B toca aos {n}, mas A não: confira os toques de A, de 14 em 14.',
        },
        explanation: '70 s! 14 = 2 × 7 e 35 = 5 × 7: o 7 comum entra uma vez, 2 × 5 × 7 = 70.',
      },
      prever: {
        pergunta: '14 e 35. Vão coincidir antes de 14 × 35 segundos?',
        opcoes: ['Antes', 'Só em 14 × 35'],
        certo: 0,
      },
      revisar: {
        titulo: 'Outra solução, para 14 e 35 s',
        linhas: [
          'A toca de 14 em 14 s; B, de 35 em 35 s.',
          '35 é múltiplo de 14, então aos 35 s tocam juntos.',
          'Confere: B toca aos 35 s.',
          'Resposta: 35 s.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: são os dados do problema.',
          '',
          'Esta confere só o B. O erro começou antes: procure.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 2?',
        certo: 2,
        cartoes: [
          [
            'Nada: 35 é o maior dos dois, então é o encontro.',
            'Ser o maior não basta: A toca aos 14, 28, 42. Não toca aos 35.',
          ],
          ['Devia ser 14 × 35 = 490 s.', 'Aos 490 também tocam juntos, mas antes já coincidiram.'],
          ['35 não é múltiplo de 14: A toca aos 14, 28, 42. Pelos primos, o 1º encontro é 70.', ''],
        ],
      },
    },
  ],

  // A07 · O que sobra (aula_inv_restos). Antes: 16 em grupos de 3 → 5 e 1; resto 2 por 5 com a
  // máquina × 3 + 1 → resto 2 (o Inventor 5). Agora: 19 em grupos de 4 → 4 e 3; resto 3 por 7 com
  // a máquina × 2 + 5 (cartões 10, 17 e 31 → 25, 39 e 67) → resto sempre 4 (n = 7q + 3 dá
  // 2n + 5 = 7(2q + 1) + 4). `semAntecipar`: as falas fixas não dizem os grupos, a sobra nem o
  // resto da conclusão antes da lacuna.
  7: [
    {
      prompt: '19 peças. Faça grupos de 4: toque em "+1 grupo de 4".',
      hints: ['Feche grupos de 4 enquanto der. O que fica solto precisa ser menor que 4.'],
      config: {
        divisor: 4,
        pecas: 19,
        plano: ['Grupos de 4', 'Ver a sobra', 'Registrar'],
        semAntecipar: true,
      },
      solution: {
        resto: 3,
        quociente: 4,
        registro: [
          {
            certo: 4,
            erros: [
              { valor: 3, fala: 'Com 7 sobrando, ainda cabe um grupo de 4.' },
              { valor: 5, fala: '5 grupos de 4 pedem 20 peças, e só há 19.' },
            ],
            outro: 'Conte as bandejas cheias.',
          },
          {
            certo: 3,
            erros: [{ valor: 0, fala: 'Ainda tem peça fora das bandejas. Olhe a sobra.' }],
            outro: 'Conte as peças que ficaram fora das bandejas.',
          },
        ],
        grande: 'O resto é sempre menor que 4. Com {n} soltas, ainda cabe um grupo.',
        realce: [
          { lacuna: 0, valor: 3, marca: 'sobra' },
          { lacuna: 1, valor: 0, marca: 'sobra' },
          { lacuna: 1, marca: 'sobra' },
        ],
        explanation: 'Isso! 19 = 4 × 4 + 3. O resto, 3, é menor que 4.',
      },
      prever: {
        pergunta: '19 peças em grupos de 4: vão sobrar mais de 2 peças?',
        opcoes: ['Mais de 2', '2 ou menos'],
        certo: 0,
      },
      revisar: {
        titulo: 'Uma solução para 19 dividido por 4',
        linhas: [
          'Faço grupos de 4 com as 19 peças.',
          'Fecho 3 grupos: 3 × 4 = 12, e sobram 7.',
          'Então 19 = 4 × 3 + 7.',
          'Resposta: resto 7.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: dividir por 4 é fazer grupos de 4.',
          '',
          'Esta só repete o erro de antes. Procure onde ele começou.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 2 certa?',
        certo: 1,
        cartoes: [
          [
            '3 grupos e sobram 7: o resto pode ser 7.',
            'Com 7 sobrando ainda cabe um grupo de 4. O resto é menor que 4.',
          ],
          ['Com 7 sobrando cabe mais um grupo: 4 grupos, e sobram 3.', ''],
          ['Fecho 5 grupos: 5 × 4 = 20.', '20 passa de 19: não há peças para o 5º grupo.'],
        ],
      },
    },
    {
      prompt: 'Os cartões deixam resto 3 por 7. Toque num deles e veja a máquina.',
      hints: ['Teste um cartão, depois outro. Compare onde o ponteiro para nos dois.'],
      config: { divisor: 7, cartoes: [10, 17, 31], vezes: 2, mais: 5, semAntecipar: true },
      solution: {
        resto: 4,
        registro: [
          {
            certo: 4,
            erros: [{ valor: 6, fala: '6 é só 2 × 3. Falta o + 5 da máquina.' }],
            outro: 'Olhe a casa onde o ponteiro parou.',
          },
          {
            certo: 4,
            erros: [{ valor: 6, fala: '6 é só 2 × 3. Falta o + 5 da máquina.' }],
            outro: 'Olhe a casa onde o ponteiro parou.',
          },
          {
            certo: 4,
            erros: [{ valor: 6, fala: '6 é só 2 × 3. Falta o + 5 da máquina.' }],
            outro: 'Nos dois testes o ponteiro parou na mesma casa. Qual?',
          },
        ],
        grande: 'O resto por 7 vai de 0 a 6.',
        voltas: '{n} são as voltas completas. O resto é onde o ponteiro parou.',
        explanation: 'O resto é sempre 4: n = 7q + 3 dá 2n + 5 = 7(2q + 1) + 4.',
      },
      prever: {
        pergunta: 'Um número deixa resto 3 por 7. O dobro mais 5 deixa que resto?',
        opcoes: ['Sempre o mesmo', 'Depende do número'],
        certo: 0,
      },
      revisar: {
        titulo: 'Outra solução: resto 3 por 7',
        linhas: [
          'O número deixa resto 3 por 7.',
          'Só o resto importa: 2 × 3 + 5 = 11.',
          'Então o dobro mais 5 deixa resto 11.',
          'Resposta: resto 11.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: é o dado do problema.',
          'Esta está certa: o dobro mais 5 do resto dá 11.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 3?',
        certo: 2,
        cartoes: [
          [
            'Testei 10 e 17, e deu o mesmo resto nos dois: isso basta.',
            'Dois testes não provam para todos. A conta com o resto prova.',
          ],
          ['O resto é 11 − 3 = 8.', '8 passa de 6: o resto por 7 vai de 0 a 6.'],
          ['Resto por 7 vai de 0 a 6: 11 = 7 + 4, então o resto é 4.', ''],
        ],
      },
    },
  ],

  // A08 · Pares e o que sobra (aula_inv_paridade). Antes: os trios 3, 5, 7 e 1, 9, 11 → 15; o
  // tabuleiro 5×5 → sobra 1 (o Inventor 6). Agora: os trios 7, 9, 11 e 1, 5, 13 → 27 (cabem os três
  // cartões ao lado do teclado); o tabuleiro 3×3 (o 7×7 passa por cima do painel da tela) → sobra 1.
  // `semAntecipar`: a fala e o cartão dos três juntos não dizem a soma antes do registro nem o par
  // ou ímpar antes da escolha; o tabuleiro cheio não diz quantas casas ficaram sem dominó.
  8: [
    {
      hints: ['Cada ímpar é 2k + 1: pares de bolinhas e uma sozinha. Junte e olhe as sozinhas.'],
      config: {
        trios: [
          [7, 9, 11],
          [1, 5, 13],
        ],
        semAntecipar: true,
      },
      solution: {
        resposta: 27,
        registro: [
          {
            certo: 27,
            erros: [
              { valor: 16, fala: '16 é a soma de só dois cartões. Falta o terceiro.' },
              { valor: 18, fala: '18 é a soma de só dois cartões. Falta o terceiro.' },
              { valor: 20, fala: '20 é a soma de só dois cartões. Falta o terceiro.' },
            ],
            outro: 'Some os três cartões: junte dois e depois o terceiro.',
          },
        ],
        explanation: 'Isso! 7 + 9 + 11 = 27, ímpar. E 1 + 5 + 13 = 19, ímpar também.',
      },
      prever: {
        pergunta: 'Dá para escolher três números ímpares que somem um número par?',
        opcoes: ['Dá', 'Não dá'],
        certo: 1,
      },
      revisar: {
        titulo: 'A solução de um colega: três ímpares',
        linhas: [
          'Cada ímpar é um par mais 1: pares de bolinhas e 1 sozinha.',
          'Dois ímpares: as 2 sozinhas formam um par.',
          'O terceiro ímpar junta a sua sozinha a outra: par.',
          'Resposta: três ímpares podem somar par.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: é isso que faz o número ser ímpar.',
          'Esta está certa: 7 + 9 = 16, par.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 3 certa?',
        certo: 2,
        cartoes: [
          [
            'Testei 7 + 9 + 11 = 27: deu ímpar, então nunca dá par.',
            'Um teste não prova para todos. A bolinha sozinha explica.',
          ],
          ['O terceiro é par, então a soma fica par.', 'Os três são ímpares. Nenhum deles é par.'],
          ['A sozinha do terceiro fica sem par: 2(a + b + c + 1) + 1, ímpar.', ''],
        ],
      },
    },
    {
      hints: ['Ponha dominós. Depois pense no total de casas: cada dominó cobre duas.'],
      config: { lado: 3, semAntecipar: true },
      solution: {
        resposta: 1,
        registro: [
          {
            certo: 1,
            erros: [
              { valor: 0, fala: '9 é ímpar: de 2 em 2, não fecha. Olhe a casa 9.' },
              { valor: 4, fala: '4 são os dominós que cabem. A pergunta é quantas casas sobram.' },
            ],
            outro: 'Se sobram {n}, ainda cabe mais um dominó.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 0, marca: 'sobra' },
          { lacuna: 0, valor: 4, marca: 'sobra' },
          { lacuna: 0, marca: 'sobra' },
        ],
        explanation: 'Não dá: 9 casas, de 2 em 2, sempre sobra 1.',
      },
      prever: {
        pergunta: 'Dá para cobrir o tabuleiro 3×3 com dominós, sem sobrar casa?',
        opcoes: ['Dá', 'Não dá'],
        certo: 1,
      },
      revisar: {
        titulo: 'Outra solução: o tabuleiro 3×3',
        linhas: [
          'O tabuleiro 3×3 tem 9 casas.',
          'Cada dominó cobre 2 casas.',
          '4 dominós cobrem 8 casas, e sobra 1.',
          'Essa casa eu cubro com mais um dominó: dá!',
        ],
        errada: 3,
        falasLinhas: [
          'Esta está certa: 3 × 3 = 9.',
          'Esta está certa: o dominó é 1×2.',
          'Esta está certa: 4 × 2 = 8, e 9 − 8 = 1.',
          '',
        ],
        pergunta: 'O que está errado na linha 4?',
        certo: 0,
        cartoes: [
          ['d dominós cobrem 2d casas, sempre um número par. 9 é ímpar: nunca dá.', ''],
          [
            'Tentei e não consegui, então não dá.',
            'Não conseguir não prova. A conta das casas prova.',
          ],
          [
            'Dá, se o dominó ficar meio para fora.',
            'Sem sair do tabuleiro: cada dominó cobre 2 casas dentro dele.',
          ],
        ],
      },
    },
  ],

  // A09 · Duas barras (aula_inv_barras). Antes: soma 7 e diferença 3 → 4, 2 e 5; soma 8 e
  // diferença 0 → 4 (o Inventor 8). Agora: soma 27 e diferença 11 → 16, 8 e 19 (x + (x + 11) = 27);
  // soma 35 e diferença 9 → 22 (x + y = 35 e x − y = 9). Nem os números do Arquiteto 10 (pares
  // que somam 8 e 6) nem os do Arquiteto 26 (as mesmas barras: soma 23 e 29).
  9: [
    {
      prompt:
        'Juntos são 27; o maior tem o pedaço 11 a mais. Tire o pedaço: arraste, toque nele ou no botão.',
      hints: [
        'Chame o menor de x: o maior é x + 11. Tire o pedaço e as duas barras ficam iguais a x.',
      ],
      config: { soma: 27, diferenca: 11 },
      solution: {
        maior: 19,
        registro: [
          {
            certo: 16,
            erros: [{ valor: 38, fala: 'Tire o pedaço: 27 menos 11, não mais.' }],
            outro: 'Tire a diferença da soma: o que sobra são duas barras iguais.',
          },
          { certo: 8, outro: 'Reparta em 2 barras iguais: cada uma é o menor.' },
          {
            certo: 19,
            erros: [
              { valor: 8, fala: 'Esse é o menor. O maior tem o pedaço 11 a mais.' },
              { valor: 11, fala: '11 é só o pedaço. O maior é o menor com o pedaço.' },
              { valor: 27, fala: '27 é a soma dos dois.' },
              { valor: 16, fala: 'Essas são as duas barras iguais juntas.' },
            ],
            outro: 'O maior é o menor com o pedaço de volta.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 38, marca: 'pedaco' },
          { lacuna: 0, marca: 'chave' },
          { lacuna: 1, marca: 'iguais' },
          { lacuna: 2, valor: 8, marca: 'pedaco' },
          { lacuna: 2, valor: 11, marca: 'iguais' },
          { lacuna: 2, valor: 16, marca: 'iguais' },
        ],
        explanation:
          'Isso! x + (x + 11) = 27 dá 2x = 16, x = 8; o maior é 19. Confere: 19 + 8 = 27 e 19 − 8 = 11.',
      },
      prever: {
        pergunta: 'Soma 27, diferença 11. O maior passa da metade de 27?',
        opcoes: ['Passa', 'Não passa'],
        certo: 0,
      },
      revisar: {
        titulo: 'Uma solução para soma 27 e diferença 11',
        linhas: [
          'O maior é o menor mais o pedaço: x + 11.',
          'Tiro o pedaço: 27 − 11 = 16. O maior é 16.',
          'O menor é 16 − 11 = 5.',
          'Resposta: o maior é 16.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: a diferença 11 é o pedaço a mais do maior.',
          '',
          'Esta só repete o erro de antes. Procure onde ele começou.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 2 certa?',
        certo: 2,
        cartoes: [
          ['Tiro o pedaço: 27 + 11 = 38.', 'Tirar o pedaço é menos, não mais: 27 − 11.'],
          ['O maior é 27, que é o total.', '27 é a soma dos dois juntos, não um número só.'],
          ['27 − 11 = 16 são as duas barras iguais: 2x = 16, o menor é 8.', ''],
        ],
      },
    },
    {
      prompt: 'Agora somam 35 e a diferença é 9. Tire o pedaço e descubra o maior.',
      hints: ['Monte as duas condições: x + y = 35 e x − y = 9. Tire o pedaço e reparta.'],
      config: { soma: 35, diferenca: 9, plano: PLANO_BARRAS_DIFERENTES },
      solution: {
        maior: 22,
        registro: [
          {
            certo: 22,
            erros: [
              { valor: 35, fala: '35 é a soma dos dois.' },
              { valor: 9, fala: '9 é a diferença.' },
              { valor: 13, fala: 'Esse é o menor. Devolva o pedaço ao maior.' },
              { valor: 26, fala: '26 são as duas barras iguais juntas. Falta repartir.' },
              { valor: 44, fala: '44 é 35 + 9: essa conta pega o maior duas vezes.' },
            ],
            outro: 'Sem o pedaço, reparta; depois devolva o pedaço ao maior.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 13, marca: 'pedaco' },
          { lacuna: 0, marca: 'iguais' },
        ],
        explanation: 'O maior é 22: 22 + 13 = 35 e 22 − 13 = 9, as duas condições.',
      },
      prever: {
        pergunta: 'Soma 35, diferença 9. O maior passa de 20?',
        opcoes: ['Passa', 'Não passa'],
        certo: 0,
      },
      revisar: {
        titulo: 'Outra solução, para soma 35 e diferença 9',
        linhas: [
          'Os dois somam 35 e a diferença é 9.',
          'Testo 28 e 7: 28 + 7 = 35.',
          'A soma confere, então o maior é 28.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: são as duas condições, x + y = 35 e x − y = 9.',
          'Esta está certa: 28 + 7 dá 35 mesmo. Confira a próxima.',
          '',
        ],
        pergunta: 'O que está errado na linha 3?',
        certo: 1,
        cartoes: [
          [
            'O maior é sempre a metade da soma.',
            'Só com diferença 0. Aqui a diferença é 9: os dois não são iguais.',
          ],
          ['Falta a diferença: 28 − 7 = 21, não 9. As duas condições valem para 22 e 13.', ''],
          ['Devia testar 20 e 15: 20 + 15 = 35.', '20 − 15 = 5, não 9. Teste as duas condições.'],
        ],
      },
    },
  ],
}
