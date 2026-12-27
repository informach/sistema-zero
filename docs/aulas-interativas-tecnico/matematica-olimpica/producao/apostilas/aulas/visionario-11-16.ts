import type { AulaDoAluno } from '../modelo'
import {
  boneco,
  type Cor,
  camiseta,
  circ,
  desenho,
  errado,
  poli,
  ret,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import {
  alturaDaSolucao,
  angulo,
  lado,
  type Ponto,
  quadro,
  regular,
  solucao,
} from '../pecas-avancadas'

const D = 'dede-visionario' as const
const B = 'debinha-visionario' as const

/** A solução em linhas do engano. `ao lado` põe uma figura à direita, e as linhas ficam mais curtas. */
const passos = (alt: string, ls: string[], errada: number, aoLado = '', larg = 420) =>
  desenho(
    640,
    alturaDaSolucao(ls.length, 16) + 6,
    alt,
    solucao(10, 2, aoLado ? larg : 620, ls, { t: 16, errada }),
    aoLado,
  )

/** Os pares de ganchos na conta com ordem: a diagonal não vale, e cada par aparece dos dois lados dela. */
const paresDeGanchos = (x: number, y: number, l: number) =>
  Array.from({ length: 36 }, (_, i) => {
    const [c, li] = [i % 6, Math.floor(i / 6)]
    const par = [c + 1, li + 1].sort().join('')
    return ret(x + c * l, y + li * l, l, l, {
      c: c === li ? 'linha' : par === '25' ? 'amarelo' : c > li ? 'azulClaro' : 'papel',
      b: 'cinza',
      e: 1.4,
    })
  }).join('') +
  Array.from(
    { length: 6 },
    (_, i) =>
      txt(x + (i + 0.5) * l, y - 6, i + 1, { t: 15, c: 'cinza' }) +
      txt(x - 11, y + (i + 0.5) * l + 5, i + 1, { t: 15, c: 'cinza' }),
  ).join('')
/** O mural com os ganchos numerados e um aviso em cada gancho escolhido. */
const mural = (x: number, y: number, com: number[]) =>
  ret(x, y, 312, 84, { c: 'madeiraClara', b: 'noite', e: 2, r: 8 }) +
  Array.from({ length: 6 }, (_, i) => {
    const gx = x + 36 + i * 48
    return (
      (com.includes(i + 1)
        ? ret(gx - 17, y + 22, 34, 44, { c: 'papel', b: 'noite', e: 1.8, r: 2 }) +
          [32, 41, 50]
            .map((d) =>
              traco(
                [
                  [gx - 10, y + d],
                  [gx + 10, y + d],
                ],
                { e: 2, b: 'azul' },
              ),
            )
            .join('')
        : '') +
      circ(gx, y + 19, 5, { c: 'coral', b: 'noite', e: 1.6 }) +
      txt(gx, y + 104, i + 1, { t: 16, c: 'cinza' })
    )
  }).join('')
/** Uma fila de sessões (bolinhas) e separadores (barras). */
const fila = (x: number, y: number, s: string) =>
  [...s]
    .map(
      (a, i) =>
        ret(x + i * 34, y, 34, 34, { c: 'papel', b: 'cinza', e: 1.4 }) +
        (a === '|'
          ? ret(x + i * 34 + 13, y + 3, 8, 28, { c: 'coral', r: 3 })
          : circ(x + i * 34 + 17, y + 17, 10, { c: 'azul' })),
    )
    .join('')

const tintas: Cor[] = ['azul', 'verde', 'amarelo', 'coral', 'roxo', '#7d1f3a']

/** Polígono cortado em triângulos a partir do primeiro canto, que fica marcado. */
const leque = (ps: Ponto[], tons: Cor[] = ['azulClaro', 'verdeClaro']) =>
  Array.from({ length: ps.length - 2 }, (_, i) =>
    poli([ps[0]!, ps[i + 1]!, ps[i + 2]!], { c: tons[i % 2], b: 'noite', e: 2 }),
  ).join('') + circ(...ps[0]!, 6, { c: 'coral', b: 'papel', e: 1.5 })
/** Pentágono regular com um canto em `v`, virado a partir do ângulo `g` (em graus). */
const pentagono = (v: Ponto, l: number, g: number) => {
  const ps: Ponto[] = [v]
  for (let i = 0; i < 4; i++) {
    const a = ((g + 72 * i) * Math.PI) / 180
    const [x, y] = ps.at(-1)!
    ps.push([x + l * Math.cos(a), y + l * Math.sin(a)])
  }
  return poli(ps, { c: 'azulClaro', b: 'noite', e: 2 })
}
/** O triângulo da imagem, com o lado k vezes maior, coberto por cópias da imagem pequena. */
const coberto = (x: number, base: number, k: number, [w, h, a] = [62, 46, 22]) => {
  const p = (i: number, j: number): Ponto => [x + i * w + j * a, base - j * h]
  return Array.from({ length: k }, (_, j) =>
    Array.from(
      { length: k - j },
      (_, i) =>
        poli([p(i, j), p(i + 1, j), p(i, j + 1)], { c: 'azulClaro', b: 'noite', e: 1.8 }) +
        (i + j + 1 < k
          ? poli([p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)], {
              c: 'amareloClaro',
              b: 'noite',
              e: 1.8,
            })
          : ''),
    ).join(''),
  ).join('')
}
/** Vela triangular com ângulo reto embaixo, à esquerda, nas medidas dadas (12 pontos por unidade). */
const vela = (x: number, base: number, b: number, h: number, c: Cor) => {
  const [o, p, q]: Ponto[] = [
    [x, base],
    [x + b * 12, base],
    [x, base - h * 12],
  ]
  return (
    poli([o!, p!, q!], { c, b: 'noite', e: 2.2 }) +
    txt(x + b * 6, base + 19, b, { t: 17 }) +
    txt(x - 8, base - h * 6 + 6, h, { t: 17, a: 'end' })
  )
}
/** Quatro cópias do triângulo num quadrado de lado a + b. */
const quadradoDePitagoras = (x: number, y: number, a: number, b: number) => {
  const l = a + b
  const [p, q, r, s]: Ponto[] = [
    [x + a, y],
    [x + l, y + a],
    [x + b, y + l],
    [x, y + b],
  ]
  return (
    ret(x, y, l, l, { c: 'azulClaro', b: 'noite', e: 2.2 }) +
    poli([p!, q!, r!, s!], { c: 'amareloClaro', b: 'noite', e: 2.2 }) +
    txt(x + l / 2, y + l / 2 + 8, 'c^{2}', { t: 24 }) +
    txt(x + a / 2, y - 7, 'a', { t: 17 }) +
    txt(x + a + b / 2, y - 7, 'b', { t: 17 }) +
    txt(x + l + 11, y + a / 2 + 5, 'a', { t: 17 }) +
    txt(x + l + 11, y + a + b / 2 + 5, 'b', { t: 17 }) +
    lado(p!, q!, 'c', 13, { t: 17 }) +
    lado(r!, s!, 'c', 13, { t: 17 })
  )
}

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Ordem, repetição e restrições',
    assunto: 'Combinações',
    ideia:
      'Quando os escolhidos têm o **mesmo papel**, a conta com ordem repete cada escolha. Conte com ordem e divida pelo número de repetições.',
    partes: [
      {
        t: 'Dois avisos iguais em seis ganchos',
        antes: [
          'O mural do grêmio tem seis ganchos, e Debinha vai pendurar dois avisos iguais, em ganchos diferentes. **De quantos jeitos ela pode escolher os ganchos?**',
        ],
        fig: desenho(
          640,
          186,
          'À esquerda, a tabela de 6 por 6 com os 30 pares de ganchos diferentes; 2 e 5 aparece dos dois lados da diagonal. À direita, o mural com avisos nos ganchos 2 e 5',
          txt(118, 14, '30 pares com ordem', { t: 15, c: 'cinza' }),
          paresDeGanchos(46, 38, 24),
          mural(300, 14, [2, 5]),
          txt(456, 148, '2 e 5, ou 5 e 2: a mesma escolha', { t: 18 }),
          txt(456, 178, '6 × 5 ÷ 2 = 15', { t: 20, c: 'azul' }),
        ),
        depois: [
          'Com avisos diferentes, seriam 6 × 5 = 30. Com avisos iguais, cada escolha aparece **duas vezes**, e sobram 15. Com P ganchos, são {{P × (P − 1)|2}}. Dividir por 2 só vale quando os dois têm o mesmo papel: presidente e vice, entre seis candidatos, dão 30 chapas, porque trocar os dois muda a chapa.',
        ],
      },
      {
        t: 'Sessões iguais, matérias com nome',
        antes: [
          'Debinha vai dividir 5 sessões iguais de estudo entre matemática, física e química. Uma matéria pode ficar sem sessão. **De quantos jeitos?**',
        ],
        fig: desenho(
          640,
          194,
          'Três filas de sete posições, com cinco sessões e dois separadores. Embaixo, a contagem por casos: com 5, 4, 3, 2, 1 e 0 sessões de matemática há 1, 2, 3, 4, 5 e 6 jeitos',
          ...(
            [
              ['●●|●|●●', 'matemática 2, física 1, química 2'],
              ['●●●●●||', 'matemática 5, física 0, química 0'],
              ['|●●●|●●', 'matemática 0, física 3, química 2'],
            ] as const
          ).map(
            ([s, r], i) =>
              fila(20, 4 + i * 40, s) + txt(280, 27 + i * 40, r, { t: 17, a: 'start' }),
          ),
          tabela(
            20,
            134,
            [228, 56, 56, 56, 56, 56, 56],
            [
              ['sessões de matemática', 5, 4, 3, 2, 1, 0],
              ['jeitos para as outras duas', 1, 2, 3, 4, 5, 6],
            ],
            { h: 28, t: 16 },
          ),
        ),
        depois: [
          '**Dedé** foi por casos: 1 + 2 + 3 + 4 + 5 + 6 = 21. **Debinha** pôs as sessões em fila com 2 separadores. Cada divisão é uma escolha de 2 entre 7 posições: {{7 × 6|2}} = 21. Com n sessões, são {{(n + 2) × (n + 1)|2}}. Isso vale com sessões iguais, matérias com nome e **zero permitido**.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: cada amigo com pelo menos uma',
      quem: D,
      diz: 'Já sei: é a mesma conta das sessões, com fila e separadores.',
      fig: passos(
        'A solução de Dedé em quatro linhas, com a quarta marcada como errada',
        [
          'Dividir balas entre 3 amigos é fazer uma fila com 2 separadores.',
          'Com n balas, a fila tem n + 2 posições.',
          'Escolho as 2 dos separadores: (n + 2) × (n + 1) ÷ 2.',
          'Vale também quando cada um precisa ganhar pelo menos uma.',
        ],
        4,
      ),
      p: [
        'Com 4 balas, a conta dá 6 × 5 ÷ 2 = 15. Se todos precisam ganhar, só há 3 jeitos: 2 + 1 + 1, 1 + 2 + 1 e 1 + 1 + 2. Separadores lado a lado ou na ponta deixam um amigo **sem bala**.',
        'O conserto: dê uma bala a cada um e distribua as n − 3 que sobram, com n ≥ 3. Com 4 balas, sobra 1, e são {{3 × 2|2}} = 3 jeitos.',
      ],
    },
    lembre: 'Trocar os dois escolhidos muda alguma coisa? Se não muda, **divida por 2**.',
    vez: [
      {
        p: 'Num grupo de 9 pessoas, quantas duplas dá para formar? E de quantos jeitos dá para escolher um capitão e um vice?',
        onde: 'Duplas e cargos:',
        r: 'Com ordem, são 9 × 8 = 72. Nas duplas, os dois têm o mesmo papel: 72 ÷ 2 = **36**. Nos cargos, a troca muda o resultado: **72**.',
      },
      {
        p: 'De quantos jeitos dá para dividir 6 ingressos iguais entre três irmãos? Alguém pode ficar sem ingresso.',
        linhas: 2,
        r: 'São 6 ingressos e 2 separadores, 8 posições ao todo. Escolho 2 delas: {{8 × 7|2}} = **28** jeitos.',
      },
      {
        p: 'Dividi n balas iguais entre três amigos, com n ≥ 3 e pelo menos uma para cada. Prove que há {{(n − 1) × (n − 2)|2}} jeitos.',
        linhas: 3,
        onde: 'Prova:',
        r: 'Dê uma bala a cada amigo. Sobram n − 3, e agora alguém pode não ganhar mais nenhuma. A fila tem (n − 3) + 2 = n − 1 posições, e escolho 2 para os separadores: {{(n − 1) × (n − 2)|2}}.',
      },
    ],
    jogo: ['basico', 'Duplas entre cinco pessoas'],
  },
  {
    titulo: 'Contagem em etapas e por casos',
    assunto: 'Contagem',
    ideia:
      'Escolhas em etapas se **multiplicam** quando a segunda tem sempre o mesmo número de opções. Se esse número muda, separe em **casos** e some.',
    partes: [
      {
        t: 'O moletom da formatura, linha por linha',
        antes: [
          'O grêmio tem 6 cores de moletom e 7 frases para estampar. **Quantos moletons diferentes dá para montar? E se o vinho não combina com a frase dourada?**',
        ],
        fig: desenho(
          640,
          186,
          'Tabela com seis cores de moletom nas linhas e sete frases nas colunas. A casa do vinho com a frase dourada está riscada',
          txt(236, 13, 'frases', { t: 15, c: 'cinza' }),
          ...Array.from({ length: 7 }, (_, c) =>
            ret(70 + c * 46, 20, c === 6 ? 66 : 46, 20, {
              c: c === 6 ? 'amarelo' : 'azulClaro',
              b: 'cinza',
              e: 1.4,
            }),
          ),
          ...Array.from({ length: 7 }, (_, c) =>
            txt(c === 6 ? 379 : 93 + c * 46, 35, c === 6 ? 'dourada' : c + 1, { t: 15 }),
          ),
          ...tintas.map(
            (cor, l) =>
              camiseta(46, 51 + l * 24, cor, 0.44) +
              Array.from({ length: 7 }, (_, c) =>
                ret(70 + c * 46, 40 + l * 24, c === 6 ? 66 : 46, 24, {
                  c: l === 5 && c === 6 ? 'coralClaro' : 'papel',
                  b: 'cinza',
                  e: 1.4,
                }),
              ).join(''),
          ),
          errado(379, 172, 9),
          quadro(440, 40, 190, ['6 linhas de 7 casas', '6 × 7 = 42'], {
            t: 17,
            fundo: 'azulClaro',
          }),
          quadro(440, 120, 190, ['sem a casa proibida', '42 − 1 = 41'], {
            t: 17,
            fundo: 'coralClaro',
          }),
        ),
        depois: [
          'Cada cor é uma linha de 7 casas, e nenhum par se repete: 6 × 7 = **42**. Contar tudo e tirar o que não vale, 42 − 1 = 41, é contar pelo **complementar**. Já uma frase na frente e outra nas costas, sem repetir, são 7 × 6, e não 7 × 7: depois da primeira escolha, sobram 6 opções.',
        ],
      },
      {
        t: 'Monitorias: somar linhas ou tirar o que falta',
        antes: [
          'São 8 monitores e 5 horários. Dois encontros não podem acontecer, porque o monitor tem aula naquela hora. **Quantos encontros sobram?**',
        ],
        fig: desenho(
          640,
          190,
          'Tabela de oito monitores por cinco horários com duas casas riscadas, uma no monitor 3 e outra no monitor 7, e o total de cada linha',
          ...Array.from({ length: 5 }, (_, c) =>
            txt(134 + c * 44, 15, `h${c + 1}`, { t: 15, c: 'cinza' }),
          ),
          txt(362, 15, 'total', { t: 15, c: 'azul' }),
          ...Array.from({ length: 8 }, (_, l) => {
            const falta = l === 2 ? 1 : l === 6 ? 3 : -1
            const y = 22 + l * 21
            return (
              txt(102, y + 16, `monitor ${l + 1}`, { t: 14, a: 'end' }) +
              Array.from({ length: 5 }, (_, c) =>
                ret(112 + c * 44, y, 44, 21, {
                  c: c === falta ? 'coralClaro' : 'papel',
                  b: 'cinza',
                  e: 1.4,
                }),
              ).join('') +
              (falta < 0 ? '' : errado(134 + falta * 44, y + 10.5, 7.5)) +
              txt(362, y + 16, falta < 0 ? 5 : 4, { t: 16, c: falta < 0 ? 'azul' : 'coral' })
            )
          }),
          quadro(410, 34, 220, ['linha por linha', '6 × 5 + 2 × 4 = 38'], {
            t: 17,
            fundo: 'azulClaro',
          }),
          quadro(410, 116, 220, ['tudo menos os proibidos', '8 × 5 − 2 = 38'], {
            t: 17,
            fundo: 'coralClaro',
          }),
        ),
        depois: [
          '**Debinha** somou linha por linha, e **Dedé** contou a tabela toda e tirou os proibidos: 38. A soma mostra onde estão os proibidos, mas cresce com a tabela. Numa de 100 por 100, com 3 proibidos, o outro jeito dá 10 000 − 3 = 9 997 na hora. Ele vale quando cada proibido é **um par diferente**.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: a primeira casa nunca muda',
      quem: B,
      diz: 'Senha de 3 algarismos diferentes, com final par: multiplico e pronto.',
      fig: passos(
        'A solução de Debinha em quatro linhas, com a segunda marcada como errada',
        [
          'O último algarismo é par: 5 opções.',
          'O primeiro não pode ser zero nem repetir o último: 8 opções.',
          'O do meio não repete os outros dois: 8 opções.',
          'São 5 × 8 × 8 = 320 números, sempre.',
        ],
        2,
      ),
      p: [
        'Se o número termina em **zero**, o primeiro algarismo só não pode ser zero: tem 9 opções, e não 8. A linha 2 supôs, sem dizer, que o final nunca é zero.',
        'Como as opções mudam, separe em casos. Final 0: 9 × 8 = 72. Final 2, 4, 6 ou 8: 4 × 8 × 8 = 256. Ao todo, 72 + 256 = **328** números.',
      ],
    },
    lembre: 'O número de opções da segunda etapa muda? Então separe em **casos**.',
    vez: [
      {
        p: 'Tenho 9 adesivos diferentes. De quantos jeitos posso colar um na capa e outro no verso do caderno?',
        r: 'São 9 opções para a capa e, depois dela, 8 para o verso: 9 × 8 = **72** jeitos.',
      },
      {
        p: 'Quantos números de três algarismos têm pelo menos um algarismo 5? Conte pelo complementar.',
        linhas: 2,
        r: 'De 100 a 999 são 900 números. Sem nenhum 5, são 8 × 9 × 9 = 648, porque o primeiro não pode ser 0 nem 5. Com pelo menos um 5: 900 − 648 = **252**.',
      },
      {
        p: 'Um grêmio tem n pessoas. Conte as escolhas de presidente e vice, sem repetir a pessoa, de dois jeitos: por etapas e pelo complementar. Prove que os resultados são iguais.',
        linhas: 3,
        r: 'Por etapas: n opções e depois n − 1, ou n × (n − 1). Pelo complementar: n × n pares, menos os n em que a pessoa se repete, ou n^{2} − n. Como n × (n − 1) = **n^{2} − n**, os dois são iguais para todo n.',
      },
    ],
    jogo: ['basico', 'Senha que não começa com zero'],
  },
  {
    titulo: 'Garantir exige olhar o pior caso',
    assunto: 'Pior caso',
    ideia:
      'Garantir é valer em **qualquer** distribuição, e não só na que aconteceu. Imagine o pior caso: encha todas as caixas sem chegar à meta e some mais um.',
    partes: [
      {
        t: 'Camisetas de quatro tamanhos',
        antes: [
          'O grêmio vai dar camisetas P, M, G e GG. Debinha quer cinco pessoas com o mesmo tamanho. **Quantas pessoas garantem isso, sem saber o que cada uma vai pedir?**',
        ],
        fig: desenho(
          640,
          176,
          'Quatro caixas, P, M, G e GG, com quatro camisetas em cada uma. A camiseta número 17 vai entrar numa delas',
          ...['P', 'M', 'G', 'GG'].map((s, i) => {
            const x = 20 + i * 112
            return (
              ret(x, 62, 98, 84, { c: 'papel', b: 'noite', e: 2, r: 8 }) +
              Array.from({ length: 4 }, (_, k) =>
                camiseta(x + 28 + (k % 2) * 43, 84 + Math.floor(k / 2) * 38, 'azulClaro', 0.62),
              ).join('') +
              txt(x + 49, 168, s, { t: 18 })
            )
          }),
          camiseta(69, 22, 'amarelo', 0.62),
          seta(69, 40, 69, 58, { b: 'coral' }),
          txt(96, 28, 'a 17ª completa 5 em alguma caixa', { t: 17, a: 'start', c: 'coral' }),
          quadro(478, 62, 152, ['pior caso', '4 × 4 = 16', 'mais um: 17'], {
            t: 18,
            fundo: 'amareloClaro',
          }),
        ),
        depois: [
          'Com 16 pessoas, pode dar 4 em cada tamanho. A próxima completa 5: **17**. Com k caixas e meta r, são **k × (r − 1) + 1**: se nenhuma caixa chegasse a r, haveria no máximo k × (r − 1) pessoas. É o menor número quando cabem r − 1 em toda caixa. Com só 2 camisetas GG, por exemplo, 15 já garantem.',
        ],
      },
      {
        t: 'Aniversários: a lista ou o pior caso',
        antes: [
          'Numa turma de 32 alunos, dois fazem aniversário no mesmo mês? Dedé olhou a lista e achou dois em março. Debinha nem olhou a lista e disse que sim. **Como ela sabe?**',
        ],
        fig: desenho(
          640,
          150,
          'Doze caixas, uma para cada mês, com um aluno em cada uma. O 13º aluno só pode entrar num mês que já tem alguém',
          ...[
            'jan',
            'fev',
            'mar',
            'abr',
            'mai',
            'jun',
            'jul',
            'ago',
            'set',
            'out',
            'nov',
            'dez',
          ].map((m, i) => {
            const x = 14 + i * 51
            return (
              ret(x, 66, 47, 52, { c: 'papel', b: 'noite', e: 2, r: 6 }) +
              boneco(x + 23.5, 72, 42, 'azulClaro') +
              txt(x + 23.5, 138, m, { t: 16, c: 'cinza' })
            )
          }),
          boneco(320, 4, 42, 'amarelo'),
          seta(338, 34, 368, 62, { b: 'coral' }),
          seta(302, 34, 272, 62, { b: 'coral' }),
          txt(360, 30, 'o 13º repete um mês', { t: 17, a: 'start', c: 'coral' }),
        ),
        depois: [
          'No pior caso, 12 alunos caem em 12 meses diferentes. O 13º repete um mês, e a turma tem 32. A lista mostra o que **aconteceu** nesta turma. O pior caso mostra o que acontece **sempre**, em qualquer turma com mais de 12 alunos.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: duplas que somam doze',
      quem: D,
      diz: 'Meu palpite: com seis números de 1 a 11, dois sempre somam 12.',
      fig: passos(
        'A solução de Dedé em quatro linhas, com a segunda marcada como errada',
        [
          'Estas duplas somam 12: 1 e 11, 2 e 10, 3 e 9, 4 e 8, 5 e 7.',
          'São 5 duplas, então são 5 caixas.',
          'Com 6 números em 5 caixas, dois caem na mesma dupla.',
          'Logo, sempre há dois que somam 12.',
        ],
        2,
      ),
      p: [
        'Escolha 1, 2, 3, 4, 5 e 6: nenhum par soma 12. O 6 não está em dupla nenhuma. A linha 2 supôs, sem dizer, que as caixas recebem **todos** os números.',
        'O 6 ganha uma caixa só dele, e são 6 caixas. Com **7** números diferentes, no máximo um é o 6. Os outros caem nas 5 duplas, e são pelo menos seis: dois formam uma dupla.',
      ],
    },
    lembre: 'Pior caso **mais um**. E confira se todo objeto cabe em alguma caixa.',
    vez: [
      {
        p: 'Numa gaveta há meias de 5 cores, muitas de cada cor. Quantas meias, tiradas no escuro, garantem 3 da mesma cor?',
        r: 'No pior caso, saem 2 de cada cor: 5 × 2 = 10. Mais uma completa 3: **11** meias.',
      },
      {
        p: 'Uma escola tem 400 alunos. Dá para garantir que dois fazem aniversário no mesmo dia do ano? E se fossem 366 alunos?',
        linhas: 2,
        r: 'Com o 29 de fevereiro, há 366 dias possíveis. Com **400** alunos, sim: o 367º já repete um dia. Com **366**, não dá para garantir: pode cair um em cada dia.',
      },
      {
        p: 'Escolha n + 1 números inteiros quaisquer. Prove que dois deles deixam o mesmo resto na divisão por n.',
        linhas: 4,
        onde: 'Prova:',
        r: 'Os restos possíveis são 0, 1, 2, até n − 1: são n caixas, e todo inteiro cai numa delas. No pior caso, n números ocupam n restos diferentes. O número seguinte **repete um resto**.',
      },
    ],
    jogo: ['basico', 'Seis notas iguais garantidas'],
  },
  {
    titulo: 'Relações geométricas que explicam a figura',
    assunto: 'Polígonos',
    ideia:
      'As diagonais que saem de um canto cortam um polígono convexo de n lados em **n − 2 triângulos**. Cada triângulo soma 180°, e não é preciso medir nada.',
    partes: [
      {
        t: 'O tablado de oito lados',
        antes: [
          'Para cortar as tábuas de um tablado de oito lados, Dedé precisa da soma dos ângulos internos. **Como somar oito ângulos sem medir nenhum?**',
        ],
        fig: desenho(
          640,
          196,
          'Três polígonos cortados pelas diagonais de um canto: o quadrilátero em 2 triângulos, o pentágono em 3 e o octógono em 6',
          leque(regular(110, 78, 70, 4, 45)),
          leque(regular(320, 82, 72, 5)),
          leque(regular(530, 78, 76, 8, 22.5)),
          ...(
            [
              [110, '4 lados, 2 triângulos', '2 × 180° = 360°'],
              [320, '5 lados, 3 triângulos', '3 × 180° = 540°'],
              [530, '8 lados, 6 triângulos', '6 × 180° = 1 080°'],
            ] as const
          ).map(([x, a, b]) => txt(x, 174, a, { t: 16, c: 'cinza' }) + txt(x, 195, b, { t: 17 })),
        ),
        depois: [
          'De um canto saem n − 3 diagonais e n − 2 triângulos. Os ângulos dos triângulos, juntos, formam os do polígono: **S(n) = (n − 2) × 180°**. O octógono soma 6 × 180° = 1 080°. Isso vale para todo polígono **convexo**, sem canto para dentro. Num tablado em L, uma dessas diagonais pode passar por fora.',
        ],
      },
      {
        t: 'Um lado a mais',
        antes: [
          'O grêmio aumentou o tablado: agora ele é um eneágono, com nove lados. **Qual é a soma nova? Precisa recomeçar do zero?**',
        ],
        fig: (() => {
          const oito = regular(330, 88, 76, 8, 22.5)
          const [a, b] = [oito[1]!, oito[2]!]
          const ponta: Ponto = [(a[0] + b[0]) / 2 + 16, (a[1] + b[1]) / 2]
          return desenho(
            640,
            192,
            'À esquerda, o eneágono cortado em 7 triângulos. No meio, o octógono com um triângulo colado num lado. À direita, as duas contas, que dão 1 260 graus',
            leque(regular(100, 88, 80, 9)),
            poli(oito, { c: 'azulClaro', b: 'noite', e: 2.2 }),
            poli([a, b, ponta], { c: 'amarelo', b: 'noite', e: 2.2 }),
            txt(330, 82, 'octógono', { t: 17 }),
            txt(330, 106, '1 080°', { t: 19 }),
            seta(466, 88, 426, 88, { b: 'coral' }),
            txt(474, 94, '+180°', { t: 19, c: 'coral', a: 'start' }),
            txt(100, 190, '7 × 180° = 1 260°', { t: 18 }),
            txt(360, 190, '1 080° + 180° = 1 260°', { t: 18 }),
            txt(550, 40, 'cada lado a mais,', { t: 16, c: 'cinza' }),
            txt(550, 60, 'um triângulo a mais', { t: 16, c: 'cinza' }),
          )
        })(),
        depois: [
          '**Debinha** recomeçou: 6 diagonais, 7 triângulos, 7 × 180° = 1 260°. **Dedé** colou um triângulo num lado do octógono: 1 080° + 180° = 1 260°. O jeito dele mostra por que a soma cresce sempre igual: **S(n + 1) = S(n) + 180°**. Vale quando o polígono colado continua convexo.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: todo polígono regular ladrilha?',
      quem: B,
      diz: 'Qualquer polígono regular serve: é só ir juntando peças em volta.',
      fig: passos(
        'A solução de Debinha em quatro linhas, com a quarta marcada como errada. Ao lado, três pentágonos em volta de um ponto deixam um vão de 36 graus',
        [
          'Em volta de um ponto do piso cabem 360°.',
          'Cada ângulo mede (n − 2) × 180° ÷ n.',
          'Junto peças em volta do ponto até fechar.',
          'Então todo polígono regular ladrilha o piso.',
        ],
        4,
        (() => {
          const v: Ponto = [545, 66]
          return (
            [18, 126, 234].map((g) => pentagono(v, 40, g)).join('') +
            angulo(v, [v[0] + 30, v[1] - 10], [v[0] + 30, v[1] + 10], '', { r: 30 }) +
            txt(v[0] + 40, v[1] + 6, '36°', { t: 17, a: 'start', c: 'coral' })
          )
        })(),
      ),
      p: [
        'O pentágono regular não ladrilha. Cada ângulo dele mede 540° ÷ 5 = 108°. Três peças somam 324°, e sobra um vão. Quatro somam 432°, e não cabem.',
        'As peças só fecham quando **360° ÷ ângulo é inteiro**. Isso só acontece com o triângulo, de 60°, o quadrado, de 90°, e o hexágono, de 120°.',
      ],
    },
    lembre: 'n lados, n − 2 triângulos: a soma dos ângulos internos é **(n − 2) × 180°**.',
    vez: [
      {
        p: 'Quanto somam os ângulos internos de um polígono convexo de 12 lados?',
        r: 'São 12 − 2 = 10 triângulos: 10 × 180° = **1 800°**.',
      },
      {
        p: 'Os ângulos internos de um polígono convexo somam 1 980°. Quantos lados ele tem?',
        linhas: 2,
        r: '1 980 ÷ 180 = 11 triângulos. Como são n − 2 triângulos, n = 11 + 2 = **13** lados.',
      },
      {
        p: 'Em cada canto de um polígono convexo, o ângulo externo é 180° menos o interno. Prove que os n ângulos externos somam sempre 360°.',
        linhas: 4,
        onde: 'Prova:',
        r: 'A soma dos externos é n × 180° menos a soma dos internos: 180n − (n − 2) × 180 = 180n − 180n + 360 = **360°**. O n cancela, e por isso o resultado vale para todo polígono convexo.',
      },
    ],
    jogo: ['basico', 'Hexágonos em volta de um ponto'],
  },
  {
    titulo: 'Mesma forma, medidas que mudam por fatores',
    assunto: 'Semelhança',
    ideia:
      'Figuras **semelhantes** têm a mesma forma: todos os lados crescem pelo mesmo fator k. Os comprimentos crescem k vezes, e a área, k^{2} vezes.',
    partes: [
      {
        t: 'A imagem do projetor na parede',
        antes: [
          'Debinha projeta um triângulo na parede. Ao afastar o projetor, cada lado da imagem fica 3 vezes maior. **A área também fica 3 vezes maior?**',
        ],
        fig: desenho(
          640,
          184,
          'O mesmo triângulo com lados 1, 2 e 3 vezes maiores, coberto por 1, 4 e 9 cópias do pequeno',
          coberto(50, 142, 1),
          coberto(200, 142, 2),
          coberto(412, 142, 3),
          ...(
            [
              [81, 'lado × 1', '1 cópia'],
              [262, 'lado × 2', '4 cópias'],
              [505, 'lado × 3', '9 cópias'],
            ] as const
          ).map(([x, a, b]) => txt(x, 162, a, { t: 16, c: 'cinza' }) + txt(x, 183, b, { t: 18 })),
        ),
        depois: [
          'Cabem **9** cópias, e não 3. A área do triângulo é {{base × altura|2}}. A base fica k vezes maior, e a altura também: a área fica k × k = **k^{2}** vezes maior, para todo k positivo. Se a imagem pequena tem área 12, a grande tem 9 × 12 = 108.',
        ],
      },
      {
        t: 'A vela da maquete: medir de novo ou usar a razão',
        antes: [
          'Na maquete de um barco, a vela pequena tem base 7 e altura 4. A vela grande tem a mesma forma, com tudo 3 vezes maior. **Qual é a área da vela grande?**',
        ],
        fig: desenho(
          640,
          186,
          'A vela pequena, de 7 por 4 e área 14; a mesma vela com só a base esticada, de 21 por 4 e área 42; e a vela grande, de 21 por 12 e área 126',
          vela(40, 62, 7, 4, 'azulClaro'),
          txt(140, 40, 'área 14', { t: 18, a: 'start' }),
          vela(40, 156, 21, 4, 'coralClaro'),
          txt(172, 114, 'só a base: área 42', { t: 17, a: 'start', c: 'coral' }),
          vela(370, 156, 21, 12, 'azulClaro'),
          txt(448, 122, 'área 126', { t: 20 }),
        ),
        depois: [
          '**Dedé** mediu de novo: {{21 × 12|2}} = 126. **Debinha** usou a razão: 3^{2} × 14 = 126. Esticar só a base triplica a área, 3 × 14 = 42, mas a vela perde a forma. A razão ao quadrado vale para **qualquer figura** com tudo k vezes maior, até para uma vela de borda curva.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: perímetro dobrado, área vezes quatro',
      quem: D,
      diz: 'Dobrei o perímetro e a área quadruplicou: vale para qualquer retângulo.',
      fig: passos(
        'A solução de Dedé em quatro linhas, com a quarta marcada como errada',
        [
          'O retângulo 2 por 3 tem perímetro 10 e área 6.',
          'O retângulo 4 por 6 tem perímetro 20 e área 24.',
          'O perímetro dobrou, e a área ficou 4 vezes maior.',
          'Então isso vale para todo retângulo com o perímetro dobrado.',
        ],
        4,
      ),
      p: [
        'O retângulo 1 por 9 também tem perímetro 20, e a área dele é 9: nem o dobro de 6. Dobrar o perímetro não garante a mesma forma.',
        'A área fica 4 vezes maior quando **os dois lados dobram**, ou seja, quando o retângulo novo é semelhante ao primeiro, com razão 2.',
      ],
    },
    lembre: 'Mesma forma e lados × k: o perímetro fica × k, e a área, × **k^{2}**.',
    vez: [
      {
        p: 'Um desenho de área 7 cm^{2} é ampliado sem mudar a forma, e cada lado fica 5 vezes maior. Qual é a nova área?',
        r: 'A área fica 5^{2} = 25 vezes maior: 25 × 7 = **175 cm^{2}**.',
      },
      {
        p: 'Dois triângulos semelhantes têm áreas 9 e 144. Um lado do menor mede 6. Quanto mede o lado correspondente do maior?',
        linhas: 2,
        r: '144 ÷ 9 = 16, e 16 = 4^{2}. A razão entre os lados é 4. O lado mede 4 × 6 = **24**.',
      },
      {
        p: 'Um retângulo tem lados a e b, e os dois ficam k vezes maiores. Prove que o perímetro cresce k vezes e a área, k^{2} vezes.',
        linhas: 4,
        onde: 'Prova:',
        r: 'Os lados novos são ka e kb. O perímetro é 2ka + 2kb = **k × (2a + 2b)**, k vezes o de antes. A área é ka × kb = **k^{2} × ab**, k^{2} vezes a de antes.',
      },
    ],
    jogo: ['basico', 'Triplicou por fora, e por dentro?'],
  },
  {
    titulo: 'Distâncias com triângulos retângulos',
    assunto: 'Pitágoras',
    ideia:
      'Num triângulo com ângulo reto, a **hipotenusa** fica de frente para ele, e os outros dois lados são os **catetos**. Vale a^{2} + b^{2} = c^{2}, com c na hipotenusa.',
    partes: [
      {
        t: 'O mastro da rádio',
        antes: [
          'Um cabo de 25 m vai do alto do mastro da rádio até uma estaca a 7 m do pé dele. Debinha apostou: 25 − 7 = 18 m de mastro. **Confere?**',
        ],
        fig: desenho(
          640,
          194,
          'À esquerda, o mastro, o chão de 7 metros e o cabo de 25 metros. À direita, um quadrado de lado a mais b com quatro cópias do triângulo e um quadrado de lado c no meio',
          (() => {
            const [pe, alto, estaca]: Ponto[] = [
              [70, 172],
              [70, 172 - 24 * 6.5],
              [70 + 7 * 6.5, 172],
            ]
            return (
              traco(
                [
                  [30, 172],
                  [150, 172],
                ],
                { e: 2, b: 'cinza' },
              ) +
              angulo(pe!, alto!, estaca!, '', { reto: true, r: 20 }) +
              traco([pe!, alto!], { e: 6 }) +
              traco([alto!, estaca!], { e: 3, b: 'coral' }) +
              circ(...estaca!, 4, { c: 'noite' }) +
              txt(58, 100, '?', { t: 22, a: 'end' }) +
              txt(104, 92, '25 m', { t: 18, a: 'start', c: 'coral' }) +
              txt(93, 192, '7 m', { t: 18 })
            )
          })(),
          quadradoDePitagoras(216, 24, 50, 112),
          ...['(a + b)^{2} = c^{2} + 4 × ab ÷ 2', 'a^{2} + 2ab + b^{2} = c^{2} + 2ab'].map((s, i) =>
            txt(520, 74 + i * 34, s, { t: 17 }),
          ),
          txt(520, 146, 'a^{2} + b^{2} = c^{2}', { t: 21, c: 'azul' }),
        ),
        depois: [
          'O quadrado de lado a + b tem 4 cópias do triângulo e, no meio, um quadrado de lado c. Escrevendo a área de dois jeitos, o 2ab some dos dois lados: **a^{2} + b^{2} = c^{2}**. No mastro, tire os quadrados: 25^{2} − 7^{2} = 625 − 49 = 576, e 576 = 24^{2}. Ele tem **24 m**, e não 18.',
        ],
      },
      {
        t: 'Tirar os quadrados ou fatorar a diferença',
        antes: [
          'Uma tirolesa tem um cabo de 41 m, e as plataformas ficam a 40 m uma da outra na horizontal. Os lados quase empatam. **O desnível também é quase nada?**',
        ],
        fig: desenho(
          640,
          156,
          'Triângulo retângulo com 40 metros na horizontal e cabo de 41 metros. Ao lado, as duas contas do quadrado do desnível, que dão 81',
          (() => {
            const [o, longe, alto]: Ponto[] = [
              [40, 122],
              [40 + 40 * 7.8, 122],
              [40, 122 - 9 * 7.8],
            ]
            return (
              poli([o!, longe!, alto!], { c: 'azulClaro', b: 'noite', e: 2.4 }) +
              angulo(o!, longe!, alto!, '', { reto: true, r: 22 }) +
              traco([alto!, longe!], { e: 4, b: 'coral' }) +
              lado(alto!, longe!, '41 m', -18, { t: 18, c: 'coral' }) +
              txt(196, 146, '40 m', { t: 18 }) +
              txt(28, 94, '?', { t: 22, a: 'end' })
            )
          })(),
          quadro(394, 14, 236, ['41^{2} − 40^{2}', '1 681 − 1 600 = 81'], {
            t: 17,
            fundo: 'azulClaro',
          }),
          quadro(394, 88, 236, ['(41 − 40) × (41 + 40)', '1 × 81 = 81'], {
            t: 17,
            fundo: 'amareloClaro',
          }),
        ),
        depois: [
          'O quadrado do desnível é 81: ele mede **9 m**. **Dedé** tirou os quadrados direto. **Debinha** fatorou: c^{2} − a^{2} = (c − a) × (c + a). A conta dela explica o tamanho: c − a é só 1, mas multiplica c + a, que é 81. Por isso, um cateto não é a diferença entre os outros dois lados.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: o terceiro lado do suporte',
      quem: D,
      diz: 'Com barras de 6 e de 8 decímetros, a terceira só pode medir 10.',
      fig: passos(
        'A solução de Dedé em quatro linhas, com a quarta marcada como errada. Ao lado, as barras 6 e 8 com ângulo reto e terceiro lado 10, e com ângulo maior e terceiro lado 12',
        [
          'Dois lados do triângulo medem 6 e 8.',
          '36 + 64 = 100, e 100 = 10^{2}.',
          'O terceiro lado mede 10.',
          'Logo, o terceiro lado é sempre 10.',
        ],
        4,
        (() => {
          const u = 11
          /** Lados 6 e 8 saindo de `v`, com o terceiro lado dado. */
          const barras = (v: Ponto, terceiro: number) => {
            const g = Math.acos((36 + 64 - terceiro ** 2) / (2 * 6 * 8))
            const oito: Ponto = [v[0] + 8 * u, v[1]]
            const seis: Ponto = [v[0] + 6 * u * Math.cos(g), v[1] - 6 * u * Math.sin(g)]
            const reto = terceiro === 10
            return (
              poli([v, oito, seis], { c: reto ? 'azulClaro' : 'coralClaro', b: 'noite', e: 2.2 }) +
              angulo(v, oito, seis, '', { reto, r: reto ? 15 : 17 }) +
              txt(v[0] + 4 * u, v[1] + 19, '8', { t: 17 }) +
              txt((v[0] + seis[0]) / 2 - 9, (v[1] + seis[1]) / 2 + 8, '6', { t: 17, a: 'end' }) +
              txt((oito[0] + seis[0]) / 2 + 12, (oito[1] + seis[1]) / 2 - 8, terceiro, {
                t: 17,
                c: reto ? 'noite' : 'coral',
              })
            )
          }
          return barras([402, 104], 10) + barras([544, 104], 12)
        })(),
        360,
      ),
      p: [
        'Abra mais o ângulo entre as barras, e o terceiro lado pode medir 12. A linha 2 usou, sem dizer, um **ângulo reto** entre os lados 6 e 8. Só nesse caso o terceiro lado mede 10.',
        'Sem essa condição, ele pode ter qualquer medida entre 8 − 6 = 2 e 8 + 6 = 14.',
      ],
    },
    lembre: 'Pitágoras pede **ângulo reto**. Somam-se os quadrados dos lados, e não os lados.',
    vez: [
      {
        p: 'Os catetos de um triângulo retângulo medem 20 cm e 21 cm. Quanto mede a hipotenusa?',
        r: '20^{2} + 21^{2} = 400 + 441 = 841, e 841 = 29^{2}. A hipotenusa mede **29 cm**.',
      },
      {
        p: 'Uma rampa reta de 61 dm cobre 60 dm na horizontal. Que altura ela sobe? Use a diferença de quadrados.',
        linhas: 2,
        r: 'O quadrado da altura é 61^{2} − 60^{2} = (61 − 60) × (61 + 60) = 121, e 121 = 11^{2}. Ela sobe **11 dm**.',
      },
      {
        p: 'Um triângulo retângulo tem catetos a e b e hipotenusa c. Prove que c é sempre menor que a + b.',
        linhas: 4,
        onde: 'Prova:',
        r: '(a + b)^{2} = a^{2} + b^{2} + 2ab = **c^{2} + 2ab**. Como 2ab é positivo, (a + b)^{2} é maior que c^{2}. Entre números positivos, quem tem o maior quadrado é maior. Logo, a + b > c.',
      },
    ],
    jogo: ['basico', 'O cateto que falta'],
  },
]
