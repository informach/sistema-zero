import type { AulasFaiscaDoGrupo } from './aulas-tipos'

/**
 * Os dois momentos de cada aula do grupo 3 do curso do Construtor (aulas 11–15), com as falas, os
 * números e os porquês dos protótipos `C11-Mediana` … `C15-Caixas` (canvas de 18/12/2026). O
 * `prompt` é a primeira fala do Zappy no momento; `hints`, as dicas; `rever`, a frase do vídeo;
 * `explanation`, a fala da festa. O plano (`plano`) e o tema (`tema`, o roxo do tema C) estão em
 * todas as configs.
 */
const TEMA = '#6637ca'

const PONTA = 'Essa é uma ponta. A mediana fica no meio.'
const MEDIANA_OUTRO = 'A mediana é uma das medidas: a do meio, com a fila em ordem.'
const METRO_10 = '1 m tem 100 cm, não 10.'
const METRO_1000 = '1 m tem 100 cm, não 1000.'
const METRO_CM = 'Isso está em centímetros. A pergunta pede metros.'
const BASE_480 = 'Os 25% são do novo valor, 480, não de 400.'

export const K3_AULAS: AulasFaiscaDoGrupo = {
  11: [
    {
      prompt: 'As medidas são 9, 2 e 4. Ponha as barras em ordem: a menor à esquerda.',
      hints: [
        'A menor vai à esquerda e a maior à direita.',
        'Toque numa barra e depois no lugar dela.',
      ],
      rever: 'No vídeo: as medidas são 2, 4 e 9. Em ordem, a mediana é a central.',
      config: {
        mechanic: 'aula_con_mediana',
        momento: 1,
        medidas: [9, 2, 4],
        lacunas: ['ordem', 'mediana'],
        plano: ['Pôr em ordem', 'Achar a do meio'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_mediana',
        registro: [
          { certo: 4, outro: 'Olhe as barras em ordem: qual fica entre o 2 e o 9?' },
          {
            certo: 4,
            erros: [
              { valor: 5, fala: '5 é a média, a conta dividida. A mediana é a do meio, em ordem.' },
              { valor: 2, fala: PONTA },
              { valor: 9, fala: PONTA },
            ],
            outro: MEDIANA_OUTRO,
          },
        ],
        falas: [
          'As medidas são 9, 2 e 4. Ponha as barras em ordem: a menor à esquerda.',
          'Em ordem! Complete o registro: 2, quanto, 9?',
          'Isso: 2, 4, 9. E qual é a do meio?',
        ],
        maior: 'Essa é maior que a do lado. Ela vai mais para a direita.',
        menor: 'Essa é menor que a do lado. Ela vai mais para a esquerda.',
        explanation: 'Isso! Em ordem, 2, 4, 9. A mediana é 4, a do meio.',
      },
    },
    {
      prompt: 'Agora 11, 4 e 6. Qual é a mediana? Ponha em ordem e digite.',
      hints: [
        'Ponha em ordem antes de achar o meio.',
        'A mediana é a do meio, com a fila em ordem.',
      ],
      rever: 'No vídeo: ponha os valores em ordem; a mediana é o valor central.',
      config: {
        mechanic: 'aula_con_mediana',
        momento: 2,
        medidas: [11, 4, 6],
        lacunas: ['mediana'],
        plano: ['Pôr em ordem', 'Achar a do meio'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_mediana',
        registro: [
          {
            certo: 6,
            erros: [
              { valor: 7, fala: '7 é a média, a conta dividida. A mediana é a do meio, em ordem.' },
              { valor: 4, fala: PONTA },
              { valor: 11, fala: PONTA },
            ],
            outro: MEDIANA_OUTRO,
          },
        ],
        falas: [
          'Agora 11, 4 e 6. Qual é a mediana? Ponha em ordem e digite.',
          'Em ordem! Qual é a mediana? Use o teclado.',
        ],
        desordem: '{n} está no meio da fila de antes. Primeiro ponha em ordem.',
        explanation: 'Isso! Em ordem, 4, 6, 11. A mediana é 6.',
      },
    },
  ],
  12: [
    {
      prompt: 'Comece pelo plano: toque na placa e leia a regra.',
      hints: [
        'Leia a regra: ela fala de todo triângulo.',
        'O cartão é um triângulo. O que a regra diz dele?',
      ],
      rever:
        'No vídeo: todos os triangulares são listrados. Um cartão é triangular: ele é listrado.',
      config: {
        mechanic: 'aula_con_pistas',
        momento: 1,
        regra: { forma: 'triangulo', pintura: 'listrado' },
        cartao: 'triangulo',
        plano: ['Ler a regra', 'Olhar o cartão', 'Concluir'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_pistas',
        falas: [
          'Comece pelo plano: toque na placa e leia a regra.',
          'A regra: todo triângulo é listrado. Agora toque no cartão.',
          'O cartão é um triângulo. Como ele é por dentro?',
          'Isso! Agora complete o registro: leve o desenho certo para a lacuna.',
        ],
        conclusao: {
          certa: 'listrado',
          erros: [
            { valor: 'liso', fala: 'Liso não pode: a regra vale para todo triângulo.' },
            {
              valor: 'nao',
              fala: 'Dá para saber, sim. A regra garante: todo triângulo é listrado.',
            },
          ],
        },
        desenho: {
          certa: 'listrado',
          erros: [
            {
              valor: 'liso',
              fala: 'Liso não pode: o cartão é triângulo, e todo triângulo é listrado.',
            },
          ],
        },
        explanation: 'Isso! A regra vale para todo triângulo: esse cartão é listrado.',
      },
    },
    {
      prompt: 'Um cartão é listrado. Precisa ser triângulo? Monte cartões e teste a regra.',
      hints: [
        'Monte cartões listrados de várias formas e veja a tabela.',
        'Procure um cartão listrado que respeite a regra sem ser triângulo.',
      ],
      rever: 'No vídeo: confira cada pista sem trocar possível por necessário.',
      config: {
        mechanic: 'aula_con_pistas',
        momento: 2,
        regra: { forma: 'triangulo', pintura: 'listrado' },
        plano: ['Montar cartões', 'Conferir a regra', 'Responder'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_pistas',
        falas: [
          'Um cartão é listrado. Precisa ser triângulo? Monte cartões e teste a regra.',
          'Precisa ser triângulo?',
        ],
        resposta: {
          certa: 'nao',
          erros: [{ valor: 'sim', fala: 'Olhe a tabela: tem um listrado que não é triângulo.' }],
        },
        dica: 'Teste outras formas listradas.',
        explanation: 'Não precisa! Um listrado pode ser de outra forma e respeitar a regra.',
      },
    },
  ],
  13: [
    {
      prompt: 'A barra toda é 100% = 200. Aumente 20%: toque nas colunas novas.',
      hints: [
        'Cada coluna da barra é 10% de 200.',
        'Depois do aumento, a nova barra é o novo valor: tire um quarto dela.',
      ],
      rever: 'No vídeo: 200 vezes 1,2 vezes 0,75 é igual a 180.',
      config: {
        mechanic: 'aula_con_porcento',
        momento: 1,
        base: 200,
        aumento: 20,
        desconto: 25,
        lacunas: [2, 3, 2, 3],
        plano: ['Aumentar 20%', 'Nova base', 'Tirar 25%'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_porcento',
        registro: [
          {
            certo: 40,
            erros: [{ valor: 20, fala: '20 é 10%, uma coluna só. 20% são duas colunas.' }],
            outro: 'Cada coluna é 10% de 200. Quanto valem duas?',
          },
          { certo: 240, outro: 'Confira: 200 mais os 40 do aumento.' },
          {
            certo: 60,
            erros: [{ valor: 50, fala: 'Os 25% são do novo valor, 240.' }],
            outro: '25% é um quarto: reparta 240 em 4 partes iguais.',
          },
          { certo: 180, outro: 'Confira: 240 menos os 60 que saíram.' },
        ],
        falas: [
          'A barra toda é 100% = 200. Aumente 20%: toque nas colunas novas.',
          'Duas colunas novas: 20%. Quanto é 20% de 200? Use o teclado.',
          'Isso: 20% de 200 é 40. Agora 200 + 40.',
          '200 aumentou para 240. A base mudou: toque em Nova barra.',
          'Agora 100% são 240. Tire 25%, um quarto: toque num quarto da barra.',
          'Você tirou um quarto. Quanto é 25% de 240?',
          'Isso: um quarto de 240 é 60. Agora 240 − 60.',
        ],
        explanation: 'Isso! 200 virou 240, e 25% de 240 é 60: sobram 180.',
      },
    },
    {
      prompt: 'Agora 400 aumenta 20% e depois perde 25% do novo valor. Use a barra.',
      hints: [
        'Primeiro aumente, depois faça a nova barra e tire um quarto dela.',
        'Os 25% são do novo valor, não de 400.',
      ],
      rever: 'No vídeo: em mudanças sucessivas, a segunda taxa usa o novo valor.',
      config: {
        mechanic: 'aula_con_porcento',
        momento: 2,
        base: 400,
        aumento: 20,
        desconto: 25,
        lacunas: [3],
        plano: ['Aumentar 20%', 'Nova base', 'Tirar 25%'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_porcento',
        registro: [
          {
            certo: 360,
            erros: [
              { valor: 380, fala: BASE_480 },
              { valor: 300, fala: BASE_480 },
              { valor: 400, fala: 'Aumentar 20% e tirar 25% não se anulam.' },
              { valor: 480, fala: 'Esse é depois do aumento. Falta tirar 25%.' },
            ],
            outro: 'Confira: 20% de 400 a mais, depois tire um quarto do novo valor.',
          },
        ],
        falas: [
          'Agora 400 aumenta 20% e depois perde 25% do novo valor. Use a barra.',
          'Duas colunas: 20% a mais. Agora a base mudou: toque em Nova barra.',
          'A barra nova é o novo valor. Tire 25%, um quarto: toque num quarto.',
          'Agora digite o resultado: quanto ficou?',
        ],
        explanation: 'Isso! 400 virou 480, e um quarto de 480 é 120: dá 360.',
      },
    },
  ],
  14: [
    {
      prompt: 'Escala 1 : 2000. Leve a régua até o começo do segmento, ou toque nela.',
      hints: [
        'Ponha o 0 da régua no começo do segmento.',
        'Cada cm do mapa vale 2000 cm de verdade. E 100 cm = 1 m.',
      ],
      rever: 'No vídeo: 3 vezes 2000 cm é igual a 6000 cm, que é igual a 60 m.',
      config: {
        mechanic: 'aula_con_escala',
        momento: 1,
        escala: 2000,
        cm: 3,
        cartas: [2, 3, 4],
        lacunas: [4, 4],
        plano: ['Medir no mapa', 'Cada cm vale 2000', 'Passar a metros'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_escala',
        medida: {
          certo: 3,
          erros: [
            { valor: 2, fala: 'O segmento passa do 2. Olhe na régua onde ele termina.' },
            { valor: 4, fala: 'O segmento termina antes do 4. Olhe na régua.' },
          ],
        },
        registro: [
          { certo: 6000, outro: 'Olhe o contador: três cm de 2000 cm cada.' },
          {
            certo: 60,
            erros: [
              { valor: 6000, fala: METRO_CM },
              { valor: 600, fala: METRO_10 },
              { valor: 6, fala: METRO_1000 },
            ],
            outro: 'Cada 100 cm é 1 m. Quantos 100 cabem em 6000?',
          },
        ],
        falas: [
          'Escala 1 : 2000. Leve a régua até o começo do segmento, ou toque nela.',
          'O 0 está no começo. Quanto mede o segmento no mapa?',
          'Isso: 3 cm. Cada cm do mapa vale 2000 cm de verdade. Toque em cada cm.',
          'Três cm: complete o registro. 3 × 2000 é igual a quanto?',
          'Isso: 6000 cm. Agora passe para metros: 100 cm = 1 m.',
        ],
        explanation: 'Isso! 3 × 2000 cm = 6000 cm, que são 60 m.',
      },
    },
    {
      prompt: 'Agora a escala é 1 : 4000. Meça o segmento com a régua.',
      hints: [
        'Meça, conte os cm e passe para metros: 100 cm = 1 m.',
        'Com 1 : 4000, cada cm do mapa vale 4000 cm de verdade.',
      ],
      rever: 'No vídeo: mantenha as grandezas e a unidade identificadas.',
      config: {
        mechanic: 'aula_con_escala',
        momento: 2,
        escala: 4000,
        cm: 3,
        cartas: [2, 3, 4],
        lacunas: [5],
        plano: ['Medir no mapa', 'Cada cm vale 4000', 'Passar a metros'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_escala',
        medida: {
          certo: 3,
          erros: [
            { valor: 2, fala: 'O segmento passa do 2. Olhe na régua onde ele termina.' },
            { valor: 4, fala: 'O segmento termina antes do 4. Olhe na régua.' },
          ],
        },
        registro: [
          {
            certo: 120,
            erros: [
              { valor: 12000, fala: METRO_CM },
              { valor: 1200, fala: METRO_10 },
              { valor: 12, fala: METRO_1000 },
            ],
            outro: 'Cada 100 cm é 1 m. Quantos 100 cabem em 12000?',
          },
        ],
        falas: [
          'Agora a escala é 1 : 4000. Meça o segmento com a régua.',
          'O 0 está no começo. Quanto mede o segmento no mapa?',
          'Isso: 3 cm. Cada cm do mapa vale 4000 cm de verdade. Toque em cada cm.',
          'Agora passe para metros: 100 cm = 1 m. Quantos metros?',
        ],
        explanation: 'Isso! 3 × 4000 cm = 12000 cm, que são 120 m.',
      },
    },
  ],
  15: [
    {
      prompt: 'Quantas peças garantem 4 numa caixa? Monte o pior caso: 3 em cada.',
      hints: [
        'Espalhe: ponha nas caixas por igual, sem deixar 4 numa.',
        'Toque numa caixa para pôr a próxima peça.',
      ],
      rever: 'No vídeo: sem quatro, cabem no máximo três por caixa: 6; mais uma garante quatro.',
      config: {
        mechanic: 'aula_con_caixas',
        momento: 1,
        caixas: 2,
        limite: 3,
        pecas: 8,
        lacunas: [1, 1],
        plano: ['Pior caso: 3 em cada', 'Mais uma', 'Contar'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_caixas',
        espalhar: 'Com 4 numa caixa ficou fácil. Espalhe.',
        registro: [
          { certo: 6, outro: 'Conte as peças nas duas caixas: 3 e 3.' },
          {
            certo: 7,
            erros: [{ valor: 6, fala: 'Com 6 dá para não ter 4. Conte a peça a mais.' }],
            outro: 'Some a peça que fez 4: 6 mais 1.',
          },
        ],
        falas: [
          'Quantas peças garantem 4 numa caixa? Monte o pior caso: 3 em cada.',
          '3 em cada: é o pior caso. Complete o registro: 3 + 3 é quanto?',
          '6 peças e ainda nenhuma caixa com 4. Ponha mais uma.',
          'Mais uma fez 4 numa caixa! Complete: 6 + 1 é quanto?',
        ],
        explanation: 'Isso! No pior caso, 3 em cada: 6. Mais uma garante 4: 7.',
      },
    },
    {
      prompt: 'Agora 4 caixas. Pior caso: ponha sem deixar 4 numa. Toque na caixa para pôr.',
      hints: [
        'Encha todas as caixas por igual, uma de cada vez.',
        'Com todas com 3, o que faz a próxima peça?',
      ],
      rever: 'No vídeo: para garantir, pense no pior caso: espalhe o máximo.',
      config: {
        mechanic: 'aula_con_caixas',
        momento: 2,
        caixas: 4,
        limite: 3,
        pecas: 16,
        lacunas: [2],
        plano: ['Pior caso: 3 em cada', 'Mais uma', 'Contar'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_caixas',
        espalhar: 'Com 4 numa caixa ficou fácil. Espalhe.',
        registro: [
          {
            certo: 13,
            erros: [
              { valor: 12, fala: 'Com 12 todas ficam com 3.' },
              { valor: 16, fala: '16 é 4 em todas. Basta uma caixa com 4.' },
              { valor: 4, fala: '4 é numa caixa só, se tiver sorte. Garantir é no pior caso.' },
            ],
            outro: 'Conte as peças postas: o pior caso e mais uma.',
          },
        ],
        falas: [
          'Agora 4 caixas. Pior caso: ponha sem deixar 4 numa. Toque na caixa para pôr.',
          'Todas com 3: é o pior caso. E a próxima peça?',
          'Com mais uma, uma caixa ficou com 4! Quantas peças garantem 4?',
        ],
        explanation: 'Isso! Com 12, todas podem ficar com 3. Com 13, alguma fica com 4.',
      },
    },
  ],
}
