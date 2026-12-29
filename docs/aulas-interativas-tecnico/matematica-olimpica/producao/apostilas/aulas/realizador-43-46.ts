import type { AulaDoAluno } from '../modelo'
import {
  type Cor,
  certo,
  chave,
  desenho,
  errado,
  etiqueta,
  linhas,
  poli,
  ret,
  tabela,
  traco,
  txt,
} from '../pecas'
import {
  alturaDaSolucao,
  angulo,
  fracao,
  type Ponto,
  plano,
  quadro,
  solucao,
} from '../pecas-avancadas'

/** A solução em linhas. Com `w` menor, sobra lugar à direita para a figura de `ao`. */
const passos = (
  alt: string,
  ls: string[],
  errada: number,
  nova: string,
  o: { w?: number; ao?: string[] } = {},
) =>
  desenho(
    640,
    alturaDaSolucao(ls.length + 1, 16) + 4,
    alt,
    solucao(o.w ? 4 : 10, 2, o.w ?? 620, ls, { t: 16, errada, nova }),
    ...(o.ao ?? []),
  )

// ── Aula 43 ──
const mapa = plano(24, 24, 24, [0, 0], [15, 7], { rotulos: 2, nomes: ['x', 'y'] })
const quintal = plano(478, 24, 18, [0, 0], [6, 7], { nomes: ['x', 'y'] })
/** O cabo na planta: `a` metros para a direita e `b` para cima, todos na mesma escala. */
const cabo = (x: number, chao: number, a: number, b: number, c: Cor, d: string) => {
  const p = 3.3
  return (
    poli(
      [
        [x, chao],
        [x + a * p, chao],
        [x + a * p, chao - b * p],
      ],
      { c, b: 'noite', e: 2 },
    ) +
    traco(
      [
        [x, chao],
        [x + a * p, chao - b * p],
      ],
      { b: 'azul', e: 5 },
    ) +
    txt(x + (a * p) / 2, chao + 20, `${a} m`, { t: 17 }) +
    txt(x + a * p + 9, chao - (b * p) / 2 + 6, `${b} m`, { t: 17, a: 'start' }) +
    txt(x + (a * p) / 2 - 10, chao - (b * p) / 2 - 2, d, { t: 18, a: 'end', c: 'azul' })
  )
}

// ── Aula 44 ──
/** Escada na parede: `a` metros de chão e `b` de altura. O pé fica em (x, chao) e a parede, à direita. */
const escada = (
  x: number,
  chao: number,
  a: number,
  b: number,
  p: number,
  nomes: [string, string, string],
) => {
  const [pe, canto, topo]: Ponto[] = [
    [x, chao],
    [x + a * p, chao],
    [x + a * p, chao - b * p],
  ]
  return (
    ret(x + a * p, chao - b * p - 12, 9, b * p + 12, { c: 'cinza' }) +
    poli([pe!, canto!, topo!], { c: 'papel', b: 'noite', e: 2 }) +
    angulo(pe!, canto!, topo!, '', { r: 22 }) +
    angulo(canto!, pe!, topo!, '', { reto: true, r: 11 }) +
    traco([pe!, topo!], { b: 'azul', e: 6 }) +
    txt(x + 33, chao - 7, 'θ', { t: 19, c: 'coral' }) +
    txt(x + (a * p) / 2, chao + 21, nomes[0], { t: 17 }) +
    txt(x + a * p + 18, chao - (b * p) / 2 + 6, nomes[1], { t: 17, a: 'start' }) +
    txt(x + (a * p) / 2 - 14, chao - (b * p) / 2 - 4, nomes[2], { t: 17, a: 'end', c: 'azul' })
  )
}

// ── Aula 45 ──
/** Os oito resultados das três sextas: D é Débora, e C, a colega. */
const SEXTAS = ['DDD', 'DDC', 'DCD', 'DCC', 'CDD', 'CDC', 'CCD', 'CCC']
const somaDe = (l: number, c: number) => l + c

// ── Aula 46 ──
const predio = (x: number, nome: string, c: Cor, janela: (x: number, y: number) => string) =>
  ret(x, 34, 150, 142, { c, b: 'noite', e: 2.4, r: 4 }) +
  txt(x + 75, 24, nome, { t: 19 }) +
  Array.from({ length: 12 }, (_, i) => {
    const [a, b] = [x + 12 + (i % 4) * 33, 46 + Math.floor(i / 4) * 34]
    return ret(a, b, 27, 25, { c: 'papel', b: 'noite', e: 1.6 }) + janela(a + 13.5, b + 12.5)
  }).join('') +
  ret(x + 62, 148, 26, 28, { c: 'madeira', b: 'noite', e: 1.8 })
const pacote = (x: number, y: number, c: Cor, w = 44) =>
  ret(x, y, w, 34, { c, b: 'noite', e: 1.8, r: 3 }) +
  traco(
    [
      [x + w / 2, y],
      [x + w / 2, y + 34],
    ],
    { b: 'madeira', e: 5 },
  )

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Escolher coordenadas para revelar relações',
    assunto: 'Coordenadas',
    ideia:
      'O par (x, y) diz quanto um ponto está para a direita e quanto está para cima da **origem**. A distância entre dois pontos sai das **diferenças** entre os pares, e não da origem.',
    partes: [
      {
        t: 'A origem que facilita a conta',
        antes: [
          'No mapa do aplicativo, medido em quadras, a loja fica em (2, 1), e a entrega de André, em (14, 6). **Qual é a distância em linha reta?**',
        ],
        fig: desenho(
          640,
          226,
          'Plano com a loja em (2, 1) e a entrega em (14, 6). As diferenças são 12 para a direita e 5 para cima. Na tabela, com a origem na loja, a entrega fica em (12, 5)',
          mapa.svg,
          mapa.area(
            [
              [2, 1],
              [14, 1],
              [14, 6],
            ],
            { c: 'amareloClaro', b: 'noite', e: 2 },
          ),
          mapa.linha(
            [
              [2, 1],
              [14, 6],
            ],
            { e: 5 },
          ),
          mapa.ponto(2, 1, 'loja', 'coral', -4, -14),
          mapa.ponto(14, 6, 'entrega', 'coral', -6, -12),
          etiqueta(mapa.em(9.6, 0)[0], mapa.em(0, 1.75)[1], '12', { t: 17, w: 32, fundo: 'papel' }),
          etiqueta(mapa.em(13.2, 0)[0], mapa.em(0, 3.2)[1], '5', { t: 17, w: 24, fundo: 'papel' }),
          tabela(
            422,
            30,
            [82, 58, 74],
            [
              ['origem', 'loja', 'entrega'],
              ['do mapa', '(2, 1)', '(14, 6)'],
              ['na loja', '(0, 0)', '(12, 5)'],
            ],
            { h: 34, t: 16, marca: (l, c) => (l === 2 && c === 2 ? 'amarelo' : null) },
          ),
          txt(532, 168, '12^{2} + 5^{2} = 169', { t: 20 }),
          txt(532, 196, '169 = 13^{2}', { t: 20, c: 'azul' }),
        ),
        depois: [
          'Com a origem na loja, a entrega fica em (12, 5). As diferenças são os lados do ângulo reto, e a reta é a hipotenusa: **13 quadras**. Mudar a origem muda os pares, não as diferenças a e b. A distância é sempre √{a^{2} + b^{2}}. Já 12 + 5 mede o caminho em L.',
        ],
      },
      {
        t: 'A planta que dobrou',
        antes: [
          'Na planta, um cabo de rede sai do canto e chega a um ponto 7 m para a direita e 24 m para cima: são 25 m. Na sala nova, tudo fica no dobro. **Quanto cabo é preciso?**',
        ],
        fig: desenho(
          640,
          214,
          'Três triângulos na mesma escala: 7 por 24 com reta de 25 metros; 14 por 48 com reta de 50; e 14 por 24, em que a reta mede perto de 28',
          cabo(84, 166, 7, 24, 'amareloClaro', '25 m'),
          cabo(284, 166, 14, 48, 'amareloClaro', '50 m'),
          cabo(526, 166, 14, 24, 'coralClaro', 'perto de 28 m'),
          txt(100, 212, '49 + 576 = 625', { t: 17 }),
          txt(308, 212, '196 + 2 304 = 2 500', { t: 17 }),
          txt(550, 212, '196 + 576 = 772', { t: 17 }),
          txt(100, 24, 'sala antiga', { t: 17, c: 'cinza' }),
          linhas(526, 24, ['só a largura', 'no dobro'], { t: 17, c: 'coral' }),
        ),
        depois: [
          'André refaz a conta e acha 50 m. Débora não refaz: os dois lados cresceram na **mesma razão**, o triângulo é o mesmo ampliado, e 25 × 2 = **50 m**. Se só a largura dobrasse, a forma mudaria, e seria preciso refazer.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: a fórmula com a origem no lugar errado',
      quem: 'andre',
      diz: 'A mangueira de seis metros não alcança. Vou comprar outra.',
      fig: passos(
        'A solução de André em quatro linhas, com a segunda marcada como errada, e a linha certa embaixo. Ao lado, a torneira em (1, 2) e o canteiro em (4, 6)',
        [
          'Torneira em (1, 2); canteiro em (4, 6).',
          'A distância é √{x^{2} + y^{2}}, no canteiro.',
          '4^{2} + 6^{2} = 52, e a raiz passa de 7.',
          'A mangueira tem 6 m: não alcança.',
        ],
        2,
        'Uso as diferenças, 3 e 4: 9 + 16 = 5^{2}.',
        {
          w: 404,
          ao: [
            quintal.svg,
            quintal.linha(
              [
                [1, 2],
                [4, 2],
                [4, 6],
              ],
              { b: 'cinza', e: 2.4, tracejado: true },
            ),
            quintal.linha(
              [
                [1, 2],
                [4, 6],
              ],
              { b: 'azul', e: 4.5 },
            ),
            quintal.ponto(1, 2, '', 'coral'),
            quintal.ponto(4, 6, '', 'verde'),
            txt(quintal.em(1.2, 0)[0], quintal.em(0, 0.85)[1], 'torneira', {
              t: 15,
              a: 'start',
              c: 'coral',
            }),
            txt(quintal.em(4.4, 0)[0], quintal.em(0, 5.7)[1], 'canteiro', {
              t: 15,
              a: 'start',
              c: 'verde',
            }),
          ],
        },
      ),
      p: [
        'A raiz de x^{2} + y^{2} mede a distância até a **origem**. Ela só serviria se a torneira estivesse em (0, 0). André usou o canteiro sozinho.',
        'Com a origem na torneira, o canteiro fica 3 m para a direita e 4 m para cima. São **5 m**: a mangueira de 6 m alcança, com 1 m de folga.',
      ],
    },
    lembre: 'Primeiro as diferenças, **a** e **b**; depois a distância, √{a^{2} + b^{2}}.',
    vez: [
      {
        p: 'Num mapa em quadras, a casa de Helena fica em (1, 3), e o trabalho, em (9, 9). Qual é a distância em linha reta?',
        r: 'As diferenças são 8 e 6: 64 + 36 = 100 = 10^{2}. São **10 quadras**.',
      },
      {
        p: 'Uma viga vai de (0, 0) a (8, 15), em metros, e mede 17 m. Se as duas medidas triplicarem, quanto ela vai medir? Por que não é preciso refazer a conta?',
        linhas: 2,
        r: '17 × 3 = **51 m**. Os dois lados crescem na mesma razão, e o triângulo mantém a forma.',
      },
      {
        p: 'O roteador fica em (2, 3), e a mesa, em (7, 15), em metros. O sinal alcança 14 m. Júlio fez 7^{2} + 15^{2} = 274, viu que passa de 14^{2} e desistiu. Confira e decida.',
        linhas: 3,
        r: 'Ele mediu da mesa até a origem, e não até o roteador. As diferenças são 5 e 12: 25 + 144 = 169 = 13^{2}. São **13 m**, e o sinal **alcança** a mesa.',
      },
    ],
    jogo: ['intermediario', 'Em linha reta até B'],
  },
  {
    titulo: 'Relacionar ângulos e medidas',
    assunto: 'Trigonometria',
    ideia:
      'Num triângulo com ângulo reto, escolha primeiro um dos outros ângulos. O **seno** dele é o lado de frente, chamado oposto, dividido pela hipotenusa. Ele só depende do ângulo.',
    partes: [
      {
        t: 'O seno depende do ângulo escolhido',
        antes: [
          'No estoque, uma escada de 10 m está apoiada na parede: o pé fica a 6 m dela, e o topo, a 8 m do chão. **Qual é o seno de θ (teta), o ângulo da escada com o chão?**',
        ],
        fig: desenho(
          640,
          206,
          'Escada de 10 metros com 6 de chão e 8 de altura: o seno de teta é 8 sobre 10, ou 4 quintos. Escada de 5 metros no mesmo ângulo, com 3 de chão e 4 de altura: 4 quintos de novo',
          escada(24, 176, 6, 8, 18.5, ['6 m', '8 m', '10 m']),
          txt(256, 74, 'seno de θ', { t: 18, c: 'coral' }),
          fracao(228, 112, '8', '10', { t: 22 }),
          txt(259, 119, '=', { t: 22 }),
          fracao(284, 112, '4', '5', { t: 22 }),
          traco(
            [
              [332, 10],
              [332, 196],
            ],
            { e: 1.4, b: 'linha' },
          ),
          escada(384, 176, 3, 4, 18.5, ['3 m', '4 m', '5 m']),
          txt(552, 74, 'seno de θ', { t: 18, c: 'coral' }),
          fracao(552, 112, '4', '5', { t: 22 }),
        ),
        depois: [
          'De frente para θ fica a altura, 8 m. A hipotenusa é a escada, 10 m. O seno é {{8|10}}, ou {{4|5}}. Uma escada de 5 m no mesmo ângulo sobe 4 m: {{4|5}} de novo. Já para o ângulo do topo, o lado de frente é o chão, e o seno é {{6|10}}.',
        ],
      },
      {
        t: 'A altura pelo seno de trinta graus',
        antes: [
          'Débora quer uma prateleira de canto em triângulo, com lados de 10 dm e 8 dm e 30° entre eles (1 dm são 10 cm). A área é base × altura ÷ 2. **Quanto mede a altura?**',
        ],
        fig: desenho(
          640,
          184,
          'Prateleira triangular de base 10, lado inclinado 8 e ângulo de 30 graus, com a altura tracejada. Ao lado, um triângulo de lados iguais a 8 cortado ao meio: de frente para os 30 graus fica o 4',
          (() => {
            const p = 27
            const [a, b, c]: Ponto[] = [
              [20, 144],
              [20 + 10 * p, 144],
              [20 + 8 * p * Math.cos(Math.PI / 6), 144 - 4 * p],
            ]
            return (
              poli([a!, b!, c!], { c: 'amareloClaro', b: 'noite', e: 2.4 }) +
              angulo(a!, b!, c!, '30°', { r: 40, t: 17 }) +
              traco([c!, [c![0], 144]], { b: 'coral', e: 3.4, tracejado: true }) +
              txt(c![0] - 8, 106, 'altura', { t: 16, a: 'end', c: 'coral' }) +
              txt(100, 82, '8 dm', { t: 18, a: 'end' }) +
              txt(155, 168, '10 dm', { t: 18 })
            )
          })(),
          traco(
            [
              [340, 10],
              [340, 176],
            ],
            { e: 1.4, b: 'linha' },
          ),
          (() => {
            const [x, y, l] = [402, 144, 136]
            const h = (l * Math.sqrt(3)) / 2
            const topo: Ponto = [x + l / 2, y - h]
            return (
              poli([[x, y], [x + l, y], topo], { c: 'papel', b: 'noite', e: 2.4 }) +
              poli([[x + l / 2, y], [x + l, y], topo], { c: 'azulClaro', b: 'noite', e: 2.4 }) +
              angulo(topo, [x + l / 2, y], [x + l, y], '', { r: 34 }) +
              angulo([x + l / 2, y], topo, [x + l, y], '', { reto: true, r: 18 }) +
              txt(topo[0] + 20, topo[1] + 14, '30°', { t: 17, a: 'start', c: 'coral' }) +
              txt(x + l * 0.75, y + 22, '4', { t: 19, c: 'coral' }) +
              txt(x + l * 0.25, y + 22, '4', { t: 19 }) +
              txt(x + l * 0.75 + 14, y - h / 2 - 2, '8', { t: 19, a: 'start' }) +
              txt(x + l * 0.25 - 14, y - h / 2 - 2, '8', { t: 19, a: 'end' }) +
              txt(590, 66, 'seno de 30°', { t: 17 }) +
              fracao(570, 104, '4', '8', { t: 21 }) +
              txt(592, 111, '=', { t: 20 }) +
              fracao(613, 104, '1', '2', { t: 21 })
            )
          })(),
        ),
        depois: [
          'Débora mede no desenho em escala: 4 dm. André calcula: lado inclinado vezes o seno do ângulo, 8 × {{1|2}} = **4 dm**. A área é 10 × 4 ÷ 2 = 20 dm^{2}. O {{1|2}} só vale para 30°. Com 50°, a calculadora, em graus, dá perto de 0,77.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: o ângulo que não era o do seno',
      quem: 'debora',
      diz: 'Com trinta graus, a altura é metade da escada: não alcança.',
      fig: passos(
        'A solução de Débora em quatro linhas, com a segunda marcada como errada, e a linha certa embaixo. Ao lado, a escada de 6 metros, com 30 graus no alto, junto à parede, e 60 graus no chão',
        [
          'Escada de 6 m, com 30° junto à parede.',
          'A altura é 6 × seno de 30°.',
          '6 × 0,5 = 3 m.',
          'A janela está a 5 m: não alcança.',
        ],
        2,
        'A altura é 6 × seno de 60°.',
        {
          w: 392,
          ao: (() => {
            const p = 24.5
            const [x, y] = [462, 144]
            const [pe, canto, topo]: Ponto[] = [
              [x, y],
              [x + 3 * p, y],
              [x + 3 * p, y - 6 * p * Math.cos(Math.PI / 6)],
            ]
            return [
              ret(canto![0], topo![1] - 6, 9, y - topo![1] + 6, { c: 'cinza' }),
              poli([pe!, canto!, topo!], { c: 'papel', b: 'noite', e: 2 }),
              angulo(topo!, pe!, canto!, '', { r: 34, fundo: 'amareloClaro', c: '#b98900' }),
              angulo(pe!, canto!, topo!, '', { r: 24 }),
              traco([pe!, topo!], { b: 'azul', e: 5 }),
              txt(topo![0] - 34, topo![1] + 16, '30°', { t: 16, a: 'end', c: '#8a6500' }),
              txt(x - 6, y - 12, '60°', { t: 16, a: 'end', c: 'coral' }),
              txt(x + 24, y - 66, '6 m', { t: 16, a: 'end', c: 'azul' }),
              txt(canto![0] + 16, y - 58, 'altura', { t: 16, a: 'start' }),
            ]
          })(),
        },
      ),
      p: [
        'O seno usa o lado **de frente** para o ângulo, e a altura encosta nos 30°. De frente para ela está o ângulo do chão: 60°, pois os três ângulos somam 180° e um deles é reto.',
        'O seno de 60° é perto de 0,87, e 6 × 0,87 dá cerca de **5,2 m**. A escada alcança a janela, com uns 20 cm de sobra.',
      ],
    },
    lembre: 'Primeiro o ângulo, depois o lado **de frente** para ele. Seno = oposto ÷ hipotenusa.',
    vez: [
      {
        p: 'Um cabo de 13 m vai do alto de uma antena de 12 m até o chão, a 5 m da base. Qual é o seno do ângulo do cabo com o chão? E o do ângulo lá em cima?',
        onde: 'Os dois senos:',
        r: 'No chão, o lado de frente é a antena: **{{12|13}}**. Em cima, é a distância até a base: **{{5|13}}**.',
      },
      {
        p: 'Uma rampa de 9 m faz 30° com o chão. A que altura ela chega?',
        r: 'A altura fica de frente para os 30°: 9 × {{1|2}} = **4,5 m**.',
      },
      {
        p: 'Uma lona em triângulo tem lados de 6 m e 7 m, com 30° entre eles. Júlio calculou a área assim: 6 × 7 ÷ 2 = 21 m^{2}. Confira e corrija.',
        linhas: 3,
        r: 'O lado de 7 m está inclinado e não é a altura. Com a base de 6 m, a altura é 7 × {{1|2}} = 3,5 m, e a área, 6 × 3,5 ÷ 2 = **10,5 m^{2}**, metade do que ele achou.',
      },
    ],
    jogo: ['basico', 'Triângulo de três, quatro e cinco'],
  },
  {
    titulo: 'Dependência, condicionamento e equiprobabilidade',
    assunto: 'Probabilidade',
    ideia:
      'Quando todos os casos têm a **mesma chance**, a chance é o número de casos que servem dividido pelo total. Para “pelo menos um”, conte o contrário, “nenhum”, e tire de 1.',
    partes: [
      {
        t: 'Pelo menos um: conte o contrário',
        antes: [
          'O plantão de sexta é sorteado na moeda entre Débora e uma colega. São três sextas, e uma não influencia a outra. **Qual é a chance de Débora pegar pelo menos um?**',
        ],
        fig: desenho(
          640,
          172,
          'Tabela com os oito resultados das três sextas. Débora aparece em sete deles. Só no último a colega fica com as três',
          ...[1, 2, 3].map((n, l) =>
            txt(86, 27 + l * 34, `sexta ${n}`, { t: 17, a: 'end', p: 700 }),
          ),
          ...SEXTAS.map((s, i) => {
            const x = 100 + i * 64 + (i === 7 ? 14 : 0)
            return (
              [...s]
                .map(
                  (q, l) =>
                    ret(x, 4 + l * 34, 58, 34, {
                      c: q === 'D' ? 'amarelo' : 'azulClaro',
                      b: 'noite',
                      e: 1.8,
                    }) + txt(x + 29, 27 + l * 34, q, { t: 19 }),
                )
                .join('') + (i === 7 ? ret(x - 5, -1, 68, 112, { b: 'coral', e: 4, r: 6 }) : '')
            )
          }),
          chave(100, 542, 114, 'Débora em pelo menos um: 7 casos', { t: 18, c: 'verde' }),
          txt(591, 134, 'nenhum:', { t: 17, c: 'coral' }),
          txt(591, 154, '1 caso', { t: 17, c: 'coral' }),
        ),
        depois: [
          'São 2 × 2 × 2 = 8 casos de mesma chance. Em só um deles Débora não aparece: a chance de nenhum é {{1|8}}. A de pelo menos um é 1 − {{1|8}} = **{{7|8}}**. Isso vale porque os dois grupos dividem a tabela inteira, sem sobrar nem repetir caso.',
        ],
      },
      {
        t: 'As somas de dois dados',
        antes: [
          'No jogo de revisão do cursinho, cada um anda a soma de dois dados. André e Débora querem saber: **a soma 3 sai tanto quanto a soma 6?**',
        ],
        fig: desenho(
          640,
          196,
          'Tabela de 6 por 6 com as somas de dois dados. A soma 3 ocupa 2 casas, e a soma 6, 5 casas. Em 60 lançamentos, André viu a soma 3 quatro vezes e a soma 6 nove vezes',
          tabela(
            24,
            4,
            Array.from({ length: 7 }, () => 40),
            Array.from({ length: 7 }, (_, l) =>
              Array.from({ length: 7 }, (_, c) =>
                !l && !c ? '+' : !l ? c : !c ? l : somaDe(l, c),
              ),
            ),
            {
              h: 27,
              t: 17,
              marca: (l, c) =>
                !l || !c
                  ? 'azulClaro'
                  : somaDe(l, c) === 3
                    ? 'coralClaro'
                    : somaDe(l, c) === 6
                      ? 'amarelo'
                      : null,
            },
          ),
          tabela(
            344,
            32,
            [84, 92, 110],
            [
              ['', 'na tabela', 'em 60 vezes'],
              ['soma 3', '2 em 36', '4'],
              ['soma 6', '5 em 36', '9'],
            ],
            {
              h: 36,
              t: 16,
              marca: (l, c) => (c || !l ? null : l === 1 ? 'coralClaro' : 'amarelo'),
            },
          ),
          txt(482, 168, 'cada casa: a mesma chance', { t: 17, c: 'cinza' }),
        ),
        depois: [
          'Não: a soma 3 ocupa 2 casas, e a soma 6, **5**. As casas 1 + 2 e 2 + 1 são diferentes, porque os dados são dois. Lançar 60 vezes mostra a tendência, mas depende da sorte. Se um dado for viciado, as casas perdem a mesma chance, e a tabela não serve.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: somar chances que se sobrepõem',
      quem: 'andre',
      diz: 'Quatro raspadinhas, um quarto cada: já conto com o prêmio.',
      fig: passos(
        'A solução de André em quatro linhas, com a terceira marcada como errada, e a linha certa embaixo',
        [
          'Cada raspadinha tem chance de 1/4 de ter prêmio.',
          'São quatro raspadinhas, e uma não influencia a outra.',
          '1/4 + 1/4 + 1/4 + 1/4 = 1.',
          'É certeza de prêmio.',
        ],
        3,
        'Nenhum prêmio: 81/256. Pelo menos um: 175/256.',
      ),
      p: [
        'Só se somam chances de casos que **não acontecem juntos**. Duas raspadinhas podem ter prêmio ao mesmo tempo, e a soma conta esse caso mais de uma vez.',
        'Conte o contrário. Em 4 × 4 × 4 × 4 = 256 casos, 3 × 3 × 3 × 3 = 81 não têm prêmio. Sobram 175 em 256, cerca de **7 em 10**: é boa chance, não certeza.',
      ],
    },
    lembre:
      '“Pelo menos um” é 1 menos “nenhum”. Só some chances de casos que não acontecem juntos.',
    vez: [
      {
        p: 'Uma moeda comum é lançada 4 vezes. Qual é a chance de sair cara pelo menos uma vez?',
        r: 'São 2 × 2 × 2 × 2 = 16 casos, e só um não tem cara. A chance é 1 − {{1|16}} = **{{15|16}}**.',
      },
      {
        p: 'No lançamento de dois dados comuns, qual soma tem mais chance: 4 ou 9? Dê as duas chances.',
        linhas: 2,
        r: 'A soma 4 ocupa 3 casas (1 + 3, 2 + 2, 3 + 1): {{3|36}}. A soma 9 ocupa 4 (3 + 6, 4 + 5, 5 + 4, 6 + 3): {{4|36}}. O **9** tem mais chance.',
      },
      {
        p: 'Duas entregas têm, cada uma, 1 chance em 5 de atrasar, e uma não influencia a outra. Júlio diz que a chance de pelo menos uma atrasar é {{2|5}}. Confira.',
        linhas: 3,
        r: 'Em 5 × 5 = 25 casos, 4 × 4 = 16 não têm atraso. A chance é 1 − {{16|25}} = **{{9|25}}**, menor que {{2|5}} = {{10|25}}. Júlio contou duas vezes o caso em que as duas atrasam.',
      },
    ],
    jogo: ['intermediario', 'Ao menos uma cara'],
  },
  {
    titulo: 'Argumentos com quantificadores e conectivos',
    assunto: 'Lógica',
    ideia:
      'Uma regra com **todo** garante os casos de dentro do grupo e se cala sobre os de fora. A **volta** dela é outra afirmação e precisa de um argumento próprio.',
    partes: [
      {
        t: 'O que uma regra com todo garante',
        antes: [
          'O aviso do prédio diz: todo morador do bloco A pode usar a piscina às terças. Débora mora no bloco B. **O que o aviso garante para ela?**',
        ],
        fig: desenho(
          640,
          182,
          'O bloco A, com todas as janelas marcadas com certo, e o bloco B, com interrogação em todas. No meio, o aviso',
          predio(10, 'bloco A', 'azulClaro', (x, y) => certo(x, y, 9)),
          quadro(186, 46, 268, ['Todo morador do bloco A', 'pode usar a piscina', 'às terças.'], {
            t: 19,
            h: 96,
            fundo: 'amareloClaro',
          }),
          traco(
            [
              [320, 142],
              [320, 176],
            ],
            { e: 6, b: 'madeira' },
          ),
          predio(480, 'bloco B', 'papel', (x, y) => txt(x, y + 6.5, '?', { t: 18, c: 'cinza' })),
        ),
        depois: [
          'Nada: nem que ela pode, nem que não pode. O aviso garante o bloco A e **se cala** sobre os outros. Concluir “quem é do B não pode” é ler o que não está escrito. Para decidir, Débora precisa da regra do bloco B.',
        ],
      },
      {
        t: 'A volta da regra',
        antes: [
          'Na loja, todo pedido acima de R$ 500 tem frete grátis. Débora olhou os 10 fretes grátis da semana: todos eram de pedidos acima de R$ 500. **Isso prova a volta da regra?**',
        ],
        fig: desenho(
          640,
          188,
          'À esquerda, dez pacotes de pedidos acima de 500 reais: casos a favor. À direita, um pacote de 200 reais com cupom: um caso contra, que derruba a volta',
          txt(320, 18, 'A volta: se tem frete grátis, então passa de R$ 500.', { t: 19 }),
          ret(10, 34, 350, 150, { c: 'papel', b: 'linha', e: 2, r: 10 }),
          txt(185, 58, 'Débora: 10 casos a favor', { t: 18, c: 'azul' }),
          ...Array.from({ length: 10 }, (_, i) =>
            pacote(41 + (i % 5) * 61, 70 + Math.floor(i / 5) * 42, 'madeiraClara'),
          ),
          txt(185, 174, 'mostram uma tendência', { t: 17, p: 700 }),
          ret(378, 34, 252, 150, { c: 'papel', b: 'coral', e: 2.4, r: 10 }),
          txt(504, 58, 'André: 1 caso contra', { t: 18, c: 'coral' }),
          pacote(400, 82, 'coralClaro', 58),
          txt(472, 96, 'pedido de R$ 200', { t: 16, a: 'start' }),
          txt(472, 117, 'com cupom de frete', { t: 16, a: 'start', p: 700 }),
          txt(504, 174, 'derruba a volta', { t: 17, p: 700 }),
          errado(630, 38, 13),
        ),
        depois: [
          'Não. A regra é “se p, então q”, e a volta, “se q, então p”. **Um caso** contra a derruba. E se André não achasse nenhum? Também não provaria: pode haver um que ninguém viu. Falta um argumento que valha para **todo** frete grátis.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: a volta usada como regra',
      quem: 'debora',
      diz: 'Minha colega se inscreveu no prazo, então foi aprovada.',
      fig: passos(
        'A solução de Débora em quatro linhas, com a terceira marcada como errada, e a linha certa embaixo',
        [
          'Todo aprovado na primeira fase se inscreveu até o dia 10.',
          'Minha colega se inscreveu no dia 8.',
          'Então ela está entre os aprovados.',
          'Ela já pode estudar para a segunda fase.',
        ],
        3,
        'A inscrição no prazo não garante a aprovação. Falta o resultado.',
      ),
      p: [
        'A linha 1 diz: se foi aprovado, então se inscreveu até o dia 10. A linha 3 usou a **volta**, sem conferir. Muita gente se inscreve cedo e não passa.',
        'A inscrição no prazo é **necessária**: sem ela, ninguém foi aprovado. Mas não é **suficiente**: sozinha, não garante a aprovação. É preciso esperar o resultado.',
      ],
    },
    lembre: 'Muitos casos a favor não provam “todo”. **Um** caso contra derruba.',
    vez: [
      {
        p: 'Aviso no terminal: “Todo ônibus da linha 12 passa pelo hospital”. Helena está num ônibus da linha 30. O que o aviso diz sobre o caminho dela?',
        r: '**Nada.** Ele só fala da linha 12. O ônibus da linha 30 pode passar pelo hospital ou não.',
      },
      {
        p: 'Regra da loja: se a entrega passa de 20 km, então cobra taxa. Escreva a volta dessa regra e invente um caso que a derrube.',
        linhas: 2,
        r: 'A volta: **se cobra taxa, então a entrega passa de 20 km**. Um caso que a derruba: uma entrega de 5 km com taxa por ser num domingo.',
      },
      {
        p: 'Júlio viu 40 contratos com desconto, todos de clientes antigos, e escreveu: “Está provado: todo desconto é de cliente antigo”. Confira. O que faltaria para provar?',
        linhas: 3,
        r: '**Não está provado.** Os 40 casos mostram uma tendência, e pode haver um desconto que ele não viu. Faltaria algo que valha para todo desconto, como uma norma da empresa que só o permita a clientes antigos.',
      },
    ],
    jogo: ['avancado', 'O contrário de todos é nenhum?'],
  },
]
