import type { AulaDoAluno } from '../modelo'
import {
  type Cor,
  circ,
  desenho,
  etiqueta,
  linhas,
  malha,
  poli,
  ret,
  rosto,
  traco,
  txt,
} from '../pecas'
import {
  alturaDaSolucao,
  angulo,
  bloco3d,
  lado,
  type Ponto,
  plano,
  regular,
  solucao,
} from '../pecas-avancadas'

/** A solução em linhas do engano. `dados` escreve em cima o que o enunciado diz. */
const passos = (
  alt: string,
  ls: string[],
  errada: number,
  o: { nova?: string; dados?: string; t?: number } = {},
) => {
  const t = o.t ?? 16
  const y = o.dados ? 28 : 2
  return desenho(
    640,
    alturaDaSolucao(ls.length + (o.nova ? 1 : 0), t) + y + 4,
    alt,
    o.dados ? txt(14, 17, o.dados, { t, a: 'start' }) : '',
    solucao(10, y, 620, ls, { t, errada, nova: o.nova }),
  )
}
/** A solução em linhas à esquerda e um desenho à direita, a partir de x = 440. */
const passosCom = (alt: string, ls: string[], errada: number, ...figura: string[]) =>
  desenho(640, 150, alt, solucao(6, 6, 414, ls, { t: 16, errada }), ...figura)

const pastilhas: Cor[] = ['azul', 'papel', 'verde', '#a9b4c6']
/** Uma pastilha da faixa, com a posição embaixo. */
const pastilha = (x: number, y: number, n: number, destaque = false) =>
  ret(x, y, 34, 34, { c: pastilhas[(n - 1) % 4], b: 'noite', e: destaque ? 4 : 2, r: 4 }) +
  txt(x + 17, y + 54, n, { t: 16, c: destaque ? 'coral' : 'cinza' })

const pastas: [string, Cor][] = [
  ['vermelha', 'coral'],
  ['azul', 'azul'],
  ['verde', 'verde'],
  ['amarela', 'amarelo'],
  ['cinza', '#a9b4c6'],
]
/** As cinco pastas do arquivo, com o resto e as notas que vão em cada uma. */
const arquivo = (x: number, y: number) =>
  pastas
    .map(([nome, c], i) => {
      const xc = x + i * 122
      const resto = (i + 1) % 5
      const primeiras = [i + 1, i + 6]
      const ultima = resto === 1 ? '501' : resto === 0 ? '55' : ''
      return (
        ret(xc + 28, y, 26, 14, { c, b: 'noite', e: 2, r: 3 }) +
        ret(xc + 28, y + 8, 60, 42, { c, b: 'noite', e: 2, r: 4 }) +
        txt(xc + 58, y + 72, nome, { t: 17 }) +
        txt(xc + 58, y + 96, `resto ${resto}`, { t: 17, c: 'azul' }) +
        txt(xc + 58, y + 122, `${primeiras.join(', ')}…${ultima ? ` ${ultima}` : ''}`, { t: 17 })
      )
    })
    .join('')

/** Os triângulos que saem de um canto (o de número `v`) para os cantos não vizinhos. */
const diagonais = (cantos: Ponto[], v = 0, c: Cor = 'azul') =>
  cantos
    .map((p, i) => {
      const d = (i - v + cantos.length) % cantos.length
      return d > 1 && d < cantos.length - 1 ? traco([cantos[v]!, p], { e: 2.4, b: c }) : ''
    })
    .join('')
/** A bancada: um retângulo com um canto cortado a 45 graus. Ângulos 90, 90, 135, 135 e 90. */
const bancada: Ponto[] = [
  [20, 14],
  [280, 14],
  [280, 108],
  [208, 180],
  [20, 180],
]

/** Pirâmide de base retangular vista de quina: largura `w`, profundidade `f` e altura `h`. */
const piramideRet = (
  x: number,
  y: number,
  w: number,
  f: number,
  h: number,
  c: Cor = 'amareloClaro',
) => {
  const [u, v] = [f * 0.72, -f * 0.5]
  const topo: Ponto = [x + (w + u) / 2, y + v / 2 - h]
  const base: Ponto = [topo[0], y + v / 2]
  return {
    topo,
    base,
    svg:
      poli([[x, y], [x + w, y], topo], { c, b: 'noite', e: 2.2 }) +
      poli([[x + w, y], [x + w + u, y + v], topo], { c, b: 'noite', e: 2.2 }) +
      poli([[x + w, y], [x + w + u, y + v], topo], { c: 'noite', op: 0.13 }) +
      traco(
        [
          [x, y],
          [x + u, y + v],
          [x + w + u, y + v],
        ],
        { e: 1.6, b: 'cinza', tracejado: true },
      ) +
      traco([topo, base], { e: 2, b: 'azul', tracejado: true }),
  }
}
/** A caixa de 6 por 4 por 3, com as três camadas de cubinhos riscadas nas faces. */
const caixaDeCubinhos = (x: number, y: number, l: number) => {
  const f = 4 * l
  const [u, v] = [f * 0.72, -f * 0.5]
  const risco = (a: Ponto, b: Ponto) => traco([a, b], { e: 1.2, b: 'cinza' })
  return (
    bloco3d(x, y, 6 * l, 3 * l, f) +
    [1, 2, 3, 4, 5]
      .map(
        (i) =>
          risco([x + i * l, y], [x + i * l, y - 3 * l]) +
          risco([x + i * l, y - 3 * l], [x + i * l + u, y - 3 * l + v]),
      )
      .join('') +
    [1, 2]
      .map(
        (k) =>
          risco([x, y - k * l], [x + 6 * l, y - k * l]) +
          risco([x + 6 * l, y - k * l], [x + 6 * l + u, y - k * l + v]),
      )
      .join('') +
    [1, 2, 3]
      .map((k) => {
        const [a, b] = [(u * k) / 4, (v * k) / 4]
        return (
          risco([x + a, y - 3 * l + b], [x + 6 * l + a, y - 3 * l + b]) +
          risco([x + 6 * l + a, y + b], [x + 6 * l + a, y - 3 * l + b])
        )
      })
      .join('')
  )
}

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Do desenho à generalização',
    assunto: 'Padrões',
    ideia:
      'Quando um padrão se repete em blocos iguais, não é preciso desenhar até o fim. Divida a posição pelo tamanho do bloco: o **resto** diz qual é o elemento, por maior que seja a posição.',
    partes: [
      {
        t: 'A cor da pastilha',
        antes: [
          'Um cliente quer uma faixa de pastilhas em quatro cores que se repetem: azul, branca, verde e cinza, começando pela azul. **Qual é a cor da pastilha 38, sem contar uma a uma?**',
        ],
        fig: desenho(
          640,
          168,
          'Faixa de pastilhas com os blocos 1, 2 e 9 completos e as posições 37 e 38 depois deles. A 38 é branca',
          ...[1, 2, 3, 4].map((n) => pastilha(14 + (n - 1) * 36, 42, n)),
          ...[5, 6, 7, 8].map((n) => pastilha(172 + (n - 5) * 36, 42, n)),
          txt(342, 66, '…', { t: 28 }),
          ...[33, 34, 35, 36].map((n) => pastilha(368 + (n - 33) * 36, 42, n)),
          pastilha(530, 42, 37),
          pastilha(568, 42, 38, true),
          txt(85, 28, 'bloco 1', { t: 17, c: 'azul' }),
          txt(243, 28, 'bloco 2', { t: 17, c: 'azul' }),
          txt(439, 28, 'bloco 9', { t: 17, c: 'azul' }),
          txt(566, 28, 'sobram 2', { t: 17, c: 'coral' }),
          txt(320, 146, '38 = 4 × 9 + 2', { t: 26 }),
        ),
        depois: [
          'Nove blocos inteiros vão até a 36. Sobram duas pastilhas, e a segunda cor do bloco é a **branca**. Em geral, n = 4q + r, com q blocos inteiros e resto r. Mais um bloco troca q por q + 1 e não mexe em r: por isso só o resto decide. Vale se o padrão começa na posição 1 e a ordem nunca muda.',
        ],
      },
      {
        t: 'A pasta que fecha o bloco',
        antes: [
          'Débora arquiva as notas em pastas de cinco cores que se repetem: vermelha, azul, verde, amarela e cinza. **Em qual pasta vai a nota 55? E a nota 501?**',
        ],
        fig: desenho(
          640,
          132,
          'Cinco pastas coloridas. A vermelha recebe as notas 1, 6 e 501, de resto 1. A cinza recebe as notas 5, 10 e 55, de resto 0',
          arquivo(18, 4),
        ),
        depois: [
          'Para a 55, André conta de 5 em 5 e para no fim de um bloco: pasta **cinza**. Débora divide: 55 = 5 × 11 + 0. Resto zero não é a posição zero; é a última cor do bloco. Para a 501, contar levaria mais de 100 passos. O resto dá direto: 501 = 5 × 100 + 1, pasta **vermelha**.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: o rodízio que começa no dia cinco',
      quem: 'andre',
      diz: 'O dia 23 deixa resto 2: a limpeza é do colega do caixa.',
      fig: passos(
        'Os dados do rodízio e a solução de André em quatro linhas, com a segunda marcada como errada',
        [
          'O rodízio tem 3 pessoas.',
          '23 = 3 × 7 + 2.',
          'Resto 2: a segunda pessoa, o colega do caixa.',
          'No dia 23, a limpeza é do colega.',
        ],
        2,
        { dados: 'Ordem: André, colega do caixa e gerente. André começa no dia 5 do mês.' },
      ),
      p: [
        'A linha 2 contou a partir do dia 1, mas o rodízio começou no dia 5. O dia 5 é a posição 1; o dia 6, a posição 2. A posição é sempre **o dia menos 4**.',
        'Para o dia 23, a posição é 19, e 19 = 3 × 6 + 1. Resto 1 é a primeira pessoa: a limpeza é do próprio André.',
      ],
    },
    lembre: 'Primeiro ache a **posição dentro do padrão**. Só depois divida e olhe o resto.',
    vez: [
      {
        p: 'Um letreiro repete 6 lâmpadas: três amarelas, duas verdes e uma vermelha, nessa ordem. De que cor é a lâmpada 45?',
        r: '45 = 6 × 7 + 3. A terceira lâmpada do bloco é **amarela**.',
      },
      {
        p: 'Uma lista de músicas repete as mesmas 7 faixas, e a segunda é a preferida de Helena. Em quais posições, de 50 a 70, essa faixa toca?',
        linhas: 2,
        r: 'São as posições que deixam resto 2 por 7. A primeira depois de 50 é 51 = 7 × 7 + 2; depois, de 7 em 7: **51, 58 e 65**.',
      },
      {
        p: 'A coleta de recicláveis passou no dia 3 do mês e volta de 4 em 4 dias. Júlio diz: “Dia 28 tem coleta, porque 28 é múltiplo de 4”. Confira e diga o que vale para o dia 27.',
        linhas: 3,
        r: 'A contagem começa no dia 3. De 3 a 28 são 25 dias, e 25 não é múltiplo de 4: **não há coleta no dia 28**. De 3 a 27 são 24 dias, 4 × 6: **no dia 27, há**.',
      },
    ],
    jogo: ['intermediario', 'Estrela, círculo, quadrado'],
  },
  {
    titulo: 'Pontos e movimentos no plano',
    assunto: 'Coordenadas',
    ideia:
      'Um **par ordenado**, como (5, 12), é um endereço no plano: primeiro a horizontal, depois a vertical. Com os endereços de dois pontos, dá para calcular a distância entre eles.',
    partes: [
      {
        t: 'O caminho pelas ruas e a linha reta',
        antes: [
          'No mapa do bairro, André sai de (0, 0) e faz uma entrega em (5, 12): 5 quadras para leste e 12 para o norte. **A distância em linha reta é 5 + 12 = 17 quadras?**',
        ],
        fig: (() => {
          const m = plano(26, 22, 13.4, [0, 0], [14, 13], { rotulos: 2 })
          const [a, b, c] = [m.em(0, 0), m.em(5, 0), m.em(5, 12)]
          return desenho(
            640,
            222,
            'Plano com o caminho de 5 quadras para leste e 12 para o norte até o ponto (5, 12), e a linha reta de 13 quadras. O ponto (12, 5) está em outro lugar',
            m.svg,
            m.linha(
              [
                [0, 0],
                [5, 0],
                [5, 12],
              ],
              { b: 'coral', e: 4 },
            ),
            m.linha(
              [
                [0, 0],
                [5, 12],
              ],
              { b: 'azul', e: 4 },
            ),
            angulo(b, a, c, '', { reto: true, r: 18, c: 'noite' }),
            m.ponto(5, 12, '', 'verde'),
            etiqueta(...m.em(8.3, 12), '(5, 12)', { t: 16, w: 62, fundo: 'fundo' }),
            m.ponto(12, 5, '', 'cinza'),
            etiqueta(...m.em(11, 6.6), '(12, 5)', { t: 16, w: 62, fundo: 'fundo' }),
            txt(334, 40, 'pelas ruas', { t: 18, a: 'start', c: 'coral' }),
            txt(334, 64, '5 + 12 = 17', { t: 21, a: 'start' }),
            txt(334, 108, 'em linha reta', { t: 18, a: 'start', c: 'azul' }),
            txt(334, 132, '5^{2} + 12^{2} = 25 + 144 = 169', { t: 21, a: 'start' }),
            txt(334, 160, '13^{2} = 13 × 13 = 169', { t: 21, a: 'start' }),
            txt(334, 188, 'distância: 13', { t: 21, a: 'start' }),
          )
        })(),
        depois: [
          'Dezessete é o caminho pelas ruas. A linha reta é o lado maior de um triângulo de canto reto, e nele vale o **teorema de Pitágoras**: os quadrados dos dois lados menores somam o quadrado do maior. O quadrado de 5 é 5 × 5. A conta exige ruas em ângulo reto e quadras do mesmo tamanho.',
        ],
      },
      {
        t: 'A planta na malha: quanto vale cada quadrado',
        antes: [
          'Na planta de um terreno, do portão ao poste são 8 quadrados para a direita e 6 para cima. Cada quadrado vale 7 m. **Quantos metros há entre os dois, em linha reta?**',
        ],
        fig: desenho(
          640,
          186,
          'Malha de 8 por 6 quadrados com a linha reta do portão ao poste. Débora calcula em metros e André em quadrados: os dois chegam a 70 metros',
          malha(20, 6, 8, 6, 26),
          traco(
            [
              [20, 162],
              [228, 162],
              [228, 6],
            ],
            { e: 4, b: 'coral' },
          ),
          traco(
            [
              [20, 162],
              [228, 6],
            ],
            { e: 4, b: 'azul' },
          ),
          circ(20, 162, 7, { c: 'noite' }),
          circ(228, 6, 7, { c: 'noite' }),
          txt(124, 183, '8 quadrados', { t: 16 }),
          txt(238, 90, '6', { t: 18, a: 'start' }),
          rosto('debora', 290, 48, 26),
          linhas(328, 34, ['em metros: 56 e 42', '56^{2} + 42^{2} = 4 900 = 70^{2}'], {
            t: 18,
            a: 'start',
          }),
          rosto('andre', 290, 134, 26),
          linhas(328, 120, ['em quadrados: 8^{2} + 6^{2} = 10^{2}', '10 × 7 m = 70 m'], {
            t: 18,
            a: 'start',
          }),
        ),
        depois: [
          'Os dois acham **70 m**. Ficar nos quadrados poupa contas grandes, mas só vale quando o quadrado tem o mesmo tamanho nos dois sentidos. Se cada um valesse 7 m na horizontal e 4 m na vertical, seria preciso passar antes para metros, 56 e 24, como faz Débora.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: quando a rua não cruza em ângulo reto',
      quem: 'debora',
      diz: 'São 8 quadras e depois 15. Em linha reta, dá 17.',
      fig: (() => {
        const v: Ponto = [530, 132]
        const e = 7
        const g = (118 * Math.PI) / 180
        const a: Ponto = [v[0] + 8 * e, v[1]]
        const b: Ponto = [v[0] + 15 * e * Math.cos(g), v[1] - 15 * e * Math.sin(g)]
        return passosCom(
          'A solução de Débora em quatro linhas, com a segunda marcada como errada. Ao lado, o mapa: a rua sai da avenida num canto mais aberto que o reto',
          [
            'Os lados medem 8 e 15 quadras.',
            '8^{2} + 15^{2} = 64 + 225 = 289.',
            '17 × 17 = 289.',
            'São 17 quadras em linha reta.',
          ],
          2,
          angulo(v, a, b, '', { r: 20 }),
          traco([a, v, b], { e: 5, b: 'noite' }),
          traco([a, b], { e: 4, b: 'azul', tracejado: true }),
          circ(...a, 6, { c: 'verde' }),
          circ(...b, 6, { c: 'coral' }),
          lado(v, a, '8', 14),
          lado(v, b, '15', -15),
          txt(...([b[0] + 14, b[1] + 4] as Ponto), 'cursinho', { t: 15, a: 'start' }),
          txt(a[0] + 10, a[1] - 14, 'trem', { t: 15 }),
        )
      })(),
      p: [
        'Pitágoras vale só no **triângulo retângulo**, o que tem um canto reto. No mapa, a rua sai da avenida num canto mais aberto que o reto, e a linha reta passa de 17 quadras. Com um canto mais fechado, ela ficaria menor que 17.',
        'Sem ângulo reto, Débora pode medir a reta no mapa e usar a escala.',
      ],
    },
    lembre:
      'Some os quadrados dos lados **só** quando eles formam um ângulo reto e estão na mesma unidade.',
    vez: [
      {
        p: 'O depósito fica em (0, 0), e a loja, em (12, 16), em quadras. Quanto mede o caminho pelas ruas? E a linha reta?',
        onde: 'Ruas e linha reta:',
        r: 'Pelas ruas, 12 + 16 = **28 quadras**. Em linha reta, 144 + 256 = 400 = 20^{2}: **20 quadras**.',
      },
      {
        p: 'Júlio vai do ponto (2, 1) ao ponto (14, 10). Quanto ele anda na horizontal e na vertical? Qual é a distância em linha reta?',
        linhas: 2,
        r: 'Na horizontal, 14 − 2 = 12. Na vertical, 10 − 1 = 9. Como 144 + 81 = 225 = 15^{2}, a distância é **15**.',
      },
      {
        p: 'Numa malha, cada quadrado vale 5 m na horizontal e 2 m na vertical. De P a Q são 3 quadrados para o lado e 4 para cima. Júlio fez 3^{2} + 4^{2} = 5^{2} e concluiu: 5 × 5 = 25 m. Confira.',
        linhas: 3,
        r: 'O quadrado não tem o mesmo tamanho nos dois sentidos, então é preciso passar antes para metros: 3 × 5 = 15 e 4 × 2 = 8. Como 225 + 64 = 289 = 17^{2}, são **17 m**, e não 25.',
      },
    ],
    jogo: ['basico', 'Entrega pelo caminho mais curto'],
  },
  {
    titulo: 'Relações geométricas que explicam a figura',
    assunto: 'Ângulos',
    ideia:
      '**Polígono** é uma figura fechada de lados retos. Partindo a figura em triângulos, que somam 180° cada, dá para saber quanto somam os ângulos dela sem medir nenhum.',
    partes: [
      {
        t: 'A bancada de cinco cantos',
        antes: [
          'Um cliente quer uma bancada de pedra de cinco cantos. Ele mediu quatro ângulos: 90°, 90°, 135° e 135°. **Quanto precisa medir o quinto para a pedra fechar?**',
        ],
        fig: desenho(
          640,
          200,
          'Bancada de cinco cantos dividida em três triângulos por duas diagonais que saem do canto de cima. Ângulos de 90, 90, 135 e 135 graus e um desconhecido',
          poli(bancada, { c: 'azulClaro', b: 'noite', e: 3 }),
          diagonais(bancada, 0),
          angulo(bancada[1]!, bancada[0]!, bancada[2]!, '', { reto: true, r: 24 }),
          angulo(bancada[4]!, bancada[0]!, bancada[3]!, '', { reto: true, r: 24 }),
          txt(302, 20, '90°', { t: 17 }),
          txt(306, 116, '135°', { t: 17 }),
          txt(222, 200, '135°', { t: 17 }),
          txt(16, 201, '90°', { t: 17 }),
          txt(6, 12, '?', { t: 22, c: 'coral' }),
          txt(204, 50, '1', { t: 18, c: 'azul' }),
          txt(182, 104, '2', { t: 18, c: 'azul' }),
          txt(90, 140, '3', { t: 18, c: 'azul' }),
          linhas(500, 44, ['3 triângulos', '3 × 180° = 540°'], { t: 20 }),
          txt(500, 114, '90 + 90 + 135 + 135 = 450', { t: 18 }),
          txt(500, 156, '540° − 450° = 90°', { t: 22, c: 'azul' }),
        ),
        depois: [
          'De um canto saem duas diagonais, as linhas que vão até os cantos não vizinhos. Elas formam três triângulos, que cobrem a pedra sem sobrar nem sobrepor. Com n lados, são n − 2 triângulos: a soma é **(n − 2) × 180°**. O quinto ângulo mede **90°**.',
        ],
      },
      {
        t: 'Um ponto no meio ou um canto só',
        antes: [
          'Uma questão de concurso pergunta quanto somam os ângulos internos de um polígono de 9 lados. André parte de um ponto no meio; Débora, de um canto. **Os dois chegam ao mesmo número?**',
        ],
        fig: (() => {
          const [a, b] = [regular(96, 98, 88, 9), regular(410, 98, 88, 9)]
          return desenho(
            640,
            192,
            'Dois polígonos de nove lados. No primeiro, nove triângulos em volta de um ponto no meio. No segundo, sete triângulos a partir de um canto',
            poli(a, { c: 'verdeClaro', b: 'noite', e: 2.6 }),
            ...a.map((p) => traco([[96, 98], p], { e: 2, b: 'verde' })),
            circ(96, 98, 17, { c: 'coralClaro', b: 'coral', e: 2 }),
            circ(96, 98, 4, { c: 'coral' }),
            poli(b, { c: 'azulClaro', b: 'noite', e: 2.6 }),
            diagonais(b, 0),
            rosto('andre', 218, 34, 22),
            linhas(196, 86, ['9 triângulos', '9 × 180°', '− 360°', '= 1 260°'], {
              t: 18,
              a: 'start',
            }),
            rosto('debora', 532, 34, 22),
            linhas(510, 86, ['7 triângulos', '7 × 180°', '= 1 260°'], { t: 18, a: 'start' }),
          )
        })(),
        depois: [
          'Chegam a **1 260°**. André tira 360° porque os ângulos em volta do ponto não são cantos da figura. O ponto dele precisa enxergar todos os cantos, e numa bancada em U não existe um ponto assim. A conta de Débora vale em qualquer polígono de lados que não se cruzam.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: o corte da peça de cinco lados',
      quem: 'andre',
      diz: 'Cinco cantos, soma conhecida: divido igual e corto todos no mesmo ângulo.',
      fig: (() => {
        // Casinha com ângulos 90, 90, 130, 100 e 130: o telhado sobe a metade da largura ÷ tan 50°.
        const [x, y, w, p] = [476, 134, 132, 66]
        const topo = w / 2 / Math.tan((50 * Math.PI) / 180)
        const c: Ponto[] = [
          [x, y],
          [x, y - p],
          [x + w / 2, y - p - topo],
          [x + w, y - p],
          [x + w, y],
        ]
        return passosCom(
          'A solução de André em quatro linhas, com a terceira marcada como errada. Ao lado, a peça do cliente: dois cantos retos, um de 100 graus e dois iguais',
          [
            'A peça tem 5 lados.',
            'De um canto saem 3 triângulos: 540°.',
            '540° ÷ 5 = 108° por canto.',
            'Regulo a serra em 108° nos cinco.',
          ],
          3,
          poli(c, { c: 'azulClaro', b: 'noite', e: 3 }),
          angulo(c[0]!, c[1]!, c[4]!, '', { reto: true, r: 20 }),
          angulo(c[4]!, c[3]!, c[0]!, '', { reto: true, r: 20 }),
          txt(x + 28, y - 18, '90°', { t: 16 }),
          txt(x + w - 28, y - 18, '90°', { t: 16 }),
          txt(x + w / 2, y - p - topo + 32, '100°', { t: 16 }),
          txt(x + 14, y - p + 14, 'x', { t: 18, c: 'coral' }),
          txt(x + w - 14, y - p + 14, 'x', { t: 18, c: 'coral' }),
        )
      })(),
      p: [
        'Dividir a soma por 5 só vale no polígono **regular**, que tem todos os lados e todos os cantos iguais. No desenho do cliente, dois cantos são retos e um mede 100°.',
        'Os três conhecidos somam 280°. Sobram 540° − 280° = 260° para os dois iguais: **130° cada um**.',
      ],
    },
    lembre: 'A soma dos ângulos é (n − 2) × 180°. Só divida por n se **todos** forem iguais.',
    vez: [
      {
        p: 'Quanto somam os ângulos internos de um polígono de 10 lados? Se todos forem iguais, quanto mede cada um?',
        onde: 'Soma e cada um:',
        r: '(10 − 2) × 180° = **1 440°**. Se forem iguais, 1 440° ÷ 10 = **144°** cada um.',
      },
      {
        p: 'Um terreno de seis cantos tem ângulos de 90°, 120°, 130°, 140° e 150°. Quanto mede o sexto?',
        linhas: 2,
        r: 'A soma é (6 − 2) × 180° = 720°. Os cinco conhecidos somam 630°. O sexto mede 720° − 630° = **90°**.',
      },
      {
        p: 'Uma serralheria recebeu o pedido de um quadro de cinco lados com ângulos de 100°, 100°, 110°, 110° e 110°. Dá para montar? Decida pela conta.',
        linhas: 3,
        r: 'Cinco lados pedem (5 − 2) × 180° = 540°. O pedido soma 100 + 100 + 110 + 110 + 110 = 530°. **Não dá para fechar**: faltam 10°, e alguma medida precisa mudar.',
      },
    ],
    jogo: ['basico', 'Ângulos de dentro do pentágono'],
  },
  {
    titulo: 'Construções, vistas, planificações e volume',
    assunto: 'Volume',
    ideia:
      '**Volume** é o espaço que um sólido ocupa: conta quantos cubinhos cabem nele. Uma pirâmide ocupa um terço da caixa que tem a mesma base e a mesma altura.',
    partes: [
      {
        t: 'A pirâmide cabe três vezes',
        antes: [
          'André tem dois moldes de acrílico, uma caixa e uma pirâmide. Os dois têm base de 4 por 6 e altura 3. **Quantas vezes ele despeja a pirâmide cheia de areia até encher a caixa?**',
        ],
        fig: desenho(
          640,
          148,
          'Caixa de base 6 por 4 e altura 3, dividida em cubinhos, igual a três pirâmides de mesma base e mesma altura',
          caixaDeCubinhos(24, 92, 16),
          txt(72, 112, '6', { t: 16 }),
          txt(16, 74, '3', { t: 16, a: 'end' }),
          txt(148, 90, '4', { t: 16, a: 'start' }),
          txt(84, 142, '72 cubinhos', { t: 18, c: 'azul' }),
          txt(181, 72, '=', { t: 26 }),
          ...[0, 1, 2].map(
            (i) =>
              piramideRet(194 + i * 152, 92, 6 * 16, 4 * 16, 3 * 16).svg +
              txt(194 + i * 152 + 60, 118, '24', { t: 20 }) +
              (i ? txt(194 + i * 152 - 2, 50, '+', { t: 24 }) : ''),
          ),
          txt(410, 142, 'três pirâmides de mesma base e mesma altura', { t: 17, c: 'azul' }),
        ),
        depois: [
          'Três vezes. Na caixa cabem 4 × 6 = 24 cubinhos por camada, em 3 camadas: 72. A pirâmide leva **um terço**: 24. Com a área da base B e a altura h, a caixa tem volume B × h, e a pirâmide, {{B × h|3}}. A altura vai da ponta à base, na vertical. Mudou a base ou a altura, muda a conta.',
        ],
      },
      {
        t: 'Montar e dividir ou pensar na base',
        antes: [
          'Débora vai encher de areia duas luminárias em pirâmide, as duas com 4 dm de altura (1 dm são 10 cm). Uma tem base de 18 dm^{2}; a outra, de 36 dm^{2}. **Quanta areia vai em cada uma?**',
        ],
        fig: (() => {
          // 14 pontos por decímetro: bases de 6 por 3 e de 6 por 6, altura 4.
          const [a, b] = [
            piramideRet(24, 132, 6 * 14, 3 * 14, 4 * 14),
            piramideRet(170, 132, 6 * 14, 6 * 14, 4 * 14),
          ]
          return desenho(
            640,
            168,
            'Duas pirâmides de mesma altura, a segunda com o dobro da área da base. Débora faz as duas contas; André dobra o resultado',
            a.svg,
            b.svg,
            txt(76, 160, 'base 18 dm^{2}', { t: 17 }),
            txt(236, 160, 'base 36 dm^{2}', { t: 17 }),
            rosto('debora', 362, 48, 26),
            linhas(400, 42, ['18 × 4 ÷ 3 = 24 dm^{3}', '36 × 4 ÷ 3 = 48 dm^{3}'], {
              t: 18,
              a: 'start',
            }),
            rosto('andre', 362, 126, 26),
            linhas(400, 120, ['dobrou a base:', '2 × 24 = 48 dm^{3}'], { t: 18, a: 'start' }),
          )
        })(),
        depois: [
          'Débora calcula cada caixa e divide por 3, o que sempre funciona. André usa a proporção: com a **mesma altura**, o volume acompanha a **área** da base. Atenção: dobrar o lado de uma base quadrada não dobra o volume. A área fica 2 × 2 = 4 vezes maior, e o volume também.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: a altura do sabonete',
      quem: 'debora',
      diz: 'Medi 5 cm da beirada até a ponta. É a altura da pirâmide.',
      fig: (() => {
        // O corte da pirâmide, a 21 pontos por centímetro: 3 de meia base, 4 de altura e 5 de face.
        const e = 21
        const [x, y] = [536, 118]
        const topo: Ponto = [x, y - 4 * e]
        const c: Ponto = [x, y]
        const d: Ponto = [x + 3 * e, y]
        return passosCom(
          'A solução de Débora em quatro linhas, com a segunda marcada como errada. Ao lado, o corte da pirâmide: metade da base 3, altura 4 e face 5',
          [
            'Base de 6 cm por 6 cm: 36 cm^{2}.',
            'Altura, com a régua na face: 5 cm.',
            '36 × 5 ÷ 3 = 60 cm^{3}.',
            'Cada sabonete leva 60 cm^{3}.',
          ],
          2,
          poli([[x - 3 * e, y], d, topo], { c: 'amareloClaro', b: 'noite', e: 2.6 }),
          traco([topo, c], { e: 3, b: 'azul' }),
          traco([topo, d], { e: 4, b: 'coral' }),
          angulo(c, topo, d, '', { reto: true, r: 18, c: 'noite' }),
          txt(x - 8, y - 30, '4', { t: 20, c: 'azul', a: 'end' }),
          txt(x + 44, y - 46, '5', { t: 20, c: 'coral' }),
          txt(x + 32, y + 21, '3', { t: 20 }),
        )
      })(),
      p: [
        'A régua deitada na face mede a parte **inclinada**, que é maior que a altura. A altura desce da ponta ao centro da base, na vertical.',
        'No corte há um triângulo retângulo: 3 (metade do lado), a altura e 5 (a face). A altura é 4, porque 3^{2} + 4^{2} = 5^{2}. O volume certo é 36 × 4 ÷ 3 = 48 cm^{3}.',
      ],
    },
    lembre:
      'Pirâmide: área da base × altura ÷ 3. A altura é medida **na vertical**, não pela face.',
    vez: [
      {
        p: 'Uma pirâmide tem base de 5 cm por 9 cm e altura de 8 cm. Qual é o volume dela?',
        r: 'A base tem 5 × 9 = 45 cm^{2}. O volume é 45 × 8 ÷ 3 = **120 cm^{3}**.',
      },
      {
        p: 'Numa caixa cabem 45 litros. Quantos cabem num vaso em pirâmide de mesma base e mesma altura? E num vaso em pirâmide de mesma base e o dobro da altura?',
        linhas: 2,
        r: 'Com a mesma base e altura, um terço: 45 ÷ 3 = **15 litros**. Com o dobro da altura, o volume da pirâmide dobra: **30 litros**.',
      },
      {
        p: 'Uma vela em pirâmide tem base quadrada de 10 cm de lado. A face mede 13 cm da beirada à ponta, e a altura, 12 cm. Júlio calculou 100 × 13 ÷ 3. Confira e corrija.',
        linhas: 3,
        r: 'A base está certa: 10 × 10 = 100 cm^{2}. Mas 13 cm é a medida da face inclinada. A altura é 12 cm: 100 × 12 ÷ 3 = **400 cm^{3}**.',
      },
    ],
    jogo: ['intermediario', 'Pirâmide larga e baixa'],
  },
]
