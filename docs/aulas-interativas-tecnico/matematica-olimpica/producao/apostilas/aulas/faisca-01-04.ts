import type { AulaDoAluno } from '../modelo'
import { type Cor, circ, desenho, errado, ret, rosto, seta, traco, txt } from '../pecas'
import { arte, cenario, emPe, moldura, selo } from '../pecas-faisca'

/** Os quatro ursinhos da aula, sempre na mesma ordem. O último é o do laço azul. */
const URSOS = ['faisca-mat-canela', 'urso-mel', 'urso-cacau', 'faisca-mat-laco'] as const
const tapete = (x: number, y: number, w: number, h: number) =>
  ret(x, y, w, h, { c: '#fff1cf', b: '#f0b45a', e: 4, r: 26 })

/** A lagoa da praça, com a água de ponta a ponta. */
const PATO = 'faisca-mat-patinho'
const lagoa = (h: number, topo: number) =>
  cenario('faisca-mat-lagoa', [230, topo], 640 / 1690, 640, h)
const NA_AGUA: [number, number][] = [
  [105, 0],
  [215, 34],
  [325, -6],
]

/** Uma garagem com quatro vagas: (x, y) é o meio do alto dela. */
const GARAGEM = { w: 420, h: 754, vagas: [256, 404, 552, 700] }
const garagem = (
  cor: 'azul' | 'amarela',
  x: number,
  y: number,
  h: number,
  carros: (string | null)[],
) => {
  const e = h / GARAGEM.h
  return (
    arte(`faisca-mat-garagem-${cor}`, x, y + h / 2, GARAGEM.w * e) +
    carros
      .map((c, i) =>
        c ? emPe(`faisca-mat-carro-${c}`, x, y + (GARAGEM.vagas[i]! - 6) * e, 238 * e) : '',
      )
      .join('')
  )
}
/** O meio da vaga `i`, contando de cima, e a metade da largura dela. */
const vaga = (y: number, h: number, i: number) => y + ((GARAGEM.vagas[i]! - 66) * h) / GARAGEM.h
const MEIA_VAGA = 158 / GARAGEM.h
const par = (x1: number, x2: number, y: number) =>
  traco(
    [
      [x1, y],
      [x2, y],
    ],
    { b: 'verde', e: 5 },
  ) +
  circ(x1, y, 8, { c: 'papel', b: 'verde', e: 5 }) +
  circ(x2, y, 8, { c: 'papel', b: 'verde', e: 5 })
const vagaMarcada = (x: number, y: number, h: number, i: number, c: Cor = 'coral') => {
  const l = MEIA_VAGA * h
  return moldura(x - l, vaga(y, h, i) - 0.088 * h, l * 2, 0.176 * h, c, 8)
}

/** O colar: contas numa fila, com o fio por trás. `null` é a vaga da próxima. */
const REDONDA = 'faisca-mat-conta-rosa'
const QUADRADA = 'faisca-mat-conta-azul'
const TRIO = [REDONDA, REDONDA, QUADRADA]
const fila = (nomes: (string | null)[], x: number, y: number, passo: number, w: number) =>
  nomes
    .map((n, i) =>
      n
        ? arte(n, x + i * passo, y, w)
        : ret(x + i * passo - w / 2, y - w / 2, w, w, {
            c: 'amareloClaro',
            b: '#d99a00',
            e: 3,
            r: 16,
            tracejado: true,
          }) + txt(x + i * passo, y + w * 0.27, '?', { t: w * 0.75, f: 'titulo' }),
    )
    .join('')
/** O colar de Debinha: o pedacinho duas vezes, cada um na sua moldura, e a próxima conta. */
const colar = (y: number, proxima: string | null) =>
  traco(
    [
      [2, y],
      [636, y],
    ],
    { b: '#b98549', e: 6 },
  ) +
  [52, 312]
    .map((x) => moldura(x - 44, y - 53, 252, 106, 'roxo', 24) + fila(TRIO, x, y, 82, 72))
    .join('') +
  fila([proxima], 576, y, 0, 72)

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Um lugar para cada peça',
    assunto: 'Contar',
    ideia: 'Um em cada lugar mostra se sobra ou se falta.',
    partes: [
      {
        t: 'Um ursinho em cada cadeira',
        antes: ['Dedé tem 3 cadeirinhas e 4 ursinhos. **Tem lugar para todos?**'],
        fig: desenho(
          640,
          230,
          'Três cadeirinhas, cada uma com um ursinho, e um ursinho de laço azul em pé no chão, sem cadeira',
          ret(10, 196, 620, 26, { c: '#ffd9a0', r: 13 }),
          ...[90, 240, 390].map(
            (x, i) => emPe('cadeirinha', x, 208, 140) + emPe(URSOS[i]!, x, 128, 104),
          ),
          emPe(URSOS[3], 555, 208, 116),
        ),
        depois: ['O ursinho de laço azul ficou sem lugar. Falta 1 cadeira.'],
      },
      {
        t: 'Contar cada um uma vez',
        antes: ['Dedé espalhou os ursinhos. **Quantos são? Conte com o dedo.**'],
        fig: desenho(
          640,
          240,
          'Os quatro ursinhos espalhados no tapete, com os números 1, 2, 3 e 4 na ordem da contagem',
          tapete(10, 5, 620, 230),
          traco(
            [
              [95, 85],
              [245, 150],
              [400, 85],
              [550, 150],
            ],
            { b: 'verde', e: 4, tracejado: true },
          ),
          ...(
            [
              [95, 85],
              [245, 150],
              [400, 85],
              [550, 150],
            ] as const
          ).map(([x, y], i) => arte(URSOS[i]!, x, y, 104) + selo(x + 54, y - 42, i + 1)),
        ),
        depois: ['O último número diz quantos são: 4 ursinhos.'],
      },
    ],
    engano: {
      t: 'Será?',
      quem: 'dede-crianca',
      diz: 'Espalhei os ursinhos. Agora tem mais!',
      fig: desenho(
        640,
        165,
        'De um lado, os quatro ursinhos juntinhos; do outro, os mesmos quatro espalhados',
        tapete(5, 5, 290, 155),
        tapete(345, 5, 290, 155),
        ...URSOS.map((u, i) => arte(u, 53 + i * 65, 84, 62)),
        ...(
          [
            [385, 50],
            [450, 114],
            [527, 50],
            [594, 112],
          ] as const
        ).map(([x, y], i) => arte(URSOS[i]!, x, y, 62)),
        seta(303, 84, 337, 84, { b: 'roxo', e: 6 }),
      ),
      p: ['Ninguém chegou e ninguém saiu. Conte os dois tapetes: tem 4 em cada um.'],
    },
    lembre: 'Toque em cada um só uma vez. O último número diz quantos são.',
    vez: [
      {
        p: 'Dê uma bola para cada boneca. Quantas ficam sem?',
        fig: desenho(
          600,
          150,
          'Cinco bonecas em fila e três bolas embaixo',
          ...[0, 1, 2, 3, 4].map((i) => arte('faisca-mat-sacola-boneca', 72 + i * 114, 52, 78)),
          ...[0, 1, 2].map((i) => arte('faisca-mat-sacola-bola', 72 + i * 114, 134, 54)),
        ),
        linhas: 0,
        r: '**2 bonecas** ficam sem bola. São 5 bonecas e só 3 bolas.',
      },
      {
        p: 'Quantas borboletas você vê? Toque em cada uma só uma vez.',
        fig: desenho(
          600,
          150,
          'Seis borboletas espalhadas',
          ...(
            [
              [60, 42],
              [150, 104],
              [255, 44],
              [345, 108],
              [445, 46],
              [540, 102],
            ] as const
          ).map(([x, y], i) =>
            arte('faisca-grupo-borboleta', x, y, 78, { gira: [-12, 10, 6, -8, 12, -6][i] }),
          ),
        ),
        linhas: 0,
        r: '**6 borboletas**. O último número da contagem diz quantas são.',
      },
    ],
    jogo: ['basico', 'Cada passarinho no seu ninho'],
  },
  {
    titulo: 'O que chegou e o que saiu',
    assunto: 'Juntar e tirar',
    ideia: 'Veja quem chegou e quem saiu. Depois, conte.',
    partes: [
      {
        t: 'Chegaram mais patinhos',
        antes: ['Tinha 3 patinhos na lagoa. Chegaram mais 2. **Quantos são agora?**'],
        fig: desenho(
          640,
          245,
          'Três patinhos na lagoa e mais dois chegando pela direita, contados de 1 a 5',
          lagoa(245, 345),
          ...NA_AGUA.map(([x, y], i) => arte(PATO, x, 105 + y, 94) + selo(x + 8, 172 + y, i + 1)),
          ...(
            [
              [428, 74],
              [502, 142],
            ] as const
          ).map(
            ([x, y], i) =>
              arte(PATO, x, y, 94) +
              seta(x + 106, y - 8, x + 60, y, { b: 'roxo', e: 6 }) +
              selo(x - 22, y + 61, i + 4),
          ),
        ),
        depois: ['Conte todos: 1, 2, 3, 4, 5. São 5 patinhos.'],
      },
      {
        t: 'Saíram dois patinhos',
        antes: ['Agora 2 patinhos foram para o ninho. **Quantos ficaram na água?**'],
        fig: desenho(
          640,
          245,
          'Três patinhos na água, contados de 1 a 3, e dois patinhos no ninho, fora da água',
          lagoa(245, 345),
          ...NA_AGUA.map(([x, y], i) => arte(PATO, x, 105 + y, 94) + selo(x + 8, 172 + y, i + 1)),
          seta(390, 128, 452, 140, { b: 'roxo', e: 6 }),
          ninho(548, 190),
        ),
        depois: ['Conte só os que estão na água: 1, 2, 3. Ficaram 3.'],
      },
    ],
    engano: {
      t: 'Será?',
      quem: 'debinha-crianca',
      diz: 'Contei os patinhos. Tem 5 na água!',
      fig: desenho(
        640,
        185,
        'A contagem errada: 1, 2 e 3 na água, e 4 e 5 nos patinhos que já estão no ninho',
        lagoa(185, 420),
        ...NA_AGUA.map(
          ([x, y], i) => arte(PATO, x, 66 + y * 0.8, 84) + selo(x + 8, 126 + y * 0.8, i + 1),
        ),
        ninho(540, 140),
        selo(500, 54, 4, 'coral'),
        selo(577, 54, 5, 'coral'),
        errado(539, 25, 17),
      ),
      p: ['Os 2 do ninho já saíram da água. Conte só quem ficou: são 3.'],
    },
    lembre: 'Chegou? A turma cresce. Saiu? A turma diminui.',
    vez: [
      {
        p: 'Tinha 1 sapinho. Chegaram mais 3. Quantos são agora?',
        fig: desenho(
          600,
          135,
          'Um sapinho em cima de uma pedra e três sapinhos chegando pela direita',
          arte('faisca-mat-rio-pedra', 95, 100, 170),
          emPe('clube-sapo', 95, 88, 82),
          ...[0, 1, 2].map(
            (i) =>
              emPe('clube-sapo', 300 + i * 130, 118, 82) +
              seta(250 + i * 130, 76, 222 + i * 130, 76, { b: 'roxo', e: 5 }),
          ),
        ),
        linhas: 0,
        r: '**4 sapinhos**. Conte o que estava na pedra e os 3 que chegaram.',
      },
      {
        p: 'Eram 6 abelhas. 3 foram embora. Quantas ficaram?',
        fig: desenho(
          600,
          150,
          'Três abelhas em volta de uma flor e três abelhas voando para longe',
          arte('faisca-voo-flor', 130, 82, 130),
          arte('faisca-guarde-abelha', 45, 60, 68),
          arte('faisca-guarde-abelha', 130, 34, 68),
          arte('faisca-guarde-abelha', 215, 72, 68),
          ...[0, 1, 2].map(
            (i) =>
              arte('faisca-guarde-abelha', 330 + i * 104, 112 - i * 34, 70) +
              seta(368 + i * 104, 100 - i * 34, 394 + i * 104, 88 - i * 34, { b: 'roxo', e: 5 }),
          ),
        ),
        linhas: 0,
        r: 'Ficaram **3 abelhas**. As outras 3 já foram embora.',
      },
    ],
    jogo: ['basico', 'O barquinho dos sapos'],
  },
  {
    titulo: 'Como deixar os grupos iguais',
    assunto: 'Comparar',
    ideia: 'Faça pares para ver onde tem mais. Passar um pode deixar igual.',
    partes: [
      {
        t: 'Quem sobra sem par',
        antes: ['Dedé guardou os carrinhos em duas garagens. **Qual tem mais?**'],
        fig: desenho(
          640,
          260,
          'A garagem azul com quatro carrinhos e a amarela com dois; dois pares ligados e dois carrinhos da azul sem par',
          garagem('azul', 150, 0, 260, ['verde', 'roxo', 'laranja', 'vermelho']),
          garagem('amarela', 490, 0, 260, ['rosa', 'turquesa']),
          par(212, 428, vaga(0, 260, 0)),
          par(212, 428, vaga(0, 260, 1)),
          vagaMarcada(150, 0, 260, 2),
          vagaMarcada(150, 0, 260, 3),
        ),
        depois: ['Sobram 2 carrinhos sem par. A garagem azul tem mais.'],
      },
      {
        t: 'Passar um deixa igual',
        antes: ['O carrinho vermelho mudou. **Quantos em cada garagem?**'],
        fig: desenho(
          640,
          260,
          'O carrinho vermelho saiu da garagem azul e entrou na amarela; cada garagem ficou com três carrinhos e os três pares estão ligados',
          garagem('azul', 150, 0, 260, ['verde', 'roxo', 'laranja']),
          garagem('amarela', 490, 0, 260, ['rosa', 'turquesa', 'vermelho']),
          ...[0, 1, 2].map((i) => par(212, 428, vaga(0, 260, i))),
          seta(208, vaga(0, 260, 3), 424, vaga(0, 260, 2) + 22, { b: 'coral', e: 6, curva: -20 }),
          txt(48, 145, '3', { t: 60, f: 'titulo' }),
          txt(592, 145, '3', { t: 60, f: 'titulo' }),
        ),
        depois: ['3 na azul e 3 na amarela. Todos têm par!'],
      },
    ],
    engano: {
      t: 'Será?',
      quem: 'dede-crianca',
      diz: 'Sobram 2 na azul. Vou passar os 2!',
      fig: desenho(
        640,
        188,
        'Passando dois, a garagem azul fica com dois carrinhos e a amarela com quatro; agora dois da amarela ficam sem par',
        garagem('azul', 180, 0, 188, ['verde', 'roxo']),
        garagem('amarela', 460, 0, 188, ['rosa', 'turquesa', 'laranja', 'vermelho']),
        par(226, 414, vaga(0, 188, 0)),
        par(226, 414, vaga(0, 188, 1)),
        seta(226, vaga(0, 188, 2), 412, vaga(0, 188, 2), { b: 'coral', e: 6 }),
        seta(226, vaga(0, 188, 3), 412, vaga(0, 188, 3), { b: 'coral', e: 6 }),
        txt(92, 108, '2', { t: 54, f: 'titulo' }),
        txt(548, 108, '4', { t: 54, f: 'titulo' }),
      ),
      p: ['Agora a amarela tem mais! Passe só 1 e fica igual.'],
    },
    lembre: 'Quem sobra sem par mostra onde tem mais.',
    vez: [
      {
        p: 'Quem tem mais bolas? Faça pares com o dedo.',
        fig: desenho(
          600,
          150,
          'Dedé com quatro bolas e Debinha com cinco bolas',
          rosto('dede-crianca', 45, 36, 34, 'azulClaro'),
          rosto('debinha-crianca', 45, 114, 34),
          ...[0, 1, 2, 3].map((i) => arte('faisca-mat-sacola-bola', 140 + i * 92, 36, 62)),
          ...[0, 1, 2, 3, 4].map((i) => arte('faisca-mat-sacola-bola', 140 + i * 92, 114, 62)),
        ),
        linhas: 0,
        r: '**Debinha**. Ela tem 5 bolas e Dedé tem 4. Uma bola fica sem par.',
      },
      {
        p: 'Passe 1 peixinho para ficar igual. Quantos em cada um?',
        fig: desenho(
          600,
          150,
          'Um aquário com três peixinhos e outro com um peixinho',
          aquario(20, 5, 250, [
            [70, 48],
            [180, 56],
            [112, 92],
          ]),
          aquario(330, 5, 250, [[125, 70]]),
        ),
        linhas: 0,
        r: '**2 em cada um**. Um aquário perde 1 e o outro ganha 1.',
      },
    ],
    jogo: ['basico', 'A balança das maçãs'],
  },
  {
    titulo: 'A parte que recomeça',
    assunto: 'Repetir',
    ideia: 'Um pedacinho pode voltar sempre igual, na mesma ordem. Ele diz o que vem depois.',
    partes: [
      {
        t: 'O pedacinho que volta',
        antes: ['Debinha faz um colar. **Que pedacinho aparece duas vezes?**'],
        fig: desenho(
          640,
          200,
          'Um colar com redonda, redonda, quadrada, e de novo redonda, redonda, quadrada; depois, um lugar com interrogação',
          colar(134, null),
          seta(134, 66, 394, 66, { b: 'roxo', e: 6, curva: 20 }),
          txt(264, 24, 'de novo!', { t: 28, f: 'titulo', c: 'roxo' }),
        ),
        depois: ['Redonda, redonda, quadrada. Agora vem uma redonda de novo.'],
      },
      {
        t: 'Um ritmo com o corpo',
        antes: ['Faça junto: palma, mesa, palma, mesa. **E agora, o que vem?**'],
        fig: desenho(
          640,
          240,
          'Cinco cartas em fila: palma, toque na mesa, palma, toque na mesa e uma carta com interrogação',
          ...['palma', 'toque', 'palma', 'toque', 'proxima'].map((c, i) =>
            arte(`faisca-mat-carta-${c}`, [70, 184, 322, 436, 566][i]!, 158, 108),
          ),
          moldura(6, 84, 242, 150, 'roxo', 22),
          moldura(258, 84, 242, 150, 'roxo', 22),
          seta(127, 74, 379, 74, { b: 'roxo', e: 6, curva: 20 }),
          txt(253, 32, 'de novo!', { t: 28, f: 'titulo', c: 'roxo' }),
        ),
        depois: ['Vem a palma! O pedacinho que volta é: palma, mesa.'],
      },
    ],
    engano: {
      t: 'Será?',
      quem: 'dede-crianca',
      diz: 'Acabou na quadrada. Vem outra quadrada!',
      fig: desenho(
        640,
        120,
        'O colar com uma quadrada a mais no fim, marcada como errada',
        colar(62, QUADRADA),
        errado(610, 24, 17),
      ),
      p: ['A quadrada é o fim do pedacinho. Agora ele volta ao começo: vem uma redonda.'],
    },
    lembre: 'Depois do fim, o pedacinho recomeça.',
    vez: [
      {
        p: 'O que vem agora: a borboleta ou a flor?',
        fig: desenho(
          600,
          100,
          'Borboleta, flor, flor, borboleta, flor, flor e um lugar com interrogação',
          fila(
            [
              ...['faisca-grupo-borboleta', 'faisca-ordem-flor', 'faisca-ordem-flor'],
              ...['faisca-grupo-borboleta', 'faisca-ordem-flor', 'faisca-ordem-flor'],
              null,
            ],
            45,
            50,
            85,
            78,
          ),
        ),
        linhas: 0,
        r: '**A borboleta**. O pedacinho é: borboleta, flor, flor. Depois ele recomeça.',
      },
      {
        p: 'Que pedacinho se repete? Mostre com o dedo.',
        fig: desenho(
          600,
          100,
          'Carrinho, bola, estrela, carrinho, bola, estrela',
          ...[0, 1].flatMap((i) => [
            arte('faisca-mat-carro-vermelho', 52 + i * 300, 50, 98),
            arte('faisca-mat-sacola-bola', 152 + i * 300, 50, 74),
            arte('faisca-guarde-estrela', 248 + i * 300, 48, 90),
          ]),
        ),
        linhas: 0,
        r: '**Carrinho, bola, estrela**. Depois da estrela, o carrinho volta.',
      },
    ],
    jogo: ['basico', 'O colar que se repete'],
  },
]

/** O ninho com os dois patinhos que saíram da água. */
function ninho(x: number, y: number) {
  return (
    arte('faisca-mat-ninho', x, y, 172) +
    arte(PATO, x - 38, y - 32, 78) +
    arte(PATO, x + 38, y - 32, 78) +
    arte('faisca-mat-palha', x, y + 12, 172)
  )
}
/** Um aquário com os peixinhos nas posições dadas. */
function aquario(x: number, y: number, w: number, peixes: [number, number][]) {
  return (
    ret(x, y, w, 126, { c: 'papel', b: 'azul', e: 5, r: 22 }) +
    ret(x + 6, y + 16, w - 12, 104, { c: '#c4ecfb', r: 18 }) +
    peixes.map(([a, b]) => arte('faisca-peixe', x + a, y + b, 84)).join('')
  )
}
