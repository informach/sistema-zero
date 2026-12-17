import type { AulasFaiscaDoGrupo } from './aulas-tipos'

/**
 * Os dois momentos de cada aula do grupo 3 (A09–A12), com as falas, os números e as frases-chave
 * dos protótipos `A09-Semente`, `A10-Pistas`, `A11-Sacola` e `A12-Pares`. O `prompt` é a fala de
 * abertura do momento; `rever`, a frase do vídeo (botão Rever); `explanation`, a fala da festa.
 */
export const A3_AULAS: AulasFaiscaDoGrupo = {
  9: [
    {
      prompt: 'Coloque na ordem: o que acontece primeiro?',
      hints: [
        'O que acontece primeiro: plantar a semente ou o broto aparecer?',
        'Toque numa figura e depois num lugar: primeiro, depois, por último.',
      ],
      rever:
        'No vídeo: primeiro plantar a semente, depois regar, e por último o broto sai da terra.',
      config: { mechanic: 'aula_semente', momento: 1, figuras: ['broto', 'plantar', 'regar'] },
      solution: {
        mechanic: 'aula_semente',
        ordem: ['plantar', 'regar', 'broto'],
        explanation: 'Isso! Primeiro plantar, depois regar, por último o broto.',
      },
    },
    {
      prompt:
        'A semente foi plantada no dia um. O broto saiu no dia quatro. Marque os dias que passaram até o broto.',
      hints: [
        'Comece no dia depois de plantar. Marque até o dia do broto.',
        'O dia de plantar é o começo: ele ainda não passou.',
      ],
      rever: 'No vídeo: para saber quantos dias passaram, a gente marca os dias.',
      config: {
        mechanic: 'aula_semente',
        momento: 2,
        dias: 7,
        plantio: 1,
        broto: 4,
        opcoes: [2, 3, 4],
      },
      solution: {
        mechanic: 'aula_semente',
        dias: 3,
        explanation: 'Três dias passaram até o broto. Aula feita!',
      },
    },
  ],
  10: [
    {
      prompt: 'A pista diz: tem três lados. Toque na peça que combina.',
      hints: [
        'Toque na pista para ouvir. Depois conte os lados de cada peça.',
        'Passe o dedo pelos lados de cada peça: um, dois, três.',
      ],
      rever:
        'No vídeo: entre círculo, quadrado e triângulo, a pista tem três lados escolhe o triângulo.',
      config: {
        mechanic: 'aula_pistas',
        momento: 1,
        pistas: ['tres_lados'],
        pecas: [
          { id: 'circulo', forma: 'circulo' },
          { id: 'quadrado', forma: 'quadrado' },
          { id: 'triangulo', forma: 'triangulo' },
        ],
      },
      solution: {
        mechanic: 'aula_pistas',
        peca: 'triangulo',
        explanation: 'Isso! Três lados: a pista escolhe o triângulo.',
      },
    },
    {
      prompt:
        'Duas pistas: está dentro da caixa, e tem três lados. Toque na peça que combina com as duas.',
      hints: [
        'Confira uma pista. Agora confira a outra. A peça precisa combinar com as duas.',
        'Olhe só as peças dentro da caixa. Qual delas tem três lados?',
      ],
      rever:
        'No vídeo: confira esta pista. Agora confira a outra. A peça precisa combinar com as duas.',
      config: {
        mechanic: 'aula_pistas',
        momento: 2,
        pistas: ['dentro', 'tres_lados'],
        pecas: [
          { id: 'triangulo-dentro', forma: 'triangulo', dentro: true },
          { id: 'quadrado-dentro', forma: 'quadrado', dentro: true },
          { id: 'triangulo-fora', forma: 'triangulo', dentro: false },
          { id: 'circulo-fora', forma: 'circulo', dentro: false },
        ],
      },
      solution: {
        mechanic: 'aula_pistas',
        peca: 'triangulo-dentro',
        explanation: 'Combinou com as duas pistas. Aula feita!',
      },
    },
  ],
  11: [
    {
      prompt:
        'A sacola tem três estrelas. Leve cada cartão para o cesto certo: pode sair, ou não pode sair.',
      hints: ['Olhe dentro da sacola. O que tem lá?', 'Toque num cartão e depois num cesto.'],
      rever: 'No vídeo: a sacola tem três estrelas e nenhuma lua. Sair uma lua é impossível.',
      config: {
        mechanic: 'aula_sacola',
        momento: 1,
        verbo: 'sair',
        sacola: ['estrela', 'estrela', 'estrela'],
        tirada: 'estrela',
        itens: [
          { id: 'estrela', tira: 'estrela' },
          { id: 'lua', tira: 'lua' },
        ],
        cestos: ['pode', 'nao'],
      },
      solution: {
        mechanic: 'aula_sacola',
        cestos: [
          { id: 'estrela', cesto: 'pode' },
          { id: 'lua', cesto: 'nao' },
        ],
        explanation: 'Saiu estrela! Lua não podia sair: não tem lua na sacola.',
      },
    },
    {
      prompt:
        'Leve cada caixa para o cesto certo: vai acontecer, pode acontecer, ou não pode acontecer.',
      hints: [
        'Olhe dentro de cada caixa. Tem só uma coisa, tem as duas, ou não tem?',
        'Toque numa caixa e depois num cesto.',
      ],
      rever: 'No vídeo: olhe o que tem dentro. Sair uma lua é impossível quando não tem lua.',
      config: {
        mechanic: 'aula_sacola',
        momento: 2,
        verbo: 'acontecer',
        itens: [
          {
            id: 'misturada',
            tira: 'redonda',
            caixa: ['redonda', 'quadrada', 'redonda', 'quadrada', 'redonda'],
          },
          {
            id: 'redondas',
            tira: 'redonda',
            caixa: ['redonda', 'redonda', 'redonda', 'redonda', 'redonda'],
          },
          {
            id: 'quadrada',
            tira: 'quadrada',
            caixa: ['redonda', 'redonda', 'redonda', 'redonda', 'redonda'],
          },
        ],
        cestos: ['vai', 'pode', 'nao'],
      },
      solution: {
        mechanic: 'aula_sacola',
        cestos: [
          { id: 'misturada', cesto: 'pode' },
          { id: 'redondas', cesto: 'vai' },
          { id: 'quadrada', cesto: 'nao' },
        ],
        explanation: 'Você olhou dentro antes de decidir. Aula feita!',
      },
    },
  ],
  12: [
    {
      prompt:
        'A fila comprida tem mais? Faça pares para descobrir: toque uma de cima e uma de baixo.',
      hints: [
        'Toque numa peça de cima e numa de baixo. Uma linha liga o par.',
        'Se nenhuma sobrar, os dois grupos são iguais.',
      ],
      rever:
        'No vídeo: para conferir, faça pares. Se nenhuma sobra, os grupos são iguais, mesmo com a fila comprida.',
      config: { mechanic: 'aula_pares', momento: 1, cima: 5, baixo: 5 },
      solution: {
        mechanic: 'aula_pares',
        explanation: 'Nenhuma sobrou: são iguais, mesmo a fila sendo comprida.',
      },
    },
    {
      prompt:
        'Ponha peças nas duas bandejas: uma em fila, outra espalhada. Deixe as duas iguais e toque em Conferir.',
      hints: [
        'Ponha peças nas duas bandejas. Depois toque em Conferir: os pares vão conferir.',
        'Duas, três ou quatro em cada bandeja: o mesmo tanto nas duas.',
      ],
      rever:
        'No vídeo: monte dois grupos iguais de maneiras diferentes e mostre os pares para conferir.',
      config: { mechanic: 'aula_pares', momento: 2, monte: 8, casas: 4, minimo: 2 },
      solution: { mechanic: 'aula_pares', explanation: 'Nenhuma sobrou. São iguais!' },
    },
  ],
}
