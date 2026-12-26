import type { AulaDoAluno } from '../modelo'
import {
  barra,
  type Cor,
  caminho,
  cartao,
  certo,
  circ,
  desenho,
  errado,
  malha,
  ret,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { alturaDaSolucao, armada, quadro, solucao } from '../pecas-avancadas'

const DEDE = 'dede-visionario' as const
const DEBINHA = 'debinha-visionario' as const
/** Fórmula que não quebra no meio da linha. */
const j = (s: string) => s.replaceAll(' ', '\u00a0')
const NOITE = { b: 'noite', e: 2 } as const

/** Arco sem ponta, com o topo `h` acima de `y`. */
const arco = (x1: number, x2: number, y: number, h: number, c: Cor = 'azul') =>
  caminho(`M${x1} ${y} Q${(x1 + x2) / 2} ${y - 2 * h} ${x2} ${y}`, { b: c, e: 2.4 })
/** Dias da semana em cartões, a partir do dado. */
const semana = (
  x: number,
  y: number,
  dias: string[],
  w: number,
  h: number,
  pinta: (i: number) => Cor,
) => dias.map((d, i) => cartao(x + i * (w + 8), y, d, { w, h, t: 18, c: pinta(i) })).join('')
/** Riscos e algarismos novos por cima da linha de cima da conta armada, nas casas dadas. */
const trocas = (x: number, y: number, t: number, n: number, casas: [number, string][]) =>
  casas.map(([i, s]) => {
    const cx = x - (n - 1 - i) * t * 0.72
    return (
      traco(
        [
          [cx - t * 0.28, y + 1],
          [cx + t * 0.28, y - t * 0.7],
        ],
        { b: 'coral', e: 2.4 },
      ) + txt(cx, y - t * 0.95, s, { t: t * 0.58, c: 'coral' })
    )
  })
/** Retângulo cortado em quatro áreas, com as medidas em cima e do lado. */
const areas = (
  x: number,
  y: number,
  [w1, w2]: [number, number],
  [h1, h2]: [number, number],
  [a, b, c, d]: [string, string, string, string],
  cores: [Cor, Cor, Cor, Cor],
) => {
  const casa = (cx: number, cy: number, w: number, h: number, cor: Cor) =>
    ret(cx, cy, w, h, { c: cor, ...NOITE })
  return (
    casa(x, y, w1, h1, cores[0]) +
    casa(x + w1, y, w2, h1, cores[1]) +
    casa(x, y + h1, w1, h2, cores[2]) +
    casa(x + w1, y + h1, w2, h2, cores[3]) +
    txt(x + w1 / 2, y - 8, a, { t: 18 }) +
    txt(x + w1 + w2 / 2, y - 8, b, { t: 18 }) +
    txt(x - 10, y + h1 / 2 + 6, c, { t: 18, a: 'end' }) +
    txt(x - 10, y + h1 + h2 / 2 + 6, d, { t: 18, a: 'end' })
  )
}
/** Grade 3 por 3 com o que vai em cada casa. */
const grade = (x: number, y: number, l: number, casas: string[], pinta: (i: number) => Cor) =>
  casas
    .map(
      (s, i) =>
        ret(x + (i % 3) * l, y + Math.floor(i / 3) * l, l, l, { c: pinta(i), ...NOITE }) +
        (s
          ? txt(x + (i % 3) * l + l / 2, y + Math.floor(i / 3) * l + l / 2 + l * 0.15, s, {
              t: l * 0.42,
            })
          : ''),
    )
    .join('')

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Semanas, meses e intervalos de tempo',
    assunto: 'Tempo',
    ideia:
      'Semanas inteiras não mudam o dia da semana: divida os dias por 7 e ande só o **resto**. No relógio é igual, com **60 minutos** no lugar de 7 dias.',
    partes: [
      {
        t: 'Daqui a 100 dias',
        antes: [
          'Hoje é sábado, e faltam 100 dias para o simulado. **Em que dia da semana ele cai?**',
        ],
        fig: desenho(
          640,
          178,
          'Os sete dias da semana em fila, de sábado a sexta. Sete dias voltam ao sábado; os 2 dias que sobram andam até segunda',
          quadro(330, 4, 292, ['100 = 7 × 14 + 2'], { t: 21, fundo: 'papel' }),
          semana(14, 82, ['sáb', 'dom', 'seg', 'ter', 'qua', 'qui', 'sex'], 80, 44, (i) =>
            i === 0 ? 'azulClaro' : i === 2 ? 'amarelo' : 'papel',
          ),
          seta(56, 76, 138, 76, { curva: 16, b: 'coral' }),
          seta(144, 76, 226, 76, { curva: 16, b: 'coral' }),
          txt(97, 48, '+ 1', { t: 18, c: 'coral' }),
          txt(185, 48, '+ 1', { t: 18, c: 'coral' }),
          seta(582, 132, 56, 132, { curva: -13 }),
          txt(320, 170, '7 dias depois, sábado de novo', { t: 18, c: 'azul' }),
        ),
        depois: [
          'Cada semana inteira volta ao sábado, então as 14 semanas não mudam nada. Só os 2 dias que sobram andam: **segunda-feira**. Em geral, escreva os dias como n = 7 × q + r, com r de 0 a 6. O dia da semana anda só **r** casas.',
        ],
      },
      {
        t: 'A hora da chegada',
        antes: [
          'O ônibus da excursão sai às 16h38, e a viagem leva 230 minutos. **A que horas ele chega?**',
        ],
        fig: desenho(
          640,
          184,
          'A linha do tempo de 16h38 a 20h28: 22 minutos até as 17h, 3 horas até as 20h e mais 28 minutos. Embaixo, a conta em minutos do dia',
          ret(40, 52, 54, 22, { c: 'amarelo', ...NOITE }),
          ...[0, 1, 2].map((i) => ret(94 + i * 146, 52, 146, 22, { c: 'azulClaro', ...NOITE })),
          ret(532, 52, 68, 22, { c: 'amarelo', ...NOITE }),
          txt(67, 40, '22 min', { t: 17 }),
          txt(313, 40, '3 h', { t: 17 }),
          txt(566, 40, '28 min', { t: 17 }),
          txt(36, 96, '16h38', { t: 17, c: 'azul' }),
          txt(98, 96, '17h', { t: 17 }),
          txt(240, 96, '18h', { t: 17, c: 'cinza' }),
          txt(386, 96, '19h', { t: 17, c: 'cinza' }),
          txt(528, 96, '20h', { t: 17 }),
          txt(604, 96, '20h28', { t: 17, c: 'verde' }),
          quadro(14, 126, 330, ['16 × 60 + 38 + 230 = 1 228 min'], { t: 18, h: 44 }),
          seta(352, 148, 382, 148, { b: 'noite', e: 2.4 }),
          quadro(390, 126, 238, ['1 228 = 60 × 20 + 28'], {
            t: 18,
            h: 44,
            fundo: 'verdeClaro',
          }),
        ),
        depois: [
          '**Debinha** foi até a hora cheia: 22 min. Sobram 208 min, ou 3 h 28 min. **Dedé** contou os minutos do dia e dividiu por 60: o quociente é a hora, e o resto, os minutos. Nos dois, **20h28**. Se a conta passar de 1 440, que é o dia inteiro, tire 1 440.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: um mês depois',
      quem: DEBINHA,
      diz: 'Um mês depois, a mesma data cai no mesmo dia da semana.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 16) + 4,
        'A solução de Debinha em três linhas, com a segunda marcada como errada e reescrita embaixo',
        solucao(
          10,
          2,
          620,
          [
            'Um fevereiro de 28 dias tem 4 semanas certas: 28 = 7 × 4.',
            'Todo mês tem 4 semanas certas.',
            'Então, se 5 de março é sábado, 5 de abril também é.',
          ],
          { t: 16, errada: 2, nova: 'Março tem 31 = 7 × 4 + 3: são 4 semanas e 3 dias.' },
        ),
      ),
      p: [
        'De 5 de março a 5 de abril passam 31 dias, e o dia da semana anda 3 casas: de sábado para **terça-feira**.',
        'A frase vale quando o mês tem um **múltiplo de 7 dias**. Entre 28 e 31, só o 28 serve: é o fevereiro de um ano comum.',
      ],
    },
    lembre: 'Divida por 7 e ande só o **resto**. No relógio, vá primeiro até a **hora cheia**.',
    vez: [
      {
        p: 'Hoje é quinta-feira. Que dia da semana será daqui a 90 dias?',
        r: '90 = 7 × 12 + 6. Ande 6 dias a partir de quinta: **quarta-feira**.',
      },
      {
        p: 'Um filme começa às 22h45 e dura 135 minutos. A que horas ele termina?',
        linhas: 2,
        r: 'Até as 23h são 15 min. Sobram 120 min, ou 2 h: termina à **1h** do dia seguinte. Confira: 1 365 + 135 = 1 500, e 1 500 − 1 440 = 60 min.',
      },
      {
        p: 'Um ano comum tem 365 dias. Prove que, um ano comum depois, a mesma data cai um dia da semana adiante. E depois de dois anos comuns?',
        linhas: 3,
        onde: 'Prova:',
        r: '365 = 7 × 52 + 1. As 52 semanas não mudam o dia, e o resto **1** anda um dia. Em dois anos, 730 = 7 × 104 + 2: a data anda **dois dias**.',
      },
    ],
    jogo: ['basico', 'Segunda-feira mais 45 dias'],
  },
  {
    titulo: 'Como saber que não existe uma escolha melhor',
    assunto: 'Máximos e mínimos',
    ideia:
      'Achar um caso bom não prova que ele é o **melhor**. Para provar, faça a **lista completa** ou mostre um limite que nenhum caso ultrapassa.',
    partes: [
      {
        t: 'Dezesseis placas de grama',
        antes: [
          'O grêmio vai montar um canteiro retangular com 16 placas de 1 m de lado. Dedé passou de 1 × 16 para 2 × 8, gastou menos cerca e parou. **É a menor cerca?**',
        ],
        fig: desenho(
          640,
          180,
          'Três canteiros de 16 placas: 1 por 16, com 34 metros de contorno; 2 por 8, com 20; 4 por 4, com 16. Ao lado, a lista das larguras de 1 a 4',
          malha(8, 8, 16, 1, 19, () => 'azulClaro'),
          malha(8, 46, 8, 2, 19, () => 'azulClaro'),
          malha(8, 100, 4, 4, 19, () => 'verdeClaro'),
          txt(172, 71, '20 m de cerca', { t: 17, a: 'start' }),
          txt(96, 144, '16 m de cerca', { t: 17, a: 'start', c: 'verde' }),
          txt(319, 24, '34 m', { t: 17, a: 'start' }),
          tabela(
            370,
            6,
            [76, 100, 86],
            [
              ['largura', 'canteiro', 'cerca'],
              ['1', '1 × 16', '34 m'],
              ['2', '2 × 8', '20 m'],
              ['3', 'não fecha', ''],
              ['4', '4 × 4', '16 m'],
            ],
            { h: 34, t: 17, marca: (l) => (l === 4 ? 'verdeClaro' : null) },
          ),
        ),
        depois: [
          `Não: 4 × 4 gasta **16 m**. Teste até √{16} = 4: depois, os pares se repetem virados. E há um limite: ${j('a + b − 2√{ab} = (√{a} − √{b})^{2}')}, que nunca é negativo. Então a cerca, 2(a + b), mede pelo menos **4√{ab}** e só empata se ${j('a = b')}.`,
        ],
      },
      {
        t: 'Testar tudo ou parar na raiz',
        antes: [
          'O inventário do jogo de Dedé tem 30 casas, que vão formar um retângulo. **Que retângulos existem?**',
        ],
        fig: desenho(
          640,
          176,
          'Os números de 1 a 30 em fila. Arcos ligam 1 a 30, 2 a 15, 3 a 10 e 5 a 6. Uma linha tracejada passa entre 5 e 6, na raiz de 30',
          arco(20, 620, 104, 50),
          arco(40, 320, 104, 32),
          arco(60, 220, 104, 18),
          arco(100, 120, 104, 7),
          ...Array.from({ length: 30 }, (_, i) => {
            const n = i + 1
            return (
              ret(10 + i * 20.5, 108, 20.5, 30, {
                c: 30 % n ? 'papel' : n < 6 ? 'amarelo' : 'azulClaro',
                b: 'cinza',
                e: 1.4,
              }) + txt(20.25 + i * 20.5, 128, n, { t: 13.5 })
            )
          }),
          traco(
            [
              [112.5, 98],
              [112.5, 150],
            ],
            { b: 'coral', e: 2.6, tracejado: true },
          ),
          txt(112, 170, '√{30}', { t: 19, c: 'coral' }),
          txt(150, 170, 'daqui em diante, cada par já apareceu', { t: 16, a: 'start', c: 'cinza' }),
        ),
        depois: [
          `**Dedé** testou de 1 a 30 e anotou 8, em pé e deitados. **Debinha** parou no 5: se a é o lado menor, ${j('a × a ≤ a × b = 30')}, então ${j('a ≤ √{30}')}, entre 5 e 6. Os pares são 1 × 30, 2 × 15, 3 × 10 e 5 × 6. O corte na raiz **prova** que não falta nenhum.`,
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: mais área, mais cerca?',
      quem: DEDE,
      diz: 'O canteiro de maior área sempre gasta mais cerca.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 16) + 4,
        'A solução de Dedé em três linhas, com a terceira marcada como errada e reescrita embaixo',
        solucao(
          10,
          2,
          620,
          [
            'O 2 × 2 tem área 4 m^{2} e gasta 8 m de cerca.',
            'O 3 × 3 tem área 9 m^{2} e gasta 12 m. Cresceram juntas.',
            'Então o 4 × 4, de 16 m^{2}, gasta mais que o 1 × 9, de 9 m^{2}.',
          ],
          { t: 16, errada: 3, nova: 'O 4 × 4 gasta 16 m, e o 1 × 9 gasta 20 m.' },
        ),
      ),
      p: [
        'O 1 × 9 é comprido e fino, e toda placa dele encosta na cerca. No 4 × 4, as quatro do meio não encostam.',
        'A frase vale quando os dois são **quadrados**: com lado x, a área é x^{2}, a cerca é 4x, e as duas crescem com x.',
      ],
    },
    lembre: 'Melhorar não é provar. **Complete a lista** até a raiz ou ache um limite.',
    vez: [
      {
        p: 'Liste os canteiros retangulares de 36 placas de 1 m de lado. Qual gasta menos cerca?',
        linhas: 2,
        r: '1 × 36, 2 × 18, 3 × 12, 4 × 9 e 6 × 6, com 74, 40, 30, 26 e 24 m. O menor é **6 × 6, com 24 m**.',
      },
      {
        p: 'Um retângulo de lados inteiros tem área 40 cm^{2}. Até que largura é preciso testar? Qual é o menor contorno?',
        linhas: 2,
        r: '√{40} fica entre 6 e 7: teste **até 6**. Servem 1 × 40, 2 × 20, 4 × 10 e 5 × 8. O menor contorno é o de 5 × 8: **26 cm**.',
      },
      {
        p: 'Um retângulo tem 40 m de contorno. Prove que a área dele nunca passa de 100 m^{2}.',
        linhas: 3,
        onde: 'Prova:',
        r: 'O contorno é pelo menos 4√{ab}, então 40 ≥ 4√{ab} e √{ab} ≤ 10. Logo, ab ≤ **100**. O 10 × 10 chega a 100.',
      },
    ],
    jogo: ['intermediario', 'Menor contorno com 12 quadradinhos'],
  },
  {
    titulo: 'Somar e subtrair entendendo as trocas',
    assunto: 'Subtração',
    ideia:
      'Trocar 1 milhar por 10 centenas muda a **escrita** do número, e não o **valor**. A troca desce uma ordem por vez, até chegar onde falta.',
    partes: [
      {
        t: 'O caixa da formatura',
        antes: [
          'O caixa tem R$ 8 004,00, e o salão custa R$ 3 569,00. Nas unidades, 4 − 9 não dá, e as dezenas e as centenas estão vazias. **De onde vem a troca?**',
        ],
        fig: desenho(
          640,
          194,
          'Quadro de milhar, centena, dezena e unidade: 8 0 0 4 vira 7 10 0 4, depois 7 9 10 4 e depois 7 9 9 14. Menos 3 5 6 9, sobra 4 4 3 5',
          tabela(
            8,
            4,
            [172, 58, 58, 58, 58],
            [
              ['', 'M', 'C', 'D', 'U'],
              ['caixa', '8', '0', '0', '4'],
              ['1 M vira 10 C', '7', '10', '0', '4'],
              ['1 C vira 10 D', '7', '9', '10', '4'],
              ['1 D vira 10 U', '7', '9', '9', '14'],
              ['salão', '3', '5', '6', '9'],
              ['sobra', '4', '4', '3', '5'],
            ],
            {
              h: 26,
              t: 17,
              marca: (l, c) =>
                l === 6 ? 'verdeClaro' : l > 1 && l < 5 && c === l ? 'amarelo' : null,
            },
          ),
          txt(528, 24, 'o valor não muda', { t: 17, c: 'azul' }),
          quadro(436, 34, 184, ['7 × 1 000', '+ 9 × 100', '+ 9 × 10', '+ 14', '= 8 004'], {
            t: 19,
            fundo: 'amareloClaro',
          }),
        ),
        depois: [
          'Do milhar, em cadeia: 1 milhar são 10 centenas, 1 centena são 10 dezenas, 1 dezena são 10 unidades. Agora toda ordem tem o bastante, e sobram **R$ 4 435,00**. Dá certo sempre que o número de cima não é menor que o de baixo.',
        ],
      },
      {
        t: 'Trocar em cadeia ou andar os dois juntos',
        antes: ['A conta do treino é 6 000 − 1 837. **Dá para fazer sem nenhuma troca?**'],
        fig: desenho(
          640,
          186,
          'Duas contas armadas: 6 000 menos 1 837, com trocas, e 5 999 menos 1 836, sem trocas. As duas dão 4 163. Ao lado, duas barras do mesmo tamanho, uma deslocada 1 para a esquerda',
          txt(90, 20, 'Debinha', { t: 18 }),
          armada(136, 86, '−', ['6 000', '1 837', '4 163'], { t: 30 }),
          ...trocas(136, 86, 30, 5, [
            [0, '5'],
            [2, '9'],
            [3, '9'],
            [4, '10'],
          ]),
          txt(272, 20, 'Dedé', { t: 18 }),
          armada(318, 86, '−', ['5 999', '1 836', '4 163'], { t: 30 }),
          txt(502, 20, 'a mesma distância', { t: 18, c: 'azul' }),
          txt(418, 52, '1 837', { t: 16 }),
          txt(606, 52, '6 000', { t: 16 }),
          barra(420, 60, 30, [[184, '4 163', 'azulClaro']], { t: 18 }),
          barra(396, 112, 30, [[184, '4 163', 'verdeClaro']], { t: 18 }),
          txt(396, 162, '1 836', { t: 16 }),
          txt(580, 162, '5 999', { t: 16 }),
          seta(420, 92, 398, 109, { b: 'coral', e: 2.6 }),
          seta(604, 92, 582, 109, { b: 'coral', e: 2.6 }),
          txt(620, 110, '− 1', { t: 16, c: 'coral' }),
        ),
        depois: [
          '**Dedé** tirou 1 dos dois números, e as trocas sumiram. A distância não muda quando os dois andam juntos: **a − b = (a − k) − (b − k)**, para qualquer k. **Debinha** trocou em cadeia, o que serve em toda conta. Confira somando: 4 163 + 1 837 = 6 000.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: zero pede troca?',
      quem: DEBINHA,
      diz: 'Se o número de cima termina em zero, as unidades pedem troca.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 16) + 4,
        'A solução de Debinha em três linhas, com a terceira marcada como errada e reescrita embaixo',
        solucao(
          10,
          2,
          620,
          [
            'Em 8 000 − 3 569, as unidades são 0 − 9: pedem troca.',
            'Em 8 000 − 3 560, o de cima também termina em zero.',
            'Então as unidades dessa conta também pedem troca.',
          ],
          { t: 16, errada: 3, nova: 'As unidades são 0 − 0 = 0: não falta nada.' },
        ),
      ),
      p: [
        'Em 8 000 − 3 560 = 4 440, a troca desce do milhar só até as dezenas, para fazer 10 − 6.',
        'A frase vale quando o número de baixo **não termina em zero**: aí o algarismo de baixo é maior que 0, e falta.',
      ],
    },
    lembre: 'A troca muda a escrita, não o número. Confira **somando de volta**.',
    vez: [
      {
        p: 'Calcule 5 002 − 1 748 e confira somando.',
        linhas: 2,
        r: '5 002 vira 4 milhares, 9 centenas, 9 dezenas e 12 unidades. Sobra **3 254**. Confira: 3 254 + 1 748 = 5 002.',
      },
      {
        p: 'Faça 10 000 − 4 628 sem nenhuma troca. Quanto você tirou de cada número?',
        linhas: 2,
        r: 'Tirando **1** de cada um: 9 999 − 4 627 = **5 372**. Confira: 5 372 + 4 628 = 10 000.',
      },
      {
        p: 'Um número tem a dezenas e b unidades, com a maior que b. Tire dele o número escrito ao contrário, com b dezenas e a unidades. Prove que sobra um múltiplo de 9.',
        linhas: 3,
        onde: 'Prova:',
        r: 'Os números valem 10a + b e 10b + a. A diferença é 10a + b − 10b − a = 9a − 9b = **9(a − b)**, múltiplo de 9. Exemplo: 52 − 25 = 27.',
      },
    ],
    jogo: ['avancado', 'Uma centena vira dez dezenas'],
  },
  {
    titulo: 'Multiplicação pela decomposição dos fatores',
    assunto: 'Multiplicação',
    ideia:
      'Corte cada fator em dezenas e unidades. O retângulo vira **quatro pedaços**, e o produto é a soma das **quatro áreas**.',
    partes: [
      {
        t: 'O painel de luzes',
        antes: [
          'Um painel tem 52 colunas e 34 linhas de luzes. Zappy fez só dezena com dezena e unidade com unidade: 50 × 30 + 2 × 4 = 1 508. **Quantas luzes ficaram de fora?**',
        ],
        fig: desenho(
          640,
          186,
          'Retângulo cortado em 50 mais 2 e 30 mais 4. As áreas 1 500 e 8 estão em azul, e as áreas 60 e 200, que ficaram de fora, em coral',
          areas(
            46,
            26,
            [236, 74],
            [102, 48],
            ['50', '2', '30', '4'],
            ['azulClaro', 'coralClaro', 'coralClaro', 'azulClaro'],
          ),
          txt(164, 84, '1 500', { t: 24 }),
          txt(319, 84, '60', { t: 22 }),
          txt(164, 160, '200', { t: 22 }),
          txt(319, 160, '8', { t: 22 }),
          quadro(392, 26, 240, ['Zappy contou', '1 500 + 8 = 1 508'], {
            t: 18,
            fundo: 'azulClaro',
          }),
          quadro(392, 102, 240, ['ficaram de fora', '60 + 200 = 260'], {
            t: 18,
            fundo: 'coralClaro',
          }),
        ),
        depois: [
          `Faltaram 2 × 30 e 50 × 4: **260 luzes**. O total é 1 508 + 260 = **1 768**. Cada parte de um fator multiplica cada parte do outro: **${j('(a + b)(c + d) = ac + ad + bc + bd')}**, para quaisquer números.`,
        ],
      },
      {
        t: 'Duas linhas ou quatro áreas',
        antes: [
          'A arquibancada do festival tem 57 fileiras de 34 lugares. **Quantos ingressos há para vender?**',
        ],
        fig: desenho(
          640,
          186,
          'A conta armada de 57 vezes 34, com as linhas 228 e 1 710 e o total 1 938. Ao lado, o retângulo com as áreas 1 500, 210, 200 e 28',
          ...(
            [
              ['57', 26, 'noite'],
              ['34', 58, 'noite'],
              ['228', 96, 'azul'],
              ['1 710', 130, '#8a6400'],
              ['1 938', 176, 'noite'],
            ] as [string, number, Cor][]
          ).map(([s, y, c]) => txt(134, y, s, { t: 28, a: 'end', c })),
          txt(66, 58, '×', { t: 28 }),
          txt(34, 130, '+', { t: 28 }),
          ...[68, 142].map((y) =>
            traco(
              [
                [24, y],
                [140, y],
              ],
              { e: 2.4 },
            ),
          ),
          txt(152, 94, '57 × 4', { t: 17, a: 'start', c: 'azul' }),
          txt(152, 128, '57 × 30', { t: 17, a: 'start', c: '#8a6400' }),
          areas(
            300,
            26,
            [220, 100],
            [102, 48],
            ['50', '7', '30', '4'],
            ['amareloClaro', 'amareloClaro', 'azulClaro', 'azulClaro'],
          ),
          txt(410, 84, '1 500', { t: 24 }),
          txt(570, 84, '210', { t: 22 }),
          txt(410, 160, '200', { t: 22 }),
          txt(570, 160, '28', { t: 22 }),
        ),
        depois: [
          '**Dedé** armou em duas linhas, e cada linha junta duas áreas: 200 + 28 = 228 e 1 500 + 210 = 1 710. **Debinha** somou as quatro. Deu **1 938**. As áreas valem até com letras: (x + 3)(x + 5) = x^{2} + 5x + 3x + 15 = x^{2} + 8x + 15.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: dez vezes nos dois',
      quem: DEDE,
      diz: 'Com os dois fatores 10 vezes maiores, o produto fica 10 vezes maior.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 16) + 4,
        'A solução de Dedé em três linhas, com a terceira marcada como errada e reescrita embaixo',
        solucao(
          10,
          2,
          620,
          [
            'O painel tem 52 × 34 = 1 768 luzes.',
            'Um fator vezes 10: 520 × 34 = 17 680. Ficou 10 vezes maior.',
            'Os dois vezes 10: 520 × 340 também dá 17 680.',
          ],
          { t: 16, errada: 3, nova: '520 × 340 = 176 800: ficou 100 vezes maior.' },
        ),
      ),
      p: [
        'Cada fator traz o seu 10: 10a × 10b = 100ab. O painel fica 10 vezes mais largo e 10 vezes mais alto.',
        'O produto fica 10 vezes maior quando **só um fator** é multiplicado por 10.',
      ],
    },
    lembre: 'Corte os dois fatores e some as **quatro** áreas, sem esquecer as do meio.',
    vez: [
      {
        p: 'Calcule 63 × 28 com as quatro áreas.',
        linhas: 2,
        r: '60 × 20 = 1 200, 60 × 8 = 480, 3 × 20 = 60 e 3 × 8 = 24. A soma é **1 764**.',
      },
      {
        p: 'Escreva (x + 4)(x + 6) como soma. Depois confira com x = 10.',
        linhas: 2,
        r: 'x^{2} + 6x + 4x + 24 = **x^{2} + 10x + 24**. Com x = 10, 14 × 16 = 224, e 100 + 100 + 24 = 224.',
      },
      {
        p: 'Prove que (a + b)^{2} = a^{2} + 2ab + b^{2}. Depois use essa igualdade para calcular 41^{2} de cabeça.',
        linhas: 3,
        onde: 'Prova:',
        r: '(a + b)(a + b) = a^{2} + ab + ba + b^{2}, e ab = ba: **a^{2} + 2ab + b^{2}**. Com 41 = 40 + 1, 1 600 + 80 + 1 = **1 681**.',
      },
    ],
    jogo: ['basico', '47 × 12 em duas partes'],
  },
  {
    titulo: 'Dividir em etapas e interpretar o resto',
    assunto: 'Divisão',
    ideia:
      'Dividir a por b é escrever **a = b × q + r**, com o resto r de 0 até b − 1. Os grupos podem sair em etapas: o resultado é o mesmo.',
    partes: [
      {
        t: 'Os convites da gráfica',
        antes: [
          'A gráfica entregou 3 250 convites, e Dedé vai fazer pacotes de 8. **Quantos pacotes cheios saem? Quantos convites sobram?**',
        ],
        fig: desenho(
          640,
          182,
          'De 3 250 saem 3 200, que são 400 pacotes, e ficam 50. De 50 saem 48, que são 6 pacotes, e ficam 2. Embaixo, 8 vezes 406 mais 2 está certo, e 8 vezes 405 mais 10 não serve',
          cartao(14, 28, '3 250', { w: 104, h: 48, t: 24, c: 'azulClaro' }),
          cartao(290, 28, '50', { w: 84, h: 48, t: 24 }),
          cartao(546, 28, '2', { w: 80, h: 48, t: 24, c: 'amarelo' }),
          seta(126, 52, 282, 52, { b: 'verde' }),
          seta(382, 52, 538, 52, { b: 'verde' }),
          txt(204, 38, '400 pacotes', { t: 18, c: 'verde' }),
          txt(204, 76, '− 3 200', { t: 18 }),
          txt(460, 38, '6 pacotes', { t: 18, c: 'verde' }),
          txt(460, 76, '− 48', { t: 18 }),
          quadro(30, 104, 280, ['3 250 = 8 × 406 + 2'], { t: 20, h: 40, fundo: 'verdeClaro' }),
          certo(310, 104),
          quadro(334, 104, 280, ['3 250 = 8 × 405 + 10'], { t: 20, h: 40, fundo: 'coralClaro' }),
          errado(614, 104),
          txt(474, 168, 'em 10 ainda cabe um pacote', { t: 17, c: 'coral' }),
          txt(170, 168, '2 é menor que 8', { t: 17, c: 'verde' }),
        ),
        depois: [
          'Saem 400 + 6 = **406 pacotes** e sobram **2**. A outra igualdade é verdadeira, mas não é a divisão, porque 10 não é menor que 8. Com 0 ≤ r < b, só existe **um par q e r**: entre dois restos, a diferença é menor que um grupo inteiro.',
        ],
      },
      {
        t: 'A formatura daqui a mil dias',
        antes: [
          'Hoje é quarta-feira, e a formatura de Dedé é daqui a 1 000 dias. **Em que dia da semana ela cai?**',
        ],
        fig: desenho(
          640,
          196,
          'O número 1 000 partido por Debinha em 700, 280, 14 e 6, e por Dedé em 700, 280 e 20. Embaixo, os dias de quarta a terça, com o sexto marcado',
          txt(8, 32, 'Debinha', { t: 17, a: 'start' }),
          barra(
            90,
            8,
            36,
            [
              [250, '700', 'azulClaro'],
              [160, '280', 'azulClaro'],
              [76, '14', 'azulClaro'],
              [54, '6', 'amarelo'],
            ],
            { t: 19 },
          ),
          txt(8, 80, 'Dedé', { t: 17, a: 'start' }),
          barra(
            90,
            56,
            36,
            [
              [250, '700', 'verdeClaro'],
              [160, '280', 'verdeClaro'],
              [130, '20 = 14 + 6', 'amareloClaro'],
            ],
            { t: 19 },
          ),
          semana(34, 118, ['qua', 'qui', 'sex', 'sáb', 'dom', 'seg', 'ter'], 74, 40, (i) =>
            i === 0 ? 'azulClaro' : i === 6 ? 'amarelo' : 'papel',
          ),
          ...[0, 1, 2, 3, 4, 5, 6].map((i) =>
            txt(71 + i * 82, 182, i ? `+ ${i}` : 'hoje', { t: 16, c: i === 6 ? 'coral' : 'cinza' }),
          ),
        ),
        depois: [
          '**Debinha** tirou semanas em etapas: 100, 40 e 2, e restam 6 dias. **Dedé** tirou 700 e 280, que são múltiplos de 7, e olhou só o 20. O resto é o mesmo, porque somar um múltiplo de 7 **não muda o resto**. Quarta mais 6 dias: **terça-feira**.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: resto por 8 e por 4',
      quem: DEBINHA,
      diz: 'O resto da divisão por 4 é igual ao resto da divisão por 8.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de Debinha em quatro linhas, com a quarta marcada como errada e reescrita embaixo',
        solucao(
          10,
          2,
          620,
          [
            '3 250 = 8 × 406 + 2: por 8, resto 2.',
            '3 250 = 4 × 812 + 2: por 4, resto 2. Confere.',
            '3 254 = 8 × 406 + 6: por 8, resto 6.',
            'Então, por 4, o resto de 3 254 também é 6.',
          ],
          { t: 16, errada: 4, nova: '3 254 = 4 × 813 + 2: por 4, resto 2.' },
        ),
      ),
      p: [
        'O resto por 4 tem de ser menor que 4. Como 8 × 406 já é múltiplo de 4, olhe só o 6: ele tem mais um grupo de 4, e sobram 2.',
        'A frase vale quando o resto por 8 é **menor que 4**.',
      ],
    },
    lembre: 'a = b × q + r, com **r menor que b**. Tirar múltiplos de b não muda o resto.',
    vez: [
      {
        p: 'Uma fábrica põe 2 345 garrafas em caixas de 6. Quantas caixas cheias saem? Quantas garrafas sobram?',
        r: '6 × 300 = 1 800 e 6 × 90 = 540 usam 2 340. São **390 caixas** e sobram **5 garrafas**.',
      },
      {
        p: 'Ache o resto de 4 936 na divisão por 7, tirando múltiplos de 7 que você já conhece.',
        linhas: 2,
        r: '4 936 = 4 900 + 36, e 4 900 = 7 × 700. Em 36, tire 35: o resto é **1**.',
      },
      {
        p: 'Dois números deixam o mesmo resto na divisão por 5. Prove que a diferença entre eles é um múltiplo de 5.',
        linhas: 3,
        onde: 'Prova:',
        r: 'Escreva 5q + r e 5k + r, com o mesmo r. A diferença é 5q + r − 5k − r = **5(q − k)**, múltiplo de 5.',
      },
    ],
    jogo: ['basico', 'Quase mil, com resto três'],
  },
  {
    titulo: 'Somar linhas, colunas e diagonais sem tentar às cegas',
    assunto: 'Quadrados mágicos',
    ideia:
      'No **quadrado mágico** 3 por 3, as linhas, as colunas e as duas diagonais têm a mesma soma. Dá para achar a soma e o centro antes de começar.',
    partes: [
      {
        t: 'A soma antes do primeiro número',
        antes: [
          'Dedé tentou por dez minutos montar um quadrado mágico com os números de 21 a 29, uma vez cada. **Dá para saber a soma antes de tentar?**',
        ],
        fig: desenho(
          640,
          190,
          'Os números de 21 a 29 ligados em pares que somam 50, com 25 no meio. Ao lado, a grade com as quatro linhas que passam pelo centro',
          arco(26, 362, 72, 32),
          arco(68, 320, 72, 24),
          arco(110, 278, 72, 16),
          arco(152, 236, 72, 8),
          ...Array.from({ length: 9 }, (_, i) =>
            cartao(8 + i * 42, 76, 21 + i, {
              w: 36,
              h: 34,
              t: 18,
              c: i === 4 ? 'amarelo' : 'papel',
            }),
          ),
          txt(194, 22, 'cada par soma 50', { t: 17, c: 'azul' }),
          quadro(8, 132, 212, ['T = 4 × 50 + 25 = 225'], { t: 17, h: 42 }),
          seta(226, 153, 246, 153, { b: 'noite', e: 2.4 }),
          quadro(252, 132, 162, ['S = 225 ÷ 3 = 75'], { t: 17, h: 42, fundo: 'verdeClaro' }),
          grade(464, 20, 50, ['', '', '', '', '', '', '', '', ''], (i) =>
            i === 4 ? 'amarelo' : 'papel',
          ),
          ...(
            [
              [474, 95, 604, 95],
              [539, 30, 539, 160],
              [474, 30, 604, 160],
              [604, 30, 474, 160],
            ] as [number, number, number, number][]
          ).map(([a, b, c, d]) =>
            traco(
              [
                [a, b],
                [c, d],
              ],
              { b: 'coral', e: 3 },
            ),
          ),
          circ(539, 95, 14, { c: 'amarelo', ...NOITE }),
          txt(539, 101, 'c', { t: 18 }),
          txt(539, 187, '4S = T + 3c', { t: 17, c: 'coral' }),
        ),
        depois: [
          'As três linhas usam cada número uma vez, então cada uma soma um terço do total: **75**. As 4 fileiras do centro usam todos uma vez, e o centro mais 3 vezes: 4S = T + 3c. Como T = 3S, sobra **S = 3c**. O centro é 75 ÷ 3 = 25.',
        ],
      },
      {
        t: 'Somar tudo de novo ou usar o centro',
        antes: [
          'O mural do grêmio vai ter um quadrado mágico com os números de 51 a 59. **Quanto soma cada linha?**',
        ],
        fig: desenho(
          640,
          186,
          'Dedé soma 495 e divide por 3. Debinha faz 3 vezes 55. Os dois chegam a 165. Ao lado, a grade de 51 a 59 com uma casa por completar',
          txt(118, 20, 'Dedé', { t: 18 }),
          quadro(8, 30, 220, ['51 + 52 + … + 59 = 495', '495 ÷ 3 = 165'], { t: 17, h: 62 }),
          txt(118, 122, 'Debinha', { t: 18 }),
          quadro(8, 132, 220, ['3 × 55 = 165'], { t: 18, h: 42, fundo: 'amareloClaro' }),
          grade(266, 18, 50, ['52', '57', '?', '59', '55', '51', '54', '53', '58'], (i) =>
            i === 4 ? 'amarelo' : i === 2 ? 'verdeClaro' : 'papel',
          ),
          seta(424, 43, 452, 43, { b: 'verde' }),
          txt(460, 49, '165 − 52 − 57', { t: 18, a: 'start', c: 'verde' }),
          txt(460, 75, '= 56', { t: 18, a: 'start', c: 'verde' }),
          txt(460, 128, 'O centro é o 55,', { t: 16, a: 'start' }),
          txt(460, 150, 'o meio da lista.', { t: 16, a: 'start' }),
        ),
        depois: [
          '**Dedé** somou tudo e repartiu em 3: serve para qualquer lista de nove números. **Debinha** usou S = 3c: em nove números seguidos, o centro é o do meio da lista. Com a soma na mão, comece pela fileira com **uma casa vazia**: ela diz quem falta.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: soma sempre ímpar?',
      quem: DEDE,
      diz: 'Com nove números seguidos, a soma mágica é sempre ímpar.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 16) + 4,
        'A solução de Dedé em três linhas, com a terceira marcada como errada e reescrita embaixo',
        solucao(
          10,
          2,
          620,
          [
            'De 21 a 29, a soma mágica é 75: ímpar.',
            'De 51 a 59, a soma mágica é 165: ímpar.',
            'Então, de 22 a 30, ela também é ímpar.',
          ],
          { t: 16, errada: 3, nova: 'De 22 a 30, o centro é 26, e a soma é 3 × 26 = 78: par.' },
        ),
      ),
      p: [
        `Nos dois primeiros casos, o número do meio é ímpar: 25 e 55. Como ${j('S = 3c')}, a soma é ímpar com c ímpar e par com c par.`,
        'A condição: o **número do meio** da lista é ímpar.',
      ],
    },
    lembre: 'A soma é **3 vezes o centro**. Complete primeiro a fileira com uma casa vazia.',
    vez: [
      {
        p: 'Um quadrado mágico usa os números de 31 a 39, uma vez cada. Ache o centro e a soma.',
        onde: 'Centro e soma:',
        r: 'O centro é o número do meio, **35**. A soma é 3 × 35 = **105**.',
      },
      {
        p: 'Complete este quadrado mágico, feito com os números de 61 a 69.',
        fig: desenho(
          600,
          118,
          'Grade 3 por 3 com 62 e 67 nas duas primeiras casas de cima e 65 no centro',
          grade(243, 2, 38, ['62', '67', '', '', '65', '', '', '', ''], () => 'papel'),
        ),
        onde: 'Soma de cada linha:',
        r: 'A soma é 3 × 65 = **195**. Linhas: **62, 67, 66**; **69, 65, 61**; **64, 63, 68**.',
      },
      {
        p: 'Um quadrado mágico tem soma S. Some k a todos os números dele. Prove que ele continua mágico e diga a nova soma.',
        linhas: 3,
        onde: 'Prova:',
        r: 'Cada linha, coluna ou diagonal tem 3 números, e cada um cresce k. Todas as somas passam de S para **S + 3k**. Como continuam iguais, ele ainda é mágico.',
      },
    ],
    jogo: ['avancado', 'Por que o 5 no centro?'],
  },
]
