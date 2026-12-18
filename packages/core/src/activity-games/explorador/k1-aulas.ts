import type { AulasFaiscaDoGrupo } from './aulas-tipos'

/**
 * Os dois momentos de cada aula do grupo 1 do curso do Construtor (aulas 1–5), com as falas, os
 * números e os porquês dos protótipos do canvas de 18/12/2026: `C01-Casas`, `C02-Duracao`,
 * `C03-Ciclo`, `C04-Fracoes` e `C05-Balanca` (`gen-aulas-con/c01.py` … `c05.py`). O `prompt` é a
 * primeira fala do Zappy no momento; `hints`, a dica do momento; `rever`, a frase do vídeo; a
 * `explanation` da solução, a fala da festa.
 */
const TEMA = '#1b5cf3'

export const K1_AULAS: AulasFaiscaDoGrupo = {
  // C01 · As casas do número (base E01)
  1: [
    {
      prompt: 'Forme o maior número com 0, 3 e 4. Siga o plano: comece pela centena.',
      hints: [
        'A casa das centenas vale mais: comece por ela, com o maior cartão.',
        'Toque num cartão e depois na casa.',
      ],
      rever: 'No vídeo: a maior ordem recebe 4, depois 3; zero fica na unidade. O maior é 430.',
      config: {
        mechanic: 'aula_con_casas',
        momento: 1,
        cartas: [3, 0, 4],
        lacunas: [3],
        plano: ['Maior na centena', 'Depois a dezena', 'Ler o número'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_casas',
        numero: 430,
        registro: [
          {
            certo: 430,
            erros: [
              {
                valor: 7,
                fala: '4 + 3 + 0 soma os algarismos. Cada um vale pela casa: 400, 30 e 0.',
              },
              { valor: 403, fala: 'Leia na ordem das casas: centena, dezena, unidade.' },
              { valor: 340, fala: 'Leia na ordem das casas: centena, dezena, unidade.' },
              { valor: 304, fala: 'Leia na ordem das casas: centena, dezena, unidade.' },
              { valor: 34, fala: 'Leia na ordem das casas: centena, dezena, unidade.' },
              { valor: 43, fala: 'Leia na ordem das casas: centena, dezena, unidade.' },
            ],
            outro: 'Confira: 400 mais 30 mais 0.',
          },
        ],
        explanation: 'Isso! 400 + 30 + 0 = 430, o maior número com 0, 3 e 4.',
      },
    },
    {
      prompt: 'Agora sem registro: forme o maior número com 0, 4 e 5.',
      hints: [
        'Siga o plano: o maior cartão na centena, depois a dezena.',
        'Toque num cartão e depois na casa.',
      ],
      rever: 'No vídeo: relacione cada algarismo ao valor da casa que ele ocupa.',
      config: {
        mechanic: 'aula_con_casas',
        momento: 2,
        cartas: [4, 0, 5],
        plano: ['Maior na centena', 'Depois a dezena', 'Ler o número'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_casas',
        numero: 540,
        explanation: '540 é o maior. A maior casa ficou com o maior cartão.',
      },
    },
  ],
  // C02 · Quanto dura? (nova)
  2: [
    {
      prompt: 'A sessão começa às 8h20 e termina às 10h10. Ande pela linha até a bandeira.',
      hints: ['Ande de 10 em 10 até as 9h. Depois use o +1 hora.'],
      rever: 'No vídeo: das 8h20 às 9h são 40 minutos; mais 70 até 10h10: 110.',
      config: {
        mechanic: 'aula_con_duracao',
        momento: 1,
        hora: 8,
        inicio: 20,
        fim: 130,
        ate: 150,
        trechos: true,
        lacunas: [3],
        plano: ['Até a hora cheia', 'Horas inteiras', 'Minutos que faltam'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_duracao',
        minutos: 110,
        registro: [
          {
            certo: 110,
            erros: [{ valor: 190, fala: 'Isso conta a hora como 100 minutos. Uma hora tem 60.' }],
            outro: 'Some os três trechos da linha.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 190, marca: 'hora' },
          { lacuna: 0, marca: 'trechos' },
        ],
        explanation: 'Isso! 40 + 60 + 10 = 110 minutos, de 8h20 até 10h10.',
      },
    },
    {
      prompt: 'Agora começa às 8h30 e termina às 10h10. Ande e depois digite o total.',
      hints: ['Primeiro chegue à hora cheia. Uma hora tem 60 minutos, não 100.'],
      rever: 'No vídeo: avance até a hora cheia, conte as horas e complete os minutos restantes.',
      config: {
        mechanic: 'aula_con_duracao',
        momento: 2,
        hora: 8,
        inicio: 30,
        fim: 130,
        ate: 150,
        trechos: false,
        lacunas: [3],
        plano: ['Até a hora cheia', 'Horas inteiras', 'Minutos que faltam'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_duracao',
        minutos: 100,
        registro: [
          {
            certo: 100,
            erros: [
              { valor: 180, fala: 'Isso conta a hora como 100 minutos. Uma hora tem 60.' },
              { valor: 110, fala: 'Esse era o outro caso. Agora começa às 8h30.' },
            ],
            outro: 'Some os três trechos da linha.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 180, marca: 'hora' },
          { lacuna: 0, valor: 110, marca: 'inicio' },
          { lacuna: 0, marca: 'trechos' },
        ],
        explanation: '100 minutos! 30 até as 9h, mais 60, mais 10.',
      },
    },
  ],
  // C03 · A posição no ciclo (base E02, momento 2)
  3: [
    {
      prompt:
        'Estrela, círculo, quadrado... Qual fica na posição 23? Primeiro toque no bloco que se repete.',
      hints: ['Pule de bloco em bloco sem passar do 23. Depois veja quantas posições sobram.'],
      rever: 'No vídeo: use o resto da posição na divisão por três. Na posição 23 fica o círculo.',
      config: {
        mechanic: 'aula_con_ciclo',
        momento: 1,
        bloco: ['estrela', 'circulo', 'quadrado'],
        mostra: 9,
        posicao: 23,
        marcado: false,
        lacunas: [1],
        plano: ['Achar o bloco', 'Pular blocos', 'Ver a sobra'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_ciclo',
        figura: 'circulo',
        registro: [
          {
            certo: 2,
            erros: [{ valor: 3, fala: 'Com 3 fecha outro bloco: chegaria ao 24.' }],
            outro: 'De 21 até 23 faltam quantas?',
          },
        ],
        realce: [
          { lacuna: 0, valor: 3, marca: 'outro' },
          { lacuna: 0, marca: 'sobra' },
        ],
        porques: [
          { figura: 'estrela', text: 'Sobra 2: é o 2º do bloco.', marca: 'sobra' },
          {
            figura: 'quadrado',
            text: 'O quadrado fecha o bloco. Sobra 2: é o 2º.',
            marca: 'sobra',
          },
        ],
        explanation: 'Isso! 23 = 7 blocos de 3 + 2. Sobra 2: o 2º do bloco é o círculo.',
      },
    },
    {
      prompt: 'Agora a posição 30. O bloco já está marcado: pule blocos e escolha o símbolo.',
      hints: ['Pule blocos até o 30. Se não sobrar nada, é o último do bloco.'],
      rever: 'No vídeo: resto zero indica o terceiro símbolo do bloco.',
      config: {
        mechanic: 'aula_con_ciclo',
        momento: 2,
        bloco: ['estrela', 'circulo', 'quadrado'],
        mostra: 9,
        posicao: 30,
        marcado: true,
        plano: ['Achar o bloco', 'Pular blocos', 'Ver a sobra'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_ciclo',
        figura: 'quadrado',
        porques: [
          {
            figura: 'estrela',
            text: 'Sobra zero: a posição 30 fecha o 10º bloco.',
            marca: 'ultimo',
          },
          { figura: 'circulo', text: 'Círculo fica no meio do bloco.', marca: 'meio' },
        ],
        explanation: 'Quadrado! Sobra zero: o 30 fecha o 10º bloco.',
      },
    },
  ],
  // C04 · A barra que se reparte (nova)
  4: [
    {
      prompt: 'A barra tem 12 peças. Use a metade: corte a barra em 2 partes iguais.',
      hints: ['Corte a barra no meio e use uma metade. Depois o resto vira o novo inteiro.'],
      rever: 'No vídeo: após usar metade, restam 6. Um terço dessas é 2; sobram 4.',
      config: {
        mechanic: 'aula_con_fracoes',
        momento: 1,
        pecas: 12,
        tesouras: true,
        lacunas: [1, 1, 1],
        plano: ['Usar a metade', 'Terço do resto', 'Contar o que sobra'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_fracoes',
        sobram: 4,
        registro: [
          { certo: 6, outro: 'Conte as peças de uma metade.' },
          {
            certo: 2,
            erros: [{ valor: 4, fala: '4 é o terço de 12. O inteiro agora é o resto: 6.' }],
            outro: 'Conte as peças da parte que você usou agora.',
          },
          {
            certo: 4,
            erros: [
              { valor: 2, fala: 'Esse é o terço que você usou. Conte as que ficaram.' },
              { valor: 6, fala: 'Falta tirar o terço que você usou.' },
            ],
            outro: 'Conte as peças que não estão cinza.',
          },
        ],
        realce: [
          { lacuna: 0, marca: 'usada' },
          { lacuna: 1, valor: 4, marca: 'resto' },
          { lacuna: 1, marca: 'terco' },
          { lacuna: 2, valor: 2, marca: 'terco' },
          { lacuna: 2, valor: 6, marca: 'terco' },
          { lacuna: 2, marca: 'sobra' },
        ],
        explanation: 'Isso! Metade de 12 é 6. Um terço de 6 é 2. Sobram 4.',
      },
    },
    {
      prompt: 'Agora são 24 peças. Use a metade, depois um terço do que restou.',
      hints: ['Primeiro a metade. Depois um terço do que restou, não das 24.'],
      rever: 'No vídeo: marque qual é o todo antes e depois de cada ação.',
      config: {
        mechanic: 'aula_con_fracoes',
        momento: 2,
        pecas: 24,
        tesouras: false,
        lacunas: [2],
        plano: ['Usar a metade', 'Terço do resto', 'Contar o que sobra'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_fracoes',
        sobram: 8,
        registro: [
          {
            certo: 8,
            erros: [
              { valor: 4, fala: 'O terço é do resto, 12 peças, não das 24.' },
              { valor: 12, fala: 'Essa é a metade. Falta usar um terço do resto.' },
            ],
            outro: 'Conte as peças que não estão cinza.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 4, marca: 'resto' },
          { lacuna: 0, valor: 12, marca: 'terco' },
          { lacuna: 0, marca: 'sobra' },
        ],
        explanation: 'Sobram 8! O terço foi do resto, 12 peças, não das 24.',
      },
    },
  ],
  // C05 · A balança (base E09)
  5: [
    {
      prompt:
        'Duas caixas iguais e 2 pequenas pesam o mesmo que 12 pequenas. Tire o mesmo dos dois lados.',
      hints: ['Tire uma pequena de um lado e uma do outro, até sobrar só as caixas.'],
      rever: 'No vídeo: retire 2: sobram 10; divida por duas peças: 5.',
      config: {
        mechanic: 'aula_con_balanca',
        momento: 1,
        quantas: 2,
        soltas: 2,
        direita: 12,
        lacunas: [2, 2],
        plano: ['Tirar dos dois lados', 'Repartir', 'Conferir'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_balanca',
        valor: 5,
        registro: [
          {
            certo: 10,
            erros: [{ valor: 14, fala: 'Tiramos 2: é menos, não mais.' }],
            outro: 'Conte as pequenas que ficaram à direita.',
          },
          {
            certo: 5,
            erros: [{ valor: 10, fala: '10 é para as duas caixas juntas.' }],
            outro: 'Reparta os 10 em 2 montes iguais.',
          },
        ],
        realce: [
          { lacuna: 0, marca: 'direita' },
          { lacuna: 1, marca: 'direita' },
        ],
        explanation: 'Isso! Tirando 2 dos dois lados, sobram 10. 10 ÷ 2 = 5: cada caixa vale 5.',
      },
    },
    {
      prompt:
        'Agora 2 caixas e 4 pequenas contra 12. Tire dos dois lados e digite quanto vale cada caixa.',
      hints: ['Tire as 4 pequenas dos dois lados. Depois reparta o que ficou em 2.'],
      rever: 'No vídeo: mostre o que os dois lados representam e preserve a equivalência.',
      config: {
        mechanic: 'aula_con_balanca',
        momento: 2,
        quantas: 2,
        soltas: 4,
        direita: 12,
        lacunas: [1],
        plano: ['Tirar dos dois lados', 'Repartir', 'Conferir'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_balanca',
        valor: 4,
        registro: [
          {
            certo: 4,
            erros: [
              { valor: 8, fala: '8 é para as duas caixas juntas.' },
              { valor: 6, fala: 'Primeiro tire as 4 unidades dos dois lados.' },
            ],
            outro: 'Confira: tire o mesmo dos dois lados e reparta.',
          },
        ],
        realce: [{ lacuna: 0, marca: 'direita' }],
        explanation: 'Isso! Tirando 4 dos dois lados, 2 caixas valem 8. Cada caixa vale 4.',
      },
    },
  ],
}
