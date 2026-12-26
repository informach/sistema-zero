import type { AulaDoAluno } from '../modelo'
import { circ, desenho, etiqueta, malha, seta, traco, txt } from '../pecas'

const D = 'dede-crianca' as const
const _B = 'debinha-crianca' as const

/** Malha de ruas com um número em cada esquina. `valor(c, l)` conta as esquinas a partir de baixo, à esquerda. */
const ruas = (
  x: number,
  y: number,
  cols: number,
  lins: number,
  l: number,
  valor: (c: number, li: number) => string | number,
  cor: (c: number, li: number) => string = () => 'papel',
) =>
  malha(x, y, cols, lins, l, () => 'papel') +
  Array.from({ length: (cols + 1) * (lins + 1) }, (_, i) => {
    const [c, li] = [i % (cols + 1), Math.floor(i / (cols + 1))]
    const v = valor(c, li)
    const [px, py] = [x + c * l, y + (lins - li) * l]
    return v === ''
      ? ''
      : circ(px, py, 15, { c: cor(c, li), b: 'noite', e: 2 }) + txt(px, py + 7, v, { t: 19 })
  }).join('')
/** Quantos caminhos chegam à esquina (c, li), só para a direita ou para cima. */
const jeitos = (c: number, li: number): number =>
  c === 0 || li === 0 ? 1 : jeitos(c - 1, li) + jeitos(c, li - 1)

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Caminhos possíveis, curtos e permitidos',
    assunto: 'Caminhos',
    ideia:
      'Em cada esquina, some os caminhos que chegam por baixo e os que chegam pela esquerda. Assim nenhum fica de fora.',
    partes: [
      {
        t: 'Some as entradas',
        antes: [
          'Dedé vai a pé até a casa da avó. Ele só anda **para a direita** ou **para cima** no mapa. A casa fica 2 quarteirões à direita e 1 para cima. **De quantos jeitos ele pode chegar?**',
        ],
        fig: desenho(
          640,
          230,
          'Mapa de ruas com 2 quarteirões para a direita e 1 para cima. Os números nas esquinas são 1, 1 e 1 embaixo e 1, 2 e 3 em cima',
          ruas(70, 60, 2, 1, 110, jeitos, (c, li) =>
            c === 2 && li === 1 ? 'amarelo' : c === 0 && li === 0 ? 'azulClaro' : 'papel',
          ),
          txt(70, 210, 'casa de Dedé', { t: 16, c: 'azul' }),
          txt(290, 32, 'avó', { t: 18 }),
          seta(330, 170, 330, 84, { b: 'coral', e: 4 }),
          txt(344, 134, '1 chega por baixo', { t: 17, a: 'start', c: 'coral' }),
          seta(196, 42, 262, 42, { b: 'azul', e: 4 }),
          txt(228, 28, '2 pela esquerda', { t: 17, a: 'end', c: 'azul' }),
          etiqueta(530, 70, '1 + 2 = 3 caminhos', { t: 18, fundo: 'amareloClaro' }),
        ),
        depois: [
          'Para chegar à casa da avó, Dedé vem da esquina de baixo ou da esquina da esquerda. Por baixo chega **1** caminho. Pela esquerda chegam **2**. Ao todo, são **3**.',
        ],
      },
      {
        t: 'As bordas têm 1',
        antes: [
          'No tabuleiro de Debinha, o castelo fica 1 casa à direita e 3 para cima. Dedé desenhou 4 caminhos e perguntou: **“Será que esqueci algum?”**',
        ],
        fig: desenho(
          640,
          250,
          'À esquerda, os quatro caminhos de Dedé, um de cada cor. À direita, os números de Debinha: 1 nas bordas e depois 2, 3 e 4',
          ...[0, 1, 2, 3].map((s) => {
            const x = 34 + s * 82
            return (
              malha(x, 40, 1, 3, 48, () => 'papel') +
              traco(
                [
                  [x, 184],
                  [x, 184 - s * 48],
                  [x + 48, 184 - s * 48],
                  [x + 48, 40],
                ],
                { e: 6, b: ['azul', 'coral', 'verde', 'roxo'][s] },
              )
            )
          }),
          txt(180, 226, 'os 4 caminhos de Dedé', { t: 17 }),
          ruas(470, 40, 1, 3, 48, jeitos, (c, li) =>
            c === 1 && li === 3 ? 'amarelo' : c && li ? 'papel' : 'azulClaro',
          ),
          txt(494, 226, 'os números de Debinha', { t: 17 }),
        ),
        depois: [
          'Pela borda só existe um jeito de andar: sempre reto. Por isso, as bordas têm **1**. Depois é só somar: 1 + 1 = 2, 2 + 1 = 3, 3 + 1 = **4**. A soma conta todos, então nenhum ficou de fora.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: aqui não dá para multiplicar',
      quem: D,
      diz: 'A padaria fica 2 à direita e 2 para cima: 2 × 2 = 4 caminhos!',
      fig: desenho(
        640,
        200,
        'Mapa de 2 por 2 quarteirões com os números das esquinas: 1 nas bordas, 2 no meio, 3 e 3 ao lado da padaria e 6 na padaria',
        ruas(60, 24, 2, 2, 76, jeitos, (c, li) =>
          c === 2 && li === 2 ? 'amarelo' : c && li ? 'papel' : 'azulClaro',
        ),
        txt(236, 18, 'padaria', { t: 16, a: 'start' }),
        ...['1 + 1 = 2', '2 + 1 = 3', '3 + 3 = 6'].map((s, i) =>
          etiqueta(440, 44 + i * 54, s, { t: 20, fundo: i === 2 ? 'amareloClaro' : 'azulClaro' }),
        ),
      ),
      p: [
        'Um caminho é uma **ordem de passos**, como direita, cima, cima, direita. A conta de vezes não conta essas ordens.',
        'Some as entradas: 2 no meio, 3 de cada lado e **6** na padaria.',
      ],
    },
    lembre: 'Borda vale 1. Nas outras esquinas, some o de baixo com o da esquerda.',
    vez: [
      {
        p: 'Complete as esquinas. Quantos caminhos chegam à estrela?',
        fig: desenho(
          600,
          150,
          'Mapa de 3 por 2 quarteirões, com 1 nas bordas e seis esquinas para completar',
          ruas(
            150,
            20,
            3,
            2,
            46,
            (c, li) => (c === 0 || li === 0 ? 1 : ' '),
            (c, li) => (c && li ? 'amareloClaro' : 'papel'),
          ),
          txt(310, 30, '★', { t: 30, a: 'start', c: '#b98900' }),
        ),
        onde: 'Caminhos:',
        r: 'De baixo para cima, as esquinas ficam 2, 3, 4 e depois 3, 6, 10. São **10 caminhos**.',
      },
      {
        p: 'No mapa até a padaria, a esquina do centro fechou. Quantos caminhos sobram?',
        onde: 'Caminhos:',
        r: 'A esquina do centro passa a valer 0. As duas vizinhas da padaria ficam 1 + 0 = 1. Na padaria, 1 + 1 = **2 caminhos**, os dois que contornam pela borda.',
      },
      {
        p: 'Quantos caminhos até a padaria começam com direita, direita? Por quê?',
        r: 'Faltam os 2 passos para cima: direita, direita, cima, cima. É **1 caminho só**, porque não há mais o que escolher.',
      },
    ],
    jogo: ['avancado', 'Todos os caminhos do quarteirão'],
  },
]
