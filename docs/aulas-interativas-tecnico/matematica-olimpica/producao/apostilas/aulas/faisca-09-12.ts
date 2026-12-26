import type { AulaDoAluno } from '../modelo'
import {
  balao,
  type Cor,
  certo,
  circ,
  desenho,
  errado,
  ret,
  rosto,
  seta,
  traco,
  txt,
} from '../pecas'
import { altura, arte, emPe, selo } from '../pecas-faisca'

type Ponto = [number, number]
const cartaBranca = (x: number, y: number, w: number, h: number, c: Cor = 'azulClaro') =>
  ret(x, y, w, h, { c: 'papel', b: c, e: 4, r: 18 })
const TOALHA = 'faisca-mat-dias-toalha'
/** A toalha no varão, como no banheiro da videoaula: solta, ela parece um livro. */
const pendurada = (x: number, y: number) =>
  traco(
    [
      [x - 66, y - 52],
      [x + 66, y - 52],
    ],
    { b: '#2f5fa8', e: 11 },
  ) + arte(TOALHA, x, y, 112)
/** Um momento da história, dentro de uma carta, com o lugar dele na ordem. */
const momento = (nome: string, x: number, n?: number) =>
  cartaBranca(x - 85, 8, 170, 186) +
  (nome === TOALHA ? pendurada(x, 112) : arte(nome, x + 4, 108, 134)) +
  (n ? selo(x - 70, 24, n, 'azul', 22) : '')

/** O cartão de quem conta com palavras: Debinha e, no balão, os quatro pares. */
const falando = (x: number, y: number) =>
  ret(x - 93, y - 107, 186, 226, { c: '#cc8446', r: 16 }) +
  ret(x - 90, y - 104, 180, 212, { c: '#fffdf5', b: '#ffcf7d', e: 7, r: 14 }) +
  balao(x - 62, y - 92, 140, [' ', ' '], { ponta: 'baixo' }) +
  (['coral', 'verde', 'azul', 'roxo'] as const)
    .map((c, i) => {
      const px = x - 34 + i * 28
      return (
        traco(
          [
            [px, y - 78],
            [px, y - 46],
          ],
          { b: c, e: 4 },
        ) +
        circ(px, y - 78, 7, { c }) +
        circ(px, y - 46, 7, { c })
      )
    })
    .join('') +
  rosto('debinha-crianca', x - 18, y + 48, 48)

/** Um dia do calendário: o número em cima e o que aconteceu dentro. */
const dia = (x: number, y: number, w: number, h: number, n: number, dentro = '', xis = false) =>
  ret(x, y, w, h, { c: 'papel', b: '#b9a6ec', e: 3, r: 12 }) +
  ret(x, y, w, h * 0.2, { c: 'roxo', r: 12 }) +
  ret(x, y + h * 0.1, w, h * 0.1, { c: 'roxo' }) +
  txt(x + w / 2, y + h * 0.165, n, { t: h * 0.17, f: 'titulo', c: 'papel' }) +
  dentro +
  (xis ? arte('faisca-mat-dias-xis', x + w / 2, y + h - w * 0.19, w * 0.27) : '')

const BOLA = 'faisca-mat-pistas-bola'
const LISTRADA = 'faisca-mat-pistas-listrada'
const DADO = 'faisca-mat-pistas-dado'
const DADO_LISTRADO = 'faisca-mat-pistas-listrado'
const REDONDO = 'faisca-mat-pistas-redondo'
const LISTRAS = 'faisca-mat-pistas-listras'

/** A caixa de frente transparente, com o que tem dentro. (x, y) é o canto de cima. */
const caixa = (x: number, y: number, w: number, dentro: string) => {
  const h = altura('faisca-mat-sacola-caixa-frente', w)
  return (
    arte('faisca-mat-sacola-caixa-fundo', x + w / 2, y + h / 2, w) +
    dentro +
    arte('faisca-mat-sacola-caixa-frente', x + w / 2, y + h / 2, w)
  )
}
const CARRO = (c: 'vermelho' | 'verde') => `faisca-mat-sacola-carro-${c}`
const BRINQUEDO = 'faisca-mat-sacola-bola'
/** Os brinquedos da caixa de Dedé: dois carrinhos e duas bolas, como na videoaula. */
const misturada = (x: number, y: number, w: number, carros: ('vermelho' | 'verde')[]) => {
  const e = w / 680
  const chao = y + 296 * e
  return caixa(
    x,
    y,
    w,
    carros
      .map((c) => emPe(CARRO(c), x + (c === 'vermelho' ? 150 : 420) * e, chao, 190 * e))
      .join('') +
      emPe(BRINQUEDO, x + 288 * e, chao, 104 * e) +
      emPe(BRINQUEDO, x + 574 * e, chao, 104 * e),
  )
}
/** A sacola transparente, com as figuras nas posições dadas (de 0 a 1 dentro dela). */
const sacola = (x: number, y: number, w: number, dentro: [string, number, number, number][]) => {
  const h = altura('faisca-mat-sacola-sacola-fundo', w)
  return (
    arte('faisca-mat-sacola-sacola-fundo', x + w / 2, y + h / 2, w) +
    dentro.map(([n, a, b, l]) => arte(n, x + a * w, y + b * h, l * w)).join('') +
    arte('faisca-mat-sacola-sacola-frente', x + w / 2, y + h / 2, w)
  )
}
const ESTRELA = 'faisca-mat-sacola-ficha-estrela'
const LUA = 'faisca-mat-sacola-ficha-lua'
const tres = (a: string, b: string, c: string): [string, number, number, number][] => [
  [a, 0.31, 0.72, 0.37],
  [b, 0.69, 0.72, 0.37],
  [c, 0.5, 0.45, 0.37],
]

const BONECA = 'faisca-mat-pares-boneca'
const CARROS = ['verde', 'roxo', 'laranja', 'vermelho']
const tapetinho = (h: number) => ret(4, 4, 632, h - 8, { c: '#dff7ee', b: '#7fd3b8', e: 5, r: 26 })
const liga = (a: Ponto, b: Ponto, c: Cor = 'verde') =>
  traco([a, b], { b: c, e: 5 }) +
  [a, b].map(([x, y]) => circ(x, y, 7, { c: 'papel', b: c, e: 4 })).join('')

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Antes, depois e o que se repete no dia',
    assunto: 'Tempo',
    ideia: 'Tem coisa que vem antes e coisa que vem depois.',
    partes: [
      {
        t: 'Lavar, enxaguar e secar',
        antes: ['Dedé vai lavar as mãos. **O que vem primeiro? E depois?**'],
        fig: desenho(
          640,
          205,
          'Três figuras em ordem: 1, o sabão; 2, a água; 3, a toalha',
          momento('faisca-mat-dias-lavar', 95, 1),
          seta(190, 100, 224, 100, { b: 'roxo', e: 6 }),
          momento('faisca-mat-dias-enxaguar', 320, 2),
          seta(415, 100, 449, 100, { b: 'roxo', e: 6 }),
          momento(TOALHA, 545, 3),
        ),
        depois: ['Primeiro, o sabão. Depois, a água. Por último, a toalha.'],
      },
      {
        t: 'Os dias que passaram',
        antes: [
          'Dedé achou o casulo no dia 1. A borboleta saiu no dia 3. **Quantos dias passaram?**',
        ],
        fig: desenho(
          640,
          250,
          'Três dias do calendário: o casulo no dia 1, um xis no dia 2, e a borboleta com outro xis no dia 3',
          dia(45, 5, 160, 235, 1, arte('faisca-mat-dias-registro', 125, 120, 140)),
          dia(240, 5, 160, 235, 2, arte('faisca-mat-dias-registro', 320, 120, 140), true),
          dia(435, 5, 160, 235, 3, arte('faisca-mat-dias-borboleta', 515, 118, 122), true),
        ),
        depois: ['O dia 1 é o começo. Conte os xis: 1, 2. Passaram 2 dias.'],
      },
    ],
    engano: {
      t: 'Será?',
      quem: 'zappy',
      diz: 'E se a toalha vier primeiro e a água depois?',
      fig: desenho(
        640,
        190,
        'A toalha, depois a água, e no fim uma mão molhada, pingando',
        momento(TOALHA, 95),
        seta(190, 100, 224, 100, { b: 'roxo', e: 6 }),
        momento('faisca-mat-dias-enxaguar', 320),
        seta(415, 100, 449, 100, { b: 'roxo', e: 6 }),
        cartaBranca(460, 8, 170, 186, 'coral'),
        arte('faisca-mat-dias-mao', 545, 78, 146),
        arte('faisca-mat-dias-gotas', 545, 148, 140),
      ),
      p: ['As mãos ficam molhadas! Para secar, a toalha vem por último.'],
    },
    lembre: 'O primeiro dia é o começo. Conte os outros.',
    vez: [
      {
        p: 'O que a gente calça primeiro: o tênis ou a meia?',
        fig: desenho(
          600,
          130,
          'Um pé descalço, um tênis e uma meia',
          arte('faisca-ordem-pe', 90, 65, 160),
          arte('faisca-ordem-tenis', 310, 62, 160),
          arte('faisca-ordem-meia', 510, 72, 170),
        ),
        linhas: 0,
        r: '**A meia**. O tênis vem depois, por cima dela.',
      },
      {
        p: 'Hoje é dia 1. A festa é no dia 5. Quantos dias faltam?',
        fig: desenho(
          600,
          140,
          'Cinco dias do calendário: Debinha no dia 1 e um bolo de festa no dia 5',
          ...[1, 2, 3, 4, 5].map((n, i) =>
            dia(
              8 + i * 119,
              4,
              108,
              130,
              n,
              n === 1
                ? rosto('debinha-crianca', 62, 82, 38)
                : n === 5
                  ? arte('clube-arq-bolo', 8 + i * 119 + 54, 82, 88)
                  : '',
            ),
          ),
        ),
        linhas: 0,
        r: '**4 dias**. O dia 1 é o começo. Conte os dias 2, 3, 4 e 5.',
      },
    ],
    jogo: ['basico', 'O que vem primeiro?'],
  },
  {
    titulo: 'O que as pistas deixam escolher',
    assunto: 'Pistas',
    ideia: 'A pista ajuda a escolher. Confira uma por uma.',
    partes: [
      {
        t: 'Uma pista ajuda a escolher',
        antes: ['Debinha escolheu uma coisa. A pista: **é redonda. O que é?**'],
        fig: desenho(
          640,
          235,
          'A pista é um desenho redondo; na mesa há um dado, uma bola e um livro',
          rosto('debinha-crianca', 250, 44, 42),
          arte(REDONDO, 370, 46, 112),
          arte(DADO, 115, 170, 126),
          arte(BOLA, 320, 170, 126),
          arte('faisca-mat-pistas-livro', 525, 170, 126),
        ),
        depois: ['É a bola! O dado e o livro têm cantos.'],
      },
      {
        t: 'Duas pistas, as duas valem',
        antes: ['Agora são duas pistas: **é redondo e tem listras. O que é?**'],
        fig: desenho(
          640,
          235,
          'As pistas são um desenho redondo e um desenho de listras; na mesa há uma bola lisa, uma bola listrada e um dado listrado',
          arte(REDONDO, 250, 46, 112),
          arte(LISTRAS, 390, 46, 112),
          arte(BOLA, 115, 170, 126),
          arte(LISTRADA, 320, 170, 126),
          arte(DADO_LISTRADO, 525, 170, 126),
        ),
        depois: ['É a bola listrada! Ela combina com as duas pistas.'],
      },
    ],
    engano: {
      t: 'Será?',
      quem: 'zappy',
      diz: 'O dado tem listras. Então ele também serve!',
      fig: desenho(
        640,
        188,
        'A bola lisa é redonda e não tem listras; a bola listrada é redonda e tem listras; o dado tem listras e não é redondo',
        ...[BOLA, LISTRADA, DADO_LISTRADO].map((n, i) => arte(n, 235 + i * 155, 36, 68)),
        arte(REDONDO, 85, 100, 66),
        arte(LISTRAS, 85, 158, 66),
        traco(
          [
            [40, 129],
            [600, 129],
          ],
          { b: 'linha', e: 2 },
        ),
        ...[0, 1, 2].flatMap((i) => [
          i < 2 ? certo(235 + i * 155, 100, 19) : errado(235 + i * 155, 100, 19),
          i > 0 ? certo(235 + i * 155, 158, 19) : errado(235 + i * 155, 158, 19),
        ]),
      ),
      p: ['O dado tem cantos: não é redondo. Só a bola listrada serve.'],
    },
    lembre: 'Duas pistas? As duas precisam combinar.',
    vez: [
      {
        p: 'Escolhi um bicho. A pista é: tem asas. Quem é?',
        fig: desenho(
          600,
          130,
          'Um caracol, uma abelha e um sapo',
          arte('faisca-grupo-caracol', 100, 70, 150),
          arte('faisca-voo-abelha', 300, 65, 126),
          arte('clube-sapo', 490, 68, 120),
        ),
        linhas: 0,
        r: '**A abelha**. O caracol e o sapo não têm asas.',
      },
      {
        p: 'Agora são duas pistas: é um urso e usa chapéu. Quem é?',
        fig: desenho(
          600,
          150,
          'Um sapo de chapéu, um urso sem chapéu e um urso de chapéu',
          emPe('clube-sapo', 100, 146, 100),
          arte('faisca-cartola', 100, 33, 78),
          emPe('urso-mel', 300, 146, 90),
          emPe('urso-cacau', 500, 146, 90),
          arte('faisca-cartola', 500, 24, 78),
        ),
        linhas: 0,
        r: '**O último**. Ele é um urso e usa chapéu. O sapo só combina com uma pista.',
      },
    ],
    jogo: ['basico', 'Quem é o monstrinho?'],
  },
  {
    titulo: 'Pode, não pode, vai acontecer',
    assunto: 'Chance',
    ideia: 'Só pode sair o que está lá dentro.',
    partes: [
      {
        t: 'O que está lá dentro',
        antes: ['Dedé vai pegar um brinquedo sem olhar. **Pode sair uma boneca?**'],
        fig: desenho(
          640,
          235,
          'Uma caixa com dois carrinhos e duas bolas; ao lado, o carrinho e a bola com sinal de certo e a boneca com um xis',
          misturada(4, 12, 356, ['vermelho', 'verde']),
          ...(['carrinho', 'bola', 'boneca'] as const).map(
            (n, i) =>
              arte(`faisca-mat-sacola-cartao-${n}`, 412 + i * 91, 72, 86) +
              arte(`faisca-mat-sacola-sinal-${i < 2 ? 'pode' : 'nao'}`, 412 + i * 91, 160, 58),
          ),
        ),
        depois: ['Não pode. Na caixa só tem carrinho e bola.'],
      },
      {
        t: 'Quando só tem um tipo',
        antes: ['Dedé guardou só bolas no saco. **O que vai sair?**'],
        fig: desenho(
          640,
          225,
          'Do saco só com bolas sai uma bola, com certeza; da caixa com carrinhos e bolas, talvez saia bola',
          arte('faisca-mat-sacola-saco-fundo', 100, 112, 190),
          arte(BRINQUEDO, 100, 119, 42),
          arte(BRINQUEDO, 76, 156, 42),
          arte(BRINQUEDO, 124, 156, 42),
          arte('faisca-mat-sacola-saco-frente', 100, 112, 190),
          seta(200, 130, 232, 130, { b: 'roxo', e: 6 }),
          arte(BRINQUEDO, 278, 130, 72),
          arte('faisca-mat-sacola-sinal-vai', 278, 56, 58),
          misturada(376, 92, 256, ['vermelho', 'verde']),
          arte('faisca-mat-sacola-sinal-talvez', 504, 56, 58),
        ),
        depois: ['Do saco, sai bola com certeza. Da caixa, talvez.'],
      },
    ],
    engano: {
      t: 'Será?',
      quem: 'dede-crianca',
      diz: 'Saiu um carrinho! Agora só vai sair carrinho.',
      fig: desenho(
        640,
        185,
        'O carrinho vermelho volta para a caixa, onde estão um carrinho verde e duas bolas',
        misturada(300, 5, 330, ['verde']),
        emPe(CARRO('vermelho'), 100, 150, 130),
        seta(172, 118, 292, 118, { b: 'roxo', e: 6, curva: 24 }),
      ),
      p: ['O carrinho voltou para a caixa. A bola também pode sair!'],
    },
    lembre: 'Olhe dentro. O que está lá pode sair.',
    vez: [
      {
        p: 'Pode sair um patinho desta caixa?',
        fig: desenho(
          600,
          160,
          'Uma caixa de frente transparente com dois ursinhos e um patinho',
          caixa(
            155,
            4,
            290,
            emPe('urso-mel', 226, 132, 68) +
              emPe('faisca-mat-patinho', 300, 130, 72) +
              emPe('urso-cacau', 374, 132, 68),
          ),
        ),
        linhas: 0,
        r: '**Pode**. Tem 1 patinho lá dentro, com os ursinhos.',
      },
      {
        p: 'De qual sacola vai sair uma lua, com certeza?',
        fig: desenho(
          600,
          160,
          'Três sacolas: a primeira com duas luas e uma estrela, a segunda com três luas, a terceira com duas estrelas e uma lua',
          sacola(38, 4, 122, tres(LUA, ESTRELA, LUA)),
          sacola(239, 4, 122, tres(LUA, LUA, LUA)),
          sacola(440, 4, 122, tres(ESTRELA, ESTRELA, LUA)),
        ),
        linhas: 0,
        r: '**Da sacola do meio**: só tem lua. Nas outras, também pode sair estrela.',
      },
    ],
    jogo: ['basico', 'O que vai sair do saquinho?'],
  },
  {
    titulo: 'Mostre como você descobriu',
    assunto: 'Explicar',
    ideia: 'Fazer pares mostra se é o mesmo tanto.',
    partes: [
      {
        t: 'Fila comprida engana',
        antes: ['Olhe as duas filas. **Tem mais carrinhos do que bonecas?**'],
        fig: desenho(
          640,
          250,
          'Quatro carrinhos bem separados e quatro bonecas juntinhas; uma linha liga cada carrinho a uma boneca',
          tapetinho(250),
          ...CARROS.map((c, i) => {
            const x = 90 + i * 153
            const b = 209 + i * 74
            return (
              liga([x, 90], [b, 140]) +
              arte(`faisca-mat-carro-${c}`, x, 50, 122) +
              arte(BONECA, b, 192, 68)
            )
          }),
        ),
        depois: ['Cada carrinho tem uma boneca. É o mesmo tanto!'],
      },
      {
        t: 'Mostrar como descobriu',
        antes: ['É o mesmo tanto. **Como você mostra isso para alguém?**'],
        fig: desenho(
          640,
          240,
          'Três cartões: uma mão aponta o carrinho e a boneca do par, uma mão mostra quatro dedos, e Debinha fala o que descobriu',
          ...['apontar', 'dedos'].map((n, i) =>
            arte(`faisca-mat-pares-cartao-${n}`, 105 + i * 215, 120, 186),
          ),
          falando(535, 111),
        ),
        depois: ['Aponte os pares, mostre com os dedos ou fale.'],
      },
    ],
    engano: {
      t: 'Será?',
      quem: 'debinha-crianca',
      diz: 'Fiz um montinho. Agora tem menos bonecas!',
      fig: desenho(
        640,
        188,
        'As mesmas quatro bonecas em roda, espalhadas e num montinho',
        ...['roda', 'espalhadas', 'montinho'].map((n, i) =>
          arte(`faisca-mat-pares-cartao-${n}`, 120 + i * 200, 94, 146),
        ),
      ),
      p: ['Ninguém tirou e ninguém pôs. São 4 bonecas em cada cartão.'],
    },
    lembre: 'Ninguém sobrou? É o mesmo tanto.',
    vez: [
      {
        p: 'Tem uma bola para cada ursinho? Faça pares.',
        fig: desenho(
          600,
          150,
          'Três ursinhos juntinhos e três bolas bem separadas',
          ...['faisca-mat-canela', 'urso-mel', 'urso-cacau'].map((n, i) =>
            arte(n, 226 + i * 74, 42, 66),
          ),
          ...[0, 1, 2].map((i) => arte(BRINQUEDO, 60 + i * 240, 120, 54)),
        ),
        linhas: 0,
        r: '**Tem**. São 3 ursinhos e 3 bolas. Ninguém sobra.',
      },
      {
        p: 'Tem mais flores ou mais abelhas? Diga como descobriu.',
        fig: desenho(
          600,
          150,
          'Cinco flores bem separadas e seis abelhas juntinhas',
          ...[0, 1, 2, 3, 4].map((i) => arte('faisca-ordem-flor', 50 + i * 125, 38, 70)),
          ...[0, 1, 2, 3, 4, 5].map((i) => arte('faisca-guarde-abelha', 142 + i * 63, 116, 60)),
        ),
        linhas: 0,
        r: '**Mais abelhas**. São 6 abelhas e 5 flores: 1 abelha fica sem par.',
      },
    ],
    jogo: ['basico', 'Mostre do seu jeito'],
  },
]
