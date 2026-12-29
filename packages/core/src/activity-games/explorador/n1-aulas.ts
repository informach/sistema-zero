import type { AulasFaiscaDoGrupo } from './aulas-tipos'
import { PLANO_BARRAS_DIFERENTES, PLANO_BARRAS_IGUAIS } from './plano-barras'

/**
 * Os dois momentos das aulas do Inventor com as mecânicas novas do grupo 1 (I05 restos, I06
 * paridade, I07 sinais, I08 e I21 barras), com as falas, os números, as previsões e os porquês dos
 * protótipos do canvas de 18/12/2026 (`gen-aulas-inv/i05.py` … `i08.py`, `i21.py`). O `prompt` é a
 * primeira fala do Zappy no momento (depois da previsão); `hints`, a dica do momento; `rever`, a
 * frase do vídeo; a `explanation` da solução e a fala do porquê certo, a fala da festa.
 */
const TEMA_B = '#1b5cf3'
const TEMA_F = '#0b6e8a'

const OK_05 = 'Isso! 16 = 3 × 5 + 1. O resto, 1, é menor que 3.'
const FIM_05 = 'O resto é sempre 2: só o resto do número importa.'
const OK_06 = 'Isso! 3 + 5 + 7 = 15, ímpar. E 1 + 9 + 11 = 21, ímpar também.'
const FIM_06 = 'Não dá: 25 casas, de 2 em 2, sempre sobra 1.'
const OK_07 = 'Isso! 36 está nas duas listas: o primeiro encontro é aos 36 s.'
const FIM_07 = '48 s! É o primeiro número que está nas duas listas.'
const OK_08 = 'Isso! O maior é 5: 5 + 2 = 7 e 5 − 2 = 3.'
const FIM_08 = 'Cada barra vale 4. Juntas somam 8 e a diferença é 0.'
const OK_21 = 'Isso! O maior é 6: 6 + 5 = 11 e 6 − 5 = 1.'
const FIM_21 = 'O maior é 9: 9 + 5 = 14 e 9 − 5 = 4.'

const PLANO_BARRAS_1 = ['Tirar a diferença', 'Repartir', 'Achar o maior']

export const N1_AULAS: AulasFaiscaDoGrupo = {
  // I05 · O que sobra (nova)
  5: [
    {
      prompt: '16 peças. Faça grupos de 3: toque em "+1 grupo de 3".',
      hints: ['Faça grupos de 3 até não caber mais nenhum. O que fica solto é o resto.'],
      rever: 'No vídeo: o resto precisa ser menor que o grupo, senão cabe mais um grupo.',
      config: {
        mechanic: 'aula_inv_restos',
        momento: 1,
        divisor: 3,
        pecas: 16,
        plano: ['Grupos de 3', 'Ver a sobra', 'Registrar'],
        tema: TEMA_B,
        previsao: {
          pergunta: '16 em grupos de 3: vai sobrar alguma peça?',
          opcoes: ['Sobra', 'Não sobra'],
        },
        porque: {
          pergunta: 'Por que o resto é 1, e não 4?',
          itens: [
            'O resto é menor que 3: com 4, ainda cabe um grupo.',
            'Porque 16 é par.',
            'Porque o resto é sempre 1.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_inv_restos',
        resto: 1,
        quociente: 5,
        registro: [
          {
            certo: 5,
            erros: [{ valor: 4, fala: 'Com 4 sobrando, ainda cabe um grupo de 3.' }],
            outro: 'Conte as bandejas cheias.',
          },
          {
            certo: 1,
            erros: [{ valor: 0, fala: 'Ainda tem peça fora das bandejas. Olhe a sobra.' }],
            outro: 'Conte as peças que ficaram fora das bandejas.',
          },
        ],
        grande: 'O resto é sempre menor que 3. Com {n} soltas, ainda cabe um grupo.',
        realce: [
          { lacuna: 0, valor: 4, marca: 'sobra' },
          { lacuna: 1, valor: 0, marca: 'sobra' },
          { lacuna: 1, marca: 'sobra' },
        ],
        explanation: OK_05,
        previsao: 0,
        porque: {
          certo: 0,
          falas: [
            OK_05,
            'Par fala de grupos de 2. Aqui os grupos são de 3.',
            'O resto muda: 17 em grupos de 3 sobra 2.',
          ],
        },
      },
    },
    {
      prompt: 'Os cartões deixam resto 2 por 5. Toque num deles e veja a máquina.',
      hints: ['Toque num cartão e veja onde o ponteiro para. Depois teste outro.'],
      rever: 'No vídeo: os grupos inteiros continuam grupos inteiros, então só o resto importa.',
      config: {
        mechanic: 'aula_inv_restos',
        momento: 2,
        divisor: 5,
        cartoes: [7, 12, 17],
        vezes: 3,
        mais: 1,
        plano: ['Testar um número', 'Testar outro', 'Concluir'],
        tema: TEMA_B,
        previsao: {
          pergunta: 'Um número deixa resto 2 por 5. O triplo mais 1 deixa que resto?',
          opcoes: ['Sempre o mesmo', 'Depende do número'],
        },
        porque: {
          pergunta: 'Por que dá sempre 2?',
          itens: [
            'Porque testei dois números e deu 2.',
            'Só o resto importa: 3 × 2 + 1 = 7, e 7 deixa resto 2.',
            'Porque 22 termina em 2.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_inv_restos',
        resto: 2,
        registro: [
          { certo: 2, outro: 'Olhe a casa onde o ponteiro parou.' },
          { certo: 2, outro: 'Olhe a casa onde o ponteiro parou.' },
          { certo: 2, outro: 'Nos dois testes o ponteiro parou na mesma casa. Qual?' },
        ],
        grande: 'O resto por 5 vai de 0 a 4.',
        voltas: '{n} são as voltas completas. O resto é onde o ponteiro parou.',
        realce: [
          { lacuna: 0, marca: 'ponteiro' },
          { lacuna: 1, marca: 'ponteiro' },
        ],
        explanation: FIM_05,
        previsao: 0,
        porque: {
          certo: 1,
          falas: [
            'Dois testes não provam para todos. A conta com o resto prova.',
            FIM_05,
            '37 termina em 7 e também deixa resto 2.',
          ],
        },
      },
    },
  ],
  // I06 · Pares e o que sobra (nova, justificativa)
  6: [
    {
      prompt: 'Junte dois cartões: toque num e depois no outro, ou arraste um sobre o outro.',
      hints: ['Junte dois cartões e veja as bolinhas sozinhas: elas formam um par?'],
      rever: 'No vídeo: as sobras de dois ímpares formam mais um par.',
      config: {
        mechanic: 'aula_inv_paridade',
        momento: 1,
        trios: [
          [3, 5, 7],
          [1, 9, 11],
        ],
        plano: ['Juntar dois', 'Juntar o terceiro', 'Concluir'],
        tema: TEMA_B,
        previsao: {
          pergunta: 'Três ímpares podem somar um número par?',
          opcoes: ['Pode', 'Não pode'],
        },
        porque: {
          pergunta: 'Por que nunca dá par?',
          itens: [
            'Porque testei dois trios e deu ímpar.',
            'Porque 15 é ímpar.',
            'Dois ímpares fazem par; o terceiro deixa uma bolinha sem par.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_inv_paridade',
        resposta: 15,
        registro: [
          {
            certo: 15,
            erros: [
              { valor: 8, fala: '8 é a soma de só dois cartões. Falta o terceiro.' },
              { valor: 10, fala: '10 é a soma de só dois cartões. Falta o terceiro.' },
              { valor: 12, fala: '12 é a soma de só dois cartões. Falta o terceiro.' },
            ],
            outro: 'Conte de novo: 3 + 5 dá 8, mais 7.',
          },
        ],
        explanation: OK_06,
        previsao: 1,
        porque: {
          certo: 2,
          falas: [
            'Testes ajudam, mas não provam. A bolinha que sobra explica.',
            '15 é um caso. Precisa valer para quaisquer três ímpares.',
            OK_06,
          ],
        },
      },
    },
    {
      prompt: 'Toque numa casa para pôr um dominó. "Girar" deixa o dominó deitado ou em pé.',
      hints: ['Ponha dominós. Depois conte as casas: 25, de 2 em 2.'],
      rever: 'No vídeo: cada dominó cobre duas casas, então um número ímpar de casas nunca fecha.',
      config: {
        mechanic: 'aula_inv_paridade',
        momento: 2,
        lado: 5,
        plano: ['Pôr dominós', 'Contar as casas'],
        tema: TEMA_B,
        previsao: {
          pergunta: 'Dá para cobrir o tabuleiro 5×5 com dominós?',
          opcoes: ['Dá', 'Não dá'],
        },
        porque: {
          pergunta: 'Por que não dá?',
          itens: [
            'São 25 casas e cada dominó cobre 2: sempre sobra uma.',
            'Porque eu tentei e não consegui.',
            'Porque o tabuleiro é quadrado.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_inv_paridade',
        resposta: 1,
        registro: [
          {
            certo: 1,
            erros: [
              { valor: 0, fala: '25 é ímpar: de 2 em 2, não fecha. Olhe a casa 25.' },
              {
                valor: 12,
                fala: '12 são os dominós que cabem. A pergunta é quantas casas sobram.',
              },
            ],
            outro: 'Se sobram {n}, ainda cabe mais um dominó.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 0, marca: 'sobra' },
          { lacuna: 0, valor: 12, marca: 'sobra' },
          { lacuna: 0, marca: 'sobra' },
        ],
        explanation: FIM_06,
        previsao: 1,
        porque: {
          certo: 0,
          falas: [
            FIM_06,
            'Não conseguir não prova. A conta das casas prova.',
            'Um 4×4 também é quadrado e dá para cobrir.',
          ],
        },
      },
    },
  ],
  // I07 · Os sinais que coincidem (nova, MMC)
  7: [
    {
      prompt: 'O sino A toca a cada 12 s e o apito B a cada 18 s. Toque em +12 s para marcar A.',
      hints: ['Marque os toques de A e de B. Onde as duas trilhas tocam juntas?'],
      rever: 'No vídeo: o primeiro encontro é o menor número que está nas duas listas.',
      config: {
        mechanic: 'aula_inv_sinais',
        momento: 1,
        a: 12,
        b: 18,
        ate: 72,
        marca: 6,
        brilho: true,
        multiplos: true,
        plano: ['Toques de A', 'Toques de B', 'O primeiro encontro'],
        tema: TEMA_B,
        previsao: {
          pergunta:
            'Um sinal toca a cada 12 s e o outro a cada 18 s. Coincidem de novo antes de 1 minuto?',
          opcoes: ['Antes', 'Depois'],
        },
        porque: {
          pergunta: 'Por que 36?',
          itens: [
            'Porque 12 + 18 = 30, quase 36.',
            'É o menor número que está nas duas listas de toques.',
            'Porque 12 × 18 = 36.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_inv_sinais',
        encontro: 36,
        registro: [
          {
            certo: 36,
            erros: [{ valor: 48, fala: '48 vem depois. Qual vem logo depois de 24?' }],
            outro: 'A toca a cada 12 s: some 12 ao 24.',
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
        toques: {
          ambos: '{n} também é encontro, mas antes já tocaram juntos.',
          soA: 'Aos {n} s só um sinal toca.',
          soB: 'Aos {n} s só um sinal toca.',
        },
        realce: [
          { lacuna: 0, valor: 48, marca: 'trilha-a' },
          { lacuna: 0, marca: 'trilha-a' },
        ],
        explanation: OK_07,
        previsao: 0,
        porque: {
          certo: 1,
          falas: [
            'Somar não dá o encontro: 30 não é múltiplo de 12.',
            OK_07,
            '12 × 18 = 216. 36 é o primeiro múltiplo comum.',
          ],
        },
      },
    },
    {
      prompt: 'Agora 16 s e 24 s, sem o registro do meio. Marque os toques de A.',
      hints: ['Marque as duas trilhas e procure o primeiro número que está nas duas.'],
      rever: 'No vídeo: o produto também é um encontro, mas nem sempre é o primeiro.',
      config: {
        mechanic: 'aula_inv_sinais',
        momento: 2,
        a: 16,
        b: 24,
        ate: 96,
        marca: 8,
        brilho: false,
        multiplos: false,
        plano: ['Toques de A', 'Toques de B', 'O primeiro encontro'],
        tema: TEMA_B,
        previsao: {
          pergunta: '16 e 24. Vão coincidir antes de 16 × 24 segundos?',
          opcoes: ['Antes', 'Só em 16 × 24'],
        },
        porque: {
          pergunta: 'Por que 48, e não 384?',
          itens: [
            'Porque 384 é grande demais para um sinal.',
            'Porque 16 + 24 + 8 = 48.',
            '48 já está nas duas listas; 384 é um encontro mais tarde.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_inv_sinais',
        encontro: 48,
        registro: [
          {
            certo: 48,
            erros: [
              { valor: 384, fala: 'Também é encontro, mas antes já tocaram juntos.' },
              { valor: 8, fala: 'Aos 8 s nenhum sinal toca.' },
              { valor: 24, fala: 'A toca aos 16, 32, 48: não toca aos 24.' },
              { valor: 40, fala: 'Somar não dá o encontro: A não toca aos 40.' },
            ],
            outro: 'Compare as marcas: quando as duas trilhas tocam?',
          },
        ],
        toques: {
          ambos: 'Também é encontro, mas antes já tocaram juntos.',
          soA: 'A toca aos {n}, mas B não: B toca aos 24, 48, 72.',
          soB: 'B toca aos {n}, mas A não: A toca aos 16, 32, 48.',
        },
        explanation: FIM_07,
        previsao: 0,
        porque: {
          certo: 2,
          falas: [
            'Tamanho não decide: aos 384 também coincidem, mas antes já coincidiram.',
            'Somar não explica. Olhe as duas listas.',
            FIM_07,
          ],
        },
      },
    },
  ],
  // I08 · Duas barras (nova; o mesmo brinquedo do I21)
  8: [
    {
      prompt:
        'Juntos são 7; o maior tem o pedaço 3 a mais. Tire o pedaço: arraste, toque nele ou no botão.',
      hints: ['Tire o pedaço da diferença. As duas barras que sobram são iguais.'],
      rever: 'No vídeo: tire a diferença, reparta o resto e devolva a diferença ao maior.',
      config: {
        mechanic: 'aula_inv_barras',
        momento: 1,
        soma: 7,
        diferenca: 3,
        plano: PLANO_BARRAS_1,
        tema: TEMA_B,
        previsao: {
          pergunta: 'Soma 7, diferença 3. O maior passa da metade de 7?',
          opcoes: ['Passa', 'Não passa'],
        },
        porque: {
          pergunta: 'Por que tirar o 3 primeiro?',
          itens: [
            'Sem a diferença, as duas barras ficam iguais e dá para repartir.',
            'Porque 7 − 3 já dá o maior.',
            'Porque 3 é o menor.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_inv_barras',
        maior: 5,
        registro: [
          {
            certo: 4,
            erros: [{ valor: 10, fala: 'Tire o pedaço: 7 menos 3, não mais.' }],
            outro: 'Tire a diferença da soma: 7 menos o pedaço.',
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
        realce: [
          { lacuna: 0, valor: 10, marca: 'pedaco' },
          { lacuna: 0, marca: 'chave' },
          { lacuna: 1, valor: 4, marca: 'iguais' },
          { lacuna: 1, marca: 'iguais' },
          { lacuna: 2, valor: 2, marca: 'pedaco' },
          { lacuna: 2, valor: 3, marca: 'iguais' },
        ],
        explanation: OK_08,
        previsao: 0,
        porque: {
          certo: 0,
          falas: [
            OK_08,
            '7 − 3 = 4 são as duas barras iguais juntas.',
            '3 é a diferença. O menor é a barra repartida: 2.',
          ],
        },
      },
    },
    {
      prompt:
        'Agora somam 8 e a diferença é 0. Toque em “Comparar barras” e descubra quanto vale cada uma.',
      hints: ['Sem diferença, as duas barras são iguais: reparta a soma.'],
      rever: 'No vídeo: confira as duas condições, a soma e a diferença.',
      config: {
        mechanic: 'aula_inv_barras',
        momento: 2,
        soma: 8,
        diferenca: 0,
        plano: PLANO_BARRAS_IGUAIS,
        tema: TEMA_B,
        previsao: {
          pergunta: 'Diferença 0: os dois números são iguais?',
          opcoes: ['Iguais', 'Diferentes'],
        },
        porque: {
          pergunta: 'Por que cada barra vale 4?',
          itens: [
            'O maior é sempre a metade da soma.',
            'Diferença 0 quer dizer números iguais: 8 ÷ 2 = 4.',
            'Porque cada barra vale a soma inteira.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_inv_barras',
        maior: 4,
        registro: [
          {
            certo: 4,
            erros: [
              { valor: 8, fala: '8 é a soma dos dois.' },
              { valor: 0, fala: '0 é a diferença.' },
            ],
            outro: 'Reparta a soma entre as duas barras iguais.',
          },
        ],
        realce: [{ lacuna: 0, marca: 'iguais' }],
        explanation: FIM_08,
        previsao: 0,
        porque: {
          certo: 1,
          falas: [
            'Só com diferença 0. Com soma 7 e diferença 3, deu 5.',
            FIM_08,
            '8 é a soma dos dois juntos.',
          ],
        },
      },
    },
  ],
  // I21 · Soma e diferença (nova; o brinquedo de barras do I08)
  21: [
    {
      prompt:
        'Juntos são 11; o maior tem o pedaço 1 a mais. Tire o pedaço: arraste, toque nele ou no botão.',
      hints: ['Tire o pedaço da diferença. As duas barras que sobram são iguais.'],
      rever: 'No vídeo: tire a diferença primeiro, e as duas barras ficam iguais.',
      config: {
        mechanic: 'aula_inv_barras',
        momento: 1,
        soma: 11,
        diferenca: 1,
        plano: PLANO_BARRAS_1,
        tema: TEMA_F,
        previsao: {
          pergunta: 'Soma 11, diferença 1: os dois números são quase iguais?',
          opcoes: ['Quase iguais', 'Bem diferentes'],
        },
        porque: {
          pergunta: 'Por que o maior é 6?',
          itens: [
            'Sem a diferença sobram 10, 5 em cada; o maior tem 1 a mais: 6.',
            'Porque 11 ÷ 2 = 5,5, e arredonda.',
            'Porque 6 + 6 = 12, quase 11.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_inv_barras',
        maior: 6,
        registro: [
          {
            certo: 10,
            erros: [{ valor: 12, fala: 'Tire o pedaço: 11 menos 1, não mais.' }],
            outro: 'Tire a diferença da soma: 11 menos o pedaço.',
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
        realce: [
          { lacuna: 0, valor: 12, marca: 'pedaco' },
          { lacuna: 0, marca: 'chave' },
          { lacuna: 1, marca: 'iguais' },
          { lacuna: 2, valor: 5, marca: 'pedaco' },
          { lacuna: 2, valor: 1, marca: 'iguais' },
        ],
        explanation: OK_21,
        previsao: 0,
        porque: {
          certo: 0,
          falas: [
            OK_21,
            'Não se arredonda: o maior é 5 + 1, exato.',
            'Os dois não são iguais: 6 + 5 = 11 e 6 − 5 = 1.',
          ],
        },
      },
    },
    {
      prompt: 'Agora somam 14 e a diferença é 4. Tire o pedaço e descubra o maior.',
      hints: ['Tire o pedaço, reparta o resto e junte o pedaço ao maior.'],
      rever:
        'No vídeo: depois de repartir, devolva a diferença ao maior. Confira as duas condições.',
      config: {
        mechanic: 'aula_inv_barras',
        momento: 2,
        soma: 14,
        diferenca: 4,
        plano: PLANO_BARRAS_DIFERENTES,
        tema: TEMA_F,
        previsao: {
          pergunta: 'Soma 14, diferença 4. O maior passa de 7?',
          opcoes: ['Passa', 'Não passa'],
        },
        porque: {
          pergunta: 'Por que 9?',
          itens: [
            'Porque 14 − 4 = 10, quase 9.',
            '14 − 4 = 10, 5 em cada; o maior é 5 + 4 = 9.',
            'Porque basta somar a diferença inteira à metade de 14.',
          ],
        },
      },
      solution: {
        mechanic: 'aula_inv_barras',
        maior: 9,
        registro: [
          {
            certo: 9,
            erros: [
              {
                valor: 7,
                fala: '7 é a metade da soma; o maior tem 4 a mais que o menor.',
              },
              { valor: 10, fala: '10 são as duas barras iguais juntas.' },
              { valor: 5, fala: '5 é o menor.' },
              { valor: 14, fala: '14 é a soma dos dois.' },
              { valor: 4, fala: '4 é a diferença, o pedaço.' },
            ],
            outro: 'Reparta as barras iguais e junte o pedaço ao maior.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 7, marca: 'pedaco' },
          { lacuna: 0, valor: 10, marca: 'iguais' },
          { lacuna: 0, valor: 5, marca: 'pedaco' },
          { lacuna: 0, valor: 4, marca: 'pedaco' },
          { lacuna: 0, marca: 'iguais' },
        ],
        explanation: FIM_21,
        previsao: 0,
        porque: {
          certo: 1,
          falas: [
            '10 são as duas barras iguais; cada uma tem 5.',
            FIM_21,
            'A metade é 7. Se um ganha 2 e o outro perde 2, a diferença já é 4.',
          ],
        },
      },
    },
  ],
}
