import type { AulaDoAluno } from '../modelo'
import {
  barra,
  type Cor,
  cadeado,
  cartao,
  circ,
  desenho,
  errado,
  folha,
  grupo,
  poli,
  ret,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { alturaDaSolucao, type Ponto, retaReal, solucao } from '../pecas-avancadas'

const linha = (a: Ponto, b: Ponto, o: { b?: Cor; e?: number; tracejado?: boolean } = {}) =>
  traco([a, b], { e: 2, ...o })

/** O corte em zigue-zague de uma peça comprida, de (x, y) para baixo. */
const corte = (x: number, y: number, h: number) => {
  const borda = (d: number): Ponto[] => [
    [x + d, y - 4],
    [x + d + 8, y + h * 0.35],
    [x + d - 4, y + h * 0.65],
    [x + d + 4, y + h + 4],
  ]
  return (
    poli([...borda(0), ...borda(14).reverse()], { c: 'fundo' }) +
    traco(borda(0), { e: 1.8 }) +
    traco(borda(14), { e: 1.8 })
  )
}

/** O mapa de quadras: (x, y) é a esquina de partida, embaixo à esquerda; `l` é o lado da quadra. */
export function mapa(x: number, y: number, l: number, leste: number, norte: number) {
  const em = (a: number, b: number): Ponto => [x + a * l, y - b * l]
  return {
    em,
    svg:
      ret(x, y - norte * l, leste * l, norte * l, { c: 'papel' }) +
      Array.from({ length: leste + 1 }, (_, a) =>
        linha(em(a, 0), em(a, norte), { b: 'linha', e: 5 }),
      ).join('') +
      Array.from({ length: norte + 1 }, (_, b) =>
        linha(em(0, b), em(leste, b), { b: 'linha', e: 5 }),
      ).join(''),
    /** A rota escrita em passos: `L` anda uma quadra a leste; `N`, ao norte. `d` afasta o traço. */
    rota: (passos: string, c: Cor = 'azul', de: Ponto = [0, 0], d = 0, e = 5) => {
      let [a, b] = de
      const pts = [
        em(a, b),
        ...[...passos].map((p) => {
          if (p === 'L') a++
          else b++
          return em(a, b)
        }),
      ]
      return traco(
        pts.map(([p, q]) => [p + d, q + d]),
        { b: c, e },
      )
    },
  }
}
/** Quantos caminhos chegam a cada esquina: `N[norte][leste]`. Esquina fechada vale zero. */
export function somas(leste: number, norte: number, fechada: Ponto | null = null) {
  const n: number[][] = []
  for (let b = 0; b <= norte; b++) {
    n.push([])
    for (let a = 0; a <= leste; a++) {
      const zero = fechada && fechada[0] === a && fechada[1] === b
      const chega = (a ? n[b]![a - 1]! : 0) + (b ? n[b - 1]![a]! : 0)
      n[b]!.push(zero ? 0 : a + b ? chega : 1)
    }
  }
  return n
}
/** O mapa com o número de caminhos escrito em cada esquina. */
export function mapaDeSomas(
  x: number,
  y: number,
  l: number,
  leste: number,
  norte: number,
  o: { r?: number; cor?: (a: number, b: number) => Cor; fechada?: Ponto } = {},
) {
  const m = mapa(x, y, l, leste, norte)
  const r = o.r ?? 16
  return (
    m.svg +
    somas(leste, norte, o.fechada)
      .flatMap((fila, b) =>
        fila.map((n, a) => {
          const [p, q] = m.em(a, b)
          return (
            circ(p, q, r, { c: o.cor?.(a, b) ?? 'papel', b: 'noite', e: 2 }) +
            txt(p, q + r * 0.4, n, { t: r * 1.12 })
          )
        }),
      )
      .join('')
  )
}
const L_N = (x: number, y: number, passos: string) =>
  [...passos]
    .map((p, i) =>
      cartao(x + i * 34, y, p, { w: 30, h: 32, t: 19, c: p === 'N' ? 'amarelo' : 'azulClaro' }),
    )
    .join('')

/** O cadeado da casa proibida, com o meio dele em (x, y). */
const tranca = (x: number, y: number, e: number) => grupo(x, y, cadeado(0, 0), e)

/** Barras com a linha de cada marca; no eixo aparecem só os números de `rotulos`. */
function barras(
  x: number,
  y: number,
  w: number,
  porUnidade: number,
  dados: [string, number, Cor][],
  o: { de?: number; ate: number; linha: number; rotulos: number; t?: number },
) {
  const de = o.de ?? 0
  const t = o.t ?? 15
  const v = (n: number) => y - (n - de) * porUnidade
  const l = w / dados.length
  return (
    Array.from({ length: Math.round((o.ate - de) / o.linha) + 1 }, (_, i) => {
      const n = de + i * o.linha
      return (
        linha([x, v(n)], [x + w, v(n)], { b: i ? 'linha' : 'noite', e: i ? 1.4 : 3 }) +
        ((n - de) % o.rotulos ? '' : txt(x - 9, v(n) + t * 0.35, n, { t, a: 'end', c: 'cinza' }))
      )
    }).join('') +
    dados
      .map(
        ([nome, n, c], i) =>
          ret(x + (i + 0.2) * l, v(n), l * 0.6, y - v(n), { c, b: 'noite', e: 2 }) +
          txt(x + (i + 0.5) * l, y + t + 6, nome, { t }),
      )
      .join('')
  )
}

const antes = ['LNN', 'NLN', 'NNL']
const mapaDaLoterica = mapa(96, 184, 40, 2, 4)
const mapaDaObra = mapa(434, 116, 46, 4, 1)
const mapaDaPergunta = mapa(212, 98, 40, 4, 2)

const ESPERAS = [8, 14, 50]

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'O que uma medida realmente conta',
    assunto: 'Medidas e unidades',
    ideia:
      'Medir é contar quantas vezes uma **unidade** cabe no que se mede. O número só diz qual medida é maior quando as duas usam a mesma unidade. Um metro tem 100 centímetros.',
    partes: [
      {
        t: 'Mesma unidade antes da conta',
        antes: [
          'Um cliente leva dois pedaços de cano: um de 1,30 m e outro de 118 cm. Pelos números, 118 parece bem mais que 1,3. **Qual cano é o maior, e por quanto?**',
        ],
        fig: desenho(
          640,
          160,
          'Os dois canos com os começos alinhados sobre uma escala em centímetros: um vai até 130, o outro até 118, com 12 centímetros de diferença',
          ret(40, 6, 130 * 4.2, 34, { c: 'azulClaro', b: 'noite', e: 2, r: 6 }),
          txt(40 + 65 * 4.2, 30, '1,30 m = 130 cm', { t: 19 }),
          ret(40, 52, 118 * 4.2, 34, { c: 'verdeClaro', b: 'noite', e: 2, r: 6 }),
          txt(40 + 59 * 4.2, 76, '118 cm', { t: 19 }),
          linha([40 + 118 * 4.2, 6], [40 + 118 * 4.2, 112], { b: 'coral', tracejado: true }),
          linha([40 + 130 * 4.2, 6], [40 + 130 * 4.2, 112], { b: 'coral', tracejado: true }),
          txt(40 + 124 * 4.2, 74, '12 cm', { t: 15, c: 'coral' }),
          retaReal(40, 118, 130 * 4.2, 0, 130, { passo: 10, setas: false }).svg,
          txt(626, 146, 'cm', { t: 16, c: 'cinza' }),
        ),
        depois: [
          'Um metro tem 100 cm, então 1,30 m são 130 cm. Agora a conta serve: 130 − 118 = **12 cm** a mais no cano de 1,30 m. O 118 era maior só no número, porque o centímetro é bem menor que o metro: cabe mais vezes no mesmo cano.',
        ],
      },
      {
        t: 'Alinhar os começos',
        antes: [
          'Débora compara sarrafos aos pares: um de 1 m com um de 107 cm, e um de 4 m com um de 404 cm. **Em qual par a diferença é maior?**',
        ],
        fig: desenho(
          640,
          176,
          'Dois pares de sarrafos com os começos alinhados. No primeiro par sobram 7 centímetros; no segundo, 4',
          linha([20, 8], [20, 172], { b: 'azul', tracejado: true }),
          txt(28, 16, 'começos alinhados', { t: 16, a: 'start', c: 'azul' }),
          ...(
            [
              ['1 m = 100 cm', '107 cm', 7],
              ['4 m = 400 cm', '404 cm', 4],
            ] as const
          ).map(([a, b, s], i) => {
            const y = 28 + i * 80
            return (
              ret(20, y, 440, 28, { c: 'madeiraClara', b: 'noite', e: 2 }) +
              ret(20, y + 32, 440 + s * 9, 28, { c: 'madeiraClara', b: 'noite', e: 2 }) +
              ret(460, y + 32, s * 9, 28, { c: 'amarelo', b: 'noite', e: 2 }) +
              txt(170, y + 20, a, { t: 18 }) +
              txt(170, y + 52, b, { t: 18 }) +
              corte(330, y, 28) +
              corte(330, y + 32, 28) +
              txt(586, y + 52, `sobra: ${s} cm`, { t: 18, c: 'coral' })
            )
          }),
        ),
        depois: [
          'Com os começos alinhados, a sobra é a diferença: **7 cm** no primeiro par e 4 cm no segundo. Com um sarrafo 5 cm à frente do outro, a sobra lida mudaria 5 cm. Sem o material na mão, a conta resolve: 404 − 400 = 4. Mais metros não quer dizer mais diferença.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: o rodapé que faltou',
      quem: 'andre',
      diz: 'Tenho 430 e a parede tem 4,5. Sobra bastante.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 15) + 58,
        'A solução de André com a linha 3 marcada como errada e, embaixo, a parede de 450 centímetros e o pedaço de 430, com 20 a menos',
        solucao(
          10,
          2,
          620,
          [
            'A parede tem 4,5 m.',
            'O pedaço de rodapé tem 430 cm.',
            '430 é muito mais que 4,5.',
            'O pedaço sobra; não preciso comprar outro.',
          ],
          { t: 15, errada: 3 },
        ),
        barra(10, alturaDaSolucao(4, 15) + 6, 24, [[450 * 1.25, 'parede: 450 cm', 'papel']], {
          t: 15,
        }),
        barra(
          10,
          alturaDaSolucao(4, 15) + 32,
          24,
          [[430 * 1.25, 'pedaço: 430 cm', 'madeiraClara']],
          { t: 15 },
        ),
        ret(10 + 430 * 1.25, alturaDaSolucao(4, 15) + 32, 20 * 1.25, 24, {
          c: 'coralClaro',
          b: 'coral',
          e: 2,
        }),
        txt(604, alturaDaSolucao(4, 15) + 50, '20 cm', { t: 16, c: 'coral' }),
      ),
      p: [
        'A linha 3 comparou centímetros com metros. Na mesma unidade, 4,5 m são 450 cm, e 430 é **menos** que 450: faltam 20 cm.',
        'André precisa de mais um pedaço, de pelo menos 20 cm e com folga para o corte.',
      ],
    },
    lembre: 'Primeiro a mesma unidade, depois a conta. Um metro são 100 centímetros.',
    vez: [
      {
        p: 'A mesa tem 1,75 m, e a toalha, 190 cm. Qual é a mais comprida, e por quanto?',
        r: '1,75 m = 175 cm. **A toalha** é mais comprida: 190 − 175 = **15 cm**.',
      },
      {
        p: 'Um armário de 2,4 m de largura vai entre duas paredes que estão a 236 cm uma da outra. Ele cabe? Quanto sobra ou falta?',
        r: '2,4 m = 240 cm, mais que 236. **Não cabe**: faltam **4 cm** de espaço.',
      },
      {
        p: 'Júlio mediu a tábua sem encostar o começo dela no zero da trena. Leu a marca do fim e anotou 92 cm. Confira e diga a medida certa.',
        fig: desenho(
          600,
          96,
          'Tábua que começa na marca 15 e termina na marca 92 de uma trena em centímetros',
          ...[15, 92].map(
            (n) =>
              linha([30 + n * 5.4, 18], [30 + n * 5.4, 62], { b: 'coral', tracejado: true }) +
              txt(30 + n * 5.4, 14, n, { t: 18, c: 'coral' }),
          ),
          ret(30 + 15 * 5.4, 24, 77 * 5.4, 28, { c: 'madeiraClara', b: 'noite', e: 2 }),
          retaReal(30, 64, 540, 0, 100, { passo: 10, setas: false }).svg,
          txt(30 + 53.5 * 5.4, 44, 'tábua', { t: 17 }),
        ),
        linhas: 2,
        r: 'A tábua vai da marca 15 à marca 92: 92 − 15 = **77 cm**. O 92 conta também os 15 cm que ficaram antes da tábua.',
      },
    ],
    jogo: ['basico', 'De metro para centímetro'],
  },
  {
    titulo: 'Localizar, girar e mudar de perspectiva',
    assunto: 'Mapas e trajetos',
    ideia:
      'Dois números localizam uma esquina: quadras a leste e quadras ao norte. Para contar os trajetos que passam por ela, **multiplique** os trechos de antes pelos de depois.',
    partes: [
      {
        t: 'Os trajetos que passam pela esquina',
        antes: [
          'Débora vai do apartamento ao escritório: 2 quadras a leste e 4 ao norte, sem voltar. No caminho, para na lotérica, no ponto (1, 2): 1 a leste e 2 ao norte. **De quantos jeitos ela pode ir?**',
        ],
        fig: desenho(
          640,
          208,
          'Mapa de 2 quadras por 4 com a lotérica no ponto 1, 2. Ao lado, os três trechos até ela e os três trechos depois dela: 3 vezes 3',
          mapaDaLoterica.svg,
          mapaDaLoterica.rota('NLN', 'azul'),
          mapaDaLoterica.rota('NNL', 'coral', [1, 2]),
          ...(
            [
              [0, 0, 'azul'],
              [1, 2, 'amarelo'],
              [2, 4, 'coral'],
            ] as [number, number, Cor][]
          ).map(([a, b, c]) =>
            circ(...mapaDaLoterica.em(a, b), a === 1 ? 11 : 8, { c, b: 'noite', e: 2 }),
          ),
          txt(96, 206, 'apartamento', { t: 16 }),
          txt(192, 28, 'escritório', { t: 16, a: 'start' }),
          txt(192, 110, 'lotérica (1, 2)', { t: 16, a: 'start' }),
          ...antes.flatMap((p, i) =>
            (
              [
                [330 + i * 50, 'azul'],
                [506 + i * 50, 'coral'],
              ] as [number, Cor][]
            ).map(([x, c]) => {
              const m = mapa(x, 128, 30, 1, 2)
              return m.svg + m.rota(p, c)
            }),
          ),
          txt(395, 50, '3 trechos antes', { t: 17, c: 'azul' }),
          txt(571, 50, '3 trechos depois', { t: 17, c: 'coral' }),
          txt(483, 107, '×', { t: 28 }),
          txt(483, 174, '3 × 3 = 9', { t: 24 }),
        ),
        depois: [
          'Cada um dos 3 trechos de antes segue por qualquer um dos 3 de depois: 3 × 3 = **9 trajetos**. Em letras, passam = a × d. Leste e norte são do mapa, não de quem anda: virar o corpo não muda o ponto.',
        ],
      },
      {
        t: 'Listar os trajetos ou somar as entradas',
        antes: [
          'André faz uma entrega a 3 quadras a leste e 1 ao norte da loja. **Quantos trajetos ele tem, sem voltar?** Débora lista, com L de leste e N de norte. André soma as entradas de cada esquina.',
        ],
        fig: desenho(
          640,
          176,
          'À esquerda, a lista dos quatro trajetos em letras L e N. À direita, o mapa com o número de caminhos em cada esquina: embaixo, 1, 1, 1, 1; em cima, 1, 2, 3, 4',
          ...['LLLN', 'LLNL', 'LNLL', 'NLLL'].map(
            (p, i) =>
              txt(24, 26 + i * 42, `${i + 1}.`, { t: 17, c: 'cinza' }) + L_N(44, 4 + i * 42, p),
          ),
          mapaDeSomas(272, 136, 96, 3, 1, {
            r: 20,
            cor: (a, b) => (a === 3 && b ? 'amarelo' : 'papel'),
          }),
          seta(560, 112, 560, 66, { b: 'coral', e: 3 }),
          seta(490, 40, 534, 40, { b: 'coral', e: 3 }),
          txt(560, 12, '3 + 1 = 4', { t: 18, c: 'coral' }),
          txt(272, 174, 'loja', { t: 16, c: 'cinza' }),
          txt(596, 46, 'entrega', { t: 16, a: 'start', c: 'cinza' }),
        ),
        depois: [
          'Os dois acham **4**. Só se chega a uma esquina por baixo ou pela esquerda: some as entradas. Com 4 a leste e 3 ao norte, a lista teria 35 linhas; o mapa, uma soma por esquina. Esquina fechada vale 0.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: a esquina em obra',
      quem: 'debora',
      diz: 'Passam pela obra 3 mais 1. Sobra um trajeto só para o banco.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de Débora com a linha 3 marcada como errada e corrigida. Ao lado, o mapa com a esquina em obra e as duas rotas que não passam por ela',
        solucao(
          4,
          2,
          392,
          [
            'Ao todo, são 5 trajetos.',
            'Até a obra, 3 trechos; depois dela, 1.',
            'Passam pela obra 3 + 1 = 4.',
            'Sobra 1: não dá para alternar.',
          ],
          { t: 16, errada: 3, nova: 'Passam pela obra 3 × 1 = 3. Sobram 2.' },
        ),
        mapaDaObra.svg,
        mapaDaObra.rota('LLLLN', 'azul', [0, 0], 3),
        mapaDaObra.rota('LLLNL', 'verde', [0, 0], -3),
        errado(...mapaDaObra.em(2, 1), 13),
        txt(526, 46, 'obra', { t: 16, c: 'coral' }),
        txt(618, 46, 'banco', { t: 15 }),
        txt(452, 146, 'escritório', { t: 15 }),
      ),
      p: [
        'São 4 quadras a leste e 1 ao norte. Um trajeto pela obra é um trecho de antes **seguido** do trecho de depois. Eles se combinam, e a conta é de vezes: 3 × 1 = 3.',
        'Evitam a obra 5 − 3 = **2 trajetos**: subir logo depois dela ou no fim. Dá para alternar.',
      ],
    },
    lembre: 'Um trecho **e depois** outro: multiplique. Um trajeto **ou** outro: some.',
    vez: [
      {
        p: 'A academia fica 5 quadras a leste e 1 ao norte de casa. Quantos trajetos há, sem voltar?',
        r: 'Somando as entradas, a linha de cima fica 1, 2, 3, 4, 5, **6 trajetos**: um para cada esquina em que se pode subir.',
      },
      {
        p: 'Há 4 trajetos de casa à farmácia e 5 da farmácia ao trabalho. Quantos passam pela farmácia? Se ao todo são 36, quantos não passam?',
        onde: 'Passam e não passam:',
        r: 'Passam 4 × 5 = **20**. Não passam 36 − 20 = **16**.',
      },
      {
        p: 'A esquina com X está em obra. André anda só a leste e ao norte e quer um trajeto diferente por dia, de segunda a sábado. Dá?',
        fig: desenho(
          600,
          118,
          'Mapa de 4 quadras a leste por 2 ao norte, com a esquina 2, 1 em obra',
          mapaDaPergunta.svg,
          circ(...mapaDaPergunta.em(0, 0), 8, { c: 'azul', b: 'noite', e: 2 }),
          circ(...mapaDaPergunta.em(4, 2), 8, { c: 'coral', b: 'noite', e: 2 }),
          errado(...mapaDaPergunta.em(2, 1), 13),
          txt(196, 104, 'casa', { t: 17, a: 'end' }),
          txt(388, 24, 'trabalho', { t: 17, a: 'start' }),
        ),
        linhas: 2,
        r: 'Ao todo são 15. Passam pela obra 3 × 3 = 9 e evitam 15 − 9 = **6 trajetos**. Dá: um para cada um dos seis dias.',
      },
    ],
    jogo: ['basico', 'Com ou sem passar por B'],
  },
  {
    titulo: 'Contar com organização',
    assunto: 'Contagem',
    ideia:
      'Para contar combinações sem repetir nem esquecer, monte uma tabela: cada casa é um par. Conte **linhas vezes colunas** e tire as casas proibidas.',
    partes: [
      {
        t: 'Torneiras, acabamentos e a casa que não existe',
        antes: [
          'André monta o mostruário da loja: 3 modelos de torneira e 7 acabamentos. Só o modelo de parede não sai no dourado. **Quantas torneiras diferentes cabem no mostruário?**',
        ],
        fig: desenho(
          640,
          184,
          'Tabela de 3 modelos por 7 acabamentos com as torneiras numeradas de 1 a 20 e um cadeado na casa da torneira de parede dourada',
          txt(364, 16, 'acabamentos', { t: 16, c: 'cinza' }),
          tabela(
            10,
            24,
            [96, 72, 72, 72, 72, 72, 72, 88],
            [
              ['', 'A', 'B', 'C', 'D', 'E', 'F', 'dourado'],
              ...['modelo 1', 'modelo 2', 'parede'].map((m, i) => [
                m,
                ...Array.from({ length: 7 }, (_, c) => (i === 2 && c === 6 ? '' : i * 7 + c + 1)),
              ]),
            ],
            {
              h: 31,
              t: 17,
              marca: (l, c) => (l === 3 && c === 7 ? 'coralClaro' : l && !c ? 'azulClaro' : null),
            },
          ),
          tranca(586, 24 + 31 * 3.5, 0.8),
          txt(200, 178, '3 × 7 = 21 casas', { t: 20 }),
          txt(456, 178, '21 − 1 = 20 torneiras', { t: 20, c: 'verde' }),
        ),
        depois: [
          'Cada linha tem 7 casas: 3 × 7 = 21. Tirada a casa do cadeado, ficam **20**. Em letras, m × n − p, com p casas proibidas. A tabela não erra porque cada par ocupa uma casa só. Vale quando todas as outras são permitidas.',
        ],
      },
      {
        t: 'Listar um por um ou contar pela tabela',
        antes: [
          'O escritório tem 6 clientes e 4 serviços, e só o cliente pequeno não contrata auditoria. **Quantas linhas terá a planilha?** André lista uma por uma. Débora conta pela tabela.',
        ],
        fig: desenho(
          640,
          184,
          'À esquerda, a planilha com as linhas 1 a 4 escritas e a última, 23. À direita, a tabela de 6 clientes por 4 serviços com um cadeado',
          folha(
            8,
            6,
            228,
            [
              '1. cliente 1, folha',
              '2. cliente 1, impostos',
              '3. cliente 1, abertura',
              '4. cliente 1, auditoria',
              '…',
              '23. pequeno, abertura',
            ],
            { t: 16 },
          ),
          tabela(
            270,
            6,
            [84, 68, 72, 72, 70],
            [
              ['', 'folha', 'impostos', 'abertura', 'auditoria'],
              ...['cliente 1', 'cliente 2', 'cliente 3', 'cliente 4', 'cliente 5', 'pequeno'].map(
                (c) => [c, '', '', '', ''],
              ),
            ],
            {
              h: 25,
              t: 14,
              marca: (l, c) =>
                l === 6 && c === 4
                  ? 'coralClaro'
                  : l && !c
                    ? 'azulClaro'
                    : l && c
                      ? 'verdeClaro'
                      : null,
            },
          ),
          tranca(601, 6 + 25 * 6.5, 0.64),
        ),
        depois: [
          'Os dois chegam a 6 × 4 − 1 = **23**. A lista mostra cada combinação, mas cresce com a planilha, e fica fácil pular uma linha. Com mais 10 clientes que contratam tudo, a tabela responde na hora: 16 × 4 − 1 = 63.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: o kit de pintura',
      quem: 'andre',
      diz: 'Uma restrição, um kit a menos: faço o cartaz ainda hoje.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de André com a linha 3 marcada como errada e corrigida. Ao lado, a tabela de 4 rolos por 6 tintas com dois cadeados na coluna da tinta a óleo',
        solucao(
          4,
          2,
          404,
          [
            '4 rolos, 2 deles de espuma, e 6 tintas.',
            'A tinta a óleo não vai com rolo de espuma.',
            '4 × 6 = 24. Menos 1 proibido: 23.',
            'O cartaz anuncia 23 kits.',
          ],
          { t: 16, errada: 3, nova: 'A regra risca 2 casas: 24 − 2 = 22.' },
        ),
        txt(618, 20, 'óleo', { t: 15, c: 'coral' }),
        ...['', '', 'espuma', 'espuma'].map((s, l) =>
          s ? txt(470, 28 + l * 29 + 20, s, { t: 14, a: 'end' }) : '',
        ),
        txt(470, 48, 'comum', { t: 14, a: 'end' }),
        txt(470, 77, 'comum', { t: 14, a: 'end' }),
        ...Array.from({ length: 24 }, (_, i) =>
          ret(476 + (i % 6) * 26, 28 + Math.floor(i / 6) * 29, 26, 29, {
            c: i === 17 || i === 23 ? 'coralClaro' : 'verdeClaro',
            b: 'cinza',
            e: 1.4,
          }),
        ),
        ...[2, 3].map((l) => tranca(619, 28 + (l + 0.5) * 29, 0.7)),
      ),
      p: [
        'A regra é uma frase só, mas risca **duas casas**: a tinta a óleo com cada rolo de espuma.',
        'O que sai da conta é o número de casas riscadas, não o número de frases da regra. O certo é 24 − 2 = **22 kits**.',
      ],
    },
    lembre: 'Conte a tabela inteira e tire **cada casa** proibida, não cada frase da regra.',
    vez: [
      {
        p: 'Uma lanchonete tem 5 pães e 8 recheios, e qualquer pão vai com qualquer recheio. Quantos sanduíches de um recheio dá para montar?',
        r: 'Uma tabela de 5 linhas e 8 colunas: 5 × 8 = **40 sanduíches**.',
      },
      {
        p: 'Sete vizinhos disputam os cargos de síndico e de vice, e ninguém pode ficar com os dois. De quantas maneiras os cargos podem ser ocupados?',
        r: 'A tabela de síndico por vice tem 7 × 7 = 49 casas. Saem as 7 com a mesma pessoa nos dois cargos: **42 maneiras**.',
      },
      {
        p: 'Uma loja tem 5 cores de camiseta, 3 delas escuras, e 4 estampas. Duas das estampas não saem em cor escura. Débora anota 5 × 4 − 2 = 18. Confira.',
        linhas: 3,
        r: 'Não confere. Cada uma das 2 estampas perde as 3 cores escuras: são 2 × 3 = 6 casas riscadas, e não 2. O certo é 20 − 6 = **14 camisetas**.',
      },
    ],
    jogo: ['basico', 'Cinco tecidos e seis cores'],
  },
  {
    titulo: 'Ler dados antes de calcular',
    assunto: 'Gráficos e mediana',
    ideia:
      'Antes de calcular, leia a **escala** do gráfico: onde ela começa e quanto vale cada linha. Com os dados em ordem, a **mediana** é o valor do meio.',
    partes: [
      {
        t: 'A escala antes da conta',
        antes: [
          'Débora precisa informar as horas extras de três semanas, mas as barras vieram sem os números. **Quanto marca cada barra? Quantas horas teve a semana típica?**',
        ],
        fig: desenho(
          640,
          210,
          'Gráfico de horas extras com números de 10 em 10 e uma linha no meio: barras em 10, 35 e 20. Ao lado, os valores em ordem, com o 20 no centro',
          txt(20, 16, 'horas extras', { t: 15, a: 'start', c: 'cinza' }),
          barras(
            56,
            184,
            284,
            3.9,
            [
              ['semana 1', 10, 'azulClaro'],
              ['semana 2', 35, 'azulClaro'],
              ['semana 3', 20, 'amarelo'],
            ],
            { ate: 40, linha: 5, rotulos: 10 },
          ),
          txt(506, 54, 'em ordem', { t: 18, c: 'cinza' }),
          ...[10, 20, 35].map((n, i) =>
            cartao(400 + i * 76, 68, n, { w: 60, h: 56, c: i === 1 ? 'amarelo' : 'papel' }),
          ),
          seta(506, 158, 506, 132, { b: 'coral' }),
          txt(506, 178, 'mediana', { t: 19, c: 'coral' }),
        ),
        depois: [
          'Os números vão de 10 em 10, com uma linha no meio: cada linha vale 5 horas. As barras marcam 10, 35 e 20. Em ordem, 10, **20**, 35: a mediana é 20 horas. Se a semana mais longa tivesse 100 horas, o meio continuaria 20.',
        ],
      },
      {
        t: 'A média da planilha e a medida do centro',
        antes: [
          'Três clientes esperaram 8, 14 e 50 minutos no telefone. No dia dos 50, o sistema caiu. Débora faz a média; André, a mediana. **Qual número descreve o cliente típico?**',
        ],
        fig: desenho(
          640,
          216,
          'Reta de 0 a 50 minutos com as três esperas, a mediana em 14 e a média em 24. Embaixo, a barra de 8, 14 e 50 repartida em três partes de 24',
          ...(
            [
              [14, 'mediana: 14', 'azul'],
              [24, 'média: 24', 'coral'],
            ] as [number, string, Cor][]
          ).map(
            ([n, s, c]) =>
              txt(44 + n * 11.2 + (n === 14 ? -20 : 14), 18, s, { t: 18, c }) +
              seta(44 + n * 11.2, 28, 44 + n * 11.2, 66, { b: c }),
          ),
          retaReal(44, 86, 560, 0, 50, { passo: 10 }).svg,
          ...ESPERAS.map((n) => circ(44 + n * 11.2, 86, 9, { c: 'amarelo', b: 'noite', e: 2 })),
          txt(618, 60, 'minutos', { t: 15, a: 'end', c: 'cinza' }),
          barra(
            44,
            138,
            32,
            ESPERAS.map((n, i) => [
              (n * 560) / 72,
              String(n),
              (['azulClaro', 'verdeClaro', 'amareloClaro'] as const)[i]!,
            ]),
            { t: 18 },
          ),
          barra(
            44,
            178,
            32,
            ESPERAS.map(() => [560 / 3, '24', 'coralClaro']),
            { t: 18 },
          ),
        ),
        depois: [
          'A **média** reparte o total por igual: 72 ÷ 3 = 24. Um valor muito alto puxa a média. A **mediana** é o valor do meio, 14, e descreve melhor o cliente típico. Para o tempo total da equipe, a média serve: 3 × 24 = 72.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: as vendas que dobraram',
      quem: 'debora',
      diz: 'A barra de março tem o dobro da altura. As vendas dobraram.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de Débora com a linha 3 marcada como errada e corrigida. Ao lado, o gráfico com o eixo começando em 400: janeiro em 500 e março em 600',
        solucao(
          4,
          2,
          404,
          [
            'O gráfico compara janeiro e março.',
            'A barra de março é duas vezes mais alta.',
            'Então as vendas de março são o dobro.',
            'O relatório diz que as vendas dobraram.',
          ],
          { t: 16, errada: 3, nova: 'No eixo: de 500 para 600, 100 a mais.' },
        ),
        barras(
          474,
          140,
          156,
          0.62,
          [
            ['janeiro', 500, 'azulClaro'],
            ['março', 600, 'amarelo'],
          ],
          { de: 400, ate: 600, linha: 100, rotulos: 100 },
        ),
      ),
      p: [
        'A linha 3 usou, sem dizer, que o eixo começa no zero. Aqui ele começa em 400: a barra de janeiro mostra só os 100 que passam disso; a de março, 200.',
        'A altura dobrou. As vendas foram de 500 para 600: cresceram 100, que é **um quinto** de 500. Comparar pela altura só serve quando o eixo começa no zero.',
      ],
    },
    lembre: 'Antes de comparar barras, olhe no eixo onde ele começa e quanto vale cada linha.',
    vez: [
      {
        p: 'Em cinco dias, o ônibus atrasou 4, 12, 3, 7 e 30 minutos. Qual é a mediana dos atrasos?',
        r: 'Em ordem: 3, 4, 7, 12, 30. O do meio é **7 minutos**.',
      },
      {
        p: 'Leia o gráfico: quantos atendimentos houve em cada dia? Qual é a mediana?',
        fig: desenho(
          600,
          122,
          'Gráfico com números de 20 em 20 e uma linha no meio: segunda em 50, terça em 30 e quarta em 70',
          barras(
            170,
            96,
            270,
            1.12,
            [
              ['segunda', 50, 'azulClaro'],
              ['terça', 30, 'azulClaro'],
              ['quarta', 70, 'azulClaro'],
            ],
            { ate: 80, linha: 10, rotulos: 20 },
          ),
        ),
        r: 'Cada linha vale 10: **50, 30 e 70** atendimentos. Em ordem, 30, 50, 70: a mediana é **50**.',
      },
      {
        p: 'Quatro pessoas ganham R$ 2 000 e uma ganha R$ 12 000. O anúncio diz: “salário típico de R$ 4 000”. De onde saiu esse número? Ele descreve a equipe?',
        linhas: 2,
        r: 'É a média: 4 × 2 000 + 12 000 = 20 000, e 20 000 ÷ 5 = 4 000. Ele **não descreve** a equipe: ninguém ganha isso, e o salário mais alto puxou a conta. A mediana, **R$ 2 000**, descreve melhor.',
      },
    ],
    jogo: ['basico', 'A barra de maio'],
  },
]
