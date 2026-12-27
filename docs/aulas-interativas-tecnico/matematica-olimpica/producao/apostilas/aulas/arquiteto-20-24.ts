import type { AulaDoAluno } from '../modelo'
import {
  balanca,
  type Cor,
  certo,
  circ,
  desenho,
  errado,
  estrela,
  etiqueta,
  linhas,
  malha,
  poli,
  ret,
  rosto,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { fracao, quadro, solucao } from '../pecas-avancadas'

const D = 'dede-arquiteto' as const
const B = 'debinha-arquiteto' as const

/**
 * A revisão com critério: o problema numa faixa e, embaixo, a solução em linhas com a errada marcada.
 * `nova` é a linha refeita. Com `ao`, a solução fica com a largura `w` e o desenho vai ao lado dela.
 */
export function revisao(
  problema: string[],
  ls: string[],
  o: { errada: number; nova?: string; t?: number; w?: number; ao?: (y: number) => string },
) {
  const t = o.t ?? (problema.length > 1 ? 15 : 16)
  const topo = problema.length * t * 1.25 + 12
  const altura = topo + 7 + (ls.length + (o.nova ? 1 : 0)) * (t * 1.75 + 5)
  return desenho(
    640,
    altura,
    `O problema: ${problema.join(' ')} A solução em ${ls.length} linhas, com a linha ${o.errada} marcada como errada${o.nova ? ' e refeita embaixo' : ''}`,
    ret(10, 0, 620, topo, { c: 'azulClaro', r: 7 }),
    linhas(24, 6 + t * 0.98, problema, { t, a: 'start', p: 700 }),
    solucao(10, topo + 7, o.w ?? 620, ls, { t, errada: o.errada, nova: o.nova }),
    o.ao?.(topo + 7) ?? '',
  )
}

/** Os papéis do saco: `nono` do 9º ano e os outros do 8º. Os que saíram ficam só no contorno. */
const papeis = (x: number, y: number, nono: number, sairam: number) =>
  Array.from({ length: 12 }, (_, i) => {
    const [px, py] = [x + (i % 6) * 44, y + Math.floor(i / 6) * 46]
    const fora = i < sairam
    const c: Cor = i < nono + sairam ? 'coralClaro' : 'azulClaro'
    return (
      ret(px, py, 38, 38, {
        c: fora ? 'fundo' : c,
        b: fora ? 'cinza' : 'noite',
        e: 2,
        r: 5,
        tracejado: fora,
      }) + (fora ? '' : txt(px + 19, py + 26, i < nono + sairam ? '9º' : '8º', { t: 18 }))
    )
  }).join('')

const grupo6 = ['R', 'R', 'R', 'R', 'T', 'T']
/** Todos os pares em ordem: a primeira pessoa na linha e a segunda na coluna. */
const paresEmOrdem = (x: number, y: number, l: number) =>
  grupo6
    .map(
      (g, i) =>
        txt(x + (i + 0.5) * l, y - 6, g, { t: 16 }) +
        txt(x - 11, y + (i + 0.5) * l + 6, g, { t: 16 }),
    )
    .join('') +
  malha(x, y, 6, 6, l, (c, r) => (c === r ? 'cinza' : c < 4 && r < 4 ? 'azulClaro' : 'papel'))

/** Pares de moedas em cápsulas e, se houver, a que ficou sozinha. */
const moedasEmPares = (x: number, y: number, n: number, p = 32) =>
  Array.from(
    { length: Math.floor(n / 2) },
    (_, i) =>
      ret(x + i * p, y, p - 6, 50, { c: 'azulClaro', b: 'azul', e: 2, r: 13 }) +
      [14, 36]
        .map((d) => circ(x + i * p + (p - 6) / 2, y + d, 9, { c: 'amarelo', b: 'noite', e: 1.8 }))
        .join(''),
  ).join('') +
  (n % 2
    ? circ(x + Math.floor(n / 2) * p + 16, y + 25, 9, { c: 'amarelo', b: 'noite', e: 1.8 }) +
      circ(x + Math.floor(n / 2) * p + 16, y + 25, 15, { b: 'coral', e: 3 })
    : '')

const historico = [9, 11, 13, 11, 9, 7, 9]

/** Quadrado de lado `n` montado em bordas, uma cor de cada vez, a partir do canto de baixo. */
const emBordas = (x: number, y: number, n: number, l: number, cor: (borda: number) => Cor) =>
  Array.from({ length: n * n }, (_, i) => {
    const [c, r] = [i % n, Math.floor(i / n)]
    return ret(x + c * l, y + (n - 1 - r) * l, l, l, {
      c: cor(Math.max(c, r) + 1),
      b: 'papel',
      e: 1,
    })
  }).join('') + ret(x, y, n * l, n * l, { b: 'noite', e: 2 })
const alternada = (borda: number): Cor => (borda % 2 ? 'azul' : '#8fb2f5')

/** Os símbolos do cadeado, desenhados: triângulo, círculo, quadrado e estrela. */
const simbolo: Record<string, (x: number, y: number) => string> = {
  t: (x, y) =>
    poli(
      [
        [x, y - 15],
        [x + 17, y + 13],
        [x - 17, y + 13],
      ],
      { c: 'amareloClaro', b: 'noite', e: 2 },
    ),
  c: (x, y) => circ(x, y, 15, { c: 'azulClaro', b: 'noite', e: 2 }),
  q: (x, y) => ret(x - 14, y - 14, 28, 28, { c: 'verdeClaro', b: 'noite', e: 2 }),
  e: (x, y) => estrela(x, y, 17),
}
/** Uma conta com símbolos: `t+c=41`. Letra vira desenho, e o resto é escrito. */
const pista = (x: number, y: number, conta: string[], passo = 34, t = 21) => {
  let p = x
  return conta
    .map((s) => {
      const w = s in simbolo ? passo : s.length > 1 ? s.length * t * 0.58 : passo * 0.7
      const m = p + w / 2
      p += w + 4
      return s in simbolo ? simbolo[s]!(m, y) : txt(m, y + t * 0.36, s, { t })
    })
    .join('')
}

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Contar chances sem supor igualdade indevida',
    assunto: 'Probabilidade',
    ideia:
      'A chance é **casos favoráveis ÷ casos possíveis**, se todos os casos têm a mesma chance. Quando a peça sorteada não volta, reconte a urna antes da próxima.',
    partes: [
      {
        t: 'Dois anos, metade de chance?',
        antes: [
          'O grêmio sorteia duas camisetas entre 12 inscritos: 4 do 9º ano e 8 do 8º. Quem ganha a primeira não concorre à segunda. **São dois anos: a chance do 9º é metade?**',
        ],
        fig: desenho(
          640,
          176,
          'À esquerda, os 12 papéis da primeira camiseta, 4 do nono ano. À direita, os 11 papéis da segunda, 3 do nono ano, com o lugar vazio do papel que saiu',
          txt(147, 16, 'primeira camiseta: 12 papéis', { t: 17, c: 'cinza' }),
          papeis(18, 28, 4, 0),
          txt(122, 156, 'chance do 9º:', { t: 17 }),
          fracao(196, 148, 4, 12, { t: 19 }),
          txt(224, 155, '=', { t: 19 }),
          fracao(250, 148, 1, 3, { t: 19 }),
          seta(292, 72, 344, 72, { b: 'noite' }),
          linhas(318, 100, ['saiu', 'um 9º'], { t: 15, c: 'cinza' }),
          txt(491, 16, 'segunda camiseta: 11 papéis', { t: 17, c: 'cinza' }),
          papeis(362, 28, 3, 1),
          txt(476, 156, 'chance do 9º:', { t: 17 }),
          fracao(550, 148, 3, 11, { t: 19 }),
        ),
        depois: [
          'Não: cada **papel** tem a mesma chance; cada ano, não. São 4 em 12. Se a primeira saiu para o 9º, o papel não volta: 3 em 11. Numa roleta de fatias desiguais, contar fatias também engana.',
        ],
      },
      {
        t: 'A tabela de pares ou a árvore',
        antes: [
          'Duas pessoas de um grupo de 6 vão apresentar o trabalho: 4 são da robótica (R) e 2 do teatro (T). **Qual é a chance de as duas serem da robótica?**',
        ],
        fig: desenho(
          640,
          190,
          'À esquerda, a tabela dos 30 pares em ordem, com 12 pares da robótica pintados. À direita, a árvore com quatro sextos e três quintos no caminho das duas da robótica',
          txt(112, 14, '2ª pessoa', { t: 15, c: 'cinza' }),
          paresEmOrdem(46, 38, 22),
          linhas(190, 84, ['30 pares,', '12 de R', 'com R'], { t: 17, a: 'start' }),
          txt(112, 188, 'a 1ª pessoa está na linha', { t: 15, c: 'cinza' }),
          traco(
            [
              [280, 8],
              [280, 182],
            ],
            { e: 2, b: 'linha' },
          ),
          ...(
            [
              [310, 95, 412, 48, true],
              [310, 95, 412, 142, false],
              [452, 48, 556, 26, true],
              [452, 48, 556, 72, false],
              [452, 142, 556, 118, false],
              [452, 142, 556, 164, false],
            ] as [number, number, number, number, boolean][]
          ).map(([a, b, c, d, forte]) =>
            traco(
              [
                [a, b],
                [c, d],
              ],
              { e: forte ? 4 : 2, b: forte ? 'azul' : 'cinza' },
            ),
          ),
          circ(310, 95, 6, { c: 'noite' }),
          ...(
            [
              ['R', 432, 48, 'azulClaro'],
              ['T', 432, 142, 'linha'],
              ['R', 578, 26, 'azulClaro'],
              ['T', 578, 72, 'linha'],
              ['R', 578, 118, 'linha'],
              ['T', 578, 164, 'linha'],
            ] as [string, number, number, Cor][]
          ).map(([s, x, y, fundo]) => etiqueta(x, y, s, { t: 18, w: 40, fundo })),
          fracao(348, 44, 4, 6, { t: 16, c: 'azul' }),
          fracao(348, 140, 2, 6, { t: 16, c: 'cinza' }),
          fracao(506, 14, 3, 5, { t: 16, c: 'azul' }),
          fracao(531, 86, 2, 5, { t: 16, c: 'cinza' }),
          fracao(484, 112, 4, 5, { t: 16, c: 'cinza' }),
          fracao(512, 176, 1, 5, { t: 16, c: 'cinza' }),
        ),
        depois: [
          '**Debinha** contou pares em ordem: 6 × 5 = 30, e 4 × 3 = 12 são R com R. **Dedé** multiplicou o caminho: {{4|6}} × {{3|5}} = {{12|30}} = {{2|5}}. É a mesma conta: cada primeira pessoa abre 5 casos. A tabela cresce rápido; a árvore reconta o grupo a cada passo.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: a urna que sobrou',
      quem: B,
      diz: 'Tenho 3 dos 12 bilhetes. A chance é a mesma nos dois prêmios.',
      fig: revisao(
        [
          'Numa rifa de 12 bilhetes, 3 são de Debinha. Saem dois prêmios, e o bilhete sorteado',
          'não volta. Qual é a chance de ela ganhar os dois?',
        ],
        [
          'Tenho 3 dos 12 bilhetes. Primeiro prêmio: 3 em 12.',
          'A urna continua igual. Segundo prêmio: 3 em 12.',
          'Os dois: 3/12 × 3/12 = 9/144.',
        ],
        { errada: 2, nova: 'Sobram 11 bilhetes, 2 dela. Segundo prêmio: 2 em 11.' },
      ),
      p: [
        'Multiplicar está certo; o problema é o que entra na conta. O primeiro bilhete sorteado é dela e **não volta**. A chance dos dois é {{3|12}} × {{2|11}} = {{6|132}} = {{1|22}}, menor que {{9|144}} = {{1|16}}.',
      ],
    },
    lembre: 'Depois de cada retirada sem devolver, **reconte a urna**: o total e os que servem.',
    vez: [
      {
        p: 'Um saco tem 5 fichas vermelhas e 10 verdes. Qual é a chance de sair vermelha? Se ela sair e não voltar, qual é a chance de sair outra vermelha?',
        onde: 'As duas chances:',
        r: 'Primeira: {{5|15}} = **{{1|3}}**. Sobram 14 fichas, 4 vermelhas: {{4|14}} = **{{2|7}}**.',
      },
      {
        p: 'Uma caixa tem 7 pilhas novas e 3 gastas. Dedé pega duas, sem olhar e sem devolver. Qual é a chance de as duas serem novas?',
        linhas: 2,
        r: '{{7|10}} × {{6|9}} = {{42|90}} = **{{7|15}}**. Depois da primeira, sobram 9 pilhas, 6 novas.',
      },
      {
        p: 'Um dado equilibrado tem as faces 1, 2, 3, 3, 3 e 3. Debinha diz: “São três números, então a chance de sair 3 é {{1|3}}.” Ela está certa? Justifique.',
        linhas: 3,
        onde: 'Justificativa:',
        r: '**Não.** Quem tem a mesma chance são as 6 faces, e não os 3 números. Quatro faces têm o 3: {{4|6}} = **{{2|3}}**.',
      },
    ],
    jogo: ['intermediario', 'A ficha não volta'],
  },
  {
    titulo: 'Dedução em cadeia e análise de procedimentos',
    assunto: 'Lógica',
    ideia:
      'Uma regra com **todo** garante a ida: quem está no grupo tem o que ela diz. Ela não garante a volta. Quando o fim de uma regra é o começo de outra, as duas formam uma cadeia.',
    partes: [
      {
        t: 'O regulamento do interclasse',
        antes: [
          'Regra 1: todo atleta do vôlei treina na terça. Regra 2: todo mundo que treina na terça sai às 18 h. Debinha é do vôlei. **A que horas ela sai na terça?**',
        ],
        fig: desenho(
          640,
          166,
          'Em cima, a cadeia completa: é do vôlei, treina na terça, sai às 18 h. Embaixo, com a palavra quase, a primeira ligação se quebra e o resto fica em dúvida',
          rosto(B, 36, 50, 30),
          ...(
            [
              [86, 130, 'é do vôlei'],
              [296, 142, 'treina na terça'],
              [518, 112, 'sai às 18 h'],
            ] as [number, number, string][]
          ).map(
            ([x, w, s]) =>
              quadro(x, 30, w, [s], { fundo: 'verdeClaro', h: 40 }) +
              quadro(x, 118, w, [x === 86 ? s : `${s}?`], {
                fundo: x === 86 ? 'verdeClaro' : 'papel',
                b: x === 86 ? 'noite' : 'cinza',
                c: x === 86 ? 'noite' : 'cinza',
                h: 40,
              }),
          ),
          seta(220, 50, 290, 50),
          txt(256, 36, 'todo', { t: 17, c: 'azul' }),
          seta(442, 50, 512, 50),
          txt(478, 36, 'todo', { t: 17, c: 'azul' }),
          traco(
            [
              [222, 138],
              [240, 138],
            ],
            { e: 3, b: 'coral' },
          ),
          traco(
            [
              [272, 138],
              [290, 138],
            ],
            { e: 3, b: 'coral' },
          ),
          errado(256, 138, 12),
          txt(256, 108, 'quase todo', { t: 16, c: 'coral' }),
          seta(442, 138, 512, 138, { b: 'cinza' }),
        ),
        depois: [
          'Às 18 h, sem precisar perguntar. Cada regra é um **se… então**, e o fim da primeira é o começo da segunda: a conclusão atravessa as duas. Com “quase todo” no lugar de “todo”, Debinha poderia ser a exceção, e nada estaria garantido.',
        ],
      },
      {
        t: 'Três casos ou um contraexemplo',
        antes: [
          'Dedé viu um colega novo na lista da terça e concluiu que ele é do vôlei. Testou três nomes da lista, e os três eram do vôlei. **Três casos provam a volta da regra?**',
        ],
        fig: desenho(
          640,
          178,
          'O grupo do vôlei inteiro dentro do grupo que treina na terça. Fora do vôlei, mas ainda na terça, está o clube de xadrez. A ida vale, e a volta falha',
          ret(10, 6, 330, 166, { c: 'azulClaro', b: 'azul', e: 3, r: 40 }),
          txt(175, 30, 'treina na terça', { t: 18, c: 'azul' }),
          ret(28, 44, 146, 112, { c: 'verdeClaro', b: 'verde', e: 3, r: 34 }),
          txt(101, 68, 'vôlei', { t: 18, c: 'verde' }),
          ...[62, 101, 140].map((x) => circ(x, 96, 11, { c: 'papel', b: 'noite', e: 2 })),
          txt(101, 134, 'os 3 testados', { t: 15 }),
          ...[218, 256, 294].map((x) => circ(x, 84, 11, { c: 'coral', b: 'noite', e: 2 })),
          txt(256, 116, 'clube de xadrez', { t: 16, c: 'coral' }),
          txt(256, 146, 'o colega novo?', { t: 15, c: 'cinza' }),
          quadro(366, 14, 264, ['A ida: do vôlei para a terça', 'A regra garante.'], {
            t: 17,
            fundo: 'verdeClaro',
          }),
          certo(628, 16),
          quadro(366, 96, 264, ['A volta: da terça para o vôlei', 'O xadrez derruba.'], {
            t: 17,
            fundo: 'coralClaro',
          }),
          errado(628, 98),
        ),
        depois: [
          'Não. **Debinha** achou um caso que respeita a regra e quebra a volta: o clube de xadrez também treina na terça. É um **contraexemplo**, e um só basta. Três casos confirmam, mas não provam: o próximo pode ser do xadrez.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: a palavra que manda',
      quem: D,
      diz: 'A regra pode falhar em algum motor. Do motor 3, não dá para saber.',
      fig: revisao(
        [
          'Todo motor aprovado no teste recebe etiqueta verde. Toda peça com etiqueta verde',
          'vai para a competição. O motor 3 foi aprovado. Ele vai para a competição?',
        ],
        [
          'Todo motor aprovado recebe etiqueta verde.',
          'O motor 3 foi aprovado.',
          'Mas a regra pode falhar em alguns motores.',
          'Não dá para saber se ele vai para a competição.',
        ],
        { errada: 3 },
      ),
      p: [
        'A regra diz **todo**, e a linha 3 a troca por outra, mais fraca. Motor aprovado tem etiqueta, e peça com etiqueta **vai para a competição**. Negar um “todo” é dizer que **pelo menos um** falha, e não que todos falham.',
      ],
    },
    lembre: '“Todo A é B” garante a ida, de A para B. **Um** contraexemplo derruba um “todo”.',
    vez: [
      {
        p: 'Toda figurinha dourada é rara. Toda figurinha rara vale 10 pontos. Júlio tirou uma dourada. Quantos pontos ela vale? Que regra garante cada passo?',
        linhas: 2,
        r: '**10 pontos.** É dourada, então é rara (primeira regra). É rara, então vale 10 pontos (segunda regra).',
      },
      {
        p: 'Todo sócio da biblioteca tem cartão azul. Debinha é sócia. Dedé tem cartão azul. O que dá para concluir sobre cada um?',
        linhas: 2,
        r: '**Debinha tem cartão azul.** Sobre Dedé, **nada**: a regra não garante a volta. Pode haver cartão azul de quem não é sócio.',
      },
      {
        p: '“Todo múltiplo de 3 é ímpar.” Dedé testou 3, 9, 15 e 21 e acreditou. Ache um contraexemplo e escreva a frase que nega a afirmação.',
        linhas: 2,
        onde: 'Contraexemplo e negação:',
        r: 'Contraexemplo: **6**, que é múltiplo de 3 e é par (12 e 18 também servem). Negação: **pelo menos um múltiplo de 3 não é ímpar**. “Nenhum é ímpar” seria falso, por causa do 3.',
      },
    ],
    jogo: ['intermediario', 'Listrado, logo triângulo?'],
  },
  {
    titulo: 'O que uma transformação não consegue mudar',
    assunto: 'Invariantes',
    ideia:
      '**Invariante** é aquilo que nenhuma jogada permitida muda. Se ele vale uma coisa no começo e outra no alvo, nenhuma sequência de jogadas chega lá.',
    partes: [
      {
        t: 'Moedas de duas em duas',
        antes: [
          'No jogo de Dedé, o personagem começa com 9 moedas, e cada fase dá 2 ou tira 2. Debinha quer chegar a 20 para comprar um item. **É só jogar bastante?**',
        ],
        fig: desenho(
          640,
          176,
          'O histórico 9, 11, 13, 11, 9, 7, 9. Embaixo, 9 moedas formam quatro pares e sobra uma, e 20 moedas formam dez pares sem sobra',
          ...historico.map((n, i) => {
            const x = 60 + i * 86
            const antes = historico[i - 1]
            return (
              circ(x, 40, 19, { c: 'amareloClaro', b: 'noite', e: 2 }) +
              txt(x, 47, n, { t: 19 }) +
              (antes === undefined
                ? ''
                : seta(x - 62, 40, x - 25, 40, { b: 'cinza', e: 2.4 }) +
                  txt(x - 43, 26, n > antes ? '+ 2' : '− 2', { t: 16, c: 'cinza' }))
            )
          }),
          moedasEmPares(30, 84, 9),
          txt(110, 164, '9 = 2 × 4 + 1', { t: 19 }),
          moedasEmPares(288, 84, 20),
          txt(445, 164, '20 = 2 × 10', { t: 19 }),
        ),
        depois: [
          'Não. Um ímpar é **2q + 1**: q pares de moedas e 1 sozinha. A jogada mexe em um par inteiro, e a sozinha continua lá em **qualquer** jogada, não só nas testadas. O 20 não tem sobra. Com uma fase de 3 moedas, o argumento cairia.',
        ],
      },
      {
        t: 'Tentar ou achar o que não muda',
        antes: [
          'Há 7 ingressos na caixa do 8º ano e 12 na do 9º. Só dá para passar ingressos de uma caixa para a outra. **Dá para deixar 10 em cada uma?**',
        ],
        fig: desenho(
          640,
          170,
          'À esquerda, a tabela das tentativas de Debinha, sempre com soma 19. À direita, com letras: a mais 1 e b menos 1 continuam somando a mais b',
          tabela(
            14,
            8,
            [78, 78, 78],
            [
              ['8º ano', '9º ano', 'soma'],
              ...[0, 1, 2, 3].map((k) => [7 + k, 12 - k, 7 + k + 12 - k]),
            ],
            { h: 31, t: 17, marca: (l, c) => (l && c === 2 ? 'verdeClaro' : null) },
          ),
          traco(
            [
              [280, 8],
              [280, 164],
            ],
            { e: 2, b: 'linha' },
          ),
          ...(
            [
              [14, 'a', 'b', 'soma: a + b'],
              [82, 'a + 1', 'b − 1', 'soma: a + b'],
            ] as [number, string, string, string][]
          ).map(
            ([y, a, b, s]) =>
              ret(306, y, 84, 42, { c: 'azulClaro', b: 'noite', e: 2, r: 6 }) +
              txt(348, y + 28, a, { t: 20 }) +
              ret(410, y, 84, 42, { c: 'amareloClaro', b: 'noite', e: 2, r: 6 }) +
              txt(452, y + 28, b, { t: 20 }) +
              txt(510, y + 28, s, { t: 18, a: 'start', c: 'verde' }),
          ),
          seta(400, 58, 400, 79, { b: 'noite' }),
          txt(416, 74, 'passa 1 ingresso', { t: 15, a: 'start', c: 'cinza' }),
          txt(460, 158, 'o alvo: 10 + 10 = 20, e não 19', { t: 18, c: 'coral' }),
        ),
        depois: [
          '**Debinha** tentou e passou do ponto: isso faz desconfiar, mas não prova. **Dedé** usou letras: o que entra em uma caixa sai da outra, e a soma é sempre a + b. Ela começa em 19, e 10 + 10 = 20. **Não dá**, seja qual for a sequência.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: só jogadas permitidas',
      quem: B,
      diz: 'Três vezes 2 dá 6. Ando mais uma casa e chego ao 7.',
      fig: revisao(
        [
          'O peão começa na casa 0. Em cada vez, anda 2 casas para a frente ou 2 para trás.',
          'Ele consegue chegar à casa 7?',
        ],
        [
          'Começa no 0 e anda 2 para a frente ou para trás.',
          'Do 0 ao 7 faltam 7 casas.',
          '3 × 2 = 6. No fim, anda mais uma.',
          'Chega ao 7.',
        ],
        {
          errada: 3,
          w: 418,
          ao: (y) =>
            Array.from({ length: 8 }, (_, i) => {
              const x = 440 + i * 24
              return (
                ret(x, y + 58, 24, 30, {
                  c: i % 2 ? (i === 7 ? 'coralClaro' : 'papel') : 'verdeClaro',
                  b: 'noite',
                  e: 1.8,
                }) +
                txt(x + 12, y + 79, i, { t: 17 }) +
                (i % 2 || i > 4
                  ? ''
                  : seta(x + 12, y + 54, x + 60, y + 54, { b: 'verde', e: 2.4, curva: 14 }))
              )
            }).join('') + txt(536, y + 110, 'só casas pares', { t: 16, c: 'verde' }),
        },
      ),
      p: [
        'A conta está certa, mas andar **uma** casa não é jogada do jogo. De 2 em 2, o peão sai do 0 e só pisa em casas pares. O resto da divisão por 2 nunca muda, e o do 7 é 1: **não dá**, por mais vezes que se jogue.',
      ],
    },
    lembre: 'Invariante diferente: não dá. Invariante igual: ainda falta **mostrar as jogadas**.',
    vez: [
      {
        p: 'Um contador mostra 14. Cada toque soma 2 ou tira 2. Ele consegue mostrar 31? E 4? Diga por quê.',
        linhas: 2,
        r: '31, **não**: 14 é par, e somar ou tirar 2 não muda isso. 4, **sim**: cinco toques de tirar 2 levam 14 a 4.',
      },
      {
        p: 'Um cofre tem 4 fichas, e cada jogada põe 3 ou tira 3. Na divisão por 3, que resto nunca muda? Dá para chegar a 100? E a 50?',
        linhas: 2,
        r: 'O resto é sempre **1**. 100 = 3 × 33 + 1: **dá**, pondo 3 fichas 32 vezes. 50 = 3 × 16 + 2: **não dá**, porque o resto é 2.',
      },
      {
        p: 'Na lousa estão 2, 3, 5, 8 e 13. Em cada passo, Debinha apaga dois números e escreve a soma deles. Que número sobra no fim? Depende da ordem? Justifique.',
        linhas: 2,
        onde: 'Justificativa:',
        r: 'Sobra **31**, em qualquer ordem. Trocar a e b por a + b não muda a soma de tudo o que está na lousa. Ela começa em 2 + 3 + 5 + 8 + 13 = 31, e o último número é essa soma.',
      },
    ],
    jogo: ['basico', 'Saem dois, muda o quê?'],
  },
  {
    titulo: 'Reais, raízes e potências sem regras inventadas',
    assunto: 'Raiz quadrada',
    ideia:
      'A **raiz quadrada** de A é o número não negativo que, vezes ele mesmo, dá A. Num quadrado de área A, ela é a medida do lado.',
    partes: [
      {
        t: 'O lado do mapa quadrado',
        antes: [
          'Dedé faz no Estúdio um mapa quadrado com 225 blocos. O editor pede só o lado, e ele aposta na metade da área: 112,5. **O lado é a metade da área?**',
        ],
        fig: desenho(
          640,
          196,
          'Quadrados que crescem uma borda de cada vez, com 1, 4, 9 e 16 blocos, até o quadrado de 225 blocos, com 15 de lado',
          ...[1, 2, 3, 4].map((n, i) => {
            const x = [16, 44, 84, 134][i]!
            return (
              emBordas(x, 168 - n * 11, n, 11, alternada) +
              txt(x + (n * 11) / 2, 188, n * n, { t: 17 })
            )
          }),
          txt(204, 166, '…', { t: 24 }),
          emBordas(230, 3, 15, 11, alternada),
          txt(312, 188, '225 blocos, lado 15', { t: 17 }),
          linhas(524, 40, ['lado × lado = área', 'x^{2} = 225'], { t: 20 }),
          txt(524, 106, 'x = √{225} = 15', { t: 23, c: 'azul' }),
          linhas(524, 144, ['(−15) × (−15) = 225 também,', 'mas a raiz é o 15.'], {
            t: 15,
            c: 'cinza',
          }),
        ),
        depois: [
          'Não: 112,5 × 112,5 passa de 10 000. O lado é o número que, vezes ele mesmo, dá a área: **√{225} = 15**. Como (−15) × (−15) também dá 225, combinou-se que a raiz é o número **não negativo**, a raiz principal.',
        ],
      },
      {
        t: 'Perto não é exato',
        antes: [
          'O grêmio vai montar um tabuleiro de xadrez gigante, quadrado, com 324 placas de borracha. **Como achar o lado sem testar todos os números?**',
        ],
        fig: desenho(
          640,
          166,
          'Tabela com os lados de 10 a 20 e o último algarismo do quadrado de cada um. Só 12 e 18 terminam em 4, e 18 vezes 18 dá 324',
          txt(74, 34, 'lado', { t: 16, a: 'end' }),
          txt(74, 73, 'o quadrado', { t: 14, a: 'end', c: 'cinza' }),
          txt(74, 90, 'termina em', { t: 14, a: 'end', c: 'cinza' }),
          ...Array.from({ length: 11 }, (_, i) => {
            const n = 10 + i
            const x = 84 + i * 50
            const ponta = i === 0 || i === 10
            const serve = !ponta && (n * n) % 10 === 4
            const c: Cor = ponta ? 'azulClaro' : serve ? 'amareloClaro' : 'papel'
            return (
              ret(x, 8, 50, 40, { c, b: 'cinza', e: 1.5 }) +
              txt(x + 25, 35, n, { t: 20 }) +
              ret(x, 48, 50, 48, { c, b: 'cinza', e: 1.5 }) +
              txt(x + 25, 79, ponta ? n * n : `…${(n * n) % 10}`, {
                t: 18,
                c: ponta || serve ? 'noite' : 'cinza',
              })
            )
          }),
          seta(209, 100, 209, 118, { b: 'noite', e: 2.4 }),
          txt(209, 140, '12 × 12 = 144', { t: 18 }),
          errado(209, 156, 9),
          seta(509, 100, 509, 118, { b: 'noite', e: 2.4 }),
          txt(509, 140, '18 × 18 = 324', { t: 18 }),
          certo(509, 156, 9),
        ),
        depois: [
          '**Debinha** cercou: 10² = 100 e 20² = 400. A área termina em 4, então o lado termina em **2 ou 8**: sobram 12 e 18, e 18 × 18 = 324. Se nenhum inteiro fecha, a raiz fica entre dois vizinhos: √{50} está entre 7 e 8, pois 49 < 50 < 64.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: lado vezes lado',
      quem: D,
      diz: '289 é pertinho de 324. O lado deve ser uns 17.',
      fig: revisao(
        ['O tabuleiro é quadrado e tem 324 placas. Quantas placas tem o lado?'],
        ['Área: 324 placas.', '17 × 17 = 289.', 'É perto: o lado é 17.'],
        {
          errada: 3,
          nova: '18 × 18 = 324, exato: o lado é 18.',
          w: 410,
          ao: (y) =>
            emBordas(450, y - 3, 18, 7.2, (b) => (b === 18 ? 'coral' : '#c9dafc')) +
            txt(511, y + 72, '17 × 17', { t: 18 }) +
            linhas(610, y + 52, ['mais', '35'], { t: 17, c: 'coral' }),
        },
      ),
      p: [
        'Lado vezes lado precisa dar a área **exata**. Com lado 17, sobram 324 − 289 = 35 placas. É uma borda inteira: 17 de um lado, 17 do outro e 1 no canto. O lado sobe para 18. O palpite aproxima; a multiplicação decide.',
      ],
    },
    lembre: '√{A} é o número **não negativo** que, vezes ele mesmo, dá A.',
    vez: [
      {
        p: 'Calcule √{81} e √{400}. Depois explique: se (−9) × (−9) = 81, por que √{81} não é −9?',
        linhas: 2,
        r: '√{81} = **9** e √{400} = **20**. A raiz quadrada é, por combinado, o número **não negativo**.',
      },
      {
        p: 'Um pátio quadrado tem 729 lajotas. Entre quais dezenas está o lado? Em que algarismos ele pode terminar? Ache o lado.',
        linhas: 2,
        r: '20² = 400 e 30² = 900: está entre 20 e 30. Termina em 3 ou 7. 23² = 529, e 27² = 729. O lado tem **27** lajotas.',
      },
      {
        p: 'Dedé inventou uma regra: “A raiz da soma é a soma das raízes.” Teste com 9 e 16: √{9 + 16} é igual a √{9} + √{16}? O que isso diz da regra?',
        linhas: 3,
        onde: 'Contas e conclusão:',
        r: '√{9 + 16} = √{25} = 5, e √{9} + √{16} = 3 + 4 = 7. **Não são iguais.** Um contraexemplo basta: a regra é falsa.',
      },
    ],
    jogo: ['intermediario', 'Entre quais vizinhos mora √30?'],
  },
  {
    titulo: 'Códigos e números escondidos',
    assunto: 'Códigos',
    ideia:
      'Um símbolo ou uma letra esconde sempre o mesmo número. Para achá-lo, faça a mesma operação nos dois lados da igualdade e confira o valor em **todas** as pistas.',
    partes: [
      {
        t: 'A balança e a equação',
        antes: [
          'Na robótica, dois motores iguais e um sensor de 30 g pesam juntos 110 g. Dividindo 110 por 2, dá 55. **Cada motor pesa 55 g?**',
        ],
        fig: desenho(
          640,
          184,
          'Duas balanças em equilíbrio. Na primeira, dois motores e o sensor de 30 contra 110. Na segunda, sem os 30 dos dois lados, dois motores contra 80',
          ...(
            [
              [148, true],
              [492, false],
            ] as [number, boolean][]
          ).map(([x, comSensor]) => {
            const motor = (dx: number) =>
              ret(dx, -36, 34, 36, { c: 'azulClaro', b: 'noite', e: 2, r: 5 }) +
              txt(dx + 17, -11, 'm', { t: 20 })
            return (
              balanca(
                x,
                62,
                comSensor
                  ? motor(-56) +
                      motor(-19) +
                      ret(18, -28, 34, 28, { c: 'coralClaro', b: 'noite', e: 2, r: 5 }) +
                      txt(35, -8, 30, { t: 18 })
                  : motor(-37) + motor(3),
                ret(-26, -36, 52, 36, { c: 'amareloClaro', b: 'noite', e: 2, r: 5 }) +
                  txt(0, -11, comSensor ? 110 : 80, { t: 20 }),
                0,
                84,
                78,
              ) + txt(x, 172, comSensor ? '2m + 30 = 110' : '2m = 80', { t: 21 })
            )
          }),
          seta(296, 100, 346, 100),
          linhas(321, 128, ['tire 30 dos', 'dois lados'], { t: 15, c: 'azul' }),
        ),
        depois: [
          'Não: 55 + 55 + 30 = 140. A divisão repartiu também o sensor. Com **m** no lugar do peso de um motor, 2m + 30 = 110. Tirar o mesmo dos dois lados mantém o equilíbrio: 2m = 80, e **m = 40**. Confira no começo: 40 + 40 + 30 = 110.',
        ],
      },
      {
        t: 'A pista que tem um símbolo só',
        antes: [
          'No jogo de Dedé, a porta da fase tem um cadeado com duas pistas, e cada símbolo esconde um número. **Por qual pista começar?**',
        ],
        fig: desenho(
          640,
          166,
          'Pista 1: triângulo mais triângulo é 30, e o triângulo vale 15. Pista 2: triângulo mais círculo é 41; com 15 no lugar do triângulo, o círculo vale 26',
          ...(
            [
              [6, 'Pista 1', ['t', '+', 't', '=', '30'], ['t', '=', '30 ÷ 2', '=', '15']],
              [62, 'Pista 2', ['t', '+', 'c', '=', '41'], ['c', '=', '41 − 15', '=', '26']],
            ] as [number, string, string[], string[]][]
          ).map(
            ([y, nome, conta, valor]) =>
              ret(10, y, 620, 48, { c: 'papel', b: 'linha', e: 2, r: 8 }) +
              txt(24, y + 30, nome, { t: 17, a: 'start', c: 'cinza' }) +
              pista(102, y + 24, conta) +
              seta(306, y + 24, 356, y + 24, { b: 'cinza' }) +
              pista(384, y + 24, valor),
          ),
          ret(10, 118, 620, 44, { c: 'verdeClaro', r: 8 }),
          txt(24, 146, 'Confira', { t: 17, a: 'start', c: 'verde' }),
          txt(196, 147, '15 + 15 = 30', { t: 19 }),
          certo(276, 140, 11),
          txt(452, 147, '15 + 26 = 41', { t: 19 }),
          certo(532, 140, 11),
        ),
        depois: [
          '**Dedé** começou pela pista com **um símbolo só**: dois triângulos dão 30, e cada um vale 15. Com o 15 no lugar do triângulo, a pista 2 também fica com um símbolo só: 41 − 15 = 26. A conferência nas duas pistas fecha a resposta.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: servir em todas as pistas',
      quem: B,
      diz: 'Triângulo 20 e círculo 21: deu 41. Achei o código!',
      fig: revisao(
        ['O mesmo cadeado, com as duas pistas. Quanto vale cada símbolo?'],
        [
          'Pista 1: triângulo + triângulo = 30.',
          'Pista 2: triângulo + círculo = 41.',
          'Testei 20 e 21: 20 + 21 = 41.',
        ],
        { errada: 3, nova: '15 + 15 = 30 e 15 + 26 = 41. Triângulo 15 e círculo 26.' },
      ),
      p: [
        'A linha 3 só usa a pista 2. Na pista 1, 20 + 20 = 40, e não 30. Tentar pode acertar **uma** pista por sorte: 19 e 22, 18 e 23 também somam 41. O par certo serve nas duas pistas ao mesmo tempo.',
      ],
    },
    lembre: 'Comece pela pista de um símbolo só e confira em **todas** as pistas.',
    vez: [
      {
        p: 'Três caixas iguais e um peso de 5 kg equilibram 26 kg. Escreva a equação, com c no lugar de uma caixa, e ache quanto pesa cada uma.',
        onde: 'Equação e peso:',
        r: '3c + 5 = 26. Sem 5 kg dos dois lados, 3c = 21, e c = **7 kg**. Confira: 7 + 7 + 7 + 5 = 26.',
      },
      {
        p: 'Cada símbolo esconde um número. Quanto valem o quadrado, a estrela e o círculo?',
        fig: desenho(
          600,
          50,
          'Três pistas: quadrado mais quadrado mais quadrado é 36; quadrado mais estrela é 20; estrela mais círculo é 31',
          ...(
            [
              [4, 232, ['q', '+', 'q', '+', 'q', '=', '36']],
              [246, 170, ['q', '+', 'e', '=', '20']],
              [426, 170, ['e', '+', 'c', '=', '31']],
            ] as [number, number, string[]][]
          ).map(
            ([x, w, conta]) =>
              ret(x, 2, w, 46, { c: 'papel', b: 'cinza', e: 1.6, r: 8 }) +
              pista(x + 8, 25, conta, 31, 20),
          ),
        ),
        onde: 'Os três valores:',
        r: 'Quadrado: 36 ÷ 3 = **12**. Estrela: 20 − 12 = **8**. Círculo: 31 − 8 = **23**.',
      },
      {
        p: 'A única pista é “triângulo + círculo = 13”. Debinha diz que são 6 e 7. Por que ela não pode ter certeza? Invente uma segunda pista que decida.',
        linhas: 3,
        onde: 'Justificativa e pista:',
        r: 'Outros pares também somam 13, como 5 e 8. Uma segunda pista com um símbolo só decide. Por exemplo, **triângulo + triângulo = 12**: triângulo 6 e círculo 7.',
      },
    ],
    jogo: ['intermediario', 'Objetos viram uma equação'],
  },
]
