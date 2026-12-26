import type { AulaDoAluno } from '../modelo'
import {
  type Cor,
  caminho,
  cartao,
  chave,
  circ,
  cubo,
  desenho,
  errado,
  estrela,
  etiqueta,
  malha,
  poli,
  ret,
  rosto,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { fatia } from '../pecas-avancadas'

const D = 'dede-crianca' as const
const B = 'debinha-crianca' as const

type Trio = [Cor, Cor, Cor]
const FRENTE: Trio = ['#fff3c9', '#ffd966', '#eebf3a']
const MEIO: Trio = ['#dbe7ff', '#9dbcf7', '#6f9bf0']
const FUNDO: Trio = ['#dcf4e7', '#a3dcbe', '#74c49a']
/** Bloco de cubinhos visto de quina, com uma cor para cada fila (a primeira é a da frente). */
const bloco = (
  x: number,
  y: number,
  [cols, filas, camadas]: [number, number, number],
  l: number,
  cores: Trio[] = [FRENTE, MEIO, FUNDO],
) =>
  Array.from({ length: filas }, (_, f) =>
    Array.from({ length: cols }, (_, c) =>
      Array.from({ length: camadas }, (_, k) =>
        cubo(
          x + (c - f) * l * 0.866,
          y + (c + f) * l * 0.5 - k * l,
          l,
          cores[(filas - 1 - f) % cores.length],
        ),
      ).join(''),
    ).join(''),
  ).join('')

/** Placa de borracha que cobre dois quadradinhos, deitada ou em pé. */
const placaDupla = (x: number, y: number, l: number, n: number, emPe: boolean) => {
  const [w, h] = emPe ? [l, 2 * l] : [2 * l, l]
  return (
    ret(x + 2, y + 2, w - 4, h - 4, {
      c: emPe ? 'coralClaro' : 'azulClaro',
      b: 'noite',
      e: 2,
      r: 6,
    }) + txt(x + w / 2, y + h / 2 + 7, n, { t: 19 })
  )
}

const noArco = (x: number, y: number, r: number, g: number): [number, number] => [
  x + r * Math.sin((g * Math.PI) / 180),
  y - r * Math.cos((g * Math.PI) / 180),
]
/** Giro para a direita, de `de` até `ate` graus, contando do alto. */
const giro = (x: number, y: number, r: number, de: number, ate: number, n: number) => {
  const p = Array.from({ length: 13 }, (_, i) => noArco(x, y, r, de + ((ate - de) * i) / 12))
  const [a, b] = [p[10]!, p[12]!]
  const [m, k] = noArco(x, y, r, (de + ate) / 2)
  return (
    traco(p.slice(0, 12), { b: 'azul', e: 4 }) +
    seta(...a, ...b, { b: 'azul', e: 4 }) +
    circ(m, k, 14, { c: 'azul' }) +
    txt(m, k + 6, n, { t: 17, c: 'papel' })
  )
}
/** Círculo partido em quartos, com os primeiros pintados. */
const quartos = (x: number, y: number, r: number, n: number, c: Cor) =>
  circ(x, y, r, { c: 'papel', b: 'noite', e: 2 }) +
  Array.from({ length: n }, (_, i) =>
    fatia(x, y, r, i * 90, (i + 1) * 90, { c, b: 'noite', e: 2 }),
  ).join('') +
  [0, 90].map((g) => traco([noArco(x, y, r, g), noArco(x, y, r, g + 180)], { e: 1.6 })).join('')
/** Roda com a seta: 0 aponta para cima, 1 para a direita, 2 para baixo e 3 para a esquerda. */
const roda = (x: number, y: number, r: number, lado: number | null, fundo: Cor = 'papel') =>
  circ(x, y, r, { c: fundo, b: 'noite', e: 2.4 }) +
  [0, 1, 2, 3]
    .map((i) =>
      traco([noArco(x, y, r * 0.82, i * 90), noArco(x, y, r * 0.96, i * 90)], { b: 'cinza', e: 2 }),
    )
    .join('') +
  (lado === null
    ? ''
    : seta(...noArco(x, y, r * 0.56, lado * 90 + 180), ...noArco(x, y, r * 0.68, lado * 90), {
        b: 'coral',
        e: 5,
      }))

const muda = (x: number, y: number) =>
  traco(
    [
      [x, y + 9],
      [x, y - 2],
    ],
    { b: 'verde', e: 2.4 },
  ) +
  caminho(`M${x} ${y} q-10 -2 -10 -10 q10 0 10 10 M${x} ${y} q10 -2 10 -10 q-10 0 -10 10`, {
    c: '#5cb879',
    b: 'verde',
    e: 1.4,
  })

const olhos = (x: number, y: number, d: number) =>
  circ(x - d, y, 1.8, { c: 'noite' }) + circ(x + d, y, 1.8, { c: 'noite' })
const BICHOS: [string, (x: number, y: number) => string][] = [
  [
    'sapo',
    (x, y) =>
      circ(x - 7, y - 10, 5, { c: '#5cb879', b: 'noite', e: 1.6 }) +
      circ(x + 7, y - 10, 5, { c: '#5cb879', b: 'noite', e: 1.6 }) +
      circ(x, y, 13, { c: '#5cb879', b: 'noite', e: 1.6 }) +
      olhos(x, y - 10, 7) +
      caminho(`M${x - 6} ${y + 3} q6 5 12 0`, { b: 'noite', e: 1.8 }),
  ],
  [
    'gato',
    (x, y) =>
      poli(
        [
          [x - 12, y - 3],
          [x - 11, y - 16],
          [x - 2, y - 10],
        ],
        { c: '#c9ced8', b: 'noite', e: 1.6 },
      ) +
      poli(
        [
          [x + 12, y - 3],
          [x + 11, y - 16],
          [x + 2, y - 10],
        ],
        { c: '#c9ced8', b: 'noite', e: 1.6 },
      ) +
      circ(x, y, 13, { c: '#c9ced8', b: 'noite', e: 1.6 }) +
      olhos(x, y - 2, 5) +
      caminho(`M${x - 4} ${y + 5} q2 3 4 0 q2 3 4 0`, { b: 'noite', e: 1.6 }),
  ],
  [
    'peixe',
    (x, y) =>
      poli(
        [
          [x + 8, y],
          [x + 18, y - 9],
          [x + 18, y + 9],
        ],
        { c: '#b79be8', b: 'noite', e: 1.6 },
      ) +
      caminho(
        `M${x - 16} ${y} Q${x - 3} ${y - 17} ${x + 11} ${y} Q${x - 3} ${y + 17} ${x - 16} ${y} Z`,
        {
          c: '#b79be8',
          b: 'noite',
          e: 1.6,
        },
      ) +
      circ(x - 8, y - 2, 1.9, { c: 'noite' }),
  ],
]
const FUNDOS: [string, Cor][] = [
  ['verde', '#8fd3a8'],
  ['azul', '#a9c6fb'],
  ['amarela', '#ffdf7a'],
  ['laranja', '#f9b57c'],
]
/** Pizza brotinho: o miolo é o sabor, e o anel é a borda. */
const SABORES: Cor[] = ['#ffe08a', '#f08a7c', '#8fd3a8', '#c9a7ec']
const BORDAS: Cor[] = ['#d9a566', '#8a5a2b', '#fff6db']
const pizza = (x: number, y: number, sabor: number, borda: number, r = 12) =>
  circ(x, y, r, { c: BORDAS[borda], b: 'noite', e: 1.6 }) +
  circ(x, y, r * 0.62, { c: SABORES[sabor], b: 'noite', e: 1.2 })

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Compor sem perder a geometria',
    assunto: 'Blocos e encaixes',
    ideia:
      'Para contar um bloco, conte uma camada e veja quantas camadas iguais há. Para cobrir um chão, veja quantas vezes a peça cabe nele.',
    partes: [
      {
        t: 'Contar por camadas',
        antes: [
          'As caixinhas de suco chegaram empilhadas num bloco. De frente, Dedé vê 2 fileiras de 5 caixinhas, uma em cima da outra. **O bloco tem só 10 caixinhas?**',
        ],
        fig: desenho(
          640,
          230,
          'O bloco de caixinhas, com 5 de comprimento, 3 filas e 2 camadas, é igual a uma camada de 15 mais outra camada de 15. A fila da frente é amarela, a do meio é azul e a do fundo é verde',
          bloco(74, 82, [5, 3, 2], 24),
          txt(196, 92, '=', { t: 30 }),
          bloco(290, 94, [5, 3, 1], 24),
          txt(414, 92, '+', { t: 30 }),
          bloco(508, 94, [5, 3, 1], 24),
          txt(96, 192, 'o bloco todo', { t: 17 }),
          txt(312, 192, 'uma camada: 15', { t: 17 }),
          txt(530, 192, 'outra camada: 15', { t: 17 }),
          ...(
            [
              ['fila da frente: 5', FRENTE],
              ['fila do meio: 5', MEIO],
              ['fila do fundo: 5', FUNDO],
            ] as const
          ).map(
            ([s, c], i) =>
              ret(70 + i * 180, 210, 18, 18, { c: c[1], b: 'noite', e: 1.6, r: 3 }) +
              txt(96 + i * 180, 225, s, { t: 16, a: 'start', c: 'cinza' }),
          ),
        ),
        depois: [
          'Não. Atrás da fila da frente há mais 2 filas iguais. Uma **camada** tem 3 filas de 5: são 15 caixinhas. O bloco tem 2 camadas: 15 + 15 = **30 caixinhas**. É como contar os apartamentos de um andar e ver quantos andares o prédio tem.',
        ],
      },
      {
        t: 'Cobrir sem buraco',
        antes: [
          'Debinha vai forrar um canto do quarto com 3 linhas de 6 quadradinhos. Cada placa de borracha cobre 2 quadradinhos. **Quantas placas ela vai usar?**',
        ],
        fig: desenho(
          640,
          160,
          'Um chão de 3 linhas de 6 quadradinhos coberto por 9 placas, umas deitadas e outras em pé. Ao lado, as contas 3 vezes 6 igual a 18 e 18 dividido por 2 igual a 9',
          ret(18, 6, 292, 148, { c: 'papel', b: 'cinza', e: 2, r: 8 }),
          ...(
            [
              [0, 0, 0],
              [0, 1, 0],
              [0, 2, 0],
              [2, 0, 1],
              [3, 0, 1],
              [2, 2, 0],
              [4, 0, 0],
              [4, 1, 1],
              [5, 1, 1],
            ] as const
          ).map(([c, l, p], i) => placaDupla(20 + c * 48, 8 + l * 48, 48, i + 1, !!p)),
          etiqueta(488, 46, '3 × 6 = 18 quadradinhos', { t: 18, w: 260 }),
          etiqueta(488, 112, '18 ÷ 2 = 9 placas', { t: 20, w: 220, fundo: 'amareloClaro' }),
        ),
        depois: [
          'Debinha encaixou placas em pé e deitadas e contou **9**. Dedé fez a conta e também achou **9**. Girar a placa não muda o tamanho dela. A conta funciona porque dá para cobrir tudo sem deixar buraco.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: as caixas de trás também contam',
      quem: B,
      diz: 'Vejo 2 fileiras de 3 caixas de leite. São 6 caixas!',
      fig: desenho(
        640,
        140,
        'À esquerda, o que Debinha vê de frente: 2 fileiras de 3 caixas. À direita, a pilha inteira vista de quina, com 3 filas de 3 caixas em cada uma das 2 camadas',
        malha(80, 18, 3, 2, 38, () => FRENTE[1]),
        txt(137, 134, 'de frente: 6', { t: 17, c: 'coral' }),
        seta(260, 56, 330, 56, { b: 'cinza', e: 4 }),
        bloco(456, 64, [3, 3, 2], 21),
        txt(456, 134, 'a pilha toda: 18', { t: 17, c: 'verde' }),
      ),
      p: [
        'Debinha só contou as caixas que **aparecem** de frente. Atrás há mais 2 filas iguais.',
        'Cada camada tem 3 filas de 3, que são 9 caixas. Com 2 camadas, são **18 caixas**.',
      ],
    },
    lembre: 'Conte uma camada inteira. Depois veja quantas camadas iguais há.',
    vez: [
      {
        p: 'Este bloco é cheio por dentro. Quantos cubinhos há numa camada? E no todo?',
        fig: desenho(
          600,
          110,
          'Bloco com 4 cubinhos de comprimento, 2 de largura e 3 de altura',
          bloco(284, 70, [4, 2, 3], 17.5, [MEIO]),
        ),
        onde: 'Camada e bloco:',
        r: 'Uma camada tem 2 filas de 4: **8 cubinhos**. São 3 camadas: 8 + 8 + 8 = **24 cubinhos**.',
      },
      {
        p: 'Um chão tem 5 linhas de 6 quadradinhos. Cada placa cobre 3 quadradinhos em linha. Quantas placas cobrem tudo?',
        onde: 'Placas:',
        r: '5 × 6 = 30 quadradinhos, e 30 ÷ 3 = **10 placas**. Cabem 2 placas deitadas em cada linha, sem buraco.',
      },
      {
        p: 'Um chão tem 3 linhas de 3 quadradinhos. Dá para cobrir tudo com placas de 2 quadradinhos, sem cortar nenhuma? Por quê?',
        linhas: 2,
        r: '**Não dá.** São 9 quadradinhos. Quatro placas cobrem 8, e sobra 1. Mais uma placa cobriria 2 e ficaria para fora.',
      },
    ],
    jogo: ['basico', 'O bloco de dois andares'],
  },
  {
    titulo: 'O que muda e o que se conserva',
    assunto: 'Giros',
    ideia:
      'Quatro quartos de volta fazem uma volta inteira, e tudo fica como no começo. Só o que sobra das voltas inteiras muda a direção.',
    partes: [
      {
        t: 'Quatro quartos fazem uma volta',
        antes: [
          'No meio da quadra, Debinha olha para o placar. A cada apito, ela gira **um quarto de volta** para a direita. **Para onde ela olha depois do quarto apito?**',
        ],
        fig: desenho(
          640,
          230,
          'Debinha no centro da quadra. Os giros 1, 2, 3 e 4 passam pela trave, pela arquibancada, pela porta e voltam ao placar. Ao lado, círculos com 1, 2, 3 e 4 quartos pintados',
          rosto(B, 170, 114, 32, 'coralClaro'),
          ...[0, 1, 2, 3].map((i) => giro(170, 114, 64, i * 90 + 12, i * 90 + 78, i + 1)),
          etiqueta(170, 18, 'placar', { t: 17, fundo: 'amarelo' }),
          etiqueta(292, 114, 'trave', { t: 17, fundo: 'papel' }),
          etiqueta(170, 212, 'arquibancada', { t: 17, fundo: 'papel' }),
          etiqueta(46, 114, 'porta', { t: 17, fundo: 'papel' }),
          ...['1 quarto', 'meia volta', '3 quartos', '1 volta'].map((s, i) => {
            const [x, y] = [430 + (i % 2) * 130, 46 + Math.floor(i / 2) * 116]
            return (
              quartos(x, y, 36, i + 1, i === 3 ? 'amarelo' : 'azulClaro') +
              txt(x, y + 58, s, { t: 17 })
            )
          }),
        ),
        depois: [
          'Ela olha para a trave, a arquibancada, a porta e volta a olhar para o **placar**. Quatro quartos completam **uma volta**, como uma pizza cortada em 4. Com dois quartos, que são **meia volta**, ela fica de costas para o placar.',
        ],
      },
      {
        t: 'Tirar as voltas inteiras',
        antes: [
          'Na quermesse, a seta de uma roda começa para cima. A cada toque do sino, ela gira um quarto de volta para a direita. O sino toca 11 vezes. **Para onde a seta aponta no fim?**',
        ],
        fig: desenho(
          640,
          220,
          'Onze toques: quatro fazem uma volta, mais quatro fazem outra volta, e sobram três. Embaixo, a seta sai de cima e passa pela direita, por baixo e pela esquerda',
          ...Array.from({ length: 11 }, (_, i) => {
            const x = 66 + i * 46 + Math.floor(i / 4) * 24
            return (
              circ(x, 20, 17, { c: i < 8 ? 'azulClaro' : 'amarelo', b: 'noite', e: 2 }) +
              txt(x, 26, i + 1, { t: 17 })
            )
          }),
          chave(48, 222, 44, '1 volta', { t: 17 }),
          chave(256, 430, 44, '1 volta', { t: 17 }),
          chave(464, 592, 44, 'sobram 3', { t: 17, c: 'coral' }),
          ...['começo', 'toque 9', 'toque 10', 'toque 11'].map(
            (s, i) =>
              roda(110 + i * 140, 148, 38, i, i === 3 ? 'amareloClaro' : 'papel') +
              (i ? seta(26 + i * 140, 148, 54 + i * 140, 148, { b: 'cinza', e: 3 }) : '') +
              txt(110 + i * 140, 208, s, { t: 17, c: i === 3 ? 'coral' : 'cinza' }),
          ),
        ),
        depois: [
          'Com 8 toques, são 2 voltas, e a seta está para cima outra vez. Só os **3 toques que sobram** mudam a direção: direita, baixo, **esquerda**. É mais rápido do que girar os 11, um por um.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: um clique não é uma volta',
      quem: B,
      diz: 'Dei corda na caixinha de música: 15 cliques. São 15 voltas!',
      fig: desenho(
        640,
        140,
        'Quatro círculos partidos em quartos. Os cliques 1 a 4, 5 a 8 e 9 a 12 completam três voltas. Os cliques 13 a 15 pintam três quartos do último círculo',
        ...[4, 4, 4, 3].map(
          (n, i) =>
            quartos(92 + i * 152, 44, 40, n, i === 3 ? 'amarelo' : 'azulClaro') +
            [0, 1, 2, 3]
              .slice(0, n)
              .map((k) => {
                const [x, y] = noArco(92 + i * 152, 44, 23, 45 + k * 90)
                return txt(x, y + 6, i * 4 + k + 1, { t: 16 })
              })
              .join('') +
            txt(92 + i * 152, 112, i === 3 ? '3 quartos' : '1 volta', {
              t: 18,
              c: i === 3 ? 'coral' : 'noite',
            }),
        ),
      ),
      p: [
        'Cada clique gira a chave só **um quarto** de volta. São precisos 4 cliques para completar uma volta.',
        'Junte de 4 em 4: 4, 8, 12. São **3 voltas inteiras**, e sobram 3 cliques, que são 3 quartos de volta.',
      ],
    },
    lembre: 'Junte os quartos de 4 em 4. Cada grupo é uma volta inteira.',
    vez: [
      {
        p: 'A seta gira 6 quartos de volta para a direita. Desenhe a seta no fim.',
        fig: desenho(
          600,
          106,
          'À esquerda, a roda no começo, com a seta para cima. À direita, a roda no fim, vazia',
          roda(200, 42, 38, 0),
          txt(200, 100, 'começo', { t: 17, c: 'cinza' }),
          seta(278, 42, 322, 42, { b: 'cinza', e: 3 }),
          roda(400, 42, 38, null),
          txt(400, 100, 'fim', { t: 17, c: 'cinza' }),
        ),
        onde: 'Aponta para:',
        r: 'Quatro quartos fazem uma volta. Sobram 2, que são meia volta. A seta aponta para **baixo**.',
      },
      {
        p: 'Dedé deu 22 cliques. Cada clique é um quarto de volta. Quantas voltas inteiras ele deu? Quantos cliques sobraram?',
        onde: 'Voltas e cliques:',
        r: 'Junte de 4 em 4: 4, 8, 12, 16, 20. São **5 voltas inteiras**, e sobram **2 cliques**.',
      },
      {
        p: 'Uma roda girou 40 quartos de volta. Debinha disse: “Ela parou como começou”. Debinha acertou? Por quê?',
        linhas: 2,
        r: '**Sim.** 40 ÷ 4 = 10, e não sobra nada. São 10 voltas inteiras, e cada volta inteira traz a roda ao mesmo lugar.',
      },
    ],
    jogo: ['basico', 'Sete quartos de volta'],
  },
  {
    titulo: 'Área e perímetro são perguntas diferentes',
    assunto: 'Área',
    ideia:
      'A área conta quantos quadradinhos cobrem a figura por dentro. O perímetro é outra pergunta: quanto mede o contorno, a borda da figura.',
    partes: [
      {
        t: 'A área conta quadradinhos',
        antes: [
          'A turma de Dedé vai cobrir o mural com quadradinhos de papel, sem deixar buraco. O mural tem 4 linhas de 6 quadradinhos. **Quantos quadradinhos são precisos?**',
        ],
        fig: desenho(
          640,
          210,
          'Mural de 4 linhas com 6 quadradinhos em cada uma. Ao lado de cada linha, a conta que vai juntando: 6, 12, 18 e 24',
          malha(60, 6, 6, 4, 50, (_, l) => (l ? 'azulClaro' : 'amarelo')),
          ...[6, 12, 18, 24].map(
            (n, i) =>
              seta(368, 31 + i * 50, 400, 31 + i * 50, { b: 'cinza', e: 3 }) +
              txt(430, 39 + i * 50, n, { t: 23, c: n === 24 ? 'verde' : 'noite' }),
          ),
          etiqueta(546, 106, '4 × 6 = 24', { t: 21, fundo: 'amareloClaro' }),
        ),
        depois: [
          '**Área** é quantos quadradinhos cobrem a figura por dentro. Não precisa contar um por um. Uma linha tem 6. Junte as 4 linhas iguais: 6, 12, 18, **24 quadradinhos**.',
        ],
      },
      {
        t: 'Primeiro o todo, depois o pedaço',
        antes: [
          'Debinha e Dedé vão pintar um muro com 4 linhas de 8 quadradinhos. No canto há uma janela de 2 por 2, que não leva tinta. **Quantos quadradinhos eles vão pintar?**',
        ],
        fig: desenho(
          640,
          190,
          'Muro de 4 linhas de 8 quadradinhos, com uma janela de 2 por 2 no canto de cima. Ao lado, as contas do muro todo, da janela e do que sobra',
          malha(20, 6, 8, 4, 44, () => 'coralClaro'),
          ret(284, 6, 88, 88, { c: '#dff0ff', b: 'noite', e: 4 }),
          traco(
            [
              [328, 6],
              [328, 94],
            ],
            { e: 3 },
          ),
          traco(
            [
              [284, 50],
              [372, 50],
            ],
            { e: 3 },
          ),
          etiqueta(510, 34, 'muro: 4 × 8 = 32', { t: 18, w: 220 }),
          etiqueta(510, 92, 'janela: 2 × 2 = 4', { t: 18, w: 220 }),
          etiqueta(510, 150, '32 − 4 = 28', { t: 21, w: 220, fundo: 'amareloClaro' }),
        ),
        depois: [
          'Debinha fez o muro todo e tirou a janela. Dedé contou linha por linha: 6 + 6 + 8 + 8. Os dois acharam **28**. Repare: tirou um pedaço, tem de sobrar menos que o muro todo.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: somar os lados não dá a área',
      quem: D,
      diz: 'O canteiro tem 3 linhas de 8. 3 + 8 = 11: preciso de 11 mudas!',
      fig: desenho(
        640,
        150,
        'Canteiro com 3 linhas de 8 quadradinhos, uma muda em cada quadradinho. Dois lados da borda estão marcados: 8 em cima e 3 ao lado',
        malha(150, 26, 8, 3, 40, () => 'madeiraClara'),
        ...Array.from({ length: 24 }, (_, i) =>
          muda(170 + (i % 8) * 40, 48 + Math.floor(i / 8) * 40),
        ),
        traco(
          [
            [150, 146],
            [150, 26],
            [470, 26],
          ],
          { b: 'coral', e: 6 },
        ),
        txt(310, 16, '8', { t: 20, c: 'coral' }),
        txt(130, 93, '3', { t: 20, c: 'coral' }),
        ...[8, 16, 24].map((n, i) =>
          txt(498, 53 + i * 40, n, { t: 20, c: n === 24 ? 'verde' : 'noite' }),
        ),
      ),
      p: [
        '3 + 8 só junta dois lados da **borda**. A borda é assunto do perímetro.',
        'As mudas ficam por dentro. São 3 linhas de 8: 8, 16, **24 mudas**.',
      ],
    },
    lembre: 'Área é por dentro: conte linhas iguais. Não some os lados.',
    vez: [
      {
        p: 'Quantos quadradinhos do piso não estão embaixo da mesa?',
        fig: desenho(
          600,
          122,
          'Piso de 4 linhas de 9 quadradinhos, com uma mesa no meio que cobre 2 linhas de 3 quadradinhos',
          malha(165, 2, 9, 4, 30),
          ret(255, 32, 90, 60, { c: 'madeira', b: 'noite', e: 3 }),
          ...[1, 2].map((i) =>
            traco(
              [
                [255 + i * 30, 32],
                [255 + i * 30, 92],
              ],
              { e: 1, b: '#b98044' },
            ),
          ),
          traco(
            [
              [255, 62],
              [345, 62],
            ],
            { e: 1, b: '#b98044' },
          ),
          etiqueta(300, 62, 'mesa', { t: 16, fundo: 'papel' }),
        ),
        onde: 'Quadradinhos:',
        r: 'O piso todo tem 4 × 9 = 36. A mesa cobre 2 × 3 = 6. Sobram 36 − 6 = **30 quadradinhos**.',
      },
      {
        p: 'Um mural tem 7 linhas de 8 quadradinhos. A turma já colou 20. Quantos faltam para cobrir tudo?',
        onde: 'Faltam:',
        r: 'O mural todo tem 7 × 8 = 56 quadradinhos. Faltam 56 − 20 = **36**.',
      },
      {
        p: 'Um jardim tem 5 linhas de 4 quadradinhos, com uma flor em cada um. Debinha disse: “São 9 flores”. Ela acertou? Por quê?',
        linhas: 2,
        r: '**Não.** Ela somou 5 + 4, que são dois lados da borda. Por dentro há 5 linhas de 4: 5 × 4 = **20 flores**.',
      },
    ],
    jogo: ['basico', 'Chão com um canto faltando'],
  },
  {
    titulo: 'Listar, separar e contar pelo complementar',
    assunto: 'Combinações',
    ideia:
      'Uma tabela mostra todos os pares, sem esquecer nenhum. Se algum par não vale, conte todos e tire o proibido.',
    partes: [
      {
        t: 'Cada linha encontra cada coluna',
        antes: [
          'O lanche da cantina tem um sanduíche e um suco. Há 3 sanduíches: queijo, frango e atum. Há 4 sucos: laranja, uva, maracujá e caju. **Quantos lanches diferentes dá para montar?**',
        ],
        fig: desenho(
          640,
          200,
          'Tabela com os 3 sanduíches nas linhas e os 4 sucos nas colunas. As casas estão numeradas de 1 a 12, e a casa de frango com uva está em destaque',
          tabela(
            10,
            6,
            [92, 108, 108, 108, 108],
            [
              ['', 'laranja', 'uva', 'maracujá', 'caju'],
              ['queijo', 1, 2, 3, 4],
              ['frango', 5, 6, 7, 8],
              ['atum', 9, 10, 11, 12],
            ],
            {
              h: 47,
              t: 18,
              marca: (l, c) => (l === 2 && c === 2 ? 'amarelo' : l && !c ? 'azulClaro' : null),
            },
          ),
          ...[4, 8, 12].map(
            (n, i) =>
              seta(544, 77 + i * 47, 568, 77 + i * 47, { b: 'cinza', e: 3 }) +
              txt(598, 84 + i * 47, n, { t: 21, c: n === 12 ? 'verde' : 'noite' }),
          ),
        ),
        depois: [
          'Cada casa é um lanche. A casa amarela é frango com uva. Cada sanduíche faz 4 lanches, um com cada suco. São 3 linhas de 4: 4, 8, **12 lanches**.',
        ],
      },
      {
        t: 'Contar todos e tirar o proibido',
        antes: [
          'Debinha faz cartões com um bichinho e uma cor de fundo. O sapo é verde e some no fundo verde, então esse cartão não vale. **Quantos cartões ela pode fazer?**',
        ],
        fig: desenho(
          640,
          190,
          'Tabela com sapo, gato e peixe nas linhas e os fundos verde, azul, amarelo e laranja nas colunas. O cartão do sapo no fundo verde está riscado',
          ...FUNDOS.map(([s], i) => txt(130 + i * 86, 16, s, { t: 16, c: 'cinza' })),
          ...BICHOS.map(
            ([s, bicho], l) =>
              txt(76, 56 + l * 56, s, { t: 17, a: 'end' }) +
              FUNDOS.map(
                ([, c], i) =>
                  ret(92 + i * 86, 26 + l * 56, 76, 48, { c, b: 'noite', e: 2, r: 7 }) +
                  bicho(130 + i * 86, 53 + l * 56),
              ).join(''),
          ),
          errado(160, 32, 15),
          etiqueta(536, 60, '3 × 4 = 12', { t: 20, w: 170 }),
          etiqueta(536, 126, '12 − 1 = 11', { t: 21, w: 170, fundo: 'amareloClaro' }),
        ),
        depois: [
          'São 3 bichinhos com 4 cores: 12 cartões ao todo. Tire o proibido e ficam **11 cartões**. Quando quase tudo pode, é mais fácil contar todos e **tirar o que não vale**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: contar os itens em vez dos pares',
      quem: D,
      diz: 'São 4 sabores e 3 bordas. 4 + 3 = 7: posso pedir 7 pizzas!',
      fig: desenho(
        640,
        170,
        'Tabela com 4 sabores nas linhas e 3 bordas nas colunas. Em cada casa há uma pizza diferente. Ao lado, a contagem 3, 6, 9 e 12',
        ...[0, 1, 2].map((b) => txt(240 + b * 90, 16, `borda ${b + 1}`, { t: 16, c: 'cinza' })),
        ...[0, 1, 2, 3].map(
          (s) =>
            txt(180, 46 + s * 35, `sabor ${s + 1}`, { t: 16, a: 'end', c: 'cinza' }) +
            [0, 1, 2]
              .map(
                (b) =>
                  ret(195 + b * 90, 23 + s * 35, 90, 35, { c: 'papel', b: 'cinza', e: 1.4 }) +
                  pizza(240 + b * 90, 40.5 + s * 35, s, b, 14.5),
              )
              .join('') +
            txt(494, 47 + s * 35, (s + 1) * 3, { t: 20, c: s === 3 ? 'verde' : 'noite' }),
        ),
      ),
      p: [
        '4 + 3 conta os itens do cardápio. Mas cada pizza é um **par**: um sabor com uma borda.',
        'Cada sabor faz 3 pizzas, uma com cada borda: 3, 6, 9, 12. São **12 pizzas** diferentes.',
      ],
    },
    lembre: 'Para contar pares, conte as casas da tabela, e não os itens soltos.',
    vez: [
      {
        p: 'O crachá tem um símbolo e uma cor. Quantos crachás há nesta tabela?',
        fig: desenho(
          600,
          126,
          'Tabela vazia com 3 símbolos nas linhas, estrela, círculo e triângulo, e 5 cores nas colunas',
          ...(['azul', 'coral', 'verde', 'amarelo', 'roxo'] as const).map((c, i) =>
            cartao(176 + i * 66, 2, '', { c, w: 56, h: 20 }),
          ),
          ...Array.from({ length: 15 }, (_, i) =>
            ret(171 + (i % 5) * 66, 27 + Math.floor(i / 5) * 32, 66, 32, {
              c: 'papel',
              b: 'cinza',
              e: 1.6,
            }),
          ),
          estrela(148, 44, 13, 'linha'),
          circ(148, 75, 11, { c: 'linha', b: 'noite', e: 2 }),
          poli(
            [
              [148, 95],
              [161, 118],
              [135, 118],
            ],
            { c: 'linha', b: 'noite', e: 2 },
          ),
        ),
        onde: 'Crachás:',
        r: 'São 3 linhas de 5 casas: 3 × 5 = **15 crachás**.',
      },
      {
        p: 'Dedé tem 4 camisetas e 5 bermudas. Só não usa a camiseta verde com a bermuda vermelha. De quantos jeitos ele pode se vestir?',
        onde: 'Jeitos:',
        r: 'Ao todo, são 4 × 5 = 20 pares. Um não vale: 20 − 1 = **19 jeitos**.',
      },
      {
        p: 'Debinha vai pôr uma capa e um adesivo no caderno. Ela tem 2 capas e 6 adesivos. São 8 ou 12 jeitos? Por quê?',
        linhas: 2,
        r: 'São **12**. Cada capa combina com os 6 adesivos: 2 × 6 = 12. A soma 2 + 6 = 8 só conta os itens soltos.',
      },
    ],
    jogo: ['basico', 'Adesivos de símbolo e moldura'],
  },
]
