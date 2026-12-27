import type { AulaDoAluno } from '../modelo'
import {
  type Cor,
  certo,
  circ,
  desenho,
  errado,
  linhas,
  malha,
  ret,
  rosto,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { armada, fracao } from '../pecas-avancadas'
import { revisao } from './arquiteto-20-24'

const D = 'dede-arquiteto' as const
const B = 'debinha-arquiteto' as const

/** Canteiro de `a` linhas e `b` colunas, com o tamanho e o contorno embaixo. */
const canteiro = (x: number, base: number, a: number, b: number, l: number, c: Cor) =>
  malha(x, base - a * l, b, a, l, () => c) +
  txt(x + (b * l) / 2, base + 23, `${a} × ${b}`, { t: 18 }) +
  txt(x + (b * l) / 2, base + 45, `cerca ${2 * (a + b)}`, { t: 18, c: 'azul' })

/** Retângulo cortado em quatro: larguras `w`, alturas `h`, os nomes dos lados e o que vai em cada pedaço. */
const quatro = (
  x: number,
  y: number,
  w: [number, number],
  h: [number, number],
  lados: [string, string, string, string],
  dentro: [string, string, string, string],
  cores: [Cor, Cor, Cor, Cor],
  t = 18,
) => {
  const p: [number, number, number, number][] = [
    [x, y, w[0], h[0]],
    [x + w[0], y, w[1], h[0]],
    [x, y + h[0], w[0], h[1]],
    [x + w[0], y + h[0], w[1], h[1]],
  ]
  return (
    p
      .map(
        ([a, b, l, k], i) =>
          ret(a, b, l, k, { c: cores[i], b: 'noite', e: 2 }) +
          (dentro[i]
            ? txt(a + l / 2, b + k / 2 + Math.min(t, k * 0.95) * 0.36, dentro[i]!, {
                t: Math.min(t, k * 0.95),
              })
            : ''),
      )
      .join('') +
    txt(x + w[0] / 2, y - 9, lados[0], { t: 19, c: 'azul' }) +
    txt(x + w[0] + w[1] / 2, y - 9, lados[1], { t: 19, c: 'azul' }) +
    txt(x - 10, y + h[0] / 2 + 7, lados[2], { t: 19, c: 'azul', a: 'end' }) +
    txt(x - 10, y + h[0] + h[1] / 2 + 7, lados[3], { t: 19, c: 'azul', a: 'end' })
  )
}

/** Uma linha da conta armada, com os algarismos alinhados pela direita. */
const digitos = (x: number, y: number, s: string, c: Cor = 'noite') =>
  [...s].map((a, i) => txt(x - (s.length - 1 - i) * 20, y, a, { t: 27, c })).join('')

/** Parafuso visto de cima; sem `cheio`, o lugar está vazio. */
const parafuso = (x: number, y: number, cheio: boolean) =>
  circ(x, y, 13, {
    c: cheio ? 'amarelo' : undefined,
    b: cheio ? 'noite' : 'cinza',
    e: 2,
    tracejado: !cheio,
  }) +
  (cheio
    ? traco(
        [
          [x - 7, y],
          [x + 7, y],
        ],
        { e: 3 },
      )
    : '')

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Como saber que não existe uma escolha melhor',
    assunto: 'Máximo e mínimo',
    ideia:
      'Para provar que uma escolha é a melhor, compare **todas** as possibilidades. A lista em ordem, sem pular nada, mostra que não falta nenhuma.',
    partes: [
      {
        t: 'A cerca do canteiro',
        antes: [
          'Dedé e Debinha montam um canteiro retangular com 36 placas de 1 m por 1 m e põem cerca em volta. **Qual formato gasta menos cerca?**',
        ],
        fig: desenho(
          640,
          178,
          'Os cinco canteiros de 36 placas: 1 por 36, com cerca 74; 2 por 18, com 40; 3 por 12, com 30; 4 por 9, com 26; e 6 por 6, com 24',
          malha(20, 10, 36, 1, 10, () => 'azulClaro'),
          txt(396, 21, '1 × 36', { t: 18, a: 'start' }),
          txt(470, 21, 'cerca 74', { t: 18, a: 'start', c: 'azul' }),
          canteiro(20, 122, 2, 18, 10, 'azulClaro'),
          canteiro(232, 122, 3, 12, 10, 'azulClaro'),
          canteiro(386, 122, 4, 9, 10, 'azulClaro'),
          canteiro(520, 122, 6, 6, 10, 'verdeClaro'),
          certo(606, 92),
        ),
        depois: [
          'A cerca é o contorno: **P = 2 × (a + b)**, com a linhas e b colunas. Liste em ordem: 1, 2, 3, 4 e 6 linhas (com 5 não fecha). Depois do 6, os pares se repetem, girados. A lista está completa: o **6 × 6**, com 24 m, é o melhor. Vale para lados inteiros.',
        ],
      },
      {
        t: 'Até onde testar',
        antes: [
          'Helena pediu todos os retângulos de 32 quadradinhos, com lados inteiros. **Até quantas linhas é preciso testar?**',
        ],
        fig: desenho(
          640,
          160,
          'Dedé testou de 1 a 32 linhas, e fecham 1, 2, 4, 8, 16 e 32. Debinha testou de 1 a 5 linhas e parou no 6, porque 6 vezes 6 é 36, mais que 32',
          rosto(D, 32, 34, 26),
          tabela(
            68,
            8,
            Array.from({ length: 8 }, () => 31),
            Array.from({ length: 4 }, (_, l) => Array.from({ length: 8 }, (_, c) => l * 8 + c + 1)),
            { h: 28, t: 16, marca: (l, c) => (32 % (l * 8 + c + 1) ? 'papel' : 'verdeClaro') },
          ),
          txt(192, 148, '32 testes', { t: 18, c: 'cinza' }),
          rosto(B, 358, 34, 26),
          tabela(
            394,
            8,
            [76, 32, 32, 32, 32, 32],
            [
              ['linhas', 1, 2, 3, 4, 5],
              ['colunas', 32, 16, '', 8, ''],
            ],
            {
              h: 38,
              t: 17,
              marca: (_, c) => (!c ? 'azulClaro' : [1, 2, 4].includes(c) ? 'verdeClaro' : 'papel'),
            },
          ),
          errado(550, 65, 9),
          errado(614, 65, 9),
          linhas(512, 116, ['com 6 linhas: 6 × 6 = 36,', 'e 36 já passa de 32'], {
            t: 18,
            c: 'coral',
          }),
        ),
        depois: [
          '**Dedé** testou de 1 a 32 e achou 1 × 32, 2 × 16 e 4 × 8, cada um em duas posições. **Debinha** parou no 6: dali em diante haveria mais linhas do que colunas, e esse retângulo já está na lista, girado. A lista curta também é completa, porque há um motivo para parar.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: a lista pulou linhas',
      quem: D,
      diz: 'Testei 1, 2 e 4 linhas. O menor contorno é 26.',
      fig: revisao(
        ['Com 36 placas, qual é o menor contorno de um canteiro retangular?'],
        ['1 × 36: contorno 74.', '2 × 18: contorno 40.', '4 × 9: contorno 26.', 'O menor é 26.'],
        { errada: 4, nova: 'Faltaram 3 × 12, com 30, e 6 × 6, com 24. O menor é 24.', t: 15 },
      ),
      p: [
        'As três contas estão certas, mas “o menor” fala de **todos** os canteiros, e a lista pulou o 3 e o 6. Um exemplo bom não prova que não há melhor. Antes de escolher, pergunte: por que não falta nenhum?',
      ],
    },
    lembre: 'Liste **em ordem, sem pular**, e diga por que a lista pode parar.',
    vez: [
      {
        p: 'Liste todos os retângulos de 24 quadradinhos, com lados inteiros. Qual tem o menor contorno?',
        linhas: 2,
        r: '1 × 24: 50. 2 × 12: 28. 3 × 8: 22. 4 × 6: 20. Com 5 não fecha, e depois os pares se repetem. O menor é o **4 × 6**, com 20.',
      },
      {
        p: 'Dois números inteiros positivos têm produto 40. Qual é a menor soma possível? Até que número é preciso testar?',
        linhas: 2,
        r: '1 e 40, 2 e 20, 4 e 10, 5 e 8: as somas são 41, 22, 14 e 13. A menor é **13**. Basta testar **até 6**, porque 7 × 7 = 49 já passa de 40.',
      },
      {
        p: 'Um retângulo de lados inteiros tem contorno 20. Dedé diz que a maior área possível é 25. Ele está certo? Justifique.',
        linhas: 2,
        onde: 'Justificativa:',
        r: '**Sim.** Os dois lados somam 10. A lista completa é 1 × 9, 2 × 8, 3 × 7, 4 × 6 e 5 × 5, com áreas 9, 16, 21, 24 e 25.',
      },
    ],
    jogo: ['avancado', 'Doze quadradinhos, quantos retângulos?'],
  },
  {
    titulo: 'Somar e subtrair entendendo as trocas',
    assunto: 'Subtração',
    ideia:
      'Quando falta em uma ordem, troque 1 da ordem da **esquerda** por 10. Com zeros no meio, a troca desce em cadeia, uma ordem por vez.',
    partes: [
      {
        t: 'A troca que desce em cadeia',
        antes: [
          'O grêmio tinha R$ 5 003 e pagou R$ 1 847 pelo som da festa. Nas unidades, 3 − 7 não dá. **Como trocar, se há zeros no meio?**',
        ],
        fig: desenho(
          640,
          176,
          'Quadro de milhar, centena, dezena e unidade. 5, 0, 0, 3 vira 4, 10, 0, 3; depois 4, 9, 10, 3; depois 4, 9, 9, 13. Ao lado, tirando 1, 8, 4, 7, sobram 3, 1, 5, 6',
          tabela(
            12,
            8,
            [44, 44, 44, 44],
            [
              ['M', 'C', 'D', 'U'],
              [5, 0, 0, 3],
              [4, 10, 0, 3],
              [4, 9, 10, 3],
              [4, 9, 9, 13],
            ],
            {
              h: 32,
              t: 20,
              marca: (l, c) =>
                l > 1 && c === l - 1 ? 'amarelo' : l > 1 && c === l - 2 ? 'amareloClaro' : null,
            },
          ),
          ['1 milhar = 10 centenas', '1 centena = 10 dezenas', '1 dezena = 10 unidades']
            .map((x, i) => txt(200, 93 + i * 32, x, { t: 15, a: 'start', c: 'cinza' }))
            .join(''),
          seta(378, 104, 408, 104, { b: 'noite' }),
          tabela(
            442,
            24,
            [46, 46, 46, 46],
            [
              ['M', 'C', 'D', 'U'],
              [4, 9, 9, 13],
              [1, 8, 4, 7],
              [3, 1, 5, 6],
            ],
            { h: 34, t: 20, marca: (l) => (l === 3 ? 'verdeClaro' : null) },
          ),
          txt(426, 116, '−', { t: 24 }),
          txt(426, 150, '=', { t: 24 }),
        ),
        depois: [
          'Não há dezena nem centena para trocar: a troca começa no milhar. O valor é o mesmo: 4 000 + 900 + 90 + 13 = 5 003. Agora cada ordem tira a sua: 13 − 7 = 6, 9 − 4 = 5, 9 − 8 = 1 e 4 − 1 = 3. Sobraram **R$ 3 156**. Confira somando: 3 156 + 1 847 = 5 003.',
        ],
      },
      {
        t: 'Trocar ou deslocar',
        antes: ['A conta do quadro é 8 002 − 3 575. **Dá para fazer sem nenhuma troca?**'],
        fig: desenho(
          640,
          160,
          'À esquerda, a conta armada 8 002 menos 3 575, que dá 4 427. À direita, a distância de 3 575 a 8 002 é igual à distância de 3 572 a 7 999, porque os dois números andaram 3',
          rosto(D, 34, 34, 26),
          armada(186, 50, '−', ['8002', '3575', '4427'], { t: 30 }),
          traco(
            [
              [238, 8],
              [238, 152],
            ],
            { e: 2, b: 'linha' },
          ),
          rosto(B, 276, 34, 26),
          ret(362, 34, 220, 26, { c: 'azulClaro', b: 'noite', e: 2 }),
          txt(472, 54, 'distância 4 427', { t: 18 }),
          txt(362, 24, '3 575', { t: 18 }),
          txt(582, 24, '8 002', { t: 18 }),
          ret(330, 98, 220, 26, { c: 'verdeClaro', b: 'noite', e: 2 }),
          txt(440, 118, 'distância 4 427', { t: 18 }),
          txt(330, 146, '3 572', { t: 18 }),
          txt(550, 146, '7 999', { t: 18 }),
          seta(360, 64, 332, 94, { b: 'coral' }),
          txt(366, 86, '− 3', { t: 18, c: 'coral', a: 'start' }),
          seta(580, 64, 552, 94, { b: 'coral' }),
          txt(586, 86, '− 3', { t: 18, c: 'coral', a: 'start' }),
        ),
        depois: [
          '**Dedé** trocou em cadeia: **4 427**. **Debinha** tirou 3 dos dois números e fez 7 999 − 3 572, sem troca. A diferença é a **distância** entre os números: se os dois andam o mesmo tanto para o mesmo lado, ela não muda. As trocas valem para qualquer conta; o deslocamento é rápido quando há zeros.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: menor do maior, não',
      quem: B,
      diz: '3 menos 7 não dá, então faço 7 menos 3. Deu 4 844.',
      fig: revisao(
        ['Quanto é 5 003 − 1 847?'],
        [
          'Unidades: 7 − 3 = 4.',
          'Dezenas: 4 − 0 = 4. Centenas: 8 − 0 = 8.',
          'Milhares: 5 − 1 = 4.',
          'Resposta: 4 844.',
        ],
        { errada: 1, nova: 'Unidades: troco em cadeia, e 13 − 7 = 6.', t: 15 },
      ),
      p: [
        'O 3 é do que havia, e o 7, do que saiu: inverter os dois muda a conta. A soma mostra o erro: 4 844 + 1 847 = 6 691, e não 5 003. Quando falta, **troque** com a ordem da esquerda; não vire a conta.',
      ],
    },
    lembre: 'Faltou? Troque com a esquerda. Confira: **resultado + o que saiu = o que havia**.',
    vez: [
      {
        p: 'Faça 7 002 − 2 458 com trocas em cadeia. Confira somando.',
        linhas: 2,
        r: '7 002 vira 6 milhares, 9 centenas, 9 dezenas e 12 unidades. O resultado é **4 544**. Confira: 4 544 + 2 458 = 7 002.',
      },
      {
        p: 'Tire 1 dos dois números de 5 000 − 1 263 e calcule sem nenhuma troca.',
        r: '4 999 − 1 262 = **3 737**. A distância entre os números é a mesma.',
      },
      {
        p: 'Dedé somou 2 ao primeiro número de uma subtração e tirou 2 do segundo. A diferença continua a mesma? Justifique.',
        linhas: 3,
        onde: 'Justificativa:',
        r: '**Não.** Os números andaram para lados opostos, e a distância cresceu **4**: (a + 2) − (b − 2) = a − b + 4. Exemplo: 10 − 6 = 4, e 12 − 4 = 8.',
      },
    ],
    jogo: ['avancado', 'Inverter, subtrair e comparar'],
  },
  {
    titulo: 'Multiplicação pela decomposição dos fatores',
    assunto: 'Multiplicação',
    ideia:
      'Abra cada fator em partes. **Cada parte** de um fator multiplica **cada parte** do outro. Com duas partes em cada um, são quatro produtos.',
    partes: [
      {
        t: 'Os dois pedaços que sumiram',
        antes: [
          'O mapa do jogo tem 43 blocos de largura e 12 de altura. Dedé somou 40 × 10 e 3 × 2, e deu 406. **Que blocos faltaram?**',
        ],
        fig: desenho(
          640,
          152,
          'Retângulo de 43 por 12, em escala, cortado em quatro pedaços: 400, 30, 80 e 6. Ao lado, os quatro produtos, que somam 516',
          quatro(
            44,
            30,
            [344, 27],
            [86, 20],
            ['40', '3', '10', '2'],
            ['400', '30', '80', '6'],
            ['azulClaro', 'amarelo', 'amarelo', 'azulClaro'],
            19,
          ),
          ['40 × 10 = 400', '40 × 2 = 80', '3 × 10 = 30', '3 × 2 = 6']
            .map((s, i) =>
              txt(470, 22 + i * 27, s, { t: 19, a: 'start', c: i % 3 ? '#8a6500' : 'noite' }),
            )
            .join(''),
          traco(
            [
              [470, 114],
              [612, 114],
            ],
            { e: 2.4 },
          ),
          txt(470, 140, 'total: 516', { t: 21, a: 'start', c: 'azul' }),
        ),
        depois: [
          'Cada parte da largura encontra cada parte da altura. Faltaram os dois pedaços amarelos: 80 + 30 = 110, e 406 + 110 = **516**. Em letras, **(a + b)(c + d) = ac + ad + bc + bd**. Se os fatores são iguais, os do meio também são: 13 × 13 = 100 + 30 + 30 + 9 = 169.',
        ],
      },
      {
        t: 'A conta armada e as quatro áreas',
        antes: ['A conta do quadro é 45 × 32. **Onde estão os quatro pedaços na conta armada?**'],
        fig: desenho(
          640,
          184,
          'À esquerda, a conta armada 45 vezes 32: 90, mais 1 350, igual a 1 440. À direita, o retângulo de 40 mais 5 por 30 mais 2, com os pedaços 1 200, 150, 80 e 10',
          rosto(D, 34, 34, 26),
          digitos(150, 30, '45'),
          digitos(150, 60, '32'),
          txt(104, 60, '×', { t: 25 }),
          traco(
            [
              [84, 70],
              [166, 70],
            ],
            { e: 2.4 },
          ),
          digitos(150, 98, '90', '#8a6500'),
          digitos(150, 130, '1350', 'azul'),
          txt(66, 130, '+', { t: 25 }),
          traco(
            [
              [58, 140],
              [166, 140],
            ],
            { e: 2.4 },
          ),
          digitos(150, 170, '1440'),
          txt(182, 97, '45 × 2', { t: 17, a: 'start', c: '#8a6500' }),
          txt(182, 129, '45 × 30', { t: 17, a: 'start', c: 'azul' }),
          traco(
            [
              [276, 8],
              [276, 176],
            ],
            { e: 2, b: 'linha' },
          ),
          rosto(B, 316, 34, 26),
          quatro(
            394,
            30,
            [150, 66],
            [80, 40],
            ['40', '5', '30', '2'],
            ['1 200', '150', '80', '10'],
            ['azulClaro', 'azulClaro', 'amareloClaro', 'amareloClaro'],
            20,
          ),
          txt(502, 176, '(fora de escala)', { t: 15, c: 'cinza' }),
        ),
        depois: [
          '**Dedé** fez 45 × 2 = 90 e 45 × 30 = 1 350: o 3 vale 3 dezenas, e sem o zero daria só 135. **Debinha** somou as áreas: 1 200 + 150 + 80 + 10 = **1 440**. Cada linha da conta junta dois pedaços da mesma cor: 90 = 80 + 10 e 1 350 = 1 200 + 150. A conta é curta; o retângulo serve também com letras.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: quatro pedaços, não dois',
      quem: D,
      diz: 'Multipliquei as partes: 400 e 6. O mapa tem 406 blocos.',
      fig: revisao(
        ['O mapa tem 43 blocos de largura e 12 de altura. Quantos blocos ao todo?'],
        ['43 = 40 + 3 e 12 = 10 + 2.', '40 × 10 = 400 e 3 × 2 = 6.', '400 + 6 = 406.'],
        {
          errada: 2,
          nova: 'São quatro: 400, 80, 30 e 6.',
          w: 424,
          ao: (y) =>
            quatro(
              488,
              y + 28,
              [76, 40],
              [54, 34],
              ['40', '3', '10', '2'],
              ['400', '?', '?', '6'],
              ['azulClaro', 'coralClaro', 'coralClaro', 'azulClaro'],
              17,
            ),
        },
      ),
      p: [
        'Uma estimativa acusa o erro: 43 × 12 é mais que 40 × 12 = 480, e 406 é menos. Faltaram 40 × 2 e 3 × 10, os dois pedaços com “?”. Desenhe o retângulo e escreva um produto em **cada** pedaço.',
      ],
    },
    lembre: 'Duas partes em cada fator: **quatro produtos**. Estime para conferir.',
    vez: [
      {
        p: 'Calcule 24 × 36 com quatro produtos: abra em 20 + 4 e 30 + 6.',
        r: '600 + 120 + 120 + 24 = **864**.',
      },
      {
        p: 'Escreva a área do retângulo inteiro como a soma dos quatro pedaços. Junte os termos parecidos.',
        fig: desenho(
          600,
          116,
          'Retângulo cortado em quatro, com largura x mais 6 e altura x mais 4',
          quatro(
            228,
            26,
            [92, 60],
            [50, 34],
            ['x', '6', 'x', '4'],
            ['', '', '', ''],
            ['papel', 'papel', 'papel', 'papel'],
          ),
        ),
        r: 'Os pedaços são x^{2}, 6x, 4x e 24. A área é **x^{2} + 10x + 24**.',
      },
      {
        p: 'Debinha escreveu (a + b)^{2} = a^{2} + b^{2}. Teste com a = 2 e b = 5. A regra vale? O que faltou? Justifique.',
        linhas: 2,
        onde: 'Justificativa:',
        r: '**Não vale**: (2 + 5)^{2} = 49, e 4 + 25 = 29. Faltaram os dois pedaços do meio, ab e ab: 10 + 10 = 20, e 29 + 20 = 49.',
      },
    ],
    jogo: ['basico', 'Faltou o termo do meio'],
  },
  {
    titulo: 'Dividir em etapas e interpretar o resto',
    assunto: 'Divisão',
    ideia:
      'Divida em etapas: grupos de 100, de 10 e de 1. Se um tamanho não cabe, a etapa vale **0**, e esse zero fica no quociente.',
    partes: [
      {
        t: 'O zero do quociente',
        antes: [
          'Chegaram 1 850 parafusos, e cada kit leva 6. **Quantos kits completos dá para montar? Quantos parafusos sobram?**',
        ],
        fig: desenho(
          640,
          160,
          'Tabela das etapas: 3 grupos de 100 kits usam 1 800, e restam 50; nenhum grupo de 10 kits cabe; 8 kits usam 48, e restam 2. Ao lado, os algarismos 3, 0 e 8 formam 308',
          tabela(
            12,
            10,
            [124, 86, 104, 92],
            [
              ['grupos', 'cabem', 'usam', 'restam'],
              ['de 100 kits', 3, '1 800', 50],
              ['de 10 kits', 0, 0, 50],
              ['de 1 kit', 8, 48, 2],
            ],
            {
              h: 35,
              t: 18,
              marca: (l, c) =>
                l && c === 1
                  ? l === 2
                    ? 'amarelo'
                    : 'verdeClaro'
                  : l === 3 && c === 3
                    ? 'coralClaro'
                    : null,
            },
          ),
          seta(426, 80, 460, 80, { b: 'noite' }),
          ...(['3', '0', '8'] as const).map(
            (n, i) =>
              txt(496 + i * 50, 36, 'CDU'[i]!, { t: 17, c: 'cinza' }) +
              ret(474 + i * 50, 46, 46, 58, {
                c: i === 1 ? 'amarelo' : 'verdeClaro',
                b: 'noite',
                e: 2,
                r: 6,
              }) +
              txt(497 + i * 50, 87, n, { t: 32 }),
          ),
          txt(547, 136, '308 kits, sobram 2', { t: 18 }),
        ),
        depois: [
          'Dez kits pediriam 60 parafusos, e só restam 50: a etapa vale **0**. Esse zero guarda o lugar da dezena; sem ele, 308 viraria 38. Em letras, **a = b × q + r**, com o resto r menor que o divisor b. Aqui, 1 850 = 6 × 308 + 2: são **308 kits**, e sobram **2** parafusos.',
        ],
      },
      {
        t: 'O que a calculadora esconde',
        antes: [
          'Na calculadora, 1 850 ÷ 6 dá 308,333… Onde está o resto 2? **O que quer dizer o 0,333…?**',
        ],
        fig: desenho(
          640,
          150,
          'Calculadora com 308,333. São 308 kits cheios, que usam 1 848 parafusos, e um kit com 2 dos 6 lugares ocupados',
          ret(14, 6, 146, 138, { c: 'cinza', b: 'noite', e: 2.4, r: 12 }),
          ret(26, 18, 122, 38, { c: 'verdeClaro', b: 'noite', e: 2, r: 5 }),
          txt(140, 45, '308,333…', { t: 21, a: 'end' }),
          ...Array.from({ length: 12 }, (_, i) =>
            ret(28 + (i % 4) * 30, 66 + Math.floor(i / 4) * 25, 25, 19, { c: 'papel', r: 4 }),
          ),
          txt(186, 50, '308', { t: 26, a: 'start', c: 'azul' }),
          txt(238, 50, 'kits cheios', { t: 18, a: 'start' }),
          txt(186, 78, '6 × 308 = 1 848', { t: 19, a: 'start' }),
          txt(186, 110, '1 850 − 1 848 = 2', { t: 19, a: 'start', c: '#8a6500' }),
          traco(
            [
              [372, 10],
              [372, 140],
            ],
            { e: 2, b: 'linha' },
          ),
          ret(394, 20, 118, 82, { c: 'papel', b: 'noite', e: 2, r: 8 }),
          ...Array.from({ length: 6 }, (_, i) =>
            parafuso(418 + (i % 3) * 35, 43 + Math.floor(i / 3) * 36, i < 2),
          ),
          txt(453, 128, 'kit de 6', { t: 17, c: 'cinza' }),
          fracao(548, 60, 2, 6, { t: 22 }),
          txt(566, 67, '= 0,333…', { t: 18, a: 'start' }),
        ),
        depois: [
          '**Debinha** multiplicou de volta: 6 × 308 = 1 848, e faltam 2 para 1 850. O 0,333… é um pedaço de **kit**: {{2|6}} de 6 parafusos são 2, e não 3. **Dedé** viu o mesmo 2 nas etapas. A pergunta decide: kits completos, **308**; para nenhum parafuso ficar de fora, **309**.',
        ],
      },
    ],
    engano: {
      t: 'Revisão com critério: multiplique de volta',
      quem: B,
      diz: 'Grupos de 10 não cabem: pulo essa etapa. São 38 kits.',
      fig: revisao(
        ['São 1 850 parafusos, e cada kit leva 6. Quantos kits completos?'],
        [
          '300 kits usam 1 800. Restam 50.',
          '10 kits usam 60: não cabe. Pulo.',
          '8 kits usam 48. Restam 2.',
          'Resposta: 38 kits, e sobram 2.',
        ],
        { errada: 4, nova: 'Resposta: 300 + 0 + 8 = 308 kits, e sobram 2.', t: 15 },
      ),
      p: [
        'As contas das etapas estão certas; o erro foi juntar 3 e 8 como 38. Multiplique de volta: 6 × 38 = 228, muito longe de 1 850. Quando um tamanho de grupo não cabe, escreva **0** no lugar dele.',
      ],
    },
    lembre: 'Etapa que não cabe vale **0**. Confira: divisor × quociente + resto = total.',
    vez: [
      {
        p: 'Divida 3 245 por 8. Qual é o quociente? E o resto?',
        linhas: 2,
        r: '400 grupos de 8 são 3 200, e restam 45. Grupos de 10 não cabem: 0. Mais 5 grupos são 40. Quociente **405**, resto **5**.',
      },
      {
        p: 'Numa divisão por 12, o quociente é 205, e o resto é o maior possível. Que número foi dividido?',
        linhas: 2,
        r: 'O resto é menor que 12, então o maior é 11. O número é 12 × 205 + 11 = 2 460 + 11 = **2 471**.',
      },
      {
        p: 'Dedé dividiu um número inteiro por 8, viu 52,75 na calculadora e disse: “O resto é 75.” Ele está certo? Justifique.',
        linhas: 2,
        onde: 'Justificativa:',
        r: '**Não.** O resto é menor que 8. O 0,75 é um pedaço do grupo de 8: 0,75 × 8 = **6**. O número é 8 × 52 + 6 = 422.',
      },
    ],
    jogo: ['basico', 'O 47 não fecha com seis'],
  },
]
