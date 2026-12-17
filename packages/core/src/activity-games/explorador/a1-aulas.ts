import type { AulasFaiscaDoGrupo } from './aulas-tipos'

/**
 * Os dois momentos de cada aula do grupo 1 (arquivo do agente deste grupo): A01–A04, com as falas,
 * os números e os porquês dos protótipos `A01-UmLugar`, `A02-Chegou`, `A03-Iguais` e `A04-Bloco`.
 */
export const A1_AULAS: AulasFaiscaDoGrupo = {
  // A01 · Um lugar para cada peça
  1: [
    {
      prompt: 'Leve uma peça para cada lugar.',
      hints: [
        'Leve uma peça para cada lugar. Depois procure o lugar vazio.',
        'Cada lugar recebe uma peça só.',
      ],
      rever:
        'No vídeo: quatro lugares e três peças. Falta uma peça para que cada lugar receba uma.',
      config: { mechanic: 'aula_lugares', momento: 1, pecas: 3, lugares: 4 },
      solution: {
        mechanic: 'aula_lugares',
        explanation: 'Isso! Falta uma peça para cada lugar ter a sua.',
      },
    },
    {
      prompt: 'Toque em cada peça para contar. Uma vez cada uma.',
      hints: [
        'Toque em cada peça uma vez só. O último número diz quantas há.',
        'Espalhar não muda quantas peças há.',
      ],
      rever: 'No vídeo: eu separo o que já contei. O último número que falo diz quantas peças há.',
      config: { mechanic: 'aula_lugares', momento: 2, pecas: 5, cartas: [4, 5, 6] },
      solution: {
        mechanic: 'aula_lugares',
        resposta: 5,
        whys: [
          { value: 6, text: 'Espalhar não coloca peça nova. Ainda são as mesmas.' },
          { value: 4, text: 'Espalhar não tira peça. Nenhuma saiu.' },
        ],
        explanation: 'Espalhar não muda a quantidade. Aula feita!',
      },
    },
  ],
  // A02 · O que chegou e o que saiu
  2: [
    {
      prompt: 'Quatro pedras no lago. Chegaram duas no carrinho. Leve as duas para o lago.',
      hints: [
        'Primeiro leve as pedras do carrinho para o lago. Depois conte todas.',
        'Conte todas as pedras do lago, uma por uma.',
        'Depois, duas pedras voltam para o carrinho.',
      ],
      rever: 'No vídeo: havia quatro pedras e chegaram duas. Agora são seis.',
      config: {
        mechanic: 'aula_chegou',
        momento: 1,
        velhas: 4,
        novas: 2,
        saem: 2,
        pergunta: 'Quantas pedras agora?',
        cartas: [2, 4, 6],
      },
      solution: {
        mechanic: 'aula_chegou',
        resposta: 6,
        whys: [
          { value: 2, text: 'Duas é o que chegou. Conte todas!' },
          { value: 4, text: 'Faltou juntar as que chegaram.' },
        ],
        proximo: 'Seis! Agora duas vão embora. Leve duas pedras para o carrinho.',
        explanation: 'Chegaram duas: seis. Saíram duas: voltamos a quatro.',
      },
    },
    {
      prompt: 'Cinco pedras no lago. Chegaram mais duas. Leve para o lago.',
      hints: [
        'Junte as que chegaram. Depois conte todas as pedras do lago.',
        'Conte todas, uma por uma: as cinco e as duas.',
      ],
      rever: 'No vídeo: primeiro mostre o que chegou. Depois conte todas.',
      config: {
        mechanic: 'aula_chegou',
        momento: 2,
        velhas: 5,
        novas: 2,
        pergunta: 'Quantas pedras ficam no lago?',
        cartas: [2, 5, 7],
      },
      solution: {
        mechanic: 'aula_chegou',
        resposta: 7,
        whys: [
          { value: 2, text: 'Duas é o que chegou. Conte todas!' },
          { value: 5, text: 'Faltou juntar as duas que chegaram.' },
        ],
        explanation: 'Cinco e mais duas que chegaram: sete. Aula feita!',
      },
    },
  ],
  // A03 · Como deixar os grupos iguais
  3: [
    {
      prompt: 'Um prato tem cinco, o outro tem três. Passe morango para deixar os dois iguais.',
      hints: [
        'Leve um morango do prato que tem mais para o que tem menos.',
        'Toque num morango e depois no outro prato.',
      ],
      rever:
        'No vídeo: cinco e três. Passar uma do grupo maior para o menor deixa quatro em cada grupo.',
      config: { mechanic: 'aula_iguais', momento: 1, pratos: [5, 3] },
      solution: {
        mechanic: 'aula_iguais',
        cada: 4,
        explanation: 'Passou uma: quatro e quatro. Os pares conferem!',
      },
    },
    {
      prompt: 'Sete e cinco. Deixe os dois pratos iguais.',
      hints: [
        'Quantos passar? Passe um e confira os dois pratos.',
        'Um prato perde e o outro ganha: passe só um.',
      ],
      rever: 'No vídeo: uma peça saiu daqui e chegou ali. Depois conferimos fazendo pares.',
      config: { mechanic: 'aula_iguais', momento: 2, pratos: [7, 5] },
      solution: {
        mechanic: 'aula_iguais',
        cada: 6,
        explanation: 'Seis e seis: todos têm par. Aula feita!',
      },
    },
  ],
  // A04 · A parte que recomeça
  4: [
    {
      prompt:
        'Palma, toque na mesa, palma, toque na mesa... Qual é o quinto gesto? Leve para o lugar vazio.',
      hints: [
        'Fale junto: palma, toque, palma, toque... e agora?',
        'Depois, toque nas duas figuras que recomeçam: palma e toque.',
      ],
      rever: 'No vídeo: palma, toque na mesa, palma, toque na mesa. O quinto gesto é palma.',
      config: {
        mechanic: 'aula_bloco',
        momento: 1,
        fila: ['palma', 'toque', 'palma', 'toque'],
        bandeja: ['palma', 'toque'],
      },
      solution: {
        mechanic: 'aula_bloco',
        certo: 'palma',
        bloco: 2,
        proximo: 'Isso, palma! Agora toque na parte que recomeça.',
        explanation: 'Palma e toque: é a parte que recomeça!',
      },
    },
    {
      prompt: 'Sol, lua, sol, lua, sol... Qual vem agora?',
      hints: [
        'Fale junto: sol, lua, sol, lua, sol... e agora?',
        'A parte que recomeça vai até antes de voltar o sol.',
      ],
      rever: 'No vídeo: bola, cubo, bola, cubo. A parte que recomeça tem uma bola e um cubo.',
      config: {
        mechanic: 'aula_bloco',
        momento: 2,
        fila: ['sol', 'lua', 'sol', 'lua', 'sol'],
        bandeja: ['sol', 'lua'],
        cartas: [1, 2, 3],
      },
      solution: {
        mechanic: 'aula_bloco',
        certo: 'lua',
        bloco: 2,
        proximo: 'Isso, lua! Quantas figuras tem a parte que recomeça?',
        explanation: 'Sol e lua: duas figuras que recomeçam. Aula feita!',
      },
    },
  ],
}
