import type { AulaDoAluno } from '../modelo'
import {
  barra,
  bola,
  type Cor,
  caixa,
  caminho,
  certo,
  chave,
  circ,
  desenho,
  errado,
  etiqueta,
  malha,
  meia,
  morango,
  poli,
  repetir,
  ret,
  saco,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'

const D = 'dede-crianca' as const
const B = 'debinha-crianca' as const
const AZUL = '#7fa9f8'
const VERMELHO = '#f08a7d'
const VERDE = '#8fd4a8'
const ROSA = '#f7a8c4'
const ROXO = '#b79cf0'
const divisa = (x: number, y1: number, y2: number) =>
  traco(
    [
      [x, y1],
      [x, y2],
    ],
    { e: 1.6, b: 'linha' },
  )

// ── Multiplicação ───────────────────────────────────────────────────────────────────────────────

const CORES_DO_CORTE: Cor[] = ['azulClaro', 'amareloClaro', 'verdeClaro', 'roxoClaro']
/**
 * Retângulo cortado em dezenas e unidades, com `l` pontos por unidade nos dois lados. `mostra` diz
 * quais dos quatro pedaços já foram contados: em cima, os de `a` e `b` por `c`; embaixo, por `d`.
 */
const cortado = (
  x: number,
  y: number,
  [a, b]: [number, number],
  [c, d]: [number, number],
  l: number,
  mostra: [boolean, boolean, boolean, boolean],
  lado: (n: number) => string = String,
) => {
  const pedaco = (i: number, x1: number, y1: number, w: number, h: number) =>
    ret(x1, y1, w * l, h * l, {
      c: mostra[i] ? CORES_DO_CORTE[i] : 'papel',
      b: mostra[i] ? 'noite' : 'coral',
      e: 2.2,
      tracejado: !mostra[i],
    }) +
    txt(x1 + (w * l) / 2, y1 + (h * l) / 2 + 6.5, mostra[i] ? w * h : '?', {
      t: 18,
      c: mostra[i] ? 'noite' : 'coral',
    })
  return (
    pedaco(0, x, y, a, c) +
    pedaco(1, x + a * l, y, b, c) +
    pedaco(2, x, y + c * l, a, d) +
    pedaco(3, x + a * l, y + c * l, b, d) +
    txt(x + (a * l) / 2, y - 9, a, { t: 18, c: 'azul' }) +
    txt(x + (a + b / 2) * l, y - 9, b, { t: 18, c: 'azul' }) +
    txt(x - 10, y + (c * l) / 2 + 6, lado(c), { t: 18, a: 'end', c: 'azul' }) +
    txt(x - 10, y + (c + d / 2) * l + 6, lado(d), { t: 18, a: 'end', c: 'azul' })
  )
}

// ── Divisão ─────────────────────────────────────────────────────────────────────────────────────

const bala = (x: number, y: number, c: Cor = 'coralClaro') =>
  [-1, 1]
    .map((s) =>
      poli(
        [
          [x + 7 * s, y],
          [x + 16 * s, y - 6],
          [x + 16 * s, y + 6],
        ],
        { c, b: 'noite', e: 1.5 },
      ),
    )
    .join('') + circ(x, y, 8.5, { c, b: 'noite', e: 1.5 })
const pacotinho = (x: number, y: number, e = 1) =>
  caminho(
    `M${x - 8 * e} ${y - 9 * e} L${x - 11 * e} ${y + 13 * e} H${x + 11 * e} L${x + 8 * e} ${y - 9 * e} Z`,
    { c: 'azulClaro', b: 'noite', e: 1.8 },
  ) +
  poli(
    [
      [x - 10 * e, y - 15 * e],
      [x + 10 * e, y - 15 * e],
      [x + 5 * e, y - 9 * e],
      [x - 5 * e, y - 9 * e],
    ],
    { c: 'amarelo', b: 'noite', e: 1.5 },
  )
const botao = (x: number, y: number) =>
  circ(x, y, 12, { c: AZUL, b: 'noite', e: 1.8 }) +
  circ(x - 3.5, y, 1.8, { c: 'noite' }) +
  circ(x + 3.5, y, 1.8, { c: 'noite' })
const pipoca = (x: number, y: number) =>
  [-7, 0, 7]
    .map((d) => circ(x + d, y - 10, 5, { c: 'amareloClaro', b: 'noite', e: 1.4 }))
    .join('') +
  poli(
    [
      [x - 11, y - 8],
      [x + 11, y - 8],
      [x + 8, y + 11],
      [x - 8, y + 11],
    ],
    { c: 'coralClaro', b: 'noite', e: 1.6 },
  ) +
  traco(
    [
      [x, y - 7],
      [x, y + 10],
    ],
    { e: 3, b: 'coral' },
  )
/** Cesta de 6 lugares com `n` saquinhos de pipoca; a da sobra fica tracejada. */
const cesta = (x: number, y: number, n: number, sobra = false) =>
  ret(x, y, 110, 82, {
    c: sobra ? 'amareloClaro' : 'papel',
    b: sobra ? 'coral' : 'noite',
    e: 2.4,
    r: 8,
    tracejado: sobra,
  }) + repetir(n, 3, 32, 32, (a, b) => pipoca(a, b), x + 23, y + 26)

/** Cordão de festa com 13 bandeirinhas, de `x` até `x + w`. */
const cordao = (x: number, y: number, w: number) => {
  const cores: Cor[] = ['coral', 'amarelo', AZUL, VERDE]
  const barriga = (k: number) => y + 14 * (1 - (2 * k - 1) ** 2)
  const p = Array.from({ length: 41 }, (_, i): [number, number] => [
    x + (w * i) / 40,
    barriga(i / 40),
  ])
  return (
    traco(p, { e: 2.6 }) +
    Array.from({ length: 13 }, (_, i) => {
      const k = (i + 0.5) / 13
      const cx = x + w * k
      return poli(
        [
          [cx - 14, barriga(k) + 1],
          [cx + 14, barriga(k) + 1],
          [cx, barriga(k) + 27],
        ],
        { c: cores[i % 4], b: 'noite', e: 1.8 },
      )
    }).join('')
  )
}

// ── Histórias com morangos ──────────────────────────────────────────────────────────────────────

const quadroDaHistoria = (
  x: number,
  y: number,
  nome: string,
  conta: string,
  c: Cor,
  dentro: string,
) =>
  ret(x, y, 312, 110, { c: 'papel', b: 'linha', e: 2, r: 12 }) +
  txt(x + 14, y + 27, nome, { t: 18, a: 'start', c: 'cinza' }) +
  etiqueta(x + 232, y + 22, conta, { t: 18, w: 144, fundo: c }) +
  dentro
const potinho = (x: number, y: number, dentro: string) =>
  caminho(`M${x - 25} ${y} L${x - 20} ${y + 44} H${x + 20} L${x + 25} ${y}`, {
    c: 'azulClaro',
    b: 'noite',
    e: 2,
  }) + dentro

// ── Pior caso ───────────────────────────────────────────────────────────────────────────────────

/** Peça de montar com dois pinos em cima. */
const peca = (x: number, y: number, c: Cor) =>
  ret(x - 15, y - 8, 11, 8, { c, b: 'noite', e: 1.8 }) +
  ret(x + 4, y - 8, 11, 8, { c, b: 'noite', e: 1.8 }) +
  ret(x - 22, y, 44, 20, { c, b: 'noite', e: 2, r: 3 })
const balde = (x: number, y: number, n: number, extra = false) =>
  repetir(n, 2, 26, -24, (a, b) => bola(a, b, 11.5, 'amareloClaro'), x - 13, y + 46) +
  (extra ? bola(x, y - 2, 11.5, 'amarelo') : '') +
  caminho(`M${x - 38} ${y + 6} L${x - 30} ${y + 62} H${x + 30} L${x + 38} ${y + 6}`, {
    b: 'noite',
    e: 3,
  })

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Multiplicar cortando em pedaços',
    assunto: 'Multiplicação',
    ideia:
      'Um retângulo grande pode ser cortado em pedaços fáceis de contar. Depois, some todos os pedaços, sem esquecer nenhum.',
    partes: [
      {
        t: 'Cortar um lado do retângulo',
        antes: [
          'Debinha ajudou a plantar alfaces na horta da escola: 7 fileiras, com 16 em cada uma. Contar uma por uma demora. **Que conta diz quantas são?**',
        ],
        fig: desenho(
          640,
          210,
          'Um retângulo de 7 fileiras e 16 colunas, cortado em 10 colunas e 6 colunas. O primeiro pedaço tem 70 e o segundo tem 42',
          chave(34, 264, 32, '10', { t: 19, acima: true }),
          chave(270, 408, 32, '6', { t: 19, acima: true, c: 'verde' }),
          malha(34, 40, 10, 7, 23, () => 'azulClaro'),
          malha(270, 40, 6, 7, 23, () => 'verdeClaro'),
          txt(18, 128, 7, { t: 19 }),
          etiqueta(149, 121, String(7 * 10), { t: 22, fundo: 'papel', w: 58 }),
          etiqueta(339, 121, String(7 * 6), { t: 22, fundo: 'papel', w: 58 }),
          txt(528, 72, `7 × 10 = ${7 * 10}`, { t: 20, c: 'azul' }),
          txt(528, 108, `7 × 6 = ${7 * 6}`, { t: 20, c: 'verde' }),
          etiqueta(528, 154, `70 + 42 = ${7 * 16}`, { t: 20, w: 200, fundo: 'amarelo' }),
        ),
        depois: [
          'É 7 × 16. Corte o 16 em 10 e 6: são 7 fileiras de 10, que dão 70, e 7 fileiras de 6, que dão 42. Juntando, são **112 alfaces**. O corte não perde nem repete nenhuma.',
        ],
      },
      {
        t: 'Cortar os dois lados',
        antes: [
          'No muro do pátio vai um painel com 23 fileiras de 14 azulejos. Dedé contou um por um e se perdeu. **Como deixar a conta mais fácil?**',
        ],
        fig: desenho(
          640,
          218,
          'Um painel de 23 fileiras e 14 colunas cortado em quatro pedaços: 20 vezes 10 são 200, 20 vezes 4 são 80, 3 vezes 10 são 30 e 3 vezes 4 são 12',
          cortado(150, 28, [10, 4], [20, 3], 8, [true, true, true, true], (n) => `${n} fileiras`),
          ...[
            [20, 10],
            [20, 4],
            [3, 10],
            [3, 4],
          ].map(([f, a], i) =>
            etiqueta(452, 30 + i * 40, `${f} × ${a} = ${f! * a!}`, {
              t: 19,
              w: 200,
              fundo: CORES_DO_CORTE[i],
            }),
          ),
          txt(452, 201, `soma: ${23 * 14}`, { t: 22 }),
        ),
        depois: [
          'Debinha cortou os dois lados em dezenas e unidades: 20 e 3, 10 e 4. São sempre **quatro pedaços**. Agora é só somar: 200 + 80 + 30 + 12 = **322 azulejos**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: faltaram dois pedaços',
      quem: D,
      diz: '24 × 13: 20 × 10 = 200 e 4 × 3 = 12. São 212 cadeiras!',
      fig: desenho(
        640,
        138,
        'Um retângulo de 24 por 13 cortado em quatro pedaços. Só o de 200 e o de 12 foram contados. Os outros dois têm um ponto de interrogação',
        cortado(110, 28, [20, 4], [10, 3], 8, [true, false, false, true]),
        txt(470, 40, 'ficaram de fora', { t: 18, c: 'cinza' }),
        etiqueta(470, 70, `4 × 10 = ${4 * 10}`, { t: 19, w: 170, fundo: 'coralClaro' }),
        etiqueta(470, 112, `20 × 3 = ${20 * 3}`, { t: 19, w: 170, fundo: 'coralClaro' }),
      ),
      p: [
        'O auditório tem 24 fileiras de 13 cadeiras. Dedé fez dezena com dezena e unidade com unidade. São **quatro** pedaços, e ele esqueceu dois.',
        'Some todos: 200 + 40 + 60 + 12 = **312**. Faltavam 100 cadeiras!',
      ],
    },
    lembre: 'Cortou os dois lados? Confira se você somou os quatro pedaços.',
    vez: [
      {
        p: 'O corte separa as colunas em 10 e 3. Quantos quadradinhos há ao todo?',
        fig: desenho(
          600,
          92,
          'Um retângulo de 6 linhas, cortado em 10 colunas azuis e 3 colunas verdes',
          malha(200, 4, 10, 6, 14, () => 'azulClaro'),
          malha(346, 4, 3, 6, 14, () => 'verdeClaro'),
        ),
        onde: 'Quadradinhos:',
        r: 'São 6 linhas: 6 × 10 = 60 e 6 × 3 = 18. Ao todo, 60 + 18 = **78 quadradinhos**.',
      },
      {
        p: 'Um teatro tem 32 fileiras, com 12 cadeiras em cada uma. Quantas cadeiras são?',
        onde: 'Cadeiras:',
        r: '30 × 10 = 300, 30 × 2 = 60, 2 × 10 = 20 e 2 × 2 = 4. Somando: **384 cadeiras**.',
      },
      {
        p: 'Para fazer 35 × 12, Debinha somou 300 + 60 + 50 = 410. Está certo? Por quê?',
        linhas: 2,
        r: '**Não.** Falta um pedaço: 5 × 2 = 10. O certo é 410 + 10 = **420**.',
      },
    ],
    jogo: ['basico', 'Primeiro vinte, depois sete'],
  },
  {
    titulo: 'Dividir em etapas e cuidar da sobra',
    assunto: 'Divisão com sobra',
    ideia:
      'Tire primeiro os grupos grandes e depois os menores. O que sobra no fim é o resto. A pergunta decide o que fazer com ele.',
    partes: [
      {
        t: 'Primeiro os grupos grandes',
        antes: [
          'Debinha vai guardar 638 lápis da escola em estojos de 5. Encher um estojo por vez levaria a tarde inteira. **Como dá para ir mais rápido?**',
        ],
        fig: desenho(
          640,
          220,
          'Barra de 638 lápis cortada em 500, 100, 35 e 3. Embaixo, a tabela das etapas: 100 estojos usam 500 e sobram 138; 20 estojos usam 100 e sobram 38; 7 estojos usam 35 e sobram 3',
          barra(
            20,
            4,
            38,
            [
              [(500 * 600) / 638, '500', 'azulClaro'],
              [(100 * 600) / 638, '100', 'verdeClaro'],
              [(35 * 600) / 638, '35', 'amareloClaro'],
            ],
            { t: 18 },
          ),
          ret(20 + (635 * 600) / 638, 3, (3 * 600) / 638, 40, { c: 'coral' }),
          txt(624, 64, 'sobram 3', { t: 17, a: 'end', c: 'coral' }),
          tabela(
            20,
            78,
            [110, 130, 110],
            [
              ['estojos', 'lápis usados', 'sobram'],
              [100, 100 * 5, 638 - 500],
              [20, 20 * 5, 138 - 100],
              [7, 7 * 5, 38 - 35],
            ],
            {
              h: 34,
              t: 18,
              marca: (l, c) =>
                l === 3 && c === 2
                  ? 'coralClaro'
                  : l && c < 2
                    ? (['azulClaro', 'verdeClaro', 'amareloClaro'] as Cor[])[l - 1]!
                    : null,
            },
          ),
          etiqueta(506, 126, `100 + 20 + 7 = ${100 + 20 + 7}`, { t: 19, w: 216, fundo: 'amarelo' }),
          txt(506, 168, '127 estojos', { t: 19 }),
          txt(506, 195, 'e resto 3', { t: 18, c: 'coral' }),
        ),
        depois: [
          'Cem estojos usam 500 lápis, e sobram 138. Vinte usam 100, e sobram 38. Sete usam 35, e sobram 3. Com 3 lápis não dá para encher mais um: são **127 estojos** e **resto 3**.',
        ],
      },
      {
        t: 'A pergunta decide o que fazer com a sobra',
        antes: [
          'Na festa junina, Dedé arruma 29 saquinhos de pipoca em cestas. Em cada cesta cabem 6. **Quantas cestas ficam cheias? E quantas guardam tudo?**',
        ],
        fig: desenho(
          640,
          206,
          'Quatro cestas cheias, com 6 saquinhos em cada uma, e uma quinta cesta com os 5 que sobraram. Ficam cheias 4 cestas. Para guardar todos são 5 cestas',
          chave(8, 502, 34, 'cestas cheias: 4', { t: 18, acima: true }),
          ...[0, 1, 2, 3, 4].map(
            (i) =>
              cesta(8 + i * 128, 46, i < 4 ? 6 : 29 - 24, i === 4) +
              txt(63 + i * 128, 150, i < 4 ? (i + 1) * 6 : `sobram ${29 - 24}`, {
                t: 18,
                c: i < 4 ? 'azul' : 'coral',
              }),
          ),
          chave(8, 630, 160, 'para guardar todos: 5 cestas', { t: 18, c: 'verde' }),
        ),
        depois: [
          'De 6 em 6: 6, 12, 18, 24. São **4 cestas cheias**, e sobram 5 saquinhos. Para guardar todos, a sobra também precisa de uma cesta: **5 cestas**. A conta foi a mesma, mas a resposta mudou com a pergunta.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: parar cedo demais',
      quem: B,
      diz: 'São 87 balas, 4 em cada saquinho. Fiz 20 saquinhos, e o resto é 7!',
      fig: desenho(
        640,
        126,
        'Vinte saquinhos usam 80 balas. Das 7 que ficaram, 4 enchem mais um saquinho e 3 são o resto',
        repetir(20, 10, 29, 38, (a, b) => pacotinho(a, b), 26, 26),
        chave(12, 302, 86, '20 saquinhos: 80 balas', { t: 17 }),
        ret(338, 6, 150, 78, { c: 'papel', b: 'verde', e: 2.6, r: 12 }),
        repetir(4, 2, 62, 36, (a, b) => bala(a, b), 382, 27),
        txt(413, 110, 'mais 1 saquinho', { t: 17, c: 'verde' }),
        ret(508, 6, 126, 78, { c: 'papel', b: 'coral', e: 2.6, r: 12, tracejado: true }),
        bala(544, 27) + bala(598, 27) + bala(571, 63),
        txt(571, 110, 'resto: 3', { t: 18, c: 'coral' }),
      ),
      p: [
        'Vinte saquinhos usam 80 balas, e sobram 7. Mas 7 é maior que 4: ainda dá para encher **mais um**.',
        'Ficam 3 balas. Como 3 é menor que 4, agora acabou: **21 saquinhos** e **resto 3**.',
      ],
    },
    lembre: 'O resto é sempre menor que o grupo. Se não for, cabe mais um.',
    vez: [
      {
        p: 'Cada camisa leva 6 botões. Quantas camisas ficam completas? Qual é o resto?',
        fig: desenho(
          600,
          60,
          'Vinte e três botões soltos, em duas filas: 12 na de cima e 11 na de baixo',
          repetir(23, 12, 32, 30, (a, b) => botao(a, b), 124, 15),
        ),
        onde: 'Camisas e resto:',
        r: 'São 23 botões. Três camisas usam 18, e sobram 5. São **3 camisas**, e o **resto é 5**.',
      },
      {
        p: 'Dedé põe 458 figurinhas em pacotes de 6. Quantos pacotes? Qual é o resto?',
        onde: 'Pacotes e resto:',
        r: '70 pacotes usam 420, e sobram 38. Mais 6 usam 36, e sobram 2. São **76 pacotes**, e o **resto é 2**.',
      },
      {
        p: 'No passeio, 50 crianças vão de barco. Em cada barco cabem 8. São 6 ou 7 barcos para levar todas? Por quê?',
        linhas: 2,
        r: 'São **7 barcos**. Seis barcos levam 6 × 8 = 48, e sobram 2 crianças. Elas também precisam de um barco.',
      },
    ],
    jogo: ['basico', 'Figurinhas fora do pacote'],
  },
  {
    titulo: 'Dividir por número de dois algarismos',
    assunto: 'Divisão',
    ideia:
      'Antes da conta, pense em quantos grupos de dez cabem. Assim você já sabe perto de quanto vai dar. Depois, tire de um em um.',
    partes: [
      {
        t: 'Pensar antes de dividir',
        antes: [
          'No hortifrúti, Dedé guarda 372 ovos em caixas de uma dúzia. Uma dúzia são 12. **Vão ser mais de 30 caixas ou menos de 30?**',
        ],
        fig: desenho(
          640,
          194,
          'Trinta caixas guardam 360 ovos e cabem em 372. Quarenta caixas guardariam 480 e passam. Embaixo, uma barra de 372 ovos com três blocos de 10 caixas, de 120 ovos cada um, e mais uma caixa de 12 ovos',
          etiqueta(150, 20, `30 caixas: ${30 * 12} ovos`, { t: 18, w: 208 }) + certo(276, 20),
          txt(150, 56, 'cabe em 372', { t: 17, c: 'verde' }),
          etiqueta(464, 20, `40 caixas: ${40 * 12} ovos`, { t: 18, w: 208, fundo: 'coralClaro' }) +
            errado(590, 20),
          txt(464, 56, 'passa de 372', { t: 17, c: 'coral' }),
          chave(20, 620, 106, '372 ovos', { t: 18, acima: true }),
          barra(
            20,
            112,
            36,
            [
              ...Array.from({ length: 3 }, (): [number, string, Cor] => [
                (120 * 600) / 372,
                '120 ovos',
                'azulClaro',
              ]),
              [(12 * 600) / 372, '', 'amarelo'],
            ],
            { t: 18 },
          ),
          ...[0, 1, 2].map((i) =>
            txt(20 + ((i + 0.5) * 120 * 600) / 372, 169, '10 caixas', { t: 18, c: 'azul' }),
          ),
          txt(609, 169, '12 ovos', { t: 17 }),
          txt(609, 189, '1 caixa', { t: 17, c: 'azul' }),
        ),
        depois: [
          'Mais de 30: 30 caixas guardam 360 ovos, e 40 já passariam. Chegar perto assim, antes da conta, é **estimar**. Agora a conta: 30 caixas usam 360 ovos, e os 12 que sobram enchem mais uma. São **31 caixas**.',
        ],
      },
      {
        t: 'Quando ainda sobra alguma coisa',
        antes: [
          'A turma de Debinha recortou 290 bandeirinhas para enfeitar o pátio. Cada cordão leva 13. **Quantos cordões dá para fazer?**',
        ],
        fig: desenho(
          640,
          206,
          'Um cordão com 13 bandeirinhas. Embaixo, a tabela das etapas: 20 cordões usam 260 e sobram 30; mais 1 usa 13 e sobram 17; mais 1 usa 13 e sobram 4',
          cordao(20, 6, 430),
          txt(462, 24, '1 cordão:', { t: 18, a: 'start' }),
          txt(462, 46, '13 bandeirinhas', { t: 18, a: 'start' }),
          tabela(
            20,
            66,
            [110, 130, 110],
            [
              ['cordões', 'usadas', 'sobram'],
              [20, 20 * 13, 290 - 260],
              [1, 13, 30 - 13],
              [1, 13, 17 - 13],
            ],
            {
              h: 34,
              t: 18,
              marca: (l, c) =>
                l === 3 && c === 2
                  ? 'coralClaro'
                  : l && c < 2
                    ? l === 1
                      ? 'azulClaro'
                      : 'amareloClaro'
                    : null,
            },
          ),
          etiqueta(506, 112, `20 + 1 + 1 = ${20 + 1 + 1}`, { t: 19, w: 200, fundo: 'amarelo' }),
          txt(506, 154, '22 cordões', { t: 19 }),
          txt(506, 181, 'e resto 4', { t: 18, c: 'coral' }),
        ),
        depois: [
          'Primeiro, os grupos de dez: 20 cordões usam 260 bandeirinhas, e sobram 30. Depois, de um em um: mais um, e sobram 17. Mais outro, e sobram 4. Como 4 é menor que 13, acabou: **22 cordões** e **resto 4**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: o zero que sumiu',
      quem: D,
      diz: '1.224 garrafinhas, 12 por caixa: 12 dá 1, e 24 dá 2. São 12 caixas!',
      fig: desenho(
        640,
        120,
        'Doze caixas guardam só 144 garrafinhas. O 1.200 enche 100 caixas e o 24 enche 2. Na tabela, o resultado tem 1 centena, 0 dezena e 2 unidades',
        txt(96, 34, '12 caixas', { t: 18, c: 'cinza' }),
        txt(96, 66, `12 × 12 = ${12 * 12}`, { t: 20, c: 'coral' }),
        errado(96, 92, 13),
        divisa(196, 8, 112),
        etiqueta(312, 34, `1.200 ÷ 12 = ${1200 / 12}`, { t: 19, w: 196 }),
        etiqueta(312, 84, `24 ÷ 12 = ${24 / 12}`, { t: 19, w: 196, fundo: 'amareloClaro' }),
        seta(420, 59, 456, 59, { b: 'cinza', e: 3.4 }),
        tabela(470, 24, [46, 46, 46], [['C', 'D', 'U'], [...String(1224 / 12)]], {
          h: 36,
          t: 20,
          marca: (l, c) => (l && c === 1 ? 'amarelo' : null),
        }),
        certo(626, 78, 13),
      ),
      p: [
        'Doze caixas guardam só 144 garrafinhas. O pedaço da frente não é 12: são **1.200**, que enchem 100 caixas.',
        'As outras 24 enchem mais 2. São **102 caixas**. O zero guarda a casa das dezenas.',
      ],
    },
    lembre: 'Antes da conta, pense: quantos grupos de dez cabem?',
    vez: [
      {
        p: 'São 195 fotos em álbuns de 15. Complete a tabela. Quantos álbuns enchem?',
        fig: desenho(
          600,
          94,
          'Tabela: 10 álbuns usam 150 fotos e sobram 45. A linha de baixo está vazia',
          tabela(
            120,
            2,
            [120, 120, 120],
            [
              ['álbuns', 'fotos', 'sobram'],
              [10, 10 * 15, 195 - 150],
              ['', '', ''],
            ],
            { h: 30, t: 18 },
          ),
        ),
        onde: 'Álbuns:',
        r: '10 álbuns usam 150 fotos, e sobram 45. Mais 3 usam 45, e não sobra nenhuma. São **13 álbuns**.',
      },
      {
        p: 'Separe 500 tampinhas em montes de 23. Quantos montes? Qual é o resto?',
        onde: 'Montes e resto:',
        r: '20 montes usam 460, e sobram 40. Mais 1 usa 23, e sobram 17. São **21 montes**, e o **resto é 17**.',
      },
      {
        p: 'Dedé fez 1.456 ÷ 14 e achou 14. Pense antes: isso pode estar certo? Por quê?',
        linhas: 2,
        r: '**Não.** 14 × 14 = 196, bem menos que 1.456. São 1.400 ÷ 14 = 100 e 56 ÷ 14 = 4. O certo é **104**.',
      },
    ],
    jogo: ['basico', 'Pacotes de doze'],
  },
  {
    titulo: 'Que conta resolve?',
    assunto: 'Problemas',
    ideia:
      'Juntar é conta de mais. Tirar é conta de menos. Grupos iguais é conta de vezes. Repartir igual é dividir. Desenhe a história antes de escolher.',
    partes: [
      {
        t: 'Desenhe a história',
        antes: [
          'No piquenique, Dedé e Debinha inventaram quatro histórias com morangos. Os números são sempre 20 e 5, mas as contas mudam. **Como saber qual usar?**',
        ],
        fig: desenho(
          640,
          232,
          'Quatro quadros. Juntar: 20 morangos mais 5 são 25. Tirar: de 20 morangos saem 5 e ficam 15. Grupos iguais: 5 potinhos com 20 são 100. Repartir: 20 morangos em 5 potinhos são 4 em cada um',
          quadroDaHistoria(
            4,
            2,
            'juntar',
            `20 + 5 = ${20 + 5}`,
            'azulClaro',
            repetir(20, 10, 16, 24, (a, b) => morango(a, b, 6), 26, 62) +
              txt(197, 81, '+', { t: 24 }) +
              repetir(5, 5, 16, 0, (a, b) => morango(a, b, 6), 222, 74),
          ),
          quadroDaHistoria(
            324,
            2,
            'tirar',
            `20 − 5 = ${20 - 5}`,
            'coralClaro',
            repetir(15, 10, 16, 24, (a, b) => morango(a, b, 6), 346, 62) +
              ret(424, 75, 84, 24, {
                c: 'coralClaro',
                b: 'coral',
                e: 2,
                r: 8,
                tracejado: true,
              }) +
              repetir(5, 5, 16, 0, (a, b) => morango(a, b, 6), 434, 86) +
              txt(520, 93, 'comeu 5', { t: 17, a: 'start', c: 'coral' }),
          ),
          quadroDaHistoria(
            4,
            120,
            'grupos iguais',
            `5 × 20 = ${5 * 20}`,
            'verdeClaro',
            [0, 1, 2, 3, 4]
              .map((i) =>
                potinho(
                  40 + i * 60,
                  174,
                  repetir(
                    20,
                    5,
                    7.6,
                    9,
                    (a, b) => circ(a, b, 3.2, { c: 'coral' }),
                    40 + i * 60 - 15.2,
                    183,
                  ),
                ),
              )
              .join(''),
          ),
          quadroDaHistoria(
            324,
            120,
            'repartir',
            `20 ÷ 5 = ${20 / 5}`,
            'amareloClaro',
            [0, 1, 2, 3, 4]
              .map((i) =>
                potinho(
                  360 + i * 60,
                  174,
                  repetir(4, 2, 18, 20, (a, b) => morango(a, b, 6), 360 + i * 60 - 9, 187),
                ),
              )
              .join(''),
          ),
        ),
        depois: [
          'Um monte se junta ao outro: **mais**. Uma parte vai embora: **menos**. Todos os potinhos têm 20: grupos iguais, conta de **vezes**. Os 20 se repartem por igual em 5 potinhos: **dividir**. O desenho mostra a conta.',
        ],
      },
      {
        t: 'Deixar a conta fácil',
        antes: [
          'Na campanha do agasalho chegaram 5 caixas. Cada caixa tem 9 pares de meias, e cada par tem 2 meias. **Como fazer 5 × 9 × 2 do jeito mais fácil?**',
        ],
        fig: desenho(
          640,
          184,
          'Cinco caixas com 9 pares cada uma, e um par com 2 meias. Na ordem: 5 vezes 9 são 45, e 45 vezes 2 são 90. Juntando o 5 e o 2: 10, e 10 vezes 9 são 90',
          ...[0, 1, 2, 3, 4].map((i) => caixa(8 + i * 88, 6, 78, 54, 'madeiraClara', '9 pares')),
          divisa(462, 4, 64),
          meia(500, 36, AZUL, 0.9) + meia(540, 36, AZUL, 0.9),
          txt(574, 32, '1 par:', { t: 17, a: 'start' }),
          txt(574, 53, '2 meias', { t: 17, a: 'start' }),
          txt(8, 110, 'na ordem', { t: 18, a: 'start', c: 'cinza' }),
          etiqueta(276, 104, `5 × 9 = ${5 * 9}`, { t: 19, w: 170 }),
          seta(372, 104, 414, 104, { b: 'cinza', e: 3.4 }),
          etiqueta(516, 104, `45 × 2 = ${45 * 2}`, { t: 19, w: 170 }),
          txt(8, 160, 'o 5 com o 2', { t: 18, a: 'start', c: 'verde' }),
          etiqueta(276, 154, `5 × 2 = ${5 * 2}`, { t: 19, w: 170, fundo: 'amarelo' }),
          seta(372, 154, 414, 154, { b: 'verde', e: 3.4 }),
          etiqueta(516, 154, `10 × 9 = ${10 * 9}`, { t: 19, w: 170, fundo: 'amarelo' }),
          certo(622, 154, 13),
        ),
        depois: [
          'Na ordem, 45 × 2 dá mais trabalho. O 5 e o 2 juntos dão 10, e 10 × 9 = **90 meias**. Trocar a ordem dos números não muda o resultado da multiplicação. Para conferir, divida: 90 ÷ 10 = 9.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: escolher pela palavra',
      quem: B,
      diz: 'Dedé tem 40 conchas, 15 a mais que o primo. 40 + 15 = 55!',
      fig: desenho(
        640,
        114,
        'A barra de Dedé tem 40: um pedaço de 25, igual à barra do primo, e um pedaço de 15 que passa',
        txt(84, 35, 'Dedé', { t: 19, a: 'end' }),
        barra(
          96,
          8,
          40,
          [
            [25 * 9, '', 'azulClaro'],
            [15 * 9, '15 a mais', 'coralClaro'],
          ],
          { t: 18 },
        ),
        txt(470, 35, '40 conchas', { t: 19, a: 'start' }),
        txt(84, 87, 'primo', { t: 19, a: 'end' }),
        barra(96, 60, 40, [[25 * 9, String(40 - 15), 'azulClaro']], { t: 20 }),
        traco(
          [
            [96 + 25 * 9, 4],
            [96 + 25 * 9, 108],
          ],
          { b: 'cinza', e: 1.8, tracejado: true },
        ),
        etiqueta(470, 80, `40 − 15 = ${40 - 15}`, { t: 19, w: 170, fundo: 'amarelo' }),
      ),
      p: [
        'Quem juntou mais foi Dedé. Então o primo tem **menos** de 40. A palavra “mais” apareceu, mas a conta é de menos.',
        'Tire da barra de Dedé o pedaço que passa: 40 − 15 = **25 conchas**. Confira: 25 + 15 = 40.',
      ],
    },
    lembre: 'Uma palavra não escolhe a conta. Desenhe a história primeiro.',
    vez: [
      {
        p: 'Que conta diz quantas balas há ao todo? Faça a conta.',
        fig: desenho(
          600,
          92,
          'Quatro saquinhos, cada um com 15 balas',
          ...[0, 1, 2, 3].map(
            (i) =>
              pacotinho(150 + i * 100, 32, 1.9) +
              txt(150 + i * 100, 84, '15 balas', { t: 18, c: 'cinza' }),
          ),
        ),
        onde: 'Conta e balas:',
        r: 'São 4 grupos iguais de 15. A conta é de vezes: 4 × 15 = **60 balas**.',
      },
      {
        p: 'Faça 2 × 17 × 5 do jeito mais fácil. Que números você juntou primeiro?',
        onde: 'Juntei, e deu:',
        r: 'O **2 e o 5** juntos dão 10. Depois, 10 × 17 = **170**.',
      },
      {
        p: 'Debinha leu 36 páginas, 14 a menos que Dedé. Ele leu 22 ou 50 páginas? Por quê?',
        linhas: 2,
        r: 'Ele leu **50**. Quem leu menos foi Debinha, então Dedé passa de 36. São 36 + 14 = 50.',
      },
    ],
    jogo: ['basico', 'O detetive das contas'],
  },
  {
    titulo: 'Garantir é pensar no pior caso',
    assunto: 'Certeza',
    ideia:
      'Sorte não é certeza. Para garantir, imagine o pior caso: tudo cheio até o limite, sem dar certo. Depois, ponha mais uma.',
    partes: [
      {
        t: 'Sorte não é certeza',
        antes: [
          'Na quermesse, Dedé tira bolinhas de um saco sem olhar. Há muitas azuis e muitas vermelhas. Ganha quem tirar três da mesma cor. **Quantas bolinhas garantem?**',
        ],
        fig: desenho(
          640,
          206,
          'Um saco com bolinhas azuis e vermelhas. No meio, o pior caso: duas azuis e duas vermelhas. À direita, a quinta bolinha completa três azuis ou três vermelhas',
          saco(80, 40, [VERMELHO, AZUL, AZUL, VERMELHO, AZUL, VERMELHO, VERMELHO, AZUL]),
          txt(80, 166, 'sem olhar', { t: 17, c: 'cinza' }),
          divisa(172, 8, 198),
          txt(278, 24, 'o pior caso', { t: 18 }),
          ...[AZUL, VERMELHO].flatMap((c, l) =>
            [0, 1].map((i) => bola(256 + i * 44, 62 + l * 62, 18, c)),
          ),
          txt(278, 174, '2 + 2 = 4', { t: 18, c: 'azul' }),
          txt(278, 197, 'ainda não ganhou', { t: 17, c: 'cinza' }),
          divisa(386, 8, 198),
          txt(514, 24, 'mais uma bolinha', { t: 18 }),
          ...[AZUL, VERMELHO].flatMap((c, l) => [
            ...[0, 1, 2].map((i) => bola(430 + i * 44, 62 + l * 62, 18, c)),
            circ(518, 62 + l * 62, 23, { b: 'verde', e: 3, tracejado: true }),
            certo(566, 62 + l * 62, 13),
          ]),
          txt(452, 99, 'ou', { t: 17, c: 'cinza' }),
          txt(514, 174, '4 + 1 = 5', { t: 18, c: 'verde' }),
          txt(514, 197, 'as duas dão certo', { t: 17, c: 'cinza' }),
        ),
        depois: [
          'Três iguais logo no começo é **sorte**. Garantir é dar certo sempre. O pior caso é tirar 2 azuis e 2 vermelhas, sem ganhar. A próxima só pode ser azul ou vermelha, e **qualquer uma completa três**. Por isso, **5 bolinhas** garantem.',
        ],
      },
      {
        t: 'Encher até o limite',
        antes: [
          'Debinha precisa de 3 peças de montar da mesma cor. O saco tem peças de 5 cores, e ela pega sem olhar. **Quantas peças garantem?**',
        ],
        fig: desenho(
          640,
          180,
          'Cinco caixas, uma para cada cor, com duas peças em cada uma: dez peças. Mais uma peça vai fazer três em alguma caixa',
          ...([AZUL, VERDE, 'amarelo', ROSA, ROXO] as Cor[]).map(
            (c, i) =>
              caminho(`M${12 + i * 92} 14 V96 H${88 + i * 92} V14`, {
                c: 'papel',
                b: 'noite',
                e: 2.6,
              }) +
              peca(50 + i * 92, 70, c) +
              peca(50 + i * 92, 38, c),
          ),
          chave(12, 456, 106, '5 × 2 = 10 peças', { t: 18 }),
          txt(234, 172, 'nenhuma cor com três', { t: 17, c: 'cinza' }),
          divisa(482, 10, 170),
          txt(562, 28, 'mais uma', { t: 18 }),
          peca(562, 52, 'papel') + txt(562, 69, '?', { t: 17 }),
          txt(562, 110, '10 + 1 = 11', { t: 19, c: 'verde' }),
          txt(562, 142, 'faz três em', { t: 17, c: 'cinza' }),
          txt(562, 163, 'alguma caixa', { t: 17, c: 'cinza' }),
        ),
        depois: [
          'Imagine uma caixa para cada cor. O limite é 2 peças em cada uma: 5 × 2 = 10, e ainda não há três iguais. A próxima peça cai numa caixa que já tem 2 e faz três. **11 peças** garantem.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: encher demais',
      quem: D,
      diz: 'São 4 baldes, e ganho com 5 em um deles. 4 × 5 = 20 bolinhas!',
      fig: desenho(
        640,
        106,
        'Quatro baldes com quatro bolinhas em cada um. Mais uma bolinha cai num deles e faz cinco',
        ...[0, 1, 2, 3].map((i) => balde(70 + i * 104, 32, 4, i === 1)),
        txt(470, 48, `4 × 4 = ${4 * 4}`, { t: 20, a: 'start' }),
        txt(470, 82, `16 + 1 = ${16 + 1}`, { t: 20, a: 'start', c: 'verde' }),
      ),
      p: [
        'Quando **um** balde chega a 5, Dedé já ganhou. No pior caso ninguém ganhou ainda, e cada balde para em 4.',
        'São 4 × 4 = 16 bolinhas. Mais uma faz 5 em algum balde: **17 bolinhas** garantem.',
      ],
    },
    lembre: 'Encha tudo até um a menos que o pedido. Depois ponha mais uma.',
    vez: [
      {
        p: 'Na gaveta há muitas meias destas 3 cores. Sem olhar, quantas garantem 2 da mesma cor?',
        fig: desenho(
          600,
          70,
          'Uma meia amarela, uma meia roxa e uma meia verde',
          ...(['amarelo', ROXO, VERDE] as Cor[]).map((c, i) => meia(200 + i * 100, 36, c, 1.1)),
        ),
        onde: 'Meias:',
        r: 'O pior caso é uma de cada cor: 3 meias. A próxima repete alguma cor: 3 + 1 = **4 meias**.',
      },
      {
        p: 'Debinha guarda livros em 5 caixas, sem olhar. Quantos livros garantem alguma caixa com 4?',
        onde: 'Livros:',
        r: 'O pior caso é 3 livros em cada caixa: 5 × 3 = 15. Mais um faz 4 em alguma: **16 livros**.',
      },
      {
        p: 'Dedé guardou 9 carrinhos em 4 caixas. É certeza que alguma caixa ficou com 3 ou mais? Por quê?',
        linhas: 2,
        r: '**Sim.** Com 2 em cada caixa, só cabem 4 × 2 = 8 carrinhos. O nono carrinho faz 3 em alguma caixa.',
      },
    ],
    jogo: ['basico', 'Três bolinhas, duas caixas'],
  },
]
