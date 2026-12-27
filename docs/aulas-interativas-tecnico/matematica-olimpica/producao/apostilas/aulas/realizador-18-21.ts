import type { AulaDoAluno } from '../modelo'
import {
  type Cor,
  cartao,
  chave,
  circ,
  desenho,
  errado,
  etiqueta,
  linhas,
  ret,
  rosto,
  seta,
  traco,
  txt,
} from '../pecas'
import { alturaDaSolucao, solucao } from '../pecas-avancadas'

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

/** Lata de tinta pequena, com o canto de cima à esquerda em (x, y). */
const lata = (x: number, y: number, c: Cor) =>
  ret(x, y + 4, 24, 17, { c, b: 'noite', e: 1.8, r: 2 }) +
  ret(x - 2, y, 28, 5, { c: 'linha', b: 'noite', e: 1.5, r: 2 })
const cores: [string, Cor][] = [
  ['branco', 'papel'],
  ['amarelo', 'amarelo'],
  ['azul', 'azul'],
  ['verde', 'verde'],
  ['coral', 'coral'],
  ['cinza', 'cinza'],
]
const acabamentos = ['fosco', 'acetinado', 'semibrilho', 'brilho']
/** A tabela do mostruário: seis cores por quatro acabamentos, sem o amarelo em brilho. */
const mostruario = (x: number, y: number) =>
  acabamentos.map((a, c) => txt(x + 116 + c * 82, y + 16, a, { t: 15, c: 'cinza' })).join('') +
  cores
    .map(([nome, c], l) => {
      const yl = y + 24 + l * 30
      return (
        txt(x + 66, yl + 20, nome, { t: 16, a: 'end' }) +
        acabamentos
          .map((_, a) => {
            const fora = nome === 'amarelo' && a === 3
            const xc = x + 75 + a * 82
            return (
              ret(xc, yl, 82, 30, { c: fora ? 'coralClaro' : 'papel', b: 'cinza', e: 1.4 }) +
              (fora ? errado(xc + 41, yl + 15, 10) : lata(xc + 29, yl + 4, c))
            )
          })
          .join('')
      )
    })
    .join('')

/** Tabela de brocas: cinco materiais em colunas, três pares riscados e a fila nova embaixo. */
const semPar = [
  [3, 0],
  [4, 1],
  [0, 4],
]
const brocas = (x: number, y: number) =>
  Array.from({ length: 6 }, (_, l) =>
    Array.from({ length: 5 }, (_, c) => {
      const [xc, yc] = [x + c * 44, y + l * 26 + (l === 5 ? 8 : 0)]
      const fora = semPar.some(([a, b]) => a === c && b === l)
      return (
        ret(xc, yc, 44, 26, {
          c: fora ? 'coralClaro' : l === 5 ? 'verdeClaro' : 'papel',
          b: 'cinza',
          e: 1.4,
        }) + (fora ? errado(xc + 22, yc + 13, 9) : circ(xc + 22, yc + 13, 4.5, { c: 'azul' }))
      )
    }).join(''),
  ).join('')

/** Saco de cimento com o lote e a data. */
const saco = (x: number, y: number, lote: string, data: string, c: Cor = 'papel') =>
  ret(x, y, 66, 74, { c, b: 'noite', e: 2, r: 8 }) +
  traco(
    [
      [x + 6, y + 9],
      [x + 60, y + 9],
    ],
    { e: 1.6, b: 'cinza' },
  ) +
  txt(x + 33, y + 34, lote, { t: 16 }) +
  txt(x + 33, y + 60, data, { t: 17, c: data === '?' ? 'coral' : 'verde' })

/** Pasta de documentos pequena. */
const pasta = (x: number, y: number, c: Cor) =>
  ret(x, y - 4, 16, 8, { c, b: 'noite', e: 1.6, r: 2 }) +
  ret(x, y, 34, 24, { c, b: 'noite', e: 1.6, r: 3 })

/**
 * O preço que sobe `a` e depois desce `d` (em centésimos): três barras na mesma escala, com o pedaço
 * que entra em verde e o que sai em coral tracejado.
 */
const reais = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ','))
const subiuCaiu = (x: number, y: number, titulo: string, v: number, a: number, d: number) => {
  const e = 1.25
  const sobe = (v * a) / 100
  const novo = v + sobe
  const cai = (novo * d) / 100
  const fila = (yl: number, s: string, partes: string) =>
    txt(x, yl, s, { t: 16, a: 'start' }) + partes
  const base = (yl: number, w: number) =>
    ret(x, yl, w * e, 22, { c: 'azulClaro', b: 'noite', e: 2 })
  /** Onde ficava o preço do começo, para comparar. */
  const marca = (yl: number) =>
    traco(
      [
        [x + v * e, yl + 1],
        [x + v * e, yl + 26],
      ],
      { e: 2.4, b: 'azul' },
    )
  return (
    txt(x, y + 14, titulo, { t: 17, a: 'start', c: 'azul' }) +
    fila(y + 40, `começo: R$ ${reais(v)}`, base(y + 47, v) + marca(y + 47)) +
    fila(
      y + 94,
      `+ ${a}% de ${reais(v)} (${reais(sobe)}): R$ ${reais(novo)}`,
      base(y + 101, v) +
        ret(x + v * e, y + 101, sobe * e, 22, { c: 'verdeClaro', b: 'noite', e: 2 }) +
        marca(y + 101),
    ) +
    fila(
      y + 148,
      `− ${d}% de ${reais(novo)} (${reais(cai)}): R$ ${reais(novo - cai)}`,
      base(y + 155, novo - cai) +
        ret(x + (novo - cai) * e, y + 155, cai * e, 22, {
          c: 'coralClaro',
          b: 'coral',
          e: 2,
          tracejado: true,
        }) +
        marca(y + 155),
    )
  )
}

/** O papel do mapa, com linhas claras de centímetro em centímetro. */
const papelQuadriculado = (x: number, y: number, cols: number, lins: number, l: number) =>
  ret(x, y, cols * l, lins * l, { c: 'papel', b: 'cinza', e: 1.6 }) +
  Array.from({ length: cols - 1 }, (_, i) =>
    traco(
      [
        [x + (i + 1) * l, y],
        [x + (i + 1) * l, y + lins * l],
      ],
      { e: 1.3, b: 'linha' },
    ),
  ).join('') +
  Array.from({ length: lins - 1 }, (_, i) =>
    traco(
      [
        [x, y + (i + 1) * l],
        [x + cols * l, y + (i + 1) * l],
      ],
      { e: 1.3, b: 'linha' },
    ),
  ).join('')

/** Um segmento de 5 cm no papel, com as marcas de cada centímetro (28 pontos por centímetro). */
const cincoCm = (x: number, y: number) =>
  traco(
    [
      [x, y],
      [x + 140, y],
    ],
    { e: 5, b: 'coral' },
  ) +
  Array.from({ length: 6 }, (_, i) =>
    traco(
      [
        [x + i * 28, y - 8],
        [x + i * 28, y + 8],
      ],
      { e: 2 },
    ),
  ).join('') +
  txt(x + 70, y + 30, '5 cm no papel', { t: 16 })
/** Um mapa com a escala, o segmento de 5 cm e, embaixo, a distância real (0,5 ponto por metro). */
const mapa = (x: number, escala: string, metros: number, cadaCm: number) =>
  ret(x, 8, 280, 104, { c: 'papel', b: 'noite', e: 2, r: 10 }) +
  etiqueta(x + 140, 30, `1 : ${escala}`, { t: 18, w: 130 }) +
  cincoCm(x + 70, 68) +
  seta(x + 140, 118, x + 140, 142, { b: 'azul' }) +
  txt(x + 156, 136, `cada 1 cm vale ${cadaCm} m`, { t: 15, a: 'start', c: 'azul' }) +
  ret(x + 140 - metros / 4, 152, metros / 2, 28, { c: 'amareloClaro', b: 'noite', e: 2 }) +
  txt(x + 140, 172, `${metros} m`, { t: 18 })

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Listar, separar e contar pelo complementar',
    assunto: 'Contagem',
    ideia:
      'Para contar o que pode, às vezes é mais fácil contar **tudo** e tirar o que não pode. Isso se chama contar pelo **complementar**: o complementar é a parte que falta para completar o todo.',
    partes: [
      {
        t: 'Todos os pares, menos os proibidos',
        antes: [
          'André monta o mostruário de tintas da loja: 6 cores e 4 acabamentos. A fábrica não faz o amarelo em brilho. **Quantas latas diferentes vão para a prateleira?**',
        ],
        fig: desenho(
          640,
          208,
          'Tabela com seis cores nas linhas e quatro acabamentos nas colunas. Cada casa tem uma lata, menos a do amarelo em brilho, que está marcada como proibida',
          mostruario(0, 0),
          txt(528, 62, '6 linhas de 4 casas', { t: 18 }),
          txt(528, 92, '6 × 4 = 24', { t: 24, c: 'azul' }),
          txt(528, 142, 'menos 1 proibida', { t: 18 }),
          txt(528, 172, '24 − 1 = 23', { t: 24, c: 'azul' }),
        ),
        depois: [
          'Cada lata ocupa **uma casa só** da tabela. Por isso a multiplicação não esquece nem repete nenhuma. Em geral, se um lado tem a opções e o outro tem b, são a × b pares, menos os proibidos. A condição é tirar cada proibido uma vez só.',
        ],
      },
      {
        t: 'Listar e riscar ou multiplicar e tirar',
        antes: [
          'A tabela de brocas cruza 5 tamanhos com 5 materiais, e 3 combinações não servem. Débora escreve as 25 e risca 3. André faz 5 × 5 − 3. Os dois chegam a 22. **E se chegar mais um tamanho, que serve em todos os materiais?**',
        ],
        fig: desenho(
          640,
          200,
          'Tabela de cinco tamanhos por cinco materiais com três casas riscadas e uma linha nova embaixo. Ao lado, o que Débora e André fazem com a linha nova',
          chave(110, 330, 26, '5 materiais', { acima: true, t: 16 }),
          brocas(110, 32),
          txt(98, 102, '5 tamanhos', { t: 16, a: 'end' }),
          txt(98, 189, '1 a mais', { t: 16, a: 'end', c: 'verde' }),
          rosto('debora', 390, 66, 26),
          linhas(428, 60, ['escreve mais 5 linhas', 'e conta de novo: 27'], { t: 17, a: 'start' }),
          rosto('andre', 390, 146, 26),
          linhas(428, 140, ['refaz só a conta:', '6 × 5 − 3 = 27'], { t: 17, a: 'start' }),
        ),
        depois: [
          'A lista mostra **quais** são os pares e ajuda a achar os proibidos. A conta diz **quantos** são, em tabela de qualquer tamanho, desde que se saiba quais pares saem.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: o par tirado duas vezes',
      quem: 'debora',
      diz: 'Duas regras, três pares proibidos: é só tirar os três.',
      fig: passos(
        'As duas regras do catálogo e a solução de Débora em quatro linhas, com a terceira marcada como errada',
        [
          'São 6 camisas e 5 calças: 30 combinações.',
          'Método: todas as combinações, menos as proibidas.',
          '30 − 1 (primeira regra) − 2 (segunda regra) = 27.',
          'O catálogo de uniformes tem 27 combinações.',
        ],
        3,
        { dados: 'Camisa vermelha não vai com calça bege. A bege não vai com vermelha nem preta.' },
      ),
      p: [
        'A camisa vermelha com a calça bege é proibida pelas **duas** regras, e saiu duas vezes. Na tabela, as casas proibidas são só duas: vermelha com bege e preta com bege.',
        'A linha 3 certa é 30 − 2 = **28**. Quando houver mais de uma regra, marque as casas na tabela antes de subtrair.',
      ],
    },
    lembre:
      'Conte todos os pares e tire cada par proibido **uma vez só**, mesmo que duas regras o proíbam.',
    vez: [
      {
        p: 'Uma lanchonete oferece 7 recheios e 3 tipos de pão. Só um par não sai: atum no pão doce. Quantos sanduíches diferentes dá para pedir?',
        r: '7 × 3 = 21 pares. Menos o proibido: 21 − 1 = **20** sanduíches.',
      },
      {
        p: 'Numa oficina, 4 mecânicos podem atender em 6 dias, mas 5 pares de mecânico e dia não servem. Quantos pares servem? E se entrar mais um mecânico, livre nos 6 dias?',
        linhas: 2,
        r: 'Hoje são 4 × 6 − 5 = **19** pares. Com o quinto mecânico, a tabela ganha uma linha de 6: 5 × 6 − 5 = **25**.',
      },
      {
        p: 'Uma escala cruza 8 pessoas com 3 turnos. Regra 1: o estagiário não faz a noite. Regra 2: à noite não ficam o estagiário nem o caixa. Júlio achou 24 − 3 = 21 pares. Confira.',
        linhas: 3,
        r: 'Não está certo. O par estagiário e noite aparece nas duas regras e saiu duas vezes. As casas proibidas são duas: estagiário à noite e caixa à noite. São 24 − 2 = **22** pares.',
      },
    ],
    jogo: ['intermediario', 'Uma combinação em falta'],
  },
  {
    titulo: 'Pistas, certezas e contraexemplos',
    assunto: 'Lógica',
    ideia:
      'Uma regra com **todo** vale para cada caso do grupo, sem exceção. Casos que confirmam são pistas. Um só caso que desmente uma frase, o **contraexemplo**, já a derruba.',
    partes: [
      {
        t: 'A etiqueta do lote',
        antes: [
          'A etiqueta da fábrica diz: todo saco do lote 12 vence em março. Uma cliente pega um saco do lote 12 com a data apagada. **André sabe quando ele vence?**',
        ],
        fig: desenho(
          640,
          196,
          'Cinco sacos do lote 12 dentro de um quadro, um deles com a data apagada, e um saco do lote 15 fora do quadro',
          ret(6, 30, 392, 104, { c: 'azulClaro', b: 'azul', e: 2.5, r: 12 }),
          txt(202, 20, 'G: os sacos do lote 12', { t: 17, c: 'azul' }),
          ...[0, 1, 2, 3].map((i) => saco(18 + i * 75, 45, 'lote 12', 'março')),
          saco(318, 45, 'lote 12', '?', 'amareloClaro'),
          seta(351, 140, 351, 160, { b: 'verde' }),
          txt(398, 184, 'está no grupo: vence em março', { t: 17, c: 'verde', a: 'end' }),
          saco(504, 45, 'lote 15', '?'),
          linhas(537, 146, ['está fora do grupo:', 'a regra não diz nada'], { t: 17, c: 'cinza' }),
        ),
        depois: [
          'Sabe, e com certeza. São duas condições: a regra diz **todo**, e não “a maioria”; e o saco é mesmo do grupo. Em símbolos, escreve-se ∀x em G, P(x). O ∀ se lê “para todo”, x é um saco qualquer do grupo G, e P(x) é a propriedade: x vence em março.',
        ],
      },
      {
        t: 'A volta da regra',
        antes: [
          'No escritório, todo cliente do regime simplificado entrega os documentos até o dia 5. Uma pasta chegou no dia 3. **O cliente precisa ser do simplificado?**',
        ],
        fig: desenho(
          640,
          196,
          'Dez pastas que chegaram até o dia 5: nove dentro do grupo do simplificado e uma fora, do lucro presumido. Ao lado, André tem uma pista e Débora tem um contraexemplo',
          ret(6, 26, 386, 164, { c: 'papel', b: 'noite', e: 2.4, r: 14 }),
          txt(199, 18, 'chegaram até o dia 5', { t: 17 }),
          ret(20, 40, 214, 138, { c: 'azulClaro', b: 'azul', e: 2.4, r: 44 }),
          txt(127, 64, 'simplificado', { t: 17, c: 'azul' }),
          ...Array.from({ length: 9 }, (_, i) =>
            pasta(56 + (i % 3) * 54, 80 + Math.floor(i / 3) * 32, 'papel'),
          ),
          pasta(296, 80, 'coral'),
          linhas(313, 128, ['lucro presumido,', 'dia 3'], { t: 16, c: 'coral' }),
          rosto('andre', 436, 66, 26),
          linhas(472, 60, ['9 em 10: é comum,', 'mas é só uma pista'], { t: 17, a: 'start' }),
          rosto('debora', 436, 146, 26),
          linhas(472, 140, ['1 contraexemplo:', 'não precisa ser'], { t: 17, a: 'start' }),
        ),
        depois: [
          'A regra diz o que o simplificado faz, e não **quem mais** entrega cedo. O cliente do lucro presumido entregou no dia 3 e respeita a regra: ele é um contraexemplo para “quem entrega cedo é do simplificado”. “Todo A é B” não garante que todo B seja A.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: o domingo que paga mais',
      quem: 'andre',
      diz: 'Vou largar o turno de sábado: domingo no centro sempre paga mais.',
      fig: passos(
        'A solução de André em quatro linhas, com a terceira marcada como errada, e a linha certa embaixo',
        [
          'Nos três últimos domingos, anotei todas as corridas do centro.',
          'Todas pagaram mais de R$ 15.',
          'Então toda corrida de domingo no centro paga mais de R$ 15.',
          'Decisão: trocar o sábado pelo domingo.',
        ],
        3,
        { nova: 'Nos domingos que anotei, toda corrida do centro pagou mais de R$ 15.' },
      ),
      p: [
        'As linhas 1 e 2 contam o que aconteceu. A linha 3 fala de **toda** corrida, de qualquer domingo, e três domingos não garantem isso. Uma corrida de R$ 12 no próximo domingo já derruba a frase.',
        'A linha certa diz só o que foi observado. Com ela, André decidiu testar o domingo por mais um mês antes de trocar.',
      ],
    },
    lembre:
      'Antes de concluir, pergunte: isso vale para **todo** caso ou só para os casos que eu vi?',
    vez: [
      {
        p: 'Regra do prédio: todo morador com carro tem controle do portão. Helena mora no prédio e tem carro. O que a regra garante sobre Helena?',
        r: 'Helena está no grupo: mora no prédio e tem carro. A regra garante que ela **tem o controle do portão**.',
      },
      {
        p: 'No mesmo prédio, Júlio tem o controle do portão. É certo que ele tem carro? Se não for, descreva um contraexemplo.',
        linhas: 2,
        r: '**Não é certo.** Contraexemplo: um morador que tem só uma moto e também recebeu o controle. Ele respeita a regra, que só fala de quem tem carro.',
      },
      {
        p: 'Um site promete: “Todo pedido chega em até 3 dias”. Os 8 pedidos de Débora chegaram no prazo. Isso prova a promessa? E se o próximo levar 5 dias, o que muda?',
        linhas: 3,
        r: '**Não prova.** Os 8 pedidos são uma pista, e a promessa fala de todo pedido. Se o próximo levar 5 dias, ele é um contraexemplo: a promessa **é falsa**.',
      },
    ],
    jogo: ['basico', 'Cartão triangular na mão'],
  },
  {
    titulo: 'A porcentagem precisa de uma base',
    assunto: 'Porcentagem',
    ideia:
      '**Por cento** quer dizer a cada cem: 25% são 25 em cada 100, ou um quarto. Toda porcentagem é **de** algum valor. Esse valor é a **base**, e ela muda quando o preço muda.',
    partes: [
      {
        t: 'Subiu, caiu e não voltou',
        antes: [
          'A internet de Débora custava R$ 160, subiu 25% em janeiro, caiu 20% em março e voltou a R$ 160. **Então subir e descer a mesma porcentagem também volta ao começo?**',
        ],
        fig: desenho(
          640,
          184,
          'À esquerda, barras de 160, 200 e 160 reais. À direita, barras de 160, 192 e 153,60 reais: subir e descer 20% deixa abaixo do começo',
          subiuCaiu(20, 0, 'sobe 25%, desce 20%', 160, 25, 20),
          subiuCaiu(350, 0, 'sobe 20%, desce 20%', 160, 20, 20),
        ),
        depois: [
          'Não. O desconto é calculado sobre o preço **já aumentado**, uma base maior. Por isso 20% para baixo tiram mais do que 20% para cima puseram. Com o valor V e as taxas a e d escritas como fração de cem, o final é V × (1 + a) × (1 − d). Aqui, 1,2 × 0,8 = 0,96: abaixo do começo para qualquer V.',
        ],
      },
      {
        t: 'Etiqueta por etiqueta ou o fator',
        antes: [
          'O piso custava R$ 50 o metro quadrado. A fábrica reajustou 20%, e no sábado a loja dá 15% de desconto. **Qual é o preço no sábado? E como refazer 200 etiquetas?**',
        ],
        fig: desenho(
          640,
          168,
          'Débora vai de 50 para 60 e de 60 para 51 reais. André multiplica os fatores 1,2 e 0,85 e obtém 1,02, que leva 50 a 51',
          rosto('debora', 34, 44, 28),
          cartao(84, 18, 'R$ 50', { w: 92, h: 50, t: 22, c: 'azulClaro' }),
          seta(184, 43, 300, 43),
          txt(242, 32, '+ 20% de 50', { t: 16, c: 'azul' }),
          cartao(308, 18, 'R$ 60', { w: 92, h: 50, t: 22, c: 'verdeClaro' }),
          seta(408, 43, 524, 43),
          txt(466, 32, '− 15% de 60', { t: 16, c: 'azul' }),
          cartao(532, 18, 'R$ 51', { w: 92, h: 50, t: 22, c: 'amareloClaro' }),
          rosto('andre', 34, 130, 28),
          cartao(84, 104, '1,2', { w: 70, h: 50, t: 22, c: 'verdeClaro' }),
          txt(174, 137, '×', { t: 24 }),
          cartao(194, 104, '0,85', { w: 78, h: 50, t: 22, c: 'coralClaro' }),
          txt(292, 137, '=', { t: 24 }),
          cartao(312, 104, '1,02', { w: 78, h: 50, t: 22, c: 'amareloClaro' }),
          seta(400, 129, 440, 129),
          txt(536, 136, '50 × 1,02 = 51', { t: 21 }),
        ),
        depois: [
          'Débora faz passo a passo e enxerga cada valor. André troca cada taxa por um **fator**, o número que multiplica o preço: subir 20% é × 1,2, e tirar 15% é × 0,85. Juntos, dão × 1,02: todo preço sobe 2%. Isso vale se cada taxa incide sobre o preço do momento, uma depois da outra.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: a conta de luz que caiu',
      quem: 'debora',
      diz: 'Trocamos as lâmpadas e o chuveiro, e a conta de luz caiu um terço!',
      fig: passos(
        'A solução de Débora em quatro linhas, com a terceira marcada como errada, e a linha certa embaixo',
        [
          'Antes, a conta era de R$ 200. Agora, é de R$ 150.',
          'A queda foi de R$ 50.',
          'Em porcentagem: 50 ÷ 150, um terço.',
          'A conta caiu cerca de 33%.',
        ],
        3,
        { nova: 'Em porcentagem: 50 ÷ 200, um quarto. A conta caiu 25%.' },
      ),
      p: [
        'Quanto caiu se compara com o valor **de antes**, que é a base: 50 de 200. A linha 3 usou o valor novo como base, sem dizer.',
        'Os 33% respondem a outra pergunta: quanto a conta teria de subir, a partir de 150, para voltar a 200. Cada porcentagem está certa com a sua base.',
      ],
    },
    lembre: 'Pergunte: por cento **de quê**? Para medir a mudança, a base é o valor de antes.',
    vez: [
      {
        p: 'A mensalidade de um curso é de R$ 240 e vai subir 15%. Por qual fator você multiplica? Qual é o novo valor?',
        onde: 'Fator e valor:',
        r: 'O fator é 1 + 0,15 = **1,15**. A mensalidade vai a 240 × 1,15 = **R$ 276**.',
      },
      {
        p: 'Um plano de R$ 120 subiu 30% e, meses depois, teve 30% de desconto. Quanto custa agora? Ele ficou mais barato ou mais caro que no começo?',
        linhas: 2,
        r: 'Subiu para 120 × 1,3 = 156 e caiu para 156 × 0,7 = **R$ 109,20**. Ficou **mais barato**: 1,3 × 0,7 = 0,91, 9% abaixo do começo.',
      },
      {
        p: 'Um aluguel passou de R$ 800 para R$ 1 000. Débora diz que subiu 20%; Júlio diz que subiu 25%. Quem acertou? Que base a outra pessoa usou?',
        linhas: 3,
        r: 'O aumento foi de R$ 200. Sobre o valor de antes, 200 ÷ 800 = 0,25: **Júlio** acertou, subiu 25%. Débora dividiu por 1 000, o valor novo.',
      },
    ],
    jogo: ['basico', 'Quinze por cento de desconto'],
  },
  {
    titulo: 'Razões, proporcionalidade e situações que não são proporcionais',
    assunto: 'Proporção',
    ideia:
      '**Razão** é a comparação de duas medidas por divisão. Duas medidas são **proporcionais** quando crescem pelo mesmo fator. Comprimento no mapa e distância real são; lado e área, não.',
    partes: [
      {
        t: 'O mapa do caminho de bicicleta',
        antes: [
          'No mapa do bairro, a escala é 1\u00a0:\u00a08\u00a0000. Isso quer dizer que 1 cm no papel vale 8 000 cm na rua. O caminho de André até o cursinho mede 9 cm no mapa. **Quantos metros ele pedala?**',
        ],
        fig: desenho(
          640,
          186,
          'Mapa quadriculado em centímetros com um caminho de 9 cm da loja ao cursinho. Ao lado, 9 cm vezes 8 000 dá 72 000 cm, que são 720 metros',
          papelQuadriculado(20, 14, 9, 4, 32),
          traco(
            [
              [52, 110],
              [148, 110],
              [148, 46],
              [276, 46],
            ],
            { e: 6, b: 'coral' },
          ),
          circ(52, 110, 9, { c: 'azul', b: 'papel', e: 2 }),
          txt(52, 134, 'loja', { t: 16 }),
          circ(276, 46, 9, { c: 'verde', b: 'papel', e: 2 }),
          txt(268, 71, 'cursinho', { t: 16 }),
          txt(164, 172, 'cada quadrado tem 1 cm de lado', { t: 16, c: 'cinza' }),
          cartao(400, 6, '9 cm no mapa', { w: 200, h: 38, t: 19 }),
          seta(470, 48, 470, 70),
          txt(486, 66, '× 8 000', { t: 18, a: 'start', c: 'azul' }),
          cartao(400, 74, '72 000 cm na rua', { w: 200, h: 38, t: 19 }),
          seta(470, 116, 470, 138),
          txt(486, 134, '÷ 100, pois 1 m = 100 cm', { t: 16, a: 'start', c: 'azul' }),
          cartao(400, 142, '720 m', { w: 200, h: 38, t: 21, c: 'verdeClaro' }),
        ),
        depois: [
          'A distância real é a do mapa vezes o número da escala, com as duas **na mesma unidade**. A escala é uma razão e não tem unidade: centímetro vezes 8 000 dá centímetro. Só depois se passa a metro. São **720 m**.',
        ],
      },
      {
        t: 'Dois mapas, os mesmos 5 cm',
        antes: [
          'André e Débora medem um trecho de 5 cm em dois mapas da cidade. No primeiro, de escala 1\u00a0:\u00a010\u00a0000, ele vale 500 m. **Quanto valem 5 cm no segundo, de escala 1\u00a0:\u00a04\u00a0000?**',
        ],
        fig: desenho(
          640,
          184,
          'Dois mapas com o mesmo segmento de 5 cm. Na escala 1 para 10 000 ele vale 500 metros; na escala 1 para 4 000, 200 metros',
          mapa(20, '10 000', 500, 100),
          mapa(340, '4 000', 200, 40),
        ),
        depois: [
          'André converte: 5 × 4 000 = 20 000 cm, ou 200 m. Débora compara as escalas: 4 000 é {{2|5}} de 10 000, e {{2|5}} de 500 m são 200 m. O jeito dela poupa conta, mas só vale quando o **comprimento no papel é o mesmo**. O de André usa o comprimento e a escala: serve para qualquer trecho.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: a tinta da parede maior',
      quem: 'andre',
      diz: 'Dobrou os lados, dobra a tinta: vou separar dois galões.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 16) + 8,
        'A solução de André em quatro linhas, com a terceira marcada como errada. Ao lado, a parede nova dividida em quatro paredes iguais à antiga',
        solucao(
          6,
          4,
          410,
          [
            'Parede de 2 m por 2,5 m: 1 galão.',
            'A parede nova tem 4 m por 5 m.',
            'Os lados dobraram: a tinta dobra.',
            'Separar 2 galões.',
          ],
          { t: 16, errada: 3 },
        ),
        ...[0, 1, 2, 3].map((i) =>
          ret(462 + (i % 2) * 65, 4 + Math.floor(i / 2) * 52, 65, 52, {
            c: i === 2 ? 'amarelo' : 'amareloClaro',
            b: 'noite',
            e: 2,
          }),
        ),
        txt(527, 128, '5 m', { t: 16 }),
        txt(601, 62, '4 m', { t: 16, a: 'start' }),
        txt(494, 88, 'antiga', { t: 15 }),
      ),
      p: [
        'A tinta cobre **área**. A parede antiga tem 2 × 2,5 = 5 m^{2}; a nova, 4 × 5 = 20 m^{2}. Dobrar os dois lados deixa a área 2 × 2 = 4 vezes maior: são **4 galões**, com a mesma tinta e o mesmo número de demãos.',
        'Em geral, se cada lado cresce k vezes, a área cresce k × k, ou k^{2}, vezes.',
      ],
    },
    lembre:
      'Antes da regra de três, teste: se uma medida **dobra**, a outra dobra também? Só então use a conta.',
    vez: [
      {
        p: 'Na planta de um apartamento, na escala 1 : 50, uma parede mede 8 cm. Quantos metros ela tem de verdade?',
        r: '8 × 50 = 400 cm. Dividindo por 100: **4 m**.',
      },
      {
        p: 'Débora usa 3 kg de arroz para montar 12 marmitas iguais. De quantos quilos ela precisa para 20? O que não pode mudar para essa conta valer?',
        linhas: 2,
        r: 'Cada marmita leva 3 ÷ 12 = 0,25 kg. Para 20: 20 × 0,25 = **5 kg**. A quantidade de arroz **por marmita** tem de ser a mesma.',
      },
      {
        p: 'Uma lona quadrada de 1,5 m de lado custa R$ 30, e o preço acompanha a área. Júlio calculou R$ 60 para uma lona quadrada de 3 m de lado. Confira e corrija.',
        linhas: 3,
        r: 'O lado dobrou, mas o preço segue a área. As áreas são 1,5 × 1,5 = 2,25 m^{2} e 3 × 3 = 9 m^{2}: 4 vezes maior. O certo é 4 × 30 = **R$ 120**.',
      },
    ],
    jogo: ['basico', 'Sete centímetros no mapa'],
  },
]
